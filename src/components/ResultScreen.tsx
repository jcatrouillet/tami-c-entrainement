import { useState } from 'react';
import type { Mode } from '../types';
import type { ScoreSummary } from '../engine/scoring';
import { formatTime } from '../engine/useTimer';
import QuestionView from './QuestionView';

interface Props {
  summary: ScoreSummary;
  mode: Mode;
  testLabel: string;
  durationSec: number;
  /** détail par épreuve (examen complet) */
  breakdown?: { label: string; summary: ScoreSummary }[];
  onRetry: () => void;
  onHome: () => void;
}

export default function ResultScreen({ summary, mode, testLabel, durationSec, breakdown, onRetry, onHome }: Props) {
  const [showReview, setShowReview] = useState(false);
  const pct = Math.round(summary.accuracy * 100);
  const ring =
    pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-rose-400';
  const verdict =
    pct >= 75 ? 'Excellent' : pct >= 50 ? 'Correct — à consolider' : 'À travailler';

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="card animate-fade-in p-6 text-center">
        <p className="text-sm uppercase tracking-widest text-olive-300">
          {mode === 'examen' ? 'Résultat de l’épreuve' : 'Entraînement terminé'}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{testLabel}</h1>

        {/* Score circulaire */}
        <div className="my-6 flex items-center justify-center">
          <div className="relative h-40 w-40">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#1c241a" strokeWidth="12" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                className={ring}
                stroke="currentColor"
                strokeDasharray={`${2 * Math.PI * 52}`}
                strokeDashoffset={`${2 * Math.PI * 52 * (1 - summary.accuracy)}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-4xl font-extrabold ${ring}`}>{pct}%</span>
              <span className="text-xs text-olive-300">de réussite</span>
            </div>
          </div>
        </div>

        <p className="mb-4 text-lg font-semibold">{verdict}</p>

        {/* Détail des notes */}
        <div className="mx-auto grid max-w-md grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <Stat label="Bonnes" value={summary.correct} tone="text-emerald-400" />
          <Stat label="Fausses" value={summary.wrong} tone="text-rose-400" />
          <Stat label="Non rép." value={summary.blank} tone="text-olive-300" />
          <Stat label="Temps" value={formatTime(durationSec)} tone="text-sand-100" />
        </div>

        <div className="mt-5 rounded-xl bg-ink-900/60 p-3 text-sm">
          <span className="text-olive-300">Score (barème −0,25/erreur) : </span>
          <span className="font-bold text-sand-50">
            {summary.score.toLocaleString('fr-FR')} / {summary.maxScore}
          </span>
        </div>

        {/* Détail par épreuve (examen complet) */}
        {breakdown && breakdown.length > 0 && (
          <div className="mt-5 overflow-hidden rounded-xl border border-olive-900/70">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink-900/60 text-olive-300">
                  <th className="px-3 py-2 text-left font-semibold">Épreuve</th>
                  <th className="px-2 py-2 text-emerald-400">Bonnes</th>
                  <th className="px-2 py-2 text-rose-400">Fausses</th>
                  <th className="px-2 py-2 text-olive-300">Non rép.</th>
                </tr>
              </thead>
              <tbody>
                {breakdown.map((b) => (
                  <tr key={b.label} className="border-t border-olive-900/50">
                    <td className="px-3 py-1.5 text-left font-medium">{b.label}</td>
                    <td className="px-2 py-1.5 text-center">{b.summary.correct}</td>
                    <td className="px-2 py-1.5 text-center">{b.summary.wrong}</td>
                    <td className="px-2 py-1.5 text-center">
                      <span className={b.summary.blank > 0 ? 'font-semibold text-amber-400' : ''}>
                        {b.summary.blank}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button onClick={onRetry} className="btn-primary">
            ↻ Rejouer
          </button>
          <button onClick={() => setShowReview((v) => !v)} className="btn-ghost">
            {showReview ? 'Masquer la correction' : 'Voir la correction'}
          </button>
          <button onClick={onHome} className="btn-ghost">
            Accueil
          </button>
        </div>
      </div>

      {/* Correction détaillée */}
      {showReview && (
        <div className="mt-6 space-y-4">
          {summary.results.map((r, i) => (
            <div key={r.question.id} className="card p-4">
              <div className="mb-3 flex items-center gap-2 text-sm">
                <span className="chip bg-ink-800 text-olive-200">Q{i + 1}</span>
                <span
                  className={
                    r.status === 'correct'
                      ? 'text-emerald-400'
                      : r.status === 'wrong'
                        ? 'text-rose-400'
                        : 'text-olive-300'
                  }
                >
                  {r.status === 'correct' ? 'Bonne réponse' : r.status === 'wrong' ? 'Erreur' : 'Non répondue'}
                </span>
              </div>
              <QuestionView question={r.question} answer={r.answer} onSelect={() => {}} reveal disabled />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number | string; tone: string }) {
  return (
    <div className="rounded-xl bg-ink-900/60 p-3">
      <div className={`text-xl font-bold ${tone}`}>{value}</div>
      <div className="text-xs text-olive-300">{label}</div>
    </div>
  );
}
