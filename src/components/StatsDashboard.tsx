import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadHistory, clearHistory, statsByTest } from '../store/history';
import { TESTS, TEST_LIST } from '../config/tests';
import { formatTime } from '../engine/useTimer';

export default function StatsDashboard() {
  const navigate = useNavigate();
  const [history, setHistory] = useState(() => loadHistory());
  const stats = statsByTest(history);

  function reset() {
    clearHistory();
    setHistory([]);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <button onClick={() => navigate('/')} className="mb-4 text-olive-300 hover:text-sand-50">
        ← Accueil
      </button>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">📊 Statistiques</h1>
        {history.length > 0 && (
          <button onClick={reset} className="btn-ghost text-sm">
            Réinitialiser
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="card mt-6 p-8 text-center text-olive-200">
          Aucune session enregistrée pour l’instant.
          <div className="mt-4">
            <button onClick={() => navigate('/choisir/entrainement')} className="btn-primary">
              Commencer l’entraînement
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Progression par épreuve */}
          <section className="mt-6 space-y-3">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-olive-300">Par épreuve</h2>
            {TEST_LIST.map((t) => {
              const s = stats[t.id];
              return (
                <div key={t.id} className="card flex items-center gap-3 p-4">
                  <span className="text-2xl">{t.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{t.label}</span>
                      <span className="text-sm text-olive-300">
                        {s ? `${s.attempts} session${s.attempts > 1 ? 's' : ''}` : '—'}
                      </span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-800">
                      <div
                        className="h-full rounded-full bg-olive-500"
                        style={{ width: `${s ? Math.round(s.bestAccuracy * 100) : 0}%` }}
                      />
                    </div>
                    <div className="mt-1 flex justify-between text-xs text-olive-300">
                      <span>{s ? `Meilleur : ${Math.round(s.bestAccuracy * 100)}%` : 'Jamais tenté'}</span>
                      {s && <span>Dernier : {Math.round(s.lastAccuracy * 100)}%</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Historique récent */}
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-olive-300">
              Sessions récentes
            </h2>
            <div className="space-y-2">
              {history.slice(0, 12).map((a) => {
                const label = a.test === 'complet' ? 'TAMI-C complet' : TESTS[a.test].short;
                const pct = a.total ? Math.round((a.correct / a.total) * 100) : 0;
                return (
                  <div key={a.id} className="card flex items-center justify-between p-3 text-sm">
                    <div>
                      <span className="font-semibold">{label}</span>
                      <span className="ml-2 text-xs text-olive-300">
                        {a.mode === 'examen' ? 'Examen' : 'Entraînement'} ·{' '}
                        {new Date(a.date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-olive-300">{formatTime(a.durationSec)}</span>
                      <span
                        className={`chip ${
                          pct >= 75 ? 'bg-emerald-600' : pct >= 50 ? 'bg-amber-600' : 'bg-rose-600'
                        } text-white`}
                      >
                        {pct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
