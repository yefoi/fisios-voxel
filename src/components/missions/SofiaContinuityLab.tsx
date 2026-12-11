import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  X,
  BookOpen,
  BatteryCharging,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Wifi,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import {
  SOFIA_BACKUP_SCENARIOS,
  SOFIA_CONTINUITY_QUESTIONS,
} from '../../game/missionsData';
import { CLIENT_MYTHS } from '../../game/consultantSimEngine';
import {
  RESTORE_DRILL_STEPS,
  createInitialRouterState,
  evaluateRestoreDrill,
  isRouterHardeningComplete,
  isWarehousePhysicalComplete,
  runGuestPingSimulation,
  validateNewRouterPassword,
  type RouterLabState,
} from '../../game/advancedLabsEngine';
import type { ConsultantExtras } from '../../game/progressStore';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface SofiaContinuityLabProps {
  isAlreadyCompleted: boolean;
  consultantExtras: ConsultantExtras;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onComplete: () => void;
  onClose: () => void;
}

export function SofiaContinuityLab({
  isAlreadyCompleted,
  consultantExtras,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onComplete,
  onClose,
}: SofiaContinuityLabProps) {
  const [activeTab, setActiveTab] = useState<
    'continuity' | 'domain' | 'router' | 'restore' | 'physical3d'
  >('continuity');

  // Tab 3: Router R9 + Guest Wi-Fi & Ping Simulator
  const [routerState, setRouterState] = useState<RouterLabState>(() =>
    consultantExtras.routerIsolated
      ? {
          adminLoggedIn: true,
          adminPassword: 'fisios-nube-madrid',
          passwordChanged: true,
          guestWifiEnabled: true,
          guestVlanIsolated: true,
          waitingRoomRj45Disabled: true,
          pingTestedAfterIsolation: true,
        }
      : createInitialRouterState(),
  );
  const [loginUser, setLoginUser] = useState('admin');
  const [loginPass, setLoginPass] = useState('admin');
  const [newRouterPwd, setNewRouterPwd] = useState('');
  const [routerFeedback, setRouterFeedback] = useState<string | null>(null);
  const [pingOutput, setPingOutput] = useState<string>('');

  // Tab 4: Timed R4 Restore Drill
  const [restoreAnswers, setRestoreAnswers] = useState<Record<string, string>>(() =>
    consultantExtras.restoreDrillSolved
      ? Object.fromEntries(RESTORE_DRILL_STEPS.map((s) => [s.id, s.correctOptionId]))
      : {},
  );

  const [backupChoices, setBackupChoices] = useState<Record<string, boolean>>({});
  const [backupSolved, setBackupSolved] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted || consultantExtras.continuityAuditSolved
      ? Object.fromEntries(SOFIA_BACKUP_SCENARIOS.map((s) => [s.id, true]))
      : {},
  );

  const [quizChoices, setQuizChoices] = useState<Record<string, number>>({});
  const [quizSolved, setQuizSolved] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted || consultantExtras.continuityAuditSolved
      ? Object.fromEntries(SOFIA_CONTINUITY_QUESTIONS.map((q) => [q.id, true]))
      : {},
  );

  const [completionSent, setCompletionSent] = useState(isAlreadyCompleted);

  const dcMyths = CLIENT_MYTHS.filter((m) => m.npcId === 'dc_fisios');
  const physicalQuestions = SOFIA_CONTINUITY_QUESTIONS.slice(0, 2);
  const domainQuestions = SOFIA_CONTINUITY_QUESTIONS.slice(2);

  const backupSolvedCount = Object.values(backupSolved).filter(Boolean).length;
  const physicalSolvedCount = physicalQuestions.filter((q) => quizSolved[q.id]).length;
  const domainSolvedCount = domainQuestions.filter((q) => quizSolved[q.id]).length;

  const tab1Total = SOFIA_BACKUP_SCENARIOS.length + physicalQuestions.length;
  const tab1Solved = backupSolvedCount + physicalSolvedCount;
  const tab2Total = domainQuestions.length;
  const tab2Solved = domainSolvedCount;
  const allSolved = tab1Solved === tab1Total && tab2Solved === tab2Total;

  const routerComplete = isRouterHardeningComplete(routerState);
  const restoreEval = evaluateRestoreDrill(restoreAnswers);
  const warehouseDone = isWarehousePhysicalComplete(consultantExtras.warehousePhysical);

  useEffect(() => {
    if (routerComplete && !consultantExtras.routerIsolated) {
      onUpdateExtras({ routerIsolated: true });
    }
  }, [routerComplete, consultantExtras.routerIsolated, onUpdateExtras]);

  useEffect(() => {
    if (restoreEval.passed && !consultantExtras.restoreDrillSolved) {
      onUpdateExtras({ restoreDrillSolved: true });
    }
  }, [restoreEval.passed, consultantExtras.restoreDrillSolved, onUpdateExtras]);

  useEffect(() => {
    if (allSolved && !consultantExtras.continuityAuditSolved) {
      onUpdateExtras({ continuityAuditSolved: true });
    }
  }, [allSolved, consultantExtras.continuityAuditSolved, onUpdateExtras]);

  useEffect(() => {
    if (allSolved && !completionSent) {
      setCompletionSent(true);
      soundEngine.play('victory');
      onComplete();
    }
  }, [allSolved, completionSent, onComplete]);

  function judgeBackup(scenarioId: string, pickedComplies: boolean, actualComplies: boolean) {
    setBackupChoices((prev) => ({ ...prev, [scenarioId]: pickedComplies }));
    if (pickedComplies === actualComplies) {
      soundEngine.play('success');
      setBackupSolved((prev) => ({ ...prev, [scenarioId]: true }));
    } else {
      soundEngine.play('error');
    }
  }

  function renderQuizCard(
    q: (typeof SOFIA_CONTINUITY_QUESTIONS)[number],
    indexLabel: number,
  ) {
    const picked = quizChoices[q.id];
    const solved = Boolean(quizSolved[q.id]);
    return (
      <article
        key={q.id}
        className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-orange-300 font-semibold">
            {indexLabel}. {q.category}
          </span>
          {solved && (
            <span className="text-xs font-mono text-emerald-400 font-semibold">✓ Resuelta</span>
          )}
        </div>
        <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{q.prompt}</p>
        <div className="space-y-1.5">
          {q.options.map((opt, optIdx) => {
            const isPicked = picked === optIdx;
            const isRight = (isPicked || solved) && optIdx === q.correctIndex;
            const isWrong = isPicked && optIdx !== q.correctIndex;
            return (
              <button
                key={optIdx}
                type="button"
                onClick={() => {
                  setQuizChoices((prev) => ({ ...prev, [q.id]: optIdx }));
                  if (optIdx === q.correctIndex) {
                    soundEngine.play('success');
                    setQuizSolved((prev) => ({ ...prev, [q.id]: true }));
                  } else {
                    soundEngine.play('error');
                  }
                }}
                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                  isRight
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                    : isWrong
                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                      : 'bg-slate-900/90 border-slate-800 text-slate-200 hover:border-slate-600'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
        {solved && (
          <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
            {q.explanation}
          </p>
        )}
      </article>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sofia-continuity-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="dc_fisios" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-orange-300">
                Almacén · Estación dc-fisios (Windows) · Misión 5 (R4 / R6 / R7 / R8 / R9)
              </div>
              <h2
                id="sofia-continuity-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                dc-fisios: SAI (R6), Termo (R7), Copias (R4/R8) y Wi-Fi (R9)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block text-xs font-mono text-slate-300 tabular-nums">
              3-2-1/Física: {tab1Solved}/{tab1Total} · Dominio: {tab2Solved}/{tab2Total}
            </div>
            <button
              type="button"
              onClick={onOpenManual}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Manual A03/A11</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Auditoría de Continuidad"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de la estación dc-fisios"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'continuity'}
            onClick={() => setActiveTab('continuity')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'continuity'
                ? 'border-orange-400 text-orange-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BatteryCharging className="w-4 h-4" />
            <span>
              1. Copias 3-2-1, RTO/RPO y Física ({tab1Solved}/{tab1Total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'domain'}
            onClick={() => setActiveTab('domain')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'domain'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>
              2. Dominio & Normativa ({tab2Solved}/{tab2Total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-dc-router"
            aria-selected={activeTab === 'router'}
            onClick={() => setActiveTab('router')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'router'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>3. Router R9 & ping {routerComplete ? '✓' : ''}</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-dc-restore"
            aria-selected={activeTab === 'restore'}
            onClick={() => setActiveTab('restore')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'restore'
                ? 'border-emerald-400 text-emerald-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              4. Restauración R4 ({restoreEval.correctCount}/{restoreEval.total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-dc-physical3d"
            aria-selected={activeTab === 'physical3d'}
            onClick={() => setActiveTab('physical3d')}
            className={`px-3 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'physical3d'
                ? 'border-violet-400 text-violet-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>5. Almacén 3D (R6/R7) {warehouseDone ? '✓' : ''}</span>
          </button>
        </div>

        {/* Main Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {allSolved && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>¡Auditoría de Estación dc-fisios y Almacén completada!</strong> Has
                  remediado la copia semanal del viernes (R4), instalado SAI (R6), reubicado los
                  servidores lejos de ventana/termo (R7), custodiado el USB (R8) y separado la Wi-Fi
                  de pacientes (R9).
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Volver a la clínica
              </button>
            </div>
          )}

          {activeTab === 'continuity' ? (
            <div className="space-y-5">
              <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 p-3.5 text-xs text-orange-100 leading-relaxed">
                <strong>Auditoría de continuidad (Ficha A11 · A12 · R4/R6/R7):</strong> Marta exige
                que la agenda no pare más de media mañana (<strong>RTO = 2 horas</strong>) y no
                perder más de un día de historias clínicas (<strong>RPO = 24 horas</strong>). La
                copia semanal del viernes está vieja (R4) y ambos servidores están en el almacén
                bajo la ventana y junto al termo sin SAI (R6/R7). Revisa los 4 esquemas de copias y
                decide cuál cumple 3-2-1 y ambos objetivos.
              </div>

              {/* Part A: 4 Backup Scenarios Audit */}
              <section className="space-y-3">
                <h3 className="text-sm font-display font-bold text-white">
                  Auditoría de Esquemas de Copias ({backupSolvedCount}/
                  {SOFIA_BACKUP_SCENARIOS.length})
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {SOFIA_BACKUP_SCENARIOS.map((sc) => {
                    const solved = Boolean(backupSolved[sc.id]);
                    const picked = backupChoices[sc.id];
                    const wrongPick = picked !== undefined && picked !== sc.complies;

                    return (
                      <article
                        key={sc.id}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                          solved
                            ? 'bg-emerald-950/20 border-emerald-500/40'
                            : wrongPick
                              ? 'bg-rose-950/20 border-rose-500/40'
                              : 'bg-[#09101d] border-slate-800'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono text-orange-300 font-semibold">
                              {sc.title}
                            </span>
                            {solved && (
                              <span className="text-[11px] font-mono text-emerald-400 font-semibold shrink-0">
                                ✓ Auditado
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-200 leading-relaxed">{sc.setup}</p>
                        </div>

                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => judgeBackup(sc.id, true, sc.complies)}
                              className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                solved && sc.complies
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : wrongPick && picked === true
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-emerald-400'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Cumple</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => judgeBackup(sc.id, false, sc.complies)}
                              className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                                solved && !sc.complies
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : wrongPick && picked === false
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-400'
                              }`}
                            >
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>No cumple</span>
                            </button>
                          </div>

                          {wrongPick && !solved && (
                            <p className="text-[11px] text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2">
                              Comprueba los 3 criterios a la vez: copia desconectada/fuera (3-2-1),
                              RPO ≤ 24h (diaria, no semanal del viernes) y prueba real de RTO ≤ 2h.
                            </p>
                          )}

                          {solved && (
                            <p className="text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2 leading-relaxed">
                              {sc.explanation}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Part B: Physical Security (SAI & GRUB) */}
              <section className="space-y-3">
                <h3 className="text-sm font-display font-bold text-white">
                  Seguridad Física, SAI y Arranque ({physicalSolvedCount}/{physicalQuestions.length}
                  )
                </h3>
                <div className="space-y-3">
                  {physicalQuestions.map((q, idx) => renderQuizCard(q, idx + 1))}
                </div>
              </section>

              {tab1Solved === tab1Total && tab2Solved < tab2Total && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab('domain')}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Continuar a 2. Dominio Windows, Normativa y Mito →
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'domain' ? (
            /* Tab 2: Windows Domain, Default Credentials, ISO 27001 vs ENS + Quick-Format Myth */
            <div className="space-y-5">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-100 leading-relaxed">
                <strong>Dominio dc-fisios, Router y Normativa (A03 / A05 / A11 / R9):</strong>{' '}
                Resuelve las incidencias del controlador de dominio Windows (dc-fisios), las claves
                de fábrica del router con Wi-Fi única para personal y pacientes (R9), el ENS frente
                a ISO/IEC 27001 y la retirada segura de discos.
              </div>

              <div className="space-y-3">
                {domainQuestions.map((q, idx) => renderQuizCard(q, idx + 3))}
              </div>

              <div className="space-y-3">
                {dcMyths.map((myth) => (
                  <ClientMythCard
                    key={myth.id}
                    myth={myth}
                    alreadyDebunked={Boolean(consultantExtras.debunkedMyths[myth.id])}
                    onDebunked={onDebunkMyth}
                  />
                ))}
              </div>
            </div>
          ) : activeTab === 'router' ? (
            /* Tab 3: Router R9 & Sala de Espera Simulator with live Guest Ping */
            <div className="space-y-4">
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 text-xs text-sky-100 leading-relaxed">
                <strong>Simulador práctico del Router y Sala de Espera (R9 · A08):</strong> El
                router de Clínica Fisios tiene claves de fábrica (<code>admin / admin</code>), una
                sola Wi-Fi para personal y pacientes, y una toma RJ45 activa en la sala de espera.
                Asegura el panel, separa la VLAN de invitados y verifica con <code>ping</code> que
                un paciente ya no llega a <code>192.168.1.10</code> ni <code>192.168.1.11</code>.
              </div>

              {!routerState.adminLoggedIn ? (
                <div className="rounded-xl bg-[#09101d] border border-slate-800 p-4 max-w-md space-y-3">
                  <div className="text-xs font-mono text-amber-300 font-semibold">
                    Panel Router Clínica Fisios (192.168.1.1) — Acceso inicial de fábrica
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-slate-300 space-y-1">
                      <span>Usuario</span>
                      <input
                        type="text"
                        value={loginUser}
                        onChange={(e) => setLoginUser(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-xs text-white"
                      />
                    </label>
                    <label className="text-xs text-slate-300 space-y-1">
                      <span>Contraseña</span>
                      <input
                        type="text"
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 font-mono text-xs text-white"
                      />
                    </label>
                  </div>
                  <button
                    type="button"
                    data-testid="router-login-btn"
                    onClick={() => {
                      if (loginUser.trim() === 'admin' && loginPass.trim() === routerState.adminPassword) {
                        soundEngine.play('success');
                        setRouterState((prev) => ({ ...prev, adminLoggedIn: true }));
                        setRouterFeedback('Sesión iniciada con credenciales de fábrica. Cámbialas de inmediato.');
                      } else {
                        soundEngine.play('error');
                        setRouterFeedback('Credenciales incorrectas (de fábrica son admin / admin).');
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Entrar al router (192.168.1.1)
                  </button>
                  {routerFeedback && <p className="text-xs text-amber-200">{routerFeedback}</p>}
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3.5">
                    <h3 className="text-sm font-display font-bold text-white">
                      Configuración de Seguridad del Router (192.168.1.1)
                    </h3>

                    {/* Step 1: Change default password */}
                    <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-200">1. Cambiar contraseña de fábrica</span>
                        <span className={routerState.passwordChanged ? 'text-emerald-400' : 'text-rose-400'}>
                          {routerState.passwordChanged ? '✓ Cambiada' : 'admin/admin (!)'}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          data-testid="router-new-password-input"
                          value={newRouterPwd}
                          onChange={(e) => setNewRouterPwd(e.target.value)}
                          placeholder="Ej. fisios-nube-madrid"
                          className="flex-1 px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono text-xs text-white"
                        />
                        <button
                          type="button"
                          data-testid="router-save-password-btn"
                          onClick={() => {
                            const res = validateNewRouterPassword(newRouterPwd);
                            setRouterFeedback(res.reason);
                            if (res.valid) {
                              soundEngine.play('success');
                              setRouterState((prev) => ({
                                ...prev,
                                adminPassword: newRouterPwd.trim(),
                                passwordChanged: true,
                              }));
                            } else {
                              soundEngine.play('error');
                            }
                          }}
                          className="px-3 py-1.5 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                      {routerFeedback && (
                        <p className="text-[11px] text-sky-200">{routerFeedback}</p>
                      )}
                    </div>

                    {/* Step 2 & 3: Separate Wi-Fi & Isolate VLAN */}
                    <div className="space-y-2">
                      <button
                        type="button"
                        data-testid="router-toggle-guest-wifi"
                        onClick={() => {
                          soundEngine.play('success');
                          setRouterState((prev) => ({
                            ...prev,
                            guestWifiEnabled: !prev.guestWifiEnabled,
                          }));
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                          routerState.guestWifiEnabled
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100'
                            : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <span>2. Crear SSID separado «Fisios-Pacientes» (VLAN 50)</span>
                        <span className="font-mono font-bold">
                          {routerState.guestWifiEnabled ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="router-toggle-vlan-isolation"
                        onClick={() => {
                          soundEngine.play('success');
                          setRouterState((prev) => ({
                            ...prev,
                            guestVlanIsolated: !prev.guestVlanIsolated,
                          }));
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                          routerState.guestVlanIsolated
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100'
                            : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <span>3. Activar aislamiento de clientes (bloquear acceso a LAN 192.168.1.0/24)</span>
                        <span className="font-mono font-bold">
                          {routerState.guestVlanIsolated ? 'AISLADA' : 'ABIERTA'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="router-toggle-rj45"
                        onClick={() => {
                          soundEngine.play('success');
                          setRouterState((prev) => ({
                            ...prev,
                            waitingRoomRj45Disabled: !prev.waitingRoomRj45Disabled,
                          }));
                        }}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs flex items-center justify-between cursor-pointer ${
                          routerState.waitingRoomRj45Disabled
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-100'
                            : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                        }`}
                      >
                        <span>4. Desactivar toma de red RJ45 expuesta en la Sala de Espera</span>
                        <span className="font-mono font-bold">
                          {routerState.waitingRoomRj45Disabled ? 'DESACTIVADA' : 'ACTIVA (!)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Live Guest Ping Verifier */}
                  <div className="rounded-xl bg-[#060a12] border border-slate-800 p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-3">
                      <h3 className="text-sm font-display font-bold text-white">
                        Prueba de Aislamiento desde Móvil en Sala de Espera
                      </h3>
                      <p className="text-xs text-slate-400">
                        Lanza <code>ping</code> desde un teléfono conectado a la Wi-Fi de pacientes
                        para comprobar que Internet funciona pero los servidores internos no responden.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['192.168.1.10', 'ping srv-fisios (.10)'],
                            ['192.168.1.11', 'ping dc-fisios (.11)'],
                            ['8.8.8.8', 'ping Internet (8.8.8.8)'],
                          ] as const
                        ).map(([ip, label]) => (
                          <button
                            key={ip}
                            type="button"
                            data-testid={`router-ping-${ip.replace(/\./g, '-')}`}
                            onClick={() => {
                              const sim = runGuestPingSimulation(routerState, ip);
                              setPingOutput(sim.output);
                              soundEngine.play(sim.isolatedPass ? 'success' : 'error');
                              if (
                                (ip === '192.168.1.10' || ip === '192.168.1.11') &&
                                sim.isolatedPass
                              ) {
                                setRouterState((prev) => ({
                                  ...prev,
                                  pingTestedAfterIsolation: true,
                                }));
                              }
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 text-sky-200 font-mono text-[11px] cursor-pointer"
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <pre
                        data-testid="router-ping-output"
                        className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-200 whitespace-pre-wrap min-h-[140px]"
                      >
                        {pingOutput ||
                          'Pulsa un comando ping arriba para probar el aislamiento real desde la sala de espera...'}
                      </pre>
                    </div>

                    {routerComplete && (
                      <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-2.5 text-xs text-emerald-200 font-mono">
                        ✓ Riesgo R9 mitigado: router protegido, Wi-Fi de pacientes aislada y toma
                        RJ45 de sala de espera desactivada (reflejado en el escenario 3D).
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'restore' ? (
            /* Tab 4: Guided Timed Restoration Drill R4 */
            <div className="space-y-4">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-100">
                <div>
                  <strong>Simulacro guiado de restauración de historias de prueba (R4 · A12):</strong>{' '}
                  Demuestra que la clínica cumple <strong>RTO ≤ 2 h</strong> y{' '}
                  <strong>RPO ≤ 24 h</strong> descartando la copia vieja del viernes y verificando
                  integridad SHA-256.
                </div>
                <div className="font-mono text-emerald-300 font-bold shrink-0">
                  Tiempo simulado: {restoreEval.totalMinutes} min / 120 min (RTO)
                </div>
              </div>

              <div className="space-y-3">
                {RESTORE_DRILL_STEPS.map((step) => {
                  const picked = restoreAnswers[step.id];
                  const solved = picked === step.correctOptionId;
                  return (
                    <article
                      key={step.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-mono text-emerald-300 font-semibold">
                          {step.phase}
                        </span>
                        <code className="text-[11px] font-mono text-amber-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {step.commandPreview}
                        </code>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100">{step.prompt}</p>
                      <div className="space-y-1.5">
                        {step.options.map((opt) => {
                          const isPicked = picked === opt.id;
                          const isRight = isPicked && opt.id === step.correctOptionId;
                          const isWrong = isPicked && opt.id !== step.correctOptionId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setRestoreAnswers((prev) => ({ ...prev, [step.id]: opt.id }));
                                soundEngine.play(
                                  opt.id === step.correctOptionId ? 'success' : 'error',
                                );
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                                isRight
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : isWrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-emerald-400/60'
                              }`}
                            >
                              <span>{opt.label}</span>
                              <span className="font-mono text-[11px] text-slate-400 shrink-0">
                                +{opt.minutesAdded} min
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {solved && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                          {step.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              {restoreEval.passed && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3.5 text-xs text-emerald-200 font-mono">
                  ✓ Simulacro R4 superado ({restoreEval.totalMinutes} min ≤ 120 min de RTO · copia
                  diaria cifrada de 9,5 h ≤ 24 h de RPO). Evidencia registrada en el Expediente.
                </div>
              )}
            </div>
          ) : (
            /* Tab 5: Interactive 3D Physical Remediation in Almacén (R6, R7, R8) */
            <div className="space-y-4">
              <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3.5 text-xs text-violet-100 leading-relaxed">
                <strong>Intervención Física en Vivo sobre el Almacén 3D (R6, R7 y R8):</strong>{' '}
                Cada medida que actives aquí transforma en tiempo real el almacén voxel 3D detrás
                de esta ventana (mueve el armario lejos de la ventana y el termo, enciende el SAI,
                activa detección/extintor y guarda el USB cifrado en la caja fuerte).
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(
                  [
                    {
                      key: 'relocatedRack',
                      tag: 'R7 · 3 Medio (Inundación / Ventana y Termo)',
                      title: '1. Sacar armario/servidores de bajo la ventana y junto al termo',
                      desc: 'Traslada físicamente el rack a la pared seca elevada del almacén 3D y elimina el charco junto al termo.',
                    },
                    {
                      key: 'saiConnected',
                      tag: 'R6 · 6 Alto (Corte de luz sin SAI)',
                      title: '2. Instalar SAI y configurar apagado ordenado',
                      desc: 'Protege disponibilidad e integridad de la base de datos ante apagones bruscos (LED del SAI pasa a verde).',
                    },
                    {
                      key: 'fireProtection',
                      tag: 'R7 · Detección (D) + Correctiva (C)',
                      title: '3. Activar detector de humo y señalizar extintor',
                      desc: 'Combina detección temprana (D) con extinción en el almacén (C) para bajar el impacto de incendio.',
                    },
                    {
                      key: 'usbVaultLocked',
                      tag: 'R8 · 6 Alto (Robo o pérdida del USB)',
                      title: '4. Retirar USB suelto de la mesa y custodiarlo cifrado en caja',
                      desc: 'Retira el USB expuesto sobre la mesa del router y cierra la caja fuerte ignífuga con cifrado.',
                    },
                  ] as const
                ).map((item) => {
                  const active = Boolean(consultantExtras.warehousePhysical[item.key]);
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-testid={`warehouse-action-${item.key}`}
                      onClick={() => {
                        soundEngine.play('success');
                        onUpdateExtras({
                          warehousePhysical: {
                            ...consultantExtras.warehousePhysical,
                            [item.key]: !active,
                          },
                        });
                      }}
                      className={`text-left rounded-xl border p-4 space-y-2 transition cursor-pointer ${
                        active
                          ? 'bg-emerald-500/15 border-emerald-400 text-emerald-100'
                          : 'bg-[#09101d] border-slate-800 text-slate-200 hover:border-violet-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-violet-300 font-semibold">
                          {item.tag}
                        </span>
                        <span
                          className={`text-xs font-mono font-bold ${
                            active ? 'text-emerald-300' : 'text-amber-300'
                          }`}
                        >
                          {active ? '✓ APLICADA EN 3D' : 'PENDIENTE'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white">{item.title}</div>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                    </button>
                  );
                })}
              </div>

              {warehouseDone && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3.5 text-xs text-emerald-200 font-mono">
                  ✓ Almacén 3D completamente reacondicionado: cierra este modal para ver el armario
                  reubicado en la zona seca elevada, el SAI en verde y la caja fuerte asegurada.
                </div>
              )}
            </div>
          )}

          {/* Gemini NPC Hint Box */}
          <NpcHintBox
            npcId="dc_fisios"
            npcName="Guía dc-fisios"
            challengeTitle="Almacén dc-fisios: SAI (R6), Termo (R7), Copias 3-2-1 (R4/R8) y Wi-Fi (R9)"
            challengeContext="El estudiante (técnico autónomo) audita la estación Windows dc-fisios en el Almacén de Clínica Fisios: 4 esquemas de copias 3-2-1 frente a ransomware y RTO 2h (media mañana) / RPO 24h (copia semanal del viernes vieja R4), SAI (R6), servidores bajo ventana junto al termo (R7), custodia USB (R8), router con claves de fábrica y Wi-Fi única (R9), credenciales en caché del dominio Windows, ISO 27001 vs ENS (RD 311/2022) y el mito del formateo rápido."
          />
        </div>
      </div>
    </div>
  );
}
