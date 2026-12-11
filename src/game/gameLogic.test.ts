import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAYER_SPAWN,
  NPC_PLACEMENTS,
  getRoomAt,
  resolveCircleAABBCollision,
  getNearestNpc,
  getWorldColliders,
  ORIGINAL_SAI_POSITION,
  RELOCATED_SAI_POSITION,
} from './worldLayout';
import {
  octalToSymbolic,
  symbolicToOctal,
  bitsToOctal,
  octalToBits,
  evaluateLinuxAccess,
} from './permissionsLogic';
import {
  createInitialElenaServerState,
  executeTerminalInput,
  formatTerminalPrompt,
  getAutocompleteSuggestions,
  OFFICIAL_ISO_SHA256,
} from './terminalEngine';
import {
  createInitialProgress,
  calculateSecurityScore,
  isExamUnlocked,
  gradeExam,
} from './progressStore';
import {
  CARLOS_CLINICAL_QUESTIONS,
  CARLOS_PHISHING_EMAILS,
  FINAL_EXAM_QUESTIONS,
  SOFIA_BACKUP_SCENARIOS,
  SOFIA_CONTINUITY_QUESTIONS,
} from './missionsData';
import {
  createInitialMartaState,
  executeMartaConsoleCommand,
} from './martaConsoleEngine';
import {
  buildConsultantAuditReport,
  computeServerInheritedBia,
  evaluateRiskCell,
  getClinicGlobalRiskPosture,
} from './riskBiaEngine';
import { searchGlossary, searchManualEntries } from './manualData';
import {
  CLIENT_MYTHS,
  evaluateBudgetAndResidualRisk,
  evaluateCrisisDrill,
  evaluateServerInstallChoices,
  executeForensicPipeCommand,
  getConsultationPhaseStatus,
  SRV_FISIOS_INSTALL_DECISIONS,
} from './consultantSimEngine';
import {
  buildPrintableExecutiveHtmlReport,
  createInitialRouterState,
  createInitialWarehousePhysical,
  ELENA_FORENSIC_CASES,
  evaluateElenaR10Forensics,
  evaluateMonth6Pdca,
  evaluateRatAudit,
  evaluateRestoreDrill,
  evaluateStaffAwareness,
  evaluateThirdPartyAudit,
  isRouterHardeningComplete,
  isWarehousePhysicalComplete,
  MONTH6_PDCA_EVENTS,
  RAT_ACTIVITIES,
  RESTORE_DRILL_STEPS,
  runGuestPingSimulation,
  STAFF_AWARENESS_CASES,
  THIRD_PARTY_CASES,
  validateNewRouterPassword,
} from './advancedLabsEngine';

test('world layout spawn is inside Reception and clear of colliders', () => {
  const room = getRoomAt(PLAYER_SPAWN.x, PLAYER_SPAWN.z);
  assert.equal(room.id, 'recepcion');
  const resolved = resolveCircleAABBCollision(
    PLAYER_SPAWN.x,
    PLAYER_SPAWN.z,
    PLAYER_SPAWN.radius,
  );
  assert.ok(Math.abs(resolved.x - PLAYER_SPAWN.x) < 0.001);
  assert.ok(Math.abs(resolved.z - PLAYER_SPAWN.z) < 0.001);
});

test('collision resolver prevents passing through 3x2 interior walls but allows doorways', () => {
  // Blocked at vertical divider x=-6, z=1 (solid wall between Reception and Fisioterapia)
  const blocked = resolveCircleAABBCollision(-6.0, 1.0, 0.45);
  assert.ok(Math.abs(blocked.x - -6.0) >= 0.65);

  // Open doorway at x=-6, z=5.0 between Reception and Fisioterapia
  const doorwayV = resolveCircleAABBCollision(-6.0, 5.0, 0.45);
  assert.equal(doorwayV.x, -6.0);
  assert.equal(doorwayV.z, 5.0);

  // Open doorway at x=0, z=0 between Fisioterapia and Soporte IT
  const doorwayH = resolveCircleAABBCollision(0.0, 0.0, 0.45);
  assert.equal(doorwayH.x, 0.0);
  assert.equal(doorwayH.z, 0.0);
});

test('proximity NPC detection triggers near Lucía and returns null far away', () => {
  const lucia = NPC_PLACEMENTS.find((n) => n.id === 'lucia')!;
  const near = getNearestNpc(lucia.x + 1.5, lucia.z);
  assert.equal(near?.id, 'lucia');

  const far = getNearestNpc(-6.0, 5.0);
  assert.equal(far, null);
});

