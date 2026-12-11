/**
 * Interface modale des défis grammaticaux et du feedback pédagogique.
 * - Formats variés : choix multiples, saisie avec clavier d'accents virtuel,
 *   constructeur radical+terminaison, correction d'erreur, portails des valeurs.
 * - Code visuel pédagogique cohérent (couleur + soulignement + encadrement) :
 *   Sujet (Blue), Radical (Teal), -iss- (Yellow), Terminaison (Orange), Orthographe (Red).
 */

import { soundEngine } from '../engine/audio.js';
import { SCORING_RULES } from '../config/gameConfig.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatPromptHtml(challenge) {
  let html = escapeHtml(challenge.prompt);
  // Met en valeur les mots entre **mot** (ex. Monde 4)
  html = html.replace(/\*\*(.+?)\*\*/g, '<mark class="verb-highlight">$1</mark>');
  if (challenge.wrongWord) {
    const escapedWrong = escapeHtml(challenge.wrongWord);
    html = html.replace(
      escapedWrong,
      `<span class="wrong-word-pill" title="Mot à corriger">${escapedWrong}</span>`
    );
  }
  return html;
}

function normalizeAnswer(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/\s+/g, ' ');
}

function renderVisualAnalysis(analysis) {
  if (!analysis) return '';
  const parts = [];
  if (analysis.subject) {
    parts.push(`<span class="ped-chip ped-subject"><small>Sujet</small><strong>${escapeHtml(analysis.subject)}</strong></span>`);
  }
  if (analysis.radical) {
    parts.push(`<span class="ped-chip ped-radical"><small>Radical</small><strong>${escapeHtml(analysis.radical)}-</strong></span>`);
  }
  if (analysis.issSegment) {
    parts.push(`<span class="ped-chip ped-iss"><small>2e gr.</small><strong>-${escapeHtml(analysis.issSegment)}-</strong></span>`);
  }
  if (analysis.ending) {
    parts.push(`<span class="ped-chip ped-ending"><small>Terminaison</small><strong>-${escapeHtml(analysis.ending)}</strong></span>`);
  }
  if (analysis.orthoNote) {
    parts.push(`<span class="ped-chip ped-ortho"><small>Orthographe</small><strong>${escapeHtml(analysis.orthoNote)}</strong></span>`);
  }
  return `<div class="ped-analysis-row">${parts.join('')}</div>`;
}

