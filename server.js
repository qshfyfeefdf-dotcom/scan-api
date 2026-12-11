const express = require("express");
const zlib = require("zlib");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || "";

// Identifiants du panel Staff (à définir dans Render -> Environment)
const PANEL_USER = process.env.PANEL_USER || "admin";
const PANEL_PASS = process.env.PANEL_PASS || "ChangeMe2026!";

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));
app.use(express.static(path.join(__dirname, "public")));

const sessions = new Map();
const staffSessions = new Map();
let lastScanRecord = null;

function normalizeCode(code) {
  return String(code || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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

function getValidStaffSession(token) {
  if (!token || typeof token !== "string") return null;
  const session = staffSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    staffSessions.delete(token);
    return null;
  }
  return session;
}

async function sendToDiscord(code, textContent) {
  if (!DISCORD_WEBHOOK_URL) {
    console.warn("DISCORD_WEBHOOK_URL non défini, envoi Discord ignoré.");
    return;
  }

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

// Connexion Staff (Login + Password via variables d'environnement)
app.post("/api/staff-login", (req, res) => {
  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!safeEqual(username, PANEL_USER) || !safeEqual(password, PANEL_PASS)) {
    return res.status(401).json({
      ok: false,
      error: "Identifiant ou mot de passe incorrect."
    });
  }

  const staffToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 24 * 60 * 60 * 1000;

  staffSessions.set(staffToken, {
    username,
    expiresAt
  });

  return res.status(200).json({
    ok: true,
    staffToken,
    username,
    expiresAt
  });
});

app.get("/api/staff-verify", (req, res) => {
  const token = String(req.headers["x-staff-token"] || "").trim();
  const session = getValidStaffSession(token);
  if (!session) {
    return res.status(401).json({ ok: false });
  }
  return res.status(200).json({ ok: true, username: session.username });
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
      msg: "Scan reçu et transmis au staff.",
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
  const token = String(req.headers["x-staff-token"] || "").trim();
  const session = getValidStaffSession(token);
  if (!session) {
    return res.status(401).json({
      ok: false,
      msg: "Accès refusé : connecte-toi au panel staff."
    });
  }

  const code = normalizeCode(req.query?.code);
  const record = code ? sessions.get(code) : lastScanRecord;

  if (!record || !record.received) {
    return res.status(404).json({
      ok: false,
      msg: code ? `Aucun scan reçu pour le code ${code}.` : "Aucun scan disponible."
    });
  }

  return res.status(200).json({
    ok: true,
    scan: record
  });
});

app.listen(PORT, () => {
  console.log(`API en écoute sur le port ${PORT}`);
});
