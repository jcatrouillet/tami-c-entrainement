import { useId } from 'react';
import type { DecoCubeVisual, DecoShape, FaceDeco } from '../../types';

// Géométrie isométrique (identique à CubeSVG).
const TOP = '60,10 110,38 60,66 10,38';
const LEFT = '10,38 60,66 60,120 10,92';
const RIGHT = '60,66 110,38 110,92 60,120';

// Matrices affines : carré unité [0,1]² -> parallélogramme de chaque face.
const M_TOP = 'matrix(50,-28,50,28,10,38)';
const M_LEFT = 'matrix(50,28,0,54,10,38)';
const M_RIGHT = 'matrix(50,-28,0,54,60,66)';

// Formes orientées en coordonnées unité (centrées sur 0.5,0.5), orientation « haut ».
const SHAPE_EL: Record<DecoShape, { tag: 'polygon' | 'path'; attr: string }> = {
  triangle: { tag: 'polygon', attr: '0.5,0.25 0.75,0.7 0.25,0.7' },
  arrow: { tag: 'polygon', attr: '0.5,0.22 0.7,0.46 0.58,0.46 0.58,0.76 0.42,0.76 0.42,0.46 0.3,0.46' },
  flag: { tag: 'polygon', attr: '0.28,0.28 0.72,0.28 0.28,0.72' },
  semicircle: { tag: 'path', attr: 'M0.25,0.62 A0.25,0.25 0 0 1 0.75,0.62 Z' },
  ell: { tag: 'polygon', attr: '0.35,0.25 0.53,0.25 0.53,0.57 0.72,0.57 0.72,0.75 0.35,0.75' },
  chevron: { tag: 'polygon', attr: '0.5,0.28 0.74,0.56 0.6,0.56 0.5,0.44 0.4,0.56 0.26,0.56' },
  tee: { tag: 'polygon', attr: '0.28,0.28 0.72,0.28 0.72,0.43 0.57,0.43 0.57,0.74 0.43,0.74 0.43,0.43 0.28,0.43' },
};

// Polygone régulier à n côtés (rayon 0.3, centré, pointe vers le haut).
function regularPolygon(n: number): string {
  const r = 0.3;
  const pts: string[] = [];
  for (let k = 0; k < n; k++) {
    const a = (-90 + (k * 360) / n) * (Math.PI / 180);
    pts.push(`${(0.5 + r * Math.cos(a)).toFixed(3)},${(0.5 + r * Math.sin(a)).toFixed(3)}`);
  }
  return pts.join(' ');
}

// Anneau de 8 cases sur le pourtour (doit correspondre à RING dans cubesHard.ts).
const RING: [number, number][] = [
  [0.22, 0.22], [0.5, 0.22], [0.78, 0.22], [0.78, 0.5],
  [0.78, 0.78], [0.5, 0.78], [0.22, 0.78], [0.22, 0.5],
];

// Disposition « dé » des pastilles selon le nombre.
function pipPositions(n: number): [number, number][] {
  const L = 0.3, C = 0.5, H = 0.7;
  const map: Record<number, [number, number][]> = {
    1: [[C, C]],
    2: [[L, L], [H, H]],
    3: [[L, L], [C, C], [H, H]],
    4: [[L, L], [H, L], [L, H], [H, H]],
    5: [[L, L], [H, L], [C, C], [L, H], [H, H]],
    6: [[L, L], [L, C], [L, H], [H, L], [H, C], [H, H]],
    7: [[L, L], [L, C], [L, H], [H, L], [H, C], [H, H], [C, C]],
  };
  return map[Math.max(1, Math.min(7, n))];
}

const INK = '#1b2310';

