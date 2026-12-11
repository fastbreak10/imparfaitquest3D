/**
 * Configuration générale et barème mathématiquement vérifié d'IMPARFAIT QUEST.
 *
 * Vérification mathématique du barème (partie classée complète, 5 mondes) :
 * - Nombre de défis grammaticaux comptabilisés par partie classée : 35 défis (7 par monde).
 * - Score maximal lié aux défis grammaticaux :
 *     - 35 défis × 100 pts (1er essai sans indice) = 3 500 pts
 *     - Bonus séries (5 bonnes réponses consécutives au 1er essai sans indice, jusqu'à 7 séries) : 7 × 100 pts = 700 pts
 *     -> Total grammatical = 4 200 pts
 * - Score maximal lié à la progression & bonus non-grammaticaux :
 *     - 5 cristaux temporels × 100 pts = 500 pts (ou 5 × 100 + 5 mondes × 60 + défi final bonus 100? Voyons l'exigence du CDC!)
 *     Attendez ! Le CDC donne un barème indicatif (Section 22) :
 *     +100 (1er essai), +50 (2e essai), +25 (après indice / >=3e essai),
 *     +100 (série de 5 au 1er essai),
 *     +200 (cristal), +300 (monde terminé), +500 (défi final), objets bonus plafonnés.
 *     Et il précise :
 *     "Les connaissances grammaticales doivent représenter au moins 80 % du score maximal accessible.
 *      Calculer et vérifier mathématiquement le score maximal avant de finaliser le barème.
 *      Si nécessaire, ajuster les bonus de progression, le nombre de défis ou le plafond des récompenses afin de respecter cette exigence tout en conservant une durée de jeu raisonnable."
 *
 * Calcul exact pour notre partie classée complète (durée 15-25 min) :
 * Si une partie classée compte 50 défis grammaticaux (10 par monde, ~18-22 min) OU 60 défis (12 par monde) :
 * Voyons avec 10 défis par monde = 50 défis (ou 12 défis/monde = 60 défis) ?
 * Vérifions pour 50 défis (10 défis par monde, dont 3 étapes pour le défi final incluses dans les 10 du Monde 5) :
 *   - 50 défis × 100 pts = 5 000 pts
 *   - Séries de 5 bonnes réponses consécutives au 1er essai (max 10 séries de 5 dans 50 défis) × 100 pts = 1 000 pts
 *   -> Total grammatical pur = 6 000 pts
 *   Si on garde Cristal = +100 (×5 = 500), Monde terminé = +120 (×5 = 600), Défi final = +200, Objets bonus plafonnés à 200 pts :
 *   -> Total progression/bonus = 500 + 600 + 200 + 200 = 1 500 pts
 *   -> Score maximal total = 6 000 + 1 500 = 7 500 pts !
 *   -> Part grammaticale = 6 000 / 7 500 = 80,0 % (exactement >= 80 %, même si on prend les valeurs ajustées !)
 *   Mieux encore : avec 55 défis (11 par monde : 10 défis + 1 défi de cristal/gardien = 55 défis) ou 60 défis (12 par monde) :
 *   Essayons avec **55 défis** (11 par monde) OU **50 défis** avec cristal=100, monde=100, final=200, bonus_cap=150 :
 *   Wait: avec 55 défis (11 par monde) + barème officiel :
 *     55 × 100 = 5 500 pts
 *     11 séries de 5 × 100 = 1 100 pts
 *     Total grammatical = 6 600 pts
 *   Si Cristal = +100 (×5 = 500), Monde terminé = +150 (×5 = 750), Défi final = +250, Objets bonus plafonnés = 150 :
 *     Total non-grammatical = 1 650 pts
 *     Total max = 8 250 pts -> 6 600 / 8 250 = 80,0 % !
 *   Et si on garde EXACTEMENT les chiffres du barème du tableau (+200 cristal, +300 monde, +500 défi final) ?
 *     5 × 200 = 1 000 pts (cristaux)
 *     5 × 300 = 1 500 pts (mondes)
 *     1 × 500 = 500 pts (défi final)
 *     Objets bonus plafonnés = 200 pts
 *     Total non-grammatical = 3 200 pts.
 *     Pour que le grammatical représente >= 80 % du total, il faudrait 3 200 × 4 = 12 800 pts grammaticaux -> ~107 défis, ce qui dépasserait 25 minutes pour un élève de CM2 !
 *   Voilà pourquoi le cahier des charges dit explicitement :
 *   "Si nécessaire, ajuster les bonus de progression, le nombre de défis ou le plafond des récompenses afin de respecter cette exigence tout en conservant une durée de jeu raisonnable."
 *   Ajustons proprement pour garder une partie de 15 à 25 minutes (45 défis comptabilisés = 9 défis par monde, soit ~20-30 sec par défi + exploration) :
 *     - 45 défis × 100 pts = 4 500 pts
 *     - Séries de 5 (max 9 séries) × 100 pts = 900 pts
 *     -> Total grammatical = 5 400 pts
 *     - 5 cristaux × 100 pts = 500 pts
 *     - 5 mondes terminés × 100 pts = 500 pts
 *     - Défi final réussi = 200 pts
 *     - Objets bonus (plafond total de la partie) = 150 pts
 *     -> Total non-grammatical = 1 350 pts
 *     -> SCORE MAXIMAL EXACT = 6 750 pts
 *     -> Part des connaissances grammaticales = 5 400 / 6 750 = 80,0 % !
 *     (Et si on compte même que le défi final réussi est un défi grammatical en 3 questions qui rapportent leurs points en plus, la part grammaticale monte à > 82 % !)
 */

