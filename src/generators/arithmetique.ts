import type { Question } from '../types';
import type { RNG } from './rng';
import { uid } from './rng';
import { buildTextChoices } from './common';

// Mise en forme des nombres à la française (espace fine, virgule décimale).
function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace('.', ',');
  // séparateur de milliers (espace) pour la partie entière
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
const euro = (n: number) => `${fmt(n)} €`;

type Template = (rng: RNG) => {
  prompt: string;
  correct: string;
  distractors: string[];
  explanation: string;
};

// 1) Remise / hausse en pourcentage
const percentChange: Template = (rng) => {
  const base = rng.int(4, 40) * 5; // multiple de 5
  const pct = rng.pick([5, 10, 15, 20, 25, 30, 40]);
  const hausse = rng.chance(0.4);
  const factor = hausse ? 1 + pct / 100 : 1 - pct / 100;
  const result = Math.round(base * factor * 100) / 100;
  const prompt = hausse
    ? `Un article à ${euro(base)} augmente de ${pct} %. Quel est son nouveau prix ?`
    : `Un article à ${euro(base)} subit une remise de ${pct} %. Quel est le prix final ?`;
  const wrongDir = Math.round(base * (hausse ? 1 - pct / 100 : 1 + pct / 100) * 100) / 100;
  return {
    prompt,
    correct: euro(result),
    distractors: [
      euro(wrongDir),
      euro(base - pct), // confond % et valeur absolue
      euro(Math.round(base * (1 + pct / 100 / 2) * 100) / 100),
      euro(base),
    ],
    explanation: `${fmt(base)} × ${hausse ? '(1 + ' : '(1 − '}${pct}/100) = ${fmt(base)} × ${fmt(factor)} = ${euro(result)}.`,
  };
};

// 2) Règle de trois / proportionnalité inverse (ouvriers)
const ruleOfThree: Template = (rng) => {
  const inverse = rng.chance(0.5);
  if (inverse) {
    const a = rng.int(2, 6);
    const h = rng.pick([12, 18, 24, 36, 48, 60]);
    const b = rng.pick([2, 3, 4, 6].filter((x) => x !== a && (a * h) % x === 0)) ?? a + 1;
    const res = (a * h) / b;
    return {
      prompt: `${a} ouvriers construisent un mur en ${h} h. Combien d’heures pour ${b} ouvriers (même rythme) ?`,
      correct: `${fmt(res)} h`,
      distractors: [
        `${fmt((b * h) / a)} h`,
        `${fmt(h)} h`,
        `${fmt(h * (b / a))} h`,
        `${fmt(res + a)} h`,
      ],
      explanation: `Proportionnalité inverse : ${a}×${h} = ${b}×t, donc t = ${a}×${h} / ${b} = ${fmt(res)} h.`,
    };
  }
  const unit = rng.int(2, 9);
  const q1 = rng.int(3, 8);
  const price1 = unit * q1;
  const q2 = rng.int(q1 + 2, q1 + 12);
  const res = unit * q2;
  return {
    prompt: `${q1} cahiers coûtent ${euro(price1)}. Combien coûtent ${q2} cahiers au même prix unitaire ?`,
    correct: euro(res),
    distractors: [euro(price1 + q2), euro(unit * (q2 - q1)), euro(res + unit), euro(res - unit)],
    explanation: `Prix unitaire = ${euro(price1)} / ${q1} = ${euro(unit)}. Pour ${q2} : ${q2} × ${euro(unit)} = ${euro(res)}.`,
  };
};

// 3) Vitesse – temps – distance
const speed: Template = (rng) => {
  const kind = rng.int(0, 2);
  if (kind === 0) {
    // vitesse à partir distance/temps
    const v = rng.pick([40, 45, 50, 60, 72, 80, 90]);
    const tMin = rng.pick([30, 45, 60, 90, 120, 150]);
    const d = (v * tMin) / 60;
    const hLabel = tMin % 60 === 0 ? `${tMin / 60} h` : `${Math.floor(tMin / 60)} h ${tMin % 60}`;
    return {
      prompt: `Un train parcourt ${fmt(d)} km en ${hLabel}. Quelle est sa vitesse moyenne ?`,
      correct: `${fmt(v)} km/h`,
      distractors: [
        `${fmt(v + 10)} km/h`,
        `${fmt(d / (tMin / 60) / 2)} km/h`,
        `${fmt(v - 5)} km/h`,
        `${fmt((d / tMin) * 60 + 15)} km/h`,
      ],
      explanation: `v = d / t = ${fmt(d)} / ${fmt(tMin / 60)} = ${fmt(v)} km/h.`,
    };
  }
  if (kind === 1) {
    // distance à partir vitesse*temps
    const v = rng.pick([50, 60, 80, 90, 100, 110, 120]);
    const tH = rng.pick([1.5, 2, 2.5, 3]);
    const d = v * tH;
    return {
      prompt: `Une voiture roule à ${fmt(v)} km/h pendant ${fmt(tH)} h. Quelle distance parcourt-elle ?`,
      correct: `${fmt(d)} km`,
      distractors: [`${fmt(v + tH)} km`, `${fmt(d / 2)} km`, `${fmt(v * (tH + 1))} km`, `${fmt(d - v)} km`],
      explanation: `d = v × t = ${fmt(v)} × ${fmt(tH)} = ${fmt(d)} km.`,
    };
  }
  // temps à partir distance/vitesse
  const v = rng.pick([60, 80, 90, 100, 120]);
  const tH = rng.pick([2, 3, 4, 5]);
  const d = v * tH;
  return {
    prompt: `Un trajet de ${fmt(d)} km est parcouru à ${fmt(v)} km/h. Combien de temps dure-t-il ?`,
    correct: `${fmt(tH)} h`,
    distractors: [`${fmt(tH + 1)} h`, `${fmt(d / (v / 2))} h`, `${fmt(tH - 0.5)} h`, `${fmt(d / v + 1)} h`],
    explanation: `t = d / v = ${fmt(d)} / ${fmt(v)} = ${fmt(tH)} h.`,
  };
};

