// α Chess — application (front-end)
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const { createClient } = window.supabase;
const cfg = window.APP_CONFIG;
const sb = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

/**
 * 12 PIÈCES STAUNTON EN SVG INLINE — reprises de la référence chiquier_analyse
 * (100 % hors ligne, aucune dépendance externe).
 */
const PIECE_SVGS = {
  wP: `<svg viewBox="0 0 45 45" width="100%" height="100%"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fbf6ec" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  wR: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="#fbf6ec" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  wN: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#fbf6ec"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#fbf6ec"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="#1e293b"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#1e293b"/></g></svg>`,
  wB: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><g fill="#fbf6ec" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  wQ: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="#fbf6ec" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM24.5 7.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM41 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM16 8.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0zM33 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
  wK: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#1e293b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fbf6ec" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fbf6ec"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
  bP: `<svg viewBox="0 0 45 45" width="100%" height="100%"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#1e2229" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round"/></svg>`,
  bR: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="#1e2229" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke-width="1.1"/></g></svg>`,
  bN: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#1e2229"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#1e2229"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="#e2e8f0"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#e2e8f0"/></g></svg>`,
  bB: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><g fill="#1e2229" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  bQ: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="#1e2229" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><g stroke="none"><circle cx="6" cy="12" r="2.75" fill="#e2e8f0"/><circle cx="14" cy="9" r="2.75" fill="#e2e8f0"/><circle cx="22.5" cy="8" r="2.75" fill="#e2e8f0"/><circle cx="31" cy="9" r="2.75" fill="#e2e8f0"/><circle cx="39" cy="12" r="2.75" fill="#e2e8f0"/></g><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0m-21.5 2.5h20m-21 3a35 35 1 0 0 22 0" fill="none"/></g></svg>`,
  bK: `<svg viewBox="0 0 45 45" width="100%" height="100%"><g fill="none" fill-rule="evenodd" stroke="#e2e8f0" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#1e2229" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#1e2229"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,
};

// ---------- état ----------
let user = null;
let profile = null;
let game = null;          // ligne games en cours (en solo : objet local {status,solo…})
let chess = new Chess();  // instance locale
let myColor = null;       // 'w' | 'b'
let selected = null;      // case sélectionnée
let lastMove = null;      // {from,to}
let historyGames = [];
let channels = [];
let loading = false;

// ---------- mode Solo vs IA ----------
let mode = "online";      // 'online' | 'solo'
const solo = {
  difficulty: 2,          // 1 = Facile, 2 = Moyen, 3 = Difficile
  humanColor: "w",
  flipped: false,
  thinking: false,
  gen: 0,                 // incrémenté à chaque (re)partie : invalide les timers IA périmés
  undoStack: [],          // {fen, lastMove} avant chaque coup (humain + IA)
};

// ---------- raccourcis DOM ----------
const $ = (id) => document.getElementById(id);
const screens = {
  auth: $("screen-auth"),
  home: $("screen-home"),
  setup: $("screen-setup"),
  game: $("screen-game"),
  academy: $("screen-academy"),
  settings: $("screen-settings"),
  analysis: $("screen-analysis"),
};

function show(name) {
  Object.values(screens).forEach((s) => s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
  $("topnav").classList.toggle("hidden", !user);
  $("appShell").classList.toggle("hidden", name === "auth");
  document.querySelectorAll(".nav-btn[data-view]").forEach((b) =>
    b.classList.toggle("active", b.dataset.view === name)
  );
  $("nav-sidebar").classList.remove("open");
  if (name === "academy") renderAcademy();
  if (name === "analysis") anlRefresh();
  if (name === "game" && game) renderAll();
}

let toastTimer = null;
function toast(msg, kind = "ok") {
  const t = $("toast");
  t.textContent = msg;
  t.className = `toast ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3200);
}

function fmtDate(iso) {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

// ============================================================
// APPARENCE — thème de l'échiquier + contraste des pièces
// Préférence locale (localStorage) : aucun changement serveur.
// ============================================================
const APPEARANCE_KEY = "alpha_chess_appearance_v1";
const APPEARANCE_DEFAULT = { theme: "classic", contrast: "normal", coords: true, evalBar: true, liveAnalysis: false, legalDots: true, sound: true };
const THEME_IDS = ["classic", "wood", "blue", "slate"];
const CONTRAST_IDS = ["soft", "normal", "high"];

function loadAppearance() {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY);
    if (!raw) return { ...APPEARANCE_DEFAULT };
    const p = JSON.parse(raw);
    return {
      theme: THEME_IDS.includes(p.theme) ? p.theme : APPEARANCE_DEFAULT.theme,
      contrast: CONTRAST_IDS.includes(p.contrast) ? p.contrast : APPEARANCE_DEFAULT.contrast,
      coords: typeof p.coords === "boolean" ? p.coords : APPEARANCE_DEFAULT.coords,
      evalBar: typeof p.evalBar === "boolean" ? p.evalBar : APPEARANCE_DEFAULT.evalBar,
      liveAnalysis: typeof p.liveAnalysis === "boolean" ? p.liveAnalysis : APPEARANCE_DEFAULT.liveAnalysis,
      legalDots: typeof p.legalDots === "boolean" ? p.legalDots : APPEARANCE_DEFAULT.legalDots,
      sound: typeof p.sound === "boolean" ? p.sound : APPEARANCE_DEFAULT.sound,
    };
  } catch (_) {
    return { ...APPEARANCE_DEFAULT };
  }
}

let appearance = loadAppearance();

function applyAppearance() {
  document.body.dataset.theme = appearance.theme;
  document.body.dataset.contrast = appearance.contrast;
  document.querySelectorAll(".swatch-btn[data-theme]").forEach((b) =>
    b.classList.toggle("selected", b.dataset.theme === appearance.theme)
  );
  document.querySelectorAll(".choice-chip[data-contrast]").forEach((b) =>
    b.classList.toggle("selected", b.dataset.contrast === appearance.contrast)
  );
  const sync = (id, val) => { const el = $(id); if (el) el.checked = val; };
  sync("opt-coords", appearance.coords);
  sync("opt-eval-bar", appearance.evalBar);
  sync("opt-live-analysis", appearance.liveAnalysis);
  sync("opt-legal-dots", appearance.legalDots);
  sync("opt-sound", appearance.sound);
}

function saveAppearance() {
  try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance)); } catch (_) {}
}

document.querySelectorAll(".swatch-btn[data-theme]").forEach((b) =>
  b.addEventListener("click", () => {
    appearance.theme = b.dataset.theme;
    saveAppearance();
    applyAppearance();
  })
);
document.querySelectorAll(".choice-chip[data-contrast]").forEach((b) =>
  b.addEventListener("click", () => {
    appearance.contrast = b.dataset.contrast;
    saveAppearance();
    applyAppearance();
  })
);
[["opt-coords", "coords"], ["opt-eval-bar", "evalBar"], ["opt-live-analysis", "liveAnalysis"], ["opt-legal-dots", "legalDots"], ["opt-sound", "sound"]].forEach(([id, key]) => {
  $(id).addEventListener("change", (ev) => {
    appearance[key] = ev.target.checked;
    saveAppearance();
    applyAppearance();
    renderBoard();   // coordonnées / indicateurs aussitôt appliqués
    renderAnalysis(); // barre + cartes d'analyse aussitôt appliquées
    renderPuzzle();   // plateau d'exercices (coordonnées)
  });
});

// Réinitialisation des préférences locales (apparence + parcours + exercices)
$("btn-reset-local").addEventListener("click", () => {
  if (!confirm("Réinitialiser vos préférences locales et votre progression d'exercices ?")) return;
  try {
    localStorage.removeItem(APPEARANCE_KEY);
    localStorage.removeItem(PARCOURS_KEY);
    localStorage.removeItem(EXO_KEY);
  } catch (_) {}
  appearance = { ...APPEARANCE_DEFAULT };
  prog = { lessons: [], quizBest: 0, quizPassed: false };
  exoSolved = { debutant: [], debutant_avance: [] };
  academy.quiz = null;
  academy.lesson = null;
  academy.tab = "parcours";
  academy.chess = null;
  academy.loadedBank = null;
  applyAppearance();
  updatePuzzleStat();
  renderAcademy();
  toast("Préférences locales réinitialisées.");
});

// ============================================================
// AUTH
// ============================================================
document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    const isLogin = tab.dataset.tab === "login";
    $("form-login").classList.toggle("hidden", !isLogin);
    $("form-signup").classList.toggle("hidden", isLogin);
    $("auth-error").classList.add("hidden");
  });
});

function authError(msg) {
  const e = $("auth-error");
  e.textContent = msg;
  e.classList.remove("hidden");
}

$("form-login").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const btn = ev.target.querySelector("button");
  btn.disabled = true;
  try {
    const { data, error } = await sb.auth.signInWithPassword({
      email: $("login-email").value.trim(),
      password: $("login-password").value,
    });
    if (error) throw error;
    await onSignedIn(data.user);
  } catch (err) {
    authError(err.message || "Connexion impossible.");
  } finally {
    btn.disabled = false;
  }
});

$("form-signup").addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const btn = ev.target.querySelector("button");
  btn.disabled = true;
  try {
    const username = $("signup-username").value.trim();
    const { data, error } = await sb.auth.signUp({
      email: $("signup-email").value.trim(),
      password: $("signup-password").value,
      options: { data: { username } },
    });
    if (error) throw error;
    if (!data.session) {
      // confirmation e-mail activée → connexion directe
      const { data: login, error: loginErr } = await sb.auth.signInWithPassword({
        email: $("signup-email").value.trim(),
        password: $("signup-password").value,
      });
      if (loginErr) throw loginErr;
      await onSignedIn(login.user);
    } else {
      await onSignedIn(data.user);
    }
  } catch (err) {
    authError(err.message || "Inscription impossible.");
  } finally {
    btn.disabled = false;
  }
});

$("btn-logout").addEventListener("click", async () => {
  disconnectChannels();
  await sb.auth.signOut();
  user = null;
  profile = null;
  show("auth");
});

$("brand-home").addEventListener("click", () => { if (user) goHome(); });
// Navigation du shell (sidebar + cartes rapides) — le bouton Accueil est géré par data-view
document.querySelectorAll(".nav-btn[data-view]").forEach((b) => {
  b.addEventListener("click", () => {
    const v = b.dataset.view;
    if (v === "home") { goHome(); return; }
    show(v);
  });
});
document.querySelectorAll("[data-goto]").forEach((c) => {
  c.addEventListener("click", () => {
    const v = c.dataset.goto;
    if (v === "home") { goHome(); return; }
    show(v);
  });
});
$("mobile-menu-btn").addEventListener("click", () => $("nav-sidebar").classList.toggle("open"));

// ============================================================
// SESSION
// ============================================================
async function onSignedIn(u) {
  user = u;
  const { data: p } = await sb
    .from("profiles")
    .select("id, username, created_at")
    .eq("id", u.id)
    .maybeSingle();
  profile = p || { id: u.id, username: u.user_metadata?.username || "Joueur" };
  $("nav-user").textContent = "α " + profile.username;
  $("sidebar-name").textContent = "α " + profile.username;
  $("sidebar-avatar").textContent = (profile.username || "J").slice(0, 2).toUpperCase();
  $("welcome-title").textContent = "Bienvenue, α " + profile.username + " !";
  goHome();
}

async function boot() {
  const { data } = await sb.auth.getSession();
  if (data.session?.user) {
    await onSignedIn(data.session.user);
  } else {
    show("auth");
  }
}

sb.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") {
    user = null;
    show("auth");
  }
});

// ============================================================
// ACCUEIL
// ============================================================
// Quitter une partie : en ligne, la partie encore ouverte est close en base (plus de « En cours »).
// Active = abandon (l'adversaire gagne) ; en attente = annulée. Aucun schéma modifié.
async function leaveGame() {
  if (mode === "online" && game && (game.status === "active" || game.status === "waiting")) {
    const active = game.status === "active";
    const msg = active
      ? "Quitter : la partie sera comptée comme abandon (l'adversaire gagne). Continuer ?"
      : "Annuler cette partie en attente ?";
    if (!confirm(msg)) return;
    const patch = active
      ? { status: "finished", result: myColor === "w" ? "black" : "white", result_reason: "resignation" }
      : { status: "finished", result: null, result_reason: "cancelled" };
    const { error } = await sb.from("games").update(patch).eq("id", game.id);
    if (error) return toast(error.message, "err");
  }
  await goHome();
}

function quitFromModal() {
  closeModals();
  return leaveGame();
}

async function goHome() {
  disconnectChannels();
  stopClock();
  game = null;
  myColor = null;
  mode = "online";
  solo.thinking = false;
  solo.undoStack = [];
  closeModals();
  applyModeChrome();
  show("home");
  await Promise.all([loadStats(), loadHistory(), Promise.resolve(updatePuzzleStat())]);
}

function randomCode(len = 6) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return s;
}

$("btn-new-game").addEventListener("click", async () => {
  if (loading) return;
  loading = true;
  const btn = $("btn-new-game");
  btn.disabled = true;
  hideHomeMsg();
  try {
    const code = randomCode();
    const { data, error } = await sb
      .from("games")
      .insert({ code, white_player: user.id, fen: START_FEN, status: "waiting" })
      .select()
      .single();
    if (error) throw error;
    await enterGame(data, "w");
  } catch (err) {
    showHomeErr(err.message || "Création impossible.");
  } finally {
    loading = false;
    btn.disabled = false;
  }
});

$("btn-join").addEventListener("click", joinByCode);
$("join-code").addEventListener("keydown", (e) => { if (e.key === "Enter") joinByCode(); });

async function joinByCode() {
  if (loading) return;
  const code = $("join-code").value.trim().toUpperCase();
  if (!code) return showHomeErr("Entrez un code de partie.");
  loading = true;
  $("btn-join").disabled = true;
  hideHomeMsg();
  try {
    const { data: found, error } = await sb
      .from("games")
      .select("*")
      .eq("code", code)
      .eq("status", "waiting")
      .maybeSingle();
    if (error) throw error;
    if (!found) throw new Error("Aucune partie en attente avec ce code.");
    if (found.white_player === user.id) throw new Error("C'est votre propre partie : attendez un adversaire.");

    const { data: updated, error: updErr } = await sb
      .from("games")
      .update({ black_player: user.id, status: "active" })
      .eq("id", found.id)
      .select()
      .single();
    if (updErr) throw updErr;
    $("join-code").value = "";
    await enterGame(updated, "b");
  } catch (err) {
    showHomeErr(err.message || "Rejoindre impossible.");
  } finally {
    loading = false;
    $("btn-join").disabled = false;
  }
}

function showHomeErr(msg) { const e = $("home-error"); e.textContent = msg; e.classList.remove("hidden"); }
function showHomeInfo(msg) { const i = $("home-info"); i.textContent = msg; i.classList.remove("hidden"); }
function hideHomeMsg() {
  $("home-error").classList.add("hidden");
  $("home-info").classList.add("hidden");
}

async function loadStats() {
  if (!user || !user.id) return; // garde : pas de session active
  const { data } = await sb
    .from("games")
    .select("white_player, black_player, status, result")
    .or(`white_player.eq.${user.id},black_player.eq.${user.id}`)
    .order("created_at", { ascending: false });

  const rows = data || [];
  let wins = 0, losses = 0, draws = 0;
  for (const g of rows) {
    if (g.status !== "finished") continue;
    if (g.result === "draw" || !g.result) draws++;
    else if ((g.result === "white" && g.white_player === user.id) ||
             (g.result === "black" && g.black_player === user.id)) wins++;
    else losses++;
  }
  $("sidebar-sub").textContent = `${rows.length} partie${rows.length > 1 ? "s" : ""} · ${wins} V · ${losses} D`;
  $("stat-wins").textContent = wins;
  $("stat-losses").textContent = losses;
  $("stat-draws").textContent = draws;
  $("stat-total").textContent = rows.length;
}

