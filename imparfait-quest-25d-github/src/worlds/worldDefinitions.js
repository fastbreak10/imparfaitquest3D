/**
 * Définition complète du Tutoriel et des 5 Mondes d'IMPARFAIT QUEST.
 * Chaque monde classé contient exactement 9 nœuds de défis grammaticaux intégrés
 * à l'environnement, des points de sauvegarde, des PNJ, des éclats temporels bonus,
 * une porte secrète, des plateformes enchantées et le cristal temporel final.
 */

import { INSTITUTIONAL_COLORS } from '../config/theme.js';

export const WORLD_METADATA = {
  tutorial: {
    id: 'tutorial',
    number: 0,
    name: 'Le Jardin d’Éveil',
    subtitle: 'Tutoriel interactif',
    objective: 'Apprendre à te déplacer, sauter, interagir et utiliser le grimoire et ton bouclier.',
    color: INSTITUTIONAL_COLORS.TEAL.hex,
    crystalName: 'Éclat d’entraînement',
    width: 2100,
    height: 680,
    backdropPath: 'assets/worlds/world1_forest.jpg',
  },
  1: {
    id: 1,
    number: 1,
    name: 'La forêt des terminaisons',
    subtitle: 'Monde 1',
    objective: 'Automatiser les six terminaisons (-ais, -ais, -ait, -ions, -iez, -aient) et accorder avec tout type de sujet.',
    color: INSTITUTIONAL_COLORS.TEAL.hex,
    crystalName: 'Cristal d’Émeraude',
    width: 3400,
    height: 680,
    backdropPath: 'assets/worlds/world1_forest.jpg',
  },
  2: {
    id: 2,
    number: 2,
    name: 'La grotte des radicaux',
    subtitle: 'Monde 2',
    objective: 'Former le radical avec « nous » au présent, garder -iss- au 2e groupe, maîtriser être, avoir et le 3e groupe.',
    color: INSTITUTIONAL_COLORS.BLUE.hex,
    crystalName: 'Cristal de Saphir',
    width: 3500,
    height: 680,
    backdropPath: 'assets/worlds/world2_cavern.jpg',
  },
  3: {
    id: 3,
    number: 3,
    name: 'Le château des pièges',
    subtitle: 'Monde 3',
    objective: 'Déjouer les pièges orthographiques des verbes en -ger, -cer, -ier et -yer.',
    color: INSTITUTIONAL_COLORS.RED.hex,
    crystalName: 'Cristal de Rubis',
    width: 3550,
    height: 680,
    backdropPath: 'assets/worlds/world3_castle.jpg',
  },
  4: {
    id: 4,
    number: 4,
    name: 'La cité des souvenirs',
    subtitle: 'Monde 4',
    objective: 'Distinguer les trois valeurs de l’imparfait : description, habitude dans le passé et action de second plan.',
    color: INSTITUTIONAL_COLORS.YELLOW.hex,
    crystalName: 'Cristal d’Ambre',
    width: 3600,
    height: 680,
    backdropPath: 'assets/worlds/world4_city.jpg',
  },
  5: {
    id: 5,
    number: 5,
    name: 'La Grande Horloge du Temps',
    subtitle: 'Monde 5 — Finale',
    objective: 'Mobiliser toutes tes connaissances pour réparer les engrenages et restaurer le cours du temps.',
    color: INSTITUTIONAL_COLORS.ORANGE.hex,
    crystalName: 'Cristal Solaire',
    width: 3700,
    height: 680,
    backdropPath: 'assets/worlds/world5_clock.jpg',
  },
};

export function buildWorldLayout(worldId) {
  switch (worldId) {
    case 'tutorial':
      return buildTutorialWorld();
    case 1:
      return buildWorld1();
    case 2:
      return buildWorld2();
    case 3:
      return buildWorld3();
    case 4:
      return buildWorld4();
    case 5:
      return buildWorld5();
    default:
      return buildWorld1();
  }
}

