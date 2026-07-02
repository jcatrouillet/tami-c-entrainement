import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Mode } from '../types';
import { TEST_LIST } from '../config/tests';

export default function ChooseTest() {
  const { mode } = useParams<{ mode: Mode }>();
  const navigate = useNavigate();
  const isExam = mode === 'examen';

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      <button onClick={() => navigate('/')} className="mb-4 text-olive-300 hover:text-sand-50">
        ← Accueil
      </button>
      <h1 className="text-2xl font-bold">
        {isExam ? 'Simulation d’examen' : 'Entraînement'}
      </h1>
      <p className="mt-1 text-sm text-olive-200">
        {isExam
          ? 'Choisissez une épreuve isolée, ou l’examen complet (les 6 enchaînés).'
          : 'Choisissez le type de test à travailler. Correction immédiate après chaque question.'}
      </p>

      {/* Examen complet */}
      {isExam && (
        <Link
          to="/run/examen/complet"
          className="card mt-5 flex items-center gap-4 p-5 transition hover:border-khaki-400 hover:bg-ink-800"
        >
          <span className="text-3xl">🪖</span>
          <div className="flex-1">
            <div className="text-lg font-bold">TAMI-C complet</div>
            <div className="text-sm text-olive-200">
              Les 6 épreuves à la suite, en conditions réelles (~48 min).
            </div>
          </div>
          <span className="text-khaki-400">→</span>
        </Link>
      )}

      {/* Grille des épreuves */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {TEST_LIST.map((t) => (
          <Link
            key={t.id}
            to={`/run/${mode}/${t.id}`}
            className="card group flex items-start gap-3 p-4 transition hover:border-olive-600 hover:bg-ink-800"
          >
            <span className="text-2xl">{t.emoji}</span>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="font-bold">{t.label}</span>
                <span className="chip bg-ink-800 text-olive-300">
                  {isExam ? `${t.examCount} Q · ${Math.round(t.examTimeSec / 60)} min` : 'libre'}
                </span>
              </div>
              <p className="mt-1 text-sm text-olive-200">{t.details}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
