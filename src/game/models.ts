import * as THREE from 'three';
import { CharacterSpec, HoverboardId, ObstacleType, ZoneId } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface ArticulatedRunner {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hoverboardMount: THREE.Group;
  contactShadow: THREE.Mesh;
}

export interface ArticulatedRoadDog {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  head: THREE.Group;
  jaw: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  tail: THREE.Group;
  legs: THREE.Group[]; // [FL, FR, BL, BR]
  barkRing: THREE.Mesh;
  contactShadow: THREE.Mesh;
}

function makeContactShadow(textures: ProceduralTextureSet, radiusX = 0.75, radiusZ = 0.75): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.02;
  return mesh;
}

export function buildRunnerModel(
  spec: CharacterSpec,
  textures: ProceduralTextureSet
): ArticulatedRunner {
  const root = new THREE.Group();
  const contactShadow = makeContactShadow(textures, 0.7, 0.7);
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69a6a, roughness: 0.65, metalness: 0.02 });
  const primaryMat = new THREE.MeshStandardMaterial({ color: spec.primaryColor, roughness: 0.78, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.62, metalness: 0.12 });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: spec.outfitStyle === 'daura' ? 0xe5dfd0 : 0x1e293b,
    roughness: 0.85,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.1 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x181312, roughness: 0.88, metalness: 0.04 });

  const torso = new THREE.Group();
  torso.position.set(0, 0.88, 0);
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.3), primaryMat);
  chest.position.y = 0.28;
  chest.castShadow = true;
  torso.add(chest);

  if (spec.outfitStyle === 'hoodie') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.18), accentMat);
    pack.position.set(0, 0.28, 0.22);
    pack.castShadow = true;
    torso.add(pack);
    const pocket = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.16, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
    );
    pocket.position.set(0, 0.18, 0.31);
    torso.add(pocket);
  } else if (spec.outfitStyle === 'kurta') {
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.33, 0.28, 12), primaryMat);
    hem.position.y = -0.02;
    torso.add(hem);
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), accentMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.52;
    torso.add(scarf);
  } else if (spec.outfitStyle === 'daura') {
    const askot = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.42, 0.32), accentMat);
    askot.position.y = 0.32;
    torso.add(askot);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 0.3, 12), primaryMat);
    skirt.position.y = -0.04;
    torso.add(skirt);
  } else if (spec.outfitStyle === 'parka') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.14, 12), accentMat);
    collar.position.y = 0.56;
    torso.add(collar);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.22), accentMat);
    pack.position.set(0, 0.3, 0.24);
    pack.castShadow = true;
    torso.add(pack);
  }

  const head = new THREE.Group();
  head.position.set(0, 0.62, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  cranium.position.y = 0.17;
  cranium.castShadow = true;
  head.add(cranium);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.218, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.19, 0.02);
  hair.rotation.x = 0.18;
  head.add(hair);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.25 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
  leftEye.position.set(-0.075, 0.18, -0.19);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.075;
  head.add(leftEye, rightEye);

  if (spec.hatStyle === 'dhaka_topi') {
    const topiMat = new THREE.MeshStandardMaterial({
      map: textures.dhakaTexture,
      roughness: 0.72,
      metalness: 0.05,
    });
    const topi = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.15, 16), topiMat);
    topi.position.set(0.02, 0.36, 0.01);
    topi.rotation.z = -0.14;
    topi.castShadow = true;
    head.add(topi);
  } else if (spec.hatStyle === 'beanie') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
      accentMat
    );
    beanie.position.y = 0.22;
    head.add(beanie);
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), shoeMat);
    pom.position.y = 0.44;
    head.add(pom);
  }

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.32, 0.5, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.24, 6, 8), primaryMat);
    sleeve.position.y = -0.14;
    sleeve.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat);
    hand.position.y = -0.34;
    arm.add(sleeve, hand);
    torso.add(arm);
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  const makeLeg = (side: -1 | 1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.14, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.42, 6, 8), pantsMat);
    thigh.position.y = -0.34;
    thigh.castShadow = true;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.13, 0.28), shoeMat);
    shoe.position.set(0, -0.78, -0.04);
    shoe.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.04, 0.3), soleMat);
    sole.position.set(0, -0.84, -0.04);
    leg.add(thigh, shoe, sole);
    bodyPivot.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const hoverboardMount = new THREE.Group();
  hoverboardMount.position.set(0, 0.16, 0);
  bodyPivot.add(hoverboardMount);

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hoverboardMount,
    contactShadow,
  };
}

