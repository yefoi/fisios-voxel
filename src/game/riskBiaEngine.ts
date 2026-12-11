import type { ClinicProgress } from './progressStore';
import { calculateSecurityScore, countCompletedMissions } from './progressStore';
import { CLINIC_PROFILE, type NpcId } from './worldLayout';

export type RiskLevel = 'Bajo' | 'Medio' | 'Alto';

export interface ClinicThreatA14 {
  code: 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6' | 'R7' | 'R8' | 'R9' | 'R10';
  title: string;
  asset: string;
  prob: 1 | 2 | 3;
  impact: 1 | 2 | 3;
  score: number;
  level: RiskLevel;
  missionAction: string;
  npcId: NpcId;
  scaleNote?: string;
}

/**
 * Tabla 3.1 de A14 · Riesgos identificados en Clínica Fisios.
 * Escala A14 original: 1-2 Bajo (verde), 3-4 Medio (amarillo/ámbar), 6-9 Alto (rojo).
 * Nota: R7 tiene puntuación 3 (1 × 3), que en la escala original A14 corresponde a Medio (amarillo).
 */
export const CLINIC_THREATS_R1_R10: ClinicThreatA14[] = [
  {
    code: 'R1',
    title: 'Acceso indebido a «Todo» y carpetas abiertas',
    asset: 'dc-fisios (carpeta «Todo», nóminas) y /srv/recepcion',
    prob: 3,
    impact: 3,
    score: 9,
    level: 'Alto',
    missionAction: 'Permisos por puesto y grupos (770 + ACL) con Lucía',
    npcId: 'lucia',
  },
  {
    code: 'R2',
    title: 'Correo trampa (phishing)',
    asset: 'Puestos clínicos, correo externalizado y credenciales del equipo',
    prob: 3,
    impact: 3,
    score: 9,
    level: 'Alto',
    missionAction: 'Reconocer y reportar correo simulado en Consultas con Jorge',
    npcId: 'jorge',
  },
  {
    code: 'R3',
    title: 'Contraseñas robadas o adivinadas',
    asset: 'Cuentas compartidas en recepción (Lucía/Pablo) y acceso a equipos',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Cuentas individuales nominales sin pósit con Lucía',
    npcId: 'lucia',
  },
  {
    code: 'R4',
    title: 'Falla el servidor y la copia del viernes está vieja',
    asset: 'srv-fisios (agenda, historias clínicas, facturación)',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Restaurar historias de prueba y pasar a copias diarias/3-2-1 en dc-fisios',
    npcId: 'dc_fisios',
  },
  {
    code: 'R5',
    title: 'Cuenta activa de una fisio que se fue',
    asset: 'dc-fisios / srv-fisios (cuenta heredada sin dar de baja)',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Desactivar y bloquear la cuenta (usermod -L / -e 1) con Lucía',
    npcId: 'lucia',
  },
  {
    code: 'R6',
    title: 'Corte de luz en el almacén sin SAI',
    asset: 'srv-fisios y dc-fisios (corrupción de BD y parada de agenda)',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Instalar SAI para apagado ordenado (protege D e I) en Almacén',
    npcId: 'dc_fisios',
  },
  {
    code: 'R7',
    title: 'Inundación o incendio en el almacén',
    asset: 'srv-fisios y dc-fisios bajo la ventana y junto al termo',
    prob: 1,
    impact: 3,
    score: 3,
    level: 'Medio',
    missionAction: 'Sacar servidores de bajo la ventana y junto al termo + detector/extintor',
    npcId: 'dc_fisios',
    scaleNote: 'Escala A14: 1×3 = 3 → Medio (amarillo).',
  },
  {
    code: 'R8',
    title: 'Robo o pérdida del USB de la copia',
    asset: 'Memoria USB con copias de historias clínicas y nóminas (FAT32 sin cifrar)',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Custodia física del USB + cifrado completo (LUKS/BitLocker)',
    npcId: 'jorge',
  },
  {
    code: 'R9',
    title: 'Acceso indebido al router y red de pacientes',
    asset: 'Router con claves de fábrica, Wi-Fi única y toma de red en sala de espera',
    prob: 2,
    impact: 2,
    score: 4,
    level: 'Medio',
    missionAction: 'Separar Wi-Fi de pacientes, cambiar claves de fábrica y desactivar toma de espera',
    npcId: 'dc_fisios',
  },
  {
    code: 'R10',
    title: 'Falta de registro en el PC de administración',
    asset: 'PC de Elena (Administración) y registros de auditoría en srv-fisios',
    prob: 2,
    impact: 3,
    score: 6,
    level: 'Alto',
    missionAction: 'Activar trazabilidad y hallar pistas de incidente en logs (Elena / srv-fisios)',
    npcId: 'elena',
  },
];

