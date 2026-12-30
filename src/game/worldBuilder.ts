import * as THREE from 'three';
import type { PbrMaterialSet } from './textures';
import type { HidingKind, ItemId, RoomZone, SurfaceType } from './types';

export interface WallCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export type InteractKind =
  | 'pickup'
  | 'drawer'
  | 'hinged_door'
  | 'hide_bed'
  | 'hide_almira'
  | 'barricade'
  | 'door_main'
  | 'door_study'
  | 'door_attic'
  | 'door_backyard'
  | 'tunnel_gate'
  | 'bookshelf'
  | 'car'
  | 'boat'
  | 'sewer_gate'
  | 'fuse_box'
  | 'boss_altar'
  | 'note';

export interface WorldInteractable {
  id: string;
  kind: InteractKind;
  label: string;
  mesh: THREE.Object3D;
  position: THREE.Vector3;
  itemId?: ItemId;
  active: boolean;
  radius: number;
  drawerId?: string;
  hidingId?: string;
  barricadeId?: string;
  doorId?: string;
}

export interface HingedDoor {
  id: string;
  pivot: THREE.Group;
  collider: WallCollider;
  open: boolean;
  openAngle: number;
  progress: number;
  isMetal: boolean;
  closedBounds: { minY: number; maxY: number };
  position: THREE.Vector3;
}

export interface AnimatedDrawer {
  id: string;
  style: 'slide' | 'lid';
  isMetal: boolean;
  mover: THREE.Object3D;
  open: boolean;
  progress: number;
  basePos: THREE.Vector3;
  slideDelta: THREE.Vector3;
  hiddenPickupId?: string;
}

export interface HidingSpot {
  id: string;
  kind: Exclude<HidingKind, 'none'>;
  label: string;
  insidePos: THREE.Vector3;
  exitPos: THREE.Vector3;
  insideYaw: number;
  doorL?: THREE.Object3D;
  doorR?: THREE.Object3D;
  doorOpen: number;
  doorTarget: number;
}

export interface DestructibleBarricade {
  id: string;
  mesh: THREE.Mesh;
  collider: WallCollider;
  broken: boolean;
}

export interface BuiltWorld {
  group: THREE.Group;
  colliders: WallCollider[];
  interactables: WorldInteractable[];
  hingedDoors: HingedDoor[];
  drawers: AnimatedDrawer[];
  hidingSpots: HidingSpot[];
  barricades: DestructibleBarricade[];
  pickupMeshes: THREE.Object3D[];
  flickerLights: Array<{ light: THREE.PointLight; base: number; speed: number; phase: number }>;
  dustPoints: THREE.Points;
  waterMesh: THREE.Mesh;
  bookshelfGroup: THREE.Group;
  studyDoorGroup: THREE.Group;
  atticDoorGroup: THREE.Group;
  backyardDoorGroup: THREE.Group;
  mainDoorGroup: THREE.Group;
  sewerGateMesh: THREE.Object3D;
  tunnelGateMesh: THREE.Object3D;
  spiritUrnMesh: THREE.Group;
  studySecretPickupIds: string[];
  wayPointsHouse: THREE.Vector3[];
  wayPointsUnderground: THREE.Vector3[];
  groundHeightAt: (x: number, z: number, currentY: number) => number;
  zoneAt: (x: number, y: number, z: number) => RoomZone;
  floorLabelAt: (y: number) => string;
  surfaceAt: (x: number, y: number, z: number) => SurfaceType;
}

function makePropPickup(id: ItemId, mats: PbrMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const glow = new THREE.PointLight(
    id === 'spirit_urn' ? 0xf5c542 : id === 'shotgun' ? 0xe07a5f : 0xf0dfa8,
    0.95,
    3.2,
  );
  glow.position.y = 0.28;
  g.add(glow);

  if (id === 'shotgun') {
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.36), mats.itemShotgunWood);
    stock.position.set(0, 0.08, -0.22);
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.28), mats.itemShotgunMetal);
    receiver.position.set(0, 0.1, 0.06);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 8), mats.itemShotgunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.12, 0.44);
    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 8), mats.itemShotgunWood);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, 0.08, 0.34);
    g.add(stock, receiver, barrel, pump);
  } else if (id === 'flashlight') {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 10), mats.metalBrushed);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.06;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.04, 0.09, 10), mats.pipeBronze);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.06, 0.16);
    const lens = new THREE.Mesh(
      new THREE.CircleGeometry(0.055, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
    );
    lens.position.set(0, 0.06, 0.21);
    g.add(body, head, lens);
  } else if (id === 'pepper_spray') {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12), mats.itemPepperSpray);
    can.position.y = 0.11;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.06, 10), mats.paintedRedMetal);
    cap.position.y = 0.24;
    g.add(can, cap);
  } else if (id === 'gas_can') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.18), mats.itemGasCan);
    body.position.y = 0.17;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 8), mats.pipeBronze);
    spout.position.set(0.08, 0.39, 0);
    g.add(body, spout);
  } else if (id === 'car_battery') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.22), mats.itemBattery);
    box.position.y = 0.12;
    const hvLabel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.008), mats.signHighVoltage);
    hvLabel.position.set(0, 0.12, 0.114);
    const termL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8), mats.pipeBronze);
    termL.position.set(-0.09, 0.26, 0);
    const termR = termL.clone();
    termR.position.x = 0.09;
    g.add(box, hvLabel, termL, termR);
  } else if (id === 'cogwheel') {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 8, 12), mats.rustOrange);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.y = 0.1;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), mats.pipeBronze);
    hub.position.y = 0.1;
    g.add(wheel, hub);
  } else if (id === 'sewer_valve') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 14), mats.paintedRedMetal);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.03), mats.paintedRedMetal);
    spoke.position.y = 0.12;
    g.add(rim, spoke);
  } else if (id === 'spirit_urn') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.14, 14), mats.pipeBronze);
    base.position.y = 0.07;
    const belly = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        emissive: 0x7d5d12,
        emissiveIntensity: 0.72,
        roughness: 0.28,
        metalness: 0.9,
      }),
    );
    belly.scale.y = 1.25;
    belly.position.y = 0.28;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 12), mats.pipeBronze);
    neck.position.y = 0.52;
    g.add(base, belly, neck);
  } else if (id === 'note_blood' || id === 'note_code') {
    const page = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.015, 0.3),
      id === 'note_blood' ? mats.itemNoteBlood : mats.paperTan,
    );
    page.position.y = 0.03;
    g.add(page);
  } else if (id === 'fuse') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), mats.signHighVoltage);
    tube.rotation.z = Math.PI / 2;
    tube.position.y = 0.08;
    const capL = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 10), mats.pipeBronze);
    capL.rotation.z = Math.PI / 2;
    capL.position.set(-0.11, 0.08, 0);
    const capR = capL.clone();
    capR.position.x = 0.11;
    g.add(tube, capL, capR);
  } else if (id === 'bird_seed') {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), mats.itemBirdSeed);
    bag.position.y = 0.14;
    g.add(bag);
  } else {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.065, 0.018, 8, 12),
      new THREE.MeshStandardMaterial({
        color:
          id === 'master_key'
            ? 0xebd06a
            : id === 'attic_key'
              ? 0xc9b082
              : id === 'boat_key'
                ? 0x89bcc8
                : 0xd4b276,
        emissive: id === 'master_key' ? 0x5c4808 : id === 'attic_key' ? 0x3b2c12 : 0x2b2210,
        emissiveIntensity: 0.5,
        roughness: 0.25,
        metalness: 0.92,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.06, -0.06);
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.022, 0.2), mats.pipeBronze);
    shaft.position.set(0, 0.06, 0.07);
    g.add(ring, shaft);
  }
  return g;
}

