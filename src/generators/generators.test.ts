import { describe, it, expect } from 'vitest';
import { makeRng } from './rng';
import { generateQuestions } from './index';
import { applyOp, gridsEqual, generateSpatialRotation, allTransforms, type Grid } from './spatial';
import { countExposedFaces, hasHiddenCube } from './solids';
import { generatePatron } from './patron';
import { generateCubesHard } from './cubesHard';
import { U, D, F, B, L, R, visible, allOrientations, tripleKey, type CubeState } from './cubeModel';
import { scoreSession } from '../engine/scoring';
import type {
  AnswerState,
  CubeVisual,
  DecoCubeVisual,
  DecoSequenceVisual,
  FaceDeco,
  GridVisual,
  NetVisual,
  Question,
  SolidVisual,
} from '../types';

const SEEDS = Array.from({ length: 120 }, (_, i) => i * 7 + 1);

function gridOf(q: Question, choiceId: string): Grid {
  const c = q.choices.find((x) => x.id === choiceId)!;
  return (c.visual as GridVisual).cells;
}

describe('rng', () => {
  it('est reproductible avec une même graine', () => {
    const a = makeRng(42);
    const b = makeRng(42);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(
      Array.from({ length: 5 }, () => b.next()),
    );
  });
});

describe('transformations de grille (spatial)', () => {
  const base: Grid = [
    [true, false, false, true, false],
    [false, true, false, false, true],
    [true, false, true, false, false],
    [false, false, false, true, true],
    [true, true, false, false, false],
  ];
  it('rot90 ×4 = identité', () => {
    let g = base;
    for (let i = 0; i < 4; i++) g = applyOp(g, 'rot90');
    expect(gridsEqual(g, base)).toBe(true);
  });
  it('rot180 = rot90 ∘ rot90', () => {
    expect(gridsEqual(applyOp(base, 'rot180'), applyOp(applyOp(base, 'rot90'), 'rot90'))).toBe(true);
  });
  it('flipH et flipV sont involutifs', () => {
    expect(gridsEqual(applyOp(applyOp(base, 'flipH'), 'flipH'), base)).toBe(true);
    expect(gridsEqual(applyOp(applyOp(base, 'flipV'), 'flipV'), base)).toBe(true);
  });
});

describe('générateur spatial (rotation)', () => {
  it('UNE SEULE proposition est une transformation valide ; les distracteurs n’en sont pas', () => {
    for (const seed of SEEDS) {
      const q = generateSpatialRotation(makeRng(seed));
      expect(q.choices).toHaveLength(5);
      expect(q.correct).toHaveLength(1);
      const baseGrid = (q.promptVisual as GridVisual).cells;
      const orbit = allTransforms(baseGrid); // 8 transformations possibles
      const isValid = (g: Grid) => orbit.some((o) => gridsEqual(o, g));

      // exactement un choix est une transformation valide : la bonne réponse
      const valids = q.choices.filter((c) => isValid(gridOf(q, c.id)));
      expect(valids).toHaveLength(1);
      expect(valids[0].id).toBe(q.correct[0]);

      // tous les choix sont distincts
      const grids = q.choices.map((c) => gridOf(q, c.id));
      for (let i = 0; i < grids.length; i++)
        for (let j = i + 1; j < grids.length; j++) expect(gridsEqual(grids[i], grids[j])).toBe(false);
    }
  });
});

