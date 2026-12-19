const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "5mb" }));

// Sert le dossier "Public" (avec un P majuscule)
const publicDir = path.join(__dirname, "Public");
app.use(express.static(publicDir));

// Dossier où seront enregistrés les packs créés (optionnel)
const packsDir = path.join(__dirname, "packs_generes");
if (!fs.existsSync(packsDir)) {
  fs.mkdirSync(packsDir, { recursive: true });
}

// Endpoint pour sauvegarder un pack côté serveur
app.post("/api/save-pack", (req, res) => {
  try {
    const { packName, manifest, config } = req.body || {};
    const safeName = (packName || "mon_pack_fivem").replace(/[^a-zA-Z0-9_-]/g, "_");
    const outDir = path.join(packsDir, safeName);
    const dataDir = path.join(outDir, "data");

    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "fxmanifest.lua"), manifest || "", "utf8");
    fs.writeFileSync(path.join(dataDir, "pack_config.json"), JSON.stringify(config || {}, null, 2), "utf8");

    res.json({ ok: true, message: `Pack '${safeName}' sauvegardé.`, path: outDir });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Route principale -> Public/index.html
app.get("*", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`Créateur Pack FiveM lancé sur http://localhost:${PORT}`);
});
