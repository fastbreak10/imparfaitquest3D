/**
 * Le grimoire de l'aventurier — Guide interactif en 7 sections (Section 25 du GDD).
 * Accessible depuis l'accueil, la pause et la fin de partie.
 */

import { CHARACTER_LIST } from '../config/characters.js';
import { POWERS, BADGES, SCORING_RULES } from '../config/gameConfig.js';
import { WORLD_METADATA } from '../worlds/worldDefinitions.js';
import { loadLocalBadges } from '../services/leaderboardService.js';
import { soundEngine } from '../engine/audio.js';

const SECTIONS = [
  { id: 'aventure', label: '1. L’aventure' },
  { id: 'jouer', label: '2. Comment jouer' },
  { id: 'points', label: '3. Points & récompenses' },
  { id: 'pouvoirs', label: '4. Pouvoirs magiques' },
  { id: 'badges', label: '5. Les badges' },
  { id: 'secrets', label: '6. Secrets de l’imparfait' },
  { id: 'classement', label: '7. Le classement' },
];

export function openGrimoireModal(gameState, initialTab = 'secrets', onClose = null) {
  const overlay = document.getElementById('modal-overlay');
  let activeTab = initialTab;

  function render() {
    overlay.innerHTML = `
      <div class="modal-card grimoire-card">
        <div class="grimoire-header">
          <div class="grimoire-title-group">
            <span class="grimoire-emblem">📖</span>
            <div>
              <h2>Le Grimoire de l’Aventurier</h2>
              <p>Guide officiel d’IMPARFAIT QUEST · Fiche-outil V4 CM2</p>
            </div>
          </div>
          <button class="btn-icon-close" id="grim-close" aria-label="Fermer le grimoire">✕</button>
        </div>

        <div class="grimoire-tabs" role="tablist">
          ${SECTIONS.map(
            (s) => `
              <button type="button" role="tab" class="grim-tab ${activeTab === s.id ? 'active' : ''}" data-tab="${s.id}">
                ${s.label}
              </button>
            `
          ).join('')}
        </div>

        <div class="grimoire-body">
          ${renderSection(activeTab, gameState)}
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    document.getElementById('grim-close').onclick = () => {
      overlay.classList.add('hidden');
      onClose?.();
    };

    overlay.querySelectorAll('.grim-tab').forEach((btn) => {
      btn.onclick = () => {
        soundEngine.playCollect();
        activeTab = btn.dataset.tab;
        render();
      };
    });
  }

  render();
}

function renderSection(tab, gameState) {
  switch (tab) {
    case 'aventure':
      return `
        <h3>L’histoire du Royaume du Temps</h3>
        <p>La Grande Horloge du Temps s’est brisée et ses cinq cristaux ont été dispersés à travers cinq mondes. Sans eux, les souvenirs s’effacent ! L’imparfait de l’indicatif est la source d’énergie qui permet de réparer le passé.</p>
        <h4>Les trois héros de The École</h4>
        <div class="grim-grid-3">
          ${CHARACTER_LIST.map(
            (c) => `
              <div class="grim-box" style="border-color:${c.color}">
                <strong style="color:${c.color}">${c.name}</strong> — <em>${c.title}</em>
                <p>Objet magique : <strong>${c.magicObject.name}</strong></p>
                <p class="small-muted">${c.quote}</p>
              </div>
            `
          ).join('')}
        </div>
        <h4>Les cinq mondes et leurs cristaux</h4>
        <div class="grim-list">
          ${[1, 2, 3, 4, 5]
            .map((w) => {
              const m = WORLD_METADATA[w];
              return `<div class="grim-row"><span class="dot" style="background:${m.color}"></span><strong>${m.subtitle} — ${m.name}</strong> : ${m.crystalName} · <em>${m.objective}</em></div>`;
            })
            .join('')}
        </div>
      `;

    case 'jouer':
      return `
        <h3>Comment jouer</h3>
        <div class="grim-grid-2">
          <div class="grim-box">
            <h4>Sur ordinateur & Chromebook</h4>
            <ul>
              <li><strong>Se déplacer :</strong> Flèches ← / → (ou Q/D sur AZERTY, A/D sur QWERTY)</li>
              <li><strong>Courir :</strong> Maintenir Maj (Shift)</li>
              <li><strong>Sauter :</strong> Espace, ↑, Z ou W</li>
              <li><strong>Interagir (coffres, ponts, portes, PNJ) :</strong> Entrée</li>
              <li><strong>Pouvoirs :</strong> 1/E (Bouclier), 2/R (Ailes), 3/T (Sablier)</li>
            </ul>
          </div>
          <div class="grim-box">
            <h4>Sur iPad (tactile)</h4>
            <ul>
              <li>Boutons tactiles ◀ et ▶ en bas à gauche pour avancer.</li>
              <li>Bouton <strong>Saut</strong> et bouton <strong>Agir</strong> en bas à droite.</li>
              <li>Clavier virtuel d’accents français (é, è, ê, ç, à...) intégré dans les défis à écrire !</li>
              <li>Option « Aide aux déplacements » disponible dans les Paramètres.</li>
            </ul>
          </div>
        </div>
        <p class="grim-note">💡 <strong>Règle rassurante :</strong> aucun chronomètre pour répondre aux défis ! Et tomber dans un gouffre te ramène au point de sauvegarde sans jamais te faire perdre de points grammaticaux.</p>
      `;

    case 'points':
      return `
        <h3>Système de points transparent</h3>
        <table class="grim-table">
          <thead><tr><th>Action</th><th>Points</th></tr></thead>
          <tbody>
            <tr><td>Bonne réponse au 1er essai, sans indice</td><td><strong>+${SCORING_RULES.FIRST_TRY_NO_HINT} pts</strong></td></tr>
            <tr><td>Bonne réponse au 2e essai, sans indice</td><td><strong>+${SCORING_RULES.SECOND_TRY_NO_HINT} pts</strong></td></tr>
            <tr><td>Bonne réponse après un indice ou 3+ essais</td><td><strong>+${SCORING_RULES.WITH_HINT_OR_MORE_TRIES} pts</strong></td></tr>
            <tr><td>Série de 5 bonnes réponses consécutives au 1er essai</td><td><strong>+${SCORING_RULES.STREAK_BONUS} pts</strong></td></tr>
            <tr><td>Cristal temporel récupéré (5 mondes)</td><td><strong>+${SCORING_RULES.CRYSTAL_BONUS} pts</strong></td></tr>
            <tr><td>Monde terminé (5 mondes)</td><td><strong>+${SCORING_RULES.WORLD_COMPLETE_BONUS} pts</strong></td></tr>
            <tr><td>Défi final de la Grande Horloge réussi</td><td><strong>+${SCORING_RULES.FINAL_CHALLENGE_BONUS} pts</strong></td></tr>
            <tr><td>Éclats temporels bonus (plafonnés)</td><td><strong>+${SCORING_RULES.BONUS_ITEM_VALUE} pts</strong> (max ${SCORING_RULES.BONUS_ITEMS_MAX_POINTS} pts)</td></tr>
          </tbody>
        </table>
        <p class="grim-note">⚖️ <strong>Équité :</strong> les connaissances grammaticales représentent <strong>80 % du score maximal (${SCORING_RULES.MAX_GRAMMAR_SCORE} / ${SCORING_RULES.MAX_TOTAL_SCORE} pts)</strong>. Aucun bonus de vitesse n’existe et les 3 personnages ont exactement les mêmes capacités.</p>
      `;

    case 'pouvoirs':
      return `
        <h3>Les cinq pouvoirs magiques</h3>
        <div class="grim-grid-2">
          ${Object.values(POWERS)
            .map((p) => {
              const charges = gameState?.powerCharges?.[p.id] ?? 0;
              return `
                <div class="grim-box" style="border-left: 5px solid ${p.color}">
                  <div class="grim-power-head">
                    <strong style="color:${p.color}">${p.name}</strong>
                    <span class="pill">Charges actuelles : ${charges}</span>
                  </div>
                  <p>${p.description}</p>
                  <p class="small-muted"><strong>Déblocage :</strong> ${p.unlockConditionText}</p>
                  <p class="small-muted"><strong>Durée / Limite :</strong> ${p.durationText}</p>
                  <p class="small-muted"><strong>Activation :</strong> ${p.activationKey}</p>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

    case 'badges': {
      const localUnlocked = new Set(loadLocalBadges());
      return `
        <h3>Collection de badges</h3>
        <p class="small-muted">Ta collection personnelle est enregistrée localement dans ce navigateur (sans compte utilisateur).</p>
        <div class="grim-grid-2">
          ${BADGES.map((b) => {
            const prog = gameState ? gameState.getBadgeProgress(b) : 0;
            const unlocked = (gameState && gameState.unlockedBadges.has(b.id)) || localUnlocked.has(b.id);
            const pct = Math.min(100, Math.round((prog / b.target) * 100));
            return `
              <div class="grim-box ${unlocked ? 'badge-unlocked' : 'badge-locked'}">
                <strong style="color:${b.color}">${unlocked ? '🏅' : '🔒'} ${b.name}</strong>
                <p>${b.description}</p>
                <p class="small-muted"><strong>Condition :</strong> ${b.conditionText}</p>
                <div class="progress-mini"><div class="progress-mini-fill" style="width:${unlocked ? 100 : pct}%;background:${b.color}"></div></div>
                <span class="small-muted">${unlocked ? 'Débloqué !' : `Progression partie en cours : ${prog} / ${b.target}`}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    case 'secrets':
      return `
        <h3>Les secrets de l’imparfait (Fiche-outil V4)</h3>
        <div class="grim-grid-2">
          <div class="grim-box">
            <h4>1. Les 6 terminaisons universelles</h4>
            <p>Identiques pour <strong>tous les groupes</strong> :</p>
            <div class="ped-table-endings">
              <div><span class="ped-chip ped-subject">je</span> → <span class="ped-chip ped-ending">-ais</span></div>
              <div><span class="ped-chip ped-subject">tu</span> → <span class="ped-chip ped-ending">-ais</span></div>
              <div><span class="ped-chip ped-subject">il / elle / on</span> → <span class="ped-chip ped-ending">-ait</span></div>
              <div><span class="ped-chip ped-subject">nous</span> → <span class="ped-chip ped-ending">-ions</span></div>
              <div><span class="ped-chip ped-subject">vous</span> → <span class="ped-chip ped-ending">-iez</span></div>
              <div><span class="ped-chip ped-subject">ils / elles</span> → <span class="ped-chip ped-ending">-aient</span></div>
            </div>
          </div>
          <div class="grim-box">
            <h4>2. Trouver le radical</h4>
            <p>On prend <strong>« nous » au présent</strong> et on retire <strong>-ons</strong> :</p>
            <ul>
              <li><strong>1er groupe :</strong> nous dansons → <span class="ped-chip ped-radical">dans-</span> (je dansais, nous dansions)</li>
              <li><strong>2e groupe :</strong> nous finissons → <span class="ped-chip ped-radical">fin</span><span class="ped-chip ped-iss">-iss-</span> (on entend le son [s] du serpent : je finissais, nous finissions)</li>
              <li><strong>3e groupe :</strong> nous partons → <span class="ped-chip ped-radical">part-</span> ; nous prenons → <span class="ped-chip ped-radical">pren-</span> ; nous faisons → <span class="ped-chip ped-radical">fais-</span> ; nous voyons → <span class="ped-chip ped-radical">voy-</span> ; nous peignons → <span class="ped-chip ped-radical">peign-</span></li>
              <li><strong>Auxiliaires :</strong> <strong>avoir</strong> → <span class="ped-chip ped-radical">av-</span> (j’avais) · <strong>être (exception !)</strong> → <span class="ped-chip ped-radical">ét-</span> (j’étais, nous étions)</li>
            </ul>
          </div>
        </div>

        <div class="grim-grid-2" style="margin-top:12px">
          <div class="grim-box">
            <h4>3. Particularités orthographiques</h4>
            <ul>
              <li><strong>Verbes en -ger :</strong> on garde <strong>e</strong> devant a pour garder le son [ʒ] : <em>je mangeais, il changeait</em>. <strong>Mais sans e</strong> avec nous/vous : <em>nous mangions, vous rangiez</em>.</li>
              <li><strong>Verbes en -cer :</strong> on met <strong>ç</strong> devant a pour garder le son [s] : <em>je lançais, elles effaçaient</em>. <strong>Jamais de ç</strong> avec nous/vous : <em>nous lancions, vous annonciez</em>.</li>
              <li><strong>Verbes en -ier (et -ire comme sourire) :</strong> deux i successifs avec nous/vous : <em>nous criions, vous oubliiez, nous souriions, vous étudiiez</em>.</li>
              <li><strong>Verbes en -yer :</strong> on garde y devant i avec nous/vous : <em>nous payions, vous balayiez, nous voyions</em>.</li>
            </ul>
          </div>
          <div class="grim-box">
            <h4>4. Les trois valeurs de l’imparfait</h4>
            <ul>
              <li><span class="pill" style="background:#5CB8B2;color:#121B33">1. La description</span> Décrit un lieu, un personnage, un objet : <em>« La forêt était immense. »</em></li>
              <li><span class="pill" style="background:#F4B233;color:#121B33">2. L’habitude dans le passé</span> Action qui se répétait régulièrement : <em>« Chaque matin, Carl réparait l’horloge. »</em></li>
              <li><span class="pill" style="background:#F05662;color:#FAF6EE">3. L’action de second plan</span> Arrière-plan quand survient une action de premier plan : <em>« Camille traversait la forêt lorsqu’un cristal apparut. »</em></li>
            </ul>
          </div>
        </div>
      `;

    case 'classement':
      return `
        <h3>Comment fonctionne le classement</h3>
        <ul>
          <li>Seules les aventures complètes (5 mondes terminés) peuvent rejoindre le classement des maîtres du temps.</li>
          <li>Chaque partie compte exactement <strong>45 défis classés</strong> (9 par monde) pour une équité totale.</li>
          <li>À la fin de la partie, tu peux choisir d’inscrire <strong>uniquement ton prénom ou un pseudonyme</strong> (aucun nom de famille, classe ou mot de passe demandé).</li>
          <li>Trois classements existent : <strong>Records du jour</strong>, <strong>de la semaine</strong> et <strong>de tous les temps</strong> (heure de New York).</li>
          <li>En cas d’égalité de points, le meilleur pourcentage de réussite au 1er essai départage les joueurs !</li>
        </ul>
      `;

    default:
      return '';
  }
}
