/* 시나리오 선택 화면 — 캐릭터 선택 뒤에 끼어드는 별도 모듈.
   게임 본문은 캐릭터 카드를 누를 때 SCN.open()만 부른다. 시나리오를 고르면 window.SC에 기록하고 원래의 reset()으로 판을 시작한다.
   시나리오를 추가하거나 바꿀 때는 아래 SCENARIOS 표만 고치면 된다. */
(function(){
"use strict";
if(typeof reset!=='function'||typeof CH==='undefined'||typeof cur==='undefined')return;

/* ===== 시나리오 표 =====
   no: 원작 메인 시나리오 번호 / name: 이름 / incl: 이 시나리오에 흡수된 작은 시나리오
   ready: false면 '준비 중'으로 잠김 / goal·diff: 원작 시나리오 창에 나오는 값(확인된 것만) */
var SCENARIOS=[
 {id:'s1',no:1,name:'가치 증명',kind:'메인',diff:'F',goal:'하나 이상의 생명체를 죽이시오.',intro:'지하철 3807칸에서 시작되는 첫 번째 시나리오. 열차 칸에서 탈출해 옥수역으로 향한다.',ready:true},
 {id:'s2',no:2,name:'조우',kind:'메인',diff:'E',goal:'터널을 주파해 첫 번째 거점 지역의 생존자와 만나시오.',intro:'독안개를 피해 들어선 금호역. 식량이 없는 역에서 세 번의 밤을 보낸다.',ready:true},
 {id:'s3',no:3,name:'긴급 방어전',incl:'#4 깃발 쟁탈전',ready:false},
 {id:'s5',no:5,name:'범람의 재앙',ready:false},
 {id:'s6',no:6,name:'버려진 세계',ready:false},
 {id:'s8',no:8,name:'최강의 희생양',incl:'#7 괴수 사냥',ready:false},
 {id:'s9',no:9,name:'악마의 증명',ready:false},
 {id:'s10',no:10,name:'73번째 마계',ready:false},
 {id:'free',free:true,name:'자유 모드',intro:'시나리오 없이 끝없이 몰려드는 웨이브를 버티는 기존 방식.',ready:true}
];

var css=document.createElement('style');
css.textContent=
'#scn{position:fixed;inset:0;z-index:4;display:none;flex-direction:column;background:#06070f;color:#dfe8ff;font:14px system-ui,sans-serif;opacity:0;transition:opacity .18s;touch-action:pan-y;-webkit-user-select:none;user-select:none}'+
'#scn.on{display:flex}#scn.show{opacity:1}'+
'#scn .hd{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(130,170,255,.22)}'+
'#scn .hd b{font-size:16px;letter-spacing:.02em}'+
'#scn .bk{background:none;border:1px solid rgba(130,170,255,.5);color:#cfe0ff;border-radius:8px;padding:6px 10px;font:13px system-ui,sans-serif}'+
'#scn .who{font-size:13px;color:#9bb4e8;min-width:92px;text-align:right}'+
'#scn .ls{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;align-items:center;-webkit-overflow-scrolling:touch}'+
'#scn .cd{width:min(100%,560px);box-sizing:border-box;text-align:left;background:rgba(14,20,44,.92);border:1px solid rgba(130,170,255,.55);border-radius:10px;padding:12px 14px;color:inherit;font:inherit;cursor:pointer}'+
'#scn .cd:active{background:rgba(24,34,70,.95)}'+
'#scn .cd .tt{font-weight:700;color:#aecbff;font-size:15px}'+
'#scn .cd .rw{margin-top:6px;color:#cdd9f5;font-size:13px;line-height:1.5}'+
'#scn .cd .rw i{font-style:normal;color:#8fa6d8;margin-right:6px}'+
'#scn .cd .in{margin-top:6px;color:#9fb0d6;font-size:12px;line-height:1.5}'+
'#scn .cd .go{margin-top:8px;font-size:12px;color:#ffe9a0}'+
'#scn .cd.lk{cursor:default;opacity:.42;border-color:rgba(130,170,255,.2)}'+
'#scn .cd.lk .tt{color:#8896b8}'+
'#scn .cd.lk .go{color:#7d8aa8}'+
'#scn .cd.fr{border-color:rgba(255,233,160,.45)}'+
'#scn .cd.fr .tt{color:#ffe9a0}'+
'#scn .ft{flex:none;padding:6px 12px 10px;text-align:center;font-size:11px;color:#6f7fa3}';
document.head.appendChild(css);

var root=document.createElement('div');root.id='scn';
root.innerHTML='<div class="hd"><button class="bk" data-k="bk">← 캐릭터 선택</button><b>시나리오 선택</b><span class="who"></span></div><div class="ls"></div><div class="ft">클리어한 시나리오는 다시 도전할 수 있습니다 (준비 중)</div>';
document.body.appendChild(root);
var ls=root.querySelector('.ls'),who=root.querySelector('.who');
var openT=0;

function card(s){
 var d=document.createElement('button');d.type='button';d.className='cd'+(s.ready?'':' lk')+(s.free?' fr':'');d.dataset.id=s.id;
 var h='';
 if(s.free)h+='<div class="tt">'+s.name+'</div>';
 else h+='<div class="tt">[메인 시나리오 #'+s.no+' - '+s.name+']</div>';
 if(s.ready&&!s.free){
  h+='<div class="rw"><i>분류</i>'+s.kind+'　<i>난이도</i>'+s.diff+'</div>';
  h+='<div class="rw"><i>클리어 조건</i>'+s.goal+'</div>';
 }
 if(s.ready&&s.intro)h+='<div class="in">'+s.intro+'</div>';
 var clr=false;try{clr=!s.free&&localStorage.getItem('sbc_'+s.id)==='1'}catch(e){}
 if(clr)h+='<div class="in" style="color:#8bff9a">✔ 클리어한 시나리오</div>';
 if(s.incl)h+='<div class="in">포함: '+s.incl+'</div>';
 h+='<div class="go">'+(s.ready?'탭하여 시작':'준비 중')+'</div>';
 d.innerHTML=h;return d}

function build(){ls.textContent='';SCENARIOS.forEach(function(s){ls.appendChild(card(s))});who.textContent=(CH[cur]?CH[cur].e+' '+CH[cur].n:'')}

function open(){build();root.classList.add('on');ls.scrollTop=0;openT=performance.now();requestAnimationFrame(function(){root.classList.add('show')})}
function hide(){root.classList.remove('show');root.classList.remove('on')}
function isOpen(){return root.classList.contains('on')}
function start(s){hide();window.SC={id:s.id,no:s.no||0,name:s.name,free:!!s.free};reset()}

/* 클릭 처리: pointerup이 아니라 click이라, 스크롤하다 손을 떼도 시작되지 않는다. 열린 직후 0.25초는 무시(카드를 누른 손가락이 그대로 닿는 것을 막음) */
root.addEventListener('click',function(e){
 var t=e.target.closest&&e.target.closest('[data-k],[data-id]');if(!t)return;
 if(t.dataset.k==='bk'){hide();return}
 if(performance.now()-openT<250)return;
 var s=SCENARIOS.filter(function(q){return q.id===t.dataset.id})[0];
 if(s&&s.ready)start(s)});

/* 아래의 게임 화면(캐릭터 선택)으로 입력이 새어 나가지 않게 막는다 */
['pointerdown','pointerup'].forEach(function(n){root.addEventListener(n,function(e){e.stopPropagation()})});
addEventListener('keydown',function(e){if(!isOpen())return;if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();hide()}},true);

window.SC=window.SC||{id:'free',no:0,name:'자유 모드',free:true};
window.SCN={open:open,close:hide,isOpen:isOpen,list:SCENARIOS,start:start};
})();
