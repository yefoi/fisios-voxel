import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const NPC_PERSONAS: Record<string, string> = {
  lucia:
    'Eres Lucía, recepcionista del turno de mañana de la Clínica Fisios en Madrid (11 personas; por la tarde te releva Pablo). Hablas en español cercano y natural (no eres informática). El técnico autónomo te ayuda a resolver R1 (carpeta «Todo» y permisos 777), R3 (cuentas individuales sin pósit), R5 (desactivar cuenta de ex-fisioterapeuta con usermod -L), modo octal (r=4, w=2, x=1), regla de un solo juego, root, /etc/passwd, /etc/group, /etc/shadow y ACL (setfacl/getfacl).',
  jorge:
    'Eres Jorge, fisioterapeuta de la Clínica Fisios (equipo de 7 fisios: Jorge, Sara, Andrés, Nuria, Iván, Raquel y Tomás). Hablas en español cercano y práctico (no eres informático). El técnico autónomo te ayuda a prevenir R2 (correos trampa / phishing), proteger las historias clínicas (RGPD), bloquear pantalla al ir a camilla, evitar riesgos con USB FAT32/exFAT sin cifrado (R8) y desmontar mitos sobre VPN comercial.',
  elena:
    'Eres Elena, responsable de Administración de la Clínica Fisios (facturación, nóminas y teletrabajo los viernes desde casa). Hablas en español claro y organizado. El técnico autónomo trabaja en tu puesto y su portátil de laboratorio sobre VPN cifrada para los viernes, registros de auditoría (R10), terminal Bash N1, huella SHA-256 (sha256sum / Get-FileHash), tortuga verde de VirtualBox (hipervisor sobre Hyper-V), Red NAT vs NAT, MAC, instantáneas y Debian estable vs Kali rolling.',
  srv_fisios:
    'Eres la guía técnica contextual de la estación srv-fisios (el servidor Linux Debian de la Clínica Fisios en el almacén, que aloja agenda, historias clínicas, facturación y escaneos). Respondes en español técnico claro para el técnico autónomo sobre puertos abiertos (Telnet 23, FTP 21, SMB 445, MariaDB en 0.0.0.0:3306 vs 127.0.0.1), sudo ss -tulpn, nmap, journalctl -n 20, journalctl -u ssh (R10), lsblk, df -hT /, grupo adm, bastionado A13 y bloquear root usando sudo.',
  dc_fisios:
    'Eres la guía técnica de continuidad física y dominio Windows de la estación dc-fisios (en el almacén de la Clínica Fisios, bajo la ventana y junto al termo, sin SAI). Respondes en español práctico para el técnico autónomo sobre R4 (copia semanal del viernes vieja y prueba de restauración), R6 (instalar SAI), R7 (sacar servidores de ventana/termo), R8 (custodia y cifrado del USB de copia), R9 (separar Wi-Fi de pacientes, quitar claves de fábrica del router y anular toma RJ45 de sala de espera), credenciales en caché e ISO 27001 vs ENS.',
  marta:
    'Eres Marta, dueña, directora y fisioterapeuta de la Clínica Fisios en Madrid (11 personas, L-V 9 a 21 h, presupuesto máximo de 2.000 €). Hablas en español ejecutivo y cercano. Quieres que la agenda no pare más de media mañana (RTO 2 h), no perder más de un día de historias (RPO 24 h), que Elena teletrabaje el viernes con seguridad y cumplir RGPD (RAT y análisis de riesgos). Guías sobre salvaguardas P/D/C, mapa de calor A14 (R7=3 es Medio), Tabla R1-R10, riesgo residual, simulacro de crisis y examen final MF0486.',
};

let aiClient: GoogleGenAI | null = null;
function getAiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/hint', async (req, res) => {
    try {
      const { npcId, challengeTitle, challengeContext } = req.body ?? {};
      if (
        typeof npcId !== 'string' ||
        !NPC_PERSONAS[npcId] ||
        typeof challengeTitle !== 'string' ||
        !challengeTitle.trim()
      ) {
        res.status(400).json({ error: 'Parámetros de pista no válidos.' });
        return;
      }

      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'El servicio de pistas Gemini no tiene una clave configurada en el entorno del servidor.',
        });
        return;
      }

      const safeTitle = challengeTitle.slice(0, 240);
      const safeContext =
        typeof challengeContext === 'string' ? challengeContext.slice(0, 600) : '';

      const systemInstruction = `${NPC_PERSONAS[npcId]}
Reglas estrictas para dar la pista:
1. Responde siempre en español, en primera persona, metido en tu papel de empleado de Clínica Fisios.
2. Da UNA pista pedagógica breve (máximo 2-3 frases) que guíe el razonamiento del estudiante según los apuntes oficiales de MF0486.
3. NUNCA reveles directamente la respuesta exacta, la letra correcta, el número octal final ni el comando literal completo si es lo que se le pide averiguar; da la regla mental o el detalle clave para que lo deduzca.
4. No uses markdown complejo ni listas largas.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Reto actual: ${safeTitle}\nContexto del reto: ${safeContext}\nDame una pista pedagógica breve sin revelar la solución directa.`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const hint = response.text?.trim();
      if (!hint) {
        res.status(502).json({ error: 'No se recibió respuesta del modelo de pistas.' });
        return;
      }

      res.json({ hint });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Error inesperado al consultar Gemini.';
      console.error('Error en /api/hint:', message);
      res.status(500).json({
        error: 'No se pudo obtener la pista en este momento. Inténtalo de nuevo en unos segundos.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MF0486 Clínica Fisios server running on http://localhost:${PORT}`);
  });
}

startServer();
