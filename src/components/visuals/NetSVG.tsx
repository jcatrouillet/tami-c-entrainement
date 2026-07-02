import type { NetVisual } from '../../types';

const S = 46;

/** Rendu d'un patron de cube (cube déplié en croix) avec un symbole par face. */
export default function NetSVG({ data, className }: { data: NetVisual; className?: string }) {
  const cols = Math.max(...data.cells.map((c) => c.col)) + 1;
  const rows = Math.max(...data.cells.map((c) => c.row)) + 1;
  return (
    <svg
      viewBox={`0 0 ${cols * S} ${rows * S}`}
      className={className}
      role="img"
      aria-label="patron de cube"
      preserveAspectRatio="xMidYMid meet"
    >
      {data.cells.map((c, i) => (
        <g key={i}>
          <rect
            x={c.col * S}
            y={c.row * S}
            width={S}
            height={S}
            fill="#e3e8d2"
            stroke="#2f3720"
            strokeWidth="2"
          />
          <text
            x={c.col * S + S / 2}
            y={c.row * S + S / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="24"
            fill="#222a15"
          >
            {c.symbol}
          </text>
        </g>
      ))}
    </svg>
  );
}