function Shape({ face, matrix, clipId }: { face: FaceDeco; matrix: string; clipId: string }) {
  const filled = face.style === 'filled';
  const stroke = {
    fill: filled ? INK : 'none',
    stroke: INK,
    strokeWidth: 1.7,
    strokeLinejoin: 'round' as const,
    strokeDasharray: face.style === 'dashed' ? '4 2.5' : undefined,
    vectorEffect: 'non-scaling-stroke' as const,
  };
  // garde-fou : une forme ne doit jamais déborder de la face et masquer le cube
  const s = Math.min(Math.max(face.scale, 0.2), 1.25);
  const inner = `rotate(${face.angle} 0.5 0.5) translate(0.5 0.5) scale(${s}) translate(-0.5 -0.5)`;

  return (
    <g transform={matrix}>
      {face.frame && (
        <rect
          x={0.12}
          y={0.12}
          width={0.76}
          height={0.76}
          fill="none"
          stroke={INK}
          strokeWidth={1.3}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {face.mode === 'pips' ? (
        pipPositions(face.count).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.075} fill={INK} />)
      ) : face.mode === 'fill' ? (
        // remplissage de bas en haut via un dégradé borné PAR la forme (pas de clip)
        (() => {
          const frac = Math.max(0, Math.min(1, face.fillFrac ?? 1));
          const def = SHAPE_EL[face.shape];
          const paint = {
            fill: `url(#${clipId})`,
            stroke: INK,
            strokeWidth: 1.7,
            strokeLinejoin: 'round' as const,
            vectorEffect: 'non-scaling-stroke' as const,
          };
          return (
            <g transform={inner}>
              <linearGradient id={clipId} x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor={INK} />
                <stop offset={frac} stopColor={INK} />
                <stop offset={frac} stopColor={INK} stopOpacity="0" />
                <stop offset="1" stopColor={INK} stopOpacity="0" />
              </linearGradient>
              {def.tag === 'polygon' ? (
                <polygon points={def.attr} {...paint} />
              ) : (
                <path d={def.attr} {...paint} />
              )}
            </g>
          );
        })()
      ) : face.mode === 'move' ? (
        // petit marqueur plein positionné sur une case de l'anneau du pourtour
        (() => {
          const [cx, cy] = RING[((face.pos ?? 0) % RING.length + RING.length) % RING.length];
          const def = SHAPE_EL[face.shape];
          const tf = `translate(${(cx - 0.5).toFixed(3)} ${(cy - 0.5).toFixed(3)}) translate(0.5 0.5) scale(0.34) translate(-0.5 -0.5)`;
          const paint = { fill: INK, stroke: INK, strokeWidth: 1.7, strokeLinejoin: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
          return (
            <g transform={tf}>
              {def.tag === 'polygon' ? <polygon points={def.attr} {...paint} /> : <path d={def.attr} {...paint} />}
            </g>
          );
        })()
      ) : (
        <g transform={inner}>
          {face.mode === 'polygon' ? (
            <polygon points={regularPolygon(face.sides)} {...stroke} />
          ) : SHAPE_EL[face.shape].tag === 'polygon' ? (
            <polygon points={SHAPE_EL[face.shape].attr} {...stroke} />
          ) : (
            <path d={SHAPE_EL[face.shape].attr} {...stroke} />
          )}
          {/* forme secondaire (combinaison) : plus petite, au centre */}
          {face.inner &&
            (SHAPE_EL[face.inner].tag === 'polygon' ? (
              <polygon
                points={SHAPE_EL[face.inner].attr}
                {...stroke}
                transform="translate(0.5 0.5) scale(0.45) translate(-0.5 -0.5)"
              />
            ) : (
              <path
                d={SHAPE_EL[face.inner].attr}
                {...stroke}
                transform="translate(0.5 0.5) scale(0.45) translate(-0.5 -0.5)"
              />
            ))}
        </g>
      )}
    </g>
  );
}

interface Props {
  cube?: DecoCubeVisual;
  hidden?: boolean;
  className?: string;
}

/** Cube isométrique portant une forme/polygone/pastilles/remplissage sur chaque face. */
export default function DecoCube({ cube, hidden, className }: Props) {
  // useId() contient des « : » qui cassent les références url(#id) de clip-path -> on les retire
  const id = useId().replace(/:/g, '');
  return (
    <svg
      viewBox="0 0 120 130"
      className={className}
      role="img"
      aria-label={hidden ? 'cube inconnu' : 'cube décoré'}
      preserveAspectRatio="xMidYMid meet"
    >
      <polygon points={TOP} fill="#d7dfbf" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={LEFT} fill="#aab784" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points={RIGHT} fill="#93a268" stroke="#2f3720" strokeWidth="1.5" strokeLinejoin="round" />
      {hidden || !cube ? (
        <text x="60" y="80" textAnchor="middle" fontSize="46" fontWeight="800" fill="#2f3720">
          ?
        </text>
      ) : (
        <>
          <Shape face={cube.top} matrix={M_TOP} clipId={`${id}-t`} />
          <Shape face={cube.left} matrix={M_LEFT} clipId={`${id}-l`} />
          <Shape face={cube.right} matrix={M_RIGHT} clipId={`${id}-r`} />
        </>
      )}
    </svg>
  );
}
