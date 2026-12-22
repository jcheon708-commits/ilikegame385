/* 시나리오 2「조우」 — 무너진 도시 → 금호역 → 다섯 길 중 셋(세 밤) → 철두파 습격 · 방철수 → 심판의 시간
   sc1.js와 같은 방식으로 본문 함수를 감싸서 끼어든다 (시나리오 번호가 2일 때만 동작).
   원작에 있는 것: 시나리오 창 내용, 금호역, 천인호·철두파·정희원, 땅강아지 고기.
   세 밤·가격·민심·원작 페이지·안개 규칙·대사는 게임용으로 만든 것이다. 그림은 임시 도형, 숫자는 임시값. */
(function(){
"use strict";
if(typeof reset!=='function'||typeof step!=='function'||typeof startWave!=='function'||typeof jOver!=='function'||typeof jEnd!=='function'||typeof mkE!=='function'||typeof hurtP!=='function')return;

var CFG={
 tps:18,
 tunnelLen:2600,fog:62,
 night:[0,45,50,32],  /* 밤별 사냥 시간(초) */
 cap:[0,7,9,8],spawn:[0,1.1,.9,1.1],
 slow:.035,slowMax:.45,
 price:[12,24,40],mind:[2,0,-2],
 heal:120,shield:150,hpUp:300,hpStep:150,bag:220,
 awake:35,judgeHp:42,xpRate:.5,reward:500
};
var Q={ph:null};
var on=function(){return !!(window.SC&&window.SC.no===2&&!window.SC.free)};
var now=function(){return performance.now()};
var cl=function(v){return Math.max(0,Math.min(1,v))};
var rnd=function(a,b){return a+Math.random()*(b-a)};
var hk=function(){return st==='play'&&J.hold>0&&J.hk==='s2'};
var COMBAT={tunnel:1,route:1,clash:1,raid:1,chief:1,judge:1};
var saveU=null,NN=['','첫째','둘째','셋째'];
/* 알림 문구: 큰 제목(ban)이 지나간 뒤에 뜨도록 미룰 수 있다 */
function say2(t,col,sec,delay){if(delay){Q.later={s:t,c:col,d:sec,t:delay};return}J.msg={s:t,c:col||'#ffe9a0',t:now(),d:(sec||1.5)*1000}}
function laterStep(rd){var l=Q.later;if(l&&(l.t-=rd)<=0){Q.later=null;say2(l.s,l.c,l.d)}}

var AC=null;
function sfx(k){
 try{
  if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(!C)return;AC=new C()}
  if(AC.state==='suspended')AC.resume();
  var t=AC.currentTime,tone=function(f,s,d,ty,g){var o=AC.createOscillator(),v=AC.createGain();o.type=ty||'sine';o.frequency.value=f;v.gain.setValueAtTime(.0001,t+s);v.gain.exponentialRampToValueAtTime(g||.14,t+s+.012);v.gain.exponentialRampToValueAtTime(.0001,t+s+d);o.connect(v);v.connect(AC.destination);o.start(t+s);o.stop(t+s+d+.03)};
  if(k==='buy'){tone(1318,0,.12,'triangle');tone(1760,.07,.22,'triangle');tone(2637,.13,.32,'sine',.06)}
  else if(k==='coin'){tone(1568,0,.1,'triangle',.11);tone(2093,.06,.2,'triangle',.09)}
  else if(k==='meat'){tone(392,0,.08,'triangle',.1);tone(523,.05,.1,'triangle',.08)}
  else if(k==='no'){tone(190,0,.14,'square',.07);tone(140,.1,.2,'square',.07)}
  else if(k==='ok'){tone(523,0,.12,'triangle');tone(659,.1,.12,'triangle');tone(784,.2,.34,'triangle')}
  else if(k==='sys'){tone(880,0,.08,'sine',.05);tone(1175,.07,.14,'sine',.04)}
 }catch(e){}
}

function T(s,px,py,fs,col,al,bold,maxW){
 x.globalAlpha=al==null?1:al;var f=fs;x.font=(bold?'bold ':'')+f+'px system-ui,sans-serif';
 if(maxW)while(f>9&&x.measureText(s).width>maxW){f--;x.font=(bold?'bold ':'')+f+'px system-ui,sans-serif'}
 x.fillStyle=col;x.fillText(s,px,py);
}
function wrap(s,maxW){var out=[],c='',i;for(i=0;i<s.length;i++){var t=c+s[i];if(x.measureText(t).width>maxW&&c){out.push(c);c=s[i]}else c=t}if(c)out.push(c);return out}
function circ(px,py,r,f){x.fillStyle=f;x.beginPath();x.arc(px,py,r,0,6.283);x.fill()}
function oval(px,py,a,b,f){x.fillStyle=f;x.beginPath();x.ellipse(px,py,a,b,0,0,6.283);x.fill()}
function noLv(v){if(typeof D==='undefined')return;if(v){if(Q.nl==null)Q.nl=D.nl||0;D.nl=1}else if(Q.nl!=null){D.nl=Q.nl;Q.nl=null}}
function wipe(){E=[];Bu=[];Xo=[];spawnQ=[]}
function restoreU(){if(saveU){U=saveU;saveU=null}}

/* ================= 시작 ================= */
function begin(){
 noLv(false);restoreU();
 Q={ph:null,coins:0,meat:0,bank:0,mind:0,night:1,shield:0,own:{mh:0,bag:0},nl:null,visited:{},agitDone:0,healB:0,anti:0,light:0,log:[]};
 hidePanel();
 openScene('arrive0');
}

/* ================= 멈춤 화면: 장면 · 시스템창 · 원작 페이지 (탭해서 진행) ================= */
function hold(ph){Q.ph=ph;J.hk='s2';J.hold=J.hm=9999;pl.inv=Math.max(pl.inv,2);noLv(true);Q.t0=now()}
function release(){J.hk=null;J.hold=0}
function stow(){if(pl.x>-100&&Q.ph!=='scene')Q.pos={x:pl.x,y:pl.y};pl.x=-300;pl.y=-300;ban=null;aim=false}

/* 시스템창 */
function sys(title,rows,next,col){hold('sys');ban=null;Q.sys={title:title,rows:rows,next:next,col:col||'#4fe'};sfx('sys')}
function typed(){return Math.floor((now()-Q.t0)/1000*CFG.tps)}
function sysLen(){var n=Q.sys.title.length;Q.sys.rows.forEach(function(r){n+=r.length+3});return n}
function drawSys(){
 var s=Q.sys,n=typed(),bw=Math.min(W-28,520),gap=34,rows=[];
 x.save();x.textAlign='center';x.textBaseline='middle';
 x.fillStyle='rgba(2,3,10,.6)';x.fillRect(0,0,W,H);
 x.font='15px system-ui,sans-serif';s.rows.forEach(function(r){wrap(r,bw-36).forEach(function(l){rows.push(l)})});
 var bh=88+rows.length*gap,bx=(W-bw)/2,by=H/2-bh/2;
 x.fillStyle='rgba(8,14,34,.94)';x.strokeStyle=s.col;x.lineWidth=2;x.beginPath();x.roundRect(bx,by,bw,bh,12);x.fill();x.stroke();
 T(s.title.slice(0,Math.max(0,n)),W/2,by+30,19,s.col,1,1,bw-26);
 var left=n-s.title.length-3,i;
 for(i=0;i<rows.length;i++){if(left<=0)break;T(rows[i].slice(0,left),W/2,by+66+gap*i,15,'#fff',1,0,bw-30);left-=rows[i].length+3}
 if(n>=sysLen())T('탭하여 계속',W/2,by+bh-16,13,'#ffe9a0',.55+.4*Math.sin(now()/200),1);
 x.restore();
}

/* 원작 페이지 (김독자가 아는 소설) */
function page(lines,next,broken){hold('page');Q.pg={lines:lines,next:next,broken:broken};sfx(broken?'no':'sys')}
function drawPage(){
 var p=Q.pg,t=(now()-Q.t0)/1000,bw=Math.min(W-40,420),rows=[],gl=p.broken&&t>1.6;
 x.save();x.textAlign='center';x.textBaseline='middle';
 x.fillStyle='rgba(2,3,10,.78)';x.fillRect(0,0,W,H);
 x.font='15px serif';p.lines.forEach(function(r){wrap(r,bw-44).forEach(function(l){rows.push(l)})});
 var bh=110+rows.length*28,bx=(W-bw)/2,by=H/2-bh/2;
 if(gl){x.translate(Math.sin(now()/23)*3,0)}
 x.fillStyle='#e9e0c6';x.fillRect(bx,by,bw,bh);x.strokeStyle='#8a7a52';x.lineWidth=2;x.strokeRect(bx+6,by+6,bw-12,bh-12);
 T('『멸살법』 · 다음 장면',W/2,by+28,13,'#7a6a42',1,1);
 rows.forEach(function(l,i){x.globalAlpha=1;x.font='15px serif';x.fillStyle=gl?'rgba(60,40,30,.3)':'#2c2416';x.fillText(l,W/2,by+62+i*28)});
 if(gl){x.strokeStyle='#c0203a';x.lineWidth=3;x.beginPath();x.moveTo(bx+20,by+40);x.lineTo(bx+bw*.55,by+bh*.55);x.lineTo(bx+bw-18,by+bh-30);x.stroke();
  T('[원작의 전개가 달라졌습니다.]',W/2,by+bh/2,19,'#c0203a',1,1,bw-20)}
 T('탭하여 계속',W/2,by+bh-22,12,'#7a6a42',.6+.35*Math.sin(now()/200),1);
 x.restore();
}

/* 인게임 장면 */
var SC_={
 arrive0:{dur:3.6,next:function(){sys('[메인 시나리오 #2 — 조우]',['분류: 메인 · 난이도: E','클리어 조건: 터널을 주파해 첫 번째 거점 지역의 생존자와 만나시오.','보상: 500 코인'],function(){go('tunnel')})}},
 arrive:{dur:4.5,next:function(){Q.coins+=CFG.reward;sfx('ok');sys('[메인 시나리오 #2 — 조우 클리어]',['보상: '+CFG.reward+' 코인','금호역에는 식량이 없습니다.'],function(){release();hubInit('meet')})}},
 clashIn:{dur:5,next:function(){go('clash')}},
 raidIn:{dur:5,next:function(){go('raid')}},
 awake:{dur:4.2,next:function(){go('judge')}},
 end:{dur:9,next:function(){
  var t=tier(),E_={good:['함께 싸운 사람들','사람들이 모닥불 자리를 내주었다.'],mid:['말없는 새벽','사람들은 말없이 제자리로 돌아갔다.'],bad:['물러서는 사람들','이겼지만 아무도 다가오지 않았다.']}[t],seen={};
  try{localStorage.setItem('sbc_s2','1');seen=JSON.parse(localStorage.getItem('sbs2_end')||'{}')||{};seen[t]=1;localStorage.setItem('sbs2_end',JSON.stringify(seen))}catch(e){seen[t]=1}
  sys('[시나리오 2 — 조우 종료]',['결말: 「'+E_[0]+'」',E_[1],'지나온 길: '+(Q.log.map(function(k){return RT[k].n}).join(' → ')||'없음'),'남은 코인 '+Q.coins+' · 본 결말 '+Object.keys(seen).length+'/3'],function(){leave()})}}
};
function openScene(id){hold('scene');Q.scn={id:id,end:0};wipe();stow()}
function sceneEnd(){var s=SC_[Q.scn.id];release();s.next()}

function person(px,py,col,back,sc){
 sc=sc||1;oval(px,py+11*sc,13*sc,5*sc,'rgba(0,0,0,.35)');oval(px,py+1*sc,10*sc,12*sc,col);
 circ(px,py-11*sc,7*sc,'#e0c4a8');
 if(back)circ(px,py-12*sc,7*sc,'#2a211c');else{x.fillStyle='#201810';x.fillRect(px-4*sc,py-13*sc,2*sc,2*sc);x.fillRect(px+2*sc,py-13*sc,2*sc,2*sc)}
}
function inho(px,py){person(px,py,'#3c5f4a',false,1.2);x.strokeStyle='#201810';x.lineWidth=2;x.beginPath();x.moveTo(px-6,py-14);x.lineTo(px-1,py-14);x.moveTo(px+1,py-14);x.lineTo(px+6,py-14);x.stroke();T('천인호',px,py-31,11,'#c8ffd8',1,1)}
function hw(px,py,awake){
 if(awake){x.fillStyle='rgba(255,40,70,'+(.22+.1*Math.sin(now()/110))+')';x.beginPath();x.arc(px,py-2,30,0,6.283);x.fill()}
 person(px,py,'#8a3a4a',false,1.15);
 x.fillStyle='#15101a';x.beginPath();x.arc(px,py-16,8,3.14,6.283);x.fill();circ(px,py-24,4,'#15101a');
 x.strokeStyle='#e8eefc';x.lineWidth=3;x.beginPath();x.moveTo(px+11,py+4);x.lineTo(px+28,py-14);x.stroke();
}
function bubble(px,py,s){
 x.font='13px system-ui,sans-serif';var rows=wrap(s,Math.min(220,W-60)),w=0;rows.forEach(function(r){w=Math.max(w,x.measureText(r).width)});
 w+=18;var h=rows.length*17+10,bx=Math.max(8,Math.min(W-w-8,px-w/2)),by=Math.max(8,py-h-32);
 x.globalAlpha=.94;x.fillStyle='#f4f1e8';x.beginPath();x.roundRect(bx,by,w,h,8);x.fill();
 rows.forEach(function(r,i){T(r,bx+w/2,by+13+i*17,13,'#20182a',1,0)});
}
function bgStation(){
 x.fillStyle='#14121c';x.fillRect(0,0,W,H);
 x.fillStyle='#24202e';x.fillRect(0,H*.32,W,H*.68);
 x.fillStyle='#0a0910';x.fillRect(0,0,W,H*.2);
 x.strokeStyle='#3a3446';x.lineWidth=2;for(var i=0;i<W;i+=54){x.beginPath();x.moveTo(i,H*.32);x.lineTo(i,H);x.stroke()}
 x.fillStyle='#c9a13a';x.fillRect(0,H*.31,W,5);
 if(Q.ph==='chief'||Q.ph==='judge'||Q.ph==='raid')return;
 x.fillStyle='#e07a1a';x.fillRect(W/2-70,H*.235,140,26);x.textAlign='center';x.textBaseline='middle';T('금호  Geumho',W/2,H*.235+13,13,'#fff',1,1);
}
function fire(px,py){var f=1+.15*Math.sin(now()/90);x.fillStyle='rgba(255,150,60,.16)';x.beginPath();x.arc(px,py,70*f,0,6.283);x.fill();oval(px,py+6,16,6,'#3a2414');oval(px,py-4,8*f,13*f,'#ff8a2a');oval(px,py,4,7,'#ffe27a')}
/* 민심은 숫자 대신 풍경으로: 좋으면 불가에 모여 마주 보고, 나쁘면 등 돌리고 천인호 곁으로 */
function crowdView(){
 var fx=W*.34,fy=H*.55,ix=W*.74,iy=H*.52,good=Math.max(0,Math.min(8,4+Q.mind)),i,cols=['#8a93b8','#a58d7a','#7a9a8a','#9a7f9f'];
 fire(fx,fy);
 for(i=0;i<8;i++){
  var g=i<good,a=(g?i/Math.max(1,good):(i-good)/Math.max(1,8-good))*6.283+.5,cx=g?fx:ix,cy=g?fy:iy,rr=g?58:52;
  person(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.6,cols[i%4],!g);
 }
 inho(ix,iy);
 return{fx:fx,fy:fy,ix:ix,iy:iy};
}
/* 마지막 장면: 줄거리는 같고, 사람들의 태도가 다르다 */
function endScene(t){
 var tr_=tier(),i,k=cl((t-1.2)/2.4),fx=W*.5,fy=H*.62,cols=['#8a93b8','#a58d7a','#7a9a8a','#9a7f9f'];
 for(i=0;i<3;i++){x.save();x.translate(W*.74+i*30,H*.84);x.rotate(1.5);x.globalAlpha=.5;person(0,0,'#5a2f2f',true);x.restore()}x.globalAlpha=1;
 fire(fx,fy);
 for(i=0;i<8;i++){
  var a=i/8*6.283+.4,nx=fx+Math.cos(a)*78,ny=fy+Math.sin(a)*46,px=nx,py=ny,back=false;
  if(tr_==='good'){if(i===1||i===2){px+=((i===1?1:-1)*34)*k;py+=8*k}} /* 자리를 비켜 준다 */
  else if(tr_==='bad'){px+=Math.cos(a)*80*k;py+=Math.sin(a)*46*k} /* 물러선다 */
  else{px+=Math.cos(a)*44*k;back=k>.5}
  person(px,py,cols[i%4],back,1);
 }
 var gx=W*.5,gy=H*.86-(tr_==='good'?H*.86-(fy+58):0)*k;
 hw(gx+22,gy,false);person(gx-16,gy+4,'#46608a',false,1.2);
 if(tr_==='good'){if(t>2.4&&t<5.4)bubble(fx-70,fy-20,'여기 앉으세요. 불 가까이로.');if(t>5.4)bubble(gx+22,gy-10,'이 사람들은 당신이 구한 거예요.')}
 else if(tr_==='bad'){if(t>2.4&&t<5.4)bubble(fx-60,fy-60,'가까이 오지 마세요…');if(t>5.4)bubble(gx+22,gy-10,'당신이 고른 거예요. 전부.')}
 else{if(t>3&&t<5.6)bubble(gx+22,gy-10,'아무도 말을 안 하네요.');if(t>5.6)bubble(gx-16,gy,'그래도 살아 있잖아요.')}
}
function drawScene(){
 var id=Q.scn.id,t=(now()-Q.t0)/1000,i;
 x.save();x.textAlign='center';x.textBaseline='middle';
 if(id==='arrive0'){
  x.fillStyle='#08070d';x.fillRect(0,0,W,H);
  x.strokeStyle='#2b2636';x.lineWidth=16;x.beginPath();x.arc(W/2,H*.72,Math.min(W*.42,230),3.14,6.283);x.stroke();
  person(W/2,H*.68,'#46608a',true,1.3);
  for(i=0;i<9;i++){var yy=H+40-t*40+Math.sin(t*2+i)*8;circ(i*W/8,yy+(i%3)*14,54,'rgba(120,200,80,.3)')}
  if(t>.6)T('뒤에서 맹독안개가 밀려온다',W/2,H*.3,17,'#c8ff9a',cl(t-.6),1,W-30);
 }else{
  bgStation();
  if(id==='arrive'){
   fire(W*.34,H*.55);for(i=0;i<5;i++)person(W*.34+Math.cos(i*1.3+2)*66,H*.55+Math.sin(i*1.3+2)*38,['#8a93b8','#a58d7a','#7a9a8a'][i%3],t<1.4);
   inho(W*.74,H*.52);var wx=Math.max(W*.52,W*1.05-t*W*.3);person(wx,H*.7,'#46608a',false,1.2);
   if(t>1.8)bubble(W*.74,H*.52,'새로 오셨군요. 여긴 먹을 게 없습니다.');
  }else if(id==='agit'){
   var p=crowdView();
   bubble(p.ix,p.iy,t<2.6?'저 사람, 고기로 장사를 하는 거 보셨죠?':'굶는 사람을 두고 혼자 배를 불리는 게 맞습니까?');
  }else if(id==='react'){
   var q=crowdView(),m=Q.lastPrice;
   if(t>.8)bubble(Q.mind>=1?q.fx+40:q.ix,Q.mind>=1?q.fy:q.iy,Q.mind>=2?'덕분에 살았어요. 여기 앉으세요.':Q.mind<=-2?'저것 좀 보세요. 우리 목숨값을 매기고 있어요.':m===2?'…너무 비싸.':'일단 먹고 봅시다.');
   person(W*.5,H*.74,'#46608a',false,1.2);
  }else if(id==='clashIn'){
   var k=crowdView(),m=Math.min(3,Math.floor(t*2));for(i=0;i<m;i++){var bx=W*.14+i*42,by_=H*.72+(i%2)*20;person(bx,by_,'#5a2f2f',false,1.2)}
   person(W*.55,H*.74,'#46608a',false,1.2);if(t>1.3)bubble(W*.18,H*.72,t<3.2?'신입이면 신고식을 해야지.':'가진 거 다 내놔.');
  }else if(id==='raidIn'){
   var c=crowdView(),n=Math.min(6,Math.floor(t*2.2));
   for(i=0;i<n;i++){var tx=W*.62+(i%3)*44,ty=H*.68+Math.floor(i/3)*38;person(tx,ty,'#5a2f2f',false,1.15);x.strokeStyle='#bbb';x.lineWidth=3;x.beginPath();x.moveTo(tx+10,ty);x.lineTo(tx+19,ty-15);x.stroke()}
   hw(W*.2,H*.72,false);T('정희원',W*.2,H*.72-34,11,'#ffd0d8',1,1);
   if(t>1.4)bubble(c.ix,c.iy,t<3.2?'생존비를 내셔야죠. 안 내면 고기를 가져갑니다.':'철두파, 데려가.');
  }else if(id==='awake'){
   x.fillStyle='rgba(40,0,10,'+cl(t)*.6+')';x.fillRect(0,0,W,H);
   hw(W/2,H*.56,t>1);
   if(t>.3&&t<2.4)bubble(W/2,H*.56,'…더는 못 보겠어.');
   if(t>1.6)T('[특성 「멸악의 심판자」가 개화합니다.]',W/2,H*.3,17,'#ff8a9a',cl(t-1.6),1,W-24);
   if(t>2.6)T('[심판의 시간이 시작됩니다.]',W/2,H*.3+30,15,'#fff',cl(t-2.6),1,W-24);
  }else if(id==='end'){endScene(t);
  }
 }
 if(t>1&&id!=='end'||t>5)T('탭하여 넘기기',W/2,H-18,12,'#ffe9a0',.6,1);
 x.restore();
}

/* ================= 선택 창 (장사·상점·선동 대응) ================= */
var pn=null;
function panel(){
 if(pn)return pn;
 var c=document.createElement('style');
 c.textContent='#s2p{position:fixed;inset:0;z-index:4;display:none;align-items:center;justify-content:center;background:rgba(4,5,12,.82);color:#dfe8ff;font:14px system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}#s2p.on{display:flex}'+
 '#s2p .bx{width:min(94vw,460px);max-height:92vh;overflow-y:auto;box-sizing:border-box;background:#0e1228;border:1.5px solid #ffb86b;border-radius:12px;padding:14px}'+
 '#s2p h3{margin:0 0 6px;font-size:17px;color:#ffd9a0}#s2p p{margin:4px 0 10px;font-size:13px;color:#aab6d8;line-height:1.5}'+
 '#s2p button{display:block;width:100%;text-align:left;margin-top:8px;background:#222850;color:#fff;border:1px solid #ffb86b;border-radius:9px;padding:10px 12px;font:13px system-ui,sans-serif;line-height:1.5}'+
 '#s2p button.off{opacity:.35}#s2p .st{color:#ffd45e;letter-spacing:2px}#s2p button.ok{background:#ffb86b;color:#1a1020;font-weight:700;text-align:center}';
 document.head.appendChild(c);
 pn=document.createElement('div');pn.id='s2p';document.body.appendChild(pn);
 ['pointerdown','pointerup'].forEach(function(n){pn.addEventListener(n,function(e){e.stopPropagation()})});
 pn.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b||now()-Q.pnT<350)return;Q.pnPick(b.dataset.k)});
 return pn;
}
function showPanel(html,pick){panel().innerHTML='<div class="bx">'+html+'</div>';pn.classList.add('on');Q.pnPick=pick;Q.pnT=now()}
function hidePanel(){if(pn)pn.classList.remove('on')}
function btn(k,t,off){return '<button data-k="'+k+'" class="'+(off?'off':'')+'">'+t+'</button>'}

