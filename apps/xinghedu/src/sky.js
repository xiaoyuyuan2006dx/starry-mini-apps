// Celestial dome: 8-scene twilight-to-cosmos sky, diagonal Milky Way with surge,
// Finale-gated (solvedMask[7]) star-weaving + freehand stardust painting,
// Scene 5 "掬水星归天" sky star-cradle & automatic constellation shimmer,
// fingertip charge halo (Scene 7 / post-finale) & Grand Kamuro Willow fireworks.

import {
  clamp,
  lerp,
  smoothstep,
  lerpColor,
  stateParallaxOffset,
  stateGetSceneStageTransform,
  stateProjectStagePoint,
  completePhaseRitual,
} from './state.js';

function skyHexToRgb(hex) {
  return {
    r: (hex >> 16) & 255,
    g: (hex >> 8) & 255,
    b: hex & 255,
  };
}

export function skyGetScene5StarPos(state, starIdx, applyParallax = true) {
  const { layout, puzzles } = state;
  const { horizonY, centerX, focalW } = layout;
  const st = puzzles.s5.archStars[starIdx];
  const tr = stateGetSceneStageTransform(state, 5);
  const lx = centerX + (st.nx - 0.5) * focalW * 0.92;
  const ly = st.ny * horizonY;
  const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
  const pOff = applyParallax ? stateParallaxOffset(state, 0.2) : { x: 0, y: 0 };
  return {
    x: proj.x + pOff.x,
    y: proj.y + pOff.y,
    alpha: tr.alpha,
  };
}

export function createSkySystem() {
  const stars = [];
  const nebulaPuffs = [];
  const starLinks = [];
  const paintedStars = [];
  const dissolvingWisps = [];
  const stardustMotes = [];
  const meteors = [];
  const showerQueue = [];
  const fireworks = [];
  const fireworkParticles = [];
  const activeBlooms = [];
  const sparklerSparks = [];

  for (let i = 0; i < 224; i++) {
    const inBand = i < 100;
    let nx;
    let ny;
    if (inBand) {
      const t = Math.random();
      const spread = (Math.random() + Math.random() - 1) * 0.22;
      nx = clamp(0.10 + t * 0.80 + spread * 0.7, -0.04, 1.04);
      ny = clamp(0.06 + (1 - t) * 0.76 + spread, 0.03, 0.94);
    } else {
      nx = -0.05 + Math.random() * 1.10;
      ny = Math.pow(Math.random(), 1.12) * 0.95;
    }

    const hues = [0xdbeafe, 0xfff3d6, 0xc7d2fe, 0xfde68a, 0xf5d0fe];
    const color = hues[i % hues.length];
    const isAnchor = i < 24 && ny > 0.12 && ny < 0.74 && nx > 0.15 && nx < 0.85;
    stars.push({
      nx,
      ny,
      r: isAnchor ? 1.75 + Math.random() * 1.15 : 0.55 + Math.random() * 1.25,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.9,
      color,
      isAnchor,
      glowBoost: 0,
      hintGlow: 0,
      magGlow: 0,
    });
  }

  for (let i = 0; i < 36; i++) {
    const t = i / 35;
    const jitterX = (Math.random() - 0.5) * 0.14;
    const jitterY = (Math.random() - 0.5) * 0.12;
    nebulaPuffs.push({
      nx: clamp(0.12 + t * 0.78 + jitterX, -0.02, 1.02),
      ny: clamp(0.86 - t * 0.76 + jitterY, 0.03, 0.93),
      radiusFactor: 0.09 + Math.random() * 0.13,
      tone: i % 3 === 0 ? 0x6366f1 : i % 3 === 1 ? 0x38bdf8 : 0xfbbf24,
      alpha: 0.032 + Math.random() * 0.04,
      drift: Math.random() * Math.PI * 2,
    });
  }

  return {
    stars,
    nebulaPuffs,
    starLinks,
    paintedStars,
    paintedStarSeq: 0,
    dissolvingWisps,
    stardustMotes,
    livePreview: {
      active: false,
      ax: 0,
      ay: 0,
      ctrlX: 0,
      ctrlY: 0,
      endX: 0,
      endY: 0,
      segLen: 0,
      starIdx: -1,
    },
    meteors,
    showerQueue,
    fireworks,
    fireworkParticles,
    activeBlooms,
    sparklerSparks,
    skyLanterns: [],
    milkySurge: 0,
    tapAnchorIdx: -1,
    tapAnchorTimer: 0,
    lastDownX: -9999,
    lastDownY: -9999,
    chargeFlash: 0,
    nextAutoMeteor: 16.5,
    sparklerAccum: 0,
  };
}

function skyMaxVisibleStars(sky, state) {
  const starDensity = clamp(
    lerp(0.54, 1.0, smoothstep(0.0, 0.72, state.harmony)) + sky.milkySurge * 0.35,
    0.5,
    1.0
  );
  return Math.floor(sky.stars.length * starDensity * (state.quality < 0.55 ? 0.72 : 1));
}

function skyQuadraticPt(ax, ay, cx, cy, bx, by, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * ax + 2 * mt * t * cx + t * t * bx,
    y: mt * mt * ay + 2 * mt * t * cy + t * t * by,
  };
}

function skyLinkCurveControl(ax, ay, bx, by, bendSign, phase, time) {
  const dx = bx - ax;
  const dy = by - ay;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = -dy / dist;
  const ny = dx / dist;
  const sag = bendSign * (7 + dist * 0.055) + Math.sin(time * 1.1 + phase) * 3.0;
  return {
    cx: (ax + bx) * 0.5 + nx * sag,
    cy: (ay + by) * 0.5 + ny * sag,
  };
}

function skySpawnMote(sky, x, y, warm = true, scene = 7) {
  if (sky.stardustMotes.length >= 140) return;
  sky.stardustMotes.push({
    x,
    y,
    vx: (Math.random() - 0.5) * 14,
    vy: -(12 + Math.random() * 20),
    age: 0,
    maxAge: 0.9 + Math.random() * 0.7,
    size: 1.0 + Math.random() * 1.1,
    warm,
    scene,
  });
}

function skySceneScrollAnchor(itemScene, state) {
  const localOffset = (itemScene ?? Math.round(state.scrollPos)) - state.scrollPos;
  return {
    shiftX: localOffset * state.layout.w * 0.92,
    vis: clamp(1 - Math.abs(localOffset) / 0.82, 0, 1),
  };
}

export function spawnMeteor(sky, layout, customX, customY, isShower = false, isWishing = false) {
  const startX = customX ?? layout.w * (0.14 + Math.random() * 0.74);
  const startY = customY ?? layout.horizonY * (0.06 + Math.random() * 0.36);
  const angle = isWishing ? Math.PI * 0.74 : Math.PI * (0.69 + Math.random() * 0.14);
  const speed = isWishing ? 320 : (isShower ? 400 : 340) + Math.random() * 230;
  sky.meteors.push({
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed * (isWishing ? 0.44 : 0.54),
    life: 0,
    maxLife: isWishing ? 1.38 : (isShower ? 0.88 : 0.75) + Math.random() * 0.45,
    len: isWishing ? 155 : (isShower ? 95 : 75) + Math.random() * 75,
    warm: isWishing || (isShower && Math.random() < 0.42),
    isWishing,
    moteAccum: 0,
  });
}

export function skyLaunchWishingMeteor(sky, layout, x, y, audio) {
  const startX = clamp(x ?? layout.w * 0.65, layout.w * 0.18, layout.w * 0.92);
  const startY = clamp(y ?? layout.horizonY * 0.22, layout.horizonY * 0.06, layout.horizonY * 0.38);
  spawnMeteor(sky, layout, startX, startY, true, true);
  sky.milkySurge = Math.max(sky.milkySurge, 0.45);
  for (let k = 0; k < 10; k++) {
    skySpawnMote(sky, startX + (Math.random() - 0.5) * 26, startY + (Math.random() - 0.5) * 16, true, 7);
  }
  if (audio && audio.playStarHarp) {
    audio.playStarHarp(clamp(startY / (layout.horizonY || 1), 0.1, 0.9), clamp(startX / (layout.w || 1), 0, 1));
  }
}

export function triggerMeteorShower(sky, state, audio) {
  state.ritual.showerCooldown = Math.max(state.ritual.showerCooldown || 0, 12.0);
  sky.milkySurge = 1.0;
  const count = 8 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1);
    sky.showerQueue.push({
      delay: frac * 2.15 + Math.random() * 0.24,
      nx: clamp(0.18 + frac * 0.68 + (Math.random() - 0.5) * 0.14, 0.12, 0.92),
      ny: clamp(0.06 + Math.random() * 0.30, 0.04, 0.40),
    });
  }
  if (audio && audio.playMeteorShower) {
    audio.playMeteorShower();
  }
  completePhaseRitual(state, 3);
}

export function skySpawnSkyLanterns(sky, layout, count = 6) {
  if (!sky.skyLanterns) sky.skyLanterns = [];
  const n = Math.max(1, Math.round(count));
  for (let i = 0; i < n; i++) {
    if (sky.skyLanterns.length >= 34) sky.skyLanterns.shift();
    const frac = n === 1 ? Math.random() : (i + 0.15 + Math.random() * 0.7) / n;
    const x = lerp(layout.w * 0.08, layout.w * 0.92, clamp(frac, 0, 1));
    const y = layout.horizonY - (4 + Math.random() * 18);
    sky.skyLanterns.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 4.5,
      vy: -(14 + Math.random() * 12),
      scale: 0.65 + Math.random() * 0.60,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.6 + Math.random() * 0.6,
      age: 0,
      maxAge: 16 + Math.random() * 8,
      glowPhase: Math.random() * Math.PI * 2,
    });
  }
}

