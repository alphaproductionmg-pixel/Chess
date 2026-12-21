#!/usr/bin/env node
/**
 * Génère `parcours.js` (données de l'Académie) à partir des fichiers source
 * du Google Drive « α Chess » :
 *   - google_drive/Parcours débutant complet — α Chess.md   (contenu des 12 leçons)
 *   - google_drive/Parcours débutant + 200 exercices — α Chess.json (quiz + banques)
 *
 * Usage : node tools/build-parcours.mjs
 * Le fichier généré est chargé par index.html (aucun build au déploiement).
 * Les champs d'exercices sont conservés tels quels pour puzzle_fen / solution_uci
 * (métadonnées lourdes retirées : fen_before_setup, setup_move_*, statistiques).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const SRC_JSON = "google_drive/Parcours débutant + 200 exercices — α Chess.json";
const SRC_MD = "google_drive/Parcours débutant complet — α Chess.md";
const OUT = "parcours.js";

const fail = (msg) => { console.error("✗ " + msg); process.exitCode = 1; };
const ok = (msg) => console.log("✓ " + msg);

for (const f of [SRC_JSON, SRC_MD]) {
  if (!existsSync(f)) { console.error(`Fichier source manquant : ${f}`); process.exit(1); }
}

const src = JSON.parse(readFileSync(SRC_JSON, "utf8"));
const md = readFileSync(SRC_MD, "utf8");

// ------------------------------------------------------------------ Markdown
const lines = md.split(/\r?\n/);

function parseBlocks(blockLines) {
  const blocks = [];
  let buf = [];
  const flushP = () => { if (buf.length) { blocks.push({ t: "p", x: buf.join(" ") }); buf = []; } };
  let i = 0;
  while (i < blockLines.length) {
    const line = blockLines[i];
    if (!line.trim()) { flushP(); i++; continue; }
    if (/^### /.test(line)) { flushP(); blocks.push({ t: "h", x: line.slice(4).trim() }); i++; continue; }
    if (/^- /.test(line)) {
      flushP();
      const items = [];
      while (i < blockLines.length && /^- /.test(blockLines[i])) { items.push(blockLines[i].slice(2).trim()); i++; }
      blocks.push({ t: "ul", items }); continue;
    }
    if (/^\d+\. /.test(line)) {
      flushP();
      const items = [];
      while (i < blockLines.length && /^\d+\. /.test(blockLines[i])) {
        items.push(blockLines[i].replace(/^\d+\.\s*/, "").trim()); i++;
      }
      blocks.push({ t: "ol", items }); continue;
    }
    if (/^\|/.test(line)) {
      flushP();
      const rows = [];
      while (i < blockLines.length && /^\|/.test(blockLines[i])) {
        const cells = blockLines[i].split("|").slice(1, -1).map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c) || c === "")) rows.push(cells);
        i++;
      }
      if (rows.length >= 2) blocks.push({ t: "table", head: rows[0], rows: rows.slice(1) });
      else if (rows.length === 1) blocks.push({ t: "ul", items: rows[0] });
      continue;
    }
    if (/^\*\*[^*]+:\*\*/.test(line)) { flushP(); blocks.push({ t: "note", x: line.trim() }); i++; continue; }
    buf.push(line.trim().replace(/^>\s?/, ""));
    i++;
  }
  flushP();
  return blocks;
}

