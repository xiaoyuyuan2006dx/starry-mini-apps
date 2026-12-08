(function(){'use strict';
var KEY='orbitdream_v1_',GW=400;
var $=function(i){return document.getElementById(i)},cv=$('c'),g=cv.getContext('2d');
function ld(k){try{var v=localStorage.getItem(KEY+k);return v===null?null:JSON.parse(v)}catch(e){return null}}
function sv(k,v){try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch(e){}}
var W,H,dpr,sc,ox,HL,best=+ld('best')||0,muted=ld('mute')===1;
function rs(){dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;var pw=Math.min(W,H*.62,520);sc=pw/GW;ox=(W-pw)/2;HL=H/sc;mkVG();if(state==='ready')cam=-HL*.65}
addEventListener('resize',rs);rs();
var st=ld('st')||{};st.ach=st.ach||{};st.d=st.d||{};st.u=st.u||{0:1};st.runs|=0;st.stars|=0;st.skin|=0;
var SK=[{n:'极光',th:225,tr:80,wf:'sine'},{n:'余烬',th:8,tr:25,wf:'triangle',ov:function(f){tone(f/2,.8,'sine',.06)}},{n:'霜华',th:195,tr:150,wf:'sine',ov:function(f){tone(f*4,.5,'sine',.035);tone(f*3,.3,'triangle',.02)}},{n:'樱落',th:318,tr:345,wf:'sine',ov:function(f){tone(f*1.007,.7,'sine',.09)}},{n:'棱镜',th:260,tr:0,wf:'triangle',rb:1,ov:function(f){tone(f*3,.4,'sine',.03)}},{n:'喵星',th:285,tr:330,wf:'triangle',ears:1,ov:function(f){tone(f*.88,.2,'triangle',.07,f)}}],
NEED=['','最佳 ≥15 分','最佳 ≥30 分','累计飞越 150 星','集齐 12 种星辰','???（隐藏）'],
STARN=['赤焰','橙曦','琥珀','青柠','翠微','碧海','天青','靛蓝','紫晶','绛紫','玫红','绯月'],
ZN=['第二星域 · 琥珀星云','第三星域 · 靛蓝回廊','第四星域 · 樱落星海','第五星域 · 极光深渊','第六星域 · 银河之心'],
AN={first:'初次织梦',ten:'逐星旅人',thirty:'星轨织梦者',perf:'完美共鸣',fever:'织梦狂热',skip:'跨星跃迁',shield:'星盾守护',wish:'许愿成真',egg:'彩蛋猎人'},
AD={first:'捕获第一颗星',ten:'单局 10 分',thirty:'单局 30 分',perf:'打出一次完美共鸣',fever:'进入织梦狂热',skip:'完成一次跨星跃迁',shield:'被星盾救下',wish:'在流星划过时捕获星辰',egg:'发现一个隐藏彩蛋'},VG,VG2,NB,SKN;
function dc(){var n=0;for(var k=0;k<12;k++)if(st.d[k])n++;return n}
function unl(i){return i===0||(i===1&&best>=15)||(i===2&&best>=30)||(i===3&&st.stars>=150)||(i===4&&dc()>=12)||(i===5&&!!st.egg)}
SKN=unl(st.skin)?SK[st.skin]:SK[0];
/* audio */
var AC=null,SCALE=[0,3,5,7,10];
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended'){try{AC.resume()}catch(e){}}return AC}
var bgT=null,bgS=0,CH=[[0,3,7],[-4,0,3],[3,7,10],[-2,2,5]];
function pad(f,d,v){if(muted)return;var c=ac();if(!c)return;try{var o=c.createOscillator(),n=c.createGain(),t0=c.currentTime;o.type='sine';o.frequency.value=f;n.gain.setValueAtTime(.0001,t0);n.gain.exponentialRampToValueAtTime(v,t0+d*.4);n.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(n);n.connect(bus(c));o.start(t0);o.stop(t0+d+.05)}catch(e){}}
function bgTick(){if(muted||document.hidden)return;var k0=bgS++,ch=CH[Math.floor(k0/16)%4],iv=state==='play'?Math.min(1,.45+score/40):.4;
 if(k0%16===0){ch.forEach(function(x){pad(110*Math.pow(2,x/12),5.4,.03*iv+.012);pad(220*Math.pow(2,x/12),5.4,.012)});beat=Math.max(beat,.6)}
 if(Math.random()<.3+iv*.3+(fv()?.3:0)){var k=SCALE[Math.floor(Math.random()*5)]+12*(Math.random()<.5?1:2);tone(110*Math.pow(2,k/12),.9,'sine',.03+.02*iv);beat=Math.max(beat,.35)}}
function bgStart(){if(bgT||muted)return;if(!ac())return;bgT=setInterval(bgTick,300)}
function bgStop(){if(bgT){clearInterval(bgT);bgT=null}}
var BUS=null;function bus(c){if(!BUS){var inp=c.createGain(),dl=c.createDelay(1),fb=c.createGain(),lp=c.createBiquadFilter(),wet=c.createGain();dl.delayTime.value=.26;lp.type='lowpass';lp.frequency.value=2200;fb.gain.value=.28;wet.gain.value=.55;inp.connect(c.destination);inp.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(wet);wet.connect(c.destination);BUS=inp}return BUS}
function tone(f,d,type,vol,slide){if(muted)return;var c=ac();if(!c)return;try{var o=c.createOscillator(),n=c.createGain(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+d);n.gain.setValueAtTime(0.0001,t);n.gain.exponentialRampToValueAtTime(vol,t+.015);n.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(n);n.connect(bus(c));o.start(t);o.stop(t+d+.05)}catch(e){}}
function note(i,c){var oc=1+Math.min(Math.floor(i/5),1),f=220*Math.pow(2,(SCALE[i%5]+12*oc)/12);tone(f,.7,SKN.wf,.16);beat=1;if(SKN.ov)SKN.ov(f);tone(f*2,.45,'triangle',.05);if(c>=1){tone(f*1.5,.6,'sine',.06+Math.min(c,4)*.015);tone(f*4,.35,'sine',.03)}if(c>=5){[1.25,1.5,2].forEach(function(m,k){setTimeout(function(){tone(f*m*2,.25,'triangle',.05)},k*60)})}}
var PERFECT=.34,GS=[];(function(){for(var k=0;k<12;k++){var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32),h=k*30;gr.addColorStop(0,'hsla('+h+',100%,85%,1)');gr.addColorStop(.35,'hsla('+h+',95%,65%,.45)');gr.addColorStop(1,'hsla('+h+',90%,50%,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);GS.push(c)}})();
/* state */
var stars,P,cam,score,maxId,state,trail,parts,t=0,last=0,ring,deadAt=0,bgs=[],i,links,orbs,floats,combo,maxCombo,perf,shield,dust,shake=0,hitstop=0,prot=0,flash=0,newRec=false,path=[],beat=0,slow=0,paused=false,shoot=null,wishT=18,newly=[],eggN=0;
for(i=0;i<110;i++)bgs.push({x:Math.random(),y:Math.random(),z:.2+Math.random()*.8});
function mk(y,id,x){var ty='normal',rr=Math.random();if(id>=16&&rr<.25)ty='drift';else if(id>=8&&rr<.25)ty='pulse';if(ty==='drift')x=Math.max(94,Math.min(GW-94,x));return{x:x,bx:x,y:y,r:Math.max(36,48-id*1.5)+Math.random()*((id<10?60:64)-Math.max(36,48-id*1.5)),hue:(id*29)%360,id:id,pulse:0,type:ty,ph:Math.random()*6.28,stay:0}}
function reset(){stars=[mk(0,0,200)];stars[0].r=52;P={x:0,y:0,a:-Math.PI/2,dir:1,or:52,cur:stars[0],prev:null,fly:false,vx:0,vy:0,grace:0,ft:0};cam=-HL*.65;score=0;maxId=0;trail=[];parts=[];ring=[];links=[];orbs=[];floats=[];combo=0;maxCombo=0;perf=0;shield=0;dust=0;shake=0;hitstop=0;prot=0;flash=0;newRec=false;newly=[];path=[{x:stars[0].x,y:stars[0].y,h:stars[0].hue}];gen();setSt();$('hud').hidden=false;$('score').textContent='0'}
function px(pv,pp){var x,k=0,sd=pv.x<200?-1:1,pd=pp?(pp.x<200?-1:1):0,bad;do{x=56+Math.random()*(GW-112);k++;var s2=x<200?-1:1;bad=Math.abs(x-pv.bx)<55||(pd===sd&&s2===sd)}while(bad&&k<14);return x}
function gen(){var l=stars[stars.length-1];while(l.y>cam-420){var pv=l,pp=stars[stars.length-2];l=mk(l.y-(140+Math.random()*70),l.id+1,px(pv,pp));stars.push(l);if(Math.random()<.5)orbs.push({x:(pv.x+l.x)/2,y:(pv.y+l.y)/2})}while(stars.length>14&&stars[0].y>cam+HL+200)stars.shift();orbs=orbs.filter(function(o){return o.y-cam<HL+200})}
function spd(){var b=180+Math.min(maxId,40)*4+Math.min(Math.max(maxId-40,0),40)*1.5;return b*((maxId>0&&maxId%10<2)?.88:1)}
function burst(x,y,h,n,v){for(var k=0;k<n&&parts.length<320;k++){var a=Math.random()*6.283,s=(.3+Math.random())*v;parts.push({x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:1,h:h+Math.random()*40})}}
function hurt(){state='over';deadAt=t;burst(P.x,P.y,330,46,160);tone(260,.8,'sine',.12,55);tone(130,.6,'triangle',.08,40);vib(40);hitstop=.03;shake=10;$('hud').hidden=true;$('stats').textContent='最高连击 ×'+maxCombo+' · 完美共鸣 '+perf;$('rk').textContent=rank(score);$('rk').className='rk r'+rkI(score);drawMini();endRun();$('fs').textContent=score;var nb=score>best;if(nb){best=score;sv('best',best)}$('fm').textContent=nb&&score>0?'刷新最佳纪录！':'最佳 '+best;$('best').textContent='最佳 '+best;$('over').hidden=false}
function tap(){if(paused)return;if(state==='ready'){state='play';$('start').hidden=true;ac();bgStart();return}
if(state!=='play'||P.fly)return;var v=spd();P.vx=-Math.sin(P.a)*v*P.dir;P.vy=Math.cos(P.a)*v*P.dir;P.fly=true;P.prev=P.cur;P.cur=null;P.grace=.3;P.ft=0;tone(520,.12,'triangle',.05,780);vib(8)}
function update(dt){
if(state!=='over'){
 if(!P.fly){var s=P.cur,w=spd()/Math.max(P.or,20)*P.dir;P.a+=w*dt*(state==='ready'?.7:1);P.or+=(s.r-P.or)*Math.min(1,dt*6);P.x=s.x+Math.cos(P.a)*P.or;P.y=s.y+Math.sin(P.a)*P.or;if(state==='play'&&s.type==='pulse'){s.stay+=dt;if(s.stay>3.2&&prot<=0){if(shield){ach('shield');shield=0;setSt();s.stay=0;flash=1;shake=5;prot=.6;tone(500,.4,'sine',.1,900);tone(750,.4,'triangle',.06,1200);vib(30)}else hurt()}}else s.stay=0}
 else{P.grace-=dt;P.ft+=dt;for(var ss=0;ss<2&&P.fly;ss++){P.x+=P.vx*dt/2;P.y+=P.vy*dt/2;
  for(i=0;i<stars.length;i++){var q=stars[i];if(q===P.prev&&P.grace>0)continue;if(q.y-cam>HL-36)continue;var dx=P.x-q.x,dy=P.y-q.y,d=Math.sqrt(dx*dx+dy*dy);
   if(d>q.r+6&&d<q.r+14&&dx*P.vx+dy*P.vy<0){var sp0=Math.hypot(P.vx,P.vy);P.vx-=dx/d*360*dt/2;P.vy-=dy/d*360*dt/2;var sp1=Math.hypot(P.vx,P.vy)||1;P.vx*=sp0/sp1;P.vy*=sp0/sp1}
   if(d<=q.r+6){P.fly=false;P.cur=q;P.a=Math.atan2(dy,dx);P.dir=(dx*P.vy-dy*P.vx)>=0?1:-1;P.or=d;q.pulse=1;q.stay=0;var pr=Math.abs(dx*P.vx+dy*P.vy)/((d*Math.hypot(P.vx,P.vy))||1),pf=pr<PERFECT,fr=P.prev;
    if(q.id>maxId){var skip=q.id-maxId;maxId=q.id;var gain=1;if(pf){combo++;perf++;maxCombo=Math.max(maxCombo,combo);ach('perf');if(combo>=5)ach('fever');gain=1+Math.min(combo,3);shake=4;hitstop=.035;vib(22);ring.push({x:q.x,y:q.y,l:1});burst(q.x,q.y,45,26,150)}else{combo=0;vib(14)}var sk=skip>=2;if(sk){ach('skip');gain+=3;tone(660,.35,'triangle',.07,990);tone(990,.45,'sine',.06,1480);floats.push({x:q.x,y:q.y-q.r-30,t:'跨星跃迁 +3',h:55,l:1.1});vib(26)}var ps=score;score+=gain;setScore();eggs(ps);note(score,pf?combo:0);path.push({x:q.x,y:q.y,h:q.hue});ach('first');var bk=Math.round(q.hue/30)%12;if(!st.d[bk]){st.d[bk]=1;sv('st',st);floats.push({x:q.x,y:q.y+q.r+22,t:'✦ 新星辰：'+STARN[bk],h:q.hue,l:1.2});vib(18)}if(maxId%10===0)zone(ZN[Math.min(maxId/10-1,4)]);burst(q.x,q.y,q.hue,22,110);if(fr)links.push({a:fr,b:q,l:1,sk:sk});floats.push({x:q.x,y:q.y-q.r-8,t:pf?'PERFECT ×'+combo:'+'+gain,h:pf?45:q.hue,l:1});setSt()}else tone(300,.1,'sine',.04);break}}}
  if(P.fly){for(i=orbs.length-1;i>=0;i--){var o=orbs[i];if(Math.hypot(P.x-o.x,P.y-o.y)<24){orbs.splice(i,1);var sh0=shield;if(sh0){dust=0;score++;setScore()}else dust++;tone(1200,.12,'sine',.06);tone(1600,.18,'sine',.04);vib(8);floats.push({x:o.x,y:o.y,t:sh0?'+1 ✦':'✦',h:180,l:1});if(dust>=3){dust=0;shield=1}setSt();}}
  if(prot<=0&&(P.x<-45||P.x>GW+45||P.y-cam>HL+20||P.y-cam<-90||P.ft>2.6)){if(shield)rescue();else hurt()}}}
 if(state!=='over'){var lt=trail[trail.length-1];if(!lt||Math.hypot(P.x-lt.x,P.y-lt.y)>2.5){trail.push({x:P.x,y:P.y,l:1});if(trail.length>56)trail.shift()}var ty=P.y-HL*.62;if(ty<cam)cam+=(ty-cam)*Math.min(1,dt*5);cam+=0;gen()}
}
for(i=trail.length-1;i>=0;i--){trail[i].l-=dt*1.5;if(trail[i].l<=0)trail.splice(i,1)}
var pf2=Math.pow(.16,dt);for(i=parts.length-1;i>=0;i--){var p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=pf2;p.vy*=pf2;p.l-=dt*1.1;if(p.l<=0)parts.splice(i,1)}
for(i=floats.length-1;i>=0;i--){floats[i].l-=dt*1.1;if(floats[i].l<=0)floats.splice(i,1)}
ring.forEach(function(r){r.l-=dt*1.8});ring=ring.filter(function(r){return r.l>0});links.forEach(function(l){l.l-=dt*.06});links=links.filter(function(l){return l.l>0&&l.a.y-cam<HL+200});prot-=dt;
stars.forEach(function(q){if(q.pulse>0)q.pulse-=dt*1.4;if(q.type==='drift')q.x=q.bx+Math.sin(t*1.4+q.ph)*38})}
function vib(ms){if(!muted&&navigator.vibrate){try{navigator.vibrate(ms)}catch(e){}}}
function setScore(){var e=$('score');e.textContent=score;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');if(!newRec&&best>0&&score>best){newRec=true;floats.push({x:P.x,y:P.y-34,t:'✦ 刷新纪录',h:48,l:1.3});tone(784,.5,'sine',.1);tone(1047,.6,'sine',.08);tone(1319,.7,'triangle',.06);vib(30)}}
function fv(){return combo>=5}
function drawMini(){var c=$('mini');if(!c)return;var x=c.getContext('2d'),w=c.width,h=c.height;x.clearRect(0,0,w,h);if(path.length<2){c.style.display='none';return}c.style.display='block';var mnx=1e9,mxx=-1e9,my=1e9,mY=-1e9;path.forEach(function(p){mnx=Math.min(mnx,p.x);mxx=Math.max(mxx,p.x);my=Math.min(my,p.y);mY=Math.max(mY,p.y)});var du=mY-my,dv=mxx-mnx,k2=Math.min((w-28)/(du||1),(h-24)/(dv||1),2.2),ou=(w-du*k2)/2,ov=(h-dv*k2)/2;function M(p){return[ou+(mY-p.y)*k2,ov+(p.x-mnx)*k2]}x.globalCompositeOperation='lighter';x.lineCap='round';for(var k=1;k<path.length;k++){var a=M(path[k-1]),b=M(path[k]),gr=x.createLinearGradient(a[0],a[1],b[0],b[1]);gr.addColorStop(0,'hsla('+path[k-1].h+',90%,70%,.7)');gr.addColorStop(1,'hsla('+path[k].h+',90%,70%,.7)');x.strokeStyle=gr;x.lineWidth=1.4;x.beginPath();x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.stroke()}path.forEach(function(p){var m=M(p),gr=x.createRadialGradient(m[0],m[1],0,m[0],m[1],7);gr.addColorStop(0,'hsla('+p.h+',100%,90%,1)');gr.addColorStop(1,'hsla('+p.h+',100%,60%,0)');x.fillStyle=gr;x.beginPath();x.arc(m[0],m[1],7,0,6.283);x.fill()});var s0=M(path[0]),s1=M(path[path.length-1]);x.globalCompositeOperation='source-over';x.lineWidth=1.2;x.strokeStyle='rgba(255,255,255,.75)';x.beginPath();x.arc(s0[0],s0[1],10,0,6.283);x.stroke();x.strokeStyle='rgba(255,211,107,.95)';x.beginPath();x.arc(s1[0],s1[1],10,0,6.283);x.stroke()}
function ach(id){if(st.ach[id])return;st.ach[id]=1;sv('st',st);newly.push('成就：'+AN[id]);toast('🏆 成就解锁：'+AN[id]);tone(988,.3,'sine',.06);tone(1319,.5,'sine',.05)}
function toast(x){var e=$('toast');e.textContent=x;e.classList.remove('show');void e.offsetWidth;e.classList.add('show')}
function zone(x){var e=$('zone');e.textContent=x;e.classList.remove('show');void e.offsetWidth;e.classList.add('show');flash=.5;[0,4,7,12,16].forEach(function(m,k){setTimeout(function(){tone(440*Math.pow(2,m/12),.7,'sine',.06)},k*110)})}
function shower(){for(var k=0;k<8;k++)burst(P.x+(Math.random()-.5)*300,P.y-Math.random()*300,Math.random()*360,10,140)}
function eggs(ps){if(score>=10)ach('ten');if(score>=30)ach('thirty');
 if(ps<42&&score>=42){floats.push({x:P.x,y:P.y-60,t:'宇宙的答案 · 42',h:200,l:1.8});shower();ach('egg');[0,4,7,12,16].forEach(function(m,k){setTimeout(function(){tone(440*Math.pow(2,m/12),.6,'sine',.07)},k*90)})}
 if(ps<100&&score>=100){burst(P.x,P.y,48,60,220);flash=1;shake=8;floats.push({x:P.x,y:P.y-60,t:'✦ 超新星 ✦',h:48,l:2});ach('egg')}
 if(shoot&&shoot.l>0&&shoot.x>-10&&shoot.x<GW+10){shoot.l=0;score+=2;setScore();floats.push({x:P.x,y:P.y-44,t:'许愿成真 +2',h:200,l:1.4});tone(1568,.5,'sine',.07);ach('wish')}}
function shootU(dt){if(shoot&&shoot.l>0){shoot.x+=shoot.vx*dt;shoot.y+=shoot.vy*dt;shoot.l-=dt/2.6}if(state==='play'){wishT-=dt;if(wishT<=0){wishT=16+Math.random()*16;shoot={x:GW+40,y:cam+HL*(.1+Math.random()*.3),vx:-250,vy:90,l:1}}}}
function eggT(){eggN++;var te=$('ttl');te.classList.remove('hit');void te.offsetWidth;te.classList.add('hit');tone(500+eggN*120,.15,'triangle',.05);if(eggN>=5){if(!st.egg){st.egg=1;st.u[5]=1;sv('st',st);ach('egg');toast('🐱 彩蛋：喵星皮肤已解锁')}else toast('喵～')}}
function endRun(){st.runs++;st.stars+=maxId;for(var k=1;k<SK.length;k++){if(unl(k)&&!st.u[k]){st.u[k]=1;newly.push('解锁皮肤：'+SK[k].n)}}sv('st',st);$('nw').textContent=newly.join(' · ');slow=.5;var e=$('fs'),t1=performance.now(),tg=score;(function f(){var k=Math.min(1,(performance.now()-t1)/700);e.textContent=Math.round(tg*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)})()}
function vgc(col,a){var c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d'),r=Math.hypot(W,H)/2,gr=x.createRadialGradient(W/2,H/2,r*.55,W/2,H/2,r);gr.addColorStop(0,'rgba('+col+',0)');gr.addColorStop(1,'rgba('+col+','+a+')');x.fillStyle=gr;x.fillRect(0,0,W,H);return c}
function mkVG(){NB=document.createElement('canvas');NB.width=Math.ceil(W/4);NB.height=Math.ceil(H/4);VG=vgc('3,2,15',.6);VG2=vgc('255,190,60',.45)}
var colHid=[];
function openCol(){paused=true;colHid=[];['start','over'].forEach(function(id){if(!$(id).hidden){colHid.push(id);$(id).hidden=true}});$('col').hidden=false;tab('sk')}
function closeCol(){paused=false;$('col').hidden=true;colHid.forEach(function(id){$(id).hidden=false});colHid=[]}
function tab(k){['sk','st','ac'].forEach(function(x){$('p_'+x).hidden=x!==k;$('t_'+x).className=x===k?'on':''});
 if(k==='sk')$('p_sk').innerHTML=SK.map(function(z,i){var u=unl(i);return '<button class="sk'+(i===st.skin?' on':'')+(u?'':' lock')+'" data-i="'+i+'"><i style="background:linear-gradient(135deg,hsl('+z.th+',80%,55%),hsl('+z.tr+',90%,65%))"></i><span><b>'+(u||i<5?z.n:'???')+'</b><small>'+(u?(i===st.skin?'使用中':'点击使用'):'🔒 '+NEED[i])+'</small></span></button>'}).join('');
 if(k==='st')$('p_st').innerHTML='<div class="al"><small>已发现 '+dc()+' / 12，集齐解锁「棱镜」皮肤</small></div><div class="grid">'+STARN.map(function(n,i){var d=st.d[i];return '<div class="sd"><i style="background:'+(d?'radial-gradient(circle,hsl('+i*30+',100%,85%),hsl('+i*30+',90%,50%) 60%,transparent 72%)':'rgba(255,255,255,.08)')+'"></i>'+(d?n:'?')+'</div>'}).join('')+'</div>';
 if(k==='ac'){var h='';for(var id in AN){var ok=st.ach[id],hid=id==='egg'&&!ok;h+='<div class="al">'+(ok?'✅ ':'🔒 ')+(hid?'???':AN[id])+'<small>'+(hid?'隐藏成就':AD[id])+'</small></div>'}$('p_ac').innerHTML=h}}
function rkI(v){return v<=5?0:v<=15?1:v<=30?2:3}
function rank(v){return ['星海微光','逐星旅人','星轨织梦者','银河领航员'][rkI(v)]}
function setSt(){var a=[];if(combo>=5)a.push('✦ 织梦狂热 ×'+combo);else if(combo>=2)a.push('连击 ×'+combo);if(shield)a.push('✦ 星盾守护');else if(dust>0)a.push('✦ 星尘 '+dust+'/3');$('status').textContent=a.join('  ');$('status').className=combo>=5?'fever':''}
function rescue(){var b=null,bd=1e9;stars.forEach(function(q){var dd=Math.hypot(q.x-P.x,q.y-P.y);if(q.y-cam>-40&&q.y-cam<HL&&dd<bd){bd=dd;b=q}});if(!b)b=stars[0];ach('shield');shield=0;setSt();P.fly=false;P.cur=b;b.stay=0;P.a=Math.atan2(P.y-b.y,P.x-b.x);P.or=b.r+30;P.dir=1;prot=.6;flash=1;shake=7;tone(500,.4,'sine',.1,900);tone(750,.4,'triangle',.06,1200);vib(30)}
function glow(x,y,r,h,a){var k=Math.round((((h%360)+360)%360)/30)%12;g.globalAlpha=Math.min(a,1);g.drawImage(GS[k],x-r,y-r,r*2,r*2);g.globalAlpha=1}
function draw(){
var h0=SKN.th+Math.min(score,70)*2.4;g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';
var bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'hsl('+h0+',55%,7%)');bg.addColorStop(1,'hsl('+(h0+45)+',65%,17%)');g.fillStyle=bg;g.fillRect(0,0,W,H);
g.globalCompositeOperation='lighter';
var nc=NB.getContext('2d'),nw=NB.width,nh=NB.height;nc.globalCompositeOperation='source-over';nc.clearRect(0,0,nw,nh);nc.globalCompositeOperation='lighter';for(i=0;i<3;i++){var nx=W*(.2+.3*i)+Math.sin(t*.1+i*2)*30,ny=((H*(.25+.3*i)-cam*sc*.05*(i+1))%(H*1.2)+H*1.2)%(H*1.2)-H*.1,ng=nc.createRadialGradient(nx*.25,ny*.25,0,nx*.25,ny*.25,W*.1875);ng.addColorStop(0,'hsla('+(h0+50+i*40)+',90%,55%,'+(.2+beat*.09)+')');ng.addColorStop(1,'hsla('+(h0+50+i*40)+',90%,40%,0)');nc.fillStyle=ng;nc.fillRect(0,0,nw,nh)}g.drawImage(NB,0,0,W,H);
for(i=0;i<bgs.length;i++){var b=bgs[i],yy=((b.y*H-cam*sc*b.z*.35)%H+H)%H;g.fillStyle='rgba(255,255,255,'+(b.z*.7*(.6+.4*Math.sin(t*2+i)))+')';if(fv()){g.fillRect(b.x*W-.6,yy-b.z*16,1.2,b.z*16)}else{g.beginPath();g.arc(b.x*W,yy,b.z*1.5,0,6.283);g.fill()}}
g.setTransform(dpr*sc,0,0,dpr*sc,dpr*(ox+(Math.random()-.5)*shake),-dpr*(cam*sc+(Math.random()-.5)*shake));
var hint=null;if(score===0&&state==='play'&&!P.fly&&stars[1]){var hx=stars[1].x-P.x,hy=stars[1].y-P.y,ux0=-Math.sin(P.a)*P.dir,uy0=Math.cos(P.a)*P.dir;if(ux0*hx+uy0*hy>0&&Math.abs(ux0*hy-uy0*hx)<=stars[1].r+6)hint=stars[1]}
links.forEach(function(l){var gr=g.createLinearGradient(l.a.x,l.a.y,l.b.x,l.b.y),al=l.sk?l.l*.95:l.l*.5,li=l.sk?82:70;gr.addColorStop(0,'hsla('+l.a.hue+',90%,'+li+'%,'+al+')');gr.addColorStop(1,'hsla('+l.b.hue+',90%,'+li+'%,'+al+')');g.strokeStyle=gr;g.lineWidth=l.sk?3.6:2;g.beginPath();g.moveTo(l.a.x,l.a.y);g.lineTo(l.b.x,l.b.y);g.stroke()});
stars.forEach(function(q){if(q.y-cam<-120||q.y-cam>HL+120)return;var on=q===P.cur;
 g.setLineDash([4,7]);g.lineDashOffset=-t*8;g.lineWidth=on?2.6:1.4;g.strokeStyle='hsla('+q.hue+',90%,75%,'+(on?.7:.28)+')';g.beginPath();g.arc(q.x,q.y,q.r,0,6.283);g.stroke();g.setLineDash([]);
 glow(q.x,q.y,q.r*.9,q.hue,.55+(on?.25:0));glow(q.x,q.y,13,q.hue,1);g.strokeStyle='hsla('+q.hue+',100%,88%,.45)';g.lineWidth=1;g.beginPath();g.moveTo(q.x-15-beat*8,q.y);g.lineTo(q.x+15+beat*8,q.y);g.moveTo(q.x,q.y-15-beat*8);g.lineTo(q.x,q.y+15+beat*8);g.stroke();
 if(q.type==='pulse'){var cr=on&&q.stay>1.2,k2=cr?Math.min((q.stay-1.2)/2,1):0;g.lineWidth=cr?3:1.5;g.strokeStyle=cr?'rgba(255,70,150,'+(.5+.5*Math.sin(t*14))+')':'rgba(255,90,170,.45)';g.beginPath();g.arc(q.x,q.y,q.r+10-k2*(q.r+4),0,6.283);g.stroke()}
 if(q.type==='drift'){g.setLineDash([2,6]);g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(q.bx-38,q.y);g.lineTo(q.bx+38,q.y);g.stroke();g.setLineDash([]);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(q.bx-39,q.y-5,2,10);g.fillRect(q.bx+37,q.y-5,2,10)}
 if(q===hint){g.lineWidth=4;g.strokeStyle='rgba(255,255,255,'+(.4+.4*Math.sin(t*8))+')';g.beginPath();g.arc(q.x,q.y,q.r+5,0,6.283);g.stroke()}
 if(q.pulse>0){g.lineWidth=3;g.strokeStyle='hsla('+q.hue+',100%,80%,'+q.pulse*.8+')';g.beginPath();g.arc(q.x,q.y,q.r+(1-q.pulse)*60,0,6.283);g.stroke()}});
if(ox>20){var nr=P.x<30||P.x>GW-30,lg=g.createLinearGradient(0,cam,0,cam+HL),c0=nr?'rgba(255,110,110,0)':'rgba(170,200,255,0)',c1=nr?'rgba(255,110,110,.4)':'rgba(170,200,255,.16)';lg.addColorStop(0,c0);lg.addColorStop(.5,c1);lg.addColorStop(1,c0);g.strokeStyle=lg;g.lineWidth=1.5;g.beginPath();g.moveTo(-20,cam);g.lineTo(-20,cam+HL);g.moveTo(GW+20,cam);g.lineTo(GW+20,cam+HL);g.stroke()}
if(shoot&&shoot.l>0){var sg=g.createLinearGradient(shoot.x,shoot.y,shoot.x+shoot.vx*.35,shoot.y+shoot.vy*.35);sg.addColorStop(0,'rgba(255,255,255,'+Math.min(1,shoot.l*2)+')');sg.addColorStop(1,'rgba(160,200,255,0)');g.strokeStyle=sg;g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(shoot.x,shoot.y);g.lineTo(shoot.x+shoot.vx*.35,shoot.y+shoot.vy*.35);g.stroke();glow(shoot.x,shoot.y,14,200,Math.min(1,shoot.l*2))}
orbs.forEach(function(o){if(o.y-cam<-60||o.y-cam>HL+60)return;glow(o.x,o.y,20,180,.9);g.save();g.translate(o.x,o.y);g.rotate(t*2);g.fillStyle='#bff';g.fillRect(-4,-4,8,8);g.restore()});
ring.forEach(function(r){g.lineWidth=3;g.strokeStyle='hsla(45,100%,70%,'+r.l+')';g.beginPath();g.arc(r.x,r.y,30+(1-r.l)*110,0,6.283);g.stroke();g.strokeStyle='hsla(300,100%,75%,'+r.l*.7+')';g.beginPath();g.arc(r.x,r.y,18+(1-r.l)*150,0,6.283);g.stroke()});
g.textAlign='center';g.font='bold 15px -apple-system,sans-serif';floats.forEach(function(f){g.fillStyle='hsla('+f.h+',100%,78%,'+Math.min(1,f.l*1.6)+')';g.fillText(f.t,f.x,f.y-(1-f.l)*40)});
if(trail.length>1){g.lineCap='round';for(i=1;i<trail.length;i++){var a=trail[i-1],c=trail[i];g.strokeStyle='hsla('+((fv()||SKN.rb)?(t*240+i*14)%360:(h0+SKN.tr)+i*1.5)+',100%,'+(60+c.l*25)+'%,'+c.l*.9+')';g.lineWidth=1+c.l*5;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}}
parts.forEach(function(p){g.fillStyle='hsla('+p.h+',100%,75%,'+p.l+')';g.beginPath();g.arc(p.x,p.y,1+p.l*2.4,0,6.283);g.fill()});
if(state!=='over'){if(!P.fly&&state==='play'){var ux=-Math.sin(P.a)*P.dir,uy=Math.cos(P.a)*P.dir,bx=P.x+ux*90,by=P.y+uy*90,bg2=g.createLinearGradient(P.x,P.y,bx,by);bg2.addColorStop(0,'rgba(255,255,255,.75)');bg2.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=bg2;g.lineWidth=2;g.lineCap='round';g.beginPath();g.moveTo(P.x,P.y);g.lineTo(bx,by);g.stroke()}
 glow(P.x,P.y,22,(h0+SKN.tr),.9);if(SKN.ears){g.fillStyle='#ffd1e8';g.beginPath();g.moveTo(P.x-5,P.y-2);g.lineTo(P.x-4.5,P.y-10);g.lineTo(P.x-.5,P.y-5);g.moveTo(P.x+5,P.y-2);g.lineTo(P.x+4.5,P.y-10);g.lineTo(P.x+.5,P.y-5);g.fill()}
if(shield){glow(P.x,P.y,34,180,.6);g.lineWidth=2;g.strokeStyle='rgba(120,255,240,.8)';g.beginPath();g.arc(P.x,P.y,16,0,6.283);g.stroke()}g.fillStyle='#fff';g.beginPath();g.arc(P.x,P.y,5,0,6.283);g.fill()}
g.setTransform(dpr,0,0,dpr,0,0);g.globalCompositeOperation='source-over';g.drawImage(VG,0,0);if(fv()){g.globalAlpha=.5+.25*Math.sin(t*6);g.globalCompositeOperation='lighter';g.drawImage(VG2,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'}
if(flash>0){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle='rgba(180,255,255,'+flash*.35+')';g.fillRect(0,0,cv.width,cv.height)}
}
function loop(now){var dt=Math.min((now-last)/1000||0,.05);last=now;t+=dt;shake*=Math.pow(.05,dt);flash=Math.max(0,flash-dt*3);beat*=Math.pow(.03,dt);if(paused){}else if(hitstop>0)hitstop-=dt;else{var sd=slow>0?.35:1;slow=Math.max(0,slow-dt);update(dt*sd);shootU(dt*sd)}draw();requestAnimationFrame(loop)}
/* input & ui */
document.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('button'))return;if(paused)return;if(e.target.id==='ttl'){e.preventDefault();eggT();return}e.preventDefault();tap()},{passive:false});
addEventListener('keydown',function(e){if(e.code==='Escape'&&paused){closeCol();return}if(paused)return;if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(state==='over'){if(t-deadAt>.5)again()}else tap()}});
function again(){$('copy').textContent='复制战绩';reset();state='play';$('over').hidden=true}
$('again').addEventListener('click',function(){if(t-deadAt>.4)again()});
$('copy').addEventListener('click',function(){var tx='我在「星轨织梦」织出 '+score+' 分，最高连击 ×'+maxCombo+'，称号「'+rank(score)+'」';var cb=$('copy');function ok(){cb.textContent='已复制';setTimeout(function(){cb.textContent='复制战绩'},1500)}function fb(){try{var a=document.createElement('textarea');a.value=tx;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();ok()}catch(e){cb.textContent='复制失败'}}try{navigator.clipboard.writeText(tx).then(ok,fb)}catch(e){fb()}});
function mt(){$('mute').textContent=muted?'🔇 静音':'🔊 声音'}mt();
$('mute').addEventListener('click',function(){muted=!muted;sv('mute',muted?1:0);mt();if(muted)bgStop();else{tone(660,.15,'sine',.08);bgStart()}});
document.addEventListener('visibilitychange',function(){last=performance.now();if(AC){try{document.hidden?AC.suspend():AC.resume()}catch(e){}}});
['sk','st','ac'].forEach(function(k){$('t_'+k).addEventListener('click',function(){tab(k)})});
$('p_sk').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var i=+b.getAttribute('data-i');if(unl(i)){st.skin=i;SKN=SK[i];sv('st',st);tone(660,.2,'sine',.06);tab('sk')}});
$('colbtn').addEventListener('click',openCol);$('cclose').addEventListener('click',closeCol);$('col').addEventListener('click',function(e){if(e.target===this)closeCol()});document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(b&&b.blur)b.blur()});
$('best').textContent='最佳 '+best;state='ready';reset();requestAnimationFrame(loop);
})();
