import { CLINIC_PROFILE, CLINIC_STAFF_ROSTER } from './worldLayout';
import type { ClinicProgress } from './progressStore';
import { CLINIC_THREATS_R1_R10 } from './riskBiaEngine';
import {
  BUDGET_SAFEGUARDS,
  evaluateBudgetAndResidualRisk,
} from './consultantSimEngine';

// ============================================================================
// 1. SIMULADOR PRÁCTICO DEL ROUTER Y SALA DE ESPERA (R9 · A08)
// ============================================================================
export interface RouterLabState {
  adminLoggedIn: boolean;
  adminPassword: string;
  passwordChanged: boolean;
  guestWifiEnabled: boolean;
  guestVlanIsolated: boolean;
  waitingRoomRj45Disabled: boolean;
  pingTestedAfterIsolation: boolean;
}

export function createInitialRouterState(): RouterLabState {
  return {
    adminLoggedIn: false,
    adminPassword: 'admin',
    passwordChanged: false,
    guestWifiEnabled: false,
    guestVlanIsolated: false,
    waitingRoomRj45Disabled: false,
    pingTestedAfterIsolation: false,
  };
}

export function validateNewRouterPassword(pwd: string): { valid: boolean; reason: string } {
  const trimmed = pwd.trim();
  const weak = ['admin', '1234', '123456', 'password', 'fisios', 'clinica', 'root', 'qwerty'];
  if (trimmed.length < 10) {
    return {
      valid: false,
      reason: 'Usa al menos 10 caracteres (mejor una frase de 3 palabras como "fisios-nube-madrid", pág. 51).',
    };
  }
  if (weak.some((w) => trimmed.toLowerCase() === w)) {
    return {
      valid: false,
      reason: 'Contraseña demasiado previsible o de fábrica. Combina varias palabras propias.',
    };
  }
  return {
    valid: true,
    reason: 'Contraseña de administrador robusta guardada (credencial de fábrica eliminada).',
  };
}

export function runGuestPingSimulation(
  state: RouterLabState,
  targetIp: '192.168.1.10' | '192.168.1.11' | '8.8.8.8',
): { output: string; isolatedPass: boolean } {
  if (targetIp === '8.8.8.8') {
    return {
      output: [
        'paciente@movil-sala-espera:~$ ping -c 3 8.8.8.8',
        'PING 8.8.8.8 (8.8.8.8) 56(84) bytes of data.',
        '64 bytes from 8.8.8.8: icmp_seq=1 ttl=118 time=12.4 ms',
        '64 bytes from 8.8.8.8: icmp_seq=2 ttl=118 time=11.9 ms',
        '64 bytes from 8.8.8.8: icmp_seq=3 ttl=118 time=12.1 ms',
        '--- 8.8.8.8 ping statistics ---',
        '3 packets transmitted, 3 received, 0% packet loss',
        '[OK] Los pacientes siguen teniendo salida a Internet desde su Wi-Fi.',
      ].join('\n'),
      isolatedPass: true,
    };
  }

  const hostLabel = targetIp === '192.168.1.10' ? 'srv-fisios (Linux)' : 'dc-fisios (Windows)';
  const isolated = state.guestWifiEnabled && state.guestVlanIsolated;

  if (!isolated) {
    return {
      output: [
        `paciente@movil-sala-espera:~$ ping -c 3 ${targetIp}`,
        `PING ${targetIp} (${targetIp}) 56(84) bytes of data.`,
        `64 bytes from ${targetIp}: icmp_seq=1 ttl=64 time=1.8 ms`,
        `64 bytes from ${targetIp}: icmp_seq=2 ttl=64 time=1.5 ms`,
        `64 bytes from ${targetIp}: icmp_seq=3 ttl=64 time=1.7 ms`,
        `--- ${targetIp} ping statistics ---`,
        '3 packets transmitted, 3 received, 0% packet loss',
        `[ALERTA R9] Un paciente en la sala de espera alcanza directamente a ${hostLabel}. Separa y aísla la Wi-Fi de invitados.`,
      ].join('\n'),
      isolatedPass: false,
    };
  }

  return {
    output: [
      `paciente@movil-sala-espera:~$ ping -c 3 ${targetIp}`,
      `PING ${targetIp} (${targetIp}) 56(84) bytes of data.`,
      'From 192.168.50.1 icmp_seq=1 Destination Host Prohibited',
      'From 192.168.50.1 icmp_seq=2 Destination Host Prohibited',
      'From 192.168.50.1 icmp_seq=3 Destination Host Prohibited',
      `--- ${targetIp} ping statistics ---`,
      '3 packets transmitted, 0 received, 100% packet loss',
      `[SEGURO] La VLAN de invitados (192.168.50.0/24) bloquea el acceso hacia ${hostLabel}.`,
    ].join('\n'),
    isolatedPass: true,
  };
}

export function isRouterHardeningComplete(state: RouterLabState): boolean {
  return (
    state.passwordChanged &&
    state.guestWifiEnabled &&
    state.guestVlanIsolated &&
    state.waitingRoomRj45Disabled &&
    state.pingTestedAfterIsolation
  );
}

// ============================================================================
// 2. PRÁCTICA GUIADA DE RESTAURACIÓN DE HISTORIAS DE PRUEBA (R4 · A12)
// ============================================================================
export interface RestoreDrillStep {
  id: string;
  phase: string;
  prompt: string;
  commandPreview: string;
  options: { id: string; label: string; minutesAdded: number }[];
  correctOptionId: string;
  explanation: string;
}

