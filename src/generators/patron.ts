import type { Choice, CubeVisual, NetVisual, Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { type CubeState, U, D, F, B, L, R, visible, allOrientations, tripleKey } from './cubeModel';

const GLYPHS = ['●', '▲', '■', '◆', '★', '✚', '♦', '◑'];

const cubeChoice = (v: CubeVisual): Choice => ({ id: uid('p'), visual: v });

/**
 * Génère une question « patron de cube » : un cube déplié (croix) avec un symbole par
 * face ; il faut choisir le cube 3D correct. Les distracteurs sont des assemblages
 * IMPOSSIBLES (vérifiés contre les 24 orientations réelles du cube).
 */
export function generatePatron(rng: RNG): Question {
  const s = rng.sample(GLYPHS, 6);
  // state indexé par U,D,F,B,L,R
  const state: CubeState = [];
  state[U] = s[0];
  state[D] = s[1];
  state[F] = s[2];
  state[B] = s[3];
  state[L] = s[4];
  state[R] = s[5];

  // Patron en croix : chaque face à sa position de pliage.
  const net: NetVisual = {
    kind: 'net',
    cells: [
      { col: 1, row: 0, symbol: state[U] },
      { col: 0, row: 1, symbol: state[L] },
      { col: 1, row: 1, symbol: state[F] },
      { col: 2, row: 1, symbol: state[R] },
      { col: 3, row: 1, symbol: state[B] },
      { col: 1, row: 2, symbol: state[D] },
    ],
  };

  const correct = visible(state);
  // Ensemble des triplets réellement atteignables par rotation du cube.
  const achievable = new Set(allOrientations(state).map((o) => tripleKey(visible(o))));

  const pool: CubeVisual[] = [];
  const tryPush = (top: string, left: string, right: string) => {
    if (top === left || left === right || top === right) return;
    const v: CubeVisual = { kind: 'cube', top, left, right };
    const k = tripleKey(v);
    if (achievable.has(k)) return; // serait une orientation valide -> pas un distracteur
    if (pool.some((p) => tripleKey(p) === k)) return;
    pool.push(v);
  };

  // Échanges de deux faces visibles -> assemblages en miroir, impossibles.
  tryPush(correct.left, correct.top, correct.right);
  tryPush(correct.top, correct.right, correct.left);
  tryPush(correct.right, correct.left, correct.top);
  // Distracteurs utilisant une face cachée (dos/dessous) à une position visible.
  let guard = 0;
  while (pool.length < 4 && guard++ < 200) {
    const t = rng.sample(s, 3);
    tryPush(t[0], t[1], t[2]);
  }

  const distractors = pool.slice(0, 4);
  const correctChoice = cubeChoice(correct);
  const choices = rng.shuffle([correctChoice, ...distractors.map(cubeChoice)]);

  return {
    id: uid('pa'),
    type: 'spatial',
    promptText: 'En repliant ce patron, quel cube obtient-on ?',
    promptVisual: net,
    choices,
    correct: [correctChoice.id],
    explanation: `Une fois replié, le dessus (${state[U]}), la face avant gauche (${state[F]}) et la face droite (${state[R]}) se rejoignent à un même coin — c’est le cube correct.`,
  };
}
