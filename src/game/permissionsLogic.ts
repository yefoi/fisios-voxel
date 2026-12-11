const DIGIT_TO_TRIAD: Record<string, string> = {
  '0': '---',
  '1': '--x',
  '2': '-w-',
  '3': '-wx',
  '4': 'r--',
  '5': 'r-x',
  '6': 'rw-',
  '7': 'rwx',
};

export function octalToSymbolic(octal: string): string | null {
  const clean = octal.trim();
  if (!/^[0-7]{3}$/.test(clean)) return null;
  return clean
    .split('')
    .map((d) => DIGIT_TO_TRIAD[d])
    .join('');
}

export function symbolicToOctal(symbolic: string): string | null {
  let clean = symbolic.trim();
  if (clean.length === 10 && (clean[0] === '-' || clean[0] === 'd')) {
    clean = clean.slice(1);
  }
  if (!/^[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/.test(clean)) return null;

  let result = '';
  for (let i = 0; i < 9; i += 3) {
    const r = clean[i] === 'r' ? 4 : 0;
    const w = clean[i + 1] === 'w' ? 2 : 0;
    const x = clean[i + 2] === 'x' ? 1 : 0;
    result += String(r + w + x);
  }
  return result;
}

export function bitsToOctal(bits: boolean[]): string {
  if (bits.length !== 9) return '000';
  let out = '';
  for (let i = 0; i < 9; i += 3) {
    const val = (bits[i] ? 4 : 0) + (bits[i + 1] ? 2 : 0) + (bits[i + 2] ? 1 : 0);
    out += String(val);
  }
  return out;
}

export function octalToBits(octal: string): boolean[] {
  const sym = octalToSymbolic(octal);
  if (!sym) return Array(9).fill(false);
  return sym.split('').map((ch) => ch !== '-');
}

export interface LinuxAccessQuery {
  perms: string; // 9 chars e.g. "---rwxrwx"
  owner: string;
  group: string;
  actorUser: string;
  actorGroups: string[];
  isRoot?: boolean;
  action: 'r' | 'w' | 'x';
}

export interface LinuxAccessResult {
  allowed: boolean;
  appliedSet: 'root' | 'owner' | 'group' | 'others';
  appliedTriad: string;
  reason: string;
}

/**
 * Evaluates Linux discretionary access control using the exact single-set rule:
 * 1. root (UID 0) bypasses rwx restrictions on files/directories.
 * 2. If actor is the owner, ONLY the owner triad applies (even if group has more permissions!).
 * 3. Otherwise if actor belongs to the file's group, ONLY the group triad applies.
 * 4. Otherwise the others triad applies.
 */
export function evaluateLinuxAccess(query: LinuxAccessQuery): LinuxAccessResult {
  const perms = query.perms.length === 10 ? query.perms.slice(1) : query.perms;
  const ownerTriad = perms.slice(0, 3);
  const groupTriad = perms.slice(3, 6);
  const othersTriad = perms.slice(6, 9);

  if (query.isRoot || query.actorUser === 'root') {
    return {
      allowed: true,
      appliedSet: 'root',
      appliedTriad: 'rwx',
      reason:
        'root (UID 0) ignora las tríadas rwx y puede leer, modificar o entrar en cualquier fichero o carpeta.',
    };
  }

  let appliedSet: 'owner' | 'group' | 'others' = 'others';
  let appliedTriad = othersTriad;

  if (query.actorUser === query.owner) {
    appliedSet = 'owner';
    appliedTriad = ownerTriad;
  } else if (query.actorGroups.includes(query.group)) {
    appliedSet = 'group';
    appliedTriad = groupTriad;
  }

  const allowed = appliedTriad.includes(query.action);
  const actionLabel =
    query.action === 'r' ? 'leer (r)' : query.action === 'w' ? 'escribir (w)' : 'ejecutar (x)';

  let reason = '';
  if (appliedSet === 'owner') {
    reason = allowed
      ? `${query.actorUser} es dueño del fichero: se aplica SOLO su tríada (${ownerTriad}), que incluye ${actionLabel}.`
      : `${query.actorUser} es dueño del fichero: se aplica SOLO su tríada (${ownerTriad}) y NO hereda ni suma los permisos del grupo (${groupTriad}).`;
  } else if (appliedSet === 'group') {
    reason = allowed
      ? `${query.actorUser} no es dueño pero pertenece al grupo "${query.group}": se aplica la tríada de grupo (${groupTriad}), que incluye ${actionLabel}.`
      : `${query.actorUser} pertenece al grupo "${query.group}": se aplica la tríada de grupo (${groupTriad}), que no concede ${actionLabel}.`;
  } else {
    reason = allowed
      ? `${query.actorUser} no es dueño ni pertenece al grupo "${query.group}": se aplica la tríada de otros (${othersTriad}), que incluye ${actionLabel}.`
      : `${query.actorUser} no es dueño ni pertenece al grupo "${query.group}": se aplica la tríada de otros (${othersTriad}), que no concede ${actionLabel}.`;
  }

  return {
    allowed,
    appliedSet,
    appliedTriad,
    reason,
  };
}