export function openChallengeModal({
  challenge,
  nodeTitle,
  worldColor,
  isTutorial,
  hintCharges,
  onUseHintCharge,
  onComplete,
  onClose,
}) {
  const overlay = document.getElementById('modal-overlay');
  let attempts = 0;
  let usedHint = false;
  let solved = false;

  const isPortalClassification = challenge.world === 4 && challenge.format === 'classification';

  const portalMeta = {
    'La description': { color: '#5CB8B2', icon: '👁️‍🗨️', badge: 'TEAL · Décor & portrait' },
    'L’habitude dans le passé': { color: '#F4B233', icon: '🔄', badge: 'YELLOW · Action répétée' },
    'L’action de second plan': { color: '#F05662', icon: '⚡', badge: 'RED · Arrière-plan du récit' },
  };

  function render() {
    const potentialPts = isTutorial
      ? 0
      : usedHint || attempts >= 2
      ? SCORING_RULES.WITH_HINT_OR_MORE_TRIES
      : attempts === 1
      ? SCORING_RULES.SECOND_TRY_NO_HINT
      : SCORING_RULES.FIRST_TRY_NO_HINT;

    overlay.innerHTML = `
      <div class="modal-card challenge-card" style="--world-accent: ${worldColor}">
        <div class="challenge-header">
          <div>
            <span class="challenge-badge">${escapeHtml(nodeTitle || 'Défi grammatical')}</span>
            <span class="challenge-points-preview">
              ${isTutorial ? 'Tutoriel (non classé)' : `Gain actuel : +${potentialPts} pts`}
            </span>
          </div>
          <button class="btn-icon-close" id="ch-close" aria-label="Fermer et mettre en pause">✕</button>
        </div>

        <div class="challenge-prompt">
          ${formatPromptHtml(challenge)}
        </div>

        ${challenge.format === 'builder' && challenge.radical ? `
          <div class="builder-preview">
            <span class="ped-chip ped-radical"><strong>${escapeHtml(challenge.radical)}-</strong></span>
            <span class="builder-plus">+</span>
            <span class="builder-slot" id="builder-slot">?</span>
          </div>
        ` : ''}

        <div id="ch-hint-box" class="challenge-hint-box ${usedHint ? '' : 'hidden'}">
          <strong>Indice du grimoire :</strong> ${escapeHtml(challenge.hint)}
        </div>

        <div id="ch-interaction-area" class="challenge-interaction">
          ${renderInteractionControls()}
        </div>

        <div id="ch-feedback" class="challenge-feedback hidden"></div>

        <div class="challenge-footer">
          <button class="btn-secondary" id="ch-hint-btn" ${usedHint || hintCharges <= 0 ? 'disabled' : ''}>
            📖 Indice du grimoire (${hintCharges})
          </button>
          <span class="challenge-timer-note">Prends tout ton temps, aucun chronomètre !</span>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    document.getElementById('ch-close').onclick = () => {
      overlay.classList.add('hidden');
      onClose?.();
    };

    document.getElementById('ch-hint-btn').onclick = () => {
      if (usedHint || hintCharges <= 0 || solved) return;
      usedHint = true;
      hintCharges--;
      onUseHintCharge?.();
      soundEngine.playCollect();
      document.getElementById('ch-hint-box').classList.remove('hidden');
      document.getElementById('ch-hint-btn').disabled = true;
      document.getElementById('ch-hint-btn').textContent = `📖 Indice affiché (${hintCharges})`;
      const preview = overlay.querySelector('.challenge-points-preview');
      if (preview && !isTutorial) preview.textContent = `Gain actuel : +${SCORING_RULES.WITH_HINT_OR_MORE_TRIES} pts`;
    };

    bindInteractionEvents();
  }

  function renderInteractionControls() {
    if (challenge.format === 'input' || challenge.format === 'correction') {
      const accents = ['é', 'è', 'ê', 'à', 'ç', 'î', 'û', 'ô'];
      return `
        <div class="input-answer-wrap">
          <input type="text" id="ch-text-input" class="ch-text-input" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Écris le verbe conjugué ici..." />
          <div class="accent-bar" aria-label="Touches d'accents français">
            ${accents.map((a) => `<button type="button" class="accent-key" data-char="${a}">${a}</button>`).join('')}
          </div>
          <button type="button" id="ch-submit-text" class="btn-primary">Valider ma réponse</button>
        </div>
      `;
    }

    // QCM / Builder / Classification
    const choices = challenge.choices || [];
    return `
      <div class="choices-grid ${isPortalClassification ? 'portal-choices' : ''}">
        ${choices
          .map((choice, idx) => {
            if (isPortalClassification && portalMeta[choice]) {
              const pm = portalMeta[choice];
              return `
                <button type="button" class="choice-btn portal-choice-btn" data-choice="${escapeHtml(choice)}" style="--portal-color:${pm.color}">
                  <span class="portal-pill" style="background:${pm.color}">${escapeHtml(pm.badge)}</span>
                  <strong>${escapeHtml(choice)}</strong>
                </button>
              `;
            }
            return `
              <button type="button" class="choice-btn" data-choice="${escapeHtml(choice)}">
                <span class="choice-letter">${String.fromCharCode(65 + idx)}</span>
                <span>${escapeHtml(choice)}</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function bindInteractionEvents() {
    const inputEl = document.getElementById('ch-text-input');
    if (inputEl) {
      setTimeout(() => inputEl.focus(), 50);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          evaluateAnswer(inputEl.value);
        }
      });
      document.getElementById('ch-submit-text').onclick = () => evaluateAnswer(inputEl.value);
      overlay.querySelectorAll('.accent-key').forEach((btn) => {
        btn.onclick = () => {
          const ch = btn.dataset.char;
          const start = inputEl.selectionStart ?? inputEl.value.length;
          const end = inputEl.selectionEnd ?? inputEl.value.length;
          inputEl.value = inputEl.value.slice(0, start) + ch + inputEl.value.slice(end);
          inputEl.focus();
          inputEl.setSelectionRange(start + 1, start + 1);
        };
      });
    }

    overlay.querySelectorAll('.choice-btn').forEach((btn) => {
      btn.onclick = () => {
        const val = btn.dataset.choice;
        const slot = document.getElementById('builder-slot');
        if (slot) slot.textContent = `-${val}`;
        evaluateAnswer(val, btn);
      };
    });
  }

  function evaluateAnswer(rawValue, clickedBtn = null) {
    if (solved) return;
    const cleaned = normalizeAnswer(rawValue);
    if (!cleaned) return;

    attempts++;
    const acceptable = (challenge.acceptableAnswers || [challenge.answer]).map(normalizeAnswer);
    const isCorrect = acceptable.includes(cleaned);

    const fb = document.getElementById('ch-feedback');
    fb.classList.remove('hidden', 'fb-success', 'fb-error');

    if (isCorrect) {
      solved = true;
      soundEngine.playSuccess();
      if (clickedBtn) clickedBtn.classList.add('is-correct');
      fb.classList.add('fb-success');
      fb.innerHTML = `
        <div class="fb-title">✓ Bravo ! C’est exactement ça !</div>
        <p>${escapeHtml(challenge.explanation)}</p>
        ${renderVisualAnalysis(challenge.analysis)}
        <button type="button" id="ch-continue-btn" class="btn-primary">Continuer l’aventure</button>
      `;
      overlay.querySelectorAll('.choice-btn, #ch-submit-text, #ch-text-input').forEach((el) => {
        el.disabled = true;
      });
      document.getElementById('ch-continue-btn').onclick = () => {
        overlay.classList.add('hidden');
        onComplete({ attempts, usedHint });
      };
    } else {
      soundEngine.playError();
      if (clickedBtn) clickedBtn.classList.add('is-wrong');
      fb.classList.add('fb-error');
      const encouragement =
        attempts === 1
          ? 'Ce n’est pas encore la bonne forme, mais tu peux réessayer !'
          : 'Observe bien les indices ci-dessous et essaie une nouvelle fois !';
      fb.innerHTML = `
        <div class="fb-title">↺ Presque ! Réfléchissons ensemble</div>
        <p>${encouragement}</p>
        <p class="fb-hint-inline"><strong>Piste :</strong> ${escapeHtml(challenge.hint)}</p>
        ${attempts >= 2 ? `<p class="fb-rule-inline">${escapeHtml(challenge.explanation)}</p>${renderVisualAnalysis(challenge.analysis)}` : ''}
      `;
      const preview = overlay.querySelector('.challenge-points-preview');
      if (preview && !isTutorial) {
        const nextPts = usedHint || attempts >= 2 ? SCORING_RULES.WITH_HINT_OR_MORE_TRIES : SCORING_RULES.SECOND_TRY_NO_HINT;
        preview.textContent = `Prochain essai : +${nextPts} pts`;
      }
    }
  }

  render();
}