export function launchFirework(sky, layout, targetX, targetY, audio, isGrand = false, isSecretLotus = false, isDoubleCrown = false) {
  if (sky.fireworks.length > (isGrand || isSecretLotus || isDoubleCrown ? 9 : 5)) return;
  const cx = layout.centerX;
  const span = Math.min(layout.w * 0.82, layout.focalW * 1.45);
  const tx = targetX ?? (cx + (Math.random() - 0.5) * span);
  const ty = targetY ?? (layout.horizonY * (isGrand ? 0.26 : 0.19 + Math.random() * 0.30));
  const startX = tx + (Math.random() - 0.5) * (isGrand || isSecretLotus || isDoubleCrown ? 16 : 32);
  const startY = layout.horizonY * 0.97;

  let palette;
  let style;
  let primaryHex;

  if (isDoubleCrown) {
    palette = [0xffe9a6, 0xffd166, 0xffae42, 0xfff8e7, 0xffc46b];
    style = 'double-crown';
    primaryHex = 0xffd88a;
  } else if (isSecretLotus) {
    palette = [0xffe8a8, 0xffc6d4, 0xfff4d6, 0xffb3c6, 0xffd27d];
    style = 'secret-lotus';
    primaryHex = 0xffe0a6;
  } else if (isGrand) {
    palette = [0xffe9a6, 0xffd166, 0xffae42, 0xfff8e7, 0xff9248];
    style = 'grand-willow';
    primaryHex = 0xffcf6e;
  } else {
    const palettes = [
      { cols: [0xff8fab, 0xffc2d1, 0xffe5ec, 0xfcd34d], hex: 0xffa6c1 },
      { cols: [0x7dd3fc, 0xc4b5fd, 0xfef08a], hex: 0x9bd5ff },
      { cols: [0xfdba74, 0xf9a8d4, 0xa5f3fc], hex: 0xfcb592 },
      { cols: [0xffd166, 0xff9f43, 0xfff3d1], hex: 0xffc46b },
    ];
    const pick = palettes[Math.floor(Math.random() * palettes.length)];
    palette = pick.cols;
    primaryHex = pick.hex;
    style = Math.random() < 0.52 ? 'peony' : 'double';
  }

  const normX = clamp(tx / (layout.w || 1), 0, 1);

  sky.fireworks.push({
    x: startX,
    y: startY,
    curX: startX,
    curY: startY,
    tx,
    ty,
    trail: [],
    palette,
    primaryHex,
    style,
    isGrand: Boolean(isGrand),
    isSecretLotus: Boolean(isSecretLotus),
    isDoubleCrown: Boolean(isDoubleCrown),
    elapsed: 0,
    duration: isDoubleCrown ? 1.15 : isGrand ? 1.06 : isSecretLotus ? 0.88 : 0.72 + Math.random() * 0.18,
    emberAccum: 0,
  });

  if (audio && audio.playFireworkLaunch) {
    audio.playFireworkLaunch(normX, Boolean(isGrand || isDoubleCrown));
  }
}

export function skyLaunchGrandClimax(sky, layout, audio) {
  launchFirework(sky, layout, layout.centerX, layout.horizonY * 0.24, audio, true, false, true);
}

export function skyLaunchSecretFirework(sky, layout, x, y, audio) {
  const tx = clamp(x ?? layout.centerX, layout.w * 0.18, layout.w * 0.82);
  const ty = clamp(y ?? layout.horizonY * 0.30, layout.horizonY * 0.14, layout.horizonY * 0.48);
  launchFirework(sky, layout, tx, ty, audio, false, true, false);
}

function skyExplodeFirework(sky, fw, state, audio) {
  const { layout, quality } = state;
  const isGrand = Boolean(fw.isGrand);
  const isSecretLotus = Boolean(fw.isSecretLotus);
  const isDoubleCrown = Boolean(fw.isDoubleCrown);
  const normX = clamp(fw.tx / (layout.w || 1), 0, 1);

  const rgb = skyHexToRgb(fw.primaryHex || fw.palette[0]);
  sky.activeBlooms.push({
    x: fw.tx,
    y: fw.ty,
    nx: normX,
    ny: clamp(fw.ty / (layout.h || 1), 0.02, 0.6),
    r: rgb.r,
    g: rgb.g,
    b: rgb.b,
    peak: isDoubleCrown ? 1.55 : isGrand ? 1.38 : isSecretLotus ? 1.15 : 0.66,
    age: 0,
    maxAge: isDoubleCrown ? 5.2 : isGrand ? 4.5 : isSecretLotus ? 3.4 : 2.3,
    isGrand: isGrand || isSecretLotus || isDoubleCrown,
  });

  if (isDoubleCrown) {
    // Outer massive slow-motion Golden Kamuro Willow crown (160+ particles scaled by quality)
    const outerRaw = 176 + Math.floor(Math.random() * 32);
    const outerCount = Math.max(96, Math.round(outerRaw * quality));
    for (let i = 0; i < outerCount; i++) {
      const layer = i % 5 === 0 ? 0.56 : i % 3 === 0 ? 0.82 : 1.0;
      const angle = (i / outerCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
      const spawnR = 7 + Math.random() * 10;
      const sx = fw.tx + Math.cos(angle) * spawnR;
      const sy = fw.ty + Math.sin(angle) * spawnR;
      const speed = (104 + Math.random() * 128) * layer;
      const color = fw.palette[i % fw.palette.length];
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 10,
        gravity: 18 + Math.random() * 4,
        drag: 0.985,
        life: 0,
        rawAge: 0,
        maxLife: 5.0 + Math.random() * 0.9,
        color,
        size: layer > 0.82 ? 2.2 : 1.75,
        maxHistory: 18,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 14,
        isGrand: true,
        glitterSeed: Math.random() * 100,
      });
    }

    // Inner glowing 8-petal Star-Lotus ring
    const lotusCount = Math.max(48, Math.round(88 * quality));
    for (let i = 0; i < lotusCount; i++) {
      const theta = (i / lotusCount) * Math.PI * 2;
      const lobe = Math.abs(Math.cos(4 * theta));
      const speed = (74 + Math.random() * 14) * (0.58 + 0.42 * Math.pow(lobe, 0.68));
      const sx = fw.tx + Math.cos(theta) * 4;
      const sy = fw.ty + Math.sin(theta) * 4;
      const color = lobe > 0.66 ? 0xffe8a8 : 0xffc6d4;
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(theta) * speed,
        vy: Math.sin(theta) * speed - 4,
        gravity: 14,
        drag: 0.984,
        life: 0,
        rawAge: 0,
        maxLife: 4.2 + Math.random() * 0.6,
        color,
        size: lobe > 0.72 ? 1.95 : 1.55,
        maxHistory: 13,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 10,
        isGrand: true,
        glitterSeed: Math.random() * 100,
      });
    }

    // Inner rose-gold heart ring
    const heartCount = Math.max(24, Math.round(36 * quality));
    for (let h = 0; h < heartCount; h++) {
      const t = (h / heartCount) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const sx = fw.tx + hx * 0.2;
      const sy = fw.ty + hy * 0.2;
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: hx * 2.45,
        vy: hy * 2.45 - 3,
        gravity: 11,
        drag: 0.982,
        life: 0,
        rawAge: 0,
        maxLife: 3.8 + Math.random() * 0.5,
        color: h % 2 === 0 ? 0xffb3c6 : 0xfff4d6,
        size: 1.75,
        maxHistory: 11,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 10,
        isGrand: false,
        glitterSeed: 0,
      });
    }

    state.ritual.grandDone = true;
    state.ritual.silTargetPresence = 1.0;
    state.ritual.silTargetCloseness = 1.0;
    state.ritual.haloTarget = 1.0;
    state.puzzles.s7.grandDone = true;
    state.puzzles.s7.haloAlpha = 1.0;
    state.puzzles.s6.silTargetPresence = 1.0;
    state.puzzles.s6.silTargetCloseness = 1.0;
  } else if (isSecretLotus) {
    // 8-petal Golden Star-Lotus + Inner Heart bloom with champagne & rose-gold trails
    const petalCount = Math.max(64, Math.round(112 * quality));
    for (let i = 0; i < petalCount; i++) {
      const theta = (i / petalCount) * Math.PI * 2;
      const lobe = Math.abs(Math.cos(4 * theta));
      const petalMod = 0.56 + 0.44 * Math.pow(lobe, 0.68);
      const speed = (105 + Math.random() * 18) * petalMod;
      const sx = fw.tx + Math.cos(theta) * 5;
      const sy = fw.ty + Math.sin(theta) * 5;
      const color = lobe > 0.68 ? (i % 2 === 0 ? 0xffe8a8 : 0xfff4d6) : (i % 2 === 0 ? 0xffc6d4 : 0xffb3c6);
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(theta) * speed,
        vy: Math.sin(theta) * speed - 6,
        gravity: 15 + Math.random() * 4,
        drag: 0.982,
        life: 0,
        rawAge: 0,
        maxLife: 2.9 + Math.random() * 0.55,
        color,
        size: lobe > 0.72 ? 2.05 : 1.65,
        maxHistory: 13,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 10,
        isGrand: true,
        glitterSeed: Math.random() * 100,
      });
    }

    const heartCount = Math.max(24, Math.round(40 * quality));
    for (let h = 0; h < heartCount; h++) {
      const t = (h / heartCount) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const sx = fw.tx + hx * 0.25;
      const sy = fw.ty + hy * 0.25;
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: hx * 3.1,
        vy: hy * 3.1 - 4,
        gravity: 11,
        drag: 0.980,
        life: 0,
        rawAge: 0,
        maxLife: 2.65 + Math.random() * 0.4,
        color: h % 2 === 0 ? 0xffb3c6 : 0xffe8a8,
        size: 1.75,
        maxHistory: 11,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 10,
        isGrand: false,
        glitterSeed: 0,
      });
    }
  } else if (isGrand) {
    const rawCount = 168 + Math.floor(Math.random() * 48);
    const count = Math.max(72, Math.round(rawCount * quality));
    for (let i = 0; i < count; i++) {
      const layer = i % 5 === 0 ? 0.46 : i % 3 === 0 ? 0.76 : 1.0;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.14;
      const spawnR = 6 + Math.random() * 9;
      const sx = fw.tx + Math.cos(angle) * spawnR;
      const sy = fw.ty + Math.sin(angle) * spawnR;
      const speed = (82 + Math.random() * 124) * layer;
      const color = fw.palette[i % fw.palette.length];
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 8,
        gravity: 22 + Math.random() * 5,
        drag: 0.983,
        life: 0,
        rawAge: 0,
        maxLife: 4.2 + Math.random() * 0.9,
        color,
        size: layer > 0.8 ? 2.05 : 1.65,
        maxHistory: 16,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 12,
        isGrand: true,
        glitterSeed: Math.random() * 100,
      });
    }

    state.ritual.grandDone = true;
    state.ritual.silTargetPresence = 1.0;
    state.ritual.silTargetCloseness = 1.0;
    state.ritual.haloTarget = 1.0;
    state.puzzles.s7.grandDone = true;
    state.puzzles.s7.haloAlpha = 1.0;
    state.puzzles.s6.silTargetPresence = 1.0;
    state.puzzles.s6.silTargetCloseness = 1.0;
    if (!state.solvedMask[7] && state._onSceneSolved && Math.abs(7 - state.scrollPos) < 0.75) {
      state._onSceneSolved(7);
    }
  } else {
    const baseCount = fw.style === 'double' ? 84 : 68;
    const count = Math.max(30, Math.round(baseCount * quality));
    for (let i = 0; i < count; i++) {
      const ring = fw.style === 'double' && i % 2 === 0 ? 0.54 : 1.0;
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
      const spawnR = 4 + Math.random() * 6;
      const sx = fw.tx + Math.cos(angle) * spawnR;
      const sy = fw.ty + Math.sin(angle) * spawnR;
      const speed = (62 + Math.random() * 90) * ring;
      const color = fw.palette[i % fw.palette.length];
      sky.fireworkParticles.push({
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 34,
        drag: 0.968,
        life: 0,
        rawAge: 0,
        maxLife: 1.65 + Math.random() * 0.55,
        color,
        size: 1.85,
        maxHistory: 7,
        history: [{ x: sx, y: sy }],
        shimmer: Math.random() * 10,
        isGrand: false,
        glitterSeed: 0,
      });
    }
  }

  if (audio && audio.playFireworkBloom) {
    audio.playFireworkBloom(normX, isGrand);
  }
}

