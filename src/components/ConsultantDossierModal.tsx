import { useState } from 'react';
import {
  ClipboardCheck,
  X,
  FileDown,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Server,
  BookOpen,
  Award,
  Users,
  ShieldAlert,
  Printer,
} from 'lucide-react';
import {
  CLINIC_PROFILE,
  CLINIC_STAFF_ROSTER,
  type NpcId,
} from '../game/worldLayout';
import {
  calculateSecurityScore,
  countCompletedMissions,
  type ClinicProgress,
} from '../game/progressStore';
import {
  CLINIC_THREATS_R1_R10,
  CONSULTANT_FINDINGS,
  computeServerInheritedBia,
  getClinicGlobalRiskPosture,
} from '../game/riskBiaEngine';
import {
  CLIENT_MYTHS,
  countDebunkedMyths,
  getConsultationPhaseStatus,
} from '../game/consultantSimEngine';
import { isWarehousePhysicalComplete } from '../game/advancedLabsEngine';

interface ConsultantDossierModalProps {
  progress: ClinicProgress;
  onJumpToRoom: (npcId: NpcId) => void;
  onOpenManual: (npcFilter?: NpcId | 'all') => void;
  onDownloadReport: () => void;
  onDownloadPrintableHtml: () => void;
  onClose: () => void;
}

function getPostureBadgeClasses(label: 'CRÍTICO' | 'ALTO' | 'MEDIO' | 'CONTROLADO'): string {
  switch (label) {
    case 'CRÍTICO':
      return 'bg-rose-500/15 border-rose-400/50 text-rose-300';
    case 'ALTO':
      return 'bg-orange-500/15 border-orange-400/50 text-orange-300';
    case 'MEDIO':
      return 'bg-amber-500/15 border-amber-400/50 text-amber-300';
    case 'CONTROLADO':
      return 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300';
  }
}

