/**
 * Service de classement partagé, validation des prénoms/pseudonymes et persistance locale.
 * - Filtre bilingue FR/EN des prénoms/pseudonymes inappropriés
 * - Accepte les accents, apostrophes et traits d'union légitimes (prénoms composés)
 * - Protège contre les injections de formules Google Sheets (=, +, -, @) et de code HTML
 * - Empêche les soumissions doublons en cas de nouvelle tentative après coupure réseau
 */

import { LEADERBOARD_CONFIG } from '../config/apiConfig.js';
import { GAME_META, SCORING_RULES } from '../config/gameConfig.js';

const LOCAL_DEMO_KEY = 'imparfait_quest_demo_leaderboard_v1';
const LOCAL_BADGES_KEY = 'imparfait_quest_local_badges_v1';
const RECENT_CHALLENGES_KEY = 'imparfait_quest_recent_ids_v1';

// Liste modérée de mots inappropriés (français et anglais) — vérifiée sur mots entiers normalisés
const BLOCKED_WORDS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cock', 'pussy', 'whore', 'slut', 'cunt', 'nigger', 'faggot',
  'merde', 'putain', 'pute', 'salope', 'connard', 'connasse', 'encule', 'enculer', 'fdp', 'ntm', 'nique', 'batard',
  'couille', 'bite', 'chatte', 'pd', 'tapette', 'bouffon', 'abruti', 'debile', 'cretin', 'caca', 'pipi', 'zizi',
];

function stripAccents(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function validateDisplayName(rawName) {
  const cleaned = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (cleaned.length < 2) {
    return { valid: false, error: 'Indique au moins 2 caractères.' };
  }
  if (cleaned.length > 24) {
    return { valid: false, error: 'Maximum 24 caractères.' };
  }
  // Protection contre les injections de formules Google Sheets et balises HTML
  if (/^[=+\-@\t\r]/.test(cleaned) || /[<>]/.test(cleaned)) {
    return { valid: false, error: 'Caractère non autorisé dans le prénom ou pseudonyme.' };
  }
  // Lettres latines avec accents, chiffres (pour pseudo), espaces, apostrophes, traits d'union
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9'’\- ]+$/.test(cleaned)) {
    return { valid: false, error: 'Utilise uniquement des lettres, chiffres, espaces, apostrophes ou traits d’union.' };
  }
  const normalized = stripAccents(cleaned).toLowerCase().replace(/['’\-]/g, ' ');
  const tokens = normalized.split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    if (BLOCKED_WORDS.includes(tok)) {
      return { valid: false, error: 'Merci de choisir un prénom ou pseudonyme respectueux.' };
    }
  }
  const compact = normalized.replace(/\s+/g, '');
  for (const bad of BLOCKED_WORDS) {
    if (bad.length >= 4 && compact.includes(bad)) {
      return { valid: false, error: 'Merci de choisir un prénom ou pseudonyme respectueux.' };
    }
  }
  return { valid: true, sanitized: cleaned };
}

export function isOfficialServerConfigured() {
  return Boolean(LEADERBOARD_CONFIG.APPS_SCRIPT_URL && LEADERBOARD_CONFIG.APPS_SCRIPT_URL.startsWith('https://'));
}

export function loadLocalBadges() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_BADGES_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveLocalBadges(badgeIds) {
  try {
    const existing = new Set(loadLocalBadges());
    for (const id of badgeIds) existing.add(id);
    localStorage.setItem(LOCAL_BADGES_KEY, JSON.stringify([...existing]));
  } catch {
    // ignore storage errors
  }
}

export function getRecentlySeenChallengeIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem(RECENT_CHALLENGES_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export function recordSeenChallengeIds(ids) {
  try {
    const prev = JSON.parse(localStorage.getItem(RECENT_CHALLENGES_KEY) || '[]');
    const merged = [...new Set([...prev, ...ids])].slice(-180);
    localStorage.setItem(RECENT_CHALLENGES_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
}

function getNYDateParts(ts = Date.now()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: GAME_META.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = Object.fromEntries(fmt.formatToParts(new Date(ts)).map((p) => [p.type, p.value]));
  return parts;
}

function isSameNYDay(tsA, tsB = Date.now()) {
  const a = getNYDateParts(tsA);
  const b = getNYDateParts(tsB);
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

function isWithinNYWeek(tsA, tsB = Date.now()) {
  // Semaine glissante ou semaine calendaire America/New_York (7 derniers jours)
  const diff = tsB - tsA;
  return diff >= 0 && diff <= 7 * 24 * 60 * 60 * 1000;
}

export function sortLeaderboardEntries(entries) {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.accuracy || 0) !== (a.accuracy || 0)) return (b.accuracy || 0) - (a.accuracy || 0);
    // Règle stable indépendante de la vitesse de jeu
    return String(a.sessionId).localeCompare(String(b.sessionId));
  });
}

export async function fetchLeaderboard(period = 'all') {
  if (!LEADERBOARD_CONFIG.LEADERBOARD_ENABLED) {
    return { mode: 'disabled', entries: [] };
  }

  if (isOfficialServerConfigured()) {
    try {
      const url = `${LEADERBOARD_CONFIG.APPS_SCRIPT_URL}?action=list&period=${encodeURIComponent(period)}&game=${encodeURIComponent(LEADERBOARD_CONFIG.GAME_ID)}&_t=${Date.now()}`;
      const resp = await fetch(url, { method: 'GET', redirect: 'follow' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data?.disabled) return { mode: 'disabled', entries: [] };
      const sorted = sortLeaderboardEntries(data.entries || []);
      return { mode: 'official', entries: sorted };
    } catch (err) {
      return { mode: 'error', error: err.message, entries: [] };
    }
  }

  // Mode démonstration local (jamais mélangé aux scores officiels, jamais pré-rempli de faux scores)
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_DEMO_KEY) || '[]');
    const now = Date.now();
    const filtered = raw.filter((e) => {
      if (period === 'day') return isSameNYDay(e.timestamp, now);
      if (period === 'week') return isWithinNYWeek(e.timestamp, now);
      return true;
    });
    return { mode: 'demo', entries: sortLeaderboardEntries(filtered) };
  } catch {
    return { mode: 'demo', entries: [] };
  }
}

