import type { NpcId } from './worldLayout';

export interface ManualCommandRef {
  cmd: string;
  purpose: string;
}

export interface ManualEntry {
  id: string;
  code: string;
  title: string;
  epigraphs: string;
  relatedNpcId: NpcId;
  consultantRule: string;
  keyIdeas: string[];
  commands: ManualCommandRef[];
}

export interface GlossaryItem {
  term: string;
  block: string;
  definition: string;
}

export const MANUAL_ENTRIES: ManualEntry[] = [
  {
    id: 'a03-a04',
    code: 'A03 · A04',
    title: 'Lab del Técnico Autónomo, SHA-256, VirtualBox y Teletrabajo de Elena',
    epigraphs: '486.1.3 · 486.7.1 · 486.8.1 · 486.6.7',
    relatedNpcId: 'elena',
    consultantRule:
      'Antes de tocar srv-fisios ensaya en laboratorio verificando la huella SHA-256 entera por canal separado; para el teletrabajo de Elena los viernes usa VPN cifrada, nunca RDP 3389.',
    keyIdeas: [
      'Tortuga verde en VirtualBox: indica que el anfitrión ya ejecuta otro hipervisor (Hyper-V en Windows), degradando todas las VMs.',
      'Huella SHA-256 (64 hex): salvaguarda de detección e integridad; detecta un solo bit alterado, pero no impide el cambio. Mayúsculas/minúsculas equivalen.',
      'NAT vs Red NAT: en NAT cada VM va sola y no ve a las demás; en Red NAT comparten una red privada y salen a Internet por el anfitrión.',
      'Dirección MAC (48 bits, OUI 08:00:27 en VirtualBox): entrega en red local; al importar copias en la misma red genera MAC nuevas.',
      'Instantánea de VM: usa disco de diferencias dependiente del disco base y vive en el mismo equipo; no sustituye a una copia de seguridad.',
      'Debian estable (solo parches de seguridad, ideal para srv-fisios) frente a Kali rolling (auditorías con permiso, no producción).',
    ],
    commands: [
      { cmd: 'sha256sum debian-12-fisios.iso', purpose: 'Calcular huella SHA-256 en Linux' },
      { cmd: 'Get-FileHash debian-12-fisios.iso', purpose: 'Calcular huella SHA-256 en PowerShell (Windows)' },
      { cmd: 'sha256sum -c debian-12-fisios.iso.sha256', purpose: 'Comprobar lista de huellas (OK / FAILED)' },
      { cmd: 'head -n 5 notas.txt', purpose: 'Ver las 5 primeras líneas (orden + opción + argumento)' },
      { cmd: 'ip -br a', purpose: 'Ver interfaces de red e IPs en formato breve' },
    ],
  },
  {
    id: 'a05',
    code: 'A05 · A11 · R2 · R8',
    title: 'Consultas (7 Fisios), Correo Trampa (R2), USB FAT32/exFAT y Cifrado (R8)',
    epigraphs: '486.1.2 · 486.1.3 · 486.6.7',
    relatedNpcId: 'jorge',
    consultantRule:
      'Los permisos solo protegen dentro del SO que los aplica. Para evitar fugas si roban o se pierde el USB (R8), combínalo con custodia física y cifrado completo (LUKS/BitLocker).',
    keyIdeas: [
      'Phishing (R2 · correo trampa): riesgo Alto (9); desconfía de urgencias, falsas gestorías, dominios extraños, enlaces HTTP o adjuntos .pdf.exe.',
      'Bloqueo de pantalla y datos de salud (RGPD): categoría especial de datos; bloquear el puesto al pasar a la camilla protege la Confidencialidad (C).',
      'ext4 y NTFS guardan dueño, permisos y journaling; FAT32 y exFAT NO guardan dueño ni permisos (FAT32 además limita cada fichero a 4 GB).',
      'Cifrar (LUKS en Linux, BitLocker en Windows) protege la confidencialidad si se pierde o roba el USB (R8), pero NO protege de perder datos si no hay otra copia.',
      'VPN comercial: cifra el trayecto hasta el proveedor VPN, pero NO hace anónimo ni protege un equipo ya infectado.',
    ],
    commands: [
      { cmd: 'lsblk', purpose: 'Listar discos, particiones y USB montados sin modificar nada' },
      { cmd: 'df -hT /', purpose: 'Ver tipo de sistema de ficheros (-T) y espacio legible (-h)' },
      { cmd: 'Bloqueo Win+L / Ctrl+Alt+L', purpose: 'Bloquear el puesto clínico al atender en camilla' },
      { cmd: 'LUKS / BitLocker + Custodia física', purpose: 'Mitigar R8 (robo o pérdida del USB de copias)' },
    ],
  },
  {
    id: 'a11-continuity',
    code: 'A03 · A05 · A11 · R4/R6/R7/R9',
    title: 'Almacén · dc-fisios, Copia Viernes (R4), SAI (R6), Termo (R7) y Router (R9)',
    epigraphs: '486.1.3 · 486.1.4 · 486.6.7 · 486.8.1',
    relatedNpcId: 'dc_fisios',
    consultantRule:
      'Sacar srv-fisios y dc-fisios de bajo la ventana y junto al termo (R7), instalar SAI (R6), sustituir la copia vieja del viernes por 3-2-1 diario probado (R4) y aislar la Wi-Fi de pacientes (R9).',
    keyIdeas: [
      'Copia vieja del viernes (R4): incumple el límite de 1 día de historias y nunca se probó a restaurar. Regla 3-2-1 + copia cifrada desconectada + prueba de restauración.',
      'SAI (R6): protege Disponibilidad (D) e Integridad (I), permitiendo apagar srv-fisios y dc-fisios ordenadamente sin corromper la base de datos.',
      'Ubicación física y GRUB (R7 · puntuación 3 = Medio en escala A14): sacar equipos de bajo la ventana y junto al termo, añadir cerradura, detector/extintor y cifrado frente a acceso físico a GRUB.',
      'Dominio Windows (dc-fisios): centraliza cuentas y nóminas; atención a credenciales en caché que dejan entrar sin red en equipos ya usados por una cuenta.',
      'Router y sala de espera (R9 · puntuación 4 = Medio): cambiar claves de fábrica, crear Wi-Fi aislada para pacientes y desactivar la toma de red expuesta en la sala de espera.',
      'Borrado seguro y normativa: formateo rápido NO borra datos de salud; ISO 27001 es voluntaria (SGSI) y ENS (RD 311/2022) obligatorio en sector público y proveedores.',
    ],
    commands: [
      { cmd: 'Copia diaria 3-2-1 + Prueba', purpose: 'Mitigar R4 y cumplir RPO ≤ 1 día / RTO 2 h' },
      { cmd: 'SAI + Reubicar lejos de termo/ventana', purpose: 'Mitigar R6 (corte luz) y R7 (agua/fuego)' },
      { cmd: 'Wi-Fi invitados + Claves router + Anular RJ45 espera', purpose: 'Mitigar R9 en sala de espera' },
      { cmd: 'Borrado seguro / Destrucción física', purpose: 'Retirar discos o USB con historias RGPD' },
    ],
  },
  {
    id: 'a06',
    code: 'A06 · N2 · R1 · R3 · R5',
    title: 'Recepción (Lucía y Pablo): Carpeta «Todo» (R1), Cuentas (R3) y Ex-fisio (R5)',
    epigraphs: '486.6.10 · 486.6.11 · 486.8.2',
    relatedNpcId: 'lucia',
    consultantRule:
      'Cuentas individuales sin pósit (Lucía y Pablo aparte, R3), quitar carpeta «Todo»/777 aplicando mínimo privilegio por puesto (770, R1), bloquear bajas al momento (usermod -L/-e 1, R5) y jamás usermod -G sin -a.',
    keyIdeas: [
      'Octal: r=4, w=2, x=1 (600 solo dueño, 640 dueño rw/grupo r, 644 lectura general, 750 carpeta grupo entra/lee, 770 carpeta de trabajo de grupo, 777 prohibido).',
      'Regla de un solo juego: Linux aplica SOLO una tríada (dueño, o grupo, o otros); un dueño con --- no hereda permisos de su grupo. root (UID 0) ignora todas las tríadas.',
      'Borrar o renombrar un fichero depende de w+x en la carpeta que lo contiene, no del fichero (salvo sticky bit t en /tmp).',
      '/etc/passwd (usuarios y UIDs, legible por todos), /etc/group (grupos adicionales, legible por todos), /etc/shadow (hashes, solo root y grupo shadow).',
      'ACLs: setfacl -m u:jorge:r añade permisos puntuales sin cambiar dueño/grupo y muestra un "+" en ls -l; getfacl los consulta.',
      'Ciclo de vida (R5): useradd -m -c -G -s + passwd -e; en bajas primero bloquear (usermod -L y -e 1) y decidir ficheros antes de deluser (evitar herencia por UID reciclado). Revisar que SOLO root tenga UID 0.',
    ],
    commands: [
      { cmd: 'sudo chmod 770 /srv/recepcion', purpose: 'Quitar 777 y aplicar rwxrwx--- por puesto (R1)' },
      { cmd: 'sudo chown root:recepcion /srv/recepcion', purpose: 'Asignar dueño root y grupo recepcion' },
      { cmd: 'sudo usermod -aG fisios pablo', purpose: 'Añadir grupo SIN borrar los grupos previos (-a obligatorio)' },
      { cmd: 'sudo usermod -L laura && sudo usermod -e 1 laura', purpose: 'Desactivar cuenta de ex-fisio (R5, incl. SSH)' },
      { cmd: 'setfacl -m u:jorge:r historia.txt', purpose: 'Dar lectura puntual mediante ACL (+ en ls -l)' },
      { cmd: 'sudo useradd -m -c "Pablo" -G recepcion -s /bin/bash pablo', purpose: 'Alta individual (acompañar con passwd -e)' },
    ],
  },
  {
    id: 'a07',
    code: 'A07 · N3 · R10',
    title: 'Servicios (systemd) y Registros de Auditoría (R10 · journalctl)',
    epigraphs: '486.6.14 Registros de auditoría del sistema operativo',
    relatedNpcId: 'srv_fisios',
    consultantRule:
      'Sin registros en Administración ni en srv-fisios (R10) no se sabe qué pasó. Activo (ahora) y habilitado (al arrancar) son independientes: usa disable --now.',
    keyIdeas: [
      'Un servicio parado y habilitado volverá a arrancar tras reiniciar: para cerrarlo de verdad usa sudo systemctl disable --now servicio.',
      'El grupo adm permite leer logs del sistema (journalctl, /var/log/auth.log) sin dar permisos de administración (sudo).',
      'sudo deja rastro exacto (usuario, TTY, PWD, COMMAND=); sudo -i abre sesión root y solo registra la apertura, no lo ejecutado dentro.',
      'Ataque vs Despiste: pocos fallos desde IP privada (192.168.1.x) seguidos de Accepted password parecen despiste; muchos Failed password for invalid user desde IP pública son ataque.',
      'Los registros son sensibles (contienen datos personales) y conviene replicarlos fuera del servidor para que un intruso con root no pueda borrarlos.',
    ],
    commands: [
      { cmd: 'sudo systemctl disable --now telnetd', purpose: 'Parar y deshabilitar Telnet (puerto 23 en claro)' },
      { cmd: 'sudo systemctl disable --now vsftpd', purpose: 'Parar y deshabilitar FTP sin cifrar (puerto 21)' },
      { cmd: 'sudo systemctl disable --now smbd', purpose: 'Parar y deshabilitar SMB (puerto 445)' },
      { cmd: 'sudo journalctl -b | grep "authentication failure" | wc -l', purpose: 'Contar fallos de autenticación (R10)' },
      { cmd: 'sudo journalctl --since today | grep COMMAND', purpose: 'Auditar todas las órdenes ejecutadas hoy con sudo' },
    ],
  },
  {
    id: 'a08-a13',
    code: 'A08 · N4 · A13',
    title: 'srv-fisios: Telnet/FTP/BD Expuesta, Red 4 Pasos, Cortafuegos y Bastionado',
    epigraphs: '486.7.1 · 486.7.2 · 486.8.1 · 486.8.3',
    relatedNpcId: 'srv_fisios',
    consultantRule:
      'Lo que no se instala no hay que bastionarlo. Cierra Telnet (23), FTP (21) y SMB (445), restringe MariaDB (3306) a 127.0.0.1, parchea Debian y activa cortafuegos de 2 capas.',
    keyIdeas: [
      'Diagnóstico en 4 pasos: 1) ping 127.0.0.1 -> 2) puerta de enlace (192.168.1.1) -> 3) IP externa (8.8.8.8) -> 4) nombre DNS. Si falla solo el paso 4 (Temporary failure in name resolution), falla el DNS.',
      '0.0.0.0 / [::] escucha en todas las interfaces (BD visible a toda la red); 127.0.0.1 solo acepta conexiones locales. Telnet (23) y FTP (21) van sin cifrar; 445 (SMB) y 3389 (RDP) son objetivos de ransomware.',
      'ss mira desde dentro (sockets reales y PID con sudo); nmap escanea desde fuera (solo contra equipos propios o con permiso expreso).',
      'Cortafuegos en dos capas: el del router no ve ataques laterales desde un PC interno o desde la Wi-Fi única; hace falta el cortafuegos local en srv-fisios.',
      'Instalación mínima Debian (A13): sin escritorio, solo SSH, ext4, IP fija (192.168.1.10), dominio fisios.internal, sin popularity-contest y root bloqueado (sudo).',
      'Huella del servidor SSH: si aparece REMOTE HOST IDENTIFICATION HAS CHANGED!, no aceptar sin comprobar por qué cambió.',
    ],
    commands: [
      { cmd: 'sudo ss -tulpn', purpose: 'Ver puertos abiertos en srv-fisios (21, 22, 23, 445, 3306)' },
      { cmd: 'nmap 127.0.0.1 / nmap 192.168.1.10', purpose: 'Contrastar puertos internos vs visibles en red' },
      { cmd: 'ping -c 3 192.168.1.1', purpose: 'Probar conectividad a puerta de enlace (3 intentos)' },
      { cmd: 'sudo passwd -S root', purpose: 'Confirmar estado L (bloqueado) de la cuenta root' },
      { cmd: 'ip r', purpose: 'Ver puerta de enlace predeterminada (default via)' },
    ],
  },
  {
    id: 'a11-a12-a14',
    code: 'A11 · A12 · A14',
    title: 'Despacho de Marta: BIA Real, Tabla R1–R10, Presupuesto 2.000 € y RGPD',
    epigraphs: '486.1.1–486.1.4 · 486.2.1–486.2.3 · 486.3.1–486.3.3',
    relatedNpcId: 'marta',
    consultantRule:
      'Orden inalterable: 1) Impacto (BIA) -> 2) Riesgos R1–R10 (P×I) -> 3) Plan de 2.000 € con responsables. En escala A14, 3 y 4 son Medio (amarillo). El riesgo residual nunca es cero.',
    keyIdeas: [
      'Ficha Clínica Fisios: Madrid, L–V 9–21 h, 11 personas (Marta, Lucía, Pablo, Elena y 7 fisios), sin informático interno, sin RAT ni análisis de riesgos y con 2.000 € de presupuesto.',
      'Requisitos de Marta (BIA A12): Agenda ≤ media mañana (RTO 2 h), no perder más de 1 día de historias (RPO 24 h; la copia semanal del viernes falla), Elena teletrabaja viernes (VPN) y proteger datos de salud.',
      'Mapa de calor cualitativo A14: 1–2 Bajo (verde), 3–4 Medio (amarillo: R7=3 y R9=4), 6–9 Alto (rojo: R1=9, R2=9, R3=6, R4=6, R5=6, R6=6, R8=6, R10=6).',
      '4 tratamientos: Reducir (salvaguardas), Transferir (seguro: pasa daño económico, NUNCA responsabilidad RGPD), Evitar (quitar Telnet/FTP), Aceptar (consciente y por escrito por Marta).',
      'Salvaguardas P/D/C: Preventiva (antes, baja probabilidad), Detección (avisa), Correctiva (después, baja impacto).',
      'Normativa y métodos: SGSI (ISO/IEC 27001 voluntaria; ISO 27005 guía de riesgos), ENS (RD 311/2022 sector público), MAGERIT v3 (PILAR) y NIST SP 800-30.',
    ],
    commands: [
      { cmd: 'Riesgo = Probabilidad × Impacto', purpose: 'Escala A14: 1-2 Bajo · 3-4 Medio · 6-9 Alto' },
      { cmd: 'RTO_srv = 2 h (media mañana)', purpose: 'Heredado del proceso Agenda de citas' },
      { cmd: 'RPO_srv = 24 h (≤ 1 día)', purpose: 'Heredado de Historias clínicas (copia viernes falla)' },
      { cmd: 'Presupuesto real = 2.000 €', purpose: 'Priorizar riesgos altos R1–R10 en proporción al daño' },
    ],
  },
];

