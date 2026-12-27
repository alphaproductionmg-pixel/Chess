// α Chess — test E2E (2 onglets simulés) : compte → partie → coups Realtime → mat → historique
// Exécute : node test/e2e.mjs
import fs from "node:fs";
import { createRequire } from "node:module";
import { JSDOM } from "jsdom";
import { Chess } from "../vendor/chess.js";

const require = createRequire(import.meta.url);
// (import jsdom via package.json type module)

// ==================== BACKEND MOCK (RLS + Realtime) ====================
const uid = () => crypto.randomUUID();

class Backend {
  constructor() {
    this.users = [];
    this.tables = { profiles: [], games: [], moves: [] };
    this.channels = new Set();
  }
  broadcast(table, event, row) {
    for (const ch of this.channels) {
      for (const e of ch.entries) {
        if (e.table !== table || e.event !== event) continue;
        if (e.filter && !matchFilter(e.filter, row)) continue;
        try { e.cb({ new: row }); } catch (err) { console.error("listener error:", err); }
      }
    }
  }
}

function matchFilter(filter, row) {
  // format « col=eq.valeur »
  const m = /^(\w+)=eq\.(.+)$/.exec(filter);
  if (!m) return true;
  return String(row[m[1]]) === m[2];
}

function parseOr(str) {
  return str.split(",").map((cond) => {
    const [field, op, ...rest] = cond.split(".");
    return { field, op, value: rest.join(".") };
  });
}

function project(row, cols) {
  if (!cols || cols.trim() === "*") return { ...row };
  const out = {};
  for (const part of cols.split(",")) {
    const p = part.trim();
    if (p === "*") { Object.assign(out, row); continue; }
    const m = /^(\w+):(\w+)!(\w+)\((\w+)\)$/.exec(p);
    if (m) {
      const [, alias, table, fk, field] = m;
      const column = fk.replace(/^games_/, "").replace(/_fkey$/, "");
      const ref = backend.tables[table].find((r) => r.id === row[column]);
      out[alias] = ref ? { [field]: ref[field] } : null;
    } else {
      out[p] = row[p];
    }
  }
  return out;
}

const backend = new Backend();

function createMockClient() {
  const auth = { session: null, user: null, listeners: [] };

  function requireSession() {
    if (!auth.session) throw new Error("not authenticated");
    return auth.user.id;
  }

  function from(table) {
    const q = { op: "select", cols: "*", filters: [], or: null, order: null, limit: null, payload: null, mode: null };
    const api = {
      select(cols) { if (q.op === "select") q.cols = cols || "*"; return api; },
      insert(payload) { q.op = "insert"; q.payload = Array.isArray(payload) ? payload : [payload]; return api; },
      update(payload) { q.op = "update"; q.payload = payload; return api; },
      eq(field, value) { q.filters.push({ field, value }); return api; },
      or(str) { q.or = str; return api; },
      order(col, opts = {}) { q.order = { col, asc: opts.ascending !== false }; return api; },
      limit(n) { q.limit = n; return api; },
      single() { q.mode = "single"; return api; },
      maybeSingle() { q.mode = "maybe"; return api; },
      then(resolve, reject) { return exec().then(resolve, reject); },
    };

    async function exec() {
      const me = auth.user?.id ?? null;
      const rows = backend.tables[table];

      if (q.op === "select") {
        let out = rows.filter((r) => {
          // --- RLS ---
          if (table === "games") return me && (r.white_player === me || r.black_player === me || r.status === "waiting");
          if (table === "moves") {
            const g = backend.tables.games.find((x) => x.id === r.game_id);
            return !!g && me && (g.white_player === me || g.black_player === me);
          }
          if (table === "profiles") return !!me;
          return true;
        });
        for (const f of q.filters) out = out.filter((r) => String(r[f.field]) === String(f.value));
        if (q.or) {
          const conds = parseOr(q.or);
          out = out.filter((r) => conds.some((c) => String(r[c.field]) === String(c.value)));
        }
        if (q.order) {
          const { col, asc } = q.order;
          out = [...out].sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (asc ? 1 : -1));
        }
        if (q.limit) out = out.slice(0, q.limit);
        const projected = out.map((r) => project(r, q.cols));
        if (q.mode === "single") {
          if (projected.length !== 1) return { data: null, error: { message: "Expected 1 row" } };
          return { data: projected[0], error: null };
        }
        if (q.mode === "maybe") return { data: projected[0] ?? null, error: null };
        return { data: projected, error: null };
      }

      if (q.op === "insert") {
        const me2 = requireSession();
        const inserted = [];
        for (const p of q.payload) {
          if (table === "games") {
            // RLS with check : white = moi, status waiting
            if (p.white_player !== me2 || p.status !== "waiting")
              return { data: null, error: { message: "RLS: insert games refusé" } };
          }
          if (table === "moves") {
            const g = backend.tables.games.find((x) => x.id === p.game_id);
            const participant = g && (g.white_player === me2 || g.black_player === me2);
            if (p.player !== me2 || !g || g.status !== "active" || !participant)
              return { data: null, error: { message: "RLS: insert moves refusé" } };
            if (backend.tables.moves.some((m) => m.game_id === p.game_id && m.move_number === p.move_number))
              return { data: null, error: { message: "duplicate move_number" } };
          }
          const row = { id: table === "moves" ? backend.tables.moves.length + 1 : uid(), created_at: new Date().toISOString(), ...p };
          backend.tables[table].push(row);
          inserted.push(row);
          backend.broadcast(table, "INSERT", row);
        }
        const projected = inserted.map((r) => project(r, q.cols === "*" ? "*" : q.cols));
        if (q.mode === "single") return { data: projected[0], error: null };
        if (q.mode === "maybe") return { data: projected[0] ?? null, error: null };
        return { data: projected, error: null };
      }

      if (q.op === "update") {
        const me2 = requireSession();
        const targets = rows.filter((r) => {
          for (const f of q.filters) if (String(r[f.field]) !== String(f.value)) return false;
          // RLS using
          if (table === "games") {
            const joinable = r.status === "waiting" && me2 !== r.white_player && r.black_player == null;
            const participant = r.white_player === me2 || r.black_player === me2;
            return joinable || participant;
          }
          return true;
        });
        for (const r of targets) {
          const next = { ...r, ...q.payload };
          if (table === "games") {
            const participant = next.white_player === me2 || next.black_player === me2;
            if (!participant) return { data: null, error: { message: "RLS: update games refusé (with check)" } };
          }
          Object.assign(r, q.payload, { updated_at: new Date().toISOString() });
          backend.broadcast(table, "UPDATE", { ...r });
        }
        const projected = targets.map((r) => project(r, q.cols === "*" ? "*" : q.cols));
        if (q.mode === "single") return { data: projected[0] ?? null, error: projected.length ? null : { message: "no row" } };
        if (q.mode === "maybe") return { data: projected[0] ?? null, error: null };
        return { data: projected, error: null };
      }
      return { data: null, error: { message: "op inconnu" } };
    }
    return api;
  }

  const client = {
    auth: {
      async signUp({ email, password, options = {} }) {
        if (!password || password.length < 6) return { data: null, error: { message: "Password trop court" } };
        if (backend.users.some((u) => u.email === email)) return { data: null, error: { message: "Utilisateur déjà inscrit" } };
        const user = { id: uid(), email, user_metadata: options.data || {} };
        backend.users.push(user);
        // trigger handle_new_user
        backend.tables.profiles.push({
          id: user.id,
          username: options.data?.username || email.split("@")[0],
          created_at: new Date().toISOString(),
        });
        const session = { user };
        auth.session = session; auth.user = user;
        return { data: { user, session }, error: null };
      },
      async signInWithPassword({ email, password }) {
        const user = backend.users.find((u) => u.email === email && password?.length >= 6);
        if (!user) return { data: null, error: { message: "Identifiants invalides" } };
        auth.session = { user }; auth.user = user;
        return { data: { user, session: auth.session }, error: null };
      },
      async getSession() { return { data: { session: auth.session } }; },
      async signOut() {
        auth.session = null; auth.user = null;
        auth.listeners.forEach((cb) => cb("SIGNED_OUT", null));
        return { error: null };
      },
      onAuthStateChange(cb) { auth.listeners.push(cb); return { data: { subscription: {} } }; },
    },
    from,
    channel(name) {
      const ch = {
        name, entries: [],
        on(_evt, filter, cb) { ch.entries.push({ table: filter.table, event: filter.event, filter: filter.filter, cb }); return ch; },
        subscribe() { backend.channels.add(ch); return ch; },
      };
      return ch;
    },
    removeChannel(ch) { backend.channels.delete(ch); return { error: null }; },
  };
  return client;
}

