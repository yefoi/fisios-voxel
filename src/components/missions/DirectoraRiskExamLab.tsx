import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Lock,
  RotateCcw,
  Shield,
  X,
  AlertTriangle,
  Flame,
  Activity,
  BookOpen,
  Wallet,
  Siren,
  Award,
} from 'lucide-react';
import {
  DIRECTORA_PDC_ITEMS,
  DIRECTORA_STRATEGY_QUESTIONS,
  FINAL_EXAM_QUESTIONS,
} from '../../game/missionsData';
import {
  CLINIC_BIA_PROCESSES,
  RISK_HEATMAP_SCENARIOS,
  computeServerInheritedBia,
  evaluateRiskCell,
} from '../../game/riskBiaEngine';
import {
  BUDGET_SAFEGUARDS,
  CLIENT_MYTHS,
  CRISIS_DRILL_EVENTS,
  INITIAL_CONSULTANT_BUDGET,
  evaluateBudgetAndResidualRisk,
  evaluateCrisisDrill,
  getConsultationPhaseStatus,
  type CrisisDrillEvaluation,
} from '../../game/consultantSimEngine';
import {
  gradeExam,
  type ClinicProgress,
  type ConsultantExtras,
  type ExamGradeResult,
} from '../../game/progressStore';
import {
  MONTH6_PDCA_EVENTS,
  RAT_ACTIVITIES,
  evaluateMonth6Pdca,
  evaluateRatAudit,
} from '../../game/advancedLabsEngine';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface DirectoraRiskExamLabProps {
  progress: ClinicProgress;
  examUnlocked: boolean;
  onCompleteMission: () => void;
  onFinishExam: (gradeOutOf10: number, passed: boolean) => void;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onClose: () => void;
}

