import * as THREE from 'three';
import type { ClinicMaterialLibrary } from './voxelMaterials';

export interface VoxelCharacterRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  head: THREE.Group;
  setPalette?: (shirtHex: number, hairHex: number) => void;
}

export interface VoxelNpcMarkerRig {
  group: THREE.Group;
  pendingGroup: THREE.Group;
  completedGroup: THREE.Group;
  setCompleted: (done: boolean) => void;
}

export interface AnimatedLed {
  material: THREE.MeshStandardMaterial;
  phase: number;
  speed: number;
  baseIntensity: number;
  isAlertLed?: boolean;
  alertColor?: number;
}

export interface RemediableProp {
  group: THREE.Group;
  setRemediated: (done: boolean) => void;
}

function makeBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

function createContactShadow(
  radius: number,
  mat: THREE.MeshBasicMaterial,
): THREE.Mesh {
  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 20), mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  return disc;
}

export function createVoxelCharacter(options: {
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  skinColor: number;
  hasBadge?: boolean;
  hasGlasses?: boolean;
  isTechnician?: boolean;
  shadowMat: THREE.MeshBasicMaterial;
}): VoxelCharacterRig {
  const group = new THREE.Group();
  group.add(createContactShadow(0.58, options.shadowMat));

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: options.shirtColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: options.pantsColor,
    roughness: 0.85,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: options.hairColor,
    roughness: 0.88,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.5,
    metalness: 0.15,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Legs with hip pivots so walking swings naturally
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.62, 0);
  const leftLeg = makeBox(0.22, 0.52, 0.24, pantsMat);
  leftLeg.position.y = -0.26;
  const leftShoe = makeBox(0.24, 0.12, 0.3, shoeMat);
  leftShoe.position.set(0, -0.56, 0.03);
  leftLegPivot.add(leftLeg, leftShoe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.62, 0);
  const rightLeg = makeBox(0.22, 0.52, 0.24, pantsMat);
  rightLeg.position.y = -0.26;
  const rightShoe = makeBox(0.24, 0.12, 0.3, shoeMat);
  rightShoe.position.set(0, -0.56, 0.03);
  rightLegPivot.add(rightLeg, rightShoe);

  bodyRoot.add(leftLegPivot, rightLegPivot);

  // Torso
  const torso = makeBox(0.62, 0.66, 0.34, shirtMat);
  torso.position.y = 0.96;
  bodyRoot.add(torso);

  // Collar / lanyard / badge accent
  const collarMat = new THREE.MeshStandardMaterial({
    color: options.isTechnician ? 0x38bdf8 : 0xf8fafc,
    roughness: 0.4,
    metalness: 0.25,
  });
  const collar = makeBox(0.24, 0.12, 0.36, collarMat);
  collar.position.set(0, 1.24, 0.01);
  bodyRoot.add(collar);

  if (options.hasBadge || options.isTechnician) {
    const badgeMat = new THREE.MeshStandardMaterial({
      color: options.isTechnician ? 0x22c55e : 0xfacc15,
      emissive: options.isTechnician ? 0x16a34a : 0x000000,
      emissiveIntensity: options.isTechnician ? 0.35 : 0,
      roughness: 0.3,
      metalness: 0.3,
    });
    const badge = makeBox(0.14, 0.18, 0.04, badgeMat);
    badge.position.set(0.16, 1.0, 0.18);
    bodyRoot.add(badge);
  }

  // Technician backpack (gives the player character unmistakable silhouette!)
  if (options.isTechnician) {
    const packMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.62,
      metalness: 0.25,
    });
    const pack = makeBox(0.46, 0.5, 0.22, packMat);
    pack.position.set(0, 0.98, -0.26);
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const stripe = makeBox(0.36, 0.08, 0.04, stripeMat);
    stripe.position.set(0, 1.08, -0.37);
    bodyRoot.add(pack, stripe);
  }

  // Arms with shoulder pivots
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.42, 1.22, 0);
  const leftUpper = makeBox(0.19, 0.44, 0.22, shirtMat);
  leftUpper.position.y = -0.2;
  const leftHand = makeBox(0.18, 0.16, 0.18, skinMat);
  leftHand.position.y = -0.48;
  leftArmPivot.add(leftUpper, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.42, 1.22, 0);
  const rightUpper = makeBox(0.19, 0.44, 0.22, shirtMat);
  rightUpper.position.y = -0.2;
  const rightHand = makeBox(0.18, 0.16, 0.18, skinMat);
  rightHand.position.y = -0.48;
  rightArmPivot.add(rightUpper, rightHand);

  bodyRoot.add(leftArmPivot, rightArmPivot);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0);
  const cranium = makeBox(0.56, 0.54, 0.54, skinMat);
  head.add(cranium);

  // Eyes (facing +Z)
  const leftEye = makeBox(0.08, 0.09, 0.04, eyeMat, false, false);
  leftEye.position.set(-0.12, 0.02, 0.27);
  const rightEye = makeBox(0.08, 0.09, 0.04, eyeMat, false, false);
  rightEye.position.set(0.12, 0.02, 0.27);
  head.add(leftEye, rightEye);

  // Hair cap
  const hairTop = makeBox(0.6, 0.18, 0.58, hairMat);
  hairTop.position.set(0, 0.24, -0.01);
  const hairBack = makeBox(0.6, 0.34, 0.16, hairMat);
  hairBack.position.set(0, 0.06, -0.24);
  head.add(hairTop, hairBack);

  if (options.hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.25,
      metalness: 0.75,
    });
    const bar = makeBox(0.42, 0.04, 0.04, frameMat, false, false);
    bar.position.set(0, 0.05, 0.29);
    head.add(bar);
  }

  bodyRoot.add(head);

  return {
    group,
    bodyRoot,
    leftLegPivot,
    rightLegPivot,
    leftArmPivot,
    rightArmPivot,
    head,
    setPalette: (shirtHex: number, hairHex: number) => {
      shirtMat.color.setHex(shirtHex);
      hairMat.color.setHex(hairHex);
    },
  };
}