test('octal <-> symbolic conversions match MF0486 reference cases', () => {
  assert.equal(octalToSymbolic('600'), 'rw-------');
  assert.equal(octalToSymbolic('640'), 'rw-r-----');
  assert.equal(octalToSymbolic('644'), 'rw-r--r--');
  assert.equal(octalToSymbolic('750'), 'rwxr-x---');
  assert.equal(octalToSymbolic('770'), 'rwxrwx---');

  assert.equal(symbolicToOctal('rw-r-----'), '640');
  assert.equal(symbolicToOctal('-rwxr-x---'), '750');
  assert.equal(bitsToOctal(octalToBits('750')), '750');
});

test('Linux single-set permission rule denies owner with --- even if group has rwx, while root bypasses', () => {
  const ownerDenied = evaluateLinuxAccess({
    perms: '---rwxrwx',
    owner: 'lucia',
    group: 'fisios',
    actorUser: 'lucia',
    actorGroups: ['lucia', 'fisios'],
    action: 'r',
  });
  assert.equal(ownerDenied.allowed, false);
  assert.equal(ownerDenied.appliedSet, 'owner');

  const rootAllowed = evaluateLinuxAccess({
    perms: '---------',
    owner: 'lucia',
    group: 'fisios',
    actorUser: 'root',
    actorGroups: ['root'],
    isRoot: true,
    action: 'w',
  });
  assert.equal(rootAllowed.allowed, true);
  assert.equal(rootAllowed.appliedSet, 'root');
});

test('Elena/Auditor N1 terminal simulates sha256sum, Get-FileHash, head -n 5 notas.txt, and prompt', () => {
  assert.equal(formatTerminalPrompt('elena', 'debian'), 'tecnico@portatil-auditor:~$ ');

  const sha = executeTerminalInput('sha256sum debian-12-fisios.iso', 'elena');
  assert.ok(sha.output.includes(OFFICIAL_ISO_SHA256));
  assert.ok(sha.completedTaskIds.includes('carlos-sha256'));

  const ps = executeTerminalInput('Get-FileHash debian-12-fisios.iso', 'elena');
  assert.ok(ps.output.includes(OFFICIAL_ISO_SHA256.toUpperCase()));
  assert.ok(ps.completedTaskIds.includes('carlos-sha256'));

  const head = executeTerminalInput('head -n 5 notas.txt', 'elena');
  assert.equal(head.output.split('\n').length, 5);
  assert.ok(head.completedTaskIds.includes('carlos-head'));

  const completions = getAutocompleteSuggestions('sha', 'elena');
  assert.ok(completions.includes('sha256sum'));
});

test('srv_fisios terminal simulates sudo ss -tulpn (with Telnet 23, FTP 21, MariaDB 3306, SMB 445), journalctl, lsblk, and df -hT /', () => {
  const ss = executeTerminalInput('sudo ss -tulpn', 'srv_fisios');
  assert.ok(ss.output.includes('0.0.0.0:23'));
  assert.ok(ss.output.includes('0.0.0.0:21'));
  assert.ok(ss.output.includes('0.0.0.0:3306'));
  assert.ok(ss.output.includes('127.0.0.1:631'));
  assert.ok(ss.completedTaskIds.includes('elena-ss'));

  const j20 = executeTerminalInput('journalctl -n 20', 'srv_fisios');
  assert.ok(j20.completedTaskIds.includes('elena-journal-20'));

  const jSsh = executeTerminalInput('journalctl -u ssh', 'srv_fisios');
  assert.ok(jSsh.output.includes('sshd'));
  assert.ok(jSsh.completedTaskIds.includes('elena-journal-ssh'));

  const blk = executeTerminalInput('lsblk', 'srv_fisios');
  assert.ok(blk.output.includes('[SWAP]'));
  assert.ok(blk.completedTaskIds.includes('elena-lsblk'));

  const df = executeTerminalInput('df -hT /', 'srv_fisios');
  assert.ok(df.output.includes('ext4'));
  assert.ok(df.completedTaskIds.includes('elena-df'));
});

