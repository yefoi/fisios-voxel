export type TerminalProfile = 'elena' | 'srv_fisios';
export type PromptStyle = 'debian' | 'kali';

export interface ElenaServerState {
  telnetActive: boolean;
  telnetEnabled: boolean;
  vsftpdActive: boolean;
  vsftpdEnabled: boolean;
  smbdActive: boolean;
  smbdEnabled: boolean;
  mariadbLocalOnly: boolean;
  ufwDefaultDeny: boolean;
  ufwAllowSsh: boolean;
  ufwEnabled: boolean;
  packagesUpdated: boolean;
}

export function createInitialElenaServerState(): ElenaServerState {
  return {
    telnetActive: true,
    telnetEnabled: true,
    vsftpdActive: true,
    vsftpdEnabled: true,
    smbdActive: true,
    smbdEnabled: true,
    mariadbLocalOnly: false,
    ufwDefaultDeny: false,
    ufwAllowSsh: false,
    ufwEnabled: false,
    packagesUpdated: false,
  };
}

export interface TerminalCommandResult {
  output: string;
  isError?: boolean;
  clear?: boolean;
  completedTaskIds: string[];
  nextElenaState?: ElenaServerState;
}

export const OFFICIAL_ISO_SHA256 =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

const LAB_FILES: Record<string, string> = {
  'notas.txt': [
    '1. Revisar copia del viernes en almacén (R4) y USB sin cifrar (R8)',
    '2. Comprobar huella SHA-256 de la imagen Debian 12 para srv-fisios',
    '3. Quitar Hyper-V si aparece la tortuga verde en VirtualBox',
    '4. Configurar Red NAT para ensayar antes de tocar srv-fisios',
    '5. Configurar VPN cifrada para que Elena teletrabaje los viernes',
    '6. Crear cuentas nominales para Lucía (mañana) y Pablo (tarde)',
    '7. Desactivar Telnet (23), FTP (21) y limitar MariaDB (3306) en srv-fisios',
  ].join('\n'),
  'debian-12-fisios.iso.sha256': `${OFFICIAL_ISO_SHA256}  debian-12-fisios.iso`,
  '.bash_history': 'whoami\npwd\nls -la\n',
};

const SRV_JOURNAL_20 = [
  'Dec 10 08:12:01 srv-fisios systemd[1]: Started ssh.service - OpenBSD Secure Shell server.',
  'Dec 10 08:12:02 srv-fisios systemd[1]: Started telnetd.service - Insecure Telnet Daemon (puerto 23 en claro!).',
  'Dec 10 08:12:03 srv-fisios systemd[1]: Started vsftpd.service - FTP Daemon sin cifrar (puerto 21!).',
  'Dec 10 08:12:04 srv-fisios systemd[1]: Started mariadb.service - MariaDB 10.11 database server (agenda/historias).',
  'Dec 10 08:12:06 srv-fisios systemd[1]: Started smbd.service - Samba SMB Daemon.',
  'Dec 10 08:40:15 srv-fisios sshd-session[1422]: Accepted password for elena from 192.168.1.22 port 51402 ssh2',
  'Dec 10 09:05:11 srv-fisios sudo[1601]: tecnico : TTY=pts/0 ; PWD=/home/tecnico ; USER=root ; COMMAND=/usr/bin/systemctl status ssh',
  'Dec 10 09:18:40 srv-fisios sshd-session[1801]: Failed password for invalid user admin from 203.0.113.45 port 49112 ssh2',
  'Dec 10 09:18:42 srv-fisios sshd-session[1803]: Failed password for invalid user root from 203.0.113.45 port 49118 ssh2',
  'Dec 10 09:18:44 srv-fisios sshd-session[1805]: Failed password for invalid user admin from 203.0.113.45 port 49121 ssh2',
  'Dec 10 09:22:09 srv-fisios su[1910]: pam_unix(su:auth): authentication failure; logname=lucia uid=1002 ruser=lucia user=root',
  'Dec 10 09:30:00 srv-fisios CRON[2014]: pam_unix(cron:session): session opened for user root(uid=0)',
  'Dec 10 09:44:12 srv-fisios sshd-session[2108]: Accepted password for tecnico from 192.168.1.30 port 53010 ssh2',
  'Dec 10 09:45:02 srv-fisios sudo[2140]: tecnico : TTY=pts/1 ; PWD=/home/tecnico ; USER=root ; COMMAND=/usr/bin/ss -tulpn',
];

const SRV_JOURNAL_SSH = SRV_JOURNAL_20.filter((line) => line.includes('ssh'));

