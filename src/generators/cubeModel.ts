import type { CubeVisual } from '../types';

// Modèle de cube partagé : 6 faces, indices U,D,F,B,L,R.
export const U = 0, D = 1, F = 2, B = 3, L = 4, R = 5;

export type CubeState = string[]; // longueur 6 : symbole sur chaque face

export type Rot = (s: CubeState) => CubeState;

// Rotations élémentaires de 90° (permutations des faces).
export const rotY: Rot = (s) => { const n = s.slice(); n[R] = s[F]; n[B] = s[R]; n[L] = s[B]; n[F] = s[L]; return n; };
export const rotYi: Rot = (s) => { const n = s.slice(); n[F] = s[R]; n[R] = s[B]; n[B] = s[L]; n[L] = s[F]; return n; };
export const rotX: Rot = (s) => { const n = s.slice(); n[F] = s[U]; n[D] = s[F]; n[B] = s[D]; n[U] = s[B]; return n; };
export const rotXi: Rot = (s) => { const n = s.slice(); n[U] = s[F]; n[F] = s[D]; n[D] = s[B]; n[B] = s[U]; return n; };
export const rotZ: Rot = (s) => { const n = s.slice(); n[R] = s[U]; n[D] = s[R]; n[L] = s[D]; n[U] = s[L]; return n; };
export const rotZi: Rot = (s) => { const n = s.slice(); n[U] = s[R]; n[R] = s[D]; n[D] = s[L]; n[L] = s[U]; return n; };

/** Liste de rotations nommées (utilisée par les suites de cubes). */
export const ROTS: { fn: Rot; label: string }[] = [
  { fn: rotY, label: 'rotation horaire (vue de dessus)' },
  { fn: rotYi, label: 'rotation antihoraire (vue de dessus)' },
  { fn: rotX, label: 'bascule vers l’avant' },
  { fn: rotXi, label: 'bascule vers l’arrière' },
  { fn: rotZ, label: 'roulé vers la droite' },
  { fn: rotZi, label: 'roulé vers la gauche' },
];

/** Faces visibles en vue isométrique : dessus (U), avant-gauche (F), avant-droite (R). */
export function visible(s: CubeState): CubeVisual {
  return { kind: 'cube', top: s[U], left: s[F], right: s[R] };
}

export const sameVisible = (a: CubeVisual, b: CubeVisual) =>
  a.top === b.top && a.left === b.left && a.right === b.right;

/** Clé textuelle d'un triplet visible (top|left|right). */
export const tripleKey = (v: CubeVisual) => `${v.top}|${v.left}|${v.right}`;

/**
 * Les 24 orientations distinctes d'un cube, obtenues en composant les rotations
 * élémentaires (parcours en largeur jusqu'à fermeture du groupe).
 */
export function allOrientations(start: CubeState): CubeState[] {
  const seen = new Map<string, CubeState>();
  const key = (s: CubeState) => s.join('');
  const queue: CubeState[] = [start];
  seen.set(key(start), start);
  const gens = [rotX, rotY, rotZ];
  while (queue.length) {
    const cur = queue.shift()!;
    for (const g of gens) {
      const nxt = g(cur);
      const k = key(nxt);
      if (!seen.has(k)) {
        seen.set(k, nxt);
        queue.push(nxt);
      }
    }
  }
  return [...seen.values()];
}
