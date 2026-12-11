export type RoomId =
  | 'recepcion'
  | 'fisioterapia'
  | 'almacen_dc'
  | 'almacen_srv'
  | 'administracion'
  | 'direccion';

export type NpcId = 'lucia' | 'jorge' | 'elena' | 'srv_fisios' | 'dc_fisios' | 'marta';

export type ClinicShift = 'morning' | 'afternoon';

export const CLINIC_SHIFTS: Record<
  ClinicShift,
  {
    id: ClinicShift;
    label: string;
    hours: string;
    receptionistName: string;
    shirtHex: number;
    hairHex: number;
    greetingTag: string;
  }
> = {
  morning: {
    id: 'morning',
    label: 'Turno Mañana',
    hours: '09:00 – 15:00 h',
    receptionistName: 'Lucía',
    shirtHex: 0xf59e0b,
    hairHex: 0x5b341c,
    greetingTag: 'Recepción mañana (Lucía)',
  },
  afternoon: {
    id: 'afternoon',
    label: 'Turno Tarde',
    hours: '15:00 – 21:00 h',
    receptionistName: 'Pablo',
    shirtHex: 0x2563eb,
    hairHex: 0x1f2937,
    greetingTag: 'Recepción tarde (Pablo)',
  },
};

export interface ClinicStaffMember {
  name: string;
  role: string;
  area: string;
  note: string;
}

export const CLINIC_PROFILE = {
  name: 'Clínica Fisios',
  city: 'Madrid',
  schedule: 'Lunes a viernes, 9:00 a 21:00 h',
  budgetEuros: 2000,
  staffCount: 11,
  inventory: [
    '8 PC de puesto (recepción, consultas y administración)',
    'Portátil de Marta (directora y fisioterapeuta)',
    'Impresora multifunción en red',
    'Router con credenciales de fábrica y una sola Wi-Fi para personal y pacientes',
    'Toma de red RJ45 activa en la sala de espera',
    'srv-fisios (Linux Debian): agenda, historias clínicas, facturación y escaneos',
    'dc-fisios (Windows): dominio de usuarios y carpeta compartida «Todo» (nóminas incluidas)',
  ],
  externalProviders: [
    'Gestoría externa (nóminas y fiscalidad)',
    'Empresa de soporte del programa de gestión clínica',
    'Proveedores externos de web y correo electrónico',
    'Técnico autónomo de ciberseguridad (TÚ, el consultor jugador)',
  ],
  directorMandates: [
    'La agenda no puede parar más de media mañana (RTO = 2 h).',
    'No perder más de un día de historias clínicas (RPO = 1 día; la copia del viernes no cumple).',
    'Elena debe poder teletrabajar desde casa los viernes de forma segura (VPN cifrada).',
    'Proteger los datos de salud (RGPD: actualmente sin RAT ni análisis de riesgos).',
    'Presupuesto máximo disponible para mejoras: 2.000 €.',
  ],
} as const;