describe('générateur cubes (suites)', () => {
  const fk = (f: FaceDeco) =>
    `${f.mode}:${f.shape}:${f.angle}:${f.style}:${f.frame ? 1 : 0}:${f.scale.toFixed(2)}:${f.sides}:${f.count}:${(f.fillFrac ?? 1).toFixed(2)}:${f.inner ?? '-'}:${f.pos ?? '-'}`;
  const ck = (c: DecoCubeVisual) => `${fk(c.top)}|${fk(c.left)}|${fk(c.right)}`;
  // Type d'opération déduit de la phrase d'explication d'une face.
  const opOf = (s: string) =>
    /contient/.test(s) ? 'combine'
      : /déplace/.test(s) ? 'move'
        : /rotation/.test(s) ? 'rotate'
          : /grandit/.test(s) ? 'grow'
            : /remplit/.test(s) ? 'fill'
              : /se complète|se simplifie/.test(s) ? 'complete'
                : /pastille/.test(s) ? 'count'
                  : /contour|alterne/.test(s) ? 'style'
                    : '?';
  it('réponse unique, cohérente avec la suite, et choix distincts', () => {
    for (const seed of SEEDS) {
      const q = generateCubesHard(makeRng(seed));
      expect(q.choices).toHaveLength(5);
      expect(q.correct).toHaveLength(1);

      // la bonne réponse correspond au cube masqué de la suite affichée
      const seq = q.promptVisual as DecoSequenceVisual;
      const hidden = seq.cubes[seq.hiddenIndex] as DecoCubeVisual;
      const correctVisual = q.choices.find((c) => c.id === q.correct[0])!.visual as DecoCubeVisual;
      expect(ck(correctVisual)).toBe(ck(hidden));

      // toutes les propositions sont distinctes
      const keys = q.choices.map((c) => ck(c.visual as DecoCubeVisual));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('les 5 propositions sont distinctes À L’ÉCRAN (selon ce qui est réellement dessiné)', () => {
    // clé « rendu » : reflète les plafonds du composant (pastilles ≤ 7, échelle ≤ 1.25…)
    const renderFk = (f: FaceDeco) =>
      [
        f.mode,
        f.shape,
        f.angle,
        f.style,
        Math.min(Math.max(f.scale, 0.2), 1.25).toFixed(2),
        Math.min(f.sides, 6),
        Math.min(f.count, 7),
        (f.fillFrac ?? 1).toFixed(2),
        f.inner ?? '-',
        f.pos ?? '-',
      ].join(':');
    const renderCk = (c: DecoCubeVisual) => [c.top, c.left, c.right].map(renderFk).join('|');
    for (const seed of SEEDS) {
      const choices = generateCubesHard(makeRng(seed)).choices;
      const keys = choices.map((c) => renderCk(c.visual as DecoCubeVisual));
      expect(new Set(keys).size).toBe(keys.length); // aucune paire visuellement identique
    }
  });

  it('polygones discernables : jamais plus de 6 côtés', () => {
    for (const seed of SEEDS) {
      const seq = generateCubesHard(makeRng(seed)).promptVisual as DecoSequenceVisual;
      for (const cube of seq.cubes) {
        for (const face of ['top', 'left', 'right'] as const) {
          if (cube[face].mode === 'polygon') expect(cube[face].sides).toBeLessThanOrEqual(6);
        }
      }
    }
  });

  it('suite de 4 cubes : aucune face ne montre 3 styles distincts (sinon non déductible)', () => {
    for (const seed of SEEDS) {
      const seq = generateCubesHard(makeRng(seed)).promptVisual as DecoSequenceVisual;
      if (seq.cubes.length !== 4) continue; // règle de périodicité réservée aux 4-cubes
      const shown = seq.cubes.slice(0, seq.hiddenIndex); // cubes visibles avant le « ? »
      for (const face of ['top', 'left', 'right'] as const) {
        const styles = new Set(shown.map((c) => c[face].style));
        // période 3 (vide/pointillés/plein) sans répétition = à deviner -> interdit ici
        expect(styles.size).toBeLessThanOrEqual(2);
      }
    }
  });

  it('les 3 faces utilisent des opérations toutes différentes', () => {
    for (const seed of SEEDS) {
      const expl = generateCubesHard(makeRng(seed)).explanation;
      const parts = expl.split(/Face (?:supérieure|avant-gauche|droite)\s*:/).slice(1);
      expect(parts).toHaveLength(3);
      const kinds = parts.map(opOf);
      expect(kinds).not.toContain('?');
      expect(new Set(kinds).size).toBe(3); // 3 opérations distinctes
    }
  });

  it('la rotation accélérée (90° → 180° → 270°) apparaît bien', () => {
    let accel = 0;
    for (const seed of SEEDS) {
      if (/la rotation augmente/.test(generateCubesHard(makeRng(seed)).explanation)) accel++;
    }
    expect(accel).toBeGreaterThan(0);
  });

  it('le déplacement (constant ET progressif) apparaît bien', () => {
    let constMove = 0;
    let accelMove = 0;
    for (const seed of SEEDS) {
      const e = generateCubesHard(makeRng(seed)).explanation;
      if (/se déplace de \d+ case/.test(e)) constMove++;
      if (/se déplace de plus en plus/.test(e)) accelMove++;
    }
    expect(constMove).toBeGreaterThan(0);
    expect(accelMove).toBeGreaterThan(0);
  });

  it('le polygone se complète ET se simplifie (plus / moins de côtés)', () => {
    let up = 0;
    let down = 0;
    for (const seed of SEEDS) {
      const e = generateCubesHard(makeRng(seed)).explanation;
      if (/se complète : un côté de plus/.test(e)) up++;
      if (/se simplifie : un côté de moins/.test(e)) down++;
    }
    expect(up).toBeGreaterThan(0);
    expect(down).toBeGreaterThan(0);
  });

  it('le comptage de pastilles (constant ET progressif) apparaît bien', () => {
    let constCount = 0;
    let accelCount = 0;
    for (const seed of SEEDS) {
      const e = generateCubesHard(makeRng(seed)).explanation;
      if (/une pastille de plus/.test(e)) constCount++;
      if (/nombre de pastilles augmente de plus en plus/.test(e)) accelCount++;
    }
    expect(constCount).toBeGreaterThan(0);
    expect(accelCount).toBeGreaterThan(0);
  });
});

describe('grille matricielle 3 colonnes (combinaison incluse)', () => {
  const fk = (f: FaceDeco) =>
    `${f.mode}:${f.shape}:${f.angle}:${f.style}:${f.scale.toFixed(2)}:${f.sides}:${f.count}:${(f.fillFrac ?? 1).toFixed(2)}:${f.inner ?? '-'}:${f.pos ?? '-'}`;
  const ck = (c: DecoCubeVisual) => [c.top, c.left, c.right].map(fk).join('|');
  it('quand une face combine, la colonne 3 = forme col1 (contour) contenant col2', () => {
    let combineSeen = 0;
    for (const seed of SEEDS) {
      const q = generateCubesHard(makeRng(seed));
      const seq = q.promptVisual as DecoSequenceVisual;
      if (seq.cols !== 3) continue; // uniquement les grilles matricielles 3×2
      expect(seq.cubes).toHaveLength(6);
      expect(seq.hiddenIndex).toBe(5);
      // la bonne réponse correspond à la case manquante (ligne 2, colonne 3)
      const correctVisual = q.choices.find((c) => c.id === q.correct[0])!.visual as DecoCubeVisual;
      expect(ck(correctVisual)).toBe(ck(seq.cubes[5]));
      // pour toute face « combinaison » : col3 = contour de col1 + forme de col2
      for (const face of ['top', 'left', 'right'] as const) {
        const c3 = seq.cubes[2][face];
        if (c3.inner) {
          combineSeen++;
          expect(c3.style).toBe('outline');
          expect(c3.shape).toBe(seq.cubes[0][face].shape);
          expect(c3.inner).toBe(seq.cubes[1][face].shape);
        }
      }
    }
    expect(combineSeen).toBeGreaterThan(0); // la combinaison apparaît bien parfois
  });
});

describe('comptage de faces (solides)', () => {
  it('compte correctement les faces exposées de solides connus', () => {
    expect(countExposedFaces([{ x: 0, y: 0, z: 0 }])).toBe(6); // 1 cube
    expect(countExposedFaces([{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }])).toBe(10); // domino
    expect(
      countExposedFaces([
        { x: 0, y: 0, z: 0 },
        { x: 1, y: 0, z: 0 },
        { x: 1, y: 1, z: 0 },
      ]),
    ).toBe(14); // tromino en L
  });

  it('la bonne réponse correspond au comptage du solide affiché', () => {
    for (const seed of SEEDS) {
      // récupère une question « faces » dans une série spatiale
      const q = generateQuestions('spatial', 30, seed).find(
        (x) => x.promptVisual?.kind === 'solid',
      );
      if (!q) continue;
      const cells = (q.promptVisual as SolidVisual).cubes;
      const expected = String(countExposedFaces(cells));
      const correctText = q.choices.find((c) => c.id === q.correct[0])!.text!;
      expect(correctText).toBe(expected);
      // toutes les propositions sont distinctes
      const texts = q.choices.map((c) => c.text);
      expect(new Set(texts).size).toBe(texts.length);
      // AUCUN cube masqué : le solide est toujours dénombrable à l'écran
      expect(hasHiddenCube(cells)).toBe(false);
    }
  });
});

describe('patron de cube', () => {
  it('la bonne réponse est pliable, les distracteurs ne le sont pas', () => {
    for (const seed of SEEDS) {
      const q = generatePatron(makeRng(seed));
      expect(q.choices).toHaveLength(5);
      expect(q.correct).toHaveLength(1);

      // reconstruit l'état du cube à partir du patron
      const net = q.promptVisual as NetVisual;
      const at = (col: number, row: number) =>
        net.cells.find((c) => c.col === col && c.row === row)!.symbol;
      const state: CubeState = [];
      state[U] = at(1, 0);
      state[L] = at(0, 1);
      state[F] = at(1, 1);
      state[R] = at(2, 1);
      state[B] = at(3, 1);
      state[D] = at(1, 2);

      const achievable = new Set(allOrientations(state).map((o) => tripleKey(visible(o))));
      for (const c of q.choices) {
        const key = tripleKey(c.visual as CubeVisual);
        if (c.id === q.correct[0]) expect(achievable.has(key)).toBe(true);
        else expect(achievable.has(key)).toBe(false);
      }
    }
  });
});

describe('générateur logique verbale', () => {
  it('génère des questions valides, 1 bonne réponse présente, choix distincts', () => {
    const qs = generateQuestions('logique', 30, 7);
    for (const q of qs) {
      expect(q.type).toBe('logique');
      expect(q.promptText.length).toBeGreaterThan(0);
      expect(q.choices.length).toBeGreaterThanOrEqual(3);
      expect(q.correct).toHaveLength(1);
      expect(q.choices.some((c) => c.id === q.correct[0])).toBe(true);
      const texts = q.choices.map((c) => c.text);
      expect(new Set(texts).size).toBe(texts.length); // pas de doublon visible
    }
  });
});

describe('générateur arithmétique (ajouts)', () => {
  it('produit parfois des priorités opératoires et des énoncés militaires', () => {
    const qs = generateQuestions('arithmetique', 80, 11);
    expect(qs.some((q) => /[()]|×|prioritaire/.test(q.promptText) || /×/.test(q.explanation))).toBe(true);
    expect(qs.some((q) => /section|compagnie|bataillon|soldats|cartouches|ration/.test(q.promptText))).toBe(true);
  });
});

describe('générateur codage', () => {
  it('codes uniques et bonne réponse cohérente avec la grille', () => {
    const qs = generateQuestions('codage', 20, 123);
    const grid = qs[0].reference!.entries;
    expect(new Set(grid.map((e) => e.code)).size).toBe(grid.length);
    for (const q of qs) {
      expect(q.choices).toHaveLength(5);
      const correctText = q.choices.find((c) => c.id === q.correct[0])!.text!;
      const word = q.promptText.match(/«\s*(.+?)\s*»/)![1];
      const entry = grid.find((e) => e.word === word)!;
      expect(correctText).toBe(entry.code);
    }
  });
});

describe('générateur attention', () => {
  it('exactement une bonne réponse, marquage cohérent', () => {
    for (const seed of SEEDS) {
      const [q] = generateQuestions('attention', 1, seed);
      expect(q.choices).toHaveLength(5); // 4 suites + « toutes identiques »
      expect(q.correct).toHaveLength(1);
      const rows = q.choices.slice(0, 4).map((c) => c.text!);
      const allSameChoiceId = q.choices[4].id;
      const uniqueRows = new Set(rows);
      if (q.correct[0] === allSameChoiceId) {
        expect(uniqueRows.size).toBe(1); // toutes identiques
      } else {
        // une suite diffère ; la bonne réponse est cette suite
        expect(uniqueRows.size).toBe(2);
      }
    }
  });
});

describe('générateur français', () => {
  it('génère des questions valides avec 1 bonne réponse', () => {
    const qs = generateQuestions('francais', 15, 9);
    for (const q of qs) {
      expect(q.choices.length).toBeGreaterThanOrEqual(3);
      expect(q.correct).toHaveLength(1);
      expect(q.choices.some((c) => c.id === q.correct[0])).toBe(true);
    }
  });
});

describe('générateur arithmétique', () => {
  it('génère des QCM avec une bonne réponse présente', () => {
    for (const seed of SEEDS) {
      const [q] = generateQuestions('arithmetique', 1, seed);
      expect(q.choices.length).toBeGreaterThanOrEqual(3);
      expect(q.choices.some((c) => c.id === q.correct[0])).toBe(true);
    }
  });
});

describe('barème (scoring)', () => {
  it('applique +1 / −0,25 / 0 et ne descend pas sous 0', () => {
    const qs = generateQuestions('arithmetique', 4, 5);
    const answers: Record<string, AnswerState> = {};
    // q0 correct, q1 faux, q2 non répondu, q3 correct
    answers[qs[0].id] = { selected: [qs[0].correct[0]], flagged: false };
    const wrong1 = qs[1].choices.find((c) => c.id !== qs[1].correct[0])!.id;
    answers[qs[1].id] = { selected: [wrong1], flagged: false };
    answers[qs[3].id] = { selected: [qs[3].correct[0]], flagged: false };

    const s = scoreSession(qs, answers);
    expect(s.correct).toBe(2);
    expect(s.wrong).toBe(1);
    expect(s.blank).toBe(1);
    // 1 + (−0.25) + 0 + 1 = 1.75
    expect(s.score).toBeCloseTo(1.75, 2);
    expect(s.maxScore).toBe(4);
  });
});
