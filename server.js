const express = require("express");
const zlib = require("zlib");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";

// Clés autorisées (séparées par des virgules dans Render -> Environment, ex: CLE1,CLE2)
const ENV_KEYS = String(process.env.VALID_KEYS || "")
  .split(",")
  .map((k) => k.trim().toUpperCase())
  .filter(Boolean);

const DEFAULT_KEYS = ENV_KEYS.length > 0 ? ENV_KEYS : ["TEST-KEY-2026"];

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use(express.static(path.join(__dirname, "public")));

const dataDir = path.join(__dirname, "data");
const accountsFile = path.join(dataDir, "accounts.json");

function loadStore() {
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    if (!fs.existsSync(accountsFile)) {
      const initial = { users: {}, usedKeys: {} };
      fs.writeFileSync(accountsFile, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = JSON.parse(fs.readFileSync(accountsFile, "utf8"));
    return {
      users: raw.users && typeof raw.users === "object" ? raw.users : {},
      usedKeys: raw.usedKeys && typeof raw.usedKeys === "object" ? raw.usedKeys : {}
    };
  } catch (err) {
    console.error("Erreur lecture store :", err);
    return { users: {}, usedKeys: {} };
  }
}

function saveStore(store) {
  try {
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(accountsFile, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.error("Erreur sauvegarde store :", err);
  }
}

const store = loadStore();
const sessions = new Map();
const userSessions = new Map();
let lastScanRecord = null;

function normalizeCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function normalizeKey(key) {
  return String(key || "").trim().toUpperCase();
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || "").split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function isKeyValidForUser(key, username) {
  const cleanKey = normalizeKey(key);
  if (!cleanKey) return { ok: false, error: "Veuillez entrer une clé." };
  if (!DEFAULT_KEYS.includes(cleanKey)) {
    return { ok: false, error: "Clé invalide." };
  }
  const owner = store.usedKeys[cleanKey];
  if (owner && owner !== username) {
    return { ok: false, error: "Cette clé est déjà utilisée par un autre compte." };
  }
  return { ok: true, key: cleanKey };
}

function getValidSession(token) {
  if (!token || typeof token !== "string") return null;
  const entry = userSessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    userSessions.delete(token);
    return null;
  }
  const user = store.users[entry.username];
  if (!user) return null;
  return { ...entry, user };
}

function decodeGzipBase64(b64) {
  if (!b64 || typeof b64 !== "string") return "";
  try {
    const clean = b64.replace(/\s+/g, "");
    const buf = Buffer.from(clean, "base64");
    try {
      return zlib.gunzipSync(buf).toString("utf8");
    } catch (_) {
      return buf.toString("utf8");
    }
  } catch (_) {
    return "";
  }
}

function parseJsonSafe(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  try {
    return JSON.parse(rawText);
  } catch (_) {
    return null;
  }
}

async function sendToDiscord(code, textContent) {
  if (!DISCORD_WEBHOOK_URL) return;
  const safeContent = String(textContent || "(Aucun contenu)");
  const truncatedPreview =
    safeContent.length > 1500
      ? safeContent.slice(0, 1500) + "\n... (tronqué)"
      : safeContent;

  const form = new FormData();
  form.append(
    "payload_json",
    JSON.stringify({
      content: `📋 **Nouveau rapport de scan — Code : \`${code}\`**\n\`\`\`\n${truncatedPreview}\n\`\`\``
    })
  );

  const fileBlob = new Blob([Buffer.from(safeContent, "utf8")], {
    type: "text/plain; charset=utf-8"
  });
  form.append("file", fileBlob, `rapport_${code}.txt`);

  const res = await fetch(DISCORD_WEBHOOK_URL, {
    method: "POST",
    body: form
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Erreur Discord (${res.status}): ${errText}`);
  }
}

app.get("/", (req, res) => {
  res.status(200).send("API en ligne");
});

app.get("/c", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Créer un compte + activer une clé
app.post("/api/register", (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  const key = normalizeKey(req.body?.key);

  if (username.length < 3 || username.length > 32) {
    return res.status(400).json({ ok: false, error: "Identifiant entre 3 et 32 caractères requis." });
  }
  if (password.length < 4) {
    return res.status(400).json({ ok: false, error: "Mot de passe de 4 caractères minimum requis." });
  }
  if (store.users[username]) {
    return res.status(409).json({ ok: false, error: "Ce compte existe déjà." });
  }

  const keyCheck = isKeyValidForUser(key, username);
  if (!keyCheck.ok) {
    return res.status(400).json({ ok: false, error: keyCheck.error });
  }

  store.users[username] = {
    username,
    passwordHash: hashPassword(password),
    key: keyCheck.key,
    createdAt: Date.now()
  };
  store.usedKeys[keyCheck.key] = username;
  saveStore(store);

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  userSessions.set(token, { username, expiresAt });

  return res.status(201).json({
    ok: true,
    token,
    username,
    key: keyCheck.key,
    expiresAt
  });
});

// Connexion avec compte + vérification/activation de clé
app.post("/api/login", (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");
  const providedKey = normalizeKey(req.body?.key);

  const user = store.users[username];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ ok: false, error: "Identifiant ou mot de passe incorrect." });
  }

  const activeKey = providedKey || user.key;
  const keyCheck = isKeyValidForUser(activeKey, username);
  if (!keyCheck.ok) {
    return res.status(403).json({ ok: false, error: keyCheck.error });
  }

  if (user.key !== keyCheck.key) {
    user.key = keyCheck.key;
    store.usedKeys[keyCheck.key] = username;
    saveStore(store);
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;
  userSessions.set(token, { username, expiresAt });

  return res.status(200).json({
    ok: true,
    token,
    username,
    key: keyCheck.key,
    expiresAt
  });
});

// Permettre à un compte connecté de changer/mettre à jour sa clé
app.post("/api/set-key", (req, res) => {
  const token = String(req.headers["x-auth-token"] || "").trim();
  const session = getValidSession(token);
  if (!session) {
    return res.status(401).json({ ok: false, error: "Session expirée." });
  }

  const keyCheck = isKeyValidForUser(req.body?.key, session.username);
  if (!keyCheck.ok) {
    return res.status(400).json({ ok: false, error: keyCheck.error });
  }

  session.user.key = keyCheck.key;
  store.usedKeys[keyCheck.key] = session.username;
  saveStore(store);

  return res.status(200).json({ ok: true, key: keyCheck.key });
});

app.get("/api/verify", (req, res) => {
  const token = String(req.headers["x-auth-token"] || "").trim();
  const session = getValidSession(token);
  if (!session) {
    return res.status(401).json({ ok: false });
  }
  const keyCheck = isKeyValidForUser(session.user.key, session.username);
  if (!keyCheck.ok) {
    return res.status(403).json({ ok: false, error: keyCheck.error });
  }
  return res.status(200).json({
    ok: true,
    username: session.username,
    key: session.user.key
  });
});

app.post("/check", (req, res) => {
  const code = normalizeCode(req.body?.code || req.query?.code);
  if (!code) {
    return res.status(400).json({ ok: false, error: "Code manquant" });
  }
  if (!sessions.has(code)) {
    sessions.set(code, {
      code,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      received: false
    });
  }
  return res.status(200).json({ ok: true, status: "ok", code });
});

app.post("/send", async (req, res) => {
  try {
    const body = req.body || {};
    const code = normalizeCode(
      body.code || body.id || body.token || req.query?.code || "NOCODE"
    );

    const decodedReport =
      typeof body.report === "string" && body.report.length > 0
        ? decodeGzipBase64(body.report)
        : "";

    const decodedDataRaw =
      typeof body.data === "string" && body.data.length > 0
        ? decodeGzipBase64(body.data)
        : "";

    const parsedData =
      typeof body.data === "object" && body.data !== null
        ? body.data
        : parseJsonSafe(decodedDataRaw);

    let discordText = "";
    if (decodedReport) {
      discordText = decodedReport;
    } else if (decodedDataRaw) {
      discordText = decodedDataRaw;
    } else if (typeof body.payload === "string" && body.payload.length > 0) {
      discordText = decodeGzipBase64(body.payload);
    } else if (typeof body.content === "string" && body.content.length > 0) {
      discordText = body.content;
    } else if (typeof body.text === "string" && body.text.length > 0) {
      discordText = body.text;
    } else {
      discordText = JSON.stringify(body, null, 2);
    }

    const scanRecord = {
      code,
      updatedAt: Date.now(),
      received: true,
      size: discordText.length,
      verdict: body.verdict || parsedData?.verdict || "RAS",
      counts: {
        high: Number(body.high ?? parsedData?.high ?? 0),
        med: Number(body.med ?? parsedData?.med ?? 0),
        low: Number(body.low ?? parsedData?.low ?? 0)
      },
      meta: {
        pc: body.pc || parsedData?.info?.pc || "",
        user: body.user || parsedData?.info?.user || "",
        dur: body.dur || parsedData?.info?.dur || "",
        admin: Boolean(body.admin ?? parsedData?.info?.admin),
        upMin: Number(body.upMin ?? parsedData?.info?.up ?? 0),
        ran7: Number(body.ran7 ?? parsedData?.info?.ran7 ?? 0),
        ranY: Number(body.ranY ?? parsedData?.info?.ranY ?? 0),
        del: Number(body.del ?? parsedData?.info?.del ?? 0),
        hw: body.hw || parsedData?.hw || null,
        steam: body.steam || []
      },
      groups: Array.isArray(body.groups) ? body.groups : [],
      data: parsedData || {},
      reportText: decodedReport || discordText
    };

    sessions.set(code, scanRecord);
    lastScanRecord = scanRecord;

    await sendToDiscord(code, discordText);

    return res.status(200).json({
      ok: true,
      msg: "Scan reçu et transmis.",
      code,
      forwardedToDiscord: Boolean(DISCORD_WEBHOOK_URL)
    });
  } catch (err) {
    console.error("Erreur /send :", err);
    return res.status(500).json({
      ok: false,
      error: err.message || "Erreur interne serveur"
    });
  }
});

app.get("/api/scan", (req, res) => {
  const token = String(req.headers["x-auth-token"] || "").trim();
  const session = getValidSession(token);
  if (!session) {
    return res.status(401).json({ ok: false, msg: "Connecte-toi d'abord." });
  }
  const keyCheck = isKeyValidForUser(session.user.key, session.username);
  if (!keyCheck.ok) {
    return res.status(403).json({ ok: false, msg: keyCheck.error });
  }

  const code = normalizeCode(req.query?.code);
  const record = code ? sessions.get(code) : lastScanRecord;

  if (!record || !record.received) {
    return res.status(404).json({
      ok: false,
      msg: code ? `Aucun scan reçu pour le code ${code}.` : "Aucun scan disponible."
    });
  }

  return res.status(200).json({ ok: true, scan: record });
});

app.listen(PORT, () => {
  console.log(`API en écoute sur le port ${PORT}`);
});
