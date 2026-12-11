import { useState } from 'react';
import { MessageSquareWarning, CheckCircle2 } from 'lucide-react';
import type { ClientMythItem } from '../../game/consultantSimEngine';
import { soundEngine } from '../../audio/soundEngine';

interface ClientMythCardProps {
  myth: ClientMythItem;
  alreadyDebunked: boolean;
  onDebunked: (mythId: string) => void;
}

export function ClientMythCard({
  myth,
  alreadyDebunked,
  onDebunked,
}: ClientMythCardProps) {
  const [selected, setSelected] = useState<number | null>(
    alreadyDebunked ? myth.correctIndex : null,
  );
  const solved = alreadyDebunked || selected === myth.correctIndex;

  return (
    <article
      data-testid={`myth-card-${myth.id}`}
      className={`rounded-xl border p-4 space-y-3 ${
        solved
          ? 'bg-emerald-950/20 border-emerald-500/35'
          : 'bg-[#09101d] border-amber-500/30'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 font-semibold">
          <MessageSquareWarning className="w-3.5 h-3.5" aria-hidden="true" />
          Mito de cliente ({myth.speaker}) · {myth.syllabusRef}
        </span>
        {solved && (
          <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            Rebatido con criterio
          </span>
        )}
      </div>

      <blockquote className="text-sm italic text-amber-100 bg-amber-500/10 border-l-2 border-amber-400 px-3 py-2 rounded-r-lg">
        {myth.mythQuote}
      </blockquote>

      <div className="space-y-1.5">
        {myth.options.map((opt, idx) => {
          const isPicked = selected === idx;
          const isRight = (isPicked || alreadyDebunked) && idx === myth.correctIndex;
          const isWrong = isPicked && idx !== myth.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setSelected(idx);
                if (idx === myth.correctIndex) {
                  soundEngine.play('success');
                  onDebunked(myth.id);
                } else {
                  soundEngine.play('error');
                }
              }}
              className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition cursor-pointer ${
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
        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5 leading-relaxed">
          {myth.explanation}
        </p>
      )}
    </article>
  );
}