export function createNpcMarker(): VoxelNpcMarkerRig {
  const group = new THREE.Group();
  group.position.set(0, 2.55, 0);

  // Pending: bright yellow voxel "!"
  const pendingGroup = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xeab308,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.15,
  });
  const bgMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.5,
    metalness: 0.2,
  });
  const plaque = makeBox(0.54, 0.74, 0.12, bgMat, false, false);
  const stem = makeBox(0.16, 0.36, 0.18, yellowMat, false, false);
  stem.position.set(0, 0.1, 0);
  const dot = makeBox(0.16, 0.14, 0.18, yellowMat, false, false);
  dot.position.set(0, -0.22, 0);
  pendingGroup.add(plaque, stem, dot);

  // Completed: green voxel "✓"
  const completedGroup = new THREE.Group();
  const greenMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.55,
    roughness: 0.28,
    metalness: 0.15,
  });
  const checkPlaque = makeBox(0.62, 0.62, 0.12, bgMat, false, false);
  const leftTick = makeBox(0.12, 0.26, 0.18, greenMat, false, false);
  leftTick.position.set(-0.1, -0.05, 0);
  leftTick.rotation.z = 0.68;
  const rightTick = makeBox(0.12, 0.42, 0.18, greenMat, false, false);
  rightTick.position.set(0.09, 0.02, 0);
  rightTick.rotation.z = -0.68;
  completedGroup.add(checkPlaque, leftTick, rightTick);
  completedGroup.visible = false;

  group.add(pendingGroup, completedGroup);

  return {
    group,
    pendingGroup,
    completedGroup,
    setCompleted: (done: boolean) => {
      pendingGroup.visible = !done;
      completedGroup.visible = done;
    },
  };
}

export function createReceptionDesk(mats: ClinicMaterialLibrary): RemediableProp {
  const g = new THREE.Group();
  // Main oak counter
  const base = makeBox(4.4, 1.05, 1.15, mats.woodOak);
  base.position.set(0, 0.525, 0);
  const top = makeBox(4.56, 0.1, 1.32, mats.wallPlaster);
  top.position.set(0, 1.1, 0);
  const frontAccent = makeBox(4.2, 0.14, 0.08, mats.cushionTeal);
  frontAccent.position.set(0, 0.85, 0.58);
  g.add(base, top, frontAccent);

  // Monitor + Stand + Post-it note (key story prop removed upon Marta remediation!)
  const stand = makeBox(0.28, 0.18, 0.22, mats.metalDark);
  stand.position.set(-0.8, 1.24, -0.15);
  const monitor = makeBox(0.86, 0.52, 0.08, mats.metalDark);
  monitor.position.set(-0.8, 1.56, -0.15);
  const screen = makeBox(0.76, 0.42, 0.04, mats.screenGlow, false, false);
  screen.position.set(-0.8, 1.56, -0.19);
  const postIt = makeBox(0.16, 0.16, 0.03, mats.postItYellow, false, false);
  postIt.position.set(-0.46, 1.38, -0.2);

  // Monitor security status strip (red alert -> green verified)
  const statusStripMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
    roughness: 0.3,
  });
  const statusStrip = makeBox(0.68, 0.06, 0.03, statusStripMat, false, false);
  statusStrip.position.set(-0.8, 1.72, -0.205);

  // Green password-manager / lock voxel badge shown after remediation
  const vaultGroup = new THREE.Group();
  const vaultMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.6,
    roughness: 0.28,
    metalness: 0.2,
  });
  const vaultBase = makeBox(0.28, 0.22, 0.2, vaultMat);
  vaultBase.position.set(0.25, 1.26, -0.05);
  const vaultShackle = makeBox(0.14, 0.12, 0.06, mats.metalLight);
  vaultShackle.position.set(0.25, 1.43, -0.05);
  vaultGroup.add(vaultBase, vaultShackle);
  vaultGroup.visible = false;

  const keyboard = makeBox(0.6, 0.04, 0.22, mats.metalDark);
  keyboard.position.set(-0.8, 1.17, -0.42);
  g.add(stand, monitor, screen, postIt, statusStrip, vaultGroup, keyboard);

  // Desk binder & lamp
  const binderMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.7,
  });
  const binder = makeBox(0.32, 0.08, 0.42, binderMat);
  binder.position.set(1.2, 1.19, 0.05);
  const lampBase = makeBox(0.22, 0.06, 0.22, mats.metalLight);
  lampBase.position.set(1.75, 1.18, -0.2);
  const lampNeck = makeBox(0.06, 0.46, 0.06, mats.metalLight);
  lampNeck.position.set(1.75, 1.42, -0.2);
  const lampHead = makeBox(0.28, 0.14, 0.2, mats.cushionTeal);
  lampHead.position.set(1.66, 1.65, -0.2);
  g.add(binder, lampBase, lampNeck, lampHead);

  return {
    group: g,
    setRemediated: (done: boolean) => {
      postIt.visible = !done;
      vaultGroup.visible = done;
      statusStripMat.color.setHex(done ? 0x22c55e : 0xef4444);
      statusStripMat.emissive.setHex(done ? 0x16a34a : 0xef4444);
      binderMat.color.setHex(done ? 0x0d9488 : 0xef4444);
    },
  };
}