export function buildHoverboardMesh(
  id: HoverboardId,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  if (id === 'changa') {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.95);
    shape.lineTo(0.46, 0.15);
    shape.lineTo(0, -0.85);
    shape.lineTo(-0.46, 0.15);
    shape.closePath();
    const boardGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    boardGeo.rotateX(Math.PI / 2);
    const boardMat = new THREE.MeshStandardMaterial({
      map: textures.changaTexture,
      roughness: 0.35,
      metalness: 0.1,
    });
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.y = 0.04;
    group.add(board);

    const sparMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 });
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.75, 8), sparMat);
    spine.rotation.x = Math.PI / 2;
    spine.position.y = 0.06;
    group.add(spine);

    const glowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    });
    const thruster = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.24, 16), glowMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.y = -0.02;
    group.add(thruster);
  } else {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x1d4ed8,
      roughness: 0.22,
      metalness: 0.35,
      clearcoat: 0.85,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.15 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 1.45), bodyMat);
    hull.position.y = 0.08;
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.32, 10), roofMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0.12, -0.72);
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 2.2,
    });
    const padL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), glowMat);
    padL.position.set(-0.24, -0.02, 0.45);
    const padR = padL.clone();
    padR.position.x = 0.24;
    const padF = padL.clone();
    padF.position.set(0, -0.02, -0.55);
    group.add(hull, nose, padL, padR, padF);
  }
  return group;
}