export const MF0486_GLOSSARY: GlossaryItem[] = [
  { term: 'Activo', block: 'A11', definition: 'Lo que tiene valor para la clínica y hay que proteger: historias clínicas, agenda, srv-fisios, dc-fisios, las 11 personas.' },
  { term: 'Amenaza', block: 'A11', definition: 'Lo que puede dañar un activo: un ataque (phishing/ransomware), pero también un error humano, una avería de disco o una fuga del termo.' },
  { term: 'Vulnerabilidad', block: 'A14', definition: 'Debilidad del activo o de su protección (carpeta «Todo», sin SAI, Telnet activo, sin registros) que sube la probabilidad de daño.' },
  { term: 'Riesgo residual', block: 'A14', definition: 'El riesgo que queda después de aplicar salvaguardas; nunca es cero y lo acepta Marta (Dirección) por escrito.' },
  { term: 'BIA (Análisis de impacto)', block: 'A12', definition: 'Mide el daño de perder C, I o D en cada proceso y fija RTO (media mañana) y RPO (≤ 1 día) antes de elegir medidas.' },
  { term: 'RTO / RPO', block: 'A12', definition: 'RTO: tiempo máximo aceptable de parada. RPO: pérdida máxima de datos en tiempo hacia atrás. El servidor hereda el más corto.' },
  { term: 'RAT (Registro de Actividades de Tratamiento)', block: 'RGPD', definition: 'Documento obligatorio del RGPD que detalla qué datos personales/de salud trata la clínica, con qué fin y con qué medidas.' },
  { term: 'Bastionar', block: 'A13', definition: 'Reforzar un equipo quitando lo que sobra (Telnet, FTP, SMB, escritorio) y ajustando cortafuegos, parches y permisos.' },
  { term: 'Regla 3-2-1', block: 'A11', definition: '3 copias contando el original, en 2 soportes distintos y 1 fuera de la clínica; contra ransomware añadir copia desconectada, cifrada y probada.' },
  { term: 'ACL (setfacl/getfacl)', block: 'A06', definition: 'Lista de control de acceso que añade permisos a usuarios/grupos concretos sin cambiar dueño/grupo; añade un "+" en ls -l.' },
  { term: 'Grupo adm', block: 'A07', definition: 'Grupo de Debian que permite leer registros del sistema (journalctl, /var/log/auth.log) sin privilegios de administrador.' },
  { term: '0.0.0.0 vs 127.0.0.1', block: 'A08', definition: '0.0.0.0 escucha en todas las interfaces de red; 127.0.0.1 (loopback) solo acepta conexiones desde el propio equipo.' },
  { term: 'SGSI / ISO 27001', block: 'A11', definition: 'Sistema de gestión (personas, normas y tecnología). ISO/IEC 27001 es voluntaria y certificable por mejora continua.' },
  { term: 'ENS (RD 311/2022)', block: 'A11', definition: 'Esquema Nacional de Seguridad obligatorio para el sector público español y empresas que le prestan servicios (básica, media, alta).' },
  { term: 'MAGERIT v3 / PILAR', block: 'A14', definition: 'Metodología española gratuita de análisis de riesgos (Administración/CCN) con catálogo de activos, amenazas y salvaguardas.' },
  { term: 'Transferir un riesgo', block: 'A14', definition: 'Pasar a otro el daño económico (p. ej. un seguro), manteniendo intacta la responsabilidad legal y ante pacientes.' },
  { term: 'Cifrado (LUKS / BitLocker)', block: 'A05', definition: 'Transforma datos para que solo se lean con la clave; protege la confidencialidad si roban o se pierde el USB (R8) o un disco.' },
  { term: 'VPN (Teletrabajo)', block: 'A11', definition: 'Túnel cifrado hasta la red de la clínica para que Elena trabaje desde casa los viernes sin publicar RDP (3389). Una VPN comercial no hace anónimo.' },
];

export function searchManualEntries(query: string, npcFilter?: NpcId | 'all'): ManualEntry[] {
  const q = query.trim().toLowerCase();
  return MANUAL_ENTRIES.filter((entry) => {
    if (npcFilter && npcFilter !== 'all' && entry.relatedNpcId !== npcFilter) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      entry.code,
      entry.title,
      entry.epigraphs,
      entry.consultantRule,
      ...entry.keyIdeas,
      ...entry.commands.map((c) => `${c.cmd} ${c.purpose}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function searchGlossary(query: string): GlossaryItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return MF0486_GLOSSARY;
  return MF0486_GLOSSARY.filter(
    (item) =>
      item.term.toLowerCase().includes(q) ||
      item.definition.toLowerCase().includes(q) ||
      item.block.toLowerCase().includes(q),
  );
}
