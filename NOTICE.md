# Mentions tierces — α Chess

Ce fichier liste les composants tiers utilisés par le site et leur licence.
Le texte complet de la licence GPL-3.0 de Stockfish est dans `LICENSE-STOCKFISH.txt`.

## Stockfish 19 (moteur d'analyse)

- Paquet npm : `stockfish@19.0.2` (fichier utilisé : `bin/stockfish-19-lite-single.js` et `.wasm`).
- Licence : **GNU General Public License v3.0 (GPL-3.0)** — voir `LICENSE-STOCKFISH.txt`.
- Chargé à l'exécution depuis unpkg puis jsDelivr (même fichier, vérifié par SRI sha384).
- Les mentions de copyright figurent dans l'en-tête du fichier source du moteur.

## Référentiel d'ouvertures (`openings.js`)

- Source : Lichess `chess-openings`, licence **CC0 1.0** (domaine public).

## Exercices d'entraînement (`parcours.js`, exercices)

- Source : Lichess puzzles, licence **CC0**. La difficulté affichée est le rating Glicko-2 du puzzle,
  il ne s'agit pas d'un Elo FIDE du joueur.

## Bibliothèques embarquées (`vendor/`)

- `vendor/chess.js` : logique des règles d'échecs (coups légaux, FEN, PGN). Licence à confirmer
  dans le paquet d'origine avant publication.
- `vendor/supabase.js` : client Supabase. Licence à confirmer dans le paquet d'origine.

## Illustrations

- Portraits d'entraîneurs (`chess_coach_transparent.svg`, `avatars/coachs-drive/*.svg`) et icônes
  (`favicon.svg`, `coach-avatar.svg`) : fournis avec le projet. Droits et conditions d'usage à confirmer par le titulaire du projet.