export const RESTORE_DRILL_STEPS: RestoreDrillStep[] = [
  {
    id: 'pick-backup',
    phase: 'Paso 1/4 · Elegir copia según RPO (máx. 1 día)',
    prompt:
      'Miércoles 11:30 h: falla el disco de srv-fisios. Marta exige no perder más de 1 día de historias clínicas (RPO = 24 h). ¿Qué copia seleccionas para restaurar?',
    commandPreview: 'ls -lh /backups/',
    options: [
      {
        id: 'friday-usb',
        label: 'copia-viernes-usb.tar (último viernes 20:00 h · 5 días de antigüedad)',
        minutesAdded: 35,
      },
      {
        id: 'daily-enc',
        label: 'srv-fisios-diaria-02h.tar.enc (esta madrugada 02:00 h · 9,5 h de antigüedad · cifrada)',
        minutesAdded: 20,
      },
      {
        id: 'vm-snapshot',
        label: 'instantanea-local.vdi (en el mismo disco averiado del servidor)',
        minutesAdded: 60,
      },
    ],
    correctOptionId: 'daily-enc',
    explanation:
      'La copia del viernes incumple el RPO de 24 h (perdería 3 días de clínica) y una instantánea local muere con el disco base (pág. 4). La copia diaria cifrada de las 02:00 h cumple RPO = 9,5 h ≤ 24 h.',
  },
  {
    id: 'verify-hash',
    phase: 'Paso 2/4 · Verificar integridad con huella SHA-256',
    prompt:
      'Antes de volcar las historias clínicas de prueba, debes comprobar que el archivo de copia no está corrupto ni alterado. ¿Qué orden ejecutas y de dónde sacas la huella buena?',
    commandPreview: 'sha256sum -c srv-fisios-diaria-02h.sha256',
    options: [
      {
        id: 'sha-external',
        label: 'sha256sum -c comparando la huella completa guardada aparte (otro camino)',
        minutesAdded: 10,
      },
      {
        id: 'sha-prefix',
        label: 'Mirar solo los 4 primeros caracteres de la huella MD5',
        minutesAdded: 15,
      },
      {
        id: 'skip-hash',
        label: 'Saltar la comprobación para ahorrar tiempo y restaurar a ciegas',
        minutesAdded: 45,
      },
    ],
    correctOptionId: 'sha-external',
    explanation:
      'Según A04/A13, la huella SHA-256 (64 caracteres hexadecimales) se compara entera y debe llegar por otro canal distinto al propio fichero para proteger la integridad.',
  },
  {
    id: 'restore-test',
    phase: 'Paso 3/4 · Restauración controlada de historias de prueba',
    prompt:
      'La huella SHA-256 devuelve OK. ¿Cómo ejecutas y validas el simulacro de restauración según MF0486?',
    commandPreview: 'mariadb fisios_test < historias_prueba.sql && systemctl is-active mariadb',
    options: [
      {
        id: 'overwrite-blind',
        label: 'Sobrescribir producción sin probar si la agenda y las fichas ficticias abren bien',
        minutesAdded: 50,
      },
      {
        id: 'verify-test-records',
        label: 'Descifrar copia, restaurar en entorno limpio con historias de prueba y comprobar citas + servicio',
        minutesAdded: 35,
      },
      {
        id: 'only-copy-file',
        label: 'Copiar el .tar.enc a /tmp sin descifrarlo ni arrancar MariaDB',
        minutesAdded: 40,
      },
    ],
    correctOptionId: 'verify-test-records',
    explanation:
      'Una copia que nunca se ha probado a restaurar no garantiza el RTO (pág. 46). Además, en pruebas se validan datos de prueba/ficticios, nunca exponiendo datos reales (pág. 14).',
  },
  {
    id: 'validate-rto-rpo',
    phase: 'Paso 4/4 · Dictamen RTO y RPO ante Marta',
    prompt:
      'El simulacro completo (detectar fallo + preparar equipo + verificar SHA-256 + restaurar + probar agenda) ha tardado 1 h 15 min y la última copia era de las 02:00 h (9,5 h atrás). ¿Cumple lo que pidió Marta?',
    commandPreview: 'RTO_objetivo=2h | RPO_objetivo=24h',
    options: [
      {
        id: 'both-pass',
        label: 'Sí cumple ambos: RTO real (1 h 15 min ≤ 2 h) y RPO real (9,5 h ≤ 24 h)',
        minutesAdded: 10,
      },
      {
        id: 'only-rpo',
        label: 'Cumple RPO pero falla el RTO porque 1 h 15 min es mayor que media mañana',
        minutesAdded: 25,
      },
      {
        id: 'need-zero',
        label: 'No sirve porque en una clínica el RTO y RPO obligatorios deben ser 0',
        minutesAdded: 25,
      },
    ],
    correctOptionId: 'both-pass',
    explanation:
      'Cumple tanto el RTO (1 h 15 min ≤ 2 h) como el RPO (9,5 h ≤ 24 h). En A12 se recuerda que un objetivo 0 es irreal y desproporcionado para una pyme de 2.000 €.',
  },
];