export async function submitScore(payload) {
  if (!LEADERBOARD_CONFIG.LEADERBOARD_ENABLED) {
    return { ok: false, error: 'Le classement est temporairement désactivé par l’enseignante.' };
  }

  // Vérifications de cohérence avant envoi
  if (payload.worldsCompleted < 5 || payload.score < 0 || payload.score > SCORING_RULES.MAX_TOTAL_SCORE) {
    return { ok: false, error: 'Score invalide ou aventure complète requise pour le classement général.' };
  }

  const nameCheck = validateDisplayName(payload.playerName);
  if (!nameCheck.valid) {
    return { ok: false, error: nameCheck.error };
  }

  const cleanPayload = {
    sessionId: payload.sessionId,
    gameId: LEADERBOARD_CONFIG.GAME_ID,
    version: LEADERBOARD_CONFIG.GAME_VERSION,
    playerName: nameCheck.sanitized,
    characterId: payload.characterId,
    score: payload.score,
    accuracy: payload.accuracy,
    durationSec: payload.durationSec,
    worldsCompleted: payload.worldsCompleted,
    trace: payload.trace, // Trace détaillée des défis pour vérification serveur
    timestamp: Date.now(),
  };

  if (isOfficialServerConfigured()) {
    try {
      // text/plain évite le preflight CORS sur Google Apps Script tout en transmettant du JSON
      const resp = await fetch(LEADERBOARD_CONFIG.APPS_SCRIPT_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'submit', ...cleanPayload }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.ok) {
        return { ok: false, error: data?.error || 'Erreur lors de l’enregistrement sur le serveur.' };
      }
      return { ok: true, mode: 'official', rank: data.rank, entry: data.entry };
    } catch {
      return {
        ok: false,
        networkError: true,
        error: 'Connexion impossible pour le moment. Tu peux réessayer sans créer de doublon !',
      };
    }
  }

  // Enregistrement en mode démonstration local (dédupliqué par sessionId)
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_DEMO_KEY) || '[]');
    if (!raw.some((e) => e.sessionId === cleanPayload.sessionId)) {
      raw.push({
        sessionId: cleanPayload.sessionId,
        playerName: cleanPayload.playerName,
        characterId: cleanPayload.characterId,
        score: cleanPayload.score,
        accuracy: cleanPayload.accuracy,
        durationSec: cleanPayload.durationSec,
        worldsCompleted: cleanPayload.worldsCompleted,
        timestamp: cleanPayload.timestamp,
      });
      localStorage.setItem(LOCAL_DEMO_KEY, JSON.stringify(raw));
    }
    const sorted = sortLeaderboardEntries(raw);
    const rank = sorted.findIndex((e) => e.sessionId === cleanPayload.sessionId) + 1;
    return { ok: true, mode: 'demo', rank };
  } catch {
    return { ok: false, error: 'Impossible d’enregistrer localement.' };
  }
}

export function clearDemoLeaderboard() {
  localStorage.removeItem(LOCAL_DEMO_KEY);
}
