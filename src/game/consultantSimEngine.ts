import type { NpcId } from './worldLayout';
import type { ClinicProgress, ConsultantExtras } from './progressStore';
import { evaluateRiskCell, type RiskLevel } from './riskBiaEngine';

// ============================================================================
// 2. METHODOLOGY 3-PHASE FLOW (A11: Impacto -> Riesgos -> Plan 2.000 € + Simulacro)
// ============================================================================
export interface ConsultationPhaseStep {
  phaseNumber: 1 | 2 | 3;
  title: string;
  syllabusRef: string;
  question: string;
  completed: boolean;
  detail: string;
}

export function getConsultationPhaseStatus(progress: ClinicProgress): ConsultationPhaseStep[] {
  const extras = progress.consultantExtras;
  const phase1Done = progress.completedMissions.marta || extras.budgetResidualSigned;
  const phase2Done =
    progress.completedMissions.lucia &&
    progress.completedMissions.jorge &&
    progress.completedMissions.elena &&
    progress.completedMissions.srv_fisios &&
    progress.completedMissions.dc_fisios;
  const phase3Done =
    extras.budgetResidualSigned &&
    extras.crisisDrillCompleted &&
    progress.completedMissions.marta;

  return [
    {
      phaseNumber: 1,
      title: '1. Análisis de Impacto (BIA) con Marta',
      syllabusRef: 'A11 · A12',
      question: '¿Qué es lo importante? (Agenda ≤ media mañana, historias ≤ 1 día, Elena viernes, RGPD)',
      completed: phase1Done,
      detail: phase1Done
        ? 'BIA completado: srv-fisios hereda RTO 2 h (media mañana) y RPO 24 h (1 día).'
        : 'Pendiente: define el BIA y los requisitos de Dirección en el Despacho de Marta.',
    },
    {
      phaseNumber: 2,
      title: '2. Auditoría de Riesgos R1–R10 en 5 Áreas',
      syllabusRef: 'A03–A08 · A11 · A13 · A14',
      question: '¿Qué puede fallar? (Recepción, Consultas, Administración, srv-fisios y dc-fisios/Almacén)',
      completed: phase2Done,
      detail: phase2Done
        ? 'Las 5 áreas auditadas: Lucía, Jorge, Elena, estación srv-fisios y estación dc-fisios.'
        : 'Pendiente: audita Lucía, Jorge, Elena, srv-fisios y dc-fisios.',
    },
    {
      phaseNumber: 3,
      title: '3. Plan de 2.000 €, Riesgo Residual y Simulacro',
      syllabusRef: 'A11 · A14',
      question: '¿Qué se hace primero con 2.000 € y qué riesgo residual acepta Marta?',
      completed: phase3Done,
      detail: phase3Done
        ? 'Presupuesto de 2.000 € asignado, acta de riesgo residual firmada y simulacro superado.'
        : 'Pendiente: asigna los 2.000 €, firma el riesgo residual y supera el simulacro de crisis.',
    },
  ];
}

// ============================================================================
// 3. LIMITED BUDGET (2.000 € REAL FICHA A11) & RESIDUAL RISK ACCEPTANCE (A14)
// ============================================================================
export const INITIAL_CONSULTANT_BUDGET = 2000; // Exact 2.000 € budget from Ficha A11

export interface BudgetSafeguardOption {
  id: string;
  name: string;
  type: 'P' | 'D' | 'C';
  cost: number; // in euros
  owner: string;
  targetRisk: 'r4_r6_r8' | 'r1_r3_r5' | 'r2_r9_r10' | 'trap_enterprise';
  description: string;
  isDisproportionateTrap?: boolean;
}

export const BUDGET_SAFEGUARDS: BudgetSafeguardOption[] = [
  {
    id: 'sg-sai-backups',
    name: 'SAI profesional + 2 discos USB cifrados 3-2-1 + reubicación lejos del termo (R4, R6, R7, R8)',
    type: 'C',
    cost: 650,
    owner: 'Técnico autónomo + Marta',
    targetRisk: 'r4_r6_r8',
    description:
      'Instala SAI en almacén, saca srv-fisios/dc-fisios de bajo la ventana y termo, y reemplaza la copia vieja del viernes por copias diarias cifradas y probadas.',
  },
  {
    id: 'sg-n2-access',
    name: 'Cuentas nominales + permisos por puesto (quitar «Todo»/777) + baja ex-fisio (R1, R3, R5)',
    type: 'P',
    cost: 350,
    owner: 'Técnico autónomo + Lucía/Pablo',
    targetRisk: 'r1_r3_r5',
    description:
      'Elimina la cuenta compartida con pósit, separa carpetas en dc-fisios/srv-fisios (770) y bloquea la cuenta activa de la fisio que se fue.',
  },
  {
    id: 'sg-router-vpn-hardening',
    name: 'Router VLAN Wi-Fi pacientes + VPN viernes Elena + cierre Telnet/FTP/BD + parches (R9 + A13)',
    type: 'P',
    cost: 500,
    owner: 'Técnico autónomo + Elena',
    targetRisk: 'r2_r9_r10',
    description:
      'Separa la Wi-Fi de pacientes, desactiva la toma de sala de espera, cambia claves de fábrica, habilita VPN para Elena los viernes y cierra Telnet (23)/FTP (21)/BD (0.0.0.0:3306).',
  },
  {
    id: 'sg-logs-phishing',
    name: 'Formación antiphishing (11 personas) + auditoría de registros PC Administración/srv-fisios (R2, R10)',
    type: 'D',
    cost: 400,
    owner: 'Marta + Elena + Técnico autónomo',
    targetRisk: 'r2_r9_r10',
    description:
      'Entrena a toda la plantilla contra correos trampa (R2) y activa registros revisables en el PC de Elena y en srv-fisios (R10).',
  },
  {
    id: 'sg-teclado-blindado',
    name: 'Cluster enterprise duplicado + teclados blindados estancos para recepción',
    type: 'P',
    cost: 1400,
    owner: 'Recepción',
    targetRisk: 'trap_enterprise',
    description:
      'Inversión desproporcionada para una pyme de 11 personas (consume el 70 % de los 2.000 € en riesgos bajos o sobredimensionados).',
    isDisproportionateTrap: true,
  },
];