// ==================== ONGLET (DOM + app.js) ====================
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const parcoursSrc = fs.readFileSync(new URL("../parcours.js", import.meta.url), "utf8");
const openingsSrc = fs.readFileSync(new URL("../openings.js", import.meta.url), "utf8");
const appSrc = fs
  .readFileSync(new URL("../app.js", import.meta.url), "utf8")
  .replace(/import\s*\{\s*Chess\s*\}\s*from\s*"[^"]+";/, "const { Chess } = window.__ChessLib;");

function makeTab() {
  const { VirtualConsole } = require("jsdom");
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => console.error("   [jsdom]", e.message, e.detail?.message || ""));
  vc.on("error", (...a) => console.error("   [console.error]", ...a));
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "https://alpha-chess.vercel.app/", virtualConsole: vc });
  const w = dom.window;
  w.APP_CONFIG = { SUPABASE_URL: "https://mock.supabase.co", SUPABASE_ANON_KEY: "anon-mock" };
  w.supabase = { createClient: () => createMockClient() };
  w.__ChessLib = { Chess };
  w.confirm = () => true;
  w.eval(parcoursSrc);
  w.eval(openingsSrc);
  w.eval(appSrc);
  const $ = (id) => w.document.getElementById(id);
  const qs = (sel) => w.document.querySelector(sel);
  const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
  const click = (elOrId) => {
    const el = typeof elOrId === "string" ? $(elOrId) : elOrId;
    if (!el) throw new Error("élément introuvable: " + elOrId);
    el.click();
  };
  const submit = (id) => $(id).dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  const square = (name) => qs(`#board [data-square="${name}"]`);
  const moveCount = () => $("move-list").querySelectorAll(".san").length;
  const status = () => $("game-status").textContent;
  return { w, $, qs, wait, click, submit, square, moveCount, status, dom };
}

let failures = 0;
function check(label, cond, extra = "") {
  if (cond) console.log("  ✅ " + label);
  else { failures++; console.log("  ❌ " + label + (extra ? " → " + extra : "")); }
}

// ==================== SCÉNARIO ====================
console.log("\n— Onglet A : inscription —");
const A = makeTab();
await A.wait(80);
check("écran d'auth affiché", !A.$("screen-auth").classList.contains("hidden"));
check("titre = α Chess", A.w.document.title === "α Chess", A.w.document.title);

A.$("signup-username").value = "Alice";
A.$("signup-email").value = "alice@test.mg";
A.$("signup-password").value = "secret123";
A.submit("form-signup");
await A.wait(120);
check("A connecté → accueil visible", !A.$("screen-home").classList.contains("hidden"));
check("pseudo affiché", A.$("sidebar-name").textContent === "α Alice", A.$("sidebar-name").textContent);
check("nav visible", !A.$("topnav").classList.contains("hidden"));

console.log("\n— Onglet B : inscription —");
const B = makeTab();
await B.wait(80);
B.$("signup-username").value = "Bob";
B.$("signup-email").value = "bob@test.mg";
B.$("signup-password").value = "secret456";
B.submit("form-signup");
await B.wait(120);
check("B connecté → accueil", !B.$("screen-home").classList.contains("hidden"));

console.log("\n— Création de partie (A) —");
A.click("btn-new-game");
await A.wait(120);
if (A.$("screen-game").classList.contains("hidden")) {
  console.log("   [debug] home-error =", JSON.stringify(A.$("home-error").textContent),
              "| hidden =", A.$("home-error").classList.contains("hidden"));
}
check("A sur l'écran de partie", !A.$("screen-game").classList.contains("hidden"));
const code = A.$("game-code").textContent;
check("code à 6 caractères", /^[A-Z2-9]{6}$/.test(code), code);
check("statut en attente", A.status().includes("En attente"), A.status());
check("plateau rendu (64 cases)", A.$("board").children.length === 64);

console.log("\n— Rejoindre par code (B) —");
B.$("join-code").value = code.toLowerCase(); // minuscules acceptés
B.click("btn-join");
await B.wait(150);
check("B sur l'écran de partie", !B.$("screen-game").classList.contains("hidden"));
if (B.$("board").children.length !== 64) {
  console.log("   [debug] B board children =", B.$("board").children.length,
    "| first squares =", [...B.$("board").children].slice(0, 3).map((c) => c.dataset.square).join(","));
}
check("B joue les Noirs (plateau retourné : a8 en haut-gauche pour blanc → pour B e1…)", !!B.square("e1"));
check("A a été notifié du join (statut actif)", A.status().includes("À vous de jouer"), A.status());
check("B attend le coup blanc", A.status() !== "" && B.status().includes("adversaire"), B.status());

console.log("\n— Coup temps réel : A joue f2-f3 —");
process.on("unhandledRejection", (e) => { console.error("   [unhandledRejection]", e?.message || e); });
if (A.$("board").children.length !== 64) {
  console.log("   [debug] A board children =", A.$("board").children.length,
    "| squares =", [...A.$("board").children].slice(0, 5).map((c) => c.dataset.square).join(","));
}
async function play(tab, from, to) {
  tab.click(tab.square(from));
  await tab.wait(30);
  tab.click(tab.square(to));
  await tab.wait(130);
}
A.click(A.square("f2"));
await A.wait(30);
check("sélection surlignée", !!A.w.document.querySelector(".square.selected"));
A.click(A.square("f3"));
await A.wait(130);
check("B reçoit le coup (1 coup dans la liste)", B.moveCount() === 1, "got " + B.moveCount());
check("B : à son tour", B.status().includes("À vous de jouer"), B.status());
check("B : dernier coup surligné", !!B.w.document.querySelector(".square.last-move"));

console.log("\n— Tentative hors tour : B tente de jouer les Blancs —");
const before = B.moveCount();
B.click(B.square("e2")); // case blanche : pièce non sélectionnable pour les Noirs
await B.wait(30);
B.click(B.square("e4"));
await B.wait(80);
check("coup bloqué (pas de mouvement)", B.moveCount() === before, `${B.moveCount()} vs ${before}`);