export function buildHorrorWorld(mats: PbrMaterialSet): BuiltWorld {
  const group = new THREE.Group();
  const colliders: WallCollider[] = [];
  const interactables: WorldInteractable[] = [];
  const hingedDoors: HingedDoor[] = [];
  const drawers: AnimatedDrawer[] = [];
  const hidingSpots: HidingSpot[] = [];
  const barricades: DestructibleBarricade[] = [];
  const pickupMeshes: THREE.Object3D[] = [];
  const flickerLights: Array<{ light: THREE.PointLight; base: number; speed: number; phase: number }> = [];

  const H0 = 0;
  const H1 = 3.8;
  const H2 = 7.6;
  const HB = -3.6;
  const WH = 3.6;
  const SLAB_T = 0.28; // Solid 28cm floor/ceiling slabs (zero paper-thin voids!)

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = true,
    receiveShadow = true,
    castShadow = false,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = receiveShadow;
    mesh.castShadow = castShadow;
    group.add(mesh);
    if (collide) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minY: y - h / 2,
        maxY: y + h / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  };

  // Solid wall with baseboard skirting strip + clean ceiling overlap (zero gaps/light leaks)
  const addWall = (
    w: number,
    h: number,
    d: number,
    x: number,
    floorY: number,
    z: number,
    mat: THREE.Material,
    collide = true,
  ) => {
    const wall = addBox(w, h + 0.08, d, x, floorY + h / 2, z, mat, collide, true, false);
    const baseW = w > d ? w + 0.08 : w + 0.08;
    const baseD = d > w ? d + 0.08 : d + 0.08;
    addBox(baseW, 0.18, baseD, x, floorY + 0.09, z, mats.woodWallRotten, false, true, false);
    return wall;
  };

  // Solid overlapping corner/junction pillar sealing wall joints seamlessly (zero hairline seams)
  const addCornerPillar = (x: number, floorY: number, z: number, mat: THREE.Material, size = 0.44) => {
    addBox(size, WH + 0.12, size, x, floorY + WH / 2, z, mat, false, true, false);
    addBox(size + 0.08, 0.2, size + 0.08, x, floorY + 0.1, z, mats.woodWallRotten, false, true, false);
  };

  // Framed 4-pane grimy window inset on walls (zero open holes to void)
  const windowGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x26323d,
    emissive: 0x0e1824,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.65,
    clearcoat: 1.0,
    opacity: 0.85,
  });
  const addWindow = (x: number, y: number, z: number, rotY: number) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), windowGlassMat);
    const frameT = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.1, 0.12), mats.woodWallRotten);
    frameT.position.y = 0.68;
    const frameB = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 0.18), mats.woodWallRotten);
    frameB.position.y = -0.68;
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.44, 0.12), mats.woodWallRotten);
    frameL.position.x = -0.78;
    const frameR = frameL.clone();
    frameR.position.x = 0.78;
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.08), mats.woodWallRotten);
    const barH = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 0.08), mats.woodWallRotten);
    wg.add(pane, frameT, frameB, frameL, frameR, barV, barH);
    group.add(wg);
  };

  // Properly framed Hinged 3D Interior Door with lintel header, jambs, handle, collision & animation
  const addHingedDoor = (
    id: string,
    x: number,
    floorY: number,
    z: number,
    axis: 'x' | 'z', // wall runs along 'x' or 'z'
    width: number,
    isMetal: boolean,
    label: string,
    openAngle = Math.PI * 0.54,
  ) => {
    const doorH = 2.55;
    // Wall lintel filling gap tightly from top of doorway to ceiling (zero gap!)
    const lintelH = WH - doorH;
    if (axis === 'z') {
      addBox(0.32, lintelH, width + 0.24, x, floorY + doorH + lintelH / 2, z, isMetal ? mats.concreteDark : mats.plasterBeige, false);
      // Door jamb trim posts
      addBox(0.36, doorH, 0.1, x, floorY + doorH / 2, z - width / 2, mats.woodWallRotten, false);
      addBox(0.36, doorH, 0.1, x, floorY + doorH / 2, z + width / 2, mats.woodWallRotten, false);
    } else {
      addBox(width + 0.24, lintelH, 0.32, x, floorY + doorH + lintelH / 2, z, isMetal ? mats.concreteDark : mats.plasterBeige, false);
      addBox(0.1, doorH, 0.36, x - width / 2, floorY + doorH / 2, z, mats.woodWallRotten, false);
      addBox(0.1, doorH, 0.36, x + width / 2, floorY + doorH / 2, z, mats.woodWallRotten, false);
    }

    const pivot = new THREE.Group();
    if (axis === 'z') {
      pivot.position.set(x, floorY + doorH / 2, z - width / 2 + 0.05);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, doorH - 0.06, width - 0.12),
        isMetal ? mats.doorMetal : mats.doorWood,
      );
      leaf.position.set(0, 0, (width - 0.12) / 2);
      const knobA = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.pipeBronze);
      knobA.position.set(0.1, -0.1, width - 0.28);
      const knobB = knobA.clone();
      knobB.position.x = -0.1;
      pivot.add(leaf, knobA, knobB);
    } else {
      pivot.position.set(x - width / 2 + 0.05, floorY + doorH / 2, z);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.12, doorH - 0.06, 0.12),
        isMetal ? mats.doorMetal : mats.doorWood,
      );
      leaf.position.set((width - 0.12) / 2, 0, 0);
      const knobA = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.pipeBronze);
      knobA.position.set(width - 0.28, -0.1, 0.1);
      const knobB = knobA.clone();
      knobB.position.z = -0.1;
      pivot.add(leaf, knobA, knobB);
    }
    group.add(pivot);

    const collider: WallCollider =
      axis === 'z'
        ? { minX: x - 0.18, maxX: x + 0.18, minY: floorY, maxY: floorY + doorH, minZ: z - width / 2, maxZ: z + width / 2, tag: `door_${id}` }
        : { minX: x - width / 2, maxX: x + width / 2, minY: floorY, maxY: floorY + doorH, minZ: z - 0.18, maxZ: z + 0.18, tag: `door_${id}` };
    colliders.push(collider);

    hingedDoors.push({
      id,
      pivot,
      collider,
      open: false,
      openAngle,
      progress: 0,
      isMetal,
      closedBounds: { minY: floorY, maxY: floorY + doorH },
      position: new THREE.Vector3(x, floorY + 1.25, z),
    });

    interactables.push({
      id: `inter_door_${id}`,
      kind: 'hinged_door',
      label,
      mesh: pivot,
      position: new THREE.Vector3(x, floorY + 1.3, z),
      active: true,
      radius: 2.55,
      doorId: id,
    });
  };

  // Solid, realistic Staircase with full-height risers, side stringers, handrails, posts, and zero floating steps
  const addSolidStaircase = (
    xCenter: number,
    zStart: number,
    zEnd: number,
    yStart: number,
    yEnd: number,
    width: number,
    steps: number,
    matTread: THREE.Material,
    matRiser: THREE.Material,
    matRail: THREE.Material,
  ) => {
    const dir = zEnd > zStart ? 1 : -1;
    const totalDepth = Math.abs(zEnd - zStart);
    const stepD = totalDepth / steps;
    const goingUp = yEnd > yStart;
    const yBase = Math.min(yStart, yEnd);
    const totalRise = Math.abs(yEnd - yStart);

    for (let i = 0; i < steps; i++) {
      const frac = (i + 1) / steps;
      const topY = goingUp ? yStart + frac * totalRise : yStart - (i / steps) * totalRise;
      const blockH = Math.max(0.24, topY - yBase);
      const sz = zStart + dir * (i + 0.5) * stepD;
      // Solid riser/block extending continuously from lower floor up to tread (zero floating gap!)
      addBox(width, blockH, stepD + 0.04, xCenter, yBase + blockH / 2, sz, matRiser, false, true, false);
      // Distinct overlapping tread nosing cap
      addBox(width + 0.06, 0.07, stepD + 0.08, xCenter, topY - 0.02, sz, matTread, false, true, false);
    }

    // Flush landing edge trim at bottom & top
    addBox(width + 0.3, 0.14, 0.24, xCenter, yStart - 0.05, zStart, matTread, false);
    addBox(width + 0.3, 0.14, 0.24, xCenter, yEnd - 0.05, zEnd, matTread, false);

    // Side stringers + Handrails + vertical posts on BOTH sides
    const slopeLen = Math.hypot(totalDepth, totalRise);
    const slopeAngle = Math.atan2(yEnd - yStart, totalDepth);
    const midZ = (zStart + zEnd) / 2;
    const midY = (yStart + yEnd) / 2;

    [-1, 1].forEach((side) => {
      const sx = xCenter + side * (width / 2 + 0.08);
      // Angled stringer skirt beam
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, slopeLen + 0.25), matRiser);
      stringer.position.set(sx, midY + 0.1, midZ);
      stringer.rotation.x = goingUp ? slopeAngle : -Math.abs(slopeAngle);
      group.add(stringer);

      // Angled handrail bar
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, slopeLen + 0.2), matRail);
      rail.position.set(sx, midY + 0.96, midZ);
      rail.rotation.x = goingUp ? slopeAngle : -Math.abs(slopeAngle);
      group.add(rail);

      // Vertical guardrail posts at bottom, middle, top
      [0, 0.5, 1].forEach((t) => {
        const pz = THREE.MathUtils.lerp(zStart, zEnd, t);
        const py = THREE.MathUtils.lerp(yStart, yEnd, t);
        addBox(0.1, 0.98, 0.1, sx, py + 0.48, pz, matRail, false);
      });
    });
  };

  const addLight = (
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
    distance: number,
    flicker = false,
  ) => {
    const pl = new THREE.PointLight(color, intensity, distance, 1.35);
    pl.position.set(x, y, z);
    group.add(pl);
    if (flicker) {
      flickerLights.push({
        light: pl,
        base: intensity,
        speed: 4 + Math.random() * 7,
        phase: Math.random() * 10,
      });
    }
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color }),
    );
    bulb.position.set(x, y + 0.12, z);
    group.add(bulb);
    return pl;
  };

  const addPickup = (id: ItemId, x: number, y: number, z: number, label: string, startsHidden = false) => {
    const mesh = makePropPickup(id, mats);
    mesh.position.set(x, y, z);
    mesh.visible = !startsHidden;
    group.add(mesh);
    pickupMeshes.push(mesh);
    const interId = `pickup_${id}_${Math.round(x * 10)}_${Math.round(z * 10)}`;
    interactables.push({
      id: interId,
      kind: id === 'note_blood' || id === 'note_code' ? 'note' : 'pickup',
      label,
      mesh,
      position: new THREE.Vector3(x, y + 0.25, z),
      itemId: id,
      active: !startsHidden,
      radius: 2.4,
    });
    return { mesh, interId };
  };

  const addDrawerUnit = (
    id: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    isMetal: boolean,
    label: string,
    itemInside?: { itemId: ItemId; itemLabel: string },
  ) => {
    const cabinet = new THREE.Group();
    cabinet.position.set(x, y, z);
    cabinet.rotation.y = rotY;
    const bodyMat = isMetal ? mats.doorMetal : mats.woodWallRotten;
    const frontMat = isMetal ? mats.rustOrange : mats.doorWood;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.56), bodyMat);
    frame.position.y = 0.39;
    frame.castShadow = true;
    frame.receiveShadow = true;
    cabinet.add(frame);

    const topLip = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.62), mats.metalBrushed);
    topLip.position.y = 0.8;
    cabinet.add(topLip);

    const drawerGroup = new THREE.Group();
    drawerGroup.position.set(0, 0.52, 0.08);
    const dFront = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.06), frontMat);
    dFront.position.set(0, 0, 0.22);
    const dFloor = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.04, 0.42), bodyMat);
    dFloor.position.set(0, -0.1, 0);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.06), mats.pipeBronze);
    handle.position.set(0, 0.02, 0.28);
    drawerGroup.add(dFront, dFloor, handle);
    cabinet.add(drawerGroup);
    group.add(cabinet);

    colliders.push({
      minX: x - 0.52,
      maxX: x + 0.52,
      minY: y,
      maxY: y + 0.86,
      minZ: z - 0.52,
      maxZ: z + 0.52,
    });

    let hiddenPickupId: string | undefined;
    if (itemInside) {
      const forwardDir = new THREE.Vector3(0, 0, 0.55).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const { interId } = addPickup(
        itemInside.itemId,
        x + forwardDir.x,
        y + 0.84,
        z + forwardDir.z,
        itemInside.itemLabel,
        true,
      );
      hiddenPickupId = interId;
    }

    drawers.push({
      id,
      style: 'slide',
      isMetal,
      mover: drawerGroup,
      open: false,
      progress: 0,
      basePos: drawerGroup.position.clone(),
      slideDelta: new THREE.Vector3(0, 0, 0.44),
      hiddenPickupId,
    });

    const frontPos = new THREE.Vector3(0, 0.56, 0.65).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, y, z));
    interactables.push({
      id: `drawer_${id}`,
      kind: 'drawer',
      label,
      mesh: drawerGroup,
      position: frontPos,
      active: true,
      radius: 2.35,
      drawerId: id,
    });
  };

  const addStorageBox = (
    id: string,
    x: number,
    y: number,
    z: number,
    label: string,
    itemInside?: { itemId: ItemId; itemLabel: string },
  ) => {
    const crate = new THREE.Group();
    crate.position.set(x, y, z);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.58, 0.68), mats.woodDriftwood);
    body.position.y = 0.29;
    body.castShadow = true;
    body.receiveShadow = true;
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.7), mats.rustOrange);
    strapL.position.set(-0.28, 0.29, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.28;
    crate.add(body, strapL, strapR);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.58, -0.34);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.72), mats.doorWood);
    lid.position.set(0, 0.04, 0.36);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.05), mats.pipeBronze);
    clasp.position.set(0, 0.01, 0.73);
    lidPivot.add(lid, clasp);
    crate.add(lidPivot);
    group.add(crate);

    colliders.push({
      minX: x - 0.48,
      maxX: x + 0.48,
      minY: y,
      maxY: y + 0.64,
      minZ: z - 0.36,
      maxZ: z + 0.36,
    });

    let hiddenPickupId: string | undefined;
    if (itemInside) {
      const { interId } = addPickup(itemInside.itemId, x, y + 0.68, z, itemInside.itemLabel, true);
      hiddenPickupId = interId;
    }

    drawers.push({
      id,
      style: 'lid',
      isMetal: false,
      mover: lidPivot,
      open: false,
      progress: 0,
      basePos: lidPivot.position.clone(),
      slideDelta: new THREE.Vector3(0, 0, 0),
      hiddenPickupId,
    });

    interactables.push({
      id: `box_${id}`,
      kind: 'drawer',
      label,
      mesh: lidPivot,
      position: new THREE.Vector3(x, y + 0.58, z + 0.38),
      active: true,
      radius: 2.35,
      drawerId: id,
    });
  };

  const addAlmira = (id: string, x: number, y: number, z: number, rotY: number, label: string) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;

    const back = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.3, 0.1), mats.woodWallRotten);
    back.position.set(0, 1.15, -0.45);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 0.96), mats.woodWallRotten);
    sideL.position.set(-0.68, 1.15, 0);
    const sideR = sideL.clone();
    sideR.position.x = 0.68;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 1.04), mats.doorWood);
    top.position.set(0, 2.32, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 1.0), mats.doorWood);
    base.position.set(0, 0.06, 0);

    const pivotL = new THREE.Group();
    pivotL.position.set(-0.64, 1.15, 0.45);
    const doorL = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.16, 0.06), mats.doorWood);
    doorL.position.set(0.31, 0, 0);
    const knobL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.pipeBronze);
    knobL.position.set(0.54, 0, 0.055);
    pivotL.add(doorL, knobL);

    const pivotR = new THREE.Group();
    pivotR.position.set(0.64, 1.15, 0.45);
    const doorR = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.16, 0.06), mats.doorWood);
    doorR.position.set(-0.31, 0, 0);
    const knobR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), mats.pipeBronze);
    knobR.position.set(-0.54, 0, 0.055);
    pivotR.add(doorR, knobR);

    g.add(back, sideL, sideR, top, base, pivotL, pivotR);
    group.add(g);

    const rotVec = (vx: number, vy: number, vz: number) =>
      new THREE.Vector3(vx, vy, vz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, y, z));

    colliders.push({
      minX: x - 0.72,
      maxX: x + 0.72,
      minY: y,
      maxY: y + 2.35,
      minZ: z - 0.56,
      maxZ: z + 0.56,
    });

    hidingSpots.push({
      id,
      kind: 'almira',
      label,
      insidePos: rotVec(0, 0, 0.02),
      exitPos: rotVec(0, 0, 1.32),
      insideYaw: rotY,
      doorL: pivotL,
      doorR: pivotR,
      doorOpen: 0,
      doorTarget: 0,
    });

    interactables.push({
      id: `almira_${id}`,
      kind: 'hide_almira',
      label,
      mesh: g,
      position: rotVec(0, 1.2, 0.78),
      active: true,
      radius: 2.5,
      hidingId: id,
    });
  };

  // =========================================================================
  // 1. FLOOR 0 — GROUND LEVEL (DOUBLE-SIDE LOOP ACCESS & WIDE 2.4m STAIR LANDINGS)
  // Cutout for basement stairs: x in [4.0, 7.2], z in [-9.5, -2.2]
  // Wide clear North landing behind basement stairs: z in [-12.0, -9.5]
  // =========================================================================
  addBox(8, SLAB_T, 16, 0, H0 - SLAB_T / 2, 4, mats.woodFloorDark, false); // Entrance Hall
  addBox(8, SLAB_T, 16, -8, H0 - SLAB_T / 2, 4, mats.woodFloorWarm, false); // Living Room
  addBox(8, SLAB_T, 16, 8, H0 - SLAB_T / 2, 4, mats.herringboneTile, false); // Kitchen & Pantry
  addBox(12, SLAB_T, 8, -6, H0 - SLAB_T / 2, -8, mats.concreteDark, false); // Garage
  addBox(4, SLAB_T, 8, 2, H0 - SLAB_T / 2, -8, mats.woodFloorDark, false); // Back Hall east of Garage
  addBox(4.8, SLAB_T, 8, 9.6, H0 - SLAB_T / 2, -8, mats.woodFloorDark, false); // East strip under up-stairs
  addBox(3.4, SLAB_T, 2.7, 5.6, H0 - SLAB_T / 2, -10.85, mats.concreteDark, false); // Wide North cross-landing behind basement stairs

  // Exterior Walls Floor 0 (flush grid-snapped with framed windows & Backyard doorway)
  addWall(24.4, WH, 0.36, 0, H0, 12, mats.plasterCracked); // South front wall
  addWall(0.36, WH, 24.4, -12, H0, 0, mats.plasterCracked); // West exterior
  addWall(0.36, WH, 24.4, 12, H0, 0, mats.plasterCracked); // East exterior
  addWall(12.2, WH, 0.36, -6, H0, -12, mats.concreteDark); // North Garage wall
  addWall(9.0, WH, 0.36, 7.6, H0, -12, mats.plasterCracked); // North East wall
  // LOCKED Backyard / Kitchen Back Door at x in [0.4, 2.8], z = -12 (requires Boiler power restored!)
  addBox(2.6, WH - 2.55, 0.36, 1.6, H0 + 2.55 + (WH - 2.55) / 2, -12.0, mats.plasterCracked, false);
  addBox(0.14, 2.55, 0.4, 0.4, H0 + 1.275, -12.0, mats.woodWallRotten, false);
  addBox(0.14, 2.55, 0.4, 2.8, H0 + 1.275, -12.0, mats.woodWallRotten, false);
  const backyardDoorGroup = new THREE.Group();
  backyardDoorGroup.position.set(0.45, H0 + 1.275, -12.0);
  const backLeaf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.5, 0.22), mats.doorMetal);
  backLeaf.position.set(1.15, 0, 0);
  const backBar = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.16, 0.26), mats.paintedRedMetal);
  backBar.position.set(1.15, -0.05, 0.04);
  const backPadlock = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.16), mats.pipeBronze);
  backPadlock.position.set(1.98, -0.18, 0.16);
  backyardDoorGroup.add(backLeaf, backBar, backPadlock);
  group.add(backyardDoorGroup);
  colliders.push({ minX: 0.4, maxX: 2.8, minY: H0, maxY: H0 + 2.55, minZ: -12.22, maxZ: -11.78, tag: 'backyard_door' });
  interactables.push({
    id: 'door_backyard',
    kind: 'door_backyard',
    label: 'Backyard Door (Locked — Restore Boiler Power)',
    mesh: backyardDoorGroup,
    position: new THREE.Vector3(1.6, H0 + 1.3, -11.3),
    active: true,
    radius: 2.8,
  });
  addWall(0.7, WH, 0.36, 0.1, H0, -12, mats.plasterCracked);
  addWall(0.7, WH, 0.36, 3.1, H0, -12, mats.plasterCracked);

  // Exterior & T-Junction Corner Pillars Floor 0 (zero light leaks / zero gaps)
  addCornerPillar(-12, H0, 12, mats.plasterCracked, 0.52);
  addCornerPillar(12, H0, 12, mats.plasterCracked, 0.52);
  addCornerPillar(-12, H0, -12, mats.concreteDark, 0.52);
  addCornerPillar(12, H0, -12, mats.plasterCracked, 0.52);
  addCornerPillar(-4, H0, 12, mats.plasterBeige);
  addCornerPillar(4, H0, 12, mats.plasterBeige);
  addCornerPillar(-4, H0, -4, mats.concreteDark);
  addCornerPillar(-12, H0, -4, mats.concreteDark);
  addCornerPillar(12, H0, 1.8, mats.plasterBeige);

  // Grimy 4-pane windows on Floor 0
  addWindow(-11.78, H0 + 1.85, 7.5, Math.PI / 2);
  addWindow(-11.78, H0 + 1.85, 1.5, Math.PI / 2);
  addWindow(11.78, H0 + 1.85, 7.5, -Math.PI / 2);
  addWindow(-7.8, H0 + 1.85, 11.78, Math.PI);
  addWindow(7.8, H0 + 1.85, 11.78, Math.PI);

  // Interior enclosed partition walls Floor 0 + Hinged 3D Doors + Double-Side Loop Archway!
  addWall(0.32, WH, 6.4, -4, H0, 8.9, mats.plasterBeige); // Hall/Living south (5.7..12.1)
  addWall(0.32, WH, 7.4, -4, H0, -0.35, mats.plasterBeige); // Hall/Living north (-4.05..3.35)
  addHingedDoor('living', -4, H0, 4.5, 'z', 2.4, false, 'Living Room Door');

  addWall(0.32, WH, 6.4, 4, H0, 8.9, mats.plasterBeige); // Hall/Kitchen south (5.7..12.1)
  // Short stub between Kitchen door (z=3.3) and Pantry cross-archway (z=0.5..2.0 stays open? no, door at z=1.8 wall)
  addWall(0.32, WH, 2.7, 4, H0, 2.0, mats.plasterBeige); // z=0.65..3.35 connecting Pantry wall tightly
  // Wide 2.6m OPEN ARCHWAY from Back Hall (x:0..4) <-> Pantry/Stairs (x:4..12) at z = -0.65 .. -3.25!
  addBox(0.34, WH - 2.55, 2.8, 4, H0 + 2.55 + (WH - 2.55) / 2, -0.65, mats.plasterBeige, false); // Arch header
  addHingedDoor('kitchen', 4, H0, 4.5, 'z', 2.4, false, 'Kitchen Door');

  addWall(6.4, WH, 0.32, -8.9, H0, -4, mats.concreteDark); // Garage wall west (-12.1..-5.7)
  addWall(3.4, WH, 0.32, -1.6, H0, -4, mats.concreteDark); // Garage wall east (-3.3..0.1)
  addHingedDoor('garage', -4.5, H0, -4, 'x', 2.6, true, 'Garage Door');
  addCornerPillar(0, H0, -4, mats.concreteDark);

  // Pantry partition enclosing Pantry (x: 4..12, z: -2.2..1.8) with doorway to Kitchen
  addWall(5.8, WH, 0.3, 9.2, H0, 1.8, mats.plasterBeige); // spans x=6.3..12.1 flush to east wall
  addHingedDoor('pantry', 5.2, H0, 1.8, 'x', 2.2, false, 'Pantry Door');
  addCornerPillar(4, H0, 1.8, mats.plasterBeige);

  // Main Exit Door Frame + Door
  addBox(0.24, 2.85, 0.36, -1.2, 1.425, 11.74, mats.woodWallRotten, false);
  addBox(0.24, 2.85, 0.36, 1.2, 1.425, 11.74, mats.woodWallRotten, false);
  addBox(2.64, 0.22, 0.38, 0, 2.85, 11.74, mats.woodWallRotten, false);
  const mainDoorGroup = new THREE.Group();
  const mainDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.7, 0.24), mats.doorWood);
  mainDoorMesh.position.set(0, 1.35, 11.72);
  const doorBar = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.16, 0.28), mats.rustOrange);
  doorBar.position.set(0, 1.25, 11.68);
  const mainKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), mats.pipeBronze);
  mainKnob.position.set(0.8, 1.2, 11.55);
  mainDoorGroup.add(mainDoorMesh, doorBar, mainKnob);
  group.add(mainDoorGroup);
  colliders.push({ minX: -1.2, maxX: 1.2, minY: H0, maxY: H0 + 2.8, minZ: 11.54, maxZ: 11.9, tag: 'main_door' });
  interactables.push({
    id: 'door_main',
    kind: 'door_main',
    label: 'Main Exit Door (Master Key + Cogwheel + Code)',
    mesh: mainDoorGroup,
    position: new THREE.Vector3(0, 1.35, 11.2),
    active: true,
    radius: 3.1,
  });

  // Upright framed Granny painting in Entrance Hall (uses uploaded upside-down-corrected asset)
  const paintingFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.02, 0.08), mats.woodWallRotten);
  paintingFrame.position.set(-3.76, H0 + 1.9, 9.2);
  paintingFrame.rotation.y = Math.PI / 2;
  const paintingCanvas = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.84), mats.grannyPainting);
  paintingCanvas.position.set(-3.71, H0 + 1.9, 9.2);
  paintingCanvas.rotation.y = Math.PI / 2;
  group.add(paintingFrame, paintingCanvas);

  // Living Room: Fireplace, Sofa, Almira, Drawer with Tan Code Note
  addBox(2.2, 1.8, 0.8, -11.3, 0.9, 5, mats.brickRed, true, true, true);
  addBox(1.5, 0.55, 1.0, -7.8, 0.275, 4.5, mats.woodWallRotten, true);
  addBox(2.4, 0.72, 0.9, -7.8, 0.36, 7.6, mats.grannyDress, true);
  addAlmira('almira_living', -11.15, H0, 9.8, Math.PI / 2, 'Hide in Living Room Almira');
  addDrawerUnit('drawer_living', -5.4, H0, 9.6, Math.PI, false, 'Living Room Drawer', {
    itemId: 'note_code',
    itemLabel: 'Tan Code Note (7419)',
  });

  const decalHall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), mats.bloodDecal);
  decalHall.rotation.x = -Math.PI / 2;
  decalHall.position.set(-0.6, 0.02, 5.5);
  group.add(decalHall);

  // Kitchen (Granny Fixed Initial Spawn Anchor: 8.4, 0, 5.2)
  addBox(2.4, 0.85, 1.3, 8.8, 0.425, 6.2, mats.woodWallRotten, true, true, true);
  addAlmira('almira_kitchen', 11.15, H0, 9.8, -Math.PI / 2, 'Hide in Kitchen Almira');
  addDrawerUnit('drawer_kitchen', 10.9, H0, 5.0, -Math.PI / 2, false, 'Kitchen Cabinet Drawer', {
    itemId: 'key_study',
    itemLabel: 'Study Key',
  });

  // Pantry Storage Crate (Pepper Spray) + Bird Seed bag (kept clear of stair approaches!)
  addBox(0.85, 1.8, 2.4, 11.4, H0 + 0.9, -0.1, mats.woodWallRotten, true);
  addPickup('bird_seed', 10.3, H0 + 0.05, 0.6, 'Bird Seed Bag');
  addStorageBox('box_pantry', 8.4, H0, 0.5, 'Open Pantry Storage Crate', {
    itemId: 'pepper_spray',
    itemLabel: 'Pepper Spray',
  });

  // Garage: Vintage Rusted Sedan + Metal Toolbox Drawer (Car Key)
  const carGroup = new THREE.Group();
  carGroup.position.set(-7.5, 0, -8.2);
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.58, 1.96), mats.rustTeal);
  lowerBody.position.y = 0.58;
  lowerBody.castShadow = true;
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.24, 1.88), mats.rustOrange);
  hood.position.set(1.45, 0.88, 0);
  hood.rotation.z = -0.06;
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 1.88), mats.rustTeal);
  trunk.position.set(-1.68, 0.86, 0);
  trunk.rotation.z = 0.05;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.14, 1.66), mats.rustOrange);
  roof.position.set(-0.18, 1.64, 0);
  const pillarGeo = new THREE.BoxGeometry(0.11, 0.78, 0.11);
  [
    [0.72, 1.28, 0.78],
    [0.72, 1.28, -0.78],
    [-1.08, 1.28, 0.78],
    [-1.08, 1.28, -0.78],
  ].forEach(([px, py, pz]) => {
    const p = new THREE.Mesh(pillarGeo, mats.rustTeal);
    p.position.set(px, py, pz);
    p.rotation.z = px > 0 ? 0.22 : -0.2;
    carGroup.add(p);
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b4d4f,
    roughness: 0.12,
    metalness: 0.75,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
  });
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.68), glassMat);
  windshield.position.set(0.84, 1.28, 0);
  windshield.rotation.order = 'YXZ';
  windshield.rotation.y = Math.PI / 2;
  windshield.rotation.x = -0.34;
  const rearGlass = windshield.clone();
  rearGlass.position.set(-1.18, 1.28, 0);
  rearGlass.rotation.y = -Math.PI / 2;
  rearGlass.rotation.x = -0.3;
  const bumperF = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 2.08), mats.metalBrushed);
  bumperF.position.set(2.3, 0.42, 0);
  const bumperR = bumperF.clone();
  bumperR.position.x = -2.3;
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 1.1), mats.grateIron);
  grille.position.set(2.26, 0.68, 0);
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 14), mats.metalBrushed);
  steering.position.set(0.45, 1.12, -0.38);
  steering.rotation.y = Math.PI / 2;
  carGroup.add(lowerBody, hood, trunk, roof, windshield, rearGlass, bumperF, bumperR, grille, steering);

  const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.26, 16);
  tireGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 12);
  rimGeo.rotateX(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x161617, roughness: 0.94 });
  [
    [-1.4, 0.38, 0.98],
    [1.4, 0.38, 0.98],
    [-1.4, 0.38, -0.98],
    [1.4, 0.38, -0.98],
  ].forEach(([wx, wy, wz]) => {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, wy, wz);
    const rim = new THREE.Mesh(rimGeo, mats.metalBrushed);
    rim.position.set(wx, wy, wz);
    carGroup.add(tire, rim);
  });
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xe8d49e, emissive: 0x5c4a1d, emissiveIntensity: 0.55, roughness: 0.15 });
  const hl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), hlMat);
  hl1.rotation.z = Math.PI / 2;
  hl1.position.set(2.26, 0.72, 0.68);
  const hl2 = hl1.clone();
  hl2.position.z = -0.68;
  carGroup.add(hl1, hl2);
  group.add(carGroup);
  interactables.push({
    id: 'car_escape',
    kind: 'car',
    label: 'Escape Car (Battery + CASOLINE + Car Key)',
    mesh: carGroup,
    position: new THREE.Vector3(-5.2, 0.9, -8.2),
    active: true,
    radius: 3.4,
  });

  addDrawerUnit('drawer_garage_tools', -10.8, H0, -10.4, Math.PI / 2, true, 'Garage Metal Toolbox Drawer', {
    itemId: 'car_key',
    itemLabel: 'Car Key',
  });

  // SOLID STAIRCASES connecting Floor 0 -> Floor 1 AND Floor 0 -> Floor -1
  // Shortened run z: -2.2 -> -9.4 gives WIDE 2.4m x 3.2m open landings at BOTH top & bottom!
  addSolidStaircase(9.6, -2.2, -9.4, H0, H1, 3.0, 12, mats.woodFloorDark, mats.woodWallRotten, mats.doorWood);
  addSolidStaircase(5.6, -2.2, -9.4, H0, HB, 2.9, 12, mats.concreteDark, mats.brickSoot, mats.metalBrushed);

  // Stairwell divider wall between basement stair and up stair (stops at z=-9.4 so north landing is OPEN!)
  addWall(0.28, WH + 0.1, 7.2, 7.6, H0, -5.8, mats.plasterBeige, false);

  // Floor 0 Lights
  addLight(0, 3.1, 4, 0xffdca1, 2.8, 22, true);
  addLight(-8, 3.1, 4, 0xffb880, 2.2, 18, true);
  addLight(8, 3.1, 5, 0xe4f0dc, 2.4, 18, false);
  addLight(9.5, 3.1, -0.5, 0xe6d4a8, 2.0, 12, false);
  addLight(5.6, 3.1, -10.5, 0xffdfa8, 2.0, 12, false);
  addLight(-7.5, 3.1, -8, 0xffe8b0, 2.5, 16, true);

  // =========================================================================
  // 2. FLOOR 1 — UPPER LEVEL (WIDE OPEN 2.6m NORTH LANDING + SEALED CORNERS)
  // Cutout for Floor 0 -> Floor 1 stairs: x in [8.0, 11.4], z in [-9.5, -2.2]
  // =========================================================================
  addBox(24, SLAB_T, 16, 0, H1 - SLAB_T / 2, 4, mats.woodFloorWarm, false); // Full south slab
  addBox(20, SLAB_T, 8, -2, H1 - SLAB_T / 2, -8, mats.woodDriftwood, false); // North Landing x:-12..8
  addBox(4, SLAB_T, 2.7, 10, H1 - SLAB_T / 2, -10.85, mats.woodWallRotten, false); // Wide top landing behind up-stairs
  // Shortened guardrail (stops at z=-9.2 so north landing turns smoothly with zero squeeze!)
  addBox(0.2, 1.0, 7.0, 8.0, H1 + 0.5, -5.7, mats.woodWallRotten, true);

  // Exterior Walls Floor 1 + sealed corners + framed windows
  addWall(24.4, WH, 0.36, 0, H1, 12, mats.plasterCracked);
  addWall(0.36, WH, 24.4, -12, H1, 0, mats.plasterCracked);
  addWall(0.36, WH, 24.4, 12, H1, 0, mats.plasterCracked);
  addWall(24.4, WH, 0.36, 0, H1, -12, mats.woodDriftwood);
  addCornerPillar(-12, H1, 12, mats.plasterCracked, 0.52);
  addCornerPillar(12, H1, 12, mats.plasterCracked, 0.52);
  addCornerPillar(-12, H1, -12, mats.woodDriftwood, 0.52);
  addCornerPillar(12, H1, -12, mats.woodDriftwood, 0.52);
  addCornerPillar(-4, H1, 12, mats.plasterBeige);
  addCornerPillar(4, H1, 12, mats.plasterBeige);
  addCornerPillar(-4, H1, 2, mats.plasterBeige);
  addCornerPillar(4, H1, 2, mats.plasterBeige);
  addCornerPillar(-12, H1, 2, mats.plasterBeige);
  addCornerPillar(12, H1, 2, mats.plasterBeige);
  addWindow(-11.78, H1 + 1.85, 7.2, Math.PI / 2);
  addWindow(11.78, H1 + 1.85, 7.5, -Math.PI / 2);
  addWindow(-7.8, H1 + 1.85, 11.78, Math.PI);
  addWindow(7.8, H1 + 1.85, 11.78, Math.PI);

  // Complete Interior Walls + Hinged Doors enclosing Master Bedroom, Bathroom, Study & Hall (zero gaps!)
  addWall(0.32, WH, 10.4, -4, H1, 6.9, mats.plasterBeige); // Bedroom/Study divider
  addWall(0.32, WH, 10.4, 4, H1, 6.9, mats.plasterBeige); // Study/Bathroom divider
  addWall(3.1, WH, 0.32, -2.55, H1, 2, mats.plasterBeige); // Study front left flush to door jamb (-4.1..-1.0)
  addWall(3.1, WH, 0.32, 2.55, H1, 2, mats.plasterBeige); // Study front right flush to door jamb (1.0..4.1)
  addWall(5.85, WH, 0.32, -9.15, H1, 2, mats.plasterBeige); // Bedroom front wall flush to jamb
  addHingedDoor('bedroom', -5.2, H1, 2, 'x', 2.2, false, 'Master Bedroom Door');
  addWall(5.85, WH, 0.32, 9.15, H1, 2, mats.plasterBeige); // Bathroom front wall flush to jamb
  addHingedDoor('bathroom', 5.2, H1, 2, 'x', 2.2, false, 'Bathroom Door');

  // Study Locked Door with frame & lintel
  addBox(2.4, WH - 2.55, 0.32, 0, H1 + 2.55 + (WH - 2.55) / 2, 2.0, mats.plasterBeige, false);
  addBox(0.16, 2.55, 0.38, -1.05, H1 + 1.275, 2.0, mats.woodWallRotten, false);
  addBox(0.16, 2.55, 0.38, 1.05, H1 + 1.275, 2.0, mats.woodWallRotten, false);
  const studyDoorGroup = new THREE.Group();
  studyDoorGroup.position.set(-1.0, H1 + 1.275, 2.0);
  const studyDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.2), mats.doorWood);
  studyDoorMesh.position.set(1.0, 0, 0);
  const studyKnob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.pipeBronze);
  studyKnob.position.set(1.78, -0.05, 0.14);
  studyDoorGroup.add(studyDoorMesh, studyKnob);
  group.add(studyDoorGroup);
  colliders.push({ minX: -1, maxX: 1, minY: H1, maxY: H1 + 2.55, minZ: 1.82, maxZ: 2.18, tag: 'study_door' });
  interactables.push({
    id: 'door_study',
    kind: 'door_study',
    label: 'Study Door (Needs Study Key)',
    mesh: studyDoorGroup,
    position: new THREE.Vector3(0, H1 + 1.3, 1.5),
    active: true,
    radius: 2.6,
  });

  // Master Bedroom: Wake-Up Hideable Bed, Almira, Bedside Drawer (Flashlight), Shotgun, Bloody Letter
  addBox(2.0, 0.62, 2.8, -9.2, H1 + 0.31, 8.2, mats.grannyDress, true);
  addBox(2.1, 1.15, 0.2, -9.2, H1 + 0.58, 9.6, mats.woodWallRotten, true);
  hidingSpots.push({
    id: 'bed_master',
    kind: 'bed',
    label: 'Hide Under Bed / Blanket',
    insidePos: new THREE.Vector3(-9.2, H1, 8.0),
    exitPos: new THREE.Vector3(-7.4, H1, 8.0),
    insideYaw: Math.PI * 0.5,
    doorOpen: 0,
    doorTarget: 0,
  });
  interactables.push({
    id: 'hide_bed_master',
    kind: 'hide_bed',
    label: 'Hide Under Bed / Blanket',
    mesh: new THREE.Object3D(),
    position: new THREE.Vector3(-8.0, H1 + 0.55, 8.2),
    active: true,
    radius: 2.55,
    hidingId: 'bed_master',
  });

  addAlmira('almira_bedroom', -11.15, H1, 4.6, Math.PI / 2, 'Hide in Bedroom Almira');
  addDrawerUnit('drawer_bedside', -6.1, H1, 8.9, Math.PI, false, 'Bedside Drawer (Flashlight)', {
    itemId: 'flashlight',
    itemLabel: 'Flashlight',
  });
  addPickup('shotgun', -5.4, H1 + 0.05, 6.2, 'Shotgun (6 Shells)');
  addPickup('note_blood', -8.0, H1 + 0.05, 5.8, 'Bloody Letter');

  // Bathroom: Mirror, Tub, Sink, Vanity Drawer
  addBox(2.2, 0.75, 1.0, 9.8, H1 + 0.375, 8.5, mats.concreteDark, true);
  addBox(1.2, 0.9, 0.7, 10.6, H1 + 0.45, 4.5, mats.concreteDark, true);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), mats.mirrorSurface);
  mirror.position.set(11.75, H1 + 1.65, 4.5);
  mirror.rotation.y = -Math.PI / 2;
  group.add(mirror);
  addDrawerUnit('drawer_bathroom', 8.2, H1, 10.6, Math.PI, false, 'Bathroom Vanity Drawer', {
    itemId: 'pepper_spray',
    itemLabel: 'Pepper Spray (Spare)',
  });

  // Study / Library: Pullable Antique Bookshelf + Desk Drawer (Master Key)
  const bookshelfGroup = new THREE.Group();
  const shelfMesh = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 0.7), mats.bookSpines);
  shelfMesh.position.set(0, H1 + 1.3, 10.8);
  bookshelfGroup.add(shelfMesh);
  group.add(bookshelfGroup);
  interactables.push({
    id: 'bookshelf_puzzle',
    kind: 'bookshelf',
    label: 'Pull Antique Book (Secret Compartment)',
    mesh: bookshelfGroup,
    position: new THREE.Vector3(0, H1 + 1.4, 10.1),
    active: true,
    radius: 2.8,
  });
  // Secret items stay HIDDEN until the Antique Bookshelf puzzle is pulled!
  const cogSecret = addPickup('cogwheel', -0.55, H1 + 0.06, 11.1, 'Rusty Cogwheel', true);
  const fuseSecret = addPickup('fuse', 0.0, H1 + 0.06, 11.1, 'High-Voltage Fuse', true);
  const atticKeySecret = addPickup('attic_key', 0.55, H1 + 0.06, 11.1, 'Attic Key', true);
  const studySecretPickupIds = [cogSecret.interId, fuseSecret.interId, atticKeySecret.interId];
  addDrawerUnit('drawer_study_desk', 2.4, H1, 6.2, -Math.PI / 2, false, 'Study Desk Drawer', {
    itemId: 'master_key',
    itemLabel: 'Master Key',
  });

  addStorageBox('box_hall_f1', -2.6, H1, -9.2, 'Open Hallway Crate');

  // SOLID STAIRCASE Floor 1 -> Floor 2 Attic (West-North x: -9.8, z: -2.2 -> -9.4, wide 2.6m landings!)
  addSolidStaircase(-9.8, -2.2, -9.4, H1, H2, 2.9, 12, mats.woodDriftwood, mats.woodWallRotten, mats.doorWood);

  // Floor 1 Lights
  addLight(-8, H1 + 3.0, 6.5, 0xffd7a6, 2.6, 18, true);
  addLight(0, H1 + 3.0, 7, 0xf0cfa0, 2.3, 16, false);
  addLight(8, H1 + 3.0, 6, 0xd4f0eb, 2.4, 16, true);
  addLight(-2, H1 + 3.0, -7, 0xe4c49e, 2.2, 18, true);

  // =========================================================================
  // 3. FLOOR 2 — TRUE PHYSICAL ATTIC (WIDE OPEN LANDINGS & ZERO WALL HOLES)
  // Cutout for Floor 1 -> 2 Attic stairs: x in [-11.5, -8.1], z in [-9.5, -2.2]
  // =========================================================================
  addBox(24, SLAB_T, 16, 0, H2 - SLAB_T / 2, 4, mats.woodDriftwood, false); // Full south slab
  addBox(20, SLAB_T, 8, 2, H2 - SLAB_T / 2, -8, mats.woodWallRotten, false); // North landing x:-8..12
  addBox(4, SLAB_T, 2.7, -10, H2 - SLAB_T / 2, -10.85, mats.woodWallRotten, false); // Wide top landing behind stairs
  // Guardrail sealing east side of Floor 2 stairwell (z: -9.2..-2.2)
  addBox(0.24, 1.35, 7.0, -8.0, H2 + 0.675, -5.7, mats.woodWallRotten, true);
  // LOCKED Attic Entry Door at the Floor 2 stair top landing (x = -8.0, z in [-12.0, -9.2])
  addBox(0.32, WH - 2.55, 2.9, -8.0, H2 + 2.55 + (WH - 2.55) / 2, -10.6, mats.woodWallRotten, false);
  addBox(0.34, WH, 0.36, -8.0, H2 + WH / 2, -11.9, mats.woodWallRotten, true);
  addBox(0.34, WH, 0.36, -8.0, H2 + WH / 2, -9.3, mats.woodWallRotten, true);
  const atticDoorGroup = new THREE.Group();
  atticDoorGroup.position.set(-8.0, H2 + 1.275, -11.75);
  const atticLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.5, 2.25), mats.doorWood);
  atticLeaf.position.set(0, 0, 1.125);
  const atticBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 2.28), mats.rustOrange);
  atticBar.position.set(0.02, -0.08, 1.125);
  const atticKnobA = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mats.pipeBronze);
  atticKnobA.position.set(0.14, -0.1, 1.95);
  const atticKnobB = atticKnobA.clone();
  atticKnobB.position.x = -0.14;
  atticDoorGroup.add(atticLeaf, atticBar, atticKnobA, atticKnobB);
  group.add(atticDoorGroup);
  colliders.push({ minX: -8.22, maxX: -7.78, minY: H2, maxY: H2 + 2.55, minZ: -11.9, maxZ: -9.3, tag: 'attic_door' });
  interactables.push({
    id: 'door_attic',
    kind: 'door_attic',
    label: 'Attic Door (Needs Attic Key from Study)',
    mesh: atticDoorGroup,
    position: new THREE.Vector3(-8.8, H2 + 1.3, -10.6),
    active: true,
    radius: 2.8,
  });

  // Exterior Attic Walls + Sealed Corners & Thick Roof Slab
  addWall(24.4, WH, 0.36, 0, H2, 12, mats.woodDriftwood);
  addWall(0.36, WH, 24.4, -12, H2, 0, mats.woodDriftwood);
  addWall(0.36, WH, 24.4, 12, H2, 0, mats.woodDriftwood);
  addWall(24.4, WH, 0.36, 0, H2, -12, mats.woodDriftwood);
  addBox(24.8, 0.4, 24.8, 0, H2 + WH + 0.18, 0, mats.woodWallRotten, false);
  addCornerPillar(-12, H2, 12, mats.woodDriftwood, 0.52);
  addCornerPillar(12, H2, 12, mats.woodDriftwood, 0.52);
  addCornerPillar(-12, H2, -12, mats.woodDriftwood, 0.52);
  addCornerPillar(12, H2, -12, mats.woodDriftwood, 0.52);
  addCornerPillar(-4, H2, 12, mats.woodWallRotten);
  addCornerPillar(4, H2, 12, mats.woodWallRotten);
  addWindow(-7.8, H2 + 1.8, 11.78, Math.PI);
  addWindow(7.8, H2 + 1.8, 11.78, Math.PI);

  // Attic Enclosed Rooms + Doors + Sealed Barricade Opening (zero gap beside planks!)
  addWall(0.32, WH, 9.4, -4, H2, 7.4, mats.woodWallRotten); // Storage/Vent south (2.7..12.1)
  addWall(0.32, WH, 4.0, -4, H2, -2.1, mats.woodWallRotten); // Sealed north segment (-4.1..-0.1 flush to barricade!)
  addBox(0.34, WH - 2.2, 3.2, -4, H2 + 2.2 + (WH - 2.2) / 2, 1.3, mats.woodWallRotten, false); // Barricade lintel

  addWall(0.32, WH, 9.4, 4, H2, 7.4, mats.woodWallRotten); // Vent/Code south (2.7..12.1)
  addWall(0.32, WH, 4.5, 4, H2, -1.9, mats.woodWallRotten); // Sealed north segment (-4.15..0.35 flush to door jamb!)
  addHingedDoor('attic_code', 4, H2, 1.5, 'z', 2.4, true, 'Attic Code Room Door');

  // Barricaded Storage Room planks (destructible with fracture physics!)
  const barMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 3.0), mats.woodWallRotten);
  barMesh.position.set(-4.0, H2 + 1.1, 1.3);
  group.add(barMesh);
  const barCol: WallCollider = { minX: -4.2, maxX: -3.8, minY: H2, maxY: H2 + 2.2, minZ: -0.2, maxZ: 2.8, tag: 'barricade_attic' };
  colliders.push(barCol);
  barricades.push({ id: 'attic_planks', mesh: barMesh, collider: barCol, broken: false });
  interactables.push({
    id: 'barricade_attic_inter',
    kind: 'barricade',
    label: 'Break Attic Barricade Planks',
    mesh: barMesh,
    position: new THREE.Vector3(-3.3, H2 + 1.2, 1.3),
    active: true,
    radius: 2.7,
    barricadeId: 'attic_planks',
  });

  addAlmira('almira_attic', -11.15, H2, 7.8, Math.PI / 2, 'Hide in Attic Almira');
  addStorageBox('box_attic_boatkey', -8.0, H2, 8.8, 'Open Attic Wooden Crate', {
    itemId: 'boat_key',
    itemLabel: 'Boat Key',
  });

  const atticVent = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), mats.diamondMesh);
  atticVent.position.set(0, H2 + 1.7, 11.75);
  atticVent.rotation.y = Math.PI;
  group.add(atticVent);
  const atticGrate = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14), mats.grateIron);
  atticGrate.position.set(2.2, H2 + 1.5, 11.76);
  atticGrate.rotation.y = Math.PI;
  group.add(atticGrate);

  const hvAttic = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mats.signHighVoltage);
  hvAttic.position.set(11.75, H2 + 1.85, 6.0);
  hvAttic.rotation.y = -Math.PI / 2;
  group.add(hvAttic);
  const tesAttic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), mats.signTessenderloo);
  tesAttic.position.set(8.0, H2 + 2.0, 11.74);
  tesAttic.rotation.y = Math.PI;
  group.add(tesAttic);
  addDrawerUnit('drawer_attic_code', 9.2, H2, 8.2, Math.PI, true, 'Attic Puzzle Locker Drawer', {
    itemId: 'car_battery',
    itemLabel: 'Car Battery',
  });

  addLight(-8, H2 + 2.9, 6, 0xe8d0a4, 2.2, 16, true);
  addLight(0, H2 + 2.9, 6, 0xd8e0e8, 2.1, 16, false);
  addLight(8, H2 + 2.9, 6, 0xf2d99a, 2.3, 16, true);
  addLight(2, H2 + 2.9, -7, 0xdcc4a2, 2.1, 16, true);

  // =========================================================================
  // 4. FLOOR -1 — UNDERGROUND (SOLID ENCLOSURE + ROOFED EXIT TUNNEL TO BOAT DOCK)
  // =========================================================================
  addBox(16, SLAB_T, 12, 4, HB - SLAB_T / 2, -10, mats.concreteGreen, false); // Boiler
  addBox(16, SLAB_T, 8, -10, HB - SLAB_T / 2, -12, mats.cobblestoneMoss, false); // Sewer Tunnel
  addBox(16, SLAB_T, 14, -4, HB - SLAB_T / 2, 3, mats.brickSoot, false); // Boss Altar

  // Enclosed Foundation Walls Floor -1 + Corner Pillars + Tunnel Header Lintel
  addWall(0.36, WH, 12.4, 12, HB, -10, mats.rustTeal);
  addWall(14.4, WH, 0.36, -9.0, HB, -16, mats.brickSoot);
  addWall(10.4, WH, 0.36, 7.0, HB, -16, mats.brickSoot);
  addWall(0.36, WH, 12.4, -16, HB, -12, mats.brickSoot);
  addWall(16.4, WH, 0.36, -4, HB, 10, mats.plasterRedBlood);
  addWall(0.36, WH, 14.4, -12, HB, 3, mats.plasterRedBlood);
  addWall(0.36, WH, 14.4, 4, HB, 3, mats.brickSoot);
  addBox(3.8, WH - 2.85, 0.38, 0, HB + 2.85 + (WH - 2.85) / 2, -16, mats.brickSoot, false);
  addCornerPillar(12, HB, -16, mats.rustTeal, 0.5);
  addCornerPillar(-16, HB, -16, mats.brickSoot, 0.5);
  addCornerPillar(-12, HB, 10, mats.plasterRedBlood, 0.5);
  addCornerPillar(4, HB, 10, mats.brickSoot, 0.5);
  addCornerPillar(-1.85, HB, -16, mats.cobblestoneMoss, 0.44);
  addCornerPillar(1.85, HB, -16, mats.cobblestoneMoss, 0.44);

  // Enclosed Sloped Open Exit Tunnel to Backyard/Boat Dock (walls + floor ramp + roof slab!)
  for (let i = 0; i < 10; i++) {
    const t = i / 10;
    const ry = HB + t * Math.abs(HB);
    const rz = -16.2 - t * 6.0;
    addBox(3.6, 0.28, 0.85, 0, ry - 0.14, rz, mats.concreteDark, false);
    addBox(3.8, 0.28, 0.85, 0, ry + 2.85, rz, mats.concreteDark, false);
  }
  addBox(0.32, 4.2, 6.8, -1.85, HB / 2 + 1.4, -19.2, mats.cobblestoneMoss, true);
  addBox(0.32, 4.2, 6.8, 1.85, HB / 2 + 1.4, -19.2, mats.cobblestoneMoss, true);

  // Boiler Room props
  for (let p = 0; p < 3; p++) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 10, 10), mats.pipeBronze);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(6, HB + 2.6 - p * 0.55, -15.3);
    group.add(pipe);
  }
  const hvSign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), mats.signHighVoltage);
  hvSign.position.set(11.75, HB + 1.9, -10);
  hvSign.rotation.y = -Math.PI / 2;
  group.add(hvSign);

  const tesSign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), mats.signTessenderloo);
  tesSign.position.set(8.5, HB + 2.1, -15.72);
  group.add(tesSign);

  const fuseBoxMesh = addBox(0.8, 1.1, 0.4, 11.4, HB + 1.5, -10, mats.doorMetal, true);
  interactables.push({
    id: 'fuse_box',
    kind: 'fuse_box',
    label: 'High-Voltage Fuse Box (Insert Fuse)',
    mesh: fuseBoxMesh,
    position: new THREE.Vector3(10.8, HB + 1.5, -10),
    active: true,
    radius: 2.5,
  });

  addPickup('gas_can', 8.8, HB + 0.05, -13.2, 'CASOLINE Gas Can');
  addDrawerUnit('drawer_boiler_valve', 2.4, HB, -14.0, 0, true, 'Boiler Chemical Locker', {
    itemId: 'sewer_valve',
    itemLabel: 'Sewer Valve Wheel',
  });

  const toxic1 = new THREE.Mesh(new THREE.CircleGeometry(1.8, 16), mats.toxicPatch);
  toxic1.rotation.x = -Math.PI / 2;
  toxic1.position.set(-9, HB + 0.02, -12.5);
  group.add(toxic1);

  const sewerGrateFloor = new THREE.Mesh(new THREE.CircleGeometry(0.95, 16), mats.grateIron);
  sewerGrateFloor.rotation.x = -Math.PI / 2;
  sewerGrateFloor.position.set(-5.2, HB + 0.03, -11.5);
  group.add(sewerGrateFloor);

  // Heavy Circular Cast-Iron Sewer Grate + Solid Collider (blocks Player & Granny until Valve + Fuse!)
  const sewerGateGroup = new THREE.Group();
  sewerGateGroup.position.set(-15.5, HB + 1.4, -12);
  const sewerPlate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.8, 3.2), mats.diamondMesh);
  const sewerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 10, 20), mats.grateIron);
  sewerWheel.rotation.y = Math.PI / 2;
  sewerWheel.position.x = 0.16;
  const sewerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 18), mats.grateIron);
  sewerHub.rotation.z = Math.PI / 2;
  sewerHub.position.x = 0.1;
  sewerGateGroup.add(sewerPlate, sewerWheel, sewerHub);
  group.add(sewerGateGroup);
  colliders.push({ minX: -15.85, maxX: -15.15, minY: HB, maxY: HB + 3.0, minZ: -13.9, maxZ: -10.1, tag: 'sewer_gate' });
  const sewerGateMesh = sewerGateGroup;
  interactables.push({
    id: 'sewer_escape',
    kind: 'sewer_gate',
    label: 'Sewer Tunnel Grate (Valve + Fuse)',
    mesh: sewerGateGroup,
    position: new THREE.Vector3(-14.6, HB + 1.4, -12),
    active: true,
    radius: 3.1,
  });

  // Heavy Locked Boss Tunnel Gate sealing Underground -> Backyard/Boat Dock ramp until Spirit Urn rescued!
  const tunnelGateMesh = new THREE.Group();
  tunnelGateMesh.position.set(0, HB + 1.42, -16.0);
  const tunnelBars = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.85, 0.24), mats.diamondMesh);
  const tunnelLockBar = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.18, 0.28), mats.paintedRedMetal);
  tunnelLockBar.position.y = -0.1;
  tunnelGateMesh.add(tunnelBars, tunnelLockBar);
  group.add(tunnelGateMesh);
  colliders.push({ minX: -1.85, maxX: 1.85, minY: HB, maxY: HB + 2.9, minZ: -16.25, maxZ: -15.75, tag: 'tunnel_exit_gate' });
  interactables.push({
    id: 'tunnel_exit_inter',
    kind: 'tunnel_gate',
    label: 'Tunnel Gate to Boat Dock (Rescue Spirit Urn First)',
    mesh: tunnelGateMesh,
    position: new THREE.Vector3(0, HB + 1.4, -15.2),
    active: true,
    radius: 2.9,
  });

  const altarMesh = addBox(2.4, 1.25, 1.4, -4, HB + 0.625, 5.5, mats.skullAltar, true);
  const spiritUrnMesh = makePropPickup('spirit_urn', mats);
  spiritUrnMesh.position.set(-4, HB + 1.25, 5.5);
  group.add(spiritUrnMesh);
  interactables.push({
    id: 'boss_altar',
    kind: 'boss_altar',
    label: 'Skull Altar — Rescue Spirit Urn (Weaken Granny 3x or Claim)',
    mesh: altarMesh,
    position: new THREE.Vector3(-4, HB + 1.3, 4.4),
    active: true,
    radius: 3.2,
  });

  addLight(6, HB + 3.0, -10, 0x98eba4, 2.3, 16, true);
  addLight(-10, HB + 2.8, -12, 0x6ac473, 2.1, 15, true);
  addLight(-4, HB + 3.0, 4.8, 0xe04632, 2.8, 18, true);

  // =========================================================================
  // 5. EXTERIOR BACKYARD & BOAT DOCK (z < -12, y = 0)
  // =========================================================================
  // Ground split gently around the open exit tunnel mouth so no slab blocks the ramp
  addBox(22, SLAB_T, 20, -13, -SLAB_T / 2, -21, mats.mossGrass, false);
  addBox(22, SLAB_T, 20, 13, -SLAB_T / 2, -21, mats.mossGrass, false);
  addBox(4, SLAB_T, 10, 0, -SLAB_T / 2, -27, mats.mossGrass, false);

  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(80, 42), mats.waterSurface);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.35, -45);
  group.add(waterMesh);

  addBox(4.8, 0.26, 12, 2, 0.05, -24, mats.woodDriftwood, false);
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI + 0.08;
    const dist = 19 + (i % 3) * 3;
    const tx = Math.cos(angle) * dist;
    const tz = -15 - Math.sin(angle) * (dist * 0.52);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, 6 + (i % 3), 7),
      mats.woodWallRotten,
    );
    trunk.position.set(tx, 2.8, tz);
    trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.08;
    group.add(trunk);
  }

  const boatGroup = new THREE.Group();
  boatGroup.position.set(5.4, -0.12, -28);
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 4.8), mats.rustTeal);
  hull.position.y = 0.22;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.18, 4.2), mats.woodDriftwood);
  deck.position.y = 0.58;
  const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.8), mats.metalBrushed);
  consoleBox.position.set(0, 0.96, 0.4);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.55), mats.doorMetal);
  motor.position.set(0, 0.72, -2.5);
  boatGroup.add(hull, deck, consoleBox, motor);
  group.add(boatGroup);
  interactables.push({
    id: 'boat_escape',
    kind: 'boat',
    label: 'Escape Boat (Boat Key + Fuse + Valve)',
    mesh: boatGroup,
    position: new THREE.Vector3(3.4, 0.7, -27),
    active: true,
    radius: 3.8,
  });

  // Fully Enclosed Backyard Perimeter Barbed-Wire Fence + Solid Boundary Colliders (no early walk-out!)
  const addFenceRun = (w: number, d: number, cx: number, cz: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, d), mats.diamondMesh);
    mesh.position.set(cx, 1.3, cz);
    group.add(mesh);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d > w ? d : 0.12), mats.rustOrange);
    railTop.position.set(cx, 2.58, cz);
    group.add(railTop);
    const railMid = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d > w ? d : 0.1), mats.woodWallRotten);
    railMid.position.set(cx, 1.3, cz);
    group.add(railMid);
    colliders.push({
      minX: cx - w / 2 - 0.1,
      maxX: cx + w / 2 + 0.1,
      minY: -0.2,
      maxY: 4.0,
      minZ: cz - d / 2 - 0.1,
      maxZ: cz + d / 2 + 0.1,
      tag: 'backyard_fence',
    });
  };
  addFenceRun(0.18, 19.2, -16.5, -21.5); // West perimeter
  addFenceRun(0.18, 19.2, 16.5, -21.5); // East perimeter
  addFenceRun(4.6, 0.18, -14.3, -12.0); // West gap closing next to house
  addFenceRun(4.6, 0.18, 14.3, -12.0); // East gap closing next to house
  addFenceRun(15.6, 0.18, -8.8, -30.5); // Waterfront fence west of dock
  addFenceRun(12.0, 0.18, 10.6, -30.5); // Waterfront fence east of dock
  addFenceRun(6.2, 0.18, 1.8, -30.5); // Low guard at dock end (boat reachable right beside!)
  for (let fx = -16.5; fx <= 16.5; fx += 5.5) {
    addBox(0.22, 2.8, 0.22, fx, 1.4, -30.5, mats.woodWallRotten, false);
  }
  for (let fz = -12; fz >= -30; fz -= 4.5) {
    addBox(0.22, 2.8, 0.22, -16.5, 1.4, fz, mats.woodWallRotten, false);
    addBox(0.22, 2.8, 0.22, 16.5, 1.4, fz, mats.woodWallRotten, false);
  }

  addLight(2, 4.2, -22, 0xacc8e4, 2.5, 24, true);

  const dustCount = 260;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 28;
    dustPositions[i * 3 + 1] = -3 + Math.random() * 14;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 28;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xd8cdb8,
    size: 0.06,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  const wayPointsHouse = [
    new THREE.Vector3(0, H0, 5.2), // Entrance Hall center
    new THREE.Vector3(-7.6, H0, 4.5), // Living Room doorway-aligned
    new THREE.Vector3(8.4, H0, 5.2), // Kitchen center
    new THREE.Vector3(2.1, H0, -1.2), // Back Hall clear archway
    new THREE.Vector3(-2.6, H0, -6.2), // Garage clear floor (away from car)
    new THREE.Vector3(2.0, H0, -8.5), // Back Hall north clear landing
    new THREE.Vector3(0, H1, -6.2), // Floor 1 Landing center
    new THREE.Vector3(-7.2, H1, 4.2), // Master Bedroom center
    new THREE.Vector3(7.4, H1, 4.2), // Bathroom center
    new THREE.Vector3(0, H1, 5.0), // Study center (filtered out while locked)
    new THREE.Vector3(1.0, H2, -6.8), // Attic Loft center (filtered out while locked)
    new THREE.Vector3(7.8, H2, 4.5), // Attic Code Room (filtered out while locked)
  ];

  const wayPointsUnderground = [
    new THREE.Vector3(6.2, HB, -9.8),
    new THREE.Vector3(-8.5, HB, -12.0),
    new THREE.Vector3(-4.0, HB, 2.0),
    new THREE.Vector3(-12.5, HB, -12.0),
  ];

  const groundHeightAt = (x: number, z: number, currentY: number): number => {
    if (x >= -1.6 && x <= 1.6 && z >= -22.2 && z <= -15.8 && currentY <= -0.1) {
      const t = THREE.MathUtils.clamp((-16.0 - z) / 6.2, 0, 1);
      return HB + t * Math.abs(HB);
    }
    if (x >= -11.5 && x <= -8.1 && z >= -9.6 && z <= -2.0 && currentY >= 2.6) {
      const t = THREE.MathUtils.clamp((-2.2 - z) / 7.2, 0, 1);
      return H1 + t * (H2 - H1);
    }
    if (x >= 8.0 && x <= 11.4 && z >= -9.6 && z <= -2.0 && currentY >= -0.8 && currentY <= 4.6) {
      const t = THREE.MathUtils.clamp((-2.2 - z) / 7.2, 0, 1);
      return H0 + t * H1;
    }
    if (x >= 4.0 && x <= 7.2 && z >= -9.6 && z <= -2.0 && currentY <= 1.8) {
      const t = THREE.MathUtils.clamp((-2.2 - z) / 7.2, 0, 1);
      return H0 - t * Math.abs(HB);
    }
    if (currentY >= 6.0) return H2;
    if (currentY >= 2.2) return H1;
    if (currentY <= -1.9) return HB;
    return H0;
  };

  const floorLabelAt = (y: number): string => {
    if (y >= 6.0) return 'Floor 2 · Attic';
    if (y >= 2.2) return 'Floor 1 · Upper';
    if (y <= -1.9) return 'Floor -1 · Underground';
    return 'Floor 0 · Ground';
  };

  const zoneAt = (x: number, y: number, z: number): RoomZone => {
    if (y < -1.8) {
      if (z < -15.5) return 'Underground Exit';
      if (z > -4) return 'Ritual Altar';
      if (x < -2) return 'Sewer Tunnel';
      return 'Boiler Room';
    }
    if (z < -12) return 'Backyard & Dock';
    if (y >= 6.0) {
      if (z < -4) return 'Attic Loft';
      if (x < -4) return 'Attic Storage';
      if (x > 4) return 'Attic Code Room';
      return 'Attic Vents';
    }
    if (y > 2.2) {
      if (z < -4) return 'Attic Loft';
      if (x < -4) return 'Master Bedroom';
      if (x > 4) return 'Bathroom';
      return 'Study & Library';
    }
    if (z < -4 && x < -2) return 'Garage';
    if (x < -4) return 'Living Room';
    if (x > 4 && z < 1.8) return 'Pantry';
    if (x > 4) return 'Kitchen & Pantry';
    return 'Entrance Hall';
  };

  const surfaceAt = (x: number, y: number, z: number): SurfaceType => {
    if (y < -1.8) {
      // Sewer grate & Boiler metal grating strips
      if (Math.abs(x - -2.0) < 1.2 && Math.abs(z + 12.0) < 2.2) return 'metal';
      if (x > 2.5 && x < 7.2 && z > -2.0 && z < 4.5) return 'metal';
      if (x < -1.8 && z < -8) return 'water';
      return 'concrete';
    }
    if (z < -18) return 'dock';
    if (z < -12) return 'dirt';
    if (y >= 6.0) {
      // Attic vent crawlway strips
      if (x > 3.5 && x < 8.5 && z < -4.0) return 'metal';
      return 'wood';
    }
    if (y > 2.2 && x > 4) return 'tile';
    if (y < 2.2 && x > 4 && z > -4) return 'tile';
    if (z < -4 && x < -2) return 'concrete';
    return 'wood';
  };

  return {
    group,
    colliders,
    interactables,
    hingedDoors,
    drawers,
    hidingSpots,
    barricades,
    pickupMeshes,
    flickerLights,
    dustPoints,
    waterMesh,
    bookshelfGroup,
    studyDoorGroup,
    atticDoorGroup,
    backyardDoorGroup,
    mainDoorGroup,
    sewerGateMesh,
    tunnelGateMesh,
    spiritUrnMesh,
    studySecretPickupIds,
    wayPointsHouse,
    wayPointsUnderground,
    groundHeightAt,
    zoneAt,
    floorLabelAt,
    surfaceAt,
  };
}
