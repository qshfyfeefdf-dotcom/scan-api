const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// =========================================================================
// CONFIGURATION PAYPAL
// =========================================================================
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
const PAYPAL_MODE = process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox';
const PAYPAL_API_BASE = PAYPAL_MODE === 'live'
  ? 'https://api-m.paypal.com'
  : 'https://api-m.sandbox.paypal.com';

const PLANS = {
  starter:  { name: 'Starter (1 Mois)',           price: '9.99',  currency: 'EUR', days: 30 },
  pro:      { name: 'Serveur RP (3 Mois)',         price: '24.99', currency: 'EUR', days: 90 },
  lifetime: { name: 'Lifetime / Network (À vie)',  price: '49.99', currency: 'EUR', days: 36500 }
};

// =========================================================================
// STOCKAGE + CLÉS INITIALES GARANTIES
// =========================================================================
const DB_FILE = path.join(__dirname, 'store.json');

const SEED_KEYS = [
  'SCAN-TEST-2026-DEMO',
  'PRO-STAFF-2026-VIP1',
  'LIFE-ADMIN-2026-FULL'
];

function normalizeKey(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function normalizeUser(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase();
}

function loadStore() {
  let parsed = {};
  try {
    if (fs.existsSync(DB_FILE)) {
      parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) || {};
    }
  } catch (_) {
    parsed = {};
  }

  const store = {
    keys: parsed.keys || {},
    users: parsed.users || {},
    sessions: parsed.sessions || {},
    orders: parsed.orders || {},
    scans: parsed.scans || {}
  };

  // Garantit que les clés de démarrage existent toujours
  let mutated = false;
  for (const k of SEED_KEYS) {
    if (!store.keys[k]) {
      store.keys[k] = {
        key: k,
        planId: k.startsWith('LIFE') ? 'lifetime' : k.startsWith('PRO') ? 'pro' : 'starter',
        payerEmail: 'seed@scanpc.local',
        orderId: `SEED-${k}`,
        clientUuid: null,
        ownerUsername: null,
        createdAt: Date.now(),
        expiresAt: Date.now() + 36500 * 86400000
      };
      mutated = true;
    }
  }

  if (mutated) {
    saveStore(store);
  }

  return store;
}

function saveStore(store) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch (_) {}
}

