"use strict";

class ProbeExhaust {
  constructor() {
    this.motes=Array.from({length:64},()=>({life:0}));
    this.items=Array.from({length:6},()=>({life:0}));
    this.slot=0;
    this.itemSlot=0;
    this.trailId=-1;
    this.palette=null;
    this.rgb=null;
    this.soy=false;
    this.onBeans=null;
    this.onPerfectTrail=null;
    this.lastBeanAt=null;
    this.lastClock=null;
    this.side=1;
    this.launches=0;
    this.phase=null;
    this.burstCount=0;
    this.burstIndex=0;
    this.reset();
  }

  setTrail(trail,state) {
    if (this.trailId===trail.id) return;
    this.trailId=trail.id;
    this.soy=trail.id===4;
    this.palette=trail.colors;
    this.rgb=trail.colors ? trail.colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(",")) : null;
    this.lastBeanAt=null;
    // Equipping from the paused collection must not fire the same launch or gate twice.
    if (state) this.phase=state.phase;
    this.burstCount=0;
    this.burstIndex=0;
    this.nextItem=(state ? state.clock : this.lastClock || 0)+.85;
    this.launches=0;
    this.reset();
  }

  reset() {
    // Viewport changes invalidate the old screen coordinates. The phase and
    // the burst cursor stay put so a resize does not replay a launch.
    for (const mote of this.motes) mote.life=0;
    for (const item of this.items) item.life=0;
    this.previous=null;
    this.clock=null;
    this.carry=0;
  }

  beginPhase(state,quiet) {
    this.phase=state.phase;
    this.burstIndex=0;
    this.burstCount=0;
    this.nextItem=state.clock;
    if (state.phase==="orbit") {
      this.nextItem+=.85;
    } else if (state.phase==="flight") {
      this.launches++;
      this.side=-this.side;
      if (this.trailId>=0) {
        this.burstCount=this.soy ? (this.launches%3===1 ? 3 : 2) : this.trailId===1 ? 2 : 1;
      }
    } else if (state.phase==="transit" && state.shot && state.shot.perfect) {
      this.burstCount=this.soy || this.trailId===1 ? 2 : 1;
    }
    if (quiet) this.burstCount=Math.min(1,this.burstCount);
  }

  releaseItem(state,pose,quiet) {
    if (state.phase!==this.phase) this.beginPhase(state,quiet);
    if (!pose || state.clock<this.nextItem) return;
    const cruise=state.phase==="orbit";
    if (cruise) {
      if (!this.soy || quiet || state.holding) return;
      this.nextItem=state.clock+1.34;
    } else {
      if (this.burstIndex>=this.burstCount || (quiet && this.burstIndex>0)) return;
      this.nextItem=state.clock+.15;
    }

    const item=this.items[this.itemSlot], i=cruise ? 0 : this.burstIndex++;
    this.itemSlot=(this.itemSlot+1)%this.items.length;
    const perfect=state.phase==="transit";
    const side=cruise && state.leg ? -state.leg.dir : this.side*(i%2 ? -1 : 1);
    const dx=Math.cos(pose.angle), dy=Math.sin(pose.angle), size=pose.size;
    const width=this.soy ? Math.min(34,Math.max(24,size*.155)) : Math.min(30,Math.max(18,size*.133));
    const across=side*width*(cruise ? .70 : .34), rear=size*.18+width*.42;
    item.x=pose.x-dx*rear-dy*across; item.y=pose.y-dy*rear+dx*across;
    item.dx=dx; item.dy=dy;
    item.born=state.clock;
    item.life=item.duration=cruise ? .78 : perfect ? .98 : .86;
    item.speed=Math.min(125,size*(cruise ? .27 : .50))*(quiet ? .48 : 1);
    item.sway=quiet ? 0 : side*width*(cruise ? .29 : i%2 ? .93 : .74);
    item.width=width*(quiet ? .83 : cruise ? .84 : i===2 ? .80 : 1);
    item.variant=i%2;
    item.side=side;
    item.perfect=perfect;
    if (!cruise && i===0) {
      if (this.soy && !perfect) {
        this.lastBeanAt=state.clock;
        if (this.onBeans) this.onBeans();
      } else if (perfect && this.onPerfectTrail) this.onPerfectTrail(this.trailId);
    }
  }

  paintItems(c,clock,quiet) {
    for (const item of this.items) {
      if (item.life<=0) continue;
      const age=clock-item.born;
      item.life=item.duration-age;
      if (item.life<=0) continue;
      const t=age/item.duration, hop=Math.sin(Math.PI*t);
      const travel=item.speed*age*(1-.27*t), bend=item.sway*hop;
      const x=item.x-item.dx*travel-item.dy*bend, y=item.y-item.dy*travel+item.dx*bend;
      const appear=Math.min(1,.40+age*6.8);
      const scale=item.width/24*(quiet ? 1 : .90+.10*appear);
      c.save();
      c.globalAlpha*=appear*Math.min(1,item.life/.26);
      c.translate(x,y);
      if (!quiet) c.rotate(item.side*hop*(this.trailId===3 ? .52 : this.trailId===0 ? .35 : .13));
      c.scale(scale,scale);
      TrailArt.draw(c,this.trailId,t,item.perfect,item.variant,quiet);
      c.restore();
    }
  }

  emit(x,y,angle,size,focus,boost,celebrating,tint) {
    const p=this.motes[this.slot];
    this.slot=(this.slot+1)%this.motes.length;
    const dx=Math.cos(angle), dy=Math.sin(angle);
    const across=(this.slot%2 ? 1 : -1)*(focus ? .020 : .033)*size;
    const spread=(Math.random()-.5)*(focus ? .12 : celebrating ? .84 : .47)*size;
    const speed=(.23+Math.random()*.38+boost*.65)*size;
    p.x=x-dx*.144*size-dy*across;
    p.y=y-dy*.144*size+dx*across;
    p.vx=-dx*speed-dy*spread;
    p.vy=-dy*speed+dx*spread;
    p.life=p.lifetime=(focus ? .24 : .32)+Math.random()*.23+boost*.10;
    p.width=.74+Math.random()*(celebrating ? 1.72 : 1.20);
    p.bright=celebrating && this.slot%6===0;
    const base=this.palette;
    p.color=this.soy ? (p.bright || this.slot%5===0 ? "#fff6df" : base[this.slot%2]) :
      p.bright ? "#fff0ce" : focus ? (this.slot%3 ? "#b2ece7" : "#ffe8b5") :
      celebrating && this.slot%3===0 ? tint : base && this.slot%4!==0 ? base[this.slot%2] : this.slot%4===0 ? "#a9e1e3" : this.slot%3 ? "#f7b16e" : "#ffdda1";
  }

  draw(c,state,pose,quiet,tint) {
    if (this.lastClock!==null && state.clock<this.lastClock) {
      this.reset(); this.phase=null; this.launches=0; this.lastBeanAt=null;
    }
    this.lastClock=state.clock;
    const dt=this.clock===null ? 0 : Math.min(.05,state.clock-this.clock);
    this.clock=state.clock;
    const drag=Math.exp(-dt*1.55);
    c.save();
    const opacity=c.globalAlpha;
    c.lineCap="round";
    for (const p of this.motes) {
      if (p.life<=0) continue;
      p.life-=dt;
      if (p.life<=0) continue;
      p.x+=p.vx*dt; p.y+=p.vy*dt;
      p.vx*=drag; p.vy*=drag;
      const remaining=p.life/p.lifetime, age=1-remaining;
      c.globalAlpha=opacity*Math.min(1,age*12)*remaining*(quiet ? .6 : .97);
      c.strokeStyle=p.color;
      c.lineWidth=p.width*(.50+.50*remaining);
      const streak=.017+.017*remaining;
      c.beginPath(); c.moveTo(p.x,p.y);
      c.lineTo(p.x-p.vx*streak,p.y-p.vy*streak); c.stroke();
      if (p.bright && !quiet) {
        const r=(1.2+1.8*Math.sin(Math.PI*age))*remaining;
        c.beginPath(); c.moveTo(p.x-r,p.y); c.lineTo(p.x+r,p.y);
        c.moveTo(p.x,p.y-r); c.lineTo(p.x,p.y+r); c.lineWidth=.82; c.stroke();
      }
    }
    c.restore();
    this.releaseItem(state,pose,quiet);
    this.paintItems(c,state.clock,quiet);

    if (!pose) { this.previous=null; this.carry=0; return; }
    const celebrating=state.phase==="transit" && state.shot && state.shot.perfect && state.elapsed<.65;
    const focus=state.phase==="orbit" && state.holding;
    const boost=state.phase==="flight" ? 1 : celebrating ? .78 : state.phase==="transit" ? .36 : 0;
    // Interpolate the two nozzle positions so refresh rate does not change the trail density.
    const old=this.previous && Math.hypot(this.previous.x-pose.x,this.previous.y-pose.y)<pose.size ? this.previous : pose;
    const sweep=Math.atan2(Math.sin(pose.angle-old.angle),Math.cos(pose.angle-old.angle));
    const rate=quiet ? 7 : focus ? 35 : celebrating ? 76 : 30+boost*35;
    this.carry+=dt*rate;
    const count=Math.floor(this.carry);
    this.carry-=count;
    for (let i=0;i<count;i++) {
      const f=(i+1)/(count+1);
      this.emit(old.x+(pose.x-old.x)*f,old.y+(pose.y-old.y)*f,old.angle+sweep*f,pose.size,
        focus,boost,celebrating,tint);
    }
    this.previous=pose;
  }
}