export function DirectoraRiskExamLab({
  progress,
  examUnlocked,
  onCompleteMission,
  onFinishExam,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onClose,
}: DirectoraRiskExamLabProps) {
  const [activeTab, setActiveTab] = useState<
    'pdc' | 'heatmap' | 'budget_drill' | 'rat' | 'month6' | 'exam'
  >('pdc');

  // Phase 1: P/D/C Rapid Classifier + 2 Strategy Questions
  const [pdcChoices, setPdcChoices] = useState<Record<string, 'P' | 'D' | 'C'>>({});
  const [pdcSolved, setPdcSolved] = useState<Record<string, boolean>>({});
  const [strategyChoices, setStrategyChoices] = useState<Record<string, number>>({});
  const [strategySolved, setStrategySolved] = useState<Record<string, boolean>>({});

  // Phase 2: Interactive 3x3 Risk Heatmap + BIA Server RTO/RPO Inheritance
  const [activeRiskIdx, setActiveRiskIdx] = useState(0);
  const [solvedRiskIds, setSolvedRiskIds] = useState<Record<string, boolean>>({});
  const [heatmapFeedback, setHeatmapFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [biaRtoAnswer, setBiaRtoAnswer] = useState<number | null>(null);
  const [biaRpoAnswer, setBiaRpoAnswer] = useState<number | null>(null);
  const [biaNightlyAnswer, setBiaNightlyAnswer] = useState<'no' | 'yes' | null>(null);

  // Phase 3: Budget & Residual Risk Sign-Off + Post-Audit Crisis Drill
  const [selectedSafeguards, setSelectedSafeguards] = useState<string[]>(
    () => progress.consultantExtras.selectedSafeguardIds ?? [],
  );
  const [drillChoices, setDrillChoices] = useState<Record<string, number>>({});
  const [drillResult, setDrillResult] = useState<CrisisDrillEvaluation | null>(null);

  // Phase 4: RAT & RGPD Assistant (Ficha A11)
  const [ratSelections, setRatSelections] = useState<
    Record<string, { category: string; basis: string }>
  >(() =>
    progress.consultantExtras.ratCompleted
      ? Object.fromEntries(
          RAT_ACTIVITIES.map((a) => [
            a.id,
            { category: a.correctCategory, basis: a.correctLegalBasis },
          ]),
        )
      : {},
  );
  const ratEval = evaluateRatAudit(ratSelections);

  useEffect(() => {
    if (ratEval.passed && !progress.consultantExtras.ratCompleted) {
      soundEngine.play('victory');
      onUpdateExtras({ ratCompleted: true });
    }
  }, [ratEval.passed, progress.consultantExtras.ratCompleted, onUpdateExtras]);

  // Phase 5: Month-6 PDCA Review (Step 5 A14 & ISO 27001)
  const [month6Answers, setMonth6Answers] = useState<Record<string, string>>(() =>
    progress.consultantExtras.month6ReviewSolved
      ? Object.fromEntries(MONTH6_PDCA_EVENTS.map((ev) => [ev.id, ev.correctOptionId]))
      : {},
  );
  const month6Eval = evaluateMonth6Pdca(month6Answers);

  useEffect(() => {
    if (month6Eval.passed && !progress.consultantExtras.month6ReviewSolved) {
      soundEngine.play('victory');
      onUpdateExtras({ month6ReviewSolved: true });
    }
  }, [month6Eval.passed, progress.consultantExtras.month6ReviewSolved, onUpdateExtras]);

  const [missionSent, setMissionSent] = useState(progress.completedMissions.marta);

  // Phase 6: 15-Question Final Exam
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examValidationError, setExamValidationError] = useState<string | null>(null);
  const [examResult, setExamResult] = useState<ExamGradeResult | null>(null);

  const budgetEval = evaluateBudgetAndResidualRisk(selectedSafeguards);
  const a11Phases = getConsultationPhaseStatus(progress);
  const martaMyth = CLIENT_MYTHS.find((m) => m.npcId === 'marta');
  const answeredDrillCount = Object.keys(drillChoices).length;

  const inheritedBia = computeServerInheritedBia();
  const pdcSolvedCount = Object.values(pdcSolved).filter(Boolean).length;
  const strategySolvedCount = Object.values(strategySolved).filter(Boolean).length;
  const heatmapSolvedCount = Object.values(solvedRiskIds).filter(Boolean).length;
  const biaSolvedCount =
    (biaRtoAnswer === inheritedBia.inheritedRtoHours ? 1 : 0) +
    (biaRpoAnswer === inheritedBia.inheritedRpoHours ? 1 : 0) +
    (biaNightlyAnswer === 'no' ? 1 : 0);

  const phase1Complete =
    pdcSolvedCount === DIRECTORA_PDC_ITEMS.length &&
    strategySolvedCount === DIRECTORA_STRATEGY_QUESTIONS.length &&
    heatmapSolvedCount === RISK_HEATMAP_SCENARIOS.length &&
    biaSolvedCount === 3;

  useEffect(() => {
    if (phase1Complete && !missionSent) {
      setMissionSent(true);
      soundEngine.play('victory');
      onCompleteMission();
    }
  }, [phase1Complete, missionSent, onCompleteMission]);

  const activeRiskScenario = RISK_HEATMAP_SCENARIOS[activeRiskIdx];

  function handleSelectHeatmapCell(prob: 1 | 2 | 3, impact: 1 | 2 | 3) {
    const evalRes = evaluateRiskCell(prob, impact);
    if (
      prob === activeRiskScenario.expectedProb &&
      impact === activeRiskScenario.expectedImpact
    ) {
      soundEngine.play('success');
      setSolvedRiskIds((prev) => ({ ...prev, [activeRiskScenario.id]: true }));
      setHeatmapFeedback({
        ok: true,
        msg: `¡Correcto! (${prob} × ${impact} = ${evalRes.score}, ${evalRes.level}). ${activeRiskScenario.rationale}`,
      });
    } else {
      soundEngine.play('error');
      setHeatmapFeedback({
        ok: false,
        msg: `Has marcado Probabilidad ${prob} × Impacto ${impact} = ${evalRes.score} (${evalRes.level}). Revisa si el impacto sobre datos de salud o la disponibilidad de la clínica corresponde a ese nivel.`,
      });
    }
  }

  function handlePickPdc(itemId: string, choice: 'P' | 'D' | 'C', answer: 'P' | 'D' | 'C') {
    setPdcChoices((prev) => ({ ...prev, [itemId]: choice }));
    if (choice === answer) {
      soundEngine.play('success');
      setPdcSolved((prev) => ({ ...prev, [itemId]: true }));
    } else {
      soundEngine.play('error');
    }
  }

  function handlePickStrategy(qId: string, optIdx: number, correctIdx: number) {
    setStrategyChoices((prev) => ({ ...prev, [qId]: optIdx }));
    if (optIdx === correctIdx) {
      soundEngine.play('success');
      setStrategySolved((prev) => ({ ...prev, [qId]: true }));
    } else {
      soundEngine.play('error');
    }
  }

  function handleSelectExamOption(questionId: number, optIdx: number) {
    soundEngine.play('key');
    setExamAnswers((prev) => ({ ...prev, [questionId]: optIdx }));
    setExamValidationError(null);
  }

  function handleSubmitExam() {
    const unanswered = FINAL_EXAM_QUESTIONS.filter((q) => examAnswers[q.id] === undefined);
    if (unanswered.length > 0) {
      soundEngine.play('error');
      setExamValidationError(
        `Faltan ${unanswered.length} pregunta(s) por responder (ej. pregunta #${unanswered[0].id}). Completa las 15 preguntas para corregir el examen.`,
      );
      return;
    }

    const result = gradeExam(examAnswers);
    setExamResult(result);
    setExamValidationError(null);
    soundEngine.play(result.passed ? 'victory' : 'error');
    onFinishExam(result.gradeOutOf10, result.passed);
  }

  function handleResetExam() {
    setExamAnswers({});
    setExamResult(null);
    setExamValidationError(null);
    soundEngine.play('key');
  }

  const answeredExamCount = Object.keys(examAnswers).length;
  const missingPrereqs = [
    !progress.completedMissions.lucia && 'Lucía (Recepción · R1/R3/R5)',
    !progress.completedMissions.jorge && 'Jorge (Consultas · R2/R8)',
    !progress.completedMissions.elena && 'Elena (Administración · Teletrabajo/N1)',
    !progress.completedMissions.srv_fisios && 'Estación srv-fisios (Almacén · N3/N4/R10)',
    !progress.completedMissions.dc_fisios && 'Estación dc-fisios (Almacén · R4/R6/R7/R8/R9)',
  ].filter(Boolean) as string[];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="directora-lab-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="marta" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-violet-300">
                Despacho de Dirección · Marta (Dueña, Directora y Fisio) · A11–A14
              </div>
              <h2
                id="directora-lab-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                Dirección (Marta): P/D/C, Riesgos A14 (2.000 €) y Examen Final
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {progress.examBestGrade !== null && (
              <span className="hidden md:inline text-xs font-mono text-emerald-300 tabular-nums">
                Mejor nota: {progress.examBestGrade}/10
              </span>
            )}
            <button
              type="button"
              onClick={onOpenManual}
              className="px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Manual A11-A14</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Despacho de Dirección"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Secciones del Despacho de Dirección"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-1.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pdc'}
            onClick={() => setActiveTab('pdc')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pdc'
                ? 'border-violet-400 text-violet-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>
              1. Salvaguardas P/D/C ({pdcSolvedCount + strategySolvedCount}/
              {DIRECTORA_PDC_ITEMS.length + DIRECTORA_STRATEGY_QUESTIONS.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'heatmap'}
            onClick={() => setActiveTab('heatmap')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'heatmap'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>2. Mapa de Calor & BIA ({heatmapSolvedCount + biaSolvedCount}/6)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'budget_drill'}
            onClick={() => setActiveTab('budget_drill')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'budget_drill'
                ? 'border-emerald-400 text-emerald-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wallet className="w-4 h-4" />
            <span>3. 2.000 € & Crisis</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="marta-tab-rat"
            aria-selected={activeTab === 'rat'}
            onClick={() => setActiveTab('rat')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'rat'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>
              4. RAT & RGPD ({ratEval.correctCount}/{ratEval.total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="marta-tab-month6"
            aria-selected={activeTab === 'month6'}
            onClick={() => setActiveTab('month6')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'month6'
                ? 'border-orange-400 text-orange-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>
              5. Mes 6 · PDCA ({month6Eval.correctCount}/{month6Eval.total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'exam'}
            onClick={() => setActiveTab('exam')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'exam'
                ? 'border-teal-400 text-teal-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {examUnlocked ? <ClipboardCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            <span>6. Examen (15)</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {activeTab === 'pdc' ? (
            <div className="space-y-5">
              {phase1Complete && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-emerald-200 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>
                      <strong>¡Misión de Dirección completada!</strong> Has dominado las
                      salvaguardas P/D/C, la regla 3-2-1 y el tratamiento del riesgo.
                    </span>
                  </div>
                  {examUnlocked && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('exam')}
                      className="px-4 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Ir al Examen Final →
                    </button>
                  )}
                </div>
              )}

              {/* P/D/C Rapid Classifier */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Clasificador Relámpago de Salvaguardas
                    </h3>
                    <p className="text-xs text-slate-400">
                      Clasifica cada medida según cuándo actúa respecto al incidente:{' '}
                      <strong className="text-teal-300">P</strong> (Preventiva, antes),{' '}
                      <strong className="text-amber-300">D</strong> (Detección, durante/después) o{' '}
                      <strong className="text-violet-300">C</strong> (Correctiva, después).
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-300 tabular-nums">
                    {pdcSolvedCount}/{DIRECTORA_PDC_ITEMS.length} aciertos
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {DIRECTORA_PDC_ITEMS.map((item) => {
                    const picked = pdcChoices[item.id];
                    const solved = Boolean(pdcSolved[item.id]);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl bg-[#09101d] border border-slate-800 p-3.5 space-y-3"
                      >
                        <p className="text-xs sm:text-sm text-slate-100 leading-snug">
                          {item.measure}
                        </p>
                        <div className="grid grid-cols-3 gap-2">
                          {(['P', 'D', 'C'] as const).map((code) => {
                            const label =
                              code === 'P'
                                ? 'P · Preventiva'
                                : code === 'D'
                                  ? 'D · Detección'
                                  : 'C · Correctiva';
                            const isPicked = picked === code;
                            const isRight = isPicked && code === item.answer;
                            const isWrong = isPicked && code !== item.answer;
                            return (
                              <button
                                key={code}
                                type="button"
                                onClick={() => handlePickPdc(item.id, code, item.answer)}
                                className={`py-2 px-2 rounded-lg border text-[11px] font-mono font-bold transition cursor-pointer ${
                                  isRight
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                    : isWrong
                                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-violet-400'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                        {solved && (
                          <p className="text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                            {item.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Strategy Questions: 3-2-1 Ransomware & Avoid vs Reduce */}
              <section className="space-y-3">
                <h3 className="text-sm font-display font-bold text-white">
                  Decisiones Estratégicas de Riesgo (3-2-1 y Evitar vs Reducir)
                </h3>
                {DIRECTORA_STRATEGY_QUESTIONS.map((q) => {
                  const chosen = strategyChoices[q.id];
                  const solved = Boolean(strategySolved[q.id]);
                  return (
                    <article
                      key={q.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-violet-300 font-semibold">
                          {q.category}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Correcta
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed">{q.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const isPicked = chosen === optIdx;
                          const isRight = isPicked && optIdx === q.correctIndex;
                          const isWrong = isPicked && optIdx !== q.correctIndex;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handlePickStrategy(q.id, optIdx, q.correctIndex)}
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
                                isRight
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : isWrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900/80 border-slate-800 text-slate-200 hover:border-slate-600'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {solved && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                          {q.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </section>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('heatmap')}
                  className="px-4 py-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
                >
                  Ir a Mapa de Calor & BIA ({heatmapSolvedCount + biaSolvedCount}/6) →
                </button>
              </div>
            </div>
          ) : activeTab === 'heatmap' ? (
            /* Tab 2: Interactive 3x3 Risk Heatmap + BIA Server Inheritance */
            <div className="space-y-6">
              {phase1Complete && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-emerald-200 text-sm">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <span>
                      <strong>¡Entregables de Dirección completados!</strong> Has elaborado el mapa
                      de calor P×I, el BIA (herencia RTO/RPO) y el plan P/D/C.
                    </span>
                  </div>
                  {examUnlocked && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('exam')}
                      className="px-4 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Ir al Examen Final →
                    </button>
                  )}
                </div>
              )}

              {/* A. 3x3 Risk Heatmap */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-400" />
                      Mapa de Calor Cualitativo 3×3 (Riesgo = Probabilidad × Impacto)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Selecciona cada riesgo de Clínica Fisios y pulsa su casilla exacta en la
                      matriz: Verde (1-2 Bajo), Ámbar (3-4 Medio), Rojo (6-9 Alto).
                    </p>
                  </div>
                  <span className="text-xs font-mono text-amber-300 tabular-nums">
                    {heatmapSolvedCount}/{RISK_HEATMAP_SCENARIOS.length} ubicados
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Scenarios List (5 cols) */}
                  <div className="lg:col-span-5 space-y-2">
                    {RISK_HEATMAP_SCENARIOS.map((sc, idx) => {
                      const solved = Boolean(solvedRiskIds[sc.id]);
                      const active = idx === activeRiskIdx;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setActiveRiskIdx(idx);
                            setHeatmapFeedback(null);
                            soundEngine.play('key');
                          }}
                          className={`w-full text-left p-3 rounded-xl border transition cursor-pointer space-y-1 ${
                            active
                              ? 'bg-amber-400/15 border-amber-400'
                              : solved
                                ? 'bg-emerald-500/10 border-emerald-500/35'
                                : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-mono font-bold text-white">
                              Riesgo {idx + 1}: {sc.asset}
                            </span>
                            {solved && (
                              <span className="text-[11px] font-mono text-emerald-400 font-bold">
                                ✓ {sc.expectedProb}×{sc.expectedImpact}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-300 leading-snug">{sc.threat}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Interactive 3x3 Matrix (7 cols) */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="grid grid-cols-4 gap-2 text-center items-center">
                      <div className="text-[10px] font-mono text-slate-400">
                        Prob. ↓ / Imp. →
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 font-semibold">
                        1 · Bajo
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 font-semibold">
                        2 · Medio
                      </div>
                      <div className="text-[11px] font-mono text-slate-300 font-semibold">
                        3 · Alto
                      </div>

                      {([3, 2, 1] as const).map((prob) => (
                        <div key={prob} className="contents">
                          <div className="text-[11px] font-mono text-slate-300 font-semibold text-right pr-2">
                            {prob === 3 ? '3 · Alta' : prob === 2 ? '2 · Media' : '1 · Baja'}
                          </div>
                          {([1, 2, 3] as const).map((impact) => {
                            const cell = evaluateRiskCell(prob, impact);
                            const placed = RISK_HEATMAP_SCENARIOS.filter(
                              (sc) =>
                                solvedRiskIds[sc.id] &&
                                sc.expectedProb === prob &&
                                sc.expectedImpact === impact,
                            );
                            const colorCls =
                              cell.level === 'Alto'
                                ? 'bg-rose-500/20 border-rose-500/50 hover:bg-rose-500/35 text-rose-100'
                                : cell.level === 'Medio'
                                  ? 'bg-amber-500/20 border-amber-500/50 hover:bg-amber-500/35 text-amber-100'
                                  : 'bg-emerald-500/20 border-emerald-500/50 hover:bg-emerald-500/35 text-emerald-100';
                            return (
                              <button
                                key={`${prob}-${impact}`}
                                type="button"
                                aria-label={`Celda Probabilidad ${prob} Impacto ${impact} (${cell.score} ${cell.level})`}
                                onClick={() => handleSelectHeatmapCell(prob, impact)}
                                className={`h-16 rounded-lg border flex flex-col items-center justify-center p-1 transition cursor-pointer ${colorCls}`}
                              >
                                <span className="font-mono text-base font-bold tabular-nums leading-none">
                                  {cell.score}
                                </span>
                                <span className="text-[10px] font-mono opacity-85 mt-0.5">
                                  {cell.level}
                                </span>
                                {placed.length > 0 && (
                                  <span className="text-[9px] font-mono bg-slate-950/80 px-1.5 rounded text-emerald-300 mt-0.5">
                                    ✓ R{RISK_HEATMAP_SCENARIOS.indexOf(placed[0]) + 1}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {heatmapFeedback && (
                      <div
                        className={`rounded-lg p-3 border text-xs leading-relaxed ${
                          heatmapFeedback.ok
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        {heatmapFeedback.msg}
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* B. BIA RTO/RPO Inheritance for srv-fisios */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Activity className="w-4 h-4 text-teal-400" />
                      Análisis de Impacto (BIA) · Herencia de Requisitos en srv-fisios
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Un servidor hereda de forma independiente el RTO y el RPO más exigentes (más
                      cortos) de todos los procesos a los que da servicio.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-teal-300 tabular-nums">
                    {biaSolvedCount}/3 verificaciones
                  </span>
                </div>

                {/* BIA Processes Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 font-mono text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Proceso de Clínica Fisios</th>
                        <th className="px-3 py-2">C / I / D</th>
                        <th className="px-3 py-2">RTO (parón máx.)</th>
                        <th className="px-3 py-2">RPO (pérdida máx.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950/60">
                      {CLINIC_BIA_PROCESSES.map((proc) => (
                        <tr key={proc.id}>
                          <td className="px-3 py-2 font-medium text-slate-100">
                            {proc.processName}
                            <div className="text-[10px] font-mono text-slate-400">
                              {proc.systems}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono text-slate-300">
                            {proc.confidentiality[0]} / {proc.integrity[0]} / {proc.availability[0]}
                          </td>
                          <td className="px-3 py-2 font-mono text-amber-300 font-semibold">
                            {proc.rtoLabel}
                          </td>
                          <td className="px-3 py-2 font-mono text-teal-300 font-semibold">
                            {proc.rpoLabel}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 3 Interactive BIA Inheritance Checks */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 space-y-2">
                    <div className="text-xs font-semibold text-white">
                      1. ¿Qué RTO hereda srv-fisios?
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[2, 4, 24].map((h) => {
                        const picked = biaRtoAnswer === h;
                        const ok = picked && h === inheritedBia.inheritedRtoHours;
                        return (
                          <button
                            key={h}
                            type="button"
                            onClick={() => {
                              setBiaRtoAnswer(h);
                              soundEngine.play(
                                h === inheritedBia.inheritedRtoHours ? 'success' : 'error',
                              );
                            }}
                            className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                              ok
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : picked
                                  ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-teal-400'
                            }`}
                          >
                            {h} horas
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 space-y-2">
                    <div className="text-xs font-semibold text-white">
                      2. ¿Qué RPO hereda srv-fisios?
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[4, 24, 168].map((h) => {
                        const picked = biaRpoAnswer === h;
                        const ok = picked && h === inheritedBia.inheritedRpoHours;
                        return (
                          <button
                            key={h}
                            type="button"
                            onClick={() => {
                              setBiaRpoAnswer(h);
                              soundEngine.play(
                                h === inheritedBia.inheritedRpoHours ? 'success' : 'error',
                              );
                            }}
                            className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                              ok
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : picked
                                  ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                  : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-teal-400'
                            }`}
                          >
                            {h === 24 ? '24h (1 día)' : h === 168 ? '1 semana' : `${h} horas`}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3 space-y-2">
                    <div className="text-xs font-semibold text-white">
                      3. Copia semanal del viernes (7 días): ¿cumple RPO de 1 día?
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setBiaNightlyAnswer('no');
                          soundEngine.play('success');
                        }}
                        className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                          biaNightlyAnswer === 'no'
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        No (pierde hasta 7 días)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBiaNightlyAnswer('yes');
                          soundEngine.play('error');
                        }}
                        className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                          biaNightlyAnswer === 'yes'
                            ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                            : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-teal-400'
                        }`}
                      >
                        Sí cumple
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          ) : activeTab === 'budget_drill' ? (
            /* Tab 3: Budget & Residual Risk Sign-Off + Directora Myth + Post-Audit Crisis Drill */
            <div className="space-y-6">
              {/* Mini A11 3-Phase Methodology Bar */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {a11Phases.map((st) => (
                  <div
                    key={st.phaseNumber}
                    className={`rounded-xl border p-3 text-xs space-y-1 ${
                      st.completed
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-[#09101d] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono">
                      <span className="font-bold text-white">{st.title}</span>
                      <span className={st.completed ? 'text-emerald-400' : 'text-amber-300'}>
                        {st.completed ? '✓' : st.syllabusRef}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{st.question}</p>
                  </div>
                ))}
              </div>

              {/* Section A: 2.000 € Budget (Ficha A11) & Residual Risk Sign-Off */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-emerald-400" />
                      Plan de Implantación Presupuestado (2.000 €) y Acta de Riesgo Residual
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      A11/A14: Marta dispone de <strong>2.000 €</strong> para proteger la clínica en
                      proporción al riesgo con responsables claros. El riesgo residual{' '}
                      <strong>nunca es cero</strong> y Dirección lo acepta por escrito.
                    </p>
                  </div>
                  <div
                    className={`px-3 py-1.5 rounded-lg border font-mono text-xs font-bold tabular-nums ${
                      budgetEval.overBudget
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                        : 'bg-slate-900 border-slate-700 text-emerald-300'
                    }`}
                  >
                    Gastado: {budgetEval.spent.toLocaleString('es-ES')} € /{' '}
                    {INITIAL_CONSULTANT_BUDGET.toLocaleString('es-ES')} €
                  </div>
                </div>

                {/* Budget Progress Bar */}
                <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all ${
                      budgetEval.overBudget
                        ? 'bg-rose-500'
                        : budgetEval.hasDisproportionateChoice
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{
                      width: `${Math.min(100, Math.round((budgetEval.spent / INITIAL_CONSULTANT_BUDGET) * 100))}%`,
                    }}
                  />
                </div>

                {/* Safeguard Toggle Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {BUDGET_SAFEGUARDS.map((sg) => {
                    const checked = selectedSafeguards.includes(sg.id);
                    return (
                      <button
                        key={sg.id}
                        type="button"
                        data-testid={`safeguard-${sg.id}`}
                        onClick={() => {
                          soundEngine.play('key');
                          setSelectedSafeguards((prev) =>
                            prev.includes(sg.id)
                              ? prev.filter((id) => id !== sg.id)
                              : [...prev, sg.id],
                          );
                        }}
                        className={`text-left rounded-xl border p-3.5 transition cursor-pointer space-y-1.5 ${
                          checked
                            ? sg.isDisproportionateTrap
                              ? 'bg-rose-500/15 border-rose-400'
                              : 'bg-emerald-500/15 border-emerald-400'
                            : 'bg-slate-950/70 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold text-teal-300">
                            Tipo {sg.type} · {sg.cost.toLocaleString('es-ES')} € · Resp.: {sg.owner}
                          </span>
                          <span className="text-xs font-mono text-white">
                            {checked ? '✓ Incluida' : '+ Añadir'}
                          </span>
                        </div>
                        <div className="text-xs sm:text-sm font-semibold text-white">{sg.name}</div>
                        <p className="text-[11px] text-slate-400 leading-snug">{sg.description}</p>
                      </button>
                    );
                  })}
                </div>

                {/* Warning if disproportionate trap or over budget */}
                {budgetEval.disproportionateReason && (
                  <div
                    data-testid="disproportionate-warning"
                    className="rounded-lg bg-rose-500/15 border border-rose-500/40 p-3 flex items-start gap-2.5 text-xs text-rose-200"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{budgetEval.disproportionateReason}</span>
                  </div>
                )}

                {/* Live Residual Risk Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-900 font-mono text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Riesgo de Clínica Fisios</th>
                        <th className="px-3 py-2">Riesgo Inicial (P×I)</th>
                        <th className="px-3 py-2">Riesgo Residual (Nunca 0)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-950/60">
                      {budgetEval.risks.map((r) => (
                        <tr key={r.id}>
                          <td className="px-3 py-2 text-slate-100 font-medium">{r.label}</td>
                          <td className="px-3 py-2 font-mono text-slate-400">
                            {r.initialProb} × {r.initialImpact} = {r.initialScore}
                          </td>
                          <td className="px-3 py-2 font-mono font-bold">
                            <span
                              className={
                                r.residualLevel === 'Bajo'
                                  ? 'text-emerald-300'
                                  : r.residualLevel === 'Medio'
                                    ? 'text-amber-300'
                                    : 'text-rose-300'
                              }
                            >
                              {r.residualProb} × {r.residualImpact} = {r.residualScore} (
                              {r.residualLevel})
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Sign-Off CTA */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="text-xs text-slate-300">
                    {progress.consultantExtras.budgetResidualSigned ? (
                      <span className="text-emerald-300 font-semibold">
                        ✓ Acta de Riesgo Residual firmada con Marta (presupuesto de 2.000 € aprobado).
                      </span>
                    ) : budgetEval.signBlockReason ? (
                      <span className="text-amber-200">{budgetEval.signBlockReason}</span>
                    ) : (
                      <span className="text-emerald-200">
                        Plan proporcionado y dentro de los 2.000 €. Listo para firma de Marta.
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid="sign-residual-btn"
                    disabled={!budgetEval.canSignAcceptance}
                    onClick={() => {
                      soundEngine.play('victory');
                      onUpdateExtras({
                        budgetResidualSigned: true,
                        selectedSafeguardIds: selectedSafeguards,
                      });
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                      budgetEval.canSignAcceptance
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {progress.consultantExtras.budgetResidualSigned
                      ? 'Actualizar Acta Firmada'
                      : 'Firmar Acta de Riesgo Residual con Marta'}
                  </button>
                </div>
              </section>

              {/* Section B: Marta Cyber-Insurance Myth */}
              {martaMyth && (
                <ClientMythCard
                  myth={martaMyth}
                  alreadyDebunked={Boolean(progress.consultantExtras.debunkedMyths[martaMyth.id])}
                  onDebunked={onDebunkMyth}
                />
              )}

              {/* Section C: Post-Audit Crisis Drill ("Ransomware Lunes 18:00") */}
              <section className="rounded-xl bg-[#09101d] border border-rose-500/35 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Siren className="w-4 h-4 text-rose-400" />
                      Simulacro de Crisis Post-Auditoría · «Ransomware Lunes 18:00»
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pon a prueba tu auditoría ante un incidente real de ransomware. Tus hallazgos
                      técnicos y el presupuesto firmado suman puntos al resultado final en 3 ejes.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-rose-300 tabular-nums">
                    Decisiones: {answeredDrillCount}/{CRISIS_DRILL_EVENTS.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {CRISIS_DRILL_EVENTS.map((ev) => {
                    const chosenIdx = drillChoices[ev.id];
                    const chosenOpt = chosenIdx !== undefined ? ev.options[chosenIdx] : null;
                    return (
                      <article
                        key={ev.id}
                        className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2.5"
                      >
                        <div className="text-[11px] font-mono text-rose-300 font-semibold">
                          {ev.timeLabel}
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-white">{ev.headline}</h4>
                        <p className="text-xs text-slate-300 leading-relaxed">{ev.situation}</p>
                        <div className="space-y-1.5">
                          {ev.options.map((opt, idx) => {
                            const isPicked = chosenIdx === idx;
                            return (
                              <button
                                key={idx}
                                type="button"
                                data-testid={`drill-${ev.id}-opt-${idx}`}
                                onClick={() => {
                                  setDrillChoices((prev) => ({ ...prev, [ev.id]: idx }));
                                  soundEngine.play(opt.technicalDelta >= 15 ? 'success' : 'error');
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                  isPicked
                                    ? opt.technicalDelta >= 15
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                      : 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        {chosenOpt && (
                          <p
                            className={`text-xs rounded-lg p-2.5 border ${
                              chosenOpt.technicalDelta >= 15
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                            }`}
                          >
                            {chosenOpt.outcome}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    data-testid="finish-crisis-drill-btn"
                    disabled={answeredDrillCount < CRISIS_DRILL_EVENTS.length}
                    onClick={() => {
                      const evaluation = evaluateCrisisDrill(
                        progress,
                        progress.consultantExtras,
                        drillChoices,
                      );
                      setDrillResult(evaluation);
                      soundEngine.play('victory');
                      onUpdateExtras({
                        crisisDrillCompleted: true,
                        crisisScores: {
                          technical: evaluation.technical,
                          risk: evaluation.risk,
                          executive: evaluation.executive,
                          overallGrade: evaluation.overallGrade,
                        },
                      });
                    }}
                    className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
                      answeredDrillCount === CRISIS_DRILL_EVENTS.length
                        ? 'bg-teal-400 hover:bg-teal-300 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Evaluar Simulacro de Crisis ({answeredDrillCount}/{CRISIS_DRILL_EVENTS.length})
                  </button>
                </div>

                {/* 3-Axis Consultant Scorecard Result */}
                {drillResult && (
                  <div
                    data-testid="crisis-drill-scorecard"
                    className="rounded-xl bg-emerald-500/10 border border-emerald-500/40 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-emerald-200 font-display font-bold text-sm">
                        <Award className="w-5 h-5 text-emerald-400" />
                        <span>
                          Evaluación de Consultor en 3 Ejes · Calificación:{' '}
                          {drillResult.overallGrade}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5 text-center font-mono">
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400">Eje Técnico</div>
                        <div className="text-lg font-bold text-sky-300 tabular-nums">
                          {drillResult.technical}/100
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400">Eje Riesgos</div>
                        <div className="text-lg font-bold text-amber-300 tabular-nums">
                          {drillResult.risk}/100
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5">
                        <div className="text-[10px] text-slate-400">Eje Dirección</div>
                        <div className="text-lg font-bold text-emerald-300 tabular-nums">
                          {drillResult.executive}/100
                        </div>
                      </div>
                    </div>
                    {drillResult.clinicReadinessBonuses.length > 0 && (
                      <div className="space-y-1 text-[11px] text-emerald-200">
                        {drillResult.clinicReadinessBonuses.map((b, i) => (
                          <div key={i}>✓ {b}</div>
                        ))}
                      </div>
                    )}
                    {drillResult.clinicReadinessGaps.length > 0 && (
                      <div className="space-y-1 text-[11px] text-amber-200">
                        {drillResult.clinicReadinessGaps.map((g, i) => (
                          <div key={i}>• Pendiente en clínica: {g}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          ) : activeTab === 'rat' ? (
            /* Tab 4: RAT & RGPD Assistant (Ficha A11) */
            <div className="space-y-4">
              <section className="rounded-xl bg-[#09101d] border border-sky-500/35 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Asistente del Registro de Actividades de Tratamiento (RAT · RGPD · Ficha A11)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      La ficha A11 detecta que Clínica Fisios <strong>no tiene RAT</strong> pese a tratar datos de salud (categoría especial Art. 9 RGPD). Clasifica correctamente la categoría de datos y la base legal de sus 4 actividades reales.
                    </p>
                  </div>
                  <span
                    data-testid="rat-progress-badge"
                    className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-bold ${
                      ratEval.passed
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-sky-300'
                    }`}
                  >
                    {ratEval.passed
                      ? '✓ RAT Registrado (4/4)'
                      : `${ratEval.correctCount}/${ratEval.total} actividades válidas`}
                  </span>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {RAT_ACTIVITIES.map((act) => {
                  const sel = ratSelections[act.id] ?? { category: '', basis: '' };
                  const catOk = sel.category === act.correctCategory;
                  const basisOk = sel.basis === act.correctLegalBasis;
                  const bothOk = catOk && basisOk;
                  return (
                    <article
                      key={act.id}
                      data-testid={`rat-card-${act.id}`}
                      className={`rounded-xl border p-4 space-y-3 ${
                        bothOk
                          ? 'bg-emerald-950/20 border-emerald-500/45'
                          : 'bg-[#09101d] border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono text-sky-300">{act.system}</div>
                          <h4 className="text-sm font-bold text-white">{act.activity}</h4>
                        </div>
                        {bothOk && (
                          <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                            ✓ Válida
                          </span>
                        )}
                      </div>

                      <div className="space-y-2.5 text-xs">
                        <label className="block space-y-1">
                          <span className="text-[11px] font-mono text-slate-400">
                            1. Categoría de datos tratados:
                          </span>
                          <select
                            aria-label={`Categoría de datos para ${act.activity}`}
                            value={sel.category}
                            onChange={(e) => {
                              const val = e.target.value;
                              soundEngine.play(val === act.correctCategory ? 'success' : 'error');
                              setRatSelections((prev) => ({
                                ...prev,
                                [act.id]: {
                                  category: val,
                                  basis: prev[act.id]?.basis ?? '',
                                },
                              }));
                            }}
                            className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-white focus:outline-none ${
                              sel.category
                                ? catOk
                                  ? 'border-emerald-400'
                                  : 'border-rose-400'
                                : 'border-slate-700'
                            }`}
                          >
                            <option value="">-- Selecciona categoría --</option>
                            {act.categoryOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block space-y-1">
                          <span className="text-[11px] font-mono text-slate-400">
                            2. Base jurídica / legitimación RGPD:
                          </span>
                          <select
                            aria-label={`Base legal para ${act.activity}`}
                            value={sel.basis}
                            onChange={(e) => {
                              const val = e.target.value;
                              soundEngine.play(val === act.correctLegalBasis ? 'success' : 'error');
                              setRatSelections((prev) => ({
                                ...prev,
                                [act.id]: {
                                  category: prev[act.id]?.category ?? '',
                                  basis: val,
                                },
                              }));
                            }}
                            className={`w-full px-3 py-2 rounded-lg bg-slate-950 border text-xs text-white focus:outline-none ${
                              sel.basis
                                ? basisOk
                                  ? 'border-emerald-400'
                                  : 'border-rose-400'
                                : 'border-slate-700'
                            }`}
                          >
                            <option value="">-- Selecciona base legal --</option>
                            {act.legalBasisOptions.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 px-3 py-2 text-[11px] text-slate-300 space-y-1">
                        <div>
                          <strong className="text-slate-400">Responsable / Encargado:</strong>{' '}
                          {act.processor}
                        </div>
                        {bothOk && <div className="text-emerald-300">{act.note}</div>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ) : activeTab === 'month6' ? (
            /* Tab 5: Month-6 PDCA Review (Step 5 of A14 & ISO 27001) */
            <div className="space-y-4">
              <section className="rounded-xl bg-[#09101d] border border-orange-500/35 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">
                    Ciclo de Revisión Mes 6 · Paso 5 de A14 y Mejora Continua PDCA (ISO/IEC 27001)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Un análisis de riesgos no se hace una sola vez: hay que revisarlo periódicamente y ante altas, bajas, fallos de copias o nuevos equipos/vulnerabilidades (pág. 40 y 55–56).
                  </p>
                </div>
                <span
                  data-testid="month6-progress-badge"
                  className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-bold ${
                    month6Eval.passed
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-orange-300'
                  }`}
                >
                  {month6Eval.passed
                    ? '✓ Ciclo PDCA Superado (4/4)'
                    : `${month6Eval.correctCount}/${month6Eval.total} hitos resueltos`}
                </span>
              </section>

              <div className="space-y-3">
                {MONTH6_PDCA_EVENTS.map((ev) => {
                  const picked = month6Answers[ev.id];
                  const isOk = picked === ev.correctOptionId;
                  return (
                    <article
                      key={ev.id}
                      data-testid={`month6-card-${ev.id}`}
                      className={`rounded-xl border p-4 space-y-2.5 ${
                        isOk
                          ? 'bg-emerald-950/20 border-emerald-500/40'
                          : 'bg-[#09101d] border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono font-bold text-orange-300">
                          {ev.monthTag}
                        </span>
                        {isOk && (
                          <span className="text-xs font-mono font-bold text-emerald-400">
                            ✓ Correcta
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                        {ev.trigger}
                      </p>
                      <div className="space-y-1.5">
                        {ev.options.map((opt) => {
                          const selected = picked === opt.id;
                          const right = selected && opt.id === ev.correctOptionId;
                          const wrong = selected && opt.id !== ev.correctOptionId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setMonth6Answers((prev) => ({ ...prev, [ev.id]: opt.id }));
                                soundEngine.play(
                                  opt.id === ev.correctOptionId ? 'success' : 'error',
                                );
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                right
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : wrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-orange-400/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {isOk && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                          {ev.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : !examUnlocked ? (
            /* Locked Exam State */
            <div className="rounded-2xl bg-[#09101d] border border-slate-800 p-8 text-center max-w-xl mx-auto space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Examen Final MF0486 bloqueado
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Antes de realizar la evaluación final de 15 preguntas sobre todo el temario MF0486,
                debes completar las auditorías prácticas de las 5 salas previas.
              </p>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 text-left space-y-1.5">
                <div className="text-xs font-mono text-amber-300 font-semibold">
                  Misiones previas pendientes:
                </div>
                {missingPrereqs.map((item) => (
                  <div key={item} className="text-xs text-slate-300 font-mono">
                    • {item}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Volver a la clínica para completarlas
              </button>
            </div>
          ) : examResult ? (
            /* Exam Result & Detailed Breakdown */
            <div className="space-y-5">
              <div
                className={`rounded-2xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
                  examResult.passed
                    ? 'bg-emerald-500/15 border-emerald-500/40'
                    : 'bg-rose-500/15 border-rose-500/40'
                }`}
              >
                <div className="space-y-1">
                  <div className="text-xs font-mono text-slate-300">
                    Resultado Examen Final MF0486
                  </div>
                  <div className="font-display text-3xl font-extrabold text-white tabular-nums">
                    Nota: {examResult.gradeOutOf10} / 10
                  </div>
                  <div className="text-sm text-slate-200 tabular-nums">
                    {examResult.correctCount} aciertos de {examResult.totalQuestions} preguntas ·{' '}
                    {examResult.passed ? 'APROBADO' : 'NECESITA REPASO (mínimo 5,0)'}
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleResetExam}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Repetir examen</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              {/* Block-by-block breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {Object.entries(examResult.blockScores).map(([block, score]) => (
                  <div
                    key={block}
                    className="rounded-xl bg-[#09101d] border border-slate-800 p-3 text-center"
                  >
                    <div className="text-[11px] font-mono text-slate-400">{block}</div>
                    <div className="text-lg font-mono font-bold text-white tabular-nums mt-0.5">
                      {score.correct}/{score.total}
                    </div>
                  </div>
                ))}
              </div>

              {/* Mistake Breakdown */}
              {examResult.mistakes.length === 0 ? (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-4 text-sm text-emerald-200">
                  ¡Puntuación perfecta (10/10)! No has cometido ningún fallo en todo el temario
                  MF0486.
                </div>
              ) : (
                <div className="space-y-3">
                  <h3 className="text-sm font-display font-bold text-white">
                    Desglose de fallos ({examResult.mistakes.length})
                  </h3>
                  {examResult.mistakes.map((m) => (
                    <div
                      key={m.questionId}
                      className="rounded-xl bg-[#09101d] border border-rose-500/30 p-4 space-y-2 text-xs sm:text-sm"
                    >
                      <div className="text-xs font-mono text-rose-300">
                        Pregunta #{m.questionId} · Bloque {m.block}
                      </div>
                      <p className="text-slate-100 font-medium">{m.question}</p>
                      <div className="text-rose-300">
                        <strong>Tu respuesta:</strong> {m.selectedOption}
                      </div>
                      <div className="text-emerald-300">
                        <strong>Respuesta correcta:</strong> {m.correctOption}
                      </div>
                      <p className="text-slate-300 pt-1 border-t border-slate-800 text-xs">
                        {m.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Active 15-Question Exam Form */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#09101d] border border-slate-800 p-3.5">
                <div className="text-xs sm:text-sm text-slate-200">
                  Responde las <strong>15 preguntas</strong> sobre todo el temario MF0486
                  (A03-A04, N1, N2, N3-N4 y A11-A14).
                </div>
                <span className="text-xs font-mono text-teal-300 tabular-nums font-bold">
                  Respondidas: {answeredExamCount}/15
                </span>
              </div>

              {FINAL_EXAM_QUESTIONS.map((q) => {
                const selected = examAnswers[q.id];
                return (
                  <article
                    key={q.id}
                    className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-teal-300 font-semibold">
                        Pregunta {q.id} de 15 · Bloque {q.block}
                      </span>
                      {selected !== undefined && (
                        <span className="text-slate-400">Seleccionada</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed">{q.question}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, optIdx) => {
                        const isSelected = selected === optIdx;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleSelectExamOption(q.id, optIdx)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
                              isSelected
                                ? 'bg-teal-400/20 border-teal-400 text-white font-medium'
                                : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}

              {examValidationError && (
                <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3.5 flex items-center gap-2.5 text-xs sm:text-sm text-rose-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{examValidationError}</span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSubmitExam}
                  className="px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm transition cursor-pointer"
                >
                  Corregir Examen Final ({answeredExamCount}/15)
                </button>
              </div>
            </div>
          )}

          {/* Gemini NPC Hint Box */}
          <NpcHintBox
            npcId="marta"
            npcName="Marta"
            challengeTitle={
              activeTab === 'pdc'
                ? 'Clasificador P/D/C, Regla 3-2-1 y Evitar vs Reducir riesgo'
                : activeTab === 'heatmap'
                  ? 'Mapa de Calor 3×3 (Probabilidad × Impacto) y Herencia BIA (RTO 2h / RPO 24h)'
                  : activeTab === 'budget_drill'
                    ? 'Presupuesto Proporcionado (2.000 €), Riesgo Residual y Simulacro de Ransomware'
                    : activeTab === 'rat'
                      ? 'Registro de Actividades de Tratamiento (RAT · RGPD · Ficha A11)'
                      : activeTab === 'month6'
                        ? 'Ciclo de Revisión Mes 6 · Paso 5 de A14 y PDCA (ISO 27001)'
                        : 'Examen Final MF0486 (15 preguntas)'
            }
            challengeContext={
              activeTab === 'pdc'
                ? 'Clasificación de salvaguardas en Preventiva (antes), Detección (durante/después) y Correctiva (después), regla 3-2-1 contra ransomware (copia desconectada y probada) y diferencia entre evitar vs reducir un riesgo.'
                : activeTab === 'heatmap'
                  ? 'Mapa de calor cualitativo 3x3 A14 (Bajo 1-2 verde, Medio 3-4 amarillo incluyendo R7=3, Alto 6-9 rojo) y Análisis de Impacto (BIA) donde srv-fisios hereda el RTO más corto (2h · media mañana) y el RPO más corto (24h · 1 día) de sus procesos.'
                  : activeTab === 'budget_drill'
                    ? 'Proporcionalidad del gasto con presupuesto de 2.000 € de Clínica Fisios (no gastar 1.400 € en un teclado que cuesta 20 €), riesgo residual que nunca es cero y se acepta por escrito, mito de que un seguro transfiere responsabilidad RGPD y respuesta en crisis de ransomware.'
                    : activeTab === 'rat'
                      ? 'Registro de Actividades de Tratamiento (RAT) exigido por RGPD para los 4 tratamientos reales de Clínica Fisios: historias clínicas (datos de salud Art. 9 · asistencia sanitaria), agenda, facturación y nóminas.'
                      : activeTab === 'month6'
                        ? 'Paso 5 de A14 (Revisar) y mejora continua PDCA (ISO 27001): alta con passwd -e, baja el mismo día con usermod -L / -e 1, respuesta ante fallo de copia diaria y actualización de parches y riesgos ante nuevos equipos.'
                        : 'Repaso global MF0486: VirtualBox/SHA-256/Red NAT, Bash/sistemas de ficheros, permisos Linux/ACL/usermod, systemd/ss/journalctl y BIA/RTO/RPO/ISO 27001/ENS.'
            }
          />
        </div>
      </div>
    </div>
  );
}