console.log("\n— Mat du coureur fou : 1. f3 e5 2. g4 Qh4# —");
await play(B, "e7", "e5"); // B reçoit bien son tour
check("A reçoit le coup (2 coups)", A.moveCount() === 2, "got " + A.moveCount());
await play(A, "g2", "g4");
await play(B, "d8", "h4");
await A.wait(150);
check("partie terminée pour A", A.status().includes("Défaite"), A.status());
check("partie terminée pour B", B.status().includes("Victoire"), B.status());
check("A : 4 coups", A.moveCount() === 4, "got " + A.moveCount());

console.log("\n— Historique & stats —");
A.click("btn-leave");
await A.wait(120);
check("A retour accueil", !A.$("screen-home").classList.contains("hidden"));
check("A : 1 défaite", A.$("stat-losses").textContent === "1", A.$("stat-losses").textContent);
check("A : 1 partie jouée", A.$("stat-total").textContent === "1");
const histA = A.$("history-list").textContent;
check("A : historique affiche Défaite", histA.includes("Défaite"), histA);

B.click("btn-leave");
await B.wait(120);
check("B : 1 victoire", B.$("stat-wins").textContent === "1", B.$("stat-wins").textContent);
check("B : historique affiche Victoire", B.$("history-list").textContent.includes("Victoire"));

console.log("\n— Reconnexion (session persistée) —");
const A2 = makeTab(); // même « navigateur » simulé : nouveau client = nouvelle session mock
await A2.wait(80);
check("nouvel onglet sans session → auth", !A2.$("screen-auth").classList.contains("hidden"));

// ==================== SOLO VS IA ====================
console.log("\n— Onglet C : Solo vs IA —");
const C = makeTab();
await C.wait(80);
C.$("signup-username").value = "Carla";
C.$("signup-email").value = "carla@test.mg";
C.$("signup-password").value = "secret789";
C.submit("form-signup");
await C.wait(120);
check("C connecté → accueil", !C.$("screen-home").classList.contains("hidden"));

C.click("btn-solo");
await C.wait(120);
check("C sur l'écran de partie (solo)", !C.$("screen-game").classList.contains("hidden"));
check("solo : 64 cases", C.$("board").children.length === 64, `${C.$("board").children.length}`);
check("solo : pièces Staunton en SVG", !!C.qs("#board .piece-wrap svg"));
check("solo : 32 pièces rendues", C.qs("#board").querySelectorAll(".piece-wrap").length === 32,
  `${C.qs("#board").querySelectorAll(".piece-wrap").length}`);
check("solo : contrôles IA visibles", !C.$("solo-controls").classList.contains("hidden"));
check("solo : code de partie masqué", C.$("code-box").classList.contains("hidden"));
check("solo : bouton annuler visible", !C.$("btn-undo").classList.contains("hidden"));
check("solo : annuler désinitialement", C.$("btn-undo").disabled);
check("solo : coordonnées affichées", !!C.qs("#board .coord-r") && !!C.qs("#board .coord-f"));
check("solo : dot du tour actif (Blancs = vous)", C.$("self-dot").classList.contains("active"));
check("solo : sélecteur difficulté = Moyen", C.$("solo-difficulty").value === "2");
check("solo : aucun appel réseau (statut actif)", C.status().includes("vous"), C.status());

console.log("\n— Solo : coup humain + réponse de l'IA —");
C.click(C.square("e2"));
await C.wait(30);
C.click(C.square("e4"));
await C.wait(70); // < délai de réflexion de l'IA (160 ms)
check("solo : l'IA réfléchit (statut)", C.status().includes("IA réfléchit"), C.status());
await C.wait(900); // setTimeout 160 ms + recherche minimax
check("solo : l'IA a répondu (2 coups)", C.moveCount() === 2, `moves=${C.moveCount()}`);
check("solo : à vous de jouer après l'IA", C.status().includes("vous"), C.status());
check("solo : dernier coup surligné", !!C.qs("#board .square.last-move"));
check("solo : annuler réactif", !C.$("btn-undo").disabled);

console.log("\n— Solo : annulation —");
C.click("btn-undo");
await C.wait(80);
check("solo : annulation des 2 plis", C.moveCount() === 0, `moves=${C.moveCount()}`);
check("solo : sélection conservée du trait", C.status().includes("Blancs"), C.status());

console.log("\n— Solo : changement de difficulté + inversion —");
C.$("solo-difficulty").value = "1";
C.$("solo-difficulty").dispatchEvent(new C.w.Event("change", { bubbles: true }));
check("solo : difficulté Facile enregistrée", C.qs("#solo-difficulty").value === "1");
C.click("btn-flip");
await C.wait(60);
check("solo : inversion du plateau (64 cases)", C.$("board").children.length === 64);
check("solo : cases toujours présentes", !!C.square("e1") && !!C.square("a8"));
C.click("btn-flip"); // remettre dans le sens normal

console.log("\n— Solo : abandon → modale → Rejouer —");
C.click("btn-resign"); // confirm() mocké à true
await C.wait(80);
check("solo : abandon → partie terminée", C.status().includes("Défaite"), C.status());
check("solo : modale de fin ouverte", C.$("gameover-modal").classList.contains("open"));
check("solo : modale d'abandon sans texte « Échec et mat »", !C.$("gameover-reason").textContent.includes("Échec et mat") && C.$("gameover-title").textContent === "Abandon", C.$("gameover-reason").textContent);
C.click("btn-modal-new");
await C.wait(80);
check("solo : Rejouer → partie active", C.status().includes("Blancs"), C.status());
check("solo : Rejouer → plateau remis à zéro", C.moveCount() === 0);
check("solo : Rejouer → modale fermée", !C.$("gameover-modal").classList.contains("open"));

console.log("\n— Solo : retour accueil puis le mode en ligne reste fonctionnel —");
C.click("btn-leave");
await C.wait(120);
check("C retour accueil", !C.$("screen-home").classList.contains("hidden"));
check("accueil : bouton solo toujours là", !!C.$("btn-solo"));
check("accueil : bouton en ligne toujours là", !!C.$("btn-new-game"));

console.log("\n— Apparence : vue Paramètres (thème + contraste) —");
check("apparence : thème initial classic", C.qs("body").dataset.theme === "classic", C.qs("body").dataset.theme);
check("apparence : contraste initial normal", C.qs("body").dataset.contrast === "normal", C.qs("body").dataset.contrast);
C.click(C.qs('.nav-btn[data-view="settings"]'));
await C.wait(60);
check("paramètres : vue affichée", !C.$("screen-settings").classList.contains("hidden"));
check("paramètres : sidebar active", C.qs('.nav-btn[data-view="settings"]').classList.contains("active"));
C.click(C.qs('.swatch-btn[data-theme="wood"]'));
await C.wait(40);
check("apparence : thème Bois appliqué au body", C.qs("body").dataset.theme === "wood", C.qs("body").dataset.theme);
check("apparence : vignette Bois sélectionnée", C.qs('.swatch-btn[data-theme="wood"]').classList.contains("selected"));
C.click(C.qs('.choice-chip[data-contrast="high"]'));
await C.wait(40);
check("apparence : contraste Élevé appliqué", C.qs("body").dataset.contrast === "high", C.qs("body").dataset.contrast);
let storedAppearance = null;
try { storedAppearance = C.w.localStorage.getItem("alpha_chess_appearance_v1"); } catch (_) {}
check("apparence : préférence mémorisée (localStorage)",
  !!storedAppearance && storedAppearance.includes('"wood"') && storedAppearance.includes('"high"'),
  String(storedAppearance));

