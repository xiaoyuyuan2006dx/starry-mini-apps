"use strict";

const TAU = Math.PI * 2;
const transferSeconds = 1.5;
const positiveAngle = angle => (angle%TAU+TAU)%TAU;
function speedRamp(u,start,end) {
  return start*u+(end-start)*u*u*u*(1-u*.5);
}
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const mix = (a,b,t) => a+(b-a)*t;
function ease(start,end,t) {
  const f=clamp((t-start)/(end-start),0,1);
  return f*f*(3-2*f);
}
const amber = "#ffac69";
const fontMono = 'Consolas, "Liberation Mono", Menlo, monospace';
const fontSans = '"PingFang SC", "Microsoft YaHei", sans-serif';

function strokePath(c, coords, color, width = 1) {
  c.beginPath();
  c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.lineWidth = width; c.strokeStyle = color; c.stroke();
}
function circle(c, x, y, r, color, width) {
  c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (width) { c.lineWidth = width; c.strokeStyle = color; c.stroke(); }
  else { c.fillStyle = color; c.fill(); }
}
function arc(c, x, y, r, a, b, color, width) {
  c.beginPath(); c.arc(x, y, r, a, b);
  c.strokeStyle = color; c.lineWidth = width; c.stroke();
}
function poly(c, points, color) {
  c.beginPath(); c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath(); c.fillStyle = color; c.fill();
}
function precisionArc(c, radius, from, to, scale, locked) {
  const gap=clamp(scale*.055,3.5,7)/scale;
  const inner=radius-gap, color=locked ? "#fff2cd" : "#cee5df";
  arc(c,0,0,inner,from,to,color,(locked ? 2.2 : 1.6)/scale);
  for (const angle of [from,to]) {
    const x=Math.cos(angle), y=Math.sin(angle);
    strokePath(c,[x*(inner-2.5/scale),y*(inner-2.5/scale),
      x*(inner+1.3/scale),y*(inner+1.3/scale)],color,1.25/scale);
  }
}
function paintIcon(canvas, name, tint) {
  canvas.oncontextrestored = () => paintIcon(canvas,name,tint);
  const c = canvas.getContext("2d");
  if (!c) return;
  c.setTransform(canvas.width/24, 0, 0, canvas.height/24, 0, 0);
  c.clearRect(0, 0, 24, 24); c.lineCap = "round"; c.lineJoin = "round";
  const line = coords => strokePath(c, coords, tint, 1.65);
  if (name === "launch") {
    poly(c, [2,17,21,3,15,22,11,15], tint);
    strokePath(c, [11,15,17,8], "#ffb275", 1.1);
  } else if (name === "sound" || name === "mute") {
    line([3,9.2,6.5,9.2,11,5.5,11,18.5,6.5,14.8,3,14.8,3,9.2]);
    if (name === "sound") {
      arc(c, 10,12,6.4,-.75,.75,tint,1.6); arc(c,10,12,10,-.73,.73,tint,1.6);
    } else { line([15,9,21,15]); line([21,9,15,15]); }
  } else if (name === "pause") {
    poly(c, [6.5,5.5,9.6,5.5,9.6,18.5,6.5,18.5], tint);
    poly(c, [14.4,5.5,17.5,5.5,17.5,18.5,14.4,18.5], tint);
  } else {
    c.beginPath(); c.moveTo(7.6,8.2);
    c.bezierCurveTo(7.7,3.1,16.8,2.9,16.7,8.7);
    c.bezierCurveTo(16.6,12.4,12,12.1,12,15.2);
    c.strokeStyle = tint; c.lineWidth = 1.9; c.stroke();
    circle(c,12,19,1.15,tint);
  }
}
function glowSprite(rgb) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const c = canvas.getContext("2d");
  if (!c) return canvas;
  const g = c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0, "rgba("+rgb+",.68)");
  g.addColorStop(.19, "rgba("+rgb+",.32)");
  g.addColorStop(.54, "rgba("+rgb+",.09)");
  g.addColorStop(1, "rgba("+rgb+",0)");
  c.fillStyle = g; c.fillRect(0,0,128,128);
  return canvas;
}

function paintManual(canvas) {
  canvas.oncontextrestored = () => paintManual(canvas);
  const b = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(b.width*dpr));
  canvas.height = Math.max(1, Math.round(b.height*dpr));
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(dpr,dpr);
  const w = b.width, h = b.height, r = Math.min(h*.46, 30), ox = w*.28, oy = h*.60;
  const a = -1.48, x = ox + Math.cos(a)*r, y = oy + Math.sin(a)*r;
  const gx = w*.76, gy = y - (gx-x)*Math.cos(a)/Math.sin(a);
  circle(c,ox,oy,r*.62,"#517a7a"); circle(c,ox,oy,r,"#587b82",1);
  arc(c,ox,oy,r,a-.32,a+.32,amber,3.2);
  c.save(); c.translate(ox,oy); precisionArc(c,r,a-.11,a+.11,1,true); c.restore();
  c.setLineDash([4,4]); strokePath(c,[x,y,gx,gy],"#b5cfbf"); c.setLineDash([]);
  const craft=a-.61;
  c.save(); c.translate(ox+Math.cos(craft)*r,oy+Math.sin(craft)*r); c.rotate(craft+Math.PI/2);
  poly(c,[6,0,-4,-3,-2,0,-4,3], "#ffd19e"); c.restore();
  circle(c,gx,gy,12,"#d9a474",3); circle(c,gx,gy,7.4,"#6d8d8d",1);
}

class RelayChart {
  constructor(canvas, zone) {
    this.canvas = canvas; this.zone = zone;
    this.heading = zone.querySelector(".sector");
    this.reserves = zone.querySelector(".reserves");
    this.c = canvas.getContext("2d", {alpha: true});
    this.plate = document.getElementById("plate");
    this.pc = this.plate.getContext("2d", {alpha: true});
    this.images = [];
    this.habitats = [];
    this.sky = new Image();
    this.sky.decoding = "async"; this.sky.src="./art/sky.webp";
    this.sparks = [];
    this.scenery = new RelayScenery();
    this.exhaust = new ProbeExhaust();
    this.warmGlow = glowSprite("255,162,83");
    this.coolGlow = glowSprite("104,204,203");
    const motionPreference=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");
    this.quiet=!!(motionPreference && motionPreference.matches);
    if (motionPreference) {
      const changed=event=>{ this.quiet=event.matches; };
      if (motionPreference.addEventListener) motionPreference.addEventListener("change",changed);
      else if (motionPreference.addListener) motionPreference.addListener(changed);
    }
    this.rasterLimit = 2;
    this.preload(0);
    // A restored 2D context has a blank bitmap, including any lost sprite caches.
    // Repaint the last displayed pose so a paused route is restored as well.
    const restore = () => {
      this.baseLeg=null; this.stamps=new WeakMap(); this.scenery.plates.clear();
      this.warmGlow=glowSprite("255,162,83"); this.coolGlow=glowSprite("104,204,203");
      if (this.activeLeg && !this.c?.isContextLost?.() && !this.pc?.isContextLost?.())
        this.render(this.activeState,this.activeLeg,this.activeGeometry,this.activeShip);
    };
    canvas.addEventListener("contextrestored",restore);
    this.plate.addEventListener("contextrestored",restore);
  }

  preload(i) {
    if (!Number.isInteger(i) || i < 0 || i > 7 || this.images[i]) return;
    const img = new Image();
    img.decoding = "async";
    img.src = "./art/body-" + (i+1) + ".webp";
    this.images[i] = img;
  }

  preloadLeg(leg) {
    if (!leg) return;
    this.preload(leg.body);
    const guest=FlightAtlas.visitors[leg.contact];
    if (guest && !this.habitats[leg.contact]) {
      const img=new Image();
      img.decoding="async"; img.src="./art/world-"+guest.file+".webp";
      this.habitats[leg.contact]=img;
    }
  }