function sellPanel(){
 hold('panel');Q.bg='station';stow();
 var n=Q.bank;
 if(!n){Q.mind-=1;Q.lastPrice=1;showPanel('<h3>빈손</h3><p>가져온 고기가 없다. 사람들의 눈길이 곱지 않다.</p><button class="ok" data-k="ok">계속</button>',function(){hidePanel();release();hubInit('night')});return}
 showPanel('<h3>'+NN[Q.night]+' 밤 — 고기 '+n+'덩이</h3><p>얼마에 팔까? 값은 사람들이 기억한다.</p>'+
  btn(0,'싸게 판다 — 덩이당 '+CFG.price[0]+' (총 '+n*CFG.price[0]+' 코인)')+
  btn(1,'제값에 판다 — 덩이당 '+CFG.price[1]+' (총 '+n*CFG.price[1]+' 코인)')+
  btn(2,'비싸게 판다 — 덩이당 '+CFG.price[2]+' (총 '+n*CFG.price[2]+' 코인)')+btn('no','아직 팔지 않는다'),
  function(k){if(k==='no'){hidePanel();release();hubInit('night');return}k=+k;Q.coins+=n*CFG.price[k];Q.mind+=CFG.mind[k];Q.lastPrice=k;Q.bank=0;sfx('buy');hidePanel();release();hubInit('night')});
}
/* 도깨비 상점은 core.js의 상점 버튼으로 언제든 연다. 여기서는 시나리오 2의 물건만 정한다 */
function goods2(){
 var L=[],o=Q.own;
 L.push({k:'heal',n:'체력 회복',d:'체력 1 회복 · 살 때마다 값이 오른다',p:CFG.heal+70*Q.healB,no:pl.hp>=pl.mh?'가득 참':''});
 L.push({k:'shield',n:'보호막',d:'피격을 한 번 막는다 (최대 2개)',p:CFG.shield,no:Q.shield>=2?'최대':''});
 L.push({k:'mh',n:'최대 체력 +1',d:'하트가 늘고 바로 채워진다',p:CFG.hpUp+CFG.hpStep*o.mh});
 L.push({k:'anti',n:'맹독안개 해독제',d:'안개 피해를 3번 막는다',p:140,no:Q.anti>=3?'보유 중':''});
 L.push({k:'light',n:'손전등',d:'침수된 터널과 정전 때 넓게 보인다',p:180,no:Q.light?'보유 중':''});
 L.push({k:'bag',n:'도깨비 가방 보강',d:'고기를 들어도 덜 느려진다',p:CFG.bag,no:o.bag?'보유 중':''});
 return L;
}
function buy2(k){
 var g=goods2().filter(function(v){return v.k===k})[0];if(!g||g.no||Q.coins<g.p){sfx('no');return}
 Q.coins-=g.p;sfx('buy');
 if(k==='heal'){pl.hp++;Q.healB++}else if(k==='shield')Q.shield++;else if(k==='mh'){Q.own.mh++;pl.mh++;pl.hp++}else if(k==='anti')Q.anti=3;else if(k==='light')Q.light=1;else if(k==='bag')Q.own.bag=1;
}
function agitPanel(){
 hold('panel');Q.bg='station';stow();
 var cost=200;
 showPanel('<h3>천인호의 선동</h3><p>사람들이 술렁인다. 어떻게 할까?</p>'+
  btn('share','고기를 나눠 준다 — '+cost+' 코인어치',Q.coins<cost)+
  btn('talk','값을 치른 거래였다고 맞선다')+
  btn('skip','상대하지 않는다'),
  function(k){
   if(k==='share'){if(Q.coins<cost){sfx('no');return}Q.coins-=cost;Q.mind+=2;sfx('coin')}
   else if(k==='talk'){Q.mind+=(Q.lastPrice===2?-1:1);sfx('use')}
   else Q.mind-=1;
   hidePanel();Q.agitDone=1;release();hubInit('night');
  });
}
/* ================= 전투 구간 ================= */
function go(ph,from){
 release();hidePanel();restoreU();wipe();Q.ph=ph;Q.bg=ph==='tunnel'?'tunnel':ph==='route'?'route':'station';
 noLv(ph==='judge');pl.inv=Math.max(pl.inv,1.5);aim=false;hold_reset();
 if(ph==='tunnel')initTunnel(from);else if(ph==='route')routeInit();else if(ph==='clash')initClash();else if(ph==='raid')initRaid();else if(ph==='chief')initChief();else if(ph==='judge')initJudge();
}
function hold_reset(){if(typeof K!=='undefined')K={}}
function leave(){Q.ph=null;noLv(false);restoreU();hidePanel();st='sel';if(window.SCN)SCN.open()}
function mob(kind,px,py,look,hp,r){
 var e=mkE(kind,px,py);e.s2=look;if(hp){e.hp=e.mh=hp}if(r)e.r=r;e.c=look==='thug'?'#8a3a3a':'#8a6a48';E.push(e);return e;
}

/* ----- 1구간: 무너진 도시 (가로 화면 · 내가 움직인 만큼만 나아가고, 안개는 따로 밀려온다) ----- */
var CL=11000,SEG=[0,2500,5200,7800,9600],SEGN=['무너진 다리','잠든 괴물들','쓰러지는 빌딩','하늘의 눈','옥수역 폐허'];
function road(){return{y0:Math.round(H*.5),y1:Math.round(H-58)}}
function ly(f){var r=road();return r.y0+(r.y1-r.y0)*f}
function initTunnel(from){
 var c={cam:0,t:0,seg:from||0,fog:0,fx:0,gaps:[],cars:[],packs:[],covers:[],tiles:[],falls:[],ash:[],arena:null,done:{},boss:null,eye:{t:0,hit:0},bt:0};
 var i;
 [700,1150,1650,2150].forEach(function(x0,i){c.gaps.push({x:x0,w:80+i*8})});
 [[2790,.5],[3080,.2],[3330,.78],[3700,.3],[3960,.76],[4260,.24],[4480,.6],[4780,.34]].forEach(function(a){c.cars.push({x:a[0],f:a[1],w:92,h:44,s:0,t:0})});
 [[3010,5],[3520,6],[4090,7],[4640,8]].forEach(function(a){var m=[],k;for(k=0;k<a[1];k++)m.push({x:a[0]+rnd(-95,95),f:rnd(.12,.92)});c.packs.push({x:a[0],m:m,on:0})});
 for(i=5500;i<7600;i+=290)c.falls.push({x:i,w:150,t:0,s:0,f:(i/290%2<1)?0:1});
 for(i=7950;i<9500;i+=330)c.covers.push({x:i,f:(i/330%2<1)?.22:.74});
 for(i=9750;i<10650;i+=120)c.tiles.push({x:i,f:((i/120)%3)*.33,t:0,s:0});
 for(i=0;i<46;i++)c.ash.push({x:Math.random()*W,y:Math.random()*H,v:rnd(12,34),r:rnd(1,2.6)});
 if(c.seg>=1)c.done.a=1;if(c.seg>=2)c.done.b=1;
 c.cam=from?SEG[from]-60:0;c.fog=c.cam-260;Q.tn=c;
 pl.x=Math.min(W*.3,200);pl.y=ly(.5);
 ban={s:SEGN[c.seg],l:2.4};
 if(!from)J.msg={s:'뒤에서 독안개가 온다 — 오른쪽으로',c:'#c8ff9a',t:now(),d:3000};
}
function wx(){return Q.tn.cam+pl.x}
function arenaStart(id,waves){Q.tn.arena={id:id,waves:waves,w:0,t:.6};ban={s:'[매복] 모두 처치하라',l:2.2};sfx('no')}
function hound(x_,y_,big){var e=mob(big?'ch':'gr',x_,y_,big?'bigh':'hound',big?3:1,big?17:12);return e}
function spawnWave(n){
 var i;for(i=0;i<n;i++){var left=i%4===3;hound(left?-18:W+18+i*14,ly(Math.random()),i%5===4)}
}
function bossStart(){bossMake(Q.tn,'oksu',1)}
/* 차에 돌진하면 경적이 울린다 → 근처 괴물이 차로 몰린다 → 잠시 뒤 폭발한다 */
function carStep(dt){
 var c=Q.tn,i;
 c.packs.forEach(function(p){
  if(!p.on&&p.x+70-c.cam<W+36){p.on=1;p.e=p.m.map(function(m){var e=hound(m.x-c.cam,ly(m.f),false);e.sl=1;e.pin=1;e.pk=p;return e})}
  if(p.on&&!p.up){var wake=p.e.some(function(e){return e.dead||e.hp<e.mh||(!e.dead&&Math.hypot(pl.x-e.x,pl.y-e.y)<74)});if(wake)wakePack(p)}
 });
 c.cars.forEach(function(k){
  if(k.dead)return;k.sx=k.x-c.cam;k.sy=ly(k.f);
  if(k.s===1){k.t-=dt;k.hn=(k.hn||0)-dt;if(k.hn<=0){k.hn=.42;horn()}
   E.forEach(function(e){if(!e.dead&&(e.s2==='hound')&&Math.hypot(e.x-k.sx,e.y-k.sy)<430){if(e.pk&&!e.pk.up)wakePack(e.pk);e.lure=k}});
   if(k.t<=0){k.dead=1;E.forEach(function(e){if(e.lure===k)e.lure=null});burst(k.sx,k.sy,70,'#ffb060');Fx.push({a:[k.sx,k.sy,k.sx,k.sy],l:.4,w:250,c:'rgba(255,150,60,.5)'});shake=1;var n=0;
    E.forEach(function(e){if(!e.dead&&Math.hypot(e.x-k.sx,e.y-k.sy)<118){n++;hurt(e,1,8)}});if(Math.hypot(pl.x-k.sx,pl.y-k.sy)<92)hurtP();
    if(n>=3)say2('한꺼번에 '+n+'마리!','#8bff9a',1.3);if(!c.boomed)c.boomed=1}}
 });
}
function wakePack(p){p.up=1;p.e.forEach(function(e){e.sl=0;e.pin=0;e.ai={t:rnd(.2,1),s:0}})}
function horn(){try{if(!AC)return;var t=AC.currentTime;[392,494].forEach(function(f){var o=AC.createOscillator(),v=AC.createGain();o.type='square';o.frequency.value=f;v.gain.setValueAtTime(.045,t);v.gain.exponentialRampToValueAtTime(.0001,t+.26);o.connect(v);v.connect(AC.destination);o.start(t);o.stop(t+.28)})}catch(e){}}
function gasHurt(){if(Q.anti>0&&pl.inv<=0){Q.anti--;pl.inv=1.2;sfx('ok');say2('해독제가 안개를 막았다 (남은 '+Q.anti+')','#c8ff9a',1.2);return}hurtP()}
function stTunnel(rd){
 var c=Q.tn,r=road(),i,dt=rd*(hs>0?.03:(slow?.2:1));c.t+=rd;
 pl.y=Math.max(r.y0+4,Math.min(r.y1,pl.y));pl.x=Math.max(16,Math.min(W-16,pl.x));
 /* 전진: 매복·우두머리 중에는 화면이 멈춘다 */
 var lock=c.arena||c.boss,edge=Math.min(W*.42,330);
 if(!lock&&pl.x>edge&&c.cam+W<CL+W*.6){var mv=pl.x-edge;c.cam+=mv;pl.x=edge;window.shiftWorld(-mv,0)}
 var px=wx(),seg=0;for(i=0;i<SEG.length;i++)if(px>=SEG[i])seg=i;
 if(seg>c.seg){c.seg=seg;ban={s:SEGN[seg],l:2.4};pl.hp=Math.min(pl.mh,pl.hp+1);sfx('ok')}
 /* 안개 */
 var far=c.cam-W*.45;c.fog+=(lock?9:58)*dt*(c.t>3?1:0);c.fog=Math.max(far,Math.min(c.fog,c.cam+(lock?36:W)));
 if(px<c.fog+10){c.fx-=rd;if(c.fx<=0){c.fx=1.2;gasHurt()}}else c.fx=.3;
 if(Q.ph!=='tunnel'||J.hold>0||st!=='play')return;
 /* 1: 끊어진 다리 — 돌진으로만 건넌다 */
 for(i=0;i<c.gaps.length;i++){var g=c.gaps[i];if(!dash&&px>g.x&&px<g.x+g.w){var back=pl.x-(px-(g.x-30));pl.x=back;if(pl.x<20){var sh_=20-pl.x;c.cam-=sh_;pl.x=20}hurtP();shake=.6;J.msg={s:'틈에 빠졌다 — 돌진으로 건너라',c:'#ff9a9a',t:now(),d:1600};return}}
 /* 2: 차 — 막힌다. 주황색은 돌진으로 부순다 */
 for(i=0;i<c.cars.length;i++){var k=c.cars[i];if(k.dead)continue;var cx=k.x-c.cam,cy=ly(k.f),hx=k.w/2+10,hy=k.h/2+9;
  if(Math.abs(pl.x-cx)<hx&&Math.abs(pl.y-cy)<hy){
   if(dash){if(!k.s){k.s=1;k.t=2.7;k.hn=0;sfx('no');burst(cx,cy,12,'#ffd45e');if(!c.hint){c.hint=1;say2('경적에 괴물이 몰린다 — 곧 폭발하니 떨어져라','#ffe9a0',2.4)}}}
   else{var ox=hx-Math.abs(pl.x-cx),oy=hy-Math.abs(pl.y-cy);if(ox<oy)pl.x+=pl.x<cx?-ox:ox;else pl.y+=pl.y<cy?-oy:oy}}}
 if(seg===1||c.packs.some(function(p){return p.on&&!p.gone}))carStep(dt);
 if(seg===1&&!c.h1){c.h1=1;say2('깨우지 말고 지나가라 — 차 경적은 미끼가 된다','#ffe9a0',3.6,1.6)}
 /* 매복 */
 if(!c.done.a&&px>2350){c.done.a=1;arenaStart('a',[5,7,8])}
 if(!c.done.b&&px>5080){c.done.b=1;arenaStart('b',[7,9,10])}
 if(c.arena){var A=c.arena;if(cntMob()===0){A.t-=dt;if(A.t<=0){if(A.w<A.waves.length){spawnWave(A.waves[A.w]);A.w++;A.t=.8}else{c.arena=null;ban={s:'길이 열렸다 →',l:2};sfx('ok')}}}}
 else if(!c.boss&&seg!==3&&seg!==1&&px<10600){c.bt-=dt;if(c.bt<=0){c.bt=rnd(2.2,3.6);if(cntMob()<4&&px>400)hound(W+20,ly(Math.random()),false)}}
 /* 3: 쓰러지는 빌딩 */
 c.falls.forEach(function(f){var sx=f.x-c.cam;if(!f.s&&sx-pl.x<190&&sx-pl.x>-40){f.s=1;f.t=1.15;sfx('no')}
  else if(f.s===1){f.t-=dt;if(f.t<=0){f.s=2;f.t=0;shake=Math.max(shake,.9);var yy=ly(f.f?.72:.28);burst(sx,yy,40,'#8a8290');if(Math.abs(pl.x-sx)<f.w/2&&Math.abs(pl.y-yy)<(r.y1-r.y0)*.3&&!dash)hurtP()}}
  else if(f.s===2)f.t+=dt});
 /* 4: 하늘의 눈 — 볼 때는 잔해 뒤(초록 자리)에 */
 if(seg===3){var E_=c.eye;E_.t+=dt;var ph=E_.t%5.2;if(ph<.1)E_.hit=0;E_.gaze=ph>3.6;E_.warn=ph>2.4&&ph<=3.6;
  E_.safe=c.covers.some(function(v){return Math.abs(pl.x-(v.x-c.cam))<46&&Math.abs(pl.y-ly(v.f))<34});
  if(E_.gaze&&!E_.safe&&!E_.hit&&ph>3.9){E_.hit=1;pl.inv=0;hurtP();shake=.8;burst(pl.x,pl.y,30,'#ff5050')}}
 else c.eye.gaze=c.eye.warn=false;
 /* 5: 꺼지는 승강장 */
 c.tiles.forEach(function(t){var sx=t.x-c.cam,y0=ly(t.f),y1=ly(Math.min(1,t.f+.34));if(!t.s&&Math.abs(pl.x-sx-55)<60&&pl.y>=y0&&pl.y<=y1){t.s=1;t.t=.55}
  else if(t.s===1){t.t-=dt;if(t.t<=0){t.s=2;burst(sx+55,(y0+y1)/2,18,'#6a6478')}}
  if(t.s===2&&!dash&&pl.x>sx+8&&pl.x<sx+102&&pl.y>y0+4&&pl.y<y1-4){pl.x=sx-30;hurtP()}});
 /* 우두머리 → 계단 */
 if(!c.done.boss&&!c.boss&&px>10780&&!c.arena)bossStart();
 if(c.boss)bossStep(dt,c);
 if(c.done.boss&&wx()>11060){wipe();openScene('arrive')}
}
function ruin(px,base,w,h,col,seed){
 x.fillStyle=col;x.beginPath();x.moveTo(px,base);x.lineTo(px,base-h+(seed%3)*9);x.lineTo(px+w*.3,base-h-10);x.lineTo(px+w*.55,base-h+22);x.lineTo(px+w*.8,base-h+4);x.lineTo(px+w,base-h+28);x.lineTo(px+w,base);x.fill();
}
function layer(sp,step_,fn){var off=Q.tn.cam*sp,i0=Math.floor(off/step_)-1,i;for(i=i0;i<i0+Math.ceil(W/step_)+3;i++)fn(i*step_-off,Math.abs(i*7919%97))}
function flame(px,py,s){var f=1+.2*Math.sin(now()/80+px);x.fillStyle='rgba(255,130,40,.18)';x.beginPath();x.arc(px,py,34*s*f,0,6.283);x.fill();oval(px,py-6*s,6*s*f,13*s*f,'#ff7a20');oval(px,py-2*s,3*s,7*s,'#ffd860')}
function bgTunnel(){
 var c=Q.tn,r=road(),i,t=now()/1000;
 var g=x.createLinearGradient(0,0,0,r.y0);g.addColorStop(0,'#1a1020');g.addColorStop(.65,'#4a2430');g.addColorStop(1,'#8a4a34');x.fillStyle=g;x.fillRect(0,0,W,r.y0);
 layer(.12,120,function(px,s){ruin(px,r.y0,70+s%40,70+s*1.4,'#2a1a28',s)});
 layer(.35,190,function(px,s){var h=60+s,w=90+s%50;ruin(px,r.y0,w,h,'#1a121e',s+1);x.fillStyle='rgba(255,180,90,.55)';for(var j=0;j<6;j++)if((s+j)%4===0)x.fillRect(px+14+(j%3)*24,r.y0-h+40+Math.floor(j/3)*22,7,10);if(s%3===0)flame(px+w*.55,r.y0-h+20,1)});
 x.fillStyle='#2b2630';x.fillRect(0,r.y0-8,W,H-r.y0+8);
 x.fillStyle='#423a44';x.fillRect(0,r.y0-8,W,8);x.fillRect(0,r.y1+14,W,6);
 layer(1,90,function(px,s){x.fillStyle='rgba(210,190,120,.35)';x.fillRect(px,ly(.5),40,4);x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=2;x.beginPath();x.moveTo(px+s%60,ly((s%10)/10));x.lineTo(px+s%60+18,ly((s%10)/10)+9);x.lineTo(px+s%60+22,ly((s%10)/10)+26);x.stroke();x.fillStyle='#4a434e';x.fillRect(px+(s*3)%80,ly((s%7)/7),6+s%8,4+s%5)});
 c.gaps.forEach(function(q){var sx=q.x-c.cam;if(sx>W||sx+q.w<0)return;x.fillStyle='#07060c';x.beginPath();x.moveTo(sx,r.y0-8);for(i=0;i<=6;i++)x.lineTo(sx+((i%2)?9:-3),r.y0+(H-r.y0)*i/6);x.lineTo(sx+q.w,H);for(i=6;i>=0;i--)x.lineTo(sx+q.w+((i%2)?-8:4),r.y0+(H-r.y0)*i/6);x.fill();x.fillStyle='rgba(60,110,150,.35)';x.fillRect(sx+12,H-30,q.w-24,30);x.textAlign='center';x.textBaseline='middle';T('≫ 돌진',sx+q.w/2,r.y0+16,12,'#ffe9a0',.6+.4*Math.sin(t*6),1)});
 c.falls.forEach(function(f){var sx=f.x-c.cam;if(sx<-200||sx>W+200)return;var yy=ly(f.f?.72:.28),hh=(r.y1-r.y0)*.3;
  if(f.s<2){var k=f.s?cl(1-f.t/1.15):0;x.save();x.translate(sx+f.w*.55,r.y0-6);x.rotate(-k*k*1.15);x.fillStyle='#3a2c3a';x.fillRect(-34,-190,68,190);x.fillStyle='rgba(255,200,120,.4)';for(i=0;i<10;i++)x.fillRect(-22+(i%2)*28,-174+Math.floor(i/2)*32,12,16);x.restore();
   if(f.s){x.fillStyle='rgba(255,60,60,'+(.18+.14*Math.sin(t*24))+')';x.fillRect(sx-f.w/2,yy-hh,f.w,hh*2);x.textAlign='center';T('!',sx,yy,24,'#ff6060',1,1)}}
  else{for(i=0;i<9;i++){x.fillStyle=i%2?'#4a3c4a':'#362a36';x.save();x.translate(sx-f.w/2+i*f.w/9,yy+((i*37)%int_(hh))-hh/2);x.rotate(i);x.fillRect(-13,-8,26+(i%3)*8,15);x.restore()}}});
 c.covers.forEach(function(v){var sx=v.x-c.cam,yy=ly(v.f);if(sx<-80||sx>W+80)return;x.fillStyle='rgba(90,255,150,.16)';x.fillRect(sx-46,yy-34,92,68);x.strokeStyle='rgba(120,255,170,.7)';x.lineWidth=2;x.strokeRect(sx-46,yy-34,92,68);x.fillStyle='#554a58';x.beginPath();x.moveTo(sx-52,yy-30);x.lineTo(sx-10,yy-62);x.lineTo(sx+50,yy-38);x.lineTo(sx+44,yy-28);x.fill()});
 c.tiles.forEach(function(tl){var sx=tl.x-c.cam,y0=ly(tl.f),y1=ly(Math.min(1,tl.f+.34));if(sx<-120||sx>W+20)return;if(tl.s===2){x.fillStyle='#07060c';x.fillRect(sx,y0,110,y1-y0)}else{x.fillStyle=tl.s?'#7a4a44':'#46404c';x.fillRect(sx+(tl.s?Math.sin(t*50)*2:0),y0+2,108,y1-y0-4);x.strokeStyle='#201c26';x.lineWidth=2;x.strokeRect(sx,y0+2,108,y1-y0-4)}});
 var ex=10640-c.cam;if(ex<W+100){x.fillStyle='#e07a1a';x.fillRect(ex,r.y0-92,150,30);x.textAlign='center';x.textBaseline='middle';T('옥수  Oksu',ex+75,r.y0-77,14,'#fff',1,1)}
 var sx2=11060-c.cam;if(c.done.boss&&sx2<W+40){for(i=0;i<7;i++){x.fillStyle='rgb('+(80-i*10)+','+(70-i*9)+','+(90-i*10)+')';x.fillRect(sx2+i*13,r.y0+i*9,110-i*8,r.y1-r.y0-i*18)}T('지하로 ▶',sx2+40,r.y0-20,14,'#ffe9a0',.7+.3*Math.sin(t*5),1)}
}
function int_(v){return Math.max(1,Math.round(v))}
function car(k){
 var sx=k.sx,yy=k.sy,on=k.s===1,bl=on&&(now()/140|0)%2,q=on?Math.sin(now()/18)*1.6:0,t=now()/1000,i;if(sx==null)return;
 oval(sx,yy+22,56,9,'rgba(0,0,0,.45)');sx+=q;
 x.fillStyle=on?'#b04a34':'#5a6780';x.beginPath();x.roundRect(sx-48,yy-7,96,27,9);x.fill();x.fillStyle=on?'#c65a40':'#6c7a95';x.beginPath();x.moveTo(sx-31,yy-6);x.lineTo(sx-17,yy-27);x.lineTo(sx+17,yy-27);x.lineTo(sx+33,yy-6);x.fill();
 x.fillStyle='#16202e';x.beginPath();x.moveTo(sx-24,yy-8);x.lineTo(sx-14,yy-23);x.lineTo(sx-2,yy-23);x.lineTo(sx-2,yy-8);x.fill();x.beginPath();x.moveTo(sx+3,yy-8);x.lineTo(sx+3,yy-23);x.lineTo(sx+15,yy-23);x.lineTo(sx+26,yy-8);x.fill();
 x.fillStyle='rgba(255,255,255,.25)';x.fillRect(sx-46,yy+4,92,2);[-29,29].forEach(function(o){circ(sx+o,yy+19,10,'#14121a');circ(sx+o,yy+19,4.5,'#8a90a0')});
 x.fillStyle=bl?'#fff3b0':'#c9b56a';x.fillRect(sx+42,yy-1,7,7);x.fillStyle=bl?'#ff5a4a':'#7a2a26';x.fillRect(sx-49,yy-1,6,7);
 if(on){if(bl){x.fillStyle='rgba(255,240,160,.22)';x.beginPath();x.moveTo(sx+48,yy+2);x.lineTo(sx+140,yy-26);x.lineTo(sx+140,yy+34);x.fill()}
  for(i=0;i<3;i++){x.strokeStyle='rgba(255,226,122,'+(.7-.2*i)+')';x.lineWidth=2.5;x.beginPath();x.arc(sx,yy-30,14+i*12+(t*60)%12,-2.5,-.65);x.stroke()}
  x.strokeStyle='rgba(255,90,60,.65)';x.lineWidth=2;x.setLineDash([7,6]);x.beginPath();x.arc(k.sx,yy,92,0,6.283);x.stroke();x.setLineDash([]);x.strokeStyle='#ff6a4a';x.lineWidth=5;x.beginPath();x.arc(sx,yy-46,11,-1.57,-1.57+6.283*k.t/2.7);x.stroke()}
}
function runner(){
 var P_=Q.pp||(Q.pp={x:pl.x,y:pl.y}),w=Math.sin(now()/70)*(Math.abs(pl.x-P_.x)+Math.abs(pl.y-P_.y)>.3?6:0);P_.x=pl.x;P_.y=pl.y;
 oval(pl.x,pl.y+15,14,5,'rgba(0,0,0,.4)');x.strokeStyle='#1c2438';x.lineWidth=5;x.beginPath();x.moveTo(pl.x-3,pl.y+4);x.lineTo(pl.x-3-w,pl.y+15);x.moveTo(pl.x+3,pl.y+4);x.lineTo(pl.x+3+w,pl.y+15);x.stroke();
 x.globalAlpha=pl.inv>0&&(now()/90|0)%2?.45:1;oval(pl.x,pl.y-3,9,12,'#e8ecf8');circ(pl.x+1,pl.y-17,8,'#e0c4a8');circ(pl.x-1,pl.y-20,8,'#1a1420');x.fillStyle='#1a1420';x.fillRect(pl.x+4,pl.y-17,2,2);x.globalAlpha=1;
}
function beast(e,sc,air){
 var f=pl.x<e.x?-1:1,i,w=Math.sin(now()/90+e.y)*4;air=air||0;
 oval(e.x,e.y+e.r*.7,e.r*1.3,e.r*.4,'rgba(0,0,0,.45)');x.save();x.translate(e.x,e.y-air);x.scale(f*sc,sc);
 x.strokeStyle='#241820';x.lineWidth=4;for(i=0;i<4;i++){x.beginPath();x.moveTo(-11+i*7,4);x.lineTo(-13+i*8+(i%2?w:-w),15);x.stroke()}
 var col=e.fl>0?'#fff':'#57323c';oval(-2,-1,17,10,col);oval(13,-7,9,8,col);
 x.fillStyle=col;x.beginPath();x.moveTo(9,-13);x.lineTo(11,-22);x.lineTo(16,-13);x.fill();
 for(i=0;i<4;i++){x.fillStyle='#8a5a50';x.beginPath();x.moveTo(-14+i*7,-9);x.lineTo(-11+i*7,-18);x.lineTo(-8+i*7,-9);x.fill()}
 x.fillStyle='#f0e4d0';x.fillRect(18,-4,5,3);circ(16,-9,2.2,'#ff3a3a');x.restore();
}
function cityTop(){
 var c=Q.tn,r=road(),i,t=now()/1000,B=c.boss,near=null,nd=170;
 if(B)bossUnder(B);
 c.packs.forEach(function(p){if(!p.on)p.m.forEach(function(m){var sx=m.x-c.cam;if(sx<W+60)beast({x:sx,y:ly(m.f),r:12,fl:0},.95,0)})});
 c.cars.forEach(function(k){if(k.dead)return;k.sx=k.x-c.cam;k.sy=ly(k.f);if(k.sx>-120&&k.sx<W+120){car(k);if(!k.s){var d=Math.hypot(pl.x-k.sx,pl.y-k.sy);if(d<nd){nd=d;near=k}}}});
 E.forEach(function(e){if(!e.dead&&e.s2)foe(e)});
 if(B)bossBody(B);
 if(near&&!c.boomed){x.textAlign='center';T('≫ 돌진하면 경적',near.sx,near.sy-46,12,'#ffe9a0',.7+.3*Math.sin(t*6),1)}
 runner();
 if(B)bossHud(B);
 /* 재 */
 c.ash.forEach(function(a){a.y+=a.v/60;a.x-=a.v/90;if(a.y>H){a.y=0;a.x=Math.random()*W}if(a.x<0)a.x=W;circ(a.x,a.y,a.r,'rgba(230,200,180,.35)')});
 /* 앞쪽 잔해 (가장 빨리 흐른다) */
 layer(1.5,520,function(px,s){x.fillStyle='rgba(8,6,12,.75)';x.beginPath();x.moveTo(px,H);x.lineTo(px+30,H-24-s%20);x.lineTo(px+64,H-10);x.lineTo(px+90,H-30);x.lineTo(px+130,H);x.fill()});
 /* 안개 */
 var fx=c.fog-c.cam;if(fx>-60){var gr=x.createLinearGradient(fx-140,0,fx+20,0);gr.addColorStop(0,'rgba(60,120,40,.92)');gr.addColorStop(1,'rgba(120,200,70,.45)');x.fillStyle=gr;x.fillRect(Math.min(0,fx-140),r.y0-130,Math.max(0,fx)-Math.min(0,fx-140),H-r.y0+130);for(i=0;i<11;i++){var yy=r.y0-110+i*(H-r.y0+110)/10;circ(fx+Math.sin(t*2.4+i*1.7)*14,yy,30+Math.sin(t*3+i)*6,'rgba(130,215,75,.45)')}}
 /* 하늘의 눈 */
 if(c.eye.warn||c.eye.gaze){var ex=W/2+Math.sin(t*.9)*W*.2,ey=Math.max(150,H*.27);x.fillStyle='rgba(0,0,0,'+(c.eye.gaze?.5:.25)+')';x.fillRect(0,0,W,H);
  if(c.eye.gaze){x.fillStyle='rgba(255,60,60,.16)';x.beginPath();x.moveTo(ex,ey);x.lineTo(ex-W*.5,H);x.lineTo(ex+W*.5,H);x.fill()}
  oval(ex,ey,58,c.eye.gaze?30:8,'#e8d8b0');if(c.eye.gaze){circ(ex+Math.sin(t*3)*14,ey,19,'#c01828');circ(ex+Math.sin(t*3)*14,ey,8,'#100408')}
  x.textAlign='center';T(c.eye.safe?'숨었다':(c.eye.gaze?'들켰다!':'무언가 내려다본다 — 초록 자리로'),W/2,ey+52,15,c.eye.safe?'#8bff9a':'#ffb0b0',1,1,W-30)}
}

