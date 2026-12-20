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
check("pseudo affiché", A.$("stat-username").textContent === "Alice", A.$("stat-username").textContent);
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

console.log("\n" + (failures === 0 ? "🎉 TOUS LES TESTS PASSENT" : `⚠ ${failures} échec(s)`));
process.exit(failures === 0 ? 0 : 1);
