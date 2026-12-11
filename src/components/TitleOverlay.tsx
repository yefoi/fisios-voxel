interface TitleOverlayProps {
  completedCount: number;
  securityScore: number;
  onStart: () => void;
}

export function TitleOverlay({
  completedCount,
  securityScore,
  onStart,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 sm:p-10">
      {/* Subtle left-bottom scrim so 3D voxel clinic stays vibrant across center & right */}
      <div
        className="fixed inset-0 -z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(115deg, rgba(11,18,32,0.88) 0%, rgba(11,18,32,0.58) 38%, rgba(11,18,32,0.08) 72%, rgba(11,18,32,0.22) 100%)',
        }}
      />

      {/* Top-left quiet edition identifier */}
      <div className="flex items-center gap-3 text-xs font-mono text-slate-300 tracking-wide">
        <span>MF0486</span>
        <span aria-hidden="true">·</span>
        <span>Seguridad en equipos informáticos</span>
      </div>

      {/* Main Title Emblem & Single Primary CTA anchored in left third */}
      <div className="max-w-lg space-y-6 pointer-events-auto my-auto">
        <div className="flex items-center gap-4">
          {/* Bespoke inline SVG voxel shield emblem */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 32 32"
            shapeRendering="crispEdges"
            className="shrink-0 drop-shadow-lg"
            aria-hidden="true"
          >
            <rect x="4" y="3" width="24" height="26" rx="2" fill="#0f172a" />
            <rect x="6" y="5" width="20" height="4" fill="#14b8a6" />
            <rect x="6" y="9" width="20" height="14" fill="#1e293b" />
            <rect x="10" y="13" width="4" height="4" fill="#f59e0b" />
            <rect x="18" y="13" width="4" height="4" fill="#38bdf8" />
            <rect x="10" y="19" width="12" height="3" fill="#22c55e" />
            <rect x="12" y="25" width="8" height="2" fill="#14b8a6" />
          </svg>

          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.05]">
              Clínica Fisios
            </h1>
            <p className="font-mono text-sm sm:text-base text-teal-300 font-semibold mt-1">
              MF0486 · Voxel Edition
            </p>
          </div>
        </div>

        <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md">
          Eres el técnico autónomo contratado por Clínica Fisios (Madrid · 11 personas · presupuesto
          2.000 €). Audita recepción, consultas, administración, los servidores del almacén y el
          plan de riesgos con Marta.
        </p>

        {completedCount > 0 && (
          <div className="flex items-center gap-4 text-xs font-mono text-slate-300 tabular-nums">
            <span>Progreso guardado: {completedCount}/6 misiones</span>
            <span aria-hidden="true">·</span>
            <span>Seguridad clínica: {securityScore}%</span>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="px-6 py-3.5 rounded-xl bg-teal-400 hover:bg-teal-300 active:scale-[0.99] text-slate-950 font-bold text-sm sm:text-base transition shadow-lg shadow-teal-950/50 cursor-pointer whitespace-nowrap"
          >
            {completedCount > 0 ? 'Continuar Auditoría' : 'Iniciar Auditoría'}
          </button>
        </div>
      </div>

      {/* Bottom flat borderless control hint */}
      <div className="text-xs font-mono text-slate-300/90 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>WASD / Flechas: Mover</span>
        <span aria-hidden="true">·</span>
        <span>E: Hablar con NPC</span>
        <span aria-hidden="true">·</span>
        <span>M: Sonido</span>
        <span aria-hidden="true">·</span>
        <span>Esc: Pausa</span>
      </div>
    </div>
  );
}
