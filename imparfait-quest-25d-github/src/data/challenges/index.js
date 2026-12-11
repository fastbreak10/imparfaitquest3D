/**
 * Banque centrale des défis pédagogiques d'IMPARFAIT QUEST.
 * Combine les 5 mondes (315 défis) + les défis du tutoriel,
 * gère la sélection aléatoire contrôlée (équitable et sans répétition)
 * et autorise un fichier JSON/CSV externe éditable par l'enseignante.
 */

import { WORLD1_CHALLENGES } from './world1Challenges.js';
import { WORLD2_CHALLENGES } from './world2Challenges.js';
import { WORLD3_CHALLENGES } from './world3Challenges.js';
import { WORLD4_CHALLENGES } from './world4Challenges.js';
import { WORLD5_CHALLENGES } from './world5Challenges.js';

export const TUTORIAL_CHALLENGES = [
  {
    id: 'tut_001',
    world: 'tutorial',
    category: 'tutoriel',
    difficulty: 1,
    format: 'mcq',
    prompt: 'Premier défi ! Complète pour réparer le petit pont : « Jadis, je ___ vers la grande horloge. » (marcher)',
    choices: ['marchais', 'marchait', 'marchions', 'marchaient'],
    answer: 'marchais',
    hint: 'Avec « je », l’imparfait se termine toujours par -ais.',
    explanation: 'Bravo ! Avec « je », on ajoute toujours la terminaison -ais au radical : je marchais.',
    analysis: { subject: 'je', radical: 'march', ending: 'ais' },
  },
  {
    id: 'tut_002',
    world: 'tutorial',
    category: 'tutoriel',
    difficulty: 1,
    format: 'builder',
    prompt: 'Ouvre ce coffre en assemblant : Sujet « Nous » + radical « chant- » (chanter).',
    radical: 'chant',
    choices: ['ons', 'ions', 'iez', 'aient'],
    answer: 'ions',
    hint: 'À l’imparfait, on entend un [j] avant -ons : -ions !',
    explanation: 'Exactement ! Avec « nous », la terminaison de l’imparfait est toujours -ions : nous chantions.',
    analysis: { subject: 'Nous', radical: 'chant', ending: 'ions' },
  },
  {
    id: 'tut_003',
    world: 'tutorial',
    category: 'tutoriel',
    difficulty: 1,
    format: 'mcq',
    prompt: 'Active le portail du tutoriel : « Camille et Carl ___ ensemble les étoiles. » (observer)',
    choices: ['observaient', 'observait', 'observions', 'observais'],
    answer: 'observaient',
    hint: '« Camille et Carl » = « ils » (3e personne du pluriel).',
    explanation: 'Parfait ! « Camille et Carl » correspond à « ils », donc terminaison -aient : observaient.',
    analysis: { subject: 'Camille et Carl (ils)', radical: 'observ', ending: 'aient' },
  },
];

export const CHALLENGES_BY_WORLD = {
  1: WORLD1_CHALLENGES,
  2: WORLD2_CHALLENGES,
  3: WORLD3_CHALLENGES,
  4: WORLD4_CHALLENGES,
  5: WORLD5_CHALLENGES,
};

export const ALL_CHALLENGES = [
  ...WORLD1_CHALLENGES,
  ...WORLD2_CHALLENGES,
  ...WORLD3_CHALLENGES,
  ...WORLD4_CHALLENGES,
  ...WORLD5_CHALLENGES,
];

let customOverrides = null;

/**
 * Permet à l'enseignante d'ajouter ou remplacer des défis via data/custom-challenges.json
 * sans modifier le moteur du jeu.
 */
export async function loadTeacherCustomChallenges() {
  try {
    const resp = await fetch('src/data/custom-challenges.json', { cache: 'no-store' });
    if (!resp.ok) return;
    const data = await resp.json();
    if (Array.isArray(data?.challenges) && data.challenges.length > 0) {
      customOverrides = data.challenges;
    }
  } catch {
    // Aucun fichier personnalisé ou mode offline : on utilise la banque intégrée.
  }
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Sélection aléatoire contrôlée :
 * - Répartit les défis équitablement entre les catégories pédagogiques du monde
 * - Assure une progression douce (difficulté 1 -> 2 -> 3)
 * - Évite de reposer les questions déjà vues dans les parties précédentes (stockées en session/localStorage)
 */
export function drawWorldChallenges(worldNumber, count = 9, recentlySeenIds = new Set()) {
  if (worldNumber === 'tutorial') {
    return TUTORIAL_CHALLENGES.slice(0, count);
  }

  let pool = [...(CHALLENGES_BY_WORLD[worldNumber] || [])];
  if (customOverrides) {
    const customForWorld = customOverrides.filter((c) => c.world === worldNumber);
    if (customForWorld.length > 0) {
      const overrideMap = new Map(customForWorld.map((c) => [c.id, c]));
      pool = pool.map((c) => overrideMap.get(c.id) || c);
      for (const c of customForWorld) {
        if (!pool.some((p) => p.id === c.id)) pool.push(c);
      }
    }
  }

  // Séparer les non vus des récemment vus pour varier d'une partie à l'autre
  const fresh = pool.filter((c) => !recentlySeenIds.has(c.id));
  const workingPool = fresh.length >= count ? fresh : pool;

  // Regrouper par catégorie pour garantir l'équilibre pédagogique
  const byCategory = new Map();
  for (const item of workingPool) {
    if (!byCategory.has(item.category)) byCategory.set(item.category, []);
    byCategory.get(item.category).push(item);
  }

  const selected = [];
  const categories = shuffleArray([...byCategory.keys()]);

  // Tirage équilibré en tourniquet par catégorie
  let round = 0;
  while (selected.length < count && round < 20) {
    let addedInRound = false;
    for (const cat of categories) {
      if (selected.length >= count) break;
      const list = shuffleArray(byCategory.get(cat));
      const candidate = list.find((item) => !selected.some((s) => s.id === item.id));
      if (candidate) {
        selected.push(candidate);
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }

  // Compléter si nécessaire
  if (selected.length < count) {
    for (const item of shuffleArray(pool)) {
      if (selected.length >= count) break;
      if (!selected.some((s) => s.id === item.id)) selected.push(item);
    }
  }

  // Trier par difficulté croissante pour une belle courbe de progression dans le monde
  return selected.sort((a, b) => (a.difficulty || 1) - (b.difficulty || 1));
}

export function findChallengeById(id) {
  return ALL_CHALLENGES.find((c) => c.id === id) || TUTORIAL_CHALLENGES.find((c) => c.id === id) || null;
}