export function buildRoadDogChaser(textures: ProceduralTextureSet): ArticulatedRoadDog {
  const root = new THREE.Group();
  const contactShadow = makeContactShadow(textures, 0.65, 0.78);
  root.add(contactShadow);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 0.56, 0);
  root.add(bodyGroup);

  const furMat = new THREE.MeshStandardMaterial({ color: 0xd9822b, roughness: 0.86, metalness: 0.02 });
  const patchMat = new THREE.MeshStandardMaterial({ color: 0x5c3416, roughness: 0.9 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfde8c8, roughness: 0.88 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.25 });

  // Muscular chest & torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.58, 8, 12), furMat);
  torso.rotation.x = Math.PI / 2;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Cream chest ruff
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 10), creamMat);
  chest.position.set(0, -0.04, -0.24);
  bodyGroup.add(chest);

  // Dark saddle patch on back
  const patch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), patchMat);
  patch.scale.set(0.95, 0.65, 1.35);
  patch.position.set(0, 0.12, 0.06);
  bodyGroup.add(patch);

  // Red street collar & brass bell
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 14), collarMat);
  collar.position.set(0, 0.07, -0.32);
  collar.rotation.x = 0.25;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bellMat);
  bell.position.set(0, -0.14, -0.38);
  bodyGroup.add(collar, bell);

  // Expressive Head Group
  const head = new THREE.Group();
  head.position.set(0, 0.22, -0.44);
  bodyGroup.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), furMat);
  skull.castShadow = true;
  head.add(skull);

  // Upper snout & nose
  const upperSnout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.22), creamMat);
  upperSnout.position.set(0, -0.02, -0.2);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), darkMat);
  nose.position.set(0, 0.01, -0.31);
  head.add(upperSnout, nose);

  // Articulated lower barking jaw + tongue
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.08, -0.1);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.19), creamMat);
  lowerJaw.position.set(0, -0.02, -0.09);
  const tongue = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.025, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 })
  );
  tongue.position.set(0, 0.01, -0.11);
  jaw.add(lowerJaw, tongue);
  head.add(jaw);

  // Eyes & eyebrows
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkMat);
  eyeL.position.set(-0.085, 0.06, -0.16);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.085;
  head.add(eyeL, eyeR);

  // Floppy articulated ears
  const makeEar = (side: -1 | 1) => {
    const ear = new THREE.Group();
    ear.position.set(side * 0.15, 0.14, 0.02);
    const flap = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.19, 6), patchMat);
    flap.position.set(side * 0.04, 0.04, 0);
    flap.rotation.z = -side * 0.55;
    ear.add(flap);
    head.add(ear);
    return ear;
  };
  const earL = makeEar(-1);
  const earR = makeEar(1);

  // Bark shockwave ring around muzzle
  const barkRing = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 0.17, 16),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  barkRing.position.set(0, -0.04, -0.4);
  head.add(barkRing);

  // Curled bushy tail
  const tail = new THREE.Group();
  tail.position.set(0, 0.12, 0.42);
  const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.28, 6, 8), furMat);
  tailBase.position.set(0, 0.14, 0.1);
  tailBase.rotation.x = -0.75;
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), creamMat);
  tailTip.position.set(0, 0.26, 0.18);
  tail.add(tailBase, tailTip);
  bodyGroup.add(tail);

  // 4 Articulated Legs with cream paws
  const legOffsets: [number, number, number][] = [
    [-0.14, -0.12, -0.26], // FL
    [0.14, -0.12, -0.26],  // FR
    [-0.15, -0.12, 0.26],  // BL
    [0.15, -0.12, 0.26],   // BR
  ];
  const legs = legOffsets.map(([lx, ly, lz]) => {
    const lg = new THREE.Group();
    lg.position.set(lx, ly, lz);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 8), furMat);
    limb.position.y = -0.18;
    limb.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), creamMat);
    paw.scale.set(1, 0.7, 1.3);
    paw.position.set(0, -0.36, -0.03);
    lg.add(limb, paw);
    bodyGroup.add(lg);
    return lg;
  });

  return {
    root,
    bodyGroup,
    head,
    jaw,
    earL,
    earR,
    tail,
    legs,
    barkRing,
    contactShadow,
  };
}