function buildTutorialWorld() {
  return {
    meta: WORLD_METADATA.tutorial,
    spawn: { x: 110, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 620, h: 120, kind: 'ground' },
      { x: 260, y: 490, w: 140, h: 24, kind: 'leaf' },
      { x: 450, y: 430, w: 150, h: 24, kind: 'leaf' },
      // Pont réparable après le 1er défi !
      { x: 620, y: 580, w: 230, h: 28, kind: 'bridge', requiredNode: 'tut_node_1', label: 'Pont d’éveil' },
      { x: 850, y: 580, w: 580, h: 120, kind: 'ground' },
      { x: 1020, y: 470, w: 170, h: 24, kind: 'stone' },
      { x: 1430, y: 580, w: 670, h: 120, kind: 'ground' },
      { x: 1550, y: 485, w: 150, h: 24, kind: 'leaf' },
    ],
    assistPlatforms: [
      { x: 640, y: 580, w: 190, h: 20, kind: 'assist' },
    ],
    checkpoints: [
      { x: 920, y: 580 },
    ],
    npcs: [
      {
        id: 'tut_guide_1',
        x: 200,
        y: 580,
        name: 'Lutin Chronos',
        color: '#5CB8B2',
        dialogue: 'Bienvenue ! Utilise les flèches (ou A/D ou Q/D) pour marcher et Espace pour sauter. Approche du panneau lumineux puis appuie sur Entrée !',
      },
      {
        id: 'tut_guide_2',
        x: 1320,
        y: 580,
        name: 'Maître Hibou',
        color: '#F4B233',
        dialogue: 'Super ! Tu peux aussi ouvrir le Grimoire en haut à droite ou activer ton Bouclier (touche E ou 1) face à ce petit tourbillon temporel.',
      },
    ],
    challengeNodes: [
      { id: 'tut_node_1', x: 540, y: 580, type: 'bridge_console', title: 'Réparer le pont', challengeIndex: 0 },
      { id: 'tut_node_2', x: 1105, y: 470, type: 'chest', title: 'Coffre d’entraînement', challengeIndex: 1 },
      { id: 'tut_node_3', x: 1760, y: 580, type: 'portal', title: 'Portail du tutoriel', challengeIndex: 2 },
    ],
    hazards: [
      { id: 'tut_haz_1', x: 1500, y: 548, w: 46, h: 32, kind: 'wisp', minX: 1460, maxX: 1620, speed: 55, label: 'Brume lente' },
    ],
    collectibles: [
      { id: 'tut_shard_1', x: 330, y: 440, kind: 'shard' },
      { id: 'tut_shard_2', x: 525, y: 380, kind: 'shard' },
    ],
    crystal: { x: 1960, y: 515, label: 'Éclat de départ' },
  };
}

