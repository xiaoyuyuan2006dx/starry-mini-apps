// Real-time river reflection, elliptical ripple arcs, 8-Scene Z-Depth water puzzles:
// Scene 1 Bamboo Stream Paper Boat + Mossy Stones + Bamboo Dewdrops,
// Scene 2 Nocturnal Fog + Clear Pockets + 7 Star-Fireflies,
// Scene 3 Chime Water-Reflection Echoes, Scene 4 Downstream Lanterns + Counter-Current Heart Lantern,
// Scene 5 Mirrored Constellation + Scooped Fallen Star, Scenes 6-7 Arch-Bound Lanterns + Lit Reeds.

import {
  clamp,
  lerp,
  smoothstep,
  stateParallaxOffset,
  stateGetSceneStageTransform,
  stateProjectStagePoint,
  kindleNextBridgeLanternPair,
  stateDiscoverEasterEgg,
} from './state.js';

export function createWaterAndEcologySystem() {
  const ripples = [];
  const riverLanterns = [];
  const fireflies = [];
  const reeds = [];
  const dewdrops = [];
  const fogClearPockets = [];
  const skippingStones = [];
  const skipSplashes = [];
  const ambientKoi = [
    { nx: 0.32, ny: 0.52, vx: 0.04, vy: 0.01, phase: 0.4, speed: 0.048, len: 18, splashCooldown: 0, isGold: false },
    { nx: 0.68, ny: 0.66, vx: -0.035, vy: -0.012, phase: 2.8, speed: 0.042, len: 15, splashCooldown: 0, isGold: true },
  ];

  for (let i = 0; i < 64; i++) {
    const isDormantSeed = i < 10;
    const onLeft = i % 2 === 0;
    const reedNx = onLeft ? 0.04 + Math.random() * 0.19 : 0.77 + Math.random() * 0.19;
    fireflies.push({
      nx: isDormantSeed ? reedNx : Math.random(),
      ny: isDormantSeed ? 0.80 + Math.random() * 0.13 : 0.34 + Math.random() * 0.54,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 8,
      phase: Math.random() * Math.PI * 2,
      pulseSpeed: 1.6 + Math.random() * 2.4,
      size: 1.25 + Math.random() * 1.55,
      warm: Math.random() > 0.3,
      riseDelay: 0,
      risingTimer: 0,
      glowBoost: 0,
    });
  }

  for (let i = 0; i < 52; i++) {
    const isLeft = i < 26;
    const localIdx = isLeft ? i / 25 : (i - 26) / 25;
    reeds.push({
      isLeft,
      edgeOffset: -0.035 + Math.pow(localIdx, 1.15) * 0.31,
      baseDepth: 0.84 + Math.random() * 0.18,
      height: 58 + Math.random() * 88,
      lean: (isLeft ? 1 : -1) * (8 + Math.random() * 18),
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 1.0 + Math.random() * 0.9,
      hasPlume: Math.random() < 0.48,
    });
  }

  return {
    ripples,
    riverLanterns,
    fireflies,
    reeds,
    dewdrops,
    fogClearPockets,
    skippingStones,
    skipSplashes,
    ambientKoi,
    orbitingFireflyCount: 0,
    orbitHoldTimer: 0,
    fireflyHaloFired: false,
    archGlowPulse: 0,
    lastArchNormX: 0.5,
    childEchoPhase: 0,
    childMemoryGlow: 0.55,
    affordanceClock: 3.0,
    dewdropCooldown: 0,
    pocketCooldown: 0,
    harpCooldown: 0,
  };
}

export function waterSpawnMoonlightKoi(state, x, y) {
  if (!state.eggs) return;
  if (!Array.isArray(state.eggs.s1Koi)) state.eggs.s1Koi = [];
  const { w, h, horizonY } = state.layout;
  const riverH = Math.max(1, h - horizonY);
  const cxNx = clamp(x / (w || 1), 0.14, 0.86);
  const cyRiverNy = clamp((y - horizonY) / riverH, 0.22, 0.82);

  for (let k = 0; k < 3; k++) {
    if (state.eggs.s1Koi.length >= 5) state.eggs.s1Koi.shift();
    state.eggs.s1Koi.push({
      cxNx,
      cyRiverNy,
      orbitR: 26 + k * 14,
      angle: (k / 3) * Math.PI * 2 + Math.random() * 0.4,
      speed: (k % 2 === 0 ? 1 : -1) * (1.15 + k * 0.22),
      len: 20 + k * 3,
      isGold: k !== 1,
      age: 0,
      maxAge: 8.2,
    });
  }
}

export function waterSpawnCraneBoat(state) {
  if (!state.eggs) return;
  if (!Array.isArray(state.eggs.s4CraneBoats)) state.eggs.s4CraneBoats = [];
  if (state.eggs.s4CraneBoats.length >= 3) state.eggs.s4CraneBoats.shift();
  state.eggs.s4CraneBoats.push({
    nx: -0.06,
    ny: 0.42 + (Math.random() - 0.5) * 0.16,
    speed: 0.085,
    bobPhase: Math.random() * Math.PI * 2,
    age: 0,
    maxAge: 14.0,
  });
}

export function waterGetScene1BoatPos(state) {
  const { layout, puzzles } = state;
  const riverH = Math.max(1, layout.h - layout.horizonY);
  const tr = stateGetSceneStageTransform(state, 1);
  const lx = layout.centerX + (puzzles.s1.boatNx - 0.5) * layout.focalW * 0.84;
  const ly = layout.horizonY + puzzles.s1.boatNy * riverH;
  const proj = stateProjectStagePoint(tr, lx, ly, layout.centerX, layout.horizonY, 0);
  return { x: proj.x, y: proj.y, scale: tr.scale, alpha: tr.alpha };
}

export function waterGetScene4HeartPos(state) {
  const { layout, puzzles, time } = state;
  const riverH = Math.max(1, layout.h - layout.horizonY);
  const s4 = puzzles.s4;
  const tr = stateGetSceneStageTransform(state, 4);
  const eddyX = Math.sin(time * 0.85 + s4.heartPhase) * 0.035;
  const eddyY = Math.cos(time * 1.15 + s4.heartPhase) * 0.03;
  const lx = layout.centerX + (s4.heartNx + eddyX - 0.5) * layout.focalW * 0.86;
  const ly = layout.horizonY + clamp(s4.heartNy + eddyY, 0.18, 0.78) * riverH;
  const proj = stateProjectStagePoint(tr, lx, ly, layout.centerX, layout.horizonY, 0);
  return { x: proj.x, y: proj.y, scale: tr.scale, alpha: tr.alpha };
}

export function waterGetScene5FallenStarPos(state) {
  const { layout, puzzles } = state;
  const riverH = Math.max(1, layout.h - layout.horizonY);
  const stC = puzzles.s5.archStars[2];
  const tr = stateGetSceneStageTransform(state, 5);
  const pOff = stateParallaxOffset(state, 0.2);
  const lx = layout.centerX + (stC.nx - 0.5) * layout.focalW * 0.92;
  const ly = layout.horizonY + (1 - stC.ny) * riverH * 0.82;
  const proj = stateProjectStagePoint(tr, lx, ly, layout.centerX, layout.horizonY, 0);
  return { x: proj.x + pOff.x, y: proj.y, scale: tr.scale, alpha: tr.alpha };
}

export function waterSpawnScene1Dewdrops(water, state, x, y) {
  if (water.dewdropCooldown > 0) return;
  water.dewdropCooldown = 0.22;
  const count = 2 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < count && water.dewdrops.length < 18; i++) {
    water.dewdrops.push({
      x: x + (Math.random() - 0.5) * 28,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.5) * 18,
      vy: 25 + Math.random() * 25,
      r: 2.0 + Math.random() * 1.1,
    });
  }
}

export function waterCarveScene2FogPocket(water, x, y) {
  if (water.pocketCooldown > 0) return;
  water.pocketCooldown = 0.08;
  if (water.fogClearPockets.length >= 16) water.fogClearPockets.shift();
  water.fogClearPockets.push({
    x,
    y,
    r: 56 + Math.random() * 24,
    age: 0,
    maxAge: 3.4,
  });
}

export function waterTryHitScene4Heart(state, px, py, audio) {
  if (Math.abs(4 - state.scrollPos) >= 0.75) return false;
  const pos = waterGetScene4HeartPos(state);
  if (Math.hypot(px - pos.x, py - pos.y) <= 74) {
    const s4 = state.puzzles.s4;
    if (!s4.heartAwake) {
      s4.heartAwake = true;
      if (audio && audio.playHeartLanternChime) {
        audio.playHeartLanternChime(clamp(pos.x / (state.layout.w || 1), 0, 1));
      }
      if (state._onSceneSolved) state._onSceneSolved(4);
    } else if (audio && audio.playHeartLanternChime) {
      audio.playHeartLanternChime(clamp(pos.x / (state.layout.w || 1), 0, 1));
    }
    return true;
  }
  return false;
}

export function waterTryGatherScene2Fireflies(water, state, px, py, audio) {
  if (Math.abs(2 - state.scrollPos) >= 0.75) return false;
  const { layout, puzzles } = state;
  const { w, h, horizonY, centerX, focalW } = layout;
  const s2 = puzzles.s2;
  const tr2 = stateGetSceneStageTransform(state, 2);
  let hitAny = false;
  for (let i = 0; i < s2.fireflies.length; i++) {
    const f = s2.fireflies[i];
    if (f.gathered) continue;
    const lx = centerX + (f.nx - 0.5) * focalW * 0.88;
    const ly = f.ny * h;
    const proj = stateProjectStagePoint(tr2, lx, ly, centerX, horizonY, 0);
    if (Math.hypot(px - proj.x, py - proj.y) <= 92) {
      f.gathered = true;
      hitAny = true;
      if (audio && audio.playStarHarp && water.harpCooldown <= 0) {
        water.harpCooldown = 0.22;
        audio.playStarHarp(clamp(1 - i * 0.11, 0.15, 0.85), clamp(proj.x / (w || 1), 0, 1));
      }
    }
  }
  return hitAny;
}

export function triggerReedFireflyBurst(water, state) {
  const burstCount = 20;
  for (let k = 0; k < burstCount && k + 10 < water.fireflies.length; k++) {
    const f = water.fireflies[k + 10];
    const onLeft = k % 2 === 0;
    f.nx = onLeft ? 0.03 + Math.random() * 0.22 : 0.75 + Math.random() * 0.22;
    f.ny = 0.87 + Math.random() * 0.09;
    f.vx = (onLeft ? 1 : -1) * (18 + Math.random() * 32);
    f.vy = -(48 + Math.random() * 44);
    f.riseDelay = (k / burstCount) * 1.1;
    f.risingTimer = 1.65;
  }
  water.childMemoryGlow = 1.0;
}

export function spawnRipple(water, x, y, strength = 1.0, state = null, isPlayer = false) {
  if (water.ripples.length > 26) water.ripples.shift();
  const clampedStr = clamp(strength, 0.35, 1.6);
  water.ripples.push({
    x,
    y,
    r: 3,
    maxR: 72 + clampedStr * 68,
    strength: clampedStr,
    age: 0,
    maxAge: 1.85 + clampedStr * 0.55,
  });

  if (isPlayer && state) {
    water.childMemoryGlow = clamp(water.childMemoryGlow + 0.22 * clampedStr, 0, 1.0);

    if (Math.abs(1 - state.scrollPos) < 0.75) {
      const boatPos = waterGetScene1BoatPos(state);
      const dx = boatPos.x - x;
      const dy = boatPos.y - y;
      const dist = Math.hypot(dx, dy);
      const isLeftUpstream = x <= boatPos.x + 28 && y >= state.layout.horizonY - 8;
      if (dist < 220 || isLeftUpstream) {
        const proximity = dist < 220 ? 1 - dist / 220 : 0.45;
        const force = Math.max(0.28, proximity) * (0.34 + clampedStr * 0.18);
        const nxDir = dist > 4 ? dx / dist : 1;
        const nyDir = dist > 4 ? dy / dist : 0;
        const forwardBoost = clampedStr >= 0.85 ? 0.34 : 0.26;
        state.puzzles.s1.boatVx += (nxDir * 0.88 + 0.28) * force + forwardBoost;
        state.puzzles.s1.boatVy += nyDir * force * 0.65;
      }
    }
  }
}

