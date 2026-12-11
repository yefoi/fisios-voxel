import type { NpcId } from './worldLayout';

export interface NpcDialogueScript {
  npcId: NpcId;
  name: string;
  title: string;
  roomName: string;
  missionTitle: string;
  greetingPending: string;
  greetingCompleted: string;
  briefingBullets: string[];
  ctaLabel: string;
}

export const NPC_DIALOGUES: Record<NpcId, NpcDialogueScript> = {
  lucia: {
    npcId: 'lucia',
    name: 'Lucía',
    title: 'Recepción (mañana; tarde: Pablo) · Clínica Fisios',
    roomName: 'Recepción y Sala de Espera',
    missionTitle: 'Lab de Permisos, Cuentas y Accesos (R1, R3, R5)',
    greetingPending:
      '¡Hola! Menos mal que vienes. Aquí en recepción Pablo (por la tarde) y yo entramos con la misma cuenta apuntada en este pósit amarillo (R3). Además la carpeta «Todo» y /srv/recepcion están en 777 (R1), la fisio que se fue sigue con cuenta activa (R5) y los pacientes usan nuestra misma Wi-Fi.',
    greetingCompleted:
      '¡Qué cambio! Ya tenemos cuentas individuales para Pablo y para mí, la carpeta compartida en 770 con dueño root:recepcion, la cuenta de la ex-fisio bloqueada y ni rastro del pósit. Puedes repasar el laboratorio cuando quieras.',
    briefingBullets: [
      'R1 · Traductor octal <-> simbólico y remediación real: quitar 777 en /srv/recepcion y carpeta «Todo».',
      'R3 y R5 · Cuentas individuales (Lucía y Pablo), baja de ex-fisio (usermod -L y -e 1) y auditoría UID 0.',
      'Regla de un solo juego, caso de root, /etc/passwd / /etc/group / /etc/shadow y ACL con setfacl/getfacl.',
    ],
    ctaLabel: 'Iniciar Lab de Permisos (R1/R3/R5)',
  },
  jorge: {
    npcId: 'jorge',
    name: 'Jorge',
    title: 'Fisioterapeuta (equipo de 7 fisios: Jorge, Sara, Andrés, Nuria, Iván, Raquel y Tomás)',
    roomName: 'Consultas de Fisioterapia',
    missionTitle: 'Puesto Clínico, Correo Trampa (R2) y Custodia USB (R8)',
    greetingPending:
      '¡Hola! Entre los siete fisioterapeutas nos rotamos las cabinas y a veces dejamos las fichas abiertas al pasar a la camilla. Además nos ha llegado un correo urgente sospechoso (R2) y movemos copias e informes en un USB en FAT32 sin cifrar (R8). ¿Lo revisamos juntos?',
    greetingCompleted:
      '¡Genial! Ya sabemos identificar y reportar correos trampa (R2), bloquear pantalla al atender en camilla y proteger el USB con custodia física y cifrado LUKS/BitLocker (R8).',
    briefingBullets: [
      'R2 · Triaje de correos simulados en Clínica Fisios: detectar phishing (gestoría falsa, suplantación y adjuntos .pdf.exe).',
      'Higiene del puesto clínico RGPD: bloqueo de pantalla ante datos de salud y frases de paso personales.',
      'R8 · Custodia del USB, límite 4 GB / pérdida de permisos en FAT32/exFAT, cifrado LUKS/BitLocker y mito de la VPN.',
    ],
    ctaLabel: 'Auditar Consultas (R2 y R8)',
  },
  elena: {
    npcId: 'elena',
    name: 'Elena',
    title: 'Administración (teletrabaja los viernes) · Lab del Técnico Autónomo',
    roomName: 'Administración y Lab Autónomo',
    missionTitle: 'Teletrabajo Viernes, Registros (R10) y Lab Portátil N1',
    greetingPending:
      '¡Hola! Soy Elena, llevo administración, facturación y relación con la gestoría. Marta quiere que pueda entrar desde casa los viernes sin riesgos, mi PC no guardaba registros de actividad (R10) y aquí tienes mesa libre para tu portátil de técnico autónomo antes de tocar los servidores del almacén.',
    greetingCompleted:
      '¡Perfecto! Acceso de los viernes encarrilado con VPN cifrada (nunca RDP 3389), huella SHA-256 de Debian validada en tu laboratorio portátil y sintaxis Bash N1 comprobada.',
    briefingBullets: [
      'Terminal Bash realista en tu portátil de técnico autónomo: historial (↑/↓), Tab y Ctrl+C.',
      'Comprobar huella SHA-256 (sha256sum / Get-FileHash) y sintaxis head -n 5 notas.txt.',
      'VirtualBox (tortuga verde / Hyper-V, Red NAT vs NAT), Debian estable vs Kali, VPN para el viernes de Elena y mito de instantáneas.',
    ],
    ctaLabel: 'Abrir Mesa de Administración y Lab N1',
  },
  srv_fisios: {
    npcId: 'srv_fisios',
    name: 'Estación srv-fisios',
    title: 'Servidor Linux Debian · Agenda, Historias, Facturación y Escaneos',
    roomName: 'Almacén · srv-fisios (Linux)',
    missionTitle: 'Auditoría de srv-fisios: Puertos, Telnet/FTP, Logs (R10) y Bastionado',
    greetingPending:
      '[CONSOLA DIRECTA DEL TÉCNICO AUTÓNOMO] En Clínica Fisios no hay informáticos internos: conectas tu consola a srv-fisios (Almacén). Detectamos Telnet (23) activo, FTP (21) sin cifrar, SMB (445) y MariaDB (3306) visibles a toda la red (0.0.0.0), sin actualizar y sin cortafuegos local.',
    greetingCompleted:
      '[srv-fisios BASTIONADO] Servicios en claro (Telnet 23, FTP 21) y SMB (445) detenidos y deshabilitados, registros forenses (R10) auditados, root bloqueado con sudo y plan de cortafuegos 2 capas validado.',
    briefingBullets: [
      'Ejecuta sudo ss -tulpn, cierra servicios inseguros (telnetd, vsftpd, smbd), nmap, journalctl (R10), lsblk y df -hT /.',
      'Bastionado de instalación mínima Debian (A13), diagnóstico de red 4 pasos (ping/DNS) y cortafuegos en 2 capas.',
      'Forense de logs (Ataque vs Despiste, sudo -i), grupo adm y ventajas de bloquear root usando sudo.',
    ],
    ctaLabel: 'Conectar Consola srv-fisios',
  },
  dc_fisios: {
    npcId: 'dc_fisios',
    name: 'Estación dc-fisios',
    title: 'Servidor Windows (Usuarios/Nóminas), SAI, Termo y Copias · Almacén',
    roomName: 'Almacén · dc-fisios y SAI',
    missionTitle: 'Almacén: Copia Viernes (R4), SAI (R6), Termo (R7), USB (R8) y Wi-Fi (R9)',
    greetingPending:
      '[INSPECCIÓN FÍSICA Y DE CONTINUIDAD · ALMACÉN] Los dos servidores (dc-fisios y srv-fisios) están bajo la ventana y pegados al termo de agua (R7), sin SAI (R6), con una copia semanal del viernes vieja y sin probar (R4), el USB sin custodia (R8) y el router con claves de fábrica y Wi-Fi única (R9).',
    greetingCompleted:
      '[ALMACÉN Y CONTINUIDAD AUDITADOS] SAI verificado (R6), reubicación lejos de ventana y termo aprobada (R7), pruebas de restauración de historias diarias 3-2-1 validadas (R4), custodia USB (R8) y Wi-Fi de pacientes separada (R9).',
    briefingBullets: [
      'R4 · Auditar esquemas de copias y prueba de restauración de historias frente a la copia vieja del viernes.',
      'R6 y R7 · Instalar SAI (D + I), sacar los servidores de bajo la ventana y junto al termo, y proteger arranque GRUB.',
      'R8 y R9 · Dominio Windows dc-fisios (credenciales en caché), claves de fábrica del router, Wi-Fi de pacientes, toma en sala de espera, ISO 27001 vs ENS y borrado seguro.',
    ],
    ctaLabel: 'Auditar Almacén y dc-fisios',
  },
  marta: {
    npcId: 'marta',
    name: 'Marta',
    title: 'Dueña, Directora y Fisioterapeuta · Clínica Fisios (Madrid)',
    roomName: 'Despacho de Dirección',
    missionTitle: 'Gobierno RGPD, Tabla R1–R10, Presupuesto 2.000 € y Examen Final',
    greetingPending:
      '¡Adelante! Como dueña y fisio necesito una hoja de ruta realista con 2.000 € de presupuesto: que la agenda no pare más de media mañana, no perder más de un día de historias, que Elena teletrabaje los viernes y proteger los datos de salud (sin RAT ni análisis de riesgos aún).',
    greetingCompleted:
      '¡Excelente trabajo como consultor autónomo! Ya tenemos BIA, Tabla R1–R10 priorizada, los 2.000 € bien invertidos, acta de riesgo residual firmada y Examen Final MF0486 superado.',
    briefingBullets: [
      'Clasificador P/D/C, Mapa de Calor A14 (Tabla R1–R10; atención: R7 = 3 es Medio amarillo) y BIA real de Clínica Fisios.',
      'Simulador de presupuesto real de 2.000 € con firma de Riesgo Residual y Simulacro de Crisis Ransomware 18:00.',
      'Examen Final MF0486 de 15 preguntas (desbloqueado tras completar las 5 áreas previas).',
    ],
    ctaLabel: 'Entrar al Despacho de Marta',
  },
};

