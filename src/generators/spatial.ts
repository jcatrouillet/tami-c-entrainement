import type { Choice, GridVisual, Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { generateSolidFaces } from './solids';
import { generatePatron } from './patron';

export type Grid = boolean[][];
export type GridOp = 'rot90' | 'rot180' | 'rot270' | 'flipH' | 'flipV';

const N = 5;

export const OP_LABEL: Record<GridOp, string> = {
  rot90: 'une rotation de 90° dans le sens horaire',
  rot180: 'une rotation de 180°',
  rot270: 'une rotation de 90° dans le sens antihoraire',
  flipH: 'une symétrie par rapport à un axe vertical',
  flipV: 'une symétrie par rapport à un axe horizontal',
};

const empty = (): Grid => Array.from({ length: N }, () => Array.from({ length: N }, () => false));

export function applyOp(g: Grid, op: GridOp): Grid {
  const out = empty();
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      switch (op) {
        case 'rot90': // horaire : new[r][c] = old[N-1-c][r]
          out[r][c] = g[N - 1 - c][r];
          break;
        case 'rot180':
          out[r][c] = g[N - 1 - r][N - 1 - c];
          break;
        case 'rot270': // antihoraire
          out[r][c] = g[c][N - 1 - r];
          break;
        case 'flipH': // axe vertical : miroir gauche/droite
          out[r][c] = g[r][N - 1 - c];
          break;
        case 'flipV': // axe horizontal : miroir haut/bas
          out[r][c] = g[N - 1 - r][c];
          break;
      }
    }
  }
  return out;
}

export function gridsEqual(a: Grid, b: Grid): boolean {
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (a[r][c] !== b[r][c]) return false;
  return true;
}

function randomGrid(rng: RNG): Grid {
  const g = empty();
  let filled = 0;
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const on = rng.next() < 0.44;
      g[r][c] = on;
      if (on) filled++;
    }
  }
  // éviter les grilles trop vides ou trop pleines (ambiguës)
  if (filled < 6 || filled > 19) return randomGrid(rng);
  return g;
}

/** Renvoie une copie avec `k` cases inversées (distracteur « presque correct »). */
function perturb(rng: RNG, g: Grid, k: number): Grid {
  const out = g.map((row) => row.slice());
  const positions = rng.sample(
    Array.from({ length: N * N }, (_, i) => i),
    k,
  );
  for (const p of positions) {
    const r = Math.floor(p / N);
    const c = p % N;
    out[r][c] = !out[r][c];
  }
  return out;
}

const ALL_OPS: GridOp[] = ['rot90', 'rot180', 'rot270', 'flipH', 'flipV'];

// Transposées (symétries diagonales) — incluses dans l'« orbite » à éviter pour les distracteurs.
function transpose(g: Grid): Grid {
  const out = empty();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) out[r][c] = g[c][r];
  return out;
}
function antiTranspose(g: Grid): Grid {
  const out = empty();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) out[r][c] = g[N - 1 - c][N - 1 - r];
  return out;
}

/** Les 8 transformations du groupe diédral (rotations + symétries) de la grille. */
export function allTransforms(base: Grid): Grid[] {
  const all = [
    base,
    applyOp(base, 'rot90'),
    applyOp(base, 'rot180'),
    applyOp(base, 'rot270'),
    applyOp(base, 'flipH'),
    applyOp(base, 'flipV'),
    transpose(base),
    antiTranspose(base),
  ];
  const out: Grid[] = [];
  for (const g of all) if (!out.some((x) => gridsEqual(x, g))) out.push(g);
  return out;
}

/**
 * Question de rotation/symétrie d'un damier 5×5.
 * Comme dans le test réel, l'opération n'est PAS indiquée : une seule proposition est une
 * vraie transformation (rotation/symétrie) de la figure ; les autres en diffèrent d'une ou
 * deux cases. Une difficulté supplémentaire (étirement, damier plus long que large) peut
 * s'ajouter.
 */
export function generateSpatialRotation(rng: RNG): Question {
  // Base + opération qui change réellement la grille.
  let base = randomGrid(rng);
  let op = rng.pick(ALL_OPS);
  for (let t = 0; t < 16 && gridsEqual(applyOp(base, op), base); t++) {
    base = randomGrid(rng);
    op = rng.pick(ALL_OPS);
  }
  const correct = applyOp(base, op);

  // Orbite (toutes les transformations valides) : aucun distracteur ne doit y figurer.
  const orbit = allTransforms(base);
  const inOrbit = (g: Grid) => orbit.some((o) => gridsEqual(o, g));

  // Distracteurs = quasi-transformations (1–2 cases d'écart), donc INVALIDES.
  const candidates: Grid[] = [];
  const pushIfNew = (g: Grid) => {
    if (inOrbit(g) || gridsEqual(g, correct)) return;
    if (candidates.some((x) => gridsEqual(x, g))) return;
    candidates.push(g);
  };
  let guard = 0;
  while (candidates.length < 4 && guard++ < 300) {
    const seed = rng.pick([correct, ...orbit]);
    pushIfNew(perturb(rng, seed, rng.int(1, 2)));
  }
  const distractors = candidates.slice(0, 4);

  // Difficulté supplémentaire : étirement des propositions (~30 %).
  const stretch: 'wide' | undefined = rng.chance(0.3) ? 'wide' : undefined;
  const mk = (g: Grid): Choice => ({
    id: uid('s'),
    visual: { kind: 'grid', cells: g, ...(stretch ? { stretch } : {}) } as GridVisual,
  });
  const correctChoice = mk(correct);
  const choices = rng.shuffle([correctChoice, ...distractors.map(mk)]);

  // L'opération n'est pas indiquée, et l'étirement éventuel n'est pas annoncé non plus :
  // au joueur de le repérer.
  const promptText = 'Parmi les propositions, laquelle correspond à une rotation ou une symétrie de la figure de gauche ?';

  return {
    id: uid('sp'),
    type: 'spatial',
    promptText,
    promptVisual: { kind: 'grid', cells: base },
    choices,
    correct: [correctChoice.id],
    explanation:
      `Une seule proposition est une transformation exacte de la figure : ${OP_LABEL[op]}` +
      `${stretch ? ', suivie d’un étirement' : ''}. Les autres diffèrent d’une ou deux cases.`,
  };
}

/**
 * Génère une question spatiale, en alternant trois familles :
 * rotation/symétrie de damier, comptage de faces d'un solide, et patron de cube.
 */
export function generateSpatial(rng: RNG): Question {
  const r = rng.next();
  if (r < 0.45) return generateSpatialRotation(rng);
  if (r < 0.72) return generatePatron(rng);
  return generateSolidFaces(rng);
}