function cntMob(){var n=0,i;for(i=0;i<E.length;i++)if(!E[i].dead)n++;return n}

/* ----- 금호역 (걸어 다니며 말 걸기) ----- */
var RT={
 rail:{n:'버려진 선로',d:'땅강아지 떼가 구멍에서 튀어나온다.',g:'고기 조금',col:'#8a8290',sky:'#14121c',floor:'#2b2630',len:3600,st:1,mob:'bug',},
 water:{n:'침수된 터널',d:'물속이라 느리다. 물살과 누전을 조심해야 한다.',g:'깨끗한 물 — 민심이 크게 오른다',col:'#4ab0e0',sky:'#08141c',floor:'#173846',len:3900,st:2,mob:'eel',},
 mall:{n:'무너진 상가',d:'천장이 무너지고 괴물이 잔해를 던진다.',g:'코인, 손전등 — 어두운 곳이 밝아진다',col:'#ffd45e',sky:'#1c1418',floor:'#3a2e2c',len:3900,st:2,mob:'crab',},
 fog:{n:'안개 낀 지상',d:'보급 트럭까지 갔다가 안개를 뚫고 돌아와야 한다.',g:'식량 많음 — 대신 안개를 마셔 다음엔 다친 채 출발',col:'#9be060',sky:'#1c2a18',floor:'#2e3428',len:2900,st:3,mob:'shade',},
 store:{n:'철두파 창고',d:'경비의 눈을 피해야 한다. 들키면 방철수가 나온다.',g:'식량, 무기(최대 체력 +1) — 방철수가 습격에 못 온다. 민심은 내려간다',col:'#ff6a6a',sky:'#1a0e10',floor:'#322426',len:3400,st:3,mob:'thug',}
};
var RKEY=['rail','water','mall','fog','store'];

function stars(n){return '★★★'.slice(0,n)+'☆☆☆'.slice(0,3-n)}
function hubInit(mode){
 wipe();Q.ph='hub';Q.bg='station';noLv(false);Q.ia=null;
 var same=Q.hb&&Q.hb.mode===mode,h={mode:mode,spots:[],near:null};Q.hb=h;
 if(same&&Q.pos){pl.x=Q.pos.x;pl.y=Q.pos.y}else{pl.x=W/2;pl.y=H*.63}Q.pos=null;
 var add=function(id,fx,fy,label,o){var s={id:id,fx:fx,fy:fy,label:label};for(var k in o)s[k]=o[k];h.spots.push(s)};
 if(mode==='meet'){
  add('inho',.76,.5,'천인호',{who:'inho',t:'말 걸기',talk:'새 얼굴이군요. 여긴 규칙이 있습니다. 먹는 만큼 내야죠.'});
  add('hw',.16,.53,'정희원',{who:'hw',t:'말 걸기',talk:'저 사람 말 다 믿진 마요.'});
  add('man',.3,.84,'생존자',{who:'man',t:'말 걸기',talk:'사흘째 굶었어요. 위에 올라가면 다 죽는대요.'});
  ban={s:'말을 걸어 보자',l:3};
 }else if(mode==='route'){
  var pos=[[.17,.46],[.5,.42],[.83,.46],[.24,.82],[.76,.82]];
  RKEY.forEach(function(k,i){add(k,pos[i][0],pos[i][1],RT[k].n,{exit:1,t:'살펴보기',closed:!!Q.visited[k]})});
  if(!same)ban={s:NN[Q.night]+' 밤 — 길 선택',l:3};
 }else{
  if(Q.bank>0)add('sell',.2,.48,'손님',{who:'man',t:'거래하기',talk:'고기… 팔 거죠?'});
  if(Q.night===2&&!Q.agitDone)add('agit',.76,.52,'천인호',{who:'inho',t:'따지기',talk:'사람들이 당신 얘기를 합니다.'});
  add('hw',.8,.76,'정희원',{who:'hw',t:'말 걸기',line:['어디서 구해 온 거예요, 그거.',Q.mind<0?'다들 당신을 무서워해요. 알아요?':'사람들이 조금은 웃네요.','내일 밤은… 느낌이 안 좋아요.'][Q.night-1]});
  add('sleep',.3,.86,'모닥불',{who:'fire',t:'밤 넘기기'});
  if(!same)ban={s:'밤을 정리하자',l:2.6};
 }
}
function spotXY(s){return{x:Math.max(46,Math.min(W-46,W*s.fx)),y:H*s.fy}}
function stHub(rd){
 var h=Q.hb,near=null,bd=66;
 pl.y=Math.max(H*.38,Math.min(H-24,pl.y));
 h.spots.forEach(function(s){var p=spotXY(s),d=Math.hypot(pl.x-p.x,pl.y-p.y);if(d<bd&&!s.closed){bd=d;near=s}});
 h.near=near;
 if(near&&!(h.mode==='meet'&&near.done)&&!h.go){var p=spotXY(near);Q.ia={x:p.x,y:p.y-(near.exit?74:66),t:near.t,fn:function(){spotAct(near)}}}else Q.ia=null;
 if(h.go&&(h.go-=rd)<=0){h.go=0;openScene('clashIn')}
}
function spotAct(s){
 var h=Q.hb;
 if(s.line){s.said=now();s.talk=s.line;sfx('sys');return}
 if(h.mode==='meet'){s.done=1;s.said=now();sfx('sys');if(h.spots.every(function(q){return q.done}))h.go=2.8;return}
 if(s.exit){routeConfirm(s.id);return}
 if(s.id==='sell')sellPanel();else if(s.id==='agit')agitPanel();else if(s.id==='sleep')sleepConfirm();
}
function routeConfirm(id){
 var R=RT[id];hold('panel');Q.bg='panelroute';stow();
 showPanel('<h3 style="color:'+R.col+'">'+R.n+' <span class="st">'+stars(R.st)+'</span></h3><p>'+R.d+'</p><p style="color:#ffe9a0">얻는 것: '+R.g+'</p>'+(Q.night===3?'<p style="color:#ff9a9a">셋째 밤이라 우두머리가 변이해 더 강하다.</p>':'')+
  '<button class="ok" data-k="go">들어간다</button>'+btn('no','돌아선다'),
  function(k){hidePanel();release();if(k==='go'){Q.pos=null;Q.route=id;page(routePage(id),function(){go('route')},Q.night===3)}else hubInit('route')});
}
function sleepConfirm(){
 hold('panel');Q.bg='station';stow();var w=[];
 if(Q.bank>0)w.push('팔지 않은 고기 '+Q.bank+'덩이는 밤새 상한다.');if(Q.night===2&&!Q.agitDone)w.push('천인호를 그냥 두면 소문이 퍼진다.');
 showPanel('<h3>모닥불</h3><p>'+(Q.night===3?'불을 쬐며 눈을 붙인다. 마지막 밤이다.':'눈을 붙이고 다음 밤을 준비한다.')+'</p>'+w.map(function(t){return '<p style="color:#ff9a9a">'+t+'</p>'}).join('')+'<button class="ok" data-k="go">밤을 넘긴다</button>'+btn('no','아직 할 일이 있다'),
  function(k){hidePanel();release();if(k!=='go'){hubInit('night');return}
   if(Q.night===2&&!Q.agitDone){Q.agitDone=1;Q.mind-=1}if(Q.bank>0){Q.bank=0;Q.mind-=1}
   Q.pos=null;if(Q.night===3){openScene('raidIn');return}Q.night++;sfx('ok');hubInit('route')});
}
function routePage(id){
 if(Q.night===3)return['셋째 밤.',RT[id].n+'에는 아무 일도 없다.'];
 return[RT[id].n+'.',{rail:'선로 구멍에서 놈들이 기어 나온다.',water:'물살이 밀려오면 버텨라. 전류가 튀면 물러서라.',mall:'그림자가 지면 피해라. 코인 상자는 돌진으로 부순다.',fog:'트럭까지 갔다가 돌아와야 한다. 안개는 앞에서 온다.',store:'불빛에 걸리면 끝장이다.'}[id]];
}
function hubDraw(){
 var h=Q.hb,t=now()/1000,i;
 if(h.mode!=='route'){var bad=h.mode==='night'?Math.max(0,Math.min(5,2-Q.mind)):0;fire(W*.44,H*.6);for(i=0;i<5;i++)person(W*.44+Math.cos(i*1.3+2)*64,H*.6+Math.sin(i*1.3+2)*36,['#8a93b8','#a58d7a','#7a9a8a'][i%3],h.mode==='night'&&i<bad)}
 h.spots.forEach(function(s){
  var p=spotXY(s),on_=h.near===s;
  if(s.exit){var R=RT[s.id];x.globalAlpha=s.closed?.3:1;
   if(on_){x.fillStyle=R.col;x.globalAlpha=.14;x.beginPath();x.arc(p.x,p.y,58,0,6.283);x.fill();x.globalAlpha=1}
   x.fillStyle='#05040a';x.beginPath();x.arc(p.x,p.y,34,3.14,6.283);x.fill();x.fillRect(p.x-34,p.y,68,24);
   x.strokeStyle=R.col;x.lineWidth=3;x.beginPath();x.moveTo(p.x-34,p.y+24);x.lineTo(p.x-34,p.y);x.arc(p.x,p.y,34,3.14,6.283);x.lineTo(p.x+34,p.y+24);x.stroke();
   if(s.closed){x.strokeStyle='#777';x.lineWidth=5;x.beginPath();x.moveTo(p.x-26,p.y-18);x.lineTo(p.x+26,p.y+20);x.moveTo(p.x+26,p.y-18);x.lineTo(p.x-26,p.y+20);x.stroke()}
   T(s.closed?'무너짐':R.n,p.x,p.y+38,12,s.closed?'#999':'#fff',1,1,110);if(!s.closed)T(stars(R.st),p.x,p.y+4,13,'#ffd45e',1,1);x.globalAlpha=1;
  }else{
   if(s.who==='inho')inho(p.x,p.y);else if(s.who==='hw')hw(p.x,p.y,false);else if(s.who==='fire')fire(p.x,p.y);else person(p.x,p.y,'#a58d7a',false,1.15);
   if(s.who!=='inho'&&!on_)T(s.label,p.x,p.y-36,11,'#ffe9c0',1,1,120);
   if(h.mode==='meet'&&!s.done&&!on_)T('!',p.x,p.y-54-Math.sin(t*5)*3,20,'#ffe9a0',1,1);
  }
 });
 h.spots.forEach(function(s){if(s.talk&&s.said&&now()-s.said<3600){var p=spotXY(s);bubble(p.x,p.y-(h.near===s&&Q.ia?58:0),s.talk)}});
}

