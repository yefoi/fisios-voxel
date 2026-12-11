import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CLINIC_SHIFTS,
  NPC_PLACEMENTS,
  ORIGINAL_SAI_POSITION,
  PLAYER_SPAWN,
  RELOCATED_SAI_POSITION,
  ROOMS,
  getNearestNpc,
  getRoomAt,
  getWorldColliders,
  resolveCircleAABBCollision,
  type ClinicShift,
  type NpcId,
  type NpcPlacement,
  type RoomDefinition,
} from '../game/worldLayout';
import { createClinicMaterialLibrary } from './voxelMaterials';
import {
  createAlmacenWindowAndTermo,
  createBackupSafeWithExtinguisher,
  createBookshelf,
  createContinuitySaiBank,
  createDirectorDesk,
  createMedicalCabinet,
  createNpcMarker,
  createPhysioBed,
  createReceptionDesk,
  createRouterPatchBench,
  createServerConsoleStation,
  createServerDesk,
  createServerRack,
  createSupportTower,
  createSupportWorkbench,
  createUpsTower,
  createVoxelCharacter,
  createVoxelPlant,
  createWaitingBench,
  createWaitingRoomRj45Jack,
  type AnimatedLed,
  type VoxelNpcMarkerRig,
} from './voxelBuilders';
import { soundEngine } from '../audio/soundEngine';

export type GamePhase = 'title' | 'playing' | 'dialogue' | 'mission' | 'paused' | 'gameover';

export interface MobileMoveVector {
  dx: number;
  dz: number;
}

export interface WarehousePhysicalVisuals {
  relocatedRack: boolean;
  saiConnected: boolean;
  fireProtection: boolean;
  usbVaultLocked: boolean;
  routerIsolated: boolean;
}

interface ClinicSceneProps {
  phase: GamePhase;
  completedMissions: Record<NpcId, boolean>;
  warehousePhysical?: WarehousePhysicalVisuals;
  clinicShift?: ClinicShift;
  teleportTarget: { x: number; z: number; nonce: number } | null;
  mobileInputRef: React.MutableRefObject<MobileMoveVector>;
  onRoomChange: (room: RoomDefinition) => void;
  onNearNpcChange: (npc: NpcPlacement | null) => void;
  onInteractNpc: (npc: NpcPlacement) => void;
  onPlayerPositionSample: (x: number, z: number) => void;
}

const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _currentLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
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

const DEFAULT_WAREHOUSE_VISUALS: WarehousePhysicalVisuals = {
  relocatedRack: false,
  saiConnected: false,
  fireProtection: false,
  usbVaultLocked: false,
  routerIsolated: false,
};

