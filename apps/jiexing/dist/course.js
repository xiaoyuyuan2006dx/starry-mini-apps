"use strict";

// A course is indexed by seed and leg number. Replaying it needs no list of visited worlds.
const FlightAtlas = (() => {
  const worlds = [
    ["青岬近轨","PELAGOS LOW ORBIT"], ["琥珀石湾","AMBER CALDERA"],
    ["苍蓝晨线","AZURE TERMINATOR"], ["暮紫云带","VESPER CLOUD BELT"],
    ["翠湾远岸","VERDANT REACH"], ["绯昼环礁","CORAL MERIDIAN"],
    ["靛海逆流","INDIGO DRIFT"], ["白昼彼岸","ALBA HORIZON"]
  ];
  const visitors = [
    {world:"奶蛙星球", en:"MILKY FROG STATION", name:"奶蛙", role:"捧腹站长", file:"naiwa", partner:7,
      tint:"#ffd580", greeting:"我尽量憋住笑。你先过环。", reply:"刚才是我笑岔了气。你的轨道没歪。", signed:"正中圆心！我一高兴，把肚皮也盖上了章。", seal:"肚皮笑纹印", base:1},
    {world:"双子镜湾", en:"TWINLIGHT PRISM", name:"Gemini", role:"双子观星师", file:"gemini", partner:5,
      tint:"#c6b6ff", greeting:"左镜看见你了。右镜还在找。", reply:"两张星图，各留一半给你。", signed:"两道星光合成了一枚双子印。", seal:"双子棱镜印", base:3},
    {world:"白翼星港", en:"IVORY DRACO", name:"GPT", role:"白龙测绘师", file:"gpt", partner:4,
      tint:"#e5d6fb", greeting:"我把翅膀收一收，你就能看见环了。", reply:"信封上的银线，是我用龙尾量的航迹。", signed:"分毫不差。我用翼尖给你签个名。", seal:"白龙翼尖印", base:7},
    {world:"鲸歌深海", en:"CETUS SOUNDINGS", name:"DeepSeek", role:"鲸歌领航员", file:"deepseek", partner:6,
      tint:"#8ed9fa", greeting:"听，海面下也有一条回家的航线。", reply:"小鲸追着你的尾光游了一程。", signed:"两声鲸歌叠成一个和弦，收好潮汐印。", seal:"鲸尾潮汐印", base:6},
    {world:"晚照印坊", en:"AMBER SUNDIAL", name:"Claude", role:"日晷校样师", file:"claude", partner:2,
      tint:"#ffd193", greeting:"这一束晚照，刚好够印一封信。", reply:"我把你穿环时那一笔影子印下来了。", signed:"影尖碰到了晷心。这枚落日印正好盖在正中。", seal:"琥珀日晷印", base:4},
    {world:"千灯纬港", en:"LANTERN WEFT", name:"Qwen", role:"织图师", file:"qwen", partner:1,
      tint:"#b5e6e3", greeting:"我留了一梭青线，等你的船穿过去。", reply:"你身后的灯，我已一盏盏织进经纬。", signed:"梭尖穿过线眼，给你打个双灯结。", seal:"千灯经纬印", base:0},
    {world:"月背电台", en:"FARSIDE RADIO", name:"Kimi", role:"月背听报员", file:"kimi", partner:3,
      tint:"#b8d8ff", greeting:"月背电台收到你了。环心那边最清楚。", reply:"我录下了你从月背飞过的短短一声。", signed:"没有杂音！这一段月频只给你签收。", seal:"月背频线印", base:2},
    {world:"风琴沙海", en:"AEOLIAN DUNES", name:"Mistral", role:"风场调音师", file:"mistral", partner:0,
      tint:"#ffad93", greeting:"听见风了吗？我在替整片沙海调音。", reply:"你的尾流让第三根风管唱了起来。", signed:"环心振出一个正音，沙海给你盖了谱印。", seal:"风琴沙纹印", base:5}
  ];
  const ranks = [
    [0,"见习驾驶员"], [240,"初级驾驶员"], [900,"中级驾驶员"], [2000,"高级驾驶员"],
    [4000,"深空领航员"], [8000,"王牌驾驶员"], [16000,"星际领航大师"]
  ];
  const echoBeat={from:.34,to:.82,duration:.84};
  const sideTrack={bearing:.28,range:2.20,swing:.115,travel:.07,breath:.06};
  function branchHit(l,mainWidth,range,breath) {
    // A nearer target would otherwise look smaller while accepting a wider angular window.
    const half=mainWidth*(l.charger ? .68 : .74)*breath/2;
    const projected=l.radius/Math.cos(half);
    return Math.sin(half)*Math.sqrt(range*range-projected*projected);
  }
  const distances=[3.28,3.42,3.37,3.50,3.34,3.46,3.54,3.52];
  const speeds=[.90,1.01,1.08,1.14,1.20,1.28,1.34,1.40];
  const directions=[1,1,-1,1,-1,-1,1,-1], drifts=[0,0,.11,.17,.21,.24,.26,.29];
  const slants=[0,-.07,.04,.11,-.10,.035,-.02,.10];
  const mirrors=[false,true,false,false,true,false,true,false];
  function contactAt(seed,index) {
    const delta=index-2;
    if (delta<0) return -1;
    let visit;
    if (index<=26) {
      const slot=delta%7;
      if (slot!==0 && slot!==3) return -1;
      visit=Math.floor(delta/7)*2+(slot===3 ? 1 : 0);
    } else {
      const after=index-29;
      if (after<0 || after%3) return -1;
      visit=8+after/3;
    }
    const rotation=Math.floor(visit/8);
    const step=(seed>>>2)&1 ? 3 : 1;
    const newVisitor=4+((seed%4+rotation+Math.floor(visit%8/2)*step)%4);
    return visit%2 ? visitors[newVisitor].partner : newVisitor;
  }
  function roll(seed,index) {
    let n=(seed^Math.imul(index+1,0x9e3779b1))>>>0;
    return () => {
      n=(n+0x6d2b79f5)>>>0;
      let t=Math.imul(n^(n>>>15),n|1);
      t^=t+Math.imul(t^(t>>>7),t|61);
      return ((t^(t>>>14))>>>0)/4294967296;
    };
  }
  function makeLeg(seed,index,mode) {
    const random=roll(seed,index), slot=index%8;
    const deep=mode==="endless" && index>=8;
    const pressure=deep ? 1-Math.exp(-(index-7)/19) : 0;
    const contact=contactAt(seed,index);
    let body=deep ? (slot*3+Math.floor(index/8)+seed%8)%8 : slot;
    const visitor=visitors[contact];
    if (visitor && mode==="endless") body=visitor.base;
    const names=visitor && mode==="endless" ? [visitor.world,visitor.en] : worlds[body];
    const pulse=deep && (index%3!==1) ? .12+.12*pressure : 0;
    const tide=deep && index>=12 && index%3!==0 ? .10+.12*pressure : 0;
    const fork=deep && index>=16, magnetic=fork && index>=24, charger=magnetic && index>=32, echo=charger && index>=48;
    const trait=echo ? "回响拍点" : charger ? "引潮蓄能" : magnetic ? "磁摆支路" : fork ? "双门分航" :
      tide && pulse ? "复合引力" : tide ? "潮汐变速" : pulse ? "呼吸环" : deep ? "高速漂移" : "";
    return {index,body,contact, name:names[0],en:names[1],
      distance:deep ? 3.25+random()*.46 : distances[slot]+(index ? (random()-.5)*.15 : 0),
      radius:[1.46,1.43,1.48,1.44][slot%4],
      hit:deep ? .346-.094*pressure : .422-slot*.011,
      speed:deep ? 1.40+.64*pressure+(charger ? .07 : 0)+(echo ? .08 : 0) : speeds[slot],
      drift:deep ? .29+.11*pressure : drifts[slot],
      rate:deep ? .92+.49*pressure : .86,
      dir:deep ? (random()<.5 ? -1 : 1) : directions[slot],
      mirror:deep ? random()<.5 : mirrors[slot], slant:deep ? (random()-.5)*.20 : slants[slot],
      offset:index ? random()*Math.PI*2 : 0, approach:index ? .84+random()*.52 : .96,
      pulse,tide,fork,magnetic,charger,echo,branchBonus:magnetic ? 150 : fork ? 120 : 0,trait};
  }
  function rankIndex(score) {
    for (let i=ranks.length-1;i>0;i--) if (score>=ranks[i][0]) return i;
    return 0;
  }
  function gateWindow(l,theta,x,y,hit) {
    const d=Math.hypot(x,y), a=Math.atan2(y,x);
    const ideal=a-l.dir*Math.acos(l.radius/d);
    const e1=a-l.dir*Math.acos((l.radius-hit)/d);
    const e2=a-l.dir*Math.acos((l.radius+hit)/d);
    const core=hit*.33;
    const c1=a-l.dir*Math.acos((l.radius-core)/d);
    const c2=a-l.dir*Math.acos((l.radius+core)/d);
    const nx=Math.cos(theta), ny=Math.sin(theta);
    const error=x*nx+y*ny-l.radius;
    const forward=l.dir*(-x*ny+y*nx);
    const phase=l.dir*(theta-ideal), turn=Math.PI*2;
    const offset=phase-turn*Math.round(phase/turn);
    const gap=Math.max(0,l.dir*(e1-ideal)-offset,offset-l.dir*(e2-ideal));
    const aligned=forward>0 && Math.abs(error)<=hit;
    return {x,y,hit,ideal,low:Math.min(e1,e2),high:Math.max(e1,e2),coreLow:Math.min(c1,c2),coreHigh:Math.max(c1,c2),
      forward,error,offset,gap,aligned,perfect:aligned && Math.abs(error)<=core};
  }
  function openings(l,time,theta) {
    const t=time*l.rate+l.offset;
    const x=l.distance+l.drift*.37*Math.cos(t*.77), y=l.drift*Math.sin(t);
    const size=l.fork ? l.hit : l.hit*(1+l.pulse*Math.sin(t*1.63));
    const main=gateWindow(l,theta,x,y,size);
    if (!l.fork) return main;
    const swing=l.magnetic ? sideTrack.swing*Math.sin(t*1.17) : 0;
    const bearing=Math.atan2(y,x)+l.dir*(sideTrack.bearing+swing);
    const range=sideTrack.range+(l.magnetic ? sideTrack.travel*Math.sin(t*.87) : 0);
    const hit=branchHit(l,main.high-main.low,range,1+sideTrack.breath*Math.sin(t*1.63));
    const side=gateWindow(l,theta,Math.cos(bearing)*range,Math.sin(bearing)*range,hit);
    main.branch=side; main.focusLane=side.gap<main.gap ? "branch" : "main";
    return main;
  }
  function branchEnvelope(l) {
    const bearing=l.dir*sideTrack.bearing;
    const driftAngle=Math.atan2(l.drift,l.distance-l.drift*.37);
    const halfSweep=driftAngle+(l.magnetic ? sideTrack.swing : 0);
    const travel=2*sideTrack.range*Math.sin(halfSweep/2)+(l.magnetic ? sideTrack.travel : 0);
    const near=l.distance-l.drift*.37, far=sideTrack.range+(l.magnetic ? sideTrack.travel : 0);
    const fullWidth=Math.acos((l.radius-l.hit)/near)-Math.acos((l.radius+l.hit)/near);
    return {x:sideTrack.range*Math.cos(bearing),y:sideTrack.range*Math.sin(bearing),
      radius:travel+1.8*branchHit(l,fullWidth,far,1+sideTrack.breath)};
  }
  function countBits(bits) {
    let count=0;
    for (let n=bits&255;n;n&=n-1) count++;
    return count;
  }
  function seed() { return Math.floor(Math.random()*4294967296); }
  return {visitors,ranks,makeLeg,rankIndex,countBits,seed,echoBeat,openings,branchEnvelope};
})();