test('progress store unlocks exam after 5 prior missions and grades 15 questions out of 10', () => {
  const p = createInitialProgress();
  assert.equal(isExamUnlocked(p), false);
  assert.equal(calculateSecurityScore(p), 15);

  p.completedMissions.lucia = true;
  p.completedMissions.jorge = true;
  p.completedMissions.elena = true;
  p.completedMissions.srv_fisios = true;
  assert.equal(isExamUnlocked(p), false);
  p.completedMissions.dc_fisios = true;
  assert.equal(isExamUnlocked(p), true);

  const allRight: Record<number, number> = {};
  for (const q of FINAL_EXAM_QUESTIONS) {
    allRight[q.id] = q.correctIndex;
  }
  const perfect = gradeExam(allRight);
  assert.equal(perfect.totalQuestions, 15);
  assert.equal(perfect.gradeOutOf10, 10);
  assert.equal(perfect.mistakes.length, 0);

  const oneWrong = { ...allRight, [FINAL_EXAM_QUESTIONS[0].id]: 0 };
  const graded = gradeExam(oneWrong);
  assert.equal(graded.correctCount, 14);
  assert.equal(graded.mistakes.length, 1);
});

test('Recepción N2 console handles chmod 770, usermod -L laura, usermod -G trap vs -aG pablo, and setfacl jorge', () => {
  let state = createInitialMartaState();

  const ch = executeMartaConsoleCommand('sudo chmod 770 /srv/recepcion', state);
  assert.ok(ch.completedTaskIds.includes('n2-chmod-770'));
  assert.equal(ch.nextState.recepcionOctal, '770');
  state = ch.nextState;

  const lock = executeMartaConsoleCommand('sudo usermod -L laura', state);
  assert.ok(lock.completedTaskIds.includes('n2-lock-laura'));
  assert.equal(lock.nextState.lauraLocked, true);
  state = lock.nextState;

  // Trap: forgetting -a strips pablo's existing groups and emits warning
  const trap = executeMartaConsoleCommand('sudo usermod -G fisios pablo', state);
  assert.equal(trap.isWarning, true);
  assert.deepEqual(trap.nextState.pabloGroups, ['fisios']);

  // Proper -aG preserves previous groups
  const safe = executeMartaConsoleCommand('sudo usermod -aG fisios pablo', state);
  assert.ok(safe.completedTaskIds.includes('n2-usermod-ag'));
  assert.ok(safe.nextState.pabloGroups.includes('recepcion'));
  assert.ok(safe.nextState.pabloGroups.includes('fisios'));
  state = safe.nextState;

  const acl = executeMartaConsoleCommand('setfacl -m u:jorge:r historia.txt', state);
  assert.ok(acl.completedTaskIds.includes('n2-setfacl'));
  assert.ok(acl.output.includes('+'));
});

test('srv-fisios console disables telnetd, vsftpd, and smbd and removes ports 23/21/445 from ss -tulpn and nmap', () => {
  let serverState = createInitialElenaServerState();
  const beforeSs = executeTerminalInput('sudo ss -tulpn', 'srv_fisios', serverState);
  assert.ok(beforeSs.output.includes('0.0.0.0:23'));
  assert.ok(beforeSs.output.includes('0.0.0.0:21'));
  assert.ok(beforeSs.output.includes('0.0.0.0:445'));

  const disableTelnet = executeTerminalInput(
    'sudo systemctl disable --now telnetd',
    'srv_fisios',
    serverState,
  );
  assert.ok(disableTelnet.completedTaskIds.includes('elena-close-telnet'));
  assert.equal(disableTelnet.nextElenaState?.telnetActive, false);
  serverState = disableTelnet.nextElenaState!;

  const disableFtp = executeTerminalInput(
    'sudo systemctl disable --now vsftpd',
    'srv_fisios',
    serverState,
  );
  assert.ok(disableFtp.completedTaskIds.includes('elena-close-ftp'));
  assert.equal(disableFtp.nextElenaState?.vsftpdActive, false);
  serverState = disableFtp.nextElenaState!;

  const disableSmb = executeTerminalInput(
    'sudo systemctl disable --now smbd',
    'srv_fisios',
    serverState,
  );
  assert.ok(disableSmb.completedTaskIds.includes('elena-close-445'));
  assert.equal(disableSmb.nextElenaState?.smbdActive, false);
  assert.equal(disableSmb.nextElenaState?.smbdEnabled, false);
  serverState = disableSmb.nextElenaState!;

  const afterSs = executeTerminalInput('sudo ss -tulpn', 'srv_fisios', serverState);
  assert.equal(afterSs.output.includes('0.0.0.0:23'), false);
  assert.equal(afterSs.output.includes('0.0.0.0:21'), false);
  assert.equal(afterSs.output.includes('0.0.0.0:445'), false);

  const nmapLocal = executeTerminalInput('nmap 127.0.0.1', 'srv_fisios', serverState);
  assert.ok(nmapLocal.output.includes('631/tcp'));
  assert.equal(nmapLocal.output.includes('445/tcp'), false);

  const nmapNet = executeTerminalInput('nmap 192.168.1.10', 'srv_fisios', serverState);
  assert.equal(nmapNet.output.includes('631/tcp'), false);
});

