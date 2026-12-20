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

## Modes de jeu

- **En ligne** — créez une partie, partagez le code à 6 caractères, l'adversaire rejoint ; les coups se synchronisent en temps réel (Supabase Realtime). Abandon, historique et stats.
- **Solo vs IA** — partie 100 % locale (aucun appel réseau) contre une IA minimax + alpha-beta (tables de positionnement) au choix : **Facile / Moyen / Difficile**. On inverse son côté, on annule (2 plis), on abandonne, on rejoue.
- **Plateau** — présentation inspirée de `chiquier_analyse` : pièces **Staunton en SVG inline** (12 pièces, zéro dépendance), cases claires/foncées avec dernier coup surligné, indicateurs de coups légaux (point / anneau de capture), coordonnées, glisser-déposer souris **et** tactile, barres de joueurs avec pièces capturées et point de tour.

## Lancer en local

```bash
python3 -m http.server 8080
# → http://localhost:8080
```

Aucun build requis : `index.html` charge `config.js`, `vendor/supabase.js` (UMD) et `app.js` (module ES).

## Structure

```
index.html        # UI (auth, accueil, partie)
style.css         # thème sombre + or, responsive mobile/PC
app.js            # logique : auth, parties, Realtime, plateau, mode Solo vs IA
config.js         # SUPABASE_URL + clé anon (publique uniquement)
favicon.svg       # logo α
vendor/supabase.js  # supabase-js v2 (vendorisé)
vendor/chess.js     # chess.js v1 (vendorisé)
supabase/schema.sql # schéma complet : profiles, games, moves + RLS + Realtime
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
