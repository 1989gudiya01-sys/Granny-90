import * as THREE from 'three';

export const ASSET_URLS = {
  grannyFace: '/assets/aistudio/Screenshot_2026_1230_102353_6094b8cb.png',
  grannyDressWhite: '/assets/aistudio/Image_7_a16be573.png',
  grannyLimbsUv: '/assets/aistudio/Image_0_55cf5ead.png',
  grannyFleshUv: '/assets/aistudio/Image_3_9e389b29.png',
  grannyDressUv: '/assets/aistudio/Image_7_a16be573.png',
  horrorPlaster: '/src/assets/images/horror_plaster_wood_tex_1798603937891.jpg',
  rustedCar: '/src/assets/images/rusted_metal_car_tex_1798603938187.jpg',
  skullAltar: '/src/assets/images/skull_altar_stone_tex_1798603940554.jpg',
  spiderJumpscare: '/src/assets/images/granny_spider_jumpscare_1798603939328.jpg',
  // Uploaded Environment Texture Pack
  oldWoodWarm: '/assets/aistudio/OldWood.png_48_1b38032b.png',
  oldWoodDark: '/assets/aistudio/OldWood2.png_23_96d7c299.png',
  marbleHerringbone: '/assets/aistudio/Tileable_marble_floor_tile_texture__8_.png_45_025b0bc3.png',
  rustSteelBlue: '/assets/aistudio/Tileable_marble_floor_tile_texture__2_.png_46_2005ed21.png',
  rustOrangeTex: '/assets/aistudio/RostigMetall2.png_19_70ab9294.png',
  ironBrushed: '/assets/aistudio/iron2.png_43_b681a946.png',
  dirtyRustMetal: '/assets/aistudio/63_rusty_dirty_metal_PBR_texture-seamless.png_47_6be8724e.png',
  barrelMetalTex: '/assets/aistudio/TexturesCom_Barrels0036_2_seamless_S_NoLightmap.png_26_fac2afe0.png',
  paintedRedTex: '/assets/aistudio/MetalPainted0019_S.png_18_ce65dfc0.png',
  paintedGreenTex: '/assets/aistudio/MetalPainted0018_1_S.png_49_544ea5d4.png',
  bookPaperTex: '/assets/aistudio/BookPaperTexture_d047b9b0.png',
  bookAtlasTex: '/assets/aistudio/Book6DiffuseMap.png_7_29fb88c6.png',
  worldAtlasBrick: '/assets/aistudio/gltf_embedded_2_fa4cac59.png',
  worldAtlasConcrete: '/assets/aistudio/gltf_embedded_4_90a2ac1e.png',
  grannyPaintingTex: '/assets/aistudio/GrannyPainting.png_37_1bef996f.png',
  // Uploaded Item Texture Pack
  itemGasCanTex: '/assets/aistudio/GasolineCan.png_5_3b18a10e.png',
  itemPepperSprayTex: '/assets/aistudio/PepperSpray.png_22_933536f1.png',
  itemBatteryTex: '/assets/aistudio/Carbattery.png_9_2afe471a.png',
  itemShotgunTex: '/assets/aistudio/Shotgun.png_30_35154142.png',
  itemBirdSeedTex: '/assets/aistudio/BirdSeedTextureAtlas.png_6_25b2a73c.png',
  itemNoteBloodTex: '/assets/aistudio/TextMessage.png_42_ff85d974.png',
} as const;

export type CustomTextureSlot =
  | 'grannyFace'
  | 'grannyLimbsUv'
  | 'grannyFleshUv'
  | 'grannyDressUv'
  | 'horrorPlaster'
  | 'rustedCar'
  | 'skullAltar';

export interface PbrMaterialSet {
  woodFloorDark: THREE.MeshStandardMaterial;
  woodFloorWarm: THREE.MeshStandardMaterial;
  woodWallRotten: THREE.MeshStandardMaterial;
  woodDriftwood: THREE.MeshStandardMaterial;
  plasterCracked: THREE.MeshStandardMaterial;
  plasterBeige: THREE.MeshStandardMaterial;
  plasterRedBlood: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  concreteGreen: THREE.MeshStandardMaterial;
  brickRed: THREE.MeshStandardMaterial;
  brickSoot: THREE.MeshStandardMaterial;
  herringboneTile: THREE.MeshStandardMaterial;
  cobblestoneMoss: THREE.MeshStandardMaterial;
  soilPebble: THREE.MeshStandardMaterial;
  mossGrass: THREE.MeshStandardMaterial;
  rustOrange: THREE.MeshStandardMaterial;
  rustTeal: THREE.MeshStandardMaterial;
  metalBrushed: THREE.MeshStandardMaterial;
  pipeBronze: THREE.MeshStandardMaterial;
  skullAltar: THREE.MeshStandardMaterial;
  diamondMesh: THREE.MeshStandardMaterial;
  grateIron: THREE.MeshStandardMaterial;
  bookSpines: THREE.MeshStandardMaterial;
  doorWood: THREE.MeshStandardMaterial;
  doorMetal: THREE.MeshStandardMaterial;
  signHighVoltage: THREE.MeshStandardMaterial;
  signGasoline: THREE.MeshStandardMaterial;
  signTessenderloo: THREE.MeshStandardMaterial;
  bloodDecal: THREE.MeshStandardMaterial;
  toxicPatch: THREE.MeshStandardMaterial;
  waterSurface: THREE.MeshPhysicalMaterial;
  mirrorSurface: THREE.MeshPhysicalMaterial;
  // Granny 3-UV-Map PBR Set
  grannyDress: THREE.MeshStandardMaterial;
  grannyLimbs: THREE.MeshStandardMaterial;
  grannyFlesh: THREE.MeshStandardMaterial;
  grannyFace: THREE.MeshStandardMaterial;
  grannySkin: THREE.MeshStandardMaterial;
  grannyEye: THREE.MeshStandardMaterial;
  grannyTeeth: THREE.MeshStandardMaterial;
  grannySpider: THREE.MeshStandardMaterial;
  grannyBat: THREE.MeshStandardMaterial;
  // Uploaded Item & Surface PBR Set
  itemGasCan: THREE.MeshStandardMaterial;
  itemPepperSpray: THREE.MeshStandardMaterial;
  itemBattery: THREE.MeshStandardMaterial;
  itemShotgunWood: THREE.MeshStandardMaterial;
  itemShotgunMetal: THREE.MeshStandardMaterial;
  itemBirdSeed: THREE.MeshStandardMaterial;
  itemNoteBlood: THREE.MeshStandardMaterial;
  paperTan: THREE.MeshStandardMaterial;
  paintedRedMetal: THREE.MeshStandardMaterial;
  paintedGreenMetal: THREE.MeshStandardMaterial;
  barrelMetal: THREE.MeshStandardMaterial;
  grannyPainting: THREE.MeshStandardMaterial;
  applyCustomTexture: (slot: CustomTextureSlot, url: string) => void;
  dispose: () => void;
}

function seededNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function toTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function buildNormalFromImage(img: HTMLImageElement | HTMLCanvasElement, size = 256, strength = 2.6): HTMLCanvasElement {
  const [srcC, srcCtx] = makeCanvas(size);
  srcCtx.drawImage(img, 0, 0, size, size);
  const srcData = srcCtx.getImageData(0, 0, size, size).data;

  const [outC, outCtx] = makeCanvas(size);
  const outImg = outCtx.createImageData(size, size);
  const dst = outImg.data;

  const lum = (x: number, y: number) => {
    const cx = (x + size) % size;
    const cy = (y + size) % size;
    const i = (cy * size + cx) * 4;
    return (0.299 * srcData[i] + 0.587 * srcData[i + 1] + 0.114 * srcData[i + 2]) / 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = lum(x - 1, y - 1);
      const t = lum(x, y - 1);
      const tr = lum(x + 1, y - 1);
      const l = lum(x - 1, y);
      const r = lum(x + 1, y);
      const bl = lum(x - 1, y + 1);
      const b = lum(x, y + 1);
      const br = lum(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const idx = (y * size + x) * 4;
      dst[idx] = ((-dx / len) * 0.5 + 0.5) * 255;
      dst[idx + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      dst[idx + 2] = ((dz / len) * 0.5 + 0.5) * 255;
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return outC;
}

// Generates a PBR Roughness Map where dark red/wet blood patches are glossy (0.20–0.32)
// and dry cloth/mud/plaster stays matte (0.80–0.95)!
function buildWetBloodRoughnessMap(
  img: HTMLImageElement | HTMLCanvasElement,
  size = 256,
  dryVal = 228,
  wetVal = 64,
): HTMLCanvasElement {
  const [srcC, srcCtx] = makeCanvas(size);
  srcCtx.drawImage(img, 0, 0, size, size);
  const src = srcCtx.getImageData(0, 0, size, size).data;

  const [outC, outCtx] = makeCanvas(size);
  const outImg = outCtx.createImageData(size, size);
  const dst = outImg.data;

  for (let i = 0; i < src.length; i += 4) {
    const r = src[i];
    const g = src[i + 1];
    const b = src[i + 2];
    const redness = r - Math.max(g, b);
    const isWetBlood = redness > 28 && r > 45;
    const v = isWetBlood ? wetVal : dryVal - Math.min(24, Math.floor((255 - r) * 0.08));
    dst[i] = v;
    dst[i + 1] = v;
    dst[i + 2] = v;
    dst[i + 3] = 255;
  }
  outCtx.putImageData(outImg, 0, 0);
  return outC;
}

function addGrunge(
  ctx: CanvasRenderingContext2D,
  size: number,
  rand: () => number,
  amount = 65,
  color = 'rgba(18,14,10,0.22)',
) {
  ctx.fillStyle = color;
  for (let i = 0; i < amount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 28;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + rand() * 0.9), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function createPbrMaterials(renderer: THREE.WebGLRenderer): PbrMaterialSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.Texture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const cropAtlasToCanvas = (
    img: HTMLImageElement,
    sxFrac: number,
    syFrac: number,
    swFrac: number,
    shFrac: number,
    outSize = 256,
    tint?: string,
    flipX = false,
    flipY = false,
  ): HTMLCanvasElement => {
    const [c, ctx] = makeCanvas(outSize);
    const sw = Math.max(1, img.naturalWidth * swFrac);
    const sh = Math.max(1, img.naturalHeight * shFrac);
    ctx.save();
    ctx.translate(flipX ? outSize : 0, flipY ? outSize : 0);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(
      img,
      img.naturalWidth * sxFrac,
      img.naturalHeight * syFrac,
      sw,
      sh,
      0,
      0,
      outSize,
      outSize,
    );
    ctx.restore();
    if (tint) {
      ctx.fillStyle = tint;
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillRect(0, 0, outSize, outSize);
      ctx.globalCompositeOperation = 'source-over';
    }
    return c;
  };

  // Builds a seamless dress canvas combining UV3's crisp vertical weave panel
  // with UV3's mud-mottled oval hem blended along the lower skirt edge.
  const buildDressAtlasCanvas = (img: HTMLImageElement, outSize = 256): HTMLCanvasElement => {
    const [c, ctx] = makeCanvas(outSize);
    const sw = Math.max(1, img.naturalWidth * 0.22);
    const sh = Math.max(1, img.naturalHeight * 0.46);
    ctx.drawImage(img, img.naturalWidth * 0.70, img.naturalHeight * 0.34, sw, sh, 0, 0, outSize, outSize);

    // Blend the mud-stained oval bottom panel smoothly across the lower 42% (maps to LatheGeometry hem)
    const [mudC, mudCtx] = makeCanvas(outSize);
    mudCtx.drawImage(
      img,
      img.naturalWidth * 0.36,
      img.naturalHeight * 0.60,
      Math.max(1, img.naturalWidth * 0.22),
      Math.max(1, img.naturalHeight * 0.28),
      0,
      0,
      outSize,
      outSize,
    );
    mudCtx.globalCompositeOperation = 'destination-in';
    const grad = mudCtx.createLinearGradient(0, outSize * 0.48, 0, outSize);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.68)');
    grad.addColorStop(1, 'rgba(0,0,0,0.92)');
    mudCtx.fillStyle = grad;
    mudCtx.fillRect(0, 0, outSize, outSize);
    mudCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(mudC, 0, 0);

    // Slight cool olive-grey lift matching the exact uploaded Granny render
    ctx.fillStyle = 'rgba(128, 134, 114, 0.24)';
    ctx.globalCompositeOperation = 'screen';
    ctx.fillRect(0, 0, outSize, outSize);
    ctx.globalCompositeOperation = 'source-over';
    return c;
  };

  // Load real image texture + automatically synthesize Sobel Normal Map & Wet-Blood Roughness Map!
  const applyImageToMaterial = (
    url: string,
    targetMats: Array<{
      mat: THREE.MeshStandardMaterial;
      rx: number;
      ry: number;
      normalStrength: number;
      rough?: number;
      wetBloodRoughness?: boolean;
      crop?: {
        sx: number;
        sy: number;
        sw: number;
        sh: number;
        tint?: string;
        wrapClamp?: boolean;
        flipX?: boolean;
        flipY?: boolean;
      };
      dressComposite?: boolean;
      dryRoughVal?: number;
      wetRoughVal?: number;
    }>,
  ) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        targetMats.forEach(
          ({
            mat,
            rx,
            ry,
            normalStrength,
            rough,
            wetBloodRoughness,
            crop,
            dressComposite,
            dryRoughVal = 232,
            wetRoughVal = 62,
          }) => {
            const srcDrawable: HTMLImageElement | HTMLCanvasElement = dressComposite
              ? buildDressAtlasCanvas(img, 512)
              : crop
                ? cropAtlasToCanvas(img, crop.sx, crop.sy, crop.sw, crop.sh, 256, crop.tint, crop.flipX, crop.flipY)
                : img;

            const colorTex =
              srcDrawable instanceof HTMLCanvasElement
                ? trackTex(toTexture(srcDrawable, true, maxAniso, rx, ry))
                : trackTex(new THREE.Texture(srcDrawable));
            if (!(srcDrawable instanceof HTMLCanvasElement)) {
              colorTex.colorSpace = THREE.SRGBColorSpace;
              colorTex.repeat.set(rx, ry);
              colorTex.anisotropy = maxAniso;
            }
            if (crop?.wrapClamp) {
              colorTex.wrapS = THREE.ClampToEdgeWrapping;
              colorTex.wrapT = THREE.ClampToEdgeWrapping;
            } else {
              colorTex.wrapS = THREE.RepeatWrapping;
              colorTex.wrapT = THREE.RepeatWrapping;
            }
            colorTex.needsUpdate = true;

            const normalCanvas = buildNormalFromImage(srcDrawable, 256, 2.7);
            const normTex = trackTex(toTexture(normalCanvas, false, maxAniso, rx, ry));
            if (crop?.wrapClamp) {
              normTex.wrapS = THREE.ClampToEdgeWrapping;
              normTex.wrapT = THREE.ClampToEdgeWrapping;
            }
            mat.map = colorTex;
            mat.normalMap = normTex;
            mat.normalScale.set(normalStrength, normalStrength);

            if (wetBloodRoughness) {
              const roughCanvas = buildWetBloodRoughnessMap(srcDrawable, 256, dryRoughVal, wetRoughVal);
              const roughTex = trackTex(toTexture(roughCanvas, false, maxAniso, rx, ry));
              mat.roughnessMap = roughTex;
              mat.roughness = 1.0;
            } else if (rough !== undefined) {
              mat.roughness = rough;
            }
            mat.needsUpdate = true;
          },
        );
      } catch {
        // Keep procedural fallback if canvas read fails
      }
    };
    img.src = url;
  };

  const makeWoodPbr = (
    baseHex: string,
    grainHex: string,
    plankCount: number,
    vertical: boolean,
    seed: number,
    repeatX: number,
    repeatY: number,
    roughness: number,
  ) => {
    const size = 256;
    const rand = seededNoise(seed);
    const [c, ctx] = makeCanvas(size);
    const [hC, hCtx] = makeCanvas(size);

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#999';
    hCtx.fillRect(0, 0, size, size);

    const step = size / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const shade = (rand() - 0.5) * 32;
      ctx.fillStyle = `rgba(${shade > 0 ? 210 : 12}, ${shade > 0 ? 175 : 10}, ${shade > 0 ? 130 : 8}, ${Math.abs(shade) / 130})`;
      if (vertical) {
        ctx.fillRect(i * step, 0, step - 2, size);
        ctx.fillStyle = '#120d09';
        ctx.fillRect(i * step + step - 2, 0, 2, size);
        hCtx.fillStyle = '#151515';
        hCtx.fillRect(i * step + step - 2, 0, 2, size);
      } else {
        ctx.fillRect(0, i * step, size, step - 2);
        ctx.fillStyle = '#120d09';
        ctx.fillRect(0, i * step + step - 2, size, 2);
        hCtx.fillStyle = '#151515';
        hCtx.fillRect(0, i * step + step - 2, size, 2);
      }

      ctx.strokeStyle = grainHex;
      hCtx.strokeStyle = '#686868';
      for (let g = 0; g < 18; g++) {
        const offset = i * step + 4 + rand() * (step - 8);
        ctx.lineWidth = 1 + rand() * 1.6;
        hCtx.lineWidth = 1.2;
        ctx.beginPath();
        hCtx.beginPath();
        if (vertical) {
          ctx.moveTo(offset, 0);
          hCtx.moveTo(offset, 0);
          for (let y = 0; y <= size; y += 32) {
            const wob = Math.sin(y * 0.05 + g) * 2.5;
            ctx.lineTo(offset + wob, y);
            hCtx.lineTo(offset + wob, y);
          }
        } else {
          ctx.moveTo(0, offset);
          hCtx.moveTo(0, offset);
          for (let x = 0; x <= size; x += 32) {
            const wob = Math.sin(x * 0.05 + g) * 2.5;
            ctx.lineTo(x, offset + wob);
            hCtx.lineTo(x, offset + wob);
          }
        }
        ctx.stroke();
        hCtx.stroke();
      }
    }

    addGrunge(ctx, size, rand, 65, 'rgba(10,8,6,0.26)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, repeatX, repeatY)),
        normalMap: trackTex(toTexture(buildNormalFromImage(hC, 256, 2.2), false, maxAniso, repeatX, repeatY)),
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughness,
        metalness: 0.04,
      }),
    );
  };

  const makeFallbackPlaster = (base: string, tintBlood = false, seed = 201) => {
    const [c, ctx] = makeCanvas(256);
    const rand = seededNoise(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    addGrunge(ctx, 256, rand, 85, tintBlood ? 'rgba(90,12,12,0.45)' : 'rgba(28,24,20,0.28)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 2, 1)),
        roughness: tintBlood ? 0.65 : 0.88,
        metalness: 0.04,
      }),
    );
  };

  const makeBrickPbr = (brickColor: string, mortarColor: string, moss: boolean, seed: number, rx = 3, ry = 2) => {
    const size = 256;
    const rand = seededNoise(seed);
    const [c, ctx] = makeCanvas(size);
    const [hC, hCtx] = makeCanvas(size);
    ctx.fillStyle = mortarColor;
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#303030';
    hCtx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = r % 2 === 0 ? 0 : cw * 0.5;
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 2;
        const by = r * rh + 2;
        ctx.fillStyle = brickColor;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        ctx.fillStyle = `rgba(${rand() > 0.5 ? 200 : 10}, ${rand() > 0.5 ? 160 : 8}, 10, ${0.06 + rand() * 0.14})`;
        ctx.fillRect(bx, by, cw - 4, rh - 4);
        hCtx.fillStyle = `rgb(${155 + Math.floor(rand() * 70)},${155 + Math.floor(rand() * 70)},${155 + Math.floor(rand() * 70)})`;
        hCtx.fillRect(bx, by, cw - 4, rh - 4);
      }
    }
    if (moss) addGrunge(ctx, size, rand, 70, 'rgba(32,56,22,0.52)');
    addGrunge(ctx, size, rand, 50, 'rgba(8,6,6,0.28)');

    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, rx, ry)),
        normalMap: trackTex(toTexture(buildNormalFromImage(hC, 256, 2.8), false, maxAniso, rx, ry)),
        normalScale: new THREE.Vector2(1.05, 1.05),
        roughness: moss ? 0.9 : 0.84,
        metalness: 0.04,
      }),
    );
  };

  const makeHerringboneTile = () => {
    const size = 256;
    const rand = seededNoise(901);
    const [c, ctx] = makeCanvas(size);
    const [hC, hCtx] = makeCanvas(size);
    ctx.fillStyle = '#33312e';
    ctx.fillRect(0, 0, size, size);
    hCtx.fillStyle = '#252525';
    hCtx.fillRect(0, 0, size, size);

    const step = 32;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const white = ((x / step) + (y / step)) % 2 === 0;
        ctx.fillStyle = white ? '#b7b2a6' : '#26282a';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        hCtx.fillStyle = '#d4d4d4';
        hCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    addGrunge(ctx, size, rand, 65, 'rgba(35,28,20,0.32)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 3, 3)),
        normalMap: trackTex(toTexture(buildNormalFromImage(hC, 256, 2.0), false, maxAniso, 3, 3)),
        roughness: 0.32,
        metalness: 0.1,
      }),
    );
  };

  const makeSign = (bg: string, title: string, sub: string, border: string, fg: string) => {
    const [c, ctx] = makeCanvas(256);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.fillStyle = fg;
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 128, 112);
    ctx.font = 'bold 26px monospace';
    ctx.fillText(sub, 128, 162);
    addGrunge(ctx, 256, seededNoise(title.length * 17), 35, 'rgba(20,16,10,0.22)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 1, 1)),
        roughness: 0.54,
        metalness: 0.36,
      }),
    );
  };

  const makeDoorPanel = (base: string, trim: string, panels: number, metal = false) => {
    const [c, ctx] = makeCanvas(256);
    const [hC, hCtx] = makeCanvas(256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    hCtx.fillStyle = '#909090';
    hCtx.fillRect(0, 0, 256, 256);
    const rows = Math.ceil(panels / 2);
    const pw = 96;
    const ph = 216 / rows - 10;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < 2; col++) {
        const x = 22 + col * 116;
        const y = 20 + r * (ph + 10);
        ctx.strokeStyle = trim;
        ctx.lineWidth = 6;
        ctx.strokeRect(x, y, pw, ph);
        hCtx.strokeStyle = '#383838';
        hCtx.lineWidth = 8;
        hCtx.strokeRect(x, y, pw, ph);
      }
    }
    addGrunge(ctx, 256, seededNoise(panels * 33), 50, 'rgba(10,6,5,0.28)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 1, 1)),
        normalMap: trackTex(toTexture(buildNormalFromImage(hC, 256, 2.2), false, maxAniso, 1, 1)),
        roughness: metal ? 0.48 : 0.78,
        metalness: metal ? 0.75 : 0.08,
      }),
    );
  };

  const makeDiamondMesh = () => {
    const size = 128;
    const [c, ctx] = makeCanvas(size);
    ctx.clearRect(0, 0, size, size);
    ctx.strokeStyle = '#1e2022';
    ctx.lineWidth = 5;
    for (let i = -size; i < size * 2; i += 24) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i + size, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 2, 2)),
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
        roughness: 0.52,
        metalness: 0.82,
      }),
    );
  };

  const makeGrateIron = () => {
    const [c, ctx] = makeCanvas(256);
    ctx.fillStyle = '#232426';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#5a4636';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(128, 128, 114, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0c0d0e';
    for (let y = 52; y <= 200; y += 26) {
      ctx.fillRect(46, y, 164, 14);
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 1, 1)),
        roughness: 0.58,
        metalness: 0.8,
      }),
    );
  };

  const makeBookSpines = () => {
    const size = 256;
    const rand = seededNoise(314);
    const [c, ctx] = makeCanvas(size);
    ctx.fillStyle = '#261b14';
    ctx.fillRect(0, 0, size, size);
    const palette = ['#4d2c1d', '#3a1e1a', '#2b3123', '#523c26', '#2e241d', '#603526'];
    let x = 0;
    while (x < size) {
      const w = 18 + Math.floor(rand() * 18);
      const h = size - Math.floor(rand() * 26);
      ctx.fillStyle = palette[Math.floor(rand() * palette.length)];
      ctx.fillRect(x + 1, size - h, w - 2, h);
      ctx.fillStyle = '#b4924c';
      ctx.fillRect(x + 2, size - h + 18, w - 4, 4);
      ctx.fillRect(x + 2, size - 24, w - 4, 4);
      x += w;
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 2, 1)),
        roughness: 0.78,
        metalness: 0.1,
      }),
    );
  };

  const makeBloodDecal = () => {
    const size = 128;
    const rand = seededNoise(999);
    const [c, ctx] = makeCanvas(size);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(105,8,8,0.88)';
    for (let i = 0; i < 24; i++) {
      const x = 64 + (rand() - 0.5) * 68;
      const y = 64 + (rand() - 0.5) * 68;
      ctx.beginPath();
      ctx.arc(x, y, 4 + rand() * 20, 0, Math.PI * 2);
      ctx.fill();
    }
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 1, 1)),
        transparent: true,
        depthWrite: false,
        roughness: 0.2,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
  };

  const makeToxicPatch = () => {
    const [c, ctx] = makeCanvas(128);
    ctx.clearRect(0, 0, 128, 128);
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(65, 165, 58, 0.85)');
    grad.addColorStop(0.6, 'rgba(38, 102, 34, 0.65)');
    grad.addColorStop(1, 'rgba(20, 50, 18, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 1, 1)),
        transparent: true,
        depthWrite: false,
        emissive: new THREE.Color('#244f1a'),
        emissiveIntensity: 0.45,
        roughness: 0.16,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
  };

  const makeSoil = (grass: boolean, seed: number) => {
    const [c, ctx] = makeCanvas(256);
    const [hC, hCtx] = makeCanvas(256);
    const rand = seededNoise(seed);
    ctx.fillStyle = grass ? '#25331e' : '#302720';
    ctx.fillRect(0, 0, 256, 256);
    hCtx.fillStyle = '#707070';
    hCtx.fillRect(0, 0, 256, 256);
    addGrunge(ctx, 256, rand, 130, grass ? 'rgba(54,78,34,0.38)' : 'rgba(65,52,40,0.4)');
    addGrunge(hCtx, 256, rand, 100, 'rgba(200,200,200,0.22)');
    return trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(toTexture(c, true, maxAniso, 6, 6)),
        normalMap: trackTex(toTexture(buildNormalFromImage(hC, 256, 2.2), false, maxAniso, 6, 6)),
        roughness: 0.94,
        metalness: 0.02,
      }),
    );
  };

  const plasterCracked = makeFallbackPlaster('#7a7266', false, 201);
  const plasterBeige = makeFallbackPlaster('#6a5f50', false, 202);
  const plasterRedBlood = makeFallbackPlaster('#5c1b18', true, 203);
  const concreteDark = makeFallbackPlaster('#3c3e3e', false, 204);
  const concreteGreen = makeFallbackPlaster('#424c41', false, 205);
  const rustOrange = makeFallbackPlaster('#5b3a29', false, 501);
  const rustTeal = makeFallbackPlaster('#2c4b4c', false, 502);
  const skullAltar = makeFallbackPlaster('#2e2824', false, 666);

  // Granny 3 Dedicated UV Map Materials + Exact Portrait Face
  const grannyDress = makeFallbackPlaster('#616152', false, 777); // UV Map 3 — olive-grey woven bell dress
  grannyDress.side = THREE.DoubleSide;
  grannyDress.roughness = 0.92;
  grannyDress.metalness = 0.02;
  const grannyLimbs = makeFallbackPlaster('#7a6b63', true, 778); // UV Map 1 — gaunt mottled pale-greyish-brown limbs
  const grannyFlesh = makeFallbackPlaster('#8c7a72', true, 779); // UV Map 2 — pale wounded mottled flesh
  const grannyFace = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d8d0c8', roughness: 0.62, metalness: 0.02 }),
  );
  const grannySkin = grannyFlesh;
  const grannyEye = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#dfd5c9',
      emissive: new THREE.Color('#420f0f'),
      emissiveIntensity: 0.55,
      roughness: 0.14,
    }),
  );
  const grannyTeeth = trackMat(new THREE.MeshStandardMaterial({ color: '#a8945e', roughness: 0.36 }));
  const grannySpider = makeFallbackPlaster('#2b1715', true, 707);

  // Bind Environment PBR maps
  applyImageToMaterial(ASSET_URLS.horrorPlaster, [
    { mat: plasterCracked, rx: 3, ry: 1.5, normalStrength: 1.2, rough: 0.88 },
    { mat: plasterBeige, rx: 2.5, ry: 1.5, normalStrength: 1.1, rough: 0.86 },
  ]);
  applyImageToMaterial(ASSET_URLS.rustedCar, [
    { mat: rustOrange, rx: 1.8, ry: 1.8, normalStrength: 1.25, rough: 0.6 },
    { mat: rustTeal, rx: 1.6, ry: 1.6, normalStrength: 1.2, rough: 0.56 },
  ]);
  applyImageToMaterial(ASSET_URLS.skullAltar, [
    { mat: skullAltar, rx: 1.5, ry: 1.0, normalStrength: 1.45, rough: 0.78 },
    { mat: plasterRedBlood, rx: 3, ry: 1.5, normalStrength: 1.15, rough: 0.7, wetBloodRoughness: true },
  ]);

  // Bind Granny's EXACT 3 uploaded UV Maps (cleanly cropped from atlas islands) + Exact Granny Face portrait!
  applyImageToMaterial(ASSET_URLS.grannyLimbsUv, [
    {
      mat: grannyLimbs,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.25,
      wetBloodRoughness: true,
      dryRoughVal: 215,
      wetRoughVal: 84,
      crop: { sx: 0.505, sy: 0.06, sw: 0.165, sh: 0.80, wrapClamp: true },
    },
    {
      mat: grannySpider,
      rx: 1.2,
      ry: 1.2,
      normalStrength: 1.45,
      wetBloodRoughness: true,
      crop: { sx: 0.03, sy: 0.12, sw: 0.22, sh: 0.68 },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.grannyFleshUv, [
    {
      mat: grannyFlesh,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.05,
      wetBloodRoughness: true,
      dryRoughVal: 210,
      wetRoughVal: 88,
      crop: { sx: 0.36, sy: 0.04, sw: 0.32, sh: 0.48 },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.grannyDressUv, [
    {
      mat: grannyDress,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.15,
      wetBloodRoughness: true,
      dryRoughVal: 238,
      wetRoughVal: 190,
      dressComposite: true,
    },
  ]);
  applyImageToMaterial(ASSET_URLS.grannyFace, [
    {
      mat: grannyFace,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.65,
      rough: 0.58,
      crop: { sx: 0.462, sy: 0.098, sw: 0.118, sh: 0.122, wrapClamp: true },
    },
  ]);

  const applyCustomTexture = (slot: CustomTextureSlot, url: string) => {
    if (slot === 'grannyFace') {
      applyImageToMaterial(url, [{ mat: grannyFace, rx: 1, ry: 1, normalStrength: 0.8, rough: 0.56 }]);
    } else if (slot === 'grannyLimbsUv') {
      applyImageToMaterial(url, [
        { mat: grannyLimbs, rx: 1, ry: 1, normalStrength: 1.3, wetBloodRoughness: true },
        { mat: grannySpider, rx: 1.3, ry: 1.3, normalStrength: 1.45, wetBloodRoughness: true },
      ]);
    } else if (slot === 'grannyFleshUv') {
      applyImageToMaterial(url, [{ mat: grannyFlesh, rx: 1, ry: 1, normalStrength: 1.1, wetBloodRoughness: true }]);
    } else if (slot === 'grannyDressUv') {
      applyImageToMaterial(url, [{ mat: grannyDress, rx: 1, ry: 1, normalStrength: 1.2, wetBloodRoughness: true }]);
    } else if (slot === 'horrorPlaster') {
      applyImageToMaterial(url, [
        { mat: plasterCracked, rx: 3, ry: 1.5, normalStrength: 1.2, rough: 0.88 },
        { mat: plasterBeige, rx: 2.5, ry: 1.5, normalStrength: 1.1, rough: 0.86 },
      ]);
    } else if (slot === 'rustedCar') {
      applyImageToMaterial(url, [
        { mat: rustOrange, rx: 1.8, ry: 1.8, normalStrength: 1.25, rough: 0.6 },
        { mat: rustTeal, rx: 1.6, ry: 1.6, normalStrength: 1.2, rough: 0.56 },
      ]);
    } else if (slot === 'skullAltar') {
      applyImageToMaterial(url, [{ mat: skullAltar, rx: 1.5, ry: 1.0, normalStrength: 1.45, rough: 0.78 }]);
    }
  };

  const woodFloorDark = makeWoodPbr('#35261b', 'rgba(18,12,8,0.55)', 8, false, 101, 3, 3, 0.82);
  const woodFloorWarm = makeWoodPbr('#5d4129', 'rgba(30,20,12,0.5)', 7, false, 102, 3, 3, 0.76);
  const woodWallRotten = makeWoodPbr('#2a2018', 'rgba(10,8,5,0.65)', 10, true, 103, 3, 1, 0.88);
  const woodDriftwood = makeWoodPbr('#5e564c', 'rgba(32,28,24,0.5)', 9, false, 104, 2, 2, 0.9);
  const brickRed = makeBrickPbr('#5e2d24', '#2c2520', false, 301, 3, 2);
  const brickSoot = makeBrickPbr('#2a2422', '#171413', true, 302, 3, 2);
  const herringboneTile = makeHerringboneTile();
  const metalBrushed = trackMat(new THREE.MeshStandardMaterial({ color: '#8f969c', roughness: 0.3, metalness: 0.88 }));
  const grateIron = makeGrateIron();
  const bookSpines = makeBookSpines();
  const doorWood = makeDoorPanel('#493221', '#22160d', 10, false);
  const doorMetal = makeDoorPanel('#3d4144', '#1d1f21', 6, true);
  const signHighVoltage = makeSign('#c9a21a', 'DANGER', 'HIGH VOLTAGE', '#1c1810', '#12100b');

  // Uploaded Item & Extra Surface PBR Materials
  const itemGasCan = trackMat(new THREE.MeshStandardMaterial({ color: '#b8322c', roughness: 0.44, metalness: 0.32 }));
  const itemPepperSpray = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d8b41c', emissive: new THREE.Color('#3b2c04'), emissiveIntensity: 0.25, roughness: 0.32, metalness: 0.35 }),
  );
  const itemBattery = trackMat(new THREE.MeshStandardMaterial({ color: '#4c5156', roughness: 0.48, metalness: 0.45 }));
  const itemShotgunWood = makeWoodPbr('#4a2d1b', 'rgba(20,10,5,0.6)', 4, false, 812, 1, 1, 0.65);
  const itemShotgunMetal = trackMat(new THREE.MeshStandardMaterial({ color: '#6b7075', roughness: 0.28, metalness: 0.9 }));
  const itemBirdSeed = trackMat(new THREE.MeshStandardMaterial({ color: '#b8aa8a', roughness: 0.94, metalness: 0.02 }));
  const itemNoteBlood = trackMat(
    new THREE.MeshStandardMaterial({ color: '#e2cca2', emissive: new THREE.Color('#2b110c'), emissiveIntensity: 0.24, roughness: 0.9, side: THREE.DoubleSide }),
  );
  const paperTan = trackMat(
    new THREE.MeshStandardMaterial({ color: '#dfd0ad', emissive: new THREE.Color('#261f10'), emissiveIntensity: 0.2, roughness: 0.92, side: THREE.DoubleSide }),
  );
  const paintedRedMetal = trackMat(new THREE.MeshStandardMaterial({ color: '#a82c26', roughness: 0.5, metalness: 0.5 }));
  const paintedGreenMetal = trackMat(new THREE.MeshStandardMaterial({ color: '#4a5648', roughness: 0.6, metalness: 0.4 }));
  const barrelMetal = trackMat(new THREE.MeshStandardMaterial({ color: '#6b5342', roughness: 0.62, metalness: 0.62 }));
  const grannyPainting = trackMat(new THREE.MeshStandardMaterial({ color: '#d0cac0', roughness: 0.85, metalness: 0.02 }));

  // Bind Uploaded Seamless Environment Texture Pack
  applyImageToMaterial(ASSET_URLS.oldWoodWarm, [
    { mat: woodFloorWarm, rx: 3.5, ry: 3.5, normalStrength: 1.15, rough: 0.78 },
  ]);
  applyImageToMaterial(ASSET_URLS.oldWoodDark, [
    { mat: woodFloorDark, rx: 3.5, ry: 3.5, normalStrength: 1.25, rough: 0.84 },
    { mat: woodWallRotten, rx: 3.0, ry: 1.2, normalStrength: 1.3, rough: 0.88 },
    { mat: doorWood, rx: 1.0, ry: 1.5, normalStrength: 1.15, rough: 0.78 },
  ]);
  applyImageToMaterial(ASSET_URLS.marbleHerringbone, [
    { mat: herringboneTile, rx: 3.0, ry: 3.0, normalStrength: 0.95, rough: 0.28 },
  ]);
  applyImageToMaterial(ASSET_URLS.rustSteelBlue, [
    { mat: rustTeal, rx: 2.0, ry: 2.0, normalStrength: 1.2, rough: 0.54 },
  ]);
  applyImageToMaterial(ASSET_URLS.rustOrangeTex, [
    { mat: rustOrange, rx: 2.0, ry: 2.0, normalStrength: 1.35, rough: 0.58 },
  ]);
  applyImageToMaterial(ASSET_URLS.ironBrushed, [
    { mat: metalBrushed, rx: 1.5, ry: 1.5, normalStrength: 0.9, rough: 0.34 },
  ]);
  applyImageToMaterial(ASSET_URLS.dirtyRustMetal, [
    { mat: doorMetal, rx: 1.2, ry: 1.6, normalStrength: 1.3, rough: 0.52 },
  ]);
  applyImageToMaterial(ASSET_URLS.barrelMetalTex, [
    { mat: barrelMetal, rx: 1.0, ry: 1.0, normalStrength: 1.2, rough: 0.62 },
  ]);
  applyImageToMaterial(ASSET_URLS.paintedRedTex, [
    { mat: paintedRedMetal, rx: 1.0, ry: 1.0, normalStrength: 1.1, rough: 0.5 },
  ]);
  applyImageToMaterial(ASSET_URLS.paintedGreenTex, [
    { mat: paintedGreenMetal, rx: 2.0, ry: 1.5, normalStrength: 1.15, rough: 0.62 },
    { mat: concreteGreen, rx: 3.0, ry: 1.5, normalStrength: 1.15, rough: 0.84 },
  ]);
  applyImageToMaterial(ASSET_URLS.bookPaperTex, [
    { mat: paperTan, rx: 1.0, ry: 1.0, normalStrength: 0.5, rough: 0.92 },
  ]);
  applyImageToMaterial(ASSET_URLS.grannyPaintingTex, [
    {
      mat: grannyPainting,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.45,
      rough: 0.85,
      crop: { sx: 0.0, sy: 0.0, sw: 1.0, sh: 1.0, wrapClamp: true, flipY: true },
    },
  ]);

  // Bind Uploaded World Atlases (cleanly cropped — zero black/white borders!)
  applyImageToMaterial(ASSET_URLS.worldAtlasBrick, [
    {
      mat: brickRed,
      rx: 3.0,
      ry: 2.0,
      normalStrength: 1.35,
      rough: 0.84,
      crop: { sx: 0.0, sy: 0.0, sw: 0.5, sh: 0.25 },
    },
    {
      mat: brickSoot,
      rx: 3.0,
      ry: 2.0,
      normalStrength: 1.3,
      rough: 0.88,
      crop: { sx: 0.0, sy: 0.0, sw: 0.5, sh: 0.25, tint: 'rgba(130,122,118,1)' },
    },
    {
      mat: grateIron,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.35,
      rough: 0.56,
      crop: { sx: 0.0, sy: 0.38, sw: 0.195, sh: 0.075, wrapClamp: true },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.worldAtlasConcrete, [
    {
      mat: concreteDark,
      rx: 2.5,
      ry: 1.5,
      normalStrength: 1.15,
      rough: 0.86,
      crop: { sx: 0.0, sy: 0.0, sw: 0.78, sh: 0.58 },
    },
  ]);

  // Bind Uploaded Item Textures (cleanly cropped + corrected orientation for legible labels!)
  applyImageToMaterial(ASSET_URLS.itemGasCanTex, [
    {
      mat: itemGasCan,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.85,
      rough: 0.44,
      crop: { sx: 0.0, sy: 0.62, sw: 1.0, sh: 0.38, wrapClamp: true, flipX: true },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.itemPepperSprayTex, [
    {
      mat: itemPepperSpray,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.4,
      rough: 0.32,
      crop: { sx: 0.02, sy: 0.04, sw: 0.80, sh: 0.35, wrapClamp: true, flipX: true },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.itemBatteryTex, [
    {
      mat: itemBattery,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.1,
      rough: 0.46,
      crop: { sx: 0.0, sy: 0.67, sw: 0.5, sh: 0.33, wrapClamp: true },
    },
    {
      mat: signHighVoltage,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.6,
      rough: 0.48,
      crop: { sx: 0.5, sy: 0.7, sw: 0.5, sh: 0.3, wrapClamp: true },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.itemShotgunTex, [
    {
      mat: itemShotgunWood,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 1.1,
      rough: 0.64,
      crop: { sx: 0.0, sy: 0.11, sw: 0.8, sh: 0.24 },
    },
    {
      mat: itemShotgunMetal,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.95,
      rough: 0.28,
      crop: { sx: 0.0, sy: 0.67, sw: 1.0, sh: 0.33 },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.itemBirdSeedTex, [
    {
      mat: itemBirdSeed,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.85,
      rough: 0.92,
      crop: { sx: 0.015, sy: 0.33, sw: 0.65, sh: 0.65, wrapClamp: true, flipX: true },
    },
  ]);
  applyImageToMaterial(ASSET_URLS.itemNoteBloodTex, [
    {
      mat: itemNoteBlood,
      rx: 1.0,
      ry: 1.0,
      normalStrength: 0.45,
      wetBloodRoughness: true,
      dryRoughVal: 228,
      wetRoughVal: 86,
      crop: { sx: 0.0, sy: 0.51, sw: 1.0, sh: 0.49, wrapClamp: true, flipY: true },
    },
  ]);

  return {
    woodFloorDark,
    woodFloorWarm,
    woodWallRotten,
    woodDriftwood,
    plasterCracked,
    plasterBeige,
    plasterRedBlood,
    concreteDark,
    concreteGreen,
    brickRed,
    brickSoot,
    herringboneTile,
    cobblestoneMoss: makeBrickPbr('#484644', '#242b1f', true, 303, 4, 4),
    soilPebble: makeSoil(false, 401),
    mossGrass: makeSoil(true, 402),
    rustOrange,
    rustTeal,
    metalBrushed,
    pipeBronze: trackMat(new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.36, metalness: 0.86 })),
    skullAltar,
    diamondMesh: makeDiamondMesh(),
    grateIron,
    bookSpines,
    doorWood,
    doorMetal,
    signHighVoltage,
    signGasoline: makeSign('#8c1e1e', 'GASOLINE', 'FLAMMABLE', '#2a0808', '#f0e3c8'),
    signTessenderloo: makeSign('#3c4a49', 'TESSENDERLOO', 'SECTOR 1 - 2', '#202625', '#d5d2c5'),
    bloodDecal: makeBloodDecal(),
    toxicPatch: makeToxicPatch(),
    waterSurface: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0c2124'),
        roughness: 0.08,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.85,
        transparent: true,
        opacity: 0.9,
      }),
    ),
    mirrorSurface: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#a4b2b8'),
        roughness: 0.04,
        metalness: 0.98,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.1,
      }),
    ),
    grannyDress,
    grannyLimbs,
    grannyFlesh,
    grannyFace,
    grannySkin,
    grannyEye,
    grannyTeeth,
    grannySpider,
    grannyBat: makeWoodPbr('#52311b', 'rgba(128,12,12,0.72)', 4, true, 708, 1, 1, 0.62),
    itemGasCan,
    itemPepperSpray,
    itemBattery,
    itemShotgunWood,
    itemShotgunMetal,
    itemBirdSeed,
    itemNoteBlood,
    paperTan,
    paintedRedMetal,
    paintedGreenMetal,
    barrelMetal,
    grannyPainting,
    applyCustomTexture,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
