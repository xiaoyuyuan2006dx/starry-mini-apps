"use strict";

window.ProbeRigs = (() => {
  const tau=Math.PI*2;
  const brass="#dfbc82", dark="#475454", cream="#f4dab3";
  const fanPanels=["#91c6be","#507f87","#a2d4c8","#64989a","#badac5","#689197"];
  const starDistances=[.68,.79,.61,.72];

  function limit(value) {
    return Math.min(1,Math.max(0,Number(value)||0));
  }

  function coat(c,fill,stroke,width) {
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(); }
  }

  function oval(c,x,y,rx,ry,fill,stroke,width=.55) {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau); coat(c,fill,stroke,width);
  }

  function line(c,x1,y1,x2,y2,color,width) {
    c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); coat(c,null,color,width);
  }

  function koi(c,time,boost) {
    // The hoop stays round. Air draws the fabric straight behind it, and
    // the little split tail continues to flutter in the slipstream.
    const drift=Math.sin(time*4.3), flutter=Math.sin(time*5.8+1.1);
    c.save(); c.rotate(-.10*drift*(1-.65*boost));
    c.scale(.77+.23*boost,.76+.26*boost);
    const tip=1.12*flutter*(1-.3*boost);
    c.beginPath(); c.moveTo(-.2,-2.88);
    c.bezierCurveTo(-3.65,-3.74,-7.27,-2.37,-9.85,-.80+tip*.5);
    c.quadraticCurveTo(-11.70,-.93+tip,-13.32,-2.70+tip);
    c.lineTo(-12.63,.26+tip); c.lineTo(-13.44,2.54+tip);
    c.quadraticCurveTo(-11.57,1.36+tip,-9.74,.85+tip*.5);
    c.bezierCurveTo(-6.58,1.84,-3.50,3.65,-.13,2.78);
    c.closePath(); coat(c,"#e49475",dark,.71);
    c.beginPath(); c.moveTo(-3.95,-2.82);
    c.quadraticCurveTo(-6.80,-2.38,-9.65,-.49+tip*.5);
    c.quadraticCurveTo(-7.10,-.38,-5.45,.77);
    c.quadraticCurveTo(-4.91,-.65,-3.95,-2.82);
    c.closePath(); coat(c,"#578e90");
    c.beginPath(); c.moveTo(-2.67,1.35);
    c.quadraticCurveTo(-6.17,1.07,-9.64,.67+tip*.5);
    c.quadraticCurveTo(-5.35,2.85,-2.54,2.84);
    c.closePath(); coat(c,cream);
    c.beginPath(); c.moveTo(-7.58,-2.02);
    c.quadraticCurveTo(-6.71,-3.24,-5.25,-3.32); c.lineTo(-5.45,-2.60);
    c.closePath(); coat(c,"#c47f67",dark,.35);
    c.beginPath(); c.moveTo(-5.18,-.62); c.quadraticCurveTo(-5.91,.34,-6.42,-.54);
    c.moveTo(-6.64,-.85); c.quadraticCurveTo(-7.16,-.07,-7.68,-.67);
    coat(c,null,cream,.39);
    oval(c,-2.30,-.90,1.06,1.07,cream,dark,.35);
    oval(c,-2.02,-.94,.55,.57,dark);
    oval(c,-.16,-.04,.87,2.84,brass,dark,.54);
    oval(c,-.03,-.06,.40,2.05,"#556962");
    c.restore();
  }

  function flyKoi(c,time,boost) {
    const wave=Math.sin(time*3.3)*(.48-.19*boost);
    const x=-13.45-1.15*boost, y=-8.65+wave;
    line(c,-5.6,-2.05,-8.15,-6.65,dark,1.65);
    line(c,-5.8,-2.7,-8.18,-6.80,brass,.76);
    c.beginPath(); c.moveTo(-8.18,-6.8);
    c.quadraticCurveTo(-10.15,-6.68+wave,x+.18,y-1.85);
    c.moveTo(-8.18,-6.8); c.quadraticCurveTo(-10.59,-6.12+wave,x+.15,y+1.85);
    coat(c,null,"#dfcea9",.43);
    c.save(); c.translate(x,y); koi(c,time,boost); c.restore();
    oval(c,-6.10,-3.00,.91,.91,brass,dark,.41);
  }

  function tip(angle,index,radius) {
    const r=radius*(index%2 ? .944 : 1);
    return {x:Math.cos(angle)*r,y:Math.sin(angle)*r};
  }

  function fan(c,charge) {
    const open=charge*charge*(3-2*charge), radius=12.85+.90*open;
    const left=-2.20-.77*open, spread=.26+1.31*open, panels=fanPanels.length;
    const angle=i=>left+spread*i/panels;
    // Faceted silk between the ribs. Every other panel sits in the fold.
    let a=tip(angle(0),0,radius);
    for (let i=0;i<panels;i++) {
      const b=tip(angle(i+1),i+1,radius);
      c.beginPath(); c.moveTo(a.x*.29,a.y*.29); c.lineTo(a.x,a.y);
      c.lineTo(b.x,b.y); c.lineTo(b.x*.29,b.y*.29); c.closePath();
      coat(c,fanPanels[i],dark,.32);
      line(c,0,0,a.x*.97,a.y*.97,i===0 ? brass : "#c6c7a3",i===0 ? .72 : .29);
      line(c,a.x*.96,a.y*.96,b.x*.96,b.y*.96,"#e8d2a4",.44);
      a=b;
    }
    line(c,0,0,a.x,a.y,brass,.74);
    if (open>.12) {
      c.save(); c.globalAlpha*=Math.min(1,open*1.8);
      let last;
      for (let i=0;i<starDistances.length;i++) {
        const n=i*1.24+.58, d=starDistances[i], theta=angle(n);
        const x=Math.cos(theta)*radius*d, y=Math.sin(theta)*radius*d;
        if (last) line(c,last.x,last.y,x,y,"#e7d2a0",.31);
        oval(c,x,y,i===1 ? .48 : .32,i===1 ? .48 : .32,"#fff0bf");
        last={x,y};
      }
      c.restore();
    }
    oval(c,0,0,1.33,1.33,brass,dark,.6);
    oval(c,0,0,.52,.52,"#71847a");
  }

  function flyFan(c,charge) {
    line(c,-4.80,-1.3,-7.15,-5.12,dark,1.55);
    line(c,-4.89,-1.66,-7.15,-5.12,brass,.68);
    c.save(); c.translate(-7.15,-5.12); fan(c,charge); c.restore();
  }

  function handstamp(c) {
    // Lacquered pear-shaped handle, a brass collar and a flat rubber shoe.
    c.beginPath(); c.moveTo(-.87,1.60); c.lineTo(-.77,-.68);
    c.bezierCurveTo(-.84,-1.65,-2.32,-2.1,-1.95,-3.68);
    c.bezierCurveTo(-1.61,-5.38,1.43,-5.53,1.98,-3.88);
    c.bezierCurveTo(2.49,-2.28,1.02,-1.66,.88,-.64);
    c.lineTo(1.08,1.60); c.closePath(); coat(c,"#c99475",dark,.63);
    c.beginPath(); c.moveTo(-1.18,-3.50); c.quadraticCurveTo(-1.12,-4.26,-.30,-4.37);
    coat(c,null,"#f7d6a6",.49);
    line(c,-1.02,.12,1.04,.12,brass,.66);
    c.beginPath(); c.moveTo(-1.44,1.10); c.lineTo(1.53,1.1); c.lineTo(2.32,2.48);
    c.lineTo(3.09,2.86); c.lineTo(3.15,3.86); c.lineTo(-3.28,3.86);
    c.lineTo(-3.16,2.70); c.lineTo(-2.13,2.36); c.closePath(); coat(c,brass,dark,.56);
    line(c,-3.24,4.02,3.12,4.02,"#aa7478",.91);
  }

  function impression(c) {
    // An interrupted rectangular cancellation stays distinct from round gates.
    c.beginPath(); c.moveTo(-5.6,1.9); c.lineTo(-5.6,-2.88); c.lineTo(-4.62,-3.60);
    c.lineTo(2.51,-3.60); c.lineTo(3.39,-2.78); c.lineTo(3.39,-1.25);
    c.moveTo(3.39,1.75); c.lineTo(3.39,2.78); c.lineTo(2.37,3.45);
    c.lineTo(-4.58,3.45); c.lineTo(-5.55,2.77); coat(c,null,"#daa7b2",.56);
    c.beginPath(); c.moveTo(-.19,-2.21);
    c.bezierCurveTo(-3.64,-2.92,-4.39,1.82,-1.06,2.24);
    c.quadraticCurveTo(.48,2.42,1.18,1.04);
    c.bezierCurveTo(-1.02,1.37,-2.03,-.62,-.19,-2.21);
    c.closePath(); coat(c,"#f0c8bc");
    oval(c,1.57,-1.51,.30,.30,cream);
    c.beginPath(); c.moveTo(2.58,-.01); c.quadraticCurveTo(3.72,-.66,4.92,-.10);
    c.quadraticCurveTo(6.00,.33,7.09,-.32);
    c.moveTo(2.67,.98); c.quadraticCurveTo(3.80,.35,4.98,.90);
    c.quadraticCurveTo(6.04,1.34,7.05,.71); coat(c,null,"#d6aab7",.39);
  }

  function flyStamp(c,age,quiet) {
    const active=Number.isFinite(age) && age>=0 && age<.90;
    const press=active && !quiet ? Math.sin(Math.PI*limit(age/.24)) : 0;
    const x=-12.55-2.2*press, y=5.18+2.22*press;
    line(c,-5.20,2.13,-9.35,3.69,dark,1.65);
    line(c,-5.43,2.03,-9.35,3.55,brass,.7);
    line(c,-9.35,3.69,x-.18,y-1.23,"#a4a98e",.78);
    if (active && age>=.065) {
      const drift=quiet ? 0 : limit((age-.12)/.72);
      c.save(); c.translate(-17.2-4.7*drift,12.40+.70*drift); c.rotate(-.35);
      c.globalAlpha*=quiet ? .79 : Math.min(1,(age-.065)/.08,(.90-age)/.34);
      impression(c); c.restore();
    }
    c.save(); c.translate(x,y); c.rotate(.29+.13*press); handstamp(c); c.restore();
    oval(c,-9.35,3.69,.70,.70,cream,dark,.32);
  }

  function draw(c,id,clock=0,boost=0,charge=0,stampAge=Infinity,quiet=false) {
    if (!Number.isInteger(id) || id<0 || id>2) return;
    c.save(); c.scale(.01,.01); c.lineCap="round"; c.lineJoin="round";
    if (id===0) flyKoi(c,quiet || !Number.isFinite(clock) ? 0 : clock,quiet ? 0 : limit(boost));
    if (id===1) flyFan(c,limit(charge));
    if (id===2) flyStamp(c,stampAge,quiet);
    c.restore();
  }

  function icon(c,id) {
    c.save(); c.scale(.01,.01); c.lineCap="round"; c.lineJoin="round";
    if (id===0) {
      c.translate(11.45,-.15); c.scale(1.77,1.77); koi(c,.12,1);
    } else if (id===1) {
      c.translate(4.75,7.75); c.scale(1.23,1.23); fan(c,1);
    } else if (id===2) {
      c.save(); c.translate(-4.7,3.26); c.rotate(-.13); c.scale(1.17,1.17);
      impression(c); c.restore();
      c.translate(5.4,-2.66); c.rotate(.33); c.scale(1.42,1.42); handstamp(c);
    } else {
      line(c,-7.8,.0,7.8,.0,"#879992",.97);
      oval(c,-7.8,0,1.64,1.64,"#65776f",brass,.53);
      oval(c,7.8,0,1.64,1.64,"#65776f",brass,.53);
    }
    c.restore();
  }

  return {draw,icon};
})();