// ---------------- LUCÍA (RECEPCIÓN): LAB DE PERMISOS ----------------
export interface OctalChallenge {
  id: string;
  octal: string;
  symbolic: string;
  direction: 'sym2oct' | 'oct2bits';
  scenario: string;
}

export const MARTA_OCTAL_CHALLENGES: OctalChallenge[] = [
  {
    id: 'oct-600',
    octal: '600',
    symbolic: 'rw-------',
    direction: 'sym2oct',
    scenario: 'Fichero privado solo para su dueña (ej. clave SSH o notas confidenciales de Marta).',
  },
  {
    id: 'oct-640',
    octal: '640',
    symbolic: 'rw-r-----',
    direction: 'oct2bits',
    scenario: 'Historia clínica que el dueño modifica y el grupo fisios (7 fisios) solo puede leer.',
  },
  {
    id: 'oct-644',
    octal: '644',
    symbolic: 'rw-r--r--',
    direction: 'sym2oct',
    scenario: 'Normativa interna de la clínica que Dirección edita y las 11 personas solo leen.',
  },
  {
    id: 'oct-750',
    octal: '750',
    symbolic: 'rwxr-x---',
    direction: 'oct2bits',
    scenario: 'Carpeta de plantillas clínicas donde el grupo entra y lee, pero no crea ni borra ficheros.',
  },
  {
    id: 'oct-770',
    octal: '770',
    symbolic: 'rwxrwx---',
    direction: 'sym2oct',
    scenario: 'Carpeta compartida /srv/recepcion para Lucía y Pablo sustituyendo el peligroso 777 (R1).',
  },
];