export function createWaitingBench(mats: ClinicMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const seat = makeBox(0.95, 0.16, 2.3, mats.cushionNavy);
  seat.position.set(0, 0.48, 0);
  const back = makeBox(0.16, 0.56, 2.3, mats.cushionNavy);
  back.position.set(-0.4, 0.78, 0);
  const leg1 = makeBox(0.85, 0.44, 0.12, mats.metalDark);
  leg1.position.set(0, 0.22, -0.95);
  const leg2 = makeBox(0.85, 0.44, 0.12, mats.metalDark);
  leg2.position.set(0, 0.22, 0.95);
  g.add(seat, back, leg1, leg2);
  return g;
}

export function createVoxelPlant(mats: ClinicMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({
    color: 0xc26d48,
    roughness: 0.85,
  });
  const leafDark = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.75,
  });
  const leafLight = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    roughness: 0.72,
  });
  const pot = makeBox(0.65, 0.56, 0.65, potMat);
  pot.position.y = 0.28;
  const trunk = makeBox(0.16, 0.55, 0.16, mats.woodWalnut);
  trunk.position.y = 0.75;
  const bush1 = makeBox(0.76, 0.48, 0.76, leafDark);
  bush1.position.y = 1.15;
  const bush2 = makeBox(0.54, 0.42, 0.54, leafLight);
  bush2.position.set(0.06, 1.52, -0.04);
  g.add(pot, trunk, bush1, bush2);
  return g;
}

export function createPhysioBed(mats: ClinicMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  // 4 steel legs + crossbar
  const legOffsets: [number, number][] = [
    [-1.25, -0.58],
    [1.25, -0.58],
    [-1.25, 0.58],
    [1.25, 0.58],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = makeBox(0.12, 0.72, 0.12, mats.metalLight);
    leg.position.set(lx, 0.36, lz);
    g.add(leg);
  }
  const frame = makeBox(2.75, 0.1, 1.32, mats.metalLight);
  frame.position.set(0, 0.72, 0);
  // Teal padded mattress
  const mattress = makeBox(2.9, 0.22, 1.44, mats.cushionTeal);
  mattress.position.set(0, 0.88, 0);
  // White paper roll + angled headrest pillow
  const paper = makeBox(0.62, 0.03, 1.38, mats.wallPlaster);
  paper.position.set(-0.95, 1.005, 0);
  const pillow = makeBox(0.55, 0.16, 1.1, mats.wallPlaster);
  pillow.position.set(1.08, 1.04, 0);
  pillow.rotation.z = 0.14;
  g.add(frame, mattress, paper, pillow);
  return g;
}