export function buildElenaSsOutput(isSudo: boolean, serverState: ElenaServerState): string {
  const rows = [
    'Netid  State   Recv-Q Send-Q  Local Address:Port   Peer Address:Port  Process',
    ...(serverState.vsftpdActive
      ? [
          isSudo
            ? 'tcp    LISTEN  0      32      0.0.0.0:21           0.0.0.0:*          users:(("vsftpd",pid=588,fd=3))'
            : 'tcp    LISTEN  0      32      0.0.0.0:21           0.0.0.0:*',
        ]
      : []),
    isSudo
      ? 'tcp    LISTEN  0      128     0.0.0.0:22           0.0.0.0:*          users:(("sshd",pid=612,fd=3))'
      : 'tcp    LISTEN  0      128     0.0.0.0:22           0.0.0.0:*',
    ...(serverState.telnetActive
      ? [
          isSudo
            ? 'tcp    LISTEN  0      16      0.0.0.0:23           0.0.0.0:*          users:(("in.telnetd",pid=595,fd=4))'
            : 'tcp    LISTEN  0      16      0.0.0.0:23           0.0.0.0:*',
        ]
      : []),
    isSudo
      ? `tcp    LISTEN  0      80      ${serverState.mariadbLocalOnly ? '127.0.0.1:3306     ' : '0.0.0.0:3306       '}  0.0.0.0:*          users:(("mariadbd",pid=845,fd=21))`
      : `tcp    LISTEN  0      80      ${serverState.mariadbLocalOnly ? '127.0.0.1:3306     ' : '0.0.0.0:3306       '}  0.0.0.0:*`,
    ...(serverState.smbdActive
      ? [
          isSudo
            ? 'tcp    LISTEN  0      50      0.0.0.0:445          0.0.0.0:*          users:(("smbd",pid=902,fd=35))'
            : 'tcp    LISTEN  0      50      0.0.0.0:445          0.0.0.0:*',
        ]
      : []),
    isSudo
      ? 'tcp    LISTEN  0      5       127.0.0.1:631        0.0.0.0:*          users:(("cupsd",pid=701,fd=7))'
      : 'tcp    LISTEN  0      5       127.0.0.1:631        0.0.0.0:*',
    isSudo
      ? 'udp    UNCONN  0      0       127.0.0.1:53         0.0.0.0:*          users:(("dnsmasq",pid=511,fd=4))'
      : 'udp    UNCONN  0      0       127.0.0.1:53         0.0.0.0:*',
  ];
  if (!isSudo) {
    rows.push('(Nota: sin sudo no puedes ver la columna Process/PID de servicios de otros usuarios)');
  }
  return rows.join('\n');
}

export const ELENA_SS_OUTPUT_SUDO = buildElenaSsOutput(true, createInitialElenaServerState());

const SRV_LSBLK_OUTPUT = [
  'NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS',
  'sda      8:0    0   40G  0 disk ',
  '├─sda1   8:1    0   38G  0 part /',
  '├─sda2   8:2    0    1K  0 part ',
  '└─sda5   8:5    0    2G  0 part [SWAP]',
  'sdb      8:16   1   32G  0 disk ',
  '└─sdb1   8:17   1   32G  0 part /media/usb-copia-viernes',
].join('\n');

const SRV_DF_ROOT_OUTPUT = [
  'Filesystem     Type  Size  Used Avail Use% Mounted on',
  '/dev/sda1      ext4   38G  9.4G   27G  26% /',
].join('\n');

const SRV_DF_ALL_OUTPUT = [
  'Filesystem     Type   Size  Used Avail Use% Mounted on',
  '/dev/sda1      ext4    38G  9.4G   27G  26% /',
  '/dev/sdb1      fat32   32G  1.2G   31G   4% /media/usb-copia-viernes',
].join('\n');

export function formatTerminalPrompt(
  profile: TerminalProfile,
  style: PromptStyle = 'debian',
): string {
  const isLab = profile === 'elena';
  const user = 'tecnico';
  const host = isLab ? 'portatil-auditor' : 'srv-fisios';
  if (style === 'kali') {
    return `┌──(${user}㉿${host})-[~]\n└─$ `;
  }
  return `${user}@${host}:~$ `;
}

export function getAutocompleteSuggestions(
  input: string,
  profile: TerminalProfile,
): string[] {
  const parts = input.split(' ');
  const last = parts[parts.length - 1] ?? '';

  const labCommands = [
    'sha256sum',
    'Get-FileHash',
    'head',
    'ls',
    'cat',
    'pwd',
    'whoami',
    'hostname',
    'man',
    'help',
    'clear',
  ];
  const labArgs = [
    'debian-12-fisios.iso',
    'debian-12-fisios.iso.sha256',
    'notas.txt',
    '-n',
    '-la',
    '-c',
  ];

  const srvCommands = [
    'sudo',
    'ss',
    'journalctl',
    'lsblk',
    'df',
    'systemctl',
    'ufw',
    'apt',
    'bind-mariadb-local',
    'nmap',
    'grep',
    'cat',
    'id',
    'passwd',
    'help',
    'clear',
  ];
  const srvArgs = [
    'ss',
    '-tulpn',
    '-tulnp',
    'journalctl',
    '-n',
    '20',
    '-u',
    'ssh',
    '-hT',
    '/',
    'systemctl',
    'status',
    'stop',
    'disable',
    'restart',
    '--now',
    'is-enabled',
    'telnetd',
    'vsftpd',
    'smbd',
    'mariadb',
    'cups',
    'ufw',
    'default',
    'deny',
    'incoming',
    'allow',
    '22/tcp',
    'enable',
    'apt',
    'update',
    'upgrade',
    'bind-mariadb-local',
    '127.0.0.1',
    '192.168.1.10',
    '/var/log/auth.log',
    'root',
  ];

  const isLab = profile === 'elena';
  const pool =
    parts.length <= 1
      ? isLab
        ? labCommands
        : srvCommands
      : isLab
        ? labArgs
        : srvArgs;

  return pool.filter((item) => item.toLowerCase().startsWith(last.toLowerCase()));
}