console.log("\n— Bascules d'affichage (coords / légaux / son / barre d'analyse) —");
C.click(C.qs('.nav-btn[data-view="home"]'));
await C.wait(100);
C.click("btn-solo");
await C.wait(100);
check("affichage : coordonnées présentes par défaut", !!C.qs("#board .coord-r") && !!C.qs("#board .coord-f"));
check("affichage : carte d'analyse masquée pendant la partie (défaut)", C.$("analysis-card").classList.contains("hidden"));
check("affichage : barre d'éval masquée pendant la partie (défaut)", C.$("eval-bar").classList.contains("hidden"));
C.click(C.square("e2"));
await C.wait(30);
check("affichage : indicateurs légaux présents par défaut", !!C.qs("#board .dot"));
C.click(C.qs('.nav-btn[data-view="settings"]'));
await C.wait(50);
C.$("opt-coords").click();
await C.wait(60);
check("affichage : coordonnées masquées sur le plateau", !C.qs("#board .coord-r") && !C.qs("#board .coord-f"));
check("affichage : interrupteur coordonnées décoché", !C.$("opt-coords").checked);
C.$("opt-legal-dots").click();
await C.wait(60);
check("affichage : indicateurs légaux masqués", !C.qs("#board .dot"));
C.$("opt-sound").click();
C.$("opt-eval-bar").click();
await C.wait(60);
let storedDisplay = null;
try { storedDisplay = C.w.localStorage.getItem("alpha_chess_appearance_v1"); } catch (_) {}
check("affichage : son coupé + mémorisé",
  !C.$("opt-sound").checked && !!storedDisplay && storedDisplay.includes('"sound":false'),
  String(storedDisplay));
check("affichage : barre d'analyse désactivée (carte + barre masquées)",
  C.$("analysis-card").classList.contains("hidden") && C.$("eval-bar").classList.contains("hidden"));
check("affichage : sélection conservée malgré le rendu", !!C.qs("#board .square.selected"));
C.$("opt-coords").click();
C.$("opt-legal-dots").click();
C.$("opt-sound").click();
C.$("opt-eval-bar").click();
await C.wait(60);
check("affichage : bascules restaurées",
  C.$("opt-coords").checked && C.$("opt-legal-dots").checked && C.$("opt-sound").checked && C.$("opt-eval-bar").checked
  && !!C.qs("#board .coord-r") && !!C.qs("#board .dot"));
C.click(C.qs('.nav-btn[data-view="game"]'));
await C.wait(60);
check("retour Échiquier : vue partie + réglages appliqués",
  !C.$("screen-game").classList.contains("hidden") && !!C.qs("#board .coord-r"));

console.log("\n— Mode & Cadence : partie locale 2 joueurs + pendule —");
C.click(C.qs('.nav-btn[data-view="setup"]'));
await C.wait(50);
check("setup : vue affichée", !C.$("screen-setup").classList.contains("hidden"));
C.click(C.qs('.choice-chip[data-mode="pvp"]'));
await C.wait(30);
check("setup : mode 2 Joueurs sélectionné", C.qs('.choice-chip[data-mode="pvp"]').classList.contains("selected"));
check("setup : bloc difficulté masqué hors IA", C.$("ai-diff-wrap").classList.contains("hidden"));
C.click(C.qs('.cadence-btn[data-tc="180,2"]'));
await C.wait(30);
check("setup : cadence 3+2 sélectionnée", C.qs('.cadence-btn[data-tc="180,2"]').classList.contains("selected"));
C.click("launch-game");
await C.wait(100);
check("setup : partie locale lancée", !C.$("screen-game").classList.contains("hidden"));
check("setup : statut 2 joueurs", C.status().includes("2 joueurs"), C.status());
check("setup : pendule affichée (3:00)", C.$("clock-bottom").textContent === "3:00", C.$("clock-bottom").textContent);
check("setup : badge cadence 3+2", C.$("cadence-badge").textContent === "3+2", C.$("cadence-badge").textContent);
C.click(C.square("e2")); await C.wait(25); C.click(C.square("e4")); await C.wait(70);
check("local : coup des Blancs accepté", C.moveCount() === 1, `moves=${C.moveCount()}`);
check("local : pendule du haut active (trait Noirs)", C.$("clock-top").classList.contains("active"));
C.click(C.square("e7")); await C.wait(25); C.click(C.square("e5")); await C.wait(70);
check("local : coup des Noirs accepté (les deux côtés jouables)", C.moveCount() === 2, `moves=${C.moveCount()}`);
check("local : pendule du bas active (trait Blancs)", C.$("clock-bottom").classList.contains("active"));

console.log("\n— Analyse libre + barre d'analyse + indice —");
C.click("btn-leave"); await C.wait(110);
C.click(C.qs('.nav-btn[data-view="setup"]')); await C.wait(50);
C.click(C.qs('.choice-chip[data-mode="analysis"]')); await C.wait(30);
C.click("launch-game"); await C.wait(100);
check("analyse : statut Analyse libre", C.status().includes("Analyse libre"), C.status());
check("analyse : carte d'analyse visible", !C.$("analysis-card").classList.contains("hidden"));
check("analyse : évaluation chiffrée", /[-+\d]/.test(C.$("live-eval").textContent), C.$("live-eval").textContent);
check("analyse : meilleur coup calculé", C.$("best-move").textContent !== "—", C.$("best-move").textContent);
check("analyse : pendule ∞", C.$("clock-bottom").textContent === "∞", C.$("clock-bottom").textContent);
C.click("btn-hint");
await C.wait(70);
check("analyse : flèche d'indice dessinée", (C.$("hint-arrow").innerHTML || "").includes("<line"),
  (C.$("hint-arrow").innerHTML || "").slice(0, 60));

console.log("\n— Académie : données du parcours (Drive) —");
const PARC = C.w.PARCOURS;
check("parcours : 12 leçons fournies", !!PARC && PARC.lessons.length === 12, PARC ? String(PARC.lessons.length) : "absent");
check("parcours : contenu présent pour les 12 leçons", PARC.lessons.every((L) => L.blocks.length > 0));
check("parcours : 10 questions de contrôle", PARC.checks.length === 10, String(PARC.checks.length));
check("exercices : 100 Débutant dans la bande 400–799",
  PARC.banks.debutant.length === 100 && PARC.banks.debutant.every((p) => p.r >= 400 && p.r <= 799),
  `${PARC.banks.debutant.length} · ${Math.min(...PARC.banks.debutant.map((p) => p.r))}-${Math.max(...PARC.banks.debutant.map((p) => p.r))}`);
check("exercices : 100 Débutant avancé dans la bande 800–1199",
  PARC.banks.debutant_avance.length === 100 && PARC.banks.debutant_avance.every((p) => p.r >= 800 && p.r <= 1199),
  `${PARC.banks.debutant_avance.length} · ${Math.min(...PARC.banks.debutant_avance.map((p) => p.r))}-${Math.max(...PARC.banks.debutant_avance.map((p) => p.r))}`);
