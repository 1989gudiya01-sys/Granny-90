import * as THREE from 'three';
import type { PbrMaterialSet } from './textures';

export interface GrannyRig {
  root: THREE.Group;
  bipedalGroup: THREE.Group;
  spiderGroup: THREE.Group;
  torsoGroup: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  batGroup: THREE.Group;
  spiderLegs: THREE.Group[];
  setSpiderMode: (enabled: boolean) => void;
  updateAnimation: (time: number, dt: number, mode: 'menu' | 'patrol' | 'chase' | 'stunned') => void;
}

function createClawedHand(mat: THREE.Material, side: -1 | 1): THREE.Group {
  const hand = new THREE.Group();
  // Gaunt narrow drooping palm matching uploaded Granny silhouette (UV1 Limbs)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.092, 0.022), mat);
  palm.position.set(0, -0.046, 0);
  hand.add(palm);

  const thumb = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.068, 6), mat);
  thumb.position.set(side * -0.028, -0.048, 0.014);
  thumb.rotation.z = side * 0.48;
  thumb.rotation.x = Math.PI * 0.92;
  hand.add(thumb);

  const clawMat = new THREE.MeshStandardMaterial({ color: 0x261a15, roughness: 0.48 });
  for (let i = 0; i < 4; i++) {
    const fx = -0.018 + i * 0.012;
    const len = i === 1 || i === 2 ? 0.115 : 0.096;
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0028, len, 6), mat);
    finger.position.set(fx, -0.088 - len * 0.46, 0.006);
    finger.rotation.x = -0.14;
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.0038, 0.026, 5), clawMat);
    claw.position.set(fx, -0.092 - len * 0.92, 0.016);
    claw.rotation.x = -Math.PI * 0.85;
    hand.add(finger, claw);
  }
  return hand;
}

