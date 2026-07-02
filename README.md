# Entraînement TAMI-C

Application web d'entraînement aux **6 tests psychotechniques (TAMI-C)** du recrutement
de l'armée française (Terre, Air et Espace, Marine, Gendarmerie). Les questions sont
**générées à neuf à chaque session** — l'app reproduit le *format* des épreuves, ce ne
sont pas les questions officielles.

> Application non officielle, à but d'entraînement. Voir `docs/` pour les fiches de
> format et le barème de référence.

## Fonctionnalités

- **Mode entraînement** — un type de test à la fois, correction immédiate et explication
  après chaque question ; chronomètre croissant (temps écoulé) pour suivre son rythme, sans
  contrainte de temps.
- **Mode simulation d'examen** — durée, nombre de questions et barème réels (−0,25 par
  erreur) ; aucune correction avant la fin ; on peut passer une question et y revenir ;
  épreuve isolée ou **TAMI-C complet** (les 6 épreuves officielles enchaînées ; la Logique
  verbale, hors TAMI-C, reste disponible à l’unité).
- **6 épreuves officielles + 1 bonus** : Français (synonymes/antonymes/intrus), Arithmétique
  (%, proportions, vitesse, conversions, **priorités opératoires/parenthèses**, **énoncés en
  contexte militaire** : marches, rations, effectifs, carburant), Raisonnement
  (suites de cubes en grille, SVG isométrique : les 3 faces visibles suivent chacune une
  opération DIFFÉRENTE — rotation (constante ou accélérée 90°→180°→270°), croissance de
  taille, déplacement d’un marqueur sur le pourtour (constant ou accéléré 1→2→3 cases),
  remplissage progressif par quarts, polygone qui se complète (un côté de plus) ou se
  simplifie (un côté de moins),
  complétion d'un polygone (un côté de plus), comptage de pastilles, ou contour qui évolue ;
  dispositions variées : suite linéaire 2×2 / 3×2, grille « matricielle » 2×2 où la règle
  est montrée sur la 1ʳᵉ ligne ou colonne puis appliquée à la 2ᵉ, et grille 3×2 où la 3ᵉ
  colonne découle des deux premières — une des faces pouvant être une combinaison
  colonne 1 ⊕ colonne 2 ; les 3 faces utilisent toujours des opérations différentes),
  Spatial (3 familles :
  rotations/symétries de damier 5×5, comptage des faces d’un solide 3D, et pliage de
  patrons de cubes), Attention, Vitesse de codage, et **Logique verbale** (bonus, hors
  TAMI-C) : raisonnement sur énoncés — ordre hiérarchique (grades), suites logiques de
  termes (unités militaires…), analogies et déductions par transitivité.
- **Statistiques** de progression (localStorage) et écran de résultats détaillé.
- **Responsive** desktop / tablette / mobile, **PWA** installable et hors-ligne.

## Démarrage

```bash
npm install
npm run dev        # serveur de développement (http://localhost:5173)
npm run build      # build de production (dossier dist/)
npm run preview    # prévisualise le build
npm run test       # tests unitaires (Vitest) des générateurs et du barème
```

## Architecture

- `src/generators/` — un générateur par épreuve (`rng.ts` = PRNG seedé, reproductible).
  Pour les épreuves visuelles (spatial, cubes), **la bonne réponse est dérivée du modèle**
  (transformations de grille / permutations de faces), donc vérifiable par test.
- `src/engine/` — chrono (`useTimer`), barème (`scoring`).
- `src/config/tests.ts` — table centrale (nombre de questions, durées, barème) pilotant
  les deux modes.
- `src/components/` — `TestRunner` (moteur partagé), `QuestionView`, écrans, et
  `visuals/` (rendus SVG : damier, cube isométrique, grille de codage).
- `src/data/` — banques de vocabulaire français (~500 items : 202 synonymes, 183 antonymes,
  123 catégories d’intrus) et pool de mots (codage).
- `src/store/history.ts` — persistance des tentatives et statistiques.

## Tests

`npm run test` valide notamment, sur de nombreuses graines aléatoires, que la proposition
marquée correcte est bien le résultat de la transformation (spatial/cubes), l'unicité des
codes (codage), et le calcul du barème négatif.
