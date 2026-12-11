/**
 * Vues et écrans principaux d'IMPARFAIT QUEST :
 * Accueil, Cinématique d'intro, Sélection des 3 héros, Carte des 5 mondes,
 * HUD de jeu, Victoire, Classement (Jour/Semaine/Toujours), Badges, Paramètres, Crédits.
 */

import { CHARACTERS, CHARACTER_LIST } from '../config/characters.js';
import { GAME_META, POWERS, BADGES, SCORING_RULES } from '../config/gameConfig.js';
import { AUDIO_TRACKS } from '../config/audioConfig.js';
import { LEADERBOARD_CONFIG } from '../config/apiConfig.js';
import { WORLD_METADATA } from '../worlds/worldDefinitions.js';
import {
  fetchLeaderboard,
  submitScore,
  isOfficialServerConfigured,
  loadLocalBadges,
  clearDemoLeaderboard,
} from '../services/leaderboardService.js';
import { drawHeroCharacter } from '../engine/characterRenderer.js';
import { soundEngine } from '../engine/audio.js';

export function renderSchoolLogoHtml(variant = 'teal', extraClass = '') {
  const path = variant === 'red' ? 'assets/logos/the-ecole-red.png' : 'assets/logos/the-ecole-teal.png';
  const fallbackCls = variant === 'red' ? 'logo-fallback logo-fallback-red' : 'logo-fallback';
  return `
    <div class="school-logo-slot ${extraClass}">
      <img src="${path}" alt="Logo officiel de The École" class="school-logo-img"
           onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-flex';" />
      <span class="${fallbackCls}" style="display:none">
        <span class="logo-dots">
          <i style="background:#F05662"></i><i style="background:#FF7F41"></i><i style="background:#F4B233"></i>
          <i style="background:#93C90E"></i><i style="background:#5CB8B2"></i><i style="background:#68A2B8"></i>
        </span>
        <strong>The École</strong>
      </span>
    </div>
  `;
}

export function renderHomeScreen(container, handlers) {
  soundEngine.playTheme('title');
  container.innerHTML = `
    <section class="screen screen-home">
      <div class="home-backdrop" style="background-image:url('assets/worlds/title_backdrop.jpg')"></div>
      <div class="home-vignette"></div>

      <header class="home-topbar">
        ${renderSchoolLogoHtml('teal')}
        <div class="home-topbar-right">
          <button type="button" id="btn-home-mute" class="btn-mute-pill" aria-label="Couper ou activer le son">
            ${handlers.isMuted ? '🔇 Muet' : '🔊 Son'}
          </button>
          <span class="version-pill">StudioCM2Cam · v${GAME_META.version}</span>
        </div>
      </header>

      <div class="home-center">
        <div class="title-crest">
          <h1 class="game-title">${GAME_META.title}</h1>
          <h2 class="game-subtitle">${GAME_META.subtitle}</h2>
          <div class="title-badge-row">
            <span class="pill-color" style="background:#5CB8B2">Camille</span>
            <span class="pill-color" style="background:#F4B233">Carl</span>
            <span class="pill-color" style="background:#F05662">Quitterie</span>
          </div>
          <p class="game-slogan">« ${GAME_META.slogan} »</p>
        </div>

        <div class="home-actions">
          <button type="button" id="btn-start-adventure" class="btn-hero-cta">
            ✨ Commencer l’aventure
          </button>
          <div class="home-secondary-grid">
            <button type="button" class="btn-menu" id="btn-home-grimoire">📖 Le grimoire de l’aventurier</button>
            <button type="button" class="btn-menu" id="btn-home-map">🗺️ Carte des mondes</button>
            <button type="button" class="btn-menu" id="btn-home-leaderboard">🏆 Classement</button>
            <button type="button" class="btn-menu" id="btn-home-badges">🏅 Collection de badges</button>
            <button type="button" class="btn-menu" id="btn-home-settings">⚙️ Paramètres</button>
            <button type="button" class="btn-menu" id="btn-home-credits">📜 Crédits</button>
          </div>
        </div>
      </div>
    </section>
  `;

  const homeMuteBtn = document.getElementById('btn-home-mute');
  if (homeMuteBtn) {
    homeMuteBtn.onclick = () => {
      const muted = handlers.onToggleMute?.();
      homeMuteBtn.textContent = muted ? '🔇 Muet' : '🔊 Son';
    };
  }
  document.getElementById('btn-start-adventure').onclick = () => {
    soundEngine.unlock();
    soundEngine.playCollect();
    handlers.onStartIntro();
  };
  document.getElementById('btn-home-grimoire').onclick = () => { soundEngine.unlock(); handlers.onOpenGrimoire(); };
  document.getElementById('btn-home-map').onclick = () => { soundEngine.unlock(); handlers.onOpenMap(); };
  document.getElementById('btn-home-leaderboard').onclick = () => { soundEngine.unlock(); handlers.onOpenLeaderboard(); };
  document.getElementById('btn-home-badges').onclick = () => { soundEngine.unlock(); handlers.onOpenBadges(); };
  document.getElementById('btn-home-settings').onclick = () => { soundEngine.unlock(); handlers.onOpenSettings(); };
  document.getElementById('btn-home-credits').onclick = () => { soundEngine.unlock(); handlers.onOpenCredits(); };
}

