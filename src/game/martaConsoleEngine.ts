import { octalToSymbolic } from './permissionsLogic';

export interface MartaSystemState {
  recepcionOctal: string;
  recepcionOwner: string;
  recepcionGroup: string;
  historiaOctal: string;
  historiaAclUsers: Record<string, string>; // e.g. { jorge: 'r--' }
  lauraLocked: boolean;
  pabloGroups: string[]; // additional groups for Pablo (recepción tarde)
  pabloLostGroupsWarning: boolean;
}

export interface MartaConsoleResult {
  output: string;
  isError?: boolean;
  isWarning?: boolean;
  clear?: boolean;
  nextState: MartaSystemState;
  completedTaskIds: string[];
}

export function createInitialMartaState(): MartaSystemState {
  return {
    recepcionOctal: '777',
    recepcionOwner: 'root',
    recepcionGroup: 'users',
    historiaOctal: '640',
    historiaAclUsers: {},
    lauraLocked: false,
    pabloGroups: ['recepcion', 'adm'],
    pabloLostGroupsWarning: false,
  };
}

export function formatRecepcionLs(state: MartaSystemState): string {
  const sym = octalToSymbolic(state.recepcionOctal) || 'rwxrwxrwx';
  return `d${sym} 2 ${state.recepcionOwner} ${state.recepcionGroup} 4096 dic 10 09:10 /srv/recepcion`;
}

export function formatHistoriaLs(state: MartaSystemState): string {
  const sym = octalToSymbolic(state.historiaOctal) || 'rw-r-----';
  const plus = Object.keys(state.historiaAclUsers).length > 0 ? '+' : '';
  return `-${sym}${plus} 1 marta fisios 240 dic 10 09:00 historia.txt`;
}

export function getMartaConsoleAutocomplete(input: string): string[] {
  const parts = input.split(' ');
  const last = parts[parts.length - 1] ?? '';
  const cmds = [
    'sudo',
    'chmod',
    'chown',
    'usermod',
    'passwd',
    'setfacl',
    'getfacl',
    'ls',
    'id',
    'help',
    'clear',
  ];
  const args = [
    'chmod',
    'chown',
    'usermod',
    'passwd',
    '770',
    '750',
    '640',
    '/srv/recepcion',
    'root:recepcion',
    '-aG',
    '-L',
    '-S',
    '-m',
    'u:jorge:r',
    'historia.txt',
    'fisios',
    'pablo',
    'lucia',
    'laura',
    '-ld',
    '-l',
  ];
  const pool = parts.length <= 1 ? cmds : args;
  return pool.filter((item) => item.toLowerCase().startsWith(last.toLowerCase()));
}

