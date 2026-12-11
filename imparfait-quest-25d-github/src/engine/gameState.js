/**
 * Gestionnaire central de progression, score, pouvoirs, badges et trace de session.
 */

import { SCORING_RULES, POWERS, BADGES } from '../config/gameConfig.js';
import { drawWorldChallenges, TUTORIAL_CHALLENGES } from '../data/challenges/index.js';
import { getRecentlySeenChallengeIds, recordSeenChallengeIds, saveLocalBadges } from '../services/leaderboardService.js';

function createSessionId() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return 'sess_' + Math.random().toString(36).slice(2) + '_' + Date.now().toString(36);
}

export class GameState {
  constructor() {
    this.reset('camille');
  }

  reset(characterId = 'camille') {
    this.sessionId = createSessionId();
    this.characterId = characterId;
    this.startedAt = Date.now();
    this.tutorialCompleted = false;

    this.score = 0;
    this.bonusShardPoints = 0;
    this.bonusShardsCount = 0;

    this.currentStreak = 0;
    this.bestStreak = 0;
    this.totalSolved = 0;
    this.totalFirstTryNoHint = 0;

    // Monde débloqué jusqu'à 1..5
    this.highestUnlockedWorld = 1;
    this.completedWorlds = new Set();
    this.crystals = new Set();

    // Défis tirés pour cette partie (9 par monde)
    const seen = getRecentlySeenChallengeIds();
    this.worldChallenges = {
      tutorial: TUTORIAL_CHALLENGES,
      1: drawWorldChallenges(1, SCORING_RULES.CHALLENGES_PER_WORLD, seen),
      2: drawWorldChallenges(2, SCORING_RULES.CHALLENGES_PER_WORLD, seen),
      3: drawWorldChallenges(3, SCORING_RULES.CHALLENGES_PER_WORLD, seen),
      4: drawWorldChallenges(4, SCORING_RULES.CHALLENGES_PER_WORLD, seen),
      5: drawWorldChallenges(5, SCORING_RULES.CHALLENGES_PER_WORLD, seen),
    };

    // Suivi par monde (nœuds résolus, éclats collectés, porte secrète ouverte)
    this.worldProgress = {};
    for (const w of ['tutorial', 1, 2, 3, 4, 5]) {
      this.worldProgress[w] = {
        solvedNodes: new Set(),
        collectedShards: new Set(),
        secretOpened: false,
        firstTryCount: 0,
      };
    }

    // Trace vérifiable des défis résolus (sans doublon possible)
    this.challengeRecords = new Map();

    // Pouvoirs : charges disponibles & si la première explication a déjà été montrée
    this.powerCharges = {
      shield: 0,
      wings: 0,
      grimoire_secret: 2,
      secret_key: 0,
      hourglass: 0,
    };
    this.powerExplained = new Set();
    this.unlockedBadges = new Set();
    this.scoreSubmitted = false;
  }

  setCharacter(characterId) {
    this.characterId = characterId;
  }

  getElapsedSeconds() {
    return Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
  }

  getFirstTryPercent() {
    if (this.totalSolved === 0) return 0;
    return Math.round((this.totalFirstTryNoHint / this.totalSolved) * 100);
  }