async function loadHistory() {
  if (!user || !user.id) { historyGames = []; return; } // garde : pas de session active
  const { data } = await sb
    .from("games")
    .select("*, white:profiles!games_white_player_fkey(username), black:profiles!games_black_player_fkey(username)")
    .or(`white_player.eq.${user.id},black_player.eq.${user.id}`)
    .order("created_at", { ascending: false })
    .limit(20);

  historyGames = data || [];
  const list = $("history-list");
  if (!historyGames.length) {
    list.innerHTML = '<p class="muted">Aucune partie pour l\'instant.</p>';
    return;
  }
  list.innerHTML = "";
  for (const g of historyGames) {
    const isWhite = g.white_player === user.id;
    const opp = isWhite ? g.black?.username : g.white?.username;
    let cls = "pending", label = "⏳ En cours";
    if (g.status === "waiting") { cls = "pending"; label = "⏳ En attente"; }
    if (g.status === "finished") {
      if (!g.black_player && !g.result) { cls = "draw"; label = "⊘ Annulée"; }
      else if (!g.result || g.result === "draw") { cls = "draw"; label = "½–½ Nulle"; }
      else if ((g.result === "white") === isWhite) { cls = "win"; label = "✅ Victoire"; }
      else { cls = "loss"; label = "❌ Défaite"; }
    }
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <span><strong>${isWhite ? "♔" : "♚"} vs ${opp ? "α " + escapeHtml(opp) : "?"}</strong>
        <span class="history-meta"> · ${fmtDate(g.created_at)}</span></span>
      <span class="result ${cls}">${label}</span>
      ${g.status === "finished" ? `<button class="btn tiny" data-analyse="${escapeHtml(g.id)}">Analyser la partie</button>` : ""}`;
    list.appendChild(div);
  }
}

// « Analyser la partie » : rejoue les coups enregistrés (table moves) dans la vue Analyse.
async function analyseGame(id) {
  const { data: mvs, error } = await sb
    .from("moves")
    .select("san, move_number")
    .eq("game_id", id)
    .order("move_number", { ascending: true });
  if (error) return toast(error.message, "err");
  const c = new Chess(START_FEN);
  const line = [];
  for (const m of mvs || []) {
    const mv = c.move(m.san);
    if (!mv) return toast("Historique de coups invalide : analyse impossible.", "err");
    line.push({ san: mv.san, uci: mv.from + mv.to + (mv.promotion || ""), fen: c.fen() });
  }
  const g = historyGames.find((x) => x.id === id);
  anlApply({
    start: START_FEN,
    line,
    headers: { White: g?.white?.username || "", Black: g?.black?.username || "" },
  });
  show("analysis");
}

$("history-list").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-analyse]");
  if (btn) analyseGame(btn.dataset.analyse);
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ============================================================
// PARTIE
// ============================================================
async function enterGame(g, color) {
  mode = "online";
  solo.thinking = false;
  solo.undoStack = [];
  closeModals();
  stopClock();
  currentTC = [0, 0];
  currentTcLabel = "∞";
  applyModeChrome();
  game = g;
  myColor = color;
  chess = new Chess(g.fen || START_FEN);
  selected = null;
  lastMove = null;

  // historique des coups (reprise si on rejoint en cours)
  const { data: mvs } = await sb
    .from("moves")
    .select("*")
    .eq("game_id", g.id)
    .order("move_number", { ascending: true });
  replayMoves(mvs || []);

  // profils des joueurs
  const { data: full } = await sb
    .from("games")
    .select("*, white:profiles!games_white_player_fkey(username), black:profiles!games_black_player_fkey(username)")
    .eq("id", g.id)
    .maybeSingle();
  if (full) game = full;

  show("game");
  renderAll();
  subscribeGame();
}

function replayMoves(mvs) {
  chess = new Chess(game?.fen && mvs.length === 0 ? game.fen : START_FEN);
  // on reconstruit systématiquement depuis le début pour garder l'état cohérent
  chess = new Chess();
  lastMove = null;
  for (const m of mvs) {
    const mv = chess.move(m.san);
    if (mv) lastMove = { from: mv.from, to: mv.to };
  }
}

function disconnectChannels() {
  channels.forEach((c) => { try { sb.removeChannel(c); } catch (_) {} });
  channels = [];
}

function subscribeGame() {
  disconnectChannels();
  if (!game) return;

  const movesCh = sb
    .channel(`moves-${game.id}`)
    .on("postgres_changes",
      { event: "INSERT", schema: "public", table: "moves", filter: `game_id=eq.${game.id}` },
      (payload) => onRemoteMove(payload.new))
    .subscribe();
  channels.push(movesCh);

  const gameCh = sb
    .channel(`game-${game.id}`)
    .on("postgres_changes",
      { event: "UPDATE", schema: "public", table: "games", filter: `id=eq.${game.id}` },
      (payload) => onGameUpdate(payload.new))
    .subscribe();
  channels.push(gameCh);
}

function onRemoteMove(m) {
  if (!m || m.player === user.id) return;
  const expected = chess.history().length + 1;
  if (m.move_number < expected) return;       // déjà appliqué
  if (m.move_number > expected) return;       // trou → le prochain UPDATE rafraîchit
  const mv = chess.move(m.san);
  if (mv) {
    lastMove = { from: mv.from, to: mv.to };
    selected = null;
    renderAll();
    ping();
  }
}

function onGameUpdate(g) {
  const wasWaiting = game?.status === "waiting";
  game = { ...game, ...g };
  if (wasWaiting && g.status === "active" && g.black_player) {
    toast("Adversaire rejoint ! La partie commence.");
    // recharge les profils
    sb.from("games")
      .select("*, white:profiles!games_white_player_fkey(username), black:profiles!games_black_player_fkey(username)")
      .eq("id", game.id)
      .maybeSingle()
      .then(({ data }) => { if (data) { game = data; renderAll(); } });
  }
  if (g.status === "finished") {
    renderAll();
  } else {
    renderAll();
  }
}

function ping() {
  // petit retour sonore discret via WebAudio (zéro asset requis)
  if (!appearance.sound) return;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 660;
    g.gain.value = 0.05;
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.08);
    setTimeout(() => ctx.close(), 300);
  } catch (_) {}
}

// ============================================================
// PENDULES — solo & local (en ligne : illimité, aucun serveur de temps)
// ============================================================
const clock = { base: 0, inc: 0, remaining: { w: 0, b: 0 }, timer: null, running: false };
let currentTC = [0, 0];
let currentTcLabel = "∞";

function startClock(tc) {
  stopClock();
  clock.base = tc && tc[0] ? tc[0] : 0;
  if (!clock.base) { renderClocks(); return; }
  clock.inc = tc[1] || 0;
  clock.remaining = { w: clock.base, b: clock.base };
  clock.running = true;
  clock.timer = setInterval(tickClock, 200);
  renderClocks();
}

function stopClock() {
  if (clock.timer) clearInterval(clock.timer);
  clock.timer = null;
  clock.running = false;
}

function tickClock() {
  if (!clock.running || !game || game.status !== "active") return;
  const t = chess.turn();
  clock.remaining[t] -= 0.2;
  if (clock.remaining[t] <= 0) {
    clock.remaining[t] = 0;
    renderClocks();
    flagFall(t);
    return;
  }
  renderClocks();
}

function flagFall(loser) {
  stopClock();
  const winner = loser === "w" ? "black" : "white";
  finishGame({ status: "finished", result: winner, result_reason: "timeout" });
}

function fmtClock(sec) {
  if (sec <= 0) return "0:00";
  const s = Math.ceil(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  if (m >= 60) return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

function renderClocks() {
  const top = $("clock-top");
  const bottom = $("clock-bottom");
  if (!top || !bottom) return;
  if (!clock.base) {
    top.textContent = "∞";
    bottom.textContent = "∞";
    top.classList.remove("active", "low");
    bottom.classList.remove("active", "low");
    return;
  }
  const bottomColor = bottomColorNow();
  const topColor = bottomColor === "w" ? "b" : "w";
  const turn = game && game.status === "active" ? chess.turn() : null;
  const pairs = [[top, topColor], [bottom, bottomColor]];
  for (const [el, color] of pairs) {
    el.textContent = fmtClock(clock.remaining[color]);
    el.classList.toggle("active", turn === color);
    el.classList.toggle("low", clock.running && clock.remaining[color] < 20);
  }
}

// ============================================================
// MODE & CADENCE (vue Paramètres → configuration de partie)
// ============================================================
const setup = { mode: "ai", diff: 2, side: "w", tc: [0, 0], tcLabel: "∞" };

document.querySelectorAll(".choice-chip[data-mode]").forEach((b) =>
  b.addEventListener("click", () => {
    setup.mode = b.dataset.mode;
    document.querySelectorAll(".choice-chip[data-mode]").forEach((x) =>
      x.classList.toggle("selected", x === b)
    );
    const wrap = $("ai-diff-wrap");
    if (wrap) wrap.classList.toggle("hidden", setup.mode !== "ai");
  })
);
document.querySelectorAll(".choice-chip[data-diff]").forEach((b) =>
  b.addEventListener("click", () => {
    setup.diff = parseInt(b.dataset.diff, 10) || 2;
    document.querySelectorAll(".choice-chip[data-diff]").forEach((x) =>
      x.classList.toggle("selected", x === b)
    );
  })
);
document.querySelectorAll(".choice-chip[data-side]").forEach((b) =>
  b.addEventListener("click", () => {
    setup.side = b.dataset.side;
    document.querySelectorAll(".choice-chip[data-side]").forEach((x) =>
      x.classList.toggle("selected", x === b)
    );
  })
);
document.querySelectorAll(".cadence-btn").forEach((b) =>
  b.addEventListener("click", () => {
    setup.tc = b.dataset.tc.split(",").map(Number);
    const main = b.querySelector(".tc-main");
    setup.tcLabel = main ? main.textContent : "∞";
    document.querySelectorAll(".cadence-btn").forEach((x) =>
      x.classList.toggle("selected", x === b)
    );
  })
);

$("launch-game").addEventListener("click", () => {
  const err = $("setup-error");
  if (err) err.classList.add("hidden");
  currentTC = setup.tc.slice();
  currentTcLabel = setup.tcLabel;
  if (setup.mode === "ai") {
    solo.difficulty = setup.diff;
    $("solo-difficulty").value = String(setup.diff);
    solo.humanColor = setup.side === "random" ? (Math.random() < 0.5 ? "w" : "b") : setup.side;
    startSoloGame();
  } else if (setup.mode === "pvp") {
    startLocalGame("local");
  } else {
    currentTC = [0, 0];
    currentTcLabel = "∞";
    startLocalGame("analysis");
  }
});

// ============================================================
// SOLO VS IA — partie locale, aucun appel Supabase
// ============================================================
$("btn-solo").addEventListener("click", () => {
  if (loading) return;
  solo.humanColor = "w";
  startSoloGame();
});

function startSoloGame() {
  disconnectChannels();
  mode = "solo";
  solo.gen++;
  solo.flipped = solo.humanColor === "b";
  solo.thinking = false;
  solo.undoStack = [];
  chess = new Chess();
  selected = null;
  lastMove = null;
  game = { status: "active", code: "SOLO", solo: true };
  myColor = solo.humanColor;
  $("btn-solo-side").textContent = solo.humanColor === "w" ? "Jouer Noirs" : "Jouer Blancs";
  applyModeChrome();
  startClock(currentTC);
  closeModals();
  show("game");
  renderAll();
  maybeTriggerAI();
}

// ---------- Parties locales : 2 joueurs + analyse libre ----------
function startLocalGame(kind) {
  disconnectChannels();
  mode = kind; // 'local' | 'analysis'
  solo.gen++;
  solo.flipped = false;
  solo.thinking = false;
  solo.undoStack = [];
  chess = new Chess();
  selected = null;
  lastMove = null;
  game = {
    status: "active",
    code: kind === "local" ? "LOCAL" : "ANALYSE",
    local: kind === "local",
    analysis: kind === "analysis",
  };
  myColor = "w"; // en bas : les Blancs
  applyModeChrome();
  startClock(kind === "analysis" ? [0, 0] : currentTC);
  closeModals();
  show("game");
  renderAll();
}

function restartMode() {
  closeModals();
  if (mode === "solo" || (!game && false)) startSoloGame();
  else if (mode === "local") startLocalGame("local");
  else if (mode === "analysis") startLocalGame("analysis");
  else startSoloGame();
}

function localMove(from, to, promotion = "q") {
  if (!game || game.status !== "active" || chess.isGameOver()) return;
  const snap = { fen: chess.fen(), lastMove };
  let mv = null;
  try { mv = chess.move({ from, to, promotion }); } catch (_) { mv = null; }
  if (!mv) return;
  solo.undoStack.push(snap);
  selected = null;
  lastMove = { from: mv.from, to: mv.to };
  if (clock.running) clock.remaining[mv.color] += clock.inc;
  renderAll();
  if (chess.isGameOver()) {
    const end = computeEnd();
    if (end) finishGame(end);
  }
}

function newSoloGame() {
  closeModals();
  startSoloGame();
}

// Chrome du panneau latéral selon le mode (solo / local / analyse / en ligne)
function applyModeChrome() {
  const isOnline = mode === "online";
  const isSolo = mode === "solo";
  $("solo-controls").classList.toggle("hidden", isOnline);
  $("code-box").classList.toggle("hidden", !isOnline);
  $("btn-undo").classList.toggle("hidden", isOnline);
  if (isOnline) $("btn-undo").disabled = true;
  const soloLabel = document.querySelector(".solo-label");
  if (soloLabel) soloLabel.classList.toggle("hidden", !isSolo);
  $("btn-solo-side").classList.toggle("hidden", !isSolo);
  $("btn-undo").disabled = !solo.undoStack.length || solo.thinking;
}

// Analyse de la partie en cours (solo ou en ligne) : rejoue les coups de chess.history().
function analyseCurrentGame() {
  closeModals();
  const hist = chess.history({ verbose: true });
  if (!hist.length) { toast("Aucun coup à analyser.", "err"); return; }
  const replay = new Chess(START_FEN);
  const line = [];
  for (const m of hist) {
    const mv = replay.move({ from: m.from, to: m.to, promotion: m.promotion });
    line.push({ san: mv.san, uci: m.from + m.to + (m.promotion || ""), fen: replay.fen() });
  }
  let White = "", Black = "";
  if (mode === "solo") {
    White = solo.humanColor === "w" ? "Vous" : "IA";
    Black = solo.humanColor === "b" ? "Vous" : "IA";
  } else {
    White = game?.white?.username || "";
    Black = game?.black?.username || "";
  }
  const res = game?.result;
  const Result = res === "white" ? "1-0" : res === "black" ? "0-1" : res === "draw" ? "1/2-1/2" : "*";
  anlApply({ start: START_FEN, line, headers: { White, Black, Result } });
  show("analysis");
}

function closeModals() {
  $("promotion-modal").classList.remove("open");
  $("gameover-modal").classList.remove("open");
}

// ---------- moteur de l'IA (minimax + alpha-beta sur chess.js) ----------
const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
const MAT_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const PIECE_NAMES_FR = { p: "Pion", n: "Cavalier", b: "Fou", r: "Tour", q: "Dame" };

// Tables positionnelles (centipions, vue Blancs) — reprises de la référence
const PST = {
  P: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 27, 27, 10,  5,  5],
    [0,  0,  0, 22, 22,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],
  N: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  B: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  R: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],
  Q: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,   0,  5,  5,  5,  5,  0, -5],
    [0,    0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  K: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20]
  ],
};

function evaluateSolo(c) {
  const board = c.board(); // board[0] = rang 8
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let col = 0; col < 8; col++) {
      const p = board[r][col];
      if (!p) continue;
      const val = PIECE_VALUES[p.type];
      const pr = p.color === "w" ? r : 7 - r;
      const pst = PST[p.type.toUpperCase()][pr][col];
      score += p.color === "w" ? val + pst : -(val + pst);
    }
  }
  return score;
}

function moveOrderScore(m) {
  return (m.captured ? PIECE_VALUES[m.captured] : 0) + (m.promotion ? 800 : 0);
}

function soloSearch(c, depth, alpha, beta, maximizing) {
  if (c.isGameOver()) {
    if (c.isCheckmate()) return maximizing ? -50000 - depth * 100 : 50000 + depth * 100;
    return 0; // pat / nulle
  }
  if (depth === 0) return evaluateSolo(c);

  const moves = c.moves({ verbose: true });
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  let best = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    c.move(m);
    const v = soloSearch(c, depth - 1, alpha, beta, !maximizing);
    c.undo();
    if (maximizing) {
      if (v > best) best = v;
      if (best > alpha) alpha = best;
    } else {
      if (v < best) best = v;
      if (best < beta) beta = best;
    }
    if (beta <= alpha) break;
  }
  return best;
}

// Recherche sur une COPIE : l'instance live n'est jamais mutée.
function findBestSoloMove(depth) {
  const root = new Chess(chess.fen());
  const maximizing = root.turn() === "w";
  const moves = root.moves({ verbose: true });
  if (!moves.length) return null;
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  let bestMove = moves[0];
  let bestScore = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    root.move(m);
    let sc = soloSearch(root, Math.max(0, depth - 1), -Infinity, Infinity, !maximizing);
    root.undo();
    if (depth === 1) sc += Math.random() * 70; // Facile : légère imprévisibilité
    if (maximizing ? sc > bestScore : sc < bestScore) {
      bestScore = sc;
      bestMove = m;
    }
  }
  return bestMove;
}

// Réglages de l'IA de partie (Stockfish) selon la difficulté : force, profondeur, temps de réflexion.
const SOLO_AI_LEVELS = {
  1: { skill: 1, depth: 3, movetime: 150 },    // Facile
  2: { skill: 8, depth: 6, movetime: 400 },    // Moyen
  3: { skill: 20, depth: 12, movetime: 1000 }, // Difficile
};
let soloEngineWarned = false;

// Coup de l'IA : Stockfish d'abord ; repli vers le minimax JS seulement si le moteur est indisponible.
async function soloChooseMove() {
  const cfg = SOLO_AI_LEVELS[solo.difficulty] || SOLO_AI_LEVELS[2];
  try {
    const uci = await sfPlay(chess.fen(), cfg);
    if (!uci || uci === "(none)") return null; // aucun coup légal : la fin de partie est gérée par soloEnd()
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) throw new Error(`coup moteur invalide : ${uci}`);
    return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined };
  } catch (err) {
    console.warn("Stockfish indisponible pour l'IA, repli minimax :", err.message || err);
    if (!soloEngineWarned) {
      soloEngineWarned = true;
      toast("Moteur indisponible : l'IA joue en mode de repli.", "err");
    }
    try {
      return findBestSoloMove(solo.difficulty);
    } catch (fallbackErr) {
      console.error(fallbackErr);
      return null;
    }
  }
}

function maybeTriggerAI() {
  if (mode !== "solo" || !game || game.status !== "active" || chess.isGameOver()) return;
  if (chess.turn() === solo.humanColor) return;

  solo.thinking = true;
  const gen = solo.gen;
  renderBoard();
  renderSide();
  $("game-status").textContent = "⏳ L'IA réfléchit…";

  setTimeout(async () => {
    if (gen !== solo.gen) return; // partie relancée entre-temps : ignorer ce timer
    const fenBefore = chess.fen();
    const best = await soloChooseMove();
    solo.thinking = false;
    if (gen !== solo.gen) return;
    if (mode !== "solo" || !game?.solo || game.status !== "active" || chess.isGameOver()) return;
    if (chess.fen() !== fenBefore) return; // position modifiée pendant le calcul : coup périmé
    if (best) {
      const snap = { fen: chess.fen(), lastMove };
      const mv = chess.move({ from: best.from, to: best.to, promotion: best.promotion || "q" });
      if (mv) {
        solo.undoStack.push(snap);
        lastMove = { from: mv.from, to: mv.to };
        selected = null;
        ping();
      }
    }
    renderAll();
    soloEnd();
  }, 160);
}

function soloMove(from, to, promotion = "q") {
  if (solo.thinking || !game || game.status !== "active") return;
  if (chess.turn() !== solo.humanColor) return;
  const snap = { fen: chess.fen(), lastMove };
  let mv = null;
  try { mv = chess.move({ from, to, promotion }); } catch (_) { mv = null; }
  if (!mv) return;
  solo.undoStack.push(snap);
  selected = null;
  lastMove = { from: mv.from, to: mv.to };
  if (clock.running) clock.remaining[mv.color] += clock.inc;
  renderAll();
  if (soloEnd()) return;
  maybeTriggerAI();
}

function soloEnd() {
  if (!chess.isGameOver()) return false;
  return finishGame(computeEnd());
}

// Fin de partie locale (solo / local / analyse) : état + modale
function finishGame(end) {
  if (!end || !game || game.status !== "active") return false;
  stopClock();
  game = { ...game, ...end };
  renderAll();
  if (mode === "online") toast(endMessage(end));
  else openGameOverModal(end);
  return true;
}

function openGameOverModal(end) {
  const isDraw = end.result === "draw";
  const isTimeout = end.result_reason === "timeout";
  if (isTimeout) {
    $("gameover-icon").textContent = "⏱";
    $("gameover-title").textContent = "Temps écoulé !";
  } else if (end.result_reason === "resignation") {
    $("gameover-icon").textContent = "🏳";
    $("gameover-title").textContent = "Abandon";
  } else {
    $("gameover-icon").textContent = isDraw ? "½" : (chess.turn() === "w" ? "♚" : "♔");
    $("gameover-title").textContent = isDraw ? "Match nul" : "Échec et mat !";
  }
  $("gameover-reason").textContent = endMessage(end);
  $("modal-analyse-row").hidden = chess.history().length === 0;
  $("gameover-modal").classList.add("open");
}

function undoMove() {
  if (!solo.undoStack.length || solo.thinking) return;
  closeModals();
  if (mode === "solo") {
    // revient à la dernière position où c'est au tour de l'humain
    do {
      const snap = solo.undoStack.pop();
      if (!snap) break;
      chess = new Chess(snap.fen);
      lastMove = snap.lastMove;
    } while (solo.undoStack.length && chess.turn() !== solo.humanColor);
  } else {
    const snap = solo.undoStack.pop();
    if (snap) {
      chess = new Chess(snap.fen);
      lastMove = snap.lastMove;
    }
  }

  if (game.status === "finished") {
    game = { ...game, status: "active", result: null, result_reason: null };
    startClock(currentTC); // la pendule repart (même base)
  }
  selected = null;
  renderAll();
}

$("btn-undo").addEventListener("click", undoMove);
// Modale de fin : « Quitter » (l'annulation reste dans le panneau, partie active seulement)
$("btn-modal-undo").addEventListener("click", quitFromModal);
$("btn-modal-analyse").addEventListener("click", analyseCurrentGame);
$("btn-modal-new").addEventListener("click", restartMode);
$("btn-solo-new").addEventListener("click", restartMode);

$("btn-solo-side").addEventListener("click", () => {
  solo.humanColor = solo.humanColor === "w" ? "b" : "w";
  startSoloGame();
});

$("btn-flip").addEventListener("click", () => {
  if (mode !== "solo") return;
  solo.flipped = !solo.flipped;
  renderBoard();
  renderSide();
});

$("solo-difficulty").addEventListener("change", (e) => {
  solo.difficulty = parseInt(e.target.value, 10) || 2;
});

// ---------- tentative de coup (clic ou glisser-déposer) ----------
function attemptMove(from, to) {
  const destMoves = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
  if (!destMoves.length) return;

  if (mode === "online") {
    playMove(from, to); // en ligne : promotion automatique en dame (comportement inchangé)
    return;
  }
  if (destMoves.some((m) => m.promotion)) {
    openPromotionModal(from, to, destMoves);
    return;
  }
  commitLocalMove(from, to, "q");
}

function commitLocalMove(from, to, promotion) {
  if (mode === "solo") soloMove(from, to, promotion);
  else localMove(from, to, promotion);
}

function openPromotionModal(from, to, moves) {
  const grid = $("promotion-choices");
  grid.innerHTML = "";
  ["q", "r", "b", "n"].forEach((type) => {
    const m = moves.find((x) => x.promotion === type);
    if (!m) return;
    const btn = document.createElement("button");
    btn.className = "promo-btn";
    btn.innerHTML = `<span class="promo-icon">${PIECE_SVGS[chess.turn() + type.toUpperCase()]}</span><span>${PIECE_NAMES_FR[type]}</span>`;
    btn.addEventListener("click", () => {
      $("promotion-modal").classList.remove("open");
      commitLocalMove(from, to, type);
    });
    grid.appendChild(btn);
  });
  $("promotion-modal").classList.add("open");
}

// ---------- interactions plateau ----------
// Le mode autorise-t-il un coup maintenant ? (en ligne : mon trait ; solo : humain ; local/analyse : les deux côtés)
function canMoveNow() {
  if (!game || game.status !== "active" || chess.isGameOver() || loading) return false;
  if (mode === "online") return chess.turn() === myColor;
  if (mode === "solo") return !solo.thinking && chess.turn() === solo.humanColor;
  return true;
}

function canPick(piece) {
  if (mode === "online") return piece.color === myColor;
  if (mode === "solo") return piece.color === solo.humanColor;
  return true; // local + analyse : toutes les pièces
}

// Couleur du joueur en bas de l'échiquier + orientation du plateau
function bottomColorNow() {
  if (mode === "online") return myColor;
  if (mode === "solo") return solo.humanColor;
  return "w";
}
function isFlipped() {
  return mode === "online" ? myColor === "b" : solo.flipped;
}

$("board").addEventListener("click", (ev) => {
  const sq = ev.target.closest(".square");
  if (!sq || !game || loading) return;
  if (mode === "solo" && solo.thinking) return;
  const square = sq.dataset.square;

  if (!canMoveNow()) return;

  const piece = chess.get(square);

  if (selected) {
    const legal = chess.moves({ square: selected, verbose: true });
    const dest = legal.find((m) => m.to === square);
    if (dest) { attemptMove(selected, square); return; }
  }

  if (piece && canPick(piece)) {
    selected = square;
    renderBoard();
  } else {
    selected = null;
    renderBoard();
  }
});

// ---------- glisser-déposer (pointer events : souris & tactile) ----------
let dragState = null;

$("board").addEventListener("pointerdown", (ev) => {
  if (!game || loading) return;
  if (mode === "solo" && solo.thinking) return;
  if (!canMoveNow()) return;

  const pw = ev.target.closest(".piece-wrap");
  const sq = ev.target.closest(".square");
  if (!pw || !sq) return;
  const from = sq.dataset.square;
  const piece = chess.get(from);
  if (!piece || !canPick(piece)) return;

  selected = from;
  const legal = chess.moves({ square: from, verbose: true });
  renderBoard();

  const livePw = $("board").querySelector(`[data-square="${from}"] .piece-wrap`);
  const rect = (livePw || pw).getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = "drag-ghost";
  ghost.style.width = `${rect.width || 48}px`;
  ghost.style.height = `${rect.height || 48}px`;
  ghost.style.left = `${ev.clientX}px`;
  ghost.style.top = `${ev.clientY}px`;
  ghost.innerHTML = PIECE_SVGS[piece.color + piece.type.toUpperCase()];
  document.body.appendChild(ghost);
  if (livePw) livePw.classList.add("dragging");

  dragState = { from, ghost, moved: false, startX: ev.clientX, startY: ev.clientY, legal, pieceEl: livePw };

  const onMove = (e2) => {
    if (!dragState) return;
    if (Math.hypot(e2.clientX - dragState.startX, e2.clientY - dragState.startY) > 5) {
      dragState.moved = true;
      if (dragState.pieceEl) dragState.pieceEl.classList.add("dragging");
    }
    dragState.ghost.style.left = `${e2.clientX}px`;
    dragState.ghost.style.top = `${e2.clientY}px`;
  };

  const onUp = (e2) => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (!dragState) return;
    const { ghost: g, moved, from: src, legal: moves } = dragState;
    const pieceEl = dragState.pieceEl;
    dragState = null;
    g.remove();
    if (pieceEl) pieceEl.classList.remove("dragging");

    if (!moved) { renderBoard(); return; }

    const boardRect = $("board").getBoundingClientRect();
    const x = e2.clientX - boardRect.left;
    const y = e2.clientY - boardRect.top;
    if (x >= 0 && y >= 0 && x < boardRect.width && y < boardRect.height) {
      const vc = Math.floor((x / boardRect.width) * 8);
      const vr = Math.floor((y / boardRect.height) * 8);
      const flip = isFlipped();
      const r = flip ? 7 - vr : vr;
      const c = flip ? 7 - vc : vc;
      const to = fileOf(c) + rankOf(r);
      if (to !== src && moves.some((m) => m.to === to)) {
        attemptMove(src, to);
        return;
      }
    }
    renderBoard();
  };

  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
});

async function playMove(from, to) {
  if (loading) return;
  loading = true;
  try {
    const mv = chess.move({ from, to, promotion: "q" });
    if (!mv) return;
    selected = null;
    lastMove = { from: mv.from, to: mv.to };

    const end = computeEnd();
    const moveNumber = chess.history().length;

    const { error } = await sb.from("moves").insert({
      game_id: game.id,
      move_number: moveNumber,
      player: user.id,
      san: mv.san,
      fen: chess.fen(),
    });
    if (error) throw error;

    const patch = { fen: chess.fen() };
    if (end) Object.assign(patch, end);

    const { error: gErr } = await sb.from("games").update(patch).eq("id", game.id);
    if (gErr) throw gErr;

    if (end) toast(endMessage(end), "ok");
    else if (mv.promotion) toast("Promotion en dame ♛", "ok");

    renderAll();
  } catch (err) {
    toast(err.message || "Coup refusé.", "err");
    // resynchronise l'état local
    const { data } = await sb.from("games").select("fen").eq("id", game.id).single();
    if (data) { chess = new Chess(data.fen); selected = null; renderAll(); }
  } finally {
    loading = false;
  }
}

function computeEnd() {
  if (!chess.isGameOver()) return null;
  if (chess.isCheckmate()) {
    const winner = chess.turn() === "w" ? "black" : "white";
    return { status: "finished", result: winner, result_reason: "checkmate" };
  }
  return { status: "finished", result: "draw", result_reason: endReason() };
}

function endReason() {
  if (chess.isStalemate()) return "stalemate";
  if (chess.isInsufficientMaterial()) return "insufficient material";
  if (chess.isThreefoldRepetition()) return "threefold repetition";
  return "fifty-move rule";
}

function endMessage(end) {
  if (mode === "local" || mode === "analysis") {
    if (end.result === "draw") return "Partie nulle (" + reasonFr(end.result_reason) + ")";
    const side = end.result === "white" ? "les Blancs" : "les Noirs";
    return `🏆 ${side.charAt(0).toUpperCase() + side.slice(1)} l'emportent (${reasonFr(end.result_reason)}).`;
  }
  if (end.result === "draw") return "Partie nulle (" + reasonFr(end.result_reason) + ")";
  const iWon = (end.result === "white" && myColor === "w") || (end.result === "black" && myColor === "b");
  const reason = reasonFr(end.result_reason || "");
  if (end.result_reason === "timeout") {
    return iWon ? "⏱ Vous gagnez sur temps ! (adversaire épuisé)" : "⏱ Temps écoulé — vous perdez.";
  }
  if (end.result_reason === "resignation") {
    return iWon ? "🏆 Votre adversaire a abandonné — vous gagnez !" : "🏳 Vous avez abandonné.";
  }
  return iWon ? "🏆 Échec et mat — vous gagnez !" : "Échec et mat — vous perdez.";
}

