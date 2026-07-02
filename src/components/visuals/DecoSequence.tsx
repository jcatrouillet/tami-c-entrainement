import type { DecoSequenceVisual } from '../../types';
import DecoCube from './DecoCube';

/**
 * Suite de cubes affichée en grille (2×2, 3×2…), lue ligne par ligne.
 * Le dernier cube (masqué) porte un « ? ».
 */
export default function DecoSequence({ data }: { data: DecoSequenceVisual }) {
  return (
    <div className="flex justify-center">
      <div
        className="grid gap-2 sm:gap-3"
        style={{ gridTemplateColumns: `repeat(${data.cols}, minmax(0, 1fr))`, maxWidth: data.cols * 116 }}
      >
        {data.cubes.map((cube, i) => (
          <div
            key={i}
            className="rounded-xl border border-olive-900/60 bg-ink-900/40 p-1"
          >
            <DecoCube
              cube={cube}
              hidden={i === data.hiddenIndex}
              className="mx-auto h-24 w-24 sm:h-28 sm:w-28"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
