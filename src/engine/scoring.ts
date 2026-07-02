import type { AnswerState, Question } from '../types';
import { SCORING } from '../config/tests';

export interface QuestionResult {
  question: Question;
  answer: AnswerState;
  status: 'correct' | 'wrong' | 'blank';
  points: number;
}

export interface ScoreSummary {
  results: QuestionResult[];
  correct: number;
  wrong: number;
  blank: number;
  total: number;
  score: number; // barème négatif appliqué
  maxScore: number;
  /** % de bonnes réponses sur le total */
  accuracy: number;
}

/** Une réponse est correcte si l'ensemble sélectionné == l'ensemble attendu. */
export function isCorrect(q: Question, a: AnswerState | undefined): boolean {
  if (!a || a.selected.length === 0) return false;
  const sel = [...a.selected].sort();
  const cor = [...q.correct].sort();
  if (sel.length !== cor.length) return false;
  return sel.every((id, i) => id === cor[i]);
}

export function scoreSession(questions: Question[], answers: Record<string, AnswerState>): ScoreSummary {
  const results: QuestionResult[] = questions.map((q) => {
    const a = answers[q.id];
    const blank = !a || a.selected.length === 0;
    let status: QuestionResult['status'];
    let points: number;
    if (blank) {
      status = 'blank';
      points = SCORING.blank;
    } else if (isCorrect(q, a)) {
      status = 'correct';
      points = SCORING.correct;
    } else {
      status = 'wrong';
      points = SCORING.wrong;
    }
    return { question: q, answer: a ?? { selected: [], flagged: false }, status, points };
  });

  const correct = results.filter((r) => r.status === 'correct').length;
  const wrong = results.filter((r) => r.status === 'wrong').length;
  const blank = results.filter((r) => r.status === 'blank').length;
  const total = questions.length;
  const rawScore = results.reduce((s, r) => s + r.points, 0);
  const score = Math.max(0, Math.round(rawScore * 100) / 100); // pas de note négative globale
  const maxScore = total * SCORING.correct;
  const accuracy = total ? correct / total : 0;

  return { results, correct, wrong, blank, total, score, maxScore, accuracy };
}
