/* 시나리오 1「가치 증명」 전 단계
   도입 장면(급정거·비형) → 열차 서바이벌 → 김남운 입장 → 열차 대전(가로 측면) → 다리 달리기(세로 스크롤)
   → 씨-커맨더가 다리를 부순다 → 빛의 다리 웨이브 서바이벌 → 유중혁 장면 → 도깨비 상점 → 씨-커맨더 뱃속 → 탈출
   글로 때우지 않고 장면으로 보여 주며, 글은 원작에도 있는 시스템창만 한 번에 하나씩 띄운다.
   게임 본문은 건드리지 않고 reset / startWave / endWave / step / jOver / jEnd / hurtP를 감싸서 끼어든다.
   배경은 본문 draw()의 맨 처음에서 부르는 window.SCBG()에 그린다. 캐릭터·배경 그림은 모두 임시 도형이다(도트로 교체 예정).
   숫자는 모두 임시값이다 (밸런스는 모든 시나리오를 만든 뒤에 맞춘다). */
(function(){
"use strict";
if(typeof reset!=='function'||typeof step!=='function'||typeof startWave!=='function'||typeof jOver!=='function'||typeof jEnd!=='function'||typeof mkE!=='function'||typeof spawn!=='function'||typeof hurtP!=='function')return;

var CFG={
 /* 글 속도 */
 tps:15,          /* 시스템창 글자가 나오는 속도(글자/초) — 낮을수록 천천히 */
 /* 열차 */
 surv:40,         /* 열차 서바이벌 시간(초) */
 car:75,          /* 김남운 대전 제한 시간(초) */
 sacAt:70,        /* 대전 남은 시간이 이 값 이하가 되면 알주머니 등장 */
 sacHp:2,         /* 알 하나를 깨는 데 필요한 타격 수 */
 eggEvery:7,eggMax:3,coinEgg:150,eggLives:15,healMax:2,
 coinBug:50,coinMine:500,mineAt:26,mineHold:45, /* 빛의 다리: 마인 김남운이 나오는 시각, 유중혁이 올 때까지 버티는 시간 */
 stunMe:.9,stunThem:2.8,knHp:170,dmg:2,dmgStag:7, /* 김남운 체력 / 기본 타격 / 패링 직후 틈 타격 */
 coinKn:1600,
 tele:.7,knCd:.85,parryWin:.22,stagT:1.2,
 /* 다리 */
 crumble:.075,crumbleWait:2.5, /* 다리 붕괴 속도(화면 높이/초)와 시작 전 여유(초) */
 bridgeLen:3000,bcap:13,obsGap:430,edgeAt:.3,
 /* 빛의 다리 */
 lightEdge:.20,lightYc:.94,xpRate:.45, /* 빛의 다리: 버티는 시간(초), 경험치 배율 */
 /* 뱃속 */
 ventR:78,
 breakTaps:14,
 price:100,priceHeal:120,priceShield:150,priceHp:300,priceHpUp:150,priceEdge:250,
 /* 성좌(레벨업 능력 선택) — 지금은 서바이벌 구간에서 기존 방식 그대로 켠다. 개편 때 이 한 줄만 고치면 된다 */
 seongjwaOn:true
};
var Q={ph:null};
var on=function(){return !!(window.SC&&window.SC.no===1&&!window.SC.free)};
var hk=function(){return st==='play'&&J.hold>0&&J.hk==='sc'};
var cl=function(v){return Math.max(0,Math.min(1,v))};
var now=function(){return performance.now()};
var sm=function(v){v=cl(v);return v*v*(3-2*v)};
var seg=function(t,a,b){return cl((t-a)/(b-a))};
var nlOld=null;
function setNl(b){
 if(typeof D==='undefined')return;
 if(b){if(nlOld==null)nlOld=D.nl||0;D.nl=1}
 else if(nlOld!=null){D.nl=nlOld;nlOld=null}
}

/* ================= 효과음 (코드로 만든 임시 소리) ================= */
var AC=null;
function sfx(k){
 try{
  if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C()}
  if(AC.state==='suspended')AC.resume();
  var t=AC.currentTime;
  var tone=function(f,s,d,type,g){var o=AC.createOscillator(),v=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+s);v.gain.setValueAtTime(.0001,t+s);v.gain.exponentialRampToValueAtTime(g||.16,t+s+.012);v.gain.exponentialRampToValueAtTime(.0001,t+s+d);o.connect(v);v.connect(AC.destination);o.start(t+s);o.stop(t+s+d+.03)};
  if(k==='buy'){tone(1318,0,.12,'triangle');tone(1760,.07,.22,'triangle');tone(2637,.13,.32,'sine',.07)}
  else if(k==='coin'){tone(1568,0,.1,'triangle',.12);tone(2093,.06,.2,'triangle',.1)}
  else if(k==='no'){tone(190,0,.14,'square',.08);tone(140,.1,.2,'square',.08)}
  else if(k==='ok'){tone(523,0,.12,'triangle');tone(659,.1,.12,'triangle');tone(784,.2,.34,'triangle')}
  else if(k==='use'){tone(660,0,.1);tone(990,.08,.22)}
  else if(k==='sys'){tone(880,0,.08,'sine',.06);tone(1175,.07,.14,'sine',.05)}
 }catch(e){}
}

var _reset=window.reset,_sw=window.startWave,_ew=window.endWave,_step=window.step,_jOver=window.jOver,_jEnd=window.jEnd,_hurt=window.hurtP;

/* ================= 본문 연결 ================= */
window.reset=function(){setNl(false);ctlShow(false);closeItems();_reset.apply(this,arguments);try{if(on())begin();else Q={ph:null}}catch(e){Q={ph:null};console.error(e)}};
window.startWave=function(){_sw.apply(this,arguments);if(on()){spawnQ=[];ban=null;wave=1}};
if(typeof _ew==='function')window.endWave=function(){if(on()&&Q.ph)return;return _ew.apply(this,arguments)};
/* 보호막: 상점에서 산 보호막은 피격을 대신 받아 준다 */
window.hurtP=function(){
 if(on()&&Q.shield>0&&st==='play'&&pl.inv<=0&&!dash){
  Q.shield--;pl.inv=.9;sfx('use');burst(pl.x,pl.y,18,'#8fe9ff');shake=Math.max(shake,.25);
  J.msg={s:'보호막이 피해를 막았다 ('+Q.shield+')',c:'#8fe9ff',t:now(),d:1200};return;
 }
 /* 김남운 대결: 두 번 맞아야 체력 1이 닳는다 */
 if(on()&&Q.ph==='duel'&&st==='play'&&pl.inv<=0&&!dash){
  Q.hitN=(Q.hitN||0)+1;
  if(Q.hitN%2===1){pl.inv=.9;sfx('no');burst(pl.x,pl.y,14,'#fff');shake=Math.max(shake,.35);J.msg={s:'버텼다 — 한 번 더 맞으면 체력이 닳는다',c:'#ffb3bd',t:now(),d:1200};return}
 }
 return _hurt.apply(this,arguments);
};

function begin(){
 Q={ph:null,bg:'car',coins:0,egg:0,eggs:[],heals:0,kills:0,bug:0,quest:null,own:{mu:0,sp:0,hl:0,sd:0,mh:0,atk:0},mucus:0,spikes:0,shield:0,xp0:null,knKilled:0};
 closeShop();closeItems();setNl(false);
 playScene('intro');
}
function go(n){
 Q.ph=n;Q.t=0;pl.inv=Math.max(pl.inv,1.5);hold=0;aim=false;
 setNl(n==='bridge'||n==='mine'||n==='sea'||(!CFG.seongjwaOn&&(n==='surv'||n==='light')));
 if(n==='bridge'||n==='mine'||n==='sea'){if(Q.xp0==null&&typeof xp!=='undefined')Q.xp0=xp}else Q.xp0=null;
 if(n==='surv')initSurv();else if(n==='duel')initDuel();else if(n==='bridge')initBridge();else if(n==='sea')initSea();
 else if(n==='light')initLight();else if(n==='shop')initShop();else if(n==='belly')initBelly();else if(n==='break')initBreak();
}
function leave(){Q.ph=null;setNl(false);ctlShow(false);closeItems();st='sel';if(window.SCN)SCN.open()}
function dieNow(msg){
 if(msg)J.msg={s:msg,c:'#ff8a9a',t:now(),d:2600};
 setNl(false);ctlShow(false);closeItems();
 pl.hp=0;J.hk=null;J.hold=0;st='over';overT=0;aim=false;burst(pl.x,pl.y,60,'#f45');shake=.8;
}
function sdt(rd){return rd*(hs>0?.03:(slow?.2:1))}
function clampPl(x0,x1,y0,y1){pl.x=Math.max(x0+12,Math.min(x1-12,pl.x));pl.y=Math.max(y0,Math.min(y1,pl.y))}
function cnt(){var n=0;for(var i=0;i<E.length;i++)if(!E[i].dead)n++;return n}
function freezeXp(){
 if(typeof Xo!=='undefined')Xo.length=0;
 if(typeof xp!=='undefined'&&Q.xp0!=null)xp=Q.xp0;
}
function wipe(){E=[];Bu=[];Xo=[];spawnQ=[]}

/* ================= 장면 엔진 (타임라인 연출 — 탭하면 건너뛴다) ================= */
var SCS={};
function playScene(id){
 Q.ph='scene';Q.scn={id:id,t0:now()};J.hk='sc';J.hold=J.hm=9999;pl.inv=Math.max(pl.inv,3);ctlShow(false);closeItems();
}
function sceneDone(){
 var id=Q.scn.id,nx=SCS[id]&&SCS[id].next;
 if(typeof nx==='function')nx();else if(nx)go(nx);
}

/* ================= 시스템창 (원작 시나리오 창 — 한 번에 하나, 천천히) ================= */
var SYS={
 main:{c:'#4fe',l:[['[메인 시나리오 #1 — 가치 증명]','#7ff',22,1],['분류: 메인 · 난이도: F','#9fb0d6',16],['클리어 조건: 하나 이상의 생명체를 죽이시오.','#fff',17]]},
 sub:{c:'#4fe',l:[['[서브 시나리오 — 탈출]','#7ff',22,1],['분류: 서브 · 난이도: E','#9fb0d6',16],['클리어 조건: 끊어진 다리를 건너 옥수역으로 진입하시오.','#fff',16],['보상: 200 코인','#ffe9a0',16]]},
 light:{c:'#ffe9a0',l:[['[데우스 엑스 마키나]','#ffe9a0',22,1],['끊어진 다리 앞에 빛의 다리가 나타났습니다.','#cfe0ff',16],['짝수 명만 건널 수 있습니다.','#fff',16]]},
 hidden:{c:'#ff8a9a',l:[['[히든 시나리오 — 커맨더 슬레이어]','#ff9aa8',22,1],['난이도: A+','#9fb0d6',16],['클리어 조건: 어룡 「바다의 사령관」을 처치하고 위장에서 탈출하시오.','#fff',16],['보상: 9,000 코인','#ffe9a0',16]]},
 hclear:{c:'#ff8a9a',l:[['[히든 시나리오 — 커맨더 슬레이어 클리어]','#ff9aa8',20,1],['보상: 9,000 코인','#ffe9a0',17]]},
 end:{c:'#4fe',l:[['[시나리오 1 — 가치 증명 종료]','#7ff',22,1],['다음 이야기: 옥수역 (준비 중)','#9fb0d6',15]]}
};
function sysChain(list,next){
 Q.ph='sys';Q.sys={list:list,i:0,t0:now(),next:next,done:0};J.hk='sc';J.hold=J.hm=9999;ctlShow(false);closeItems();sfx('sys');
}
function sysTotal(w){var n=0;w.l.forEach(function(r){n+=r[0].length});return n}
function sysTyped(w,e){/* 경과 시간 e초 동안 타이핑된 줄별 글자 수 */
 var n=Math.floor(e*CFG.tps),out=[];
 w.l.forEach(function(r){var k=Math.max(0,Math.min(r[0].length,n));out.push(k);n-=r[0].length+3});/* 줄 사이에 잠깐 쉬는 몫(3글자분) */
 return out;
}
function sysFull(w){return (sysTotal(w)+3*w.l.length)/CFG.tps}
function drawSys(){
 var s=Q.sys,w=SYS[s.list[s.i]],e=(now()-s.t0)/1000,a=cl(e/.4),n=w.l.length;
 x.save();x.textAlign='center';x.textBaseline='middle';
 x.globalAlpha=1;x.fillStyle='rgba(2,3,10,'+(.55*a)+')';x.fillRect(0,0,W,H);
 var bw=Math.min(W-28,520),gap=Math.min(40,H*.1),bh=n*gap+60,bx=(W-bw)/2,by=H/2-bh/2;
 x.globalAlpha=a;x.fillStyle='rgba(8,14,34,.93)';x.strokeStyle=w.c;x.lineWidth=2;
 x.beginPath();x.roundRect(bx,by,bw,bh,12);x.fill();x.stroke();
 var ty=sysTyped(w,e-.4);
 for(var i=0;i<n;i++){var l=w.l[i];if(ty[i]<=0)continue;T(l[0].slice(0,ty[i]),W/2,by+30+gap*(i+.5),l[2]||17,l[1]||'#fff',a,l[3],bw-26)}
 if(e-.4>=sysFull(w)+.2)T('탭하여 계속',W/2,by+bh-18,13,'#ffe9a0',.55+.4*Math.sin(e*5),1);
 x.restore();
}
function sysTap(){
 var s=Q.sys,w=SYS[s.list[s.i]],e=(now()-s.t0)/1000-.4;
 if(e<sysFull(w)){s.t0=now()-(.4+sysFull(w)+.25)*1000;return}   /* 첫 탭: 글을 끝까지 보여 줌 */
 if(e<sysFull(w)+.2)return;
 s.i++;s.t0=now();sfx('sys');
 if(s.i>=s.list.length)J.hold=.0001;
}
function T(s,px,py,fs,col,al,bold,maxW){
 x.globalAlpha=al;var f=fs;x.font=(bold?'bold ':'')+f+'px system-ui,sans-serif';
 if(maxW)while(f>10&&x.measureText(s).width>maxW){f--;x.font=(bold?'bold ':'')+f+'px system-ui,sans-serif'}
 x.fillStyle=col;x.fillText(s,px,py);
}

/* ================= 퀘스트 창 (우측 상단 작게 — 시야를 가리지 않는다) ================= */
var QUESTS={
 main:{t:'[메인 시나리오 #1 — 가치 증명]',r:['분류: 메인 · 난이도: F','클리어 조건: 하나 이상의 생명체를 죽이시오.'],
  p:function(){var n=lives();return '잡은 생명체 '+n+(n?'  ✔ 조건 달성':'  (1 이상 필요)')}},
 sub:{t:'[서브 시나리오 — 탈출]',r:['분류: 서브 · 난이도: E','클리어 조건: 끊어진 다리를 건너 옥수역으로 진입하시오.','보상: 200 코인'],
  p:function(){
   if(Q.ph==='light')return Q.m?'마인 김남운에게서 버텨라':'일행 이동 '+Math.round(cl(Q.l.prog)*100)+'%';
   if(Q.ph==='sea')return '진행 100%';
   return '진행 '+Math.round(cl(Q.b.adv/CFG.bridgeLen)*100)+'%'}},
 hidden:{t:'[히든 시나리오 — 커맨더 슬레이어]',r:['난이도: A+','클리어 조건: 어룡 「바다의 사령관」을 처치하고 위장에서 탈출하시오.','보상: 9,000 코인'],
  p:function(){return '씨-커맨더 활력 '+Math.max(0,Math.ceil(Q.V))+'%'}}
};
function wrap(s,maxW){
 var out=[],cur='';for(var i=0;i<s.length;i++){var t=cur+s[i];if(x.measureText(t).width>maxW&&cur){out.push(cur);cur=s[i]}else cur=t}
 if(cur)out.push(cur);return out;
}
function lives(){return (Q.bug||0)+(Q.egg||0)*CFG.eggLives+(Q.knKilled?1:0)}
function coinBox(y){
 var s='코인 '+(Q.coins||0);
 x.save();x.font='bold 14px system-ui,sans-serif';x.textAlign='left';x.textBaseline='middle';
 var w=x.measureText(s).width+38,x0=W-16-w;
 x.globalAlpha=.8;x.fillStyle='#14102a';x.strokeStyle='#ffd45e';x.lineWidth=1.5;x.beginPath();x.roundRect(x0,y,w,28,8);x.fill();x.stroke();
 x.globalAlpha=1;x.fillStyle='#ffd45e';x.beginPath();x.arc(x0+15,y+14,7,0,6.28);x.fill();x.fillStyle='#8a6a10';x.fillRect(x0+13.5,y+10,3,8);
 x.fillStyle='#ffe9a0';x.fillText(s,x0+28,y+15);x.restore();
}
function drawQuest(){
 var q=QUESTS[Q.quest];if(!q){coinBox(76);return}
 var w=Math.min(212,W*.55),pad=8,x0=W-16-w,y0=76,iw=w-pad*2;
 x.save();x.textAlign='left';x.textBaseline='middle';
 x.font='11px system-ui,sans-serif';var rows=[];q.r.forEach(function(r){wrap(r,iw).forEach(function(l){rows.push(l)})});
 x.font='bold 12px system-ui,sans-serif';var tl=wrap(q.t,iw);
 var hasT=(Q.ph==='surv'||Q.ph==='duel'),h=pad*2+tl.length*15+rows.length*14+20+(hasT?26:0);
 x.globalAlpha=.62;x.fillStyle='#08122a';x.strokeStyle='#4fe';x.lineWidth=1.5;x.beginPath();x.roundRect(x0,y0,w,h,8);x.fill();x.stroke();
 var py=y0+pad+7;x.globalAlpha=1;x.font='bold 12px system-ui,sans-serif';x.fillStyle='#7ff';tl.forEach(function(l){x.fillText(l,x0+pad,py);py+=15});
 x.font='11px system-ui,sans-serif';x.fillStyle='#cfd8f5';rows.forEach(function(l){x.fillText(l,x0+pad,py);py+=14});
 py+=4;x.font='bold 12px system-ui,sans-serif';x.fillStyle=lives()?'#8bff9a':'#ffe9a0';x.fillText(q.p(),x0+pad,py);
 if(hasT){var left=Math.max(0,Q.left),tot=Math.ceil(left),red=left<10&&((Date.now()/250)|0)%2;py+=22;x.font='bold 18px system-ui,sans-serif';x.fillStyle=red?'#ff4d4d':'#fff';x.fillText('⏱ '+Math.floor(tot/60)+':'+String(tot%60).padStart(2,'0'),x0+pad,py)}
 x.restore();
 coinBox(y0+h+6);
}