export function renderIntroScreen(container, handlers) {
  soundEngine.playTheme('title');
  container.innerHTML = `
    <section class="screen screen-intro">
      <div class="home-backdrop" style="background-image:url('assets/worlds/title_backdrop.jpg')"></div>
      <div class="intro-overlay"></div>
      <div class="intro-card">
        <div class="intro-clock-orb">🕰️</div>
        <h2>L’éveil du Royaume du Temps</h2>
        <div class="intro-story">
          <p class="intro-line d1">Le passé est en danger.</p>
          <p class="intro-line d2">Les souvenirs s’effacent, les époques se mélangent et la Grande Horloge du Temps s’est mystérieusement arrêtée.</p>
          <p class="intro-line d3">Trois héros se dressent face à cette menace : <strong style="color:#5CB8B2">Camille</strong>, l’exploratrice du temps, <strong style="color:#F4B233">Carl</strong>, l’architecte du passé, et <strong style="color:#F05662">Quitterie</strong>, la gardienne des souvenirs.</p>
          <p class="intro-line d4">Trois héros. Cinq mondes. Une seule mission : restaurer le cours du temps grâce aux pouvoirs de l’imparfait.</p>
          <p class="intro-line d5"><strong>Qui incarneras-tu pour cette grande aventure ?</strong></p>
        </div>
        <div class="intro-actions">
          <button type="button" id="btn-intro-next" class="btn-hero-cta">Choisir mon héros →</button>
          <button type="button" id="btn-intro-skip" class="btn-ghost">Passer l’introduction</button>
        </div>
      </div>
    </section>
  `;

  document.getElementById('btn-intro-next').onclick = () => { soundEngine.playPortal(); handlers.onContinue(); };
  document.getElementById('btn-intro-skip').onclick = () => { soundEngine.playCollect(); handlers.onContinue(); };
}

