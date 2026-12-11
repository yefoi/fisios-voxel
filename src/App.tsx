import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PLAYER_SPAWN,
  ROOMS,
  type NpcId,
  type NpcPlacement,
  type RoomDefinition,
} from './game/worldLayout';
import {
  calculateSecurityScore,
  clearProgress,
  countCompletedMissions,
  isExamUnlocked,
  loadProgress,
  saveProgress,
  type ClinicProgress,
  type ConsultantExtras,
} from './game/progressStore';
import {
  ClinicScene,
  type GamePhase,
  type MobileMoveVector,
} from './three/ClinicScene';
import { TitleOverlay } from './components/TitleOverlay';
import { GameHud } from './components/GameHud';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { MartaPermissionsLab } from './components/missions/MartaPermissionsLab';
import { CarlosPhysioLab } from './components/missions/CarlosPhysioLab';
import { JavierLabTerminal } from './components/missions/JavierLabTerminal';
import { ElenaLogsPortsLab } from './components/missions/ElenaLogsPortsLab';
import { SofiaContinuityLab } from './components/missions/SofiaContinuityLab';
import { DirectoraRiskExamLab } from './components/missions/DirectoraRiskExamLab';
import { PauseModal, VictoryModal } from './components/StatusModals';
import { ConsultantDossierModal } from './components/ConsultantDossierModal';
import { FieldManualModal } from './components/FieldManualModal';
import {
  buildConsultantAuditReport,
  getClinicGlobalRiskPosture,
} from './game/riskBiaEngine';
import { buildPrintableExecutiveHtmlReport } from './game/advancedLabsEngine';
import { soundEngine } from './audio/soundEngine';

function hasAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [phase, setPhase] = useState<GamePhase>(() =>
    hasAutostartParam() ? 'playing' : 'title',
  );
  const [progress, setProgress] = useState<ClinicProgress>(() => {
    const loaded = loadProgress();
    soundEngine.setEnabled(loaded.soundEnabled);
    return loaded;
  });

  const [currentRoom, setCurrentRoom] = useState<RoomDefinition>(ROOMS[0]);
  const [nearNpc, setNearNpc] = useState<NpcPlacement | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<NpcId | null>(null);
  const [dossierOpen, setDossierOpen] = useState(false);
  const [manualFilterNpc, setManualFilterNpc] = useState<NpcId | 'all' | null>(null);
  const [playerPos, setPlayerPos] = useState({ x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z });
  const manualOpen = manualFilterNpc !== null;
  const [teleportTarget, setTeleportTarget] = useState<{
    x: number;
    z: number;
    nonce: number;
  } | null>(null);

  const mobileInputRef = useRef<MobileMoveVector>({ dx: 0, dz: 0 });
  const victoryShownRef = useRef(false);

  const completedCount = countCompletedMissions(progress);
  const securityScore = calculateSecurityScore(progress);
  const examUnlocked = isExamUnlocked(progress);
  const riskPosture = getClinicGlobalRiskPosture(progress);

  // Sync progress to localStorage & Web Audio engine
  useEffect(() => {
    saveProgress(progress);
    soundEngine.setEnabled(progress.soundEnabled);
  }, [progress]);

  // Mirror state on document.body.dataset.state for predictable game shell inspection
  useEffect(() => {
    const bodyState =
      phase === 'title'
        ? 'title'
        : phase === 'paused'
          ? 'paused'
          : phase === 'gameover'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = bodyState;
  }, [phase]);

  const handleStartGame = useCallback(() => {
    soundEngine.play('dialogue');
    setPhase('playing');
  }, []);

  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      soundEngine.setEnabled(nextEnabled);
      if (nextEnabled) soundEngine.play('key');
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, []);

  const handleToggleShift = useCallback(() => {
    soundEngine.play('key');
    setProgress((prev) => ({
      ...prev,
      clinicShift: prev.clinicShift === 'morning' ? 'afternoon' : 'morning',
    }));
  }, []);

  const handleToggleNoAssist = useCallback(() => {
    soundEngine.play('key');
    setProgress((prev) => ({
      ...prev,
      examNoAssistMode: !prev.examNoAssistMode,
    }));
  }, []);

  const handleInteractNpc = useCallback((npc: NpcPlacement) => {
    soundEngine.play('dialogue');
    setActiveNpcId(npc.id);
    setPhase('dialogue');
  }, []);

  const handleTeleportRoom = useCallback((room: RoomDefinition) => {
    soundEngine.play('key');
    setTeleportTarget({
      x: room.teleportPoint.x,
      z: room.teleportPoint.z,
      nonce: Date.now() + Math.random(),
    });
  }, []);

  const handleJumpToNpcRoom = useCallback(
    (npcId: NpcId) => {
      const targetRoom = ROOMS.find((room) => room.npcId === npcId);
      setDossierOpen(false);
      if (targetRoom) {
        handleTeleportRoom(targetRoom);
      }
    },
    [handleTeleportRoom],
  );

  const handleDownloadReport = useCallback(() => {
    soundEngine.play('success');
    const reportText = buildConsultantAuditReport(progress);
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'informe-auditoria-clinica-fisios.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [progress]);

  const handleDownloadPrintableHtml = useCallback(() => {
    soundEngine.play('success');
    const html = buildPrintableExecutiveHtmlReport(progress, securityScore);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'informe-ejecutivo-clinica-fisios.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [progress, securityScore]);

  const handleCompleteMission = useCallback((npcId: NpcId) => {
    setProgress((prev) => {
      if (prev.completedMissions[npcId]) return prev;
      return {
        ...prev,
        completedMissions: {
          ...prev.completedMissions,
          [npcId]: true,
        },
      };
    });
  }, []);

  const handleFinishExam = useCallback((gradeOutOf10: number, passed: boolean) => {
    setProgress((prev) => {
      const best =
        prev.examBestGrade === null ? gradeOutOf10 : Math.max(prev.examBestGrade, gradeOutOf10);
      return {
        ...prev,
        examBestGrade: best,
        examCompleted: prev.examCompleted || passed,
      };
    });
  }, []);

  const handleUpdateExtras = useCallback((patch: Partial<ConsultantExtras>) => {
    setProgress((prev) => ({
      ...prev,
      consultantExtras: {
        ...prev.consultantExtras,
        ...patch,
      },
    }));
  }, []);

  const handleDebunkMyth = useCallback((mythId: string) => {
    setProgress((prev) => {
      if (prev.consultantExtras.debunkedMyths[mythId]) return prev;
      return {
        ...prev,
        consultantExtras: {
          ...prev.consultantExtras,
          debunkedMyths: {
            ...prev.consultantExtras.debunkedMyths,
            [mythId]: true,
          },
        },
      };
    });
  }, []);

  const handleOpenManual = useCallback((npcFilter: NpcId | 'all' = 'all') => {
    soundEngine.play('key');
    setManualFilterNpc(npcFilter);
  }, []);

  const handleCloseMission = useCallback(() => {
    setActiveNpcId(null);
    const allMissionsDone =
      progress.completedMissions.lucia &&
      progress.completedMissions.jorge &&
      progress.completedMissions.elena &&
      progress.completedMissions.srv_fisios &&
      progress.completedMissions.dc_fisios &&
      progress.completedMissions.marta;

    if (allMissionsDone && progress.examCompleted && !victoryShownRef.current) {
      victoryShownRef.current = true;
      setPhase('gameover');
    } else {
      setPhase('playing');
    }
  }, [progress]);

  const handleResetProgress = useCallback(() => {
    soundEngine.play('key');
    victoryShownRef.current = false;
    const fresh = clearProgress();
    setProgress(fresh);
    setActiveNpcId(null);
    setDossierOpen(false);
    setManualFilterNpc(null);
    setTeleportTarget({
      x: PLAYER_SPAWN.x,
      z: PLAYER_SPAWN.z,
      nonce: Date.now() + Math.random(),
    });
    setPhase('playing');
  }, []);

  // Global keyboard shortcuts (Title start, Escape, P pause, I dossier, G manual, M mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target !== null &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (phase === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault();
          handleStartGame();
        }
        return;
      }

      if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (manualOpen) {
          setManualFilterNpc(null);
          return;
        }
        if (dossierOpen) {
          setDossierOpen(false);
          return;
        }
        if (phase === 'playing') {
          setPhase('paused');
        } else if (phase === 'paused') {
          setPhase('playing');
        } else if (phase === 'dialogue') {
          setActiveNpcId(null);
          setPhase('playing');
        } else if (phase === 'mission') {
          handleCloseMission();
        }
        return;
      }

      if (isTyping) return;

      if ((e.key === 'g' || e.key === 'G') && !e.repeat) {
        e.preventDefault();
        soundEngine.play('key');
        setManualFilterNpc((prev) => (prev !== null ? null : 'all'));
      } else if (
        (e.key === 'i' || e.key === 'I') &&
        !e.repeat &&
        phase === 'playing' &&
        !manualOpen
      ) {
        e.preventDefault();
        soundEngine.play('key');
        setDossierOpen((prev) => !prev);
      } else if ((e.key === 'p' || e.key === 'P') && !e.repeat && !dossierOpen && !manualOpen) {
        if (phase === 'playing') {
          e.preventDefault();
          setPhase('paused');
        } else if (phase === 'paused') {
          e.preventDefault();
          setPhase('playing');
        }
      } else if ((e.key === 'm' || e.key === 'M') && !e.repeat) {
        e.preventDefault();
        handleToggleSound();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, dossierOpen, manualOpen, handleStartGame, handleCloseMission, handleToggleSound]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#162032] select-none">
      {/* Live 3D Voxel Clinic World */}
      <ClinicScene
        phase={dossierOpen || manualOpen ? 'dialogue' : phase}
        completedMissions={progress.completedMissions}
        warehousePhysical={{
          ...progress.consultantExtras.warehousePhysical,
          routerIsolated: progress.consultantExtras.routerIsolated,
        }}
        clinicShift={progress.clinicShift}
        teleportTarget={teleportTarget}
        mobileInputRef={mobileInputRef}
        onRoomChange={setCurrentRoom}
        onNearNpcChange={setNearNpc}
        onInteractNpc={handleInteractNpc}
        onPlayerPositionSample={(x, z) => setPlayerPos({ x, z })}
      />

      {/* Title Screen Overlay over Live 3D World */}
      {phase === 'title' && (
        <TitleOverlay
          completedCount={completedCount}
          securityScore={securityScore}
          onStart={handleStartGame}
        />
      )}

      {/* Minimalist Gameplay HUD */}
      {phase !== 'title' && (
        <GameHud
          currentRoom={currentRoom}
          nearNpc={phase === 'playing' && !dossierOpen && !manualOpen ? nearNpc : null}
          completedMissions={progress.completedMissions}
          completedCount={completedCount}
          securityScore={securityScore}
          riskPostureLabel={riskPosture.label}
          soundEnabled={progress.soundEnabled}
          clinicShift={progress.clinicShift}
          examNoAssistMode={progress.examNoAssistMode}
          playerPos={playerPos}
          mobileInputRef={mobileInputRef}
          onToggleSound={handleToggleSound}
          onToggleShift={handleToggleShift}
          onToggleNoAssist={handleToggleNoAssist}
          onPause={() => {
            setDossierOpen(false);
            setManualFilterNpc(null);
            setPhase('paused');
          }}
          onOpenDossier={() => {
            soundEngine.play('key');
            setDossierOpen(true);
          }}
          onOpenManual={() => handleOpenManual('all')}
          onInteractNpc={handleInteractNpc}
          onTeleportRoom={handleTeleportRoom}
        />
      )}

      {/* Consultant Audit Dossier Modal */}
      {dossierOpen && phase !== 'title' && (
        <ConsultantDossierModal
          progress={progress}
          onJumpToRoom={handleJumpToNpcRoom}
          onOpenManual={handleOpenManual}
          onDownloadReport={handleDownloadReport}
          onDownloadPrintableHtml={handleDownloadPrintableHtml}
          onClose={() => setDossierOpen(false)}
        />
      )}

      {/* RPG NPC Dialogue Modal */}
      {phase === 'dialogue' && activeNpcId && (
        <NpcDialogueModal
          npcId={activeNpcId}
          clinicShift={progress.clinicShift}
          isCompleted={progress.completedMissions[activeNpcId]}
          onStartMission={() => {
            soundEngine.play('key');
            setPhase('mission');
          }}
          onClose={() => {
            setActiveNpcId(null);
            setPhase('playing');
          }}
        />
      )}

      {/* Interactive Mission Modals */}
      {phase === 'mission' && activeNpcId === 'lucia' && (
        <MartaPermissionsLab
          isAlreadyCompleted={progress.completedMissions.lucia}
          consultantExtras={progress.consultantExtras}
          clinicShift={progress.clinicShift}
          noAssistMode={progress.examNoAssistMode}
          onComplete={() => handleCompleteMission('lucia')}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('lucia')}
          onClose={handleCloseMission}
        />
      )}

      {phase === 'mission' && activeNpcId === 'jorge' && (
        <CarlosPhysioLab
          isAlreadyCompleted={progress.completedMissions.jorge}
          consultantExtras={progress.consultantExtras}
          onComplete={() => handleCompleteMission('jorge')}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('jorge')}
          onClose={handleCloseMission}
        />
      )}

      {phase === 'mission' && activeNpcId === 'elena' && (
        <JavierLabTerminal
          isAlreadyCompleted={progress.completedMissions.elena}
          consultantExtras={progress.consultantExtras}
          noAssistMode={progress.examNoAssistMode}
          onComplete={() => handleCompleteMission('elena')}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('elena')}
          onClose={handleCloseMission}
        />
      )}

      {phase === 'mission' && activeNpcId === 'srv_fisios' && (
        <ElenaLogsPortsLab
          isAlreadyCompleted={progress.completedMissions.srv_fisios}
          consultantExtras={progress.consultantExtras}
          noAssistMode={progress.examNoAssistMode}
          onComplete={() => handleCompleteMission('srv_fisios')}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('srv_fisios')}
          onClose={handleCloseMission}
        />
      )}

      {phase === 'mission' && activeNpcId === 'dc_fisios' && (
        <SofiaContinuityLab
          isAlreadyCompleted={progress.completedMissions.dc_fisios}
          consultantExtras={progress.consultantExtras}
          onComplete={() => handleCompleteMission('dc_fisios')}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('dc_fisios')}
          onClose={handleCloseMission}
        />
      )}

      {phase === 'mission' && activeNpcId === 'marta' && (
        <DirectoraRiskExamLab
          progress={progress}
          examUnlocked={examUnlocked}
          onCompleteMission={() => handleCompleteMission('marta')}
          onFinishExam={handleFinishExam}
          onUpdateExtras={handleUpdateExtras}
          onDebunkMyth={handleDebunkMyth}
          onOpenManual={() => handleOpenManual('marta')}
          onClose={handleCloseMission}
        />
      )}

      {/* Global MF0486 Field Manual Overlay (z-50 over missions & dossier) */}
      {manualFilterNpc !== null && (
        <FieldManualModal
          initialFilterNpc={manualFilterNpc}
          onClose={() => setManualFilterNpc(null)}
        />
      )}

      {/* Pause Modal */}
      {phase === 'paused' && (
        <PauseModal
          completedCount={completedCount}
          securityScore={securityScore}
          onResume={() => setPhase('playing')}
          onResetProgress={handleResetProgress}
          onReturnTitle={() => {
            setActiveNpcId(null);
            setDossierOpen(false);
            setManualFilterNpc(null);
            setPhase('title');
          }}
        />
      )}

      {/* Victory / Audit Complete Modal */}
      {phase === 'gameover' && (
        <VictoryModal
          securityScore={securityScore}
          examBestGrade={progress.examBestGrade ?? 10}
          onDownloadReport={handleDownloadReport}
          onContinueExploring={() => setPhase('playing')}
          onRestartAudit={handleResetProgress}
        />
      )}
    </main>
  );
}