function buildWorld1() {
  return {
    meta: WORLD_METADATA[1],
    spawn: { x: 90, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 720, h: 120, kind: 'ground' },
      { x: 240, y: 485, w: 150, h: 24, kind: 'leaf' },
      { x: 450, y: 410, w: 160, h: 24, kind: 'leaf' },

      // Pont des terminaisons 1
      { x: 720, y: 580, w: 230, h: 26, kind: 'bridge', requiredNode: 'w1_n2', label: 'Pont des terminaisons' },
      { x: 950, y: 580, w: 690, h: 120, kind: 'ground' },
      { x: 1080, y: 475, w: 170, h: 24, kind: 'leaf' },
      { x: 1290, y: 385, w: 180, h: 24, kind: 'leaf' },

      // Plateformes mobiles sur la cascade
      { x: 1690, y: 530, w: 150, h: 24, kind: 'moving', axis: 'x', min: 1660, max: 1840, speed: 68 },
      { x: 1960, y: 580, w: 620, h: 120, kind: 'ground' },
      { x: 2110, y: 470, w: 170, h: 24, kind: 'leaf' },
      { x: 2330, y: 390, w: 170, h: 24, kind: 'leaf' },

      // Pont des terminaisons 2 vers la clairière finale
      { x: 2580, y: 580, w: 240, h: 26, kind: 'bridge', requiredNode: 'w1_n7', label: 'Grand pont végétal' },
      { x: 2820, y: 580, w: 580, h: 120, kind: 'ground' },
      { x: 2940, y: 475, w: 160, h: 24, kind: 'leaf' },
    ],
    assistPlatforms: [
      { x: 1650, y: 575, w: 300, h: 22, kind: 'assist' },
    ],
    checkpoints: [
      { x: 1020, y: 580 },
      { x: 2040, y: 580 },
      { x: 2860, y: 580 },
    ],
    npcs: [
      {
        id: 'w1_npc_1',
        x: 190,
        y: 580,
        name: 'Sylva, esprit de la forêt',
        color: '#93C90E',
        dialogue: 'Les plantes de la forêt se sont endormies ! Chaque bonne terminaison à l’imparfait (-ais, -ais, -ait, -ions, -iez, -aient) redonnera vie aux ponts et aux fleurs.',
      },
      {
        id: 'w1_npc_2',
        x: 2080,
        y: 580,
        name: 'Gardien des Lucioles',
        color: '#5CB8B2',
        dialogue: 'Attention aux sujets cachés dans les groupes nominaux ! « Carl et moi » = « nous » ; « Les arbres de la forêt » = « ils ».',
      },
    ],
    challengeNodes: [
      { id: 'w1_n1', x: 350, y: 580, type: 'plant_rune', title: 'Fleur des terminaisons', challengeIndex: 0 },
      { id: 'w1_n2', x: 640, y: 580, type: 'bridge_console', title: 'Pont des terminaisons I', challengeIndex: 1 },
      { id: 'w1_n3', x: 1165, y: 475, type: 'chest', title: 'Coffre de la clairière', challengeIndex: 2 },
      { id: 'w1_n4', x: 1380, y: 385, type: 'enchanted_platform', title: 'Plateforme enchantée', challengeIndex: 3 },
      { id: 'w1_n5', x: 1560, y: 580, type: 'door', title: 'Arche de la cascade', challengeIndex: 4 },
      { id: 'w1_n6', x: 2195, y: 470, type: 'chest', title: 'Coffre des sujets', challengeIndex: 5 },
      { id: 'w1_n7', x: 2510, y: 580, type: 'bridge_console', title: 'Pont des terminaisons II', challengeIndex: 6 },
      { id: 'w1_n8', x: 3020, y: 475, type: 'plant_rune', title: 'Fleur du vieux chêne', challengeIndex: 7 },
      { id: 'w1_n9', x: 3160, y: 580, type: 'crystal_guardian', title: 'Gardien du Cristal d’Émeraude', challengeIndex: 8 },
    ],
    secretDoor: { x: 2415, y: 390, rewardShards: 3, label: 'Passage secret de la canopée' },
    hazards: [
      { id: 'w1_h1', x: 1200, y: 548, w: 46, h: 32, kind: 'wisp', minX: 1080, maxX: 1460, speed: 75, label: 'Esprit farceur' },
      { id: 'w1_h2', x: 2220, y: 548, w: 46, h: 32, kind: 'wisp', minX: 2120, maxX: 2440, speed: 82, label: 'Feu follet' },
    ],
    collectibles: [
      { id: 'w1_s1', x: 315, y: 435, kind: 'shard' },
      { id: 'w1_s2', x: 530, y: 360, kind: 'shard' },
      { id: 'w1_s3', x: 1760, y: 475, kind: 'shard' },
      { id: 'w1_s4', x: 2980, y: 420, kind: 'shard' },
    ],
    crystal: { x: 3290, y: 515, label: 'Cristal d’Émeraude' },
  };
}

