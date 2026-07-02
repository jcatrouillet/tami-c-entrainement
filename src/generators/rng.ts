// Générateur pseudo-aléatoire seedé (mulberry32) — reproductible pour les tests.

export interface RNG {
  /** flottant dans [0, 1) */
  next(): number;
  /** entier dans [min, max] inclus */
  int(min: number, max: number): number;
  /** élément aléatoire d'un tableau */
  pick<T>(arr: readonly T[]): T;
  /** n éléments distincts d'un tableau (mélange partiel) */
  sample<T>(arr: readonly T[], n: number): T[];
  /** mélange (copie) */
  shuffle<T>(arr: readonly T[]): T[];
  /** vrai avec probabilité p */
  chance(p: number): boolean;
}

export function makeRng(seed: number): RNG {
  let a = seed >>> 0;
  const next = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min;
  const pick = <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)];
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const sample = <T>(arr: readonly T[], n: number): T[] => shuffle(arr).slice(0, n);
  const chance = (p: number) => next() < p;
  return { next, int, pick, sample, shuffle, chance };
}

/** Graine aléatoire pour une vraie partie. */
export function randomSeed(): number {
  return (Math.random() * 0xffffffff) >>> 0;
}

let _idCounter = 0;
/** identifiant court unique pour une question/choix. */
export function uid(prefix = 'q'): string {
  _idCounter = (_idCounter + 1) % 1e9;
  return `${prefix}_${Date.now().toString(36)}_${_idCounter.toString(36)}`;
}
