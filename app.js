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
  game: $("screen-game"),
};

function show(name) {
  Object.values(screens).forEach((s) => s.classList.add("hidden"));
  screens[name].classList.remove("hidden");
  $("topnav").classList.toggle("hidden", !user);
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
$("btn-home").addEventListener("click", goHome);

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
async function goHome() {
  disconnectChannels();
  game = null;
  myColor = null;
  mode = "online";
  solo.thinking = false;
  solo.undoStack = [];
  closeModals();
  toggleSoloUI(false);
  show("home");
  await Promise.all([loadStats(), loadHistory()]);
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
  $("stat-username").textContent = profile?.username || "—";
  $("stat-wins").textContent = wins;
  $("stat-losses").textContent = losses;
  $("stat-draws").textContent = draws;
  $("stat-total").textContent = rows.length;
}

async function loadHistory() {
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
    if (g.status === "finished") {
      if (!g.result || g.result === "draw") { cls = "draw"; label = "½–½ Nulle"; }
      else if ((g.result === "white") === isWhite) { cls = "win"; label = "✅ Victoire"; }
      else { cls = "loss"; label = "❌ Défaite"; }
    }
    const div = document.createElement("div");
    div.className = "history-item";
    div.innerHTML = `
      <span><strong>${isWhite ? "♔" : "♚"} vs ${opp ? "α " + escapeHtml(opp) : "?"}</strong>
        <span class="history-meta"> · ${fmtDate(g.created_at)}</span></span>
      <span class="result ${cls}">${label}</span>`;
    list.appendChild(div);
  }
}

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
  toggleSoloUI(false);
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
  toggleSoloUI(true);
  closeModals();
  show("game");
  renderAll();
  maybeTriggerAI();
}

function newSoloGame() {
  closeModals();
  startSoloGame();
}

function toggleSoloUI(on) {
  $("solo-controls").classList.toggle("hidden", !on);
  $("code-box").classList.toggle("hidden", on);
  $("btn-undo").classList.toggle("hidden", !on);
  if (!on) $("btn-undo").disabled = true;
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

function maybeTriggerAI() {
  if (mode !== "solo" || !game || game.status !== "active" || chess.isGameOver()) return;
  if (chess.turn() === solo.humanColor) return;

  solo.thinking = true;
  const gen = solo.gen;
  renderBoard();
  renderSide();
  $("game-status").textContent = "⏳ L'IA réfléchit…";

  setTimeout(() => {
    if (gen !== solo.gen) return; // partie relancée entre-temps : ignorer ce timer
    solo.thinking = false;
    if (mode !== "solo" || !game?.solo || game.status !== "active" || chess.isGameOver()) return;

    let best = null;
    try {
      best = findBestSoloMove(solo.difficulty);
    } catch (err) {
      console.error(err);
    }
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
  renderAll();
  if (soloEnd()) return;
  maybeTriggerAI();
}

function soloEnd() {
  if (!chess.isGameOver() || !game || game.status !== "active") return false;
  const end = computeEnd();
  if (!end) return false;
  game = { ...game, ...end };
  renderAll();
  openGameOverModal(end);
  return true;
}

function openGameOverModal(end) {
  const isDraw = end.result === "draw";
  $("gameover-icon").textContent = isDraw ? "½" : (chess.turn() === "w" ? "♚" : "♔");
  $("gameover-title").textContent = isDraw ? "Match nul" : "Échec et mat !";
  $("gameover-reason").textContent = endMessage(end);
  $("gameover-modal").classList.add("open");
}

function soloUndo() {
  if (!solo.undoStack.length || solo.thinking) return;
  closeModals();
  // revient à la dernière position où c'est au tour de l'humain
  do {
    const snap = solo.undoStack.pop();
    if (!snap) break;
    chess = new Chess(snap.fen);
    lastMove = snap.lastMove;
  } while (solo.undoStack.length && chess.turn() !== solo.humanColor);

  if (game.status === "finished") {
    game = { ...game, status: "active", result: null, result_reason: null };
  }
  selected = null;
  renderAll();
}

$("btn-undo").addEventListener("click", soloUndo);
$("btn-modal-undo").addEventListener("click", soloUndo);
$("btn-modal-new").addEventListener("click", newSoloGame);
$("btn-solo-new").addEventListener("click", newSoloGame);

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

  if (mode === "solo") {
    if (destMoves.some((m) => m.promotion)) {
      openPromotionModal(from, to, destMoves);
      return;
    }
    soloMove(from, to, "q");
    return;
  }
  playMove(from, to); // en ligne : promotion automatique en dame (comportement inchangé)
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
      soloMove(from, to, type);
    });
    grid.appendChild(btn);
  });
  $("promotion-modal").classList.add("open");
}

// ---------- interactions plateau ----------
$("board").addEventListener("click", (ev) => {
  const sq = ev.target.closest(".square");
  if (!sq || !game || loading) return;
  if (mode === "solo" && solo.thinking) return;
  const square = sq.dataset.square;

  if (game.status !== "active" || chess.isGameOver() || chess.turn() !== myColor) return;

  const piece = chess.get(square);

  if (selected) {
    const legal = chess.moves({ square: selected, verbose: true });
    const dest = legal.find((m) => m.to === square);
    if (dest) { attemptMove(selected, square); return; }
  }

  if (piece && piece.color === myColor) {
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
  if (game.status !== "active" || chess.isGameOver() || chess.turn() !== myColor) return;

  const pw = ev.target.closest(".piece-wrap");
  const sq = ev.target.closest(".square");
  if (!pw || !sq) return;
  const from = sq.dataset.square;
  const piece = chess.get(from);
  if (!piece || piece.color !== myColor) return;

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
      const flip = mode === "solo" ? solo.flipped : myColor === "b";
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
  if (end.result === "draw") return "Partie nulle (" + reasonFr(end.result_reason) + ")";
  const iWon = (end.result === "white" && myColor === "w") || (end.result === "black" && myColor === "b");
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
  })[r] || r;
}

$("btn-resign").addEventListener("click", async () => {
  if (!game || game.status !== "active") return;
  if (!confirm("Abandonner la partie ?")) return;
  const end = { status: "finished", result: myColor === "w" ? "black" : "white", result_reason: "resignation" };
  if (mode === "solo") {
    // abandon local contre l'IA — aucun appel réseau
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

$("btn-leave").addEventListener("click", goHome);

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
}

function renderBoard() {
  const board = $("board");
  board.innerHTML = "";
  const rows = chess.board(); // rows[0] = rang 8
  const flip = mode === "solo" ? solo.flipped : myColor === "b";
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
      if (vc === 0) {
        const rl = document.createElement("span");
        rl.className = "coord-r";
        rl.textContent = rankOf(rr);
        div.appendChild(rl);
      }
      if (vr === 7) {
        const fl = document.createElement("span");
        fl.className = "coord-f";
        fl.textContent = fileOf(cc);
        div.appendChild(fl);
      }

      // indicateurs de coups légaux : point (déplacement) / anneau (capture)
      const dest = legalForSelected.find((m) => m.to === square);
      if (dest) {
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

  // bouton annuler (solo)
  $("btn-undo").disabled = !solo.undoStack.length || solo.thinking;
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

// ---------- démarrage ----------
boot();
