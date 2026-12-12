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
// CONFIGURATION PAYPAL (Variables d'environnement sur Render / hébergeur)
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
// BASE DE DONNÉES JSON LOCALE (store.json)
// =========================================================================
const DB_FILE = path.join(__dirname, 'store.json');

function loadStore() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      return {
        keys: parsed.keys || {},
        users: parsed.users || {},
        sessions: parsed.sessions || {},
        orders: parsed.orders || {},
        scans: parsed.scans || {}
      };
    }
  } catch (_) {}
  return { keys: {}, users: {}, sessions: {}, orders: {}, scans: {} };
}

function saveStore(store) {
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function generateLicenseKey(planId) {
  const prefix = planId === 'lifetime' ? 'LIFE' : planId === 'pro' ? 'PRO' : 'SCAN';
  const p1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const p2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const p3 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${p1}-${p2}-${p3}`;
}

function hashPassword(pwd) {
  return crypto.createHash('sha256').update(String(pwd)).digest('hex');
}

function requireAuth(req, res, next) {
  const token = req.headers['x-auth-token'];
  const sessionUuid = req.headers['x-session-uuid'];
  if (!token) {
    return res.status(401).json({ ok: false, error: 'Non authentifié.' });
  }
  const store = loadStore();
  const session = store.sessions[token];
  if (!session) {
    return res.status(401).json({ ok: false, error: 'Session expirée ou invalide.' });
  }
  if (sessionUuid && session.sessionUuid && sessionUuid !== session.sessionUuid) {
    return res.status(403).json({ ok: false, error: 'UUID de session incohérent.' });
  }
  const keyObj = store.keys[session.key];
  if (!keyObj || Date.now() > keyObj.expiresAt) {
    return res.status(403).json({ ok: false, error: 'Clé expirée ou révoquée.' });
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
// AUTHENTIFICATION, CLÉS & UUID
// =========================================================================
app.post('/api/register', (req, res) => {
  const { username, password, key, clientUuid } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanKey = String(key || '').trim().toUpperCase();

  if (!cleanUser || !password || !cleanKey) {
    return res.status(400).json({ ok: false, error: 'Tous les champs sont requis.' });
  }

  const store = loadStore();
  const keyObj = store.keys[cleanKey];
  if (!keyObj) {
    return res.status(403).json({ ok: false, error: 'Clé invalide ou inexistante.' });
  }
  if (keyObj.ownerUsername && keyObj.ownerUsername !== cleanUser) {
    return res.status(403).json({ ok: false, error: 'Cette clé est déjà liée à un autre compte.' });
  }
  if (store.users[cleanUser]) {
    return res.status(409).json({ ok: false, error: 'Cet identifiant existe déjà. Utilise Connexion.' });
  }

  keyObj.ownerUsername = cleanUser;
  store.users[cleanUser] = {
    username: cleanUser,
    passwordHash: hashPassword(password),
    key: cleanKey,
    createdAt: Date.now()
  };

  const token = crypto.randomUUID();
  const sessionUuid = crypto.randomUUID();
  store.sessions[token] = {
    username: cleanUser,
    key: cleanKey,
    sessionUuid,
    clientUuid: clientUuid || null,
    createdAt: Date.now()
  };
  saveStore(store);

  res.json({ ok: true, token, sessionUuid, username: cleanUser, key: cleanKey });
});

app.post('/api/login', (req, res) => {
  const { username, password, key, clientUuid } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanKey = String(key || '').trim().toUpperCase();

  const store = loadStore();
  const user = store.users[cleanUser];
  const keyObj = store.keys[cleanKey];

  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ ok: false, error: 'Identifiant ou mot de passe incorrect.' });
  }
  if (!keyObj || keyObj.ownerUsername !== cleanUser || Date.now() > keyObj.expiresAt) {
    return res.status(403).json({ ok: false, error: 'Clé invalide, expirée ou non associée à ce compte.' });
  }

  const token = crypto.randomUUID();
  const sessionUuid = crypto.randomUUID();
  store.sessions[token] = {
    username: cleanUser,
    key: cleanKey,
    sessionUuid,
    clientUuid: clientUuid || null,
    createdAt: Date.now()
  };
  saveStore(store);

  res.json({ ok: true, token, sessionUuid, username: cleanUser, key: cleanKey });
});

app.get('/api/verify', requireAuth, (req, res) => {
  res.json({
    ok: true,
    username: req.session.username,
    key: req.session.key,
    sessionUuid: req.session.sessionUuid
  });
});

// =========================================================================
// RAPPORTS DE SCAN (Lecture protégée par connexion + clé + UUID)
// =========================================================================
app.get('/api/scan', requireAuth, (req, res) => {
  const code = String(req.query.code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (!code) return res.status(400).json({ ok: false, msg: 'Code manquant.' });

  const store = loadStore();
  const scan = store.scans[code];
  if (!scan) return res.status(404).json({ ok: false, msg: 'Scan introuvable.' });

  res.json({ ok: true, scan });
});

// Route de fallback vers index.html
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SCAN PC Server actif sur le port ${PORT}`));