// Découpe du markdown : titre, intro, sections « ## »
const h1Idx = lines.findIndex((l) => /^# /.test(l));
const h1 = (lines[h1Idx] || "# Parcours débutant").replace(/^#\s*/, "");
const firstH2 = lines.findIndex((l) => /^## /.test(l));
const introLines = lines.slice(h1Idx + 1, firstH2 > 0 ? firstH2 : lines.length);
const intro = parseBlocks(introLines);

const sections = [];
{
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^## (.+)$/);
    if (m) { cur = { title: m[1].trim(), lines: [] }; sections.push(cur); }
    else if (cur) cur.lines.push(line);
  }
}

const lessonsMd = new Map(); // numéro → blocks
let sources = [];
for (const sec of sections) {
  const lm = sec.title.match(/^Leçon\s+(\d+)\s+—\s+(.+)$/);
  if (lm) { lessonsMd.set(Number(lm[1]), { mdTitle: lm[2].trim(), blocks: parseBlocks(sec.lines) }); continue; }
  if (/^Sources vérifiées/.test(sec.title)) {
    for (const l of sec.lines) {
      const m = l.match(/^\d+\.\s+\*\*(.+?)\*\*.*?(https?:\/\/\S+)/);
      if (m) sources.push({ label: m[1].trim(), url: m[2] });
    }
  }
  // « Progression suggérée » et « Mini-quiz de fin » : ignorés
  // (le quiz vient du JSON ; la progression est portée par l'UI).
}

// ---------------------------------------------------------------------- JSON
const curriculum = src.curriculum || [];
const checks = (src.checks || []).map((c) => ({ q: c.q, a: c.a }));

// Rattachement des questions de contrôle aux leçons (mini-vérifications).
const LESSON_CHECKS = { L01: [0], L02: [1], L03: [2], L04: [3], L05: [5, 6], L06: [4], L07: [8], L08: [9], L09: [7] };

function trimPuzzle(p) {
  return {
    id: p.puzzle_id,
    r: p.puzzle_rating_glicko2,
    band: p.elo_band,
    th: p.main_theme || "",
    themes: p.themes || [],
    fen: p.puzzle_fen,          // tel quel (coup de mise en place déjà appliqué)
    side: p.side_to_solve,      // "white" | "black"
    uci: p.solution_uci,        // commence par le coup de l'apprenant
    san: p.solution_san,
    n: p.solver_moves,          // coups de l'apprenant dans la solution
    game: p.source_game_url,    // attribution Lichess
    url: p.puzzle_url,
  };
}

const banks = {
  debutant: (src.exercise_banks?.debutant || []).map(trimPuzzle),
  debutant_avance: (src.exercise_banks?.debutant_avance || []).map(trimPuzzle),
};

// ---------------------------------------------------------------- Validations
const lessons = curriculum.map((c, i) => {
  const num = i + 1;
  const mdSec = lessonsMd.get(num);
  if (!mdSec) fail(`Leçon ${num} absente du markdown`);
  return {
    id: c.id,
    title: c.title,
    objective: c.objective,
    type: c.exercise_type,
    checks: LESSON_CHECKS[c.id] || [],
    blocks: mdSec ? mdSec.blocks : [],
  };
});

if (lessons.length !== 12) fail(`12 leçons attendues, ${lessons.length} trouvées`);
if (checks.length !== 10) fail(`10 questions de contrôle attendues, ${checks.length} trouvées`);
for (const L of lessons) if (!L.blocks.length) fail(`${L.id} : aucun contenu`);

const ids = new Set();
for (const [name, arr, lo, hi] of [
  ["debutant", banks.debutant, 400, 799],
  ["debutant_avance", banks.debutant_avance, 800, 1199],
]) {
  if (arr.length !== 100) fail(`banque ${name} : 100 exercices attendus, ${arr.length}`);
  for (const p of arr) {
    if (ids.has(p.id)) fail(`id dupliqué : ${p.id}`);
    ids.add(p.id);
    if (p.r < lo || p.r > hi) fail(`${p.id} : rating ${p.r} hors bande ${lo}-${hi}`);
    const turn = p.fen.split(" ")[1];
    if ((turn === "w" ? "white" : "black") !== p.side) fail(`${p.id} : side_to_solve ≠ trait du puzzle_fen`);
    const plies = p.uci.split(" ").length;
    if (plies !== 2 * p.n - 1) fail(`${p.id} : ${plies} plies pour solver_moves=${p.n}`);
    if (!/^https?:\/\//.test(p.game || "")) fail(`${p.id} : lien source manquant`);
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?( [a-h][1-8][a-h][1-8][qrbn]?)*$/.test(p.uci)) fail(`${p.id} : solution_uci invalide → ${p.uci}`);
  }
}

if (process.exitCode) { console.error("Validations échouées — génération annulée."); process.exit(1); }

const data = {
  title: h1,
  note: src.source_note,
  intro,
  sources,
  lessons,
  checks,
  banks,
};

const banner = `// Généré par tools/build-parcours.mjs — NE PAS ÉDITER À LA MAIN.
// Sources (Google Drive) : « Parcours débutant complet — α Chess.md » +
// « Parcours débutant + 200 exercices — α Chess.json ».
// Exercices Lichess CC0 — le rating affiché est la difficulté Glicko-2 du
// puzzle, PAS l'Elo FIDE du joueur.`;
writeFileSync(OUT, `${banner}\nwindow.PARCOURS = ${JSON.stringify(data)};\n`);

const size = readFileSync(OUT).byteLength;
ok(`parcours.js écrit (${size} octets)`);
ok(`12 leçons · ${lessons.reduce((n, L) => n + L.blocks.length, 0)} blocs de contenu · ${checks.length} questions`);
ok(`banques : debutant=${banks.debutant.length} (${banks.debutant[0].r}-${banks.debutant.at(-1).r}), debutant_avance=${banks.debutant_avance.length} (${banks.debutant_avance[0].r}-${banks.debutant_avance.at(-1).r})`);
ok(`sources attribuées : ${sources.length}`);