export function ConsultantDossierModal({
  progress,
  onJumpToRoom,
  onOpenManual,
  onDownloadReport,
  onDownloadPrintableHtml,
  onClose,
}: ConsultantDossierModalProps) {
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const completedCount = countCompletedMissions(progress);
  const securityScore = calculateSecurityScore(progress);
  const posture = getClinicGlobalRiskPosture(progress);
  const bia = computeServerInheritedBia();
  const phases = getConsultationPhaseStatus(progress);
  const extras = progress.consultantExtras;
  const debunkedCount = countDebunkedMyths(extras.debunkedMyths);

  const handleDownloadClick = () => {
    onDownloadReport();
    setDownloadedNotice('Informe exportado: informe-auditoria-clinica-fisios.txt');
  };

  const handleDownloadHtmlClick = () => {
    onDownloadPrintableHtml();
    setDownloadedNotice('Informe imprimible exportado: informe-ejecutivo-clinica-fisios.html');
  };

  const advancedChips = [
    { label: `Mitos pyme (${debunkedCount}/${CLIENT_MYTHS.length})`, done: debunkedCount === CLIENT_MYTHS.length, npc: 'marta' as NpcId },
    { label: 'Permisos, R1/R3/R5 & UID 0 (A06)', done: extras.accountLifecycleSolved, npc: 'lucia' as NpcId },
    { label: 'Phishing R2 & USB R8 (A11/A05)', done: extras.phishingTriageSolved && extras.usbEncryptionSolved, npc: 'jorge' as NpcId },
    { label: 'Ronda 7 Fisios & Portátil Marta', done: extras.staffAwarenessSolved, npc: 'jorge' as NpcId },
    { label: 'Forense R10 Elena (viernes)', done: extras.elenaR10Solved, npc: 'elena' as NpcId },
    { label: 'Terceros y Proveedores (A11)', done: extras.thirdPartyAudited, npc: 'elena' as NpcId },
    { label: 'Bastionado vivo MariaDB/UFW/APT', done: extras.srvHardeningLiveSolved, npc: 'srv_fisios' as NpcId },
    { label: 'Router R9 & Wi-Fi aislada (ping)', done: extras.routerIsolated, npc: 'dc_fisios' as NpcId },
    { label: 'Simulacro Restauración R4 (RTO/RPO)', done: extras.restoreDrillSolved, npc: 'dc_fisios' as NpcId },
    { label: 'Almacén 3D: SAI/Termo/Caja fuerte', done: isWarehousePhysicalComplete(extras.warehousePhysical), npc: 'dc_fisios' as NpcId },
    { label: 'RAT & RGPD (A11)', done: extras.ratCompleted, npc: 'marta' as NpcId },
    { label: 'Revisión Mes 6 · PDCA (A14)', done: extras.month6ReviewSolved, npc: 'marta' as NpcId },
    { label: 'Presupuesto 2.000 € & Residual', done: extras.budgetResidualSigned, npc: 'marta' as NpcId },
    { label: 'Simulacro Crisis 18:00', done: extras.crisisDrillCompleted, npc: 'marta' as NpcId },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-modal-title"
      data-testid="consultant-dossier-modal"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700/90 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#09101d] border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-400/40 text-teal-300 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-teal-400 font-semibold tracking-wide">
                SIMULADOR DE CONSULTORÍA · MF0486
              </div>
              <h2
                id="dossier-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-white leading-tight"
              >
                Expediente de Auditoría · Clínica Fisios
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Flujo metodológico A11 (Impacto → Riesgos → Plan), evidencias por sala y cuadro de mando del consultor.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenManual('all')}
              className="px-3 py-2 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Manual MF0486</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Expediente de Auditoría"
              className="w-9 h-9 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Executive KPI Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
              <div className="text-[11px] font-mono text-slate-400">Riesgo Global</div>
              <div
                data-testid="dossier-risk-posture"
                className={`inline-flex items-center mt-1.5 px-2.5 py-0.5 rounded-md border text-xs font-mono font-bold ${getPostureBadgeClasses(posture.label)}`}
              >
                {posture.label}
              </div>
            </div>

            <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
              <div className="text-[11px] font-mono text-slate-400">Seguridad Clínica</div>
              <div className="text-xl font-mono font-bold text-teal-300 tabular-nums mt-0.5">
                {securityScore}%
              </div>
            </div>

            <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
              <div className="text-[11px] font-mono text-slate-400">Salas Auditadas</div>
              <div className="text-xl font-mono font-bold text-white tabular-nums mt-0.5">
                {completedCount}/6
              </div>
            </div>

            <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
              <div className="text-[11px] font-mono text-slate-400">Examen MF0486</div>
              <div className="text-xl font-mono font-bold text-amber-300 tabular-nums mt-0.5">
                {progress.examBestGrade !== null ? `${progress.examBestGrade}/10` : 'Pendiente'}
              </div>
            </div>
          </div>

          {/* A11 3-Phase Consulting Methodology Stepper */}
          <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-teal-400">
              Metodología del Consultor (A11 · Analizar antes de proteger)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {phases.map((step) => (
                <div
                  key={step.phaseNumber}
                  className={`rounded-lg border p-3 space-y-1 ${
                    step.completed
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-slate-900/80 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{step.title}</span>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        step.completed ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {step.completed ? '✓ OK' : step.syllabusRef}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{step.question}</p>
                  <p className="text-[11px] text-slate-200 leading-snug pt-0.5">{step.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Crisis Drill 3-Axis Consultant Scorecard (when completed) */}
          {extras.crisisScores && (
            <section className="rounded-xl bg-emerald-950/25 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Award className="w-7 h-7 text-emerald-400 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-[11px] font-mono text-emerald-300 font-bold">
                    SIMULACRO DE CRISIS SUPERADO · {extras.crisisScores.overallGrade}
                  </div>
                  <div className="text-xs text-slate-300">
                    Evaluación ejecutiva del consultor tras incidente Ransomware 18:00
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 font-mono text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-sky-300">
                  Técnico: <strong>{extras.crisisScores.technical}/100</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-amber-300">
                  Riesgos: <strong>{extras.crisisScores.risk}/100</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-emerald-300">
                  Dirección: <strong>{extras.crisisScores.executive}/100</strong>
                </span>
              </div>
            </section>
          )}

          {/* Executive Summary + BIA Inheritance Banner + Advanced Consultant Modules */}
          <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 p-3.5 space-y-2.5">
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              <span className="font-mono font-semibold text-teal-300 mr-1.5">Diagnóstico:</span>
              {posture.summary}
            </p>
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-slate-300">
              <span className="inline-flex items-center gap-1.5 text-sky-300 font-semibold">
                <Server className="w-3.5 h-3.5" aria-hidden="true" />
                BIA srv-fisios:
              </span>
              <span>
                RTO heredado: <strong className="text-white">{bia.inheritedRtoHours}h</strong> (Media mañana · Agenda)
              </span>
              <span>
                RPO heredado: <strong className="text-white">{bia.inheritedRpoHours}h</strong> (≤ 1 día · Historias)
              </span>
              <span className="text-amber-300">Presupuesto: 2.000 € · Sin RAT inicial</span>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-1.5">
              {advancedChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onJumpToRoom(chip.npc)}
                  className={`px-2 py-1 rounded-md border text-[11px] font-mono transition cursor-pointer ${
                    chip.done
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {chip.done ? '✓ ' : '○ '}
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {/* Ficha A11: Official Clínica Fisios Profile & 11-Person Roster */}
          <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
                <Users className="w-4 h-4" aria-hidden="true" />
                <span>Ficha Clínica Fisios (A11 · {CLINIC_PROFILE.city} · {CLINIC_PROFILE.schedule})</span>
              </div>
              <span className="text-[11px] font-mono text-amber-300 font-semibold">
                Plantilla real: {CLINIC_STAFF_ROSTER.length} personas · Presupuesto: {CLINIC_PROFILE.budgetEuros.toLocaleString('es-ES')} €
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 space-y-2">
                <div className="font-mono text-[11px] font-semibold text-teal-300">
                  Plantilla (11 personas — sin informático interno)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
                  {CLINIC_STAFF_ROSTER.map((person) => (
                    <div key={person.name} className="text-slate-300">
                      <span className="font-semibold text-white">{person.name}:</span> {person.role}
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 border-t border-slate-800 text-[11px] text-slate-400">
                  <strong className="text-slate-300">Externos: </strong>
                  {CLINIC_PROFILE.externalProviders.join(' · ')}.
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 space-y-2">
                <div className="font-mono text-[11px] font-semibold text-amber-300">
                  Inventario y Mandatos de Marta
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  {CLINIC_PROFILE.inventory.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
                <div className="pt-1.5 border-t border-slate-800 text-[11px] text-emerald-300/90 space-y-0.5">
                  {CLINIC_PROFILE.directorMandates.map((m) => (
                    <div key={m}>✓ {m}</div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Tabla 3.1 de A14: R1–R10 Threat Matrix with Original A14 Color Scale */}
          <section
            data-testid="dossier-threats-table"
            className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-rose-400">
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>Tabla 3.1 de A14 · Mapa de Amenazas R1–R10</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Escala A14: 1–2 Bajo (verde) · 3–4 Medio (amarillo) · 6–9 Alto (rojo)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {CLINIC_THREATS_R1_R10.map((threat) => {
                const treated = progress.completedMissions[threat.npcId];
                const scoreBadgeClass =
                  threat.level === 'Alto'
                    ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                    : threat.level === 'Medio'
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300';
                return (
                  <button
                    key={threat.code}
                    type="button"
                    onClick={() => onJumpToRoom(threat.npcId)}
                    className={`rounded-lg border px-3 py-2 text-left transition flex items-start justify-between gap-2.5 cursor-pointer ${
                      treated
                        ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-400/60'
                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-white">{threat.code}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${scoreBadgeClass}`}
                        >
                          {threat.score} · {threat.level}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-200 truncate">
                          {threat.title}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {threat.missionAction}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold shrink-0 mt-0.5 ${
                        treated ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {treated ? '✓ TRATADO' : 'ABIERTO →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 6 Clinic Audit Findings */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
              Registro de Hallazgos por Área ({completedCount}/6 remediados)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CONSULTANT_FINDINGS.map((finding) => {
                const remediated = progress.completedMissions[finding.npcId];
                return (
                  <div
                    key={finding.id}
                    data-testid={`finding-card-${finding.npcId}`}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      remediated
                        ? 'bg-emerald-950/20 border-emerald-500/35'
                        : 'bg-[#09101d] border-slate-800'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {finding.syllabusRef}
                          </div>
                          <h4 className="text-sm font-bold text-white leading-snug">
                            {finding.area}
                          </h4>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${
                            remediated
                              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                              : finding.initialSeverity === 'CRÍTICO'
                                ? 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                                : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                          }`}
                        >
                          {remediated ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              REMEDIADO
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                              PENDIENTE · {finding.initialSeverity}
                            </>
                          )}
                        </span>
                      </div>

                      <div className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-slate-400 font-semibold">Hallazgo: </span>
                        {finding.vulnerability}
                      </div>

                      <div className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-teal-300 font-semibold">Medida: </span>
                        {finding.remediation}
                      </div>

                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 text-[11px] font-mono text-slate-300">
                        <span className="text-slate-500">Evidencia: </span>
                        {finding.verificationEvidence}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenManual(finding.npcId)}
                        className="text-[11px] font-mono text-sky-400 hover:text-sky-300 underline cursor-pointer"
                      >
                        Ver apuntes ({finding.syllabusRef})
                      </button>
                      <button
                        type="button"
                        onClick={() => onJumpToRoom(finding.npcId)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                          remediated
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold'
                        }`}
                      >
                        <span>{remediated ? 'Revisar sala' : 'Ir a remediar'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer CTA Bar */}
        <div className="px-5 py-3.5 bg-[#09101d] border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs font-mono text-slate-400">
            {downloadedNotice ? (
              <span data-testid="report-downloaded-notice" className="text-emerald-400 font-semibold">
                {downloadedNotice}
              </span>
            ) : (
              <span>Atajos: [I] Expediente · [G] Manual de Campo MF0486.</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
            >
              Volver
            </button>
            <button
              type="button"
              data-testid="download-audit-report"
              onClick={handleDownloadClick}
              className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-teal-500/40 text-teal-200 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>Informe (.txt)</span>
            </button>
            <button
              type="button"
              data-testid="download-html-report"
              onClick={handleDownloadHtmlClick}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Informe Imprimible (.html)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