check("exercices : puzzle_fen / solution_uci / side_to_solve / lien source fournis",
  [...PARC.banks.debutant, ...PARC.banks.debutant_avance].every(
    (p) => p.fen && p.uci && p.side && p.game.startsWith("http")));
{
  // Valide les 200 positions avec le moteur chess.js du projet (aucun autre moteur).
  let dataOk = true, dataErr = "";
  for (const bank of ["debutant", "debutant_avance"]) {
    for (const p of PARC.banks[bank]) {
      try {
        const g = new Chess(p.fen);
        if ((g.turn() === "w" ? "white" : "black") !== p.side) throw new Error("side_to_solve ≠ trait");
        const plies = p.uci.split(" ");
        if (plies.length !== 2 * p.n - 1) throw new Error("longueur solution");
        for (const u of plies) {
          g.move(u.length === 5
            ? { from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }
            : { from: u.slice(0, 2), to: u.slice(2, 4) });
        }
      } catch (e) { dataOk = false; dataErr = `${p.id} : ${e.message}`; break; }
    }
    if (!dataOk) break;
  }
  check("exercices : 200 FEN valides + solutions complètes jouables (chess.js)", dataOk, dataErr);
}

console.log("\n— Académie : navigation & 12 leçons —");
C.click(C.qs('.nav-btn[data-view="academy"]'));
await C.wait(90);
check("académie : vue affichée", !C.$("screen-academy").classList.contains("hidden"));
check("académie : entrée de navigation « Académie »",
  C.qs('.nav-btn[data-view="academy"]').textContent.includes("Académie"),
  C.qs('.nav-btn[data-view="academy"]').textContent);
check("académie : 4 onglets (Parcours, Contrôle, Débutant, Avancé)",
  C.w.document.querySelectorAll(".tab-btn[data-cat]").length === 4);
let cards = C.$("lesson-list").querySelectorAll(".lesson-card");
check("leçons : 12 cartes dans l'ordre (L01 → L12)",
  cards.length === 12 && cards[0].dataset.lesson === "L01" && cards[11].dataset.lesson === "L12",
  `${cards.length} · ${cards[0]?.dataset.lesson}→${cards[11]?.dataset.lesson}`);
check("leçons : L01 ouverte, L02 verrouillée",
  !cards[0].classList.contains("locked") && cards[1].classList.contains("locked"));
check("leçons : progression 0 / 12", C.$("tab-lessons-progress").textContent === "0 / 12",
  C.$("tab-lessons-progress").textContent);

C.click(cards[0]); await C.wait(50);
check("leçon 1 : détail affiché", !C.$("lesson-detail").classList.contains("hidden") &&
  C.$("lesson-title").textContent.includes("chiquier"), C.$("lesson-title").textContent);
check("leçon 1 : contenu rendu (« 64 cases »)", C.$("lesson-content").innerHTML.includes("64 cases"));
check("leçon 1 : mini-vérification présente", C.$("lesson-checks").querySelectorAll(".check-item").length === 1);
C.click(C.qs("#lesson-checks .check-btn")); await C.wait(20);
check("leçon 1 : réponse de vérification révélée",
  !C.$("lesson-checks").querySelector(".check-a").classList.contains("hidden"));
C.click("lesson-done-btn"); await C.wait(50);
check("leçon 1 terminée → leçon 2 ouverte automatiquement",
  C.$("lesson-num").textContent.includes("2"), C.$("lesson-num").textContent);
check("leçons : progression 1 / 12", C.$("tab-lessons-progress").textContent === "1 / 12",
  C.$("tab-lessons-progress").textContent);
check("leçons : progression mémorisée (localStorage)",
  (C.w.localStorage.getItem("alpha_chess_parcours_v1") || "").includes("L01"));
C.click("lesson-back"); await C.wait(30);
cards = C.$("lesson-list").querySelectorAll(".lesson-card");
check("leçons : L01 ✓ terminée, L02 ouverte, L03 verrouillée",
  cards[0].classList.contains("done") && !cards[1].classList.contains("locked") && cards[2].classList.contains("locked"));

console.log("\n— Académie : verrous des banques —");
C.click(C.qs('.tab-btn[data-cat="debutant"]')); await C.wait(50);
check("Débutant : verrouillé tant que le parcours n'est pas fini",
  !C.$("exo-lock").classList.contains("hidden") && C.$("exo-play").classList.contains("hidden"));
check("Débutant : message de verrou explicite",
  C.$("lock-text").textContent.includes("leçons"), C.$("lock-text").textContent);
C.click(C.qs('.tab-btn[data-cat="debutant_avance"]')); await C.wait(40);
check("Avancé : verrouillé tant que le contrôle n'est pas réussi",
  !C.$("exo-lock").classList.contains("hidden"));
check("Avancé : cadenas visible sur l'onglet", !C.$("tab-avance-lock").classList.contains("hidden"));

console.log("\n— Académie : fin du parcours (12 leçons) —");
C.click(C.qs('.tab-btn[data-cat="parcours"]')); await C.wait(30);
cards = C.$("lesson-list").querySelectorAll(".lesson-card");
C.click(cards[1]); await C.wait(30);
check("leçon suivante bloquée avant « terminée »",
  (C.click("lesson-next-btn"), C.$("lesson-num").textContent.includes("2")), C.$("lesson-num").textContent);
for (let i = 0; i < 11; i++) { C.click("lesson-done-btn"); await C.wait(25); }
check("parcours terminé : progression 12 / 12", C.$("tab-lessons-progress").textContent === "12 / 12",
  C.$("tab-lessons-progress").textContent);
check("Débutant : cadenas de l'onglet disparu", C.$("tab-debutant-lock").classList.contains("hidden"));

console.log("\n— Académie : contrôle (quiz 10 questions) —");
C.click(C.qs('.tab-btn[data-cat="controle"]')); await C.wait(40);
check("contrôle : écran d'intro affiché", !C.$("quiz-intro").classList.contains("hidden"));
C.click("quiz-start-btn"); await C.wait(30);
check("contrôle : question 1 / 10", C.$("quiz-progress").textContent.includes("1 / 10"),
  C.$("quiz-progress").textContent);
// Passage raté : « à revoir » partout → avancé reste verrouillé.
for (let i = 0; i < 10; i++) {
  C.click("quiz-reveal-btn"); await C.wait(15);
  C.click("quiz-dont-btn"); await C.wait(15);
}
check("contrôle : résultat d'échec affiché (0 / 10)", C.$("quiz-result").textContent.includes("0 / 10"),
  C.$("quiz-result").textContent.slice(0, 60));
check("Avancé : toujours verrouillé après échec", !C.$("tab-avance-lock").classList.contains("hidden"));
// Passage réussi : « je la savais » partout → avancé débloqué.
C.click("quiz-restart-btn"); await C.wait(30);
for (let i = 0; i < 10; i++) {
  C.click("quiz-reveal-btn"); await C.wait(15);
  C.click("quiz-know-btn"); await C.wait(15);
}
check("contrôle : réussi (10 / 10)", C.$("quiz-result").textContent.includes("10 / 10"),
  C.$("quiz-result").textContent.slice(0, 60));
check("Avancé : débloqué après réussite du contrôle", C.$("tab-avance-lock").classList.contains("hidden"));
check("contrôle : réussite mémorisée (localStorage)",
  (C.w.localStorage.getItem("alpha_chess_parcours_v1") || "").includes("quizPassed"));

console.log("\n— Académie : exercices Débutant —");
C.click(C.qs('.tab-btn[data-cat="debutant"]')); await C.wait(60);
check("Débutant : plateau affiché (64 cases)", C.$("puzzle-board").children.length === 64,
  `${C.$("puzzle-board").children.length}`);
