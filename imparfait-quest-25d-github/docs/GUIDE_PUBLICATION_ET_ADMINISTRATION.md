# Guide de publication et d’administration — IMPARFAIT QUEST

Ce guide est conçu pour une enseignante ne sachant pas programmer. Toutes les manipulations sont expliquées étape par étape, sans aucune ligne de code à écrire.

---

## 1. Logos officiels de The École (déjà intégrés)

Les deux logos officiels sont intégrés sans modification dans le dossier `assets/logos/` :
- `assets/logos/the-ecole-teal.png` (accueil, sélection des héros, classement, paramètres, badges)
- `assets/logos/the-ecole-red.png` (écran de victoire et crédits)

---

## 2. Préparer le classement général partagé (Google Sheets + Apps Script — 100 % gratuit)

Tant que cette étape n’est pas effectuée, le jeu fonctionne en **Mode démonstration local** (les scores restent uniquement sur l’appareil utilisé et ne sont jamais mélangés aux futurs scores officiels).

### Étape A — Créer le fichier Google Sheets privé
1. Connectez-vous à votre compte Google (ou Google Workspace The École).
2. Créez une nouvelle feuille de calcul Google Sheets intitulée par exemple : `IMPARFAIT QUEST - Classement`.
3. **Laissez ce fichier privé** (ne le partagez pas en lien public). Seules les données nécessaires au classement seront envoyées au jeu par le script.

### Étape B — Installer le script serveur
1. Dans votre Google Sheet, cliquez sur **Extensions** → **Apps Script**.
2. Effacez le texte déjà présent et copiez-collez l’intégralité du fichier `server/Code.gs` fourni dans le projet.
3. Cliquez sur l’icône **Enregistrer** (disquette).
4. En haut, sélectionnez la fonction `initialiserFeuilles` puis cliquez sur **Exécuter**.
5. Google vous demandera d’autoriser le script sur votre propre compte : cliquez sur **Examiner les autorisations** → choisissez votre compte → **Paramètres avancés** → **Accéder au projet (non sécurisé)** → **Autoriser**.
6. Revenez dans votre Google Sheet et rechargez la page : les onglets **Scores** et **Parametres** sont créés automatiquement, ainsi qu’un nouveau menu **IMPARFAIT QUEST** en haut de l’écran !

### Étape C — Publier l’application Web du classement
1. Retournez dans **Extensions** → **Apps Script**.
2. Cliquez sur **Déployer** → **Nouveau déploiement**.
3. Cliquez sur la roue crantée à côté de « Sélectionner le type » → choisissez **Application Web**.
4. Réglez :
   - **Exécuter en tant que :** Moi (votre adresse)
   - **Qui a accès :** Tout le monde *(obligatoire pour que les élèves puissent envoyer leur score sans compte Google personnel ; si votre administrateur Google Workspace bloque « Tout le monde », utilisez un compte Google personnel dédié ou demandez l’autorisation à l’informatique de l’école)*.
5. Cliquez sur **Déployer** et copiez l’URL générée (elle commence par `https://script.google.com/macros/s/.../exec`).

### Étape D — Connecter l’URL au jeu
1. Ouvrez le fichier `src/config/apiConfig.js`.
2. Collez l’URL entre les guillemets de `APPS_SCRIPT_URL: '...'`.
3. Enregistrez le fichier. C’est tout !

---

## 3. Publier le jeu gratuitement en ligne (GitHub Pages)

1. Créez un compte gratuit sur [github.com](https://github.com) (ou utilisez le compte de la classe).
2. Créez un nouveau dépôt nommé par exemple `imparfait-quest`.
3. **Important pour la confidentialité :** ne déposez jamais les photographies originales des enseignants dans le dépôt public. Le dossier `assets/characters/` contient uniquement les portraits illustrés.
4. Importez l’ensemble des fichiers du dossier `imparfait-quest` dans le dépôt.
5. Dans le dépôt, allez dans **Settings** → **Pages**.
6. Sous **Source**, sélectionnez `Deploy from a branch`, puis choisissez la branche `main` et le dossier `/ (root)`, puis cliquez sur **Save**.
7. Au bout de 1 à 2 minutes, GitHub affiche l’URL publique du jeu (ex. `https://votre-compte.github.io/imparfait-quest/`), utilisable directement sur Mac, Windows, Chromebook et iPad !

---

## 4. Administrer le classement au quotidien (sans programmer)

Tout se fait directement depuis votre fichier privé **Google Sheets** :

- **Consulter les scores :** ouvrez l’onglet `Scores`.
- **Supprimer un prénom inapproprié ou un score douteux :** faites un clic droit sur le numéro de la ligne concernée → **Supprimer la ligne**.
- **Désactiver temporairement le classement (sans empêcher de jouer) :** dans le menu en haut **IMPARFAIT QUEST** → **Activer / Désactiver le classement** (ou changez `OUI` en `NON` dans la cellule `B2` de l’onglet `Parametres`).
- **Réinitialiser le classement (ex. entre deux années scolaires) :** menu **IMPARFAIT QUEST** → **Réinitialiser le classement**. Le script crée automatiquement une copie de sauvegarde datée (`Archive_...`) avant de vider l’onglet `Scores` !
- **Exporter les résultats :** **Fichier** → **Télécharger** → **Valeurs séparées par des virgules (.csv)** ou **Microsoft Excel (.xlsx)**.
- **Sauvegarde et restauration :** chaque onglet `Archive_...` conserve l’historique. Pour restaurer une archive, copiez simplement les lignes de l’archive vers l’onglet `Scores`.

---

## 5. Modifier les questions ou activer le mode « Pseudonyme uniquement »

### Consulter ou enrichir les défis pédagogiques
- Ouvrez `docs/banque-defis.csv` avec Excel ou Google Sheets pour consulter les **315 défis** existants.
- Pour modifier ou ajouter des questions dans le jeu sans toucher au code du moteur :
  1. Dupliquez le fichier `src/data/custom-challenges.example.json` et renommez la copie en `src/data/custom-challenges.json`.
  2. Modifiez ou ajoutez vos défis en gardant la même structure (`id`, `world`, `prompt`, `choices`, `answer`, `hint`, `explanation`).

### Passer en mode « Pseudonyme uniquement »
Dans `src/config/apiConfig.js`, remplacez `PSEUDONYM_ONLY_MODE: false` par `PSEUDONYM_ONLY_MODE: true`.

---

## 6. Liste de contrôle des autorisations institutionnelles (avant diffusion aux élèves)

Avant de partager le lien avec les élèves de CM2 de The École, vérifiez avec la direction :

1. **Protection des données des enfants (COPPA / politique d’établissement) :** le jeu ne collecte aucun nom de famille, classe, âge, e-mail, mot de passe ni traceur publicitaire. Toutefois, **si votre déploiement Google Apps Script est réglé sur « Tout le monde », le classement (prénoms ou pseudonymes saisis) est techniquement accessible via l’URL du jeu sans authentification**. Une URL non répertoriée ne constitue pas une barrière de sécurité : si la politique de l’école l’exige, activez `PSEUDONYM_ONLY_MODE: true` afin que les élèves choisissent uniquement un pseudonyme.
2. **Accord des enseignants représentés :** confirmer l’accord de Camille, Carl et Quitterie pour l’utilisation de leurs avatars illustrés inspirés de leurs traits.
3. **Utilisation du logo officiel de The École :** valider auprès de la communication de The École l’affichage du logo sur le jeu hébergé.
4. **Hébergement & réseau scolaire :** vérifier que `github.io` et `script.google.com` ne sont pas bloqués par le pare-feu des Chromebooks / iPads de l’école.