export interface QuizQuestion {
  id: string;
  category: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const MARTA_CONCEPT_QUESTIONS: QuizQuestion[] = [
  {
    id: 'marta-single-set',
    category: 'Regla de un solo juego (Trampa)',
    prompt:
      'Lucía pertenece al grupo "recepcion". Un fichero tiene estos permisos y propietarios. ¿Puede Lucía leerlo?',
    codeSnippet: '----rwxrwx 1 lucia recepcion 240 dic 10 09:00 citas_hoy.txt',
    options: [
      'Sí, porque pertenece al grupo recepcion que tiene rwx',
      'No, porque al ser la dueña solo se le aplica el juego del dueño (---); los juegos NO se suman',
      'Sí, porque "otros" tiene rwx y se suman todos los permisos',
      'Depende de si usa el comando cat o less',
    ],
    correctIndex: 1,
    explanation:
      'En Linux se aplica UN SOLO juego de permisos por usuario: si eres el dueño, solo cuenta el juego del dueño (---), aunque tu grupo tenga más permisos.',
  },
  {
    id: 'marta-root-case',
    category: 'Privilegios de root (UID 0)',
    prompt:
      'Un fichero de nóminas tiene permisos 000 (----------) y pertenece a elena. ¿Puede el usuario root (UID 0) leerlo y modificarlo?',
    codeSnippet: '---------- 1 elena administracion 120 dic 10 09:05 nominas_dic.csv',
    options: [
      'No, porque nadie tiene ningún permiso rwx asignado',
      'Solo si añade primero a root al grupo administracion',
      'Sí: ni los permisos rwx ni las ACL frenan a root (UID 0)',
      'Solo puede leerlo, pero no modificarlo',
    ],
    correctIndex: 2,
    explanation:
      'Los permisos rwx y las ACL no limitan a root (UID 0): puede leer y modificar cualquier fichero y entrar en cualquier carpeta.',
  },
  {
    id: 'marta-etc-files',
    category: 'Ficheros del sistema (/etc)',
    prompt:
      '¿Qué fichero guarda las contraseñas transformadas (hash) en Linux y quién tiene permiso para leerlo?',
    options: [
      '/etc/passwd — solo root y el grupo shadow',
      '/etc/group — todos los usuarios del grupo sudo',
      '/etc/shadow — solo root y el grupo shadow',
      '/etc/passwd — todos los usuarios (guarda las contraseñas en el campo 2)',
    ],
    correctIndex: 2,
    explanation:
      '/etc/passwd (lista de usuarios) y /etc/group (grupos y miembros adicionales) los lee cualquier usuario. Las contraseñas transformadas van en /etc/shadow, legible solo por root y el grupo shadow.',
  },
  {
    id: 'marta-acl',
    category: 'Listas de Control de Acceso (ACL · R1)',
    prompt:
      'Necesitas dar permiso de lectura puntual a un fisioterapeuta concreto ("jorge") sobre un fichero sin abrir la carpeta «Todo» ni cambiar dueño/grupo, y luego comprobar la ACL. ¿Qué pareja de órdenes usas?',
    options: [
      'chmod 777 y chown',
      'setfacl -m u:jorge:r fichero.txt  y  getfacl fichero.txt',
      'usermod -aG y passwd -S',
      'adduser y groups',
    ],
    correctIndex: 1,
    explanation:
      'setfacl añade entradas específicas a la ACL (mostrando un + al final en ls -l) y getfacl consulta la lista de control de acceso completa.',
  },
];

// ---------------- ELENA (ADMIN & LAB AUTÓNOMO): TERMINAL N1, VPN & INTEGRIDAD ----------------
export const JAVIER_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'javier-turtle',
    category: 'VirtualBox · La tortuga verde (Lab autónomo)',
    prompt:
      'En tu portátil de técnico autónomo con Windows, al arrancar la VM de pruebas para clonar srv-fisios aparece una tortuga verde en el icono del procesador y va muy lenta. ¿Qué indica?',
    options: [
      'Que el modo de ahorro de energía de Linux está activo',
      'Que el anfitrión ejecuta otro hipervisor (Hyper-V o funciones dependientes) y VirtualBox pasa por encima de él',
      'Que la ISO descargada tiene un fallo en su huella SHA-256',
      'Que la tarjeta de red virtual está en modo NAT en vez de Red NAT',
    ],
    correctIndex: 1,
    explanation:
      'La tortuga verde indica un hipervisor encima de otro (en Windows suele ser Hyper-V y funciones dependientes). No es fallo de la VM, sino del anfitrión.',
  },
  {
    id: 'javier-nat',
    category: 'Virtualización · NAT vs Red NAT',
    prompt:
      'Antes de tocar la red real de Clínica Fisios, quieres que tu VM de srv-fisios y tu VM cliente se vean entre sí en una red privada y salgan a Internet. ¿Qué modo eliges en VirtualBox?',
    options: [
      'NAT, porque todas las VM en NAT comparten la misma red local',
      'Red NAT, porque varias VM comparten red privada dentro del anfitrión, se ven entre sí y salen a Internet',
      'NAT, porque bloquea completamente el tráfico saliente a Internet',
      'Cualquiera de los dos, NAT y Red NAT son exactamente lo mismo',
    ],
    correctIndex: 1,
    explanation:
      'En NAT cada VM va sola tras su traducción y NO ve a las demás VM. En Red NAT comparten red privada dentro del anfitrión, se ven entre sí y salen a Internet.',
  },
  {
    id: 'javier-distro',
    category: 'Distribuciones · Debian vs Kali · Teletrabajo Elena',
    prompt:
      '¿Por qué elegimos Debian estable para srv-fisios (y VPN cifrada para que Elena entre desde casa los viernes) en vez de Kali Linux y abrir el puerto 3389?',
    options: [
      'Porque Kali no usa Bash y el puerto 3389 cifra todo el teletrabajo por defecto',
      'Porque Debian estable solo recibe parches de seguridad (Kali es rolling/auditoría); y para teletrabajar se usa VPN cifrada sin exponer RDP 3389 a Internet',
      'Porque Debian estable se actualiza con versiones nuevas cada día y Kali nunca se actualiza',
      'Porque en Debian estable es obligatorio añadir los repositorios de Kali',
    ],
    correctIndex: 1,
    explanation:
      'Debian estable prioriza estabilidad y parches de seguridad en servidores; Kali (rolling) es para auditoría. Y para que Elena entre los viernes desde casa se usa VPN cifrada, nunca RDP 3389 expuesto.',
  },
  {
    id: 'javier-syntax',
    category: 'Terminal N1 · Sintaxis de órdenes',
    prompt: 'En la orden "head -n 5 notas.txt", ¿cuál es el papel exacto de cada parte?',
    codeSnippet: 'head -n 5 notas.txt',
    options: [
      'head = argumento, -n 5 = orden, notas.txt = opción',
      'head = orden (qué hacer), -n 5 = opción con valor (cómo hacerlo), notas.txt = argumento (sobre qué actúa)',
      'head -n = orden, 5 = argumento, notas.txt = ruta absoluta',
      'head = intérprete shell, -n 5 = tubería, notas.txt = variable',
    ],
    correctIndex: 1,
    explanation:
      'Toda orden se separa por espacios: programa/orden (head), opción (-n 5, cómo hacerlo) y argumento (notas.txt, sobre qué fichero actúa).',
  },
];

export const CARLOS_QUIZ_QUESTIONS = JAVIER_QUIZ_QUESTIONS;

// ---------------- JORGE (CONSULTAS DE FISIOTERAPIA): PHISHING R2, RGPD Y USB R8 ----------------
export interface PhishingEmailItem {
  id: string;
  sender: string;
  subject: string;
  preview: string;
  attachmentOrLink: string;
  isPhishing: boolean;
  explanation: string;
}

