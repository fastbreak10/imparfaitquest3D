/**
 * Moteur 2.5D HD d'aventure et de plateformes pour IMPARFAIT QUEST.
 * - Physique exacte calibrée CM2 (hitbox identique, coyote time, jump buffering, mode plateformes faciles)
 * - Rendu WebGL Three.js 2.5D HD via Renderer25D (héros HD-2D illustrés, plateformes sculptées à l'échelle exacte,
 *   lumières, Bloom et décors panoramiques pour le Jardin d'Éveil et les 5 Mondes).
 */

import { PHYSICS } from '../config/gameConfig.js';
import { soundEngine } from './audio.js';
import { Renderer25D } from './renderer25d.js';

export class PlatformerEngine {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks; // { onInteractNode, onInteractNPC, onCollectShard, onCollectCrystal, onOpenSecretDoor, onHazardHit, onToast, onPowerTick }

    this.renderer25d = new Renderer25D(canvas);
    this.world = null;
    this.characterId = 'camille';
    this.paused = false;
    this.running = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;

    // Paramètres d'accessibilité & qualité
    this.settings = {
      quality: 'high',
      reducedMotion: false,
      easyPlatforming: false,
    };

    // État du joueur (coordonnées physiques 2D exactes en pixels -> mappées 44 px = 1 unité 3D)
    this.player = {
      x: 100,
      y: 500,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      canDoubleJump: false,
      doubleJumpUsed: false,
      state: 'idle',
      animTimer: 0,
      invulnTimer: 0,
      checkpoint: { x: 100, y: 500 },
    };

    // État des pouvoirs temporaires
    this.activePowers = {
      shieldTimer: 0,
      wingsTimer: 0,
      hourglassTimer: 0,
    };

    // État du niveau
    this.solvedNodes = new Set();
    this.collectedIds = new Set();
    this.crystalCollected = false;
    this.secretOpened = false;
    this.activatedCheckpoints = new Set();

    // Caméra logique
    this.camX = 0;
    this.camY = 0;
    this.viewW = 1100;
    this.viewH = 640;

    // Entrées
    this.keys = new Set();
    this.virtual = { left: false, right: false, jump: false, run: false };
    this.nearbyTarget = null;