export function createMedicalCabinet(mats: ClinicMaterialLibrary): RemediableProp {
  const g = new THREE.Group();
  const body = makeBox(1.5, 1.65, 0.8, mats.wallPlaster);
  body.position.y = 0.825;
  const trim = makeBox(1.54, 0.12, 0.84, mats.cushionTeal);
  trim.position.y = 1.68;
  const crossV = makeBox(0.12, 0.42, 0.04, mats.cushionTeal, false, false);
  crossV.position.set(0, 1.15, -0.41);
  const crossH = makeBox(0.42, 0.12, 0.04, mats.cushionTeal, false, false);
  crossH.position.set(0, 1.15, -0.41);

  // Carlos's lab laptop on top of cabinet: amber warning screen -> emerald SHA-256 verified screen
  const lapBase = makeBox(0.62, 0.05, 0.44, mats.metalDark);
  lapBase.position.set(0, 1.77, 0.04);
  const lapLid = makeBox(0.62, 0.4, 0.05, mats.metalDark);
  lapLid.position.set(0, 1.98, 0.24);
  lapLid.rotation.x = 0.15;
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const lapScreen = makeBox(0.52, 0.3, 0.03, screenMat, false, false);
  lapScreen.position.set(0, 1.98, 0.21);
  lapScreen.rotation.x = 0.15;

  const shaSealMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const shaSeal = makeBox(0.24, 0.24, 0.24, shaSealMat, false, false);
  shaSeal.position.set(0.48, 1.88, -0.05);
  shaSeal.visible = false;

  g.add(body, trim, crossV, crossH, lapBase, lapLid, lapScreen, shaSeal);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      screenMat.color.setHex(done ? 0x22c55e : 0xf59e0b);
      screenMat.emissive.setHex(done ? 0x16a34a : 0xd97706);
      shaSeal.visible = done;
    },
  };
}

export function createServerRack(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
  rackIndex: number,
): THREE.Group {
  const g = new THREE.Group();
  const cabinet = makeBox(1.05, 2.35, 1.15, mats.metalDark);
  cabinet.position.y = 1.175;
  const topVent = makeBox(0.95, 0.08, 1.05, mats.wallServer);
  topVent.position.y = 2.39;
  g.add(cabinet, topVent);

  // 5 stacked server blade units with blinking LEDs
  const ledColors = [0x22c55e, 0x38bdf8, 0xf59e0b, 0x22c55e, 0xef4444];
  for (let u = 0; u < 5; u++) {
    const y = 0.42 + u * 0.4;
    const blade = makeBox(0.88, 0.28, 0.08, mats.wallServer);
    blade.position.set(0, y, 0.56);
    g.add(blade);

    const ledColor = ledColors[(u + rackIndex) % ledColors.length];
    const ledMat = new THREE.MeshStandardMaterial({
      color: ledColor,
      emissive: ledColor,
      emissiveIntensity: 1.2,
      roughness: 0.2,
      metalness: 0.1,
    });
    const led1 = makeBox(0.08, 0.07, 0.04, ledMat, false, false);
    led1.position.set(-0.28, y, 0.61);
    const led2 = makeBox(0.08, 0.07, 0.04, ledMat, false, false);
    led2.position.set(-0.15, y, 0.61);
    g.add(led1, led2);

    const isAlertLed = ledColor === 0xef4444 || ledColor === 0xf59e0b;
    animatedLeds.push({
      material: ledMat,
      phase: rackIndex * 1.9 + u * 1.15,
      speed: 2.2 + ((rackIndex + u) % 3) * 1.4,
      baseIntensity: 1.35,
      isAlertLed,
      alertColor: ledColor,
    });
  }

  return g;
}

export function createUpsTower(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
): THREE.Group {
  const g = new THREE.Group();
  const tower = makeBox(0.95, 1.1, 0.95, mats.metalDark);
  tower.position.y = 0.55;
  const panel = makeBox(0.7, 0.24, 0.05, mats.wallServer);
  panel.position.set(0, 0.85, 0.48);
  const statusMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const bar = makeBox(0.45, 0.08, 0.04, statusMat, false, false);
  bar.position.set(0, 0.85, 0.51);
  animatedLeds.push({
    material: statusMat,
    phase: 0.5,
    speed: 1.5,
    baseIntensity: 1.1,
  });
  g.add(tower, panel, bar);
  return g;
}

export function createServerDesk(mats: ClinicMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const top = makeBox(2.1, 0.1, 1.1, mats.wallServer);
  top.position.y = 0.85;
  const legL = makeBox(0.12, 0.82, 0.95, mats.metalDark);
  legL.position.set(-0.92, 0.41, 0);
  const legR = makeBox(0.12, 0.82, 0.95, mats.metalDark);
  legR.position.set(0.92, 0.41, 0);

  // Dual audit monitors
  const mon1 = makeBox(0.74, 0.46, 0.08, mats.metalDark);
  mon1.position.set(-0.42, 1.24, -0.2);
  const scr1 = makeBox(0.66, 0.38, 0.04, mats.screenGlow, false, false);
  scr1.position.set(-0.42, 1.24, -0.15);

  const mon2 = makeBox(0.74, 0.46, 0.08, mats.metalDark);
  mon2.position.set(0.42, 1.24, -0.2);
  const scr2 = makeBox(0.66, 0.38, 0.04, mats.screenGlow, false, false);
  scr2.position.set(0.42, 1.24, -0.15);

  g.add(top, legL, legR, mon1, scr1, mon2, scr2);
  return g;
}