test('Risk heatmap (A14 scale with R7=3 Medio), BIA server inheritance (RTO 2h / RPO 24h), and Audit Report compute accurately', () => {
  assert.deepEqual(evaluateRiskCell(2, 3), { score: 6, level: 'Alto' });
  assert.deepEqual(evaluateRiskCell(1, 3), { score: 3, level: 'Medio' }); // R7 in original A14 scale
  assert.deepEqual(evaluateRiskCell(2, 2), { score: 4, level: 'Medio' });
  assert.deepEqual(evaluateRiskCell(2, 1), { score: 2, level: 'Bajo' });

  const bia = computeServerInheritedBia();
  assert.equal(bia.inheritedRtoHours, 2);
  assert.equal(bia.inheritedRpoHours, 24);

  const p = createInitialProgress();
  assert.equal(getClinicGlobalRiskPosture(p).label, 'CRÍTICO');
  p.completedMissions = {
    lucia: true,
    jorge: true,
    elena: true,
    srv_fisios: true,
    dc_fisios: true,
    marta: true,
  };
  assert.equal(getClinicGlobalRiskPosture(p).label, 'CONTROLADO');

  const report = buildConsultantAuditReport(p);
  assert.ok(report.includes('CLÍNICA FISIOS'));
  assert.ok(report.includes('REMEDIADO'));
  assert.ok(report.includes('6/6'));
  assert.ok(report.includes('2.000 €'));
});

test('MF0486 Field Manual and Glossary search return relevant syllabus entries', () => {
  const shaHits = searchManualEntries('SHA-256');
  assert.ok(shaHits.some((e) => e.id === 'a03-a04'));

  const srvOnly = searchManualEntries('', 'srv_fisios');
  assert.ok(srvOnly.length >= 2);
  assert.ok(srvOnly.every((e) => e.relatedNpcId === 'srv_fisios'));

  const ensHits = searchGlossary('RD 311/2022');
  assert.ok(ensHits.some((g) => g.term.includes('ENS')));
});

test('2.000 € budget simulator flags disproportionate safeguard and ensures residual risk is never zero', () => {
  const trapEval = evaluateBudgetAndResidualRisk([
    'sg-sai-backups',
    'sg-n2-access',
    'sg-teclado-blindado',
  ]);
  assert.equal(trapEval.hasDisproportionateChoice, true);
  assert.equal(trapEval.canSignAcceptance, false);

  const optimal = evaluateBudgetAndResidualRisk([
    'sg-sai-backups',
    'sg-n2-access',
    'sg-router-vpn-hardening',
    'sg-logs-phishing',
  ]);
  assert.equal(optimal.spent, 1900);
  assert.equal(optimal.overBudget, false);
  assert.equal(optimal.canSignAcceptance, true);
  assert.ok(optimal.risks.every((r) => r.residualScore >= 1 && r.residualLevel === 'Bajo'));
});