function reasonFr(r) {
  return ({
    "stalemate": "pat",
    "insufficient material": "matériel insuffisant",
    "threefold repetition": "répétition triple",
    "fifty-move rule": "règle des 50 coups",
    "resignation": "abandon",
    "checkmate": "échec et mat",
    "timeout": "temps écoulé",
  })[r] || r;
}

$("btn-resign").addEventListener("click", async () => {
  if (!game || game.status !== "active") return;
  if (!confirm("Abandonner la partie ?")) return;
  const end = { status: "finished", result: myColor === "w" ? "black" : "white", result_reason: "resignation" };
  if (mode !== "online") {
    // abandon d'une partie locale (solo / 2 joueurs / analyse) — aucun appel réseau
    stopClock();
    game = { ...game, ...end };
    renderAll();
    openGameOverModal(end);
    toast("Vous avez abandonné.", "err");
    return;
  }
  const { error } = await sb.from("games").update(end).eq("id", game.id);
  if (error) return toast(error.message, "err");
  toast("Vous avez abandonné.", "err");
});

$("btn-leave").addEventListener("click", leaveGame);

$("btn-copy-code").addEventListener("click", async () => {
  if (!game) return;
  try {
    await navigator.clipboard.writeText(game.code);
    toast("Code copié : " + game.code);
  } catch (_) {
    toast("Code : " + game.code);
  }
});

// ---------- rendu ----------
function renderAll() {
  renderBoard();
  renderSide();
  renderStatus();
  renderAnalysis();
  renderClocks();
}

// ---------- analyse en direct (barre + métriques + meilleur coup) ----------
function fmtEval(cp) {
  const v = cp / 100;
  return (v > 0 ? "+" : "") + v.toFixed(2);
}

function materialDiff() {
  let diff = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell) continue;
      diff += (MAT_VALUES[cell.type] || 0) * (cell.color === "w" ? 1 : -1);
    }
  }
  return diff;
}

function renderAnalysis() {
  const card = $("analysis-card");
  const bar = $("eval-bar");
  if (!card || !bar) return;
  // Partie en cours : barre et analyse masquées, sauf option explicite « Analyse pendant la partie ».
  const liveGame = !!game && game.status === "active" && mode !== "analysis";
  const on = !!appearance.evalBar && (!liveGame || !!appearance.liveAnalysis);
  card.classList.toggle("hidden", !on);
  bar.classList.toggle("hidden", !on);
  if (!on) return;

  const cp = evaluateSolo(chess); // centipions, POV Blancs
  const bottomColor = bottomColorNow();
  const bottomCp = bottomColor === "w" ? cp : -cp;
  const share = 100 / (1 + Math.exp(-cp / 400));
  bar.classList.toggle("flipped", bottomColor === "b");
  $("eval-fill").style.height = `${share.toFixed(1)}%`;
  $("eval-tag-bottom").textContent = fmtEval(bottomCp);
  $("eval-tag-top").textContent = fmtEval(-bottomCp);

  $("live-eval").textContent = fmtEval(cp);
  $("live-eval").style.color = cp > 25 ? "var(--emerald)" : cp < -25 ? "#f87171" : "var(--text)";

  const mat = materialDiff();
  $("live-material").textContent = (mat > 0 ? "+" : "") + mat;
  $("live-material").style.color = mat > 0 ? "var(--emerald)" : mat < 0 ? "#f87171" : "var(--text)";

  $("eval-advantage").textContent =
    Math.abs(cp) < 50 ? "Équilibrée" : cp > 0 ? `Blancs +${(cp / 100).toFixed(1)}` : `Noirs +${(-cp / 100).toFixed(1)}`;

  let best = "—";
  if (!chess.isGameOver()) {
    try {
      const m = findBestSoloMove(2);
      if (m) {
        const probe = new Chess(chess.fen());
        const mv = probe.move({ from: m.from, to: m.to, promotion: m.promotion || "q" });
        if (mv) best = mv.san;
      }
    } catch (_) { /* position illégitime : on laisse « — » */ }
  }
  $("best-move").textContent = best;
}

// ---------- flèche d'indice (SVG par-dessus le plateau) ----------
function drawArrow(from, to) {
  const svg = $("hint-arrow");
  if (!svg) return;
  const flip = isFlipped();
  const center = (sq) => {
    let c = "abcdefgh".indexOf(sq[0]);
    let r = 8 - Number(sq[1]);
    if (flip) { c = 7 - c; r = 7 - r; }
    return { x: (c + 0.5) * 100, y: (r + 0.5) * 100 };
  };
  const a = center(from);
  const b = center(to);
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const ex = b.x - Math.cos(ang) * 34;
  const ey = b.y - Math.sin(ang) * 34;
  const hx = b.x - Math.cos(ang) * 10;
  const hy = b.y - Math.sin(ang) * 10;
  const head = 26;
  const p1x = hx - Math.cos(ang - 0.5) * head;
  const p1y = hy - Math.sin(ang - 0.5) * head;
  const p2x = hx - Math.cos(ang + 0.5) * head;
  const p2y = hy - Math.sin(ang + 0.5) * head;
  const color = "rgba(16, 185, 129, 0.9)";
  svg.innerHTML =
    `<line x1="${a.x}" y1="${a.y}" x2="${ex}" y2="${ey}" stroke="${color}" stroke-width="12" stroke-linecap="round"/>` +
    `<polygon points="${hx},${hy} ${p1x},${p1y} ${p2x},${p2y}" fill="${color}"/>`;
}

$("btn-hint").addEventListener("click", () => {
  if (!game || chess.isGameOver()) return;
  try {
    const m = findBestSoloMove(Math.max(2, solo.difficulty));
    if (m) {
      renderBoard();
      drawArrow(m.from, m.to);
      toast(`💡 Indice : ${m.from} → ${m.to}`);
    }
  } catch (_) { /* ignore */ }
});

function renderBoard() {
  const board = $("board");
  board.innerHTML = "";
  const hintSvg = $("hint-arrow");
  if (hintSvg) hintSvg.innerHTML = ""; // la flèche d'indice disparaît à chaque rendu
  const rows = chess.board(); // rows[0] = rang 8
  const flip = isFlipped();
  const checkSquare = chess.isCheck() ? findKing(chess.turn()) : null;
  const legalForSelected = selected ? chess.moves({ square: selected, verbose: true }) : [];

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const rr = flip ? 7 - vr : vr;
      const cc = flip ? 7 - vc : vc;
      const row = rows[rr];
      const cell = row ? row[cc] : null;
      const square = fileOf(cc) + rankOf(rr);

      const div = document.createElement("div");
      div.className = `square ${(rr + cc) % 2 === 0 ? "light" : "dark"}`;
      div.dataset.square = square;

      if (selected === square) div.classList.add("selected");
      if (lastMove && (lastMove.from === square || lastMove.to === square)) div.classList.add("last-move");
      if (checkSquare === square) div.classList.add("check");

      const myTurn = game && game.status === "active" && chess.turn() === myColor && !chess.isGameOver()
        && !(mode === "solo" && solo.thinking);
      if (myTurn && cell && cell.color === myColor) div.classList.add("movable");

      // coordonnées (comme la référence : rang en haut, fichier en bas)
      if (appearance.coords && vc === 0) {
        const rl = document.createElement("span");
        rl.className = "coord-r";
        rl.textContent = rankOf(rr);
        div.appendChild(rl);
      }
      if (appearance.coords && vr === 7) {
        const fl = document.createElement("span");
        fl.className = "coord-f";
        fl.textContent = fileOf(cc);
        div.appendChild(fl);
      }

      // indicateurs de coups légaux : point (déplacement) / anneau (capture)
      const dest = legalForSelected.find((m) => m.to === square);
      if (appearance.legalDots && dest) {
        const ind = document.createElement("span");
        ind.className = dest.captured ? "legal-ring" : "dot";
        div.appendChild(ind);
      }

      if (cell) {
        const pw = document.createElement("span");
        pw.className = "piece-wrap";
        pw.innerHTML = PIECE_SVGS[cell.color + cell.type.toUpperCase()];
        div.appendChild(pw);
      }
      board.appendChild(div);
    }
  }
}

function fileOf(c) { return "abcdefgh"[c]; }
function rankOf(r) { return String(8 - r); }

function findKing(color) {
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === color) return cell.square;
    }
  }
  return null;
}