export function createDirectorDesk(mats: ClinicMaterialLibrary): RemediableProp {
  const g = new THREE.Group();
  const top = makeBox(3.6, 0.14, 1.35, mats.woodWalnut);
  top.position.y = 0.92;
  const pedL = makeBox(0.85, 0.85, 1.2, mats.woodWalnut);
  pedL.position.set(-1.28, 0.425, 0);
  const pedR = makeBox(0.85, 0.85, 1.2, mats.woodWalnut);
  pedR.position.set(1.28, 0.425, 0);
  const modesty = makeBox(1.8, 0.72, 0.1, mats.woodOak);
  modesty.position.set(0, 0.48, 0.45);

  // Laptop
  const lapBase = makeBox(0.56, 0.04, 0.4, mats.metalLight);
  lapBase.position.set(-0.3, 1.01, -0.05);
  const lapLid = makeBox(0.56, 0.36, 0.04, mats.metalLight);
  lapLid.position.set(-0.3, 1.18, 0.15);
  lapLid.rotation.x = -0.18;
  const lapScreen = makeBox(0.48, 0.28, 0.03, mats.screenGlow, false, false);
  lapScreen.position.set(-0.3, 1.18, 0.12);
  lapScreen.rotation.x = -0.18;

  // Nameplate + executive folders
  const plate = makeBox(0.64, 0.14, 0.12, mats.metalDark);
  plate.position.set(0.9, 1.06, 0.38);
  const purpleMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.6,
  });
  const folder = makeBox(0.42, 0.08, 0.32, purpleMat);
  folder.position.set(0.85, 1.03, -0.15);

  // Approved SGSI / BIA Security Plan dossier (shown once Directora's mission is completed)
  const approvedPlanGroup = new THREE.Group();
  const planBinderMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const goldSealMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.4,
  });
  const planBinder = makeBox(0.54, 0.12, 0.4, planBinderMat);
  planBinder.position.set(-1.15, 1.05, 0.05);
  const planSeal = makeBox(0.16, 0.04, 0.16, goldSealMat, false, false);
  planSeal.position.set(-1.15, 1.13, 0.05);
  approvedPlanGroup.add(planBinder, planSeal);
  approvedPlanGroup.visible = false;

  g.add(top, pedL, pedR, modesty, lapBase, lapLid, lapScreen, plate, folder, approvedPlanGroup);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      approvedPlanGroup.visible = done;
    },
  };
}

export function createBookshelf(mats: ClinicMaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const frame = makeBox(0.95, 2.25, 3.6, mats.woodWalnut);
  frame.position.y = 1.125;
  g.add(frame);

  const bookColors = [0x38bdf8, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xef4444];
  for (let row = 0; row < 3; row++) {
    const y = 0.55 + row * 0.62;
    for (let b = 0; b < 6; b++) {
      const bMat = new THREE.MeshStandardMaterial({
        color: bookColors[(row + b) % bookColors.length],
        roughness: 0.72,
      });
      const book = makeBox(0.22, 0.38, 0.42, bMat);
      book.position.set(-0.42, y, -1.25 + b * 0.5);
      g.add(book);
    }
  }
  return g;
}

