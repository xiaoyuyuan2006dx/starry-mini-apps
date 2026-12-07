// Master scene compositor, real-time scene lighting solver, fingertip light ribbon,
// and responsive layout manager (Portrait mobile + Panoramic PAD/PC)

import {
  clamp,
  lerp,
  smoothstep,
  stateGetSceneHorizonRatio,
  stateGetSceneStageTransform,
  stateProjectStagePoint,
} from './state.js';
import { renderSky, renderSparklersOverlay } from './sky.js';
import {
  renderLandscapeAboveWater,
  getBridgeCurveY,
  landGetScene3ChimePos,
} from './landscape.js';
import { renderRiverReflectionAndSurface, renderFirefliesAndReeds } from './water.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const skyBuffer = document.createElement('canvas');
  const skyCtx = skyBuffer.getContext('2d', { alpha: false });

  return {
    canvas,
    ctx,
    skyBuffer,
    skyCtx,
  };
}

export function resizeRenderer(renderer, state) {
  const w = Math.max(280, window.innerWidth || document.documentElement.clientWidth || 390);
  const h = Math.max(360, window.innerHeight || document.documentElement.clientHeight || 844);
  const rawDpr = window.devicePixelRatio || 1;
  // Cap DPR intelligently to guarantee silky 60fps on 2K/3K phones while keeping razor-sharp edges
  const dpr = clamp(rawDpr, 1, state.quality < 0.7 ? 1.5 : 2);

  renderer.canvas.width = Math.round(w * dpr);
  renderer.canvas.height = Math.round(h * dpr);
  renderer.canvas.style.width = `${w}px`;
  renderer.canvas.style.height = `${h}px`;

  const isWide = w > 760;
  const horizonRatio = stateGetSceneHorizonRatio(state.scrollPos ?? 0, isWide);
  const horizonY = h * horizonRatio;

  // Offscreen sky buffer covers up to max scene horizonRatio (0.74 + margin) to avoid per-frame realloc
  renderer.skyBuffer.width = Math.round(w * dpr);
  renderer.skyBuffer.height = Math.max(64, Math.round((h * 0.78 + 14) * dpr));

  // Focal central interaction width keeps bridge & silhouettes comfortably reachable on ultra-wide PC/PAD
  const focalW = isWide ? clamp(Math.min(w * 0.62, h * 0.92), 420, 760) : w;
  const centerX = w * 0.5;
  const bridgeSpan = isWide ? focalW * 0.92 : w * 0.92;
  const bridgeLeft = centerX - bridgeSpan * 0.5;
  const bridgeRight = centerX + bridgeSpan * 0.5;
  const archHeight = clamp(focalW * 0.105, 34, 58);
  const archRadiusX = clamp(bridgeSpan * 0.25, 68, 165);

  Object.assign(state.layout, {
    w,
    h,
    dpr,
    horizonY,
    focalW,
    centerX,
    bridgeLeft,
    bridgeRight,
    archHeight,
    archRadiusX,
    isWide,
  });
}