/* ================= 조작 (열차 대전 전용: 키보드 + 화면 버튼) ================= */
var Ctl={l:0,r:0,c:0,jump:0,parry:0,dash:0,atk:0,heal:0};
var ctlEl=null;
function ensureCtl(){
 if(ctlEl)return;
 var css=document.createElement('style');
 css.textContent=
 '#sccar{position:fixed;inset:0;z-index:3;display:none;pointer-events:none;-webkit-user-select:none;user-select:none}'+
 '#sccar button{position:absolute;pointer-events:auto;width:62px;height:62px;border-radius:16px;border:1.5px solid rgba(110,230,255,.8);background:rgba(14,22,56,.55);color:#fff;font:700 12px system-ui,sans-serif;touch-action:none;-webkit-tap-highlight-color:transparent;line-height:1.15;padding:0}'+
 '#sccar button b{display:block;font-size:21px;font-weight:700}'+
 '#sccar button.dn{background:rgba(70,150,200,.7)}';
 document.head.appendChild(css);
 ctlEl=document.createElement('div');ctlEl.id='sccar';
 var B=[['l','A','◀',14,14,'L'],['c','S','앉기',84,14,'L'],['r','D','▶',154,14,'L'],['jump','W','점프',84,84,'L'],
  ['atk','J','공격',84,14,'R'],['parry','K','패링',14,14,'R'],['heal','🏪 L','회복',14,84,'R']];
 B.forEach(function(d){
  var b=document.createElement('button');b.innerHTML='<b>'+d[1]+'</b>'+d[2];
  b.style.bottom=d[4]+'px';b.style[d[5]==='L'?'left':'right']=d[3]+'px';
  var hold_=(d[0]==='l'||d[0]==='r'||d[0]==='c');
  var set=function(v,e){e.preventDefault();e.stopPropagation();if(v&&(d[0]==='l'||d[0]==='r'))tap2(d[0]);if(hold_)Ctl[d[0]]=v;else if(v)Ctl[d[0]]=1;b.classList.toggle('dn',!!v)};
  b.addEventListener('pointerdown',function(e){set(1,e)});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){b.addEventListener(n,function(e){set(0,e)})});
  b.addEventListener('contextmenu',function(e){e.preventDefault()});
  if(d[0]==='heal'){b.style.width='132px';b.style.height='44px';b.style.borderColor='#ffd45e';b.id='scheal';b.innerHTML='🏪 회복 <span style="color:#ffe9a0">'+CFG.priceHeal+'코인</span> <span class="hn">×'+CFG.healMax+'</span>'}
  if(d[0]==='heal')b.style.display='none'; /* 상점 버튼으로 통합 */
  ctlEl.appendChild(b);
 });
 document.body.appendChild(ctlEl);
}
function ctlShow(v){
 if(!ctlEl){if(!v)return;ensureCtl()}
 ctlEl.style.display=v?'block':'none';
 if(!v){Ctl.l=Ctl.r=Ctl.c=Ctl.jump=Ctl.parry=Ctl.dash=Ctl.atk=Ctl.heal=0}
}
var KM={KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyS:'c',ArrowDown:'c',KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyJ:'atk',KeyZ:'atk',KeyK:'parry',KeyX:'parry',KeyL:'heal'};
var lastTap={l:0,r:0};
function tap2(m){var t=now();if(t-lastTap[m]<280){Ctl.dash=m==='l'?-1:1;lastTap[m]=0}else lastTap[m]=t}
var WASD={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'};
addEventListener('keydown',function(e){
 if(!on())return;
 if(WASD[e.code]&&typeof K!=='undefined')K[WASD[e.code]]=1; /* 한글 자판이어도 이동되게 */
 if(!(Q.ph==='duel'&&st==='play'&&J.hold<=0))return;
 var m=KM[e.code];if(!m)return;
 e.preventDefault();e.stopImmediatePropagation();
 if((m==='l'||m==='r')&&!e.repeat)tap2(m);
 if(m==='l'||m==='r'||m==='c')Ctl[m]=1;else if(!e.repeat)Ctl[m]=1;
},true);
addEventListener('keyup',function(e){
 if(WASD[e.code]&&typeof K!=='undefined')K[WASD[e.code]]=0;
 var m=KM[e.code];
 if(m==='l'||m==='r'||m==='c')Ctl[m]=0;
},true);
addEventListener('blur',function(){Ctl.l=Ctl.r=Ctl.c=0});

/* ================= 2단계: 열차 서바이벌 (원래 게임 방식 — 위에서 내려다본다) ================= */
/* 잡몹을 플레이어 쪽으로 조금 더 빠르게 */
function thinXp(){ /* 경험치 구슬을 일부만 남긴다 */
 for(var i=(typeof Xo!=='undefined'?Xo.length:0)-1;i>=0;i--){var o=Xo[i];if(o.sc1)continue;if(Math.random()<CFG.xpRate)o.sc1=1;else Xo.splice(i,1)}
}
function boost(v,rd){thinXp();var dt=sdt(rd);for(var i=0;i<E.length;i++){var e=E[i];if(e.dead||e.k!=='gr')continue;var dx=pl.x-e.x,dy=pl.y-e.y,d=Math.hypot(dx,dy)||1;e.x+=dx/d*v*dt;e.y+=dy/d*v*dt}}
function carRectTop(){var cw=Math.min(W*.78,560);return{x0:(W-cw)/2,x1:(W+cw)/2,cw:cw}}
function initSurv(){
 Q.bg='carTop';Q.quest='main';Q.left=CFG.surv;Q.bug=0;Q.kills=0;Q.coins=0;Q.spent=0;wipe();ctlShow(false);
 pl.x=W/2;pl.y=H*.62;
 var r=carRectTop(),n=r.cw<380?9:13,ps=[],i;
 for(i=0;i<n;i++){
  var px,py,k=0;do{px=r.x0+24+Math.random()*(r.cw-48);py=30+Math.random()*(H-60);k++}while(k<20&&Math.hypot(px-pl.x,py-pl.y)<110);
  ps.push({x:px,y:py,a:Math.random()*6.28,t:Math.random()*2,stun:0,hunt:i%3===0,full:0,got:0,c:['#8a93b8','#a58d7a','#7a9a8a','#9a7f9f'][i%4]});
 }
 Q.sv={ps:ps,bugs:[],sp:0,stun:0,safe:1,sx:0,sy:0,lost:0,pop:[]};
 for(i=0;i<5;i++)spawnBug();
 ban={s:'[메뚜기를 잡아라] 사람은 돌진으로 기절',l:3.4};
}
function spawnBug(){
 var r=carRectTop(),px=r.x0+20+Math.random()*(r.cw-40),py=60+Math.random()*(H-120);
 Q.sv.bugs.push({x:px,y:py,fx:px,fy:py,tx:px,ty:py,j:0,t:.3+Math.random()*.7,h:0});
}
function catchBug(i){
 var S=Q.sv,b=S.bugs[i];S.bugs.splice(i,1);Q.bug++;Q.coins+=CFG.coinBug;
 if(Q.bug===1){Q.kills=1;J.msg={s:'[살해 조건을 달성했습니다.]',c:'#8bff9a',t:now(),d:2600};sfx('ok')}else sfx('coin');
 S.pop.push({x:b.x,y:b.y,s:'+'+CFG.coinBug,c:'#ffe9a0',l:.8});burst(b.x,b.y,10,'#bfff7a');
}
/* 기절시킨 사람이 들고 있던 메뚜기를 되찾는다 */
function takeBack(p){
 var n=p.got;p.got=0;p.full=6;if(!Q.bug){Q.kills=1;J.msg={s:'[살해 조건을 달성했습니다.]',c:'#8bff9a',t:now(),d:2600}}
 Q.bug+=n;Q.coins+=CFG.coinBug*n;Q.sv.lost-=n;Q.sv.pop.push({x:p.x,y:p.y-26,s:'되찾음! +'+CFG.coinBug*n,c:'#8bff9a',l:1});sfx('coin');burst(p.x,p.y,14,'#bfff7a');
}
/* 돌진 경로에 걸린 사람은 기절, 메뚜기는 잡는다 */
function survDash(x0,y0,x1,y1){
 var S=Q.sv,i;
 for(i=0;i<S.ps.length;i++){var p=S.ps[i];if(p.stun<=0&&sd(p.x,p.y,x0,y0,x1,y1)<24){p.stun=CFG.stunThem;burst(p.x,p.y,10,'#ffe9a0');shake=Math.max(shake,.2);sfx('use');if(p.got)takeBack(p)}}
 for(i=S.bugs.length-1;i>=0;i--)if(sd(S.bugs[i].x,S.bugs[i].y,x0,y0,x1,y1)<26)catchBug(i);
}
function stSurv(rd){
 var r=carRectTop(),S=Q.sv,dt=sdt(rd),i,j,p,b;
 Q.left-=rd;
 S.sp-=dt;if(S.sp<=0){S.sp=.95;if(S.bugs.length<7)spawnBug()}
 if(S.safe>0)S.safe-=dt;
 /* 내가 기절하면 그 자리에 묶인다 */
 if(S.stun>0){S.stun-=dt;pl.x=S.sx;pl.y=S.sy;dash=null}
 clampPl(r.x0,r.x1,16,H-14);
 for(i=0;i<S.bugs.length;i++){
  b=S.bugs[i];
  if(b.j>0){b.j-=dt;var u=1-Math.max(0,b.j)/.28;b.x=b.fx+(b.tx-b.fx)*u;b.y=b.fy+(b.ty-b.fy)*u;b.h=Math.sin(u*Math.PI)*18}
  else{b.h=0;b.t-=dt;if(b.t<=0){
   var near=Math.hypot(b.x-pl.x,b.y-pl.y)<90,a=near?Math.atan2(b.y-pl.y,b.x-pl.x)+(Math.random()-.5)*1.6:Math.random()*6.28,d=50+Math.random()*60;
   b.fx=b.x;b.fy=b.y;b.tx=Math.max(r.x0+14,Math.min(r.x1-14,b.x+Math.cos(a)*d));b.ty=Math.max(40,Math.min(H-40,b.y+Math.sin(a)*d));b.j=.28;b.t=.5+Math.random()*.7}}
 }
 for(i=S.bugs.length-1;i>=0;i--){b=S.bugs[i];if(S.stun<=0&&b.h<12&&Math.hypot(b.x-pl.x,b.y-pl.y)<18)catchBug(i)}
 for(i=0;i<S.ps.length;i++){
  p=S.ps[i];
  if(p.stun>0){p.stun-=dt;continue}
  if(p.full>0)p.full-=dt;
  var tg=null,best=120;
  if(p.hunt&&p.full<=0)for(j=0;j<S.bugs.length;j++){var dd=Math.hypot(S.bugs[j].x-p.x,S.bugs[j].y-p.y);if(dd<best){best=dd;tg=S.bugs[j]}}
  var sp=55;
  if(tg){p.a=Math.atan2(tg.y-p.y,tg.x-p.x);sp=62}else{p.t-=dt;if(p.t<=0){p.t=.6+Math.random()*1.4;p.a=Math.random()*6.28}}
  p.x+=Math.cos(p.a)*sp*dt;p.y+=Math.sin(p.a)*sp*dt;
  if(p.x<r.x0+16||p.x>r.x1-16)p.a=Math.PI-p.a;
  if(p.y<30||p.y>H-30)p.a=-p.a;
  p.x=Math.max(r.x0+16,Math.min(r.x1-16,p.x));p.y=Math.max(30,Math.min(H-30,p.y));
  if(tg&&tg.h<12&&Math.hypot(tg.x-p.x,tg.y-p.y)<14){S.bugs.splice(S.bugs.indexOf(tg),1);p.full=6;p.got++;S.lost++;S.pop.push({x:p.x,y:p.y-24,s:'뺏김!',c:'#ff9a9a',l:.9})}
  if(S.stun<=0&&S.safe<=0&&!dash&&Math.hypot(p.x-pl.x,p.y-pl.y)<23){
   var an=Math.atan2(pl.y-p.y,pl.x-p.x);
   S.sx=Math.max(r.x0+12,Math.min(r.x1-12,pl.x+Math.cos(an)*22));S.sy=Math.max(16,Math.min(H-14,pl.y+Math.sin(an)*22));
   S.stun=CFG.stunMe;S.safe=CFG.stunMe+1;pl.x=S.sx;pl.y=S.sy;shake=Math.max(shake,.45);sfx('no');
  }
 }
 for(i=S.pop.length-1;i>=0;i--){S.pop[i].l-=rd;S.pop[i].y-=30*rd;if(S.pop[i].l<=0)S.pop.splice(i,1)}
 if(Q.left<=0){Q.left=0;wipe();playScene('knEnter')}
}

/* ================= 3단계: 열차 대전 (가로 측면) — 피하고, 패링하고, 때린다 ================= */
function SS(){return Math.max(.65,Math.min(1.5,Math.min(W/820,H/560)))}
function FY(){return Math.round(Math.max(H*.62,Math.min(H*.80,H-176)))}
function initDuel(){
 Q.bg='car';Q.quest='main';Q.left=CFG.car;Q.hitN=0;Q.eggs=[];Q.egg=0;Q.eggT=0;Q.heals=0;healLabel();Q.bug=Q.bug||0;Q.coins=Math.max(0,Q.bug*CFG.coinBug-(Q.spent||0));Q.kills=Q.bug>0?1:0;Q.flash=0;Q.parries=0;Q.knKilled=0;
 wipe();
 Q.p={x:W*.26,yo:0,vy:0,crouch:0,face:1,dashT:0,dashCd:0,parryT:0,parryCd:0,dd:1,atkT:0,atkCd:0,hit:0};
 Q.kn={x:W*.72,face:-1,dir:-1,s:'idle',t:1.2,type:'',done:0,last:'',hp:CFG.knHp,mh:CFG.knHp,fl:0,chain:[],tx:0,hits:0,p2:0};Q.shots=[];
 ctlShow(true);healLabel();
 ban={s:'[열차 칸] 피하고, 패링하고, 쳐라',l:3};
}
function zoneOf(k,t){
 var S=SS(),fy=FY(),d=k.dir;
 if(t==='slam')return{x0:k.tx-85*S,x1:k.tx+85*S,y0:fy-28*S,y1:fy};
 if(t==='knifeH'||t==='knifeL'){var e0=d>0?k.x:0,e1=d>0?W:k.x;return t==='knifeH'?{x0:e0,x1:e1,y0:fy-66*S,y1:fy-56*S}:{x0:e0,x1:e1,y0:fy-18*S,y1:fy-10*S}}
 if(t==='high'){var a=k.x+d*14*S,b=a+d*100*S;return{x0:Math.min(a,b),x1:Math.max(a,b),y0:fy-100*S,y1:fy-52*S}}
 if(t==='low'){var a2=k.x+d*14*S,b2=a2+d*112*S;return{x0:Math.min(a2,b2),x1:Math.max(a2,b2),y0:fy-26*S,y1:fy}}
 return{x0:k.x-24*S,x1:k.x+24*S,y0:fy-56*S,y1:fy};
}
function pRect(){
 var S=SS(),fy=FY(),p=Q.p,h=(p.crouch?44:78)*S;
 return{x0:p.x-13*S,x1:p.x+13*S,y0:fy-p.yo-h,y1:fy-p.yo};
}
function hitPl(){
 var S=SS(),p=Q.p,k=Q.kn;
 pl.x=p.x;pl.y=FY()-p.yo-30*S;hurtP();
 p.x+=k.dir*46*S;
}
function knTele(ty,t){
 var k=Q.kn;k.type=ty;k.s='tele';k.t=t;k.done=0;
 if(ty==='slam')k.tx=Math.max(60,Math.min(W-60,Q.p.x));
}
function knPick(ad){
 var k=Q.kn,S=SS(),T0=CFG.tele*(k.p2?.75:1),r=Math.random(),ty;
 if(ad>210*S)ty=r<.35?'lunge':r<.6?'slam':r<.8?'knifeH':'knifeL';
 else ty=r<.2?'high':r<.4?'low':r<.55?'lunge':r<.72?'slam':r<.82?'knifeH':r<.9?'knifeL':'high';
 if(ty===k.last&&ty!=='lunge')ty=(ty==='high'?'low':'high');
 k.last=ty;k.chain=[];
 /* 연속기: 상단·하단을 섞어 2~3번 */
 if((ty==='high'||ty==='low')&&Math.random()<(k.p2?.8:.45)){var n=k.p2?2:1;for(var i=0;i<n;i++)k.chain.push(Math.random()<.5?'high':'low')}
 knTele(ty,T0);
}
function kStep(rd){
 var S=SS(),fy=FY(),k=Q.kn,p=Q.p,dx=p.x-k.x,ad=Math.abs(dx),i;
 k.t-=rd;if(k.fl>0)k.fl-=rd;
 if(!k.p2&&k.hp<=k.mh*.5){k.p2=1;k.chain=[];k.s='rest';k.t=.9;shake=.8;J.fl={c:'#c0203a',t:now(),a:.5};J.msg={s:'[김남운이 폭주합니다.]',c:'#ff6a7a',t:now(),d:2200}}
 if(k.s==='idle'){
  k.face=dx>=0?1:-1;k.dir=k.face;
  if(ad>96*S)k.x+=k.face*(k.p2?200:145)*S*rd;
  if(k.hits>=4){k.hits=0;k.x-=k.face*150*S;knTele(Math.random()<.5?'knifeH':'knifeL',.45);k.chain=['lunge']}
  else if(k.t<=0)knPick(ad);
 }else if(k.s==='tele'){
  if(k.t>.25&&k.type!=='slam'){k.face=dx>=0?1:-1;k.dir=k.face}
  if(k.t<=0){
   k.s='act';k.t=k.type==='lunge'?.45:k.type==='slam'?.34:.2;k.sx=k.x;k.st0=k.t;
   if(k.type==='knifeH'||k.type==='knifeL'){var h=k.type==='knifeH'?61:14;Q.shots.push({x:k.x+k.dir*24*S,y:fy-h*S,vx:k.dir*(k.p2?760:620)*S,hi:k.type==='knifeH'});sfx('use')}
  }
 }else if(k.s==='act'){
  if(k.type==='lunge'){k.x+=k.dir*(k.p2?700:580)*S*rd;actHit()}
  else if(k.type==='slam'){
   var u=cl(1-k.t/k.st0);k.x=k.sx+(k.tx-k.sx)*u;k.air=Math.sin(u*Math.PI)*120*S;
   if(k.t<=0){k.air=0;k.x=k.tx;shake=Math.max(shake,.6);burst(k.tx,fy,26,'#ff8a6a');actHit()}
  }else if(k.type!=='knifeH'&&k.type!=='knifeL')actHit();
  if(k.t<=0&&k.s==='act'){
   if(k.chain.length){knTele(k.chain.shift(),k.p2?.3:.42);k.face=p.x>=k.x?1:-1;k.dir=k.face}
   else{k.s='rest';k.t=k.p2?.4:.62}
  }
 }else if(k.s==='rest'){
  if(k.t<=0){k.s='idle';k.t=CFG.knCd*(.6+Math.random()*.7)*(k.p2?.6:1)}
 }else if(k.s==='stag'){
  if(k.t<=0){k.s='idle';k.t=.5}
 }
 k.x=Math.max(40,Math.min(W-40,k.x));
 /* 던진 칼: 앉거나(상단) 점프(하단)로 피하고, 패링하면 되돌려 친다 */
 for(i=Q.shots.length-1;i>=0;i--){
  var s=Q.shots[i];s.x+=s.vx*rd;var pr=pRect();
  if(s.x>pr.x0&&s.x<pr.x1&&s.y>pr.y0&&s.y<pr.y1){
   if(p.parryT>0){Q.shots.splice(i,1);Q.parries++;burst(s.x,s.y,14,'#8fe9ff');sfx('use');knHurt(CFG.dmgStag);if(Q.ph!=='duel')return;continue}
   if(p.dashT<=0){Q.shots.splice(i,1);if(pl.inv<=0){pl.x=p.x;pl.y=fy-p.yo-30*S;hurtP()}continue}
  }
  if(s.x<-40||s.x>W+40)Q.shots.splice(i,1);
 }
}
function actHit(){
 var k=Q.kn,p=Q.p,z=zoneOf(k,k.type),pr=pRect();
 if(k.done)return;
 if(pr.x1<z.x0||pr.x0>z.x1||pr.y1<z.y0||pr.y0>z.y1)return;
 if(p.parryT>0){
  k.done=1;p.parryT=0;p.parryCd=0;Q.flash=.35;Q.parries++;
  if(!k.chain.length){k.s='stag';k.t=CFG.stagT} /* 연속기는 마지막 타를 받아쳐야 틈이 생긴다 */
  burst(k.x+k.dir*30,FY()-60*SS(),22,'#8fe9ff');shake=Math.max(shake,.35);sfx('use');
  J.msg={s:'[패링 성공]',c:'#8fe9ff',t:now(),d:900};
  return;
 }
 if(p.dashT>0)return;
 k.done=1;
 if(pl.inv<=0)hitPl();
}
function spawnEgg(){
 var S=SS(),i,px,k=0,bad=1;
 while(bad&&k++<30){
  px=40+Math.random()*(W-80);bad=Math.abs(px-Q.p.x)<90*S;
  for(i=0;i<Q.eggs.length;i++)if(Math.abs(px-Q.eggs[i].x)<50*S)bad=1;
 }
 Q.eggs.push({x:px,r:13*S,hp:CFG.sacHp,fl:0});
 if(!Q.egg&&Q.eggs.length===1)J.msg={s:'[메뚜기 알 발견 — 깨야 생명체로 인정됩니다]',c:'#bfff7a',t:now(),d:3200};
}
function smashEgg(e){
 var S=SS(),fy=FY(),first=!lives();
 Q.eggs.splice(Q.eggs.indexOf(e),1);Q.egg++;Q.kills+=CFG.eggLives;Q.coins+=CFG.coinEgg;sfx('coin');
 burst(e.x,fy-12*S,24,'#a6d44a');shake=Math.max(shake,.3);
 J.msg={s:first?'[살해 조건을 달성했습니다.]':'[생명체 +'+CFG.eggLives+' · +'+CFG.coinEgg+' 코인]',c:'#bfff7a',t:now(),d:1800};
}
function knHurt(d){
 var k=Q.kn,S=SS();k.hp-=d;if(k.s==='idle')k.hits++;k.fl=.12;k.x+=Q.p.face*3*S;
 burst(k.x,FY()-60*S,6,'#ff6a7a');shake=Math.max(shake,d>3?.35:.1);
 if(k.hp<=0){k.hp=0;knKill()}
}
function knKill(){
 Q.knKilled=1;Q.kills+=1;Q.coins+=CFG.coinKn;sfx('coin');ctlShow(false);wipe();
 burst(Q.kn.x,FY()-60,40,'#ff4d6d');J.fl={c:'#fff',t:now(),a:.6};
 playScene('knDown');
}
function stDuel(rd){
 var S=SS(),fy=FY(),p=Q.p,k=Q.kn,dir=(Ctl.r?1:0)-(Ctl.l?1:0),grounded=(p.yo<=0&&p.vy<=0);
 Q.left-=rd;if(Q.flash>0)Q.flash-=rd;
 if(Ctl.heal){Ctl.heal=0;buyHeal()}
 p.crouch=(Ctl.c&&grounded&&p.dashT<=0)?1:0;
 if(Ctl.jump){Ctl.jump=0;if(grounded&&p.dashT<=0){p.vy=660*S;p.yo=.01;p.crouch=0}}
 if(Ctl.parry){Ctl.parry=0;if(p.parryCd<=0&&p.dashT<=0&&p.atkT<=0){p.parryT=CFG.parryWin;p.parryCd=.6}}
 if(Ctl.dash){var dd=Ctl.dash;Ctl.dash=0;if(p.dashCd<=0&&p.dashT<=0){p.dashT=.18;p.dashCd=.9;p.dd=dd;p.crouch=0;p.atkT=0}}
 if(Ctl.atk){Ctl.atk=0;if(p.atkCd<=0&&p.dashT<=0&&p.parryT<=0){p.atkT=.14;p.atkCd=.38;p.hit=0;if(!dir){var tg=k.x;Q.eggs.forEach(function(e){if(Math.abs(e.x-p.x)<Math.abs(tg-p.x))tg=e.x});p.face=tg>=p.x?1:-1}}}
 if(p.dashT>0){p.dashT-=rd;p.x+=p.dd*780*S*rd}
 else p.x+=dir*(p.crouch?80:(p.atkT>0?150:235))*S*rd;
 if(p.yo>0||p.vy>0){p.vy-=2000*S*rd;p.yo+=p.vy*rd;if(p.yo<=0){p.yo=0;p.vy=0}}
 p.parryT=Math.max(0,p.parryT-rd);p.parryCd=Math.max(0,p.parryCd-rd);p.dashCd=Math.max(0,p.dashCd-rd);p.atkCd=Math.max(0,p.atkCd-rd);
 p.x=Math.max(30,Math.min(W-30,p.x));
 if(dir)p.face=dir;else if(p.atkT<=0&&p.parryT<=0)p.face=k.x>=p.x?1:-1;
 /* 타격 판정 */
 if(p.atkT>0){
  p.atkT-=rd;
  if(!p.hit){
   var f=p.face,ax0=Math.min(p.x+f*8*S,p.x+f*72*S),ax1=Math.max(p.x+f*8*S,p.x+f*72*S),ay0=fy-p.yo-(p.crouch?40:70)*S,ay1=fy-p.yo-6*S;
   var kx0=k.x-20*S,kx1=k.x+20*S,ky0=fy-96*S,ky1=fy;
   if(ax1>=kx0&&ax0<=kx1&&ay1>=ky0-(k.air||0)&&ay0<=ky1-(k.air||0)){p.hit=1;knHurt(k.s==='stag'?CFG.dmgStag:CFG.dmg);if(Q.kn.hp<=0)return}
   for(var j=Q.eggs.length-1;j>=0;j--){
    var s=Q.eggs[j],sy=fy-12*S;
    if(ax1>=s.x-s.r&&ax0<=s.x+s.r&&ay1>=sy-s.r&&ay0<=sy+s.r){p.hit=1;s.hp--;s.fl=.12;burst(s.x,sy,8,'#a6d44a');shake=Math.max(shake,.15);sfx('use');if(s.hp<=0)smashEgg(s)}
   }
  }
 }
 kStep(rd);
 if(Q.left<=CFG.sacAt){Q.eggT-=rd;if(Q.eggT<=0){Q.eggT=CFG.eggEvery;if(Q.eggs.length<CFG.eggMax)spawnEgg()}}
 for(var q=0;q<Q.eggs.length;q++)if(Q.eggs[q].fl>0)Q.eggs[q].fl-=rd;
 dash=null;aim=false;hold=0;pl.x=-400;pl.y=-400;
 if(Q.left<=0){Q.left=0;duelEnd()}
}
function duelEnd(){
 wipe();ctlShow(false);
 if(!lives()){dieNow('[클리어 조건을 채우지 못했습니다.]');return}
 burst(Q.kn.x,FY()-60,50,'#ff4d6d');J.fl={c:'#fff',t:now(),a:.8};shake=1;
 playScene('knBoom');
}
function healLabel(){
 var b=document.getElementById('scheal');if(!b)return;var left=CFG.healMax-(Q.heals||0);
 b.querySelector('.hn').textContent='×'+left;b.style.opacity=left>0?1:.4;
}
/* 대결 중 도깨비 상점: 코인을 내고 체력 1 회복 (결투마다 정해진 횟수) */
function buyHeal(){
 var m=function(s,c){J.msg={s:s,c:c,t:now(),d:1400}};
 if((Q.heals||0)>=CFG.healMax){sfx('no');m('[도깨비 상점] 이번 결투에서는 더 살 수 없습니다.','#ff9a9a');return}
 if(pl.hp>=pl.mh){sfx('no');m('[도깨비 상점] 체력이 이미 가득 찼습니다.','#cfe0ff');return}
 if(Q.coins<CFG.priceHeal){sfx('no');m('[도깨비 상점] 코인이 부족합니다.','#ff9a9a');return}
 Q.coins-=CFG.priceHeal;pl.hp++;Q.hitN=0;Q.heals=(Q.heals||0)+1;healLabel();sfx('coin');m('[도깨비 상점] 체력 1 회복','#8bff9a');burst(Q.p.x,FY()-40,16,'#8bff9a');
}
function openClear(){
 pl.hp=pl.mh; /* 김남운전이 끝나면 체력을 가득 채운다 */
 var rows=[['[메인 시나리오 #1 — 가치 증명 클리어]','#7ff',22,1]];
 var rec=[];if(Q.bug)rec.push('메뚜기 '+Q.bug);if(Q.egg)rec.push('알 '+Q.egg*CFG.eggLives);if(Q.knKilled)rec.push('김남운 1');
 rows.push(['처치 기록: '+rec.join(' + ')+' (생명체 '+lives()+')','#cfe0ff',16]);
 rows.push(['획득 코인: '+Q.coins,'#ffe9a0',16]);
 SYS.mclear={c:'#4fe',l:rows};
 sysChain(['mclear','sub'],'bridge');
}

/* ================= 4단계: 다리 달리기 (세로 스크롤 — 플레이어가 직접 위로 달린다) ================= */
function bridgeRect(){var bw=Math.min(W*.88,620);return{x0:W/2-bw/2,x1:W/2+bw/2,bw:bw}}
function bridgeVoidY(){return (Q.b&&Q.b.vy!=null)?Q.b.vy:H*.94}  /* 무너진 곳의 윗선(화면 좌표) */
function initBridge(){
 Q.bg='bridge';Q.quest='sub';Q.b={adv:0,sp2:1.2,edge:null,obs:[],nextAt:380,vy:H*.98,t:0};
 wipe();pl.x=W/2;pl.y=H*.72;ctlShow(false);
 ban={s:'다리가 무너진다, 달려라',l:3};
}
function spawnDemon(from){
 var r=bridgeRect(),k=Math.random()<.08?'ch':'gr',px,py;
 if(from==='top'){px=r.x0+24+Math.random()*(r.bw-48);py=-20}
 else if(from==='side'){px=Math.random()<.5?r.x0+14:r.x1-14;py=Q.l.edge+40+Math.random()*(Q.l.yc-Q.l.edge-100)}
 else{px=r.x0+30+Math.random()*(r.bw-60);py=Q.l.yc-8}
 var e=mkE(k,px,py);e.c='#9a86c9';if(k==='gr')e.r=11;e.hp=e.mh=1;E.push(e);
}
function genObs(){
 var r=bridgeRect(),L=[],w1=70+Math.random()*50,h1=110+Math.random()*40;
 var two=(r.bw>=400&&Math.random()<.45);
 if(two){
  var w2=70+Math.random()*40,gapw=Math.max(180,r.bw-w1-w2-20-Math.random()*60);
  var a=r.x0+8+Math.random()*Math.max(0,r.bw-16-w1-w2-gapw);
  L.push({x0:a,x1:a+w1,y0:-170,y1:-170+h1});
  L.push({x0:a+w1+gapw,x1:a+w1+gapw+w2,y0:-150,y1:-150+h1*.9});
 }else{
  var a2=r.x0+8+Math.random()*(r.bw-16-w1);
  L.push({x0:a2,x1:a2+w1,y0:-170,y1:-170+h1});
 }
 L.forEach(function(o){o.t=Math.random()<.5?0:1;Q.b.obs.push(o)});
}
function pushOut(o,rr){
 if(pl.x<o.x0-rr||pl.x>o.x1+rr||pl.y<o.y0-rr||pl.y>o.y1+rr)return;
 var l=pl.x-(o.x0-rr),r2=(o.x1+rr)-pl.x,t=pl.y-(o.y0-rr),b=(o.y1+rr)-pl.y,m=Math.min(l,r2,t,b);
 if(m===l)pl.x=o.x0-rr;else if(m===r2)pl.x=o.x1+rr;else if(m===t)pl.y=o.y0-rr;else pl.y=o.y1+rr;
}
function stBridge(rd){
 var b=Q.b,dt=sdt(rd),p=cl(b.adv/CFG.bridgeLen),y0=H*.56,r=bridgeRect(),i,d=0;
 b.t+=dt;
 /* 다리는 플레이어가 무엇을 하든 일정한 속도로 무너져 올라온다 */
 if(b.t>CFG.crumbleWait)b.vy-=Math.max(42,H*CFG.crumble)*dt;
 /* 카메라: 위로 달린 만큼만 따라간다(돌진해도 부드럽게). 가만히 있으면 화면은 움직이지 않는다 */
 if(pl.y<y0&&b.adv<CFG.bridgeLen){
  var want=Math.min(y0-pl.y,CFG.bridgeLen-b.adv);
  d=Math.min(want,Math.max(260,want*7)*rd);
  pl.y+=d;b.adv+=d;b.vy+=d;
  window.shiftWorld(0,d); /* 장판·불길·이펙트까지 전부 함께 내린다 (core.js) */
  for(i=0;i<b.obs.length;i++){b.obs[i].y0+=d;b.obs[i].y1+=d}
 }
 b.vy=Math.min(b.vy,H*1.04);
 b.obs=b.obs.filter(function(o){return o.y0<H+80});
 /* 잡몹: 약하고 위에서 계속 내려온다 (경험치 없음) */
 b.sp2-=dt;if(b.adv<CFG.bridgeLen-420&&b.sp2<=0){b.sp2=1.0-.45*p;if(cnt()<CFG.bcap)spawnDemon('top')}
 if(b.adv>=b.nextAt&&b.adv<CFG.bridgeLen-700){genObs();b.nextAt+=CFG.obsGap*(.8+Math.random()*.5)}
 /* 끝부분까지는 멀쩡한 다리다. 도착하면 씨-커맨더가 나타난 뒤에야 부서진다 */
 clampPl(r.x0,r.x1,16,H-14);
 for(i=0;i<b.obs.length;i++)pushOut(b.obs[i],11);
 clampPl(r.x0,r.x1,16,H-14);
 /* 무너진 곳에 빠진 것은 떨어진다 */
 for(i=0;i<E.length;i++)if(E[i].y>b.vy+6)E[i].dead=1;
 freezeXp();
 if(!dash&&pl.y>b.vy-6){
  if(typeof D!=='undefined'&&D.god)pl.y=b.vy-10;
  else{dieNow('[무너지는 다리에서 떨어졌습니다.]');return}
 }
 if(b.adv>=CFG.bridgeLen-1&&pl.y<H*.52){wipe();go('sea')}
}

/* ================= 4.5단계: 씨-커맨더가 나타나 다리를 부순다 ================= */
function initSea(){
 Q.bg='bridge';Q.quest='sub';
 if(!Q.b)initBridge();
 Q.b.adv=CFG.bridgeLen;Q.b.edge=null;Q.b.vy=H*.94;
 Q.s={t:0,deb:[],next:3.6,n:0,m1:0,m2:0,end:0};
 wipe();ctlShow(false);ban=null;
}
function edgeNow(){var s=Q.s;if(!s)return null;var k=sm((s.t-5.6)/3.6);return k<=0?null:(-12+(H*CFG.edgeAt+12)*k)}
function stSea(rd){
 var s=Q.s,b=Q.b,r=bridgeRect(),i;s.t+=rd;
 if(s.t>.6)shake=Math.max(shake,.05+.1*cl((s.t-.6)/5));
 if(s.t>=s.next&&s.n<5&&s.t<5.6){
  s.n++;s.next+=.85;
  var ey=H*CFG.edgeAt;s.deb.push({x:r.x0+30+Math.random()*(r.bw-60),y:ey+70+Math.random()*(bridgeVoidY()-ey-130),w:1.0,done:0,sc:0});
 }
 for(i=0;i<s.deb.length;i++){
  var q=s.deb[i];
  if(!q.done){q.w-=rd;if(q.w<=0){q.done=1;q.sc=2.2;burst(q.x,q.y,24,'#8a8fa8');shake=Math.max(shake,.5);if(!dash&&Math.hypot(pl.x-q.x,pl.y-q.y)<48+9)hurtP()}}
  else if(q.sc>0)q.sc-=rd;
 }
 b.edge=edgeNow();clampPl(r.x0,r.x1,b.edge==null?14:b.edge+20,bridgeVoidY()-10);
 for(i=0;i<b.obs.length;i++)pushOut(b.obs[i],11);
 freezeXp();
 if(s.t>=6.4&&!s.end){s.end=1;wipe();playScene('seaBreak')}
}

/* ================= 5단계: 빛의 다리 (웨이브 서바이벌 — 원래 게임 방식, 경험치 정상) ================= */
function lightEdge(){return H*CFG.lightEdge}
function lightYc(){return H*CFG.lightYc}
function initLight(){
 Q.bg='light';Q.quest='sub';Q.m=null;Q.l={t:0,prog:0,sp:.6,edge:lightEdge(),yc:lightYc()};
 wipe();pl.x=W/2;pl.y=H*.62;ctlShow(false);ban=null;
}
/* ----- 빛의 다리 중간: 마인이 된 김남운 (쓰러뜨릴 수 없다. 유중혁이 올 때까지 버틴다) ----- */
function spawnMine(){
 var r=bridgeRect();
 Q.m={x:W/2,y:lightYc()-40,s:'idle',t:1.2,type:'',ang:-Math.PI/2,fl:0,p2:0,chain:0,knives:[],hold:0,say:0};
 burst(Q.m.x,Q.m.y,50,'#b06cff');J.fl={c:'#7a2cff',t:now(),a:.5};shake=1;sfx('no');
 ban={s:'김남운이 마인이 되어 나타났다',l:2.6};
 J.msg={s:'[강적입니다. 살아남으십시오.]',c:'#d8b0ff',t:now(),d:2600};
}
function mineHurt(){if(dash||pl.inv>0)return;var h=pl.hp;hurtP();if(pl.hp<h)pl.inv=Math.max(pl.inv,1.6)}
function mineDash(x0,y0,x1,y1){
 var m=Q.m;if(!m||sd(m.x,m.y,x0,y0,x1,y1)>36)return;
 m.fl=.1;burst(m.x,m.y,8,'#c58cff');sfx('use');
 if(now()-m.say>2500){m.say=now();J.msg={s:'[공격이 통하지 않습니다]',c:'#ff9a9a',t:now(),d:1200}}
}
function mineKnife(a){var m=Q.m;m.knives.push({x:m.x+Math.cos(a)*24,y:m.y+Math.sin(a)*24,a:a})}
function mineTele(ty){var m=Q.m,f=m.p2?.8:1;m.type=ty;m.s='tele';m.t=(ty==='lunge'?.58:ty==='spin'?.55:.46)*f}
function mineStep(rd){
 var m=Q.m,L=Q.l,r=bridgeRect(),dt=sdt(rd),i;
 m.hold+=rd;if(m.fl>0)m.fl-=rd;m.t-=dt;
 var dx=pl.x-m.x,dy=pl.y-m.y,dist=Math.hypot(dx,dy)||1;
 if(!m.p2&&m.hold>=CFG.mineHold/2){m.p2=1;shake=.8;J.fl={c:'#7a2cff',t:now(),a:.45};J.msg={s:'[마인이 폭주합니다.]',c:'#d8b0ff',t:now(),d:1800}}
 if(m.s==='idle'){
  m.ang=Math.atan2(dy,dx);
  if(dist>60){var v=(m.p2?190:150)*dt;m.x+=dx/dist*v;m.y+=dy/dist*v}
  if(m.t<=0){var q=Math.random();mineTele(dist<125?(q<.55?'spin':'lunge'):(q<.55?'lunge':'throw'));m.chain=m.type==='lunge'?(m.p2?2:1):0}
 }else if(m.s==='tele'){
  if(m.type!=='spin'&&m.t>.18)m.ang=Math.atan2(dy,dx);
  if(m.t<=0){
   if(m.type==='throw'){var n=m.p2?3:2;for(i=-n;i<=n;i++)mineKnife(m.ang+i*.28);sfx('use');m.s='rest';m.t=m.p2?.35:.55}
   else{m.s='act';m.t=m.type==='lunge'?.3:.22}
  }
 }else if(m.s==='act'){
  if(m.type==='lunge'){m.x+=Math.cos(m.ang)*870*dt;m.y+=Math.sin(m.ang)*870*dt;if(Math.hypot(pl.x-m.x,pl.y-m.y)<30)mineHurt()}
  else if(Math.hypot(pl.x-m.x,pl.y-m.y)<96)mineHurt();
  if(m.t<=0){if(m.chain>0){m.chain--;mineTele('lunge');m.t=.34;m.ang=Math.atan2(pl.y-m.y,pl.x-m.x)}else{m.s='rest';m.t=m.p2?.35:.6}}
 }else if(m.s==='rest'){
  if(m.t<=0){m.s='idle';m.t=m.p2?.2:.45}
 }
 m.x=Math.max(r.x0+24,Math.min(r.x1-24,m.x));m.y=Math.max(L.edge+40,Math.min(L.yc-30,m.y));
 for(i=m.knives.length-1;i>=0;i--){
  var k=m.knives[i];k.x+=Math.cos(k.a)*370*dt;k.y+=Math.sin(k.a)*370*dt;
  if(Math.hypot(pl.x-k.x,pl.y-k.y)<15&&!dash){mineHurt();m.knives.splice(i,1);continue}
  if(k.x<-30||k.x>W+30||k.y<-30||k.y>H+30)m.knives.splice(i,1);
 }
}
function stLight(rd){
 var L=Q.l,dt=sdt(rd),i;
 L.edge=lightEdge();L.yc=lightYc();L.t+=rd;L.prog=Math.min(1,L.t/(CFG.mineAt+CFG.mineHold));
 L.sp-=dt;
 if(L.sp<=0){
  L.sp=.55-.33*L.prog;
  var cap=Q.m?6:14+Math.floor(14*L.prog); /* 마인 김남운이 있는 동안에는 잡마인이 줄어든다 */
  if(Q.m)L.sp=.9;
  if(cnt()<cap){
   var q=Math.random();spawnDemon(Math.random()<.5?'side':'bottom');
   var e=E[E.length-1];
   if(L.t>8&&q<.16){var ec=mkE('ch',e.x,e.y);E[E.length-1]=ec}
   else if(L.t>18&&q<.28&&!Q.m){var es_=mkE('sh',e.x,e.y);E[E.length-1]=es_}
  }
 }
 boost(Q.m?20:20+45*L.prog,rd);
 var r=bridgeRect();clampPl(r.x0,r.x1,L.edge+20,L.yc-12);
 if(!Q.m&&L.t>=CFG.mineAt)spawnMine();
 if(Q.m){mineStep(rd);if(Q.m.hold>=CFG.mineHold&&st==='play'&&pl.hp>0){wipe();Q.m.knives=[];playScene('yjhKill')}}
}

/* ================= 6단계: 도깨비 상점 (효과음 포함) ================= */
var shop=null;
function ensureShop(){
 if(shop)return;
 var css=document.createElement('style');
 css.textContent=
 '#scshop{position:fixed;inset:0;z-index:4;display:none;flex-direction:column;align-items:center;justify-content:center;background:rgba(4,5,12,.9);color:#dfe8ff;font:14px system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}'+
 '#scshop.on{display:flex}'+
 '#scshop .bx{width:min(94vw,520px);max-height:92vh;overflow-y:auto;box-sizing:border-box;background:rgba(14,18,40,.97);border:1.5px solid #ffb86b;border-radius:12px;padding:14px}'+
 '#scshop h3{margin:0 0 4px;font-size:17px;color:#ffd9a0}'+
 '#scshop .sub{font-size:12px;color:#9fb0d6;margin-bottom:8px}'+
 '#scshop .co{font-size:15px;margin:6px 0 10px;color:#ffe9a0}'+
 '#scshop .it{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;padding:8px 0;border-top:1px solid rgba(255,255,255,.1)}'+
 '#scshop .nm{font-weight:700;font-size:14px}'+
 '#scshop .ds{grid-column:1;font-size:12px;color:#aab6d8}'+
 '#scshop .pr{font-size:12px;color:#ffd9a0;grid-column:1}'+
 '#scshop button{grid-column:2;grid-row:1/4;background:#2a2f55;color:#fff;border:1px solid #ffb86b;border-radius:8px;padding:8px 12px;font:13px system-ui,sans-serif}'+
 '#scshop button.off{opacity:.35}'+
 '#scshop .it.so{opacity:.45}'+
 '#scshop .ok{width:100%;margin-top:12px;background:#ffb86b;color:#1a1020;font-weight:700;font-size:15px;padding:11px;border:0;border-radius:10px;grid-column:auto;grid-row:auto}';
 document.head.appendChild(css);
 shop=document.createElement('div');shop.id='scshop';document.body.appendChild(shop);
 ['pointerdown','pointerup'].forEach(function(n){shop.addEventListener(n,function(e){e.stopPropagation()})});
 shop.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('button');if(!b)return;
  var k=b.dataset.k;
  if(k==='ok'){sfx('ok');closeShop();Q.mucus=Q.own.mu;Q.spikes=Q.own.sp;J.hold=.0001;return}
  var pr=PR[k];
  if(Q.coins>=pr){Q.coins-=pr;Q.own[k]=(Q.own[k]||0)+1;if(k==='mh'){pl.mh++;pl.hp++}sfx('buy');renderShop()}else sfx('no');
 });
}
var PR={};
function renderShop(){
 var o=Q.own;PR={mu:CFG.price,sp:CFG.price,hl:CFG.priceHeal,sd:CFG.priceShield,mh:CFG.priceHp+CFG.priceHpUp*(o.mh||0),atk:CFG.priceEdge};
 function row(k,n,d){var can=Q.coins>=PR[k];return '<div class="it"><div class="nm">'+n+'</div><button data-k="'+k+'" class="'+(can?'':'off')+'">구매</button><div class="ds">'+d+'</div><div class="pr">'+PR[k]+' 코인 · 보유 '+(o[k]||0)+'</div></div>'}
 function sold(n,d){return '<div class="it so"><div class="nm">'+n+'</div><div class="ds">'+d+'</div></div>'}
 shop.innerHTML='<div class="bx"><h3>도깨비 상점</h3><div class="sub">비형의 도깨비 가방 — 씨-커맨더의 뱃속에서도 열린다</div>'+
  '<div class="co">보유 코인 <b>'+Q.coins+'</b></div>'+
  row('mu','망치해마의 점액','소화액을 한 번 막아 준다')+
  row('sp','석돼지의 뾰족한 가시','혈관에 꽂으면 씨-커맨더의 활력이 크게 줄어든다')+
  row('hl','체력 회복','쓰면 체력을 2 회복한다 (뱃속에서 직접 사용)')+
  row('sd','보호막','쓰면 피격을 2번 막아 준다 (뱃속에서 직접 사용)')+
  row('mh','최대 체력 +1','하트가 하나 늘고 바로 채워진다 (살 때마다 값이 오른다)')+
  row('atk','날 벼리기','씨-커맨더의 심장을 벨 때 피해가 늘어난다')+
  sold('「고대 용의 심장」','1,500,000 코인 · 품절')+
  sold('「대악마의 눈」','품절')+
  sold('「백색 순수 별 에너지」','10,000 코인 · 구매 불가')+
  '<button class="ok" data-k="ok">구매 마치기 ▶</button></div>';
}
function closeShop(){if(shop)shop.classList.remove('on')}
function initShop(){
 Q.bg='belly';Q.quest=null;Q.own={mu:0,sp:0,hl:0,sd:0,mh:Q.own.mh||0,atk:0};J.hk='sc';J.hold=J.hm=9999;
 ensureShop();renderShop();shop.classList.add('on');
}