function buildWorld2() {
  return {
    meta: WORLD_METADATA[2],
    spawn: { x: 90, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 760, h: 120, kind: 'stone' },
      { x: 250, y: 480, w: 160, h: 24, kind: 'crystal_plat' },
      { x: 470, y: 395, w: 170, h: 24, kind: 'crystal_plat' },

      { x: 760, y: 580, w: 230, h: 26, kind: 'bridge', requiredNode: 'w2_n2', label: 'Pont de la rivière bleue' },
      { x: 990, y: 580, w: 750, h: 120, kind: 'stone' },
      { x: 1140, y: 470, w: 170, h: 24, kind: 'crystal_plat' },
      { x: 1380, y: 380, w: 180, h: 24, kind: 'crystal_plat' },

      // Ascenseur de cristal
      { x: 1785, y: 490, w: 160, h: 24, kind: 'moving', axis: 'y', min: 390, max: 540, speed: 60 },
      { x: 2010, y: 580, w: 690, h: 120, kind: 'stone' },
      { x: 2150, y: 465, w: 175, h: 24, kind: 'crystal_plat' },
      { x: 2380, y: 375, w: 175, h: 24, kind: 'crystal_plat' },

      { x: 2700, y: 580, w: 220, h: 26, kind: 'bridge', requiredNode: 'w2_n7', label: 'Passerelle des engrenages' },
      { x: 2920, y: 580, w: 580, h: 120, kind: 'stone' },
      { x: 3060, y: 470, w: 170, h: 24, kind: 'crystal_plat' },
    ],
    assistPlatforms: [
      { x: 1740, y: 575, w: 270, h: 22, kind: 'assist' },
    ],
    checkpoints: [
      { x: 1050, y: 580 },
      { x: 2070, y: 580 },
      { x: 2960, y: 580 },
    ],
    npcs: [
      {
        id: 'w2_npc_1',
        x: 200,
        y: 580,
        name: 'Maître Forgeur',
        color: '#68A2B8',
        dialogue: 'Pour trouver le radical, pense à « nous » au présent sans -ons ! Et attention aux verbes du 2e groupe : on entend le son [s] du serpent avec -iss- !',
      },
      {
        id: 'w2_npc_2',
        x: 2095,
        y: 580,
        name: 'Esprit du Saphir',
        color: '#5CB8B2',
        dialogue: 'Seul « être » fait exception avec son radical ét-. Pour prendre, faire, voir ou peindre, dis « nous ... » au présent !',
      },
    ],
    challengeNodes: [
      { id: 'w2_n1', x: 330, y: 480, type: 'gear_machine', title: 'Machine à radicaux I', challengeIndex: 0 },
      { id: 'w2_n2', x: 670, y: 580, type: 'bridge_console', title: 'Pont souterrain', challengeIndex: 1 },
      { id: 'w2_n3', x: 1225, y: 470, type: 'chest', title: 'Coffre du 2e groupe (-iss-)', challengeIndex: 2 },
      { id: 'w2_n4', x: 1470, y: 380, type: 'enchanted_platform', title: 'Cristal des auxiliaires', challengeIndex: 3 },
      { id: 'w2_n5', x: 1640, y: 580, type: 'door', title: 'Porte de saphir', challengeIndex: 4 },
      { id: 'w2_n6', x: 2235, y: 465, type: 'gear_machine', title: 'Machine à remonter le temps', challengeIndex: 5 },
      { id: 'w2_n7', x: 2610, y: 580, type: 'bridge_console', title: 'Passerelle ancienne', challengeIndex: 6 },
      { id: 'w2_n8', x: 3145, y: 470, type: 'chest', title: 'Coffre du 3e groupe', challengeIndex: 7 },
      { id: 'w2_n9', x: 3250, y: 580, type: 'crystal_guardian', title: 'Gardien du Cristal de Saphir', challengeIndex: 8 },
    ],
    secretDoor: { x: 2465, y: 375, rewardShards: 3, label: 'Grotte secrète des gemmes' },
    hazards: [
      { id: 'w2_h1', x: 1300, y: 548, w: 46, h: 32, kind: 'crystal_golem', minX: 1120, maxX: 1560, speed: 85, label: 'Écho cristallin' },
      { id: 'w2_h2', x: 2300, y: 548, w: 46, h: 32, kind: 'crystal_golem', minX: 2150, maxX: 2520, speed: 92, label: 'Garde de pierre' },
    ],
    collectibles: [
      { id: 'w2_s1', x: 555, y: 345, kind: 'shard' },
      { id: 'w2_s2', x: 1865, y: 335, kind: 'shard' },
      { id: 'w2_s3', x: 2430, y: 325, kind: 'shard' },
      { id: 'w2_s4', x: 3120, y: 420, kind: 'shard' },
    ],
    crystal: { x: 3390, y: 515, label: 'Cristal de Saphir' },
  };
}