// Solve global real-time dynamic lighting once per frame (positions are NORMALIZED 0..1)
export function computeSceneLighting(systems, state, dt) {
  const { sky, water } = systems;
  const { layout, lighting, ritual, pointer } = state;
  const w = layout.w || 1;
  const h = layout.h || 1;

  // 1. Sky burst light from active firework blooms + meteors (color-weighted centroid)
  let sumI = 0;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumNx = 0;
  let sumNy = 0;

  for (let i = 0; i < sky.activeBlooms.length; i++) {
    const b = sky.activeBlooms[i];
    const tau = b.isGrand ? 1.45 : 0.9;
    const wgt = b.peak * Math.exp(-b.age / tau);
    if (wgt < 0.004) continue;
    sumI += wgt;
    sumR += b.r * wgt;
    sumG += b.g * wgt;
    sumB += b.b * wgt;
    sumNx += b.nx * wgt;
    sumNy += b.ny * wgt;
  }

  for (let i = 0; i < sky.meteors.length; i++) {
    const m = sky.meteors[i];
    const p = clamp(m.life / m.maxLife, 0, 1);
    const wgt = 0.085 * Math.sin(p * Math.PI);
    if (wgt < 0.004) continue;
    sumI += wgt;
    sumR += (m.warm ? 255 : 200) * wgt;
    sumG += (m.warm ? 226 : 226) * wgt;
    sumB += (m.warm ? 150 : 255) * wgt;
    sumNx += clamp(m.x / w, 0, 1) * wgt;
    sumNy += clamp(m.y / h, 0.02, 0.6) * wgt;
  }

  const targetSkyI = clamp(sumI, 0, 1.6);
  const skyK = targetSkyI > lighting.sky.i ? clamp(dt * 18, 0, 1) : clamp(dt * 2.2, 0, 1);
  lighting.sky.i = lerp(lighting.sky.i, targetSkyI, skyK);
  if (sumI > 0.01) {
    const inv = 1 / sumI;
    const posK = clamp(dt * 12, 0, 1);
    lighting.sky.r = lerp(lighting.sky.r, sumR * inv, posK);
    lighting.sky.g = lerp(lighting.sky.g, sumG * inv, posK);
    lighting.sky.b = lerp(lighting.sky.b, sumB * inv, posK);
    lighting.sky.nx = lerp(lighting.sky.nx, sumNx * inv, posK);
    lighting.sky.ny = lerp(lighting.sky.ny, sumNy * inv, posK);
  }

  // 2. Warm stone-arch light from river lanterns gliding under the arch + lasting passage afterglow
  const baseArch = Math.min(0.22, ritual.lanternPassages * 0.07);
  const targetArchI = clamp(Math.max(baseArch, water.archGlowPulse), 0, 1.15);
  const archK = targetArchI > lighting.arch.i ? clamp(dt * 18, 0, 1) : clamp(dt * 2.2, 0, 1);
  lighting.arch.i = lerp(lighting.arch.i, targetArchI, archK);
  lighting.arch.nx = clamp(water.lastArchNormX, 0, 1);

  // 3. Fingertip sparkler & charge light
  const canCharge = Math.abs(7 - state.scrollPos) < 0.75 || Boolean(state.solvedMask[7]);
  const isCharging = canCharge && pointer.active && !pointer.isDragging && pointer.holdTime > 0.25;
  const sparkCount = sky.sparklerSparks.length;
  const targetSparkI = isCharging
    ? 0.42 + pointer.charge * 0.58
    : clamp(sparkCount / 70, 0, 0.55);
  const sparkK = targetSparkI > lighting.spark.i ? clamp(dt * 18, 0, 1) : clamp(dt * 2.2, 0, 1);
  lighting.spark.i = lerp(lighting.spark.i, targetSparkI, sparkK);
  if (pointer.active) {
    lighting.spark.nx = clamp(pointer.x / w, 0, 1);
    lighting.spark.ny = clamp(pointer.y / h, 0, 1);
  } else if (sparkCount > 0) {
    // Keep light at centroid of lingering sparks
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < sparkCount; i++) {
      cx += sky.sparklerSparks[i].x;
      cy += sky.sparklerSparks[i].y;
    }
    lighting.spark.nx = clamp(cx / sparkCount / w, 0, 1);
    lighting.spark.ny = clamp(cy / sparkCount / h, 0, 1);
  }
}