export function emitSparkler(sky, x, y, count = 5, boost = 0) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 28 + Math.random() * (92 + boost * 48);
    sky.sparklerSparks.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 10,
      life: 0,
      maxLife: 0.24 + Math.random() * (0.32 + boost * 0.14),
      canBranch: Math.random() < 0.34,
      color: Math.random() < 0.72 ? 0xffdf96 : 0xff9e5e,
    });
  }
}

// Scene 5: "掬水星归天" completion when fallen star is carried into sky vertex C
export function skyCompleteScene5StarScoop(sky, state, audio) {
  const s5 = state.puzzles.s5;
  s5.holdingStar = false;
  s5.levitating = false;
  s5.returningStar = false;
  if (s5.starBorn && s5.constelDone) return false;

  s5.starBorn = true;
  s5.starBornAnim = 0;
  s5.constelDone = true;

  const cPos = skyGetScene5StarPos(state, 2, true);
  for (let k = 0; k < 16; k++) {
    skySpawnMote(sky, cPos.x + (Math.random() - 0.5) * 16, cPos.y + (Math.random() - 0.5) * 16, true, 5);
  }
  emitSparkler(sky, cPos.x, cPos.y, 14, 0.9);
  if (audio && audio.playStarHarp) {
    audio.playStarHarp(s5.archStars[2].ny, clamp(cPos.x / (state.layout.w || 1), 0, 1));
  }
  triggerMeteorShower(sky, state, audio);
  if (state._onSceneSolved) {
    state._onSceneSolved(5);
  }
  return true;
}

// STRICT GATE: Freehand stardust painting only active after Scene 7 Finale is solved!
export function paintStardust(sky, state, px, py) {
  if (Boolean(state.solvedMask[7]) !== true) return false;
  const { layout } = state;
  if (py >= layout.horizonY * 0.93) return false;

  const pOff = stateParallaxOffset(state, 0.2);
  const nx = (px - pOff.x) / (layout.w || 1);
  const ny = (py - pOff.y) / (layout.horizonY || 1);

  let activeCount = 0;
  let oldestActive = null;
  for (let i = 0; i < sky.paintedStars.length; i++) {
    const ps = sky.paintedStars[i];
    if (!ps.retiring) {
      activeCount++;
      if (!oldestActive) oldestActive = ps;
    }
  }
  if (activeCount >= 48 && oldestActive) {
    oldestActive.retiring = true;
  }

  const hues = [0xfff3d6, 0xdbeafe, 0xfde68a, 0xe0e7ff, 0xf5d0fe];
  const idx = sky.paintedStarSeq++;
  sky.paintedStars.push({
    nx,
    ny,
    r: 0.9 + Math.random() * 1.0,
    phase: Math.random() * Math.PI * 2,
    speed: 1.4 + Math.random() * 1.6,
    age: 0,
    lifeDur: 8.0 + Math.random() * 4.0,
    retiring: false,
    dissolve: 0,
    crossGlint: idx % 4 === 0,
    color: hues[idx % hues.length],
    scene: clamp(Math.round(state.scrollPos), 0, 7),
  });
  return true;
}

export function releaseSkyWeave(sky, state) {
  const lp = sky.livePreview;
  if (Boolean(state.solvedMask[7]) !== true) {
    if (lp) {
      lp.active = false;
      lp.segLen = 0;
      lp.starIdx = -1;
    }
    return;
  }
  if (lp && lp.active && lp.segLen > 16 && state.pointer.lastStarIdx !== -1) {
    const curScene = clamp(Math.round(state.scrollPos), 0, 7);
    sky.dissolvingWisps.push({
      ax: lp.ax,
      ay: lp.ay,
      cx: lp.ctrlX,
      cy: lp.ctrlY,
      bx: lp.endX,
      by: lp.endY,
      age: 0,
      maxAge: 1.15,
      phase: Math.random() * Math.PI * 2,
      scene: curScene,
    });
    const moteCount = 6 + Math.floor(Math.random() * 3);
    for (let k = 0; k < moteCount; k++) {
      const t = (k + 0.5) / moteCount;
      const pt = skyQuadraticPt(lp.ax, lp.ay, lp.ctrlX, lp.ctrlY, lp.endX, lp.endY, t);
      skySpawnMote(sky, pt.x, pt.y, k % 2 === 0, curScene);
    }
  }
  if (lp) {
    lp.active = false;
    lp.segLen = 0;
    lp.starIdx = -1;
  }
}

// STRICT GATE: Star-weaving only active after Scene 7 Finale is solved!
export function tryWeaveStar(sky, state, px, py, audio, isTap = false) {
  if (Boolean(state.solvedMask[7]) !== true) {
    return { hit: false, linked: false };
  }
  const { layout } = state;
  if (py > layout.horizonY * 0.93) return { hit: false, linked: false };

  const pOff = stateParallaxOffset(state, 0.2);
  const localX = px - pOff.x;
  const localY = py - pOff.y;
  const maxStars = skyMaxVisibleStars(sky, state);

  let hitIdx = -1;
  let bestDist = isTap ? 44 : 38;

  for (let i = 0; i < maxStars; i++) {
    const s = sky.stars[i];
    if (!s.isAnchor) continue;
    const sx = s.nx * layout.w;
    const sy = s.ny * layout.horizonY;
    const d = Math.hypot(localX - sx, localY - sy);
    if (d < bestDist) {
      bestDist = d;
      hitIdx = i;
    }
  }

  if (hitIdx === -1) {
    return { hit: false, linked: false };
  }

  sky.stars[hitIdx].glowBoost = 1.0;

  let prev = state.pointer.lastStarIdx;
  if (prev === -1 && sky.tapAnchorTimer > 0 && sky.tapAnchorIdx !== -1) {
    prev = sky.tapAnchorIdx;
  }

  let linked = false;
  if (prev !== -1 && prev !== hitIdx) {
    const sA = sky.stars[prev];
    const sB = sky.stars[hitIdx];
    const dx = (sB.nx - sA.nx) * layout.w;
    const dy = (sB.ny - sA.ny) * layout.horizonY;
    const dist = Math.hypot(dx, dy);
    if (dist >= 42 && dist <= Math.min(240, layout.focalW * 0.58)) {
      const exists = sky.starLinks.some(
        (l) => !l.retiring && ((l.a === prev && l.b === hitIdx) || (l.a === hitIdx && l.b === prev))
      );
      if (!exists) {
        let activeLinkCount = 0;
        let oldestActiveLink = null;
        for (let k = 0; k < sky.starLinks.length; k++) {
          const lk = sky.starLinks[k];
          if (!lk.retiring) {
            activeLinkCount++;
            if (!oldestActiveLink) oldestActiveLink = lk;
          }
        }
        if (activeLinkCount >= 7 && oldestActiveLink) {
          oldestActiveLink.retiring = true;
        }

        const cross = dx * (state.pointer.vy || 0) - dy * (state.pointer.vx || 0);
        const bendSign = Math.abs(cross) > 0.05
          ? (cross >= 0 ? 1 : -1)
          : ((sA.nx + sB.nx) * 0.5 >= 0.5 ? 1 : -1);

        sky.starLinks.push({
          a: prev,
          b: hitIdx,
          alpha: 0,
          targetAlpha: 0.88,
          age: 0,
          grow: 0,
          dissolve: 0,
          retiring: false,
          bendSign,
          phase: Math.random() * Math.PI * 2,
          moteAccum: 0,
          scene: clamp(Math.round(state.scrollPos), 0, 7),
        });
        linked = true;

        if (audio && audio.playStarHarp) {
          audio.playStarHarp(sB.ny, clamp(sB.nx, 0, 1));
        }

        state.ritual.weaveCount += 1;
        if (state.ritual.weaveCount >= 5 && state.ritual.showerCooldown <= 0) {
          state.ritual.weaveCount = 0;
          state.ritual.showerCooldown = 12.0;
          state.ritual.r3Done = true;
          triggerMeteorShower(sky, state, audio);
        }
      }
    }
  }

  if (!linked && (isTap || state.pointer.lastStarIdx !== hitIdx)) {
    if (audio && audio.playStarHarp) {
      const st = sky.stars[hitIdx];
      audio.playStarHarp(st.ny, clamp(st.nx, 0, 1));
    }
  }

  state.pointer.lastStarIdx = hitIdx;
  sky.tapAnchorIdx = hitIdx;
  sky.tapAnchorTimer = 2.5;

  return { hit: true, linked };
}