function renderSide() {
  $("game-code").textContent = game ? game.code : "——————";

  const selfIsWhite = myColor === "w";
  if (game?.solo) {
    $("self-name").textContent = `Vous (α ${profile?.username || "Joueur"})`;
    $("opponent-name").textContent = "🤖 IA";
  } else if (mode === "local") {
    $("self-name").textContent = "Blancs (Local)";
    $("opponent-name").textContent = "Noirs (Local)";
  } else if (mode === "analysis") {
    $("self-name").textContent = "Blancs (Analyse)";
    $("opponent-name").textContent = "Noirs (Analyse)";
  } else {
    const whiteName = game?.white?.username ? "α " + game.white.username : "Blancs";
    const blackName = game?.black?.username ? "α " + game.black.username : "Noirs";
    $("self-name").textContent = selfIsWhite ? whiteName : blackName;
    $("opponent-name").textContent = selfIsWhite ? blackName : whiteName;
  }
  $("self-color").textContent = selfIsWhite ? "♔" : "♚";
  $("opponent-color").textContent = selfIsWhite ? "♚" : "♔";

  // liste des coups
  const hist = chess.history();
  const list = $("move-list");
  list.innerHTML = "";
  for (let i = 0; i < hist.length; i += 2) {
    const li = document.createElement("li");
    const w = hist[i] ? `<span class="san">${hist[i]}</span>` : "";
    const b = hist[i + 1] ? `<span class="san">${hist[i + 1]}</span>` : "";
    li.innerHTML = `${w} ${b}`;
    list.appendChild(li);
  }
  list.scrollTop = list.scrollHeight;

  // barres « au tour »
  const active = game && game.status === "active" && !chess.isGameOver();
  const myTurn = active && chess.turn() === myColor;
  $("self-bar").classList.toggle("turn", !!myTurn);
  $("opponent-bar").classList.toggle("turn", !!active && !myTurn);
  $("self-dot").classList.toggle("active", !!myTurn);
  $("opponent-dot").classList.toggle("active", !!active && !myTurn);

  // pièces capturées par chaque camp (+ avantage matériel)
  const verbose = chess.history({ verbose: true });
  const capturedBy = { w: [], b: [] };
  for (const m of verbose) {
    if (m.captured) capturedBy[m.color].push({ type: m.captured, color: m.color === "w" ? "b" : "w" });
  }
  const matOf = (list2) => list2.reduce((s, p) => s + (MAT_VALUES[p.type] || 0), 0);
  const diff = matOf(capturedBy.w) - matOf(capturedBy.b); // >0 = Blancs en avance
  const selfCaptured = selfIsWhite ? capturedBy.w : capturedBy.b;
  const oppCaptured = selfIsWhite ? capturedBy.b : capturedBy.w;
  const selfAdv = selfIsWhite ? diff : -diff;
  renderCapturedRow($("self-captured"), selfCaptured, selfAdv);
  renderCapturedRow($("opponent-captured"), oppCaptured, -selfAdv);

  // bouton annuler + cadence
  $("btn-undo").disabled = !solo.undoStack.length || solo.thinking;
  const badge = $("cadence-badge");
  if (badge) badge.textContent = mode === "online" ? "∞ (en ligne)" : (currentTcLabel || "∞");
}

function renderCapturedRow(container, pieces, advantage) {
  container.innerHTML = "";
  for (const p of pieces) {
    const s = document.createElement("span");
    s.className = "cap-icon";
    s.innerHTML = PIECE_SVGS[p.color + p.type.toUpperCase()];
    container.appendChild(s);
  }
  if (advantage > 0) {
    const b = document.createElement("span");
    b.className = "mat-badge";
    b.textContent = `+${advantage}`;
    container.appendChild(b);
  }
}

function renderStatus() {
  const el = $("game-status");
  el.classList.remove("neutral");
  if (!game) return;

  if (game.status === "waiting") {
    el.classList.add("neutral");
    el.textContent = `En attente d'un adversaire… Code : ${game.code}`;
    return;
  }
  if (game.status === "finished") {
    const reason = reasonFr(game.result_reason || "");
    if (!game.result || game.result === "draw") {
      el.textContent = `⚖ Partie nulle (${reason}).`;
    } else {
      const iWon = (game.result === "white" && myColor === "w") || (game.result === "black" && myColor === "b");
      el.textContent = iWon ? `🏆 Victoire (${reason}).` : `💀 Défaite (${reason}).`;
    }
    return;
  }
  if (mode === "local" || mode === "analysis") {
    const side = chess.turn() === "w" ? "Blancs" : "Noirs";
    if (chess.isCheck()) el.textContent = `⚠ Échec à ${side} !`;
    else el.textContent = `${mode === "analysis" ? "🔍 Analyse libre" : "👥 2 joueurs"} — trait aux ${side}`;
    return;
  }
  if (chess.isCheck()) {
    el.textContent = chess.turn() === myColor ? "⚠ Échec à vous !" : "⚠ Échec à l'adversaire !";
    return;
  }
  if (chess.turn() === myColor) {
    el.textContent = `▶ À vous de jouer (${myColor === "w" ? "Blancs" : "Noirs"})`;
  } else {
    el.textContent = "⏳ Au tour de l'adversaire…";
  }
}

// ============================================================
// EXERCICES (ACADÉMIE) — 9 exercices embarqués, progression locale
// ============================================================
// ============================================================
// ACADÉMIE — Parcours débutant (12 leçons) + 200 exercices
// Données : window.PARCOURS (généré par tools/build-parcours.mjs à partir
// des fichiers Google Drive « α Chess »).
// Progression 100 % locale (localStorage) — aucune dépendance serveur,
// aucun changement Supabase. Le rating affiché est la difficulté Glicko-2
// du puzzle, jamais l'Elo FIDE du joueur.
// ============================================================
const PARCOURS_KEY = "alpha_chess_parcours_v1";
const EXO_KEY = "alpha_chess_exercices_v1";
const PARC = window.PARCOURS;
const QUIZ_PASS = 8;
const SIDE_FR = { white: "les Blancs", black: "les Noirs" };
const THEME_FR = {
  endgame: "Finale", mateIn1: "Mat en 1", mateIn2: "Mat en 2", mateIn3: "Mat en 3",
  hangingPiece: "Pièce en prise", crushing: "Position écrasante", backRankMate: "Mat du couloir",
  fork: "Fourchette", kingsideAttack: "Attaque à l'aile roi", skewer: "Enfilade",
  discoveredAttack: "Attaque découverte", promotion: "Promotion", advantage: "Avantage",
  sacrifice: "Sacrifice", advancedPawn: "Pion avancé", deflection: "Déflection", pin: "Clouage",
  quietMove: "Coup silencieux", xRayAttack: "Attaque en rayon X", attraction: "Attraction",
  defensiveMove: "Coup défensif", clearance: "Déblocage", trappedPiece: "Pièce piégée",
  zugzwang: "Zugzwang", intermezzo: "Intermède", "": "Tactique",
};

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}
function inline(s) {
  return esc(s)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}
function themeLabel(t) { return THEME_FR[t] || t || "Tactique"; }
function bankLabel(bank) {
  return bank === "debutant" ? "Exercices Débutant · 400–799" : "Débutant avancé · 800–1199";
}

// ---------- progression locale ----------
let prog = { lessons: [], quizBest: 0, quizPassed: false };
let exoSolved = { debutant: [], debutant_avance: [] };
try {
  const raw = localStorage.getItem(PARCOURS_KEY);
  if (raw) prog = { ...prog, ...JSON.parse(raw) };
} catch (_) {}
try {
  const raw = localStorage.getItem(EXO_KEY);
  if (raw) exoSolved = { ...exoSolved, ...JSON.parse(raw) };
} catch (_) {}

function saveProgress() { try { localStorage.setItem(PARCOURS_KEY, JSON.stringify(prog)); } catch (_) {} }
function saveExo() { try { localStorage.setItem(EXO_KEY, JSON.stringify(exoSolved)); } catch (_) {} }

function lessonsComplete() { return prog.lessons.length >= (PARC?.lessons.length || 12); }
function bankUnlocked(bank) { return bank === "debutant" ? lessonsComplete() : !!prog.quizPassed; }

function updatePuzzleStat() {
  const el = $("stat-puzzles");
  if (el) el.textContent = `${exoSolved.debutant.length + exoSolved.debutant_avance.length} / 200`;
}

// ---------- état de la vue ----------
const academy = {
  tab: "parcours",     // parcours | controle | debutant | debutant_avance
  lesson: null,        // index de leçon ouverte (null = liste)
  quiz: null,          // { i, revealed, score, done }
  bank: "debutant",
  loadedBank: null,
  idx: 0,
  chess: null,
  sel: null,
  ply: 0,              // coups joués (pair = à l'apprenant, impair = réponse auto)
  attempts: 0,         // tentatives erronées (ouvre l'accès à la solution)
  solved: false,
  fb: null,
  explain: null,       // { san, themes } après « Voir la solution »
  gen: 0,              // invalide les timers de réponse différée
};

function activeBank() { return PARC.banks[academy.bank] || PARC.banks.debutant; }

// Ouvre une banque au premier exercice non résolu (reprise en cours de route).
function firstUnsolvedIdx() {
  const list = activeBank();
  const i = list.findIndex((x) => !exoSolved[academy.bank].includes(x.id));
  return i === -1 ? 0 : i;
}

// ============================================================
// PARCOURS — 12 leçons
// ============================================================
function openLesson(i) { academy.lesson = i; renderAcademy(); }

function renderLessonList() {
  const listEl = $("lesson-list");
  listEl.innerHTML = "";
  PARC.lessons.forEach((L, i) => {
    const done = prog.lessons.includes(L.id);
    const open = i === 0 || prog.lessons.includes(PARC.lessons[i - 1].id);
    const card = document.createElement("button");
    card.className = "lesson-card" + (done ? " done" : "") + (open ? "" : " locked");
    card.dataset.lesson = L.id;
    card.innerHTML =
      `<span class="lc-num">${done ? "✓" : open ? String(i + 1) : "🔒"}</span>` +
      `<span class="lc-body"><span class="lc-title">${esc(L.title)}</span>` +
      `<span class="lc-obj">${esc(L.objective)}</span></span>` +
      `<span class="lc-state">${done ? "Terminée" : open ? "À faire" : "Verrouillée"}</span>`;
    if (open) card.addEventListener("click", () => openLesson(i));
    listEl.appendChild(card);
  });
}

function renderBlocks(blocks) {
  return blocks.map((b) => {
    if (b.t === "p") return `<p>${inline(b.x)}</p>`;
    if (b.t === "h") return `<h4>${inline(b.x)}</h4>`;
    if (b.t === "ul") return `<ul>${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`;
    if (b.t === "ol") return `<ol>${b.items.map((i) => `<li>${inline(i)}</li>`).join("")}</ol>`;
    if (b.t === "note") return `<div class="lesson-note">${inline(b.x)}</div>`;
    if (b.t === "table") {
      return `<div class="table-wrap"><table class="lesson-table"><thead><tr>` +
        b.head.map((h) => `<th>${inline(h)}</th>`).join("") +
        `</tr></thead><tbody>` +
        b.rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("") +
        `</tbody></table></div>`;
    }
    return "";
  }).join("");
}

function renderLessonDetail() {
  const i = academy.lesson;
  const L = PARC.lessons[i];
  const done = prog.lessons.includes(L.id);
  $("lesson-num").textContent = `Leçon ${i + 1} / ${PARC.lessons.length}`;
  $("lesson-title").textContent = L.title;
  $("lesson-objective").textContent = L.objective;
  $("lesson-content").innerHTML = renderBlocks(L.blocks);

  // Mini-vérifications rattachées à la leçon (questions du contrôle)
  const checksEl = $("lesson-checks");
  checksEl.innerHTML = "";
  L.checks.forEach((ci) => {
    const c = PARC.checks[ci];
    const div = document.createElement("div");
    div.className = "check-item";
    div.dataset.check = String(ci);
    div.innerHTML =
      `<div class="check-q">✏️ ${esc(c.q)}</div>` +
      `<button class="btn ghost check-btn">Révéler la réponse</button>` +
      `<div class="check-a hidden">${esc(c.a)}</div>`;
    div.querySelector(".check-btn").addEventListener("click", (ev) => {
      div.querySelector(".check-a").classList.remove("hidden");
      ev.target.classList.add("hidden");
    });
    checksEl.appendChild(div);
  });

  const doneBtn = $("lesson-done-btn");
  doneBtn.textContent = done ? "✓ Leçon terminée" : "✓ Marquer la leçon terminée";
  doneBtn.disabled = done;
  $("lesson-next-btn").classList.toggle("hidden", i >= PARC.lessons.length - 1);
}

// ============================================================
// CONTRÔLE — quiz de 10 questions (auto-évaluation honnête)
// ============================================================
function renderQuiz() {
  const q = academy.quiz;
  const intro = $("quiz-intro"), body = $("quiz-body"), result = $("quiz-result");
  if (!q) {
    intro.classList.remove("hidden");
    body.classList.add("hidden");
    result.classList.add("hidden");
    $("quiz-progress").textContent = prog.quizPassed
      ? `Contrôle réussi · meilleur score ${prog.quizBest} / 10`
      : `${PARC.checks.length} questions · ${QUIZ_PASS}/10 pour réussir`;
    return;
  }
  intro.classList.add("hidden");
  if (q.done) {
    body.classList.add("hidden");
    result.classList.remove("hidden");
    const pass = q.score >= QUIZ_PASS;
    result.innerHTML =
      `<div class="quiz-score">${q.score} / 10</div>` +
      `<p class="quiz-verdict ${pass ? "ok" : "ko"}">` +
      (pass ? "✅ Contrôle réussi ! Les exercices Débutant avancé (800–1199) sont débloqués."
            : `Pas encore : ${QUIZ_PASS}/10 minimum. Relis les leçons concernées puis réessaie.`) +
      `</p><button class="btn primary" id="quiz-restart-btn">Recommencer le contrôle</button>`;
    $("quiz-restart-btn").addEventListener("click", () => {
      academy.quiz = { i: 0, revealed: false, score: 0, done: false };
      renderQuiz();
    });
    $("quiz-progress").textContent = `Terminé · ${q.score} / 10`;
    return;
  }
  body.classList.remove("hidden");
  result.classList.add("hidden");
  const c = PARC.checks[q.i];
  $("quiz-progress").textContent = `Question ${q.i + 1} / ${PARC.checks.length}`;
  $("quiz-q").textContent = c.q;
  const a = $("quiz-a");
  a.textContent = c.a;
  a.classList.toggle("hidden", !q.revealed);
  $("quiz-reveal-btn").classList.toggle("hidden", q.revealed);
  $("quiz-know-btn").classList.toggle("hidden", !q.revealed);
  $("quiz-dont-btn").classList.toggle("hidden", !q.revealed);
}

function quizGrade(known) {
  const q = academy.quiz;
  if (!q || q.done || !q.revealed) return;
  if (known) q.score++;
  q.i++;
  q.revealed = false;
  if (q.i >= PARC.checks.length) {
    q.done = true;
    prog.quizBest = Math.max(prog.quizBest, q.score);
    if (q.score >= QUIZ_PASS) {
      const first = !prog.quizPassed;
      prog.quizPassed = true;
      toast(first ? "Contrôle réussi — exercices avancés débloqués 🎉" : "Contrôle réussi à nouveau ✅");
    }
    saveProgress();
    renderAcademy();
  } else {
    renderQuiz();
  }
}

// ============================================================
// EXERCICES — banques « puzzle_fen » + « solution_uci »
// ============================================================
function loadPuzzle(idx) {
  const list = activeBank();
  const st = academy;
  st.gen++;
  st.idx = ((idx % list.length) + list.length) % list.length;
  const p = list[st.idx];
  st.chess = new Chess(p.fen);           // puzzle_fen affiché tel quel
  st.loadedBank = st.bank;
  st.sel = null;
  st.ply = 0;
  st.attempts = 0;
  st.explain = null;
  st.solved = exoSolved[st.bank].includes(p.id);
  st.fb = st.solved ? { text: "✅ Exercice déjà réussi.", cls: "ok" } : null;
  renderPuzzle();
}

function renderPuzzle() {
  const st = academy;
  if (!st.chess) return;
  const list = activeBank();
  const p = list[st.idx];

  $("puzzle-cat-label").textContent = bankLabel(st.bank);
  $("puzzle-progress").textContent = `${exoSolved[st.bank].length} / ${list.length}`;
  $("puzzle-rating").textContent = `${p.r} · Glicko-2`;
  $("puzzle-side").textContent = `Trait : ${SIDE_FR[p.side]}`;
  $("puzzle-title").textContent = `Exercice ${st.idx + 1} · ${themeLabel(p.th)}`;
  $("puzzle-prompt").textContent =
    `${SIDE_FR[p.side]} au trait — trouve la suite forcée${p.n > 1 ? ` en ${p.n} coups` : " en 1 coup"}.`;

  const fb = $("puzzle-feedback");
  fb.textContent = st.fb ? st.fb.text : "";
  fb.className = "puzzle-feedback" + (st.fb ? " " + st.fb.cls : "");

  const ex = $("puzzle-explain");
  if (st.explain) {
    ex.classList.remove("hidden");
    ex.innerHTML =
      `<div class="ex-title">Solution (notation SAN — leçon 7) :</div>` +
      `<div class="ex-san">${esc(st.explain.san)}</div>` +
      `<div class="ex-themes">Thème${st.explain.themes.length > 1 ? "s" : ""} : ` +
      `${esc(st.explain.themes.map(themeLabel).join(", ") || "Tactique")}</div>`;
  } else {
    ex.classList.add("hidden");
    ex.innerHTML = "";
  }

  // La solution n'est jamais montrée avant une tentative.
  $("puzzle-hint-btn").disabled = st.attempts === 0 || st.solved;

  const src = $("puzzle-source");
  src.href = p.game || p.url;
  src.textContent = "🔗 Partie source du puzzle (Lichess)";

  const listEl = $("puzzle-list");
  listEl.innerHTML = "";
  list.forEach((x, i) => {
    const isDone = exoSolved[st.bank].includes(x.id);
    const b = document.createElement("button");
    b.className = "puzzle-item" + (i === st.idx ? " current" : "") + (isDone ? " solved" : "");
    b.dataset.pid = x.id;
    b.innerHTML = `<span>#${i + 1} · ${esc(themeLabel(x.th))}</span>` +
      `<span class="pi-state">${isDone ? "✅" : "○"}</span>`;
    b.addEventListener("click", () => loadPuzzle(i));
    listEl.appendChild(b);
  });

  // Plateau : même moteur d'affichage que le jeu (cases + PIECE_SVGS).
  const boardEl = $("puzzle-board");
  boardEl.innerHTML = "";
  const flip = p.side === "black";       // le camp à jouer est toujours en bas
  const rows = st.chess.board();
  let checkSquare = null;
  if (st.chess.isCheck()) {
    for (const row of rows) {
      for (const cell of row) {
        if (cell && cell.type === "k" && cell.color === st.chess.turn()) checkSquare = cell.square;
      }
    }
  }
  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const rr = flip ? 7 - vr : vr;
      const cc = flip ? 7 - vc : vc;
      const cell = rows[rr][cc];
      const square = "abcdefgh"[cc] + String(8 - rr);
      const div = document.createElement("div");
      div.className = `square ${(rr + cc) % 2 === 0 ? "light" : "dark"}`;
      div.dataset.square = square;
      if (st.sel === square) div.classList.add("selected");
      if (checkSquare === square) div.classList.add("check");
      if (appearance.coords && vc === 0) {
        const s = document.createElement("span");
        s.className = "coord-r";
        s.textContent = String(8 - rr);
        div.appendChild(s);
      }
      if (appearance.coords && vr === 7) {
        const s = document.createElement("span");
        s.className = "coord-f";
        s.textContent = "abcdefgh"[cc];
        div.appendChild(s);
      }
      if (cell) {
        const pw = document.createElement("span");
        pw.className = "piece-wrap";
        pw.innerHTML = PIECE_SVGS[cell.color + cell.type.toUpperCase()];
        div.appendChild(pw);
      }
      boardEl.appendChild(div);
    }
  }
}

