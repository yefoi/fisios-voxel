import {
  Volume2,
  VolumeX,
  Pause,
  ShieldCheck,
  ClipboardList,
  BookOpen,
  Sun,
  Sunset,
  GraduationCap,
} from 'lucide-react';
import {
  CLINIC_SHIFTS,
  NPC_PLACEMENTS,
  ROOMS,
  WORLD_BOUNDS,
  type ClinicShift,
  type NpcId,
  type NpcPlacement,
  type RoomDefinition,
} from '../game/worldLayout';
import type { MobileMoveVector } from '../three/ClinicScene';

interface GameHudProps {
  currentRoom: RoomDefinition;
  nearNpc: NpcPlacement | null;
  completedMissions: Record<NpcId, boolean>;
  completedCount: number;
  securityScore: number;
  riskPostureLabel: 'CRÍTICO' | 'ALTO' | 'MEDIO' | 'CONTROLADO';
  soundEnabled: boolean;
  clinicShift: ClinicShift;
  examNoAssistMode: boolean;
  playerPos: { x: number; z: number };
  mobileInputRef: React.MutableRefObject<MobileMoveVector>;
  onToggleSound: () => void;
  onToggleShift: () => void;
  onToggleNoAssist: () => void;
  onPause: () => void;
  onOpenDossier: () => void;
  onOpenManual: () => void;
  onInteractNpc: (npc: NpcPlacement) => void;
  onTeleportRoom: (room: RoomDefinition) => void;
}

function getRiskColorClass(label: 'CRÍTICO' | 'ALTO' | 'MEDIO' | 'CONTROLADO'): string {
  switch (label) {
    case 'CRÍTICO':
      return 'text-rose-400';
    case 'ALTO':
      return 'text-orange-400';
    case 'MEDIO':
      return 'text-amber-300';
    case 'CONTROLADO':
      return 'text-emerald-400';
  }
}

