/**
 * Configuration des musiques d'ambiance d'IMPARFAIT QUEST.
 * L'enseignante peut déposer ses fichiers MP3 libres de droits dans assets/audio/ :
 * - Soit un thème principal unique (`DEFAULT_TRACK`, ex: 'assets/audio/theme_aventure.mp3')
 * - Soit une musique différente par écran/monde dans `WORLD_TRACKS`.
 * Si aucun fichier MP3 n'est trouvé, le synthétiseur polyphonique intégré prend le relais automatiquement.
 */

export const AUDIO_TRACKS = {
  // Thème principal d'aventure (ex: 'assets/audio/theme_aventure.mp3' une fois le fichier déposé)
  DEFAULT_TRACK: 'assets/audio/theme_aventure.mp3',

  // Pistes optionnelles par écran / monde (ex: { title: 'assets/audio/accueil.mp3', 1: 'assets/audio/monde1.mp3' })
  WORLD_TRACKS: {
    title: null,
    tutorial: null,
    1: null,
    2: null,
    3: null,
    4: null,
    5: null,
    victory: null,
  },

  // Texte d'attribution affiché automatiquement dans l'écran Crédits
  CREDITS_ATTRIBUTION: 'Music: Bensound · Artist: Benjamin Tissot · License code: YGXACAXRPLIVDIMB',
};
