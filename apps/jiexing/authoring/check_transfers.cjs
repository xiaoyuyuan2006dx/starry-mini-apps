"use strict";

// Run with node authoring/check_transfers.cjs. The gameplay ZIP has no test dependencies.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const runtime = ["course.js", "chart.js"].map(file =>
  fs.readFileSync(path.join(__dirname, "..", "dist", file), "utf8")
).join("\n");
const {FlightAtlas, RelayChart, ease} = vm.runInNewContext(runtime + "\n;({FlightAtlas,RelayChart,ease})");

// CSS-pixel rectangles measured in Chrome. HUD positions matter on mirrored courses.
const screens = [
  {w:390,h:844,field:[21.83,118.23,368.17,669],title:[21.83,138.23,151.44,224.13],cells:[316.17,138.23,368.17,165.23]},
  {w:1280,h:800,field:[58.88,89.50,1221.13,639],title:[58.88,122.30,270.95,245.28],cells:[1158.13,122.30,1221.13,154.30]},
  {w:320,h:480,field:[17.91,109.69,302.09,354],title:[17.91,119.69,108.64,167.45],cells:[250.09,119.69,302.09,146.69]},
  {w:820,h:1180,field:[37.72,89.50,782.28,1019],title:[37.72,131.5,203.41,241.92],cells:[719.28,131.5,782.28,163.5]}
];

function rectangle([left,top,right,bottom]) {
  return {left,top,right,bottom,width:right-left,height:bottom-top};
}
function chartFor(screen,quiet) {
  return Object.assign(Object.create(RelayChart.prototype), {
    w:screen.w,h:screen.h,b:rectangle(screen.field),views:new WeakMap(),quiet,
    heading:{getBoundingClientRect:()=>rectangle(screen.title)},
    reserves:{getBoundingClientRect:()=>rectangle(screen.cells)}
  });
}
function release(leg,clock,fraction,lane) {
  const windows=FlightAtlas.openings(leg,clock,0);
  const side=lane!=="main", gate=side ? windows.branch : windows;
  const angle=Math.atan2(gate.y,gate.x)-leg.dir*Math.acos((leg.radius+fraction*gate.hit)/Math.hypot(gate.x,gate.y));
  const aimed=FlightAtlas.openings(leg,clock,angle), selected=side ? aimed.branch : aimed;
  assert(selected.aligned && (!leg.fork || aimed.focusLane===(side ? "branch" : "main")));
  const vx=-leg.dir*Math.sin(angle), vy=leg.dir*Math.cos(angle);
  const travel=selected.forward;
  return {x:leg.radius*Math.cos(angle),y:leg.radius*Math.sin(angle),vx,vy,travel,branch:side,
    duration:lane==="echo" ? FlightAtlas.echoBeat.duration : Math.max(.37,Math.min(.90,travel*.217))};
}
function angleDifference(a,b) {
  return Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))*180/Math.PI;
}

function checkBranchLabel(chart,view,leg) {
  for (let clock=0;clock<20;clock+=.34) {
    const g=FlightAtlas.openings(leg,clock,0), b=g.branch, side=chart.screen(view,b.x,b.y);
    const radius=b.hit*1.77*view.s;
    const widthRatio=(b.high-b.low)/(g.high-g.low);
    assert(widthRatio>.63 && widthRatio<.79,"branch release window must stay narrower than the stable route");
    assert(side.x-radius>=chart.b.left && side.x+radius<=chart.b.right);
    assert(side.y-radius>=chart.b.top && side.y+radius<=chart.b.bottom);
    const tag=view.gateLabel;
    if (!tag) continue;
    const main=chart.screen(view,g.x,g.y);
    const pad=leg.echo ? Math.max(23,Math.min(view.s*.43,52)) : leg.charger ? 5 : 0;
    const width=Math.max(tag.zh*3,tag.full ? tag.en*.65*(5+Math.max(2,String(leg.index+1).length)) : 0)+2;
    const x=main.x+tag.dx, left=x-(tag.sx<0 ? width : tag.sx>0 ? 0 : width/2);
    const top=main.y+tag.top, height=tag.full ? tag.zh+tag.en+5 : tag.zh+2;
    const gap=Math.hypot(Math.max(0,left-side.x,side.x-left-width),Math.max(0,top-side.y,side.y-top-height));
    assert(gap>=radius+pad,"main callout overlaps a branch instrument");
  }
}
function branchClearance(chart,screen,route,p,t,context) {
  const m=ease(0,1,t);
  const size=((1-m)*Math.max(110,route.from.s)+m*Math.max(110,route.to.s))*(1+(route.gentle ? 0 : .06)*Math.sin(Math.PI*m));
  const x=p.x+p.dx*size*.135, y=p.y+p.dy*size*.135;
  assert(x>=0 && x<=screen.w && y>=chart.b.top && y<=chart.b.bottom,context+" nose outside the flight chart");
  for (const [left,top,right,bottom] of [screen.title,screen.cells]) {
    assert(x<=left || x>=right || y<=top || y>=bottom,context+" nose under the HUD");
  }
  const worlds=chart.transferWorlds(route,t);
  if (worlds.oldAlpha>.10) {
    assert(Math.hypot(x-worlds.oldX,y-worlds.oldY)>=worlds.oldScale,context+" nose inside departing planet");
  }
  if (worlds.newAlpha>.10) {
    assert(Math.hypot(x-worlds.newX,y-worlds.newY)>=worlds.newScale,context+" nose inside receiving planet");
  }
}