/* ================= 7단계: 씨-커맨더의 뱃속 (웨이브 + 위장의 반응) ================= */
var itemEl=null,itemSig='';
function ensureItems(){
 if(itemEl)return;
 itemEl=document.createElement('div');
 itemEl.style.cssText='position:fixed;left:12px;bottom:14px;z-index:3;display:none;gap:8px;font:700 13px system-ui,sans-serif';
 [['hl','💊 체력 회복'],['sd','🛡 보호막']].forEach(function(d){
  var b=document.createElement('button');b.dataset.k=d[0];b.dataset.n=d[1];
  b.style.cssText='padding:10px 12px;border-radius:12px;border:1.5px solid rgba(255,190,110,.85);background:rgba(30,18,24,.7);color:#fff;touch-action:none';
  b.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();useItem(d[0])});
  itemEl.appendChild(b);
 });
 document.body.appendChild(itemEl);
}
function useItem(k){
 if(!on()||Q.ph!=='belly'||st!=='play'||J.hold>0)return;
 if(k==='hl'){
  if(Q.own.hl>0&&pl.hp<pl.mh){Q.own.hl--;pl.hp=Math.min(pl.mh,pl.hp+2);sfx('use');burst(pl.x,pl.y,16,'#8bff9a');J.msg={s:'체력을 회복했다',c:'#8bff9a',t:now(),d:1000}}else sfx('no');
 }else{
  if(Q.own.sd>0){Q.own.sd--;Q.shield+=2;sfx('use');burst(pl.x,pl.y,16,'#8fe9ff')}else sfx('no');
 }
}
function closeItems(){if(itemEl){itemEl.style.display='none'}itemSig=''}
function syncItems(show){
 ensureItems();itemEl.style.display=show?'flex':'none';
 if(!show)return;
 var sig=[Q.own.hl,Q.own.sd,Q.shield].join();
 if(sig!==itemSig){itemSig=sig;[].forEach.call(itemEl.children,function(b){var k=b.dataset.k;b.textContent=b.dataset.n+' ×'+Q.own[k]+(k==='sd'&&Q.shield?' · 가동 '+Q.shield:'');b.style.opacity=Q.own[k]>0?1:.45})}
}
function vp(v){return{x:v.rx*W,y:v.ry*H}}
function initBelly(){
 Q.bg='belly';Q.quest='hidden';Q.V=100;Q.mucus=Q.own.mu;Q.spikes=Q.own.sp;Q.react=0;Q.mb=1.2;Q.t=0;
 Q.vents=[{rx:.5,ry:.2},{rx:.5,ry:.82},{rx:.14,ry:.52},{rx:.86,ry:.52}].map(function(v,i){v.s='idle';v.t=1+i*.8;v.plug=0;v.plugged=0;return v});
 Q.nodes=[{rx:.22,ry:.3},{rx:.78,ry:.7},{rx:.78,ry:.3},{rx:.22,ry:.7}].map(function(v,i){v.prog=0;v.done=0;v.i=i;return v});
 Q.stage=1;Q.sq={t:0,m:0};Q.tide=null;Q.tideT=7;Q.rings=[];Q.ringT=2;Q.heart=null;
 wipe();pl.x=W/2;pl.y=H*.5;ctlShow(false);
 ban={s:'[위장] 빛나는 혈관을 끊어라 — 벽이 조여 온다',l:3.4};
}
function spawnBellyMob(n,kind){
 for(var i=0;i<n;i++){
  var side=Math.floor(Math.random()*4),px=side===0?-16:side===1?W+16:Math.random()*W,py=side===2?-16:side===3?H+16:Math.random()*H;
  var e=mkE(kind||'gr',px,py);e.c='#c0606f';if(!kind){e.r=11;e.hp=e.mh=1}E.push(e);
 }
}
/* 지금 끊을 수 있는 혈관 (한 번에 하나씩 박동한다) */
function liveNode(){for(var i=0;i<Q.nodes.length;i++)if(!Q.nodes[i].done)return Q.nodes[i];return null}
function heartPos(){return{x:W/2+Math.cos(Q.t*.7)*W*.18,y:H*.46+Math.sin(Q.t*1.1)*H*.14}}
function stBelly(rd){
 var dt=sdt(rd),i,v,n,d;
 Q.t+=rd;
 /* 위장 수축: 벽이 주기적으로 조여 온다. 벽에 닿으면 다친다 */
 Q.sq.t+=dt;var cyc=(Q.sq.t%9)/9,mm=Math.min(W,H)*(.1+.05*Q.stage);
 Q.sq.m=cyc<.55?0:mm*Math.sin((cyc-.55)/.45*Math.PI);
 Q.mb-=dt;if(Q.mb<=0){Q.mb=Math.max(.55,1.5-.35*Q.stage);if(cnt()<8+Q.stage*4){spawnBellyMob(1+(Q.stage>1?1:0));if(Q.stage>1&&Math.random()<.25)spawnBellyMob(1,'ch')}}
 boost(25+15*Q.stage,rd);
 /* 소화액 분출구 */
 for(i=0;i<Q.vents.length;i++){
  v=Q.vents[i];var p=vp(v);d=Math.hypot(pl.x-p.x,pl.y-p.y);
  if(v.plugged)continue;
  v.t-=dt;
  if(v.s==='idle'&&v.t<=0){v.s='warn';v.t=1.0}
  else if(v.s==='warn'&&v.t<=0){v.s='acid';v.t=2.6}
  else if(v.s==='acid'&&v.t<=0){v.s='idle';v.t=1.8}
  if(v.s==='acid'&&d<CFG.ventR)bellyHurt();
  if(d<36){v.plug+=rd/1.6;if(v.plug>=1){v.plugged=1;v.s='idle';burst(p.x,p.y,24,'#c9a37a');shake=Math.max(shake,.3);say('분출구를 막았다.')}}
  else v.plug=Math.max(0,v.plug-rd*.8);
 }
 /* 2단계부터: 소화액 해일 — 틈으로 빠져나가거나 돌진으로 뚫는다 */
 if(Q.stage>=2){
  Q.tideT-=dt;
  if(!Q.tide&&Q.tideT<=0){var dir=Math.random()<.5?1:-1;Q.tide={dir:dir,x:dir>0?-60:W+60,warn:1.3,gap:H*(.2+.6*Math.random())};sfx('no')}
  if(Q.tide){
   var td=Q.tide;
   if(td.warn>0)td.warn-=dt;else{
    td.x+=td.dir*Math.max(260,W*.42)*dt;
    if(Math.abs(pl.x-td.x)<34&&Math.abs(pl.y-td.gap)>68)bellyHurt();
    if(td.x<-80||td.x>W+80){Q.tide=null;Q.tideT=Q.stage>2?7:5.5}
   }
  }
 }
 if(Q.stage<3){
  /* 혈관 끊기: 가시가 있으면 빠르게, 맨손이면 오래 걸린다 */
  n=liveNode();
  if(n){var q=vp(n);d=Math.hypot(pl.x-q.x,pl.y-q.y);
   if(d<38){n.prog+=rd/(Q.spikes>0?1.1:3.2);if(n.prog>=1){
    n.done=1;if(Q.spikes>0)Q.spikes--;Q.V-=15;Q.react++;burst(q.x,q.y,36,'#ff4d6d');Fx.push({a:[q.x,q.y,q.x,q.y],l:.4,w:150,c:'rgba(255,70,100,.4)'});
    shake=Math.max(shake,.9);spawnBellyMob(5);spawnBellyMob(1,'sh');sfx('coin');
    if(Q.react===2){Q.stage=2;Q.tideT=2.5;J.msg={s:'[위장이 뒤집힙니다 — 소화액 해일]',c:'#d8ff7a',t:now(),d:2600}}
    else J.msg={s:'[위장이 요동칩니다]',c:'#ff9aa8',t:now(),d:1600};
    if(!liveNode()){Q.stage=3;Q.heart={hit:-1,fl:0};Q.ringT=2.2;J.fl={c:'#ff2040',t:now(),a:.55};J.msg={s:'[심장이 드러났다 — 돌진으로 베어라]',c:'#ffd0d6',t:now(),d:3200};sfx('ok')}
   }}
   else n.prog=Math.max(0,n.prog-rd*.5);
  }
 }else{
  /* 3단계: 심장을 돌진으로 벤다. 심장은 틈이 뚫린 충격파를 뿜는다 */
  var hp=heartPos(),h=Q.heart;if(h.fl>0)h.fl-=rd;
  if(dash&&h.hit!==dashId&&sd(hp.x,hp.y,dash.x0,dash.y0,pl.x,pl.y)<46){h.hit=dashId;h.fl=.25;Q.V-=5+2*(Q.own.atk||0);shake=Math.max(shake,.6);burst(hp.x,hp.y,30,'#ff4d6d');sfx('coin')}
  if(!dash&&Math.hypot(pl.x-hp.x,pl.y-hp.y)<40)bellyHurt();
  Q.ringT-=dt;if(Q.ringT<=0){Q.ringT=2.1;Q.rings.push({x:hp.x,y:hp.y,r:30,g:Math.random()*6.283});sfx('use')}
 }
 for(i=Q.rings.length-1;i>=0;i--){
  var g=Q.rings[i];g.r+=210*dt;
  var dist=Math.hypot(pl.x-g.x,pl.y-g.y),an=Math.atan2(pl.y-g.y,pl.x-g.x),diff=Math.abs(Math.atan2(Math.sin(an-g.g),Math.cos(an-g.g)));
  if(Math.abs(dist-g.r)<11&&diff>.6)bellyHurt();
  if(g.r>Math.hypot(W,H))Q.rings.splice(i,1);
 }
 var m=Q.sq.m;
 if(m>20&&!dash&&(pl.x<m+8||pl.x>W-m-8||pl.y<m+8||pl.y>H-m-8))bellyHurt();
 clampPl(m*.9,W-m*.9,12+m*.9,H-12-m*.9);
 if(Q.V<=0){Q.V=0;wipe();Q.rings=[];Q.tide=null;burst(W/2,H/2,60,'#ff4d6d');J.fl={c:'#fff',t:now(),a:.6};go('break')}
}
function bellyHurt(){
 if(dash||pl.inv>0)return;
 if(Q.mucus>0){Q.mucus--;pl.inv=1.0;burst(pl.x,pl.y,14,'#9bff7a');sfx('use');say('점액이 막아냈다. 남은 점액 '+Q.mucus)}
 else hurtP();
}