export function createSupportWorkbench(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
): RemediableProp {
  const g = new THREE.Group();
  const top = makeBox(3.4, 0.12, 1.3, mats.wallServer);
  top.position.y = 0.88;
  const legL = makeBox(0.16, 0.84, 1.15, mats.metalDark);
  legL.position.set(-1.52, 0.42, 0);
  const legR = makeBox(0.16, 0.84, 1.15, mats.metalDark);
  legR.position.set(1.52, 0.42, 0);
  const shelf = makeBox(2.9, 0.08, 0.9, mats.metalLight);
  shelf.position.set(0, 0.28, -0.05);
  g.add(top, legL, legR, shelf);

  // Dual IT lab monitors (Left: VirtualBox turtle warning -> emerald; Right: Bash terminal)
  const monL = makeBox(0.95, 0.56, 0.08, mats.metalDark);
  monL.position.set(-0.68, 1.3, -0.25);
  const screenLMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.72,
    roughness: 0.25,
  });
  const scrL = makeBox(0.84, 0.45, 0.04, screenLMat, false, false);
  scrL.position.set(-0.68, 1.3, -0.2);

  const monR = makeBox(0.95, 0.56, 0.08, mats.metalDark);
  monR.position.set(0.45, 1.3, -0.25);
  const scrR = makeBox(0.84, 0.45, 0.04, mats.screenGlow, false, false);
  scrR.position.set(0.45, 1.3, -0.2);

  // Keyboard + test switch
  const kb = makeBox(0.75, 0.04, 0.26, mats.metalDark);
  kb.position.set(-0.1, 0.96, 0.24);
  const switchBox = makeBox(0.68, 0.14, 0.36, mats.metalDark);
  switchBox.position.set(1.22, 1.01, -0.1);

  const switchLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const switchLed = makeBox(0.18, 0.05, 0.04, switchLedMat, false, false);
  switchLed.position.set(1.22, 1.02, 0.09);
  animatedLeds.push({
    material: switchLedMat,
    phase: 1.2,
    speed: 2.6,
    baseIntensity: 1.15,
  });

  // Verified SHA-256 emerald cube badge shown when Javier's lab is completed
  const verifiedBadgeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.7,
    roughness: 0.25,
  });
  const verifiedBadge = makeBox(0.28, 0.28, 0.28, verifiedBadgeMat, false, false);
  verifiedBadge.position.set(-1.35, 1.08, 0.15);
  verifiedBadge.visible = false;

  g.add(monL, scrL, monR, scrR, kb, switchBox, switchLed, verifiedBadge);

  return {
    group: g,
    setRemediated: (done: boolean) => {
      screenLMat.color.setHex(done ? 0x22c55e : 0xf59e0b);
      screenLMat.emissive.setHex(done ? 0x16a34a : 0xd97706);
      switchLedMat.color.setHex(done ? 0x22c55e : 0xf59e0b);
      switchLedMat.emissive.setHex(done ? 0x16a34a : 0xf59e0b);
      verifiedBadge.visible = done;
    },
  };
}

export function createSupportTower(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
): THREE.Group {
  const g = new THREE.Group();
  const chassis = makeBox(0.9, 1.45, 0.9, mats.metalDark);
  chassis.position.y = 0.725;
  const frontBezel = makeBox(0.76, 1.25, 0.06, mats.wallServer);
  frontBezel.position.set(0, 0.72, 0.44);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const led = makeBox(0.32, 0.07, 0.04, ledMat, false, false);
  led.position.set(0, 1.15, 0.48);
  animatedLeds.push({
    material: ledMat,
    phase: 2.4,
    speed: 1.9,
    baseIntensity: 1.1,
  });
  g.add(chassis, frontBezel, led);
  return g;
}

export interface ContinuitySaiBankRig extends RemediableProp {
  setElevatedRack: (relocated: boolean) => void;
}

export function createContinuitySaiBank(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
): ContinuitySaiBankRig {
  const g = new THREE.Group();
  // Heavy-duty industrial SAI / server cabinet tower (zero coplanar top faces!)
  const body = makeBox(1.5, 1.72, 1.15, mats.metalDark);
  body.position.y = 0.86;
  // Upper wood accent band positioned well below body top (1.72) to avoid Z-fighting
  const sideStripe = makeBox(1.54, 0.12, 1.19, mats.woodOak);
  sideStripe.position.y = 1.52;
  // Clean inset beveled top cap sitting strictly above body top (bottom at 1.72, top at 1.78)
  const topCap = makeBox(1.42, 0.06, 1.07, mats.wallServer);
  topCap.position.y = 1.75;
  // Elevated dry plinth visible once relocated away from the window & water heater (R7)
  const dryPlinth = makeBox(1.66, 0.1, 1.3, mats.metalLight);
  dryPlinth.position.y = 0.05;
  dryPlinth.visible = false;

  const screenPanel = makeBox(0.92, 0.34, 0.06, mats.wallServer);
  screenPanel.position.set(0, 1.24, 0.58);

  const batteryMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const batteryBar = makeBox(0.66, 0.12, 0.04, batteryMat, false, false);
  batteryBar.position.set(0, 1.24, 0.62);
  animatedLeds.push({
    material: batteryMat,
    phase: 0.8,
    speed: 2.0,
    baseIntensity: 1.15,
  });

  // 3 battery charge cells
  const cellMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.5,
  });
  for (let i = 0; i < 3; i++) {
    const cell = makeBox(0.34, 0.22, 0.05, cellMat);
    cell.position.set(-0.42 + i * 0.42, 0.72, 0.58);
    g.add(cell);
  }

  g.add(dryPlinth, body, sideStripe, topCap, screenPanel, batteryBar);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      batteryMat.color.setHex(done ? 0x22c55e : 0xf97316);
      batteryMat.emissive.setHex(done ? 0x16a34a : 0xea580c);
    },
    setElevatedRack: (relocated: boolean) => {
      dryPlinth.visible = relocated;
    },
  };
}

export interface BackupSafeRig {
  group: THREE.Group;
  setUsbVaultLocked: (locked: boolean) => void;
  setFireProtection: (enabled: boolean) => void;
}