let tested=0, branches=0, largestTurn=0, smallestStep=Infinity;
const indexes=Array.from({length:43},(_,index)=>index).concat([48,52,57,68,80,102]);
for (const screen of screens) for (const quiet of [false,true]) {
  const chart=chartFor(screen,quiet);
  for (const seed of [2799733479,154,81,491,0,4294967295]) {
    for (const index of indexes) {
      const leg=FlightAtlas.makeLeg(seed,index,"endless"), nextLeg=FlightAtlas.makeLeg(seed,index+1,"endless");
      const source=chart.layout(leg), target=chart.layout(nextLeg);
      if (leg.fork && !quiet) checkBranchLabel(chart,source,leg);
      const lanes=leg.echo ? ["main","branch","echo"] : leg.fork ? ["main","branch"] : ["main"];
      for (const lane of lanes) for (const fraction of [-.94,0,.94]) {
        const shot=release(leg,index*2.35,fraction,lane);
        const route=chart.transferCurve({shot,nextLeg,nextGeometry:FlightAtlas.openings(nextLeg,0,0)},source,target);
        const takeoff=chart.screen(source,shot.x+shot.vx*shot.travel,shot.y+shot.vy*shot.travel);
        const landing=chart.screen(target,nextLeg.radius*Math.cos(route.angle),nextLeg.radius*Math.sin(route.angle));
        const context="viewport "+screen.w+(quiet ? " reduced" : "")+" / seed "+seed+" / leg "+(index+1)+" / "+lane+" offset "+fraction;
        let previous=chart.transferPath(route,0);
        assert(Math.hypot(previous.x-takeoff.x,previous.y-takeoff.y)<.00001,context);
        assert(angleDifference(Math.atan2(previous.dy,previous.dx),source.a+Math.atan2(shot.vy,shot.vx))<.001,context);
        for (let frame=1;frame<=90;frame++) {
          const p=chart.transferPath(route,frame/90);
          const lastAngle=Math.atan2(previous.dy,previous.dx), currentAngle=Math.atan2(p.dy,p.dx);
          const step=Math.hypot(p.x-previous.x,p.y-previous.y), turn=angleDifference(lastAngle,currentAngle);
          assert(turn<7 && step>.08,context+" discontinuity at frame "+frame);
          assert(angleDifference(Math.atan2(p.y-previous.y,p.x-previous.x),currentAngle)<7,context+" heading mismatch");
          assert(p.x>=0 && p.x<=screen.w && p.y>=chart.b.top && p.y<=chart.b.bottom,context+" outside the flight chart");
          if (shot.branch) branchClearance(chart,screen,route,p,frame/90,context+" frame "+frame);
          largestTurn=Math.max(largestTurn,turn); smallestStep=Math.min(smallestStep,step);
          previous=p;
        }
        assert(Math.hypot(previous.x-landing.x,previous.y-landing.y)<.00001,context);
        assert(angleDifference(Math.atan2(previous.dy,previous.dx),target.a+route.angle+nextLeg.dir*Math.PI/2)<.001,context);
        tested++;
        if (shot.branch) branches++;
      }
    }
  }
}
console.log(tested+" transfers passed ("+branches+" branch). Peak turn "+largestTurn.toFixed(2)+" degrees/frame, minimum travel "+smallestStep.toFixed(2)+" CSS px/frame at 60 Hz.");