test('A13 server hardening, forensic grep pipes, A11 phases, and Crisis Drill scorecard work accurately', () => {
  const perfectChoices: Record<string, number> = {};
  for (const d of SRV_FISIOS_INSTALL_DECISIONS) {
    perfectChoices[d.id] = d.correctIndex;
  }
  assert.equal(evaluateServerInstallChoices(perfectChoices).allCorrect, true);

  // Case-sensitive grep trap vs grep -i
  const caseMiss = executeForensicPipeCommand('grep "failed" /var/log/auth.log');
  assert.equal(caseMiss.isError, true);
  const caseHit = executeForensicPipeCommand('grep -i "failed" /var/log/auth.log');
  assert.equal(caseHit.matchedQueryId, 'pipe-grep-i');
  assert.ok(caseHit.output.includes('203.0.113.45'));

  const countPipe = executeForensicPipeCommand(
    'sudo journalctl -b | grep "authentication failure" | wc -l',
  );
  assert.equal(countPipe.output, '14');
  assert.equal(countPipe.matchedQueryId, 'pipe-count-failures');

  const p = createInitialProgress();
  p.completedMissions = {
    lucia: true,
    jorge: true,
    elena: true,
    srv_fisios: true,
    dc_fisios: true,
    marta: true,
  };
  p.consultantExtras.budgetResidualSigned = true;
  const drill = evaluateCrisisDrill(p, p.consultantExtras, {
    'drill-1': 0,
    'drill-2': 0,
    'drill-3': 0,
    'drill-4': 0,
  });
  assert.equal(drill.overallGrade, 'SOBRESALIENTE');
  assert.equal(drill.technical, 100);
  assert.equal(drill.risk, 100);
  assert.equal(drill.executive, 100);

  p.consultantExtras.crisisDrillCompleted = true;
  p.consultantExtras.crisisScores = {
    technical: drill.technical,
    risk: drill.risk,
    executive: drill.executive,
    overallGrade: drill.overallGrade,
  };
  const phases = getConsultationPhaseStatus(p);
  assert.ok(phases.every((ph) => ph.completed));
  assert.ok(buildConsultantAuditReport(p).includes('SOBRESALIENTE'));
});

test('6-station Ficha A11 missions cover Jorge phishing/clinical, dc-fisios 3-2-1/continuity, and 6 myths', () => {
  assert.equal(NPC_PLACEMENTS.length, 6);
  assert.equal(CARLOS_PHISHING_EMAILS.length, 3);
  assert.equal(CARLOS_PHISHING_EMAILS.filter((m) => m.isPhishing).length, 2);
  assert.equal(CARLOS_CLINICAL_QUESTIONS.length, 3);

  assert.equal(SOFIA_BACKUP_SCENARIOS.length, 4);
  assert.equal(SOFIA_BACKUP_SCENARIOS.filter((s) => s.complies).length, 1);
  assert.equal(SOFIA_CONTINUITY_QUESTIONS.length, 4);

  assert.equal(CLIENT_MYTHS.length, 6);
  const mythNpcs = new Set(CLIENT_MYTHS.map((m) => m.npcId));
  assert.ok(mythNpcs.has('lucia'));
  assert.ok(mythNpcs.has('jorge'));
  assert.ok(mythNpcs.has('elena'));
  assert.ok(mythNpcs.has('srv_fisios'));
  assert.ok(mythNpcs.has('dc_fisios'));
  assert.ok(mythNpcs.has('marta'));
});

test('Router R9 lab enforces strong password, isolates guest VLAN from servers, and validates ping', () => {
  const initial = createInitialRouterState();
  assert.equal(isRouterHardeningComplete(initial), false);

  assert.equal(validateNewRouterPassword('admin').valid, false);
  assert.equal(validateNewRouterPassword('1234').valid, false);
  assert.equal(validateNewRouterPassword('fisios-madrid-nube26').valid, true);

  // Before isolation, guest ping reaches srv-fisios (insecure)
  const beforePing = runGuestPingSimulation(initial, '192.168.1.10');
  assert.equal(beforePing.isolatedPass, false);
  assert.ok(beforePing.output.includes('ALERTA R9'));

  const hardened = {
    ...initial,
    adminLoggedIn: true,
    passwordChanged: true,
    guestWifiEnabled: true,
    guestVlanIsolated: true,
    waitingRoomRj45Disabled: true,
  };
  const afterPing = runGuestPingSimulation(hardened, '192.168.1.10');
  assert.equal(afterPing.isolatedPass, true);
  assert.ok(afterPing.output.includes('100% packet loss'));

  const internetPing = runGuestPingSimulation(hardened, '8.8.8.8');
  assert.equal(internetPing.isolatedPass, true);
  assert.ok(internetPing.output.includes('0% packet loss'));

  assert.equal(
    isRouterHardeningComplete({ ...hardened, pingTestedAfterIsolation: true }),
    true,
  );
});

