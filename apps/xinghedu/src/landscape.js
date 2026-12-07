// 8-Scene Summer Festival Valley Landmarks & 3D Z-Depth Camera Choreography:
// Scene 0 Rice Fields + Pinwheel + Dusk Birds/Wind Fluff, Scene 1 Bamboo Tunnel + Rustle,
// Scene 2 Village Eaves, Scene 3 Pavilion 5-Chime Eaves lifting overhead,
// Scene 4 3-Pair 1-Point Perspective Yatai Corridor + Swinging Lantern Strings,
// Scenes 6-7 Centered Arch Bridge (grow straight ahead -> crane pullback) + Walking Silhouettes.

import {
  clamp,
  lerp,
  smoothstep,
  stateParallaxOffset,
  stateGetSceneStageTransform,
  stateProjectStagePoint,
} from './state.js';

export function createLandscapeSystem() {
  const festivalBokeh = [];
  for (let i = 0; i < 42; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = 0.12 + Math.pow(Math.random(), 0.85) * 0.44;
    festivalBokeh.push({
      offsetFactor: side * spread,
      elevFactor: 0.008 + Math.random() * 0.055,
      r: 3.5 + Math.random() * 9.5,
      phase: Math.random() * Math.PI * 2,
      warmth: Math.random(),
      threshold: 0.18 + Math.random() * 0.44,
    });
  }

  const riceStalks = [];
  for (let i = 0; i < 56; i++) {
    const isLeft = i < 28;
    const t = (i % 28) / 27;
    riceStalks.push({
      isLeft,
      t,
      h: 16 + Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 0.9,
      droop: (isLeft ? 1 : -1) * (4 + Math.random() * 6),
    });
  }

  return {
    festivalBokeh,
    riceStalks,
    pollenSparks: [],
    duskBirds: [],
    windFluff: [],
    bambooRustle: 0,
    bambooRustleVel: 0,
    festivalLanternSwings: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    festivalLanternVels: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    breezeRibbons: [],
    chimeAngle: 0,
    chimeVel: 0,
    whirCooldown: 0,
    chimeCooldowns: [0, 0, 0, 0, 0],
    skyCueCooldown: 0,
  };
}

function landApplyStageTransform(ctx, tr, centerX, horizonY) {
  ctx.translate(tr.cx, horizonY + tr.liftY);
  ctx.scale(tr.scale, tr.scale);
  ctx.translate(-centerX, -horizonY);
}

export function landGetPinwheelPos(state) {
  const { layout } = state;
  const pOff = stateParallaxOffset(state, 1.0);
  const tr = stateGetSceneStageTransform(state, 0);
  const proj = stateProjectStagePoint(
    tr,
    layout.centerX - layout.focalW * 0.16,
    layout.horizonY - 76,
    layout.centerX,
    layout.horizonY,
    -1
  );
  return {
    x: proj.x + pOff.x,
    y: proj.y + pOff.y,
  };
}

export function landGetScene3ChimePos(state, slot) {
  const { layout, puzzles } = state;
  const pOff = stateParallaxOffset(state, 1.0);
  const tr = stateGetSceneStageTransform(state, 3);
  const spacing = clamp(layout.focalW * 0.145, 42, 74);
  const lx = layout.centerX + (slot - 2) * spacing;
  const eaveLy = layout.horizonY - clamp(layout.h * 0.17, 108, 152);
  const cordLen = puzzles.s3.chimes[slot].cordLen;
  const bellProj = stateProjectStagePoint(tr, lx, eaveLy + cordLen + 10, layout.centerX, layout.horizonY, 0);
  const eaveProj = stateProjectStagePoint(tr, lx, eaveLy, layout.centerX, layout.horizonY, 0);
  return {
    x: bellProj.x + pOff.x,
    y: bellProj.y + pOff.y,
    eaveY: eaveProj.y + pOff.y,
    cx: bellProj.x + pOff.x,
    spacing: spacing * tr.scale,
  };
}

export function landSpawnDuskBirdsAndFluff(landscape, state, x, y, vx, vy) {
  if (landscape.skyCueCooldown > 0) return;
  landscape.skyCueCooldown = 0.28;

  const count = 2 + (Math.random() < 0.45 ? 1 : 0);
  const dir = vx >= 0 ? 1 : -1;
  for (let i = 0; i < count && landscape.duskBirds.length < 12; i++) {
    landscape.duskBirds.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 18,
      vx: dir * (48 + Math.random() * 34) + clamp(vx * 0.08, -25, 25),
      vy: -18 - Math.random() * 18 + clamp(vy * 0.04, -12, 12),
      flapPhase: Math.random() * Math.PI * 2,
      flapSpeed: 8.5 + Math.random() * 3.5,
      scale: 0.75 + Math.random() * 0.45,
      life: 0,
      maxLife: 3.2 + Math.random() * 1.2,
    });
  }

  for (let i = 0; i < 6 && landscape.windFluff.length < 36; i++) {
    landscape.windFluff.push({
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 26,
      vx: clamp(vx * 0.14, -40, 40) + (Math.random() - 0.5) * 24 + dir * 18,
      vy: clamp(vy * 0.12, -30, 30) - 8 - Math.random() * 16,
      life: 0,
      maxLife: 1.8 + Math.random() * 1.2,
      r: 1.4 + Math.random() * 1.4,
    });
  }
}

export function landBrushScene4Lanterns(landscape, state, x, y, vx, audio) {
  const { layout } = state;
  if (y > layout.horizonY - 8) return false;
  const tr = stateGetSceneStageTransform(state, 4);
  const stringLy = layout.horizonY - 50;
  let hitAny = false;
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const lx = lerp(layout.centerX - layout.focalW * 0.34, layout.centerX + layout.focalW * 0.34, t);
    const ly = stringLy - 4 + Math.sin(t * Math.PI) * 9;
    const pos = stateProjectStagePoint(tr, lx, ly, layout.centerX, layout.horizonY, 0);
    if (Math.hypot(x - pos.x, y - pos.y) < 42) {
      landscape.festivalLanternVels[i] = clamp(
        landscape.festivalLanternVels[i] + clamp(vx * 0.008, -1.6, 1.6),
        -2.2,
        2.2
      );
      hitAny = true;
      for (let k = 0; k < 2 && landscape.pollenSparks.length < 48; k++) {
        landscape.pollenSparks.push({
          x: pos.x + (Math.random() - 0.5) * 8,
          y: pos.y + 4,
          vx: (Math.random() - 0.5) * 24,
          vy: 12 + Math.random() * 20,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
        });
      }
    }
  }
  if (hitAny && landscape.skyCueCooldown <= 0 && audio && audio.playWindChime) {
    landscape.skyCueCooldown = 0.25;
    audio.playWindChime(0.35, clamp(x / (layout.w || 1), 0, 1));
  }
  return hitAny;
}

export function landSpawnScene6BreezeRibbon(landscape, state, x, y, vx, vy) {
  if (landscape.breezeRibbons.length < 10 && landscape.skyCueCooldown <= 0) {
    landscape.skyCueCooldown = 0.14;
    landscape.breezeRibbons.push({
      x,
      y,
      vx: clamp(vx * 0.22, -90, 90) || 45,
      vy: clamp(vy * 0.16, -45, 45) - 6,
      len: 42 + Math.random() * 34,
      life: 0,
      maxLife: 1.15,
      phase: Math.random() * Math.PI * 2,
    });
  }
  state.puzzles.s6.breezeImpulse = clamp(
    state.puzzles.s6.breezeImpulse + clamp(vx * 0.0025, -0.8, 0.8),
    -1.2,
    1.2
  );
  landscape.chimeVel = clamp(landscape.chimeVel + clamp(vx * 0.0018, -0.4, 0.4), -1.3, 1.3);
}

export function landTapPinwheel(landscape, state, normX, audio) {
  const s0 = state.puzzles.s0;
  // Gentle tactile nudge on tap (must drag/spin blades directly to advance puzzle)
  s0.pinwheelVel = Math.max(s0.pinwheelVel, 4.8);

  if (audio && audio.playPinwheelWhir) {
    audio.playPinwheelWhir(Math.max(0.15, s0.spinProgress), clamp(normX, 0, 1));
  }

  const pos = landGetPinwheelPos(state);
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 22 + Math.random() * 44;
    landscape.pollenSparks.push({
      x: pos.x + (Math.random() - 0.5) * 18,
      y: pos.y + (Math.random() - 0.5) * 18,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 12,
      life: 0,
      maxLife: 0.42 + Math.random() * 0.35,
    });
  }
}

export function landSwipeScene0Wind(landscape, state, x, y, stepDist, normX, audio, prevX, prevY, isPinwheelGrab = false) {
  const s0 = state.puzzles.s0;
  const pw = landGetPinwheelPos(state);
  const distToPw = Math.hypot(x - pw.x, y - pw.y);
  if (!isPinwheelGrab && distToPw > 105) {
    return false;
  }

  let rotDelta = 0;
  let signedDelta = 0;
  if (typeof prevX === 'number' && typeof prevY === 'number') {
    if (distToPw >= 22) {
      let dTheta = Math.atan2(y - pw.y, x - pw.x) - Math.atan2(prevY - pw.y, prevX - pw.x);
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      signedDelta = clamp(dTheta, -0.65, 0.65);
      rotDelta = Math.abs(signedDelta);
    } else {
      rotDelta = clamp(stepDist / 42, 0, 0.65);
      signedDelta = (x >= prevX ? 1 : -1) * rotDelta;
    }
  } else {
    rotDelta = clamp(stepDist / 46, 0, 0.55);
    signedDelta = rotDelta;
  }

  if (rotDelta < 0.008) return true;

  s0.pinwheelAngle += signedDelta * 0.85;
  const dragSign = signedDelta >= 0 ? 1 : -1;
  s0.pinwheelVel = clamp(s0.pinwheelVel + dragSign * rotDelta * 18, -16.5, 16.5);
  if (Math.abs(s0.pinwheelVel) < 2.2) s0.pinwheelVel = dragSign * 2.2;
  s0.spinProgress = Math.min(1.0, s0.spinProgress + rotDelta / (Math.PI * 4.5));
  s0.mistPart = smoothstep(0.15, 1.0, s0.spinProgress);

  const newTier = s0.spinProgress >= 1.0 ? 3 : s0.spinProgress >= 0.66 ? 2 : s0.spinProgress >= 0.33 ? 1 : 0;
  if (newTier > (s0.soundTier || 0)) {
    s0.soundTier = newTier;
    if (audio && audio.playPinwheelWhir) {
      audio.playPinwheelWhir(s0.spinProgress, clamp(normX, 0, 1));
    }
  }

  if (landscape.whirCooldown <= 0) {
    landscape.whirCooldown = 0.07;
    if (s0.windGusts.length >= 10) s0.windGusts.shift();
    s0.windGusts.push({
      sx: x,
      sy: y,
      ex: pw.x,
      ey: pw.y,
      age: 0,
      maxAge: 0.55,
    });
    if (landscape.pollenSparks.length < 48) {
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * Math.PI * 2;
        landscape.pollenSparks.push({
          x: pw.x + (Math.random() - 0.5) * 20,
          y: pw.y + (Math.random() - 0.5) * 20,
          vx: Math.cos(a) * 42 + 18,
          vy: Math.sin(a) * 32 - 14,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
        });
      }
    }
  }

  if (!state.solvedMask[0] && s0.spinProgress >= 1.0 && state._onSceneSolved) {
    state._onSceneSolved(0);
  }
  return true;
}

export function landSpinPinwheel(landscape, state, impulse, normX, audio) {
  landSwipeScene0Wind(landscape, state, landGetPinwheelPos(state).x, landGetPinwheelPos(state).y, Math.abs(impulse) * 14, normX, audio);
}

export function landTriggerScene3Chime(landscape, state, slot, impulse, audio) {
  if (landscape.chimeCooldowns[slot] > 0) return false;
  landscape.chimeCooldowns[slot] = 0.34;

  const s3 = state.puzzles.s3;
  const c = s3.chimes[slot];
  c.vel = clamp(c.vel + impulse, -1.6, 1.6);
  c.glow = 1.0;

  const pos = landGetScene3ChimePos(state, slot);
  const normX = clamp(pos.x / (state.layout.w || 1), 0, 1);
  if (audio && audio.playChimeNote) {
    audio.playChimeNote(slot, normX, false);
  }

  if (!state.solvedMask[3]) {
    if (slot === s3.sequence[s3.step]) {
      s3.step += 1;
      if (s3.step >= s3.sequence.length) {
        s3.lanternLit = 1.0;
        if (state._onSceneSolved) state._onSceneSolved(3);
      }
    } else {
      s3.step = slot === s3.sequence[0] ? 1 : 0;
    }
  }
  return true;
}

export function brushWindChime(landscape, impulse, audio, normX = 0.35) {
  landscape.chimeVel = clamp(landscape.chimeVel + impulse, -1.3, 1.3);
  if (audio && audio.playWindChime) {
    audio.playWindChime(Math.abs(impulse), clamp(normX, 0, 1));
  }
}

export function getBridgeCurveY(layout, x) {
  const halfSpan = (layout.bridgeRight - layout.bridgeLeft) * 0.5;
  const nx = (x - layout.centerX) / (halfSpan || 1);
  if (Math.abs(nx) >= 1) return layout.horizonY;
  const rise = Math.cos(nx * Math.PI * 0.5);
  return layout.horizonY - rise * layout.archHeight;
}

export function getWindChimePosition(layout, state) {
  const pOff = state ? stateParallaxOffset(state, 1.0) : { x: 0, y: 0 };
  const postX = layout.centerX - layout.focalW * 0.28;
  const deckY = getBridgeCurveY(layout, postX);
  if (!state) return { x: postX + 13, y: deckY - 40 };
  const tr = stateGetSceneStageTransform(state, 6);
  const proj = stateProjectStagePoint(tr, postX + 13, deckY - 40, layout.centerX, layout.horizonY, 0);
  return { x: proj.x + pOff.x, y: proj.y + pOff.y };
}

