import * as THREE from 'three';

/**
 * Configuration HD-2D des 3 héros inspirés des enseignants de The École.
 * Proportions exactes calées sur 44 px = 1 unité 3D :
 * - Camille (74 px) -> 1.72 u
 * - Carl & Quitterie (88 px) -> 2.00 u
 * La hitbox physique reste 100 % identique (PHYSICS.hitboxWidth/Height).
 */
export const HERO_25D_CONFIGS = {
  camille: {
    id: 'camille',
    sheet: 'assets/characters/camille_sheet.jpg',
    keyColor: 'magenta',
    heightUnits: 1.74,
    glow: 0x62f5e6,
  },
  carl: {
    id: 'carl',
    sheet: 'assets/characters/carl_sheet.jpg',
    keyColor: 'magenta',
    heightUnits: 2.0,
    glow: 0xffc84d,
  },
  quitterie: {
    id: 'quitterie',
    sheet: 'assets/characters/quitterie_sheet.jpg',
    keyColor: 'green',
    heightUnits: 2.0,
    glow: 0xff6b7a,
  },
};

const processedCache = new Map();

function loadAndProcessSheet(cfg) {
  if (processedCache.has(cfg.id)) return processedCache.get(cfg.id);

  const promise = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const src = document.createElement('canvas');
      src.width = w;
      src.height = h;
      const ctx = src.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);

      const imgData = ctx.getImageData(0, 0, w, h);
      const d = imgData.data;
      const isMagenta = cfg.keyColor === 'magenta';

      // 1) Chroma-key propre + despill
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (isMagenta) {
          const excess = Math.min(r, b) - g;
          if (excess > 90) {
            d[i + 3] = 0;
          } else if (excess > 30) {
            d[i + 3] = Math.round(255 * (1 - (excess - 30) / 60));
            const target = Math.min(255, g + 18);
            d[i] = Math.min(r, target);
            d[i + 2] = Math.min(b, target);
          } else if (excess > 12) {
            const red = (excess - 12) * 0.7;
            d[i] = Math.max(0, Math.round(r - red));
            d[i + 2] = Math.max(0, Math.round(b - red));
          }
        } else {
          const maxRB = Math.max(r, b);
          const excess = g - maxRB;
          if (excess > 82) {
            d[i + 3] = 0;
          } else if (excess > 26) {
            d[i + 3] = Math.round(255 * (1 - (excess - 26) / 56));
            d[i + 1] = Math.min(g, maxRB + 10);
          } else if (excess > 10) {
            d[i + 1] = Math.min(g, maxRB + 8);
          }
        }
      }
      ctx.putImageData(imgData, 0, 0);

      // 2) Détection des 4 silhouettes
      const colHas = new Uint8Array(w);
      for (let x = 0; x < w; x++) {
        let count = 0;
        for (let y = 0; y < h; y++) {
          if (d[(y * w + x) * 4 + 3] > 90) {
            if (++count >= 8) { colHas[x] = 1; break; }
          }
        }
      }

      const rawSegments = [];
      let inSeg = false, segStart = 0;
      for (let x = 0; x < w; x++) {
        if (colHas[x] && !inSeg) { inSeg = true; segStart = x; }
        else if (!colHas[x] && inSeg) {
          inSeg = false;
          if (x - segStart > w * 0.06) rawSegments.push({ x0: Math.max(0, segStart - 4), x1: Math.min(w - 1, x + 4) });
        }
      }
      if (inSeg && w - segStart > w * 0.06) rawSegments.push({ x0: Math.max(0, segStart - 4), x1: w - 1 });

      const hasCleanGaps = rawSegments.length === 4;
      const segments = hasCleanGaps
        ? rawSegments
        : [0, 1, 2, 3].map((idx) => ({
            x0: Math.floor((idx * w) / 4),
            x1: Math.floor(((idx + 1) * w) / 4) - 1,
          }));

      // Nettoyage des petits fragments de cape voisine qui frôleraient la bordure entre 2 poses
      if (!hasCleanGaps) {
        const visited = new Uint8Array(w * h);
        const qx = new Int32Array(w * h);
        const qy = new Int32Array(w * h);
        for (const { x0, x1 } of segments) {
          for (const edgeX of [x0, x1]) {
            if (edgeX <= 2 || edgeX >= w - 3) continue;
            for (let y = 0; y < h; y++) {
              const pIdx = y * w + edgeX;
              if (visited[pIdx] || d[pIdx * 4 + 3] <= 40) continue;
              let head = 0, tail = 0;
              qx[tail] = edgeX; qy[tail] = y; tail++;
              visited[pIdx] = 1;
              while (head < tail) {
                const cx = qx[head], cy = qy[head]; head++;
                for (let oy = -1; oy <= 1; oy++) {
                  const ny = cy + oy;
                  if (ny < 0 || ny >= h) continue;
                  for (let ox = -1; ox <= 1; ox++) {
                    const nx = cx + ox;
                    if (nx < x0 || nx > x1) continue;
                    const nIdx = ny * w + nx;
                    if (!visited[nIdx] && d[nIdx * 4 + 3] > 40) {
                      visited[nIdx] = 1;
                      qx[tail] = nx; qy[tail] = ny; tail++;
                    }
                  }
                }
              }
              if (tail < 4500) {
                for (let k = 0; k < tail; k++) d[(qy[k] * w + qx[k]) * 4 + 3] = 0;
              }
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }

      const boxes = segments.map(({ x0, x1 }) => {
        let minX = x1, maxX = x0, minY = h, maxY = 0;
        for (let y = 0; y < h; y++) {
          for (let x = x0; x <= x1; x++) {
            if (d[(y * w + x) * 4 + 3] > 90) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        return {
          x: Math.max(0, minX - 6),
          y: Math.max(0, minY - 6),
          w: Math.min(w, maxX + 6) - Math.max(0, minX - 6),
          h: Math.min(h, maxY + 6) - Math.max(0, minY - 6),
        };
      });

      const CELL = 512;
      const idleHeight = Math.max(100, boxes[0].h);
      const maxWidth = Math.max(...boxes.map((b) => b.w));
      const baseScale = Math.min((CELL * 0.88) / idleHeight, (CELL * 0.92) / maxWidth);

      const textures = boxes.map((box, idx) => {
        const cellCanvas = document.createElement('canvas');
        cellCanvas.width = CELL;
        cellCanvas.height = CELL;
        const cCtx = cellCanvas.getContext('2d');
        const drawW = box.w * baseScale;
        const drawH = box.h * baseScale;
        const dx = (CELL - drawW) * 0.5;
        const bottomPad = idx === 3 ? 28 : 10;
        const dy = CELL - drawH - bottomPad;
        cCtx.imageSmoothingEnabled = true;
        cCtx.imageSmoothingQuality = 'high';
        cCtx.drawImage(src, box.x, box.y, box.w, box.h, dx, dy, drawW, drawH);

        const tex = new THREE.CanvasTexture(cellCanvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        tex.needsUpdate = true;
        return tex;
      });
      resolve(textures);
    };
    img.onerror = reject;
    img.src = cfg.sheet;
  });

  processedCache.set(cfg.id, promise);
  return promise;
}

/**
 * Crée un héros HD-2D dans Three.js avec ses auras de pouvoirs (Bouclier, Ailes du temps).
 */
export function createHero25D(heroId = 'camille') {
  const cfg = HERO_25D_CONFIGS[heroId] || HERO_25D_CONFIGS.camille;
  const root = new THREE.Group();
  const spritePivot = new THREE.Group();
  root.add(spritePivot);

  const planeSize = cfg.heightUnits * 1.15;
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.24,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.04,
    emissive: new THREE.Color(0x28363c),
    emissiveIntensity: 0.32,
  });

  const spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(planeSize, planeSize), mat);
  spriteMesh.position.y = planeSize * 0.5 - 0.04;
  spriteMesh.castShadow = true;
  spritePivot.add(spriteMesh);

  // Lumière locale d'artefact magique
  const heroLight = new THREE.PointLight(cfg.glow, 2.0, 7.0);
  heroLight.position.set(0.45, 1.1, 0.85);
  root.add(heroLight);

  // Aura Bouclier temporel (bulle turquoise translucide)
  const shieldMesh = new THREE.Mesh(
    new THREE.SphereGeometry(cfg.heightUnits * 0.68, 20, 16),
    new THREE.MeshBasicMaterial({
      color: 0x5cb8b2,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    })
  );
  shieldMesh.position.y = cfg.heightUnits * 0.52;
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Aura Ailes du temps (anneau doré lumineux autour des pieds/dos)
  const wingsRing = new THREE.Mesh(
    new THREE.TorusGeometry(cfg.heightUnits * 0.45, 0.035, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4b233, transparent: true, opacity: 0.78 })
  );
  wingsRing.position.set(0, cfg.heightUnits * 0.55, -0.18);
  wingsRing.visible = false;
  root.add(wingsRing);

  let frames = null;
  let currentIdx = -1;
  let flipAngle = 0;

  loadAndProcessSheet(cfg).then((textures) => {
    frames = textures;
    mat.map = frames[0];
    mat.emissiveMap = frames[0];
    mat.emissive = new THREE.Color(0xffffff);
    mat.emissiveIntensity = 0.22;
    mat.needsUpdate = true;
    currentIdx = 0;
  }).catch(() => {});

  // Précharger les autres héros discrètement
  Object.values(HERO_25D_CONFIGS).forEach((other) => {
    if (other.id !== cfg.id) loadAndProcessSheet(other).catch(() => {});
  });

  return {
    root,
    config: cfg,
    update(t, player, activePowers, squashY = 1) {
      const speed = Math.abs(player.vx);
      const onGround = player.grounded;

      if (frames) {
        let nextIdx = 0;
        if (!onGround) {
          nextIdx = 3;
        } else if (speed > 28) {
          const rate = speed > 280 ? 9.5 : 7.4;
          nextIdx = Math.floor(t * rate) % 2 === 0 ? 1 : 2;
        }
        if (nextIdx !== currentIdx) {
          currentIdx = nextIdx;
          mat.map = frames[nextIdx];
          mat.emissiveMap = frames[nextIdx];
          mat.needsUpdate = true;
        }
      }

      // Retournement 3D fluide
      const targetFlip = player.facing >= 0 ? 0 : Math.PI;
      flipAngle = THREE.MathUtils.lerp(flipAngle, targetFlip, 0.25);
      spritePivot.rotation.y = flipAngle;

      // Squash & stretch + respiration + léger rebond de course
      const invSquash = 1 / Math.sqrt(squashY);
      const breathe = onGround && speed <= 28 ? 1 + Math.sin(t * 2.6) * 0.015 : 1;
      const runBob = onGround && speed > 28 ? Math.abs(Math.sin(t * 15.0)) * 0.05 : 0;
      const celebrateHop = player.state === 'celebrate' || player.state === 'victory'
        ? Math.abs(Math.sin(t * 10)) * 0.16
        : 0;

      spritePivot.scale.set(invSquash, squashY * breathe, 1);
      spritePivot.position.y = runBob + celebrateHop;
      spritePivot.rotation.z = THREE.MathUtils.lerp(
        spritePivot.rotation.z,
        onGround && speed > 40 ? -player.facing * 0.045 : 0,
        0.16
      );

      // Clignotement doux pendant l'invulnérabilité après un obstacle
      spriteMesh.visible = player.invulnTimer <= 0 || Math.floor(t * 14) % 2 === 0;
      heroLight.position.x = player.facing * 0.5;

      // Pouvoirs magiques visibles en 3D
      shieldMesh.visible = (activePowers?.shieldTimer || 0) > 0;
      if (shieldMesh.visible) {
        shieldMesh.rotation.y = t * 1.4;
        shieldMesh.rotation.x = t * 0.7;
      }

      wingsRing.visible = (activePowers?.wingsTimer || 0) > 0;
      if (wingsRing.visible) {
        wingsRing.rotation.z = t * 2.4;
        wingsRing.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
      }
    },
    dispose() {
      spriteMesh.geometry.dispose();
      mat.dispose();
      shieldMesh.geometry.dispose();
      shieldMesh.material.dispose();
      wingsRing.geometry.dispose();
      wingsRing.material.dispose();
    },
  };
}
