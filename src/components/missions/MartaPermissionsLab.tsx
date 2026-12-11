import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  X,
  ShieldAlert,
  KeyRound,
  Lock,
  Terminal,
  UserCheck,
  BookOpen,
  Users,
} from 'lucide-react';
import {
  MARTA_CONCEPT_QUESTIONS,
  MARTA_OCTAL_CHALLENGES,
} from '../../game/missionsData';
import {
  bitsToOctal,
  evaluateLinuxAccess,
  octalToBits,
  octalToSymbolic,
  symbolicToOctal,
} from '../../game/permissionsLogic';
import {
  createInitialMartaState,
  executeMartaConsoleCommand,
  formatHistoriaLs,
  formatRecepcionLs,
  getMartaConsoleAutocomplete,
  type MartaSystemState,
} from '../../game/martaConsoleEngine';
import {
  ACCOUNT_LIFECYCLE_QUESTIONS,
  CLIENT_MYTHS,
  PASSWD_AUDIT_LINES,
} from '../../game/consultantSimEngine';
import type { ConsultantExtras } from '../../game/progressStore';
import { CLINIC_SHIFTS, type ClinicShift } from '../../game/worldLayout';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface MartaPermissionsLabProps {
  isAlreadyCompleted: boolean;
  consultantExtras: ConsultantExtras;
  clinicShift?: ClinicShift;
  noAssistMode?: boolean;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onComplete: () => void;
  onClose: () => void;
}

const TRIAD_LABELS = [
  { label: 'Dueño (u)', offset: 0 },
  { label: 'Grupo (g)', offset: 3 },
  { label: 'Otros (o)', offset: 6 },
];

const BIT_META = [
  { char: 'r', weight: 4, name: 'Leer' },
  { char: 'w', weight: 2, name: 'Escribir' },
  { char: 'x', weight: 1, name: 'Ejecutar / Entrar' },
];

const SINGLE_SET_PRESETS = [
  { perms: '---rwxrwx', label: '---rwxrwx (Trampa: dueña sin permisos)' },
  { perms: 'rw-r-----', label: 'rw-r----- (640 · Dueña rw, grupo r)' },
  { perms: '---------', label: '--------- (000 · Bloqueado salvo root)' },
];

const SINGLE_SET_ACTORS = [
  { id: 'lucia', user: 'lucia', groups: ['lucia', 'fisios'], isRoot: false, label: 'lucia (dueña + grupo fisios)' },
  { id: 'jorge', user: 'jorge', groups: ['jorge', 'fisios'], isRoot: false, label: 'jorge (grupo fisios)' },
  { id: 'invitado', user: 'invitado', groups: ['invitado'], isRoot: false, label: 'invitado (otros)' },
  { id: 'root', user: 'root', groups: ['root'], isRoot: true, label: 'root (UID 0 · admin)' },
] as const;

const N2_REQUIRED_TASKS = [
  { id: 'n2-chmod-770', cmd: 'sudo chmod 770 /srv/recepcion', label: 'Quitar 777 → 770 (R1)' },
  { id: 'n2-lock-laura', cmd: 'sudo usermod -L laura', label: 'Bloquear exfisio laura (R5)' },
  { id: 'n2-usermod-ag', cmd: 'sudo usermod -aG fisios pablo', label: 'Añadir grupo con -aG (pablo)' },
  { id: 'n2-setfacl', cmd: 'setfacl -m u:jorge:r historia.txt', label: 'ACL puntual (jorge)' },
];

interface N2TermEntry {
  id: number;
  prompt?: string;
  command?: string;
  output: string;
  isError?: boolean;
  isWarning?: boolean;
}

