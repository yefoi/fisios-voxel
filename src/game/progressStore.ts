import type { ClinicShift, NpcId } from './worldLayout';
import { FINAL_EXAM_QUESTIONS } from './missionsData';
import {
  createInitialWarehousePhysical,
  type WarehousePhysicalState,
} from './advancedLabsEngine';

export interface ExamBreakdownItem {
  questionId: number;
  block: string;
  question: string;
  selectedOption: string;
  correctOption: string;
  explanation: string;
  isCorrect: boolean;
}

export interface ExamGradeResult {
  correctCount: number;
  totalQuestions: number;
  gradeOutOf10: number;
  passed: boolean;
  blockScores: Record<string, { correct: number; total: number }>;
  mistakes: ExamBreakdownItem[];
}

export interface ConsultantExtras {
  debunkedMyths: Record<string, boolean>;
  serverInstallHardened: boolean;
  forensicLogsSolved: boolean;
  networkDiagSolved: boolean;
  usbEncryptionSolved: boolean;
  phishingTriageSolved: boolean;
  continuityAuditSolved: boolean;
  accountLifecycleSolved: boolean;
  budgetResidualSigned: boolean;
  selectedSafeguardIds: string[];
  crisisDrillCompleted: boolean;
  crisisScores: {
    technical: number;
    risk: number;
    executive: number;
    overallGrade: 'SOBRESALIENTE' | 'NOTABLE' | 'APROBADO' | 'MEJORABLE';
  } | null;
  // 10 mejoras prácticas Ficha A11 + A14
  routerIsolated: boolean;
  restoreDrillSolved: boolean;
  warehousePhysical: WarehousePhysicalState;
  srvHardeningLiveSolved: boolean;
  ratCompleted: boolean;
  elenaR10Solved: boolean;
  thirdPartyAudited: boolean;
  staffAwarenessSolved: boolean;
  month6ReviewSolved: boolean;
}

export interface ClinicProgress {
  completedMissions: Record<NpcId, boolean>;
  examBestGrade: number | null;
  examCompleted: boolean;
  soundEnabled: boolean;
  clinicShift: ClinicShift;
  examNoAssistMode: boolean;
  consultantExtras: ConsultantExtras;
}

const STORAGE_KEY = 'mf0486_clinica_fisios_voxel_v2';

export function createInitialConsultantExtras(): ConsultantExtras {
  return {
    debunkedMyths: {},
    serverInstallHardened: false,
    forensicLogsSolved: false,
    networkDiagSolved: false,
    usbEncryptionSolved: false,
    phishingTriageSolved: false,
    continuityAuditSolved: false,
    accountLifecycleSolved: false,
    budgetResidualSigned: false,
    selectedSafeguardIds: [],
    crisisDrillCompleted: false,
    crisisScores: null,
    routerIsolated: false,
    restoreDrillSolved: false,
    warehousePhysical: createInitialWarehousePhysical(),
    srvHardeningLiveSolved: false,
    ratCompleted: false,
    elenaR10Solved: false,
    thirdPartyAudited: false,
    staffAwarenessSolved: false,
    month6ReviewSolved: false,
  };
}

export function createInitialProgress(): ClinicProgress {
  return {
    completedMissions: {
      lucia: false,
      jorge: false,
      elena: false,
      srv_fisios: false,
      dc_fisios: false,
      marta: false,
    },
    examBestGrade: null,
    examCompleted: false,
    soundEnabled: true,
    clinicShift: 'morning',
    examNoAssistMode: false,
    consultantExtras: createInitialConsultantExtras(),
  };
}

export function countCompletedMissions(progress: ClinicProgress): number {
  return Object.values(progress.completedMissions).filter(Boolean).length;
}

export function isExamUnlocked(progress: ClinicProgress): boolean {
  return (
    progress.completedMissions.lucia &&
    progress.completedMissions.jorge &&
    progress.completedMissions.elena &&
    progress.completedMissions.srv_fisios &&
    progress.completedMissions.dc_fisios
  );
}

/**
 * Clinic Security Score (0..100):
 * - Baseline clinic security: 15 (before audit)
 * - Each of the 6 completed audit areas: +12 points (72 total)
 * - Final Exam score contribution: up to +13 points
 */
export function calculateSecurityScore(progress: ClinicProgress): number {
  const missionPoints = countCompletedMissions(progress) * 12;
  const examPoints =
    progress.examBestGrade !== null
      ? Math.round((progress.examBestGrade / 10) * 13)
      : 0;
  return Math.min(100, 15 + missionPoints + examPoints);
}

export function gradeExam(answers: Record<number, number>): ExamGradeResult {
  let correctCount = 0;
  const blockScores: Record<string, { correct: number; total: number }> = {};
  const mistakes: ExamBreakdownItem[] = [];

  for (const q of FINAL_EXAM_QUESTIONS) {
    if (!blockScores[q.block]) {
      blockScores[q.block] = { correct: 0, total: 0 };
    }
    blockScores[q.block].total += 1;

    const selectedIdx = answers[q.id];
    const isCorrect = selectedIdx === q.correctIndex;

    if (isCorrect) {
      correctCount += 1;
      blockScores[q.block].correct += 1;
    } else {
      mistakes.push({
        questionId: q.id,
        block: q.block,
        question: q.question,
        selectedOption:
          selectedIdx !== undefined ? q.options[selectedIdx] : '(Sin responder)',
        correctOption: q.options[q.correctIndex],
        explanation: q.explanation,
        isCorrect: false,
      });
    }
  }

  const totalQuestions = FINAL_EXAM_QUESTIONS.length;
  const gradeOutOf10 = Number(((correctCount / totalQuestions) * 10).toFixed(2));

  return {
    correctCount,
    totalQuestions,
    gradeOutOf10,
    passed: gradeOutOf10 >= 5,
    blockScores,
    mistakes,
  };
}

export function loadProgress(): ClinicProgress {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<ClinicProgress>;
    const base = createInitialProgress();
    return {
      completedMissions: {
        ...base.completedMissions,
        ...(parsed.completedMissions || {}),
      },
      examBestGrade:
        typeof parsed.examBestGrade === 'number' ? parsed.examBestGrade : null,
      examCompleted: Boolean(parsed.examCompleted),
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      clinicShift:
        parsed.clinicShift === 'afternoon' ? 'afternoon' : 'morning',
      examNoAssistMode: Boolean(parsed.examNoAssistMode),
      consultantExtras: {
        ...base.consultantExtras,
        ...(parsed.consultantExtras || {}),
        debunkedMyths: {
          ...base.consultantExtras.debunkedMyths,
          ...(parsed.consultantExtras?.debunkedMyths || {}),
        },
        warehousePhysical: {
          ...base.consultantExtras.warehousePhysical,
          ...(parsed.consultantExtras?.warehousePhysical || {}),
        },
      },
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: ClinicProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export function clearProgress(): ClinicProgress {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }
  return createInitialProgress();
}