/* ================= 8단계: 탈출 (위벽 뚫기) ================= */
function initBreak(){
 Q.bg='belly';Q.quest=null;Q.taps=0;J.hk='sc';J.hold=J.hm=9999;closeItems();
 J.msg={s:'[씨-커맨더의 활력이 끊어집니다]',c:'#ff8a9a',t:now(),d:2600};
}
function breakHit(){
 Q.taps++;shake=Math.max(shake,.4);sfx('use');
 if(Q.taps>=CFG.breakTaps){
  try{localStorage.setItem('sbc_s1','1')}catch(e){}
  J.fl={c:'#fff',t:now(),a:.9};shake=1;
  playScene('escape');
 }
}
function drawBreak(){
 var t=now()/1000,k=cl(Q.taps/CFG.breakTaps);
 x.save();x.textAlign='center';x.textBaseline='middle';
 var g=x.createRadialGradient(W/2,H/2,20,W/2,H/2,Math.max(W,H)*.7);g.addColorStop(0,'#5a1220');g.addColorStop(1,'#14040a');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(255,120,140,.5)';x.lineWidth=3;
 var n=Math.floor(k*14);for(var i=0;i<n;i++){var a=i*2.399,L=40+(i%5)*26+k*H*.35;x.beginPath();x.moveTo(W/2,H/2);x.lineTo(W/2+Math.cos(a)*L,H/2+Math.sin(a)*L);x.stroke()}
 x.globalAlpha=1;x.fillStyle='#e8d9c0';x.save();x.translate(W/2,H/2+Math.sin(t*30)*(Q.taps?1.5:0));x.rotate(-.6);x.fillRect(-4,-46,8,92);x.beginPath();x.moveTo(-4,-46);x.lineTo(0,-64);x.lineTo(4,-46);x.fill();x.restore();
 T('연타하여 위벽을 뚫어라',W/2,H*.2,22,'#ffe9a0',1,1,W-32);
 x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.15)';x.fillRect(W/2-120,H*.8,240,10);x.fillStyle='#ff6b7a';x.fillRect(W/2-120,H*.8,240*k,10);
 T(Q.taps+' / '+CFG.breakTaps,W/2,H*.8+28,14,'#fff',.9);
 x.restore();
}

