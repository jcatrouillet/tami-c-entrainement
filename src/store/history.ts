import type { Attempt, TestType } from '../types';

const KEY = 'tamic.history.v1';

export function loadHistory(): Attempt[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Attempt[]) : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: Attempt): void {
  const all = loadHistory();
  all.unshift(attempt);
  // garde les 200 dernières tentatives
  const trimmed = all.slice(0, 200);
  try {
    localStorage.setItem(KEY, JSON.stringify(trimmed));
  } catch {
    /* quota plein : on ignore */
  }
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export interface TestStats {
  attempts: number;
  bestAccuracy: number;
  lastAccuracy: number;
  avgAccuracy: number;
}

/** Statistiques agrégées par type de test. */
export function statsByTest(history: Attempt[]): Partial<Record<TestType | 'complet', TestStats>> {
  const groups: Record<string, Attempt[]> = {};
  for (const a of history) {
    (groups[a.test] ??= []).push(a);
  }
  const out: Partial<Record<TestType | 'complet', TestStats>> = {};
  for (const [test, list] of Object.entries(groups)) {
    const accs = list.map((a) => (a.total ? a.correct / a.total : 0));
    out[test as TestType | 'complet'] = {
      attempts: list.length,
      bestAccuracy: Math.max(...accs),
      lastAccuracy: accs[0], // history est trié du plus récent au plus ancien
      avgAccuracy: accs.reduce((s, x) => s + x, 0) / accs.length,
    };
  }
  return out;
}