export interface ResidualRiskLine {
  id: 'r4_r6_r8' | 'r1_r3_r5' | 'r2_r9_r10';
  label: string;
  initialProb: 1 | 2 | 3;
  initialImpact: 1 | 2 | 3;
  initialScore: number;
  residualProb: 1 | 2 | 3;
  residualImpact: 1 | 2 | 3;
  residualScore: number;
  residualLevel: RiskLevel;
}

export interface BudgetEvaluationResult {
  spent: number;
  remaining: number;
  overBudget: boolean;
  hasDisproportionateChoice: boolean;
  disproportionateReason: string | null;
  risks: ResidualRiskLine[];
  canSignAcceptance: boolean;
  signBlockReason: string | null;
}

export function evaluateBudgetAndResidualRisk(selectedIds: string[]): BudgetEvaluationResult {
  const picked = BUDGET_SAFEGUARDS.filter((s) => selectedIds.includes(s.id));
  const spent = picked.reduce((acc, s) => acc + s.cost, 0);
  const remaining = INITIAL_CONSULTANT_BUDGET - spent;
  const overBudget = spent > INITIAL_CONSULTANT_BUDGET;

  const trapPicked = picked.some((s) => s.isDisproportionateTrap);
  const hasSaiBackups = selectedIds.includes('sg-sai-backups');
  const hasN2Access = selectedIds.includes('sg-n2-access');
  const hasRouterVpn = selectedIds.includes('sg-router-vpn-hardening');
  const hasLogsPhishing = selectedIds.includes('sg-logs-phishing');

  // Residual risk is NEVER zero (MF0486 A14: min prob = 1, min impact = 1)
  const contProb: 1 | 2 | 3 = hasSaiBackups ? 1 : 2;
  const contImpact: 1 | 2 | 3 = hasSaiBackups ? 2 : 3;
  const contCell = evaluateRiskCell(contProb, contImpact);

  const accessProb: 1 | 2 | 3 = hasN2Access ? 1 : 3;
  const accessImpact: 1 | 2 | 3 = hasLogsPhishing ? 2 : 3;
  const accessCell = evaluateRiskCell(accessProb, accessImpact);

  const phishNetProb: 1 | 2 | 3 = hasRouterVpn && hasLogsPhishing ? 1 : hasRouterVpn || hasLogsPhishing ? 2 : 3;
  const phishNetImpact: 1 | 2 | 3 = hasLogsPhishing ? 2 : 3;
  const phishNetCell = evaluateRiskCell(phishNetProb, phishNetImpact);

  const risks: ResidualRiskLine[] = [
    {
      id: 'r1_r3_r5',
      label: 'R1/R3/R5 · Carpeta «Todo», cuentas compartidas y ex-fisio activa',
      initialProb: 3,
      initialImpact: 3,
      initialScore: 9,
      residualProb: accessProb,
      residualImpact: accessImpact,
      residualScore: accessCell.score,
      residualLevel: accessCell.level,
    },
    {
      id: 'r2_r9_r10',
      label: 'R2/R9/R10 · Phishing, Wi-Fi única/Telnet y falta de logs en Administración',
      initialProb: 3,
      initialImpact: 3,
      initialScore: 9,
      residualProb: phishNetProb,
      residualImpact: phishNetImpact,
      residualScore: phishNetCell.score,
      residualLevel: phishNetCell.level,
    },
    {
      id: 'r4_r6_r8',
      label: 'R4/R6/R7/R8 · Copia vieja del viernes, sin SAI, termo/ventana y USB sin custodia',
      initialProb: 2,
      initialImpact: 3,
      initialScore: 6,
      residualProb: contProb,
      residualImpact: contImpact,
      residualScore: contCell.score,
      residualLevel: contCell.level,
    },
  ];

  let signBlockReason: string | null = null;
  if (overBudget) {
    signBlockReason = `Has superado el presupuesto real de ${INITIAL_CONSULTANT_BUDGET.toLocaleString('es-ES')} € de Clínica Fisios.`;
  } else if (trapPicked) {
    signBlockReason =
      'Medida desproporcionada (A11): no tiene sentido gastar 1.400 € de los 2.000 € en equipamiento sobredimensionado dejando sin cubrir riesgos altos R1–R10.';
  } else if (
    accessCell.level !== 'Bajo' ||
    phishNetCell.level !== 'Bajo' ||
    contCell.level !== 'Bajo'
  ) {
    signBlockReason =
      'Aún quedan bloques de riesgo R1–R10 en nivel Alto o Medio. Combina medidas preventivas, de detección y correctivas dentro de los 2.000 € hasta dejar los 3 bloques en riesgo residual Bajo (≤ 2).';
  }

  return {
    spent,
    remaining,
    overBudget,
    hasDisproportionateChoice: trapPicked,
    disproportionateReason: trapPicked
      ? 'Regla MF0486 (A11): «proteger en proporción al riesgo y al presupuesto de la pyme». Con 2.000 € priorizamos R1–R10 reales.'
      : null,
    risks,
    canSignAcceptance: signBlockReason === null,
    signBlockReason,
  };
}