function ventHole(v,p,t){
 x.save();x.translate(p.x,p.y);
 x.fillStyle=v.plugged?'#4a3a2e':'#0a0204';x.strokeStyle=v.plugged?'#c9a37a':'#7a2a3a';x.lineWidth=4;x.beginPath();x.arc(0,0,22,0,6.28);x.fill();x.stroke();
 if(v.plugged){x.strokeStyle='#e8d9c0';x.lineWidth=3;x.beginPath();x.moveTo(-8,8);x.lineTo(8,-8);x.moveTo(-8,-8);x.lineTo(8,8);x.stroke()}
 else if(v.s==='warn'){x.strokeStyle='rgba(180,255,90,'+(.4+.5*Math.sin(t*20))+')';x.lineWidth=3;x.beginPath();x.arc(0,0,CFG.ventR*(1-v.t/1.2*.5),0,6.28);x.stroke()}
 else if(v.s==='acid'){x.fillStyle='rgba(150,255,60,.32)';x.beginPath();x.arc(0,0,CFG.ventR,0,6.28);x.fill();x.strokeStyle='rgba(190,255,100,.8)';x.lineWidth=2;x.stroke()}
 if(v.plug>0&&!v.plugged){x.strokeStyle='#ffe9a0';x.lineWidth=4;x.beginPath();x.arc(0,0,30,-1.57,-1.57+6.28*cl(v.plug));x.stroke()}
 x.restore();
}
function bgBelly(){
 var t=now()/1000,i;
 var g=x.createRadialGradient(W/2,H/2,40,W/2,H/2,Math.max(W,H)*.75);g.addColorStop(0,'#4a1520');g.addColorStop(1,'#1c0509');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(255,100,120,'+(.12+.06*Math.sin(t*2))+')';x.lineWidth=3;
 for(i=0;i<9;i++){var a=i*.7+t*.05;x.beginPath();x.moveTo(W/2+Math.cos(a)*W*.15,H/2+Math.sin(a)*H*.15);x.quadraticCurveTo(W/2+Math.cos(a+.3)*W*.35,H/2+Math.sin(a+.3)*H*.35,W/2+Math.cos(a)*W*.6,H/2+Math.sin(a)*H*.6);x.stroke()}
 x.fillStyle='rgba(180,170,150,.18)';for(i=0;i<14;i++){x.fillRect(((i*137+t*14)%W),((i*89+t*9)%H),5+(i%3)*3,4)}
 if(Q.vents)for(i=0;i<Q.vents.length;i++)ventHole(Q.vents[i],vp(Q.vents[i]),t);
 if(Q.nodes)for(i=0;i<Q.nodes.length;i++){
  var n=Q.nodes[i],p=vp(n);x.save();x.translate(p.x,p.y);
  x.fillStyle=n.done?'#ffb3c0':'rgba(255,60,90,'+(.45+.25*Math.sin(t*4+i))+')';x.strokeStyle='#ff9aa8';x.lineWidth=3;x.beginPath();x.arc(0,0,16+(n.done?0:2*Math.sin(t*4+i)),0,6.28);x.fill();x.stroke();
  if(n.done){x.fillStyle='#e8d9c0';x.fillRect(-2,-26,4,34)}
  else if(n.prog>0){x.strokeStyle='#ffe9a0';x.lineWidth=4;x.beginPath();x.arc(0,0,26,-1.57,-1.57+6.28*cl(n.prog));x.stroke()}
  x.restore();
 }
}
/* ================= 배경 (본문 draw() 맨 처음에서 호출) ================= */
function bgCar(){
 var S=SS(),fy=FY(),t=now()/1000,i;
 var g=x.createLinearGradient(0,0,0,fy);g.addColorStop(0,'#0c0f1f');g.addColorStop(1,'#1b2238');x.fillStyle=g;x.fillRect(0,0,W,fy);
 x.fillStyle='#080a14';x.fillRect(0,0,W,H*.075);
 for(i=0;i<5;i++){var lx=W*(i+.5)/5,ok=Math.sin(t*7+i*3.1)>-.86;x.fillStyle=ok?'rgba(225,238,255,.85)':'rgba(120,130,150,.3)';x.fillRect(lx-34*S,H*.062,68*S,5*S)}
 var n=Math.max(3,Math.round(W/(210*S))),ww=W/n,wy=H*.16,wh=fy*.34;
 for(i=0;i<n;i++){
  var wx=i*ww+ww*.14,wd=ww*.72;
  var og=x.createLinearGradient(0,wy,0,wy+wh);og.addColorStop(0,'#1d0e1e');og.addColorStop(1,'#431a1c');x.fillStyle=og;x.fillRect(wx,wy,wd,wh);
  x.fillStyle='#140a14';for(var j=0;j<6;j++){var bh=wh*(.22+.4*(((i*7+j*13)%10)/10));x.fillRect(wx+wd*j/6,wy+wh-bh,wd/6+1,bh)}
  x.fillStyle='rgba(255,120,70,.5)';for(j=0;j<7;j++)x.fillRect(wx+((i*37+j*53)%100)/100*wd,wy+wh*(.45+((j*29)%40)/100),2,2);
  x.strokeStyle='#3b4468';x.lineWidth=4*S;x.strokeRect(wx,wy,wd,wh);x.beginPath();x.moveTo(wx+wd/2,wy);x.lineTo(wx+wd/2,wy+wh);x.stroke();
 }
 /* 손잡이 봉과 고리 */
 x.strokeStyle='#59638a';x.lineWidth=3*S;x.beginPath();x.moveTo(0,H*.125);x.lineTo(W,H*.125);x.stroke();
 for(i=0;i<9;i++){var sx=W*(i+.5)/9,sw=Math.sin(t*1.4+i)*3*S;x.strokeStyle='#8993b8';x.lineWidth=2*S;x.beginPath();x.moveTo(sx,H*.125);x.lineTo(sx+sw,H*.125+26*S);x.stroke();x.beginPath();x.arc(sx+sw,H*.125+32*S,6*S,0,6.28);x.stroke()}
 /* 좌석 */
 for(i=0;i<n;i++){
  var sx2=i*ww+ww*.08,sw2=ww*.84;
  x.fillStyle='#35294a';x.fillRect(sx2,fy-104*S,sw2,56*S);
  x.fillStyle='#4a3a63';x.fillRect(sx2-4*S,fy-52*S,sw2+8*S,18*S);
  x.fillStyle='#1d1830';x.fillRect(sx2,fy-34*S,sw2,34*S);
 }
 /* 바닥 */
 var fg=x.createLinearGradient(0,fy,0,H);fg.addColorStop(0,'#1c2034');fg.addColorStop(1,'#0a0c16');x.fillStyle=fg;x.fillRect(0,fy,W,H-fy);
 x.fillStyle='#4a5480';x.fillRect(0,fy,W,3*S);
 x.strokeStyle='rgba(120,140,200,.1)';x.lineWidth=1;for(i=0;i<W;i+=90*S){x.beginPath();x.moveTo(i,fy);x.lineTo(i-30*S,H);x.stroke()}
 /* 열차 끝 문틀 */
 x.fillStyle='#10131f';x.fillRect(0,0,26*S,fy);x.fillRect(W-26*S,0,26*S,fy);
 x.fillStyle='#3a4266';x.fillRect(24*S,0,3*S,fy);x.fillRect(W-27*S,0,3*S,fy);
 x.fillStyle='rgba(255,70,50,'+(.05+.03*Math.sin(t*3))+')';x.fillRect(0,0,W,H);
 x.fillStyle='rgba(200,220,255,'+(Math.sin(t*9)>.85?.07:.0)+')';x.fillRect(0,0,W,H);
}
function figure(px,fy,face,S,o){
 var lw=26*S*(o.wide||1),legH=o.leg*S,toH=o.torso*S,hr=o.hr*S,lean=(o.lean||0)*S*face,ty=fy-legH-toH;
 x.save();x.globalAlpha=(o.a==null?1:o.a);
 x.fillStyle=o.pants;x.fillRect(px-lw*.42+lean*.2,fy-legH,lw*.36,legH);x.fillRect(px+lw*.06+lean*.2,fy-legH,lw*.36,legH);
 x.fillStyle=o.coat;x.strokeStyle=o.out;x.lineWidth=2;x.beginPath();x.roundRect(px-lw/2+lean,ty,lw,toH,5*S);x.fill();x.stroke();
 x.fillStyle=o.skin;x.beginPath();x.arc(px+lean*1.2+face*2*S,ty-hr+3*S,hr,0,6.28);x.fill();
 x.fillStyle=o.hair;x.beginPath();x.arc(px+lean*1.2+face*2*S,ty-hr+3*S,hr,Math.PI,6.28);x.fill();
 if(o.arm){
  var ax=px+lean+o.arm[0]*S*face,ay=fy+o.arm[1]*S;
  x.strokeStyle=o.armc||o.coat;x.lineWidth=7*S;x.lineCap='round';x.beginPath();x.moveTo(px+lean,ty+toH*.22);x.lineTo(ax,ay);x.stroke();
  if(o.book){x.fillStyle='#d9b45a';x.fillRect(ax-5*S+face*4*S,ay-7*S,10*S,14*S)}
 }
 x.restore();
}
/* 손에 쥔 단검 (hx,hy: 손 위치, ang: 칼끝 방향) */
function dagger(hx,hy,ang,S){
 x.save();x.translate(hx,hy);x.rotate(ang);
 x.fillStyle='#3a2418';x.fillRect(-8*S,-2.5*S,10*S,5*S);x.fillStyle='#c9b27a';x.fillRect(1*S,-6*S,3*S,12*S);
 x.fillStyle='#eef4ff';x.strokeStyle='#7f8aa8';x.lineWidth=1;x.beginPath();x.moveTo(4*S,-3.5*S);x.lineTo(24*S,-2*S);x.lineTo(32*S,0);x.lineTo(24*S,3*S);x.lineTo(4*S,3.5*S);x.closePath();x.fill();x.stroke();
 x.restore();
}
function drawKn(){
 var S=SS(),fy=FY(),k=Q.kn,t=now()/1000,face=k.dir,arm,lean=0,col='#6e1f2e',al=1;
 var z=null;
 if(k.s==='tele'||k.s==='act'){z=zoneOf(k,k.type);var act=k.s==='act';
  x.save();
  if(k.type==='lunge'){
   var d=k.dir,fx=k.x,tx=k.x+d*250*S,yy=fy-6*S;
   x.strokeStyle='rgba(255,70,70,'+(act?.5:.22+.15*Math.sin(t*30))+')';x.lineWidth=26*S;x.lineCap='round';x.beginPath();x.moveTo(fx,yy);x.lineTo(tx,yy);x.stroke();
   x.fillStyle='rgba(255,120,120,'+(act?.8:.5)+')';x.beginPath();x.moveTo(tx+d*18*S,yy);x.lineTo(tx-d*6*S,yy-16*S);x.lineTo(tx-d*6*S,yy+16*S);x.fill();
  }else{
   x.fillStyle='rgba(255,60,60,'+(act?.55:.14+.1*Math.sin(t*30))+')';x.fillRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);
   x.strokeStyle='rgba(255,170,170,'+(act?.95:.5)+')';x.lineWidth=2;x.strokeRect(z.x0,z.y0,z.x1-z.x0,z.y1-z.y0);
  }
  x.restore();
 }
 var leg=38,torso=36;
 if(k.s==='tele'){
  if(k.type==='high')arm=[10,-116];else if(k.type==='low'){arm=[22,-12];lean=-3}else{arm=[-16,-60];lean=-8;leg=30}
 }else if(k.s==='act'){
  if(k.type==='high')arm=[100,-78];else if(k.type==='low')arm=[104,-8];else{arm=[40,-48];lean=14;leg=30}
 }else if(k.s==='stag'){arm=[6,-30];lean=-6;al=.8;col='#4a1822'}
 else arm=[16,-46];
 x.save();
 x.fillStyle='rgba(0,0,0,.32)';x.beginPath();x.ellipse(k.x,fy+3*S,28*S,6*S,0,0,6.28);x.fill();
 figure(k.x,fy-(k.air||0),face,S,{leg:leg,torso:torso,hr:11,wide:1.35,pants:'#2a1018',coat:k.p2&&k.s!=='stag'?'#b01830':col,out:'#ffb3bd',skin:'#d9bfa6',hair:'#2a0d10',arm:arm,armc:'#8a2a3b',lean:lean,a:al});
 if(k.s!=='stag'){
  var da=k.s==='tele'?(k.type==='high'?-2.0:k.type==='low'?.5:-2.7):k.s==='act'?(k.type==='low'?.12:0):.7;
  dagger(k.x+(lean+arm[0])*S*face,fy-(k.air||0)+arm[1]*S,face>0?da:Math.PI-da,S);
 }
 x.textAlign='center';x.textBaseline='middle';
 x.font='bold 12px system-ui,sans-serif';x.fillStyle='#fff';x.fillText('김남운',k.x,fy-100*S);
 if(k.s==='tele'){x.font='bold 22px system-ui,sans-serif';x.fillStyle='#ff5a5a';x.fillText('!',k.x,fy-122*S)}
 if(k.s==='stag'){x.font='16px system-ui,sans-serif';x.fillText('💫',k.x,fy-122*S)}
 x.restore();
}
function drawSac(){
 var S=SS(),fy=FY(),t=now()/1000,i,h;
 for(i=0;Q.eggs&&i<Q.eggs.length;i++){
  var s=Q.eggs[i];
  x.save();x.translate(s.x,fy-12*S);var pu=1+.1*Math.sin(t*6+i*2);x.scale(pu,pu);
  x.fillStyle='rgba(166,212,74,.3)';x.beginPath();x.arc(0,0,s.r+8*S,0,6.28);x.fill();
  x.fillStyle=s.fl>0?'#fff':'#8fb83a';x.beginPath();x.ellipse(0,0,s.r*.82,s.r,0,0,6.28);x.fill();x.fillStyle='#d6f08a';
  for(h=0;h<4;h++){x.beginPath();x.arc(Math.cos(h*2.1)*s.r*.4,Math.sin(h*2.1)*s.r*.5,2.4*S,0,6.28);x.fill()}
  x.restore();
  x.save();x.textAlign='center';x.textBaseline='middle';x.font='bold 11px system-ui,sans-serif';x.fillStyle='#d6f08a';x.fillText('알 ▼',s.x,fy-12*S-s.r-16*S+Math.sin(t*6+i)*3);x.restore();
 }
}
function drawCarWreck(o){
 var w=o.x1-o.x0,h=o.y1-o.y0;
 x.fillStyle=o.t?'#3a2f35':'#2f3640';x.fillRect(o.x0,o.y0,w,h);
 x.fillStyle='rgba(255,255,255,.08)';x.fillRect(o.x0+5,o.y0+h*.22,w-10,h*.5);
 x.fillStyle='#10131c';x.fillRect(o.x0+7,o.y0+h*.18,w-14,h*.14);x.fillRect(o.x0+7,o.y0+h*.62,w-14,h*.12);
 x.strokeStyle='#5b6070';x.lineWidth=2;x.strokeRect(o.x0,o.y0,w,h);
 x.fillStyle='rgba(255,70,60,.7)';x.fillRect(o.x0+3,o.y1-6,10,4);x.fillRect(o.x1-13,o.y1-6,10,4);
}
/* ================= 그리기: 열차(위에서) / 열차 대전 월드 / 다리 / 캐릭터 (모두 임시 도형) ================= */
function bgCarTop(){
 var r=carRectTop(),t=now()/1000,i;
 x.fillStyle='#06080f';x.fillRect(0,0,W,H);
 x.fillStyle='#10131f';x.fillRect(r.x0-26,0,r.cw+52,H);
 var g=x.createLinearGradient(r.x0,0,r.x1,0);g.addColorStop(0,'#1a2036');g.addColorStop(.5,'#232a45');g.addColorStop(1,'#1a2036');
 x.fillStyle=g;x.fillRect(r.x0,0,r.cw,H);
 x.strokeStyle='rgba(120,140,200,.12)';x.lineWidth=1;
 for(i=0;i<H;i+=70){x.beginPath();x.moveTo(r.x0,i);x.lineTo(r.x1,i);x.stroke()}
 x.fillStyle='#35294a';
 for(i=0;i<H+60;i+=96){x.fillRect(r.x0,i,34,64);x.fillRect(r.x1-34,i,34,64)}
 x.fillStyle='#4a3a63';
 for(i=0;i<H+60;i+=96){x.fillRect(r.x0,i,8,64);x.fillRect(r.x1-8,i,8,64)}
 x.fillStyle='#59638a';x.fillRect(r.x0-6,0,6,H);x.fillRect(r.x1,0,6,H);
 x.fillStyle='rgba(255,70,50,'+(.05+.03*Math.sin(t*3))+')';x.fillRect(0,0,W,H);
 x.fillStyle='rgba(225,238,255,.05)';x.fillRect(r.x0,0,r.cw,H);
}
function drawPlayer(){
 var S=SS(),fy=FY(),p=Q.p,y=fy-p.yo,blink=(pl.inv>0&&((now()/90)|0)%2);
 var o={leg:p.crouch?12:30,torso:p.crouch?20:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c'};
 x.save();
 x.fillStyle='rgba(0,0,0,'+(.32*Math.max(.3,1-p.yo/(150*S)))+')';x.beginPath();x.ellipse(p.x,fy+3*S,22*S,5*S,0,0,6.28);x.fill();
 if(p.dashT>0){for(var g=1;g<=3;g++){var o2=Object.assign({},o,{a:.18});figure(p.x-p.dd*g*22*S,y,p.face,S,o2)}}
 var oo=Object.assign({},o,{arm:p.crouch?[18,-26]:(p.parryT>0?[28,-58]:(p.atkT>0?[40,-52]:[20,-50])),book:p.atkT<=0,lean:p.dashT>0?10:(p.atkT>0?6:0),a:blink?.4:1});
 figure(p.x,y,p.face,S,oo);
 if(p.atkT>0){
  var a=cl(p.atkT/.14),cx=p.x+p.face*30*S,cy=y-(p.crouch?30:52)*S;
  x.strokeStyle='rgba(255,245,200,'+(.3+.7*a)+')';x.lineWidth=7*S;x.lineCap='round';
  x.beginPath();x.arc(cx,cy,40*S,p.face>0?-1.0:Math.PI-1.0,p.face>0?1.0:Math.PI+1.0,p.face<0);x.stroke();
 }
 if(p.parryT>0){
  var a2=cl(p.parryT/CFG.parryWin),cx2=p.x+p.face*24*S,cy2=y-(p.crouch?30:48)*S;
  x.strokeStyle='rgba(130,225,255,'+(.35+.6*a2)+')';x.lineWidth=5*S;x.beginPath();x.arc(cx2,cy2,34*S,p.face>0?-1.1:Math.PI-1.1,p.face>0?1.1:Math.PI+1.1);x.stroke();
  x.strokeStyle='rgba(255,255,255,'+(.4*a2)+')';x.lineWidth=2*S;x.stroke();
 }
 x.restore();
}
function bgCarWorld(){
 drawSac();drawKn();drawPlayer();
 for(var i=0;Q.shots&&i<Q.shots.length;i++){var s=Q.shots[i],d=s.vx>0?1:-1;x.fillStyle=s.hi?'#ffd9d9':'#ffb36b';x.beginPath();x.moveTo(s.x+d*14,s.y);x.lineTo(s.x-d*10,s.y-5);x.lineTo(s.x-d*10,s.y+5);x.fill();x.strokeStyle='rgba(255,90,90,.5)';x.lineWidth=2;x.beginPath();x.moveTo(s.x-d*10,s.y);x.lineTo(s.x-d*40,s.y);x.stroke()}
 x.save();x.textAlign='center';x.textBaseline='middle';x.font='11px system-ui,sans-serif';x.fillStyle='rgba(190,205,240,.7)';
 x.fillText('A·D 두 번: 대시',W/2,56);
 if(Q.flash>0){x.fillStyle='rgba(140,230,255,'+(Q.flash*.5)+')';x.fillRect(0,0,W,H)}
 if(Q.kn&&Q.kn.fl>0){x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,0,W,H)}
 x.restore();
}
function duelHud(){
 var k=Q.kn;if(!k)return;
 var w=Math.min(300,W*.5),bx=W/2-w/2;
 x.save();x.textAlign='center';x.textBaseline='middle';
 x.globalAlpha=.75;x.fillStyle='#220a10';x.fillRect(bx,14,w,11);x.fillStyle='#ff4d6d';x.fillRect(bx,14,w*cl(k.hp/k.mh),11);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(bx,14,w,11);
 T('김남운',W/2,36,12,'#ffd0d6',1,1);
 x.restore();
}