export const CARLOS_PHISHING_EMAILS: PhishingEmailItem[] = [
  {
    id: 'mail-mutua-fake',
    sender: 'nominas@gestoria-fisios-urgente.xyz',
    subject: 'URGENTE: Nóminas y liquidación retenidas — abre hoy o se anula el pago',
    preview:
      'Estimado fisioterapeuta, falta validar tu ficha fiscal de este mes. Ejecuta el documento adjunto antes de las 14:00 o bloquearemos los pagos de Clínica Fisios.',
    attachmentOrLink: 'Adjunto: Liquidacion_Gestoria_Fisios.pdf.exe',
    isPhishing: true,
    explanation:
      'Correo trampa (R2 · A11): dominio extraño (.xyz), presión de urgencia y doble extensión ejecutable (.pdf.exe) típica de entrada de malware/ransomware.',
  },
  {
    id: 'mail-citas-legit',
    sender: 'recepcion@clinicafisios.es',
    subject: 'Cambio de horario paciente cabina 2 — Jueves 11:30 (Lucía)',
    preview:
      'Hola Jorge, la paciente de las 11:00 ha movido su sesión a las 11:30. Ya lo dejé actualizado en la agenda de srv-fisios (no requiere contraseñas ni descargar nada).',
    attachmentOrLink: 'Sin adjuntos ni enlaces externos',
    isPhishing: false,
    explanation:
      'Correo legítimo: remitente interno esperado (Lucía en recepción), contexto habitual de la clínica y sin solicitudes de credenciales, enlaces sospechosos ni adjuntos ejecutables.',
  },
  {
    id: 'mail-portal-fake',
    sender: 'soporte-cuentas@fisios-verificacion.net',
    subject: 'Tu cuenta clínica caduca en 30 minutos — introduce tu clave',
    preview:
      'Hemos detectado un fallo en el programa de gestión. Pulsa el enlace externo e introduce tu usuario, contraseña y código SMS para evitar el borrado de historiales.',
    attachmentOrLink: 'Enlace: http://fisios-login-seguro.net/validar',
    isPhishing: true,
    explanation:
      'Phishing de robo de credenciales (R2/R3): dominio ajeno, enlace sin HTTPS, amenaza de borrado inminente y petición de contraseña + código MFA.',
  },
];

export const CARLOS_CLINICAL_QUESTIONS: QuizQuestion[] = [
  {
    id: 'carlos-screenlock',
    category: 'Higiene del puesto · Bloqueo de pantalla',
    prompt:
      'Jorge deja abierta la historia clínica de un paciente en el PC de consulta mientras atiende a otro paciente en la camilla contigua. ¿Qué propiedad protege principalmente el bloqueo de pantalla al levantarse?',
    options: [
      'Disponibilidad (D), porque acelera el arranque del PC',
      'Confidencialidad (C), porque impide que un paciente o tercero vea datos de salud (categoría especial RGPD) mientras el puesto queda desatendido',
      'Integridad (I), porque calcula un hash SHA-256 de la historia clínica',
      'Ninguna, porque el PC está dentro de la cabina de fisioterapia',
    ],
    correctIndex: 1,
    explanation:
      'A11 (486.1.3): El bloqueo de pantalla protege la Confidencialidad (C). Los datos de salud son categoría especial RGPD y una filtración visual ya es una brecha.',
  },
  {
    id: 'carlos-rgpd-health',
    category: 'RGPD · Datos de salud en Clínica Fisios',
    prompt:
      '¿Por qué el RGPD exige una protección reforzada a las historias clínicas que manejan los 7 fisioterapeutas y Marta?',
    options: [
      'Porque los 8 PC costaron más de 2.000 euros',
      'Porque los datos de salud son una categoría especial de datos: si se filtran, el daño a la persona es grave e irreversible (un dato filtrado ya no se recupera)',
      'Solo si la clínica trabaja con el sector público bajo ENS',
      'Porque las historias se guardan siempre en papel sin copias',
    ],
    correctIndex: 1,
    explanation:
      'A11: Un equipo vale sobre todo por la información que guarda. Los datos de salud son categoría especial RGPD y su exposición no tiene vuelta atrás.',
  },
  {
    id: 'carlos-password-policy',
    category: 'Contraseñas · Cuentas individuales (R3)',
    prompt:
      'Jorge, Sara, Andrés, Nuria, Iván, Raquel y Tomás cambian a cuentas individuales. ¿Qué contraseña cumple mejor los criterios MF0486 (A03/A13)?',
    options: [
      'Una corta con símbolos raros reutilizada del correo personal y apuntada en un pósit bajo el teclado',
      'Una frase larga y fácil de recordar (3 o 4 palabras), distinta de las demás, personal y guardada en un gestor de contraseñas (sin pósit)',
      'Dejar la contraseña de fábrica del equipo porque solo entran los fisioterapeutas',
      'Usar "FisiosMadrid2026" para los siete fisioterapeutas a la vez',
    ],
    correctIndex: 1,
    explanation:
      'A03/A13/R3: Mejor larga que complicada, distinta de otros sitios, personal (para trazabilidad y baja individual) y guardada en un gestor, nunca en un pósit.',
  },
];

// ---------------- ALMACÉN · dc-fisios, SAI, TERMO, COPIAS (R4, R6, R7, R8, R9) ----------------
export interface BackupAuditScenario {
  id: string;
  title: string;
  setup: string;
  complies: boolean;
  explanation: string;
}

export const SOFIA_BACKUP_SCENARIOS: BackupAuditScenario[] = [
  {
    id: 'bkp-viernes-vieja',
    title: 'Esquema A · La copia actual del viernes sin probar (R4)',
    setup:
      'Se hace una copia en un USB cada viernes al cerrar y nunca se ha probado a restaurar historias de prueba. Si srv-fisios falla un jueves por la tarde, se pierde casi una semana entera.',
    complies: false,
    explanation:
      'NO CUMPLE (R4 · A12): Marta pide no perder más de un día de historias (RPO ≤ 1 día) y agenda parada ≤ media mañana (RTO 2 h). Una copia semanal vieja y sin probar falla ambos requisitos.',
  },
  {
    id: 'bkp-usb-plugged',
    title: 'Esquema B · Disco USB enchufado 24/7 al servidor',
    setup:
      'Copia diaria automática a las 21:30 en un disco USB que se deja siempre enchufado a srv-fisios en el almacén para que nadie tenga que desconectarlo.',
    complies: false,
    explanation:
      'NO CUMPLE (A11 · R8): una copia conectada siempre al equipo se cifra con el ransomware, y si roban o se inunda el almacén (R7/R8) se pierden servidor y copia a la vez.',
  },
  {
    id: 'bkp-321-tested',
    title: 'Esquema C · Copia diaria cifrada 3-2-1 + soporte desconectado fuera + prueba de restauración (R4)',
    setup:
      'Copia diaria al cierre (RPO ≤ 1 día) en 2 soportes cifrados (LUKS/BitLocker): uno desconectado rotatorio custodiado fuera de la clínica y réplica externa. Se restauran historias de prueba validando vuelta en < 2 horas (media mañana).',
    complies: true,
    explanation:
      'CUMPLE (R4/R8 · A11/A12): cumple 3-2-1, tiene copia cifrada y desconectada frente a ransomware/robo, cumple el RPO de ≤ 1 día y demuestra el RTO de media mañana (2 h) con prueba real.',
  },
  {
    id: 'bkp-snapshots-only',
    title: 'Esquema D · Instantáneas (snapshots) dentro del mismo servidor',
    setup:
      'Se toman instantáneas diarias en el mismo disco de srv-fisios dentro del almacén, sin copias externas ni en otro soporte.',
    complies: false,
    explanation:
      'NO CUMPLE (A03/A11): una instantánea depende del disco base y vive en el mismo servidor. Si falla el disco, fuga el termo (R7) o entra ransomware, se pierde todo.',
  },
];

