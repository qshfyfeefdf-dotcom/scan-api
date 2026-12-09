const express = require("express");
const zlib = require("zlib");

const app = express();
const PORT = process.env.PORT || 3000;

const DISCORD_WEBHOOK_URL =
  process.env.DISCORD_WEBHOOK_URL ||
  "https://discord.com/api/webhooks/1580297811927240704/xsI3I4x4ZjCWJhxoUS1FKuXfaEH9C9IF6l650R8hfM6C8MqvAoFVvH5UkvkugwbWhTxK";

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

const sessions = new Map();

function normalizeCode(code) {
  return String(code || "").trim().toUpperCase();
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

app.post("/check", (req, res) => {
  const code = normalizeCode(req.body?.code || req.query?.code);

  if (!code) {
    return res.status(400).json({ ok: false, error: "Code manquant" });
  }

  if (code === "ABCD1234") {
    return res.status(200).json({ ok: true, status: "ok", code });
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
      body.code || body.id || body.token || req.query?.code || "NO_CODE"
    );

    let decodedText = "";

    if (typeof body.data === "string" && body.data.length > 0) {
      decodedText = decodeGzipBase64(body.data);
    } else if (typeof body.payload === "string" && body.payload.length > 0) {
      decodedText = decodeGzipBase64(body.payload);
    } else if (typeof body.content === "string" && body.content.length > 0) {
      decodedText = body.content;
    } else if (typeof body.text === "string" && body.text.length > 0) {
      decodedText = body.text;
    } else {
      decodedText = JSON.stringify(body, null, 2);
    }

    sessions.set(code, {
      code,
      updatedAt: Date.now(),
      received: true,
      size: decodedText.length
    });

    await sendToDiscord(code, decodedText);

    return res.status(200).json({
      ok: true,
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

app.listen(PORT, () => {
  console.log(`API en écoute sur le port ${PORT}`);
});
