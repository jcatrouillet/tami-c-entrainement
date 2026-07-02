import type { TestType } from '../types';

export interface TestConfig {
  id: TestType;
  /** numéro d'ordre dans l'examen TAMI-C complet */
  order: number;
  label: string;
  short: string;
  /** description courte affichée sur les cartes */
  blurb: string;
  /** ce qui est évalué (détail) */
  details: string;
  /** nombre de questions en mode examen */
  examCount: number;
  /** durée de l'examen en secondes */
  examTimeSec: number;
  /** couleur d'accent (classe tailwind de fond) */
  accent: string;
  /** icône (emoji léger, remplacé par SVG dans l'UI au besoin) */
  emoji: string;
  /** fait partie des 6 épreuves officielles du TAMI-C (incluses dans l'examen complet) */
  official: boolean;
}

// Barème officiel estimé (cf. docs/index-sources-et-bareme.md)
export const SCORING = {
  correct: 1,
  wrong: -0.25,
  blank: 0,
} as const;

export const TESTS: Record<TestType, TestConfig> = {
  francais: {
    id: 'francais',
    order: 1,
    label: 'Français (verbal)',
    short: 'Français',
    blurb: 'Synonymes, antonymes et intrus.',
    details: 'Vocabulaire courant et soutenu : trouver le synonyme, l’antonyme ou l’intrus.',
    examCount: 31,
    examTimeSec: 8 * 60,
    accent: 'bg-sky-600',
    emoji: '📖',
    official: true,
  },
  arithmetique: {
    id: 'arithmetique',
    order: 2,
    label: 'Arithmétique',
    short: 'Maths',
    blurb: 'Pourcentages, proportions, vitesse.',
    details: 'Calcul mental, règle de trois, pourcentages, vitesse–temps–distance, conversions.',
    examCount: 17,
    examTimeSec: 12 * 60,
    accent: 'bg-amber-600',
    emoji: '🧮',
    official: true,
  },
  raisonnement: {
    id: 'raisonnement',
    order: 3,
    label: 'Raisonnement (cubes)',
    short: 'Cubes',
    blurb: 'Compléter une suite logique de cubes.',
    details: 'Repérer la règle de transformation d’une suite de cubes et trouver le suivant.',
    examCount: 25,
    examTimeSec: 14 * 60,
    accent: 'bg-rose-600',
    emoji: '🧩',
    official: true,
  },
  spatial: {
    id: 'spatial',
    order: 4,
    label: 'Spatial (3D & rotation)',
    short: 'Spatial',
    blurb: 'Rotations, solides et patrons de cubes.',
    details:
      'Rotations/symétries d’un damier 5×5, comptage des faces d’un solide, et pliage de patrons de cubes.',
    examCount: 25,
    examTimeSec: 7 * 60,
    accent: 'bg-violet-600',
    emoji: '🔲',
    official: true,
  },
  attention: {
    id: 'attention',
    order: 5,
    label: 'Attention',
    short: 'Attention',
    blurb: 'Repérer la suite différente.',
    details: 'Parmi 4 suites de caractères, trouver la différente — ou « toutes identiques ».',
    examCount: 40,
    examTimeSec: 3 * 60 + 30,
    accent: 'bg-teal-600',
    emoji: '🎯',
    official: true,
  },
  codage: {
    id: 'codage',
    order: 6,
    label: 'Vitesse de codage',
    short: 'Codage',
    blurb: 'Restituer le code d’un mot.',
    details: 'Une grille associe 12 mots à des codes ; restituer le code du mot demandé, vite.',
    examCount: 45,
    examTimeSec: 2 * 60 + 30,
    accent: 'bg-emerald-600',
    emoji: '⌨️',
    official: true,
  },
  logique: {
    id: 'logique',
    order: 7,
    label: 'Logique verbale',
    short: 'Logique',
    blurb: 'Raisonnement sur énoncés (hiérarchies, suites, analogies).',
    details:
      'Raisonnement à partir de textes : ordre hiérarchique, suites logiques de termes, analogies et déductions.',
    examCount: 20,
    examTimeSec: 10 * 60,
    accent: 'bg-indigo-600',
    emoji: '🧠',
    official: false,
  },
};

/** Liste ordonnée pour l'examen complet et les menus. */
export const TEST_LIST = Object.values(TESTS).sort((a, b) => a.order - b.order);

/** Nombre de questions par défaut en mode entraînement (plus court). */
export const TRAINING_DEFAULT_COUNT = 10;