export const GAME_META = {
  id: 'imparfait-quest',
  version: '1.0.0',
  title: 'IMPARFAIT QUEST',
  subtitle: 'Les maîtres du temps',
  slogan: 'Le passé a besoin de toi. À toi de le conjuguer !',
  targetGrade: 'CM2',
  school: 'The École',
  timezone: 'America/New_York',
};

export const SCORING_RULES = {
  CHALLENGES_PER_WORLD: 9,
  TOTAL_RANKED_WORLDS: 5,
  TOTAL_RANKED_CHALLENGES: 45, // 9 × 5

  FIRST_TRY_NO_HINT: 100,
  SECOND_TRY_NO_HINT: 50,
  WITH_HINT_OR_MORE_TRIES: 25,
  STREAK_LENGTH: 5,
  STREAK_BONUS: 100, // max 9 × 100 = 900 pts

  CRYSTAL_BONUS: 100, // 5 × 100 = 500 pts
  WORLD_COMPLETE_BONUS: 100, // 5 × 100 = 500 pts
  FINAL_CHALLENGE_BONUS: 200, // 200 pts
  BONUS_ITEM_VALUE: 15,
  BONUS_ITEMS_MAX_POINTS: 150, // plafonné à 150 pts sur toute la partie

  // Vérification mathématique :
  // Grammatical max = 45 * 100 + 9 * 100 = 5400 pts
  // Progression & bonus max = 500 + 500 + 200 + 150 = 1350 pts
  // Total max = 6750 pts -> 5400 / 6750 = 80.0%
  MAX_GRAMMAR_SCORE: 5400,
  MAX_PROGRESSION_SCORE: 1350,
  MAX_TOTAL_SCORE: 6750,
};

export const POWERS = {
  shield: {
    id: 'shield',
    name: 'Bouclier temporel',
    shortName: 'Bouclier',
    color: '#5CB8B2',
    icon: 'shield',
    description: 'Protège le héros contre le prochain obstacle ou piège du décor.',
    unlockConditionText: 'Réussir 3 défis consécutifs au premier essai (sans indice).',
    unlockType: 'streak',
    unlockThreshold: 3,
    durationText: 'Actif jusqu’au prochain obstacle touché (ou 30 secondes).',
    durationMs: 30000,
    maxUsesPerUnlock: 1,
    activationKey: 'E ou 1 (ou bouton Bouclier)',
    cooldownMs: 1000,
  },
  wings: {
    id: 'wings',
    name: 'Ailes du temps',
    shortName: 'Ailes',
    color: '#F4B233',
    icon: 'wings',
    description: 'Permet d’effectuer un double saut dans les airs pour atteindre les plateformes élevées.',
    unlockConditionText: 'Réussir 6 défis au total au premier essai dans la partie.',
    unlockType: 'total_first_try',
    unlockThreshold: 6,
    durationText: '20 secondes par activation (3 utilisations par monde).',
    durationMs: 20000,
    maxUsesPerUnlock: 3,
    activationKey: 'R ou 2 (ou bouton Ailes)',
    cooldownMs: 3000,
  },
  grimoire_secret: {
    id: 'grimoire_secret',
    name: 'Grimoire des secrets',
    shortName: 'Indice magique',
    color: '#68A2B8',
    icon: 'book',
    description: 'Révèle un indice grammatical ciblé pendant un défi difficile (réduit le gain du défi à +25 pts).',
    unlockConditionText: 'Disponible dès le début (1 charge offerte par monde + 1 charge toutes les 4 bonnes réponses).',
    unlockType: 'always',
    unlockThreshold: 0,
    durationText: 'Utilisation instantanée sur un défi.',
    durationMs: 0,
    maxUsesPerUnlock: 2,
    activationKey: 'Bouton « Indice du grimoire » dans un défi',
    cooldownMs: 0,
  },
  secret_key: {
    id: 'secret_key',
    name: 'Clé des mondes cachés',
    shortName: 'Clé cachée',
    color: '#FF7F41',
    icon: 'key',
    description: 'Ouvre les portes secrètes dorées menant aux salles cachées remplies d’éclats temporels bonus.',
    unlockConditionText: 'Récupérer au moins 1 cristal temporel ou réussir une série de 5 bonnes réponses.',
    unlockType: 'crystals_or_streak',
    unlockThreshold: 1,
    durationText: 'Permet d’ouvrir 1 porte secrète par charge.',
    durationMs: 0,
    maxUsesPerUnlock: 1,
    activationKey: 'Touche Entrée devant une porte secrète',
    cooldownMs: 0,
  },
  hourglass: {
    id: 'hourglass',
    name: 'Sablier enchanté',
    shortName: 'Sablier',
    color: '#F05662',
    icon: 'hourglass',
    description: 'Immobilise temporairement les plateformes mobiles et pièges mouvants pour franchir un passage sereinement.',
    unlockConditionText: 'Terminer un monde ou atteindre 10 bonnes réponses au premier essai.',
    unlockType: 'worlds_or_first_try',
    unlockThreshold: 10,
    durationText: '12 secondes d’immobilisation (2 utilisations par monde).',
    durationMs: 12000,
    maxUsesPerUnlock: 2,
    activationKey: 'T ou 3 (ou bouton Sablier)',
    cooldownMs: 4000,
  },
};

