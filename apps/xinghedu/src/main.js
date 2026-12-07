// Entry orchestrator: 8-Scene Summer Festival & Star-River Riddle Scroll,
// 3D Z-depth choreography + depth zoom, Finale-gated star drawing, per-scene sky interactions,
// Scene 5 "掬水星归天" scoop gesture, smooth silhouette walk, and 3:4 postcard.

import {
  SCENES,
  COLLECTIBLES,
  clamp,
  lerp,
  createAppState,
  addMicroHarmony,
  persistState,
  clearSavedState,
  syncRitualToPhase,
  syncPuzzlesToSolvedMask,
  updateRitualAndCamera,
  stateSpawnLockRing,
  stateGetSceneHorizonRatio,
  stateGetSceneStageTransform,
  stateProjectStagePoint,
  stateDiscoverEasterEgg,
} from './state.js';
import {
  createSkySystem,
  updateSky,
  tryWeaveStar,
  paintStardust,
  releaseSkyWeave,
  launchFirework,
  triggerMeteorShower,
  skyGetScene5StarPos,
  skyCompleteScene5StarScoop,
  emitSparkler,
  skyLaunchSecretFirework,
  skyLaunchWishingMeteor,
  skySpawnSkyLanterns,
  skyLaunchGrandClimax,
} from './sky.js';
import {
  createLandscapeSystem,
  updateLandscape,
  brushWindChime,
  getWindChimePosition,
  getBridgeCurveY,
  landGetPinwheelPos,
  landTapPinwheel,
  landSwipeScene0Wind,
  landGetScene3ChimePos,
  landTriggerScene3Chime,
  landSpawnDuskBirdsAndFluff,
  landBrushScene4Lanterns,
  landSpawnScene6BreezeRibbon,
} from './landscape.js';
import {
  createWaterAndEcologySystem,
  updateWaterAndEcology,
  spawnRipple,
  spawnRiverLantern,
  waterTryHitScene4Heart,
  waterTryGatherScene2Fireflies,
  waterBoostScene6Lanterns,
  waterSpawnScene1Dewdrops,
  waterCarveScene2FogPocket,
  waterGetScene5FallenStarPos,
  waterSpawnMoonlightKoi,
  waterSpawnCraneBoat,
  waterSpawnFinaleLanternWave,
  waterLaunchSkippingStone,
  waterReleaseFireflyHalo,
  waterPokeLantern,
} from './water.js';
import {
  createRenderer,
  resizeRenderer,
  computeSceneLighting,
  renderSceneFrame,
} from './renderer.js';
import { createAudioEngine } from './audio.js';
import { generatePostcardCanvas, sanitizePlainNote, triggerCanvasDownload } from './postcard.js';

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
