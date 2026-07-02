import type { Choice, DecoCubeVisual, DecoShape, DecoStyle, FaceDeco, Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';

const SHAPES: DecoShape[] = ['triangle', 'arrow', 'flag', 'semicircle', 'ell', 'chevron', 'tee'];
const STYLES: DecoStyle[] = ['outline', 'dashed', 'filled'];
const GROW_STEP = 0.13;
const MAX_SCALE = 1.15; // la forme grandit mais reste dans la face (ne cache pas le cube)
const FILL_STEP = 0.25;
const MIN_SIDES = 3;
const MAX_SIDES = 6; // au-delà de l'hexagone deux polygones sont indiscernables
const MAX_PIPS = 7; // le rendu plafonne à 7 pastilles : au-delà, deux comptes seraient identiques

type Layout = 'linear4' | 'linear6' | 'row' | 'col' | 'matrix3';
type OpKind = 'rotate' | 'grow' | 'fill' | 'complete' | 'count' | 'style' | 'combine' | 'move';

interface Op {
  kind: OpKind;
  rotK: number; // pour 'rotate' constante
  rotMode: 'const' | 'accel'; // 'accel' = +90, puis +180, puis +270 (la rotation augmente)
  moveK: number; // pour 'move' constant : nombre de cases par étape
  moveMode: 'const' | 'accel'; // 'accel' = +1, puis +2, puis +3 cases
  countMode: 'const' | 'accel'; // 'count' : +1 à chaque étape, ou +1, +2, +3…
  sidesDir: 'up' | 'down'; // 'complete' : un côté de plus (up) ou de moins (down)
  styleMode: 'cycle' | 'toggle'; // pour 'style'
}

// Dispositions où une progression « accélérée » reste lisible (≥ 2 applications visibles,
// incréments bornés). Pour la rotation : incréments ≤ 270°.
const ACCEL_LAYOUTS: Layout[] = ['linear4', 'matrix3'];

// Anneau de 8 cases sur le pourtour de la face (sens horaire, depuis le coin haut-gauche).
const RING: [number, number][] = [
  [0.22, 0.22], [0.5, 0.22], [0.78, 0.22], [0.78, 0.5],
  [0.78, 0.78], [0.5, 0.78], [0.22, 0.78], [0.22, 0.5],
];
const ringIndex = (p: number) => ((p % RING.length) + RING.length) % RING.length;

// Opérations disponibles selon la disposition (contraintes de lisibilité / déductibilité).
const OPS_BY_LAYOUT: Record<Layout, OpKind[]> = {
  linear4: ['rotate', 'grow', 'fill', 'complete', 'count', 'style', 'move'],
  linear6: ['rotate', 'grow', 'count', 'style', 'move'], // fill/complete dépasseraient les bornes
  row: ['rotate', 'grow', 'fill', 'complete', 'count', 'move'], // style ambigu en une seule application
  col: ['rotate', 'grow', 'fill', 'complete', 'count', 'move'],
  // grille 3 colonnes : la 3ᵉ colonne découle des 2 premières (progression OU combinaison)
  matrix3: ['rotate', 'grow', 'fill', 'complete', 'count', 'style', 'combine', 'move'],
};

const norm = (a: number) => ((a % 360) + 360) % 360;
const nextStyle = (s: DecoStyle): DecoStyle => STYLES[(STYLES.indexOf(s) + 1) % STYLES.length];
const toggleStyle = (s: DecoStyle): DecoStyle => (s === 'filled' ? 'outline' : 'filled');
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function makeOp(rng: RNG, kind: OpKind, layout: Layout): Op {
  const canAccel = ACCEL_LAYOUTS.includes(layout);
  // rotation / déplacement accélérés seulement là où la progression est visible
  const rotMode: 'const' | 'accel' = kind === 'rotate' && canAccel && rng.chance(0.6) ? 'accel' : 'const';
  const moveMode: 'const' | 'accel' = kind === 'move' && canAccel && rng.chance(0.6) ? 'accel' : 'const';
  const countMode: 'const' | 'accel' = kind === 'count' && canAccel && rng.chance(0.5) ? 'accel' : 'const';
  const sidesDir: 'up' | 'down' = kind === 'complete' && rng.chance(0.5) ? 'down' : 'up';
  // période 3 (cycle) si assez de cubes pour montrer la répétition (6 cubes), sinon période 2
  return {
    kind,
    rotK: rng.pick([90, 180, 270]),
    rotMode,
    moveK: rng.pick([1, 2]),
    moveMode,
    countMode,
    sidesDir,
    styleMode: layout === 'linear6' || layout === 'matrix3' ? 'cycle' : 'toggle',
  };
}

/** État initial d'une face cohérent avec son opération et le nombre d'applications. */
function initFace(rng: RNG, shape: DecoShape, op: Op, apps: number): FaceDeco {
  const base: FaceDeco = {
    mode: 'shape',
    style: rng.pick(['outline', 'filled']),
    frame: rng.chance(0.35),
    angle: rng.pick([0, 90, 180, 270]),
    scale: 1,
    shape,
    sides: 4,
    count: 1,
    fillFrac: 1,
  };
  switch (op.kind) {
    case 'rotate':
      return base;
    case 'grow':
      // contour (jamais rempli) pour qu'une forme agrandie ne masque pas le cube
      return { ...base, frame: false, style: 'outline', scale: 0.45 };
    case 'fill': {
      // départ tel que start + apps·¼ ≤ 1
      const opts = [0.25, 0.5, 0.75].filter((v) => v + apps * FILL_STEP <= 1 + 1e-9);
      const start = opts.length ? rng.pick(opts) : FILL_STEP;
      return { ...base, mode: 'fill', angle: 0, scale: 1, style: 'outline', fillFrac: start };
    }
    case 'complete': {
      // 'up' part bas (gagne des côtés), 'down' part haut (en perd) ; reste dans 3..6
      const opts =
        op.sidesDir === 'up'
          ? [3, 4, 5].filter((s) => s + apps <= MAX_SIDES)
          : [4, 5, 6].filter((s) => s - apps >= MIN_SIDES);
      const sides = opts.length ? rng.pick(opts) : op.sidesDir === 'up' ? 3 : 6;
      return { ...base, mode: 'polygon', angle: rng.pick([0, 90]), scale: 0.95, sides, style: 'outline' };
    }
    case 'count': {
      // accroissement total : apps (constant) ou 1+2+…+apps (accéléré)
      const maxInc = op.countMode === 'accel' ? (apps * (apps + 1)) / 2 : apps;
      const opts = [1, 2, 3, 4, 5].filter((n) => n + maxInc <= MAX_PIPS);
      const count = opts.length ? rng.pick(opts) : 1;
      return { ...base, mode: 'pips', frame: false, style: 'filled', count };
    }
    case 'style': {
      const style = op.styleMode === 'toggle' ? rng.pick(['outline', 'filled'] as const) : rng.pick(STYLES);
      return { ...base, style };
    }
    case 'move':
      // petit marqueur plein qui se déplace sur l'anneau du pourtour
      return { ...base, mode: 'move', style: 'filled', frame: rng.chance(0.5), pos: rng.int(0, RING.length - 1) };
    case 'combine':
      return base; // géré séparément (colonnes), jamais via init/apply
  }
}

/** Une application de l'opération sur une face. `step` = numéro de transition (0,1,2…). */
function applyOp(f: FaceDeco, op: Op, step = 0): FaceDeco {
  switch (op.kind) {
    case 'rotate': {
      const inc = op.rotMode === 'accel' ? 90 * (step + 1) : op.rotK; // accel : +90, +180, +270…
      return { ...f, angle: norm(f.angle + inc) };
    }
    case 'grow':
      return { ...f, scale: clamp(f.scale + GROW_STEP, 0.3, MAX_SCALE) };
    case 'fill':
      return { ...f, fillFrac: clamp((f.fillFrac ?? 0) + FILL_STEP, 0, 1) };
    case 'complete':
      return { ...f, sides: clamp(f.sides + (op.sidesDir === 'down' ? -1 : 1), MIN_SIDES, MAX_SIDES) };
    case 'count': {
      const inc = op.countMode === 'accel' ? step + 1 : 1; // accel : +1, +2, +3…
      return { ...f, count: clamp(f.count + inc, 1, MAX_PIPS) };
    }
    case 'style':
      return { ...f, style: op.styleMode === 'cycle' ? nextStyle(f.style) : toggleStyle(f.style) };
    case 'move': {
      const inc = op.moveMode === 'accel' ? step + 1 : op.moveK; // accel : +1, +2, +3 cases
      return { ...f, pos: ringIndex((f.pos ?? 0) + inc) };
    }
    case 'combine':
      return f; // géré séparément
  }
}

// --- Combinaison (grille 3 colonnes) : col3 = forme de col1 contenant celle de col2 ---
const baseFilled = (shape: DecoShape, scale: number): FaceDeco => ({
  mode: 'shape',
  style: 'filled',
  frame: false,
  angle: 0,
  scale,
  shape,
  sides: 4,
  count: 1,
  fillFrac: 1,
});
const combo = (outer: DecoShape, inner: DecoShape): FaceDeco => ({
  ...baseFilled(outer, 1),
  style: 'outline',
  inner,
});

/** Les colonnes d'UNE ligne pour une face : progression (init → apply…) ou combinaison. */
function buildColumns(rng: RNG, shape: DecoShape, op: Op, apps: number): FaceDeco[] {
  if (op.kind === 'combine') {
    const a = rng.pick(SHAPES);
    const b = rng.pick(SHAPES.filter((s) => s !== a));
    return [baseFilled(a, 1), baseFilled(b, 0.55), combo(a, b)];
  }
  const cols = [initFace(rng, shape, op, apps)];
  for (let i = 0; i < apps; i++) cols.push(applyOp(cols[i], op, i));
  return cols;
}

type Ops = { top: Op; left: Op; right: Op };

const initCube = (rng: RNG, shapes: DecoShape[], ops: Ops, apps: number): DecoCubeVisual => ({
  kind: 'deco-cube',
  top: initFace(rng, shapes[0], ops.top, apps),
  left: initFace(rng, shapes[1], ops.left, apps),
  right: initFace(rng, shapes[2], ops.right, apps),
});

const applyCube = (c: DecoCubeVisual, ops: Ops, step = 0): DecoCubeVisual => ({
  kind: 'deco-cube',
  top: applyOp(c.top, ops.top, step),
  left: applyOp(c.left, ops.left, step),
  right: applyOp(c.right, ops.right, step),
});

const faceKey = (f: FaceDeco) =>
  `${f.mode}:${f.shape}:${f.angle}:${f.style}:${f.frame ? 1 : 0}:${f.scale.toFixed(2)}:${f.sides}:${f.count}:${(f.fillFrac ?? 1).toFixed(2)}:${f.inner ?? '-'}:${f.pos ?? '-'}`;
const cubeKey = (c: DecoCubeVisual) => `${faceKey(c.top)}|${faceKey(c.left)}|${faceKey(c.right)}`;
const cubeChoice = (c: DecoCubeVisual): Choice => ({ id: uid('h'), visual: c });

function opLabel(op: Op): string {
  switch (op.kind) {
    case 'rotate':
      return op.rotMode === 'accel'
        ? 'rotation horaire de 90°, puis 180°, puis 270° (la rotation augmente de 90°)'
        : `rotation horaire de ${op.rotK}°`;
    case 'grow':
      return 'la forme grandit';
    case 'fill':
      return 'la forme se remplit par quarts (de bas en haut)';
    case 'complete':
      return op.sidesDir === 'down'
        ? 'la forme se simplifie : un côté de moins'
        : 'la forme se complète : un côté de plus';
    case 'count':
      return op.countMode === 'accel'
        ? 'le nombre de pastilles augmente de plus en plus (1, puis 2, puis 3…)'
        : 'une pastille de plus';
    case 'style':
      return op.styleMode === 'cycle'
        ? 'le contour évolue (vide → pointillés → plein)'
        : 'la forme alterne entre vide et pleine';
    case 'move':
      return op.moveMode === 'accel'
        ? 'la forme se déplace de plus en plus sur le pourtour (1 case, puis 2, puis 3…)'
        : `la forme se déplace de ${op.moveK} case${op.moveK > 1 ? 's' : ''} sur le pourtour (sens horaire)`;
    case 'combine':
      return 'la forme de la colonne 1 contient celle de la colonne 2 (couleur inversée)';
  }
}

function faceDesc(op: Op, layout: Layout): string {
  // combinaison et progressions accélérées se décrivent déjà entièrement : pas de suffixe
  if (
    op.kind === 'combine' ||
    (op.kind === 'rotate' && op.rotMode === 'accel') ||
    (op.kind === 'move' && op.moveMode === 'accel') ||
    (op.kind === 'count' && op.countMode === 'accel')
  )
    return opLabel(op);
  const suffix =
    layout === 'linear4' || layout === 'linear6'
      ? ' à chaque étape'
      : layout === 'matrix3'
        ? ' (de colonne en colonne)'
        : '';
  return opLabel(op) + suffix;
}

function explain(ops: Ops, layout: Layout): string {
  const note =
    layout === 'row'
      ? 'Règle déduite de la 1ʳᵉ ligne, à appliquer à la 2ᵉ ligne. '
      : layout === 'col'
        ? 'Règle déduite de la 1ʳᵉ colonne, à appliquer à la 2ᵉ colonne. '
        : layout === 'matrix3'
          ? 'Sur chaque face, la 3ᵉ colonne découle des 2 premières (règle montrée par la 1ʳᵉ ligne). '
          : '';
  return (
    `${note}Face supérieure : ${faceDesc(ops.top, layout)}. ` +
    `Face avant-gauche : ${faceDesc(ops.left, layout)}. ` +
    `Face droite : ${faceDesc(ops.right, layout)}.`
  );
}

/**
 * Génère une question « suite/grille de cubes ». Chaque face visible suit SA PROPRE
 * opération (les 3 faces sont toujours différentes), parmi : rotation, croissance,
 * remplissage progressif, complétion d'un polygone, comptage de pastilles, ou contour.
 * Disposition : suite linéaire (2×2 / 3×2), ou grille « matricielle » où la règle est
 * montrée sur la 1ʳᵉ ligne (ou colonne) et appliquée à la 2ᵉ.
 */
export function generateCubesHard(rng: RNG): Question {
  const layout = rng.pick(['linear4', 'linear4', 'linear6', 'row', 'col', 'matrix3', 'matrix3'] as Layout[]);
  const shapes = rng.sample(SHAPES, 3);

  // 3 opérations DISTINCTES (une par face).
  const kinds = rng.sample(OPS_BY_LAYOUT[layout], 3);
  const ops: Ops = {
    top: makeOp(rng, kinds[0], layout),
    left: makeOp(rng, kinds[1], layout),
    right: makeOp(rng, kinds[2], layout),
  };

  let cubes: DecoCubeVisual[];
  let hiddenIndex: number;
  let cols: number;
  let promptText: string;

  if (layout === 'linear4' || layout === 'linear6') {
    const len = layout === 'linear4' ? 4 : 6;
    cubes = [initCube(rng, shapes, ops, len - 1)];
    for (let i = 0; i < len - 1; i++) cubes.push(applyCube(cubes[i], ops, i));
    hiddenIndex = len - 1;
    cols = 2;
    promptText = 'Quel cube compléterait au mieux cette suite ?';
  } else if (layout === 'matrix3') {
    // grille 3 colonnes × 2 lignes ; chaque face : col3 découle de col1 & col2.
    const apps = 2;
    const rowsByFace = {
      top: [buildColumns(rng, shapes[0], ops.top, apps), buildColumns(rng, shapes[0], ops.top, apps)],
      left: [buildColumns(rng, shapes[1], ops.left, apps), buildColumns(rng, shapes[1], ops.left, apps)],
      right: [buildColumns(rng, shapes[2], ops.right, apps), buildColumns(rng, shapes[2], ops.right, apps)],
    };
    cubes = [];
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 3; c++)
        cubes.push({ kind: 'deco-cube', top: rowsByFace.top[r][c], left: rowsByFace.left[r][c], right: rowsByFace.right[r][c] });
    hiddenIndex = 5;
    cols = 3;
    promptText = 'Quel cube complète la grille ?';
  } else {
    // Deux départs indépendants, même règle.
    const s1 = initCube(rng, shapes, ops, 1);
    const s2 = initCube(rng, shapes, ops, 1);
    if (layout === 'row') {
      // ligne 1 : A → B(=appliqué) ; ligne 2 : C → D(=réponse)
      cubes = [s1, applyCube(s1, ops), s2, applyCube(s2, ops)];
    } else {
      // colonnes : A,B en haut ; C=appliqué(A), D=appliqué(B)=réponse
      cubes = [s1, s2, applyCube(s1, ops), applyCube(s2, ops)];
    }
    hiddenIndex = 3;
    cols = 2;
    promptText = 'Quel cube complète la grille ?';
  }

  const correct = cubes[hiddenIndex];

  // Distracteurs : on dérègle l'attribut piloté par l'opération, de façon perceptible.
  const candidates: DecoCubeVisual[] = [];
  const pushIfNew = (c: DecoCubeVisual) => {
    if (cubeKey(c) === cubeKey(correct)) return;
    if (candidates.some((x) => cubeKey(x) === cubeKey(c))) return;
    candidates.push(c);
  };
  const nudge = (f: FaceDeco, op: Op): FaceDeco => {
    const g = { ...f };
    switch (op.kind) {
      case 'rotate':
        g.angle = norm(f.angle + rng.pick([90, 180, 270]));
        break;
      case 'grow':
        g.scale = clamp(f.scale + rng.pick([-3, -2, 2, 3]) * GROW_STEP, 0.3, MAX_SCALE);
        break;
      case 'fill': {
        const opts = [0.25, 0.5, 0.75, 1].filter((v) => Math.abs(v - (f.fillFrac ?? 1)) > 0.01);
        g.fillFrac = rng.pick(opts);
        break;
      }
      case 'complete': {
        const opts = [3, 4, 5, 6].filter((s) => s !== f.sides);
        g.sides = rng.pick(opts);
        break;
      }
      case 'count':
        g.count = clamp(f.count + rng.pick([-2, -1, 1, 2]), 1, MAX_PIPS);
        break;
      case 'style': {
        const domain: DecoStyle[] = op.styleMode === 'toggle' ? ['outline', 'filled'] : STYLES;
        const alt = domain.filter((s) => s !== f.style);
        g.style = rng.pick(alt.length ? alt : STYLES.filter((s) => s !== f.style));
        break;
      }
      case 'move': {
        // une autre case du pourtour (position perceptiblement différente)
        const cur = ringIndex(f.pos ?? 0);
        const opts = RING.map((_, i) => i).filter((i) => i !== cur);
        g.pos = rng.pick(opts);
        break;
      }
      case 'combine':
        // erreurs de combinaison plausibles
        switch (rng.int(0, 3)) {
          case 0:
            g.style = 'filled'; // a oublié d'inverser la couleur
            break;
          case 1:
            g.inner = rng.pick(SHAPES.filter((s) => s !== f.inner && s !== f.shape)); // mauvaise forme intérieure
            break;
          case 2:
            g.inner = undefined; // a oublié la colonne 2
            break;
          default:
            g.shape = rng.pick(SHAPES.filter((s) => s !== f.shape)); // mauvaise forme extérieure
            break;
        }
        break;
    }
    return g;
  };
  const perturb = (): DecoCubeVisual => {
    const faces: ('top' | 'left' | 'right')[] = ['top', 'left', 'right'];
    const targets = rng.sample(faces, rng.chance(0.6) ? 1 : 2);
    const c: DecoCubeVisual = {
      kind: 'deco-cube',
      top: { ...correct.top },
      left: { ...correct.left },
      right: { ...correct.right },
    };
    for (const t of targets) c[t] = nudge(correct[t], ops[t]);
    return c;
  };
  let guard = 0;
  while (candidates.length < 4 && guard++ < 120) pushIfNew(perturb());

  const distractors = candidates.slice(0, 4);
  const correctChoice = cubeChoice(correct);
  const choices = rng.shuffle([correctChoice, ...distractors.map(cubeChoice)]);

  return {
    id: uid('ch'),
    type: 'raisonnement',
    promptText,
    promptVisual: { kind: 'deco-sequence', cubes, hiddenIndex, cols },
    choices,
    correct: [correctChoice.id],
    explanation: explain(ops, layout),
  };
}