export function createBackupSafeWithExtinguisher(mats: ClinicMaterialLibrary): BackupSafeRig {
  const g = new THREE.Group();
  // Fireproof offline backup safe (3-2-1 vault)
  const safeBody = makeBox(1.35, 1.4, 1.15, mats.wallServer);
  safeBody.position.set(-0.15, 0.7, 0);
  const safeDoor = makeBox(1.12, 1.14, 0.08, mats.metalDark);
  safeDoor.position.set(-0.15, 0.7, 0.56);
  const dial = makeBox(0.24, 0.24, 0.08, mats.metalLight);
  dial.position.set(0.08, 0.78, 0.62);
  const handle = makeBox(0.08, 0.34, 0.08, mats.metalLight);
  handle.position.set(-0.46, 0.72, 0.62);

  // Vault lock indicator LED (red/amber -> emerald when encrypted USB is locked inside)
  const lockLedMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const lockLed = makeBox(0.22, 0.08, 0.06, lockLedMat, false, false);
  lockLed.position.set(0.08, 1.04, 0.62);

  // Voxel red fire extinguisher standing beside the safe (Correctiva C!)
  const extGroup = new THREE.Group();
  const extRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.25,
  });
  const extTank = makeBox(0.32, 0.76, 0.32, extRed);
  extTank.position.set(0.74, 0.38, 0.1);
  const extNeck = makeBox(0.14, 0.16, 0.14, mats.metalDark);
  extNeck.position.set(0.74, 0.84, 0.1);
  const extNozzle = makeBox(0.24, 0.06, 0.08, mats.metalDark);
  extNozzle.position.set(0.84, 0.88, 0.1);
  const extReadyTagMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const extReadyTag = makeBox(0.18, 0.12, 0.04, extReadyTagMat, false, false);
  extReadyTag.position.set(0.74, 0.56, 0.28);
  extReadyTag.visible = false;
  extGroup.add(extTank, extNeck, extNozzle, extReadyTag);

  g.add(safeBody, safeDoor, dial, handle, lockLed, extGroup);
  return {
    group: g,
    setUsbVaultLocked: (locked: boolean) => {
      lockLedMat.color.setHex(locked ? 0x22c55e : 0xf59e0b);
      lockLedMat.emissive.setHex(locked ? 0x16a34a : 0xd97706);
    },
    setFireProtection: (enabled: boolean) => {
      extReadyTag.visible = enabled;
      extRed.emissive.setHex(enabled ? 0x7f1d1d : 0x000000);
      extRed.emissiveIntensity = enabled ? 0.3 : 0;
    },
  };
}

export interface RouterPatchBenchRig extends RemediableProp {
  setUsbCustodied: (custodied: boolean) => void;
}

export function createRouterPatchBench(mats: ClinicMaterialLibrary): RouterPatchBenchRig {
  const g = new THREE.Group();
  const top = makeBox(2.2, 0.12, 1.1, mats.woodOak);
  top.position.y = 0.86;
  const legL = makeBox(0.14, 0.82, 0.96, mats.metalDark);
  legL.position.set(-0.96, 0.41, 0);
  const legR = makeBox(0.14, 0.82, 0.96, mats.metalDark);
  legR.position.set(0.96, 0.41, 0);

  // Clinic router with two voxel antennas
  const router = makeBox(0.72, 0.16, 0.46, mats.metalDark);
  router.position.set(-0.45, 1.0, 0);
  const ant1 = makeBox(0.05, 0.38, 0.05, mats.metalDark);
  ant1.position.set(-0.72, 1.24, -0.16);
  const ant2 = makeBox(0.05, 0.38, 0.05, mats.metalDark);
  ant2.position.set(-0.18, 1.24, -0.16);

  // Exposed USB drive sitting on bench (disappears when custodied in vault!)
  const drive = makeBox(0.46, 0.12, 0.34, mats.cushionNavy);
  drive.position.set(0.55, 0.98, 0.05);

  // Factory password warning tag (red alert -> green secured)
  const tagMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const tag = makeBox(0.28, 0.22, 0.06, tagMat, false, false);
  tag.position.set(-0.45, 1.18, 0.2);

  g.add(top, legL, legR, router, ant1, ant2, drive, tag);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      tagMat.color.setHex(done ? 0x22c55e : 0xef4444);
      tagMat.emissive.setHex(done ? 0x16a34a : 0xdc2626);
    },
    setUsbCustodied: (custodied: boolean) => {
      drive.visible = !custodied;
    },
  };
}

export interface VoxelStationRig {
  group: THREE.Group;
  bodyRoot: THREE.Group;
}

