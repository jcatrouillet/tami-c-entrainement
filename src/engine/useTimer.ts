import { useEffect, useRef, useState } from 'react';

/**
 * Compte à rebours. Démarre à `durationSec`, appelle `onExpire` à 0.
 * `active` permet de mettre en pause (mode entraînement = pas de chrono contraignant).
 */
export function useCountdown(durationSec: number, active: boolean, onExpire: () => void) {
  const [remaining, setRemaining] = useState(durationSec);
  const expiredRef = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    setRemaining(durationSec);
    expiredRef.current = false;
  }, [durationSec]);

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(id);
          if (!expiredRef.current) {
            expiredRef.current = true;
            onExpireRef.current();
          }
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [active]);

  return remaining;
}

/**
 * Chronomètre croissant (temps écoulé en secondes). `active` permet de l'arrêter.
 * Utilisé en mode entraînement pour suivre le temps sans contrainte.
 */
export function useStopwatch(active: boolean) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [active]);
  return elapsed;
}

/** Formate des secondes en mm:ss. */
export function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
