import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  BIOME_CONFIGS,
  getTopSurfaceTextures,
  getCliffTextures,
  getWoodPlankTextures,
  createRiverMaterial,
  createWaterfallMaterial,
  createGodRayMaterial,
} from './textures25d.js';
import { createHero25D } from './hero25d.js';

export const PX_PER_UNIT = 44;

/**
 * Géométrie sculptée pour les falaises ancrées (profondes) et les plateformes flottantes (fines et aériennes).
 * Les plateformes flottantes gardent volontairement une épaisseur compacte (~0.56 u) pour préserver
 * un dégagement généreux au-dessus de la tête des personnages lorsqu'on marche dessous.
 */
function createOrganicBlockGeometry(w, h, d, isSlimFloating = false) {
  const segX = Math.max(8, Math.min(28, Math.round(w * 2.1)));
  const segY = isSlimFloating ? 4 : 7;
  const segZ = 4;
  const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);

    const tY = (vy + h / 2) / h; // 0 en bas, 1 en haut
    const nx = vx / (w / 2);
    const nz = vz / (d / 2);
    const noise = Math.sin(vx * 1.5 + vy * 2.0 + vz * 1.2) * 0.65 + Math.cos(vx * 2.8 - vy * 2.1) * 0.35;

    const corner = Math.pow(Math.abs(nx), 4) * Math.pow(Math.abs(nz), 4);
    vx *= 1 - corner * 0.1;
    vz *= 1 - corner * 0.1;

    if (isSlimFloating) {
      // Profil fin et aérodynamique : biseau doux sous la plateforme (jamais encombrant)
      const taper = 0.62 + 0.38 * Math.pow(Math.max(0.05, tY), 0.55);
      vx *= taper;
      vz *= 0.65 + 0.35 * Math.pow(Math.max(0.05, tY), 0.55);
      if (tY < 0.35) {
        vy -= (1 - Math.abs(nx)) * 0.12 + noise * 0.04;
      }
    } else {
      const strata = Math.sin(vy * 2.6 + vx * 0.4) * 0.12;
      if (Math.abs(nz) > 0.75) {
        vz += Math.sign(vz) * (strata + noise * 0.14) * (1 - tY * 0.55);
      }
      if (Math.abs(nx) > 0.85) {
        vx += Math.sign(vx) * (noise * 0.14 + (1 - tY) * 0.18);
      }
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPlushCapGeometry(w, d, h = 0.34) {
  const segX = Math.max(10, Math.min(34, Math.round(w * 2.4)));
  const geo = new THREE.BoxGeometry(w + 0.24, h, d + 0.24, segX, 3, 5);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);
    const nx = vx / ((w + 0.24) / 2);
    const nz = vz / ((d + 0.24) / 2);
    const edgeDist = Math.max(Math.abs(nx), Math.abs(nz));
    const corner = Math.pow(Math.abs(nx), 4) * Math.pow(Math.abs(nz), 4);
    vx *= 1 - corner * 0.08;
    vz *= 1 - corner * 0.08;

    if (vy > h * 0.26) {
      if (edgeDist > 0.9) vy -= (edgeDist - 0.9) * 0.6;
    } else if (vy < -h * 0.22) {
      vy += Math.sin(vx * 2.2) * 0.09 + Math.cos(vx * 4.4 + vz) * 0.045;
      vx *= 0.985;
      vz *= 0.985;
    }
    pos.setXYZ(i, vx, vy, vz);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildGearMesh(radius, teeth, mat) {
  const gg = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.14, 8, 24), mat);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, 0.18, 10), mat);
  hub.rotation.x = Math.PI / 2;
  gg.add(ring, hub);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.22, radius * 0.28, 0.18), mat);
    t.position.set(Math.cos(a) * radius * 1.14, Math.sin(a) * radius * 1.14, 0);
    t.rotation.z = a;
    gg.add(t);
  }
  return gg;
}

/**
 * Moteur de rendu WebGL Three.js 2.5D HD pour IMPARFAIT QUEST.
 * Se synchronise 1:1 avec la physique exacte de PlatformerEngine (44 px = 1 unité 3D)
 * et projette les étiquettes nettes sur un calque 2D superposé.
 */
export class Renderer25D {
  constructor(webglCanvas) {
    this.canvas = webglCanvas;
    this.viewW = 1100;
    this.viewH = 640;
    this.quality = 'high';
    this.reducedMotion = false;

    // Calque 2D transparent au-dessus du canvas WebGL pour les étiquettes nettes & guide boussole
    this.overlayCanvas = document.createElement('canvas');
    this.overlayCanvas.className = 'hud-overlay-25d';
    Object.assign(this.overlayCanvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '4',
    });
    if (this.canvas.parentElement) {
      const parentStyle = getComputedStyle(this.canvas.parentElement);
      if (parentStyle.position === 'static') {
        this.canvas.parentElement.style.position = 'relative';
      }
      this.canvas.parentElement.appendChild(this.overlayCanvas);
    }
    this.overlayCtx = this.overlayCanvas.getContext('2d');

