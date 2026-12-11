/**
 * Modèle de configuration de l'API du classement partagé.
 * L'enseignante renseignera ici l'URL de son déploiement Google Apps Script
 * (voir docs/GUIDE_PUBLICATION_ET_ADMINISTRATION.md).
 * Tant que l'URL reste vide, le jeu fonctionne avec un classement de démonstration
 * local clairement identifié comme tel (jamais mélangé aux scores officiels).
 */

export const LEADERBOARD_CONFIG = {
  // Coller ici l'URL Web App de Google Apps Script (ex: 'https://script.google.com/macros/s/.../exec')
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbwAYeSLUGhXEn4AGKi2hLmCwTI771_z3TvV2UWZkc8ZTyXq3stfKrO_OmxuaryGndK3QQ/exec',

  // Clé publique d'identification du jeu (permet de réutiliser le même serveur pour Passé simple Quest, etc.)
  GAME_ID: 'imparfait-quest',
  GAME_VERSION: '1.0.0',

  // Si true, invite explicitement l'élève à utiliser un pseudonyme plutôt que son prénom
  PSEUDONYM_ONLY_MODE: false,

  // Désactivation temporaire possible par l'enseignante sans empêcher les élèves de jouer
  LEADERBOARD_ENABLED: true,
};
