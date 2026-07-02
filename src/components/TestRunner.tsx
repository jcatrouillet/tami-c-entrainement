import { useMemo, useState } from 'react';
import type { AnswerState, Mode, Question } from '../types';
import { useCountdown, useStopwatch, formatTime } from '../engine/useTimer';
import { scoreSession, type ScoreSummary } from '../engine/scoring';
import QuestionView from './QuestionView';

interface Props {
  title: string;
  mode: Mode;
  questions: Question[];
  /** durée en secondes ; 0 = pas de chrono (entraînement) */
  timeSec: number;
  onFinish: (summary: ScoreSummary, durationSec: number) => void;
  onQuit: () => void;
  /** libellé d'étape pour l'examen complet (ex. « Épreuve 2/6 ») */
  stepLabel?: string;
}

export default function TestRunner({ title, mode, questions, timeSec, onFinish, onQuit, stepLabel }: Props) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [startedAt] = useState(() => Date.now());
  const isTraining = mode === 'entrainement';
  const current = questions[index];
  const currentAnswer = answers[current.id];
  const revealed = isTraining && !!currentAnswer && currentAnswer.selected.length > 0;

  const finish = () => {
    const summary = scoreSession(questions, answers);
    onFinish(summary, Math.round((Date.now() - startedAt) / 1000));
  };

  const remaining = useCountdown(timeSec || 0, mode === 'examen' && timeSec > 0, finish);
  // En entraînement : chronomètre croissant pour suivre son temps (sans contrainte).
  const elapsed = useStopwatch(isTraining);

  function select(choiceId: string) {
    setAnswers((prev) => {
      const cur = prev[current.id] ?? { selected: [], flagged: false };
      // En entraînement, on verrouille après la première réponse.
      if (isTraining && cur.selected.length > 0) return prev;
      let selected: string[];
      if (current.multi) {
        selected = cur.selected.includes(choiceId)
          ? cur.selected.filter((x) => x !== choiceId)
          : [...cur.selected, choiceId];
      } else {
        selected = [choiceId];
      }
      return { ...prev, [current.id]: { ...cur, selected } };
    });
  }

  function toggleFlag() {
    setAnswers((prev) => {
      const cur = prev[current.id] ?? { selected: [], flagged: false };
      return { ...prev, [current.id]: { ...cur, flagged: !cur.flagged } };
    });
  }

  const goTo = (i: number) => setIndex(Math.max(0, Math.min(questions.length - 1, i)));
  const next = () => (index < questions.length - 1 ? goTo(index + 1) : finish());

  const answeredCount = useMemo(
    () => questions.filter((q) => (answers[q.id]?.selected.length ?? 0) > 0).length,
    [answers, questions],
  );

  const lowTime = timeSec > 0 && remaining <= 15;

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-3xl flex-col px-4 pb-28 pt-4">
      {/* En-tête : titre, chrono, progression */}
      <header className="mb-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <button onClick={onQuit} className="text-olive-300 hover:text-sand-50" aria-label="Quitter">
                ←
              </button>
              <h1 className="truncate text-lg font-bold">{title}</h1>
            </div>
            {stepLabel && <p className="pl-6 text-xs text-olive-300">{stepLabel}</p>}
          </div>
          {timeSec > 0 ? (
            <div
              className={`chip font-mono text-base ${
                lowTime ? 'animate-pulse bg-rose-600 text-white' : 'bg-ink-800 text-olive-100'
              }`}
            >
              ⏱ {formatTime(remaining)}
            </div>
          ) : (
            <div className="chip bg-ink-800 font-mono text-base text-olive-100" title="Temps écoulé">
              ⏱ {formatTime(elapsed)}
            </div>
          )}
        </div>

        {/* Barre de progression */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-olive-300">
            <span>
              Question {index + 1} / {questions.length}
            </span>
            <span>{answeredCount} répondue{answeredCount > 1 ? 's' : ''}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
            <div
              className="h-full rounded-full bg-olive-500 transition-all"
              style={{ width: `${((index + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>
      </header>

      {/* Question courante */}
      <main className="flex-1 animate-fade-in">
        <QuestionView
          key={current.id}
          question={current}
          answer={currentAnswer}
          onSelect={select}
          reveal={revealed}
          disabled={revealed}
        />
      </main>

      {/* Navigateur de questions (mode examen) */}
      {!isTraining && (
        <div className="mt-6">
          <div className="mb-2 text-xs text-olive-300">Aller à une question :</div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => {
              const a = answers[q.id];
              const done = (a?.selected.length ?? 0) > 0;
              const flagged = a?.flagged;
              return (
                <button
                  key={q.id}
                  onClick={() => goTo(i)}
                  className={`relative h-8 w-8 rounded-md text-xs font-semibold transition ${
                    i === index
                      ? 'bg-olive-400 text-ink-950'
                      : done
                        ? 'bg-olive-700 text-sand-50'
                        : 'bg-ink-800 text-olive-300 hover:bg-ink-700'
                  }`}
                >
                  {i + 1}
                  {flagged && <span className="absolute -right-1 -top-1 text-[10px]">🚩</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Barre d'actions fixe en bas */}
      <footer className="fixed inset-x-0 bottom-0 border-t border-olive-900/70 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          {isTraining ? (
            <>
              <span className="flex-1 text-sm text-olive-300">
                {revealed ? 'Réponse enregistrée.' : 'Choisissez une réponse.'}
              </span>
              <button onClick={next} disabled={!revealed} className="btn-primary px-6">
                {index < questions.length - 1 ? 'Suivant →' : 'Terminer'}
              </button>
            </>
          ) : (
            <>
              <button onClick={() => goTo(index - 1)} disabled={index === 0} className="btn-ghost">
                ← Préc.
              </button>
              <button onClick={toggleFlag} className="btn-ghost" title="Marquer pour revenir">
                {currentAnswer?.flagged ? '🚩 Marquée' : '🏳 Marquer'}
              </button>
              {index < questions.length - 1 ? (
                <button onClick={next} className="btn-primary flex-1">
                  {(currentAnswer?.selected.length ?? 0) > 0 ? 'Suivant →' : 'Passer →'}
                </button>
              ) : (
                <button onClick={finish} className="btn-amber flex-1">
                  Terminer l’épreuve
                </button>
              )}
            </>
          )}
        </div>
      </footer>
    </div>
  );
}