  recordChallengeResult({ worldId, nodeId, challengeId, attempts, usedHint }) {
    const isTutorial = worldId === 'tutorial';
    const wp = this.worldProgress[worldId];
    const events = [];

    if (wp.solvedNodes.has(nodeId)) {
      return { pointsEarned: 0, events };
    }
    wp.solvedNodes.add(nodeId);

    // Enregistrer les IDs vus pour varier lors de la prochaine partie
    if (!isTutorial) {
      recordSeenChallengeIds([challengeId]);
    }

    let pointsEarned = 0;
    let streakBonus = 0;
    const isPerfect = attempts === 1 && !usedHint;

    if (!isTutorial) {
      if (isPerfect) {
        pointsEarned = SCORING_RULES.FIRST_TRY_NO_HINT;
        this.totalFirstTryNoHint++;
        wp.firstTryCount++;
        this.currentStreak++;
        this.bestStreak = Math.max(this.bestStreak, this.currentStreak);
      } else if (attempts === 2 && !usedHint) {
        pointsEarned = SCORING_RULES.SECOND_TRY_NO_HINT;
        this.currentStreak = 0;
      } else {
        pointsEarned = SCORING_RULES.WITH_HINT_OR_MORE_TRIES;
        this.currentStreak = 0;
      }

      this.totalSolved++;
      this.score += pointsEarned;

      // Série de 5 bonnes réponses consécutives au 1er essai
      if (isPerfect && this.currentStreak > 0 && this.currentStreak % SCORING_RULES.STREAK_LENGTH === 0) {
        streakBonus = SCORING_RULES.STREAK_BONUS;
        this.score += streakBonus;
        events.push({ type: 'streak', label: `+${streakBonus} — Série de ${SCORING_RULES.STREAK_LENGTH} bonnes réponses !` });
      }

      // Bonus de charge du grimoire toutes les 4 réussites
      if (this.totalSolved % 4 === 0) {
        this.powerCharges.grimoire_secret = Math.min(4, this.powerCharges.grimoire_secret + 1);
      }
    }

    this.challengeRecords.set(challengeId, {
      worldId,
      attempts,
      usedHint,
      pointsEarned: pointsEarned + streakBonus,
      perfect: isPerfect,
    });

    // Vérification du déblocage des pouvoirs
    if (isTutorial) {
      // Dans le tutoriel : offre 1 Bouclier pour s'entraîner (non classé)
      if (this.powerCharges.shield === 0) {
        this.powerCharges.shield = 1;
        events.push({ type: 'power', powerId: 'shield', firstTime: !this.powerExplained.has('shield') });
        this.powerExplained.add('shield');
      }
    } else {
      // Bouclier : 3 bonnes réponses consécutives au 1er essai
      if (isPerfect && this.currentStreak >= POWERS.shield.unlockThreshold && this.currentStreak % 3 === 0) {
        this.powerCharges.shield += 1;
        const first = !this.powerExplained.has('shield');
        this.powerExplained.add('shield');
        events.push({ type: 'power', powerId: 'shield', firstTime: first });
      }

      // Ailes du temps : 6 réussites au 1er essai au total
      if (this.totalFirstTryNoHint === POWERS.wings.unlockThreshold && this.powerCharges.wings === 0) {
        this.powerCharges.wings = POWERS.wings.maxUsesPerUnlock;
        const first = !this.powerExplained.has('wings');
        this.powerExplained.add('wings');
        events.push({ type: 'power', powerId: 'wings', firstTime: first });
      }

      // Clé des mondes cachés : 1re série de 5 (ou cristal)
      if (streakBonus > 0 && this.powerCharges.secret_key === 0) {
        this.powerCharges.secret_key += 1;
        const first = !this.powerExplained.has('secret_key');
        this.powerExplained.add('secret_key');
        events.push({ type: 'power', powerId: 'secret_key', firstTime: first });
      }

      // Sablier enchanté : 10 bonnes réponses au 1er essai (ou monde terminé)
      if (this.totalFirstTryNoHint === POWERS.hourglass.unlockThreshold && this.powerCharges.hourglass === 0) {
        this.powerCharges.hourglass = POWERS.hourglass.maxUsesPerUnlock;
        const first = !this.powerExplained.has('hourglass');
        this.powerExplained.add('hourglass');
        events.push({ type: 'power', powerId: 'hourglass', firstTime: first });
      }
    }

    // Vérification des badges
    const newBadges = this.evaluateBadges();
    for (const b of newBadges) {
      events.push({ type: 'badge', badge: b });
    }

    return {
      pointsEarned: pointsEarned + streakBonus,
      basePoints: pointsEarned,
      streakBonus,
      events,
    };
  }

  collectBonusShard(worldId, shardId) {
    const wp = this.worldProgress[worldId];
    if (wp.collectedShards.has(shardId)) return 0;
    wp.collectedShards.add(shardId);

    if (worldId === 'tutorial') return 0;
    this.bonusShardsCount++;

    const remainingCap = Math.max(0, SCORING_RULES.BONUS_ITEMS_MAX_POINTS - this.bonusShardPoints);
    const gained = Math.min(SCORING_RULES.BONUS_ITEM_VALUE, remainingCap);
    this.bonusShardPoints += gained;
    this.score += gained;
    this.evaluateBadges();
    return gained;
  }

