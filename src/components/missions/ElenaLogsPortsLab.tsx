import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Terminal,
  Network,
  FileText,
  X,
  BookOpen,
  Server,
  ShieldAlert,
  Wifi,
} from 'lucide-react';
import { ELENA_QUIZ_QUESTIONS } from '../../game/missionsData';
import {
  createInitialElenaServerState,
  executeTerminalInput,
  formatTerminalPrompt,
  getAutocompleteSuggestions,
  type ElenaServerState,
} from '../../game/terminalEngine';
import {
  CLIENT_MYTHS,
  FIREWALL_TWO_LAYER_QUESTION,
  FORENSIC_LOG_CASES,
  NETWORK_DIAG_COMMANDS,
  SRV_FISIOS_INSTALL_DECISIONS,
  evaluateServerInstallChoices,
  executeForensicPipeCommand,
} from '../../game/consultantSimEngine';
import type { ConsultantExtras } from '../../game/progressStore';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface ElenaLogsPortsLabProps {
  isAlreadyCompleted: boolean;
  consultantExtras: ConsultantExtras;
  noAssistMode?: boolean;
  onComplete: () => void;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onClose: () => void;
}

interface TermEntry {
  id: number;
  prompt?: string;
  command?: string;
  output: string;
  isError?: boolean;
}

const REQUIRED_COMMANDS = [
  { id: 'elena-ss', cmd: 'sudo ss -tulpn', label: 'Sockets en escucha' },
  { id: 'elena-close-telnet', cmd: 'sudo systemctl disable --now telnetd', label: 'Cerrar Telnet (23)' },
  { id: 'elena-close-ftp', cmd: 'sudo systemctl disable --now vsftpd', label: 'Cerrar FTP (21)' },
  { id: 'elena-close-445', cmd: 'sudo systemctl disable --now smbd', label: 'Cerrar SMB (445)' },
  { id: 'elena-nmap', cmd: 'nmap 127.0.0.1', label: 'Escanear puertos' },
  { id: 'elena-journal-20', cmd: 'journalctl -n 20', label: 'Últimas 20 líneas' },
  { id: 'elena-journal-ssh', cmd: 'journalctl -u ssh', label: 'Logs de SSH' },
  { id: 'elena-lsblk', cmd: 'lsblk', label: 'Discos y particiones' },
  { id: 'elena-df', cmd: 'df -hT /', label: 'Sistema de ficheros /' },
];

function getLiveSocketRows(serverState: ElenaServerState) {
  return [
    ...(serverState.vsftpdActive
      ? [{ proto: 'TCP', bind: '0.0.0.0:21', proc: 'vsftpd (PID 588)', exposure: 'alerta', note: 'FTP sin cifrar expuesto (Ficha A11)' }]
      : []),
    { proto: 'TCP', bind: '0.0.0.0:22', proc: 'sshd (PID 612)', exposure: 'red', note: 'Administración remota cifrada (SSH)' },
    ...(serverState.telnetActive
      ? [{ proto: 'TCP', bind: '0.0.0.0:23', proc: 'in.telnetd (PID 595)', exposure: 'alerta', note: 'Telnet en claro activo (Ficha A11)' }]
      : []),
    {
      proto: 'TCP',
      bind: serverState.mariadbLocalOnly ? '127.0.0.1:3306' : '0.0.0.0:3306',
      proc: 'mariadbd (PID 845)',
      exposure: serverState.mariadbLocalOnly ? 'local' : 'alerta',
      note: serverState.mariadbLocalOnly
        ? 'BD bastionada: solo accesible desde el propio servidor'
        : 'BD de agenda/historias visible a toda la red',
    },
    ...(serverState.smbdActive
      ? [{ proto: 'TCP', bind: '0.0.0.0:445', proc: 'smbd (PID 902)', exposure: 'alerta', note: 'Puerto SMB crítico expuesto' }]
      : []),
    { proto: 'TCP', bind: '127.0.0.1:631', proc: 'cupsd (PID 701)', exposure: 'local', note: 'Solo accesible desde el propio servidor' },
  ];
}