export function updateLandscape(landscape, state, dt, audio) {
  const { time, layout, puzzles } = state;

  if (landscape.whirCooldown > 0) {
    landscape.whirCooldown = Math.max(0, landscape.whirCooldown - dt);
  }
  if (landscape.skyCueCooldown > 0) {
    landscape.skyCueCooldown = Math.max(0, landscape.skyCueCooldown - dt);
  }
  for (let i = 0; i < 5; i++) {
    if (landscape.chimeCooldowns[i] > 0) {
      landscape.chimeCooldowns[i] = Math.max(0, landscape.chimeCooldowns[i] - dt);
    }
  }

  // Scene 0 Pinwheel physics (gentle velocity decay dt*0.42; spinProgress NEVER decays!)
  const s0 = puzzles.s0;
  const baseSpin = state.solvedMask[0] ? 1.8 : 0.28;
  s0.pinwheelVel = lerp(s0.pinwheelVel, baseSpin, clamp(dt * 0.42, 0, 1));
  s0.pinwheelAngle += s0.pinwheelVel * dt;
  const newTier = s0.spinProgress >= 1.0 ? 3 : s0.spinProgress >= 0.66 ? 2 : s0.spinProgress >= 0.33 ? 1 : 0;
  if (newTier > (s0.soundTier || 0)) {
    s0.soundTier = newTier;
    const pw = landGetPinwheelPos(state);
    if (audio && audio.playPinwheelWhir) {
      audio.playPinwheelWhir(s0.spinProgress, clamp(pw.x / (layout.w || 1), 0, 1));
    }
  }
  if (!state.solvedMask[0] && s0.spinProgress >= 1.0 && state._onSceneSolved) {
    s0.mistPart = 1.0;
    state._onSceneSolved(0);
  }
  if (state.solvedMask[0]) {
    s0.mistPart = lerp(s0.mistPart, 1.0, clamp(dt * 2, 0, 1));
  }
  for (let i = s0.windGusts.length - 1; i >= 0; i--) {
    s0.windGusts[i].age += dt;
    if (s0.windGusts[i].age >= s0.windGusts[i].maxAge) {
      s0.windGusts.splice(i, 1);
    }
  }

  // Dusk birds & wind fluff
  for (let i = landscape.duskBirds.length - 1; i >= 0; i--) {
    const bd = landscape.duskBirds[i];
    bd.life += dt;
    if (bd.life >= bd.maxLife) {
      landscape.duskBirds.splice(i, 1);
      continue;
    }
    bd.x += bd.vx * dt;
    bd.y += bd.vy * dt + Math.sin(time * 4 + bd.flapPhase) * 6 * dt;
  }

  for (let i = landscape.windFluff.length - 1; i >= 0; i--) {
    const wf = landscape.windFluff[i];
    wf.life += dt;
    if (wf.life >= wf.maxLife) {
      landscape.windFluff.splice(i, 1);
      continue;
    }
    wf.vx *= 0.985;
    wf.vy *= 0.985;
    wf.x += (wf.vx + Math.sin(time * 2.5 + i) * 8) * dt;
    wf.y += wf.vy * dt;
  }

  // Scene 1 Bamboo rustle spring
  landscape.bambooRustleVel += (-18 * landscape.bambooRustle) * dt;
  landscape.bambooRustleVel *= Math.pow(0.88, dt * 60);
  landscape.bambooRustle += landscape.bambooRustleVel * dt;

  // Scene 4 Festival lantern string pendulum springs
  for (let i = 0; i < 9; i++) {
    const target = Math.sin(time * 1.3 + i * 0.9) * 0.05;
    landscape.festivalLanternVels[i] += (-12 * (landscape.festivalLanternSwings[i] - target)) * dt;
    landscape.festivalLanternVels[i] *= Math.pow(0.92, dt * 60);
    landscape.festivalLanternSwings[i] += landscape.festivalLanternVels[i] * dt;
  }

  // Scene 6 Breeze ribbons
  for (let i = landscape.breezeRibbons.length - 1; i >= 0; i--) {
    const br = landscape.breezeRibbons[i];
    br.life += dt;
    if (br.life >= br.maxLife) {
      landscape.breezeRibbons.splice(i, 1);
      continue;
    }
    br.x += br.vx * dt;
    br.y += br.vy * dt;
  }

  for (let i = landscape.pollenSparks.length - 1; i >= 0; i--) {
    const sp = landscape.pollenSparks[i];
    sp.life += dt;
    if (sp.life >= sp.maxLife) {
      landscape.pollenSparks.splice(i, 1);
      continue;
    }
    sp.vx *= 0.96;
    sp.vy += 18 * dt;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
  }

  // Scene 3 5-Chime spring physics
  const s3 = puzzles.s3;
  for (let i = 0; i < 5; i++) {
    const c = s3.chimes[i];
    const breeze = Math.sin(time * 0.95 + i * 0.8) * 0.04;
    c.vel += (-14.5 * (c.angle - breeze)) * dt;
    c.vel *= Math.pow(0.91, dt * 60);
    c.angle += c.vel * dt;
    c.glow = Math.max(0, c.glow - dt * 1.4);
    c.echoGlow = Math.max(0, c.echoGlow - dt * 1.35);
  }

  if (state.sceneIndex === 3 && Math.abs(3 - state.scrollPos) < 0.35 && !state.solvedMask[3]) {
    s3.echoTimer -= dt;
    if (s3.echoTimer <= 0) {
      if (s3.echoSlotIdx < 0) {
        s3.echoSlotIdx = 0;
        s3.echoSlotAge = 0;
      }
      const slot = s3.sequence[s3.echoSlotIdx];
      s3.chimes[slot].echoGlow = 1.0;
      const pos = landGetScene3ChimePos(state, slot);
      if (audio && audio.playChimeNote) {
        audio.playChimeNote(slot, clamp(pos.x / (layout.w || 1), 0, 1), true);
      }
      if (state._onWaterChimePulse) {
        state._onWaterChimePulse(pos.x, layout.horizonY + (layout.h - layout.horizonY) * 0.24);
      }
      s3.echoSlotIdx += 1;
      if (s3.echoSlotIdx >= s3.sequence.length) {
        s3.echoSlotIdx = -1;
        s3.echoTimer = 3.0;
      } else {
        s3.echoTimer = 0.65;
      }
    }
  }
  if (state.solvedMask[3]) {
    s3.lanternLit = lerp(s3.lanternLit, 1.0, clamp(dt * 2.5, 0, 1));
  }

  // Scene 6-7 Bridge Wind Chime physics
  const breeze = Math.sin(time * 0.85) * 0.04 + Math.sin(time * 2.1) * 0.02 + puzzles.s6.breezeImpulse * 0.14;
  landscape.chimeVel += (-14.0 * (landscape.chimeAngle - breeze)) * dt;
  landscape.chimeVel *= Math.pow(0.92, dt * 60);
  landscape.chimeAngle += landscape.chimeVel * dt;

  // Easter Egg Scene 0 falling golden camphor leaves
  const s0Leaves = state.eggs?.s0Leaves;
  if (s0Leaves && s0Leaves.length > 0) {
    for (let i = s0Leaves.length - 1; i >= 0; i--) {
      const lf = s0Leaves[i];
      lf.age = (lf.age ?? lf.life ?? 0) + dt;
      if (lf.life !== undefined) lf.life = lf.age;
      const maxAge = lf.maxAge ?? lf.maxLife ?? 3.5;
      if (lf.age >= maxAge) {
        s0Leaves.splice(i, 1);
        continue;
      }
      const phase = lf.phase ?? i * 0.85;
      lf.vx = (lf.vx ?? 0) * 0.985;
      lf.vy = lerp(lf.vy ?? 18, 22, clamp(dt * 1.5, 0, 1));
      lf.x += (lf.vx + Math.sin(time * 2.6 + phase) * 18) * dt;
      lf.y += lf.vy * dt;
      lf.rot = (lf.rot ?? lf.angle ?? 0) + (lf.rotVel ?? lf.spin ?? 2.1) * dt;
    }
  }

  // Easter Egg Scene 3 luminous drifting pavilion petals
  const s3Petals = state.eggs?.s3Petals;
  if (s3Petals && s3Petals.length > 0) {
    for (let i = s3Petals.length - 1; i >= 0; i--) {
      const pt = s3Petals[i];
      pt.age = (pt.age ?? pt.life ?? 0) + dt;
      if (pt.life !== undefined) pt.life = pt.age;
      const maxAge = pt.maxAge ?? pt.maxLife ?? 4.2;
      if (pt.age >= maxAge) {
        s3Petals.splice(i, 1);
        continue;
      }
      const phase = pt.phase ?? i * 0.7;
      pt.vx = (pt.vx ?? 0) * 0.985;
      pt.vy = lerp(pt.vy ?? 20, 24, clamp(dt * 1.4, 0, 1));
      pt.x += (pt.vx + Math.sin(time * 2.1 + phase) * 22) * dt;
      pt.y += pt.vy * dt;
      pt.rot = (pt.rot ?? pt.angle ?? 0) + (pt.rotVel ?? pt.spin ?? 1.8) * dt;
    }
  }

  if (state.pointer.active && state.pointer.isDragging && state.scrollPos >= 5.3) {
    const chimePos = getWindChimePosition(layout, state);
    const d = Math.hypot(state.pointer.x - chimePos.x, state.pointer.y - chimePos.y);
    const speed = Math.hypot(state.pointer.vx, state.pointer.vy);
    if (d < 46 && speed > 25 && Math.abs(landscape.chimeVel) < 0.45) {
      const impulse = clamp(state.pointer.vx * 0.004, -0.9, 0.9) || 0.45;
      brushWindChime(landscape, impulse, audio, chimePos.x / (layout.w || 1));
    }
  }
}

function landMakeBurstRimGradient(ctx, w, skyLight, peakAlpha) {
  const bx = skyLight.nx * w;
  const span = Math.max(220, w * 0.62);
  const r = Math.round(skyLight.r);
  const g = Math.round(skyLight.g);
  const b = Math.round(skyLight.b);
  const grad = ctx.createLinearGradient(bx - span, 0, bx + span, 0);
  grad.addColorStop(0, `rgba(${r},${g},${b},${(peakAlpha * 0.08).toFixed(3)})`);
  grad.addColorStop(0.5, `rgba(${r},${g},${b},${peakAlpha.toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${(peakAlpha * 0.08).toFixed(3)})`);
  return grad;
}

function landDrawMountainShadowFacets(ctx, pts, horizonY, maxFacets) {
  let count = 0;
  let lastIdx = -8;
  for (let i = 2; i < pts.length - 4 && count < maxFacets; i++) {
    if (i - lastIdx < 6) continue;
    if (pts[i].y < pts[i - 1].y && pts[i].y <= pts[i + 1].y && pts[i].y < horizonY - 22) {
      const peak = pts[i];
      const endIdx = Math.min(pts.length - 1, i + 5);
      const flank = pts[endIdx];
      const dropY = horizonY + 18;
      const midX = peak.x + Math.max(14, (flank.x - peak.x) * 0.34);
      const midY = lerp(peak.y, dropY, 0.48);

      ctx.fillStyle = 'rgba(9, 14, 36, 0.55)';
      ctx.beginPath();
      ctx.moveTo(peak.x, peak.y);
      for (let k = i + 1; k <= endIdx; k++) {
        ctx.lineTo(pts[k].x, pts[k].y);
      }
      ctx.lineTo(flank.x + 26, dropY);
      ctx.lineTo(peak.x + 12, dropY);
      ctx.lineTo(midX, midY);
      ctx.closePath();
      ctx.fill();

      lastIdx = i;
      count += 1;
    }
  }
}