export const SOFIA_CONTINUITY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sofia-sai',
    category: 'R6 · Corte de luz en el almacén sin SAI',
    prompt:
      'En el almacén no hay SAI y un corte eléctrico apaga srv-fisios y dc-fisios de golpe. Según MF0486 (A11), ¿qué propiedades de la información protege instalar un SAI?',
    options: [
      'Solo Confidencialidad (C), porque cifra los cables de red',
      'Disponibilidad (D) y también Integridad (I), porque da minutos de batería para apagar ordenadamente sin corromper la base de datos de historias',
      'Solo Disponibilidad (D); un apagón brusco nunca daña la integridad de una base de datos',
      'Ninguna, porque el journaling de ext4 sustituye al SAI ante cualquier corte eléctrico',
    ],
    correctIndex: 1,
    explanation:
      'R6 · A11 (486.1.3): El SAI protege Disponibilidad (D) e Integridad (I), evitando cortes bruscos que corrompan MariaDB (agenda/historias) o dc-fisios.',
  },
  {
    id: 'sofia-physical-grub',
    category: 'R7 · Ubicación física (bajo ventana y junto al termo) y GRUB',
    prompt:
      'srv-fisios y dc-fisios están colocados en el almacén bajo una ventana y pegados al termo de agua, sin cerradura ni cifrado de disco. ¿Qué dos medidas prioritarias aplicas?',
    options: [
      'Dejarlos ahí porque las contraseñas de /etc/shadow impiden daños por agua y bloquean el arranque físico',
      'Sacarlos de bajo la ventana y lejos del termo (con detector de humo y extintor, R7) + cerrar el almacén y cifrar discos, porque el acceso físico y GRUB permiten cambiar contraseñas',
      'Poner un cubo debajo del termo y dejar los servidores en el suelo',
      'Conectar un USB FAT32 para detectar fugas de agua automáticamente',
    ],
    correctIndex: 1,
    explanation:
      'R7 · A03/A13: Reubicar lejos de agua/ventanas mitiga inundación/incendio (R7: puntuación 3 = Medio en escala A14). Además, sin seguridad física ni cifrado, cualquiera con acceso físico puede manipular GRUB.',
  },
  {
    id: 'sofia-windows-domain',
    category: 'dc-fisios · Dominio Windows y credenciales en caché',
    prompt:
      'dc-fisios es el controlador de dominio Windows de la clínica. Bloqueas allí la cuenta de la fisio que se fue (R5), pero alguien enciende un portátil que ella usó SIN red. ¿Qué ocurre por defecto?',
    options: [
      'Windows nunca permite entrar sin red a ningún usuario',
      'Gracias a las credenciales en caché, ese equipo aún puede dejar entrar sin red a las últimas cuentas que iniciaron sesión allí con su última contraseña (quien nunca entró en ese PC no puede)',
      'El portátil borra Windows al detectar que no hay controlador de dominio',
      'Solo puede entrar si tiene instalado Debian estable en paralelo',
    ],
    correctIndex: 1,
    explanation:
      'A11 (486.1.3): dc-fisios centraliza altas, bajas y políticas, pero las credenciales en caché permiten acceso offline en equipos ya usados por esa cuenta hasta que el PC vuelva a contactar con el dominio.',
  },
  {
    id: 'sofia-default-normative',
    category: 'R9 · Router, Wi-Fi pacientes, toma en sala de espera y Normativa',
    prompt:
      'El router tiene claves de fábrica, hay una sola Wi-Fi para personal y pacientes, una toma RJ45 activa en la sala de espera y Marta pregunta por ISO 27001 vs ENS. ¿Qué haces y qué respondes?',
    options: [
      'Cambiar claves de fábrica, crear Wi-Fi aislada de invitados/pacientes y desactivar la toma de sala de espera (R9). Explicar que ISO 27001 es voluntaria y el ENS (RD 311/2022) es obligatorio solo para el sector público y sistemas que le prestan servicio',
      'Dejar la misma Wi-Fi para todos y claves de fábrica; el ENS es obligatorio para todas las clínicas privadas',
      'ISO/IEC 27001 sustituye legalmente al ENS y hace invulnerable la red',
      'Dejar activa la toma RJ45 de la sala de espera para que los pacientes tengan mejor señal',
    ],
    correctIndex: 0,
    explanation:
      'R9 · A03/A11: Separar la red de pacientes, anular la toma expuesta y cambiar claves de fábrica cierra el acceso indebido a la LAN interna. ISO 27001 es voluntaria; ENS (RD 311/2022) aplica al sector público y proveedores.',
  },
];

