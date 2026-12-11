/**
 * Moteur audio hybride d'IMPARFAIT QUEST :
 * 1. Lit en priorité les vrais fichiers MP3 libres de droits déposés dans assets/audio/
 *    (piste dédiée au monde ou thème principal unique sans coupure entre écrans).
 * 2. En l'absence de fichier MP3, joue une musique d'aventure polyphonique améliorée
 *    (accords doux + mélodie + basse légère via Web Audio API).
 * 3. Gère les bruitages doux, les volumes séparés musique/effets et l'autoplay navigateur.
 */

import { AUDIO_TRACKS } from '../config/audioConfig.js';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicVolume = 0.35;
    this.sfxVolume = 0.65;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.currentTheme = null;
    this.musicTimer = null;
    this.stepIndex = 0;
    this.unlocked = false;

    // Lecteur MP3 HTML5
    this.audioEl = null;
    this.activeMp3Url = null;
    this.trackAvailability = new Map(); // url -> boolean
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.currentTheme && this.musicEnabled) {
      this.startCurrentMusic();
    }
  }

  setMusicVolume(v) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.audioEl) {
      this.audioEl.volume = this.musicVolume;
    }
  }

  setSfxVolume(v) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = !!enabled;
    if (!this.musicEnabled) {
      this.stopMusicPlaybackOnly();
    } else if (this.currentTheme && this.unlocked) {
      this.startCurrentMusic();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = !!enabled;
  }

  playTone(freq, duration = 0.25, type = 'sine', gainVal = 0.2, delay = 0, attack = 0.02, cutoff = 2400) {
    if (!this.ctx || !this.unlocked) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainVal), now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  // --- Effets sonores ---
  playJump() {
    if (!this.sfxEnabled) return;
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.14 * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playCollect() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.18 * this.sfxVolume;
    this.playTone(659.25, 0.14, 'triangle', g, 0);
    this.playTone(987.77, 0.22, 'triangle', g, 0.07);
  }

  playSuccess() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.2 * this.sfxVolume;
    this.playTone(523.25, 0.18, 'triangle', g, 0);
    this.playTone(659.25, 0.18, 'triangle', g, 0.08);
    this.playTone(783.99, 0.28, 'triangle', g, 0.16);
    this.playTone(1046.5, 0.35, 'sine', g * 0.85, 0.24);
  }

  playError() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.14 * this.sfxVolume;
    this.playTone(260, 0.18, 'sine', g, 0);
    this.playTone(215, 0.24, 'sine', g, 0.12);
  }

  playPowerUnlock() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.22 * this.sfxVolume;
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      this.playTone(f, 0.26, 'triangle', g, i * 0.07);
    });
  }

  playBadgeUnlock() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.22 * this.sfxVolume;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.playTone(f, 0.3, 'sine', g, i * 0.08);
    });
  }

  playCrystal() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.22 * this.sfxVolume;
    [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => {
      this.playTone(f, 0.4, 'sine', g, i * 0.09);
    });
  }

  playPortal() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.18 * this.sfxVolume;
    this.playTone(392, 0.35, 'sine', g, 0);
    this.playTone(587.33, 0.45, 'triangle', g, 0.1);
    this.playTone(783.99, 0.5, 'sine', g * 0.8, 0.2);
  }

  playMechanism() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.16 * this.sfxVolume;
    this.playTone(330, 0.12, 'triangle', g, 0);
    this.playTone(440, 0.16, 'triangle', g, 0.09);
    this.playTone(554.37, 0.24, 'triangle', g, 0.18);
  }

  playVictory() {
    if (!this.sfxEnabled) return;
    this.unlock();
    const g = 0.22 * this.sfxVolume;
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.51];
    const times = [0, 0.12, 0.24, 0.38, 0.55, 0.7, 0.88];
    notes.forEach((f, i) => {
      this.playTone(f, i === notes.length - 1 ? 0.8 : 0.28, 'triangle', g, times[i]);
    });
  }

  // --- Musiques d'ambiance (MP3 prioritaire + synthé polyphonique en secours) ---
  async checkTrackExists(url) {
    if (!url) return false;
    if (this.trackAvailability.has(url)) return this.trackAvailability.get(url);
    try {
      const resp = await fetch(url, { method: 'HEAD' });
      const ok = resp.ok;
      this.trackAvailability.set(url, ok);
      return ok;
    } catch {
      this.trackAvailability.set(url, false);
      return false;
    }
  }

  async resolveTrackUrl(themeId) {
    const specific = AUDIO_TRACKS.WORLD_TRACKS?.[themeId];
    if (specific && (await this.checkTrackExists(specific))) return specific;
    if (AUDIO_TRACKS.DEFAULT_TRACK && (await this.checkTrackExists(AUDIO_TRACKS.DEFAULT_TRACK))) {
      return AUDIO_TRACKS.DEFAULT_TRACK;
    }
    return null;
  }

  playTheme(themeId) {
    if (this.currentTheme === themeId) return;
    this.currentTheme = themeId;
    this.stepIndex = 0;
    if (this.musicEnabled && this.unlocked) {
      this.startCurrentMusic();
    }
  }

  stopMusic() {
    this.currentTheme = null;
    this.stopMusicPlaybackOnly();
  }

  stopMusicPlaybackOnly() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  async startCurrentMusic() {
    const targetTheme = this.currentTheme;
    const mp3Url = await this.resolveTrackUrl(targetTheme);
    if (!this.musicEnabled || this.currentTheme !== targetTheme) return;

    if (mp3Url) {
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.activeMp3Url === mp3Url && this.audioEl) {
        this.audioEl.volume = this.musicVolume;
        if (this.audioEl.paused) {
          this.audioEl.play().catch(() => {});
        }
        return;
      }
      if (this.audioEl) {
        this.audioEl.pause();
      }
      this.activeMp3Url = mp3Url;
      this.audioEl = new Audio(mp3Url);
      this.audioEl.loop = true;
      this.audioEl.volume = this.musicVolume;
      this.audioEl.play().catch(() => {});
      return;
    }

    // Secours : synthétiseur d'aventure polyphonique (aucun fichier MP3 requis)
    if (this.audioEl) {
      this.audioEl.pause();
      this.activeMp3Url = null;
    }
    this.startPolyphonicLoop();
  }

  startPolyphonicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }

    // Phrases musicales de 16 temps avec accords + mélodie
    const themes = {
      title: {
        tempoMs: 360,
        chords: [[261.63, 329.63, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66]],
        melody: [523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0, 440.0, 523.25, 587.33, 0, 493.88, 392.0],
      },
      1: {
        tempoMs: 340,
        chords: [[261.63, 329.63, 392.0], [293.66, 349.23, 440.0], [220.0, 261.63, 329.63], [196.0, 246.94, 293.66]],
        melody: [392.0, 523.25, 587.33, 659.25, 587.33, 523.25, 440.0, 0, 440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 392.0, 0],
      },
      2: {
        tempoMs: 380,
        chords: [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [196.0, 246.94, 293.66], [220.0, 261.63, 329.63]],
        melody: [440.0, 0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 349.23, 440.0, 493.88, 587.33, 523.25, 493.88, 440.0, 0],
      },
      3: {
        tempoMs: 330,
        chords: [[246.94, 293.66, 369.99], [196.0, 246.94, 293.66], [220.0, 261.63, 329.63], [185.0, 220.0, 277.18]],
        melody: [493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 392.0, 0, 440.0, 523.25, 587.33, 523.25, 493.88, 440.0, 369.99, 0],
      },
      4: {
        tempoMs: 360,
        chords: [[293.66, 369.99, 440.0], [220.0, 277.18, 329.63], [246.94, 293.66, 369.99], [196.0, 246.94, 293.66]],
        melody: [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33, 0, 587.33, 659.25, 739.99, 659.25, 587.33, 493.88, 440.0, 0],
      },
      5: {
        tempoMs: 300,
        chords: [[261.63, 329.63, 392.0], [196.0, 246.94, 293.66], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63]],
        melody: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0],
      },
    };

    const current = themes[this.currentTheme] || themes.title;
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.unlocked || !this.ctx || this.musicVolume <= 0.01) return;
      const step = this.stepIndex % 16;
      const chord = current.chords[Math.floor(step / 4) % current.chords.length];
      const mel = current.melody[step];
      const baseVol = 0.05 * this.musicVolume;

      // Accord doux tous les 4 temps + basse légère
      if (step % 4 === 0) {
        chord.forEach((f) => this.playTone(f, 1.35, 'triangle', baseVol * 0.55, 0, 0.12, 1100));
        this.playTone(chord[0] / 2, 1.2, 'sine', baseVol * 0.7, 0, 0.06, 600);
      }

      // Mélodie principale type flûte / célesta
      if (mel > 0) {
        this.playTone(mel, 0.42, 'triangle', baseVol * 1.15, 0, 0.03, 1900);
      }

      this.stepIndex++;
    }, current.tempoMs);
  }
}

export const soundEngine = new SoundEngine();
