import type { NpcId } from '../game/worldLayout';

interface VoxelPortraitProps {
  character: NpcId | 'tecnico';
  size?: number;
}

const HUMAN_PALETTES: Record<
  'lucia' | 'jorge' | 'elena' | 'marta' | 'tecnico',
  {
    bg: string;
    hair: string;
    skin: string;
    shirt: string;
    accent: string;
    glasses?: boolean;
  }
> = {
  lucia: {
    bg: '#2a2112',
    hair: '#5b341c',
    skin: '#f6c9a5',
    shirt: '#f59e0b',
    accent: '#fde047',
  },
  jorge: {
    bg: '#0f2928',
    hair: '#2c221e',
    skin: '#eab690',
    shirt: '#0d9488',
    accent: '#5eead4',
  },
  elena: {
    bg: '#0d261e',
    hair: '#1f2937',
    skin: '#f2c29d',
    shirt: '#059669',
    accent: '#34d399',
    glasses: true,
  },
  marta: {
    bg: '#21143b',
    hair: '#451a03',
    skin: '#f3c3a0',
    shirt: '#6d28d9',
    accent: '#c4b5fd',
    glasses: true,
  },
  tecnico: {
    bg: '#111c2d',
    hair: '#3b2618',
    skin: '#f4c4a0',
    shirt: '#1e293b',
    accent: '#38bdf8',
    glasses: true,
  },
};

export function VoxelPortrait({ character, size = 76 }: VoxelPortraitProps) {
  if (character === 'srv_fisios') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className="rounded-xl border border-sky-700/80 shrink-0 shadow-md"
        aria-hidden="true"
      >
        <rect width="16" height="16" fill="#0d2238" />
        {/* Linux server rack chassis */}
        <rect x="3" y="2" width="10" height="12" fill="#1e293b" />
        <rect x="4" y="3" width="8" height="2" fill="#334155" />
        <rect x="4" y="6" width="8" height="2" fill="#334155" />
        <rect x="4" y="9" width="8" height="2" fill="#334155" />
        <rect x="4" y="12" width="8" height="1" fill="#0f172a" />
        {/* Status LEDs */}
        <rect x="5" y="3" width="1" height="1" fill="#38bdf8" />
        <rect x="7" y="3" width="1" height="1" fill="#22c55e" />
        <rect x="5" y="6" width="1" height="1" fill="#f59e0b" />
        <rect x="7" y="6" width="1" height="1" fill="#38bdf8" />
        <rect x="5" y="9" width="1" height="1" fill="#ef4444" />
        <rect x="7" y="9" width="2" height="1" fill="#38bdf8" />
        {/* Terminal prompt accent */}
        <rect x="10" y="3" width="1" height="1" fill="#7dd3fc" />
        <rect x="10" y="6" width="1" height="1" fill="#7dd3fc" />
        <rect x="10" y="9" width="1" height="1" fill="#7dd3fc" />
      </svg>
    );
  }

  if (character === 'dc_fisios') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className="rounded-xl border border-orange-700/80 shrink-0 shadow-md"
        aria-hidden="true"
      >
        <rect width="16" height="16" fill="#2b180e" />
        {/* Windows DC tower */}
        <rect x="2" y="3" width="6" height="10" fill="#1e293b" />
        <rect x="3" y="4" width="4" height="2" fill="#38bdf8" />
        <rect x="3" y="7" width="4" height="1" fill="#475569" />
        <rect x="3" y="9" width="2" height="1" fill="#22c55e" />
        {/* SAI battery bank */}
        <rect x="9" y="5" width="5" height="8" fill="#334155" />
        <rect x="10" y="6" width="3" height="2" fill="#f97316" />
        <rect x="10" y="9" width="1" height="2" fill="#fdba74" />
        <rect x="12" y="9" width="1" height="2" fill="#fdba74" />
        {/* Top power indicator */}
        <rect x="10" y="4" width="3" height="1" fill="#fb923c" />
      </svg>
    );
  }

  const p = HUMAN_PALETTES[character];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="rounded-xl border border-slate-700 shrink-0 shadow-md"
      aria-hidden="true"
    >
      <rect width="16" height="16" fill={p.bg} />
      {/* Subtle voxel grid shading */}
      <rect x="0" y="12" width="16" height="4" fill="#000000" fillOpacity="0.2" />
      {/* Shoulders & torso */}
      <rect x="3" y="11" width="10" height="5" fill={p.shirt} />
      <rect x="6" y="11" width="4" height="2" fill="#f8fafc" />
      <rect x="10" y="13" width="2" height="2" fill={p.accent} />
      {/* Neck */}
      <rect x="7" y="10" width="2" height="1" fill={p.skin} />
      {/* Head */}
      <rect x="4" y="3" width="8" height="7" fill={p.skin} />
      {/* Hair */}
      <rect x="4" y="2" width="8" height="2" fill={p.hair} />
      <rect x="3" y="3" width="1" height="4" fill={p.hair} />
      <rect x="12" y="3" width="1" height="4" fill={p.hair} />
      {/* Eyes */}
      <rect x="5" y="6" width="2" height="1" fill="#0f172a" />
      <rect x="9" y="6" width="2" height="1" fill="#0f172a" />
      {/* Glasses if applicable */}
      {p.glasses && (
        <>
          <rect x="4" y="5" width="4" height="1" fill="#0f172a" />
          <rect x="8" y="5" width="4" height="1" fill="#0f172a" />
          <rect x="7" y="6" width="2" height="1" fill="#0f172a" />
        </>
      )}
      {/* Subtle mouth */}
      <rect x="7" y="8" width="2" height="1" fill="#9a5c47" />
    </svg>
  );
}