/* 씨-커맨더 머리 (임시: 짙은 청회색 비늘, 긴 주둥이, 붉은 눈, 가시 능선) */
function drawDragon(cx,cy,w,open,t){
 var h=w*.62,i,s;
 x.save();x.translate(cx,cy);
 x.fillStyle='#0d1522';
 for(i=-5;i<=5;i++){x.beginPath();x.moveTo(i*w*.1-w*.05,-h*.3);x.lineTo(i*w*.1,-h*(.72+.12*Math.abs(Math.sin(i*1.7))));x.lineTo(i*w*.1+w*.05,-h*.3);x.fill()}
 [-1,1].forEach(function(sg){
  x.beginPath();x.moveTo(sg*w*.26,-h*.38);x.quadraticCurveTo(sg*w*.58,-h*.8,sg*w*.66,-h*1.08);x.quadraticCurveTo(sg*w*.44,-h*.66,sg*w*.18,-h*.28);x.fill();
  x.beginPath();x.moveTo(sg*w*.4,-h*.15);x.lineTo(sg*w*.62,-h*.34);x.lineTo(sg*w*.44,-h*.02);x.fill();
 });
 var mo=open*h*.55;
 x.fillStyle='#2a0508';x.beginPath();x.ellipse(0,h*.3+mo*.5,w*.34,mo*.55+2,0,0,6.28);x.fill();
 var jg=x.createLinearGradient(0,h*.2,0,h*.5+mo);jg.addColorStop(0,'#2a3a52');jg.addColorStop(1,'#141d2c');
 x.fillStyle=jg;x.strokeStyle='#0a0f18';x.lineWidth=Math.max(2,w*.012);
 x.beginPath();x.moveTo(-w*.38,h*.22);x.quadraticCurveTo(-w*.3,h*.5+mo,0,h*.56+mo);x.quadraticCurveTo(w*.3,h*.5+mo,w*.38,h*.22);x.lineTo(-w*.38,h*.22);x.fill();x.stroke();
 if(open>.05){x.fillStyle='#e6e0cc';for(i=0;i<9;i++){var tx=-w*.3+w*.6*i/8;x.beginPath();x.moveTo(tx-w*.025,h*.3+mo*.9);x.lineTo(tx,h*.3+mo*.9-w*.07*(.7+.3*Math.sin(i*2.1)));x.lineTo(tx+w*.025,h*.3+mo*.9);x.fill()}}
 var g=x.createLinearGradient(0,-h*.55,0,h*.34);g.addColorStop(0,'#41597a');g.addColorStop(1,'#1f2d42');
 x.fillStyle=g;x.strokeStyle='#0a0f18';x.lineWidth=Math.max(2,w*.012);
 x.beginPath();x.moveTo(-w*.5,-h*.02);x.quadraticCurveTo(-w*.44,-h*.52,0,-h*.56);x.quadraticCurveTo(w*.44,-h*.52,w*.5,-h*.02);x.quadraticCurveTo(w*.46,h*.26,w*.2,h*.34);x.lineTo(-w*.2,h*.34);x.quadraticCurveTo(-w*.46,h*.26,-w*.5,-h*.02);x.fill();x.stroke();
 x.strokeStyle='rgba(150,190,230,.2)';x.lineWidth=1.5;
 for(var r=0;r<6;r++)for(var c=-4;c<=4;c++){var sx=c*w*.1+(r%2)*w*.05,sy=-h*.42+r*h*.13;if(Math.abs(sx)>w*.44-r*3)continue;x.beginPath();x.arc(sx,sy,w*.04,.2,Math.PI-.2);x.stroke()}
 x.fillStyle='#0d1522';
 for(i=0;i<4;i++){var sy2=-h*.5+i*h*.05;x.beginPath();x.moveTo(-w*.04,sy2);x.lineTo(0,sy2-h*.09);x.lineTo(w*.04,sy2);x.fill()}
 x.fillStyle='#0b111b';[-1,1].forEach(function(sg){x.beginPath();x.moveTo(sg*w*.1,-h*.2);x.lineTo(sg*w*.36,-h*.3);x.lineTo(sg*w*.3,-h*.12);x.lineTo(sg*w*.1,-h*.12);x.fill()});
 var pu=.7+.3*Math.sin(t*5);
 [-1,1].forEach(function(sg){
  var ex=sg*w*.24,ey=-h*.2,gl=x.createRadialGradient(ex,ey,2,ex,ey,w*.1);gl.addColorStop(0,'rgba(255,60,50,'+pu+')');gl.addColorStop(1,'rgba(255,40,30,0)');
  x.fillStyle=gl;x.fillRect(ex-w*.12,ey-w*.12,w*.24,w*.24);
  x.fillStyle='#ff3b30';x.beginPath();x.ellipse(ex,ey,w*.05,w*.026,sg*.25,0,6.28);x.fill();
  x.fillStyle='#200';x.fillRect(ex-1.5,ey-w*.022,3,w*.044);
 });
 x.fillStyle='#0b111b';[-1,1].forEach(function(sg){x.beginPath();x.ellipse(sg*w*.07,h*.1,w*.02,w*.012,0,0,6.28);x.fill()});
 x.restore();
}
/* 비형 (임시: 둥근 하얀 몸, 이빨 웃음, 붉은 눈, 금빛 뿔, 너덜한 망토, 노란 번개) */
function drawBihyeong(px,py,s,t,al){
 x.save();x.translate(px,py);x.scale(s,s);x.globalAlpha=al==null?1:al;
 var gl=x.createRadialGradient(0,0,10,0,0,110);gl.addColorStop(0,'rgba(255,230,90,.55)');gl.addColorStop(1,'rgba(255,200,40,0)');x.fillStyle=gl;x.fillRect(-120,-120,240,240);
 x.fillStyle='#16101a';x.beginPath();x.moveTo(-40,10);
 for(var i=0;i<=6;i++)x.lineTo(-40+i*13,52+((i%2)?18:0)+Math.sin(t*3+i)*3);x.lineTo(40,10);x.closePath();x.fill();
 x.fillStyle='#f8f6ee';x.strokeStyle='#d9d4c2';x.lineWidth=2;x.beginPath();x.ellipse(0,-4,38,44,0,0,6.28);x.fill();x.stroke();
 for(i=0;i<12;i++){var a=i/12*6.28;x.beginPath();x.arc(Math.cos(a)*36,-4+Math.sin(a)*42,6,0,6.28);x.fill()}
 x.fillStyle='#e8c34a';[-1,1].forEach(function(sg){x.beginPath();x.moveTo(sg*18,-40);x.lineTo(sg*26,-62);x.lineTo(sg*30,-36);x.fill()});
 x.fillStyle='#1a0a0c';[-1,1].forEach(function(sg){x.beginPath();x.ellipse(sg*14,-14,10,7,sg*.3,0,6.28);x.fill()});
 x.fillStyle='#ff3a2a';[-1,1].forEach(function(sg){x.beginPath();x.arc(sg*14,-14,3.4,0,6.28);x.fill()});
 x.fillStyle='#240a10';x.beginPath();x.moveTo(-26,2);x.quadraticCurveTo(0,40,26,2);x.quadraticCurveTo(0,10,-26,2);x.fill();
 x.fillStyle='#fff';for(i=-3;i<=3;i++){x.beginPath();x.moveTo(i*7-3,5+Math.abs(i)*.4);x.lineTo(i*7,13+(4-Math.abs(i))*1.6);x.lineTo(i*7+3,5+Math.abs(i)*.4);x.fill()}
 x.strokeStyle='rgba(255,235,90,'+(.5+.4*Math.sin(t*30))+')';x.lineWidth=2.5;
 for(i=0;i<5;i++){var b=i*1.3+Math.floor(t*14)*.7,px2=Math.cos(b)*50,py2=Math.sin(b)*56;x.beginPath();x.moveTo(px2,py2);x.lineTo(px2*1.25+7,py2*1.25-9);x.lineTo(px2*1.5-6,py2*1.5+4);x.lineTo(px2*1.8,py2*1.8);x.stroke()}
 x.restore();
}
/* 유중혁 (임시: 검은 가죽 재킷·흰 끈, 이마의 은 장식, 검과 사슬) */
function drawYjh(px,fy,face,S,o){
 o=o||{};
 figure(px,fy,face,S,{leg:36,torso:36,hr:10,pants:'#101014',coat:'#17171d',out:'#bfc2d0',skin:'#e8d3b8',hair:'#09090b',arm:o.arm||[22,-52],armc:'#101014',lean:o.lean||0,a:o.a});
 x.save();x.globalAlpha=(o.a==null?1:o.a);
 var ty=fy-36*S-36*S;
 x.strokeStyle='#e8e8f0';x.lineWidth=2*S;x.beginPath();x.moveTo(px-9*S*face,ty+4*S);x.lineTo(px+7*S*face,ty+34*S);x.moveTo(px+9*S*face,ty+4*S);x.lineTo(px-7*S*face,ty+34*S);x.stroke();
 x.strokeStyle='#8a8d9e';x.lineWidth=1.6*S;x.setLineDash([3*S,2*S]);x.beginPath();x.moveTo(px-12*S,ty+8*S);x.lineTo(px+12*S,ty+30*S);x.stroke();x.setLineDash([]);
 x.fillStyle='#dfe3f0';x.fillRect(px+face*2*S+(o.lean||0)*S*face*1.2-2*S,ty-14*S,4*S,2.5*S);
 if(o.sw!==false){
  var hx=px+(o.lean||0)*S*face+(o.arm?o.arm[0]:22)*S*face,hy=fy+(o.arm?o.arm[1]:-52)*S,an=(o.sw==null?-1.1:o.sw),L=64*S;
  x.strokeStyle='#cfd6e6';x.lineWidth=3.4*S;x.lineCap='round';x.beginPath();x.moveTo(hx,hy);x.lineTo(hx+Math.cos(an)*L*face,hy+Math.sin(an)*L);x.stroke();
  x.strokeStyle='#3a3a48';x.lineWidth=5*S;x.beginPath();x.moveTo(hx,hy);x.lineTo(hx-Math.cos(an)*8*S*face,hy-Math.sin(an)*8*S);x.stroke();
 }
 x.restore();
}
function drawDemonShape(px,py,s,a){x.save();x.globalAlpha=a==null?1:a;x.fillStyle='#8a73b8';x.strokeStyle='#cbb8ff';x.lineWidth=1.6;x.beginPath();x.arc(px,py,11*s,0,6.28);x.fill();x.stroke();x.fillStyle='#ff6a6a';x.fillRect(px-5*s,py-3*s,3*s,3*s);x.fillRect(px+2*s,py-3*s,3*s,3*s);x.restore()}

/* ================= 다리 배경 ================= */
function bgBridge(mode){
 var r=bridgeRect(),t=now()/1000,i,light=(mode==='light'),b=Q.b,off=b?b.adv:0,s=Q.s;
 var edge=light?lightEdge():(b?b.edge:null),yc=light?lightYc():bridgeVoidY();
 x.fillStyle='#050b18';x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(80,120,200,.12)';x.lineWidth=2;
 for(i=0;i<14;i++){var yy=((i*97+off*.4)%(H+60))-30;x.beginPath();x.moveTo(0,yy);for(var xx=0;xx<=W;xx+=40)x.lineTo(xx,yy+Math.sin(xx*.03+t+i)*4);x.stroke()}
 /* 다리 끝 너머로 보이는 도시(옥수역 쪽) — 달려가면 서서히 가까워진다 */
 if(!light&&b&&off>CFG.bridgeLen-1100){
  var ck=cl((off-(CFG.bridgeLen-1100))/1100),gy=0;
  var sg=x.createLinearGradient(0,0,0,H*.3);sg.addColorStop(0,'rgba(255,150,70,'+(.28*ck)+')');sg.addColorStop(1,'rgba(255,150,70,0)');x.fillStyle=sg;x.fillRect(0,0,W,H*.3);
  x.fillStyle='rgba(18,22,38,'+(.9*ck)+')';for(i=0;i<16;i++){var bw2=W/16,bh=20+((i*53)%60)*ck;x.fillRect(i*bw2,gy,bw2-3,bh)}
 }
 x.fillStyle='#262833';x.fillRect(r.x0,0,r.bw,H);
 x.fillStyle='#69708a';x.fillRect(r.x0-6,0,6,H);x.fillRect(r.x1,0,6,H);
 x.fillStyle='#b9a24a';for(var y=-80+(off%80);y<H;y+=80)x.fillRect(W/2-2,y,4,36);
 x.fillStyle='rgba(255,255,255,.04)';for(i=1;i<4;i++)x.fillRect(r.x0+r.bw*i/4-1,0,2,H);
 if(!light&&b){for(i=0;i<b.obs.length;i++)drawCarWreck(b.obs[i])}
 /* 끊어진 가장자리 */
 if(edge!=null){
  x.fillStyle='#050b18';x.fillRect(0,0,W,Math.max(0,edge));x.fillStyle='#262833';
  x.beginPath();x.moveTo(r.x0,edge);for(i=0;i<=10;i++)x.lineTo(r.x0+r.bw*i/10,edge+(i%2?8:-4)+Math.sin(i*2.3)*6);x.lineTo(r.x1,edge-12);x.lineTo(r.x1,edge-14);x.lineTo(r.x0,edge-14);x.closePath();x.fill();
  x.strokeStyle='#8a6a4a';x.lineWidth=2;for(i=0;i<9;i++){var rx=r.x0+r.bw*(i+.5)/9;x.beginPath();x.moveTo(rx,edge);x.lineTo(rx+Math.sin(i*5)*8,edge-18-(i%3)*6);x.stroke()}
  if(!light&&s&&s.t>5.6){ /* 무너지는 파편 */
   x.fillStyle='#3a3d4c';for(i=0;i<14;i++){var fx=r.x0+((i*97)%100)/100*r.bw,fk=((t*1.4+i*.37)%1),fy2=edge+fk*(H*.55);x.globalAlpha=1-fk;x.fillRect(fx,fy2,6+i%4*3,5+i%3*3)}x.globalAlpha=1;
  }
 }
 /* 씨-커맨더 */
 if(mode==='sea'&&s){
  var jawY=H*CFG.edgeAt,hh=Math.max(120,jawY*1.15),ww=Math.min(hh/.62,W*.8),k=sm((s.t-.8)/3.2);hh=ww*.62;
  var cy=jawY-hh*.64-(1-k)*(hh+jawY+40),roar=.5*sm((s.t-4.2)/.6)*(1-sm((s.t-6.0)/1.2));
  x.save();x.translate(0,Math.sin(t*28)*(s.t>4.2?2.5:0));
  drawDragon(W/2,cy,ww,.15+roar,t);
  x.restore();
  for(i=0;i<s.deb.length;i++){
   var q=s.deb[i];
   if(!q.done){var wt=cl(q.w);x.strokeStyle='rgba(255,80,70,'+(.5+.4*Math.sin(t*25))+')';x.lineWidth=3;x.beginPath();x.arc(q.x,q.y,48*(1-wt*.5),0,6.28);x.stroke();x.fillStyle='rgba(255,60,60,.16)';x.beginPath();x.arc(q.x,q.y,48,0,6.28);x.fill()}
   else if(q.sc>0){x.fillStyle='rgba(5,8,16,'+cl(q.sc)+')';x.beginPath();x.arc(q.x,q.y,34,0,6.28);x.fill()}
  }
 }
 if(light&&edge!=null){
  var lw=Math.min(90,r.bw*.2),gg=x.createLinearGradient(0,edge,0,0);gg.addColorStop(0,'rgba(140,230,255,.55)');gg.addColorStop(1,'rgba(140,230,255,.12)');
  x.fillStyle=gg;x.fillRect(W/2-lw/2,0,lw,edge);x.strokeStyle='rgba(200,245,255,.9)';x.lineWidth=2;x.beginPath();x.moveTo(W/2-lw/2,0);x.lineTo(W/2-lw/2,edge);x.moveTo(W/2+lw/2,0);x.lineTo(W/2+lw/2,edge);x.stroke();
  x.fillStyle='rgba(255,255,255,.7)';for(i=0;i<16;i++){var py=(((i*53)+t*60)%Math.max(1,edge));x.fillRect(W/2-lw/2+((i*37)%lw),edge-py,2,6)}
  var pr=Q.l?cl(Q.l.prog):0,py2=edge-6-pr*(edge-14);x.textAlign='center';x.textBaseline='middle';
  figure(W/2-9,py2+6,1,.34,{leg:30,torso:30,hr:9,pants:'#1c2140',coat:'#7a5a2b',out:'#ffe9a0',skin:'#e8d3b8',hair:'#3a2a1a',a:.95});
  figure(W/2+9,py2+8,1,.34,{leg:30,torso:30,hr:9,pants:'#2a2030',coat:'#5a2a4a',out:'#ffc9e0',skin:'#e8d3b8',hair:'#2a1a1a',a:.95});
 }
 /* 아래쪽 무너지는 가장자리 — 플레이어의 움직임과는 상관없이 계속 무너진다 */
 if(yc<H+30){
  x.fillStyle='#02040a';x.beginPath();x.moveTo(0,H);x.lineTo(0,yc);for(var u=0;u<=W;u+=24)x.lineTo(u,yc+Math.sin(u*.05+t*2)*5+((u/24)%2?4:-3));x.lineTo(W,H);x.closePath();x.fill();
  if(!light){
   x.fillStyle='#3a3d4c';for(i=0;i<10;i++){var kk=((t*.9+i*.23)%1),bx=r.x0+((i*131)%100)/100*r.bw;x.globalAlpha=1-kk;x.fillRect(bx,yc-6+kk*44,7+(i%3)*3,5+(i%2)*3)}x.globalAlpha=1;
  }
  x.fillStyle='rgba(255,140,60,.35)';for(i=0;i<10;i++){var cx2=((i*131+t*20)%W),cy2=yc-4-((i*17+t*30)%24);x.fillRect(cx2,cy2,3,3)}
 }
}

