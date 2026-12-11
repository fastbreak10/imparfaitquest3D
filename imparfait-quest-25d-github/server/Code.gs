/**
 * Google Apps Script — Serveur de classement partagé pour IMPARFAIT QUEST (et futurs Quest).
 * Hébergement 100 % gratuit via Google Sheets + Google Apps Script (Web App).
 *
 * Installation simple (voir docs/GUIDE_PUBLICATION_ET_ADMINISTRATION.md) :
 * 1. Créer un Google Sheet privé.
 * 2. Extensions -> Apps Script -> Coller ce code et enregistrer.
 * 3. Exécuter une fois la fonction `initialiserFeuilles()` pour créer les onglets.
 * 4. Déployer -> Nouveau déploiement -> Application Web -> Exécuter en tant que "Moi",
 *    Accès : "Tout le monde". Copier l'URL dans src/config/apiConfig.js.
 */

const TIMEZONE = 'America/New_York';
const MAX_TOTAL_SCORE = 6750;
const MAX_ENTRIES_RETURNED = 100;

const BLOCKED_WORDS = [
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cock', 'pussy', 'whore', 'slut', 'cunt',
  'merde', 'putain', 'pute', 'salope', 'connard', 'connasse', 'encule', 'fdp', 'ntm', 'nique', 'batard',
  'couille', 'bite', 'chatte', 'bouffon', 'abruti', 'debile', 'cretin',
];

