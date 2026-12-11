import { X, ArrowRight, CheckCircle2 } from 'lucide-react';
import { NPC_DIALOGUES } from '../game/missionsData';
import type { ClinicShift, NpcId } from '../game/worldLayout';
import { VoxelPortrait } from './VoxelPortrait';

interface NpcDialogueModalProps {
  npcId: NpcId;
  clinicShift?: ClinicShift;
  isCompleted: boolean;
  onStartMission: () => void;
  onClose: () => void;
}

export function NpcDialogueModal({
  npcId,
  clinicShift = 'morning',
  isCompleted,
  onStartMission,
  onClose,
}: NpcDialogueModalProps) {
  const script = NPC_DIALOGUES[npcId];
  const isPabloShift = npcId === 'lucia' && clinicShift === 'afternoon';
  const displayName = isPabloShift ? 'Pablo' : script.name;
  const displayTitle = isPabloShift
    ? 'Recepción (turno de tarde 15:00–21:00 · relevo de Lucía)'
    : script.title;
  const displayGreeting = isPabloShift
    ? isCompleted
      ? '¡Gracias, consultor! Ya entro en el turno de tarde con mi cuenta individual pablo, sin pósit y con /srv/recepcion en 770.'
      : '¡Buenas tardes! Soy Pablo, relevo a Lucía de 15:00 a 21:00. Aquí seguimos entrando todos con la misma cuenta compartida del pósit, la carpeta /srv/recepcion está en 777 y la cuenta de la exfisio laura sigue activa.'
    : isCompleted
      ? script.greetingCompleted
      : script.greetingPending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="npc-dialogue-title"
      className="fixed inset-0 z-30 bg-slate-950/75 flex items-end sm:items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl overflow-hidden">
        {/* Top bar */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between gap-3 bg-[#09101d]">
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
            <span className="text-teal-400 font-semibold">{script.roomName}</span>
            <span aria-hidden="true">·</span>
            <span>{script.missionTitle}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* RPG Dialogue Body */}
        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-4">
            <VoxelPortrait character={npcId} size={82} />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2
                  id="npc-dialogue-title"
                  className="font-display text-xl font-bold text-white"
                >
                  {displayName}
                </h2>
                <span className="text-xs font-mono text-slate-400">{displayTitle}</span>
                {isCompleted && (
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Misión completada
                  </span>
                )}
              </div>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                «{displayGreeting}»
              </p>
            </div>
          </div>

          {/* Mission objectives */}
          <div className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2">
            <div className="text-xs font-mono font-semibold text-slate-400">
              Objetivos de esta auditoría
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300">
              {script.briefingBullets.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-teal-400 font-mono font-bold mt-0.5">{idx + 1}.</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition cursor-pointer"
            >
              Volver a la clínica
            </button>
            <button
              type="button"
              onClick={onStartMission}
              className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-sm transition flex items-center gap-2 cursor-pointer"
            >
              <span>{script.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
