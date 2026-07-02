import type { Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { buildTextChoices } from './common';
import { MOTS_CODAGE } from '../data/mots-codage';

const GRID_SIZE = 12;

/** Génère un code à 4 chiffres unique. */
function makeCodes(rng: RNG, n: number): string[] {
  const set = new Set<string>();
  while (set.size < n) {
    let code = '';
    for (let i = 0; i < 4; i++) code += rng.int(0, 9);
    set.add(code);
  }
  return [...set];
}

/**
 * Génère une série de questions de codage partageant UNE grille (comme le test réel).
 * Chaque question demande le code d'un mot ; la grille est jointe via `reference`.
 */
export function generateCodageBatch(rng: RNG, count: number): Question[] {
  const words = rng.sample(MOTS_CODAGE, GRID_SIZE);
  const codes = makeCodes(rng, GRID_SIZE);
  const entries = words.map((word, i) => ({ word, code: codes[i] }));
  const reference = { kind: 'coding-grid' as const, entries };

  const questions: Question[] = [];
  for (let i = 0; i < count; i++) {
    const idx = rng.int(0, GRID_SIZE - 1);
    const target = entries[idx];
    // distracteurs : 4 autres codes de la grille (plus crédibles que des codes au hasard)
    const others = entries.filter((_, j) => j !== idx).map((e) => e.code);
    const distractors = rng.sample(others, 4);
    const { choices, correctId } = buildTextChoices(rng, target.code, distractors);
    questions.push({
      id: uid('co'),
      type: 'codage',
      promptText: `Quel est le code associé à « ${target.word} » ?`,
      reference,
      choices,
      correct: [correctId],
      explanation: `Dans la grille, ${target.word} = ${target.code}.`,
    });
  }
  return questions;
}
