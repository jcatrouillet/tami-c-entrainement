// Types partagés de l'application TAMI-C

export type TestType =
  | 'francais'
  | 'arithmetique'
  | 'raisonnement'
  | 'spatial'
  | 'attention'
  | 'codage'
  | 'logique';

export type Mode = 'entrainement' | 'examen';

// --- Représentations visuelles d'une question ou d'un choix ---

/** Damier 5×5 (test spatial). Matrice de booléens (true = case noire). */
export interface GridVisual {
  kind: 'grid';
  cells: boolean[][];
  /** étirement des cases : 'wide' = damier plus long que large (difficulté supplémentaire) */
  stretch?: 'wide';
}

/** Un cube isométrique : symboles sur les 3 faces visibles (haut, gauche, droite). */
export interface CubeVisual {
  kind: 'cube';
  top: string;
  left: string;
  right: string;
}

/** Une suite de cubes (test raisonnement). Le dernier élément peut être « ? ». */
export interface CubeSequenceVisual {
  kind: 'cube-sequence';
  cubes: CubeVisual[];
  /** index masqué (point d'interrogation) dans la suite, généralement le dernier */
  hiddenIndex: number;
}

/** Un solide composé de cubes unité (test : compter les faces). */
export interface SolidVisual {
  kind: 'solid';
  cubes: { x: number; y: number; z: number }[];
}

/** Un patron (cube déplié à plat) : symboles posés sur une grille en croix. */
export interface NetVisual {
  kind: 'net';
  cells: { col: number; row: number; symbol: string }[];
}

/** Une forme orientable posée sur une face de cube (test cubes). */
export type DecoShape = 'triangle' | 'arrow' | 'flag' | 'semicircle' | 'ell' | 'chevron' | 'tee';

/** Style de contour d'une forme : trait plein, pointillés, ou rempli. */
export type DecoStyle = 'outline' | 'dashed' | 'filled';

/**
 * Contenu d'une face : forme orientée, forme à remplissage progressif, polygone
 * régulier (qui se complète), ou pastilles.
 */
export type FaceMode = 'shape' | 'fill' | 'polygon' | 'pips' | 'move';

export interface FaceDeco {
  mode: FaceMode;
  style: DecoStyle;
  /** cadre carré autour de la forme (décor) */
  frame: boolean;
  angle: number; // 0, 90, 180, 270 (modes shape/polygon)
  scale: number; // taille relative (1 = base) — pour la croissance
  shape: DecoShape; // mode 'shape' / 'fill'
  sides: number; // mode 'polygon' : nombre de côtés (3..6)
  count: number; // mode 'pips' : nombre de pastilles (1..7)
  /** mode 'fill' : fraction remplie de bas en haut (0..1) */
  fillFrac?: number;
  /** mode 'move' : index de position sur l'anneau de 8 cases du pourtour de la face */
  pos?: number;
  /** forme secondaire dessinée à l'intérieur (résultat d'une combinaison) */
  inner?: DecoShape;
}

/** Cube « décoré » : une forme orientée + pleine/vide sur chacune des 3 faces visibles. */
export interface DecoCubeVisual {
  kind: 'deco-cube';
  top: FaceDeco;
  left: FaceDeco;
  right: FaceDeco;
}

/** Suite de cubes décorés, affichée en grille (2×2, 3×2…). */
export interface DecoSequenceVisual {
  kind: 'deco-sequence';
  cubes: DecoCubeVisual[];
  hiddenIndex: number;
  /** nombre de colonnes de la grille (lecture ligne par ligne) */
  cols: number;
}

export type Visual =
  | GridVisual
  | CubeVisual
  | CubeSequenceVisual
  | SolidVisual
  | NetVisual
  | DecoCubeVisual
  | DecoSequenceVisual;

// --- Modèle de question commun ---

export interface Choice {
  id: string;
  /** texte de la proposition (ex. réponse numérique, mot, code) */
  text?: string;
  /** ou représentation visuelle (grille / cube) */
  visual?: Visual;
}

export interface Question {
  id: string;
  type: TestType;
  /** énoncé textuel */
  promptText: string;
  /** support visuel de l'énoncé (grille à transformer, suite de cubes…) */
  promptVisual?: Visual;
  /** grille mots↔codes affichée en continu (test codage) */
  reference?: { kind: 'coding-grid'; entries: { word: string; code: string }[] };
  choices: Choice[];
  /** id(s) de la/les bonne(s) réponse(s) */
  correct: string[];
  /** vrai si plusieurs réponses sont attendues (patrons de cubes) */
  multi?: boolean;
  /** explication affichée en correction */
  explanation: string;
}

// --- Réponse de l'utilisateur à une question ---

export interface AnswerState {
  /** ids choisis par l'utilisateur (vide = non répondu) */
  selected: string[];
  flagged: boolean;
}

// --- Historique / statistiques ---

export interface Attempt {
  id: string;
  date: number; // timestamp
  mode: Mode;
  test: TestType | 'complet';
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  score: number; // barème négatif appliqué
  maxScore: number;
  durationSec: number;
}