export function buildObstacleMesh(
  type: ObstacleType,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();

  if (type === 'tempo_moving' || type === 'tempo_parked') {
    group.add(makeContactShadow(textures, 1.15, 2.1));
    const isMoving = type === 'tempo_moving';
    const bodyColor = isMoving ? 0x2563eb : 0x0d9488;
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: bodyColor,
      roughness: 0.25,
      metalness: 0.25,
      clearcoat: 0.8,
    });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.1 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9, metalness: 0.05 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.15,
      metalness: 0.3,
      transparent: true,
      opacity: 0.72,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 3.2), bodyMat);
    chassis.position.set(0, 0.62, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.79, 0.2, 3.22), yellowMat);
    stripe.position.set(0, 0.68, 0);
    group.add(stripe);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 2.75), yellowMat);
    roof.position.set(0, 1.72, 0.12);
    roof.castShadow = true;
    group.add(roof);

    const cabinBack = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.76, 1.95), bodyMat);
    cabinBack.position.set(0, 1.32, 0.55);
    group.add(cabinBack);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.08), glassMat);
    windshield.position.set(0, 1.32, -0.95);
    windshield.rotation.x = 0.2;
    group.add(windshield);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.64, 0.65), bodyMat);
    nose.position.set(0, 0.62, -1.65);
    nose.rotation.x = 0.15;
    group.add(nose);

    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: isMoving ? 0xfef08a : 0x52525b,
      emissiveIntensity: isMoving ? 2.5 : 0.2,
    });
    const hlL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), headlightMat);
    hlL.rotation.x = Math.PI / 2;
    hlL.position.set(-0.48, 0.66, -1.96);
    const hlR = hlL.clone();
    hlR.position.x = 0.48;
    group.add(hlL, hlR);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const wFront = new THREE.Mesh(wheelGeo, tireMat);
    wFront.position.set(0, 0.32, -1.55);
    const wRL = new THREE.Mesh(wheelGeo, tireMat);
    wRL.position.set(-0.82, 0.32, 1.05);
    const wRR = wRL.clone();
    wRR.position.x = 0.82;
    group.add(wFront, wRL, wRR);
    group.userData.wheels = [wFront, wRL, wRR];

    if (isMoving) {
      group.rotation.y = Math.PI;
    }
  } else if (type === 'scooter') {
    group.add(makeContactShadow(textures, 0.65, 1.1));
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.22,
      metalness: 0.25,
      clearcoat: 0.85,
    });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 1.35), paintMat);
    deck.position.y = 0.36;
    deck.castShadow = true;
    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.28), paintMat);
    frontShield.position.set(0, 0.74, -0.52);
    frontShield.rotation.x = -0.18;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.72), seatMat);
    seat.position.set(0, 0.72, 0.22);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.78, 8), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.08, -0.45);
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wF = new THREE.Mesh(wheelGeo, tireMat);
    wF.position.set(0, 0.24, -0.62);
    const wR = new THREE.Mesh(wheelGeo, tireMat);
    wR.position.set(0, 0.24, 0.56);
    const headlamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.8 })
    );
    headlamp.position.set(0, 0.94, -0.64);
    group.add(deck, frontShield, seat, handlebar, wF, wR, headlamp);
    group.rotation.y = Math.PI * 0.18;
  } else if (type === 'pushcart') {
    group.add(makeContactShadow(textures, 1.0, 1.3));
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.45, metalness: 0.75 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 2.0), woodMat);
    bed.position.y = 0.72;
    bed.castShadow = true;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 2.06), woodMat);
    rim.position.y = 0.84;
    group.add(bed, rim);

    const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14);
    wGeo.rotateZ(Math.PI / 2);
    const wL = new THREE.Mesh(wGeo, metalMat);
    wL.position.set(-0.82, 0.42, 0);
    const wR = wL.clone();
    wR.position.x = 0.82;
    group.add(wL, wR);

    const vegColors = [0xdc2626, 0xfef3c7, 0x16a34a, 0xf97316, 0x65a30d];
    for (let i = 0; i < 9; i++) {
      const col = vegColors[i % vegColors.length];
      const veg = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22 + (i % 3) * 0.04, 0),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })
      );
      veg.position.set(((i % 3) - 1) * 0.42, 1.0, (Math.floor(i / 3) - 1) * 0.55);
      veg.castShadow = true;
      group.add(veg);
    }
  } else if (type === 'roadwork') {
    const pitMat = new THREE.MeshStandardMaterial({ color: 0x181311, roughness: 0.95 });
    const pit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.5), pitMat);
    pit.position.y = 0.02;
    group.add(pit);

    const hazMat = new THREE.MeshStandardMaterial({ map: textures.hazardTexture, roughness: 0.55 });
    const barrierBoard = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.38, 0.12), hazMat);
    barrierBoard.position.set(0, 0.68, -0.45);
    barrierBoard.castShadow = true;
    const legMat = new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.5, metalness: 0.6 });
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.12), legMat);
    legL.position.set(-0.82, 0.42, -0.45);
    const legR = legL.clone();
    legR.position.x = 0.82;
    group.add(barrierBoard, legL, legR);

    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const coneL = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.52, 10), coneMat);
    coneL.position.set(-0.75, 0.26, 0.55);
    const coneR = coneL.clone();
    coneR.position.x = 0.75;
    group.add(coneL, coneR);
  } else if (type === 'prayer_wire') {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.5 });
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 8), poleMat);
    poleL.position.set(-1.15, 1.8, 0);
    const poleR = poleL.clone();
    poleR.position.x = 1.15;
    group.add(poleL, poleR);

    const wireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.35, 8), wireMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.45, 0);
    group.add(bar);

    const barLow = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), wireMat);
    barLow.rotation.z = Math.PI / 2;
    barLow.position.set(0, 1.38, 0);
    group.add(barLow);

    const flagColors = [0x2563eb, 0xf8fafc, 0xdc2626, 0x16a34a, 0xfacc15];
    const flags: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const fMat = new THREE.MeshStandardMaterial({
        color: flagColors[i % flagColors.length],
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.44), fMat);
      flag.position.set(-0.88 + i * 0.35, 1.62, 0.03);
      flag.rotation.x = 0.18;
      group.add(flag);
      flags.push(flag);
    }
    group.userData.flags = flags;
  }

  return group;
}