function markSolved(p) {
  const st = academy;
  st.solved = true;
  if (!exoSolved[st.bank].includes(p.id)) {
    exoSolved[st.bank].push(p.id);
    saveExo();
    updatePuzzleStat();
  }
  st.fb = {
    text: `✅ Résolu ! ${p.r} Glicko-2 — difficulté du puzzle, pas ton Elo FIDE. Thème : ${themeLabel(p.th)}.`,
    cls: "ok",
  };
  toast("Exercice résolu 💪");
  renderPuzzle();
}

function scheduleReply(p) {
  const st = academy;
  const gen = st.gen;
  setTimeout(() => {
    if (gen !== st.gen || !st.chess) return;
    const uci = p.uci.split(" ")[st.ply];
    if (!uci) return;
    try {
      st.chess.move(uci.length === 5
        ? { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }
        : { from: uci.slice(0, 2), to: uci.slice(2, 4) });
    } catch (_) { return; }
    st.ply++;
    st.fb = null;
    renderPuzzle();
  }, 400);
}

// ---------- interaction plateau ----------
$("puzzle-board").addEventListener("click", (ev) => {
  const sq = ev.target.closest(".square");
  const st = academy;
  if (!sq || !st.chess || st.solved) return;
  if (st.ply % 2 === 1) return;            // la réponse adverse est en cours
  const p = activeBank()[st.idx];
  const color = p.side === "white" ? "w" : "b";
  const square = sq.dataset.square;
  const piece = st.chess.get(square);
  const plies = p.uci.split(" ");
  const expected = plies[st.ply] || "";

  if (st.sel && st.sel !== square) {
    // Coup attendu ? solution_uci commence par le coup de l'apprenant.
    if (st.sel === expected.slice(0, 2) && square === expected.slice(2, 4)) {
      const promo = expected.length === 5 ? expected[4] : null;
      let mv = null;
      try {
        mv = st.chess.move(promo ? { from: st.sel, to: square, promotion: promo } : { from: st.sel, to: square });
      } catch (_) {}
      if (mv) {
        st.sel = null;
        st.ply++;
        st.explain = null;
        if (st.ply >= plies.length) markSolved(p);
        else { st.fb = null; renderPuzzle(); scheduleReply(p); }
        return;
      }
    }
    if (piece && piece.color === color) {   // changer de pièce sélectionnée
      st.sel = square;
      st.fb = null;
      renderPuzzle();
      return;
    }
    // Coup incorrect : refusé, la position reste en place.
    st.attempts++;
    st.sel = null;
    st.fb = { text: "❌ Coup refusé — pas la suite attendue. Réessaie ou affiche la solution.", cls: "ko" };
    renderPuzzle();
    return;
  }
  if (st.sel === square) { st.sel = null; renderPuzzle(); return; }
  if (piece && piece.color === color) { st.sel = square; st.fb = null; renderPuzzle(); }
});

// ---------- actions ----------
$("puzzle-hint-btn").addEventListener("click", () => {
  const st = academy;
  const p = activeBank()[st.idx];
  if (st.attempts === 0 || st.solved) return;
  st.explain = { san: p.san, themes: p.themes };
  renderPuzzle();
});
$("puzzle-retry-btn").addEventListener("click", () => {
  loadPuzzle(academy.idx);
  academy.solved = false;   // rejoue même un exercice déjà réussi (progression conservée)
  academy.fb = null;
  renderPuzzle();
});
$("puzzle-next-btn").addEventListener("click", () => loadPuzzle(academy.idx + 1));

// ============================================================
// ORCHESTRATION DES PANNEAUX
// ============================================================
function renderLock() {
  const isAv = academy.bank === "debutant_avance";
  $("lock-title").textContent = isAv ? "Exercices Débutant avancé verrouillés" : "Exercices Débutant verrouillés";
  $("lock-text").textContent = isAv
    ? `Réussis le contrôle débutant (${QUIZ_PASS}/10 minimum) pour débloquer les 100 exercices de rating 800–1199.`
    : `Termine les ${PARC.lessons.length} leçons du parcours pour débloquer les 100 exercices de rating 400–799.`;
  $("lock-go-btn").textContent = isAv ? "Aller au contrôle" : "Aller au parcours";
}

function renderAcademy() {
  if (!PARC) return;
  document.querySelectorAll(".tab-btn[data-cat]").forEach((b) =>
    b.classList.toggle("active", b.dataset.cat === academy.tab)
  );
  $("academy-parcours").classList.toggle("hidden", academy.tab !== "parcours");
  $("academy-controle").classList.toggle("hidden", academy.tab !== "controle");
  $("academy-exo").classList.toggle("hidden", academy.tab !== "debutant" && academy.tab !== "debutant_avance");

  $("tab-lessons-progress").textContent = `${prog.lessons.length} / ${PARC.lessons.length}`;
  $("tab-quiz-state").textContent = prog.quizPassed ? "✓" : prog.quizBest ? `${prog.quizBest}/10` : "";
  $("tab-debutant-lock").classList.toggle("hidden", lessonsComplete());
  $("tab-avance-lock").classList.toggle("hidden", !!prog.quizPassed);

  if (academy.tab === "parcours") {
    if (academy.lesson == null) {
      $("lesson-detail").classList.add("hidden");
      $("lesson-list").classList.remove("hidden");
      renderLessonList();
    } else {
      $("lesson-list").classList.add("hidden");
      $("lesson-detail").classList.remove("hidden");
      renderLessonDetail();
    }
  } else if (academy.tab === "controle") {
    renderQuiz();
  } else {
    academy.bank = academy.tab;
    const unlocked = bankUnlocked(academy.bank);
    $("exo-lock").classList.toggle("hidden", unlocked);
    $("exo-play").classList.toggle("hidden", !unlocked);
    if (!unlocked) renderLock();
    else if (!academy.chess || academy.loadedBank !== academy.bank) loadPuzzle(firstUnsolvedIdx());
    else renderPuzzle();
  }
}

// ---------- événements ----------
document.querySelectorAll(".tab-btn[data-cat]").forEach((b) =>
  b.addEventListener("click", () => { academy.tab = b.dataset.cat; renderAcademy(); })
);
$("lesson-back").addEventListener("click", () => { academy.lesson = null; renderAcademy(); });
$("lesson-done-btn").addEventListener("click", () => {
  const i = academy.lesson;
  if (i == null) return;
  const L = PARC.lessons[i];
  if (!prog.lessons.includes(L.id)) { prog.lessons.push(L.id); saveProgress(); }
  if (i < PARC.lessons.length - 1) {
    toast(`Leçon ${i + 1} terminée ✓`);
    academy.lesson = i + 1;
  } else {
    academy.lesson = null;
    toast("Parcours terminé ! Passe maintenant le contrôle 📝");
    renderAcademy();
    return;
  }
  renderAcademy();
});
$("lesson-next-btn").addEventListener("click", () => {
  const i = academy.lesson;
  if (i == null || i >= PARC.lessons.length - 1) return;
  if (!prog.lessons.includes(PARC.lessons[i].id)) {
    toast("Marque d'abord cette leçon comme terminée.", "ko");
    return;
  }
  academy.lesson = i + 1;
  renderAcademy();
});
$("quiz-start-btn").addEventListener("click", () => {
  academy.quiz = { i: 0, revealed: false, score: 0, done: false };
  renderQuiz();
});
$("quiz-reveal-btn").addEventListener("click", () => {
  if (academy.quiz) { academy.quiz.revealed = true; renderQuiz(); }
});
$("quiz-know-btn").addEventListener("click", () => quizGrade(true));
$("quiz-dont-btn").addEventListener("click", () => quizGrade(false));
$("lock-go-btn").addEventListener("click", () => {
  academy.tab = academy.bank === "debutant_avance" ? "controle" : "parcours";
  academy.lesson = null;
  renderAcademy();
});

// ============================================================
// ANALYSE — échiquier libre, import PGN / FEN, correction Stockfish
// Moteur : Stockfish 19 « lite single-thread » (WASM, sans headers COOP/COEP).
// Fichiers npm épinglés en version ; octets vérifiés par SRI (sha384) avant usage.
// Aucune donnée n'est envoyée au serveur : tout reste dans le navigateur.
// ============================================================
const SF_JS_SRI = "sha384-wqfh5aabHNdE3A9Qn1PfZ8ibKwAiR1Fl6PycOpJjJcUSPEsNdI5/XGmbs0HtYgpo";
const SF_WASM_SRI = "sha384-DvvftEPxgCzGbRwiixCoW4FasRWXnos4yh1FKhm4JUE3SPhNfpMEE1lVCBV0wlVf";
// Sources essayées dans l'ordre : même fichier npm (stockfish@19.0.2), même SRI.
// Si une source est bloquée ou modifiée en chemin, la suivante est utilisée.
const SF_SOURCES = [
  { name: "unpkg", base: "https://unpkg.com/stockfish@19.0.2/bin/" },
  { name: "jsDelivr", base: "https://cdn.jsdelivr.net/npm/stockfish@19.0.2/bin/" },
];

async function fetchVerified(url, sri) {
  const res = await fetch(url, { integrity: sri, mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.arrayBuffer();
}

// Télécharge le moteur (JS + WASM) depuis la première source qui répond avec le bon contenu.
async function sfDownload() {
  const errors = [];
  for (const src of SF_SOURCES) {
    try {
      const [js, wasm] = await Promise.all([
        fetchVerified(`${src.base}stockfish-19-lite-single.js`, SF_JS_SRI),
        fetchVerified(`${src.base}stockfish-19-lite-single.wasm`, SF_WASM_SRI),
      ]);
      return { js, wasm };
    } catch (err) {
      errors.push(`${src.name} : ${err.message || err}`);
    }
  }
  throw new Error(`moteur introuvable (${errors.join(" ; ")}). Vérifiez votre connexion ou désactivez le bloqueur de scripts pour ce site.`);
}

// Moteur UCI : une seule requête à la fois, cache par (FEN, profondeur).
const sfEngine = {
  status: "idle",        // idle | loading | ready | error
  failed: "",            // message d'erreur persistant (évite de re-télécharger en boucle)
  worker: null,
  ready: null,
  job: null,             // requête en cours (poignée de main ou évaluation)
  queue: [],
  busy: false,
  multipv: 1,            // valeur courante de MultiPV dans le worker
  skill: 20,             // Skill Level courant : 20 = pleine force (analyse) ; l'IA de partie règle selon la difficulté
  cache: new Map(),
};

function sfOnLine(line) {
  const j = sfEngine.job;
  if (!j) return;
  if (j.hs) { if (j.hs.test(line)) j.done(); return; }
  if (line.startsWith("info") && / score (cp|mate) /.test(line)) {
    const mp = / multipv (\d+)/.exec(line);
    const rank = mp ? Number(mp[1]) : 1;
    j.lines[rank] = line;
    if (rank === 1) j.last = line;
  }
  if (line.startsWith("bestmove")) j.done(line.split(" ")[1]);
}

function sfHandshake(cmd, re) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("le moteur ne répond pas")), 20000);
    sfEngine.job = { hs: re, done: () => { clearTimeout(timer); sfEngine.job = null; resolve(); } };
    sfEngine.worker.postMessage(cmd);
  });
}

function sfStart() {
  if (sfEngine.ready) return sfEngine.ready;
  sfEngine.status = "loading";
  sfEngine.ready = (async () => {
    if (typeof Worker === "undefined" || typeof Blob === "undefined") throw new Error("Web Workers non disponibles");
    const { js, wasm } = await sfDownload();
    const jsUrl = URL.createObjectURL(new Blob([js], { type: "text/javascript" }));
    const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
    // Le moteur lit l'URL de son .wasm dans le fragment (#) de son URL de Worker.
    sfEngine.worker = new Worker(`${jsUrl}#${encodeURIComponent(wasmUrl)}`);
    sfEngine.multipv = 1;
    sfEngine.skill = 20;
    sfEngine.worker.onmessage = (ev) => sfOnLine(String(ev.data));
    sfEngine.worker.onerror = () => { sfEngine.failed = "le moteur a planté"; };
    await sfHandshake("uci", /^uciok/);
    await sfHandshake("isready", /^readyok/);
    sfEngine.status = "ready";
  })().catch((err) => {
    // Échec non définitif : la prochaine évaluation réessaie le téléchargement.
    sfEngine.status = "error";
    sfEngine.failed = err.message || String(err);
    sfEngine.ready = null;
    if (sfEngine.worker) sfEngine.worker.terminate();
    sfEngine.worker = null;
    throw err;
  });
  return sfEngine.ready;
}

function sfParse(infoLine, best, fen) {
  const white = fen.split(" ")[1] === "w";
  const sign = white ? 1 : -1;
  let cp = 0;
  let mate = null;
  const m = infoLine ? / score (cp|mate) (-?\d+)/.exec(infoLine) : null;
  if (m && m[1] === "cp") cp = Number(m[2]);
  if (m && m[1] === "mate") mate = Number(m[2]);
  // Score exprimé du point de vue du camp au trait → converti en point de vue des Blancs.
  let mateWhite = null;
  if (mate !== null) mateWhite = mate === 0 ? (white ? -1 : 1) : sign * mate;
  const pvm = infoLine ? / pv (.+)$/.exec(infoLine) : null;
  const pv = pvm ? pvm[1].trim().split(" ").filter((u) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u)) : [];
  const validUci = best && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(best) ? best : null; // « (none) » = position terminale
  return { best: validUci, cpWhite: sign * cp, mateWhite, pv };
}

// Réglage de force (UCI « Skill Level », 0–20). Ne change que si nécessaire.
function sfApplySkill(level) {
  if (sfEngine.skill === level) return;
  sfEngine.worker.postMessage(`setoption name Skill Level value ${level}`);
  sfEngine.skill = level;
}

// Lance une recherche et renvoie le coup (bestmove) ; délai maximal borné.
function sfGo(positionCmd, goCmd, timeoutMs) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      sfEngine.job = null;
      reject(new Error("délai de calcul dépassé"));
    }, timeoutMs);
    sfEngine.job = {
      last: null,
      lines: {},
      done: (bestMove) => {
        clearTimeout(timer);
        sfEngine.job = null;
        resolve(bestMove);
      },
    };
    sfEngine.worker.postMessage(positionCmd);
    sfEngine.worker.postMessage(goCmd);
  });
}

// Coup de l'IA de partie demandé au moteur (file partagée avec l'analyse, exécutée une à la fois).
function sfPlay(fen, cfg) {
  return new Promise((resolve, reject) => {
    sfEngine.queue.push({ kind: "play", fen, skill: cfg.skill, depth: cfg.depth, movetime: cfg.movetime, resolve, reject });
    sfPump();
  });
}

const sfPending = new Map(); // clé → promesse : évite de calculer deux fois la même position
function sfKey(fen, depth, multipv) { return `${depth}|${multipv}|${fen}`; }
function sfEvaluate(fen, depth, multipv = 1) {
  const key = sfKey(fen, depth, multipv);
  if (sfEngine.cache.has(key)) return Promise.resolve(sfEngine.cache.get(key));
  if (sfPending.has(key)) return sfPending.get(key);
  const p = new Promise((resolve, reject) => {
    sfEngine.queue.push({ fen, depth, multipv, key, resolve, reject });
    sfPump();
  });
  sfPending.set(key, p);
  const clear = () => sfPending.delete(key);
  p.then(clear, clear);
  return p;
}

function sfIllegal(fen) {
  const parts = fen.split(" ");
  parts[1] = parts[1] === "w" ? "b" : "w"; // on inverse le trait : le camp qui vient de jouer doit être hors d'échec
  parts[3] = "-";
  return new Chess(parts.join(" ")).isCheck();
}

async function sfPump() {
  if (sfEngine.busy) return;
  const task = sfEngine.queue.shift();
  if (!task) return;
  sfEngine.busy = true;
  try {
    // Coup de l'IA de partie : Skill Level / profondeur / temps selon la difficulté, sans cache.
    if (task.kind === "play") {
      await sfStart();
      if (sfEngine.multipv !== 1) {
        sfEngine.worker.postMessage("setoption name MultiPV value 1");
        sfEngine.multipv = 1;
      }
      sfApplySkill(task.skill);
      const best = await sfGo(`position fen ${task.fen}`, `go depth ${task.depth} movetime ${task.movetime}`, task.movetime + 8000);
      task.resolve(best);
      return;
    }
    // Position illégale (le camp qui n'a pas le trait est en échec) : pas d'appel au moteur, pas de score inventé.
    if (sfIllegal(task.fen)) throw new Error("position illégale : le camp qui ne joue pas est en échec");
    await sfStart();
    sfApplySkill(20); // analyse : toujours pleine force
    if (sfEngine.multipv !== task.multipv) {
      sfEngine.worker.postMessage(`setoption name MultiPV value ${task.multipv}`);
      sfEngine.multipv = task.multipv;
    }
    const { best, last, lines } = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("délai de calcul dépassé")), 30000);
      sfEngine.job = {
        last: null,
        lines: {},
        done: (bestMove) => {
          clearTimeout(timer);
          const job = sfEngine.job;
          sfEngine.job = null;
          resolve({ best: bestMove, last: job ? job.last : null, lines: job ? job.lines : {} });
        },
      };
      sfEngine.worker.postMessage(`position fen ${task.fen}`);
      sfEngine.worker.postMessage(`go depth ${task.depth}`);
    });
    // Aucune ligne d'évaluation : le moteur n'a rien calculé (position illégale, par ex.). Pas de score de remplacement.
    if (!last) throw new Error("Stockfish n'a pas évalué cette position (position illégale ?)");
    // Aucun coup renvoyé alors que la partie n'est pas finie : position illégale, pas un score nul.
    if (!best && !new Chess(task.fen).isGameOver()) throw new Error("Stockfish n'a trouvé aucun coup dans cette position (position illégale ?)");
    const out = sfParse(last, best, task.fen);
    // Variantes (MultiPV) : chaque rang est une ligne réelle du moteur, avec son premier coup.
    out.multi = Object.keys(lines).map(Number).sort((a, b) => a - b).slice(0, task.multipv).map((r) => {
      const v = sfParse(lines[r], null, task.fen);
      v.best = v.pv[0] || null;
      return v;
    });
    sfEngine.cache.set(task.key, out);
    // Le rang 1 d'une recherche MultiPV est identique à une recherche simple : on le réutilise.
    const k1 = sfKey(task.fen, task.depth, 1);
    if (task.multipv > 1 && !sfEngine.cache.has(k1)) sfEngine.cache.set(k1, { ...out, multi: out.multi.slice(0, 1) });
    task.resolve(out);
  } catch (err) {
    sfEngine.job = null;
    task.reject(err);
  } finally {
    sfEngine.busy = false;
    sfPump();
  }
}

