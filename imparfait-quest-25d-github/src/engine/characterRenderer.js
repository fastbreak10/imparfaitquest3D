/**
 * Moteur de rendu et d'animation des 3 héros (Camille, Carl, Quitterie).
 * Style cartoon semi-réaliste contemporain avec proportions fidèles :
 * - Camille visiblement plus petite (scale 0.88)
 * - Carl et Quitterie exactement de la même taille (scale 1.0)
 * - Animations fluides : repos, respiration, clignement des yeux, marche, course, saut,
 *   atterrissage, interaction, ouverture de coffre, activation de pouvoir, objet magique,
 *   réussite, erreur, célébration, victoire + mouvements secondaires (cheveux, cape, veste).
 */

import { CHARACTERS } from '../config/characters.js';

export function drawHeroCharacter(ctx, {
  characterId,
  x,
  y,
  facing = 1,
  state = 'idle',
  time = 0,
  animTimer = 0,
  vx = 0,
  vy = 0,
  shieldActive = false,
  wingsActive = false,
  scaleOverride = null,
}) {
  const char = CHARACTERS[characterId] || CHARACTERS.camille;
  const app = char.appearance;
  const s = scaleOverride ?? char.visualScale;

  ctx.save();
  ctx.translate(x, y);

  // Ombre au sol douce (proportionnelle)
  ctx.save();
  ctx.fillStyle = 'rgba(10, 16, 34, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 18 * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Aura du Bouclier temporel (si actif)
  if (shieldActive) {
    ctx.save();
    const pulse = 1 + Math.sin(time * 5) * 0.05;
    const grad = ctx.createRadialGradient(0, -42 * s, 12 * s, 0, -42 * s, 46 * s * pulse);
    grad.addColorStop(0, 'rgba(92, 184, 178, 0.04)');
    grad.addColorStop(0.75, 'rgba(92, 184, 178, 0.22)');
    grad.addColorStop(1, 'rgba(92, 184, 178, 0.55)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -42 * s, 46 * s * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5CB8B2';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
  }

  // Direction horizontale
  ctx.scale(facing * s, s);

  // Respiration et cycle d'animation
  const breathe = Math.sin(time * 3.1) * 1.3;
  const isMoving = state === 'walk' || state === 'run';
  const speedFreq = state === 'run' ? 14 : 9.5;
  const stride = isMoving ? Math.sin(time * speedFreq) : 0;
  const bounce = isMoving ? Math.abs(Math.cos(time * speedFreq)) * -3.5 : 0;

  let bodyTilt = 0;
  let squashX = 1;
  let squashY = 1;
  let armRaise = 0;

  if (state === 'run') bodyTilt = 0.1;
  if (state === 'walk') bodyTilt = 0.04;
  if (state === 'jump') {
    squashX = 0.94;
    squashY = 1.07;
    armRaise = -0.35;
  } else if (state === 'land') {
    squashX = 1.1;
    squashY = 0.9;
  } else if (state === 'celebrate' || state === 'victory' || state === 'success') {
    armRaise = -1.15 - Math.sin(time * 10) * 0.18;
    ctx.translate(0, -Math.abs(Math.sin(time * 7)) * 6);
  } else if (state === 'interact' || state === 'openChest' || state === 'castPower' || state === 'useObject') {
    armRaise = -0.75;
    bodyTilt = 0.08;
  } else if (state === 'error') {
    bodyTilt = -0.07 + Math.sin(animTimer * 28) * 0.05;
  }

  ctx.translate(0, bounce);
  ctx.scale(squashX, squashY);
  ctx.rotate(bodyTilt);

  // Ailes du temps (si actives)
  if (wingsActive) {
    drawWingsOfTime(ctx, time);
  }

  // Mouvement secondaire (vent / vitesse)
  const flutter = Math.sin(time * 5.2) * 2.5 - Math.min(Math.abs(vx) * 0.025, 8);

  // --- Cheveux arrière (Camille longs sous les épaules / Quitterie bouclés ne dépassant pas les épaules) ---
  if (app.hairStyle === 'long_center_part') {
    ctx.fillStyle = app.hairColor;
    ctx.beginPath();
    ctx.moveTo(-12, -74 + breathe);
    ctx.quadraticCurveTo(-18 + flutter * 0.4, -52, -16 + flutter * 0.7, -34); // Sous les épaules !
    ctx.quadraticCurveTo(-4, -30, 8 + flutter * 0.5, -36);
    ctx.quadraticCurveTo(15, -52, 11, -74 + breathe);
    ctx.closePath();
    ctx.fill();
  } else if (app.hairStyle === 'curly_shoulder') {
    // Boucles volumineuses et souples s'arrêtant AU NIVEAU DES ÉPAULES (y = -58 environ, jamais plus bas !)
    ctx.fillStyle = app.hairColor;
    const curls = [
      [-13, -76, 8], [-16, -67, 7.5], [-13, -59, 6.8],
      [11, -75, 7.5], [14, -66, 7], [11, -59, 6.2],
    ];
    for (const [cx, cy, r] of curls) {
      ctx.beginPath();
      ctx.arc(cx + flutter * 0.15, cy + breathe, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Cape légère de Quitterie (derrière le corps) ---
  if (characterId === 'quitterie') {
    ctx.fillStyle = char.colorDeep;
    ctx.beginPath();
    ctx.moveTo(-9, -58 + breathe);
    ctx.quadraticCurveTo(-20 + flutter, -34, -18 + flutter * 1.2, -14);
    ctx.lineTo(4 + flutter * 0.5, -16);
    ctx.lineTo(6, -58 + breathe);
    ctx.closePath();
    ctx.fill();
  }

  // --- Jambes & Bottines ---
  const legAngleL = state === 'jump' ? 0.35 : stride * 0.52;
  const legAngleR = state === 'jump' ? -0.25 : -stride * 0.52;
  drawLeg(ctx, -5, -28, legAngleL, app.pantsColor, app.bootColor);
  drawLeg(ctx, 5, -28, legAngleR, app.pantsColor, app.bootColor);

  // --- Bras arrière ---
  drawArm(ctx, -9, -55 + breathe, -stride * 0.45 + armRaise * 0.3, app.coatColor, app.skin, false, null);

  // --- Torse & Veste officielle ---
  ctx.save();
  ctx.translate(0, breathe);

  // Chemise / tunique intérieure
  ctx.fillStyle = characterId === 'carl' ? '#FAF6EE' : app.pantsColor;
  ctx.beginPath();
  ctx.roundRect(-10, -58, 20, 31, 6);
  ctx.fill();

  // Gilet bleu nuit pour Carl
  if (characterId === 'carl') {
    ctx.fillStyle = '#162340';
    ctx.beginPath();
    ctx.roundRect(-8, -55, 16, 26, 4);
    ctx.fill();
    // Petit rouleau de plan dans la poche
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(6, -42, 4, 10);
  }

  // Veste / Manteau coloré aux couleurs institutionnelles
  ctx.fillStyle = app.coatColor;
  ctx.beginPath();
  ctx.moveTo(-12, -57);
  ctx.lineTo(-4, -57);
  ctx.lineTo(-3, -29);
  ctx.lineTo(-14 + flutter * 0.3, -22);
  ctx.quadraticCurveTo(-15, -40, -12, -57);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(4, -57);
  ctx.lineTo(12, -57);
  ctx.quadraticCurveTo(15, -40, 14 + flutter * 0.2, -22);
  ctx.lineTo(3, -29);
  ctx.closePath();
  ctx.fill();

  // Lisérés / ornements
  ctx.strokeStyle = app.coatTrim;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-3.5, -56);
  ctx.lineTo(-3.5, -29);
  ctx.moveTo(3.5, -56);
  ctx.lineTo(3.5, -29);
  ctx.stroke();

  // Ceinture & sacoches / outils / sablier
  ctx.fillStyle = characterId === 'quitterie' ? '#243252' : '#5C3B28';
  ctx.fillRect(-11, -34, 22, 4.5);
  ctx.fillStyle = app.coatTrim;
  ctx.beginPath();
  ctx.arc(0, -31.8, 3, 0, Math.PI * 2);
  ctx.fill();

  if (characterId === 'camille') {
    // Petites sacoches d'exploratrice
    ctx.fillStyle = '#6E4730';
    ctx.beginPath();
    ctx.roundRect(-13, -33, 6, 7, 1.5);
    ctx.roundRect(7, -33, 6, 7, 1.5);
    ctx.fill();
  } else if (characterId === 'carl') {
    // Petits engrenages dorés sur la veste
    ctx.fillStyle = '#F4B233';
    ctx.beginPath();
    ctx.arc(7, -49, 2.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FAF6EE';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fill();
  }

  ctx.restore();

  // --- Tête & Visage expressif ---
  ctx.save();
  ctx.translate(0, -68 + breathe);

  // Cou
  ctx.fillStyle = app.skinShadow;
  ctx.fillRect(-3.5, 4, 7, 9);

  // Visage (ovale fin pour Camille, doux pour Carl, légèrement allongé pour Quitterie)
  const faceW = characterId === 'carl' ? 12.2 : 11;
  const faceH = characterId === 'quitterie' ? 13.8 : 12.6;
  ctx.fillStyle = app.skin;
  ctx.beginPath();
  ctx.ellipse(0, -3, faceW, faceH, 0, 0, Math.PI * 2);
  ctx.fill();

  // Petites boucles d'oreilles dorées de Camille
  if (app.hasGoldEarrings) {
    ctx.fillStyle = '#F4B233';
    ctx.beginPath();
    ctx.arc(-10.5, 1, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Yeux + clignement naturel
  const blinkPhase = time % 4.3;
  const isBlinking = blinkPhase > 4.14;
  drawEyes(ctx, app.eyeColor, isBlinking, characterId === 'camille' ? 1.15 : 1.0);

  // Sourcils expressifs
  ctx.strokeStyle = characterId === 'quitterie' ? '#A88948' : app.hairColor;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-6, -8.5);
  ctx.quadraticCurveTo(-3, -10.5, -0.5, -8.8);
  ctx.moveTo(2.5, -8.8);
  ctx.quadraticCurveTo(5.5, -10.5, 8.2, -8.5);
  ctx.stroke();

  // Lunettes fines et arrondies de Carl
  if (app.hasGlasses) {
    ctx.strokeStyle = '#242936';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-3.5, -4, 4.1, 0, Math.PI * 2);
    ctx.moveTo(0.6, -4.2);
    ctx.lineTo(1.7, -4.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5.8, -4, 4.1, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Barbe et moustache châtain aux nuances rousses de Carl
  if (app.hasBeard) {
    ctx.fillStyle = app.beardColor;
    ctx.beginPath();
    ctx.moveTo(-10.5, -0.5);
    ctx.quadraticCurveTo(-10.5, 10.5, 0.5, 11.5);
    ctx.quadraticCurveTo(10.8, 10.5, 10.5, -0.5);
    ctx.quadraticCurveTo(6, 3.2, 1, 2.2);
    ctx.quadraticCurveTo(-5, 3.2, -10.5, -0.5);
    ctx.fill();

    // Moustache
    ctx.beginPath();
    ctx.moveTo(-5.5, 2.4);
    ctx.quadraticCurveTo(0.5, 0.2, 6.8, 2.4);
    ctx.quadraticCurveTo(0.5, 3.8, -5.5, 2.4);
    ctx.fill();
  }

  // Sourire (adapté à l'état : heureux, concentré, surpris)
  ctx.strokeStyle = state === 'error' ? '#8A4848' : '#7A3E36';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (state === 'error') {
    ctx.arc(1.2, 5.2, 2.6, Math.PI, 0);
  } else if (characterId === 'carl') {
    // Sourire large et chaleureux visible dans la barbe
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(1.2, 3.5, 4.2, 0.1, Math.PI - 0.1);
    ctx.fill();
  } else {
    ctx.arc(1.2, 3.2, 3.6, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }

  // Coiffure avant (respect strict des 3 coupes)
  ctx.fillStyle = app.hairColor;
  if (app.hairStyle === 'long_center_part') {
    // Cheveux lisses raie centrale
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-13, -17, 0, -17);
    ctx.quadraticCurveTo(13, -17, 12, -4);
    ctx.quadraticCurveTo(7, -11, 0, -12.5);
    ctx.quadraticCurveTo(-7, -11, -12, -4);
    ctx.fill();
  } else if (app.hairStyle === 'short_side_part') {
    // Cheveux courts coiffés sur le côté avec léger volume sur le dessus
    ctx.beginPath();
    ctx.moveTo(-12.5, -3);
    ctx.quadraticCurveTo(-14, -18, 1, -19.5);
    ctx.quadraticCurveTo(12.5, -18, 11.5, -6);
    ctx.quadraticCurveTo(5, -12, -5, -11);
    ctx.quadraticCurveTo(-10, -10, -12.5, -3);
    ctx.fill();
    // Mèche volumineuse sur le dessus
    ctx.fillStyle = app.hairHighlight;
    ctx.beginPath();
    ctx.ellipse(1, -15.5, 7, 3, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (app.hairStyle === 'curly_shoulder') {
    // Couronne de boucles blondes lumineuses
    const topCurls = [
      [-9, -12, 5.8], [-3, -15, 6.2], [4, -15, 6], [9.5, -11, 5.4],
    ];
    for (const [cx, cy, r] of topCurls) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = app.hairHighlight;
    ctx.beginPath();
    ctx.arc(-2, -16, 3.2, 0, Math.PI * 2);
    ctx.arc(5, -14.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // fin tête

  // --- Bras avant + Objet magique emblématique ---
  const frontArmAngle =
    state === 'castPower' || state === 'useObject' || state === 'celebrate' || state === 'victory'
      ? -1.1 + Math.sin(time * 8) * 0.12
      : stride * 0.45 + armRaise * 0.7;

  drawArm(ctx, 8, -55 + breathe, frontArmAngle, app.coatColor, app.skin, true, {
    type: app.objectType,
    glowColor: char.magicObject.glowColor,
    time,
    active: state === 'castPower' || state === 'useObject' || state === 'interact' || state === 'victory',
  });

  ctx.restore();
}

function drawLeg(ctx, ox, oy, angle, pantsColor, bootColor) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = pantsColor;
  ctx.beginPath();
  ctx.roundRect(-4.2, 0, 8.4, 18, 3);
  ctx.fill();

  // Bottine
  ctx.fillStyle = bootColor;
  ctx.beginPath();
  ctx.roundRect(-4.5, 16, 10.5, 11, 3.5);
  ctx.fill();
  ctx.restore();
}

function drawArm(ctx, ox, oy, angle, coatColor, skinColor, isFront, magicObj) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);
  ctx.fillStyle = coatColor;
  ctx.beginPath();
  ctx.roundRect(-3.6, 0, 7.2, 18, 3.2);
  ctx.fill();

  // Main
  ctx.fillStyle = skinColor;
  ctx.beginPath();
  ctx.arc(0, 20, 3.8, 0, Math.PI * 2);
  ctx.fill();

  if (isFront && magicObj) {
    drawMagicObject(ctx, 2, 22, magicObj);
  }
  ctx.restore();
}

function drawMagicObject(ctx, x, y, { type, glowColor, time, active }) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = active ? 1.35 + Math.sin(time * 9) * 0.2 : 0.9 + Math.sin(time * 4) * 0.12;

  ctx.shadowColor = glowColor;
  ctx.shadowBlur = active ? 16 : 8;

  if (type === 'compass') {
    // Boussole temporelle dorée & teal de Camille
    ctx.fillStyle = '#F4B233';
    ctx.beginPath();
    ctx.arc(0, 0, 6 * pulse * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5CB8B2';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8 * pulse * 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === 'architect_compass') {
    // Compas d'architecte enchanté de Carl
    ctx.strokeStyle = '#F4B233';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(-4.5, 6);
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 6);
    ctx.stroke();
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(0, -6, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cristal enchanté des souvenirs de Quitterie
    ctx.fillStyle = '#F05662';
    ctx.beginPath();
    ctx.moveTo(0, -8 * pulse);
    ctx.lineTo(5 * pulse, 0);
    ctx.lineTo(0, 8 * pulse);
    ctx.lineTo(-5 * pulse, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FAF6EE';
    ctx.beginPath();
    ctx.arc(-1, -2, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEyes(ctx, eyeColor, isBlinking, sizeMult = 1) {
  const positions = [-3.5, 5.8];
  for (const ex of positions) {
    if (isBlinking) {
      ctx.strokeStyle = '#2B1F1B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 2.6, -4);
      ctx.lineTo(ex + 2.6, -4);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, -4, 2.8 * sizeMult, 3.1 * sizeMult, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex + 0.5, -4, 1.8 * sizeMult, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0F1524';
      ctx.beginPath();
      ctx.arc(ex + 0.6, -4, 0.9 * sizeMult, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.1, -4.8, 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWingsOfTime(ctx, time) {
  ctx.save();
  const flap = Math.sin(time * 12) * 0.28;
  ctx.fillStyle = 'rgba(244, 178, 51, 0.72)';
  ctx.strokeStyle = '#FAF6EE';
  ctx.lineWidth = 1.4;
  ctx.shadowColor = '#F4B233';
  ctx.shadowBlur = 10;

  ctx.save();
  ctx.translate(-8, -50);
  ctx.rotate(-0.4 + flap);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-24, -18, -32, -4);
  ctx.quadraticCurveTo(-18, 8, 0, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