export function spawnRiverLantern(water, layout, x, y, customTravelSec = 0, motif = 'lotus', waitingBob = false, maxLive = 6) {
  let liveCount = 0;
  for (let i = 0; i < water.riverLanterns.length; i++) {
    if (!water.riverLanterns[i].inArch) liveCount++;
  }
  if (liveCount >= maxLive) return false;

  const riverH = Math.max(1, layout.h - layout.horizonY);
  const ly = clamp(
    y ?? (layout.horizonY + riverH * (0.38 + Math.random() * 0.34)),
    layout.horizonY + 12,
    layout.h - 20
  );
  const depth0 = clamp((ly - layout.horizonY) / riverH, 0.05, 1);
  const lx = clamp(
    x ?? (layout.centerX + (Math.random() - 0.5) * layout.focalW * (0.36 + depth0 * 0.45)),
    24,
    layout.w - 24
  );

  const archOffset = clamp(
    (lx - layout.centerX) * 0.22 + (Math.random() - 0.5) * layout.archRadiusX * 0.34,
    -layout.archRadiusX * 0.48,
    layout.archRadiusX * 0.48
  );
  const targetDuration = customTravelSec > 0 ? customTravelSec : lerp(1.55, 1.95, depth0);
  const vertDist = Math.max(18, ly - (layout.horizonY + 2.5));
  const climbRate = (vertDist / targetDuration) * 1.38;

  water.riverLanterns.push({
    x: lx,
    y: ly,
    archOffset,
    climbRate,
    bobPhase: Math.random() * Math.PI * 2,
    born: waitingBob ? 0.5 : 0,
    inArch: false,
    archFade: 0,
    motif,
    waitingBob: !!waitingBob,
  });
  return true;
}

export function spawnRiverLanternNearArch(water, layout) {
  const startX = layout.centerX + (Math.random() - 0.5) * 28;
  const startY = Math.min(layout.h - 24, layout.horizonY + 60);
  return spawnRiverLantern(water, layout, startX, startY, 1.55, 'lotus');
}

export function waterSpawnFinaleLanternWave(water, layout, count = 6) {
  const riverH = Math.max(1, layout.h - layout.horizonY);
  const leftX = layout.centerX - layout.focalW * 0.5;
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0.5 : i / (count - 1);
    const nx = lerp(0.14, 0.86, t) + (Math.random() - 0.5) * 0.05;
    const lx = leftX + clamp(nx, 0.10, 0.90) * layout.focalW;
    const ly = layout.horizonY + riverH * (0.28 + (i % 3) * 0.18 + Math.random() * 0.14);
    const travelSec = lerp(2.2, 3.6, (i % 3) / 2);
    const motif = i % 3 === 1 ? 'heart' : 'lotus';
    if (spawnRiverLantern(water, layout, lx, ly, travelSec, motif, false, 24)) {
      spawned++;
    }
  }
  return spawned;
}

export function waterBoostScene6Lanterns(water, state) {
  let boosted = false;
  for (let i = 0; i < water.riverLanterns.length; i++) {
    const ln = water.riverLanterns[i];
    if (ln.waitingBob && !ln.inArch) {
      ln.waitingBob = false;
      ln.born = Math.max(0.45, ln.born);
      ln.climbRate *= 1.15;
      boosted = true;
    }
  }
  return boosted;
}

export function waterLaunchSkippingStone(water, state, x, y, vx, vy, audio) {
  if (!water || !state) return false;
  const { w, h, horizonY } = state.layout;
  if (y < horizonY + 8) return false;
  const rawSpeed = Math.hypot(vx, vy);
  if (rawSpeed < 340) return false;
  if (water.skippingStones.length >= 4) water.skippingStones.shift();

  const speed = clamp(rawSpeed * 0.62, 260, 560);
  const dirX = vx / rawSpeed;
  const dirY = (vy / rawSpeed) * 0.42;
  const maxHops = rawSpeed >= 560 ? 5 : rawSpeed >= 430 ? 4 : 3;

  water.skippingStones.push({
    x: clamp(x, 12, (w || 390) - 12),
    y: clamp(y, horizonY + 12, (h || 844) - 14),
    vx: dirX * speed,
    vy: dirY * speed,
    z: 3,
    vz: 145 + clamp((rawSpeed - 340) * 0.14, 0, 75),
    hops: 0,
    maxHops,
    trail: [{ x, y, z: 3, age: 0 }],
    age: 0,
    alive: true,
  });

  if (audio && audio.playWaterRipple) {
    audio.playWaterRipple(clamp(x / (w || 1), 0.06, 0.94), 0.34);
  }
  return true;
}

export function waterReleaseFireflyHalo(water, state, x, y, audio) {
  if (!water || !state) return false;
  const { w, h } = state.layout;
  let burstCount = 0;
  for (let i = 0; i < water.fireflies.length; i++) {
    const f = water.fireflies[i];
    const fx = f.nx * w;
    const fy = f.ny * h;
    const dx = fx - x;
    const dy = fy - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 115) {
      const safeD = Math.max(8, dist);
      const outSpeed = lerp(95, 42, dist / 115);
      f.vx += (dx / safeD) * outSpeed;
      f.vy += (dy / safeD) * outSpeed - 24;
      f.glowBoost = Math.max(f.glowBoost || 0, 0.9);
      burstCount++;
    }
  }
  const hadHalo = water.orbitingFireflyCount >= 6 || burstCount >= 6;
  if (hadHalo && audio && audio.playWindChime) {
    audio.playWindChime(0.32, clamp(x / (w || 1), 0.08, 0.92));
  }
  water.orbitHoldTimer = 0;
  water.orbitingFireflyCount = 0;
  water.fireflyHaloFired = false;
  return hadHalo;
}

export function waterPokeLantern(water, state, x, y, audio) {
  if (!water || !state) return false;
  const { layout, puzzles, scrollPos } = state;
  const { w, h, horizonY, centerX } = layout;
  const riverH = Math.max(1, h - horizonY);

  if (Math.abs(4 - scrollPos) < 0.75) {
    const tr = stateGetSceneStageTransform(state, 4);
    const s4 = puzzles.s4;
    for (let i = 0; i < s4.normals.length; i++) {
      const n = s4.normals[i];
      const lx = centerX + (n.nx - 0.5) * w * 0.96 + (n.offsetX || 0);
      const ly = horizonY + n.ny * riverH + (n.offsetY || 0);
      const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
      if (Math.hypot(x - proj.x, y - proj.y) <= 32) {
        n.offsetY = (n.offsetY || 0) - 5;
        n.swayVel = (n.swayVel || 0) + (x < proj.x ? 26 : -26);
        n.glowPulse = 1.0;
        spawnRipple(water, proj.x, proj.y + 3, 0.58, state, true);
        audio?.playWaterRipple?.(clamp(proj.x / (w || 1), 0.08, 0.92), 0.44);
        return true;
      }
    }
  }

  if (scrollPos >= 5.3) {
    for (let i = 0; i < water.riverLanterns.length; i++) {
      const ln = water.riverLanterns[i];
      if (ln.inArch) continue;
      if (Math.hypot(x - ln.x, y - ln.y) <= 32) {
        ln.glowPulse = 1.0;
        if (ln.waitingBob) ln.waitingBob = false;
        ln.x += x < ln.x ? 6 : -6;
        spawnRipple(water, ln.x, ln.y + 2, 0.62, state, true);
        audio?.playWaterRipple?.(clamp(ln.x / (w || 1), 0.08, 0.92), 0.48);
        return true;
      }
    }
  }
  return false;
}