export function ClinicScene({
  phase,
  completedMissions,
  warehousePhysical = DEFAULT_WAREHOUSE_VISUALS,
  clinicShift = 'morning',
  teleportTarget,
  mobileInputRef,
  onRoomChange,
  onNearNpcChange,
  onInteractNpc,
  onPlayerPositionSample,
}: ClinicSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  // Refs synced from React props so the WebGL scene mounts ONCE and never resets
  const phaseRef = useRef<GamePhase>(phase);
  const completedRef = useRef<Record<NpcId, boolean>>(completedMissions);
  const warehouseRef = useRef<WarehousePhysicalVisuals>(warehousePhysical);
  const shiftRef = useRef<ClinicShift>(clinicShift);
  const callbacksRef = useRef({
    onRoomChange,
    onNearNpcChange,
    onInteractNpc,
    onPlayerPositionSample,
  });
  const npcMarkersRef = useRef<Record<NpcId, VoxelNpcMarkerRig> | null>(null);
  const remediationRef = useRef<
    ((completed: Record<NpcId, boolean>, physical: WarehousePhysicalVisuals, shift: ClinicShift) => void) | null
  >(null);
  const playerPosRef = useRef({ x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z, yaw: PLAYER_SPAWN.yaw });
  const keysRef = useRef<Set<string>>(new Set());

  phaseRef.current = phase;
  completedRef.current = completedMissions;
  warehouseRef.current = warehousePhysical;
  shiftRef.current = clinicShift;
  callbacksRef.current = {
    onRoomChange,
    onNearNpcChange,
    onInteractNpc,
    onPlayerPositionSample,
  };

  // Update 3D NPC floating markers ("!" vs "✓"), live Almacén 3D props, and shift palette/lighting
  useEffect(() => {
    const markers = npcMarkersRef.current;
    if (markers) {
      (Object.keys(markers) as NpcId[]).forEach((id) => {
        markers[id].setCompleted(Boolean(completedMissions[id]));
      });
    }
    remediationRef.current?.(completedMissions, warehousePhysical, clinicShift);
  }, [completedMissions, warehousePhysical, clinicShift]);

  // Support room quick-jump from minimap legend
  useEffect(() => {
    if (!teleportTarget) return;
    const colliders = getWorldColliders(
      warehouseRef.current.relocatedRack || Boolean(completedRef.current.dc_fisios),
    );
    const safe = resolveCircleAABBCollision(
      teleportTarget.x,
      teleportTarget.z,
      PLAYER_SPAWN.radius,
      colliders,
    );
    playerPosRef.current.x = safe.x;
    playerPosRef.current.z = safe.z;
    callbacksRef.current.onPlayerPositionSample(safe.x, safe.z);
    callbacksRef.current.onRoomChange(getRoomAt(safe.x, safe.z));
    callbacksRef.current.onNearNpcChange(getNearestNpc(safe.x, safe.z));
  }, [teleportTarget]);

  // Clear stuck keys whenever leaving 'playing'
  useEffect(() => {
    if (phase !== 'playing') {
      keysRef.current.clear();
    }
  }, [phase]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & warm twilight architectural studio backdrop
    const scene = new THREE.Scene();
    const bgColor = 0x162032;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.Fog(bgColor, 38, 76);

    // Procedural RoomEnvironment for crisp PBR reflections on all devices
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Camera (warm isometric-feeling third-person perspective)
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 130);
    camera.position.set(16, 17, 21);
    _currentLook.set(0, 0.8, 0);
    camera.lookAt(_currentLook);

    // Three-point warm/cool lighting rig (1 shadow caster covering all 6 rooms)
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x8b735b, 0.88);
    hemiLight.position.set(0, 26, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.45);
    keyLight.position.set(16, 26, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 68;
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-18, 14, -14);
    scene.add(rimLight);

    // Materials library
    const mats = createClinicMaterialLibrary(renderer.capabilities.getMaxAnisotropy());
    const animatedLeds: AnimatedLed[] = [];

    // ---------------- BUILD CLINICA FISIOS VOXEL ARCHITECTURE (6 ROOMS · 3x2) ----------------
    // Outer plinth foundation slab (elevated diorama island look)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(37.2, 0.8, 21.2),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }),
    );
    plinth.position.set(0, -0.42, 0);
    plinth.receiveShadow = true;
    scene.add(plinth);

    // 6 Differentiated Room Floors (each 12 x 10 at y = 0)
    const addFloor = (
      cx: number,
      cz: number,
      w: number,
      d: number,
      mat: THREE.MeshStandardMaterial,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mat);
      mesh.position.set(cx, -0.04, cz);
      mesh.receiveShadow = true;
      scene.add(mesh);
    };
    addFloor(-12, 5, 12, 10, mats.floorReception);
    addFloor(0, 5, 12, 10, mats.floorPhysio);
    addFloor(12, 5, 12, 10, mats.floorContinuity);
    addFloor(-12, -5, 12, 10, mats.floorServers);
    addFloor(0, -5, 12, 10, mats.floorSupport);
    addFloor(12, -5, 12, 10, mats.floorDirector);

    // Director's woven area rug (offset y = 0.025 to prevent Z-fighting)
    const directorRug = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.04, 4.2),
      new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.92 }),
    );
    directorRug.position.set(12.1, 0.025, -4.6);
    directorRug.receiveShadow = true;
    scene.add(directorRug);

    // Reception welcome mat
    const welcomeMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.03, 1.4),
      mats.cushionTeal,
    );
    welcomeMat.position.set(-8.6, 0.02, 8.6);
    welcomeMat.receiveShadow = true;
    scene.add(welcomeMat);

    // Walls helper (Back walls full height 2.55, cutaway front walls 0.58 so camera never clips!)
    const addWall = (
      x: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: THREE.MeshStandardMaterial,
    ) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      wall.position.set(x, h / 2, z);
      wall.castShadow = true;
      wall.receiveShadow = true;
      scene.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.09, d + 0.04), mats.wallTrim);
      cap.position.set(x, h + 0.045, z);
      scene.add(cap);
    };

    // North outer wall (full height)
    addWall(-12, -10.05, 12.2, 2.55, 0.4, mats.wallServer);
    addWall(0, -10.05, 12.2, 2.55, 0.4, mats.wallServer);
    addWall(12, -10.05, 12.2, 2.55, 0.4, mats.wallPlaster);
    // West outer wall (full height)
    addWall(-18.05, -5, 0.4, 2.55, 10.2, mats.wallServer);
    addWall(-18.05, 5, 0.4, 2.55, 10.2, mats.wallPlaster);
    // Cutaway East & South low diorama walls (0.58m tall)
    addWall(18.05, 0, 0.4, 0.58, 20.4, mats.wallPlaster);
    addWall(0, 10.05, 36.4, 0.58, 0.4, mats.wallPlaster);

    // Interior vertical divider walls at x = -6 and x = 6 (doors at z in [3.4, 6.6] and [-6.6, -3.4])
    for (const vx of [-6, 6]) {
      addWall(vx, -8.3, 0.36, 2.2, 3.4, vx === -6 ? mats.wallServer : mats.wallPlaster);
      addWall(vx, 0, 0.36, 2.2, 6.8, mats.wallPlaster);
      addWall(vx, 8.3, 0.36, 0.9, 3.4, mats.wallPlaster);
    }

    // Interior horizontal divider wall at z = 0 (doors at x = -12, x = 0, x = 12)
    addWall(-15.8, 0, 4.4, 2.2, 0.36, mats.wallServer);
    addWall(-6, 0, 8.8, 2.2, 0.36, mats.wallPlaster);
    addWall(6, 0, 8.8, 2.2, 0.36, mats.wallPlaster);
    addWall(15.8, 0, 4.4, 2.2, 0.36, mats.wallPlaster);

    // Colored room threshold strips across all 7 doorways
    const addThreshold = (x: number, z: number, w: number, d: number, color: string) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.03, d),
        new THREE.MeshStandardMaterial({ color, roughness: 0.6 }),
      );
      strip.position.set(x, 0.02, z);
      scene.add(strip);
    };
    addThreshold(-6, 5.0, 0.42, 3.1, '#14b8a6');
    addThreshold(6, 5.0, 0.42, 3.1, '#f97316');
    addThreshold(-6, -5.0, 0.42, 3.1, '#10b981');
    addThreshold(6, -5.0, 0.42, 3.1, '#a78bfa');
    addThreshold(-12.0, 0, 3.1, 0.42, '#38bdf8');
    addThreshold(0.0, 0, 3.1, 0.42, '#10b981');
    addThreshold(12.0, 0, 3.1, 0.42, '#f59e0b');

    // ---------------- FURNITURE IN ALL 6 ROOMS ----------------
    // 1. Recepción (X: -18..-6, Z: 0..10)
    const receptionDesk = createReceptionDesk(mats);
    receptionDesk.group.position.set(-13.5, 0, 5.0);
    scene.add(receptionDesk.group);

    const bench = createWaitingBench(mats);
    bench.position.set(-16.8, 0, 7.85);
    scene.add(bench);

    const plant1 = createVoxelPlant(mats);
    plant1.position.set(-16.9, 0, 1.5);
    scene.add(plant1);

    // Exposed RJ45 network jack in waiting room (Ficha A11 / R9)
    const rj45Jack = createWaitingRoomRj45Jack(mats);
    rj45Jack.group.position.set(-17.8, 0, 5.2);
    scene.add(rj45Jack.group);

    // 2. Sala de Fisioterapia (X: -6..6, Z: 0..10)
    const bed1 = createPhysioBed(mats);
    bed1.position.set(3.1, 0, 2.65);
    scene.add(bed1);

    const bed2 = createPhysioBed(mats);
    bed2.position.set(3.1, 0, 7.05);
    scene.add(bed2);

    const cabinet = createMedicalCabinet(mats);
    cabinet.group.position.set(-3.9, 0, 8.7);
    scene.add(cabinet.group);

    // Wall posture chart in Physio
    const chartFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.35, 0.1),
      mats.wallTrim,
    );
    chartFrame.position.set(-2.8, 1.65, 0.22);
    const chartCanvas = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 1.15, 0.06),
      mats.cushionTeal,
    );
    chartCanvas.position.set(-2.8, 1.65, 0.26);
    scene.add(chartFrame, chartCanvas);

    // 3. Almacén y Continuidad — dc-fisios / SAI / Termo (X: 6..18, Z: 0..10)
    const continuitySai = createContinuitySaiBank(mats, animatedLeds);
    continuitySai.group.position.set(ORIGINAL_SAI_POSITION.x, 0, ORIGINAL_SAI_POSITION.z);
    scene.add(continuitySai.group);

    const backupSafe = createBackupSafeWithExtinguisher(mats);
    backupSafe.group.position.set(15.5, 0, 7.6);
    scene.add(backupSafe.group);

    const routerBench = createRouterPatchBench(mats);
    routerBench.group.position.set(9.2, 0, 8.3);
    scene.add(routerBench.group);

    // Window + water heater ("termo") in Almacén next to servers (R7)
    const windowAndTermo = createAlmacenWindowAndTermo(mats);
    windowAndTermo.group.position.set(15.2, 0, 0.25);
    scene.add(windowAndTermo.group);

    // Wall smoke detector in Almacén
    const smokeBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.14),
      mats.wallPlaster,
    );
    smokeBase.position.set(9.2, 1.85, 0.24);
    const smokeLedMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const smokeLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.06), smokeLedMat);
    smokeLed.position.set(9.2, 1.85, 0.32);
    animatedLeds.push({
      material: smokeLedMat,
      phase: 3.1,
      speed: 2.4,
      baseIntensity: 1.2,
    });
    scene.add(smokeBase, smokeLed);

    // 4. Cuarto de Servidores — Elena (X: -18..-6, Z: -10..0)
    for (let i = 0; i < 3; i++) {
      const rack = createServerRack(mats, animatedLeds, i);
      rack.position.set(-16.5 + i * 1.25, 0, -8.4);
      scene.add(rack);
    }
    const ups = createUpsTower(mats, animatedLeds);
    ups.position.set(-16.5, 0, -5.7);
    scene.add(ups);

    const serverDesk = createServerDesk(mats);
    serverDesk.position.set(-8.2, 0, -8.0);
    scene.add(serverDesk);

    // Server room status glow light (shifts to clean emerald when Elena's bastionado completes)
    const serverGlow = new THREE.PointLight(0x38bdf8, 1.8, 11, 2);
    serverGlow.position.set(-14.5, 2.4, -7.2);
    scene.add(serverGlow);

    // 5. Laboratorio de Soporte IT — Javier (X: -6..6, Z: -10..0)
    const supportWorkbench = createSupportWorkbench(mats, animatedLeds);
    supportWorkbench.group.position.set(0.0, 0, -7.8);
    scene.add(supportWorkbench.group);

    const supportTower = createSupportTower(mats, animatedLeds);
    supportTower.position.set(-4.4, 0, -8.2);
    scene.add(supportTower);

    const supportShelf = createBookshelf(mats);
    supportShelf.scale.set(1, 0.92, 0.65);
    supportShelf.position.set(4.5, 0, -7.8);
    scene.add(supportShelf);

    // 6. Despacho de Dirección — Directora (X: 6..18, Z: -10..0)
    const dirDesk = createDirectorDesk(mats);
    dirDesk.group.position.set(12.2, 0, -6.35);
    scene.add(dirDesk.group);

    const bookshelf = createBookshelf(mats);
    bookshelf.position.set(16.65, 0, -7.2);
    scene.add(bookshelf);

    const dirSofa = createWaitingBench(mats);
    dirSofa.position.set(7.75, 0, -8.0);
    scene.add(dirSofa);

    const plant2 = createVoxelPlant(mats);
    plant2.position.set(7.2, 0, -1.2);
    scene.add(plant2);

    // Framed ISO/RGPD wall plaque in Director's Office (illuminates with emerald/gold seal once audited)
    const certFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.1, 0.08),
      mats.woodWalnut,
    );
    certFrame.position.set(12.2, 1.75, -9.8);
    const certPaperMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.7,
    });
    const certPaper = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.85, 0.05),
      certPaperMat,
    );
    certPaper.position.set(12.2, 1.75, -9.76);
    const certSealMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x16a34a,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const certSeal = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.06), certSealMat);
    certSeal.position.set(12.72, 1.56, -9.71);
    certSeal.visible = false;
    scene.add(certFrame, certPaper, certSeal);

    let receptionPaletteSetter: ((shirtHex: number, hairHex: number) => void) | null = null;

    const applyRemediationVisuals = (
      completed: Record<NpcId, boolean>,
      physical: WarehousePhysicalVisuals,
      shift: ClinicShift,
    ) => {
      const dcDone = Boolean(completed.dc_fisios);
      const rackRelocated = physical.relocatedRack || dcDone;
      const saiReady = physical.saiConnected || dcDone;
      const fireReady = physical.fireProtection || dcDone;
      const usbLocked = physical.usbVaultLocked || dcDone;
      const routerDone = physical.routerIsolated || dcDone;

      receptionDesk.setRemediated(Boolean(completed.lucia));
      rj45Jack.setRemediated(Boolean(completed.lucia) || routerDone);
      cabinet.setRemediated(Boolean(completed.jorge));
      supportWorkbench.setRemediated(Boolean(completed.elena));

      continuitySai.setRemediated(saiReady);
      continuitySai.setElevatedRack(rackRelocated);
      const targetPos = rackRelocated ? RELOCATED_SAI_POSITION : ORIGINAL_SAI_POSITION;
      continuitySai.group.position.set(targetPos.x, 0, targetPos.z);

      routerBench.setRemediated(routerDone);
      routerBench.setUsbCustodied(usbLocked);
      backupSafe.setUsbVaultLocked(usbLocked);
      backupSafe.setFireProtection(fireReady);

      smokeLedMat.color.setHex(fireReady ? 0x22c55e : 0xef4444);
      smokeLedMat.emissive.setHex(fireReady ? 0x16a34a : 0xef4444);
      windowAndTermo.setRemediated(rackRelocated);
      dirDesk.setRemediated(Boolean(completed.marta));

      const srvDone = Boolean(completed.srv_fisios);
      for (const led of animatedLeds) {
        if (led.isAlertLed) {
          const targetHex = srvDone ? 0x22c55e : (led.alertColor ?? 0xef4444);
          led.material.color.setHex(targetHex);
          led.material.emissive.setHex(targetHex);
        }
      }
      serverGlow.color.setHex(srvDone ? 0x10b981 : 0x38bdf8);

      const martaDone = Boolean(completed.marta);
      certSeal.visible = martaDone;
      certPaperMat.emissive.setHex(martaDone ? 0x064e3b : 0x000000);
      certPaperMat.emissiveIntensity = martaDone ? 0.35 : 0;

      // Apply Clinic Shift (Turno Mañana: Lucía vs Turno Tarde: Pablo + lighting atmosphere)
      const shiftCfg = CLINIC_SHIFTS[shift];
      receptionPaletteSetter?.(shiftCfg.shirtHex, shiftCfg.hairHex);
      if (shift === 'afternoon') {
        keyLight.color.setHex(0xffd2a6);
        keyLight.intensity = 1.32;
        hemiLight.color.setHex(0xfde68a);
        scene.background = new THREE.Color(0x1b1f33);
        scene.fog = new THREE.Fog(0x1b1f33, 38, 76);
      } else {
        keyLight.color.setHex(0xfff1d6);
        keyLight.intensity = 1.45;
        hemiLight.color.setHex(0xe0f2fe);
        scene.background = new THREE.Color(0x162032);
        scene.fog = new THREE.Fog(0x162032, 38, 76);
      }
    };
    remediationRef.current = applyRemediationVisuals;

    // ---------------- PLAYER VOXEL TECHNICIAN ----------------
    const playerRig = createVoxelCharacter({
      shirtColor: 0x0f172a,
      pantsColor: 0x1e3a5f,
      hairColor: 0x3b2618,
      skinColor: 0xf4c4a0,
      hasGlasses: true,
      isTechnician: true,
      shadowMat: mats.contactShadow,
    });
    playerRig.group.position.set(PLAYER_SPAWN.x, 0, PLAYER_SPAWN.z);
    playerRig.group.rotation.y = PLAYER_SPAWN.yaw;
    scene.add(playerRig.group);

    // ---------------- 4 CLINIC STAFF NPCs + 2 INTERACTIVE ALMACÉN STATIONS ----------------
    const npcRigs: {
      placement: NpcPlacement;
      rig: { group: THREE.Group; bodyRoot: THREE.Group };
      marker: VoxelNpcMarkerRig;
    }[] = [];
    const markerMap = {} as Record<NpcId, VoxelNpcMarkerRig>;

    for (const npc of NPC_PLACEMENTS) {
      const rig =
        npc.kind === 'station'
          ? createServerConsoleStation(mats, animatedLeds, npc.shirtColor, mats.contactShadow)
          : createVoxelCharacter({
              shirtColor: npc.shirtColor,
              pantsColor: npc.pantsColor,
              hairColor: npc.hairColor,
              skinColor: npc.skinColor,
              hasBadge: true,
              hasGlasses: npc.id === 'elena' || npc.id === 'marta',
              shadowMat: mats.contactShadow,
            });
      if (npc.id === 'lucia' && 'setPalette' in rig && typeof rig.setPalette === 'function') {
        receptionPaletteSetter = rig.setPalette as (shirtHex: number, hairHex: number) => void;
      }
      rig.group.position.set(npc.x, 0, npc.z);
      rig.group.rotation.y = npc.facingYaw;

      const marker = createNpcMarker();
      marker.setCompleted(Boolean(completedRef.current[npc.id]));
      rig.group.add(marker.group);

      scene.add(rig.group);
      npcRigs.push({ placement: npc, rig, marker });
      markerMap[npc.id] = marker;
    }
    npcMarkersRef.current = markerMap;
    applyRemediationVisuals(completedRef.current, warehouseRef.current, shiftRef.current);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // ---------------- INPUT LISTENERS (window) ----------------
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'playing') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
        keysRef.current.add(code);
      } else if (code === 'KeyE' && !e.repeat) {
        const near = getNearestNpc(playerPosRef.current.x, playerPosRef.current.z);
        if (near) {
          e.preventDefault();
          keysRef.current.clear();
          callbacksRef.current.onInteractNpc(near);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onWindowBlur = () => {
      keysRef.current.clear();
    };

    const onVisibilityChange = () => {
      if (document.hidden) keysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // ---------------- ANIMATION LOOP (Software-WebGL safe) ----------------
    const startTimeMs = performance.now();
    let prevTimeMs = startTimeMs;
    let frameId = 0;
    let disposed = false;
    let walkPhase = 0;
    let stepCooldown = 0;
    let lastRoomId = getRoomAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z).id;
    let lastNpcId: NpcId | null = getNearestNpc(PLAYER_SPAWN.x, PLAYER_SPAWN.z)?.id ?? null;
    let sampleTimer = 0;

    callbacksRef.current.onRoomChange(ROOMS[0]);
    callbacksRef.current.onNearNpcChange(getNearestNpc(PLAYER_SPAWN.x, PLAYER_SPAWN.z));

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function tick() {
      if (disposed) return;

      const nowMs = performance.now();
      const dt = Math.min((nowMs - prevTimeMs) / 1000, 0.05);
      prevTimeMs = nowMs;
      const elapsed = (nowMs - startTimeMs) / 1000;
      const activePhase = phaseRef.current;

      // 1. Animate blinking server rack LEDs
      for (let i = 0; i < animatedLeds.length; i++) {
        const led = animatedLeds[i];
        const wave = Math.sin(elapsed * led.speed + led.phase);
        led.material.emissiveIntensity = wave > -0.15 ? led.baseIntensity : 0.15;
      }

      // 2. Animate floating NPC markers ("!" / "✓") & subtle NPC idle breathing
      for (let i = 0; i < npcRigs.length; i++) {
        const item = npcRigs[i];
        item.marker.group.position.y = 2.55 + Math.sin(elapsed * 3.1 + i * 1.4) * 0.14;
        item.marker.group.rotation.y = Math.sin(elapsed * 1.4 + i) * 0.35;
        item.rig.bodyRoot.position.y = Math.sin(elapsed * 2.1 + i * 0.9) * 0.02;
      }

      // 3. Player movement when in 'playing' phase
      let isMoving = false;
      if (activePhase === 'playing') {
        let moveX = mobileInputRef.current.dx;
        let moveZ = mobileInputRef.current.dz;
        const keys = keysRef.current;

        if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;

        const mag = Math.hypot(moveX, moveZ);
        if (mag > 0.01) {
          isMoving = true;
          const speed = 5.6;
          const nx = moveX / mag;
          const nz = moveZ / mag;

          const nextX = playerPosRef.current.x + nx * speed * dt;
          const nextZ = playerPosRef.current.z + nz * speed * dt;
          const activeColliders = getWorldColliders(
            warehouseRef.current.relocatedRack || Boolean(completedRef.current.dc_fisios),
          );
          const resolved = resolveCircleAABBCollision(
            nextX,
            nextZ,
            PLAYER_SPAWN.radius,
            activeColliders,
          );

          const distMoved = Math.hypot(
            resolved.x - playerPosRef.current.x,
            resolved.z - playerPosRef.current.z,
          );
          playerPosRef.current.x = resolved.x;
          playerPosRef.current.z = resolved.z;

          // Smooth voxel turn toward movement direction
          const targetYaw = Math.atan2(nx, nz);
          let deltaYaw = targetYaw - playerPosRef.current.yaw;
          while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
          while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
          playerPosRef.current.yaw += deltaYaw * (1 - Math.exp(-14 * dt));

          // Distance-synced voxel walking cycle (zero skating!)
          walkPhase += distMoved * 4.4;
          stepCooldown -= dt;
          if (stepCooldown <= 0 && distMoved > 0.01) {
            soundEngine.play('step');
            stepCooldown = 0.28;
          }
        }
      }

      // Apply player transform & voxel walk animation
      playerRig.group.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
      playerRig.group.rotation.y = playerPosRef.current.yaw;

      const damp = 1 - Math.exp(-12 * dt);
      if (isMoving) {
        const swing = Math.sin(walkPhase) * 0.65;
        playerRig.leftLegPivot.rotation.x = swing;
        playerRig.rightLegPivot.rotation.x = -swing;
        playerRig.leftArmPivot.rotation.x = -swing * 0.75;
        playerRig.rightArmPivot.rotation.x = swing * 0.75;
        playerRig.bodyRoot.position.y = Math.abs(Math.sin(walkPhase)) * 0.1;
      } else {
        playerRig.leftLegPivot.rotation.x *= 1 - damp;
        playerRig.rightLegPivot.rotation.x *= 1 - damp;
        playerRig.leftArmPivot.rotation.x *= 1 - damp;
        playerRig.rightArmPivot.rotation.x *= 1 - damp;
        playerRig.bodyRoot.position.y *= 1 - damp;
      }

      // 4. Camera framing: Live World Tour on 'title', smooth isometric follow during gameplay
      const camDamp = 1 - Math.exp(-5.5 * dt);
      if (activePhase === 'title') {
        const angle = elapsed * 0.16 + 0.52;
        _camGoal.set(Math.sin(angle) * 23.5, 17.5, Math.cos(angle) * 20.5);
        _lookGoal.set(0, 0.8, -0.4);
      } else {
        _camGoal.set(
          playerPosRef.current.x + 8.5,
          12.8,
          playerPosRef.current.z + 11.2,
        );
        _lookGoal.set(playerPosRef.current.x, 0.85, playerPosRef.current.z);
      }

      camera.position.lerp(_camGoal, camDamp);
      _currentLook.lerp(_lookGoal, camDamp);
      camera.lookAt(_currentLook);

      // 5. Discrete React HUD callbacks (throttled / event-driven — never 60Hz setState!)
      const currentRoom = getRoomAt(playerPosRef.current.x, playerPosRef.current.z);
      if (currentRoom.id !== lastRoomId) {
        lastRoomId = currentRoom.id;
        callbacksRef.current.onRoomChange(currentRoom);
      }

      const nearNpc = getNearestNpc(playerPosRef.current.x, playerPosRef.current.z);
      const nextNpcId = nearNpc?.id ?? null;
      if (nextNpcId !== lastNpcId) {
        lastNpcId = nextNpcId;
        callbacksRef.current.onNearNpcChange(nearNpc);
      }

      sampleTimer += dt;
      if (sampleTimer >= 0.14) {
        sampleTimer = 0;
        callbacksRef.current.onPlayerPositionSample(
          playerPosRef.current.x,
          playerPosRef.current.z,
        );
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
        }
      });
      envRT.dispose();
      mats.dispose();
      renderer.dispose();
    };
  }, [mobileInputRef]);

  if (webglError) {
    return (
      <div className="fixed inset-0 bg-[#131d2e] flex items-center justify-center p-6">
        <div className="max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 text-center space-y-3">
          <h2 className="text-xl font-bold text-white">Vista 3D no disponible</h2>
          <p className="text-sm text-slate-300">
            Tu navegador no ha podido inicializar WebGL. Puedes usar el minimapa superior para acceder directamente a las 6 salas y misiones de Clínica Fisios.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="clinic-voxel-canvas"
      className="fixed inset-0 w-full h-full overflow-hidden"
    />
  );
}
