const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const STAFF_USER = process.env.STAFF_USER || 'admin';
const STAFF_PASS = process.env.STAFF_PASS || '1234';

// Clés / codes valides
const validKeys = new Set([
  'AZAZ-1212',
  'K7M3-P9X2', 'R4N8-W6T5', 'B2Y9-H5C7', 'V8Q3-L4M6', 'Z5T7-N2K9',
  'D9X4-J8R3', 'F3C6-W7P4', 'M6L2-Y9H8', 'X8B5-Q3V7', 'N4K9-T6D2',
  'P7W3-R5M8', 'Y2H8-C4X6', 'Q9V5-J3L7', 'T6D2-B8N4', 'W3F9-K7P5',
  'H5M4-Y2R8', 'C8X7-V6T3', 'L2N6-Q9D5', 'J4R8-W3B7', 'K9P5-H7Y2'
]);

// Rapports reçus en mémoire
const scansByCode = new Map();

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

function cleanCode(raw = '') {
  return String(raw).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

function formatCode(c) {
  return c.length === 8 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

function makeKey() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let out = '';
  for (let i = 0; i < 8; i++) out += chars[bytes[i] % chars.length];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}

// Page principale
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Test santé Render
app.get('/api/health', (req, res) => {
  res.json({ ok: true, scans: scansByCode.size, keys: validKeys.size });
});

// Connexion staff
app.post('/api/staff-login', (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  if (username !== STAFF_USER || password !== STAFF_PASS) {
    return res.status(401).json({ ok: false, error: 'Identifiant ou mot de passe incorrect.' });
  }
  return res.json({ ok: true, username });
});

// Vérification de code / clé (GET ou POST)
function verifyCodeHandler(req, res) {
  const raw = req.body?.code || req.body?.key || req.query?.code || req.query?.key || '';
  const c = cleanCode(raw);
  const f = formatCode(c);
  if (!c || (!validKeys.has(c) && !validKeys.has(f))) {
    return res.status(403).json({ ok: false, valid: false, error: 'Code invalide.' });
  }
  return res.json({ ok: true, valid: true, code: f });
}

app.post('/api/verify-key', verifyCodeHandler);
app.get('/api/verify-key', verifyCodeHandler);
app.post('/api/check', verifyCodeHandler);
app.get('/api/check', verifyCodeHandler);

// Réception d'un rapport depuis le scanner
function uploadScanHandler(req, res) {
  const body = req.body || {};
  const c = cleanCode(body.code || body.key || body.scanCode || '');
  if (!c) {
    return res.status(400).json({ ok: false, error: 'Code manquant.' });
  }

  const f = formatCode(c);
  const scan = {
    isDemo: false,
    code: f,
    receivedAt: Date.now(),
    verdict: body.verdict || 'PROPRE',
    counts: body.counts || { high: 0, med: 0, low: 0 },
    meta: body.meta || {},
    data: body.data || body,
    reportText: body.reportText || body.rawText || JSON.stringify(body, null, 2)
  };

  scansByCode.set(c, scan);
  return res.json({ ok: true, code: f });
}

app.post('/api/scan', uploadScanHandler);
app.post('/api/upload-scan', uploadScanHandler);
app.post('/api/report', uploadScanHandler);

// Chargement d'un rapport sur le panel
app.get('/api/scan/:code', (req, res) => {
  const c = cleanCode(req.params.code);
  const scan = scansByCode.get(c);
  if (!scan) {
    return res.status(404).json({ ok: false, error: `Aucun rapport trouvé pour ${formatCode(c)}.` });
  }
  return res.json({ ok: true, scan });
});

// Génération de nouvelles clés
app.post('/api/keys/generate', (req, res) => {
  const count = Math.min(Math.max(Number(req.body?.count || 20), 1), 100);
  const keys = [];
  while (keys.length < count) {
    const k = makeKey();
    const c = cleanCode(k);
    if (!validKeys.has(c)) {
      validKeys.add(k);
      validKeys.add(c);
      keys.push(k);
    }
  }
  return res.json({ ok: true, count: keys.length, keys });
});

// Liste des clés actives
app.get('/api/keys', (req, res) => {
  const formattedOnly = Array.from(validKeys).filter(k => k.includes('-'));
  res.json({ ok: true, count: formattedOnly.length, keys: formattedOnly });
});

// Fallback HTML
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Serveur actif sur le port ${PORT}`);
});