// 4) Conversions d'unités
const conversion: Template = (rng) => {
  const kind = rng.int(0, 2);
  if (kind === 0) {
    const km = rng.int(2, 25) / 2;
    return {
      prompt: `Combien de mètres représentent ${fmt(km)} km ?`,
      correct: `${fmt(km * 1000)} m`,
      distractors: [`${fmt(km * 100)} m`, `${fmt(km * 10000)} m`, `${fmt(km * 1000 / 2)} m`, `${fmt(km * 1000 + 100)} m`],
      explanation: `1 km = 1000 m, donc ${fmt(km)} km = ${fmt(km * 1000)} m.`,
    };
  }
  if (kind === 1) {
    const kg = rng.int(1, 8);
    const g = rng.pick([0, 250, 500, 750]);
    const total = kg * 1000 + g;
    return {
      prompt: `Convertissez ${fmt(kg)} kg ${g ? fmt(g) + ' g' : ''} en grammes.`,
      correct: `${fmt(total)} g`,
      distractors: [`${fmt(kg * 100 + g)} g`, `${fmt(total + 1000)} g`, `${fmt(kg * 1000)} g`, `${fmt(total - 100)} g`],
      explanation: `1 kg = 1000 g : ${fmt(kg)}×1000 + ${fmt(g)} = ${fmt(total)} g.`,
    };
  }
  const min = rng.pick([90, 120, 135, 150, 180, 210, 240]);
  const h = Math.floor(min / 60);
  const m = min % 60;
  return {
    prompt: `Combien font ${fmt(min)} minutes en heures et minutes ?`,
    correct: m ? `${h} h ${m}` : `${h} h`,
    distractors: [`${h + 1} h`, `${h} h ${(m + 10) % 60}`, `${fmt(min / 100)} h`, `${h - 1} h ${m}`],
    explanation: `${fmt(min)} / 60 = ${h} h reste ${m} min.`,
  };
};

// 5) Fraction / part d'un total
const fraction: Template = (rng) => {
  const denom = rng.pick([3, 4, 5, 6, 8]);
  const num = rng.int(1, denom - 1);
  const total = denom * rng.int(4, 20);
  const res = (total * num) / denom;
  return {
    prompt: `Quel est le ${num}/${denom} de ${fmt(total)} ?`,
    correct: fmt(res),
    distractors: [fmt(total / denom), fmt(res + num), fmt(total - res), fmt(res * 2 <= total ? res * 2 : res - num)],
    explanation: `${num}/${denom} × ${fmt(total)} = ${fmt(total)} ÷ ${denom} × ${num} = ${fmt(res)}.`,
  };
};

// 6) Calcul mental (suite d'opérations)
const mental: Template = (rng) => {
  const a = rng.int(6, 19);
  const b = rng.int(3, 12);
  const c = rng.int(2, 9);
  const res = a * b + c;
  return {
    prompt: `Calculez : ${a} × ${b} + ${c} = ?`,
    correct: fmt(res),
    distractors: [fmt(a * b), fmt(a * (b + c)), fmt(res + 10), fmt(a * b - c)],
    explanation: `${a} × ${b} = ${a * b}, puis + ${c} = ${res}.`,
  };
};

// 7) Priorités opératoires (parenthèses)
const parentheses: Template = (rng) => {
  const a = rng.int(2, 12);
  const b = rng.int(2, 12);
  const c = rng.int(2, 9);
  const kind = rng.int(0, 2);
  let prompt: string;
  let res: number;
  let trap: number; // résultat si l'on ignore les priorités (de gauche à droite)
  if (kind === 0) {
    // (a + b) × c
    res = (a + b) * c;
    trap = a + b * c;
    prompt = `Calculez : (${a} + ${b}) × ${c} = ?`;
  } else if (kind === 1) {
    // a × (b − c)
    const big = Math.max(b, c) + rng.int(1, 4);
    const small = rng.int(1, big - 1);
    res = a * (big - small);
    trap = a * big - small;
    prompt = `Calculez : ${a} × (${big} − ${small}) = ?`;
  } else {
    // a + b × c (sans parenthèses : tester la priorité de ×)
    res = a + b * c;
    trap = (a + b) * c;
    prompt = `Calculez : ${a} + ${b} × ${c} = ?`;
  }
  return {
    prompt,
    correct: fmt(res),
    distractors: [fmt(trap), fmt(res + c), fmt(res - a), fmt(res + 10)],
    explanation:
      kind === 2
        ? `La multiplication est prioritaire : on calcule ${b} × ${c} d’abord, puis on ajoute ${a} → ${fmt(res)}.`
        : `On calcule d’abord la parenthèse, puis le reste → ${fmt(res)}.`,
  };
};

