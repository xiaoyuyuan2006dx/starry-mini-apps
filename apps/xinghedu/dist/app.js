(function () {
"use strict";

// --- state.js ---
// State, 8-Scene Summer Festival & Star-River Riddle Scroll, 3D Z-Depth Camera Choreography,
// critically-damped silhouette walk, local storage, and dynamic lighting model.

const STORAGE_KEY = 'xinghedu_v2_state';

const SCENES = [
  {
    id: 0,
    name: '稻野',
    horizonRatio: 0.58,
    riddle: '缘溪忘远近，晚风睡稻畦。\n吹醒旧风车，始见下山蹊。',
    echo: '风车旋旧梦，溪路向夜开。',
  },
  {
    id: 1,
    name: '浅溪',
    horizonRatio: 0.52,
    riddle: '竹影掩清溪，前滩乱石横。\n借君三叠浪，送此纸舟行。',
    echo: '轻舟穿竹影，顺水赴灯津。',
  },
  {
    id: 2,
    name: '萤渡',
    horizonRatio: 0.56,
    riddle: '夜雾笼河湾，前津暗未分。\n拢彼七星萤，照见远村灯。',
    echo: '流萤破夜雾，远岸见飞檐。',
  },
  {
    id: 3,
    name: '风铃',
    horizonRatio: 0.60,
    riddle: '木亭临水立，檐下五铃悬。\n莫问风何处，先看水中弦。',
    echo: '水映三声韵，阶前灯自燃。',
  },
  {
    id: 4,
    name: '灯津',
    horizonRatio: 0.55,
    riddle: '夏祭灯如昼，百灯顺水东。\n欲赴星桥约，先寻逆流心。',
    echo: '千帆随水去，一心伴舟行。',
  },
  {
    id: 5,
    name: '星滩',
    horizonRatio: 0.74,
    riddle: '水底得一心，天上缺一星。\n掬起澄波影，送归银汉明。',
    echo: '掬星归银汉，飞雨落浅滩。',
  },
  {
    id: 6,
    name: '古桥',
    horizonRatio: 0.54,
    riddle: '纸舟随心至，孤影立桥东。\n引灯穿石拱，一步一相逢。',
    echo: '灯暖青石拱，双影立桥心。',
  },
  {
    id: 7,
    name: '花火',
    horizonRatio: 0.56,
    riddle: '敛尽夏夜火，掌心绽星莲。\n万灯浮清河，与君共比肩。',
    echo: '年年夏祭夜，星河渡旧桥；\n童心犹在侧，灯火照今朝。',
  },
];

const COLLECTIBLES = [
  { id: 'camphor-birds', sceneIdx: 0, sceneLabel: '稻野', title: '樟叶惊暮鸟', clue: '右岸老樟梢，晚风藏归鸟', poem: '轻拂古樟叶，暮鸟掠稻香。' },
  { id: 'moon-koi', sceneIdx: 1, sceneLabel: '浅溪', title: '月鲤戏清溪', clue: '清溪指画圆，月鲤破波来', poem: '指旋千层浪，金鲤跃月华。' },
  { id: 'village-window', sceneIdx: 2, sceneLabel: '萤渡', title: '远村暖窗灯', clue: '雾散见远檐，轻叩窗灯暖', poem: '隔岸轻叩窗，萤舞送微光。' },
  { id: 'chime-petals', sceneIdx: 3, sceneLabel: '风铃', title: '五铃落花雨', clue: '自左拂五铃，檐下起花雨', poem: '一笔扫清音，繁花落碧津。' },
  { id: 'crane-boat', sceneIdx: 4, sceneLabel: '灯津', title: '纸鹤渡灯街', clue: '一笔扫灯笼，纸鹤渡溪行', poem: '连点四檐红，鹤舟乘夜风。' },
  { id: 'star-mirror', sceneIdx: 5, sceneLabel: '星滩', title: '澄波映星格', clue: '轻叩两声水，星格浮镜面', poem: '双点浅滩镜，天河落掌心。' },
  { id: 'bridge-nod', sceneIdx: 6, sceneLabel: '古桥', title: '桥头并肩影', clue: '桥上双影立，轻触寄心意', poem: '轻触青石影，一笑渡流年。' },
  { id: 'lotus-firework', sceneIdx: 7, sceneLabel: '花火', title: '隐世金莲焰', clue: '夜空双轻点，或画一圆轮', poem: '凌空画满月，星莲照夏穹。' },
  { id: 'skipping-stone', sceneIdx: -1, sceneLabel: '泛舟全境', title: '轻石跃三叠', clue: '快手掠澄波，轻石跃三叠', poem: '掠水三连跳，清音荡夏夜。' },
  { id: 'firefly-halo', sceneIdx: -1, sceneLabel: '泛舟全境', title: '捧萤成星环', clue: '按住慢引光，六萤绕指舞', poem: '指尖拢流萤，松手满天星。' },
];

const PHASES = [
  { id: 0, name: '初汐', threshold: 0.0, desc: '暮色初合，溪水微澜' },
  { id: 1, name: '流萤', threshold: 0.20, desc: '苇风拂岸，流萤浮光' },
  { id: 2, name: '灯影', threshold: 0.42, desc: '远岸提灯，河灯渡桥' },
  { id: 3, name: '星津', threshold: 0.66, desc: '银汉垂野，星丝织梦' },
  { id: 4, name: '花火', threshold: 0.86, desc: '微光相依，夏花满穹' },
];

const PARALLAX_MAX_X = 14;
const PARALLAX_MAX_Y = 8;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function expDamp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt)));
}

function smoothDamp(current, target, velocity, smoothTime, dt, maxSpeed = Infinity) {
  const safeDt = Math.max(0, dt);
  if (safeDt === 0) return { value: current, velocity };
  const st = Math.max(0.0001, smoothTime);
  const omega = 2 / st;
  const exp = Math.exp(-omega * safeDt);
  let change = current - target;
  const originalTo = target;
  const maxChange = maxSpeed * st;
  if (Number.isFinite(maxChange)) {
    change = clamp(change, -maxChange, maxChange);
  }
  const clampedTarget = current - change;
  const temp = (velocity + omega * change) * safeDt;
  let nextVel = (velocity - omega * temp) * exp;
  let output = clampedTarget + (change + temp) * exp;
  if (Number.isFinite(maxSpeed)) {
    nextVel = clamp(nextVel, -maxSpeed, maxSpeed);
  }
  if ((originalTo > current && output > originalTo) || (originalTo < current && output < originalTo)) {
    output = originalTo;
    nextVel = 0;
  }
  return { value: output, velocity: nextVel };
}

function stateSpawnLockRing(state, nx, ny, style = 'diamond', color = [255, 224, 156], scale = 1.0) {
  if (!state.lockRings) state.lockRings = [];
  if (state.lockRings.length >= 10) state.lockRings.shift();
  state.lockRings.push({
    nx: clamp(nx, 0.05, 0.95),
    ny: clamp(ny, 0.06, 0.94),
    age: 0,
    maxAge: style === 'solved' ? 1.95 : style === 'compass' ? 1.40 : 1.15,
    style,
    color,
    scale,
  });
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerpColor(hexA, hexB, t) {
  const c = clamp(t, 0, 1);
  const aR = (hexA >> 16) & 255;
  const aG = (hexA >> 8) & 255;
  const aB = hexA & 255;
  const bR = (hexB >> 16) & 255;
  const bG = (hexB >> 8) & 255;
  const bB = hexB & 255;
  const r = Math.round(aR + (bR - aR) * c);
  const g = Math.round(aG + (bG - aG) * c);
  const b = Math.round(aB + (bB - aB) * c);
  return `rgb(${r},${g},${b})`;
}

function rgbaHex(hex, alpha) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

function stateParallaxOffset(state, depth) {
  const cam = state.cam;
  if (!cam) return { x: 0, y: 0 };
  return {
    x: cam.x * PARALLAX_MAX_X * depth,
    y: cam.y * PARALLAX_MAX_Y * depth,
  };
}

function stateGetSceneHorizonRatio(scrollPos, isWide = false) {
  const s = clamp(scrollPos, 0, SCENES.length - 1);
  const i0 = Math.floor(s);
  const i1 = Math.min(SCENES.length - 1, i0 + 1);
  const frac = smoothstep(0, 1, s - i0);
  const base = lerp(SCENES[i0].horizonRatio, SCENES[i1].horizonRatio, frac);
  return isWide ? clamp(base + 0.015, 0.50, 0.75) : base;
}

// Hybrid 3D Z-Depth Camera Choreography (Dolly In / Tunnel Pass / Pull Back + Depth Zoom)
function stateGetSceneStageTransform(state, sceneIdx) {
  const { layout, scrollPos, cam } = state;
  const { centerX, focalW } = layout;
  const zoom = cam ? clamp(cam.zoom || 1.0, 0.90, 1.14) : 1.0;
  const rel = scrollPos - sceneIdx;

  let cx = centerX;
  let scale = 1.0;
  let alpha = 1.0;
  let liftY = 0;
  let partSpread = 0;

  if (sceneIdx === 0) {
    if (rel > 0) {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 2.1, t);
      partSpread = t * focalW * 0.34;
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    } else if (rel < 0) {
      scale = lerp(1.0, 0.65, smoothstep(0, 1, -rel));
      alpha = 1 - smoothstep(0.32, 1.05, -rel);
    }
  } else if (sceneIdx === 1) {
    if (rel < 0) {
      const t = smoothstep(-1, 0, rel);
      scale = lerp(0.52, 1.0, t);
      cx = centerX + (1 - t) * focalW * 0.14;
      alpha = smoothstep(-1.12, -0.18, rel);
    } else {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 2.3, t);
      partSpread = t * focalW * 0.42;
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    }
  } else if (sceneIdx === 2) {
    if (rel < 0) {
      const t = smoothstep(-1, 0, rel);
      scale = lerp(0.48, 1.0, t);
      alpha = smoothstep(-1.12, -0.18, rel);
    } else {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 1.85, t);
      partSpread = t * focalW * 0.28;
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    }
  } else if (sceneIdx === 3) {
    if (rel < 0) {
      const t = smoothstep(-1, 0, rel);
      scale = lerp(0.38, 1.0, t);
      cx = centerX + (1 - t) * focalW * 0.16;
      alpha = smoothstep(-1.12, -0.18, rel);
    } else {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 1.95, t);
      liftY = -rel * 95; // Pavilion eaves lift upward overhead into Scene 4 corridor
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    }
  } else if (sceneIdx === 4) {
    if (rel < 0) {
      const t = smoothstep(-1, 0, rel);
      scale = lerp(0.46, 1.0, t);
      alpha = smoothstep(-1.12, -0.18, rel);
    } else {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 1.9, t);
      partSpread = t * focalW * 0.36;
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    }
  } else if (sceneIdx === 5) {
    if (rel < 0) {
      const t = smoothstep(-1, 0, rel);
      scale = lerp(0.58, 1.0, t);
      alpha = smoothstep(-1.12, -0.18, rel);
    } else {
      const t = smoothstep(0, 1, rel);
      scale = lerp(1.0, 1.55, t);
      alpha = 1 - smoothstep(0.32, 1.05, rel);
    }
  } else {
    // Scenes 6 & 7: Arch bridge sits straight ahead on central horizon (NO sideways slide!)
    cx = centerX;
    if (scrollPos < 6.0) {
      scale = lerp(0.28, 1.0, smoothstep(4.85, 6.0, scrollPos));
      alpha = smoothstep(4.65, 5.35, scrollPos);
    } else {
      // Smooth crane pull-back from Scene 6 -> 7
      scale = lerp(1.0, 0.84, smoothstep(6.0, 7.0, scrollPos));
      alpha = 1.0;
    }
  }

  return {
    cx,
    scale: scale * zoom,
    alpha: clamp(alpha, 0, 1),
    liftY,
    partSpread,
  };
}

function stateProjectStagePoint(tr, lx, ly, centerX, horizonY, sideSign = 0) {
  return {
    x: tr.cx + (lx + sideSign * tr.partSpread - centerX) * tr.scale,
    y: horizonY + tr.liftY + (ly - horizonY) * tr.scale,
  };
}

function stateCreateEggs() {
  return {
    s0Leaves: [],
    s1Koi: [],
    s2WindowPulse: 0,
    s3Petals: [],
    s3SweepSeq: [],
    s4CraneBoats: [],
    s4LanternHits: [],
    s5MirrorGrid: 0,
    s6NodTimer: 0,
    skyTapTimes: [],
    waterTapTimes: [],
  };
}

function stateDiscoverEasterEgg(state, eggIdx, nx, ny, audio) {
  if (!state) return;
  const idx = Math.round(eggIdx);
  const cnx = clamp(nx ?? 0.5, 0.04, 0.96);
  const cny = clamp(ny ?? 0.5, 0.04, 0.96);
  if (!Array.isArray(state.eggGlints)) state.eggGlints = [];
  if (state.eggGlints.length >= 8) state.eggGlints.shift();
  state.eggGlints.push({
    nx: cnx,
    ny: cny,
    age: 0,
    maxAge: 1.45,
  });
  if (idx >= 0 && idx < COLLECTIBLES.length) {
    if (!Array.isArray(state.discoveredEggs) || state.discoveredEggs.length < COLLECTIBLES.length) {
      const nextEggs = new Array(COLLECTIBLES.length).fill(false);
      if (Array.isArray(state.discoveredEggs)) {
        for (let i = 0; i < Math.min(state.discoveredEggs.length, COLLECTIBLES.length); i++) {
          nextEggs[i] = Boolean(state.discoveredEggs[i]);
        }
      }
      state.discoveredEggs = nextEggs;
    }
    const isNew = !state.discoveredEggs[idx];
    state.discoveredEggs[idx] = true;
    const isAllComplete = state.discoveredEggs.every(Boolean);
    if (isNew) persistState(state);
    state._onEggDiscovered?.(idx, isNew, isAllComplete);
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (isNew || nowMs - (state._lastEggChimeAt || 0) >= 400) {
      state._lastEggChimeAt = nowMs;
      audio?.playEasterEggChime?.(idx, cnx);
    }
  } else {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - (state._lastEggChimeAt || 0) >= 400) {
      state._lastEggChimeAt = nowMs;
      audio?.playEasterEggChime?.(idx, cnx);
    }
  }
}

function stateCreatePuzzles() {
  const s2Flies = [];
  const s2Coords = [
    [0.14, 0.66],
    [0.24, 0.78],
    [0.36, 0.70],
    [0.50, 0.82],
    [0.64, 0.69],
    [0.76, 0.79],
    [0.86, 0.64],
  ];
  for (let i = 0; i < 7; i++) {
    s2Flies.push({
      homeNx: s2Coords[i][0],
      homeNy: s2Coords[i][1],
      nx: s2Coords[i][0],
      ny: s2Coords[i][1],
      vx: 0,
      vy: 0,
      phase: i * 0.9 + 0.4,
      gathered: false,
      orbitAngle: (i / 7) * Math.PI * 2,
      burstOut: 0,
    });
  }

  const s3Chimes = [];
  const cordLens = [14, 19, 12, 21, 16];
  for (let i = 0; i < 5; i++) {
    s3Chimes.push({
      slot: i,
      angle: 0,
      vel: 0,
      glow: 0,
      echoGlow: 0,
      cordLen: cordLens[i],
    });
  }

  const s4Normals = [];
  for (let i = 0; i < 11; i++) {
    s4Normals.push({
      nx: (i / 11) + Math.random() * 0.06,
      ny: 0.14 + (i % 5) * 0.16 + Math.random() * 0.08,
      speed: 0.042 + (i % 4) * 0.014,
      bobPhase: Math.random() * Math.PI * 2,
    });
  }

  return {
    s0: {
      pinwheelAngle: 0,
      pinwheelVel: 0,
      spinProgress: 0,
      soundTier: 0,
      windGusts: [],
      dustCooldown: 0,
      mistPart: 0,
    },
    s1: {
      boatNx: 0.19,
      boatNy: 0.56,
      boatVx: 0,
      boatVy: 0,
      stoneHits: 0,
    },
    s2: {
      fogAlpha: 0.82,
      gatheredCount: 0,
      fireflies: s2Flies,
      burstTimer: 0,
    },
    s3: {
      chimes: s3Chimes,
      sequence: [1, 3, 2],
      step: 0,
      echoTimer: 0.6,
      echoSlotIdx: -1,
      echoSlotAge: 0,
      lanternLit: 0,
    },
    s4: {
      heartNx: 0.62,
      heartNy: 0.46,
      heartPhase: 0,
      heartAwake: false,
      boatGlide: 0,
      normals: s4Normals,
    },
    s5: {
      archStars: [
        { label: 'A', nx: 0.24, ny: 0.52 },
        { label: 'B', nx: 0.40, ny: 0.30 },
        { label: 'C', nx: 0.56, ny: 0.28 },
        { label: 'D', nx: 0.76, ny: 0.48 },
      ],
      starBorn: false,
      starBornAnim: 0,
      holdingStar: false,
      levitating: false,
      heldX: 0,
      heldY: 0,
      returningStar: false,
      constelDone: false,
    },
    s6: {
      archPassages: 0,
      postGlow: [0, 0, 0, 0, 0, 0],
      postTarget: [0, 0, 0, 0, 0, 0],
      postDelay: [0, 0, 0, 0, 0, 0],
      silPresence: 0,
      silTargetPresence: 0,
      silCloseness: 0.08,
      silTargetCloseness: 0.08,
      silVel: 0,
      walkPhase: 0,
      breezeImpulse: 0,
    },
    s7: {
      grandDone: false,
      haloAlpha: 0,
    },
  };
}

function stateCreateInitialRitual() {
  return {
    stir: 0,
    r1Done: false,
    fliesAwake: 0,
    fliesTargetAwake: 0,

    lanternPassages: 0,
    postGlow: [0, 0, 0, 0, 0, 0],
    postTarget: [0, 0, 0, 0, 0, 0],
    postDelay: [0, 0, 0, 0, 0, 0],

    silPresence: 0,
    silTargetPresence: 0,
    silCloseness: 0,
    silTargetCloseness: 0,
    haloAlpha: 0,
    haloTarget: 0,

    weaveCount: 0,
    skyPaintDist: 0,
    showerCooldown: 0,
    r3Done: false,
    grandDone: false,

    affordanceTimer: 2.4,
  };
}

function syncRitualToPhase(state, phaseIdx, instant = false) {
  const r = state.ritual;
  if (!r) return;

  if (phaseIdx <= 0) {
    r.stir = 0;
    r.r1Done = false;
    r.fliesTargetAwake = 0;
    r.lanternPassages = 0;
    for (let i = 0; i < 6; i++) {
      r.postTarget[i] = 0;
      r.postDelay[i] = 0;
      if (instant) r.postGlow[i] = 0;
    }
    r.silTargetPresence = 0;
    r.silTargetCloseness = 0;
    r.haloTarget = 0;
    r.weaveCount = 0;
    r.skyPaintDist = 0;
    r.r3Done = false;
    r.grandDone = false;
    if (instant) {
      r.fliesAwake = 0;
      r.silPresence = 0;
      r.silCloseness = 0;
      r.haloAlpha = 0;
    }
    return;
  }

  r.stir = Math.max(r.stir, 5.2);
  r.r1Done = true;
  r.fliesTargetAwake = 1.0;

  if (phaseIdx >= 2) {
    const minPass = phaseIdx >= 4 ? 3 : phaseIdx === 3 ? 2 : 1;
    r.lanternPassages = Math.max(r.lanternPassages, minPass);
    const pairs = [
      [2, 3],
      [1, 4],
      [0, 5],
    ];
    for (let p = 0; p < 3; p++) {
      const lit = p < r.lanternPassages ? 1 : 0;
      const [a, b] = pairs[p];
      r.postTarget[a] = lit;
      r.postTarget[b] = lit;
      r.postDelay[a] = 0;
      r.postDelay[b] = instant ? 0 : 0.18;
      if (instant) {
        r.postGlow[a] = lit;
        r.postGlow[b] = lit;
      }
    }
    r.silTargetPresence = 1.0;
    const baseClose = Math.min(0.66, r.lanternPassages * 0.22);
    r.silTargetCloseness = phaseIdx >= 4 ? 1.0 : Math.max(r.silTargetCloseness, baseClose);
  } else {
    r.lanternPassages = 0;
    for (let i = 0; i < 6; i++) {
      r.postTarget[i] = 0;
      r.postDelay[i] = 0;
    }
    r.silTargetPresence = 0;
    r.silTargetCloseness = 0;
  }

  r.r3Done = phaseIdx >= 3;
  r.grandDone = phaseIdx >= 4;
  r.haloTarget = phaseIdx >= 4 ? 1.0 : 0;

  if (instant) {
    r.fliesAwake = r.fliesTargetAwake;
    r.silPresence = r.silTargetPresence;
    r.silCloseness = r.silTargetCloseness;
    r.haloAlpha = r.haloTarget;
  }
}

function syncPuzzlesToSolvedMask(state, instant = false) {
  const pz = state.puzzles;
  const sm = state.solvedMask;
  if (sm[0]) {
    pz.s0.spinProgress = 1.0;
    pz.s0.mistPart = 1.0;
  }
  if (sm[1]) {
    pz.s1.boatNx = 0.86;
  }
  if (sm[2]) {
    pz.s2.fogAlpha = 0.05;
    pz.s2.gatheredCount = 7;
    for (let i = 0; i < 7; i++) pz.s2.fireflies[i].gathered = true;
  }
  if (sm[3]) {
    pz.s3.step = 3;
    pz.s3.lanternLit = 1.0;
  }
  if (sm[4]) {
    pz.s4.heartAwake = true;
    pz.s4.boatGlide = 1.0;
  }
  if (sm[5]) {
    pz.s5.starBorn = true;
    pz.s5.starBornAnim = 1.0;
    pz.s5.constelDone = true;
  }
  if (sm[6]) {
    pz.s6.archPassages = Math.max(pz.s6.archPassages, 3);
    for (let i = 0; i < 6; i++) {
      pz.s6.postTarget[i] = 1;
      if (instant) pz.s6.postGlow[i] = 1;
    }
    pz.s6.silTargetPresence = 1.0;
    pz.s6.silTargetCloseness = Math.max(pz.s6.silTargetCloseness, 0.78);
    if (instant) {
      pz.s6.silPresence = 1.0;
      pz.s6.silCloseness = pz.s6.silTargetCloseness;
    }
  }
  if (sm[7]) {
    pz.s7.grandDone = true;
    pz.s7.haloAlpha = 1.0;
    pz.s6.silTargetPresence = 1.0;
    pz.s6.silTargetCloseness = 1.0;
    if (instant) {
      pz.s6.silPresence = 1.0;
      pz.s6.silCloseness = 1.0;
    }
  }
}

function kindleNextBridgeLanternPair(state) {
  const r = state.ritual;
  const s6 = state.puzzles.s6;
  r.lanternPassages += 1;
  s6.archPassages += 1;
  const pairs = [
    [2, 3],
    [1, 4],
    [0, 5],
  ];
  const pairIdx = clamp(s6.archPassages - 1, 0, 2);
  for (let p = 0; p <= pairIdx; p++) {
    const [a, b] = pairs[p];
    r.postTarget[a] = 1;
    r.postTarget[b] = 1;
    r.postDelay[a] = 0;
    r.postDelay[b] = 0.18;
    s6.postTarget[a] = 1;
    s6.postTarget[b] = 1;
    s6.postDelay[a] = 0;
    s6.postDelay[b] = 0.18;
  }
  r.silTargetPresence = 1.0;
  s6.silTargetPresence = 1.0;
  if (!state.solvedMask[7]) {
    const targetC = clamp(0.12 + s6.archPassages * 0.25, 0, 0.85);
    r.silTargetCloseness = Math.max(r.silTargetCloseness, targetC);
    s6.silTargetCloseness = Math.max(s6.silTargetCloseness, targetC);
  }
}

function stateComputeHarmonyFromProgress(state) {
  let solvedCount = 0;
  for (let i = 0; i < state.solvedMask.length; i++) {
    if (state.solvedMask[i]) solvedCount++;
  }
  const scrollBase = clamp(state.scrollPos / 7, 0, 1) * 0.72;
  const solvedBoost = (solvedCount / 8) * 0.28;
  return clamp(scrollBase + solvedBoost, 0.04, 1.0);
}

function updateRitualAndCamera(state, dt) {
  const r = state.ritual;
  const s6 = state.puzzles.s6;
  const s7 = state.puzzles.s7;

  r.fliesAwake = expDamp(r.fliesAwake, r.fliesTargetAwake, 1.6, dt);
  r.silPresence = expDamp(r.silPresence, r.silTargetPresence, 1.4, dt);
  r.silCloseness = expDamp(r.silCloseness, r.silTargetCloseness, 1.25, dt);
  r.haloAlpha = expDamp(r.haloAlpha, r.haloTarget, 1.2, dt);

  if (r.showerCooldown > 0) {
    r.showerCooldown = Math.max(0, r.showerCooldown - dt);
  }

  for (let i = 0; i < 6; i++) {
    if (r.postDelay[i] > 0) {
      r.postDelay[i] = Math.max(0, r.postDelay[i] - dt);
    } else {
      const speed = r.postTarget[i] > r.postGlow[i] ? 3.2 : 1.8;
      r.postGlow[i] = expDamp(r.postGlow[i], r.postTarget[i], speed, dt);
    }
    if (s6.postDelay[i] > 0) {
      s6.postDelay[i] = Math.max(0, s6.postDelay[i] - dt);
    } else {
      const speed = s6.postTarget[i] > s6.postGlow[i] ? 3.2 : 1.8;
      s6.postGlow[i] = expDamp(s6.postGlow[i], s6.postTarget[i], speed, dt);
    }
  }

  // Smooth velocity-limited walk for bridge silhouettes (ZERO teleportation!)
  s6.silTargetPresence = Math.max(
    s6.silTargetPresence,
    smoothstep(5.15, 5.85, state.scrollPos) * 0.88
  );
  s6.silPresence = expDamp(s6.silPresence, s6.silTargetPresence, 1.5, dt);

  if (s7.grandDone || state.solvedMask[7] || state.scrollPos > 6.6) {
    s6.silTargetCloseness = 1.0;
  }

  const diff = s6.silTargetCloseness - s6.silCloseness;
  const desiredVel = clamp(diff * 1.8, -0.22, 0.22);
  s6.silVel = expDamp(s6.silVel, desiredVel, 5.0, dt);
  s6.silCloseness = clamp(s6.silCloseness + s6.silVel * dt, 0, 1);
  if (Math.abs(s6.silVel) > 0.008) {
    s6.walkPhase += dt * (3.5 + Math.abs(s6.silVel) * 24);
  }
  s6.breezeImpulse = expDamp(s6.breezeImpulse, 0, 2.4, dt);

  // Smooth critically-damped languid glide across 8-scene stream
  const scrollStep = smoothDamp(state.scrollPos, state.targetScrollPos, state.scrollVel || 0, 0.80, dt, 2.35);
  state.scrollPos = scrollStep.value;
  state.scrollVel = scrollStep.velocity;
  const scrollDiff = state.targetScrollPos - state.scrollPos;
  if (Math.abs(scrollDiff) <= 0.00035 && Math.abs(state.scrollVel) <= 0.003) {
    state.scrollPos = state.targetScrollPos;
    state.scrollVel = 0;
    if (state.lastSettledScene !== state.sceneIndex) {
      state.lastSettledScene = state.sceneIndex;
      state.sceneLockPulse = Math.max(state.sceneLockPulse || 0, 0.62);
      state.cam.zoomVel = (state.cam.zoomVel || 0) + 0.018;
      state._onSceneSettled?.(state.sceneIndex);
    }
  }

  state.sceneLockPulse = expDamp(state.sceneLockPulse || 0, 0, 2.2, dt);

  if (Array.isArray(state.lockRings)) {
    for (let i = state.lockRings.length - 1; i >= 0; i--) {
      state.lockRings[i].age += dt;
      if (state.lockRings[i].age >= state.lockRings[i].maxAge) {
        state.lockRings.splice(i, 1);
      }
    }
  }

  if (Array.isArray(state.eggGlints)) {
    for (let i = state.eggGlints.length - 1; i >= 0; i--) {
      state.eggGlints[i].age += dt;
      if (state.eggGlints[i].age >= state.eggGlints[i].maxAge) {
        state.eggGlints.splice(i, 1);
      }
    }
  }

  if (state.eggs) {
    if (state.eggs.s2WindowPulse > 0) {
      state.eggs.s2WindowPulse = Math.max(0, state.eggs.s2WindowPulse - dt * 0.55);
    }
    if (state.eggs.s5MirrorGrid > 0) {
      state.eggs.s5MirrorGrid = Math.max(0, state.eggs.s5MirrorGrid - dt * 0.22);
    }
    if (state.eggs.s6NodTimer > 0) {
      state.eggs.s6NodTimer = Math.max(0, state.eggs.s6NodTimer - dt * 0.50);
    }
  }

  if (state.finaleSeq?.active) {
    state.sceneStayTime = 0;
    state.idleSeconds = 0;
  } else if (!state.solvedMask[state.sceneIndex] && Math.abs(scrollDiff) < 0.08) {
    state.sceneStayTime += dt;
  }

  const hRatio = stateGetSceneHorizonRatio(state.scrollPos, state.layout.isWide);
  state.layout.horizonY = state.layout.h * hRatio;

  state.targetHarmony = stateComputeHarmonyFromProgress(state);
  state.harmony = expDamp(state.harmony, state.targetHarmony, 1.8, dt);
  state.phaseIndex = clamp(Math.floor((state.sceneIndex * 5) / 8), 0, 4);

  // Smooth critically-damped camera parallax + depth zoom
  const cam = state.cam;
  const isReturningTouch = !state.pointer.active && cam.pointerType !== 'mouse';
  const camSmoothTime = isReturningTouch ? 0.48 : 0.22;
  const camXStep = smoothDamp(cam.x, cam.tx, cam.vx, camSmoothTime, dt, 3.2);
  const camYStep = smoothDamp(cam.y, cam.ty, cam.vy, camSmoothTime, dt, 3.2);
  cam.x = clamp(camXStep.value, -1, 1);
  cam.vx = camXStep.velocity;
  cam.y = clamp(camYStep.value, -1, 1);
  cam.vy = camYStep.velocity;
  const zoomStep = smoothDamp(cam.zoom, clamp(cam.targetZoom, 0.90, 1.14), cam.zoomVel || 0, 0.34, dt, 1.35);
  cam.zoom = clamp(zoomStep.value, 0.90, 1.14);
  cam.zoomVel = zoomStep.velocity;

  for (let i = state.ribbon.length - 1; i >= 0; i--) {
    state.ribbon[i].age += dt;
    if (state.ribbon[i].age >= 0.58) {
      state.ribbon.splice(i, 1);
    }
  }
}

function createAppState() {
  const saved = loadSavedState();
  const initScene = clamp(Math.round(saved.sceneIndex ?? 0), 0, SCENES.length - 1);
  const solvedMask = new Array(SCENES.length).fill(false);
  if (Array.isArray(saved.solvedMask)) {
    for (let i = 0; i < SCENES.length; i++) {
      solvedMask[i] = Boolean(saved.solvedMask[i]);
    }
  }
  const discoveredEggs = new Array(COLLECTIBLES.length).fill(false);
  if (Array.isArray(saved.discoveredEggs)) {
    for (let i = 0; i < COLLECTIBLES.length; i++) {
      discoveredEggs[i] = Boolean(saved.discoveredEggs[i]);
    }
  }
  const initPhase = clamp(Math.floor((initScene * 5) / 8), 0, 4);
  const shown = new Set();
  for (let i = 0; i <= initPhase; i++) shown.add(i);

  const appState = {
    time: 0,
    sceneIndex: initScene,
    scrollPos: initScene,
    targetScrollPos: initScene,
    scrollVel: 0,
    sceneLockPulse: 0,
    lastSettledScene: initScene,
    lockRings: [],
    discoveredEggs,
    allCollectedCelebrated: Boolean(saved.allCollectedCelebrated),
    eggGlints: [],
    eggs: stateCreateEggs(),
    solvedMask,
    sceneStayTime: 0,
    pendingAdvance: { active: false, timer: 0, toScene: initScene },
    finaleSeq: { active: false, elapsed: 0, cueIdx: 0, overlayShown: false, lanternTimer: 0 },
    puzzles: stateCreatePuzzles(),

    harmony: clamp(initScene / 7, 0.04, 1),
    targetHarmony: clamp(initScene / 7, 0.04, 1),
    unlockedMax: clamp(initScene / 7, 0.04, 1),
    manualPhaseLock: false,
    phaseIndex: initPhase,

    muted: Boolean(saved.muted),
    audioStarted: false,
    pulse: { beat: 0, beatPhase: 0, bar: 0, chordIdx: 0 },

    savedNote: typeof saved.savedNote === 'string' ? saved.savedNote.slice(0, 24) : '',

    pointer: {
      active: false,
      x: 0,
      y: 0,
      prevX: 0,
      prevY: 0,
      vx: 0,
      vy: 0,
      holdTime: 0,
      downX: 0,
      downY: 0,
      movedDist: 0,
      cumulativeDist: 0,
      movedThisFrame: false,
      isDragging: false,
      charge: 0,
      chargeFullFired: false,
      chimeTapped: false,
      starHitOnDown: false,
      puzzleConsumedDown: false,
      lastStarIdx: -1,
    },

    cam: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      tx: 0,
      ty: 0,
      zoom: 1.0,
      targetZoom: 1.0,
      zoomVel: 0,
      pointerType: 'touch',
    },
    ribbon: [],
    ribbonStrokeId: 0,

    lighting: {
      sky: { r: 255, g: 214, b: 148, i: 0, nx: 0.5, ny: 0.28 },
      arch: { i: 0, nx: 0.5 },
      spark: { i: 0, nx: 0.5, ny: 0.5 },
    },

    ritual: stateCreateInitialRitual(),

    layout: {
      w: 390,
      h: 844,
      dpr: 1,
      horizonY: 844 * SCENES[initScene].horizonRatio,
      focalW: 390,
      centerX: 195,
      bridgeLeft: 30,
      bridgeRight: 360,
      bridgeDeckY: 446,
      archRadiusX: 115,
      archHeight: 46,
      isWide: false,
    },

    quality: 1.0,
    fpsSmooth: 60,

    whisper: {
      text: SCENES[initScene].name,
      alpha: 0,
      timer: 0,
      shownPhases: shown,
    },
    introFade: 1.0,
    hasInteracted: false,
    idleSeconds: 0,
  };

  syncRitualToPhase(appState, initPhase, true);
  syncPuzzlesToSolvedMask(appState, true);
  return appState;
}

function addMicroHarmony(state, delta) {
  state.targetHarmony = clamp(state.targetHarmony + delta * 0.25, 0, 1);
  if (state.targetHarmony > state.unlockedMax) {
    state.unlockedMax = state.targetHarmony;
  }
}

function completePhaseRitual(state, _ritualPhaseIdx) {
  addMicroHarmony(state, 0.04);
  return true;
}

function addHarmony(state, delta) {
  addMicroHarmony(state, delta);
}

function getPhaseIndex(harmony) {
  let idx = 0;
  for (let i = 0; i < PHASES.length; i++) {
    if (harmony >= PHASES[i].threshold) idx = i;
  }
  return idx;
}

function loadSavedState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed;
  } catch (_) {
    return {};
  }
}

