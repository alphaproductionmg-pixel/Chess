// Génère openings.js à partir du référentiel Lichess chess-openings (CC0).
// Usage : node tools/build-openings.mjs <dossier contenant a.tsv … e.tsv>
// Chaque position finale d'ouverture → [clé FEN (4 premiers champs), ECO, nom, nombre de coups].
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../vendor/chess.js";

const dir = process.argv[2];
if (!dir) { console.error("usage: node tools/build-openings.mjs <dossier tsv>"); process.exit(1); }
const byKey = new Map();
let read = 0, bad = 0;
for (const f of ["a", "b", "c", "d", "e"]) {
  const lines = fs.readFileSync(path.join(dir, `${f}.tsv`), "utf8").split("\n").slice(1);
  for (const line of lines) {
    if (!line.trim()) continue;
    const [eco, name, pgn] = line.split("\t");
    const c = new Chess();
    try { c.loadPgn(pgn); } catch (_) { bad++; continue; }
    const plies = c.history().length;
    const key = c.fen().split(" ").slice(0, 4).join(" ");
    read++;
    const prev = byKey.get(key);
    // on garde l'ouverture la plus précise (la plus longue) pour une même position
    if (!prev || plies >= prev[3]) byKey.set(key, [key, eco, name, plies]);
  }
}
const rows = [...byKey.values()].map(([k, eco, name, n]) => [k, eco, name, n]);
rows.sort((a, b) => a[0].localeCompare(b[0]));
const out = `// Référentiel d'ouvertures : Lichess chess-openings (CC0, domaine public).\n// Généré par tools/build-openings.mjs — ne pas éditer à la main.\nwindow.ALPHA_OPENINGS = ${JSON.stringify(rows)};\n`;
fs.writeFileSync(path.join(process.cwd(), "openings.js"), out);
console.log(`lignes lues ${read}, invalides ${bad}, positions ${rows.length}, taille ${out.length} o`);