export function executeMartaConsoleCommand(
  rawInput: string,
  state: MartaSystemState,
): MartaConsoleResult {
  const cmd = rawInput.trim();
  if (!cmd) return { output: '', nextState: state, completedTaskIds: [] };

  const tokens = cmd.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  const isSudo = tokens[0] === 'sudo';
  const prog = isSudo ? tokens[1] : tokens[0];
  const args = (isSudo ? tokens.slice(2) : tokens.slice(1)).map((a) =>
    a.replace(/^["']|["']$/g, ''),
  );

  if (!prog) {
    return { output: 'usage: sudo <orden>', isError: true, nextState: state, completedTaskIds: [] };
  }

  if (prog === 'clear') {
    return { output: '', clear: true, nextState: state, completedTaskIds: [] };
  }

  if (prog === 'help') {
    return {
      output: [
        'Órdenes de remediación N2 disponibles en srv-fisios (R1, R3, R5):',
        '  ls -ld /srv/recepcion                     Ver permisos y grupo de la carpeta compartida',
        '  sudo chmod 770 /srv/recepcion             Quitar el 777 y aplicar mínimo privilegio (770 · R1)',
        '  sudo chown root:recepcion /srv/recepcion  Asignar dueño root y grupo recepcion',
        '  sudo usermod -L laura                     Bloquear cuenta de exfisioterapeuta sin borrar datos (R5)',
        '  sudo passwd -S laura                      Comprobar estado de bloqueo (L / P)',
        '  sudo usermod -aG fisios pablo             Añadir a pablo a un grupo SIN perder los previos',
        '  setfacl -m u:jorge:r historia.txt         Dar lectura ACL puntual al fisio jorge',
        '  getfacl historia.txt                      Consultar la ACL completa de historia.txt',
        '  ls -l historia.txt                        Ver el indicador + de ACL en permisos',
      ].join('\n'),
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'ls') {
    if (args.includes('/srv/recepcion') || args.includes('/srv/todo')) {
      return { output: formatRecepcionLs(state), nextState: state, completedTaskIds: [] };
    }
    if (args.includes('historia.txt')) {
      return { output: formatHistoriaLs(state), nextState: state, completedTaskIds: [] };
    }
    return {
      output: [formatRecepcionLs(state), formatHistoriaLs(state)].join('\n'),
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'chmod') {
    const mode = args[0];
    const target = args[1];
    if (!mode || !target) {
      return {
        output: 'Uso: sudo chmod 770 /srv/recepcion',
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    if (!/^[0-7]{3}$/.test(mode)) {
      return {
        output: `chmod: modo inválido '${mode}' (usa 3 cifras octales, ej. 770)`,
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    if (target === '/srv/recepcion' || target === '/srv/todo') {
      if (!isSudo) {
        return {
          output: `chmod: cambiando los permisos de "${target}": Operación no permitida (usa sudo)`,
          isError: true,
          nextState: state,
          completedTaskIds: [],
        };
      }
      const nextState: MartaSystemState = { ...state, recepcionOctal: mode };
      const done = mode === '770' ? ['n2-chmod-770'] : [];
      return {
        output:
          mode === '770'
            ? `${formatRecepcionLs(nextState)}\n[OK] Carpeta compartida asegurada en 770 (otros = ---, R1 mitigado).`
            : `${formatRecepcionLs(nextState)}\n(Permisos cambiados a ${mode}; para carpeta de trabajo de grupo el estándar MF0486 es 770).`,
        nextState,
        completedTaskIds: done,
      };
    }
    if (target === 'historia.txt') {
      const nextState: MartaSystemState = { ...state, historiaOctal: mode };
      return {
        output: formatHistoriaLs(nextState),
        nextState,
        completedTaskIds: [],
      };
    }
    return {
      output: `chmod: no se puede acceder a '${target}': No existe el fichero o directorio`,
      isError: true,
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'chown') {
    const ownerGroup = args[0];
    const target = args[1];
    if (!ownerGroup || !target) {
      return {
        output: 'Uso: sudo chown root:recepcion /srv/recepcion',
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    if (!isSudo) {
      return {
        output: 'chown: cambiar el dueño requiere privilegios de root (antepón sudo).',
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    if (target !== '/srv/recepcion' && target !== '/srv/todo') {
      return {
        output: `chown: no se puede acceder a '${target}': No existe el fichero o directorio`,
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    const [newOwner, newGroup] = ownerGroup.split(':');
    const nextState: MartaSystemState = {
      ...state,
      recepcionOwner: newOwner || state.recepcionOwner,
      recepcionGroup: newGroup || state.recepcionGroup,
    };
    return {
      output: formatRecepcionLs(nextState),
      nextState,
      completedTaskIds:
        nextState.recepcionOwner === 'root' && nextState.recepcionGroup === 'recepcion'
          ? ['n2-chown']
          : [],
    };
  }

  if (prog === 'usermod') {
    if (!isSudo) {
      return {
        output: 'usermod: Permiso denegado (necesitas sudo).',
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    // Lock account: sudo usermod -L laura (R5: fisio que se fue)
    if (args.includes('-L') && args.includes('laura')) {
      const nextState: MartaSystemState = { ...state, lauraLocked: true };
      return {
        output:
          '[OK] Contraseña de laura (ex-fisio, R5) bloqueada (estado L). Sus ficheros se conservan intactos hasta decidir su baja.',
        nextState,
        completedTaskIds: ['n2-lock-laura'],
      };
    }
    // Safe append group: sudo usermod -aG fisios pablo (also accept lucia/ana for convenience)
    const hasA = args.includes('-aG') || args.includes('-Ga') || (args.includes('-a') && args.includes('-G'));
    const hasGOnly = !hasA && args.includes('-G');
    const targetUser = args[args.length - 1];
    const isManagedUser = targetUser === 'pablo' || targetUser === 'lucia' || targetUser === 'ana';

    if (hasA && isManagedUser) {
      const gIdx = args.findIndex((a) => a === '-aG' || a === '-Ga' || a === '-G');
      const groupList = (args[gIdx + 1] || '').split(',').filter(Boolean);
      const merged = Array.from(new Set([...state.pabloGroups, ...groupList]));
      const nextState: MartaSystemState = {
        ...state,
        pabloGroups: merged,
        pabloLostGroupsWarning: false,
      };
      return {
        output: `[OK] Grupos de ${targetUser} actualizados (efectivo en el próximo inicio de sesión): ${merged.join(', ')}`,
        nextState,
        completedTaskIds: merged.includes('fisios') ? ['n2-usermod-ag'] : [],
      };
    }

    if (hasGOnly && isManagedUser) {
      const gIdx = args.indexOf('-G');
      const groupList = (args[gIdx + 1] || '').split(',').filter(Boolean);
      const nextState: MartaSystemState = {
        ...state,
        pabloGroups: groupList,
        pabloLostGroupsWarning: true,
      };
      return {
        output: [
          `[¡ALERTA MF0486!] Has ejecutado usermod -G SIN la opción -a.`,
          `usermod ha sobrescrito todos los grupos adicionales de ${targetUser} (ha perdido: ${state.pabloGroups.filter((g) => !groupList.includes(g)).join(', ') || 'sus grupos previos'}) sin pedir confirmación.`,
          `Usa siempre: sudo usermod -aG fisios,recepcion,adm ${targetUser}`,
        ].join('\n'),
        isWarning: true,
        nextState,
        completedTaskIds: [],
      };
    }

    return {
      output: 'Prueba: sudo usermod -L laura  o  sudo usermod -aG fisios pablo',
      isError: true,
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'passwd') {
    if (args.includes('-S') && args.includes('laura')) {
      const status = state.lauraLocked ? 'L (bloqueada · R5 mitigado)' : 'P (activa - ¡RIESGO R5!)';
      return {
        output: `laura ${state.lauraLocked ? 'L' : 'P'} 2026-09-12 0 99999 7 -1  -> ${status}`,
        nextState: state,
        completedTaskIds: [],
      };
    }
    return {
      output: 'Uso: sudo passwd -S laura',
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'id') {
    const user = args[0] || 'pablo';
    if (user === 'pablo' || user === 'ana') {
      const groupsStr = ['1003(pablo)', ...state.pabloGroups.map((g) => g)].join(',');
      return {
        output: `uid=1003(pablo) gid=1003(pablo) groups=${groupsStr}`,
        nextState: state,
        completedTaskIds: [],
      };
    }
    return {
      output: `uid=1002(${user}) gid=1002(${user}) groups=1002(${user})`,
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'setfacl') {
    const mIdx = args.indexOf('-m');
    const rule = mIdx >= 0 ? args[mIdx + 1] : '';
    const file = args[args.length - 1];
    if (rule && file === 'historia.txt' && /^u:[a-z]+:[rwx-]+$/i.test(rule)) {
      const [, user, perms] = rule.split(':');
      const normalized = `${perms.includes('r') ? 'r' : '-'}${perms.includes('w') ? 'w' : '-'}${perms.includes('x') ? 'x' : '-'}`;
      const nextState: MartaSystemState = {
        ...state,
        historiaAclUsers: { ...state.historiaAclUsers, [user]: normalized },
      };
      return {
        output: `[OK] ACL añadida para ${user} (${normalized}). Ahora ls -l muestra un '+':\n${formatHistoriaLs(nextState)}`,
        nextState,
        completedTaskIds: (user === 'jorge' || user === 'carlos') && perms.includes('r') ? ['n2-setfacl'] : [],
      };
    }
    return {
      output: 'Uso: setfacl -m u:jorge:r historia.txt',
      isError: true,
      nextState: state,
      completedTaskIds: [],
    };
  }

  if (prog === 'getfacl') {
    const file = args[0] || 'historia.txt';
    if (file !== 'historia.txt') {
      return {
        output: `getfacl: ${file}: No existe el fichero o directorio`,
        isError: true,
        nextState: state,
        completedTaskIds: [],
      };
    }
    const sym = octalToSymbolic(state.historiaOctal) || 'rw-r-----';
    const aclLines = Object.entries(state.historiaAclUsers).map(
      ([u, p]) => `user:${u}:${p}`,
    );
    return {
      output: [
        '# file: historia.txt',
        '# owner: marta',
        '# group: fisios',
        `user::${sym.slice(0, 3)}`,
        ...aclLines,
        `group::${sym.slice(3, 6)}`,
        ...(aclLines.length > 0 ? ['mask::r--'] : []),
        `other::${sym.slice(6, 9)}`,
      ].join('\n'),
      nextState: state,
      completedTaskIds: [],
    };
  }

  return {
    output: `bash: ${prog}: command not found (escribe 'help' para ver las órdenes N2)`,
    isError: true,
    nextState: state,
    completedTaskIds: [],
  };
}