function sfWhiteCp(ev) {
  if (ev.mateWhite !== null) return ev.mateWhite > 0 ? 10000 - ev.mateWhite * 100 : -10000 - ev.mateWhite * 100;
  return ev.cpWhite;
}

function sfEvalText(ev) {
  if (ev.mateWhite !== null) return `${ev.mateWhite >= 0 ? "+" : "-"}M${Math.abs(ev.mateWhite)}`;
  const v = ev.cpWhite / 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(2)}`;
}

function sanOf(fen, uci) {
  if (!uci) return null;
  try {
    return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
  } catch (_) {
    return null;
  }
}

// ---------- état de la vue Analyse ----------
const anl = {
  start: START_FEN,
  line: [],        // coups affichés : { san, uci, fen } (fen = position après le coup)
  ply: 0,          // nombre de coups actuellement affichés
  grades: [],      // grades[i] = verdict du coup i
  headers: {},
  sel: null,       // case sélectionnée
  flipped: false,
  engineOn: true,
  depth: 12,
  busy: false,
  cancel: false,       // annulation demandée pendant la correction complète
  coachOn: true,       // mode entraîneur
  gradeErr: null,      // { fen, msg } : échec de comparaison pour la position courante
  pendingGrades: new Set(),
};
let anlEvalToken = 0;

function anlFenAt(ply) { return ply <= 0 ? anl.start : anl.line[ply - 1].fen; }
function anlChessAt(ply) { return new Chess(anlFenAt(ply)); }

const ANL_LEVELS = [
  { max: 50, id: "ok", label: "Bon" },
  { max: 100, id: "imp", label: "Imprécision" },
  { max: 200, id: "err", label: "Erreur" },
  { max: Infinity, id: "gaffe", label: "Gaffe" },
];

// Perte en centipions (point de vue du joueur qui a joué le coup) → verdict.
async function anlGradeAt(i) {
  const before = anlFenAt(i);
  const entry = anl.line[i];
  const after = entry.fen;
  const played = entry.uci;
  const [b, a] = await Promise.all([sfEvaluate(before, anl.depth), sfEvaluate(after, anl.depth)]);
  const moverWhite = before.split(" ")[1] === "w";
  const bw = sfWhiteCp(b);
  const aw = sfWhiteCp(a);
  const loss = Math.max(0, moverWhite ? bw - aw : aw - bw);
  const playedBest = b.best === played;
  const bestSan = playedBest ? entry.san : sanOf(before, b.best);
  let level = ANL_LEVELS.find((l) => loss < l.max);
  if (playedBest) level = { id: "best", label: "Meilleur coup" };
  else if (anlInBook(after) && loss < 50) level = { id: "book", label: "Théorie" };
  return {
    after, loss, id: level.id, label: level.label, best: bestSan, playedBest, mover: moverWhite ? "w" : "b",
    bestUci: b.best, pvUci: b.pv || [], cpBefore: bw, cpAfter: aw, evBefore: b, evAfter: a,
  };
}

function anlStoreGrade(i, g) {
  if (anl.line[i] && anl.line[i].fen === g.after) anl.grades[i] = g;
}

async function anlGradeLive(i) {
  const entry = anl.line[i];
  if (!entry || anl.pendingGrades.has(entry.fen)) return;
  anl.pendingGrades.add(entry.fen);
  try {
    const g = await anlGradeAt(i);
    if (anl.line[i] && anl.line[i].fen === g.after) { anl.grades[i] = g; anlRefresh(); }
  } catch (err) {
    // Moteur indisponible : le coup reste non corrigé, sans évaluation de remplacement.
    anl.gradeErr = { fen: entry.fen, msg: err.message || String(err) };
    anlRenderCoach();
  } finally {
    anl.pendingGrades.delete(entry.fen);
  }
}

async function anlAnalyzeAll() {
  if (anl.busy) { anl.cancel = true; return; }
  if (anl.line.length === 0) { toast("Aucune partie à corriger.", "ko"); return; }
  anl.busy = true;
  anl.cancel = false;
  const btn = $("anl-analyze-all");
  const btnLabel = btn.textContent;
  btn.textContent = "Annuler la correction";
  const prog = $("anl-progress");
  prog.classList.remove("hidden");
  prog.textContent = "Démarrage du moteur…";
  let done = 0;
  try {
    const total = anl.line.length;
    for (let i = 0; i < total; i++) {
      if (anl.cancel) break;
      prog.textContent = `Correction des coups : ${i + 1} / ${total} (Stockfish, profondeur ${anl.depth})`;
      anlStoreGrade(i, await anlGradeAt(i));
      done = i + 1;
      anlRenderChart();
      if (i % 4 === 3) anlRenderPanel();
    }
    prog.textContent = anl.cancel
      ? `Correction annulée après ${done} coup(s) sur ${total}.`
      : `Correction terminée (${total} coups, profondeur ${anl.depth}).`;
  } catch (err) {
    prog.textContent = `Correction impossible : ${err.message}`;
  } finally {
    anl.busy = false;
    anl.cancel = false;
    btn.textContent = btnLabel;
    anlRefresh();
  }
}

// ---------- actions ----------
function anlPlay(from, to) {
  const c = anlChessAt(anl.ply);
  let mv;
  try { mv = c.move({ from, to, promotion: "q" }); } catch (_) { return; }
  // Jouer depuis une position antérieure remplace la suite de la partie affichée.
  anl.line = anl.line.slice(0, anl.ply);
  anl.grades = anl.grades.slice(0, anl.ply);
  anl.line.push({ san: mv.san, uci: from + to + (mv.promotion || ""), fen: c.fen() });
  anl.ply = anl.line.length;
  anl.sel = null;
  anl.gradeErr = null;
  anlRefresh();
  if (anl.engineOn) anlGradeLive(anl.ply - 1);
}

function anlGo(p) {
  anl.ply = Math.max(0, Math.min(anl.line.length, p));
  anl.sel = null;
  anl.gradeErr = null;
  anlRefresh();
}

function anlKing(c, color) {
  for (const row of c.board()) for (const cell of row) {
    if (cell && cell.type === "k" && cell.color === color) return cell.square;
  }
  return null;
}

function anlSquareClick(sq) {
  const c = anlChessAt(anl.ply);
  if (anl.sel && anl.sel !== sq) {
    const legal = c.moves({ square: anl.sel, verbose: true });
    if (legal.some((m) => m.to === sq)) { anlPlay(anl.sel, sq); return; }
  }
  const p = c.get(sq);
  anl.sel = p && p.color === c.turn() && anl.sel !== sq ? sq : null;
  anlRenderBoard();
}

// ---------- rendu ----------
function anlRenderBoard() {
  const board = $("anl-board");
  board.innerHTML = "";
  const c = anlChessAt(anl.ply);
  const rows = c.board();
  const last = anl.ply > 0 ? anl.line[anl.ply - 1].uci : null;
  const checkSq = c.isCheck() ? anlKing(c, c.turn()) : null;
  const legal = anl.sel ? c.moves({ square: anl.sel, verbose: true }) : [];

  for (let vr = 0; vr < 8; vr++) {
    for (let vc = 0; vc < 8; vc++) {
      const rr = anl.flipped ? 7 - vr : vr;
      const cc = anl.flipped ? 7 - vc : vc;
      const cell = rows[rr] ? rows[rr][cc] : null;
      const square = fileOf(cc) + rankOf(rr);
      const div = document.createElement("div");
      div.className = `square ${(rr + cc) % 2 === 0 ? "light" : "dark"}`;
      div.dataset.square = square;
      if (anl.sel === square) div.classList.add("selected");
      if (last && (last.slice(0, 2) === square || last.slice(2, 4) === square)) div.classList.add("last-move");
      if (checkSq === square) div.classList.add("check");
      if (appearance.coords && vc === 0) {
        const rl = document.createElement("span");
        rl.className = "coord-r";
        rl.textContent = rankOf(rr);
        div.appendChild(rl);
      }
      if (appearance.coords && vr === 7) {
        const fl = document.createElement("span");
        fl.className = "coord-f";
        fl.textContent = fileOf(cc);
        div.appendChild(fl);
      }
      const dest = legal.find((m) => m.to === square);
      if (appearance.legalDots && dest) {
        const ind = document.createElement("span");
        ind.className = dest.captured ? "legal-ring" : "dot";
        div.appendChild(ind);
      }
      if (cell) {
        const pw = document.createElement("span");
        pw.className = "piece-wrap";
        pw.innerHTML = PIECE_SVGS[cell.color + cell.type.toUpperCase()];
        div.appendChild(pw);
      }
      div.addEventListener("click", () => anlSquareClick(square));
      board.appendChild(div);
    }
  }
  anlDrawArrow();
}

// Flèche du meilleur coup Stockfish (from → to) : calque SVG au-dessus du plateau Analyse.
// Affichée seulement si l'évaluation correspond à la position courante ; sinon effacée.
function anlDrawArrow() {
  const board = $("anl-board");
  if (!board) return;
  board.querySelectorAll(".anl-arrow").forEach((n) => n.remove());
  const cur = anl.cur;
  if (!anl.engineOn || !anlArrowOn() || !cur || !cur.best || cur.fen !== anlFenAt(anl.ply)) return;
  const NS = "http://www.w3.org/2000/svg";
  // Centre d'une case dans le repère 0–8, en tenant compte de l'orientation.
  const pt = (sq) => {
    const rr = 8 - Number(sq[1]);                 // ligne (0 = 8e rang)
    const cc = sq.charCodeAt(0) - 97;             // colonne (0 = a)
    const vr = anl.flipped ? 7 - rr : rr;
    const vc = anl.flipped ? 7 - cc : cc;
    return [vc + 0.5, vr + 0.5];
  };
  const [x1, y1] = pt(cur.best.slice(0, 2));
  const [x2, y2] = pt(cur.best.slice(2, 4));
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const head = 0.42, half = 0.22;
  const ex = x2 - ux * 0.18, ey = y2 - uy * 0.18;  // fin du trait, avant la pointe
  const bx = x2 - ux * head, by = y2 - uy * head;  // base de la pointe
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "anl-arrow");
  svg.setAttribute("viewBox", "0 0 8 8");
  svg.setAttribute("aria-hidden", "true");
  const line = document.createElementNS(NS, "line");
  line.setAttribute("x1", x1); line.setAttribute("y1", y1);
  line.setAttribute("x2", ex); line.setAttribute("y2", ey);
  line.setAttribute("class", "anl-arrow-shaft");
  const poly = document.createElementNS(NS, "polygon");
  poly.setAttribute("points", [
    `${x2},${y2}`,
    `${bx - uy * half},${by + ux * half}`,
    `${bx + uy * half},${by - ux * half}`,
  ].join(" "));
  poly.setAttribute("class", "anl-arrow-head");
  svg.append(line, poly);
  board.appendChild(svg);
}

function anlRenderMoves() {
  const box = $("anl-moves");
  box.innerHTML = "";
  if (anl.line.length === 0) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "Aucun coup. Jouez sur l'échiquier ou importez une partie.";
    box.appendChild(p);
    return;
  }
  anl.line.forEach((m, i) => {
    if (anlSearchTerm && !m.san.toLowerCase().includes(anlSearchTerm)) return;
    if (i % 2 === 0) {
      const n = document.createElement("span");
      n.className = "anl-num";
      n.textContent = `${Math.floor(i / 2) + 1}.`;
      box.appendChild(n);
    }
    const b = document.createElement("button");
    b.type = "button";
    const g = anl.grades[i];
    b.className = `anl-move${g ? ` g-${g.id}` : ""}${i + 1 === anl.ply ? " current" : ""}`;
    b.textContent = m.san;
    b.title = g ? `${g.label}${g.loss ? ` · perte ${(g.loss / 100).toFixed(2)}` : ""}${g.best && !g.playedBest ? ` · meilleur : ${g.best}` : ""}` : "";
    b.addEventListener("click", () => anlGo(i + 1));
    box.appendChild(b);
  });
}

function anlRenderPanel() {
  const h = anl.headers || {};
  const players = h.White || h.Black
    ? `${h.White || "?"} — ${h.Black || "?"}${h.Result && h.Result !== "*" ? ` · ${h.Result}` : ""}`
    : "Position libre";
  $("anl-players").textContent = players;
  $("anl-counter").textContent = `${anl.ply} / ${anl.line.length}`;
  $("anl-engine-toggle").textContent = `Moteur : ${anl.engineOn ? "activé" : "désactivé"}`;
  const statusText = {
    idle: "Moteur Stockfish : se lance à la première analyse",
    loading: "Moteur Stockfish : chargement…",
    ready: "Moteur Stockfish 19 Lite : prêt",
    error: `Moteur indisponible : ${sfEngine.failed}`,
  }[sfEngine.status];
  $("anl-engine-status").textContent = anl.engineOn ? statusText : "Moteur désactivé — aucune évaluation affichée";

  const mistakes = anl.grades
    .map((g, i) => (g && (g.id === "err" || g.id === "gaffe") ? { i, g } : null))
    .filter(Boolean);
  anlRenderStats();

  const list = $("anl-mistakes");
  list.innerHTML = "";
  if (mistakes.length === 0) {
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = anl.grades.some(Boolean) ? "Aucune erreur ni gaffe détectée. ✓" : "—";
    list.appendChild(p);
  }
  mistakes.forEach(({ i, g }) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `anl-mistake g-${g.id}`;
    const moveNo = `${Math.floor(i / 2) + 1}${i % 2 === 0 ? "." : "…"}`;
    b.textContent = `${moveNo} ${anl.line[i].san} — ${g.label} (−${(g.loss / 100).toFixed(2)})${g.best ? ` · meilleur : ${g.best}` : ""}`;
    b.addEventListener("click", () => anlGo(i + 1));
    list.appendChild(b);
  });
}

const ANL_BAR_K = 0.00368208; // même échelle que lichess : probabilité de victoire selon le score

function anlWhitePct(ev) {
  if (ev.mateWhite !== null) return ev.mateWhite > 0 ? 100 : 0;
  return 50 + 50 * (2 / (1 + Math.exp(-ANL_BAR_K * ev.cpWhite)) - 1);
}

function anlRenderEval(ev, sub, bestSan) {
  const text = ev.mateWhite !== null
    ? `${ev.mateWhite >= 0 ? "+" : "-"}M${Math.abs(ev.mateWhite)}`
    : `${ev.cpWhite > 0 ? "+" : ""}${(ev.cpWhite / 100).toFixed(2)}`;
  $("anl-eval").textContent = text;
  $("anl-eval-sub").textContent = sub;
  $("anl-best").textContent = bestSan ? `Meilleur coup : ${bestSan}` : "Meilleur coup : —";
  $("anl-bar-fill").style.height = `${anlWhitePct(ev).toFixed(1)}%`;
  $("anl-bar-fill").style.setProperty("--pct", `${anlWhitePct(ev).toFixed(1)}%`);
  $("anl-bar-tag").textContent = text;
}

// Sans résultat réel du moteur, la barre reste neutre et aucune suggestion n'est inventée.
function anlSetNeutral(sub) {
  $("anl-eval").textContent = "—";
  $("anl-eval-sub").textContent = sub;
  $("anl-best").textContent = "Meilleur coup : —";
  $("anl-bar-fill").style.height = "50%";
  $("anl-bar-tag").textContent = "—";
  anl.cur = null;
  anlRenderSuggest([], null, sub);
}

function anlRenderSuggest(list, fen, emptyText) {
  const ol = $("anl-suggest");
  ol.innerHTML = "";
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "anl-sugg-empty";
    li.textContent = emptyText;
    ol.appendChild(li);
    return;
  }
  const more = $("anl-sugg-more");
  if (more) { more.hidden = list.length <= 2; if (list.length <= 2) { more.setAttribute("aria-expanded", "false"); more.textContent = "Plus de variantes"; ol.classList.remove("is-expanded"); } }
  list.slice(0, 3).forEach((c, i) => {
    const li = document.createElement("li");
    const san = (c.best && sanOf(fen, c.best)) || "—";
    const score = sfEvalText({ cpWhite: c.cpWhite, mateWhite: c.mateWhite });
    const head = document.createElement("div");
    head.className = "anl-sugg-head";
    const rank = document.createElement("span");
    rank.className = "anl-sugg-rank";
    rank.textContent = `${i + 1}.`;
    const mv = document.createElement("b");
    mv.textContent = san;
    const sc = document.createElement("span");
    sc.className = "anl-sugg-score";
    sc.textContent = score;
    head.append(rank, mv, sc);
    const line = document.createElement("small");
    line.className = "anl-sugg-line";
    line.textContent = anlPvSan(fen, c.pv || [], 6);
    li.append(head, line);
    ol.appendChild(li);
  });
}

function anlUpdateEval() {
  const token = ++anlEvalToken;
  const fen = anlFenAt(anl.ply);
  if (!anl.engineOn) {
    anlSetNeutral("Moteur désactivé : aucune évaluation affichée.");
    anlRenderChart(); anlRenderDetail();
    return;
  }
  anlSetNeutral("Calcul Stockfish en cours…");
  sfEvaluate(fen, anl.depth, 3)
    .then((ev) => {
      if (token !== anlEvalToken) return;
      const bestSan = sanOf(fen, ev.best);
      anl.cur = { fen, pv: ev.pv || [], best: ev.best };
      anlRenderEval(ev, `Stockfish 19 · profondeur ${anl.depth}`, bestSan);
      anlDrawArrow();
      anlRenderSuggest(ev.multi || [], fen, "Le moteur n'a renvoyé aucune variante.");
      anlRenderChart();
      anlRenderPanel();
      anlRenderDetail();
    })
    .catch((err) => {
      if (token !== anlEvalToken) return;
      anlSetNeutral(`Moteur indisponible (${err.message}). Aucune évaluation affichée.`);
      anlRenderChart(); anlRenderPanel(); anlRenderDetail();
    });
}


// Vue Analyse / Bilan : le Bilan est un écran simplifié (résultat, coups, courbe).
let anlTab = "analyse";
function anlSetTab(t) {
  anlTab = t;
  $("screen-analysis").classList.toggle("anl-tab-bilan", t === "bilan");
  for (const [id, key] of [["anl-tab-analyse", "analyse"], ["anl-tab-bilan", "bilan"]]) {
    const on = key === t;
    $(id).classList.toggle("is-on", on);
    $(id).setAttribute("aria-selected", String(on));
  }
  if (t === "bilan") anlRenderBilan();
}
// Nombre de positions (départ compris) dont l'évaluation Stockfish est en cache.
// Source unique du compteur : Bilan et graphique l'utilisent.
function anlEvalCount() {
  let c = 0;
  for (let i = 0; i <= anl.line.length; i++) {
    if (sfEngine.cache.get(sfKey(anlFenAt(i), anl.depth, 1))) c++;
  }
  return c;
}
// Barre basse calée sur l'échiquier mesuré (bord gauche et largeur), en desktop.
// Sur mobile, la barre reste pleine largeur et collante (règles CSS).
function anlAlignBottomBar() {
  const nav = document.querySelector(".anl-bottombar");
  const board = $("anl-board");
  if (!nav || !board) return;
  if (window.matchMedia("(max-width: 600px)").matches || board.getBoundingClientRect().width === 0) {
    nav.style.marginLeft = "";
    nav.style.width = "";
    return;
  }
  // Décalage mesuré depuis la position réelle de la barre (marge remise à zéro d'abord).
  nav.style.marginLeft = "0px";
  const br = board.getBoundingClientRect();
  const navLeft = nav.getBoundingClientRect().left;
  nav.style.marginLeft = `${Math.round(br.left - navLeft)}px`;
  nav.style.width = `${Math.round(br.width)}px`;
}
window.addEventListener("resize", () => anlAlignBottomBar());

function anlRenderBilan() {
  const h = anl.headers || {};
  const res = h.Result && h.Result !== "*" ? h.Result : "—";
  $("anl-bilan-players").textContent = h.White || h.Black ? `${h.White || "?"} — ${h.Black || "?"}` : "Position libre";
  $("anl-bilan-result").textContent = res;
  $("anl-bilan-moves").textContent = String(Math.ceil(anl.line.length / 2));
  $("anl-bilan-graded").textContent = `${anlEvalCount()} / ${anl.line.length + 1}`;
  $("anl-bilan-empty").hidden = anl.line.length > 0;
  $("anl-bilan-run").disabled = anl.line.length === 0;
}

function anlRefresh() {
  // Son discret à chaque changement de coup (pas à chaque recalcul d'évaluation).
  if (anlLastTickPly !== -1 && anl.ply !== anlLastTickPly) anlTick();
  anlLastTickPly = anl.ply;
  anlRenderBoard();
  anlRenderMoves();
  anlRenderPanel();
  anlRenderOpening();
  anlRenderDetail();
  anlRenderChart();
  anlRenderCoach();
  anlUpdateEval();
  if (typeof anlRenderExtras === "function") anlRenderExtras();
  if (anlTab === "bilan") anlRenderBilan();
  anlAlignBottomBar();
}

// ---------- graphe d'évaluation : uniquement des scores Stockfish calculés ----------
function anlRenderChart() {
  const svg = $("anl-chart-svg");
  if (!svg) return;
  const n = anl.line.length;
  const W = 300, H = 80, PAD = 6;
  const x = (i) => (n ? (i / n) * W : 0);
  const y = (cp) => H / 2 - (Math.max(-1000, Math.min(1000, cp)) / 1000) * (H / 2 - PAD);
  let d = "";
  let pen = false;
  let count = 0;
  for (let i = 0; i <= n; i++) {
    const ev = sfEngine.cache.get(sfKey(anlFenAt(i), anl.depth, 1));
    if (!ev) { pen = false; continue; }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(sfWhiteCp(ev)).toFixed(1)} `;
    pen = true;
    count++;
  }
  $("anl-chart-path").setAttribute("d", d.trim());
  const cur = $("anl-chart-cur");
  cur.setAttribute("x1", x(anl.ply).toFixed(1));
  cur.setAttribute("x2", x(anl.ply).toFixed(1));
  $("anl-chart-empty").hidden = count > 0;
  $("anl-chart-count").textContent = "";
  if (anlTab === "bilan") anlRenderBilan();
}