export function renderHeroSelectScreen(container, selectedId, handlers) {
  soundEngine.playTheme('title');
  let current = selectedId || 'camille';

  function render() {
    const hero = CHARACTERS[current];
    container.innerHTML = `
      <section class="screen screen-hero-select">
        <div class="subscreen-header">
          <button type="button" class="btn-back" id="hs-back">← Accueil</button>
          <div>
            <h2>Choisis ton Maître du Temps</h2>
            <p class="small-muted">Les trois héros possèdent exactement les mêmes capacités de jeu.</p>
          </div>
          ${renderSchoolLogoHtml('transparent', 'compact')}
        </div>

        <div class="hero-cards-stage">
          ${CHARACTER_LIST.map((c) => {
            const isSel = c.id === current;
            // Respect strict des proportions : Camille plus petite (88%), Carl & Quitterie exactement de la même taille (100%)
            const figScale = c.id === 'camille' ? 'scale(0.88)' : 'scale(1)';
            return `
              <button type="button" class="hero-select-card ${isSel ? 'selected' : ''}" data-hero="${c.id}" style="--hero-color:${c.color}">
                <div class="hero-portrait-stage">
                  <img src="${c.portraitPath}" alt="${c.name}" class="hero-portrait-img" style="transform:${figScale}" />
                </div>
                <div class="hero-card-info">
                  <span class="hero-color-dot" style="background:${c.color}"></span>
                  <h3>${c.name}</h3>
                  <p class="hero-role">${c.title}</p>
                  <div class="hero-object-pill" style="border-color:${c.color}">
                    ✨ ${c.magicObject.name}
                  </div>
                  <p class="hero-quote">« ${c.quote} »</p>
                </div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="hero-confirm-bar" style="border-color:${hero.color}">
          <div class="hero-preview-mini">
            <canvas id="hero-anim-preview" width="110" height="105"></canvas>
            <div>
              <strong style="color:${hero.color}; font-size:1.2rem">${hero.name} — ${hero.title}</strong>
              <p>${hero.magicObject.description}</p>
            </div>
          </div>
          <button type="button" id="hs-confirm" class="btn-hero-cta" style="background:${hero.color}; color:#121B33">
            Incarner ${hero.name} →
          </button>
        </div>
      </section>
    `;

    document.getElementById('hs-back').onclick = () => handlers.onBack();
    document.getElementById('hs-confirm').onclick = () => {
      soundEngine.playPowerUnlock();
      handlers.onConfirm(current);
    };

    container.querySelectorAll('.hero-select-card').forEach((card) => {
      card.onclick = () => {
        current = card.dataset.hero;
        soundEngine.playCollect();
        render();
      };
    });

    // Petite animation temps réel du personnage sélectionné
    const previewCanvas = document.getElementById('hero-anim-preview');
    if (previewCanvas) {
      const pCtx = previewCanvas.getContext('2d');
      let t = 0;
      let animId = null;
      const tick = () => {
        if (!document.body.contains(previewCanvas)) return;
        t += 0.03;
        pCtx.clearRect(0, 0, 110, 105);
        drawHeroCharacter(pCtx, {
          characterId: current,
          x: 55,
          y: 96,
          facing: 1,
          state: 'useObject',
          time: t,
        });
        animId = requestAnimationFrame(tick);
      };
      animId = requestAnimationFrame(tick);
    }
  }

  render();
}

export function renderWorldMapScreen(container, gameState, handlers) {
  soundEngine.playTheme('title');
  const hero = CHARACTERS[gameState.characterId];
  const worlds = [1, 2, 3, 4, 5];

  // Coordonnées exactes (%) sur l'illustration de l'Île du Royaume du Temps
  const mapCoords = {
    tutorial: { x: 26, y: 84, short: 'Jardin d’Éveil', labelPos: 'right' },
    1: { x: 22, y: 56, short: '1. Forêt des terminaisons', labelPos: 'bottom' },
    2: { x: 55, y: 74, short: '2. Grotte des radicaux', labelPos: 'bottom' },
    3: { x: 80, y: 42, short: '3. Château des pièges', labelPos: 'bottom' },
    4: { x: 31, y: 27, short: '4. Cité des souvenirs', labelPos: 'bottom' },
    5: { x: 56, y: 20, short: '5. Grande Horloge', labelPos: 'right' },
  };

  let focusedWorld = gameState.highestUnlockedWorld <= 5 ? gameState.highestUnlockedWorld : 1;

  function render() {
    const fMeta = WORLD_METADATA[focusedWorld];
    const fUnlocked = focusedWorld === 'tutorial' || focusedWorld <= gameState.highestUnlockedWorld;
    const fCompleted = focusedWorld === 'tutorial' ? gameState.tutorialCompleted : gameState.completedWorlds.has(focusedWorld);
    const fSolved = gameState.worldProgress[focusedWorld].solvedNodes.size;
    const fTotal = focusedWorld === 'tutorial' ? 3 : 9;

    const seg = (fromId, toId) => {
      const a = mapCoords[fromId];
      const b = mapCoords[toId];
      const active = toId === 1 || (typeof toId === 'number' && toId <= gameState.highestUnlockedWorld);
      return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="island-route ${active ? 'active' : 'locked'}" />`;
    };

    container.innerHTML = `
      <section class="screen screen-map-island">
        <div class="subscreen-header">
          <button type="button" class="btn-back" id="map-back">← Accueil</button>
          <div>
            <h2>Carte du Royaume du Temps</h2>
            <p class="small-muted">Héros : <strong style="color:${hero.color}">${hero.name}</strong> · Cristaux : ${gameState.crystals.size} / 5 · Score : ${gameState.score} pts</p>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn-secondary" id="map-change-hero">🦸 Changer de héros</button>
            <button type="button" class="btn-secondary" id="map-grimoire">📖 Grimoire</button>
          </div>
        </div>

        <div class="island-stage-wrap">
          <div class="island-map-frame">
            <img src="assets/worlds/world_map_island.jpg" alt="Île du Royaume du Temps" class="island-map-img" />

            <svg class="island-routes-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              ${seg('tutorial', 1)}
              ${seg(1, 2)}
              ${seg(2, 3)}
              ${seg(3, 4)}
              ${seg(4, 5)}
            </svg>

            <!-- Pin Tutoriel sur le ponton -->
            <button type="button"
              class="island-pin island-pin-tut ${focusedWorld === 'tutorial' ? 'focused' : ''} ${gameState.tutorialCompleted ? 'completed' : 'unlocked'}"
              data-world="tutorial"
              style="left:${mapCoords.tutorial.x}%; top:${mapCoords.tutorial.y}%; --w-color:#93C90E">
              <span class="pin-orb">${gameState.tutorialCompleted ? '✓' : '🌱'}</span>
              <span class="pin-label">${mapCoords.tutorial.short}</span>
            </button>

            <!-- Pins des 5 mondes sur l'île -->
            ${worlds
              .map((wId) => {
                const meta = WORLD_METADATA[wId];
                const c = mapCoords[wId];
                const unlocked = wId <= gameState.highestUnlockedWorld;
                const completed = gameState.completedWorlds.has(wId);
                const isFocused = focusedWorld === wId;
                return `
                  <button type="button"
                    class="island-pin ${unlocked ? 'unlocked' : 'locked'} ${completed ? 'completed' : ''} ${isFocused ? 'focused' : ''}"
                    data-world="${wId}"
                    style="left:${c.x}%; top:${c.y}%; --w-color:${meta.color}">
                    <span class="pin-fog"></span>
                    <span class="pin-orb" style="background-image:url('${meta.backdropPath}')">
                      <span class="pin-badge">${completed ? '💎' : unlocked ? wId : '🔒'}</span>
                    </span>
                    <span class="pin-label pos-${c.labelPos}">
                      ${unlocked ? '' : '🔒 '}${c.short}
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>

          <!-- Bandeau d'information du territoire sélectionné -->
          <div class="island-info-dock" style="--w-color:${fMeta.color}">
            <div class="island-dock-left">
              <span class="island-dock-pill">${fMeta.subtitle} · ${fCompleted ? '💎 Restauré' : fUnlocked ? '🔓 Ouvert' : '🔒 Verrouillé'}</span>
              <h3>${fMeta.name}</h3>
              <p>${fMeta.objective}</p>
            </div>
            <div class="island-dock-right">
              <span class="island-dock-progress">Défis : <strong>${fSolved} / ${fTotal}</strong> · ${fMeta.crystalName}</span>
              <button type="button" id="dock-enter-btn" class="btn-world-enter" ${fUnlocked ? '' : 'disabled'}>
                ${fUnlocked ? (fCompleted ? 'Rejouer ce monde →' : 'Explorer ce monde →') : '🔒 Termine le monde précédent'}
              </button>
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById('map-back').onclick = () => handlers.onBack();
    document.getElementById('map-change-hero').onclick = () => handlers.onChangeHero();
    document.getElementById('map-grimoire').onclick = () => handlers.onOpenGrimoire();

    container.querySelectorAll('.island-pin').forEach((pin) => {
      pin.onclick = () => {
        const raw = pin.dataset.world;
        const wId = raw === 'tutorial' ? 'tutorial' : Number(raw);
        if (focusedWorld === wId && (wId === 'tutorial' || wId <= gameState.highestUnlockedWorld)) {
          soundEngine.playPortal();
          handlers.onEnterWorld(wId);
        } else {
          focusedWorld = wId;
          soundEngine.playCollect();
          render();
        }
      };
    });

    document.getElementById('dock-enter-btn').onclick = () => {
      if (!fUnlocked) return;
      soundEngine.playPortal();
      handlers.onEnterWorld(focusedWorld);
    };
  }

  render();
}

