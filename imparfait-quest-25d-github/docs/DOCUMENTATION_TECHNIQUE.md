# Documentation technique et évolutivité — IMPARFAIT QUEST

## 1. Évaluation de l'architecture technique (Section 30)

L'architecture retenue repose sur :
- **Moteur 2.5D autonome en JavaScript ES6 + HTML5 Canvas + Web Audio API** (sans dépendance CDN externe ni outil de compilation).
- **Hébergement statique gratuit :** GitHub Pages.
- **Serveur et base de données gratuits :** Google Apps Script + Google Sheets.

### Points techniques vérifiés
1. **CORS et redirections Google Apps Script :**
   - Les requêtes `POST` avec `Content-Type: application/json` déclenchent un preflight `OPTIONS` que Google Apps Script rejette. Le client (`src/services/leaderboardService.js`) envoie donc les données en `Content-Type: text/plain;charset=utf-8`, ce qui évite le preflight CORS tout en étant lu par `e.postData.contents` côté Apps Script.
   - Les requêtes `GET` et `POST` suivent nativement la redirection HTTP 302 de `script.google.com` vers `script.googleusercontent.com` sur Chrome, Firefox et Safari iPadOS récents.
2. **Quotas Google Apps Script (offre gratuite) :**
   - Limite de 20 000 appels `UrlFetch` / jour et ~30 exécutions simultanées. Pour une classe ou un niveau CM2 (30 à 40 élèves), les écritures n'ont lieu qu'en fin de partie complète (15–25 min) et sont protégées par `LockService.getScriptLock()` pour éviter toute collision d'écriture.
3. **Performances sur Chromebook & iPad :**
   - Zéro téléchargement de frameworks lourds ; les images d'avatars et de décors sont préchargées ; les effets de particules s'adaptent aux 3 niveaux de qualité (`high`, `medium`, `low`) et à l'option `reducedMotion`.
4. **Alternative si Google Workspace bloque les scripts publics :**
   - Si le domaine Google Workspace de The École interdit la publication d'Apps Script en accès « Tout le monde », il suffit soit de déployer le Google Sheet depuis un compte Google hors domaine restreint, soit de remplacer les 2 fonctions `fetchLeaderboard` et `submitScore` dans `src/services/leaderboardService.js` par Firebase Firestore (plan Spark gratuit).

---

## 2. Séparation modulaire et évolutivité (Collection The École Quest)

```
imparfait-quest/
├── index.html                  # Point d'entrée unique
├── styles/main.css             # Charte graphique et interfaces responsives
├── assets/
│   ├── logos/                  # Emplacements officiels The École (transparent & rouge)
│   ├── characters/             # Portraits illustrés (Camille, Carl, Quitterie)
│   └── worlds/                 # Illustrations panoramiques des mondes
├── src/
│   ├── config/
│   │   ├── theme.js            # 6 couleurs institutionnelles exactes (source unique)
│   │   ├── gameConfig.js       # Règles de score (80% grammaire), pouvoirs, badges, physique
│   │   ├── characters.js       # Profils et proportions des 3 personnages
│   │   └── apiConfig.js        # URL du serveur de classement + mode pseudonyme
│   ├── data/
│   │   └── challenges/         # Banque de 315 défis séparée du moteur (mondes 1 à 5)
│   ├── engine/
│   │   ├── audio.js            # Synthétiseur Web Audio API (musiques & bruitages)
│   │   ├── particles.js        # Système de particules adaptatif
│   │   ├── characterRenderer.js# Rendu vectoriel animé des 3 héros en jeu
│   │   ├── platformerEngine.js # Moteur 2.5D physique, parallaxe, interactions
│   │   └── gameState.js        # Progression, barème, pouvoirs, badges, session
│   ├── worlds/
│   │   └── worldDefinitions.js # Architecture des 5 mondes + tutoriel
│   ├── ui/
│   │   ├── challengeModal.js   # Interface des défis et feedback couleur+soulignement
│   │   ├── grimoire.js         # Grimoire interactif en 7 onglets
│   │   └── screens.js          # Accueil, intro, sélection, carte, victoire, classement
│   ├── services/
│   │   └── leaderboardService.js # Validation, filtre FR/EN, API + mode démo isolé
│   └── main.js                 # Orchestrateur principal
├── server/
│   └── Code.gs                 # Serveur Google Apps Script + gestion Google Sheets
└── docs/
    ├── banque-defis.csv        # Tableau consultable des 315 défis
    ├── GUIDE_PUBLICATION_ET_ADMINISTRATION.md
    ├── DOCUMENTATION_TECHNIQUE.md
    └── RAPPORT_DE_TESTS.md
```

### Réutilisation pour de futurs épisodes (*Passé simple Quest*, *Présent Quest*, *Fraction Quest*, etc.)
1. Dupliquer le dépôt.
2. Modifier `GAME_META` et `LEADERBOARD_CONFIG.GAME_ID` (le serveur `Code.gs` filtre déjà par colonne `JeuID`, permettant d'isoler chaque classement).
3. Remplacer les fichiers dans `src/data/challenges/` et la section 6 de `src/ui/grimoire.js`.
4. Conserver à l'identique le moteur `src/engine/`, la charte `src/config/theme.js` et les 3 héros `src/config/characters.js`.

---

## 3. Procédure de remplacement des avatars
- Pour remplacer les portraits d'interface : remplacez `assets/characters/camille_full.jpg`, `carl_full.jpg` ou `quitterie_full.jpg` (ou modifiez `portraitPath` dans `src/config/characters.js`).
- Pour ajuster l'apparence animée dans le canvas : modifiez uniquement les paramètres de `appearance` dans `src/config/characters.js` ou les couches de `src/engine/characterRenderer.js`.

---

## 4. Inventaire des licences des ressources utilisées
- **Code source, moteur 2.5D, rendus vectoriels et bruitages Web Audio API :** création originale pour le projet The École (libre d'utilisation et de modification par The École).
- **Musique d'ambiance (`assets/audio/theme_aventure.mp3`) :** Music: Bensound · Artist: Benjamin Tissot · License code: YGXACAXRPLIVDIMB.
- **Illustrations générées (`assets/characters/*.jpg`, `assets/worlds/*.jpg`) :** ressources originales générées spécialement pour ce projet via l'outil de génération d'images intégré, sans reprise de contenu tiers protégé.
- **Polices :** polices système natives (`Avenir Next`, `Nunito`, `Segoe UI`, `system-ui`), aucune police externe soumise à licence ou téléchargement réseau requis.
- **Logos officiels The École :** propriété de The École (à fournir et placer dans `assets/logos/`).