check("Débutant : premier exercice affiché", C.$("puzzle-title").textContent.startsWith("Exercice 1 ·"),
  C.$("puzzle-title").textContent);
check("notation : rating puzzle Glicko-2 affiché", C.$("puzzle-rating").textContent.includes("Glicko-2"),
  C.$("puzzle-rating").textContent);
check("notation : mention « pas l'Elo FIDE » visible",
  C.$("rating-note").textContent.includes("Glicko-2") && C.$("rating-note").textContent.includes("Elo FIDE"));
check("Débutant : progression 0 / 100", C.$("puzzle-progress").textContent === "0 / 100",
  C.$("puzzle-progress").textContent);
check("orientation : Blancs en bas (première case a8)",
  C.$("puzzle-board").firstElementChild.dataset.square === "a8",
  C.$("puzzle-board").firstElementChild.dataset.square);
// puzzle_fen tel quel : le coup de mise en place (a2a1=Q) est déjà appliqué.
check("FEN affichée telle quelle (dame noire en a1 = mise en place appliquée)",
  !!C.qs('#puzzle-board [data-square="a1"] .piece-wrap') && !C.qs('#puzzle-board [data-square="a2"] .piece-wrap'));
check("solution masquée avant toute tentative", C.$("puzzle-hint-btn").disabled === true);

C.click(C.qs('#puzzle-board [data-square="c6"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="c7"]')); await C.wait(40);
check("coup incorrect refusé (feedback)", C.$("puzzle-feedback").textContent.includes("refusé"),
  C.$("puzzle-feedback").textContent);
check("position inchangée après refus (reine toujours en c6, c7 vide)",
  !!C.qs('#puzzle-board [data-square="c6"] .piece-wrap') && !C.qs('#puzzle-board [data-square="c7"] .piece-wrap'));
check("solution proposée après la tentative", C.$("puzzle-hint-btn").disabled === false);
C.click("puzzle-hint-btn"); await C.wait(30);
check("solution visible en notation SAN (Qc8#)", C.$("puzzle-explain").textContent.includes("Qc8#"),
  C.$("puzzle-explain").textContent.slice(0, 80));
check("thème du puzzle expliqué", C.$("puzzle-explain").textContent.includes("Thème"));

C.click(C.qs('#puzzle-board [data-square="c6"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="c8"]')); await C.wait(40);
check("coup correct validé", C.$("puzzle-feedback").textContent.includes("Résolu"),
  C.$("puzzle-feedback").textContent);
check("feedback : Glicko-2 rappelé ≠ Elo FIDE",
  C.$("puzzle-feedback").textContent.includes("Glicko-2") && C.$("puzzle-feedback").textContent.includes("Elo FIDE"));
check("Débutant : progression 1 / 100", C.$("puzzle-progress").textContent === "1 / 100",
  C.$("puzzle-progress").textContent);
check("accueil : stat exercices 1 / 200", C.$("stat-puzzles").textContent === "1 / 200",
  C.$("stat-puzzles").textContent);
check("lien de partie source (Lichess) présent",
  (C.$("puzzle-source").getAttribute("href") || "").includes("lichess.org"),
  C.$("puzzle-source").getAttribute("href"));

console.log("\n— Académie : série forcée, camp noir, promotion —");
// Série forcée de 2 coups : B9JpN (Re8+ Qxe8 Qxe8+)
C.click(C.qs('#puzzle-list [data-pid="B9JpN"]')); await C.wait(50);
check("exercice multi-coups chargé (Exercice 4)", C.$("puzzle-title").textContent.startsWith("Exercice 4 ·"),
  C.$("puzzle-title").textContent);
C.click(C.qs('#puzzle-board [data-square="e3"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="e8"]')); await C.wait(80);
check("1er coup de l'apprenant joué (tour en e8)",
  !!C.qs('#puzzle-board [data-square="e8"] .piece-wrap'));
await C.wait(430); // réponse adverse automatique (400 ms)
check("réponse adverse automatique (dame d8 → e8)",
  !C.qs('#puzzle-board [data-square="d8"] .piece-wrap') && !!C.qs('#puzzle-board [data-square="e8"] .piece-wrap'));
C.click(C.qs('#puzzle-board [data-square="e2"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="e8"]')); await C.wait(40);
check("série forcée terminée", C.$("puzzle-feedback").textContent.includes("Résolu"),
  C.$("puzzle-feedback").textContent);

// Camp à jouer = Noirs : plateau inversé, pièces blanches non sélectionnables.
C.click(C.qs('#puzzle-list [data-pid="jsG4i"]')); await C.wait(50);
check("side_to_solve = black : orientation inversée (première case h1)",
  C.$("puzzle-board").firstElementChild.dataset.square === "h1",
  C.$("puzzle-board").firstElementChild.dataset.square);
C.click(C.qs('#puzzle-board [data-square="c1"]')); await C.wait(25);
check("pièce du camp adverse non sélectionnable",
  C.qs("#puzzle-board .square.selected") === null);
C.click(C.qs('#puzzle-board [data-square="f6"]')); await C.wait(25);
check("pièce noire sélectionnable", !!C.qs("#puzzle-board .square.selected"));
C.click(C.qs('#puzzle-board [data-square="b2"]')); await C.wait(40);
check("coup noir validé (Qxb2#)", C.$("puzzle-feedback").textContent.includes("Résolu"),
  C.$("puzzle-feedback").textContent);

// Promotion : 8NNBZ (Rd8+ Rxd8 cxd8=Q#)
C.click(C.qs('#puzzle-list [data-pid="8NNBZ"]')); await C.wait(50);
C.click(C.qs('#puzzle-board [data-square="d2"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="d8"]')); await C.wait(450);
check("réponse adverse après Rd8+ (tour noire en d8)",
  !!C.qs('#puzzle-board [data-square="d8"] .piece-wrap'));
C.click(C.qs('#puzzle-board [data-square="c7"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="d8"]')); await C.wait(40);
check("promotion acceptée (cxd8=Q) : exercice résolu",
  C.$("puzzle-feedback").textContent.includes("Résolu"), C.$("puzzle-feedback").textContent);
check("pièce promue blanche en d8", (C.qs('#puzzle-board [data-square="d8"]').innerHTML || "").includes("fbf6ec"));

console.log("\n— Académie : exercices Débutant avancé —");
C.click(C.qs('.tab-btn[data-cat="debutant_avance"]')); await C.wait(60);
check("Avancé : plateau affiché", C.$("puzzle-board").children.length === 64);
check("Avancé : premier exercice (EBTlb)", C.$("puzzle-title").textContent.startsWith("Exercice 1 ·"),
  C.$("puzzle-title").textContent);
check("Avancé : rating 851 · Glicko-2 affiché", C.$("puzzle-rating").textContent.includes("851"),
  C.$("puzzle-rating").textContent);
check("Avancé : progression 0 / 100", C.$("puzzle-progress").textContent === "0 / 100",
  C.$("puzzle-progress").textContent);
check("Avancé : bande 800–1199 rappelée", C.$("puzzle-cat-label").textContent.includes("800–1199"),
  C.$("puzzle-cat-label").textContent);
