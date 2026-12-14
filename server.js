const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const STAFF_USER = process.env.STAFF_USER || 'admin';
const STAFF_PASS = process.env.STAFF_PASS || '1234';

const DISCORD_WEBHOOK_URL =
  process.env.DISCORD_WEBHOOK_URL ||
  'https://discord.com/api/webhooks/1580297811927240704/xsI3I4x4ZjCWJhxoUS1FKuXfaEH9C9IF6l650R8hfM6C8MqvAoFVvH5UkvkugwbWhTxK';

const KEYS = new Set([
  'AAWQ1211',
  'ASAS-1212', 'ASAS1212',
  'AZAZ-1212', 'AZAZ1212',
  'K7M3-P9X2', 'R4N8-W6T5', 'B2Y9-H5C7', 'V8Q3-L4M6', 'Z5T7-N2K9',
  'D9X4-J8R3', 'F3C6-W7P4', 'M6L2-Y9H8', 'X8B5-Q3V7', 'N4K9-T6D2',
  'P7W3-R5M8', 'Y2H8-C4X6', 'Q9V5-J3L7', 'T6D2-B8N4', 'W3F9-K7P5',
  'H5M4-Y2R8', 'C8X7-V6T3', 'L2N6-Q9D5', 'J4R8-W3B7', 'K9P5-H7Y2'
]);

const scans = {};

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

function cleanCode(raw = '') {
  return String(raw).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

function formatCode(c) {
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

async function notifyDiscord(scan) {
  if (!DISCORD_WEBHOOK_URL) return;

  const pc = scan.data?.info?.pc || scan.meta?.pc || 'PC inconnu';
  const user = scan.data?.info?.user || scan.meta?.user || 'Inconnu';
  const verdict = scan.verdict || 'ANALYSE';

  const payload = {
    username: 'SCAN PC Bot',
    embeds: [
      {
        title: `Rapport reçu — ${scan.code}`,
        color: verdict.toUpperCase().includes('SUSPECT') ? 0xef4444 : 0x22c55e,
        fields: [
          { name: 'Code', value: `\`${scan.code}\``, inline: true },
          { name: 'Verdict', value: `**${verdict}**`, inline: true },
          { name: 'PC / Session', value: `${pc} (${user})`, inline: false }
        ],
        description: 'Panel : https://scan-api-d2ij.onrender.com/',
        timestamp: new Date().toISOString()
      }
    ]
  };

  try {
    await fetch(DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (err) {
    console.error('Erreur webhook Discord :', err.message);
  }
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/staff-login', (req, res) => {
  const { username, password } = req.body || {};
  if (username === STAFF_USER && password === STAFF_PASS) {
    return res.json({ ok: true, username });
  }
  return res.status(401).json({ ok: false, error: 'Identifiants invalides' });
});

function verifyHandler(req, res) {
  const raw = String(req.body?.code || req.body?.key || req.query?.code || req.query?.key || '').trim().toUpperCase();
  const c = cleanCode(raw);
  const f = formatCode(c);
  const valid = c.length >= 6 && (KEYS.has(raw) || KEYS.has(c) || KEYS.has(f));
  if (!valid) {
    return res.status(403).json({ ok: false, valid: false, error: 'Code invalide' });
  }
  return res.json({ ok: true, valid: true, code: f });
}

app.post('/api/verify-key', verifyHandler);
app.get('/api/verify-key', verifyHandler);
app.post('/api/check', verifyHandler);
app.get('/api/check', verifyHandler);

async function uploadHandler(req, res) {
  const body = req.body || {};
  const rawCode = String(body.code || body.key || body.scanCode || '').trim().toUpperCase();
  const c = cleanCode(rawCode);
  if (!c) {
    return res.status(400).json({ ok: false, error: 'Code manquant' });
  }

  const f = formatCode(c);
  const scan = {
    code: f,
    receivedAt: Date.now(),
    verdict: body.verdict || 'ANALYSE',
    reportText: body.reportText || body.rawText || JSON.stringify(body, null, 2),
    data: body.data || body
  };

  scans[c] = scan;
  await notifyDiscord(scan);
  return res.json({ ok: true, code: f });
}

app.post('/api/scan', uploadHandler);
app.post('/api/upload-scan', uploadHandler);
app.post('/api/report', uploadHandler);

app.get('/api/scan/:code', (req, res) => {
  const c = cleanCode(req.params.code);
  if (!scans[c]) {
    return res.status(404).json({ ok: false, error: 'Aucun rapport pour ce code' });
  }
  return res.json({ ok: true, scan: scans[c] });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('Serveur démarré sur le port', PORT);
});
