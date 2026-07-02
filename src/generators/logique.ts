import type { Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { buildTextChoices } from './common';

const NAMES = ['Pierre', 'Marc', 'Julie', 'Thomas', 'Sophie', 'Lucas', 'Camille', 'Hugo', 'Léa', 'Antoine'];

// Hiérarchie des grades (ordre croissant), Armée de Terre.
const RANKS = [
  'soldat de 1re classe',
  'caporal',
  'caporal-chef',
  'sergent',
  'sergent-chef',
  'adjudant',
  'adjudant-chef',
  'sous-lieutenant',
  'lieutenant',
  'capitaine',
  'commandant',
  'lieutenant-colonel',
  'colonel',
];

// Suites ordonnées avec leurres (termes plausibles mais hors suite).
interface Seq {
  label: string;
  items: string[];
  lures: string[];
}
const SEQUENCES: Seq[] = [
  {
    label: 'unités militaires',
    items: ['escouade', 'section', 'compagnie', 'bataillon', 'régiment', 'brigade', 'division'],
    lures: ['peloton', 'patrouille', 'corps d’armée', 'commando'],
  },
  { label: 'grades', items: RANKS, lures: ['général', 'maréchal', 'recrue'] },
  {
    label: 'durées',
    items: ['seconde', 'minute', 'heure', 'jour', 'semaine', 'mois', 'année'],
    lures: ['siècle', 'décennie', 'instant'],
  },
  {
    label: 'longueurs',
    items: ['millimètre', 'centimètre', 'décimètre', 'mètre', 'décamètre', 'hectomètre', 'kilomètre'],
    lures: ['litre', 'gramme', 'are'],
  },
  {
    label: 'mois',
    items: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
    lures: ['lundi', 'printemps', 'semaine'],
  },
];

// Échelles ordonnées pour les analogies (croissantes).
const SCALES: { label: string; items: string[] }[] = [
  { label: 'grades', items: RANKS },
  { label: 'unités', items: SEQUENCES[0].items },
  { label: 'durées', items: SEQUENCES[2].items },
  { label: 'longueurs', items: SEQUENCES[3].items },
];

type Tpl = (rng: RNG) => { prompt: string; correct: string; distractors: string[]; explanation: string };

// 1) Ordre hiérarchique : « plus que X mais moins que Y »
const rankBetween: Tpl = (rng) => {
  const j = rng.int(0, RANKS.length - 4);
  const w = RANKS.slice(j, j + 4); // 4 grades consécutifs
  const name = rng.pick(NAMES);
  const correct = w[2];
  const pool = RANKS.filter((r) => ![w[1], w[2], w[3]].includes(r));
  const distractors = rng.sample(pool, 3);
  return {
    prompt:
      `Dans la hiérarchie de l’Armée de Terre, on a l’ordre croissant : ${w.join(', ')}. ` +
      `Si ${name} est plus gradé qu’un ${w[1]} mais moins qu’un ${w[3]}, quel grade peut-il porter ?`,
    correct,
    distractors,
    explanation: `Entre « ${w[1]} » et « ${w[3]} » (exclus), le seul grade est « ${w[2]} ».`,
  };
};

// 2) Suite logique de termes
const sequence: Tpl = (rng) => {
  const s = rng.pick(SEQUENCES);
  const shownCount = s.items.length >= 6 ? 4 : 3;
  const start = rng.int(0, s.items.length - (shownCount + 1));
  const shown = s.items.slice(start, start + shownCount);
  const correct = s.items[start + shownCount];
  const remaining = s.items.filter((x) => !shown.includes(x) && x !== correct);
  const pool = [...remaining, ...s.lures];
  const distractors = rng.sample(pool, 3);
  return {
    prompt: `Suite logique : ${shown.join(', ')}, … ?`,
    correct,
    distractors,
    explanation: `La suite suit l’ordre croissant des ${s.label} ; après « ${shown[shown.length - 1]} » vient « ${correct} ».`,
  };
};

// 3) Analogie d'ordre : A est à B ce que C est à ?
const analogy: Tpl = (rng) => {
  const s = rng.pick(SCALES);
  const i = rng.int(0, s.items.length - 2);
  let k = rng.int(0, s.items.length - 2);
  while (k === i) k = rng.int(0, s.items.length - 2);
  const A = s.items[i];
  const B = s.items[i + 1];
  const C = s.items[k];
  const correct = s.items[k + 1];
  const distractors = rng.sample(s.items.filter((x) => x !== correct && x !== C && x !== B), 3);
  return {
    prompt: `« ${A} » est à « ${B} » ce que « ${C} » est à … ?`,
    correct,
    distractors,
    explanation: `On passe à l’élément immédiatement supérieur : après « ${C} » vient « ${correct} ».`,
  };
};

// 4) Transitivité : comparaison de trois éléments
const COMPARISONS = [
  { adj: 'rapide', most: 'le plus rapide', least: 'le plus lent' },
  { adj: 'âgé', most: 'le plus âgé', least: 'le plus jeune' },
  { adj: 'grand', most: 'le plus grand', least: 'le plus petit' },
  { adj: 'lourd', most: 'le plus lourd', least: 'le plus léger' },
];
const transitivity: Tpl = (rng) => {
  const [x, y, z] = rng.sample(NAMES, 3); // ordre décroissant : x > y > z
  const c = rng.pick(COMPARISONS);
  const askMost = rng.chance(0.5);
  const correct = askMost ? x : z;
  const prompt =
    `${x} est plus ${c.adj} que ${y}. ${z} est moins ${c.adj} que ${y}. ` +
    `Qui est ${askMost ? c.most : c.least} ?`;
  return {
    prompt,
    correct,
    distractors: [askMost ? z : x, y, 'Impossible à déterminer'],
    explanation: `On en déduit l’ordre : ${x} > ${y} > ${z}. Donc ${askMost ? c.most : c.least} est ${correct}.`,
  };
};

const TEMPLATES: Tpl[] = [rankBetween, sequence, analogy, transitivity];

/** Génère une question de logique verbale (raisonnement sur énoncé). */
export function generateLogique(rng: RNG): Question {
  const t = rng.pick(TEMPLATES);
  const { prompt, correct, distractors, explanation } = t(rng);
  const { choices, correctId } = buildTextChoices(rng, correct, distractors);
  return {
    id: uid('lo'),
    type: 'logique',
    promptText: prompt,
    choices,
    correct: [correctId],
    explanation,
  };
}