export function executeTerminalInput(
  rawInput: string,
  profile: TerminalProfile,
  elenaState: ElenaServerState = createInitialElenaServerState(),
): TerminalCommandResult {
  const cmd = rawInput.trim();
  if (!cmd) return { output: '', completedTaskIds: [], nextElenaState: elenaState };

  // Support chained "sudo apt update && sudo apt upgrade"
  if (cmd.includes('&&')) {
    const parts = cmd.split('&&').map((s) => s.trim()).filter(Boolean);
    let curState = elenaState;
    const outputs: string[] = [];
    const tasks: string[] = [];
    for (const part of parts) {
      const res = executeTerminalInput(part, profile, curState);
      if (res.output) outputs.push(res.output);
      tasks.push(...res.completedTaskIds);
      if (res.nextElenaState) curState = res.nextElenaState;
      if (res.isError) {
        return {
          output: outputs.join('\n'),
          isError: true,
          completedTaskIds: Array.from(new Set(tasks)),
          nextElenaState: curState,
        };
      }
    }
    return {
      output: outputs.join('\n'),
      completedTaskIds: Array.from(new Set(tasks)),
      nextElenaState: curState,
    };
  }

  // Handle simple pipe "| grep ..." or "| head ..." or "| wc -l"
  if (cmd.includes('|')) {
    const [left, right] = cmd.split('|').map((s) => s.trim());
    const leftRes = executeTerminalInput(left, profile, elenaState);
    if (leftRes.isError) return leftRes;
    const lines = leftRes.output.split('\n');
    if (right.startsWith('grep')) {
      const ignoreCase = right.includes('-i');
      const pattern = right
        .replace(/^grep\s+/, '')
        .replace(/-i\s*/g, '')
        .replace(/^["']|["']$/g, '')
        .trim();
      const filtered = lines.filter((l) =>
        ignoreCase ? l.toLowerCase().includes(pattern.toLowerCase()) : l.includes(pattern),
      );
      return {
        output: filtered.join('\n') || '(sin coincidencias)',
        completedTaskIds: leftRes.completedTaskIds,
        nextElenaState: leftRes.nextElenaState,
      };
    }
    if (right.startsWith('wc -l')) {
      return {
        output: String(lines.filter(Boolean).length),
        completedTaskIds: leftRes.completedTaskIds,
        nextElenaState: leftRes.nextElenaState,
      };
    }
    if (right.startsWith('head')) {
      const m = right.match(/-n\s+(\d+)|-(\d+)/);
      const count = m ? Number(m[1] || m[2]) : 10;
      return {
        output: lines.slice(0, count).join('\n'),
        completedTaskIds: leftRes.completedTaskIds,
        nextElenaState: leftRes.nextElenaState,
      };
    }
    return leftRes;
  }

  const tokens = cmd.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) || [];
  if (!tokens.length) return { output: '', completedTaskIds: [], nextElenaState: elenaState };

  const isSudo = tokens[0] === 'sudo';
  const prog = isSudo ? tokens[1] : tokens[0];
  const args = (isSudo ? tokens.slice(2) : tokens.slice(1)).map((a) =>
    a.replace(/^["']|["']$/g, ''),
  );

  if (!prog) {
    return {
      output: 'usage: sudo <orden>',
      isError: true,
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'clear') {
    return { output: '', clear: true, completedTaskIds: [], nextElenaState: elenaState };
  }

  const isLab = profile === 'elena';

  if (prog === 'whoami') {
    return {
      output: isSudo ? 'root' : 'tecnico',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'hostname') {
    return {
      output: isLab ? 'portatil-auditor' : 'srv-fisios',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'pwd') {
    return {
      output: '/home/tecnico',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (isLab) {
    return executeLabCommand(prog, args);
  }
  return executeSrvFisiosCommand(prog, args, isSudo, elenaState);
}

function executeLabCommand(prog: string, args: string[]): TerminalCommandResult {
  const lowerProg = prog.toLowerCase();

  if (prog === 'help') {
    return {
      output: [
        'Comandos disponibles en tu portátil de técnico autónomo (portatil-auditor):',
        '  sha256sum debian-12-fisios.iso     Calcular huella SHA-256 (Linux)',
        '  Get-FileHash debian-12-fisios.iso  Calcular huella SHA-256 (PowerShell)',
        '  head -n 5 notas.txt                Ver las 5 primeras líneas de notas.txt',
        '  ls [-la], cat <fichero>, pwd, whoami, hostname, clear',
      ].join('\n'),
      completedTaskIds: [],
    };
  }

  if (prog === 'ls') {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const showAll = flags.includes('a');
    const showLong = flags.includes('l');
    const entries = [
      ...(showAll ? ['.bash_history'] : []),
      'debian-12-fisios.iso',
      'debian-12-fisios.iso.sha256',
      'notas.txt',
    ];
    if (!showLong) {
      return { output: entries.join('   '), completedTaskIds: [] };
    }
    return {
      output: [
        ...(showAll ? ['-rw------- 1 tecnico tecnico       24 dic 10 08:30 .bash_history'] : []),
        '-rw-r--r-- 1 tecnico tecnico 658505728 dic 10 08:15 debian-12-fisios.iso',
        '-rw-r--r-- 1 tecnico tecnico        88 dic 10 08:15 debian-12-fisios.iso.sha256',
        '-rw-r--r-- 1 tecnico tecnico       420 dic 10 08:20 notas.txt',
      ].join('\n'),
      completedTaskIds: [],
    };
  }

  if (prog === 'cat') {
    const file = args[0];
    if (!file) {
      return {
        output: 'cat: falta el nombre de fichero (prueba: cat notas.txt)',
        isError: true,
        completedTaskIds: [],
      };
    }
    if (LAB_FILES[file]) {
      return { output: LAB_FILES[file], completedTaskIds: [] };
    }
    return {
      output: `cat: ${file}: No existe el fichero o el directorio`,
      isError: true,
      completedTaskIds: [],
    };
  }

  if (prog === 'sha256sum') {
    if (args.includes('-c') && args.some((a) => a.includes('sha256'))) {
      return {
        output: 'debian-12-fisios.iso: OK',
        completedTaskIds: ['carlos-sha256'],
      };
    }
    const target = args.find((a) => !a.startsWith('-'));
    if (!target) {
      return {
        output: 'sha256sum: falta el fichero (prueba: sha256sum debian-12-fisios.iso)',
        isError: true,
        completedTaskIds: [],
      };
    }
    if (target === 'debian-12-fisios.iso') {
      return {
        output: `${OFFICIAL_ISO_SHA256}  debian-12-fisios.iso`,
        completedTaskIds: ['carlos-sha256'],
      };
    }
    if (target === 'notas.txt') {
      return {
        output: `8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4  notas.txt`,
        completedTaskIds: ['carlos-sha256'],
      };
    }
    return {
      output: `sha256sum: ${target}: No existe el fichero o el directorio`,
      isError: true,
      completedTaskIds: [],
    };
  }

  if (lowerProg === 'get-filehash') {
    const target = args[0];
    if (!target) {
      return {
        output: 'Get-FileHash: especifica un fichero (ej. Get-FileHash debian-12-fisios.iso)',
        isError: true,
        completedTaskIds: [],
      };
    }
    if (target === 'debian-12-fisios.iso' || target === 'notas.txt') {
      return {
        output: [
          'Algorithm       Hash                                                                   Path',
          '---------       ----                                                                   ----',
          `SHA256          ${OFFICIAL_ISO_SHA256.toUpperCase()}       C:\\Lab\\${target}`,
        ].join('\n'),
        completedTaskIds: ['carlos-sha256'],
      };
    }
    return {
      output: `Get-FileHash: No se encuentra la ruta '${target}'.`,
      isError: true,
      completedTaskIds: [],
    };
  }

  if (prog === 'head') {
    let linesCount = 10;
    let file = '';
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-n' && args[i + 1]) {
        linesCount = Number(args[i + 1]);
        i++;
      } else if (/^-\d+$/.test(args[i])) {
        linesCount = Number(args[i].slice(1));
      } else if (!args[i].startsWith('-')) {
        file = args[i];
      }
    }
    if (!file) {
      return {
        output: 'head: falta el fichero (prueba: head -n 5 notas.txt)',
        isError: true,
        completedTaskIds: [],
      };
    }
    const content = LAB_FILES[file];
    if (!content) {
      return {
        output: `head: no se puede abrir '${file}' para lectura: No existe el fichero`,
        isError: true,
        completedTaskIds: [],
      };
    }
    const sliced = content.split('\n').slice(0, Math.max(1, linesCount)).join('\n');
    const completed = file === 'notas.txt' && linesCount === 5 ? ['carlos-head'] : [];
    return { output: sliced, completedTaskIds: completed };
  }

  if (prog === 'man') {
    const topic = args[0] || 'head';
    return {
      output: `MANUAL (${topic}): Muestra las primeras líneas de un fichero. Ejemplo: head -n 5 notas.txt (en Linux real se sale con 'q').`,
      completedTaskIds: [],
    };
  }

  return {
    output: `bash: ${prog}: command not found (escribe 'help' para ver las órdenes disponibles)`,
    isError: true,
    completedTaskIds: [],
  };
}

function executeSrvFisiosCommand(
  prog: string,
  args: string[],
  isSudo: boolean,
  elenaState: ElenaServerState,
): TerminalCommandResult {
  if (prog === 'help') {
    return {
      output: [
        'Comandos de auditoría y bastionado en vivo en srv-fisios (Almacén):',
        '  sudo ss -tulpn                        Ver sockets TCP/UDP (Telnet 23, FTP 21, BD 3306 y SMB 445)',
        '  sudo systemctl disable --now telnetd  Parar y deshabilitar Telnet (puerto 23 en claro)',
        '  sudo systemctl disable --now vsftpd   Parar y deshabilitar FTP sin cifrar (puerto 21)',
        '  sudo systemctl disable --now smbd     Parar y deshabilitar SMB (puerto 445)',
        '  sudo bind-mariadb-local               Fijar MariaDB (3306) solo en 127.0.0.1 y reiniciar',
        '  sudo ufw default deny incoming        Política por defecto del cortafuegos',
        '  sudo ufw allow 22/tcp                 Permitir SSH en el cortafuegos antes de activarlo',
        '  sudo ufw enable                       Activar el cortafuegos UFW en srv-fisios',
        '  sudo apt update && sudo apt upgrade   Instalar actualizaciones de seguridad pendientes',
        '  nmap 127.0.0.1 / nmap 192.168.1.10    Comprobar puertos desde dentro y desde la red',
        '  journalctl -n 20 / journalctl -u ssh  Revisar diario del sistema y accesos SSH',
        '  lsblk / df -hT /                      Revisar particiones y sistema de ficheros ext4',
        '  clear                                 Limpiar pantalla',
      ].join('\n'),
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'ss') {
    const joinedFlags = args.filter((a) => a.startsWith('-')).join('');
    const hasT = joinedFlags.includes('t');
    const hasU = joinedFlags.includes('u');
    const hasL = joinedFlags.includes('l');
    const hasN = joinedFlags.includes('n');
    const hasP = joinedFlags.includes('p');
    const out = buildElenaSsOutput(isSudo, elenaState);
    if (isSudo && hasT && hasU && hasL && hasN && hasP) {
      return {
        output: out,
        completedTaskIds: ['elena-ss'],
        nextElenaState: elenaState,
      };
    }
    return {
      output: out,
      completedTaskIds: isSudo && hasL && hasP ? ['elena-ss'] : [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'nmap') {
    const target = args.find((a) => !a.startsWith('-')) || '127.0.0.1';
    if (target === '127.0.0.1' || target === 'localhost') {
      const lines = [
        'Starting Nmap 7.94 ( https://nmap.org ) — Escaneo autorizado sobre 127.0.0.1',
        'PORT     STATE SERVICE',
        ...(elenaState.vsftpdActive ? ['21/tcp   open  ftp'] : []),
        '22/tcp   open  ssh',
        ...(elenaState.telnetActive ? ['23/tcp   open  telnet'] : []),
        ...(elenaState.smbdActive ? ['445/tcp  open  microsoft-ds'] : []),
        '631/tcp  open  ipp',
        '3306/tcp open  mysql',
        'Nmap done: 1 IP address (1 host up) scanned in 0.14 seconds',
      ];
      return {
        output: lines.join('\n'),
        completedTaskIds: ['elena-nmap'],
        nextElenaState: elenaState,
      };
    }
    if (target === '192.168.1.10' || target === 'srv-fisios') {
      const lines = [
        `Starting Nmap 7.94 — Escaneo autorizado en red interna (${target})`,
        'PORT     STATE SERVICE',
        ...(elenaState.vsftpdActive && !elenaState.ufwEnabled ? ['21/tcp   open  ftp'] : []),
        '22/tcp   open  ssh',
        ...(elenaState.telnetActive && !elenaState.ufwEnabled ? ['23/tcp   open  telnet'] : []),
        ...(elenaState.smbdActive && !elenaState.ufwEnabled ? ['445/tcp  open  microsoft-ds'] : []),
        ...(!elenaState.mariadbLocalOnly && !elenaState.ufwEnabled ? ['3306/tcp open  mysql'] : []),
        elenaState.mariadbLocalOnly
          ? '(Nota: 3306 y 631 escuchan solo en 127.0.0.1 — invisibles desde otros equipos de la red!)'
          : '(Nota: 631 escucha solo en 127.0.0.1 y NO se ve desde otro equipo; 3306 sigue expuesto en 0.0.0.0!)',
        ...(elenaState.ufwEnabled
          ? ['(Cortafuegos UFW activo: solo entra 22/tcp; el resto de puertos entrantes están filtrados.)']
          : []),
      ];
      return {
        output: lines.join('\n'),
        completedTaskIds: ['elena-nmap'],
        nextElenaState: elenaState,
      };
    }
    return {
      output: `Regla de escaneos MF0486: solo se escanean equipos propios o con permiso (usa 127.0.0.1 o 192.168.1.10).`,
      isError: true,
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'journalctl') {
    const hasN20 =
      (args.includes('-n') && args[args.indexOf('-n') + 1] === '20') || args.includes('-n20');
    const hasUSsh =
      args.includes('-u') &&
      (args[args.indexOf('-u') + 1] === 'ssh' || args[args.indexOf('-u') + 1] === 'ssh.service');

    if (hasUSsh) {
      return {
        output: SRV_JOURNAL_SSH.join('\n'),
        completedTaskIds: ['elena-journal-ssh'],
        nextElenaState: elenaState,
      };
    }
    if (hasN20) {
      return {
        output: SRV_JOURNAL_20.join('\n'),
        completedTaskIds: ['elena-journal-20'],
        nextElenaState: elenaState,
      };
    }
    return {
      output: SRV_JOURNAL_20.join('\n'),
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'lsblk') {
    return {
      output: SRV_LSBLK_OUTPUT,
      completedTaskIds: ['elena-lsblk'],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'df') {
    const flags = args.filter((a) => a.startsWith('-')).join('');
    const hasH = flags.includes('h');
    const hasT = flags.includes('T');
    const hasRoot = args.includes('/');
    if (hasH && hasT && hasRoot) {
      return {
        output: SRV_DF_ROOT_OUTPUT,
        completedTaskIds: ['elena-df'],
        nextElenaState: elenaState,
      };
    }
    return {
      output: hasRoot ? SRV_DF_ROOT_OUTPUT : SRV_DF_ALL_OUTPUT,
      completedTaskIds: hasH && hasT ? ['elena-df'] : [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'systemctl') {
    const action = args[0];
    const hasNow = args.includes('--now');
    const svc = args.find((a, idx) => idx > 0 && !a.startsWith('-'))?.replace(/\.service$/, '');

    if ((action === 'stop' || action === 'disable') && (svc === 'telnetd' || svc === 'telnet')) {
      if (!isSudo) {
        return {
          output: 'Failed to modify telnetd.service: Acceso denegado (necesitas sudo).',
          isError: true,
          completedTaskIds: [],
          nextElenaState: elenaState,
        };
      }
      const next: ElenaServerState = {
        ...elenaState,
        telnetActive: action === 'stop' || hasNow ? false : elenaState.telnetActive,
        telnetEnabled: action === 'disable' ? false : elenaState.telnetEnabled,
      };
      const fullyClosed = !next.telnetActive && !next.telnetEnabled;
      return {
        output: fullyClosed
          ? '[OK] Telnet (puerto 23 en claro) parado y deshabilitado. Ya no acepta sesiones sin cifrar.'
          : '[OK] Cambio parcial en telnetd; ejecuta sudo systemctl disable --now telnetd para pararlo y deshabilitarlo al arranque.',
        completedTaskIds: fullyClosed ? ['elena-close-telnet'] : [],
        nextElenaState: next,
      };
    }

    if ((action === 'stop' || action === 'disable') && (svc === 'vsftpd' || svc === 'ftp')) {
      if (!isSudo) {
        return {
          output: 'Failed to modify vsftpd.service: Acceso denegado (necesitas sudo).',
          isError: true,
          completedTaskIds: [],
          nextElenaState: elenaState,
        };
      }
      const next: ElenaServerState = {
        ...elenaState,
        vsftpdActive: action === 'stop' || hasNow ? false : elenaState.vsftpdActive,
        vsftpdEnabled: action === 'disable' ? false : elenaState.vsftpdEnabled,
      };
      const fullyClosed = !next.vsftpdActive && !next.vsftpdEnabled;
      return {
        output: fullyClosed
          ? '[OK] FTP sin cifrar (vsftpd, puerto 21) parado y deshabilitado. Usa SFTP sobre SSH (puerto 22).'
          : '[OK] Cambio parcial en vsftpd; ejecuta sudo systemctl disable --now vsftpd.',
        completedTaskIds: fullyClosed ? ['elena-close-ftp'] : [],
        nextElenaState: next,
      };
    }

    if ((action === 'stop' || action === 'disable') && svc === 'smbd') {
      if (!isSudo) {
        return {
          output: 'Failed to modify smbd.service: Acceso denegado (necesitas sudo).',
          isError: true,
          completedTaskIds: [],
          nextElenaState: elenaState,
        };
      }
      const next: ElenaServerState = {
        ...elenaState,
        smbdActive: action === 'stop' || hasNow ? false : elenaState.smbdActive,
        smbdEnabled: action === 'disable' ? false : elenaState.smbdEnabled,
      };
      const fullyClosed = !next.smbdActive && !next.smbdEnabled;
      return {
        output: fullyClosed
          ? '[OK] Servicio smbd parado y deshabilitado. El puerto crítico 0.0.0.0:445 se ha cerrado.'
          : !next.smbdActive
            ? '[OK] smbd parado ahora (puerto 445 cerrado), pero sigue enabled al reiniciar. Ejecuta también: sudo systemctl disable smbd'
            : '[OK] smbd deshabilitado al arranque, pero sigue activo ahora. Ejecuta también: sudo systemctl stop smbd (o disable --now smbd).',
        completedTaskIds: fullyClosed ? ['elena-close-445'] : [],
        nextElenaState: next,
      };
    }

    if (action === 'is-enabled' && svc) {
      if (svc === 'smbd') return { output: elenaState.smbdEnabled ? 'enabled' : 'disabled', completedTaskIds: [], nextElenaState: elenaState };
      if (svc === 'telnetd' || svc === 'telnet') return { output: elenaState.telnetEnabled ? 'enabled' : 'disabled', completedTaskIds: [], nextElenaState: elenaState };
      if (svc === 'vsftpd' || svc === 'ftp') return { output: elenaState.vsftpdEnabled ? 'enabled' : 'disabled', completedTaskIds: [], nextElenaState: elenaState };
    }

    if (action === 'restart' && svc === 'mariadb') {
      if (!isSudo) {
        return {
          output: 'Failed to restart mariadb.service: Acceso denegado (necesitas sudo).',
          isError: true,
          completedTaskIds: [],
          nextElenaState: elenaState,
        };
      }
      const next = { ...elenaState, mariadbLocalOnly: true };
      return {
        output:
          '[OK] mariadb.service reiniciado con bind-address = 127.0.0.1. Vuelve a lanzar sudo ss -tulpn para verificar que 3306 ya solo escucha en local.',
        completedTaskIds: ['elena-bind-mariadb'],
        nextElenaState: next,
      };
    }

    if (action === 'status' && svc) {
      const states: Record<string, string> = {
        ssh: '● ssh.service - OpenBSD Secure Shell server\n   Loaded: loaded (/lib/systemd/system/ssh.service; enabled)\n   Active: active (running)\n Main PID: 612 (sshd)',
        telnetd: `● telnetd.service - Insecure Telnet Daemon\n   Loaded: loaded (/lib/systemd/system/telnetd.service; ${elenaState.telnetEnabled ? 'enabled' : 'disabled'})\n   Active: ${elenaState.telnetActive ? 'active (running) — Puerto 23 en claro (!)' : 'inactive (dead) — Puerto 23 cerrado'}`,
        vsftpd: `● vsftpd.service - FTP Daemon\n   Loaded: loaded (/lib/systemd/system/vsftpd.service; ${elenaState.vsftpdEnabled ? 'enabled' : 'disabled'})\n   Active: ${elenaState.vsftpdActive ? 'active (running) — Puerto 21 sin cifrar (!)' : 'inactive (dead) — Puerto 21 cerrado'}`,
        mariadb: `● mariadb.service - MariaDB 10.11 database server\n   Loaded: loaded (/lib/systemd/system/mariadb.service; enabled)\n   Active: active (running) — ${elenaState.mariadbLocalOnly ? 'Bastionada: solo escucha en 127.0.0.1:3306 [OK]' : 'Escuchando en 0.0.0.0:3306 (!)'}`,
        cups: '● cups.service - CUPS Scheduler\n   Loaded: loaded (/lib/systemd/system/cups.service; disabled)\n   Active: active (running) — Solo escucha en 127.0.0.1:631',
        smbd: `● smbd.service - Samba SMB Daemon\n   Loaded: loaded (/lib/systemd/system/smbd.service; ${elenaState.smbdEnabled ? 'enabled' : 'disabled'})\n   Active: ${elenaState.smbdActive ? 'active (running) — Escuchando en 0.0.0.0:445 (!)' : 'inactive (dead) — Puerto 445 cerrado'}`,
      };
      return {
        output: states[svc] || `Unit ${svc}.service could not be found.`,
        isError: !states[svc],
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    return {
      output: 'Uso: systemctl status <telnetd|vsftpd|smbd|ssh|mariadb>  o  sudo systemctl disable --now <telnetd|vsftpd|smbd>',
      isError: true,
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'bind-mariadb-local' || (prog === 'sed' && args.join(' ').includes('127.0.0.1') && args.join(' ').includes('mariadb'))) {
    if (!isSudo) {
      return {
        output: 'Permiso denegado: necesitas sudo para editar /etc/mysql/mariadb.conf.d/50-server.cnf.',
        isError: true,
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    const next = { ...elenaState, mariadbLocalOnly: true };
    return {
      output: [
        'Editado /etc/mysql/mariadb.conf.d/50-server.cnf -> bind-address = 127.0.0.1',
        'Reiniciando mariadb.service... [OK]',
        '[BASTIONADO] MariaDB (3306) ahora escucha solo en 127.0.0.1. Compruébalo con: sudo ss -tulpn',
      ].join('\n'),
      completedTaskIds: ['elena-bind-mariadb'],
      nextElenaState: next,
    };
  }

  if (prog === 'ufw') {
    if (!isSudo) {
      return {
        output: 'ERROR: You need to be root to run this script (usa sudo ufw ...).',
        isError: true,
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    const joined = args.join(' ').toLowerCase();
    if (joined === 'status' || joined === 'status verbose') {
      return {
        output: elenaState.ufwEnabled
          ? [
              'Status: active',
              'Default: deny (incoming), allow (outgoing)',
              'To                         Action      From',
              '--                         ------      ----',
              '22/tcp                     ALLOW IN    Anywhere',
            ].join('\n')
          : 'Status: inactive (cortafuegos local desactivado)',
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    if (joined.includes('default') && joined.includes('deny')) {
      const next = { ...elenaState, ufwDefaultDeny: true };
      return {
        output: "Default incoming policy changed to 'deny'\n(Recuerda permitir 22/tcp antes de activar: sudo ufw allow 22/tcp)",
        completedTaskIds: [],
        nextElenaState: next,
      };
    }
    if (joined.includes('allow') && (joined.includes('22') || joined.includes('ssh'))) {
      const next = { ...elenaState, ufwAllowSsh: true };
      return {
        output: 'Rule added: 22/tcp ALLOW IN Anywhere (SSH permitido antes de encender UFW).',
        completedTaskIds: [],
        nextElenaState: next,
      };
    }
    if (joined === 'enable') {
      if (!elenaState.ufwAllowSsh) {
        return {
          output:
            'AVISO DE SEGURIDAD: ¡Primero permite SSH con "sudo ufw allow 22/tcp" para no quedarte fuera del servidor por remoto!',
          isError: true,
          completedTaskIds: [],
          nextElenaState: elenaState,
        };
      }
      const next = { ...elenaState, ufwEnabled: true, ufwDefaultDeny: true };
      return {
        output: 'Firewall is active and enabled on system startup (default deny incoming, allow 22/tcp).',
        completedTaskIds: ['elena-ufw-enable'],
        nextElenaState: next,
      };
    }
    return {
      output: 'Uso: sudo ufw default deny incoming | sudo ufw allow 22/tcp | sudo ufw enable | sudo ufw status',
      isError: true,
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'apt' || prog === 'apt-get') {
    if (!isSudo) {
      return {
        output: 'E: Could not open lock file /var/lib/dpkg/lock - open (13: Permission denied). Usa sudo.',
        isError: true,
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    if (args[0] === 'update') {
      return {
        output: [
          'Hit:1 http://deb.debian.org/debian bookworm InRelease',
          'Get:2 http://security.debian.org/debian-security bookworm-security InRelease [48.0 kB]',
          '14 paquetes de seguridad pueden actualizarse. Ejecuta: sudo apt upgrade',
        ].join('\n'),
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    if (args[0] === 'upgrade' || args[0] === 'full-upgrade') {
      const next = { ...elenaState, packagesUpdated: true };
      return {
        output: [
          'Actualizando: openssh-server mariadb-server openssl linux-image-amd64 (14 paquetes)...',
          'Configurando paquetes de seguridad Debian 12 bookworm-security... [OK]',
          '[ACTUALIZADO] srv-fisios queda al día con los parches de seguridad.',
        ].join('\n'),
        completedTaskIds: ['elena-apt-upgrade'],
        nextElenaState: next,
      };
    }
    return {
      output: 'Uso: sudo apt update && sudo apt upgrade',
      isError: true,
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'passwd') {
    if (args.includes('-S') && args.includes('root')) {
      return {
        output: 'root L 2026-11-01 0 99999 7 -1  (Contraseña bloqueada: L)',
        completedTaskIds: [],
        nextElenaState: elenaState,
      };
    }
    return {
      output: 'Prueba: sudo passwd -S root',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'id') {
    return {
      output: 'uid=1001(tecnico) gid=1001(tecnico) groups=1001(tecnico),4(adm),27(sudo)',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'cat' && args[0] === '/var/log/auth.log') {
    return {
      output: SRV_JOURNAL_20.filter((l) => l.includes('ssh') || l.includes('sudo') || l.includes('su')).join('\n'),
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  if (prog === 'grep') {
    const pattern = args.find((a) => !a.startsWith('-')) || '';
    const matches = SRV_JOURNAL_20.filter((l) =>
      l.toLowerCase().includes(pattern.toLowerCase()),
    );
    return {
      output: matches.join('\n') || '(sin coincidencias)',
      completedTaskIds: [],
      nextElenaState: elenaState,
    };
  }

  return {
    output: `bash: ${prog}: command not found (escribe 'help' para ver las órdenes disponibles)`,
    isError: true,
    completedTaskIds: [],
    nextElenaState: elenaState,
  };
}