C.click(C.qs('#puzzle-board [data-square="g4"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="g3"]')); await C.wait(80);
await C.wait(430);
C.click(C.qs('#puzzle-board [data-square="g3"]')); await C.wait(25);
C.click(C.qs('#puzzle-board [data-square="g2"]')); await C.wait(40);
check("Avancé : exercice résolu (série forcée noire)",
  C.$("puzzle-feedback").textContent.includes("Résolu"), C.$("puzzle-feedback").textContent);
check("Avancé : progression 1 / 100", C.$("puzzle-progress").textContent === "1 / 100",
  C.$("puzzle-progress").textContent);

console.log("\n— Analyse : échiquier libre, import PGN/FEN, moteur Stockfish —");
{
  const path = await import("node:path");
  const crypto = await import("node:crypto");
  const SF_DIR = process.env.STOCKFISH_DIR; // dossier bin/ du paquet npm stockfish@19.0.2
  const appText = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
  const sriOf = (name) => new RegExp(`${name} = "(sha384-[^"]+)"`).exec(appText)?.[1];
  if (SF_DIR) {
    // --- moteur réel (build npm stockfish 19.0.2 lite-single, via shim Worker) ---
    const require2 = createRequire(import.meta.url);
    const factory = require2(path.join(SF_DIR, "stockfish-19-lite-single.js"));
    const realLog = console.log;
    class FakeWorker {
      constructor() {
        this.onmessage = null;
        // le build Node du moteur écrit ses lignes UCI sur stdout : on les route vers onmessage
        this.realWrite = process.stdout.write.bind(process.stdout);
        process.stdout.write = (chunk, ...rest) => {
          const text = String(chunk);
          const uci = text.split("\n").filter((l) => /^(info|bestmove|uciok|readyok|id |option)/.test(l));
          for (const line of uci) setTimeout(() => this.onmessage && this.onmessage({ data: line }), 0);
          const rest2 = text.split("\n").filter((l) => l && !/^(info|bestmove|uciok|readyok|id |option)/.test(l));
          if (rest2.length) this.realWrite(rest2.join("\n") + "\n");
          return true;
        };
        this.engine = factory("lite-single");
        setTimeout(() => {
          this.up = true;
          for (const c of this.pending || []) this.engine.processCommand(c);
          this.pending = [];
        }, 1500);
      }
      postMessage(cmd) {
        // le moteur WASM doit finir son initialisation avant de recevoir des commandes
        if (!this.up) { (this.pending ||= []).push(cmd); return; }
        this.engine.processCommand(cmd);
      }
      terminate() { process.stdout.write = this.realWrite; }
    }
    const blobs = new Map();
    C.w.Worker = FakeWorker;
    C.w.URL.createObjectURL = (blob) => { const id = `blob:fake/${blobs.size}`; blobs.set(id, blob); return id; };
    C.w.fetch = async (url) => {
      const file = url.endsWith(".wasm") ? "stockfish-19-lite-single.wasm" : "stockfish-19-lite-single.js";
      const buf = fs.readFileSync(path.join(SF_DIR, file));
      const sri = "sha384-" + crypto.createHash("sha384").update(buf).digest("base64");
      const expected = url.endsWith(".wasm") ? sriOf("SF_WASM_SRI") : sriOf("SF_JS_SRI");
      if (sri !== expected) throw new Error("SRI mismatch " + file);
      return { ok: true, arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
    };
  }

  C.click(C.qs('.nav-btn[data-view="analysis"]')); await C.wait(60);
  check("analyse : écran affiché", !C.$("screen-analysis").classList.contains("hidden"));
  check("analyse : échiquier 64 cases", C.w.document.querySelectorAll("#anl-board [data-square]").length === 64);
  check("analyse : position de départ 0 / 0", C.$("anl-counter").textContent === "0 / 0", C.$("anl-counter").textContent);

  // jeu libre : e2-e4 puis e7-e5
  C.click(C.w.document.querySelector('#anl-board [data-square="e2"]')); await C.wait(20);
  C.click(C.w.document.querySelector('#anl-board [data-square="e4"]')); await C.wait(40);
  C.click(C.w.document.querySelector('#anl-board [data-square="e7"]')); await C.wait(20);
  C.click(C.w.document.querySelector('#anl-board [data-square="e5"]')); await C.wait(40);
  check("analyse : coups libres joués", C.$("anl-counter").textContent === "2 / 2", C.$("anl-counter").textContent);
  check("analyse : liste des coups", C.$("anl-moves").querySelectorAll(".anl-move").length === 2);
  C.click("anl-prev"); await C.wait(30);
  check("analyse : navigation précédent", C.$("anl-counter").textContent === "1 / 2", C.$("anl-counter").textContent);
  C.click("anl-first"); await C.wait(30);
  check("analyse : retour au début", C.$("anl-counter").textContent === "0 / 2");
  C.click("anl-last"); await C.wait(30);

  // import PGN invalide
  C.$("anl-pgn").value = "1. e9 xx zz";
  C.click("anl-import-pgn"); await C.wait(40);
  check("import : PGN invalide signalé", C.$("anl-import-msg").textContent.startsWith("PGN invalide"), C.$("anl-import-msg").textContent);

  // import PGN valide (Scholar's mate : Noirs ont une gaffe au 3e coup)
  C.$("anl-pgn").value = '[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
  C.click("anl-import-pgn"); await C.wait(60);
  check("import : 7 coups lus", C.$("anl-counter").textContent === "0 / 7", C.$("anl-counter").textContent);
  check("import : en-têtes affichés", C.$("anl-players").textContent === "Alice — Bob · 1-0", C.$("anl-players").textContent);
  C.click("anl-last"); await C.wait(40);
  check("import : fin de partie affichée", C.$("anl-counter").textContent === "7 / 7");
  // Bilan : vue séparée (échiquier masqué), résultat et nombre de coups issus du PGN
  const hidden = (sel) => C.w.getComputedStyle(C.w.document.querySelector(sel)).display === "none";
  C.click("anl-tab-bilan"); await C.wait(40);
  check("bilan : résultat issu du PGN", C.$("anl-bilan-result").textContent === "1-0", C.$("anl-bilan-result").textContent);
  check("bilan : 4 coups (7 demi-coups)", C.$("anl-bilan-moves").textContent === "4", C.$("anl-bilan-moves").textContent);
  check("bilan : échiquier masqué", hidden("#screen-analysis .game-layout"));
  check("bilan : courbe présente", !!C.$("anl-chart-svg"));
  C.click("anl-tab-analyse"); await C.wait(40);
  check("retour analyse : échiquier visible", !hidden("#screen-analysis .game-layout"));
  // Assistance : tiroir ouvrable, préférences persistées, moteur central
  C.click("anl-options-toggle"); await C.wait(20);
  check("assistance : tiroir ouvert", !C.$("anl-options").hidden);
  C.$("anl-opt-arrows").checked = false; C.$("anl-opt-arrows").dispatchEvent(new C.w.Event("change")); await C.wait(20);
  check("assistance : flèche désactivée et mémorisée", C.w.localStorage.getItem("alpha-chess-anl-arrow") === "0");
  C.click("anl-options-close"); await C.wait(20);
  check("assistance : tiroir fermé", C.$("anl-options").hidden);
  const engBefore = C.$("anl-central").getAttribute("aria-pressed");
  C.click("anl-central"); await C.wait(20);
  check("barre basse : bouton central bascule le moteur", C.$("anl-central").getAttribute("aria-pressed") !== engBefore);
  C.click("anl-central"); await C.wait(20);
  C.w.localStorage.removeItem("alpha-chess-anl-arrow");

  // import FEN
  C.$("anl-fen").value = "8/8/8/8/8/8/8/K6k w - - 0 1";
  C.click("anl-import-fen"); await C.wait(40);
  check("import : FEN chargée (position libre)", C.$("anl-players").textContent === "Position libre");
  C.$("anl-fen").value = "pas une fen";
  C.click("anl-import-fen"); await C.wait(30);
  check("import : FEN invalide signalée (message explicite)", C.$("anl-import-msg").textContent.startsWith("FEN invalide : "));
  // FEN syntaxiquement lisibles mais illégales : refusées dès l'import, avec motif.
  const illegalFens = [
    ["8/8/8/8/8/8/8/K7 w - - 0 1", "roi noir"],
    ["4k3/8/8/8/8/8/4R3/4K3 w - - 0 1", "échec"],
    ["P3k3/8/8/8/8/8/8/4K3 w - - 0 1", "rangée"],
  ];
  for (const [fen, motif] of illegalFens) {
    C.$("anl-fen").value = fen;
    C.click("anl-import-fen"); await C.wait(30);
    const msg = C.$("anl-import-msg").textContent;
    check(`import : FEN illégale refusée (${motif})`, msg.startsWith("FEN invalide : ") && msg.includes(motif));
  }

  // --- v2 : ouverture, explication, classement, barre (sans moteur) ---
  C.$("anl-pgn").value = "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6";
  C.click("anl-import-pgn"); await C.wait(60);
  C.click("anl-last"); await C.wait(40);
  check("ouverture : nom reconnu (Ruy Lopez, code C)", /Ruy Lopez.*\(C\d\d\)/.test(C.$("anl-opening").textContent), C.$("anl-opening").textContent);
  C.click("anl-prev"); await C.wait(30); // position après 3.Bb5
  check("explication : 3.Bb5 → « Développe le fou »", /Développe le fou/.test(C.$("anl-detail").textContent), C.$("anl-detail").textContent.slice(0, 160));
  C.click("anl-first"); await C.wait(30);
  C.click("anl-next"); await C.wait(30); // après 1.e4
  check("explication : 1.e4 occupe le centre", /centrale e4/.test(C.$("anl-detail").textContent), C.$("anl-detail").textContent.slice(0, 160));
  for (let k = 0; k < 100 && !/Stockfish|indisponible/.test(C.$("anl-eval-sub").textContent); k++) await C.wait(100);
  check("barre : hauteur définie", /%$/.test(C.$("anl-bar-fill").style.height), C.$("anl-bar-fill").style.height);
  check("barre : étiquette d'évaluation", C.$("anl-bar-tag").textContent.length > 0);
  check("classement : tableau présent", C.$("anl-table").textContent.length > 0);
  C.click("anl-last"); await C.wait(40);

  // importer la partie de test pour la correction
  C.$("anl-pgn").value = '[White "Alice"]\n[Black "Bob"]\n[Result "1-0"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
  C.click("anl-import-pgn"); await C.wait(60);

  if (SF_DIR) {
    check("moteur : empreintes SRI locales = constantes de app.js",
      !!sriOf("SF_JS_SRI") && !!sriOf("SF_WASM_SRI"));

    C.click("anl-analyze-all");
    const t0 = Date.now();
    while (Date.now() - t0 < 150000 && !/terminée|impossible/.test(C.$("anl-progress").textContent)) await C.wait(500);
    check("moteur : correction terminée", /terminée/.test(C.$("anl-progress").textContent), C.$("anl-progress").textContent);
    check("moteur : gaffe détectée (3… Nf6)", /3… Nf6 — Gaffe/.test(C.$("anl-mistakes").textContent), C.$("anl-mistakes").textContent.slice(0, 200));
    check("moteur : meilleur coup proposé", /meilleur : \S+/.test(C.$("anl-mistakes").textContent));
    check("moteur : verdict visible dans la liste", C.$("anl-moves").querySelectorAll(".g-gaffe").length >= 1);
    C.click("anl-first"); await C.wait(30);
    const t1 = Date.now();
    while (Date.now() - t1 < 60000 && !/Stockfish 19/.test(C.$("anl-eval-sub").textContent)) await C.wait(300);
    check("moteur : évaluation Stockfish affichée", /Stockfish 19/.test(C.$("anl-eval-sub").textContent), C.$("anl-eval-sub").textContent);
    check("moteur : évaluation chiffrée", /^[+-](\d+\.\d{2}|M\d+)$/.test(C.$("anl-eval").textContent), C.$("anl-eval").textContent);
    check("moteur : meilleur coup Stockfish", !/—/.test(C.$("anl-best").textContent), C.$("anl-best").textContent);
  } else {
    // --- sans moteur : la vue reste utilisable, aucune évaluation de remplacement ---
    C.w.Worker = undefined;
    C.click("anl-first"); await C.wait(120);
    check("sans moteur : aucune évaluation affichée", /indisponible/.test(C.$("anl-eval-sub").textContent) && C.$("anl-eval").textContent === "—", C.$("anl-eval-sub").textContent);
    check("sans moteur : aucune suggestion inventée", /Aucune|aucune|Lance/.test(C.$("anl-suggest").textContent) && !C.$("anl-suggest").querySelector("b"), C.$("anl-suggest").textContent.slice(0, 120));
    C.click("anl-analyze-all"); await C.wait(120);
    check("sans moteur : correction signalée indisponible", /impossible/.test(C.$("anl-progress").textContent), C.$("anl-progress").textContent);
    check("sans moteur : navigation toujours possible", (C.click("anl-last"), C.$("anl-counter").textContent === "7 / 7"));
  }
}

console.log("\n— Retour accueil & remise à l'état initial —");
C.click(C.qs('.nav-btn[data-view="home"]')); await C.wait(110);
check("retour accueil final", !C.$("screen-home").classList.contains("hidden"));
C.click(C.qs('.nav-btn[data-view="settings"]')); await C.wait(50);
C.click(C.qs('.swatch-btn[data-theme="classic"]'));
C.click(C.qs('.choice-chip[data-contrast="normal"]'));
await C.wait(40);
check("remise : classic/normal",
  C.qs("body").dataset.theme === "classic" && C.qs("body").dataset.contrast === "normal");
C.click("btn-reset-local"); await C.wait(60);
check("remise : stat exercices 0 / 200", C.$("stat-puzzles").textContent === "0 / 200",
  C.$("stat-puzzles").textContent);
check("remise : clé de progression parcours effacée",
  !C.w.localStorage.getItem("alpha_chess_parcours_v1"));
check("remise : clé d'exercices effacée", !C.w.localStorage.getItem("alpha_chess_exercices_v1"));
C.click(C.qs('.nav-btn[data-view="academy"]')); await C.wait(60);
check("remise : parcours revenu à 0 / 12", C.$("tab-lessons-progress").textContent === "0 / 12",
  C.$("tab-lessons-progress").textContent);
check("remise : banques reverrouillées",
  !C.$("tab-debutant-lock").classList.contains("hidden") && !C.$("tab-avance-lock").classList.contains("hidden"));

console.log("\n" + (failures === 0 ? "🎉 TOUS LES TESTS PASSENT" : `⚠ ${failures} échec(s)`));
process.exit(failures === 0 ? 0 : 1);

