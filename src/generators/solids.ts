import type { Question, SolidVisual } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { buildTextChoices } from './common';

type Cell = { x: number; y: number; z: number };
const keyOf = (c: Cell) => `${c.x},${c.y},${c.z}`;
const NEIGHBORS: Cell[] = [
  { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
  { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 },
];

const H_DIRS: Cell[] = [
  { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 },
];

function normalize(cells: Cell[]): Cell[] {
  const minX = Math.min(...cells.map((c) => c.x));
  const minY = Math.min(...cells.map((c) => c.y));
  const minZ = Math.min(...cells.map((c) => c.z));
  return cells.map((c) => ({ x: c.x - minX, y: c.y - minY, z: c.z - minZ }));
}

/** Empreinte au sol : polyomino plat connexe de `n` cellules (z = 0). */
function buildFootprint(rng: RNG, n: number): Cell[] {
  const cells: Cell[] = [{ x: 0, y: 0, z: 0 }];
  const set = new Set([keyOf(cells[0])]);
  let guard = 0;
  while (cells.length < n && guard++ < 500) {
    const base = rng.pick(cells);
    const dir = rng.pick(H_DIRS);
    const next = { x: base.x + dir.x, y: base.y + dir.y, z: 0 };
    const k = keyOf(next);
    if (set.has(k)) continue;
    set.add(k);
    cells.push(next);
  }
  return cells;
}

/**
 * Un cube (x,y,z) est entièrement masqué en vue isométrique par un cube en (x+1,y+1,z+1).
 * On rejette tout solide contenant un cube caché, pour que le décompte reste possible.
 */
export function hasHiddenCube(cells: { x: number; y: number; z: number }[]): boolean {
  const set = new Set(cells.map(keyOf));
  return cells.some((c) => set.has(keyOf({ x: c.x + 1, y: c.y + 1, z: c.z + 1 })));
}

/**
 * Construit un solide 3D (empreinte au sol + colonnes de 1 à 2 cubes) dont AUCUN cube
 * n'est masqué : toutes les colonnes hautes se retrouvent vers l'arrière, donc visibles.
 */
function buildPolycube(rng: RNG): Cell[] {
  for (let attempt = 0; attempt < 60; attempt++) {
    const footprint = buildFootprint(rng, rng.int(3, 5));
    const cells: Cell[] = [];
    for (const f of footprint) {
      const h = rng.pick([1, 1, 2]); // surtout 1 cube de haut, parfois 2 (relief 3D)
      for (let z = 0; z < h; z++) cells.push({ x: f.x, y: f.y, z });
    }
    if (cells.length < 4 || cells.length > 9) continue;
    if (!hasHiddenCube(cells)) return normalize(cells);
  }
  return normalize(buildFootprint(rng, rng.int(4, 7))); // repli : solide plat
}

/** Nombre de faces exposées (faces de cubes non collées à un voisin). */
export function countExposedFaces(cells: Cell[]): number {
  const set = new Set(cells.map(keyOf));
  let exposed = 0;
  for (const c of cells) {
    for (const d of NEIGHBORS) {
      if (!set.has(keyOf({ x: c.x + d.x, y: c.y + d.y, z: c.z + d.z }))) exposed++;
    }
  }
  return exposed;
}

/** Génère une question « combien de faces possède ce solide ? ». */
export function generateSolidFaces(rng: RNG): Question {
  const cells = buildPolycube(rng);
  const answer = countExposedFaces(cells);

  // distracteurs : valeurs paires proches, plausibles
  const offsets = rng.shuffle([-4, -2, 2, 4, 6, -6]);
  const distractors: string[] = [];
  for (const o of offsets) {
    const v = answer + o;
    if (v > 0 && v !== answer && !distractors.includes(String(v))) distractors.push(String(v));
    if (distractors.length >= 4) break;
  }

  const { choices, correctId } = buildTextChoices(rng, String(answer), distractors);
  return {
    id: uid('so'),
    type: 'spatial',
    promptText: 'Combien de faces possède ce solide ? (chaque petit carré visible ou caché compte pour une face)',
    promptVisual: { kind: 'solid', cubes: cells } as SolidVisual,
    choices,
    correct: [correctId],
    explanation: `Le solide est composé de ${cells.length} cubes ; en comptant toutes les faces non collées à un voisin (dessus, dessous et côtés), on obtient ${answer} faces.`,
  };
}