export function renderVictoryScreen(container, gameState, handlers) {
  soundEngine.playTheme('victory');
  soundEngine.playVictory();
  const hero = CHARACTERS[gameState.characterId];
  const accuracy = gameState.getFirstTryPercent();
  const elapsed = gameState.getElapsedSeconds();
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const unlockedList = BADGES.filter((b) => gameState.unlockedBadges.has(b.id));
  const unlockedPowers = Object.values(POWERS).filter((p) => gameState.powerExplained.has(p.id) || gameState.powerCharges[p.id] > 0);
  const officialMode = isOfficialServerConfigured();

  container.innerHTML = `
    <section class="screen screen-victory">
      <div class="home-backdrop" style="background-image:url('assets/worlds/world5_clock.jpg'); opacity:0.35"></div>
      <div class="victory-container">
        <div class="victory-top">
          ${renderSchoolLogoHtml('red')}
          <div class="victory-hero-badge">
            <img src="${hero.portraitPath}" alt="${hero.name}" class="victory-portrait" style="border-color:${hero.color}" />
          </div>
          <h1>La Grande Horloge du Temps tourne à nouveau !</h1>
          <p class="victory-sub">Félicitations ! Avec <strong style="color:${hero.color}">${hero.name}</strong>, tu as restauré les cinq mondes et sauvé les souvenirs du royaume.</p>
        </div>

        <div class="victory-stats-grid">
          <div class="v-stat"><span>Score total</span><strong>${gameState.score} pts</strong></div>
          <div class="v-stat"><span>Réussite 1er essai</span><strong>${accuracy} %</strong></div>
          <div class="v-stat"><span>Mondes terminés</span><strong>${gameState.completedWorlds.size} / 5</strong></div>
          <div class="v-stat"><span>Cristaux récupérés</span><strong>${gameState.crystals.size} / 5</strong></div>
          <div class="v-stat"><span>Meilleure série</span><strong>${gameState.bestStreak}</strong></div>
          <div class="v-stat"><span>Durée de l’aventure</span><strong>${mins} min ${secs} s</strong></div>
        </div>

        <div class="victory-rewards-row">
          <div class="v-box">
            <h3>🏅 Badges obtenus (${unlockedList.length})</h3>
            <p>${unlockedList.length ? unlockedList.map((b) => `<span class="pill" style="background:${b.color};color:#121B33">${b.name}</span>`).join(' ') : 'Rejoue pour décrocher des badges supplémentaires !'}</p>
          </div>
          <div class="v-box">
            <h3>⚡ Pouvoirs débloqués (${unlockedPowers.length})</h3>
            <p>${unlockedPowers.map((p) => `<span class="pill" style="background:${p.color};color:#121B33">${p.name}</span>`).join(' ')}</p>
          </div>
          <div class="v-box">
            <h3>📚 Bilan des compétences</h3>
            <p>Terminaisons de l’imparfait · Formation du radical · 2e groupe (-iss-) · 3e groupe & auxiliaires · Orthographe (-ger, -cer, -ier, -yer) · Les 3 valeurs de l’imparfait.</p>
          </div>
        </div>

        <div class="victory-submit-box">
          <p class="submit-prompt"><strong>Bravo, tu as terminé ton aventure ! Saisis ton prénom pour rejoindre le classement des maîtres du temps.</strong></p>
          <div class="submit-form-row">
            <input type="text" id="vic-name-input" maxlength="24" placeholder="${LEADERBOARD_CONFIG.PSEUDONYM_ONLY_MODE ? 'Ton pseudonyme (facultatif)' : 'Ton prénom ou pseudonyme (facultatif)'}" ${gameState.scoreSubmitted ? 'disabled' : ''} />
            <button type="button" id="vic-submit-btn" class="btn-primary" ${gameState.scoreSubmitted || !LEADERBOARD_CONFIG.LEADERBOARD_ENABLED ? 'disabled' : ''}>
              ${gameState.scoreSubmitted ? '✓ Score enregistré' : 'Enregistrer mon score'}
            </button>
          </div>
          <p class="submit-privacy">Indique uniquement ton prénom, sans ton nom de famille. Tu peux aussi choisir un pseudonyme si tu le souhaites.</p>
          ${!officialMode ? '<p class="demo-warning-inline">Mode démonstration local : ce score sera enregistré uniquement sur cet appareil tant que le classement Google Sheets n’est pas connecté.</p>' : ''}
          <div id="vic-submit-status" class="submit-status"></div>
        </div>

        <div class="victory-actions">
          <button type="button" id="vic-leaderboard" class="btn-secondary">🏆 Découvrir mon classement</button>
          <button type="button" id="vic-replay" class="btn-primary">🔄 Rejouer</button>
          <button type="button" id="vic-home" class="btn-ghost">🏠 Retourner à l’accueil</button>
        </div>
      </div>
    </section>
  `;

  let lastHighlightId = gameState.scoreSubmitted ? gameState.sessionId : null;
  document.getElementById('vic-submit-btn').onclick = async () => {
    const nameVal = document.getElementById('vic-name-input').value;
    const statusEl = document.getElementById('vic-submit-status');
    const btn = document.getElementById('vic-submit-btn');
    btn.disabled = true;
    statusEl.textContent = 'Enregistrement en cours...';

    const payload = gameState.buildSubmissionPayload(nameVal);
    const res = await submitScore(payload);
    if (res.ok) {
      gameState.scoreSubmitted = true;
      lastHighlightId = gameState.sessionId;
      btn.textContent = '✓ Score enregistré';
      statusEl.innerHTML = `<span class="ok-msg">Bravo ! Tu es actuellement classé(e) <strong>#${res.rank}</strong>${res.mode === 'demo' ? ' (classement de démonstration local)' : ''}.</span>`;
    } else {
      btn.disabled = false;
      statusEl.innerHTML = `<span class="err-msg">${res.error}</span>`;
    }
  };

  document.getElementById('vic-leaderboard').onclick = () => handlers.onOpenLeaderboard(lastHighlightId);
  document.getElementById('vic-replay').onclick = () => handlers.onReplay();
  document.getElementById('vic-home').onclick = () => handlers.onHome();
}