export function buildCollectibleMesh(
  type: 'rupee' | 'momo' | 'changa_token' | 'chiya_boost' | 'prayer_magnet',
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();

  if (type === 'rupee') {
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.2,
      metalness: 0.88,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: textures.rupeeTexture,
      roughness: 0.25,
      metalness: 0.75,
    });
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 18), [
      rimMat,
      faceMat,
      faceMat,
    ]);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 0.65;
    group.add(coin);
  } else if (type === 'momo') {
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 0.08, 16), plateMat);
    plate.position.y = 0.55;
    group.add(plate);

    const doughMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const dumpling = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), doughMat);
      dumpling.scale.set(1.1, 0.75, 0.9);
      dumpling.position.set(Math.cos(angle) * 0.22, 0.64, Math.sin(angle) * 0.22);
      group.add(dumpling);
    }
    const achar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.09, 0.09, 10),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, emissive: 0x7f1d1d, emissiveIntensity: 0.3 })
    );
    achar.position.y = 0.62;
    group.add(achar);
  } else if (type === 'changa_token') {
    const kiteMat = new THREE.MeshStandardMaterial({
      map: textures.changaTexture,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });
    const kite = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.65), kiteMat);
    kite.rotation.z = Math.PI / 4;
    kite.position.y = 0.78;
    group.add(kite);

    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.36, 4),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 })
    );
    tail.position.y = 0.25;
    group.add(tail);
  } else if (type === 'chiya_boost') {
    const matkaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const teaMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.46, 12), matkaMat);
    cup.position.y = 0.68;
    const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), teaMat);
    tea.position.y = 0.91;
    const aura = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.04, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
    );
    aura.position.y = 0.72;
    group.add(cup, tea, aura);
  } else if (type === 'prayer_magnet') {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.9,
      emissive: 0xb45309,
      emissiveIntensity: 0.4,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 14), goldMat);
    wheel.position.y = 0.85;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 8), woodMat);
    handle.position.y = 0.45;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.2, 10), goldMat);
    finial.position.y = 1.15;
    group.add(wheel, handle, finial);
  }

  return group;
}

