interface Props {
  cells: boolean[][];
  /** étirement : 'wide' = cases plus larges (damier plus long que large) */
  stretch?: 'wide';
  /** taille de rendu (px) ; le SVG est fluide via viewBox */
  className?: string;
}

/** Damier 5×5 : cases noires (true) sur fond clair, avec quadrillage. */
export default function GridSVG({ cells, stretch, className }: Props) {
  const n = cells.length;
  const s = 20;
  const cw = stretch === 'wide' ? s * 1.5 : s; // largeur des cases (hauteur inchangée)
  const ch = s; // hauteur des cases
  const w = n * cw;
  const h = n * ch;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      role="img"
      aria-label="damier"
      preserveAspectRatio="xMidYMid meet"
    >
      <rect x="0" y="0" width={w} height={h} fill="#f4f6ee" rx="3" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? (
            <rect key={`${r}-${c}`} x={c * cw} y={r * ch} width={cw} height={ch} fill="#2f3720" />
          ) : null,
        ),
      )}
      {/* quadrillage */}
      {Array.from({ length: n + 1 }, (_, i) => (
        <g key={`l-${i}`} stroke="#aab18a" strokeWidth="0.6">
          <line x1={i * cw} y1="0" x2={i * cw} y2={h} />
          <line x1="0" y1={i * ch} x2={w} y2={i * ch} />
        </g>
      ))}
    </svg>
  );
}
