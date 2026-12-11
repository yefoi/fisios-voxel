import { useState } from 'react';
import { Lightbulb, Loader2 } from 'lucide-react';
import type { NpcId } from '../game/worldLayout';
import { VoxelPortrait } from './VoxelPortrait';
import { soundEngine } from '../audio/soundEngine';

interface NpcHintBoxProps {
  npcId: NpcId;
  npcName: string;
  challengeTitle: string;
  challengeContext: string;
}

export function NpcHintBox({
  npcId,
  npcName,
  challengeTitle,
  challengeContext,
}: NpcHintBoxProps) {
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastKey, setLastKey] = useState('');

  const currentKey = `${npcId}:${challengeTitle}`;
  const activeHint = lastKey === currentKey ? hint : null;
  const activeError = lastKey === currentKey ? error : null;

  async function requestHint() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setLastKey(currentKey);
    soundEngine.play('key');

    try {
      const response = await fetch('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcId,
          challengeTitle,
          challengeContext,
        }),
      });
      const data = (await response.json()) as { hint?: string; error?: string };
      if (!response.ok || !data.hint) {
        setError(data.error || 'No se pudo obtener la pista en este momento.');
        setHint(null);
      } else {
        setHint(data.hint);
        soundEngine.play('dialogue');
      }
    } catch {
      setError('Error de conexión con el servidor de pistas.');
      setHint(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-xl bg-[#09101d] border border-slate-800 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-400">
          ¿Dudas con este paso? Consulta a {npcName} (sin revelar la respuesta).
        </span>
        <button
          type="button"
          onClick={requestHint}
          disabled={loading}
          className="px-3.5 py-2 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-semibold flex items-center gap-2 transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
          )}
          <span>{loading ? 'Consultando...' : `Pedir pista a ${npcName}`}</span>
        </button>
      </div>

      {activeHint && (
        <div className="flex items-start gap-3 pt-2 border-t border-slate-800">
          <VoxelPortrait character={npcId} size={42} />
          <div className="text-xs sm:text-sm text-amber-100 leading-relaxed">
            <span className="font-semibold text-amber-300 mr-1.5">{npcName}:</span>
            {activeHint}
          </div>
        </div>
      )}

      {activeError && (
        <div className="text-xs text-rose-300 pt-1.5 border-t border-slate-800">
          {activeError}
        </div>
      )}
    </div>
  );
}
