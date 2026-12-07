"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const formatScore = n => String(n).padStart(5,"0");
  const storeKey = "apsis-relay.flight.v1";
  const maxScore = 3600;
  const focusLead = .36;
  const modes={endless:"无尽航线",classic:"经典八段"};
  const preferences=["trail","hull","rig","muted","mode"];
  const pendingPrefs=new Set();
  let saveUnavailable=false;
  const {visitors,ranks,makeLeg,rankIndex,countBits}=FlightAtlas;
  const natural=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(value) && value>=0 && value<=max ? value : 0;
  const bestField=mode=>mode==="classic" ? "best" : "endlessBest";
  function shortScore(n) {
    if (n<1000000) return formatScore(n);
    if (n>=1e12) return n.toExponential(1);
    return n>=1e8 ? (n/1e8).toFixed(1)+"亿" : (n/1e4).toFixed(1)+"万";
  }
  function readRecord() {
    let raw, data={};
    try { raw=localStorage.getItem(storeKey); } catch (_) { saveUnavailable=true; }
    if (raw) {
      try { data=JSON.parse(raw) || {}; } catch (_) { /* A damaged record starts a fresh log. */ }
    }
    const visitorMask=data.edition===2 ? (1<<visitors.length)-1 : 15;
    const signed=natural(data.signed,visitorMask), seen=natural(data.seen,visitorMask)|signed;
    const duets=natural(data.duets,15)&StarDuets.availableMask(seen);
    const best=natural(data.best,maxScore);
    const farthest=natural(data.farthest), echoMark=farthest>=49 && data.echoMark===true;
    const r={edition:2,duets,best,muted:data.muted===true,endlessBest:natural(data.endlessBest),
      readCards:data.readCards===undefined ? seen : natural(data.readCards,visitorMask)&seen,
      readSeals:data.readSeals===undefined ? signed : natural(data.readSeals,visitorMask)&signed,
      bestChain:Math.max(natural(data.bestChain),best===maxScore ? 8 : 0),
      branchMark:(farthest>=17 && data.branchMark===true) || echoMark,echoMark,
      farthest,seen,signed,bonus:!!(seen&1) && data.bonus===true,
      mode:data.mode==="classic" ? "classic" : "endless"};
    r.trail=StarHangar.canEquip(r,"trail",data.trail) ? data.trail : -1;
    r.hull=StarHangar.canEquip(r,"hull",data.hull) ? data.hull : 0;
    r.rig=StarHangar.canEquip(r,"rig",data.rig) ? data.rig : -1;
    r.inspectedHulls=1|(natural(data.inspectedHulls,255)&StarHangar.hullMask(r));
    r.inspectedRigs=1|(natural(data.inspectedRigs,7)&StarHangar.rigMask(r));
    return r;
  }

  const record = readRecord();
  const audio = new RelaySound(record.muted);
  const chart = new RelayChart($("space"), $("chart"));
  chart.exhaust.onBeans=()=>audio.cue("beans");
  chart.exhaust.onPerfectTrail=id=>audio.trailReply(id);
  const state = {
    index:0,seed:FlightAtlas.seed(),mode:record.mode,leg:null,nextLeg:null,nextGeometry:null,
    arriveTheta:0,transferProgress:0,score:0,cells:3,chain:0,bestChain:0,clears:0,perfects:0,
    startRecord:record[bestField(record.mode)], phase:"orbit", elapsed:0, entry:1, clock:0, orbitTime:0,
    theta:0, holding:false, aimTime:0, started:false, impact:0, shot:null, overlay:null, wasAligned:false,
    grades:Array(8).fill(null), lastMiss:null
  };
  let raf=0, previous=0, input=null, focusReturn=null, uiKey="", slowFrames=0;
  const leg = () => state.leg;
  const routeAt=i=>makeLeg(state.seed,i,state.mode);
  const licenceScore=()=>Math.max(record.best,record.endlessBest);
  const fire=$("fire"), signal=$("signal"), status=$("status"), info=$("instruction");
  const shroud=$("shroud"), dialog=$("dialog"), cockpit=$("cockpit");
  const sector=document.querySelector(".sector");
  let captionLeg=null, latestMail=-1;
  const routeMarks=[];
  for (let i=0;i<8;i++) { const node=document.createElement("i"); $("route").append(node); routeMarks.push(node); }
  document.querySelectorAll(".icon").forEach(canvas => paintIcon(canvas,canvas.dataset.icon,canvas.dataset.icon==="launch" ? "#292a26" : "#e3eae1"));

  function mergeProgress(other) {
    record.best=Math.max(other.best,record.best);
    record.endlessBest=Math.max(other.endlessBest,record.endlessBest);
    record.farthest=Math.max(other.farthest,record.farthest);
    record.seen|=other.seen; record.signed|=other.signed; record.duets|=other.duets; record.bonus=record.bonus||other.bonus;
    record.readCards|=other.readCards; record.readSeals|=other.readSeals;
    record.bestChain=Math.max(record.bestChain,other.bestChain);
    record.branchMark=record.branchMark || other.branchMark; record.echoMark=record.echoMark || other.echoMark;
    record.inspectedHulls|=other.inspectedHulls; record.inspectedRigs|=other.inspectedRigs;
  }
  function saveRecord(pref) {
    if (pref) pendingPrefs.add(pref);
    const other=readRecord();
    mergeProgress(other);
    const saved={...record};
    for (const key of preferences) if (!pendingPrefs.has(key)) saved[key]=other[key];
    try {
      localStorage.setItem(storeKey, JSON.stringify(saved));
      pendingPrefs.clear(); saveUnavailable=false;
    } catch (_) { saveUnavailable=true; }
  }
  function equip(slot,id) {
    if (!StarHangar.canEquip(record,slot,id)) return false;
    record[slot]=id; saveRecord(slot); counters(); return true;
  }
  function soundButton() {
    const el=$("sound"), label=record.muted ? "开启声音" : "静音";
    el.title=label; el.setAttribute("aria-label",label);
    el.setAttribute("aria-pressed",String(record.muted));
    paintIcon(el.firstElementChild,record.muted ? "mute" : "sound",record.muted ? "#ffbc86" : "#e3eae1");
  }
  function unreadMail() {
    return (record.seen & ~record.readCards) | (record.signed & ~record.readSeals);
  }
  function counters() {
    const best=record[bestField(state.mode)], rank=rankIndex(licenceScore()), next=ranks[rank+1];
    $("score").textContent=shortScore(state.score); $("best").textContent=shortScore(best);
    $("best").title=modes[state.mode]+"最高 "+best+" 分";
    $("mode-label").textContent=modes[state.mode]; $("rank-label").textContent=ranks[rank][1];
    $("rank-button").title=ranks[rank][1]+" · "+licenceDescription(licenceScore());
    const progress=next ? (licenceScore()-ranks[rank][0])/(next[0]-ranks[rank][0]) : 1;
    $("rank-fill").style.width=(clamp(progress,0,1)*100)+"%";
    const ready=StarDuets.availableMask(record.seen)&~record.duets;
    const newShips=StarHangar.hullMask(record)&~record.inspectedHulls;
    const newRigs=StarHangar.rigMask(record)&~record.inspectedRigs;
    const newFits=countBits(newShips)+countBits(newRigs), extra=record.bonus ? 1 : 0;
    const unread=countBits(unreadMail());
    $("album-count").textContent=unread ? (unread===1 ? "新信" : unread+"封") : newFits ? "+"+newFits : (countBits(record.seen)+extra)+"/"+(visitors.length+extra);
    const albumButton=$("album-button");
    const updates=[];
    if (unread) updates.push(unread+" 封未读来信");
    if (newFits) updates.push(newFits+" 件新装备");
    if (ready) updates.push(countBits(ready)+" 组搭档可以合奏");
    albumButton.dataset.ready=String(updates.length>0);
    albumButton.title=updates.length ? updates.join("，") : "查看收藏与换装（C）";
    albumButton.setAttribute("aria-label","收藏与换装，"+(updates.length ? albumButton.title : "已收 "+(countBits(record.seen)+extra)+" 张邮卡"));
    chart.hull=record.hull; chart.rig=record.rig;
    chart.exhaust.setTrail(StarHangar.trails[record.trail+1],state);
    const arriving=state.phase==="transit" && state.transferProgress>=.5 && state.nextLeg;
    sectorCaption(arriving || leg());
    [...$("cells").children].forEach((cell,i) => cell.classList.toggle("spent",i>=state.cells));
    $("cells").setAttribute("aria-label","剩余 "+state.cells+" 格回收能量");
  }
  function sectorCaption(shown) {
    captionLeg=shown;
    $("leg").textContent=String(shown.index+1).padStart(2,"0");
    $("leg-total").textContent=state.mode==="classic" ? "/ 08" : "/ ∞";
    $("sector-name").textContent=shown.name; $("sector-en").textContent=shown.en;
    const guest=visitors[shown.contact];
    $("trait").textContent=guest ? "访客 · "+guest.name : shown.trait;
    $("trait").hidden=!$("trait").textContent;
    const block=shown.index-shown.index%8;
    routeMarks.forEach((m,i) => m.className=block+i<state.clears ? "done" : block+i===shown.index ? "here" : "");
    $("route").setAttribute("aria-label",modes[state.mode]+"，已通过 "+state.clears+" 段");
  }
  function buzz(pattern) {
    if (!chart.quiet && navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (_) { /* Haptics are optional. */ }
    }
  }
  function geometry(l=leg(),time=state.orbitTime,theta=state.theta) {
    return FlightAtlas.openings(l,time,theta);
  }
  function shipPosition() {
    const l=leg();
    if (state.phase==="orbit") {
      const u=Math.cos(state.theta), v=Math.sin(state.theta);
      return {x:l.radius*u,y:l.radius*v,vx:-v*l.dir,vy:u*l.dir};
    }
    if (state.phase==="flight") {
      const f=state.shot, t=clamp(state.elapsed/f.duration,0,1);
      return {x:f.x+f.vx*t*f.travel,y:f.y+f.vy*t*f.travel,vx:f.vx,vy:f.vy};
    }
    return null;
  }
  function retryHint(miss) {
    if (miss.behind) return "菱形是上次离轨点，绕到橙弧再发射。";
    return miss.offset<0 ? "菱形是上次离轨点，这次稍晚松手。" : "菱形是上次离轨点，这次稍早松手。";
  }
  function instrument(g) {
    let title, hint, tone, action;
    const orbit=state.phase==="orbit";
    const side=!!g.branch && g.focusLane==="branch", aim=side ? g.branch : g;
    const learning=!record.best && !record.endlessBest;
    const miss=state.lastMiss, retry=miss && (learning ? "按住瞄准，等小船进入轨道上的橙弧再松手。" :
      miss.branch && !miss.behind ? "空心菱形是上次离轨点，在青弧"+(miss.offset<0 ? "稍晚" : "稍早")+"松手。" : retryHint(miss));
    const echo=state.phase==="flight" && state.shot.echoEligible;
    const flightFraction=echo ? state.elapsed/state.shot.duration : 0;
    const echoAvailable=echo && !state.shot.echoTried && flightFraction<=FlightAtlas.echoBeat.to;
    const inBeat=echoAvailable && echoWindow(flightFraction);
    if (orbit) {
      if (state.holding) action=aim.aligned ? "现在松手" : "保持按住";
      else action=aim.aligned ? "立即弹射" : learning ? "按住瞄准" : "弹射";
      if (side && aim.aligned) {
        title=aim.perfect ? "支线环心" : "支线窗口";
        hint=leg().charger ? (state.holding && state.charge>=1 ? "蓄能已满，松手可获支线与蓄能分。" : "青弧已对齐，提前按住可蓄能。") :
          "沿青弧发射，菱门另加 "+leg().branchBonus+" 分。";
      } else if (g.perfect) {
        title="对准环心"; hint=state.holding ? "松手即可命中环心。" : "此刻弹射可命中环心。";
      } else if (g.aligned) {
        title="窗口开启"; hint=state.holding ? "现在松手可穿环，内侧短弧对应环心。" : "此刻可穿环，内侧短弧对应环心。";
      } else {
        title=state.holding ? (aim.gap<focusLead ? "慢行瞄准" : "循轨待发") : "轨道巡航";
        if (retry && !state.holding) hint=retry;
        else if (leg().echo) hint="蓄满后过青门，离轨再点一次合拍。";
        else if (leg().charger) hint=state.holding && state.charge>=1 ? "蓄能已满，在青色弧段松手。" : "按住蓄能，满格走青门另加 120 分。";
        else if (leg().magnetic) hint="青门随磁场摆动，跟着青弧松手。";
        else if (leg().fork) hint="橙弧走稳门，青弧走加分菱门。";
        else if (state.holding) hint=g.gap<focusLead ? "小船正在减速，进入橙弧就松手。" : "保持按住，小船接近橙弧会自动减速。";
        else if (leg().contact>=0) hint=visitors[leg().contact].greeting;
        else hint=learning ? "按住瞄准，等小船进入轨道上的橙弧再松手。" : "小船进入橙弧时弹射，穿过跃迁环。";
      }
      tone=side ? "cool" : g.aligned ? "warm" : "cool";
    } else if (echo) {
      const shot=state.shot;
      title=shot.echoTried ? (shot.echoHit ? "回响合拍" : "拍点已错开") : inBeat ? "回响拍点" : echoAvailable ? "回响飞行" : "回响收束";
      hint=shot.echoTried ? (shot.echoHit ? "回响另加 240 分，继续穿环。" : "青门照常计分。") :
        inBeat ? "现在再点弹射键或星图。" : echoAvailable ? "光圈缩进双刻线时，再点一次。" : "拍点已过，菱门照常计分。";
      tone=inBeat || shot.echoHit ? "warm" : "cool"; action=shot.echoTried ? "已回拍" : echoAvailable ? "回拍" : "穿环中";
    } else if (state.phase==="flight") {
      title="探针离轨"; hint="沿发射瞬间的切线飞行。"; tone="warm"; action="飞行中";
    } else if (state.phase==="recall") {
      title=state.cells ? "探针回收" : "回收余量耗尽";
      hint=state.cells ? retry : "本次航行即将结算。";
      tone="soft"; action="回收中";
    } else {
      title="跃迁完成"; hint=state.shot && state.shot.bonus ? "菱门额外得 "+state.shot.bonus+" 分，已计入本段。" :
        state.nextLeg ? "正在进入"+state.nextLeg.name+"。" : "八段航线已全部点亮。";
      tone="warm"; action="跃迁中";
    }
    const key=title+hint+action;
    if (uiKey===key) return;
    uiKey=key;
    status.textContent=title; info.textContent=hint; signal.dataset.tone=tone;
    $("fire-label").textContent=action;
    fire.classList.toggle("aligned",(orbit && aim.aligned) || inBeat);
    fire.classList.toggle("active",orbit && state.holding);
    fire.classList.toggle("in-flight",!orbit && !echoAvailable);
    fire.setAttribute("aria-disabled",String(!orbit && !echoAvailable));
    fire.setAttribute("aria-label",echoAvailable ? "回拍，光圈缩入双刻线时再点一次" :
      orbit && !state.holding && !aim.aligned ? "弹射，按住瞄准，等小船进入弧段再松手" : action);
  }
  function notice(kicker,title,points,detail="",stamp=-1) {
    const art=$("notice-stamp");
    art.hidden=stamp<0; $("notice").classList.toggle("mail-arrival",stamp>=0);
    if (stamp>=0) art.src="./art/"+visitors[stamp].file+".webp";
    const sender=stamp>=0 ? visitors[stamp].name+" 来信" : "";
    $("notice-kicker").textContent=sender || kicker; $("notice-title").textContent=title; $("notice-points").textContent=points;
    $("notice-detail").textContent=detail;
    $("notice").hidden=false;
    $("announce").textContent=[sender,title,points,detail].filter(Boolean).join("，");
  }
  function clearInput() {
    const prev=input;
    input=null; state.holding=false; state.aimTime=0;
    if (prev && prev.target && prev.target.hasPointerCapture && prev.target.hasPointerCapture(prev.id)) {
      try { prev.target.releasePointerCapture(prev.id); } catch (_) {}
    }
  }
  function setLeg(current) {
    state.leg=current; state.index=current.index;
    state.nextLeg=state.mode==="classic" && current.index===7 ? null : routeAt(current.index+1);
    if (state.nextLeg) {
      const next=state.nextLeg;
      state.arriveTheta=geometry(next,0,0).ideal-next.dir*next.approach;
      state.nextGeometry=geometry(next,0,state.arriveTheta);
    } else {
      state.arriveTheta=0; state.nextGeometry=null;
    }
    chart.preloadLeg(current);
  }
  function setOrbit(newSector,arrivalAngle) {
    clearInput();
    state.phase="orbit"; state.elapsed=0; state.shot=null; state.wasAligned=false; state.charge=0;
    if (newSector) {
      state.orbitTime=0; state.lastMiss=null; state.entry=1;
    }
    state.transferProgress=0;
    state.theta=arrivalAngle===undefined ? geometry().ideal-leg().dir*leg().approach : arrivalAngle;
    chart.sparks.length=0; $("notice").hidden=true; uiKey="";
    counters(); instrument(geometry());
  }
  function engage(id,target,waitForTouchRelease=false) {
    if (input || state.overlay || document.hidden) return false;
    const shot=state.shot;
    if (state.phase==="flight" && shot.echoEligible && !shot.echoTried && state.elapsed/shot.duration<=FlightAtlas.echoBeat.to) {
      input={id,target,echoShot:shot,onBeat:echoWindow(state.elapsed/shot.duration)};
      return true;
    }
    if (state.phase!=="orbit") return false;
    input={id,target}; state.holding=true; state.aimTime=0; state.charge=0; state.started=true;
    // Build the silent graph during the first hold. Touch browsers can start it on release.
    if (waitForTouchRelease && !audio.unlocked && !audio.ctx && !audio.muted) audio.create();
    if (!waitForTouchRelease || audio.unlocked) audio.wake();
    instrument(geometry()); return true;
  }
  function echoWindow(progress) { return progress>=FlightAtlas.echoBeat.from && progress<=FlightAtlas.echoBeat.to; }
  function release(id) {
    if (!input || input.id!==id) return;
    const press=input;
    clearInput();
    if (press.echoShot) {
      if (!document.hidden && !state.overlay && state.phase==="flight" && state.shot===press.echoShot) {
        state.shot.echoTried=true; state.shot.echoHit=press.onBeat;
        if (press.onBeat) { state.shot.bonus+=240; buzz(10); }
        instrument(geometry());
      }
      return;
    }
    if (state.overlay || state.phase!=="orbit" || document.hidden) return;
    audio.wake();
    const g=geometry(), p=shipPosition(), l=leg();
    const branch=g.focusLane==="branch", aim=branch ? g.branch : g;
    const travel=aim.aligned ? aim.forward : clamp(aim.forward+.45,1.55,3.86);
    const charged=branch && l.charger && state.charge>=1;
    const echoEligible=aim.aligned && charged && l.echo;
    const duration=echoEligible ? FlightAtlas.echoBeat.duration : clamp(travel*.217,.37,.90);
    state.shot={...p,theta:state.theta,travel,duration,branch,charged,echoEligible,echoTried:false,echoHit:false,
      bonus:branch && aim.aligned ? l.branchBonus+(charged ? 120 : 0) : 0,
      hit:aim.aligned,perfect:aim.perfect,offset:aim.offset,behind:aim.forward<=0};
    if (aim.aligned && state.nextLeg) chart.preloadLeg(state.nextLeg);
    state.phase="flight"; state.elapsed=0; state.impact=.21;
    chart.burst(p.x,p.y,false,-p.vx,-p.vy);
    audio.cue("launch"); buzz(8); instrument(g);
  }
  function planInsertion() {
    const next=state.nextLeg;
    if (!next || !state.shot || !chart.b || !chart.b.height) return;
    const route=chart.transferCurve(state,chart.layout(leg()),chart.layout(next));
    state.arriveTheta=route.angle;
    state.nextGeometry=geometry(next,0,route.angle);
  }

  function arrive() {
    const shot=state.shot, p=shipPosition(), g=geometry();
    state.elapsed=0;
    if (shot.hit) {
      state.phase="transit"; state.transferProgress=0; state.clears++;
      planInsertion();
      state.grades[state.index%8]={index:state.index,grade:shot.perfect ? "perfect" : "pass"};
      if (shot.perfect) state.perfects++;
      state.chain=shot.perfect ? state.chain+1 : 0;
      state.bestChain=Math.max(state.bestChain,state.chain);
      const gain=(shot.perfect ? 240+(state.chain-1)*60 : 120)+shot.bonus;
      state.score+=gain;
      const field=bestField(state.mode), oldRank=rankIndex(licenceScore()), contact=leg().contact;
      const oldHulls=StarHangar.hullMask(record), oldRigs=StarHangar.rigMask(record);
      record.bestChain=Math.max(record.bestChain,state.chain);
      if (shot.branch) record.branchMark=true;
      if (shot.echoHit) record.echoMark=true;
      record[field]=Math.max(record[field],state.score);
      if (state.mode==="endless") record.farthest=Math.max(record.farthest,state.clears);
      let detail="", stamp=-1;
      if (contact>=0) {
        const visitor=visitors[contact], bit=1<<contact;
        const firstCard=!(record.seen&bit), firstSeal=shot.perfect && !(record.signed&bit);
        record.seen|=bit;
        if (shot.perfect) record.signed|=bit;
        detail=(firstSeal ? "签名入册" : firstCard ? "新邮卡" : visitor.name)+" · "+(shot.perfect ? visitor.signed : visitor.reply);
        if (firstCard || firstSeal) { stamp=contact; latestMail=contact; }
        const duo=StarDuets.discs[StarDuets.duoOf(contact)];
        if (firstCard && StarDuets.available(record.seen,duo))
          detail=(firstSeal ? "签名邮卡" : "收到来信")+" · 《"+duo.title+"》可以合奏了";
      }
      saveRecord();
      const newHulls=StarHangar.hullMask(record)&~oldHulls;
      if (newHulls) {
        if (stamp>=0 && !detail.includes("合奏")) detail=shot.perfect ? "签名邮卡" : "收到来信";
        const message=countBits(newHulls)>1 ? "两艘新船入坞" : StarHangar.hullReward(newHulls)+"入坞";
        detail+=(detail ? " · " : "")+message;
      }
      const newRigs=StarHangar.rigMask(record)&~oldRigs;
      if (newRigs && !newHulls)
        detail+=(detail ? " · " : "")+(newRigs&4 ? "月相邮戳" : "星图折扇")+"入坞";
      const newRank=rankIndex(licenceScore());
      if (newRank>oldRank) detail+=(detail ? " · " : "")+"晋级"+ranks[newRank][1];
      const result=shot.branch ? (shot.echoHit ? "回响共振" : shot.charged ? "蓄能过门" : shot.perfect ? "菱门环心" : "菱门穿越") :
        shot.perfect ? (state.chain>1 ? "环心连击 ×"+state.chain : "正中环心") : "穿环成功";
      notice(shot.branch ? "SIDE RELAY" : shot.perfect ? "PRECISION" : "TRANSFER",result,"+"+gain,detail,stamp);
      chart.burst(p.x,p.y,true,shot.vx,shot.vy); state.impact=shot.perfect ? .67 : .47;
      audio.setFlight(state.index,state.chain,state.holding);
      audio.cue(contact>=0 ? "visitor"+contact : shot.branch ? "branch" : !state.nextLeg ? "finish" : shot.perfect ? "perfect" : "pass");
      buzz(shot.perfect ? [13,24,16] : 15);
    } else {
      state.phase="recall"; state.cells--; state.chain=0; state.impact=.34;
      state.lastMiss={theta:shot.theta,offset:shot.offset,behind:shot.behind,branch:shot.branch};
      const result=shot.behind ? "方向背离" : shot.offset<0 ? "出手偏早" : "出手偏晚";
      notice("RECALL",result,"余量 "+state.cells+"/3");
      chart.burst(p.x,p.y,false,shot.vx,shot.vy); audio.cue("miss"); buzz(18);
    }
    counters(); instrument(g);
  }
  function restart(sameRoute,event) {
    mergeProgress(readRecord());
    if (!sameRoute) state.seed=FlightAtlas.seed();
    state.grades.fill(null);
    Object.assign(state,{score:0,clears:0,cells:3,chain:0,bestChain:0,perfects:0,
      startRecord:record[bestField(state.mode)],clock:0,impact:0,started:true});
    setLeg(routeAt(0));
    setOrbit(true); closeDialog(event);
  }

  function draw(g=geometry()) {
    if (state.phase==="transit" && state.nextLeg) {
      const progress=state.transferProgress, incoming=progress>=.5;
      const caption=incoming ? state.nextLeg : leg();
      if (caption!==captionLeg) sectorCaption(caption);
      const amount=clamp(Math.abs(progress-.5)*3.7,0,1);
      const visible=amount*amount*(3-2*amount);
      sector.style.opacity=String(visible);
    } else if (sector.style.opacity) sector.style.removeProperty("opacity");
    chart.render(state,leg(),g,shipPosition()); instrument(g);
  }
  function frame(time) {
    raf=0;
    if (document.hidden || state.overlay) { previous=0; return; }
    const realDt=previous ? (time-previous)/1000 : 0;
    const dt=clamp(realDt,0,.045);
    previous=time;
    if (realDt>.028 && realDt<.11) slowFrames++;
    else slowFrames=Math.max(0,slowFrames-1);
    if (slowFrames>38 && chart.ratio>1.1) {
      chart.rasterLimit=Math.max(1,chart.ratio*.80);
      if (chart.resize() && state.phase==="transit") planInsertion();
      slowFrames=0;
    }
    state.clock+=dt; state.elapsed+=dt; state.entry+=dt;
    state.impact=Math.max(0,state.impact-dt*1.6);
    chart.dustStep(dt);
    let nextGeometry;
    if (state.phase==="orbit") {
      let motion=dt;
      if (state.holding) {
        state.aimTime+=dt;
        const current=geometry(), gap=current.branch ? Math.min(current.gap,current.branch.gap) : current.gap;
        const t=clamp(gap/focusLead,0,1);
        motion*=.245+.755*t*t*(3-2*t);
        if (leg().charger) state.charge=Math.min(1,state.charge+dt/.52);
      }
      const l=leg(), tide=1+l.tide*Math.sin(l.offset+state.orbitTime*l.rate*1.29);
      state.theta=(state.theta+l.dir*l.speed*tide*motion)%TAU;
      state.orbitTime+=motion;
      nextGeometry=geometry();
      const aligned=nextGeometry.aligned || !!(nextGeometry.branch && nextGeometry.branch.aligned);
      if (aligned && !state.wasAligned && state.holding) audio.cue("aim");
      state.wasAligned=aligned;
    } else if (state.phase==="flight" && state.elapsed>=state.shot.duration) {
      // Allow the release half of an on-time tap to arrive just after gate contact.
      if (!input || input.echoShot!==state.shot || state.elapsed>=state.shot.duration+.15) arrive();
    }
    else if (state.phase==="transit") {
      if (state.elapsed<transferSeconds) state.transferProgress=state.elapsed/transferSeconds;
      else if (state.nextLeg) {
        const arrival=state.arriveTheta, carry=state.elapsed-transferSeconds, next=state.nextLeg;
        setLeg(next); setOrbit(true,arrival);
        state.elapsed=carry; state.orbitTime=carry;
        state.theta+=carry*next.dir*next.speed*(1+next.tide*Math.sin(next.offset));
        nextGeometry=geometry();
      } else { state.phase="complete"; draw(); openDialog("result"); return; }
    } else if (state.phase==="recall" && state.elapsed>=.96) {
      if (!state.cells) { openDialog("result"); return; }
      setOrbit(false);
    }
    audio.setFlight(state.index,state.chain,state.holding);
    audio.tick(); draw(nextGeometry); raf=requestAnimationFrame(frame);
  }
  function startLoop() {
    if (!raf && !document.hidden && !state.overlay) { previous=0; raf=requestAnimationFrame(frame); }
  }
  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    previous=0; raf=0;
  }
  function restoreFocus(el) {
    try { el.focus({preventScroll:true}); } catch (_) { el.focus(); }
  }
  function addAction(parent,text,primary,fn) {
    const button=document.createElement("button");
    button.type="button"; button.className=primary ? "primary" : "secondary";
    button.textContent=text; button.addEventListener("click",fn); parent.append(button);
  }
  function flightLog() {
    const labels={perfect:"环心",pass:"穿环",unreached:"未达"};
    const log=document.createElement("div"), legend=document.createElement("div"), steps=document.createElement("ol");
    log.className="run-log"; legend.className="run-legend"; steps.className="run-legs";
    const start=state.mode==="classic" ? 0 : Math.max(0,state.index-7);
    steps.setAttribute("aria-label","第 "+(start+1)+" 至 "+(start+8)+" 段航迹");
    function symbol() {
      const icon=document.createElement("i");
      icon.className="run-symbol"; icon.setAttribute("aria-hidden","true");
      return icon;
    }
    for (const grade of Object.keys(labels)) {
      const item=document.createElement("span");
      item.dataset.grade=grade; item.append(symbol(),labels[grade]); legend.append(item);
    }
    for (let i=start;i<start+8;i++) {
      const recent=state.grades[i%8],grade=recent && recent.index===i ? recent.grade : "unreached";
      const step=document.createElement("li"), number=document.createElement("span");
      number.className="run-number"; number.textContent=String(i+1).padStart(2,"0");
      step.className="run-step"; step.dataset.grade=grade;
      step.setAttribute("aria-label","第 "+(i+1)+" 段，"+routeAt(i).name+"，"+labels[grade]);
      step.append(symbol(),number); steps.append(step);
    }
    log.append(legend,steps); return log;
  }
  const dialogHistory=[];
  let cardIndex=-1, dialogMotion=null, albumPage="cards", stopDuet=null, stopFit=null, resumeMusic=false;
  const fitSelection={slot:"hull",id:record.hull};
  function element(tag,cls,text) {
    const node=document.createElement(tag);
    if (cls) node.className=cls;
    if (text!==undefined) node.textContent=text;
    return node;
  }
  function imageFor(visitor,cls) {
    const image=element("img",cls);
    image.src="./art/"+visitor.file+".webp"; image.alt=""; image.decoding="async";
    return image;
  }
  function cardState(i) {
    return record.signed&(1<<i) ? "signed" : record.seen&(1<<i) ? "seen" : "locked";
  }
  function licenceDescription(score) {
    const id=rankIndex(score), next=ranks[id+1];
    return next ? "距"+next[1]+"还差 "+(next[0]-score)+" 分。" : "已取得最高七级执照。";
  }
  function modeOptions(content) {
    content.append(element("p","","切换模式将从第一段重新启航。两种模式分别记录最高分。"));
    const options=element("div","mode-options");
    for (const mode of Object.keys(modes)) {
      const button=element("button","mode-option");
      const active=mode===state.mode;
      button.type="button"; button.dataset.mode=mode; button.dataset.current=String(active);
      button.setAttribute("aria-pressed",String(active));
      button.append(element("strong","",modes[mode]),element("small","",mode==="classic"
        ? "穿过八段抵达白昼彼岸，满分 3600。" : "持续向前，深空会出现呼吸环与潮汐变速。"));
      button.append(element("small","mode-record","最高 "+record[bestField(mode)]+" 分"+(mode==="endless" ? " · 最远穿过 "+record.farthest+" 段" : "")));
      button.addEventListener("click",ev=>{
        if (active) { backDialog(ev); return; }
        record.mode=mode; state.mode=mode; saveRecord("mode"); restart(false,ev);
      });
      options.append(button);
    }
    content.append(options);
  }
  function rankTable(content) {
    const score=licenceScore(), current=rankIndex(score);
    content.append(element("p","","以两种模式中最高的单局成绩授级。当前 "+score+" 分，"+licenceDescription(score)));
    const list=element("ol","rank-list");
    ranks.forEach(([threshold,name],i)=>{
      const row=element("li");
      row.dataset.level=String(i+1); row.dataset.state=i===current ? "current" : i<current ? "earned" : "locked";
      if (i===current) row.setAttribute("aria-current","step");
      row.append(element("span","rank-number",String(i+1).padStart(2,"0")),element("strong","",name),element("small","",threshold+" 分"));
      list.append(row);
    });
    content.append(list);
  }
  function arrivalHint(i) {
    let next=state.index+(state.phase==="transit" || state.phase==="complete" ? 1 : 0);
    const end=state.mode==="classic" ? 8 : next+40;
    while (next<end && routeAt(next).contact!==i) next++;
    return next<end ? "第 "+(next+1)+" 段来信" : "无尽航线可遇见";
  }
  function openCollection(event) {
    if (unreadMail()) albumPage="cards";
    openDialog("album",event);
  }
  function album(content) {
    const tabs=element("div","album-tabs"), page=element("div","album-page");
    tabs.setAttribute("role","group"); tabs.setAttribute("aria-label","收藏分栏");
    function select(key) {
      if (stopFit) { stopFit(); stopFit=null; audio.sleep(); }
      albumPage=key;
      for (const tab of tabs.children) tab.setAttribute("aria-pressed",String(tab.dataset.page===key));
      page.replaceChildren();
      if (key==="hangar") {
        const opened=StarHangar.hullMask(record), rigs=StarHangar.rigMask(record);
        if (record.inspectedHulls!==opened || record.inspectedRigs!==rigs) {
          record.inspectedHulls=opened; record.inspectedRigs=rigs; saveRecord(); counters();
        }
        tabs.querySelector('[data-page="hangar"]').classList.remove("duets-ready");
        stopFit=StarHangar.render(page,record,fitSelection,{
          equip,reduced:()=>chart.quiet,ignite:id=>audio.engineTest(id),quiet:()=>audio.sleep()
        });
        return;
      }
      if (key==="duets") {
        StarDuets.index(page,record,(id,ev)=>openDialog("duet",ev,id));
        return;
      }
      page.append(element("p","album-explainer","穿环收信，命中环心可获签名。已签名 "+countBits(record.signed)+" / "+visitors.length+" 张。"));
      StarGalley.album(page,record,ev=>openDialog("galley",ev));
      const grid=element("div","album-grid"), unread=unreadMail();
      const order=visitors.map((_,i)=>i);
      function mailPriority(i) {
        if (unread & (1<<i)) return i===latestMail ? 0 : 1;
        return record.seen & (1<<i) ? 2 : 3;
      }
      order.sort((a,b)=>mailPriority(a)-mailPriority(b) || a-b);
      for (const i of order) {
        const visitor=visitors[i], bit=1<<i;
        const button=element("button","album-card"), status=cardState(i);
        button.type="button"; button.dataset.visitor=String(i); button.dataset.state=status;
        let caption=status==="signed" ? "已签名" : status==="seen" ? "已收信" : "等待来信";
        if (unread & bit) {
          button.dataset.unread="true";
          caption=record.signed & bit ? "新签名" : "新来信";
        }
        button.append(imageFor(visitor,"card-art"),element("strong","",visitor.name),
          element("small","",caption));
        button.addEventListener("click",ev=>openDialog("card",ev,i)); grid.append(button);
      }
      page.append(grid);
    }
    const extra=record.bonus ? 1 : 0;
    for (const [key,name,count,total] of [["cards","邮卡",countBits(record.seen)+extra,visitors.length+extra],
                                           ["duets","唱片",countBits(record.duets),StarDuets.discs.length],
                                           ["hangar","换装",StarHangar.ownedCount(record),StarHangar.total]]) {
      const tab=element("button","album-tab",name);
      tab.type="button"; tab.dataset.page=key;
      if (key==="cards" && unreadMail()) tab.classList.add("duets-ready");
      if (key==="duets" && (StarDuets.availableMask(record.seen)&~record.duets)) tab.classList.add("duets-ready");
      if (key==="hangar" && ((StarHangar.hullMask(record)&~record.inspectedHulls) || (StarHangar.rigMask(record)&~record.inspectedRigs))) tab.classList.add("duets-ready");
      tab.append(element("span","",count+" / "+total));
      tab.addEventListener("click",()=>select(key)); tabs.append(tab);
    }
    content.append(tabs,page); select(albumPage);
  }
  function postcard(content,i) {
    const visitor=visitors[i], status=cardState(i), body=element("div","postcard-detail");
    const bit=1<<i;
    if (unreadMail() & bit) {
      record.readCards|=bit; record.readSeals|=record.signed & bit;
      saveRecord(); counters();
    }
    body.dataset.state=status; body.dataset.visitor=String(i);
    body.append(imageFor(visitor,"postcard-art"));
    if (status==="locked") {
      body.append(element("p","postcard-message",visitor.role+" · "+arrivalHint(i)+"。"));
      body.append(element("p","postcard-seal","普通穿环可收取邮卡，环心命中可同时签名。"));
    } else {
      body.append(element("p","postcard-message",visitor.greeting+" "+visitor.reply));
      body.append(element("p","postcard-seal",status==="signed" ? visitor.seal+" · "+visitor.signed : "再次与访客相遇时，命中环心可补签。"));
    }
    if (status!=="locked") {
      const strip=element("div","postcard-tools");
      const listen=element("button","listen-side","听星站回信");
      listen.type="button"; listen.addEventListener("click",()=>audio.postcard(i,"preview"));
      const duo=StarDuets.duoOf(i);
      const connect=element("button","station-pair","搭档唱片 · "+StarDuets.discs[duo].title);
      connect.type="button"; connect.addEventListener("click",ev=>openDialog("duet",ev,duo));
      strip.append(listen,connect); body.append(strip);
    }
    if (i===0) body.append(element("small","art-credit","奶氏家族 00 · 奶蛙官网原图"));
    content.append(body);
    if (i===0 && status!=="locked") StarGalley.invite(content,()=>openDialog("galley"));
  }
  function openDialog(kind,event,visitor=-1) {
    if (kind==="galley" && !(record.seen&1)) return;
    if (!state.overlay) {
      clearInput(); stopLoop(); dialogHistory.length=0;
      resumeMusic=audio.active;
      if (kind==="result" && !document.hidden) audio.ringOut();
      else audio.sleep();
      focusReturn=event && event.currentTarget && cockpit.contains(event.currentTarget) ? event.currentTarget : document.activeElement;
    } else {
      if (state.overlay===kind && visitor===cardIndex) return;
      if (state.overlay==="result") audio.sleep();
      const found=dialogHistory.findIndex(view=>view.kind===kind && view.visitor===visitor);
      if (found>=0) dialogHistory.splice(found);
      else dialogHistory.push({kind:state.overlay,visitor:cardIndex});
    }
    renderDialog(kind,visitor);
  }
  function backDialog(event) {
    const previousView=dialogHistory.pop();
    if (previousView) renderDialog(previousView.kind,previousView.visitor);
    else closeDialog(event);
  }
  function leaveRecording() {
    if (stopDuet) { stopDuet(); stopDuet=null; }
    if (stopFit) { stopFit(); stopFit=null; audio.sleep(); }
    if (["card","duet","galley"].includes(state.overlay)) audio.sleep();
  }
  function renderDialog(kind,visitor) {
    leaveRecording();
    state.overlay=kind; cardIndex=visitor; dialog.dataset.view=kind;
    const content=$("dialog-content"), actions=$("dialog-actions");
    content.textContent=""; actions.textContent="";
    function header(en,zh) { $("dialog-kicker").textContent=en; $("dialog-title").textContent=zh; }
    const titles={album:"收藏",rank:"执照",mode:"模式",result:"航行记录",pause:"暂停页",card:"邮卡",duet:"唱片",galley:"小灶"};
    const previousView=dialogHistory[dialogHistory.length-1];
    const back=previousView ? "返回"+(titles[previousView.kind] || "上一页") : "回到航线";
    if (kind==="mode") {
      header("FLIGHT MODE","选择航线"); modeOptions(content);
      addAction(actions,back,true,backDialog);
    } else if (kind==="rank") {
      header("PILOT LICENCE","驾驶执照"); rankTable(content);
      addAction(actions,back,true,backDialog);
      if (!previousView || previousView.kind!=="album") addAction(actions,"查看收藏",false,openCollection);
    } else if (kind==="album") {
      header("FLIGHT COLLECTION","我的收藏"); album(content);
      addAction(actions,back,true,backDialog);
    } else if (kind==="card") {
      header("POSTCARD",visitors[visitor].name); postcard(content,visitor);
      addAction(actions,back,true,backDialog);
    } else if (kind==="duet") {
      header("RADIO DUET",StarDuets.discs[visitor].title);
      stopDuet=StarDuets.render(content,visitor,{
        record,hint:arrivalHint,openCard:(n,e)=>openDialog("card",e,n),
        sound:(id,kind,step)=>audio.postcard(id,kind,step),quiet:()=>audio.sleep(),
        collect:id=>{
          const old=StarHangar.hullMask(record);
          record.duets|=1<<id; saveRecord(); counters(); buzz([8,27,14]);
          return StarHangar.hullReward(StarHangar.hullMask(record)&~old);
        },
        equip:id=>equip("trail",id) && id>=0
      });
      addAction(actions,back,true,backDialog);
    } else if (kind==="galley") {
      header("FAMILY GALLEY","奶蛙家的小灶");
      StarGalley.render(content,record.bonus,{
        unlock:()=>{
          const old=StarHangar.hullMask(record);
          record.bonus=true; saveRecord(); counters(); buzz([9,28,12]);
          return StarHangar.hullReward(StarHangar.hullMask(record)&~old);
        },
        sound:count=>audio.stir(count),selected:()=>record.trail===StarHangar.soy,
        equip:()=>equip("trail",record.trail===StarHangar.soy ? -1 : StarHangar.soy),
        onBoard:()=>record.hull===StarHangar.soyHull,board:()=>equip("hull",StarHangar.soyHull),
        dock:ev=>{ albumPage="hangar"; fitSelection.slot="hull"; fitSelection.id=StarHangar.soyHull; openDialog("album",ev); }
      });
      addAction(actions,back,true,backDialog);
    } else if (kind==="help") {
      header("FLIGHT MANUAL","飞行手册");
      content.innerHTML='<canvas class="manual-map" aria-hidden="true"></canvas><ol class="steps"><li><strong>看橙色弧段。</strong> 在橙弧内发射就能穿环，内侧的浅色短弧对应环心。漂移中的环会在发射时定住。</li><li><strong>沿切线弹射。</strong> 点按星图或弹射键即可出发。按住瞄准，接近橙弧时会自动减速，松手发射。键盘可用空格。</li><li><strong>挑战连击。</strong> 穿环得 120 分，环心得 240 分，连续命中环心每次多得 60 分。偏航三次结束航行。</li><li><strong>深空菱门。</strong> 无尽第 17 段起可选青色窄门赚额外分。第 25 段起菱门磁摆，第 33 段可按住蓄能，第 49 段可在弹射后的亮拍再点一次。</li></ol>';
      addAction(actions,back,true,backDialog);
    } else if (kind==="pause") {
      header("FLIGHT PAUSED","航行暂停");
      const p=document.createElement("p"); p.textContent=modes[state.mode]+"第 "+(state.index+1)+" 段 · "+leg().name+"，当前得分 "+state.score+"。";
      content.append(p);
      const tools=element("div","pause-shelf");
      for (const [id,title,sub,page] of [
        ["pause-collection","查看收藏","邮卡与合奏唱片","cards"],
        ["pause-wardrobe","船坞换装","船体、尾焰与装置","hangar"]
      ]) {
        const b=element("button","shelf-button");
        b.id=id; b.type="button";
        b.append(element("strong","",title),element("small","",sub));
        b.addEventListener("click",ev=>{ albumPage=page; openDialog("album",ev); }); tools.append(b);
      }
      content.append(tools);
      addAction(actions,"继续航行",true,closeDialog); addAction(actions,"从头重飞",false,ev=>restart(true,ev));
    } else if (kind==="result") {
      const won=state.mode==="classic" && state.clears===8;
      header("FLIGHT LOG",won ? "抵达白昼彼岸" : "航行记录");
      const p=document.createElement("p"), misses=3-state.cells;
      const grade=ranks[rankIndex(state.score)][1];
      const evaluation=!state.clears ? "下一次等探针进入橙弧再松手。" : state.bestChain>=3 ? "最佳连续环心 "+state.bestChain+" 次。" :
        !misses ? "全部弹射均顺利穿环。" : "命中环心 "+state.perfects+" 次，偏航 "+misses+" 次。";
      const newRecord=state.score>state.startRecord && state.score===record[bestField(state.mode)];
      p.textContent="本次评级 · "+grade+"。"+evaluation+(newRecord ? "刷新了本模式纪录。" : "");
      content.append(p);
      const score=document.createElement("div"); score.className="record-score"; score.textContent=formatScore(state.score); content.append(score);
      const metrics=document.createElement("div"); metrics.className="record-grid";
      [["穿越航段",won || state.mode==="classic" ? state.clears+" / 8" : String(state.clears)],["环心连击","×"+state.bestChain],["最高纪录",shortScore(record[bestField(state.mode)])]].forEach(([key,value])=>{
        const col=document.createElement("div"), label=document.createElement("span"), number=document.createElement("b");
        label.textContent=key; number.textContent=value; col.append(label,number); metrics.append(col);
      });
      content.append(metrics,flightLog(),element("p","result-rank","生涯执照 · "+ranks[rankIndex(licenceScore())][1]+"。"+licenceDescription(licenceScore())));
      const links=element("div","result-links");
      addAction(links,"查看执照",false,ev=>openDialog("rank",ev)); addAction(links,"查看收藏",false,openCollection);
      content.append(links);
      addAction(actions,"重飞本航线",true,ev=>restart(true,ev));
      addAction(actions,"换条航线",false,ev=>restart(false,ev));
    } else {
      header("STAR CHART","星图暂不可用");
      content.innerHTML="<p>当前浏览器未能建立画布。重新载入可再次启动。</p>";
      addAction(actions,"重新载入",true,() => location.reload());
    }
    if (saveUnavailable && (kind==="album" || kind==="result"))
      content.prepend(element("p","save-note","本地存档暂不可用。你仍可继续飞行和收信，刷新或离开可能会丢失本次进度。"));
    shroud.hidden=false; content.scrollTop=0; restoreFocus(dialog); cockpit.inert=true;
    if (!chart.quiet && dialog.animate) {
      if (dialogMotion) dialogMotion.cancel();
      dialogMotion=dialog.animate([{opacity:.76,transform:"scale(.988)"},{opacity:1,transform:"scale(1)"}],
        {duration:160,easing:"ease-out"});
    }
    if (kind==="help") paintManual(content.querySelector("canvas"));
  }
  function closeDialog(event) {
    if (!state.overlay) return;
    leaveRecording();
    state.overlay=null; cardIndex=-1; dialogHistory.length=0; shroud.hidden=true; cockpit.inert=false;
    const keyboardReturn=focusReturn && cockpit.contains(focusReturn) && !(event && event.detail>0);
    restoreFocus(keyboardReturn ? focusReturn : fire);
    focusReturn=null;
    if (!document.hidden && (resumeMusic || state.started)) audio.wake();
    resumeMusic=false;
    draw(); startLoop();
  }

  function bindInput(el) {
    const withinChart=y=>el===fire || (chart.b && y>=chart.b.top && y<=chart.b.bottom);
    if ("PointerEvent" in window) {
      el.addEventListener("pointerdown",ev=>{
        if (!ev.isPrimary || ev.button!==0 || !withinChart(ev.clientY)) return;
        if (engage(ev.pointerId,el,ev.pointerType!=="mouse")) {
          ev.preventDefault();
          if (ev.pointerType==="mouse") restoreFocus(fire);
          try { el.setPointerCapture(ev.pointerId); } catch (_) {}
        }
      });
      el.addEventListener("pointerup",ev=>{ if (input && input.id===ev.pointerId) { ev.preventDefault(); release(ev.pointerId); } });
      const cancel=ev=>{ if (input && input.id===ev.pointerId) { clearInput(); instrument(geometry()); } };
      el.addEventListener("pointercancel",cancel); el.addEventListener("lostpointercapture",cancel);
    } else {
      el.addEventListener("touchstart",ev=>{
        const t=ev.changedTouches[0]; if (t && withinChart(t.clientY) && engage(t.identifier,el,true)) ev.preventDefault();
      },{passive:false});
      el.addEventListener("touchend",ev=>{
        for (const t of ev.changedTouches) if (input && input.id===t.identifier) { ev.preventDefault(); release(t.identifier); }
      },{passive:false});
      el.addEventListener("touchcancel",()=>{clearInput();instrument(geometry());});
      el.addEventListener("mousedown",ev=>{
        if (ev.button===0 && withinChart(ev.clientY) && engage("mouse",el)) {
          ev.preventDefault(); restoreFocus(fire);
        }
      });
    }
    el.addEventListener("contextmenu",ev=>ev.preventDefault());
  }
  bindInput(fire); bindInput($("space"));
  if (!("PointerEvent" in window)) window.addEventListener("mouseup",()=>release("mouse"));
  fire.addEventListener("click",ev=>{ if (!ev.detail && engage("access",null)) release("access"); });
  $("sound").addEventListener("click",ev=>{
    record.muted=!record.muted; audio.setMute(record.muted); saveRecord("muted"); soundButton();
    if (ev.detail>0) restoreFocus(fire);
  });
  $("help").addEventListener("click",ev=>openDialog("help",ev));
  $("pause").addEventListener("click",ev=>openDialog("pause",ev));
  ["mode","rank"].forEach(kind=>$(kind+"-button").addEventListener("click",ev=>openDialog(kind,ev)));
  $("album-button").addEventListener("click",openCollection);
  document.addEventListener("keydown",ev=>{
    if (ev.code==="KeyC" && !ev.metaKey && !ev.altKey && !ev.ctrlKey && !ev.isComposing && !ev.repeat) {
      if (!state.overlay || state.overlay==="pause") { ev.preventDefault(); openCollection(ev); return; }
      if (state.overlay==="album") { ev.preventDefault(); backDialog(ev); return; }
    }
    if (state.overlay) {
      if (ev.key==="Escape" && state.overlay!=="result" && state.overlay!=="error") { ev.preventDefault(); backDialog(ev); }
      else if (ev.key==="Tab") {
        const list=[...dialog.querySelectorAll("button:not(:disabled)")].filter(b=>b.getClientRects().length), first=list[0], last=list[list.length-1];
        if ((ev.shiftKey && (document.activeElement===first || document.activeElement===dialog)) ||
          (!ev.shiftKey && document.activeElement===last)) {
          ev.preventDefault(); restoreFocus(ev.shiftKey ? last : first);
        }
      }
      return;
    }
    if (ev.code==="Space" && (ev.target===fire || !ev.target.closest("button"))) {
      ev.preventDefault(); if (!ev.repeat) engage("space",null);
    }
  });
  document.addEventListener("keyup",ev=>{ if (ev.code==="Space" && input && input.id==="space") { ev.preventDefault(); release("space"); } });
  document.addEventListener("focusin",()=>{
    if (input && input.id==="space") { clearInput(); instrument(geometry()); }
  });
  function background() {
    if (stopDuet) stopDuet();
    if (stopFit) stopFit();
    clearInput(); stopLoop();
    if ((state.started || audio.active) && !state.overlay) openDialog("pause");
    else audio.sleep();
  }
  function foreground() {
    if (!document.hidden && !state.overlay) startLoop();
  }
  document.addEventListener("visibilitychange",()=>{ if (document.hidden) background(); else foreground(); });
  window.addEventListener("pagehide",background); window.addEventListener("pageshow",foreground);
  window.addEventListener("blur",()=>{ if (input) {clearInput(); instrument(geometry());} });
  const albumProgress=()=>[record.seen,record.signed,record.readCards,record.readSeals,record.bonus,record.duets,record.trail,record.hull,record.rig,
    StarHangar.hullMask(record),StarHangar.rigMask(record),record.inspectedHulls,record.inspectedRigs,Math.min(3,record.bestChain)].join(".");
  window.addEventListener("storage",ev=>{
    if (ev.key!==storeKey && ev.key!==null) return;
    const other=readRecord(), muted=record.muted, oldCards=albumProgress(), previousBest=licenceScore();
    if (ev.newValue===null) { Object.assign(record,other); pendingPrefs.clear(); }
    else {
      mergeProgress(other);
      for (const key of preferences) if (!pendingPrefs.has(key)) record[key]=other[key];
    }
    if (record.muted!==muted) {
      audio.muted=record.muted;
      if (record.muted) audio.sleep(); else if (!state.overlay && !document.hidden && audio.unlocked) audio.wake();
      soundButton();
    }
    counters();
    const cardsChanged=oldCards!==albumProgress();
    if (state.overlay==="galley" && !(record.seen&1)) openDialog("album");
    else if ((cardsChanged && (["album","card","duet"].includes(state.overlay) || (state.overlay==="galley" && record.bonus))) || (state.overlay==="rank" && previousBest!==licenceScore())) {
      renderDialog(state.overlay,cardIndex);
    }
  });
  function resize() {
    if (chart.resize() && state.phase==="transit") planInsertion();
    draw();
    if (state.overlay==="help") paintManual(dialog.querySelector(".manual-map"));
  }
  soundButton(); setLeg(routeAt(0)); setOrbit(true); resize();
  if (chart.c && chart.pc) startLoop(); else openDialog("error");
  window.addEventListener("resize",resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($("chart"));
})();
