"use strict";

const StarDuets=(()=>{
  const discs=[
    {title:"日落勘误表",pair:[4,2],keys:["压印","量翼"],colors:["#ffad78","#ffe3b4"],notes:[0,1,0,0,1],
      motif:"飞行校样",wake:"起飞时散出一张校样，命中环心，纸面就多了个红勾。",
      intro:"Claude 印完了整晚的星图。白龙测绘师把尺子放上去，沉默了两秒。",
      voices:["我这回用了不会印反的纸。","纸没反。你量的是我的左翼。","那我把图翻过来？","等等，这页墨还没干……","好，你现在有一张会飞的校样了。"],
      slip:"印刷机咔哒一声。这拍该轮另一座星站。",
      letter:"第二天，返航舰都追着一只印有航线的白龙飞。Claude 只好在勘误表上写下「地图偶尔会打喷嚏」。",flame:"晚照"},
    {title:"借你一盏星",pair:[5,1],keys:["穿梭","折光"],colors:["#92e2cd","#c5adff"],notes:[1,0,1,1,0],
      motif:"双子灯笼",wake:"一盏薄荷绿，一盏淡紫。两盏纸灯跟着尾流左右摇晃，穿过环心时又亮起一对。",
      intro:"千问刚挂好一排灯，双子观星师却数出了两排。两边决定对一次账。",
      voices:["左镜八盏，右镜也是八盏。","我只织了八条灯芯。","那多出来的八盏归我？","等等，有一盏怎么在眨眼。","那是我，麻烦把镜子转回去。"],
      slip:"一盏灯提早亮了。沿着亮框接下一拍就好。",
      letter:"镜湾付了十六盏灯的钱。千问退回一半，附了张条子「另一半请找你自己的倒影报销」。",flame:"灯纬"},
    {title:"月背打了个嗝",pair:[6,3],keys:["呼叫","鲸鸣"],colors:["#8edcf7","#c1b9ff"],notes:[0,0,1,0,1],
      motif:"鲸嗝泡泡",wake:"尾舱冒出一只装着小鲸的气泡，摇摇晃晃地飞开，最后噗地散成水珠。",
      intro:"Kimi 在月背录到一声低沉的长音。她把天线转向深海，准备宣布重大发现。",
      voices:["鲸歌站，收到请回答。","这里是月背，很像外星来电。","我问问小鲸……它刚吃饱。","那我论文标题怎么办？","改成《论饭后回声》吧。"],
      slip:"电台把这一声收进了花絮。亮框里的台还在等你。",
      letter:"两人给小鲸寄了张唱片。小鲸听完自己的独唱，又打了个嗝。Kimi 抢在广播前按下了静音。",flame:"月潮"},
    {title:"一锅西北风",pair:[7,0],keys:["吹管","敲锅"],colors:["#f6a687","#ffe193"],notes:[1,0,0,1,1],
      motif:"逃跑锅盖",wake:"风琴一响，热锅盖就歪歪斜斜地滑出尾舱，还带着两缕蒸汽。",
      intro:"Mistral 的风琴缺一声低音。奶蛙去借锅，豆奶抱得紧紧的，连人带锅一起被请上了台。",
      voices:["敲一下，听着像不像饭点？","第一根管子降半音。","第二根……怎么有颗豆？","豆奶说那是给你留的晚饭。","别吹啦！晚饭上轨道了！"],
      slip:"锅盖差点抢了拍子。跟着亮框接下去。",
      letter:"返场时，豆奶伸出锅去，把绕场一周的黄豆接了回来。整张唱片里，这一声掌声最响。",flame:"沙笛"}
  ];
  const visitors=FlightAtlas.visitors;
  const duoOf=id=>discs.findIndex(d=>d.pair.includes(id));
  const mask=d=>(1<<d.pair[0])|(1<<d.pair[1]);
  const available=(seen,d)=>(seen&mask(d))===mask(d);
  function availableMask(seen) {
    return discs.reduce((result,disc,i)=>available(seen,disc) ? result|(1<<i) : result,0);
  }
  function el(tag,cls,words) {
    const n=document.createElement(tag);
    if (cls) n.className=cls;
    if (words!==undefined) n.textContent=words;
    return n;
  }
  function button(cls,text,action) {
    const b=el("button",cls,text);
    b.type="button"; b.addEventListener("click",action);
    return b;
  }
  function sleeve(disc) {
    const discArt=el("span","disc-sleeve");
    discArt.setAttribute("aria-hidden","true");
    discArt.style.setProperty("--tone",disc.colors[0]);
    discArt.style.setProperty("--second",disc.colors[1]);
    const vinyl=el("i","vinyl"), label=el("i","vinyl-label"), jacket=el("i","disc-jacket");
    for (const id of disc.pair) {
      const portrait=el("img");
      portrait.alt=""; portrait.src="./art/"+visitors[id].file+".webp";
      jacket.append(portrait);
    }
    vinyl.append(label); discArt.append(vinyl,jacket);
    return discArt;
  }
  function index(content,record,open) {
    content.append(el("p","album-explainer","收到搭档双方的邮卡后，接完她们的五拍对话，就能收藏唱片和专属尾焰。"));
    const shelf=el("div","disc-shelf");
    discs.forEach((d,i)=>{
      const owned=!!(record.duets&(1<<i)), ready=available(record.seen,d);
      const have=d.pair.filter(id=>record.seen&(1<<id)).length;
      const item=button("disc-item",undefined,e=>open(i,e));
      item.dataset.disc=String(i); item.dataset.state=owned ? "owned" : ready ? "ready" : "waiting";
      const words=el("span","disc-words");
      words.append(el("strong","",d.title),el("small","",d.pair.map(id=>visitors[id].name).join(" × ")));
      item.append(sleeve(d),words,el("span","disc-status",owned ? "已压片" : ready ? "可合奏" : have+"/2 封"));
      shelf.append(item);
    });
    content.append(shelf);
  }

  function render(content,id,hooks) {
    const d=discs[id], record=hooks.record;
    const panel=el("section","disc-panel");
    panel.style.setProperty("--tone",d.colors[0]);
    panel.style.setProperty("--second",d.colors[1]);
    const hero=el("div","disc-hero"), copy=el("div","disc-hero-copy");
    copy.append(el("strong","",d.pair.map(n=>visitors[n].name).join(" × ")),el("small","","专属尾焰 · "+d.motif));
    hero.append(sleeve(d),copy); panel.append(hero); content.append(panel);
    if (!available(record.seen,d)) {
      panel.append(el("p","disc-story","这两个星站正在等对方接线。"));
      for (const n of d.pair) {
        const status=record.seen&(1<<n) ? "已收到" : hooks.hint(n);
        const entry=button("station-link",undefined,e=>hooks.openCard(n,e));
        entry.append(el("strong","",visitors[n].name),el("span","",status)); panel.append(entry);
      }
      return null;
    }

    const track=el("ol","duet-score"), pads=el("div","duet-pads"), tools=el("div","duet-tools");
    track.setAttribute("aria-label","合奏灯谱");
    const marks=d.notes.map((side,i)=>{
      const m=el("li","",""+d.keys[side]); m.dataset.side=String(side);
      m.setAttribute("aria-label","第 "+(i+1)+" 拍 "+visitors[d.pair[side]].name);
      track.append(m); return m;
    });
    const story=el("p","disc-story"), live=el("p","duet-prompt");
    live.setAttribute("aria-live","polite");
    const padButtons=d.pair.map((station,side)=>{
      const b=button("station-pad",undefined,()=>press(side));
      b.dataset.side=String(side);
      b.append(el("strong","",d.keys[side]),el("small","",visitors[station].name));
      pads.append(b); return b;
    });
    let step=0, listening=false, timer=0, complete=!!(record.duets&(1<<id));
    const listen=button("listen-side","试听灯谱",()=>play());
    const equip=button("equip-trail","",()=>{
      const selected=hooks.equip(record.trail===id ? -1 : id);
      equip.setAttribute("aria-pressed",String(selected));
      equip.textContent=selected ? "已装备 · 换回原色" : "装备「"+d.flame+"」尾焰";
      live.textContent=selected ? d.motif+"已装上。"+d.wake : "已换回琥珀色尾焰。";
    });
    const replay=button("replay-duet","重演接线",()=>{
      stop(); hooks.quiet();
      complete=false; step=0; panel.classList.remove("fresh-cut");
      layout(); padButtons[d.notes[0]].focus({preventScroll:true});
    });
    function marksAt(active) {
      marks.forEach((m,i)=>{
        m.classList.toggle("recorded",!listening && (complete || i<step));
        m.classList.toggle("next-beat",active===i);
      });
      padButtons.forEach((b,i)=>b.classList.toggle("playing",listening && d.notes[active]===i));
    }
    function stop() {
      clearTimeout(timer); listening=false;
      panel.classList.remove("is-playing");
      listen.setAttribute("aria-pressed","false");
      listen.textContent=complete ? "播放合奏" : "试听灯谱";
      marksAt(complete ? -1 : step);
    }
    function play() {
      if (listening) { stop(); hooks.quiet(); return; }
      listening=true; panel.classList.add("is-playing");
      listen.textContent="停止播放"; listen.setAttribute("aria-pressed","true");
      let beat=0;
      const advance=()=>{
        if (!panel.isConnected || document.hidden) { stop(); return; }
        if (beat===d.notes.length) { stop(); return; }
        const side=d.notes[beat];
        marksAt(beat);
        hooks.sound(d.pair[side],"note",beat);
        beat++;
        timer=setTimeout(advance,[380,380,550,360,650][beat-1]);
      };
      advance();
    }
    function layout() {
      panel.dataset.state=complete ? "owned" : "ready";
      story.textContent=complete ? d.letter : d.intro;
      pads.hidden=complete; equip.hidden=!complete; replay.hidden=!complete;
      const selected=record.trail===id;
      equip.setAttribute("aria-pressed",String(selected));
      equip.textContent=selected ? "已装备 · 换回原色" : "装备「"+d.flame+"」尾焰";
      live.textContent=complete ? "合奏已压片，可重听或装备尾焰。" : "按灯谱从左到右，在下面两个星站间接话。";
      stop();
    }
    function press(side) {
      if (complete) return;
      if (listening) { stop(); hooks.quiet(); }
      if (side!==d.notes[step]) {
        live.textContent=d.slip+" 下一拍「"+d.keys[d.notes[step]]+"」。";
        return;
      }
      if (step===0) story.textContent="";
      const line=el("span","radio-line");
      line.append(el("b","",visitors[d.pair[side]].name+"　"),document.createTextNode(d.voices[step]));
      story.replaceChildren(line);
      hooks.sound(d.pair[side],"note",step);
      step++;
      if (step===d.notes.length) {
        const first=!(record.duets&(1<<id));
        complete=true;
        const hull=first ? hooks.collect(id) : "";
        if (first) panel.classList.add("fresh-cut");
        layout();
        story.prepend(line,document.createElement("br"));
        live.textContent=first ? "唱片已压好。「"+d.flame+"」尾焰已送到。"+(hull ? hull+"入坞。" : "") : "两座星站又接通了一次。";
        hooks.sound(d.pair[side],"finish",d.pair[1-side]);
        if (equip.focus) equip.focus({preventScroll:true});
      } else {
        live.textContent="已接 "+step+" / "+d.notes.length+" 拍。下一拍「"+d.keys[d.notes[step]]+"」。";
        marksAt(step);
      }
    }
    tools.append(listen,equip,replay);
    panel.append(story,track,live,pads,tools);
    layout();
    return stop;
  }
  return {discs,duoOf,available,availableMask,index,render};
})();