test('srv-fisios live hardening binds MariaDB to 127.0.0.1, enables UFW, and upgrades packages', () => {
  let state = createInitialElenaServerState();

  const bindRes = executeTerminalInput('sudo bind-mariadb-local', 'srv_fisios', state);
  assert.ok(bindRes.completedTaskIds.includes('elena-bind-mariadb'));
  assert.equal(bindRes.nextElenaState?.mariadbLocalOnly, true);
  state = bindRes.nextElenaState!;

  const ssAfterBind = executeTerminalInput('sudo ss -tulpn', 'srv_fisios', state);
  assert.ok(ssAfterBind.output.includes('127.0.0.1:3306'));
  assert.equal(ssAfterBind.output.includes('0.0.0.0:3306'), false);

  const nmapAfterBind = executeTerminalInput('nmap 192.168.1.10', 'srv_fisios', state);
  assert.equal(nmapAfterBind.output.includes('3306/tcp'), false);

  const ufwChain = executeTerminalInput(
    'sudo ufw default deny incoming && sudo ufw allow 22/tcp && sudo ufw enable',
    'srv_fisios',
    state,
  );
  assert.ok(ufwChain.completedTaskIds.includes('elena-ufw-enable'));
  assert.equal(ufwChain.nextElenaState?.ufwEnabled, true);
  state = ufwChain.nextElenaState!;

  const aptChain = executeTerminalInput(
    'sudo apt update && sudo apt upgrade',
    'srv_fisios',
    state,
  );
  assert.ok(aptChain.completedTaskIds.includes('elena-apt-upgrade'));
  assert.equal(aptChain.nextElenaState?.packagesUpdated, true);
});

test('R4 Restore Drill, 3D Warehouse physical relocation + dynamic colliders work end to end', () => {
  const answers: Record<string, string> = {};
  for (const step of RESTORE_DRILL_STEPS) {
    answers[step.id] = step.correctOptionId;
  }
  const drill = evaluateRestoreDrill(answers);
  assert.equal(drill.passed, true);
  assert.equal(drill.totalMinutes, 75); // 1 h 15 min <= 120 min RTO

  const phys = createInitialWarehousePhysical();
  assert.equal(isWarehousePhysicalComplete(phys), false);
  assert.equal(
    isWarehousePhysicalComplete({
      relocatedRack: true,
      saiConnected: true,
      fireProtection: true,
      usbVaultLocked: true,
    }),
    true,
  );

  // Collider follows relocated rack position
  const origColliders = getWorldColliders(false);
  const relocColliders = getWorldColliders(true);
  const origRack = origColliders.find((c) => c.id === 'cont-sai-bank')!;
  const relocRack = relocColliders.find((c) => c.id === 'cont-sai-bank')!;
  assert.ok(origRack.minX < ORIGINAL_SAI_POSITION.x && origRack.maxX > ORIGINAL_SAI_POSITION.x);
  assert.ok(relocRack.minX < RELOCATED_SAI_POSITION.x && relocRack.maxX > RELOCATED_SAI_POSITION.x);
});

test('RAT RGPD, Elena R10 forensics, Third-Party audit, Staff awareness, Month-6 PDCA, and Printable HTML report', () => {
  const ratSel: Record<string, { category: string; basis: string }> = {};
  for (const item of RAT_ACTIVITIES) {
    ratSel[item.id] = { category: item.correctCategory, basis: item.correctLegalBasis };
  }
  assert.equal(evaluateRatAudit(ratSel).passed, true);

  const r10Verdicts: Record<string, 'despiste' | 'ataque' | 'legitimo'> = {};
  for (const c of ELENA_FORENSIC_CASES) {
    r10Verdicts[c.id] = c.correctVerdict;
  }
  assert.equal(evaluateElenaR10Forensics(false, r10Verdicts).passed, false);
  assert.equal(evaluateElenaR10Forensics(true, r10Verdicts).passed, true);

  const tpAns: Record<string, string> = {};
  for (const c of THIRD_PARTY_CASES) tpAns[c.id] = c.correctOptionId;
  assert.equal(evaluateThirdPartyAudit(tpAns).passed, true);

  const staffAns: Record<string, string> = {};
  for (const c of STAFF_AWARENESS_CASES) staffAns[c.id] = c.correctOptionId;
  assert.equal(evaluateStaffAwareness(staffAns).passed, true);

  const pdcaAns: Record<string, string> = {};
  for (const c of MONTH6_PDCA_EVENTS) pdcaAns[c.id] = c.correctOptionId;
  assert.equal(evaluateMonth6Pdca(pdcaAns).passed, true);

  const p = createInitialProgress();
  p.consultantExtras.ratCompleted = true;
  p.consultantExtras.month6ReviewSolved = true;
  const html = buildPrintableExecutiveHtmlReport(p, calculateSecurityScore(p));
  assert.ok(html.includes('<!DOCTYPE html>'));
  assert.ok(html.includes('Clínica Fisios'));
  assert.ok(html.includes('Registro de Actividades de Tratamiento'));
  assert.ok(html.includes('window.print()'));
});

