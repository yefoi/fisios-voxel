import { useState } from 'react';
import { BookOpen, Search, Terminal, BookmarkCheck, X } from 'lucide-react';
import type { NpcId } from '../game/worldLayout';
import {
  MANUAL_ENTRIES,
  searchGlossary,
  searchManualEntries,
} from '../game/manualData';

interface FieldManualModalProps {
  initialFilterNpc?: NpcId | 'all';
  onClose: () => void;
}

const NPC_FILTER_LABELS: { id: NpcId | 'all'; label: string }[] = [
  { id: 'all', label: 'Todo el temario' },
  { id: 'lucia', label: 'Recepción · Lucía (A06)' },
  { id: 'jorge', label: 'Consultas · Jorge (A05/A11)' },
  { id: 'elena', label: 'Administración · Elena (A03–A05)' },
  { id: 'srv_fisios', label: 'srv-fisios Linux (A07–A08/A13)' },
  { id: 'dc_fisios', label: 'dc-fisios & SAI (A03/A11)' },
  { id: 'marta', label: 'Dirección · Marta (A11–A14)' },
];

export function FieldManualModal({
  initialFilterNpc = 'all',
  onClose,
}: FieldManualModalProps) {
  const [activeTab, setActiveTab] = useState<'epigraphs' | 'commands' | 'glossary'>('epigraphs');
  const [query, setQuery] = useState('');
  const [npcFilter, setNpcFilter] = useState<NpcId | 'all'>(initialFilterNpc);

  const filteredEntries = searchManualEntries(query, npcFilter);
  const filteredGlossary = searchGlossary(query);
  const allCommands = MANUAL_ENTRIES.flatMap((entry) =>
    entry.commands.map((c) => ({
      ...c,
      code: entry.code,
      relatedNpcId: entry.relatedNpcId,
    })),
  ).filter((c) => {
    if (npcFilter !== 'all' && c.relatedNpcId !== npcFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.cmd.toLowerCase().includes(q) ||
      c.purpose.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-manual-title"
      data-testid="field-manual-modal"
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-[#0d1526] border border-sky-500/40 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#09101d] border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-300 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] font-mono text-sky-400 font-semibold tracking-wide">
                GUÍA DE CAMPO DEL CONSULTOR · APUNTES MF0486
              </div>
              <h2
                id="field-manual-title"
                className="font-display text-lg sm:text-xl font-bold text-white leading-tight"
              >
                Manual de Referencia MF0486 (A03–A14)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Consulta reglas técnicas, comandos de Linux/PowerShell y el glosario oficial durante tu auditoría.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar Manual MF0486"
            className="w-9 h-9 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls: Tabs + Search + Room Filter */}
        <div className="px-5 py-3 bg-[#0a1220] border-b border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'epigraphs' as const, label: '1. Epígrafes A03–A14', icon: BookOpen },
                { id: 'commands' as const, label: '2. Chuleta de Comandos', icon: Terminal },
                { id: 'glossary' as const, label: '3. Glosario MF0486', icon: BookmarkCheck },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                data-testid="manual-search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar (SHA-256, 770, RTO, ENS...)"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
          </div>

          {activeTab !== 'glossary' && (
            <div className="flex flex-wrap gap-1.5">
              {NPC_FILTER_LABELS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNpcFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-mono transition cursor-pointer ${
                    npcFilter === f.id
                      ? 'bg-teal-500/20 border-teal-400/60 text-teal-200 font-semibold'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-600'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'epigraphs' && (
            <div className="space-y-4">
              {filteredEntries.length === 0 ? (
                <div className="rounded-xl bg-[#09101d] border border-slate-800 p-6 text-center text-xs font-mono text-slate-400">
                  No se encontraron fichas para «{query}». Prueba con otro término o selecciona «Todo el temario».
                </div>
              ) : (
                filteredEntries.map((entry) => (
                  <article
                    key={entry.id}
                    className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-mono text-sky-400 font-bold">
                          {entry.code} · {entry.epigraphs}
                        </div>
                        <h3 className="text-base font-display font-bold text-white mt-0.5">
                          {entry.title}
                        </h3>
                      </div>
                    </div>

                    <div className="rounded-lg bg-teal-500/10 border border-teal-500/30 px-3 py-2 text-xs text-teal-200 leading-relaxed">
                      <strong className="font-mono text-teal-300">Regla de consultor: </strong>
                      {entry.consultantRule}
                    </div>

                    <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                      {entry.keyIdeas.map((idea, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-sky-400 font-mono mt-0.5">•</span>
                          <span>{idea}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-2 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {entry.commands.map((c, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-1.5"
                        >
                          <div className="font-mono text-[11px] text-amber-300 font-semibold break-all">
                            {c.cmd}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{c.purpose}</div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))
              )}
            </div>
          )}

          {activeTab === 'commands' && (
            <div className="rounded-xl border border-slate-800 overflow-hidden bg-[#09101d]">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 font-mono text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2.5">Bloque</th>
                    <th className="px-3.5 py-2.5">Orden / Fórmula</th>
                    <th className="px-3.5 py-2.5">Para qué sirve en la auditoría</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {allCommands.map((c, idx) => (
                    <tr key={idx} className="hover:bg-slate-900/60">
                      <td className="px-3.5 py-2 font-mono text-sky-400 whitespace-nowrap">
                        {c.code}
                      </td>
                      <td className="px-3.5 py-2 font-mono text-amber-300 font-semibold">
                        {c.cmd}
                      </td>
                      <td className="px-3.5 py-2 text-slate-300">{c.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'glossary' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="rounded-xl bg-[#09101d] border border-slate-800 p-3.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">{item.term}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-sky-300">
                      {item.block}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.definition}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#09101d] border-t border-slate-800 flex items-center justify-between gap-3">
          <span className="text-xs font-mono text-slate-400">
            Atajo rápido en la clínica: pulsa [G] para abrir esta guía MF0486.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs transition cursor-pointer"
          >
            Cerrar Manual
          </button>
        </div>
      </div>
    </div>
  );
}
