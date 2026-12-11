import * as THREE from 'three';

function makeCanvas(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return { canvas, ctx: canvas.getContext('2d') };
}

function toTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const texCache = new Map();
function cached(key, fn) {
  if (!texCache.has(key)) texCache.set(key, fn());
  return texCache.get(key);
}

/**
 * Palettes thématiques 2.5D pour le Tutoriel et les 5 Mondes d'Imparfait Quest.
 */
export const BIOME_CONFIGS = {
  tutorial: {
    id: 'tutorial',
    bgHex: 0x091c26,
    fogHex: 0x0f2d38,
    fogDensity: 0.013,
    hemiSky: 0xa4f5eb,
    hemiGround: 0x163326,
    keyColor: 0xfff2cf,
    rimColor: 0x5cb8b2,
    rayColors: [0x5ff5e8, 0x8ef7a2],
    waterDeep: 0x0d4452,
    waterMid: 0x1b7582,
    waterHi: 0x8af7ee,
    mistHex: 0x164a56,
    cliffPalette: ['#29433d', '#1d3230', '#111f23'],
    topPalette: ['#1b5742', '#2f855c', '#44a36a'],
    accentHex: 0x5cb8b2,
    particleHex: 0xffe896,
    hasWaterfall: true,
    hasTrees: true,
    hasLeaves: true,
  },
  1: {
    id: 1,
    bgHex: 0x071922,
    fogHex: 0x0b2530,
    fogDensity: 0.013,
    hemiSky: 0x98f5eb,
    hemiGround: 0x112a20,
    keyColor: 0xfff0cc,
    rimColor: 0x4bf0e2,
    rayColors: [0x5ff5e8, 0x7df7a6],
    waterDeep: 0x0c3d4c,
    waterMid: 0x186c7a,
    waterHi: 0x7ff5ec,
    mistHex: 0x164956,
    cliffPalette: ['#273d39', '#1d3130', '#101d21'],
    topPalette: ['#194f3d', '#2b7a54', '#3b965f'],
    accentHex: 0x5cb8b2,
    particleHex: 0xffe896,
    hasWaterfall: true,
    hasTrees: true,
    hasLeaves: true,
  },
  2: {
    id: 2,
    bgHex: 0x070f21,
    fogHex: 0x0d1b38,
    fogDensity: 0.014,
    hemiSky: 0x82c9f5,
    hemiGround: 0x0e1830,
    keyColor: 0xdbeeff,
    rimColor: 0x4ca6ff,
    rayColors: [0x4ca6ff, 0x6ce8f5],
    waterDeep: 0x091f42,
    waterMid: 0x164c82,
    waterHi: 0x80e5ff,
    mistHex: 0x112b54,
    cliffPalette: ['#212e4a', '#16213b', '#0d1428'],
    topPalette: ['#2a527a', '#3d79a8', '#5cb8d9'],
    accentHex: 0x68a2b8,
    particleHex: 0x8be9ff,
    hasWaterfall: true,
    hasCrystals: true,
  },
  3: {
    id: 3,
    bgHex: 0x140b1e,
    fogHex: 0x221232,
    fogDensity: 0.014,
    hemiSky: 0xf7b0bc,
    hemiGround: 0x1d1129,
    keyColor: 0xffe1c4,
    rimColor: 0xf05662,
    rayColors: [0xf06875, 0xffa86b],
    waterDeep: 0x210f2c,
    waterMid: 0x3b1b47,
    waterHi: 0xff8a7a,
    mistHex: 0x2b153b,
    cliffPalette: ['#3b2a47', '#2b1e36', '#1a1124'],
    topPalette: ['#5c2839', '#7d3449', '#a64155'],
    accentHex: 0xf05662,
    particleHex: 0xffb38a,
    hasTorches: true,
  },
  4: {
    id: 4,
    bgHex: 0x131d36,
    fogHex: 0x1e2e52,
    fogDensity: 0.011,
    hemiSky: 0xffe5b8,
    hemiGround: 0x222d4a,
    keyColor: 0xfff3d4,
    rimColor: 0xf4b233,
    rayColors: [0xffd87a, 0x8ee2f5],
    waterDeep: 0x163159,
    waterMid: 0x2c568a,
    waterHi: 0xffe3a3,
    mistHex: 0x253e6b,
    cliffPalette: ['#4a536e', '#363f59', '#222a40'],
    topPalette: ['#cfc2a5', '#e5dac0', '#f5eedc'],
    accentHex: 0xf4b233,
    particleHex: 0xffe8a3,
    hasClouds: true,
  },
  5: {
    id: 5,
    bgHex: 0x17100c,
    fogHex: 0x291a10,
    fogDensity: 0.013,
    hemiSky: 0xffd796,
    hemiGround: 0x29190f,
    keyColor: 0xffdf9e,
    rimColor: 0xff7f41,
    rayColors: [0xffc966, 0xff8e47],
    waterDeep: 0x29180d,
    waterMid: 0x523117,
    waterHi: 0xffcb66,
    mistHex: 0x382112,
    cliffPalette: ['#453323', '#332418', '#1f150e'],
    topPalette: ['#7d582b', '#a87738', '#d9a148'],
    accentHex: 0xff7f41,
    particleHex: 0xffd273,
    hasClockGears: true,
  },
};