export function createServerConsoleStation(
  mats: ClinicMaterialLibrary,
  animatedLeds: AnimatedLed[],
  accentHex: number,
  shadowMat: THREE.MeshBasicMaterial,
): VoxelStationRig {
  const group = new THREE.Group();
  group.add(createContactShadow(0.68, shadowMat));

  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  // Pedestal chassis (interactive audit console — no fictional IT staff!)
  const base = makeBox(0.92, 0.14, 0.76, mats.metalDark);
  base.position.y = 0.07;
  const column = makeBox(0.66, 0.92, 0.56, mats.wallServer);
  column.position.y = 0.6;
  const deck = makeBox(0.96, 0.09, 0.72, mats.metalDark);
  deck.position.y = 1.09;

  // Accent status collar around pedestal
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.75,
    roughness: 0.25,
    metalness: 0.2,
  });
  const trimFront = makeBox(0.72, 0.07, 0.05, accentMat, false, false);
  trimFront.position.set(0, 0.88, 0.3);
  animatedLeds.push({
    material: accentMat,
    phase: accentHex % 5,
    speed: 2.0,
    baseIntensity: 0.85,
  });

  // Angled diagnostic monitor + terminal glow screen
  const stand = makeBox(0.18, 0.22, 0.16, mats.metalDark);
  stand.position.set(0, 1.24, -0.06);
  const monitor = makeBox(0.84, 0.56, 0.1, mats.metalDark);
  monitor.position.set(0, 1.54, -0.02);
  monitor.rotation.x = -0.14;

  const screenMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.52,
    roughness: 0.22,
  });
  const screen = makeBox(0.72, 0.42, 0.04, screenMat, false, false);
  screen.position.set(0, 1.54, 0.04);
  screen.rotation.x = -0.14;

  // Mini keyboard on console deck
  const kb = makeBox(0.56, 0.04, 0.22, mats.metalLight);
  kb.position.set(0, 1.15, 0.18);

  bodyRoot.add(base, column, deck, trimFront, stand, monitor, screen, kb);
  return { group, bodyRoot };
}

export function createAlmacenWindowAndTermo(mats: ClinicMaterialLibrary): RemediableProp {
  const g = new THREE.Group();

  // Wall window frame (risk R7: servidores debajo de ventana y junto al termo)
  const winFrame = makeBox(1.5, 1.05, 0.1, mats.wallTrim);
  winFrame.position.set(-0.75, 1.65, 0);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.15,
  });
  const winGlass = makeBox(1.26, 0.82, 0.06, glassMat, false, false);
  winGlass.position.set(-0.75, 1.65, 0.04);

  // Voxel water heater ("termo") mounted beside the window
  const termoBody = makeBox(0.68, 1.12, 0.56, mats.wallPlaster);
  termoBody.position.set(0.65, 1.48, 0.26);
  const termoCap = makeBox(0.72, 0.12, 0.6, mats.metalLight);
  termoCap.position.set(0.65, 2.06, 0.26);
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xc26d48,
    roughness: 0.4,
    metalness: 0.65,
  });
  const pipeL = makeBox(0.08, 0.58, 0.08, copperMat);
  pipeL.position.set(0.5, 0.68, 0.24);
  const pipeR = makeBox(0.08, 0.58, 0.08, copperMat);
  pipeR.position.set(0.8, 0.68, 0.24);

  // Warning puddle & alert beacon shown before R7 remediation
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.15,
  });
  const puddle = makeBox(1.25, 0.03, 0.72, puddleMat, false, false);
  puddle.position.set(0.15, 0.02, 0.68);

  const statusLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const statusLed = makeBox(0.24, 0.14, 0.06, statusLedMat, false, false);
  statusLed.position.set(0.65, 1.25, 0.56);

  g.add(winFrame, winGlass, termoBody, termoCap, pipeL, pipeR, puddle, statusLed);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      puddle.visible = !done;
      statusLedMat.color.setHex(done ? 0x22c55e : 0xef4444);
      statusLedMat.emissive.setHex(done ? 0x16a34a : 0xdc2626);
    },
  };
}

export function createWaitingRoomRj45Jack(mats: ClinicMaterialLibrary): RemediableProp {
  const g = new THREE.Group();
  const plate = makeBox(0.08, 0.36, 0.36, mats.wallPlaster);
  plate.position.set(0, 0.68, 0);
  const port = makeBox(0.06, 0.14, 0.14, mats.metalDark);
  port.position.set(0.04, 0.66, 0);
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.2,
  });
  const led = makeBox(0.05, 0.08, 0.18, ledMat, false, false);
  led.position.set(0.05, 0.82, 0);
  g.add(plate, port, led);
  return {
    group: g,
    setRemediated: (done: boolean) => {
      ledMat.color.setHex(done ? 0x22c55e : 0xef4444);
      ledMat.emissive.setHex(done ? 0x16a34a : 0xdc2626);
    },
  };
}


