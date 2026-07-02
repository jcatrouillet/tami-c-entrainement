import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Mode, TestType } from '../types';
import { TESTS, TEST_LIST, TRAINING_DEFAULT_COUNT } from '../config/tests';
import { generateQuestions } from '../generators';
import type { ScoreSummary } from '../engine/scoring';
import { saveAttempt } from '../store/history';
import { uid } from '../generators/rng';
import TestRunner from './TestRunner';
import ResultScreen from './ResultScreen';

interface Step {
  test: TestType;
  count: number;
  timeSec: number;
}

function buildSteps(mode: Mode, test: string): Step[] {
  if (test === 'complet') {
    // l'examen complet ne reprend que les 6 épreuves officielles du TAMI-C
    return TEST_LIST.filter((t) => t.official).map((t) => ({ test: t.id, count: t.examCount, timeSec: t.examTimeSec }));
  }
  const cfg = TESTS[test as TestType];
  if (!cfg) return [];
  if (mode === 'examen') return [{ test: cfg.id, count: cfg.examCount, timeSec: cfg.examTimeSec }];
  return [{ test: cfg.id, count: TRAINING_DEFAULT_COUNT, timeSec: 0 }];
}

function mergeSummaries(list: ScoreSummary[]): ScoreSummary {
  const results = list.flatMap((s) => s.results);
  const correct = list.reduce((a, s) => a + s.correct, 0);
  const wrong = list.reduce((a, s) => a + s.wrong, 0);
  const blank = list.reduce((a, s) => a + s.blank, 0);
  const total = list.reduce((a, s) => a + s.total, 0);
  const score = Math.max(0, Math.round(list.reduce((a, s) => a + s.score, 0) * 100) / 100);
  const maxScore = list.reduce((a, s) => a + s.maxScore, 0);
  return { results, correct, wrong, blank, total, score, maxScore, accuracy: total ? correct / total : 0 };
}

export default function RunPage() {
  const { mode, test } = useParams<{ mode: Mode; test: string }>();
  const navigate = useNavigate();

  const steps = useMemo(() => buildSteps(mode as Mode, test ?? ''), [mode, test]);
  const isComplet = test === 'complet';

  const [nonce, setNonce] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [collected, setCollected] = useState<{ summary: ScoreSummary; duration: number }[]>([]);
  const [finished, setFinished] = useState(false);

  // Questions de l'étape courante (régénérées à chaque étape / rejouée).
  const step = steps[stepIndex];
  const questions = useMemo(
    () => (step ? generateQuestions(step.test, step.count) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stepIndex, nonce, step?.test, step?.count],
  );

  if (steps.length === 0) {
    return (
      <div className="p-8 text-center">
        <p>Test inconnu.</p>
        <button onClick={() => navigate('/')} className="btn-ghost mt-4">
          Accueil
        </button>
      </div>
    );
  }

  function handleFinish(summary: ScoreSummary, duration: number) {
    const next = [...collected, { summary, duration }];
    // Enregistre la tentative du sous-test
    saveAttempt({
      id: uid('att'),
      date: Date.now(),
      mode: mode as Mode,
      test: step.test,
      total: summary.total,
      correct: summary.correct,
      wrong: summary.wrong,
      blank: summary.blank,
      score: summary.score,
      maxScore: summary.maxScore,
      durationSec: duration,
    });

    if (stepIndex < steps.length - 1) {
      setCollected(next);
      setStepIndex(stepIndex + 1);
    } else {
      // Fin : enregistre l'agrégat si examen complet
      if (isComplet) {
        const merged = mergeSummaries(next.map((c) => c.summary));
        saveAttempt({
          id: uid('att'),
          date: Date.now(),
          mode: 'examen',
          test: 'complet',
          total: merged.total,
          correct: merged.correct,
          wrong: merged.wrong,
          blank: merged.blank,
          score: merged.score,
          maxScore: merged.maxScore,
          durationSec: next.reduce((a, c) => a + c.duration, 0),
        });
      }
      setCollected(next);
      setFinished(true);
    }
  }

  function retry() {
    setCollected([]);
    setStepIndex(0);
    setFinished(false);
    setNonce((n) => n + 1);
  }

  if (finished) {
    const summary = mergeSummaries(collected.map((c) => c.summary));
    const duration = collected.reduce((a, c) => a + c.duration, 0);
    const label = isComplet ? 'TAMI-C complet' : TESTS[step.test].label;
    // Détail par épreuve (examen complet) : montre où sont les non-répondues.
    const breakdown = isComplet
      ? collected.map((c, i) => ({ label: TESTS[steps[i].test].short, summary: c.summary }))
      : undefined;
    return (
      <ResultScreen
        summary={summary}
        mode={mode as Mode}
        testLabel={label}
        durationSec={duration}
        breakdown={breakdown}
        onRetry={retry}
        onHome={() => navigate('/')}
      />
    );
  }

  const title = isComplet ? 'TAMI-C complet' : TESTS[step.test].label;
  const stepLabel = isComplet
    ? `Épreuve ${stepIndex + 1}/${steps.length} — ${TESTS[step.test].short}`
    : undefined;

  return (
    <TestRunner
      key={`${stepIndex}-${nonce}`}
      title={title}
      mode={mode as Mode}
      questions={questions}
      timeSec={step.timeSec}
      onFinish={handleFinish}
      onQuit={() => navigate('/')}
      stepLabel={stepLabel}
    />
  );
}