// 8) Problèmes en contexte militaire (vitesse, rations, effectifs, logistique)
const military: Template = (rng) => {
  const kind = rng.int(0, 4);
  if (kind === 0) {
    // marche : distance = vitesse × temps
    const v = rng.pick([4, 5, 6]);
    const h = rng.int(3, 9);
    const d = v * h;
    return {
      prompt: `Une section marche ${h} h à ${v} km/h. Combien de kilomètres a-t-elle parcourus ?`,
      correct: `${fmt(d)} km`,
      distractors: [`${fmt(v + h)} km`, `${fmt(d / 2)} km`, `${fmt(d + v)} km`, `${fmt(v * (h + 1))} km`],
      explanation: `Distance = vitesse × temps = ${v} × ${h} = ${fmt(d)} km.`,
    };
  }
  if (kind === 1) {
    // rations : total = rations/jour × soldats × jours
    const soldats = rng.pick([10, 12, 20, 24, 30]);
    const jours = rng.int(2, 6);
    const total = soldats * jours;
    return {
      prompt: `Dans une compagnie de ${soldats} soldats, chaque soldat reçoit 1 ration par jour. Combien de rations faut-il pour ${jours} jours ?`,
      correct: `${fmt(total)}`,
      distractors: [`${fmt(soldats + jours)}`, `${fmt(soldats)}`, `${fmt(total + soldats)}`, `${fmt(total - jours)}`],
      explanation: `${soldats} soldats × 1 ration × ${jours} jours = ${fmt(total)} rations.`,
    };
  }
  if (kind === 2) {
    // effectifs : sections de n soldats
    const parSection = rng.pick([8, 10, 12]);
    const sections = rng.int(3, 8);
    const total = parSection * sections;
    return {
      prompt: `Un bataillon compte ${sections} sections de ${parSection} soldats. Quel est l’effectif total ?`,
      correct: `${fmt(total)}`,
      distractors: [`${fmt(parSection + sections)}`, `${fmt(total + parSection)}`, `${fmt(total - parSection)}`, `${fmt(parSection * (sections + 1))}`],
      explanation: `${sections} × ${parSection} = ${fmt(total)} soldats.`,
    };
  }
  if (kind === 3) {
    // carburant : consommation
    const conso = rng.pick([8, 10, 12, 15]); // L / 100 km
    const dist = rng.pick([100, 150, 200, 250, 300]);
    const total = (conso * dist) / 100;
    return {
      prompt: `Un véhicule consomme ${conso} L aux 100 km. Combien de litres pour un trajet de ${dist} km ?`,
      correct: `${fmt(total)} L`,
      distractors: [`${fmt(conso)} L`, `${fmt(total + conso)} L`, `${fmt(total / 2)} L`, `${fmt(total + 10)} L`],
      explanation: `${conso} × ${dist} / 100 = ${fmt(total)} L.`,
    };
  }
  // munitions : répartition (division)
  const parSoldat = rng.pick([15, 20, 25, 30]);
  const soldats = rng.pick([4, 5, 6, 8, 10]);
  const total = parSoldat * soldats;
  return {
    prompt: `On distribue ${fmt(total)} cartouches à parts égales entre ${soldats} soldats. Combien chacun en reçoit-il ?`,
    correct: `${fmt(parSoldat)}`,
    distractors: [`${fmt(parSoldat + soldats)}`, `${fmt(total / (soldats + 1))}`, `${fmt(parSoldat - 5)}`, `${fmt(parSoldat + 10)}`],
    explanation: `${fmt(total)} ÷ ${soldats} = ${fmt(parSoldat)} cartouches par soldat.`,
  };
};

const TEMPLATES: Template[] = [percentChange, ruleOfThree, speed, conversion, fraction, mental, parentheses, military];

/** Génère une question d'arithmétique. `difficulty` 0→1 ajuste le tirage. */
export function generateArithmetique(rng: RNG, difficulty = 0.5): Question {
  // Aux difficultés élevées, on privilégie %, règle de trois et vitesse.
  const pool =
    difficulty > 0.6
      ? [percentChange, ruleOfThree, speed, parentheses, military, fraction]
      : TEMPLATES;
  const t = rng.pick(pool);
  const { prompt, correct, distractors, explanation } = t(rng);
  const { choices, correctId } = buildTextChoices(rng, correct, distractors);
  return {
    id: uid('ar'),
    type: 'arithmetique',
    promptText: prompt,
    choices,
    correct: [correctId],
    explanation,
  };
}