function buildWorld3() {
  return {
    meta: WORLD_METADATA[3],
    spawn: { x: 90, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 790, h: 120, kind: 'castle' },
      { x: 260, y: 480, w: 165, h: 24, kind: 'bookshelf' },
      { x: 490, y: 395, w: 170, h: 24, kind: 'bookshelf' },

      { x: 790, y: 580, w: 220, h: 26, kind: 'bridge', requiredNode: 'w3_n2', label: 'Escalier enchanté' },
      { x: 1010, y: 580, w: 760, h: 120, kind: 'castle' },
      { x: 1160, y: 470, w: 170, h: 24, kind: 'bookshelf' },
      { x: 1410, y: 380, w: 175, h: 24, kind: 'bookshelf' },

      { x: 1810, y: 500, w: 155, h: 24, kind: 'moving', axis: 'x', min: 1790, max: 1970, speed: 74 },
      { x: 2050, y: 580, w: 720, h: 120, kind: 'castle' },
      { x: 2190, y: 470, w: 170, h: 24, kind: 'bookshelf' },
      { x: 2420, y: 380, w: 175, h: 24, kind: 'bookshelf' },

      { x: 2770, y: 580, w: 210, h: 26, kind: 'bridge', requiredNode: 'w3_n7', label: 'Pont des miroirs' },
      { x: 2980, y: 580, w: 570, h: 120, kind: 'castle' },
      { x: 3110, y: 475, w: 165, h: 24, kind: 'bookshelf' },
    ],
    assistPlatforms: [
      { x: 1765, y: 575, w: 285, h: 22, kind: 'assist' },
    ],
    checkpoints: [
      { x: 1070, y: 580 },
      { x: 2110, y: 580 },
      { x: 3020, y: 580 },
    ],
    npcs: [
      {
        id: 'w3_npc_1',
        x: 200,
        y: 580,
        name: 'Archiviste Plume',
        color: '#F05662',
        dialogue: 'Ce château regorge d’illusions ! Avec -ger, garde le e devant a (pas devant nous/vous). Avec -cer, mets ç devant a (jamais devant i) !',
      },
      {
        id: 'w3_npc_2',
        x: 2150,
        y: 580,
        name: 'Miroir de Vérité',
        color: '#FF7F41',
        dialogue: 'N’aie pas peur des deux i dans « nous criions » et « vous étudiiez », ni du y+i dans « nous payions » et « nous voyions » !',
      },
    ],
    challengeNodes: [
      { id: 'w3_n1', x: 340, y: 480, type: 'illusion', title: 'Illusion en -ger', challengeIndex: 0 },
      { id: 'w3_n2', x: 700, y: 580, type: 'bridge_console', title: 'Escalier mobile', challengeIndex: 1 },
      { id: 'w3_n3', x: 1245, y: 470, type: 'chest', title: 'Coffre en -cer', challengeIndex: 2 },
      { id: 'w3_n4', x: 1495, y: 380, type: 'illusion', title: 'Miroir des deux i', challengeIndex: 3 },
      { id: 'w3_n5', x: 1675, y: 580, type: 'door', title: 'Porte de la bibliothèque', challengeIndex: 4 },
      { id: 'w3_n6', x: 2275, y: 470, type: 'illusion', title: 'Illusion en -yer', challengeIndex: 5 },
      { id: 'w3_n7', x: 2680, y: 580, type: 'bridge_console', title: 'Pont des miroirs', challengeIndex: 6 },
      { id: 'w3_n8', x: 3190, y: 475, type: 'chest', title: 'Grimoire piégé', challengeIndex: 7 },
      { id: 'w3_n9', x: 3300, y: 580, type: 'crystal_guardian', title: 'Gardien du Cristal de Rubis', challengeIndex: 8 },
    ],
    secretDoor: { x: 2505, y: 380, rewardShards: 3, label: 'Salle cachée des manuscrits' },
    hazards: [
      { id: 'w3_h1', x: 1320, y: 548, w: 46, h: 32, kind: 'book_spirit', minX: 1150, maxX: 1580, speed: 88, label: 'Grimoire farceur' },
      { id: 'w3_h2', x: 2340, y: 548, w: 46, h: 32, kind: 'book_spirit', minX: 2190, maxX: 2590, speed: 95, label: 'Reflet malicieux' },
    ],
    collectibles: [
      { id: 'w3_s1', x: 575, y: 345, kind: 'shard' },
      { id: 'w3_s2', x: 1885, y: 445, kind: 'shard' },
      { id: 'w3_s3', x: 2470, y: 330, kind: 'shard' },
      { id: 'w3_s4', x: 3180, y: 420, kind: 'shard' },
    ],
    crystal: { x: 3440, y: 515, label: 'Cristal de Rubis' },
  };
}