// ---------------- ALMACÉN · srv-fisios: LOGS (R10), PUERTOS (TELNET/FTP/BD/SMB) ----------------
export const ELENA_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'elena-bind-ip',
    category: 'Sockets · 0.0.0.0 vs 127.0.0.1 (BD visible a toda la red)',
    prompt:
      'En srv-fisios, "sudo ss -tulpn" muestra MariaDB (historias clínicas) escuchando en 0.0.0.0:3306 y CUPS en 127.0.0.1:631. ¿Cuál es la diferencia de exposición?',
    options: [
      '0.0.0.0 solo acepta conexiones locales y 127.0.0.1 abre el puerto a toda la red',
      '0.0.0.0 escucha en todas las interfaces (cualquiera en la red, incluso desde la Wi-Fi única, alcanza la BD); 127.0.0.1 solo acepta conexiones del propio servidor',
      '0.0.0.0 significa que el servicio está apagado',
      'Ambas direcciones exponen el servicio a Internet por igual',
    ],
    correctIndex: 1,
    explanation:
      '0.0.0.0 (o [::] en IPv6) escucha en todas las IP del equipo. Si la app de gestión corre en el propio srv-fisios, la BD debe escuchar solo en 127.0.0.1 (y protegerse con cortafuegos local).',
  },
  {
    id: 'elena-risky-ports',
    category: 'Puertos críticos · Telnet (23), FTP (21), SMB (445) y RDP (3389)',
    prompt:
      'En srv-fisios aparecen abiertos Telnet (23), FTP (21) y SMB (445), y alguien sugirió abrir RDP (3389) para el teletrabajo de Elena. ¿Por qué son un riesgo crítico?',
    options: [
      'Porque 23 y 21 son solo para impresoras y 445/3389 son puertos HTTPS cifrados',
      'Telnet (23) y FTP (21) transmiten usuarios y contraseñas sin cifrar (se sustituyen por SSH/SFTP); SMB (445) y RDP (3389) son objetivos prioritarios de ransomware si quedan expuestos',
      'Porque ocupan mucha memoria RAM aunque estén cifrados',
      'Solo son peligrosos si el servidor usa ext4 en vez de FAT32',
    ],
    correctIndex: 1,
    explanation:
      'Ficha A11 / A08: Telnet y FTP van en texto claro (se deshabilitan con systemctl disable --now y se usa SSH). Los puertos 445 (SMB) y 3389 (RDP) nunca deben exponerse a Internet; Elena usa VPN.',
  },
  {
    id: 'elena-adm-group',
    category: 'Registros (R10) · Grupo adm',
    prompt:
      'Quieres que alguien pueda revisar los registros de auditoría (journalctl y /var/log/auth.log) en srv-fisios SIN darle permisos para cambiar la configuración del servidor. ¿A qué grupo de Debian lo añades?',
    options: ['Grupo sudo', 'Grupo shadow', 'Grupo adm', 'Grupo root'],
    correctIndex: 2,
    explanation:
      'En Debian y derivadas, el grupo adm permite leer los registros del sistema sin ser administrador (principio de mínimo privilegio).',
  },
  {
    id: 'elena-root-sudo',
    category: 'Bastionado (A13) · Bloquear root y usar sudo',
    prompt:
      'Al bastionar Debian en srv-fisios, se deja la contraseña de root en blanco (bloqueada, estado L) para administrar con sudo. ¿Qué doble ventaja aporta?',
    options: [
      'Elimina la cuenta root del sistema para que no exista UID 0',
      'Deja rastro en el registro de quién ejecutó cada orden (trazabilidad) y limita el daño de errores al aplicar mínimo privilegio',
      'Permite ejecutar cualquier orden sin escribir nunca ninguna contraseña',
      'Oculta el puerto 22 de SSH automáticamente',
    ],
    correctIndex: 1,
    explanation:
      'Con sudo cada técnico entra con su cuenta personal: queda registrado quién lanzó cada COMMAND y se trabaja como usuario normal salvo en acciones puntuales.',
  },
];

// ---------------- MARTA (DIRECCIÓN): P/D/C + 3-2-1 + EVITAR VS REDUCIR ----------------
export interface PdcItem {
  id: string;
  measure: string;
  answer: 'P' | 'D' | 'C';
  explanation: string;
}

export const DIRECTORA_PDC_ITEMS: PdcItem[] = [
  {
    id: 'pdc-1',
    measure: 'Cambiar contraseñas de fábrica del router (R9), parchear srv-fisios y activar cortafuegos',
    answer: 'P',
    explanation: 'Preventiva (P): actúa ANTES del incidente reduciendo la probabilidad.',
  },
  {
    id: 'pdc-2',
    measure: 'Comprobar huella SHA-256 y activar/revisar registros en PC de Elena y srv-fisios (R10)',
    answer: 'D',
    explanation: 'De Detección (D): avisa durante o después de que algo ha pasado o cambiado.',
  },
  {
    id: 'pdc-3',
    measure: 'Restaurar historias clínicas desde copia diaria desconectada y probada (R4)',
    answer: 'C',
    explanation: 'Correctiva (C): actúa DESPUÉS del incidente para reducir el impacto y recuperarse.',
  },
  {
    id: 'pdc-4',
    measure: 'Formar a las 11 personas contra correos trampa (R2) y separar cuentas de Lucía y Pablo (R3)',
    answer: 'P',
    explanation: 'Preventiva (P): reduce la probabilidad de que un ataque o error humano tenga éxito.',
  },
  {
    id: 'pdc-5',
    measure: 'Detector de humo/humedad en el almacén junto a srv-fisios y dc-fisios (R7)',
    answer: 'D',
    explanation: 'De Detección (D): detecta el evento a tiempo para poder reaccionar.',
  },
  {
    id: 'pdc-6',
    measure: 'Usar el extintor y ejecutar el plan de recuperación de agenda (< media mañana)',
    answer: 'C',
    explanation: 'Correctiva (C): mitiga el daño una vez que el incidente ya ha ocurrido.',
  },
];

