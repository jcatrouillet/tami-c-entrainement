import type { SolidVisual } from '../../types';

const W = 22;
const H = 11;

const proj = (x: number, y: number, z: number): [number, number] => [
  (x - y) * W,
  (x + y) * H - z * 2 * H,
];

// Faces d'un cube unité (coordonnées relatives au centre projeté).
const TOP = [[0, -2 * H], [W, -H], [0, 0], [-W, -H]];
const LEFT = [[-W, -H], [0, 0], [0, 2 * H], [-W, H]];
const RIGHT = [[W, -H], [0, 0], [0, 2 * H], [W, H]];

const pts = (face: number[][], cx: number, cy: number) =>
  face.map(([dx, dy]) => `${(cx + dx).toFixed(1)},${(cy + dy).toFixed(1)}`).join(' ');

/** Rendu isométrique d'un solide composé de cubes unité (test : compter les faces). */
export default function SolidSVG({ data, className }: { data: SolidVisual; className?: string }) {
  // ordre du peintre : de l'arrière vers l'avant
  const cells = [...data.cubes].sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);

  const centers = cells.map((c) => proj(c.x, c.y, c.z));
  const xs = centers.flatMap(([cx]) => [cx - W, cx + W]);
  const ys = centers.flatMap(([, cy]) => [cy - 2 * H, cy + 2 * H]);
  const minX = Math.min(...xs) - 4;
  const minY = Math.min(...ys) - 4;
  const w = Math.max(...xs) - minX + 4;
  const h = Math.max(...ys) - minY + 4;

  return (
    <svg
      viewBox={`${minX} ${minY} ${w} ${h}`}
      className={className}
      role="img"
      aria-label="solide en cubes"
      preserveAspectRatio="xMidYMid meet"
    >
      {cells.map((_, i) => {
        const [cx, cy] = centers[i];
        return (
          <g key={i} stroke="#2f3720" strokeWidth="1.4" strokeLinejoin="round">
            <polygon points={pts(TOP, cx, cy)} fill="#cdd6b0" />
            <polygon points={pts(LEFT, cx, cy)} fill="#9aa86f" />
            <polygon points={pts(RIGHT, cx, cy)} fill="#74854f" />
          </g>
        );
      })}
    </svg>
  );
}
