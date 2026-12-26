# α Chess ♟

Jeu d'échecs en ligne complet : comptes utilisateurs, parties multijoueur en temps réel, historique.

**🟢 En ligne : https://alpha-chess.vercel.app** · Dépôt : https://github.com/alphaproductionmg-pixel/Chess

## Stack (100 % gratuite)

| Couche | Techno |
|---|---|
| Front-end | HTML / CSS / JavaScript vanilla + [`chess.js`](https://github.com/jhlywa/chess.js) (règles : coups légaux, roque, prise en passant, échec/mat, FEN) |
| Auth / BDD / Temps réel | **Supabase** (Auth e-mail, Postgres + RLS, Realtime) |
| Code | **GitHub** — `alphaproductionmg-pixel/Chess` |
| Déploiement | **Vercel** (export statique compatible GitHub Pages) |

Identité : logo **α**, favicon `favicon.svg`, titre **α Chess**.

## Interface & menus (coque « Pro Academy »)

Sidebar de navigation (desktop) + menu ☰ (mobile) avec 5 vues : **Menu Principal**, **Mode & Cadence**, **Échiquier**, **Académie**, **Paramètres**. Accueil en cartes rapides + bandeau de stats (victoires, défaites, nulles, parties, exercices).

## Modes de jeu

- **En ligne** — créez une partie, partagez le code à 6 caractères, l'adversaire rejoint ; les coups se synchronisent en temps réel (Supabase Realtime). Abandon, historique et stats. (Illimité : aucun serveur de temps.)
- **Solo vs IA** — partie 100 % locale contre une IA minimax + alpha-beta (tables de positionnement) : **Facile / Moyen / Difficile**. Annulation (2 plis), abandon, rejouer.
- **2 Joueurs (Local)** — deux joueurs sur le même appareil, les deux couleurs jouables, avec **pendules réelles** (Bullet à Classique : 1+0 … 30+0, incréments, drapeau).
- **Analyse libre** — échiquier libre sans adversaire, barre d'évaluation en direct.
- **Mode & Cadence** — vue de configuration : mode, difficulté, couleur (Blancs / Aléatoire / Noirs) et cadence avant de lancer la partie.

## Échiquier & analyse

- Présentation de référence : pièces **Staunton en SVG inline** (12 pièces, zéro dépendance), dernier coup surligné, indicateurs de coups légaux (point / anneau), coordonnées, glisser-déposer souris **et** tactile, barres de joueurs avec pièces capturées, point de tour et **pendule**.
- **Analyse en direct** (posable dans Paramètres) : barre d'évaluation verticale, métriques (évaluation, matériel brut), meilleur coup calculé, bouton 💡 **Indice** avec flèche SVG sur le plateau.

## Académie — Parcours débutant (Drive α Chess)

Vue **Académie** intégrée depuis les fichiers pédagogiques « Parcours débutant complet » (Google Drive) :

- **📚 Parcours** — les **12 leçons** dans l'ordre (échiquier, déplacements, échec, mat/pat, pions, roque, notation, ouvertures, tactiques, routine, révision), contenu structuré (listes, tableaux, notes « À faire ») + **mini-vérifications** à révéler. Leçon suivante verrouillée jusqu'à la précédente ; progression **0/12 → 12/12** visible et mémorisée.
- **📝 Contrôle** — quiz de **10 questions** (auto-évaluation honnête : révéler la réponse, puis « je la savais / à revoir »). **8/10 minimum** pour réussir.
- **♟️ Exercices Débutant** — **100 puzzles** (rating puzzle **400–799**) débloqués après les 12 leçons.
- **🏅 Débutant avancé** — **100 puzzles** (rating **800–1199**) débloqués après réussite du contrôle.

Chaque exercice affiche le `puzzle_fen` **tel quel** (coup de mise en place déjà appliqué), le camp à jouer (`side_to_solve`, plateau orienté), et valide la séquence `solution_uci` (réponses adverses jouées automatiquement, promotion gérée). Coup incorrect → **refusé** avec retour pédagogique, puis **« Voir la solution »** (SAN + thème) après tentative. Le rating affiché est la **difficulté Glicko-2 du puzzle (Lichess, CC0)** — jamais l'Elo FIDE du joueur — avec lien vers la partie source.

Progression **100 % locale** (`localStorage` : `alpha_chess_parcours_v1`, `alpha_chess_exercices_v1`) — aucun ajout Supabase, aucun moteur d'analyse, aucun nouveau mode. Données générées par `tools/build-parcours.mjs` → `parcours.js` (hors ligne, aucun build au déploiement). **Stat « Exercices réussis »** sur l'accueil : `n / 200`.

## Apparence & paramètres

Identité visuelle « Pro Academy » (ardoise / émeraude / ambre). Vue **Paramètres** : thème de l'échiquier (**Vert-Crème, Bois Noyer, Bleu Glacier, Ardoise**), contraste des pièces (doux / normal / élevé), bascules **coordonnées**, **barre d'analyse**, **indicateurs de coups légaux**, **effets sonores**, et réinitialisation des préférences locales. Aucun compte ni serveur requis pour ces préférences.

## Lancer en local

```bash
python3 -m http.server 8080
# → http://localhost:8080
```

Aucun build requis : `index.html` charge `config.js`, `vendor/supabase.js` (UMD) et `app.js` (module ES).

## Structure

```
index.html        # UI (auth, accueil, partie, Académie)
style.css         # thème sombre + or, responsive mobile/PC
app.js            # logique : auth, parties, Realtime, plateau, Solo vs IA, Académie
parcours.js       # données des 12 leçons + 200 exercices (généré, hors ligne)
config.js         # SUPABASE_URL + clé anon (publique uniquement)
favicon.svg       # logo α
tools/build-parcours.mjs # régénère parcours.js depuis les fichiers Drive
vendor/supabase.js  # supabase-js v2 (vendorisé)
vendor/chess.js     # chess.js v1 (vendorisé)
supabase/schema.sql # schéma complet : profiles, games, moves + RLS + Realtime
test/e2e.mjs       # 177 checks (2 onglets simulés, jsdom)
```

## Sécurité

- **Jamais** de clé `service_role` côté client — seule la clé `anon` publique est utilisée.
- RLS strictes : chaque joueur ne lit/écrit que ses propres parties ; les coups sont **immuables** (pas d'UPDATE/DELETE sur `moves`).
- Voir `supabase/schema.sql` pour le détail des 7 politiques.

## Déploiement

Variables d'environnement Vercel (publics) :

- `SUPABASE_URL=https://nczolpuipmyyiegpjjra.supabase.co`
- `SUPABASE_ANON_KEY=<clé anon publique>`

Les valeurs réelles vivent dans `config.js` (valeurs publiques par conception).

### Servi en production (alpha-chess.vercel.app)

- **Vercel** ne sert que `index.html` + `favicon.svg` (files-deploy ; octets vérifiés
  par sha1 — identiques au dépôt).
- `app.js`, `parcours.js`, `style.css` et `config.js` sont chargés depuis **jsDelivr
  épinglé au commit** (`cdn.jsdelivr.net/gh/…@<sha>/…`) avec `integrity` **SRI sha384** :
  le navigateur vérifie lui-même les octets, qui sont ceux testés par `test/e2e.mjs`.
- Après toute modif de ces 4 fichiers : mettre à jour l'URL et l'`integrity` dans
  `index.html` (calcul : `openssl dgst -sha384 -binary <fichier> | base64 -w0`).

## Application Android (`alpha-chess-1.0.apk`)

Wrapper WebView natif qui charge le site en production (`https://alpha-chess.vercel.app`) :
exactement les mêmes fonctionnalités que le site (auth Supabase, Realtime, Académie),
icône α, libellé « α Chess », paquet `com.alphaproduction.chess`, minSdk 24, signée V1/V2/V3.

- Le keystore de signature `keystore/alpha-chess.keystore` (alias `alpha-chess`) est
  **ignoré par git** mais **indispensable** pour signer toute mise à jour de l'APK :
  à conserver précieusement, hors dépôt et hors sauvegardes publiques.
- Chaîne de build : apktool (patch smali + ressources) → zipalign 4 octets → apksigner.
  Ni l'APK ni le keystore ne sont versionnés (`*.apk`, `*.idsig`, `keystore/` ignorés).

## Analyse (échiquier libre, import, correction Stockfish)

Menu **🔍 Analyse** :

- **Échiquier libre** : jouez les deux camps, navigation ◀ ▶ (ou flèches clavier), inversion.
  Jouer depuis une position antérieure remplace la suite affichée. Promotion automatique en dame.
- **Import** : collez un PGN (export Lichess, chess.com…) ou choisissez un fichier `.pgn`,
  ou chargez une position **FEN**. Seule la première partie d'un fichier multi-parties est lue.
  Une FEN illégale est refusée dès l'import avec le motif (roi manquant, pion sur 1re/8e rangée,
  camp qui n'a pas le trait en échec, etc.).
- **Outils** : favoris (stockés localement), son des coups (activable), recherche de coup dans la
  liste, lecture automatique, partage du PGN (ou copie), repères *Ouvertures*, *Repères* (coups à
  revoir, selon Stockfish) et *Moments forts*. Aucune horloge n'est affichée : le PGN importé ne
  fournit pas les temps de jeu.
- **Correction par Stockfish** : chaque coup joué (ou importé) reçoit un verdict
  (*Meilleur coup / Bon / Imprécision / Erreur / Gaffe*) d'après la perte d'évaluation
  (seuils 50 / 100 / 200 centipions). « Corriger toute la partie » calcule le bilan
  et liste les erreurs avec le meilleur coup.
- **Moteur** : Stockfish 19 *lite single-thread* (WASM, ≈1,8 Mo, sans headers COOP/COEP),
  chargé depuis le paquet npm `stockfish@19.0.2`, essayé sur unpkg puis jsDelivr (même fichier).
  Les deux fichiers sont vérifiés par **SRI sha384** avant exécution.
  **Licence : GPL-3.0** (Stockfish). Texte : `LICENSE-STOCKFISH.txt` ; mentions tierces : `NOTICE.md`.
  Le commentaire de l'entraîneur est calculé par l'application à partir des évaluations Stockfish,
  ce n'est pas un texte natif de Stockfish.
  Si le moteur est indisponible, la vue reste utilisable avec une évaluation heuristique.
- Aucune donnée de partie n'est envoyée au serveur : l'analyse reste dans le navigateur.

Tests : `node test/e2e.mjs` (198 vérifications avec moteur réel : `STOCKFISH_DIR=<dossier bin/ du paquet stockfish@19.0.2> node test/e2e.mjs` ;
sans cette variable, le test du repli heuristique s'exécute, 193 vérifications).