export function evaluateRestoreDrill(answers: Record<string, string>): {
  correctCount: number;
  total: number;
  totalMinutes: number;
  passed: boolean;
} {
  let correctCount = 0;
  let totalMinutes = 0;
  for (const step of RESTORE_DRILL_STEPS) {
    const picked = answers[step.id];
    const opt = step.options.find((o) => o.id === picked);
    if (opt) totalMinutes += opt.minutesAdded;
    if (picked === step.correctOptionId) correctCount += 1;
  }
  return {
    correctCount,
    total: RESTORE_DRILL_STEPS.length,
    totalMinutes,
    passed: correctCount === RESTORE_DRILL_STEPS.length,
  };
}

// ============================================================================
// 3. REUBICACIÓN FÍSICA INTERACTIVA EN EL ALMACÉN 3D (R6, R7 y R8)
// ============================================================================
export interface WarehousePhysicalState {
  relocatedRack: boolean;
  saiConnected: boolean;
  fireProtection: boolean;
  usbVaultLocked: boolean;
}

export function createInitialWarehousePhysical(): WarehousePhysicalState {
  return {
    relocatedRack: false,
    saiConnected: false,
    fireProtection: false,
    usbVaultLocked: false,
  };
}

export function isWarehousePhysicalComplete(state: WarehousePhysicalState): boolean {
  return (
    state.relocatedRack &&
    state.saiConnected &&
    state.fireProtection &&
    state.usbVaultLocked
  );
}

// ============================================================================
// 4. ASISTENTE RAT Y RGPD (FICHA A11)
// ============================================================================
export interface RatActivitySpec {
  id: string;
  activity: string;
  system: string;
  categoryOptions: string[];
  correctCategory: string;
  legalBasisOptions: string[];
  correctLegalBasis: string;
  processor: string;
  note: string;
}

export const RAT_ACTIVITIES: RatActivitySpec[] = [
  {
    id: 'rat-historias',
    activity: 'Historias clínicas y evolución fisioterapéutica',
    system: 'srv-fisios (MariaDB + escaneos)',
    categoryOptions: [
      'Categoría especial: Datos de salud (Art. 9 RGPD)',
      'Datos meramente comerciales sin impacto',
      'Datos públicos de libre acceso',
    ],
    correctCategory: 'Categoría especial: Datos de salud (Art. 9 RGPD)',
    legalBasisOptions: [
      'Asistencia sanitaria (Art. 9.2.h RGPD)',
      'Interés comercial para campañas publicitarias',
      'Consentimiento verbal sin registro',
    ],
    correctLegalBasis: 'Asistencia sanitaria (Art. 9.2.h RGPD)',
    processor: 'Clínica Fisios (responsable) · soporte software bajo contrato encargado',
    note: 'Máxima confidencialidad e integridad (C=Alto, I=Alto). Requiere permisos por rol y copias cifradas.',
  },
  {
    id: 'rat-agenda',
    activity: 'Agenda de citas y acogida de pacientes',
    system: 'srv-fisios + PCs de recepción (Lucía y Pablo)',
    categoryOptions: [
      'Datos identificativos y de contacto (+ contexto sanitario)',
      'Datos bancarios de proveedores',
      'Registros técnicos anónimos del router',
    ],
    correctCategory: 'Datos identificativos y de contacto (+ contexto sanitario)',
    legalBasisOptions: [
      'Prestación del servicio asistencial y gestión de citas',
      'Publicación abierta en redes sociales',
      'No requiere base legal ni RAT',
    ],
    correctLegalBasis: 'Prestación del servicio asistencial y gestión de citas',
    processor: 'Personal de recepción (cuentas individuales) · proveedor web/correo',
    note: 'Disponibilidad crítica (RTO = 2 h). Recepción solo ve citas, nunca historias clínicas completas.',
  },
  {
    id: 'rat-facturacion',
    activity: 'Facturación de sesiones y contabilidad fiscal',
    system: 'srv-fisios + PC de Elena',
    categoryOptions: [
      'Datos identificativos y económico-fiscales',
      'Solo datos biométricos',
      'Credenciales del sistema Linux',
    ],
    correctCategory: 'Datos identificativos y económico-fiscales',
    legalBasisOptions: [
      'Obligación legal tributaria y ejecución de contrato',
      'Interés vital de emergencia',
      'Sin base legal aplicable',
    ],
    correctLegalBasis: 'Obligación legal tributaria y ejecución de contrato',
    processor: 'Gestoría externa (contrato de encargado del tratamiento RGPD)',
    note: 'Los envíos a la gestoría deben ir cifrados, nunca por correo sin cifrar ni carpetas «Todo».',
  },
  {
    id: 'rat-nominas',
    activity: 'Nóminas, contratos y RRHH de las 11 personas',
    system: 'dc-fisios (carpeta RRHH restringida, fuera de «Todo»)',
    categoryOptions: [
      'Datos laborales, bancarios y de Seguridad Social',
      'Datos abiertos para todo el equipo',
      'Datos de navegación de pacientes',
    ],
    correctCategory: 'Datos laborales, bancarios y de Seguridad Social',
    legalBasisOptions: [
      'Ejecución del contrato laboral y obligación legal',
      'Publicidad dirigida a empleados',
      'Acuerdo informal sin documentar',
    ],
    correctLegalBasis: 'Ejecución del contrato laboral y obligación legal',
    processor: 'Gestoría externa (encargado) + acceso exclusivo de Elena y Marta',
    note: 'Resolver R1 sacando las nóminas de la carpeta compartida «Todo».',
  },
];