export function updateSky(sky, state, dt, audio) {
  const { layout, quality, time, puzzles } = state;
  const finaleUnlocked = Boolean(state.solvedMask[7]);

  if (sky.tapAnchorTimer > 0) {
    sky.tapAnchorTimer = Math.max(0, sky.tapAnchorTimer - dt);
    if (sky.tapAnchorTimer <= 0) sky.tapAnchorIdx = -1;
  }

  if (sky.milkySurge > 0) {
    sky.milkySurge = Math.max(0, sky.milkySurge - dt * 0.25);
  }

  if (sky.chargeFlash > 0) {
    sky.chargeFlash = Math.max(0, sky.chargeFlash - dt * 2.4);
  }

  if (puzzles.s5.starBorn && puzzles.s5.starBornAnim < 1) {
    puzzles.s5.starBornAnim = Math.min(1, puzzles.s5.starBornAnim + dt * 1.8);
  }

  // Scene 5 Second-1 upward-drifting golden stardust guide stream toward sky cradle C
  if (Math.abs(5 - state.scrollPos) < 0.65 && !puzzles.s5.starBorn) {
    sky.s5GuideAccum = (sky.s5GuideAccum || 0) + dt;
    if (sky.s5GuideAccum >= 0.18) {
      sky.s5GuideAccum = 0;
      const cPos = skyGetScene5StarPos(state, 2, true);
      const frac = Math.random() * 0.45;
      const startY = lerp(layout.horizonY + 24, cPos.y + 18, frac);
      const curveShiftX = Math.sin(frac * Math.PI) * -10 + (Math.random() - 0.5) * 10;
      skySpawnMote(sky, cPos.x + curveShiftX, startY, true, 5);
    }
  }

  const maxStars = skyMaxVisibleStars(sky, state);
  const pOff = stateParallaxOffset(state, 0.2);

  if (state.pointer.active && (state.pointer.downX !== sky.lastDownX || state.pointer.downY !== sky.lastDownY)) {
    sky.lastDownX = state.pointer.downX;
    sky.lastDownY = state.pointer.downY;
    if (sky.tapAnchorIdx !== -1 && sky.stars[sky.tapAnchorIdx]) {
      const anc = sky.stars[sky.tapAnchorIdx];
      const ax = anc.nx * layout.w + pOff.x;
      const ay = anc.ny * layout.horizonY + pOff.y;
      if (Math.hypot(state.pointer.downX - ax, state.pointer.downY - ay) > 110) {
        sky.tapAnchorIdx = -1;
        sky.tapAnchorTimer = 0;
      }
    }
  }

  const pointerInSky = finaleUnlocked && state.pointer.active && state.pointer.y < layout.horizonY * 0.95;
  const localPtrX = state.pointer.x - pOff.x;
  const localPtrY = state.pointer.y - pOff.y;

  let nearestStarIdx = -1;
  let nearestStarDist = 60;

  for (let i = 0; i < sky.stars.length; i++) {
    const s = sky.stars[i];
    if (s.glowBoost > 0) {
      s.glowBoost = Math.max(0, s.glowBoost - dt * 0.85);
    }
    s.hintGlow = Math.max(0, s.hintGlow - dt * 2.2);

    let targetMag = 0;
    if (pointerInSky && i < maxStars) {
      const sx = s.nx * layout.w;
      const sy = s.ny * layout.horizonY;
      const d = Math.hypot(localPtrX - sx, localYDiff(localPtrY, sy));
      if (d < 68) {
        targetMag = 1 - d / 68;
      }
      if (i !== state.pointer.lastStarIdx && d < nearestStarDist) {
        nearestStarDist = d;
        nearestStarIdx = i;
      }
    }
    s.magGlow = lerp(s.magGlow, targetMag, clamp(dt * 12, 0, 1));
  }

  for (let i = sky.paintedStars.length - 1; i >= 0; i--) {
    const ps = sky.paintedStars[i];
    ps.age += dt;
    if (!ps.retiring && ps.age >= ps.lifeDur) {
      ps.retiring = true;
    }
    if (ps.retiring) {
      ps.dissolve = Math.min(1, ps.dissolve + dt / 2.8);
      if (ps.dissolve >= 1) {
        sky.paintedStars.splice(i, 1);
      }
    }
  }

  for (let i = sky.starLinks.length - 1; i >= 0; i--) {
    const l = sky.starLinks[i];
    l.age += dt;
    l.grow = Math.min(1, l.grow + dt / 0.42);
    if (!l.retiring && l.age >= 26) {
      l.retiring = true;
    }
    if (!l.retiring) {
      l.alpha = lerp(l.alpha, l.targetAlpha, clamp(dt * 3.5, 0, 1));
    } else {
      l.dissolve = Math.min(1, l.dissolve + dt / 2.4);
      l.moteAccum += dt;
      if (l.moteAccum >= 0.18) {
        l.moteAccum = 0;
        const sa = sky.stars[l.a];
        const sb = sky.stars[l.b];
        const ax = sa.nx * layout.w + pOff.x;
        const ay = sa.ny * layout.horizonY + pOff.y;
        const bx = sb.nx * layout.w + pOff.x;
        const by = sb.ny * layout.horizonY + pOff.y;
        const ctrl = skyLinkCurveControl(ax, ay, bx, by, l.bendSign, l.phase, time);
        const tStart = smoothstep(0, 1, l.dissolve) * 0.82;
        const tMote = lerp(tStart, 0.95, Math.random() * 0.5);
        const pt = skyQuadraticPt(ax, ay, ctrl.cx, ctrl.cy, bx, by, tMote);
        skySpawnMote(sky, pt.x, pt.y, Math.random() < 0.65, l.scene);
      }
      if (l.dissolve >= 1) {
        sky.starLinks.splice(i, 1);
      }
    }
  }

  // Live elastic silk preview thread strictly gated to Finale unlocked
  const lp = sky.livePreview;
  if (pointerInSky && state.pointer.lastStarIdx !== -1) {
    const sa = sky.stars[state.pointer.lastStarIdx];
    const ax = sa.nx * layout.w + pOff.x;
    const ay = sa.ny * layout.horizonY + pOff.y;
    let endX = state.pointer.x;
    let endY = state.pointer.y;

    if (nearestStarIdx !== -1) {
      const ns = sky.stars[nearestStarIdx];
      const pull = (1 - nearestStarDist / 60) * 0.48;
      endX = lerp(endX, ns.nx * layout.w + pOff.x, pull);
      endY = lerp(endY, ns.ny * layout.horizonY + pOff.y, pull);
    }

    const dx = endX - ax;
    const dy = endY - ay;
    const segLen = Math.hypot(dx, dy);
    const nx = -dy / (segLen || 1);
    const ny = dx / (segLen || 1);
    const sag = 8 + segLen * 0.055;
    const targetCtrlX = (ax + endX) * 0.5 + nx * sag * 0.6 - clamp(state.pointer.vx * 0.018, -14, 14);
    const targetCtrlY = (ay + endY) * 0.5 + Math.abs(ny) * sag * 0.4 + 6 - clamp(state.pointer.vy * 0.018, -14, 14);

    if (!lp.active || lp.starIdx !== state.pointer.lastStarIdx) {
      lp.ctrlX = targetCtrlX;
      lp.ctrlY = targetCtrlY;
    } else {
      const springK = clamp(dt * 14, 0, 1);
      lp.ctrlX = lerp(lp.ctrlX, targetCtrlX, springK);
      lp.ctrlY = lerp(lp.ctrlY, targetCtrlY, springK);
    }
    lp.active = true;
    lp.ax = ax;
    lp.ay = ay;
    lp.endX = endX;
    lp.endY = endY;
    lp.segLen = segLen;
    lp.starIdx = state.pointer.lastStarIdx;
  } else {
    lp.active = false;
  }

  for (let i = sky.dissolvingWisps.length - 1; i >= 0; i--) {
    const wisp = sky.dissolvingWisps[i];
    wisp.age += dt;
    wisp.cy -= 8 * dt;
    wisp.by -= 5 * dt;
    if (wisp.age >= wisp.maxAge) {
      sky.dissolvingWisps.splice(i, 1);
    }
  }

  for (let i = sky.stardustMotes.length - 1; i >= 0; i--) {
    const mt = sky.stardustMotes[i];
    mt.age += dt;
    if (mt.age >= mt.maxAge) {
      sky.stardustMotes.splice(i, 1);
      continue;
    }
    mt.x += (mt.vx + Math.sin(time * 2.2 + i) * 4) * dt;
    mt.y += mt.vy * dt;
    mt.vx *= 0.98;
  }

  for (let i = sky.showerQueue.length - 1; i >= 0; i--) {
    const item = sky.showerQueue[i];
    item.delay -= dt;
    if (item.delay <= 0) {
      spawnMeteor(sky, layout, item.nx * layout.w, item.ny * layout.horizonY, true);
      sky.showerQueue.splice(i, 1);
    }
  }

  if (state.scrollPos >= 4.5) {
    sky.nextAutoMeteor -= dt;
    if (sky.nextAutoMeteor <= 0) {
      if (sky.meteors.length === 0 && sky.showerQueue.length === 0) {
        spawnMeteor(sky, layout);
      }
      sky.nextAutoMeteor = 15.0 + Math.random() * 5.0;
    }
  }

  for (let i = sky.meteors.length - 1; i >= 0; i--) {
    const m = sky.meteors[i];
    m.life += dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.isWishing) {
      m.moteAccum = (m.moteAccum || 0) + dt;
      if (m.moteAccum >= 0.045) {
        m.moteAccum = 0;
        skySpawnMote(sky, m.x + (Math.random() - 0.5) * 4, m.y + (Math.random() - 0.5) * 4, true, 7);
      }
    }
    if (m.life >= m.maxLife) sky.meteors.splice(i, 1);
  }

  if (sky.skyLanterns && sky.skyLanterns.length > 0) {
    for (let i = sky.skyLanterns.length - 1; i >= 0; i--) {
      const ln = sky.skyLanterns[i];
      ln.age += dt;
      if (ln.age >= ln.maxAge || ln.y < -36) {
        sky.skyLanterns.splice(i, 1);
        continue;
      }
      const breezeX = Math.sin(time * ln.swaySpeed + ln.swayPhase) * 7.5;
      ln.x += (ln.vx + breezeX) * dt;
      ln.y += ln.vy * dt;
    }
  }

  for (let i = sky.activeBlooms.length - 1; i >= 0; i--) {
    const b = sky.activeBlooms[i];
    b.age += dt;
    if (b.age >= b.maxAge) sky.activeBlooms.splice(i, 1);
  }

  for (let i = sky.fireworks.length - 1; i >= 0; i--) {
    const fw = sky.fireworks[i];
    fw.elapsed += dt;
    const t = clamp(fw.elapsed / fw.duration, 0, 1);
    const ease = 1 - Math.pow(1 - t, 2.35);
    const nx = lerp(fw.x, fw.tx, t);
    const ny = lerp(fw.y, fw.ty, ease);
    fw.trail.push({ x: nx, y: ny });
    if (fw.trail.length > (fw.isGrand ? 14 : 10)) fw.trail.shift();
    fw.curX = nx;
    fw.curY = ny;

    if (fw.isGrand && quality >= 0.6) {
      fw.emberAccum += dt;
      if (fw.emberAccum >= 0.035) {
        fw.emberAccum = 0;
        sky.sparklerSparks.push({
          x: nx + (Math.random() - 0.5) * 4,
          y: ny + 3,
          vx: (Math.random() - 0.5) * 22,
          vy: 20 + Math.random() * 35,
          life: 0,
          maxLife: 0.28 + Math.random() * 0.2,
          canBranch: false,
          color: 0xffdf96,
        });
      }
    }

    if (t >= 1) {
      skyExplodeFirework(sky, fw, state, audio);
      sky.fireworks.splice(i, 1);
    }
  }

  for (let i = sky.fireworkParticles.length - 1; i >= 0; i--) {
    const p = sky.fireworkParticles[i];
    p.rawAge += dt;
    let timeScale = 1.0;
    if (p.isGrand) {
      if (p.rawAge < 0.14) {
        timeScale = 1.45;
      } else if (p.rawAge < 0.18) {
        timeScale = lerp(1.45, 0.36, (p.rawAge - 0.14) / 0.04);
      } else if (p.rawAge < 1.15) {
        timeScale = 0.36;
      } else {
        timeScale = lerp(0.36, 0.80, smoothstep(1.15, 1.65, p.rawAge));
      }
    }
    const effDt = dt * timeScale;

    p.life += dt;
    if (p.life >= p.maxLife) {
      sky.fireworkParticles.splice(i, 1);
      continue;
    }
    const dragPow = Math.pow(p.drag, effDt * 60);
    p.vx *= dragPow;
    p.vy = p.vy * dragPow + p.gravity * effDt;
    if (p.isGrand && p.rawAge > 0.35) {
      p.vx += Math.sin(time * 2.1 + p.glitterSeed) * 6.5 * effDt;
    }
    p.x += p.vx * effDt;
    p.y += p.vy * effDt;
    p.history.push({ x: p.x, y: p.y });
    if (p.history.length > (p.maxHistory || 7)) p.history.shift();

    if (p.isGrand && quality >= 0.6 && p.life / p.maxLife > 0.62 && sky.stardustMotes.length < 110 && Math.random() < 0.015) {
      sky.stardustMotes.push({
        x: p.x + (Math.random() - 0.5) * 3,
        y: p.y + (Math.random() - 0.5) * 3,
        vx: (Math.random() - 0.5) * 10,
        vy: 5 + Math.random() * 10,
        age: 0,
        maxAge: 0.75 + Math.random() * 0.55,
        size: 0.85 + Math.random() * 0.65,
        warm: true,
        scene: 7,
      });
    }
  }

  const canCharge = Math.abs(7 - state.scrollPos) < 0.75 || finaleUnlocked;
  if (canCharge && state.pointer.active && !state.pointer.isDragging && state.pointer.holdTime > 0.15) {
    const charge = clamp((state.pointer.holdTime - 0.15) / 0.55, 0, 1);
    state.pointer.charge = charge;
    const normX = clamp(state.pointer.x / (layout.w || 1), 0, 1);
    if (audio && audio.setChargeLevel) {
      audio.setChargeLevel(charge, normX);
    }

    if (charge >= 1.0 && !state.pointer.chargeFullFired) {
      state.pointer.chargeFullFired = true;
      sky.chargeFlash = 1.0;
      try {
        if (navigator && navigator.vibrate) navigator.vibrate(12);
      } catch (_) {}
    }

    sky.sparklerAccum += dt;
    const emitInterval = lerp(0.042, 0.018, charge);
    if (sky.sparklerAccum >= emitInterval) {
      sky.sparklerAccum = 0;
      const sparkCount = Math.max(2, Math.round(lerp(2.5, 7.0, charge) * quality));
      emitSparkler(sky, state.pointer.x, state.pointer.y, sparkCount, charge);
      if (audio && audio.playSparklerCrackle && Math.random() < 0.42 + charge * 0.25) {
        audio.playSparklerCrackle(normX);
      }
    }
  }

  for (let i = sky.sparklerSparks.length - 1; i >= 0; i--) {
    const sp = sky.sparklerSparks[i];
    sp.life += dt;
    if (sp.life >= sp.maxLife) {
      if (sp.canBranch && sky.sparklerSparks.length < 150) {
        for (let k = 0; k < 3; k++) {
          const ba = Math.random() * Math.PI * 2;
          const bspd = 18 + Math.random() * 38;
          sky.sparklerSparks.push({
            x: sp.x,
            y: sp.y,
            vx: Math.cos(ba) * bspd,
            vy: Math.sin(ba) * bspd,
            life: 0,
            maxLife: 0.12 + Math.random() * 0.1,
            canBranch: false,
            color: 0xfff3d1,
          });
        }
      }
      sky.sparklerSparks.splice(i, 1);
      continue;
    }
    sp.vx *= 0.95;
    sp.vy = sp.vy * 0.95 + 58 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
  }
}