// ============================================================================
// 4. SERVER HARDENING WIZARD FOR srv-fisios (A13 · Instalar el servidor)
// ============================================================================
export interface ServerInstallDecision {
  id: string;
  stepTitle: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const SRV_FISIOS_INSTALL_DECISIONS: ServerInstallDecision[] = [
  {
    id: 'inst-gui',
    stepTitle: '1. Selección de software (Instalación mínima)',
    question: '¿Qué componentes eliges al reinstalar o bastionar Debian en srv-fisios?',
    options: [
      'Entorno de escritorio GNOME + Telnet + FTP + servidor SSH',
      'Sin entorno gráfico: solo servidor SSH y utilidades estándar del sistema (ni Telnet ni FTP)',
      'Todos los servicios de red disponibles «por si hacen falta luego»',
    ],
    correctIndex: 1,
    explanation:
      'A13: Lo que no se instala no hay que bastionarlo. Telnet (23) y FTP (21) envían contraseñas en claro y sobran; un servidor se administra por SSH sin escritorio.',
  },
  {
    id: 'inst-network',
    stepTitle: '2. Red, cortafuegos y nombre de dominio interno',
    question: '¿Cómo configuras la red y la base de datos de srv-fisios?',
    options: [
      'IP dinámica por DHCP, MariaDB en 0.0.0.0 y sin cortafuegos',
      'IP fija (192.168.1.10/24), dominio fisios.internal, actualizaciones de seguridad, cortafuegos local y BD restringida (127.0.0.1)',
      'Solo 127.0.0.1 sin puerta de enlace ni DNS para no actualizar nunca',
    ],
    correctIndex: 1,
    explanation:
      'A13/Ficha A11: Un servidor lleva IP fija, dominio .internal, parches al día, cortafuegos local y la BD cerrada para que no sea visible a toda la red.',
  },
  {
    id: 'inst-root-telemetry',
    stepTitle: '3. Cuenta root, ext4 y popularity-contest',
    question: '¿Qué combinación cumple el bastionado base del instalador Debian?',
    options: [
      'Partición ext4, dejar en blanco la contraseña de root (bloqueada + sudo) y desactivar popularity-contest',
      'Partición FAT32, contraseña root de fábrica y activar popularity-contest',
      'Partición ext4, compartir la clave de root entre los 11 empleados y desactivar SSH',
    ],
    correctIndex: 0,
    explanation:
      'A13: ext4 guarda dueño y permisos; dejar root en blanco bloquea el login directo y obliga a usar sudo (rastro nominativo); popularity-contest envía información innecesaria fuera.',
  },
  {
    id: 'inst-ssh-fingerprint',
    stepTitle: '4. Alerta de huella SSH al conectar desde Administración',
    question:
      'Al conectar con ssh tecnico@192.168.1.10 aparece «WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!». ¿Qué haces?',
    options: [
      'Borrar known_hosts y aceptar automáticamente sin preguntar',
      'Detener la conexión y verificar si srv-fisios se reinstaló o si alguien se ha interpuesto en la red (MitM)',
      'Cambiar SSH por Telnet (puerto 23) para evitar el aviso de huella',
    ],
    correctIndex: 1,
    explanation:
      'A13: Aunque puede deberse a una reinstalación legítima, también es exactamente lo que aparece ante un ataque de intermediario. Nunca se acepta sin comprobarlo ni se vuelve a Telnet.',
  },
];

export function evaluateServerInstallChoices(choices: Record<string, number>): {
  correctCount: number;
  total: number;
  allCorrect: boolean;
} {
  let correctCount = 0;
  for (const d of SRV_FISIOS_INSTALL_DECISIONS) {
    if (choices[d.id] === d.correctIndex) correctCount += 1;
  }
  return {
    correctCount,
    total: SRV_FISIOS_INSTALL_DECISIONS.length,
    allCorrect: correctCount === SRV_FISIOS_INSTALL_DECISIONS.length,
  };
}

// ============================================================================
// 5. FORENSIC LOGS LAB (R10): ATAQUE VS DESPISTE + TUBERÍAS + SUDO -I (A07 · N3)
// ============================================================================
export interface ForensicPipeResult {
  output: string;
  isError?: boolean;
  matchedQueryId?: string;
}

export function executeForensicPipeCommand(rawCmd: string): ForensicPipeResult {
  const cmd = rawCmd.trim().replace(/\s+/g, ' ');
  if (!cmd) return { output: '' };

  if (
    cmd === 'sudo journalctl -b | grep "authentication failure" | wc -l' ||
    cmd === "sudo journalctl -b | grep 'authentication failure' | wc -l" ||
    cmd === 'journalctl -b | grep "authentication failure" | wc -l'
  ) {
    return {
      output: '14',
      matchedQueryId: 'pipe-count-failures',
    };
  }

  if (
    cmd === 'sudo journalctl --since today | grep COMMAND' ||
    cmd === 'journalctl --since today | grep COMMAND'
  ) {
    return {
      output: [
        'Dec 10 09:12:04 srv-fisios sudo[2104]: tecnico : TTY=pts/0 ; PWD=/home/tecnico ; USER=root ; COMMAND=/usr/bin/systemctl status telnetd',
        'Dec 10 09:18:40 srv-fisios sudo[2189]: elena : TTY=pts/1 ; PWD=/srv/recepcion ; USER=root ; COMMAND=/bin/bash',
        'Dec 10 09:24:11 srv-fisios sudo[2240]: tecnico : TTY=pts/0 ; PWD=/home/tecnico ; USER=root ; COMMAND=/usr/bin/systemctl disable --now smbd',
      ].join('\n'),
      matchedQueryId: 'pipe-sudo-commands',
    };
  }

  if (
    cmd === 'grep -i "failed" /var/log/auth.log' ||
    cmd === 'sudo grep -i "failed" /var/log/auth.log' ||
    cmd === 'grep -i failed /var/log/auth.log'
  ) {
    return {
      output: [
        'Dec 10 08:52:10 srv-fisios sshd-session[1610]: Failed password for elena from 192.168.1.22 port 49112 ssh2',
        'Dec 10 08:52:19 srv-fisios sshd-session[1610]: Failed password for elena from 192.168.1.22 port 49112 ssh2',
        'Dec 10 08:52:28 srv-fisios sshd-session[1610]: Accepted password for elena from 192.168.1.22 port 49112 ssh2',
        'Dec 10 03:12:44 srv-fisios sshd-session[1873]: Failed password for invalid user admin from 203.0.113.45 port 51122 ssh2',
        'Dec 10 03:12:46 srv-fisios sshd-session[1874]: Failed password for invalid user root from 203.0.113.45 port 51126 ssh2',
        'Dec 10 03:12:49 srv-fisios sshd-session[1875]: Failed password for invalid user oracle from 203.0.113.45 port 51130 ssh2',
      ].join('\n'),
      matchedQueryId: 'pipe-grep-i',
    };
  }

  if (cmd.includes('grep "failed"') || cmd.includes('grep failed')) {
    return {
      output:
        '(0 resultados — Recuerda A07: grep distingue mayúsculas de minúsculas; en el log pone "Failed" con F mayúscula. Usa grep -i "failed" /var/log/auth.log)',
      isError: true,
    };
  }

  return {
    output: `Comando forense no reconocido: ${cmd}\nPrueba:\n  sudo journalctl -b | grep "authentication failure" | wc -l\n  sudo journalctl --since today | grep COMMAND\n  grep -i "failed" /var/log/auth.log`,
    isError: true,
  };
}

export interface ForensicCaseItem {
  id: string;
  snippet: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const FORENSIC_LOG_CASES: ForensicCaseItem[] = [
  {
    id: 'for-case-1',
    snippet:
      '08:52:10 Failed password for elena from 192.168.1.22 → 08:52:19 Failed → 08:52:28 Accepted password for elena from 192.168.1.22',
    question: '¿Cómo clasificas este patrón al investigar R10 (registros de Administración)?',
    options: [
      'Ataque de fuerza bruta desde Internet',
      'Despiste interno (pocos fallos desde IP privada 192.168.1.x seguidos de acceso correcto)',
      'Escalada de privilegios con sudo -i',
    ],
    correctIndex: 1,
    explanation:
      'A07: Pocos fallos desde un equipo de la red interna seguidos de un inicio de sesión válido apuntan a un despiste al teclear.',
  },
  {
    id: 'for-case-2',
    snippet:
      '03:12:44 Failed password for invalid user admin from 203.0.113.45 (y 11 intentos seguidos sobre root/oracle/test sin entrar nunca)',
    question: '¿Qué indica "invalid user" desde 203.0.113.45?',
    options: [
      'Un ataque externo probando usuarios que no existen en el servidor desde una IP pública',
      'Un error del servicio DNS interno de la clínica',
      'Un inicio de sesión normal del grupo adm',
    ],
    correctIndex: 0,
    explanation:
      'A07: Muchos fallos seguidos desde IP pública no reconocida, con cuentas inexistentes (invalid user) y sin lograr entrar, evidencian un ataque.',
  },
  {
    id: 'for-case-3',
    snippet:
      'sudo[2189]: elena : TTY=pts/1 ; PWD=/srv/recepcion ; USER=root ; COMMAND=/bin/bash (sesión interactiva tipo sudo -i)',
    question: '¿Qué limitación de auditoría tiene usar sudo -i frente a ejecutar sudo delante de cada orden?',
    options: [
      'sudo -i no pide contraseña y desactiva el cifrado SSH',
      'El registro apunta que se abrió la sesión de root, pero NO deja rastro individual de cada orden escrita dentro',
      'sudo -i borra automáticamente /var/log/auth.log al hacer exit',
    ],
    correctIndex: 1,
    explanation:
      'A06/A07: Con sudo -i se pierde la trazabilidad comando a comando; en auditoría preferimos ejecutar sudo solo en la orden puntual.',
  },
];

// ============================================================================
// 6. REMOVABLE MEDIA (FAT32 / exFAT / ext4) & USB CUSTODY CASE (R8 · A05)
// ============================================================================
export interface UsbEncryptionCase {
  id: string;
  title: string;
  scenario: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const USB_ENCRYPTION_CHALLENGES: UsbEncryptionCase[] = [
  {
    id: 'usb-fat32',
    title: 'Incidencia 1 · Copia de seguridad de 5,2 GB en USB FAT32 (R8)',
    scenario:
      'Jorge y Sara intentan copiar un volcado de historias clínicas clinica-backup.tar (5,2 GB) al pendrive de la clínica (32 GB en FAT32 con espacio libre), pero falla y los ficheros pierden sus permisos rwx.',
    options: [
      'El USB está roto físicamente y necesita un formateo rápido en FAT32',
      'FAT32 tiene un límite de 4 GB por fichero (no del tamaño del USB) y no almacena dueño ni permisos',
      'Linux nunca permite copiar ficheros de más de 4 GB a ningún USB',
    ],
    correctIndex: 1,
    explanation:
      'A05: El límite de 4 GB en FAT32 es por fichero, y ni FAT32 ni exFAT guardan dueño ni permisos.',
  },
  {
    id: 'usb-exfat',
    title: 'Incidencia 2 · «Lo paso a exFAT porque es más moderno y protege las fichas»',
    scenario:
      'Alguien del equipo propone reformatear el USB de copias en exFAT para guardar historias clínicas y que se conserven los permisos de Linux.',
    options: [
      'Correcto: exFAT es más moderno y añade permisos Linux y cifrado automático',
      'Falso: exFAT quita el límite de 4 GB, pero sigue sin guardar dueño ni permisos (más moderno no significa más protegido)',
      'Correcto, siempre que el USB solo se conecte a Windows',
    ],
    correctIndex: 1,
    explanation:
      'A05: El sistema de ficheros viaja con el disco. exFAT supera el tope de 4 GB pero tampoco guarda propietario, permisos ni journaling.',
  },
  {
    id: 'usb-luks',
    title: 'Incidencia 3 · Robo o pérdida del USB de la copia o de un disco (R8)',
    scenario:
      'Si alguien roba o se encuentra el USB de copias de Clínica Fisios (o extrae el disco ext4 con permisos 600 de srv-fisios) y lo conecta en su propio equipo donde él es root/administrador...',
    options: [
      'Los permisos 600 de ext4 le impiden leer los ficheros aunque sea root en su equipo',
      'Los permisos no protegen fuera del SO original; solo la custodia física bajo llave + cifrado completo (LUKS/BitLocker) impiden leer los datos de salud',
      'Windows no entiende ext4, así que el disco es completamente seguro sin cifrar',
    ],
    correctIndex: 1,
    explanation:
      'A05/R8: Los permisos solo los aplica el SO en marcha. Cifrar protege la confidencialidad si se pierde o roba el USB (aunque no evita perder los datos si no hay otra copia).',
  },
];

// ============================================================================
// 7. SME CLIENT MYTHS REBUTTAL (A03-A14 · Real Clínica Fisios Staff)
// ============================================================================
export interface ClientMythItem {
  id: string;
  npcId: NpcId;
  speaker: string;
  syllabusRef: string;
  mythQuote: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const CLIENT_MYTHS: ClientMythItem[] = [
  {
    id: 'myth-lucia-todo',
    npcId: 'lucia',
    speaker: 'Lucía (Recepción · mañana)',
    syllabusRef: 'A06 · R1 · R3',
    mythQuote:
      '«En recepción Pablo y yo usamos la misma cuenta con el pósit y dejamos la carpeta «Todo» en 777 para que no dé problemas.»',
    options: [
      'Buena idea si confiamos en las once personas de la clínica.',
      'Rompe el mínimo privilegio y la trazabilidad: sin cuentas individuales no se sabe quién hizo qué, y 777/«Todo» deja nóminas e historias abiertas a cualquiera.',
      'Con 777 solo entra el dueño y el grupo, los demás no ven nada.',
    ],
    correctIndex: 1,
    explanation:
      'A06/R1/R3: La confianza no es una salvaguarda. Cada empleado necesita su cuenta (Lucía y Pablo aparte) y las carpetas compartidas se limitan por puesto (770).',
  },
  {
    id: 'myth-elena-snapshot',
    npcId: 'elena',
    speaker: 'Elena (Administración · viernes teletrabajo)',
    syllabusRef: 'A03 · A11',
    mythQuote:
      '«Si en tu laboratorio haces una instantánea de VirtualBox cada viernes —o abrimos el puerto RDP 3389 del router para entrar desde casa—, ya vamos cubiertos.»',
    options: [
      'Dos errores críticos: una instantánea depende del disco base y no es copia 3-2-1; y para teletrabajar el viernes se usa VPN cifrada, nunca RDP 3389 expuesto a Internet.',
      'Exacto, una instantánea sustituye a las copias externas y el puerto 3389 es el más seguro de Internet.',
      'Solo falla si la máquina virtual está apagada al tomar la instantánea.',
    ],
    correctIndex: 0,
    explanation:
      'A03/A08/A11: Las instantáneas no sustituyen copias 3-2-1 y el puerto 3389 es objetivo directo de atacantes; Elena debe entrar por VPN cifrada.',
  },
  {
    id: 'myth-jorge-vpn',
    npcId: 'jorge',
    speaker: 'Jorge (Fisioterapeuta)',
    syllabusRef: 'A11 · 486.1.3',
    mythQuote:
      '«Si ponemos una VPN comercial gratuita en los PC de consulta ya somos anónimos y el antimalware contra correos trampa sobra.»',
    options: [
      'Correcto: la VPN bloquea phishing y oculta la identidad ante cualquier web.',
      'Falso: una VPN cifra el trayecto, pero no hace anónimo (cambia en quién confías: el proveedor VPN ve tu tráfico) ni frena correos phishing o equipos ya infectados.',
      'Una VPN solo funciona si el router usa claves de fábrica.',
    ],
    correctIndex: 1,
    explanation:
      'A11: La VPN protege el trayecto (teletrabajo de Elena o Wi-Fi ajena), pero no aporta anonimato ni sustituye al antimalware ni a la formación contra R2.',
  },
  {
    id: 'myth-srv-logs',
    npcId: 'srv_fisios',
    speaker: 'Hallazgo en srv-fisios (Almacén)',
    syllabusRef: 'A14 · A07 · R10',
    mythQuote:
      '«En tres años nunca ha pasado nada raro en srv-fisios ni en el PC de administración, así que la probabilidad de ataque es casi cero y Telnet no molesta.»',
    options: [
      'Si no ha ocurrido en 3 años podemos dejar Telnet/FTP abiertos y no revisar logs.',
      '«Nunca ha pasado» no es argumento si faltan registros (R10): lo que no deja rastro no se descubre, y cada puerto abierto sin cifrar (Telnet 23, FTP 21, BD 3306) sube la probabilidad.',
      'Basta con tener la contraseña de root en un pósit guardado en el cajón.',
    ],
    correctIndex: 1,
    explanation:
      'A07/A14: Una vulnerabilidad eleva la probabilidad aunque nadie haya visto nada; sin registros de auditoría un incidente puede pasar semanas inadvertido.',
  },
  {
    id: 'myth-dc-format',
    npcId: 'dc_fisios',
    speaker: 'Hallazgo en Almacén (dc-fisios / USB)',
    syllabusRef: 'A05 · 486.6.7',
    mythQuote:
      '«Antes de tirar discos viejos o reutilizar el USB de la copia del viernes les hacemos un formateo rápido y los datos de salud quedan borrados.»',
    options: [
      'Correcto: tras un formateo rápido es imposible recuperar ninguna ficha.',
      'Falso: un formateo rápido solo crea el sistema de ficheros nuevo; los datos previos pueden recuperarse. Con datos de salud se aplica borrado seguro o destrucción física.',
      'Solo hace falta cambiarlo de NTFS a FAT32 para destruir los historiales.',
    ],
    correctIndex: 1,
    explanation:
      'A05 (486.6.7): Formatear rápido no borra de forma irreversible los datos personales. Para retirar discos o USB con fichas médicas se usa borrado seguro o destrucción.',
  },
  {
    id: 'myth-marta-seguro',
    npcId: 'marta',
    speaker: 'Marta (Directora y dueña)',
    syllabusRef: 'A14 · RGPD',
    mythQuote:
      '«Si contratamos un ciberseguro transferimos el riesgo y ya no necesitamos RAT ni respondemos ante el RGPD si se filtran historias.»',
    options: [
      'Correcto: la aseguradora asume la sanción RGPD y la responsabilidad ante los pacientes.',
      'Falso: transferir un riesgo pasa a otro parte del daño económico, pero la responsabilidad ante los pacientes y la ley (RGPD/RAT) sigue siendo siempre de Clínica Fisios.',
      'Transferir equivale a evitar el riesgo apagando la clínica.',
    ],
    correctIndex: 1,
    explanation:
      'A14: El seguro ayuda a cubrir pérdidas económicas, pero la responsabilidad legal y frente a los pacientes nunca se transfiere.',
  },
];

// ============================================================================
// 8. 4-STEP NETWORK PING DIAGNOSTIC & 2-LAYER FIREWALL (A08 & A11)
// ============================================================================
export interface NetworkDiagStepResult {
  stepIndex: number;
  command: string;
  output: string;
  status: 'ok' | 'fail';
}

export const NETWORK_DIAG_COMMANDS: NetworkDiagStepResult[] = [
  {
    stepIndex: 1,
    command: 'ping -c 3 127.0.0.1',
    output: '3 packets transmitted, 3 received, 0% packet loss — La pila de red local funciona.',
    status: 'ok',
  },
  {
    stepIndex: 2,
    command: 'ping -c 3 192.168.1.1',
    output: '3 packets transmitted, 3 received, 0% packet loss — Hay conexión con la puerta de enlace (router de la clínica).',
    status: 'ok',
  },
  {
    stepIndex: 3,
    command: 'ping -c 3 8.8.8.8',
    output: '3 packets transmitted, 3 received, 0% packet loss — Hay salida a Internet por dirección IP.',
    status: 'ok',
  },
  {
    stepIndex: 4,
    command: 'ping -c 3 www.fisios.es',
    output: 'ping: www.fisios.es: Temporary failure in name resolution',
    status: 'fail',
  },
];

export const FIREWALL_TWO_LAYER_QUESTION = {
  prompt:
    'Un paciente se conecta a la Wi-Fi única (o a la toma de red de la sala de espera, R9) y otro PC interno (192.168.1.22) intenta conectar al puerto 3306 de srv-fisios (192.168.1.10). ¿Por qué NO basta el cortafuegos del router perimetral?',
  options: [
    'Porque el router solo bloquea tráfico UDP y MariaDB usa TCP',
    'Porque el tráfico entre equipos de la misma red local no pasa por el cortafuegos perimetral; solo lo frena el cortafuegos local del propio servidor (y segmentar la Wi-Fi de pacientes)',
    'Porque el cortafuegos de red se desactiva automáticamente al usar DHCP',
  ],
  correctIndex: 1,
  explanation:
    'A11 (486.1.3): Conviene usar las dos capas (cortafuegos de red + cortafuegos local en srv-fisios) además de aislar la Wi-Fi de pacientes y desactivar tomas públicas.',
};

// ============================================================================
// 9. FULL ACCOUNT LIFECYCLE & UID 0 AUDIT (A06 · N2 · R3 & R5)
// ============================================================================
export const PASSWD_AUDIT_LINES = [
  { line: 'root:x:0:0:root:/root:/bin/bash', isRogue: false },
  { line: 'marta:x:1001:1001:Marta Directora,,,:/home/marta:/bin/bash', isRogue: false },
  { line: 'lucia:x:1002:1002:Lucia Recepcion,,,:/home/lucia:/bin/bash', isRogue: false },
  { line: 'soporte_app:x:0:1003:Soporte Programa Externo,,,:/home/soporte_app:/bin/bash', isRogue: true },
  { line: 'pablo:x:1004:1004:Pablo Recepcion,,,:/home/pablo:/bin/bash', isRogue: false },
];

export interface LifecycleQuestion {
  id: string;
  title: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ACCOUNT_LIFECYCLE_QUESTIONS: LifecycleQuestion[] = [
  {
    id: 'lc-onboard',
    title: 'Alta individual (R3) y contraseña inicial caducada',
    prompt:
      'Para quitar la cuenta compartida de recepción creas la cuenta propia de Pablo: useradd -m -c "Pablo" -G recepcion -s /bin/bash pablo y le pones contraseña inicial con passwd pablo. ¿Qué orden falta para obligarle a cambiarla al entrar por primera vez?',
    options: ['sudo passwd -e pablo', 'sudo passwd -S pablo', 'sudo usermod -L pablo'],
    correctIndex: 0,
    explanation:
      'A06: passwd -e caduca la contraseña inicial para que cada persona elija una clave propia y confidencial en su primer inicio de sesión.',
  },
  {
    id: 'lc-lock-ssh',
    title: 'Bloqueo completo de la ex-fisio (R5) frente a claves SSH',
    prompt:
      'Ya ejecutaste sudo usermod -L laura sobre la cuenta de la fisio que se fue, pero temes que aún pudiera acceder con una clave SSH autorizada. ¿Qué orden bloquea la cuenta entera?',
    options: [
      'sudo usermod -e 1 laura (poner fecha de caducidad ya pasada)',
      'chmod 644 /home/laura',
      'sudo deluser laura directamente sin revisar sus ficheros',
    ],
    correctIndex: 0,
    explanation:
      'A06/R5: -L solo bloquea la contraseña; añadir usermod -e 1 caduca la cuenta entera impidiendo cualquier otro acceso como SSH.',
  },
  {
    id: 'lc-orphan-uid',
    title: 'Riesgo de borrar la cuenta antes de decidir qué hacer con sus ficheros',
    prompt:
      'Si ejecutas sudo deluser laura (sin --remove-home) y dejas su carpeta ahí antes de dar de alta a un nuevo fisio el mes que viene, ¿qué riesgo de acceso aparece?',
    options: [
      'Linux borra los ficheros automáticamente a las 24 horas',
      'Al quedar libre el UID de laura, Linux puede asignarlo a una cuenta nueva y el nuevo usuario heredaría la propiedad de esos ficheros',
      'Ninguno, porque Linux decide los permisos por el nombre de usuario y no por el UID',
    ],
    correctIndex: 1,
    explanation:
      'A06: El sistema trabaja con números (UID/GID), no con nombres. Siempre se decide qué hacer con los ficheros antes de crear cuentas nuevas.',
  },
];

// ============================================================================
// 10. POST-AUDIT CRISIS DRILL ("RANSOMWARE LUNES 18:00") & 3-AXIS SCORECARD
// ============================================================================
export interface CrisisDrillScenario {
  id: string;
  timeLabel: string;
  headline: string;
  situation: string;
  options: {
    label: string;
    technicalDelta: number;
    riskDelta: number;
    executiveDelta: number;
    outcome: string;
  }[];
}

export const CRISIS_DRILL_EVENTS: CrisisDrillScenario[] = [
  {
    id: 'drill-1',
    timeLabel: '18:02 · Detección inicial (Turno de tarde)',
    headline: 'El PC de Recepción muestra pantalla de rescate y archivos .locked',
    situation:
      'Pablo (recepción de tarde) te llama alarmado: abrió un supuesto correo de la gestoría (R2) y sus archivos locales se están cifrando. El PC sigue conectado a la red con srv-fisios y dc-fisios.',
    options: [
      {
        label: 'Desconectar de inmediato el PC infectado de la red (aislar) sin apagarlo de golpe y revisar conexiones en srv-fisios y dc-fisios',
        technicalDelta: 25,
        riskDelta: 25,
        executiveDelta: 20,
        outcome: 'Contienes la propagación lateral hacia la carpeta «Todo» y srv-fisios y preservas evidencias.',
      },
      {
        label: 'Pagar el rescate rápido para recuperar los archivos antes de cerrar a las 21:00',
        technicalDelta: 0,
        riskDelta: 0,
        executiveDelta: 5,
        outcome: 'Error grave (A11): pagar no garantiza recuperar los ficheros ni evita que publiquen los datos de salud robados.',
      },
      {
        label: 'Cambiar los permisos de /srv/recepcion a 777 para ver si se desbloquean',
        technicalDelta: 0,
        riskDelta: 0,
        executiveDelta: 0,
        outcome: 'Error crítico: abrir 777 facilita que el ransomware cifre toda la carpeta compartida.',
      },
    ],
  },
  {
    id: 'drill-2',
    timeLabel: '18:15 · Evaluación de impacto y recuperación (R4)',
    headline: 'Marta pregunta cuánto trabajo se pierde y cuándo volvemos a dar citas',
    situation:
      'El servicio de agenda en srv-fisios debe restaurarse respetando lo que pidió Marta: agenda sin parar más de media mañana (RTO 2 h) y no perder más de 1 día de historias clínicas (RPO 24 h).',
    options: [
      {
        label: 'Restaurar desde la copia diaria cifrada y desconectada (regla 3-2-1) ya probada previamente para volver en < 2 h perdiendo ≤ 1 día',
        technicalDelta: 25,
        riskDelta: 25,
        executiveDelta: 25,
        outcome: 'Excelente: cumples el RTO (media mañana) y el RPO (≤ 1 día) porque la copia estaba desconectada del ransomware y verificada.',
      },
      {
        label: 'Confiar en el USB de la copia del viernes pasado que seguía enchufado en el almacén',
        technicalDelta: 5,
        riskDelta: 5,
        executiveDelta: 5,
        outcome: 'Fallo de continuidad (R4/A11): la copia semanal del viernes pierde varios días y, si estaba enchufada, el ransomware la cifra también.',
      },
    ],
  },
  {
    id: 'drill-3',
    timeLabel: '18:40 · Investigación forense y contención (R5 & R10)',
    headline: 'Debes saber qué ocurrió en Administración y si entraron en srv-fisios',
    situation:
      'Elena te pide comprobar si alguien accedió a nóminas o a srv-fisios aprovechando Telnet/FTP/SMB o la cuenta antigua de la ex-fisio.',
    options: [
      {
        label: 'Revisar journalctl -u ssh y sudo journalctl --since today | grep COMMAND, verificar ss -tulpn sin 23/21/445 y confirmar passwd -S laura (L)',
        technicalDelta: 25,
        riskDelta: 20,
        executiveDelta: 20,
        outcome: 'Evidencia forense sólida: documentas la línea temporal exacta del incidente (R10) y descartas puertas abiertas.',
      },
      {
        label: 'Formatear rápido el PC de recepción sin mirar registros porque ya no hace falta saber qué pasó',
        technicalDelta: 0,
        riskDelta: 5,
        executiveDelta: 5,
        outcome: 'Pierdes la trazabilidad forense y un formateo rápido ni siquiera borra de forma segura los datos de salud.',
      },
    ],
  },
  {
    id: 'drill-4',
    timeLabel: '19:05 · Cierre ejecutivo con Marta (Directora y dueña)',
    headline: 'Reunión de cierre en el Despacho de Dirección',
    situation:
      'Marta necesita saber cómo informar sobre RGPD, qué ajustar del plan de 2.000 € y si el incidente obliga a revisar el análisis de riesgos.',
    options: [
      {
        label: 'Presentar informe de impacto RGPD/RAT, activar el paso 5 del ciclo A14 (Revisar), reforzar formación antiphishing a las 11 personas y actualizar el riesgo residual',
        technicalDelta: 15,
        riskDelta: 20,
        executiveDelta: 25,
        outcome: 'Comunicación ejemplar de técnico autónomo: traduces los hechos técnicos a decisiones de negocio, RGPD y mejora continua.',
      },
      {
        label: 'Garantizar a Marta que con el antivirus actualizado el riesgo queda en cero absoluto',
        technicalDelta: 5,
        riskDelta: 0,
        executiveDelta: 5,
        outcome: 'Falso (A11/A14): la seguridad absoluta no existe y el riesgo residual nunca es cero.',
      },
    ],
  },
];

export interface CrisisDrillEvaluation {
  technical: number;
  risk: number;
  executive: number;
  overallGrade: 'SOBRESALIENTE' | 'NOTABLE' | 'APROBADO' | 'MEJORABLE';
  clinicReadinessBonuses: string[];
  clinicReadinessGaps: string[];
}

export function evaluateCrisisDrill(
  progress: ClinicProgress,
  extras: ConsultantExtras,
  chosenOptionIndices: Record<string, number>,
): CrisisDrillEvaluation {
  let technical = 0;
  let risk = 0;
  let executive = 0;

  for (const ev of CRISIS_DRILL_EVENTS) {
    const idx = chosenOptionIndices[ev.id];
    const opt = idx !== undefined ? ev.options[idx] : undefined;
    if (opt) {
      technical += opt.technicalDelta;
      risk += opt.riskDelta;
      executive += opt.executiveDelta;
    }
  }

  const bonuses: string[] = [];
  const gaps: string[] = [];

  if (progress.completedMissions.srv_fisios) {
    technical += 5;
    bonuses.push('Telnet (23), FTP (21) y SMB (445) cerrados y deshabilitados en srv-fisios (+5 Técnico).');
  } else {
    gaps.push('srv-fisios aún tenía servicios inseguros expuestos al inicio del simulacro.');
  }

  if (progress.completedMissions.lucia) {
    technical += 5;
    bonuses.push('Permisos por puesto (770), cuentas individuales (Lucía/Pablo) y ex-fisio bloqueada (+5 Técnico).');
  } else {
    gaps.push('Recepción mantenía vulnerabilidades R1/R3/R5 pendientes.');
  }

  if (progress.completedMissions.dc_fisios) {
    risk += 5;
    bonuses.push('Almacén remediado (dc-fisios): SAI (R6), reubicación lejos del termo (R7) y copia diaria probada (R4) (+5 Riesgo).');
  } else {
    gaps.push('Estación dc-fisios / Almacén (SAI, termo y prueba de restauración R4) aún sin completar.');
  }

  if (extras.budgetResidualSigned) {
    risk += 10;
    executive += 10;
    bonuses.push('Plan de 2.000 € aprobado y acta de riesgo residual firmada con Marta (+10 Riesgo / +10 Dirección).');
  } else {
    gaps.push('No se había firmado el plan presupuestado de 2.000 € ni el acta de riesgo residual.');
  }

  technical = Math.min(100, technical);
  risk = Math.min(100, risk);
  executive = Math.min(100, executive);

  const avg = Math.round((technical + risk + executive) / 3);
  const overallGrade =
    avg >= 88
      ? 'SOBRESALIENTE'
      : avg >= 72
        ? 'NOTABLE'
        : avg >= 55
          ? 'APROBADO'
          : 'MEJORABLE';

  return {
    technical,
    risk,
    executive,
    overallGrade,
    clinicReadinessBonuses: bonuses,
    clinicReadinessGaps: gaps,
  };
}

export function countDebunkedMyths(debunkedMyths: Record<string, boolean>): number {
  return CLIENT_MYTHS.filter((m) => Boolean(debunkedMyths[m.id])).length;
}