/* ----- 길 (가로 진행 · 끝에 우두머리 · 끝나면 역으로) ----- */
function routeInit(){
 var id=Q.route,R=RT[id],i;
 var c={id:id,R:R,cam:0,t:0,done:{},boss:null,meats:[],live:[],haz:[],crates:[],guards:[],holes:[],back:false,arena:null,bt:2,fog:0,fx:0,alarm:0,ht:2,L:R.len};
 Q.rt=c;Q.meat=0;
 pl.x=Math.min(W*.3,180);pl.y=ly(.5);
 if(id==='mall')for(i=800;i<c.L-500;i+=520)c.crates.push({x:i,f:(i/520%2<1)?.2:.8});
 if(id==='rail')for(i=700;i<c.L-500;i+=600)c.holes.push({x:i,f:(i/600%2<1)?.25:.75,t:1});
 if(id==='store'){for(i=800;i<c.L-600;i+=430)c.guards.push({x:i,f:.5,a:rnd(0,6),ph:rnd(0,6)});for(i=1000;i<c.L-600;i+=860)c.crates.push({x:i,f:.1})}
 if(id==='fog')c.fog=c.L+W;
 if(Q.gas){Q.gas=0;pl.hp=Math.max(1,pl.hp-1);J.msg={s:'지난밤 마신 안개 때문에 다친 채 출발한다',c:'#c8ff9a',t:now(),d:2600}}
 ban={s:R.n,l:2.6};
}
function rWx(){return Q.rt.cam+pl.x}
function rHound(px,py,big){
 var k=Q.rt.R.mob,e;
 if(big&&k!=='bug'&&k!=='shade')e=hound(px,py,true);
 else e=mob('gr',px,py,k,k==='crab'?2:k==='thug'?2:1,k==='bug'?9:13);
 if(k==='eel'||k==='shade')e.c='rgba(0,0,0,0)';
 Q.rt.live.push(e);return e}
function routeBoss(){bossMake(Q.rt,Q.rt.id,Q.night)}
function routeHurtMsg(s){J.msg={s:s,c:'#ff9a9a',t:now(),d:1400}}
function stRoute(rd,px0,py0){
 var c=Q.rt,r=road(),i,id=c.id,dt=rd*(hs>0?.03:(slow?.2:1));c.t+=rd;
 /* 무게와 물살은 걸은 거리에만 */
 if(!dash&&!c.boss){var f=1-Math.min(CFG.slowMax,Q.meat*CFG.slow*.6*(Q.own.bag?.5:1));
  if(id==='water')f*=.72;pl.x=px0+(pl.x-px0)*f;pl.y=py0+(pl.y-py0)*f}
 pl.y=Math.max(r.y0+4,Math.min(r.y1,pl.y));pl.x=Math.max(16,Math.min(W-16,pl.x));
 var lock=c.arena||c.boss,mv=0;
 if(!lock){
  var edge=c.back?Math.max(W*.58,W-330):Math.min(W*.42,330);
  if(!c.back&&pl.x>edge&&c.cam+W<c.L+W*.6)mv=pl.x-edge;
  if(c.back&&pl.x<edge&&c.cam>0)mv=Math.max(pl.x-edge,-c.cam);
  if(mv){c.cam+=mv;pl.x-=mv;window.shiftWorld(-mv,0);c.meats.forEach(function(m){m.x-=mv})}
 }
 var wxp=rWx(),far=c.back?c.L-wxp:wxp;
 /* 매복 두 번 */
 if(!c.done.a&&!c.back&&wxp>c.L*.3&&id!=='store'){c.done.a=1;arenaR([4+Q.night,5+Q.night])}
 if(!c.done.b&&!c.back&&wxp>c.L*.65&&id!=='store'){c.done.b=1;arenaR([5+Q.night,6+Q.night])}
 if(c.arena){var A=c.arena;if(cntMob()===0){A.t-=dt;if(A.t<=0){if(A.w<A.waves.length){var n=A.waves[A.w++]+(id==='rail'?3:0);for(i=0;i<n;i++)rHound(i%4===3?-18:W+18+i*14,ly(Math.random()),i%5===4);A.t=.8}else{c.arena=null;ban={s:c.back?'← 돌아가라':'길이 열렸다 →',l:2};sfx('ok')}}}}
 else if(!c.boss&&id!=='store'){c.bt-=dt;if(c.bt<=0){c.bt=rnd(1.8,3);if(cntMob()<3+Q.night){var nb=id==='rail'?3:1;while(nb--)rHound(c.back?-20-nb*14:W+20+nb*14,ly(Math.random()),false)}}}
 /* 길마다 다른 것 */
 if(id==='rail'){c.holes.forEach(function(h){var sx=h.x-c.cam;if(sx<0||sx>W||lock)return;h.t-=dt;if(h.t<=0){h.t=2.2;if(cntMob()<7){var e=rHound(sx,ly(h.f),false);burst(e.x,e.y,14,'#8a6a48')}}})}
 if(id==='water'){
  var ph=c.t%6;c.cur=ph>4;c.warnCur=ph>3&&ph<=4;
  if(c.cur&&!dash&&!c.boss)pl.x=Math.max(16,pl.x-95*dt);
  c.ht-=dt;if(c.ht<=0&&!c.boss){c.ht=2.4;c.haz.push({x:wxp+rnd(40,260),y:ly(Math.random()),r:62,t:1.1,k:'zap'})}
 }
 if(id==='mall'){c.ht-=dt;if(c.ht<=0&&!c.boss){c.ht=1.1;c.haz.push({x:wxp+rnd(-40,220),y:ly(Math.random()),r:42,t:1,k:'rock'})}}
 for(i=c.haz.length-1;i>=0;i--){var z=c.haz[i];z.t-=dt;
  if(z.t<=0&&!z.fired){z.fired=1;var sx=z.x-c.cam;burst(sx,z.y,24,z.k==='zap'?'#9fe8ff':'#9a8a78');if(z.k==='rock')shake=Math.max(shake,.4);if(!dash&&Math.hypot(pl.x-sx,(pl.y-z.y)*1.3)<z.r)hurtP()}
  if(z.t<-.3)c.haz.splice(i,1);if(Q.ph!=='route'||J.hold>0)return}
 c.crates.forEach(function(k){if(k.dead)return;var sx=k.x-c.cam,yy=ly(k.f);if(Math.hypot(pl.x-sx,pl.y-yy)<30||(dash&&sd(sx,yy,dash.x0,dash.y0,dash.x1,dash.y1)<26)){k.dead=1;burst(sx,yy,22,'#ffd45e');sfx('coin');if(id==='store'){for(var j=0;j<3;j++)c.meats.push({x:sx+rnd(-24,24),y:yy+rnd(10,40)})}else Q.coins+=60}});
 if(id==='store'){
  c.guards.forEach(function(g){if(g.out)return;var sx=g.x-c.cam;g.ph+=dt;var yy=ly(.5+.42*Math.sin(g.ph*.9));g.y=yy;var ang=Math.sin(g.ph*.6+g.a)*1.3+3.14;g.ang=ang;
   if(sx<-40||sx>W+40)return;
   var dx=pl.x-sx,dy=pl.y-yy,d=Math.hypot(dx,dy),da=Math.abs(Math.atan2(Math.sin(Math.atan2(dy,dx)-ang),Math.cos(Math.atan2(dy,dx)-ang)));
   if(dash&&sd(sx,yy,dash.x0,dash.y0,dash.x1,dash.y1)<24){g.out=1;burst(sx,yy,16,'#fff');sfx('coin');return}
   if(d<150&&da<.5&&!dash){g.see=(g.see||0)+dt;if(g.see>.45){g.out=1;c.alarm++;routeHurtMsg('들켰다!');sfx('no');shake=.6;for(var j=0;j<2+c.alarm;j++){var e=mob('gr',j%2?-18:W+18,ly(Math.random()),'thug',2,13);c.live.push(e)}}}else g.see=0;
  });
 }
 if(id==='fog'){
  if(!c.back&&!c.arena&&!c.boss&&c.done.boss){c.back=true;c.fog=c.cam+W+120;ban={s:'← 돌아가라',l:3.4};sfx('no')}
  if(c.back){c.fog-=26*dt;if(rWx()>c.fog-10){c.fx-=rd;if(c.fx<=0){c.fx=1.6;gasHurt()}}else c.fx=.5}
 }
 if(Q.ph!=='route'||J.hold>0||st!=='play')return;
 /* 고기 */
 for(i=c.live.length-1;i>=0;i--){var e=c.live[i];if(e.dead){c.live.splice(i,1);var n2=(e.s2==='egg'||e.s2==='fogf'||e.s2==='boss')?0:e.s2==='bigh'?2:(Math.random()<(id==='rail'?.2:.45)?1:0);while(n2--)c.meats.push({x:e.x+rnd(-18,18),y:Math.max(r.y0,Math.min(r.y1,e.y+rnd(-18,18)))})}}
 for(i=c.meats.length-1;i>=0;i--){var m=c.meats[i];if(c.done.boss){m.x=Math.max(14,Math.min(W-14,m.x))}else if(m.x<-60){c.meats.splice(i,1);continue}var dx2=pl.x-m.x,dy2=pl.y-m.y,q=Math.hypot(dx2,dy2)||1;if(q<80){m.x+=dx2/q*300*dt;m.y+=dy2/q*300*dt}if(q<18){c.meats.splice(i,1);Q.meat++;sfx('meat')}}
 /* 우두머리 */
 var bossAt=c.L-260;
 if(!c.done.boss&&!c.boss&&!c.arena&&rWx()>bossAt){
  if(id==='store'&&!c.alarm){c.done.boss=1;ban={s:'창고를 털었다',l:3};sfx('ok');for(i=0;i<10;i++)c.meats.push({x:pl.x+rnd(60,200),y:ly(Math.random())})}
  else routeBoss();
 }
 if(c.boss)bossStep(dt,c);
 if(Q.ph!=='route'||J.hold>0)return;
 if(c.done.boss&&!c.boss){
  var arrived=id==='fog'?c.back&&rWx()<140:(!c.meats.length&&cntMob()===0&&(c.endT=(c.endT||0)+rd)>1.8)||rWx()>c.L+120;
  if(arrived)routeEnd();
 }
}
function arenaR(w){Q.rt.arena={waves:w,w:0,t:.5};ban={s:'[매복] 모두 처치하라',l:2.2};sfx('no')}
function routeEnd(){
 var c=Q.rt,id=c.id,got=[];
 Q.bank=Q.meat+(id==='fog'?8:0)+(id==='store'?5:0);Q.meat=0;Q.visited[id]=1;Q.log.push(id);wipe();
 got.push('가져온 고기 '+Q.bank+'덩이');
 if(id==='water'){Q.mind+=2;got.push('깨끗한 물 — 사람들의 표정이 풀린다')}
 if(id==='mall'){Q.coins+=250;Q.light=1;got.push('코인 250 · 손전등 (어두운 길이 밝아진다)')}
 if(id==='fog'){Q.gas=1;got.push('안개를 마셨다 — 다음 길은 다친 채 출발')}
 if(id==='store'){pl.mh++;pl.hp++;Q.noChief=1;Q.mind-=1;got.push('무기를 챙겼다 — 최대 체력 +1');got.push(c.alarm?'방철수를 쓰러뜨렸다':'방철수의 무기고를 비웠다 — 습격에 나오지 못한다');got.push('천인호가 당신을 도둑이라 부른다')}
 sfx('ok');
 sys(c.R.n+' — 귀환',got,function(){release();hubInit('night')});
}

/* ----- 철두파: 첫 충돌 / 습격 / 방철수 ----- */
function initClash(){
 pl.x=W/2;pl.y=H*.7;Q.cl={w:0,t:.8};ban={s:'철두파의 시비',l:2.6};
}
function stClash(rd){
 var k=Q.cl,i;
 if(cntMob()===0){k.t-=rd;if(k.t<=0){if(k.w<2){var n=4+k.w*2;for(i=0;i<n;i++)mob('gr',i%2?-18:W+18,rnd(H*.3,H-60),'thug',2,13);k.w++;k.t=.7}
  else{wipe();sys('[철두파가 물러났다]',['방철수: "밤에 조심해라."','이제 세 밤을 버텨야 한다. 갈 길은 다섯, 갈 수 있는 건 세 번.'],function(){release();Q.night=1;hubInit('route')},'#ffd45e')}}}
}
/* ----- 습격: 정희원이 각성할 때까지 지킨다. 선동된 사람들은 베면 안 된다 ----- */
function initRaid(){
 var civ=[],n=Q.mind>=2?0:Q.mind<=-2?10:5,i;
 for(i=0;i<n;i++)civ.push({x:(i%2?rnd(30,W*.32):rnd(W*.68,W-30)),y:rnd(H*.3,H*.75),a:rnd(0,6.28),t:rnd(.3,1.5),cd:0});
 Q.r={g:0,sp:1,civ:civ,hx:W/2,hy:H*.66,cap:Q.mind>=2?5:Q.mind<=-2?8:7,warn:0};
 pl.x=W/2;pl.y=H*.5;
 ban={s:'정희원을 지켜라',l:2.6};
 if(Q.gas){Q.gas=0;pl.hp=Math.max(1,pl.hp-1);say2('안개를 마신 몸이 아직 무겁다 (체력 -1)','#c8ff9a',2.4,3.2)}
 if(n)say2('선동된 사람은 베지 마라','#ffe9a0',2.6,1)
}
function stRaid(rd){
 var r=Q.r,i,dt=rd*(hs>0?.03:(slow?.2:1)),near=0;
 r.sp-=dt;if(r.sp<=0){r.sp=1.3;if(cntMob()<r.cap){var s=Math.floor(Math.random()*3);mob(Math.random()<.2?'ch':'gr',s===0?-18:s===1?W+18:rnd(40,W-40),s===2?-18:rnd(60,H-60),'thug',2,13)}}
 for(i=0;i<E.length;i++){var e=E[i];if(e.dead||e.k!=='gr')continue;var dx=r.hx-e.x,dy=r.hy-e.y,q=Math.hypot(dx,dy)||1;
  if(e.hunt==null)e.hunt=Math.random()<.55;
  if(e.hunt){var dpx=pl.x-e.x,dpy=pl.y-e.y,qp=Math.hypot(dpx,dpy)||1,sp=75*dt;e.x+=(dx/q-dpx/qp)*sp;e.y+=(dy/q-dpy/qp)*sp}
  if(q<44)near++}
 r.g=Math.max(0,Math.min(100,r.g+(near?-near*3:100/CFG.awake)*rd));
 if(near&&now()-r.warn>2500){r.warn=now();J.msg={s:'정희원이 위험하다!',c:'#ff9a9a',t:now(),d:1200}}
 for(i=0;i<r.civ.length;i++){var c=r.civ[i];c.t-=dt;c.cd-=rd;
  if(c.t<=0){c.t=rnd(.6,1.6);c.a=Math.random()<.5?Math.atan2(pl.y-c.y,pl.x-c.x):rnd(0,6.28)}
  c.x=Math.max(20,Math.min(W-20,c.x+Math.cos(c.a)*48*dt));c.y=Math.max(40,Math.min(H-30,c.y+Math.sin(c.a)*48*dt));
  var d2=Math.hypot(pl.x-c.x,pl.y-c.y);if(!dash&&d2<22&&d2>0){pl.x=c.x+(pl.x-c.x)/d2*22;pl.y=c.y+(pl.y-c.y)/d2*22}}
 if(r.g>=100){wipe();if(Q.noChief)openScene('awake');else sys('[방철수가 직접 나섰다]',['"이것들이…"','돌진을 유도해 피하고, 빈틈을 노려라.'],function(){release();go('chief')},'#ff6a6a')}
}
function civHit(x0,y0,x1,y1){
 var r=Q.r,i;for(i=0;i<r.civ.length;i++){var c=r.civ[i];if(c.cd<=0&&sd(c.x,c.y,x0,y0,x1,y1)<22){c.cd=2;r.g=Math.max(0,r.g-12);sfx('no');burst(c.x,c.y,14,'#fff');J.msg={s:'사람을 벴다 — 각성이 늦어진다',c:'#ff9a9a',t:now(),d:1400}}}
}
function initChief(){
 pl.x=W*.28;pl.y=H*.7;Q.ck={done:{},room:1};bossMake(Q.ck,'store',2);
}
function stChief(rd){
 var dt=rd*(hs>0?.03:(slow?.2:1));bossStep(dt,Q.ck);
 if(Q.ph==='chief'&&Q.ck.done.boss){wipe();openScene('awake')}
}

/* ===== 잡몹 습성: 길마다 생김새도 움직임도 다르다 ===== */
/* 본문은 'gr'를 초당 75로 플레이어에게 다가오게 한다. 여기서는 그 움직임을 지우고(undo) 각자의 걸음으로 바꾼다. */
function aiStep(dt){
 var i,rr=(Q.ph==='tunnel'||Q.ph==='route')?road():null;
 for(i=0;i<E.length;i++){
  var e=E[i];if(e.dead||e.pin||e.k!=='gr'||e.fz>0||e.tn>0||J.fut>0)continue;
  var a=e.ai||(e.ai={t:rnd(.4,1.4),s:0}),dx=pl.x-e.x,dy=pl.y-e.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,base=(e.r<10?97.5:75)*dt;
  if(e.lure){var lx=e.lure.sx-e.x,ly_=e.lure.sy-e.y,ld=Math.hypot(lx,ly_)||1;e.x-=ux*base;e.y-=uy*base;if(ld>46){e.x+=lx/ld*230*dt;e.y+=ly_/ld*230*dt}continue}
  if(e.s2==='hound'){ /* 거리를 재다가 달려든다 */
   e.x-=ux*base;e.y-=uy*base;a.t-=dt;
   if(a.s===0){var m=d>190?1:d<140?-.7:0;if(a.d==null)a.d=Math.random()<.5?1:-1;e.x+=(ux*m*95-uy*a.d*48)*dt;e.y+=(uy*m*95+ux*a.d*48)*dt;if(a.t<=0&&d<260){a.s=1;a.t=.38}}
   else if(a.s===1){a.ux=ux;a.uy=uy;if(a.t<=0){a.s=2;a.t=.42}}
   else if(a.s===2){e.x+=a.ux*430*dt;e.y+=a.uy*430*dt;if(a.t<=0){a.s=3;a.t=.7}}
   else if(a.t<=0){a.s=0;a.t=rnd(.7,1.6);a.d=-a.d}
  }else if(e.s2==='bug'){ /* 땅강아지: 떼로 톡톡 튀어 온다 */
   e.x-=ux*base;e.y-=uy*base;a.t-=dt;if(a.t<=0){a.s=1-a.s;a.t=a.s?.26:rnd(.22,.5);a.w=rnd(-.7,.7)}
   if(a.s){var ca=Math.cos(a.w||0),sa=Math.sin(a.w||0);e.x+=(ux*ca-uy*sa)*265*dt;e.y+=(uy*ca+ux*sa)*265*dt}
  }else if(e.s2==='eel'){ /* 물속에 잠겨 오다가 솟는다 */
   a.t-=dt;if(a.s===0){e.x+=ux*28*dt;e.y+=uy*28*dt;if(d<120){a.s=1;a.t=.42;burst(e.x,e.y,8,'#9fe8ff')}}
   else if(a.s===1){e.x-=ux*base;e.y-=uy*base;if(a.t<=0){a.s=2;a.t=.36;a.ux=ux;a.uy=uy}}
   else{e.x+=a.ux*300*dt;e.y+=a.uy*300*dt;if(a.t<=0){a.s=0;a.t=1}}
  }else if(e.s2==='crab'){ /* 잔해를 던진다 */
   e.x-=ux*base;e.y-=uy*base;var m2=d>260?1:d<170?-.6:0;e.x+=ux*m2*58*dt;e.y+=uy*m2*58*dt;a.t-=dt;
   if(a.s===0){if(a.t<=0&&d<420){a.s=1;a.t=.5}}else if(a.t<=0){a.s=0;a.t=rnd(1.8,2.8);if(e.x>0&&e.x<W)Bu.push({x:e.x,y:e.y-8,vx:ux*230,vy:uy*230,r:6})}
  }else if(e.s2==='shade'){ /* 안개처럼 흩어졌다 가까이서 다시 뭉친다 */
   a.t-=dt;if(a.s===0){if(a.t<=0&&d>90){a.s=1;a.t=.45}}
   else if(a.t<=0){a.s=0;a.t=rnd(1.3,2.2);var an=rnd(0,6.283),q=rnd(95,140);e.x=pl.x+Math.cos(an)*q;e.y=pl.y+Math.sin(an)*q*.7}
  }
  if(rr)e.y=Math.max(rr.y0+4,Math.min(rr.y1,e.y));
 }
}