function landDrawMountainRidgeHairline(ctx, pts, baseColor, lineWidth, lockPulse) {
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();

  if (lockPulse > 0.015) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255, 228, 178, ${(lockPulse * 0.32).toFixed(3)})`;
    ctx.lineWidth = lineWidth + 0.35;
    ctx.stroke();
    ctx.restore();
  }
}

export function renderLandscapeAboveWater(ctx, landscape, state) {
  const { layout, harmony, time, lighting, pulse, scrollPos } = state;
  const { w, horizonY, centerX, focalW } = layout;
  const skyLight = lighting.sky;
  const lockPulse = state.sceneLockPulse || 0;

  const mOff = stateParallaxOffset(state, 0.45);
  const bOff = stateParallaxOffset(state, 0.65);
  const brOff = stateParallaxOffset(state, 1.0);
  const camZoom = state.cam ? clamp(state.cam.zoom || 1.0, 0.90, 1.14) : 1.0;
  const bgScale = lerp(1.0, camZoom, 0.45);

  const overscan = 42;
  const totalSpan = w + overscan * 2;
  const steps = Math.max(52, Math.round(totalSpan / 18));
  const scrollPan = scrollPos * 140;

  ctx.save();

  // 1. Continuous Far Misty Mountain Range (0.45x parallax + gentle depth zoom)
  ctx.save();
  ctx.translate(centerX, horizonY);
  ctx.scale(bgScale, bgScale);
  ctx.translate(-centerX, -horizonY);

  const farPts = [];
  let farMinY = horizonY - 20;
  for (let i = 0; i <= steps; i++) {
    const screenX = -overscan + (i / steps) * totalSpan;
    const worldX = screenX + scrollPan;
    const nx = (screenX - centerX) / Math.max(w, 600);
    const valleyDip = 0.44 + 0.56 * smoothstep(0.05, 0.45, Math.abs(nx));
    const ridge =
      Math.sin(worldX * 0.0045 + 1.1) * 28 +
      Math.sin(worldX * 0.011 - 0.5) * 14 +
      Math.cos(worldX * 0.0022) * 22;
    const hVal = (50 + ridge) * valleyDip + 14;
    const fy = horizonY - Math.max(8, hVal) + mOff.y;
    if (fy < farMinY) farMinY = fy;
    farPts.push({
      x: screenX + mOff.x,
      y: fy,
    });
  }

  const farGrad = ctx.createLinearGradient(0, farMinY, 0, horizonY + 18);
  farGrad.addColorStop(0, '#1c2552');
  farGrad.addColorStop(1, '#0d1330');
  ctx.fillStyle = farGrad;
  ctx.beginPath();
  ctx.moveTo(farPts[0].x, horizonY + 18);
  for (let i = 0; i < farPts.length; i++) ctx.lineTo(farPts[i].x, farPts[i].y);
  ctx.lineTo(farPts[farPts.length - 1].x, horizonY + 18);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  landDrawMountainShadowFacets(ctx, farPts, horizonY, 4);
  ctx.restore();

  landDrawMountainRidgeHairline(ctx, farPts, 'rgba(164, 198, 248, 0.16)', 0.95, lockPulse);

  if (skyLight.i > 0.015) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = landMakeBurstRimGradient(ctx, w, skyLight, clamp(skyLight.i * 0.48, 0, 0.65));
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(farPts[0].x, farPts[0].y);
    for (let i = 1; i < farPts.length; i++) ctx.lineTo(farPts[i].x, farPts[i].y);
    ctx.stroke();
    ctx.restore();
  }

  const midPts = [];
  let midMinY = horizonY - 12;
  for (let i = 0; i <= steps; i++) {
    const screenX = -overscan + (i / steps) * totalSpan;
    const worldX = screenX + scrollPan * 1.15;
    const nx = Math.abs(screenX - centerX) / (focalW * 0.52);
    const channelOpen = smoothstep(0.30, 1.18, nx);
    const hill =
      (24 + Math.sin(worldX * 0.009 + 2.4) * 12 + Math.sin(worldX * 0.023) * 5) * channelOpen;
    const my = horizonY - hill + mOff.y * 1.1;
    if (my < midMinY) midMinY = my;
    midPts.push({
      x: screenX + mOff.x * 1.18,
      y: my,
    });
  }

  const midGrad = ctx.createLinearGradient(0, midMinY, 0, horizonY + 18);
  midGrad.addColorStop(0, '#131b40');
  midGrad.addColorStop(1, '#080d22');
  ctx.fillStyle = midGrad;
  ctx.beginPath();
  ctx.moveTo(midPts[0].x, horizonY + 18);
  for (let i = 0; i < midPts.length; i++) ctx.lineTo(midPts[i].x, midPts[i].y);
  ctx.lineTo(midPts[midPts.length - 1].x, horizonY + 18);
  ctx.closePath();
  ctx.fill();

  ctx.save();
  ctx.clip();
  landDrawMountainShadowFacets(ctx, midPts, horizonY, 3);
  ctx.restore();

  landDrawMountainRidgeHairline(ctx, midPts, 'rgba(164, 198, 248, 0.12)', 0.85, lockPulse * 0.75);

  if (skyLight.i > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = landMakeBurstRimGradient(ctx, w, skyLight, clamp(skyLight.i * 0.36, 0, 0.52));
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(midPts[0].x, midPts[0].y);
    for (let i = 1; i < midPts.length; i++) ctx.lineTo(midPts[i].x, midPts[i].y);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Soft valley night mist band + layered drifting valley mist wisps behind landmarks
  const beatBreath = 0.92 + 0.08 * Math.cos((pulse?.beatPhase ?? 0) * Math.PI * 2);
  const mistAlpha = lerp(0.20, 0.30, smoothstep(0.1, 0.8, harmony));
  const burstMix = clamp(skyLight.i * 0.42, 0, 0.55);
  const mr = Math.round(lerp(106, skyLight.r, burstMix));
  const mg = Math.round(lerp(84, skyLight.g, burstMix));
  const mb = Math.round(lerp(128, skyLight.b, burstMix));
  const mistFinalA = clamp(mistAlpha + skyLight.i * 0.14, 0, 0.48);

  const mistGrad = ctx.createLinearGradient(0, horizonY - 58, 0, horizonY + 10);
  mistGrad.addColorStop(0, `rgba(${mr}, ${mg}, ${mb}, 0)`);
  mistGrad.addColorStop(0.66, `rgba(${mr}, ${mg}, ${mb}, ${(mistFinalA * 0.58).toFixed(3)})`);
  mistGrad.addColorStop(1, `rgba(${mr}, ${mg}, ${mb}, ${mistFinalA.toFixed(3)})`);
  ctx.fillStyle = mistGrad;
  ctx.fillRect(-overscan, horizonY - 58, totalSpan, 70);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let wIdx = 0; wIdx < 3; wIdx++) {
    const wSpan = Math.max(220, w * (0.46 + wIdx * 0.14));
    const driftSpan = totalSpan + wSpan;
    const wX = -overscan - wSpan * 0.5 + ((time * (6.5 + wIdx * 2.2) + wIdx * 190 - scrollPos * 54) % driftSpan + driftSpan) % driftSpan;
    const wY = horizonY - (14 + wIdx * 11) + Math.sin(time * 0.45 + wIdx * 1.7) * 2.5;
    const wA = (0.055 + harmony * 0.035) * beatBreath;
    const wGrad = ctx.createRadialGradient(wX, wY, 4, wX, wY, wSpan * 0.55);
    wGrad.addColorStop(0, wIdx === 1 ? `rgba(214, 198, 248, ${wA.toFixed(3)})` : `rgba(168, 198, 248, ${wA.toFixed(3)})`);
    wGrad.addColorStop(0.55, `rgba(142, 164, 224, ${(wA * 0.35).toFixed(3)})`);
    wGrad.addColorStop(1, 'rgba(130, 150, 210, 0)');
    ctx.fillStyle = wGrad;
    ctx.fillRect(wX - wSpan * 0.55, wY - 22, wSpan * 1.1, 44);
  }
  ctx.restore();

  // 2. Distant Summer Festival Bokeh Lantern Village (0.65x parallax)
  const festBoost =
    (state.puzzles.s2.fogAlpha < 0.4 ? 0.45 : 0) +
    clamp(1 - Math.abs(4 - scrollPos) * 0.8, 0, 1) * 0.85 +
    smoothstep(5.5, 6.8, scrollPos) * 0.95;
  const festVis = clamp(festBoost, 0, 1);
  if (festVis > 0.02) {
    const beatPulse = 0.90 + 0.10 * Math.cos((pulse?.beatPhase ?? 0) * Math.PI * 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < landscape.festivalBokeh.length; i++) {
      const b = landscape.festivalBokeh[i];
      const bx = centerX + b.offsetFactor * Math.max(w * 0.95, focalW * 1.25) + bOff.x;
      if (bx < -28 || bx > w + 28) continue;
      const edgeTaper = clamp(Math.min(bx, w - bx) / 28, 0.12, 1);
      const by = horizonY - b.elevFactor * horizonY + bOff.y;
      const breath = (0.78 + 0.22 * Math.sin(time * 1.9 + b.phase)) * beatPulse;
      const a = festVis * breath * 0.40 * edgeTaper;

      const colInner = b.warmth > 0.35
        ? `rgba(255, 214, 138, ${(a * 1.2).toFixed(3)})`
        : `rgba(255, 148, 92, ${(a * 1.1).toFixed(3)})`;
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, b.r * 2.1);
      bg.addColorStop(0, colInner);
      bg.addColorStop(0.45, `rgba(255, 166, 84, ${(a * 0.55).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(255, 152, 68, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, b.r * 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Scene-Specific Landmarks via 3D Z-Depth Camera Choreography
  ctx.save();
  ctx.translate(brOff.x, brOff.y);

  if (Math.abs(0 - scrollPos) < 1.25) {
    landRenderScene0RiceAndPinwheel(ctx, landscape, state);
  }
  if (Math.abs(1 - scrollPos) < 1.25) {
    landRenderScene1BambooGroves(ctx, landscape, state);
  }
  if (Math.abs(2 - scrollPos) < 1.25) {
    landRenderScene2VillageEaves(ctx, state);
  }
  if (Math.abs(3 - scrollPos) < 1.25) {
    landRenderScene3PavilionChimes(ctx, state);
  }
  if (Math.abs(4 - scrollPos) < 1.25) {
    landRenderScene4YataiStalls(ctx, landscape, state);
  }

  // Scenes 6 & 7: Arch bridge + silhouettes centered straight ahead on horizon (grows 0.28 -> 1.0 -> crane pull-back 0.84)
  if (scrollPos > 4.65) {
    const tr6 = stateGetSceneStageTransform(state, 6);
    if (tr6.alpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = tr6.alpha;
      landApplyStageTransform(ctx, tr6, centerX, horizonY);
      landRenderHazyBridgeSilhouettes(ctx, state, brOff.x);
      landRenderCountryArchBridge(ctx, landscape, state, brOff.x);
      ctx.restore();
    }
  }

  ctx.restore();

  // Screen-space atmospheric particles (dusk birds, wind fluff, pollen, breeze ribbons)
  landRenderAtmosphericCues(ctx, landscape, state);

  ctx.restore();
}

function landRenderAtmosphericCues(ctx, landscape, state) {
  const { time } = state;

  // Dusk birds (Scene 0 sky swipe)
  if (landscape.duskBirds.length > 0) {
    ctx.save();
    for (let i = 0; i < landscape.duskBirds.length; i++) {
      const bd = landscape.duskBirds[i];
      const p = bd.life / bd.maxLife;
      const a = Math.sin(clamp(p, 0, 1) * Math.PI) * 0.85;
      const flap = Math.sin(time * bd.flapSpeed + bd.flapPhase) * 5 * bd.scale;
      const wing = 8.5 * bd.scale;
      ctx.strokeStyle = `rgba(18, 24, 52, ${a.toFixed(3)})`;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bd.x - wing, bd.y - flap);
      ctx.quadraticCurveTo(bd.x - wing * 0.45, bd.y - Math.abs(flap) * 0.35 - 2, bd.x, bd.y);
      ctx.quadraticCurveTo(bd.x + wing * 0.45, bd.y - Math.abs(flap) * 0.35 - 2, bd.x + wing, bd.y - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Golden wind fluff & pollen sparks
  if (landscape.windFluff.length > 0 || landscape.pollenSparks.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < landscape.windFluff.length; i++) {
      const wf = landscape.windFluff[i];
      const a = Math.sin(clamp(wf.life / wf.maxLife, 0, 1) * Math.PI) * 0.72;
      ctx.fillStyle = `rgba(255, 236, 178, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(wf.x, wf.y, wf.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < landscape.pollenSparks.length; i++) {
      const sp = landscape.pollenSparks[i];
      const a = clamp(1 - sp.life / sp.maxLife, 0, 1);
      ctx.fillStyle = `rgba(255, 232, 162, ${(a * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 1.8 * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Scene 0 active golden wind-gust arcs streaming from swipe to pinwheel
  const windGusts = state.puzzles.s0.windGusts;
  if (windGusts && windGusts.length > 0 && Math.abs(0 - state.scrollPos) < 0.8) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < windGusts.length; i++) {
      const wg = windGusts[i];
      const p = clamp(wg.age / wg.maxAge, 0, 1);
      const a = Math.sin(p * Math.PI) * 0.56;
      const mx = lerp(wg.sx, wg.ex, 0.5);
      const my = lerp(wg.sy, wg.ey, 0.5) - 22;
      const gg = ctx.createLinearGradient(wg.sx, wg.sy, wg.ex, wg.ey);
      gg.addColorStop(0, 'rgba(255, 224, 150, 0)');
      gg.addColorStop(0.5, `rgba(255, 232, 168, ${a.toFixed(3)})`);
      gg.addColorStop(1, `rgba(255, 244, 206, ${(a * 0.8).toFixed(3)})`);
      ctx.strokeStyle = gg;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(wg.sx, wg.sy);
      ctx.quadraticCurveTo(mx, my, wg.ex, wg.ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Scene 6 Silver-Gold Breeze Ribbons across the arch
  if (landscape.breezeRibbons.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineCap = 'round';
    for (let i = 0; i < landscape.breezeRibbons.length; i++) {
      const br = landscape.breezeRibbons[i];
      const p = clamp(br.life / br.maxLife, 0, 1);
      const a = Math.sin(p * Math.PI) * 0.52;
      const sx = br.x - br.len * 0.5;
      const ex = br.x + br.len * 0.5;
      const cy = br.y + Math.sin(time * 4 + br.phase) * 9;
      const bg = ctx.createLinearGradient(sx, br.y, ex, br.y);
      bg.addColorStop(0, 'rgba(186, 230, 253, 0)');
      bg.addColorStop(0.5, `rgba(255, 240, 194, ${a.toFixed(3)})`);
      bg.addColorStop(1, 'rgba(186, 230, 253, 0)');
      ctx.strokeStyle = bg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, br.y);
      ctx.quadraticCurveTo(br.x, cy, ex, br.y - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Easter Egg Scene 0 falling glowing golden camphor leaves
  const s0Leaves = state.eggs?.s0Leaves;
  if (s0Leaves && s0Leaves.length > 0 && Math.abs(0 - state.scrollPos) < 1.15) {
    const sVis = clamp(1 - Math.abs(0 - state.scrollPos) / 1.15, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < s0Leaves.length; i++) {
      const lf = s0Leaves[i];
      const maxAge = lf.maxAge ?? lf.maxLife ?? 3.5;
      const p = clamp((lf.age ?? lf.life ?? 0) / maxAge, 0, 1);
      const alpha = Math.sin(p * Math.PI) * 0.86 * sVis;
      if (alpha <= 0.01) continue;
      const sz = lf.size ?? 3.4;
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot ?? lf.angle ?? 0);
      ctx.fillStyle = `rgba(255, 224, 138, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, sz * 1.15, sz * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255, 248, 212, ${(alpha * 0.8).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, sz * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Easter Egg Scene 3 luminous pale-gold & cherry-blossom petals
  const s3Petals = state.eggs?.s3Petals;
  if (s3Petals && s3Petals.length > 0 && Math.abs(3 - state.scrollPos) < 1.15) {
    const sVis = clamp(1 - Math.abs(3 - state.scrollPos) / 1.15, 0, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < s3Petals.length; i++) {
      const pt = s3Petals[i];
      const maxAge = pt.maxAge ?? pt.maxLife ?? 4.2;
      const p = clamp((pt.age ?? pt.life ?? 0) / maxAge, 0, 1);
      const alpha = Math.sin(p * Math.PI) * 0.84 * sVis;
      if (alpha <= 0.01) continue;
      const sz = pt.size ?? 3.2;
      const isBlossom = i % 2 === 1;
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot ?? pt.angle ?? 0);
      ctx.fillStyle = isBlossom
        ? `rgba(255, 198, 218, ${alpha.toFixed(3)})`
        : `rgba(255, 238, 182, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, -sz * 0.85);
      ctx.quadraticCurveTo(sz * 0.95, 0, 0, sz * 0.85);
      ctx.quadraticCurveTo(-sz * 0.95, 0, 0, -sz * 0.85);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

function landDrawTerraceTier(ctx, outerX, innerX, topY, dir, lockPulse) {
  const bevelH = 3.2;
  const faceH = 4.6;
  const chamferX = innerX - dir * 6;

  // Lit top bevel
  ctx.fillStyle = '#1a244c';
  ctx.beginPath();
  ctx.moveTo(outerX, topY);
  ctx.lineTo(chamferX, topY);
  ctx.lineTo(innerX, topY + bevelH);
  ctx.lineTo(outerX, topY + bevelH);
  ctx.closePath();
  ctx.fill();

  // Deep shadow face
  ctx.fillStyle = '#080d20';
  ctx.beginPath();
  ctx.moveTo(outerX, topY + bevelH);
  ctx.lineTo(innerX, topY + bevelH);
  ctx.lineTo(innerX - dir * 1.5, topY + bevelH + faceH);
  ctx.lineTo(outerX, topY + bevelH + faceH);
  ctx.closePath();
  ctx.fill();

  // Crisp 0.8px moonlit edge
  ctx.strokeStyle = lockPulse > 0.02
    ? `rgba(218, 224, 248, ${(0.24 + lockPulse * 0.22).toFixed(3)})`
    : 'rgba(176, 208, 255, 0.24)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(outerX, topY);
  ctx.lineTo(chamferX, topY);
  ctx.lineTo(innerX, topY + bevelH);
  ctx.stroke();
}

function landRenderScene0RiceAndPinwheel(ctx, landscape, state) {
  const { layout, time, puzzles } = state;
  const { w, horizonY, centerX, focalW } = layout;
  const tr = stateGetSceneStageTransform(state, 0);
  if (tr.alpha <= 0.01) return;
  const lockPulse = state.sceneLockPulse || 0;

  ctx.save();
  ctx.globalAlpha = tr.alpha;
  landApplyStageTransform(ctx, tr, centerX, horizonY);

  const windBoost = 1 + Math.min(2.2, Math.abs(puzzles.s0.pinwheelVel) * 0.22);

  // Left bank + 2-tier geometric stone terrace + rice stalks + pinwheel
  ctx.save();
  ctx.translate(-tr.partSpread, 0);
  ctx.fillStyle = '#090e22';
  ctx.beginPath();
  ctx.moveTo(centerX - w * 0.65, horizonY - 10);
  ctx.quadraticCurveTo(centerX - focalW * 0.25, horizonY - 12, centerX - focalW * 0.08, horizonY + 4);
  ctx.lineTo(centerX - w * 0.65, horizonY + 6);
  ctx.closePath();
  ctx.fill();

  landDrawTerraceTier(ctx, centerX - w * 0.65, centerX - focalW * 0.125, horizonY - 8.5, 1, lockPulse);
  landDrawTerraceTier(ctx, centerX - w * 0.65, centerX - focalW * 0.075, horizonY - 1.5, 1, lockPulse);

  ctx.lineCap = 'round';
  for (let i = 0; i < landscape.riceStalks.length; i++) {
    const rs = landscape.riceStalks[i];
    if (!rs.isLeft) continue;
    const rx = lerp(centerX - w * 0.56, centerX - focalW * 0.12, rs.t);
    const sway = Math.sin(time * rs.speed + rs.phase) * 4.5 * windBoost;
    ctx.strokeStyle = 'rgba(26, 36, 64, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, horizonY + 2);
    ctx.quadraticCurveTo(rx + sway * 0.4, horizonY - rs.h * 0.6, rx + rs.droop + sway, horizonY - rs.h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(218, 178, 112, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx + rs.droop + sway, horizonY - rs.h);
    ctx.lineTo(rx + rs.droop * 1.4 + sway * 1.1, horizonY - rs.h + 4);
    ctx.stroke();

    // Soft moonlight catch along rice panicle tips
    ctx.strokeStyle = 'rgba(218, 236, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(rx + rs.droop + sway, horizonY - rs.h - 0.6);
    ctx.lineTo(rx + rs.droop * 1.35 + sway * 1.08, horizonY - rs.h + 2.8);
    ctx.stroke();
  }

  // Hero Childhood 5-blade glowing paper pinwheel (prominent at centerX - focalW*0.16, horizonY - 76, 1.75x scale)
  const px = centerX - focalW * 0.16;
  const py = horizonY - 76;
  const s0 = puzzles.s0;

  ctx.strokeStyle = '#141936';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(px, horizonY + 2);
  ctx.lineTo(px, py);
  ctx.stroke();

  // Chamfered stone plinth at pinwheel pole base (px, horizonY + 2)
  const plinthY = horizonY + 2;
  ctx.fillStyle = '#1a244c';
  ctx.beginPath();
  ctx.moveTo(px - 10, plinthY + 4);
  ctx.lineTo(px - 8, plinthY - 4);
  ctx.lineTo(px - 5, plinthY - 7);
  ctx.lineTo(px, plinthY - 7);
  ctx.lineTo(px, plinthY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#080d20';
  ctx.beginPath();
  ctx.moveTo(px, plinthY - 7);
  ctx.lineTo(px + 5, plinthY - 7);
  ctx.lineTo(px + 8, plinthY - 4);
  ctx.lineTo(px + 10, plinthY + 4);
  ctx.lineTo(px, plinthY + 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(180, 212, 255, 0.32)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(px - 10, plinthY + 4);
  ctx.lineTo(px - 8, plinthY - 4);
  ctx.lineTo(px - 5, plinthY - 7);
  ctx.lineTo(px + 5, plinthY - 7);
  ctx.stroke();

  const spinGlow = clamp(0.42 + s0.spinProgress * 0.58, 0, 1);

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pg = ctx.createRadialGradient(px, py, 2, px, py, 56);
  pg.addColorStop(0, `rgba(255, 228, 158, ${(spinGlow * 0.62).toFixed(3)})`);
  pg.addColorStop(0.55, `rgba(255, 166, 92, ${(spinGlow * 0.28).toFixed(3)})`);
  pg.addColorStop(1, 'rgba(255, 140, 70, 0)');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, 56, 0, Math.PI * 2);
  ctx.fill();

  // Second-0 Diegetic Guidance when unsolved: circular progress ring (r=46px) + 3 flowing wind-stream curves
  if (!state.solvedMask[0]) {
    const breath = 0.72 + 0.28 * Math.sin(time * 2.6);
    ctx.strokeStyle = `rgba(255, 224, 152, ${(0.24 * breath).toFixed(3)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py, 46, 0, Math.PI * 2);
    ctx.stroke();

    if (s0.spinProgress > 0.01) {
      ctx.strokeStyle = 'rgba(255, 236, 172, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(px, py, 46, -Math.PI * 0.5, -Math.PI * 0.5 + s0.spinProgress * Math.PI * 2);
      ctx.stroke();
    }

    // 3 animated flowing golden wind-stream curves sweeping into the pinwheel blades
    ctx.lineWidth = 1.3;
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = -time * 38;
    for (let wIdx = 0; wIdx < 3; wIdx++) {
      const yOff = (wIdx - 1) * 18;
      const pulse = (0.28 + 0.18 * Math.sin(time * 2.2 + wIdx * 1.1)) * (1 - s0.spinProgress * 0.5);
      ctx.strokeStyle = `rgba(255, 232, 168, ${pulse.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(px - 108, py + yOff + 14);
      ctx.quadraticCurveTo(px - 62, py + yOff - 10, px - 24, py + yOff * 0.45);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(s0.pinwheelAngle);
  ctx.scale(1.75, 1.75);
  const bladeCols = [
    'rgba(255, 212, 138, 0.90)',
    'rgba(255, 164, 142, 0.86)',
    'rgba(254, 240, 178, 0.92)',
    'rgba(186, 226, 255, 0.86)',
    'rgba(255, 188, 136, 0.88)',
  ];
  for (let b = 0; b < 5; b++) {
    ctx.save();
    ctx.rotate((b * Math.PI * 2) / 5);
    ctx.fillStyle = bladeCols[b];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -14, 22, -4);
    ctx.quadraticCurveTo(14, 7, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Dual-facet origami fold: lit upper crease + subtly shaded lower crease
    ctx.fillStyle = 'rgba(255, 252, 236, 0.14)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -14, 22, -4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(12, 16, 40, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(22, -4);
    ctx.quadraticCurveTo(14, 7, 0, 0);
    ctx.closePath();
    ctx.fill();

    // Central origami fold spine
    ctx.strokeStyle = 'rgba(255, 244, 206, 0.42)';
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(21.4, -3.9);
    ctx.stroke();

    // Crisp 0.7px gold outer rim
    ctx.strokeStyle = 'rgba(255, 228, 156, 0.78)';
    ctx.lineWidth = 0.7 / 1.75;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -14, 22, -4);
    ctx.quadraticCurveTo(14, 7, 0, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Octagonal center hub
  ctx.fillStyle = 'rgba(255, 248, 224, 0.96)';
  ctx.strokeStyle = 'rgba(255, 212, 136, 0.85)';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  for (let oct = 0; oct < 8; oct++) {
    const oa = (oct * Math.PI) / 4 + Math.PI / 8;
    const ox = Math.cos(oa) * 3.1;
    const oy = Math.sin(oa) * 3.1;
    if (oct === 0) ctx.moveTo(ox, oy);
    else ctx.lineTo(ox, oy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Delicate floating golden pollen motes around the hero pinwheel
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let m = 0; m < 8; m++) {
    const orbitA = time * (0.42 + (m % 3) * 0.14) + m * 0.82;
    const orbitR = 24 + (m % 4) * 11 + Math.sin(time * 1.3 + m) * 4;
    const mx = px + Math.cos(orbitA) * orbitR;
    const my = py + Math.sin(orbitA * 0.85) * (orbitR * 0.72) - ((time * 7 + m * 11) % 16) + 8;
    const mAlpha = (0.30 + 0.35 * Math.sin(time * 2.1 + m * 1.5)) * spinGlow;
    if (mAlpha <= 0.02) continue;
    ctx.fillStyle = `rgba(255, 232, 168, ${mAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(mx, my, m % 2 === 0 ? 1.25 : 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Right bank + 2-tier geometric stone terrace + right rice stalks + old camphor tree
  ctx.save();
  ctx.translate(tr.partSpread, 0);
  ctx.fillStyle = '#090e22';
  ctx.beginPath();
  ctx.moveTo(centerX + w * 0.65, horizonY - 12);
  ctx.quadraticCurveTo(centerX + focalW * 0.28, horizonY - 13, centerX + focalW * 0.10, horizonY + 4);
  ctx.lineTo(centerX + w * 0.65, horizonY + 6);
  ctx.closePath();
  ctx.fill();

  landDrawTerraceTier(ctx, centerX + w * 0.65, centerX + focalW * 0.145, horizonY - 9.0, -1, lockPulse);
  landDrawTerraceTier(ctx, centerX + w * 0.65, centerX + focalW * 0.095, horizonY - 1.5, -1, lockPulse);

  for (let i = 0; i < landscape.riceStalks.length; i++) {
    const rs = landscape.riceStalks[i];
    if (rs.isLeft) continue;
    const rx = lerp(centerX + focalW * 0.14, centerX + w * 0.56, rs.t);
    const sway = Math.sin(time * rs.speed + rs.phase) * 4.5 * windBoost;
    ctx.strokeStyle = 'rgba(26, 36, 64, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(rx, horizonY + 2);
    ctx.quadraticCurveTo(rx + sway * 0.4, horizonY - rs.h * 0.6, rx + rs.droop + sway, horizonY - rs.h);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(218, 178, 112, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rx + rs.droop + sway, horizonY - rs.h);
    ctx.lineTo(rx + rs.droop * 1.4 + sway * 1.1, horizonY - rs.h + 4);
    ctx.stroke();

    // Soft moonlight catch along rice panicle tips
    ctx.strokeStyle = 'rgba(218, 236, 255, 0.24)';
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(rx + rs.droop + sway, horizonY - rs.h - 0.6);
    ctx.lineTo(rx + rs.droop * 1.35 + sway * 1.08, horizonY - rs.h + 2.8);
    ctx.stroke();
  }

  const tx = centerX + focalW * 0.34;
  const ty = horizonY - 6;
  ctx.fillStyle = '#070b1a';
  ctx.beginPath();
  ctx.moveTo(tx - 6, ty + 8);
  ctx.quadraticCurveTo(tx - 4, ty - 28, tx + 2, ty - 52);
  ctx.lineTo(tx + 9, ty - 52);
  ctx.quadraticCurveTo(tx + 5, ty - 26, tx + 8, ty + 8);
  ctx.closePath();
  ctx.fill();

  const canopy = [
    [0, -64, 34],
    [-22, -52, 24],
    [22, -54, 26],
    [-8, -76, 22],
  ];
  for (let k = 0; k < canopy.length; k++) {
    ctx.beginPath();
    ctx.arc(tx + canopy[k][0], ty + canopy[k][1], canopy[k][2], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

function landRenderScene1BambooGroves(ctx, landscape, state) {
  const { layout, time } = state;
  const { horizonY, centerX, focalW } = layout;
  const tr = stateGetSceneStageTransform(state, 1);
  if (tr.alpha <= 0.01) return;
  const lockPulse = state.sceneLockPulse || 0;

  ctx.save();
  ctx.globalAlpha = tr.alpha;
  landApplyStageTransform(ctx, tr, centerX, horizonY);

  const rustle = landscape.bambooRustle * 9;
  const drawCluster = (baseX, dir, count, spreadOffset) => {
    ctx.save();
    ctx.translate(spreadOffset, 0);
    for (let i = 0; i < count; i++) {
      const bx = baseX + dir * (i * 11);
      const h = 74 + (i % 3) * 26;
      const sway = Math.sin(time * 1.1 + i * 0.9) * 4.5 + Math.sin(time * 9 + i) * rustle;
      const p0x = bx;
      const p0y = horizonY + 4;
      const p1x = bx - dir * 16 + sway * 0.4;
      const p1y = horizonY - h * 0.55;
      const p2x = bx - dir * 32 + sway;
      const p2y = horizonY - h;

      ctx.strokeStyle = 'rgba(10, 18, 38, 0.92)';
      ctx.lineWidth = 2.6 - (i % 2) * 0.6;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
      ctx.stroke();

      // Moonlit inner rim highlight on stems facing center
      ctx.strokeStyle = 'rgba(154, 212, 248, 0.22)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(p0x + dir * 1.0, p0y);
      ctx.quadraticCurveTo(p1x + dir * 1.0, p1y, p2x + dir * 0.8, p2y);
      ctx.stroke();

      // Subtle bamboo joint nodes
      ctx.strokeStyle = 'rgba(154, 212, 248, 0.24)';
      ctx.lineWidth = 0.9;
      for (let nd = 1; nd <= 3; nd++) {
        const nt = nd * 0.24;
        const omt = 1 - nt;
        const nx = omt * omt * p0x + 2 * omt * nt * p1x + nt * nt * p2x;
        const ny = omt * omt * p0y + 2 * omt * nt * p1y + nt * nt * p2y;
        const tx = 2 * omt * (p1x - p0x) + 2 * nt * (p2x - p1x);
        const ty = 2 * omt * (p1y - p0y) + 2 * nt * (p2y - p1y);
        const tLen = Math.hypot(tx, ty) || 1;
        const normX = -ty / tLen;
        const normY = tx / tLen;
        ctx.beginPath();
        ctx.moveTo(nx - normX * 2.1, ny - normY * 2.1);
        ctx.lineTo(nx + normX * 2.1, ny + normY * 2.1);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(16, 30, 56, 0.56)';
      ctx.lineWidth = 1.05;
      for (let lf = 0; lf < 2; lf++) {
        const lx = bx - dir * (14 + lf * 9) + sway * 0.55;
        const ly = horizonY - h * (0.44 + lf * 0.16);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - dir * 11, ly + 4.5);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(24, 42, 68, 0.72)';
      ctx.lineWidth = 1.2;
      for (let lf = 0; lf < 3; lf++) {
        const lx = bx - dir * (18 + lf * 7) + sway * 0.75;
        const ly = horizonY - h * (0.62 + lf * 0.14);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(lx - dir * 14, ly + 6);
        ctx.stroke();
        if (lf === 1) {
          ctx.strokeStyle = 'rgba(154, 212, 248, 0.15)';
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 0.5);
          ctx.lineTo(lx - dir * 12, ly + 4.6);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(24, 42, 68, 0.72)';
          ctx.lineWidth = 1.2;
        }
      }
    }
    ctx.restore();
  };

  drawCluster(centerX - focalW * 0.44, 1, 6, -tr.partSpread);
  drawCluster(centerX + focalW * 0.44, -1, 6, tr.partSpread);

  // Right bamboo outlet beacon + minimalist sculptural twin-pillar stone water-gate frame
  const outX = centerX + focalW * 0.34 + tr.partSpread;
  const outY = horizonY + 2;
  const stayHint = state.sceneIndex === 1 && !state.solvedMask[1] && state.sceneStayTime > 12
    ? smoothstep(12, 14, state.sceneStayTime) * 0.4
    : 0;

  const gateSpan = 11.5;
  const gateH = 29;
  const gateTop = outY - gateH;

  // Left & right chamfered stone monoliths
  for (let side = -1; side <= 1; side += 2) {
    const px = outX + side * gateSpan;
    const outerX = px + side * 3.2;
    const innerX = px - side * 2.4;

    ctx.fillStyle = '#080d20';
    ctx.beginPath();
    ctx.moveTo(px, outY + 2);
    ctx.lineTo(outerX + side * 1.2, outY + 2);
    ctx.lineTo(outerX, gateTop + 4);
    ctx.lineTo(px, gateTop + 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1b264e';
    ctx.beginPath();
    ctx.moveTo(px, outY + 2);
    ctx.lineTo(innerX, outY + 2);
    ctx.lineTo(innerX, gateTop + 4);
    ctx.lineTo(px, gateTop + 4);
    ctx.closePath();
    ctx.fill();

    // Lit inner edge catching beacon glow
    ctx.strokeStyle = `rgba(196, 236, 255, ${(0.36 + stayHint * 0.5 + lockPulse * 0.25).toFixed(3)})`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(innerX, outY + 1);
    ctx.lineTo(innerX, gateTop + 4);
    ctx.stroke();
  }

  // Chamfered stone lintel
  ctx.fillStyle = '#1c2752';
  ctx.beginPath();
  ctx.moveTo(outX - gateSpan - 6.5, gateTop + 4);
  ctx.lineTo(outX - gateSpan - 3.5, gateTop - 1.5);
  ctx.lineTo(outX + gateSpan + 3.5, gateTop - 1.5);
  ctx.lineTo(outX + gateSpan + 6.5, gateTop + 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#070b1c';
  ctx.fillRect(outX - gateSpan - 5, gateTop + 2.5, (gateSpan + 5) * 2, 2.2);

  ctx.strokeStyle = `rgba(255, 228, 176, ${(0.34 + stayHint * 0.45 + lockPulse * 0.25).toFixed(3)})`;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(outX - gateSpan + 2, gateTop + 4.5);
  ctx.lineTo(outX + gateSpan - 2, gateTop + 4.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(164, 198, 248, 0.24)';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(outX - gateSpan - 3.5, gateTop - 1.5);
  ctx.lineTo(outX + gateSpan + 3.5, gateTop - 1.5);
  ctx.stroke();

  // Soft moonlit dew glint accents on bamboo water-gate monoliths
  const dewPulse = 0.65 + 0.35 * Math.cos((state.pulse?.beatPhase ?? 0) * Math.PI * 2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glints = [
    [outX - gateSpan - 1.5, gateTop - 1.5],
    [outX + gateSpan - 2.4, gateTop + 10],
    [outX - gateSpan + 2.4, gateTop + 14],
  ];
  for (let gIdx = 0; gIdx < glints.length; gIdx++) {
    const [gx, gy] = glints[gIdx];
    const ga = (0.34 + 0.24 * Math.sin(time * 2.2 + gIdx * 1.9)) * dewPulse;
    ctx.strokeStyle = `rgba(216, 244, 255, ${ga.toFixed(3)})`;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(gx - 2.2, gy);
    ctx.lineTo(gx + 2.2, gy);
    ctx.moveTo(gx, gy - 2.2);
    ctx.lineTo(gx, gy + 2.2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const og = ctx.createRadialGradient(outX, outY - 8, 2, outX, outY - 8, 36 + stayHint * 24);
  og.addColorStop(0, `rgba(186, 240, 255, ${(0.34 + stayHint).toFixed(3)})`);
  og.addColorStop(0.5, `rgba(255, 224, 152, ${(0.16 + stayHint * 0.5).toFixed(3)})`);
  og.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = og;
  ctx.beginPath();
  ctx.arc(outX, outY - 8, 36 + stayHint * 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

function landRenderScene2VillageEaves(ctx, state) {
  const { layout, puzzles, time } = state;
  const { horizonY, centerX, focalW } = layout;
  const tr = stateGetSceneStageTransform(state, 2);
  if (tr.alpha <= 0.01) return;
  const lockPulse = state.sceneLockPulse || 0;

  const reveal = clamp(1 - puzzles.s2.fogAlpha, 0.08, 1);
  ctx.save();
  ctx.globalAlpha = tr.alpha * reveal;
  landApplyStageTransform(ctx, tr, centerX, horizonY);

  const roofs = [
    [-focalW * 0.28, 56, 22, -1],
    [-focalW * 0.06, 70, 28, 0],
    [focalW * 0.22, 60, 24, 1],
  ];
  for (let i = 0; i < roofs.length; i++) {
    const [dx, rw, rh, side] = roofs[i];
    const rx = centerX + dx + side * tr.partSpread * 0.6;
    const peakY = horizonY - rh * 0.98;
    const eaveY = horizonY - rh * 0.55;

    // Two-plane house walls beneath eaves
    ctx.fillStyle = '#131b3e';
    ctx.fillRect(rx - rw * 0.44, eaveY, rw * 0.44, horizonY + 2 - eaveY);
    ctx.fillStyle = '#0a0f26';
    ctx.fillRect(rx, eaveY, rw * 0.44, horizonY + 2 - eaveY);

    // Lit moon-indigo left roof plane
    ctx.fillStyle = '#19234e';
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.62, eaveY);
    ctx.quadraticCurveTo(rx - rw * 0.28, horizonY - rh * 0.78, rx, peakY);
    ctx.lineTo(rx, eaveY + 1);
    ctx.closePath();
    ctx.fill();

    // Deep shaded right / lower eaves
    ctx.fillStyle = '#0a0f26';
    ctx.beginPath();
    ctx.moveTo(rx, peakY);
    ctx.quadraticCurveTo(rx + rw * 0.28, horizonY - rh * 0.78, rx + rw * 0.62, eaveY);
    ctx.lineTo(rx + rw * 0.54, eaveY + 2.5);
    ctx.lineTo(rx - rw * 0.54, eaveY + 2.5);
    ctx.lineTo(rx - rw * 0.62, eaveY);
    ctx.lineTo(rx, eaveY + 0.5);
    ctx.closePath();
    ctx.fill();

    // Crisp ridge highlight
    ctx.strokeStyle = lockPulse > 0.02
      ? `rgba(222, 232, 255, ${(0.28 + lockPulse * 0.22).toFixed(3)})`
      : 'rgba(182, 212, 255, 0.28)';
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    ctx.moveTo(rx - rw * 0.62, eaveY);
    ctx.quadraticCurveTo(rx - rw * 0.28, horizonY - rh * 0.78, rx, peakY);
    ctx.lineTo(rx + rw * 0.14, horizonY - rh * 0.88);
    ctx.stroke();

    // Warm geometric shoji window with thin cross lattice beneath lantern
    const pulse = 0.85 + 0.15 * Math.sin(time * 2.5 + i);
    const wp = state.eggs?.s2WindowPulse || 0;
    const waveDist = Math.abs((1 - wp) - (0.14 + i * 0.26));
    const blinkBoost = wp > 0.01 ? clamp(1 - waveDist / 0.20, 0, 1) * wp : 0;
    const winW = clamp(rw * 0.26, 13, 19);
    const winH = clamp(rh * 0.34, 7.5, 10.5);
    const winX = rx - winW * 0.5;
    const winY = horizonY - winH - 1.5;

    ctx.fillStyle = `rgba(255, 204, 128, ${clamp(0.56 * pulse + blinkBoost * 0.42, 0, 1).toFixed(3)})`;
    ctx.fillRect(winX, winY, winW, winH);
    ctx.strokeStyle = '#080c1e';
    ctx.lineWidth = 0.95;
    ctx.strokeRect(winX, winY, winW, winH);
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(rx, winY);
    ctx.lineTo(rx, winY + winH);
    ctx.moveTo(winX, winY + winH * 0.5);
    ctx.lineTo(winX + winW, winY + winH * 0.5);
    ctx.stroke();

    // Warm translucent shoji light spill diffusing onto village eave mist
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const spillGrad = ctx.createRadialGradient(rx, winY + winH, 1, rx, horizonY + 2, winW * (1.45 + blinkBoost * 0.55));
    spillGrad.addColorStop(0, `rgba(255, 212, 136, ${clamp((0.22 + blinkBoost * 0.46) * reveal * pulse, 0, 0.75).toFixed(3)})`);
    spillGrad.addColorStop(0.55, `rgba(255, 168, 86, ${clamp((0.09 + blinkBoost * 0.22) * reveal * pulse, 0, 0.45).toFixed(3)})`);
    spillGrad.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = spillGrad;
    ctx.beginPath();
    ctx.arc(rx, horizonY + 1, winW * (1.45 + blinkBoost * 0.55), Math.PI, 0);
    ctx.fill();
    ctx.restore();

    const lx = rx;
    const ly = horizonY - rh * 0.48;
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 18);
    lg.addColorStop(0, `rgba(255, 232, 178, ${(0.85 * reveal * pulse).toFixed(3)})`);
    lg.addColorStop(0.5, `rgba(255, 162, 82, ${(0.35 * reveal).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function landDrawScene3Pillar(ctx, px, eaveY, horizonY, innerDir, lockPulse) {
  const halfW = 3.8;
  const innerX = px + innerDir * halfW;
  const outerX = px - innerDir * halfW;

  // Lit inner facet facing sanctuary center
  ctx.fillStyle = '#1a254e';
  ctx.beginPath();
  ctx.moveTo(px, eaveY + 2);
  ctx.lineTo(innerX, eaveY + 2);
  ctx.lineTo(innerX, horizonY + 1);
  ctx.lineTo(px, horizonY + 1);
  ctx.closePath();
  ctx.fill();

  // Dark outer facet
  ctx.fillStyle = '#080c1c';
  ctx.beginPath();
  ctx.moveTo(px, eaveY + 2);
  ctx.lineTo(outerX, eaveY + 2);
  ctx.lineTo(outerX, horizonY + 1);
  ctx.lineTo(px, horizonY + 1);
  ctx.closePath();
  ctx.fill();

  // Crisp inner chamfer highlight
  ctx.strokeStyle = `rgba(176, 210, 255, ${(0.24 + lockPulse * 0.20).toFixed(3)})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(innerX, eaveY + 2);
  ctx.lineTo(innerX, horizonY + 1);
  ctx.stroke();

  // Stepped stone base blocks (2-tier plinth)
  const baseY = horizonY + 4;
  ctx.fillStyle = '#1a254e';
  ctx.fillRect(Math.min(px, px + innerDir * 5.5), baseY - 5, 5.5, 2.5);
  ctx.fillRect(Math.min(px, px + innerDir * 7.5), baseY - 2.5, 7.5, 3.0);
  ctx.fillStyle = '#080c1c';
  ctx.fillRect(Math.min(px, px - innerDir * 5.5), baseY - 5, 5.5, 2.5);
  ctx.fillRect(Math.min(px, px - innerDir * 7.5), baseY - 2.5, 7.5, 3.0);
}

function landRenderScene3PavilionChimes(ctx, state) {
  const { layout, puzzles, time } = state;
  const { horizonY, centerX, focalW } = layout;
  const tr = stateGetSceneStageTransform(state, 3);
  if (tr.alpha <= 0.01) return;
  const lockPulse = state.sceneLockPulse || 0;

  const s3 = puzzles.s3;
  const spacing = clamp(focalW * 0.145, 42, 74);
  const eaveLeft = centerX - spacing * 2.75;
  const eaveRight = centerX + spacing * 2.75;
  const eaveY = horizonY - clamp(layout.h * 0.17, 108, 152);

  ctx.save();
  ctx.globalAlpha = tr.alpha;
  landApplyStageTransform(ctx, tr, centerX, horizonY);

  // Sculpted double-tier sanctuary roof
  const upperHalfW = spacing * 1.85;
  const upperEaveY = eaveY - 26;
  const peakY = eaveY - 52;

  // Clerestory neck between lower & upper tiers
  ctx.fillStyle = '#121a3e';
  ctx.fillRect(centerX - upperHalfW * 0.72, upperEaveY, upperHalfW * 0.72, 10);
  ctx.fillStyle = '#080c1e';
  ctx.fillRect(centerX, upperEaveY, upperHalfW * 0.72, 10);

  // Upper gable roof (lit gradient #1d2754 -> #0f1636 + dark shaded soffit #070b1c)
  const upperGrad = ctx.createLinearGradient(0, peakY, 0, upperEaveY + 3);
  upperGrad.addColorStop(0, '#1d2754');
  upperGrad.addColorStop(1, '#0f1636');
  ctx.fillStyle = upperGrad;
  ctx.beginPath();
  ctx.moveTo(centerX - upperHalfW - 14, upperEaveY - 2);
  ctx.quadraticCurveTo(centerX - upperHalfW * 0.38, upperEaveY - 14, centerX, peakY);
  ctx.quadraticCurveTo(centerX + upperHalfW * 0.38, upperEaveY - 14, centerX + upperHalfW + 14, upperEaveY - 2);
  ctx.lineTo(centerX + upperHalfW + 4, upperEaveY + 3);
  ctx.lineTo(centerX - upperHalfW - 4, upperEaveY + 3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#070b1c';
  ctx.beginPath();
  ctx.moveTo(centerX - upperHalfW - 4, upperEaveY + 1);
  ctx.lineTo(centerX + upperHalfW + 4, upperEaveY + 1);
  ctx.lineTo(centerX + upperHalfW, upperEaveY + 4);
  ctx.lineTo(centerX - upperHalfW, upperEaveY + 4);
  ctx.closePath();
  ctx.fill();

  // Sculptural roof finial (宝珠) + crisp moonlit upper ridge & eave lines
  ctx.fillStyle = '#1d2754';
  ctx.beginPath();
  ctx.moveTo(centerX - 3, peakY + 1);
  ctx.lineTo(centerX, peakY - 7);
  ctx.lineTo(centerX + 3, peakY + 1);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(186, 218, 255, ${(0.34 + lockPulse * 0.25).toFixed(3)})`;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(centerX - upperHalfW - 14, upperEaveY - 2);
  ctx.quadraticCurveTo(centerX - upperHalfW * 0.38, upperEaveY - 14, centerX, peakY);
  ctx.quadraticCurveTo(centerX + upperHalfW * 0.38, upperEaveY - 14, centerX + upperHalfW + 14, upperEaveY - 2);
  ctx.stroke();

  // Lower tier sanctuary eave
  const lowerGrad = ctx.createLinearGradient(0, eaveY - 26, 0, eaveY + 3);
  lowerGrad.addColorStop(0, '#1a244f');
  lowerGrad.addColorStop(1, '#0d1330');
  ctx.fillStyle = lowerGrad;
  ctx.beginPath();
  ctx.moveTo(eaveLeft - 24, eaveY - 18);
  ctx.quadraticCurveTo(centerX, eaveY - 30, eaveRight + 24, eaveY - 18);
  ctx.lineTo(eaveRight + 10, eaveY + 3);
  ctx.lineTo(eaveLeft - 10, eaveY + 3);
  ctx.closePath();
  ctx.fill();

  // Dark shaded lower soffit + subtle under-eave timber rafter/bracket tips (斗拱 rhythm)
  ctx.fillStyle = '#070b1c';
  ctx.beginPath();
  ctx.moveTo(eaveLeft - 12, eaveY + 0.5);
  ctx.lineTo(eaveRight + 12, eaveY + 0.5);
  ctx.lineTo(eaveRight + 9, eaveY + 4);
  ctx.lineTo(eaveLeft - 9, eaveY + 4);
  ctx.closePath();
  ctx.fill();

  const bracketCount = 9;
  for (let bk = 0; bk < bracketCount; bk++) {
    const bx = lerp(eaveLeft + 14, eaveRight - 14, bk / (bracketCount - 1));
    ctx.fillStyle = '#17224a';
    ctx.fillRect(bx - 2.6, eaveY + 0.5, 5.2, 2.2);
    ctx.fillStyle = '#223062';
    ctx.fillRect(bx - 1.6, eaveY + 2.5, 3.2, 1.5);
  }

  // Symmetrical left & right chamfered pillars
  landDrawScene3Pillar(ctx, eaveLeft + 10, eaveY, horizonY, 1, lockPulse);
  landDrawScene3Pillar(ctx, eaveRight - 10, eaveY, horizonY, -1, lockPulse);

  // Crisp moonlit lower eave edge line
  ctx.strokeStyle = `rgba(186, 212, 248, ${(0.30 + lockPulse * 0.24).toFixed(3)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.moveTo(eaveLeft - 10, eaveY + 2);
  ctx.lineTo(eaveRight + 10, eaveY + 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(186, 212, 248, 0.22)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(eaveLeft - 24, eaveY - 18);
  ctx.quadraticCurveTo(centerX, eaveY - 30, eaveRight + 24, eaveY - 18);
  ctx.stroke();

  const stayHint = state.sceneIndex === 3 && !state.solvedMask[3] && state.sceneStayTime > 12
    ? smoothstep(12, 14, state.sceneStayTime) * (0.5 + 0.5 * Math.sin(time * 2.6))
    : 0;
  const nextExpectedSlot = !state.solvedMask[3] ? s3.sequence[s3.step] : -1;

  for (let i = 0; i < 5; i++) {
    const c = s3.chimes[i];
    const cx = centerX + (i - 2) * spacing;
    const isNextHint = stayHint > 0.02 && i === nextExpectedSlot;
    const glow = Math.max(c.glow, isNextHint ? stayHint * 0.75 : 0);

    ctx.save();
    ctx.translate(cx, eaveY + 2);
    ctx.rotate(c.angle);

    ctx.strokeStyle = 'rgba(220, 232, 255, 0.65)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, c.cordLen);
    ctx.stroke();

    const bellY = c.cordLen + 4;
    // Luminous rising vertical shimmer line (水映引丝) from water reflection up to pulsing chime
    if (c.echoGlow > 0.03) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createLinearGradient(0, horizonY - eaveY + 38, 0, bellY + 22);
      sg.addColorStop(0, `rgba(186, 234, 255, ${(c.echoGlow * 0.55).toFixed(3)})`);
      sg.addColorStop(0.55, `rgba(255, 232, 168, ${(c.echoGlow * 0.65).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, horizonY - eaveY + 38);
      ctx.lineTo(0, bellY + 22);
      ctx.stroke();
      ctx.restore();
    }

    if (glow > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg = ctx.createRadialGradient(0, bellY + 2, 1, 0, bellY + 2, 20);
      bg.addColorStop(0, `rgba(255, 242, 186, ${(glow * 0.85).toFixed(3)})`);
      bg.addColorStop(0.5, `rgba(148, 220, 255, ${(glow * 0.38).toFixed(3)})`);
      bg.addColorStop(1, 'rgba(148, 220, 255, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, bellY + 2, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = `rgba(186, 230, 253, ${(0.40 + glow * 0.38).toFixed(3)})`;
    ctx.strokeStyle = `rgba(232, 246, 255, ${(0.76 + glow * 0.24).toFixed(3)})`;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, bellY, 5.2, Math.PI, 0);
    ctx.lineTo(5.2, bellY + 2.4);
    ctx.quadraticCurveTo(0, bellY + 4.0, -5.2, bellY + 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.rotate(c.angle * 0.55 + Math.sin(time * 2.6 + i) * 0.06);
    ctx.strokeStyle = 'rgba(220, 232, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(0, bellY + 2);
    ctx.lineTo(0, bellY + 7);
    ctx.stroke();

    const tanGrad = ctx.createLinearGradient(0, bellY + 7, 0, bellY + 21.5);
    if (i === 1 || i === 3 || i === 2) {
      tanGrad.addColorStop(0, `rgba(255, 248, 224, ${(0.92 + glow * 0.08).toFixed(3)})`);
      tanGrad.addColorStop(0.55, 'rgba(254, 232, 174, 0.84)');
      tanGrad.addColorStop(1, 'rgba(255, 212, 146, 0.48)');
    } else {
      tanGrad.addColorStop(0, `rgba(232, 244, 255, ${(0.88 + glow * 0.12).toFixed(3)})`);
      tanGrad.addColorStop(0.55, 'rgba(196, 226, 255, 0.78)');
      tanGrad.addColorStop(1, 'rgba(168, 206, 252, 0.44)');
    }
    ctx.fillStyle = tanGrad;
    ctx.beginPath();
    ctx.moveTo(-2.3, bellY + 7);
    ctx.lineTo(2.3, bellY + 7);
    ctx.lineTo(2.8, bellY + 21);
    ctx.lineTo(-1.9, bellY + 21.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 252, 240, 0.32)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-2.2, bellY + 7.2);
    ctx.lineTo(-1.8, bellY + 21);
    ctx.stroke();

    ctx.restore();
  }

  // Sculptural stone-step lanterns (石灯笼) on right bank
  const stepLit = clamp(s3.step / 3 + s3.lanternLit, 0, 1);
  for (let k = 0; k < 3; k++) {
    const lx = centerX + focalW * (0.24 + k * 0.08);
    const ly = horizonY - 8 - k * 6;
    const isLit = k < s3.step || s3.lanternLit > 0.5;

    // Stepped plinth base
    ctx.fillStyle = '#182248';
    ctx.fillRect(lx - 5.2, ly + 4.5, 5.2, 2.5);
    ctx.fillRect(lx - 3.8, ly + 2.5, 3.8, 2.0);
    ctx.fillStyle = '#080c1c';
    ctx.fillRect(lx, ly + 4.5, 5.2, 2.5);
    ctx.fillRect(lx, ly + 2.5, 3.8, 2.0);

    // Split-lit stone pillar shaft
    ctx.fillStyle = '#1a254e';
    ctx.fillRect(lx - 2.3, ly - 3, 2.3, 5.5);
    ctx.fillStyle = '#080c1c';
    ctx.fillRect(lx, ly - 3, 2.3, 5.5);

    // Firebox chamber
    ctx.fillStyle = '#0c1126';
    ctx.fillRect(lx - 3.2, ly - 7.8, 6.4, 4.8);

    // Pyramidal stone roof cap (笠) + finial
    ctx.fillStyle = '#1e2956';
    ctx.beginPath();
    ctx.moveTo(lx - 6.0, ly - 7.5);
    ctx.lineTo(lx, ly - 12.2);
    ctx.lineTo(lx, ly - 7.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090e22';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 12.2);
    ctx.lineTo(lx + 6.0, ly - 7.5);
    ctx.lineTo(lx, ly - 7.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(182, 214, 255, 0.28)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(lx - 6.0, ly - 7.5);
    ctx.lineTo(lx, ly - 12.2);
    ctx.stroke();

    if (isLit) {
      const lanternBreath = 0.92 + 0.08 * Math.cos((state.pulse?.beatPhase ?? 0) * Math.PI * 2);
      const lg = ctx.createRadialGradient(lx, ly - 5.4, 0, lx, ly - 5.4, 22 * lanternBreath);
      lg.addColorStop(0, 'rgba(255, 242, 198, 0.94)');
      lg.addColorStop(0.38, 'rgba(255, 182, 92, 0.48)');
      lg.addColorStop(0.72, 'rgba(255, 138, 62, 0.16)');
      lg.addColorStop(1, 'rgba(255, 120, 50, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly - 5.4, 22 * lanternBreath, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 236, 182, 0.94)';
      ctx.fillRect(lx - 1.9, ly - 7.0, 3.8, 3.4);
    } else if (stepLit > 0) {
      ctx.fillStyle = 'rgba(255, 152, 82, 0.25)';
      ctx.fillRect(lx - 1.5, ly - 6.2, 3.0, 2.0);
    }
  }

  ctx.restore();
}

function landRenderScene4YataiStalls(ctx, landscape, state) {
  const { layout, time } = state;
  const { horizonY, centerX, focalW } = layout;
  const tr = stateGetSceneStageTransform(state, 4);
  if (tr.alpha <= 0.01) return;
  const lockPulse = state.sceneLockPulse || 0;

  ctx.save();
  ctx.globalAlpha = tr.alpha;
  landApplyStageTransform(ctx, tr, centerX, horizonY);

  // 3 Receding 1-Point Perspective Z-Pairs of Yatai Stalls & Warm Lantern Arches
  const zPairs = [
    { offset: focalW * 0.13, scale: 0.44, elev: 7, spreadMul: 0.35, alpha: 0.62 },
    { offset: focalW * 0.25, scale: 0.68, elev: 4, spreadMul: 0.65, alpha: 0.82 },
    { offset: focalW * 0.38, scale: 1.0, elev: 0, spreadMul: 1.0, alpha: 1.0 },
  ];

  for (let p = 0; p < zPairs.length; p++) {
    const zp = zPairs[p];
    const baseY = horizonY - zp.elev;
    for (let side = -1; side <= 1; side += 2) {
      const sx = centerX + side * (zp.offset + tr.partSpread * zp.spreadMul);
      const sw = 24 * zp.scale;
      const sh = 32 * zp.scale;
      const innerDir = -side;
      const innerEdge = sx + innerDir * sw;
      const outerEdge = sx - innerDir * sw;
      const roofPeakY = baseY - sh - 11 * zp.scale;

      ctx.save();
      ctx.globalAlpha = tr.alpha * zp.alpha;

      // Deep cool outer wall
      ctx.fillStyle = '#080c20';
      ctx.beginPath();
      ctx.moveTo(sx, baseY - sh);
      ctx.lineTo(outerEdge, baseY - sh);
      ctx.lineTo(outerEdge, baseY + 4);
      ctx.lineTo(sx, baseY + 4);
      ctx.closePath();
      ctx.fill();

      // Warm lantern-bounced inner corridor facade (#1e234a -> #2c2648)
      const innerGrad = ctx.createLinearGradient(sx, baseY - sh, innerEdge, baseY + 4);
      innerGrad.addColorStop(0, '#1e234a');
      innerGrad.addColorStop(1, '#2c2648');
      ctx.fillStyle = innerGrad;
      ctx.beginPath();
      ctx.moveTo(sx, baseY - sh);
      ctx.lineTo(innerEdge, baseY - sh);
      ctx.lineTo(innerEdge, baseY + 4);
      ctx.lineTo(sx, baseY + 4);
      ctx.closePath();
      ctx.fill();

      // Minimalist awning bar across inner corridor facade
      const awningY = baseY - sh * 0.64;
      ctx.fillStyle = '#121836';
      ctx.beginPath();
      ctx.moveTo(sx, awningY);
      ctx.lineTo(innerEdge + innerDir * 3 * zp.scale, awningY + 3.2 * zp.scale);
      ctx.lineTo(innerEdge + innerDir * 2.5 * zp.scale, awningY + 5.6 * zp.scale);
      ctx.lineTo(sx, awningY + 2.4 * zp.scale);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 198, 126, 0.34)';
      ctx.lineWidth = Math.max(0.65, 0.95 * zp.scale);
      ctx.beginPath();
      ctx.moveTo(sx, awningY + 2.4 * zp.scale);
      ctx.lineTo(innerEdge + innerDir * 2.5 * zp.scale, awningY + 5.6 * zp.scale);
      ctx.stroke();

      // Split-tone pitched roof: lit inner slope + shaded outer slope
      ctx.fillStyle = '#1f2854';
      ctx.beginPath();
      ctx.moveTo(sx, roofPeakY);
      ctx.lineTo(innerEdge + innerDir * sw * 0.18, baseY - sh);
      ctx.lineTo(sx, baseY - sh);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#080c20';
      ctx.beginPath();
      ctx.moveTo(sx, roofPeakY);
      ctx.lineTo(sx, baseY - sh);
      ctx.lineTo(outerEdge - innerDir * sw * 0.18, baseY - sh);
      ctx.closePath();
      ctx.fill();

      // Crisp warm eave edge on inner roof slope
      ctx.strokeStyle = `rgba(255, 208, 146, ${(0.36 + lockPulse * 0.24).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.7, 1.0 * zp.scale);
      ctx.beginPath();
      ctx.moveTo(sx, roofPeakY);
      ctx.lineTo(innerEdge + innerDir * sw * 0.18, baseY - sh);
      ctx.stroke();

      const sg = ctx.createRadialGradient(sx, baseY - sh * 0.52, 1, sx, baseY - sh * 0.52, 24 * zp.scale);
      sg.addColorStop(0, `rgba(255, 206, 134, ${(0.52 * zp.alpha).toFixed(3)})`);
      sg.addColorStop(0.6, `rgba(255, 138, 72, ${(0.20 * zp.alpha).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 120, 50, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, baseY - sh * 0.52, 24 * zp.scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Warm layered dusk-amber fog haze between receding stall pairs
    const hazeR = zp.offset * 1.15;
    const hazeGrad = ctx.createRadialGradient(centerX, baseY - 12 * zp.scale, 2, centerX, baseY - 12 * zp.scale, hazeR);
    hazeGrad.addColorStop(0, `rgba(255, 176, 98, ${(0.085 * zp.alpha).toFixed(3)})`);
    hazeGrad.addColorStop(0.6, `rgba(218, 124, 96, ${(0.038 * zp.alpha).toFixed(3)})`);
    hazeGrad.addColorStop(1, 'rgba(180, 100, 90, 0)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(centerX - hazeR, baseY - 38 * zp.scale, hazeR * 2, 42 * zp.scale);
  }

  // Overhead swinging string of festival paper lanterns (提灯)
  const stringY = horizonY - 50;
  ctx.strokeStyle = 'rgba(26, 32, 64, 0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(centerX - focalW * 0.36, stringY - 6);
  ctx.quadraticCurveTo(centerX, stringY + 11, centerX + focalW * 0.36, stringY - 6);
  ctx.stroke();

  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const lx = lerp(centerX - focalW * 0.34, centerX + focalW * 0.34, t);
    const ly = stringY - 4 + Math.sin(t * Math.PI) * 9;
    const swing = landscape.festivalLanternSwings[i] || 0;
    const pulse = 0.86 + 0.14 * Math.sin(time * 2.4 + i * 1.3);

    ctx.save();
    ctx.translate(lx, ly - 5);
    ctx.rotate(swing);
    const lg = ctx.createRadialGradient(0, 5, 0, 0, 5, 12);
    lg.addColorStop(0, `rgba(255, 224, 152, ${(0.80 * pulse).toFixed(3)})`);
    lg.addColorStop(0.5, `rgba(255, 126, 82, ${(0.34 * pulse).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255, 100, 60, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 5, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 136, 0.92)' : 'rgba(255, 148, 120, 0.90)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 3.0, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate paper-lantern highlight ribs & top/bottom lacquer caps
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.42)';
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(-2.6, 3.6);
    ctx.quadraticCurveTo(0, 4.2, 2.6, 3.6);
    ctx.moveTo(-2.7, 6.2);
    ctx.quadraticCurveTo(0, 6.8, 2.7, 6.2);
    ctx.stroke();

    ctx.fillStyle = '#121632';
    ctx.fillRect(-1.5, 0.6, 3.0, 0.9);
    ctx.fillRect(-1.3, 8.6, 2.6, 0.8);
    ctx.restore();
  }

  ctx.restore();
}

function landRenderHazyBridgeSilhouettes(ctx, state, shiftX) {
  const { layout, time, lighting, puzzles, pulse } = state;
  const s6 = puzzles.s6;
  const s7 = puzzles.s7;
  const presence = clamp(s6.silPresence, 0, 1);
  if (presence <= 0.01) return;

  const approach = clamp(s6.silCloseness, 0, 1);
  const walkAct = clamp(Math.abs(s6.silVel) / 0.14, 0, 1);
  const halfSpan = (layout.bridgeRight - layout.bridgeLeft) * 0.34;
  const minGap = clamp(layout.focalW * 0.025, 8.5, 12.5);

  const leftX = lerp(layout.centerX - halfSpan, layout.centerX - minGap, approach);
  const rightX = lerp(layout.centerX + halfSpan, layout.centerX + minGap, approach);
  const scale = clamp(layout.focalW / 390, 0.85, 1.22);

  const bobL = Math.abs(Math.sin(s6.walkPhase)) * 2.4 * walkAct;
  const bobR = Math.abs(Math.sin(s6.walkPhase + 1.1)) * 2.4 * walkAct;
  const nodTimer = clamp(state.eggs?.s6NodTimer || 0, 0, 1);
  const nodCurve = nodTimer > 0.01 ? Math.sin(nodTimer * Math.PI) : 0;

  landDrawSoftMistFigure(ctx, {
    x: leftX,
    screenX: leftX + shiftX,
    footY: getBridgeCurveY(layout, leftX) - 2 - bobL,
    height: 43 * scale,
    presence,
    breeze: Math.sin(time * 1.45) + s6.breezeImpulse * 0.9,
    leanDir: 1,
    closeness: approach,
    walkAct,
    nod: nodCurve,
    auraColor: [255, 204, 132],
    hasLantern: true,
    time,
    lighting,
    viewW: layout.w,
  });

  landDrawSoftMistFigure(ctx, {
    x: rightX,
    screenX: rightX + shiftX,
    footY: getBridgeCurveY(layout, rightX) - 2 - bobR,
    height: 40.5 * scale,
    presence,
    breeze: Math.sin(time * 1.45 + 0.9) + s6.breezeImpulse * 0.9,
    leanDir: -1,
    closeness: approach,
    walkAct,
    nod: nodCurve,
    auraColor: [186, 224, 255],
    hasLantern: false,
    time,
    lighting,
    viewW: layout.w,
  });

  if (nodCurve > 0.01) {
    const midX = (leftX + rightX) * 0.5;
    const midY = getBridgeCurveY(layout, midX) - 34 * scale - nodCurve * 12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ng = ctx.createRadialGradient(midX, midY, 1, midX, midY, 34 * scale);
    ng.addColorStop(0, `rgba(255, 240, 198, ${(0.52 * nodCurve * presence).toFixed(3)})`);
    ng.addColorStop(0.5, `rgba(255, 192, 162, ${(0.28 * nodCurve * presence).toFixed(3)})`);
    ng.addColorStop(1, 'rgba(186, 224, 255, 0)');
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(midX, midY, 34 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(255, 232, 182, ${(0.45 * nodCurve * presence).toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(midX - 5 * scale, midY, 9 * scale * (0.7 + 0.3 * nodCurve), 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(186, 226, 255, ${(0.42 * nodCurve * presence).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(midX + 5 * scale, midY, 9 * scale * (0.7 + 0.3 * nodCurve), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const haloA = Math.max(s7.haloAlpha, state.ritual.haloAlpha) * smoothstep(0.82, 1.0, approach);
  if (haloA > 0.01) {
    const beatBreath = 0.92 + 0.08 * Math.cos((pulse?.beatPhase ?? 0) * Math.PI * 2);
    const unionA = clamp(haloA * presence * 0.48 * beatBreath + lighting.sky.i * 0.14, 0, 0.68);
    const midX = (leftX + rightX) * 0.5;
    const midY = getBridgeCurveY(layout, midX) - 27 * scale;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ug = ctx.createRadialGradient(midX, midY, 1, midX, midY, 42 * scale);
    ug.addColorStop(0, `rgba(255, 240, 202, ${unionA.toFixed(3)})`);
    ug.addColorStop(0.48, `rgba(255, 182, 128, ${(unionA * 0.46).toFixed(3)})`);
    ug.addColorStop(1, 'rgba(180, 160, 255, 0)');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.arc(midX, midY, 42 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function landDrawSoftMistFigure(ctx, opts) {
  const {
    x,
    screenX,
    footY,
    height,
    presence,
    breeze,
    leanDir,
    closeness,
    walkAct,
    nod,
    auraColor,
    hasLantern,
    time,
    lighting,
    viewW,
  } = opts;
  const [ar, ag, ab] = auraColor;
  const nodAmt = nod || 0;
  const headY = footY - height + nodAmt * 2.2;
  const lean = leanDir * (closeness * 2.1 + walkAct * 1.8 + nodAmt * 4.8);
  const sway = breeze * (3.4 + walkAct * 1.4);

  ctx.save();

  // Softer ethereal light trail behind walking reuniting silhouettes
  if (walkAct > 0.04 || closeness > 0.15) {
    const trailDir = -leanDir;
    const trailLen = (14 + 18 * walkAct) * (height / 42);
    const trailY = footY - height * 0.46;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createLinearGradient(x + lean, trailY, x + lean + trailDir * trailLen, trailY + 6);
    tg.addColorStop(0, `rgba(${ar},${ag},${ab},${(presence * (0.14 + walkAct * 0.18)).toFixed(3)})`);
    tg.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
    ctx.strokeStyle = tg;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + lean, trailY);
    ctx.quadraticCurveTo(x + lean + trailDir * trailLen * 0.5, trailY + sway * 0.35 + 2, x + lean + trailDir * trailLen, trailY + 5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.globalCompositeOperation = 'lighter';
  const haloR = height * 0.85;
  const archBoost = lighting.arch.i * 0.16;
  const hg = ctx.createRadialGradient(
    x + lean,
    footY - height * 0.58,
    2,
    x + lean,
    footY - height * 0.58,
    haloR
  );
  hg.addColorStop(0, `rgba(${ar},${ag},${ab},${(presence * (0.32 + archBoost)).toFixed(3)})`);
  hg.addColorStop(0.55, `rgba(${ar},${ag},${ab},${(presence * 0.12).toFixed(3)})`);
  hg.addColorStop(1, `rgba(${ar},${ag},${ab},0)`);
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(x + lean, footY - height * 0.58, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';
  const bodyGrad = ctx.createLinearGradient(x, headY - 4, x, footY);
  bodyGrad.addColorStop(0, `rgba(28, 32, 66, ${(presence * 0.84).toFixed(3)})`);
  bodyGrad.addColorStop(0.65, `rgba(18, 22, 48, ${(presence * 0.74).toFixed(3)})`);
  bodyGrad.addColorStop(1, `rgba(14, 17, 38, ${(presence * 0.16).toFixed(3)})`);
  ctx.fillStyle = bodyGrad;

  ctx.beginPath();
  ctx.arc(x + lean, headY + height * 0.13, height * 0.125, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(x + lean - height * 0.11, headY + height * 0.22);
  ctx.quadraticCurveTo(
    x - height * 0.24 + sway * 0.4,
    footY - height * 0.34,
    x - height * 0.22 + sway,
    footY
  );
  ctx.lineTo(x + height * 0.20 + sway * 0.7, footY);
  ctx.quadraticCurveTo(
    x + height * 0.22 + lean * 0.5,
    footY - height * 0.38,
    x + lean + height * 0.11,
    headY + height * 0.22
  );
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(presence * (0.44 + archBoost * 0.6)).toFixed(3)})`;
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.arc(x + lean, headY + height * 0.13, height * 0.125, -Math.PI * 0.85, Math.PI * 0.25);
  ctx.stroke();

  const skyL = lighting.sky;
  if (skyL.i > 0.02) {
    const burstX = skyL.nx * viewW;
    const dx = burstX - screenX;
    const distFalloff = clamp(1 - Math.abs(dx) / Math.max(260, viewW * 0.75), 0.22, 1.0);
    const rimA = clamp(presence * skyL.i * distFalloff * 0.62, 0, 0.56);
    const rr = Math.round(skyL.r);
    const rg = Math.round(skyL.g);
    const rb = Math.round(skyL.b);
    const side = dx >= 0 ? 1 : -1;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const rimCenterX = x + lean + side * height * 0.14;
    const rimCenterY = footY - height * 0.56;
    const rgGlow = ctx.createRadialGradient(rimCenterX, rimCenterY, 1, rimCenterX, rimCenterY, height * 0.68);
    rgGlow.addColorStop(0, `rgba(${rr},${rg},${rb},${(rimA * 0.34).toFixed(3)})`);
    rgGlow.addColorStop(0.55, `rgba(${rr},${rg},${rb},${(rimA * 0.14).toFixed(3)})`);
    rgGlow.addColorStop(1, `rgba(${rr},${rg},${rb},0)`);
    ctx.fillStyle = rgGlow;
    ctx.beginPath();
    ctx.arc(rimCenterX, rimCenterY, height * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(${rr},${rg},${rb},${rimA.toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    if (side > 0) {
      ctx.arc(x + lean, headY + height * 0.13, height * 0.13, -Math.PI * 0.45, Math.PI * 0.35);
    } else {
      ctx.arc(x + lean, headY + height * 0.13, height * 0.13, Math.PI * 0.65, Math.PI * 1.45);
    }
    ctx.stroke();

    ctx.beginPath();
    if (side > 0) {
      ctx.moveTo(x + lean + height * 0.11, headY + height * 0.22);
      ctx.quadraticCurveTo(
        x + height * 0.22 + lean * 0.5,
        footY - height * 0.38,
        x + height * 0.20 + sway * 0.7,
        footY - 2
      );
    } else {
      ctx.moveTo(x + lean - height * 0.11, headY + height * 0.22);
      ctx.quadraticCurveTo(
        x - height * 0.24 + sway * 0.4,
        footY - height * 0.34,
        x - height * 0.22 + sway,
        footY - 2
      );
    }
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(presence * 0.38).toFixed(3)})`;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(x + lean, headY + height * 0.25);
  ctx.quadraticCurveTo(
    x - leanDir * 8 + sway * 1.6,
    headY + height * 0.36,
    x - leanDir * 14 + sway * 2.6,
    headY + height * 0.48 + Math.cos(time * 2.1) * 2
  );
  ctx.stroke();

  if (hasLantern) {
    const lx = x + leanDir * (height * 0.18) + sway * 0.38;
    const ly = footY - height * 0.44;
    ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 15);
    lg.addColorStop(0, `rgba(255, 244, 204, ${(presence * 0.92).toFixed(3)})`);
    lg.addColorStop(0.4, `rgba(255, 174, 82, ${(presence * 0.55).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255, 130, 50, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, ly, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function landRenderCountryArchBridge(ctx, landscape, state, shiftX) {
  const { layout, harmony, time, lighting, puzzles } = state;
  const { w, horizonY, centerX, bridgeLeft, bridgeRight, archHeight, archRadiusX } = layout;
  const archLight = lighting.arch.i;
  const skyLight = lighting.sky;
  const s6 = puzzles.s6;
  const lockPulse = state.sceneLockPulse || 0;

  ctx.save();

  const edgePad = 140;
  ctx.fillStyle = '#090d20';
  ctx.beginPath();
  ctx.moveTo(-edgePad, horizonY - 12);
  ctx.quadraticCurveTo(bridgeLeft * 0.55, horizonY - 9, bridgeLeft + 10, horizonY + 2);
  ctx.lineTo(-edgePad, horizonY + 14);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w + edgePad, horizonY - 13);
  ctx.quadraticCurveTo(lerp(bridgeRight, w, 0.45), horizonY - 9, bridgeRight - 10, horizonY + 2);
  ctx.lineTo(w + edgePad, horizonY + 14);
  ctx.closePath();
  ctx.fill();

  if (archLight > 0.015) {
    const glowCenterX = lerp(centerX, lighting.arch.nx * w - shiftX, 0.35);
    const mistR = archRadiusX * 1.15;
    const mistA = clamp(archLight * 0.15, 0, 0.16);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const mistWash = ctx.createRadialGradient(
      centerX,
      horizonY - archHeight * 0.18,
      2,
      centerX,
      horizonY - archHeight * 0.18,
      mistR
    );
    mistWash.addColorStop(0, `rgba(255, 198, 118, ${mistA.toFixed(3)})`);
    mistWash.addColorStop(0.55, `rgba(255, 152, 74, ${(mistA * 0.4).toFixed(3)})`);
    mistWash.addColorStop(1, 'rgba(255, 130, 50, 0)');
    ctx.fillStyle = mistWash;
    ctx.fillRect(centerX - mistR - 12, horizonY - mistR - 12, (mistR + 12) * 2, mistR + 24);

    ctx.beginPath();
    ctx.moveTo(centerX + archRadiusX, horizonY + 4);
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI;
      const ax = centerX + Math.cos(a) * archRadiusX;
      const ay = horizonY + 2 - Math.sin(a) * (archHeight * 0.76);
      ctx.lineTo(ax, ay);
    }
    ctx.closePath();
    ctx.clip();

    const archGlow = ctx.createRadialGradient(
      glowCenterX,
      horizonY - archHeight * 0.10,
      3,
      centerX,
      horizonY - archHeight * 0.22,
      archRadiusX * 1.05
    );
    const innerA = clamp(archLight * 0.54, 0, 0.66);
    archGlow.addColorStop(0, `rgba(255, 218, 142, ${innerA.toFixed(3)})`);
    archGlow.addColorStop(0.54, `rgba(255, 166, 82, ${(innerA * 0.48).toFixed(3)})`);
    archGlow.addColorStop(1, 'rgba(255, 130, 50, 0)');
    ctx.fillStyle = archGlow;
    ctx.fillRect(centerX - archRadiusX - 8, horizonY - archHeight - 8, archRadiusX * 2 + 16, archHeight + 16);
    ctx.restore();
  }

  const spanSteps = 44;
  const bridgeGrad = ctx.createLinearGradient(0, horizonY - archHeight, 0, horizonY + 5);
  bridgeGrad.addColorStop(0, '#1a244c');
  bridgeGrad.addColorStop(1, '#0b1026');
  ctx.fillStyle = bridgeGrad;
  ctx.beginPath();
  for (let i = 0; i <= spanSteps; i++) {
    const t = i / spanSteps;
    const x = lerp(bridgeLeft, bridgeRight, t);
    const y = getBridgeCurveY(layout, x);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineTo(bridgeRight, horizonY + 5);
  const innerRight = centerX + archRadiusX;
  const innerLeft = centerX - archRadiusX;
  ctx.lineTo(innerRight, horizonY + 5);
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    const ax = centerX + Math.cos(a) * archRadiusX;
    const ay = horizonY + 2 - Math.sin(a) * (archHeight * 0.76);
    ctx.lineTo(ax, ay);
  }
  ctx.lineTo(innerLeft, horizonY + 5);
  ctx.lineTo(bridgeLeft, horizonY + 5);
  ctx.closePath();
  ctx.fill();

  // 13 radial voussoir arch masonry blocks (central keystone at index 6) clipped inside bridge body
  ctx.save();
  ctx.clip();
  const voussoirCount = 13;
  const archRy = archHeight * 0.76;
  const baseBlockThick = clamp(archHeight * 0.135, 6.5, 10.5);
  for (let k = 0; k < voussoirCount; k++) {
    const a0 = (k / voussoirCount) * Math.PI;
    const a1 = ((k + 1) / voussoirCount) * Math.PI;
    const isKeystone = k === 6;
    const thick = isKeystone ? baseBlockThick * 1.32 : baseBlockThick;
    const ix0 = centerX + Math.cos(a0) * archRadiusX;
    const iy0 = horizonY + 2 - Math.sin(a0) * archRy;
    const ix1 = centerX + Math.cos(a1) * archRadiusX;
    const iy1 = horizonY + 2 - Math.sin(a1) * archRy;
    const ox0 = centerX + Math.cos(a0) * (archRadiusX + thick);
    const oy0 = horizonY + 2 - Math.sin(a0) * (archRy + thick);
    const ox1 = centerX + Math.cos(a1) * (archRadiusX + thick);
    const oy1 = horizonY + 2 - Math.sin(a1) * (archRy + thick);

    ctx.fillStyle = isKeystone ? '#243266' : k % 2 === 0 ? '#1f2a58' : '#131b3d';
    ctx.beginPath();
    ctx.moveTo(ix0, iy0);
    ctx.lineTo(ix1, iy1);
    ctx.lineTo(ox1, oy1);
    ctx.lineTo(ox0, oy0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isKeystone
      ? `rgba(255, 224, 162, ${(0.24 + archLight * 0.42 + lockPulse * 0.34).toFixed(3)})`
      : 'rgba(8, 12, 28, 0.72)';
    ctx.lineWidth = isKeystone ? 1.0 : 0.8;
    ctx.stroke();

    // Warm amber firelight bounce washing across radial voussoirs when lanterns pass beneath the arch
    if (archLight > 0.02) {
      const midAngle = (a0 + a1) * 0.5;
      const vx = centerX + Math.cos(midAngle) * archRadiusX;
      const lanternX = lerp(centerX, lighting.arch.nx * w - shiftX, 0.35);
      const prox = clamp(1 - Math.abs(vx - lanternX) / Math.max(40, archRadiusX * 1.15), 0.15, 1);
      const bounceA = clamp(archLight * prox * (isKeystone ? 0.58 : 0.40), 0, 0.62);
      ctx.strokeStyle = `rgba(255, 198, 118, ${bounceA.toFixed(3)})`;
      ctx.lineWidth = isKeystone ? 1.5 : 1.15;
      ctx.beginPath();
      ctx.moveTo(ix0, iy0);
      ctx.lineTo(ix1, iy1);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Shadowed inner-arch soffit crescent
  ctx.fillStyle = 'rgba(5, 8, 22, 0.65)';
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    const ax = centerX + Math.cos(a) * archRadiusX;
    const ay = horizonY + 2 - Math.sin(a) * (archHeight * 0.76);
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
  }
  for (let i = 32; i >= 0; i--) {
    const a = (i / 32) * Math.PI;
    const ax = centerX + Math.cos(a) * Math.max(8, archRadiusX - 3.6);
    const ay = horizonY + 2 - Math.sin(a) * Math.max(6, archHeight * 0.76 - 4.8);
    ctx.lineTo(ax, ay);
  }
  ctx.closePath();
  ctx.fill();

  // Crisp stone-deck coping line
  ctx.strokeStyle = lockPulse > 0.02
    ? `rgba(232, 238, 255, ${(0.28 + lockPulse * 0.24).toFixed(3)})`
    : 'rgba(198, 220, 255, 0.28)';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  for (let i = 0; i <= spanSteps; i++) {
    const t = i / spanSteps;
    const x = lerp(bridgeLeft, bridgeRight, t);
    const y = getBridgeCurveY(layout, x);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const baseRingA = clamp(0.11 + archLight * 0.68, 0.11, 0.85);
  ctx.strokeStyle = `rgba(255, 206, 136, ${baseRingA.toFixed(3)})`;
  ctx.lineWidth = 1.25 + archLight * 0.9;
  ctx.beginPath();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI;
    const ax = centerX + Math.cos(a) * archRadiusX;
    const ay = horizonY + 2 - Math.sin(a) * (archHeight * 0.76);
    if (i === 0) ctx.moveTo(ax, ay);
    else ctx.lineTo(ax, ay);
  }
  ctx.stroke();

  if (skyLight.i > 0.02) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = landMakeBurstRimGradient(ctx, w, skyLight, clamp(skyLight.i * 0.55, 0, 0.75));
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * Math.PI;
      const ax = centerX + Math.cos(a) * archRadiusX;
      const ay = horizonY + 2 - Math.sin(a) * (archHeight * 0.76);
      if (i === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.stroke();
    ctx.restore();
  }

  const postCount = 10;
  const railHeight = 10.5;
  ctx.strokeStyle = 'rgba(24, 30, 62, 0.95)';
  ctx.lineWidth = 2.0;
  for (let i = 0; i <= postCount; i++) {
    const t = i / postCount;
    const px = lerp(bridgeLeft + 14, bridgeRight - 14, t);
    const py = getBridgeCurveY(layout, px);
    ctx.beginPath();
    ctx.moveTo(px, py + 1);
    ctx.lineTo(px, py - railHeight);
    ctx.stroke();
  }

  ctx.strokeStyle = `rgba(168, 186, 232, ${(0.22 + 0.22 * smoothstep(0.2, 0.9, harmony)).toFixed(3)})`;
  ctx.lineWidth = 1.35;
  ctx.beginPath();
  for (let i = 0; i <= spanSteps; i++) {
    const t = i / spanSteps;
    const x = lerp(bridgeLeft + 10, bridgeRight - 10, t);
    const y = getBridgeCurveY(layout, x) - railHeight;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Subtle moonlight sheen on top parapet coping
  const railSheen = ctx.createLinearGradient(bridgeLeft + 10, 0, bridgeRight - 10, 0);
  railSheen.addColorStop(0, 'rgba(210, 230, 255, 0)');
  railSheen.addColorStop(0.5, `rgba(226, 240, 255, ${(0.24 + lockPulse * 0.22).toFixed(3)})`);
  railSheen.addColorStop(1, 'rgba(210, 230, 255, 0)');
  ctx.strokeStyle = railSheen;
  ctx.lineWidth = 0.95;
  ctx.beginPath();
  for (let i = 0; i <= spanSteps; i++) {
    const t = i / spanSteps;
    const x = lerp(bridgeLeft + 10, bridgeRight - 10, t);
    const y = getBridgeCurveY(layout, x) - railHeight - 0.5;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (skyLight.i > 0.015) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = landMakeBurstRimGradient(ctx, w, skyLight, clamp(skyLight.i * 0.78, 0, 0.92));
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    for (let i = 0; i <= spanSteps; i++) {
      const t = i / spanSteps;
      const x = lerp(bridgeLeft + 10, bridgeRight - 10, t);
      const y = getBridgeCurveY(layout, x) - railHeight - 0.4;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  const lanternPosts = [0.13, 0.27, 0.41, 0.59, 0.73, 0.87];
  for (let idx = 0; idx < lanternPosts.length; idx++) {
    const lx = lerp(bridgeLeft, bridgeRight, lanternPosts[idx]);
    const deckY = getBridgeCurveY(layout, lx);
    const ly = deckY - railHeight - 5.2;
    const kindled = clamp(s6.postGlow[idx] || 0, 0, 1);

    ctx.strokeStyle = 'rgba(20, 26, 54, 0.96)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(lx, deckY - railHeight);
    ctx.lineTo(lx, ly + 2.5);
    ctx.stroke();

    // Lit-edge on lantern pillar
    ctx.strokeStyle = kindled > 0.05
      ? `rgba(255, 222, 166, ${(0.28 + 0.35 * kindled).toFixed(3)})`
      : `rgba(182, 212, 255, ${(0.22 + lockPulse * 0.18).toFixed(3)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(lx - 0.85, deckY - railHeight);
    ctx.lineTo(lx - 0.85, ly + 2.5);
    ctx.stroke();

    if (kindled > 0.02) {
      const flicker = 0.88 + 0.12 * Math.sin(time * 3.2 + idx * 1.9);
      const glowR = (10 + 14 * kindled) * flicker;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, glowR);
      lg.addColorStop(0, `rgba(255, 242, 198, ${(0.88 * kindled * flicker).toFixed(3)})`);
      lg.addColorStop(0.42, `rgba(255, 168, 78, ${(0.48 * kindled * flicker).toFixed(3)})`);
      lg.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Stepped stone lantern base collar
    ctx.fillStyle = '#141c3e';
    ctx.fillRect(lx - 3.1, ly + 2.4, 6.2, 1.3);

    ctx.fillStyle = 'rgba(18, 22, 44, 0.92)';
    ctx.fillRect(lx - 2.6, ly - 3.6, 5.2, 6.2);

    // Chamfered stone lantern cap (笠)
    ctx.fillStyle = '#1f2a58';
    ctx.beginPath();
    ctx.moveTo(lx - 4.4, ly - 3.6);
    ctx.lineTo(lx - 1.6, ly - 6.0);
    ctx.lineTo(lx, ly - 6.6);
    ctx.lineTo(lx, ly - 3.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#090e22';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 6.6);
    ctx.lineTo(lx + 1.6, ly - 6.0);
    ctx.lineTo(lx + 4.4, ly - 3.6);
    ctx.lineTo(lx, ly - 3.6);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(196, 222, 255, 0.30)';
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(lx - 4.4, ly - 3.6);
    ctx.lineTo(lx - 1.6, ly - 6.0);
    ctx.lineTo(lx, ly - 6.6);
    ctx.stroke();

    if (kindled > 0.05) {
      ctx.fillStyle = `rgba(255, 236, 190, ${(0.28 + 0.68 * kindled).toFixed(3)})`;
      ctx.fillRect(lx - 2.0, ly - 2.8, 4.0, 4.8);
    } else {
      const emberBreath = 0.16 + 0.08 * Math.sin(time * 2.1 + idx);
      ctx.fillStyle = `rgba(255, 152, 82, ${emberBreath.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(lx, ly + 0.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const postX = centerX - layout.focalW * 0.28;
  const postBaseY = getBridgeCurveY(layout, postX);
  ctx.strokeStyle = '#0d132b';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(postX, postBaseY);
  ctx.lineTo(postX, postBaseY - 46);
  ctx.moveTo(postX - 5, postBaseY - 43);
  ctx.lineTo(postX + 16, postBaseY - 45);
  ctx.stroke();

  const chimeOriginX = postX + 13;
  const chimeOriginY = postBaseY - 44;
  ctx.save();
  ctx.translate(chimeOriginX, chimeOriginY);
  ctx.rotate(landscape.chimeAngle);

  ctx.strokeStyle = 'rgba(220, 232, 255, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 7);
  ctx.stroke();

  const chimeRimBoost = clamp(skyLight.i * 0.35, 0, 0.3);
  ctx.fillStyle = `rgba(186, 230, 253, ${(0.42 + chimeRimBoost).toFixed(3)})`;
  ctx.strokeStyle = `rgba(232, 246, 255, ${(0.78 + chimeRimBoost * 0.6).toFixed(3)})`;
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.arc(0, 10.5, 4.3, Math.PI, 0);
  ctx.lineTo(4.3, 12.5);
  ctx.quadraticCurveTo(0, 13.8, -4.3, 12.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.rotate(landscape.chimeAngle * 0.55 + Math.sin(time * 2.8) * 0.08);
  ctx.strokeStyle = 'rgba(220, 232, 255, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.lineTo(0, 17);
  ctx.stroke();

  ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-2.1, 17);
  ctx.lineTo(2.1, 17);
  ctx.lineTo(2.7, 29);
  ctx.lineTo(-1.7, 29.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
