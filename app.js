// α Chess — application (front-end)
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const { createClient } = window.supabase;
const cfg = window.APP_CONFIG;
const sb = createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const GLYPHS = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };

// ---------- état ----------
let user = null;
let profile = null;
let game = null;          // ligne games en cours
let chess = new Chess();  // instance locale
let myColor = null;       // 'w' | 'b'
let selected = null;      // case sélectionnée
let lastMove = null;      // {from,to}
let historyGames = [];
let channels = [];
let loading = false;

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

// ---------- interactions plateau ----------
$("board").addEventListener("click", (ev) => {
  const sq = ev.target.closest(".square");
  if (!sq || !game || loading) return;
  const square = sq.dataset.square;

  if (game.status !== "active" || chess.isGameOver() || chess.turn() !== myColor) return;

  const piece = chess.get(square);

  if (selected) {
    const legal = chess.moves({ square: selected, verbose: true });
    const dest = legal.find((m) => m.to === square);
    if (dest) { playMove(selected, square); return; }
  }

  if (piece && piece.color === myColor) {
    selected = square;
    renderBoard();
  } else {
    selected = null;
    renderBoard();
  }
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
  const flip = myColor === "b";
  const checkSquare = chess.isCheck() ? findKing(chess.turn()) : null;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const rr = flip ? 7 - r : r;
      const cc = flip ? 7 - c : c;
      const row = rows[rr];
      const cell = row ? row[cc] : null;
      const square = cell?.square || fileOf(cc) + rankOf(rr);

      const div = document.createElement("div");
      div.className = `square ${(rr + cc) % 2 === 0 ? "light" : "dark"}`;
      div.dataset.square = square;

      if (selected === square) div.classList.add("selected");
      if (lastMove && (lastMove.from === square || lastMove.to === square)) div.classList.add("last-move");
      if (checkSquare === square) div.classList.add("check");

      const myTurn = game && game.status === "active" && chess.turn() === myColor && !chess.isGameOver();
      if (myTurn && cell && cell.color === myColor) div.classList.add("movable");

      if (selected) {
        const legal = chess.moves({ square: selected, verbose: true });
        if (legal.some((m) => m.to === square)) {
          const dot = document.createElement("span");
          dot.className = "dot";
          div.appendChild(dot);
        }
      }

      if (cell) {
        const span = document.createElement("span");
        span.className = "piece";
        span.textContent = GLYPHS[cell.type];
        div.appendChild(span);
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

  const whiteName = game?.white?.username ? "α " + game.white.username : "Blancs";
  const blackName = game?.black?.username ? "α " + game.black.username : "Noirs";
  const selfIsWhite = myColor === "w";
  $("self-name").textContent = selfIsWhite ? whiteName : blackName;
  $("opponent-name").textContent = selfIsWhite ? blackName : whiteName;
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
