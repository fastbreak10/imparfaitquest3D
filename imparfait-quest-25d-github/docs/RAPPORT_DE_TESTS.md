# Rapport de tests — IMPARFAIT QUEST

## 1. Tests automatisés effectués sur la banque pédagogique et le barème
- **Validation des défis (script Ruby sur `src/data/challenges/world*Challenges.js`) :**
  - **315 défis** classés validés (65 Monde 1, 65 Monde 2, 65 Monde 3, 60 Monde 4, 60 Monde 5) + **3 défis** de tutoriel.
  - **0 erreur** détectée (identifiants uniques, aucune option en double, réponse présente parmi les choix, indices et explications renseignés).
- **Vérification mathématique du barème (`src/config/gameConfig.js`) :**
  - Score maximal grammatical : **5 400 pts** (45 défis × 100 pts + 9 séries de 5 × 100 pts).
  - Score maximal progression & éclats bonus plafonnés : **1 350 pts** (5 cristaux × 100 + 5 mondes × 100 + défi final 200 + plafond bonus 150).
  - Score maximal total : **6 750 pts** → part des connaissances grammaticales = **80,0 % exact**.
- **Vérification des ressources graphiques :**
  - Présence vérifiée des 3 portraits illustrés (`camille_full.jpg`, `carl_full.jpg`, `quitterie_full.jpg`) et des 6 illustrations de décors (`title_backdrop.jpg`, `world1_forest.jpg` à `world5_clock.jpg`).

---

## 2. Tests interactifs en direct dans le navigateur (Chromium 1280×800)
Exécutés sur `http://127.0.0.1:4174/index.html` :

- **Console JavaScript :** **0 erreur** sur l’ensemble du parcours.
- **Écran d’accueil :** titre, slogan, boutons principaux et grille secondaire rendus proprement.
- **Grimoire de l’aventurier :** ouverture et navigation entre les 7 onglets, tableau des 6 terminaisons lisible sans coupure.
- **Cinématique d’introduction :** affichage du récit complet et boutons « Choisir mon héros » / « Passer l’introduction ».
- **Sélection des personnages :** affichage côte à côte des 3 héros en 3 colonnes avec Camille visiblement plus petite (`156,4 × 233,2 px`) que Carl et Quitterie (`177,8 × 265,0 px` identiques), barre de confirmation visible sans défilement.
- **Carte des mondes :** Monde 1 et Tutoriel ouverts au départ, Mondes 2 à 5 verrouillés.
- **Gameplay Monde 1 & Défi grammatical :** déplacements clavier (`ArrowRight`/`KeyD`), saut (`Space`), interaction (`KeyF`) sur *Fleur des terminaisons*, test d’une mauvaise réponse (retour pédagogique immédiat + indice + passage de +100 à +50 pts) puis d’une bonne réponse (+50 pts ajoutés au HUD `50 pts`, progression `1 / 9`, coche verte sur le nœud).
- **Pause, Paramètres, Badges, Classement, Crédits :** tous les écrans s’ouvrent sans erreur ; le mode démonstration local du classement est clairement signalé.
- **Correctifs appliqués après test :**
  - Suppression du 404 sur `custom-challenges.json` (ajout d’un fichier par défaut vide → HTTP 200 OK).
  - Ajustement dynamique de la largeur de la pilule de guidage dans le canvas (`drawCompassGuide`) et raccourcissement du libellé de progression sur les cartes de badges.

---

## 3. Tests nécessitant un environnement externe (non exécutés ici)
Les vérifications suivantes ne peuvent pas être exécutées dans cet environnement isolé et devront être testées après publication :

1. **Test sur un véritable iPad (Safari iPadOS) :** vérifier la prise en main des boutons tactiles en mode paysage et l’absence de débordement avec le clavier virtuel iOS.
2. **Test sur un Chromebook scolaire :** vérifier la fluidité sur matériel d’établissement et l’absence de blocage par le pare-feu scolaire.
3. **Test du classement en direct avec Google Sheets / Apps Script :** à tester après avoir collé votre URL Web App dans `src/config/apiConfig.js` (soumission depuis deux appareils différents, onglets Jour/Semaine/Toujours en heure `America/New_York`, test de charge avec 30–40 élèves simultanés).
4. **Intégration finale des 2 logos officiels The École :** déposer `assets/logos/the-ecole-transparent.png` et `assets/logos/the-ecole-red.png` et vérifier leur rendu visuel.
