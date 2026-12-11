/**
 * Définition des 3 héros jouables inspirés des enseignants de The École.
 * Les capacités et la hitbox sont STRICTEMENT identiques pour garantir l'équité.
 * Les différences de taille (Camille plus petite ; Carl et Quitterie exactement de la même taille)
 * sont purement visuelles.
 */

import { INSTITUTIONAL_COLORS } from './theme.js';

export const CHARACTERS = {
  camille: {
    id: 'camille',
    name: 'Camille',
    title: 'L’exploratrice du temps',
    quote: 'Elle traverse les époques pour en percer les mystères.',
    color: INSTITUTIONAL_COLORS.TEAL.hex,
    colorPastel: INSTITUTIONAL_COLORS.TEAL.pastel,
    colorDeep: INSTITUTIONAL_COLORS.TEAL.deep,
    magicObject: {
      name: 'Boussole temporelle',
      description: 'Révèle les passages secrets, repère les fragments du passé et ouvre les portails temporels.',
      glowColor: '#5CB8B2',
    },
    visualScale: 0.88, // Visiblement plus petite que Carl et Quitterie
    visualHeightPx: 74,
    portraitPath: 'assets/characters/camille_full.jpg',
    appearance: {
      gender: 'female',
      skin: '#F5D6C3',
      skinShadow: '#E2B49A',
      hairColor: '#523524', // châtain chaleureux
      hairHighlight: '#7C5438',
      hairStyle: 'long_center_part', // longs sous les épaules, raie centrale, lisses
      eyeColor: '#2563EB', // bleu vif très expressif
      coatColor: INSTITUTIONAL_COLORS.TEAL.hex,
      coatTrim: '#F4B233', // détails dorés
      pantsColor: '#162340', // bleu nuit
      bootColor: '#4A3123',
      hasGlasses: false,
      hasBeard: false,
      hasGoldEarrings: true,
      objectType: 'compass',
    },
  },
  carl: {
    id: 'carl',
    name: 'Carl',
    title: 'L’architecte du passé',
    quote: 'Il reconstruit tout ce que le temps a effacé.',
    color: INSTITUTIONAL_COLORS.YELLOW.hex,
    colorPastel: INSTITUTIONAL_COLORS.YELLOW.pastel,
    colorDeep: INSTITUTIONAL_COLORS.YELLOW.deep,
    magicObject: {
      name: 'Compas d’architecte enchanté',
      description: 'Restaure les ponts, les plateformes, les bâtiments et les mécanismes temporels.',
      glowColor: '#F4B233',
    },
    visualScale: 1.0, // Grande taille — strictement identique à Quitterie
    visualHeightPx: 88,
    portraitPath: 'assets/characters/carl_full.jpg',
    appearance: {
      gender: 'male',
      skin: '#F3D2BE',
      skinShadow: '#DEB196',
      hairColor: '#7A5438', // châtain clair
      hairHighlight: '#9A6D4A',
      hairStyle: 'short_side_part', // courts, coiffés sur le côté, léger volume
      beardColor: '#A25734', // barbe et moustache châtain aux nuances rousses
      eyeColor: '#5A89AD', // bleu à bleu-gris clair
      coatColor: INSTITUTIONAL_COLORS.YELLOW.hex,
      coatTrim: '#FAF6EE', // crème & détails dorés/métalliques
      pantsColor: '#162340', // bleu nuit
      bootColor: '#473022',
      hasGlasses: true, // lunettes à monture fine, foncée, légèrement arrondie
      hasBeard: true, // barbe + moustache soignées
      hasGoldEarrings: false,
      objectType: 'architect_compass',
    },
  },
  quitterie: {
    id: 'quitterie',
    name: 'Quitterie',
    title: 'La gardienne des souvenirs',
    quote: 'Elle protège les histoires que le temps menace d’effacer.',
    color: INSTITUTIONAL_COLORS.RED.hex,
    colorPastel: INSTITUTIONAL_COLORS.RED.pastel,
    colorDeep: INSTITUTIONAL_COLORS.RED.deep,
    magicObject: {
      name: 'Cristal enchanté des souvenirs',
      description: 'Fait réapparaître les souvenirs, restaure les histoires oubliées et protège le passé.',
      glowColor: '#F05662',
    },
    visualScale: 1.0, // Grande taille — strictement identique à Carl
    visualHeightPx: 88,
    portraitPath: 'assets/characters/quitterie_full.jpg',
    appearance: {
      gender: 'female',
      skin: '#F6D9C8',
      skinShadow: '#E3B9A1',
      hairColor: '#D6B268', // blond doré et cendré naturel
      hairHighlight: '#E9CFA0',
      hairStyle: 'curly_shoulder', // bouclés et volumineux, NE DÉPASSANT JAMAIS les épaules
      eyeColor: '#6C92AC', // bleu-gris clair
      coatColor: INSTITUTIONAL_COLORS.RED.hex,
      coatTrim: '#D6DFEC', // argenté
      pantsColor: '#162340', // bleu nuit
      bootColor: '#3B2930',
      hasGlasses: false,
      hasBeard: false,
      hasGoldEarrings: false,
      objectType: 'crystal',
    },
  },
};

export const CHARACTER_LIST = [
  CHARACTERS.camille,
  CHARACTERS.carl,
  CHARACTERS.quitterie,
];
