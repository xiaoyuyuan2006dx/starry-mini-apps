// State, 8-Scene Summer Festival & Star-River Riddle Scroll, 3D Z-Depth Camera Choreography,
// critically-damped silhouette walk, local storage, and dynamic lighting model.

export const STORAGE_KEY = 'xinghedu_v2_state';

export const SCENES = [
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

export const COLLECTIBLES = [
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

export const PHASES = [
  { id: 0, name: '初汐', threshold: 0.0, desc: '暮色初合，溪水微澜' },
  { id: 1, name: '流萤', threshold: 0.20, desc: '苇风拂岸，流萤浮光' },
  { id: 2, name: '灯影', threshold: 0.42, desc: '远岸提灯，河灯渡桥' },
  { id: 3, name: '星津', threshold: 0.66, desc: '银汉垂野，星丝织梦' },
  { id: 4, name: '花火', threshold: 0.86, desc: '微光相依，夏花满穹' },
];

export const PARALLAX_MAX_X = 14;
export const PARALLAX_MAX_Y = 8;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function expDamp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-Math.max(0, lambda) * Math.max(0, dt)));
}

export function smoothDamp(current, target, velocity, smoothTime, dt, maxSpeed = Infinity) {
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

export function stateSpawnLockRing(state, nx, ny, style = 'diamond', color = [255, 224, 156], scale = 1.0) {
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

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerpColor(hexA, hexB, t) {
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

export function rgbaHex(hex, alpha) {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

export function stateParallaxOffset(state, depth) {
  const cam = state.cam;
  if (!cam) return { x: 0, y: 0 };
  return {
    x: cam.x * PARALLAX_MAX_X * depth,
    y: cam.y * PARALLAX_MAX_Y * depth,
  };
}

export function stateGetSceneHorizonRatio(scrollPos, isWide = false) {
  const s = clamp(scrollPos, 0, SCENES.length - 1);
  const i0 = Math.floor(s);
  const i1 = Math.min(SCENES.length - 1, i0 + 1);
  const frac = smoothstep(0, 1, s - i0);
  const base = lerp(SCENES[i0].horizonRatio, SCENES[i1].horizonRatio, frac);
  return isWide ? clamp(base + 0.015, 0.50, 0.75) : base;
}

// Hybrid 3D Z-Depth Camera Choreography (Dolly In / Tunnel Pass / Pull Back + Depth Zoom)
export function stateGetSceneStageTransform(state, sceneIdx) {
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

export function stateProjectStagePoint(tr, lx, ly, centerX, horizonY, sideSign = 0) {
  return {
    x: tr.cx + (lx + sideSign * tr.partSpread - centerX) * tr.scale,
    y: horizonY + tr.liftY + (ly - horizonY) * tr.scale,
  };
}

export function stateCreateEggs() {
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

export function stateDiscoverEasterEgg(state, eggIdx, nx, ny, audio) {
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

export function stateCreatePuzzles() {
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

export function stateCreateInitialRitual() {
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

export function syncRitualToPhase(state, phaseIdx, instant = false) {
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

export function syncPuzzlesToSolvedMask(state, instant = false) {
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

export function kindleNextBridgeLanternPair(state) {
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

export function stateComputeHarmonyFromProgress(state) {
  let solvedCount = 0;
  for (let i = 0; i < state.solvedMask.length; i++) {
    if (state.solvedMask[i]) solvedCount++;
  }
  const scrollBase = clamp(state.scrollPos / 7, 0, 1) * 0.72;
  const solvedBoost = (solvedCount / 8) * 0.28;
  return clamp(scrollBase + solvedBoost, 0.04, 1.0);
}

export function updateRitualAndCamera(state, dt) {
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

export function createAppState() {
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

export function addMicroHarmony(state, delta) {
  state.targetHarmony = clamp(state.targetHarmony + delta * 0.25, 0, 1);
  if (state.targetHarmony > state.unlockedMax) {
    state.unlockedMax = state.targetHarmony;
  }
}

export function completePhaseRitual(state, _ritualPhaseIdx) {
  addMicroHarmony(state, 0.04);
  return true;
}

export function addHarmony(state, delta) {
  addMicroHarmony(state, delta);
}

export function getPhaseIndex(harmony) {
  let idx = 0;
  for (let i = 0; i < PHASES.length; i++) {
    if (harmony >= PHASES[i].threshold) idx = i;
  }
  return idx;
}

export function loadSavedState() {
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

export function persistState(state) {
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

export function clearSavedState(state) {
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