export async function renderLeaderboardScreen(container, highlightSessionId, handlers) {
  soundEngine.playTheme('title');
  let period = 'all';
  let page = 0;
  const pageSize = 20;

  async function loadAndRender() {
    container.innerHTML = `
      <section class="screen screen-leaderboard">
        <div class="subscreen-header">
          <button type="button" class="btn-back" id="lb-back">← Retour</button>
          <div>
            <h2>Classement des Maîtres du Temps</h2>
            <p class="small-muted">Fuseau horaire : New York (America/New_York) · Top 100</p>
          </div>
          ${renderSchoolLogoHtml('transparent', 'compact')}
        </div>

        <div class="lb-tabs">
          <button type="button" class="lb-tab ${period === 'day' ? 'active' : ''}" data-period="day">Records du jour</button>
          <button type="button" class="lb-tab ${period === 'week' ? 'active' : ''}" data-period="week">Records de la semaine</button>
          <button type="button" class="lb-tab ${period === 'all' ? 'active' : ''}" data-period="all">Records de tous les temps</button>
        </div>

        <div id="lb-content" class="lb-content">Chargement du classement...</div>
      </section>
    `;

    document.getElementById('lb-back').onclick = () => handlers.onBack();
    container.querySelectorAll('.lb-tab').forEach((btn) => {
      btn.onclick = () => {
        period = btn.dataset.period;
        page = 0;
        loadAndRender();
      };
    });

    const result = await fetchLeaderboard(period);
    const content = document.getElementById('lb-content');
    if (!content) return;

    if (result.mode === 'disabled') {
      content.innerHTML = `<div class="lb-banner">Le classement est temporairement mis en pause par l’enseignante. Tu peux toujours jouer librement !</div>`;
      return;
    }
    if (result.mode === 'error') {
      content.innerHTML = `<div class="lb-banner lb-warn">Impossible de joindre le classement partagé pour l’instant (${result.error}). Réessaie dans un moment.</div>`;
      return;
    }

    const banner =
      result.mode === 'demo'
        ? `<div class="lb-banner lb-demo">⚠️ <strong>Mode démonstration local :</strong> ce classement affiche uniquement les parties terminées sur cet appareil. Connecte Google Sheets dans <code>src/config/apiConfig.js</code> pour activer le classement partagé entre tous les appareils. <button type="button" id="lb-clear-demo" class="btn-mini">Effacer démo</button></div>`
        : `<div class="lb-banner lb-official">🌐 Classement partagé en direct</div>`;

    const entries = result.entries || [];
    if (entries.length === 0) {
      content.innerHTML = `${banner}<div class="lb-empty">Aucun score enregistré pour cette période pour le moment. Termine les 5 mondes pour inaugurer le podium !</div>`;
      document.getElementById('lb-clear-demo')?.addEventListener('click', () => { clearDemoLeaderboard(); loadAndRender(); });
      return;
    }

    const top3 = entries.slice(0, 3);
    const top100 = entries.slice(0, 100);
    const start = page * pageSize;
    const pageRows = top100.slice(start, start + pageSize);
    const totalPages = Math.ceil(top100.length / pageSize);

    const playerRankIdx = highlightSessionId ? entries.findIndex((e) => e.sessionId === highlightSessionId) : -1;

    content.innerHTML = `
      ${banner}
      <div class="lb-podium">
        ${[1, 0, 2]
          .map((idx) => {
            const e = top3[idx];
            if (!e) return '<div class="podium-slot empty"></div>';
            const hero = CHARACTERS[e.characterId] || CHARACTERS.camille;
            const medals = ['🥇 Or', '🥈 Argent', '🥉 Bronze'];
            const cls = idx === 0 ? 'podium-first' : idx === 1 ? 'podium-second' : 'podium-third';
            return `
              <div class="podium-slot ${cls}" style="--hero-color:${hero.color}">
                <div class="podium-medal">${medals[idx]}</div>
                <img src="${hero.portraitPath}" alt="${hero.name}" class="podium-avatar" />
                <strong>${e.playerName}</strong>
                <span class="podium-score">${e.score} pts</span>
                <small>${hero.name} · ${e.accuracy || 0}% 1er essai</small>
              </div>
            `;
          })
          .join('')}
      </div>

      ${playerRankIdx >= 0 ? `<div class="lb-player-highlight">🌟 Ta position : <strong>#${playerRankIdx + 1}</strong> sur ${entries.length} (${entries[playerRankIdx].score} pts)</div>` : ''}

      <table class="lb-table">
        <thead><tr><th>Rang</th><th>Prénom / Pseudo</th><th>Héros</th><th>Score</th><th>1er essai</th></tr></thead>
        <tbody>
          ${pageRows
            .map((e, i) => {
              const rank = start + i + 1;
              const hero = CHARACTERS[e.characterId] || CHARACTERS.camille;
              const isMe = highlightSessionId && e.sessionId === highlightSessionId;
              return `
                <tr class="${isMe ? 'is-me' : ''}">
                  <td><strong>#${rank}</strong></td>
                  <td>${e.playerName}</td>
                  <td><span class="lb-hero-chip" style="border-color:${hero.color}; color:${hero.color}"><img src="${hero.portraitPath}" alt="" />${hero.name}</span></td>
                  <td><strong>${e.score} pts</strong></td>
                  <td>${e.accuracy ?? '-'} %</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>

      ${totalPages > 1 ? `
        <div class="lb-pagination">
          <button type="button" id="lb-prev" ${page === 0 ? 'disabled' : ''}>← Précédent</button>
          <span>Page ${page + 1} / ${totalPages}</span>
          <button type="button" id="lb-next" ${page >= totalPages - 1 ? 'disabled' : ''}>Suivant →</button>
        </div>
      ` : ''}
    `;

    document.getElementById('lb-clear-demo')?.addEventListener('click', () => { clearDemoLeaderboard(); loadAndRender(); });
    document.getElementById('lb-prev')?.addEventListener('click', () => { page--; loadAndRender(); });
    document.getElementById('lb-next')?.addEventListener('click', () => { page++; loadAndRender(); });
  }

  loadAndRender();
}

export function renderBadgesScreen(container, gameState, handlers) {
  const localUnlocked = new Set(loadLocalBadges());
  container.innerHTML = `
    <section class="screen screen-sub">
      <div class="subscreen-header">
        <button type="button" class="btn-back" id="bd-back">← Accueil</button>
        <div>
          <h2>Collection de Badges</h2>
          <p class="small-muted">Ta collection personnelle est sauvegardée localement sur cet appareil (sans compte utilisateur).</p>
        </div>
        ${renderSchoolLogoHtml('transparent', 'compact')}
      </div>
      <div class="badges-grid">
        ${BADGES.map((b) => {
          const unlocked = localUnlocked.has(b.id) || gameState.unlockedBadges.has(b.id);
          const prog = gameState.getBadgeProgress(b);
          const pct = unlocked ? 100 : Math.min(100, Math.round((prog / b.target) * 100));
          return `
            <div class="badge-card ${unlocked ? 'unlocked' : ''}" style="--b-color:${b.color}">
              <div class="badge-medallion" style="background:${unlocked ? b.color : '#223052'}">${unlocked ? '🏅' : '🔒'}</div>
              <h3>${b.name}</h3>
              <p>${b.description}</p>
              <p class="small-muted"><strong>Condition :</strong> ${b.conditionText}</p>
              <div class="progress-mini"><div class="progress-mini-fill" style="width:${pct}%;background:${b.color}"></div></div>
              <small>${unlocked ? 'Badge débloqué !' : `Progression : ${prog} / ${b.target}`}</small>
            </div>
          `;
        }).join('')}
      </div>
    </section>
  `;
  document.getElementById('bd-back').onclick = () => handlers.onBack();
}

export function renderSettingsScreen(container, settings, handlers) {
  container.innerHTML = `
    <section class="screen screen-sub">
      <div class="subscreen-header">
        <button type="button" class="btn-back" id="st-back">← Retour</button>
        <div><h2>Paramètres et Accessibilité</h2></div>
        ${renderSchoolLogoHtml('transparent', 'compact')}
      </div>
      <div class="settings-panel">
        <label class="setting-row">
          <span>🎵 Musique d’ambiance</span>
          <input type="checkbox" id="st-music-on" ${settings.musicEnabled ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>Volume de la musique</span>
          <input type="range" id="st-music-vol" min="0" max="1" step="0.05" value="${settings.musicVolume}" />
        </label>
        <label class="setting-row">
          <span>🔔 Effets sonores</span>
          <input type="checkbox" id="st-sfx-on" ${settings.sfxEnabled ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>Volume des effets sonores</span>
          <input type="range" id="st-sfx-vol" min="0" max="1" step="0.05" value="${settings.sfxVolume}" />
        </label>
        <label class="setting-row">
          <span>✨ Réduire les animations (accessibilité)</span>
          <input type="checkbox" id="st-reduced" ${settings.reducedMotion ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>🛡️ Aide aux déplacements (plateformes d’aide & vitesse douce)</span>
          <input type="checkbox" id="st-easy-plat" ${settings.easyPlatforming ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>📱 Toujours afficher les commandes tactiles à l’écran</span>
          <input type="checkbox" id="st-touch" ${settings.showTouchControls ? 'checked' : ''} />
        </label>
        <label class="setting-row">
          <span>🎨 Qualité graphique (Chromebooks / tablettes)</span>
          <select id="st-quality">
            <option value="high" ${settings.quality === 'high' ? 'selected' : ''}>Élevée (par défaut)</option>
            <option value="medium" ${settings.quality === 'medium' ? 'selected' : ''}>Moyenne</option>
            <option value="low" ${settings.quality === 'low' ? 'selected' : ''}>Économie d’énergie</option>
          </select>
        </label>
      </div>
    </section>
  `;

  const sync = () => {
    handlers.onUpdate({
      musicEnabled: document.getElementById('st-music-on').checked,
      musicVolume: Number(document.getElementById('st-music-vol').value),
      sfxEnabled: document.getElementById('st-sfx-on').checked,
      sfxVolume: Number(document.getElementById('st-sfx-vol').value),
      reducedMotion: document.getElementById('st-reduced').checked,
      easyPlatforming: document.getElementById('st-easy-plat').checked,
      showTouchControls: document.getElementById('st-touch').checked,
      quality: document.getElementById('st-quality').value,
    });
  };
  container.querySelectorAll('input, select').forEach((el) => el.addEventListener('change', sync));
  document.getElementById('st-back').onclick = () => handlers.onBack();
}

export function renderCreditsScreen(container, handlers) {
  container.innerHTML = `
    <section class="screen screen-sub">
      <div class="subscreen-header">
        <button type="button" class="btn-back" id="cr-back">← Accueil</button>
        <div><h2>Crédits et À propos</h2></div>
        ${renderSchoolLogoHtml('red', 'compact')}
      </div>
      <div class="credits-card">
        <h3>IMPARFAIT QUEST — Les maîtres du temps</h3>
        <p>Conception et ingénierie pédagogique : <strong>Camille N Martin</strong></p>
        <p>Jeu vidéo pédagogique conçu pour les élèves de <strong>CM2 de The École (New York)</strong>, d’après la fiche-outil V4 « Conjuguer à l’imparfait de l’indicatif ».</p>
        <ul>
          <li><strong>Héros inspirés de l’équipe enseignante :</strong> Camille, Carl et Quitterie.</li>
          <li><strong>Charte chromatique officielle :</strong> The École Red (#F05662), Orange (#FF7F41), Yellow (#F4B233), Green (#93C90E), Teal (#5CB8B2), Blue (#68A2B8).</li>
          <li><strong>Respect de la vie privée :</strong> aucune publicité, aucun traqueur, aucun compte utilisateur, aucune donnée personnelle obligatoire.</li>
          <li><strong>Ressources :</strong> illustrations originales générées pour le projet et moteur audio/graphique Web 100 % autonome (licence libre d’utilisation scolaire).</li>
          ${AUDIO_TRACKS.CREDITS_ATTRIBUTION ? `<li><strong>Musique :</strong> ${AUDIO_TRACKS.CREDITS_ATTRIBUTION}</li>` : ''}
        </ul>
      </div>
    </section>
  `;
  document.getElementById('cr-back').onclick = () => handlers.onBack();
}
