import * as THREE from 'three';
import { HorrorAudioEngine } from './audio';
import { createGrannyRig, type GrannyRig } from './grannyModel';
import { createPbrMaterials, type CustomTextureSlot, type PbrMaterialSet } from './textures';
import {
  DIFFICULTY_CONFIGS,
  ITEM_CATALOG,
  type EscapeProgress,
  type EscapeRoute,
  type GameOptions,
  type GameScreen,
  type HidingKind,
  type HudSnapshot,
  type ItemId,
  type ItemMeta,
  type JumpscareKind,
} from './types';
import { buildHorrorWorld, type BuiltWorld, type HidingSpot, type WorldInteractable } from './worldBuilder';

const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onJumpscare: (kind: JumpscareKind, nextDay: number, fatalGameOver: boolean) => void;
  onEscape: (route: EscapeRoute, trueEnding: boolean, day: number) => void;
  onWakeupDone: () => void;
}

export class GrannyGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private mats: PbrMaterialSet;
  private world: BuiltWorld;
  private granny: GrannyRig;
  public audio: HorrorAudioEngine;

  private flashlight: THREE.SpotLight;
  private flashlightTarget: THREE.Object3D;
  private playerFillLight: THREE.PointLight;
  private muzzleLight: THREE.PointLight;
  private handRig: THREE.Group;
  private leftHandRig: THREE.Group;
  private rightHandRig: THREE.Group;
  private shotgunViewModel: THREE.Group;
  private shotgunPumpMesh!: THREE.Mesh;
  private sprayViewModel: THREE.Group;
  private flashlightViewModel: THREE.Group;
  private flashlightLensMat!: THREE.MeshBasicMaterial;
  private heldItemModels: Partial<Record<ItemId, THREE.Group>> = {};
  private noteHeldMesh: THREE.Group;
  private isPortrait = false;
  private reloadAnimTimer = 0;
  private hemiLight: THREE.HemisphereLight;
  private dirLight: THREE.DirectionalLight;
  private fog: THREE.FogExp2;

  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private hudEmitAccum = 0;

  private screen: GameScreen = 'menu';
  private options: GameOptions;

  // Player state
  private playerPos = new THREE.Vector3(-7.6, 3.8, 7.2);
  private playerYaw = Math.PI * 0.82;
  private playerPitch = -0.05;
  private crouching = false;
  private sprinting = false;
  private flashlightOn = true;
  private headBobPhase = 0;
  private stepAccum = 0;
  private playerDropAccum = 0;
  private recoilKick = 0;
  private pickupAnimTimer = 0;
  private dropAnimTimer = 0;
  private sprayAnimTimer = 0;
  private muzzleTimer = 0;
  private wakeupProgress = 0;
  private pointerLocked = false;
  private isFrozenEffect = false;

  // Hiding state (Bed / Almira)
  private activeHidingSpot: HidingSpot | null = null;
  private hidingKind: HidingKind = 'none';
  private sawPlayerEnterHiding = false;

  // Pooled particle bursts (blood splatter, pepper spray cloud, boiler steam, muzzle smoke, fracture debris)
  private activeBursts: Array<{
    mesh: THREE.Mesh;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    grow: number;
    gravity: number;
  }> = [];
  private burstGeoSphere = new THREE.SphereGeometry(0.11, 6, 6);
  private burstGeoDebris = new THREE.BoxGeometry(0.16, 0.08, 0.24);
  private matBloodDrop = new THREE.MeshBasicMaterial({ color: 0x7c0e0e, transparent: true, opacity: 0.9 });
  private matSmokePuff = new THREE.MeshBasicMaterial({ color: 0x9fa3a0, transparent: true, opacity: 0.35, depthWrite: false });
  private matSprayPuff = new THREE.MeshBasicMaterial({ color: 0xd9a830, transparent: true, opacity: 0.42, depthWrite: false });
  private matSteamPuff = new THREE.MeshBasicMaterial({ color: 0x86c98e, transparent: true, opacity: 0.26, depthWrite: false });
  private steamAccum = 0;

  private createStormyNightHdriTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#070b14');
    grad.addColorStop(0.45, '#131d2c');
    grad.addColorStop(0.75, '#1a1b1e');
    grad.addColorStop(1, '#090807');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    // Moon glow disc for real reflections on water, mirror & wet blood
    const moon = ctx.createRadialGradient(340, 58, 6, 340, 58, 72);
    moon.addColorStop(0, 'rgba(235, 240, 255, 0.92)');
    moon.addColorStop(0.3, 'rgba(130, 160, 195, 0.35)');
    moon.addColorStop(1, 'rgba(20, 30, 45, 0)');
    ctx.fillStyle = moon;
    ctx.fillRect(250, 0, 180, 140);
    // Warm distant horizon scatter
    ctx.fillStyle = 'rgba(160, 120, 82, 0.14)';
    ctx.fillRect(0, 130, 512, 48);
    const tex = new THREE.CanvasTexture(c);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private spawnParticleBurst(
    origin: THREE.Vector3,
    kind: 'blood' | 'smoke' | 'spray' | 'steam' | 'debris',
    count: number,
  ) {
    const mat =
      kind === 'blood'
        ? this.matBloodDrop
        : kind === 'spray'
          ? this.matSprayPuff
          : kind === 'steam'
            ? this.matSteamPuff
            : kind === 'debris'
              ? this.mats.woodWallRotten
              : this.matSmokePuff;
    const geo = kind === 'debris' ? this.burstGeoDebris : this.burstGeoSphere;

    for (let i = 0; i < count; i++) {
      if (this.activeBursts.length > 48) break;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(origin);
      const speed = kind === 'blood' || kind === 'debris' ? 3.2 : kind === 'spray' ? 2.4 : 0.85;
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * speed,
        (kind === 'steam' ? 0.9 : 0.35 + Math.random() * 0.8) * speed * 0.65,
        (Math.random() - 0.5) * speed,
      );
      this.scene.add(mesh);
      this.activeBursts.push({
        mesh,
        vel,
        life: 0,
        maxLife: kind === 'steam' ? 2.2 : kind === 'spray' ? 1.1 : 0.85,
        grow: kind === 'blood' || kind === 'debris' ? 0 : 1.8,
        gravity: kind === 'blood' || kind === 'debris' ? 7.5 : -0.3,
      });
    }
  }

  // Inventory & combat
  private inventory: ItemId[] = [];
  private activeSlot = 0;
  private hasShotgun = false;
  private hasPepperSpray = false;
  private shells = 6;
  private readonly maxShells = 6;
  private reserveShells = 12;
  private pepperUses = 3;
  private day = 1;
  private message: string | null = null;
  private messageTimer = 0;
  private noteOpen: ItemMeta | null = null;
  private escapeProgress: EscapeProgress = this.freshEscapeProgress();

  // Input state
  private keys = new Set<string>();
  private joystickVec = new THREE.Vector2(0, 0);
  private draggingLook = false;
  private lastLookX = 0;
  private lastLookY = 0;
  private activeLookPointerId: number | null = null;

  // Granny AI state (always spawns Floor 0 Kitchen with 25s grace period; realistic FOV + Noise AI)
  private grannyPos = new THREE.Vector3(8.4, 0, 5.2);
  private grannyFacing = new THREE.Vector3(-1, 0, 0);
  private grannyState: 'patrol' | 'investigate' | 'chase' | 'stunned' | 'respawning' | 'disabled' = 'patrol';
  private grannyStunTimer = 0;
  private grannyRespawnTimer = 0;
  private graceTimer = 25;
  private doorOpenPause = 0;
  private doorSoundCooldown = 0;
  private studyDoorOpen = false;
  private studyDoorProgress = 0;
  private atticDoorOpen = false;
  private atticDoorProgress = 0;
  private backyardDoorOpen = false;
  private backyardDoorProgress = 0;
  private sewerGateOpen = false;
  private sewerGateProgress = 0;
  private tunnelGateOpen = false;
  private tunnelGateProgress = 0;
  private grannyStuckTimer = 0;
  private investigatePos: THREE.Vector3 | null = null;
  private investigateTimer = 0;
  private grannyWaypointIdx = 0;
  private grannyIsSpider = false;
  private spiderClickTimer = 0;
  private grannyStepAccum = 0;
  private grannyLeftFoot = true;
  private grannyAvoidSide: 1 | -1 = 1;
  private grannyLastGoodPos = new THREE.Vector3(8.4, 0, 5.2);

  constructor(container: HTMLElement, options: GameOptions, callbacks: EngineCallbacks) {
    this.container = container;
    this.options = { ...options };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.audio = new HorrorAudioEngine();

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09090b');
    this.fog = new THREE.FogExp2('#0c0b0a', 0.048);
    this.scene.fog = this.fog;

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const hdriTex = this.createStormyNightHdriTexture();
      this.scene.environment = pmrem.fromEquirectangular(hdriTex).texture;
      hdriTex.dispose();
      pmrem.dispose();
    } catch {
      // Fallback safely on GPUs that reject PMREM equirectangular conversion
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.isPortrait = w / Math.max(1, h) < 1.0;
    const initFov = this.computeAdaptiveFov(w, h);
    this.camera = new THREE.PerspectiveCamera(initFov, w / Math.max(1, h), 0.08, 140);
    this.scene.add(this.camera);

    // Warm/cool 3-point horror lighting base
    this.hemiLight = new THREE.HemisphereLight(0x6e8599, 0x3b2c1e, 0.58);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xd9c2a3, 0.72);
    this.dirLight.position.set(12, 22, 10);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.radius = 2.5;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);

    // Player flashlight with soft shadow casting (max 2 shadow casters for 60 FPS mobile)
    this.flashlight = new THREE.SpotLight(0xfff4dd, 8.2, 32, Math.PI * 0.31, 0.72, 1.15);
    this.flashlight.castShadow = !this.isSoftwareGl;
    this.flashlight.shadow.mapSize.width = 512;
    this.flashlight.shadow.mapSize.height = 512;
    this.flashlight.shadow.radius = 2.2;
    this.flashlight.position.set(0.18, -0.1, 0);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.1, -6);
    this.camera.add(this.flashlight);
    this.camera.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Soft local fill light around player so room layout, Bed, Almira, and Drawers stay visible
    this.playerFillLight = new THREE.PointLight(0xdce4ee, 1.1, 11, 1.2);
    this.playerFillLight.position.set(0, 0.35, 0.2);
    this.camera.add(this.playerFillLight);

    // Shotgun muzzle flash light
    this.muzzleLight = new THREE.PointLight(0xffaa55, 0, 14);
    this.muzzleLight.position.set(0.24, -0.12, -1.1);
    this.camera.add(this.muzzleLight);

    // Procedural PBR textures, World, and Granny
    this.mats = createPbrMaterials(this.renderer);
    this.world = buildHorrorWorld(this.mats);
    this.scene.add(this.world.group);

    // Volumetric God Ray Light Shafts (Hallway, Boiler, Ritual Altar, Backyard Dock)
    const addVolumetricShaft = (x: number, y: number, z: number, color: number, opacity = 0.085, h = 4.6) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, h, 14, 1, true),
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        }),
      );
      cone.position.set(x, y, z);
      this.scene.add(cone);
    };
    addVolumetricShaft(0, 1.4, 4.0, 0xffe0a8, 0.075, 4.4); // Main Hall bulb shaft
    addVolumetricShaft(-4, -1.9, 4.8, 0xd43b2a, 0.095, 4.2); // Skull Altar red glow
    addVolumetricShaft(6, -1.8, -10.0, 0x6ecf7c, 0.08, 4.2); // Boiler toxic beam
    addVolumetricShaft(2, 2.2, -22.0, 0x9ab8d4, 0.065, 5.2); // Moonlight dock shaft

    this.granny = createGrannyRig(this.mats);
    this.granny.root.position.copy(this.grannyPos);
    this.scene.add(this.granny.root);

    // First-person Dual-Hand Articulated Viewmodel (Left + Right hands using skin PBR map)
    this.handRig = new THREE.Group();
    this.leftHandRig = this.createHandViewModel(-1);
    this.rightHandRig = this.createHandViewModel(1);
    this.handRig.add(this.leftHandRig, this.rightHandRig);
    this.camera.add(this.handRig);

    this.shotgunViewModel = this.createShotgunViewModel();
    this.shotgunViewModel.visible = false;
    this.rightHandRig.add(this.shotgunViewModel);

    this.sprayViewModel = this.createSprayViewModel();
    this.sprayViewModel.visible = false;
    this.rightHandRig.add(this.sprayViewModel);

    this.flashlightViewModel = this.createFlashlightViewModel();
    this.flashlightViewModel.visible = false;
    this.rightHandRig.add(this.flashlightViewModel);

    this.noteHeldMesh = this.createHeldNoteViewModel();
    this.noteHeldMesh.visible = false;
    this.handRig.add(this.noteHeldMesh);

    this.initHeldItemModels();

    this.applyOptions(this.options);
    this.positionMenuCamera();

    if (!this.isSoftwareGl) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // Shader compilation will happen lazily per draw on constrained GPUs
      }
    }

    this.bindEvents();
    this.emitHud();
    this.tick();
  }

  private freshEscapeProgress(): EscapeProgress {
    return {
      mainDoor: { key: false, cogwheel: false, code: false, extraLock: false },
      car: { battery: false, gas: false, key: false },
      boat: { key: false, fuse: false, valve: false },
      sewer: { valve: false, fuse: false },
      studyUnlocked: false,
      atticUnlocked: false,
      backyardUnlocked: false,
      tunnelUnlocked: false,
      bookshelfOpened: false,
      bossHits: 0,
      bossDefeated: false,
      spiritRescued: false,
    };
  }

  private computeAdaptiveFov(w: number, h: number): number {
    const aspect = w / Math.max(1, h);
    if (aspect < 1.0) {
      // Widen vertical FOV on portrait screens so horizontal rooms remain natural & uncropped
      return Math.min(98, 72 + (1 - aspect) * 44);
    }
    return 72;
  }

  private createHandViewModel(side: -1 | 1): THREE.Group {
    const rig = new THREE.Group();
    rig.position.set(side * 0.28, -0.27, -0.44);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.06, 0.36, 10), this.mats.grannyFlesh);
    arm.rotation.x = Math.PI * 0.44;
    arm.position.set(side * 0.045, -0.1, 0.18);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 0.1, 10), this.mats.woodWallRotten);
    cuff.rotation.x = Math.PI * 0.44;
    cuff.position.set(side * 0.055, -0.135, 0.25);
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.058, 0.105), this.mats.grannyFlesh);
    palm.position.set(0, -0.02, -0.01);
    const knuckleBar = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.018, 0.026), this.mats.grannyFlesh);
    knuckleBar.position.set(0, 0.012, -0.052);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.072), this.mats.grannyFlesh);
    thumb.position.set(side * -0.052, 0.016, -0.018);
    thumb.rotation.y = side * 0.45;
    rig.add(arm, cuff, palm, knuckleBar, thumb);
    for (let i = 0; i < 4; i++) {
      const finger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.02, 0.075), this.mats.grannyFlesh);
      finger.position.set(-0.032 + i * 0.021, 0.01, -0.072);
      finger.rotation.x = -0.34;
      rig.add(finger);
    }
    return rig;
  }

  private createShotgunViewModel(): THREE.Group {
    const g = new THREE.Group();
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.42), this.mats.itemShotgunWood);
    stock.position.set(0, -0.04, 0.25);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.1, 0.28), this.mats.itemShotgunMetal);
    receiver.position.set(0, 0.01, -0.05);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.64, 10), this.mats.itemShotgunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.035, -0.46);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 10), this.mats.itemShotgunMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.01, -0.4);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.2, 10), this.mats.itemShotgunWood);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, -0.015, -0.35);
    this.shotgunPumpMesh = pump;
    g.add(stock, receiver, barrel, tube, pump);
    return g;
  }

  private createSprayViewModel(): THREE.Group {
    const g = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.18, 14), this.mats.itemPepperSpray);
    can.rotation.y = Math.PI * 0.5;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, 0.02, 14), this.mats.metalBrushed);
    collar.position.y = 0.095;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.032, 0.042, 10),
      this.mats.paintedRedMetal,
    );
    cap.position.y = 0.12;
    g.position.set(0, 0.06, -0.05);
    g.add(can, collar, cap);
    return g;
  }

  private createFlashlightViewModel(): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.22, 10), this.mats.metalBrushed);
    body.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.03, 0.07, 10), this.mats.pipeBronze);
    head.rotation.x = Math.PI / 2;
    head.position.z = -0.13;
    this.flashlightLensMat = new THREE.MeshBasicMaterial({ color: 0xfff3cc });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 12), this.flashlightLensMat);
    lens.position.z = -0.166;
    lens.rotation.y = Math.PI;
    g.position.set(0, 0.03, -0.06);
    g.add(body, head, lens);
    return g;
  }

  private createHeldNoteViewModel(): THREE.Group {
    const g = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.008), this.mats.itemNoteBlood);
    g.position.set(0, -0.06, -0.46);
    g.rotation.x = -0.22;
    g.add(paper);
    return g;
  }

  private initHeldItemModels() {
    const addKeyModel = (id: ItemId, color: number) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.9, roughness: 0.28 });
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 14), mat);
      bow.rotation.x = Math.PI / 2;
      bow.position.set(0, 0.055, -0.02);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 8), mat);
      shaft.rotation.x = Math.PI / 2;
      shaft.position.set(0, 0.055, -0.11);
      const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.014, 0.014), mat);
      tooth1.position.set(0.014, 0.055, -0.16);
      const tooth2 = tooth1.clone();
      tooth2.position.z = -0.14;
      g.add(bow, shaft, tooth1, tooth2);
      g.visible = false;
      this.rightHandRig.add(g);
      this.heldItemModels[id] = g;
    };
    addKeyModel('key_study', 0xc9a66b);
    addKeyModel('attic_key', 0xb8a07a);
    addKeyModel('master_key', 0xf0c94f);
    addKeyModel('car_key', 0x9aa6b4);
    addKeyModel('boat_key', 0x76b2bd);

    // Rusty Cogwheel
    const cog = new THREE.Group();
    const cogDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.026, 12), this.mats.rustOrange);
    cogDisk.rotation.x = Math.PI / 2;
    cog.add(cogDisk);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.032, 0.028), this.mats.rustOrange);
      tooth.position.set(Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0);
      tooth.rotation.z = a;
      cog.add(tooth);
    }
    cog.position.set(0, 0.08, -0.09);
    cog.visible = false;
    this.rightHandRig.add(cog);
    this.heldItemModels.cogwheel = cog;

    // High-Voltage Fuse
    const fuse = new THREE.Group();
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xe6d692, emissive: 0x3b3110, roughness: 0.25 }),
    );
    const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.035, 10), this.mats.pipeBronze);
    capT.position.y = 0.07;
    const capB = capT.clone();
    capB.position.y = -0.07;
    fuse.add(glass, capT, capB);
    fuse.position.set(0, 0.08, -0.08);
    fuse.visible = false;
    this.rightHandRig.add(fuse);
    this.heldItemModels.fuse = fuse;

    // Heavy Car Battery (centered between both hands!)
    const bat = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.16), this.mats.itemBattery);
    const termP = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8), this.mats.pipeBronze);
    termP.position.set(-0.07, 0.11, 0);
    const termN = termP.clone();
    termN.position.x = 0.07;
    const hvLabel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.006), this.mats.signHighVoltage);
    hvLabel.position.set(0, 0.0, 0.082);
    bat.add(box, termP, termN, hvLabel);
    bat.position.set(-0.24, 0.06, -0.08);
    bat.visible = false;
    this.rightHandRig.add(bat);
    this.heldItemModels.car_battery = bat;

    // GASOLINE Gas Can (centered between both hands!)
    const gas = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.12), this.mats.itemGasCan);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.08, 8), this.mats.metalBrushed);
    spout.position.set(0.04, 0.15, 0);
    spout.rotation.z = -0.3;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.03), this.mats.doorMetal);
    handle.position.set(-0.02, 0.135, 0);
    gas.add(body, spout, handle);
    gas.position.set(-0.2, 0.08, -0.08);
    gas.visible = false;
    this.rightHandRig.add(gas);
    this.heldItemModels.gas_can = gas;

    // Sewer Valve Wheel (centered between both hands!)
    const valve = new THREE.Group();
    const vMat = this.mats.paintedRedMetal;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 18), vMat);
    const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.022), vMat);
    const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.24, 0.022), vMat);
    valve.add(rim, sp1, sp2);
    valve.position.set(-0.24, 0.07, -0.08);
    valve.visible = false;
    this.rightHandRig.add(valve);
    this.heldItemModels.sewer_valve = valve;

    // Bird Seed Sack
    const seed = new THREE.Group();
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.085), this.mats.itemBirdSeed);
    seed.add(bag);
    seed.position.set(0, 0.06, -0.08);
    seed.visible = false;
    this.rightHandRig.add(seed);
    this.heldItemModels.bird_seed = seed;

    // Golden Spirit Urn (True Ending!)
    const urn = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0x5c4608,
      emissiveIntensity: 0.7,
      metalness: 0.88,
      roughness: 0.24,
    });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.16, 14), goldMat);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), goldMat);
    top.position.y = 0.09;
    urn.add(base, top);
    urn.position.set(-0.24, 0.08, -0.08);
    urn.visible = false;
    this.rightHandRig.add(urn);
    this.heldItemModels.spirit_urn = urn;
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('orientationchange', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.isPortrait = w / Math.max(1, h) < 1.0;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.fov = this.computeAdaptiveFov(w, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.screen !== 'playing' || this.noteOpen) return;
    if (e.button === 0 && e.pointerType === 'mouse' && !this.pointerLocked) {
      // Allow drag-to-look without forcing pointer lock, plus left-click fire if locked
      this.draggingLook = true;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.activeLookPointerId = e.pointerId;
    } else if (e.pointerType === 'touch') {
      this.draggingLook = true;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.activeLookPointerId = e.pointerId;
    } else if (this.pointerLocked && e.button === 0) {
      this.fireShotgun();
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.screen !== 'playing' || this.noteOpen) return;
    const sens = 0.0028 * this.options.sensitivity;
    if (this.pointerLocked) {
      this.playerYaw -= e.movementX * sens;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - e.movementY * sens, -1.35, 1.35);
    } else if (this.draggingLook && e.pointerId === this.activeLookPointerId) {
      const dx = e.clientX - this.lastLookX;
      const dy = e.clientY - this.lastLookY;
      this.lastLookX = e.clientX;
      this.lastLookY = e.clientY;
      this.playerYaw -= dx * sens * 1.35;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens * 1.35, -1.35, 1.35);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId === this.activeLookPointerId) {
      this.draggingLook = false;
      this.activeLookPointerId = null;
    }
  };

  private onKeyDown = (e: KeyboardEvent) => {
    this.audio.unlock();
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (this.screen !== 'playing') return;

    if (k === 'e') {
      if (this.noteOpen) {
        this.noteOpen = null;
        this.emitHud();
      } else {
        this.interact();
      }
    } else if (k === 'f') {
      this.toggleFlashlight();
    } else if (k === 'c') {
      this.toggleCrouch();
    } else if (k === 'r') {
      this.reloadShotgun();
    } else if (k === 'q') {
      this.usePepperSpray();
    } else if (k === 'g') {
      this.dropActiveItem();
    } else if (k === '1' || k === '2' || k === '3' || k === '4') {
      this.selectSlot(Number(k) - 1);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  public applyOptions(opts: GameOptions) {
    this.options = { ...opts };
    this.audio.setVolume(opts.soundVolume);
    this.audio.setMusicEnabled(opts.music);

    // Per-difficulty visibility & darkness tuning (Easy & Normal are clearly visible!)
    const diffCfg = DIFFICULTY_CONFIGS[opts.difficulty] ?? DIFFICULTY_CONFIGS.Normal;
    const themeColor =
      opts.theme === 'Bloody'
        ? '#1a0808'
        : opts.theme === 'Sewer'
          ? '#07140d'
          : opts.theme === 'Dark Night'
            ? '#05060b'
            : '#100f0d';
    this.scene.background = new THREE.Color(themeColor);
    this.fog.color.set(themeColor);

    const densityBase = opts.theme === 'Sewer' ? 0.052 : 0.038;
    this.fog.density = densityBase * diffCfg.fogScale * (opts.darker ? 1.22 : 1.0);
    this.hemiLight.intensity = diffCfg.hemiIntensity * (opts.darker ? 0.65 : opts.lamp ? 1.05 : 0.85);
    this.dirLight.intensity = diffCfg.dirIntensity * (opts.darker ? 0.72 : 1.0);
    this.playerFillLight.intensity = diffCfg.playerFillIntensity * (opts.darker ? 0.6 : 1.0);
    this.flashlight.angle = diffCfg.flashlightAngle;
    this.renderer.toneMappingExposure = diffCfg.exposure * (opts.darker ? 0.82 : 1.0);

    // Quality preset scaling
    if (!this.isSoftwareGl) {
      const pr = opts.quality === 'Low' ? 0.75 : opts.quality === 'Medium' ? 1.0 : opts.quality === 'High' ? Math.min(window.devicePixelRatio, 1.5) : Math.min(window.devicePixelRatio, 2);
      this.renderer.setPixelRatio(pr);
      this.renderer.shadowMap.enabled = opts.quality !== 'Low';
    }
  }

  public applyCustomTexture(slot: CustomTextureSlot, url: string) {
    this.mats.applyCustomTexture(slot, url);
  }

  public setScreen(screen: GameScreen) {
    this.screen = screen;
    if (screen === 'menu' || screen === 'options') {
      this.positionMenuCamera();
      this.audio.setMusicState('menu');
      this.shotgunViewModel.visible = false;
      this.sprayViewModel.visible = false;
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else if (screen === 'playing') {
      this.audio.setMusicState('explore');
    } else if (screen === 'paused') {
      if (document.pointerLockElement) document.exitPointerLock?.();
    } else if (screen === 'escaped') {
      this.audio.setMusicState('victory');
      if (document.pointerLockElement) document.exitPointerLock?.();
    }
    this.emitHud();
  }

  public startNewGame() {
    this.audio.unlock();
    this.day = 1;
    this.inventory = [];
    this.activeSlot = 0;
    this.hasShotgun = false;
    this.hasPepperSpray = false;
    this.shells = 6;
    this.reserveShells = 12;
    this.pepperUses = 3;
    this.noteOpen = null;
    this.isFrozenEffect = false;
    this.escapeProgress = this.freshEscapeProgress();

    // Reset hiding, drawers, barricades, world interactables & secret doors
    this.exitHiding(true);
    this.world.drawers.forEach((d) => {
      d.open = false;
      d.progress = 0;
      d.mover.position.copy(d.basePos);
      d.mover.rotation.x = 0;
    });
    const hiddenSet = new Set<string>([
      ...this.world.drawers.map((d) => d.hiddenPickupId).filter((v): v is string => Boolean(v)),
      ...this.world.studySecretPickupIds,
    ]);
    this.world.interactables.forEach((it) => {
      const startsHidden = hiddenSet.has(it.id);
      it.active = !startsHidden;
      if (it.kind === 'pickup' || it.kind === 'note') {
        it.mesh.visible = !startsHidden;
      }
    });
    this.world.barricades.forEach((b) => {
      b.broken = false;
      b.mesh.visible = true;
      b.collider.minY = 7.6;
      b.collider.maxY = 9.8;
    });
    this.world.bookshelfGroup.position.set(0, 0, 0);
    this.studyDoorOpen = false;
    this.studyDoorProgress = 0;
    this.atticDoorOpen = false;
    this.atticDoorProgress = 0;
    this.backyardDoorOpen = false;
    this.backyardDoorProgress = 0;
    this.sewerGateOpen = false;
    this.sewerGateProgress = 0;
    this.tunnelGateOpen = false;
    this.tunnelGateProgress = 0;
    this.grannyStuckTimer = 0;
    this.world.studyDoorGroup.visible = true;
    this.world.studyDoorGroup.rotation.y = 0;
    this.world.atticDoorGroup.rotation.y = 0;
    this.world.backyardDoorGroup.rotation.y = 0;
    this.world.mainDoorGroup.rotation.y = 0;
    this.world.sewerGateMesh.visible = true;
    this.world.sewerGateMesh.position.y = -2.2;
    this.world.tunnelGateMesh.visible = true;
    this.world.tunnelGateMesh.position.y = -2.18;
    this.world.spiritUrnMesh.visible = true;

    this.world.hingedDoors.forEach((d) => {
      d.open = false;
      d.progress = 0;
      d.pivot.rotation.y = 0;
      d.collider.minY = d.closedBounds.minY;
      d.collider.maxY = d.closedBounds.maxY;
    });

    const resetCol = (tag: string, minY: number, maxY: number) => {
      const c = this.world.colliders.find((col) => col.tag === tag);
      if (c) {
        c.minY = minY;
        c.maxY = maxY;
      }
    };
    resetCol('study_door', 3.8, 6.35);
    resetCol('attic_door', 7.6, 10.15);
    resetCol('backyard_door', 0, 2.55);
    resetCol('main_door', 0, 2.8);
    resetCol('sewer_gate', -3.6, -0.6);
    resetCol('tunnel_exit_gate', -3.6, -0.7);

    this.respawnPlayerAndGranny(true);
    this.emitHud();
  }

  public continueNextDay() {
    this.audio.unlock();
    this.day += 1;
    this.noteOpen = null;
    this.respawnPlayerAndGranny(false);
    this.emitHud();
  }

  private respawnPlayerAndGranny(isDayOne: boolean) {
    // Master Bedroom wake-up position on Floor 1
    this.playerPos.set(-7.6, 3.8, 7.2);
    this.playerYaw = Math.PI * 0.85;
    this.playerPitch = -0.05;
    this.crouching = false;
    this.wakeupProgress = 0;
    this.screen = 'wakeup';

    // Granny initial anchor: STRICTLY Ground Floor (Floor 0) -> KITCHEN with 25s grace period!
    const cfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    this.exitHiding(true);
    this.grannyPos.set(8.4, 0, 5.2);
    this.granny.root.position.copy(this.grannyPos);
    this.granny.setSpiderMode(false);
    this.grannyIsSpider = false;
    this.grannyStunTimer = 0;
    this.grannyRespawnTimer = 0;
    this.investigatePos = null;
    this.investigateTimer = 0;
    this.sawPlayerEnterHiding = false;
    this.graceTimer = cfg.hasGranny ? 25 : 0;
    this.doorOpenPause = 0;
    this.doorSoundCooldown = 0;
    this.grannyState = cfg.hasGranny ? 'patrol' : 'disabled';
    this.granny.root.visible = cfg.hasGranny;

    this.showMessage(
      isDayOne
        ? 'Day 1 — Open Bedside Drawer for Flashlight. Granny is in Kitchen (25s head start).'
        : `Day ${this.day} — Granny returned to the Kitchen (25s buffer).`,
    );
    this.audio.setMusicState('explore');
  }

  private positionMenuCamera() {
    this.grannyPos.set(0, 0, 2.2);
    this.granny.root.visible = true;
    this.granny.setSpiderMode(false);
    this.granny.root.position.set(0, 0, 2.2);
    this.granny.root.rotation.set(0, 0, 0);
    this.camera.position.set(-0.3, 1.55, 6.2);
    this.camera.lookAt(0.15, 1.38, 2.0);
    this.flashlight.intensity = 4.2;
    this.handRig.visible = false;
  }

  public setJoystick(x: number, y: number) {
    this.joystickVec.set(x, y);
  }

  public requestPointerLock() {
    if (this.screen === 'playing' && !this.isSoftwareGl) {
      this.renderer.domElement.requestPointerLock?.();
    }
  }

  public toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  public toggleCrouch() {
    this.crouching = !this.crouching;
    this.emitHud();
  }

  public setSprinting(val: boolean) {
    this.sprinting = val;
  }

  public selectSlot(idx: number) {
    if (idx >= 0 && idx < 4) {
      this.activeSlot = idx;
      this.emitHud();
    }
  }

  public closeNote() {
    this.noteOpen = null;
    this.emitHud();
  }

  public fireShotgun() {
    if (this.screen !== 'playing' || !this.hasShotgun || this.hidingKind !== 'none') {
      if (!this.hasShotgun) this.showMessage('Pick up the Shotgun in the Master Bedroom first.');
      return;
    }
    if (this.shells <= 0) {
      this.audio.playDryFire();
      this.showMessage('Out of shells! Press Reload.');
      return;
    }
    this.shells -= 1;
    this.recoilKick = 0.24;
    this.muzzleTimer = 0.08;
    this.muzzleLight.intensity = 10;
    this.audio.playShotgunBlast();
    this.emitNoise(this.playerPos, 35, 'Shotgun blast');

    // Muzzle smoke + wood fracture debris burst
    this.camera.getWorldDirection(_forward);
    const muzzleWorld = _vecB.copy(this.camera.position).addScaledVector(_forward, 1.0);
    this.spawnParticleBurst(muzzleWorld, 'smoke', 4);
    this.spawnParticleBurst(muzzleWorld.clone().addScaledVector(_forward, 0.8), 'debris', 3);

    // Check shooting nearby Attic barricade planks
    for (const bar of this.world.barricades) {
      if (!bar.broken && bar.mesh.position.distanceTo(this.playerPos) < 6.0) {
        this.breakBarricade(bar.id);
      }
    }

    // Check ray hit against Granny
    const grannyCenter = _vecA.set(this.grannyPos.x, this.grannyPos.y + 1.15, this.grannyPos.z);
    const toGranny = _vecB.subVectors(grannyCenter, this.camera.position);
    const dist = toGranny.length();
    if (this.grannyState !== 'disabled' && this.grannyState !== 'respawning' && dist < 16) {
      toGranny.normalize();
      const dot = toGranny.dot(_forward);
      if (dot > 0.9) {
        this.spawnParticleBurst(grannyCenter, 'blood', 10);
        this.audio.playGrannyStun();
        const zone = this.world.zoneAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        if (zone === 'Ritual Altar' || this.grannyPos.y < -1.5) {
          this.escapeProgress.bossHits += 1;
          if (this.escapeProgress.bossHits >= 3 && !this.escapeProgress.bossDefeated) {
            this.escapeProgress.bossDefeated = true;
            this.showMessage('Underground Boss weakened! Claim the Spirit Urn at the Skull Altar.');
          } else {
            this.showMessage(`Direct Hit! Boss weakened (${this.escapeProgress.bossHits}/3).`);
          }
        } else {
          this.showMessage(`Granny stunned! She will return in ${DIFFICULTY_CONFIGS[this.options.difficulty].respawnSeconds}s.`);
        }
        this.grannyState = 'respawning';
        this.grannyRespawnTimer = DIFFICULTY_CONFIGS[this.options.difficulty].respawnSeconds;
        this.granny.root.visible = false;
      }
    }
    this.emitHud();
  }

  public reloadShotgun() {
    if (!this.hasShotgun) return;
    const needed = this.maxShells - this.shells;
    if (needed <= 0 || this.reserveShells <= 0) return;
    const loaded = Math.min(needed, this.reserveShells);
    this.shells += loaded;
    this.reserveShells -= loaded;
    this.reloadAnimTimer = 0.55;
    this.audio.playReload();
    this.showMessage(`Reloaded (${this.shells}/${this.maxShells}).`);
    this.emitHud();
  }

  public usePepperSpray() {
    if (!this.hasPepperSpray) {
      this.showMessage('Find Pepper Spray in the Pantry Crate or Bathroom Vanity.');
      return;
    }
    if (this.pepperUses <= 0) {
      this.showMessage('Pepper Spray is empty.');
      return;
    }
    this.pepperUses -= 1;
    this.sprayAnimTimer = 0.45;
    this.audio.playPepperSpray();
    this.emitNoise(this.playerPos, 9, 'Pepper spray');
    this.camera.getWorldDirection(_forward);
    this.spawnParticleBurst(_vecB.copy(this.camera.position).addScaledVector(_forward, 1.15), 'spray', 3);
    const dist = this.grannyPos.distanceTo(this.playerPos);
    if (this.grannyState !== 'disabled' && this.grannyState !== 'respawning' && dist < 5.5) {
      this.grannyState = 'stunned';
      this.grannyStunTimer = 6.0;
      this.isFrozenEffect = true;
      this.audio.playGrannyStun();
      this.showMessage('Granny blinded by Pepper Spray (6s)!');
    } else {
      this.showMessage('Sprayed pepper mist.');
    }
    this.emitHud();
  }

  public dropActiveItem() {
    if (this.inventory.length === 0 || this.hidingKind !== 'none') return;
    const item = this.inventory.splice(this.activeSlot, 1)[0];
    if (this.activeSlot >= this.inventory.length) this.activeSlot = Math.max(0, this.inventory.length - 1);
    const meta = ITEM_CATALOG[item];
    this.dropAnimTimer = 0.3;
    this.audio.playDoorOpen(false);
    this.emitNoise(this.playerPos, 10, `Dropped ${meta.name}`);
    this.showMessage(`Dropped ${meta.name} (noise alerted nearby rooms).`);
    // Re-reveal world pickup near player
    const match = this.world.interactables.find((it) => it.itemId === item);
    if (match) {
      match.active = true;
      match.mesh.visible = true;
      match.mesh.position.set(this.playerPos.x, this.playerPos.y + 0.08, this.playerPos.z);
      match.position.set(this.playerPos.x, this.playerPos.y + 0.3, this.playerPos.z);
    }
    this.emitHud();
  }

  private consumeItem(id: ItemId): boolean {
    const idx = this.inventory.indexOf(id);
    if (idx === -1) return false;
    this.inventory.splice(idx, 1);
    if (this.activeSlot >= this.inventory.length) this.activeSlot = Math.max(0, this.inventory.length - 1);
    return true;
  }

  private findClosestInteractable(): WorldInteractable | null {
    let best: WorldInteractable | null = null;
    let bestDist = Infinity;
    for (const it of this.world.interactables) {
      if (!it.active) continue;
      const d = it.position.distanceTo(this.camera.position);
      if (d <= it.radius && d < bestDist) {
        best = it;
        bestDist = d;
      }
    }
    return best;
  }

  private emitNoise(origin: THREE.Vector3, radius: number, _reason: string) {
    const cfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    if (!cfg.hasGranny || this.grannyState === 'disabled' || this.grannyState === 'respawning' || this.grannyState === 'stunned') return;
    if (this.graceTimer > 0) return; // Keep Granny peacefully in Kitchen during 25s head start
    const dist = this.grannyPos.distanceTo(origin);
    if (dist <= radius) {
      this.investigatePos = origin.clone();
      this.investigateTimer = 6.5;
      if (this.grannyState === 'patrol') {
        this.grannyState = 'investigate';
      }
    }
  }

  private hasLineOfSightToPlayer(): boolean {
    const cfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    if (this.hidingKind !== 'none' && !this.sawPlayerEnterHiding) return false;
    if (Math.abs(this.grannyPos.y - this.playerPos.y) > 2.3) return false;
    _vecA.subVectors(this.playerPos, this.grannyPos);
    const dist = _vecA.length();
    if (dist > cfg.detectRange) return false;
    _vecA.normalize();
    const minDot = Math.cos(THREE.MathUtils.degToRad(cfg.fovDeg * 0.5));
    // Close bump detection (within 2.1m directly around her)
    if (dist > 2.1 && _vecA.dot(this.grannyFacing) < minDot) return false;

    // Dense ray-march against ALL solid wall & closed-door colliders so Granny never sees through walls!
    const steps = Math.max(10, Math.ceil(dist / 0.42));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(this.grannyPos.x, this.playerPos.x, t);
      const py = THREE.MathUtils.lerp(this.grannyPos.y + 1.2, this.playerPos.y + 1.2, t);
      const pz = THREE.MathUtils.lerp(this.grannyPos.z, this.playerPos.z, t);
      for (const c of this.world.colliders) {
        if (py >= c.minY && py <= c.maxY && px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ) {
          return false;
        }
      }
    }
    return true;
  }

  // Physics-accurate acoustic wall/closed-door occlusion check (independent of FOV cone & hiding)
  private isAudioOccludedFromPlayer(x: number, y: number, z: number): boolean {
    const dist = Math.hypot(this.playerPos.x - x, this.playerPos.y - y, this.playerPos.z - z);
    if (dist < 1.2) return false;
    const steps = Math.max(6, Math.ceil(dist / 0.8));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = THREE.MathUtils.lerp(x, this.playerPos.x, t);
      const py = THREE.MathUtils.lerp(y + 1.15, this.playerPos.y + 1.25, t);
      const pz = THREE.MathUtils.lerp(z, this.playerPos.z, t);
      for (const c of this.world.colliders) {
        if (py >= c.minY && py <= c.maxY && px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ) {
          return true;
        }
      }
    }
    return false;
  }

  private enterHiding(spot: HidingSpot) {
    this.sawPlayerEnterHiding = this.grannyState === 'chase' && this.hasLineOfSightToPlayer();
    this.activeHidingSpot = spot;
    this.hidingKind = spot.kind;
    spot.doorTarget = 0;
    this.playerPos.copy(spot.insidePos);
    this.playerYaw = spot.insideYaw;
    this.playerPitch = 0;
    this.audio.setHidingMuffle(true);
    if (spot.kind === 'almira') {
      this.audio.playAlmiraCreak(false);
      this.emitNoise(this.playerPos, 6.5, 'Almira door');
    } else {
      this.audio.playHidingEnter();
    }
    this.showMessage(
      this.sawPlayerEnterHiding
        ? 'Granny saw you hide! Get out fast!'
        : spot.kind === 'bed'
          ? 'Hidden under Bed. Press E to come out.'
          : 'Hidden inside Almira. Press E to exit.',
    );
    this.emitHud();
  }

  public exitHiding(silent = false) {
    if (!this.activeHidingSpot) return;
    const spot = this.activeHidingSpot;
    this.activeHidingSpot = null;
    this.hidingKind = 'none';
    this.sawPlayerEnterHiding = false;
    this.audio.setHidingMuffle(false);
    if (!silent) {
      this.playerPos.copy(spot.exitPos);
      if (spot.kind === 'almira') {
        this.audio.playAlmiraCreak(true);
        spot.doorTarget = 1;
        window.setTimeout(() => {
          spot.doorTarget = 0;
        }, 1200);
        this.emitNoise(this.playerPos, 6.5, 'Almira exit');
      } else {
        const surf = this.world.surfaceAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        this.audio.playLandingThud(surf, 0.58);
        this.emitNoise(this.playerPos, 4.2, 'bed dismount');
      }
      this.emitHud();
    }
  }

  private breakBarricade(barricadeId: string) {
    const bar = this.world.barricades.find((b) => b.id === barricadeId);
    if (!bar || bar.broken) return;
    bar.broken = true;
    bar.mesh.visible = false;
    bar.collider.minY = -999;
    bar.collider.maxY = -998;
    const inter = this.world.interactables.find((it) => it.barricadeId === barricadeId);
    if (inter) inter.active = false;
    this.spawnParticleBurst(bar.mesh.position, 'debris', 12);
    this.audio.playDoorOpen(false);
    this.emitNoise(bar.mesh.position, 14, 'Barricade shattered');
    this.showMessage('Barricade smashed open!');
  }

  public interact() {
    // Exiting a hiding spot always works immediately on E / Hand press
    if (this.activeHidingSpot) {
      this.exitHiding();
      return;
    }

    const target = this.findClosestInteractable();
    if (!target) return;

    if ((target.kind === 'hide_bed' || target.kind === 'hide_almira') && target.hidingId) {
      const spot = this.world.hidingSpots.find((s) => s.id === target.hidingId);
      if (spot) this.enterHiding(spot);
      return;
    }

    if (target.kind === 'drawer' && target.drawerId) {
      const drawer = this.world.drawers.find((d) => d.id === target.drawerId);
      if (drawer) {
        drawer.open = !drawer.open;
        this.audio.playDrawerSlide(drawer.isMetal);
        this.emitNoise(target.position, 7.0, 'Drawer opened');
        if (drawer.open && drawer.hiddenPickupId) {
          const itemInter = this.world.interactables.find((it) => it.id === drawer.hiddenPickupId);
          if (itemInter && !itemInter.active) {
            itemInter.active = true;
            itemInter.mesh.visible = true;
            this.showMessage(`Opened! Found ${itemInter.label}.`);
          }
        }
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'hinged_door' && target.doorId) {
      const door = this.world.hingedDoors.find((d) => d.id === target.doorId);
      if (door) {
        door.open = !door.open;
        if (door.open) {
          door.collider.minY = -999;
          door.collider.maxY = -998;
        } else {
          door.collider.minY = door.closedBounds.minY;
          door.collider.maxY = door.closedBounds.maxY;
        }
        this.audio.playDoorOpen(door.isMetal);
        this.emitNoise(door.position, 7.0, door.open ? 'Door opened' : 'Door closed');
        this.emitHud();
      }
      return;
    }

    if (target.kind === 'barricade' && target.barricadeId) {
      this.breakBarricade(target.barricadeId);
      this.emitHud();
      return;
    }

    if (target.kind === 'note' && target.itemId) {
      this.audio.playPickup();
      this.pickupAnimTimer = 0.25;
      this.noteOpen = ITEM_CATALOG[target.itemId];
      if (target.itemId === 'note_code') {
        this.escapeProgress.mainDoor.code = true;
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'pickup' && target.itemId) {
      const id = target.itemId;
      this.pickupAnimTimer = 0.28;
      if (id === 'flashlight') {
        this.flashlightOn = true;
        target.active = false;
        target.mesh.visible = false;
        this.audio.playPickup();
        this.showMessage('Picked up Flashlight (Press F to toggle).');
      } else if (id === 'shotgun') {
        this.hasShotgun = true;
        this.shells = 6;
        target.active = false;
        target.mesh.visible = false;
        this.audio.playReload();
        this.showMessage('Picked up Shotgun (Day-1 enabled! 6 shells).');
      } else if (id === 'pepper_spray') {
        this.hasPepperSpray = true;
        this.pepperUses = 3;
        target.active = false;
        target.mesh.visible = false;
        this.audio.playPickup();
        this.showMessage('Picked up Pepper Spray (Press Q to blind Granny).');
      } else if (id === 'bird_seed') {
        this.audio.playPickup();
        target.active = false;
        target.mesh.visible = false;
        this.showMessage('Scattered Bird Seed in Pantry! Granny lured to inspect.');
        this.emitNoise(new THREE.Vector3(10.3, 0, 0.6), 24, 'Bird seed');
      } else {
        if (this.inventory.length >= 4) {
          this.showMessage('Inventory full (4 slots). Drop or use an item first.');
          return;
        }
        this.inventory.push(id);
        target.active = false;
        target.mesh.visible = false;
        this.audio.playPickup();
        this.showMessage(`Picked up ${ITEM_CATALOG[id].name}.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'door_study') {
      if (this.escapeProgress.studyUnlocked) return;
      if (this.consumeItem('key_study')) {
        this.escapeProgress.studyUnlocked = true;
        this.studyDoorOpen = true;
        this.world.studyDoorGroup.visible = true;
        const c = this.world.colliders.find((col) => col.tag === 'study_door');
        if (c) {
          c.minY = -999;
          c.maxY = -998;
        }
        target.active = false;
        this.audio.playUnlock();
        this.audio.playDoorOpen(false);
        this.showMessage('Study unlocked! Pull the antique bookshelf inside.');
      } else {
        this.audio.playDryFire();
        this.showMessage('Locked! Find the Study Key in the Kitchen drawer.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'door_attic') {
      if (this.escapeProgress.atticUnlocked) return;
      if (this.consumeItem('attic_key')) {
        this.escapeProgress.atticUnlocked = true;
        this.atticDoorOpen = true;
        const c = this.world.colliders.find((col) => col.tag === 'attic_door');
        if (c) {
          c.minY = -999;
          c.maxY = -998;
        }
        target.active = false;
        this.audio.playUnlock();
        this.audio.playDoorOpen(false);
        this.showMessage('Attic unlocked! Break the barricaded storage planks inside.');
      } else {
        this.audio.playDryFire();
        this.showMessage('Locked! Pull the antique book in the Floor 1 Study to reveal the Attic Key.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'door_backyard') {
      if (this.escapeProgress.backyardUnlocked) return;
      if (
        this.escapeProgress.sewer.fuse ||
        this.escapeProgress.spiritRescued ||
        !DIFFICULTY_CONFIGS[this.options.difficulty].hasGranny
      ) {
        this.escapeProgress.backyardUnlocked = true;
        this.backyardDoorOpen = true;
        const c = this.world.colliders.find((col) => col.tag === 'backyard_door');
        if (c) {
          c.minY = -999;
          c.maxY = -998;
        }
        target.active = false;
        this.audio.playUnlock();
        this.audio.playDoorOpen(true);
        this.showMessage('Backyard magnetic lock released! The Boat Dock lies ahead.');
      } else {
        this.audio.playDryFire();
        this.showMessage('Backyard Door bolted! Restore power at the Boiler Room Fuse Box first.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'tunnel_gate') {
      if (this.escapeProgress.tunnelUnlocked) return;
      if (
        this.escapeProgress.spiritRescued ||
        !DIFFICULTY_CONFIGS[this.options.difficulty].hasGranny
      ) {
        this.escapeProgress.tunnelUnlocked = true;
        this.tunnelGateOpen = true;
        const c = this.world.colliders.find((col) => col.tag === 'tunnel_exit_gate');
        if (c) {
          c.minY = -999;
          c.maxY = -998;
        }
        target.active = false;
        this.audio.playUnlock();
        this.audio.playDoorOpen(true);
        this.showMessage('Underground Tunnel Gate opened! Climb up to the Boat Dock.');
      } else {
        this.audio.playDryFire();
        this.showMessage('Sealed by the Ritual! Weaken the Boss 3x & rescue the Spirit Urn at the Skull Altar.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'bookshelf') {
      if (this.escapeProgress.bookshelfOpened) return;
      this.escapeProgress.bookshelfOpened = true;
      this.world.bookshelfGroup.position.x = 2.6;
      this.world.studySecretPickupIds.forEach((pid) => {
        const itemInter = this.world.interactables.find((it) => it.id === pid);
        if (itemInter) {
          itemInter.active = true;
          itemInter.mesh.visible = true;
        }
      });
      target.active = false;
      this.audio.playFloorCreak(0.45);
      this.showMessage('Secret compartment opened! Attic Key, Cogwheel & Fuse revealed.');
      this.emitHud();
      return;
    }

    if (target.kind === 'fuse_box') {
      if (this.consumeItem('fuse')) {
        this.escapeProgress.sewer.fuse = true;
        this.escapeProgress.boat.fuse = true;
        this.escapeProgress.backyardUnlocked = true;
        this.backyardDoorOpen = true;
        const backCol = this.world.colliders.find((col) => col.tag === 'backyard_door');
        if (backCol) {
          backCol.minY = -999;
          backCol.maxY = -998;
        }
        const backInter = this.world.interactables.find((it) => it.id === 'door_backyard');
        if (backInter) backInter.active = false;
        this.audio.playUnlock();
        this.audio.playDoorOpen(true);
        this.showMessage('Power restored! Backyard Door unlocked & Sewer Grate powered.');
      } else {
        this.showMessage('Needs High-Voltage Fuse from the Floor 1 Study bookshelf.');
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'boss_altar') {
      if (this.escapeProgress.spiritRescued) return;
      if (this.escapeProgress.bossDefeated || !DIFFICULTY_CONFIGS[this.options.difficulty].hasGranny) {
        this.escapeProgress.spiritRescued = true;
        this.escapeProgress.tunnelUnlocked = true;
        this.tunnelGateOpen = true;
        const tunCol = this.world.colliders.find((col) => col.tag === 'tunnel_exit_gate');
        if (tunCol) {
          tunCol.minY = -999;
          tunCol.maxY = -998;
        }
        const tunInter = this.world.interactables.find((it) => it.id === 'tunnel_exit_inter');
        if (tunInter) tunInter.active = false;
        this.world.spiritUrnMesh.visible = false;
        this.audio.playVictory();
        this.showMessage('Spirit Urn rescued! Tunnel Gate to Boat Dock unlocked for True Ending!');
      } else {
        this.showMessage(`Shoot Granny underground 3 times to break the seal (${this.escapeProgress.bossHits}/3).`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'door_main') {
      if (this.consumeItem('master_key')) {
        this.escapeProgress.mainDoor.key = true;
        this.audio.playUnlock();
        this.showMessage('Master Key unlocked the main bolt!');
      } else if (this.consumeItem('cogwheel')) {
        this.escapeProgress.mainDoor.cogwheel = true;
        this.audio.playUnlock();
        this.showMessage('Cogwheel installed on door winch!');
      } else if (this.escapeProgress.mainDoor.key && this.escapeProgress.mainDoor.cogwheel && this.escapeProgress.mainDoor.code) {
        const mainCol = this.world.colliders.find((col) => col.tag === 'main_door');
        if (mainCol) {
          mainCol.minY = -999;
          mainCol.maxY = -998;
        }
        this.world.mainDoorGroup.rotation.y = Math.PI * 0.55;
        this.triggerEscape('Main Door');
      } else {
        const missing: string[] = [];
        if (!this.escapeProgress.mainDoor.key) missing.push('Master Key');
        if (!this.escapeProgress.mainDoor.cogwheel) missing.push('Cogwheel');
        if (!this.escapeProgress.mainDoor.code) missing.push('Code Note');
        this.showMessage(`Main Door locked. Still need: ${missing.join(', ')}.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'car') {
      if (this.consumeItem('car_battery')) {
        this.escapeProgress.car.battery = true;
        this.audio.playUnlock();
        this.showMessage('Car Battery connected!');
      } else if (this.consumeItem('gas_can')) {
        this.escapeProgress.car.gas = true;
        this.audio.playUnlock();
        this.showMessage('CASOLINE poured into fuel tank!');
      } else if (this.consumeItem('car_key')) {
        this.escapeProgress.car.key = true;
        this.audio.playUnlock();
        this.showMessage('Car Key inserted in ignition!');
      } else if (this.escapeProgress.car.battery && this.escapeProgress.car.gas && this.escapeProgress.car.key) {
        this.triggerEscape('Car');
      } else {
        const missing: string[] = [];
        if (!this.escapeProgress.car.battery) missing.push('Car Battery');
        if (!this.escapeProgress.car.gas) missing.push('CASOLINE Can');
        if (!this.escapeProgress.car.key) missing.push('Car Key');
        this.showMessage(`Sedan needs: ${missing.join(', ')}.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'boat') {
      if (this.consumeItem('boat_key')) {
        this.escapeProgress.boat.key = true;
        this.audio.playUnlock();
        this.showMessage('Boat Key inserted!');
      } else if (this.consumeItem('sewer_valve')) {
        this.escapeProgress.boat.valve = true;
        this.escapeProgress.sewer.valve = true;
        this.audio.playUnlock();
        this.showMessage('Fuel Valve fitted!');
      } else if (this.escapeProgress.boat.key && this.escapeProgress.boat.fuse && this.escapeProgress.boat.valve) {
        this.triggerEscape('Boat');
      } else {
        const missing: string[] = [];
        if (!this.escapeProgress.boat.key) missing.push('Boat Key');
        if (!this.escapeProgress.boat.fuse) missing.push('Fuse (Boiler Box)');
        if (!this.escapeProgress.boat.valve) missing.push('Valve Wheel');
        this.showMessage(`Motorboat needs: ${missing.join(', ')}.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'sewer_gate') {
      if (this.consumeItem('sewer_valve')) {
        this.escapeProgress.sewer.valve = true;
        this.escapeProgress.boat.valve = true;
        this.audio.playUnlock();
        this.showMessage('Sewer Valve attached to grate!');
      }
      if (this.escapeProgress.sewer.valve && this.escapeProgress.sewer.fuse) {
        if (!this.sewerGateOpen) {
          this.sewerGateOpen = true;
          const sgCol = this.world.colliders.find((col) => col.tag === 'sewer_gate');
          if (sgCol) {
            sgCol.minY = -999;
            sgCol.maxY = -998;
          }
          this.audio.playDoorOpen(true);
          this.showMessage('Heavy iron Sewer Grate sliding open! Interact again to escape.');
        } else {
          this.triggerEscape('Sewer Tunnel');
        }
      } else {
        const missing: string[] = [];
        if (!this.escapeProgress.sewer.valve) missing.push('Sewer Valve');
        if (!this.escapeProgress.sewer.fuse) missing.push('Fuse (Boiler Box)');
        this.showMessage(`Sewer Grate locked. Needs: ${missing.join(', ')}.`);
      }
      this.emitHud();
    }
  }

  private triggerEscape(route: EscapeRoute) {
    this.screen = 'escaped';
    this.audio.setMusicState('victory');
    this.audio.playVictory();
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.callbacks.onEscape(route, this.escapeProgress.spiritRescued, this.day);
  }

  private triggerJumpscare() {
    const kinds: JumpscareKind[] = this.grannyIsSpider
      ? ['spider', 'eye', 'teeth', 'bat', 'door_grab']
      : ['eye', 'teeth', 'bat', 'door_grab'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    this.screen = 'jumpscare';
    this.audio.playJumpscare(kind);
    if (document.pointerLockElement) document.exitPointerLock?.();
    const maxDays = DIFFICULTY_CONFIGS[this.options.difficulty].maxDays;
    const fatalGameOver = this.day >= maxDays;
    this.callbacks.onJumpscare(kind, this.day + 1, fatalGameOver);
  }

  private showMessage(msg: string) {
    this.message = msg;
    this.messageTimer = 3.8;
  }

  private collidesAt(x: number, y: number, z: number, radius = 0.35): boolean {
    for (const c of this.world.colliders) {
      if (y + 1.55 < c.minY || y + 0.25 > c.maxY) continue;
      if (
        x + radius > c.minX &&
        x - radius < c.maxX &&
        z + radius > c.minZ &&
        z - radius < c.maxZ
      ) {
        return true;
      }
    }
    // Outer world bounds sealed tight to house & fenced backyard
    if (x < -16.1 || x > 16.1 || z > 11.6 || z < -30.1) return true;
    return false;
  }

  private updatePlayer(dt: number) {
    const diffCfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    let mag = 0;

    if (this.activeHidingSpot) {
      // Locked inside Bed / Almira — player can peek slightly left/right
      const spot = this.activeHidingSpot;
      this.playerYaw = THREE.MathUtils.clamp(
        this.playerYaw,
        spot.insideYaw - 0.55,
        spot.insideYaw + 0.55,
      );
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch, -0.35, 0.35);
      const eyeH = spot.kind === 'bed' ? 0.36 : 1.5;
      this.camera.position.set(spot.insidePos.x, spot.insidePos.y + eyeH, spot.insidePos.z);
    } else {
      let moveX = this.joystickVec.x;
      let moveZ = this.joystickVec.y;

      if (this.keys.has('w') || this.keys.has('arrowup')) moveZ -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) moveZ += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) moveX -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) moveX += 1;

      const shiftHeld = this.keys.has('shift') || this.sprinting;
      const speed = this.crouching ? 2.1 : shiftHeld ? 5.1 : 3.55;

      mag = Math.hypot(moveX, moveZ);
      if (mag > 0.01) {
        moveX /= Math.max(1, mag);
        moveZ /= Math.max(1, mag);
        _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
        _right.crossVectors(_forward, _up).normalize();

        const dx = (_forward.x * -moveZ + _right.x * moveX) * speed * dt;
        const dz = (_forward.z * -moveZ + _right.z * moveX) * speed * dt;

        const prevPx = this.playerPos.x;
        const prevPz = this.playerPos.z;
        if (!this.collidesAt(this.playerPos.x + dx, this.playerPos.y, this.playerPos.z)) {
          this.playerPos.x += dx;
        }
        if (!this.collidesAt(this.playerPos.x, this.playerPos.y, this.playerPos.z + dz)) {
          this.playerPos.z += dz;
        }

        const actualDist = Math.hypot(this.playerPos.x - prevPx, this.playerPos.z - prevPz);
        this.headBobPhase += dt * (shiftHeld ? 12.5 : this.crouching ? 5.8 : 8.6);
        this.stepAccum += actualDist;
        const stride = this.crouching ? 1.85 : shiftHeld ? 0.95 : 1.4;
        if (this.stepAccum >= stride) {
          this.stepAccum = 0;
          const surf = this.world.surfaceAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
          this.audio.playPlayerFootstep(surf, this.crouching ? 0.24 : shiftHeld ? 1.0 : 0.68);
          // Realistic noise emission: crouching is nearly silent; running alerts Granny up to 12m
          this.emitNoise(this.playerPos, this.crouching ? 2.0 : shiftHeld ? 12.0 : 5.6, 'footstep');
        }
      }

      const prevY = this.playerPos.y;
      const targetY = this.world.groundHeightAt(this.playerPos.x, this.playerPos.z, this.playerPos.y);
      this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, targetY, 12, dt);
      const dy = prevY - this.playerPos.y;
      if (dy > 0.015) {
        this.playerDropAccum += dy;
      } else if (this.playerDropAccum > 0.34) {
        const surf = this.world.surfaceAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
        const strength = Math.min(1.0, this.playerDropAccum * 0.85);
        this.audio.playLandingThud(surf, strength);
        this.emitNoise(this.playerPos, 6.5 + strength * 4.0, 'landing');
        this.playerDropAccum = 0;
      } else {
        this.playerDropAccum = Math.max(0, this.playerDropAccum - dt * 0.5);
      }

      const eyeH = this.crouching ? 1.0 : 1.62;
      const bob = mag > 0.01 ? Math.sin(this.headBobPhase) * 0.045 : Math.sin(this.elapsed * 1.4) * 0.01;
      this.camera.position.set(this.playerPos.x, this.playerPos.y + eyeH + bob, this.playerPos.z);
    }

    this.recoilKick = THREE.MathUtils.damp(this.recoilKick, 0, 12, dt);
    if (this.pickupAnimTimer > 0) this.pickupAnimTimer -= dt;
    if (this.dropAnimTimer > 0) this.dropAnimTimer -= dt;
    if (this.sprayAnimTimer > 0) this.sprayAnimTimer -= dt;
    if (this.reloadAnimTimer > 0) this.reloadAnimTimer -= dt;

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.playerYaw;
    this.camera.rotation.x = this.playerPitch + this.recoilKick * 0.35;

    // First-person Dual-Hand & Bespoke Held Item Viewmodels (Portrait + Landscape adaptive!)
    this.handRig.visible = this.hidingKind === 'none';
    if (this.handRig.visible) {
      const xSpread = this.isPortrait ? 0.21 : 0.31;
      const baseY = this.isPortrait ? -0.31 : -0.26;
      const baseZ = this.isPortrait ? -0.52 : -0.44;
      const swayX = Math.cos(this.headBobPhase * 0.5) * (mag > 0.01 ? 0.014 : 0.004);
      const swayY = Math.sin(this.headBobPhase) * (mag > 0.01 ? 0.014 : 0.004);
      const reachZ = this.pickupAnimTimer > 0 ? -0.14 : this.dropAnimTimer > 0 ? 0.08 : 0;
      const pushZ = this.sprayAnimTimer > 0 ? -0.1 : this.recoilKick * 0.26;
      const reloadDip = this.reloadAnimTimer > 0 ? -Math.sin(this.reloadAnimTimer * Math.PI * 1.8) * 0.14 : 0;

      // Reset all item models hidden before picking active state
      this.shotgunViewModel.visible = false;
      this.sprayViewModel.visible = false;
      this.flashlightViewModel.visible = false;
      this.noteHeldMesh.visible = Boolean(this.noteOpen);
      Object.values(this.heldItemModels).forEach((m) => {
        if (m) m.visible = false;
      });
      if (this.flashlightLensMat) {
        this.flashlightLensMat.color.setHex(this.flashlightOn ? 0xfff3cc : 0x2a2a2a);
      }

      const activeItem = this.inventory[this.activeSlot];
      const heavyTwoHand =
        activeItem === 'car_battery' ||
        activeItem === 'gas_can' ||
        activeItem === 'sewer_valve' ||
        activeItem === 'spirit_urn';

      if (this.noteOpen) {
        // Both hands holding note paper directly in front of camera
        this.leftHandRig.position.set(-0.18, -0.15 + swayY * 0.4, -0.45);
        this.rightHandRig.position.set(0.18, -0.15 + swayY * 0.4, -0.45);
      } else if (this.hasShotgun && !activeItem) {
        // Two-handed Shotgun hold: Right on grip, Left supporting barrel/pump
        this.shotgunViewModel.visible = true;
        this.shotgunPumpMesh.position.z = -0.35 + (this.recoilKick > 0.04 ? 0.06 : 0);
        this.rightHandRig.position.set(xSpread * 0.85 + swayX, baseY + swayY + reloadDip, baseZ + pushZ + reachZ);
        this.rightHandRig.rotation.set(this.recoilKick * 0.55 + reloadDip * 1.4, 0, 0);
        this.leftHandRig.position.set(xSpread * 0.28 + swayX, baseY - 0.02 + swayY + reloadDip, baseZ - 0.19 + pushZ + reachZ);
        this.leftHandRig.rotation.set(0.25 + this.recoilKick * 0.3, -0.35, 0.2);
      } else if (activeItem && this.heldItemModels[activeItem]) {
        const mdl = this.heldItemModels[activeItem]!;
        mdl.visible = true;
        mdl.rotation.y = Math.sin(this.elapsed * 2.0) * 0.16;
        if (heavyTwoHand) {
          this.rightHandRig.position.set(xSpread * 0.78 + swayX, baseY + 0.02 + swayY, baseZ - 0.04 + reachZ);
          this.rightHandRig.rotation.set(0, 0, 0);
          this.leftHandRig.position.set(-xSpread * 0.78 - swayX, baseY + 0.02 - swayY, baseZ - 0.04 + reachZ);
          this.leftHandRig.rotation.set(0, 0, 0);
        } else {
          this.rightHandRig.position.set(xSpread + swayX, baseY + swayY, baseZ + reachZ);
          this.rightHandRig.rotation.set(0.12, 0, 0);
          this.leftHandRig.position.set(-xSpread - swayX, baseY - 0.02 - swayY, baseZ + 0.02 + reachZ);
          this.leftHandRig.rotation.set(0, 0, 0);
        }
      } else if (this.hasPepperSpray) {
        this.sprayViewModel.visible = true;
        this.rightHandRig.position.set(xSpread + swayX, baseY + swayY, baseZ + pushZ + reachZ);
        this.rightHandRig.rotation.set(this.sprayAnimTimer > 0 ? 0.22 : 0, 0, 0);
        this.leftHandRig.position.set(-xSpread * 0.85 - swayX, baseY - 0.02 - swayY, baseZ + 0.02 + reachZ);
        this.leftHandRig.rotation.set(0, 0, 0);
      } else {
        // Default: Flashlight in right hand, left hand resting open in view
        this.flashlightViewModel.visible = true;
        this.rightHandRig.position.set(xSpread + swayX, baseY + swayY, baseZ + reachZ);
        this.rightHandRig.rotation.set(0, 0, 0);
        this.leftHandRig.position.set(-xSpread - swayX, baseY - 0.02 - swayY, baseZ + reachZ);
        this.leftHandRig.rotation.set(0, 0, 0);
      }
    }

    // Flashlight flicker scaled by difficulty visibility profile (bright in Easy/Normal!)
    if (this.flashlightOn && this.hidingKind === 'none') {
      const flicker = Math.sin(this.elapsed * 23) > 0.96 ? diffCfg.flashlightIntensity * 0.6 : diffCfg.flashlightIntensity;
      this.flashlight.intensity = flicker;
    } else {
      this.flashlight.intensity = 0;
    }

    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) this.muzzleLight.intensity = 0;
    }
  }

  private updateGranny(dt: number) {
    const cfg = DIFFICULTY_CONFIGS[this.options.difficulty];
    if (!cfg.hasGranny) return;

    if (this.doorSoundCooldown > 0) this.doorSoundCooldown -= dt;

    if (this.grannyState === 'respawning') {
      this.grannyRespawnTimer -= dt;
      if (this.grannyRespawnTimer <= 0) {
        this.grannyState = 'patrol';
        this.granny.root.visible = true;
        // Always respawn at a far valid anchor (Kitchen / Garage / Underground Boiler)
        const anchors = [
          new THREE.Vector3(8.4, 0, 5.2), // Kitchen
          new THREE.Vector3(-7.5, 0, -6.5), // Garage
          new THREE.Vector3(6.0, -3.6, -10.0), // Underground Boiler
        ];
        const farthest = anchors.reduce((best, cur) =>
          cur.distanceTo(this.playerPos) > best.distanceTo(this.playerPos) ? cur : best,
        );
        this.grannyPos.copy(farthest);
        this.granny.root.position.copy(this.grannyPos);
        this.showMessage('Granny has respawned far away...');
        this.audio.playDoorOpen(farthest.y < -1.5);
      }
      return;
    }

    if (this.grannyState === 'stunned') {
      this.grannyStunTimer -= dt;
      this.granny.updateAnimation(this.elapsed, dt, 'stunned');
      if (this.grannyStunTimer <= 0) {
        this.grannyState = 'chase';
        this.isFrozenEffect = false;
      }
      return;
    }

    // Fair 25-second initial Kitchen grace period before hunting player
    if (this.graceTimer > 0) {
      this.graceTimer -= dt;
      this.grannyPos.x = 8.4 + Math.sin(this.elapsed * 0.7) * 0.75;
      this.grannyPos.z = 5.2 + Math.cos(this.elapsed * 0.6) * 0.65;
      this.grannyLastGoodPos.copy(this.grannyPos);
      this.granny.root.position.copy(this.grannyPos);
      this.granny.updateAnimation(this.elapsed, dt, 'patrol');
      if (this.graceTimer <= 0) {
        this.audio.playDoorOpen(false);
        this.showMessage('You hear the Kitchen door creak open... She is hunting!');
      }
      return;
    }

    // Brief realistic Door Open pause + sound when crossing major doorway X = +/-4
    if (this.doorOpenPause > 0) {
      this.doorOpenPause -= dt;
      this.granny.updateAnimation(this.elapsed, dt, 'menu');
      return;
    }

    // Strict Spider Mode rule: ONLY in Sewer Tunnel & Underground Dock exit!
    const playerZone = this.world.zoneAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const shouldBeSpider = playerZone === 'Sewer Tunnel' || (this.grannyPos.y < -2.0 && this.grannyPos.x < -2.5);
    this.grannyIsSpider = shouldBeSpider;
    this.granny.setSpiderMode(shouldBeSpider);

    if (shouldBeSpider) {
      this.spiderClickTimer -= dt;
      if (this.spiderClickTimer <= 0) {
        this.audio.playSpiderClick();
        this.spiderClickTimer = 2.6;
      }
    }

    const dist = this.grannyPos.distanceTo(this.playerPos);
    const canSeePlayer = this.hasLineOfSightToPlayer();

    if (canSeePlayer) {
      this.grannyState = 'chase';
      this.investigatePos = this.playerPos.clone();
    } else if (this.grannyState === 'chase') {
      // Lost sight of player — walk to last known spot & search before resuming patrol!
      this.grannyState = 'investigate';
      this.investigateTimer = 6.0;
    }

    const floorIndex = (y: number) => (y >= 6.0 ? 2 : y >= 2.2 ? 1 : y <= -1.8 ? -1 : 0);
    const grannyFloor = floorIndex(this.grannyPos.y);

    // Build accessible patrol pool (never pick locked Study or locked Attic waypoints!)
    const isAccessibleWaypoint = (wp: THREE.Vector3): boolean => {
      const f = floorIndex(wp.y);
      if (f === 2 && !this.escapeProgress.atticUnlocked) return false;
      if (f === 1 && !this.escapeProgress.studyUnlocked && wp.x > -3.8 && wp.x < 3.8 && wp.z > 2.2) return false;
      return true;
    };
    const rawPool = grannyFloor === -1 ? this.world.wayPointsUnderground : this.world.wayPointsHouse;
    const accessiblePool = rawPool.filter(isAccessibleWaypoint);
    const pool = accessiblePool.length > 0 ? accessiblePool : rawPool;

    const advanceWaypoint = () => {
      this.grannyWaypointIdx = (this.grannyWaypointIdx + 1) % pool.length;
      this.grannyAvoidSide = this.grannyAvoidSide === 1 ? -1 : 1;
    };

    let target: THREE.Vector3;
    if (this.grannyState === 'chase') {
      target = this.playerPos;
    } else if (this.grannyState === 'investigate' && this.investigatePos) {
      target = this.investigatePos;
    } else {
      target = pool[this.grannyWaypointIdx % pool.length];
    }

    const targetFloor = floorIndex(target.y);
    let navTarget = target;

    // Smart intra-floor doorway + multi-floor stair router (zero wall slamming, smooth room flow!)
    const gx = this.grannyPos.x;
    const gz = this.grannyPos.z;
    const tx = target.x;
    const tz = target.z;

    const pickDoorwayFloor0 = (destX: number, destZ: number): THREE.Vector3 | null => {
      const gInKitchen = gx > 4.2 && gz > 1.85;
      const gInPantry = gx > 4.2 && gz > -2.3 && gz <= 1.85;
      const gInLiving = gx < -4.2 && gz > -3.9;
      const gInGarage = gx < -0.1 && gz < -4.1;
      const dInKitchen = destX > 4.2 && destZ > 1.85;
      const dInPantry = destX > 4.2 && destZ > -2.3 && destZ <= 1.85;
      const dInLiving = destX < -4.2 && destZ > -3.9;
      const dInGarage = destX < -0.1 && destZ < -4.1;

      if (gInKitchen && dInPantry) return _vecB.set(5.2, 0, 1.3);
      if (gInPantry && dInKitchen) return _vecB.set(5.2, 0, 2.3);
      if (gInKitchen && !dInKitchen) return _vecB.set(3.5, 0, 4.5);
      if (gInPantry && !dInPantry) return _vecB.set(5.2, 0, 2.3);
      if (gInLiving && !dInLiving) return _vecB.set(-3.5, 0, 4.5);
      if (gInGarage && !dInGarage) return _vecB.set(-4.5, 0, -3.5);

      if (dInKitchen && !gInKitchen) return _vecB.set(4.5, 0, 4.5);
      if (dInPantry && !gInPantry) return gInKitchen ? _vecB.set(5.2, 0, 1.3) : _vecB.set(4.5, 0, 4.5);
      if (dInLiving && !gInLiving) return _vecB.set(-4.5, 0, 4.5);
      if (dInGarage && !gInGarage) return _vecB.set(-4.5, 0, -4.5);

      // Avoid Pantry wall stub when moving between Hall south and North back hall / East stairs
      if (gx > 3.6 && gz > -1.0 && destZ < -2.2) return _vecB.set(2.1, 0, 4.0);
      if (gz < -2.0 && destX > 4.2 && destZ > 0.5) return _vecB.set(2.1, 0, -1.5);
      return null;
    };

    const pickDoorwayFloor1 = (destX: number, destZ: number): THREE.Vector3 | null => {
      const gInBed = gx < -4.2 && gz > 2.2;
      const gInBath = gx > 4.2 && gz > 2.2;
      const gInStudy = gx >= -4.2 && gx <= 4.2 && gz > 2.2;
      const dInBed = destX < -4.2 && destZ > 2.2;
      const dInBath = destX > 4.2 && destZ > 2.2;
      const dInStudy = destX >= -4.2 && destX <= 4.2 && destZ > 2.2;

      if (gInBed && !dInBed) return _vecB.set(-5.2, 3.8, 1.5);
      if (gInBath && !dInBath) return _vecB.set(5.2, 3.8, 1.5);
      if (gInStudy && !dInStudy) return _vecB.set(0, 3.8, 1.5);

      if (dInBed && !gInBed) return _vecB.set(-5.2, 3.8, 2.5);
      if (dInBath && !gInBath) return _vecB.set(5.2, 3.8, 2.5);
      if (dInStudy && !gInStudy && this.escapeProgress.studyUnlocked) return _vecB.set(0, 3.8, 2.5);
      return null;
    };

    if (grannyFloor !== targetFloor) {
      let stairGoal: THREE.Vector3 | null = null;
      if (grannyFloor === 0 && targetFloor >= 1) {
        stairGoal = _vecB.set(9.7, 0, gx > 8.1 && gz < -1.8 ? -10.4 : -1.4);
      } else if (grannyFloor === 1 && targetFloor === 0) {
        stairGoal = _vecB.set(9.7, 3.8, gx > 8.1 && gz < -1.8 ? -1.4 : -10.4);
      } else if (grannyFloor === 1 && targetFloor === 2 && this.escapeProgress.atticUnlocked) {
        stairGoal = _vecB.set(-9.8, 3.8, gx < -8.2 && gz < -1.8 ? -10.4 : -1.4);
      } else if (grannyFloor === 2 && targetFloor <= 1) {
        stairGoal = _vecB.set(-9.8, 7.6, gx < -8.2 && gz < -1.8 ? -1.4 : -10.4);
      } else if (grannyFloor === 0 && targetFloor === -1) {
        stairGoal = _vecB.set(5.6, 0, gx > 4.2 && gx < 7.0 && gz < -1.8 ? -10.4 : -1.4);
      } else if (grannyFloor === -1 && targetFloor >= 0) {
        stairGoal = _vecB.set(5.6, -3.6, gx > 4.2 && gx < 7.0 && gz < -1.8 ? -1.4 : -10.4);
      }

      if (stairGoal) {
        // First exit the current room cleanly if heading to stairs!
        const sx = stairGoal.x;
        const sz = stairGoal.z;
        const roomExit =
          grannyFloor === 0 ? pickDoorwayFloor0(sx, sz) : grannyFloor === 1 ? pickDoorwayFloor1(sx, sz) : null;
        navTarget = roomExit ?? stairGoal;
      } else {
        // Target is on a locked floor (e.g. Attic before unlock) — smoothly pick next reachable waypoint
        advanceWaypoint();
        this.grannyState = 'patrol';
      }
    } else {
      // Same floor: route cleanly through interior doorways so Granny NEVER walks into dividing walls
      if (grannyFloor === 0) {
        navTarget = pickDoorwayFloor0(tx, tz) ?? target;
      } else if (grannyFloor === 1) {
        const dInStudy = tx >= -4.2 && tx <= 4.2 && tz > 2.2;
        if (dInStudy && !this.escapeProgress.studyUnlocked && !(gx >= -4.2 && gx <= 4.2 && gz > 2.2)) {
          advanceWaypoint();
          this.grannyState = 'patrol';
        } else {
          navTarget = pickDoorwayFloor1(tx, tz) ?? target;
        }
      } else if (grannyFloor === 2) {
        const gInCode = gx > 4.2 && gz > -0.5;
        const dInCode = tx > 4.2 && tz > -0.5;
        if (gInCode && !dInCode) navTarget = _vecB.set(3.5, 7.6, 1.5);
        else if (dInCode && !gInCode) navTarget = _vecB.set(4.5, 7.6, 1.5);
      }
    }

    _vecA.set(navTarget.x - this.grannyPos.x, 0, navTarget.z - this.grannyPos.z);
    const flatLen = _vecA.length();
    const totalLen = this.grannyPos.distanceTo(target);
    if (totalLen < 1.25 && this.grannyState === 'patrol') {
      advanceWaypoint();
    } else if (totalLen < 1.35 && this.grannyState === 'investigate') {
      this.investigateTimer -= dt;
      if (this.investigateTimer <= 0) {
        this.grannyState = 'patrol';
        this.investigatePos = null;
      }
    } else if (flatLen > 0.06) {
      const moveSpeed =
        this.grannyState === 'chase'
          ? cfg.grannySpeed
          : this.grannyState === 'investigate'
            ? cfg.grannySpeed * 0.88
            : cfg.grannySpeed * 0.72;
      _vecA.normalize();

      const GRANNY_RADIUS = 0.33;
      const stepDist = moveSpeed * dt;

      // Proactively open ANY closed unlocked hinged door ahead within 2.5m BEFORE touching its collider!
      if (!this.grannyIsSpider) {
        for (const d of this.world.hingedDoors) {
          if (d.open) continue;
          const dy = Math.abs(d.position.y - (this.grannyPos.y + 1.25));
          if (dy < 2.0) {
            const dDist = Math.hypot(d.position.x - this.grannyPos.x, d.position.z - this.grannyPos.z);
            if (dDist < 2.5) {
              d.open = true;
              d.collider.minY = -999;
              d.collider.maxY = -998;
              if (this.doorSoundCooldown <= 0) {
                this.doorOpenPause = 0.32;
                this.doorSoundCooldown = 2.4;
                this.audio.playDoorOpen(d.isMetal);
              }
              break;
            }
          }
        }
      }

      // If Granny ever slightly overlaps a collider edge, gently nudge her out to the nearest free spot
      if (this.collidesAt(this.grannyPos.x, this.grannyPos.y, this.grannyPos.z, GRANNY_RADIUS)) {
        let freed = false;
        for (let r = 0.18; r <= 1.0 && !freed; r += 0.2) {
          for (let a = 0; a < 8; a++) {
            const ang = (a / 8) * Math.PI * 2;
            const ex = this.grannyPos.x + Math.cos(ang) * r;
            const ez = this.grannyPos.z + Math.sin(ang) * r;
            if (!this.collidesAt(ex, this.grannyPos.y, ez, GRANNY_RADIUS)) {
              this.grannyPos.x = ex;
              this.grannyPos.z = ez;
              freed = true;
              break;
            }
          }
        }
        if (!freed) {
          this.grannyPos.copy(this.grannyLastGoodPos);
        }
      }

      // Wide multi-angle steering biased by persistent avoidSide so she glides cleanly around corners & props
      const s = this.grannyAvoidSide;
      const steerAngles = [
        0,
        0.35 * s,
        -0.35 * s,
        0.72 * s,
        -0.72 * s,
        1.1 * s,
        -1.1 * s,
        1.5 * s,
        -1.5 * s,
        2.1 * s,
        -2.1 * s,
      ];
      let moved = false;
      let chosenDx = 0;
      let chosenDz = 0;
      const probeDist = Math.max(stepDist, 0.14);
      for (const ang of steerAngles) {
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const dirX = _vecA.x * ca - _vecA.z * sa;
        const dirZ = _vecA.x * sa + _vecA.z * ca;
        const nx = this.grannyPos.x + dirX * stepDist;
        const nz = this.grannyPos.z + dirZ * stepDist;
        const probeX = this.grannyPos.x + dirX * probeDist;
        const probeZ = this.grannyPos.z + dirZ * probeDist;
        if (
          !this.collidesAt(nx, this.grannyPos.y, nz, GRANNY_RADIUS) &&
          !this.collidesAt(probeX, this.grannyPos.y, probeZ, GRANNY_RADIUS * 0.9)
        ) {
          this.grannyPos.x = nx;
          this.grannyPos.z = nz;
          chosenDx = dirX;
          chosenDz = dirZ;
          moved = true;
          break;
        }
      }

      // Fallback X/Z wall-slide check
      if (!moved) {
        const tryX = this.grannyPos.x + _vecA.x * stepDist;
        const tryZ = this.grannyPos.z + _vecA.z * stepDist;
        if (!this.collidesAt(tryX, this.grannyPos.y, this.grannyPos.z, GRANNY_RADIUS)) {
          this.grannyPos.x = tryX;
          chosenDx = _vecA.x;
          moved = true;
        } else if (!this.collidesAt(this.grannyPos.x, this.grannyPos.y, tryZ, GRANNY_RADIUS)) {
          this.grannyPos.z = tryZ;
          chosenDz = _vecA.z;
          moved = true;
        }
      }

      if (moved) {
        this.grannyStuckTimer = 0;
        this.grannyLastGoodPos.copy(this.grannyPos);
        this.grannyFacing.set(chosenDx, 0, chosenDz).normalize();
        const groundY = this.world.groundHeightAt(this.grannyPos.x, this.grannyPos.z, this.grannyPos.y);
        this.grannyPos.y = THREE.MathUtils.damp(this.grannyPos.y, groundY, 9.0, dt);
        this.granny.root.position.copy(this.grannyPos);
        this.granny.root.lookAt(
          this.grannyPos.x + this.grannyFacing.x,
          this.grannyPos.y,
          this.grannyPos.z + this.grannyFacing.z,
        );

        // Stride-synced 3D Spatial Granny / Spider / Boss Footsteps with wall/door occlusion
        this.grannyStepAccum += stepDist;
        const isBossArea = this.grannyPos.y < -1.8 && this.grannyPos.x > -1.2 && !this.grannyIsSpider;
        const gStride = this.grannyIsSpider
          ? 0.38
          : isBossArea
            ? 0.94
            : this.grannyState === 'chase'
              ? 0.58
              : this.grannyState === 'investigate'
                ? this.grannyLeftFoot ? 0.68 : 0.84
                : this.grannyLeftFoot ? 0.72 : 0.96; // uneven creepy dragging limp on patrol
        if (this.grannyStepAccum >= gStride) {
          this.grannyStepAccum = 0;
          this.grannyLeftFoot = !this.grannyLeftFoot;
          const gSurf = this.world.surfaceAt(this.grannyPos.x, this.grannyPos.y, this.grannyPos.z);
          const gZone = this.world.zoneAt(this.grannyPos.x, this.grannyPos.y, this.grannyPos.z);
          const stepMode = this.grannyIsSpider
            ? 'spider'
            : isBossArea
              ? 'boss'
              : this.grannyState === 'chase'
                ? 'chase'
                : this.grannyState === 'investigate'
                  ? 'investigate'
                  : 'patrol';
          this.audio.playGrannyFootstep3D({
            x: this.grannyPos.x,
            y: this.grannyPos.y,
            z: this.grannyPos.z,
            surface: gSurf,
            mode: stepMode,
            occluded: this.isAudioOccludedFromPlayer(this.grannyPos.x, this.grannyPos.y, this.grannyPos.z),
            isKitchen: gZone === 'Kitchen & Pantry' || gZone === 'Pantry',
          });
        }
      } else {
        // Blocked by locked door/corner — flip avoid direction and pick next reachable waypoint quickly
        this.grannyStuckTimer += dt;
        if (this.grannyStuckTimer > 0.75) {
          this.grannyStuckTimer = 0;
          advanceWaypoint();
          if (this.grannyState === 'investigate') {
            this.grannyState = 'patrol';
            this.investigatePos = null;
          }
        }
      }
    }

    this.granny.updateAnimation(
      this.elapsed,
      dt,
      this.grannyState === 'chase' ? 'chase' : 'patrol',
    );

    // Jumpscare check (strictly respects unseen hiding spots!)
    const canCatch = this.hidingKind === 'none' || this.sawPlayerEnterHiding;
    if (canCatch && dist < 1.55 && Math.abs(this.grannyPos.y - this.playerPos.y) < 1.4 && this.screen === 'playing') {
      if (this.hidingKind !== 'none') this.exitHiding(true);
      this.triggerJumpscare();
    }
  }

  private updateAtmosphere(dt: number) {
    // Flickering practical bulbs
    for (const fl of this.world.flickerLights) {
      const wave = Math.sin(this.elapsed * fl.speed + fl.phase);
      const stutter = wave > 0.92 ? 0.45 : 1.0;
      fl.light.intensity = fl.base * (0.88 + Math.sin(this.elapsed * 2.1 + fl.phase) * 0.12) * stutter;
    }

    // Subtle dust drift & water shimmer
    this.world.dustPoints.rotation.y += dt * 0.015;
    this.world.waterMesh.position.y = -0.35 + Math.sin(this.elapsed * 1.1) * 0.04;

    // Gentle hover/bob on visible pickup items for effortless visual readability
    for (const pm of this.world.pickupMeshes) {
      if (pm.visible) {
        pm.rotation.y += dt * 0.65;
      }
    }

    // Animate Drawers (slide open) & Storage Box Lids (hinged lift)
    for (const d of this.world.drawers) {
      const target = d.open ? 1 : 0;
      if (Math.abs(d.progress - target) > 0.002) {
        d.progress = THREE.MathUtils.damp(d.progress, target, 9, dt);
        if (d.style === 'slide') {
          d.mover.position.copy(d.basePos).addScaledVector(d.slideDelta, d.progress);
        } else {
          d.mover.rotation.x = -d.progress * Math.PI * 0.56;
        }
      }
    }

    // Animate Almira hinged wooden twin doors
    for (const spot of this.world.hidingSpots) {
      if (spot.doorL && spot.doorR) {
        spot.doorOpen = THREE.MathUtils.damp(spot.doorOpen, spot.doorTarget, 8, dt);
        spot.doorL.rotation.y = -spot.doorOpen * Math.PI * 0.55;
        spot.doorR.rotation.y = spot.doorOpen * Math.PI * 0.55;
      }
    }

    // Animate interactive hinged room doors
    for (const d of this.world.hingedDoors) {
      const target = d.open ? 1 : 0;
      if (Math.abs(d.progress - target) > 0.002) {
        d.progress = THREE.MathUtils.damp(d.progress, target, 8, dt);
        d.pivot.rotation.y = d.progress * d.openAngle;
      }
    }

    // Animate unlocked Study, Attic, Backyard doors + sliding Sewer Grate & Boss Tunnel Gate
    const studyTarget = this.studyDoorOpen ? 1 : 0;
    if (Math.abs(this.studyDoorProgress - studyTarget) > 0.002) {
      this.studyDoorProgress = THREE.MathUtils.damp(this.studyDoorProgress, studyTarget, 6.5, dt);
      this.world.studyDoorGroup.rotation.y = -this.studyDoorProgress * Math.PI * 0.58;
    }
    const atticTarget = this.atticDoorOpen ? 1 : 0;
    if (Math.abs(this.atticDoorProgress - atticTarget) > 0.002) {
      this.atticDoorProgress = THREE.MathUtils.damp(this.atticDoorProgress, atticTarget, 6.5, dt);
      this.world.atticDoorGroup.rotation.y = this.atticDoorProgress * Math.PI * 0.58;
    }
    const backTarget = this.backyardDoorOpen ? 1 : 0;
    if (Math.abs(this.backyardDoorProgress - backTarget) > 0.002) {
      this.backyardDoorProgress = THREE.MathUtils.damp(this.backyardDoorProgress, backTarget, 6.5, dt);
      this.world.backyardDoorGroup.rotation.y = -this.backyardDoorProgress * Math.PI * 0.58;
    }
    const sewerTarget = this.sewerGateOpen ? 1 : 0;
    if (Math.abs(this.sewerGateProgress - sewerTarget) > 0.002) {
      this.sewerGateProgress = THREE.MathUtils.damp(this.sewerGateProgress, sewerTarget, 3.8, dt);
      this.world.sewerGateMesh.position.y = -2.2 + this.sewerGateProgress * 2.95;
    }
    const tunnelTarget = this.tunnelGateOpen ? 1 : 0;
    if (Math.abs(this.tunnelGateProgress - tunnelTarget) > 0.002) {
      this.tunnelGateProgress = THREE.MathUtils.damp(this.tunnelGateProgress, tunnelTarget, 4.2, dt);
      this.world.tunnelGateMesh.position.y = -2.18 + this.tunnelGateProgress * 3.0;
    }

    // Periodic toxic steam puff in Boiler Room
    this.steamAccum += dt;
    if (this.steamAccum >= 1.6) {
      this.steamAccum = 0;
      _vecA.set(6, -3.1, -13.5);
      this.spawnParticleBurst(_vecA, 'steam', 2);
    }

    // Advance pooled particle bursts
    for (let i = this.activeBursts.length - 1; i >= 0; i--) {
      const b = this.activeBursts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.scene.remove(b.mesh);
        this.activeBursts.splice(i, 1);
        continue;
      }
      b.vel.y -= b.gravity * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      if (b.grow > 0) {
        const s = 1 + (b.life / b.maxLife) * b.grow;
        b.mesh.scale.setScalar(s);
      }
    }

    if (this.messageTimer > 0) {
      this.messageTimer -= dt;
      if (this.messageTimer <= 0) this.message = null;
    }
  }

  private emitHud() {
    const zone = this.world.zoneAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    const dist = this.grannyState === 'disabled' || this.grannyState === 'respawning' ? 99 : this.grannyPos.distanceTo(this.playerPos);
    const threatLevel =
      this.screen !== 'playing' || this.grannyState === 'disabled' || this.grannyState === 'respawning'
        ? 0
        : THREE.MathUtils.clamp(1 - (dist - 2) / 14, 0, 1);

    const interact = this.screen === 'playing' && !this.activeHidingSpot ? this.findClosestInteractable() : null;
    const floorLabel = this.world.floorLabelAt(this.playerPos.y);

    this.callbacks.onHudUpdate({
      day: this.day,
      maxDays: DIFFICULTY_CONFIGS[this.options.difficulty].maxDays,
      floorLabel,
      zone,
      inventory: [...this.inventory],
      activeSlot: this.activeSlot,
      shells: this.shells,
      maxShells: this.maxShells,
      reserveShells: this.reserveShells,
      pepperUses: this.pepperUses,
      flashlightOn: this.flashlightOn,
      crouching: this.crouching,
      sprinting: this.sprinting,
      hidingKind: this.hidingKind,
      grannyDistance: dist,
      grannyState: this.grannyState,
      grannyIsSpider: this.grannyIsSpider,
      grannyRespawnTimer: Math.max(0, Math.ceil(this.grannyRespawnTimer)),
      grannyStunTimer: Math.max(0, Math.ceil(this.grannyStunTimer)),
      graceTimer: Math.max(0, Math.ceil(this.graceTimer)),
      bossHits: this.escapeProgress.bossHits,
      spiritRescued: this.escapeProgress.spiritRescued,
      interactPrompt: this.activeHidingSpot
        ? this.hidingKind === 'bed'
          ? 'Exit from under Bed'
          : 'Exit Almira'
        : interact
          ? interact.label
          : null,
      interactActionLabel: this.activeHidingSpot
        ? 'Exit'
        : interact
          ? interact.kind === 'pickup'
            ? 'Take'
            : interact.kind === 'note'
              ? 'Read'
              : interact.kind === 'hinged_door'
                ? this.world.hingedDoors.find((d) => d.id === interact.doorId)?.open
                  ? 'Close'
                  : 'Open'
                : interact.kind === 'drawer'
                  ? this.world.drawers.find((d) => d.id === interact.drawerId)?.open
                    ? 'Close'
                    : 'Open'
                  : interact.kind === 'hide_bed' || interact.kind === 'hide_almira'
                    ? 'Hide'
                    : 'Use'
          : null,
      message: this.message,
      noteOpen: this.noteOpen,
      escapeProgress: {
        ...this.escapeProgress,
        mainDoor: { ...this.escapeProgress.mainDoor },
        car: { ...this.escapeProgress.car },
        boat: { ...this.escapeProgress.boat },
        sewer: { ...this.escapeProgress.sewer },
      },
      threatLevel,
      pointerLocked: this.pointerLocked,
      isFrozenEffect: this.isFrozenEffect,
      muted: false,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    this.updateAtmosphere(dt);

    if (this.screen === 'menu' || this.screen === 'options') {
      // Live animated Granny in dark hallway menu
      this.granny.updateAnimation(this.elapsed, dt, 'menu');
      this.camera.position.x = -0.3 + Math.sin(this.elapsed * 0.35) * 0.14;
      this.camera.position.y = 1.55 + Math.sin(this.elapsed * 0.6) * 0.04;
      this.camera.lookAt(0.15, 1.38, 2.0);
      this.audio.setMusicState('menu');
      this.audio.update(dt, 'Entrance Hall', 0, false);
    } else if (this.screen === 'wakeup') {
      this.wakeupProgress += dt / 2.6;
      const t = Math.min(1, this.wakeupProgress);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.set(
        THREE.MathUtils.lerp(-9.2, -7.6, ease),
        THREE.MathUtils.lerp(4.45, 5.42, ease),
        THREE.MathUtils.lerp(8.2, 7.2, ease),
      );
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(
        THREE.MathUtils.lerp(0.65, -0.05, ease),
        THREE.MathUtils.lerp(Math.PI * 0.55, Math.PI * 0.85, ease),
        THREE.MathUtils.lerp(0.55, 0, ease),
      );
      if (t >= 1) {
        this.screen = 'playing';
        this.callbacks.onWakeupDone();
        this.emitHud();
      }
    } else if (this.screen === 'playing' && !this.noteOpen) {
      this.updatePlayer(dt);
      this.updateGranny(dt);

      const zone = this.world.zoneAt(this.playerPos.x, this.playerPos.y, this.playerPos.z);
      const dist = this.grannyState === 'disabled' || this.grannyState === 'respawning' ? 99 : this.grannyPos.distanceTo(this.playerPos);
      const threat = THREE.MathUtils.clamp(1 - (dist - 2) / 14, 0, 1);
      this.audio.setMusicState(this.grannyState === 'chase' ? 'chase' : threat > 0.32 ? 'tension' : 'explore');
      this.audio.update(dt, zone, threat, true);
    } else if (this.screen === 'escaped') {
      this.audio.setMusicState('victory');
      this.audio.update(dt, 'Backyard & Dock', 0, false);
    }

    // Keep Web Audio 3D listener synced strictly to camera ear position & orientation
    try {
      this.camera.getWorldDirection(_forward);
      this.audio.updateListener(this.camera.position, _forward, _up);
    } catch {
      // ignore listener sync errors on legacy WebViews
    }

    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      // skip transient WebGL frame error
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.12 && this.screen === 'playing') {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('orientationchange', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    this.audio.dispose();
    this.mats.dispose();
    this.renderer.dispose();
  }
}
