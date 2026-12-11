/**
 * Point d'entrée principal d'IMPARFAIT QUEST — Les maîtres du temps.
 * Orchestre la navigation entre écrans, le moteur 2.5D, le HUD, les défis,
 * le grimoire, les pouvoirs, les badges et les paramètres.
 */

import { CHARACTERS } from './config/characters.js';
import { POWERS } from './config/gameConfig.js';
import { loadTeacherCustomChallenges } from './data/challenges/index.js';
import { GameState } from './engine/gameState.js';
import { PlatformerEngine } from './engine/platformerEngine.js';
import { soundEngine } from './engine/audio.js';
import { buildWorldLayout, WORLD_METADATA } from './worlds/worldDefinitions.js';
import { openChallengeModal } from './ui/challengeModal.js';
import { openGrimoireModal } from './ui/grimoire.js';
import {
  renderHomeScreen,
  renderIntroScreen,
  renderHeroSelectScreen,
  renderWorldMapScreen,
  renderVictoryScreen,
  renderLeaderboardScreen,
  renderBadgesScreen,
  renderSettingsScreen,
  renderCreditsScreen,
} from './ui/screens.js';

const SETTINGS_KEY = 'imparfait_quest_settings_v1';

class App {
  constructor() {
    this.root = document.getElementById('app-root');
    this.gameState = new GameState();
    this.engine = null;
    this.currentWorldId = null;
    this.settings = this.loadSettings();
    this.applyAudioAndVisualSettings();
    loadTeacherCustomChallenges();

    const unlockOnce = () => {
      soundEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    this.showHome();
  }

  isMuted() {
    return !this.settings.musicEnabled && !this.settings.sfxEnabled;
  }

  toggleMuteAll() {
    const currentlyMuted = this.isMuted();
    const nextState = currentlyMuted ? true : false;
    this.saveSettings({ musicEnabled: nextState, sfxEnabled: nextState });
    if (nextState) soundEngine.unlock();
    return this.isMuted();
  }

  loadSettings() {
    const defaults = {
      musicEnabled: true,
      musicVolume: 0.35,
      sfxEnabled: true,
      sfxVolume: 0.65,
      reducedMotion: false,
      easyPlatforming: false,
      showTouchControls: false,
      quality: 'high',
    };
    try {
      return { ...defaults, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}') };
    } catch {
      return defaults;
    }
  }

  saveSettings(next) {
    this.settings = { ...this.settings, ...next };
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.applyAudioAndVisualSettings();
  }

  applyAudioAndVisualSettings() {
    soundEngine.setMusicEnabled(this.settings.musicEnabled);
    soundEngine.setMusicVolume(this.settings.musicVolume);
    soundEngine.setSfxEnabled(this.settings.sfxEnabled);
    soundEngine.setSfxVolume(this.settings.sfxVolume);
    document.body.classList.toggle('reduced-motion', !!this.settings.reducedMotion);
    if (this.engine) {
      this.engine.configureSettings(this.settings);
    }
  }

  teardownEngine() {
    if (this.engine) {
      this.engine.destroy();
      this.engine = null;
    }
  }

  showHome() {
    this.teardownEngine();
    renderHomeScreen(this.root, {
      isMuted: this.isMuted(),
      onToggleMute: () => this.toggleMuteAll(),
      onStartIntro: () => this.showIntro(),
      onOpenGrimoire: () => openGrimoireModal(this.gameState, 'secrets'),
      onOpenMap: () => this.showWorldMap(),
      onOpenLeaderboard: () => this.showLeaderboard(null, () => this.showHome()),
      onOpenBadges: () => this.showBadges(),
      onOpenSettings: () => this.showSettings(() => this.showHome()),
      onOpenCredits: () => this.showCredits(),
    });
  }

  showIntro() {
    this.teardownEngine();
    renderIntroScreen(this.root, {
      onContinue: () => this.showHeroSelect(),
    });
  }

  showHeroSelect() {
    this.teardownEngine();
    renderHeroSelectScreen(this.root, this.gameState.characterId, {
      onBack: () => this.showHome(),
      onConfirm: (heroId) => {
        this.gameState.reset(heroId);
        this.showWorldMap();
      },
    });
  }

  showWorldMap() {
    this.teardownEngine();
    renderWorldMapScreen(this.root, this.gameState, {
      onBack: () => this.showHome(),
      onChangeHero: () => this.showHeroSelect(),
      onOpenGrimoire: () => openGrimoireModal(this.gameState, 'aventure'),
      onEnterWorld: (worldId) => this.startWorld(worldId),
    });
  }

  showLeaderboard(highlightId = null, onBack = null) {
    this.teardownEngine();
    renderLeaderboardScreen(this.root, highlightId, {
      onBack: onBack || (() => this.showHome()),
    });
  }

  showBadges() {
    this.teardownEngine();
    renderBadgesScreen(this.root, this.gameState, {
      onBack: () => this.showHome(),
    });
  }

  showSettings(onBack) {
    renderSettingsScreen(this.root, this.settings, {
      onUpdate: (next) => this.saveSettings(next),
      onBack,
    });
  }

  showCredits() {
    this.teardownEngine();
    renderCreditsScreen(this.root, {
      onBack: () => this.showHome(),
    });
  }

  showVictory() {
    this.teardownEngine();
    renderVictoryScreen(this.root, this.gameState, {
      onOpenLeaderboard: (hlId) => this.showLeaderboard(hlId, () => this.showVictory()),
      onReplay: () => {
        this.gameState.reset(this.gameState.characterId);
        this.showHeroSelect();
      },
      onHome: () => this.showHome(),
    });
  }

  startWorld(worldId) {
    this.teardownEngine();
    this.currentWorldId = worldId;
    const worldData = buildWorldLayout(worldId);
    const hero = CHARACTERS[this.gameState.characterId];
    const wp = this.gameState.worldProgress[worldId];

    soundEngine.playTheme(String(worldId));

    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const showTouch = this.settings.showTouchControls || isTouchDevice;

    this.root.innerHTML = `
      <section class="screen screen-play">
        <div class="hud-bar">
          <div class="hud-hero" style="--hero-color:${hero.color}">
            <img src="${hero.portraitPath}" alt="${hero.name}" class="hud-portrait" />
            <div>
              <strong>${hero.name}</strong>
              <span class="hud-hero-role" style="color:${hero.color}">${hero.title}</span>
              <span class="hud-world-name">${worldData.meta.subtitle} : ${worldData.meta.name}</span>
            </div>
          </div>

          <div class="hud-metrics">
            <div class="hud-pill" title="Score actuel">⭐ <strong id="hud-score">${this.gameState.score}</strong> pts</div>
            <div class="hud-pill" title="Défis réussis dans ce monde">📜 <strong id="hud-progress">${wp.solvedNodes.size} / ${worldData.challengeNodes.length}</strong></div>
            <div class="hud-pill" title="Cristaux récupérés">💎 <strong id="hud-crystals">${this.gameState.crystals.size} / 5</strong></div>
            <div class="hud-pill hud-streak" title="Série de bonnes réponses au 1er essai">🔥 <strong id="hud-streak">${this.gameState.currentStreak}</strong></div>
          </div>

          <div class="hud-powers">
            <button type="button" class="power-btn" id="pw-shield" title="Bouclier temporel (E ou 1)">🛡️ <span id="pw-shield-count">0</span></button>
            <button type="button" class="power-btn" id="pw-wings" title="Ailes du temps (R ou 2)">🪽 <span id="pw-wings-count">0</span></button>
            <button type="button" class="power-btn" id="pw-hourglass" title="Sablier enchanté (T ou 3)">⏳ <span id="pw-hourglass-count">0</span></button>
            <span class="power-badge-key" id="pw-key" title="Clé des mondes cachés">🗝️ <span id="pw-key-count">0</span></span>
          </div>

          <div class="hud-actions">
            <button type="button" class="btn-hud" id="hud-mute" title="Couper ou activer le son">${this.isMuted() ? '🔇' : '🔊'}</button>
            <button type="button" class="btn-hud" id="hud-grimoire" title="Ouvrir le Grimoire">📖 Grimoire</button>
            <button type="button" class="btn-hud" id="hud-pause" title="Mettre en pause">⏸ Pause</button>
          </div>
        </div>

        <div class="canvas-stage" id="canvas-stage">
          <canvas id="game-canvas"></canvas>
          <div id="toast-stack" class="toast-stack"></div>
          <button type="button" id="hud-interact-btn" class="floating-interact-btn hidden">✨ Interagir (Entrée)</button>
        </div>

        <div class="touch-controls ${showTouch ? '' : 'hidden'}" id="touch-controls">
          <div class="touch-left">
            <button type="button" class="touch-btn" id="t-left" aria-label="Aller à gauche">◀</button>
            <button type="button" class="touch-btn" id="t-right" aria-label="Aller à droite">▶</button>
          </div>
          <div class="touch-right">
            <button type="button" class="touch-btn touch-act" id="t-act">Agir</button>
            <button type="button" class="touch-btn touch-jump" id="t-jump">Saut</button>
          </div>
        </div>
      </section>
    `;

    const canvas = document.getElementById('game-canvas');
    this.engine = new PlatformerEngine(canvas, {
      onInteractNode: (node) => this.handleNodeInteract(worldId, worldData, node),
      onInteractNPC: (npc) => this.handleNpcDialogue(npc),
      onCollectShard: (shardId) => {
        const gained = this.gameState.collectBonusShard(worldId, shardId);
        this.updateHud(worldData);
        this.pushToast(gained > 0 ? `+${gained} — Éclat temporel bonus !` : 'Éclat d’entraînement collecté !', 'gold');
      },
      onCollectCrystal: () => this.handleWorldCrystalCollected(worldId, worldData),
      onOpenSecretDoor: (sd) => this.handleSecretDoor(worldId, worldData, sd),
      onHazardHit: (h) => this.pushToast(`Oups ! ${h.label} t’a repoussé, mais aucun point grammatical perdu !`, 'warn'),
      onToast: (msg, kind) => this.pushToast(msg, kind),
      onPowerTick: (activeTimers) => this.updateHudPowerStates(activeTimers),
      onRequestPower: (pid) => this.activatePower(pid),
    });

    this.engine.configureSettings(this.settings);
    this.engine.loadWorld(worldData, this.gameState.characterId, {
      solvedNodes: [...wp.solvedNodes],
      collectedIds: [...wp.collectedShards],
      crystalCollected: this.gameState.crystals.has(worldId),
      secretOpened: wp.secretOpened,
    });
    this.engine.start();

    this.updateHud(worldData);
    this.bindHudEvents(worldData);
    this.resizeHandler = () => this.engine?.resize();
    window.addEventListener('resize', this.resizeHandler);
  }

  bindHudEvents(worldData) {
    const muteBtn = document.getElementById('hud-mute');
    if (muteBtn) {
      muteBtn.onclick = () => {
        const muted = this.toggleMuteAll();
        muteBtn.textContent = muted ? '🔇' : '🔊';
      };
    }
    document.getElementById('hud-grimoire').onclick = () => {
      this.engine?.setPaused(true);
      openGrimoireModal(this.gameState, 'secrets', () => this.engine?.setPaused(false));
    };
    document.getElementById('hud-pause').onclick = () => this.openPauseModal(worldData);
    document.getElementById('hud-interact-btn').onclick = () => this.engine?.triggerInteract();

    document.getElementById('pw-shield').onclick = () => this.activatePower('shield');
    document.getElementById('pw-wings').onclick = () => this.activatePower('wings');
    document.getElementById('pw-hourglass').onclick = () => this.activatePower('hourglass');

    // Contrôles tactiles iPad
    const bindHold = (id, action) => {
      const el = document.getElementById(id);
      if (!el) return;
      const down = (e) => { e.preventDefault(); this.engine?.setVirtualInput(action, true); };
      const up = (e) => { e.preventDefault(); this.engine?.setVirtualInput(action, false); };
      el.addEventListener('pointerdown', down);
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
      el.addEventListener('pointercancel', up);
    };
    bindHold('t-left', 'left');
    bindHold('t-right', 'right');
    bindHold('t-jump', 'jump');
    document.getElementById('t-act')?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.engine?.triggerInteract();
    });
  }

  updateHud(worldData) {
    const wp = this.gameState.worldProgress[this.currentWorldId];
    const scoreEl = document.getElementById('hud-score');
    const progEl = document.getElementById('hud-progress');
    const crysEl = document.getElementById('hud-crystals');
    const strkEl = document.getElementById('hud-streak');

    if (scoreEl) scoreEl.textContent = this.gameState.score;
    if (progEl) progEl.textContent = `${wp.solvedNodes.size} / ${worldData.challengeNodes.length}`;
    if (crysEl) crysEl.textContent = `${this.gameState.crystals.size} / 5`;
    if (strkEl) strkEl.textContent = this.gameState.currentStreak;

    const setCount = (id, count) => {
      const el = document.getElementById(id);
      if (el) el.textContent = count;
    };
    setCount('pw-shield-count', this.gameState.powerCharges.shield);
    setCount('pw-wings-count', this.gameState.powerCharges.wings);
    setCount('pw-hourglass-count', this.gameState.powerCharges.hourglass);
    setCount('pw-key-count', this.gameState.powerCharges.secret_key);
  }

  updateHudPowerStates(activeTimers) {
    const toggleActive = (id, active, charges) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle('is-active', active);
      btn.disabled = charges <= 0 && !active;
    };
    toggleActive('pw-shield', activeTimers.shieldTimer > 0, this.gameState.powerCharges.shield);
    toggleActive('pw-wings', activeTimers.wingsTimer > 0, this.gameState.powerCharges.wings);
    toggleActive('pw-hourglass', activeTimers.hourglassTimer > 0, this.gameState.powerCharges.hourglass);

    // Afficher bouton d'interaction tactile / cliquable si cible proche
    const actBtn = document.getElementById('hud-interact-btn');
    if (actBtn && this.engine) {
      actBtn.classList.toggle('hidden', !this.engine.nearbyTarget);
    }
  }

  activatePower(powerId) {
    if (!this.engine || this.engine.paused) return;
    if ((this.gameState.powerCharges[powerId] || 0) <= 0) {
      this.pushToast(`Aucune charge de ${POWERS[powerId].name} disponible. Consulte le Grimoire pour savoir comment l’obtenir !`, 'info');
      return;
    }
    this.gameState.powerCharges[powerId]--;
    const durSec = Math.round((POWERS[powerId].durationMs || 15000) / 1000);
    this.engine.activatePowerEffect(powerId, durSec);
    soundEngine.playPowerUnlock();
    this.updateHud(this.engine.world);
    this.pushToast(`${POWERS[powerId].name} activé (${durSec} s) !`, 'success');
  }

  handleNodeInteract(worldId, worldData, node) {
    const challenges = this.gameState.worldChallenges[worldId] || [];
    const challenge = challenges[node.challengeIndex % challenges.length];
    if (!challenge) return;

    this.engine.setPaused(true);
    openChallengeModal({
      challenge,
      nodeTitle: node.title,
      worldColor: worldData.meta.color,
      isTutorial: worldId === 'tutorial',
      hintCharges: this.gameState.powerCharges.grimoire_secret,
      onUseHintCharge: () => {
        if (this.gameState.powerCharges.grimoire_secret > 0) {
          this.gameState.powerCharges.grimoire_secret--;
        }
      },
      onComplete: ({ attempts, usedHint }) => {
        this.engine.setPaused(false);
        this.engine.markNodeSolved(node.id);
        soundEngine.playMechanism();

        const res = this.gameState.recordChallengeResult({
          worldId,
          nodeId: node.id,
          challengeId: challenge.id,
          attempts,
          usedHint,
        });

        this.updateHud(worldData);
        if (worldId === 'tutorial') {
          this.pushToast('Défi d’entraînement réussi !', 'success');
        } else if (res.basePoints === 100) {
          this.pushToast('+100 — Réponse parfaite !', 'success');
        } else if (res.basePoints === 50) {
          this.pushToast('+50 — Seconde chance réussie !', 'success');
        } else {
          this.pushToast('+25 — Défi réussi avec de l’aide !', 'info');
        }

        this.processRewardEvents(res.events);
      },
      onClose: () => {
        this.engine.setPaused(false);
      },
    });
  }

  processRewardEvents(events) {
    for (const ev of events) {
      if (ev.type === 'streak' || ev.type === 'score') {
        this.pushToast(ev.label, 'gold');
      } else if (ev.type === 'badge') {
        soundEngine.playBadgeUnlock();
        this.pushToast(`🏅 Badge débloqué : ${ev.badge.name} !`, 'gold');
      } else if (ev.type === 'power') {
        soundEngine.playPowerUnlock();
        if (ev.firstTime) {
          this.showPowerExplanationModal(POWERS[ev.powerId]);
        } else {
          this.pushToast(`⚡ +1 charge : ${POWERS[ev.powerId].name} !`, 'success');
        }
      }
    }
  }

  showPowerExplanationModal(power) {
    this.engine?.setPaused(true);
    const overlay = document.getElementById('modal-overlay');
    overlay.innerHTML = `
      <div class="modal-card power-explain-card" style="--world-accent:${power.color}">
        <h2>⚡ Nouveau pouvoir débloqué : ${power.name} !</h2>
        <div class="power-explain-body">
          <p><strong>1. Ce que tu viens de gagner :</strong> ${power.name}.</p>
          <p><strong>2. Pourquoi tu l’as gagné :</strong> ${power.unlockConditionText}</p>
          <p><strong>3. À quoi il sert :</strong> ${power.description}</p>
          <p><strong>4. Comment l’utiliser :</strong> ${power.activationKey}.</p>
          <p><strong>5. Durée et limites :</strong> ${power.durationText}</p>
        </div>
        <button type="button" id="pw-ok-btn" class="btn-primary">Génial, j’ai compris !</button>
      </div>
    `;
    overlay.classList.remove('hidden');
    document.getElementById('pw-ok-btn').onclick = () => {
      overlay.classList.add('hidden');
      this.engine?.setPaused(false);
    };
  }

  handleNpcDialogue(npc) {
    this.engine.setPaused(true);
    const overlay = document.getElementById('modal-overlay');
    overlay.innerHTML = `
      <div class="modal-card npc-card" style="--world-accent:${npc.color}">
        <h3 style="color:${npc.color}">💬 ${npc.name}</h3>
        <p class="npc-text">« ${npc.dialogue} »</p>
        <button type="button" id="npc-ok" class="btn-primary">Merci !</button>
      </div>
    `;
    overlay.classList.remove('hidden');
    document.getElementById('npc-ok').onclick = () => {
      overlay.classList.add('hidden');
      this.engine?.setPaused(false);
    };
  }

  handleSecretDoor(worldId, worldData, sd) {
    if (this.gameState.powerCharges.secret_key <= 0) {
      this.pushToast('Cette porte secrète demande une Clé des mondes cachés (voir le Grimoire).', 'info');
      return;
    }
    this.gameState.powerCharges.secret_key--;
    this.gameState.worldProgress[worldId].secretOpened = true;
    this.engine.secretOpened = true;
    soundEngine.playPortal();
    let totalBonus = 0;
    for (let i = 0; i < (sd.rewardShards || 3); i++) {
      totalBonus += this.gameState.collectBonusShard(worldId, `secret_${worldId}_${i}`);
    }
    this.updateHud(worldData);
    this.pushToast(`🗝️ ${sd.label} ouverte ! +${totalBonus} pts d’éclats secrets !`, 'gold');
  }

  handleWorldCrystalCollected(worldId, worldData) {
    const res = this.gameState.completeWorld(worldId);
    this.updateHud(worldData);
    this.processRewardEvents(res.events);

    if (worldId === 5) {
      setTimeout(() => this.showVictory(), 900);
      return;
    }

    this.engine.setPaused(true);
    const overlay = document.getElementById('modal-overlay');
    const isTut = worldId === 'tutorial';
    overlay.innerHTML = `
      <div class="modal-card world-done-card" style="--world-accent:${worldData.meta.color}">
        <h2>💎 ${isTut ? 'Tutoriel terminé !' : `${worldData.meta.name} restauré !`}</h2>
        <p>${isTut
          ? 'Tu connais maintenant toutes les commandes pour partir sauver les cinq mondes !'
          : `Tu as récupéré le <strong>${worldData.meta.crystalName}</strong> et gagné +${res.pointsEarned} points de progression !`}</p>
        <div class="world-done-actions">
          ${worldId === 'tutorial'
            ? `<button type="button" id="wd-next" class="btn-primary">Partir vers le Monde 1 →</button>`
            : `<button type="button" id="wd-next" class="btn-primary">Monde suivant →</button>`}
          <button type="button" id="wd-map" class="btn-secondary">🗺️ Carte des mondes</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    document.getElementById('wd-next').onclick = () => {
      overlay.classList.add('hidden');
      const nextId = worldId === 'tutorial' ? 1 : Number(worldId) + 1;
      this.startWorld(nextId);
    };
    document.getElementById('wd-map').onclick = () => {
      overlay.classList.add('hidden');
      this.showWorldMap();
    };
  }

  openPauseModal(worldData) {
    this.engine?.setPaused(true);
    const overlay = document.getElementById('modal-overlay');
    overlay.innerHTML = `
      <div class="modal-card pause-card">
        <h2>⏸ Jeu en pause</h2>
        <p>${worldData.meta.subtitle} — ${worldData.meta.name}</p>
        <div class="pause-actions">
          <button type="button" id="ps-resume" class="btn-primary">▶ Reprendre la partie</button>
          <button type="button" id="ps-mute" class="btn-secondary">${this.isMuted() ? '🔇 Activer le son' : '🔊 Couper le son (Muet)'}</button>
          <button type="button" id="ps-grim" class="btn-secondary">📖 Ouvrir le Grimoire</button>
          <button type="button" id="ps-map" class="btn-secondary">🗺️ Carte des mondes</button>
          <button type="button" id="ps-home" class="btn-ghost">🏠 Retourner à l’accueil</button>
        </div>
      </div>
    `;
    overlay.classList.remove('hidden');

    document.getElementById('ps-resume').onclick = () => {
      overlay.classList.add('hidden');
      this.engine?.setPaused(false);
    };
    document.getElementById('ps-mute').onclick = () => {
      const muted = this.toggleMuteAll();
      document.getElementById('ps-mute').textContent = muted ? '🔇 Activer le son' : '🔊 Couper le son (Muet)';
      const hudMute = document.getElementById('hud-mute');
      if (hudMute) hudMute.textContent = muted ? '🔇' : '🔊';
    };
    document.getElementById('ps-grim').onclick = () => {
      openGrimoireModal(this.gameState, 'secrets', () => this.openPauseModal(worldData));
    };
    document.getElementById('ps-map').onclick = () => {
      overlay.classList.add('hidden');
      this.showWorldMap();
    };
    document.getElementById('ps-home').onclick = () => {
      overlay.classList.add('hidden');
      this.showHome();
    };
  }

  pushToast(message, kind = 'info') {
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const div = document.createElement('div');
    div.className = `game-toast toast-${kind}`;
    div.textContent = message;
    stack.appendChild(div);
    setTimeout(() => div.classList.add('fade-out'), 3000);
    setTimeout(() => div.remove(), 3500);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new App();
});
