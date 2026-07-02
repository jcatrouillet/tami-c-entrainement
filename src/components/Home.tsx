import { Link } from 'react-router-dom';
import { TEST_LIST } from '../config/tests';

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8">
      {/* Hero */}
      <header className="mb-8 text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-olive-800 text-3xl shadow-card">
          🎖️
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
          Entraînement <span className="text-olive-300">TAMI-C</span>
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-olive-200 sm:text-base">
          Préparez les tests psychotechniques du recrutement de l’armée française.
          Questions générées à neuf à chaque session.
        </p>
      </header>

      {/* Deux modes */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/choisir/entrainement"
          className="card group flex flex-col gap-2 p-6 transition hover:border-olive-600 hover:bg-ink-800"
        >
          <div className="text-3xl">🎯</div>
          <h2 className="text-xl font-bold">Entraînement</h2>
          <p className="text-sm text-olive-200">
            Travaillez un type de test, avec correction immédiate et explications après chaque question.
          </p>
          <span className="mt-2 font-semibold text-olive-300 group-hover:text-sand-50">Commencer →</span>
        </Link>

        <Link
          to="/choisir/examen"
          className="card group flex flex-col gap-2 p-6 transition hover:border-khaki-400 hover:bg-ink-800"
        >
          <div className="text-3xl">⏱️</div>
          <h2 className="text-xl font-bold">Simulation d’examen</h2>
          <p className="text-sm text-olive-200">
            Conditions réelles : durée, nombre de questions et barème officiel. Correction à la fin.
          </p>
          <span className="mt-2 font-semibold text-khaki-400 group-hover:text-sand-50">Passer le test →</span>
        </Link>
      </div>

      {/* Aperçu des épreuves */}
      <section className="mt-8">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-olive-300">
          Les épreuves
        </h3>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {TEST_LIST.map((t) => (
            <div key={t.id} className="card flex items-center gap-3 p-3">
              <span className="text-2xl">{t.emoji}</span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{t.short}</div>
                <div className="text-xs text-olive-300">
                  {t.examCount} Q · {Math.round(t.examTimeSec / 60)} min
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 text-center">
        <Link to="/stats" className="btn-ghost">
          📊 Mes statistiques
        </Link>
      </div>

      <p className="mx-auto mt-8 max-w-2xl text-center text-xs text-olive-400">
        Application d’entraînement non officielle. Les questions reproduisent le format des épreuves
        mais ne sont pas les questions officielles de l’armée.
      </p>
    </div>
  );
}