function generateLicenseKey(planId = 'pro') {
  const prefix = planId === 'lifetime' ? 'LIFE' : planId === 'pro' ? 'PRO' : 'SCAN';
  const p1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const p2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const p3 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${p1}-${p2}-${p3}`;
}

function hashPassword(pwd) {
  return crypto.createHash('sha256').update(String(pwd)).digest('hex');
}

function createSessionRecord(store, username, key, clientUuid) {
  const token = crypto.randomUUID();
  const sessionUuid = crypto.randomUUID();
  store.sessions[token] = {
    token,
    username,
    key,
    sessionUuid,
    clientUuid: clientUuid || null,
    createdAt: Date.now()
  };
  saveStore(store);
  return { token, sessionUuid };
}

function requireAuth(req, res, next) {
  const token = String(req.headers['x-auth-token'] || '').trim();
  const sessionUuid = String(req.headers['x-session-uuid'] || '').trim();

  if (!token) {
    return res.status(401).json({ ok: false, error: 'Token manquant. Veuillez vous connecter.' });
  }

  const store = loadStore();
  const session = store.sessions[token];
  if (!session) {
    return res.status(401).json({ ok: false, error: 'Session expirée ou invalide.' });
  }

  if (sessionUuid && session.sessionUuid && sessionUuid !== session.sessionUuid) {
    return res.status(403).json({ ok: false, error: 'UUID de session invalide.' });
  }

  const keyObj = store.keys[session.key];
  if (!keyObj || Date.now() > keyObj.expiresAt) {
    return res.status(403).json({ ok: false, error: 'Clé expirée ou introuvable.' });
  }

  req.session = session;
  req.keyObj = keyObj;
  next();
}

// =========================================================================
// API PAYPAL
// =========================================================================
async function getPaypalAccessToken() {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error('PAYPAL_CLIENT_ID ou PAYPAL_CLIENT_SECRET manquant sur le serveur.');
  }
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  const res = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error('Échec d’authentification avec l’API PayPal.');
  }
  return data.access_token;
}

app.get('/api/paypal/config', (req, res) => {
  if (!PAYPAL_CLIENT_ID) {
    return res.status(500).json({ ok: false, error: 'PayPal non configuré sur le serveur.' });
  }
  res.json({ ok: true, clientId: PAYPAL_CLIENT_ID, currency: 'EUR', mode: PAYPAL_MODE });
});

app.post('/api/paypal/create-order', async (req, res) => {
  try {
    const { planId, clientUuid } = req.body || {};
    const plan = PLANS[planId];
    if (!plan) return res.status(400).json({ ok: false, error: 'Offre invalide.' });

    const accessToken = await getPaypalAccessToken();
    const orderRes = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          description: `SCAN PC - ${plan.name}`,
          custom_id: `${planId}:${clientUuid || 'web'}`,
          amount: {
            currency_code: plan.currency,
            value: plan.price
          }
        }]
      })
    });
    const orderData = await orderRes.json();
    if (!orderRes.ok || !orderData.id) {
      return res.status(502).json({ ok: false, error: 'Impossible de créer la commande PayPal.' });
    }
    res.json({ ok: true, orderId: orderData.id });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/api/paypal/capture-order', async (req, res) => {
  try {
    const { orderId, planId, clientUuid } = req.body || {};
    if (!orderId) return res.status(400).json({ ok: false, error: 'orderId manquant.' });

    const store = loadStore();
    if (store.orders[orderId]) {
      return res.json({ ok: true, key: store.orders[orderId].key, alreadyCaptured: true });
    }

    const accessToken = await getPaypalAccessToken();
    const capRes = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });
    const capData = await capRes.json();
    if (!capRes.ok || capData.status !== 'COMPLETED') {
      return res.status(400).json({ ok: false, error: 'Le paiement PayPal n’a pas été complété.' });
    }

    const plan = PLANS[planId] || PLANS.pro;
    const key = generateLicenseKey(planId);
    const payerEmail = capData.payer?.email_address || '';

    store.keys[key] = {
      key,
      planId: planId || 'pro',
      payerEmail,
      orderId,
      clientUuid: clientUuid || null,
      ownerUsername: null,
      createdAt: Date.now(),
      expiresAt: Date.now() + plan.days * 86400000
    };
    store.orders[orderId] = { key, createdAt: Date.now(), payerEmail };
    saveStore(store);

    return res.json({ ok: true, key, payerEmail });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
});

// =========================================================================
// CRÉATION DE COMPTE, CONNEXION & VÉRIFICATION (CLÉS + UUID)
// =========================================================================
app.post('/api/register', (req, res) => {
  const { username, password, key, clientUuid } = req.body || {};
  const cleanUser = normalizeUser(username);
  const cleanPass = String(password || '');
  const cleanKey = normalizeKey(key);

  if (!cleanUser || !cleanPass || !cleanKey) {
    return res.status(400).json({ ok: false, error: 'Identifiant, mot de passe et clé sont requis.' });
  }

  const store = loadStore();
  if (store.users[cleanUser]) {
    return res.status(409).json({ ok: false, error: 'Cet identifiant existe déjà. Cliquez sur Connexion.' });
  }

  const keyObj = store.keys[cleanKey];
  if (!keyObj) {
    return res.status(403).json({
      ok: false,
      error: `Clé "${cleanKey}" introuvable. Utilisez une clé achetée ou une clé valide (ex: SCAN-TEST-2026-DEMO).`
    });
  }

  if (Date.now() > keyObj.expiresAt) {
    return res.status(403).json({ ok: false, error: 'Cette clé a expiré.' });
  }

  if (keyObj.ownerUsername && keyObj.ownerUsername !== cleanUser) {
    return res.status(403).json({ ok: false, error: 'Cette clé est déjà associée à un autre compte.' });
  }

  keyObj.ownerUsername = cleanUser;
  store.users[cleanUser] = {
    username: cleanUser,
    passwordHash: hashPassword(cleanPass),
    key: cleanKey,
    createdAt: Date.now()
  };

  const { token, sessionUuid } = createSessionRecord(store, cleanUser, cleanKey, clientUuid);
  return res.json({
    ok: true,
    token,
    sessionUuid,
    username: cleanUser,
    key: cleanKey
  });
});

app.post('/api/login', (req, res) => {
  const { username, password, key, clientUuid } = req.body || {};
  const cleanUser = normalizeUser(username);
  const cleanPass = String(password || '');
  const cleanKey = normalizeKey(key);

  if (!cleanUser || !cleanPass || !cleanKey) {
    return res.status(400).json({ ok: false, error: 'Identifiant, mot de passe et clé sont requis.' });
  }

  const store = loadStore();
  const user = store.users[cleanUser];
  if (!user || user.passwordHash !== hashPassword(cleanPass)) {
    return res.status(401).json({ ok: false, error: 'Identifiant ou mot de passe incorrect.' });
  }

  const keyObj = store.keys[cleanKey];
  if (!keyObj) {
    return res.status(403).json({ ok: false, error: `Clé "${cleanKey}" invalide ou inexistante.` });
  }

  if (Date.now() > keyObj.expiresAt) {
    return res.status(403).json({ ok: false, error: 'Cette clé a expiré.' });
  }

  // Lie automatiquement la clé si elle n'avait pas encore de propriétaire
  if (!keyObj.ownerUsername) {
    keyObj.ownerUsername = cleanUser;
  } else if (keyObj.ownerUsername !== cleanUser) {
    return res.status(403).json({ ok: false, error: 'Cette clé appartient à un autre compte.' });
  }

  const { token, sessionUuid } = createSessionRecord(store, cleanUser, cleanKey, clientUuid);
  return res.json({
    ok: true,
    token,
    sessionUuid,
    username: cleanUser,
    key: cleanKey
  });
});

app.get('/api/verify', requireAuth, (req, res) => {
  return res.json({
    ok: true,
    username: req.session.username,
    key: req.session.key,
    sessionUuid: req.session.sessionUuid
  });
});

app.get('/api/scan', requireAuth, (req, res) => {
  const code = String(req.query.code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!code) return res.status(400).json({ ok: false, msg: 'Code manquant.' });

  const store = loadStore();
  const scan = store.scans[code];
  if (!scan) return res.status(404).json({ ok: false, msg: 'Scan introuvable.' });

  return res.json({ ok: true, scan });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SCAN PC Server running on port ${PORT}`));