export interface RiskScenarioItem {
  id: string;
  asset: string;
  threat: string;
  expectedProb: 1 | 2 | 3;
  expectedImpact: 1 | 2 | 3;
  expectedLevel: RiskLevel;
  rationale: string;
}

export interface BiaProcessRow {
  id: string;
  processName: string;
  systems: string;
  rtoLabel: string;
  rtoHours: number;
  rpoLabel: string;
  rpoHours: number;
  confidentiality: RiskLevel;
  integrity: RiskLevel;
  availability: RiskLevel;
}

export interface ConsultantFinding {
  id: string;
  npcId: NpcId;
  area: string;
  syllabusRef: string;
  threatsRef: string;
  initialSeverity: 'CRÍTICO' | 'ALTO';
  vulnerability: string;
  remediation: string;
  verificationEvidence: string;
}

export const RISK_HEATMAP_SCENARIOS: RiskScenarioItem[] = [
  {
    id: 'risk-r1-todo',
    asset: 'R1 · Carpeta compartida «Todo» (dc-fisios) y /srv/recepcion',
    threat: 'Acceso indebido a «Todo», nóminas y carpetas abiertas 777 sin separación por puesto',
    expectedProb: 3,
    expectedImpact: 3,
    expectedLevel: 'Alto',
    rationale:
      'R1: Probabilidad Alta (3, ya está abierto hoy) × Impacto Alto (3, datos de salud y nóminas) = 9 (ALTO · rojo).',
  },
  {
    id: 'risk-r4-backup',
    asset: 'R4 · srv-fisios (agenda, historias clínicas y facturación)',
    threat: 'Falla el servidor y la única copia es la del viernes pasado (vieja y sin probar)',
    expectedProb: 2,
    expectedImpact: 3,
    expectedLevel: 'Alto',
    rationale:
      'R4: Probabilidad Media (2) × Impacto Alto (3, incumple el límite de 1 día de historias y media mañana de agenda) = 6 (ALTO · rojo).',
  },
  {
    id: 'risk-r7-almacen',
    asset: 'R7 · Almacén (srv-fisios y dc-fisios bajo ventana y junto al termo)',
    threat: 'Inundación por fuga del termo o incendio en el almacén',
    expectedProb: 1,
    expectedImpact: 3,
    expectedLevel: 'Medio',
    rationale:
      'R7: Probabilidad Baja (1) × Impacto Alto (3) = 3. En la escala original de A14 (1-2 Bajo, 3-4 Medio, 6-9 Alto), un 3 es MEDIO (amarillo).',
  },
];

export const CLINIC_BIA_PROCESSES: BiaProcessRow[] = [
  {
    id: 'bia-citas',
    processName: 'Agenda y citas (Lucía / Pablo)',
    systems: 'PC recepción, app gestión, srv-fisios',
    rtoLabel: '2 horas (media mañana)',
    rtoHours: 2,
    rpoLabel: '24 horas (1 día)',
    rpoHours: 24,
    confidentiality: 'Medio',
    integrity: 'Medio',
    availability: 'Alto',
  },
  {
    id: 'bia-historias',
    processName: 'Historias clínicas y escaneos (7 fisios + Marta)',
    systems: 'PC consultas, portátil Marta, MariaDB, srv-fisios',
    rtoLabel: '4 horas',
    rtoHours: 4,
    rpoLabel: '24 horas (≤ 1 día)',
    rpoHours: 24,
    confidentiality: 'Alto',
    integrity: 'Alto',
    availability: 'Medio',
  },
  {
    id: 'bia-admin',
    processName: 'Facturación, nóminas y teletrabajo viernes (Elena)',
    systems: 'PC administración, gestoría, srv-fisios, dc-fisios',
    rtoLabel: '24 horas (1 día)',
    rtoHours: 24,
    rpoLabel: '24 horas (1 día)',
    rpoHours: 24,
    confidentiality: 'Alto',
    integrity: 'Alto',
    availability: 'Medio',
  },
];

