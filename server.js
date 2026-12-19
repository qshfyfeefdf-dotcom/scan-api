const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const packsDir = path.join(__dirname, "packs_generes");

const candidateFiles = [
  path.join(__dirname, "Public", "index.html"),
  path.join(__dirname, "public", "index.html"),
  path.join(__dirname, "index.html"),
  path.join(__dirname, "src", "index.html")
];

function findIndexFile() {
  return candidateFiles.find((p) => fs.existsSync(p)) || null;
}

if (!fs.existsSync(packsDir)) {
  fs.mkdirSync(packsDir, { recursive: true });
}

const server = http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/save-pack") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try {
        const { packName, manifest, config } = JSON.parse(body || "{}");
        const safeName = (packName || "mon_pack_fivem").replace(/[^a-zA-Z0-9_-]/g, "_");
        const outDir = path.join(packsDir, safeName);
        const dataDir = path.join(outDir, "data");

        fs.mkdirSync(dataDir, { recursive: true });
        fs.writeFileSync(path.join(outDir, "fxmanifest.lua"), manifest || "", "utf8");
        fs.writeFileSync(path.join(dataDir, "pack_config.json"), JSON.stringify(config || {}, null, 2), "utf8");

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true, message: `Pack '${safeName}' sauvegardé.` }));
      } catch (err) {
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
    });
    return;
  }

  const indexPath = findIndexFile();
  if (!indexPath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("index.html introuvable (vérifiez Public/index.html ou la racine du dépôt).");
    return;
  }

  fs.readFile(indexPath, (err, content) => {
    if (err) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Erreur lecture index.html");
      return;
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`Serveur actif sur le port ${PORT}`);
});
