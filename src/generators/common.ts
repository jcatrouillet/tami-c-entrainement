import type { Choice } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';

/**
 * Construit une liste de propositions à partir d'une bonne réponse (texte) et de
 * distracteurs (textes). Mélange l'ordre et renvoie l'id correct.
 * Élimine les distracteurs en double ou égaux à la bonne réponse.
 */
export function buildTextChoices(
  rng: RNG,
  correctText: string,
  distractors: string[],
): { choices: Choice[]; correctId: string } {
  const seen = new Set([correctText]);
  const cleaned: string[] = [];
  for (const d of distractors) {
    if (!seen.has(d)) {
      seen.add(d);
      cleaned.push(d);
    }
  }
  const correctId = uid('c');
  const correct: Choice = { id: correctId, text: correctText };
  const others: Choice[] = cleaned.map((t) => ({ id: uid('c'), text: t }));
  const choices = rng.shuffle([correct, ...others]);
  return { choices, correctId };
}

/** Lettre d'affichage (A, B, C…) pour l'index d'un choix. */
export function letter(i: number): string {
  return String.fromCharCode(65 + i);
}