const FORENSIC_PIPE_PRESETS = [
  'sudo journalctl -b | grep "authentication failure" | wc -l',
  'sudo journalctl --since today | grep COMMAND',
  'grep -i "failed" /var/log/auth.log',
  'grep "failed" /var/log/auth.log',
];

const PING_DIAGNOSIS_OPTIONS = [
  'Tarjeta de red física desconectada o pila TCP/IP local rota',
  'Fallo del servidor DNS (hay salida a Internet por IP 8.8.8.8, pero falla la resolución de nombres)',
  'El router de la clínica (192.168.1.1) está apagado y no responde en la LAN',
];

export function ElenaLogsPortsLab({
  isAlreadyCompleted,
  consultantExtras,
  noAssistMode = false,
  onComplete,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onClose,
}: ElenaLogsPortsLabProps) {
  const [activeTab, setActiveTab] = useState<'console' | 'audit' | 'hardening' | 'network'>('console');
  const [inputValue, setInputValue] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [serverState, setServerState] = useState<ElenaServerState>(createInitialElenaServerState);
  const [entries, setEntries] = useState<TermEntry[]>([
    {
      id: 1,
      output: [
        'Conectado a srv-fisios (Almacén · Debian 12 Server · Agenda, historias y facturación).',
        'Audita sockets, cierra Telnet (23), FTP sin cifrar (21) y SMB (445) con systemctl disable --now, revisa logs (R10) y verifica con nmap.',
        "Escribe 'help' para ver las órdenes simuladas o haz clic en un comando sugerido.",
      ].join('\n'),
    },
  ]);

  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({});
  const [selectedOptions, setSelectedOptions] = useState<Record<string, number>>({});
  const [solvedQuizIds, setSolvedQuizIds] = useState<Record<string, boolean>>({});
  const [completionSent, setCompletionSent] = useState(isAlreadyCompleted);

  // Tab 3: A13 Server Hardening + A07 Forensic Pipe & Cases
  const [installChoices, setInstallChoices] = useState<Record<string, number>>({});
  const [forensicCmdInput, setForensicCmdInput] = useState('');
  const [forensicLogOutput, setForensicLogOutput] = useState<
    { cmd: string; output: string; isError?: boolean }[]
  >([]);
  const [forensicChoices, setForensicChoices] = useState<Record<string, number>>({});
  const [forensicSolved, setForensicSolved] = useState<Record<string, boolean>>({});

  // Tab 4: 4-Step Ping Diagnostic + 2-Layer Firewall
  const [ranPingSteps, setRanPingSteps] = useState<Record<number, boolean>>({});
  const [pingCauseChoice, setPingCauseChoice] = useState<number | null>(null);
  const [fwChoice, setFwChoice] = useState<number | null>(null);

  const termScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const nextIdRef = useRef(2);

  const completedCmdCount = REQUIRED_COMMANDS.filter((c) => completedTasks[c.id]).length;
  const solvedQuizCount = Object.values(solvedQuizIds).filter(Boolean).length;
  const totalQuiz = ELENA_QUIZ_QUESTIONS.length;
  const allSolved = completedCmdCount === REQUIRED_COMMANDS.length && solvedQuizCount === totalQuiz;

  const installEval = evaluateServerInstallChoices(installChoices);
  const forensicSolvedCount = Object.values(forensicSolved).filter(Boolean).length;
  const pingCauseSolved = pingCauseChoice === 1;
  const fwSolved = fwChoice === FIREWALL_TWO_LAYER_QUESTION.correctIndex;
  const srvMyth = CLIENT_MYTHS.find((m) => m.npcId === 'srv_fisios');

  useEffect(() => {
    if (installEval.allCorrect && !consultantExtras.serverInstallHardened) {
      onUpdateExtras({ serverInstallHardened: true });
    }
  }, [installEval.allCorrect, consultantExtras.serverInstallHardened, onUpdateExtras]);

  useEffect(() => {
    if (forensicSolvedCount === FORENSIC_LOG_CASES.length && !consultantExtras.forensicLogsSolved) {
      onUpdateExtras({ forensicLogsSolved: true });
    }
  }, [forensicSolvedCount, consultantExtras.forensicLogsSolved, onUpdateExtras]);

  useEffect(() => {
    if (pingCauseSolved && fwSolved && !consultantExtras.networkDiagSolved) {
      onUpdateExtras({ networkDiagSolved: true });
    }
  }, [pingCauseSolved, fwSolved, consultantExtras.networkDiagSolved, onUpdateExtras]);

  const liveHardeningComplete =
    serverState.mariadbLocalOnly && serverState.ufwEnabled && serverState.packagesUpdated;

  useEffect(() => {
    if (liveHardeningComplete && !consultantExtras.srvHardeningLiveSolved) {
      onUpdateExtras({ srvHardeningLiveSolved: true });
    }
  }, [liveHardeningComplete, consultantExtras.srvHardeningLiveSolved, onUpdateExtras]);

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

  const promptStr = formatTerminalPrompt('srv_fisios', 'debian');

  function runCommand(rawCmd: string) {
    const trimmed = rawCmd.trim();
    const res = executeTerminalInput(trimmed, 'srv_fisios', serverState);
    if (res.nextElenaState) {
      setServerState(res.nextElenaState);
    }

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
        prompt: promptStr,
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

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      soundEngine.play('key');
      setEntries((prev) => [
        ...prev,
        { id: nextIdRef.current++, prompt: promptStr, command: `${inputValue}^C`, output: '' },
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
      if (!history.length) return;
      const nextIdx = historyCursor === -1 ? history.length - 1 : Math.max(0, historyCursor - 1);
      setHistoryCursor(nextIdx);
      setInputValue(history[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!history.length || historyCursor === -1) return;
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
      const matches = getAutocompleteSuggestions(inputValue, 'srv_fisios');
      if (matches.length === 1) {
        const parts = inputValue.split(' ');
        parts[parts.length - 1] = matches[0];
        setInputValue(parts.join(' ') + ' ');
        setSuggestions([]);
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
      aria-labelledby="elena-lab-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-6xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="srv_fisios" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-sky-300">
                Almacén · Estación srv-fisios (Linux Debian) · Misión 4 (N3–N4 / A13 / R10)
              </div>
              <h2
                id="elena-lab-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                Estación srv-fisios: Telnet, FTP, BD, Logs y Puertos
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:block text-xs font-mono text-slate-300 tabular-nums">
              Comandos: {completedCmdCount}/{REQUIRED_COMMANDS.length} · Auditoría:{' '}
              {solvedQuizCount}/{totalQuiz}
            </div>
            <button
              type="button"
              onClick={onOpenManual}
              className="px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Manual A07-A13</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Detective de Logs y Puertos"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de auditoría del servidor"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-1.5 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'console'}
            onClick={() => setActiveTab('console')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'console'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-4 h-4" />
            <span>
              1. Consola & Sockets ({completedCmdCount}/{REQUIRED_COMMANDS.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'audit'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>
              2. Puertos, adm y sudo ({solvedQuizCount}/{totalQuiz})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hardening'}
            onClick={() => setActiveTab('hardening')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'hardening'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server className="w-4 h-4" />
            <span>
              3. Bastionado A13 & Forense ({installEval.correctCount + forensicSolvedCount}/
              {SRV_FISIOS_INSTALL_DECISIONS.length + FORENSIC_LOG_CASES.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'network'}
            onClick={() => setActiveTab('network')}
            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'network'
                ? 'border-teal-400 text-teal-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span>
              4. Red (ping), FW y Mito ({(pingCauseSolved ? 1 : 0) + (fwSolved ? 1 : 0)}/2)
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {allSolved && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>¡Auditoría de Estación srv-fisios completada!</strong> Has cerrado
                  Telnet (23), FTP (21) y SMB (445), inspeccionado MariaDB (3306), logs SSH (R10),
                  particiones y bastionado sudo.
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

          {activeTab === 'console' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Terminal (7 cols) */}
              <section className="lg:col-span-7 flex flex-col rounded-xl bg-[#060a12] border border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-mono text-sky-300 flex items-center gap-2">
                    <Terminal className="w-3.5 h-3.5" />
                    tecnico@srv-fisios — consola de diagnóstico
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    Tab · ↑/↓ · Ctrl+C
                  </span>
                </div>

                {/* Required commands quick-paste bar (hidden in No-Assist Exam Mode!) */}
                {!noAssistMode ? (
                  <div className="px-3.5 py-2.5 bg-[#0b1220] border-b border-slate-800 flex flex-wrap gap-1.5">
                    {REQUIRED_COMMANDS.map((item) => {
                      const done = Boolean(completedTasks[item.id]);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setInputValue(item.cmd);
                            inputRef.current?.focus();
                          }}
                          className={`px-2.5 py-1 rounded-md border font-mono text-[11px] transition cursor-pointer ${
                            done
                              ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-400'
                          }`}
                        >
                          {done ? '✓ ' : ''}
                          {item.cmd}
                        </button>
                      );
                    })}
                    {(
                      [
                        ['sudo bind-mariadb-local', serverState.mariadbLocalOnly],
                        ['sudo ufw allow 22/tcp && sudo ufw enable', serverState.ufwEnabled],
                        ['sudo apt update && sudo apt upgrade', serverState.packagesUpdated],
                      ] as const
                    ).map(([cmd, done]) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => {
                          setInputValue(cmd);
                          inputRef.current?.focus();
                        }}
                        className={`px-2.5 py-1 rounded-md border font-mono text-[11px] transition cursor-pointer ${
                          done
                            ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-amber-500/10 border-amber-500/35 text-amber-200 hover:border-amber-400'
                        }`}
                      >
                        {done ? '✓ ' : '+ '}
                        {cmd}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-3.5 py-2 bg-amber-500/10 border-b border-amber-500/30 text-[11px] font-mono text-amber-200">
                    Modo Sin Ayudas activo: escribe los comandos Linux manualmente (usa <code>help</code> o <code>Tab</code> si necesitas consultar sintaxis).
                  </div>
                )}

                <div
                  ref={termScrollRef}
                  onClick={() => inputRef.current?.focus()}
                  className="p-3.5 font-mono text-xs leading-relaxed h-72 overflow-y-auto space-y-2 cursor-text"
                >
                  {entries.map((entry) => (
                    <div key={entry.id} className="space-y-0.5">
                      {entry.prompt && (
                        <div className="whitespace-pre-wrap break-all">
                          <span className="text-sky-400">{entry.prompt}</span>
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
                      Sugerencias: {suggestions.join('   ')}
                    </div>
                  )}
                </div>

                <div className="px-3.5 py-2.5 bg-[#090f1a] border-t border-slate-800 flex items-center gap-2 font-mono text-xs">
                  <span className="text-sky-400 shrink-0">{promptStr}</span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    aria-label="Línea de órdenes de auditoría de srv-fisios"
                    placeholder="Ej. sudo ss -tulpn"
                    autoComplete="off"
                    spellCheck={false}
                    className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => runCommand(inputValue)}
                    className="px-3 py-1 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    Ejecutar
                  </button>
                </div>
              </section>

              {/* Live Sockets & Logs Inspector (5 cols) */}
              <section className="lg:col-span-5 rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                    <Network className="w-4 h-4 text-sky-400" />
                    Visor de Sockets & Evidencias
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">srv-fisios</span>
                </div>

                <div className="space-y-2" data-testid="elena-sockets-list">
                  {getLiveSocketRows(serverState).map((row) => (
                    <div
                      key={row.bind}
                      className={`rounded-lg p-2.5 border text-xs space-y-1 ${
                        row.exposure === 'alerta'
                          ? 'bg-rose-500/10 border-rose-500/35'
                          : row.exposure === 'local'
                            ? 'bg-emerald-500/10 border-emerald-500/30'
                            : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono">
                        <span className="font-bold text-white">
                          {row.proto} {row.bind}
                        </span>
                        <span
                          className={
                            row.exposure === 'alerta'
                              ? 'text-rose-300 font-semibold'
                              : row.exposure === 'local'
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                          }
                        >
                          {row.exposure === 'alerta'
                            ? 'EXPUESTO (0.0.0.0)'
                            : row.exposure === 'local'
                              ? 'SOLO LOCAL'
                              : 'RED INTERNA'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-mono text-slate-300">{row.proc}</span>
                        <span>{row.note}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {!serverState.telnetActive &&
                !serverState.telnetEnabled &&
                !serverState.vsftpdActive &&
                !serverState.vsftpdEnabled &&
                !serverState.smbdActive &&
                !serverState.smbdEnabled ? (
                  <div
                    data-testid="smbd-closed-banner"
                    className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 text-[11px] font-mono text-emerald-200"
                  >
                    ✓ Bastionado aplicado en srv-fisios: Telnet (23), FTP (21) y SMB (445) parados
                    y deshabilitados al arranque.
                  </div>
                ) : (
                  <div className="rounded-lg bg-amber-500/15 border border-amber-500/40 p-3 text-[11px] font-mono text-amber-200">
                    Servicios inseguros pendientes de cerrar con{' '}
                    <code>sudo systemctl disable --now</code>:{' '}
                    {[
                      serverState.telnetActive || serverState.telnetEnabled ? 'telnetd (23)' : null,
                      serverState.vsftpdActive || serverState.vsftpdEnabled ? 'vsftpd (21)' : null,
                      serverState.smbdActive || serverState.smbdEnabled ? 'smbd (445)' : null,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                    .
                  </div>
                )}

                {/* Live Hardening Cards: MariaDB 127.0.0.1, UFW Firewall & APT Updates */}
                <div
                  data-testid="srv-live-hardening-cards"
                  className="grid grid-cols-3 gap-1.5 text-[10px] font-mono"
                >
                  <div
                    className={`rounded-lg border p-2 ${
                      serverState.mariadbLocalOnly
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                    }`}
                  >
                    <div className="font-bold">MariaDB 3306</div>
                    <div>{serverState.mariadbLocalOnly ? '✓ 127.0.0.1' : '0.0.0.0 (!)'}</div>
                  </div>
                  <div
                    className={`rounded-lg border p-2 ${
                      serverState.ufwEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    }`}
                  >
                    <div className="font-bold">UFW Firewall</div>
                    <div>{serverState.ufwEnabled ? '✓ Activo (22)' : 'Inactivo'}</div>
                  </div>
                  <div
                    className={`rounded-lg border p-2 ${
                      serverState.packagesUpdated
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    }`}
                  >
                    <div className="font-bold">Parches APT</div>
                    <div>{serverState.packagesUpdated ? '✓ Al día' : '14 pend.'}</div>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 space-y-1.5 text-[11px] font-mono">
                  <div className="text-amber-300 font-semibold">
                    Alerta detectada en journalctl -u ssh (R10):
                  </div>
                  <div className="text-rose-300">
                    3 intentos fallidos seguidos desde IP pública 203.0.113.45 (admin / root).
                  </div>
                  <div className="text-slate-400">
                    Completa los comandos (incluidos cerrar Telnet 23, FTP 21, SMB 445 y nmap) y
                    pasa a «Puertos, adm y sudo».
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className="w-full py-2.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/40 text-sky-200 text-xs font-semibold cursor-pointer transition"
                >
                  Ir al Informe de Auditoría ({solvedQuizCount}/{totalQuiz}) →
                </button>
              </section>
            </div>
          ) : activeTab === 'audit' ? (
            <div className="space-y-4">
              {ELENA_QUIZ_QUESTIONS.map((q, idx) => {
                const chosen = selectedOptions[q.id];
                const solved = Boolean(solvedQuizIds[q.id]);
                return (
                  <article
                    key={q.id}
                    className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-sky-300 font-semibold">
                        Hallazgo {idx + 1} · {q.category}
                      </span>
                      {solved && (
                        <span className="text-xs font-mono text-emerald-400 font-semibold">
                          ✓ Verificado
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
                            onClick={() => answerQuiz(q.id, optIdx, q.correctIndex)}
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
            </div>
          ) : activeTab === 'hardening' ? (
            /* Tab 3: A13 Server Hardening Wizard + A07 Forensic Pipe Lab */
            <div className="space-y-6">
              {/* Section A: A13 Minimal Install Wizard */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Server className="w-4 h-4 text-amber-400" />
                      Asistente de Instalación Mínima y Bastionado · srv-fisios (A13)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Regla A13: «Lo que no se instala no hay que bastionarlo». Toma las 4
                      decisiones clave de instalación y conexión SSH.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-amber-300 tabular-nums">
                    {installEval.correctCount}/{installEval.total} correctas
                  </span>
                </div>

                {consultantExtras.serverInstallHardened && (
                  <div className="rounded-lg bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200 font-mono">
                    ✓ Bastionado base A13 de srv-fisios validado (instalación mínima, .internal,
                    ext4 + root bloqueado y alerta de huella SSH).
                  </div>
                )}

                <div className="space-y-3">
                  {SRV_FISIOS_INSTALL_DECISIONS.map((dec) => {
                    const picked = installChoices[dec.id];
                    const solved = picked === dec.correctIndex;
                    return (
                      <article
                        key={dec.id}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-amber-300 font-semibold">
                            {dec.stepTitle}
                          </span>
                          {solved && (
                            <span className="text-xs font-mono text-emerald-400 font-semibold">
                              ✓ Validado
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-100">{dec.question}</p>
                        <div className="space-y-1.5">
                          {dec.options.map((opt, idx) => {
                            const isPicked = picked === idx;
                            const isRight = isPicked && idx === dec.correctIndex;
                            const isWrong = isPicked && idx !== dec.correctIndex;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setInstallChoices((prev) => ({ ...prev, [dec.id]: idx }));
                                  soundEngine.play(idx === dec.correctIndex ? 'success' : 'error');
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                  isRight
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                    : isWrong
                                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                      : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-amber-400/60'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {solved && (
                          <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                            {dec.explanation}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Section B: A07 Forensic Pipe Runner & Ataque vs Despiste */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-sky-400" />
                      Laboratorio Forense con Tuberías (|) · Ataque vs Despiste y sudo -i (A07)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Ejecuta consultas con tuberías (`journalctl | grep -i | wc -l`) y clasifica
                      los 3 hallazgos del registro de autenticación.
                    </p>
                  </div>
                  <span className="text-xs font-mono text-sky-300 tabular-nums">
                    Casos: {forensicSolvedCount}/{FORENSIC_LOG_CASES.length}
                  </span>
                </div>

                {/* Mini Forensic Pipe Runner */}
                <div className="rounded-xl bg-[#060a12] border border-slate-800 overflow-hidden">
                  {!noAssistMode && (
                    <div className="px-3.5 py-2 bg-slate-900 border-b border-slate-800 flex flex-wrap gap-1.5">
                      {FORENSIC_PIPE_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            const res = executeForensicPipeCommand(preset);
                            setForensicLogOutput((prev) => [
                              ...prev,
                              { cmd: preset, output: res.output, isError: res.isError },
                            ]);
                            setForensicCmdInput('');
                            soundEngine.play(res.isError ? 'error' : 'success');
                          }}
                          className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 hover:border-sky-400 text-[11px] font-mono text-slate-200 cursor-pointer transition"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  )}

                  <div
                    data-testid="forensic-pipe-output"
                    className="p-3 font-mono text-[11px] leading-relaxed max-h-44 overflow-y-auto space-y-2"
                  >
                    {forensicLogOutput.length === 0 ? (
                      <div className="text-slate-500">
                        Pulsa una consulta forense arriba o escribe una tubería (ej. grep -i
                        &quot;failed&quot; /var/log/auth.log) para inspeccionar las evidencias.
                      </div>
                    ) : (
                      forensicLogOutput.map((item, i) => (
                        <div key={i} className="space-y-0.5">
                          <div className="text-sky-400">$ {item.cmd}</div>
                          <pre
                            className={`whitespace-pre-wrap break-all font-mono ${
                              item.isError ? 'text-amber-300' : 'text-slate-300'
                            }`}
                          >
                            {item.output}
                          </pre>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!forensicCmdInput.trim()) return;
                      const res = executeForensicPipeCommand(forensicCmdInput);
                      setForensicLogOutput((prev) => [
                        ...prev,
                        { cmd: forensicCmdInput.trim(), output: res.output, isError: res.isError },
                      ]);
                      setForensicCmdInput('');
                      soundEngine.play(res.isError ? 'error' : 'success');
                    }}
                    className="px-3 py-2 bg-[#090f1a] border-t border-slate-800 flex items-center gap-2 font-mono text-xs"
                  >
                    <span className="text-sky-400 shrink-0">forense@srv-fisios:~$</span>
                    <input
                      type="text"
                      value={forensicCmdInput}
                      onChange={(e) => setForensicCmdInput(e.target.value)}
                      aria-label="Comando forense con tuberías"
                      placeholder='grep -i "failed" /var/log/auth.log'
                      className="flex-1 bg-transparent text-white focus:outline-none placeholder:text-slate-600"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      Filtrar
                    </button>
                  </form>
                </div>

                {/* 3 Forensic Cases */}
                <div className="space-y-3">
                  {FORENSIC_LOG_CASES.map((fc, idx) => {
                    const picked = forensicChoices[fc.id];
                    const solved = Boolean(forensicSolved[fc.id]);
                    return (
                      <article
                        key={fc.id}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-sky-300 font-semibold">
                            Caso Forense {idx + 1}
                          </span>
                          {solved && (
                            <span className="text-xs font-mono text-emerald-400 font-semibold">
                              ✓ Clasificado
                            </span>
                          )}
                        </div>
                        <pre className="text-[11px] font-mono text-amber-200 bg-slate-900 border border-slate-800 rounded-lg p-2.5 whitespace-pre-wrap">
                          {fc.snippet}
                        </pre>
                        <p className="text-xs sm:text-sm text-slate-100">{fc.question}</p>
                        <div className="space-y-1.5">
                          {fc.options.map((opt, oIdx) => {
                            const isPicked = picked === oIdx;
                            const isRight = isPicked && oIdx === fc.correctIndex;
                            const isWrong = isPicked && oIdx !== fc.correctIndex;
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => {
                                  setForensicChoices((prev) => ({ ...prev, [fc.id]: oIdx }));
                                  if (oIdx === fc.correctIndex) {
                                    soundEngine.play('success');
                                    setForensicSolved((prev) => ({ ...prev, [fc.id]: true }));
                                  } else {
                                    soundEngine.play('error');
                                  }
                                }}
                                className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                  isRight
                                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                    : isWrong
                                      ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                      : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-sky-400/60'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {solved && (
                          <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                            {fc.explanation}
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          ) : (
            /* Tab 4: 4-Step Network Ping Diagnostic + 2-Layer Firewall + Elena Myth */
            <div className="space-y-6">
              {/* Section A: 4-Step Ping Diagnostic */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-display font-bold text-white flex items-center gap-2">
                      <Wifi className="w-4 h-4 text-teal-400" />
                      Diagnóstico de Red en 4 Pasos con ping · De cerca a lejos (A08)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      En Recepción dicen que «no hay Internet». Ejecuta los 4 pasos de diagnóstico
                      en orden y determina exactamente qué componente falla.
                    </p>
                  </div>
                  {consultantExtras.networkDiagSolved && (
                    <span className="text-xs font-mono text-emerald-400 font-semibold">
                      ✓ Diagnóstico + FW completados
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {NETWORK_DIAG_COMMANDS.map((step) => {
                    const ran = Boolean(ranPingSteps[step.stepIndex]);
                    return (
                      <div
                        key={step.stepIndex}
                        className={`rounded-xl border p-3 space-y-2 ${
                          ran
                            ? step.status === 'ok'
                              ? 'bg-emerald-500/10 border-emerald-500/35'
                              : 'bg-rose-500/10 border-rose-500/40'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-bold text-white">
                            Paso {step.stepIndex}: {step.command}
                          </span>
                          <button
                            type="button"
                            data-testid={`ping-step-${step.stepIndex}`}
                            onClick={() => {
                              setRanPingSteps((prev) => ({ ...prev, [step.stepIndex]: true }));
                              soundEngine.play(step.status === 'ok' ? 'key' : 'error');
                            }}
                            className="px-2.5 py-1 rounded bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-[11px] cursor-pointer"
                          >
                            {ran ? 'Re-ejecutar' : 'Ejecutar'}
                          </button>
                        </div>
                        {ran && (
                          <pre
                            className={`text-[11px] font-mono whitespace-pre-wrap ${
                              step.status === 'ok' ? 'text-emerald-200' : 'text-rose-300 font-bold'
                            }`}
                          >
                            {step.output}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Root cause selector */}
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-white">
                    Según la salida de los 4 pasos anteriores, ¿dónde está el fallo?
                  </div>
                  <div className="space-y-1.5">
                    {PING_DIAGNOSIS_OPTIONS.map((opt, idx) => {
                      const isPicked = pingCauseChoice === idx;
                      const isRight = isPicked && idx === 1;
                      const isWrong = isPicked && idx !== 1;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPingCauseChoice(idx);
                            soundEngine.play(idx === 1 ? 'success' : 'error');
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                            isRight
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                              : isWrong
                                ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-teal-400/60'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {pingCauseSolved && (
                    <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                      Correcto (A08): Si se llega a 8.8.8.8 por IP pero el nombre devuelve «Temporary
                      failure in name resolution», hay salida a Internet y el fallo está en el
                      servidor DNS.
                    </p>
                  )}
                </div>
              </section>

              {/* Section B: 2-Layer Firewall (A11) */}
              <section className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-white">
                    Defensa en Profundidad · Cortafuegos en Dos Capas (A11 · 486.1.3)
                  </h3>
                  {fwSolved && (
                    <span className="text-xs font-mono text-emerald-400 font-semibold">
                      ✓ Correcta
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {FIREWALL_TWO_LAYER_QUESTION.prompt}
                </p>
                <div className="space-y-1.5">
                  {FIREWALL_TWO_LAYER_QUESTION.options.map((opt, idx) => {
                    const isPicked = fwChoice === idx;
                    const isRight = isPicked && idx === FIREWALL_TWO_LAYER_QUESTION.correctIndex;
                    const isWrong = isPicked && idx !== FIREWALL_TWO_LAYER_QUESTION.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setFwChoice(idx);
                          soundEngine.play(
                            idx === FIREWALL_TWO_LAYER_QUESTION.correctIndex ? 'success' : 'error',
                          );
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                          isRight
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                            : isWrong
                              ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-teal-400/60'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {fwSolved && (
                  <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5">
                    {FIREWALL_TWO_LAYER_QUESTION.explanation}
                  </p>
                )}
              </section>

              {/* Section C: srv-fisios SME Myth */}
              {srvMyth && (
                <ClientMythCard
                  myth={srvMyth}
                  alreadyDebunked={Boolean(consultantExtras.debunkedMyths[srvMyth.id])}
                  onDebunked={onDebunkMyth}
                />
              )}
            </div>
          )}

          {/* Gemini NPC Hint Box */}
          <NpcHintBox
            npcId="srv_fisios"
            npcName="Guía srv-fisios"
            challengeTitle={
              activeTab === 'hardening'
                ? 'Bastionado A13 de srv-fisios y Análisis Forense con tuberías (A07 / R10)'
                : activeTab === 'network'
                  ? 'Diagnóstico de red en 4 pasos (ping) y Cortafuegos en dos capas (A08/A11)'
                  : 'Estación srv-fisios: Telnet 23, FTP 21, BD 3306, SMB 445, journalctl, lsblk y df'
            }
            challengeContext={
              activeTab === 'hardening'
                ? 'Instalación mínima Debian sin entorno gráfico en srv-fisios (Almacén), dominio .internal, ext4, root bloqueado + sudo, alerta de huella SSH, tuberías journalctl | grep -i | wc -l (R10), diferencia entre despiste interno y ataque externo y limitación de trazabilidad de sudo -i.'
                : activeTab === 'network'
                  ? 'Diagnóstico de red paso a paso (127.0.0.1 -> puerta de enlace -> 8.8.8.8 -> nombre DNS), cortafuegos en dos capas (red + host, ya que srv-fisios estaba sin cortafuegos) contra movimientos laterales internos y mito de que «nunca ha pasado nada».'
                  : 'El estudiante (técnico autónomo) audita srv-fisios (Linux Debian en el Almacén con agenda, historias y facturación) usando sudo ss -tulpn, sudo systemctl disable --now telnetd/vsftpd/smbd, journalctl -n 20, journalctl -u ssh, lsblk y df -hT /. Debe cerrar Telnet (23), FTP sin cifrar (21) y SMB (445), detectar MariaDB 0.0.0.0:3306, diferenciar 0.0.0.0 vs 127.0.0.1, explicar el grupo adm y bloquear root usando sudo.'
            }
          />
        </div>
      </div>
    </div>
  );
}