export const CONSULTANT_FINDINGS: ConsultantFinding[] = [
  {
    id: 'find-recepcion',
    npcId: 'lucia',
    area: 'Recepción y Sala de Espera (Lucía / Pablo)',
    syllabusRef: 'A06 · N2 · A14',
    threatsRef: 'R1, R3, R5, R9',
    initialSeverity: 'CRÍTICO',
    vulnerability:
      'Cuenta compartida con pósit en recepción (R3), carpeta «Todo» y /srv/recepcion en 777 (R1), cuenta activa de fisio que se fue (R5) y toma de red/Wi-Fi única en sala de espera (R9).',
    remediation:
      'Cuentas nominales para Lucía y Pablo, permisos por puesto 770 root:recepcion, bloqueo de ex-fisio (usermod -L / -e 1), ACLs con setfacl y aislamiento de sala de espera.',
    verificationEvidence: 'ls -ld /srv/recepcion (drwxrwx---), passwd -S laura (L) y auditoría UID 0 limpia.',
  },
  {
    id: 'find-fisio',
    npcId: 'jorge',
    area: 'Consultas de Fisioterapia (Jorge + 6 fisios)',
    syllabusRef: 'A05 · A11 · RGPD',
    threatsRef: 'R2, R8',
    initialSeverity: 'ALTO',
    vulnerability:
      'Correos trampa de phishing contra el personal (R2), sesiones abiertas al pasar a camilla y uso de USB en FAT32 sin cifrar ni custodiar (R8).',
    remediation:
      'Triaje y reporte de correos trampa, bloqueo de pantalla obligatorio, custodia física y cifrado completo del USB (LUKS/BitLocker).',
    verificationEvidence: 'Triaje antiphishing (R2) y custodia/cifrado USB (R8) validados.',
  },
  {
    id: 'find-admin',
    npcId: 'elena',
    area: 'Administración y Lab Autónomo (Elena · teletrabajo viernes)',
    syllabusRef: 'A03–A05 · A07 · A11',
    threatsRef: 'R10 + Teletrabajo VPN',
    initialSeverity: 'ALTO',
    vulnerability:
      'Falta de registros de actividad en el PC de administración (R10), necesidad de acceso remoto seguro los viernes para Elena (VPN sin exponer RDP) y preparación del banco de pruebas autónomo sin verificar SHA-256.',
    remediation:
      'Acceso los viernes por VPN cifrada (nunca RDP 3389 abierto), revisión de trazas de incidentes, verificación SHA-256 (64 hex), Red NAT en VirtualBox y comandos Bash N1.',
    verificationEvidence: 'sha256sum debian-12-fisios.iso verificado, teletrabajo VPN y Bash N1 validados.',
  },
  {
    id: 'find-srv-fisios',
    npcId: 'srv_fisios',
    area: 'Almacén · Servidor Linux srv-fisios (Estación Autónoma)',
    syllabusRef: 'A07–A08 · A13',
    threatsRef: 'R10 + Telnet/FTP/BD/Cortafuegos',
    initialSeverity: 'CRÍTICO',
    vulnerability:
      'Telnet (23) activo, FTP (21) sin cifrar, SMB (445) y MariaDB (3306) visibles a toda la red en 0.0.0.0, servidor sin actualizar y sin cortafuegos local.',
    remediation:
      'Parar y deshabilitar servicios inseguros (systemctl disable --now telnetd/vsftpd/smbd), restringir BD a 127.0.0.1, activar cortafuegos de 2 capas, actualizar Debian e investigar logs (journalctl/adm).',
    verificationEvidence: 'sudo ss -tulpn sin 23/21/445, root bloqueado (L) y forense R10 resuelto.',
  },
  {
    id: 'find-dc-fisios',
    npcId: 'dc_fisios',
    area: 'Almacén · Servidor Windows dc-fisios, SAI y Termo (Estación Autónoma)',
    syllabusRef: 'A03 · A05 · A11–A12',
    threatsRef: 'R4, R6, R7, R8, R9',
    initialSeverity: 'CRÍTICO',
    vulnerability:
      'Servidores colocados bajo la ventana y junto al termo (R7) sin SAI (R6), copia del viernes vieja sin probar restauración (R4), USB sin custodia (R8), router con claves de fábrica y Wi-Fi única (R9).',
    remediation:
      'Instalar SAI (D+I), reubicar racks lejos de ventana y termo, implantar copias diarias 3-2-1 desconectadas con prueba de restauración de historias, separar Wi-Fi de pacientes y cambiar claves de fábrica.',
    verificationEvidence: 'Restauración de prueba (R4), SAI (R6), reubicación termo/ventana (R7) y Wi-Fi separada (R9).',
  },
  {
    id: 'find-direccion',
    npcId: 'marta',
    area: 'Despacho de Dirección (Marta · Dueña, Directora y Fisio)',
    syllabusRef: 'A11–A14 · RGPD',
    threatsRef: 'Tabla R1–R10 · Sin RAT · 2.000 €',
    initialSeverity: 'ALTO',
    vulnerability:
      'Clínica sin Registro de Actividades de Tratamiento (RAT) ni análisis de riesgos formal, sin BIA documentado y con presupuesto limitado a 2.000 €.',
    remediation:
      'Matriz de impacto (BIA: RTO 2h agenda / RPO ≤ 1 día historias), Tabla R1–R10 en mapa de calor A14, asignación de los 2.000 € con aceptación de riesgo residual > 0, simulacro ransomware y examen MF0486.',
    verificationEvidence: 'Plan P/D/C, BIA aprobado, presupuesto 2.000 € firmado y examen final superado.',
  },
];

