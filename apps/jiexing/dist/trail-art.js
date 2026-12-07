"use strict";

window.TrailArt = (() => {
  const turn = Math.PI * 2;
  const paths = new Map();
  let nativePaths = false;
  try { nativePaths = typeof Path2D === "function" && !!new Path2D("M0 0"); } catch (_) {}

  // The authored outlines use absolute moves, lines, quadratic curves and closes.
  // An extra pair after a move is a line; subsequent curve pairs repeat the curve.
  function contour(outline) {
    const steps = [], sections = /([MLQZ])([^MLQZ]*)/g;
    let section;
    while ((section = sections.exec(outline))) {
      const command = section[1];
      if (command === "Z") { steps.push(["closePath", []]); continue; }
      const points = section[2].match(/[-+]?(?:\d+\.?\d*|\.\d+)/g).map(Number);
      const count = command === "Q" ? 4 : 2;
      for (let i=0; i<points.length; i+=count) {
        const method = command === "Q" ? "quadraticCurveTo" : command === "M" && i===0 ? "moveTo" : "lineTo";
        steps.push([method, points.slice(i,i+count)]);
      }
    }
    return steps;
  }

  function shape(c, outline, fill, stroke, width = .7) {
    let path = paths.get(outline);
    if (!path) {
      path = nativePaths ? new Path2D(outline) : contour(outline);
      paths.set(outline, path);
    }
    if (!nativePaths) {
      c.beginPath();
      for (const [method,points] of path) c[method](...points);
    }
    if (fill) {
      c.fillStyle = fill;
      if (nativePaths) c.fill(path); else c.fill();
    }
    if (stroke) {
      c.lineWidth = width; c.strokeStyle = stroke;
      if (nativePaths) c.stroke(path); else c.stroke();
    }
  }

  function oval(c, x, y, rx, ry, color) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, turn);
    c.fillStyle = color; c.fill();
  }

  function ease(from, to, value) {
    const f = Math.max(0, Math.min(1, (value-from)/(to-from)));
    return f*f*(3-2*f);
  }

  function luckyStar(c, t, perfect, alternate) {
    const ink = "#986c4f", edge = alternate ? "#ede1b6" : "#ffdd9b";
    const rocking = Math.sin(turn*(t*.78 + (alternate ? .34 : 0)));
    c.rotate(-.12+.18*rocking); c.scale(.87+.13*rocking, 1);
    // Five padded points join a raised pentagonal pocket. The last little flap
    // tucks back under the top fold, like a lucky star made from one paper strip.
    shape(c,"M-.94 -10.54Q-.16 -11.17 .60 -10.10L3.70 -5.25 9.34 -4.36Q11.06 -4.13 9.95 -2.61L6.16 1.15 6.89 7.06Q7.10 8.54 5.69 8.13L.12 5.65 -4.85 8.44Q-6.31 9.11 -6.37 7.71L-6.01 1.96 -10.16 -1.89Q-11.31 -3.07 -9.82 -3.63L-4.09 -5.17Z",
      alternate ? "#e0bd82" : "#e9b668",ink,.83);
    shape(c,"M-.32 -10.03 -3.93 -4.93 -2.63 -1.91 .56 -3.83 3.60 -5.04Z",alternate ? "#fff0c8" : "#ffe6ae");
    shape(c,"M-9.94 -2.99 -4.15 -4.90 -2.59 -1.92 -3.85 .93Z","#fcdfa5");
    shape(c,"M9.73 -3.65 3.65 -4.94 .52 -3.73 3.52 -.61 5.99 1.04Z",edge);
    shape(c,"M6.24 7.66 5.84 1.01 3.46 -.56 1.92 3.23Z",alternate ? "#be9677" : "#cc9150");
    shape(c,"M-5.90 7.88 -3.72 .88 -2.59 -1.76 -1.95 2.73 .13 5.49Z",alternate ? "#d0a27b" : "#d89754");
    shape(c,"M-3.72 .82 -2.52 -1.88 .56 -3.70 3.48 -.51 1.83 3.22 -1.91 2.71Z",alternate ? "#f1c98b" : "#f6c678");
    shape(c,"M-2.47 -1.75 .48 -3.46 2.89 -.98 M-1.53 2.53 1.78 3.02",null,"#fff0bd",.57);
    if (perfect) shape(c,"M5.69 -6.35 6.23 -7.93 6.81 -6.36 8.34 -5.82 6.79 -5.25 6.22 -3.69 5.73 -5.22 4.11 -5.81Z","#fff6d8");
  }

  function proofPage(c, t, perfect, alternate) {
    const flutter = Math.sin(turn*(t+(alternate ? .43 : .08)));
    c.rotate(-.12+.13*flutter); c.scale(.86+.12*flutter,1);
    shape(c,"M-7.88 -8.54 -3.49 -9.32 4.45 -9.17 8.12 -5.01 8.66 7.74Q6.14 7.32 4.93 9.41L-7.95 9.07Q-7.35 5.72 -7.77 1.15Z",
      alternate ? "#fff0cb" : "#f6dfb6","#8b735f",.75);
    shape(c,"M5.0 9.12Q6.29 7.33 8.66 7.75L7.76 5.20Q6.38 6.55 4.31 6.54Z","#d1ac80");
    shape(c,"M4.24 -9.01 4.24 -5.11 8.05 -4.96Z","#ddab7d","#96755d",.5);
    shape(c,"M-5.42 -6.01 -.01 -6.08 M-5.35 -3.97 -1.57 -4.01",null,"#8d9990",.7);
    shape(c,"M-5.49 5.55 -.50 5.46",null,"#ac9e88",.60);
    if (perfect) {
      // A centre hit inks the broad vermilion check from heel to tip.
      c.save(); c.beginPath();
      c.rect(-6,-4,4.8+7.5*ease(.04,.32,t),9.8); c.clip();
      shape(c,"M-5.5 .44 -4.13 -.63 -1.56 1.62Q1.62 -1.61 5.45 -3.37L5.99 -2.44Q2.56 .27 -1.19 5.08L-2.22 4.93Z",
        "#c94a3b");
      c.restore();
      shape(c,"M.25 5.59Q2.92 4.35 5.19 4.58 M1.18 6.85 4.06 6.22",null,"#c0644d",.62);
    } else {
      shape(c,"M-5.36 -.98 3.93 -.89 M-5.12 1.55 1.53 1.64",null,"#8d9990",.70);
      shape(c,"M-3.85 2.44Q-5.78 1.17 -3.98 -.42 -1.04 -1.51 .01 .27 1.33 2.46 -2.67 2.88L-4.42 4.07",
        null,"#b76150",.93);
    }
  }

  function lantern(c, t, perfect, alternate) {
    const swing = Math.sin(turn*(t*.72+(alternate ? .36 : .07)));
    const ink = "#506064", mint = alternate ? "#b7a8e0" : "#9cdbcb";
    const lavender = alternate ? "#92cdca" : "#b6a8e2";
    c.rotate(.13*swing);
    shape(c,"M-1.90 -7.22Q-2.74 -10.09 -.14 -10.31 2.17 -10.47 1.86 -7.31",null,"#d6c99c",.93);
    shape(c,"M-3.60 -7.02 -7.05 -4.71 -8.29 .02 -6.25 4.75 -3.24 6.44 3.43 6.31 6.74 4.02 8.13 -.73 6.41 -5.14 3.42 -7.13Z",
      "rgba(119,151,162,.82)",ink,.82);
    shape(c,"M-3.52 -6.49 -1.01 -6.56 -1.81 -.65 -.83 5.67 -3.16 5.90 -6.05 4.46 -7.58 .0 -6.44 -4.28Z",mint);
    shape(c,"M-.68 -6.48 3.27 -6.53 5.87 -4.64 7.42 -.57 6.20 3.71 3.10 5.78 -.56 5.86 -1.30 -.58Z",lavender);
    shape(c,"M-4.57 -5.51 -5.20 -.20 -4.26 4.49 -3.07 5.72 -3.80 .03 -3.08 -6.27Z","rgba(238,255,224,.31)");
    shape(c,"M2.19 -6.29 3.15 -.77 2.52 5.44 M-3.16 -6.38 -4.13 -.18 -3.19 5.55",null,"rgba(74,108,113,.68)",.58);
    shape(c,"M-6.98 -2.99Q-.70 -4.10 6.65 -3.18 M-7.18 2.12Q-.47 3.16 6.94 1.51",null,"rgba(248,236,213,.65)",.53);
    shape(c,"M-.40 3.09Q-2.25 2.09 -1.24 .25 -.49 -.73 -.57 -1.56 .62 -.91 .67 .21 1.42 .04 1.45 -.54 2.55 1.97 .44 3.06Z",
      perfect ? "#fff6c9" : "#f9e8b6");
    shape(c,"M-4.22 -7.49 3.91 -7.49 4.13 -6.42 -4.21 -6.23Z M-3.66 5.83 3.84 5.62 3.54 6.83 -3.32 7.02Z",
      "#d8b780",ink,.52);
    c.save(); c.translate(.1,6.77); c.rotate(-.20*swing);
    shape(c,"M0 0 .02 1.48",null,"#ead19e",.65);
    oval(c,.06,1.65,.74,.73,"#dcbb88");
    shape(c,"M-.33 2.21 -.85 4.51 .0 4.21 .68 4.53 .45 2.21Z","#d6a68d");
    c.restore();
  }

  function whale(c, t, alternate) {
    c.save();
    c.translate(.05,.62+.42*Math.sin(t*turn)); c.rotate(alternate ? -.10 : .04);
    shape(c,"M-2.20 -2.18Q.84 -4.55 4.37 -2.83 6.89 -1.78 6.49 .50 6.01 3.30 2.31 3.91 -1.65 4.54 -4.03 2.31L-5.55 .55Q-7.81 1.21 -8.14 -.29 -7.73 -.86 -6.38 -.88 -7.38 -1.38 -7.68 -2.76 -5.33 -2.69 -4.69 -.98L-3.77 -.11Z",
      "#8cc7e1","#486783",.56);
    shape(c,"M-2.82 1.79Q.10 3.14 3.32 2.19 5.25 1.76 6.09 .53 5.79 2.88 2.18 3.49 -.51 3.99 -2.82 1.79Z","#d5f0eb");
    shape(c,"M.61 1.51Q.24 3.51 -1.64 3.76 -1.27 2.18 -.66 1.71Z","#6da0c9");
    oval(c,3.55,-.84,.69,.74,"#2a4f68"); oval(c,3.75,-1.08,.20,.20,"#fff5d9");
    shape(c,"M2.05 -3.29Q2.29 -4.82 1.49 -5.18 M2.11 -3.41Q3.13 -4.78 3.90 -4.62",null,"#b1e6ee",.59);
    c.restore();
  }

  const droplets = [
    [-.57,-.82,1.22], [.51,-.86,.87], [.94,-.32,1.16],
    [.66,.75,.83], [-.28,.96,1.04], [-.96,.28,.93]
  ];
  function whaleBubble(c, t, perfect, alternate) {
    const opening=ease(.67,.88,t), scatter=ease(.72,1,t);
    if (opening<1) {
      c.save(); c.globalAlpha*=1-opening;
      const wobble=Math.sin(turn*(t+(alternate ? .33 : 0)));
      c.scale(1+.045*wobble+.047*opening,1-.043*wobble+.047*opening);
      oval(c,0,0,9.12,8.90,"rgba(97,166,210,.24)");
      shape(c,"M-8.40 2.86Q-10.03 -2.74 -5.29 -6.71 -2.26 -9.45 2.23 -8.62",null,"#b3edf2",1.04);
      shape(c,"M4.26 -7.89Q9.52 -5.39 9.02 .57 8.49 5.36 3.49 7.99",null,"#b5bce8",.90);
      shape(c,"M2.26 8.66Q-4.56 10.07 -8.02 4.62",null,"#7cc3dc",.76);
      shape(c,"M-6.06 -3.46Q-5.63 -5.61 -3.22 -6.39",null,"#edf8ec",1.18);
      if (perfect) oval(c,5.18,-4.76,.74,.66,"#eef5f1");
      c.restore();
    }
    if (t<.94) {
      c.save(); c.globalAlpha*=1-ease(.76,.94,t); whale(c,t,alternate); c.restore();
    }
    if (opening>0) {
      c.save(); c.globalAlpha*=opening; c.rotate(alternate ? .18 : -.11);
      const distance=7.46+2.85*scatter;
      for (let i=0;i<droplets.length;i++) {
        const [dx,dy,size]=droplets[i];
        c.save(); c.translate(dx*distance,dy*distance);
        c.rotate(Math.atan2(dy,dx)); c.scale(size,size);
        shape(c,"M-1.28 0Q-.27 -.71 .46 -.68 1.18 -.70 1.17 -.02 1.22 .70 .45 .75 -.26 .73 -1.28 .0Z",
          i%2 ? "#b4c6ee" : "#a2e3ef");
        c.restore();
      }
      c.restore();
    }
  }

  function steam(c, t, perfect) {
    const waft=Math.sin(t*turn);
    c.save(); c.translate(.47*waft,-.26*waft);
    shape(c,"M5.54 -1.76Q7.96 -3.70 6.82 -5.46 5.81 -6.91 7.48 -8.55",null,"#f8ead2",.87);
    shape(c,"M8.03 -.94Q10.37 -2.47 9.44 -4.01 8.77 -5.00 9.86 -6.04",null,"#c6dfd7",.72);
    if (perfect) shape(c,"M-7.32 -.31Q-9.22 -1.84 -8.35 -3.08 -7.80 -4.16 -8.78 -5.15",null,"#f0d4bb",.63);
    c.restore();
  }

  function potLid(c, t, perfect, alternate) {
    const rock=Math.sin(turn*(t+(alternate ? .43 : .04)));
    steam(c,t,perfect);
    c.rotate(-.11+.29*rock); c.scale(1,.86+.14*Math.cos(turn*t));
    // The bent loop handle has an open centre. The rolled rim shows its
    // copper underside on the return of each wobble.
    shape(c,"M-9.93 2.83Q-9.34 1.21 -7.81 1.05 -6.02 -2.63 -1.08 -3.12 4.59 -3.85 7.72 .43 9.63 .72 10.10 2.17 10.59 3.48 8.11 4.46 3.85 6.74 -2.41 6.03 -8.47 5.38 -9.93 3.50Z",
      alternate ? "#d7b17c" : "#adcfc3","#5c675c",.78);
    shape(c,"M-8.28 1.74Q-4.34 -2.91 .15 -2.41 2.25 -2.45 4.07 -1.51 -.85 -2.23 -3.78 .27L-5.22 1.57Z",
      alternate ? "#fce0ac" : "#e2eee0");
    shape(c,"M4.06 -.90Q6.44 -.33 7.60 1.27 6.95 1.91 4.79 2.00 5.03 .57 4.06 -.90Z",
      alternate ? "#c29268" : "#83a59e");
    shape(c,"M-9.59 2.70Q-2.01 5.38 9.77 2.03L9.60 3.38Q2.04 7.81 -8.31 4.42Z","#bd9379");
    shape(c,"M-9.50 2.67Q-.76 5.47 9.69 2.02",null,"#f7dab0",.85);
    shape(c,"M-3.42 -2.33 -3.58 -3.23 -.30 -4.25 3.26 -3.37 3.24 -2.57 -.57 -3.09Z",
      "#b69974","#736955",.48);
    shape(c,"M-2.43 -3.32Q-3.14 -5.21 -2.08 -5.94 -.20 -7.06 1.39 -5.67 2.20 -5.05 1.82 -3.56",
      null,"#555a53",2.46);
    shape(c,"M-2.35 -3.52Q-2.70 -5.32 -1.63 -5.81 -.09 -6.58 1.27 -5.52",null,"#efd6a7",.98);
  }

  let beanImage, beanMip;
  function beanSource() {
    if (!beanImage && typeof Image==="function") {
      beanImage=new Image();
      beanImage.decoding="async";
      beanImage.src="./art/naidou.webp";
    }
    return beanImage;
  }

  function onBeanLoad(paint) {
    const source=beanSource();
    if (!source || source.complete || typeof paint!=="function") return;
    source.addEventListener("load",paint,{once:true});
    return ()=>source.removeEventListener("load",paint);
  }

  function drawBean(c, t, perfect, alternate, quiet) {
    const source=beanSource();
    if (!source || !source.complete || !source.naturalWidth) return;
    // Crop transparent margins only. A shared downsample preserves both eyes
    // and the smile at flight scale without filtering a 512px sprite per mote.
    if (beanMip===undefined) {
      if (c.isContextLost?.()) return;
      beanMip=null;
      if (typeof document!=="undefined") {
        const sheet=document.createElement("canvas");
        sheet.width=112; sheet.height=116;
        const brush=sheet.getContext("2d");
        if (brush && !brush.isContextLost?.()) {
          brush.imageSmoothingQuality="high";
          brush.drawImage(source,27,22,457,474,0,0,112,116);
          beanMip=sheet;
          // Other canvases can restore before this sheet. Drop its bitmap as soon as it is lost.
          sheet.addEventListener("contextlost",()=>{ if (beanMip===sheet) beanMip=undefined; });
        } else if (brush) beanMip=undefined;
      }
    }
    if (!quiet) {
      const spring=Math.sin(Math.PI*t);
      const squash=.024*Math.cos(turn*t);
      c.translate(0,.31-.86*spring);
      c.rotate(perfect && alternate ? turn*ease(.15,.85,t) : (alternate ? -.10 : .10)*Math.sin(turn*t));
      c.scale(1+squash,1-squash);
    }
    if (beanMip) c.drawImage(beanMip,-10.94,-11.35,21.88,22.70);
    else c.drawImage(source,27,22,457,474,-10.94,-11.35,21.88,22.70);
  }

  const painters=[luckyStar,proofPage,lantern,whaleBubble,potLid,drawBean];
  function draw(c,trailId,t=0,perfect=false,variant=0,quiet=false) {
    if (!Number.isInteger(trailId) || trailId < -1 || trailId > 4) return;
    const progress=quiet ? .32 : Math.min(1,Math.max(0,Number(t)||0));
    c.save(); c.lineCap="round"; c.lineJoin="round";
    painters[trailId+1](c,progress,perfect,variant===1,quiet);
    c.restore();
  }

  return {draw,onBeanLoad,shape};
})();
