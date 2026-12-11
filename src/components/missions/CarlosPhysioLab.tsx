import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  X,
  BookOpen,
  MailWarning,
  ShieldAlert,
  ShieldCheck,
  HardDrive,
  Stethoscope,
  Users,
} from 'lucide-react';
import {
  CARLOS_PHISHING_EMAILS,
  CARLOS_CLINICAL_QUESTIONS,
} from '../../game/missionsData';
import {
  CLIENT_MYTHS,
  USB_ENCRYPTION_CHALLENGES,
} from '../../game/consultantSimEngine';
import {
  STAFF_AWARENESS_CASES,
  evaluateStaffAwareness,
} from '../../game/advancedLabsEngine';
import type { ConsultantExtras } from '../../game/progressStore';
import { VoxelPortrait } from '../VoxelPortrait';
import { NpcHintBox } from '../NpcHintBox';
import { ClientMythCard } from './ClientMythCard';
import { soundEngine } from '../../audio/soundEngine';

interface CarlosPhysioLabProps {
  isAlreadyCompleted: boolean;
  consultantExtras: ConsultantExtras;
  onUpdateExtras: (patch: Partial<ConsultantExtras>) => void;
  onDebunkMyth: (mythId: string) => void;
  onOpenManual: () => void;
  onComplete: () => void;
  onClose: () => void;
}