    this.bindEvents();
  }

  bindEvents() {
    this._onKeyDown = (e) => {
      soundEngine.unlock();
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        if (!this.paused) e.preventDefault();
      }
      if (this.paused) return;

      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'KeyZ') {
        if (!this.keys.has(code)) {
          this.player.jumpBufferTimer = PHYSICS.jumpBufferMs / 1000;
        }
      }
      if (code === 'KeyF' || code === 'Enter' || code === 'NumpadEnter') {
        e.preventDefault();
        this.triggerInteract();
      }
      if (code === 'KeyE' || code === 'Digit1') {
        this.cb.onRequestPower?.('shield');
      }
      if (code === 'KeyR' || code === 'Digit2') {
        this.cb.onRequestPower?.('wings');
      }
      if (code === 'KeyT' || code === 'Digit3') {
        this.cb.onRequestPower?.('hourglass');
      }
      this.keys.add(code);
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  destroy() {
    this.stop();
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.renderer25d?.destroy();
  }

  setVirtualInput(action, pressed) {
    soundEngine.unlock();
    if (action === 'jump' && pressed && !this.virtual.jump) {
      this.player.jumpBufferTimer = PHYSICS.jumpBufferMs / 1000;
    }
    this.virtual[action] = pressed;
  }

  configureSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    this.renderer25d?.configureSettings(this.settings);
  }

  loadWorld(worldData, characterId, initialState = {}) {
    this.world = structuredClone(worldData);
    this.characterId = characterId;
    this.solvedNodes = new Set(initialState.solvedNodes || []);
    this.collectedIds = new Set(initialState.collectedIds || []);
    this.crystalCollected = !!initialState.crystalCollected;
    this.secretOpened = !!initialState.secretOpened;
    this.activatedCheckpoints = new Set();

    this.player.x = this.world.spawn.x;
    this.player.y = this.world.spawn.y;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.facing = 1;
    this.player.grounded = false;
    this.player.state = 'idle';
    this.player.checkpoint = { ...this.world.spawn };

    this.activePowers = { shieldTimer: 0, wingsTimer: 0, hourglassTimer: 0 };

    for (const plat of this.world.platforms) {
      plat._origX = plat.x;
      plat._origY = plat.y;
      plat._dx = 0;
      plat._dy = 0;
      plat._dir = 1;
    }
    for (const h of this.world.hazards || []) {
      h._dir = 1;
    }

    this.renderer25d.loadWorld(
      this.world,
      this.characterId,
      this.solvedNodes,
      this.collectedIds,
      this.crystalCollected,
      this.secretOpened
    );

    this.resize();
    this.updateCamera(1);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(640, Math.floor(rect.width));
    const h = Math.max(400, Math.floor(rect.height));
    this.viewW = w;
    this.viewH = h;
    this.renderer25d.resize(w, h);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min(0.035, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused && this.world) {
        this.update(dt);
      }
      if (this.world) {
        this.render();
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setPaused(paused) {
    this.paused = paused;
    if (paused) this.keys.clear();
  }

  activatePowerEffect(powerId, durationSec) {
    if (powerId === 'shield') {
      this.activePowers.shieldTimer = durationSec;
    } else if (powerId === 'wings') {
      this.activePowers.wingsTimer = durationSec;
    } else if (powerId === 'hourglass') {
      this.activePowers.hourglassTimer = durationSec;
    }
    this.player.state = 'castPower';
    this.player.animTimer = 0.65;
    this.renderer25d.spawnBurst(this.player.x, this.player.y - 40, '#F4B233', 20);
  }

  markNodeSolved(nodeId) {
    this.solvedNodes.add(nodeId);
    const node = this.world?.challengeNodes.find((n) => n.id === nodeId);
    if (node) {
      this.renderer25d.spawnBurst(node.x, node.y - 30, '#93C90E', 28);
    }
    this.player.state = 'celebrate';
    this.player.animTimer = 1.0;
  }

  triggerErrorAnim() {
    this.player.state = 'error';
    this.player.animTimer = 0.55;
  }

  triggerInteract() {
    if (this.paused || !this.world || !this.nearbyTarget) return;
    const t = this.nearbyTarget;
    if (t.kind === 'node') {
      this.player.state = t.data.type === 'chest' ? 'openChest' : 'interact';
      this.player.animTimer = 0.5;
      this.cb.onInteractNode?.(t.data);
    } else if (t.kind === 'npc') {
      this.player.state = 'interact';
      this.player.animTimer = 0.4;
      this.cb.onInteractNPC?.(t.data);
    } else if (t.kind === 'secretDoor') {
      this.player.state = 'useObject';
      this.player.animTimer = 0.5;
      this.cb.onOpenSecretDoor?.(t.data);
    }
  }

  update(dt) {
    this.time += dt;

    // Décompte des pouvoirs
    if (this.activePowers.shieldTimer > 0) this.activePowers.shieldTimer = Math.max(0, this.activePowers.shieldTimer - dt);
    if (this.activePowers.wingsTimer > 0) this.activePowers.wingsTimer = Math.max(0, this.activePowers.wingsTimer - dt);
    if (this.activePowers.hourglassTimer > 0) this.activePowers.hourglassTimer = Math.max(0, this.activePowers.hourglassTimer - dt);
    this.cb.onPowerTick?.(this.activePowers);

    const timeFrozen = this.activePowers.hourglassTimer > 0;
    const speedFactor = this.settings.easyPlatforming ? 0.65 : 1.0;

    // Plateformes mobiles
    for (const plat of this.world.platforms) {
      if (plat.kind !== 'moving') continue;
      plat._dx = 0;
      plat._dy = 0;
      if (timeFrozen) continue;

      if (plat.axis === 'x') {
        const nextX = plat.x + plat._dir * plat.speed * speedFactor * dt;
        if (nextX >= plat.max) plat._dir = -1;
        else if (nextX <= plat.min) plat._dir = 1;
        plat._dx = nextX - plat.x;
        plat.x = nextX;
      } else if (plat.axis === 'y') {
        const nextY = plat.y + plat._dir * plat.speed * speedFactor * dt;
        if (nextY >= plat.max) plat._dir = -1;
        else if (nextY <= plat.min) plat._dir = 1;
        plat._dy = nextY - plat.y;
        plat.y = nextY;
      }
    }

    // Créatures mobiles non violentes
    if (!timeFrozen) {
      for (const h of this.world.hazards || []) {
        h.x += h._dir * h.speed * speedFactor * dt;
        if (h.x >= h.maxX) h._dir = -1;
        if (h.x <= h.minX) h._dir = 1;
      }
    }

    // Mouvement horizontal du joueur (Flèches + AZERTY Q/D + QWERTY A/D)
    const left = this.keys.has('ArrowLeft') || this.keys.has('KeyA') || this.keys.has('KeyQ') || this.virtual.left;
    const right = this.keys.has('ArrowRight') || this.keys.has('KeyD') || this.virtual.right;
    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtual.run;
    const targetSpeed = PHYSICS.moveSpeed * (running ? PHYSICS.runMultiplier : 1);

    if (left && !right) {
      this.player.vx = -targetSpeed;
      this.player.facing = -1;
    } else if (right && !left) {
      this.player.vx = targetSpeed;
      this.player.facing = 1;
    } else {
      this.player.vx *= Math.pow(0.001, dt);
      if (Math.abs(this.player.vx) < 8) this.player.vx = 0;
    }

    // Coyote time & Jump buffer
    if (this.player.grounded) {
      this.player.coyoteTimer = PHYSICS.coyoteTimeMs / 1000;
      this.player.doubleJumpUsed = false;
    } else {
      this.player.coyoteTimer = Math.max(0, this.player.coyoteTimer - dt);
    }
    this.player.jumpBufferTimer = Math.max(0, this.player.jumpBufferTimer - dt);

    if (this.player.jumpBufferTimer > 0) {
      if (this.player.coyoteTimer > 0) {
        this.player.vy = PHYSICS.jumpVelocity;
        this.player.grounded = false;
        this.player.coyoteTimer = 0;
        this.player.jumpBufferTimer = 0;
        soundEngine.playJump();
      } else if (this.activePowers.wingsTimer > 0 && !this.player.doubleJumpUsed) {
        this.player.vy = PHYSICS.doubleJumpVelocity;
        this.player.doubleJumpUsed = true;
        this.player.jumpBufferTimer = 0;
        soundEngine.playJump();
        this.renderer25d.spawnBurst(this.player.x, this.player.y - 20, '#F4B233', 12);
      }
    }

    // Gravité & position
    const prevY = this.player.y;
    const wasGrounded = this.player.grounded;
    this.player.vy = Math.min(920, this.player.vy + PHYSICS.gravity * dt);
    this.player.x += this.player.vx * dt;
    this.player.y += this.player.vy * dt;

    // Bornes du monde
    const halfW = PHYSICS.hitboxWidth / 2;
    this.player.x = Math.max(halfW + 8, Math.min(this.world.meta.width - halfW - 8, this.player.x));

    // Collisions one-way avec les plateformes actives
    this.player.grounded = false;
    const allPlats = [
      ...this.world.platforms,
      ...(this.settings.easyPlatforming ? (this.world.assistPlatforms || []) : []),
    ];

    for (const p of allPlats) {
      if (p.kind === 'bridge' && !this.solvedNodes.has(p.requiredNode)) continue;
      if (this.player.vy >= 0) {
        const withinX = this.player.x + halfW > p.x + 4 && this.player.x - halfW < p.x + p.w - 4;
        if (withinX && prevY <= p.y + 8 && this.player.y >= p.y) {
          this.player.y = p.y;
          this.player.vy = 0;
          this.player.grounded = true;
          if (p.kind === 'moving') {
            this.player.x += p._dx || 0;
            this.player.y += p._dy || 0;
          }
          if (!wasGrounded) {
            this.player.state = 'land';
            this.player.animTimer = 0.14;
          }
          break;
        }
      }
    }

    // Chute dans un gouffre -> retour doux sans pénalité
    if (this.player.y > this.world.meta.height + 90) {
      this.player.x = this.player.checkpoint.x;
      this.player.y = this.player.checkpoint.y - 10;
      this.player.vx = 0;
      this.player.vy = 0;
      this.renderer25d.spawnBurst(this.player.x, this.player.y - 30, '#68A2B8', 16);
      this.cb.onToast?.('Retour en douceur au point de sauvegarde ! Aucun point perdu.', 'info');
    }

    // Points de sauvegarde
    for (let i = 0; i < (this.world.checkpoints || []).length; i++) {
      const cp = this.world.checkpoints[i];
      if (!this.activatedCheckpoints.has(i) && Math.abs(this.player.x - cp.x) < 42 && Math.abs(this.player.y - cp.y) < 70) {
        this.activatedCheckpoints.add(i);
        this.player.checkpoint = { x: cp.x, y: cp.y };
        soundEngine.playMechanism();
        this.renderer25d.spawnBurst(cp.x, cp.y - 35, '#93C90E', 18);
        this.cb.onToast?.('Point de sauvegarde activé !', 'success');
      }
    }

    // Collectibles (éclats temporels bonus)
    for (const c of this.world.collectibles || []) {
      if (this.collectedIds.has(c.id)) continue;
      const dx = this.player.x - c.x;
      const dy = (this.player.y - 36) - c.y;
      if (dx * dx + dy * dy < 38 * 38) {
        this.collectedIds.add(c.id);
        soundEngine.playCollect();
        this.renderer25d.spawnBurst(c.x, c.y, '#F4B233', 16);
        this.cb.onCollectShard?.(c.id);
      }
    }

    // Cristal final du monde
    if (!this.crystalCollected && this.world.crystal) {
      const cr = this.world.crystal;
      const dx = this.player.x - cr.x;
      const dy = (this.player.y - 36) - cr.y;
      if (dx * dx + dy * dy < 48 * 48) {
        if (this.solvedNodes.size >= this.world.challengeNodes.length) {
          this.crystalCollected = true;
          soundEngine.playCrystal();
          this.renderer25d.spawnBurst(cr.x, cr.y, this.world.meta.color, 36);
          this.player.state = 'victory';
          this.player.animTimer = 2.0;
          this.cb.onCollectCrystal?.();
        } else if (this.player._crystalRemindCooldown <= 0 || !this.player._crystalRemindCooldown) {
          this.player._crystalRemindCooldown = 2.5;
          const remaining = this.world.challengeNodes.length - this.solvedNodes.size;
          this.cb.onToast?.(`Il reste encore ${remaining} défi(s) à résoudre dans ce monde avant de saisir le cristal !`, 'info');
        }
      }
    }
    if (this.player._crystalRemindCooldown > 0) this.player._crystalRemindCooldown -= dt;

    // Créatures mobiles douces
    if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
    for (const h of this.world.hazards || []) {
      if (this.player.invulnTimer > 0) continue;
      const hitX = Math.abs(this.player.x - h.x) < 28;
      const hitY = this.player.y > h.y - 8 && this.player.y - 60 < h.y + h.h;
      if (hitX && hitY) {
        if (this.activePowers.shieldTimer > 0) {
          this.activePowers.shieldTimer = 0;
          this.player.invulnTimer = 1.6;
          soundEngine.playMechanism();
          this.renderer25d.spawnBurst(this.player.x, this.player.y - 36, '#5CB8B2', 22);
          this.cb.onToast?.('Ton Bouclier temporel t’a protégé !', 'success');
        } else {
          this.player.invulnTimer = 1.4;
          this.player.vy = -340;
          this.player.vx = this.player.x < h.x ? -240 : 240;
          this.player.state = 'error';
          this.player.animTimer = 0.4;
          soundEngine.playError();
          this.cb.onHazardHit?.(h);
        }
      }
    }

    // Détection cible d'interaction
    this.nearbyTarget = this.findNearbyInteractable();

    // État d'animation
    if (this.player.animTimer > 0) {
      this.player.animTimer -= dt;
    } else if (!this.player.grounded) {
      this.player.state = 'jump';
    } else if (Math.abs(this.player.vx) > 260) {
      this.player.state = 'run';
    } else if (Math.abs(this.player.vx) > 25) {
      this.player.state = 'walk';
    } else {
      this.player.state = 'idle';
    }

    this.updateCamera(dt * 7);
  }

  findNearbyInteractable() {
    let best = null;
    let bestDist = 78;

    for (const node of this.world.challengeNodes) {
      if (this.solvedNodes.has(node.id)) continue;
      const d = Math.hypot(this.player.x - node.x, this.player.y - node.y);
      if (d < bestDist) {
        bestDist = d;
        best = { kind: 'node', data: node };
      }
    }
    if (!best && this.world.secretDoor && !this.secretOpened) {
      const sd = this.world.secretDoor;
      const d = Math.hypot(this.player.x - sd.x, this.player.y - sd.y);
      if (d < 78) best = { kind: 'secretDoor', data: sd };
    }
    if (!best) {
      for (const npc of this.world.npcs || []) {
        const d = Math.hypot(this.player.x - npc.x, this.player.y - npc.y);
        if (d < 78) {
          best = { kind: 'npc', data: npc };
          break;
        }
      }
    }
    return best;
  }

  updateCamera(lerp) {
    const targetX = this.player.x - this.viewW * 0.42 + this.player.facing * 45;
    const maxCamX = Math.max(0, this.world.meta.width - this.viewW);
    const clampedX = Math.max(0, Math.min(maxCamX, targetX));
    this.camX += (clampedX - this.camX) * Math.min(1, lerp);

    const targetY = Math.max(0, Math.min(this.world.meta.height - this.viewH, this.player.y - this.viewH * 0.68));
    this.camY += (targetY - this.camY) * Math.min(1, lerp);
  }

  render() {
    this.renderer25d.render(this);
  }
}
