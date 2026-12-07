// High-resolution 3:4 portrait memorial art postcard synthesizer (1080 x 1440)
// Renders the currently active scene (0..7) with its horizonRatio, cam=0, remapped transient
// entities, scene title, and custom note (or scene echo/riddle line if note is blank).

import { SCENES, COLLECTIBLES, clamp } from './state.js';
import { createRenderer, renderSceneFrame } from './renderer.js';

export function sanitizePlainNote(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 24);
}

export function pcRemapPoint(x, y, srcLayout, dstLayout) {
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

export function generatePostcardCanvas(systems, liveState, customNote = '') {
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

export function triggerCanvasDownload(canvas, filename = 'xinghedu-summer-night.png') {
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