export function CarlosPhysioLab({
  isAlreadyCompleted,
  consultantExtras,
  onUpdateExtras,
  onDebunkMyth,
  onOpenManual,
  onComplete,
  onClose,
}: CarlosPhysioLabProps) {
  const [activeTab, setActiveTab] = useState<'clinical' | 'usb' | 'staff'>('clinical');
  const [staffAnswers, setStaffAnswers] = useState<Record<string, string>>(() =>
    consultantExtras.staffAwarenessSolved
      ? Object.fromEntries(STAFF_AWARENESS_CASES.map((c) => [c.id, c.correctOptionId]))
      : {},
  );

  // Tab 1: Phishing Email Triage + Clinical Hygiene Questions
  const [emailChoices, setEmailChoices] = useState<Record<string, boolean>>({});
  const [emailSolved, setEmailSolved] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted || consultantExtras.phishingTriageSolved
      ? Object.fromEntries(CARLOS_PHISHING_EMAILS.map((m) => [m.id, true]))
      : {},
  );
  const [clinicalChoices, setClinicalChoices] = useState<Record<string, number>>({});
  const [clinicalSolved, setClinicalSolved] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted || consultantExtras.phishingTriageSolved
      ? Object.fromEntries(CARLOS_CLINICAL_QUESTIONS.map((q) => [q.id, true]))
      : {},
  );

  // Tab 2: USB FAT32/exFAT + Encryption + VPN Myth
  const [usbChoices, setUsbChoices] = useState<Record<string, number>>({});
  const [usbSolved, setUsbSolved] = useState<Record<string, boolean>>(() =>
    isAlreadyCompleted || consultantExtras.usbEncryptionSolved
      ? Object.fromEntries(USB_ENCRYPTION_CHALLENGES.map((c) => [c.id, true]))
      : {},
  );

  const [completionSent, setCompletionSent] = useState(isAlreadyCompleted);

  const jorgeMyths = CLIENT_MYTHS.filter((m) => m.npcId === 'jorge');

  const emailSolvedCount = Object.values(emailSolved).filter(Boolean).length;
  const clinicalSolvedCount = Object.values(clinicalSolved).filter(Boolean).length;
  const usbSolvedCount = Object.values(usbSolved).filter(Boolean).length;

  const tab1Total = CARLOS_PHISHING_EMAILS.length + CARLOS_CLINICAL_QUESTIONS.length;
  const tab1Solved = emailSolvedCount + clinicalSolvedCount;
  const tab1Done = tab1Solved === tab1Total;
  const tab2Done = usbSolvedCount === USB_ENCRYPTION_CHALLENGES.length;
  const allSolved = tab1Done && tab2Done;

  useEffect(() => {
    if (tab1Done && !consultantExtras.phishingTriageSolved) {
      onUpdateExtras({ phishingTriageSolved: true });
    }
  }, [tab1Done, consultantExtras.phishingTriageSolved, onUpdateExtras]);

  const staffEval = evaluateStaffAwareness(staffAnswers);

  useEffect(() => {
    if (staffEval.passed && !consultantExtras.staffAwarenessSolved) {
      onUpdateExtras({ staffAwarenessSolved: true });
    }
  }, [staffEval.passed, consultantExtras.staffAwarenessSolved, onUpdateExtras]);

  useEffect(() => {
    if (tab2Done && !consultantExtras.usbEncryptionSolved) {
      onUpdateExtras({ usbEncryptionSolved: true });
    }
  }, [tab2Done, consultantExtras.usbEncryptionSolved, onUpdateExtras]);

  useEffect(() => {
    if (allSolved && !completionSent) {
      setCompletionSent(true);
      soundEngine.play('victory');
      onComplete();
    }
  }, [allSolved, completionSent, onComplete]);

  function judgeEmail(emailId: string, pickedPhishing: boolean, actualPhishing: boolean) {
    setEmailChoices((prev) => ({ ...prev, [emailId]: pickedPhishing }));
    if (pickedPhishing === actualPhishing) {
      soundEngine.play('success');
      setEmailSolved((prev) => ({ ...prev, [emailId]: true }));
    } else {
      soundEngine.play('error');
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="carlos-physio-title"
      className="fixed inset-0 z-30 bg-slate-950/80 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-2xl bg-[#0d1526] border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#09101d] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <VoxelPortrait character="jorge" size={44} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-teal-300">
                Consultas de Fisioterapia · Misión 2 (R2 Phishing / R8 USB / RGPD)
              </div>
              <h2
                id="carlos-physio-title"
                className="font-display text-lg sm:text-xl font-bold text-white truncate"
              >
                Puesto Clínico, Correo Trampa (R2) y USB (R8) · Jorge
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:block text-xs font-mono text-slate-300 tabular-nums">
              Puesto: {tab1Solved}/{tab1Total} · USB: {usbSolvedCount}/
              {USB_ENCRYPTION_CHALLENGES.length}
            </div>
            <button
              type="button"
              onClick={onOpenManual}
              className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 text-xs font-mono font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Manual A05/A11</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar Auditoría de Puesto Clínico"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de la misión de Jorge"
          className="px-5 pt-3 bg-[#09101d] border-b border-slate-800 flex flex-wrap items-center gap-2 shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'clinical'}
            onClick={() => setActiveTab('clinical')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'clinical'
                ? 'border-teal-400 text-teal-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Stethoscope className="w-4 h-4" />
            <span>
              1. Puesto Clínico, Phishing & RGPD ({tab1Solved}/{tab1Total})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'usb'}
            onClick={() => setActiveTab('usb')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'usb'
                ? 'border-amber-400 text-amber-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HardDrive className="w-4 h-4" />
            <span>
              2. USB FAT32/exFAT & Cifrado ({usbSolvedCount}/{USB_ENCRYPTION_CHALLENGES.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            data-testid="tab-jorge-staff"
            aria-selected={activeTab === 'staff'}
            onClick={() => setActiveTab('staff')}
            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition cursor-pointer flex items-center gap-2 ${
              activeTab === 'staff'
                ? 'border-sky-400 text-sky-300 bg-[#0d1526]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              3. Plantilla (7 Fisios + Portátil Marta) ({staffEval.correctCount}/{staffEval.total})
            </span>
          </button>
        </div>

        {/* Main Content */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {allSolved && (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-emerald-200 text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>
                  <strong>¡Misión de Consultas completada!</strong> Has protegido los puestos
                  clínicos del equipo de 7 fisioterapeutas (Jorge, Sara, Andrés, Nuria, Iván, Raquel
                  y Tomás) frente a correos trampa (R2), miradas indiscretas (RGPD) y fugas en USB
                  (R8).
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

          {activeTab === 'clinical' ? (
            <div className="space-y-5">
              <div className="rounded-xl bg-teal-500/10 border border-teal-500/30 p-3.5 text-xs text-teal-100 leading-relaxed">
                <strong>Escenario clínico (Ficha A11 · R2):</strong> Jorge y los otros seis
                fisioterapeutas (Sara, Andrés, Nuria, Iván, Raquel y Tomás) atienden pacientes de
                9:00 a 21:00 h usando los PC de consulta para historias clínicas y correo. Ayúdales
                a clasificar estos 3 correos de su bandeja (R2) y proteger las pantallas entre
                sesiones.
              </div>

              {/* Part A: Interactive Phishing Email Triage */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-display font-bold text-white">
                    <MailWarning className="w-4 h-4 text-amber-400" />
                    <span>
                      Bandeja de entrada de consulta · Triaje de Phishing ({emailSolvedCount}/
                      {CARLOS_PHISHING_EMAILS.length})
                    </span>
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {CARLOS_PHISHING_EMAILS.map((mail) => {
                    const solved = Boolean(emailSolved[mail.id]);
                    const picked = emailChoices[mail.id];
                    const wrongPick = picked !== undefined && picked !== mail.isPhishing;

                    return (
                      <article
                        key={mail.id}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                          solved
                            ? 'bg-emerald-950/20 border-emerald-500/40'
                            : wrongPick
                              ? 'bg-rose-950/20 border-rose-500/40'
                              : 'bg-[#09101d] border-slate-800'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-400 break-words min-w-0">
                              De: <span className="text-sky-300">{mail.sender}</span>
                            </span>
                            {solved && (
                              <span className="text-[11px] font-mono text-emerald-400 font-semibold shrink-0">
                                ✓ Correcto
                              </span>
                            )}
                          </div>
                          <div className="text-xs font-bold text-white leading-snug">
                            {mail.subject}
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{mail.preview}</p>
                          <div className="px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-amber-300 break-words">
                            {mail.attachmentOrLink}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => judgeEmail(mail.id, false, mail.isPhishing)}
                              className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                                solved && !mail.isPhishing
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : wrongPick && picked === false
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-teal-400'
                              }`}
                            >
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Legítimo</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => judgeEmail(mail.id, true, mail.isPhishing)}
                              className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${
                                solved && mail.isPhishing
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : wrongPick && picked === true
                                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-400'
                              }`}
                            >
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>Phishing</span>
                            </button>
                          </div>

                          {wrongPick && !solved && (
                            <p className="text-[11px] text-rose-200 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2">
                              Fíjate bien en el dominio remitente, el tono de urgencia y el adjunto o
                              enlace antes de clasificarlo.
                            </p>
                          )}

                          {solved && (
                            <p className="text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2 leading-relaxed">
                              {mail.explanation}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Part B: 3 Clinical Hygiene & RGPD Questions */}
              <section className="space-y-3">
                <h3 className="text-sm font-display font-bold text-white">
                  Higiene del Puesto Clínico y RGPD ({clinicalSolvedCount}/
                  {CARLOS_CLINICAL_QUESTIONS.length})
                </h3>

                <div className="space-y-3">
                  {CARLOS_CLINICAL_QUESTIONS.map((q, idx) => {
                    const picked = clinicalChoices[q.id];
                    const solved = Boolean(clinicalSolved[q.id]);
                    return (
                      <article
                        key={q.id}
                        className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-teal-300 font-semibold">
                            {idx + 1}. {q.category}
                          </span>
                          {solved && (
                            <span className="text-xs font-mono text-emerald-400 font-semibold">
                              ✓ Resuelta
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                          {q.prompt}
                        </p>
                        <div className="space-y-1.5">
                          {q.options.map((opt, optIdx) => {
                            const isPicked = picked === optIdx;
                            const isRight = (isPicked || solved) && optIdx === q.correctIndex;
                            const isWrong = isPicked && optIdx !== q.correctIndex;
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => {
                                  setClinicalChoices((prev) => ({ ...prev, [q.id]: optIdx }));
                                  if (optIdx === q.correctIndex) {
                                    soundEngine.play('success');
                                    setClinicalSolved((prev) => ({ ...prev, [q.id]: true }));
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
              </section>

              {tab1Done && !tab2Done && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab('usb')}
                    className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Continuar a 2. USB, Cifrado y Mito VPN →
                  </button>
                </div>
              )}
            </div>
          ) : activeTab === 'usb' ? (
            /* Tab 2: Removable Media (FAT32/exFAT/ext4) & Encryption + VPN Myth */
            <div className="space-y-5">
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 text-xs text-amber-100 leading-relaxed">
                <strong>Caso de consultoría (A05 · R8):</strong> En Clínica Fisios se han usado
                memorias USB sin cifrado para llevar copias o informes de pacientes (riesgo R8 de
                robo o pérdida). Valora los límites de FAT32/exFAT, el cifrado real y el mito de la
                VPN comercial.
              </div>

              <div className="space-y-3">
                {USB_ENCRYPTION_CHALLENGES.map((item) => {
                  const picked = usbChoices[item.id];
                  const solved = Boolean(usbSolved[item.id]);
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-teal-300 font-semibold">
                          {item.title}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Resuelta
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                        {item.scenario}
                      </p>
                      <div className="space-y-1.5">
                        {item.options.map((opt, idx) => {
                          const isPicked = picked === idx;
                          const isRight = (isPicked || solved) && idx === item.correctIndex;
                          const isWrong = isPicked && idx !== item.correctIndex;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setUsbChoices((prev) => ({ ...prev, [item.id]: idx }));
                                if (idx === item.correctIndex) {
                                  soundEngine.play('success');
                                  setUsbSolved((prev) => ({ ...prev, [item.id]: true }));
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
                          {item.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              <div className="space-y-3">
                {jorgeMyths.map((myth) => (
                  <ClientMythCard
                    key={myth.id}
                    myth={myth}
                    alreadyDebunked={Boolean(consultantExtras.debunkedMyths[myth.id])}
                    onDebunked={onDebunkMyth}
                  />
                ))}
              </div>
            </div>
          ) : (
            /* Tab 3: Full Clinic Roster Awareness (Sara, Andrés, Nuria, Iván, Raquel, Tomás + Marta's Laptop) */
            <div className="space-y-4">
              <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 text-xs text-sky-100 leading-relaxed">
                <strong>Ronda de Plantilla Real (Ficha A11):</strong> Atiende las incidencias del
                día a día de los demás fisioterapeutas (Sara, Andrés, Nuria, Iván, Raquel y Tomás) y
                protege el portátil que Marta lleva entre casa y la clínica.
              </div>

              <div className="space-y-3">
                {STAFF_AWARENESS_CASES.map((item) => {
                  const picked = staffAnswers[item.id];
                  const solved = picked === item.correctOptionId;
                  return (
                    <article
                      key={item.id}
                      className="rounded-xl bg-[#09101d] border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-mono text-sky-300 font-semibold">
                          {item.staffNames}
                        </span>
                        {solved && (
                          <span className="text-xs font-mono text-emerald-400 font-semibold">
                            ✓ Resuelta
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                        {item.situation}
                      </p>
                      <div className="space-y-1.5">
                        {item.options.map((opt) => {
                          const isPicked = picked === opt.id;
                          const isRight = isPicked && opt.id === item.correctOptionId;
                          const isWrong = isPicked && opt.id !== item.correctOptionId;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setStaffAnswers((prev) => ({ ...prev, [item.id]: opt.id }));
                                soundEngine.play(
                                  opt.id === item.correctOptionId ? 'success' : 'error',
                                );
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition cursor-pointer ${
                                isRight
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                                  : isWrong
                                    ? 'bg-rose-500/15 border-rose-400 text-rose-200'
                                    : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-sky-400/60'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {solved && (
                        <p className="text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2">
                          {item.explanation}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* Gemini NPC Hint Box */}
          <NpcHintBox
            npcId="jorge"
            npcName="Jorge"
            challengeTitle="Puesto Clínico, Correo Trampa (R2), RGPD y USB (R8)"
            challengeContext="El estudiante (técnico autónomo) asesora a Jorge y al equipo de 7 fisioterapeutas de Clínica Fisios sobre triaje de correos trampa (R2), bloqueo de pantalla (RGPD datos de salud), contraseñas robustas en gestor, custodia y cifrado de USB (R8, FAT32/exFAT, LUKS/BitLocker) y el mito de la VPN comercial."
          />
        </div>
      </div>
    </div>
  );
}