/* ================= 장면 (도트 대신 임시 도형 — 탭하면 건너뛴다) ================= */
function flashW(a){if(a>0){x.save();x.globalAlpha=cl(a);x.fillStyle='#fff';x.fillRect(0,0,W,H);x.restore()}}
function bolt(x0,y0,x1,y1,col,w){
 x.strokeStyle=col;x.lineWidth=w;x.beginPath();x.moveTo(x0,y0);
 var n=7;for(var i=1;i<n;i++){var u=i/n;x.lineTo(x0+(x1-x0)*u+(Math.random()-.5)*34,y0+(y1-y0)*u+(Math.random()-.5)*14)}x.lineTo(x1,y1);x.stroke();
}
function fall(t){/* 중력 낙하 */return t*t}
SCS.intro={dur:8.4,subs:[[1.0,3.9,'[열차가 급정거합니다.]'],[5.0,8.2,'[도깨비 「비형」이 모습을 드러냅니다.]']],
 draw:function(t){
  var S=SS(),fy=FY(),i,lean=0;
  bgCar();
  if(t>1.5&&t<3.0){var u=seg(t,1.5,3.0);lean=Math.sin(u*Math.PI)*16;shake=Math.max(shake,.75*(1-u))}
  var pas=[[.14,'#6a4a2a',-1],[.2,'#2a5a4a',1],[.78,'#5a2a5a',-1],[.86,'#3a4a6a',1]];
  pas.forEach(function(p,j){figure(W*p[0]+lean*S*(j%2?.6:1)*p[2]*-1,fy,p[2],S,{leg:30,torso:30,hr:9,pants:'#1c1c2a',coat:p[1],out:'#cfd6ff',skin:'#e0c8ae',hair:'#1a1410',lean:lean*.7*p[2]})});
  figure(W*.34+lean*S*-1,fy,1,S,{leg:30,torso:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c',lean:lean*.8,arm:[20,-50],book:true});
  if(t>4.0){
   var k=sm((t-4.4)/.6),bob=Math.sin(t*3)*6;
   if(t<5.2){x.save();for(i=0;i<4;i++)bolt(W*(.45+i*.07),0,W*.62,fy-150*S,'rgba(255,235,90,'+(.9*(1-seg(t,4.0,5.2)))+')',3);x.restore()}
   drawBihyeong(W*.62,fy-150*S+bob,1.5*S*k+.01,t,k);
  }
  flashW(t>4.0&&t<4.6?(1-seg(t,4.0,4.6))*.9:0);
 },
 next:function(){Q.bg='carTop';sysChain(['main'],'surv')}};
SCS.knEnter={dur:4.2,subs:[[.5,4.0,'[김남운이 열차 칸으로 들어옵니다.]']],
 draw:function(t){
  var S=SS(),fy=FY(),kx=W+60-sm(seg(t,.4,3.2))*(W+60-W*.72);
  bgCar();
  figure(W*.26,fy,1,S,{leg:30,torso:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c',arm:[20,-50],book:true});
  x.save();x.fillStyle='rgba(255,40,60,'+(.08+.06*Math.sin(t*6))+')';x.fillRect(0,0,W,H);x.restore();
  figure(kx,fy,-1,S,{leg:38,torso:36,hr:11,wide:1.35,pants:'#2a1018',coat:'#6e1f2e',out:'#ffb3bd',skin:'#d9bfa6',hair:'#2a0d10',arm:[16,-46],armc:'#8a2a3b'});
  dagger(kx-16*S,fy-46*S,Math.PI-.7,S);
  x.save();x.textAlign='center';x.font='bold 12px system-ui,sans-serif';x.fillStyle='#fff';x.fillText('김남운',kx,fy-100*S);x.restore();
  shake=Math.max(shake,t>.4&&t<3.2?.06:0);
 },
 next:function(){go('duel')}};
SCS.knDown={dur:4.4,subs:[[.5,4.2,'[김남운이 쓰러집니다.]']],
 draw:function(t){
  var S=SS(),fy=FY(),k=Q.kn,u=sm(seg(t,.2,1.8));
  bgCar();
  figure(Q.p.x,fy,1,S,{leg:30,torso:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c',arm:[20,-50]});
  x.save();x.translate(k.x,fy);x.rotate(-u*1.45*k.dir*-1);x.translate(-k.x,-fy);
  figure(k.x,fy,k.dir,S,{leg:38,torso:36,hr:11,wide:1.35,pants:'#2a1018',coat:'#4a1822',out:'#ffb3bd',skin:'#d9bfa6',hair:'#2a0d10',arm:[6,-30],armc:'#8a2a3b',a:1-.5*seg(t,1.8,4)});
  x.restore();
  if(t<.5)flashW((.5-t)*1.2);
  if(t>1.4&&t<3.6){x.save();x.textAlign='center';T('+'+Q.coins+' 코인',W/2,fy-130*S-seg(t,1.4,3.6)*30,18,'#ffe9a0',1-seg(t,2.8,3.6),1);x.restore()}
 },
 next:function(){openClear()}};
SCS.knBoom={dur:5.0,subs:[[.4,2.6,'[김남운의 몸이 검게 물들기 시작합니다.]'],[3.0,4.8,'[…… 어둠 속으로 사라졌습니다.]']],
 draw:function(t){
  var S=SS(),fy=FY(),k=Q.kn,u=seg(t,.2,2.8),a=1-seg(t,2.6,4.2);
  bgCar();
  figure(Q.p.x,fy,1,S,{leg:30,torso:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c',arm:[20,-50]});
  if(a>0){x.save();x.translate(Math.sin(t*50)*u*4,0);
   figure(k.x,fy,k.dir,S,{leg:38,torso:36,hr:11,wide:1.35,pants:'#2a1018',coat:'rgb('+Math.floor(110-u*70)+',24,'+Math.floor(50+u*50)+')',out:'#b48cff',skin:'#b9a6b6',hair:'#2a0d10',arm:[16,-46],armc:'#4a2350',a:a});x.restore()}
  x.save();x.fillStyle='rgba(120,60,200,'+(.5*u*(1-seg(t,3.5,5)))+')';for(var i=0;i<14;i++){x.beginPath();x.arc(k.x+Math.sin(i*2.3+t*2)*38*S,fy-((t*46+i*17)%120)*S,5*S,0,6.28);x.fill()}x.restore();
 },
 next:function(){openClear()}};
SCS.yjhKill={dur:6.0,subs:[[.3,2.4,'[유중혁이 나타났습니다.]'],[2.7,5.8,'[유중혁이 마인 김남운을 베어 넘깁니다.]']],
 draw:function(t){
  var S=Math.max(1.2,SS()*1.6),sc=Q.scn,m=Q.m||{x:W/2,y:H*.5};
  Q.l.prog=1;bgBridge('light');
  var u=sm(seg(t,.6,2.7)),hit=t>=2.8,a=hit?1-seg(t,3.2,4.6):1;
  if(a>0)mineBody(m.x,m.y,1.35,a,Math.PI,hit&&t<3.1);
  var yx=-60+(m.x-55*S+60)*u+(hit?sm(seg(t,2.8,3.1))*100*S:0);
  drawYjh(yx,m.y+55*S,1,S,{arm:hit?[46,-40]:[26,-70],sw:hit?.5:-1.3,lean:u<1?8:4});
  if(hit){
   if(!sc.cut){sc.cut=1;burst(m.x,m.y,70,'#b06cff');burst(m.x,m.y,30,'#fff');shake=1.3;sfx('coin')}
   x.save();x.strokeStyle='rgba(255,255,255,'+(1-seg(t,2.8,3.6))+')';x.lineWidth=7;x.beginPath();x.moveTo(m.x-90,m.y+70);x.lineTo(m.x+90,m.y-70);x.stroke();x.restore();
   flashW(1-seg(t,2.8,3.3));
  }
 },
 next:function(){Q.coins+=CFG.coinMine;Q.m=null;playScene('jung')}};
SCS.seaBreak={dur:5.2,subs:[[.4,5.0,'[다리의 일부가 무너져 내립니다.]']],
 draw:function(t){
  Q.s.t=6.4+t;Q.b.edge=edgeNow();
  shake=Math.max(shake,.55*(1-seg(t,2.5,5)));
  bgBridge('sea');
  if(t>2.0&&t<3.6){flashW((1-seg(t,2.0,3.6))*.25)}
 },
 next:function(){Q.bg='light';sysChain(['light'],'light')}};
SCS.jung={dur:12.2,subs:[[.3,3.4,'[유중혁이 남은 마인들을 베어 넘깁니다.]'],[3.8,5.4,'[유중혁이 김독자를 돌아봅니다.]'],[5.8,8.0,'[유중혁이 김독자의 목을 붙잡아 들어 올립니다.]'],[8.2,12.0,'[김독자가 어룡의 입속으로 떨어집니다.]']],
 draw:function(t){
  var S=Math.max(1.2,SS()*1.6),i,sc=Q.scn;
  Q.l.prog=1;bgBridge('light');
  var fy=H*.64,r=bridgeRect();
  x.save();x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,W,H);x.restore();
  var jx,jface=1,jarm=[22,-52],jsw=-1.1,jlean=0;
  var dx=[.2,.36,.52,.68,.82],dy=[.56,.7,.5,.64,.74];
  if(t<3.6){
   var u=seg(t,.3,2.7);jx=-70+u*(W+140);
   for(i=0;i<5;i++){
    var px=W*dx[i],py=H*dy[i],killed=jx>px;
    if(!killed)drawDemonShape(px,py,1.3);
    else{
     if(!sc['d'+i]){sc['d'+i]=1;burst(px,py,22,'#cbb8ff');shake=Math.max(shake,.35);sfx('use')}
     var kt=(jx-px)/(W*.5);
     x.save();x.strokeStyle='rgba(235,240,255,'+cl(1-kt*2.2)+')';x.lineWidth=4;x.beginPath();x.moveTo(px-50,py+40);x.lineTo(px+50,py-40);x.stroke();x.restore();
    }
   }
   jsw=-1.2+Math.sin(t*14)*.6;jlean=8;
   fy=H*(.5+.12*Math.sin(u*Math.PI*2));
   drawYjh(jx,fy+60*S,1,S,{arm:[28,-58],sw:jsw,lean:jlean});
  }else{
   var vx=W*.62,ux=W*.36;
   var grab=sm(seg(t,5.6,6.8)),lift=grab*(1-sm(seg(t,7.8,8.0)));
   var yjhX=ux+(vx-ux-52*S)*sm(seg(t,4.6,5.6));
   if(t>=4.6&&t<5.6)jlean=6;
   var armUp=t>=5.8&&t<8.1;
   drawYjh(yjhX,fy,1,S,{arm:armUp?[48,-92]:[22,-52],sw:armUp?-.4:-1.1+(t<4.6?.0:.5),lean:armUp?4:0});
   /* 김독자 */
   var py0=fy,pxx=vx,rot=0,sk=1;
   if(t<7.9){py0=fy-lift*62*S}
   else{
    var ft=t-7.9,vy=ft*ft*420*S;py0=fy-62*S+vy;pxx=vx-(ft*20)*S;rot=ft*3.2;sk=Math.max(.05,1-seg(t,8.2,10.6)*.95);
   }
   var mouthY=H*.9;
   if(t>5.6){
    var mk=sm(seg(t,5.6,8.0)),mw=Math.min(W*.9,640);
    x.save();x.beginPath();x.rect(0,H*.62,W,H);x.clip();
    x.translate(W/2,H+mw*.2-mk*(mw*.55));x.rotate(Math.PI);x.translate(-W/2,0);drawDragon(W/2,0,mw,.2+mk*.8,t);x.restore();
    mouthY=H*.88;
   }
   x.save();x.translate(pxx,py0-30*S*sk);x.rotate(rot);x.scale(sk,sk);x.translate(-pxx,-(py0-30*S*sk));
   figure(pxx,py0,-1,S,{leg:lift>.1&&t<7.9?20:30,torso:30,hr:9,pants:'#1c2140',coat:'#2b3a6b',out:'#9fb4ff',skin:'#e8d3b8',hair:'#14141c',arm:[10,-30],book:false,lean:-4});
   x.restore();
   if(t>=7.9&&!sc.thr){sc.thr=1;burst(pxx,py0,12,'#9fb4ff')}
   if(t>10.2)flashW(0);
   x.save();x.globalAlpha=sm(seg(t,10.2,11.8));x.fillStyle='#000';x.fillRect(0,0,W,H);x.restore();
  }
 },
 next:function(){Q.bg='belly';sysChain(['hidden'],'shop')}};
SCS.escape={dur:4.8,subs:[[.4,4.4,'[위벽이 찢어지며 빛이 쏟아집니다.]']],
 draw:function(t){
  bgBelly();var u=sm(seg(t,.2,3.4)),i;
  x.save();x.translate(W/2,H/2);
  for(i=0;i<14;i++){x.rotate(.45);x.fillStyle='rgba(255,246,220,'+(.28*u)+')';x.beginPath();x.moveTo(0,0);x.lineTo(Math.max(W,H),-18-u*28);x.lineTo(Math.max(W,H),18+u*28);x.fill()}
  x.restore();
  var g=x.createRadialGradient(W/2,H/2,5,W/2,H/2,Math.max(W,H)*(.1+u*.9));g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,W,H);
  shake=Math.max(shake,.5*(1-u));
  x.save();x.globalAlpha=sm(seg(t,3.4,4.6));x.fillStyle='#fff';x.fillRect(0,0,W,H);x.restore();
 },
 next:function(){sysChain(['hclear','end'],'final')}};

function drawScene(){
 var s=SCS[Q.scn.id];if(!s)return;
 pl.x=pl.y=-400;x.save();s.draw((now()-Q.scn.t0)/1000);x.restore();
}
function sceneOver(){/* 레터박스 + 한 줄 자막 + 끝나면 다음으로 */
 var s=SCS[Q.scn.id],t=(now()-Q.scn.t0)/1000;if(!s)return;
 var bar=Math.min(H*.1,64)*sm(seg(t,0,.5))*(1-sm(seg(t,s.dur-.4,s.dur)));
 x.save();x.fillStyle='#000';x.fillRect(0,0,W,bar);x.fillRect(0,H-bar,W,bar);
 for(var i=0;i<s.subs.length;i++){
  var u=s.subs[i];if(t<u[0]||t>u[1])continue;
  var a=Math.min(sm(seg(t,u[0],u[0]+.4)),1-sm(seg(t,u[1]-.4,u[1])));
  x.textAlign='center';x.textBaseline='middle';
  var fs=Math.min(19,Math.max(13,W*.04));x.font='bold '+fs+'px system-ui,sans-serif';
  var tw=Math.min(W-24,x.measureText(u[2]).width+32);
  x.globalAlpha=.6*a;x.fillStyle='#000';x.beginPath();x.roundRect(W/2-tw/2,H-bar-58,tw,34,8);x.fill();
  T(u[2],W/2,H-bar-41,fs,'#f4f6ff',a,1,W-48);
 }
 if(t>.9)T('탭하여 건너뛰기',W-14,bar+16,11,'#cfd8f5',.5);
 x.restore();
 if(t>=s.dur&&!Q.scn.end){Q.scn.end=1;J.hold=.0001}
}

/* ================= 진행 ================= */
/* 돌진 목표를 지금 전장 안으로 제한한다 (불길·폭탄이 벽 밖이나 허공에 깔리지 않게) */
/* 마인이 된 김남운 (위에서 본 모습) */
function mineBody(px,py,sc,a,ang,flash){
 var t=now()/1000,i;
 x.save();x.translate(px,py);x.globalAlpha=Math.max(0,Math.min(1,a));
 x.fillStyle='rgba(150,70,255,.22)';x.beginPath();x.arc(0,0,(34+4*Math.sin(t*7))*sc,0,6.28);x.fill();
 x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(0,14*sc,22*sc,8*sc,0,0,6.28);x.fill();
 x.fillStyle=flash?'#fff':'#3a1650';x.strokeStyle='#c58cff';x.lineWidth=2;x.beginPath();x.ellipse(0,3*sc,17*sc,20*sc,0,0,6.28);x.fill();x.stroke();
 x.fillStyle=flash?'#fff':'#9a86a8';x.beginPath();x.arc(0,-13*sc,11*sc,0,6.28);x.fill();
 x.fillStyle='#2a0d10';x.beginPath();x.arc(0,-15*sc,11*sc,Math.PI,6.28);x.fill();
 x.fillStyle='#ff3a4a';x.fillRect(-6*sc,-13*sc,4*sc,3*sc);x.fillRect(2*sc,-13*sc,4*sc,3*sc);
 x.restore();
 dagger(px+Math.cos(ang)*22*sc,py+Math.sin(ang)*22*sc,ang,sc);
}
function mineFx(){
 var m=Q.m,i,t=now()/1000;if(!m)return;
 x.save();x.textAlign='center';x.textBaseline='middle';
  if(m.s==='tele'||m.s==='act'){
   var act=m.s==='act';
   if(m.type==='lunge'){x.strokeStyle='rgba(255,70,70,'+(act?.45:.2+.12*Math.sin(t*30))+')';x.lineWidth=40;x.lineCap='round';x.beginPath();x.moveTo(m.x,m.y);x.lineTo(m.x+Math.cos(m.ang)*(act?90:230),m.y+Math.sin(m.ang)*(act?90:230));x.stroke()}
   else if(m.type==='spin'){x.fillStyle='rgba(255,60,60,'+(act?.45:.14+.08*Math.sin(t*30))+')';x.beginPath();x.arc(m.x,m.y,96,0,6.28);x.fill();x.strokeStyle='rgba(255,170,170,.8)';x.lineWidth=2;x.stroke()}
   else{x.strokeStyle='rgba(255,90,90,.55)';x.lineWidth=2;var n=m.p2?2:1;for(i=-n;i<=n;i++){x.beginPath();x.moveTo(m.x,m.y);x.lineTo(m.x+Math.cos(m.ang+i*.3)*220,m.y+Math.sin(m.ang+i*.3)*220);x.stroke()}}
  }
  var ang=m.s==='act'&&m.type==='spin'?t*30:m.s==='tele'&&m.type!=='lunge'?m.ang-1.6:m.ang;
  mineBody(m.x,m.y,1.25,1,ang,m.fl>0);
  if(m.s==='tele')T('!',m.x,m.y-46,22,'#ff5a5a',1,1);
  for(i=0;i<m.knives.length;i++){var k=m.knives[i];dagger(k.x,k.y,k.a,.9)}
  var w=Math.min(240,W*.5),bx=W/2-w/2;x.fillStyle='rgba(30,10,40,.8)';x.fillRect(bx,30,w,8);x.fillStyle='#b06cff';x.fillRect(bx,30,w*Math.min(1,m.hold/CFG.mineHold),8);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(bx,30,w,8);
  T('마인 김남운 — 버텨라',W/2,50,12,'#e8d0ff',1,1);
 x.restore();
}
function survFx(){
 var S=Q.sv,i,t=now()/1000;
 x.save();x.textAlign='center';x.textBaseline='middle';
 for(i=0;i<S.ps.length;i++){var p=S.ps[i],st_=p.stun>0;
  x.save();x.translate(p.x,p.y);
  x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(0,9,14,6,0,0,6.28);x.fill();
  if(st_){x.rotate(1.4);x.globalAlpha=.6}
  x.fillStyle=p.c;x.beginPath();x.ellipse(0,2,11,13,0,0,6.28);x.fill();
  x.fillStyle='#e0c4a8';x.beginPath();x.arc(0,-9,7,0,6.28);x.fill();
  x.restore();
  if(st_)T('★ ★',p.x+Math.sin(t*9)*4,p.y-22,11,'#ffe9a0',1,1);
  else if(p.got){x.fillStyle='#bfff5a';x.beginPath();x.ellipse(p.x-8,p.y-24,4,6,0,0,6.28);x.fill();T('×'+p.got,p.x+5,p.y-24,12,'#bfff7a',1,1);x.strokeStyle='rgba(191,255,90,'+(.5+.4*Math.sin(t*7))+')';x.lineWidth=2;x.beginPath();x.arc(p.x,p.y-3,19,0,6.28);x.stroke()};
 }
 for(i=0;i<S.bugs.length;i++){var b=S.bugs[i],y=b.y-b.h;
  x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(b.x,b.y+5,7,3,0,0,6.28);x.fill();
  x.fillStyle='rgba(190,255,90,.22)';x.beginPath();x.arc(b.x,y,13+2*Math.sin(t*8+i),0,6.28);x.fill();
  x.strokeStyle='#8fd13a';x.lineWidth=2;x.beginPath();x.moveTo(b.x-4,y);x.lineTo(b.x-10,y-7);x.lineTo(b.x-12,y+5);x.moveTo(b.x+4,y);x.lineTo(b.x+10,y-7);x.lineTo(b.x+12,y+5);x.stroke();
  x.fillStyle='#bfff5a';x.beginPath();x.ellipse(b.x,y,5,8,0,0,6.28);x.fill();
 }
 if(S.stun>0){T('★ 기절 ★',pl.x,pl.y-30,13,'#ff9a9a',1,1);x.strokeStyle='#ff9a9a';x.lineWidth=3;x.beginPath();x.arc(pl.x,pl.y,20,-1.57,-1.57+6.283*Math.max(0,S.stun)/CFG.stunMe);x.stroke()}
 for(i=0;i<S.pop.length;i++){var q=S.pop[i];T(q.s,q.x,q.y,13,q.c,Math.min(1,q.l*2),1)}
 x.restore();
}
function arena(){
 var r;
 if(Q.ph==='surv'){r=carRectTop();return[r.x0+12,r.x1-12,16,H-14]}
 if(Q.ph==='bridge'||Q.ph==='sea'){r=bridgeRect();return[r.x0+12,r.x1-12,Q.ph==='sea'&&Q.b.edge!=null?Q.b.edge+20:16,Math.min(H-20,bridgeVoidY()-20)]}
 if(Q.ph==='light'){r=bridgeRect();return[r.x0+12,r.x1-12,lightEdge()+20,lightYc()-12]}
 return null;
}
var _dd=window.doDash;
if(typeof _dd==='function')window.doDash=function(){
 try{
  if(on()){
   if(Q.ph==='duel')return;
   if(Q.ph==='surv'&&Q.sv&&Q.sv.stun>0)return;
   var a=arena();
   if(a){mx=Math.max(a[0],Math.min(a[1],mx));my=Math.max(a[2],Math.min(a[3],my))}
  }
 }catch(e){console.error(e)}
 var had=dash,ret=_dd.apply(this,arguments);
 try{if(on()&&Q.ph==='surv'&&Q.sv&&!had&&dash)survDash(dash.x0,dash.y0,dash.x1,dash.y1);
  if(on()&&Q.ph==='light'&&!had&&dash)mineDash(dash.x0,dash.y0,dash.x1,dash.y1)}catch(e){console.error(e)}
 return ret;
};

window.SCBG=function(){
 if(!on()||!Q.ph)return false;
 try{
  if(Q.ph==='scene'){drawScene();return true}
  var b=Q.bg;
  if(b==='car'){bgCar();if((Q.ph==='duel'||Q.ph==='sys')&&Q.p)bgCarWorld()}
  else if(b==='carTop'){bgCarTop();if(Q.ph==='surv'&&Q.sv)survFx()}
  else if(b==='bridge')bgBridge(Q.ph==='sea'?'sea':'run');
  else if(b==='light'){bgBridge('light');if(Q.ph==='light'&&Q.m)mineFx()}
  else if(b==='belly'){bgBelly();if(Q.ph==='belly')bellyFx()}
 }catch(e){if(!Q.errBg){Q.errBg=1;console.error(e)}}
 return true;
};
window.step=function(rd){
 _step.apply(this,arguments);
 try{
  if(!on()||st!=='play'||J.hold>0)return;
  var ph=Q.ph;
  if(ph==='surv')stSurv(rd);else if(ph==='duel')stDuel(rd);else if(ph==='bridge')stBridge(rd);else if(ph==='sea')stSea(rd);else if(ph==='light')stLight(rd);else if(ph==='belly')stBelly(rd);
 }catch(err){if(!Q.err){Q.err=1;console.error(err)}}
};
window.jEnd=function(){
 if(J.hk==='sc'){
  var ph=Q.ph;J.hk=null;J.hold=0;
  if(ph==='scene')sceneDone();
  else if(ph==='sys'){var nx=Q.sys.next;if(nx==='final')leave();else go(nx)}
  else if(ph==='shop')go('belly');
  return;
 }
 return _jEnd.apply(this,arguments);
};

/* ================= 입력 (장면 건너뛰기·시스템창·탈출 연타) ================= */
function onTap(e){
 if(!hk())return;
 var ph=Q.ph;
 if(ph==='shop'){if(e.type==='keydown'){e.stopImmediatePropagation();e.preventDefault()}return}
 e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 if(ph==='scene'){if(now()-Q.scn.t0>900&&!Q.scn.end){Q.scn.end=1;J.hold=.0001}}
 else if(ph==='sys')sysTap();
 else if(ph==='break')breakHit();
}
addEventListener('pointerdown',onTap,true);
addEventListener('pointerup',function(e){if(hk()&&Q.ph!=='shop')e.stopImmediatePropagation()},true);
addEventListener('keydown',function(e){
 if(!hk())return;var k=e.key.toLowerCase();
 if(k==='escape'||k===' '||k==='enter'||k==='p')onTap(e);
},true);

function bellyFx(){
 var t=now()/1000,i;
 var n=liveNode();
 if(n&&Q.stage<3){var q=vp(n);x.save();x.strokeStyle='rgba(255,233,160,'+(.6+.4*Math.sin(t*9))+')';x.lineWidth=4;x.beginPath();x.arc(q.x,q.y,32+5*Math.sin(t*9),0,6.28);x.stroke();T('▼',q.x,q.y-50,18,'#ffe9a0',1,1);x.restore()}
 if(Q.tide){var td=Q.tide;x.save();
  if(td.warn>0){var ex=td.dir>0?0:W-26;x.fillStyle='rgba(190,255,90,'+(.25+.25*Math.sin(t*22))+')';x.fillRect(ex,0,26,H);x.fillStyle='rgba(255,255,255,.35)';x.fillRect(ex,td.gap-68,26,136)}
  else{x.fillStyle='rgba(150,255,60,.55)';x.fillRect(td.x-32,0,64,td.gap-68);x.fillRect(td.x-32,td.gap+68,64,H-td.gap-68)}
  x.restore()}
 for(i=0;Q.rings&&i<Q.rings.length;i++){var g=Q.rings[i];x.save();x.strokeStyle='rgba(255,90,120,.9)';x.lineWidth=10;x.beginPath();x.arc(g.x,g.y,g.r,g.g+.6,g.g+6.283-.6);x.stroke();x.restore()}
 if(Q.heart&&Q.stage===3){var h=heartPos(),pu=1+.12*Math.max(0,Math.sin(t*6));x.save();x.translate(h.x,h.y);x.scale(pu,pu);
  x.fillStyle=Q.heart.fl>0?'#fff':'#c0122f';x.strokeStyle='#ff9aa8';x.lineWidth=3;x.beginPath();x.moveTo(0,32);x.bezierCurveTo(-48,0,-34,-40,0,-16);x.bezierCurveTo(34,-40,48,0,0,32);x.fill();x.stroke();x.restore()}
 var m=Q.sq?Q.sq.m:0;
 if(m>1){x.save();x.fillStyle='#5c101c';x.fillRect(0,0,W,m);x.fillRect(0,H-m,W,m);x.fillRect(0,m,m,H-2*m);x.fillRect(W-m,m,m,H-2*m);x.strokeStyle='#ff6a7a';x.lineWidth=3;x.strokeRect(m,m,W-2*m,H-2*m);x.restore()}
}
function bellyHud(){
 var w=Math.min(320,W*.5);x.save();x.textAlign='center';x.textBaseline='middle';
 x.globalAlpha=.7;x.fillStyle='#220a10';x.fillRect(W/2-w/2,14,w,12);x.fillStyle='#ff4d6d';x.fillRect(W/2-w/2,14,w*cl(Q.V/100),12);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(W/2-w/2,14,w,12);
 T('씨-커맨더 활력 '+Math.ceil(Q.V)+'%',W/2,38,12,'#fff',1,1);
 T('점액 '+Q.mucus+' · 가시 '+Q.spikes+(Q.react?' · 위장 반응 '+Q.react:''),W/2,54,12,'#ffe9a0',1);
 x.restore();
}
function lightHud(){
 if(!Q.l)return;
 x.save();x.textAlign='center';x.textBaseline='middle';
 var w=Math.min(240,W*.5),bx=W/2-w/2;
 x.globalAlpha=.65;x.fillStyle='#08122a';x.fillRect(bx,14,w,9);x.fillStyle='#8fe9ff';x.fillRect(bx,14,w*cl(Q.l.prog),9);x.strokeStyle='#fff';x.lineWidth=1;x.strokeRect(bx,14,w,9);
 x.restore();
}
window.jOver=function(){
 _jOver.apply(this,arguments);
 try{
  if(!on()||!Q.ph){ctlShow(false);syncItems(false);return}
  ctlShow(Q.ph==='duel'&&st==='play'&&J.hold<=0);
  syncItems(Q.ph==='belly'&&st==='play'&&J.hold<=0);
  if(st==='play'&&J.hold>0&&J.hk==='sc'){
   if(Q.ph==='scene')sceneOver();else if(Q.ph==='sys')drawSys();else if(Q.ph==='break')drawBreak();
   return;
  }
  if(st!=='play')return;
  drawQuest();
  if(Q.ph==='belly')bellyHud();else if(Q.ph==='duel')duelHud();else if(Q.ph==='light')lightHud();
 }catch(err){if(!Q.err2){Q.err2=1;console.error(err)}}
};

/* ================= 개발 모드: 시나리오·구간 선택 ================= */
function jump(name){
 if(!on())return;
 begin();
 if(name==='intro')return;
 J.hk=null;J.hold=0;Q.ph=null;
 if(name==='shop'||name==='belly'||name==='break'){Q.coins=Math.max(Q.coins,600)}
 if(name==='knEnter'||name==='seaBreak'||name==='jung'||name==='escape'){
  if(name==='seaBreak'){initBridge();Q.b.adv=CFG.bridgeLen;go('sea');Q.s.t=6.3}
  else if(name==='jung'){go('light');Q.l.prog=1}
  else if(name==='knEnter'){Q.p={x:W*.26};Q.kn={x:W*.72,dir:-1}}
  if(name==='escape'){Q.bg='belly'}
  playScene(name);return;
 }
 if(name==='sea'){initBridge();Q.b.adv=CFG.bridgeLen}
 if(name==='light'){Q.egg=0}
 if(name==='mine'){go('light');Q.l.t=CFG.mineAt-.5;return}
 go(name);
 if(name==='belly'&&!(Q.own.mu||Q.own.sp)){Q.own.mu=2;Q.own.sp=2;Q.own.hl=2;Q.own.sd=1;Q.mucus=2;Q.spikes=2}
 if(name==='break')Q.own={mu:0,sp:0,hl:0,sd:0};
}
var devSel=null,devScn=null,devWasOpen=false;
/* 시나리오가 늘어나면 여기에 한 덩어리씩 추가한다: 시나리오 → 퀘스트 → 구간 */
var DEVSC=[
 {id:'free',n:'자유 모드',q:[]},
 {id:'s1',n:'시나리오 1 — 가치 증명',q:[
  ['처음',[['intro','처음부터']]],
  ['메인 — 가치 증명',[['surv','메뚜기 잡기'],['knEnter','김남운 등장 장면'],['duel','열차 대전']]],
  ['서브 — 탈출',[['bridge','다리 달리기'],['sea','씨-커맨더 등장'],['seaBreak','다리 파괴 장면'],['light','빛의 다리'],['mine','마인 김남운 (빛의 다리 중간)'],['jung','유중혁 장면']]],
  ['히든 — 커맨더 슬레이어',[['shop','도깨비 상점'],['belly','씨-커맨더 뱃속'],['break','탈출'],['escape','탈출 장면']]]
 ]}
];
function devFill(){
 var sc=DEVSC.filter(function(d){return d.id===devScn.value})[0];
 devSel.innerHTML='';
 sc.q.forEach(function(g){var og=document.createElement('optgroup');og.label=g[0];g[1].forEach(function(o){var e=document.createElement('option');e.value=o[0];e.textContent=o[1];og.appendChild(e)});devSel.appendChild(og)});
 devSel.parentNode.style.display=sc.q.length?'flex':'none';
}
function devUI(){
 if(devSel)return;
 try{
  if(typeof P==='undefined'||typeof devStart!=='function')return;
  var big=P.querySelector('.big');if(!big)return;
  var box=document.createElement('div');box.id='devsc';box.style.cssText='display:flex;flex-direction:column;gap:6px';P.insertBefore(box,big);
  var row=function(label){var l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:8px';var t=document.createElement('span');t.textContent=label;t.style.cssText='width:84px;flex:none';var s=document.createElement('select');s.style.flex='1';l.appendChild(t);l.appendChild(s);box.appendChild(l);return s};
  devScn=row('시나리오');devSel=row('퀘스트·구간');
  DEVSC.forEach(function(d){var e=document.createElement('option');e.value=d.id;e.textContent=d.n;devScn.appendChild(e)});
  devScn.onchange=devFill;devFill();
  var btn=function(label,fn){var b=document.createElement('button');b.textContent=label;b.onclick=fn;box.appendChild(b)};
  btn('▶ 선택한 곳에서 시작',function(){
   var id=devScn.value,part=devSel.value;
   if(id==='free'){window.SC={id:'free',no:0,name:'자유 모드',free:true};devStart();return}
   if(id==='s2'){window.SC={id:'s2',no:2,name:'조우',free:false};devStart();try{window.SC2.jump(part)}catch(e){console.error(e)}return}
   window.SC={id:'s1',no:1,name:'가치 증명',free:false};
   devStart();
   try{jump(part)}catch(e){console.error(e)}
  });
  btn('시나리오 선택 화면 열기',function(){
   P.style.display='none';dp=null;st='sel';if(typeof clr==='function')clr();if(window.SCN)SCN.open();
  });
 }catch(e){console.error(e)}
}
setInterval(function(){
 devUI();
 if(!devSel)return;
 var open=(typeof st!=='undefined'&&st==='dev');
 if(open&&!devWasOpen){var s=window.SC;devScn.value=(s&&!s.free&&(s.no===1||s.no===2))?'s'+s.no:'free';devFill()}
 devWasOpen=open;
},400);

window.SC1={cfg:CFG,devsc:DEVSC,get state(){return Q},go:go,jump:jump,scenes:SCS};

/* ================= 언제든 여는 도깨비 상점 (시나리오 1 물건) ================= */
if(window.GSHOP)GSHOP.reg(1,{
 show:function(){return {surv:1,duel:1,bridge:1,light:1,belly:1}[Q.ph]},
 coins:function(){return Q.coins||0},
 sub:function(){return '체력 '+pl.hp+'/'+pl.mh+' · 보호막 '+(Q.shield||0)},
 goods:function(){
  var o=Q.own,full=pl.hp>=pl.mh,L=[];
  if(Q.ph==='duel'){var left=CFG.healMax-(Q.heals||0);L.push({k:'heal',n:'체력 회복',d:'체력 1 회복 · 이번 결투에서 '+left+'번 남음',p:CFG.priceHeal,no:left<=0?'품절':full?'가득 참':''})}
  else L.push({k:'heal',n:'체력 회복',d:'체력 1 회복 · 살 때마다 값이 오른다',p:CFG.priceHeal+60*(Q.healB||0),no:full?'가득 참':''});
  L.push({k:'shield',n:'보호막',d:'피격을 한 번 막는다 (최대 3개)',p:CFG.priceShield,no:(Q.shield||0)>=3?'최대':''});
  L.push({k:'mh',n:'최대 체력 +1',d:'하트가 늘고 바로 채워진다',p:CFG.priceHp+CFG.priceHpUp*(o.mh||0)});
  if(Q.ph==='belly'){L.push({k:'mu',n:'망치해마의 점액',d:'소화액을 한 번 막아 준다',p:CFG.price});L.push({k:'sp',n:'석돼지의 뾰족한 가시',d:'혈관에 꽂으면 활력이 크게 줄어든다',p:CFG.price});L.push({k:'atk',n:'날 벼리기',d:'심장을 벨 때 피해가 늘어난다',p:CFG.priceEdge})}
  return L;
 },
 buy:function(k){
  var g=this.goods().filter(function(v){return v.k===k})[0];
  if(!g||g.no||Q.coins<g.p){sfx('no');return}
  Q.coins-=g.p;Q.spent=(Q.spent||0)+g.p;sfx('buy');
  if(k==='heal'){pl.hp++;Q.hitN=0;if(Q.ph==='duel'){Q.heals=(Q.heals||0)+1}else Q.healB=(Q.healB||0)+1}
  else if(k==='shield')Q.shield=(Q.shield||0)+1;
  else if(k==='mh'){Q.own.mh=(Q.own.mh||0)+1;pl.mh++;pl.hp++}
  else if(k==='mu')Q.mucus++;else if(k==='sp')Q.spikes++;else if(k==='atk')Q.own.atk=(Q.own.atk||0)+1;
 }
});
})();