function persistState(state) {
  try {
    const payload = JSON.stringify({
      sceneIndex: clamp(state.sceneIndex, 0, SCENES.length - 1),
      solvedMask: state.solvedMask.map((v) => Boolean(v)),
      discoveredEggs: Array.isArray(state.discoveredEggs)
        ? Array.from({ length: COLLECTIBLES.length }, (_, i) => Boolean(state.discoveredEggs[i]))
        : new Array(COLLECTIBLES.length).fill(false),
      allCollectedCelebrated: Boolean(state.allCollectedCelebrated),
      muted: Boolean(state.muted),
      savedNote: String(state.savedNote || '').slice(0, 24),
    });
    window.localStorage.setItem(STORAGE_KEY, payload);
    return true;
  } catch (_) {
    return false;
  }
}

function clearSavedState(state) {
  let ok = true;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (_) {
    ok = false;
  }
  state.sceneIndex = 0;
  state.scrollPos = 0;
  state.targetScrollPos = 0;
  state.scrollVel = 0;
  state.sceneLockPulse = 0;
  state.lastSettledScene = 0;
  state.solvedMask = new Array(SCENES.length).fill(false);
  state.discoveredEggs = new Array(COLLECTIBLES.length).fill(false);
  state.allCollectedCelebrated = false;
  state.eggGlints.length = 0;
  state.eggs = stateCreateEggs();
  state.sceneStayTime = 0;
  state.pendingAdvance = { active: false, timer: 0, toScene: 0 };
  state.finaleSeq = { active: false, elapsed: 0, cueIdx: 0, overlayShown: false, lanternTimer: 0 };
  state.puzzles = stateCreatePuzzles();
  state.harmony = 0.04;
  state.targetHarmony = 0.04;
  state.unlockedMax = 0.04;
  state.manualPhaseLock = false;
  state.savedNote = '';
  state.phaseIndex = 0;
  state.hasInteracted = false;
  state.whisper.shownPhases = new Set([0]);
  state.ribbon.length = 0;
  state.ribbonStrokeId = 0;
  state.lockRings.length = 0;
  state.cam.zoom = 1.0;
  state.cam.targetZoom = 1.0;
  state.cam.zoomVel = 0;
  state.lighting.sky.i = 0;
  state.lighting.arch.i = 0;
  state.lighting.spark.i = 0;
  syncRitualToPhase(state, 0, true);
  return ok;
}


// --- sky.js ---
// Celestial dome: 8-scene twilight-to-cosmos sky, diagonal Milky Way with surge,
// Finale-gated (solvedMask[7]) star-weaving + freehand stardust painting,
// Scene 5 "掬水星归天" sky star-cradle & automatic constellation shimmer,
// fingertip charge halo (Scene 7 / post-finale) & Grand Kamuro Willow fireworks.

function skyHexToRgb(hex) {
  return {
    r: (hex >> 16) & 255,
    g: (hex >> 8) & 255,
    b: hex & 255,
  };
}