export function evaluateRiskCell(prob: 1 | 2 | 3, impact: 1 | 2 | 3): {
  score: number;
  level: RiskLevel;
} {
  const score = prob * impact;
  if (score >= 6) return { score, level: 'Alto' };
  if (score >= 3) return { score, level: 'Medio' };
  return { score, level: 'Bajo' };
}

/**
 * BIA Server Inheritance Rule (MF0486 A12):
 * A server supporting multiple business processes inherits the SHORTEST (most demanding)
 * RTO and RPO independently across all processes it supports.
 */
export function computeServerInheritedBia(processes: BiaProcessRow[] = CLINIC_BIA_PROCESSES): {
  inheritedRtoHours: number;
  inheritedRpoHours: number;
} {
  const inheritedRtoHours = Math.min(...processes.map((p) => p.rtoHours));
  const inheritedRpoHours = Math.min(...processes.map((p) => p.rpoHours));
  return { inheritedRtoHours, inheritedRpoHours };
}

export function getClinicGlobalRiskPosture(progress: ClinicProgress): {
  label: 'CRÍTICO' | 'ALTO' | 'MEDIO' | 'CONTROLADO';
  summary: string;
} {
  const done = countCompletedMissions(progress);
  if (done === 0) {
    return {
      label: 'CRÍTICO',
      summary:
        'Exposición crítica: carpeta «Todo» abierta, Telnet/FTP/BD expuestos en srv-fisios, sin SAI junto al termo y copia semanal vieja.',
    };
  }
  if (done <= 2) {
    return {
      label: 'ALTO',
      summary:
        'Auditoría en marcha: persisten riesgos altos (R1–R10) en servidores del almacén, puestos o gobierno RGPD.',
    };
  }
  if (done < 6) {
    return {
      label: 'MEDIO',
      summary:
        'Controles avanzados: completa las estaciones restantes y cierra el plan de 2.000 € con Marta.',
    };
  }
  return {
    label: 'CONTROLADO',
    summary:
      'Riesgo residual aceptado por Dirección: los 10 riesgos A14 (R1–R10), BIA y bastionado de Clínica Fisios están bajo control.',
  };
}

