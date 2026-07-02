interface Props {
  entries: { word: string; code: string }[];
  /** mot à mettre en évidence (facultatif, utilisé en correction) */
  highlight?: string;
}

/** Grille mots↔codes affichée en continu pendant le test de codage. */
export default function CodingGrid({ entries, highlight }: Props) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3 md:grid-cols-4">
      {entries.map((e) => (
        <div
          key={e.word}
          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 font-mono text-sm ${
            highlight === e.word
              ? 'border-khaki-400 bg-khaki-500/20 text-sand-50'
              : 'border-olive-900/70 bg-ink-900/50 text-sand-100'
          }`}
        >
          <span className="font-sans font-medium">{e.word}</span>
          <span className="font-bold tracking-wider text-olive-200">{e.code}</span>
        </div>
      ))}
    </div>
  );
}