// Soft fading stardust ribbon following active pointer movement (screen space, additive)
// Uses strokeId segmentation + jump-break (>95px) + continuous age-based taper (0.58s) + midpoint quadratic smoothing.
function rndRenderLightRibbon(ctx, state) {
  const pts = state.ribbon;
  const n = pts.length;
  if (n < 2) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const maxAge = 0.58;
  const drawQuadSeg = (sx, sy, cx, cy, ex, ey, life) => {
    if (life <= 0.01) return;
    const alpha = Math.pow(life, 1.35) * 0.72;

    ctx.strokeStyle = `rgba(218, 232, 255, ${(alpha * 0.16).toFixed(3)})`;
    ctx.lineWidth = 4.2 + life * 9.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(232, 238, 255, ${(alpha * 0.30).toFixed(3)})`;
    ctx.lineWidth = 1.8 + life * 5.6;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 240, 206, ${(alpha * 0.82).toFixed(3)})`;
    ctx.lineWidth = 0.6 + life * 2.0;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.stroke();
  };

  // Group into contiguous runs sharing the same strokeId and <=95px step distance
  const runs = [];
  let currentRun = [pts[0]];
  for (let i = 1; i < n; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const sameStroke = (curr.strokeId ?? 0) === (prev.strokeId ?? 0);
    const stepDist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    if (sameStroke && stepDist <= 95) {
      currentRun.push(curr);
    } else {
      if (currentRun.length >= 2) runs.push(currentRun);
      currentRun = [curr];
    }
  }
  if (currentRun.length >= 2) runs.push(currentRun);

  for (let r = 0; r < runs.length; r++) {
    const run = runs[r];
    const rn = run.length;
    if (rn === 2) {
      const a = run[0];
      const b = run[1];
      const life = smoothstep(0, 1, clamp(1 - b.age / maxAge, 0, 1));
      drawQuadSeg(a.x, a.y, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5, b.x, b.y, life);
    } else {
      const firstMidX = (run[0].x + run[1].x) * 0.5;
      const firstMidY = (run[0].y + run[1].y) * 0.5;
      const firstLife = smoothstep(0, 1, clamp(1 - run[0].age / maxAge, 0, 1));
      drawQuadSeg(run[0].x, run[0].y, (run[0].x + firstMidX) * 0.5, (run[0].y + firstMidY) * 0.5, firstMidX, firstMidY, firstLife);

      for (let i = 1; i < rn - 1; i++) {
        const prev = run[i - 1];
        const curr = run[i];
        const next = run[i + 1];
        const m0x = (prev.x + curr.x) * 0.5;
        const m0y = (prev.y + curr.y) * 0.5;
        const m1x = (curr.x + next.x) * 0.5;
        const m1y = (curr.y + next.y) * 0.5;
        const life = smoothstep(0, 1, clamp(1 - curr.age / maxAge, 0, 1));
        drawQuadSeg(m0x, m0y, curr.x, curr.y, m1x, m1y, life);
      }

      const last = run[rn - 1];
      const prevLast = run[rn - 2];
      const lastMidX = (prevLast.x + last.x) * 0.5;
      const lastMidY = (prevLast.y + last.y) * 0.5;
      const lastLife = smoothstep(0, 1, clamp(1 - last.age / maxAge, 0, 1));
      drawQuadSeg(lastMidX, lastMidY, (lastMidX + last.x) * 0.5, (lastMidY + last.y) * 0.5, last.x, last.y, lastLife);
    }

    for (let i = 1; i < rn; i += 3) {
      const pt = run[i];
      const life = smoothstep(0, 1, clamp(1 - pt.age / maxAge, 0, 1));
      if (life <= 0.08) continue;
      const bx = pt.x + Math.sin(i * 2.3) * 2.6;
      const by = pt.y + Math.cos(i * 1.9) * 2.6;
      ctx.fillStyle = `rgba(255, 244, 218, ${(0.44 * life).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, by, 0.72 + life * 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head glint at newest active point
  const head = pts[n - 1];
  const headLife = smoothstep(0, 1, clamp(1 - head.age / maxAge, 0, 1));
  if (headLife > 0.05 && runs.length > 0) {
    const hg = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 11);
    hg.addColorStop(0, `rgba(255, 248, 228, ${(0.52 * headLife).toFixed(3)})`);
    hg.addColorStop(1, 'rgba(218, 232, 255, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function rndRenderCollectibleHints(ctx, state) {
  if (!state.discoveredEggs || state.finaleSeq?.active) return;
  const idx = clamp(Math.round(state.scrollPos), 0, 7);
  if (Math.abs(idx - state.scrollPos) > 0.38 || state.discoveredEggs[idx]) return;

  const { layout, puzzles, time } = state;
  const { w, h, horizonY, centerX, focalW } = layout;
  const riverH = Math.max(1, h - horizonY);
  let hx = centerX;
  let hy = horizonY;

  if (idx === 0) {
    hx = centerX + focalW * 0.34;
    hy = horizonY - 64;
  } else if (idx === 1) {
    hx = centerX - focalW * 0.16;
    hy = horizonY + riverH * 0.56;
  } else if (idx === 2) {
    hx = centerX - focalW * 0.06;
    hy = horizonY - 15;
  } else if (idx === 3) {
    const c0 = landGetScene3ChimePos(state, 0);
    hx = c0.x;
    hy = c0.y;
  } else if (idx === 4) {
    const tr4 = stateGetSceneStageTransform(state, 4);
    const p4 = stateProjectStagePoint(tr4, centerX - focalW * 0.24, horizonY - 50, centerX, horizonY, 0);
    hx = p4.x;
    hy = p4.y;
  } else if (idx === 5) {
    hx = centerX;
    hy = horizonY + riverH * 0.48;
  } else if (idx === 6) {
    if (!puzzles?.s6 || puzzles.s6.silPresence <= 0.25) return;
    const approach = clamp(puzzles.s6.silCloseness, 0, 1);
    const halfSpan = (layout.bridgeRight - layout.bridgeLeft) * 0.34;
    const minGap = clamp(focalW * 0.025, 8.5, 12.5);
    const rightX = lerp(centerX + halfSpan, centerX + minGap, approach);
    hx = rightX;
    hy = getBridgeCurveY(layout, rightX) - 24;
  } else {
    hx = centerX + focalW * 0.16;
    hy = horizonY * 0.34;
  }

  const settleFade = 1 - smoothstep(0.15, 0.38, Math.abs(idx - state.scrollPos));
  const breath = 0.5 - 0.5 * Math.cos((time / 3.6) * Math.PI * 2);
  const alpha = (0.06 + 0.24 * Math.pow(breath, 1.4)) * settleFade;
  if (alpha <= 0.02) return;

  const ray = 4.2 + 3.4 * breath;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, ray * 2.1);
  hg.addColorStop(0, `rgba(255, 240, 194, ${(alpha * 0.85).toFixed(3)})`);
  hg.addColorStop(0.55, `rgba(216, 234, 255, ${(alpha * 0.32).toFixed(3)})`);
  hg.addColorStop(1, 'rgba(186, 220, 255, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(hx, hy, ray * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `rgba(255, 244, 206, ${(alpha * 1.15).toFixed(3)})`;
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(hx - ray, hy);
  ctx.lineTo(hx + ray, hy);
  ctx.moveTo(hx, hy - ray);
  ctx.lineTo(hx, hy + ray);
  ctx.stroke();
  ctx.restore();
}

function rndRenderEggGlints(ctx, state) {
  const glints = state.eggGlints;
  if (!glints || glints.length === 0) return;
  const { w, h } = state.layout;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < glints.length; i++) {
    const g = glints[i];
    const p = clamp(g.age / (g.maxAge || 1.45), 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    const fade = smoothstep(0, 0.12, p) * Math.pow(1 - p, 1.55);
    if (fade <= 0.008) continue;

    const cx = g.nx * w;
    const cy = g.ny * h;
    const bloomR = lerp(8, 38, e);

    const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, bloomR);
    bg.addColorStop(0, `rgba(255, 244, 208, ${(0.44 * fade).toFixed(3)})`);
    bg.addColorStop(0.5, `rgba(255, 224, 158, ${(0.18 * fade).toFixed(3)})`);
    bg.addColorStop(1, 'rgba(196, 226, 255, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, bloomR, 0, Math.PI * 2);
    ctx.fill();

    // 4 cardinal fine rays
    const cardLen = lerp(6, 30, e);
    ctx.strokeStyle = `rgba(255, 246, 216, ${(0.84 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(cx - cardLen, cy);
    ctx.lineTo(cx + cardLen, cy);
    ctx.moveTo(cx, cy - cardLen);
    ctx.lineTo(cx, cy + cardLen);
    ctx.stroke();

    // 4 diagonal fine rays
    const diagLen = lerp(4, 19, e) * Math.SQRT1_2;
    ctx.strokeStyle = `rgba(214, 236, 255, ${(0.64 * fade).toFixed(3)})`;
    ctx.lineWidth = 0.78;
    ctx.beginPath();
    ctx.moveTo(cx - diagLen, cy - diagLen);
    ctx.lineTo(cx + diagLen, cy + diagLen);
    ctx.moveTo(cx - diagLen, cy + diagLen);
    ctx.lineTo(cx + diagLen, cy - diagLen);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 252, 238, ${(0.9 * fade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 2.2 * (1 - p * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function rndRenderGeometricLockRings(ctx, state) {
  const rings = state.lockRings;
  if (!rings || rings.length === 0) return;
  const { w, h } = state.layout;
  const time = state.time || 0;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const p = clamp(ring.age / (ring.maxAge || 1), 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    const fadeIn = smoothstep(0, 0.14, p);
    const breath = 0.92 + 0.08 * Math.sin(time * 4.2 + i);
    const fade = fadeIn * Math.pow(1 - p, 1.55) * breath;
    if (fade <= 0.008) continue;

    const cx = ring.nx * w;
    const cy = ring.ny * h;
    const [cr, cg, cb] = ring.color || [255, 224, 156];
    const maxRad = (ring.style === 'solved' ? 92 : 56) * (ring.scale || 1.0);
    const outerR = lerp(12, maxRad, e);
    const innerR = outerR * 0.68;

    // Subtle radial golden-moonlight core bloom during first 35% of life
    if (p < 0.35) {
      const coreP = smoothstep(0, 0.08, p) * (1 - p / 0.35);
      const coreRad = outerR * 0.72;
      const cgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreRad);
      cgGrad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(0.34 * coreP).toFixed(3)})`);
      cgGrad.addColorStop(0.55, `rgba(255, 236, 192, ${(0.14 * coreP).toFixed(3)})`);
      cgGrad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = cgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreRad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer rotated diamond (Math.PI / 4)
    const outerHalf = outerR * Math.SQRT1_2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4 + e * 0.14);
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.76 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.05;
    ctx.strokeRect(-outerHalf, -outerHalf, outerHalf * 2, outerHalf * 2);
    ctx.restore();

    // Inner counter-rotated concentric ring & diamond
    ctx.strokeStyle = `rgba(232, 242, 255, ${(0.40 * fade).toFixed(3)})`;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    ctx.stroke();

    const innerHalf = innerR * Math.SQRT1_2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4 - e * 0.22);
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.56 * fade).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.strokeRect(-innerHalf, -innerHalf, innerHalf * 2, innerHalf * 2);
    ctx.restore();

    // 4 tiny crisp cardinal vertex ticks (3px-5px)
    const tickLen = ring.style === 'solved' ? 5 : 3.5;
    const tickStart = outerR + 2;
    const tickEnd = tickStart + tickLen;
    ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.70 * fade).toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx, cy - tickStart);
    ctx.lineTo(cx, cy - tickEnd);
    ctx.moveTo(cx, cy + tickStart);
    ctx.lineTo(cx, cy + tickEnd);
    ctx.moveTo(cx - tickStart, cy);
    ctx.lineTo(cx - tickEnd, cy);
    ctx.moveTo(cx + tickStart, cy);
    ctx.lineTo(cx + tickEnd, cy);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderSceneFrame(renderer, systems, state, opts = {}) {
  const { ctx, skyBuffer, skyCtx } = renderer;
  const { sky, landscape, water } = systems;
  const { layout } = state;
  const { w, h, dpr } = layout;

  // 1. Render upper world (Sky, Milky Way, Stars, Fireworks, Mountains, Festival Bokeh, Lovers, Bridge) into skyBuffer
  skyCtx.save();
  skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  renderSky(skyCtx, sky, state);
  renderLandscapeAboveWater(skyCtx, landscape, state);
  skyCtx.restore();

  // 2. Blit skyBuffer onto main canvas upper half
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(skyBuffer, 0, 0);

  // 3. Switch main canvas to logical CSS coordinate transform for water, fireflies, sparklers & vignette
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // Real-time scanline river refraction + childhood reflection echoes + ripples + arch-bound lanterns
  renderRiverReflectionAndSurface(ctx, skyBuffer, water, state);

  // Bioluminescent fireflies & dynamically-lit foreground swaying reeds
  renderFirefliesAndReeds(ctx, water, state);

  // Fingertip charge halo / 线香花火 sparkler overlay + light ribbon + geometric lock rings + egg glints
  if (!opts.hidePointerSparkler) {
    renderSparklersOverlay(ctx, sky, state);
    rndRenderLightRibbon(ctx, state);
    rndRenderGeometricLockRings(ctx, state);
    rndRenderCollectibleHints(ctx, state);
    rndRenderEggGlints(ctx, state);
  }

  // Subtle harmony & beat-responsive warm atmospheric haze lift near horizon
  const beatWarm = 0.5 + 0.5 * Math.cos((state.pulse?.beatPhase ?? 0) * Math.PI * 2);
  const horizonHazeA = clamp((0.026 + (state.harmony || 0) * 0.052) * (0.85 + 0.15 * beatWarm), 0, 0.095);
  if (horizonHazeA > 0.005) {
    const hy = layout.horizonY;
    const hazeH = Math.max(48, h * 0.16);
    const hg = ctx.createLinearGradient(0, hy - hazeH * 0.65, 0, hy + hazeH * 0.35);
    hg.addColorStop(0, 'rgba(255, 214, 156, 0)');
    hg.addColorStop(0.62, `rgba(255, 210, 152, ${horizonHazeA.toFixed(3)})`);
    hg.addColorStop(1, 'rgba(186, 214, 255, 0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hg;
    ctx.fillRect(0, hy - hazeH * 0.65, w, hazeH);
    ctx.restore();
  }

  // Soft cinematic edge vignette for atmospheric depth
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.48,
    Math.min(w, h) * 0.32,
    w * 0.5,
    h * 0.5,
    Math.hypot(w, h) * 0.62
  );
  vig.addColorStop(0, 'rgba(4, 6, 18, 0)');
  vig.addColorStop(1, 'rgba(2, 4, 14, 0.38)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Gentle initial night-curtain fade-in on launch
  if (state.introFade > 0.005 && !opts.skipIntroFade) {
    ctx.fillStyle = `rgba(4, 6, 18, ${clamp(state.introFade, 0, 1).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }

  ctx.restore();
}