/* ===== 우두머리 =====
   여섯이 모두 이기는 방법이 다르다. vul(빈틈)일 때만 피해가 들어가는 놈은 bossGuard가 체력을 되돌린다. */
var BOSS={
 oksu:{n:'옥수역의 거수',hp:20,r:32,hint:'발을 구르면 바닥이 꺼진다 — 성한 자리로'},
 rail:{n:'땅강아지 여왕',hp:16,r:30,hint:'땅이 솟는 곳을 피하고, 알부터 깨라'},
 water:{n:'물속의 것',hp:16,r:34,hint:'물속에선 닿지 않는다 — 불꽃 튀는 전선으로 유인하라'},
 mall:{n:'잔해를 두른 괴수',hp:17,r:36,hint:'갑옷이 단단하다 — 기둥에 들이받게 하라'},
 fog:{n:'안개 괴수',hp:18,r:26,hint:'그림자가 있는 것이 진짜다'},
 store:{n:'방철수',hp:20,r:24,hint:'하얗게 번쩍일 때 돌진하면 쳐낸다 — 붉은 빛은 속임수'}
};
function bossRect(c){return c.room?{y0:H*.4,y1:H-50}:road()}
function bossMake(c,id,lv){
 var D_=BOSS[id],hp=Math.round(D_.hp*(1+.25*((lv||1)-1))*(1+(id==='oksu'?.08:.16)*(lvl-1))),r=bossRect(c),e=mob('gr',W+36,(r.y0+r.y1)/2,'boss',hp,D_.r);e.pin=1;e.c='rgba(0,0,0,0)';
 var B={id:id,e:e,x:W+36,y:(r.y0+r.y1)/2,hp:hp,mh:hp,s:'enter',t:1.5,n:0,vul:false,sp:lv===3?1.15:1,name:(lv===3?'변이한 ':'')+D_.n,z:[],rg:[],w:0,air:0};
 if(id==='oksu'){var n=Math.max(3,Math.floor(W/130)),i,j;B.vul=true;B.sp=.85;B.sl=[];for(i=0;i<n;i++)for(j=0;j<2;j++)B.sl.push({i:i,j:j,x:W*(i+.5)/n,y:r.y0+(r.y1-r.y0)*(j?.77:.23),w:W/n-6,h:(r.y1-r.y0)*.46,s:0,t:0})}
 if(id==='water')B.cab=[[.2,.22,0],[.52,.82,1.4],[.84,.26,2.8]].map(function(v){return{x:W/2+(v[0]-.52)/.32*Math.min(W*.32,200),y:r.y0+(r.y1-r.y0)*v[1],p:v[2],on:0}});
 if(id==='mall')B.pil=pillars(r);
 if(id==='fog'){B.k=lv===3?5:4;B.a=0;B.real=0;B.fk=[]}
 c.boss=B;c.live&&c.live.push(e);ban=null;say2(D_.hint,'#ffe9a0',3.6,.5);shake=1;sfx('no');
 return B;
}
function pillars(r){return[[.24,.3],[.52,.74],[.8,.32]].map(function(v){return{x:W*v[0],y:r.y0+(r.y1-r.y0)*v[1],in:.6}})}
function hitPl(px,py,rad){if(pl.soft&&pl.inv<=.09)pl.inv=0;if(!dash&&Math.hypot(pl.x-px,(pl.y-py)*1.25)<rad){hurtP();return true}return false}
function bossAt(B){var e=B.e;e.x=B.x;e.y=B.y}
function bossHide(B){B.e.x=-40;B.e.y=-40}
function bset(B,s,t){B.s=s;B.t=t}
/* 빈틈이 아닐 때 들어온 피해는 되돌린다. 돌진이 실제로 부딪쳤다면 true */
function bossGuard(B,dt){
 var e=B.e,hit=e.hp<B.hp-1e-6;
 if(B.vul){
  /* 능력이 아무리 세도 공략을 다섯 번쯤은 해야 한다. 한 빈틈에 깎이는 양(거수는 초당 깎이는 양)에 한도를 둔다 */
  if(!B.wv){B.wv=1;B.vh=B.hp}
  if(B.id==='oksu'){B.tok=Math.min(B.mh*.12,(B.tok==null?B.mh*.12:B.tok)+dt*B.mh*.05);if(B.hp-e.hp>B.tok)e.hp=B.hp-B.tok;B.tok-=Math.max(0,B.hp-e.hp)}
  else{var lo=B.vh-B.mh*({rail:.24,store:.155,mall:.26}[B.id]||.21);if(e.hp<=lo&&lo>.01){e.hp=lo;B.t=Math.min(B.t,.12)}}
  if(e.dead&&e.hp>.01){e.dead=0;if(E.indexOf(e)<0)E.push(e)}
  B.hp=Math.max(0,e.hp);return hit}
 B.wv=0;
 if(hit||e.dead){e.hp=B.hp;e.dead=0;if(E.indexOf(e)<0)E.push(e);
  if(now()-B.w>900){B.w=now();burst(B.x,B.y-B.e.r*.4,8,'#cfd6e6');if(dash||hit)say2(B.id==='mall'?'갑옷에 막혔다':B.id==='store'?'칼에 막혔다':'막혔다','#cfd6e6',.9)}return true}
 return false;
}
function clampB(B,r){B.x=Math.max(34,Math.min(W-34,B.x));B.y=Math.max(r.y0+6,Math.min(r.y1,B.y))}
function zone(B,px,py,rad,t,k){B.z.push({x:px,y:py,r:rad,t:t,t0:t,k:k})}
function zones(B,dt){for(var i=B.z.length-1;i>=0;i--){var z=B.z[i];z.t-=dt;if(z.t<=0&&!z.f){z.f=1;burst(z.x,z.y,20,z.k==='tent'?'#9fe8ff':z.k==='gas'?'#a8e070':'#9a8a78');hitPl(z.x,z.y,z.r)}if(z.t<-.35)B.z.splice(i,1)}}

function bossStep(dt,c){
 var B=c.boss;if(!B)return;var r=bossRect(c),p2=B.hp<B.mh*.5,e=B.e;
 dt*=(e.fz>0?.75:1);
 var got=bossGuard(B,dt);
 if(B.vul&&(e.dead||B.hp<=0)){bossWin(c,B,r);return}
 B.t-=dt;
 if(B.s==='enter'){B.x+=(W*.72-B.x)*Math.min(1,dt*3);bossAt(B);if(B.t<=0)bset(B,'rest',.7);return}
 var sp=B.sp*(p2?1.18:1);zones(B,dt);rings(B,dt,p2);
 if(p2&&!B.en){B.en=1;say2(B.name+((B.name.charCodeAt(B.name.length-1)-44032)%28?'이':'가')+' 날뛴다','#ff8a8a',1.8);shake=1;sfx('no');if(B.id!=='oksu')ring(B,B.x,B.y);J.fl={c:'#f33',t:now(),a:.3}}
 if(Q.ph!=='tunnel'&&Q.ph!=='route'&&Q.ph!=='chief'||st!=='play')return;
 BSTEP[B.id](dt,B,e,r,c,p2,sp,got);
}
function bossWin(c,B,r){
 var i;c.boss=null;c.done.boss=1;E=[];Bu=[];if(c.live)c.live=[];J.fl={c:'#fff',t:now(),a:.6};shake=1;sfx('ok');burst(B.x,B.y,60,'#ffd45e');if(pl.hp<pl.mh){pl.hp++;say2('숨을 고른다 — 체력 1 회복','#8bff9a',1.8,.8)}
 if(Q.ph==='tunnel')ban={s:'계단이 보인다',l:3};
 for(i=0;i<6;i++)Xo.push({x:B.x+rnd(-40,40),y:B.y+rnd(-30,30),v:1.5});
 if(c.meats){for(i=0;i<8;i++)c.meats.push({x:Math.max(20,Math.min(W-20,B.x+rnd(-50,50))),y:Math.max(r.y0+6,Math.min(r.y1,B.y+rnd(-40,40)))})}
}
/* 여러 우두머리가 같이 쓰는 부품 */
function ring(B,px,py){B.rg.push({x:px,y:py,r:24,h:0})}
function rings(B,dt,p2){for(var i=B.rg.length-1;i>=0;i--){var g=B.rg[i];g.r+=(p2?310:270)*dt;if(!g.h&&!dash&&Math.abs(Math.hypot(pl.x-g.x,(pl.y-g.y)*1.5)-g.r)<13){g.h=1;hurtP()}if(g.r>Math.max(340,W*.5))B.rg.splice(i,1)}}
function fan(B,n,sp_,v){var a=Math.atan2(pl.y-B.y,pl.x-B.x),i;for(i=0;i<n;i++){var b=a+(i-(n-1)/2)*sp_;Bu.push({x:B.x+Math.cos(b)*20,y:B.y+Math.sin(b)*20,vx:Math.cos(b)*v,vy:Math.sin(b)*v,r:6})}sfx('meat')}
function aimAt(B){var d=Math.hypot(pl.x-B.x,pl.y-B.y)||1;B.dx=(pl.x-B.x)/d;B.dy=(pl.y-B.y)/d;return d}
function leap(B,t,rad){B.sx=B.x;B.sy=B.y;B.tx=pl.x;B.ty=pl.y;B.lt0=t;zone(B,B.tx,B.ty,rad,t,'rock');bset(B,'leap',t)}
function leapStep(B){var u=cl(1-B.t/B.lt0);B.x=B.sx+(B.tx-B.sx)*u;B.y=B.sy+(B.ty-B.sy)*u;B.air=Math.sin(u*3.14159)*110;if(B.t<=0){B.air=0;shake=1;ring(B,B.x,B.y);return true}return false}
var BSTEP={
 /* 옥수역의 거수 — 바닥을 무너뜨려 설 자리를 줄인다 */
 oksu:function(dt,B,e,r,c,p2,sp){
  var i,k;
  /* 돌진할 때만 몸에 부딪혀 다친다. 쉬는 거수에게 붙어서 때려도 된다 */
  pl.soft=B.s!=='charge'&&Math.hypot(pl.x-B.x,pl.y-B.y)<e.r+24&&pl.inv<.08;if(pl.soft)pl.inv=.08;
  B.sl.forEach(function(s){if(s.s){s.t-=dt;if(s.s===1&&s.t<=0){s.s=2;s.t=p2?3.4:2.8;burst(s.x,s.y,16,'#6a6478')}else if(s.s===2&&s.t<=0)s.s=0;
   if(s.s===2&&!dash&&Math.abs(pl.x-s.x)<s.w/2-5&&Math.abs(pl.y-s.y)<s.h/2-5){if(pl.soft&&pl.inv<=.09)pl.inv=0;hurtP();var best=null,bd=1e9;B.sl.forEach(function(q){if(q.s!==2){var d=Math.hypot(q.x-pl.x,q.y-pl.y);if(d<bd){bd=d;best=q}}});if(best){pl.x=best.x;pl.y=best.y}}}});
  if(B.s==='rest'){var on_=B.sl.filter(function(s){return s.s===2&&Math.abs(B.x-s.x)<s.w/2&&Math.abs(B.y-s.y)<s.h/2})[0];if(on_){var fr=B.sl.filter(function(s){return!s.s}).sort(function(a,b){return Math.hypot(a.x-B.x,a.y-B.y)-Math.hypot(b.x-B.x,b.y-B.y)})[0];if(fr){B.x+=(fr.x-B.x)*Math.min(1,dt*4);B.y+=(fr.y-B.y)*Math.min(1,dt*4)}}
   if(B.t<=0){B.n++;k=B.n%5;if(k===1||k===4)bset(B,'stomp',.95/sp);else if(k===2){B.rep=1;bset(B,'aim',.85/sp)}else if(k===3){B.tc=0;bset(B,'toss',p2?1.5:1.1)}else bset(B,'howl',.9)}}
  else if(B.s==='stomp'){B.air=Math.sin(cl(1-B.t*sp/.95)*3.14)*70;if(!B.mk){B.mk=1;var free=B.sl.filter(function(s){return!s.s}).sort(function(a,b){return Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y)}),down=B.sl.length-free.length,n=Math.min(p2?2:1,Math.floor(B.sl.length/2)-down);for(i=0;i<n;i++){var q=i===0?free[0]:free[1+Math.floor(Math.random()*(free.length-1))];if(q&&!q.s){q.s=1;q.t=B.t+.05}}}
   if(B.t<=0){B.mk=0;B.air=0;shake=1;zone(B,B.x,B.y,60,.02,'rock');bset(B,'rest',p2?1.4:1.9)}}
  else if(B.s==='toss'){B.tc-=dt;if(B.tc<=0&&B.t>.3){B.tc=p2?.5:.6;zone(B,pl.x+(K.d?46:K.a?-46:0),pl.y+(K.s?30:K.w?-30:0),42,.8/sp,'rock')}if(B.t<=0)bset(B,'rest',1.3)}
  else if(B.s==='aim'){if(B.t>.22)aimAt(B);if(B.t<=0)bset(B,'charge',.6)}
  else if(B.s==='charge'){B.x+=B.dx*560*sp*dt;B.y+=B.dy*560*sp*dt;clampB(B,r);if(B.t<=0)bset(B,'rest',1.5)}
  else if(B.s==='howl'){if(B.t<=0){for(i=0;i<(p2?2:1);i++)hound(i%2?-18:W+18,ly(Math.random()),false);bset(B,'rest',1.2)}}
  bossAt(B);
 },
 /* 땅강아지 여왕 — 땅속으로 숨었다 솟고, 땅속을 달리고, 알을 깐다 */
 rail:function(dt,B,e,r,c,p2,sp){
  if(B.s==='rest'){B.vul=true;bossAt(B);if(B.t<1.9&&!B.eg&&cntMob()<(p2?8:6)){B.eg=1;var k=p2?3:2;while(k--){var g=mob('gr',Math.max(24,Math.min(W-24,B.x+rnd(-95,95))),Math.max(r.y0+8,Math.min(r.y1,B.y+rnd(-55,55))),'egg',1,12);g.pin=1;g.eg=p2?2.8:3.4;c.live&&c.live.push(g)}sfx('meat')}
   if(!B.sp1&&B.t<1.4){B.sp1=1;fan(B,p2?5:3,.3,200)}
   if(B.t<=0){B.n++;bset(B,'dig',1.5/sp);B.vul=false;B.rep=p2?2:1;B.run=B.n%2===0;burst(B.x,B.y,26,'#8a6a48')}}
  else if(B.s==='dig'){bossHide(B);var d=Math.hypot(pl.x-B.x,pl.y-B.y)||1,v=Math.min(d,(B.run?120:220)*sp*dt);B.x+=(pl.x-B.x)/d*v;B.y+=(pl.y-B.y)/d*v;if(B.t<=0){if(B.run){B.run=false;aimAt(B);bset(B,'runw',.7/sp)}else bset(B,'lock',.58/sp)}}
  else if(B.s==='runw'){bossHide(B);if(B.t>.25)aimAt(B);if(B.t<=0)bset(B,'run',.75)}
  else if(B.s==='run'){bossHide(B);B.x+=B.dx*620*sp*dt;B.y+=B.dy*620*sp*dt;var ox=B.x,oy=B.y;clampB(B,r);if(Math.random()<.5)burst(B.x,B.y,3,'#8a6a48');hitPl(B.x,B.y,36);if(B.t<=0||ox!==B.x)bset(B,'dig',.7/sp)}
  else if(B.s==='lock'){bossHide(B);if(B.t<=0){shake=Math.max(shake,.7);burst(B.x,B.y,36,'#8a6a48');hitPl(B.x,B.y,56);if(--B.rep>0)bset(B,'dig',.75/sp);else{B.eg=0;B.sp1=0;bset(B,'rest',2.7)}}}
  E.forEach(function(g){if(g.s2==='egg'&&!g.dead){g.eg-=dt;if(g.eg<=0){g.dead=1;for(var i=0;i<2;i++){var b=mob('gr',g.x+i*10,g.y,'bug',1,9);c.live&&c.live.push(b)}burst(g.x,g.y,12,'#e8dcb0')}}});
 },
 /* 물속의 것 — 전선으로 유인해 감전시켜야 떠오른다 */
 water:function(dt,B,e,r,c,p2,sp){
  B.ct=(B.ct||0)+dt;var zap=null,i;
  B.cab.forEach(function(q){var ph=(B.ct+q.p)%4.2;q.on=ph>2.2?2:ph>1.2?1:0;if(q.on===2){if(!dash&&Math.hypot(pl.x-q.x,pl.y-q.y)<40)hurtP();if(Math.hypot(B.x-q.x,B.y-q.y)<66)zap=q}});
  if(B.s==='rest'||B.s==='swim'){B.vul=false;bossHide(B);B.s='swim';var d=Math.hypot(pl.x-B.x,pl.y-B.y)||1,v=(p2?126:106)*B.sp;
   /* 소용돌이: 멈춰 서서 끌어당긴다 */
   B.wc=(B.wc==null?5:B.wc)-dt;if(B.wc<=0){B.wc=p2?7:9;B.wh=2.3;say2('소용돌이 — 휩쓸리지 마라','#9fe8ff',1.4)}
   if(B.wh>0){B.wh-=dt;v=0;if(!dash&&d<320&&d>20){pl.x-=(pl.x-B.x)/d*(p2?112:92)*dt;pl.y-=(pl.y-B.y)/d*(p2?112:92)*dt}}
   B.x+=(pl.x-B.x)/d*v*dt;B.y+=(pl.y-B.y)/d*v*dt;clampB(B,r);
   if(zap){B.wh=0;bset(B,'stun',p2?2.7:3.2);B.vul=true;bossAt(B);burst(B.x,B.y,40,'#9fe8ff');shake=.8;sfx('ok');say2('감전됐다 — 지금!','#8bff9a',1.4);return}
   if(d<34&&!dash){hurtP();B.x-=(pl.x-B.x)/d*130;B.y-=(pl.y-B.y)/d*60}
   B.tt=(B.tt==null?2:B.tt)-dt;if(B.tt<=0){B.n++;B.tt=(p2?1.6:2.2)/B.sp;
    if(B.n%3===0){var gap=Math.floor(Math.random()*4),x0=pl.x;for(i=0;i<4;i++)if(i!==gap){zone(B,x0,r.y0+(r.y1-r.y0)*(.12+i*.26),40,1/sp,'tent');if(p2)zone(B,x0+(x0<W/2?105:-105),r.y0+(r.y1-r.y0)*(.12+((i+2)%4)*.26),40,1.3/sp,'tent')}}
    else zone(B,pl.x,pl.y,46,.85/sp,'tent')}}
  else if(B.s==='stun'){bossAt(B);if(B.t<=0){B.vul=false;burst(B.x,B.y,26,'#4ab0e0');ring(B,B.x,B.y);B.x=B.x<W/2?Math.min(W-60,W/2+260):Math.max(60,W/2-260);bset(B,'swim',1)}}
 },
 /* 잔해를 두른 괴수 — 기둥에 들이받게 해 갑옷을 벗긴다 */
 mall:function(dt,B,e,r,c,p2,sp){
  var i;B.pil.forEach(function(q){if(q.in>0)q.in-=dt;if(!q.dead)push(q,30)});
  if(B.s==='rest'){B.vul=false;if(B.t<=0){B.n++;if(B.pil.every(function(q){return q.dead})){B.pil=pillars(r);shake=.7;say2('천장 기둥이 내려앉는다','#ffe9a0',1.2)}
    var k=B.n%4;if(k===2){B.rep=p2?3:2;bset(B,'thr',.6)}else if(k===0)leap(B,.95/sp,62);else bset(B,'walk',.8)}}
  else if(B.s==='walk'){aimAt(B);B.x+=B.dx*66*sp*dt;B.y+=B.dy*66*sp*dt;if(B.t<=0){B.rep=p2?2:1;bset(B,'aim',.8/sp)}}
  else if(B.s==='thr'){aimAt(B);if(B.t<=0){fan(B,p2?5:3,.26,240);if(--B.rep>0)bset(B,'thr',.55);else bset(B,'rest',.5)}}
  else if(B.s==='leap'){if(leapStep(B))bset(B,'rest',.7)}
  else if(B.s==='aim'){if(B.t>.24)aimAt(B);if(B.t<=0)bset(B,'charge',.95)}
  else if(B.s==='charge'){B.x+=B.dx*660*dt;B.y+=B.dy*660*dt;var hitW=B.x<34||B.x>W-34||B.y<r.y0+6||B.y>r.y1;clampB(B,r);
   var P_=B.pil.filter(function(q){return!q.dead&&Math.hypot(q.x-B.x,(q.y-B.y)*1.1)<56})[0];
   if(P_){P_.dead=1;burst(P_.x,P_.y,40,'#9a8a78');shake=1;bset(B,'stun',p2?2.7:3.2);B.vul=true;sfx('ok');say2('갑옷이 벗겨졌다 — 지금!','#8bff9a',1.4)}
   else if(B.t<=0||hitW){if(--B.rep>0)bset(B,'aim',.5);else bset(B,'rest',.5)}}
  else if(B.s==='stun'){if(B.t<=0){B.vul=false;ring(B,B.x,B.y);for(i=0;i<(p2?7:5);i++)zone(B,rnd(30,W-30),rnd(r.y0+20,r.y1-10),40,.7+i*.12,'rock');bset(B,'rest',1)}}
  bossAt(B);
 },
 /* 안개 괴수 — 여럿 가운데 진짜는 그림자가 있다 */
 fog:function(dt,B,e,r,c,p2,sp,got){
  var i,cx=W/2,cy=(r.y0+r.y1)/2,rx=Math.min(W*.4,230),ry=(r.y1-r.y0)*.4,pos=function(k){var a=B.a+k/B.k*6.283;return{x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry}};
  if(B.s==='rest'){ /* 흩어졌다 다시 모인다 */
   B.vul=false;bossHide(B);
   if(!B.gz){B.gz=1;for(i=0;i<(p2?5:3);i++)zone(B,i?rnd(30,W-30):pl.x,i?rnd(r.y0+20,r.y1-10):pl.y,50,.75+i*.1,'gas')}
   if(B.t<=0){B.gz=0;if(p2&&!B.kk){B.kk=1;B.k++}B.real=Math.floor(Math.random()*B.k);B.a=rnd(0,6.283);B.dr=Math.random()<.5?1:-1;B.base=B.hp;B.lu=-1;B.rs=0;B.lt=.9/sp;B.gt=2;B.fk=[];
    for(i=0;i<B.k;i++)if(i!==B.real){var p=pos(i),f=mob('gr',p.x,p.y,'fogf',1,22);f.pin=1;f.ix=i;f.c='rgba(0,0,0,0)';B.fk.push(f)}
    bset(B,'ring',8);B.vul=true}return}
  B.a+=(p2?.62:.46)*B.dr*sp*dt;B.lt-=dt;
  if((B.gt-=dt)<=0){B.gt=p2?1.7:2.5;zone(B,pl.x,pl.y,46,.9/sp,'gas')}
  if(B.lt<=0){if(B.lu<0){if(!(B.rs>0))B.rs=p2?3:2;var al=[B.real];B.fk.forEach(function(f){if(!f.dead)al.push(f.ix)});if(al.length>1)al=al.filter(function(q){return q!==B.last});B.lu=al[Math.floor(Math.random()*al.length)];B.last=B.lu;B.ls=0;B.lt=(B.rs===(p2?3:2)?.6:.36)/sp}
   else if(B.ls===0){var o=pos(B.lu),d=Math.hypot(pl.x-o.x,pl.y-o.y)||1;B.lx=(pl.x-o.x)/d;B.ly=(pl.y-o.y)/d;B.ox=0;B.ls=1;B.lt=.5}
   else if(B.ls===1){B.ls=2;B.lt=.26}else{B.lu=-1;B.ls=0;B.rs--;B.lt=B.rs>0?.05:(p2?.6:.9)/sp}}
  B.ox=B.ls===1?(B.ox||0)+(p2?620:560)*dt:B.ls===2?(B.ox||0)*Math.max(0,1-dt*10):0;
  var place=function(k){var p=pos(k);if(k===B.lu&&B.ls){p.x+=(B.lx||0)*B.ox;p.y+=(B.ly||0)*B.ox}p.y=Math.max(r.y0+6,Math.min(r.y1,p.y));p.x=Math.max(20,Math.min(W-20,p.x));return p};
  var q=place(B.real);B.x=q.x;B.y=q.y;bossAt(B);
  for(i=B.fk.length-1;i>=0;i--){var f2=B.fk[i];if(f2.dead){B.fk.splice(i,1);for(var j=Xo.length-1;j>=0;j--)if(Math.hypot(Xo[j].x-f2.x,Xo[j].y-f2.y)<3){Xo.splice(j,1);break}zone(B,f2.x,f2.y,62,.5,'gas');if(B.lu===f2.ix){B.lu=-1;B.lt=.4}say2('가짜다','#c8ff9a',.7);continue}var w=place(f2.ix);f2.x=w.x;f2.y=w.y}
  if(B.base-B.hp>=B.mh*.125||B.t<=0){E=E.filter(function(f){return f.s2!=='fogf'});B.fk=[];burst(B.x,B.y,30,'#a8c890');bset(B,'rest',1);B.vul=false;bossHide(B)}
 },
 /* 방철수 — 칼을 쳐내거나, 연격이 끝난 뒤의 빈틈을 노린다 */
 store:function(dt,B,e,r,c,p2,sp,got){
  var d=Math.hypot(pl.x-B.x,pl.y-B.y)||1,ux=(pl.x-B.x)/d,uy=(pl.y-B.y)/d,i;
  /* 가짜 번쩍임(붉은 표시)에 돌진하면 막힌다. 진짜는 흰 번쩍임 */
  var wind=function(t){B.fe=Math.random()<(p2?.45:.25);bset(B,'wind',(B.fe?t+.42:t)/sp)};
  if(B.s==='rest'){B.vul=false;if(d>105){B.x+=ux*130*sp*dt;B.y+=uy*130*sp*dt}else{B.x-=uy*70*dt;B.y+=ux*70*dt}
   if(B.t<=0&&d<250||B.t<=-1.4){B.n++;var k=B.n%4;if(k===2){B.rep=p2?3:2;bset(B,'thr',.55)}else if(k===0){B.rep=p2?2:1;leap(B,.8/sp,64)}else{B.cb=p2?4:3;wind(.72)}}
   if((B.th||0)<2&&B.hp<B.mh*(B.th?.33:.66)){B.th=(B.th||0)+1;for(i=0;i<3;i++){var t=mob('gr',i%2?-18:W+18,r.y0+(r.y1-r.y0)*Math.random(),'thug',2,13);c.live&&c.live.push(t)}say2('"뭣들 해, 붙어!"','#ff9a9a',1.4)}}
  else if(B.s==='thr'){B.fxx=ux;B.fyy=uy;aimAt(B);if(B.t<=0){fan(B,p2?5:3,.22,300);if(--B.rep>0)bset(B,'thr',.42);else bset(B,'rest',.45)}}
  else if(B.s==='leap'){if(leapStep(B)){if(--B.rep>0)leap(B,.7/sp,64);else{bset(B,'open',p2?1:1.25);B.vul=true}}}
  else if(B.s==='wind'){B.fxx=ux;B.fyy=uy;
   if(dash&&sd(B.x,B.y,dash.x0,dash.y0,dash.x1,dash.y1)<44&&B.pd!==dashId){B.pd=dashId;if(B.t<.42){bset(B,'open',2.1);B.vul=true;sfx('ok');shake=.7;J.fl={c:'#fff',t:now(),a:.35};burst(B.x,B.y,30,'#ffffff');say2('쳐냈다 — 지금!','#8bff9a',1.2);bossAt(B);return}}
   if(B.t<=0){B.dx=ux;B.dy=uy;bset(B,'slash',.24)}}
  else if(B.s==='slash'){B.x+=B.dx*560*sp*dt;B.y+=B.dy*560*sp*dt;clampB(B,r);if(hitPl(B.x+B.dx*20,B.y+B.dy*20,48))B.t=Math.min(B.t,.05);if(B.t<=0){if(--B.cb>0)wind(.46);else{bset(B,'open',p2?1.15:1.4);B.vul=true}}}
  else if(B.s==='open'){if(B.t<=0){B.vul=false;bset(B,'rest',.55)}}
  clampB(B,r);bossAt(B);
 }
};