export function evaluateRatAudit(
  selections: Record<string, { category: string; basis: string }>,
): { correctCount: number; total: number; passed: boolean } {
  let correctCount = 0;
  for (const item of RAT_ACTIVITIES) {
    const sel = selections[item.id];
    if (
      sel &&
      sel.category === item.correctCategory &&
      sel.basis === item.correctLegalBasis
    ) {
      correctCount += 1;
    }
  }
  return {
    correctCount,
    total: RAT_ACTIVITIES.length,
    passed: correctCount === RAT_ACTIVITIES.length,
  };
}

// ============================================================================
// 5. CASO FORENSE R10 EN EL PC DE ELENA Y TELETRABAJO DE LOS VIERNES (A07)
// ============================================================================
export type ForensicVerdict = 'despiste' | 'ataque' | 'legitimo';

export interface ElenaForensicCase {
  id: string;
  title: string;
  logExcerpt: string[];
  correctVerdict: ForensicVerdict;
  explanation: string;
}

export const ELENA_FORENSIC_CASES: ElenaForensicCase[] = [
  {
    id: 'evt-viernes-vpn',
    title: 'Evento A · Viernes 09:04 h (Teletrabajo de Elena)',
    logExcerpt: [
      'Fri 09:03:18 vpn-fisios openvpn[812]: elena/84.122.41.19 TLS: Auth + MFA OK -> assigned 10.8.0.14',
      'Fri 09:04:02 dc-fisios Security[4624]: Logon Success account=elena source=10.8.0.14 (VPN)',
    ],
    correctVerdict: 'legitimo',
    explanation:
      'Acceso legítimo: Elena entra el viernes en horario laboral por el túnel VPN cifrado con MFA y su cuenta nominal.',
  },
  {
    id: 'evt-despiste-lan',
    title: 'Evento B · Lunes 09:06 h (Recepción interna)',
    logExcerpt: [
      'Mon 09:05:41 dc-fisios Security[4625]: Logon Failure account=lucia source=192.168.1.21 (PC-RECEP-01)',
      'Mon 09:05:53 dc-fisios Security[4625]: Logon Failure account=lucia source=192.168.1.21 (PC-RECEP-01)',
      'Mon 09:06:04 dc-fisios Security[4624]: Logon Success account=lucia source=192.168.1.21 (PC-RECEP-01)',
    ],
    correctVerdict: 'despiste',
    explanation:
      'Criterio A07 (pág. 29): pocos fallos desde un PC de la red local (192.168.1.21) con un usuario real seguidos de entrada correcta apuntan a un despiste al teclear.',
  },
  {
    id: 'evt-ataque-ext',
    title: 'Evento C · Sábado 03:14 h (Intentos desde IP pública)',
    logExcerpt: [
      'Sat 03:14:11 srv-fisios sshd-session[3102]: Failed password for invalid user admin from 198.51.100.77 port 52410 ssh2',
      'Sat 03:14:13 srv-fisios sshd-session[3104]: Failed password for invalid user test from 198.51.100.77 port 52418 ssh2',
      'Sat 03:14:15 srv-fisios sshd-session[3106]: Failed password for invalid user root from 198.51.100.77 port 52425 ssh2',
      '(... 19 intentos fallidos seguidos sin ninguna entrada correcta ...)',
    ],
    correctVerdict: 'ataque',
    explanation:
      'Criterio A07 (pág. 29): ráfaga de intentos desde una IP pública externa con usuarios inexistentes (invalid user) y sin entrar nunca indica un ataque de fuerza bruta.',
  },
];

export function evaluateElenaR10Forensics(
  auditLoggingEnabled: boolean,
  verdicts: Record<string, ForensicVerdict>,
): { correctCount: number; total: number; passed: boolean } {
  let correctCount = 0;
  for (const item of ELENA_FORENSIC_CASES) {
    if (verdicts[item.id] === item.correctVerdict) correctCount += 1;
  }
  return {
    correctCount,
    total: ELENA_FORENSIC_CASES.length,
    passed: auditLoggingEnabled && correctCount === ELENA_FORENSIC_CASES.length,
  };
}

