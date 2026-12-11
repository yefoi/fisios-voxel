import { Award, Play, RotateCcw, Home, FileDown } from 'lucide-react';

interface PauseModalProps {
  completedCount: number;
  securityScore: number;
  onResume: () => void;
  onResetProgress: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  completedCount,
  securityScore,
  onResume,
  onResetProgress,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
      className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-[#0d1526] border border-slate-700 p-6 shadow-2xl space-y-5">
        <div className="space-y-1 text-center">
          <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-white">
            Auditoría en Pausa
          </h2>
          <p className="text-xs font-mono text-slate-400 tabular-nums">
            {completedCount}/6 misiones · Seguridad Clínica {securityScore}%
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Play className="w-4 h-4" />
            <span>Continuar</span>
          </button>

          <button
            type="button"
            onClick={onResetProgress}
            className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reiniciar progreso</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-medium text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Volver al inicio</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  securityScore: number;
  examBestGrade: number;
  onDownloadReport: () => void;
  onContinueExploring: () => void;
  onRestartAudit: () => void;
}

export function VictoryModal({
  securityScore,
  examBestGrade,
  onDownloadReport,
  onContinueExploring,
  onRestartAudit,
}: VictoryModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-modal-title"
      className="fixed inset-0 z-40 bg-slate-950/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0d1526] border border-emerald-500/40 p-6 shadow-2xl space-y-5 text-center">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto">
          <Award className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-mono text-emerald-400 font-semibold">
            AUDITORÍA MF0486 SUPERADA
          </div>
          <h2 id="victory-modal-title" className="font-display text-2xl font-extrabold text-white">
            Clínica Fisios Bastionada
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Has completado las 6 salas de la clínica y aprobado el Examen Final MF0486.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
            <div className="text-[11px] font-mono text-slate-400">Misiones</div>
            <div className="text-lg font-mono font-bold text-emerald-300 tabular-nums">6/6</div>
          </div>
          <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
            <div className="text-[11px] font-mono text-slate-400">Seguridad</div>
            <div className="text-lg font-mono font-bold text-teal-300 tabular-nums">
              {securityScore}%
            </div>
          </div>
          <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3">
            <div className="text-[11px] font-mono text-slate-400">Examen</div>
            <div className="text-lg font-mono font-bold text-amber-300 tabular-nums">
              {examBestGrade}/10
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDownloadReport}
          className="w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/50 text-emerald-200 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          <span>Descargar Informe Ejecutivo (.txt)</span>
        </button>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={onContinueExploring}
            className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
          >
            Seguir explorando
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onRestartAudit}
            className="flex-1 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Nueva auditoría
          </button>
        </div>
      </div>
    </div>
  );
}
