"use strict";

const StarHangar = (() => {
  const soy = 4, soyHull = 7;
  const hulls = [
    {name:"琥珀探针", story:"第一艘陪你出港的船，黄铜鼻锥上还留着手工打磨的纹路。", rule:"初始船体", color:"#f3bd81"},
    {name:"邮戳纸燕", story:"邮局把你的第一封回执折成了船。邮戳在左翼，地址在反面。", rule:"收到任意一封访客邮卡", color:"#f2dfb7"},
    {name:"发条飞鱼", story:"连中三次环心，鱼背上的钥匙就拧足一圈。它一直以为星空是海。", rule:"在一趟航行中连续三次命中环心", color:"#93d6c3"},
    {name:"月背放映机", story:"盘片一转，星光就从镜头跑出来。放映员坚持说这也叫推进器。", rule:"在邮册压制任意一张合奏唱片", color:"#f6cb90"},
    {name:"小灶奶锅", story:"豆奶刚从船厂领回自己的锅。奶豆从尾舱蹦出去，锅盖也跟着跳一下。", rule:"收下豆奶番外，并压制《一锅西北风》", color:"#ffcf87"},
    {name:"折光蜻蜓", story:"四片彩窗翅是从菱门边角料裁的。加速时，它把整扇窗都打开。", rule:"无尽第 17 段起，首次穿过青色菱门", color:"#98e4d4"},
    {name:"回声水母", story:"月背电台捞到的一小团回声。你点火，它就把自己也拢成一个拍子。", rule:"无尽第 49 段起，完成一次满蓄菱门回拍", color:"#cab5ff"},
    {name:"豆奶出摊", story:"豆奶把锅抱上了防翻座。你尽管转弯，摊主和锅都坐得端端正正。", rule:"收到奶蛙来信，在家族小灶敲三下锅", color:"#ffdc90"}
  ];
  const trails = [
    {id:-1,name:"琥珀",motif:"折纸星",colors:null,rule:"初始尾焰",story:"每次正中环心，船尾都会放出一颗金色折纸星。"},
    ...StarDuets.discs.map((disc,id)=>({id,name:disc.flame,motif:disc.motif,colors:disc.colors,
      rule:"压制合奏唱片《"+disc.title+"》",story:disc.wake})),
    {id:soy,name:"豆奶",motif:"奶豆跟飞",colors:["#dfaa53","#fff0ce"],rule:"收到奶蛙来信后，在星港小灶敲三下锅",
      story:"奶氏家族 06 奶豆从船尾探头。加速时它们排队蹦出来，完美穿环时，第二只还会翻个跟头。"}
  ];
  const rigs = [
    {id:-1,name:"空挂架",story:"收起随航装置，只带船身与尾焰上路。",rule:"初始配置",color:"#bbd2ca"},
    {id:0,name:"鲤鱼风筒",story:"船尾牵着一尾布鲤鱼。弹射时它猛吸一口风，肚皮就鼓起来。",rule:"星港配发，随时可挂",color:"#f1a285"},
    {id:1,name:"星图折扇",story:"按住瞄准，扇骨在船侧徐徐撑开，松手时把一整幅星图收进袖里。",rule:"成功穿过任意一个跃迁环",color:"#99dacd"},
    {id:2,name:"月相邮戳",story:"命中环心，船后的印章会盖下一枚月印。普通穿环时它会乖乖收着。",rule:"在访客星球命中环心，收下第一枚签名",color:"#e7bfcf"}
  ];
  const catalogs={hull:hulls,trail:trails,rig:rigs}, slotNames={hull:"船体",trail:"尾焰",rig:"装置"};
  function hullMask(r) {
    return 1 | (r.seen ? 2 : 0) | (r.bestChain>=3 ? 4 : 0) | (r.duets ? 8 : 0)
      | (r.bonus && (r.duets&8) ? 16 : 0) | (r.branchMark ? 32 : 0) | (r.echoMark ? 64 : 0) | (r.bonus ? 1<<soyHull : 0);
  }
  function rigMask(r) {
    return 1 | (r.best || r.endlessBest || r.seen ? 2 : 0) | (r.signed ? 4 : 0);
  }
  function canEquip(r,slot,id) {
    if (!Number.isInteger(id)) return false;
    if (slot==="hull") return id>=0 && id<hulls.length && !!(hullMask(r)&(1<<id));
    if (slot==="rig") return id===-1 || (id>=0 && id<rigs.length-1 && !!(rigMask(r)&(1<<id)));
    return slot==="trail" && (id===-1 || (id===soy ? r.bonus : id>=0 && id<soy && !!(r.duets&(1<<id))));
  }
  function ownedCount(r) {
    return FlightAtlas.countBits(hullMask(r))+FlightAtlas.countBits(rigMask(r))+trails.filter(t=>canEquip(r,"trail",t.id)).length;
  }
  function hullReward(bits) {
    return hulls.filter((_,i)=>bits&(1<<i)).map(item=>item.name).join("、");
  }
  function el(tag,cls,words) {
    const node=document.createElement(tag);
    if (cls) node.className=cls;
    if (words!==undefined) node.textContent=words;
    return node;
  }
  function button(cls,words,act) {
    const b=el("button",cls,words);
    b.type="button"; b.addEventListener("click",act); return b;
  }
  function paintThumb(canvas,slot,id) {
    canvas.oncontextrestored=()=>paintThumb(canvas,slot,id);
    canvas.width=118; canvas.height=54;
    const c=canvas.getContext("2d");
    if (!c) return;
    c.translate(59,slot==="hull" && id===soyHull ? 32 : 27);
    if (slot==="rig") { c.scale(192,192); ProbeRigs.icon(c,id); }
    else { c.rotate(-.14); c.scale(id===soyHull ? 163 : 222,id===soyHull ? 163 : 222); ProbeHulls.draw(c,id,0,0,true,undefined,Infinity,-.14); }
  }
  function paintTrailChip(canvas,id) {
    canvas.oncontextrestored=()=>paintTrailChip(canvas,id);
    canvas.width=120; canvas.height=54;
    const c=canvas.getContext("2d");
    if (!c) return;
    const colors=trails[id+1].colors || ["#c0844d","#ffdc9c"];
    c.scale(2,2); c.lineCap="round";
    const streak=c.createLinearGradient(2,0,51,0);
    streak.addColorStop(0,"transparent"); streak.addColorStop(.65,colors[0]); streak.addColorStop(1,colors[1]);
    c.strokeStyle=streak; c.lineWidth=1.6; c.beginPath(); c.moveTo(3,21); c.quadraticCurveTo(38,18,54,6); c.stroke();
    c.translate(33,13); c.scale(.94,.94); TrailArt.draw(c,id,.40,true,0,true);
  }
  function condition(r,slot,id,item) {
    if (slot!=="hull") return item.rule;
    if (id===2) return item.rule+"（当前最佳 "+Math.min(3,r.bestChain)+" / 3）";
    if (id===4) return item.rule+"（"+((r.bonus?1:0)+((r.duets&8)?1:0))+" / 2）";
    return item.rule;
  }
  function render(content,r,selection,hooks) {
    const panel=el("section","workshop");
    const switches=el("div","fit-switches"), stage=el("div","fit-stage");
    const list=el("div","fit-list"), meta=el("div","fit-meta"), words=el("div","fit-words");
    const title=el("h3","fit-name"), hint=el("p","fit-hint");
    const canvas=el("canvas","fit-canvas"), controls=el("div","fit-controls");
    const telemetry=el("span","fit-readout","巡航");
    canvas.width=720; canvas.height=224; canvas.setAttribute("aria-hidden","true");
    const c=canvas.getContext("2d");
    const preview=button("fit-preview","模拟试飞",fire);
    preview.id="fit-preview";
    const equip=button("fit-equip","装备",()=>{
      if (hooks.equip(selection.slot,selection.id)) update(false);
    });
    equip.id="fit-equip";
    words.append(title,hint); meta.append(words,equip); controls.append(telemetry,preview); stage.append(canvas,controls);
    const live=el("span","sr"); live.setAttribute("aria-live","polite");
    switches.setAttribute("role","group"); switches.setAttribute("aria-label","选择装备种类");
    list.setAttribute("role","group"); list.setAttribute("aria-label","船坞收藏");
    for (const [slot,name] of Object.entries(slotNames)) {
      const b=button("fit-switch",name,()=>{
        if (slot===selection.slot) return;
        selection.slot=slot; selection.id=r[slot]; update(true);
      });
      b.dataset.fitSlot=slot;
      const count=slot==="hull" ? FlightAtlas.countBits(hullMask(r)) : slot==="rig" ? FlightAtlas.countBits(rigMask(r)) : trails.filter(t=>canEquip(r,slot,t.id)).length;
      b.append(el("small","",count+"/"+(catalogs[slot].length-(slot==="rig" ? 1 : 0)))); switches.append(b);
    }
    panel.append(switches,stage,meta,list,live); content.append(panel);
    let frame=0, exhaust=null, demoTime=0, lastTime=0, shot=null;
    canvas.oncontextrestored=()=>sample(demoTime);
    const guideColors=["#cf925d","#ffcea1"];
    const concealed=()=>selection.slot==="hull" && selection.id===soyHull && !r.bonus;
    function sample(time=0) {
      if (!c) return;
      const hull=selection.slot==="hull" ? selection.id : r.hull;
      const trail=selection.slot==="trail" ? selection.id : r.trail;
      const rig=selection.slot==="rig" ? selection.id : r.rig;
      const colors=trails[trail+1].colors || guideColors;
      const aiming=time>0 && time<.54, firing=time>=.54 && time<1.28;
      const charge=aiming ? Math.min(1,time/.36) : 0, stampAge=time>=1.28 ? time-1.28 : Infinity;
      const boost=firing ? Math.min(1,(time-.54)*12,(1.28-time)*9) : 0;
      const wave=hooks.reduced() ? 0 : Math.sin(Math.PI*Math.max(0,Math.min(1,(time-.45)/1.4)));
      const x=190+18*wave, y=hull===soyHull ? 68 : 57, size=hull===soyHull ? 236 : 267;
      const stillTrail=!exhaust && selection.slot==="trail";
      const phase=aiming ? "按住瞄准" : firing ? "加速弹射" : time>=1.28 ? "环心命中" : stillTrail ? "尾焰预览" : "巡航";
      if (telemetry.textContent!==phase) telemetry.textContent=phase;
      c.setTransform(2,0,0,2,0,0); c.clearRect(0,0,360,112);
      if (concealed()) {
        c.fillStyle="#dcc8a0"; c.font="26px Georgia,serif"; c.textAlign="center"; c.fillText("?",180,64);
        telemetry.textContent="待发现"; return;
      }
      c.save(); c.translate(x,y); c.rotate(-.13);
      const length=(firing ? .225+.25*boost : .205)*size;
      const gradient=c.createLinearGradient(-length-25,0,-28,0);
      gradient.addColorStop(0,"transparent"); gradient.addColorStop(.67,colors[0]); gradient.addColorStop(1,colors[1]);
      c.globalAlpha=firing ? .90 : .45; c.fillStyle=gradient;
      c.beginPath(); c.moveTo(-length-25,0); c.lineTo(-28,-2.6); c.lineTo(-28,2.6); c.fill(); c.restore();
      if (exhaust) {
        const afterGate=time>=1.28, simulated=afterGate ? "transit" : firing ? "flight" : "orbit";
        exhaust.draw(c,{phase:simulated,clock:time,elapsed:afterGate ? time-1.28 : firing ? time-.54 : time,shot,holding:aiming},
          {x,y,angle:-.13,size},hooks.reduced(),colors[0]);
      } else if (stillTrail) {
        c.save(); c.translate(x-91,y+11); c.scale(1.42,1.42);
        TrailArt.draw(c,trail,.36,true,0,true); c.restore();
      }
      c.save(); c.translate(x,y); c.rotate(-.13); c.scale(size,size);
      const beanAge=exhaust && typeof exhaust.lastBeanAt==="number" ? time-exhaust.lastBeanAt : Infinity;
      ProbeRigs.draw(c,rig,time,boost,charge,stampAge,hooks.reduced());
      ProbeHulls.draw(c,hull,time,boost,hooks.reduced(),colors[1],beanAge,-.13); c.restore();
    }
    function stop() {
      if (frame) { cancelAnimationFrame(frame); hooks.quiet(); }
      frame=0; exhaust=null; demoTime=0; lastTime=0;
      if (panel.isConnected) {
        sample(); preview.textContent="模拟试飞"; preview.removeAttribute("aria-busy");
      }
    }
    function tick(now) {
      if (document.hidden || !panel.isConnected) { stop(); return; }
      demoTime+=lastTime ? Math.min(.05,(now-lastTime)/1000) : 1/120;
      lastTime=now; sample(demoTime);
      if (demoTime<2.3) frame=requestAnimationFrame(tick); else stop();
    }
    function fire() {
      if (frame || !c || concealed()) return;
      const trail=selection.slot==="trail" ? selection.id : r.trail;
      exhaust=new ProbeExhaust(); exhaust.setTrail(trails[trail+1]);
      shot={perfect:true}; sample(); preview.textContent="试飞中"; preview.setAttribute("aria-busy","true");
      hooks.ignite(trail); frame=requestAnimationFrame(tick);
    }
    function update(rebuild) {
      stop();
      const slot=selection.slot, id=selection.id;
      const catalog=catalogs[slot];
      for (const b of switches.children) b.setAttribute("aria-pressed",String(b.dataset.fitSlot===slot));
      if (rebuild) {
        list.replaceChildren(); list.dataset.slot=slot;
        catalog.forEach((item,index)=>{
          const value=slot==="hull" ? index : item.id;
          const b=button("fit-choice",undefined,()=>{
            selection.id=value; update(false);
          });
          b.dataset.fitId=String(value);
          const secret=slot==="hull" && value===soyHull && !r.bonus;
          if (secret) b.append(el("i","sealed-chip","?"));
          else if (slot!=="trail") {
            const icon=el("canvas","hull-chip"); icon.setAttribute("aria-hidden","true");
            paintThumb(icon,slot,value); b.append(icon);
          } else {
            const icon=el("canvas","trail-chip"); icon.setAttribute("aria-hidden","true");
            paintTrailChip(icon,value); b.append(icon);
          }
          b.append(el("span","",secret ? "神秘摊主" : item.name)); list.append(b);
        });
      }
      for (const b of list.children) {
        const value=Number(b.dataset.fitId), own=canEquip(r,slot,value), fitted=r[slot]===value;
        b.dataset.owned=String(own); b.dataset.equipped=String(fitted);
        b.setAttribute("aria-pressed",String(value===id));
        b.setAttribute("aria-label",b.textContent+"，"+(fitted ? "已装备" : own ? "可装备" : "待解锁"));
      }
      const item=catalog[id+(slot==="hull" ? 0 : 1)];
      const own=canEquip(r,slot,id), fitted=r[slot]===id;
      const light=item.color || (item.colors || guideColors)[1];
      stage.style.setProperty("--fitting-ink",light+"50");
      title.textContent=concealed() ? "神秘摊主" : slot==="trail" ? item.name+" · "+item.motif : item.name;
      hint.textContent=own ? item.story : condition(r,slot,id,item);
      equip.disabled=!own || fitted;
      equip.textContent=fitted ? "已装备 ✓" : own ? (slot==="rig" && id===-1 ? "卸下装置" : "装备"+slotNames[slot]) : "待解锁";
      equip.dataset.fitted=String(fitted); preview.disabled=concealed() || !c;
      stage.dataset.locked=String(!own); live.textContent=title.textContent+"，"+equip.textContent+"。"+hint.textContent;
      sample();
    }
    update(true);
    ProbeHulls.onPilotLoad(()=>{
      if (!panel.isConnected) return;
      const portrait=list.querySelector('[data-fit-id="7"] canvas');
      if (portrait) paintThumb(portrait,"hull",soyHull);
      if (!frame) sample();
    });
    TrailArt.onBeanLoad(()=>{
      if (!panel.isConnected) return;
      const chip=list.querySelector('[data-fit-id="4"] .trail-chip');
      if (chip) paintTrailChip(chip,soy);
      if (!frame && selection.slot==="trail" && selection.id===soy) sample();
    });
    return stop;
  }
  return {soy,soyHull,hulls,trails,rigs,hullMask,rigMask,hullReward,canEquip,ownedCount,render,
    total:hulls.length+trails.length+rigs.length-1};
})();
