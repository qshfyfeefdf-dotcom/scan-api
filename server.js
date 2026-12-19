const API_BASE = "https://scan-api-d2ij.onrender.com";

async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : await res.text();

  if (!res.ok) {
    throw new Error(typeof data === "string" ? data : (data.error || `HTTP ${res.status}`));
  }
  return data;
}

// 1. Vérifier que l'API répond (adapte /health ou /api/status selon ton backend)
async function checkApiHealth() {
  try {
    const info = await apiRequest("/api/health");
    logMsg?.("API connectée.");
    return info;
  } catch (err) {
    logMsg?.(`API hors ligne / CORS : ${err.message}`);
    return null;
  }
}

// 2. Charger des styles ou packs depuis l'API (si tu as un endpoint GET)
async function loadRemotePacks() {
  try {
    const packs = await apiRequest("/api/packs");
    return Array.isArray(packs) ? packs : (packs.items || []);
  } catch (err) {
    logMsg?.(`Chargement packs impossible : ${err.message}`);
    return [];
  }
}

// 3. Envoyer / sauvegarder le pack actuel sur l'API
async function publishPackToApi(packPayload) {
  return apiRequest("/api/save-pack", {
    method: "POST",
    body: JSON.stringify(packPayload)
  });
}

// Exemple d'utilisation avec l'état du panel
async function syncWithApi(state, manifestText) {
  const saved = await publishPackToApi({
    packName: state.packName,
    style: state.style,
    manifest: manifestText,
    config: state
  });
  logMsg?.(`Sauvegardé via API : ${saved.path || saved.message || "OK"}`);
  return saved;
}