  resize() {
    const rect=this.canvas.getBoundingClientRect(), bounds=this.zone.getBoundingClientRect();
    const ratio=Math.min(window.devicePixelRatio || 1,this.rasterLimit,Math.sqrt(3250000/Math.max(1,rect.width*rect.height)));
    const changed=!this.b || rect.width!==this.w || rect.height!==this.h || bounds.left!==this.b.left ||
      bounds.top!==this.b.top || bounds.width!==this.b.width || bounds.height!==this.b.height;
    if (!changed && this.ratio===ratio) return false;
    this.w=rect.width; this.h=rect.height; this.b=bounds; this.ratio=ratio;
    this.canvas.width=Math.max(1,Math.round(this.w*ratio)); this.canvas.height=Math.max(1,Math.round(this.h*ratio));
    this.plate.width=this.canvas.width; this.plate.height=this.canvas.height;
    if (changed) { this.views=new WeakMap(); this.exhaust.reset(); }
    this.baseLeg=null; this.stamps=new WeakMap();
    return changed;
  }

  layout(leg) {
    const cached=this.views.get(leg);
    if (cached) return cached;
    const b = this.b, w = b.width, h = b.height;
    const tall = h > w*.82;
    let scale = Math.max(8, tall ? Math.min(w*.236,h*.167,182) : Math.min(w*.133,h*.224,183));
    const xPart = tall ? .385 : .365;
    const yPart = tall ? .678 : .585;
    const x=b.left+w*(leg.mirror ? 1-xPart : xPart), y=b.top+h*yPart;
    // Titles and reserve cells change only when the sector or viewport changes.
    const hud=[this.heading.getBoundingClientRect(),this.reserves.getBoundingClientRect()];
    const nearHud=hud[leg.mirror ? 0 : 1];
    const gateReach=leg.hit*(1+leg.pulse)*1.46+leg.drift*1.1;
    let angle = -.325+leg.slant;
    if (tall) {
      const span=w*(.397+leg.slant*.12);
      const gateAngle=s => Math.acos(clamp(span/(leg.distance*s),.29,.80));
      const room=y-nearHud.bottom-9;
      const reach=scale*(leg.distance*Math.sin(gateAngle(scale))+gateReach);
      if (reach>room) scale*=clamp(room/reach,.55,1);
      angle=-gateAngle(scale);
    } else {
      const extent=leg.distance*scale, clearance=gateReach*scale+9;
      const gateX=x+(leg.mirror ? -1 : 1)*Math.cos(angle)*extent;
      const dx=Math.max(nearHud.left-gateX,0,gateX-nearHud.right);
      if (dx<clearance) {
        const room=y-nearHud.bottom-clearance;
        angle=Math.max(angle,-Math.asin(clamp(room/extent,-.45,1)));
      }
    }
    if (leg.mirror) angle = -Math.PI - angle;
    const view={x,y,s:scale,a:angle,cos:Math.cos(angle),sin:Math.sin(angle),tall,
      skyX:Math.sin(leg.index*1.19),skyY:Math.sin(leg.index*.83)};
    view.gateLabel=this.placeGateLabel(view,leg,hud);
    this.views.set(leg,view);
    return view;
  }

  screen(v, x, y) {
    return {x:v.x+v.s*(x*v.cos-y*v.sin), y:v.y+v.s*(x*v.sin+y*v.cos)};
  }

  burst(x, y, good, vx, vy) {
    const count = this.quiet ? 5 : good ? 39 : 22;
    const contact=good && this.activeLeg ? this.activeLeg.contact : -1;
    for (let i = 0; i < count; i++) {
      const a = Math.random()*TAU, speed = .13 + Math.random()*(good ? 1.28 : .78);
      const life = .36+Math.random()*.67;
      this.sparks.push({x,y, dx:Math.cos(a)*speed+vx*.22, dy:Math.sin(a)*speed+vy*.22,
        life, max:life, size:.007+Math.random()*.015, contact:i%4===0 ? contact : -1,
        color:i%3 ? (good ? "#ffcb92" : "#a5cec9") : "#f3eed3"});
    }
  }

