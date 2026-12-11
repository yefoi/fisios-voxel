import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Terminal, X, HelpCircle, BookOpen, ShieldAlert, Briefcase } from 'lucide-react';
import { JAVIER_QUIZ_QUESTIONS } from '../../game/missionsData';
import {
  OFFICIAL_ISO_SHA256,
  executeTerminalInput,
  formatTerminalPrompt,
  getAutocompleteSuggestions,
  type PromptStyle,
} from '../../game/terminalEngine';
import { CLIENT_MYTHS } from '../../game/consultantSimEngine';
import {
  ELENA_FORENSIC_CASES,
  THIRD_PARTY_CASES,
  evaluateElenaR10Forensics,
  evaluateThirdPartyAudit,
  type ForensicVerdict,
} from '../../game/advancedLabsEngine';
import type { ConsultantExtras } from '../../game/progressStore';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface JavierLabTerminalProps {
  isAlreadyCompleted: boolean;
  consultantExtras: ConsultantExtras;
  noAssistMode?: boolean;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onComplete: () => void;
  onClose: () => void;
}

interface TermEntry {
  id: number;
  prompt?: string;
  command?: string;
  output: string;
  isError?: boolean;
}

export function JavierLabTerminal({
  isAlreadyCompleted,
  consultantExtras,
  noAssistMode = false,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onComplete,
  onClose,
}: JavierLabTerminalProps) {
  const [activeTab, setActiveTab] = useState<'lab' | 'r10' | 'providers'>('lab');
  const [promptStyle, setPromptStyle] = useState<PromptStyle>('debian');
  const [auditLoggingEnabled, setAuditLoggingEnabled] = useState<boolean>(
    consultantExtras.elenaR10Solved,
  );
  const [forensicVerdicts, setForensicVerdicts] = useState<Record<string, ForensicVerdict>>(() =>
    consultantExtras.elenaR10Solved
      ? Object.fromEntries(ELENA_FORENSIC_CASES.map((c) => [c.id, c.correctVerdict]))
      : {},
  );
  const [providerAnswers, setProviderAnswers] = useState<Record<string, string>>(() =>
    consultantExtras.thirdPartyAudited
      ? Object.fromEntries(THIRD_PARTY_CASES.map((c) => [c.id, c.correctOptionId]))
      : {},
  );
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [entries, setEntries] = useState<TermEntry[]>([
    {
      id: 1,
      output: [
        'Bienvenido a portatil-auditor · Portátil del Técnico Autónomo (Debian GNU/Linux 12).',
        'Atajos reales activos: ↑/↓ historial · Tab autocompletar · Ctrl+C cancelar línea.',
        "Escribe 'help' o 'ls -la' para empezar.",
      ].join('\n'),
    },
  ]);

  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted
      ? { 'carlos-sha256': true, 'carlos-head': true }
      : ({} as Record<string, boolean>),
  );
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [solvedQuizIds, setSolvedQuizIds] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted
      ? Object.fromEntries(JAVIER_QUIZ_QUESTIONS.map((q) => [q.id, true]))
      : {},
  );
  const [completionSent, setCompletionSent] = useState(isAlreadyCompleted);

  const termScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(2);

  const elenaMyths = CLIENT_MYTHS.filter((m) => m.npcId === 'elena');
  const shaDone = Boolean(completedTasks['carlos-sha256']);
  const headDone = Boolean(completedTasks['carlos-head']);
  const solvedQuizCount = Object.values(solvedQuizIds).filter(Boolean).length;
  const totalQuiz = JAVIER_QUIZ_QUESTIONS.length;
  const allSolved = shaDone && headDone && solvedQuizCount === totalQuiz;

  const r10Eval = evaluateElenaR10Forensics(auditLoggingEnabled, forensicVerdicts);
  const thirdPartyEval = evaluateThirdPartyAudit(providerAnswers);

  useEffect(() => {
    if (r10Eval.passed && !consultantExtras.elenaR10Solved) {
      onUpdateExtras({ elenaR10Solved: true });
    }
  }, [r10Eval.passed, consultantExtras.elenaR10Solved, onUpdateExtras]);

  useEffect(() => {
    if (thirdPartyEval.passed && !consultantExtras.thirdPartyAudited) {
      onUpdateExtras({ thirdPartyAudited: true });
    }
  }, [thirdPartyEval.passed, consultantExtras.thirdPartyAudited, onUpdateExtras]);

  useEffect(() => {
    if (allSolved && !completionSent) {
      setCompletionSent(true);
      soundEngine.play('victory');
      onComplete();
    }
  }, [allSolved, completionSent, onComplete]);

  useEffect(() => {
    if (termScrollRef.current) {
      termScrollRef.current.scrollTop = termScrollRef.current.scrollHeight;
    }
  }, [entries]);

  const currentPrompt = formatTerminalPrompt('elena', promptStyle);

  function runCommand(rawCmd: string) {
    const trimmed = rawCmd.trim();
    const res = executeTerminalInput(trimmed, 'elena');

    if (trimmed) {
      setHistory((prev) => [...prev, trimmed]);
    }
    setHistoryCursor(-1);
    setSuggestions([]);
    setInputValue('');

    if (res.clear) {
      setEntries([]);
      soundEngine.play('key');
      return;
    }

    setEntries((prev) => [
      ...prev,
      {
        id: nextIdRef.current++,
        prompt: currentPrompt,
        command: trimmed,
        output: res.output,
        isError: res.isError,
      },
    ]);

    if (res.completedTaskIds.length > 0) {
      soundEngine.play('success');
      setCompletedTasks((prev) => {
        const next = { ...prev };
        res.completedTaskIds.forEach((id) => {
          next[id] = true;
        });
        return next;
      });
    } else if (res.isError) {
      soundEngine.play('error');
    } else {
      soundEngine.play('key');
    }
  }

  function handleTerminalKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      soundEngine.play('key');
      setEntries((prev) => [
        ...prev,
        {
          id: nextIdRef.current++,
          prompt: currentPrompt,
          command: `${inputValue}^C`,
          output: '',
        },
      ]);
      setInputValue('');
      setHistoryCursor(-1);
      setSuggestions([]);
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      runCommand(inputValue);
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx =
        historyCursor === -1 ? history.length - 1 : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextIdx);
      setInputValue(history[nextIdx]);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (history.length === 0 || historyCursor === -1) return;
      if (historyCursor >= history.length - 1) {
        setHistoryCursor(-1);
        setInputValue('');
      } else {
        const nextIdx = historyCursor + 1;
        setHistoryCursor(nextIdx);
        setInputValue(history[nextIdx]);
      }
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const matches = getAutocompleteSuggestions(inputValue, 'elena');
      if (matches.length === 1) {
        const parts = inputValue.split(' ');
        parts[parts.length - 1] = matches[0];
        setInputValue(parts.join(' ') + (parts.length === 1 ? ' ' : ''));
        setSuggestions([]);
        soundEngine.play('key');
      } else if (matches.length > 1) {
        setSuggestions(matches);
      }
    }
  }

  function answerQuiz(qId: string, optIdx: number, correctIdx: number) {
    setSelectedOptions((prev) => ({ ...prev, [qId]: optIdx }));
    if (optIdx === correctIdx) {
      soundEngine.play('success');
      setSolvedQuizIds((prev) => ({ ...prev, [qId]: true }));
    } else {
      soundEngine.play('error');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="javier-lab-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="elena" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-emerald-300">
                Administración · Elena (teletrabajo viernes) & Lab Portátil N1 (A03–A05 / R10)
              </div>
              <h2
                id="javier-lab-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                Teletrabajo de Elena y Lab Portátil N1 (SHA-256 / VirtualBox)
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block text-xs font-mono text-slate-300 tabular-nums">
              Práctica: {(shaDone ? 1 : 0) + (headDone ? 1 : 0)}/2 · Teoría: {solvedQuizCount}/
              {totalQuiz}
            </div>
            <button
              type="button"
              onClick={onOpenManual}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Manual A03–A05</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Laboratorio de Administración y Técnico"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de Administración y Elena"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lab'}
            onClick={() => setActiveTab('lab')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'lab'
                ? 'border-emerald-400 text-emerald-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>1. Terminal N1, SHA-256 y VM</span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-elena-r10"
            aria-selected={activeTab === 'r10'}
            onClick={() => setActiveTab('r10')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'r10'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>
              2. Forense R10 & Teletrabajo Viernes ({r10Eval.correctCount}/{r10Eval.total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-elena-providers"
            aria-selected={activeTab === 'providers'}
            onClick={() => setActiveTab('providers')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'providers'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>
              3. Terceros y Proveedores ({thirdPartyEval.correctCount}/{thirdPartyEval.total})
            </span>
          </button>
        </div>

        {/* Main Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {allSolved && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>¡Misión de Administración y Lab N1 completada!</strong> Has verificado la
                  huella SHA-256 de la ISO en tu portátil de técnico autónomo, dominado Bash N1 y
                  preparado el teletrabajo seguro de Elena los viernes (VPN y registros R10).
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

          {activeTab === 'lab' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 7 cols: Realistic Bash Terminal */}
            <section className="lg:col-span-7 flex flex-col rounded-xl bg-[#060a12] border border-slate-800 overflow-hidden">
              {/* Terminal Top Bar */}
              <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>bash — portatil-auditor (Técnico autónomo)</span>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  <span className="text-slate-400">Prompt:</span>
                  <button
                    type="button"
                    onClick={() => setPromptStyle('debian')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      promptStyle === 'debian'
                        ? 'bg-emerald-400/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    Debian
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromptStyle('kali')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      promptStyle === 'kali'
                        ? 'bg-sky-400/20 border-sky-400 text-sky-200'
                        : 'bg-slate-950 border-slate-700 text-slate-400'
                    }`}
                  >
                    Kali
                  </button>
                </div>
              </div>

              {/* Practical Task Checklist */}
              <div className="px-3.5 py-2.5 bg-[#0b1220] border-b border-slate-800 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-slate-300">
                    Huella oficial publicada:{' '}
                    <code className="text-amber-300">{OFFICIAL_ISO_SHA256.slice(0, 16)}…</code>
                  </span>
                  <span className="text-[11px] text-slate-400">
                    (sha256sum / Get-FileHash)
                  </span>
                </div>
                {!noAssistMode ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInputValue('sha256sum debian-12-fisios.iso');
                        inputRef.current?.focus();
                      }}
                      className={`px-2.5 py-1 rounded-md border font-mono text-[11px] cursor-pointer transition ${
                        shaDone
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-400'
                      }`}
                    >
                      {shaDone ? '✓' : '1.'} sha256sum debian-12-fisios.iso
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setInputValue('head -n 5 notas.txt');
                        inputRef.current?.focus();
                      }}
                      className={`px-2.5 py-1 rounded-md border font-mono text-[11px] cursor-pointer transition ${
                        headDone
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-emerald-400'
                      }`}
                    >
                      {headDone ? '✓' : '2.'} head -n 5 notas.txt
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] font-mono text-amber-200">
                    Modo Sin Ayudas activo: escribe las órdenes de huella SHA-256 y lectura de cabecera (5 líneas) manualmente.
                  </div>
                )}
              </div>

              {/* Terminal Output Log */}
              <div
                ref={termScrollRef}
                onClick={() => inputRef.current?.focus()}
                className="p-3.5 font-mono text-xs sm:text-[13px] leading-relaxed h-72 overflow-y-auto space-y-2 cursor-text"
              >
                {entries.map((entry) => (
                  <div key={entry.id} className="space-y-0.5">
                    {entry.prompt && (
                      <div className="whitespace-pre-wrap break-all">
                        <span className="text-emerald-400">{entry.prompt}</span>
                        <span className="text-white">{entry.command}</span>
                      </div>
                    )}
                    {entry.output && (
                      <pre
                        className={`whitespace-pre-wrap break-all font-mono ${
                          entry.isError ? 'text-rose-400' : 'text-slate-300'
                        }`}
                      >
                        {entry.output}
                      </pre>
                    )}
                  </div>
                ))}

                {suggestions.length > 0 && (
                  <div className="text-sky-300 text-xs">
                    Autocompletado (Tab): {suggestions.join('   ')}
                  </div>
                )}
              </div>

              {/* Command Input Row */}
              <div className="px-3.5 py-2.5 bg-[#090f1a] border-t border-slate-800 flex items-center gap-2 font-mono text-xs sm:text-[13px]">
                <span className="text-emerald-400 whitespace-pre shrink-0">
                  {promptStyle === 'kali' ? '└─$' : 'tecnico@portatil-auditor:~$'}
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleTerminalKeyDown}
                  aria-label="Línea de órdenes de terminal Bash del portátil de auditoría"
                  placeholder="Escribe una orden (Tab completa, ↑ historial, Ctrl+C corta)..."
                  autoComplete="off"
                  spellCheck={false}
                  className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-slate-600"
                />
                <button
                  type="button"
                  onClick={() => runCommand(inputValue)}
                  className="px-3 py-1 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                >
                  Ejecutar
                </button>
              </div>
            </section>

            {/* Right 5 cols: 4 VirtualBox & Bash Conceptual Questions */}
            <section className="lg:col-span-5 space-y-3">
              <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
                <HelpCircle className="w-4 h-4 text-emerald-400" />
                <span>Preguntas de Laboratorio ({solvedQuizCount}/{totalQuiz})</span>
              </div>

              <div className="space-y-3 max-h-[26rem] overflow-y-auto pr-1">
                {JAVIER_QUIZ_QUESTIONS.map((q, idx) => {
                  const chosen = selectedOptions[q.id];
                  const solved = Boolean(solvedQuizIds[q.id]);

                  return (
                    <article
                      key={q.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-emerald-300 font-semibold">
                          {idx + 1}. {q.category}
                        </span>
                        {solved && (
                          <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                            ✓ Resuelta
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-slate-100 leading-snug">{q.prompt}</p>

                      {q.codeSnippet && (
                        <code className="block px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-amber-300">
                          {q.codeSnippet}
                        </code>
                      )}

                      <div className="space-y-1.5">
                        {q.options.map((opt, optIdx) => {
                          const isPicked = chosen === optIdx;
                          const isRight = (isPicked || solved) && optIdx === q.correctIndex;
                          const isWrong = isPicked && optIdx !== q.correctIndex;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => answerQuiz(q.id, optIdx, q.correctIndex)}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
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
                        <p className="text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                          {q.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
          ) : activeTab === 'r10' ? (
            /* Tab 2: R10 Elena PC Logging & Friday Telework Forensics */
            <div className="space-y-4">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-100 leading-relaxed">
                <strong>Riesgo R10 (6 Alto) · Falta de registro en el PC de administración:</strong>{' '}
                Sin registros de auditoría activados es imposible investigar un incidente ni
                demostrar si un acceso del viernes de Elena fue legítimo, un despiste interno o un
                ataque externo (A07, pág. 29).
              </div>

              <button
                type="button"
                data-testid="elena-enable-r10-logging"
                onClick={() => {
                  soundEngine.play('success');
                  setAuditLoggingEnabled(true);
                }}
                className={`w-full text-left rounded-xl border p-4 flex items-center justify-between gap-3 cursor-pointer transition ${
                  auditLoggingEnabled
                    ? 'bg-emerald-500/15 border-emerald-400 text-emerald-100'
                    : 'bg-[#09101d] border-amber-500/40 text-slate-100 hover:border-amber-400'
                }`}
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    Paso 1: Activar auditoría persistente en PC de Elena y copiar logs fuera del servidor
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Habilita eventos de inicio de sesión (4624/4625) en Windows + <code>journald</code> persistente en Linux.
                  </div>
                </div>
                <span className="font-mono text-xs font-bold shrink-0">
                  {auditLoggingEnabled ? '✓ LOGS ACTIVOS' : 'ACTIVAR REGISTROS'}
                </span>
              </button>

              <div className="space-y-3">
                {ELENA_FORENSIC_CASES.map((ev) => {
                  const picked = forensicVerdicts[ev.id];
                  const solved = picked === ev.correctVerdict;
                  return (
                    <article
                      key={ev.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-amber-300 font-semibold">
                          {ev.title}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Clasificado
                          </span>
                        )}
                      </div>
                      <pre className="rounded-lg bg-slate-950 border border-slate-800 p-3 font-mono text-[11px] text-slate-200 whitespace-pre-wrap">
                        {ev.logExcerpt.join('\n')}
                      </pre>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {(
                          [
                            ['legitimo', 'Acceso legítimo (VPN viernes)'],
                            ['despiste', 'Despiste interno (LAN)'],
                            ['ataque', 'Ataque externo (fuerza bruta)'],
                          ] as const
                        ).map(([verdict, label]) => {
                          const isPicked = picked === verdict;
                          const isRight = isPicked && verdict === ev.correctVerdict;
                          const isWrong = isPicked && verdict !== ev.correctVerdict;
                          return (
                            <button
                              key={verdict}
                              type="button"
                              onClick={() => {
                                setForensicVerdicts((prev) => ({ ...prev, [ev.id]: verdict }));
                                soundEngine.play(verdict === ev.correctVerdict ? 'success' : 'error');
                              }}
                              className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                                isRight
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : isWrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-amber-400/60'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                      {solved && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                          {ev.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Tab 3: Third-Party External Providers Audit (Ficha A11) */
            <div className="space-y-4">
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 text-xs text-sky-100 leading-relaxed">
                <strong>Gestión de Terceros y Proveedores Externos (Ficha A11):</strong> Clínica
                Fisios depende de una gestoría externa, la empresa de soporte del programa clínico y
                los proveedores de web/correo. Audita sus accesos y contratos RGPD.
              </div>

              <div className="space-y-3">
                {THIRD_PARTY_CASES.map((tp) => {
                  const picked = providerAnswers[tp.id];
                  const solved = picked === tp.correctOptionId;
                  return (
                    <article
                      key={tp.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-sky-300 font-semibold">
                          {tp.provider}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Auditado
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-200">{tp.currentRisk}</p>
                      <div className="space-y-1.5">
                        {tp.options.map((opt) => {
                          const isPicked = picked === opt.id;
                          const isRight = isPicked && opt.id === tp.correctOptionId;
                          const isWrong = isPicked && opt.id !== tp.correctOptionId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setProviderAnswers((prev) => ({ ...prev, [tp.id]: opt.id }));
                                soundEngine.play(
                                  opt.id === tp.correctOptionId ? 'success' : 'error',
                                );
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                isRight
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : isWrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-sky-400/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {solved && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                          {tp.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Client Myth: Instantáneas vs Copias de Seguridad (A03) */}
          {activeTab === 'lab' && elenaMyths.length > 0 && (
            <div className="space-y-3">
              {elenaMyths.map((myth) => (
                <ClientMythCard
                  key={myth.id}
                  myth={myth}
                  alreadyDebunked={Boolean(consultantExtras.debunkedMyths[myth.id])}
                  onDebunked={onDebunkMyth}
                />
              ))}
            </div>
          )}

          {/* Gemini NPC Hint Box */}
          <NpcHintBox
            npcId="elena"
            npcName="Elena"
            challengeTitle="Teletrabajo de Viernes (VPN), SHA-256, VirtualBox y Bash N1"
            challengeContext="El estudiante (técnico autónomo) trabaja desde Administración junto a Elena (que teletrabaja los viernes y gestiona facturación/nóminas con falta de registro R10) comprobando en su portátil de pruebas la huella SHA-256 de una ISO (sha256sum / Get-FileHash), practicando head -n 5 notas.txt, diagnosticando la tortuga verde de VirtualBox (Hyper-V), Red NAT vs NAT, Debian estable vs Kali rolling y el mito de las instantáneas."
          />
        </div>
      </div>
    </div>
  );
}
