import type { Question, TestType } from '../types';
import { makeRng, randomSeed } from './rng';
import { generateArithmetique } from './arithmetique';
import { generateAttention } from './attention';
import { generateCodageBatch } from './codage';
import { generateFrancaisBatch } from './francais';
import { generateSpatial } from './spatial';
import { generateCubesHard } from './cubesHard';
import { generateLogique } from './logique';

export { makeRng, randomSeed } from './rng';

/**
 * Génère une série complète de `count` questions pour un test donné.
 * La graine permet de rejouer exactement la même série (tests, partage).
 */
export function generateQuestions(test: TestType, count: number, seed = randomSeed()): Question[] {
  const rng = makeRng(seed);
  switch (test) {
    case 'francais':
      return generateFrancaisBatch(rng, count);
    case 'codage':
      return generateCodageBatch(rng, count);
    case 'arithmetique': {
      const out: Question[] = [];
      for (let i = 0; i < count; i++) out.push(generateArithmetique(rng, count > 1 ? i / (count - 1) : 0.5));
      return out;
    }
    case 'attention': {
      const out: Question[] = [];
      for (let i = 0; i < count; i++) out.push(generateAttention(rng, count > 1 ? i / (count - 1) : 0.5));
      return out;
    }
    case 'spatial': {
      const out: Question[] = [];
      for (let i = 0; i < count; i++) out.push(generateSpatial(rng));
      return out;
    }
    case 'raisonnement': {
      const out: Question[] = [];
      for (let i = 0; i < count; i++) out.push(generateCubesHard(rng));
      return out;
    }
    case 'logique': {
      const out: Question[] = [];
      for (let i = 0; i < count; i++) out.push(generateLogique(rng));
      return out;
    }
  }
}