export function MartaPermissionsLab({
  isAlreadyCompleted,
  consultantExtras,
  clinicShift = 'morning',
  noAssistMode = false,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onComplete,
  onClose,
}: MartaPermissionsLabProps) {
  const shiftInfo = CLINIC_SHIFTS[clinicShift];
  const [activeTab, setActiveTab] = useState<'translator' | 'concepts' | 'console' | 'lifecycle'>(
    'translator',
  );
  const [uid0Found, setUid0Found] = useState(consultantExtras.accountLifecycleSolved);
  const [uid0Error, setUid0Error] = useState<string | null>(null);
  const [lcChoices, setLcChoices] = useState<Record<string, number>>({});
  const [lcSolved, setLcSolved] = useState<Record<string, boolean>>(() =>
    consultantExtras.accountLifecycleSolved
      ? Object.fromEntries(ACCOUNT_LIFECYCLE_QUESTIONS.map((q) => [q.id, true]))
      : {},
  );

  const luciaMyths = CLIENT_MYTHS.filter((m) => m.npcId === 'lucia');
  const lcSolvedCount = Object.values(lcSolved).filter(Boolean).length;
  const lifecycleAllDone = uid0Found && lcSolvedCount === ACCOUNT_LIFECYCLE_QUESTIONS.length;

  useEffect(() => {
    if (lifecycleAllDone && !consultantExtras.accountLifecycleSolved) {
      onUpdateExtras({ accountLifecycleSolved: true });
    }
  }, [lifecycleAllDone, consultantExtras.accountLifecycleSolved, onUpdateExtras]);

  // Bidirectional Octal <-> Symbolic Sandbox
  const [sandboxBits, setSandboxBits] = useState<boolean[]>(() => octalToBits('640'));
  const [sandboxOctalInput, setSandboxOctalInput] = useState('640');
  const [sandboxSymInput, setSandboxSymInput] = useState('rw-r-----');
  const [sandboxError, setSandboxError] = useState<string | null>(null);

  // Graded Octal Challenges (600, 640, 644, 750, 770)
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [octalAnswerInput, setOctalAnswerInput] = useState('');
  const [bitsAnswer, setBitsAnswer] = useState<boolean[]>(() => Array(9).fill(false));
  const [solvedOctalIds, setSolvedOctalIds] = useState<Record<string, boolean>>({});
  const [octalFeedback, setOctalFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // Interactive Single-Set Rule Visual Simulator (Tab 2)
  const [simPerms, setSimPerms] = useState('---rwxrwx');
  const [simActorId, setSimActorId] = useState<(typeof SINGLE_SET_ACTORS)[number]['id']>('lucia');
  const [simAction, setSimAction] = useState<'r' | 'w' | 'x'>('r');

  // Graded Concept Questions (single-set rule trap, root, /etc/*, setfacl/getfacl)
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [solvedConceptIds, setSolvedConceptIds] = useState<Record<string, boolean>>({});
  const [conceptErrorIds, setConceptErrorIds] = useState<Record<string, boolean>>({});

  // Interactive N2 Remediation Console (Tab 3)
  const [n2State, setN2State] = useState<MartaSystemState>(createInitialMartaState);
  const [n2Input, setN2Input] = useState('');
  const [n2History, setN2History] = useState<string[]>([]);
  const [n2HistoryCursor, setN2HistoryCursor] = useState(-1);
  const [n2Suggestions, setN2Suggestions] = useState<string[]>([]);
  const [n2CompletedTasks, setN2CompletedTasks] = useState<Record<string, boolean>>({});
  const [n2Entries, setN2Entries] = useState<N2TermEntry[]>([
    {
      id: 1,
      output: [
        'Consola N2 conectada a srv-fisios (Recepción · Lucía mañana / Pablo tarde · R1/R3/R5).',
        'Aplica los 4 comandos obligatorios: chmod 770, usermod -L laura, usermod -aG fisios pablo y setfacl a jorge.',
        "Prueba también 'sudo usermod -G fisios pablo' (sin -a) para ver el riesgo real, o escribe 'help'.",
      ].join('\n'),
    },
  ]);

  const n2ScrollRef = useRef<HTMLDivElement | null>(null);
  const n2InputRef = useRef<HTMLInputElement | null>(null);
  const n2NextIdRef = useRef(2);

  const [completionSent, setCompletionSent] = useState(isAlreadyCompleted);

  const solvedOctalCount = Object.values(solvedOctalIds).filter(Boolean).length;
  const solvedConceptCount = Object.values(solvedConceptIds).filter(Boolean).length;
  const solvedN2Count = N2_REQUIRED_TASKS.filter((t) => n2CompletedTasks[t.id]).length;
  const totalOctal = MARTA_OCTAL_CHALLENGES.length;
  const totalConcepts = MARTA_CONCEPT_QUESTIONS.length;
  const totalN2 = N2_REQUIRED_TASKS.length;
  const allSolved =
    solvedOctalCount === totalOctal &&
    solvedConceptCount === totalConcepts &&
    solvedN2Count === totalN2;

  useEffect(() => {
    if (allSolved && !completionSent) {
      setCompletionSent(true);
      soundEngine.play('victory');
      onComplete();
    }
  }, [allSolved, completionSent, onComplete]);

  useEffect(() => {
    if (n2ScrollRef.current) {
      n2ScrollRef.current.scrollTop = n2ScrollRef.current.scrollHeight;
    }
  }, [n2Entries]);

  const currentChallenge = MARTA_OCTAL_CHALLENGES[challengeIdx];
  const activeActor =
    SINGLE_SET_ACTORS.find((a) => a.id === simActorId) ?? SINGLE_SET_ACTORS[0];
  const singleSetEval = evaluateLinuxAccess({
    perms: simPerms,
    owner: 'lucia',
    group: 'fisios',
    actorUser: activeActor.user,
    actorGroups: [...activeActor.groups],
    isRoot: activeActor.isRoot,
    action: simAction,
  });

  function runN2Command(rawCmd: string) {
    const trimmed = rawCmd.trim();
    const res = executeMartaConsoleCommand(trimmed, n2State);
    if (trimmed) {
      setN2History((prev) => [...prev, trimmed]);
    }
    setN2HistoryCursor(-1);
    setN2Suggestions([]);
    setN2Input('');
    setN2State(res.nextState);

    if (res.clear) {
      setN2Entries([]);
      soundEngine.play('key');
      return;
    }

    setN2Entries((prev) => [
      ...prev,
      {
        id: n2NextIdRef.current++,
        prompt: 'tecnico@srv-fisios:~$ ',
        command: trimmed,
        output: res.output,
        isError: res.isError,
        isWarning: res.isWarning,
      },
    ]);

    if (res.completedTaskIds.length > 0) {
      soundEngine.play('success');
      setN2CompletedTasks((prev) => {
        const next = { ...prev };
        res.completedTaskIds.forEach((id) => {
          next[id] = true;
        });
        return next;
      });
    } else if (res.isError || res.isWarning) {
      soundEngine.play('error');
    } else {
      soundEngine.play('key');
    }
  }

  function handleN2KeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      soundEngine.play('key');
      setN2Entries((prev) => [
        ...prev,
        {
          id: n2NextIdRef.current++,
          prompt: 'tecnico@srv-fisios:~$ ',
          command: `${n2Input}^C`,
          output: '',
        },
      ]);
      setN2Input('');
      setN2HistoryCursor(-1);
      setN2Suggestions([]);
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      runN2Command(n2Input);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!n2History.length) return;
      const nextIdx =
        n2HistoryCursor === -1 ? n2History.length - 1 : Math.max(0, n2HistoryCursor - 1);
      setN2HistoryCursor(nextIdx);
      setN2Input(n2History[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!n2History.length || n2HistoryCursor === -1) return;
      if (n2HistoryCursor >= n2History.length - 1) {
        setN2HistoryCursor(-1);
        setN2Input('');
      } else {
        const nextIdx = n2HistoryCursor + 1;
        setN2HistoryCursor(nextIdx);
        setN2Input(n2History[nextIdx]);
      }
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const matches = getMartaConsoleAutocomplete(n2Input);
      if (matches.length === 1) {
        const parts = n2Input.split(' ');
        parts[parts.length - 1] = matches[0];
        setN2Input(parts.join(' ') + ' ');
        setN2Suggestions([]);
      } else if (matches.length > 1) {
        setN2Suggestions(matches);
      }
    }
  }

  // Sandbox handlers
  function toggleSandboxBit(index: number) {
    soundEngine.play('key');
    const next = [...sandboxBits];
    next[index] = !next[index];
    const nextOct = bitsToOctal(next);
    const nextSym = octalToSymbolic(nextOct) || '---------';
    setSandboxBits(next);
    setSandboxOctalInput(nextOct);
    setSandboxSymInput(nextSym);
    setSandboxError(null);
  }

  function handleSandboxOctalChange(val: string) {
    const clean = val.slice(0, 3);
    setSandboxOctalInput(clean);
    const sym = octalToSymbolic(clean);
    if (sym) {
      setSandboxBits(octalToBits(clean));
      setSandboxSymInput(sym);
      setSandboxError(null);
    } else if (clean.length === 3) {
      setSandboxError('Usa tres cifras entre 0 y 7 (ej. 600, 640, 750).');
    } else {
      setSandboxError(null);
    }
  }

  function handleSandboxSymChange(val: string) {
    const clean = val.slice(0, 10);
    setSandboxSymInput(clean);
    const oct = symbolicToOctal(clean);
    if (oct) {
      setSandboxOctalInput(oct);
      setSandboxBits(octalToBits(oct));
      setSandboxError(null);
    } else if (clean.length >= 9) {
      setSandboxError('Formato simbólico: 9 caracteres r/w/x/- (ej. rw-r-----).');
    } else {
      setSandboxError(null);
    }
  }

  // Graded octal challenge check
  function checkOctalChallenge() {
    if (currentChallenge.direction === 'sym2oct') {
      const normalized = octalAnswerInput.trim();
      if (!normalized) {
        setOctalFeedback({
          ok: false,
          msg: 'Introduce un código octal de 3 cifras (ej. 600) antes de comprobar.',
        });
        soundEngine.play('error');
        return;
      }
      if (normalized === currentChallenge.octal) {
        soundEngine.play('success');
        setSolvedOctalIds((prev) => ({ ...prev, [currentChallenge.id]: true }));
        setOctalFeedback({
          ok: true,
          msg: `¡Correcto! ${currentChallenge.symbolic} equivale a ${currentChallenge.octal} (${currentChallenge.scenario}).`,
        });
      } else {
        soundEngine.play('error');
        setOctalFeedback({
          ok: false,
          msg: `No coincide. Suma r=4, w=2, x=1 en cada bloque de 3 letras de ${currentChallenge.symbolic}.`,
        });
      }
    } else {
      const producedOctal = bitsToOctal(bitsAnswer);
      if (producedOctal === currentChallenge.octal) {
        soundEngine.play('success');
        setSolvedOctalIds((prev) => ({ ...prev, [currentChallenge.id]: true }));
        setOctalFeedback({
          ok: true,
          msg: `¡Exacto! ${currentChallenge.octal} corresponde a ${currentChallenge.symbolic}.`,
        });
      } else {
        soundEngine.play('error');
        setOctalFeedback({
          ok: false,
          msg: `Tu combinación actual vale ${producedOctal} (${octalToSymbolic(producedOctal)}), y buscamos ${currentChallenge.octal}.`,
        });
      }
    }
  }

  function selectChallenge(idx: number) {
    setChallengeIdx(idx);
    setOctalAnswerInput('');
    setBitsAnswer(Array(9).fill(false));
    setOctalFeedback(null);
    soundEngine.play('key');
  }

  function handleAnswerConcept(questionId: string, optionIdx: number, correctIdx: number) {
    setSelectedOptions((prev) => ({ ...prev, [questionId]: optionIdx }));
    if (optionIdx === correctIdx) {
      soundEngine.play('success');
      setSolvedConceptIds((prev) => ({ ...prev, [questionId]: true }));
      setConceptErrorIds((prev) => ({ ...prev, [questionId]: false }));
    } else {
      soundEngine.play('error');
      setConceptErrorIds((prev) => ({ ...prev, [questionId]: true }));
    }
  }

  const hintTitle =
    activeTab === 'translator'
      ? `Traductor octal/simbólico (${currentChallenge.octal} / ${currentChallenge.symbolic})`
      : activeTab === 'concepts'
        ? 'Regla de un solo juego, root, /etc/shadow y ACL (setfacl/getfacl)'
        : 'Consola de remediación N2 (chmod 770, chown, usermod -L / -aG y setfacl)';

  const hintContext =
    activeTab === 'translator'
      ? `Reto actual: ${currentChallenge.direction === 'sym2oct' ? `convertir ${currentChallenge.symbolic} a octal` : `marcar los bits rwx para ${currentChallenge.octal}`}. Escenario: ${currentChallenge.scenario}`
      : activeTab === 'concepts'
        ? 'Preguntas sobre la regla de un solo juego (dueño con --- aunque su grupo tenga rwx), privilegios de root UID 0, ficheros /etc/passwd, /etc/group, /etc/shadow y listas ACL setfacl/getfacl.'
        : 'Remediación en consola N2 de Clínica Fisios (R1/R3/R5): cambiar /srv/recepcion de 777 a 770 con sudo chmod, bloquear la cuenta de la exfisioterapeuta laura con sudo usermod -L, añadir a pablo (recepción tarde) al grupo fisios con sudo usermod -aG (sin olvidar -a) y dar lectura ACL a jorge con setfacl -m u:jorge:r historia.txt.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="marta-lab-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="lucia" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-amber-300">
                Recepción ({shiftInfo.label} · {shiftInfo.hours}) · Misión 1 (N2 · R1/R3/R5)
              </div>
              <h2
                id="marta-lab-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                Lab de Permisos y Usuarios · {shiftInfo.receptionistName} (relevo:{' '}
                {clinicShift === 'morning' ? 'Pablo' : 'Lucía'})
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block text-xs font-mono text-slate-300 tabular-nums">
              Retos: {solvedOctalCount + solvedConceptCount + solvedN2Count}/
              {totalOctal + totalConcepts + totalN2}
            </div>
            <button
              type="button"
              onClick={onOpenManual}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Manual A06</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Lab de Permisos"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scenario Alert Strip */}
        <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/25 flex items-center gap-3 text-xs text-amber-100 shrink-0">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            <strong>Incidencia en Recepción (Lucía y Pablo):</strong> cuenta compartida con pósit
            amarillo (R3), carpeta «Todo» / <code className="font-mono text-amber-200">/srv/recepcion</code> en{' '}
            <code className="font-mono text-rose-300">777</code> (R1) y exfisioterapeuta{' '}
            <code className="font-mono text-amber-200">laura</code> aún activa (R5).
          </span>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones del laboratorio de Marta"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'translator'}
            onClick={() => setActiveTab('translator')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'translator'
                ? 'border-teal-400 text-teal-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>
              1. Traductor Octal ({solvedOctalCount}/{totalOctal})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'concepts'}
            onClick={() => setActiveTab('concepts')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'concepts'
                ? 'border-teal-400 text-teal-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>
              2. Regla Un Juego & ACL ({solvedConceptCount}/{totalConcepts})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'console'}
            onClick={() => setActiveTab('console')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'console'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>
              3. Consola N2 ({solvedN2Count}/{totalN2})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lifecycle'}
            onClick={() => setActiveTab('lifecycle')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'lifecycle'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              4. Ciclo de Vida & Mitos ({(uid0Found ? 1 : 0) + lcSolvedCount}/4)
            </span>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {allSolved && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>¡Misión de Recepción completada!</strong> Has eliminado el 777 y dominado
                  permisos Linux, /etc/shadow y ACL.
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

          {activeTab === 'translator' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Left: Interactive Bidirectional Calculator */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-display font-bold text-white">
                    Calculadora Bidireccional (r=4, w=2, x=1)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pulsa los bits o escribe en octal / simbólico para comprobar equivalencias al
                    instante.
                  </p>
                </div>

                {/* Live Octal <-> Symbolic inputs */}
                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-mono text-slate-400">Modo Octal</span>
                    <input
                      type="text"
                      value={sandboxOctalInput}
                      onChange={(e) => handleSandboxOctalChange(e.target.value)}
                      placeholder="640"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-lg font-bold text-teal-300 focus:outline-none focus:border-teal-400 tabular-nums"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[11px] font-mono text-slate-400">Modo Simbólico</span>
                    <input
                      type="text"
                      value={sandboxSymInput}
                      onChange={(e) => handleSandboxSymChange(e.target.value)}
                      placeholder="rw-r-----"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-lg font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                    />
                  </label>
                </div>

                {sandboxError && <p className="text-xs text-rose-300">{sandboxError}</p>}

                {/* 3x3 Bit Matrix */}
                <div className="grid grid-cols-3 gap-2.5">
                  {TRIAD_LABELS.map((triad) => {
                    const triadScore =
                      (sandboxBits[triad.offset] ? 4 : 0) +
                      (sandboxBits[triad.offset + 1] ? 2 : 0) +
                      (sandboxBits[triad.offset + 2] ? 1 : 0);
                    return (
                      <div
                        key={triad.label}
                        className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-slate-300">{triad.label}</span>
                          <span className="text-teal-300 font-bold tabular-nums">{triadScore}</span>
                        </div>
                        <div className="flex gap-1.5">
                          {BIT_META.map((bit, bIdx) => {
                            const bitPos = triad.offset + bIdx;
                            const active = sandboxBits[bitPos];
                            return (
                              <button
                                key={bit.char}
                                type="button"
                                onClick={() => toggleSandboxBit(bitPos)}
                                aria-pressed={active}
                                aria-label={`Calculadora ${triad.label} ${bit.name} (${bit.char}=${bit.weight})`}
                                className={`flex-1 py-1.5 rounded font-mono text-xs font-bold border transition cursor-pointer ${
                                  active
                                    ? 'bg-teal-400 text-slate-950 border-teal-300'
                                    : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-600'
                                }`}
                              >
                                {bit.char}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] font-mono text-slate-400 pt-1">
                  Referencia rápida: r = 4 · w = 2 · x = 1 · guion (-) = 0 · En carpetas, x es
                  obligatoria para entrar (cd).
                </div>
              </section>

              {/* Right: 5 Graded Octal Challenges (600, 640, 644, 750, 770) */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-white">
                    Retos de Auditoría ({solvedOctalCount}/{totalOctal})
                  </h3>
                  <div className="flex items-center gap-1.5">
                    {MARTA_OCTAL_CHALLENGES.map((ch, idx) => {
                      const done = Boolean(solvedOctalIds[ch.id]);
                      const active = idx === challengeIdx;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => selectChallenge(idx)}
                          aria-label={`Reto octal ${idx + 1}${done ? ' completado' : ''}`}
                          className={`w-7 h-7 rounded-lg font-mono text-xs font-bold border transition cursor-pointer ${
                            done
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : active
                                ? 'bg-teal-400 text-slate-950 border-teal-300'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {done ? '✓' : idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg bg-slate-900/80 border border-slate-800 p-3.5 space-y-2">
                  <div className="text-xs font-mono text-teal-300">
                    Reto {challengeIdx + 1} de {totalOctal} ·{' '}
                    {currentChallenge.direction === 'sym2oct'
                      ? 'Simbólico → Octal'
                      : 'Octal → Bits rwx'}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200">{currentChallenge.scenario}</p>

                  {currentChallenge.direction === 'sym2oct' ? (
                    <div className="pt-2 space-y-3">
                      <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-base text-amber-300 tracking-wider text-center">
                        {currentChallenge.symbolic}
                      </div>
                      <label className="block space-y-1">
                        <span className="text-xs text-slate-300">
                          Escribe su código octal de 3 cifras:
                        </span>
                        <input
                          type="text"
                          value={octalAnswerInput}
                          onChange={(e) => setOctalAnswerInput(e.target.value.slice(0, 3))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') checkOctalChallenge();
                          }}
                          placeholder="Ej. 600"
                          className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-base text-white focus:outline-none focus:border-teal-400"
                        />
                      </label>
                    </div>
                  ) : (
                    <div className="pt-2 space-y-3">
                      <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 font-mono text-base text-teal-300 text-center">
                        chmod <strong>{currentChallenge.octal}</strong> recurso
                      </div>
                      <p className="text-xs text-slate-300">
                        Activa los bits exactos que corresponden a {currentChallenge.octal}:
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {TRIAD_LABELS.map((triad) => (
                          <div
                            key={triad.label}
                            className="rounded-lg bg-slate-950 border border-slate-800 p-2 space-y-1.5"
                          >
                            <div className="text-[10px] font-mono text-slate-400 text-center">
                              {triad.label}
                            </div>
                            <div className="flex gap-1">
                              {BIT_META.map((bit, bIdx) => {
                                const pos = triad.offset + bIdx;
                                const active = bitsAnswer[pos];
                                return (
                                  <button
                                    key={bit.char}
                                    type="button"
                                    aria-pressed={active}
                                    aria-label={`Reto ${currentChallenge.octal} ${triad.label} ${bit.char}`}
                                    onClick={() => {
                                      soundEngine.play('key');
                                      setBitsAnswer((prev) => {
                                        const next = [...prev];
                                        next[pos] = !next[pos];
                                        return next;
                                      });
                                    }}
                                    className={`flex-1 py-1.5 rounded font-mono text-xs font-bold border cursor-pointer ${
                                      active
                                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                                        : 'bg-slate-900 text-slate-500 border-slate-700'
                                    }`}
                                  >
                                    {bit.char}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={checkOctalChallenge}
                    className="px-4 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs sm:text-sm transition cursor-pointer"
                  >
                    Comprobar reto
                  </button>

                  {challengeIdx < totalOctal - 1 ? (
                    <button
                      type="button"
                      onClick={() => selectChallenge(challengeIdx + 1)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      Siguiente reto →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTab('concepts')}
                      className="px-3.5 py-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      Ir a Fase 2 →
                    </button>
                  )}
                </div>

                {octalFeedback && (
                  <div
                    className={`rounded-lg p-3 text-xs leading-relaxed border ${
                      octalFeedback.ok
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    {octalFeedback.msg}
                  </div>
                )}
              </section>
            </div>
          ) : activeTab === 'concepts' ? (
            <div className="space-y-5">
              {/* Interactive Visual Single-Set Rule Sandbox */}
              <section className="rounded-xl bg-[#09101d] border border-teal-500/30 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <UserCheck className="w-4 h-4 text-teal-400" />
                      Simulador Visual: Regla de un Solo Juego (Linux)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Comprueba en directo qué bloque único evalúa el kernel para{' '}
                      <code className="font-mono text-teal-300">informe.txt</code> (dueña:{' '}
                      <strong className="text-slate-200">lucia</strong> · grupo:{' '}
                      <strong className="text-slate-200">fisios</strong>).
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    Los juegos NO se suman
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  {/* Presets */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-slate-400">1. Permisos del fichero</div>
                    <div className="space-y-1.5">
                      {SINGLE_SET_PRESETS.map((p) => (
                        <button
                          key={p.perms}
                          type="button"
                          onClick={() => {
                            soundEngine.play('key');
                            setSimPerms(p.perms);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg border font-mono text-xs transition cursor-pointer ${
                            simPerms === p.perms
                              ? 'bg-teal-400/15 border-teal-400 text-teal-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Actor selector */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-slate-400">2. ¿Quién intenta acceder?</div>
                    <div className="space-y-1.5">
                      {SINGLE_SET_ACTORS.map((actor) => (
                        <button
                          key={actor.id}
                          type="button"
                          onClick={() => {
                            soundEngine.play('key');
                            setSimActorId(actor.id);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded-lg border text-xs transition cursor-pointer ${
                            simActorId === actor.id
                              ? 'bg-amber-400/15 border-amber-400 text-amber-200 font-semibold'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {actor.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Action + Live Triad Evaluation */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-mono text-slate-400">3. Acción solicitada</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['r', 'w', 'x'] as const).map((act) => (
                        <button
                          key={act}
                          type="button"
                          onClick={() => {
                            soundEngine.play('key');
                            setSimAction(act);
                          }}
                          className={`py-1.5 rounded-lg border font-mono text-xs font-bold transition cursor-pointer ${
                            simAction === act
                              ? 'bg-sky-400 text-slate-950 border-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          {act === 'r' ? 'r (Leer)' : act === 'w' ? 'w (Escr.)' : 'x (Ejec.)'}
                        </button>
                      ))}
                    </div>

                    {/* Highlighted Triad Visualizer */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      {(
                        [
                          { key: 'owner', label: 'Dueño', slice: simPerms.slice(0, 3) },
                          { key: 'group', label: 'Grupo', slice: simPerms.slice(3, 6) },
                          { key: 'others', label: 'Otros', slice: simPerms.slice(6, 9) },
                        ] as const
                      ).map((t) => {
                        const isApplied = singleSetEval.appliedSet === t.key;
                        return (
                          <div
                            key={t.key}
                            className={`rounded-lg p-2 text-center border font-mono ${
                              isApplied
                                ? 'bg-amber-400/15 border-amber-400 text-amber-200'
                                : 'bg-slate-950 border-slate-800 text-slate-500'
                            }`}
                          >
                            <div className="text-[10px]">{t.label}</div>
                            <div className="text-sm font-bold tracking-widest mt-0.5">{t.slice}</div>
                            {isApplied && (
                              <div className="text-[9px] text-amber-300 mt-0.5 font-semibold">
                                EVALUADO
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Result Banner */}
                <div
                  data-testid="single-set-result"
                  className={`rounded-lg p-3 border text-xs leading-relaxed flex flex-wrap items-center justify-between gap-2 ${
                    singleSetEval.allowed
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  }`}
                >
                  <div>
                    <strong className="font-mono uppercase mr-2">
                      {singleSetEval.allowed ? '✓ PERMITIDO' : '✕ DENEGADO'}
                    </strong>
                    <span>{singleSetEval.reason}</span>
                  </div>
                  {singleSetEval.appliedSet === 'root' && (
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-violet-500/25 border border-violet-400/50 text-violet-200">
                      BYPASS UID 0
                    </span>
                  )}
                </div>
              </section>

              {MARTA_CONCEPT_QUESTIONS.map((q, qIdx) => {
                const chosen = selectedOptions[q.id];
                const solved = Boolean(solvedConceptIds[q.id]);
                const hasErr = Boolean(conceptErrorIds[q.id]);

                return (
                  <article
                    key={q.id}
                    className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-teal-300 font-semibold">
                        Pregunta {qIdx + 1} · {q.category}
                      </span>
                      {solved && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Correcta
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-100 leading-relaxed">{q.prompt}</p>

                    {q.codeSnippet && (
                      <pre className="px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs text-amber-300 overflow-x-auto">
                        {q.codeSnippet}
                      </pre>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        const isCorrectPick = isPicked && optIdx === q.correctIndex;
                        const isWrongPick = isPicked && optIdx !== q.correctIndex;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => handleAnswerConcept(q.id, optIdx, q.correctIndex)}
                            className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
                              isCorrectPick
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                : isWrongPick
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
                    {hasErr && !solved && (
                      <p className="text-xs text-rose-300">
                        Revisa los apuntes de N2 o pídele una pista a Lucía abajo.
                      </p>
                    )}
                  </article>
                );
              })}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('console')}
                  className="px-4 py-2 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer"
                >
                  Ir a Consola N2 ({solvedN2Count}/{totalN2}) →
                </button>
              </div>
            </div>
          ) : activeTab === 'console' ? (
            /* Tab 3: Interactive N2 Remediation Console */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Terminal (7 cols) */}
              <section className="lg:col-span-7 flex flex-col rounded-xl bg-[#060a12] border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-mono text-amber-300 flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5" />
                    tecnico@srv-fisios — consola de remediación N2
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Tab · ↑/↓ · Ctrl+C
                  </span>
                </div>

                {/* Required commands quick-paste chips (hidden in Exam No-Assist Mode) */}
                {noAssistMode ? (
                  <div
                    data-testid="n2-no-assist-banner"
                    className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/30 text-[11px] font-mono text-amber-200"
                  >
                    Modo Sin Ayudas activo: escribe manualmente las 4 órdenes N2 (chmod 770, usermod -L, usermod -aG, setfacl). Tab e historial ↑/↓ activos.
                  </div>
                ) : (
                  <div className="px-3.5 py-2.5 bg-[#0b1220] border-b border-slate-800 flex flex-wrap gap-1.5">
                    {N2_REQUIRED_TASKS.map((task) => {
                      const done = Boolean(n2CompletedTasks[task.id]);
                      return (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => {
                            setN2Input(task.cmd);
                            n2InputRef.current?.focus();
                          }}
                          className={`px-2.5 py-1 rounded-md border font-mono text-[11px] transition cursor-pointer ${
                            done
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-amber-400'
                          }`}
                        >
                          {done ? '✓ ' : ''}
                          {task.cmd}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setN2Input('sudo chown root:recepcion /srv/recepcion');
                        n2InputRef.current?.focus();
                      }}
                      className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 font-mono text-[11px] transition cursor-pointer"
                    >
                      + chown root:recepcion
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setN2Input('getfacl historia.txt');
                        n2InputRef.current?.focus();
                      }}
                      className="px-2.5 py-1 rounded-md border border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200 font-mono text-[11px] transition cursor-pointer"
                    >
                      + getfacl
                    </button>
                  </div>
                )}

                <div
                  ref={n2ScrollRef}
                  onClick={() => n2InputRef.current?.focus()}
                  className="p-3.5 font-mono text-xs leading-relaxed h-72 overflow-y-auto space-y-2 cursor-text"
                >
                  {n2Entries.map((entry) => (
                    <div key={entry.id} className="space-y-0.5">
                      {entry.prompt && (
                        <div className="whitespace-pre-wrap break-all">
                          <span className="text-amber-400">{entry.prompt}</span>
                          <span className="text-white">{entry.command}</span>
                        </div>
                      )}
                      {entry.output && (
                        <pre
                          className={`whitespace-pre-wrap break-all font-mono ${
                            entry.isError
                              ? 'text-rose-400'
                              : entry.isWarning
                                ? 'text-amber-300'
                                : 'text-slate-300'
                          }`}
                        >
                          {entry.output}
                        </pre>
                      )}
                    </div>
                  ))}
                  {n2Suggestions.length > 0 && (
                    <div className="text-amber-300 text-xs">
                      Sugerencias: {n2Suggestions.join('   ')}
                    </div>
                  )}
                </div>

                <div className="px-3.5 py-2.5 bg-[#090f1a] border-t border-slate-800 flex items-center gap-2 font-mono text-xs">
                  <span className="text-amber-400 shrink-0">tecnico@srv-fisios:~$ </span>
                  <input
                    ref={n2InputRef}
                    type="text"
                    value={n2Input}
                    onChange={(e) => setN2Input(e.target.value)}
                    onKeyDown={handleN2KeyDown}
                    aria-label="Consola de remediación N2 de Recepción"
                    placeholder="Ej. sudo chmod 770 /srv/recepcion"
                    autoComplete="off"
                    spellCheck={false}
                    className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => runN2Command(n2Input)}
                    className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    Ejecutar
                  </button>
                </div>
              </section>

              {/* Live Reactive System State Inspector (5 cols) */}
              <section className="lg:col-span-5 rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3">
                <h3 className="text-sm font-display font-bold text-white">
                  Estado en Vivo · srv-fisios (N2)
                </h3>

                {/* /srv/recepcion card */}
                <div
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
                    n2State.recepcionOctal === '770'
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-rose-500/10 border-rose-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-white">/srv/recepcion</span>
                    <span
                      className={
                        n2State.recepcionOctal === '770'
                          ? 'text-emerald-300 font-bold'
                          : 'text-rose-300 font-bold'
                      }
                    >
                      {n2State.recepcionOctal === '770'
                        ? '770 · SEGURO'
                        : `${n2State.recepcionOctal} · EXPUESTO`}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 break-all">
                    {formatRecepcionLs(n2State)}
                  </div>
                </div>

                {/* laura account card */}
                <div
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
                    n2State.lauraLocked
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-rose-500/10 border-rose-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-white">Cuenta ex-empleada: laura</span>
                    <span
                      className={
                        n2State.lauraLocked
                          ? 'text-emerald-300 font-bold'
                          : 'text-rose-300 font-bold'
                      }
                    >
                      {n2State.lauraLocked ? 'L · BLOQUEADA' : 'P · ACTIVA'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {n2State.lauraLocked
                      ? 'Acceso bloqueado con usermod -L conservando sus ficheros.'
                      : 'Se fue hace 3 meses y su contraseña sigue activa.'}
                  </div>
                </div>

                {/* pablo groups card */}
                <div
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
                    n2State.pabloLostGroupsWarning
                      ? 'bg-amber-500/15 border-amber-400/50'
                      : n2State.pabloGroups.includes('fisios')
                        ? 'bg-emerald-500/10 border-emerald-500/35'
                        : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-white">Grupos adicionales: pablo</span>
                    <span className="text-[11px] text-sky-300">
                      {n2State.pabloGroups.join(', ') || '(ninguno)'}
                    </span>
                  </div>
                  {n2State.pabloLostGroupsWarning ? (
                    <div className="text-[11px] text-amber-200">
                      ¡Ojo! Al omitir <code>-a</code> borraste sus grupos previos. Usa{' '}
                      <code>sudo usermod -aG fisios,recepcion,adm pablo</code>.
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      Objetivo: añadir a <code className="text-slate-200">fisios</code> sin quitar{' '}
                      <code className="text-slate-200">recepcion</code> ni{' '}
                      <code className="text-slate-200">adm</code>.
                    </div>
                  )}
                </div>

                {/* historia.txt ACL card */}
                <div
                  className={`rounded-lg p-3 border text-xs space-y-1 ${
                    Object.keys(n2State.historiaAclUsers).length > 0
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-slate-900/90 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-white">ACL: historia.txt</span>
                    <span
                      className={
                        Object.keys(n2State.historiaAclUsers).length > 0
                          ? 'text-emerald-300 font-bold'
                          : 'text-slate-400'
                      }
                    >
                      {Object.keys(n2State.historiaAclUsers).length > 0 ? 'ACL ACTIVA (+)' : 'Sin ACL'}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-300 break-all">
                    {formatHistoriaLs(n2State)}
                  </div>
                </div>
              </section>
            </div>
          ) : (
            /* Tab 4: Full Account Lifecycle, UID 0 Audit & Marta Client Myth */
            <div className="space-y-5">
              {/* UID 0 /etc/passwd Audit */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white">
                      Auditoría de /etc/passwd · Revisión de privilegios UID 0 (A06)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Linux decide los permisos por número (UID), no por nombre. Haz clic en la cuenta sospechosa que tiene UID 0 sin ser root.
                    </p>
                  </div>
                  {uid0Found && (
                    <span className="text-xs font-mono text-emerald-400 font-bold">
                      ✓ Cuenta irregular detectada
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 font-mono text-xs">
                  {PASSWD_AUDIT_LINES.map((row) => {
                    const isHit = uid0Found && row.isRogue;
                    return (
                      <button
                        key={row.line}
                        type="button"
                        data-testid={row.isRogue ? 'passwd-rogue-uid0' : undefined}
                        onClick={() => {
                          if (row.isRogue) {
                            setUid0Found(true);
                            setUid0Error(null);
                            soundEngine.play('success');
                          } else {
                            setUid0Error(
                              'Esa línea es legítima. Fíjate en el 3.er campo (UID) de cada línea: solo root debe tener 0.',
                            );
                            soundEngine.play('error');
                          }
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border transition cursor-pointer ${
                          isHit
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-amber-400'
                        }`}
                      >
                        {row.line}
                      </button>
                    );
                  })}
                </div>

                {uid0Error && (
                  <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                    {uid0Error}
                  </p>
                )}
                {uid0Found && (
                  <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                    <strong>Hallazgo crítico (A06):</strong> la cuenta <code>soporte</code> tiene UID 0, lo que le otorga privilegios totales de administrador equivalentes a root.
                  </p>
                )}
              </section>

              {/* 3 Account Lifecycle Scenarios */}
              <div className="space-y-3">
                {ACCOUNT_LIFECYCLE_QUESTIONS.map((q) => {
                  const picked = lcChoices[q.id];
                  const solved = Boolean(lcSolved[q.id]);
                  return (
                    <article
                      key={q.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-sky-300 font-semibold">
                          {q.title}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Correcta
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">{q.prompt}</p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, idx) => {
                          const isPicked = picked === idx;
                          const isRight = (isPicked || solved) && idx === q.correctIndex;
                          const isWrong = isPicked && idx !== q.correctIndex;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setLcChoices((prev) => ({ ...prev, [q.id]: idx }));
                                if (idx === q.correctIndex) {
                                  soundEngine.play('success');
                                  setLcSolved((prev) => ({ ...prev, [q.id]: true }));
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
                })}
              </div>

              {/* Lucía's SME Myth Rebuttal */}
              {luciaMyths.map((myth) => (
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
            npcId="lucia"
            npcName="Lucía"
            challengeTitle={hintTitle}
            challengeContext={hintContext}
          />
        </div>
      </div>
    </div>
  );
}
