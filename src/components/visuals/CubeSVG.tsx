import type { CubeVisual } from '../../types';

interface Props {
  cube?: CubeVisual;
  hidden?: boolean;
  className?: string;
}

// Géométrie isométrique d'un cube (3 faces visibles).
const TOP = '60,10 110,38 60,66 10,38';
const LEFT = '10,38 60,66 60,120 10,92';
const RIGHT = '60,66 110,38 110,92 60,120';

/** Un cube isométrique avec un symbole sur chacune des 3 faces visibles. */
export default function CubeSVG({ cube, hidden, className }: Props) {
  return (
    <svg
      viewBox="0 0 120 130"
      className={className}
      role="img"
      aria-label={hidden ? 'cube inconnu' : 'cube'}
      preserveAspectRatio="xMidYMid meet"
    >
      <polygon points={TOP} fill="#d7dfbf" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={LEFT} fill="#aab784" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={RIGHT} fill="#93a268" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      {hidden ? (
        <text x="60" y="80" textAnchor="middle" fontSize="46" fontWeight="800" fill="#2f3720">
          ?
        </text>
      ) : (
        <>
          {/* Couleur de symbole identique sur les 3 faces : seul l'ombrage de la face change. */}
          <text x="60" y="44" textAnchor="middle" fontSize="22" fill="#1b2310" dominantBaseline="middle">
            {cube?.top}
          </text>
          <text x="35" y="82" textAnchor="middle" fontSize="22" fill="#1b2310" dominantBaseline="middle">
            {cube?.left}
          </text>
          <text x="85" y="82" textAnchor="middle" fontSize="22" fill="#1b2310" dominantBaseline="middle">
            {cube?.right}
          </text>
        </>
      )}
    </svg>
  );
}