export function updateWaterAndEcology(water, state, dt, audio) {
  const { layout, pointer, quality, puzzles, time } = state;
  const { w, h, horizonY } = layout;
  const riverH = Math.max(1, h - horizonY);

  if (water.dewdropCooldown > 0) water.dewdropCooldown = Math.max(0, water.dewdropCooldown - dt);
  if (water.pocketCooldown > 0) water.pocketCooldown = Math.max(0, water.pocketCooldown - dt);
  if (water.harpCooldown > 0) water.harpCooldown = Math.max(0, water.harpCooldown - dt);
  if (water.archGlowPulse > 0) {
    water.archGlowPulse = Math.max(0, water.archGlowPulse - dt * 0.42);
  }

  water.childEchoPhase += dt * 0.48;
  water.childMemoryGlow = lerp(water.childMemoryGlow, 0.55, dt * 0.45);

  // Update Easter egg koi & crane boats
  if (state.eggs) {
    const koiList = state.eggs.s1Koi;
    if (Array.isArray(koiList)) {
      for (let i = koiList.length - 1; i >= 0; i--) {
        koiList[i].age += dt;
        koiList[i].angle += koiList[i].speed * dt;
        if (koiList[i].age >= koiList[i].maxAge) {
          koiList.splice(i, 1);
        }
      }
    }
    const craneList = state.eggs.s4CraneBoats;
    if (Array.isArray(craneList)) {
      for (let i = craneList.length - 1; i >= 0; i--) {
        craneList[i].age += dt;
        craneList[i].nx += craneList[i].speed * dt;
        if (craneList[i].age >= craneList[i].maxAge || craneList[i].nx > 1.12) {
          craneList.splice(i, 1);
        }
      }
    }
  }

  // Scene 1: Bamboo dewdrops falling into stream (visual ripples only, pure velvet soundscape)
  for (let i = water.dewdrops.length - 1; i >= 0; i--) {
    const dp = water.dewdrops[i];
    dp.vy += 260 * dt;
    dp.x += dp.vx * dt;
    dp.y += dp.vy * dt;
    if (dp.y >= horizonY + 14) {
      spawnRipple(water, dp.x, dp.y, 0.72, state, true);
      water.dewdrops.splice(i, 1);
    }
  }

  // Scene 1: Origami Paper Boat & Mossy Stones physics
  if (Math.abs(1 - state.scrollPos) < 1.25) {
    const s1 = puzzles.s1;
    s1.boatVx += 0.012 * dt;
    s1.boatVx *= Math.pow(0.955, dt * 60);
    s1.boatVy *= Math.pow(0.945, dt * 60);
    s1.boatNx = clamp(s1.boatNx + s1.boatVx * dt, 0.08, 0.92);
    s1.boatNy = clamp(s1.boatNy + s1.boatVy * dt, 0.16, 0.84);

    const stones = [
      { nx: 0.44, ny: 0.42, r: 0.095 },
      { nx: 0.64, ny: 0.64, r: 0.095 },
    ];
    for (let k = 0; k < stones.length; k++) {
      const st = stones[k];
      const dx = s1.boatNx - st.nx;
      const dy = (s1.boatNy - st.ny) * 0.85;
      const d = Math.hypot(dx, dy);
      if (d < st.r && d > 0.001) {
        const push = (st.r - d) * 1.4;
        s1.boatNx += (dx / d) * push;
        s1.boatNy += (dy / d) * push;
        s1.boatVx = (dx / d) * 0.14;
        s1.boatVy = (dy / d) * 0.14;
      }
    }

    const boatPos = waterGetScene1BoatPos(state);
    if (!state.solvedMask[1] && boatPos.x > layout.centerX + layout.focalW * 0.30) {
      if (state._onSceneSolved) state._onSceneSolved(1);
    }
  }

  // Scene 2: Fog clear pockets + 7 Star-Fireflies gathering
  for (let i = water.fogClearPockets.length - 1; i >= 0; i--) {
    water.fogClearPockets[i].age += dt;
    if (water.fogClearPockets[i].age >= water.fogClearPockets[i].maxAge) {
      water.fogClearPockets.splice(i, 1);
    }
  }

  if (Math.abs(2 - state.scrollPos) < 1.25) {
    const s2 = puzzles.s2;
    const tr2 = stateGetSceneStageTransform(state, 2);
    if (s2.burstTimer > 0) {
      s2.burstTimer = Math.max(0, s2.burstTimer - dt);
    }
    if (state.solvedMask[2]) {
      s2.fogAlpha = lerp(s2.fogAlpha, 0.05, clamp(dt * 1.6, 0, 1));
    }

    let gathered = 0;
    for (let i = 0; i < s2.fireflies.length; i++) {
      const f = s2.fireflies[i];
      const lx = layout.centerX + (f.nx - 0.5) * layout.focalW * 0.88;
      const ly = f.ny * h;
      const proj = stateProjectStagePoint(tr2, lx, ly, layout.centerX, horizonY, 0);
      let fx = proj.x;
      let fy = proj.y;

      if (!f.gathered && pointer.active && Math.abs(2 - state.scrollPos) < 0.65) {
        const d = Math.hypot(pointer.x - fx, pointer.y - fy);
        if (d < 92) {
          f.gathered = true;
          if (audio && audio.playStarHarp && water.harpCooldown <= 0) {
            water.harpCooldown = 0.22;
            audio.playStarHarp(clamp(1 - i * 0.11, 0.15, 0.85), clamp(fx / (w || 1), 0, 1));
          }
        }
      }

      if (f.gathered) {
        gathered++;
        if (!state.solvedMask[2] && pointer.active) {
          const orbitA = time * 2.4 + f.orbitAngle;
          const tx = pointer.x + Math.cos(orbitA) * 26;
          const ty = pointer.y + Math.sin(orbitA) * 22;
          fx = lerp(fx, tx, clamp(dt * 6.5, 0, 1));
          fy = lerp(fy, ty, clamp(dt * 6.5, 0, 1));
        } else {
          const ringA = time * 0.55 + f.orbitAngle;
          const tx = layout.centerX + Math.cos(ringA) * layout.focalW * 0.28;
          const ty = horizonY * 0.86 + Math.sin(ringA * 1.3) * 32;
          fx = lerp(fx, tx, clamp(dt * 1.6, 0, 1));
          fy = lerp(fy, ty, clamp(dt * 1.6, 0, 1));
        }
      } else {
        const homeLx = layout.centerX + (f.homeNx - 0.5) * layout.focalW * 0.88 + Math.sin(time * 1.4 + f.phase) * 9;
        const homeLy = f.homeNy * h + Math.cos(time * 1.8 + f.phase) * 7;
        const homeProj = stateProjectStagePoint(tr2, homeLx, homeLy, layout.centerX, horizonY, 0);
        fx = lerp(fx, homeProj.x, clamp(dt * 2.5, 0, 1));
        fy = lerp(fy, homeProj.y, clamp(dt * 2.5, 0, 1));
      }

      const invLx = layout.centerX + (fx - tr2.cx) / (tr2.scale || 1);
      const invLy = horizonY + (fy - horizonY - tr2.liftY) / (tr2.scale || 1);
      f.nx = 0.5 + (invLx - layout.centerX) / Math.max(1, layout.focalW * 0.88);
      f.ny = clamp(invLy / (h || 1), 0.25, 0.92);
    }

    s2.gatheredCount = gathered;
    if (gathered >= 7 && !state.solvedMask[2]) {
      s2.burstTimer = 1.6;
      s2.fogAlpha = 0.05;
      triggerReedFireflyBurst(water, state);
      if (state._onSceneSolved) state._onSceneSolved(2);
    }
  }

  // Scene 4: 11 downstream lanterns + rose-gold Heart Lantern (smooth figure-8 eddy loop)
  if (Math.abs(4 - state.scrollPos) < 1.25) {
    const s4 = puzzles.s4;
    s4.heartPhase += dt * 0.7;
    if (!s4.heartAwake) {
      s4.heartNx = 0.62 + Math.cos(time * 0.42) * 0.10;
      s4.heartNy = 0.46 + Math.sin(time * 0.84) * 0.06;
    } else {
      s4.boatGlide = lerp(s4.boatGlide, 1.0, clamp(dt * 2.2, 0, 1));
    }
    for (let i = 0; i < s4.normals.length; i++) {
      const n = s4.normals[i];
      n.nx += n.speed * dt;
      if (n.nx > 1.08) n.nx = -0.08;
      if (n.offsetX === undefined) {
        n.offsetX = 0;
        n.offsetY = 0;
        n.swayVel = 0;
        n.glowPulse = 0;
      }
      const lx = layout.centerX + (n.nx - 0.5) * w * 0.96 + n.offsetX;
      const ly = horizonY + n.ny * riverH + n.offsetY;
      for (let rIdx = 0; rIdx < water.ripples.length; rIdx++) {
        const rp = water.ripples[rIdx];
        if (!rp.isPlayer || rp.age > 0.85) continue;
        const dx = lx - rp.x;
        const dy = (ly - rp.y) / 0.44;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dist - rp.r) < 22 && dist > 1) {
          const push = (1 - rp.age / rp.maxAge) * 18 * dt;
          n.swayVel += (dx / dist) * push * 8;
          n.offsetY = clamp(n.offsetY + ((ly - rp.y) / dist) * push * 0.6, -10, 10);
          n.glowPulse = Math.max(n.glowPulse, 0.72);
        }
      }
      n.swayVel = (n.swayVel - n.offsetX * 5.2 * dt) * Math.pow(0.92, dt * 60);
      n.offsetX = clamp(n.offsetX + n.swayVel * dt, -26, 26);
      n.offsetY *= Math.pow(0.92, dt * 60);
      n.glowPulse = Math.max(0, n.glowPulse - dt * 1.15);
    }
  }

  // Scene 5: Smoothly return dropped water-star back to water mirror if released below threshold
  const s5 = puzzles.s5;
  if (s5.returningStar && !s5.starBorn) {
    const target = waterGetScene5FallenStarPos(state);
    s5.heldX = lerp(s5.heldX, target.x, clamp(dt * 6.5, 0, 1));
    s5.heldY = lerp(s5.heldY, target.y, clamp(dt * 6.5, 0, 1));
    if (Math.hypot(s5.heldX - target.x, s5.heldY - target.y) < 4) {
      s5.returningStar = false;
    }
  }

  for (let i = water.ripples.length - 1; i >= 0; i--) {
    const rp = water.ripples[i];
    rp.age += dt;
    if (rp.age >= rp.maxAge) {
      water.ripples.splice(i, 1);
      continue;
    }
    const p = rp.age / rp.maxAge;
    rp.r = lerp(4, rp.maxR, 1 - Math.pow(1 - p, 2.1));
  }

  // Skipping stones & splash droplets physics
  for (let i = water.skipSplashes.length - 1; i >= 0; i--) {
    const sp = water.skipSplashes[i];
    sp.age += dt;
    sp.vy += 380 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    if (sp.age >= sp.maxAge) water.skipSplashes.splice(i, 1);
  }

  for (let i = water.skippingStones.length - 1; i >= 0; i--) {
    const st = water.skippingStones[i];
    st.age += dt;
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    if (st.y < horizonY + 8) {
      st.y = horizonY + 8;
      st.vy = Math.abs(st.vy) * 0.55;
    } else if (st.y > h - 12) {
      st.y = h - 12;
      st.vy = -Math.abs(st.vy) * 0.55;
    }
    st.vz -= 980 * dt;
    st.z += st.vz * dt;
    st.trail.push({ x: st.x, y: st.y - Math.max(0, st.z), age: 0 });
    if (st.trail.length > 16) st.trail.shift();
    for (let t = 0; t < st.trail.length; t++) st.trail[t].age += dt;

    if (st.z <= 0) {
      st.z = 0;
      st.hops += 1;
      const strength = clamp(0.88 - (st.hops - 1) * 0.12, 0.36, 0.88);
      spawnRipple(water, st.x, st.y, strength, state, true);
      if (audio && audio.playWaterRipple) {
        audio.playWaterRipple(clamp(st.x / (w || 1), 0.05, 0.95), clamp(0.38 + st.hops * 0.13, 0.35, 0.94));
      }
      for (let d = 0; d < 6; d++) {
        if (water.skipSplashes.length >= 40) water.skipSplashes.shift();
        water.skipSplashes.push({
          x: st.x,
          y: st.y,
          vx: st.vx * 0.25 + (Math.random() - 0.5) * 95,
          vy: -65 - Math.random() * 85,
          age: 0,
          maxAge: 0.38 + Math.random() * 0.18,
          r: 1.2 + Math.random() * 1.2,
        });
      }
      if (st.hops === 3) {
        stateDiscoverEasterEgg(state, 8, clamp(st.x / (w || 1), 0.05, 0.95), clamp(st.y / (h || 1), 0.08, 0.92), audio);
      }
      if (st.hops >= st.maxHops || st.x < -20 || st.x > w + 20) {
        water.skippingStones.splice(i, 1);
        continue;
      }
      st.vx *= 0.82;
      st.vy *= 0.78;
      st.vz = Math.max(135, 195 - st.hops * 18);
    }
  }

  // Ambient playful moonlight koi (visible in Scenes 1, 4, 6; chases fresh ripples & pointer)
  const koiVis =
    Math.abs(1 - state.scrollPos) < 1.15 ||
    Math.abs(4 - state.scrollPos) < 1.15 ||
    Math.abs(6 - state.scrollPos) < 1.15;
  if (koiVis && water.ambientKoi) {
    let targetRipple = null;
    for (let rIdx = water.ripples.length - 1; rIdx >= 0; rIdx--) {
      const rp = water.ripples[rIdx];
      if (rp.isPlayer && rp.age < 1.35) {
        targetRipple = rp;
        break;
      }
    }
    for (let i = 0; i < water.ambientKoi.length; i++) {
      const k = water.ambientKoi[i];
      if (k.splashCooldown > 0) k.splashCooldown = Math.max(0, k.splashCooldown - dt);
      const kx = k.nx * w;
      const ky = horizonY + k.ny * riverH;
      let tx = (0.3 + 0.4 * ((i + 0.5) / 2) + Math.sin(time * 0.25 + i * 2.1) * 0.22) * w;
      let ty = horizonY + (0.38 + 0.26 * Math.cos(time * 0.32 + i * 1.7)) * riverH;
      let chasing = false;

      if (pointer.active && pointer.y >= horizonY + 8) {
        tx = pointer.x + (i === 0 ? -18 : 18);
        ty = pointer.y + (i === 0 ? -8 : 10);
        chasing = true;
      } else if (targetRipple) {
        tx = targetRipple.x;
        ty = targetRipple.y;
        chasing = true;
      }

      const dx = tx - kx;
      const dy = ty - ky;
      const dist = Math.hypot(dx, dy);
      if (chasing && dist < 24 && k.splashCooldown <= 0 && targetRipple) {
        k.splashCooldown = 1.6;
        spawnRipple(water, kx, ky, 0.42, null, false);
        k.vx = -(dx / Math.max(1, dist)) * 0.07;
        k.vy = -(dy / Math.max(1, dist)) * 0.06;
      } else if (dist > 4) {
        const accel = chasing ? 0.16 : 0.045;
        k.vx += (dx / dist) * accel * dt;
        k.vy += (dy / dist) * accel * dt;
      }
      const maxSpd = chasing ? 0.14 : 0.055;
      const spd = Math.hypot(k.vx, k.vy);
      if (spd > maxSpd) {
        k.vx = (k.vx / spd) * maxSpd;
        k.vy = (k.vy / spd) * maxSpd;
      }
      k.nx = clamp(k.nx + k.vx * dt, 0.08, 0.92);
      k.ny = clamp(k.ny + k.vy * dt, 0.18, 0.86);
      k.phase += dt * (4.5 + spd * 42);
    }
  }

  // Scene 6: Auto-place waiting foreground paper boat so Second-1 visual invites a gentle push/tap
  if (Math.abs(6 - state.scrollPos) < 0.45 && puzzles.s6.archPassages === 0 && water.riverLanterns.length === 0) {
    spawnRiverLantern(
      water,
      layout,
      layout.centerX,
      horizonY + riverH * 0.58,
      1.75,
      'boat',
      true
    );
  }

  // Update arch-bound river lanterns (Scenes 6 & 7)
  const tr6 = stateGetSceneStageTransform(state, 6);
  for (let i = water.riverLanterns.length - 1; i >= 0; i--) {
    const ln = water.riverLanterns[i];
    ln.born += dt;

    if (ln.glowPulse > 0) {
      ln.glowPulse = Math.max(0, ln.glowPulse - dt * 1.15);
    }
    if (ln.waitingBob && !ln.inArch) {
      ln.y = clamp(
        ln.y + Math.sin(time * 2.1 + ln.bobPhase) * 0.12 * dt * 60,
        horizonY + 18,
        h - 20
      );
      continue;
    }

    if (ln.inArch) {
      ln.archFade += dt / 1.2;
      ln.y = lerp(ln.y, horizonY + 1.2, clamp(dt * 2.2, 0, 1));
      ln.x = lerp(ln.x, layout.centerX + ln.archOffset * 0.5 * tr6.scale, clamp(dt * 1.8, 0, 1));
      water.archGlowPulse = Math.max(water.archGlowPulse, (1 - ln.archFade) * 0.92);
      if (ln.archFade >= 1) {
        water.riverLanterns.splice(i, 1);
      }
      continue;
    }

    const depth = clamp((ln.y - horizonY) / riverH, 0.02, 1);
    let pushX = 0;
    let pushY = 0;
    for (let k = 0; k < water.ripples.length; k++) {
      const rp = water.ripples[k];
      const dx = ln.x - rp.x;
      const dy = (ln.y - rp.y) / 0.42;
      const dist = Math.hypot(dx, dy);
      if (Math.abs(dist - rp.r) < 26 && dist > 1) {
        const force = (1 - rp.age / rp.maxAge) * 20;
        pushX += (dx / dist) * force;
        pushY += ((ln.y - rp.y) / dist) * force * 0.32;
      }
    }

    const targetX = layout.centerX + ln.archOffset * tr6.scale;
    const perspSpeed = 0.36 + 0.78 * Math.pow(depth, 0.55);
    const vy = -ln.climbRate * perspSpeed;
    const sway = Math.sin(time * 1.55 + ln.bobPhase) * (3.5 + depth * 15);
    const steerK = 0.75 + (1 - depth) * 1.85;
    const vx = (targetX - ln.x) * steerK + sway;

    ln.x += (vx + pushX) * dt;
    ln.y = Math.max(horizonY + 1.8, ln.y + (vy + pushY) * dt);

    const dxArch = ln.x - layout.centerX;
    if (Math.abs(dxArch) < layout.archRadiusX * 0.85 * tr6.scale && ln.y - horizonY < 8.0) {
      ln.inArch = true;
      ln.archFade = 0;
      const normX = clamp(ln.x / (w || 1), 0, 1);
      water.archGlowPulse = Math.min(1.3, water.archGlowPulse + 1.0);
      water.lastArchNormX = normX;
      if (audio && audio.playLanternUnderArch) {
        audio.playLanternUnderArch(normX);
      }
      kindleNextBridgeLanternPair(state);
      if (!state.solvedMask[6] && state.puzzles.s6.archPassages >= 3 && state._onSceneSolved) {
        state._onSceneSolved(6);
      }
    }
  }

  // Update ambient valley fireflies (graceful sparse orbit of at most 10 nearest fireflies)
  const awakeRatio = clamp(state.scrollPos >= 2 ? 1.0 : 0.48 + state.scrollPos * 0.26, 0.48, 1.0);
  const maxFlies = Math.floor(water.fireflies.length * (quality < 0.55 ? 0.68 : 1) * awakeRatio);
  const pullRadius = Math.max(280, Math.min(w, h) * 0.44);
  const orbitSlotByIdx = new Int8Array(maxFlies);
  orbitSlotByIdx.fill(-1);
  if (pointer.active) {
    const candidates = [];
    for (let i = 0; i < maxFlies; i++) {
      const f = water.fireflies[i];
      if (f.riseDelay > 0) continue;
      const dist = Math.hypot(pointer.x - f.nx * w, pointer.y - f.ny * h);
      if (dist < pullRadius && dist > 1) {
        candidates.push({ idx: i, dist });
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    const limit = Math.min(10, candidates.length);
    for (let k = 0; k < limit; k++) {
      orbitSlotByIdx[candidates[k].idx] = k;
    }
  }

  let orbitCount = 0;
  for (let i = 0; i < maxFlies; i++) {
    const f = water.fireflies[i];
    if (f.riseDelay > 0) {
      f.riseDelay = Math.max(0, f.riseDelay - dt);
      continue;
    }
    let fx = f.nx * w;
    let fy = f.ny * h;
    if (f.risingTimer > 0) {
      f.risingTimer = Math.max(0, f.risingTimer - dt);
      f.vy -= 26 * dt;
    } else {
      const wanderA = time * 0.65 + f.phase * 2.3;
      f.vx += Math.cos(wanderA) * 18 * dt;
      f.vy += Math.sin(wanderA * 1.3) * 14 * dt;
    }
    let orbitingThis = false;
    const slot = orbitSlotByIdx[i];
    if (pointer.active && slot >= 0) {
      const dx = pointer.x - fx;
      const dy = pointer.y - fy;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        const nxDir = dx / dist;
        const nyDir = dy / dist;
        const targetOrbitR = 38 + (slot % 5) * 9.5;
        const radialErr = dist - targetOrbitR;
        const pull = radialErr > 0
          ? clamp(radialErr * 4.0, 75, 290)
          : clamp(radialErr * 3.0, -110, 0);
        const swirlDir = slot % 2 === 0 ? 1 : -1;
        const swirl = dist < 150 ? (1 - dist / 150) * 115 * swirlDir : 0;
        f.vx += (nxDir * pull - nyDir * swirl) * dt;
        f.vy += (nyDir * pull + nxDir * swirl) * dt;
        if (dist < 130) {
          orbitingThis = true;
          orbitCount++;
        }
      }
    }
    f.glowBoost = lerp(f.glowBoost || 0, orbitingThis ? 1.0 : 0, clamp(dt * 4.5, 0, 1));
    if (f.ny < 0.26) f.vy += 26 * dt;
    if (f.ny > 0.89) f.vy -= 28 * dt;
    f.vx *= Math.pow(0.955, dt * 60);
    f.vy *= Math.pow(0.955, dt * 60);
    fx += f.vx * dt;
    fy += f.vy * dt;
    if (fx < -16) fx = w + 16;
    if (fx > w + 16) fx = -16;
    f.nx = fx / (w || 1);
    f.ny = clamp(fy / (h || 1), 0.15, 0.96);
  }
  if (pointer.active && Math.abs(2 - state.scrollPos) < 1.25 && puzzles.s2?.fireflies) {
    for (let i = 0; i < puzzles.s2.fireflies.length; i++) {
      if (puzzles.s2.fireflies[i].gathered) orbitCount++;
    }
  }
  water.orbitingFireflyCount = orbitCount;
  if (pointer.active && orbitCount >= 6) {
    water.orbitHoldTimer += dt;
    if (!water.fireflyHaloFired && water.orbitHoldTimer >= 0.45) {
      water.fireflyHaloFired = true;
      stateDiscoverEasterEgg(
        state,
        9,
        clamp(pointer.x / (w || 1), 0.05, 0.95),
        clamp(pointer.y / (h || 1), 0.08, 0.92),
        audio
      );
    }
  } else {
    water.orbitHoldTimer = Math.max(0, water.orbitHoldTimer - dt * 2.0);
  }
}