export function GameHud({
  currentRoom,
  nearNpc,
  completedMissions,
  completedCount,
  securityScore,
  riskPostureLabel,
  soundEnabled,
  clinicShift,
  examNoAssistMode,
  playerPos,
  mobileInputRef,
  onToggleSound,
  onToggleShift,
  onToggleNoAssist,
  onPause,
  onOpenDossier,
  onOpenManual,
  onInteractNpc,
  onTeleportRoom,
}: GameHudProps) {
  const shiftInfo = CLINIC_SHIFTS[clinicShift];
  const activeReceptionLabel = clinicShift === 'afternoon' ? 'Pablo (Tarde)' : 'Lucía (Mañana)';
  const nearNpcDisplayName = nearNpc
    ? nearNpc.id === 'lucia'
      ? activeReceptionLabel
      : nearNpc.name
    : '';
  // Normalize player world coordinates to minimap percentages
  const playerPctX =
    ((playerPos.x - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * 100;
  const playerPctZ =
    ((playerPos.z - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * 100;

  const setMobileMove = (dx: number, dz: number) => {
    mobileInputRef.current.dx = dx;
    mobileInputRef.current.dz = dz;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* TOP MINIMALIST HUD BAR */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Audit Progress + Security Score + Risk Posture + Current Room + Dossier */}
        <div className="pointer-events-auto rounded-xl bg-[#0d1526]/95 border border-slate-700/90 px-3.5 py-2.5 shadow-xl flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-[11px] font-mono text-slate-400 leading-none">
                Auditoría MF0486
              </div>
              <div
                data-testid="hud-progress"
                className="text-base font-display font-bold text-white tabular-nums leading-tight mt-0.5"
              >
                {completedCount}/6 misiones
              </div>
            </div>
          </div>

          <div className="h-7 w-px bg-slate-700/80 hidden sm:block" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-mono text-slate-400 leading-none">
              Seguridad Clínica
            </div>
            <div className="flex items-center gap-2 mt-1">
              <div className="w-16 h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-teal-400 transition-all duration-300"
                  style={{ width: `${securityScore}%` }}
                />
              </div>
              <span
                data-testid="hud-security-score"
                className="text-sm font-mono font-bold text-teal-300 tabular-nums"
              >
                {securityScore}%
              </span>
            </div>
          </div>

          <div className="h-7 w-px bg-slate-700/80 hidden sm:block" aria-hidden="true" />

          <div>
            <div className="text-[11px] font-mono text-slate-400 leading-none">Riesgo</div>
            <div
              data-testid="hud-risk-posture"
              className={`text-xs font-mono font-bold mt-1 tracking-wide ${getRiskColorClass(riskPostureLabel)}`}
            >
              {riskPostureLabel}
            </div>
          </div>

          <div className="h-7 w-px bg-slate-700/80 hidden lg:block" aria-hidden="true" />

          <div className="hidden lg:block">
            <div className="text-[11px] font-mono text-slate-400 leading-none">Sala actual</div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5">
              {currentRoom.name}
            </div>
          </div>

          <div className="h-7 w-px bg-slate-700/80 hidden sm:block" aria-hidden="true" />

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="hud-dossier-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenDossier();
              }}
              aria-label="Abrir Expediente de Auditoría"
              title="Expediente de Auditoría (I)"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/95 hover:bg-slate-700 border border-teal-500/40 text-teal-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <ClipboardList className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
              <span>Expediente</span>
              <span className="hidden xl:inline text-[10px] text-slate-400">[I]</span>
            </button>

            <button
              type="button"
              data-testid="hud-manual-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenManual();
              }}
              aria-label="Abrir Manual MF0486"
              title="Manual de Campo MF0486 (G)"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/95 hover:bg-slate-700 border border-sky-500/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
              <span>Manual</span>
              <span className="hidden xl:inline text-[10px] text-slate-400">[G]</span>
            </button>

            <button
              type="button"
              data-testid="toggle-shift-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleShift();
              }}
              aria-label={`Cambiar turno clínico (actual: ${shiftInfo.label}, ${shiftInfo.receptionistName})`}
              title={`Cambiar turno Mañana (Lucía) / Tarde (Pablo) · ${shiftInfo.hours}`}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                clinicShift === 'afternoon'
                  ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200'
                  : 'bg-slate-800/95 hover:bg-slate-700 border-slate-600/80 text-slate-200'
              }`}
            >
              {clinicShift === 'afternoon' ? (
                <Sunset className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
              )}
              <span>{shiftInfo.receptionistName}</span>
            </button>

            <button
              type="button"
              data-testid="toggle-no-assist-btn"
              aria-pressed={examNoAssistMode}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleNoAssist();
              }}
              aria-label={
                examNoAssistMode
                  ? 'Desactivar Modo Evaluación Sin Ayudas'
                  : 'Activar Modo Evaluación Sin Ayudas'
              }
              title="Oculta los botones rápidos de comandos en las terminales para practicar sin ayudas"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                examNoAssistMode
                  ? 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/60 text-rose-200'
                  : 'bg-slate-800/95 hover:bg-slate-700 border-slate-700 text-slate-300'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">
                {examNoAssistMode ? 'Sin ayudas: ON' : 'Sin ayudas'}
              </span>
            </button>
          </div>
        </div>

        {/* Top-Right: Minimap / Room Legend + Sound & Pause Buttons */}
        <div className="pointer-events-auto flex items-start gap-2.5">
          {/* Interactive Minimap + Unobscured 3x2 Room Legend */}
          <div className="hidden sm:flex flex-col rounded-xl bg-[#0d1526]/95 border border-slate-700/90 p-2.5 shadow-xl w-72 gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 px-0.5">
              <span>Plano Clínica (6 salas)</span>
              <span>Clic en sala</span>
            </div>

            {/* Clean 3x2 Spatial Minimap (pins + live player position, zero text overlap) */}
            <div className="relative w-full h-20 rounded-lg overflow-hidden border border-slate-700 bg-slate-900 grid grid-cols-3 grid-rows-2">
              <div className="border-r border-b border-slate-700/90 bg-slate-800/90" />
              <div className="border-r border-b border-slate-700/90 bg-emerald-950/45" />
              <div className="border-b border-slate-700/90 bg-violet-950/45" />
              <div className="border-r border-slate-700/90 bg-amber-900/35" />
              <div className="border-r border-slate-700/90 bg-teal-950/55" />
              <div className="bg-orange-950/45" />

              {/* NPC pins on minimap */}
              {NPC_PLACEMENTS.map((npc) => {
                const nx =
                  ((npc.x - WORLD_BOUNDS.minX) / (WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX)) * 100;
                const nz =
                  ((npc.z - WORLD_BOUNDS.minZ) / (WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ)) * 100;
                const done = completedMissions[npc.id];
                return (
                  <span
                    key={npc.id}
                    aria-hidden="true"
                    style={{ left: `${nx}%`, top: `${nz}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-sm border border-slate-950 pointer-events-none ${
                      done ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                );
              })}

              {/* Real-time player dot */}
              <span
                aria-hidden="true"
                style={{ left: `${playerPctX}%`, top: `${playerPctZ}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-sky-500 shadow pointer-events-none"
              />
            </div>

            {/* Clean 3x2 Clickable Room Legend */}
            <div className="grid grid-cols-3 gap-1">
              {[
                { room: ROOMS[3], colorClass: 'text-sky-300' },
                { room: ROOMS[4], colorClass: 'text-emerald-300' },
                { room: ROOMS[5], colorClass: 'text-violet-300' },
                { room: ROOMS[0], colorClass: 'text-amber-300' },
                { room: ROOMS[1], colorClass: 'text-teal-300' },
                { room: ROOMS[2], colorClass: 'text-orange-300' },
              ].map(({ room, colorClass }) => {
                const done = completedMissions[room.npcId];
                const isCurrent = currentRoom.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTeleportRoom(room);
                    }}
                    aria-label={`Ir a ${room.name} (${room.npcName})`}
                    className={`px-1.5 py-1.5 rounded-lg border text-left transition cursor-pointer ${
                      isCurrent
                        ? 'bg-slate-800 border-teal-400/70'
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className={`text-[10px] font-mono font-semibold truncate ${colorClass}`}>
                      {room.shortName}
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-400">
                      <span className="truncate">
                        {room.npcId === 'lucia' ? shiftInfo.receptionistName : room.npcName}
                      </span>
                      <span className={done ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                        {done ? '✓' : '!'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Utility Buttons: Sound [M] & Pause [P] */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleSound();
              }}
              aria-label={soundEnabled ? 'Silenciar sonido' : 'Activar sonido'}
              title={soundEnabled ? 'Silenciar sonido (M)' : 'Activar sonido (M)'}
              className="w-10 h-10 rounded-xl bg-[#0d1526]/95 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center shadow-lg transition cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-teal-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pausar juego"
              title="Pausa (Esc / P)"
              className="w-10 h-10 rounded-xl bg-[#0d1526]/95 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center shadow-lg transition cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM REGION: NPC PROXIMITY PROMPT + MOBILE CONTROLS */}
      <div className="flex flex-col items-center gap-3 pb-1">
        {nearNpc && (
          <button
            type="button"
            data-testid="interact-prompt"
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractNpc(nearNpc);
            }}
            className="pointer-events-auto px-5 py-3 rounded-xl bg-[#0d1526]/95 hover:bg-slate-900 border border-amber-400/70 text-slate-100 shadow-2xl flex items-center gap-3 transition cursor-pointer"
          >
            <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-mono font-bold text-xs">
              E
            </span>
            <span className="text-sm font-semibold">
              {nearNpc.kind === 'station'
                ? `Pulsa [E] para auditar ${nearNpcDisplayName}`
                : `Pulsa [E] para hablar con ${nearNpcDisplayName}`}
            </span>
          </button>
        )}

        {/* Mobile Room Quick-Bar & Touch D-Pad (shown on narrow screens) */}
        <div className="sm:hidden w-full flex items-end justify-between gap-2 pointer-events-auto">
          {/* Compact 4-way touch D-pad */}
          <div className="grid grid-cols-3 gap-1 w-32">
            <div />
            <button
              type="button"
              aria-label="Mover arriba"
              onPointerDown={() => setMobileMove(0, -1)}
              onPointerUp={() => setMobileMove(0, 0)}
              onPointerLeave={() => setMobileMove(0, 0)}
              className="h-10 rounded-lg bg-[#0d1526]/95 border border-slate-700 text-slate-200 font-bold text-sm"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              aria-label="Mover izquierda"
              onPointerDown={() => setMobileMove(-1, 0)}
              onPointerUp={() => setMobileMove(0, 0)}
              onPointerLeave={() => setMobileMove(0, 0)}
              className="h-10 rounded-lg bg-[#0d1526]/95 border border-slate-700 text-slate-200 font-bold text-sm"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Mover abajo"
              onPointerDown={() => setMobileMove(0, 1)}
              onPointerUp={() => setMobileMove(0, 0)}
              onPointerLeave={() => setMobileMove(0, 0)}
              className="h-10 rounded-lg bg-[#0d1526]/95 border border-slate-700 text-slate-200 font-bold text-sm"
            >
              ↓
            </button>
            <button
              type="button"
              aria-label="Mover derecha"
              onPointerDown={() => setMobileMove(1, 0)}
              onPointerUp={() => setMobileMove(0, 0)}
              onPointerLeave={() => setMobileMove(0, 0)}
              className="h-10 rounded-lg bg-[#0d1526]/95 border border-slate-700 text-slate-200 font-bold text-sm"
            >
              →
            </button>
          </div>

          {/* Mobile room jump buttons */}
          <div className="grid grid-cols-3 gap-1">
            {ROOMS.map((room) => (
              <button
                key={room.id}
                type="button"
                onClick={() => onTeleportRoom(room)}
                className={`px-2.5 py-2 rounded-lg text-[11px] font-mono font-semibold border ${
                  currentRoom.id === room.id
                    ? 'bg-[#0d1526]/95 border-teal-400 text-teal-300 shadow-sm'
                    : 'bg-[#0d1526]/95 border-slate-700 text-slate-300'
                }`}
              >
                {room.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