export function buildRoadsideScenery(
  zoneId: ZoneId,
  side: -1 | 1,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  const swayNodes: THREE.Object3D[] = [];

  if (zoneId === 'thamel' || zoneId === 'tihar') {
    const brickMat = new THREE.MeshStandardMaterial({
      map: textures.brickTexture,
      roughness: 0.85,
      metalness: 0.02,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3b1f14, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({
      color: zoneId === 'tihar' ? 0x581c87 : 0x7f1d1d,
      roughness: 0.68,
    });

    const width = 4.5;
    const height = 6.2 + Math.random() * 2.4;
    const depth = 7.4;

    const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), brickMat);
    building.position.set(0, height / 2, 0);
    building.receiveShadow = true;
    group.add(building);

    const winMat = new THREE.MeshStandardMaterial({
      color: zoneId === 'tihar' ? 0xfde047 : 0xfef3c7,
      emissive: zoneId === 'tihar' ? 0xf59e0b : 0x451a03,
      emissiveIntensity: zoneId === 'tihar' ? 1.4 : 0.2,
      roughness: 0.4,
    });
    const faceX = -side * (width / 2 + 0.06);
    for (let floor = 0; floor < 2; floor++) {
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 3.8), woodMat);
      winFrame.position.set(faceX, 3.2 + floor * 2.2, 0);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.9, 2.8), winMat);
      winGlass.position.set(faceX, 3.2 + floor * 2.2, 0);
      group.add(winFrame, winGlass);
    }

    const overhang = new THREE.Mesh(new THREE.BoxGeometry(width + 1.2, 0.35, depth + 0.4), roofMat);
    overhang.position.set(-side * 0.35, height + 0.15, 0);
    overhang.rotation.z = side * 0.18;
    group.add(overhang);

    const awningColor = zoneId === 'tihar' ? 0xd97706 : Math.random() > 0.5 ? 0x0d9488 : 0xe11d48;
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.12, 6.2),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.75 })
    );
    awning.position.set(-side * (width / 2 + 0.65), 2.3, 0);
    awning.rotation.z = side * 0.25;
    group.add(awning);

    // Swaying shop pennant / Tihar lamps
    if (zoneId === 'tihar') {
      const lampMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.2,
      });
      for (let z = -2.4; z <= 2.4; z += 1.6) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lampMat);
        lamp.position.set(-side * (width / 2 + 0.9), 2.05, z);
        group.add(lamp);
        swayNodes.push(lamp);
      }
    } else {
      const flagMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7, side: THREE.DoubleSide });
      const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 1.0), flagMat);
      banner.position.set(-side * (width / 2 + 1.15), 2.85, 0);
      group.add(banner);
      swayNodes.push(banner);
    }
  } else {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92, flatShading: true });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), rockMat);
    cliff.scale.set(1.1, 1.8, 1.3);
    cliff.position.set(side * 1.4, 2.2, 0);
    group.add(cliff);

    const treeGroup = new THREE.Group();
    treeGroup.position.set(-side * 0.8, 0, 0);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 2.2, 7), trunkMat);
    trunk.position.y = 1.1;
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.8, 8), pineMat);
    tier1.position.y = 3.0;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 8), pineMat);
    tier2.position.y = 4.4;
    const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.1, 8), snowMat);
    snowCap.position.y = 5.2;
    treeGroup.add(trunk, tier1, tier2, snowCap);
    group.add(treeGroup);
    swayNodes.push(treeGroup);

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.3, 7.6),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.5 })
    );
    rail.position.set(-side * 2.1, 0.65, 0);
    group.add(rail);
  }

  group.userData.swayNodes = swayNodes;
  return group;
}

export function buildHorizonBackdrop(zoneId: ZoneId): THREE.Group {
  const group = new THREE.Group();
  const mountainMat = new THREE.MeshStandardMaterial({
    color: zoneId === 'tihar' ? 0x3b2654 : zoneId === 'himalaya' ? 0x64748b : 0x8b6b61,
    roughness: 0.95,
    flatShading: true,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: zoneId === 'tihar' ? 0xfde68a : 0xf8fafc,
    roughness: 0.7,
    flatShading: true,
  });

  const peakCount = 7;
  for (let i = 0; i < peakCount; i++) {
    const x = (i - 3) * 26;
    const h = 28 + (i % 3) * 14;
    const r = 20 + (i % 2) * 8;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mountainMat);
    peak.position.set(x, h / 2 - 2, -135 - (i % 2) * 14);
    group.add(peak);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.42, h * 0.42, 6), snowMat);
    cap.position.set(x, h * 0.79 - 2, peak.position.z);
    group.add(cap);
  }
  return group;
}