export const DIRECTORA_STRATEGY_QUESTIONS: QuizQuestion[] = [
  {
    id: 'dir-321',
    category: 'R4 / R8 · Regla 3-2-1 contra Ransomware',
    prompt:
      '¿Qué combinación sustituye correctamente la copia vieja del viernes y cumple la regla 3-2-1 reforzada contra ransomware en Clínica Fisios?',
    options: [
      '3 copias en el mismo disco duro conectadas siempre por USB para que se actualicen solas',
      '3 copias contando el original, en 2 soportes distintos, 1 fuera de la clínica, cifradas, con al menos una desconectada y probada restaurando historias',
      'Guardar 1 copia en la carpeta compartida «Todo» (777) y pagar el rescate si cifra',
      'Hacer 3 instantáneas (snapshots) en el mismo servidor del almacén sin probarlas',
    ],
    correctIndex: 1,
    explanation:
      'Regla 3-2-1: 3 copias (contando el original), 2 soportes distintos, 1 fuera de la clínica; además cifrada (R8), desconectada (contra ransomware) y probada restaurando (R4).',
  },
  {
    id: 'dir-avoid-reduce',
    category: 'Tratamiento del riesgo · Evitar vs Reducir',
    prompt:
      'En srv-fisios desinstalas por completo Telnet (23) y FTP (21) porque nadie los necesita, mientras que en el servicio de agenda aplicas actualizaciones y cortafuegos. ¿Qué tratamiento es cada uno?',
    options: [
      'Quitar Telnet y FTP = Evitar el riesgo; actualizar y poner cortafuegos a la agenda = Reducir el riesgo',
      'Quitar Telnet = Transferir el riesgo; actualizar = Aceptar el riesgo',
      'Ambas acciones son Evitar el riesgo porque reducen la probabilidad a cero',
      'Quitar Telnet = Reducir el riesgo; contratar un seguro = Evitar el riesgo',
    ],
    correctIndex: 0,
    explanation:
      'Si eliminas lo que crea el riesgo (Telnet/FTP) y deja de existir, es EVITAR. Si el servicio sigue ahí (agenda) pero protegido con salvaguardas, es REDUCIR.',
  },
];