// ============================================================================
// 6. AUDITORÍA DE TERCEROS Y PROVEEDORES EXTERNOS (FICHA A11)
// ============================================================================
export interface ThirdPartyAuditCase {
  id: string;
  provider: string;
  currentRisk: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export const THIRD_PARTY_CASES: ThirdPartyAuditCase[] = [
  {
    id: 'tp-gestoria',
    provider: 'Gestoría externa (nóminas y fiscalidad)',
    currentRisk:
      'Elena enviaba las nóminas de las 11 personas en PDF sin cifrar por correo y dejaba copia en la carpeta «Todo».',
    options: [
      {
        id: 'gestoria-cifrado',
        label: 'Portal seguro / fichero cifrado con clave por otro canal + contrato de encargado RGPD',
      },
      {
        id: 'gestoria-usb',
        label: 'Mandar un USB en FAT32 sin cifrar por mensajero cada mes',
      },
      {
        id: 'gestoria-admin',
        label: 'Dar a la gestoría usuario administrador permanente en dc-fisios',
      },
    ],
    correctOptionId: 'gestoria-cifrado',
    explanation:
      'Las nóminas contienen datos laborales y bancarios: exigen canal cifrado, clave compartida por otro canal y contrato de encargado de tratamiento (RGPD).',
  },
  {
    id: 'tp-soporte',
    provider: 'Empresa de soporte del programa de gestión clínica',
    currentRisk:
      'Tiene una cuenta genérica fija con privilegios altos y acceso remoto abierto 24/7 a srv-fisios.',
    options: [
      {
        id: 'soporte-keep',
        label: 'Mantener el acceso abierto 24/7 para ahorrar llamadas si algo falla',
      },
      {
        id: 'soporte-jit',
        label: 'Revocar cuenta permanente; habilitar acceso temporal bajo demanda por VPN con registro de auditoría',
      },
      {
        id: 'soporte-root',
        label: 'Darles la contraseña de root por WhatsApp cuando llamen',
      },
    ],
    correctOptionId: 'soporte-jit',
    explanation:
      'Principio de mínimo privilegio y trazabilidad (A06/A07): el proveedor externo solo entra cuando se solicita, con cuenta nominativa temporal y dejando rastro en el log.',
  },
  {
    id: 'tp-web-correo',
    provider: 'Proveedores externos de web y correo electrónico',
    currentRisk:
      'El dominio de Clínica Fisios sufre suplantaciones de correo trampa (R2) y las cuentas de correo carecen de doble factor.',
    options: [
      {
        id: 'correo-spf-mfa',
        label: 'Activar MFA en todos los buzones, filtro antiphishing y registros SPF/DKIM/DMARC en el DNS',
      },
      {
        id: 'correo-compartido',
        label: 'Usar una sola cuenta info@ para toda la plantilla sin doble factor',
      },
      {
        id: 'correo-ignorar',
        label: 'No tocar nada porque el correo lo gestiona un tercero y la clínica no tiene responsabilidad',
      },
    ],
    correctOptionId: 'correo-spf-mfa',
    explanation:
      'Externalizar el correo no elimina la responsabilidad de la clínica ante clientes y ley (A14, pág. 57). MFA + filtros + SPF/DKIM/DMARC frenan R2 y R3.',
  },
];

export function evaluateThirdPartyAudit(answers: Record<string, string>): {
  correctCount: number;
  total: number;
  passed: boolean;
} {
  let correctCount = 0;
  for (const item of THIRD_PARTY_CASES) {
    if (answers[item.id] === item.correctOptionId) correctCount += 1;
  }
  return {
    correctCount,
    total: THIRD_PARTY_CASES.length,
    passed: correctCount === THIRD_PARTY_CASES.length,
  };
}

// ============================================================================
// 7. RONDA DE PLANTILLA REAL (7 FISIOS + PORTÁTIL DE MARTA · FICHA A11)
// ============================================================================
export interface StaffAwarenessCase {
  id: string;
  staffNames: string;
  situation: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export const STAFF_AWARENESS_CASES: StaffAwarenessCase[] = [
  {
    id: 'staff-sara-bloqueo',
    staffNames: 'Sara (Fisioterapeuta · Consulta 2)',
    situation:
      'Sara sale 4 minutos a recepción a acompañar a un paciente y deja abierta en pantalla la historia clínica del siguiente paciente.',
    options: [
      { id: 'lock-screen', label: 'Bloquear sesión (Win+L) al levantarse y activar bloqueo automático tras 2 min' },
      { id: 'minimize', label: 'Minimizar la ventana; con eso nadie ve la historia' },
      { id: 'shutdown', label: 'Apagar el servidor srv-fisios cada vez que sale de consulta' },
    ],
    correctOptionId: 'lock-screen',
    explanation:
      'El bloqueo de pantalla (pág. 39) es la salvaguarda preventiva directa de confidencialidad cuando alguien se levanta del puesto.',
  },
  {
    id: 'staff-andres-nuria-usb',
    staffNames: 'Andrés y Nuria (Fisioterapeutas)',
    situation:
      'Quieren llevarse ejercicios e informes de pacientes a casa en un pendrive personal formateado en FAT32.',
    options: [
      { id: 'no-fat32', label: 'Prohibir sacar historias en USB personal; FAT32 no guarda permisos y sin cifrado expone datos de salud' },
      { id: 'use-exfat', label: 'Formatearlo en exFAT porque es más moderno y ya cifra los datos solo' },
      { id: 'chmod-usb', label: 'Poner chmod 600 antes de copiarlo al USB FAT32 para mantener la protección' },
    ],
    correctOptionId: 'no-fat32',
    explanation:
      'A05 (pág. 16): ni FAT32 ni exFAT guardan dueño ni permisos, y al copiar a un USB así la protección se pierde. Datos de salud no salen en USB personales.',
  },
  {
    id: 'staff-ivan-raquel-tomas',
    staffNames: 'Iván, Raquel y Tomás (Fisioterapeutas)',
    situation:
      'Iván usa la misma contraseña del dominio en su correo personal, Raquel la anota bajo el teclado y Tomás recibe un correo urgente sospechoso.',
    options: [
      { id: 'hygiene-pack', label: 'Frases largas únicas en gestor de contraseñas + reportar el correo sin reenviarlo ni abrir enlaces' },
      { id: 'shared-fisio', label: 'Crear una cuenta única "fisios" para los siete y cambiarla cada año' },
      { id: 'forward-all', label: 'Reenviar el correo sospechoso a los 11 compañeros para que opinen' },
    ],
    correctOptionId: 'hygiene-pack',
    explanation:
      'Cada persona necesita cuenta individual y contraseña larga, única y sin pósit (pág. 51). Un correo trampa (R2) se reporta sin reenviar el enlace malicioso.',
  },
  {
    id: 'staff-marta-laptop',
    staffNames: 'Portátil de Marta (Dueña, Directora y Fisio)',
    situation:
      'Marta lleva su portátil entre Madrid y casa con resúmenes de gestión y datos clínicos. ¿Qué protege los datos si se lo roban en el metro?',
    options: [
      { id: 'disk-encryption', label: 'Cifrado completo del disco (BitLocker/LUKS) + contraseña fuerte y bloqueo de arranque' },
      { id: 'windows-pwd', label: 'Basta con la contraseña de inicio de Windows y permisos NTFS' },
      { id: 'ext4-only', label: 'Formatearlo en ext4 porque Windows no lo sabe leer' },
    ],
    correctOptionId: 'disk-encryption',
    explanation:
      'A05 (pág. 16): los permisos solo los aplica el sistema en marcha; quien se lleva el portátil puede sacar el disco o arrancar otro SO. Solo el cifrado protege los datos en reposo.',
  },
];

export function evaluateStaffAwareness(answers: Record<string, string>): {
  correctCount: number;
  total: number;
  passed: boolean;
} {
  let correctCount = 0;
  for (const item of STAFF_AWARENESS_CASES) {
    if (answers[item.id] === item.correctOptionId) correctCount += 1;
  }
  return {
    correctCount,
    total: STAFF_AWARENESS_CASES.length,
    passed: correctCount === STAFF_AWARENESS_CASES.length,
  };
}

// ============================================================================
// 8. CICLO DE REVISIÓN MES 6 · PASO 5 DE A14 Y PDCA (ISO 27001 / SGSI)
// ============================================================================
export interface Month6PdcaEvent {
  id: string;
  monthTag: string;
  trigger: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export const MONTH6_PDCA_EVENTS: Month6PdcaEvent[] = [
  {
    id: 'm6-alta',
    monthTag: 'Mes 2 · Alta de nueva fisioterapeuta (Paula)',
    trigger:
      'Se incorpora una nueva fisioterapeuta a las consultas. ¿Cómo gestionas el alta manteniendo el mínimo privilegio?',
    options: [
      { id: 'alta-ok', label: 'Crear cuenta individual (useradd -m -G fisios), contraseña inicial caducada (passwd -e) y alta en el inventario' },
      { id: 'alta-reuse', label: 'Reutilizar la cuenta antigua de la fisio que se marchó para no crear usuarios nuevos' },
      { id: 'alta-sudo', label: 'Meterla en sudo y administracion por si necesita instalar algo' },
    ],
    correctOptionId: 'alta-ok',
    explanation:
      'A06 (pág. 22): alta nominal con su grupo de puesto y contraseña inicial caducada (`passwd -e`). Nunca se reutilizan cuentas de bajas.',
  },
  {
    id: 'm6-baja',
    monthTag: 'Mes 4 · Baja de un empleado de tarde',
    trigger:
      'Un trabajador deja Clínica Fisios hoy a las 21:00 h. ¿Cuál es la secuencia correcta ese mismo día?',
    options: [
      { id: 'baja-ok', label: 'Bloquear cuenta y caducarla hoy (usermod -L + usermod -e 1), revocar VPN y revisar sus ficheros antes de borrar' },
      { id: 'baja-wait', label: 'Dejarla activa un mes por si hay que consultar algo suyo' },
      { id: 'baja-del-blind', label: 'Ejecutar deluser sin revisar ficheros y crear otro usuario encima' },
    ],
    correctOptionId: 'baja-ok',
    explanation:
      'A06 (pág. 23): primero se bloquea y caduca el mismo día (resolviendo R5) conservando los ficheros para decidir su destino antes de reutilizar UID/GID.',
  },
  {
    id: 'm6-backup-fail',
    monthTag: 'Mes 5 · Alerta de fallo en copia nocturna',
    trigger:
      'El aviso de supervisión indica que la copia diaria cifrada de srv-fisios falló anoche por disco lleno. ¿Cómo actúas?',
    options: [
      { id: 'backup-fix', label: 'Liberar/rotar almacenamiento hoy, relanzar copia cifrada, verificar SHA-256 y hacer prueba de restauración' },
      { id: 'backup-ignore', label: 'Esperar al viernes para ahorrar tiempo; total hay copia semanal' },
      { id: 'backup-disable', label: 'Desactivar los avisos para no molestar a Marta' },
    ],
    correctOptionId: 'backup-fix',
    explanation:
      'A11/A12: la tecnología falla sin gestión (pág. 40). Si falla la copia diaria se rompe el RPO de 24 h exigido por Dirección.',
  },
  {
    id: 'm6-cve',
    monthTag: 'Mes 6 · Revisión semestral y vulnerabilidad crítica (CVE)',
    trigger:
      'Se publica un fallo crítico en OpenSSH/MariaDB de srv-fisios y además la clínica compra una nueva tablet de firmas. ¿Qué exige el Paso 5 de A14?',
    options: [
      { id: 'pdca-ok', label: 'Aplicar parches (apt upgrade), comprobar salvaguardas existentes y actualizar BIA, RAT y matriz de riesgos' },
      { id: 'pdca-frozen', label: 'No tocar la matriz porque el análisis de riesgos solo se hace una vez al abrir la clínica' },
      { id: 'pdca-antivirus', label: 'Instalar otro antivirus encima y olvidar la revisión de riesgos' },
    ],
    correctOptionId: 'pdca-ok',
    explanation:
      'A14 Paso 5 (pág. 55–56) e ISO 27001 (PDCA): el análisis se repite periódicamente y cada vez que cambian equipos, personal o amenazas.',
  },
];

export function evaluateMonth6Pdca(answers: Record<string, string>): {
  correctCount: number;
  total: number;
  passed: boolean;
} {
  let correctCount = 0;
  for (const item of MONTH6_PDCA_EVENTS) {
    if (answers[item.id] === item.correctOptionId) correctCount += 1;
  }
  return {
    correctCount,
    total: MONTH6_PDCA_EVENTS.length,
    passed: correctCount === MONTH6_PDCA_EVENTS.length,
  };
}

// ============================================================================
// 9. INFORME EJECUTIVO IMPRIMIBLE (HTML AUTOCONTENIDO PARA IMPRIMIR / PDF)
// ============================================================================
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildPrintableExecutiveHtmlReport(
  progress: ClinicProgress,
  securityScore: number,
): string {
  const extras = progress.consultantExtras;
  const budgetEval = evaluateBudgetAndResidualRisk(extras.selectedSafeguardIds);
  const selectedMeasures = BUDGET_SAFEGUARDS.filter((b) =>
    extras.selectedSafeguardIds.includes(b.id),
  );
  const completedAreas = Object.values(progress.completedMissions).filter(Boolean).length;
  const dateStr = new Date().toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const riskRows = CLINIC_THREATS_R1_R10.map((r) => {
    const levelColor =
      r.level === 'Alto' ? '#dc2626' : r.level === 'Medio' ? '#d97706' : '#059669';
    return `
      <tr>
        <td><strong>${escapeHtml(r.code)}</strong></td>
        <td>${escapeHtml(r.asset)}</td>
        <td>${escapeHtml(r.title)}</td>
        <td style="text-align:center">${r.prob} × ${r.impact} = <strong>${r.score}</strong></td>
        <td style="text-align:center"><span style="color:#fff;background:${levelColor};padding:2px 8px;border-radius:4px;font-size:11px;font-weight:700">${escapeHtml(r.level.toUpperCase())}</span></td>
        <td>${escapeHtml(r.missionAction)}</td>
      </tr>`;
  }).join('');

  const ratRows = RAT_ACTIVITIES.map(
    (item) => `
      <tr>
        <td><strong>${escapeHtml(item.activity)}</strong></td>
        <td>${escapeHtml(item.system)}</td>
        <td>${escapeHtml(item.correctCategory)}</td>
        <td>${escapeHtml(item.correctLegalBasis)}</td>
        <td>${escapeHtml(item.processor)}</td>
      </tr>`,
  ).join('');

  const checklistItems: [string, boolean][] = [
    ['Permisos por rol y baja de ex-empleada (R1, R3, R5)', progress.completedMissions.lucia],
    ['Triage de phishing y custodia/cifrado USB (R2, R8)', progress.completedMissions.jorge],
    ['Registros PC Elena R10 y teletrabajo viernes', extras.elenaR10Solved || progress.completedMissions.elena],
    ['Auditoría de proveedores externos (Gestoría, Soporte, Correo)', extras.thirdPartyAudited],
    ['Bastionado en vivo de srv-fisios (Telnet/FTP/SMB/MariaDB/UFW/APT)', extras.srvHardeningLiveSolved || progress.completedMissions.srv_fisios],
    ['Router R9 y aislamiento Wi-Fi pacientes + toma RJ45', extras.routerIsolated || progress.completedMissions.dc_fisios],
    ['Simulacro de restauración R4 (SHA-256 + RTO ≤ 2h / RPO ≤ 24h)', extras.restoreDrillSolved || progress.completedMissions.dc_fisios],
    ['Reubicación física almacén 3D (SAI R6, ventana/termo R7, caja R8)', isWarehousePhysicalComplete(extras.warehousePhysical) || progress.completedMissions.dc_fisios],
    ['Ronda de concienciación de los 7 fisios y portátil de Marta', extras.staffAwarenessSolved],
    ['Registro de Actividades de Tratamiento (RAT · RGPD)', extras.ratCompleted],
    ['Ciclo de revisión Mes 6 (Paso 5 A14 · PDCA)', extras.month6ReviewSolved],
    ['Plan 2.000 € y aceptación de riesgo residual', extras.budgetResidualSigned],
  ];

  const checklistHtml = checklistItems
    .map(
      ([label, ok]) =>
        `<li><span style="color:${ok ? '#059669' : '#64748b'};font-weight:700">${ok ? '[✓]' : '[ ]'}</span> ${escapeHtml(label)}</li>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Informe Ejecutivo de Auditoría · ${escapeHtml(CLINIC_PROFILE.name)} (MF0486)</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; color: #0f172a; margin: 28px auto; max-width: 960px; line-height: 1.5; }
    h1 { font-size: 24px; margin: 0 0 4px; color: #0f172a; }
    h2 { font-size: 16px; margin: 24px 0 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; color: #1e293b; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0 20px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
    .kpi small { display: block; color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; }
    .kpi strong { font-size: 20px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; }
    ul { margin: 6px 0 0 18px; padding: 0; font-size: 13px; }
    li { margin-bottom: 4px; }
    .sign-box { margin-top: 26px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    .sign { border: 1px solid #94a3b8; border-radius: 8px; padding: 14px; min-height: 92px; font-size: 12px; }
    .print-bar { margin-bottom: 16px; padding: 10px 14px; background: #eff6ff; border: 1px solid #93c5fd; border-radius: 8px; font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
    .print-btn { background: #0f172a; color: #fff; border: none; padding: 8px 14px; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .print-bar { display: none; } body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="print-bar">
    <span><strong>Informe listo para entregar o guardar en PDF</strong> (Ctrl+P / Imprimir → Guardar como PDF)</span>
    <button class="print-btn" onclick="window.print()">Imprimir / Guardar PDF</button>
  </div>

  <h1>Informe Ejecutivo de Consultoría · ${escapeHtml(CLINIC_PROFILE.name)}</h1>
  <div class="meta">
    MF0486 · Seguridad en equipos informáticos · ${escapeHtml(CLINIC_PROFILE.city)} · ${escapeHtml(CLINIC_PROFILE.schedule)} · Fecha: ${escapeHtml(dateStr)}
  </div>

  <div class="kpis">
    <div class="kpi"><small>Nivel de Seguridad</small><strong>${securityScore}/100</strong></div>
    <div class="kpi"><small>Áreas Auditadas</small><strong>${completedAreas}/6</strong></div>
    <div class="kpi"><small>Presupuesto Plan</small><strong>${budgetEval.spent} € / 2.000 €</strong></div>
    <div class="kpi"><small>Examen MF0486</small><strong>${progress.examBestGrade !== null ? `${progress.examBestGrade}/10` : 'Pendiente'}</strong></div>
  </div>

  <h2>1. Contexto de Clínica Fisios (Ficha A11) y Requisitos de Dirección</h2>
  <p style="font-size:13px;margin:4px 0">
    Plantilla real de <strong>${CLINIC_STAFF_ROSTER.length} personas</strong> (Marta, Lucía, Pablo, Elena y 7 fisioterapeutas: Jorge, Sara, Andrés, Nuria, Iván, Raquel y Tomás), sin departamento informático propio. Sistemas críticos: <strong>srv-fisios</strong> (Linux: agenda, historias clínicas, facturación, escaneos) y <strong>dc-fisios</strong> (Windows: dominio y carpetas compartidas).
  </p>
  <ul>
    ${CLINIC_PROFILE.directorMandates.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}
  </ul>

  <h2>2. Matriz de Riesgos de Clínica Fisios (Tabla 3.1 de A14 · R1–R10)</h2>
  <table>
    <thead>
      <tr><th>ID</th><th>Activo</th><th>Amenaza</th><th>P × I</th><th>Nivel A14</th><th>Salvaguarda recomendada</th></tr>
    </thead>
    <tbody>${riskRows}</tbody>
  </table>

  <h2>3. Registro de Actividades de Tratamiento (RAT · RGPD)</h2>
  <table>
    <thead>
      <tr><th>Actividad</th><th>Sistema</th><th>Categoría de datos</th><th>Base legal</th><th>Responsable / Encargado</th></tr>
    </thead>
    <tbody>${ratRows}</tbody>
  </table>

  <h2>4. Plan de Implantación Económica (Tope 2.000 €) y Verificación de Controles</h2>
  <p style="font-size:13px;margin:4px 0">
    ${
      selectedMeasures.length > 0
        ? `Medidas seleccionadas (${budgetEval.spent} €): ${selectedMeasures
            .map((m) => `${escapeHtml(m.name)} (${m.cost} €)`)
            .join(' · ')}.`
        : 'Pendiente de seleccionar medidas en el simulador de presupuesto del Despacho de Dirección.'
    }
  </p>
  <ul>${checklistHtml}</ul>

  <h2>5. Hoja de Aceptación de Riesgo Residual (Dirección · A14)</h2>
  <p style="font-size:12px;color:#334155">
    La seguridad absoluta no existe (486.1.1). Una vez aplicadas las salvaguardas proporcionales al presupuesto de 2.000 €, la Dirección conoce y asume por escrito el riesgo residual y fija una revisión semestral (Paso 5 de A14 / ciclo PDCA).
  </p>
  <div class="sign-box">
    <div class="sign">
      <strong>Técnico Autónomo de Ciberseguridad (Consultor MF0486)</strong><br />
      Elaboración técnica, bastionado y pruebas de restauración.<br /><br />
      Firma: ___________________________
    </div>
    <div class="sign">
      <strong>Marta · Dueña y Directora de Clínica Fisios</strong><br />
      Aprobación del plan de 2.000 € y aceptación de riesgo residual (${extras.budgetResidualSigned ? 'FIRMADO EN SIMULADOR' : 'Pendiente'}).<br /><br />
      Firma: ___________________________
    </div>
  </div>
</body>
</html>`;
}
