import type { Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { buildTextChoices } from './common';
import { SYNONYMES } from '../data/francais-synonymes';
import { ANTONYMES } from '../data/francais-antonymes';
import { INTRUS } from '../data/francais-intrus';

function synonymeQuestion(rng: RNG, item: (typeof SYNONYMES)[number]): Question {
  const { choices, correctId } = buildTextChoices(rng, item.bonne, item.distracteurs);
  return {
    id: uid('fr'),
    type: 'francais',
    promptText: `Quel est le synonyme de « ${item.mot} » ?`,
    choices,
    correct: [correctId],
    explanation: `« ${item.mot} » a pour synonyme « ${item.bonne} ».`,
  };
}

function antonymeQuestion(rng: RNG, item: (typeof ANTONYMES)[number]): Question {
  const { choices, correctId } = buildTextChoices(rng, item.bonne, item.distracteurs);
  return {
    id: uid('fr'),
    type: 'francais',
    promptText: `Quel est le contraire de « ${item.mot} » ?`,
    choices,
    correct: [correctId],
    explanation: `Le contraire de « ${item.mot} » est « ${item.bonne} ».`,
  };
}

function intrusQuestion(rng: RNG, item: (typeof INTRUS)[number]): Question {
  const membres = rng.sample(item.membres, 3);
  const { choices, correctId } = buildTextChoices(rng, item.intrus, membres);
  return {
    id: uid('fr'),
    type: 'francais',
    promptText: 'Quel est l’intrus ?',
    choices,
    correct: [correctId],
    explanation: `« ${item.intrus} » est l’intrus : les autres sont ${item.theme}.`,
  };
}

/**
 * Génère une série de questions de français (synonymes / antonymes / intrus),
 * sans répéter un même item dans la série.
 */
export function generateFrancaisBatch(rng: RNG, count: number): Question[] {
  const syn = rng.shuffle(SYNONYMES);
  const ant = rng.shuffle(ANTONYMES);
  const intr = rng.shuffle(INTRUS);
  let si = 0;
  let ai = 0;
  let ii = 0;
  const questions: Question[] = [];
  for (let k = 0; k < count; k++) {
    // répartition équilibrée ~40 % syn, 35 % ant, 25 % intrus
    const r = rng.next();
    let q: Question;
    if (r < 0.4 && si < syn.length) {
      q = synonymeQuestion(rng, syn[si++]);
    } else if (r < 0.75 && ai < ant.length) {
      q = antonymeQuestion(rng, ant[ai++]);
    } else if (ii < intr.length) {
      q = intrusQuestion(rng, intr[ii++]);
    } else if (si < syn.length) {
      q = synonymeQuestion(rng, syn[si++]);
    } else if (ai < ant.length) {
      q = antonymeQuestion(rng, ant[ai++]);
    } else {
      // recyclage si l'on dépasse les banques (séries très longues)
      q = synonymeQuestion(rng, rng.pick(SYNONYMES));
    }
    questions.push(q);
  }
  return questions;
}

/** Une seule question de français (utilisé hors série). */
export function generateFrancais(rng: RNG): Question {
  return generateFrancaisBatch(rng, 1)[0];
}