/* ===== 우두머리 그리기 ===== */
function bossUnder(B){ /* 바닥에 깔리는 것 */
 var t=now()/1000,i;
 if(B.sl)B.sl.forEach(function(s){if(!s.s)return;if(s.s===1){x.fillStyle='rgba(255,70,60,'+(.22+.16*Math.sin(t*26))+')';x.fillRect(s.x-s.w/2+Math.sin(t*50)*2,s.y-s.h/2,s.w,s.h);x.strokeStyle='#ff6a5a';x.lineWidth=2;x.strokeRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h)}else{x.fillStyle='#050409';x.fillRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h);x.strokeStyle='#5a5262';x.lineWidth=3;x.strokeRect(s.x-s.w/2,s.y-s.h/2,s.w,s.h)}});
 if(B.cab)B.cab.forEach(function(q){x.strokeStyle='#22303a';x.lineWidth=4;x.beginPath();x.moveTo(q.x+18,q.y-150);x.quadraticCurveTo(q.x-14,q.y-70,q.x,q.y);x.stroke();var a=q.on===2?.42+.2*Math.sin(t*40):q.on?.2:.07;x.fillStyle='rgba(150,230,255,'+a+')';x.beginPath();x.ellipse(q.x,q.y,66,50,0,0,6.283);x.fill();x.strokeStyle=q.on===2?'#dff8ff':q.on?'#7fd0f0':'rgba(127,208,240,.4)';x.lineWidth=2;x.stroke();if(q.on===2)for(i=0;i<5;i++){var a2=i*1.26+Math.floor(t*18);x.beginPath();x.moveTo(q.x,q.y);x.lineTo(q.x+Math.cos(a2)*28,q.y+Math.sin(a2)*20);x.lineTo(q.x+Math.cos(a2+.3)*58,q.y+Math.sin(a2+.3)*42);x.stroke()}else circ(q.x,q.y,5,'#ffd45e')});
 B.z.forEach(function(z){if(z.f)return;var k=1-z.t/z.t0,c_=z.k==='tent'?'120,220,255':z.k==='gas'?'150,230,90':'255,90,80';x.fillStyle='rgba('+c_+',.18)';x.beginPath();x.ellipse(z.x,z.y,z.r,z.r/1.25,0,0,6.283);x.fill();x.fillStyle='rgba('+c_+',.32)';x.beginPath();x.ellipse(z.x,z.y,z.r*k,z.r*k/1.25,0,0,6.283);x.fill();x.strokeStyle='rgb('+c_+')';x.lineWidth=2;x.beginPath();x.ellipse(z.x,z.y,z.r,z.r/1.25,0,0,6.283);x.stroke();if(z.k==='rock'&&z.t0>.1){x.fillStyle='#6a5a56';x.fillRect(z.x-17,z.y-24-z.t*260,34,24)}});
 if((B.id==='oksu'||B.id==='mall')&&B.s==='aim'){x.strokeStyle='rgba(255,70,70,'+(.3+.18*Math.sin(t*30))+')';x.lineWidth=52;x.lineCap='round';x.beginPath();x.moveTo(B.x,B.y);x.lineTo(B.x+(B.dx||0)*520,B.y+(B.dy||0)*520);x.stroke()}
 if(B.id==='rail'&&B.s==='dig'){for(i=0;i<3;i++)oval(B.x+Math.sin(t*20+i)*4-i*10*(pl.x>B.x?1:-1),B.y,26-i*5,12-i*2,i%2?'#5a4632':'#7a5c3e')}
 if(B.id==='rail'&&B.s==='lock'){x.fillStyle='rgba(255,80,60,.28)';x.beginPath();x.ellipse(B.x,B.y,56,45,0,0,6.283);x.fill();x.strokeStyle='#ff6a5a';x.lineWidth=3;x.stroke();for(i=0;i<6;i++)oval(B.x+Math.cos(i)*rnd(8,40),B.y+Math.sin(i*2)*rnd(5,26),6,4,'#7a5c3e')}
 if(B.id==='water'&&B.s!=='stun'&&B.s!=='enter'){for(i=0;i<3;i++){x.strokeStyle='rgba(190,240,255,'+(.6-.17*i)+')';x.lineWidth=3-i*.7;x.beginPath();x.ellipse(B.x,B.y,24+i*13+Math.sin(t*5+i)*3,(24+i*13)*.5,0,0,6.283);x.stroke()}oval(B.x,B.y,24,11,'rgba(2,14,22,.75)');circ(B.x-7,B.y-1,3,'#ff5a5a');circ(B.x+7,B.y-1,3,'#ff5a5a')}
 B.rg.forEach(function(g){x.strokeStyle='rgba(255,196,140,'+cl(1.15-g.r/Math.max(340,W*.5))+')';x.lineWidth=8;x.beginPath();x.ellipse(g.x,g.y,g.r,g.r/1.5,0,0,6.283);x.stroke()});
 if(B.id==='rail'&&(B.s==='runw'||B.s==='run')){if(B.s==='runw'){x.strokeStyle='rgba(255,90,60,'+(.3+.18*Math.sin(t*30))+')';x.lineWidth=46;x.lineCap='round';x.beginPath();x.moveTo(B.x,B.y);x.lineTo(B.x+(B.dx||0)*460,B.y+(B.dy||0)*460);x.stroke()}for(i=0;i<4;i++)oval(B.x-(B.dx||0)*i*16,B.y-(B.dy||0)*i*16+Math.sin(t*30+i)*3,27-i*4,15-i*2,i%2?'#5a4632':'#7a5c3e')}
 if(B.s==='thr'){var ta=Math.atan2(B.dy||0,B.dx||1),tn=B.hp<B.mh*.5?5:3,ts=B.id==='store'?.22:.26;x.strokeStyle='rgba(255,120,90,.55)';x.lineWidth=2;for(i=0;i<tn;i++){var tb=ta+(i-(tn-1)/2)*ts;x.beginPath();x.moveTo(B.x+Math.cos(tb)*30,B.y+Math.sin(tb)*30);x.lineTo(B.x+Math.cos(tb)*190,B.y+Math.sin(tb)*190);x.stroke()}}
 if(B.wh>0){for(i=0;i<4;i++){x.strokeStyle='rgba(170,235,255,'+(.55-.1*i)+')';x.lineWidth=4;var wr=36+i*38-(t*60)%38;x.beginPath();x.ellipse(B.x,B.y,Math.max(8,wr),Math.max(5,wr*.62),0,t*5+i,t*5+i+4.4);x.stroke()}}
 if(B.pil)B.pil.forEach(function(q){if(q.dead){for(i=0;i<4;i++){x.fillStyle='#5a4c48';x.fillRect(q.x-22+i*11,q.y-6+(i%2)*8,12,9)}return}var dy=q.in>0?-q.in*400:0;oval(q.x,q.y+12,26,9,'rgba(0,0,0,.45)');x.fillStyle='#8a7c74';x.fillRect(q.x-17,q.y-62+dy,34,74);x.fillStyle='#a89a90';x.fillRect(q.x-21,q.y-70+dy,42,10);x.fillStyle='#6a5e58';x.fillRect(q.x-17,q.y-62+dy,8,74)});
}
function vulRing(B){if(!B.vul||B.id==='oksu'||B.id==='fog')return;x.strokeStyle='rgba(139,255,154,'+(.6+.4*Math.sin(now()/70))+')';x.lineWidth=3;x.beginPath();x.arc(B.x,B.y-4,B.e.r+15,0,6.283);x.stroke()}
function bossBody(B){
 var e=B.e,t=now()/1000,f=pl.x<B.x?-1:1,w=e.fl>0&&B.vul,i,y=B.y-(B.air||0);
 vulRing(B);x.globalAlpha=1;
 if(B.id==='oksu'){ /* 건물만 한 거수: 두 발로 선 바위 등 */
  oval(B.x,B.y+30,46,13,'rgba(0,0,0,.5)');x.save();x.translate(B.x,y);x.scale(f,1);var c1=w?'#fff':'#4a4658',c2=w?'#fff':'#6c677c';
  x.fillStyle=c1;x.fillRect(-30,6,20,28);x.fillRect(8,6,20,28);x.beginPath();x.ellipse(-4,-16,38,32,0,0,6.283);x.fill();
  for(i=0;i<5;i++){x.fillStyle=i%2?'#837d92':c2;x.beginPath();x.moveTo(-36+i*13,-34);x.lineTo(-30+i*13,-62-(i%2)*10);x.lineTo(-20+i*13,-36);x.fill()}
  x.strokeStyle=c1;x.lineWidth=17;x.lineCap='round';x.beginPath();x.moveTo(20,-22);x.lineTo(42,B.s==='stomp'?-46:8);x.stroke();
  x.fillStyle=c2;x.beginPath();x.ellipse(27,-34,17,14,0,0,6.283);x.fill();x.fillStyle='#e8dcc0';x.beginPath();x.moveTo(38,-40);x.lineTo(56,-52);x.lineTo(40,-32);x.fill();circ(32,-37,3.4,'#ffae2a');x.fillStyle='#1a1420';x.fillRect(30,-28,14,4);x.restore();
 }else if(B.id==='rail'){
  if(B.s==='dig'||B.s==='lock'||B.s==='run'||B.s==='runw')return;
  oval(B.x,B.y+22,44,11,'rgba(0,0,0,.45)');x.save();x.translate(B.x,y);x.scale(f,1);
  oval(-22,2,30,21,w?'#fff':'#c9b58a');for(i=0;i<4;i++)oval(-34+i*9,2+(i%2?5:-5),6,7,'#efe4bf');
  oval(10,0,20,15,w?'#fff':'#6a4a2e');oval(28,-3,12,11,w?'#fff':'#805a38');x.fillStyle='#4a3220';for(i=-1;i<2;i+=2){x.beginPath();x.moveTo(24,i*6);x.lineTo(44,i*15);x.lineTo(50,i*7);x.lineTo(34,i*2);x.fill()}
  x.strokeStyle='#4a3220';x.lineWidth=3;for(i=0;i<3;i++){x.beginPath();x.moveTo(-4+i*9,12);x.lineTo(-10+i*10+Math.sin(t*14+i)*3,24);x.stroke()}x.strokeStyle='#d8b48a';x.lineWidth=2;x.beginPath();x.moveTo(36,-8);x.quadraticCurveTo(48,-24,58,-20);x.moveTo(36,-6);x.quadraticCurveTo(52,-14,60,-8);x.stroke();circ(33,-5,2.6,'#ff3a3a');x.fillStyle='#ffd45e';for(i=0;i<3;i++){x.beginPath();x.moveTo(20+i*5,-13);x.lineTo(22+i*5,-22);x.lineTo(25+i*5,-13);x.fill()}x.restore();
 }else if(B.id==='water'){
  if(B.s!=='stun'&&B.s!=='enter')return;
  oval(B.x,B.y+18,52,15,'rgba(180,235,255,.35)');for(i=0;i<5;i++){x.strokeStyle=w?'#fff':'#1f5a6a';x.lineWidth=9;x.lineCap='round';var bx=B.x-44+i*22;x.beginPath();x.moveTo(bx,B.y+14);x.quadraticCurveTo(bx+Math.sin(t*3+i)*12,B.y-14,bx+Math.sin(t*4+i*2)*18,B.y-34-(i%2)*14);x.stroke()}
  oval(B.x,B.y-8,31,26,w?'#fff':'#2c7a8a');oval(B.x,B.y+2,22,9,'#0a1c24');for(i=0;i<6;i++){x.fillStyle='#eafcff';x.beginPath();x.moveTo(B.x-19+i*7,B.y-3);x.lineTo(B.x-15.5+i*7,B.y+6);x.lineTo(B.x-12+i*7,B.y-3);x.fill()}circ(B.x-11,B.y-18,5,'#ffe27a');circ(B.x+11,B.y-18,5,'#ffe27a');circ(B.x-11,B.y-18,2,'#111');circ(B.x+11,B.y-18,2,'#111');
  if(B.s==='stun'){x.strokeStyle='#dff8ff';x.lineWidth=2;for(i=0;i<3;i++){var a=Math.floor(t*16)+i*2;x.beginPath();x.moveTo(B.x+Math.cos(a)*22,B.y-8+Math.sin(a)*20);x.lineTo(B.x+Math.cos(a+.5)*44,B.y-8+Math.sin(a+.5)*36);x.stroke()}}
 }else if(B.id==='mall'){
  oval(B.x,B.y+26,46,12,'rgba(0,0,0,.5)');x.save();x.translate(B.x,y);x.strokeStyle=w?'#fff':'#8a4a3a';x.lineWidth=7;x.lineCap='round';for(i=0;i<3;i++){var q=Math.sin(t*9+i)*4;x.beginPath();x.moveTo(-24,4+i*7);x.lineTo(-46,14+i*7+q);x.moveTo(24,4+i*7);x.lineTo(46,14+i*7-q);x.stroke()}
  oval(0,0,32,24,w?'#fff':'#a8543e');circ(-12,-14,4.5,'#ffe27a');circ(12,-14,4.5,'#ffe27a');for(i=-1;i<2;i+=2){oval(i*42,-14,15,11,w?'#fff':'#a8543e');x.fillStyle='#2a1410';x.beginPath();x.moveTo(i*56,-22);x.lineTo(i*42,-14);x.lineTo(i*56,-8);x.fill()}
  if(!B.vul){x.fillStyle='#8f8a90';[[-30,-30,26,17],[-4,-36,30,19],[-20,-14,38,14],[16,-20,20,17]].forEach(function(v,k){x.fillStyle=k%2?'#9d979c':'#7d787f';x.fillRect(v[0],v[1],v[2],v[3])});x.strokeStyle='#c8763a';x.lineWidth=2;x.beginPath();x.moveTo(-8,-38);x.lineTo(-14,-52);x.moveTo(14,-36);x.lineTo(20,-50);x.stroke()}x.restore();
 }else if(B.id==='fog'){
  if(B.s==='rest')return;
  fogBody(B.x,B.y,w,B.s==='enter'||true,B.lu===B.real&&B.ls===0);
 }else if(B.id==='store'){
  oval(B.x,B.y+22,26,8,'rgba(0,0,0,.45)');person(B.x,y,w?'#fff':'#4a1f22',false,1.9);var ang=B.s==='wind'||B.s==='leap'||B.s==='thr'?-2.2:B.s==='slash'?.5:B.s==='open'?1.3:-.9,wx_=B.fxx==null?f:B.fxx;
  x.save();x.translate(B.x+(wx_<0?-18:18),y+4);x.scale(wx_<0?-1:1,1);x.rotate(ang);var fl=B.s==='wind'&&B.t<.42;x.strokeStyle=fl?'#fff':'#c8ccd8';x.lineWidth=fl?8:6;x.beginPath();x.moveTo(0,0);x.lineTo(44,0);x.stroke();x.restore();
  var fk=B.s==='wind'&&B.fe&&B.t>.5&&B.t<.72;if(fk){x.textAlign='center';T('!',B.x,B.y-56,26,'#ff4a4a',1,1)}
  if(fl){x.textAlign='center';T('!',B.x,B.y-56,26,'#ffe27a',1,1)}
  if(B.s==='slash'){x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=6;var a0=Math.atan2(B.dy,B.dx);x.beginPath();x.arc(B.x,B.y,48,a0-1,a0+1);x.stroke()}
  if(B.s==='open'){x.textAlign='center';T('빈틈',B.x,B.y-54,13,'#8bff9a',1,1)}
 }
 x.globalAlpha=1;
}
function fogBody(px,py,w,shadow,aim){
 var t=now()/1000,i,f=pl.x<px?-1:1;if(shadow)oval(px,py+26,27,9,'rgba(0,0,0,.75)');
 for(i=0;i<4;i++)circ(px+Math.sin(t*2+i*1.6)*16,py+10-i*8,17-i*2,'rgba(190,215,170,.34)');
 x.save();x.translate(px,py);x.scale(f,1);var c_=w?'#fff':'#2e3a30';x.fillStyle=c_;x.beginPath();x.ellipse(0,-4,15,24,0,0,6.283);x.fill();x.beginPath();x.ellipse(6,-28,10,11,0,0,6.283);x.fill();
 x.strokeStyle=c_;x.lineWidth=3.5;x.lineCap='round';x.beginPath();x.moveTo(2,-36);x.lineTo(-8,-56);x.moveTo(-3,-46);x.lineTo(-15,-49);x.moveTo(9,-37);x.lineTo(17,-57);x.moveTo(13,-47);x.lineTo(25,-51);x.stroke();
 circ(5,-29,2.4,aim?'#ff3a3a':'#d8ff9a');circ(12,-29,2.4,aim?'#ff3a3a':'#d8ff9a');x.restore();
}
function bossDraw(B){bossUnder(B);bossBody(B)}