export function createGrannyRig(mats: PbrMaterialSet): GrannyRig {
  const root = new THREE.Group();
  root.name = 'GrannyEntity';

  const bipedalGroup = new THREE.Group();
  root.add(bipedalGroup);

  // Subtle legs tucked inside the long flaring bell gown
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, 0.64, 0);
  const lShin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.58, 8), mats.grannyLimbs);
  lShin.position.y = -0.29;
  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.21), mats.grannyLimbs);
  lFoot.position.set(0, -0.59, 0.04);
  leftLeg.add(lShin, lFoot);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, 0.64, 0);
  const rShin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.58, 8), mats.grannyLimbs);
  rShin.position.y = -0.29;
  const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.21), mats.grannyLimbs);
  rFoot.position.set(0, -0.59, 0.04);
  rightLeg.add(rShin, rFoot);
  bipedalGroup.add(leftLeg, rightLeg);

  // Exact Bell-Shaped Floor-Length Olive-Grey Dress using smooth LatheGeometry (UV Map 3)
  const lowerDressProfile = [
    new THREE.Vector2(0.01, 0.01),
    new THREE.Vector2(0.45, 0.0),
    new THREE.Vector2(0.465, 0.035),
    new THREE.Vector2(0.415, 0.13),
    new THREE.Vector2(0.355, 0.26),
    new THREE.Vector2(0.315, 0.44),
    new THREE.Vector2(0.305, 0.68),
    new THREE.Vector2(0.298, 0.92),
    new THREE.Vector2(0.285, 1.09),
  ];
  const skirtGeo = new THREE.LatheGeometry(lowerDressProfile, 28);
  // Add subtle organic vertical cloth drape folds + slight hem ripple matching the render
  const sPos = skirtGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    const ang = Math.atan2(z, x);
    const t = Math.max(0, 1 - y / 1.09);
    const fold = 1 + Math.sin(ang * 7 + y * 1.4) * 0.018 * t + Math.cos(ang * 5 - 0.6) * 0.012 * t;
    sPos.setX(i, x * fold);
    sPos.setZ(i, z * fold * 0.92);
  }
  skirtGeo.computeVertexNormals();
  const skirtLower = new THREE.Mesh(skirtGeo, mats.grannyDress);
  skirtLower.castShadow = true;
  skirtLower.receiveShadow = true;
  bipedalGroup.add(skirtLower);

  // Upper Torso seamlessly continuing the bell gown silhouette up to rounded shoulders (~1.92m total height)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.06, 0);
  bipedalGroup.add(torsoGroup);

  const upperDressProfile = [
    new THREE.Vector2(0.284, 0.0),
    new THREE.Vector2(0.272, 0.14),
    new THREE.Vector2(0.252, 0.27),
    new THREE.Vector2(0.228, 0.39),
    new THREE.Vector2(0.205, 0.465),
    new THREE.Vector2(0.155, 0.50),
    new THREE.Vector2(0.072, 0.505),
  ];
  const upperGeo = new THREE.LatheGeometry(upperDressProfile, 26);
  // Subtle UV vertical shift so upper bodice reads the clean vertical woven cloth part of UV3
  const uUv = upperGeo.attributes.uv;
  for (let i = 0; i < uUv.count; i++) {
    uUv.setY(i, 0.5 + uUv.getY(i) * 0.48);
  }
  const uPos = upperGeo.attributes.position;
  for (let i = 0; i < uPos.count; i++) {
    uPos.setZ(i, uPos.getZ(i) * 0.86);
  }
  upperGeo.computeVertexNormals();
  const torso = new THREE.Mesh(upperGeo, mats.grannyDress);
  torso.castShadow = true;
  torso.receiveShadow = true;
  torsoGroup.add(torso);

  // Rounded Short Shoulder Cap Sleeves hugging the upper shoulders (matching uploaded render)
  const makeCapSleeve = (side: -1 | 1) => {
    const sleeve = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.grannyDress,
    );
    sleeve.scale.set(1.08, 0.86, 0.96);
    sleeve.position.set(side * 0.185, 0.435, 0.0);
    sleeve.rotation.z = side * -0.46;
    sleeve.castShadow = true;
    return sleeve;
  };
  torsoGroup.add(makeCapSleeve(-1), makeCapSleeve(1));

  // Slender neck & Oval Bald Pale Head + Front-Mapped Exact Face Portrait
  const head = new THREE.Group();
  head.position.set(0, 0.695, 0.025);
  torsoGroup.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.21, 12), mats.grannyFlesh);
  neck.position.set(0, -0.145, -0.008);
  head.add(neck);

  // Smooth oval bald pale greyish skull (UV Map 2)
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.144, 24, 20), mats.grannyFlesh);
  skull.scale.set(0.84, 1.24, 0.92);
  skull.castShadow = true;
  head.add(skull);

  // Exact front-facing curved face portrait directly along +Z using cropped Screenshot_2026_1230_102353_6094b8cb.png
  const faceMask = new THREE.Mesh(
    new THREE.SphereGeometry(0.149, 24, 20, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.14, Math.PI * 0.72),
    mats.grannyFace,
  );
  faceMask.scale.set(0.86, 1.24, 0.95);
  faceMask.rotation.y = 0; // phi = PI/2 faces +Z directly (front)
  head.add(faceMask);

  // Subtle 3D recessed dark hollow eye sockets + faint dark-red rim matching uploaded portrait
  const socketMat = new THREE.MeshStandardMaterial({ color: 0x070202, roughness: 0.96 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x450b08,
    emissive: new THREE.Color('#280404'),
    emissiveIntensity: 0.4,
    roughness: 0.7,
  });
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), rimMat);
    rim.scale.set(0.95, 1.15, 0.35);
    rim.position.set(side * 0.036, 0.032, 0.129);
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), socketMat);
    socket.scale.set(0.92, 1.12, 0.36);
    socket.position.set(side * 0.036, 0.032, 0.132);
    head.add(rim, socket);
  });

  // Signature subtle diagonal lopsided jagged grin contour angled up toward right cheek
  const grinGroup = new THREE.Group();
  grinGroup.position.set(0.012, -0.068, 0.124);
  grinGroup.rotation.z = 0.48;
  grinGroup.rotation.y = 0.14;
  const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.018, 0.014), socketMat);
  grinGroup.add(mouthLine);
  for (let t = 0; t < 6; t++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.011, 0.012), mats.grannyTeeth);
    tooth.position.set(-0.036 + t * 0.0145, t % 2 === 0 ? 0.004 : -0.004, 0.005);
    grinGroup.add(tooth);
  }
  head.add(grinGroup);

  // Distinctive Outward-Bent Thin Elongated Hanging Arms (UV Map 1 — speckled pale-greyish-brown limbs)
  const buildArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.185, 0.405, 0.0);

    // Upper arm angled sharply outward to thin elbow
    const upperPivot = new THREE.Group();
    upperPivot.rotation.z = side * 0.68;
    const upperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.031, 0.285, 10), mats.grannyLimbs);
    upperMesh.position.y = -0.142;
    upperMesh.castShadow = true;
    upperPivot.add(upperMesh);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.031, 8, 8), mats.grannyLimbs);
    elbowJoint.position.set(side * 0.178, -0.22, 0.005);

    // Slender forearm dropping straight down along the dress flank
    const foreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.014, 0.44, 10), mats.grannyLimbs);
    foreMesh.position.set(side * 0.184, -0.44, 0.012);
    foreMesh.rotation.z = side * -0.04;
    foreMesh.castShadow = true;

    const hand = createClawedHand(mats.grannyLimbs, side);
    hand.position.set(side * 0.192, -0.655, 0.015);
    hand.rotation.z = side * -0.08;

    armGroup.add(upperPivot, elbowJoint, foreMesh, hand);
    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  torsoGroup.add(leftArm, rightArm);

  // Blood-stained sculpted wooden bat held cleanly in right hand (hidden in menu idle so exact render silhouette shows)
  const batGroup = new THREE.Group();
  batGroup.position.set(0.192, -0.71, 0.04);
  batGroup.rotation.x = Math.PI * 0.34;
  const batGrip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.018, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e1815, roughness: 0.92 }),
  );
  const batShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.02, 0.34, 10), mats.grannyBat);
  batShaft.position.y = 0.26;
  const batHead = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.34, 12), mats.grannyBat);
  batHead.position.y = 0.57;
  batHead.castShadow = true;
  const batBloodTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x6e0d0d, roughness: 0.25, metalness: 0.08 }),
  );
  batBloodTip.position.y = 0.73;
  batGroup.add(batGrip, batShaft, batHead, batBloodTip);
  rightArm.add(batGroup);

  // Soft contact shadow under Granny's wide flared hem
  const contact = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.58, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.018;
  root.add(contact);

  // --- SPIDER MUTATION FORM (Strictly Sewer Tunnel & Underground Dock; reuses exact 3 UV maps!) ---
  const spiderGroup = new THREE.Group();
  spiderGroup.visible = false;
  root.add(spiderGroup);

  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), mats.grannyLimbs);
  abdomen.scale.set(0.95, 0.8, 1.3);
  abdomen.position.set(0, 0.56, -0.44);
  abdomen.castShadow = true;
  spiderGroup.add(abdomen);

  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), mats.grannyDress);
  thorax.scale.set(1.0, 0.78, 1.15);
  thorax.position.set(0, 0.52, 0.14);
  spiderGroup.add(thorax);

  const sHead = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 16), mats.grannyFlesh);
  sHead.scale.set(0.86, 1.22, 0.92);
  sHead.position.set(0, 0.64, 0.42);
  const sFace = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 18, 16, Math.PI * 0.22, Math.PI * 0.56, Math.PI * 0.14, Math.PI * 0.72),
    mats.grannyFace,
  );
  sFace.scale.set(0.88, 1.22, 0.95);
  sFace.rotation.y = 0; // faces +Z directly
  sHead.add(sFace);
  spiderGroup.add(sHead);

  const spiderLegs: THREE.Group[] = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.24, 0.54, 0.26 - i * 0.22);
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.6, 8), mats.grannyLimbs);
      femur.position.set(side * 0.24, 0.2, 0);
      femur.rotation.z = side * -0.82;
      const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.012, 0.82, 8), mats.grannyLimbs);
      tibia.position.set(side * 0.6, -0.18, 0);
      tibia.rotation.z = side * 0.34;
      leg.add(femur, tibia);
      spiderGroup.add(leg);
      spiderLegs.push(leg);
    }
  }

  root.traverse((obj) => {
    obj.frustumCulled = false;
  });

  let isSpider = false;

  return {
    root,
    bipedalGroup,
    spiderGroup,
    torsoGroup,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    batGroup,
    spiderLegs,
    setSpiderMode: (enabled: boolean) => {
      if (isSpider === enabled) return;
      isSpider = enabled;
      bipedalGroup.visible = !enabled;
      spiderGroup.visible = enabled;
    },
    updateAnimation: (time: number, _dt: number, mode: 'menu' | 'patrol' | 'chase' | 'stunned') => {
      if (isSpider) {
        const freq = mode === 'chase' ? 18 : 10;
        spiderGroup.position.y = mode === 'stunned' ? -0.18 : Math.sin(time * freq) * 0.05;
        spiderGroup.rotation.x = mode === 'stunned' ? -0.32 : Math.sin(time * 3.5) * 0.04;
        spiderLegs.forEach((leg, i) => {
          const side = i < 4 ? -1 : 1;
          const phase = i * 1.15;
          leg.rotation.y = Math.sin(time * freq + phase) * 0.28 * side;
          leg.rotation.z = Math.cos(time * freq + phase) * 0.22;
        });
        return;
      }

      batGroup.visible = mode !== 'menu';

      if (mode === 'menu') {
        const twitch = Math.sin(time * 8.2) > 0.94 ? 0.16 : 0;
        torsoGroup.rotation.x = 0.02 + Math.sin(time * 1.2) * 0.015;
        torsoGroup.rotation.y = Math.sin(time * 0.5) * 0.08;
        bipedalGroup.position.y = Math.sin(time * 1.6) * 0.012;
        head.rotation.z = Math.sin(time * 0.8) * 0.06 + twitch;
        head.rotation.x = 0.03 + Math.sin(time * 1.1) * 0.025;
        leftArm.rotation.x = -0.04 + Math.sin(time * 1.1) * 0.03;
        rightArm.rotation.x = -0.04 + Math.cos(time * 1.0) * 0.03;
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
      } else if (mode === 'stunned') {
        torsoGroup.rotation.x = -0.45;
        bipedalGroup.position.y = -0.42;
        head.rotation.z = Math.sin(time * 11) * 0.28;
        leftArm.rotation.x = 0.55;
        rightArm.rotation.x = 0.55;
      } else if (mode === 'chase') {
        const w = time * 11;
        torsoGroup.rotation.x = 0.2 + Math.sin(w) * 0.045;
        torsoGroup.rotation.y = Math.sin(w * 0.5) * 0.16;
        bipedalGroup.position.y = Math.abs(Math.sin(w)) * 0.075;
        head.rotation.z = Math.sin(w * 1.4) * 0.15;
        head.rotation.x = -0.1;
        leftArm.rotation.x = -0.95 + Math.sin(w) * 0.32;
        rightArm.rotation.x = -1.25 + Math.sin(w + 0.4) * 0.4;
        batGroup.rotation.z = Math.sin(w) * 0.24;
        leftLeg.rotation.x = Math.sin(w) * 0.38;
        rightLeg.rotation.x = -Math.sin(w) * 0.38;
      } else {
        const w = time * 5.2;
        torsoGroup.rotation.x = 0.06;
        torsoGroup.rotation.y = Math.sin(w * 0.5) * 0.08;
        bipedalGroup.position.y = Math.abs(Math.sin(w)) * 0.03;
        head.rotation.z = Math.sin(time * 1.9) * 0.09;
        head.rotation.x = 0.03;
        leftArm.rotation.x = -0.18 + Math.sin(w) * 0.16;
        rightArm.rotation.x = -0.28 + Math.cos(w) * 0.16;
        batGroup.rotation.z = Math.sin(w) * 0.08;
        leftLeg.rotation.x = Math.sin(w) * 0.22;
        rightLeg.rotation.x = -Math.sin(w) * 0.22;
      }
    },
  };
}