// ---------------- EXAMEN FINAL MF0486 (15 PREGUNTAS) ----------------
export interface ExamQuestion {
  id: number;
  block: 'A03-A04' | 'N1' | 'N2' | 'N3-N4' | 'A11-A14';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const FINAL_EXAM_QUESTIONS: ExamQuestion[] = [
  {
    id: 1,
    block: 'A03-A04',
    question:
      'En VirtualBox, ¿qué significa ver una tortuga verde en el icono del procesador de una máquina virtual?',
    options: [
      'Que la VM está en modo de bajo consumo',
      'Que el anfitrión ya ejecuta otro hipervisor (como Hyper-V) y VirtualBox pasa por él, ralentizando las VM',
      'Que la tarjeta de red está en modo Red NAT',
      'Que la VM tiene una instantánea pendiente de borrar',
    ],
    correctIndex: 1,
    explanation:
      'La tortuga verde avisa de virtualización anidada sobre otro hipervisor del anfitrión (ej. Hyper-V en Windows), haciendo las VM mucho más lentas.',
  },
  {
    id: 2,
    block: 'A03-A04',
    question:
      '¿Qué propiedad de la seguridad protege comprobar la huella SHA-256 de una imagen descargada y por qué debe llegar por otro camino?',
    options: [
      'Confidencialidad; llega por otro camino para cifrar la descarga',
      'Integridad; porque quien altera el fichero también podría alterar una huella que viaje junto a él',
      'Disponibilidad; porque recupera el fichero si se corrompe',
      'Integridad; aunque basta con comparar los 4 primeros caracteres contra un atacante',
    ],
    correctIndex: 1,
    explanation:
      'El hash SHA-256 (64 caracteres hex) detecta cambios (integridad). La huella oficial debe obtenerse aparte y compararse entera contra modificaciones intencionadas.',
  },
  {
    id: 3,
    block: 'A03-A04',
    question: '¿Cuál es la diferencia clave entre NAT y Red NAT en VirtualBox?',
    options: [
      'NAT no sale a Internet y Red NAT sí',
      'En NAT cada VM sale a Internet sola y no ve a las demás VM; en Red NAT comparten red privada, se ven entre sí y salen a Internet',
      'Red NAT sustituye a un cortafuegos y bloquea todo tráfico saliente',
      'En Red NAT las VM no pueden usar DHCP',
    ],
    correctIndex: 1,
    explanation:
      'En Red NAT las VM comparten una red privada dentro del anfitrión y se comunican entre sí además de salir a Internet.',
  },
  {
    id: 4,
    block: 'N1',
    question:
      '¿Qué ocurre en la terminal de Linux al pulsar Ctrl+C y cómo se sale de "man" o "less"?',
    options: [
      'Ctrl+C copia texto; de man se sale con Ctrl+X',
      'Ctrl+C interrumpe la orden en marcha (no copia); de man y less se sale pulsando la tecla q',
      'Ctrl+C cierra la terminal completa; de less se sale con Tab',
      'Ctrl+C borra el fichero ~/.bash_history',
    ],
    correctIndex: 1,
    explanation:
      'En la terminal Linux, Ctrl+C corta la orden en curso. Tanto less como man se cierran con q (Ctrl+X es para nano).',
  },
  {
    id: 5,
    block: 'N1',
    question:
      '¿Qué diferencia hay entre redirigir con ">" y con ">>" en Bash, y qué riesgo tiene escribir contraseñas dentro de una orden?',
    options: [
      '">" añade al final y ">>" sobrescribe; Bash nunca guarda historial',
      '">" sustituye el fichero entero sin preguntar y ">>" añade al final; una contraseña en una orden queda guardada en ~/.bash_history',
      'Ambos hacen lo mismo; ~/.bash_history se cifra siempre',
      '">>" borra el fichero sin papelera',
    ],
    correctIndex: 1,
    explanation:
      '> sobrescribe el archivo y >> añade al final. Las órdenes se almacenan en texto claro en ~/.bash_history.',
  },
  {
    id: 6,
    block: 'N1',
    question:
      'Si copias historias clínicas con permisos restringidos de ext4 al USB de copias (R8) formateado en FAT32 o exFAT, ¿qué sucede con sus permisos?',
    options: [
      'exFAT los conserva porque es más moderno que FAT32',
      'Se pierden, porque ni FAT32 ni exFAT guardan dueño ni permisos; si necesitas confidencialidad en un USB hay que cifrar (LUKS/BitLocker) y custodiarlo',
      'El disco aplica automáticamente permisos NTFS en Linux',
      'Solo se pierden si el fichero supera los 4 GB',
    ],
    correctIndex: 1,
    explanation:
      'FAT32 y exFAT no almacenan dueño ni permisos. Además, los permisos solo los aplica el SO en marcha; para proteger datos en un USB hay que cifrarlos y custodiarlo.',
  },
  {
    id: 7,
    block: 'N2',
    question:
      'Un fichero tiene permisos "-rw-r-----" (640), dueño "marta" y grupo "fisios". ¿Qué significa exactamente?',
    options: [
      'Todos los usuarios pueden leerlo',
      'marta puede leer y escribir; los miembros de fisios solo leer; los demás no tienen ningún permiso',
      'marta puede ejecutarlo; fisios puede borrarlo',
      'Es una carpeta accesible solo por root',
    ],
    correctIndex: 1,
    explanation:
      '6 = rw- (dueño), 4 = r-- (grupo), 0 = --- (otros). El guion inicial indica que es un fichero normal.',
  },
  {
    id: 8,
    block: 'N2',
    question:
      'Un fichero tiene permisos "----rwxrwx", dueño "lucia" y grupo "recepcion". Si "lucia" pertenece al grupo "recepcion", ¿puede leer el fichero?',
    options: [
      'Sí, por pertenecer al grupo recepcion',
      'No, porque al ser la dueña se le aplica únicamente el juego del dueño (---)',
      'Sí, porque los permisos del grupo y otros se suman',
      'Solo si usa sudo -l',
    ],
    correctIndex: 1,
    explanation:
      'Regla de un solo juego: si eres el dueño, Linux solo comprueba el primer bloque de tres letras.',
  },
  {
    id: 9,
    block: 'N2',
    question:
      '¿Por qué NUNCA se debe ejecutar "sudo usermod -G fisios pablo" olvidando la opción "-a"?',
    options: [
      'Porque borra la carpeta /home/pablo',
      'Porque sin -a sobrescribe la lista completa de grupos adicionales y saca a pablo de todos los demás grupos (como recepcion o adm)',
      'Porque bloquea la contraseña de pablo con estado L',
      'Porque cambia el UID de pablo a 0',
    ],
    correctIndex: 1,
    explanation:
      '-G sin -a reemplaza todos los grupos adicionales del usuario sin pedir confirmación. Siempre se usa usermod -aG grupo usuario.',
  },
  {
    id: 10,
    block: 'N2',
    question:
      '¿Qué hace "sudo usermod -L laura" para cerrar la cuenta de la fisio que se fue (R5), y qué herramienta añade permisos puntuales sin cambiar dueño/grupo?',
    options: [
      'Borra su carpeta personal; chmod',
      'Bloquea su contraseña conservando sus ficheros (complementar con -e 1 para SSH); setfacl (consultable con getfacl)',
      'Caduca la contraseña para que la cambie al entrar; chown',
      'La añade al grupo shadow; deluser',
    ],
    correctIndex: 1,
    explanation:
      'usermod -L bloquea la contraseña sin borrar archivos (y -e 1 caduca la cuenta entera). setfacl/getfacl gestionan entradas ACL específicas.',
  },
  {
    id: 11,
    block: 'N3-N4',
    question:
      'Un servicio en srv-fisios muestra en systemctl status: "Loaded: ... disabled" y "Active: active (running)". ¿Qué pasará al reiniciar el servidor?',
    options: [
      'Arrancará automáticamente porque ahora está activo',
      'NO arrancará al encender porque está disabled (activo y habilitado son independientes)',
      'Impedirá que arranque GRUB',
      'Solo arrancará si se ejecuta journalctl -f',
    ],
    correctIndex: 1,
    explanation:
      'Active indica si corre ahora; enabled/disabled indica si arranca al encender. Para cerrar Telnet, FTP o SMB ahora y al arranque se usa sudo systemctl disable --now.',
  },
  {
    id: 12,
    block: 'N3-N4',
    question:
      '¿Para qué sirve ejecutar "sudo ss -tulpn" en srv-fisios (donde detectamos Telnet 23, FTP 21, MariaDB 3306 y SMB 445)?',
    options: [
      'Para formatear las particiones ext4 del disco',
      'Para listar los puertos TCP y UDP en escucha en formato numérico junto con el programa y PID que los abre',
      'Para cambiar la dirección IP fija del servidor',
      'Para escanear puertos de equipos ajenos en Internet',
    ],
    correctIndex: 1,
    explanation:
      'ss -tulpn muestra sockets TCP (-t) y UDP (-u) en escucha (-l), con números (-n) y proceso/PID (-p, que requiere sudo para ver procesos de otros usuarios).',
  },
  {
    id: 13,
    block: 'N3-N4',
    question:
      '¿Cuál es la diferencia entre "lsblk" frente a "df -hT /" y qué limitación tiene abrir una sesión con "sudo -i" respecto a los registros (R10)?',
    options: [
      'lsblk lista discos y particiones; df -hT / muestra tipo de sistema de ficheros y espacio en /; con sudo -i el log apunta que se abrió sesión pero NO cada orden escrita dentro',
      'lsblk borra particiones; df -hT / cifra el disco; sudo -i registra cada tecla pulsada',
      'Ambos muestran puertos de red; sudo -i solo funciona con el grupo adm',
      'df -hT / muestra el historial de Bash',
    ],
    correctIndex: 0,
    explanation:
      'lsblk muestra discos/particiones y df -hT / muestra tipo (ext4) y uso. sudo -i abre shell de root y crea un punto ciego en la auditoría de órdenes.',
  },
  {
    id: 14,
    block: 'A11-A14',
    question:
      'En el análisis de impacto (BIA) de Clínica Fisios, si la agenda pide RTO de 2 horas (media mañana), las historias 4 horas y la facturación 1 día, ¿qué RTO hereda srv-fisios?',
    options: [
      '1 día (el más largo)',
      '2 horas (el requisito más exigente / más corto de los procesos a los que da servicio)',
      'El promedio: 10 horas',
      'RTO = 0 siempre',
    ],
    correctIndex: 1,
    explanation:
      'Regla BIA (A12): cada sistema hereda de forma independiente el RTO y el RPO más exigentes (más cortos) de entre los procesos que soporta.',
  },
  {
    id: 15,
    block: 'A11-A14',
    question:
      'Sobre la escala A14 (donde R7 = 3 es Medio), el riesgo residual y la normativa (ISO/IEC 27001 y ENS), ¿qué afirmación es correcta?',
    options: [
      'Con los 2.000 € el riesgo residual llega siempre a cero absoluto',
      'El riesgo residual nunca es cero y lo acepta Dirección por escrito; ISO 27001 es voluntaria y el ENS (RD 311/2022) es obligatorio para el sector público y sistemas con los que una privada le presta servicios',
      'El ENS sustituye a la ISO 27001 en todas las clínicas privadas',
      'Contratar un seguro transfiere también la responsabilidad legal ante el RGPD',
    ],
    correctIndex: 1,
    explanation:
      'La seguridad absoluta no existe (riesgo residual > 0). En escala A14, 1-2 es Bajo, 3-4 Medio y 6-9 Alto. ISO 27001 es voluntaria; ENS (RD 311/2022) aplica al sector público y proveedores.',
  },
];