function skyGetScene5StarPos(state, starIdx, applyParallax = true) {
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

function createSkySystem() {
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

function spawnMeteor(sky, layout, customX, customY, isShower = false, isWishing = false) {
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

function skyLaunchWishingMeteor(sky, layout, x, y, audio) {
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

function triggerMeteorShower(sky, state, audio) {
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

function skySpawnSkyLanterns(sky, layout, count = 6) {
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

function launchFirework(sky, layout, targetX, targetY, audio, isGrand = false, isSecretLotus = false, isDoubleCrown = false) {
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

function skyLaunchGrandClimax(sky, layout, audio) {
  launchFirework(sky, layout, layout.centerX, layout.horizonY * 0.24, audio, true, false, true);
}

function skyLaunchSecretFirework(sky, layout, x, y, audio) {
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

function emitSparkler(sky, x, y, count = 5, boost = 0) {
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
function skyCompleteScene5StarScoop(sky, state, audio) {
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
function paintStardust(sky, state, px, py) {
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

function releaseSkyWeave(sky, state) {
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
function tryWeaveStar(sky, state, px, py, audio, isTap = false) {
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

function updateSky(sky, state, dt, audio) {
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

function renderSky(ctx, sky, state) {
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

function renderSparklersOverlay(ctx, sky, state) {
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


// --- landscape.js ---
// 8-Scene Summer Festival Valley Landmarks & 3D Z-Depth Camera Choreography:
// Scene 0 Rice Fields + Pinwheel + Dusk Birds/Wind Fluff, Scene 1 Bamboo Tunnel + Rustle,
// Scene 2 Village Eaves, Scene 3 Pavilion 5-Chime Eaves lifting overhead,
// Scene 4 3-Pair 1-Point Perspective Yatai Corridor + Swinging Lantern Strings,
// Scenes 6-7 Centered Arch Bridge (grow straight ahead -> crane pullback) + Walking Silhouettes.

function createLandscapeSystem() {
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

function landGetPinwheelPos(state) {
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

function landGetScene3ChimePos(state, slot) {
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

function landSpawnDuskBirdsAndFluff(landscape, state, x, y, vx, vy) {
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

function landBrushScene4Lanterns(landscape, state, x, y, vx, audio) {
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

function landSpawnScene6BreezeRibbon(landscape, state, x, y, vx, vy) {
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

function landTapPinwheel(landscape, state, normX, audio) {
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

function landSwipeScene0Wind(landscape, state, x, y, stepDist, normX, audio, prevX, prevY, isPinwheelGrab = false) {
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

function landSpinPinwheel(landscape, state, impulse, normX, audio) {
  landSwipeScene0Wind(landscape, state, landGetPinwheelPos(state).x, landGetPinwheelPos(state).y, Math.abs(impulse) * 14, normX, audio);
}

function landTriggerScene3Chime(landscape, state, slot, impulse, audio) {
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

function brushWindChime(landscape, impulse, audio, normX = 0.35) {
  landscape.chimeVel = clamp(landscape.chimeVel + impulse, -1.3, 1.3);
  if (audio && audio.playWindChime) {
    audio.playWindChime(Math.abs(impulse), clamp(normX, 0, 1));
  }
}

function getBridgeCurveY(layout, x) {
  const halfSpan = (layout.bridgeRight - layout.bridgeLeft) * 0.5;
  const nx = (x - layout.centerX) / (halfSpan || 1);
  if (Math.abs(nx) >= 1) return layout.horizonY;
  const rise = Math.cos(nx * Math.PI * 0.5);
  return layout.horizonY - rise * layout.archHeight;
}

function getWindChimePosition(layout, state) {
  const pOff = state ? stateParallaxOffset(state, 1.0) : { x: 0, y: 0 };
  const postX = layout.centerX - layout.focalW * 0.28;
  const deckY = getBridgeCurveY(layout, postX);
  if (!state) return { x: postX + 13, y: deckY - 40 };
  const tr = stateGetSceneStageTransform(state, 6);
  const proj = stateProjectStagePoint(tr, postX + 13, deckY - 40, layout.centerX, layout.horizonY, 0);
  return { x: proj.x + pOff.x, y: proj.y + pOff.y };
}

function updateLandscape(landscape, state, dt, audio) {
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

function renderLandscapeAboveWater(ctx, landscape, state) {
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


// --- water.js ---
// Real-time river reflection, elliptical ripple arcs, 8-Scene Z-Depth water puzzles:
// Scene 1 Bamboo Stream Paper Boat + Mossy Stones + Bamboo Dewdrops,
// Scene 2 Nocturnal Fog + Clear Pockets + 7 Star-Fireflies,
// Scene 3 Chime Water-Reflection Echoes, Scene 4 Downstream Lanterns + Counter-Current Heart Lantern,
// Scene 5 Mirrored Constellation + Scooped Fallen Star, Scenes 6-7 Arch-Bound Lanterns + Lit Reeds.

function createWaterAndEcologySystem() {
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

function waterSpawnMoonlightKoi(state, x, y) {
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

function waterSpawnCraneBoat(state) {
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

function waterGetScene1BoatPos(state) {
  const { layout, puzzles } = state;
  const riverH = Math.max(1, layout.h - layout.horizonY);
  const tr = stateGetSceneStageTransform(state, 1);
  const lx = layout.centerX + (puzzles.s1.boatNx - 0.5) * layout.focalW * 0.84;
  const ly = layout.horizonY + puzzles.s1.boatNy * riverH;
  const proj = stateProjectStagePoint(tr, lx, ly, layout.centerX, layout.horizonY, 0);
  return { x: proj.x, y: proj.y, scale: tr.scale, alpha: tr.alpha };
}

function waterGetScene4HeartPos(state) {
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

function waterGetScene5FallenStarPos(state) {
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

function waterSpawnScene1Dewdrops(water, state, x, y) {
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

function waterCarveScene2FogPocket(water, x, y) {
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

function waterTryHitScene4Heart(state, px, py, audio) {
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

function waterTryGatherScene2Fireflies(water, state, px, py, audio) {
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

function triggerReedFireflyBurst(water, state) {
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

function spawnRipple(water, x, y, strength = 1.0, state = null, isPlayer = false) {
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

function spawnRiverLantern(water, layout, x, y, customTravelSec = 0, motif = 'lotus', waitingBob = false, maxLive = 6) {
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

function spawnRiverLanternNearArch(water, layout) {
  const startX = layout.centerX + (Math.random() - 0.5) * 28;
  const startY = Math.min(layout.h - 24, layout.horizonY + 60);
  return spawnRiverLantern(water, layout, startX, startY, 1.55, 'lotus');
}

function waterSpawnFinaleLanternWave(water, layout, count = 6) {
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

function waterBoostScene6Lanterns(water, state) {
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

function waterLaunchSkippingStone(water, state, x, y, vx, vy, audio) {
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

function waterReleaseFireflyHalo(water, state, x, y, audio) {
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

function waterPokeLantern(water, state, x, y, audio) {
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

function updateWaterAndEcology(water, state, dt, audio) {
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

function renderRiverReflectionAndSurface(ctx, skyCanvas, water, state) {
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

function renderFirefliesAndReeds(ctx, water, state) {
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


// --- renderer.js ---
// Master scene compositor, real-time scene lighting solver, fingertip light ribbon,
// and responsive layout manager (Portrait mobile + Panoramic PAD/PC)

function createRenderer(canvas) {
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

function resizeRenderer(renderer, state) {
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
function computeSceneLighting(systems, state, dt) {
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

function renderSceneFrame(renderer, systems, state, opts = {}) {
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


// --- audio.js ---
// Pure Web Audio API interactive music & nocturnal valley synthesizer
// Zero external audio assets, scoped strictly inside createAudioEngine for single-IIFE bundling.

function createAudioEngine(state) {
  const BPM = 75;
  const BEAT_DUR = 60 / BPM; // 0.80s
  const EIGHTH_DUR = BEAT_DUR * 0.5; // 0.40s
  const SIXTEENTH_DUR = BEAT_DUR * 0.25; // 0.20s
  const BAR_DUR = BEAT_DUR * 4; // 3.20s
  const MAX_VOICES = 36;
  const LOOKAHEAD_SEC = 0.20;

  const SONG_BARS = 32;

  // 32-Bar Japanese Royal-Road Summer-Festival Song (102.4s full form at 75 BPM; MIDI 0 = rest/sustain)
  //   Section A (Bars  0-7):  Verse 1 (Slash-bass descent F#add9 -> C#/F -> D#m7 -> C#add9 -> Bmaj7 -> A#m7 -> G#m9 -> C#sus4)
  //   Section B (Bars  8-15): Pre-Chorus Climb (Bmaj7 -> C#add9 -> A#m7 -> D#m7 -> G#m9 -> A#m7 -> Bmaj7 -> C#sus4)
  //   Section C (Bars 16-23): Royal-Road Chorus 4536251 (Bmaj7 -> C#add9 -> A#m7 -> D#m7 -> G#m9 -> C#add9 -> F#add9 -> C#sus4)
  //   Section D (Bars 24-31): Bittersweet Bridge & Return (D#m7 -> Bmaj7 -> F#add9 -> C#add9 -> G#m9 -> Bmaj7 -> C#sus4 -> F#add9)
  const SONG_LEAD_32 = [
    // Section A: Verse 1 (gentle mid-register narrative)
    [70, 0, 73, 0, 75, 0, 73, 70], // 0  F#add9
    [68, 0, 70, 0, 73, 0, 0, 0],   // 1  C#/F
    [70, 0, 73, 0, 75, 0, 78, 75], // 2  D#m7
    [73, 0, 0, 70, 68, 0, 0, 0],   // 3  C#add9
    [66, 0, 68, 0, 71, 0, 75, 73], // 4  Bmaj7
    [73, 0, 70, 0, 68, 0, 0, 0],   // 5  A#m7
    [68, 0, 71, 0, 73, 0, 75, 73], // 6  G#m9
    [70, 0, 68, 0, 66, 0, 0, 0],   // 7  C#sus4
    // Section B: Pre-Chorus Climb (stepwise lift into climax)
    [71, 0, 73, 0, 75, 0, 78, 0],  // 8  Bmaj7
    [77, 0, 75, 0, 73, 0, 0, 0],   // 9  C#add9
    [73, 0, 75, 0, 78, 0, 75, 73], // 10 A#m7
    [75, 0, 0, 73, 70, 0, 0, 0],   // 11 D#m7
    [68, 0, 71, 0, 75, 0, 78, 75], // 12 G#m9
    [73, 0, 75, 0, 78, 0, 82, 0],  // 13 A#m7
    [78, 0, 80, 0, 78, 75, 73, 0], // 14 Bmaj7
    [75, 0, 78, 0, 80, 0, 0, 0],   // 15 C#sus4
    // Section C: Royal-Road Chorus 4536251 (soaring summer-festival bloom)
    [83, 0, 80, 0, 78, 0, 75, 78], // 16 Bmaj7
    [80, 0, 77, 0, 75, 0, 73, 0],  // 17 C#add9
    [78, 0, 82, 0, 80, 0, 78, 75], // 18 A#m7
    [78, 0, 0, 75, 73, 0, 70, 0],  // 19 D#m7
    [71, 0, 75, 0, 78, 0, 80, 78], // 20 G#m9
    [77, 0, 80, 0, 82, 0, 80, 77], // 21 C#add9
    [85, 0, 82, 0, 80, 0, 78, 75], // 22 F#add9
    [78, 0, 75, 0, 73, 0, 0, 0],   // 23 C#sus4
    // Section D: Bittersweet Bridge & Peaceful Homecoming
    [75, 0, 0, 73, 70, 0, 73, 0],  // 24 D#m7
    [71, 0, 0, 73, 75, 0, 0, 0],   // 25 Bmaj7
    [73, 0, 0, 70, 68, 0, 70, 0],  // 26 F#add9
    [68, 0, 0, 73, 77, 0, 75, 73], // 27 C#add9
    [75, 0, 71, 0, 73, 0, 78, 0],  // 28 G#m9
    [75, 0, 73, 0, 71, 0, 68, 0],  // 29 Bmaj7
    [68, 0, 70, 0, 73, 0, 75, 73], // 30 C#sus4
    [70, 0, 68, 0, 66, 0, 0, 0],   // 31 F#add9
  ];

  // 3 consonant F# Major harmonic families (zero m2/M7 semitone pairs inside any bar):
  //   Pentatonic F# {1,3,6,8,10}: F#add9, D#m7, A#m7, C#sus4
  //   Dominant V    {1,3,5,8,10}: C#/F, C#add9 (omits F#6)
  //   Subdominant   {1,3,6,8,11}: Bmaj7, G#m9 (omits A#10 & F5)
  const CHORD_TEMPLATES = {
    'F#add9': {
      name: 'F#add9',
      bass: 42,
      breath: [54, 61],
      voicing: [54, 58, 61, 68],
      arp: [54, 61, 66, 68, 70, 73, 68, 61],
      pad: [54, 61, 66, 68],
      pin: [66, 70, 73, 80],
      pcs: [6, 8, 10, 1, 3],
      safePcs: [6, 10, 1, 3, 8],
    },
    'C#/F': {
      name: 'C#/F',
      bass: 41,
      breath: [53, 56],
      voicing: [53, 56, 61, 68],
      arp: [53, 56, 61, 65, 68, 73, 65, 56],
      pad: [53, 56, 61, 65],
      pin: [61, 65, 68, 75],
      pcs: [1, 3, 5, 8, 10],
      safePcs: [1, 5, 8, 3, 10],
    },
    'D#m7': {
      name: 'D#m7',
      bass: 39,
      breath: [51, 58],
      voicing: [54, 58, 61, 63],
      arp: [51, 58, 61, 63, 66, 70, 63, 58],
      pad: [51, 58, 61, 66],
      pin: [63, 66, 70, 75],
      pcs: [3, 6, 8, 10, 1],
      safePcs: [3, 6, 10, 1, 8],
    },
    'C#add9': {
      name: 'C#add9',
      bass: 37,
      breath: [49, 56],
      voicing: [56, 58, 61, 65],
      arp: [49, 56, 61, 65, 68, 73, 65, 56],
      pad: [49, 56, 61, 65],
      pin: [61, 65, 68, 75],
      pcs: [1, 3, 5, 8, 10],
      safePcs: [1, 5, 8, 3, 10],
    },
    'Bmaj7': {
      name: 'Bmaj7',
      bass: 47,
      breath: [47, 54],
      voicing: [54, 59, 63, 68],
      arp: [47, 54, 59, 63, 66, 68, 63, 54],
      pad: [47, 56, 59, 63],
      pin: [59, 63, 66, 73],
      pcs: [11, 1, 3, 6, 8],
      safePcs: [11, 3, 6, 1, 8],
    },
    'A#m7': {
      name: 'A#m7',
      bass: 46,
      breath: [56, 58],
      voicing: [56, 58, 61, 63],
      arp: [46, 56, 58, 61, 63, 68, 61, 56],
      pad: [46, 56, 58, 61],
      pin: [68, 70, 73, 80],
      pcs: [10, 1, 3, 6, 8],
      safePcs: [10, 1, 8, 3, 6],
    },
    'G#m9': {
      name: 'G#m9',
      bass: 44,
      breath: [51, 56],
      voicing: [56, 59, 63, 66],
      arp: [44, 51, 56, 59, 63, 66, 59, 51],
      pad: [44, 56, 59, 63],
      pin: [68, 71, 75, 80],
      pcs: [8, 11, 1, 3, 6],
      safePcs: [8, 11, 3, 6, 1],
    },
    'C#sus4': {
      name: 'C#sus4',
      bass: 37,
      breath: [49, 56],
      voicing: [54, 56, 61, 66],
      arp: [49, 56, 61, 66, 68, 73, 66, 56],
      pad: [49, 56, 61, 66],
      pin: [61, 66, 68, 75],
      pcs: [1, 3, 6, 8, 10],
      safePcs: [1, 6, 8, 3, 10],
    },
  };

  const SONG_PROGRESSION_32 = [
    'F#add9', 'C#/F', 'D#m7', 'C#add9', 'Bmaj7', 'A#m7', 'G#m9', 'C#sus4',
    'Bmaj7', 'C#add9', 'A#m7', 'D#m7', 'G#m9', 'A#m7', 'Bmaj7', 'C#sus4',
    'Bmaj7', 'C#add9', 'A#m7', 'D#m7', 'G#m9', 'C#add9', 'F#add9', 'C#sus4',
    'D#m7', 'Bmaj7', 'F#add9', 'C#add9', 'G#m9', 'Bmaj7', 'C#sus4', 'F#add9',
  ];

  function buildMovementChords(variant) {
    return SONG_PROGRESSION_32.map((key, idx) => {
      const tpl = CHORD_TEMPLATES[key];
      const arp = tpl.arp.slice();
      if (variant === 1 && idx % 2 === 1) {
        arp[6] = tpl.arp[4];
      } else if (variant === 2) {
        arp[6] = tpl.arp[5];
        arp[7] = tpl.arp[2];
      }
      return {
        name: tpl.name,
        bass: tpl.bass,
        breath: tpl.breath.slice(),
        voicing: tpl.voicing.slice(),
        arp,
        pad: tpl.pad.slice(),
        pin: tpl.pin.slice(),
        pcs: tpl.pcs.slice(),
        safePcs: tpl.safePcs.slice(),
      };
    });
  }

  // 4 Orchestrated Movements sharing the unified 32-bar Japanese Royal-Road F# Major song:
  //   Movement 0 (Scenes 0-1 稻野·浅溪): Felt Piano Solo Lead + Sparse Nylon Guitar
  //   Movement 1 (Scenes 2-3 萤渡·风铃): Bright-Octave Felt Piano + Warm Strings + Rest-Beat Furin
  //   Movement 2 (Scenes 4-5 灯津·星滩): Bamboo Flute Lead + Gentle Felt Piano Block Chords
  //   Movement 3 (Scenes 6-7 古桥·花火): Octave Felt Piano + Flute Call/Response + Lush Strings Ensemble
  const MOVEMENTS = [
    { name: 'Pastoral Dusk (F#)', chords: buildMovementChords(0), lead: SONG_LEAD_32 },
    { name: 'Nocturnal Glow (F#)', chords: buildMovementChords(1), lead: SONG_LEAD_32 },
    { name: 'Festival Breeze (F#)', chords: buildMovementChords(2), lead: SONG_LEAD_32 },
    { name: 'Reunion Anthem (F#)', chords: buildMovementChords(0), lead: SONG_LEAD_32 },
  ];

  // Fixed 5-note F# major pentatonic Edo glass furin pitches (F#5, G#5, A#5, C#6, D#6)
  const CHIME_NOTES = [78, 80, 82, 85, 87];

  // Warm 32-bar octave-down felt counter-line answering the reunion lead in Scenes 6-7
  // Strictly avoids F(5)/F#(6) and A#(10)/B(11) cross-clashes in every bar
  const COUNTER_MOTIF_32 = [
    // Section A (0-7)
    [0, 0, 58, 0, 0, 0, 61, 58],
    [0, 56, 0, 61, 0, 53, 0, 56],
    [0, 58, 0, 0, 61, 0, 54, 0],
    [0, 56, 58, 0, 0, 53, 0, 56],
    [0, 0, 59, 0, 0, 63, 61, 0],
    [0, 61, 0, 58, 0, 56, 0, 58],
    [0, 0, 63, 61, 0, 59, 0, 54],
    [0, 56, 58, 0, 61, 0, 56, 0],
    // Section B (8-15)
    [0, 59, 0, 61, 0, 63, 0, 59],
    [0, 61, 0, 58, 0, 56, 0, 53],
    [0, 58, 0, 61, 0, 54, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 56, 0, 59, 0, 61, 0, 54],
    [0, 58, 0, 61, 0, 63, 0, 58],
    [0, 59, 0, 63, 0, 61, 0, 56],
    [0, 56, 0, 61, 0, 63, 0, 58],
    // Section C (16-23)
    [0, 59, 0, 63, 0, 61, 0, 59],
    [0, 56, 0, 61, 0, 65, 0, 61],
    [0, 58, 0, 61, 0, 63, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 56, 0, 59, 0, 63, 0, 61],
    [0, 53, 0, 56, 0, 61, 0, 58],
    [0, 54, 0, 58, 0, 61, 0, 63],
    [0, 56, 0, 61, 0, 58, 0, 54],
    // Section D (24-31)
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 59, 0, 61, 0, 63, 0, 59],
    [0, 54, 0, 58, 0, 61, 0, 56],
    [0, 53, 0, 56, 0, 61, 0, 58],
    [0, 56, 0, 59, 0, 63, 0, 59],
    [0, 59, 0, 61, 0, 56, 0, 54],
    [0, 56, 0, 58, 0, 61, 0, 56],
    [0, 54, 0, 58, 0, 61, 0, 54],
  ];

  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function buildScalePool(pcs, minMidi, maxMidi) {
    const out = [];
    for (let m = minMidi; m <= maxMidi; m++) {
      if (pcs.indexOf(m % 12) !== -1) out.push(m);
    }
    return out;
  }

  // Precompute chord-locked pitch ladders per movement & bar strictly from safePcs (zero m2/M7 clashes)
  const MOVEMENT_POOLS = MOVEMENTS.map((mov) =>
    mov.chords.map((ch) => ({
      ripple: buildScalePool(ch.safePcs, 72, 85), // C#5..C#6
      harp: buildScalePool(ch.safePcs, 66, 90),   // F#4..F#6
      furin: buildScalePool(ch.safePcs, 75, 89),  // D#5..D#6 (chord-locked Edo glass furin ladder)
      chime: buildScalePool(ch.safePcs, 80, 92),  // G#5..G#6 (silky upper chime below 2.6kHz LPF)
      meteor: buildScalePool(ch.safePcs, 66, 95), // F#4..B6
      climax: buildScalePool(ch.safePcs, 61, 90), // C#4..F#6
    }))
  );

  const bootPerfMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let ctx = null;
  let ctxTimeOrigin = 0;
  let masterGain = null;
  let compressor = null;
  let musicBus = null;
  let sfxBus = null;
  let sfxToneLpf = null;
  let sfxWetSend = null;
  let ambBus = null;
  let reverbSend = null;
  let layerGains = null;
  let padFilter = null;
  let padLfoGain = null;
  let noiseBuffer = null;
  let crackleBuffer = null;
  let lowSplitOuts = null;
  let ambTrickleOuts = null;
  let postClimaxTimer = 0;

  // Persistent zero-alloc per-frame charge shimmer & continuous drag glide rigs
  let chargeRig = null;
  let glideRig = null;
  let wasCharging = false;
  let chargeMilestone = 0;

  // Sequencer & voice tracking
  const activeVoices = [];
  const layerShadow = [1, 0, 0, 0, 0, 0, 0, 0];
  let lastTargetStage = -1;
  let lastAfterglow = -1;
  let lastFinaleDuck = 1;
  let sixteenthStep = 0;
  let nextStepTime = 0;
  let cursorInitialized = false;
  let suspendedByBg = false;
  let finaleFanfareStart = -100;
  let finaleFanfareUntil = -100;
  let finaleEventCursor = 0;

  // Interactive throttles & phrase memory
  let lastWaterAt = -10;
  let lastWaterNoteIdx = -1;
  let lastChimeAt = -10;
  let lastPinwheelAt = -10;
  let lastCrackleAt = -10;
  let lastStarHarpAt = -10;
  let lastMeteorAt = -20;
  let starComboStep = 0;
  let lastStarMidi = 73;
  let cricketTimer = 4.2;

  function getEffectiveStage() {
    return typeof state.sceneIndex === 'number'
      ? clamp(state.sceneIndex, 0, 7)
      : clamp(state.phaseIndex || 0, 0, 4) * 1.75;
  }

  function getMovementIdx() {
    const stage = Math.round(getEffectiveStage());
    return clamp(Math.floor(stage / 2), 0, MOVEMENTS.length - 1);
  }

  function nowPerfSec() {
    const p = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return Math.max(0, (p - bootPerfMs) * 0.001);
  }

  function getSongSeconds(atAudioTime) {
    if (ctx && ctx.state !== 'closed') {
      const t = typeof atAudioTime === 'number' ? atAudioTime : ctx.currentTime;
      return Math.max(0, t - ctxTimeOrigin);
    }
    return nowPerfSec();
  }

  function canPlay() {
    return Boolean(ctx && state.audioStarted && !state.muted && !suspendedByBg && ctx.state !== 'closed');
  }

  function getChordIdxAt(atAudioTime, allowAnticipation = true) {
    const sec = getSongSeconds(atAudioTime);
    const barFloat = sec / BAR_DUR;
    const barInt = Math.floor(barFloat);
    const barFrac = barFloat - barInt;
    const idx = allowAnticipation && barFrac >= 0.875 ? barInt + 1 : barInt;
    return ((idx % SONG_BARS) + SONG_BARS) % SONG_BARS;
  }

  function getBeatWarmthValue(atAudioTime) {
    const sec = getSongSeconds(atAudioTime);
    const totalBeats = sec / BEAT_DUR;
    const beatPhase = clamp(totalBeats - Math.floor(totalBeats), 0, 1);
    return 0.5 + 0.5 * Math.cos(beatPhase * Math.PI * 2);
  }

  function getPhraseContour(stepInBar, chordIdx) {
    const beat = stepInBar >> 2;
    const sub = stepInBar & 3;
    // Expressive groove accent: beat 0 & beat 2 anchor, off-beat push, beat 3 breath
    const beatGain = beat === 0 ? 1.06 : beat === 1 ? 0.94 : beat === 2 ? 1.03 : 0.89;
    const subGain = sub === 0 ? 1.0 : sub === 2 ? 0.91 : 0.84;
    const inner = ((chordIdx % 8) + 8) % 8;
    const secIdx = Math.floor((((chordIdx % SONG_BARS) + SONG_BARS) % SONG_BARS) / 8);
    // 4-section macro dynamic arc: Verse 0.94 -> Pre-Chorus 1.00 -> Royal-Road Chorus 1.09 -> Bridge 0.96
    const sectionGain = secIdx === 0 ? 0.94 : secIdx === 1 ? 1.00 : secIdx === 2 ? 1.09 : 0.96;
    const barGain = inner === 0 ? 0.97
      : inner === 1 ? 1.00
      : inner === 2 ? 0.99
      : inner === 3 ? 0.94
      : inner === 4 ? 1.04
      : inner === 5 ? 1.06
      : inner === 6 ? 1.08
      : 0.92;
    return beatGain * subGain * barGain * sectionGain;
  }

  function computeStemTarget(idx, effStage, afterglow) {
    // Scene-focused 3-4 stem band mixing + calm post-finale epilogue fade
    if (idx === 0) {
      // Felt Piano: foreground lead in 0-3, gentle block chords in 4-5, reunion octave piano in 6-7
      const base = 0.96 - 0.44 * smoothstep(3.3, 4.2, effStage) * (1 - smoothstep(5.3, 6.2, effStage));
      return lerp(base, 0.80, afterglow);
    }
    if (idx === 1) {
      // Nylon Acoustic Guitar: sparse lyrical arpeggio in 0-5 (0.50-0.64), tucked in 6-7, intimate in epilogue
      const base = lerp(0.50, 0.64, smoothstep(0.25, 1.15, effStage)) * (1 - 0.38 * smoothstep(5.3, 6.4, effStage));
      return lerp(base, 0.58, afterglow);
    }
    if (idx === 2) {
      // Warm Finger Bass: restrained low-mids (0.52-0.68) so piano lead remains clear
      const base = lerp(0.52, 0.68, smoothstep(0.45, 1.5, effStage));
      return lerp(base, 0.44, afterglow);
    }
    if (idx === 3) {
      // Warm Strings + Scene 2-3 Rest-Beat Furin: blooms in 2-3, fades in 4-5, warms 6-7, fades in epilogue
      const s23 = 0.84 * smoothstep(1.3, 2.1, effStage) * (1 - smoothstep(3.4, 4.3, effStage));
      const s67 = 0.72 * smoothstep(5.3, 6.3, effStage);
      return lerp(Math.max(s23, s67), 0.08, afterglow);
    }
    if (idx === 4) {
      // Soft Acoustic Percussion (shaker/rim/taiko): silent in 0, gentle pulse 1-7 (capped at 0.48)
      const base = lerp(0.0, 0.48, smoothstep(0.65, 2.2, effStage));
      return lerp(base, 0.0, afterglow);
    }
    if (idx === 5) {
      // Bamboo Flute / Ocarina Lead: festival lead in 4-5, counter-voice in 6-7, fades in epilogue
      const s45 = 0.94 * smoothstep(3.2, 4.1, effStage) * (1 - 0.38 * smoothstep(5.4, 6.3, effStage));
      return lerp(s45, 0.0, afterglow);
    }
    if (idx === 6) {
      // Rhodes Chords (Scene 3) & Reunion Counter-Melody (Scenes 6-7)
      const s3 = 0.74 * smoothstep(2.4, 3.1, effStage) * (1 - smoothstep(3.5, 4.3, effStage));
      const s67 = 0.88 * smoothstep(5.2, 6.1, effStage);
      return lerp(Math.max(s3, s67), 0.26, afterglow);
    }
    // Stem 7: Stage 7 Climax Lush Bowed Strings Pad
    const base7 = 0.92 * smoothstep(5.8, 6.8, effStage);
    return lerp(base7, 0.10, afterglow);
  }

  function getRubatoOffset(stepInBar, chordIdx) {
    const beat = stepInBar >> 2;
    const phase = (stepInBar / 16) * Math.PI * 2;
    let offset = Math.sin(phase - 0.5) * 0.008;
    if (beat === 0 && (stepInBar & 3) === 0) offset += 0.005;
    if (beat === 3) offset += 0.005;
    if ((chordIdx % 8 === 3 || chordIdx % 8 === 7) && stepInBar >= 12) offset += 0.004;
    return clamp(offset, -0.010, 0.014);
  }

  function createSpatialNode(normX, targetBus, wetAmount, wetNode) {
    const panVal = clamp(((Number.isFinite(normX) ? normX : 0.5) - 0.5) * 1.6, -0.85, 0.85);
    const nodes = [];
    let inputNode;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = panVal;
      panner.connect(targetBus);
      inputNode = panner;
      nodes.push(panner);
    } else {
      const fallback = ctx.createGain();
      fallback.gain.value = 1.0;
      fallback.connect(targetBus);
      inputNode = fallback;
      nodes.push(fallback);
    }
    if (wetAmount > 0.001 && wetNode && targetBus !== sfxBus) {
      const send = ctx.createGain();
      send.gain.value = wetAmount;
      inputNode.connect(send);
      send.connect(wetNode);
      nodes.push(send);
    }
    return { input: inputNode, nodes };
  }

  function cleanupVoice(rec) {
    if (!rec || rec.cleaned) return;
    rec.cleaned = true;
    const idx = activeVoices.indexOf(rec);
    if (idx !== -1) activeVoices.splice(idx, 1);
    for (let i = 0; i < rec.nodes.length; i++) {
      try {
        rec.nodes[i].disconnect();
      } catch (_) {}
    }
    rec.nodes.length = 0;
  }

  function registerVoice(rec) {
    if (!ctx) return;
    const now = ctx.currentTime;
    // Prune already finished voices first
    for (let i = activeVoices.length - 1; i >= 0; i--) {
      if (activeVoices[i].cleaned || now > activeVoices[i].stopAt + 0.12) {
        cleanupVoice(activeVoices[i]);
      }
    }
    // Steal oldest non-protected voice first if hard polyphony cap is reached
    // (preserves sustained bass roots & breathing pads during dense Grand Climax bursts)
    while (activeVoices.length >= MAX_VOICES) {
      let victimIdx = -1;
      for (let i = 0; i < activeVoices.length; i++) {
        if (!activeVoices[i].protected) {
          victimIdx = i;
          break;
        }
      }
      if (victimIdx === -1) victimIdx = 0;
      const oldest = activeVoices.splice(victimIdx, 1)[0];
      if (!oldest || oldest.cleaned) continue;
      try {
        if (oldest.outGain) {
          oldest.outGain.gain.cancelScheduledValues(now);
          oldest.outGain.gain.setTargetAtTime(0.0001, now, 0.006);
        }
        for (let j = 0; j < oldest.sources.length; j++) {
          try {
            oldest.sources[j].stop(now + 0.03);
          } catch (_) {}
        }
      } catch (_) {}
      oldest.stopAt = Math.min(oldest.stopAt, now + 0.04);
      setTimeout(() => cleanupVoice(oldest), 60);
    }
    activeVoices.push(rec);
    if (rec.primarySource) {
      rec.primarySource.onended = () => cleanupVoice(rec);
    }
  }

  function buildValleyImpulseResponse(sampleRate) {
    const dur = 2.8;
    const len = Math.floor(sampleRate * dur);
    const ir = ctx.createBuffer(2, len, sampleRate);
    const preDelaySamples = Math.floor(sampleRate * 0.016);
    const earlyTapsL = [0.023, 0.041, 0.067, 0.094];
    const earlyTapsR = [0.029, 0.049, 0.076, 0.108];

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      const taps = ch === 0 ? earlyTapsL : earlyTapsR;
      for (let k = 0; k < taps.length; k++) {
        const idx = Math.floor(taps[k] * sampleRate);
        if (idx < len) {
          data[idx] += (k % 2 === 0 ? 1 : -1) * (0.26 - k * 0.045);
        }
      }
      let lpState = 0;
      let hpPrev = 0;
      let hpOut = 0;
      for (let i = preDelaySamples; i < len; i++) {
        const t = (i - preDelaySamples) / sampleRate;
        const normT = t / dur;
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency air absorption in the distant valley tail
        const alpha = lerp(0.56, 0.13, Math.min(1, normT * 1.25));
        lpState += alpha * (white - lpState);
        // Subtle DC / sub-mud removal
        hpOut = 0.988 * (hpOut + lpState - hpPrev);
        hpPrev = lpState;

        const env = (0.62 * Math.exp(-t / 0.52) + 0.38 * Math.exp(-t / 0.96)) * Math.pow(1 - normT, 0.55);
        const fadeIn = Math.min(1, t / 0.018);
        data[i] += hpOut * env * fadeIn * 0.44;
      }
    }
    return ir;
  }

  function buildNoiseBuffers(sampleRate) {
    // 3.2s warm pink-ish noise buffer for dual decorrelated river/breeze, hammer transients & whooshes
    const len = Math.floor(sampleRate * 3.2);
    noiseBuffer = ctx.createBuffer(1, len, sampleRate);
    const d = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      d[i] = clamp((b0 + b1 + b2 + w * 0.022) * 1.55, -1, 1);
    }

    // 2.8s Kamuro willow firework crackle buffer (~68 crisp micro-snaps over 2.8s, zero voice bloat)
    const cLen = Math.floor(sampleRate * 2.8);
    crackleBuffer = ctx.createBuffer(1, cLen, sampleRate);
    const cd = crackleBuffer.getChannelData(0);
    const snapCount = 72;
    for (let s = 0; s < snapCount; s++) {
      // Cluster snaps naturally between 0.18s and 2.65s with golden glitter tail
      const u = Math.pow(Math.random(), 0.82);
      const startSec = 0.16 + u * 2.52;
      const startIdx = Math.floor(startSec * sampleRate);
      const snapSamples = Math.floor((0.0025 + Math.random() * 0.0045) * sampleRate);
      const amp = (0.35 + Math.random() * 0.65) * (1 - u * 0.62);
      for (let j = 0; j < snapSamples && startIdx + j < cLen; j++) {
        const env = Math.exp(-j / (snapSamples * 0.28));
        cd[startIdx + j] = clamp(cd[startIdx + j] + (Math.random() * 2 - 1) * amp * env, -1, 1);
      }
    }
  }

  function initGraph() {
    if (ctx && ctx.state !== 'closed') return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
      ctxTimeOrigin = ctx.currentTime - nowPerfSec();

      // Master dynamics compressor (-18dB threshold, 3:1 ratio, soft knee 12) -> destination
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 3;
      compressor.knee.value = 12;
      compressor.attack.value = 0.006;
      compressor.release.value = 0.22;
      compressor.connect(ctx.destination);

      masterGain = ctx.createGain();
      masterGain.gain.value = state.muted ? 0.0001 : 0.80;
      masterGain.connect(compressor);

      musicBus = ctx.createGain();
      musicBus.gain.value = 0.94;
      musicBus.connect(masterGain);

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.64;
      sfxToneLpf = ctx.createBiquadFilter();
      sfxToneLpf.type = 'lowpass';
      sfxToneLpf.frequency.value = 2600;
      sfxToneLpf.Q.value = 0.6;
      sfxBus.connect(sfxToneLpf);
      sfxToneLpf.connect(masterGain);

      ambBus = ctx.createGain();
      ambBus.gain.value = 0.56;
      ambBus.connect(masterGain);

      // 8 scene-focused stem buses with smooth crossfading (max 3-4 stems active at once)
      layerGains = [];
      const initStage = getEffectiveStage();
      lastTargetStage = initStage;
      lastAfterglow = 0;
      for (let i = 0; i < 8; i++) {
        const lg = ctx.createGain();
        const lvl = computeStemTarget(i, initStage, 0);
        lg.gain.value = Math.max(0.0001, lvl);
        layerShadow[i] = lvl;
        lg.connect(musicBus);
        layerGains.push(lg);
      }

      // Shared Stage-7 slow breathing pad filter (~1100Hz with 0.07Hz LFO)
      padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 1100;
      padFilter.Q.value = 0.7;
      const padLfo = ctx.createOscillator();
      padLfoGain = ctx.createGain();
      padLfo.type = 'sine';
      padLfo.frequency.value = 0.07;
      padLfoGain.gain.value = 320;
      padLfo.connect(padLfoGain);
      padLfoGain.connect(padFilter.frequency);
      padLfo.start();

      // Route Stage-7 pad wet send AFTER layerGains[7] so wet pad cannot leak in earlier scenes
      const padWet = ctx.createGain();
      padWet.gain.value = 0.48;
      padFilter.connect(layerGains[7]);
      layerGains[7].connect(padWet);

      // Procedural stereo ConvolverNode reverb (decorrelated L/R valley tail ~2.8s)
      reverbSend = ctx.createGain();
      reverbSend.gain.value = 0.88;
      const revHp = ctx.createBiquadFilter();
      revHp.type = 'highpass';
      revHp.frequency.value = 145;
      const revLp = ctx.createBiquadFilter();
      revLp.type = 'lowpass';
      revLp.frequency.value = 3100;
      const revReturn = ctx.createGain();
      revReturn.gain.value = 0.44;

      reverbSend.connect(revHp);
      revHp.connect(revLp);
      try {
        const convolver = ctx.createConvolver();
        convolver.buffer = buildValleyImpulseResponse(ctx.sampleRate);
        revLp.connect(convolver);
        convolver.connect(revReturn);
      } catch (_) {
        // Safe stereo delay fallback if an embedded WebView disables ConvolverNode
        const dL = ctx.createDelay(1.0);
        const dR = ctx.createDelay(1.0);
        dL.delayTime.value = 0.29;
        dR.delayTime.value = 0.43;
        const fb = ctx.createGain();
        fb.gain.value = 0.35;
        revLp.connect(dL);
        dL.connect(dR);
        dR.connect(fb);
        fb.connect(dL);
        dL.connect(revReturn);
        dR.connect(revReturn);
      }
      revReturn.connect(masterGain);
      padWet.connect(reverbSend);

      sfxWetSend = ctx.createGain();
      sfxWetSend.gain.value = 0.36;
      sfxToneLpf.connect(sfxWetSend);
      sfxWetSend.connect(reverbSend);

      buildNoiseBuffers(ctx.sampleRate);

      // Dual-layer decorrelated stereo ambient stream & night breeze (panned ±0.4)
      const ambSrcL = ctx.createBufferSource();
      const ambSrcR = ctx.createBufferSource();
      ambSrcL.buffer = noiseBuffer;
      ambSrcR.buffer = noiseBuffer;
      ambSrcL.loop = true;
      ambSrcR.loop = true;
      ambSrcL.playbackRate.value = 1.0;
      ambSrcR.playbackRate.value = 0.965;

      const panAmbL = createSpatialNode(0.25, ambBus, 0, null); // (0.25 - 0.5) * 1.6 = -0.4
      const panAmbR = createSpatialNode(0.75, ambBus, 0, null); // (0.75 - 0.5) * 1.6 = +0.4

      // Layer A: Low warm nocturnal river flow (LPF ~240Hz + 0.06Hz LFO)
      const lowFilterL = ctx.createBiquadFilter();
      const lowFilterR = ctx.createBiquadFilter();
      lowFilterL.type = 'lowpass';
      lowFilterR.type = 'lowpass';
      lowFilterL.frequency.value = 240;
      lowFilterR.frequency.value = 248;

      const lowLfo = ctx.createOscillator();
      const lowLfoGain = ctx.createGain();
      lowLfo.frequency.value = 0.06;
      lowLfoGain.gain.value = 48;
      lowLfo.connect(lowLfoGain);
      lowLfoGain.connect(lowFilterL.frequency);
      lowLfoGain.connect(lowFilterR.frequency);
      lowLfo.start();

      const lowSplitL = ctx.createGain();
      const lowSplitR = ctx.createGain();
      lowSplitL.gain.value = initStage < 0.6 ? 0.038 : 0.052;
      lowSplitR.gain.value = initStage < 0.6 ? 0.038 : 0.052;
      lowSplitOuts = [lowSplitL, lowSplitR];

      ambSrcL.connect(lowFilterL);
      ambSrcR.connect(lowFilterR);
      lowFilterL.connect(lowSplitL);
      lowFilterR.connect(lowSplitR);
      lowSplitL.connect(panAmbL.input);
      lowSplitR.connect(panAmbR.input);

      // Layer B: Silky water trickle (BP 1.8kHz Q 1.4, modulated by 0.23Hz + 0.37Hz AM)
      const trkFilterL = ctx.createBiquadFilter();
      const trkFilterR = ctx.createBiquadFilter();
      trkFilterL.type = 'bandpass';
      trkFilterR.type = 'bandpass';
      trkFilterL.frequency.value = 1800;
      trkFilterR.frequency.value = 1840;
      trkFilterL.Q.value = 1.4;
      trkFilterR.Q.value = 1.4;

      const trkModL = ctx.createGain();
      const trkModR = ctx.createGain();
      trkModL.gain.value = 0.55;
      trkModR.gain.value = 0.55;

      const am1 = ctx.createOscillator();
      const am1Gain = ctx.createGain();
      am1.frequency.value = 0.23;
      am1Gain.gain.value = 0.22;
      am1.connect(am1Gain);
      am1Gain.connect(trkModL.gain);

      const am2 = ctx.createOscillator();
      const am2Gain = ctx.createGain();
      am2.frequency.value = 0.37;
      am2Gain.gain.value = 0.20;
      am2.connect(am2Gain);
      am2Gain.connect(trkModL.gain);
      am2Gain.connect(trkModR.gain);
      am1.start();
      am2.start();

      const trkOutL = ctx.createGain();
      const trkOutR = ctx.createGain();
      trkOutL.gain.value = 0.018;
      trkOutR.gain.value = 0.018;
      ambTrickleOuts = [trkOutL, trkOutR];

      ambSrcL.connect(trkFilterL);
      ambSrcR.connect(trkFilterR);
      trkFilterL.connect(trkModL);
      trkFilterR.connect(trkModR);
      trkModL.connect(trkOutL);
      trkModR.connect(trkOutR);
      trkOutL.connect(panAmbL.input);
      trkOutR.connect(panAmbR.input);

      ambSrcL.start(0, 0);
      ambSrcR.start(0, 1.45);

      // Persistent Charge Breath Rig (silky wobble-free harmonic fifths, zero node creation during hold)
      const chOsc1 = ctx.createOscillator();
      const chOsc2 = ctx.createOscillator();
      chOsc1.type = 'sine';
      chOsc2.type = 'sine';
      chOsc1.frequency.value = midiToHz(66); // F#4
      chOsc2.frequency.value = midiToHz(73); // C#5
      chOsc2.detune.value = 3;

      const chLpf = ctx.createBiquadFilter();
      chLpf.type = 'lowpass';
      chLpf.frequency.value = 380;
      chLpf.Q.value = 0.65;

      const chEnv = ctx.createGain();
      chEnv.gain.value = 0.00001;
      const chSpatial = createSpatialNode(0.5, sfxBus, 0.42, reverbSend);

      chOsc1.connect(chLpf);
      chOsc2.connect(chLpf);
      chLpf.connect(chEnv);
      chEnv.connect(chSpatial.input);

      chOsc1.start();
      chOsc2.start();

      chargeRig = {
        osc1: chOsc1,
        osc2: chOsc2,
        lpf: chLpf,
        env: chEnv,
        panner: chSpatial.nodes[0],
      };

      // Persistent zero-alloc Velvet Drag Glide chain (pink noise -> BP Q=1.35 -> glideGain -> panner -> ambBus + 0.25 reverbSend)
      const glideSrc = ctx.createBufferSource();
      glideSrc.buffer = noiseBuffer;
      glideSrc.loop = true;
      glideSrc.playbackRate.value = 1.03;

      const glideFilter = ctx.createBiquadFilter();
      glideFilter.type = 'bandpass';
      glideFilter.frequency.value = 460;
      glideFilter.Q.value = 1.35;

      const glideGain = ctx.createGain();
      glideGain.gain.value = 0.00001;
      const glideSpatial = createSpatialNode(0.5, ambBus, 0.25, reverbSend);

      glideSrc.connect(glideFilter);
      glideFilter.connect(glideGain);
      glideGain.connect(glideSpatial.input);
      glideSrc.start(0, 0.35);

      glideRig = {
        filter: glideFilter,
        gain: glideGain,
        panner: glideSpatial.nodes[0],
      };

      // Initialize 16th-note lookahead cursor aligned to song clock
      const curStep = Math.ceil((ctx.currentTime - ctxTimeOrigin) / SIXTEENTH_DUR);
      sixteenthStep = Math.max(0, curStep);
      nextStepTime = ctxTimeOrigin + sixteenthStep * SIXTEENTH_DUR;
      cursorInitialized = true;

      return true;
    } catch (_) {
      ctx = null;
      return false;
    }
  }

  // --- Core Multi-Layer Timbre Synthesizers ---

  // Warm Felt Piano / Rhodes:
  // tri (-4.5c) + sine (+4.5c) + 2x (.12) + 3x (.05 fast decay), LPF (2200..4200 -> 680 over 0.6s),
  // 6ms attack, 2.2..3.5s decay, plus 12ms woody hammer noise through BP 2.2kHz.
  function spawnFeltEP({
    freq,
    time,
    velocity = 0.6,
    decay = 2.6,
    normX = 0.5,
    bus = musicBus,
    wet = 0.42,
    attack = 0.006,
    hammer = true,
    lpfStart = 0,
    lpfEnd = 680,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const peak = 0.115 * vel;
    const stopAt = t0 + attack + decay + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    outGain.connect(spatial.input);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.Q.value = 0.85;
    const startCut = lpfStart > 0 ? lpfStart : lerp(2100, 3400, vel);
    lpf.frequency.setValueAtTime(startCut, t0);
    lpf.frequency.exponentialRampToValueAtTime(Math.max(120, lpfEnd), t0 + 0.60);
    lpf.connect(outGain);

    const oscTri = ctx.createOscillator();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);
    oscTri.detune.value = -4.5;

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    oscSin.detune.value = 4.5;

    const coreMix = ctx.createGain();
    coreMix.gain.value = 0.58;
    oscTri.connect(coreMix);
    oscSin.connect(coreMix);
    coreMix.connect(lpf);

    const nodes = [...spatial.nodes, outGain, lpf, coreMix, oscTri, oscSin];
    const sources = [oscTri, oscSin];

    oscTri.start(t0);
    oscSin.start(t0);
    oscTri.stop(stopAt);
    oscSin.stop(stopAt);

    // 2nd (.12) and 3rd (.05 fast decay) harmonic bell kiss when polyphony has headroom
    const nyquist = ctx.sampleRate * 0.44;
    if (activeVoices.length < MAX_VOICES - 3 && freq * 2 < nyquist) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, t0);
      g2.gain.setValueAtTime(0.12, t0);
      g2.gain.exponentialRampToValueAtTime(0.015, t0 + Math.min(decay * 0.65, 1.6));
      osc2.connect(g2);
      g2.connect(lpf);
      osc2.start(t0);
      osc2.stop(stopAt);
      nodes.push(osc2, g2);
      sources.push(osc2);

      if (freq * 3 < nyquist) {
        const osc3 = ctx.createOscillator();
        const g3 = ctx.createGain();
        const d3 = Math.min(decay * 0.22, 0.36);
        osc3.type = 'sine';
        osc3.frequency.setValueAtTime(freq * 3, t0);
        g3.gain.setValueAtTime(0.05, t0);
        g3.gain.exponentialRampToValueAtTime(0.0002, t0 + attack + d3);
        osc3.connect(g3);
        g3.connect(lpf);
        osc3.start(t0);
        osc3.stop(t0 + attack + d3 + 0.03);
        nodes.push(osc3, g3);
        sources.push(osc3);
      }
    }

    // Subtle 12ms woody hammer transient through BP 2.2kHz
    if (hammer && noiseBuffer && vel >= 0.18) {
      const hSrc = ctx.createBufferSource();
      hSrc.buffer = noiseBuffer;
      const hBp = ctx.createBiquadFilter();
      hBp.type = 'bandpass';
      hBp.frequency.value = 2200;
      hBp.Q.value = 1.9;
      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(peak * 0.30, t0);
      hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.013);
      hSrc.connect(hBp);
      hBp.connect(hGain);
      hGain.connect(spatial.input);
      hSrc.start(t0, Math.random() * 2.0, 0.016);
      nodes.push(hSrc, hBp, hGain);
      sources.push(hSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscTri,
      cleaned: false,
    });
  }

  // Crystalline Celesta / Edo Furin:
  // Inharmonic bell partials 1 : 2.756 : 5.404 with decays 1.8s / 0.6s / 0.25s.
  function spawnCelesta({
    freq,
    time,
    velocity = 0.6,
    normX = 0.5,
    bus = musicBus,
    wet = 0.56,
    decayScale = 1.0,
    lowpassHz = 3400,
    attack = 0.006,
    partialScale = 1.0,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const att = clamp(attack, 0.004, 0.025);
    const basePeak = 0.088 * vel;
    const d1 = 1.8 * decayScale;
    const d2 = 0.6 * decayScale;
    const d3 = 0.25 * decayScale;
    const stopAt = t0 + d1 + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(1.0, t0);
    const nodes = [...spatial.nodes, outGain];
    const cutHz = lowpassHz > 0 ? lowpassHz : 3400;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cutHz;
    lp.Q.value = 0.72;
    outGain.connect(lp);
    lp.connect(spatial.input);
    nodes.push(lp);

    const osc1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(basePeak, t0 + att);
    g1.gain.exponentialRampToValueAtTime(0.0001, t0 + d1);
    osc1.connect(g1);
    g1.connect(outGain);
    osc1.start(t0);
    osc1.stop(stopAt);

    nodes.push(osc1, g1);
    const sources = [osc1];
    const nyquist = ctx.sampleRate * 0.44;

    if (freq * 2.756 < nyquist) {
      const osc2 = ctx.createOscillator();
      const g2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2.756, t0);
      g2.gain.setValueAtTime(0.0001, t0);
      g2.gain.linearRampToValueAtTime(basePeak * 0.20 * partialScale, t0 + Math.max(0.005, att * 0.9));
      g2.gain.exponentialRampToValueAtTime(0.0001, t0 + d2);
      osc2.connect(g2);
      g2.connect(outGain);
      osc2.start(t0);
      osc2.stop(t0 + d2 + 0.04);
      nodes.push(osc2, g2);
      sources.push(osc2);
    }

    if (activeVoices.length < MAX_VOICES - 3 && freq * 5.404 < nyquist) {
      const osc3 = ctx.createOscillator();
      const g3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(freq * 5.404, t0);
      g3.gain.setValueAtTime(0.0001, t0);
      g3.gain.linearRampToValueAtTime(basePeak * 0.045 * partialScale, t0 + Math.max(0.005, att * 0.85));
      g3.gain.exponentialRampToValueAtTime(0.0001, t0 + d3);
      osc3.connect(g3);
      g3.connect(outGain);
      osc3.start(t0);
      osc3.stop(t0 + d3 + 0.04);
      nodes.push(osc3, g3);
      sources.push(osc3);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: osc1,
      cleaned: false,
    });
  }

  // Warm Sub-Bass Root (sine through 180Hz LPF)
  function spawnSubRoot(midi, time, velocity, decay, targetBus) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + decay + 0.08;
    const osc = ctx.createOscillator();
    const lpf = ctx.createBiquadFilter();
    const outGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToHz(midi), t0);
    lpf.type = 'lowpass';
    lpf.frequency.value = 180;

    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.11 * velocity, t0 + 0.055);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

    osc.connect(lpf);
    lpf.connect(outGain);
    outGain.connect(targetBus);
    osc.start(t0);
    osc.stop(stopAt);

    registerVoice({
      stopAt,
      outGain,
      nodes: [osc, lpf, outGain],
      sources: [osc],
      primarySource: osc,
      protected: true,
      cleaned: false,
    });
  }

  // Phase-4 & Phase-Unlock Lush Pad Swell (2 triangles ±7c + sub-octave sine)
  // When customDest is omitted, routes through shared padFilter (Layer 4).
  // When standaloneFilter is true, builds a dedicated 1100Hz LPF -> musicBus + 0.48 reverbSend
  // so Phase 1-3 unlocks bloom warmly even while Layer 4 is muted!
  function spawnPadSwell(chordSpec, time, attack, decay, peak, customDest, standaloneFilter = false, cutoffHz = 1100) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + attack + decay + 0.08;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);

    const nodes = [outGain];
    if (standaloneFilter) {
      const localLpf = ctx.createBiquadFilter();
      localLpf.type = 'lowpass';
      localLpf.frequency.value = cutoffHz;
      localLpf.Q.value = 0.7;
      const wetSend = ctx.createGain();
      const stageVis = customDest ? clamp(getEffectiveStage() - 1, 0, 1) : 1.0;
      wetSend.gain.value = 0.44 * stageVis;
      outGain.connect(localLpf);
      localLpf.connect(customDest || musicBus);
      if (reverbSend && wetSend.gain.value > 0.01) {
        localLpf.connect(wetSend);
        wetSend.connect(reverbSend);
      }
      nodes.push(localLpf, wetSend);
    } else {
      outGain.connect(customDest || padFilter || musicBus);
    }

    const sources = [];

    // Sub-octave warm foundation
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(midiToHz(chordSpec.bass), t0);
    subGain.gain.value = 0.52;
    subOsc.connect(subGain);
    subGain.connect(outGain);
    subOsc.start(t0);
    subOsc.stop(stopAt);
    nodes.push(subOsc, subGain);
    sources.push(subOsc);

    // Dual detuned triangles (±7 cents) across core warm pad tones
    for (let i = 0; i < 3; i++) {
      const m = chordSpec.pad[i + 1] || chordSpec.pad[i];
      const hz = midiToHz(m);
      const oA = ctx.createOscillator();
      const oB = ctx.createOscillator();
      oA.type = 'triangle';
      oB.type = 'triangle';
      oA.frequency.setValueAtTime(hz, t0);
      oB.frequency.setValueAtTime(hz, t0);
      oA.detune.value = -7;
      oB.detune.value = 7;
      const vGain = ctx.createGain();
      vGain.gain.value = 0.24;
      oA.connect(vGain);
      oB.connect(vGain);
      vGain.connect(outGain);
      oA.start(t0);
      oB.start(t0);
      oA.stop(stopAt);
      oB.stop(stopAt);
      nodes.push(oA, oB, vGain);
      sources.push(oA, oB);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: subOsc,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 1: Warm Plucked Nylon Acoustic Guitar (triangle + sine + 190Hz body resonance + 8ms finger pluck)
  function spawnNylonGuitar({
    freq,
    time,
    velocity = 0.5,
    decay = 1.55,
    normX = 0.5,
    bus = musicBus,
    wet = 0.36,
    accent = false,
    lpfStart = 0,
    attack = 0.004,
  }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.05, 1.0);
    const att = clamp(attack, 0.003, 0.030);
    const peak = 0.092 * vel;
    const stopAt = t0 + decay + 0.06;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + att);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);
    outGain.connect(spatial.input);

    // 190Hz acoustic wooden body resonance peak
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = 'peaking';
    bodyPeak.frequency.value = 190;
    bodyPeak.Q.value = 1.8;
    bodyPeak.gain.value = 4.2;
    bodyPeak.connect(outGain);

    // String pluck brightness sweep
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.Q.value = 0.9;
    const startCut = lpfStart > 0 ? lpfStart : lerp(1350, accent ? 2550 : 2150, vel);
    lpf.frequency.setValueAtTime(startCut, t0);
    lpf.frequency.exponentialRampToValueAtTime(480, t0 + 0.32);
    lpf.connect(bodyPeak);

    const oscTri = ctx.createOscillator();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    const sinGain = ctx.createGain();
    sinGain.gain.value = 0.44;

    oscTri.connect(lpf);
    oscSin.connect(sinGain);
    sinGain.connect(lpf);

    oscTri.start(t0);
    oscSin.start(t0);
    oscTri.stop(stopAt);
    oscSin.stop(stopAt);

    const nodes = [...spatial.nodes, outGain, bodyPeak, lpf, oscTri, oscSin, sinGain];
    const sources = [oscTri, oscSin];

    // 8ms finger-on-nylon pluck transient when polyphony has headroom (skipped for soft-attack SFX)
    if (noiseBuffer && vel >= 0.24 && att < 0.010 && activeVoices.length < MAX_VOICES - 4) {
      const pSrc = ctx.createBufferSource();
      pSrc.buffer = noiseBuffer;
      const pBp = ctx.createBiquadFilter();
      pBp.type = 'bandpass';
      pBp.frequency.value = 1420;
      pBp.Q.value = 1.9;
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.0001, t0);
      pGain.gain.linearRampToValueAtTime(peak * 0.24, t0 + 0.002);
      pGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.010);
      pSrc.connect(pBp);
      pBp.connect(pGain);
      pGain.connect(spatial.input);
      pSrc.start(t0, Math.random() * 2.0, 0.014);
      nodes.push(pSrc, pBp, pGain);
      sources.push(pSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscTri,
      cleaned: false,
    });
  }

  // Instrument 2: Warm Upright / Finger Bass (sine + soft 2nd harmonic through 320Hz LPF)
  function spawnFingerBass({ midi, time, velocity = 0.72, dur = 0.65, bus = musicBus }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.1, 1.0);
    const freq = midiToHz(midi);
    const stopAt = t0 + dur + 0.08;

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 320;
    lpf.Q.value = 0.85;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.132 * vel, t0 + 0.012);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t0);
    osc1.connect(lpf);

    const osc2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, t0);
    g2.gain.setValueAtTime(0.24, t0);
    g2.gain.exponentialRampToValueAtTime(0.05, t0 + Math.min(dur * 0.7, 0.35));
    osc2.connect(g2);
    g2.connect(lpf);

    lpf.connect(outGain);
    outGain.connect(bus);
    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(stopAt);
    osc2.stop(stopAt);

    registerVoice({
      stopAt,
      outGain,
      nodes: [osc1, osc2, g2, lpf, outGain],
      sources: [osc1, osc2],
      primarySource: osc1,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 3: Soft Acoustic Percussion ('shaker', 'rim', 'kick')
  function spawnSoftPerc({ kind = 'shaker', time, velocity = 0.5, normX = 0.5, bus = musicBus }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.08, 1.0);

    if (kind === 'kick') {
      const stopAt = t0 + 0.42;
      const spatial = createSpatialNode(0.5, bus, 0.10, reverbSend);
      const osc = ctx.createOscillator();
      const lpf = ctx.createBiquadFilter();
      const outGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(86, t0);
      osc.frequency.exponentialRampToValueAtTime(40, t0 + 0.18);
      lpf.type = 'lowpass';
      lpf.frequency.value = 165;
      outGain.gain.setValueAtTime(0.0001, t0);
      outGain.gain.linearRampToValueAtTime(0.088 * vel, t0 + 0.010);
      outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
      osc.connect(lpf);
      lpf.connect(outGain);
      outGain.connect(spatial.input);
      osc.start(t0);
      osc.stop(stopAt);
      registerVoice({
        stopAt,
        outGain,
        nodes: [...spatial.nodes, osc, lpf, outGain],
        sources: [osc],
        primarySource: osc,
        cleaned: false,
      });
      return;
    }

    if (kind === 'rim') {
      const stopAt = t0 + 0.09;
      const spatial = createSpatialNode(normX, bus, 0.24, reverbSend);
      const outGain = ctx.createGain();
      outGain.gain.setValueAtTime(0.0001, t0);
      outGain.gain.linearRampToValueAtTime(0.036 * vel, t0 + 0.002);
      outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      outGain.connect(spatial.input);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(820, t0);
      osc.frequency.exponentialRampToValueAtTime(440, t0 + 0.022);
      osc.connect(outGain);
      osc.start(t0);
      osc.stop(stopAt);

      const nodes = [...spatial.nodes, outGain, osc];
      const sources = [osc];
      if (noiseBuffer) {
        const nSrc = ctx.createBufferSource();
        nSrc.buffer = noiseBuffer;
        const nBp = ctx.createBiquadFilter();
        nBp.type = 'bandpass';
        nBp.frequency.value = 1650;
        nBp.Q.value = 3.2;
        const nG = ctx.createGain();
        nG.gain.setValueAtTime(0.55, t0);
        nG.gain.exponentialRampToValueAtTime(0.01, t0 + 0.016);
        nSrc.connect(nBp);
        nBp.connect(nG);
        nG.connect(outGain);
        nSrc.start(t0, Math.random() * 2.0, 0.020);
        nodes.push(nSrc, nBp, nG);
        sources.push(nSrc);
      }
      registerVoice({
        stopAt,
        outGain,
        nodes,
        sources,
        primarySource: osc,
        cleaned: false,
      });
      return;
    }

    // 'shaker': soft brushed pink noise
    if (!noiseBuffer) return;
    const stopAt = t0 + 0.08;
    const spatial = createSpatialNode(normX, bus, 0.18, reverbSend);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 4100;
    bp.Q.value = 1.6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5000;
    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(0.022 * vel, t0 + 0.006);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    src.connect(bp);
    bp.connect(lp);
    lp.connect(outGain);
    outGain.connect(spatial.input);
    src.start(t0, Math.random() * 2.2, 0.065);
    registerVoice({
      stopAt,
      outGain,
      nodes: [...spatial.nodes, src, bp, lp, outGain],
      sources: [src],
      primarySource: src,
      cleaned: false,
    });
  }

  // Instrument 4: Lush Bowed String / Cello Swell (2 detuned warm sawtooths through 900-1350Hz LPF + slow vibrato)
  function spawnWarmStrings({ chordSpec, time, attack = 0.78, decay = 2.6, peak = 0.036, customDest, cutoffHz = 1120 }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const stopAt = t0 + attack + decay + 0.08;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + attack);
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);

    const formantLpf = ctx.createBiquadFilter();
    formantLpf.type = 'lowpass';
    formantLpf.Q.value = 0.75;
    formantLpf.frequency.setValueAtTime(cutoffHz * 0.65, t0);
    formantLpf.frequency.linearRampToValueAtTime(cutoffHz, t0 + attack);
    outGain.connect(formantLpf);
    formantLpf.connect(customDest || padFilter || musicBus);

    // Subtle slow bow vibrato
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 4.8;
    vibGain.gain.value = 7;
    vibOsc.connect(vibGain);
    vibOsc.start(t0);
    vibOsc.stop(stopAt);

    const nodes = [outGain, formantLpf, vibOsc, vibGain];
    const sources = [vibOsc];
    const stringNotes = [chordSpec.bass + 12, chordSpec.pad[1], chordSpec.pad[2]];
    let primary = null;

    for (let i = 0; i < stringNotes.length; i++) {
      const hz = midiToHz(stringNotes[i]);
      const oA = ctx.createOscillator();
      const oB = ctx.createOscillator();
      oA.type = 'sawtooth';
      oB.type = 'sawtooth';
      oA.frequency.setValueAtTime(hz, t0);
      oB.frequency.setValueAtTime(hz, t0);
      oA.detune.value = -9;
      oB.detune.value = 9;
      vibGain.connect(oA.detune);
      vibGain.connect(oB.detune);

      const vGain = ctx.createGain();
      vGain.gain.value = i === 0 ? 0.30 : 0.22;
      oA.connect(vGain);
      oB.connect(vGain);
      vGain.connect(outGain);
      oA.start(t0);
      oB.start(t0);
      oA.stop(stopAt);
      oB.stop(stopAt);
      if (!primary) primary = oA;
      nodes.push(oA, oB, vGain);
      sources.push(oA, oB);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: primary,
      protected: true,
      cleaned: false,
    });
  }

  // Instrument 5: Expressive Breathy Bamboo Flute / Ocarina Lead (sine + soft breath noise + delayed 5.2Hz vibrato)
  function spawnFluteLead({ freq, time, velocity = 0.5, dur = 0.65, normX = 0.5, bus = musicBus, wet = 0.50 }) {
    if (!ctx || ctx.state === 'closed') return;
    const t0 = Math.max(ctx.currentTime + 0.002, time);
    const vel = clamp(velocity, 0.08, 1.0);
    const peak = 0.072 * vel;
    const stopAt = t0 + dur + 0.24;

    const spatial = createSpatialNode(normX, bus, wet, reverbSend);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 2600;
    lpf.Q.value = 0.7;

    const outGain = ctx.createGain();
    outGain.gain.setValueAtTime(0.0001, t0);
    outGain.gain.linearRampToValueAtTime(peak, t0 + 0.045);
    outGain.gain.setValueAtTime(peak * 0.90, t0 + Math.max(0.06, dur * 0.72));
    outGain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.20);
    outGain.connect(lpf);
    lpf.connect(spatial.input);

    const oscSin = ctx.createOscillator();
    oscSin.type = 'sine';
    oscSin.frequency.setValueAtTime(freq, t0);
    oscSin.connect(outGain);

    const oscTri = ctx.createOscillator();
    const triGain = ctx.createGain();
    oscTri.type = 'triangle';
    oscTri.frequency.setValueAtTime(freq, t0);
    triGain.gain.value = 0.14;
    oscTri.connect(triGain);
    triGain.connect(outGain);

    // Delayed 5.2Hz expressive vibrato
    const vibOsc = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vibOsc.type = 'sine';
    vibOsc.frequency.value = 5.2;
    vibGain.gain.setValueAtTime(0, t0);
    vibGain.gain.linearRampToValueAtTime(12, t0 + 0.18);
    vibOsc.connect(vibGain);
    vibGain.connect(oscSin.detune);
    vibGain.connect(oscTri.detune);

    oscSin.start(t0);
    oscTri.start(t0);
    vibOsc.start(t0);
    oscSin.stop(stopAt);
    oscTri.stop(stopAt);
    vibOsc.stop(stopAt);

    const nodes = [...spatial.nodes, lpf, outGain, oscSin, oscTri, triGain, vibOsc, vibGain];
    const sources = [oscSin, oscTri, vibOsc];

    // Soft breath noise air chiff
    if (noiseBuffer && activeVoices.length < MAX_VOICES - 4) {
      const bSrc = ctx.createBufferSource();
      bSrc.buffer = noiseBuffer;
      const bBp = ctx.createBiquadFilter();
      bBp.type = 'bandpass';
      bBp.frequency.value = clamp(freq * 1.35, 900, 2400);
      bBp.Q.value = 2.2;
      const bGain = ctx.createGain();
      bGain.gain.setValueAtTime(0.0001, t0);
      bGain.gain.linearRampToValueAtTime(0.011 * vel, t0 + 0.038);
      bGain.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur, 0.35));
      bSrc.connect(bBp);
      bBp.connect(bGain);
      bGain.connect(spatial.input);
      bSrc.start(t0, Math.random() * 1.8, Math.min(dur + 0.04, 0.40));
      nodes.push(bSrc, bBp, bGain);
      sources.push(bSrc);
    }

    registerVoice({
      stopAt,
      outGain,
      nodes,
      sources,
      primarySource: oscSin,
      cleaned: false,
    });
  }

  // --- 75 BPM 32-Bar Japanese Royal-Road Band Sequencer ---

  function isLayerAudible(idx) {
    const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);
    return computeStemTarget(idx, getEffectiveStage(), afterglow) > 0.015 || layerShadow[idx] > 0.015;
  }

  function scheduleSixteenthStep(step, stepTime) {
    const stepInBar = step % 16;
    const barNum = Math.floor(step / 16);
    const chordIdx = barNum % SONG_BARS;
    const cycleNum = Math.floor(barNum / SONG_BARS);
    const effStage = getEffectiveStage();
    const movIdx = getMovementIdx();
    const mov = MOVEMENTS[movIdx];
    const chord = mov.chords[chordIdx];

    const inFinaleFanfare = stepTime < finaleFanfareUntil;
    const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);
    const afterglowScale = lerp(1.0, 0.84, afterglow);
    const lpfGlow = lerp(1.0, 0.84, afterglow);
    const phraseVel = getPhraseContour(stepInBar, chordIdx) * afterglowScale;
    const isOff16th = (stepInBar & 1) === 1;
    const swingOffset = isOff16th ? 0.009 : 0; // +9ms subtle 16th-note micro-swing
    const rubato = getRubatoOffset(stepInBar, chordIdx);
    const playTime = stepTime + 0.012 + swingOffset + rubato;
    const gridTime = stepTime + 0.004 + swingOffset;

    if (inFinaleFanfare) {
      // Gracefully duck loop (~-6dB via layerGains + suppress competing leads/perc) while keeping subtle F# harmonic continuity
      if (isLayerAudible(1) && (stepInBar === 0 || stepInBar === 8)) {
        const contMidi = stepInBar === 0 ? 54 : 61;
        spawnNylonGuitar({
          freq: midiToHz(contMidi),
          time: playTime,
          velocity: 0.22,
          decay: 1.5,
          normX: stepInBar === 0 ? 0.35 : 0.65,
          bus: layerGains[1],
          wet: 0.42,
          accent: false,
          lpfStart: 1350,
        });
      }
      return;
    }

    // Stem 0: Felt Piano (0-1 warm solo lead, 2-3 bright-octave lead, 4-5 gentle block chords, 6-7 octave reunion)
    if (isLayerAudible(0)) {
      if (movIdx === 0) {
        if (stepInBar === 0 && barNum % 2 === 0) {
          spawnFeltEP({
            freq: midiToHz(chord.breath[0]),
            time: stepTime + 0.004,
            velocity: 0.24 * afterglowScale,
            decay: 2.8,
            normX: 0.36,
            bus: layerGains[0],
            wet: 0.46,
            attack: 0.016,
            hammer: false,
            lpfStart: 1450 * lpfGlow,
            lpfEnd: 540,
          });
        }
        if (stepInBar % 2 === 0) {
          const slot8 = stepInBar >> 1;
          const leadMidi = mov.lead[chordIdx][slot8];
          if (leadMidi > 0) {
            const leadVel = clamp((slot8 === 0 || leadMidi >= 75 ? 0.60 : 0.56) * (0.90 + 0.10 * phraseVel), 0.54, 0.64) * afterglowScale;
            const leadCut = (leadMidi >= 75 ? 3160 : 2880) * lpfGlow;
            spawnFeltEP({
              freq: midiToHz(leadMidi),
              time: playTime,
              velocity: leadVel,
              decay: 2.75,
              normX: 0.48 + (slot8 % 3) * 0.04,
              bus: layerGains[0],
              wet: 0.48,
              attack: 0.007,
              hammer: true,
              lpfStart: leadCut,
              lpfEnd: 720,
            });
          }
        }
      } else if (movIdx === 1) {
        // Realms 2-3: Play CORE_THEME_LEAD in original bright octave (no down-octave burying)
        if (stepInBar % 2 === 0) {
          const slot8 = stepInBar >> 1;
          const leadMidi = mov.lead[chordIdx][slot8];
          if (leadMidi > 0) {
            const leadVel = clamp((slot8 === 0 || leadMidi >= 75 ? 0.58 : 0.54) * (0.90 + 0.10 * phraseVel), 0.50, 0.62) * afterglowScale;
            const leadCut = (leadMidi >= 75 ? 3080 : 2820) * lpfGlow;
            spawnFeltEP({
              freq: midiToHz(leadMidi),
              time: playTime,
              velocity: leadVel,
              decay: 2.7,
              normX: 0.48 + (slot8 % 3) * 0.04,
              bus: layerGains[0],
              wet: 0.50,
              attack: 0.008,
              hammer: true,
              lpfStart: leadCut,
              lpfEnd: 700,
            });
          }
        }
      } else if (movIdx === 2) {
        // Realms 4-5: Gentle felt piano block chords supporting bamboo flute lead
        if (stepInBar === 0) {
          for (let i = 0; i < 3; i++) {
            const chordMidi = chord.voicing[i];
            if (chordMidi) {
              spawnFeltEP({
                freq: midiToHz(chordMidi),
                time: playTime + i * 0.016,
                velocity: clamp((0.22 - i * 0.02) * phraseVel, 0.12, 0.28),
                decay: 2.4,
                normX: 0.36 + i * 0.12,
                bus: layerGains[0],
                wet: 0.48,
                attack: 0.014,
                hammer: false,
                lpfStart: 1580 * lpfGlow,
                lpfEnd: 560,
              });
            }
          }
        } else if (stepInBar === 8) {
          spawnFeltEP({
            freq: midiToHz(chord.voicing[2]),
            time: playTime,
            velocity: clamp(0.17 * phraseVel, 0.10, 0.24),
            decay: 1.9,
            normX: 0.58,
            bus: layerGains[0],
            wet: 0.48,
            attack: 0.014,
            hammer: false,
            lpfStart: 1500 * lpfGlow,
            lpfEnd: 540,
          });
        }
      } else if (movIdx === 3 && stepInBar % 2 === 0) {
        const slot8 = stepInBar >> 1;
        const leadMidi = mov.lead[chordIdx][slot8];
        if (leadMidi > 0) {
          const isPeak = leadMidi >= 75;
          spawnFeltEP({
            freq: midiToHz(leadMidi),
            time: playTime,
            velocity: clamp((isPeak ? 0.58 : 0.53) * (0.90 + 0.10 * phraseVel), 0.48, 0.63) * afterglowScale,
            decay: 2.8,
            normX: 0.45 + (slot8 % 3) * 0.05,
            bus: layerGains[0],
            wet: 0.52,
            attack: 0.008,
            hammer: isPeak && afterglow < 0.5,
            lpfStart: (leadMidi >= 80 ? 2950 : 2760) * lpfGlow,
            lpfEnd: 700,
          });
          if (afterglow < 0.65) {
            spawnFeltEP({
              freq: midiToHz(leadMidi - 12),
              time: playTime + 0.005,
              velocity: clamp(0.28 * phraseVel * (1 - afterglow * 0.4), 0.10, 0.36),
              decay: 2.45,
              normX: 0.55,
              bus: layerGains[0],
              wet: 0.46,
              attack: 0.012,
              hammer: false,
              lpfStart: 1850 * lpfGlow,
            });
          }
        }
      }
    }

    // Stem 1: Warm Nylon Acoustic Guitar Sparse Lyrical Arpeggio (open space for lead melody)
    if (isLayerAudible(1) && stepInBar % 2 === 0) {
      const slot8 = stepInBar >> 1;
      const playSlot = effStage <= 5.5
        ? (slot8 === 0 || slot8 === 2 || slot8 === 3 || slot8 === 5 || slot8 === 6)
        : (slot8 === 0 || slot8 === 3 || slot8 === 5);
      if (playSlot) {
        const pickMap = [0, 2, 1, 4, 0, 5, 6, 7];
        const arpMidi = chord.arp[pickMap[slot8]];
        const isAccent = slot8 === 0 || slot8 === 3;
        const velMap = [0.48, 0.32, 0.36, 0.42, 0.30, 0.36, 0.34, 0.30];
        spawnNylonGuitar({
          freq: midiToHz(arpMidi),
          time: playTime,
          velocity: clamp(velMap[slot8] * phraseVel, 0.16, 0.56),
          decay: slot8 === 0 ? 1.95 : 1.45,
          normX: 0.28 + ((slot8 * 3 + chordIdx) % 5) * 0.11,
          bus: layerGains[1],
          wet: 0.36,
          accent: isAccent,
        });
      }
    }

    // Stem 2: Warm Walking Finger Bass (dotted-quarter + eighth forward momentum)
    if (isLayerAudible(2)) {
      if (stepInBar === 0) {
        spawnFingerBass({ midi: chord.bass, time: gridTime, velocity: 0.78 * afterglowScale, dur: 0.88, bus: layerGains[2] });
      } else if (stepInBar === 6) {
        spawnFingerBass({ midi: chord.bass + 7, time: gridTime, velocity: 0.58 * afterglowScale, dur: 0.42, bus: layerGains[2] });
      } else if (stepInBar === 8) {
        spawnFingerBass({ midi: chord.bass, time: gridTime, velocity: 0.64 * afterglowScale, dur: 0.62, bus: layerGains[2] });
      } else if (stepInBar === 14) {
        const walkMidi = chordIdx % 2 === 0 ? chord.arp[1] - 12 : chord.bass + 5;
        spawnFingerBass({
          midi: walkMidi < 34 ? walkMidi + 12 : walkMidi,
          time: gridTime,
          velocity: 0.54 * afterglowScale,
          dur: 0.34,
          bus: layerGains[2],
        });
      }
    }

    // Stem 3: Warm Strings Supporting Sustained Notes & Scene 2-3 Rest-Beat Furin Chimes
    if (isLayerAudible(3)) {
      if (stepInBar === 0 && (movIdx === 1 || movIdx === 3 || chordIdx % 2 === 0)) {
        spawnWarmStrings({
          chordSpec: chord,
          time: stepTime + 0.01,
          attack: 0.68,
          decay: 2.95,
          peak: (movIdx === 1 ? 0.032 : 0.038) * afterglowScale,
          customDest: layerGains[3],
          cutoffHz: movIdx === 1 ? 1060 : 1180,
        });
      }
      // Very light Edo glass furin chime in Realms 2-3 strictly on rest beats
      if (effStage >= 1.8 && effStage <= 3.8 && (stepInBar === 4 || stepInBar === 12)) {
        const slot8 = stepInBar >> 1;
        const isRestBeat = mov.lead[chordIdx][slot8] === 0 && (slot8 === 0 || mov.lead[chordIdx][slot8 - 1] === 0);
        if (isRestBeat) {
          const pool = MOVEMENT_POOLS[movIdx][chordIdx].furin;
          const bellMidi = pool[(chordIdx + barNum + (stepInBar === 4 ? 1 : 2)) % pool.length] || CHIME_NOTES[chordIdx % CHIME_NOTES.length];
          spawnCelesta({
            freq: midiToHz(bellMidi),
            time: playTime,
            velocity: 0.13 * phraseVel,
            normX: stepInBar === 4 ? 0.34 : 0.68,
            bus: layerGains[3],
            wet: 0.66,
            decayScale: 1.05,
            lowpassHz: 2600 * lpfGlow,
            attack: 0.008,
          });
        }
      }
    }

    // Stem 4: Soft Acoustic Percussion (gentle upbeat shaker + wooden rim + heartbeat taiko kick)
    if (isLayerAudible(4)) {
      if (stepInBar === 0 || stepInBar === 6 || (stepInBar === 10 && (barNum % 2 === 1 || effStage >= 4.0))) {
        spawnSoftPerc({
          kind: 'kick',
          time: gridTime,
          velocity: (stepInBar === 0 ? 0.72 : stepInBar === 6 ? 0.42 : 0.48) * afterglowScale,
          bus: layerGains[4],
        });
      }
      if (stepInBar === 4 || stepInBar === 12) {
        spawnSoftPerc({
          kind: 'rim',
          time: gridTime,
          velocity: 0.48 * afterglowScale,
          normX: stepInBar === 4 ? 0.42 : 0.58,
          bus: layerGains[4],
        });
      }
      if (stepInBar === 2 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
        spawnSoftPerc({
          kind: 'shaker',
          time: gridTime,
          velocity: (stepInBar === 2 || stepInBar === 10 ? 0.34 : 0.26) * afterglowScale,
          normX: 0.62,
          bus: layerGains[4],
        });
      }
    }

    // Stem 5: Expressive Bamboo Flute Lead (Scenes 4-5 CORE_THEME_LEAD + 6-7 sustained call/response)
    if (isLayerAudible(5) && stepInBar % 2 === 0) {
      const slot8 = stepInBar >> 1;
      if (movIdx === 2) {
        const noteMidi = mov.lead[chordIdx][slot8];
        if (noteMidi > 0) {
          let sustainSlots = 0;
          for (let s = slot8 + 1; s < 8 && mov.lead[chordIdx][s] === 0; s++) {
            sustainSlots += 1;
          }
          const fluteDur = 0.44 + sustainSlots * 0.34;
          const fluteVel = clamp((noteMidi >= 75 ? 0.65 : 0.59) * (0.94 + 0.08 * phraseVel), 0.56, 0.68) * afterglowScale;
          spawnFluteLead({
            freq: midiToHz(noteMidi),
            time: playTime,
            velocity: fluteVel,
            dur: fluteDur,
            normX: 0.46 + (slot8 % 4) * 0.04,
            bus: layerGains[5],
            wet: 0.52,
          });
        } else if (effStage >= 4.6 && cycleNum % 2 === 1 && slot8 === 6 && mov.lead[chordIdx][5] === 0) {
          // Rare subtle Scene 5 starlight sparkle strictly on breath rests
          spawnCelesta({
            freq: midiToHz(chord.pin[2]),
            time: playTime + 0.006,
            velocity: 0.14 * phraseVel,
            normX: 0.72,
            bus: layerGains[5],
            wet: 0.68,
            decayScale: 0.9,
            lowpassHz: 2500,
            attack: 0.008,
          });
        }
      } else if (movIdx === 3 && (slot8 === 5 || slot8 === 6) && mov.lead[chordIdx][slot8] === 0 && mov.lead[chordIdx][slot8 - 1] === 0) {
        // Tender sustained call/response phrase answer in Scenes 6-7 rest gaps
        const answerMidi = chord.pin[slot8 === 5 ? 1 : 2];
        spawnFluteLead({
          freq: midiToHz(answerMidi),
          time: playTime,
          velocity: 0.38 * phraseVel,
          dur: 0.72,
          normX: 0.66,
          bus: layerGains[5],
          wet: 0.56,
        });
      }
    }

    // Stem 6: Scene 3 Soft Rhodes & Scenes 6-7 Reunion Counter-Melody
    if (isLayerAudible(6)) {
      if (movIdx === 1 && stepInBar === 0) {
        for (let i = 0; i < 3; i++) {
          spawnFeltEP({
            freq: midiToHz(chord.voicing[i]),
            time: playTime + i * 0.022,
            velocity: clamp(0.16 * phraseVel, 0.08, 0.22),
            decay: 2.3,
            normX: 0.36 + i * 0.10,
            bus: layerGains[6],
            wet: 0.48,
            attack: 0.014,
            hammer: false,
            lpfStart: 1650 * lpfGlow,
          });
        }
      } else if (movIdx === 3 && stepInBar % 2 === 0) {
        const slot8 = stepInBar >> 1;
        const cMidi = COUNTER_MOTIF_32[chordIdx][slot8];
        if (cMidi > 0) {
          spawnFeltEP({
            freq: midiToHz(cMidi),
            time: playTime + 0.004,
            velocity: clamp(0.26 * phraseVel, 0.12, 0.34),
            decay: 2.45,
            normX: 0.32 + (slot8 % 3) * 0.14,
            bus: layerGains[6],
            wet: 0.48,
            attack: 0.012,
            hammer: false,
            lpfStart: 1850 * lpfGlow,
          });
        }
      }
    }

    // Stem 7: Stage 7 Climax Lush Bowed Strings Pad
    if (isLayerAudible(7) && stepInBar === 0) {
      spawnWarmStrings({
        chordSpec: chord,
        time: stepTime + 0.006,
        attack: 0.95,
        decay: 2.95,
        peak: 0.044 * afterglowScale,
        customDest: padFilter,
        cutoffHz: 1220,
      });
    }
  }

  // Rural summer night cricket chirp train (4.3kHz, 3-4 x 18ms pulses, panned ±0.7)
  function spawnNightCricket(panNormX, delayOffset = 0, volScale = 1.0) {
    if (!canPlay()) return;
    const t0 = ctx.currentTime + 0.01 + delayOffset;
    const pulses = 3 + (Math.random() < 0.45 ? 1 : 0);
    const period = 0.029;
    const stopAt = t0 + pulses * period + 0.05;

    const spatial = createSpatialNode(panNormX, ambBus, 0.22, reverbSend);
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(4260 + Math.random() * 110, t0);
    env.gain.setValueAtTime(0.00001, t0);

    const peak = (0.0065 + Math.random() * 0.0045) * volScale;
    for (let p = 0; p < pulses; p++) {
      const ps = t0 + p * period;
      env.gain.setValueAtTime(0.00001, ps);
      env.gain.linearRampToValueAtTime(peak, ps + 0.0035);
      env.gain.setValueAtTime(peak * 0.88, ps + 0.0125);
      env.gain.exponentialRampToValueAtTime(0.00001, ps + 0.0185);
    }

    osc.connect(env);
    env.connect(spatial.input);
    osc.start(t0);
    osc.stop(stopAt);

    registerVoice({
      stopAt,
      outGain: env,
      nodes: [...spatial.nodes, osc, env],
      sources: [osc],
      primarySource: osc,
      cleaned: false,
    });
  }

  // --- Public Locked API Methods (all no-throw, safe defaults) ---

  function syncMute() {
    if (!ctx || !masterGain || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setTargetAtTime(state.muted ? 0.00001 : 0.80, now, 0.07);
    if (state.muted) {
      if (chargeRig) {
        chargeRig.env.gain.setTargetAtTime(0.00001, now, 0.04);
        wasCharging = false;
        chargeMilestone = 0;
      }
      if (glideRig) {
        glideRig.gain.gain.setTargetAtTime(0.00001, now, 0.05);
      }
    }
  }

  function unlock() {
    try {
      if (!initGraph() || !ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      state.audioStarted = true;
      syncMute();
    } catch (_) {}
  }

  function setMuted(b = false) {
    try {
      state.muted = Boolean(b);
      if (!state.muted) unlock();
      syncMute();
    } catch (_) {}
  }

  function playWaterRipple(normX = 0.5, strength = 0.7) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastWaterAt < 0.26) return;
      lastWaterAt = now;

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const str = clamp(Number.isFinite(strength) ? strength : 0.7, 0.15, 1.25);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].ripple;
      let noteIdx = clamp(Math.round(nx * (pool.length - 1)), 0, pool.length - 1);
      if (noteIdx === lastWaterNoteIdx && pool.length > 1) {
        noteIdx = noteIdx < pool.length - 1 ? noteIdx + 1 : noteIdx - 1;
      }
      lastWaterNoteIdx = noteIdx;
      const freq = midiToHz(pool[noteIdx]);

      // Gentle velvet felt-EP droplet ornament (softened attack slope & warm LPF)
      spawnFeltEP({
        freq,
        time: now,
        velocity: clamp((0.18 + str * 0.14) * beatGain, 0.14, 0.36),
        decay: 1.9,
        normX: nx,
        bus: sfxBus,
        wet: 0.54,
        attack: 0.018,
        hammer: false,
        lpfStart: 1280 * beatCut,
        lpfEnd: 480,
      });
    } catch (_) {}
  }

  function playStarHarp(normY = 0.4, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastStarHarpAt < 0.26) return;
      const withinCombo = now - lastStarHarpAt <= 3.0;
      lastStarHarpAt = now;

      const ny = clamp(Number.isFinite(normY) ? normY : 0.4, 0, 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const chordRootPc = MOVEMENTS[movIdx].chords[cIdx].bass % 12;

      let chosenMidi;
      if (withinCombo) {
        starComboStep++;
        let nextIdx = 0;
        for (let i = 0; i < pool.length; i++) {
          if (pool[i] > lastStarMidi) {
            nextIdx = i;
            break;
          }
          nextIdx = pool.length - 1;
        }
        if (starComboStep % 3 === 0) {
          const fifthPc = (chordRootPc + 7) % 12;
          for (let i = Math.max(3, nextIdx); i < pool.length; i++) {
            const pc = pool[i] % 12;
            if (pc === chordRootPc || pc === fifthPc) {
              nextIdx = i;
              break;
            }
          }
        }
        chosenMidi = pool[clamp(nextIdx, 0, pool.length - 1)];
      } else {
        starComboStep = 1;
        const baseIdx = clamp(Math.round((1 - ny) * (pool.length - 4)), 0, Math.max(0, pool.length - 4));
        chosenMidi = pool[baseIdx];
      }

      lastStarMidi = chosenMidi >= pool[pool.length - 1] ? pool[Math.floor(pool.length * 0.35)] : chosenMidi;

      // Soft warm nylon/harp ornament (0.18-0.33 velocity, 1750Hz LPF, silky attack)
      const isResolution = starComboStep % 3 === 0;
      spawnNylonGuitar({
        freq: midiToHz(chosenMidi),
        time: now,
        velocity: clamp((isResolution ? 0.32 : 0.22) * beatGain, 0.18, 0.33),
        decay: isResolution ? 1.85 : 1.45,
        normX: nx,
        bus: sfxBus,
        wet: 0.48,
        accent: false,
        lpfStart: 1750 * beatCut,
        attack: 0.011,
      });

      if (isResolution) {
        spawnFeltEP({
          freq: midiToHz(chosenMidi - 12),
          time: now + 0.016,
          velocity: 0.20 * beatGain,
          decay: 2.3,
          normX: nx,
          bus: sfxBus,
          wet: 0.50,
          attack: 0.016,
          hammer: false,
          lpfStart: 1550 * beatCut,
          lpfEnd: 520,
        });
      }
    } catch (_) {}
  }

  function playWindChime(intensity = 0.5, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastChimeAt < 0.42) return;
      lastChimeAt = now;

      const inten = clamp(Number.isFinite(intensity) ? intensity : 0.5, 0.15, 1.0);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const strikes = inten > 0.62 ? 2 : 1;
      let offset = 0;
      let lastPick = -1;

      for (let i = 0; i < strikes; i++) {
        const strikeTime = now + offset;
        const cIdx = getChordIdxAt(strikeTime, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].chime;
        let pick = Math.floor(Math.random() * pool.length);
        if (pick === lastPick && pool.length > 1) pick = (pick + 1) % pool.length;
        lastPick = pick;

        spawnCelesta({
          freq: midiToHz(pool[pick]),
          time: strikeTime,
          velocity: clamp((0.19 + inten * 0.13) * (1 - i * 0.14) * beatGain, 0.14, 0.34),
          normX: clamp(nx + (i - 0.5) * 0.06, 0.05, 0.95),
          bus: sfxBus,
          wet: 0.66,
          decayScale: 1.05,
          lowpassHz: 2350 * beatCut,
          attack: 0.013,
          partialScale: 0.45,
        });
        offset += 0.085 + Math.random() * 0.065;
      }
    } catch (_) {}
  }

  // Scene 3 (风铃) chord-locked 5-note Edo glass furin + submerged water reflection echo
  function playChimeNote(slotIdx = 0, normX = 0.5, isWaterEcho = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const idx = clamp(Math.round(Number(slotIdx) || 0), 0, CHIME_NOTES.length - 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const pool = MOVEMENT_POOLS[movIdx][cIdx].furin;
      const midi = pool && pool.length > 0
        ? pool[clamp(Math.round((idx / 4) * (pool.length - 1)), 0, pool.length - 1)]
        : CHIME_NOTES[idx];
      const freq = midiToHz(midi);

      if (isWaterEcho) {
        // Submerged reflection bell: softened velocity through 1300Hz lowpass + valley reverb
        spawnCelesta({
          freq,
          time: now,
          velocity: 0.42 * 0.40 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.72,
          decayScale: 1.15,
          lowpassHz: 1300 * beatCut,
          attack: 0.013,
          partialScale: 0.45,
        });
      } else {
        // Silky luminous glass furin ornament locked to active bar harmony (reduced velocity & upper partials)
        spawnCelesta({
          freq,
          time: now,
          velocity: 0.42 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.44,
          decayScale: 1.10,
          lowpassHz: 2400 * beatCut,
          attack: 0.012,
          partialScale: 0.45,
        });
      }
    } catch (_) {}
  }

  // Scene 0 (稻野) bamboo-paper swish + warm rising 2-note interval locked to progress0to1
  function playPinwheelWhir(progress0to1 = 0.5, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      if (now - lastPinwheelAt < 0.36) return;
      lastPinwheelAt = now;

      const prog = clamp(Number.isFinite(progress0to1) ? progress0to1 : 0.5, 0, 1);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];

      // Soft airy bamboo-paper swish
      if (noiseBuffer) {
        const dur = lerp(0.11, 0.18, prog);
        const spatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(lerp(560, 920, prog) * beatCut, now);
        bp.frequency.exponentialRampToValueAtTime(lerp(760, 1420, prog) * beatCut, now + dur);
        bp.Q.value = 1.7;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime((0.014 + 0.020 * prog) * beatGain, now + 0.024);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(spatial.input);
        src.start(now, Math.random() * 1.8, dur + 0.03);

        registerVoice({
          stopAt: now + dur + 0.05,
          outGain: g,
          nodes: [...spatial.nodes, src, bp, g],
          sources: [src],
          primarySource: src,
          cleaned: false,
        });
      }

      // Warm rising 2-note felt-EP + celesta harmonic interval (<0.4 root/3rd, 0.4..0.8 3rd/5th, >=0.8 5th/9th)
      const pin = chord.pin;
      const tier = prog < 0.4 ? 0 : prog < 0.8 ? 1 : 2;
      const noteLow = pin[tier];
      const noteHigh = pin[tier + 1];

      spawnFeltEP({
        freq: midiToHz(noteLow),
        time: now + 0.006,
        velocity: (0.28 + prog * 0.14) * beatGain,
        decay: 2.1,
        normX: clamp(nx - 0.05, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.50,
        attack: 0.012,
        hammer: false,
        lpfStart: 1850 * beatCut,
        lpfEnd: 640,
      });
      spawnNylonGuitar({
        freq: midiToHz(noteHigh),
        time: now + 0.068,
        velocity: (0.28 + prog * 0.18) * beatGain,
        decay: tier === 2 ? 1.85 : 1.4,
        normX: clamp(nx + 0.06, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.52,
        accent: tier === 2,
        lpfStart: (tier === 2 ? 2500 : 2100) * beatCut,
      });
    } catch (_) {}
  }

  // Scene 4 (灯津) chord-locked warm octave-doubled Rhodes + festival koto/nylon fifth bloom for Heart Lantern
  function playHeartLanternChime(normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const base = clamp(Math.floor(pool.length * 0.2), 0, Math.max(0, pool.length - 5));

      // Warm octave-doubled active-bar Rhodes chord tones from safePcs (softened bloom ornament)
      const rhodesNotes = [pool[base], pool[base + 2], pool[Math.min(pool.length - 1, base + 4)]];
      for (let i = 0; i < rhodesNotes.length; i++) {
        spawnFeltEP({
          freq: midiToHz(rhodesNotes[i]),
          time: now + i * 0.036,
          velocity: (i === 1 ? 0.28 : 0.36) * beatGain,
          decay: 2.9,
          normX: clamp(nx + (i - 1) * 0.08, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.56,
          attack: 0.018,
          hammer: false,
          lpfStart: 1750 * beatCut,
          lpfEnd: 560,
        });
      }

      // Warm plucked nylon/koto consonant interval bloom locked to active bar
      spawnNylonGuitar({
        freq: midiToHz(chord.pin[2]),
        time: now + 0.06,
        velocity: 0.32 * beatGain,
        decay: 1.8,
        normX: clamp(nx - 0.06, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.56,
        accent: false,
        lpfStart: 1900 * beatCut,
        attack: 0.012,
      });
      spawnNylonGuitar({
        freq: midiToHz(chord.pin[3]),
        time: now + 0.145,
        velocity: 0.36 * beatGain,
        decay: 2.0,
        normX: clamp(nx + 0.08, 0.05, 0.95),
        bus: sfxBus,
        wet: 0.58,
        accent: false,
        lpfStart: 2050 * beatCut,
        attack: 0.012,
      });
    } catch (_) {}
  }

  function playLanternUnderArch(normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];

      // Root + consonant upper color locked strictly to active bar harmony
      const archRoot = chord.pad[0] > 57 ? chord.pad[0] - 12 : chord.pad[0];
      const archColor = chord.pad[3];

      // Stone-arch 18ms feedback comb resonator (delay 18ms, feedback 0.5)
      const spatial = createSpatialNode(nx, sfxBus, 0.54, reverbSend);
      const combIn = ctx.createGain();
      const combOut = ctx.createGain();
      const combDelay = ctx.createDelay(0.05);
      const combFb = ctx.createGain();
      const combDamp = ctx.createBiquadFilter();

      combDelay.delayTime.value = 0.018;
      combFb.gain.value = 0.50;
      combDamp.type = 'lowpass';
      combDamp.frequency.value = 2400 * beatCut;
      combOut.gain.setValueAtTime(0.85, now);
      combOut.gain.setValueAtTime(0.85, now + 2.4);
      combOut.gain.exponentialRampToValueAtTime(0.0001, now + 3.1);

      combIn.connect(combOut);
      combIn.connect(combDelay);
      combDelay.connect(combDamp);
      combDamp.connect(combFb);
      combFb.connect(combDelay);
      combDelay.connect(combOut);
      combOut.connect(spatial.input);

      // Warm Rhodes Root + active-bar color tone into the stone arch
      const notes = [archRoot, archColor];
      const sources = [];
      const nodes = [...spatial.nodes, combIn, combOut, combDelay, combFb, combDamp];

      for (let i = 0; i < notes.length; i++) {
        const tN = now + i * 0.042;
        const hz = midiToHz(notes[i]);
        const oTri = ctx.createOscillator();
        const oSin = ctx.createOscillator();
        const lpf = ctx.createBiquadFilter();
        const g = ctx.createGain();

        oTri.type = 'triangle';
        oSin.type = 'sine';
        oTri.frequency.setValueAtTime(hz, tN);
        oSin.frequency.setValueAtTime(hz, tN);
        oTri.detune.value = -4.5;
        oSin.detune.value = 4.5;

        lpf.type = 'lowpass';
        lpf.frequency.setValueAtTime(2400 * beatCut, tN);
        lpf.frequency.exponentialRampToValueAtTime(660, tN + 0.65);

        g.gain.setValueAtTime(0.0001, tN);
        g.gain.linearRampToValueAtTime((i === 0 ? 0.066 : 0.056) * beatGain, tN + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, tN + 2.55);

        oTri.connect(lpf);
        oSin.connect(lpf);
        lpf.connect(g);
        g.connect(combIn);

        oTri.start(tN);
        oSin.start(tN);
        oTri.stop(tN + 2.65);
        oSin.stop(tN + 2.65);
        nodes.push(oTri, oSin, lpf, g);
        sources.push(oTri, oSin);
      }

      // Soft wooden "tok" echoing against the bridge stone (6ms silky onset)
      const tokOsc = ctx.createOscillator();
      const tokGain = ctx.createGain();
      tokOsc.type = 'triangle';
      tokOsc.frequency.setValueAtTime(580, now);
      tokOsc.frequency.exponentialRampToValueAtTime(270, now + 0.036);
      tokGain.gain.setValueAtTime(0.0001, now);
      tokGain.gain.linearRampToValueAtTime(0.052 * beatGain, now + 0.006);
      tokGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);
      tokOsc.connect(tokGain);
      tokGain.connect(combIn);
      tokOsc.start(now);
      tokOsc.stop(now + 0.058);
      nodes.push(tokOsc, tokGain);
      sources.push(tokOsc);

      if (noiseBuffer) {
        const tokNoise = ctx.createBufferSource();
        tokNoise.buffer = noiseBuffer;
        const tokBp = ctx.createBiquadFilter();
        tokBp.type = 'bandpass';
        tokBp.frequency.value = 820;
        tokBp.Q.value = 5.0;
        const tnGain = ctx.createGain();
        tnGain.gain.setValueAtTime(0.0001, now);
        tnGain.gain.linearRampToValueAtTime(0.044 * beatGain, now + 0.005);
        tnGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
        tokNoise.connect(tokBp);
        tokBp.connect(tnGain);
        tnGain.connect(combIn);
        tokNoise.start(now, Math.random() * 1.5, 0.032);
        nodes.push(tokNoise, tokBp, tnGain);
        sources.push(tokNoise);
      }

      // Disconnect comb feedback loop cleanly once tail finishes
      const rec = {
        stopAt: now + 3.15,
        outGain: combOut,
        nodes,
        sources,
        primarySource: null,
        cleaned: false,
      };
      registerVoice(rec);
    } catch (_) {}
  }

  function playMeteorShower() {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      if (now - lastMeteorAt < 10.0) return;
      lastMeteorAt = now;

      const count = 8;
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      // 8-note descending warm harp/guitar glissando through active chord tones, panned L -> R
      const movIdx = getMovementIdx();
      for (let i = 0; i < count; i++) {
        const tN = now + i * 0.082;
        const cIdx = getChordIdxAt(tN, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].meteor;
        const topIdx = pool.length - 1;
        const pickIdx = clamp(topIdx - i * 2, 0, topIdx);
        const panX = lerp(0.14, 0.86, i / (count - 1));

        spawnNylonGuitar({
          freq: midiToHz(pool[pickIdx]),
          time: tN,
          velocity: clamp((0.40 - i * 0.024) * beatGain, 0.20, 0.44),
          decay: 1.65,
          normX: panX,
          bus: sfxBus,
          wet: 0.58,
          accent: i === 0,
          lpfStart: 2300 * beatCut,
        });
      }

      // One rare soft starlight sparkle at the head of the shower
      const c0 = getChordIdxAt(now, false);
      const p0 = MOVEMENT_POOLS[movIdx][c0].meteor;
      spawnCelesta({
        freq: midiToHz(p0[p0.length - 1]),
        time: now + 0.01,
        velocity: 0.28 * beatGain,
        normX: 0.16,
        bus: sfxBus,
        wet: 0.68,
        decayScale: 1.0,
        lowpassHz: 2700 * beatCut,
        attack: 0.008,
      });

      // Airy smoothed stardust swish sweeping across the sky
      if (noiseBuffer) {
        const swish = ctx.createBufferSource();
        swish.buffer = noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1800;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3400 * beatCut, now);
        bp.frequency.exponentialRampToValueAtTime(1250, now + 0.95);
        bp.Q.value = 1.25;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.042 * beatGain, now + 0.16);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);

        const spatial = createSpatialNode(0.5, sfxBus, 0.58, reverbSend);
        if (spatial.nodes[0] && spatial.nodes[0].pan) {
          spatial.nodes[0].pan.setValueAtTime(-0.65, now);
          spatial.nodes[0].pan.linearRampToValueAtTime(0.65, now + 0.95);
        }

        swish.connect(hp);
        hp.connect(bp);
        bp.connect(g);
        g.connect(spatial.input);
        swish.start(now, Math.random() * 1.4, 1.12);

        registerVoice({
          stopAt: now + 1.15,
          outGain: g,
          nodes: [...spatial.nodes, swish, hp, bp, g],
          sources: [swish],
          primarySource: swish,
          cleaned: false,
        });
      }
    } catch (_) {}
  }

  // Monument Valley carved stone mechanism click (~3dB softer, silky) + rich resonant chord bloom
  function playGeometricLock(intensity = 0.75, normX = 0.5, isSolved = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const int = clamp(Number.isFinite(intensity) ? intensity : 0.75, 0.1, 1.0);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].climax;
      const nyquist = ctx.sampleRate * 0.44;

      // Layer 1 (Warm Subtle Carved Stone Mechanism Click): ~3dB softer transient with 5ms silky onset
      if (noiseBuffer) {
        const clickSpatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
        const clickSrc = ctx.createBufferSource();
        clickSrc.buffer = noiseBuffer;
        const clickBp = ctx.createBiquadFilter();
        clickBp.type = 'bandpass';
        clickBp.frequency.value = (isSolved ? 1650 : 1320) * beatCut;
        clickBp.Q.value = 3.4;

        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.0001, now);
        clickGain.gain.linearRampToValueAtTime(0.032 * int * beatGain, now + 0.005);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

        clickSrc.connect(clickBp);
        clickBp.connect(clickGain);
        clickGain.connect(clickSpatial.input);
        clickSrc.start(now, Math.random() * 2.0, 0.042);

        registerVoice({
          stopAt: now + 0.052,
          outGain: clickGain,
          nodes: [...clickSpatial.nodes, clickSrc, clickBp, clickGain],
          sources: [clickSrc],
          primarySource: clickSrc,
          cleaned: false,
        });
      }

      const thudSpatial = createSpatialNode(nx, sfxBus, 0.30, reverbSend);
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(185, now);
      thudOsc.frequency.exponentialRampToValueAtTime(108, now + 0.065);

      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.040 * int * beatGain, now + 0.006);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      thudOsc.connect(thudGain);
      thudGain.connect(thudSpatial.input);
      thudOsc.start(now);
      thudOsc.stop(now + 0.125);

      registerVoice({
        stopAt: now + 0.13,
        outGain: thudGain,
        nodes: [...thudSpatial.nodes, thudOsc, thudGain],
        sources: [thudOsc],
        primarySource: thudOsc,
        cleaned: false,
      });

      // Layer 2 (Resonant Temple Chime & Warm Chord Bloom)
      if (!isSolved) {
        // Subtle scene settle: gentle felt-EP anchor + 2-note soft crystalline consonant pair from safePcs
        const settleBase = clamp(Math.floor(pool.length * 0.45), 0, Math.max(0, pool.length - 3));
        spawnFeltEP({
          freq: midiToHz(pool[0]),
          time: now + 0.004,
          velocity: 0.18 * int * beatGain,
          decay: 1.5,
          normX: nx,
          bus: sfxBus,
          wet: 0.56,
          attack: 0.012,
          hammer: false,
          lpfStart: 1350 * beatCut,
          lpfEnd: 520,
        });

        const settleNotes = [pool[settleBase], pool[settleBase + 2]];
        const attack = 0.006;
        const decay = 0.95;
        const peak = 0.036 * int * beatGain;
        for (let i = 0; i < settleNotes.length; i++) {
          const tN = now + i * 0.045;
          const freq = midiToHz(settleNotes[i]);
          const panX = clamp(nx + (i === 0 ? -0.04 : 0.04), 0.05, 0.95);
          const spatial = createSpatialNode(panX, sfxBus, 0.58, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 3200 * beatCut;
          lp.Q.value = 0.72;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(peak, tN + attack);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + attack + decay);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const osc1 = ctx.createOscillator();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(freq, tN);
          osc1.connect(outGain);
          const stopAt = tN + attack + decay + 0.05;
          osc1.start(tN);
          osc1.stop(stopAt);

          const nodes = [...spatial.nodes, lp, outGain, osc1];
          const sources = [osc1];

          if (freq * 2 < nyquist) {
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, tN);
            g2.gain.value = 0.14;
            osc2.connect(g2);
            g2.connect(outGain);
            osc2.start(tN);
            osc2.stop(stopAt);
            nodes.push(osc2, g2);
            sources.push(osc2);
          }

          registerVoice({
            stopAt,
            outGain,
            nodes,
            sources,
            primarySource: osc1,
            cleaned: false,
          });
        }
      } else {
        // Puzzle completion lock-in: warm felt-EP harmonic bloom + luminous 3-note rising architectural arpeggio
        spawnFeltEP({
          freq: midiToHz(chord.pad[0]),
          time: now + 0.004,
          velocity: 0.28 * int * beatGain,
          decay: 2.35,
          normX: clamp(nx - 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.60,
          attack: 0.012,
          hammer: false,
          lpfStart: 1750 * beatCut,
          lpfEnd: 580,
        });

        const step = pool.length >= 7 ? 2 : 1;
        const baseIdx = clamp(Math.floor(pool.length * 0.42), 0, Math.max(0, pool.length - 1 - step * 2));
        const solvedNotes = [
          pool[baseIdx],
          pool[clamp(baseIdx + step, 0, pool.length - 1)],
          pool[clamp(baseIdx + step * 2, 0, pool.length - 1)],
        ];
        const attack = 0.006;
        const decay = 1.65;
        for (let i = 0; i < solvedNotes.length; i++) {
          const tN = now + i * 0.065;
          const freq = midiToHz(solvedNotes[i]);
          const panX = clamp(nx + (i - 1) * 0.07, 0.05, 0.95);
          const spatial = createSpatialNode(panX, sfxBus, 0.66, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 3400 * beatCut;
          lp.Q.value = 0.72;
          const peak = (0.050 + i * 0.005) * int * beatGain;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(peak, tN + attack);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + attack + decay);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const stopAt = tN + attack + decay + 0.05;
          const oscSin = ctx.createOscillator();
          oscSin.type = 'sine';
          oscSin.frequency.setValueAtTime(freq, tN);
          oscSin.detune.value = -3;
          oscSin.connect(outGain);
          oscSin.start(tN);
          oscSin.stop(stopAt);

          const oscTri = ctx.createOscillator();
          const triGain = ctx.createGain();
          oscTri.type = 'triangle';
          oscTri.frequency.setValueAtTime(freq, tN);
          oscTri.detune.value = 4;
          triGain.gain.value = 0.30;
          oscTri.connect(triGain);
          triGain.connect(outGain);
          oscTri.start(tN);
          oscTri.stop(stopAt);

          const nodes = [...spatial.nodes, lp, outGain, oscSin, oscTri, triGain];
          const sources = [oscSin, oscTri];

          if (activeVoices.length < MAX_VOICES - 3 && freq * 2 < nyquist) {
            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, tN);
            g2.gain.value = 0.14;
            osc2.connect(g2);
            g2.connect(outGain);
            osc2.start(tN);
            osc2.stop(stopAt);
            nodes.push(osc2, g2);
            sources.push(osc2);
          }

          registerVoice({
            stopAt,
            outGain,
            nodes,
            sources,
            primarySource: oscSin,
            cleaned: false,
          });
        }
      }
    } catch (_) {}
  }

  function setChargeLevel(level0to1 = 0, normX = 0.5) {
    try {
      if (!ctx || !chargeRig || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const lvl = state.muted || suspendedByBg ? 0 : clamp(Number(level0to1) || 0, 0, 1);

      if (lvl <= 0.002) {
        if (wasCharging) {
          // Smooth release over ~0.24s using only setTargetAtTime
          chargeRig.env.gain.setTargetAtTime(0.00001, now, 0.06);
          wasCharging = false;
          chargeMilestone = 0;
        }
        return;
      }

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const rootHz = midiToHz(chord.bass + 24);
      const fifthHz = midiToHz(chord.bass + 31);

      wasCharging = true;
      chargeRig.osc1.frequency.setTargetAtTime(rootHz, now, 0.08);
      chargeRig.osc2.frequency.setTargetAtTime(fifthHz, now, 0.08);
      chargeRig.lpf.frequency.setTargetAtTime(lerp(380, 1350, lvl) * beatCut, now, 0.05);
      chargeRig.env.gain.setTargetAtTime((0.003 + 0.030 * lvl * lvl) * beatGain, now, 0.055);
      if (chargeRig.panner && chargeRig.panner.pan) {
        chargeRig.panner.pan.setTargetAtTime(clamp((nx - 0.5) * 1.6, -0.85, 0.85), now, 0.04);
      }

      // Gentle ascending star-harp/felt droplets at .25 milestones + warm starlight triad at 1.0
      if (canPlay()) {
        const step = lvl >= 0.995 ? 4 : Math.floor(lvl * 4);
        if (step > chargeMilestone) {
          const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
          if (step < 4) {
            const pick = clamp(step * 2 + 1, 0, pool.length - 1);
            spawnFeltEP({
              freq: midiToHz(pool[pick]),
              time: now + 0.004,
              velocity: (0.20 + step * 0.05) * beatGain,
              decay: 1.45,
              normX: nx,
              bus: sfxBus,
              wet: 0.52,
              attack: 0.014,
              hammer: false,
              lpfStart: 1850 * beatCut,
              lpfEnd: 620,
            });
          } else {
            // Tender 1.0 "ready" starlight triad shimmer
            const base = clamp(Math.floor(pool.length * 0.36), 0, Math.max(0, pool.length - 4));
            for (let k = 0; k < 3; k++) {
              spawnFeltEP({
                freq: midiToHz(pool[clamp(base + k, 0, pool.length - 1)]),
                time: now + 0.004 + k * 0.045,
                velocity: (0.28 + k * 0.03) * beatGain,
                decay: 1.9,
                normX: clamp(nx + (k - 1) * 0.07, 0.05, 0.95),
                bus: sfxBus,
                wet: 0.56,
                attack: 0.014,
                hammer: false,
                lpfStart: 2050 * beatCut,
                lpfEnd: 640,
              });
            }
          }
          chargeMilestone = step;
        }
      }
    } catch (_) {}
  }

  function playSparklerCrackle(normX = 0.5) {
    try {
      if (!canPlay() || !noiseBuffer) return;
      const now = ctx.currentTime + 0.002;
      if (now - lastCrackleAt < 0.028) return;
      lastCrackleAt = now;

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const spatial = createSpatialNode(nx, sfxBus, 0.14, reverbSend);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2600 + Math.random() * 1400;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3500 * beatCut;
      lp.Q.value = 0.7;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((0.024 + Math.random() * 0.012) * beatGain, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(spatial.input);
      src.start(now, Math.random() * 2.5, 0.044);

      registerVoice({
        stopAt: now + 0.055,
        outGain: g,
        nodes: [...spatial.nodes, src, hp, lp, g],
        sources: [src],
        primarySource: src,
        cleaned: false,
      });
    } catch (_) {}
  }

  function playFireworkLaunch(normX = 0.5, isGrand = false) {
    try {
      if (!canPlay() || !noiseBuffer) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const dur = isGrand ? 1.05 : 0.56;
      const spatial = createSpatialNode(nx, sfxBus, isGrand ? 0.50 : 0.36, reverbSend);
      const nodes = [...spatial.nodes];
      const sources = [];

      // 1. Distant mortar soft launch thump (no cartoon sine whistle)
      const thumpOsc = ctx.createOscillator();
      const thumpLp = ctx.createBiquadFilter();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(isGrand ? 108 : 120, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(44, now + 0.14);
      thumpLp.type = 'lowpass';
      thumpLp.frequency.value = 220;
      thumpLp.Q.value = 0.7;
      thumpGain.gain.setValueAtTime(0.0001, now);
      thumpGain.gain.linearRampToValueAtTime((isGrand ? 0.14 : 0.085) * beatGain, now + 0.010);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
      thumpOsc.connect(thumpLp);
      thumpLp.connect(thumpGain);
      thumpGain.connect(spatial.input);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.19);
      nodes.push(thumpOsc, thumpLp, thumpGain);
      sources.push(thumpOsc);

      // 2. Silky airy rising paper-shell whoosh
      const whoosh = ctx.createBufferSource();
      whoosh.buffer = noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isGrand ? 460 : 520, now);
      bp.frequency.exponentialRampToValueAtTime((isGrand ? 1080 : 960) * beatCut, now + dur);
      bp.Q.value = 1.05;

      const nLp = ctx.createBiquadFilter();
      nLp.type = 'lowpass';
      nLp.frequency.value = 1850 * beatCut;
      nLp.Q.value = 0.6;

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime((isGrand ? 0.044 : 0.026) * beatGain, now + 0.14);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.04);

      whoosh.connect(bp);
      bp.connect(nLp);
      nLp.connect(nGain);
      nGain.connect(spatial.input);
      whoosh.start(now, Math.random() * 1.6, dur + 0.08);
      nodes.push(whoosh, bp, nLp, nGain);
      sources.push(whoosh);

      // 3. Subtle ascending charcoal ember crackle grains
      const emberTimes = isGrand ? [dur * 0.22, dur * 0.52, dur * 0.78] : [dur * 0.26, dur * 0.60];
      for (let i = 0; i < emberTimes.length; i++) {
        const te = now + emberTimes[i];
        const em = ctx.createBufferSource();
        em.buffer = noiseBuffer;
        const emBp = ctx.createBiquadFilter();
        emBp.type = 'bandpass';
        emBp.frequency.value = (2100 + i * 240) * beatCut;
        emBp.Q.value = 1.8;
        const emG = ctx.createGain();
        emG.gain.setValueAtTime(0.0001, te);
        emG.gain.linearRampToValueAtTime(0.012 * beatGain, te + 0.005);
        emG.gain.exponentialRampToValueAtTime(0.0001, te + 0.032);
        em.connect(emBp);
        emBp.connect(emG);
        emG.connect(spatial.input);
        em.start(te, Math.random() * 2.0, 0.04);
        nodes.push(em, emBp, emG);
        sources.push(em);
      }

      registerVoice({
        stopAt: now + dur + 0.09,
        outGain: nGain,
        nodes,
        sources,
        primarySource: whoosh,
        cleaned: false,
      });
    } catch (_) {}
  }

  function playFireworkBloom(normX = 0.5, isGrand = false) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);

      // Acoustic valley speed-of-sound delay (80..145ms after visual flash)
      const distDelay = (isGrand ? 0.105 : 0.082) + Math.random() * 0.042;
      const tBoom = now + distDelay;
      const boomDur = isGrand ? 1.55 : 0.92;
      const spatial = createSpatialNode(nx, sfxBus, isGrand ? 0.62 : 0.45, reverbSend);

      // Deep chest thump (80 -> 38Hz)
      const thump = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(80, tBoom);
      thump.frequency.exponentialRampToValueAtTime(38, tBoom + (isGrand ? 0.78 : 0.52));

      thumpGain.gain.setValueAtTime(0.0001, tBoom);
      thumpGain.gain.linearRampToValueAtTime((isGrand ? 0.21 : 0.11) * beatGain, tBoom + 0.022);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + (isGrand ? 0.95 : 0.65));

      thump.connect(thumpGain);
      thumpGain.connect(spatial.input);
      thump.start(tBoom);
      thump.stop(tBoom + 1.02);

      const nodes = [...spatial.nodes, thump, thumpGain];
      const sources = [thump];

      // Lowpass valley echo boom
      if (noiseBuffer) {
        const boomNoise = ctx.createBufferSource();
        boomNoise.buffer = noiseBuffer;
        const boomLpf = ctx.createBiquadFilter();
        boomLpf.type = 'lowpass';
        boomLpf.frequency.setValueAtTime((isGrand ? 520 : 380) * beatCut, tBoom);
        boomLpf.frequency.exponentialRampToValueAtTime(105, tBoom + boomDur);
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.0001, tBoom);
        bGain.gain.linearRampToValueAtTime((isGrand ? 0.135 : 0.068) * beatGain, tBoom + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.0001, tBoom + boomDur);

        boomNoise.connect(boomLpf);
        boomLpf.connect(bGain);
        bGain.connect(spatial.input);
        boomNoise.start(tBoom, Math.random() * 1.2, boomDur + 0.06);
        nodes.push(boomNoise, boomLpf, bGain);
        sources.push(boomNoise);
      }

      registerVoice({
        stopAt: tBoom + boomDur + 0.08,
        outGain: thumpGain,
        nodes,
        sources,
        primarySource: thump,
        cleaned: false,
      });

      // Crackle tail (warmed through 3500Hz LPF + 10ms onset)
      if (crackleBuffer) {
        const banks = isGrand ? 2 : 1;
        for (let b = 0; b < banks; b++) {
          const tCrk = tBoom + 0.14 + b * 0.11;
          const durCrk = isGrand ? 2.65 : 1.05;
          const panC = clamp(nx + (b === 0 ? -0.18 : 0.18) * (isGrand ? 1 : 0), 0.05, 0.95);
          const cSpat = createSpatialNode(panC, sfxBus, 0.28, reverbSend);
          const cSrc = ctx.createBufferSource();
          cSrc.buffer = crackleBuffer;
          cSrc.playbackRate.value = b === 0 ? 1.0 : 1.09;

          const cHp = ctx.createBiquadFilter();
          cHp.type = 'highpass';
          cHp.frequency.value = 2200 + b * 400;

          const cLp = ctx.createBiquadFilter();
          cLp.type = 'lowpass';
          cLp.frequency.value = 3500 * beatCut;
          cLp.Q.value = 0.7;

          const cGain = ctx.createGain();
          cGain.gain.setValueAtTime(0.0001, tCrk);
          cGain.gain.linearRampToValueAtTime((isGrand ? 0.082 : 0.034) * beatGain, tCrk + 0.010);
          cGain.gain.exponentialRampToValueAtTime(0.0001, tCrk + durCrk);

          cSrc.connect(cHp);
          cHp.connect(cLp);
          cLp.connect(cGain);
          cGain.connect(cSpat.input);
          cSrc.start(tCrk, b * 0.22, durCrk);

          registerVoice({
            stopAt: tCrk + durCrk + 0.05,
            outGain: cGain,
            nodes: [...cSpat.nodes, cSrc, cHp, cLp, cGain],
            sources: [cSrc],
            primarySource: cSrc,
            cleaned: false,
          });
        }
      }

      if (!isGrand) {
        // Small peony stardust chord tone (warm harp pluck)
        const movIdx = getMovementIdx();
        const cIdx = getChordIdxAt(tBoom, false);
        const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
        const pickIdx = clamp(Math.floor(pool.length * 0.6) + (Math.random() < 0.5 ? 1 : 0), 0, pool.length - 1);
        const pick = pool[pickIdx] || 78;
        spawnNylonGuitar({
          freq: midiToHz(pick),
          time: tBoom + 0.04,
          velocity: 0.36 * beatGain,
          decay: 1.65,
          normX: nx,
          bus: sfxBus,
          wet: 0.56,
          accent: true,
          lpfStart: 2250 * beatCut,
        });
        return;
      }

      // GRAND KAMURO MUSICAL CLIMAX:
      // Quantized full-chord warm Rhodes/EP + strings swell + radiant upward harp arpeggio!
      const songSec = getSongSeconds(now);
      const nextEighthSec = Math.ceil(songSec / EIGHTH_DUR) * EIGHTH_DUR;
      const quantTime = Math.max(now + 0.035, ctxTimeOrigin + nextEighthSec);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(quantTime, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const climaxPool = MOVEMENT_POOLS[movIdx][cIdx].climax;

      spawnFingerBass({ midi: chord.bass, time: quantTime, velocity: 0.92, dur: 2.8, bus: musicBus });
      spawnWarmStrings({ chordSpec: chord, time: quantTime, attack: 0.58, decay: 3.1, peak: 0.048, customDest: musicBus, cutoffHz: 1320 });
      for (let i = 0; i < chord.voicing.length; i++) {
        spawnFeltEP({
          freq: midiToHz(chord.voicing[i]),
          time: quantTime + i * 0.030,
          velocity: 0.48,
          decay: 3.4,
          normX: clamp(nx + (i - 1.5) * 0.14, 0.1, 0.9),
          bus: musicBus,
          wet: 0.58,
          attack: 0.012,
          hammer: i === 0,
        });
      }

      const arpCount = Math.min(5, climaxPool.length);
      const startIdx = Math.max(0, climaxPool.length - arpCount);
      for (let j = 0; j < arpCount; j++) {
        spawnNylonGuitar({
          freq: midiToHz(climaxPool[startIdx + j]),
          time: quantTime + 0.06 + j * 0.088,
          velocity: 0.42 + j * 0.04,
          decay: 2.0,
          normX: clamp(0.24 + j * 0.13, 0.1, 0.9),
          bus: musicBus,
          wet: 0.62,
          accent: j === arpCount - 1,
          lpfStart: 2500,
        });
      }
      // Subtle top starlight sparkle on the climax apex
      spawnCelesta({
        freq: midiToHz(climaxPool[climaxPool.length - 1]),
        time: quantTime + 0.06 + arpCount * 0.088,
        velocity: 0.34,
        normX: 0.5,
        bus: musicBus,
        wet: 0.68,
        decayScale: 1.25,
        lowpassHz: 3000,
        attack: 0.008,
      });
    } catch (_) {}
  }

  // Bespoke 8-scene + universal wishing-star Easter egg musical micro-flourishes (0..8)
  function playEasterEggChime(eggIdx = 0, normX = 0.5) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      const idx = clamp(Math.round(Number(eggIdx) || 0), 0, 8);
      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatGain = lerp(0.92, 1.04, bw);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      const pool = MOVEMENT_POOLS[movIdx][cIdx].harp;
      const furinPool = MOVEMENT_POOLS[movIdx][cIdx].furin;

      if (idx === 0) {
        // Egg 0 (Scene 0 Camphor Leaves & Birds): expressive bamboo flute trill
        const mid = Math.floor(pool.length * 0.45);
        const notes = [pool[mid], pool[Math.min(pool.length - 1, mid + 1)], pool[Math.min(pool.length - 1, mid + 2)]];
        const times = [0, 0.085, 0.175];
        const durs = [0.16, 0.14, 0.68];
        for (let i = 0; i < 3; i++) {
          spawnFluteLead({
            freq: midiToHz(notes[i]),
            time: now + times[i],
            velocity: (0.46 + i * 0.05) * beatGain,
            dur: durs[i],
            normX: clamp(nx + (i - 1) * 0.05, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
          });
        }
      } else if (idx === 1) {
        // Egg 1 (Scene 1 Moonlight Koi): 4-note nylon guitar harmonic gliss
        const base = clamp(Math.floor(pool.length * 0.30), 0, Math.max(0, pool.length - 4));
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i, 0, pool.length - 1)]),
            time: now + i * 0.058,
            velocity: (0.38 + i * 0.04) * beatGain,
            decay: 1.9,
            normX: clamp(nx + (i - 1.5) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
            accent: i === 3,
            lpfStart: 2350 * beatCut,
          });
        }
      } else if (idx === 2) {
        // Egg 2 (Scene 2 Village Shoji Blink): cozy Rhodes 2-step consonant blink from safePcs
        const clx = MOVEMENT_POOLS[movIdx][cIdx].climax;
        const b1 = clamp(Math.floor(clx.length * 0.25), 0, Math.max(0, clx.length - 3));
        const b2 = clamp(Math.floor(pool.length * 0.35), 0, Math.max(0, pool.length - 3));
        for (let i = 0; i < 3; i++) {
          spawnFeltEP({
            freq: midiToHz(clx[b1 + i]),
            time: now + i * 0.022,
            velocity: 0.30 * beatGain,
            decay: 1.8,
            normX: clamp(nx - 0.04, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.50,
            attack: 0.012,
            hammer: false,
            lpfStart: 1950 * beatCut,
          });
          spawnFeltEP({
            freq: midiToHz(pool[b2 + i]),
            time: now + 0.24 + i * 0.022,
            velocity: 0.34 * beatGain,
            decay: 2.3,
            normX: clamp(nx + 0.04, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.54,
            attack: 0.012,
            hammer: false,
            lpfStart: 2150 * beatCut,
          });
        }
      } else if (idx === 3) {
        // Egg 3 (Scene 3 Five Wind Chimes Sweep): wooden marimba 5-note rising pentatonic cascade
        for (let i = 0; i < 5; i++) {
          const tN = now + i * 0.060;
          const mIdx = clamp(Math.round((i / 4) * (furinPool.length - 1)), 0, furinPool.length - 1);
          const midi = furinPool[mIdx] - 12; // warm wooden marimba register (E4..F5)
          const freq = midiToHz(midi);
          const panX = clamp(0.24 + i * 0.13, 0.08, 0.92);
          const spatial = createSpatialNode(panX, sfxBus, 0.44, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 1650 * beatCut;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(0.062 * beatGain, tN + 0.005);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + 0.46);
          outGain.connect(lp);
          lp.connect(spatial.input);

          const o1 = ctx.createOscillator();
          o1.type = 'sine';
          o1.frequency.setValueAtTime(freq, tN);
          o1.connect(outGain);
          const o2 = ctx.createOscillator();
          const g2 = ctx.createGain();
          o2.type = 'sine';
          o2.frequency.setValueAtTime(freq * 4, tN);
          g2.gain.setValueAtTime(0.22, tN);
          g2.gain.exponentialRampToValueAtTime(0.001, tN + 0.06);
          o2.connect(g2);
          g2.connect(outGain);
          o1.start(tN);
          o2.start(tN);
          o1.stop(tN + 0.50);
          o2.stop(tN + 0.08);
          registerVoice({
            stopAt: tN + 0.52,
            outGain,
            nodes: [...spatial.nodes, lp, outGain, o1, o2, g2],
            sources: [o1, o2],
            primarySource: o1,
            cleaned: false,
          });
        }
      } else if (idx === 4) {
        // Egg 4 (Scene 4 Crane Lantern Boat): plucked festival koto/guitar 4-note phrase
        const times = [0, 0.070, 0.140, 0.250];
        const base = clamp(Math.floor(pool.length * 0.35), 0, Math.max(0, pool.length - 5));
        const offsets = [0, 2, 1, 4];
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + offsets[i], 0, pool.length - 1)]),
            time: now + times[i],
            velocity: (i === 3 ? 0.50 : 0.38) * beatGain,
            decay: i === 3 ? 2.1 : 1.35,
            normX: clamp(nx + (i - 1.5) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.52,
            accent: i === 0 || i === 3,
            lpfStart: 2700 * beatCut,
          });
        }
      } else if (idx === 5) {
        // Egg 5 (Scene 5 Mirror Mandala): dreamy harmonic crystal chord from safePcs
        const b5 = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 5));
        const notes = [pool[b5], pool[b5 + 2], pool[Math.min(pool.length - 1, b5 + 4)]];
        for (let i = 0; i < notes.length; i++) {
          const tN = now + i * 0.072;
          const freq = midiToHz(notes[i]);
          const spatial = createSpatialNode(clamp(nx + (i - 1) * 0.06, 0.08, 0.92), sfxBus, 0.68, reverbSend);
          const lp = ctx.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.value = 2600 * beatCut;
          const outGain = ctx.createGain();
          outGain.gain.setValueAtTime(0.0001, tN);
          outGain.gain.linearRampToValueAtTime(0.040 * beatGain, tN + 0.010);
          outGain.gain.exponentialRampToValueAtTime(0.0001, tN + 1.45);
          outGain.connect(lp);
          lp.connect(spatial.input);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, tN);
          osc.connect(outGain);
          osc.start(tN);
          osc.stop(tN + 1.50);
          registerVoice({
            stopAt: tN + 1.52,
            outGain,
            nodes: [...spatial.nodes, lp, outGain, osc],
            sources: [osc],
            primarySource: osc,
            cleaned: false,
          });
        }
      } else if (idx === 6) {
        // Egg 6 (Scene 6 Bridge Silhouettes Nod): tender bowed cello + safePcs piano interval
        const b6 = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 3));
        spawnWarmStrings({
          chordSpec: chord,
          time: now,
          attack: 0.42,
          decay: 1.9,
          peak: 0.036 * beatGain,
          customDest: sfxBus,
          cutoffHz: 900 * beatCut,
        });
        spawnFeltEP({
          freq: midiToHz(pool[b6]),
          time: now + 0.04,
          velocity: 0.34 * beatGain,
          decay: 2.3,
          normX: clamp(nx - 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.56,
          attack: 0.012,
          hammer: false,
          lpfStart: 1900 * beatCut,
        });
        spawnFeltEP({
          freq: midiToHz(pool[b6 + 2]),
          time: now + 0.14,
          velocity: 0.38 * beatGain,
          decay: 2.5,
          normX: clamp(nx + 0.05, 0.08, 0.92),
          bus: sfxBus,
          wet: 0.58,
          attack: 0.012,
          hammer: false,
          lpfStart: 2100 * beatCut,
        });
      } else if (idx === 7) {
        // Egg 7 (Scene 7 Secret Golden Star-Lotus Firework): lush string + harp heart-lotus swell
        spawnWarmStrings({
          chordSpec: chord,
          time: now,
          attack: 0.48,
          decay: 2.6,
          peak: 0.046 * beatGain,
          customDest: sfxBus,
          cutoffHz: 1260 * beatCut,
        });
        const base = clamp(Math.floor(pool.length * 0.32), 0, Math.max(0, pool.length - 4));
        for (let i = 0; i < 4; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i * 2, 0, pool.length - 1)]),
            time: now + i * 0.062,
            velocity: (0.40 + i * 0.04) * beatGain,
            decay: 2.15,
            normX: clamp(nx + (i - 1.5) * 0.08, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.64,
            accent: i === 3,
            lpfStart: 2500 * beatCut,
          });
        }
      } else {
        // Egg 8 (Universal Triple-Tap Wishing Star): wishing-star harp gliss + top sparkle
        const base = clamp(Math.floor(pool.length * 0.25), 0, Math.max(0, pool.length - 6));
        for (let i = 0; i < 5; i++) {
          spawnNylonGuitar({
            freq: midiToHz(pool[clamp(base + i, 0, pool.length - 1)]),
            time: now + i * 0.052,
            velocity: (0.30 + i * 0.03) * beatGain,
            decay: 1.75,
            normX: clamp(nx + (i - 2) * 0.06, 0.08, 0.92),
            bus: sfxBus,
            wet: 0.58,
            accent: i === 4,
            lpfStart: 2350 * beatCut,
          });
        }
        spawnCelesta({
          freq: midiToHz(pool[clamp(base + 5, 0, pool.length - 1)]),
          time: now + 0.28,
          velocity: 0.32 * beatGain,
          normX: nx,
          bus: sfxBus,
          wet: 0.70,
          decayScale: 1.15,
          lowpassHz: 2800 * beatCut,
          attack: 0.008,
        });
      }
    } catch (_) {}
  }

  // 16-second 4-act F# major Reunion Grand Finale Symphony (absolute-second timeline synced to 16.4s visual finale)
  const FINALE_CUES = [
    // Act I (0.0s - 4.0s): Overture & Awakening (F#add9 -> D#m7)
    { t: 0.00, kind: 'bass', midi: 30, vel: 0.72, dur: 2.1 },
    { t: 0.00, kind: 'bass', midi: 42, vel: 0.80, dur: 2.1 },
    { t: 0.00, kind: 'perc', perc: 'kick', vel: 0.62 },
    { t: 0.00, kind: 'strings', mov: 3, ch: 0, att: 0.85, dec: 2.2, peak: 0.042, cut: 960 },
    { t: 0.12, kind: 'ep', midi: 54, vel: 0.34, dec: 2.2, nx: 0.36, lpf: 1950 },
    { t: 0.48, kind: 'ep', midi: 61, vel: 0.36, dec: 2.2, nx: 0.44, lpf: 2000 },
    { t: 0.75, kind: 'perc', perc: 'kick', vel: 0.54 },
    { t: 0.85, kind: 'ep', midi: 66, vel: 0.38, dec: 2.3, nx: 0.52, lpf: 2050 },
    { t: 1.22, kind: 'ep', midi: 68, vel: 0.40, dec: 2.3, nx: 0.58, lpf: 2100 },
    { t: 1.50, kind: 'perc', perc: 'kick', vel: 0.58 },
    { t: 1.60, kind: 'ep', midi: 70, vel: 0.42, dec: 2.4, nx: 0.54, lpf: 2150 },
    { t: 1.98, kind: 'ep', midi: 73, vel: 0.44, dec: 2.4, nx: 0.48, lpf: 2200 },
    { t: 2.25, kind: 'bass', midi: 39, vel: 0.78, dur: 1.75 },
    { t: 2.25, kind: 'perc', perc: 'kick', vel: 0.64 },
    { t: 2.25, kind: 'strings', mov: 1, ch: 2, att: 0.65, dec: 2.0, peak: 0.044, cut: 1050 },
    { t: 2.28, kind: 'ep', midi: 63, vel: 0.38, dec: 2.3, nx: 0.42, lpf: 2100 },
    { t: 2.65, kind: 'ep', midi: 70, vel: 0.42, dec: 2.3, nx: 0.50, lpf: 2150 },
    { t: 3.00, kind: 'perc', perc: 'kick', vel: 0.56 },
    { t: 3.02, kind: 'ep', midi: 73, vel: 0.44, dec: 2.4, nx: 0.56, lpf: 2200 },
    { t: 3.40, kind: 'ep', midi: 75, vel: 0.46, dec: 2.4, nx: 0.60, lpf: 2300 },
    { t: 3.72, kind: 'ep', midi: 78, vel: 0.48, dec: 2.5, nx: 0.52, lpf: 2350 },
    { t: 3.75, kind: 'perc', perc: 'kick', vel: 0.58 },

    // Act II (4.0s - 9.0s): Sky Lanterns & CORE_THEME_LEAD Bamboo Flute (A#4-C#5-F#5-G#5-F#5 over Bmaj7 -> C#sus4 -> D#m7)
    { t: 4.00, kind: 'bass', midi: 47, vel: 0.78, dur: 0.72 },
    { t: 4.00, kind: 'strings', mov: 3, ch: 4, att: 0.60, dec: 1.8, peak: 0.044, cut: 1120 },
    { t: 4.00, kind: 'guitar', midi: 59, vel: 0.44, dec: 1.5, nx: 0.34, acc: true },
    { t: 4.10, kind: 'flute', midi: 70, vel: 0.58, dur: 0.68, nx: 0.46 },
    { t: 4.375, kind: 'guitar', midi: 66, vel: 0.36, dec: 1.4, nx: 0.62 },
    { t: 4.75, kind: 'bass', midi: 42, vel: 0.64, dur: 0.36 },
    { t: 4.75, kind: 'perc', perc: 'rim', vel: 0.44, nx: 0.44 },
    { t: 4.75, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 4.75, kind: 'guitar', midi: 63, vel: 0.38, dec: 1.4, nx: 0.40 },
    { t: 4.85, kind: 'flute', midi: 73, vel: 0.60, dur: 0.60, nx: 0.50 },
    { t: 5.125, kind: 'bass', midi: 44, vel: 0.62, dur: 0.36 },
    { t: 5.125, kind: 'guitar', midi: 68, vel: 0.40, dec: 1.4, nx: 0.66, acc: true },
    { t: 5.50, kind: 'bass', midi: 37, vel: 0.80, dur: 0.72 },
    { t: 5.50, kind: 'strings', mov: 2, ch: 7, att: 0.55, dec: 1.8, peak: 0.046, cut: 1180 },
    { t: 5.50, kind: 'perc', perc: 'kick', vel: 0.58 },
    { t: 5.50, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 5.50, kind: 'guitar', midi: 61, vel: 0.44, dec: 1.5, nx: 0.36, acc: true },
    { t: 5.55, kind: 'flute', midi: 78, vel: 0.64, dur: 0.72, nx: 0.48 },
    { t: 5.875, kind: 'guitar', midi: 66, vel: 0.38, dec: 1.4, nx: 0.64 },
    { t: 6.25, kind: 'bass', midi: 44, vel: 0.64, dur: 0.36 },
    { t: 6.25, kind: 'perc', perc: 'rim', vel: 0.46, nx: 0.56 },
    { t: 6.25, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 6.25, kind: 'guitar', midi: 68, vel: 0.38, dec: 1.4, nx: 0.42 },
    { t: 6.30, kind: 'flute', midi: 80, vel: 0.66, dur: 0.40, nx: 0.52 },
    { t: 6.625, kind: 'bass', midi: 46, vel: 0.64, dur: 0.36 },
    { t: 6.625, kind: 'guitar', midi: 70, vel: 0.40, dec: 1.4, nx: 0.68, acc: true },
    { t: 6.68, kind: 'flute', midi: 78, vel: 0.62, dur: 0.38, nx: 0.56 },
    { t: 7.00, kind: 'bass', midi: 39, vel: 0.80, dur: 0.74 },
    { t: 7.00, kind: 'strings', mov: 3, ch: 2, att: 0.60, dec: 2.2, peak: 0.048, cut: 1240 },
    { t: 7.00, kind: 'perc', perc: 'kick', vel: 0.62 },
    { t: 7.00, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 7.00, kind: 'guitar', midi: 63, vel: 0.44, dec: 1.5, nx: 0.34, acc: true },
    { t: 7.05, kind: 'flute', midi: 75, vel: 0.60, dur: 0.68, nx: 0.46 },
    { t: 7.375, kind: 'guitar', midi: 66, vel: 0.38, dec: 1.4, nx: 0.60 },
    { t: 7.75, kind: 'bass', midi: 46, vel: 0.66, dur: 0.70 },
    { t: 7.75, kind: 'perc', perc: 'rim', vel: 0.48, nx: 0.44 },
    { t: 7.75, kind: 'perc', perc: 'shaker', vel: 0.32, nx: 0.62 },
    { t: 7.75, kind: 'guitar', midi: 61, vel: 0.38, dec: 1.4, nx: 0.40 },
    { t: 7.80, kind: 'flute', midi: 73, vel: 0.56, dur: 0.38, nx: 0.52 },
    { t: 8.125, kind: 'guitar', midi: 70, vel: 0.42, dec: 1.5, nx: 0.66, acc: true },
    { t: 8.18, kind: 'flute', midi: 70, vel: 0.54, dur: 0.38, nx: 0.56 },
    { t: 8.50, kind: 'bass', midi: 37, vel: 0.70, dur: 0.48 },
    { t: 8.50, kind: 'perc', perc: 'rim', vel: 0.44, nx: 0.56 },
    { t: 8.50, kind: 'perc', perc: 'shaker', vel: 0.30, nx: 0.62 },
    { t: 8.50, kind: 'guitar', midi: 68, vel: 0.40, dec: 1.5, nx: 0.44 },
    { t: 8.55, kind: 'flute', midi: 73, vel: 0.56, dur: 0.45, nx: 0.50 },

    // Act III (9.0s - 13.0s): Grand Climax Bloom (Bmaj7 -> F#add9 radiant peak with A#4-C#5-F#5-G#5-F#5 motif -> C#sus4)
    { t: 9.00, kind: 'bass', midi: 47, vel: 0.80, dur: 1.45 },
    { t: 9.00, kind: 'perc', perc: 'kick', vel: 0.64 },
    { t: 9.00, kind: 'strings', mov: 3, ch: 16, att: 0.55, dec: 1.8, peak: 0.050, cut: 1260 },
    { t: 9.00, kind: 'ep', midi: 59, vel: 0.34, dec: 2.0, nx: 0.40, lpf: 2100 },
    { t: 9.00, kind: 'ep', midi: 75, vel: 0.50, dec: 2.0, nx: 0.58, lpf: 2600, ham: true },
    { t: 9.38, kind: 'perc', perc: 'shaker', vel: 0.34, nx: 0.62 },
    { t: 9.38, kind: 'ep', midi: 61, vel: 0.34, dec: 1.8, nx: 0.42, lpf: 2150 },
    { t: 9.38, kind: 'ep', midi: 73, vel: 0.48, dec: 1.8, nx: 0.56, lpf: 2550 },
    { t: 9.75, kind: 'perc', perc: 'kick', vel: 0.68 },
    { t: 9.75, kind: 'perc', perc: 'rim', vel: 0.48, nx: 0.46 },
    { t: 9.75, kind: 'ep', midi: 59, vel: 0.34, dec: 1.8, nx: 0.40, lpf: 2150 },
    { t: 9.75, kind: 'ep', midi: 70, vel: 0.54, dec: 1.8, nx: 0.58, lpf: 2700, ham: true },
    { t: 10.12, kind: 'perc', perc: 'kick', vel: 0.72 },
    { t: 10.12, kind: 'ep', midi: 61, vel: 0.36, dec: 1.8, nx: 0.44, lpf: 2250 },
    { t: 10.12, kind: 'ep', midi: 73, vel: 0.56, dec: 1.8, nx: 0.56, lpf: 2750 },
    { t: 10.50, kind: 'bass', midi: 30, vel: 0.82, dur: 2.0 },
    { t: 10.50, kind: 'bass', midi: 42, vel: 0.86, dur: 2.0 },
    { t: 10.50, kind: 'perc', perc: 'kick', vel: 0.82 },
    { t: 10.50, kind: 'strings', mov: 3, ch: 0, att: 0.55, dec: 2.8, peak: 0.056, cut: 1350 },
    { t: 10.50, kind: 'ep', midi: 58, vel: 0.36, dec: 2.8, nx: 0.36, lpf: 2150 },
    { t: 10.50, kind: 'ep', midi: 61, vel: 0.36, dec: 2.8, nx: 0.46, lpf: 2150 },
    { t: 10.50, kind: 'ep', midi: 66, vel: 0.40, dec: 2.8, nx: 0.54, lpf: 2450 },
    { t: 10.50, kind: 'ep', midi: 78, vel: 0.62, dec: 3.0, nx: 0.50, lpf: 2950, ham: true },
    { t: 10.60, kind: 'flute', midi: 78, vel: 0.62, dur: 0.62, nx: 0.44 },
    { t: 10.72, kind: 'celesta', midi: 85, vel: 0.28, nx: 0.30, wet: 0.68, decScale: 1.2, cut: 2850 },
    { t: 11.10, kind: 'celesta', midi: 90, vel: 0.26, nx: 0.72, wet: 0.70, decScale: 1.2, cut: 2850 },
    { t: 11.25, kind: 'perc', perc: 'kick', vel: 0.70 },
    { t: 11.25, kind: 'perc', perc: 'rim', vel: 0.50, nx: 0.54 },
    { t: 11.25, kind: 'ep', midi: 68, vel: 0.38, dec: 2.4, nx: 0.44, lpf: 2350 },
    { t: 11.25, kind: 'ep', midi: 80, vel: 0.60, dec: 2.5, nx: 0.56, lpf: 2950, ham: true },
    { t: 11.30, kind: 'flute', midi: 80, vel: 0.60, dur: 0.62, nx: 0.56 },
    { t: 11.55, kind: 'celesta', midi: 92, vel: 0.24, nx: 0.28, wet: 0.70, decScale: 1.2, cut: 2850 },
    { t: 11.62, kind: 'ep', midi: 66, vel: 0.38, dec: 2.3, nx: 0.42, lpf: 2350 },
    { t: 11.62, kind: 'ep', midi: 78, vel: 0.58, dec: 2.4, nx: 0.58, lpf: 2900 },
    { t: 11.62, kind: 'guitar', midi: 73, vel: 0.42, dec: 1.8, nx: 0.66, acc: true },
    { t: 12.00, kind: 'perc', perc: 'kick', vel: 0.74 },
    { t: 12.00, kind: 'ep', midi: 61, vel: 0.38, dec: 2.6, nx: 0.42, lpf: 2350 },
    { t: 12.00, kind: 'ep', midi: 75, vel: 0.56, dec: 2.8, nx: 0.52, lpf: 2850, ham: true },
    { t: 12.00, kind: 'flute', midi: 75, vel: 0.56, dur: 0.68, nx: 0.50 },
    { t: 12.08, kind: 'celesta', midi: 87, vel: 0.28, nx: 0.62, wet: 0.72, decScale: 1.3, cut: 2900 },
    { t: 12.25, kind: 'bass', midi: 37, vel: 0.70, dur: 1.1 },
    { t: 12.25, kind: 'strings', mov: 3, ch: 7, att: 0.50, dec: 1.8, peak: 0.044, cut: 1120 },
    { t: 12.30, kind: 'guitar', midi: 73, vel: 0.38, dec: 1.6, nx: 0.40 },
    { t: 12.68, kind: 'guitar', midi: 70, vel: 0.36, dec: 1.6, nx: 0.58 },

    // Act IV (13.0s - 16.2s): Golden Ember Ritardando & Epilogue Bridge onto F#add9
    { t: 13.00, kind: 'guitar', midi: 70, vel: 0.36, dec: 1.7, nx: 0.38 },
    { t: 13.00, kind: 'ep', midi: 68, vel: 0.34, dec: 2.2, nx: 0.54, lpf: 1850 },
    { t: 13.42, kind: 'guitar', midi: 66, vel: 0.34, dec: 1.8, nx: 0.62 },
    { t: 13.90, kind: 'guitar', midi: 73, vel: 0.33, dec: 1.9, nx: 0.42 },
    { t: 13.90, kind: 'ep', midi: 70, vel: 0.34, dec: 2.4, nx: 0.58, lpf: 1800 },
    { t: 14.46, kind: 'guitar', midi: 68, vel: 0.30, dec: 2.0, nx: 0.46 },
    { t: 14.46, kind: 'ep', midi: 68, vel: 0.32, dec: 2.4, nx: 0.52, lpf: 1740 },
    { t: 15.10, kind: 'bass', midi: 42, vel: 0.54, dur: 2.6 },
    { t: 15.10, kind: 'ep', midi: 54, vel: 0.34, dec: 3.5, nx: 0.38, lpf: 1650 },
    { t: 15.17, kind: 'ep', midi: 61, vel: 0.32, dec: 3.4, nx: 0.46, lpf: 1700 },
    { t: 15.24, kind: 'ep', midi: 66, vel: 0.34, dec: 3.3, nx: 0.52, lpf: 1750 },
    { t: 15.31, kind: 'ep', midi: 68, vel: 0.34, dec: 3.2, nx: 0.58, lpf: 1800 },
    { t: 15.38, kind: 'ep', midi: 70, vel: 0.36, dec: 3.2, nx: 0.64, lpf: 1850 },
    { t: 15.48, kind: 'guitar', midi: 78, vel: 0.34, dec: 2.6, nx: 0.50, acc: false, lpf: 2100 },
    { t: 15.75, kind: 'celesta', midi: 85, vel: 0.20, nx: 0.50, wet: 0.72, decScale: 1.3, cut: 2500 },
  ];

  function dispatchFinaleCue(ev, tAbs) {
    if (ev.kind === 'bass') {
      spawnFingerBass({ midi: ev.midi, time: tAbs, velocity: ev.vel, dur: ev.dur, bus: musicBus });
    } else if (ev.kind === 'perc') {
      spawnSoftPerc({ kind: ev.perc, time: tAbs, velocity: ev.vel, normX: ev.nx ?? 0.5, bus: musicBus });
    } else if (ev.kind === 'strings') {
      const ch = MOVEMENTS[ev.mov].chords[ev.ch];
      spawnWarmStrings({ chordSpec: ch, time: tAbs, attack: ev.att, decay: ev.dec, peak: ev.peak, customDest: musicBus, cutoffHz: ev.cut });
    } else if (ev.kind === 'ep') {
      spawnFeltEP({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        decay: ev.dec,
        normX: ev.nx,
        bus: musicBus,
        wet: 0.56,
        attack: 0.011,
        hammer: Boolean(ev.ham),
        lpfStart: ev.lpf,
        lpfEnd: 580,
      });
    } else if (ev.kind === 'guitar') {
      spawnNylonGuitar({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        decay: ev.dec,
        normX: ev.nx,
        bus: musicBus,
        wet: 0.50,
        accent: Boolean(ev.acc),
        lpfStart: ev.lpf || 0,
      });
    } else if (ev.kind === 'flute') {
      spawnFluteLead({ freq: midiToHz(ev.midi), time: tAbs, velocity: ev.vel, dur: ev.dur, normX: ev.nx, bus: musicBus, wet: 0.56 });
    } else if (ev.kind === 'celesta') {
      spawnCelesta({
        freq: midiToHz(ev.midi),
        time: tAbs,
        velocity: ev.vel,
        normX: ev.nx,
        bus: sfxBus,
        wet: ev.wet,
        decayScale: ev.decScale,
        lowpassHz: ev.cut,
        attack: 0.008,
      });
    }
  }

  function pumpFinaleFanfare(now) {
    if (now >= finaleFanfareUntil || finaleEventCursor >= FINALE_CUES.length) return;
    if (!state.audioStarted || state.muted || suspendedByBg) return;
    const horizon = Math.min(finaleFanfareUntil + 0.05, now + LOOKAHEAD_SEC);
    while (finaleEventCursor < FINALE_CUES.length) {
      const ev = FINALE_CUES[finaleEventCursor];
      const tAbs = finaleFanfareStart + ev.t;
      if (tAbs > horizon) break;
      if (tAbs >= now - 0.08) {
        dispatchFinaleCue(ev, Math.max(now + 0.004, tAbs));
      }
      finaleEventCursor += 1;
    }
  }

  function playGrandFinaleFanfare() {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.004;
      finaleFanfareStart = now;
      finaleFanfareUntil = now + 16.0;
      finaleEventCursor = 0;
      pumpFinaleFanfare(now);
    } catch (_) {}
  }

  function onPhaseUnlock(idx = 0) {
    try {
      if (!canPlay()) return;
      const now = ctx.currentTime + 0.005;
      const stage = clamp(Math.round(Number(idx) || 0), 0, 7);

      // Compute exact next bar downbeat (or +1 bar if < 0.36s away) so rising arpeggio resolves on Beat 1
      const songSec = getSongSeconds(now);
      let nextBarNum = Math.ceil(songSec / BAR_DUR);
      let landSec = nextBarNum * BAR_DUR;
      if (landSec - songSec < 0.36) {
        nextBarNum += 1;
        landSec = nextBarNum * BAR_DUR;
      }
      const landTime = ctxTimeOrigin + landSec;
      const waitDur = landTime - now;

      const movIdx = getMovementIdx();
      const curChord = MOVEMENTS[movIdx].chords[getChordIdxAt(now, false)];
      const destChordIdx = ((nextBarNum % SONG_BARS) + SONG_BARS) % SONG_BARS;
      const destPool = MOVEMENT_POOLS[movIdx][destChordIdx].climax;

      // Immediate warm bowed string swell blooming into the upcoming bar downbeat
      const swellAttack = clamp(waitDur, 0.35, 1.85);
      spawnWarmStrings({
        chordSpec: curChord,
        time: now,
        attack: swellAttack,
        decay: 2.7,
        peak: 0.036 + stage * 0.0038,
        customDest: musicBus,
        cutoffHz: 1080,
      });

      // Rising 4-note pickup harp/piano arpeggio landing squarely on the next downbeat
      const stepDur = waitDur >= 1.45 ? EIGHTH_DUR : SIXTEENTH_DUR;
      const pickupCount = 4;
      const topIdx = clamp(4 + Math.round(stage * 1.1), 4, destPool.length - 1);
      for (let k = 0; k <= pickupCount; k++) {
        const noteTime = Math.max(now + k * 0.06, landTime - (pickupCount - k) * stepDur);
        const noteMidi = destPool[clamp(topIdx - (pickupCount - k), 0, destPool.length - 1)];
        const isLanding = k === pickupCount;
        spawnNylonGuitar({
          freq: midiToHz(noteMidi),
          time: noteTime,
          velocity: isLanding ? 0.56 : 0.34 + k * 0.04,
          decay: isLanding ? 2.2 : 1.4,
          normX: 0.32 + k * 0.09,
          bus: musicBus,
          wet: 0.56,
          accent: isLanding,
          lpfStart: isLanding ? 2550 : 2150,
        });
        if (isLanding) {
          spawnFeltEP({
            freq: midiToHz(noteMidi - 12),
            time: noteTime,
            velocity: 0.40,
            decay: 3.0,
            normX: 0.5,
            bus: musicBus,
            wet: 0.54,
            hammer: true,
          });
        }
      }
    } catch (_) {}
  }

  function getPulse() {
    try {
      const sec = getSongSeconds();
      const totalBeats = sec / BEAT_DUR;
      const beatFloor = Math.floor(totalBeats);
      const bar = Math.floor(beatFloor / 4);
      return {
        beat: ((beatFloor % 4) + 4) % 4,
        beatPhase: clamp(totalBeats - beatFloor, 0, 1),
        bar,
        chordIdx: ((bar % SONG_BARS) + SONG_BARS) % SONG_BARS,
      };
    } catch (_) {
      return { beat: 0, beatPhase: 0, bar: 0, chordIdx: 0 };
    }
  }

  function update(dt = 0.016) {
    try {
      if (!ctx || ctx.state === 'closed' || suspendedByBg) return;
      const safeDt = clamp(Number(dt) || 0.016, 0.001, 0.1);
      const now = ctx.currentTime;

      // Prune any voices whose scheduled lifetime has elapsed (incl. comb filter voices)
      for (let i = activeVoices.length - 1; i >= 0; i--) {
        if (now > activeVoices[i].stopAt + 0.10) {
          cleanupVoice(activeVoices[i]);
        }
      }

      // Track Scene 7 post-climax settle for calm epilogue (guitar + solo piano)
      const isPostClimax = Boolean(state.solvedMask && state.solvedMask[7])
        || Boolean(state.puzzles && state.puzzles.s7 && state.puzzles.s7.grandDone);
      if (isPostClimax) {
        postClimaxTimer += safeDt;
      } else {
        postClimaxTimer = 0;
      }
      const afterglow = smoothstep(4.5, 9.0, postClimaxTimer);

      // Smooth 1.5-bar scene-focused band stem crossfade (max 3-4 stems active at once, -6dB duck during 16s finale fanfare)
      const effStage = getEffectiveStage();
      const finaleDuck = now < finaleFanfareUntil ? 0.50 : 1.0;
      const fadeRate = safeDt / (1.5 * BAR_DUR);
      if (layerGains && (Math.abs(effStage - lastTargetStage) > 0.001 || Math.abs(afterglow - lastAfterglow) > 0.005 || Math.abs(finaleDuck - lastFinaleDuck) > 0.01)) {
        lastTargetStage = effStage;
        lastAfterglow = afterglow;
        lastFinaleDuck = finaleDuck;
        const timeConst = finaleDuck < 1.0 ? 0.25 : (1.5 * BAR_DUR) / 3;
        for (let i = 0; i < 8; i++) {
          const target = Math.max(0.0001, computeStemTarget(i, effStage, afterglow) * finaleDuck);
          layerGains[i].gain.cancelScheduledValues(now);
          layerGains[i].gain.setTargetAtTime(target, now, timeConst);
        }
      }
      for (let i = 0; i < 8; i++) {
        const goal = computeStemTarget(i, effStage, afterglow) * finaleDuck;
        if (layerShadow[i] < goal) layerShadow[i] = Math.min(goal, layerShadow[i] + fadeRate * 1.4);
        else if (layerShadow[i] > goal) layerShadow[i] = Math.max(goal, layerShadow[i] - fadeRate);
      }

      // Pump 16-second 4-act Grand Finale Symphony cues on the same lookahead window
      pumpFinaleFanfare(now);

      if (musicBus) {
        musicBus.gain.setTargetAtTime(lerp(0.94, 0.80, afterglow), now, 0.5);
      }
      if (padFilter) {
        padFilter.frequency.setTargetAtTime(lerp(1100, 860, afterglow), now, 0.6);
      }
      if (padLfoGain) {
        padLfoGain.gain.setTargetAtTime(lerp(320, 210, afterglow), now, 0.6);
      }

      // Gentle ambient stream balance: restrained in Scene 0, vivid in shallow stream, tucked in climax/afterglow
      if (lowSplitOuts) {
        const lowScene = lerp(0.036, 0.050, smoothstep(0.15, 1.15, effStage));
        const lowTarget = lowScene * lerp(1.0, 0.84, afterglow);
        lowSplitOuts[0].gain.setTargetAtTime(lowTarget, now, 0.4);
        lowSplitOuts[1].gain.setTargetAtTime(lowTarget, now, 0.4);
      }
      if (ambTrickleOuts) {
        const introLift = lerp(0.72, 1.0, smoothstep(0.15, 1.15, effStage));
        const duck = 1 - 0.26 * smoothstep(3.5, 7.0, effStage);
        const targetTrk = 0.017 * introLift * duck * lerp(1.0, 0.85, afterglow);
        ambTrickleOuts[0].gain.setTargetAtTime(targetTrk, now, 0.35);
        ambTrickleOuts[1].gain.setTargetAtTime(targetTrk, now, 0.35);
      }

      // 75 BPM Lookahead Pump (0.20s ahead on 16th-note grid)
      if (!cursorInitialized || now - nextStepTime > 0.50) {
        sixteenthStep = Math.max(0, Math.ceil((now - ctxTimeOrigin) / SIXTEENTH_DUR));
        nextStepTime = ctxTimeOrigin + sixteenthStep * SIXTEENTH_DUR;
        cursorInitialized = true;
      }

      let guard = 0;
      while (nextStepTime < now + LOOKAHEAD_SEC && guard < 16) {
        if (state.audioStarted && !state.muted) {
          scheduleSixteenthStep(sixteenthStep, nextStepTime);
        }
        sixteenthStep += 1;
        nextStepTime += SIXTEENTH_DUR;
        guard += 1;
      }

      // Sparse distant night crickets (3.5..9s, thinning in Stage 7 花火)
      cricketTimer -= safeDt;
      if (cricketTimer <= 0) {
        const isClimaxStage = effStage >= 6.5;
        cricketTimer = isClimaxStage
          ? 7.5 + Math.random() * 6.5
          : 3.5 + Math.random() * 5.5;
        if (state.audioStarted && !state.muted) {
          const panX = Math.random() < 0.5 ? 0.08 + Math.random() * 0.25 : 0.67 + Math.random() * 0.25;
          spawnNightCricket(panX, 0, isClimaxStage ? 0.58 : 1.0);
          if (!isClimaxStage && Math.random() < 0.28) {
            spawnNightCricket(1 - panX, 0.42 + Math.random() * 0.25, 0.65);
          }
        }
      }
    } catch (_) {}
  }

  // Zero-percussive continuous velvety stream / summer-breeze drag glide
  function setDragGlide(speed0to1 = 0, isWater = false, normX = 0.5) {
    try {
      if (!ctx || !glideRig || ctx.state === 'closed') return;
      const now = ctx.currentTime;
      const spd = state.muted || suspendedByBg || !state.audioStarted
        ? 0
        : clamp(Number.isFinite(speed0to1) ? speed0to1 : 0, 0, 1);

      if (spd <= 0.02) {
        glideRig.gain.gain.setTargetAtTime(0.00001, now, 0.08);
        return;
      }

      const nx = clamp(Number.isFinite(normX) ? normX : 0.5, 0, 1);
      const bw = getBeatWarmthValue(now);
      const beatCut = lerp(0.92, 1.06, bw);
      const movIdx = getMovementIdx();
      const cIdx = getChordIdxAt(now, false);
      const chord = MOVEMENTS[movIdx].chords[cIdx];
      // Harmonize silky formant center near the current chord's warm middle harmonics (zero allocations)
      const freq = isWater
        ? lerp(midiToHz(chord.voicing[0]) * 1.45, midiToHz(chord.voicing[2] + 12), spd) * beatCut
        : lerp(midiToHz(chord.voicing[1] + 12), midiToHz(chord.voicing[3] + 12), spd) * beatCut;
      const targetGain = (isWater ? 0.025 * spd : 0.019 * spd) * lerp(0.92, 1.04, bw);

      glideRig.filter.frequency.setTargetAtTime(freq, now, 0.05);
      glideRig.gain.gain.setTargetAtTime(targetGain, now, 0.06);
      if (glideRig.panner && glideRig.panner.pan) {
        glideRig.panner.pan.setTargetAtTime(clamp((nx - 0.5) * 1.6, -0.85, 0.85), now, 0.05);
      }
    } catch (_) {}
  }

  function suspendForBackground() {
    try {
      suspendedByBg = true;
      if (ctx && ctx.state !== 'closed') {
        if (chargeRig) {
          chargeRig.env.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.03);
          wasCharging = false;
          chargeMilestone = 0;
        }
        if (glideRig) {
          glideRig.gain.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.03);
        }
      }
      if (ctx && ctx.state === 'running') {
        ctx.suspend().catch(() => {});
      }
    } catch (_) {}
  }

  function resumeFromBackground() {
    try {
      suspendedByBg = false;
      if (ctx && state.audioStarted && !state.muted && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  return {
    unlock,
    setMuted,
    playWaterRipple,
    playStarHarp,
    playWindChime,
    playChimeNote,
    playPinwheelWhir,
    playHeartLanternChime,
    playSparklerCrackle,
    playFireworkLaunch,
    playFireworkBloom,
    playLanternUnderArch,
    playMeteorShower,
    playGeometricLock,
    playEasterEggChime,
    playGrandFinaleFanfare,
    setChargeLevel,
    setDragGlide,
    onPhaseUnlock,
    getPulse,
    update,
    suspendForBackground,
    resumeFromBackground,
  };
}


// --- postcard.js ---
// High-resolution 3:4 portrait memorial art postcard synthesizer (1080 x 1440)
// Renders the currently active scene (0..7) with its horizonRatio, cam=0, remapped transient
// entities, scene title, and custom note (or scene echo/riddle line if note is blank).

function sanitizePlainNote(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24);
}

function pcRemapPoint(x, y, srcLayout, dstLayout) {
  const sw = srcLayout.w || 390;
  const sh = srcLayout.h || 844;
  const sHorizon = srcLayout.horizonY || sh * 0.56;
  const dw = dstLayout.w;
  const dh = dstLayout.h;
  const dHorizon = dstLayout.horizonY;

  const rx = (x / sw) * dw;
  let ry;
  if (y <= sHorizon) {
    ry = (y / Math.max(1, sHorizon)) * dHorizon;
  } else {
    const sRiver = Math.max(1, sh - sHorizon);
    const dRiver = Math.max(1, dh - dHorizon);
    ry = dHorizon + ((y - sHorizon) / sRiver) * dRiver;
  }
  return { x: rx, y: ry };
}

function pcRemapSystems(systems, srcLayout, dstLayout) {
  const sx = dstLayout.w / (srcLayout.w || 390);
  const sySky = dstLayout.horizonY / Math.max(1, srcLayout.horizonY || 460);
  const syRiver =
    (dstLayout.h - dstLayout.horizonY) /
    Math.max(1, (srcLayout.h || 844) - (srcLayout.horizonY || 460));
  const avgScale = (sx + sySky) * 0.5;

  const { sky, landscape, water } = systems;

  const remappedSky = {
    ...sky,
    meteors: sky.meteors.map((m) => {
      const p = pcRemapPoint(m.x, m.y, srcLayout, dstLayout);
      return {
        ...m,
        x: p.x,
        y: p.y,
        vx: m.vx * sx,
        vy: m.vy * sySky,
        len: m.len * avgScale,
      };
    }),
    fireworks: sky.fireworks.map((fw) => {
      const p0 = pcRemapPoint(fw.x, fw.y, srcLayout, dstLayout);
      const pt = pcRemapPoint(fw.tx, fw.ty, srcLayout, dstLayout);
      const pc = fw.curX !== undefined ? pcRemapPoint(fw.curX, fw.curY, srcLayout, dstLayout) : p0;
      return {
        ...fw,
        x: p0.x,
        y: p0.y,
        tx: pt.x,
        ty: pt.y,
        curX: pc.x,
        curY: pc.y,
        trail: fw.trail.map((tp) => pcRemapPoint(tp.x, tp.y, srcLayout, dstLayout)),
      };
    }),
    fireworkParticles: sky.fireworkParticles.map((fp) => {
      const p = pcRemapPoint(fp.x, fp.y, srcLayout, dstLayout);
      return {
        ...fp,
        x: p.x,
        y: p.y,
        size: fp.size * clamp(avgScale, 0.9, 1.85),
        history: fp.history.map((hp) => pcRemapPoint(hp.x, hp.y, srcLayout, dstLayout)),
      };
    }),
    activeBlooms: (sky.activeBlooms || []).map((ab) => {
      const p = pcRemapPoint(ab.x, ab.y, srcLayout, dstLayout);
      return { ...ab, x: p.x, y: p.y };
    }),
    dissolvingWisps: (sky.dissolvingWisps || []).map((wsp) => {
      const pa = pcRemapPoint(wsp.ax, wsp.ay, srcLayout, dstLayout);
      const pc = pcRemapPoint(wsp.cx, wsp.cy, srcLayout, dstLayout);
      const pb = pcRemapPoint(wsp.bx, wsp.by, srcLayout, dstLayout);
      return { ...wsp, ax: pa.x, ay: pa.y, cx: pc.x, cy: pc.y, bx: pb.x, by: pb.y };
    }),
    stardustMotes: (sky.stardustMotes || []).map((mt) => {
      const p = pcRemapPoint(mt.x, mt.y, srcLayout, dstLayout);
      return { ...mt, x: p.x, y: p.y, vx: mt.vx * sx, vy: mt.vy * sySky, size: mt.size * clamp(avgScale, 0.9, 1.85) };
    }),
    skyLanterns: (sky.skyLanterns || []).map((ln) => {
      const p = pcRemapPoint(ln.x, ln.y, srcLayout, dstLayout);
      return {
        ...ln,
        x: p.x,
        y: p.y,
        vx: (ln.vx || 0) * sx,
        vy: (ln.vy || 0) * sySky,
        scale: (ln.scale || 1) * clamp(avgScale, 0.85, 1.55),
      };
    }),
    livePreview: { active: false, segLen: 0, starIdx: -1 },
    sparklerSparks: sky.sparklerSparks.map((sp) => {
      const p = pcRemapPoint(sp.x, sp.y, srcLayout, dstLayout);
      return {
        ...sp,
        x: p.x,
        y: p.y,
        vx: sp.vx * sx,
        vy: sp.vy * sySky,
      };
    }),
  };

  const remappedWater = {
    ...water,
    ripples: water.ripples.map((rp) => {
      const p = pcRemapPoint(rp.x, rp.y, srcLayout, dstLayout);
      return {
        ...rp,
        x: p.x,
        y: p.y,
        r: rp.r * sx,
        maxR: rp.maxR * sx,
      };
    }),
    riverLanterns: water.riverLanterns.map((ln) => {
      const p = pcRemapPoint(ln.x, ln.y, srcLayout, dstLayout);
      return {
        ...ln,
        x: p.x,
        y: p.y,
        archOffset: ln.archOffset * sx,
        climbRate: ln.climbRate * syRiver,
      };
    }),
  };

  return {
    sky: remappedSky,
    landscape,
    water: remappedWater,
  };
}

function generatePostcardCanvas(systems, liveState, customNote = '') {
  const W = 1080;
  const H = 1440;

  const activeIdx = clamp(Math.round(liveState.scrollPos ?? liveState.sceneIndex ?? 0), 0, SCENES.length - 1);
  const sceneObj = SCENES[activeIdx];

  const sceneCanvas = document.createElement('canvas');
  sceneCanvas.width = W;
  sceneCanvas.height = H;
  const offRenderer = createRenderer(sceneCanvas);
  offRenderer.skyBuffer.width = W;
  offRenderer.skyBuffer.height = Math.round(H * 0.78);

  const dstLayout = {
    w: W,
    h: H,
    dpr: 1,
    horizonY: Math.round(H * sceneObj.horizonRatio),
    focalW: W,
    centerX: W * 0.5,
    bridgeLeft: W * 0.05,
    bridgeRight: W * 0.95,
    archHeight: Math.round(W * 0.102),
    archRadiusX: Math.round(W * 0.235),
    isWide: false,
  };

  const posterState = {
    ...liveState,
    sceneIndex: activeIdx,
    scrollPos: activeIdx,
    targetScrollPos: activeIdx,
    scrollVel: 0,
    sceneLockPulse: 0,
    lockRings: [],
    eggGlints: [],
    introFade: 0,
    quality: 1.0,
    cam: { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, zoom: 1.0, targetZoom: 1.0, zoomVel: 0, pointerType: 'touch' },
    ribbon: [],
    layout: dstLayout,
  };

  const remappedSystems = pcRemapSystems(systems, liveState.layout, dstLayout);

  renderSceneFrame(offRenderer, remappedSystems, posterState, {
    hidePointerSparkler: true,
    skipIntroFade: true,
  });

  const card = document.createElement('canvas');
  card.width = W;
  card.height = H;
  const ctx = card.getContext('2d');

  ctx.drawImage(sceneCanvas, 0, 0);

  const bottomVeil = ctx.createLinearGradient(0, H * 0.77, 0, H);
  bottomVeil.addColorStop(0, 'rgba(5, 8, 22, 0)');
  bottomVeil.addColorStop(0.65, 'rgba(5, 8, 22, 0.54)');
  bottomVeil.addColorStop(1, 'rgba(4, 6, 18, 0.86)');
  ctx.fillStyle = bottomVeil;
  ctx.fillRect(0, H * 0.77, W, H * 0.23);

  ctx.strokeStyle = 'rgba(255, 238, 208, 0.20)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = 'rgba(255, 224, 168, 0.45)';
  ctx.lineWidth = 2.5;
  const cLen = 24;
  const pad = 42;
  const corners = [
    [pad, pad, 1, 1],
    [W - pad, pad, -1, 1],
    [pad, H - pad, 1, -1],
    [W - pad, H - pad, -1, -1],
  ];
  for (let i = 0; i < corners.length; i++) {
    const [cx, cy, sx, sy] = corners[i];
    ctx.beginPath();
    ctx.moveTo(cx, cy + sy * cLen);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + sx * cLen, cy);
    ctx.stroke();
  }

  const fontCallig = '"Kaiti SC", "STKaiti", "LXGW WenKai", "BiauKai", "DFKai-SB", "KaiTi", "FangSong", "Songti SC", "Noto Serif SC", serif';
  const fontEditorial = '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", Georgia, serif';
  const PC_CN_NUMS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌'];
  const note = sanitizePlainNote(customNote);
  const isSolved = Boolean(liveState.solvedMask && liveState.solvedMask[activeIdx]);
  const fallbackPoem = (isSolved ? sceneObj.echo : sceneObj.riddle).replace(/\n+/g, ' ');
  const lineText = note || fallbackPoem;

  if (lineText) {
    ctx.save();
    ctx.shadowColor = 'rgba(4, 6, 18, 0.75)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = note
      ? 'rgba(255, 246, 228, 0.94)'
      : isSolved
        ? 'rgba(255, 232, 178, 0.88)'
        : 'rgba(218, 230, 252, 0.80)';
    ctx.font = note ? `400 36px ${fontCallig}` : `400 30px ${fontCallig}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lineText, W * 0.5, H - 172, W - 140);
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 240, 214, 0.88)';
  ctx.font = `400 40px ${fontCallig}`;
  ctx.fillText('星 河 渡', 78, H - 98);

  ctx.fillStyle = 'rgba(196, 214, 246, 0.68)';
  ctx.font = `300 22px ${fontEditorial}`;
  ctx.fillText(`夏夜光影签 · ${PC_CN_NUMS[activeIdx] || ''} · ${sceneObj.name}`, 78, H - 62);

  const sealSize = 62;
  const sealX = W - 78 - sealSize;
  const sealY = H - 62 - sealSize;
  const traceRoundRect = (rx, ry, rw, rh, rr) => {
    ctx.beginPath();
    ctx.moveTo(rx + rr, ry);
    ctx.lineTo(rx + rw - rr, ry);
    ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + rr);
    ctx.lineTo(rx + rw, ry + rh - rr);
    ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - rr, ry + rh);
    ctx.lineTo(rx + rr, ry + rh);
    ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - rr);
    ctx.lineTo(rx, ry + rr);
    ctx.quadraticCurveTo(rx, ry, rx + rr, ry);
    ctx.closePath();
  };

  traceRoundRect(sealX, sealY, sealSize, sealSize, 5);
  ctx.fillStyle = 'rgba(218, 92, 82, 0.15)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(222, 94, 84, 0.84)';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  traceRoundRect(sealX + 4.5, sealY + 4.5, sealSize - 9, sealSize - 9, 3);
  ctx.strokeStyle = 'rgba(236, 122, 112, 0.46)';
  ctx.lineWidth = 1.0;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 220, 212, 0.90)';
  ctx.font = `400 21px ${fontCallig}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('夏夜', sealX + sealSize * 0.5, sealY + sealSize * 0.34);
  ctx.fillText('星津', sealX + sealSize * 0.5, sealY + sealSize * 0.70);

  const totalCollectibles = COLLECTIBLES.length || 10;
  const discoveredCount = Array.isArray(liveState.discoveredEggs)
    ? liveState.discoveredEggs.slice(0, totalCollectibles).filter(Boolean).length
    : 0;
  const isFullCollection = discoveredCount >= totalCollectibles;
  if (isFullCollection) {
    const goldSealSize = 54;
    const gSealX = sealX - 16 - goldSealSize;
    const gSealY = H - 62 - goldSealSize;
    traceRoundRect(gSealX, gSealY, goldSealSize, goldSealSize, 5);
    ctx.fillStyle = 'rgba(218, 128, 72, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 224, 152, 0.86)';
    ctx.lineWidth = 2.0;
    ctx.stroke();

    traceRoundRect(gSealX + 4, gSealY + 4, goldSealSize - 8, goldSealSize - 8, 3);
    ctx.strokeStyle = 'rgba(226, 98, 86, 0.72)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 238, 198, 0.94)';
    ctx.font = `400 18px ${fontCallig}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('拾光', gSealX + goldSealSize * 0.5, gSealY + goldSealSize * 0.34);
    ctx.fillText('满卷', gSealX + goldSealSize * 0.5, gSealY + goldSealSize * 0.69);
  }
  if (discoveredCount > 0) {
    ctx.fillStyle = isFullCollection ? 'rgba(255, 232, 174, 0.90)' : 'rgba(255, 224, 158, 0.76)';
    ctx.font = `300 20px ${fontEditorial}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    const countX = isFullCollection ? sealX - 16 - 54 - 16 : sealX - 18;
    ctx.fillText(`✦ ${discoveredCount}/${totalCollectibles}`, countX, H - 62);
  }

  return card;
}

function triggerCanvasDownload(canvas, filename = 'xinghedu-summer-night.png') {
  return new Promise((resolve) => {
    try {
      if (!canvas.toBlob) {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        resolve({ ok: true, dataUrl });
        return;
      }

      canvas.toBlob((blob) => {
        if (!blob) {
          resolve({ ok: false, dataUrl: '' });
          return;
        }
        let blobUrl = '';
        try {
          blobUrl = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
          resolve({ ok: true });
        } catch (_) {
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          resolve({ ok: false });
        }
      }, 'image/png');
    } catch (_) {
      resolve({ ok: false });
    }
  });
}


// --- main.js ---
// Entry orchestrator: 8-Scene Summer Festival & Star-River Riddle Scroll,
// 3D Z-depth choreography + depth zoom, Finale-gated star drawing, per-scene sky interactions,
// Scene 5 "掬水星归天" scoop gesture, smooth silhouette walk, and 3:4 postcard.

function boot() {
  const canvas = document.getElementById('stage');
  if (!canvas) return;

  const state = createAppState();
  let renderer;
  try {
    renderer = createRenderer(canvas);
    if (!renderer.ctx) throw new Error('Canvas 2D unavailable');
  } catch (_) {
    const fallback = document.getElementById('fallback-msg');
    if (fallback) fallback.hidden = false;
    return;
  }

  const systems = {
    sky: createSkySystem(),
    landscape: createLandscapeSystem(),
    water: createWaterAndEcologySystem(),
  };
  const audio = createAudioEngine(state);

  resizeRenderer(renderer, state);

  state._onWaterChimePulse = (rx, ry) => {
    spawnRipple(systems.water, rx, ry, 0.72, null, false);
  };

  const titleOverlay = document.getElementById('poetic-title');
  const riddleBanner = document.getElementById('riddle-banner');
  const riddleEyebrow = document.getElementById('riddle-eyebrow');
  const riddleText = document.getElementById('riddle-text');
  const MAIN_CN_NUMS = ['壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌'];
  const hudBar = document.getElementById('bottom-hud');
  const btnAudio = document.getElementById('btn-audio');
  const btnPrevScene = document.getElementById('btn-prev-scene');
  const btnNextScene = document.getElementById('btn-next-scene');
  const btnPostcard = document.getElementById('btn-postcard');
  const btnCollection = document.getElementById('btn-collection');
  const collectionBadge = document.getElementById('collection-badge');
  const btnSettings = document.getElementById('btn-settings');
  const phaseDotsWrap = document.getElementById('phase-dots');

  const collectToast = document.getElementById('collect-toast');
  const collectToastIcon = document.getElementById('collect-toast-icon');
  const collectToastTitle = document.getElementById('collect-toast-title');
  const collectToastSub = document.getElementById('collect-toast-sub');
  const collectToastSeal = document.getElementById('collect-toast-seal');

  const collectionModal = document.getElementById('collection-modal');
  const btnCloseCollection = document.getElementById('btn-close-collection');
  const collectionSeal = document.getElementById('collection-seal');
  const collectionCountLabel = document.getElementById('collection-count-label');
  const collectionTierPoem = document.getElementById('collection-tier-poem');
  const collectionStarRail = document.getElementById('collection-star-rail');
  const collectionProgressBox = document.querySelector('.collection-progress-box');
  const collectionGrid = document.getElementById('collection-grid');

  const postcardModal = document.getElementById('postcard-modal');
  const postcardImg = document.getElementById('postcard-preview-img');
  const postcardInput = document.getElementById('postcard-note-input');
  const btnSaveCard = document.getElementById('btn-save-card');
  const btnCloseCard = document.getElementById('btn-close-card');
  const postcardStatus = document.getElementById('postcard-status');

  const infoModal = document.getElementById('info-modal');
  const btnCloseInfo = document.getElementById('btn-close-info');
  const btnResetMemory = document.getElementById('btn-reset-memory');
  const infoStatus = document.getElementById('info-status');
  const eggCounterEl = document.getElementById('egg-counter');
  const btnReplayFinale = document.getElementById('btn-replay-finale');
  const finaleOverlay = document.getElementById('finale-overlay');
  const finaleSummary = document.getElementById('finale-summary');
  const btnFinalePostcard = document.getElementById('btn-finale-postcard');
  const btnFinaleLinger = document.getElementById('btn-finale-linger');

  let currentPostcardCanvas = null;
  let rippleDragAccum = 0;
  let skyPaintAccum = 0;
  let savePersistCooldown = 0;
  let navSwipeCooldown = 0;
  let titleFaded = false;

  let egg1HoldFired = false;
  let egg1WaterSwirlAccum = 0;
  let egg4FiredThisSwipe = false;
  let egg7SkyAngleAccum = 0;
  let egg7LastSkyAngle = null;
  let egg7CircleFired = false;
  let egg7LastTapAt = 0;
  let universalWishReadyAt = 0;
  let lastWaterVx = 0;
  let lastWaterVy = 0;
  let lastWaterMoveAt = 0;
  let pinwheelGrabbed = false;
  let collectToastTimer = 0;
  let collectFollowupTimer = 0;
  let badgePulseTimer = 0;

  const MAIN_COLLECTIBLE_SVGS = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c3-8 8-12 14-14-1 6-5 11-14 14z"/><path d="M5 19l6-6"/><path d="M13 6c1.5-1 3-.8 4.2.2"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 14c3-5 8-6 12-3-2 4-7 6-12 3z"/><path d="M6 14l-3 2.5v-5L6 14z"/><path d="M4 19c4-1.5 12-1.5 16 0"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11l8-6 8 6"/><rect x="7" y="11" width="10" height="8" rx="1"/><path d="M12 11v8M7 15h10"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16"/><path d="M9 6v3a3 3 0 0 0 6 0V6"/><path d="M12 12v6"/><circle cx="7" cy="18" r="1"/><circle cx="17" cy="16" r="1"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18l-3 4H6l-3-4z"/><path d="M12 5l4 10H8l4-10z"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4l1.8 4.2L18 10l-4.2 1.8L12 16l-1.8-4.2L6 10l4.2-1.8z"/><path d="M5 19h14M8 21h8"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c4-6 14-6 18 0"/><circle cx="9.5" cy="9.5" r="1.5"/><circle cx="14.5" cy="9.5" r="1.5"/><path d="M9.5 11.5v2.5M14.5 11.5v2.5"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="11" r="2.2"/><path d="M12 4v3M12 15v3M5 11h3M16 11h3M7 6l2.2 2.2M14.8 13.8L17 16M17 6l-2.2 2.2M9.2 13.8L7 16"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14c2-4 5-4 7 0s5 4 9-1"/><ellipse cx="7" cy="17" rx="3" ry="1.2"/><ellipse cx="16" cy="17" rx="3.5" ry="1.3"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="6" stroke-dasharray="2 3"/><circle cx="12" cy="6" r="1.3" fill="currentColor"/><circle cx="17.2" cy="15" r="1.3" fill="currentColor"/><circle cx="6.8" cy="15" r="1.3" fill="currentColor"/></svg>',
  ];

  function getCollectedCount() {
    if (!Array.isArray(state.discoveredEggs)) return 0;
    return state.discoveredEggs.slice(0, COLLECTIBLES.length).filter(Boolean).length;
  }

  function hideCollectToast() {
    clearTimeout(collectToastTimer);
    clearTimeout(collectFollowupTimer);
    if (!collectToast) return;
    collectToast.classList.remove('is-visible');
    collectToast.hidden = true;
  }

  function showCollectToast(iconHtml, titleStr, subStr, sealStr = '拾光') {
    if (!collectToast) return;
    clearTimeout(collectToastTimer);
    if (collectToastIcon) collectToastIcon.innerHTML = iconHtml;
    if (collectToastTitle) collectToastTitle.textContent = titleStr;
    if (collectToastSub) collectToastSub.textContent = subStr;
    if (collectToastSeal) collectToastSeal.textContent = sealStr;
    collectToast.hidden = false;
    requestAnimationFrame(() => {
      collectToast.classList.add('is-visible');
    });
    collectToastTimer = setTimeout(() => {
      collectToast.classList.remove('is-visible');
      setTimeout(() => {
        if (!collectToast.classList.contains('is-visible')) collectToast.hidden = true;
      }, 450);
    }, 3400);
  }

  function mainRenderStarRail(discoveredArr, isFull) {
    if (!collectionStarRail) return;
    const n = COLLECTIBLES.length;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const sx = 18 + (i / (n - 1)) * 324;
      const sy = 18 + Math.sin(i * 0.72 + 0.4) * 6.5;
      pts.push({ x: Number(sx.toFixed(1)), y: Number(sy.toFixed(1)), lit: Boolean(discoveredArr?.[i]) });
    }

    const parts = [];
    const guideD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
    parts.push(`<path d="${guideD}" fill="none" stroke="rgba(196,218,252,0.18)" stroke-width="1.1" stroke-dasharray="3 4"/>`);

    // Connect lit stars along the Amanogawa path (sequentially across unlocked stars)
    let prevLit = null;
    for (let i = 0; i < pts.length; i++) {
      if (!pts[i].lit) continue;
      if (prevLit) {
        parts.push(
          `<line x1="${prevLit.x}" y1="${prevLit.y}" x2="${pts[i].x}" y2="${pts[i].y}" stroke="${isFull ? 'rgba(255,226,158,0.88)' : 'rgba(255,214,136,0.58)'}" stroke-width="${isFull ? 1.8 : 1.35}" stroke-linecap="round"/>`
        );
      }
      prevLit = pts[i];
    }

    // Render 10 star nodes
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p.lit) {
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="${isFull ? 7.8 : 6.4}" fill="rgba(255,214,132,0.20)"/>`);
        parts.push(
          `<polygon points="${p.x},${p.y - 5.2} ${p.x + 1.5},${p.y - 1.5} ${p.x + 5.2},${p.y} ${p.x + 1.5},${p.y + 1.5} ${p.x},${p.y + 5.2} ${p.x - 1.5},${p.y + 1.5} ${p.x - 5.2},${p.y} ${p.x - 1.5},${p.y - 1.5}" fill="#ffe5a6"/>`
        );
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="1.4" fill="#fffdf6"/>`);
      } else {
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="rgba(10,16,38,0.82)" stroke="rgba(186,210,248,0.34)" stroke-width="1"/>`);
        parts.push(`<circle cx="${p.x}" cy="${p.y}" r="1.0" fill="rgba(196,220,255,0.42)"/>`);
      }
    }
    collectionStarRail.innerHTML = parts.join('');
  }

  function renderCollectionGrid() {
    const total = COLLECTIBLES.length;
    const count = getCollectedCount();
    const isFull = count >= total;
    if (collectionCountLabel) collectionCountLabel.textContent = `已拾光 ✦ ${count} / ${total}`;
    if (collectionProgressBox) collectionProgressBox.classList.toggle('is-complete', isFull);
    mainRenderStarRail(state.discoveredEggs, isFull);
    if (collectionSeal) {
      collectionSeal.textContent = isFull ? '星河满卷' : count >= 5 ? '半卷生辉' : '寻光';
      collectionSeal.classList.toggle('is-complete', isFull);
    }
    if (collectionTierPoem) {
      collectionTierPoem.textContent = isFull
        ? '十光俱全，画签已盖限定金印'
        : count >= 5
          ? '星火渐明，半卷生辉'
          : '初入星津，微光待寻';
    }
    if (!collectionGrid) return;

    collectionGrid.innerHTML = '';
    for (let i = 0; i < COLLECTIBLES.length; i++) {
      const item = COLLECTIBLES[i];
      const unlocked = Boolean(state.discoveredEggs?.[i]);
      const card = document.createElement('div');
      card.className = `collect-card ${unlocked ? 'is-unlocked' : 'is-locked'}`;

      const top = document.createElement('div');
      top.className = 'collect-card-top';
      const emblem = document.createElement('span');
      emblem.className = 'collect-card-emblem';
      emblem.innerHTML = MAIN_COLLECTIBLE_SVGS[i] || MAIN_COLLECTIBLE_SVGS[0];
      const stamp = document.createElement('span');
      stamp.className = 'collect-card-stamp';
      stamp.textContent = unlocked ? '已拾' : '待寻';
      top.appendChild(emblem);
      top.appendChild(stamp);

      const title = document.createElement('h3');
      title.className = 'collect-card-title';
      title.textContent = unlocked ? item.title : `未拾 · ${item.sceneLabel}`;

      const desc = document.createElement('p');
      desc.className = 'collect-card-desc';
      desc.textContent = unlocked ? item.poem : item.clue;

      const footer = document.createElement('div');
      footer.className = 'collect-card-footer';
      const tag = document.createElement('span');
      tag.className = 'collect-card-tag';
      tag.textContent = item.sceneLabel;
      footer.appendChild(tag);

      if (item.sceneIdx >= 0) {
        const jumpBtn = document.createElement('button');
        jumpBtn.type = 'button';
        jumpBtn.className = 'collect-card-jump';
        jumpBtn.textContent = unlocked ? '前往此境 ›' : '前往探索 ›';
        jumpBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          audio.unlock();
          if (collectionModal) collectionModal.hidden = true;
          navigateToScene(item.sceneIdx, false);
          audio.onPhaseUnlock?.(item.sceneIdx);
        });
        footer.appendChild(jumpBtn);
      }

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(desc);
      card.appendChild(footer);
      collectionGrid.appendChild(card);
    }
  }

  function syncEggCounter() {
    const total = COLLECTIBLES.length;
    const count = getCollectedCount();
    if (eggCounterEl) eggCounterEl.textContent = `夏夜拾光：✦ ${count} / ${total}`;
    if (collectionBadge) collectionBadge.textContent = `${count}/${total}`;
    if (finaleSummary) finaleSummary.textContent = `已渡八境 · 拾光 ✦ ${count} / ${total}`;
    if (collectionModal && !collectionModal.hidden) renderCollectionGrid();
  }

  function syncReplayFinaleBtn() {
    if (btnReplayFinale) {
      btnReplayFinale.hidden = !Boolean(state.solvedMask[7]);
    }
  }

  state._onEggDiscovered = (idx, isNew, isAllComplete) => {
    syncEggCounter();
    if (isNew) {
      const item = COLLECTIBLES[idx];
      if (item) {
        showCollectToast(
          MAIN_COLLECTIBLE_SVGS[idx] || MAIN_COLLECTIBLE_SVGS[0],
          `✦ 新拾光 · ${item.title}`,
          item.poem,
          '拾光'
        );
      }
      if (btnCollection) {
        clearTimeout(badgePulseTimer);
        btnCollection.classList.add('is-pulse');
        badgePulseTimer = setTimeout(() => btnCollection.classList.remove('is-pulse'), 1800);
      }
    }
    if (isAllComplete && !state.allCollectedCelebrated) {
      state.allCollectedCelebrated = true;
      persistState(state);
      triggerMeteorShower(systems.sky, state, audio);
      clearTimeout(collectFollowupTimer);
      collectFollowupTimer = setTimeout(() => {
        showCollectToast(
          MAIN_COLLECTIBLE_SVGS[7],
          '✦ 星河满卷 · 十光俱全',
          '已解锁夏夜光影签「拾光满卷」限定金印',
          '满卷'
        );
      }, isNew ? 2400 : 120);
    }
  };

  function mainGetSolvedLandmarkNormPos(idx) {
    const coords = [
      { nx: 0.34, ny: 0.46 },
      { nx: 0.80, ny: 0.52 },
      { nx: 0.50, ny: 0.50 },
      { nx: 0.50, ny: 0.44 },
      { nx: 0.52, ny: 0.64 },
      { nx: 0.56, ny: 0.24 },
      { nx: 0.50, ny: 0.49 },
      { nx: 0.50, ny: 0.34 },
    ];
    return coords[clamp(idx, 0, coords.length - 1)];
  }

  function mainPushRibbonPoint(x, y) {
    const pts = state.ribbon;
    if (pts.length > 0) {
      const last = pts[pts.length - 1];
      const dist = Math.hypot(x - last.x, y - last.y);
      if (last.strokeId === state.ribbonStrokeId && dist < 3.5) return;
      if (last.strokeId === state.ribbonStrokeId && dist > 90) {
        state.ribbonStrokeId += 1;
      }
    }
    pts.push({ x, y, age: 0, strokeId: state.ribbonStrokeId });
    if (pts.length > 44) pts.shift();
  }

  function fadeOpeningTitle() {
    if (titleFaded) return;
    titleFaded = true;
    if (titleOverlay) {
      titleOverlay.classList.add('is-faded');
    }
    clearTimeout(fadeOpeningTitle._tid);
    fadeOpeningTitle._tid = setTimeout(() => {
      if (riddleBanner && !riddleBanner.classList.contains('is-visible')) {
        showRiddleForScene(state.sceneIndex, false);
      }
    }, 220);
  }

  function showRiddleForScene(idx, isSolvedEcho = false) {
    if (!riddleBanner) return;
    const sc = SCENES[clamp(idx, 0, SCENES.length - 1)];
    clearTimeout(showRiddleForScene._softTid);

    const bodyLine = isSolvedEcho
      ? sc.echo
      : state.solvedMask[sc.id]
        ? sc.echo
        : sc.riddle;
    if (riddleEyebrow && riddleText) {
      riddleEyebrow.textContent = `${MAIN_CN_NUMS[sc.id] || ''} · ${sc.name}`;
      riddleText.textContent = bodyLine;
    } else {
      riddleBanner.textContent = bodyLine;
    }

    if (isSolvedEcho) {
      riddleBanner.classList.remove('is-softened');
      riddleBanner.classList.add('is-visible', 'is-echo');
      return;
    }

    riddleBanner.classList.remove('is-echo', 'is-softened');
    if (titleFaded) {
      riddleBanner.classList.add('is-visible');
    }
    showRiddleForScene._softTid = setTimeout(() => {
      riddleBanner.classList.add('is-softened');
    }, 7200);
  }

  function syncSceneDots() {
    sceneDotButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === state.sceneIndex);
      btn.classList.toggle('is-solved', Boolean(state.solvedMask[idx]));
    });
    if (btnPrevScene) btnPrevScene.disabled = state.sceneIndex <= 0;
    if (btnNextScene) btnNextScene.disabled = state.sceneIndex >= SCENES.length - 1;
  }

  function navigateToScene(idx, instant = false) {
    const targetIdx = clamp(Math.round(idx), 0, SCENES.length - 1);
    const prevScroll = state.scrollPos;
    state.pendingAdvance.active = false;
    state.sceneIndex = targetIdx;
    state.targetScrollPos = targetIdx;
    state.sceneStayTime = 0;
    if (instant) {
      state.scrollPos = targetIdx;
      state.scrollVel = 0;
      state.lastSettledScene = targetIdx;
    }
    state.phaseIndex = clamp(Math.floor((targetIdx * 5) / 8), 0, 4);

    // Jumping from afar to Scene 6 or 7: ensure silhouettes start apart and walk smoothly together!
    if (!instant && (targetIdx === 6 || targetIdx === 7) && prevScroll < 5.5) {
      state.puzzles.s6.silTargetPresence = 1.0;
      state.puzzles.s6.silCloseness = Math.min(state.puzzles.s6.silCloseness, 0.15);
      state.puzzles.s6.silTargetCloseness = targetIdx === 7 ? 1.0 : Math.max(state.puzzles.s6.silTargetCloseness, 0.45);
    }
    if (targetIdx === 3 && !state.solvedMask[3]) {
      state.puzzles.s3.echoTimer = 0.6;
    }

    syncSceneDots();
    fadeOpeningTitle();
    showRiddleForScene(targetIdx, false);
    persistState(state);
  }

  function showFinalePlaque(eyebrowStr, bodyStr) {
    if (!riddleBanner) return;
    clearTimeout(showRiddleForScene._softTid);
    fadeOpeningTitle();
    if (riddleEyebrow && riddleText) {
      riddleEyebrow.textContent = eyebrowStr;
      riddleText.textContent = bodyStr;
    } else {
      riddleBanner.textContent = bodyStr;
    }
    riddleBanner.classList.remove('is-softened');
    riddleBanner.classList.add('is-visible', 'is-echo');
  }

  function startGrandFinaleSequence() {
    state.finaleSeq = {
      active: true,
      elapsed: 0,
      cueIdx: 0,
      overlayShown: false,
      lanternTimer: 0,
    };
    if (finaleOverlay) {
      finaleOverlay.classList.remove('is-visible');
      finaleOverlay.hidden = true;
    }
    if (state.sceneIndex !== 7) {
      navigateToScene(7, false);
    }
    state.pendingAdvance.active = false;
    state.cam.targetZoom = 0.90;
    for (let p = 0; p < 6; p++) {
      state.puzzles.s6.postTarget[p] = 1;
      state.ritual.postTarget[p] = 1;
    }
    state.puzzles.s6.silTargetPresence = 1;
    state.puzzles.s6.silTargetCloseness = 1;
    state.ritual.silTargetPresence = 1;
    state.ritual.silTargetCloseness = 1;
    state.ritual.haloTarget = 1;
    state.puzzles.s7.grandDone = true;
    state.puzzles.s7.haloAlpha = Math.max(state.puzzles.s7.haloAlpha || 0, 0.5);
    if (state.eggs) state.eggs.s6NodTimer = 1.0;
    systems.sky.milkySurge = 1.45;
    audio.playGrandFinaleFanfare?.();
    showFinalePlaque('壹幕 · 星河初醒', '敛尽夏夜火，万灯照古桥。');
  }

  function updateGrandFinaleSequence(dt) {
    const seq = state.finaleSeq;
    if (!seq || !seq.active) return;
    seq.elapsed += dt;
    const { layout } = state;
    const w = layout.w;
    const hY = layout.horizonY;

    if (seq.elapsed >= 1.6 && seq.elapsed <= 13.8) {
      seq.lanternTimer -= dt;
      if (seq.lanternTimer <= 0) {
        seq.lanternTimer = 0.95;
        skySpawnSkyLanterns(systems.sky, layout, 2);
      }
    }

    if (seq.cueIdx === 0 && seq.elapsed >= 1.8) {
      seq.cueIdx = 1;
      waterSpawnFinaleLanternWave(systems.water, layout, 6);
      launchFirework(systems.sky, layout, 0.26 * w, 0.30 * hY, audio, false);
      launchFirework(systems.sky, layout, 0.74 * w, 0.30 * hY, audio, false);
    }
    if (seq.cueIdx === 1 && seq.elapsed >= 4.2) {
      seq.cueIdx = 2;
      skyLaunchSecretFirework(systems.sky, layout, 0.23 * w, 0.32 * hY, audio);
      skyLaunchSecretFirework(systems.sky, layout, 0.77 * w, 0.32 * hY, audio);
      waterSpawnFinaleLanternWave(systems.water, layout, 5);
      showFinalePlaque('贰幕 · 万灯升穹', '千灯浮清河，星火入云霄。');
    }
    if (seq.cueIdx === 2 && seq.elapsed >= 5.6) {
      seq.cueIdx = 3;
      skyLaunchWishingMeteor(systems.sky, layout, 0.28 * w, 0.20 * hY, audio);
      skyLaunchWishingMeteor(systems.sky, layout, 0.72 * w, 0.24 * hY, audio);
      skySpawnSkyLanterns(systems.sky, layout, 4);
    }
    if (seq.cueIdx === 3 && seq.elapsed >= 7.6) {
      seq.cueIdx = 4;
      systems.sky.milkySurge = 1.55;
      launchFirework(systems.sky, layout, 0.20 * w, 0.28 * hY, audio, false);
      launchFirework(systems.sky, layout, 0.50 * w, 0.24 * hY, audio, false);
      launchFirework(systems.sky, layout, 0.80 * w, 0.28 * hY, audio, false);
      waterSpawnMoonlightKoi(state, layout.centerX, hY + (layout.h - hY) * 0.45);
    }
    if (seq.cueIdx === 4 && seq.elapsed >= 10.5) {
      seq.cueIdx = 5;
      launchFirework(systems.sky, layout, 0.25 * w, 0.30 * hY, audio, false);
      launchFirework(systems.sky, layout, 0.75 * w, 0.30 * hY, audio, false);
      skyLaunchGrandClimax(systems.sky, layout, audio);
      stateSpawnLockRing(state, 0.5, hY / (layout.h || 1) - 0.14, 'solved', [255, 228, 162], 1.45);
      state.sceneLockPulse = 1.0;
      showFinalePlaque('终幕 · 星河重逢', '年年夏祭夜，星河渡旧桥；\n童心犹在侧，灯火照今朝。');
    }
    if (seq.cueIdx === 5 && seq.elapsed >= 12.2) {
      seq.cueIdx = 6;
      triggerMeteorShower(systems.sky, state, audio);
      waterSpawnFinaleLanternWave(systems.water, layout, 5);
    }
    if (seq.cueIdx === 6 && seq.elapsed >= 14.0) {
      seq.cueIdx = 7;
      state.cam.targetZoom = 0.96;
    }
    if (seq.cueIdx === 7 && seq.elapsed >= 16.4) {
      seq.cueIdx = 8;
      seq.overlayShown = true;
      seq.active = false;
      if (finaleSummary) {
        finaleSummary.textContent = `已渡八境 · 拾光 ✦ ${getCollectedCount()} / ${COLLECTIBLES.length}`;
      }
      if (finaleOverlay) {
        finaleOverlay.hidden = false;
        requestAnimationFrame(() => {
          finaleOverlay.classList.add('is-visible');
        });
      }
    }
  }

  state._onSceneSettled = (idx) => {
    const ny = stateGetSceneHorizonRatio(idx, state.layout.isWide);
    stateSpawnLockRing(state, 0.5, ny, 'compass', [210, 232, 255], 0.78);
    audio.playGeometricLock?.(0.32, 0.5, false);
  };

  state._onSceneSolved = (idx) => {
    if (idx < 0 || idx >= SCENES.length || state.solvedMask[idx]) return;
    if (state.finaleSeq?.active && idx !== 7) {
      state.solvedMask[idx] = true;
      syncSceneDots();
      persistState(state);
      return;
    }
    state.solvedMask[idx] = true;
    state.sceneLockPulse = 1.0;
    const lm = mainGetSolvedLandmarkNormPos(idx);
    stateSpawnLockRing(state, lm.nx, lm.ny, 'solved', [255, 226, 158], 1.15);
    syncSceneDots();
    syncReplayFinaleBtn();
    persistState(state);
    audio.onPhaseUnlock?.(idx);
    audio.playGeometricLock?.(0.85, lm.nx, true);
    fadeOpeningTitle();
    showRiddleForScene(idx, true);

    if (idx === 7) {
      startGrandFinaleSequence();
    } else if (idx < SCENES.length - 1) {
      state.pendingAdvance = {
        active: true,
        timer: 2.95,
        toScene: idx + 1,
      };
    }
  };

  const sceneDotButtons = [];
  if (phaseDotsWrap) {
    SCENES.forEach((sc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phase-dot';
      btn.setAttribute('aria-label', sc.name);
      btn.title = sc.name;
      btn.innerHTML = `<span class="dot-core"></span><span class="dot-label">${sc.name}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        audio.unlock();
        navigateToScene(idx, false);
        audio.onPhaseUnlock?.(idx);

        if (idx === 6) {
          state.puzzles.s6.silTargetPresence = 1.0;
        } else if (idx === 7) {
          state.puzzles.s6.silTargetPresence = 1.0;
          state.puzzles.s6.silTargetCloseness = 1.0;
          for (let p = 0; p < 6; p++) state.puzzles.s6.postTarget[p] = 1;
        }
      });
      phaseDotsWrap.appendChild(btn);
      sceneDotButtons.push(btn);
    });
  }

  btnPrevScene?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (state.sceneIndex > 0) navigateToScene(state.sceneIndex - 1);
  });

  btnNextScene?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (state.sceneIndex < SCENES.length - 1) navigateToScene(state.sceneIndex + 1);
  });

  function syncAudioBtn() {
    if (!btnAudio) return;
    btnAudio.classList.toggle('is-muted', state.muted);
    btnAudio.setAttribute('aria-label', state.muted ? '开启夏夜音景' : '静音夏夜音景');
    const iconOn = btnAudio.querySelector('.icon-sound-on');
    const iconOff = btnAudio.querySelector('.icon-sound-off');
    if (iconOn && iconOff) {
      iconOn.style.display = state.muted ? 'none' : 'block';
      iconOff.style.display = state.muted ? 'block' : 'none';
    }
  }

  syncAudioBtn();
  syncSceneDots();
  syncEggCounter();
  syncReplayFinaleBtn();
  setTimeout(fadeOpeningTitle, 2400);

  function isModalOpen() {
    return (
      (postcardModal && !postcardModal.hidden) ||
      (collectionModal && !collectionModal.hidden) ||
      (infoModal && !infoModal.hidden) ||
      (finaleOverlay && !finaleOverlay.hidden)
    );
  }

  function mainUpdateCameraTarget(x, y, pointerType) {
    const { w, h } = state.layout;
    state.cam.pointerType = pointerType || 'touch';
    state.cam.tx = clamp((x / (w || 1) - 0.5) * 2, -1, 1);
    state.cam.ty = clamp((y / (h || 1) - 0.5) * 2, -1, 1);
  }

  // 2-finger horizontal swipe (scene nav) + 2-finger pinch (depth zoom) + mouse wheel (nav/zoom)
  let twoFingerStartX = 0;
  let twoFingerStartDist = 0;
  let twoFingerStartZoom = 1.0;
  let twoFingerActive = false;

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (isModalOpen()) return;
      if (e.touches && e.touches.length === 2) {
        twoFingerActive = true;
        state.ribbonStrokeId += 1;
        twoFingerStartX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        twoFingerStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        ) || 1;
        twoFingerStartZoom = state.cam.targetZoom;
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (!twoFingerActive || isModalOpen()) return;
      if (e.touches && e.touches.length === 2) {
        const curX = (e.touches[0].clientX + e.touches[1].clientX) * 0.5;
        const dx = curX - twoFingerStartX;
        const curDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (Math.abs(curDist - twoFingerStartDist) > 12) {
          const pinchScale = curDist / twoFingerStartDist;
          state.cam.targetZoom = clamp(twoFingerStartZoom * pinchScale, 0.90, 1.14);
        }
        if (navSwipeCooldown <= 0 && Math.abs(dx) > 46) {
          twoFingerActive = false;
          navSwipeCooldown = 0.6;
          if (dx < 0 && state.sceneIndex < SCENES.length - 1) {
            navigateToScene(state.sceneIndex + 1);
          } else if (dx > 0 && state.sceneIndex > 0) {
            navigateToScene(state.sceneIndex - 1);
          }
        }
      }
    },
    { passive: true }
  );

  canvas.addEventListener(
    'touchend',
    (e) => {
      if (!e.touches || e.touches.length < 2) twoFingerActive = false;
    },
    { passive: true }
  );

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (isModalOpen()) return;
      if (Math.abs(e.deltaX) > 26 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (navSwipeCooldown <= 0) {
          navSwipeCooldown = 0.6;
          if (e.deltaX > 0 && state.sceneIndex < SCENES.length - 1) {
            navigateToScene(state.sceneIndex + 1);
          } else if (e.deltaX < 0 && state.sceneIndex > 0) {
            navigateToScene(state.sceneIndex - 1);
          }
        }
      } else if (Math.abs(e.deltaY) > 4 && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        state.cam.targetZoom = clamp(state.cam.targetZoom - e.deltaY * 0.0008, 0.90, 1.14);
      }
    },
    { passive: true }
  );

  function mainHandleSceneUpperSkyCue(x, y, vx, vy) {
    const normX = clamp(x / (state.layout.w || 1), 0, 1);
    const sp = state.scrollPos;
    if (Math.abs(0 - sp) < 0.75) {
      landSpawnDuskBirdsAndFluff(systems.landscape, state, x, y, vx, vy, audio);
    } else if (Math.abs(1 - sp) < 0.75) {
      systems.landscape.bambooRustleVel = clamp(
        systems.landscape.bambooRustleVel + (vx >= 0 ? 1.4 : -1.4),
        -2.0,
        2.0
      );
      waterSpawnScene1Dewdrops(systems.water, state, x, y);
    } else if (Math.abs(2 - sp) < 0.75) {
      waterCarveScene2FogPocket(systems.water, x, y);
    } else if (Math.abs(4 - sp) < 0.75) {
      landBrushScene4Lanterns(systems.landscape, state, x, y, vx, audio);
    } else if (Math.abs(6 - sp) < 0.75) {
      landSpawnScene6BreezeRibbon(systems.landscape, state, x, y, vx, vy);
    }
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (isModalOpen()) return;
    canvas.setPointerCapture?.(e.pointerId);
    audio.unlock();
    fadeOpeningTitle();

    state.hasInteracted = true;
    state.idleSeconds = 0;
    hudBar?.classList.remove('is-dimmed');

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    state.ribbonStrokeId += 1;
    egg1HoldFired = false;
    egg1WaterSwirlAccum = 0;
    egg4FiredThisSwipe = false;
    egg7SkyAngleAccum = 0;
    egg7LastSkyAngle = null;
    egg7CircleFired = false;
    pinwheelGrabbed = false;
    if (state.eggs) {
      state.eggs.s3SweepSeq = [];
      state.eggs.s4LanternHits = [];
    }

    mainUpdateCameraTarget(x, y, e.pointerType);
    mainPushRibbonPoint(x, y);

    const { layout, puzzles } = state;
    const normX = clamp(x / (layout.w || 1), 0, 1);
    const normY = clamp(y / (layout.h || 1), 0, 1);

    let hitBridgeChime = false;
    if (state.scrollPos >= 5.3) {
      const chimePos = getWindChimePosition(layout, state);
      hitBridgeChime = Math.hypot(x - chimePos.x, y - chimePos.y) < 42;
    }

    Object.assign(state.pointer, {
      active: true,
      x,
      y,
      prevX: x,
      prevY: y,
      downX: x,
      downY: y,
      vx: 0,
      vy: 0,
      holdTime: 0,
      movedDist: 0,
      cumulativeDist: 0,
      isDragging: false,
      movedThisFrame: false,
      charge: 0,
      chargeFullFired: false,
      chimeTapped: hitBridgeChime,
      starHitOnDown: false,
      puzzleConsumedDown: false,
      lastStarIdx: -1,
    });
    skyPaintAccum = 0;

    if (hitBridgeChime) {
      brushWindChime(systems.landscape, 0.72, audio, normX);
      addMicroHarmony(state, 0.03);
      return;
    }

    // Scene 0: Direct pinwheel grab/nudge + Egg 0 right camphor tree canopy tap
    if (Math.abs(0 - state.scrollPos) < 0.75) {
      const pw = landGetPinwheelPos(state);
      if (Math.hypot(x - pw.x, y - pw.y) <= 105) {
        pinwheelGrabbed = true;
        landTapPinwheel(systems.landscape, state, normX, audio);
        state.pointer.puzzleConsumedDown = true;
      } else {
        const treeX = layout.centerX + layout.focalW * 0.34;
        const treeY = layout.horizonY - 64;
        if (Math.hypot(x - treeX, y - treeY) <= 58) {
          for (let k = 0; k < 14 && state.eggs.s0Leaves.length < 28; k++) {
            state.eggs.s0Leaves.push({
              x: treeX + (Math.random() - 0.5) * 44,
              y: treeY + (Math.random() - 0.5) * 26,
              vx: (Math.random() - 0.5) * 26 - 8,
              vy: 16 + Math.random() * 20,
              phase: Math.random() * Math.PI * 2,
              spin: (Math.random() - 0.5) * 4.5,
              rot: Math.random() * Math.PI * 2,
              angle: 0,
              size: 2.6 + Math.random() * 2.2,
              life: 0,
              age: 0,
              maxAge: 2.8 + Math.random() * 1.4,
            });
          }
          landSpawnDuskBirdsAndFluff(systems.landscape, state, treeX, treeY, -38, -22);
          stateDiscoverEasterEgg(state, 0, normX, normY, audio);
          state.pointer.puzzleConsumedDown = true;
        }
      }
    }

    // Scene 2: Tap-friendly firefly gather + Egg 2 village eave tap
    if (Math.abs(2 - state.scrollPos) < 0.75) {
      if (waterTryGatherScene2Fireflies(systems.water, state, x, y, audio)) {
        state.pointer.puzzleConsumedDown = true;
      }
      if (!state.pointer.puzzleConsumedDown) {
        const eaveCenters = [
          { x: layout.centerX - layout.focalW * 0.28, y: layout.horizonY - 12 },
          { x: layout.centerX - layout.focalW * 0.06, y: layout.horizonY - 15 },
          { x: layout.centerX + layout.focalW * 0.22, y: layout.horizonY - 13 },
        ];
        for (let k = 0; k < eaveCenters.length; k++) {
          if (Math.hypot(x - eaveCenters[k].x, y - eaveCenters[k].y) <= 48) {
            state.eggs.s2WindowPulse = 1.0;
            for (let fIdx = 0; fIdx < systems.water.fireflies.length; fIdx++) {
              const f = systems.water.fireflies[fIdx];
              const fx = f.nx * layout.w;
              const fy = f.ny * layout.h;
              const d = Math.hypot(fx - eaveCenters[k].x, fy - eaveCenters[k].y);
              if (d < 220) {
                const ang = Math.atan2(fy - eaveCenters[k].y, fx - eaveCenters[k].x) + Math.PI * 0.5;
                f.vx += Math.cos(ang) * 42;
                f.vy += Math.sin(ang) * 42 - 14;
              }
            }
            stateDiscoverEasterEgg(state, 2, normX, normY, audio);
            state.pointer.puzzleConsumedDown = true;
            break;
          }
        }
      }
    }

    // Scene 3: 5-Chime pavilion eaves tap
    if (Math.abs(3 - state.scrollPos) < 0.75) {
      for (let slot = 0; slot < 5; slot++) {
        const cPos = landGetScene3ChimePos(state, slot);
        if (Math.abs(x - cPos.x) <= 34 && y >= cPos.eaveY - 8 && y <= cPos.y + 28) {
          landTriggerScene3Chime(systems.landscape, state, slot, 0.85, audio);
          state.pointer.puzzleConsumedDown = true;
          return;
        }
      }
    }

    // Scene 4: Heart Lantern hit check on river
    if (Math.abs(4 - state.scrollPos) < 0.75 && y >= layout.horizonY - 8) {
      if (waterTryHitScene4Heart(state, x, y, audio)) {
        state.pointer.puzzleConsumedDown = true;
        spawnRipple(systems.water, x, y, 0.9, state, true);
        return;
      }
    }

    // Scene 5: "掬水星归天" 2-tap OR drag fallen water-star into vertex C
    if (Math.abs(5 - state.scrollPos) < 0.75 && !puzzles.s5.starBorn) {
      const cPos = skyGetScene5StarPos(state, 2, true);
      if (puzzles.s5.levitating && Math.hypot(x - cPos.x, y - cPos.y) <= 85) {
        skyCompleteScene5StarScoop(systems.sky, state, audio);
        state.pointer.puzzleConsumedDown = true;
        return;
      }
      const fPos = waterGetScene5FallenStarPos(state);
      const pickPos = puzzles.s5.levitating ? { x: puzzles.s5.heldX, y: puzzles.s5.heldY } : fPos;
      if (Math.hypot(x - pickPos.x, y - pickPos.y) <= 78) {
        puzzles.s5.holdingStar = true;
        puzzles.s5.levitating = false;
        puzzles.s5.returningStar = false;
        puzzles.s5.heldX = x;
        puzzles.s5.heldY = y;
        state.pointer.puzzleConsumedDown = true;
        spawnRipple(systems.water, pickPos.x, pickPos.y, 0.85, state, true);
        audio.playWaterRipple(normX, 0.8);
        return;
      }
    }

    // Egg 6 (Scene 6): Tap either bridge silhouette
    if (Math.abs(6 - state.scrollPos) < 0.75 && puzzles.s6.silPresence > 0.15 && !state.pointer.puzzleConsumedDown) {
      const approach = clamp(puzzles.s6.silCloseness, 0, 1);
      const halfSpan = (layout.bridgeRight - layout.bridgeLeft) * 0.34;
      const minGap = clamp(layout.focalW * 0.025, 8.5, 12.5);
      const leftX = lerp(layout.centerX - halfSpan, layout.centerX - minGap, approach);
      const rightX = lerp(layout.centerX + halfSpan, layout.centerX + minGap, approach);
      const leftY = getBridgeCurveY(layout, leftX) - 20;
      const rightY = getBridgeCurveY(layout, rightX) - 20;
      if (Math.hypot(x - leftX, y - leftY) <= 44 || Math.hypot(x - rightX, y - rightY) <= 44) {
        state.eggs.s6NodTimer = 1.0;
        stateDiscoverEasterEgg(state, 6, normX, normY, audio);
        state.pointer.puzzleConsumedDown = true;
      }
    }

    if (y >= layout.horizonY - 6) {
      // Egg 5 (Scene 5): double-tap water within 0.45s
      if (Math.abs(5 - state.scrollPos) < 0.75 && !state.pointer.puzzleConsumedDown) {
        const nowSec = performance.now() / 1000;
        const taps = state.eggs.waterTapTimes;
        taps.push(nowSec);
        while (taps.length > 0 && nowSec - taps[0] > 0.45) taps.shift();
        if (taps.length >= 2) {
          taps.length = 0;
          state.eggs.s5MirrorGrid = 1.0;
          stateDiscoverEasterEgg(state, 5, normX, normY, audio);
        }
      }
      const poked = !state.pointer.puzzleConsumedDown && waterPokeLantern(systems.water, state, x, y, audio);
      if (!poked) {
        spawnRipple(systems.water, x, y, 0.95, state, true);
        audio.playWaterRipple(normX, 0.85);
      } else {
        state.pointer.puzzleConsumedDown = true;
      }
      addMicroHarmony(state, 0.025);
    } else if (!state.pointer.puzzleConsumedDown) {
      if (Boolean(state.solvedMask[7])) {
        const res = tryWeaveStar(systems.sky, state, x, y, audio, true);
        state.pointer.starHitOnDown = res.hit;
        if (res.linked) addMicroHarmony(state, 0.038);
        else if (res.hit) addMicroHarmony(state, 0.018);
      } else {
        mainHandleSceneUpperSkyCue(x, y, 36, -18);
      }

      // Egg 7 (Scene 7): rapid double-tap in Scene 7 sky -> secret lotus firework
      const nowSec = performance.now() / 1000;
      let firedEgg7Double = false;
      if (Math.abs(7 - state.scrollPos) < 0.75 && !state.pointer.starHitOnDown && y < layout.horizonY - 14) {
        if (nowSec - egg7LastTapAt <= 0.42) {
          egg7LastTapAt = 0;
          firedEgg7Double = true;
          skyLaunchSecretFirework(systems.sky, layout, x, y, audio);
          stateDiscoverEasterEgg(state, 7, normX, normY, audio);
          state.pointer.puzzleConsumedDown = true;
        } else {
          egg7LastTapAt = nowSec;
        }
      }

      // Universal: rapid triple-tap on empty sky (3 taps within 0.85s, 3.0s cooldown)
      if (!firedEgg7Double && !state.pointer.starHitOnDown && y < layout.horizonY - 14 && nowSec >= universalWishReadyAt) {
        const stTaps = state.eggs.skyTapTimes;
        stTaps.push(nowSec);
        while (stTaps.length > 0 && nowSec - stTaps[0] > 0.85) stTaps.shift();
        if (stTaps.length >= 3) {
          stTaps.length = 0;
          universalWishReadyAt = nowSec + 3.0;
          skyLaunchWishingMeteor(systems.sky, layout, x, y, audio);
          audio.playEasterEggChime?.(8, normX);
        }
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (isModalOpen()) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!state.pointer.active) {
      if (e.pointerType === 'mouse') {
        mainUpdateCameraTarget(x, y, 'mouse');
      }
      return;
    }

    mainUpdateCameraTarget(x, y, e.pointerType);

    const dx = x - state.pointer.x;
    const dy = y - state.pointer.y;
    const stepDist = Math.hypot(dx, dy);

    state.pointer.prevX = state.pointer.x;
    state.pointer.prevY = state.pointer.y;
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.vx = dx * 45;
    state.pointer.vy = dy * 45;
    state.pointer.movedThisFrame = true;
    state.pointer.cumulativeDist += stepDist;
    state.pointer.movedDist = Math.hypot(x - state.pointer.downX, y - state.pointer.downY);
    state.idleSeconds = 0;

    mainPushRibbonPoint(x, y);

    const normX = clamp(x / (state.layout.w || 1), 0, 1);
    if (stepDist > 0.5) {
      audio.setDragGlide?.(
        clamp(stepDist / 20, 0.12, 1.0),
        y >= state.layout.horizonY - 4,
        normX
      );
    }

    if (!state.pointer.isDragging && state.pointer.movedDist > 18) {
      state.pointer.isDragging = true;
      if (state.pointer.charge > 0) {
        state.pointer.charge = 0;
        audio.setChargeLevel?.(0, normX);
      }
    }

    // Scene 5: Carrying scooped fallen star into sky vertex C
    if (state.puzzles.s5.holdingStar && !state.puzzles.s5.starBorn) {
      state.puzzles.s5.heldX = x;
      state.puzzles.s5.heldY = y;
      if (stepDist > 4) {
        emitSparkler(systems.sky, x, y, 2, 0.3);
      }
      const cPos = skyGetScene5StarPos(state, 2, true);
      if (Math.hypot(x - cPos.x, y - cPos.y) <= 85) {
        skyCompleteScene5StarScoop(systems.sky, state, audio);
      }
      return;
    }

    // Scene 0: Dragging/sweeping directly across pinwheel blades spins it
    if (Math.abs(0 - state.scrollPos) < 0.75 && stepDist > 1.5) {
      const spun = landSwipeScene0Wind(
        systems.landscape,
        state,
        x,
        y,
        stepDist,
        normX,
        audio,
        state.pointer.prevX,
        state.pointer.prevY,
        pinwheelGrabbed
      );
      if (spun && pinwheelGrabbed) return;
    }

    // Scene 3: Brushing across 5 pavilion chimes (+ Egg 3 left-to-right 0->1->2->3->4 sweep)
    if (Math.abs(3 - state.scrollPos) < 0.75 && state.pointer.isDragging) {
      for (let slot = 0; slot < 5; slot++) {
        const cPos = landGetScene3ChimePos(state, slot);
        if (Math.abs(x - cPos.x) <= 34 && y >= cPos.eaveY - 8 && y <= cPos.y + 28) {
          landTriggerScene3Chime(
            systems.landscape,
            state,
            slot,
            clamp(dx * 0.04, -0.9, 0.9) || 0.65,
            audio
          );
          const seq = state.eggs.s3SweepSeq;
          if (slot === seq.length) {
            seq.push(slot);
            if (seq.length === 5) {
              seq.length = 0;
              for (let k = 0; k < 24 && state.eggs.s3Petals.length < 48; k++) {
                const cSlot = landGetScene3ChimePos(state, k % 5);
                state.eggs.s3Petals.push({
                  x: cSlot.x + (Math.random() - 0.5) * 26,
                  y: cSlot.eaveY + Math.random() * 14,
                  vx: (Math.random() - 0.5) * 24 + 8,
                  vy: 18 + Math.random() * 22,
                  phase: Math.random() * Math.PI * 2,
                  rot: Math.random() * Math.PI * 2,
                  angle: Math.random() * Math.PI * 2,
                  spin: (Math.random() - 0.5) * 4,
                  size: 2.5 + Math.random() * 2.0,
                  warm: k % 2 === 0,
                  life: 0,
                  age: 0,
                  maxAge: 2.8 + Math.random() * 1.4,
                });
              }
              stateDiscoverEasterEgg(
                state,
                3,
                clamp(cPos.x / (state.layout.w || 1), 0, 1),
                clamp(cPos.y / (state.layout.h || 1), 0, 1),
                audio
              );
            }
          } else if (slot === 0) {
            state.eggs.s3SweepSeq = [0];
          } else if (seq[seq.length - 1] !== slot) {
            state.eggs.s3SweepSeq = [];
          }
          break;
        }
      }
    }

    // Scene 4: Dragging across Heart Lantern + Egg 4 >=4 distinct yatai lanterns in one swipe
    if (Math.abs(4 - state.scrollPos) < 0.75) {
      if (y >= state.layout.horizonY - 8) {
        waterTryHitScene4Heart(state, x, y, audio);
      } else if (state.pointer.isDragging && !egg4FiredThisSwipe) {
        const { layout } = state;
        const tr4 = stateGetSceneStageTransform(state, 4);
        const stringLy = layout.horizonY - 50;
        for (let i = 0; i < 9; i++) {
          const t = (i + 0.5) / 9;
          const lx = lerp(layout.centerX - layout.focalW * 0.34, layout.centerX + layout.focalW * 0.34, t);
          const ly = stringLy - 4 + Math.sin(t * Math.PI) * 9;
          const pos = stateProjectStagePoint(tr4, lx, ly, layout.centerX, layout.horizonY, 0);
          if (Math.hypot(x - pos.x, y - pos.y) < 42 && !state.eggs.s4LanternHits.includes(i)) {
            state.eggs.s4LanternHits.push(i);
            if (state.eggs.s4LanternHits.length >= 4) {
              egg4FiredThisSwipe = true;
              waterSpawnCraneBoat(state);
              stateDiscoverEasterEgg(
                state,
                4,
                normX,
                clamp(y / (layout.h || 1), 0, 1),
                audio
              );
              break;
            }
          }
        }
      }
    }

    if (y >= state.layout.horizonY - 4) {
      lastWaterVx = state.pointer.vx;
      lastWaterVy = state.pointer.vy;
      lastWaterMoveAt = performance.now();
      // Egg 1 (Scene 1): circle-swirl on water spawns moonlight koi
      if (Math.abs(1 - state.scrollPos) < 0.75 && !egg1HoldFired) {
        egg1WaterSwirlAccum += stepDist;
        if (egg1WaterSwirlAccum >= 240) {
          egg1HoldFired = true;
          waterSpawnMoonlightKoi(state, x, y);
          stateDiscoverEasterEgg(state, 1, normX, clamp(y / (state.layout.h || 1), 0, 1), audio);
        }
      }
      rippleDragAccum += stepDist;
      if (rippleDragAccum >= 26) {
        rippleDragAccum = 0;
        spawnRipple(systems.water, x, y, clamp(stepDist / 32, 0.45, 1.15), state, true);
        if (state.scrollPos >= 5.3) {
          waterBoostScene6Lanterns(systems.water, state);
        }
        addMicroHarmony(state, 0.012);
      }
    } else if (Boolean(state.solvedMask[7])) {
      // Strictly Finale-gated star-weaving & freehand stardust painting
      const res = tryWeaveStar(systems.sky, state, x, y, audio, false);
      if (res.linked) addMicroHarmony(state, 0.036);
      else if (stepDist > 6) addMicroHarmony(state, 0.004);

      // Egg 7 (Scene 7): rough circle >=220 deg sweep in one sky drag
      if (Math.abs(7 - state.scrollPos) < 0.75 && state.pointer.isDragging && !egg7CircleFired && stepDist >= 5) {
        const curDir = Math.atan2(dy, dx);
        if (egg7LastSkyAngle !== null) {
          let dAng = curDir - egg7LastSkyAngle;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          egg7SkyAngleAccum += dAng;
          if (Math.abs(egg7SkyAngleAccum) >= (220 * Math.PI) / 180) {
            egg7CircleFired = true;
            skyLaunchSecretFirework(systems.sky, state.layout, x, y, audio);
            stateDiscoverEasterEgg(state, 7, normX, clamp(y / (state.layout.h || 1), 0, 1), audio);
          }
        }
        egg7LastSkyAngle = curDir;
      }

      if (state.pointer.isDragging && y < state.layout.horizonY * 0.93) {
        skyPaintAccum += stepDist;
        state.ritual.skyPaintDist += stepDist;
        if (skyPaintAccum >= 30) {
          skyPaintAccum = 0;
          paintStardust(systems.sky, state, x, y);
          addMicroHarmony(state, 0.008);
        }
        if (state.ritual.skyPaintDist >= 650 && state.ritual.showerCooldown <= 0) {
          state.ritual.skyPaintDist = 0;
          state.ritual.showerCooldown = 12.0;
          state.ritual.r3Done = true;
          triggerMeteorShower(systems.sky, state, audio);
        }
      }
    } else if (state.pointer.isDragging && stepDist > 4) {
      // Egg 7 (Scene 7): rough circle >=220 deg sweep even before Finale firework solve
      if (Math.abs(7 - state.scrollPos) < 0.75 && !egg7CircleFired && stepDist >= 5) {
        const curDir = Math.atan2(dy, dx);
        if (egg7LastSkyAngle !== null) {
          let dAng = curDir - egg7LastSkyAngle;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          egg7SkyAngleAccum += dAng;
          if (Math.abs(egg7SkyAngleAccum) >= (220 * Math.PI) / 180) {
            egg7CircleFired = true;
            skyLaunchSecretFirework(systems.sky, state.layout, x, y, audio);
            stateDiscoverEasterEgg(state, 7, normX, clamp(y / (state.layout.h || 1), 0, 1), audio);
          }
        }
        egg7LastSkyAngle = curDir;
      }
      // Bespoke upper-sky interactions for Scenes 0–6 before Finale
      mainHandleSceneUpperSkyCue(x, y, state.pointer.vx, state.pointer.vy);
    }
  });

  function endPointer() {
    if (!state.pointer.active) return;
    const {
      x,
      y,
      movedDist,
      isDragging,
      holdTime,
      charge,
      chimeTapped,
      starHitOnDown,
      puzzleConsumedDown,
    } = state.pointer;
    const { layout, puzzles } = state;
    const normX = clamp(x / (layout.w || 1), 0, 1);

    audio.setChargeLevel?.(0, normX);
    audio.setDragGlide?.(0, false, normX);

    // Scene 5: releasing scooped star above horizonY * 0.55 or near vertex C completes scoop; short tap keeps levitating for 2nd tap
    if (puzzles.s5.holdingStar && !puzzles.s5.starBorn) {
      const cPos = skyGetScene5StarPos(state, 2, true);
      if (y < layout.horizonY * 0.55 || Math.hypot(x - cPos.x, y - cPos.y) <= 85) {
        skyCompleteScene5StarScoop(systems.sky, state, audio);
      } else if (movedDist <= 18) {
        puzzles.s5.holdingStar = false;
        puzzles.s5.levitating = true;
        puzzles.s5.heldX = x;
        puzzles.s5.heldY = Math.min(y, layout.horizonY + 18);
      } else {
        puzzles.s5.holdingStar = false;
        puzzles.s5.returningStar = true;
      }
    }

    const canCharge = Math.abs(7 - state.scrollPos) < 0.75 || Boolean(state.solvedMask[7]);
    waterReleaseFireflyHalo(systems.water, state, x, y, audio);
    if (
      isDragging &&
      y >= layout.horizonY + 8 &&
      !puzzles.s5.holdingStar &&
      performance.now() - lastWaterMoveAt <= 150 &&
      Math.hypot(lastWaterVx, lastWaterVy) >= 340
    ) {
      waterLaunchSkippingStone(systems.water, state, x, y, lastWaterVx, lastWaterVy, audio);
    }
    if (!isDragging && charge >= 0.35 && canCharge) {
      const targetY = y >= layout.horizonY - 6
        ? layout.horizonY * 0.30
        : Math.min(y, layout.horizonY * 0.42);
      launchFirework(systems.sky, layout, x, targetY, audio, true);
    } else if (!isDragging && movedDist <= 18 && holdTime < 0.36 && !chimeTapped && !puzzleConsumedDown) {
      if (y >= layout.horizonY + 6) {
        if (state.scrollPos >= 5.3) {
          if (!waterBoostScene6Lanterns(systems.water, state)) {
            const pass = state.puzzles.s6.archPassages;
            const motif = pass === 0 ? 'boat' : pass === 1 ? 'heart' : 'lotus';
            spawnRiverLantern(systems.water, layout, x, y, 0, motif);
          }
          addMicroHarmony(state, 0.025);
        }
      } else if (y < layout.horizonY - 18 && !starHitOnDown && state.solvedMask[7]) {
        launchFirework(systems.sky, layout, x, y, audio, false);
        addMicroHarmony(state, 0.02);
      }
    }

    if (state.cam.pointerType !== 'mouse') {
      state.cam.tx = 0;
      state.cam.ty = 0;
    }

    releaseSkyWeave(systems.sky, state);

    state.ribbonStrokeId += 1;
    if (state.eggs) {
      state.eggs.s3SweepSeq = [];
      state.eggs.s4LanternHits = [];
    }
    egg7LastSkyAngle = null;
    pinwheelGrabbed = false;

    state.pointer.active = false;
    state.pointer.holdTime = 0;
    state.pointer.charge = 0;
    state.pointer.chargeFullFired = false;
    state.pointer.isDragging = false;
    state.pointer.movedThisFrame = false;
    state.pointer.puzzleConsumedDown = false;
    state.pointer.lastStarIdx = -1;
  }

  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  btnAudio?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.setMuted(!state.muted);
    syncAudioBtn();
    persistState(state);
  });

  function refreshPostcardPreview() {
    const cleanNote = sanitizePlainNote(postcardInput ? postcardInput.value : state.savedNote);
    state.savedNote = cleanNote;
    persistState(state);

    currentPostcardCanvas = generatePostcardCanvas(systems, state, cleanNote);
    if (postcardImg) {
      postcardImg.src = currentPostcardCanvas.toDataURL('image/png');
    }
  }

  btnPostcard?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (!postcardModal) return;
    if (postcardInput) postcardInput.value = state.savedNote || '';
    if (postcardStatus) postcardStatus.textContent = '可点击下方保存，或直接长按画签保存图片';
    refreshPostcardPreview();
    postcardModal.hidden = false;
  });

  postcardInput?.addEventListener('input', () => {
    refreshPostcardPreview();
  });

  btnSaveCard?.addEventListener('click', async () => {
    if (!currentPostcardCanvas) refreshPostcardPreview();
    if (!currentPostcardCanvas) return;
    if (postcardStatus) postcardStatus.textContent = '正在凝结画签…';
    const res = await triggerCanvasDownload(currentPostcardCanvas, '星河渡-夏夜光影签.png');
    if (postcardStatus) {
      postcardStatus.textContent = res.ok
        ? '已触发下载保存；若未见文件，可直接长按上方画签保存'
        : '当前容器不支持直接下载，请长按上方画签图片保存';
    }
  });

  function closePostcardModal() {
    if (postcardModal) postcardModal.hidden = true;
  }

  btnCloseCard?.addEventListener('click', closePostcardModal);
  postcardModal?.addEventListener('click', (e) => {
    if (e.target === postcardModal) closePostcardModal();
  });

  btnSettings?.addEventListener('click', (e) => {
    e.stopPropagation();
    audio.unlock();
    if (infoStatus) infoStatus.textContent = '';
    if (infoModal) infoModal.hidden = false;
  });

  function closeInfoModal() {
    if (infoModal) infoModal.hidden = true;
  }

  btnCloseInfo?.addEventListener('click', closeInfoModal);
  infoModal?.addEventListener('click', (e) => {
    if (e.target === infoModal) closeInfoModal();
  });

  function openCollectionModal() {
    audio.unlock();
    hideCollectToast();
    renderCollectionGrid();
    if (collectionModal) collectionModal.hidden = false;
  }

  function closeCollectionModal() {
    if (collectionModal) collectionModal.hidden = true;
  }

  btnCollection?.addEventListener('click', (e) => {
    e.stopPropagation();
    openCollectionModal();
  });

  collectToast?.addEventListener('click', (e) => {
    e.stopPropagation();
    openCollectionModal();
  });

  btnCloseCollection?.addEventListener('click', closeCollectionModal);
  collectionModal?.addEventListener('click', (e) => {
    if (e.target === collectionModal) closeCollectionModal();
  });

  function closeFinaleOverlay() {
    if (!finaleOverlay) return;
    finaleOverlay.classList.remove('is-visible');
    finaleOverlay.hidden = true;
  }

  btnFinalePostcard?.addEventListener('click', () => {
    closeFinaleOverlay();
    if (!postcardModal) return;
    if (postcardInput) postcardInput.value = state.savedNote || '';
    if (postcardStatus) postcardStatus.textContent = '可点击下方保存，或直接长按画签保存图片';
    refreshPostcardPreview();
    postcardModal.hidden = false;
  });

  btnFinaleLinger?.addEventListener('click', () => {
    closeFinaleOverlay();
  });

  btnReplayFinale?.addEventListener('click', () => {
    closeInfoModal();
    audio.unlock();
    startGrandFinaleSequence();
  });

  btnResetMemory?.addEventListener('click', () => {
    const ok = clearSavedState(state);
    closeFinaleOverlay();
    state.lockRings.length = 0;
    state.scrollVel = 0;
    state.sceneLockPulse = 0;
    state.lastSettledScene = 0;
    systems.sky.starLinks.length = 0;
    systems.sky.paintedStars.length = 0;
    systems.sky.dissolvingWisps.length = 0;
    systems.sky.stardustMotes.length = 0;
    systems.sky.livePreview.active = false;
    systems.sky.activeBlooms.length = 0;
    systems.sky.fireworks.length = 0;
    systems.sky.fireworkParticles.length = 0;
    systems.sky.meteors.length = 0;
    systems.sky.showerQueue.length = 0;
    if (Array.isArray(systems.sky.skyLanterns)) systems.sky.skyLanterns.length = 0;
    systems.water.riverLanterns.length = 0;
    systems.water.ripples.length = 0;
    systems.water.dewdrops.length = 0;
    systems.water.fogClearPockets.length = 0;
    systems.water.skippingStones.length = 0;
    systems.water.skipSplashes.length = 0;
    systems.water.orbitHoldTimer = 0;
    systems.water.orbitingFireflyCount = 0;
    systems.water.fireflyHaloFired = false;
    systems.water.archGlowPulse = 0;
    hideCollectToast();
    systems.landscape.duskBirds.length = 0;
    systems.landscape.windFluff.length = 0;
    systems.landscape.breezeRibbons.length = 0;
    systems.landscape.pollenSparks.length = 0;
    syncPuzzlesToSolvedMask(state, true);
    syncRitualToPhase(state, 0, true);
    resizeRenderer(renderer, state);
    if (postcardInput) postcardInput.value = '';
    syncSceneDots();
    syncEggCounter();
    syncReplayFinaleBtn();
    showRiddleForScene(0, false);
    if (infoStatus) {
      infoStatus.textContent = ok ? '八境记录已清空，夜色重归稻野' : '夜色已重置为稻野初境';
    }
  });

  let resizeRaf = 0;
  function handleResize() {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      resizeRenderer(renderer, state);
    });
  }
  window.addEventListener('resize', handleResize);
  window.visualViewport?.addEventListener('resize', handleResize);

  let paused = document.hidden;
  let lastTs = performance.now();

  function handleVisibility() {
    if (document.hidden) {
      paused = true;
      state.pointer.active = false;
      state.pointer.holdTime = 0;
      state.pointer.charge = 0;
      state.puzzles.s5.holdingStar = false;
      state.puzzles.s5.levitating = false;
      state.pointer.movedThisFrame = false;
      audio.setChargeLevel?.(0, 0.5);
      audio.setDragGlide?.(0, false, 0.5);
      audio.suspendForBackground();
      persistState(state);
    } else {
      paused = false;
      lastTs = performance.now();
      audio.resumeFromBackground();
    }
  }
  document.addEventListener('visibilitychange', handleVisibility);
  window.addEventListener('pagehide', () => {
    audio.setChargeLevel?.(0, 0.5);
    audio.setDragGlide?.(0, false, 0.5);
    audio.suspendForBackground();
    persistState(state);
  });

  function tick(now) {
    requestAnimationFrame(tick);
    if (paused) return;

    const rawDt = (now - lastTs) / 1000;
    lastTs = now;
    const dt = clamp(rawDt, 0.001, 0.05);

    const instFps = 1 / Math.max(0.004, rawDt);
    state.fpsSmooth = lerp(state.fpsSmooth, clamp(instFps, 15, 90), 0.05);
    if (state.fpsSmooth < 34 && state.quality > 0.55) {
      state.quality = Math.max(0.5, state.quality - 0.15);
      resizeRenderer(renderer, state);
    }

    state.time += dt;
    if (state.introFade > 0) {
      state.introFade = Math.max(0, state.introFade - dt * 0.72);
    }
    if (navSwipeCooldown > 0) {
      navSwipeCooldown = Math.max(0, navSwipeCooldown - dt);
    }

    if (audio.getPulse) {
      state.pulse = audio.getPulse();
    }

    if (state.pointer.active) {
      state.pointer.holdTime += dt;
      // Egg 1 (Scene 1): hold on water >= 0.55s spawns moonlight koi (once per hold)
      if (
        !egg1HoldFired &&
        !state.pointer.isDragging &&
        Math.abs(1 - state.scrollPos) < 0.75 &&
        state.pointer.y >= state.layout.horizonY + 6 &&
        state.pointer.holdTime >= 0.55
      ) {
        egg1HoldFired = true;
        waterSpawnMoonlightKoi(state, state.pointer.x, state.pointer.y);
        stateDiscoverEasterEgg(
          state,
          1,
          clamp(state.pointer.x / (state.layout.w || 1), 0, 1),
          clamp(state.pointer.y / (state.layout.h || 1), 0, 1),
          audio
        );
      }
    } else {
      state.idleSeconds += dt;
      if (state.idleSeconds > 6.5 && state.hasInteracted && !isModalOpen() && !state.finaleSeq.active) {
        hudBar?.classList.add('is-dimmed');
      } else if (state.finaleSeq.active) {
        hudBar?.classList.remove('is-dimmed');
      }
    }

    updateGrandFinaleSequence(dt);

    if (state.pendingAdvance.active) {
      state.pendingAdvance.timer -= dt;
      if (state.pendingAdvance.timer <= 0) {
        const nextIdx = state.pendingAdvance.toScene;
        state.pendingAdvance.active = false;
        navigateToScene(nextIdx, false);
      }
    }

    savePersistCooldown -= dt;
    if (savePersistCooldown <= 0) {
      savePersistCooldown = 6.0;
      persistState(state);
    }

    if (!state.pointer.active || !state.pointer.movedThisFrame) {
      audio.setDragGlide?.(0, false, 0.5);
    }
    state.pointer.movedThisFrame = false;

    updateRitualAndCamera(state, dt);
    updateSky(systems.sky, state, dt, audio);
    updateLandscape(systems.landscape, state, dt, audio);
    updateWaterAndEcology(systems.water, state, dt, audio);
    audio.update(dt);
    computeSceneLighting(systems, state, dt);

    renderSceneFrame(renderer, systems, state);
  }

  requestAnimationFrame(tick);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}


})();