/* ===== 잡몹 그리기 ===== */
function foe(e){
 var t=now()/1000,s=e.s2,w=e.fl>0,f=pl.x<e.x?-1:1,a=e.ai||{},i;x.globalAlpha=1;
 if(s==='boss')return;
 if(s==='thug')return person(e.x,e.y,w?'#fff':'#6a2f2f',false,1.1),x.strokeStyle='#c8c8d0',x.lineWidth=3,x.beginPath(),x.moveTo(e.x+10,e.y+2),x.lineTo(e.x+19,e.y-13),x.stroke();
 if(s==='egg'){oval(e.x,e.y+10,11,4,'rgba(0,0,0,.4)');var k=cl(1-e.eg/3.4);oval(e.x+Math.sin(t*30)*k*2.5,e.y,10,13,w?'#fff':k>.6?'#ffb08a':'#efe4bf');x.strokeStyle='#a88a5a';x.lineWidth=1.5;x.beginPath();x.moveTo(e.x-6,e.y-2);x.lineTo(e.x-1,e.y+3);x.lineTo(e.x+5,e.y-2);x.stroke();return}
 if(s==='fogf'){var B=Q.rt&&Q.rt.boss;fogBody(e.x,e.y,w,false,B&&B.lu===e.ix&&B.ls===0);return}
 if(s==='bug'){oval(e.x,e.y+8,11,4,'rgba(0,0,0,.4)');x.save();x.translate(e.x,e.y-(a.s?5:0));x.scale(f,1);oval(-6,1,10,7,w?'#fff':'#8a6238');oval(5,0,7,6,w?'#fff':'#6f4c2a');x.fillStyle='#3e2a18';x.beginPath();x.moveTo(7,3);x.lineTo(17,9);x.lineTo(18,2);x.lineTo(9,-1);x.fill();x.strokeStyle='#3e2a18';x.lineWidth=2;x.beginPath();x.moveTo(-8,6);x.lineTo(-15,a.s?1:11);x.moveTo(-2,6);x.lineTo(-4,12);x.stroke();circ(8,-2,1.6,'#ff3a3a');x.restore();return}
 if(s==='eel'){if(!a.s){x.strokeStyle='rgba(180,235,255,.55)';x.lineWidth=2;x.beginPath();x.ellipse(e.x,e.y,15+Math.sin(t*6)*2,7,0,0,6.283);x.stroke();x.fillStyle='#1a4a58';x.beginPath();x.moveTo(e.x-6,e.y+2);x.lineTo(e.x+f*3,e.y-11);x.lineTo(e.x+8,e.y+2);x.fill();return}
  x.strokeStyle=w?'#fff':'#2f8a94';x.lineWidth=9;x.lineCap='round';x.beginPath();x.moveTo(e.x-f*20,e.y+6);x.quadraticCurveTo(e.x-f*8,e.y-16,e.x+f*9,e.y-6);x.stroke();circ(e.x+f*11,e.y-7,2.2,'#ffe27a');return}
 if(s==='crab'){oval(e.x,e.y+10,15,5,'rgba(0,0,0,.4)');x.strokeStyle='#8a4a3a';x.lineWidth=3;for(i=0;i<3;i++){x.beginPath();x.moveTo(e.x-8,e.y+i*3);x.lineTo(e.x-17,e.y+6+i*4);x.moveTo(e.x+8,e.y+i*3);x.lineTo(e.x+17,e.y+6+i*4);x.stroke()}oval(e.x,e.y,13,10,w?'#fff':'#a8543e');x.fillStyle='#8f8a90';x.fillRect(e.x-10,e.y-14,20,9);if(a.s){x.fillStyle='#b0a8a4';x.fillRect(e.x+f*10-6,e.y-24,12,10)}circ(e.x-4,e.y-2,1.8,'#ffe27a');circ(e.x+4,e.y-2,1.8,'#ffe27a');return}
 if(s==='shade'){x.globalAlpha=a.s?.22:.9;for(i=0;i<3;i++)circ(e.x+Math.sin(t*3+i*2)*7,e.y+6-i*7,10-i,'rgba(190,215,170,.45)');x.fillStyle=w?'#fff':'#38463a';x.beginPath();x.ellipse(e.x,e.y-3,8,13,0,0,6.283);x.fill();circ(e.x-3,e.y-8,1.8,'#d8ff9a');circ(e.x+3,e.y-8,1.8,'#d8ff9a');x.globalAlpha=1;return}
 if(e.sl){x.globalAlpha=.85;beast(e,.95,0);x.globalAlpha=1;x.textAlign='center';T('z',e.x+12+Math.sin(t*2+e.x)*3,e.y-22-(t*8+e.x)%10,12,'#cfe0ff',.8,1);return}
 if(a.s===1&&s==='hound'){x.strokeStyle='rgba(255,80,80,.75)';x.lineWidth=2;x.beginPath();x.moveTo(e.x,e.y);x.lineTo(e.x+(a.ux||0)*70,e.y+(a.uy||0)*70);x.stroke()}
 beast(e,s==='bigh'?1.35:.95,a.s===2?6:0);
}

/* ----- 심판의 시간: 정희원을 직접 조종. 그동안의 선택(민심·손전등·창고)에 따라 싸우는 방식이 달라진다 ----- */
function tier(){return Q.mind>=2?'good':Q.mind<=-2?'bad':'mid'}
function initJudge(){
 saveU=U;U={};pl.hp=pl.mh;pl.x=W/2;pl.y=H*.72;Q.ia=null;
 var tr_=tier(),i,n=tr_==='good'?5:tr_==='bad'?6:8;for(i=0;i<n;i++){var a=i/n*6.283;mob('gr',W/2+Math.cos(a)*W*.42,H*.56+Math.sin(a)*H*.3,'thug',2,13)}
 var block=[],allies=[];
 if(tr_==='bad')for(i=0;i<7;i++)block.push({x:W*(.08+i*.14),y:H*.5+(i%2)*28,v:0});
 if(tr_==='good')for(i=0;i<4;i++)allies.push({x:W*(.2+i*.2),y:H*.88,cd:1});
 Q.jd={tr:tr_,boss:mob('ch',W/2,H*.36,'inho',CFG.judgeHp,18),sp:2,ph:1,sh:[],hp:CFG.judgeHp,block:block,allies:allies,dk:8,free:4};
 ban={s:'[심판의 시간]',l:3};
 say2(tr_==='good'?'사람들이 함께 싸운다':tr_==='bad'?'막아선 사람들을 다가가 설득하라':'사람들은 숨죽여 지켜본다',tr_==='good'?'#8bff9a':'#ffe9a0',3.2,1.2);
}
function push(c,r){var d=Math.hypot(pl.x-c.x,pl.y-c.y);if(!dash&&d<r&&d>0){pl.x=c.x+(pl.x-c.x)/d*r;pl.y=c.y+(pl.y-c.y)/d*r}}
function stJudge(rd){
 var j=Q.jd,b=j.boss,i,dt=rd*(hs>0?.03:(slow?.2:1)),near=null,nd=64;charges=mC();
 j.sp-=rd;if(j.sp<=0){j.sp=j.ph===2?3:2.2;if(cntMob()<9)mob('gr',rnd(30,W-30),-18,'thug',2,13)}
 /* 막아선 사람들: 벨 수 없고, 돋보기를 눌러 설득한다 */
 for(i=j.block.length-1;i>=0;i--){var k=j.block[i];if(k.go){k.x+=(k.x<W/2?-1:1)*120*dt;if(k.x<-30||k.x>W+30)j.block.splice(i,1);continue}push(k,25);var d=Math.hypot(pl.x-k.x,pl.y-k.y);if(d<nd){nd=d;near=k}}
 if(near){var cost=60,ok=Q.coins>=cost;Q.ia={x:near.x,y:near.y-54,t:ok?'고기값 돌려주기 -'+cost:'눈을 보고 말하기',fn:function(){if(ok){Q.coins-=cost;sfx('coin');near.go=1}else{near.v++;sfx('sys');if(near.v>=3)near.go=1}near.said=now();near.line=near.go?'…미안해요.':['듣고 싶지 않아요.','…정말이에요?'][near.v-1]||'…'}}}else Q.ia=null;
 j.allies.forEach(function(a){var best=null,bd=1e9;E.forEach(function(e){if(e.dead||e===b)return;var d=Math.hypot(e.x-a.x,e.y-a.y);if(d<bd){bd=d;best=e}});
  a.cd-=dt;if(best){a.x+=(best.x-a.x)/bd*62*dt;a.y+=(best.y-a.y)/bd*62*dt;if(bd<28&&a.cd<=0){a.cd=1.2;hurt(best,1,1)}}});
 if(j.ph===1&&(b.hp<=b.mh*.5||b.dead)){j.ph=2;b.dead=false;b.hp=Math.ceil(b.mh*.5);if(E.indexOf(b)<0)E.push(b);j.hp=b.hp;for(i=0;i<3;i++)j.sh.push({a:1.57+(i-1)*.8,x:b.x,y:b.y});ban={s:'사람 방패',l:3};say2(j.tr==='good'?'붙잡힌 사람들이 버둥거린다 — 조금만 버텨라':'방패가 도는 속도보다 빠르게, 뒤에서 베어라','#ffe9a0',2.8,.8);sfx('no')}
 if(j.ph===2){
  /* 민심이 좋으면 붙잡힌 사람들이 하나씩 뿌리치고 나온다 */
  if(j.tr==='good'&&j.sh.length&&(j.free-=dt)<=0){j.free=4.5;var f=j.sh.shift();j.allies.push({x:f.x,y:f.y,cd:.6,said:now(),line:'이거 놔!'});sfx('ok');burst(f.x,f.y,18,'#8bff9a')}
  var want=Math.atan2(pl.y-b.y,pl.x-b.x),covered=false,m=(j.sh.length-1)/2;
  j.sh.forEach(function(s,q){var tgt=want+(q-m)*.62,da=Math.atan2(Math.sin(tgt-s.a),Math.cos(tgt-s.a)),v=j.tr==='bad'?1.5:1.2;s.a+=Math.max(-v*dt,Math.min(v*dt,da));s.x=b.x+Math.cos(s.a)*54;s.y=b.y+Math.sin(s.a)*54;push(s,20);
   if(Math.abs(Math.atan2(Math.sin(want-s.a),Math.cos(want-s.a)))<.4)covered=true});
  if(covered&&b.hp<j.hp){b.hp=j.hp;b.dead=false;if(E.indexOf(b)<0)E.push(b);if(now()-(j.w||0)>1200){j.w=now();say2('사람 방패에 막혔다','#ff9a9a',.9);sfx('no')}}
  if(j.tr!=='good'&&j.sh.length<4&&b.hp<b.mh*.25&&!j.mo){j.mo=1;j.sh.push({a:4.7,x:b.x,y:b.y});say2('한 사람을 더 끌어당긴다','#ff9a9a',1.3)}
  j.hp=b.hp;
  /* 정전: 손전등이 있으면 훨씬 넓게 보인다 */
  j.dk-=dt;if(j.dk<=0&&!j.off){j.off=3.6;say2(Q.light?'불이 나갔다 — 손전등을 켠다':'불이 나갔다','#cfd6e6',1.4)}if(j.off){j.off-=dt;if(j.off<=0){j.off=0;j.dk=9}}
 }
 /* 단검 던지기와 돌격 명령 */
 if(!b.dead){j.kt=(j.kt==null?4:j.kt)-dt;
  if(j.kt<=0&&!j.kw){j.kw=.55}
  if(j.kw){j.kw-=dt;if(j.kw<=0){j.kw=0;j.kn=(j.kn||0)+1;j.kt=j.ph===2?2.8:3.8;fan({x:b.x,y:b.y},j.ph===2?5:3,.24,250)}}
  j.od=(j.od==null?9:j.od)-dt;if(j.od<=0){j.od=j.ph===2?10:13;var lf=Math.random()<.5;for(i=0;i<3;i++)mob('ch',lf?-18:W+18,H*(.46+i*.17),'thug',3,14);say2('"전부 돌격해!"','#ff9a9a',1.4)}}
 if(b.dead){Q.ia=null;burst(b.x,b.y,60,'#ff4d6d');J.fl={c:'#fff',t:now(),a:.8};shake=1;restoreU();openScene('end')}
}
function judgeTop(){
 var j=Q.jd,t=now(),i;
 if(j.tr==='mid'&&j.ph)for(i=0;i<6;i++)person(W*(.1+i*.16),H*.93,'#8a93b8',false,1);
 j.block.forEach(function(b){person(b.x,b.y,'#8a93b8',!!b.go,1.1)});j.allies.forEach(function(a){person(a.x,a.y,'#7a9a8a',false,1.1);x.strokeStyle='#a88a5a';x.lineWidth=3;x.beginPath();x.moveTo(a.x+9,a.y+4);x.lineTo(a.x+17,a.y-14);x.stroke()});
 j.sh.forEach(function(s){person(s.x+(j.tr==='good'?Math.sin(t/40)*2:0),s.y,'#8a93b8',false,1.1);T('사람',s.x,s.y-27,9,'#cfe0ff',.9)});
 j.block.concat(j.allies).forEach(function(b){if(b.said&&t-b.said<1500)bubble(b.x,b.y,b.line)});
 if(j.kw){var ka=Math.atan2(pl.y-j.boss.y,pl.x-j.boss.x),kn=j.ph===2?5:3;x.strokeStyle='rgba(255,120,90,.6)';x.lineWidth=2;for(i=0;i<kn;i++){var kb=ka+(i-(kn-1)/2)*.24;x.beginPath();x.moveTo(j.boss.x,j.boss.y);x.lineTo(j.boss.x+Math.cos(kb)*180,j.boss.y+Math.sin(kb)*180);x.stroke()}}
 hw(pl.x,pl.y,true);
}
function judgeDark(){
 var j=Q.jd;if(!j||!j.off)return;var R=Q.light?250:112,a=cl(Math.min(j.off,3.6-j.off)*4)*.9,g=x.createRadialGradient(pl.x,pl.y,R*.5,pl.x,pl.y,R*1.2);g.addColorStop(0,'rgba(2,2,8,0)');g.addColorStop(1,'rgba(2,2,8,'+a+')');x.fillStyle=g;x.fillRect(0,H*.31,W,H);
 x.textAlign='center';if(ban&&ban.l>0)T(ban.s,W/2,H*.31,22,'#4fe',Math.min(1,ban.l),1);if(J.msg)T(J.msg.s,W/2,H*.31+32,19,J.msg.c,cl(2-2*(now()-J.msg.t)/(J.msg.d||3500)),1,W-24);
}

