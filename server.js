<!DOCTYPE html>
<html lang="fr" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Anti-Cheat FiveM - Panel de Vérification PC</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'sans-serif'],
            mono: ['JetBrains Mono', 'monospace'],
          },
          colors: {
            bg: '#080c17',
            card: '#0f1629',
            cardHover: '#141d36',
            border: '#1e293b',
            accent: '#3b82f6',
          }
        }
      }
    }
  </script>
  <style>
    body {
      background-color: #080c17;
      color: #e2e8f0;
      font-family: 'Inter', sans-serif;
    }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: #080c17; }
    ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: #334155; }
    .glass {
      background: rgba(15, 22, 41, 0.85);
      backdrop-filter: blur(12px);
    }
  </style>
</head>
<body class="min-h-screen flex flex-col selection:bg-blue-500/30 selection:text-blue-200">

  <!-- ÉCRAN DE CONNEXION STAFF -->
  <div id="loginScreen" class="fixed inset-0 z-50 bg-[#080c17] flex items-center justify-center p-4">
    <div class="w-full max-w-md bg-card border border-slate-800 rounded-2xl p-7 shadow-2xl space-y-6">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
          <svg class="w-6 h-6 text-white" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"/>
          </svg>
        </div>
        <div>
          <h1 class="text-lg font-extrabold text-white tracking-tight">CONNEXION <span class="text-blue-500">STAFF</span></h1>
          <p class="text-xs text-slate-400">Accès sécurisé au Panel Anti-Cheat FiveM</p>
        </div>
      </div>

      <div id="loginError" class="hidden px-3.5 py-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300 font-medium"></div>

      <form onsubmit="handleLogin(event)" class="space-y-4">
        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5">Identifiant</label>
          <input id="loginUser" type="text" required autocomplete="username" placeholder="Entre ton identifiant"
                 class="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition" />
        </div>

        <div>
          <label class="block text-xs font-semibold text-slate-300 mb-1.5">Mot de passe</label>
          <div class="relative">
            <input id="loginPass" type="password" required autocomplete="current-password" placeholder="••••••••••••"
                   class="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition" />
            <button type="button" onclick="togglePasswordVisibility()" class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 text-xs cursor-pointer">
              👁
            </button>
          </div>
        </div>

        <button id="loginSubmitBtn" type="submit"
                class="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm py-2.5 rounded-xl shadow-lg shadow-blue-600/20 transition cursor-pointer">
          Se connecter
        </button>
      </form>
    </div>
  </div>

  <!-- CONTENU PRINCIPAL DU PANEL (MASQUÉ TANT QUE NON CONNECTÉ) -->
  <div id="appShell" class="hidden min-h-screen flex flex-col">
    <header class="sticky top-0 z-30 glass border-b border-slate-800/80 px-4 lg:px-8 py-3.5">
      <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z"/>
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-extrabold tracking-tight text-lg text-white">SCAN <span class="text-blue-500">PC</span></span>
              <span id="staffBadge" class="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60">Staff</span>
            </div>
            <p class="text-xs text-slate-400">Vérification Anti-Cheat FiveM &amp; Forensics Windows</p>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <div class="flex items-center bg-slate-900/90 border border-slate-700/70 rounded-lg overflow-hidden focus-within:border-blue-500 transition">
            <span class="pl-3 text-xs text-slate-500 font-mono">#</span>
            <input id="codeInput" type="text" maxlength="12" placeholder="CODE (ex: ABCD-1234)"
                   class="bg-transparent px-2.5 py-1.5 text-sm font-mono uppercase text-white placeholder-slate-500 focus:outline-none w-36 sm:w-44" />
            <button onclick="loadFromApi()" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-3 py-2 transition cursor-pointer">
              Charger
            </button>
          </div>

          <label class="cursor-pointer inline-flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700/80 text-slate-200 text-xs font-medium px-3 py-2 rounded-lg border border-slate-700/70 transition">
            <svg class="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"/>
            </svg>
            <span>Importer (.json / .txt)</span>
            <input id="fileInput" type="file" accept=".json,.txt" class="hidden" onchange="handleFileImport(event)" />
          </label>

          <button onclick="exportReportTxt()" class="inline-flex items-center gap-1.5 bg-slate-800/90 hover:bg-slate-700/80 text-slate-200 text-xs font-medium px-3 py-2 rounded-lg border border-slate-700/70 transition cursor-pointer">
            <svg class="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/>
            </svg>
            <span>Exporter .TXT</span>
          </button>

          <button onclick="logoutStaff()" title="Déconnexion" class="inline-flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold px-3 py-2 rounded-lg border border-red-500/30 transition cursor-pointer">
            <span>Déconnexion</span>
          </button>
        </div>
      </div>
    </header>

    <div id="statusToast" class="hidden max-w-7xl mx-auto w-full px-4 lg:px-8 mt-4">
      <div id="statusToastInner" class="px-4 py-2.5 rounded-lg text-xs font-medium border flex items-center justify-between"></div>
    </div>

    <main class="flex-1 max-w-7xl mx-auto w-full px-4 lg:px-8 py-6 space-y-6">
      <section class="bg-card border border-slate-800/90 rounded-2xl p-5 lg:p-6 shadow-xl">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div class="flex items-start sm:items-center gap-4">
            <div id="verdictBadge" class="px-4 py-2.5 rounded-xl font-extrabold text-base tracking-wide border shadow-sm shrink-0">
              SUSPECT
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2.5">
                <h1 id="pcTitle" class="text-xl sm:text-2xl font-bold text-white">DESKTOP-FIVEM99</h1>
                <span id="userPill" class="px-2.5 py-0.5 rounded-md text-xs font-mono bg-slate-800 text-slate-300 border border-slate-700">Session : Joueur</span>
                <span id="adminPill" class="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Admin : Oui</span>
                <span id="demoPill" class="px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">Mode Démo</span>
              </div>
              <p id="sysSubtitle" class="text-xs sm:text-sm text-slate-400 mt-1">
                Windows 11 Pro (22631) • Scan effectué le 11/12/2026 à 14:42 • Durée : 6 min 18 s
              </p>
            </div>
          </div>

          <div class="grid grid-cols-3 sm:grid-cols-6 gap-2.5 shrink-0">
            <div class="bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-2 text-center">
              <div id="statHigh" class="text-lg font-extrabold text-red-400">0</div>
              <div class="text-[11px] font-medium text-red-300/80">Grave</div>
            </div>
            <div class="bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2 text-center">
              <div id="statMed" class="text-lg font-extrabold text-amber-400">0</div>
              <div class="text-[11px] font-medium text-amber-300/80">À vérifier</div>
            </div>
            <div class="bg-sky-500/10 border border-sky-500/25 rounded-xl px-3 py-2 text-center">
              <div id="statLow" class="text-lg font-extrabold text-sky-400">0</div>
              <div class="text-[11px] font-medium text-sky-300/80">Info</div>
            </div>
            <div class="bg-slate-800/70 border border-slate-700/60 rounded-xl px-3 py-2 text-center">
              <div id="statUp" class="text-lg font-bold text-slate-200">0m</div>
              <div class="text-[11px] text-slate-400">Uptime</div>
            </div>
            <div class="bg-slate-800/70 border border-slate-700/60 rounded-xl px-3 py-2 text-center">
              <div id="statRan" class="text-lg font-bold text-slate-200">0</div>
              <div class="text-[11px] text-slate-400">Lancés (7j)</div>
            </div>
            <div class="bg-slate-800/70 border border-slate-700/60 rounded-xl px-3 py-2 text-center">
              <div id="statDel" class="text-lg font-bold text-rose-300">0</div>
              <div class="text-[11px] text-slate-400">Supprimés</div>
            </div>
          </div>
        </div>

        <div class="mt-5 pt-4 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div class="bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800/70">
            <span class="text-slate-500 block">Démarrage PC (Boot)</span>
            <span id="metaBoot" class="font-mono text-slate-200 font-medium">-</span>
          </div>
          <div class="bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800/70">
            <span class="text-slate-500 block">Installation Windows</span>
            <span id="metaInstall" class="font-mono text-slate-200 font-medium">-</span>
          </div>
          <div class="bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800/70">
            <span class="text-slate-500 block">UUID Carte Mère</span>
            <span id="metaUuid" class="font-mono text-slate-200 font-medium truncate block">-</span>
          </div>
          <div class="bg-slate-900/60 rounded-lg px-3 py-2 border border-slate-800/70">
            <span class="text-slate-500 block">Note de session</span>
            <span id="metaNote" class="text-slate-200 font-medium truncate block">Aucune anomalie de session</span>
          </div>
        </div>
      </section>

      <nav class="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800">
        <button onclick="switchTab('alerts')" id="tab-alerts" class="tab-btn active px-4 py-2.5 rounded-t-lg text-sm font-semibold transition flex items-center gap-2 cursor-pointer">
          <span>Alertes</span>
          <span id="badge-alerts" class="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-300">0</span>
        </button>
        <button onclick="switchTab('runs')" id="tab-runs" class="tab-btn px-4 py-2.5 rounded-t-lg text-sm font-semibold text-slate-400 hover:text-slate-200 transition flex items-center gap-2 cursor-pointer">
          <span>Chronologie</span>
          <span id="badge-runs" class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">0</span>
        </button>
        <button onclick="switchTab('deleted')" id="tab-deleted" class="tab-btn px-4 py-2.5 rounded-t-lg text-sm font-semibold text-slate-400 hover:text-slate-200 transition flex items-center gap-2 cursor-pointer">
          <span>Supprimés (USN)</span>
          <span id="badge-deleted" class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">0</span>
        </button>
        <button onclick="switchTab('pc')" id="tab-pc" class="tab-btn px-4 py-2.5 rounded-t-lg text-sm font-semibold text-slate-400 hover:text-slate-200 transition flex items-center gap-2 cursor-pointer">
          <span>PC, Comptes &amp; USB</span>
          <span id="badge-pc" class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">0</span>
        </button>
        <button onclick="switchTab('sites')" id="tab-sites" class="tab-btn px-4 py-2.5 rounded-t-lg text-sm font-semibold text-slate-400 hover:text-slate-200 transition flex items-center gap-2 cursor-pointer">
          <span>Sites &amp; DNS</span>
          <span id="badge-sites" class="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">0</span>
        </button>
        <button onclick="switchTab('raw')" id="tab-raw" class="tab-btn px-4 py-2.5 rounded-t-lg text-sm font-semibold text-slate-400 hover:text-slate-200 transition flex items-center gap-2 cursor-pointer">
          <span>Rapport Brut (.txt)</span>
        </button>
      </nav>

      <section id="panel-alerts" class="tab-panel space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="setAlertFilter('ALL')" id="af-ALL" class="af-btn bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Tout</button>
            <button onclick="setAlertFilter('ELEVE')" id="af-ELEVE" class="af-btn bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Grave</button>
            <button onclick="setAlertFilter('MOYEN')" id="af-MOYEN" class="af-btn bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">À vérifier</button>
            <button onclick="setAlertFilter('FAIBLE')" id="af-FAIBLE" class="af-btn bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">Info</button>
          </div>
          <input id="alertSearch" oninput="renderAlerts()" type="text" placeholder="Filtrer par nom, raison, dossier..."
                 class="bg-card border border-slate-700/80 rounded-lg px-3.5 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-72" />
        </div>
        <div id="alertsContainer" class="space-y-2.5"></div>
      </section>

      <section id="panel-runs" class="tab-panel hidden space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex items-center gap-2 bg-card border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
              <input id="filterFivemOnly" type="checkbox" onchange="renderRuns()" class="rounded text-blue-500 focus:ring-0 bg-slate-800 border-slate-600" />
              <span>Pendant FiveM uniquement</span>
            </label>
            <label class="inline-flex items-center gap-2 bg-card border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
              <input id="filterDeletedRunOnly" type="checkbox" onchange="renderRuns()" class="rounded text-blue-500 focus:ring-0 bg-slate-800 border-slate-600" />
              <span>Supprimés uniquement</span>
            </label>
            <label class="inline-flex items-center gap-2 bg-card border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-300 cursor-pointer">
              <input id="filterUnsignedOnly" type="checkbox" onchange="renderRuns()" class="rounded text-blue-500 focus:ring-0 bg-slate-800 border-slate-600" />
              <span>Non signés uniquement</span>
            </label>
          </div>
          <input id="runSearch" oninput="renderRuns()" type="text" placeholder="Rechercher un .exe, chemin, source..."
                 class="bg-card border border-slate-700/80 rounded-lg px-3.5 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-72" />
        </div>

        <div class="bg-card border border-slate-800 rounded-xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Date &amp; Heure</th>
                  <th class="py-3 px-4">Programme</th>
                  <th class="py-3 px-4">Emplacement</th>
                  <th class="py-3 px-4">Sources</th>
                  <th class="py-3 px-4">Indicateurs</th>
                </tr>
              </thead>
              <tbody id="runsTableBody" class="divide-y divide-slate-800/60 text-xs"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="panel-deleted" class="tab-panel hidden space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-slate-400">Fichiers exécutables, DLL, scripts ou archives supprimés détectés dans le journal NTFS (USN).</p>
          <input id="delSearch" oninput="renderDeleted()" type="text" placeholder="Rechercher un fichier supprimé..."
                 class="bg-card border border-slate-700/80 rounded-lg px-3.5 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-72" />
        </div>
        <div class="bg-card border border-slate-800 rounded-xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Date suppression</th>
                  <th class="py-3 px-4">Nom du fichier</th>
                  <th class="py-3 px-4">Dossier d'origine</th>
                </tr>
              </thead>
              <tbody id="delTableBody" class="divide-y divide-slate-800/60 text-xs"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="panel-pc" class="tab-panel hidden space-y-6">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-card border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-blue-500"></span>
              Comptes Steam &amp; Rockstar détectés
            </h3>
            <div id="accListContainer" class="space-y-2"></div>
          </div>

          <div class="bg-card border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-amber-500"></span>
              Clés USB &amp; Disques virtuels / chiffrés
            </h3>
            <div id="usbListContainer" class="space-y-2"></div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-card border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
              Dernières sessions FiveM (Logs)
            </h3>
            <div id="fvSessionsContainer" class="space-y-1.5 max-h-64 overflow-y-auto pr-1"></div>
          </div>

          <div class="bg-card border border-slate-800 rounded-xl p-5 space-y-3">
            <h3 class="text-sm font-bold text-white flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-purple-500"></span>
              Empreintes Matérielles (HWID Hashes)
            </h3>
            <div id="hwContainer" class="text-xs font-mono space-y-2 text-slate-300"></div>
          </div>
        </div>
      </section>

      <section id="panel-sites" class="tab-panel hidden space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <p class="text-xs text-slate-400">Domaines et URLs suspects relevés dans le cache DNS et l'historique des navigateurs.</p>
          <input id="siteSearch" oninput="renderSites()" type="text" placeholder="Filtrer par domaine ou navigateur..."
                 class="bg-card border border-slate-700/80 rounded-lg px-3.5 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-full sm:w-72" />
        </div>
        <div class="bg-card border border-slate-800 rounded-xl overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-slate-900/70 text-[11px] uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Niveau</th>
                  <th class="py-3 px-4">URL / Domaine</th>
                  <th class="py-3 px-4">Source</th>
                </tr>
              </thead>
              <tbody id="sitesTableBody" class="divide-y divide-slate-800/60 text-xs"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="panel-raw" class="tab-panel hidden space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <span class="text-xs text-slate-400">Sortie complète générée par le scanner Windows</span>
          <div class="flex items-center gap-2">
            <input id="rawSearch" oninput="renderRaw()" type="text" placeholder="Rechercher dans le rapport..."
                   class="bg-card border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-60" />
            <button onclick="copyRawReport()" class="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer">
              Copier le texte
            </button>
          </div>
        </div>
        <pre id="rawReportBox" class="bg-[#050811] border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 overflow-x-auto max-h-[650px] overflow-y-auto leading-relaxed whitespace-pre-wrap"></pre>
      </section>
    </main>

    <footer class="border-t border-slate-800/80 py-4 px-4 lg:px-8 text-center text-xs text-slate-500">
      Panel Anti-Cheat FiveM • Aucun indice n'est une preuve absolue à lui seul — toujours croiser les traces avant sanction.
    </footer>
  </div>

  <script>
    const API_BASE = window.location.origin.startsWith('http') && !window.location.origin.includes('localhost')
      ? window.location.origin
      : 'https://scan-api-d2ij.onrender.com';

    const STORAGE_TOKEN_KEY = 'scan_staff_token';
    const STORAGE_USER_KEY = 'scan_staff_user';

    const DEMO_DATA = {
      isDemo: true,
      code: 'DEMO-2026',
      verdict: 'SUSPECT',
      counts: { high: 2, med: 3, low: 4 },
      meta: {
        pc: 'DESKTOP-FIVEM99',
        user: 'Joueur',
        dur: '6 min 18 s',
        admin: true,
        upMin: 142,
        ran7: 48,
        ranY: 19,
        del: 3
      },
      data: {
        v: 3,
        info: {
          pc: 'DESKTOP-FIVEM99',
          user: 'Joueur',
          win: 'Microsoft Windows 11 Pro (22631)',
          boot: Date.now() - 142 * 60000,
          install: Date.now() - 120 * 86400000,
          uuid: '4C4C4544-0052-4810-8034-B8C04F4A3333',
          admin: true,
          up: 142,
          dur: '6 min 18 s',
          ran7: 48,
          ranY: 19,
          del: 3,
          start: Date.now() - 300000,
          ownerNote: ''
        },
        alerts: [
          {
            l: 'ELEVE',
            n: 'loader_x64.exe',
            o: 'Telechargements',
            p: 'C:\\Users\\Joueur\\Downloads\\loader_x64.exe',
            r: 'contient le nom de cheat \'skript.gg\', non signe, lance le 11/12 14:15 (2 fois), SUPPRIME ensuite',
            h: '9600B1DCB513130BD7428D6CF2F9841CC25304F7B0A9F0F1DFC7CD10823E39DD',
            c: 'Programme',
            dl: 'https://cdn.discordapp.com/attachments/12093812/991823/loader_x64.exe'
          },
          {
            l: 'ELEVE',
            n: 'dinput8.dll',
            o: 'AppData\\Local\\FiveM\\FiveM.app',
            p: 'C:\\Users\\Joueur\\AppData\\Local\\FiveM\\FiveM.app\\dinput8.dll',
            r: 'DLL piege a cote de FiveM (chargee toute seule dans le jeu), modifiee le 11/12 14:12',
            h: '62F174AAAE5B15FC57AB39FBD768D6912E6B2BFC2A8BA78AA9B44F2E1C39FDA9',
            c: 'Injection',
            dl: ''
          },
          {
            l: 'MOYEN',
            n: 'Service SysMain redemarre',
            o: '',
            p: '',
            r: 'historique Prefetch : relance le 11/12 14:38 alors que le PC tourne depuis le 11/12 12:20 (efface sa memoire)',
            h: '',
            c: 'Nettoyage',
            dl: ''
          }
        ],
        runs: [
          { t: Date.now() - 15 * 60000, n: 'FiveM.exe', p: 'C:\\Users\\Joueur\\AppData\\Local\\FiveM\\FiveM.exe', s: 'Prefetch+BAM', d: false, u: false, f: true, l: '' },
          { t: Date.now() - 27 * 60000, n: 'loader_x64.exe', p: 'C:\\Users\\Joueur\\Downloads\\loader_x64.exe', s: 'Prefetch+BAM+PCA', d: true, u: true, f: true, l: 'ELEVE' }
        ],
        deleted: [
          { t: Date.now() - 8 * 60000, n: 'loader_x64.exe', f: 'C:\\Users\\Joueur\\Downloads' }
        ],
        usb: [],
        sites: [],
        acc: [],
        fv: [],
        hw: {}
      },
      reportText: 'Données de démonstration — entre un code ou importe un rapport .json / .txt pour afficher un vrai scan.'
    };

    let currentScan = structuredClone(DEMO_DATA);
    let currentAlertFilter = 'ALL';

    function getStaffToken() {
      return localStorage.getItem(STORAGE_TOKEN_KEY) || '';
    }

    function togglePasswordVisibility() {
      const inp = document.getElementById('loginPass');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    }

    function showLoginScreen(errorMsg = '') {
      document.getElementById('loginScreen').classList.remove('hidden');
      document.getElementById('appShell').classList.add('hidden');
      const errBox = document.getElementById('loginError');
      if (errorMsg) {
        errBox.textContent = errorMsg;
        errBox.classList.remove('hidden');
      } else {
        errBox.classList.add('hidden');
      }
    }

    function showAppShell(username) {
      document.getElementById('loginScreen').classList.add('hidden');
      document.getElementById('appShell').classList.remove('hidden');
      document.getElementById('staffBadge').textContent = `Staff : ${username || 'Admin'}`;
    }

    async function handleLogin(event) {
      event.preventDefault();
      const username = document.getElementById('loginUser').value.trim();
      const password = document.getElementById('loginPass').value;
      const btn = document.getElementById('loginSubmitBtn');

      btn.disabled = true;
      btn.textContent = 'Connexion...';

      try {
        const res = await fetch(`${API_BASE}/api/staff-login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.staffToken) {
          throw new Error(data.error || 'Identifiants invalides.');
        }

        localStorage.setItem(STORAGE_TOKEN_KEY, data.staffToken);
        localStorage.setItem(STORAGE_USER_KEY, data.username || username);
        document.getElementById('loginPass').value = '';
        showAppShell(data.username || username);

        const params = new URLSearchParams(window.location.search);
        const urlCode = params.get('code');
        if (urlCode) {
          loadFromApi(urlCode);
        }
      } catch (err) {
        showLoginScreen(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Se connecter';
      }
    }

    function logoutStaff() {
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      localStorage.removeItem(STORAGE_USER_KEY);
      showLoginScreen();
    }

    function esc(str) {
      return String(str ?? '').replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[m]));
    }

    function fmtDate(ms) {
      if (!ms || ms <= 0) return '-';
      const d = new Date(ms);
      if (isNaN(d.getTime())) return '-';
      return d.toLocaleString('fr-FR', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    }

    function showToast(msg, type = 'info') {
      const box = document.getElementById('statusToast');
      const inner = document.getElementById('statusToastInner');
      box.classList.remove('hidden');
      const styles = {
        info: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
        success: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
        error: 'bg-red-500/10 border-red-500/30 text-red-200'
      };
      inner.className = `px-4 py-2.5 rounded-lg text-xs font-medium border flex items-center justify-between ${styles[type] || styles.info}`;
      inner.innerHTML = `<span>${esc(msg)}</span><button onclick="document.getElementById('statusToast').classList.add('hidden')" class="ml-4 opacity-70 hover:opacity-100 cursor-pointer">✕</button>`;
    }

    async function loadFromApi(codeOverride) {
      const rawCode = (codeOverride || document.getElementById('codeInput').value || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
      if (!rawCode) {
        showToast('Entre un code de scan valide (ex: ABCD-1234).', 'error');
        return;
      }
      document.getElementById('codeInput').value = rawCode;
      showToast(`Chargement du scan #${rawCode} depuis le serveur...`, 'info');

      try {
        const res = await fetch(`${API_BASE}/api/scan?code=${encodeURIComponent(rawCode)}`, {
          headers: { 'x-staff-token': getStaffToken() }
        });
        if (res.status === 401) {
          logoutStaff();
          showLoginScreen('Ta session a expiré. Reconnecte-toi.');
          return;
        }
        const json = await res.json();
        if (!res.ok || !json.ok || !json.scan) {
          throw new Error(json.msg || 'Scan introuvable sur le serveur.');
        }
        currentScan = {
          isDemo: false,
          code: json.scan.code || rawCode,
          verdict: json.scan.verdict || 'RAS',
          counts: json.scan.counts || { high: 0, med: 0, low: 0 },
          meta: json.scan.meta || {},
          data: json.scan.data || {},
          reportText: json.scan.reportText || ''
        };
        renderAll();
        showToast(`Scan #${rawCode} chargé avec succès.`, 'success');
      } catch (err) {
        showToast(`Erreur : ${err.message}`, 'error');
      }
    }

    function handleFileImport(event) {
      const file = event.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = String(e.target.result || '');
        if (file.name.toLowerCase().endsWith('.json')) {
          try {
            const parsed = JSON.parse(content);
            const info = parsed.info || {};
            const alerts = parsed.alerts || [];
            const high = alerts.filter(a => a.l === 'ELEVE').length;
            const med = alerts.filter(a => a.l === 'MOYEN').length;
            const low = alerts.filter(a => a.l === 'FAIBLE').length;
            currentScan = {
              isDemo: false,
              code: 'LOCAL-JSON',
              verdict: high > 0 ? 'SUSPECT' : (med > 0 ? 'A VERIFIER' : 'RAS'),
              counts: { high, med, low },
              meta: {
                pc: info.pc || 'PC Local',
                user: info.user || 'Utilisateur',
                dur: info.dur || '-',
                admin: !!info.admin,
                upMin: info.up || 0,
                ran7: info.ran7 || 0,
                ranY: info.ranY || 0,
                del: info.del || 0
              },
              data: parsed,
              reportText: JSON.stringify(parsed, null, 2)
            };
            renderAll();
            showToast(`Fichier JSON "${file.name}" importé avec succès.`, 'success');
          } catch (err) {
            showToast('Fichier JSON invalide ou corrompu.', 'error');
          }
        } else {
          const verdictMatch = content.match(/VERDICT\s*:\s*(.+)/);
          const pcMatch = content.match(/PC\s+([^\s(]+)\s+\(session\s+([^)]+)\)/);
          currentScan = {
            isDemo: false,
            code: 'LOCAL-TXT',
            verdict: verdictMatch ? verdictMatch[1].trim() : 'RAPPORT TXT',
            counts: {
              high: (content.match(/\[GRAVE\]/g) || []).length,
              med: (content.match(/\[A VERIFIER\]/g) || []).length,
              low: (content.match(/\[INFO\]/g) || []).length
            },
            meta: {
              pc: pcMatch ? pcMatch[1] : file.name,
              user: pcMatch ? pcMatch[2] : '-',
              dur: '-',
              admin: content.includes('admin : oui'),
              upMin: 0, ran7: 0, ranY: 0, del: 0
            },
            data: { alerts: [], runs: [], deleted: [], usb: [], sites: [], acc: [], fv: [], info: {} },
            reportText: content
          };
          renderAll();
          switchTab('raw');
          showToast(`Rapport texte "${file.name}" chargé dans l'onglet Rapport Brut.`, 'success');
        }
      };
      reader.readAsText(file, 'utf-8');
    }

    function exportReportTxt() {
      const txt = currentScan.reportText || JSON.stringify(currentScan.data, null, 2);
      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ScanFiveM_${currentScan.meta?.pc || 'PC'}_${currentScan.code || 'export'}.txt`;
      a.click();
    }

    function copyRawReport() {
      navigator.clipboard.writeText(currentScan.reportText || '');
      showToast('Rapport brut copié dans le presse-papiers.', 'success');
    }

    function switchTab(tabId) {
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`panel-${tabId}`).classList.remove('hidden');

      document.querySelectorAll('.tab-btn').forEach(b => {
        b.classList.remove('active', 'bg-slate-800/90', 'text-white', 'border-b-2', 'border-blue-500');
        b.classList.add('text-slate-400');
      });
      const activeBtn = document.getElementById(`tab-${tabId}`);
      activeBtn.classList.add('active', 'bg-slate-800/90', 'text-white', 'border-b-2', 'border-blue-500');
      activeBtn.classList.remove('text-slate-400');
    }

    function renderAll() {
      const d = currentScan.data || {};
      const info = d.info || {};
      const meta = currentScan.meta || {};
      const counts = currentScan.counts || {};

      const vBadge = document.getElementById('verdictBadge');
      const verdict = (currentScan.verdict || 'RAS').toUpperCase();
      vBadge.textContent = verdict;
      if (verdict.includes('SUSPECT')) {
        vBadge.className = 'px-4 py-2.5 rounded-xl font-extrabold text-base tracking-wide border shadow-sm shrink-0 bg-red-500/15 text-red-400 border-red-500/40';
      } else if (verdict.includes('VERIFIER')) {
        vBadge.className = 'px-4 py-2.5 rounded-xl font-extrabold text-base tracking-wide border shadow-sm shrink-0 bg-amber-500/15 text-amber-400 border-amber-500/40';
      } else {
        vBadge.className = 'px-4 py-2.5 rounded-xl font-extrabold text-base tracking-wide border shadow-sm shrink-0 bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
      }

      document.getElementById('pcTitle').textContent = info.pc || meta.pc || 'PC Inconnu';
      document.getElementById('userPill').textContent = `Session : ${info.user || meta.user || '?'}`;

      const isAdmin = info.admin !== undefined ? info.admin : meta.admin;
      const adminPill = document.getElementById('adminPill');
      adminPill.textContent = `Admin : ${isAdmin ? 'Oui' : 'NON'}`;
      adminPill.className = isAdmin
        ? 'px-2.5 py-0.5 rounded-md text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
        : 'px-2.5 py-0.5 rounded-md text-xs font-semibold bg-red-500/10 text-red-400 border border-red-500/20';

      document.getElementById('demoPill').classList.toggle('hidden', !currentScan.isDemo);

      document.getElementById('sysSubtitle').textContent =
        `${info.win || 'Windows'} • Scan : ${fmtDate(info.start)} • Durée : ${info.dur || meta.dur || '-'}`;

      document.getElementById('statHigh').textContent = counts.high ?? (d.alerts || []).filter(a => a.l === 'ELEVE').length;
      document.getElementById('statMed').textContent = counts.med ?? (d.alerts || []).filter(a => a.l === 'MOYEN').length;
      document.getElementById('statLow').textContent = counts.low ?? (d.alerts || []).filter(a => a.l === 'FAIBLE').length;
      document.getElementById('statUp').textContent = `${info.up ?? meta.upMin ?? 0}m`;
      document.getElementById('statRan').textContent = info.ran7 ?? meta.ran7 ?? 0;
      document.getElementById('statDel').textContent = info.del ?? meta.del ?? 0;

      document.getElementById('metaBoot').textContent = fmtDate(info.boot);
      document.getElementById('metaInstall').textContent = fmtDate(info.install);
      document.getElementById('metaUuid').textContent = info.uuid || '-';
      document.getElementById('metaNote').textContent = info.ownerNote || 'Aucune anomalie de session';

      document.getElementById('badge-alerts').textContent = (d.alerts || []).length;
      document.getElementById('badge-runs').textContent = (d.runs || []).length;
      document.getElementById('badge-deleted').textContent = (d.deleted || []).length;
      document.getElementById('badge-pc').textContent = (d.acc || []).length + (d.usb || []).length;
      document.getElementById('badge-sites').textContent = (d.sites || []).length;

      renderAlerts();
      renderRuns();
      renderDeleted();
      renderPcTab();
      renderSites();
      renderRaw();
    }

    function setAlertFilter(lvl) {
      currentAlertFilter = lvl;
      document.querySelectorAll('.af-btn').forEach(b => {
        b.classList.remove('bg-blue-600', 'text-white');
        b.classList.add('bg-slate-800', 'text-slate-300');
      });
      const active = document.getElementById(`af-${lvl}`);
      active.classList.add('bg-blue-600', 'text-white');
      active.classList.remove('bg-slate-800', 'text-slate-300');
      renderAlerts();
    }

    function renderAlerts() {
      const container = document.getElementById('alertsContainer');
      const query = (document.getElementById('alertSearch').value || '').toLowerCase();
      const alerts = (currentScan.data?.alerts || []).filter(a => {
        if (currentAlertFilter !== 'ALL' && a.l !== currentAlertFilter) return false;
        if (query) {
          const blob = `${a.n} ${a.r} ${a.o} ${a.p} ${a.c}`.toLowerCase();
          if (!blob.includes(query)) return false;
        }
        return true;
      });

      if (!alerts.length) {
        container.innerHTML = `<div class="bg-card border border-slate-800 rounded-xl p-8 text-center text-sm text-slate-400">Aucune alerte ne correspond aux filtres sélectionnés.</div>`;
        return;
      }

      const badgeMap = {
        ELEVE: { label: 'GRAVE', cls: 'bg-red-500/15 text-red-400 border-red-500/30', border: 'border-l-4 border-l-red-500' },
        MOYEN: { label: 'À VÉRIFIER', cls: 'bg-amber-500/15 text-amber-400 border-amber-500/30', border: 'border-l-4 border-l-amber-500' },
        FAIBLE: { label: 'INFO', cls: 'bg-sky-500/15 text-sky-400 border-sky-500/30', border: 'border-l-4 border-l-sky-500' }
      };

      container.innerHTML = alerts.map(a => {
        const st = badgeMap[a.l] || badgeMap.FAIBLE;
        return `
          <div class="bg-card hover:bg-cardHover border border-slate-800 ${st.border} rounded-xl p-4 transition">
            <div class="flex flex-wrap items-start justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2 py-0.5 rounded text-[11px] font-bold border ${st.cls}">${st.label}</span>
                ${a.c ? `<span class="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800 text-slate-400">${esc(a.c)}</span>` : ''}
                <span class="font-bold text-sm text-white font-mono">${esc(a.n)}</span>
                ${a.o ? `<span class="text-xs text-slate-400 font-mono">[${esc(a.o)}]</span>` : ''}
              </div>
              <div class="flex items-center gap-2">
                ${a.h ? `<a href="https://www.virustotal.com/gui/file/${esc(a.h)}" target="_blank" rel="noopener" class="text-[11px] font-semibold px-2.5 py-1 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition">VirusTotal ↗</a>` : ''}
              </div>
            </div>
            <p class="text-xs sm:text-sm text-slate-300 mt-2">${esc(a.r)}</p>
            ${a.p ? `<div class="mt-2 text-[11px] font-mono text-slate-500 break-all">Chemin : ${esc(a.p)}</div>` : ''}
            ${a.dl ? `<div class="mt-1 text-[11px] font-mono text-blue-400/90 break-all">Téléchargé depuis : ${esc(a.dl)}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    function renderRuns() {
      const tbody = document.getElementById('runsTableBody');
      const query = (document.getElementById('runSearch').value || '').toLowerCase();
      const onlyFv = document.getElementById('filterFivemOnly').checked;
      const onlyDel = document.getElementById('filterDeletedRunOnly').checked;
      const onlyUns = document.getElementById('filterUnsignedOnly').checked;

      const runs = (currentScan.data?.runs || []).filter(r => {
        if (onlyFv && !r.f) return false;
        if (onlyDel && !r.d) return false;
        if (onlyUns && !r.u) return false;
        if (query && !`${r.n} ${r.p} ${r.s}`.toLowerCase().includes(query)) return false;
        return true;
      });

      if (!runs.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">Aucun lancement trouvé.</td></tr>`;
        return;
      }

      tbody.innerHTML = runs.slice(0, 500).map(r => {
        const flags = [];
        if (r.l === 'ELEVE') flags.push('<span class="px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 font-bold">GRAVE</span>');
        if (r.l === 'MOYEN') flags.push('<span class="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">À VÉRIFIER</span>');
        if (r.d) flags.push('<span class="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">SUPPRIMÉ</span>');
        if (r.u) flags.push('<span class="px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300">Non signé</span>');
        if (r.f) flags.push('<span class="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">Pendant FiveM</span>');

        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="py-2.5 px-4 font-mono text-slate-300 whitespace-nowrap">${fmtDate(r.t)}</td>
            <td class="py-2.5 px-4 font-mono font-semibold text-white">${esc(r.n)}</td>
            <td class="py-2.5 px-4 font-mono text-slate-400 max-w-xs truncate" title="${esc(r.p)}">${esc(r.p)}</td>
            <td class="py-2.5 px-4 text-slate-300">${esc(r.s)}</td>
            <td class="py-2.5 px-4 flex flex-wrap gap-1">${flags.join('') || '<span class="text-slate-600">-</span>'}</td>
          </tr>
        `;
      }).join('');
    }

    function renderDeleted() {
      const tbody = document.getElementById('delTableBody');
      const query = (document.getElementById('delSearch').value || '').toLowerCase();
      const list = (currentScan.data?.deleted || []).filter(d =>
        !query || `${d.n} ${d.f}`.toLowerCase().includes(query)
      );

      if (!list.length) {
        tbody.innerHTML = `<tr><td colspan="3" class="py-8 text-center text-slate-400">Aucun fichier supprimé dans le journal USN.</td></tr>`;
        return;
      }

      tbody.innerHTML = list.slice(0, 500).map(d => `
        <tr class="hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-4 font-mono text-slate-300 whitespace-nowrap">${fmtDate(d.t)}</td>
          <td class="py-2.5 px-4 font-mono font-semibold text-rose-300">${esc(d.n)}</td>
          <td class="py-2.5 px-4 font-mono text-slate-400 break-all">${esc(d.f || '(dossier inconnu)')}</td>
        </tr>
      `).join('');
    }

    function renderPcTab() {
      const d = currentScan.data || {};

      const accBox = document.getElementById('accListContainer');
      const accs = d.acc || [];
      accBox.innerHTML = accs.length ? accs.map(a => `
        <div class="flex items-center justify-between bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs">
          <div>
            <span class="font-bold text-blue-400">${esc(a.k)}</span>
            <span class="text-white font-semibold ml-2">${esc(a.n || 'Profil')}</span>
            <span class="font-mono text-slate-400 block mt-0.5">ID : ${esc(a.id)}</span>
          </div>
          <span class="font-mono text-slate-400">${fmtDate(a.t)}</span>
        </div>
      `).join('') : `<p class="text-xs text-slate-500">Aucun compte Steam ou Rockstar détecté.</p>`;

      const usbBox = document.getElementById('usbListContainer');
      const usbs = d.usb || [];
      usbBox.innerHTML = usbs.length ? usbs.map(u => `
        <div class="bg-slate-900/70 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-semibold text-white">${esc(u.n)}</span>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${u.p ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}">
              ${u.p ? 'Branchée' : 'Retirée'}
            </span>
          </div>
          <div class="text-slate-400 font-mono mt-1">
            Branchée : ${fmtDate(u.a)} • Retirée : ${fmtDate(u.r)}
          </div>
        </div>
      `).join('') : `<p class="text-xs text-slate-500">Aucun périphérique USB ou disque virtuel relevé.</p>`;

      const fvBox = document.getElementById('fvSessionsContainer');
      const fvs = (d.fv || []).slice().reverse();
      fvBox.innerHTML = fvs.length ? fvs.map((s, idx) => `
        <div class="flex items-center justify-between bg-slate-900/60 border border-slate-800/80 rounded-lg px-3 py-2 text-xs font-mono">
          <span class="text-slate-400">Session #${fvs.length - idx}</span>
          <span class="text-slate-200">${fmtDate(s.s)} → ${fmtDate(s.e)}</span>
        </div>
      `).join('') : `<p class="text-xs text-slate-500">Aucune session FiveM trouvée dans les logs.</p>`;

      const hwBox = document.getElementById('hwContainer');
      const hw = d.hw || currentScan.meta?.hw || {};
      hwBox.innerHTML = `
        <div class="bg-slate-900/60 border border-slate-800 rounded-lg p-3 space-y-1.5">
          <div><span class="text-slate-500">MachineGuid :</span> ${esc(hw.mg || '-')}</div>
          <div><span class="text-slate-500">UUID Hash   :</span> ${esc(hw.uuid || '-')}</div>
          <div><span class="text-slate-500">BIOS Serial :</span> ${esc(hw.bios || '-')}</div>
          <div><span class="text-slate-500">Carte Mère  :</span> ${esc(hw.board || '-')}</div>
          <div><span class="text-slate-500">Disques     :</span> ${esc((hw.disks || []).join(', ') || '-')}</div>
          <div><span class="text-slate-500">MACs        :</span> ${esc((hw.macs || []).join(', ') || '-')}</div>
        </div>
      `;
    }

    function renderSites() {
      const tbody = document.getElementById('sitesTableBody');
      const query = (document.getElementById('siteSearch').value || '').toLowerCase();
      const sites = (currentScan.data?.sites || []).filter(s =>
        !query || `${s.u} ${s.s}`.toLowerCase().includes(query)
      );

      if (!sites.length) {
        tbody.innerHTML = `<tr><td colspan="3" class="py-8 text-center text-slate-400">Aucun site suspect détecté.</td></tr>`;
        return;
      }

      tbody.innerHTML = sites.map(s => {
        const badge = s.l === 'ELEVE'
          ? '<span class="px-2 py-0.5 rounded text-[11px] font-bold bg-red-500/20 text-red-300">GRAVE</span>'
          : '<span class="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300">À VÉRIFIER</span>';
        return `
          <tr class="hover:bg-slate-800/40 transition">
            <td class="py-2.5 px-4">${badge}</td>
            <td class="py-2.5 px-4 font-mono text-blue-300 break-all">${esc(s.u)}</td>
            <td class="py-2.5 px-4 text-slate-300">${esc(s.s)}</td>
          </tr>
        `;
      }).join('');
    }

    function renderRaw() {
      const box = document.getElementById('rawReportBox');
      const q = (document.getElementById('rawSearch').value || '').trim();
      const raw = currentScan.reportText || 'Aucun rapport brut disponible.';
      if (!q) {
        box.textContent = raw;
        return;
      }
      const lines = raw.split(/\r?\n/).filter(l => l.toLowerCase().includes(q.toLowerCase()));
      box.textContent = lines.length ? lines.join('\n') : `Aucune ligne contenant "${q}".`;
    }

    (async function init() {
      switchTab('alerts');
      renderAll();

      const savedToken = getStaffToken();
      if (!savedToken) {
        showLoginScreen();
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/api/staff-verify`, {
          headers: { 'x-staff-token': savedToken }
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        showAppShell(data.username || localStorage.getItem(STORAGE_USER_KEY) || 'Staff');

        const params = new URLSearchParams(window.location.search);
        const urlCode = params.get('code');
        if (urlCode) {
          loadFromApi(urlCode);
        }
      } catch (_) {
        logoutStaff();
      }
    })();
  </script>
</body>
</html>