    // Initialisation WebGLRenderer Three.js
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    // FOV 38° à Z=19.2 -> cadre exactement ~25 u × 14.5 u (soit ~1100×640 px) !
    this.camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.2, 220);

    // Post-processing UnrealBloomPass (actif en qualité Haute)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1100, 640), 0.26, 0.48, 0.84);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.hero = null;
    this.dropShadow = null;
    this.world = null;
    this.biome = BIOME_CONFIGS[1];
    this.groundY = 580;

    // Registres d'objets dynamiques synchronisés chaque frame
    this.movingPlatformMeshes = [];
    this.assistPlatformMeshes = [];
    this.bridgeEntries = [];
    this.nodeEntries = new Map();
    this.collectibleEntries = new Map();
    this.checkpointEntries = [];
    this.hazardEntries = [];
    this.buildingEntries = [];
    this.animatedCallbacks = [];
    this.particles3D = [];
    this.backdropMesh = null;
    this.secretDoorEntry = null;
    this.crystalEntry = null;
    this.godRayMats = [];
    this.riverMat = null;
    this.waterfallMats = [];
    this.ambientPoints = null;
    this.ambientSeeds = [];
    this.leaves = [];

    this.camPos = new THREE.Vector3(10, 3.2, 19.2);
    this.camLook = new THREE.Vector3(10, 1.8, 0);
    this.squashY = 1;
    this.prevGrounded = true;
    this.prevTime = 0;

    this.texLoader = new THREE.TextureLoader();
    this.burstGeo = new THREE.OctahedronGeometry(0.11, 0);
  }

  toX(px) {
    return px / PX_PER_UNIT;
  }

  toY(py) {
    return (this.groundY - py) / PX_PER_UNIT;
  }

  configureSettings(settings) {
    this.quality = settings.quality || 'high';
    this.reducedMotion = !!settings.reducedMotion;
    this.renderer.shadowMap.enabled = this.quality !== 'low';
  }

  resize(w, h) {
    this.viewW = Math.max(640, Math.floor(w));
    this.viewH = Math.max(400, Math.floor(h));
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality === 'low' ? 1 : 2);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.viewW, this.viewH, false);
    this.camera.aspect = this.viewW / this.viewH;
    this.camera.updateProjectionMatrix();
    this.composer.setSize(this.viewW, this.viewH);
    this.bloomPass.setSize(this.viewW, this.viewH);

    this.overlayCanvas.width = this.viewW * dpr;
    this.overlayCanvas.height = this.viewH * dpr;
    this.overlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  clearWorld() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    if (this.hero) {
      this.hero.dispose();
      this.hero = null;
    }
    this.movingPlatformMeshes = [];
    this.assistPlatformMeshes = [];
    this.bridgeEntries = [];
    this.nodeEntries.clear();
    this.collectibleEntries.clear();
    this.checkpointEntries = [];
    this.hazardEntries = [];
    this.buildingEntries = [];
    this.animatedCallbacks = [];
    this.particles3D = [];
    this.godRayMats = [];
    this.waterfallMats = [];
    this.leaves = [];
    this.secretDoorEntry = null;
    this.crystalEntry = null;
    this.backdropMesh = null;
  }

  loadWorld(worldData, characterId, solvedNodes, collectedIds, crystalCollected, secretOpened) {
    this.clearWorld();
    this.world = worldData;
    this.groundY = worldData.groundY || 580;
    const worldId = worldData.meta.id;
    this.biome = BIOME_CONFIGS[worldId] || BIOME_CONFIGS[1];

    const worldWidthU = this.toX(worldData.meta.width);

    this.scene.background = new THREE.Color(this.biome.bgHex);
    this.scene.fog = new THREE.FogExp2(this.biome.fogHex, this.biome.fogDensity);

    // 1. Arrière-plan peint panoramique (vrai artwork de chaque monde!)
    const backdropPath = worldData.meta.backdropPath;
    if (backdropPath) {
      const bTex = this.texLoader.load(backdropPath);
      bTex.colorSpace = THREE.SRGBColorSpace;
      this.backdropMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(110, 62),
        new THREE.MeshBasicMaterial({ map: bTex, fog: false, color: 0xd6ecea })
      );
      this.backdropMesh.position.set(worldWidthU * 0.35, 3.2, -18.5);
      this.worldGroup.add(this.backdropMesh);
    }

    // 2. Rayons volumétriques diagonaux (God-Rays)
    const rayCount = Math.ceil(worldWidthU / 13);
    for (let i = 0; i < rayCount; i++) {
      const col = this.biome.rayColors[i % this.biome.rayColors.length];
      const rMat = createGodRayMaterial(col, 0.16);
      this.godRayMats.push(rMat);
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 28), rMat);
      plane.position.set(4 + i * 13.5, 8.5, -6.5 - (i % 2) * 2.2);
      plane.rotation.z = -0.44;
      this.worldGroup.add(plane);
    }

    // 3. Éclairages thématiques
    const hemi = new THREE.HemisphereLight(this.biome.hemiSky, this.biome.hemiGround, 0.98);
    this.worldGroup.add(hemi);

    const key = new THREE.DirectionalLight(this.biome.keyColor, 1.55);
    key.position.set(22, 34, 22);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 4;
    key.shadow.camera.far = 110;
    key.shadow.camera.left = -45;
    key.shadow.camera.right = 45;
    key.shadow.camera.top = 26;
    key.shadow.camera.bottom = -16;
    key.shadow.bias = -0.0005;
    this.keyLight = key;
    this.worldGroup.add(key);
    this.worldGroup.add(key.target);

    const rim = new THREE.DirectionalLight(this.biome.rimColor, 0.8);
    rim.position.set(-16, 18, -16);
    this.worldGroup.add(rim);

    // 4. Matériaux thématiques du monde
    const topTex = getTopSurfaceTextures(worldId);
    const cliffTex = getCliffTextures(worldId);
    const woodTex = getWoodPlankTextures();

    const topMat = new THREE.MeshStandardMaterial({
      map: topTex.map,
      bumpMap: topTex.bumpMap,
      bumpScale: 0.14,
      roughness: worldId === 5 ? 0.42 : 0.72,
      metalness: worldId === 5 ? 0.45 : 0.05,
    });
    const cliffMat = new THREE.MeshStandardMaterial({
      map: cliffTex.map,
      bumpMap: cliffTex.bumpMap,
      bumpScale: 0.24,
      roughness: 0.86,
      metalness: worldId === 5 ? 0.35 : 0.06,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.74,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4b233,
      emissive: 0xd17b12,
      emissiveIntensity: 0.55,
      roughness: 0.24,
      metalness: 0.78,
    });
    const accentGlowMat = new THREE.MeshStandardMaterial({
      color: this.biome.accentHex,
      emissive: this.biome.accentHex,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });

    // 5. Rivière / Brume de vallée continue sous tout le niveau
    this.riverMat = createRiverMaterial(this.biome);
    const river = new THREE.Mesh(new THREE.PlaneGeometry(worldWidthU + 50, 56), this.riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(worldWidthU * 0.5, -4.6, -4);
    this.worldGroup.add(river);

    const mistMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uColor: { value: new THREE.Color(this.biome.mistHex) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 uColor; varying vec2 vUv; void main(){ gl_FragColor = vec4(uColor, smoothstep(0.95, 0.12, vUv.y) * 0.72); }`,
    });
    const valleyMist = new THREE.Mesh(new THREE.PlaneGeometry(worldWidthU + 50, 11), mistMat);
    valleyMist.position.set(worldWidthU * 0.5, -1.8, -12.5);
    this.worldGroup.add(valleyMist);

    // 6. Plateformes (Falaises ancrées, plateformes flottantes fines & aériennes, ponts 3D)
    const bladeGeo = new THREE.ConeGeometry(0.055, 0.36, 4);
    bladeGeo.translate(0, 0.18, 0);
    const bladeMatA = new THREE.MeshStandardMaterial({ color: 0x399c62, roughness: 0.75, side: THREE.DoubleSide });
    const bladeMatB = new THREE.MeshStandardMaterial({ color: 0x7ac74f, roughness: 0.72, side: THREE.DoubleSide });
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xaefcf2, emissive: 0x52f2e4, emissiveIntensity: 1.3 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xa67e51, roughness: 0.9 });

    const buildPlatformVisual = (p, isAssist = false) => {
      const wU = this.toX(p.w);
      const cxU = this.toX(p.x + p.w * 0.5);
      const topYU = this.toY(p.y);

      if (p.kind === 'bridge') {
        const solved = solvedNodes.has(p.requiredNode);
        const g = new THREE.Group();
        g.position.set(cxU, topYU, 0);

        // Cascade douce derrière le pont pour Forêt / Grotte
        if (this.biome.hasWaterfall) {
          const wfMat = createWaterfallMaterial(this.biome.waterMid, this.biome.waterHi);
          this.waterfallMats.push(wfMat);
          const wf = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(2.6, wU * 0.58), 16), wfMat);
          wf.position.set(0, 2.2, -6.5);
          g.add(wf);
        }

        // Hologramme doré tant que non réparé
        const ghostGroup = new THREE.Group();
        const ghostCount = Math.max(4, Math.floor(wU * 1.1));
        for (let i = 0; i < ghostCount; i++) {
          const gm = new THREE.Mesh(
            new THREE.BoxGeometry((wU / ghostCount) * 0.78, 0.12, 2.4),
            new THREE.MeshBasicMaterial({ color: 0xf4b233, wireframe: true, transparent: true, opacity: 0.65 })
          );
          gm.position.set(-wU / 2 + ((i + 0.5) * wU) / ghostCount, -0.08, 0);
          ghostGroup.add(gm);
        }
        ghostGroup.visible = !solved;
        g.add(ghostGroup);

        // Vrai pont 3D matérialisé
        const realGroup = new THREE.Group();
        const planks = [];
        const plankCount = Math.max(6, Math.round(wU * 1.35));
        const bridgeMat = worldId === 5 ? goldMat : worldId === 2 ? accentGlowMat : woodMat;
        for (let i = 0; i < plankCount; i++) {
          const u = i / Math.max(1, plankCount - 1);
          const sag = (worldId === 1 || worldId === 'tutorial') ? Math.sin(u * Math.PI) * -0.14 : 0;
          const plank = new THREE.Mesh(new THREE.BoxGeometry((wU / plankCount) * 0.86, 0.2, 2.7), bridgeMat);
          plank.position.set(-wU / 2 + ((i + 0.5) * wU) / plankCount, -0.1 + sag, 0);
          plank.castShadow = true;
          plank.receiveShadow = true;
          realGroup.add(plank);
          planks.push({ mesh: plank, delay: i * 0.055 });
        }

        // Cordes suspendues & lanternes (Forêt/Tutoriel) ou garde-corps dorés
        for (const side of [-1.26, 1.26]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-wU / 2, 0.92, side),
            new THREE.Vector3(0, 0.54, side),
            new THREE.Vector3(wU / 2, 0.92, side),
          ]);
          const rail = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 16, 0.045, 6, false),
            worldId === 1 || worldId === 'tutorial' ? ropeMat : goldMat
          );
          realGroup.add(rail);
          planks.push({ mesh: rail, delay: 0.45, isRail: true });
        }

        // Poteaux à lanternes aux extrémités
        for (const endX of [-wU / 2 + 0.15, wU / 2 - 0.15]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.8, 7), woodMat);
          post.position.set(endX, 0.85, -1.25);
          const lantern = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8),
            new THREE.MeshStandardMaterial({ color: 0xffdf85, emissive: 0xffb833, emissiveIntensity: 2.0 })
          );
          lantern.position.set(endX, 1.65, -1.25);
          g.add(post, lantern);
        }

        realGroup.visible = solved;
        g.add(realGroup);
        this.worldGroup.add(g);

        this.bridgeEntries.push({
          requiredNode: p.requiredNode,
          ghostGroup,
          realGroup,
          planks,
          built: solved,
          animTime: solved ? 99 : -1,
        });
        return;
      }

      const isGrounded = ['ground', 'stone', 'castle', 'marble', 'clockwork'].includes(p.kind) && p.h >= 80;
      const g = new THREE.Group();
      g.position.set(cxU, topYU, 0);

      if (isAssist) {
        // Plateforme d'assistance douce (mode plateformes faciles)
        const assistMesh = new THREE.Mesh(
          createPlushCapGeometry(wU, 2.4, 0.28),
          new THREE.MeshStandardMaterial({
            color: 0x5cb8b2,
            emissive: 0x3ad1c7,
            emissiveIntensity: 0.65,
            transparent: true,
            opacity: 0.62,
          })
        );
        assistMesh.position.y = -0.14;
        g.add(assistMesh);
        this.worldGroup.add(g);
        this.assistPlatformMeshes.push(g);
        return;
      }

      if (isGrounded) {
        // Falaise / socle profond ancré dans le décor
        const cliffH = 5.4;
        const depth = 4.6;
        const cliffMesh = new THREE.Mesh(createOrganicBlockGeometry(wU, cliffH, depth, false), cliffMat);
        cliffMesh.position.y = -0.3 - cliffH / 2;
        cliffMesh.castShadow = true;
        cliffMesh.receiveShadow = true;
        g.add(cliffMesh);

        const capMesh = new THREE.Mesh(createPlushCapGeometry(wU, depth, 0.36), topMat);
        capMesh.position.y = -0.18;
        capMesh.castShadow = true;
        capMesh.receiveShadow = true;
        g.add(capMesh);

        // Décorations thématiques sur les falaises principales
        if (worldId === 1 || worldId === 'tutorial') {
          const tufts = Math.max(3, Math.floor(wU * 0.9));
          for (let i = 0; i < tufts; i++) {
            const tx = -wU / 2 + 0.5 + (i / Math.max(1, tufts - 1)) * (wU - 1.0);
            const tg = new THREE.Group();
            tg.position.set(tx, -0.02, depth / 2 - 0.16);
            for (let b = 0; b < 3; b++) {
              const bl = new THREE.Mesh(bladeGeo, b % 2 === 0 ? bladeMatA : bladeMatB);
              bl.rotation.z = (b - 1) * 0.32;
              tg.add(bl);
            }
            if (i % 3 === 1) {
              const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), flowerMat);
              fl.position.y = 0.32;
              tg.add(fl);
            }
            g.add(tg);
            this.animatedCallbacks.push((t) => {
              tg.rotation.z = Math.sin(t * 2.1 + tx) * 0.08;
            });
          }
          // Lianes courbées
          const vines = Math.max(2, Math.floor(wU / 3.4));
          for (let i = 0; i < vines; i++) {
            const vx = -wU / 2 + 0.9 + (i / Math.max(1, vines - 1)) * (wU - 1.8);
            const vLen = 1.2 + (i % 3) * 0.35;
            const vc = new THREE.CatmullRomCurve3([
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(0.1, -vLen * 0.45, 0.06),
              new THREE.Vector3(-0.06, -vLen, 0.08),
            ]);
            const vine = new THREE.Mesh(new THREE.TubeGeometry(vc, 8, 0.02, 5, false), bladeMatA);
            vine.position.set(vx, -0.32, depth / 2 + 0.06);
            g.add(vine);
            this.animatedCallbacks.push((t) => {
              vine.rotation.z = Math.sin(t * 1.6 + vx) * 0.09;
            });
          }
        } else if (worldId === 2) {
          // Grappes de cristaux saphir sur le rebord de la grotte
          for (let i = 0; i < Math.max(2, Math.floor(wU / 4)); i++) {
            const cx = -wU / 2 + 1.1 + i * 3.8;
            const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentGlowMat);
            spire.scale.set(0.65, 1.8, 0.65);
            spire.position.set(cx, 0.14, -depth / 2 + 0.35);
            spire.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.22;
            g.add(spire);
          }
        } else if (worldId === 4 || worldId === 5) {
          // Liseré de laiton ciselé sur le rebord
          const trim = new THREE.Mesh(new THREE.BoxGeometry(wU + 0.28, 0.065, depth + 0.28), goldMat);
          trim.position.y = -0.34;
          g.add(trim);
        }
      } else {
        // Plateforme flottante FINE et AÉRIENNE (~0.56 u total) -> ratio parfait & jamais gênante sous la tête !
        const depth = 2.6;
        const underH = 0.32;
        const underMat = p.kind === 'bookshelf' ? woodMat : p.kind === 'cloud_plat' ? topMat : cliffMat;
        const underMesh = new THREE.Mesh(createOrganicBlockGeometry(wU - 0.12, underH, depth - 0.14, true), underMat);
        underMesh.position.y = -0.26 - underH / 2;
        underMesh.castShadow = true;
        underMesh.receiveShadow = true;
        g.add(underMesh);

        const capMesh = new THREE.Mesh(createPlushCapGeometry(wU, depth, 0.28), p.kind === 'moving' ? goldMat : topMat);
        capMesh.position.y = -0.14;
        capMesh.castShadow = true;
        capMesh.receiveShadow = true;
        g.add(capMesh);

        // Détail thématique ultra léger sur la plateforme flottante
        if (p.kind === 'bookshelf') {
          const bookColors = [0xf05662, 0x5cb8b2, 0xf4b233, 0x68a2b8, 0x93c90e];
          for (let i = 0; i < Math.floor(wU * 2.2); i++) {
            const bk = new THREE.Mesh(
              new THREE.BoxGeometry(0.18, 0.24, 0.32),
              new THREE.MeshStandardMaterial({ color: bookColors[i % bookColors.length], roughness: 0.7 })
            );
            bk.position.set(-wU / 2 + 0.4 + i * 0.36, -0.38, depth / 2 - 0.22);
            g.add(bk);
          }
        } else if (p.kind === 'gear_plat') {
          const miniGear = buildGearMesh(0.32, 8, goldMat);
          miniGear.position.set(0, -0.38, depth / 2 - 0.05);
          g.add(miniGear);
          this.animatedCallbacks.push((t) => { miniGear.rotation.z = t * 1.4; });
        } else {
          // Petit cristal de lévitation plat et élégant collé sous l'îlot
          const lev = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), accentGlowMat);
          lev.scale.set(1.2, 0.65, 1.2);
          lev.position.set(0, -0.62, 0);
          g.add(lev);
          this.animatedCallbacks.push((t) => { lev.rotation.y = t * 2.2; });
        }
      }

      this.worldGroup.add(g);
      if (p.kind === 'moving') {
        this.movingPlatformMeshes.push({ plat: p, group: g });
      }
    };

    for (const p of worldData.platforms || []) buildPlatformVisual(p, false);
    for (const ap of worldData.assistPlatforms || []) buildPlatformVisual(ap, true);

    // 7. Décors d'ambiance 3D en plan moyen selon le biome
    this.buildBiomeDecor(worldWidthU, woodMat, goldMat, accentGlowMat, topMat);

    // 8. Portails mémoriels & bâtiments restaurables (Monde 4)
    if (worldData.memoryPortals) {
      for (const mp of worldData.memoryPortals) {
        const g = new THREE.Group();
        g.position.set(this.toX(mp.x), this.toY(mp.y), -1.6);
        const pCol = new THREE.Color(mp.color);
        const archMat = new THREE.MeshStandardMaterial({ color: pCol, emissive: pCol, emissiveIntensity: 1.1, roughness: 0.3 });
        const arch = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 10, 26, Math.PI), archMat);
        arch.position.y = 1.6;
        for (const sx of [-1.45, 1.45]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.7, 10), topMat);
          col.position.set(sx, 0.85, 0);
          g.add(col);
        }
        const veil = new THREE.Mesh(
          new THREE.CircleGeometry(1.35, 22),
          new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
        );
        veil.position.y = 1.5;
        g.add(arch, veil);
        this.worldGroup.add(g);
      }
    }

    if (worldData.restorableBuildings) {
      for (const b of worldData.restorableBuildings) {
        const g = new THREE.Group();
        const bw = this.toX(b.w), bh = this.toX(b.h);
        g.position.set(this.toX(b.x + b.w * 0.5), this.toY(b.y), -2.4);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xe8dec3,
          emissive: 0xf4b233,
          emissiveIntensity: 0.15,
          transparent: true,
          opacity: 0.22,
          roughness: 0.65,
        });
        const tower = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 1.4), mat);
        tower.position.y = bh / 2;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(bw * 0.65, 0.9, 6), goldMat);
        roof.position.y = bh + 0.45;
        g.add(tower, roof);
        this.worldGroup.add(g);
        this.buildingEntries.push({ unlockAt: b.unlockAt, mat, group: g, baseY: this.toY(b.y) });
      }
    }

    // 9. Points de sauvegarde (lanternes runiques)
    for (let i = 0; i < (worldData.checkpoints || []).length; i++) {
      const cp = worldData.checkpoints[i];
      const g = new THREE.Group();
      g.position.set(this.toX(cp.x), this.toY(cp.y), -0.9);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.45, 7), cliffMat);
      pole.position.y = 0.72;
      const orbMat = new THREE.MeshStandardMaterial({ color: 0x68a2b8, emissive: 0x68a2b8, emissiveIntensity: 0.6 });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), orbMat);
      orb.position.y = 1.58;
      g.add(pole, orb);
      this.worldGroup.add(g);
      this.checkpointEntries.push({ index: i, orb, orbMat });
    }

    // 10. PNJ mentors lumineux
    for (const npc of worldData.npcs || []) {
      const g = new THREE.Group();
      const nx = this.toX(npc.x), ny = this.toY(npc.y);
      g.position.set(nx, ny, -0.75);
      const c = new THREE.Color(npc.color || '#5CB8B2');
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.95, 12),
        new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.25, transparent: true, opacity: 0.9 })
      );
      body.position.y = 0.8;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 12, 12),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: c, emissiveIntensity: 1.1 })
      );
      head.position.y = 1.45;
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.028, 8, 22), goldMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.85;
      g.add(body, head, halo);
      this.worldGroup.add(g);
      this.animatedCallbacks.push((t) => {
        g.position.y = ny + Math.sin(t * 2.4 + nx) * 0.14;
        halo.rotation.z = t * 1.6;
      });
    }

    // 11. Nœuds de défis grammaticaux en 3D (coffres, portes, engrenages, fleurs, illusions, orbes)
    for (const node of worldData.challengeNodes || []) {
      const solved = solvedNodes.has(node.id);
      const g = new THREE.Group();
      const nx = this.toX(node.x), ny = this.toY(node.y);
      g.position.set(nx, ny, -0.35);

      let entry = { node, group: g, solved };
      const orbColor = solved ? 0x93c90e : this.biome.accentHex;
      const orbMat = new THREE.MeshStandardMaterial({
        color: orbColor,
        emissive: orbColor,
        emissiveIntensity: solved ? 0.9 : 1.7,
        roughness: 0.18,
      });

      if (node.type === 'chest') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 0.68), woodMat);
        base.position.y = 0.24;
        const band = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.72), goldMat);
        band.position.y = 0.46;
        const lidPivot = new THREE.Group();
        lidPivot.position.set(0, 0.48, -0.34);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.96, 10, 1, false, 0, Math.PI), woodMat);
        lid.rotation.z = Math.PI / 2;
        lid.position.set(0, 0.02, 0.34);
        lidPivot.add(lid);
        if (solved) lidPivot.rotation.x = -1.5;
        g.add(base, band, lidPivot);
        entry.lidPivot = lidPivot;
      } else if (node.type === 'door' || node.type === 'portal') {
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.12, 8, 20, Math.PI), goldMat);
        arch.position.y = 0.95;
        for (const sx of [-0.68, 0.68]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.96, 0.3), cliffMat);
          p.position.set(sx, 0.48, 0);
          g.add(p);
        }
        const core = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.45), orbMat);
        core.position.y = 0.75;
        g.add(arch, core);
        entry.orbMat = orbMat;
      } else if (node.type === 'gear_machine' || node.type === 'final_clock') {
        const scale = node.type === 'final_clock' ? 1.45 : 0.85;
        const gear = buildGearMesh(0.62 * scale, 10, goldMat);
        gear.position.y = 0.95 * scale;
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 * scale, 1), orbMat);
        core.position.y = 0.95 * scale;
        g.add(gear, core);
        entry.orbMat = orbMat;
        this.animatedCallbacks.push((t) => { gear.rotation.z = t * (entry.solved ? 1.5 : 0.4); });
      } else if (node.type === 'illusion') {
        const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), orbMat);
        prism.scale.set(0.85, 1.45, 0.85);
        prism.position.y = 0.95;
        g.add(prism);
        entry.orbMat = orbMat;
        this.animatedCallbacks.push((t) => {
          prism.rotation.y = t * 1.8;
          prism.position.y = 0.95 + Math.sin(t * 2.8 + nx) * 0.14;
        });
      } else {
        // Orbe runique d'astrolabe (bridge_console, plant_rune, memory_orb, crystal_guardian)
        const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), orbMat);
        orb.position.y = 0.95;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.036, 8, 24), goldMat);
        ring.position.y = 0.95;
        g.add(orb, ring);
        entry.orbMat = orbMat;
        this.animatedCallbacks.push((t) => {
          const yOff = 0.95 + Math.sin(t * 2.5 + nx) * 0.14;
          orb.position.y = yOff;
          ring.position.y = yOff;
          orb.rotation.y = t * 1.4;
          ring.rotation.x = Math.PI / 2 + Math.sin(t * 1.6) * 0.4;
          ring.rotation.y = t * 1.2;
        });
      }

      this.worldGroup.add(g);
      this.nodeEntries.set(node.id, entry);
    }

    // 12. Porte secrète dorée
    if (worldData.secretDoor) {
      const sd = worldData.secretDoor;
      const g = new THREE.Group();
      g.position.set(this.toX(sd.x), this.toY(sd.y), -0.45);
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.1, 8, 20, Math.PI), goldMat);
      frame.position.y = 0.85;
      const doorMat = new THREE.MeshStandardMaterial({
        color: 0xf4b233,
        emissive: 0xd98014,
        emissiveIntensity: 0.7,
        transparent: true,
        opacity: secretOpened ? 0.25 : 0.92,
      });
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.35, 0.16), doorMat);
      panel.position.y = 0.68;
      g.add(frame, panel);
      this.worldGroup.add(g);
      this.secretDoorEntry = { doorMat, group: g };
    }

    // 13. Éclats temporels bonus
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffd25a,
      emissive: 0xf4a020,
      emissiveIntensity: 1.45,
      metalness: 0.45,
      roughness: 0.15,
    });
    for (const c of worldData.collectibles || []) {
      const g = new THREE.Group();
      const cx = this.toX(c.x), cy = this.toY(c.y);
      g.position.set(cx, cy, 0);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), gemMat);
      core.scale.set(0.78, 1.38, 0.78);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.02, 6, 18), goldMat);
      g.add(core, halo);
      g.visible = !collectedIds.has(c.id);
      this.worldGroup.add(g);
      this.collectibleEntries.set(c.id, { group: g, halo, baseY: cy, phase: cx });
    }

    // 14. Cristal final du monde
    if (worldData.crystal) {
      const cr = worldData.crystal;
      const g = new THREE.Group();
      const cx = this.toX(cr.x), cy = this.toY(cr.y);
      g.position.set(cx, cy, 0);
      const cCol = new THREE.Color(worldData.meta.color || '#5CB8B2');
      const cMat = new THREE.MeshStandardMaterial({
        color: cCol,
        emissive: cCol,
        emissiveIntensity: 1.8,
        roughness: 0.1,
        metalness: 0.25,
        transparent: true,
        opacity: 0.94,
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), cMat);
      mesh.scale.set(0.72, 1.48, 0.72);
      const barrier = new THREE.Mesh(
        new THREE.SphereGeometry(1.22, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xf05662, wireframe: true, transparent: true, opacity: 0.45 })
      );
      const light = new THREE.PointLight(cCol, 3.5, 12);
      g.add(mesh, barrier, light);
      g.visible = !crystalCollected;
      this.worldGroup.add(g);
      this.crystalEntry = { group: g, mesh, barrier, baseY: cy };
    }

    // 15. Créatures / obstacles doux mobiles
    for (const h of worldData.hazards || []) {
      const g = new THREE.Group();
      const hMat = new THREE.MeshStandardMaterial({
        color: 0xff7f41,
        emissive: 0xff5e1a,
        emissiveIntensity: 1.25,
        roughness: 0.28,
      });
      const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), hMat);
      body.position.y = 0.36;
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x121b33 });
      for (const sx of [-0.11, 0.11]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
        eye.position.set(sx, 0.4, 0.31);
        g.add(eye);
      }
      g.add(body);
      this.worldGroup.add(g);
      this.hazardEntries.push({ hazard: h, group: g, mat: hMat });
    }

    // 16. Particules ambiantes (lucioles / étincelles / feuilles)
    const pCount = this.quality === 'low' ? 35 : 95;
    const pPos = new Float32Array(pCount * 3);
    this.ambientSeeds = [];
    for (let i = 0; i < pCount; i++) {
      const fx = Math.random() * worldWidthU;
      const fy = -0.5 + Math.random() * 9.5;
      const fz = -5 + Math.random() * 9;
      pPos[i * 3] = fx; pPos[i * 3 + 1] = fy; pPos[i * 3 + 2] = fz;
      this.ambientSeeds.push({ fx, fy, fz, speed: 0.5 + Math.random() * 1.1, phase: Math.random() * Math.PI * 2 });
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    this.ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: this.biome.particleHex, size: 0.18, transparent: true, opacity: 0.88 })
    );
    this.worldGroup.add(this.ambientPoints);

    if (this.biome.hasLeaves && this.quality !== 'low') {
      const lGeo = new THREE.PlaneGeometry(0.24, 0.12);
      const lMat = new THREE.MeshBasicMaterial({ color: 0x62e37d, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
      for (let i = 0; i < 28; i++) {
        const lm = new THREE.Mesh(lGeo, lMat);
        lm.position.set(Math.random() * worldWidthU, 1 + Math.random() * 9, -4 + Math.random() * 7);
        this.worldGroup.add(lm);
        this.leaves.push({ mesh: lm, vx: 0.35 + Math.random() * 0.45, vy: -(0.3 + Math.random() * 0.35), phase: Math.random() * 6.28 });
      }
    }

    // 17. Héros HD-2D + ombre au sol
    this.hero = createHero25D(characterId);
    this.worldGroup.add(this.hero.root);

    this.dropShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x051018, transparent: true, opacity: 0.44, depthWrite: false })
    );
    this.dropShadow.rotation.x = -Math.PI / 2;
    this.worldGroup.add(this.dropShadow);

    // Caler la caméra immédiatement sur le point de départ
    const sx = this.toX(worldData.spawn.x);
    const sy = this.toY(worldData.spawn.y);
    this.camPos.set(sx + 3.0, Math.max(2.6, sy + 2.4), 19.2);
    this.camLook.set(sx + 3.0, Math.max(1.5, sy + 1.3), 0);
  }

  buildBiomeDecor(worldWidthU, woodMat, goldMat, accentMat, topMat) {
    if (this.biome.hasTrees) {
      const barkMat = new THREE.MeshStandardMaterial({ map: woodMat.map, color: 0x5c4b3c, roughness: 0.92 });
      const canopyMat = new THREE.MeshStandardMaterial({ map: topMat.map, color: 0x3b8a68, roughness: 0.82 });
      for (let x = 2; x < worldWidthU - 2; x += 11.5) {
        const g = new THREE.Group();
        g.position.set(x, -0.1, -2.5);
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0.25, 2.0, 0),
          new THREE.Vector3(-0.15, 4.4, 0),
        ]);
        g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.3, 7, false), barkMat));
        for (const [cx, cy, rad] of [[-0.9, 4.5, 1.15], [0.95, 4.6, 1.1], [0, 5.4, 1.3]]) {
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(rad, 1), canopyMat);
          puff.position.set(cx, cy, 0);
          puff.scale.set(1.15, 0.78, 0.9);
          g.add(puff);
        }
        this.worldGroup.add(g);
      }
    } else if (this.biome.hasCrystals) {
      for (let x = 4; x < worldWidthU - 2; x += 10) {
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), accentMat);
        spire.scale.set(0.55, 2.5, 0.55);
        spire.position.set(x, 1.2, -3.4);
        spire.rotation.z = (x % 20 === 0 ? 1 : -1) * 0.18;
        this.worldGroup.add(spire);
      }
    } else if (this.biome.hasClockGears) {
      for (let x = 8; x < worldWidthU - 4; x += 14) {
        const bigGear = buildGearMesh(2.4, 12, goldMat);
        bigGear.position.set(x, 4.2, -4.5);
        this.worldGroup.add(bigGear);
        const dir = x % 28 === 0 ? 1 : -1;
        this.animatedCallbacks.push((t) => { bigGear.rotation.z = t * 0.25 * dir; });
      }
    }
  }

  spawnBurst(px, py, colorHex = '#F4B233', count = 18) {
    if (this.reducedMotion) return;
    const col = new THREE.Color(colorHex);
    const pMat = new THREE.MeshBasicMaterial({ color: col });
    const wx = this.toX(px), wy = this.toY(py);
    const n = this.quality === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(this.burstGeo, pMat);
      m.position.set(wx, wy, 0.2);
      this.worldGroup.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.2;
      this.particles3D.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 4.5,
        vz: Math.sin(a) * spd * 0.6,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
      });
    }
  }

  render(engine) {
    if (!this.world || !this.hero) return;
    const t = engine.time;
    const dt = Math.min(0.05, Math.max(0.001, t - this.prevTime || 0.016));
    this.prevTime = t;

    const p = engine.player;
    const px = this.toX(p.x);
    const py = this.toY(p.y);

    // Squash & stretch réactif sur saut / atterrissage
    if (p.grounded && !this.prevGrounded) this.squashY = 0.85;
    else if (!p.grounded && this.prevGrounded && p.vy < -200) this.squashY = 1.15;
    this.prevGrounded = p.grounded;
    this.squashY = THREE.MathUtils.lerp(this.squashY, 1, Math.min(1, dt * 12));

    // Synchroniser héros
    this.hero.root.position.set(px, py, 0);
    this.hero.update(t, p, engine.activePowers, this.squashY);

    // Ombre projetée sous les pieds du héros
    let shadowY = -4.55;
    const allPlats = [
      ...this.world.platforms,
      ...(engine.settings.easyPlatforming ? (this.world.assistPlatforms || []) : []),
    ];
    for (const pl of allPlats) {
      if (pl.kind === 'bridge' && !engine.solvedNodes.has(pl.requiredNode)) continue;
      if (p.x >= pl.x - 10 && p.x <= pl.x + pl.w + 10) {
        const plY = this.toY(pl.y);
        if (plY <= py + 0.15 && plY > shadowY) shadowY = plY;
      }
    }
    this.dropShadow.position.set(px, shadowY + 0.03, 0);
    this.dropShadow.scale.setScalar(THREE.MathUtils.clamp(1 - Math.max(0, py - shadowY) * 0.08, 0.35, 1.05));

    // Plateformes mobiles & assist
    for (const m of this.movingPlatformMeshes) {
      m.group.position.set(this.toX(m.plat.x + m.plat.w * 0.5), this.toY(m.plat.y), 0);
    }
    for (const ag of this.assistPlatformMeshes) {
      ag.visible = !!engine.settings.easyPlatforming;
    }

    // Ponts constructibles
    for (const br of this.bridgeEntries) {
      const isSolved = engine.solvedNodes.has(br.requiredNode);
      if (isSolved && !br.built) {
        br.built = true;
        br.ghostGroup.visible = false;
        br.realGroup.visible = true;
        br.animTime = 0;
      }
      if (!br.built) {
        br.ghostGroup.position.y = Math.sin(t * 2.8) * 0.06;
      } else if (br.animTime >= 0 && br.animTime < 2.0) {
        br.animTime += dt;
        for (const pl of br.planks) {
          const local = THREE.MathUtils.clamp((br.animTime - pl.delay) / 0.25, 0, 1);
          const eased = 1 - Math.pow(1 - local, 3);
          if (pl.isRail) pl.mesh.scale.set(Math.max(0.01, eased), 1, 1);
          else {
            const s = Math.max(0.01, eased);
            pl.mesh.scale.set(s, s, s);
          }
        }
      }
    }

    // Nœuds de défis (changement de couleur / ouverture coffre)
    for (const [id, entry] of this.nodeEntries) {
      const nowSolved = engine.solvedNodes.has(id);
      if (nowSolved && !entry.solved) {
        entry.solved = true;
        if (entry.orbMat) {
          entry.orbMat.color.setHex(0x93c90e);
          entry.orbMat.emissive.setHex(0x93c90e);
          entry.orbMat.emissiveIntensity = 0.85;
        }
      }
      if (entry.lidPivot && entry.solved) {
        entry.lidPivot.rotation.x = THREE.MathUtils.lerp(entry.lidPivot.rotation.x, -1.55, 0.12);
      }
    }

    // Bâtiments restaurables (Monde 4)
    const solvedCount = engine.solvedNodes.size;
    for (const b of this.buildingEntries) {
      const restored = solvedCount >= b.unlockAt;
      b.mat.opacity = THREE.MathUtils.lerp(b.mat.opacity, restored ? 0.96 : 0.2, 0.06);
      b.mat.emissiveIntensity = restored ? 0.35 : 0.05;
    }

    // Points de sauvegarde
    for (const cp of this.checkpointEntries) {
      if (engine.activatedCheckpoints.has(cp.index)) {
        cp.orbMat.color.setHex(0x93c90e);
        cp.orbMat.emissive.setHex(0x93c90e);
        cp.orbMat.emissiveIntensity = 1.6;
      }
      cp.orb.rotation.y = t * 1.8;
    }

    // Porte secrète
    if (this.secretDoorEntry && engine.secretOpened) {
      this.secretDoorEntry.doorMat.opacity = THREE.MathUtils.lerp(this.secretDoorEntry.doorMat.opacity, 0.18, 0.1);
    }

    // Collectibles
    for (const [id, c] of this.collectibleEntries) {
      c.group.visible = !engine.collectedIds.has(id);
      if (c.group.visible) {
        c.group.rotation.y = t * 2.1 + c.phase;
        c.halo.rotation.x = t * 1.6;
        c.group.position.y = c.baseY + Math.sin(t * 2.6 + c.phase) * 0.16;
      }
    }

    // Cristal final
    if (this.crystalEntry) {
      this.crystalEntry.group.visible = !engine.crystalCollected;
      const ready = solvedCount >= this.world.challengeNodes.length;
      this.crystalEntry.barrier.visible = !ready;
      this.crystalEntry.mesh.rotation.y = t * 1.5;
      this.crystalEntry.mesh.position.y = Math.sin(t * 2.4) * 0.18;
      this.crystalEntry.barrier.rotation.y = -t * 0.6;
    }

    // Hazards (créatures mobiles douces + gel Sablier)
    const frozen = (engine.activePowers.hourglassTimer || 0) > 0;
    for (const h of this.hazardEntries) {
      const hx = this.toX(h.hazard.x);
      const hy = this.toY(h.hazard.y + h.hazard.h);
      h.group.position.set(hx, hy + Math.sin(t * 4.5 + hx) * 0.08, 0);
      h.group.rotation.y = h.hazard._dir > 0 ? 0.35 : -0.35;
      h.mat.color.setHex(frozen ? 0x68a2b8 : 0xff7f41);
      h.mat.emissive.setHex(frozen ? 0x4ca6ff : 0xff5e1a);
    }

    // Animations d'ambiance & shaders
    if (this.riverMat) this.riverMat.uniforms.uTime.value = t;
    for (const wm of this.waterfallMats) wm.uniforms.uTime.value = t;
    for (const rm of this.godRayMats) rm.uniforms.uTime.value = t;
    for (const fn of this.animatedCallbacks) fn(t, dt);

    if (this.ambientPoints && !this.reducedMotion) {
      const posAttr = this.ambientPoints.geometry.attributes.position;
      for (let i = 0; i < this.ambientSeeds.length; i++) {
        const s = this.ambientSeeds[i];
        posAttr.setXYZ(
          i,
          s.fx + Math.sin(t * s.speed + s.phase) * 0.55,
          s.fy + Math.cos(t * s.speed * 0.9 + s.phase) * 0.4,
          s.fz + Math.sin(t * s.speed * 0.7 + s.phase) * 0.45
        );
      }
      posAttr.needsUpdate = true;
    }

    const worldWidthU = this.toX(this.world.meta.width);
    for (const lf of this.leaves) {
      lf.mesh.position.x += (lf.vx + Math.sin(t + lf.phase) * 0.25) * dt;
      lf.mesh.position.y += lf.vy * dt;
      lf.mesh.rotation.x = t * 1.4 + lf.phase;
      lf.mesh.rotation.z = Math.sin(t * 2 + lf.phase) * 0.8;
      if (lf.mesh.position.y < -1.5) {
        lf.mesh.position.y = 9.2;
        lf.mesh.position.x = Math.random() * worldWidthU;
      }
    }

    for (let i = this.particles3D.length - 1; i >= 0; i--) {
      const pt = this.particles3D[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.worldGroup.remove(pt.mesh);
        this.particles3D.splice(i, 1);
        continue;
      }
      pt.vy -= 11 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.scale.setScalar(Math.max(0.01, pt.life / pt.maxLife));
    }

    // Caméra 2.5D synchronisée sur le joueur (cadrage calibré 1:1)
    const minCamX = 11.2;
    const maxCamX = Math.max(minCamX, worldWidthU - 11.2);
    const targetCamX = THREE.MathUtils.clamp(px + p.facing * 2.2, minCamX, maxCamX);
    const targetCamY = Math.max(2.6, Math.min(6.2, py + 2.35));

    const smooth = 1 - Math.exp(-5.5 * dt);
    this.camPos.x = THREE.MathUtils.lerp(this.camPos.x, targetCamX, smooth);
    this.camPos.y = THREE.MathUtils.lerp(this.camPos.y, targetCamY, smooth);
    this.camPos.z = 19.2;
    this.camLook.set(this.camPos.x, this.camPos.y - 0.9, -0.4);

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Suivre la lumière directionnelle pour garder des ombres nettes sur tout le niveau
    if (this.keyLight) {
      this.keyLight.position.set(this.camPos.x + 12, 30, 20);
      this.keyLight.target.position.set(this.camPos.x, 0, 0);
      this.keyLight.target.updateMatrixWorld();
    }

    // Parallaxe douce de l'illustration de fond
    if (this.backdropMesh) {
      this.backdropMesh.position.x = 14 + this.camPos.x * 0.62;
    }

    // Rendu WebGL (avec Bloom en qualité Haute)
    if (this.quality === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    // Calque d'étiquettes 2D nettes projetées depuis la caméra 3D
    this.renderOverlayLabels(engine);
  }

  projectToScreen(wx, wy, wz = 0) {
    const v = new THREE.Vector3(wx, wy, wz);
    v.project(this.camera);
    if (v.z > 1) return null;
    return {
      x: (v.x * 0.5 + 0.5) * this.viewW,
      y: (-v.y * 0.5 + 0.5) * this.viewH,
    };
  }

  renderOverlayLabels(engine) {
    const ctx = this.overlayCtx;
    const w = this.viewW;
    const h = this.viewH;
    ctx.clearRect(0, 0, w, h);

    // 1. Étiquettes des nœuds de défis proches dans l'écran
    ctx.font = 'bold 11.5px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    for (const node of this.world.challengeNodes || []) {
      const solved = engine.solvedNodes.has(node.id);
      const pos = this.projectToScreen(this.toX(node.x), this.toY(node.y) + 1.62, -0.35);
      if (!pos || pos.x < -90 || pos.x > w + 90 || pos.y < 10 || pos.y > h - 10) continue;

      const label = solved ? `✓ ${node.title}` : node.title;
      const pillW = Math.max(120, Math.ceil(ctx.measureText(label).width) + 20);
      ctx.fillStyle = solved ? 'rgba(20, 44, 28, 0.84)' : 'rgba(13, 19, 38, 0.84)';
      ctx.strokeStyle = solved ? 'rgba(147, 201, 14, 0.7)' : 'rgba(92, 184, 178, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(pos.x - pillW / 2, pos.y - 12, pillW, 22, 9);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = solved ? '#CEE88E' : '#FAF6EE';
      ctx.fillText(label, pos.x, pos.y + 3);
    }

    // 2. Étiquettes des PNJ
    for (const npc of this.world.npcs || []) {
      const pos = this.projectToScreen(this.toX(npc.x), this.toY(npc.y) + 2.0, -0.75);
      if (!pos || pos.x < -80 || pos.x > w + 80) continue;
      const pillW = Math.max(100, Math.ceil(ctx.measureText(npc.name).width) + 18);
      ctx.fillStyle = 'rgba(13, 19, 38, 0.78)';
      ctx.beginPath();
      ctx.roundRect(pos.x - pillW / 2, pos.y - 11, pillW, 20, 8);
      ctx.fill();
      ctx.fillStyle = npc.color || '#5CB8B2';
      ctx.fillText(npc.name, pos.x, pos.y + 3);
    }

    // 3. Étiquette du Cristal final
    if (!engine.crystalCollected && this.world.crystal) {
      const cr = this.world.crystal;
      const pos = this.projectToScreen(this.toX(cr.x), this.toY(cr.y) + 1.5, 0);
      if (pos && pos.x > -80 && pos.x < w + 80) {
        const pillW = Math.ceil(ctx.measureText(cr.label).width) + 22;
        ctx.fillStyle = 'rgba(13, 19, 38, 0.86)';
        ctx.strokeStyle = this.world.meta.color || '#5CB8B2';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(pos.x - pillW / 2, pos.y - 12, pillW, 22, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FAF6EE';
        ctx.fillText(cr.label, pos.x, pos.y + 3);
      }
    }

    // 4. Bulle d'interaction ("Appuie sur Entrée")
    if (engine.nearbyTarget) {
      const td = engine.nearbyTarget.data;
      const pos = this.projectToScreen(this.toX(td.x), this.toY(td.y) + 2.22, 0);
      if (pos) {
        const label =
          engine.nearbyTarget.kind === 'npc'
            ? '💬 Entrée — Parler'
            : engine.nearbyTarget.kind === 'secretDoor'
            ? '🗝️ Entrée — Ouvrir le passage secret'
            : '▶ Entrée — Lancer le défi';
        ctx.font = 'bold 12.5px system-ui, -apple-system, sans-serif';
        const pillW = Math.max(176, Math.ceil(ctx.measureText(label).width) + 26);
        const px = Math.max(pillW / 2 + 10, Math.min(w - pillW / 2 - 10, pos.x));
        const py = Math.max(52, Math.min(h - 36, pos.y));
        ctx.fillStyle = '#F4B233';
        ctx.beginPath();
        ctx.roundRect(px - pillW / 2, py - 14, pillW, 28, 14);
        ctx.fill();
        ctx.fillStyle = '#121B33';
        ctx.fillText(label, px, py + 4);
      }
    }

    // 5. Guide boussole en haut au centre (indique le prochain défi ou le cristal)
    const nextNode = (this.world.challengeNodes || []).find((n) => !engine.solvedNodes.has(n.id));
    const target = nextNode || (!engine.crystalCollected ? this.world.crystal : null);
    if (target) {
      const dx = target.x - engine.player.x;
      if (Math.abs(dx) >= 240) {
        const dir = dx > 0 ? '→' : '←';
        const text = nextNode ? `${dir} Prochain défi : ${nextNode.title}` : `${dir} Va chercher le Cristal !`;
        ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
        const pillW = Math.max(220, Math.ceil(ctx.measureText(text).width) + 32);
        ctx.fillStyle = 'rgba(13, 19, 38, 0.86)';
        ctx.strokeStyle = '#5CB8B2';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(w / 2 - pillW / 2, 14, pillW, 28, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FAF6EE';
        ctx.fillText(text, w / 2, 32);
      }
    }
  }

  destroy() {
    this.clearWorld();
    this.renderer.dispose();
    if (this.overlayCanvas.parentElement) {
      this.overlayCanvas.parentElement.removeChild(this.overlayCanvas);
    }
  }
}