/* ================= 그리기 ================= */
function cricket(e){
 var a=Math.atan2(pl.y-e.y,pl.x-e.x),s=e.r/13,i,w=Math.sin(now()/70+e.x)*3;
 x.save();x.translate(e.x,e.y);x.rotate(a);x.scale(s,s);
 x.strokeStyle='#5a3f28';x.lineWidth=2.5;for(i=-1;i<=1;i++){x.beginPath();x.moveTo(i*7,-8);x.lineTo(i*9+w,-17);x.moveTo(i*7,8);x.lineTo(i*9-w,17);x.stroke()}
 oval(-4,0,13,10,e.fl>0?'#fff':'#7a5836');oval(9,0,8,8,e.fl>0?'#fff':'#96704a');
 x.strokeStyle='#d8b48a';x.lineWidth=2;x.beginPath();x.moveTo(14,-5);x.lineTo(21,-9);x.moveTo(14,5);x.lineTo(21,9);x.stroke();
 x.restore();
}
function skins(){
 var i;for(i=0;i<E.length;i++){var e=E[i];if(e.dead||!e.s2||e.s2==='boss')continue;x.globalAlpha=1;
  if(e.s2==='inho'){inho(e.x,e.y);var w=Math.min(300,W*.6),y_=W<600?196:150;x.fillStyle='#310';x.fillRect(W/2-w/2,y_,w,9);x.fillStyle='#ff4d6d';x.fillRect(W/2-w/2,y_,w*cl(e.hp/e.mh),9)}else foe(e)}
}
function meatDraw(px,py){oval(px,py,7,5,'#c8604a');circ(px+6,py-3,3,'#f0e4d0')}
function quest(){
 var w=Math.min(200,W*.52),x0=W-w-14,y0=76,title,a;
 if(Q.ph==='tunnel'){title='[메인 시나리오 #2 — 조우]';a=SEGN[Q.tn.seg]+' · '+Math.round(cl(wx()/CL)*100)+'%'}
 else if(Q.ph==='route'){var c=Q.rt;title=NN[Q.night]+' 밤 — '+c.R.n;a='고기 '+Q.meat+' · '+(c.back?'귀환 '+Math.round(cl(1-rWx()/c.L)*100):Math.round(cl(rWx()/c.L)*100))+'%'}
 else if(Q.ph==='hub'){title='금호역';a=Q.hb.mode==='meet'?'사람들에게 말 걸기':Q.hb.mode==='route'?'갈 길 고르기 '+Q.night+'/3':'밤 정리'}
 else if(Q.ph==='clash'){title='금호역';a='철두파를 물리쳐라'}
 else if(Q.ph==='raid'){title='철두파의 습격';a='각성 '+Math.floor(Q.r.g)+'%'}
 else if(Q.ph==='chief'){title='철두파의 습격';a='방철수를 쓰러뜨려라'}
 else{title='심판의 시간';a='천인호를 처단하라'}
 x.globalAlpha=.66;x.fillStyle='#08122a';x.strokeStyle='#4fe';x.lineWidth=1.5;x.beginPath();x.roundRect(x0,y0,w,58,8);x.fill();x.stroke();
 x.textAlign='left';T(title,x0+8,y0+15,12,'#7ff',1,1,w-16);T(a,x0+8,y0+36,13,'#fff',1,1,w-16);
 if(Q.ph==='raid'){x.fillStyle='#31101a';x.fillRect(x0+8,y0+48,w-16,6);x.fillStyle='#ff4d6d';x.fillRect(x0+8,y0+48,(w-16)*Q.r.g/100,6)}
 x.globalAlpha=1;x.fillStyle='#14102a';x.strokeStyle='#ffd45e';x.beginPath();x.roundRect(x0+w-106,y0+64,106,26,8);x.fill();x.stroke();
 x.textAlign='center';T('코인 '+Q.coins+(Q.shield?' · 🛡'+Q.shield:''),x0+w-53,y0+77,12,'#ffe9a0',1,1,98);
}
function bossHud(B){
 var bw=Math.min(360,W*.66),by=W<600?196:150,v=cl(B.hp/B.mh);x.fillStyle='#2a0c10';x.fillRect(W/2-bw/2,by,bw,10);x.fillStyle=B.vul?'#8bff9a':'#ff4d5d';x.fillRect(W/2-bw/2,by,bw*v,10);x.textAlign='center';T(B.name,W/2,by+22,13,'#fff',1,1);
 if(!B.vul&&!J.msg&&!(ban&&ban.l>0))T(BOSS[B.id].hint,W/2,by+39,11,'#cfd6e6',.85,0,W-30);
}
function routeTop(){
 var c=Q.rt,t=now()/1000,i,B=c.boss;
 c.holes.forEach(function(h){var sx=h.x-c.cam;oval(sx,ly(h.f),30,16,'#050308');oval(sx,ly(h.f),38,21,'rgba(138,106,72,.25)')});
 c.crates.forEach(function(k){if(k.dead)return;var sx=k.x-c.cam,yy=ly(k.f);x.fillStyle='#8a6a2a';x.fillRect(sx-18,yy-18,36,32);x.strokeStyle='#ffd45e';x.lineWidth=2;x.strokeRect(sx-18,yy-18,36,32);x.textAlign='center';T(c.id==='store'?'식량':'₩',sx,yy-2,13,'#ffe9a0',1,1)});
 c.haz.forEach(function(z){var sx=z.x-c.cam;if(z.fired)return;x.fillStyle=z.k==='zap'?'rgba(120,220,255,'+(.2+.15*Math.sin(t*30))+')':'rgba(0,0,0,.45)';x.beginPath();x.ellipse(sx,z.y,z.r,z.r/1.3,0,0,6.283);x.fill();x.strokeStyle=z.k==='zap'?'#9fe8ff':'#ff6060';x.lineWidth=2;x.stroke();if(z.k==='rock'){x.fillStyle='#5a4a4a';x.fillRect(sx-16,z.y-30-z.t*220,32,22)}});
 c.guards.forEach(function(g){var sx=g.x-c.cam;if(g.out||g.y==null||sx<-160||sx>W+160)return;x.fillStyle=g.see?'rgba(255,60,60,.45)':'rgba(255,230,120,.2)';x.beginPath();x.moveTo(sx,g.y);x.arc(sx,g.y,150,g.ang-.5,g.ang+.5);x.fill();person(sx,g.y,'#5a2f2f',false,1.15)});
 c.meats.forEach(function(m){meatDraw(m.x,m.y)});
 if(B)bossUnder(B);
 E.forEach(function(e){if(!e.dead&&e.s2)foe(e)});
 if(B)bossBody(B);
 runner();
 for(i=0;i<Math.min(Q.meat,12);i++)meatDraw(pl.x-18+(i%4)*12,pl.y-30-Math.floor(i/4)*9);
 var dk=c.id==='water'&&!Q.light;
 if(dk){var R=Math.max(200,Math.max(W,H)*.35),g=x.createRadialGradient(pl.x,pl.y,R*.5,pl.x,pl.y,R*1.3);g.addColorStop(0,'rgba(2,6,10,0)');g.addColorStop(1,'rgba(2,6,10,.84)');x.fillStyle=g;x.fillRect(0,road().y0-8,W,H)}
 if(c.id==='water'&&(c.cur||c.warnCur)){x.textAlign='center';T(c.cur?'≪≪ 물살 ≪≪':'물살이 온다',W/2,road().y0-18,16,'#9fe8ff',1,1)}
 if(c.id==='fog'){x.fillStyle='rgba(150,200,110,.12)';x.fillRect(0,0,W,H);if(c.back){var fx=c.fog-c.cam;if(fx<W+80){x.fillStyle='rgba(120,200,70,.55)';x.fillRect(Math.max(-20,fx),0,W,H);for(i=0;i<H;i+=42)circ(fx+Math.sin(t*3+i)*10,i,30,'rgba(130,215,75,.5)')}}
  var tx=c.L-90-c.cam;if(tx<W+80){x.fillStyle='#6a7a4a';x.fillRect(tx,road().y0-70,120,60);x.textAlign='center';T('보급 트럭',tx+60,road().y0-40,12,'#fff',1,1)}}
 if(B)bossHud(B);
}
function bgRoute(){
 var c=Q.rt,r=road(),R=c.R,i,off=c.cam,t=now()/1000;
 x.fillStyle=R.sky;x.fillRect(0,0,W,H);
 var lay=function(sp,step_,fn){var o=off*sp,i0=Math.floor(o/step_)-1,k;for(k=i0;k<i0+Math.ceil(W/step_)+3;k++)fn(k*step_-o,Math.abs(k*7919%97))};
 if(c.id==='fog'){lay(.25,150,function(px,s){ruin(px,r.y0,80+s%40,90+s*1.5,'#24341f',s)})}
 else if(c.id==='mall'){lay(.5,170,function(px,s){x.fillStyle='#2c2026';x.fillRect(px,r.y0-130-s%30,140,130+s%30);x.fillStyle=s%3?'#4a3a30':'rgba(255,212,94,.35)';x.fillRect(px+14,r.y0-80,112,62)})}
 else if(c.id==='store'){lay(.6,140,function(px,s){x.fillStyle='#2a181a';x.fillRect(px,r.y0-150,120,150);x.fillStyle='#5a3a2a';for(var j=0;j<3;j++)x.fillRect(px+8+(j%2)*40,r.y0-40-j*38,62,30)})}
 else{lay(.5,130,function(px,s){x.fillStyle='rgba(255,255,255,.05)';x.fillRect(px,0,22,r.y0);if(s%3===0){circ(px+60,r.y0-90,5,c.id==='water'?'#6ad0ff':'#ffb060')}})}
 x.fillStyle=R.floor;x.fillRect(0,r.y0-8,W,H-r.y0+8);x.fillStyle=R.col;x.globalAlpha=.35;x.fillRect(0,r.y0-10,W,4);x.fillRect(0,r.y1+14,W,4);x.globalAlpha=1;
 if(c.id==='rail'){x.fillStyle='#4a3c34';lay(1,46,function(px){x.fillRect(px,ly(.2),12,ly(.8)-ly(.2))});x.fillStyle='#8a8a96';x.fillRect(0,ly(.3),W,5);x.fillRect(0,ly(.7),W,5)}
 else if(c.id==='water'){x.strokeStyle='rgba(150,220,255,.3)';x.lineWidth=2;lay(1,80,function(px,s){for(var j=0;j<5;j++){var yy=ly((j+.5)/5);x.beginPath();x.arc(px+Math.sin(t*2+s+j)*12,yy,14,.3,2.8);x.stroke()}})}
 else lay(1,90,function(px,s){x.fillStyle='rgba(255,255,255,.07)';x.fillRect(px+(s*3)%80,ly((s%7)/7),8+s%9,5+s%5)});
}
/* 돋보기: 가까이 간 대상 위에 뜨고, 눌러야(또는 E) 상호작용한다 */
function iaDraw(){
 var a=Q.ia;if(!a||Q.ph!=='hub'&&Q.ph!=='judge')return;var b=Math.sin(now()/220)*2,py=a.y+b,r=22;
 x.globalAlpha=1;x.fillStyle='rgba(255,212,94,.2)';x.beginPath();x.arc(a.x,py,r+7+b,0,6.283);x.fill();
 x.fillStyle='#14102a';x.strokeStyle='#ffd45e';x.lineWidth=2.5;x.beginPath();x.arc(a.x,py,r,0,6.283);x.fill();x.stroke();
 x.strokeStyle='#ffe9a0';x.lineWidth=3.2;x.lineCap='round';x.beginPath();x.arc(a.x-3,py-3,7.5,0,6.283);x.stroke();x.beginPath();x.moveTo(a.x+3,py+3);x.lineTo(a.x+10,py+10);x.stroke();
 x.textAlign='center';if(a.t){x.font='bold 12px system-ui,sans-serif';var w=x.measureText(a.t).width+16;x.fillStyle='rgba(8,14,34,.92)';x.beginPath();x.roundRect(Math.max(4,Math.min(W-w-4,a.x-w/2)),py-r-26,w,20,7);x.fill();T(a.t,Math.max(4+w/2,Math.min(W-w/2-4,a.x)),py-r-16,12,'#ffe9a0',1,1)}
}
function overlay(){
 var i,t=now()/1000,p=Q.ph;
 x.save();x.textBaseline='middle';x.textAlign='center';
 if(p==='tunnel')cityTop();
 else if(p==='route')routeTop();
 else if(p==='hub'){hubDraw();runner()}
 else{
  if(p==='raid'){for(i=0;i<Q.r.civ.length;i++){var c=Q.r.civ[i];person(c.x,c.y,'#8a93b8',false);T('사람',c.x,c.y-27,9,'#cfe0ff',.8)}
   hw(Q.r.hx,Q.r.hy,Q.r.g>70);T('정희원',Q.r.hx,Q.r.hy-36,11,'#ffd0d8',1,1);x.strokeStyle='rgba(255,208,216,.5)';x.lineWidth=2;x.beginPath();x.arc(Q.r.hx,Q.r.hy,44,0,6.283);x.stroke()}
  if(p==='chief'&&Q.ck.boss)bossUnder(Q.ck.boss);
  skins();
  if(p==='chief'&&Q.ck.boss){bossBody(Q.ck.boss);bossHud(Q.ck.boss)}
  if(p==='judge')judgeTop();
  else runner();
 }
 x.globalAlpha=1;if(p==='judge')judgeDark();quest();iaDraw();
 x.restore();
}

/* ================= 본문 연결 ================= */
var _reset=window.reset,_sw=window.startWave,_ew=window.endWave,_step=window.step,_jOver=window.jOver,_jEnd=window.jEnd,_hurt=window.hurtP,_dd=window.doDash,_bg=window.SCBG;
window.reset=function(){noLv(false);restoreU();hidePanel();_reset.apply(this,arguments);try{if(on())begin();else Q={ph:null}}catch(e){Q={ph:null};console.error(e)}};
window.startWave=function(){_sw.apply(this,arguments);if(on()){spawnQ=[];ban=null;wave=1}};
window.endWave=function(){if(on()&&Q.ph)return;return _ew.apply(this,arguments)};
window.hurtP=function(){
 if(on()&&COMBAT[Q.ph]&&st==='play'&&pl.inv<=0&&!dash){
  if(Q.shield>0){Q.shield--;pl.inv=.9;sfx('ok');burst(pl.x,pl.y,18,'#8fe9ff');J.msg={s:'보호막이 막았다 ('+Q.shield+')',c:'#8fe9ff',t:now(),d:1100};return}
 }
 return _hurt.apply(this,arguments);
};
/* 적은 내가 갈 수 있는 곳에만 */
function fence(){
 var i,k,r,bs=Q.ph==='tunnel'&&Q.tn.boss;
 if(bs&&bs.sl)E.forEach(function(e){if(!e.dead&&!e.pin&&bs.sl.some(function(s){return s.s===2&&Math.abs(e.x-s.x)<s.w/2-8&&Math.abs(e.y-s.y)<s.h/2-8})){e.dead=1;burst(e.x,e.y,12,'#6a6478')}}); /* 꺼진 바닥에는 괴물도 떨어진다 */
 if(Q.ph==='tunnel'||Q.ph==='route'){r=road();var c=Q.ph==='tunnel'?Q.tn:null;
  for(i=0;i<E.length;i++){var e=E[i];if(e.dead)continue;e.y=Math.max(r.y0+4,Math.min(r.y1,e.y));
   if(!c||e.pin)continue;var ex=c.cam+e.x;
   for(k=0;k<c.gaps.length;k++){var g=c.gaps[k];if(ex>g.x-4&&ex<g.x+g.w+4){e.x=(pl.x+c.cam<g.x+g.w/2?g.x-10:g.x+g.w+10)-c.cam;burst(e.x,e.y,5,'#9a8a78')}}
   for(k=0;k<c.cars.length;k++){var v=c.cars[k];if(v.dead||e.lure||e.sl)continue;var dx=e.x-(v.x-c.cam),dy=e.y-ly(v.f),hx=v.w/2+8,hy=v.h/2+8;if(Math.abs(dx)<hx&&Math.abs(dy)<hy){e.y=ly(v.f)+(dy<0?-hy:hy);if(e.y<r.y0+4||e.y>r.y1)e.y=ly(v.f)-(dy<0?-hy:hy)}}
  }
 }else for(i=0;i<E.length;i++){var q=E[i];if(!q.dead&&Q.ph!=='raid'&&q.y>0)q.y=Math.max(H*(Q.ph==='chief'?.36:.22),Math.min(H-20,q.y))}
}
window.step=function(rd){
 var px=pl.x,py=pl.y;
 _step.apply(this,arguments);
 try{
  if(!on()||st!=='play'||J.hold>0)return;
  laterStep(rd);
  var P_=Q.ph;if(P_==='tunnel')stTunnel(rd);else if(P_==='route')stRoute(rd,px,py);else if(P_==='hub')stHub(rd);else if(P_==='clash')stClash(rd);else if(P_==='raid')stRaid(rd);else if(P_==='chief')stChief(rd);else if(P_==='judge')stJudge(rd);
  if(Q.ph===P_&&COMBAT[P_]){if(P_!=='raid'&&P_!=='judge')aiStep(rd*(hs>0?.03:(slow?.2:1)));fence()}
 }catch(err){if(!Q.err){Q.err=1;console.error(err)}}
};
window.jEnd=function(){
 if(J.hk==='s2'){
  var ph=Q.ph;release();
  if(ph==='scene')sceneEnd();else if(ph==='sys')Q.sys.next();else if(ph==='page')Q.pg.next();
  return;
 }
 return _jEnd.apply(this,arguments);
};
window.jOver=function(){
 _jOver.apply(this,arguments);
 try{
  if(!on()||!Q.ph){hidePanel();return}
  if(st!=='play'){if(st!=='pause')hidePanel();return}
  if(Q.ph==='scene'){if((now()-Q.t0)/1000>SC_[Q.scn.id].dur+2.5&&!Q.scn.end){Q.scn.end=1;J.hold=.0001}return}
  if(Q.ph==='sys'){drawSys();return}
  if(Q.ph==='page'){drawPage();return}
  if(COMBAT[Q.ph]||Q.ph==='hub')overlay();else Q.ia=null;
 }catch(err){if(!Q.err2){Q.err2=1;console.error(err)}}
};
window.doDash=function(){
 var had=dash,ret=_dd.apply(this,arguments);
 try{if(on()&&Q.ph==='raid'&&!had&&dash)civHit(dash.x0,dash.y0,dash.x1,dash.y1)}catch(e){console.error(e)}
 return ret;
};
window.SCBG=function(){
 if(on()&&Q.ph){
  try{
   if(Q.ph==='scene')drawScene();else if(Q.bg==='tunnel')bgTunnel();else if(Q.bg==='route')bgRoute();else{bgStation();if(Q.ph==='panel'&&Q.bg==='station')crowdView()}
  }catch(e){if(!Q.errBg){Q.errBg=1;console.error(e)}}
  return true;
 }
 return _bg?_bg.apply(this,arguments):false;
};

/* 탭으로 넘기기 */
function onTap(e){
 if(!on()||!hk()||Q.ph==='panel')return;
 e.stopImmediatePropagation();if(e.cancelable)e.preventDefault();
 var t=(now()-Q.t0)/1000;
 if(Q.ph==='scene'){if(t>(Q.scn.id==='end'?1.6:1)&&!Q.scn.end){Q.scn.end=1;J.hold=.0001}}
 else if(Q.ph==='sys'){if(typed()<sysLen())Q.t0=now()-sysLen()/CFG.tps*1000-10;else if(t>sysLen()/CFG.tps+.25)J.hold=.0001}
 else if(Q.ph==='page'){if(t>(Q.pg.broken?2.8:1))J.hold=.0001}
}
addEventListener('pointerdown',onTap,true);
function iaHit(){var a=Q.ia;if(!a||!on()||st!=='play'||J.hold>0||window.SHOPON)return false;Q.ia=null;a.fn();return true}
addEventListener('pointerdown',function(e){var a=Q.ia;if(!a||!on()||st!=='play'||J.hold>0||(e.target&&e.target.closest&&e.target.closest('button')))return;if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<34&&iaHit()){e.stopImmediatePropagation();if(e.cancelable)e.preventDefault()}},true);
addEventListener('keydown',function(e){if(e.code==='KeyE'&&!e.repeat&&Q.ia&&on()&&iaHit()){e.stopImmediatePropagation();e.preventDefault()}},true);
addEventListener('pointerup',function(e){if(on()&&hk()&&Q.ph!=='panel')e.stopImmediatePropagation()},true);
addEventListener('keydown',function(e){if(!on())return;var k=e.key.toLowerCase();if(hk()&&(k===' '||k==='enter'||k==='escape'||k==='p')){if(Q.ph==='panel'){e.stopImmediatePropagation();e.preventDefault()}else onTap(e)}},true);
var WASD={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d'};
addEventListener('keydown',function(e){if(on()&&WASD[e.code]&&typeof K!=='undefined')K[WASD[e.code]]=1},true);
addEventListener('keyup',function(e){if(on()&&WASD[e.code]&&typeof K!=='undefined')K[WASD[e.code]]=0},true);

/* ================= 개발 모드 ================= */
function jump(name){
 if(!on())return;
 begin();release();Q.ph=null;
 if(name==='intro'){openScene('arrive0');return}
 Q.coins=800;
 if(name==='arrive')openScene('arrive');
 else if(name==='tunnel')go('tunnel');
 else if(/^c[1-4]$/.test(name))go('tunnel',+name[1]);
 else if(name==='cboss'){go('tunnel',4);Q.tn.cam=10560;Q.tn.fog=10300}
 else if(name==='meet'){hubInit('meet')}
 else if(name==='clash'){go('clash')}
 else if(name==='n1'||name==='n2'||name==='n3'){Q.night=+name[1];hubInit('route')}
 else if(RT[name]){Q.route=name;go('route')}
 else if(/^b_/.test(name)){Q.route=name.slice(2);go('route');Q.rt.done.a=Q.rt.done.b=1;Q.rt.alarm=1;Q.rt.cam=Q.rt.L-520}
 else if(/^end_/.test(name)){Q.mind=name==='end_good'?3:name==='end_bad'?-3:0;Q.log=['water','mall','store'];openScene('end')}
 else if(name==='hub'){Q.bank=8;hubInit('night')}
 else if(name==='raidGood'){Q.mind=3;openScene('raidIn')}
 else if(name==='raidBad'){Q.mind=-3;openScene('raidIn')}
 else if(name==='chief'){go('chief')}
 else if(name==='judge'){go('judge')}
}
if(window.SC1&&SC1.devsc)SC1.devsc.push({id:'s2',n:'시나리오 2 — 조우',q:[
 ['도시',[['intro','처음부터'],['tunnel','무너진 다리'],['c1','잠든 괴물들'],['c2','빌딩'],['c3','하늘의 눈'],['c4','옥수역'],['cboss','옥수역 괴수']]],
 ['금호역',[['arrive','도착'],['meet','첫 만남'],['clash','첫 충돌'],['n1','첫째 밤'],['n2','둘째 밤'],['n3','셋째 밤'],['hub','밤 정리']]],
 ['다섯 길',[['rail','버려진 선로'],['water','침수 터널'],['mall','무너진 상가'],['fog','안개 지상'],['store','철두파 창고']]],
 ['길 우두머리',[['b_rail','땅강아지 여왕'],['b_water','물속의 것'],['b_mall','잔해를 두른 괴수'],['b_fog','안개 괴수'],['b_store','방철수 (창고)']]],
 ['결말',[['end_good','함께 싸운 사람들'],['end_mid','말없는 새벽'],['end_bad','물러서는 사람들']]],
 ['결전',[['raidGood','습격 (민심 좋음)'],['raidBad','습격 (민심 나쁨)'],['chief','방철수'],['judge','심판의 시간']]]
]});
if(window.GSHOP)GSHOP.reg(2,{show:function(){return Q.ph==='hub'||COMBAT[Q.ph]},coins:function(){return Q.coins},sub:function(){return '체력 '+pl.hp+'/'+pl.mh+' · 보호막 '+Q.shield+(Q.anti?' · 해독제 '+Q.anti:'')},goods:goods2,buy:buy2});
window.SC2={cfg:CFG,get state(){return Q},go:go,jump:jump};
})();