export const CLINIC_STAFF_ROSTER: ClinicStaffMember[] = [
  { name: 'Marta', role: 'Dueña, directora y fisioterapeuta', area: 'Despacho de Dirección', note: 'Usa portátil propio; fija prioridades y presupuesto (2.000 €).' },
  { name: 'Lucía', role: 'Recepción (turno de mañana)', area: 'Recepción y Sala de Espera', note: 'Gestiona citas y acogida; compartía cuenta con pósit.' },
  { name: 'Pablo', role: 'Recepción (turno de tarde)', area: 'Recepción y Sala de Espera', note: 'Releva a Lucía hasta las 21:00 h; necesita cuenta propia.' },
  { name: 'Elena', role: 'Administración', area: 'Administración', note: 'Lleva facturación/nóminas y teletrabaja los viernes desde casa.' },
  { name: 'Jorge', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Atiende pacientes y consulta historias clínicas en cabina.' },
  { name: 'Sara', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
  { name: 'Andrés', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
  { name: 'Nuria', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
  { name: 'Iván', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
  { name: 'Raquel', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
  { name: 'Tomás', role: 'Fisioterapeuta', area: 'Consultas de Fisioterapia', note: 'Equipo clínico (7 fisioterapeutas en plantilla).' },
];

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomDefinition {
  id: RoomId;
  name: string;
  shortName: string;
  npcId: NpcId;
  npcName: string;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  floorColor: string;
  accentColor: string;
  teleportPoint: { x: number; z: number };
}

export interface NpcPlacement {
  id: NpcId;
  kind: 'npc' | 'station';
  name: string;
  role: string;
  roomId: RoomId;
  x: number;
  z: number;
  facingYaw: number;
  interactRadius: number;
  shirtColor: number;
  pantsColor: number;
  hairColor: number;
  skinColor: number;
  accentColor: string;
}

export const WORLD_BOUNDS = {
  minX: -18,
  maxX: 18,
  minZ: -10,
  maxZ: 10,
};

export const PLAYER_SPAWN = {
  x: -8.6,
  z: 6.4,
  yaw: Math.PI, // Facing inward toward Reception & North doorway
  radius: 0.45,
};

export const ROOMS: RoomDefinition[] = [
  {
    id: 'recepcion',
    name: 'Recepción y Sala de Espera',
    shortName: 'Recepción',
    npcId: 'lucia',
    npcName: 'Lucía',
    bounds: { minX: -18, maxX: -6, minZ: 0, maxZ: 10 },
    floorColor: '#e8d5b7',
    accentColor: '#f59e0b',
    teleportPoint: { x: -12.8, z: 6.4 },
  },
  {
    id: 'fisioterapia',
    name: 'Consultas de Fisioterapia',
    shortName: 'Consultas',
    npcId: 'jorge',
    npcName: 'Jorge',
    bounds: { minX: -6, maxX: 6, minZ: 0, maxZ: 10 },
    floorColor: '#cce8e2',
    accentColor: '#14b8a6',
    teleportPoint: { x: -1.2, z: 5.4 },
  },
  {
    id: 'almacen_dc',
    name: 'Almacén · dc-fisios y SAI',
    shortName: 'dc-fisios / SAI',
    npcId: 'dc_fisios',
    npcName: 'dc-fisios',
    bounds: { minX: 6, maxX: 18, minZ: 0, maxZ: 10 },
    floorColor: '#d9c9b8',
    accentColor: '#f97316',
    teleportPoint: { x: 11.0, z: 5.8 },
  },
  {
    id: 'almacen_srv',
    name: 'Almacén · srv-fisios (Linux)',
    shortName: 'srv-fisios',
    npcId: 'srv_fisios',
    npcName: 'srv-fisios',
    bounds: { minX: -18, maxX: -6, minZ: -10, maxZ: 0 },
    floorColor: '#263244',
    accentColor: '#38bdf8',
    teleportPoint: { x: -10.8, z: -3.0 },
  },
  {
    id: 'administracion',
    name: 'Administración y Lab Autónomo',
    shortName: 'Administración',
    npcId: 'elena',
    npcName: 'Elena',
    bounds: { minX: -6, maxX: 6, minZ: -10, maxZ: 0 },
    floorColor: '#324155',
    accentColor: '#10b981',
    teleportPoint: { x: 0.0, z: -2.8 },
  },
  {
    id: 'direccion',
    name: 'Despacho de Dirección',
    shortName: 'Dirección',
    npcId: 'marta',
    npcName: 'Marta',
    bounds: { minX: 6, maxX: 18, minZ: -10, maxZ: 0 },
    floorColor: '#c9a67d',
    accentColor: '#a78bfa',
    teleportPoint: { x: 11.6, z: -3.2 },
  },
];

export const NPC_PLACEMENTS: NpcPlacement[] = [
  {
    id: 'lucia',
    kind: 'npc',
    name: 'Lucía',
    role: 'Recepción (mañana; tarde: Pablo) · R1, R3, R5 y R9',
    roomId: 'recepcion',
    x: -13.2,
    z: 3.6,
    facingYaw: 0.35,
    interactRadius: 3.6,
    shirtColor: 0xf59e0b,
    pantsColor: 0x334155,
    hairColor: 0x5b341c,
    skinColor: 0xf6c9a5,
    accentColor: '#f59e0b',
  },
  {
    id: 'jorge',
    kind: 'npc',
    name: 'Jorge',
    role: 'Fisioterapeuta (equipo de 7 fisios) · R2 Phishing y R8 USB',
    roomId: 'fisioterapia',
    x: -0.6,
    z: 3.4,
    facingYaw: -0.35,
    interactRadius: 3.1,
    shirtColor: 0x0d9488,
    pantsColor: 0x1e293b,
    hairColor: 0x2c221e,
    skinColor: 0xeab690,
    accentColor: '#14b8a6',
  },
  {
    id: 'dc_fisios',
    kind: 'station',
    name: 'Estación dc-fisios',
    role: 'Servidor Windows, SAI, Termo y Copias · R4, R6, R7, R8 y R9',
    roomId: 'almacen_dc',
    x: 11.8,
    z: 3.8,
    facingYaw: -0.4,
    interactRadius: 3.2,
    shirtColor: 0xea580c,
    pantsColor: 0x334155,
    hairColor: 0x6b2e19,
    skinColor: 0xf4c5a3,
    accentColor: '#f97316',
  },
  {
    id: 'srv_fisios',
    kind: 'station',
    name: 'Estación srv-fisios',
    role: 'Servidor Linux (agenda, historias, facturación) · Puertos, Logs y Bastionado',
    roomId: 'almacen_srv',
    x: -11.6,
    z: -4.6,
    facingYaw: 0.3,
    interactRadius: 3.2,
    shirtColor: 0x0284c7,
    pantsColor: 0x0f172a,
    hairColor: 0x1e1b24,
    skinColor: 0xf5c7a9,
    accentColor: '#38bdf8',
  },
  {
    id: 'elena',
    kind: 'npc',
    name: 'Elena',
    role: 'Administración (teletrabaja los viernes) · R10 Registros y Lab Autónomo N1',
    roomId: 'administracion',
    x: 0.2,
    z: -5.0,
    facingYaw: 0.15,
    interactRadius: 3.1,
    shirtColor: 0x059669,
    pantsColor: 0x1e293b,
    hairColor: 0x1f2937,
    skinColor: 0xf2c29d,
    accentColor: '#10b981',
  },
  {
    id: 'marta',
    kind: 'npc',
    name: 'Marta',
    role: 'Dueña, Directora y Fisio · BIA, Tabla R1–R10, 2.000 € y Examen Final',
    roomId: 'direccion',
    x: 12.2,
    z: -5.0,
    facingYaw: -0.35,
    interactRadius: 3.1,
    shirtColor: 0x6d28d9,
    pantsColor: 0x1e1b4b,
    hairColor: 0x451a03,
    skinColor: 0xf3c3a0,
    accentColor: '#a78bfa',
  },
];

// Wall thickness = 0.4. Interior doorways are 3.2 units wide!
// Vertical dividers at x = -6 and x = 6: doors at z in [-6.6, -3.4] and z in [3.4, 6.6]
// Horizontal divider at z = 0: doors at x in [-13.6, -10.4], [-1.6, 1.6], [10.4, 13.6]
export const WORLD_COLLIDERS: AABBCollider[] = [
  // Outer perimeter walls (36 x 20)
  { id: 'wall-north', minX: -18.2, maxX: 18.2, minZ: -10.3, maxZ: -9.8 },
  { id: 'wall-south', minX: -18.2, maxX: 18.2, minZ: 9.8, maxZ: 10.3 },
  { id: 'wall-west', minX: -18.3, maxX: -17.8, minZ: -10.2, maxZ: 10.2 },
  { id: 'wall-east', minX: 17.8, maxX: 18.3, minZ: -10.2, maxZ: 10.2 },

  // Interior vertical divider 1 (x = -6) with two 3.2-unit doorways
  { id: 'div-v1-north', minX: -6.25, maxX: -5.75, minZ: -10.0, maxZ: -6.6 },
  { id: 'div-v1-mid', minX: -6.25, maxX: -5.75, minZ: -3.4, maxZ: 3.4 },
  { id: 'div-v1-south', minX: -6.25, maxX: -5.75, minZ: 6.6, maxZ: 10.0 },

  // Interior vertical divider 2 (x = 6) with two 3.2-unit doorways
  { id: 'div-v2-north', minX: 5.75, maxX: 6.25, minZ: -10.0, maxZ: -6.6 },
  { id: 'div-v2-mid', minX: 5.75, maxX: 6.25, minZ: -3.4, maxZ: 3.4 },
  { id: 'div-v2-south', minX: 5.75, maxX: 6.25, minZ: 6.6, maxZ: 10.0 },

  // Interior horizontal divider (z = 0) with three 3.2-unit doorways
  { id: 'div-h-west', minX: -18.0, maxX: -13.6, minZ: -0.25, maxZ: 0.25 },
  { id: 'div-h-mid-west', minX: -10.4, maxX: -1.6, minZ: -0.25, maxZ: 0.25 },
  { id: 'div-h-mid-east', minX: 1.6, maxX: 10.4, minZ: -0.25, maxZ: 0.25 },
  { id: 'div-h-east', minX: 13.6, maxX: 18.0, minZ: -0.25, maxZ: 0.25 },

  // 1. Reception & Waiting Room furniture (X: -18..-6, Z: 0..10)
  { id: 'desk-reception', minX: -15.8, maxX: -11.2, minZ: 4.3, maxZ: 5.7 },
  { id: 'bench-waiting', minX: -17.4, maxX: -16.1, minZ: 6.6, maxZ: 9.1 },
  { id: 'plant-reception', minX: -17.4, maxX: -16.4, minZ: 1.0, maxZ: 2.0 },

  // 2. Physio room furniture (X: -6..6, Z: 0..10)
  { id: 'bed-physio-1', minX: 1.5, maxX: 4.7, minZ: 1.8, maxZ: 3.5 },
  { id: 'bed-physio-2', minX: 1.5, maxX: 4.7, minZ: 6.2, maxZ: 7.9 },
  { id: 'cabinet-physio', minX: -4.8, maxX: -3.0, minZ: 8.0, maxZ: 9.4 },

  // 3. Almacén dc-fisios / SAI / Termo furniture (X: 6..18, Z: 0..10)
  { id: 'cont-sai-bank', minX: 14.5, maxX: 16.5, minZ: 1.3, maxZ: 3.1 },
  { id: 'cont-backup-safe', minX: 14.6, maxX: 16.6, minZ: 6.7, maxZ: 8.5 },
  { id: 'cont-router-bench', minX: 7.8, maxX: 10.6, minZ: 7.6, maxZ: 9.0 },

  // 4. Almacén srv-fisios Linux furniture (X: -18..-6, Z: -10..0)
  { id: 'server-racks-row', minX: -17.2, maxX: -13.4, minZ: -9.3, maxZ: -7.5 },
  { id: 'server-sai', minX: -17.2, maxX: -15.8, minZ: -6.4, maxZ: -5.0 },
  { id: 'server-desk', minX: -9.4, maxX: -7.0, minZ: -8.8, maxZ: -7.2 },

  // 5. Administration & Freelance Consultant Bench (X: -6..6, Z: -10..0)
  { id: 'support-workbench', minX: -1.8, maxX: 1.8, minZ: -8.6, maxZ: -7.0 },
  { id: 'support-tower', minX: -5.2, maxX: -3.6, minZ: -9.0, maxZ: -7.4 },
  { id: 'support-shelf', minX: 3.6, maxX: 5.2, minZ: -9.0, maxZ: -6.6 },

  // 6. Director Marta's office furniture (X: 6..18, Z: -10..0)
  { id: 'desk-director', minX: 10.2, maxX: 14.2, minZ: -7.1, maxZ: -5.6 },
  { id: 'bookshelf-director', minX: 15.8, maxX: 17.4, minZ: -9.2, maxZ: -5.2 },
  { id: 'sofa-director', minX: 7.0, maxX: 8.6, minZ: -9.2, maxZ: -6.8 },

  // Small solid cores for NPCs and interactive stations
  ...NPC_PLACEMENTS.map((npc) => ({
    id: `npc-${npc.id}`,
    minX: npc.x - 0.48,
    maxX: npc.x + 0.48,
    minZ: npc.z - 0.48,
    maxZ: npc.z + 0.48,
  })),
];

export const RELOCATED_SAI_POSITION = { x: 7.8, z: 2.2 };
export const ORIGINAL_SAI_POSITION = { x: 15.5, z: 2.2 };

export function getWorldColliders(rackRelocated = false): AABBCollider[] {
  if (!rackRelocated) return WORLD_COLLIDERS;
  return WORLD_COLLIDERS.map((box) =>
    box.id === 'cont-sai-bank'
      ? {
          id: 'cont-sai-bank',
          minX: RELOCATED_SAI_POSITION.x - 0.95,
          maxX: RELOCATED_SAI_POSITION.x + 0.95,
          minZ: RELOCATED_SAI_POSITION.z - 0.85,
          maxZ: RELOCATED_SAI_POSITION.z + 0.85,
        }
      : box,
  );
}

export function getRoomAt(x: number, z: number): RoomDefinition {
  for (const room of ROOMS) {
    if (
      x >= room.bounds.minX &&
      x <= room.bounds.maxX &&
      z >= room.bounds.minZ &&
      z <= room.bounds.maxZ
    ) {
      return room;
    }
  }
  return ROOMS[0];
}

export function resolveCircleAABBCollision(
  x: number,
  z: number,
  radius: number,
  colliders: AABBCollider[] = WORLD_COLLIDERS,
): { x: number; z: number } {
  let outX = Math.max(
    WORLD_BOUNDS.minX + radius + 0.2,
    Math.min(WORLD_BOUNDS.maxX - radius - 0.2, x),
  );
  let outZ = Math.max(
    WORLD_BOUNDS.minZ + radius + 0.2,
    Math.min(WORLD_BOUNDS.maxZ - radius - 0.2, z),
  );

  // Two iterations guarantee clean corner sliding
  for (let pass = 0; pass < 2; pass++) {
    for (const box of colliders) {
      const closestX = Math.max(box.minX, Math.min(outX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(outZ, box.maxZ));
      const dx = outX - closestX;
      const dz = outZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq === 0) {
          const penLeft = Math.abs(outX - box.minX);
          const penRight = Math.abs(box.maxX - outX);
          const penTop = Math.abs(outZ - box.minZ);
          const penBottom = Math.abs(box.maxZ - outZ);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) outX = box.minX - radius;
          else if (minPen === penRight) outX = box.maxX + radius;
          else if (minPen === penTop) outZ = box.minZ - radius;
          else outZ = box.maxZ + radius;
        } else {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          outX += (dx / dist) * overlap;
          outZ += (dz / dist) * overlap;
        }
      }
    }
  }

  return { x: outX, z: outZ };
}

export function getNearestNpc(
  x: number,
  z: number,
  placements: NpcPlacement[] = NPC_PLACEMENTS,
): NpcPlacement | null {
  let nearest: NpcPlacement | null = null;
  let bestDistSq = Infinity;

  for (const npc of placements) {
    const dx = x - npc.x;
    const dz = z - npc.z;
    const distSq = dx * dx + dz * dz;
    if (distSq <= npc.interactRadius * npc.interactRadius && distSq < bestDistSq) {
      bestDistSq = distSq;
      nearest = npc;
    }
  }

  return nearest;
}