function localYDiff(a, b) {
  return a - b;
}

export function renderSky(ctx, sky, state) {
  const { layout, harmony, time, quality, lighting, pulse, scrollPos, puzzles } = state;
  const { w, h, horizonY } = layout;
  const beatBreath = 1 + 0.045 * Math.cos((pulse?.beatPhase ?? 0) * Math.PI * 2);
  const finaleUnlocked = Boolean(state.solvedMask[7]);

  // 1. Makoto Shinkai twilight-to-deep-cosmos sky gradient shifting smoothly across 8 scenes
  const duskT = smoothstep(0.0, 1.5, scrollPos);
  const deepT = smoothstep(0.0, 0.75, harmony);
  const warmFestivalT = clamp(
    smoothstep(3.4, 4.4, scrollPos) * (1 - smoothstep(4.6, 5.4, scrollPos)) * 0.55 +
    smoothstep(5.8, 7.0, scrollPos) * 0.85,
    0,
    1
  );

  const topCol = lerpColor(0x0c1332, lerpColor(0x060919, 0x040716, deepT), duskT);
  const upperMidCol = lerpColor(0x1a224d, lerpColor(0x0e1638, 0x131d4f, deepT), duskT);
  const lowerMidCol = lerpColor(0x3a2d54, lerpColor(0x1f254d, 0x2c2459, warmFestivalT), duskT);
  const horizonCol = lerpColor(0x6b4764, lerpColor(0x363056, 0x5d3b5c, warmFestivalT), duskT);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
  skyGrad.addColorStop(0.0, topCol);
  skyGrad.addColorStop(0.42, upperMidCol);
  skyGrad.addColorStop(0.78, lowerMidCol);
  skyGrad.addColorStop(1.0, horizonCol);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-16, 0, w + 32, horizonY + 14);

  const villageGlow = puzzles.s2.fogAlpha < 0.4 ? 0.14 : 0;
  if (warmFestivalT > 0.05 || villageGlow > 0) {
    const festGlowAlpha = clamp(warmFestivalT * 0.24 + villageGlow, 0, 0.30);
    const rg = ctx.createRadialGradient(
      layout.centerX,
      horizonY * 0.96,
      8,
      layout.centerX,
      horizonY * 0.96,
      Math.max(w * 0.55, layout.focalW * 0.85)
    );
    rg.addColorStop(0, `rgba(255, 168, 92, ${festGlowAlpha.toFixed(3)})`);
    rg.addColorStop(0.48, `rgba(168, 85, 167, ${(festGlowAlpha * 0.45).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(20, 18, 48, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, horizonY + 12);
  }

  const starParallax = stateParallaxOffset(state, 0.2);

  // 2. Diagonal Milky Way Nebula
  const surge = sky.milkySurge;
  const scene5Milky = clamp(1 - Math.abs(5 - scrollPos) * 0.8, 0, 1) * 0.48;
  const milkyVis = clamp(smoothstep(0.06, 0.82, harmony) + surge * 0.65 + scene5Milky, 0, 1.45);
  if (milkyVis > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const puffStep = quality < 0.6 ? 2 : 1;
    for (let i = 0; i < sky.nebulaPuffs.length; i += puffStep) {
      const p = sky.nebulaPuffs[i];
      const px = p.nx * w + Math.sin(time * 0.12 + p.drift) * 8 + starParallax.x;
      const py = p.ny * horizonY + starParallax.y;
      const rad = p.radiusFactor * Math.max(w * 0.68, horizonY * 1.05) * (1 + surge * 0.18);
      const a = clamp(p.alpha * (0.48 + milkyVis * 1.38 + surge * 0.85), 0, 0.28);
      const r = (p.tone >> 16) & 255;
      const g = (p.tone >> 8) & 255;
      const b = p.tone & 255;
      const ng = ctx.createRadialGradient(px, py, 0, px, py, rad);
      ng.addColorStop(0, `rgba(${r},${g},${b},${a.toFixed(3)})`);
      ng.addColorStop(0.55, `rgba(${r},${g},${b},${(a * 0.36).toFixed(3)})`);
      ng.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = ng;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Localized real-time sky burst flash
  if (lighting.sky.i > 0.015) {
    const bx = lighting.sky.nx * w;
    const by = lighting.sky.ny * h;
    const flashR = Math.min(w, horizonY) * 0.72;
    const flashA = clamp(lighting.sky.i * 0.22, 0, 0.28);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(bx, by, 4, bx, by, flashR);
    fg.addColorStop(0, `rgba(${Math.round(lighting.sky.r)},${Math.round(lighting.sky.g)},${Math.round(lighting.sky.b)},${flashA.toFixed(3)})`);
    fg.addColorStop(0.46, `rgba(148, 108, 212, ${(flashA * 0.34).toFixed(3)})`);
    fg.addColorStop(1, 'rgba(72, 56, 148, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(-16, 0, w + 32, horizonY + 14);
    ctx.restore();
  }

  // 4. Starfield
  const starDensity = clamp(lerp(0.54, 1.0, smoothstep(0.0, 0.72, harmony)) + surge * 0.35, 0.5, 1.0);
  const maxStars = skyMaxVisibleStars(sky, state);
  ctx.save();
  for (let i = 0; i < maxStars; i++) {
    const s = sky.stars[i];
    const sx = s.nx * w + starParallax.x;
    const sy = s.ny * horizonY + starParallax.y;
    if (sx < -12 || sx > w + 12 || sy < -8 || sy > horizonY + 8) continue;

    const boost = finaleUnlocked ? Math.max(s.glowBoost, s.magGlow * 0.78) : 0;
    const twinkle = (0.55 + 0.45 * Math.sin(time * s.speed + s.phase)) * (s.isAnchor ? beatBreath : 1);
    const alpha = clamp(twinkle * (0.48 + 0.52 * starDensity) + boost * 0.58 + surge * 0.18, 0.08, 1);
    const r = (s.color >> 16) & 255;
    const g = (s.color >> 8) & 255;
    const b = s.color & 255;
    const rad = s.r * (1 + boost * 0.85);

    if (s.isAnchor || boost > 0.05) {
      const haloR = rad * (3.6 + boost * 3.8);
      const hg = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
      hg.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.56).toFixed(3)})`);
      hg.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Multi-temperature anchor-star micro-diffraction crosses pulsing delicately with beatPhase
      const spikePulse = 1 + 0.08 * Math.cos((pulse?.beatPhase ?? 0) * Math.PI * 2);
      const arm = rad * (2.2 + boost * 3.4 + (harmony > 0.52 ? 0.65 : 0)) * spikePulse;
      const spikeCol = (s.color === 0xfff3d6 || s.color === 0xfde68a)
        ? '255,234,178' // warm champagne gold
        : (s.color === 0xdbeafe || s.color === 0xc7d2fe)
          ? '196,226,255' // pale sapphire
          : '252,248,242'; // soft ivory
      const spikeA = alpha * ((boost > 0.08 || harmony > 0.52) ? (0.44 + boost * 0.34) : 0.24);

      ctx.strokeStyle = `rgba(${spikeCol},${spikeA.toFixed(3)})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(sx - arm, sy);
      ctx.lineTo(sx + arm, sy);
      ctx.moveTo(sx, sy - arm);
      ctx.lineTo(sx, sy + arm);
      ctx.stroke();

      if (boost > 0.1 || harmony > 0.65) {
        const dArm = arm * 0.45;
        ctx.strokeStyle = `rgba(${spikeCol},${(spikeA * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(sx - dArm, sy - dArm);
        ctx.lineTo(sx + dArm, sy + dArm);
        ctx.moveTo(sx - dArm, sy + dArm);
        ctx.lineTo(sx + dArm, sy - dArm);
        ctx.stroke();
      }
    }

    if (finaleUnlocked && i === sky.tapAnchorIdx && sky.tapAnchorTimer > 0) {
      const ringA = clamp(sky.tapAnchorTimer / 2.5, 0, 1) * 0.55;
      const ringR = 8 + 2.5 * Math.sin(time * 5.2);
      ctx.strokeStyle = `rgba(254, 240, 138, ${ringA.toFixed(3)})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(sx, sy, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4a. Scene 5 (星滩) "掬水星归天" Sky Arch A-B-(hollow cradle C)-D
  if (Math.abs(5 - scrollPos) < 1.25) {
    const s5 = puzzles.s5;
    const cPos = skyGetScene5StarPos(state, 2, true);
    const s5Vis = cPos.alpha;

    if (s5Vis > 0.02) {
      const stayHint = state.sceneIndex === 5 && !state.solvedMask[5] && state.sceneStayTime > 12
        ? smoothstep(12, 14, state.sceneStayTime) * 0.45
        : 0;

      for (let k = 0; k < 4; k++) {
        const pos = skyGetScene5StarPos(state, k, true);
        if (k === 2 && !s5.starBorn) {
          // Second-1 guiding arc from waterline toward sky cradle C + pulsing hollow cradle
          const activeHold = s5.holdingStar || s5.levitating;
          const cradlePulse = 0.55 + 0.45 * Math.sin(time * 2.6);
          const cradleA = clamp((activeHold ? 0.90 : 0.42 + stayHint) * cradlePulse * s5Vis, 0, 0.95);
          const cradleR = activeHold ? 18 + Math.sin(time * 5) * 2.5 : 13 + Math.sin(time * 2.4) * 2;
          ctx.save();
          ctx.globalCompositeOperation = 'screen';
          const arcGrad = ctx.createLinearGradient(pos.x, horizonY + 4, pos.x, pos.y + cradleR);
          arcGrad.addColorStop(0, `rgba(186, 230, 253, ${(0.16 * cradlePulse * s5Vis).toFixed(3)})`);
          arcGrad.addColorStop(0.55, `rgba(255, 224, 150, ${(0.32 * cradlePulse * s5Vis).toFixed(3)})`);
          arcGrad.addColorStop(1, `rgba(255, 240, 186, ${(0.42 * cradlePulse * s5Vis).toFixed(3)})`);
          ctx.strokeStyle = arcGrad;
          ctx.lineWidth = 1.15;
          ctx.setLineDash([4, 6]);
          ctx.lineDashOffset = -time * 18;
          ctx.beginPath();
          ctx.moveTo(pos.x, horizonY + 4);
          ctx.quadraticCurveTo(pos.x - 14, lerp(horizonY, pos.y, 0.5), pos.x, pos.y + cradleR);
          ctx.stroke();

          ctx.lineDashOffset = 0;
          ctx.strokeStyle = `rgba(255, 228, 156, ${cradleA.toFixed(3)})`;
          ctx.lineWidth = activeHold ? 1.6 : 1.15;
          ctx.setLineDash([3, 4]);
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, cradleR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Inner soft architectural compass ring & 4 cardinal ticks
          ctx.strokeStyle = `rgba(218, 240, 255, ${(cradleA * 0.45).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, cradleR * 0.68, 0, Math.PI * 2);
          ctx.stroke();
          for (let tk = 0; tk < 4; tk++) {
            const ta = (tk * Math.PI) / 2;
            const r0 = cradleR + 2;
            const r1 = cradleR + 5;
            ctx.beginPath();
            ctx.moveTo(pos.x + Math.cos(ta) * r0, pos.y + Math.sin(ta) * r0);
            ctx.lineTo(pos.x + Math.cos(ta) * r1, pos.y + Math.sin(ta) * r1);
            ctx.stroke();
          }
          ctx.restore();
          continue;
        }

        const isBornC = k === 2;
        const animScale = isBornC ? smoothstep(0, 1, s5.starBornAnim) : 1.0;
        const pulseStar = 0.82 + 0.18 * Math.sin(time * 2.4 + k * 1.4);
        const starA = clamp(s5Vis * pulseStar * animScale, 0, 1);
        const haloR = (isBornC ? 24 : 16) * animScale;

        const hg = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, haloR);
        hg.addColorStop(0, isBornC ? `rgba(255, 244, 194, ${(starA * 0.90).toFixed(3)})` : `rgba(210, 234, 255, ${(starA * 0.72).toFixed(3)})`);
        hg.addColorStop(0.5, isBornC ? `rgba(255, 198, 96, ${(starA * 0.40).toFixed(3)})` : `rgba(148, 196, 255, ${(starA * 0.25).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(180, 220, 255, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        const arm = (isBornC ? 14 : 9) * animScale;
        ctx.strokeStyle = `rgba(255, 250, 232, ${(starA * 0.74).toFixed(3)})`;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(pos.x - arm, pos.y);
        ctx.lineTo(pos.x + arm, pos.y);
        ctx.moveTo(pos.x, pos.y - arm);
        ctx.lineTo(pos.x, pos.y + arm);
        ctx.stroke();

        ctx.fillStyle = isBornC ? `rgba(255, 248, 214, ${starA.toFixed(3)})` : `rgba(232, 244, 255, ${starA.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (isBornC ? 3.5 : 2.8) * animScale, 0, Math.PI * 2);
        ctx.fill();
      }

      // Automatic gossamer shimmer across A-B-C-D once C is returned to sky!
      if (s5.constelDone) {
        const anim = smoothstep(0, 1, s5.starBornAnim);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let k = 0; k < 3; k++) {
          const p0 = skyGetScene5StarPos(state, k, true);
          const p1 = skyGetScene5StarPos(state, k + 1, true);
          const ctrl = skyLinkCurveControl(p0.x, p0.y, p1.x, p1.y, k % 2 === 0 ? 1 : -1, k * 1.3, time);
          const lg = ctx.createLinearGradient(p0.x, p0.y, p1.x, p1.y);
          lg.addColorStop(0, `rgba(186, 230, 253, ${(0.55 * anim * s5Vis).toFixed(3)})`);
          lg.addColorStop(0.5, `rgba(254, 240, 138, ${(0.72 * anim * s5Vis).toFixed(3)})`);
          lg.addColorStop(1, `rgba(196, 181, 253, ${(0.55 * anim * s5Vis).toFixed(3)})`);
          ctx.strokeStyle = `rgba(254, 240, 178, ${(0.18 * anim * s5Vis).toFixed(3)})`;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(ctrl.cx, ctrl.cy, p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = lg;
          ctx.lineWidth = 1.25;
          ctx.stroke();

          const beadT = (time * 0.34 + k * 0.31) % 1;
          const bp = skyQuadraticPt(p0.x, p0.y, ctrl.cx, ctrl.cy, p1.x, p1.y, beadT);
          const bg = ctx.createRadialGradient(bp.x, bp.y, 0, bp.x, bp.y, 5.5);
          bg.addColorStop(0, `rgba(255, 252, 232, ${(0.90 * anim * s5Vis).toFixed(3)})`);
          bg.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // 4b. Finale-Gated Freehand Painted Stardust & Curved Star-Chords
  if (finaleUnlocked) {
    for (let i = 0; i < sky.paintedStars.length; i++) {
      const ps = sky.paintedStars[i];
      const anc = skySceneScrollAnchor(ps.scene, state);
      if (anc.vis <= 0.01) continue;
      const sx = ps.nx * w + starParallax.x + anc.shiftX;
      const sy = ps.ny * horizonY + starParallax.y;
      if (sx < -12 || sx > w + 12 || sy < -8 || sy > horizonY + 8) continue;

      const bloom = smoothstep(0, 0.35, ps.age);
      const cosFade = ps.retiring ? 0.5 * (1 + Math.cos(Math.PI * ps.dissolve)) : 1.0;
      const twinkle = 0.65 + 0.35 * Math.sin(time * ps.speed + ps.phase);
      const alpha = clamp(bloom * cosFade * twinkle * anc.vis, 0, 1);
      if (alpha <= 0.01) continue;

      const r = (ps.color >> 16) & 255;
      const g = (ps.color >> 8) & 255;
      const b = ps.color & 255;
      const rad = ps.r * (0.6 + 0.4 * bloom);

      const haloR = rad * 4.2;
      const hg = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
      hg.addColorStop(0, `rgba(${r},${g},${b},${(alpha * 0.52).toFixed(3)})`);
      hg.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
      ctx.fill();

      if (ps.crossGlint) {
        const arm = rad * 3.1;
        ctx.strokeStyle = `rgba(255,250,235,${(alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }

      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sky.starLinks.length > 0 || sky.livePreview.active || sky.dissolvingWisps.length > 0 || sky.stardustMotes.length > 0) {
      ctx.globalCompositeOperation = 'screen';
      const steps = 14;

      for (let i = 0; i < sky.starLinks.length; i++) {
        const l = sky.starLinks[i];
        const anc = skySceneScrollAnchor(l.scene, state);
        if (anc.vis <= 0.01) continue;

        const sa = sky.stars[l.a];
        const sb = sky.stars[l.b];
        const ax = sa.nx * w + starParallax.x + anc.shiftX;
        const ay = sa.ny * horizonY + starParallax.y;
        const bx = sb.nx * w + starParallax.x + anc.shiftX;
        const by = sb.ny * horizonY + starParallax.y;
        const ctrl = skyLinkCurveControl(ax, ay, bx, by, l.bendSign, l.phase, time);

        const tEnd = 1 - Math.pow(1 - l.grow, 3);
        const tStart = l.retiring ? smoothstep(0, 1, l.dissolve) * 0.82 : 0;
        if (tEnd <= tStart + 0.01) continue;

        const cosFade = l.retiring ? 0.5 * (1 + Math.cos(Math.PI * l.dissolve)) : 1.0;
        const boostA = clamp(l.alpha * cosFade * anc.vis * (1 + surge * 0.35), 0, 1);
        if (boostA <= 0.01) continue;

        const pStart = skyQuadraticPt(ax, ay, ctrl.cx, ctrl.cy, bx, by, tStart);
        const pEnd = skyQuadraticPt(ax, ay, ctrl.cx, ctrl.cy, bx, by, tEnd);
        const lg = ctx.createLinearGradient(pStart.x, pStart.y, pEnd.x, pEnd.y);
        lg.addColorStop(0, `rgba(186, 230, 253, ${(boostA * (l.retiring ? 0.25 : 0.76)).toFixed(3)})`);
        lg.addColorStop(0.5, `rgba(254, 240, 138, ${(boostA * 0.94).toFixed(3)})`);
        lg.addColorStop(1, `rgba(196, 181, 253, ${(boostA * 0.78).toFixed(3)})`);

        ctx.strokeStyle = lg;
        ctx.lineWidth = 1.45 + surge * 0.55;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        for (let sIdx = 1; sIdx <= steps; sIdx++) {
          const t = lerp(tStart, tEnd, sIdx / steps);
          const pt = skyQuadraticPt(ax, ay, ctrl.cx, ctrl.cy, bx, by, t);
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();

        const pearlT = (time * 0.28 + l.phase) % 1;
        if (pearlT >= tStart && pearlT <= tEnd) {
          const pp = skyQuadraticPt(ax, ay, ctrl.cx, ctrl.cy, bx, by, pearlT);
          const pg = ctx.createRadialGradient(pp.x, pp.y, 0, pp.x, pp.y, 6.5);
          pg.addColorStop(0, `rgba(255, 252, 236, ${(boostA * 0.95).toFixed(3)})`);
          pg.addColorStop(0.45, `rgba(254, 240, 138, ${(boostA * 0.45).toFixed(3)})`);
          pg.addColorStop(1, 'rgba(186, 230, 253, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(pp.x, pp.y, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const lp = sky.livePreview;
      if (lp.active && lp.segLen > 6 && lp.segLen <= 200) {
        const pGrad = ctx.createLinearGradient(lp.ax, lp.ay, lp.endX, lp.endY);
        pGrad.addColorStop(0, 'rgba(212, 232, 255, 0.36)');
        pGrad.addColorStop(0.6, 'rgba(212, 232, 255, 0.28)');
        pGrad.addColorStop(1, 'rgba(212, 232, 255, 0.14)');
        ctx.strokeStyle = pGrad;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(lp.ax, lp.ay);
        ctx.quadraticCurveTo(lp.ctrlX, lp.ctrlY, lp.endX, lp.endY);
        ctx.stroke();
      }

      for (let i = 0; i < sky.dissolvingWisps.length; i++) {
        const wisp = sky.dissolvingWisps[i];
        const anc = skySceneScrollAnchor(wisp.scene, state);
        if (anc.vis <= 0.01) continue;
        const p = clamp(wisp.age / wisp.maxAge, 0, 1);
        const fade = 0.5 * (1 + Math.cos(Math.PI * p)) * anc.vis;
        const tStart = smoothstep(0, 1, p) * 0.75;
        const p0 = skyQuadraticPt(
          wisp.ax + anc.shiftX,
          wisp.ay,
          wisp.cx + anc.shiftX,
          wisp.cy,
          wisp.bx + anc.shiftX,
          wisp.by,
          tStart
        );
        ctx.strokeStyle = `rgba(214, 232, 255, ${(fade * 0.62).toFixed(3)})`;
        ctx.lineWidth = 1.15 * (1 - p * 0.4);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        for (let sIdx = 1; sIdx <= 10; sIdx++) {
          const t = lerp(tStart, 1, sIdx / 10);
          const pt = skyQuadraticPt(
            wisp.ax + anc.shiftX,
            wisp.ay,
            wisp.cx + anc.shiftX,
            wisp.cy,
            wisp.bx + anc.shiftX,
            wisp.by,
            t
          );
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }

      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Upward-drifting stardust motes (used both by Scene 5 star-scoop & post-finale dissolve)
  if (sky.stardustMotes.length > 0) {
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < sky.stardustMotes.length; i++) {
      const mt = sky.stardustMotes[i];
      const anc = skySceneScrollAnchor(mt.scene, state);
      if (anc.vis <= 0.01) continue;
      const p = clamp(mt.age / mt.maxAge, 0, 1);
      const alpha = Math.sin(p * Math.PI) * 0.78 * anc.vis;
      if (alpha <= 0.01) continue;
      const mx = mt.x + anc.shiftX;
      const mg = ctx.createRadialGradient(mx, mt.y, 0, mx, mt.y, mt.size * 3.5);
      mg.addColorStop(
        0,
        mt.warm
          ? `rgba(255, 244, 196, ${alpha.toFixed(3)})`
          : `rgba(198, 232, 255, ${alpha.toFixed(3)})`
      );
      mg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, mt.y, mt.size * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // 5b. Floating Sky Lanterns (孔明灯) inside skyBuffer so they reflect in water below
  if (sky.skyLanterns && sky.skyLanterns.length > 0) {
    ctx.save();
    for (let i = 0; i < sky.skyLanterns.length; i++) {
      const ln = sky.skyLanterns[i];
      const fadeIn = smoothstep(0, 0.85, ln.age);
      const fadeOutAge = 1 - smoothstep(ln.maxAge - 2.6, ln.maxAge, ln.age);
      const fadeTop = smoothstep(0.02, 0.16, ln.y / (horizonY || 1));
      const alpha = clamp(fadeIn * fadeOutAge * fadeTop, 0, 1);
      if (alpha <= 0.01) continue;

      const sc = ln.scale;
      const flicker = 0.88 + 0.12 * Math.sin(time * 3.1 + ln.glowPhase);
      const lx = ln.x;
      const ly = ln.y;

      // Soft outer warm-amber halo
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(lx, ly - 3 * sc, 0, lx, ly - 3 * sc, 16 * sc);
      hg.addColorStop(0, `rgba(255, 224, 148, ${(0.42 * alpha * flicker).toFixed(3)})`);
      hg.addColorStop(0.5, `rgba(255, 160, 72, ${(0.18 * alpha * flicker).toFixed(3)})`);
      hg.addColorStop(1, 'rgba(255, 130, 50, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(lx, ly - 3 * sc, 16 * sc, 0, Math.PI * 2);
      ctx.fill();

      // Sculpted miniature tapered paper lantern body
      ctx.globalCompositeOperation = 'source-over';
      const wTop = 4.6 * sc;
      const wBot = 2.8 * sc;
      const hBody = 9.2 * sc;
      const bodyGrad = ctx.createLinearGradient(lx, ly - hBody, lx, ly);
      bodyGrad.addColorStop(0, `rgba(255, 226, 156, ${(0.90 * alpha * flicker).toFixed(3)})`);
      bodyGrad.addColorStop(0.55, `rgba(255, 188, 102, ${(0.94 * alpha * flicker).toFixed(3)})`);
      bodyGrad.addColorStop(1, `rgba(255, 152, 68, ${(0.96 * alpha).toFixed(3)})`);
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(lx - wTop, ly - hBody + 1.4 * sc);
      ctx.quadraticCurveTo(lx, ly - hBody - 1.2 * sc, lx + wTop, ly - hBody + 1.4 * sc);
      ctx.lineTo(lx + wBot, ly);
      ctx.lineTo(lx - wBot, ly);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 244, 206, ${(0.38 * alpha).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.55, 0.7 * sc);
      ctx.stroke();

      // Tiny luminous flame core dot at base
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 250, 228, ${(0.95 * alpha * flicker).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly - 1.0 * sc, 1.25 * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 6. Shooting Stars & Meteor Shower
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < sky.meteors.length; i++) {
    const m = sky.meteors[i];
    const p = m.life / m.maxLife;
    const alpha = Math.sin(p * Math.PI) * 0.95;
    const norm = Math.hypot(m.vx, m.vy) || 1;
    const tx = m.x - (m.vx / norm) * m.len;
    const ty = m.y - (m.vy / norm) * m.len;
    const mg = ctx.createLinearGradient(m.x, m.y, tx, ty);
    mg.addColorStop(0, `rgba(255, 252, 240, ${alpha.toFixed(3)})`);
    mg.addColorStop(
      0.38,
      m.warm
        ? `rgba(253, 224, 138, ${(alpha * 0.55).toFixed(3)})`
        : `rgba(186, 230, 253, ${(alpha * 0.50).toFixed(3)})`
    );
    mg.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.strokeStyle = mg;
    ctx.lineWidth = m.warm ? 2.1 : 1.85;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 254, 245, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.isWishing ? 2.6 : 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (m.isWishing) {
      const wg = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 12);
      wg.addColorStop(0, `rgba(255, 244, 198, ${(alpha * 0.85).toFixed(3)})`);
      wg.addColorStop(0.5, `rgba(255, 210, 122, ${(alpha * 0.35).toFixed(3)})`);
      wg.addColorStop(1, 'rgba(255, 190, 96, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 7a. Scene 7 Second-1 breathing golden touch-hold target halo above bridge crown
  if (Math.abs(7 - scrollPos) < 0.75 && !finaleUnlocked && sky.fireworks.length === 0) {
    const tx = layout.centerX;
    const ty = horizonY * 0.34;
    const breath = 0.55 + 0.45 * Math.sin(time * 2.2);
    const vis = clamp(1 - Math.abs(7 - scrollPos) / 0.75, 0, 1);
    const tg = ctx.createRadialGradient(tx, ty, 2, tx, ty, 36);
    tg.addColorStop(0, `rgba(255, 238, 178, ${(0.34 * breath * vis).toFixed(3)})`);
    tg.addColorStop(0.55, `rgba(255, 186, 102, ${(0.14 * breath * vis).toFixed(3)})`);
    tg.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(tx, ty, 36, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 232, 168, ${(0.38 * breath * vis).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(tx, ty, 18 + Math.sin(time * 2.2) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 7. Ascending Shells & Slow-Motion Grand Kamuro Willow / Peony Blooms
  for (let i = 0; i < sky.fireworks.length; i++) {
    const fw = sky.fireworks[i];
    if (fw.trail.length > 1) {
      ctx.strokeStyle = fw.isGrand ? 'rgba(255, 222, 142, 0.85)' : 'rgba(255, 214, 140, 0.62)';
      ctx.lineWidth = fw.isGrand ? 2.3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(fw.trail[0].x, fw.trail[0].y);
      for (let k = 1; k < fw.trail.length; k++) {
        ctx.lineTo(fw.trail[k].x, fw.trail[k].y);
      }
      ctx.stroke();
    }
    if (fw.curX !== undefined) {
      if (fw.isGrand) {
        const hg = ctx.createRadialGradient(fw.curX, fw.curY, 0, fw.curX, fw.curY, 14);
        hg.addColorStop(0, 'rgba(255, 252, 232, 0.95)');
        hg.addColorStop(0.45, 'rgba(255, 198, 102, 0.52)');
        hg.addColorStop(1, 'rgba(255, 160, 60, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(fw.curX, fw.curY, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 246, 214, 0.96)';
      ctx.beginPath();
      ctx.arc(fw.curX, fw.curY, fw.isGrand ? 2.9 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let i = 0; i < sky.activeBlooms.length; i++) {
    const ab = sky.activeBlooms[i];
    const coreA = 0.40 * Math.exp(-ab.age / 0.22);
    if (coreA <= 0.01) continue;
    const coreR = ab.isGrand ? 72 : 46;
    const bh = ctx.createRadialGradient(ab.x, ab.y, 0, ab.x, ab.y, coreR);
    bh.addColorStop(0, `rgba(255, 248, 224, ${coreA.toFixed(3)})`);
    bh.addColorStop(0.45, `rgba(${ab.r},${ab.g},${ab.b},${(coreA * 0.45).toFixed(3)})`);
    bh.addColorStop(1, `rgba(${ab.r},${ab.g},${ab.b},0)`);
    ctx.fillStyle = bh;
    ctx.beginPath();
    ctx.arc(ab.x, ab.y, coreR, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < sky.fireworkParticles.length; i++) {
    const p = sky.fireworkParticles[i];
    const prog = p.life / p.maxLife;
    const fade = Math.pow(1 - prog, p.isGrand ? 1.25 : 1.45);
    const inGlitterTail = p.isGrand && prog > 0.70;
    const twinkle = inGlitterTail
      ? (Math.sin(time * 34 + p.glitterSeed) > 0.15 ? 1.0 : 0.12)
      : 0.74 + 0.26 * Math.sin(time * 14 + p.shimmer);
    const rawAlpha = clamp(fade * twinkle, 0, 1);
    if (rawAlpha <= 0.01) continue;

    const r = (p.color >> 16) & 255;
    const g = (p.color >> 8) & 255;
    const b = p.color & 255;

    const trailAlpha = Math.min(0.42, rawAlpha * 0.44);
    const dotAlpha = Math.min(0.58, rawAlpha * 0.62);

    if (p.history.length > 1) {
      if (p.isGrand) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${(trailAlpha * 0.28).toFixed(3)})`;
        ctx.lineWidth = p.size * 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.history[0].x, p.history[0].y);
        for (let k = 1; k < p.history.length; k++) {
          ctx.lineTo(p.history[k].x, p.history[k].y);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = `rgba(${r},${g},${b},${trailAlpha.toFixed(3)})`;
      ctx.lineWidth = p.size * 0.82;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.history[0].x, p.history[0].y);
      for (let k = 1; k < p.history.length; k++) {
        ctx.lineTo(p.history[k].x, p.history[k].y);
      }
      ctx.stroke();
    }

    ctx.fillStyle = inGlitterTail
      ? `rgba(255, 250, 230, ${dotAlpha.toFixed(3)})`
      : `rgba(${r},${g},${b},${dotAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.58 + fade * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  skyRenderFinaleCredit(ctx, state);
  ctx.restore();
}

function skyRenderFinaleCredit(ctx, state) {
  const seq = state.finaleSeq;
  if (!seq || !seq.active || seq.elapsed < 12.6 || seq.elapsed > 16.25) return;

  const { layout } = state;
  const text = 'Taro Deluxe';
  const fontSize = clamp(layout.focalW * 0.068, 24, 38);
  const gap = fontSize * 0.12;
  const baseY = clamp(layout.horizonY * 0.46, 150, layout.horizonY - 64);

  ctx.save();
  ctx.font = `italic 400 ${fontSize}px "Georgia", "Palatino Linotype", "Songti SC", "Kaiti SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const widths = [];
  let totalW = 0;
  for (let i = 0; i < text.length; i++) {
    const cw = ctx.measureText(text[i]).width;
    widths.push(cw);
    totalW += cw + (i < text.length - 1 ? gap : 0);
  }

  const startX = layout.centerX - totalW * 0.5;
  const endX = layout.centerX + totalW * 0.5;
  const charX = [];
  let cur = startX;
  for (let i = 0; i < text.length; i++) {
    charX.push(cur + widths[i] * 0.5);
    cur += widths[i] + gap;
  }

  const t = seq.elapsed - 12.6;
  const writeProg = clamp(t / 1.6, 0, 1);
  const writeEase = smoothstep(0, 1, writeProg);
  const cursorX = lerp(startX - 22, endX + 22, writeEase);

  const fadeProg = clamp((t - 2.2) / 1.4, 0, 1);
  const eraseX = lerp(startX - 26, endX + 38, fadeProg);

  ctx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < text.length; i++) {
    const cx = charX[i];
    const inAlpha = smoothstep(cx - 26, cx + 16, cursorX);
    const outAlpha = t <= 2.2 ? 1 : 1 - smoothstep(cx - 20, cx + 28, eraseX);
    const alpha = clamp(inAlpha * outAlpha, 0, 1);
    if (alpha <= 0.01) continue;

    const driftY = (1 - outAlpha) * -9;
    ctx.save();
    ctx.shadowColor = `rgba(255, 224, 152, ${(0.52 * alpha).toFixed(3)})`;
    ctx.shadowBlur = 12;
    ctx.fillStyle = `rgba(255, 241, 204, ${(0.94 * alpha).toFixed(3)})`;
    ctx.fillText(text[i], cx, baseY + driftY);
    ctx.restore();
  }

  // Fine golden underline swept left-to-right then erased left-to-right
  const lineStart = Math.max(startX, t <= 2.2 ? startX : clamp(eraseX, startX, endX));
  const lineEnd = Math.min(endX, cursorX);
  if (lineEnd > lineStart + 2) {
    const lineAlpha = (t > 2.2 ? 1 - fadeProg * 0.7 : writeEase) * 0.38;
    if (lineAlpha > 0.02) {
      const lg = ctx.createLinearGradient(lineStart, baseY, lineEnd, baseY);
      lg.addColorStop(0, 'rgba(255, 224, 158, 0)');
      lg.addColorStop(0.2, `rgba(255, 224, 158, ${lineAlpha.toFixed(3)})`);
      lg.addColorStop(0.85, `rgba(255, 224, 158, ${lineAlpha.toFixed(3)})`);
      lg.addColorStop(1, 'rgba(255, 224, 158, 0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(lineStart, baseY + fontSize * 0.54);
      ctx.lineTo(lineEnd, baseY + fontSize * 0.54);
      ctx.stroke();
    }
  }

  // Luminous star-brush tip & stardust trail while writing left-to-right
  if (writeProg > 0.01 && writeProg < 1.0) {
    const tipFade = Math.sin(writeProg * Math.PI);
    const tipY = baseY + Math.sin(t * 5.2) * 3.5;
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createRadialGradient(cursorX, tipY, 0, cursorX, tipY, 18);
    tg.addColorStop(0, `rgba(255, 250, 232, ${(0.85 * tipFade).toFixed(3)})`);
    tg.addColorStop(0.45, `rgba(255, 224, 156, ${(0.36 * tipFade).toFixed(3)})`);
    tg.addColorStop(1, 'rgba(186, 224, 255, 0)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.arc(cursorX, tipY, 18, 0, Math.PI * 2);
    ctx.fill();

    for (let m = 1; m <= 5; m++) {
      const mx = cursorX - m * 10;
      const my = tipY + Math.sin(t * 7.5 + m * 1.7) * 4.5;
      const ma = (1 - m / 6) * 0.65 * tipFade;
      ctx.fillStyle = `rgba(255, 240, 200, ${ma.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.5 - m * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Gentle dissolving stardust motes during left-to-right fade-out
  if (t > 2.2 && fadeProg < 1.0) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < text.length; i++) {
      const cx = charX[i];
      const outAlpha = 1 - smoothstep(cx - 20, cx + 28, eraseX);
      if (outAlpha > 0.08 && outAlpha < 0.88) {
        const dustFade = Math.sin(outAlpha * Math.PI);
        for (let k = 0; k < 2; k++) {
          const dx = cx + (k === 0 ? -5 : 6) + (1 - outAlpha) * 8;
          const dy = baseY - (1 - outAlpha) * (12 + k * 7) + Math.sin(i * 2.1 + k) * 3;
          ctx.fillStyle = `rgba(255, 236, 186, ${(0.62 * dustFade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(dx, dy, 1.35 * dustFade + 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

export function renderSparklersOverlay(ctx, sky, state) {
  const canCharge = Math.abs(7 - state.scrollPos) < 0.75 || Boolean(state.solvedMask[7]);
  const isCharging = canCharge && state.pointer.active && !state.pointer.isDragging && state.pointer.holdTime > 0.15;
  if (sky.sparklerSparks.length === 0 && !isCharging && sky.chargeFlash <= 0.01) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const px = state.pointer.x;
  const py = state.pointer.y;

  if (isCharging) {
    const charge = state.pointer.charge;
    const easeCharge = 1 - Math.pow(1 - charge, 1.65);
    const ringR = lerp(52, 16, easeCharge);
    const strokeW = lerp(1.0, 2.4, charge);
    const pulse = 1 + 0.16 * Math.sin(state.time * 24);

    const coreR = (20 + charge * 12) * pulse;
    const cg = ctx.createRadialGradient(px, py, 0, px, py, coreR);
    cg.addColorStop(0, 'rgba(255, 253, 238, 0.96)');
    cg.addColorStop(0.32, `rgba(255, 202, 112, ${(0.62 + charge * 0.28).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(255, 130, 50, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(px, py, coreR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 224, 152, ${(0.20 + charge * 0.24).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(px, py, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = charge >= 0.35
      ? `rgba(255, 238, 178, ${(0.65 + charge * 0.32).toFixed(3)})`
      : `rgba(255, 204, 122, ${(0.48 + charge * 0.35).toFixed(3)})`;
    ctx.lineWidth = strokeW;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(px, py, ringR, -Math.PI * 0.5, -Math.PI * 0.5 + charge * Math.PI * 2);
    ctx.stroke();

    const orbitSpeed = 3.2 + charge * 5.8;
    for (let k = 0; k < 3; k++) {
      const a = state.time * orbitSpeed + (k * Math.PI * 2) / 3;
      const ox = px + Math.cos(a) * ringR;
      const oy = py + Math.sin(a) * ringR;
      const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, 7.5);
      og.addColorStop(0, `rgba(255, 252, 232, ${(0.75 + charge * 0.25).toFixed(3)})`);
      og.addColorStop(0.45, `rgba(255, 196, 98, ${(0.45 + charge * 0.3).toFixed(3)})`);
      og.addColorStop(1, 'rgba(255, 150, 60, 0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 242, 0.96)';
      ctx.beginPath();
      ctx.arc(ox, oy, 1.5 + charge * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (sky.chargeFlash > 0.01) {
    const f = sky.chargeFlash;
    const flashR = 16 + (1 - f) * 46;
    ctx.strokeStyle = `rgba(255, 245, 200, ${(f * 0.88).toFixed(3)})`;
    ctx.lineWidth = 2.6 * f;
    ctx.beginPath();
    ctx.arc(px, py, flashR, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (let i = 0; i < sky.sparklerSparks.length; i++) {
    const sp = sky.sparklerSparks[i];
    const alpha = clamp(1 - sp.life / sp.maxLife, 0, 1);
    const r = (sp.color >> 16) & 255;
    const g = (sp.color >> 8) & 255;
    const b = sp.color & 255;
    ctx.strokeStyle = `rgba(${r},${g},${b},${(alpha * 0.92).toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x - sp.vx * 0.032, sp.y - sp.vy * 0.032);
    ctx.stroke();
  }
  ctx.restore();
}