export function buildConsultantAuditReport(progress: ClinicProgress): string {
  const score = calculateSecurityScore(progress);
  const posture = getClinicGlobalRiskPosture(progress);
  const bia = computeServerInheritedBia();
  const dateStr = new Date().toISOString().slice(0, 10);

  const lines: string[] = [
    '========================================================================',
    '  INFORME EJECUTIVO DE AUDITORÍA DE CIBERSEGURIDAD · CLÍNICA FISIOS',
    `  Sede: ${CLINIC_PROFILE.city} · Horario: ${CLINIC_PROFILE.schedule} · Plantilla: ${CLINIC_PROFILE.staffCount} personas`,
    '  Referencia Formativa: MF0486 (Ficha A11 · BIA A12 · Bastionado A13 · Tabla 3.1 A14)',
    `  Presupuesto aprobado por Dirección (Marta): ${CLINIC_PROFILE.budgetEuros.toLocaleString('es-ES')} €`,
    `  Fecha de emisión: ${dateStr}`,
    '========================================================================',
    '',
    `Nivel de Riesgo Global: ${posture.label}`,
    `Puntuación de Seguridad de la Clínica: ${score}%`,
    `Áreas Auditadas: ${countCompletedMissions(progress)}/6`,
    `Examen Final MF0486: ${progress.examBestGrade !== null ? `${progress.examBestGrade}/10` : 'Pendiente'}`,
    '',
    '--- RESUMEN EJECUTIVO ---',
    posture.summary,
    '',
    '--- REQUISITOS DE DIRECCIÓN (MARTA) Y BIA HEREDADO (srv-fisios) ---',
    `- RTO heredado (más exigente): ${bia.inheritedRtoHours} horas (Agenda sin parar más de media mañana)`,
    `- RPO heredado (más exigente): ${bia.inheritedRpoHours} horas (No perder más de 1 día de historias clínicas)`,
    '- Brecha detectada (R4): La copia semanal del viernes está vieja (pierde hasta 5 días) y no se ha probado a restaurar.',
    '- Teletrabajo viernes (Elena): Acceso remoto mediante VPN cifrada sin publicar RDP (3389).',
    '- RGPD: Datos de salud (categoría especial); se incorpora RAT y análisis de riesgos formal.',
    '',
    '--- TABLA 3.1 DE A14 · ESTADO DE RIESGOS R1–R10 ---',
  ];

  for (const r of CLINIC_THREATS_R1_R10) {
    const done = progress.completedMissions[r.npcId];
    lines.push(
      `[${done ? 'TRATADO' : 'ABIERTO'}] ${r.code} (${r.score} · ${r.level.toUpperCase()}): ${r.title} -> ${r.missionAction}`,
    );
  }

  lines.push('', '--- HALLAZGOS POR ÁREA Y EVIDENCIAS ---');
  for (const f of CONSULTANT_FINDINGS) {
    const remediated = progress.completedMissions[f.npcId];
    lines.push(
      `[${remediated ? 'REMEDIADO' : `PENDIENTE · ${f.initialSeverity}`}] ${f.area} (${f.syllabusRef} · ${f.threatsRef})`,
      `  Hallazgo:  ${f.vulnerability}`,
      `  Medida:    ${f.remediation}`,
      `  Evidencia: ${f.verificationEvidence}`,
      '',
    );
  }

  const extras = progress.consultantExtras;
  const debunkedCount = Object.values(extras.debunkedMyths).filter(Boolean).length;

  lines.push(
    '--- MÓDULOS DE CONSULTORÍA COMPLETADOS (MF0486 A03–A14) ---',
    `- Triaje antiphishing (R2) y puesto clínico RGPD: ${extras.phishingTriageSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Custodia y cifrado USB FAT32/exFAT -> LUKS/BitLocker (R8): ${extras.usbEncryptionSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Almacén dc-fisios: SAI (R6), Termo/Ventana (R7), Copia/Restauración (R4) y Wi-Fi (R9): ${extras.continuityAuditSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Bastionado instalación mínima srv-fisios (A13): ${extras.serverInstallHardened ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Forense de logs (R10), Ataque vs Despiste y sudo -i (A07): ${extras.forensicLogsSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Diagnóstico de red 4 pasos (ping/DNS) y Cortafuegos 2 capas (A08/A11): ${extras.networkDiagSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Ciclo de vida de cuentas, baja de ex-fisio (-e 1, R5) y auditoría UID 0 (A06): ${extras.accountLifecycleSolved ? 'COMPLETADO' : 'PENDIENTE'}`,
    `- Mitos de ciberseguridad en pyme rebatidos: ${debunkedCount}/6`,
    `- Plan de 2.000 € proporcionado y Acta de Riesgo Residual (A11/A14): ${extras.budgetResidualSigned ? 'FIRMADA POR MARTA' : 'PENDIENTE'}`,
    '',
  );

  if (extras.crisisScores) {
    lines.push(
      '--- SIMULACRO DE CRISIS POST-AUDITORÍA (RANSOMWARE LUNES 18:00) ---',
      `- Calificación Global: ${extras.crisisScores.overallGrade}`,
      `- Criterio Técnico: ${extras.crisisScores.technical}/100`,
      `- Gestión de Riesgos: ${extras.crisisScores.risk}/100`,
      `- Comunicación a Dirección (Marta): ${extras.crisisScores.executive}/100`,
      '',
    );
  }

  lines.push(
    '========================================================================',
    'Emitido por el Técnico Autónomo de Ciberseguridad · Clínica Fisios Voxel',
  );
  return lines.join('\n');
}