  dustStep(dt) {
    for (let i = this.sparks.length-1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) { this.sparks.splice(i,1); continue; }
      p.x += p.dx*dt; p.y += p.dy*dt;
      const drag = Math.exp(-dt*1.7);
      p.dx *= drag; p.dy *= drag;
    }
  }

  paper(c, v) {
    const b = this.b, unit = Math.max(30,Math.min(62,Math.round(Math.min(b.width,b.height)*.081)));
    c.fillStyle = "rgba(154,192,198,.14)";
    const x0=b.left+((b.width%unit)*.5+v.skyX*unit*.39+unit)%unit;
    const y0=b.top+((b.height%unit)*.5+v.skyY*unit*.29+unit)%unit;
    c.beginPath();
    for (let y = y0; y < b.bottom-8; y+=unit) {
      for (let x = x0; x < b.right-3; x+=unit) c.rect(x,y,1,1);
    }
    c.fill();
    c.lineWidth = .8;
    for (let i = 1; i <= 3; i++) {
      c.beginPath();
      c.ellipse(v.x+v.s*.14, v.y+v.s*.07, v.s*(2.55+i*.96), v.s*(1.28+i*.70),
        -.36, 0, TAU); c.strokeStyle = i === 2 ? "rgba(126,170,181,.09)" : "rgba(126,170,181,.06)"; c.stroke();
    }
    const edge = b.right-.5;
    c.beginPath();
    const middle = b.top+b.height*.61;
    const step = Math.max(8, Math.min(14,b.height/33));
    for (let k=-5;k<=5;k++) { c.moveTo(edge-(k%5 ? 3 : 7),middle+step*k); c.lineTo(edge,middle+step*k); }
    c.strokeStyle = "rgba(159,190,192,.41)"; c.stroke();
    const stars = [[.11,.49],[.63,.20],[.88,.84],[.38,.11],[.07,.84],[.91,.36],[.53,.78]];
    c.beginPath();
    stars.forEach(([x,y],i) => {
      const px=b.left+b.width*x, py=b.top+b.height*y, r=i%3===1 ? 3 : 2;
      c.moveTo(px-r,py); c.lineTo(px+r,py); c.moveTo(px,py-r); c.lineTo(px,py+r);
    });
    c.strokeStyle = "rgba(176,203,203,.44)"; c.stroke();
  }

  body(c, v, leg) {
    c.save(); c.rotate(-v.a);
    c.save(); c.globalAlpha *= .19;
    c.drawImage(this.coolGlow,-2.12,-1.91,4.24,3.82); c.restore();
    const habitat=this.habitats[leg.contact];
    const image=habitat && habitat.complete && habitat.naturalWidth ? habitat : this.images[leg.body];
    if (image && image.complete && image.naturalWidth) {
      c.drawImage(image,-940/502,-622/502,940/251,622/251);
    } else {
      const g = c.createRadialGradient(-.48,-.53,.05,.12,.13,1.08);
      g.addColorStop(0,"#c1d3b9"); g.addColorStop(.43,"#779e9a"); g.addColorStop(.79,"#2c4b53"); g.addColorStop(1,"#101e28");
      circle(c,0,0,1,g);
      c.beginPath(); c.ellipse(0,0,1.64,.37,-.33,.05,3.19);
      c.strokeStyle="#b3bca7"; c.lineWidth=.07; c.stroke();
    }
    c.restore();
  }

  signature(c,contact,x,y,size) {
    const guest=FlightAtlas.visitors[contact];
    if (!guest) return;
    c.save(); c.translate(x,y); c.scale(size,size);
    if (contact===0) {
      arc(c,0,-.24,.98,.13*Math.PI,.87*Math.PI,guest.tint,.26);
      arc(c,0,-.29,.63,.16*Math.PI,.84*Math.PI,"#ffedbb",.19);
      circle(c,-.57,-.48,.15,guest.tint); circle(c,.57,-.48,.15,guest.tint);
    } else if (contact===1) {
      poly(c,[-1.2,0,-.60,-.96,0,0,-.60,.96],guest.tint);
      poly(c,[.12,-.30,.60,-.94,1.04,-.30,.60,.42],"#f3e8fd");
    } else if (contact===2) {
      poly(c,[-1.2,.86,-.55,-.25,.90,-1.05,.46,-.22,1.12,-.40,.23,.42,-.38,.25],guest.tint);
      strokePath(c,[-.99,.67,-.37,.03,.52,-.62],"#7a759e",.16);
    } else if (contact===3) {
      c.beginPath();
      c.moveTo(-1.15,-.28); c.quadraticCurveTo(-.52,-.96,.05,-.28); c.quadraticCurveTo(.62,.38,1.16,-.28);
      c.moveTo(-.9,.37); c.quadraticCurveTo(-.4,-.16,.05,.37); c.quadraticCurveTo(.5,.91,.9,.38);
      c.strokeStyle=guest.tint; c.lineWidth=.24; c.stroke();
    } else if (contact===4) {
      arc(c,0,.32,.78,Math.PI,TAU,guest.tint,.21);
      strokePath(c,[-.80,.34,.84,.34,-.26,-.80,-.16,.31],guest.tint,.17);
    } else if (contact===5) {
      strokePath(c,[-1,.40,-.33,-.34,.30,.26,1,-.43],guest.tint,.21);
      strokePath(c,[-.85,.80,-.28,.16,.35,.70,.92,.10],"#ffe0a3",.15);
    } else if (contact===6) {
      arc(c,-.09,-.12,.82,.26,2.90,guest.tint,.23);
      strokePath(c,[-.34,.89,.13,.36,.54,-.70],guest.tint,.19);
      circle(c,.55,-.72,.20,"#e2e8fd");
    } else {
      for (let i=0;i<3;i++) {
        const x=i*.58-.58;
        strokePath(c,[x,.68,x,i*.30-.87],guest.tint,.25);
      }
    }
    c.restore();
  }

  atmosphere(c,v,leg,clock) {
    if (leg.contact<0 || this.quiet) return;
    const art=this.habitats[leg.contact];
    if (!art || !art.complete || !art.naturalWidth) return;
    c.save(); c.rotate(-v.a);
    c.beginPath(); c.arc(0,0,.993,0,TAU); c.clip();
    if (leg.contact===0 || leg.contact===3) {
      const lake=leg.contact===0, x=lake ? .145 : -.075, y=lake ? .082 : .14;
      c.translate(x,y); c.rotate(lake ? -.14 : .09);
      for (let i=0;i<2;i++) {
        const tide=(clock*(lake ? .22 : .19)+i*.5)%1;
        c.save(); c.globalAlpha*=Math.sin(Math.PI*tide)*(lake ? .45 : .52);
        const r=(lake ? .38 : .55)*(.14+tide);
        c.beginPath(); c.ellipse(0,0,r,r*(lake ? .25 : .30),0,.18,2.62);
        c.strokeStyle=lake ? "#fff1bd" : "#a5ecf1"; c.lineWidth=.009; c.stroke();
        c.restore();
      }
    } else if (leg.contact===1) {
      for (const [i,x,y] of [[0,-.425,-.608],[1,.315,-.480]]) {
        const shimmer=Math.pow(Math.max(0,Math.cos(clock*1.22-i*1.14)),3);
        c.save(); c.globalAlpha*=.15+.60*shimmer;
        c.drawImage(this.coolGlow,x-.092,y-.092,.184,.184);
        strokePath(c,[x-.026,y+.014,x+.020,y-.013],"#ece9ff",.009);
        c.restore();
      }
    } else if (leg.contact===2) {
      const pulse=.5+.5*Math.sin(clock*.64);
      c.globalAlpha*=.09+.14*pulse;
      c.beginPath(); c.moveTo(-.69,-.56);
      c.bezierCurveTo(-.39,-.84+.05*pulse,-.04,-.56,.34,-.75);
      c.strokeStyle="#c2f4ec"; c.lineWidth=.019; c.stroke();
    } else if (leg.contact===4) {
      const light=.5+.5*Math.sin(clock*.78);
      c.globalAlpha*=.11+.24*light;
      c.drawImage(this.warmGlow,-.48,-.63,.28,.28);
      strokePath(c,[-.166,.067,-.28,-.24,-.340,-.490],"#ffdf99",.010);
    } else if (leg.contact===5) {
      for (let i=0;i<3;i++) {
        const phase=(clock*.095+i/3)%1, y=mix(-.70,.45,phase);
        const x=-.12+.38*Math.sin(4*(y+.12))+.075*Math.sin(8*(y+.12));
        c.save(); c.globalAlpha*=Math.sin(Math.PI*phase)*.72;
        c.drawImage(this.warmGlow,x-.065,y-.065,.13,.13);
        circle(c,x,y,.011,"#ffdc98"); c.restore();
      }
    } else if (leg.contact===6) {
      for (let i=0;i<2;i++) {
        const pulse=(clock*.27+i*.5)%1;
        c.save(); c.globalAlpha*=Math.sin(Math.PI*pulse)*.4;
        arc(c,-.231,-.529,.035+.23*pulse,-2.47,-1.30,"#b3e0ef",.010);
        c.restore();
      }
    } else {
      const mouths=[[-.190,-.511],[.091,-.407],[.315,-.237]];
      mouths.forEach(([x,y],i)=>{
        const wind=(clock*.31+i*.32)%1;
        c.save(); c.globalAlpha*=Math.sin(Math.PI*wind)*.40;
        c.beginPath(); c.moveTo(x+.10*wind,y-.09*wind);
        c.quadraticCurveTo(x+.12+.08*wind,y-.18-.05*wind,x+.20+.12*wind,y-.14-.08*wind);
        c.strokeStyle="#ffddb2"; c.lineWidth=.010; c.stroke(); c.restore();
      });
    }
    c.restore();
  }

  sparksAt(c) {
    for (const p of this.sparks) {
      c.save(); c.globalAlpha*=clamp(p.life/p.max*1.6,0,1);
      if (p.contact>=0) this.signature(c,p.contact,p.x,p.y,.04+p.size);
      else strokePath(c,[p.x-p.dx*.051,p.y-p.dy*.051,p.x,p.y],p.color,p.size);
      c.restore();
    }
  }

  reflection(c, state) {
    if (state.phase === "orbit" || state.phase === "flight") {
      const a = state.phase === "flight" ? state.shot.theta : state.theta;
      const light = state.phase === "flight" ? Math.max(0,.40-state.elapsed) : state.holding ? .53 : .24;
      c.save(); c.beginPath(); c.arc(0,0,1,0,TAU); c.clip();
      c.globalAlpha *= light;
      const x=Math.cos(a)*.99, y=Math.sin(a)*.99;
      c.drawImage(this.warmGlow,x-.64,y-.64,1.28,1.28);
      c.restore();
    }
  }

  trajectory(c, v, g, leg, state) {
    const s=v.s, r=leg.radius;
    const ax=Math.cos(g.ideal)*r, ay=Math.sin(g.ideal)*r;
    const ex=g.x-ax, ey=g.y-ay, len=Math.hypot(ex,ey);
    const dx=ex/len, dy=ey/len;
    c.save();
    c.setLineDash([2.5/s,5.5/s]);
    c.lineDashOffset=-state.clock*.12;
    strokePath(c,[ax,ay,g.x-dx*g.hit*1.24,g.y-dy*g.hit*1.24],
      g.aligned && state.phase==="orbit" ? "rgba(255,202,143,.82)" : "rgba(157,198,188,.55)",1.1/s);
    c.setLineDash([]);
    for(let i=1;i<=3;i++){
      const t=i/4, x=ax+ex*t, y=ay+ey*t;
      strokePath(c,[x+dy*.026,y-dx*.026,x-dy*.026,y+dx*.026],"rgba(161,197,189,.48)",.9/s);
    }
    if (g.branch) {
      const b=g.branch, bx=Math.cos(b.ideal)*r, by=Math.sin(b.ideal)*r;
      const vx=b.x-bx, vy=b.y-by, distance=Math.hypot(vx,vy);
      const stop=1-b.hit*1.55/distance;
      c.setLineDash([5/s,3/s,1/s,3/s]);
      strokePath(c,[bx,by,bx+vx*stop,by+vy*stop],b.aligned ? "#aef4ef" : "rgba(128,207,213,.57)",1.1/s);
      c.setLineDash([]);
    }
    c.restore();
  }

  rails(c,v,leg) {
    const s=v.s, r=leg.radius;
    circle(c,0,0,r,"rgba(169,205,200,.68)",1.15/s);
    circle(c,0,0,r+.085,"rgba(146,188,187,.16)",.8/s);
    c.beginPath();
    for(let i=0;i<96;i++){
      const angle=i*TAU/96, u=Math.cos(angle), w=Math.sin(angle);
      const big=i%8===0, inner=r+.062, outer=r+(big ? .126 : .084);
      c.moveTo(u*inner,w*inner); c.lineTo(u*outer,w*outer);
    }
    c.strokeStyle="rgba(177,209,200,.49)"; c.lineWidth=.85/s; c.stroke();
  }

  orbit(c,v,g,leg,state) {
    const s=v.s, r=leg.radius, a=g.ideal;
    const aligned=g.aligned && state.phase==="orbit";
    c.save();
    arc(c,0,0,r,g.low,g.high,aligned ? "rgba(255,187,107,.29)" : "rgba(255,177,102,.19)",11/s);
    arc(c,0,0,r,g.low,g.high,aligned ? "#ffe0a3" : "#ffab65",Math.max(3.3/s,.033));
    arc(c,0,0,r+.09,g.low,g.high,"#dc9461",1.3/s);
    [g.low,g.high].forEach(z => {
      const u=Math.cos(z),w=Math.sin(z);
      strokePath(c,[u*(r-.05),w*(r-.05),u*(r+.11),w*(r+.11)],"#ffd29a",1.4/s);
    });
    precisionArc(c,r,g.coreLow,g.coreHigh,s,aligned && g.perfect);
    c.rotate(a);
    poly(c,[r+.113,0,r+.184,-.035,r+.184,.035],aligned ? "#ffe3ae" : "#ffae70");
    c.restore();
    if (g.branch) {
      const b=g.branch, on=b.aligned && state.phase==="orbit";
      c.save();
      arc(c,0,0,r,b.low,b.high,on ? "#cefff6" : "#82d8dc",Math.max(3/s,.030));
      precisionArc(c,r,b.coreLow,b.coreHigh,s,on && b.perfect);
      for (const edge of [b.low,b.high]) {
        const u=Math.cos(edge), w=Math.sin(edge);
        strokePath(c,[u*(r-.033),w*(r-.033),u*(r+.078),w*(r+.078)],"#a0e9e7",1.15/s);
      }
      c.rotate(b.ideal); c.translate(r+.146,0);
      const tip=Math.max(.032,2.9/s);
      poly(c,[-tip,0,0,-tip,tip,0,0,tip],on ? "#dafff7" : "#82d8dc");
      c.restore();
    }
    for (let i=0; i<2; i++) {
      const b=a+leg.dir*(1.52+i*2.31);
      c.save(); c.rotate(b); c.translate(r,0); c.scale(1,leg.dir);
      strokePath(c,[-.028,-.045,0,0,.028,-.045],"#91aca8",1.25/s); c.restore();
    }
    if (state.lastMiss && (state.phase==="orbit" || state.phase==="recall")) {
      const marker=r+.185+5/s, tip=clamp(s*.033,3.1,4.7)/s;
      c.save(); c.rotate(state.lastMiss.theta);
      c.setLineDash([2/s,2.6/s]);
      strokePath(c,[r+.018,0,marker-tip,0],"#a3b8bd",1/s);
      c.setLineDash([]);
      c.translate(marker,0);
      poly(c,[-tip,0,0,-tip,tip,0,0,tip],"#12242d");
      strokePath(c,[-tip,0,0,-tip,tip,0,0,tip,-tip,0],"#c8dad9",1.35/s);
      c.restore();
    }
  }

  gate(c,v,g,state) {
    const s=v.s, t=state.clock, r=g.hit*1.14;
    const mainTransit=state.phase==="transit" && state.shot && !state.shot.branch;
    const open=(g.aligned && state.phase==="orbit") || mainTransit;
    const centered=state.phase==="orbit" ? g.perfect : state.shot && !state.shot.branch && state.shot.perfect;
    c.save(); c.translate(g.x,g.y);
    // Inner aperture and three bronze vanes form a physical navigation beacon.
    c.save(); c.globalAlpha*=open ? .63 : .30;
    c.drawImage(this.warmGlow,-r*2.3,-r*2.3,r*4.6,r*4.6); c.restore();
    circle(c,0,0,r*1.28,"rgba(194,173,130,.32)",.8/s);
    circle(c,0,0,r*.83,"rgba(45,58,57,.58)");
    circle(c,0,0,r*.96,"#352f2a",r*.22);
    const metal=c.createLinearGradient(-r,-r,r*.6,r);
    metal.addColorStop(0,"#ffe2a9"); metal.addColorStop(.25,"#ca9e68"); metal.addColorStop(.49,"#6a5545");
    metal.addColorStop(.75,"#bd8c60"); metal.addColorStop(1,"#eab87f");
    circle(c,0,0,r*.96,metal,Math.max(r*.091,1.8/s));
    circle(c,0,0,r*.79,open ? "#ffe7ae" : "#bdc9ac",1.2/s);
    c.save(); c.rotate(t*.27);
    const divisions=24;
    c.beginPath();
    for(let i=0;i<divisions;i++){
      const a=i*TAU/divisions, u=Math.cos(a), w=Math.sin(a);
      c.moveTo(u*r*1.085,w*r*1.085);c.lineTo(u*r*(i%3 ? 1.12 : 1.17),w*r*(i%3 ? 1.12 : 1.17));
    }
    c.strokeStyle="#b79b74"; c.lineWidth=.95/s; c.stroke(); c.restore();
    c.save(); c.rotate(-v.a-.45+t*.055);
    for(let i=0;i<3;i++){
      c.rotate(TAU/3);
      arc(c,0,0,r*.98,-.25,.18,"#554b40",r*.18);
      poly(c,[r*.82,-r*.14,r*1.12,-r*.17,r*1.2,-r*.06,r*1.17,r*.13,r*.85,r*.12],"#9d7c57");
      poly(c,[r*.87,-r*.12,r*1.105,-r*.14,r*1.16,-r*.085,r*.89,-r*.018],"#e9c199");
      strokePath(c,[r*.91,r*.066,r*1.11,r*.057],open ? "#fff3bc" : "#f4bb7e",1.9/s);
    }
    c.restore();
    const core=r*(centered ? .29 : open ? .24 : .16);
    arc(c,0,0,r*.55,t*.44,t*.44+2.35,"rgba(198,211,181,.60)",1/s);
    arc(c,0,0,r*.55,t*.44+Math.PI,t*.44+Math.PI+2.35,"rgba(198,211,181,.60)",1/s);
    c.drawImage(this.warmGlow,-core*2,-core*2,core*4,core*4);
    if (centered) {
      circle(c,0,0,core,"#ffedbd",1.7/s);
      circle(c,0,0,Math.max(1.7/s,core*.21),"#fff3cb");
      c.beginPath();
      for (let i=0;i<4;i++) {
        const x=Math.cos(i*Math.PI/2), y=Math.sin(i*Math.PI/2);
        c.moveTo(x*core*1.27,y*core*1.27); c.lineTo(x*core*1.6,y*core*1.6);
      }
      c.strokeStyle="#f8d99e"; c.lineWidth=1.45/s; c.stroke();
    } else {
      strokePath(c,[-core,0,core,0],open ? "#ffedbd" : "#dfc39a",1.2/s);
      strokePath(c,[0,-core,0,core],open ? "#ffedbd" : "#dfc39a",1.2/s);
    }
    if (mainTransit) {
      const k=state.elapsed;
      for (let i=0;i<2;i++) {
        const f=clamp((k-i*.14)/.83,0,1);
        if (f>0 && f<1) circle(c,0,0,r*(1+f*2.4),"rgba(255,203,142,"+((1-f)*.82)+")",(.034*(1-f)+.007));
      }
    }
    c.restore();
    if (g.branch) this.branchGate(c,s,g.branch,state);
  }

  branchGate(c,s,b,state) {
    const shot=state.shot, orbit=state.phase==="orbit", passed=state.phase==="transit" && shot && shot.branch;
    const locked=orbit && b.aligned, r=b.hit, rim=1.55*r;
    c.save(); c.translate(b.x,b.y);
    c.save(); c.globalAlpha*=locked || passed ? .68 : .34;
    c.drawImage(this.coolGlow,-r*2.7,-r*2.7,r*5.4,r*5.4); c.restore();
    const diamond=[0,-rim,rim,0,0,rim,-rim,0,0,-rim];
    poly(c,diamond,"rgba(16,45,53,.88)");
    strokePath(c,diamond,locked || passed ? "#ceffef" : "#83cfd0",Math.max(1.6/s,r*.13));
    circle(c,0,0,r,"#8bd5d5",1/s);
    circle(c,0,0,r*.33,locked && b.perfect ? "#f2ffe9" : "#91c0be",1.2/s);
    for (let i=0;i<4;i++) {
      c.save(); c.rotate(i*Math.PI/2);
      poly(c,[-r*.125,-rim*.88,0,-rim*1.14,r*.125,-rim*.88],locked ? "#d3fff4" : "#84c3be");
      c.restore();
    }
    if (orbit && state.holding && state.charge>0) {
      const from=-Math.PI/2, meter=rim+4.6/s;
      circle(c,0,0,meter,"rgba(134,201,205,.42)",1.2/s);
      arc(c,0,0,meter,from,from+TAU*state.charge,state.charge>=1 ? "#f8e2ab" : "#afeedc",2.1/s);
    }
    if (state.phase==="flight" && shot && shot.echoEligible) {
      const p=clamp(state.elapsed/shot.duration,0,1), beat=FlightAtlas.echoBeat;
      const pulse=phase=>rim+(1-phase)*clamp(s*.43,23,52)/s;
      for (const edge of [beat.from,beat.to]) {
        const radius=pulse(edge);
        for (let k=0;k<4;k++) arc(c,0,0,radius,k*Math.PI/2-.18,k*Math.PI/2+.18,"#b1d9dc",1.25/s);
      }
      const hot=p>=beat.from && p<=beat.to;
      circle(c,0,0,pulse(p),shot.echoHit ? "#fff1c2" : hot ? "#b7fff1" : "#82acba",hot ? 2.3/s : 1.2/s);
    }
    if (passed) {
      const k=clamp(state.elapsed/.70,0,1);
      if (k<1) circle(c,0,0,rim*(1+1.8*k),"rgba(147,243,227,"+(1-k)*.85+")",.023*(1-k)+.009);
    }
    c.restore();
  }

  vesselWake(c,v,state,g,leg,ship) {
    if (!ship) return;
    const s=v.s, flying=state.phase==="flight", r=leg.radius;
    const head=Math.atan2(ship.vy,ship.vx), ink=this.exhaust.rgb;
    if (!flying) {
      const tail=.44, segments=18;
      for(let i=0;i<segments;i++){
        const f=i/segments, b=state.theta-leg.dir*f*tail, a=b-leg.dir*tail/segments;
        arc(c,0,0,r,Math.min(a,b),Math.max(a,b),"rgba("+(ink ? ink[f>.44 ? 0 : 1] : "255,181,110")+","+(.78*(1-f)*(1-f))+")",
          Math.max(.009,(1-f)*.039));
      }
      const aim=g.focusLane==="branch" ? g.branch : g;
      const guide=state.holding ? (aim.aligned ? Math.max(.7,aim.forward-aim.hit) : 1.92) : .66;
      c.setLineDash([3/s,4/s]);
      strokePath(c,[ship.x+ship.vx*.19,ship.y+ship.vy*.19,ship.x+ship.vx*guide,ship.y+ship.vy*guide],
        aim.aligned ? (aim===g ? "#ffcb8c" : "#bbf7ee") : state.holding ? "#a1d6d0" : "#9eb5ac",1.15/s);
      c.setLineDash([]);
      return;
    }
    c.save(); c.translate(ship.x,ship.y); c.rotate(head);
    const scale=Math.max(1,11/(s*.10)); c.scale(scale,scale);
    const trail=Math.min(.93,state.elapsed*5.8);
    const plume=c.createLinearGradient(-trail,0,0,0);
    plume.addColorStop(0,"rgba("+(ink ? ink[0] : "255,161,85")+",0)");
    if (ink) plume.addColorStop(.54,"rgba("+ink[0]+",.39)");
    plume.addColorStop(1,"rgba("+(ink ? ink[1] : "255,199,133")+",.9)");
    poly(c,[-trail,0,-.075,-.030,-.066,.026],plume);
    c.restore();
  }

  probe(c,state,boost,heading) {
    c.save(); c.globalAlpha*=.68; c.drawImage(this.warmGlow,-.35,-.25,.54,.5); c.restore();
    const e=this.exhaust, beanAge=e.soy && Number.isFinite(e.lastBeanAt) ? state.clock-e.lastBeanAt : Infinity;
    const charge=state.holding ? Math.min(1,state.aimTime/.36) : 0;
    const stampAge=state.phase==="transit" && state.shot.perfect ? state.elapsed : Infinity;
    if (this.rig>=0) ProbeRigs.draw(c,this.rig,state.clock,boost,charge,stampAge,this.quiet);
    ProbeHulls.draw(c,this.hull,state.clock,boost,this.quiet,e.palette?.[1],beanAge,heading);
  }

  placeGateLabel(v,leg,hud) {
    const b=this.b, gate=this.screen(v,leg.distance,0);
    const small=this.w<=760 || b.height<340;
    const zh=small ? 11 : 13, en=small ? 9 : 10, gr=leg.hit*(1+leg.pulse)*1.46*v.s;
    const firstSide=leg.mirror ? -1 : 1, firstY=v.tall ? 1 : -1;
    // Keep a single callout direction for the gate's entire drift envelope.
    const driftX=v.s*leg.drift*(.37*Math.abs(v.cos)+Math.abs(v.sin));
    const driftY=v.s*leg.drift*(.37*Math.abs(v.sin)+Math.abs(v.cos));
    const branch=leg.fork && FlightAtlas.branchEnvelope(leg);
    const branchCenter=branch && this.screen(v,branch.x,branch.y);
    const clearance=branch && (v.s*branch.radius+(leg.echo ? clamp(v.s*.43,23,52) : leg.charger ? 6 : 2));
    for (const full of [true,false]) {
      const codeLength=5+Math.max(2,String(leg.index+1).length);
      const width=full ? Math.max(zh*3,en*.65*codeLength)+2 : zh*3+2;
      const height=full ? zh+en+5 : zh+2;
      for (const [sx,sy] of [[firstSide,firstY],[-firstSide,firstY],[firstSide,-firstY],
                             [-firstSide,-firstY],[0,firstY],[0,-firstY]]) {
        const dx=sx*(gr*.68+11), dy=sy*(gr*(sx ? .78 : 1)+9);
        const top=sy>0 ? dy+4 : dy-4-height, left=dx-(sx<0 ? width : sx ? 0 : width/2);
        const x1=gate.x+left-driftX, x2=gate.x+left+width+driftX;
        const y1=gate.y+top-driftY, y2=gate.y+top+height+driftY;
        if (x1<b.left+2 || x2>b.right-2 || y1<b.top+4 || y2>b.bottom-4) continue;
        if (hud.some(h=>x2>h.left-8 && x1<h.right+8 && y2>h.top-8 && y1<h.bottom+8)) continue;
        if (branch && Math.hypot(Math.max(0,x1-branchCenter.x,branchCenter.x-x2),
          Math.max(0,y1-branchCenter.y,branchCenter.y-y2))<clearance) continue;
        const orbitGap=Math.hypot(Math.max(0,x1-v.x,v.x-x2),Math.max(0,y1-v.y,v.y-y2));
        if (orbitGap<v.s*(leg.radius+.1)+4) continue;
        return {sx,sy,dx,dy,top,zh,en,full,gr};
      }
    }
    return null;
  }

  labels(c,v,g,leg,state) {
    const s=v.s, b=this.b, gate=this.screen(v,g.x,g.y);
    const small=this.w<=760 || b.height<340;
    const tag=v.gateLabel;
    c.save();
    if (tag) {
      const x=gate.x+tag.dx, y=gate.y+tag.dy;
      strokePath(c,[gate.x+tag.sx*tag.gr*.55,gate.y+tag.sy*tag.gr*(tag.sx ? .84 : 1),
        x,y,x+(tag.sx || 1)*12,y],"rgba(217,178,132,.7)",.85);
      c.textAlign=tag.sx<0 ? "right" : tag.sx>0 ? "left" : "center";
      const baseline=gate.y+tag.top+tag.zh;
      c.font=tag.zh+"px "+fontSans; c.fillStyle="#d9e0d7";
      c.fillText(g.branch ? "稳定门" : "跃迁环",x,baseline);
      if (tag.full) {
        c.font="600 "+tag.en+"px "+fontMono; c.fillStyle="#e6bb89";
        c.fillText("GATE "+String(state.index+1).padStart(2,"0"),x,baseline+tag.en+4);
      }
    }
    if (b.height>315) {
      const labelSide=leg.mirror ? 1 : -1;
      const anchorX=v.x+labelSide*s*.91, anchorY=v.y+s*(leg.radius+.07)*.80;
      const ex=clamp(anchorX+labelSide*s*.31,b.left+37,b.right-37);
      const ey=Math.min(b.bottom-22,anchorY+s*.28);
      strokePath(c,[anchorX,anchorY,ex,ey,ex+labelSide*16,ey],"rgba(153,183,183,.62)",.85);
      c.textAlign=labelSide<0 ? "right" : "left"; c.fillStyle="#b2c9c7";
      c.font=(small ? 10 : 12)+"px "+fontSans;
      c.fillText(leg.dir>0 ? "顺行轨道" : "逆行轨道",ex+labelSide,ey+15);
    }
    c.restore();
  }

  readyBits(leg) {
    const body=this.images[leg.body], habitat=this.habitats[leg.contact];
    return (body && body.complete && body.naturalWidth ? 1 : 0) |
      (habitat && habitat.complete && habitat.naturalWidth ? 2 : 0);
  }

  backdrop(v) {
    const c=this.pc, b=this.b, sky=this.sky;
    c.setTransform(this.ratio,0,0,this.ratio,0,0);
    c.clearRect(0,0,this.w,this.h);
    if (sky.complete && sky.naturalWidth) {
      const fit=Math.max(this.w/sky.naturalWidth,this.h/sky.naturalHeight)*1.12;
      const w=sky.naturalWidth*fit, h=sky.naturalHeight*fit;
      const dx=Math.min(55,(w-this.w)*.42), dy=Math.min(38,(h-this.h)*.42);
      c.drawImage(sky,(this.w-w)*.5+dx*v.skyX,(this.h-h)*.5+dy*v.skyY,w,h);
    }
    c.save(); c.beginPath(); c.rect(0,b.top,this.w,b.height); c.clip();
    this.paper(c,v);
    c.restore();
  }

  worldSolid(c,v,leg) {
    const ready=this.readyBits(leg);
    let stamp=this.stamps.get(leg);
    if (!stamp || stamp.ready!==ready) {
      const target=this.layout(leg), density=Math.min(251,target.s*this.ratio);
      const image=document.createElement("canvas");
      image.width=image.height=Math.ceil(4.36*density);
      const ink=image.getContext("2d");
      if (!ink) return;
      ink.setTransform(density,0,0,density,image.width*.5,image.height*.5); ink.rotate(target.a);
      this.body(ink,target,leg); this.rails(ink,target,leg);
      stamp={image,span:image.width/density,ready};
      this.stamps.set(leg,stamp);
    }
    const size=v.s*stamp.span;
    c.drawImage(stamp.image,v.x-size*.5,v.y-size*.5,size,size);
  }

  landmarks(view,leg) {
    if (!view.landmarks) view.landmarks=this.scenery.arrange(this,view,leg);
    return view.landmarks;
  }

  base(v,leg) {
    const ready=this.readyBits(leg) | (this.sky.complete && this.sky.naturalWidth ? 4 : 0);
    if (this.baseLeg===leg && this.baseReady===ready) return;
    this.baseLeg=leg; this.baseReady=ready;
    this.backdrop(v);
    const c=this.pc,b=this.b;
    c.save(); c.beginPath(); c.rect(0,b.top,this.w,b.height); c.clip();
    this.scenery.draw(c,this.landmarks(v,leg));
    this.worldSolid(c,v,leg); c.restore();
  }

  instruments(c,v,leg,g,state,ship,particles) {
    c.save(); c.translate(v.x,v.y); c.scale(v.s,v.s); c.rotate(v.a);
    this.trajectory(c,v,g,leg,state);
    this.reflection(c,state);
    this.orbit(c,v,g,leg,state);
    this.gate(c,v,g,state);
    this.atmosphere(c,v,leg,state.clock);
    this.vesselWake(c,v,state,g,leg,ship);
    if (particles) this.sparksAt(c);
    c.restore();
  }

  // The gate and the receiving orbit share a directed tangent. A short run out
  // of the gate leads into a bank, then the probe coasts to the capture point.
  transferCurve(state,v,next) {
    const shot=state.shot, dest=state.nextLeg;
    if (this.motion && this.motion.shot===shot && this.motion.from===v && this.motion.to===next) return this.motion;
    const start=this.screen(v,shot.x+shot.vx*shot.travel,shot.y+shot.vy*shot.travel);
    const bearing=v.a+Math.atan2(shot.vy,shot.vx);
    const forwardX=Math.cos(bearing), forwardY=Math.sin(bearing);
    const unit=Math.min(v.s,next.s), orbit=next.s*dest.radius, b=this.b;
    const edgeX=forwardX>0 ? b.right-start.x-11 : start.x-b.left-11;
    const edgeY=forwardY>0 ? b.bottom-start.y-11 : start.y-b.top-11;
    const lead=Math.max(.5,Math.min(unit*.14,edgeX*.45/Math.max(.001,Math.abs(forwardX)),
      edgeY*.45/Math.max(.001,Math.abs(forwardY))));
    const turnX=start.x+lead*forwardX, turnY=start.y+lead*forwardY;
    const hud=[this.heading.getBoundingClientRect(),this.reserves.getBoundingClientRect()];
    const ideal=state.nextGeometry.ideal;
    const cameraTravel=Math.min(b.width*.37,b.height*.40)*(this.quiet ? .24 : 1);
    const exitSpeed=shot.travel/shot.duration*v.s;
    const orbitSpeed=orbit*dest.speed*(1+dest.tide*Math.sin(dest.offset));
    const startSize=Math.max(110,v.s), endSize=Math.max(110,next.s);
    let best, bestCost=Infinity;
    const radii=[.15,.22,.29,.37,.49,.62,.78,.95,1.18,1.43,1.82,2.36,3.2,4.3].map(n=>n*unit);
    radii.push(orbit);
    const approaches=[{x:next.x,y:next.y,radius:orbit,side:dest.dir}];
    // An outside approach can bank into orbit from the other side of the
    // star. This keeps a mirrored course from forcing a loop at the old gate.
    for (const advance of [1.35,2.20,3.05,4.05,5.2]) {
      const polar=ideal-dest.dir*advance+next.a;
      const heading=polar+dest.dir*Math.PI/2;
      for (const r of [.68*unit,1.15*unit]) {
        approaches.push({x:next.x+(orbit+r)*Math.cos(polar),y:next.y+(orbit+r)*Math.sin(polar),
          radius:r,side:-dest.dir,heading});
      }
    }
    for (const approach of approaches) for (const side of [-1,1]) for (const radius of radii) {
      const cx=turnX-side*radius*forwardY, cy=turnY+side*radius*forwardX;
      const dx=approach.x-cx,dy=approach.y-cy,distance=Math.hypot(dx,dy);
      const difference=approach.side*approach.radius-side*radius;
      if (Math.abs(difference)>distance) continue;
      const lineHeading=distance<.00001 ? bearing :
        Math.atan2(dy,dx)-Math.asin(clamp(difference/distance,-1,1));
      const guided=approach.heading!==undefined;
      const orbitHeading=guided ? approach.heading : lineHeading;
      const trim=guided ? positiveAngle(approach.side*(orbitHeading-lineHeading)) : 0;
      if (trim>2.7) continue;
      const turn=positiveAngle(side*(lineHeading-bearing));
      const largest=Math.max(turn,trim,side===approach.side ? turn+trim : 0);
      const bendCost=turn*1.6+trim*1.3+Math.max(0,largest-2.1)**2*5.6;
      if (bendCost>=bestCost) continue;
      const lineX=Math.cos(lineHeading),lineY=Math.sin(lineHeading);
      const bank=turn*radius, straight=Math.sqrt(Math.max(0,distance*distance-difference*difference));
      const enterAngle=orbitHeading-dest.dir*Math.PI/2-next.a;
      const untilWindow=positiveAngle(dest.dir*(ideal-enterAngle));
      const sweeps=guided ? [clamp(untilWindow-dest.approach,.33,.74)] :
        [.32,.58,.88,clamp(untilWindow-dest.approach,.24,1.38)];
      for (const sweep of sweeps) {
        const capture=orbit*sweep, insertion=trim*approach.radius, length=lead+bank+straight+insertion+capture;
        const reaction=positiveAngle(untilWindow-sweep);
        let cost=bendCost+Math.abs(sweep-.58)*.7+Math.max(0,unit/radius-1)*1.55+length/unit*.19+
          Math.abs(reaction-dest.approach)*.58+Math.max(0,.64-reaction)*13;
        if (cost>=bestCost) continue;
        const path={shot,from:v,to:next,dest,start,bearing,forwardX,forwardY,lead,side,radius,cx,cy,
          bank,straight,approach,insertion,orbitHeading,orbit,capture,length,lineHeading,lineX,lineY,
          tangentX:cx+side*radius*lineY,tangentY:cy-side*radius*lineX,
          angle:enterAngle+dest.dir*sweep,cameraTravel,gentle:this.quiet};
        this.timeTransfer(path,turn,trim,sweep,unit,exitSpeed,orbitSpeed);
        let bounds=Infinity, headings=Infinity, surface=Infinity;
        for (let j=1;j<=40;j++) {
          const t=j/40, p=this.transferPath(path,t), m=ease(0,1,t);
          const nose=.135*mix(startSize,endSize,m)*(1+(path.gentle ? 0 : .06)*Math.sin(Math.PI*m));
          const nx=p.x+nose*p.dx, ny=p.y+nose*p.dy;
          bounds=Math.min(bounds,p.x-b.left,b.right-p.x,p.y-b.top,b.bottom-p.y,nx-b.left,b.right-nx,ny-b.top,b.bottom-ny);
          for (const h of hud) headings=Math.min(headings,Math.max(h.left-p.x,p.x-h.right,h.top-p.y,p.y-h.bottom),
            Math.max(h.left-nx,nx-h.right,h.top-ny,ny-h.bottom));
          const world=this.transferWorlds(path,t);
          if (world.oldAlpha>.08) surface=Math.min(surface,
            Math.min(Math.hypot(p.x-world.oldX,p.y-world.oldY),Math.hypot(nx-world.oldX,ny-world.oldY))-world.oldScale);
          if (world.newAlpha>.08) surface=Math.min(surface,
            Math.min(Math.hypot(p.x-world.newX,p.y-world.newY),Math.hypot(nx-world.newX,ny-world.newY))-world.newScale);
        }
        cost+=1.8*Math.max(0,13-bounds)+2.2*Math.max(0,11-headings)+1.5*Math.max(0,10-surface);
        if (surface<2) cost+=45+4*(2-surface);
        const obstruction=Math.max(0,2-Math.min(bounds,headings));
        if (obstruction>0) cost+=250+12*obstruction;
        if (cost<bestCost) { bestCost=cost; best=path; }
      }
    }
    this.motion=best;
    return best;
  }

  timeTransfer(path,turn,trim,sweep,unit,exitSpeed,orbitSpeed) {
    // Allocate time to both distance and angular travel. A tight bank takes
    // time even when its arc is short. Neighbouring segments share boundary speeds.
    const lengths=[path.lead,path.bank,path.straight,path.insertion,path.capture];
    const weights=[path.lead,path.bank+1.85*unit*turn,path.straight,path.insertion+1.75*unit*trim,path.capture+.95*unit*sweep];
    const total=weights.reduce((sum,weight)=>sum+weight,0);
    const legs=[];
    let elapsed=0, distance=0;
    for (let i=0;i<lengths.length;i++) {
      if (lengths[i]<.000001) continue;
      const span=weights[i]/total;
      legs.push({time:elapsed,span,distance,length:lengths[i],average:lengths[i]/span});
      elapsed+=span; distance+=lengths[i];
    }
    for (let i=0;i<legs.length;i++) {
      const leg=legs[i];
      leg.startSpeed=i ? Math.min(legs[i-1].average,leg.average) : exitSpeed*transferSeconds;
      leg.endSpeed=i+1<legs.length ? Math.min(leg.average,legs[i+1].average) : orbitSpeed*transferSeconds;
      leg.blend=Math.min(.32,leg.average/(leg.startSpeed+leg.endSpeed));
      leg.cruise=(leg.average-leg.blend*(leg.startSpeed+leg.endSpeed)*.5)/(1-leg.blend);
    }
    path.timing=legs; path.captureTime=legs[legs.length-1].time;
  }

  transferDistance(curve,t) {
    let distance;
    if (t<0) distance=t*curve.timing[0].startSpeed;
    else if (t>=1) distance=curve.length;
    else {
      const leg=curve.timing.find(section=>t<section.time+section.span) || curve.timing[curve.timing.length-1];
      const u=clamp((t-leg.time)/leg.span,0,1), b=leg.blend;
      if (u<b) distance=leg.distance+speedRamp(u/b,leg.startSpeed,leg.cruise)*leg.span*b;
      else if (u>1-b) distance=leg.distance+leg.length-speedRamp((1-u)/b,leg.endSpeed,leg.cruise)*leg.span*b;
      else distance=leg.distance+leg.span*(b*(leg.startSpeed+leg.cruise)*.5+(u-b)*leg.cruise);
    }
    return distance;
  }

  transferPath(curve,t) {
    return this.transferPoint(curve,this.transferDistance(curve,t));
  }

  transferPoint(curve,distance) {
    if (distance<=curve.lead) {
      return {x:curve.start.x+curve.forwardX*distance,y:curve.start.y+curve.forwardY*distance,
        dx:curve.forwardX,dy:curve.forwardY};
    }
    distance-=curve.lead;
    if (distance<curve.bank) {
      const heading=curve.bearing+curve.side*distance/curve.radius, dx=Math.cos(heading), dy=Math.sin(heading);
      return {x:curve.cx+curve.side*curve.radius*dy,y:curve.cy-curve.side*curve.radius*dx,dx,dy};
    }
    distance-=curve.bank;
    if (distance<curve.straight) {
      return {x:curve.tangentX+curve.lineX*distance,y:curve.tangentY+curve.lineY*distance,dx:curve.lineX,dy:curve.lineY};
    }
    distance-=curve.straight;
    if (distance<curve.insertion) {
      const a=curve.approach,h=curve.lineHeading+a.side*distance/a.radius;
      const dx=Math.cos(h),dy=Math.sin(h);
      return {x:a.x+a.side*a.radius*dy,y:a.y-a.side*a.radius*dx,dx,dy};
    }
    const heading=curve.orbitHeading+curve.dest.dir*(distance-curve.insertion)/curve.orbit;
    const dx=Math.cos(heading), dy=Math.sin(heading);
    return {x:curve.to.x+curve.dest.dir*curve.orbit*dy,y:curve.to.y-curve.dest.dir*curve.orbit*dx,dx,dy};
  }

  transferWorlds(curve,t) {
    const away=ease(0,.92,t), approach=ease(0,curve.captureTime,t);
    const drift=curve.cameraTravel;
    return {oldX:curve.from.x-curve.forwardX*drift*away,oldY:curve.from.y-curve.forwardY*drift*away,
      oldScale:curve.from.s*mix(1,curve.gentle ? .84 : .46,away),
      newX:curve.to.x+curve.lineX*drift*(1-approach),newY:curve.to.y+curve.lineY*drift*(1-approach),
      newScale:curve.to.s*mix(curve.gentle ? .84 : .30,1,approach),
      oldAlpha:curve.gentle ? 1-ease(.03,.61,t) : 1-ease(.22,.98,t),
      newAlpha:curve.gentle ? ease(.30,.89,t) : ease(.01,Math.min(.71,curve.captureTime),t)};
  }

  drawWake(c,curve,t,alpha) {
    const ink=this.exhaust.rgb;
    const distance=this.transferDistance(curve,t);
    const size=Math.max(110,mix(curve.from.s,curve.to.s,clamp(t,0,1)));
    // Keep a readable length behind the nozzle even during the slowest bank.
    // Sampling the travelled arc also keeps the wake on the same side as the tail.
    const reach=this.quiet ? size*.35 :
      clamp(distance-this.transferDistance(curve,t-.15),size*.60,size*1.0);
    const nozzle=distance-size*.09, count=this.quiet ? 7 : 20;
    c.save(); c.globalAlpha*=alpha; c.lineCap="round";
    let prev=this.transferPoint(curve,distance-reach);
    for (let i=1;i<=count;i++) {
      const f=i/count, current=this.transferPoint(curve,mix(distance-reach,nozzle,f));
      strokePath(c,[prev.x,prev.y,current.x,current.y],
        "rgba("+(ink ? ink[f>.62 ? 1 : 0] : "255,188,118")+","+(.82*f*f)+")",.7+2.5*f);
      prev=current;
    }
    c.restore();
  }

  transfer(c,state,leg,g,v) {
    const target=state.nextLeg, next=this.layout(target), b=this.b;
    const t=clamp(state.transferProgress,0,1), move=ease(0,1,t), swell=Math.sin(Math.PI*move);
    const curve=this.transferCurve(state,v,next), world=this.transferWorlds(curve,t);
    const side=leg.mirror ? -1 : 1, gentle=curve.gentle;
    const oldView={...v,x:world.oldX,y:world.oldY,s:world.oldScale};
    const newView={...next,x:world.newX,y:world.newY,s:world.newScale};
    const oldAlpha=world.oldAlpha, newAlpha=world.newAlpha;
    const sky={x:mix(v.x,next.x,move)-curve.forwardX*curve.cameraTravel*.16*swell,
      y:mix(v.y,next.y,move)-curve.forwardY*curve.cameraTravel*.18*swell,
      s:mix(v.s,next.s,move)*(1-(gentle ? 0 : .12)*swell),
      skyX:mix(v.skyX,next.skyX,move)+side*(gentle ? 0 : .12)*swell,
      skyY:mix(v.skyY,next.skyY,move)-(gentle ? 0 : .09)*swell};
    this.baseLeg=null; this.backdrop(sky);
    const pc=this.pc;
    pc.save(); pc.beginPath(); pc.rect(0,b.top,this.w,b.height); pc.clip();
    const departing=this.landmarks(v,leg), arriving=this.landmarks(next,target);
    const travel=gentle ? 0 : Math.min(68,curve.cameraTravel*.25);
    const outX=-curve.forwardX*travel*move, outY=-curve.forwardY*travel*move;
    const inX=curve.lineX*travel*(1-move), inY=curve.lineY*travel*(1-move);
    const skyClock=this.quiet ? 0 : state.clock;
    pc.globalAlpha=1-ease(.06,.72,t);
    if (pc.globalAlpha>0) {
      this.scenery.draw(pc,departing,outX,outY);
      this.scenery.details(pc,departing,skyClock,outX,outY);
    }
    pc.globalAlpha=ease(.27,.92,t);
    if (pc.globalAlpha>0) {
      this.scenery.draw(pc,arriving,inX,inY);
      this.scenery.details(pc,arriving,skyClock,inX,inY);
    }
    pc.globalAlpha=oldAlpha; this.worldSolid(pc,oldView,leg);
    pc.globalAlpha=newAlpha; this.worldSolid(pc,newView,target); pc.restore();
    const arrival={phase:"entry",index:target.index,clock:state.clock,elapsed:0};
    c.save(); c.globalAlpha=oldAlpha*(1-ease(.13,.53,t));
    this.instruments(c,oldView,leg,g,state,null,true);
    c.globalAlpha*=1-ease(.05,.30,t);
    if (c.globalAlpha>.01) this.labels(c,oldView,g,leg,state);
    c.restore();
    c.save(); c.globalAlpha=newAlpha*ease(.44,.81,t);
    this.instruments(c,newView,target,state.nextGeometry,arrival,null,false);
    c.globalAlpha*=ease(.74,1,t);
    if (c.globalAlpha>.01) this.labels(c,newView,state.nextGeometry,target,arrival);
    c.restore();
    const p=this.transferPath(curve,t);
    curve.clock=state.clock;
    this.drawWake(c,curve,t,1);
    const size=mix(Math.max(110,v.s),Math.max(110,next.s),move)*(1+(gentle ? 0 : .06)*swell);
    const angle=Math.atan2(p.dy,p.dx);
    this.exhaust.draw(c,state,{x:p.x,y:p.y,angle,size},this.quiet,FlightAtlas.visitors[leg.contact]?.tint || "#ffcf8b");
    c.save(); c.translate(p.x,p.y); c.rotate(angle);
    c.scale(size,size); this.probe(c,state,.52+.32*(1-t),angle); c.restore();
  }

  render(state,leg,g,ship) {
    if (!this.c || !this.pc || !this.b || !this.b.height) return;
    this.activeState=state; this.activeLeg=leg; this.activeGeometry=g; this.activeShip=ship;
    this.preloadLeg(leg);
    if (state.started || state.phase==="transit") this.preloadLeg(state.nextLeg);
    const c=this.c,v=this.layout(leg),b=this.b;
    c.setTransform(this.ratio,0,0,this.ratio,0,0);
    c.clearRect(0,0,this.w,this.h);
    c.save(); c.beginPath(); c.rect(0,b.top,this.w,b.height); c.clip();
    if (state.phase==="transit" && state.nextLeg && state.nextGeometry && state.shot) {
      this.transfer(c,state,leg,g,v);
      c.restore(); return;
    }
    this.base(v,leg);
    this.scenery.details(c,this.landmarks(v,leg),this.quiet ? 0 : state.clock);
    if (!this.quiet && state.impact>0) {
      const k=state.impact;
      c.translate(Math.sin(k*64)*k*3.5,Math.cos(k*77)*k*2.7);
    }
    if (this.motion) {
      const age=state.clock-this.motion.clock;
      if (this.motion.dest===leg && this.motion.to===v && age>=0 && age<.28) {
        this.drawWake(c,this.motion,1,1-ease(0,.28,age));
      } else this.motion=null;
    }
    this.instruments(c,v,leg,g,state,ship,true);
    if (ship) {
      const p=this.screen(v,ship.x,ship.y);
      const angle=v.a+Math.atan2(ship.vy,ship.vx), size=Math.max(110,v.s);
      this.exhaust.draw(c,state,{x:p.x,y:p.y,angle,size},this.quiet,"#ffd899");
      c.save(); c.translate(p.x,p.y); c.rotate(angle); c.scale(size,size);
      this.probe(c,state,state.phase==="flight" ? 1 : state.holding ? .24 : 0,angle);
      c.restore();
    } else if (state.phase!=="transit") this.exhaust.draw(c,state,null,this.quiet);
    if (state.phase==="transit" && state.shot && !state.nextLeg) {
      const f=state.shot, t=clamp(state.transferProgress,0,1);
      const distance=f.travel+(this.quiet ? .35 : 1.3)*t;
      const p=this.screen(v,f.x+f.vx*distance,f.y+f.vy*distance);
      c.save(); c.globalAlpha*=1-ease(.12,.92,t);
      const size=Math.max(110,v.s)*(1-.57*t), angle=v.a+Math.atan2(f.vy,f.vx);
      this.exhaust.draw(c,state,{x:p.x,y:p.y,angle,size},this.quiet,"#ffe6ab");
      c.translate(p.x,p.y); c.rotate(angle);
      c.scale(size,size); this.probe(c,state,.68,angle); c.restore();
    }
    this.labels(c,v,g,leg,state);
    c.restore();
  }
}