// ---------- mode entraîneur ----------
const ANL_COACH_NOTE = {
  best: "Ce coup est celui que Stockfish classe en premier à cette profondeur.",
  book: "Coup de théorie : la position figure dans le référentiel d'ouvertures et la perte reste faible.",
  ok: "Coup solide : la perte d'évaluation est faible.",
  imp: "Imprécision : Stockfish trouve une option qui conserve davantage d'avantage.",
  err: "Erreur : l'évaluation baisse nettement. Compare avec le meilleur coup proposé.",
  gaffe: "Gaffe : la position se détériore fortement. Vérifie les pièces non défendues et les menaces directes.",
};

function anlCoachComment(g, entry) {
  const parts = [ANL_COACH_NOTE[g.id] || ""];
  parts.push(`Évaluation avant le coup : ${sfEvalText(g.evBefore)} ; après : ${sfEvalText(g.evAfter)} (points de vue des Blancs).`);
  if (g.playedBest) parts.push(`${entry.san} est le meilleur coup selon Stockfish.`);
  else if (g.best) parts.push(`Meilleur coup selon Stockfish : ${g.best}. Perte estimée : ${(g.loss / 100).toFixed(2)} pion.`);
  return parts.join(" ");
}

function anlRenderCoach() {
  const card = $("anl-coach-card");
  if (!card) return;
  card.hidden = !anl.coachOn;
  $("anl-coach-toggle").textContent = `Mode entraîneur : ${anl.coachOn ? "activé" : "désactivé"}`;
  $("anl-coach-next").disabled = anl.ply >= anl.line.length;
  if (!anl.coachOn) return;
  const label = $("anl-coach-label");
  const text = $("anl-coach-text");
  if (anl.ply === 0) {
    label.textContent = "Mode entraîneur";
    text.textContent = "Avance d'un coup pour obtenir le commentaire sur ce coup.";
    return;
  }
  const entry = anl.line[anl.ply - 1];
  const g = anl.grades[anl.ply - 1];
  const moveNo = `${Math.floor((anl.ply - 1) / 2) + 1}${(anl.ply - 1) % 2 === 0 ? "." : "…"}`;
  if (g) {
    label.textContent = `${g.label} · ${moveNo} ${entry.san}`;
    text.textContent = anlCoachComment(g, entry);
    return;
  }
  label.textContent = `${moveNo} ${entry.san}`;
  if (!anl.engineOn) {
    text.textContent = "Moteur désactivé : le commentaire a besoin des évaluations Stockfish.";
  } else if (anl.gradeErr && anl.gradeErr.fen === entry.fen) {
    text.textContent = `Comparaison impossible : ${anl.gradeErr.msg}. Aucun commentaire n'est inventé.`;
  } else {
    text.textContent = "Comparaison avant/après avec Stockfish en cours…";
    anlGradeLive(anl.ply - 1);
  }
}

// ============================================================
// ANALYSE v2 — ouvertures (référentiel Lichess CC0), explications, statistiques
// ============================================================
const OPEN_MAP = new Map();
function openingBook() {
  if (OPEN_MAP.size === 0 && Array.isArray(window.ALPHA_OPENINGS)) {
    for (const [key, eco, name] of window.ALPHA_OPENINGS) OPEN_MAP.set(key, { eco, name });
  }
  return OPEN_MAP;
}
function fenKey(fen) { return fen.split(" ").slice(0, 4).join(" "); }
function anlInBook(fen) { return openingBook().has(fenKey(fen)); }

// Ouverture la plus avancée atteinte jusqu'à ce coup.
function anlOpeningAt(ply) {
  const book = openingBook();
  if (!book.size) return null;
  for (let k = ply; k >= 0; k--) {
    const hit = book.get(fenKey(anlFenAt(k)));
    if (hit) return hit;
  }
  return null;
}

function anlRenderOpening() {
  const el = $("anl-opening");
  if (!el) return;
  if (!openingBook().size) { el.textContent = ""; return; }
  const hit = anlOpeningAt(anl.ply);
  el.textContent = hit ? `Ouverture : ${hit.name} (${hit.eco})` : (anl.ply > 0 ? "Hors théorie" : "");
}

const ANL_PIECE_FR = { p: "pion", n: "cavalier", b: "fou", r: "tour", q: "dame", k: "roi" };
const ANL_CENTRE = ["c4", "c5", "d4", "d5", "e4", "e5", "f4", "f5"];

// Explication rule-based d'un coup (heuristique, pas une analyse moteur).
function anlExplainMove(fenBefore, uci) {
  const c = new Chess(fenBefore);
  let mv;
  try { mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch (_) { return []; }
  const parts = [];
  const moveNo = Number(fenBefore.split(" ")[5] || 1);
  const castle = mv.flags.includes("k") || mv.flags.includes("q");
  if (castle) parts.push("Roque : le roi se met à l'abri et la tour se centralise.");
  if (mv.captured) parts.push(`Capture ${ANL_PIECE_FR[mv.captured]} en ${mv.to}.`);
  if (mv.promotion) parts.push(`Promotion : le pion devient ${ANL_PIECE_FR[mv.promotion]}.`);
  if (mv.san.includes("#")) parts.push("Mat !");
  else if (mv.san.includes("+")) parts.push("Met le roi adverse en échec.");
  if (!mv.captured && !mv.promotion && !castle) {
    const homeRank = mv.color === "w" ? "1" : "8";
    if ((mv.piece === "n" || mv.piece === "b") && mv.from[1] === homeRank) {
      parts.push(`Développe le ${ANL_PIECE_FR[mv.piece]}.`);
    } else if (mv.piece === "k" && moveNo <= 10) {
      parts.push("Déplace le roi tôt : cela retarde souvent le roque.");
    } else if (mv.piece === "q" && moveNo <= 4) {
      parts.push("Sort la dame tôt : elle peut être harcelée par l'adversaire.");
    } else if (ANL_CENTRE.includes(mv.to)) {
      parts.push(`Occupe la case centrale ${mv.to}.`);
    }
  }
  if (!parts.length) parts.push(`Améliore la position du ${ANL_PIECE_FR[mv.piece]} (${mv.from} → ${mv.to}).`);
  return parts;
}

// Ligne en notation SAN avec numéros de coups.
function anlPvSan(fen, uciList, max = 8) {
  const c = new Chess(fen);
  const sans = [];
  for (const u of uciList.slice(0, max)) {
    let mv;
    try { mv = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch (_) { break; }
    sans.push(mv.san);
  }
  const start = Number(fen.split(" ")[5] || 1);
  const whiteFirst = fen.split(" ")[1] === "w";
  return sans.map((san, i) => {
    const isWhite = whiteFirst ? i % 2 === 0 : i % 2 === 1;
    const num = start + Math.floor((i + (whiteFirst ? 0 : 1)) / 2);
    if (isWhite) return `${num}. ${san}`;
    return i === 0 ? `${num}… ${san}` : san;
  }).join(" ");
}

const ANL_CATS = [
  { id: "best", label: "Meilleur coup", color: "#34d399" },
  { id: "book", label: "Théorie", color: "#60a5fa" },
  { id: "ok", label: "Bon", color: "#94a3b8" },
  { id: "imp", label: "Imprécision", color: "#fbbf24" },
  { id: "err", label: "Erreur", color: "#fb923c" },
  { id: "gaffe", label: "Gaffe", color: "#f87171" },
];

function anlRenderStats() {
  const table = $("anl-table");
  if (!table) return;
  const stats = { w: { n: 0, loss: 0, cnt: {} }, b: { n: 0, loss: 0, cnt: {} } };
  anl.grades.forEach((g) => {
    if (!g) return;
    const s = stats[g.mover];
    s.n++;
    s.loss += g.loss;
    s.cnt[g.id] = (s.cnt[g.id] || 0) + 1;
  });
  if (!anl.grades.some(Boolean)) {
    table.innerHTML = '<p class="muted">Lancez « Corriger toute la partie » pour classer chaque coup.</p>';
    return;
  }
  const row = (label, color, w, b) => `<tr><td><span class="anl-dot" style="background:${color}"></span>${label}</td><td>${w}</td><td>${b}</td></tr>`;
  const rows = ANL_CATS.map((c) => row(c.label, c.color, stats.w.cnt[c.id] || 0, stats.b.cnt[c.id] || 0)).join("");
  const acpl = (s) => (s.n ? `${Math.round(s.loss / s.n)} cp` : "—");
  table.innerHTML = `<table class="anl-stats"><thead><tr><th></th><th>Blancs</th><th>Noirs</th></tr></thead><tbody>${rows}`
    + `<tr class="anl-acpl"><td>Perte moyenne</td><td>${acpl(stats.w)}</td><td>${acpl(stats.b)}</td></tr></tbody></table>`;
}

// Détail du coup courant : verdict, explication, meilleur coup et suite recommandée.
function anlRenderDetail() {
  const box = $("anl-detail");
  if (!box) return;
  box.innerHTML = "";
  const add = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    box.appendChild(el);
    return el;
  };
  if (anl.ply === 0) {
    add("p", "Position de départ. Jouez un coup, ou cliquez sur un coup de la liste pour voir son explication.", "muted");
  } else {
    const entry = anl.line[anl.ply - 1];
    const before = anlFenAt(anl.ply - 1);
    const g = anl.grades[anl.ply - 1];
    const moveNo = `${Math.floor((anl.ply - 1) / 2) + 1}${(anl.ply - 1) % 2 === 0 ? "." : "…"}`;
    add("h4", `${moveNo} ${entry.san}${g ? ` — ${g.label}` : ""}`);
    if (g) {
      const lossTxt = g.loss > 0 ? ` · perte ${(g.loss / 100).toFixed(2)} pion` : "";
      add("p", `Évaluation : ${(g.cpBefore / 100).toFixed(2)} → ${(g.cpAfter / 100).toFixed(2)}${lossTxt}`, "muted");
    } else {
      add("p", "Lancez la correction pour obtenir le verdict Stockfish.", "muted");
    }
    const ul = document.createElement("ul");
    ul.className = "anl-expl";
    anlExplainMove(before, entry.uci).forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
    box.appendChild(ul);
    const opening = anlOpeningAt(anl.ply);
    if (opening) add("p", `Ouverture : ${opening.name} (${opening.eco})`, "muted");
    if (g && g.playedBest) add("p", "Vous avez joué le meilleur coup selon Stockfish. ✓");
    if (g && !g.playedBest && g.best) {
      add("p", `Meilleur coup : ${g.best}`, "anl-best-line");
      const bestUci = g.bestUci;
      if (bestUci) {
        const ul2 = document.createElement("ul");
        ul2.className = "anl-expl";
        anlExplainMove(before, bestUci).forEach((t) => { const li = document.createElement("li"); li.textContent = t; ul2.appendChild(li); });
        box.appendChild(ul2);
      }
      if (g.pvUci && g.pvUci.length) add("p", `Suite : ${anlPvSan(before, g.pvUci)}`, "muted");
    }
  }
  if (anl.cur && anl.cur.pv && anl.cur.pv.length && anl.cur.fen === anlFenAt(anl.ply)) {
    add("p", `Suite recommandée ici : ${anlPvSan(anl.cur.fen, anl.cur.pv)}`, "anl-best-line");
  }
}


// ---------- import (PGN / FEN) ----------
function anlShowImportMsg(msg, ok) {
  const el = $("anl-import-msg");
  el.textContent = msg;
  el.className = ok ? "form-info" : "form-error";
}

function anlLoadPgn(text) {
  const c = new Chess();
  c.loadPgn(text.trim()); // lève une erreur si le PGN est invalide
  const hist = c.history({ verbose: true });
  const headers = c.header();
  for (let i = 0; i < hist.length; i++) c.undo();
  const start = c.fen();
  const replay = new Chess(start);
  const line = [];
  for (const m of hist) {
    const mv = replay.move({ from: m.from, to: m.to, promotion: m.promotion });
    line.push({ san: mv.san, uci: m.from + m.to + (m.promotion || ""), fen: replay.fen() });
  }
  return { start, line, headers };
}

function anlApply(data) {
  anl.start = data.start;
  anl.line = data.line;
  anl.headers = data.headers || {};
  anl.grades = [];
  anl.ply = 0;
  anl.sel = null;
  anl.flipped = false;
  anlRefresh();
}

// ---------- démarrage de la vue ----------
// Avatar de l'entraîneur : choix local (localStorage), repli sur le portrait original.
const ANL_COACH_KEY = "alpha-chess-coach-avatar";
const ANL_COACH_SRC = {
  original: "chess_coach_transparent.svg",
  andry: "avatars/coachs-drive/Andry.svg",
  miora: "avatars/coachs-drive/Miora.svg",
  rakoto: "avatars/coachs-drive/Rakoto.svg",
  hanta: "avatars/coachs-drive/Hanta.svg",
  tovo: "avatars/coachs-drive/Tovo.svg",
};
const ANL_COACH_NAME = { original: "", andry: "Andry", miora: "Miora", rakoto: "Rakoto", hanta: "Hanta", tovo: "Tovo" };

function anlReadCoach() {
  try {
    const v = localStorage.getItem(ANL_COACH_KEY);
    return Object.prototype.hasOwnProperty.call(ANL_COACH_SRC, v) ? v : "original";
  } catch (_) { return "original"; }
}

function anlSetCoach(id) {
  const img = $("anl-coach-img");
  if (!img) return;
  img.src = ANL_COACH_SRC[id];
  const name = ANL_COACH_NAME[id];
  img.alt = name ? `Portrait de l’entraîneur ${name}` : "Portrait de l’entraîneur";
  document.querySelectorAll(".anl-coach-opt").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.coach === id));
  });
}

function anlInitCoachAvatar() {
  const btn = $("anl-coach-avatar-btn"), picker = $("anl-coach-picker"), img = $("anl-coach-img");
  if (!btn || !picker || !img) return;
  const close = (focusBtn) => {
    picker.hidden = true;
    btn.setAttribute("aria-expanded", "false");
    if (focusBtn) btn.focus();
  };
  const open = () => {
    picker.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    picker.querySelector('[aria-pressed="true"]')?.focus();
  };
  anlSetCoach(anlReadCoach());
  // Si un SVG ne charge pas, revenir au portrait original (jamais d'image cassée).
  img.addEventListener("error", () => {
    if (img.getAttribute("src") !== ANL_COACH_SRC.original) img.src = ANL_COACH_SRC.original;
  });
  btn.addEventListener("click", () => (picker.hidden ? open() : close(false)));
  picker.querySelectorAll(".anl-coach-opt").forEach((opt) => {
    opt.addEventListener("click", () => {
      const id = opt.dataset.coach;
      anlSetCoach(id);
      try { localStorage.setItem(ANL_COACH_KEY, id); } catch (_) {}
      close(true);
    });
  });
  document.addEventListener("click", (e) => {
    if (!picker.hidden && !e.target.closest(".anl-coach-avatar-wrap")) close(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !picker.hidden) close(true);
  });
}