function buildWorld4() {
  return {
    meta: WORLD_METADATA[4],
    spawn: { x: 90, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 820, h: 120, kind: 'marble' },
      { x: 260, y: 480, w: 170, h: 24, kind: 'cloud_plat' },
      { x: 495, y: 395, w: 175, h: 24, kind: 'cloud_plat' },

      { x: 820, y: 580, w: 220, h: 26, kind: 'bridge', requiredNode: 'w4_n2', label: 'Pont des Jardins' },
      { x: 1040, y: 580, w: 780, h: 120, kind: 'marble' },
      { x: 1180, y: 470, w: 175, h: 24, kind: 'cloud_plat' },
      { x: 1430, y: 380, w: 180, h: 24, kind: 'cloud_plat' },

      { x: 1860, y: 490, w: 165, h: 24, kind: 'moving', axis: 'x', min: 1840, max: 2020, speed: 70 },
      { x: 2100, y: 580, w: 740, h: 120, kind: 'marble' },
      { x: 2240, y: 470, w: 175, h: 24, kind: 'cloud_plat' },
      { x: 2475, y: 380, w: 175, h: 24, kind: 'cloud_plat' },

      { x: 2840, y: 580, w: 210, h: 26, kind: 'bridge', requiredNode: 'w4_n7', label: 'Pont des Trois Portails' },
      { x: 3050, y: 580, w: 550, h: 120, kind: 'marble' },
      { x: 3165, y: 475, w: 170, h: 24, kind: 'cloud_plat' },
    ],
    assistPlatforms: [
      { x: 1820, y: 575, w: 280, h: 22, kind: 'assist' },
    ],
    // Trois grands portails visuels emblématiques du Monde 4 (Section 18)
    memoryPortals: [
      { x: 640, y: 580, name: 'Portail de la description', symbol: 'Œil / Paysage', color: '#5CB8B2' },
      { x: 1640, y: 580, name: 'Portail des habitudes', symbol: 'Calendrier / Cycle', color: '#F4B233' },
      { x: 2690, y: 580, name: 'Portail du second plan', symbol: 'Éclair / Scène', color: '#F05662' },
    ],
    // Bâtiments / jardins / habitants qui réapparaissent à chaque bonne réponse !
    restorableBuildings: [
      { x: 420, y: 580, w: 110, h: 140, kind: 'tower', unlockAt: 1 },
      { x: 1150, y: 580, w: 140, h: 100, kind: 'garden', unlockAt: 3 },
      { x: 1520, y: 580, w: 120, h: 160, kind: 'library', unlockAt: 5 },
      { x: 2350, y: 580, w: 130, h: 130, kind: 'fountain', unlockAt: 7 },
      { x: 3180, y: 580, w: 150, h: 170, kind: 'plaza', unlockAt: 9 },
    ],
    checkpoints: [
      { x: 1100, y: 580 },
      { x: 2160, y: 580 },
      { x: 3090, y: 580 },
    ],
    npcs: [
      {
        id: 'w4_npc_1',
        x: 200,
        y: 580,
        name: 'Lyra, conteuse céleste',
        color: '#F4B233',
        dialogue: 'Chaque souvenir restauré redonne vie à un quartier de notre cité ! Associe chaque phrase à sa vraie valeur : Description, Habitude ou Second plan.',
      },
    ],
    challengeNodes: [
      { id: 'w4_n1', x: 345, y: 480, type: 'memory_orb', title: 'Souvenir : Le décor', challengeIndex: 0 },
      { id: 'w4_n2', x: 730, y: 580, type: 'bridge_console', title: 'Portail Description', challengeIndex: 1 },
      { id: 'w4_n3', x: 1265, y: 470, type: 'chest', title: 'Souvenir : Les jardins', challengeIndex: 2 },
      { id: 'w4_n4', x: 1520, y: 380, type: 'memory_orb', title: 'Souvenir : Les matins', challengeIndex: 3 },
      { id: 'w4_n5', x: 1720, y: 580, type: 'door', title: 'Portail des Habitudes', challengeIndex: 4 },
      { id: 'w4_n6', x: 2325, y: 470, type: 'memory_orb', title: 'Souvenir : L’action soudaine', challengeIndex: 5 },
      { id: 'w4_n7', x: 2760, y: 580, type: 'bridge_console', title: 'Portail Second plan', challengeIndex: 6 },
      { id: 'w4_n8', x: 3250, y: 475, type: 'chest', title: 'Histoire de la place', challengeIndex: 7 },
      { id: 'w4_n9', x: 3360, y: 580, type: 'crystal_guardian', title: 'Gardien du Cristal d’Ambre', challengeIndex: 8 },
    ],
    secretDoor: { x: 2560, y: 380, rewardShards: 3, label: 'Balcon secret des souvenirs' },
    hazards: [
      { id: 'w4_h1', x: 1380, y: 548, w: 46, h: 32, kind: 'cloud_wisp', minX: 1180, maxX: 1620, speed: 84, label: 'Nuage d’oubli' },
      { id: 'w4_h2', x: 2420, y: 548, w: 46, h: 32, kind: 'cloud_wisp', minX: 2240, maxX: 2630, speed: 92, label: 'Écho distrait' },
    ],
    collectibles: [
      { id: 'w4_s1', x: 580, y: 345, kind: 'shard' },
      { id: 'w4_s2', x: 1940, y: 435, kind: 'shard' },
      { id: 'w4_s3', x: 2525, y: 330, kind: 'shard' },
      { id: 'w4_s4', x: 3240, y: 420, kind: 'shard' },
    ],
    crystal: { x: 3480, y: 515, label: 'Cristal d’Ambre' },
  };
}