  completeWorld(worldId) {
    const events = [];
    if (worldId === 'tutorial') {
      this.tutorialCompleted = true;
      return { pointsEarned: 0, events };
    }

    let pointsEarned = 0;
    if (!this.crystals.has(worldId)) {
      this.crystals.add(worldId);
      pointsEarned += SCORING_RULES.CRYSTAL_BONUS;
      events.push({ type: 'score', label: `+${SCORING_RULES.CRYSTAL_BONUS} — Cristal temporel récupéré !` });
    }

    if (!this.completedWorlds.has(worldId)) {
      this.completedWorlds.add(worldId);
      pointsEarned += SCORING_RULES.WORLD_COMPLETE_BONUS;
      events.push({ type: 'score', label: `+${SCORING_RULES.WORLD_COMPLETE_BONUS} — Monde restauré !` });
    }

    if (worldId === 5 && !this.challengeRecords.has('final_clock_bonus')) {
      this.challengeRecords.set('final_clock_bonus', { worldId: 5, pointsEarned: SCORING_RULES.FINAL_CHALLENGE_BONUS });
      pointsEarned += SCORING_RULES.FINAL_CHALLENGE_BONUS;
      events.push({ type: 'score', label: `+${SCORING_RULES.FINAL_CHALLENGE_BONUS} — Grande Horloge restaurée !` });
    }

    this.score += pointsEarned;
    if (worldId < 5) {
      this.highestUnlockedWorld = Math.max(this.highestUnlockedWorld, worldId + 1);
    }

    // Recharger certains pouvoirs à la fin d'un monde
    if (this.powerCharges.secret_key === 0) {
      this.powerCharges.secret_key = 1;
      const first = !this.powerExplained.has('secret_key');
      this.powerExplained.add('secret_key');
      events.push({ type: 'power', powerId: 'secret_key', firstTime: first });
    }
    if (this.powerCharges.hourglass === 0) {
      this.powerCharges.hourglass = POWERS.hourglass.maxUsesPerUnlock;
      const first = !this.powerExplained.has('hourglass');
      this.powerExplained.add('hourglass');
      events.push({ type: 'power', powerId: 'hourglass', firstTime: first });
    }
    this.powerCharges.grimoire_secret = Math.max(1, this.powerCharges.grimoire_secret);

    const newBadges = this.evaluateBadges();
    for (const b of newBadges) events.push({ type: 'badge', badge: b });

    return { pointsEarned, events };
  }

  getBadgeProgress(badge) {
    switch (badge.metric) {
      case 'world1_first_try':
        return this.worldProgress[1].firstTryCount;
      case 'world2_first_try':
        return this.worldProgress[2].firstTryCount;
      case 'world3_first_try':
        return this.worldProgress[3].firstTryCount;
      case 'world4_first_try':
        return this.worldProgress[4].firstTryCount;
      case 'best_streak':
        return this.bestStreak;
      case 'bonus_and_crystals':
        return this.crystals.size >= 3 ? this.bonusShardsCount : Math.min(this.bonusShardsCount, badge.target - 1);
      case 'worlds_completed':
        return this.completedWorlds.size;
      case 'master_accuracy':
        return this.completedWorlds.size >= 5 ? this.getFirstTryPercent() : 0;
      default:
        return 0;
    }
  }

  evaluateBadges() {
    const newlyUnlocked = [];
    for (const b of BADGES) {
      if (this.unlockedBadges.has(b.id)) continue;
      if (this.getBadgeProgress(b) >= b.target) {
        this.unlockedBadges.add(b.id);
        newlyUnlocked.push(b);
      }
    }
    if (newlyUnlocked.length > 0) {
      saveLocalBadges(newlyUnlocked.map((b) => b.id));
    }
    return newlyUnlocked;
  }

  buildSubmissionPayload(playerName) {
    return {
      sessionId: this.sessionId,
      playerName,
      characterId: this.characterId,
      score: this.score,
      accuracy: this.getFirstTryPercent(),
      durationSec: this.getElapsedSeconds(),
      worldsCompleted: this.completedWorlds.size,
      trace: {
        solvedCount: this.totalSolved,
        firstTryCount: this.totalFirstTryNoHint,
        bestStreak: this.bestStreak,
        crystals: [...this.crystals],
        bonusPoints: this.bonusShardPoints,
      },
    };
  }
}