/**
 * Menu d'administration intégré directement dans Google Sheets pour l'enseignante.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('IMPARFAIT QUEST')
    .addItem('Initialiser les onglets', 'initialiserFeuilles')
    .addItem('Activer / Désactiver le classement', 'basculerClassement')
    .addItem('Réinitialiser le classement (avec sauvegarde)', 'reinitialiserClassement')
    .addToUi();
}

function initialiserFeuilles() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let scoresSheet = ss.getSheetByName('Scores');
  if (!scoresSheet) {
    scoresSheet = ss.insertSheet('Scores');
    scoresSheet.appendRow([
      'SessionID',
      'DateHeureNY',
      'HorodatageMS',
      'PrenomPseudo',
      'Personnage',
      'Score',
      'Reussite1erEssaiPct',
      'DureeSec',
      'MondesTermines',
      'VersionJeu',
      'JeuID',
    ]);
    scoresSheet.setFrozenRows(1);
  }

  let paramsSheet = ss.getSheetByName('Parametres');
  if (!paramsSheet) {
    paramsSheet = ss.insertSheet('Parametres');
    paramsSheet.appendRow(['Cle', 'Valeur', 'Description']);
    paramsSheet.appendRow(['classement_actif', 'OUI', 'Mettre NON pour mettre en pause le classement sans bloquer le jeu']);
    paramsSheet.appendRow(['max_score', String(MAX_TOTAL_SCORE), 'Plafond mathématique de score vérifié par le serveur']);
    paramsSheet.setFrozenRows(1);
  }
}

function basculerClassement() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const params = ss.getSheetByName('Parametres');
  if (!params) return;
  const current = String(params.getRange('B2').getValue()).toUpperCase();
  const next = current === 'OUI' ? 'NON' : 'OUI';
  params.getRange('B2').setValue(next);
  SpreadsheetApp.getUi().alert('Classement actif : ' + next);
}

function reinitialiserClassement() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.alert(
    'Réinitialiser le classement ?',
    'Une copie de sauvegarde sera créée dans un onglet Archive avant de vider Scores.',
    ui.ButtonSet.YES_NO
  );
  if (resp !== ui.Button.YES) return;

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const scores = ss.getSheetByName('Scores');
  if (!scores) return;

  const archiveName = 'Archive_' + Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd_HHmm');
  scores.copyTo(ss).setName(archiveName);
  const lastRow = scores.getLastRow();
  if (lastRow > 1) {
    scores.deleteRows(2, lastRow - 1);
  }
}

function isLeaderboardEnabled(ss) {
  const params = ss.getSheetByName('Parametres');
  if (!params) return true;
  const val = String(params.getRange('B2').getValue() || 'OUI').trim().toUpperCase();
  return val !== 'NON' && val !== 'FALSE' && val !== '0';
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeText(raw) {
  let s = String(raw || '').trim().replace(/\s+/g, ' ');
  if (s.length < 2 || s.length > 24) return { ok: false, error: 'Longueur du prénom invalide (2 à 24 caractères).' };
  // Protection contre les injections de formules Google Sheets (=, +, -, @) et balises HTML
  if (/^[=+\-@\t\r]/.test(s) || /[<>]/.test(s)) {
    return { ok: false, error: 'Caractère non autorisé.' };
  }
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9'’\- ]+$/.test(s)) {
    return { ok: false, error: 'Caractères invalides.' };
  }
  const normalized = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const tokens = normalized.replace(/['’\-]/g, ' ').split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    if (BLOCKED_WORDS.indexOf(tokens[i]) !== -1) {
      return { ok: false, error: 'Merci de choisir un prénom ou pseudonyme respectueux.' };
    }
  }
  return { ok: true, value: s };
}

function verifySubmissionIntegrity(data) {
  const score = Number(data.score);
  const accuracy = Number(data.accuracy);
  const worlds = Number(data.worldsCompleted);
  const duration = Number(data.durationSec);
  const trace = data.trace || {};

  if (!data.sessionId || String(data.sessionId).length < 8) return false;
  if (['camille', 'carl', 'quitterie'].indexOf(data.characterId) === -1) return false;
  if (!Number.isFinite(score) || score < 0 || score > MAX_TOTAL_SCORE) return false;
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 100) return false;
  if (worlds !== 5) return false;
  if (!Number.isFinite(duration) || duration < 30) return false; // Impossible de finir 5 mondes en < 30s

  // Recalcul de borne supérieure d'après la trace des défis
  const solvedCount = Number(trace.solvedCount || 0);
  const firstTryCount = Number(trace.firstTryCount || 0);
  const bonusPoints = Math.min(150, Math.max(0, Number(trace.bonusPoints || 0)));
  if (solvedCount < 45 || firstTryCount > solvedCount) return false;
  const maxPossibleFromTrace =
    firstTryCount * 100 +
    (solvedCount - firstTryCount) * 50 +
    Math.floor(firstTryCount / 5) * 100 +
    5 * 100 + // 5 cristaux
    5 * 100 + // 5 mondes
    200 +     // défi final
    bonusPoints;

  if (score > maxPossibleFromTrace) return false;
  return true;
}

function doGet(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!isLeaderboardEnabled(ss)) {
    return jsonResponse({ disabled: true, entries: [] });
  }

  const period = (e && e.parameter && e.parameter.period) || 'all';
  const gameId = (e && e.parameter && e.parameter.game) || 'imparfait-quest';
  const sheet = ss.getSheetByName('Scores');
  if (!sheet || sheet.getLastRow() <= 1) {
    return jsonResponse({ entries: [] });
  }

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 11).getValues();
  const now = new Date();
  const todayStr = Utilities.formatDate(now, TIMEZONE, 'yyyy-MM-dd');
  const weekAgoMs = now.getTime() - 7 * 24 * 60 * 60 * 1000;

  const entries = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (String(r[10] || 'imparfait-quest') !== gameId) continue;
    const ts = Number(r[2] || 0);
    if (period === 'day') {
      const rowDay = Utilities.formatDate(new Date(ts), TIMEZONE, 'yyyy-MM-dd');
      if (rowDay !== todayStr) continue;
    } else if (period === 'week') {
      if (ts < weekAgoMs) continue;
    }
    entries.push({
      sessionId: String(r[0]),
      playerName: String(r[3]),
      characterId: String(r[4]),
      score: Number(r[5]),
      accuracy: Number(r[6]),
      durationSec: Number(r[7]),
      worldsCompleted: Number(r[8]),
      timestamp: ts,
    });
  }

  entries.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return String(a.sessionId).localeCompare(String(b.sessionId));
  });

  return jsonResponse({ entries: entries.slice(0, MAX_ENTRIES_RETURNED) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!isLeaderboardEnabled(ss)) {
      return jsonResponse({ ok: false, error: 'Le classement est temporairement désactivé.' });
    }

    const data = JSON.parse(e.postData.contents || '{}');
    const nameCheck = sanitizeText(data.playerName);
    if (!nameCheck.ok) {
      return jsonResponse({ ok: false, error: nameCheck.error });
    }
    if (!verifySubmissionIntegrity(data)) {
      return jsonResponse({ ok: false, error: 'Validation serveur échouée : score incohérent.' });
    }

    const sheet = ss.getSheetByName('Scores');
    if (!sheet) {
      initialiserFeuilles();
    }
    const targetSheet = ss.getSheetByName('Scores');
    const lastRow = targetSheet.getLastRow();

    // Déduplication par sessionId (évite les doublons lors d'une nouvelle tentative réseau)
    if (lastRow > 1) {
      const existingIds = targetSheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < existingIds.length; i++) {
        if (String(existingIds[i][0]) === String(data.sessionId)) {
          return jsonResponse({ ok: true, rank: i + 1, duplicate: true });
        }
      }
    }

    const nowMs = Date.now();
    const formattedNY = Utilities.formatDate(new Date(nowMs), TIMEZONE, 'yyyy-MM-dd HH:mm:ss');

    targetSheet.appendRow([
      String(data.sessionId),
      formattedNY,
      nowMs,
      nameCheck.value,
      String(data.characterId),
      Number(data.score),
      Number(data.accuracy),
      Number(data.durationSec),
      Number(data.worldsCompleted),
      String(data.version || '1.0.0'),
      String(data.gameId || 'imparfait-quest'),
    ]);

    // Calcul du rang global
    const allScores = targetSheet.getRange(2, 1, targetSheet.getLastRow() - 1, 7).getValues();
    allScores.sort(function (a, b) {
      if (Number(b[5]) !== Number(a[5])) return Number(b[5]) - Number(a[5]);
      if (Number(b[6]) !== Number(a[6])) return Number(b[6]) - Number(a[6]);
      return String(a[0]).localeCompare(String(b[0]));
    });
    let rank = 1;
    for (let i = 0; i < allScores.length; i++) {
      if (String(allScores[i][0]) === String(data.sessionId)) {
        rank = i + 1;
        break;
      }
    }

    return jsonResponse({ ok: true, rank: rank });
  } catch (err) {
    return jsonResponse({ ok: false, error: 'Erreur serveur : ' + err.message });
  } finally {
    lock.releaseLock();
  }
}