// ---------- Analyse v2 : favoris, son, recherche, lecture auto, partage, repères ----------
// Toutes ces fonctions lisent uniquement les évaluations Stockfish déjà calculées (anl.grades).
// Aucun score de remplacement, aucun moteur simulé. Pas de cadence ni d'horloge inventées :
// le PGN importé ne fournit pas les temps, donc aucune horloge n'est affichée.
const ANL_SOUND_KEY = "alpha-chess-review-sound";
const ANL_FAV_PREFIX = "alpha-chess-analysis-fav:";
let anlPlayTimer = null;
let anlAudio = null;
let anlSearchTerm = "";
let anlLastTickPly = -1;

// Traduit le motif de rejet de chess.js (message en anglais) en français explicite.
function anlFenReasonFr(msg) {
  if (/missing black king/i.test(msg)) return "il manque le roi noir";
  if (/missing white king/i.test(msg)) return "il manque le roi blanc";
  if (/edge rows/i.test(msg)) return "un pion ne peut pas se trouver sur la 1re ou la 8e rangée";
  if (/castling/i.test(msg)) return "les droits de roque sont invalides";
  if (/en-passant|en passant/i.test(msg)) return "la case de prise en passant est invalide";
  if (/too many kings/i.test(msg)) return "il y a trop de rois";
  return `syntaxe FEN invalide${msg ? ` (${msg.replace(/^Invalid FEN:\s*/i, "")})` : ""}`;
}

// Validation FEN stricte, dès l'import. Renvoie la FEN normalisée ou lève une erreur explicite.
function anlValidateFen(raw) {
  const fen = String(raw || "").trim();
  if (!fen) throw new Error("le champ est vide");
  if (fen.split(/\s+/).length < 4) throw new Error("il manque des champs (trait, roques, prise en passant)");
  let c;
  try { c = new Chess(fen); } catch (err) { throw new Error(anlFenReasonFr(String(err && err.message || ""))); }
  const rows = c.board();
  const cells = rows.flat().filter(Boolean);
  const kings = (col) => cells.filter((p) => p.type === "k" && p.color === col).length;
  if (kings("w") !== 1 || kings("b") !== 1) throw new Error("il faut exactement un roi blanc et un roi noir");
  if (rows[0].some((p) => p && p.type === "p") || rows[7].some((p) => p && p.type === "p")) {
    throw new Error("un pion ne peut pas se trouver sur la 1re ou la 8e rangée");
  }
  if (cells.filter((p) => p.type === "p" && p.color === "w").length > 8 ||
      cells.filter((p) => p.type === "p" && p.color === "b").length > 8) {
    throw new Error("plus de 8 pions pour un camp");
  }
  let illegal = true;
  try { illegal = sfIllegal(fen); } catch (_) { illegal = true; }
  if (illegal) throw new Error("le camp qui n’a pas le trait serait en échec");
  return c.fen();
}

function anlHash(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function anlGameKey() {
  const h = anl.headers || {};
  const id = [h.White || "", h.Black || "", h.Date || "", anl.start, anl.line.map((m) => m.uci).join(" ")].join("|");
  return ANL_FAV_PREFIX + anlHash(id);
}
function anlIsFavorite() {
  try { return localStorage.getItem(anlGameKey()) === "1"; } catch (_) { return false; }
}
function anlToggleFavorite() {
  if (!anl.line.length) { anlInfo("Favoris", ["Importez ou jouez une partie avant de l’ajouter aux favoris."]); return; }
  try {
    if (anlIsFavorite()) localStorage.removeItem(anlGameKey());
    else localStorage.setItem(anlGameKey(), "1");
  } catch (_) { /* stockage indisponible : le bouton reste sans effet persistant */ }
  anlRenderExtras();
}

function anlSoundOn() {
  try { return localStorage.getItem(ANL_SOUND_KEY) !== "0"; } catch (_) { return true; }
}
function anlToggleSound() {
  try { localStorage.setItem(ANL_SOUND_KEY, anlSoundOn() ? "0" : "1"); } catch (_) { /* ignoré */ }
  anlRenderExtras();
}
// Petit « clic » lors d'un changement de coup. Silencieux si l'audio n'est pas disponible.
function anlTick() {
  if (!anlSoundOn()) return;
  try {
    anlAudio ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = anlAudio.createOscillator();
    const gain = anlAudio.createGain();
    osc.frequency.value = 520;
    gain.gain.value = 0.025;
    osc.connect(gain);
    gain.connect(anlAudio.destination);
    osc.start();
    osc.stop(anlAudio.currentTime + 0.035);
  } catch (_) { /* audio indisponible */ }
}

function anlStopPlay() {
  if (anlPlayTimer) clearTimeout(anlPlayTimer);
  anlPlayTimer = null;
  anlRenderExtras();
}
function anlPlayStep() {
  if (anl.ply >= anl.line.length) { anlStopPlay(); return; }
  anlGo(anl.ply + 1);
  if (anl.ply >= anl.line.length) { anlStopPlay(); return; }
  anlPlayTimer = setTimeout(anlPlayStep, 900);
}
function anlTogglePlay() {
  if (anlPlayTimer) { anlStopPlay(); return; }
  if (!anl.line.length) { anlInfo("Lecture", ["Importez une partie pour la lire coup par coup."]); return; }
  if (anl.ply >= anl.line.length) anlGo(0);
  anlPlayTimer = setTimeout(anlPlayStep, 900);
  anlRenderExtras();
}

function anlToggleSearch() {
  const box = $("anl-search-box");
  const open = box.hidden;
  box.hidden = !open;
  $("anl-search-toggle").setAttribute("aria-expanded", String(open));
  if (open) { box.focus(); return; }
  box.value = "";
  anlSearchTerm = "";
  anlRenderMoves();
}

// Préférences d'Assistance (locales). Défaut : flèche et variantes affichées.
const ANL_ARROW_KEY = "alpha-chess-anl-arrow";
const ANL_VARIANTS_KEY = "alpha-chess-anl-variants";
function anlPrefOn(key) {
  try { return localStorage.getItem(key) !== "0"; } catch (_) { return true; }
}
function anlSetPref(key, on) {
  try { localStorage.setItem(key, on ? "1" : "0"); } catch (_) { /* ignoré */ }
}
function anlArrowOn() { return anlPrefOn(ANL_ARROW_KEY); }

function anlRenderExtras() {
  const screen = $("screen-analysis");
  screen.classList.toggle("anl-no-eval", !appearance.evalBar);
  screen.classList.toggle("anl-no-variants", !anlPrefOn(ANL_VARIANTS_KEY));
  const central = $("anl-central");
  central.setAttribute("aria-pressed", String(anl.engineOn));
  central.setAttribute("aria-label", anl.engineOn ? "Moteur activé : toucher pour le couper" : "Moteur coupé : toucher pour l’activer");
  central.classList.toggle("is-off", !anl.engineOn);
  const sync = (id, val) => { const el = $(id); if (el) el.checked = val; };
  sync("anl-opt-sound", anlSoundOn());
  sync("anl-opt-eval", appearance.evalBar);
  sync("anl-opt-arrows", anlArrowOn());
  sync("anl-opt-variants", anlPrefOn(ANL_VARIANTS_KEY));
  const fav = $("anl-favorite");
  const on = anl.line.length > 0 && anlIsFavorite();
  fav.textContent = on ? "♥" : "♡";
  fav.classList.toggle("is-on", on);
  fav.setAttribute("aria-pressed", String(on));
  fav.setAttribute("aria-label", on ? "Retirer des favoris" : "Ajouter aux favoris");
  fav.title = fav.getAttribute("aria-label");
  const snd = $("anl-sound");
  const sOn = anlSoundOn();
  // Icône SVG inline conservée : seul l'état visuel change (pas de texte ni d'émoji).
  snd.classList.toggle("is-on", sOn);
  snd.classList.toggle("is-off", !sOn);
  snd.setAttribute("aria-pressed", String(sOn));
  snd.setAttribute("aria-label", sOn ? "Son activé" : "Son coupé");
  snd.title = sOn ? "Son activé : toucher pour couper" : "Son coupé : toucher pour activer";
  const play = $("anl-play");
  play.textContent = anlPlayTimer ? "❚❚ Pause" : "▶ Lire";
  play.setAttribute("aria-label", anlPlayTimer ? "Mettre la lecture en pause" : "Lire les coups");
}

// Panneau d'information sous les boutons de repères. Fermable par bouton ou Échap.
function anlInfo(title, lines) {
  const panel = $("anl-review-info");
  panel.hidden = false;
  panel.replaceChildren();
  const strong = document.createElement("strong");
  strong.textContent = title;
  panel.append(strong);
  const ul = document.createElement("ul");
  for (const line of lines) {
    const li = document.createElement("li");
    li.textContent = line;
    ul.append(li);
  }
  panel.append(ul);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "btn tiny review-info-close";
  close.textContent = "Fermer";
  close.addEventListener("click", () => { panel.hidden = true; });
  panel.append(close);
}

function anlMoveLabel(i) { return `${Math.floor(i / 2) + 1}${i % 2 === 0 ? "." : "…"} ${anl.line[i].san}`; }

// Repères : uniquement à partir des verdicts Stockfish déjà calculés.
function anlGradedCount() { return anl.grades.filter(Boolean).length; }
function anlNeedGrades() {
  if (!anl.line.length) {
    anlInfo("Repères", ["Importez ou jouez une partie pour obtenir des repères."]);
    return false;
  }
  const have = anlGradedCount();
  if (have < anl.line.length) {
    anlInfo("Repères", [`${have} / ${anl.line.length} coups évalués par Stockfish.`, "Lancez « Corriger toute la partie » pour calculer les repères sur tous les coups."]);
    return false;
  }
  return true;
}

function anlOpenings() {
  const hit = anlOpeningAt(anl.ply);
  const h = anl.headers || {};
  const lines = [];
  if (hit) lines.push(`Ouverture reconnue : ${hit.name} (${hit.eco}).`);
  if (h.Opening) lines.push(`Ouverture indiquée dans le PGN : ${h.Opening}.`);
  if (!lines.length) lines.push("Aucune ouverture reconnue pour cette position.");
  anlInfo("Ouvertures", lines);
}

function anlTactics() {
  if (!anlNeedGrades()) return;
  const rows = anl.grades
    .map((g, i) => (g ? { g, i } : null))
    .filter((x) => x && x.g.loss >= 100 && !x.g.playedBest)
    .sort((a, b) => b.g.loss - a.g.loss)
    .slice(0, 6);
  anlInfo("Repères : coups à revoir", rows.length
    ? rows.map(({ g, i }) => `${anlMoveLabel(i)} : perte ${(g.loss / 100).toFixed(2)} pion${g.best ? `, meilleur coup selon Stockfish : ${g.best}` : ""}.`)
    : ["Aucun coup n’a fait perdre plus d’un pion selon Stockfish."]);
}

function anlHighlights() {
  if (!anlNeedGrades()) return;
  let worst = null;
  anl.grades.forEach((g, i) => { if (g && (!worst || g.loss > worst.g.loss)) worst = { g, i }; });
  if (!worst || worst.g.loss <= 0) { anlInfo("Moments forts", ["Aucun moment de forte perte dans cette partie."]); return; }
  anlGo(worst.i + 1);
  anlInfo("Moments forts", [
    `Plus forte perte : ${anlMoveLabel(worst.i)}, −${(worst.g.loss / 100).toFixed(2)} pion (${worst.g.label}).`,
    worst.g.best && !worst.g.playedBest ? `Meilleur coup selon Stockfish : ${worst.g.best}.` : "Le coup joué était le meilleur selon Stockfish.",
  ]);
}

function anlPgnText() {
  const h = anl.headers || {};
  const tags = Object.entries(h)
    .filter(([, v]) => v)
    .map(([k, v]) => `[${k} "${String(v).replace(/"/g, '\\"')}"]`);
  const san = anl.line.map((m, i) => `${i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : ""}${m.san}`).join(" ");
  const body = [san, h.Result || "*"].filter(Boolean).join(" ");
  return `${tags.length ? `${tags.join("\n")}\n\n` : ""}${body}`;
}
async function anlShare() {
  if (!anl.line.length) { anlInfo("Partager", ["Importez ou jouez une partie avant de la partager."]); return; }
  const text = anlPgnText();
  if (navigator.share) {
    try { await navigator.share({ title: "Partie α Chess", text }); return; } catch (err) {
      if (err && err.name === "AbortError") return;
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    anlInfo("Partager", ["PGN copié dans le presse-papiers."]);
  } catch (_) {
    anlInfo("Partager", ["Copie impossible sur cet appareil. Sélectionnez le PGN ci-dessous :", text]);
  }
}

function anlInitExtras() {
  $("anl-favorite").addEventListener("click", anlToggleFavorite);
  $("anl-sound").addEventListener("click", anlToggleSound);
  $("anl-search-toggle").addEventListener("click", anlToggleSearch);
  $("anl-search-box").addEventListener("input", (e) => {
    anlSearchTerm = e.target.value.trim().toLowerCase();
    anlRenderMoves();
  });
  $("anl-play").addEventListener("click", anlTogglePlay);
  $("anl-openings").addEventListener("click", anlOpenings);
  $("anl-tactics").addEventListener("click", anlTactics);
  $("anl-highlights").addEventListener("click", anlHighlights);
  $("anl-share").addEventListener("click", anlShare);
  document.addEventListener("keydown", (e) => {
    const info = $("anl-review-info");
    if (e.key === "Escape" && !info.hidden) info.hidden = true;
  });
}

function anlInitAssist() {
  const drawer = $("anl-options");
  const setOpen = (open) => {
    drawer.hidden = !open;
    $("anl-options-toggle").setAttribute("aria-expanded", String(open));
  };
  $("anl-options-toggle").addEventListener("click", () => setOpen(drawer.hidden));
  $("anl-options-close").addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !drawer.hidden) setOpen(false); });
  $("anl-coups-toggle").addEventListener("click", () => $("anl-moves").scrollIntoView({ block: "start", behavior: "smooth" }));
  $("anl-central").addEventListener("click", () => { anl.engineOn = !anl.engineOn; anlRefresh(); });
  $("anl-opt-sound").addEventListener("change", (e) => { anlSetPref(ANL_SOUND_KEY, e.target.checked); anlRenderExtras(); });
  $("anl-opt-eval").addEventListener("change", (e) => {
    appearance.evalBar = e.target.checked; saveAppearance(); applyAppearance(); anlRenderExtras();
  });
  $("anl-opt-arrows").addEventListener("change", (e) => { anlSetPref(ANL_ARROW_KEY, e.target.checked); anlRefresh(); });
  $("anl-opt-variants").addEventListener("change", (e) => { anlSetPref(ANL_VARIANTS_KEY, e.target.checked); anlRenderExtras(); });
  $("anl-tab-analyse").addEventListener("click", () => anlSetTab("analyse"));
  $("anl-tab-bilan").addEventListener("click", () => anlSetTab("bilan"));
  $("anl-bilan-run").addEventListener("click", () => anlAnalyzeAll());
  const more = $("anl-sugg-more");
  more.addEventListener("click", () => {
    const open = more.getAttribute("aria-expanded") !== "true";
    more.setAttribute("aria-expanded", String(open));
    more.textContent = open ? "Moins de variantes" : "Plus de variantes";
    $("anl-suggest").classList.toggle("is-expanded", open);
  });
}

function anlInit() {
  anlInitCoachAvatar();
  anlInitExtras();
  anlInitAssist();
  $("anl-first").addEventListener("click", () => anlGo(0));
  $("anl-prev").addEventListener("click", () => anlGo(anl.ply - 1));
  $("anl-next").addEventListener("click", () => anlGo(anl.ply + 1));
  $("anl-last").addEventListener("click", () => anlGo(anl.line.length));
  $("anl-flip").addEventListener("click", () => { anl.flipped = !anl.flipped; anlRenderBoard(); });
  $("anl-reset-start").addEventListener("click", () => anlGo(0));
  $("anl-clear").addEventListener("click", () => {
    anl.start = START_FEN; anl.line = []; anl.grades = []; anl.headers = {}; anl.ply = 0; anl.sel = null;
    anlShowImportMsg("", true); $("anl-import-msg").classList.add("hidden");
    anlRefresh();
  });
  $("anl-engine-toggle").addEventListener("click", () => { anl.engineOn = !anl.engineOn; anlRefresh(); });
  $("anl-depth").addEventListener("change", (e) => { anl.depth = Number(e.target.value); anlRefresh(); });
  $("anl-analyze-all").addEventListener("click", () => anlAnalyzeAll());
  $("anl-coach-next").addEventListener("click", () => anlGo(anl.ply + 1));
  $("anl-coach-toggle").addEventListener("click", () => { anl.coachOn = !anl.coachOn; anlRefresh(); });
  $("anl-chart-svg").addEventListener("click", (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    anlGo(Math.round(frac * anl.line.length));
  });

  $("anl-import-pgn").addEventListener("click", async () => {
    const file = $("anl-file").files[0];
    const text = file ? await file.text() : $("anl-pgn").value;
    if (!text.trim()) { anlShowImportMsg("Collez un PGN ou choisissez un fichier .pgn.", false); return; }
    try {
      const data = anlLoadPgn(text);
      anlApply(data);
      $("anl-import-msg").classList.remove("hidden");
      anlShowImportMsg(data.line.length
        ? `${data.line.length} coups importés.`
        : "PGN lu, mais aucun coup trouvé.", data.line.length > 0);
    } catch (err) {
      anlShowImportMsg(`PGN invalide : ${err.message}`, false);
    }
    $("anl-import-msg").classList.remove("hidden");
  });

  $("anl-import-fen").addEventListener("click", () => {
    let fen;
    try {
      fen = anlValidateFen($("anl-fen").value);
    } catch (err) {
      anlShowImportMsg(`FEN invalide : ${err.message}.`, false);
      $("anl-import-msg").classList.remove("hidden");
      return;
    }
    anlApply({ start: fen, line: [], headers: {} });
    anlShowImportMsg("Position chargée.", true);
    $("anl-import-msg").classList.remove("hidden");
  });

  document.addEventListener("keydown", (e) => {
    if ($("screen-analysis").classList.contains("hidden")) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === "ArrowLeft") anlGo(anl.ply - 1);
    if (e.key === "ArrowRight") anlGo(anl.ply + 1);
  });
}

anlInit();

// ---------- démarrage ----------
updatePuzzleStat();
applyAppearance();
boot();
