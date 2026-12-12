/**
 * Cinema-Grade Three.js Roblox R6+ Director Engine (Locked Video Mode)
 * - Articulated 2-segment elbows & knees + flowing chapans/capes/pauldrons
 * - 4-leg articulated galloping horses & cavalry formations
 * - ACES Filmic 3-point + dramatic rim lighting + campfire point lights + painterly biomes
 * - Real action choreography (walk-in, duel spark clashes, KO bounce fall, decree slam, dolly push)
 * - 3D Tabletop Kazakhstan Map Mode + live 3D->2D speech projection & floating stamps
 */
window.RobloxStage = (function () {
  let container = null;
  let renderer = null;
  let scene = null;
  let camera = null;
  let animId = null;

  let worldGroup = null;
  let stageGroup = null;
  let propsGroup = null;
  let particlesGroup = null;
  let skyDome = null;

  let actors = [];
  let propObjects = [];
  let animProps = [];
  let particles = [];
  let worldPops = [];
  let shockwaves = [];

  let currentMode = 'diorama';
  let currentCamMode = 'wide';
  let currentAction = 'idle_talk';
  let currentBiome = 'steppe';
  let currentSceneConfig = null;

  let clock = null;
  let sceneElapsed = 0;
  let beatElapsed = 0;
  let shakeIntensity = 0;
  let flashOverlay = null;
  let flashAlpha = 0;
  let suspenseDim = 0;
  let clashSparkTimer = 0;

  let hemiLight = null;
  let dirLight = null;
  let rimLight = null;
  let fireLight = null;
  let curCamPos = null;
  let curLookAt = null;
  let curFov = 45;
  let camSnapFrames = 0;

  const texCache = {};

  const BIOMES = {
    steppe: {
      skyTop: '#172554', skyMid: '#3b82f6', skyBot: '#fed7aa', fog: 0x9ec5e6,
      ground: '#3f7d3a', alt: '#31642e', hill: '#356b32', mountain: '#475569', peak: '#f8fafc',
      river: '#0284c7', bank: '#c2a375', treeLeaf: '#266326', treeTrunk: '#5c3a21', sun: 0xffedd5,
      rimColor: 0xfde68a, rimInt: 0.75, stars: false, snow: false, dustColor: 0xfef3c7,
    },
    desert: {
      skyTop: '#7c2d12', skyMid: '#ea580c', skyBot: '#fde68a', fog: 0xf0c188,
      ground: '#cfa057', alt: '#b3833d', hill: '#b88242', mountain: '#7c452d', peak: '#e7c39c',
      river: '#0ea5e9', bank: '#e2c592', treeLeaf: '#576b2c', treeTrunk: '#5c3a21', sun: 0xfff7ed,
      rimColor: 0xfdba74, rimInt: 0.85, stars: false, snow: false, dustColor: 0xfef3c7,
    },
    kurgan: {
      skyTop: '#090d16', skyMid: '#1e1b4b', skyBot: '#7e22ce', fog: 0x261d4a,
      ground: '#324b2d', alt: '#243821', hill: '#2c4228', mountain: '#2e274d', peak: '#c4b5fd',
      river: '#1e3a8a', bank: '#78674c', treeLeaf: '#1e3a21', treeTrunk: '#3d2817', sun: 0xfbbf24,
      rimColor: 0xc084fc, rimInt: 0.95, stars: true, snow: false, dustColor: 0xfacc15,
    },
    cave: {
      skyTop: '#09090b', skyMid: '#18181b', skyBot: '#3f3f46', fog: 0x18181b,
      ground: '#44403c', alt: '#292524', hill: '#3f3b37', mountain: '#1c1917', peak: '#78716c',
      river: '#0284c7', bank: '#57534e', treeLeaf: '#365314', treeTrunk: '#451a03', sun: 0xf97316,
      rimColor: 0xfb923c, rimInt: 1.0, stars: true, snow: false, dustColor: 0xfb923c,
    },
    city_ancient: {
      skyTop: '#0c4a6e', skyMid: '#0284c7', skyBot: '#fef3c7', fog: 0xbadce6,
      ground: '#c49f68', alt: '#a8834f', hill: '#ab8752', mountain: '#78614e', peak: '#f1f5f9',
      river: '#0284c7', bank: '#d6b685', treeLeaf: '#3f6212', treeTrunk: '#5c3a21', sun: 0xfef08a,
      rimColor: 0xfde047, rimInt: 0.8, stars: false, snow: false, dustColor: 0xfef08a,
    },
    imperial: {
      skyTop: '#1e293b', skyMid: '#475569', skyBot: '#cbd5e1', fog: 0x94a3b8,
      ground: '#526548', alt: '#42523a', hill: '#4b5c42', mountain: '#475569', peak: '#f8fafc',
      river: '#0369a1', bank: '#788596', treeLeaf: '#264b33', treeTrunk: '#3f2c1f', sun: 0xfef08a,
      rimColor: 0x93c5fd, rimInt: 0.78, stars: false, snow: false, dustColor: 0xe2e8f0,
    },
    city_soviet: {
      skyTop: '#0f172a', skyMid: '#334155', skyBot: '#94a3b8', fog: 0x475569,
      ground: '#3f4752', alt: '#2e353e', hill: '#3b424d', mountain: '#1e293b', peak: '#94a3b8',
      river: '#2c4663', bank: '#475569', treeLeaf: '#365236', treeTrunk: '#3b2d22', sun: 0xfb923c,
      rimColor: 0xfca5a5, rimInt: 0.85, stars: false, snow: false, dustColor: 0xfdba74,
    },
    gulag: {
      skyTop: '#020617', skyMid: '#1e293b', skyBot: '#64748b', fog: 0x334155,
      ground: '#cbd5e1', alt: '#94a3b8', hill: '#b6c4d4', mountain: '#334155', peak: '#ffffff',
      river: '#38bdf8', bank: '#64748b', treeLeaf: '#142b22', treeTrunk: '#2e2118', sun: 0xe2e8f0,
      rimColor: 0x7dd3fc, rimInt: 0.9, stars: false, snow: true, dustColor: 0xffffff,
    },
    parliament: {
      skyTop: '#0c4a6e', skyMid: '#0ea5e9', skyBot: '#e0f2fe', fog: 0xbae6fd,
      ground: '#334155', alt: '#1e293b', hill: '#1d4ed8', mountain: '#475569', peak: '#ffffff',
      river: '#0284c7', bank: '#e2e8f0', treeLeaf: '#15803d', treeTrunk: '#5c3a21', sun: 0xfef9c3,
      rimColor: 0x38bdf8, rimInt: 0.85, stars: false, snow: false, dustColor: 0xfacc15,
    },
  };

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function getTerrainTexture(biomeKey, baseHex, altHex, repeatX = 1, repeatY = 1) {
    const key = `terr_${biomeKey}_${baseHex}_${altHex}`;
    if (!texCache[key]) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      if (biomeKey === 'parliament') {
        // Polished marble tile inlay
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.lineWidth = 3;
        for (let i = 0; i <= 256; i += 64) {
          ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.04)';
        ctx.fillRect(0, 0, 128, 128);
        ctx.fillRect(128, 128, 128, 128);
      } else if (biomeKey === 'city_ancient' || biomeKey === 'city_soviet') {
        // Cobblestone / Urban masonry pattern
        ctx.strokeStyle = 'rgba(0,0,0,0.22)';
        ctx.lineWidth = 2;
        for (let row = 0; row < 8; row++) {
          const y = row * 32;
          const off = (row % 2) * 32;
          for (let col = -1; col < 5; col++) {
            const x = col * 64 + off;
            ctx.fillStyle = (row + col) % 3 === 0 ? altHex : baseHex;
            ctx.fillRect(x + 2, y + 2, 60, 28);
            ctx.strokeRect(x + 1, y + 1, 62, 30);
          }
        }
      } else {
        // Organic grass, desert sand, or snow drift streaks (ZERO plastic dots)
        for (let i = 0; i < 420; i++) {
          const gx = (i * 73) % 256;
          const gy = (i * 137) % 256;
          const w = 6 + (i % 14);
          const h = 2 + (i % 4);
          ctx.fillStyle = i % 3 === 0 ? altHex : i % 5 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
          ctx.fillRect(gx, gy, w, h);
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      texCache[key] = tex;
    }
    const clone = texCache[key].clone();
    clone.needsUpdate = true;
    clone.repeat.set(repeatX, repeatY);
    return clone;
  }

  function makeBox(w, h, d, color, metalness = 0.08, roughness = 0.58) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function makeTexturedBox(w, h, d, biomeKey, baseHex, altHex, metalness = 0.08, roughness = 0.72) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const tex = getTerrainTexture(biomeKey, baseHex, altHex || baseHex, Math.max(1, Math.round(w * 0.5)), Math.max(1, Math.round(d * 0.5)));
    const mat = new THREE.MeshStandardMaterial({ map: tex, metalness, roughness });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function makeSkyTexture(biome) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, biome.skyTop);
    grad.addColorStop(0.46, biome.skyMid);
    grad.addColorStop(0.76, biome.skyBot);
    grad.addColorStop(1.0, biome.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle atmospheric horizon glow
    const hGlow = ctx.createRadialGradient(256, 360, 12, 256, 360, 250);
    hGlow.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
    hGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 160, 512, 352);

    if (biome.stars) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 140; i++) {
        const x = (i * 97) % 512;
        const y = (i * 53) % 245;
        const r = (i % 3) + 0.7;
        ctx.globalAlpha = 0.35 + (i % 5) * 0.14;
        ctx.fillRect(x, y, r, r);
      }
      ctx.globalAlpha = 1;
    }
    return new THREE.CanvasTexture(c);
  }

  function makeRobloxFaceTexture(skinColorHex, expression) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = skinColorHex || '#f5c68a';
    ctx.fillRect(0, 0, 256, 256);

    const grad = ctx.createRadialGradient(128, 120, 20, 128, 128, 150);
    grad.addColorStop(0, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle rosy cheek shading
    ctx.fillStyle = 'rgba(239, 68, 68, 0.12)';
    ctx.beginPath(); ctx.ellipse(58, 146, 22, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(198, 146, 22, 12, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#18181b';
    ctx.fillStyle = '#18181b';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawGlossyEye = (cx, cy, rx = 14, ry = 20) => {
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - rx * 0.32, cy - ry * 0.34, rx * 0.34, 0, Math.PI * 2);
      ctx.fill();
    };

    if (expression === 'dead') {
      ctx.lineWidth = 10;
      [[82, 102], [174, 102]].forEach(([cx, cy]) => {
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy - 20); ctx.lineTo(cx + 20, cy + 20);
        ctx.moveTo(cx + 20, cy - 20); ctx.lineTo(cx - 20, cy + 20);
        ctx.stroke();
      });
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(76, 176);
      ctx.quadraticCurveTo(100, 156, 128, 172);
      ctx.quadraticCurveTo(156, 188, 180, 168);
      ctx.stroke();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.ellipse(144, 188, 16, 22, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 4;
      ctx.stroke();
    } else if (expression === 'cool') {
      ctx.fillStyle = '#09090b';
      roundRect(ctx, 36, 74, 82, 44, 10); ctx.fill();
      roundRect(ctx, 138, 74, 82, 44, 10); ctx.fill();
      ctx.fillRect(114, 88, 28, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.moveTo(48, 82); ctx.lineTo(72, 82); ctx.lineTo(56, 110); ctx.lineTo(42, 110); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(150, 82); ctx.lineTo(174, 82); ctx.lineTo(158, 110); ctx.lineTo(144, 110); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(92, 172);
      ctx.quadraticCurveTo(138, 186, 174, 158);
      ctx.stroke();
    } else if (expression === 'angry') {
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(52, 68); ctx.lineTo(106, 86);
      ctx.moveTo(204, 68); ctx.lineTo(150, 86);
      ctx.stroke();
      drawGlossyEye(84, 108, 12, 16);
      drawGlossyEye(172, 108, 12, 16);
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 80, 158, 96, 34, 8); ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(80, 175); ctx.lineTo(176, 175); ctx.stroke();
    } else if (expression === 'shocked' || expression === 'tense') {
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(84, 68, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(172, 68, 22, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(84, 106, 22, 0, Math.PI * 2);
      ctx.arc(172, 106, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(84, 106, 9, 0, Math.PI * 2);
      ctx.arc(172, 106, 9, 0, Math.PI * 2);
      ctx.fill();
      if (expression === 'tense') {
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(92, 176); ctx.lineTo(164, 172); ctx.stroke();
      } else {
        ctx.fillStyle = '#7f1d1d';
        ctx.beginPath(); ctx.ellipse(128, 176, 20, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 6; ctx.stroke();
      }
    } else if (expression === 'smug') {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(56, 74); ctx.quadraticCurveTo(84, 62, 106, 76);
      ctx.moveTo(150, 82); ctx.quadraticCurveTo(176, 68, 204, 84);
      ctx.stroke();
      drawGlossyEye(84, 104, 13, 17);
      drawGlossyEye(172, 104, 13, 17);
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(92, 172); ctx.quadraticCurveTo(140, 184, 176, 154); ctx.stroke();
    } else {
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(84, 72, 20, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(172, 72, 20, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      drawGlossyEye(84, 104, 13, 21);
      drawGlossyEye(172, 104, 13, 21);
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(128, 134, 48, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeCostumeTexture(spec) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const base = spec.torso || '#2563eb';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.22)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const style = spec.outfit || (spec.gold ? 'gold' : spec.hat === 'officer' ? 'officer' : spec.hat === 'scholar' ? 'suit' : 'nomad');

    if (style === 'gold') {
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 5;
      for (let y = 26; y < 224; y += 36) {
        for (let x = 22; x < 232; x += 42) {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(x, y, 28, 22);
          ctx.strokeRect(x, y, 28, 22);
        }
      }
    } else if (style === 'officer') {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(68, 0, 120, 24);
      ctx.fillRect(122, 24, 12, 196);
      for (let y = 42; y < 194; y += 34) {
        ctx.beginPath();
        ctx.arc(106, y, 7, 0, Math.PI * 2);
        ctx.arc(150, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 22;
      ctx.beginPath(); ctx.moveTo(20, 10); ctx.lineTo(236, 220); ctx.stroke();
    } else if (style === 'suit') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(82, 0); ctx.lineTo(174, 0); ctx.lineTo(128, 124); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(120, 0); ctx.lineTo(136, 0); ctx.lineTo(134, 112); ctx.lineTo(128, 128); ctx.lineTo(122, 112); ctx.closePath(); ctx.fill();
      // Suit lapel shading
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(78, 0); ctx.lineTo(116, 126); ctx.moveTo(178, 0); ctx.lineTo(140, 126); ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(166, 72, 30, 12);
    } else {
      ctx.fillStyle = spec.accent || '#facc15';
      ctx.fillRect(112, 0, 32, 256);
      ctx.fillRect(0, 210, 256, 24);
      ctx.fillStyle = '#78350f';
      for (let y = 24; y < 220; y += 34) {
        ctx.beginPath();
        ctx.moveTo(128, y - 10); ctx.lineTo(138, y); ctx.lineTo(128, y + 10); ctx.lineTo(118, y); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.moveTo(88, 0); ctx.lineTo(168, 0); ctx.lineTo(128, 48); ctx.closePath(); ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makeNameplateSprite(text, accentColor, scaleMul = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 112);

    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    ctx.strokeStyle = accentColor || '#facc15';
    ctx.lineWidth = 6;
    roundRect(ctx, 28, 16, 456, 76, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 35px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 55, 420);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.55 * scaleMul, 0.56 * scaleMul, 1);
    return sprite;
  }

  function attachHat(headGroup, hatType) {
    if (!hatType || hatType === 'none') return;
    if (hatType === 'tigrahauda' || hatType === 'gold_hat') {
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.56, 0.58, 0.14, 16),
        new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.28 })
      );
      brim.position.y = 0.36;
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.78, roughness: 0.2 })
      );
      cone.position.y = 0.9;
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.34, 0.1, 16),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.2, roughness: 0.45 })
      );
      ring.position.y = 0.62;
      const finial = makeBox(0.16, 0.24, 0.26, 0xfef08a, 0.85, 0.18);
      finial.position.y = 1.46;
      headGroup.add(brim, cone, ring, finial);
    } else if (hatType === 'crown') {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.48, 0.24, 16),
        new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 })
      );
      cap.position.y = 0.4;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.18, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.82, roughness: 0.2 })
      );
      band.position.y = 0.4;
      headGroup.add(cap, band);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const spike = makeBox(0.12, 0.26, 0.12, 0xfde047, 0.85, 0.2);
        spike.position.set(Math.cos(ang) * 0.41, 0.59, Math.sin(ang) * 0.41);
        headGroup.add(spike);
      }
    } else if (hatType === 'boryk') {
      const fur = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 0.26, 16),
        new THREE.MeshStandardMaterial({ color: 0x5c2c0e, roughness: 0.92 })
      );
      fur.position.y = 0.36;
      const dome = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.44, 0.38, 16),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.58 })
      );
      dome.position.y = 0.62;
      const feather = makeBox(0.08, 0.44, 0.14, 0xf8fafc, 0.05, 0.8);
      feather.position.set(0.04, 0.92, 0);
      feather.rotation.z = -0.18;
      headGroup.add(fur, dome, feather);
    } else if (hatType === 'ushanka') {
      const crown = makeBox(0.96, 0.38, 0.96, 0x4b5563, 0.05, 0.95);
      crown.position.y = 0.42;
      const frontFlap = makeBox(0.86, 0.34, 0.18, 0x6b7280, 0.05, 0.95);
      frontFlap.position.set(0, 0.4, 0.46);
      const earL = makeBox(0.16, 0.52, 0.46, 0x374151, 0.05, 0.95);
      earL.position.set(-0.5, 0.06, 0);
      const earR = makeBox(0.16, 0.52, 0.46, 0x374151, 0.05, 0.95);
      earR.position.set(0.5, 0.06, 0);
      const star = makeBox(0.18, 0.18, 0.06, 0xef4444, 0.3, 0.3);
      star.position.set(0, 0.44, 0.56);
      headGroup.add(crown, frontFlap, earL, earR, star);
    } else if (hatType === 'officer') {
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.54, 0.46, 0.28, 16),
        new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.52 })
      );
      cap.position.y = 0.44;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.47, 0.47, 0.12, 16),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })
      );
      band.position.y = 0.3;
      const visor = makeBox(0.76, 0.06, 0.44, 0x09090b, 0.55, 0.2);
      visor.position.set(0, 0.24, 0.5);
      visor.rotation.x = 0.15;
      const badge = makeBox(0.14, 0.14, 0.06, 0xfacc15, 0.7, 0.2);
      badge.position.set(0, 0.42, 0.5);
      headGroup.add(cap, band, visor, badge);
    } else if (hatType === 'helmet') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.52, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.78, roughness: 0.25 })
      );
      dome.position.y = 0.16;
      const nose = makeBox(0.08, 0.3, 0.1, 0x64748b, 0.7, 0.3);
      nose.position.set(0, 0.14, 0.5);
      const crest = makeBox(0.14, 0.28, 0.85, 0xdc2626, 0.1, 0.7);
      crest.position.y = 0.66;
      headGroup.add(dome, nose, crest);
    } else if (hatType === 'scholar') {
      const hair = makeBox(0.92, 0.22, 0.92, 0x1c1917, 0.05, 0.85);
      hair.position.y = 0.38;
      const top = makeBox(0.72, 0.22, 0.76, 0x292524, 0.05, 0.85);
      top.position.set(0, 0.52, -0.04);
      const gL = makeBox(0.28, 0.2, 0.05, 0x09090b, 0.4, 0.3);
      gL.position.set(-0.22, 0.06, 0.46);
      const gR = makeBox(0.28, 0.2, 0.05, 0x09090b, 0.4, 0.3);
      gR.position.set(0.22, 0.06, 0.46);
      const bridge = makeBox(0.16, 0.04, 0.05, 0x09090b);
      bridge.position.set(0, 0.09, 0.46);
      headGroup.add(hair, top, gL, gR, bridge);
    }
  }

  function attachItem(handPivot, itemType) {
    if (!itemType || itemType === 'none') return;
    if (itemType === 'sword') {
      const hilt = makeBox(0.36, 0.1, 0.14, 0xfacc15, 0.75, 0.22);
      hilt.position.set(0, -0.42, 0.26);
      const blade = makeBox(0.12, 0.14, 1.38, 0xf1f5f9, 0.9, 0.14);
      blade.position.set(0, -0.42, 0.98);
      handPivot.add(hilt, blade);
    } else if (itemType === 'spear') {
      const shaft = makeBox(0.08, 0.08, 2.55, 0x78350f);
      shaft.position.set(0, -0.42, 0.6);
      const tip = makeBox(0.16, 0.16, 0.44, 0xe2e8f0, 0.9, 0.15);
      tip.position.set(0, -0.42, 1.95);
      handPivot.add(shaft, tip);
    } else if (itemType === 'dombra') {
      const body = makeBox(0.46, 0.58, 0.16, 0xb45309, 0.18, 0.48);
      body.position.set(0, -0.32, 0.38);
      const hole = makeBox(0.16, 0.16, 0.18, 0x451a03);
      hole.position.set(0, -0.32, 0.38);
      const neck = makeBox(0.1, 0.95, 0.1, 0xd97706);
      neck.position.set(0, 0.24, 0.38);
      handPivot.add(body, hole, neck);
    } else if (itemType === 'book') {
      const cover = makeBox(0.58, 0.18, 0.74, 0x1d4ed8);
      cover.position.set(0, -0.4, 0.42);
      const pages = makeBox(0.5, 0.14, 0.66, 0xf8fafc);
      pages.position.set(0, -0.35, 0.42);
      handPivot.add(cover, pages);
    } else if (itemType === 'scroll' || itemType === 'decree') {
      const paper = makeBox(0.58, 0.18, 0.18, 0xfef3c7);
      paper.position.set(0, -0.4, 0.38);
      const capL = makeBox(0.07, 0.22, 0.22, 0xb45309); capL.position.set(-0.3, -0.4, 0.38);
      const capR = makeBox(0.07, 0.22, 0.22, 0xb45309); capR.position.set(0.3, -0.4, 0.38);
      const seal = makeBox(0.16, 0.1, 0.16, 0xdc2626); seal.position.set(0, -0.32, 0.44);
      handPivot.add(paper, capL, capR, seal);
    } else if (itemType === 'sign') {
      const stick = makeBox(0.09, 1.65, 0.09, 0x78350f); stick.position.set(0, 0.35, 0.38);
      const board = makeBox(1.18, 0.72, 0.08, 0xfef08a); board.position.set(0, 1.15, 0.38);
      const stripe = makeBox(0.9, 0.16, 0.1, 0xef4444); stripe.position.set(0, 1.17, 0.4);
      handPivot.add(stick, board, stripe);
    } else if (itemType === 'staff') {
      const staff = makeBox(0.11, 2.35, 0.11, 0x78350f); staff.position.set(0, 0.55, 0.36);
      const orb = makeBox(0.34, 0.34, 0.34, 0xfacc15, 0.85, 0.18); orb.position.set(0, 1.75, 0.36);
      handPivot.add(staff, orb);
    } else if (itemType === 'wheat') {
      const stalk = makeBox(0.3, 0.9, 0.3, 0xfacc15); stalk.position.set(0, -0.25, 0.4);
      handPivot.add(stalk);
    } else if (itemType === 'banner') {
      const pole = makeBox(0.09, 2.55, 0.09, 0xd97706, 0.5, 0.3); pole.position.set(0, 0.75, 0.38);
      const flag = makeBox(1.08, 0.66, 0.08, 0x0ea5e9); flag.position.set(0.54, 1.62, 0.38);
      const sun = makeBox(0.28, 0.28, 0.1, 0xfacc15); sun.position.set(0.54, 1.62, 0.38);
      handPivot.add(pole, flag, sun);
    } else if (itemType === 'bow') {
      const arc = makeBox(0.12, 1.35, 0.28, 0x78350f); arc.position.set(0, -0.18, 0.45);
      const string = makeBox(0.04, 1.32, 0.04, 0xf8fafc); string.position.set(0, -0.18, 0.32);
      handPivot.add(arc, string);
    } else if (itemType === 'coin') {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.18 })
      );
      coin.rotation.z = Math.PI / 2;
      coin.position.set(0, -0.35, 0.42);
      handPivot.add(coin);
    } else if (itemType === 'scales') {
      const pole = makeBox(0.08, 0.8, 0.08, 0xfacc15, 0.8, 0.2); pole.position.set(0, -0.05, 0.42);
      const bar = makeBox(0.82, 0.07, 0.07, 0xfacc15, 0.8, 0.2); bar.position.set(0, 0.35, 0.42);
      const panL = makeBox(0.28, 0.07, 0.28, 0xfde047); panL.position.set(-0.36, 0.08, 0.42);
      const panR = makeBox(0.28, 0.07, 0.28, 0xfde047); panR.position.set(0.36, 0.12, 0.42);
      handPivot.add(pole, bar, panL, panR);
    } else if (itemType === 'magnifier') {
      const handle = makeBox(0.1, 0.6, 0.1, 0x78350f); handle.position.set(0, -0.35, 0.42);
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.28, 0.06, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 })
      );
      rim.position.set(0, 0.15, 0.42);
      handPivot.add(handle, rim);
    }
  }

  function buildRobloxHorse() {
    const g = new THREE.Group();
    const body = makeBox(1.18, 0.86, 2.25, 0x78350f, 0.06, 0.72);
    body.position.set(0, 1.2, 0);
    const chest = makeBox(1.22, 0.68, 0.55, 0x5c2c0e, 0.06, 0.72);
    chest.position.set(0, 1.22, 0.92);
    const saddle = makeBox(1.24, 0.18, 0.92, 0xdc2626, 0.12, 0.5);
    saddle.position.set(0, 1.66, 0);
    const trim = makeBox(1.26, 0.08, 0.96, 0xfacc15, 0.7, 0.25);
    trim.position.set(0, 1.58, 0);

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.55, 0.95);
    const neck = makeBox(0.54, 0.96, 0.62, 0x78350f);
    neck.position.set(0, 0.42, 0.08);
    neck.rotation.x = 0.26;
    const head = makeBox(0.52, 0.48, 0.84, 0x92400e);
    head.position.set(0, 0.82, 0.46);
    const earL = makeBox(0.12, 0.24, 0.12, 0x5c2c0e); earL.position.set(-0.16, 1.12, 0.22);
    const earR = makeBox(0.12, 0.24, 0.12, 0x5c2c0e); earR.position.set(0.16, 1.12, 0.22);
    const mane = makeBox(0.14, 0.76, 0.22, 0x1c1917); mane.position.set(0, 0.55, -0.2);
    neckPivot.add(neck, head, earL, earR, mane);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 1.45, -1.12);
    const tail = makeBox(0.2, 0.92, 0.2, 0x1c1917);
    tail.position.set(0, -0.4, -0.08);
    tail.rotation.x = 0.28;
    tailPivot.add(tail);

    const makeHorseLeg = (lx, lz) => {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.9, lz);
      const limb = makeBox(0.28, 0.92, 0.28, 0x451a03);
      limb.position.y = -0.44;
      const hoof = makeBox(0.32, 0.16, 0.34, 0x18181b);
      hoof.position.set(0, -0.86, 0.02);
      lp.add(limb, hoof);
      g.add(lp);
      return lp;
    };

    const legFL = makeHorseLeg(-0.38, 0.82);
    const legFR = makeHorseLeg(0.38, 0.82);
    const legBL = makeHorseLeg(-0.38, -0.82);
    const legBR = makeHorseLeg(0.38, -0.82);

    g.add(body, chest, saddle, trim, neckPivot, tailPivot);
    g.userData.horseParts = { legFL, legFR, legBL, legBR, neck: neckPivot, tail: tailPivot };
    return g;
  }

  function buildCharacter(spec) {
    const root = new THREE.Group();
    const skin = spec.skin || '#f5c68a';
    const torsoColor = spec.torso || '#2563eb';
    const legsColor = spec.legs || '#1e293b';
    const metal = spec.gold ? 0.68 : 0.08;
    const rough = spec.gold ? 0.24 : 0.64;

    const torsoTex = makeCostumeTexture(spec);

    // Articulated Two-Segment Legs (Thigh + Knee/Shin + Boot)
    const makeArticulatedLeg = (xPos) => {
      const thighPivot = new THREE.Group();
      thighPivot.position.set(xPos, 1.08, 0);
      const thigh = makeBox(0.47, 0.54, 0.5, legsColor, metal * 0.4, rough);
      thigh.position.y = -0.27;
      const kneePivot = new THREE.Group();
      kneePivot.position.y = -0.54;
      const shin = makeBox(0.45, 0.46, 0.48, legsColor, metal * 0.4, rough);
      shin.position.y = -0.23;
      const boot = makeBox(0.5, 0.22, 0.58, '#18181b', 0.15, 0.55);
      boot.position.set(0, -0.45, 0.05);
      kneePivot.add(shin, boot);
      thighPivot.add(thigh, kneePivot);
      return { thighPivot, kneePivot };
    };

    const leftLeg = makeArticulatedLeg(-0.27);
    const rightLeg = makeArticulatedLeg(0.27);

    // Detailed Torso + 3D Coat Hem / Chapan Skirt + Belt
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 1.62, 0);
    const plainTorsoMat = new THREE.MeshStandardMaterial({ color: torsoColor, metalness: metal, roughness: rough });
    const frontTorsoMat = new THREE.MeshStandardMaterial({ map: torsoTex, metalness: metal, roughness: rough });
    const torsoMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.12, 0.58),
      [plainTorsoMat, plainTorsoMat, plainTorsoMat, plainTorsoMat, frontTorsoMat, frontTorsoMat]
    );
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    bodyGroup.add(torsoMesh);

    const belt = makeBox(1.12, 0.16, 0.62, '#451a03', 0.22, 0.55);
    belt.position.y = -0.45;
    const buckle = makeBox(0.26, 0.18, 0.65, '#facc15', 0.8, 0.2);
    buckle.position.y = -0.45;
    bodyGroup.add(belt, buckle);

    // 3D Chapan / Coat Tails + Collar Trim
    if (spec.outfit !== 'suit' || spec.hat === 'officer') {
      const hem = makeBox(1.1, 0.34, 0.6, torsoColor, metal * 0.5, rough);
      hem.position.y = -0.68;
      bodyGroup.add(hem);
    }
    const collar = makeBox(1.08, 0.14, 0.62, spec.gold ? '#fde047' : spec.outfit === 'suit' ? '#0f172a' : '#f59e0b', 0.25, 0.45);
    collar.position.y = 0.52;
    bodyGroup.add(collar);

    if (spec.hat === 'crown' || spec.hat === 'tigrahauda' || spec.hat === 'officer' || spec.hat === 'helmet' || spec.gold) {
      const pColor = spec.hat === 'officer' ? '#facc15' : spec.gold ? '#fde047' : '#94a3b8';
      const pL = makeBox(0.56, 0.18, 0.62, pColor, 0.72, 0.25);
      pL.position.set(-0.78, 0.5, 0);
      pL.rotation.z = 0.12;
      const pR = makeBox(0.56, 0.18, 0.62, pColor, 0.72, 0.25);
      pR.position.set(0.78, 0.5, 0);
      pR.rotation.z = -0.12;
      bodyGroup.add(pL, pR);
    }

    let capeMesh = null;
    if (spec.cape || spec.hat === 'crown' || spec.hat === 'tigrahauda' || spec.gold) {
      capeMesh = makeBox(1.08, 1.62, 0.08, spec.cape || '#991b1b', 0.12, 0.78);
      capeMesh.position.set(0, -0.22, -0.35);
      capeMesh.rotation.x = 0.14;
      bodyGroup.add(capeMesh);
    }

    // Articulated Two-Segment Arms (Shoulder + Elbow/Forearm + Hand)
    const makeArticulatedArm = (xPos) => {
      const armPivot = new THREE.Group();
      armPivot.position.set(xPos, 2.08, 0);
      const upper = makeBox(0.45, 0.52, 0.47, spec.arm || torsoColor, metal * 0.5, rough);
      upper.position.y = -0.24;
      const cuff = makeBox(0.47, 0.1, 0.49, '#facc15', 0.4, 0.4);
      cuff.position.y = -0.48;
      const elbowPivot = new THREE.Group();
      elbowPivot.position.y = -0.5;
      const forearm = makeBox(0.43, 0.42, 0.45, spec.arm || torsoColor, metal * 0.5, rough);
      forearm.position.y = -0.2;
      const hand = makeBox(0.42, 0.24, 0.44, skin, 0.04, 0.65);
      hand.position.y = -0.45;
      elbowPivot.add(forearm, hand);
      armPivot.add(upper, cuff, elbowPivot);
      return { armPivot, elbowPivot };
    };

    const leftArm = makeArticulatedArm(-0.8);
    const rightArm = makeArticulatedArm(0.8);
    attachItem(rightArm.elbowPivot, spec.item);

    // Sculpted Roblox R6 Head + Glossy Face
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.68, 0);
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.23, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: skin, roughness: 0.6 })
    );
    neck.position.y = -0.44;
    headGroup.add(neck);

    const headMat = new THREE.MeshStandardMaterial({ color: skin, metalness: metal * 0.35, roughness: 0.52 });
    const headCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.54, 24), headMat);
    const headTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 0.15, 24), headMat); headTop.position.y = 0.34;
    const headBot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 0.15, 24), headMat); headBot.position.y = -0.34;
    headCyl.castShadow = true;
    headGroup.add(headCyl, headTop, headBot);

    const faceTex = makeRobloxFaceTexture(skin, spec.face || 'happy');
    const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.32 });
    const faceCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.456, 0.456, 0.55, 24, 1, true, -Math.PI * 0.34, Math.PI * 0.68),
      faceMat
    );
    headGroup.add(faceCyl);

    if (spec.beard) {
      const beardColor = spec.beard === 'white' ? 0xe2e8f0 : 0x1c1917;
      const beard = makeBox(0.56, 0.36, 0.2, beardColor);
      beard.position.set(0, -0.34, 0.39);
      headGroup.add(beard);
    }

    attachHat(headGroup, spec.hat);

    const charBody = new THREE.Group();
    charBody.add(leftLeg.thighPivot, rightLeg.thighPivot, bodyGroup, leftArm.armPivot, rightArm.armPivot, headGroup);

    let horse = null;
    if (spec.ride) {
      horse = buildRobloxHorse();
      root.add(horse);
      charBody.position.set(0, 1.44, -0.05);
      leftLeg.thighPivot.rotation.set(-0.68, 0, 0.35);
      leftLeg.kneePivot.rotation.x = 0.55;
      rightLeg.thighPivot.rotation.set(-0.68, 0, -0.35);
      rightLeg.kneePivot.rotation.x = 0.55;
    }

    root.add(charBody);

    // Subtle heroic golden ground aura ring for focal leaders
    if (spec.gold && !spec.isSquad) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.95, 1.22, 28),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      root.add(ring);
    }

    let headTopY = (spec.ride ? 1.44 : 0) + (spec.hat && spec.hat.includes('tigra') ? 4.35 : 3.76);
    if (spec.name) {
      const plate = makeNameplateSprite(spec.name, spec.plateColor || '#facc15', spec.scale || 1);
      plate.position.set(0, headTopY, 0);
      root.add(plate);
    }

    const scale = spec.scale || 1;
    root.scale.setScalar(scale);

    return {
      root,
      charBody,
      horse,
      cape: capeMesh,
      legL: leftLeg.thighPivot,
      kneeL: leftLeg.kneePivot,
      legR: rightLeg.thighPivot,
      kneeR: rightLeg.kneePivot,
      armL: leftArm.armPivot,
      elbowL: leftArm.elbowPivot,
      armR: rightArm.armPivot,
      elbowR: rightArm.elbowPivot,
      head: headGroup,
      body: bodyGroup,
      faceMat,
      skin,
      name: spec.name || '',
      speech: spec.speech || '',
      headTopY: headTopY * scale,
      baseX: spec.x || 0,
      baseZ: spec.z || 0,
      baseRotY: spec.rotY !== undefined ? spec.rotY : 0,
      role: spec.role || 'hero',
      hasItem: Boolean(spec.item && spec.item !== 'none'),
      ride: Boolean(spec.ride),
      isSquad: Boolean(spec.isSquad),
    };
  }

  function spawnFormation(formationName) {
    if (!formationName) return;

    const addSquadUnit = (spec) => {
      const unit = buildCharacter(Object.assign({ scale: 0.74, isSquad: true }, spec));
      unit.root.position.set(unit.baseX, 0, unit.baseZ);
      unit.root.rotation.y = unit.baseRotY;
      stageGroup.add(unit.root);
      actors.push(unit);
    };

    if (formationName === 'cavalry_wings') {
      const wings = [
        [-4.8, -2.5], [-3.6, -4.0], [-6.0, -4.0],
        [-1.1, -3.2], [1.1, -3.2], [0, -4.8],
        [4.8, -2.5], [3.6, -4.0], [6.0, -4.0],
      ];
      wings.forEach(([wx, wz], idx) => {
        addSquadUnit({
          x: wx, z: wz,
          ride: true,
          torso: idx % 3 === 0 ? '#991b1b' : '#b91c1c',
          hat: 'helmet',
          face: 'angry',
          item: idx % 2 === 0 ? 'spear' : 'banner',
        });
      });
    } else if (formationName === 'army_both') {
      [-5.2, -4.0, -2.8].forEach((ax, i) => {
        addSquadUnit({ x: ax, z: -2.0 - (i % 2) * 1.1, rotY: 0.35, torso: '#ca8a04', hat: 'tigrahauda', face: 'angry', item: 'spear' });
      });
      [2.8, 4.0, 5.2].forEach((ax, i) => {
        addSquadUnit({ x: ax, z: -2.0 - (i % 2) * 1.1, rotY: -0.35, torso: '#1e3a8a', hat: 'helmet', face: 'angry', item: 'spear' });
      });
    } else if (formationName === 'army_left' || formationName === 'army_right') {
      const dir = formationName === 'army_left' ? -1 : 1;
      [1.8, 3.3, 4.8, 2.5, 4.1].forEach((ax, i) => {
        addSquadUnit({
          x: dir * ax,
          z: -1.6 - Math.floor(i / 2) * 1.3,
          torso: dir < 0 ? '#dc2626' : '#1e3a8a',
          hat: dir < 0 ? 'helmet' : 'officer',
          face: 'angry',
          item: i % 2 === 0 ? 'spear' : 'sword',
        });
      });
    } else if (formationName === 'crowd_protest') {
      [-4.6, -3.1, -1.6, 1.6, 3.1, 4.6].forEach((cx, i) => {
        addSquadUnit({
          x: cx,
          z: -1.8 - (i % 2) * 1.0,
          torso: i % 2 === 0 ? '#3f3f46' : '#1d4ed8',
          hat: i % 2 === 0 ? 'ushanka' : 'none',
          face: 'angry',
          item: 'sign',
        });
      });
    } else if (formationName === 'crowd_nomads') {
      [-4.8, -2.4, 2.4, 4.8].forEach((nx, i) => {
        addSquadUnit({
          x: nx,
          z: -2.4 - (i % 2) * 1.2,
          ride: i % 2 === 0,
          torso: '#0284c7',
          hat: 'boryk',
          face: 'happy',
          item: 'banner',
        });
      });
    }
  }

  function buildTree(x, z, b, variant = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunk = makeBox(0.46, 2.2, 0.46, b.treeTrunk, 0.02, 0.9);
    trunk.position.y = 1.1;
    const roots = makeBox(0.85, 0.35, 0.85, b.treeTrunk, 0.02, 0.9);
    roots.position.y = 0.16;
    g.add(trunk, roots);

    const canopy = new THREE.Group();
    canopy.position.y = 2.0;
    if (variant % 2 === 0) {
      // Conifer pine tiers
      [
        [2.2, 1.1, 2.2, 0.5],
        [1.6, 1.0, 1.6, 1.35],
        [0.95, 0.85, 0.95, 2.1],
      ].forEach(([w, h, d, y]) => {
        const tier = makeBox(w, h, d, b.treeLeaf, 0.04, 0.82);
        tier.position.y = y;
        canopy.add(tier);
      });
    } else {
      // Broad steppe birch / poplar crown
      const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: b.treeLeaf, roughness: 0.85 }));
      c1.position.y = 0.9;
      c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82, 0), new THREE.MeshStandardMaterial({ color: b.treeLeaf, roughness: 0.85 }));
      c2.position.set(0.45, 1.65, 0.2);
      c2.castShadow = true;
      canopy.add(c1, c2);
    }
    g.add(canopy);
    animProps.push({ kind: 'sway', mesh: canopy, phase: x * 0.7 });
    return g;
  }

  function buildCampfire(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    for (let i = 0; i < 4; i++) {
      const log = makeBox(1.0, 0.22, 0.24, 0x5c3a21);
      log.position.y = 0.12;
      log.rotation.y = (i * Math.PI) / 4;
      g.add(log);
    }
    const flame1 = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.72, 0.44), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    flame1.position.y = 0.5;
    const flame2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.48, 0.26), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    flame2.position.y = 0.82;
    g.add(flame1, flame2);
    animProps.push({ kind: 'fire', meshes: [flame1, flame2] });
    return g;
  }

  function buildProp(propSpec) {
    const type = typeof propSpec === 'string' ? propSpec : propSpec.type;
    const x = propSpec.x !== undefined ? propSpec.x : 0;
    const z = propSpec.z !== undefined ? propSpec.z : -5.4;
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    if (type === 'yurt') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 1.6, 20), new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 }));
      base.position.y = 0.8; base.castShadow = true;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.26, 20), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }));
      band.position.y = 1.42;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.3, 1.4, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.8 }));
      roof.position.y = 2.28;
      const shanyrak = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 }));
      shanyrak.position.y = 2.94;
      const door = makeBox(0.95, 1.28, 0.28, 0x78350f); door.position.set(0, 0.64, 2.12);
      g.add(base, band, roof, shanyrak, door);
      g.add(buildCampfire(2.8, 1.8));
    } else if (type === 'kurgan') {
      const m1 = makeTexturedBox(6.4, 1.0, 5.4, 'kurgan', '#3f6212', '#2b470c'); m1.position.y = 0.5;
      const m2 = makeTexturedBox(4.5, 1.0, 3.8, 'kurgan', '#4d7c0f', '#365314'); m2.position.y = 1.5;
      const m3 = makeTexturedBox(2.6, 0.9, 2.2, 'kurgan', '#65a30d', '#4d7c0f'); m3.position.y = 2.45;
      const relic = makeBox(0.75, 1.25, 0.75, 0xfacc15, 0.88, 0.16); relic.position.y = 3.58;
      [-3.6, 3.6].forEach((bx) => {
        const st = makeBox(0.55, 1.65, 0.45, 0x94a3b8); st.position.set(bx, 0.82, 1.8); g.add(st);
      });
      g.add(m1, m2, m3, relic);
      g.userData.spinChild = relic;
    } else if (type === 'mammoth') {
      const body = makeBox(2.2, 1.8, 3.0, 0x78350f, 0.05, 0.95); body.position.set(0, 1.8, 0);
      const head = makeBox(1.5, 1.4, 1.4, 0x5c2c0e); head.position.set(0, 2.3, 1.7);
      const trunk = makeBox(0.4, 1.4, 0.4, 0x5c2c0e); trunk.position.set(0, 1.3, 2.4); trunk.rotation.x = -0.35;
      [-0.5, 0.5].forEach((tx) => {
        const tusk = makeBox(0.18, 0.22, 1.5, 0xfef3c7); tusk.position.set(tx, 1.65, 2.6); tusk.rotation.x = -0.3; g.add(tusk);
      });
      [[-0.7, -0.9], [0.7, -0.9], [-0.7, 0.9], [0.7, 0.9]].forEach(([lx, lz]) => {
        const leg = makeBox(0.5, 1.2, 0.5, 0x451a03); leg.position.set(lx, 0.6, lz); g.add(leg);
      });
      g.add(body, head, trunk);
    } else if (type === 'cave_fire') {
      const archL = makeBox(1.8, 3.4, 2.2, 0x57534e); archL.position.set(-2.2, 1.7, 0);
      const archR = makeBox(1.8, 3.4, 2.2, 0x57534e); archR.position.set(2.2, 1.7, 0);
      const roof = makeBox(6.4, 1.2, 2.4, 0x44403c); roof.position.set(0, 3.8, 0);
      g.add(archL, archR, roof, buildCampfire(0, 1.5));
    } else if (type === 'furnace') {
      const base = makeBox(2.4, 2.2, 2.4, 0x78716c); base.position.y = 1.1;
      const top = makeBox(1.6, 1.2, 1.6, 0x57534e); top.position.y = 2.8;
      const glow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.2), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      glow.position.set(0, 0.9, 1.22);
      g.add(base, top, glow);
      animProps.push({ kind: 'fire', meshes: [glow] });
    } else if (type === 'petroglyph') {
      [-2.0, 0, 2.0].forEach((px, i) => {
        const slab = makeBox(1.5, 2.6 + (i === 1 ? 0.6 : 0), 0.45, 0x78716c); slab.position.set(px, 1.3, 0);
        const sunArt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        sunArt.position.set(px, 1.6, 0.24);
        g.add(slab, sunArt);
      });
    } else if (type === 'decree') {
      const paper = makeBox(2.2, 3.0, 0.22, 0xfef3c7); paper.position.y = 1.8;
      const rodTop = makeBox(2.7, 0.25, 0.35, 0x92400e); rodTop.position.y = 3.35;
      const rodBot = makeBox(2.7, 0.25, 0.35, 0x92400e); rodBot.position.y = 0.25;
      const seal = makeBox(0.65, 0.65, 0.28, 0xdc2626); seal.position.set(0.55, 0.95, 0.05);
      const line1 = makeBox(1.5, 0.14, 0.25, 0x1e293b); line1.position.set(0, 2.5, 0);
      const line2 = makeBox(1.5, 0.14, 0.25, 0x1e293b); line2.position.set(0, 2.0, 0);
      g.add(paper, rodTop, rodBot, seal, line1, line2);
    } else if (type === 'scales') {
      const pole = makeBox(0.24, 3.4, 0.24, 0xfacc15, 0.8, 0.2); pole.position.y = 1.7;
      const bar = makeBox(3.0, 0.18, 0.18, 0xfacc15, 0.8, 0.2); bar.position.y = 3.3;
      const panL = makeBox(1.0, 0.2, 1.0, 0xfde047, 0.8, 0.2); panL.position.set(-1.3, 2.1, 0);
      const panR = makeBox(1.0, 0.2, 1.0, 0xfde047, 0.8, 0.2); panR.position.set(1.3, 2.3, 0);
      g.add(pole, bar, panL, panR);
    } else if (type === 'prison') {
      const tower = makeBox(1.8, 4.6, 1.8, 0x78350f); tower.position.set(-2.5, 2.3, 0);
      const roof = makeBox(2.4, 0.5, 2.4, 0x451a03); roof.position.set(-2.5, 4.8, 0);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 4.0, 12),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.25 })
      );
      beam.position.set(-1.2, 2.6, 1.2); beam.rotation.z = 0.6;
      const fence = makeBox(7.2, 1.8, 0.14, 0x475569); fence.position.set(1.0, 0.9, 0.5);
      g.add(tower, roof, beam, fence);
    } else if (type === 'train') {
      const rail1 = makeBox(9.0, 0.12, 0.14, 0x334155); rail1.position.set(0, 0.06, 0.6);
      const rail2 = makeBox(9.0, 0.12, 0.14, 0x334155); rail2.position.set(0, 0.06, -0.6);
      const loco = makeBox(3.4, 1.5, 1.5, 0x1e293b); loco.position.set(-1.2, 1.0, 0);
      const cab = makeBox(1.5, 2.2, 1.6, 0x991b1b); cab.position.set(0.2, 1.35, 0);
      const stack = makeBox(0.45, 1.0, 0.45, 0x09090b); stack.position.set(-2.3, 2.1, 0);
      const smoke = makeBox(0.7, 0.5, 0.7, 0xe2e8f0); smoke.position.set(-2.3, 2.9, 0);
      g.add(rail1, rail2, loco, cab, stack, smoke);
      g.userData.smoke = [smoke];
    } else if (type === 'press') {
      const base = makeBox(2.6, 1.4, 1.8, 0x334155); base.position.y = 0.7;
      const top = makeBox(2.2, 0.9, 1.4, 0x1e293b); top.position.y = 2.0;
      const stack = makeBox(1.0, 0.9, 0.8, 0xf8fafc); stack.position.set(2.1, 0.45, 0.2);
      g.add(base, top, stack);
    } else if (type === 'flag_kz') {
      const pole = makeBox(0.16, 4.8, 0.16, 0xfacc15, 0.75, 0.22); pole.position.y = 2.4;
      const flag = makeBox(2.6, 1.4, 0.1, 0x0ea5e9); flag.position.set(1.3, 4.0, 0);
      const sun = makeBox(0.55, 0.55, 0.14, 0xfacc15); sun.position.set(1.3, 4.0, 0);
      g.add(pole, flag, sun);
    } else if (type === 'monument') {
      const body = makeTexturedBox(4.2, 2.8, 3.0, 'city_ancient', '#d97706', '#b45309'); body.position.y = 1.4;
      const arch = makeBox(1.6, 2.2, 0.4, 0x451a03); arch.position.set(0, 1.1, 1.45);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.32, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.28, metalness: 0.2 })
      );
      dome.position.y = 3.25;
      g.add(body, arch, dome);
    } else if (type === 'oil_rig') {
      const tower = makeBox(1.4, 4.2, 1.4, 0x334155); tower.position.y = 2.1;
      const beam = makeBox(3.4, 0.35, 0.35, 0xfacc15); beam.position.set(0, 3.4, 0);
      g.add(tower, beam);
    } else if (type === 'factory') {
      const hall = makeTexturedBox(5.2, 2.4, 3.0, 'city_soviet', '#64748b', '#475569'); hall.position.y = 1.2;
      for (let wx = -1.8; wx <= 1.8; wx += 0.9) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.7, 0.1), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        win.position.set(wx, 1.35, 1.52); g.add(win);
      }
      const stack1 = makeBox(0.6, 4.2, 0.6, 0x7f1d1d); stack1.position.set(-1.5, 2.9, -0.4);
      const stack2 = makeBox(0.6, 3.6, 0.6, 0x991b1b); stack2.position.set(0.3, 2.6, -0.4);
      const smoke1 = makeBox(0.9, 0.6, 0.9, 0xe2e8f0); smoke1.position.set(-1.5, 5.2, -0.4);
      const smoke2 = makeBox(0.8, 0.55, 0.8, 0xcbd5e1); smoke2.position.set(0.3, 4.7, -0.4);
      g.add(hall, stack1, stack2, smoke1, smoke2);
      g.userData.smoke = [smoke1, smoke2];
    } else if (type === 'nuke') {
      const stem = makeBox(1.2, 3.8, 1.2, 0xfef3c7); stem.position.y = 1.9;
      const ring = makeBox(2.8, 0.4, 2.8, 0xf97316); ring.position.y = 2.4;
      const cap1 = makeBox(4.2, 1.4, 4.2, 0xea580c); cap1.position.y = 4.2;
      const cap2 = makeBox(2.8, 0.95, 2.8, 0xfacc15); cap2.position.y = 5.1;
      g.add(stem, ring, cap1, cap2);
      g.userData.pulse = true;
    } else if (type === 'tank') {
      const tracks = makeBox(3.4, 0.8, 2.1, 0x1e293b); tracks.position.y = 0.4;
      const hull = makeBox(3.1, 0.68, 1.78, 0x3f6212); hull.position.y = 1.1;
      const turret = makeBox(1.6, 0.72, 1.36, 0x4d7c0f); turret.position.set(-0.2, 1.76, 0);
      const barrel = makeBox(2.1, 0.2, 0.2, 0x365314); barrel.position.set(1.3, 1.82, 0);
      g.add(tracks, hull, turret, barrel);
    } else if (type === 'tractor') {
      const body = makeBox(2.3, 0.95, 1.35, 0xdc2626); body.position.y = 0.88;
      const cab = makeBox(1.15, 1.15, 1.25, 0xfacc15); cab.position.set(-0.45, 1.85, 0);
      const wheelBack = makeBox(1.05, 1.05, 1.6, 0x18181b); wheelBack.position.set(-0.55, 0.52, 0);
      const wheelFront = makeBox(0.68, 0.68, 1.5, 0x18181b); wheelFront.position.set(0.75, 0.34, 0);
      g.add(body, cab, wheelBack, wheelFront);
    } else if (type === 'fortress') {
      const wall = makeTexturedBox(5.8, 2.3, 1.1, 'city_ancient', '#b45309', '#92400e'); wall.position.y = 1.15;
      const towerL = makeTexturedBox(1.5, 3.6, 1.5, 'city_ancient', '#92400e', '#78350f'); towerL.position.set(-2.6, 1.8, 0);
      const towerR = makeTexturedBox(1.5, 3.6, 1.5, 'city_ancient', '#92400e', '#78350f'); towerR.position.set(2.6, 1.8, 0);
      const gate = makeBox(1.4, 1.65, 1.16, 0x451a03); gate.position.y = 0.82;
      g.add(wall, towerL, towerR, gate);
    } else if (type === 'school') {
      const bld = makeTexturedBox(4.2, 2.4, 2.6, 'parliament', '#fef3c7', '#fde68a'); bld.position.y = 1.2;
      const roof = makeBox(4.6, 0.6, 2.9, 0x1d4ed8); roof.position.y = 2.65;
      const door = makeBox(0.9, 1.35, 0.2, 0x78350f); door.position.set(0, 0.68, 1.32);
      g.add(bld, roof, door);
    } else if (type === 'coin') {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.7, 0.7, 0.24, 18),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.16 })
      );
      coin.rotation.x = Math.PI / 2; coin.position.y = 1.6;
      g.add(coin);
      g.userData.spinChild = coin;
    } else if (type === 'horse') {
      g.add(buildRobloxHorse());
    } else if (type === 'wheat_field') {
      for (let i = -2; i <= 2; i++) {
        for (let j = -1; j <= 1; j++) {
          const w = makeBox(0.28, 0.95, 0.28, 0xfacc15); w.position.set(i * 0.72, 0.48, j * 0.72); g.add(w);
        }
      }
    }

    return g;
  }

  function buildMapTable(mapConfig) {
    clearGroup(worldGroup);
    clearGroup(stageGroup);
    clearGroup(propsGroup);
    clearGroup(particlesGroup);
    actors = [];
    propObjects = [];
    animProps = [];
    particles = [];

    scene.fog = new THREE.FogExp2(0x090d16, 0.015);
    if (skyDome) scene.remove(skyDome);
    skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x090d16, side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    const MAP_W = 14.4;
    const MAP_H = 9.0;

    const floor = makeBox(50, 0.4, 50, 0x070b14); floor.position.y = -0.35;
    const frame = makeBox(MAP_W + 0.75, 0.48, MAP_H + 0.75, 0x451a03, 0.25, 0.65); frame.position.y = -0.04;
    const trim = makeBox(MAP_W + 0.38, 0.52, MAP_H + 0.38, 0xb45309, 0.72, 0.3); trim.position.y = -0.02;

    const mapTex = KazakhstanMap.createMapTexture(mapConfig || {});
    const mapPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(MAP_W, MAP_H),
      new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.5 })
    );
    mapPlane.rotation.x = -Math.PI / 2;
    mapPlane.position.y = 0.26;
    mapPlane.receiveShadow = true;
    worldGroup.add(floor, frame, trim, mapPlane);

    const pins = (mapConfig && mapConfig.pins) || [];
    pins.forEach((pinItem) => {
      const label = typeof pinItem === 'string' ? pinItem : pinItem.name;
      const color = typeof pinItem === 'object' && pinItem.color ? pinItem.color : '#facc15';
      const [nx, ny] = KazakhstanMap.resolvePlace(typeof pinItem === 'object' && pinItem.pos ? pinItem.pos : label);
      const wx = (nx - 0.5) * MAP_W;
      const wz = (ny - 0.5) * MAP_H;

      const pinGroup = new THREE.Group();
      pinGroup.position.set(wx, 0.28, wz);

      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), new THREE.MeshBasicMaterial({ color }));
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.35, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78 }));
      beam.position.y = 0.7;

      const sprite = makeNameplateSprite(label, color, 0.76);
      sprite.position.y = 1.58;

      pinGroup.add(disc, beam, sprite);
      propsGroup.add(pinGroup);
      animProps.push({ kind: 'beacon', mesh: beam });
    });

    const fires = (mapConfig && mapConfig.firePins) || [];
    fires.forEach((fItem) => {
      const label = typeof fItem === 'string' ? fItem : fItem.name;
      const [nx, ny] = KazakhstanMap.resolvePlace(typeof fItem === 'object' && fItem.pos ? fItem.pos : label);
      const wx = (nx - 0.5) * MAP_W;
      const wz = (ny - 0.5) * MAP_H;
      const fg = buildCampfire(wx, wz);
      fg.position.y = 0.26;
      fg.scale.setScalar(0.65);
      propsGroup.add(fg);

      if (label) {
        const sp = makeNameplateSprite(label, '#ef4444', 0.72);
        sp.position.set(wx, 1.65, wz);
        propsGroup.add(sp);
      }
    });
  }

  function rebuildDiorama(biomeName) {
    currentBiome = biomeName || 'steppe';
    const b = BIOMES[currentBiome] || BIOMES.steppe;

    clearGroup(worldGroup);
    animProps = [];
    scene.fog = new THREE.FogExp2(b.fog, 0.012);

    if (rimLight) {
      rimLight.color.setHex(b.rimColor || 0xfde68a);
      rimLight.intensity = b.rimInt || 0.8;
    }

    if (skyDome) scene.remove(skyDome);
    skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(95, 24, 16),
      new THREE.MeshBasicMaterial({ map: makeSkyTexture(b), side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    const groundGeo = new THREE.PlaneGeometry(140, 140);
    const groundTex = getTerrainTexture(currentBiome, b.ground, b.alt, 28, 28);
    const groundMesh = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.9 }));
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    worldGroup.add(groundMesh);

    if (currentBiome === 'parliament') {
      // Ceremonial crimson carpet & golden pillars
      const carpet = makeBox(4.2, 0.05, 18, '#991b1b', 0.1, 0.85);
      carpet.position.set(0, 0.03, -2.0);
      const trimL = makeBox(0.22, 0.06, 18, '#facc15', 0.65, 0.3); trimL.position.set(-2.1, 0.035, -2.0);
      const trimR = makeBox(0.22, 0.06, 18, '#facc15', 0.65, 0.3); trimR.position.set(2.1, 0.035, -2.0);
      worldGroup.add(carpet, trimL, trimR);
      [-5.5, 5.5].forEach((px) => {
        const col = makeBox(1.0, 5.2, 1.0, '#e2e8f0', 0.15, 0.45);
        col.position.set(px, 2.6, -7.8);
        const cap = makeBox(1.3, 0.35, 1.3, '#facc15', 0.7, 0.25);
        cap.position.set(px, 5.2, -7.8);
        worldGroup.add(col, cap);
      });
    } else if (currentBiome === 'city_soviet' || currentBiome === 'imperial') {
      const road = makeBox(120, 0.08, 4.4, '#272f3a', 0.05, 0.85);
      road.position.set(0, 0.04, -2.5);
      worldGroup.add(road);
      for (let rx = -32; rx <= 32; rx += 4.5) {
        const dash = makeBox(2.1, 0.1, 0.26, '#e2e8f0');
        dash.position.set(rx, 0.06, -2.5);
        worldGroup.add(dash);
      }
      // Glowing street lanterns + classic buildings
      [-6.5, 6.5].forEach((lx) => {
        const post = makeBox(0.18, 3.8, 0.18, '#18181b', 0.5, 0.4);
        post.position.set(lx, 1.9, -4.8);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        bulb.position.set(lx, 3.9, -4.8);
        worldGroup.add(post, bulb);
      });
      [-14, 14].forEach((bx) => {
        const apt = makeTexturedBox(7.2, 6.4, 4.0, 'city_soviet', '#64748b', '#475569');
        apt.position.set(bx, 3.2, -13);
        worldGroup.add(apt);
        for (let wy = 1.6; wy <= 5.0; wy += 1.6) {
          for (let wx = -2.2; wx <= 2.2; wx += 1.45) {
            const w = new THREE.Mesh(
              new THREE.BoxGeometry(0.75, 0.85, 0.12),
              new THREE.MeshBasicMaterial({ color: (wx + wy) % 2 === 0 ? 0xfef08a : 0x1e293b })
            );
            w.position.set(bx + wx, wy, -10.95);
            worldGroup.add(w);
          }
        }
      });
    } else {
      const bank = makeBox(120, 0.06, 4.6, b.bank);
      bank.position.set(0, 0.02, -9.8);
      const river = new THREE.Mesh(
        new THREE.BoxGeometry(120, 0.1, 2.8),
        new THREE.MeshStandardMaterial({ color: b.river, roughness: 0.22, metalness: 0.25 })
      );
      river.position.set(0, 0.05, -9.8);
      const bridge = makeBox(3.4, 0.28, 4.6, '#78350f');
      bridge.position.set(0, 0.18, -9.8);
      worldGroup.add(bank, river, bridge);
    }

    // Foreground & midground boulders & grass tufts for richer cinematic depth
    [
      [-7.8, 0.28, -2.5, 0.9, 0.55, 0.8],
      [7.6, 0.24, -2.1, 0.85, 0.48, 0.75],
      [-5.6, 0.18, 2.8, 0.55, 0.35, 0.5],
      [5.9, 0.2, 2.9, 0.6, 0.38, 0.55],
    ].forEach(([rx, ry, rz, rw, rh, rd]) => {
      const rock = makeBox(rw, rh, rd, currentBiome === 'desert' ? '#9a6b3b' : '#64748b', 0.04, 0.9);
      rock.position.set(rx, ry, rz);
      rock.rotation.y = rx * 0.4;
      worldGroup.add(rock);
    });

    const hills = [
      [-14, 0.7, -14, 10, 1.4, 8], [-17, 1.8, -16, 6, 1.6, 6],
      [14, 0.7, -14, 10, 1.4, 8], [18, 2.0, -17, 7, 1.8, 6],
      [-12, 0.5, 5, 5, 1.0, 5], [12, 0.5, 5, 5, 1.0, 5],
    ];
    hills.forEach(([hx, hy, hz, hw, hh, hd]) => {
      const h = makeTexturedBox(hw, hh, hd, currentBiome, b.hill, b.alt);
      h.position.set(hx, hy, hz);
      worldGroup.add(h);
    });

    const mountains = [
      [-32, 6, -36, 22, 14, 14], [-12, 9, -40, 26, 20, 16],
      [12, 8, -38, 24, 18, 14], [34, 7, -35, 20, 15, 14],
    ];
    mountains.forEach(([mx, my, mz, mw, mh, md]) => {
      const body = makeBox(mw, mh, md, b.mountain, 0.05, 0.95);
      body.position.set(mx, my, mz);
      const cap = makeBox(mw * 0.58, mh * 0.28, md * 0.62, b.peak, 0.05, 0.9);
      cap.position.set(mx, my + mh * 0.45, mz);
      worldGroup.add(body, cap);
    });

    [[-9.2, -5.5], [-11.5, -1.8], [9.4, -5.8], [11.6, -2.2], [-7.4, -13.2], [7.8, -13.5]].forEach(([tx, tz], idx) => {
      worldGroup.add(buildTree(tx, tz, b, idx));
    });

    const sun = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.5, 5.5), new THREE.MeshBasicMaterial({ color: b.sun, fog: false }));
    sun.position.set(22, 26, -42);
    worldGroup.add(sun);

    [[-18, 16, -26, 7], [2, 19, -30, 9], [22, 15, -24, 6]].forEach(([cx, cy, cz, cw], i) => {
      const cg = new THREE.Group();
      const c1 = new THREE.Mesh(new THREE.BoxGeometry(cw, 1.3, 2.8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }));
      const c2 = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.6, 1.1, 2.2), new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.88 }));
      c2.position.set(0.4, 0.9, 0);
      cg.add(c1, c2);
      cg.position.set(cx, cy, cz);
      worldGroup.add(cg);
      animProps.push({ kind: 'cloud', mesh: cg, baseX: cx, speed: 0.35 + i * 0.1 });
    });
  }

  function clearGroup(grp) {
    while (grp.children.length > 0) grp.remove(grp.children[0]);
  }

  function spawnParticles(count, colorHex, origin, kind = 'burst') {
    for (let i = 0; i < count; i++) {
      const size = kind === 'snow' || kind === 'mote' ? 0.12 : 0.17 + Math.random() * 0.22;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: kind === 'mote' ? 0.65 : 0.95 })
      );
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * (kind === 'snow' || kind === 'mote' ? 18 : 1.6),
        origin.y + Math.random() * (kind === 'snow' ? 8 : 1.4),
        origin.z + (Math.random() - 0.5) * (kind === 'snow' || kind === 'mote' ? 12 : 1.6)
      );
      particlesGroup.add(mesh);
      particles.push({
        mesh,
        vx: kind === 'mote' ? (Math.random() - 0.5) * 0.7 : (Math.random() - 0.5) * (kind === 'snow' ? 1.6 : 7.5),
        vy: kind === 'snow' ? -(1.4 + Math.random() * 1.6) : kind === 'mote' ? 0.35 + Math.random() * 0.5 : kind === 'confetti' ? 5.5 + Math.random() * 6 : 3 + Math.random() * 5.5,
        vz: kind === 'mote' ? (Math.random() - 0.5) * 0.7 : (Math.random() - 0.5) * (kind === 'snow' ? 1.2 : 7.5),
        gravity: kind === 'snow' ? 0.3 : kind === 'mote' ? -0.15 : 13.5,
        life: kind === 'snow' || kind === 'mote' ? 3.8 + Math.random() * 1.5 : 0.8 + Math.random() * 0.6,
      });
    }
  }

  function spawnShockwave(colorHex = 0xfacc15) {
    if (!particlesGroup) return;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.75, 28),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.14, 0);
    particlesGroup.add(ring);
    shockwaves.push({ mesh: ring, life: 0.72, maxLife: 0.72 });
  }

  function spawnWorldPop(text, accentColor = '#facc15') {
    if (!particlesGroup || !text) return;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 8;
    roundRect(ctx, 20, 16, 600, 108, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 320, 72, 560);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set((Math.random() - 0.5) * 1.2, 4.35, 0.6);
    sprite.scale.set(4.8, 1.05, 1);
    particlesGroup.add(sprite);
    worldPops.push({ sprite, mat, life: 2.2, maxLife: 2.2 });
  }

  function loadScene(sceneConfig) {
    if (!scene) return;
    currentSceneConfig = sceneConfig;
    sceneElapsed = 0;
    beatElapsed = 0;
    suspenseDim = 0;
    clashSparkTimer = 0;
    camSnapFrames = 2;

    if (sceneConfig.mode === 'map' || sceneConfig.map) {
      currentMode = 'map';
      currentCamMode = 'map_top';
      worldPops = [];
      shockwaves = [];
      buildMapTable(sceneConfig.map || {});
      spawnParticles(16, 0x38bdf8, new THREE.Vector3(0, 1.5, 0));
      return;
    }

    currentMode = 'diorama';
    clearGroup(stageGroup);
    clearGroup(propsGroup);
    clearGroup(particlesGroup);
    actors = [];
    propObjects = [];
    particles = [];
    worldPops = [];
    shockwaves = [];

    const biomeName = sceneConfig.biome || 'steppe';
    rebuildDiorama(biomeName);

    currentAction = sceneConfig.action || 'idle_talk';
    currentCamMode = sceneConfig.cam || 'wide';

    const actorSpecs = sceneConfig.actors || [];
    const n = actorSpecs.length;
    const spacing = n >= 4 ? 2.85 : n === 3 ? 3.35 : 4.2;

    actorSpecs.forEach((spec, idx) => {
      const defaultX = n === 1 ? 0 : (idx - (n - 1) / 2) * spacing;
      const defaultZ = n >= 4 && idx % 2 === 1 ? 0.9 : 0;
      const fullSpec = Object.assign({ x: defaultX, z: defaultZ }, spec);
      const actor = buildCharacter(fullSpec);
      actor.root.position.set(actor.baseX, 0, actor.baseZ);
      actor.root.rotation.y = actor.baseRotY;
      stageGroup.add(actor.root);
      actors.push(actor);
    });

    if (sceneConfig.formation) {
      spawnFormation(sceneConfig.formation);
    }

    const props = sceneConfig.props || [];
    props.forEach((p, idx) => {
      const pSpec = typeof p === 'string'
        ? { type: p, x: props.length === 1 ? 0 : (idx - (props.length - 1) / 2) * 6.2, z: -5.4 }
        : p;
      const obj = buildProp(pSpec);
      propsGroup.add(obj);
      propObjects.push(obj);
    });

    if (currentAction === 'boom' || currentAction === 'oof') {
      spawnParticles(24, 0xfacc15, new THREE.Vector3(0, 1.8, 0));
      spawnShockwave(0xfacc15);
    }
    const b = BIOMES[biomeName] || BIOMES.steppe;
    spawnParticles(b.snow ? 28 : 16, b.dustColor, new THREE.Vector3(0, b.snow ? 5 : 0.6, -1), b.snow ? 'snow' : 'mote');
  }

  function applyBeat(beat) {
    if (!beat) return;
    beatElapsed = 0;

    if (beat.map) {
      currentMode = 'map';
      currentCamMode = 'map_top';
      camSnapFrames = 2;
      buildMapTable(beat.map);
      spawnParticles(14, 0xfacc15, new THREE.Vector3(0, 1.2, 0));
      return;
    }

    if (beat.biome && currentMode === 'map') {
      loadScene(Object.assign({}, currentSceneConfig, beat, { mode: 'diorama', map: null }));
      return;
    }

    if (beat.cam) currentCamMode = beat.cam;
    if (beat.action) currentAction = beat.action;
    if (beat.dim !== undefined) suspenseDim = beat.dim;

    if (beat.face) {
      actors.forEach((a) => {
        if (!a.isSquad && a.faceMat) {
          a.faceMat.map = makeRobloxFaceTexture(a.skin, beat.face);
          a.faceMat.needsUpdate = true;
        }
      });
    }

    if (Array.isArray(beat.actors)) {
      const looksLikeFullSpec = beat.actors.some((s) => s && (s.name || s.torso || s.hat));
      if (looksLikeFullSpec) {
        clearGroup(stageGroup);
        actors = [];
        const n = beat.actors.length;
        const spacing = n >= 4 ? 2.85 : n === 3 ? 3.35 : 4.2;
        beat.actors.forEach((spec, idx) => {
          const defaultX = n === 1 ? 0 : (idx - (n - 1) / 2) * spacing;
          const actor = buildCharacter(Object.assign({ x: defaultX, z: 0 }, spec));
          actor.root.position.set(actor.baseX, 0, actor.baseZ);
          actor.root.rotation.y = actor.baseRotY;
          stageGroup.add(actor.root);
          actors.push(actor);
        });
      } else {
        beat.actors.forEach((patch, idx) => {
          const target = actors[idx];
          if (!target || !patch) return;
          if (patch.speech !== undefined) target.speech = patch.speech;
          if (patch.face && target.faceMat) {
            target.faceMat.map = makeRobloxFaceTexture(target.skin, patch.face);
            target.faceMat.needsUpdate = true;
          }
        });
      }
    }

    if (beat.pop) {
      spawnWorldPop(beat.pop, beat.popColor || '#facc15');
      spawnParticles(18, 0xfacc15, new THREE.Vector3(0, 2.2, 0), 'confetti');
      spawnShockwave(0xfacc15);
    }

    if (beat.formation) spawnFormation(beat.formation);
    if (beat.addProp) {
      const obj = buildProp(beat.addProp);
      propsGroup.add(obj);
      propObjects.push(obj);
    }
  }

  function triggerShake(amount = 0.35) {
    shakeIntensity = Math.max(shakeIntensity, amount);
  }

  function triggerFlash(color = '#ffffff', alpha = 0.45) {
    if (!flashOverlay) return;
    flashOverlay.style.background = color;
    flashAlpha = alpha;
  }

  function animateHorse(horse, speedMul, t, phaseOffset) {
    if (!horse || !horse.userData.horseParts) return;
    const p = horse.userData.horseParts;
    const g = t * speedMul + phaseOffset;
    p.legFL.rotation.x = Math.sin(g) * 0.65;
    p.legFR.rotation.x = Math.sin(g + 0.55) * 0.65;
    p.legBL.rotation.x = -Math.sin(g + 0.3) * 0.65;
    p.legBR.rotation.x = -Math.sin(g + 0.85) * 0.65;
    p.neck.rotation.x = Math.sin(g) * 0.14;
    p.tail.rotation.x = 0.28 + Math.sin(t * 7 + phaseOffset) * 0.22;
  }

  function animateActors(dt) {
    const t = sceneElapsed;
    const introIn = Math.min(1, t / 0.65); // Dramatic entrance stride!
    const activeSpeaker = Math.floor(t / 3.4) % Math.max(1, actors.filter((a) => !a.isSquad).length);

    if (currentAction === 'clash') {
      clashSparkTimer -= dt;
      if (clashSparkTimer <= 0) {
        clashSparkTimer = 0.78;
        spawnParticles(12, 0xfacc15, new THREE.Vector3(0, 2.1, 0), 'burst');
      }
    }

    actors.forEach((a, idx) => {
      const phase = t * 5.8 + idx * 1.4;
      // Reset articulated joints cleanly each frame
      a.head.rotation.set(0, 0, 0);
      a.body.rotation.set(0, 0, 0);
      a.root.rotation.set(0, a.baseRotY, 0);
      if (!a.ride) {
        a.legL.rotation.set(0, 0, 0);
        a.legR.rotation.set(0, 0, 0);
        a.kneeL.rotation.set(0, 0, 0);
        a.kneeR.rotation.set(0, 0, 0);
      }
      a.armL.rotation.set(0, 0, 0);
      a.elbowL.rotation.set(0, 0, 0);
      a.armR.rotation.set(0, 0, 0);
      a.elbowR.rotation.set(0, 0, 0);

      if (a.cape) {
        a.cape.rotation.x = 0.16 + Math.abs(Math.sin(t * 4.8 + idx)) * 0.22;
      }

      if (currentAction === 'march') {
        const zWalk = Math.sin(t * 1.2 + idx * 0.4) * 0.45;
        a.root.position.set(a.baseX, Math.abs(Math.sin(phase)) * (a.ride ? 0.26 : 0.18), a.baseZ + zWalk);
        if (a.ride) {
          animateHorse(a.horse, 9.5, t, idx * 0.9);
          a.body.rotation.x = 0.12;
        } else {
          a.legL.rotation.x = Math.sin(phase) * 0.65;
          a.kneeL.rotation.x = Math.max(0, -Math.sin(phase)) * 0.75;
          a.legR.rotation.x = -Math.sin(phase) * 0.65;
          a.kneeR.rotation.x = Math.max(0, Math.sin(phase)) * 0.75;
        }
        a.armL.rotation.x = -Math.sin(phase) * 0.55;
        a.elbowL.rotation.x = -0.35;
        a.armR.rotation.x = a.hasItem ? -1.05 : Math.sin(phase) * 0.55;
        a.elbowR.rotation.x = -0.45;
      } else if (currentAction === 'clash') {
        const dash = Math.min(1, t * 2.2);
        const dir = a.baseX < 0 ? 1 : -1;
        a.root.position.set(a.baseX + dir * dash * 0.95, Math.abs(Math.sin(t * 9.5)) * 0.2, a.baseZ);
        a.root.rotation.y = dir > 0 ? Math.PI * 0.34 : -Math.PI * 0.34;
        a.body.rotation.x = 0.15;
        // Articulated sword/spear windup + strike!
        const strike = Math.sin(t * 8.0 + idx);
        a.armR.rotation.x = -1.35 + strike * 0.7;
        a.elbowR.rotation.x = -0.65 + strike * 0.35;
        a.armL.rotation.x = -0.75;
        a.elbowL.rotation.x = -0.8;
        if (a.ride) {
          animateHorse(a.horse, 11.0, t, idx);
        } else {
          a.legL.rotation.x = -0.35 + Math.sin(t * 10) * 0.4;
          a.kneeL.rotation.x = 0.45;
          a.legR.rotation.x = 0.25 - Math.sin(t * 10) * 0.4;
          a.kneeR.rotation.x = 0.3;
        }
      } else if (currentAction === 'oof') {
        if (!a.isSquad && (a.role === 'loser' || (actors.length > 1 && idx === 1 && a.role !== 'hero'))) {
          const k = Math.min(1, beatElapsed * 1.65);
          const arcY = k < 0.7 ? Math.sin((k / 0.7) * Math.PI) * 2.4 : Math.abs(Math.sin((k - 0.7) * 14)) * 0.4 * (1 - k);
          a.root.position.set(a.baseX + k * 2.1, 0.32 + arcY, a.baseZ - k * 0.6);
          a.root.rotation.x = -k * (Math.PI * 0.48);
          a.root.rotation.z = -k * 0.35;
          a.armL.rotation.z = -1.25; a.elbowL.rotation.z = -0.5;
          a.armR.rotation.z = 1.25; a.elbowR.rotation.z = 0.5;
          a.kneeL.rotation.x = 0.5; a.kneeR.rotation.x = 0.3;
        } else {
          a.root.position.set(a.baseX, Math.abs(Math.sin(t * 6.0)) * 0.42, a.baseZ);
          a.armR.rotation.x = -2.25 + Math.sin(t * 10) * 0.22;
          a.elbowR.rotation.x = -0.35;
          a.armL.rotation.z = -0.4; a.elbowL.rotation.z = -0.5;
        }
      } else if (currentAction === 'flex') {
        a.root.position.set(a.baseX, Math.abs(Math.sin(t * 5.2 + idx)) * 0.48, a.baseZ);
        a.root.rotation.y = a.baseRotY + Math.sin(t * 2.4 + idx) * 0.28;
        a.armL.rotation.z = -0.6 - Math.abs(Math.sin(t * 5.2)) * 0.75;
        a.elbowL.rotation.x = -0.55;
        a.armR.rotation.z = 0.6 + Math.abs(Math.sin(t * 5.2)) * 0.75;
        a.elbowR.rotation.x = -0.55;
        if (a.ride) animateHorse(a.horse, 6.5, t, idx);
      } else if (currentAction === 'protest') {
        a.root.position.set(a.baseX, Math.abs(Math.sin(t * 8 + idx * 0.9)) * 0.35, a.baseZ);
        a.armR.rotation.x = -2.1 + Math.sin(t * 9 + idx) * 0.32;
        a.elbowR.rotation.x = -0.25;
        a.armL.rotation.x = -1.6 + Math.cos(t * 8 + idx) * 0.3;
        a.elbowL.rotation.x = -0.4;
      } else if (currentAction === 'write') {
        // Authoring / Slamming Seal gesture
        const slam = Math.pow(Math.max(0, Math.sin(t * 2.4)), 6);
        a.root.position.set(a.baseX, Math.sin(t * 2.5 + idx) * 0.05, a.baseZ);
        a.body.rotation.x = 0.1 + slam * 0.14;
        a.armR.rotation.x = -0.85 - slam * 0.75;
        a.elbowR.rotation.x = -0.65 + slam * 0.55;
        a.armL.rotation.x = -0.6; a.elbowL.rotation.x = -0.7;
        a.head.rotation.x = 0.14 + Math.sin(t * 3) * 0.06;
      } else if (currentAction === 'tense') {
        a.root.position.set(a.baseX, Math.sin(t * 3.0 + idx) * 0.04, a.baseZ);
        a.body.rotation.x = 0.08 + Math.sin(t * 2.2) * 0.04;
        a.head.rotation.y = Math.sin(t * 5.5 + idx) * 0.16;
        a.armL.rotation.x = -0.45; a.elbowL.rotation.x = -0.9;
        a.armR.rotation.x = -0.45; a.elbowR.rotation.x = -0.9;
      } else {
        // Dramatic Entrance + Conversational Focus Choreo
        const entryZ = (1 - introIn) * -1.8;
        const entryWalk = introIn < 0.98 ? Math.sin(t * 14 + idx) : 0;
        const isSpeaking = idx === activeSpeaker;
        a.root.position.set(a.baseX, Math.abs(entryWalk) * 0.15 + Math.sin(t * 2.4 + idx) * 0.04, a.baseZ + entryZ);
        if (!a.ride && introIn < 0.98) {
          a.legL.rotation.x = entryWalk * 0.55;
          a.kneeL.rotation.x = Math.max(0, -entryWalk) * 0.65;
          a.legR.rotation.x = -entryWalk * 0.55;
          a.kneeR.rotation.x = Math.max(0, entryWalk) * 0.65;
        }
        if (a.ride) {
          animateHorse(a.horse, introIn < 0.98 ? 10 : 3.2, t, idx);
        }
        if (isSpeaking && !a.isSquad) {
          a.body.rotation.x = 0.06;
          a.root.rotation.y = a.baseRotY + (a.baseX < 0 ? 0.18 : a.baseX > 0 ? -0.18 : 0);
          a.armR.rotation.x = a.hasItem ? -0.95 + Math.sin(t * 6.5) * 0.25 : -0.75 + Math.sin(t * 6.5) * 0.3;
          a.elbowR.rotation.x = -0.7 + Math.cos(t * 6.5) * 0.25;
          a.armL.rotation.x = -0.35 + Math.sin(t * 4.5) * 0.2;
          a.elbowL.rotation.x = -0.5;
          a.head.rotation.y = Math.sin(t * 3.0) * 0.15;
          a.head.rotation.x = Math.sin(t * 5.5) * 0.07;
        } else {
          // Attentive listener stance
          const turnToSpeaker = actors.length > 1 ? (a.baseX > 0 ? -0.24 : 0.24) : 0;
          a.root.rotation.y = a.baseRotY + turnToSpeaker;
          a.head.rotation.y = turnToSpeaker * 0.6 + Math.sin(t * 1.8 + idx) * 0.08;
          a.armR.rotation.x = a.hasItem ? -0.55 : -0.15;
          a.elbowR.rotation.x = -0.35;
          a.armL.rotation.x = -0.15;
          a.elbowL.rotation.x = -0.3;
        }
      }
    });
  }

  function updateProps(dt) {
    propObjects.forEach((p) => {
      if (p.userData.spinChild) p.userData.spinChild.rotation.y += dt * 2.2;
      if (p.userData.smoke) {
        p.userData.smoke.forEach((s, i) => {
          s.position.y = 4.6 + ((sceneElapsed * 1.3 + i * 0.7) % 1.8);
          s.scale.setScalar(0.8 + ((sceneElapsed + i) % 1.2) * 0.4);
        });
      }
      if (p.userData.pulse) {
        const s = 1 + Math.sin(sceneElapsed * 5.5) * 0.06;
        p.scale.set(s, 1 + Math.cos(sceneElapsed * 5.5) * 0.04, s);
      }
    });

    animProps.forEach((item) => {
      if (item.kind === 'cloud') {
        item.mesh.position.x = item.baseX + Math.sin(sceneElapsed * 0.15 * item.speed) * 4.5;
      } else if (item.kind === 'fire') {
        item.meshes.forEach((f, idx) => {
          f.scale.y = 0.8 + Math.abs(Math.sin(sceneElapsed * 11 + idx * 2)) * 0.55;
        });
      } else if (item.kind === 'beacon') {
        item.mesh.scale.y = 0.85 + Math.sin(sceneElapsed * 5) * 0.22;
      } else if (item.kind === 'sway') {
        item.mesh.rotation.z = Math.sin(sceneElapsed * 1.8 + item.phase) * 0.04;
      }
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      p.vy -= (p.gravity !== undefined ? p.gravity : 14) * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 4.5;
      p.mesh.rotation.y += dt * 4.5;
      if (p.life <= 0 || p.mesh.position.y < -0.2) {
        particlesGroup.remove(p.mesh);
        particles.splice(i, 1);
      }
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      const prog = 1 - Math.max(0, sw.life / sw.maxLife);
      const s = 1 + prog * 7.8;
      sw.mesh.scale.set(s, s, 1);
      sw.mesh.material.opacity = Math.max(0, (1 - prog) * 0.88);
      if (sw.life <= 0) {
        particlesGroup.remove(sw.mesh);
        shockwaves.splice(i, 1);
      }
    }

    for (let i = worldPops.length - 1; i >= 0; i--) {
      const wp = worldPops[i];
      wp.life -= dt;
      wp.sprite.position.y += dt * 0.72;
      wp.mat.opacity = Math.min(1, wp.life / 0.55);
      if (wp.life <= 0) {
        particlesGroup.remove(wp.sprite);
        wp.mat.dispose();
        worldPops.splice(i, 1);
      }
    }

    if (currentMode === 'diorama' && particles.length < 18 && Math.random() < 0.25) {
      const b = BIOMES[currentBiome] || BIOMES.steppe;
      spawnParticles(b.snow ? 3 : 2, b.dustColor, new THREE.Vector3(0, b.snow ? 7 : 0.4, -1), b.snow ? 'snow' : 'mote');
    }
  }

  function updateCamera() {
    const t = sceneElapsed;
    const bt = beatElapsed;

    if (!curCamPos) curCamPos = new THREE.Vector3(0, 4, 10);
    if (!curLookAt) curLookAt = new THREE.Vector3(0, 1.85, -0.6);

    if (currentMode === 'map' || currentCamMode === 'map_top') {
      const zoom = Math.min(1.6, bt * 0.14);
      const tx = Math.sin(t * 0.32) * 1.1;
      const ty = 13.0 - zoom * 0.6;
      const tz = 7.4 - zoom * 0.4;
      const targetPos = new THREE.Vector3(tx, ty, tz);
      const targetLook = new THREE.Vector3(0, 0.15, -0.55);
      if (camSnapFrames > 0) {
        curCamPos.copy(targetPos);
        curLookAt.copy(targetLook);
        camSnapFrames -= 1;
      } else {
        curCamPos.lerp(targetPos, 0.08);
        curLookAt.lerp(targetLook, 0.08);
      }
      camera.fov += (46 - camera.fov) * 0.1;
      camera.updateProjectionMatrix();
      camera.position.copy(curCamPos);
      camera.lookAt(curLookAt);
      return;
    }

    let yaw = 0;
    let dist = 9.4;
    let height = 3.4;
    let lookX = 0;
    let lookY = 1.9;
    let targetFov = 45;
    let dutchRoll = 0;

    if (currentCamMode === 'slow_zoom') {
      const z = Math.min(2.8, bt * 0.9);
      lookX = actors[0] ? actors[0].root.position.x * 0.45 : 0;
      dist = 8.2 - z;
      height = 2.85 - z * 0.22;
      lookY = 2.15;
      targetFov = 39; // Suspense Hitchcock dolly feel
      dutchRoll = Math.sin(bt * 1.2) * 0.045;
    } else if (currentCamMode === 'closeup') {
      lookX = actors[0] ? actors[0].root.position.x * 0.55 : 0;
      yaw = Math.sin(t * 0.65) * 0.22;
      dist = 5.6;
      height = 2.7;
      lookY = 2.15;
      targetFov = 40;
    } else if (currentCamMode === 'aerial') {
      // Sweeping crane descent on Question Intro / Aerial!
      const crane = Math.min(1, t / 3.5);
      yaw = -0.38 + crane * 0.65;
      dist = 13.8 - crane * 3.2;
      height = 7.4 - crane * 2.4;
      lookY = 1.6 + crane * 0.3;
      targetFov = 48;
    } else if (currentCamMode === 'dramatic' || currentCamMode === 'low_hero') {
      yaw = Math.sin(t * 0.55) * 0.44;
      dist = 7.2;
      height = 1.95;
      lookY = 2.2;
      targetFov = 47;
    } else if (currentCamMode === 'orbit') {
      yaw = Math.sin(t * 0.45) * 0.78;
      dist = 9.2;
      height = 3.7;
      lookY = 1.9;
    } else if (currentCamMode === 'duel') {
      yaw = Math.sin(t * 0.48) * 0.22;
      dist = 8.1;
      height = 2.75;
      lookY = 1.9;
    } else {
      // Dynamic push-and-pan cinema wide
      const push = Math.min(1.1, t * 0.08);
      yaw = Math.sin(t * 0.38) * 0.26;
      dist = 9.8 - push;
      height = 3.5 - push * 0.3;
      lookY = 1.92;
    }

    let tx = lookX + Math.sin(yaw) * dist;
    let ty = height + Math.sin(t * 1.3) * 0.06; // subtle handheld cinema breath
    let tz = Math.cos(yaw) * dist;

    if (shakeIntensity > 0.005) {
      tx += (Math.random() - 0.5) * shakeIntensity;
      ty += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= 0.88;
    } else {
      shakeIntensity = 0;
    }

    const targetPos = new THREE.Vector3(tx, ty, tz);
    const targetLook = new THREE.Vector3(lookX, lookY, -0.5);

    if (camSnapFrames > 0) {
      curCamPos.copy(targetPos);
      curLookAt.copy(targetLook);
      curFov = targetFov;
      camSnapFrames -= 1;
    } else {
      curCamPos.lerp(targetPos, 0.1);
      curLookAt.lerp(targetLook, 0.1);
      curFov += (targetFov - curFov) * 0.08;
    }

    if (Math.abs(camera.fov - curFov) > 0.05) {
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(curCamPos);
    camera.lookAt(curLookAt);
    if (dutchRoll !== 0) camera.rotation.z += dutchRoll;

    if (hemiLight && dirLight) {
      const targetH = suspenseDim > 0 ? 0.32 : 0.72;
      const targetD = suspenseDim > 0 ? 0.52 : 1.15;
      hemiLight.intensity += (targetH - hemiLight.intensity) * 0.08;
      dirLight.intensity += (targetD - dirLight.intensity) * 0.08;
    }
  }

  function getActorScreenCoords() {
    if (!camera || !actors.length || currentMode === 'map') return [];
    const out = [];
    const v = new THREE.Vector3();
    actors.forEach((a) => {
      if (a.isSquad || !a.speech) return;
      v.set(a.root.position.x, a.root.position.y + (a.headTopY || 3.76) + 0.45, a.root.position.z);
      v.project(camera);
      if (v.z > 1) return;
      const xPct = (v.x * 0.5 + 0.5) * 100;
      const yPct = (-v.y * 0.5 + 0.5) * 100;
      out.push({
        xPct: Math.max(18, Math.min(82, xPct)),
        yPct: Math.max(24, Math.min(60, yPct)),
        name: a.name,
        speech: a.speech,
        role: a.role,
      });
    });
    return out;
  }

  function tick() {
    animId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, clock.getDelta());
    sceneElapsed += dt;
    beatElapsed += dt;

    if (currentMode !== 'map') {
      animateActors(dt);
    }
    updateProps(dt);
    updateParticles(dt);
    updateCamera();

    if (flashOverlay && flashAlpha > 0.01) {
      flashAlpha *= 0.85;
      flashOverlay.style.opacity = flashAlpha.toFixed(3);
    } else if (flashOverlay && flashAlpha > 0) {
      flashAlpha = 0;
      flashOverlay.style.opacity = '0';
    }

    renderer.render(scene, camera);
  }

  function resize() {
    if (!container || !renderer || !camera) return;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 450;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function init(containerEl, flashEl) {
    container = containerEl;
    flashOverlay = flashEl;

    scene = new THREE.Scene();
    clock = new THREE.Clock();

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 450;
    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 240);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.pointerEvents = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3-Point Cinema Lighting Rig (Sky Bounce + Warm Key + Dramatic Back Rim)
    hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.72);
    scene.add(hemiLight);

    dirLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    dirLight.position.set(12, 18, 12);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.bias = -0.0005;
    scene.add(dirLight);

    rimLight = new THREE.DirectionalLight(0xfde68a, 0.85);
    rimLight.position.set(-12, 11, -16);
    scene.add(rimLight);

    fireLight = new THREE.PointLight(0xf97316, 0.55, 22);
    fireLight.position.set(0, 2.2, -3.5);
    scene.add(fireLight);

    worldGroup = new THREE.Group();
    propsGroup = new THREE.Group();
    stageGroup = new THREE.Group();
    particlesGroup = new THREE.Group();
    scene.add(worldGroup, propsGroup, stageGroup, particlesGroup);

    rebuildDiorama('steppe');
    window.addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', () => {
      setTimeout(resize, 60);
    });
    tick();
  }

  return { init, loadScene, applyBeat, triggerShake, triggerFlash, resize, spawnWorldPop, spawnParticles, spawnShockwave, getActorScreenCoords };
})();
