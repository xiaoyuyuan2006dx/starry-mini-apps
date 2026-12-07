"use strict";

// Small landscape plates are made once at a fixed resolution. Camera passes
// move the plates at different depths without repainting their surface texture.
const RelayScenery = (() => {
  const turn=Math.PI*2, width=172, height=104;
  const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
  function random(seed) {
    return () => {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
  }
  function disk(c,x,y,r,color) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,turn); c.fill();
  }
  function shape(c,points,fill,edge,weight=.8) {
    c.beginPath(); c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fillStyle=fill; c.fill();
    if(edge) { c.strokeStyle=edge; c.lineWidth=weight; c.stroke(); }
  }
  function line(c,x1,y1,x2,y2,color,weight=1) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2);
    c.strokeStyle=color; c.lineWidth=weight; c.stroke();
  }
  function haze(c,x,y,rx,ry,rgb,alpha) {
    c.save(); c.translate(x,y); c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,"rgba("+rgb+","+alpha+")");
    g.addColorStop(.45,"rgba("+rgb+","+alpha*.38+")");
    g.addColorStop(1,"rgba("+rgb+",0)"); c.fillStyle=g; c.fillRect(-1,-1,2,2);
    c.restore();
  }

  function crescent(c) {
    const rnd=random(4127);
    c.rotate(-.28); c.translate(-5,1);
    haze(c,-4,-3,42,39,"100,169,177",.24);
    const sphere=c.createLinearGradient(-27,-23,27,23);
    sphere.addColorStop(0,"#617d87");sphere.addColorStop(.40,"#25424e");sphere.addColorStop(1,"#132432");
    disk(c,0,0,26,sphere);
    c.save(); c.beginPath(); c.arc(0,0,26,0,turn); c.clip();
    const light=c.createLinearGradient(-24,-22,17,19);
    light.addColorStop(0,"#bcd4c8");light.addColorStop(.52,"#789f9f");light.addColorStop(1,"#315969");
    c.beginPath(); c.arc(0,0,26,-1.55,2.19,true);
    c.bezierCurveTo(-10,17,-7,-17,1,-26); c.fillStyle=light; c.fill();
    for(let i=0;i<70;i++){
      const x=rnd()*58-29,y=rnd()*57-28,r=.4+rnd()**3*2.35;
      c.beginPath();c.ellipse(x,y,r*.81,r,-.16,0,turn);c.fillStyle="rgba(10,30,38,.27)";c.fill();
      c.beginPath();c.ellipse(x,y,r*.81,r,-.16,.18,1.8);c.strokeStyle="rgba(178,200,187,.29)";c.lineWidth=.48;c.stroke();
    }
    c.restore();
    c.beginPath(); c.arc(0,0,25.8,-3.53,-1.48); c.lineWidth=.9; c.strokeStyle="#bed1c2";c.stroke();
  }

  function relay(c) {
    c.rotate(-.22); c.lineJoin="round";
    haze(c,0,0,39,20,"104,141,147",.14);
    line(c,-54,0,54,0,"#9ea9a3",2.7);
    // Photovoltaic wings have bronze rails, individual glazed cells and a
    // charcoal underside. Keep the instrument dish clear in silhouette.
    for(const side of [-1,1]){
      c.save(); c.scale(side,1);
      shape(c,[14,-12,63,-15,64,9,15,12],"#182c38","#819391",1.2);
      for(let col=0;col<5;col++) for(let row=0;row<2;row++){
        const x=16+col*9.1, y=-10.2-col*.56+11*row;
        const colors=["#426977","#4e7885","#325968","#547d87"];
        shape(c,[x,y,x+8.1,y-.44,x+8.4,y+8.7,x+.35,y+9.16],colors[(col+row+(side===1 ? 0 : 2))%4]);
        line(c,x+1,y+2,x+7.6,y+1.66,"rgba(166,193,188,.34)",.58);
      }
      line(c,14,-12.4,63,-15.3,"#c2ac88",1.65);
      line(c,14,12,64,9.1,"#69878c",.95); c.restore();
    }
    shape(c,[-8,-8,1,-14,10,-6,9,10,-2,15,-10,8],"#8e826d","#adab95",1);
    shape(c,[-8,-8,0,-11,1,11,-8,7],"#b5ac91");
    shape(c,[1,-10,9,-6,8,9,1,12],"#716b61");
    line(c,-5,-7,-5,7,"#c9c4a9",.8); line(c,2,10,2,18,"#aab6a4",1.3);
    line(c,1,18,9,18,"#94aaac",1.25);
    line(c,-2,-9,-8,-22,"#b3b9ab",2.1);
    c.save(); c.translate(-10,-23); c.rotate(-.48);
    c.beginPath();c.moveTo(-12,-3);c.quadraticCurveTo(-1,11,12,-3);c.quadraticCurveTo(0,1,-12,-3);c.fillStyle="#a5b8b5";c.fill();
    line(c,-12,-3,0,-10,"#b2beb7",.72);line(c,11,-3,0,-10,"#b2beb7",.72);
    disk(c,0,-10,1.1,"#d5d1b3");c.restore();
  }

  function comet(c) {
    const rnd=random(92); c.rotate(-.23);
    const plume=c.createLinearGradient(-63,0,29,0);
    plume.addColorStop(0,"rgba(69,111,134,0)");plume.addColorStop(.60,"rgba(91,151,165,.24)");
    plume.addColorStop(1,"rgba(152,191,187,.68)");
    c.beginPath();c.moveTo(-72,-14);c.quadraticCurveTo(-27,-2,34,7);c.quadraticCurveTo(-11,11,-68,2);
    c.quadraticCurveTo(-15,8,26,9);c.quadraticCurveTo(-30,4,-72,-14);c.fillStyle=plume;c.fill();
    for(let i=0;i<38;i++){
      const left=-70+rnd()*53,spread=rnd()*29-15,end=6+rnd()*4;
      c.beginPath();c.moveTo(left,spread-6);c.quadraticCurveTo(-12,spread*.53+5,30,end);
      c.strokeStyle=plume;c.lineWidth=.18+rnd()*.48;c.stroke();
    }
    haze(c,30,8,15,11,"156,183,177",.32);
    shape(c,[23,3,30,0,37,3,39,8,33,13,24,11,21,8],"#587377","#78948f");
    shape(c,[23,3,30,0,35,3,29,4,24,9,21,8],"#b3c7b7");
    shape(c,[39,8,33,13,27,11,31,7],"#3c535f");
  }

  function stones(c) {
    const rnd=random(478); c.rotate(-.29);
    for(let i=0;i<32;i++){
      const x=(i+.4*rnd())/32*138-70, y=Math.sin(x*.032)*5+(rnd()-.5)*14;
      const r=i===22 ? 11 : i===8 ? 7.5 : .5+rnd()**2.7*4.1;
      c.save();c.translate(x,y);c.rotate(rnd()-.5);
      shape(c,[-r,-.18*r,-.5*r,-.8*r,.34*r,-r,.91*r,-.31*r,.87*r,.45*r,.11*r,.85*r,-.68*r,.54*r],"#53636b");
      shape(c,[-r,-.18*r,-.5*r,-.8*r,.34*r,-r,-.1*r,-.19*r,-.68*r,.54*r],"#a39785");
      shape(c,[-.1*r,-.19*r,.34*r,-r,.91*r,-.31*r,.55*r,.06*r],"#79827c");
      shape(c,[-.1*r,-.19*r,.87*r,.45*r,.11*r,.85*r,-.68*r,.54*r],"#394f58");
      c.restore();
    }
  }

  function sail(c) {
    c.rotate(.22);
    const fabric=c.createLinearGradient(-45,-25,35,10);
    fabric.addColorStop(0,"#d1b992");fabric.addColorStop(.53,"#9b8c77");fabric.addColorStop(1,"#79675e");
    shape(c,[-52,-1,-7,-31,40,-5,11,30],fabric,"#b5a58c");
    shape(c,[-52,-1,-7,-31,-1,-2],"#ab957a");
    shape(c,[-1,-2,-7,-31,40,-5],"#c3ad8c");
    shape(c,[-52,-1,-1,-2,11,30],"#6c6c68");
    for(const [x,y] of [[-52,-1],[-7,-31],[40,-5],[11,30]]) line(c,-1,-2,x,y,"#d0c3a8",.85);
    for(let i=1;i<7;i++){
      const f=i/7;
      line(c,-7+47*f,-31+26*f,-1+12*f,-2+32*f,"rgba(63,67,69,.46)",.52);
      line(c,-52+45*f,-1-30*f,11-12*f,30-32*f,"rgba(187,175,149,.66)",.55);
    }
    line(c,-1,-2,10,9,"#9bb2b1",1.3);
    shape(c,[7,8,10,5,17,9,15,13,10,12],"#869b9e","#c0c5b2");
  }

  function galaxy(c) {
    const rnd=random(8956);
    c.rotate(-.34); c.scale(1,.48);
    haze(c,0,0,75,48,"82,132,158",.24); haze(c,0,0,40,27,"130,159,159",.32);
    for(let arm=0;arm<3;arm++) for(let i=0;i<320;i++){
      const f=(i+rnd())/320, angle=arm*turn/3+f*3.5+(rnd()-.5)*(.75-f*.42);
      const radius=f*67, x=Math.cos(angle)*radius+(rnd()-.5)*5;
      const y=Math.sin(angle)*radius*.61+(rnd()-.5)*8;
      disk(c,x,y,.3+rnd()*1.2,"rgba("+(arm%2 ? "142,164,176" : "178,189,172")+","+(1-f*.74)*(.12+rnd()*.24)+")");
    }
    haze(c,0,0,16,14,"222,209,172",.73);
    haze(c,0,0,6,6,"228,220,194",.73);
  }

  const art={crescent,relay,comet,stones,sail,galaxy};
  const voyages=[
    ["crescent","relay","galaxy"], ["comet","stones","crescent"],
    ["galaxy","sail","stones"], ["crescent","comet","galaxy"],
    ["stones","relay","crescent"], ["galaxy","comet","sail"],
    ["comet","sail","galaxy"], ["crescent","stones","relay"]
  ];
  const portrait=[
    [[.15,.35],[.21,.30],[.13,.42],[.48,.16],[.57,.12],[.25,.28]],
    [[.87,.83],[.87,.75],[.84,.91],[.88,.66],[.77,.83],[.12,.46]]
  ];
  const landscape=[
    [[.12,.57],[.13,.48],[.12,.68],[.40,.16],[.20,.33],[.53,.13]],
    [[.85,.68],[.89,.58],[.81,.80],[.77,.72],[.88,.39],[.85,.87]],
    [[.53,.12],[.64,.12],[.58,.81],[.64,.90],[.48,.09],[.32,.12]]
  ];
  function insideDisc(x,y,box,r) {
    const dx=Math.max(0,box.left-x,x-box.right),dy=Math.max(0,box.top-y,y-box.bottom);
    return dx*dx+dy*dy<r*r;
  }
  function overlaps(a,b) {
    return a.right>b.left && a.left<b.right && a.bottom>b.top && a.top<b.bottom;
  }
  class Scenery {
    constructor() { this.plates=new Map(); }
    stamp(kind) {
      if(this.plates.has(kind)) return this.plates.get(kind);
      const canvas=document.createElement("canvas");
      canvas.width=width*2;canvas.height=height*2;
      const c=canvas.getContext("2d");
      if(c){c.setTransform(2,0,0,2,width,height);art[kind](c);}
      this.plates.set(kind,canvas);return canvas;
    }
    arrange(chart,v,leg) {
      const b=chart.b, tall=v.tall, slots=tall ? portrait : landscape;
      const small=b.height<270 || b.width<290;
      const count=small ? 1 : !tall && b.width>900 && b.height>400 ? 3 : 2;
      const kinds=voyages[(leg.index+Math.floor(leg.index/8)*3)%voyages.length];
      const center=chart.screen(v,leg.distance,0), distance=leg.distance*v.s;
      const disks=[[v.x,v.y,v.s*(leg.radius+.15)+3],[center.x,center.y,v.s*(leg.hit*(1+leg.pulse)*1.5+leg.drift)+9]];
      // A short chain of discs protects the complete launch line as well as
      // the two instruments on either end.
      for(let i=2;i<=9;i++){
        const f=i/10;
        disks.push([v.x+v.cos*distance*f,v.y+v.sin*distance*f,v.s*leg.radius*(1-f)+11]);
      }
      if(leg.fork) {
        const branch=FlightAtlas.branchEnvelope(leg), p=chart.screen(v,branch.x,branch.y);
        disks.push([p.x,p.y,v.s*branch.radius+(leg.echo ? limit(v.s*.43,23,52) : 9)]);
      }
      const boxes=[chart.heading.getBoundingClientRect(),chart.reserves.getBoundingClientRect()].map(r=>({
        left:r.left-8,right:r.right+8,top:r.top-6,bottom:r.bottom+6
      }));
      const tag=v.gateLabel;
      if(tag) {
        const span=Math.max(tag.zh*3,tag.en*.65*(5+Math.max(2,String(leg.index+1).length)))+8;
        const sway=v.s*leg.drift;
        const x=center.x+tag.dx-(tag.sx<0 ? span : tag.sx===0 ? span/2 : 0);
        boxes.push({left:x-sway-4,right:x+span+sway+4,top:center.y+tag.top-sway-4,
          bottom:center.y+tag.top+tag.zh+tag.en+sway+10});
      }
      const m=[], base=tall ? limit(b.width*.235,48,104) : limit(b.width*.116,61,143);
      slots.slice(0,count).forEach((positions,slot)=>{
        const kind=small && leg.index%3===2 ? kinds[1] : kinds[slot];
        const size=base*(slot===0 ? .92 : slot===2 ? .97 : 1);
        const px=size*.43, py=size*.24;
        const shiftX=leg.index ? Math.sin(leg.index*1.71+slot*.85)*.016 : 0;
        const shiftY=leg.index ? Math.sin(leg.index*.93+slot*1.16)*.025 : 0;
        for(const [u,y0] of positions) {
          const x=b.left+(leg.mirror ? 1-u-shiftX : u+shiftX)*b.width, y=b.top+(y0+shiftY)*b.height;
          const box={left:x-px,right:x+px,top:y-py,bottom:y+py};
          if(box.left<b.left-3 || box.right>b.right+3 || box.top<b.top+5 || box.bottom>b.bottom-7) continue;
          if(boxes.some(r=>overlaps(r,box)) || disks.some(([a,d,r])=>insideDisc(a,d,box,r))) continue;
          boxes.push(box);
          m.push({kind,x,y,size,depth:slot===1 ? .92 : .40,opacity:slot===1 ? .78 : .66,phase:(slot+1)*.73+leg.index*.83});
          break;
        }
      });
      return m;
    }
    draw(c,marks,dx=0,dy=0) {
      c.save(); const opacity=c.globalAlpha;
      for(const m of marks){
        c.globalAlpha=opacity*m.opacity;
        const h=m.size*height/width;
        c.drawImage(this.stamp(m.kind),m.x+dx*m.depth-m.size/2,m.y+dy*m.depth-h/2,m.size,h);
      }
      c.restore();
    }
    details(c,marks,clock,dx=0,dy=0) {
      for(const m of marks) {
        if(m.kind!=="relay" && m.kind!=="crescent" && m.kind!=="comet") continue;
        c.save(); c.translate(m.x+dx*m.depth,m.y+dy*m.depth);
        const scale=m.size/width; c.scale(scale,scale); c.globalAlpha*=m.opacity;
        if(m.kind==="relay") {
          const lit=((1+Math.cos(clock*1.68+m.phase))*.5)**8;
          c.globalAlpha*=lit;
          disk(c,2.9,9.7,2.65,"rgba(255,186,116,.22)"); disk(c,2.9,9.7,1.14,"#ffd29a");
        } else if(m.kind==="crescent") {
          const a=clock*.17+m.phase-.53, x=Math.cos(a)*40, y=Math.sin(a)*12;
          c.rotate(-.28); c.translate(-5,1);
          if(y>=0 || x*x+y*y>28*28) {
            disk(c,x,y,3.3,"#526d76"); disk(c,x-.8,y-.6,2.2,"#99b0ae");
          }
        } else {
          c.rotate(-.23);
          for(let i=0;i<3;i++) {
            const drift=(clock*.11+m.phase+i*.39)%1;
            const x=24-67*drift, y=9+Math.sin(i*2.1+drift*3.9)*drift*9;
            disk(c,x,y,.7+.36*i,"rgba(182,211,202,"+(.66*Math.sin(Math.PI*drift))+")");
          }
        }
        c.restore();
      }
    }
  }
  return Scenery;
})();