function buildWorld5() {
  return {
    meta: WORLD_METADATA[5],
    spawn: { x: 90, y: 500 },
    groundY: 580,
    platforms: [
      { x: 0, y: 580, w: 820, h: 120, kind: 'clockwork' },
      { x: 260, y: 480, w: 165, h: 24, kind: 'gear_plat' },
      { x: 500, y: 395, w: 170, h: 24, kind: 'gear_plat' },

      { x: 820, y: 580, w: 220, h: 26, kind: 'bridge', requiredNode: 'w5_n2', label: 'Aiguille des minutes' },
      { x: 1040, y: 580, w: 800, h: 120, kind: 'clockwork' },
      { x: 1200, y: 470, w: 175, h: 24, kind: 'gear_plat' },
      { x: 1450, y: 380, w: 180, h: 24, kind: 'gear_plat' },

      { x: 1880, y: 480, w: 165, h: 24, kind: 'moving', axis: 'y', min: 380, max: 545, speed: 64 },
      { x: 2110, y: 580, w: 780, h: 120, kind: 'clockwork' },
      { x: 2260, y: 465, w: 175, h: 24, kind: 'gear_plat' },
      { x: 2510, y: 375, w: 175, h: 24, kind: 'gear_plat' },

      { x: 2890, y: 580, w: 210, h: 26, kind: 'bridge', requiredNode: 'w5_n7', label: 'Aiguille des heures' },
      { x: 3100, y: 580, w: 600, h: 120, kind: 'clockwork' },
      { x: 3230, y: 470, w: 170, h: 24, kind: 'gear_plat' },
    ],
    assistPlatforms: [
      { x: 1840, y: 575, w: 270, h: 22, kind: 'assist' },
    ],
    checkpoints: [
      { x: 1100, y: 580 },
      { x: 2170, y: 580 },
      { x: 3140, y: 580 },
    ],
    npcs: [
      {
        id: 'w5_npc_1',
        x: 200,
        y: 580,
        name: 'Maître Horloger',
        color: '#F4B233',
        dialogue: 'Voici le cœur de la Grande Horloge ! Prends ton temps pour chaque engrenage : ici, la réflexion compte toujours plus que la vitesse.',
      },
    ],
    challengeNodes: [
      { id: 'w5_n1', x: 340, y: 480, type: 'gear_machine', title: 'Engrenage I — Terminaisons', challengeIndex: 0 },
      { id: 'w5_n2', x: 730, y: 580, type: 'bridge_console', title: 'Aiguille des minutes', challengeIndex: 1 },
      { id: 'w5_n3', x: 1285, y: 470, type: 'chest', title: 'Coffre des auxiliaires', challengeIndex: 2 },
      { id: 'w5_n4', x: 1540, y: 380, type: 'gear_machine', title: 'Engrenage II — Radicaux', challengeIndex: 3 },
      { id: 'w5_n5', x: 1740, y: 580, type: 'door', title: 'Porte du Balancier', challengeIndex: 4 },
      { id: 'w5_n6', x: 2345, y: 465, type: 'illusion', title: 'Piège du Cadran', challengeIndex: 5 },
      { id: 'w5_n7', x: 2800, y: 580, type: 'bridge_console', title: 'Aiguille des heures', challengeIndex: 6 },
      { id: 'w5_n8', x: 3315, y: 470, type: 'gear_machine', title: 'Engrenage des Valeurs', challengeIndex: 7 },
      { id: 'w5_n9', x: 3440, y: 580, type: 'final_clock', title: 'Cœur de la Grande Horloge', challengeIndex: 8, isFinalBoss: true },
    ],
    secretDoor: { x: 2595, y: 375, rewardShards: 3, label: 'Chambre secrète du Pendule' },
    hazards: [
      { id: 'w5_h1', x: 1400, y: 548, w: 46, h: 32, kind: 'clock_spark', minX: 1180, maxX: 1680, speed: 92, label: 'Étincelle rebelle' },
      { id: 'w5_h2', x: 2450, y: 548, w: 46, h: 32, kind: 'clock_spark', minX: 2260, maxX: 2740, speed: 98, label: 'Ressort fou' },
    ],
    collectibles: [
      { id: 'w5_s1', x: 585, y: 345, kind: 'shard' },
      { id: 'w5_s2', x: 1960, y: 330, kind: 'shard' },
      { id: 'w5_s3', x: 2560, y: 325, kind: 'shard' },
      { id: 'w5_s4', x: 3315, y: 415, kind: 'shard' },
    ],
    crystal: { x: 3580, y: 515, label: 'Cristal Solaire' },
  };
}