/**
 * Texture de surface supérieure thématique (mousse forestière, cristal de grotte, pierre château, marbre cité, laiton horloge).
 */
export function getTopSurfaceTextures(worldId) {
  return cached(`top_${worldId}`, () => {
    const cfg = BIOME_CONFIGS[worldId] || BIOME_CONFIGS[1];
    const { canvas, ctx } = makeCanvas(512);
    const { canvas: bCan, ctx: bCtx } = makeCanvas(512);

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, cfg.topPalette[0]);
    grad.addColorStop(0.5, cfg.topPalette[1]);
    grad.addColorStop(1, cfg.topPalette[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    if (worldId === 'tutorial' || worldId === 1) {
      // Mousse forestière peinte & touches de soleil
      for (let i = 0; i < 24; i++) {
        const x = Math.random() * 512, y = Math.random() * 512, r = 35 + Math.random() * 60;
        const rg = ctx.createRadialGradient(x, y, 4, x, y, r);
        rg.addColorStop(0, 'rgba(147, 201, 14, 0.22)');
        rg.addColorStop(1, 'rgba(147, 201, 14, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      const pal = ['#164335', '#21634a', '#2e8058', '#429e65', '#64ba63', '#8fd14f', '#4db0a3'];
      for (let i = 0; i < 1600; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        const w = 5 + Math.random() * 14, h = 2.5 + Math.random() * 6;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((Math.random() - 0.5) * 1.4);
        ctx.fillStyle = pal[Math.floor(Math.random() * pal.length)];
        ctx.globalAlpha = 0.3 + Math.random() * 0.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        bCtx.fillStyle = Math.random() > 0.5 ? '#b8b8b8' : '#505050';
        bCtx.globalAlpha = 0.25;
        bCtx.beginPath();
        bCtx.arc(x, y, h, 0, Math.PI * 2);
        bCtx.fill();
      }
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = Math.random() > 0.35 ? '#aefcf2' : '#ffe599';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(Math.random() * 512, Math.random() * 512, 2.2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (worldId === 2) {
      // Facettes minérales & reflets saphir
      for (let i = 0; i < 120; i++) {
        const x = Math.random() * 512, y = Math.random() * 512;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 232, 255, 0.25)' : 'rgba(20, 45, 85, 0.32)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 28 + Math.random() * 30, y + 10);
        ctx.lineTo(x + 12, y + 32 + Math.random() * 24);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(155, 240, 255, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 20; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * 512, Math.random() * 512);
        ctx.lineTo(Math.random() * 512, Math.random() * 512);
        ctx.stroke();
      }
    } else if (worldId === 4) {
      // Dalles de marbre doré veiné
      ctx.strokeStyle = 'rgba(196, 152, 68, 0.5)';
      ctx.lineWidth = 4;
      for (let x = 0; x < 512; x += 128) {
        for (let y = 0; y < 512; y += 128) {
          ctx.strokeRect(x + 4, y + 4, 120, 120);
        }
      }
      ctx.strokeStyle = 'rgba(160, 145, 118, 0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 30; i++) {
        let vx = Math.random() * 512, vy = Math.random() * 512;
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.bezierCurveTo(vx + 60, vy + 20, vx + 90, vy - 25, vx + 150, vy + 12);
        ctx.stroke();
      }
    } else if (worldId === 5) {
      // Plaques de laiton gravées et rivets d'horlogerie
      ctx.strokeStyle = 'rgba(55, 34, 14, 0.65)';
      ctx.lineWidth = 5;
      for (let x = 0; x < 512; x += 128) {
        for (let y = 0; y < 512; y += 128) {
          ctx.strokeRect(x + 3, y + 3, 122, 122);
          ctx.fillStyle = '#ffe08a';
          for (const [rx, ry] of [[x + 16, y + 16], [x + 112, y + 16], [x + 16, y + 112], [x + 112, y + 112]]) {
            ctx.beginPath();
            ctx.arc(rx, ry, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    } else {
      // Pierre de château et tapis rubis bordé d'or
      ctx.strokeStyle = 'rgba(244, 178, 51, 0.55)';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 20, 496, 472);
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255, 220, 200, 0.08)' : 'rgba(20, 8, 22, 0.16)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 12, 12);
      }
    }

    return {
      map: toTexture(canvas, 2, 1, true),
      bumpMap: toTexture(bCan, 2, 1, false),
    };
  });
}

/**
 * Texture de falaise / mur rocheux / pierre taillée peinte pour chaque monde.
 */
export function getCliffTextures(worldId) {
  return cached(`cliff_${worldId}`, () => {
    const cfg = BIOME_CONFIGS[worldId] || BIOME_CONFIGS[1];
    const { canvas, ctx } = makeCanvas(512);
    const { canvas: bCan, ctx: bCtx } = makeCanvas(512);

    const bg = ctx.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, cfg.cliffPalette[0]);
    bg.addColorStop(0.5, cfg.cliffPalette[1]);
    bg.addColorStop(1, cfg.cliffPalette[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, 512, 512);

    const isMasonry = worldId === 3 || worldId === 4 || worldId === 5;
    const rows = isMasonry ? 6 : 7;
    const baseCol = new THREE.Color(cfg.cliffPalette[0]);

    for (let row = 0; row < rows; row++) {
      const yBase = row * (512 / rows);
      const cols = isMasonry ? 4 : 4 + (row % 2);
      for (let col = 0; col <= cols; col++) {
        const bw = 512 / cols + (isMasonry ? 0 : (Math.random() - 0.5) * 26);
        const bh = 512 / rows + (isMasonry ? 0 : (Math.random() - 0.5) * 12);
        const x = col * (512 / cols) - (row % 2) * (isMasonry ? 64 : 32);
        const y = yBase;

        const shade = 0.72 + (1 - row / (rows + 1.5)) * 0.35 + (Math.random() - 0.5) * 0.14;
        const r = Math.min(255, Math.round(baseCol.r * 255 * shade));
        const g = Math.min(255, Math.round(baseCol.g * 255 * shade));
        const b = Math.min(255, Math.round(baseCol.b * 255 * shade));

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, bw - 5, bh - 5, isMasonry ? 8 : 16);
        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();

        const hi = ctx.createLinearGradient(x, y, x, y + bh);
        hi.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
        hi.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
        hi.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
        ctx.fillStyle = hi;
        ctx.fill();

        ctx.strokeStyle = 'rgba(8, 14, 22, 0.72)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.restore();

        const bv = 130 + Math.floor(Math.random() * 70);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.beginPath();
        bCtx.roundRect(x + 4, y + 4, bw - 9, bh - 9, isMasonry ? 6 : 14);
        bCtx.fill();
      }
    }

    if (worldId === 'tutorial' || worldId === 1) {
      // Mousse tombante en haut des falaises forestières
      for (let i = 0; i < 42; i++) {
        const mx = Math.random() * 512, len = 34 + Math.random() * 95;
        const mg = ctx.createLinearGradient(mx, 0, mx, len);
        mg.addColorStop(0, 'rgba(59, 148, 94, 0.9)');
        mg.addColorStop(0.6, 'rgba(38, 108, 74, 0.55)');
        mg.addColorStop(1, 'rgba(26, 74, 54, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, len * 0.4, 12 + Math.random() * 16, len * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (worldId === 5) {
      // Engrenages gravés dans le bronze de la Grande Horloge
      ctx.strokeStyle = 'rgba(244, 178, 51, 0.34)';
      ctx.lineWidth = 5;
      for (const [gx, gy, gr] of [[128, 220, 62], [384, 300, 74]]) {
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx, gy, gr * 0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    return {
      map: toTexture(canvas, 2, 1, true),
      bumpMap: toTexture(bCan, 2, 1, false),
    };
  });
}

export function getWoodPlankTextures() {
  return cached('wood_planks', () => {
    const { canvas, ctx } = makeCanvas(512);
    const { canvas: bCan, ctx: bCtx } = makeCanvas(512);
    ctx.fillStyle = '#5f3e27';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 240; i++) {
      const y = Math.random() * 512;
      ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(138, 94, 56, 0.36)' : 'rgba(38, 22, 12, 0.38)';
      ctx.lineWidth = 1.5 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 18, 340, y + (Math.random() - 0.5) * 18, 512, y);
      ctx.stroke();
    }
    for (const nx of [42, 470]) {
      for (const ny of [90, 256, 422]) {
        ctx.fillStyle = '#dfa34e';
        ctx.beginPath();
        ctx.arc(nx, ny, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#332014';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    return {
      map: toTexture(canvas, 1, 1, true),
      bumpMap: toTexture(bCan, 1, 1, false),
    };
  });
}

export function createRiverMaterial(cfg) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color(cfg.waterDeep) },
      uMid: { value: new THREE.Color(cfg.waterMid) },
      uHighlight: { value: new THREE.Color(cfg.waterHi) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uHighlight;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * vec2(44.0, 14.0);
        float w1 = sin(p.x * 1.4 + uTime * 1.2 + sin(p.y * 2.1 - uTime * 0.8));
        float w2 = cos(p.x * 2.3 - uTime * 0.9 + p.y * 1.7);
        float ripple = (w1 + w2) * 0.25 + 0.5;
        float shimmer = smoothstep(0.76, 0.96, ripple);
        vec3 col = mix(uDeep, uMid, smoothstep(0.15, 0.85, ripple));
        col = mix(col, uHighlight, shimmer * 0.42);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function createWaterfallMaterial(colorDeep = 0x168a96, colorGlow = 0x69fff4) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColorDeep: { value: new THREE.Color(colorDeep) },
      uColorGlow: { value: new THREE.Color(colorGlow) },
      uColorFoam: { value: new THREE.Color(0xe6ffff) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorDeep;
      uniform vec3 uColorGlow;
      uniform vec3 uColorFoam;
      varying vec2 vUv;
      float wave(vec2 p) { return sin(p.x * 14.0 + sin(p.y * 5.0)) * 0.5 + 0.5; }
      void main() {
        vec2 uv1 = vec2(vUv.x, vUv.y + uTime * 0.85);
        vec2 uv2 = vec2(vUv.x * 1.7 + 0.3, vUv.y + uTime * 1.35);
        float s1 = wave(uv1 * vec2(1.4, 2.2));
        float s2 = wave(uv2 * vec2(2.2, 3.0));
        float streaks = smoothstep(0.45, 0.92, s1 * 0.65 + s2 * 0.55);
        float edgeFoam = smoothstep(0.16, 0.0, vUv.y) * 0.85 + smoothstep(0.84, 1.0, vUv.y) * 0.6;
        vec3 col = mix(uColorDeep, uColorGlow, 0.45 + streaks * 0.55);
        col = mix(col, uColorFoam, clamp(streaks * 0.48 + edgeFoam, 0.0, 1.0));
        float sideFade = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
        float alpha = (0.55 + streaks * 0.22 + edgeFoam * 0.16) * sideFade;
        gl_FragColor = vec4(col * 0.88, clamp(alpha, 0.0, 0.8));
      }
    `,
  });
}

export function createGodRayMaterial(colorHex = 0x5ef0e0, intensity = 0.18) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        float horiz = pow(sin(vUv.x * 3.14159), 1.8);
        float vert = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(vUv.x * 9.0 + uTime * 0.7) * cos(vUv.y * 4.0 - uTime * 0.4);
        gl_FragColor = vec4(uColor, horiz * vert * shimmer * uIntensity);
      }
    `,
  });
}
