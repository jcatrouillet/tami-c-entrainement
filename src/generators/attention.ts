import type { Choice, Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { letter } from './common';

// Alphabet sans caractères trop ambigus retirés ? On garde un mélange réaliste.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomString(rng: RNG, len: number): string {
  let s = '';
  for (let i = 0; i < len; i++) s += rng.pick(ALPHABET.split(''));
  return s;
}

/** Mute un caractère de `s` à une position aléatoire (résultat ≠ s). */
function mutate(rng: RNG, s: string): string {
  const pos = rng.int(0, s.length - 1);
  let c = rng.pick(ALPHABET.split(''));
  while (c === s[pos]) c = rng.pick(ALPHABET.split(''));
  return s.slice(0, pos) + c + s.slice(pos + 1);
}

/**
 * Génère une question d'attention : 4 suites (A–D) + option « Toutes identiques ».
 * `difficulty` allonge les chaînes et réduit la part de « toutes identiques ».
 */
export function generateAttention(rng: RNG, difficulty = 0.5): Question {
  const len = difficulty > 0.66 ? rng.int(7, 9) : difficulty > 0.33 ? rng.int(6, 8) : rng.int(5, 7);
  const base = randomString(rng, len);
  const allSame = rng.next() < 0.18; // ~18 % du temps : toutes identiques

  const rows = [base, base, base, base];
  let correctRowIndex = -1;
  if (!allSame) {
    correctRowIndex = rng.int(0, 3);
    rows[correctRowIndex] = mutate(rng, base);
  }

  const rowChoices: Choice[] = rows.map((text) => ({ id: uid('a'), text }));
  const allSameChoice: Choice = { id: uid('a'), text: 'Toutes identiques' };
  const choices = [...rowChoices, allSameChoice];

  const correctId = allSame ? allSameChoice.id : rowChoices[correctRowIndex].id;

  // Explication
  const explanation = allSame
    ? 'Les quatre suites sont rigoureusement identiques.'
    : `La suite ${letter(correctRowIndex)} diffère : « ${rows[correctRowIndex]} » au lieu de « ${base} ».`;

  return {
    id: uid('at'),
    type: 'attention',
    promptText: 'Quelle suite est différente des autres ? (ou « Toutes identiques »)',
    choices,
    correct: [correctId],
    explanation,
  };
}