export function renderRiverReflectionAndSurface(ctx, skyCanvas, water, state) {
  const { layout, harmony, time, quality, lighting, scrollPos } = state;
  const { w, h, horizonY, dpr } = layout;
  const riverH = Math.max(1, h - horizonY);
  const skyLight = lighting.sky;
  const sparkLight = lighting.spark;

  const riverGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  riverGrad.addColorStop(0.0, '#181c3e');
  riverGrad.addColorStop(0.38, '#0c132d');
  riverGrad.addColorStop(1.0, '#050816');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(0, horizonY, w, riverH);

  const stripH = quality < 0.6 ? 4 : quality < 0.85 ? 3 : 2;
  const srcW = skyCanvas.width;
  const srcHorizonPx = clamp(horizonY * dpr, 2, skyCanvas.height - 2);
  const stripSrcH = Math.max(1, stripH * dpr);

  ctx.save();
  for (let dy = 0; dy < riverH; dy += stripH) {
    const y = horizonY + dy;
    const depth = dy / riverH;
    const mirrorRatio = clamp(1 - Math.pow(depth, 0.90) * 0.96, 0.02, 0.995);
    let srcY = mirrorRatio * srcHorizonPx;

    const waveFreq = 0.095 / (0.16 + depth);
    let dx =
      Math.sin(y * waveFreq - time * 1.85) * (1.2 + depth * 8.5) +
      Math.cos(y * waveFreq * 0.55 + time * 1.15) * (0.7 + depth * 4.0) +
      Math.sin(y * waveFreq * 0.28 - time * 0.65) * (0.9 + depth * 3.6);
    let dyNorm = 0;

    for (let rIdx = 0; rIdx < water.ripples.length; rIdx++) {
      const rp = water.ripples[rIdx];
      const ryDiff = (y - rp.y) / 0.40;
      if (Math.abs(ryDiff) > rp.r + 22) continue;
      const bandDist = Math.abs(Math.abs(ryDiff) - rp.r * 0.65);
      if (bandDist < 28) {
        const lifeFade = 1 - rp.age / rp.maxAge;
        const wave = Math.sin((ryDiff - rp.r) * 0.28) * (1 - bandDist / 28) * lifeFade * rp.strength;
        dx += wave * 13;
        dyNorm += wave * 8 * dpr;
      }
    }

    srcY = clamp(srcY + dyNorm, 0.5, Math.max(1.0, skyCanvas.height - stripSrcH - 0.5));
    ctx.globalAlpha = clamp(0.78 - depth * 0.40, 0.20, 0.80);
    ctx.drawImage(
      skyCanvas,
      0,
      srcY,
      srcW,
      stripSrcH,
      dx - 26,
      y,
      w + 52,
      stripH + 0.65
    );
  }
  ctx.restore();

  if (Math.abs(1 - scrollPos) < 1.2 || scrollPos > 5.2) {
    waterRenderChildhoodEchoes(ctx, water, state);
  }

  const tintGrad = ctx.createLinearGradient(0, horizonY - 2, 0, h);
  tintGrad.addColorStop(0.0, 'rgba(30, 34, 72, 0.30)');
  tintGrad.addColorStop(0.18, 'rgba(14, 24, 56, 0.20)');
  tintGrad.addColorStop(0.72, 'rgba(7, 13, 34, 0.44)');
  tintGrad.addColorStop(1.0, 'rgba(4, 7, 20, 0.72)');
  ctx.fillStyle = tintGrad;
  ctx.fillRect(0, horizonY - 2, w, riverH + 4);

  const mistGrad = ctx.createLinearGradient(0, horizonY - 1.5, 0, horizonY + 2.0);
  mistGrad.addColorStop(0.0, 'rgba(30, 36, 77, 0.34)');
  mistGrad.addColorStop(1.0, 'rgba(30, 36, 77, 0)');
  ctx.fillStyle = mistGrad;
  ctx.fillRect(0, horizonY - 1.5, w, 3.5);

  ctx.fillStyle = 'rgba(196, 224, 255, 0.14)';
  ctx.fillRect(0, horizonY - 0.4, w, 0.8);

  if (skyLight.i > 0.015 || sparkLight.i > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (skyLight.i > 0.015) {
      const colX = skyLight.nx * w;
      const colW = Math.max(115, layout.focalW * 0.40) * (0.85 + skyLight.i * 0.4);
      const rad = Math.max(colW, riverH * 0.78) + 8;
      const colA = clamp(skyLight.i * 0.25, 0, 0.36);
      const rr = Math.round(skyLight.r);
      const rg = Math.round(skyLight.g);
      const rb = Math.round(skyLight.b);
      const cy = horizonY + riverH * 0.44;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, w, riverH);
      ctx.clip();

      const cg = ctx.createRadialGradient(colX, cy, 8, colX, cy, rad);
      cg.addColorStop(0, `rgba(${rr},${rg},${rb},${colA.toFixed(3)})`);
      cg.addColorStop(0.45, `rgba(${rr},${rg},${rb},${(colA * 0.40).toFixed(3)})`);
      cg.addColorStop(1, `rgba(${rr},${rg},${rb},0)`);

      ctx.translate(colX, cy);
      ctx.scale(colW / rad, 1);
      ctx.translate(-colX, -cy);
      ctx.fillStyle = cg;
      ctx.fillRect(colX - rad - 32, horizonY, (rad + 32) * 2, riverH + 8);
      ctx.restore();
    }

    if (sparkLight.i > 0.02) {
      const sx = sparkLight.nx * w;
      const sy = Math.max(horizonY + 12, sparkLight.ny * h);
      const distAbove = Math.max(0, horizonY - sparkLight.ny * h);
      const reach = clamp(1 - distAbove / 130, 0, 1);
      if (reach > 0.02) {
        const spA = clamp(sparkLight.i * reach * 0.34, 0, 0.42);
        const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 120);
        sg.addColorStop(0, `rgba(255, 226, 152, ${spA.toFixed(3)})`);
        sg.addColorStop(0.5, `rgba(255, 168, 86, ${(spA * 0.42).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255, 130, 50, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 120, 56, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Scene-Specific Water Puzzles & Landmarks (3D Z-Depth aligned)
  if (Math.abs(1 - scrollPos) < 1.25) {
    waterRenderScene1StreamAndBoat(ctx, water, state);
    waterRenderMoonlightKoi(ctx, state);
  }
  if (Math.abs(3 - scrollPos) < 1.25) {
    waterRenderScene3ChimeEchoes(ctx, state);
  }
  if (Math.abs(4 - scrollPos) < 1.25) {
    waterRenderScene4FestivalLanterns(ctx, state);
    waterRenderCraneBoats(ctx, state);
  }
  if (Math.abs(5 - scrollPos) < 1.25) {
    waterRenderScene5MirrorConstellation(ctx, state);
    waterRenderScene5MirrorGrid(ctx, state);
  }
  waterRenderAmbientKoi(ctx, water, state);

  const glintOff = stateParallaxOffset(state, 1.0);
  const beatBreath = 0.86 + 0.14 * Math.cos((state.pulse?.beatPhase ?? 0) * Math.PI * 2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Beat-breathing moonlit shimmer streaks in the upper river band
  const upperBandCount = quality < 0.6 ? 6 : 10;
  for (let i = 0; i < upperBandCount; i++) {
    const t = (i + 0.5) / upperBandCount;
    const uy = horizonY + 3 + Math.pow(t, 1.35) * riverH * 0.24;
    const ux = layout.centerX + Math.sin(i * 2.3 + time * 0.24) * layout.focalW * 0.34 + glintOff.x * 0.55;
    const uw = (18 + t * 28) * (0.75 + 0.25 * Math.sin(time * 1.35 + i * 1.7));
    const ua = clamp((0.06 + 0.07 * Math.sin(time * 1.6 + i * 2.1)) * beatBreath * (1 - t * 0.45), 0, 0.16);
    if (ua <= 0.01) continue;
    ctx.strokeStyle = `rgba(206, 232, 255, ${ua.toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(ux - uw * 0.5, uy);
    ctx.lineTo(ux + uw * 0.5, uy);
    ctx.stroke();
  }

  const glintCount = quality < 0.6 ? 20 : 34;
  const starShimmer = (0.24 + 0.52 * smoothstep(0.12, 0.85, harmony) + skyLight.i * 0.32) * beatBreath;
  for (let i = 0; i < glintCount; i++) {
    const seed = i * 137.5;
    const depth = (i + 0.5) / glintCount;
    const gy = horizonY + Math.pow(depth, 1.25) * riverH * 0.92;
    const spread = layout.focalW * (0.42 + depth * 0.78);
    const gx = layout.centerX + Math.sin(seed + time * 0.18) * spread * 0.5 + glintOff.x * (0.65 + depth * 0.5);
    const pulse = Math.sin(time * (1.8 + (i % 5) * 0.4) + seed);
    if (pulse < 0.1) continue;
    const gw = (8 + depth * 26) * pulse;
    const ga = clamp((pulse - 0.1) * 0.24 * starShimmer * (1 - depth * 0.45), 0, 0.65);
    const isWarm = (i % 3 === 0 && scrollPos >= 3.5) || skyLight.i > 0.25;
    ctx.strokeStyle = isWarm
      ? `rgba(${Math.round(lerp(255, skyLight.r, 0.45))}, ${Math.round(lerp(198, skyLight.g, 0.45))}, ${Math.round(lerp(120, skyLight.b, 0.45))}, ${ga.toFixed(3)})`
      : `rgba(186, 230, 253, ${ga.toFixed(3)})`;
    ctx.lineWidth = 1.1 + depth * 0.9;
    ctx.beginPath();
    ctx.moveTo(gx - gw * 0.5, gy);
    ctx.lineTo(gx + gw * 0.5, gy);
    ctx.stroke();
  }

  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < water.ripples.length; i++) {
    const rp = water.ripples[i];
    if (rp.y < horizonY - 6) continue;
    const p = rp.age / rp.maxAge;
    const fade = smoothstep(0, 0.08, p) * Math.pow(1 - p, 1.85);
    const outerA = clamp(fade * 0.30 * Math.min(1.2, rp.strength), 0, 0.30);
    if (outerA <= 0.006) continue;

    ctx.strokeStyle = `rgba(202, 234, 255, ${outerA.toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, Math.PI * 0.12, Math.PI * 0.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.38, 0, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    if (rp.r > 12) {
      const innerA = clamp(fade * 0.20 * Math.min(1.2, rp.strength), 0, 0.20);
      ctx.strokeStyle = `rgba(255, 224, 166, ${innerA.toFixed(3)})`;
      ctx.lineWidth = 0.78;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r * 0.64, rp.r * 0.64 * 0.38, 0, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r * 0.64, rp.r * 0.64 * 0.38, 0, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }

    if (rp.r > 24) {
      const echoA = clamp(fade * 0.11 * Math.min(1.2, rp.strength), 0, 0.12);
      ctx.strokeStyle = `rgba(186, 224, 255, ${echoA.toFixed(3)})`;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r * 0.38, rp.r * 0.38 * 0.38, 0, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();

  if (scrollPos > 4.65) {
    waterRenderRiverLanterns(ctx, water, state);
  }
  waterRenderSkippingStones(ctx, water, state);
}

function waterRenderAmbientKoi(ctx, water, state) {
  if (!water.ambientKoi || water.ambientKoi.length === 0) return;
  const sp = state.scrollPos;
  const vis = Math.max(
    1 - clamp(Math.abs(1 - sp) / 1.05, 0, 1),
    1 - clamp(Math.abs(4 - sp) / 1.05, 0, 1),
    1 - clamp(Math.abs(6 - sp) / 1.05, 0, 1)
  );
  if (vis <= 0.02) return;

  const { w, h, horizonY } = state.layout;
  const riverH = Math.max(1, h - horizonY);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < water.ambientKoi.length; i++) {
    const k = water.ambientKoi[i];
    const hx = k.nx * w;
    const hy = horizonY + k.ny * riverH;
    const ang = Math.atan2(k.vy || 0.001, k.vx || 0.02);
    const fade = vis * 0.44;

    const segs = 5;
    for (let s = 0; s < segs; s++) {
      const distBack = s * (k.len * 0.24);
      const wiggle = Math.sin(k.phase - s * 0.95) * (1.1 + s * 0.55);
      const sx = hx - Math.cos(ang) * distBack - Math.sin(ang) * wiggle;
      const sy = hy - Math.sin(ang) * distBack + Math.cos(ang) * wiggle * 0.55;
      const rad = lerp(3.4, 1.1, s / (segs - 1));
      const a = fade * lerp(0.75, 0.22, s / (segs - 1));
      ctx.fillStyle = k.isGold
        ? `rgba(255, 224, 162, ${a.toFixed(3)})`
        : `rgba(186, 230, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function waterRenderSkippingStones(ctx, water, state) {
  if (water.skippingStones.length === 0 && water.skipSplashes.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < water.skippingStones.length; i++) {
    const st = water.skippingStones[i];
    if (st.trail.length >= 2) {
      for (let t = 1; t < st.trail.length; t++) {
        const a = st.trail[t - 1];
        const b = st.trail[t];
        const life = clamp(1 - b.age / 0.32, 0, 1);
        if (life <= 0.02) continue;
        ctx.strokeStyle = `rgba(218, 240, 255, ${(0.45 * life).toFixed(3)})`;
        ctx.lineWidth = 0.8 + life * 1.4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    const stoneY = st.y - Math.max(0, st.z);
    const sg = ctx.createRadialGradient(st.x, stoneY, 0, st.x, stoneY, 11);
    sg.addColorStop(0, 'rgba(255, 248, 224, 0.92)');
    sg.addColorStop(0.5, 'rgba(202, 234, 255, 0.42)');
    sg.addColorStop(1, 'rgba(186, 224, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(st.x, stoneY, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 252, 240, 0.96)';
    ctx.beginPath();
    ctx.ellipse(st.x, stoneY, 3.2, 2.0, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < water.skipSplashes.length; i++) {
    const sp = water.skipSplashes[i];
    const fade = clamp(1 - sp.age / sp.maxAge, 0, 1);
    ctx.fillStyle = `rgba(232, 246, 255, ${(0.78 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r * (0.5 + 0.5 * fade), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function waterDrawPaperBoat(ctx, x, y, scale, alpha, time, hintGlow = 0) {
  const bob = Math.sin(time * 2.5) * 1.6 * scale;
  const by = y + bob;
  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.globalCompositeOperation = 'lighter';
  const bg = ctx.createRadialGradient(x, by + 2 * scale, 1, x, by + 2 * scale, (26 + hintGlow * 12) * scale);
  bg.addColorStop(0, `rgba(240, 248, 255, ${(0.52 + hintGlow * 0.35).toFixed(3)})`);
  bg.addColorStop(0.55, `rgba(186, 224, 255, ${(0.22 + hintGlow * 0.2).toFixed(3)})`);
  bg.addColorStop(1, 'rgba(160, 210, 255, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(x, by + 3 * scale, (26 + hintGlow * 12) * scale, 11 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';
  const wHalf = 13 * scale;
  const hHull = 5.5 * scale;
  ctx.fillStyle = 'rgba(242, 247, 255, 0.94)';
  ctx.beginPath();
  ctx.moveTo(x - wHalf, by - 1.5 * scale);
  ctx.lineTo(x + wHalf, by - 1.5 * scale);
  ctx.lineTo(x + wHalf * 0.68, by + hHull);
  ctx.lineTo(x - wHalf * 0.68, by + hHull);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 252, 240, 0.98)';
  ctx.beginPath();
  ctx.moveTo(x - 6.5 * scale, by - 1.5 * scale);
  ctx.lineTo(x, by - 11.5 * scale);
  ctx.lineTo(x + 6.5 * scale, by - 1.5 * scale);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(186, 210, 242, 0.72)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(x, by - 11.5 * scale);
  ctx.lineTo(x, by + hHull);
  ctx.stroke();

  ctx.restore();
}

function waterRenderScene1StreamAndBoat(ctx, water, state) {
  const { layout, time, puzzles } = state;
  const { horizonY, centerX, focalW, h } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 1);
  if (tr.alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = tr.alpha;

  const stones = [
    { nx: 0.44, ny: 0.42, rx: 22, ry: 11 },
    { nx: 0.64, ny: 0.64, rx: 26, ry: 13 },
  ];
  for (let i = 0; i < stones.length; i++) {
    const st = stones[i];
    const lx = centerX + (st.nx - 0.5) * focalW * 0.84;
    const ly = horizonY + st.ny * riverH;
    const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
    const rx = st.rx * tr.scale;
    const ry = st.ry * tr.scale;

    ctx.strokeStyle = 'rgba(186, 224, 248, 0.24)';
    ctx.lineWidth = 1.0;
    const eddyR = 1 + 0.14 * Math.sin(time * 2.2 + i);
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y + 2, rx * 1.28 * eddyR, ry * 1.15 * eddyR, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0c162b';
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.quadraticCurveTo(proj.x, proj.y + ry * 0.45, proj.x - rx, proj.y);
    ctx.closePath();
    ctx.fill();
  }

  const boatPos = waterGetScene1BoatPos(state);
  const depth = clamp(puzzles.s1.boatNy, 0.1, 1);
  const boatScale = lerp(0.76, 1.18, depth) * tr.scale;
  const stayHint = state.sceneIndex === 1 && !state.solvedMask[1] && state.sceneStayTime > 12
    ? smoothstep(12, 14, state.sceneStayTime) * (0.5 + 0.5 * Math.sin(time * 2.5))
    : 0;

  // Second-1 diegetic guide: dotted stream path around stones + pulsing ripple cue behind paper boat
  if (!state.solvedMask[1]) {
    const pStart = stateProjectStagePoint(tr, centerX + (0.20 - 0.5) * focalW * 0.84, horizonY + 0.48 * riverH, centerX, horizonY, 0);
    const pMid1 = stateProjectStagePoint(tr, centerX + (0.44 - 0.5) * focalW * 0.84, horizonY + 0.24 * riverH, centerX, horizonY, 0);
    const pMid2 = stateProjectStagePoint(tr, centerX + (0.64 - 0.5) * focalW * 0.84, horizonY + 0.44 * riverH, centerX, horizonY, 0);
    const pOut = stateProjectStagePoint(tr, centerX + (0.86 - 0.5) * focalW * 0.84, horizonY + 0.50 * riverH, centerX, horizonY, 0);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.setLineDash([4, 7]);
    ctx.lineDashOffset = -time * 22;
    ctx.strokeStyle = `rgba(186, 234, 255, ${(0.28 * tr.alpha).toFixed(3)})`;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.bezierCurveTo(pMid1.x, pMid1.y, pMid2.x, pMid2.y, pOut.x, pOut.y);
    ctx.stroke();
    ctx.setLineDash([]);

    const cuePhase = (time * 0.72) % 1;
    const cueX = boatPos.x - 28 * boatScale;
    const cueY = boatPos.y + 4 * boatScale;
    const cueR = lerp(8, 28, cuePhase) * tr.scale;
    const cueA = (1 - cuePhase) * 0.42 * tr.alpha;
    ctx.strokeStyle = `rgba(255, 228, 168, ${cueA.toFixed(3)})`;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.ellipse(cueX, cueY, cueR, cueR * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  waterDrawPaperBoat(ctx, boatPos.x, boatPos.y, boatScale, tr.alpha, time, stayHint);

  // Falling moonlit bamboo dewdrops
  if (water.dewdrops.length > 0) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < water.dewdrops.length; i++) {
      const dp = water.dewdrops[i];
      ctx.fillStyle = 'rgba(214, 244, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, dp.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function waterRenderMoonlightKoi(ctx, state) {
  const koiList = state.eggs?.s1Koi;
  if (!koiList || koiList.length === 0) return;
  const { layout, time } = state;
  const { w, h, horizonY } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 1);
  if (tr.alpha <= 0.01) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < koiList.length; i++) {
    const k = koiList[i];
    const p = clamp(k.age / k.maxAge, 0, 1);
    const fade = smoothstep(0, 0.14, p) * (1 - smoothstep(0.75, 1.0, p)) * tr.alpha;
    if (fade <= 0.01) continue;

    const cx = k.cxNx * w;
    const cy = horizonY + k.cyRiverNy * riverH;
    const rx = k.orbitR * tr.scale;
    const ry = rx * 0.44;
    const headX = cx + Math.cos(k.angle) * rx;
    const headY = cy + Math.sin(k.angle) * ry;
    const dirSign = k.speed >= 0 ? 1 : -1;

    // Glowing wake trail behind koi
    ctx.strokeStyle = k.isGold
      ? `rgba(255, 224, 152, ${(0.28 * fade).toFixed(3)})`
      : `rgba(176, 228, 255, ${(0.28 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      rx,
      ry,
      0,
      k.angle - dirSign * 0.65,
      k.angle,
      dirSign < 0
    );
    ctx.stroke();

    // Sinuous 6-segment translucent body
    const segs = 6;
    for (let s = 0; s < segs; s++) {
      const backA = k.angle - dirSign * (s * 0.12);
      const wiggle = Math.sin(time * 7.5 - s * 0.9 + i) * (1.2 + s * 0.4);
      const sx = cx + Math.cos(backA) * (rx + wiggle);
      const sy = cy + Math.sin(backA) * (ry + wiggle * 0.4);
      const rad = lerp(4.2, 1.4, s / (segs - 1)) * tr.scale;
      const segA = fade * lerp(0.75, 0.25, s / (segs - 1));
      ctx.fillStyle = k.isGold
        ? `rgba(255, 232, 172, ${segA.toFixed(3)})`
        : `rgba(184, 234, 255, ${segA.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const kg = ctx.createRadialGradient(headX, headY, 0, headX, headY, 16 * tr.scale);
    kg.addColorStop(0, k.isGold ? `rgba(255, 240, 196, ${(0.45 * fade).toFixed(3)})` : `rgba(202, 240, 255, ${(0.45 * fade).toFixed(3)})`);
    kg.addColorStop(1, 'rgba(180, 220, 255, 0)');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.arc(headX, headY, 16 * tr.scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function waterRenderCraneBoats(ctx, state) {
  const boats = state.eggs?.s4CraneBoats;
  if (!boats || boats.length === 0) return;
  const { layout, time } = state;
  const { w, h, horizonY } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 4);
  if (tr.alpha <= 0.01) return;

  ctx.save();
  for (let i = 0; i < boats.length; i++) {
    const b = boats[i];
    const p = clamp(b.age / b.maxAge, 0, 1);
    const fade = smoothstep(0, 0.08, p) * (1 - smoothstep(0.85, 1.0, p)) * tr.alpha;
    if (fade <= 0.01) continue;

    const lx = b.nx * w;
    const ly = horizonY + b.ny * riverH;
    const proj = stateProjectStagePoint(tr, lx, ly, layout.centerX, horizonY, 0);
    const sc = lerp(0.65, 1.15, b.ny) * tr.scale;
    const bob = Math.sin(time * 2.3 + b.bobPhase) * 1.8 * sc;
    const bx = proj.x;
    const by = proj.y + bob;

    // Warm golden-rose water reflection aura
    ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createRadialGradient(bx, by + 2 * sc, 1, bx, by + 2 * sc, 28 * sc);
    cg.addColorStop(0, `rgba(255, 232, 182, ${(0.62 * fade).toFixed(3)})`);
    cg.addColorStop(0.5, `rgba(255, 178, 138, ${(0.28 * fade).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(255, 140, 100, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.ellipse(bx, by + 3 * sc, 28 * sc, 11 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Origami crane silhouette + swept wings
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = `rgba(255, 246, 224, ${(0.95 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(bx - 13 * sc, by);
    ctx.lineTo(bx - 5 * sc, by - 5 * sc);
    ctx.lineTo(bx + 7 * sc, by - 4 * sc);
    ctx.lineTo(bx + 15 * sc, by - 13 * sc);
    ctx.lineTo(bx + 18 * sc, by - 11 * sc);
    ctx.lineTo(bx + 11 * sc, by + 1 * sc);
    ctx.lineTo(bx + 7 * sc, by + 4 * sc);
    ctx.lineTo(bx - 8 * sc, by + 4 * sc);
    ctx.closePath();
    ctx.fill();

    // Swept origami wing
    ctx.fillStyle = `rgba(255, 222, 172, ${(0.88 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(bx - 3 * sc, by - 2 * sc);
    ctx.lineTo(bx - 9 * sc, by - 14 * sc);
    ctx.lineTo(bx + 4 * sc, by - 3 * sc);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function waterRenderScene5MirrorGrid(ctx, state) {
  const gVal = state.eggs?.s5MirrorGrid || 0;
  if (gVal <= 0.01) return;
  const { layout, time } = state;
  const { horizonY, centerX, h } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 5);
  if (tr.alpha <= 0.01) return;

  const fade = smoothstep(0, 0.18, gVal) * gVal * tr.alpha;
  const cx = centerX;
  const cy = horizonY + riverH * 0.50;
  const baseR = Math.min(layout.focalW * 0.34, riverH * 0.72) * tr.scale;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Concentric geometric star-chart mandala ellipses
  const rings = [0.42, 0.72, 1.0];
  for (let r = 0; r < rings.length; r++) {
    const rad = baseR * rings[r];
    ctx.strokeStyle = r === 1
      ? `rgba(255, 228, 168, ${(0.34 * fade).toFixed(3)})`
      : `rgba(186, 226, 255, ${(0.28 * fade).toFixed(3)})`;
    ctx.lineWidth = r === 2 ? 1.05 : 0.85;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rad, rad * 0.44, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8 radial celestial compass rays rotating gently
  const rot = time * 0.18;
  ctx.strokeStyle = `rgba(210, 236, 255, ${(0.24 * fade).toFixed(3)})`;
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 8; i++) {
    const a = rot + (i / 8) * Math.PI * 2;
    const x0 = cx + Math.cos(a) * baseR * 0.20;
    const y0 = cy + Math.sin(a) * baseR * 0.20 * 0.44;
    const x1 = cx + Math.cos(a) * baseR;
    const y1 = cy + Math.sin(a) * baseR * 0.44;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  ctx.restore();
}

function waterRenderScene3ChimeEchoes(ctx, state) {
  const { layout, puzzles, time } = state;
  const { horizonY, centerX, h } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 3);
  if (tr.alpha <= 0.01) return;

  const spacing = clamp(layout.focalW * 0.145, 42, 74);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < 5; i++) {
    const c = puzzles.s3.chimes[i];
    const lx = centerX + (i - 2) * spacing;
    const ly = horizonY + riverH * 0.24 + (c.cordLen - 12) * 1.6;
    const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
    const cx = proj.x;
    const ry = proj.y;
    const pulse = Math.max(c.echoGlow, c.glow * 0.45);

    const baseA = (0.10 + pulse * 0.62) * tr.alpha;
    const rad = (18 + pulse * 18) * tr.scale;
    const rg = ctx.createRadialGradient(cx, ry, 1, cx, ry, rad);
    rg.addColorStop(0, `rgba(198, 240, 255, ${baseA.toFixed(3)})`);
    rg.addColorStop(0.5, `rgba(255, 224, 152, ${(baseA * 0.45).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(148, 210, 255, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(cx, ry, rad, rad * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.echoGlow > 0.04) {
      const ringR = ((1 - c.echoGlow) * 36 + 8) * tr.scale;
      ctx.strokeStyle = `rgba(255, 238, 178, ${(c.echoGlow * 0.72 * tr.alpha).toFixed(3)})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(cx, ry, ringR, ringR * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();

      const innerRingR = ringR * 0.62;
      ctx.strokeStyle = `rgba(196, 236, 255, ${(c.echoGlow * 0.46 * tr.alpha).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.ellipse(cx, ry, innerRingR, innerRingR * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const sway = Math.sin(time * 2.2 + i) * 2;
    ctx.strokeStyle = `rgba(210, 236, 255, ${(0.14 + pulse * 0.42).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, ry - 6);
    ctx.lineTo(cx - sway, ry + 12);
    ctx.stroke();

    if (pulse > 0.12) {
      ctx.strokeStyle = `rgba(255, 224, 158, ${(pulse * 0.32 * tr.alpha).toFixed(3)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - 8 - sway * 0.5, ry + 3);
      ctx.lineTo(cx + 8 + sway * 0.5, ry + 3);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function waterRenderScene4FestivalLanterns(ctx, state) {
  const { layout, puzzles, time } = state;
  const { horizonY, centerX, focalW, h } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 4);
  if (tr.alpha <= 0.01) return;

  const s4 = puzzles.s4;
  ctx.save();
  ctx.globalAlpha = tr.alpha;

  for (let i = 0; i < s4.normals.length; i++) {
    const n = s4.normals[i];
    const lx = centerX + (n.nx - 0.5) * layout.w * 0.96 + (n.offsetX || 0);
    const ly = horizonY + n.ny * riverH + (n.offsetY || 0);
    const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
    const scale = lerp(0.45, 1.15, n.ny) * tr.scale;
    const bob = Math.sin(time * 2.2 + n.bobPhase) * 1.4 * scale;
    const pulseBoost = 1 + (n.glowPulse || 0) * 0.65;

    ctx.globalCompositeOperation = 'lighter';
    const wg = ctx.createRadialGradient(proj.x, proj.y + bob, 1, proj.x, proj.y + bob, 20 * scale * pulseBoost);
    wg.addColorStop(0, `rgba(255, 224, 156, ${clamp(0.56 * pulseBoost, 0, 0.92).toFixed(3)})`);
    wg.addColorStop(0.5, `rgba(255, 146, 68, ${clamp(0.22 * pulseBoost, 0, 0.55).toFixed(3)})`);
    wg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(proj.x, proj.y + bob + 2 * scale, 20 * scale, 9 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(255, 214, 142, 0.88)';
    ctx.beginPath();
    ctx.moveTo(proj.x - 5.5 * scale, proj.y + bob);
    ctx.lineTo(proj.x, proj.y + bob - 7.5 * scale);
    ctx.lineTo(proj.x + 5.5 * scale, proj.y + bob);
    ctx.closePath();
    ctx.fill();
  }

  const hPos = waterGetScene4HeartPos(state);
  const hScale = 1.22 * tr.scale;
  const stayHint = state.sceneIndex === 4 && !state.solvedMask[4] && state.sceneStayTime > 12
    ? smoothstep(12, 14, state.sceneStayTime) * (0.5 + 0.5 * Math.sin(time * 2.6))
    : 0;
  const rosePulse = 0.85 + 0.15 * Math.sin(time * 3.1) + stayHint * 0.4;

  ctx.globalCompositeOperation = 'lighter';
  const hg = ctx.createRadialGradient(hPos.x, hPos.y, 1, hPos.x, hPos.y, (38 + stayHint * 18) * hScale);
  hg.addColorStop(0, `rgba(255, 224, 232, ${(0.88 * rosePulse).toFixed(3)})`);
  hg.addColorStop(0.42, `rgba(255, 142, 178, ${(0.52 * rosePulse).toFixed(3)})`);
  hg.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(hPos.x, hPos.y + 3, (38 + stayHint * 18) * hScale, 18 * hScale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (!state.solvedMask[4]) {
    const auraPhase = (time * 0.85) % 1;
    for (let ring = 0; ring < 2; ring++) {
      const rp = (auraPhase + ring * 0.5) % 1;
      const rX = lerp(16, 46, rp) * tr.scale;
      const rY = rX * 0.46;
      const rA = (1 - rp) * (0.48 + stayHint * 0.25) * tr.alpha;
      ctx.strokeStyle = `rgba(255, 198, 214, ${rA.toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(hPos.x, hPos.y + 2, rX, rY, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let m = 0; m < 4; m++) {
      const ma = time * 1.4 + m * (Math.PI * 0.5);
      const mx = hPos.x + Math.cos(ma) * 26 * tr.scale;
      const my = hPos.y - 2 + Math.sin(ma * 1.2) * 11 * tr.scale;
      ctx.fillStyle = `rgba(255, 224, 232, ${(0.72 * tr.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8 * tr.scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255, 198, 214, 0.96)';
  ctx.beginPath();
  ctx.moveTo(hPos.x - 9 * tr.scale, hPos.y + 1);
  ctx.lineTo(hPos.x - 6 * tr.scale, hPos.y - 8 * tr.scale);
  ctx.lineTo(hPos.x, hPos.y - 11 * tr.scale);
  ctx.lineTo(hPos.x + 6 * tr.scale, hPos.y - 8 * tr.scale);
  ctx.lineTo(hPos.x + 9 * tr.scale, hPos.y + 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 248, 236, 0.98)';
  ctx.beginPath();
  ctx.arc(hPos.x, hPos.y - 3.5 * tr.scale, 2.6 * tr.scale, 0, Math.PI * 2);
  ctx.fill();

  const boatStartProj = stateProjectStagePoint(
    tr,
    centerX - focalW * 0.30,
    horizonY + riverH * 0.56,
    centerX,
    horizonY,
    -1
  );
  const bx = lerp(boatStartProj.x, hPos.x - 28 * tr.scale, s4.boatGlide);
  const by = lerp(boatStartProj.y, hPos.y + 4, s4.boatGlide);
  waterDrawPaperBoat(ctx, bx, by, 0.95 * tr.scale, tr.alpha, time, s4.heartAwake ? 0.65 : 0.15);

  ctx.restore();
}

function waterDrawGlowingStarOrb(ctx, x, y, r, pulse, alpha, showHintRing = false) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rg = ctx.createRadialGradient(x, y, 0, x, y, r * 1.35);
  rg.addColorStop(0, `rgba(255, 252, 224, ${(0.95 * pulse * alpha).toFixed(3)})`);
  rg.addColorStop(0.45, `rgba(255, 212, 118, ${(0.55 * pulse * alpha).toFixed(3)})`);
  rg.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2);
  ctx.fill();

  const arm = 10 * pulse;
  ctx.strokeStyle = `rgba(255, 248, 220, ${(0.82 * alpha).toFixed(3)})`;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(x - arm, y);
  ctx.lineTo(x + arm, y);
  ctx.moveTo(x, y - arm);
  ctx.lineTo(x, y + arm);
  ctx.stroke();

  ctx.fillStyle = `rgba(255, 254, 240, ${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, 3.2, 0, Math.PI * 2);
  ctx.fill();

  if (showHintRing) {
    ctx.strokeStyle = `rgba(255, 226, 152, ${(0.65 * pulse * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 16 + Math.sin(pulse * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function waterRenderScene5MirrorConstellation(ctx, state) {
  const { layout, puzzles, time } = state;
  const { horizonY, centerX, focalW, h } = layout;
  const riverH = Math.max(1, h - horizonY);
  const tr = stateGetSceneStageTransform(state, 5);
  if (tr.alpha <= 0.01) return;

  const s5 = puzzles.s5;
  const pOff = stateParallaxOffset(state, 0.2);

  const pts = [];
  for (let k = 0; k < 4; k++) {
    const st = s5.archStars[k];
    const lx = centerX + (st.nx - 0.5) * focalW * 0.92;
    const ly = horizonY + (1 - st.ny) * riverH * 0.82 + Math.sin(time * 2.2 + k) * 1.4;
    const proj = stateProjectStagePoint(tr, lx, ly, centerX, horizonY, 0);
    pts.push({ x: proj.x + pOff.x, y: proj.y });
  }

  ctx.save();
  ctx.globalCompositeOperation = 'screen';

  ctx.strokeStyle = `rgba(186, 230, 253, ${(0.34 * tr.alpha).toFixed(3)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let k = 1; k < 4; k++) {
    ctx.lineTo(pts[k].x, pts[k].y);
  }
  ctx.stroke();

  const stayHint = state.sceneIndex === 5 && !state.solvedMask[5] && state.sceneStayTime > 12;

  for (let k = 0; k < 4; k++) {
    const pt = pts[k];
    const isMissingC = k === 2 && !s5.starBorn;
    if (isMissingC && (s5.holdingStar || s5.returningStar)) continue;

    const pulse = 0.72 + 0.28 * Math.sin(time * 2.8 + k * 1.2);
    if (isMissingC) {
      const haloBreath = 0.85 + 0.15 * Math.sin(time * 2.4);
      const wg = ctx.createRadialGradient(pt.x, pt.y + 3, 2, pt.x, pt.y + 3, 34 * tr.scale);
      wg.addColorStop(0, `rgba(255, 236, 176, ${(0.36 * haloBreath * tr.alpha).toFixed(3)})`);
      wg.addColorStop(0.5, `rgba(186, 226, 255, ${(0.18 * haloBreath * tr.alpha).toFixed(3)})`);
      wg.addColorStop(1, 'rgba(148, 206, 255, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y + 3, 34 * tr.scale, 14 * tr.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(255, 234, 182, ${(0.28 * haloBreath * tr.alpha).toFixed(3)})`;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(pt.x - 18 * tr.scale, pt.y + 3);
      ctx.lineTo(pt.x + 18 * tr.scale, pt.y + 3);
      ctx.stroke();

      waterDrawGlowingStarOrb(ctx, pt.x, pt.y, 18 * tr.scale, pulse, tr.alpha, stayHint);
    } else {
      const r = 11 * tr.scale;
      const rg = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, r);
      rg.addColorStop(0, `rgba(198, 234, 255, ${(0.56 * pulse * tr.alpha).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, r, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(226, 242, 255, ${(0.75 * tr.alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function waterRenderChildhoodEchoes(ctx, water, state) {
  const { layout, time } = state;
  const { horizonY, centerX, focalW, h } = layout;
  const riverH = Math.max(1, h - horizonY);

  const alpha = clamp(water.childMemoryGlow * 0.65, 0, 0.62);
  if (alpha <= 0.02) return;

  const pOff = stateParallaxOffset(state, 1.0);
  const drift = Math.sin(water.childEchoPhase) * focalW * 0.14;
  const baseX = centerX - focalW * 0.05 + drift + pOff.x;
  const baseY = horizonY + riverH * 0.14 + Math.sin(time * 1.9) * 2.0;
  const scale = clamp(focalW / 390, 0.82, 1.18);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.lineCap = 'round';

  const pool = ctx.createRadialGradient(baseX + 10 * scale, baseY + 10 * scale, 1, baseX + 10 * scale, baseY + 10 * scale, 62 * scale);
  pool.addColorStop(0, `rgba(255, 202, 126, ${(alpha * 0.22).toFixed(3)})`);
  pool.addColorStop(0.55, `rgba(255, 158, 92, ${(alpha * 0.08).toFixed(3)})`);
  pool.addColorStop(1, 'rgba(255, 140, 80, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(baseX - 60 * scale, baseY - 24 * scale, 145 * scale, 75 * scale);

  const figs = [
    { dx: 0, h: 21 * scale, w: 9.5 * scale, phase: 0 },
    { dx: 20 * scale, h: 17.5 * scale, w: 8.2 * scale, phase: 1.1 },
  ];
  const sliceCount = 8;
  for (let i = 0; i < figs.length; i++) {
    const fg = figs[i];
    const figX = baseX + fg.dx;
    for (let row = 0; row < sliceCount; row++) {
      const t = (row + 0.5) / sliceCount;
      const profile = t < 0.7 ? Math.sin((t / 0.7) * Math.PI * 0.72 + 0.35) : (1 - t) * 2.2;
      const halfW = Math.max(1.8, fg.w * profile);
      const waveShift = Math.sin(time * 2.6 + row * 1.1 + fg.phase) * (2.4 + t * 2.2);
      const sy = baseY + t * fg.h;
      const sx = figX + waveShift;
      const rowAlpha = alpha * (0.28 + 0.24 * Math.sin(t * Math.PI));

      const sg = ctx.createLinearGradient(sx - halfW, sy, sx + halfW, sy);
      sg.addColorStop(0, 'rgba(255, 194, 118, 0)');
      sg.addColorStop(0.5, `rgba(255, 232, 178, ${rowAlpha.toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 194, 118, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 1.45 * scale;
      ctx.beginPath();
      ctx.moveTo(sx - halfW, sy);
      ctx.lineTo(sx + halfW, sy);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function waterRenderRiverLanterns(ctx, water, state) {
  if (water.riverLanterns.length === 0) return;
  const { layout, time } = state;
  const riverH = Math.max(1, layout.h - layout.horizonY);

  water.riverLanterns.sort((a, b) => a.y - b.y);

  ctx.save();
  for (let i = 0; i < water.riverLanterns.length; i++) {
    const ln = water.riverLanterns[i];
    const depth = clamp((ln.y - layout.horizonY) / riverH, 0.02, 1);
    const pOff = stateParallaxOffset(state, lerp(1.0, 1.22, depth));
    const scale = lerp(0.38, 1.32, Math.pow(depth, 0.78));
    const fadeIn = smoothstep(0, 0.45, ln.born);
    const fadeOut = ln.inArch ? 1 - clamp(ln.archFade, 0, 1) : 1;
    const vis = fadeIn * fadeOut;
    if (vis <= 0.01) continue;

    const bob = Math.sin(time * 2.4 + ln.bobPhase) * 1.5 * scale;
    const x = ln.x + pOff.x;
    const y = ln.y + bob + pOff.y * 0.35;

    if (ln.motif === 'boat') {
      waterDrawPaperBoat(ctx, x, y, scale * 0.9, vis, time, 0.35);
      continue;
    }

    const isHeart = ln.motif === 'heart';
    ctx.globalCompositeOperation = 'lighter';
    const pulseBoost = 1 + (ln.glowPulse || 0) * 0.55;
    const glowR = 28 * scale * (ln.inArch ? 1.35 : 1.0) * pulseBoost;
    const wg = ctx.createRadialGradient(x, y + 3 * scale, 1, x, y + 3 * scale, glowR);
    if (isHeart) {
      wg.addColorStop(0, `rgba(255, 224, 232, ${(0.82 * vis).toFixed(3)})`);
      wg.addColorStop(0.45, `rgba(255, 138, 178, ${(0.42 * vis).toFixed(3)})`);
      wg.addColorStop(1, 'rgba(244, 114, 182, 0)');
    } else {
      wg.addColorStop(0, `rgba(255, 228, 156, ${(0.74 * vis).toFixed(3)})`);
      wg.addColorStop(0.45, `rgba(255, 148, 66, ${(0.36 * vis).toFixed(3)})`);
      wg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    }
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * scale, glowR, glowR * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';
    const wHalf = 7.5 * scale;
    const hTop = 8.2 * scale;

    ctx.fillStyle = `rgba(38, 24, 20, ${(0.85 * vis).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(x, y + 1.5 * scale, wHalf * 1.08, 2.3 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const pg = ctx.createLinearGradient(x, y - hTop, x, y + 1.5 * scale);
    if (isHeart) {
      pg.addColorStop(0, `rgba(255, 198, 218, ${(0.92 * vis).toFixed(3)})`);
      pg.addColorStop(0.65, `rgba(255, 236, 242, ${(0.96 * vis).toFixed(3)})`);
      pg.addColorStop(1, `rgba(244, 142, 178, ${(0.92 * vis).toFixed(3)})`);
    } else {
      pg.addColorStop(0, `rgba(255, 208, 144, ${(0.90 * vis).toFixed(3)})`);
      pg.addColorStop(0.65, `rgba(255, 244, 202, ${(0.96 * vis).toFixed(3)})`);
      pg.addColorStop(1, `rgba(255, 158, 76, ${(0.92 * vis).toFixed(3)})`);
    }
    ctx.fillStyle = pg;

    ctx.beginPath();
    ctx.moveTo(x - wHalf, y + 0.8 * scale);
    ctx.lineTo(x - wHalf * 0.72, y - hTop * 0.82);
    ctx.lineTo(x, y - hTop * 1.08);
    ctx.lineTo(x + wHalf * 0.72, y - hTop * 0.82);
    ctx.lineTo(x + wHalf, y + 0.8 * scale);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 253, 235, ${(0.96 * vis).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y - hTop * 0.32, 2.1 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderFirefliesAndReeds(ctx, water, state) {
  const { layout, time, quality, lighting, puzzles, scrollPos } = state;
  const { w, h, horizonY, centerX } = layout;
  const skyLight = lighting.sky;
  const sparkLight = lighting.spark;

  // 1. Scene 2 Nocturnal River Fog (with swirling clear pockets) & 7 Interactive Star-Fireflies
  if (Math.abs(2 - scrollPos) < 1.25) {
    const s2 = puzzles.s2;
    const tr2 = stateGetSceneStageTransform(state, 2);

    if (s2.fogAlpha > 0.02 && tr2.alpha > 0.01) {
      ctx.save();
      for (let p = 0; p < 12; p++) {
        const px = ((p + 0.5) / 12) * w + Math.sin(time * 0.35 + p * 1.1) * 24;
        const py = horizonY + ((p % 3) - 1) * 34 + Math.cos(time * 0.4 + p) * 10;
        const rad = Math.max(90, w * 0.24);
        let pocketDim = 1.0;
        for (let k = 0; k < water.fogClearPockets.length; k++) {
          const pk = water.fogClearPockets[k];
          const pkFade = Math.sin(clamp(pk.age / pk.maxAge, 0, 1) * Math.PI);
          const d = Math.hypot(px - pk.x, py - pk.y);
          if (d < pk.r * 1.45) {
            pocketDim *= 1 - (1 - d / (pk.r * 1.45)) * 0.82 * pkFade;
          }
        }
        const a = clamp(s2.fogAlpha * tr2.alpha * pocketDim * 0.46, 0, 0.52);
        if (a <= 0.01) continue;
        const fg = ctx.createRadialGradient(px, py, 8, px, py, rad);
        fg.addColorStop(0, `rgba(24, 34, 62, ${a.toFixed(3)})`);
        fg.addColorStop(0.55, `rgba(18, 26, 52, ${(a * 0.52).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(14, 20, 44, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const stayHint = state.sceneIndex === 2 && !state.solvedMask[2] && state.sceneStayTime > 12
      ? smoothstep(12, 14, state.sceneStayTime) * (0.5 + 0.5 * Math.sin(time * 2.5))
      : 0;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < s2.fireflies.length; i++) {
      const f = s2.fireflies[i];
      const lx = centerX + (f.nx - 0.5) * layout.focalW * 0.88;
      const ly = f.ny * h;
      const proj = stateProjectStagePoint(tr2, lx, ly, centerX, horizonY, 0);
      const pulse = 0.65 + 0.35 * Math.sin(time * 2.8 + f.phase);
      const glowR = (f.gathered ? 18 : 13 + stayHint * 7) * pulse * tr2.scale;
      const fa = tr2.alpha * (f.gathered ? 0.92 : 0.68 + stayHint * 0.25);

      const fg = ctx.createRadialGradient(proj.x, proj.y, 0, proj.x, proj.y, glowR);
      fg.addColorStop(0, `rgba(255, 250, 198, ${fa.toFixed(3)})`);
      fg.addColorStop(0.45, `rgba(222, 250, 122, ${(fa * 0.46).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(170, 235, 80, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 235, ${fa.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(proj.x, proj.y, f.gathered ? 2.6 : 2.1, 0, Math.PI * 2);
      ctx.fill();

      if (!f.gathered && !state.solvedMask[2]) {
        const haloR = (13 + Math.sin(time * 3.4 + f.phase) * 3.5) * tr2.scale;
        ctx.strokeStyle = `rgba(255, 224, 146, ${(0.52 * tr2.alpha).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(proj.x, proj.y, haloR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    if (!state.solvedMask[2] && tr2.alpha > 0.05) {
      const arcR = Math.min(82, layout.focalW * 0.22);
      const arcCy = horizonY * 0.64;
      for (let slot = 0; slot < 7; slot++) {
        const ang = lerp(Math.PI * 1.16, Math.PI * 1.84, slot / 6);
        const sx = centerX + Math.cos(ang) * arcR;
        const sy = arcCy + Math.sin(ang) * arcR * 0.55;
        const lit = slot < s2.gatheredCount;
        ctx.fillStyle = lit
          ? `rgba(255, 238, 168, ${(0.92 * tr2.alpha).toFixed(3)})`
          : `rgba(186, 224, 255, ${(0.28 * tr2.alpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, lit ? 3.4 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (s2.burstTimer > 0) {
      const p = 1 - s2.burstTimer / 1.6;
      const ringR = p * layout.focalW * 0.62;
      const ringA = Math.sin(p * Math.PI) * 0.55 * tr2.alpha;
      ctx.strokeStyle = `rgba(255, 238, 168, ${ringA.toFixed(3)})`;
      ctx.lineWidth = 2.0 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(centerX, horizonY * 0.86, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Scene 5: Scooped / Returning Star carried across water & sky!
  const s5 = puzzles.s5;
  if ((s5.holdingStar || s5.returningStar) && !s5.starBorn && Math.abs(5 - scrollPos) < 1.0) {
    waterDrawGlowingStarOrb(ctx, s5.heldX, s5.heldY, 20, 0.95 + 0.12 * Math.sin(time * 9), 1.0, false);
  }

  // Scene 6: Subtle water-flow guide lines curving from foreground boat into stone arch
  if (Math.abs(6 - scrollPos) < 0.85 && !state.solvedMask[6]) {
    const tr6 = stateGetSceneStageTransform(state, 6);
    const riverH = Math.max(1, h - horizonY);
    if (tr6.alpha > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.setLineDash([5, 9]);
      ctx.lineDashOffset = -time * 26;
      for (let g = -1; g <= 1; g++) {
        const sx = centerX + g * layout.focalW * 0.14 * tr6.scale;
        const sy = horizonY + riverH * 0.66;
        const ex = centerX + g * layout.archRadiusX * 0.24 * tr6.scale;
        const ey = horizonY + 8;
        ctx.strokeStyle = `rgba(255, 224, 162, ${(0.24 * tr6.alpha).toFixed(3)})`;
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo((sx + ex) * 0.5 + g * 12, (sy + ey) * 0.5, ex, ey);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 2. Ambient Valley Fireflies
  const awakeRatio = clamp(scrollPos >= 2 ? 1.0 : 0.48 + scrollPos * 0.26, 0.48, 1.0);
  const activeFlyCount = Math.floor(water.fireflies.length * (quality < 0.55 ? 0.68 : 1) * awakeRatio);
  const flyOff = stateParallaxOffset(state, 1.15);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (state.pointer.active && water.orbitingFireflyCount >= 3) {
    const haloAlpha = clamp((water.orbitingFireflyCount - 2) / 5, 0.12, 1.0) * 0.18;
    const haloR = 52 + Math.sin(time * 3.2) * 3.0;
    ctx.save();
    ctx.setLineDash([4, 7]);
    ctx.lineDashOffset = -time * 18;
    ctx.strokeStyle = `rgba(255, 232, 168, ${haloAlpha.toFixed(3)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.arc(state.pointer.x, state.pointer.y, haloR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  for (let i = 0; i < activeFlyCount; i++) {
    const f = water.fireflies[i];
    if (f.riseDelay > 0) continue;
    const fx = f.nx * w + flyOff.x;
    const fy = f.ny * h + flyOff.y * 0.5;
    const pulse = 0.32 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(time * f.pulseSpeed + f.phase), 1.8);
    const boost = f.glowBoost || 0;
    const alpha = clamp(pulse * lerp(0.36, 0.72, awakeRatio) * (1 - boost * 0.22), 0.12, 0.58);
    const glowR = f.size * 4.1;

    const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, glowR);
    if (f.warm) {
      fg.addColorStop(0, `rgba(242, 255, 168, ${alpha.toFixed(3)})`);
      fg.addColorStop(0.38, `rgba(210, 248, 105, ${(alpha * 0.34).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(160, 230, 70, 0)');
    } else {
      fg.addColorStop(0, `rgba(255, 240, 175, ${alpha.toFixed(3)})`);
      fg.addColorStop(0.4, `rgba(255, 198, 95, ${(alpha * 0.32).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255, 170, 70, 0)');
    }
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(fx, fy, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 255, 230, ${clamp(alpha * 1.15, 0, 0.78).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(fx, fy, f.size * 0.78, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 3. Foreground Swaying Reeds (1.45x parallax + top 35% gradient rim)
  const reedScale = lerp(1.0, 0.42, clamp(1 - Math.abs(5 - scrollPos) * 0.9, 0, 1));
  const reedCount = Math.round(water.reeds.length * reedScale);
  const reedOff = stateParallaxOffset(state, 1.45);
  const sparkX = sparkLight.nx * w;
  const sparkY = sparkLight.ny * h;
  const burstX = skyLight.nx * w;

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < reedCount; i++) {
    const rd = water.reeds[i];
    const baseX = (rd.isLeft ? rd.edgeOffset * w : w - rd.edgeOffset * w) + reedOff.x;
    const baseY = h * rd.baseDepth + 24 + reedOff.y;
    const breeze = Math.sin(time * rd.swaySpeed + rd.swayPhase) * 9.5;
    const ctrlX = baseX + rd.lean * 0.35 + breeze * 0.35;
    const ctrlY = baseY - rd.height * 0.55;
    const tipX = baseX + rd.lean + breeze;
    const tipY = baseY - rd.height;

    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(6, 10, 24, 0.88)';
    ctx.lineWidth = 1.95;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
    ctx.stroke();

    if (rd.hasPlume) {
      ctx.strokeStyle = 'rgba(38, 48, 84, 0.62)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(tipX - breeze * 0.08, tipY + 9);
      ctx.lineTo(tipX + (rd.lean > 0 ? 3 : -3) + breeze * 0.14, tipY - 5);
      ctx.stroke();
    }

    const burstFalloff = clamp(1 - Math.abs(tipX - burstX) / Math.max(280, w * 0.88), 0.25, 1.0);
    const skyContrib = skyLight.i * burstFalloff * 0.92;
    let sparkContrib = 0;
    if (sparkLight.i > 0.02) {
      const dSpark = Math.hypot(tipX - sparkX, (tipY + 18) - sparkY);
      if (dSpark < 120) {
        sparkContrib = sparkLight.i * (1 - dSpark / 120) * 0.95;
      }
    }

    const totalRim = clamp(0.06 + skyContrib + sparkContrib, 0, 0.96);
    if (totalRim > 0.07) {
      const sparkWeight = sparkContrib / Math.max(1e-4, skyContrib + sparkContrib + 0.06);
      const rr = Math.round(lerp(skyLight.i > 0.02 ? skyLight.r : 176, 255, sparkWeight));
      const rg = Math.round(lerp(skyLight.i > 0.02 ? skyLight.g : 202, 212, sparkWeight));
      const rb = Math.round(lerp(skyLight.i > 0.02 ? skyLight.b : 244, 132, sparkWeight));

      const t0 = 0.65;
      const mt = 1 - t0;
      const p65X = mt * mt * baseX + 2 * mt * t0 * ctrlX + t0 * t0 * tipX;
      const p65Y = mt * mt * baseY + 2 * mt * t0 * ctrlY + t0 * t0 * tipY;
      const subCtrlX = mt * ctrlX + t0 * tipX;
      const subCtrlY = mt * ctrlY + t0 * tipY;

      const tipGrad = ctx.createLinearGradient(p65X, p65Y, tipX, tipY);
      tipGrad.addColorStop(0, `rgba(${rr},${rg},${rb},0)`);
      tipGrad.addColorStop(1, `rgba(${rr},${rg},${rb},${(totalRim * 0.68).toFixed(3)})`);

      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = tipGrad;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(p65X, p65Y);
      ctx.quadraticCurveTo(subCtrlX, subCtrlY, tipX, tipY);
      ctx.stroke();

      if (rd.hasPlume) {
        ctx.strokeStyle = `rgba(${rr},${rg},${rb},${(totalRim * 0.46).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(tipX - breeze * 0.08, tipY + 9);
        ctx.lineTo(tipX + (rd.lean > 0 ? 3 : -3) + breeze * 0.14, tipY - 5);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}