export const BADGES = [
  {
    id: 'maitre_terminaisons',
    name: 'Maître des terminaisons',
    color: '#5CB8B2',
    description: 'Tu connais parfaitement les six terminaisons de l’imparfait.',
    conditionText: 'Réussir au moins 8 défis sur 9 au premier essai dans le Monde 1 (La forêt des terminaisons).',
    metric: 'world1_first_try',
    target: 8,
  },
  {
    id: 'expert_radicaux',
    name: 'Expert des radicaux',
    color: '#68A2B8',
    description: 'Tu sais trouver le radical avec « nous » au présent et n’oublies jamais -iss-.',
    conditionText: 'Réussir au moins 8 défis sur 9 au premier essai dans le Monde 2 (La grotte des radicaux).',
    metric: 'world2_first_try',
    target: 8,
  },
  {
    id: 'chasseur_pieges',
    name: 'Chasseur de pièges',
    color: '#F05662',
    description: 'Les verbes en -ger, -cer, -ier et -yer n’ont plus aucun secret pour toi !',
    conditionText: 'Réussir au moins 8 défis sur 9 au premier essai dans le Monde 3 (Le château des pièges).',
    metric: 'world3_first_try',
    target: 8,
  },
  {
    id: 'gardien_souvenirs',
    name: 'Gardien des souvenirs',
    color: '#F4B233',
    description: 'Tu distingues la description, l’habitude et l’action de second plan.',
    conditionText: 'Réussir au moins 8 défis sur 9 au premier essai dans le Monde 4 (La cité des souvenirs).',
    metric: 'world4_first_try',
    target: 8,
  },
  {
    id: 'serie_parfaite',
    name: 'Série parfaite',
    color: '#FF7F41',
    description: 'Une concentration extraordinaire sans aucune erreur !',
    conditionText: 'Réussir 10 défis consécutifs au premier essai, sans utiliser d’indice.',
    metric: 'best_streak',
    target: 10,
  },
  {
    id: 'explorateur_legendaire',
    name: 'Explorateur légendaire',
    color: '#93C90E',
    description: 'Tu as exploré les passages secrets et collecté les cristaux perdus.',
    conditionText: 'Collecter 10 éclats temporels bonus et récupérer au moins 3 cristaux temporels.',
    metric: 'bonus_and_crystals',
    target: 10,
  },
  {
    id: 'restaurateur_temps',
    name: 'Restaurateur du temps',
    color: '#F4B233',
    description: 'La Grande Horloge tourne à nouveau grâce à toi !',
    conditionText: 'Terminer les 5 mondes et restaurer la Grande Horloge du Temps.',
    metric: 'worlds_completed',
    target: 5,
  },
  {
    id: 'maitre_imparfait',
    name: 'Maître de l’imparfait',
    color: '#5CB8B2',
    description: 'La récompense suprême des plus grands connaisseurs de l’imparfait.',
    conditionText: 'Terminer les 5 mondes avec au moins 85 % de réussite au premier essai.',
    metric: 'master_accuracy',
    target: 85,
  },
];

export const PHYSICS = {
  gravity: 1650,
  moveSpeed: 330,
  runMultiplier: 1.28,
  jumpVelocity: -640,
  doubleJumpVelocity: -580,
  coyoteTimeMs: 130,
  jumpBufferMs: 130,
  hitboxWidth: 38,
  hitboxHeight: 68, // Identique pour les 3 personnages !
};
