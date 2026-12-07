"use strict";

window.ProbeHulls = (() => {
  const turn = Math.PI * 2;

  // Drawings use hundredths of one chart unit. The nose points to +x and the
  // shared exhaust is centred on the nozzle at x = -0.144 in flight space.
  function shape(c, data, fill, edge, width = .65) {
    TrailArt.shape(c,data,fill,edge,width);
  }

  function oval(c, x, y, rx, ry, fill, edge, width = .65) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, turn);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (edge) { c.strokeStyle = edge; c.lineWidth = width; c.stroke(); }
  }

  function coating(c, lit, mid, shade) {
    const paint = c.createLinearGradient(-3.5, -7, 3, 7.5);
    paint.addColorStop(0, lit); paint.addColorStop(.48, mid); paint.addColorStop(1, shade);
    return paint;
  }

  function original(c) {
    shape(c, "M13.5 0 -10.8 -8.5 -6.5 0 -10.8 8.5Z", "#ffcb8f");
    shape(c, "M13.5 0 -6.5 0 -10.8 8.5Z", "#c77d49");
    shape(c, "M13.5 0 -4.2 -2.5 -7 0Z", "#fff0cb");
    shape(c, "M-9.6 -7.4 -4.5 -5.2", null, "#fff3cf", 1.2);
  }

  function paperSwallow(c, time, boost) {
    const fold = .94 + (.041+.014*boost)*Math.sin(time*3.4);
    const ink = "#514e4c";
    // The two independent tail feathers leave a notch behind the folded body.
    shape(c, "M-4.3 -2.6 -13.8 -4.9 -10.5 -.2 -14 5.3 -3 2.3Z", "#c9bda7", ink, .55);
    shape(c, "M-12.8 -4.3 -4.3 -2.5 -8.5 -.5Z", "#fcf2d5");
    c.save(); c.scale(1, fold);
    shape(c, "M-5.5 -.1 -13 -10.6 -6 -8.6 5.9 -2.4 13.5 .0 1.0 1.8Z", "#f7efd8", ink, .62);
    shape(c, "M-12 -10 1.7 -2.2 -5.1 -.6Z", "#c6beb2");
    shape(c, "M-11.8 -9.8 -.5 -3.9 5 -2.4", null, "#fffbe8", .62);
    shape(c, "M-3.5 -.2 8 -.8 12.8 .2 1.2 3.3 -10.4 10.5 -8.5 5.2Z", "#ead9ba", ink, .64);
    shape(c, "M-10.4 10.5 -3.2 .8 4.1 .6Z", "#b3aaa0");
    shape(c, "M-8.4 8.9 -1.4 3.3", null, "#faf2d5", .56);
    c.restore();
    shape(c, "M-9.7 .55 -4.6 -2.4 12.8 -.7 14 .1 -1.8 2.5Z", "#fff4d8", ink, .48);
    shape(c, "M-9.1 .6 4.2 .18 14 .1 -1.8 2.5Z", "#c2b292");
    // A red cancellation and a second, offset ink ring still read at phone scale.
    c.save(); c.translate(-2.1, -3.65); c.rotate(.38); c.scale(1, .81);
    oval(c, 0, 0, 2.06, 2.06, "#b64e46", "#fff1ca", .30);
    oval(c, 0, 0, 1.45, 1.45, null, "#f1c6a4", .27);
    shape(c, "M-.76 .01 .15 -.7 .78 -.16 .07 .73Z", "#f4d9b0");
    shape(c, "M1.45 -.6 4 -.6 M1.6 .1 4.6 .1 M1.45 .75 3.7 .75", null, "#a9574e", .32);
    c.restore();
  }

  function windingFish(c, time, boost) {
    const outline = "#384d4f";
    const brass = coating(c, "#ffe7a9", "#ccaa73", "#927150");
    c.save(); c.translate(-7.8, .2); c.rotate((.070+.038*boost)*Math.sin(time*5.4));
    shape(c, "M.7 -.8 -5.8 -6.7 -5.2 -1 -5.9 5.8 .8 1.1Z", brass, outline, .78);
    shape(c, "M-4.95 -4.8 -1.6 -.5 -4.7 3.9", null, "#896957", .47);
    c.restore();
    // A physical bow key, rigid shaft and brass hub sit above the tin body.
    shape(c, "M-2.9 -4.9 -3.0 -8.5", null, "#5d5146", 1.42);
    shape(c, "M-2.9 -5.2 -3.0 -8.6", null, "#eac189", .69);
    c.save(); c.translate(-3,-8.7); c.scale(.82+.17*Math.cos(time*3.8),1);
    oval(c, -1.45, -.13, 1.68, 1.27, null, "#6d5a48", 1.36);
    oval(c, 1.45, -.13, 1.68, 1.27, null, "#6d5a48", 1.36);
    oval(c, -1.45, -.29, 1.52, 1.16, null, "#f1cd8d", .82);
    oval(c, 1.45, -.29, 1.52, 1.16, null, "#f1cd8d", .82); c.restore();
    shape(c, "M-4 3.9 -.6 8.1 2.2 7.1 3.5 4.7Z", "#bf9466", outline);
    shape(c, "M-9 -.8Q-7.6 -6 0 -6.1 6.6 -7 13.5 -.35 13.8 .5 11.45 1.48 6.3 6.7 .3 6.3 -6.2 5.9 -9.1 1.3Z",
      coating(c,"#d9f0ce","#8bc6ac","#537f80"), outline, .82);
    shape(c, "M-8.5 .6Q-1.9 4.9 7.8 1.75 5.4 5.7 .7 6 -5.4 5.6 -8.5 .6Z", "#6a9991");
    shape(c, "M3.2 -5.5Q.2 -.4 4.4 5.4", null, "#517674", .72);
    shape(c, "M3.9 -5.2Q1.2 -1 3.2 2.7", null, "#ecd9a4", .44);
    shape(c, "M-5.2 -2.25Q-6 1.8 -1.7 3.65L-.55 4.3 -1.7 .35Z", brass, outline, .51);
    oval(c, 7.3, -1.7, 1.75, 1.65, "#f1c98b", outline, .46);
    oval(c, 7.6, -1.72, .83, .85, "#394d52");
    oval(c, 7.86, -2.0, .29, .29, "#fcf6d8");
    shape(c, "M9.65 1.4 12.4 .65", null, "#496269", .55);
    oval(c, -.50, -3.05, .42, .42, "#e6d5a6");
    oval(c, -5.9, -.43, .38, .38, "#e6d5a6");
  }

  function reel(c, x, y, radius, rotation) {
    c.save(); c.translate(x, y); c.rotate(rotation);
    oval(c, 0, 0, radius, radius, "#cbbb9a", "#43494f", .62);
    oval(c, 0, 0, radius-.51, radius-.51, "#aca7a0", "#ece0c7", .28);
    for (let i=0; i<3; i++) {
      c.rotate(turn/3);
      oval(c, 0, -radius*.51, radius*.255, radius*.275, "#505664");
    }
    oval(c, 0, 0, radius*.19, radius*.19, "#e7ca8e"); c.restore();
  }

  function lunarProjector(c, time, boost) {
    const outline = "#424b56";
    shape(c, "M-7 .7 -9.7 7.5 -6.6 7.6 -2.3 3.2 1.4 7.8 4.3 7.3 2.5 2Z", "#a89e88", outline, .69);
    shape(c, "M-9.0 -2 -11.5 -2 -11.4 2.7 -8 3.2Z", "#b89c76", outline);
    // Film passes from one independent spool along the top to the gate.
    shape(c, "M-7 -5.9Q-4.0 -10 1.1 -7.4L5.6 -2.9", null, "#d5c39f", .78);
    const transport=time+.14*boost*Math.sin(time*2.0);
    reel(c,-5.7,-6.15,4.0,transport*1.15);
    reel(c,2.05,-6.65,3.15,-transport*1.49);
    shape(c, "M-8.8 -3.4 -6.8 -4.5 3.1 -4.1 5.9 -2.1 6.0 4.25 3.8 5.9 -7.6 5.7 -9 4.0Z",
      coating(c,"#c9d3c6","#8e9fa1","#5c7180"),outline,.8);
    shape(c, "M-7.7 .0 -6.6 -2.45 1.4 -2.3 2.9 -.8 2.7 3.6 -6.6 3.85 -7.7 2.7Z", "#5c6a71", "#c7b99d", .65);
    shape(c, "M-4.8 -.85 -4.8 2.1 M-3.5 -.79 -3.5 2.1 M-2.2 -.7 -2.2 2.0", null, "#9eaeaa", .52);
    oval(c, .9, 1.18, .75, .75, "#edd497");
    shape(c, "M4 -2.5 7.6 -2.6 10.9 -4.4 11.1 3.85 7.6 2.5 4 2.5Z", "#d0aa76",outline,.69);
    shape(c, "M5.3 -2.35 5.5 2.3 M7 -2.35 7 2.3", null,"#786b62",.52);
    oval(c,11.15,-.18,2.3,4.45,"#d1bc94",outline,.62);
    oval(c,11.56,-.35,1.40,3.3,"#83ddde", "#536d7a", .44);
    oval(c,11.89,-1.15,.47,1.55,"#deffff");
  }

  function galleyPot(c, time, boost, beanAge) {
    const outline = "#475e5c";
    const steam = Math.pow(Math.max(0, Math.sin(time*3.45-.75)), 6);
    // The first bean in a burst knocks the lid off its seat. One quick
    // impulse lifts the far edge; the weighted lid settles in 0.30 seconds.
    const beat = beanAge>=0 && beanAge<.30 ? beanAge/.30 : 0;
    const knock = Math.sin(Math.PI*Math.pow(beat,.74))*(1-.26*beat);
    const lift = steam*(.75+1.03*boost)+3.45*knock;
    // Small loop handles show the direction of travel without turning the pot
    // into a saucer. The copper bail and the enamel pan are separate pieces.
    shape(c,"M-8.5 -1.5Q-13.2 -3.5 -13.1 .0 -12.8 1.55 -8.8 1.25",null,"#45524e",2.25);
    shape(c,"M-8.7 -1.65Q-12.9 -3.4 -12.7 -.06 -12.4 .96 -9 1.0",null,"#e1bc80",1.10);
    shape(c,"M7.4 -1.35Q14 -4.1 13.35 -1.1 13.2 .75 8.8 1.4",null,"#45524e",2.22);
    shape(c,"M7.7 -1.60Q13.3 -3.65 13.0 -1.25 12.7 .36 9 1.0",null,"#eac88b",1.12);
    shape(c,"M-9.6 -2.2Q-10.0 2.8 -7.6 6.1 -5.8 8.0 .2 8.1 5.7 8.2 8 5.2 9.15 2.3 9.0 -2.1Z",
      coating(c,"#e5efe0","#adcebd","#709b9b"),outline,.78);
    shape(c,"M-8 4.8Q-.1 7.75 8.05 3.6L7.2 5.55Q3.5 8.6 -3.2 7.5 -6.3 7.26 -8 5.7Z", "#769c96");
    shape(c,"M-8.6 1.2Q-8.6 3.45 -7.5 4.4",null,"#e6efe0",.74);
    oval(c,-.1,-2.1,9.6,2.38,"#485853", "#e6c68a", .74);
    oval(c,-.20,-1.98,7.83,1.30,"#805b49");
    // A little enamel flame, painted on the body rather than emitted beneath it.
    shape(c,"M-2.0 3.7Q-1.65 2.3 -.46 1.38 -.43 2.45 .44 2.66 1.4 1.77 1.38 .87 3.2 3.0 2.16 4.54 .63 6.0 -1.17 4.98 -2.2 4.46 -2.0 3.7Z", "#b56551");
    shape(c,"M.00 4.43Q-.1 3.50 .76 3.01 .64 3.88 1.22 4.1 1.39 5.23 .64 5.12Z", "#fae6aa");
    c.save(); c.translate(-1.8,-lift*.8); c.rotate(-.044*lift-.027*knock); c.translate(1.8,0);
    shape(c,"M-9.7 -2.68Q-8.8 -4.3 -6.6 -4.5 -3.7 -7.9 .0 -7.37 4.56 -7.3 7.03 -4.6 9.35 -4.2 9.8 -2.7 3.5 -.66 -3.2 -1.0 -7.2 -1.36 -9.7 -2.68Z",
      coating(c,"#f5d98a","#dcaf61","#a77e4e"),"#6b664e",.70);
    shape(c,"M-8.6 -2.82Q.25 -.68 8.8 -2.86",null,"#f7dfa7",.75);
    shape(c,"M-5.65 -4.62Q-3.0 -6.7 -.44 -6.3",null,"#ffe9a8",.6);
    shape(c,"M-1.1 -6.87 -1.21 -8.40 1.1 -8.39 1.04 -6.75Z", "#8d6c4d");
    oval(c,-.15,-8.73,2.10,.99,"#646255","#e1bd80",.46);
    c.restore();
    if (steam>.48 || knock>.20) {
      c.save(); c.globalAlpha*=Math.max(.48*steam,.64*knock);
      shape(c,"M5.3 -5.8Q6.83 -6.89 5.8 -8.2 5.30 -9.0 6.25 -10.2",null,"#f6ebca",.60);
      c.restore();
    }
  }

  function glassWings(c) {
    const lead = "#44656c";
    // Leadwork joins the panes at the spar. Each pair leaves a triangular
    // gap, so the two long forewings and two rear wings stay legible in flight.
    shape(c,"M2.4 -.65Q3.5 -5.85 1.8 -9.15 -.10 -12.0 -2.48 -11.87 -4.0 -10.78 -3.1 -8.34 -1.58 -3.23 1.15 -.65Z", "#aaded2",lead,.74);
    shape(c,"M1.9 -1.38 -.66 -5.9 2.75 -5.05Z","#f2ca87");
    shape(c,"M-.66 -5.9 -2.96 -9.50 .85 -8.63 2.75 -5.05Z", "#7abcb7");
    shape(c,"M-2.96 -9.50 -2.48 -11.43Q-.42 -11.72 1.49 -9.10L.85 -8.63Z","#c9b7dc");
    shape(c,"M1.55 -.98 -.66 -5.9 -2.96 -9.50 M-.66 -5.9 2.63 -5.10 M-2.74 -9.40 .86 -8.59",null,lead,.43);
    shape(c,"M.8 -.60Q-1.8 -4.93 -5.55 -7.0 -10.35 -9.38 -12.2 -8.1 -13.15 -6.55 -9.2 -3.82 -6.25 -1.75 -.77 -.20Z","#98c7c5",lead,.68);
    shape(c,"M-.04 -.84 -4.1 -4.58 -5.83 -2.28Z", "#c2b3d9");
    shape(c,"M-4.1 -4.58 -8.42 -6.18 -9.37 -4.42 -5.83 -2.28Z", "#7cb3ad");
    shape(c,"M-8.42 -6.18 -11.85 -7.72Q-10.8 -8.3 -8.7 -7.7L-6.35 -6.9Z", "#efce91");
    shape(c,"M.05 -.70 -4.1 -4.58 -8.42 -6.18 -11.7 -7.49 M-4.1 -4.58 -5.83 -2.28 M-8.42 -6.18 -9.37 -4.42",null,lead,.43);
  }

  function glassDragonfly(c,time,boost) {
    const beat = time*6.3+.24*boost*Math.sin(time*6.3);
    c.save(); c.scale(1,.90+.11*Math.cos(beat)); glassWings(c); c.restore();
    c.save(); c.scale(1,-(.90+.11*Math.cos(beat+.30))); glassWings(c); c.restore();
    shape(c,"M-12.0 .0Q-9.95 -1.6 -2.05 -1.54L4.8 -2.18 9 -.8 12.5 .05 8.9 1.55 4.5 2.13 -1.25 1.70 -9.25 1.38Z",
      coating(c,"#edd3a0","#ab915e","#746e55"), "#44585b", .70);
    shape(c,"M-8.6 -.55 -8.52 .92 M-5.6 -.93 -5.4 1.05 M-2.96 -.99 -2.73 1.22",null,"#e5c18c",.6);
    oval(c,4.2,0,3.5,2.49,"#b5a57a","#536c62",.58);
    shape(c,"M2.43 -.14Q4.05 -1.65 6.17 -.82",null,"#f2dfa5",.50);
    oval(c,9.0,-.15,2.43,2.27,"#bcd5a2","#435a55",.61);
    oval(c,9.52,-1.13,1.30,1.17,"#83c6b6","#486e70",.49);
    oval(c,9.72,1.0,1.28,1.10,"#78b6ad","#486e70",.45);
    shape(c,"M10.87 -.65 13.25 -.17 13.65 .23 10.75 1.04Z", "#bfb184");
  }

  function echoMedusa(c,time,boost) {
    // The bell faces the direction of travel. Its filaments trail backwards
    // around the central engine and leave its two outlets open.
    const pulse = Math.sin(time*3.3+.16*boost);
    const anchors = [-5.25,-2.55,.0,2.55,5.25];
    for (let i=0;i<anchors.length;i++) {
      const y=anchors[i], wave=Math.sin(time*3.6+i*1.31+.22*boost);
      const tip=-14.4+.63*Math.abs(i-2), tailY=y*1.32+1.34*wave;
      c.beginPath(); c.moveTo(-.92,y);
      c.bezierCurveTo(-4.75,y*1.01+1.70*wave,-6.1,y*1.65-1.8*wave,-9.55,y*1.24+.40*wave);
      c.quadraticCurveTo(-12.15,y*1.17-1.50*wave,tip,tailY);
      c.lineWidth=i%2 ? .87 : 1.05; c.strokeStyle=i%2 ? "#8f9cc9" : "#c7b1d9"; c.stroke();
      if (i%2===0) oval(c,tip,tailY,.54,.50,"#e1cbf9");
    }
    c.save(); c.translate(-1.15,0); c.scale(1+.025*pulse,1-.042*pulse); c.translate(1.15,0);
    const shell=coating(c,"#e1d6f4","#b8a2dd","#7c80b7");
    shape(c,"M-2.5 -7.35Q.30 -9.76 5.51 -7.65 11.2 -6.63 13.35 -1.3 14.16 .18 12.97 2.30 9.81 7.44 4.04 8.13 .28 8.82 -2.57 7.1 -.15 5.54 -1.85 3.62 .42 1.69 -1.33 .0 .29 -1.95 -1.85 -3.58 -.44 -5.95 -2.5 -7.35Z",shell,"#575c84",.78);
    shape(c,"M-1.49 -6.85Q6.94 -8.13 11.89 -.89 6.92 -4.80 1.60 -3.61Z", "#d8c4f1");
    shape(c,"M.44 5.87Q7.64 6.36 12.26 1.38 10.29 5.31 6.96 6.84 3.22 8.15 -.86 7.45Z", "#8e90c4");
    shape(c,"M-1.32 -6.63Q6.32 -7.52 11.35 -2.34 M-.35 -2.74Q7.11 -3.56 12.56 -.22 M-.25 3.1Q6.20 4.35 11.57 1.65",null,"#ebe4fe",.51);
    shape(c,"M-2.14 -6.94Q-.09 -5.25 -1.04 -3.52 .86 -1.72 -.43 -.10 1.08 1.8 -1.14 3.57 .16 5.5 -1.99 6.7",null,"#d7f3ed",1.04);
    oval(c,6.22,-3.72,.67,.55,"#f4edd9"); oval(c,8.54,-2.66,.43,.39,"#e8e8fc");
    oval(c,3.07,2.04,.53,.48,"#f3e7fb");
    c.restore();
  }

  let pilotImage;
  function soyPilot() {
    if (!pilotImage && typeof Image==="function") {
      pilotImage=new Image();
      pilotImage.decoding="async";
      pilotImage.src="./art/soymilk.webp";
    }
    return pilotImage;
  }

  function onPilotLoad(paint) {
    const image=soyPilot();
    if (!image || image.complete || typeof paint!=="function") return;
    image.addEventListener("load",paint,{once:true});
    return ()=>image.removeEventListener("load",paint);
  }

  function soyStall(c,time,boost,beanAge,heading) {
    const ink="#3a514e", brass="#dcb982";
    // The fork and the nose belong to the steerable chassis. The little stall
    // hangs in its own level bearing while the chassis turns around a planet.
    shape(c,"M-13.3 -3.6 -9.9 -4.6 -5.8 -1.9 1.2 -1.65 7.5 -4.4 13.7 -1.6 15 .1 11.1 3.2 6.2 4.35 -.6 2.8 -8.9 3.9 -13.7 1.9Z",
      "#668c81",ink,.86);
    shape(c,"M-12.65 -2.91 -9.85 -3.8 -7.7 -2.3 -11.7 -1.35Z",brass);
    shape(c,"M6.3 -2.6 8.1 -3.48 13.9 -.94 10.5 -.6Z","#f4d69c");
    shape(c,"M9.6 1.1 13.5 -.05 12.2 1.55 9.3 2.6Z","#c6eee2");
    oval(c,0,0,5.05,5.05,"#607c71",brass,.65);

    c.save(); c.rotate(-heading);
    // The character already carries her own silver pot in the family portrait.
    // Keep it together with her hands and face in the full, unaltered image.
    const bounce=Number.isFinite(beanAge) && beanAge>=0 && beanAge<.28
      ? Math.sin(Math.PI*beanAge/.28)*(1-beanAge/.28) : 0;
    const lift=.28*boost+.90*bounce;
    shape(c,"M-8.9 5.7 -9.4 -11.05 -8.65 -11.12 -7.97 5.85Z",brass,ink,.36);
    shape(c,"M-11.2 -10.85 -9.7 -13.68 -4.0 -14.2 -2.3 -12.25 -8.72 -11.56Z","#b4d8c1",ink,.48);
    shape(c,"M-9.6 -13.6 -8.0 -13.76 -9.0 -11.63 -10.72 -11.2Z","#dd8f74");
    shape(c,"M-5.84 -14.02 -4.28 -14.17 -3.15 -12.43 -4.96 -12.24Z","#df9e7c");
    shape(c,"M-11.13 -10.94 -2.5 -12.22 -2.54 -11.38Q-3.0 -10.84 -3.65 -11.3 -4.32 -10.37 -5.19 -10.98 -6.0 -10.05 -6.83 -10.69 -7.76 -9.72 -8.47 -10.42 -9.28 -9.45 -10.12 -10.05 -11.20 -9.31 -11.13 -10.94Z",
      "#f6dcb2",ink,.38);
    oval(c,-.25,6.05,8.53,1.57,"#8e8067","#ebce92",.51);
    const pilot=soyPilot();
    if (pilot && pilot.complete && pilot.naturalWidth) {
      // Trim transparent margins in sampling only. All opaque pixels remain.
      c.drawImage(pilot,90,16,332,481,-7.03,-15.80-lift,15.30,22.15);
    }
    shape(c,"M-9.62 5.65Q-.55 7.02 9.33 5.10L8.25 8.35Q1.14 10.30 -6.65 8.91L-8.85 7.93Z",
      "#578c83",ink,.68);
    shape(c,"M-8.86 5.95Q-.17 7.25 8.89 5.57",null,"#f3d59f",.70);
    shape(c,"M-8.18 6.78 -6.97 7.0 -6.76 8.53 -7.86 8.14Z","#f3c285");
    shape(c,"M4.62 6.94 7.19 6.51 6.78 7.67 4.19 8.13Z","#c0d9bd");
    oval(c,-4.80,9.13,1.26,1.06,"#374c4e",brass,.39);
    oval(c,4.65,9.13,1.25,1.05,"#374c4e",brass,.39);
    if (boost>.12 || bounce>.10) {
      c.save(); c.globalAlpha*=Math.min(.83,.18+.43*boost+.35*bounce);
      c.translate(0,-lift); c.scale(1,1+.06*Math.sin(time*5));
      shape(c,"M5.32 -3.65Q6.5 -4.56 5.91 -5.48 5.54 -6.34 6.54 -7.17 M7.18 -3.88Q8.00 -4.51 7.75 -5.27",
        null,"#fff0d9",.54);
      c.restore();
    }
    c.restore();
  }

  const painters = [original,paperSwallow,windingFish,lunarProjector,galleyPot,glassDragonfly,echoMedusa,soyStall];

  function draw(c, id=0, clock=0, boost=0, quiet=false, nozzle="#ffc68c", beanAge=Infinity, heading) {
    const model = Number.isInteger(id) && id>=0 && id<painters.length ? id : 0;
    const time = quiet || !Number.isFinite(clock) ? 0 : clock;
    const power = quiet ? 0 : Math.max(0,Math.min(1,Number(boost)||0));
    c.save(); c.scale(.01,.01);
    shape(c,"M-9.5 -3.3 -16 -1.7 -18.5 0 -15.3 1.4 -9.2 3.5Z",nozzle);
    if (model) { c.lineCap="round"; c.lineJoin="round"; }
    if (model===7 && !Number.isFinite(heading)) {
      const transform=c.getTransform ? c.getTransform() : null;
      heading=transform ? Math.atan2(transform.b,transform.a) : 0;
    }
    painters[model](c,time,power,quiet ? Infinity : beanAge,heading);
    c.restore();
  }

  return {draw,onPilotLoad};
})();
