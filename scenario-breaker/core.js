/* 모든 시나리오가 같이 쓰는 것: 화면이 흐를 때 전장 전체를 함께 미는 함수, 언제든 여는 도깨비 상점 */
(function(){
"use strict";
/* ===== 전장 밀기 =====
   카메라가 움직이면 적뿐 아니라 능력이 남긴 장판·불길·폭탄·분신·이펙트까지 모두 같은 만큼 민다. 플레이어(pl)만 뺀다. */
var XK=['x','x0','x1','x2','cx','tx','ox'],YK=['y','y0','y1','y2','cy','ty','oy'];
window.shiftWorld=function(dx,dy){
 var seen=new Set([pl]);
 function mv(o){
  var i;
  if(dx)for(i=0;i<XK.length;i++)if(typeof o[XK[i]]==='number')o[XK[i]]+=dx;
  if(dy)for(i=0;i<YK.length;i++)if(typeof o[YK[i]]==='number')o[YK[i]]+=dy;
  if(Array.isArray(o.a)&&o.a.length===4&&typeof o.a[0]==='number'){o.a[0]+=dx;o.a[1]+=dy;o.a[2]+=dx;o.a[3]+=dy}
 }
 /* 적은 몸 위치만 민다(안쪽 값은 능력이 따로 관리) */
 E.forEach(function(e){e.x+=dx;e.y+=dy;seen.add(e)});
 function walk(o,d){
  if(!o||typeof o!=='object'||d>5||seen.has(o))return;
  var arr=Array.isArray(o);if(!arr&&Object.getPrototypeOf(o)!==Object.prototype)return;
  seen.add(o);if(!arr)mv(o);
  for(var k in o){if(k==='a'&&Array.isArray(o[k])&&o[k].length===4)continue;var v=o[k];if(v&&typeof v==='object')walk(v,d+1)}
 }
 [Bu,Xo,J,Fi,Dl,Av,St,Ic,Cb,Gw,Bg,Fx,Pa,tr,Bk].forEach(function(l){try{walk(l,0)}catch(e){}});
 if(dash&&!seen.has(dash))mv(dash);
};

/* ===== 언제든 여는 도깨비 상점 =====
   시나리오가 GSHOP.reg(번호,{show(),coins(),sub(),goods(),buy(k)})로 물건을 등록한다. 여는 동안 게임은 완전히 멈춘다. */
var P={},b=null,box=null,openAt=0;
function cur_(){return window.SC&&!SC.free?P[SC.no]:null}
function can(){var p=cur_();return !!(p&&st==='play'&&!(J.hold>0)&&p.show())}
function ui(){
 if(b)return;
 var c=document.createElement('style');
 c.textContent='#gsb{position:fixed;right:10px;top:172px;z-index:3;width:52px;height:52px;border-radius:14px;border:1.5px solid #ffd45e;background:rgba(20,16,42,.82);color:#ffe9a0;font:700 11px system-ui,sans-serif;line-height:1.25;display:none;padding:0;touch-action:manipulation;-webkit-user-select:none;user-select:none}#gsb i{display:block;font-style:normal;font-size:19px;line-height:1.1}#gsb.on{display:block}'+
 '#gs{position:fixed;inset:0;z-index:6;display:none;align-items:center;justify-content:center;background:rgba(4,5,12,.72);color:#dfe8ff;font:14px system-ui,sans-serif;-webkit-user-select:none;user-select:none;touch-action:pan-y}#gs.on{display:flex}'+
 '#gs .bx{width:min(94vw,480px);max-height:90vh;overflow-y:auto;box-sizing:border-box;background:#0e1228;border:1.5px solid #ffd45e;border-radius:12px;padding:14px 14px 12px}'+
 '#gs .hd{display:flex;justify-content:space-between;align-items:baseline;gap:10px}#gs h3{margin:0;font-size:17px;color:#ffe9a0}#gs .co{font-size:15px;color:#ffe9a0}#gs .sub{font-size:12px;color:#9fb0d6;margin:4px 0 6px}'+
 '#gs .it{display:grid;grid-template-columns:1fr auto;gap:1px 10px;align-items:center;padding:9px 0;border-top:1px solid rgba(255,255,255,.1)}#gs .nm{font-weight:700}#gs .ds{grid-column:1;font-size:12px;color:#aab6d8;line-height:1.45}'+
 '#gs .it button{grid-column:2;grid-row:1/3;min-width:86px;background:#2a2f55;color:#fff;border:1px solid #ffd45e;border-radius:9px;padding:10px 8px;font:700 13px system-ui,sans-serif}#gs .it.no button{opacity:.38}'+
 '#gs .ok{display:block;width:100%;margin-top:10px;background:#ffd45e;color:#1a1020;font:700 15px system-ui,sans-serif;padding:12px;border:0;border-radius:10px}';
 document.head.appendChild(c);
 b=document.createElement('button');b.id='gsb';b.setAttribute('aria-label','도깨비 상점 열기');b.innerHTML='<i>🏪</i>상점';document.body.appendChild(b);
 box=document.createElement('div');box.id='gs';document.body.appendChild(box);
 ['pointerdown','pointerup'].forEach(function(n){b.addEventListener(n,function(e){e.stopPropagation()});box.addEventListener(n,function(e){e.stopPropagation()})});
 b.addEventListener('click',function(){open_()});
 box.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('button');if(!t||RNOW()-openAt<250)return;if(t.dataset.k==='ok'){close_();return}cur_().buy(t.dataset.k);draw_()});
}
function draw_(){
 var p=cur_();if(!p){close_();return}
 box.innerHTML='<div class="bx"><div class="hd"><h3>도깨비 상점</h3><div class="co">코인 <b>'+p.coins()+'</b></div></div><div class="sub">'+p.sub()+'</div>'+
  p.goods().map(function(g){var no=g.no||p.coins()<g.p;return '<div class="it'+(no?' no':'')+'"><div class="nm">'+g.n+'</div><button data-k="'+g.k+'">'+(g.no||g.p+' 코인')+'</button><div class="ds">'+g.d+'</div></div>'}).join('')+
  '<button class="ok" data-k="ok">닫고 계속하기</button></div>';
}
function open_(){if(window.SHOPON||!can())return;ui();aim=false;hold=0;window.SHOPON=1;openAt=RNOW();draw_();box.classList.add('on')}
function close_(){if(!window.SHOPON)return;window.SHOPON=0;box.classList.remove('on');K={};jp=-1;ap=-1;jdx=jdy=adx=ady=0;hold=0;aim=false;pl.inv=Math.max(pl.inv,.6)}
window.GSHOP={reg:function(no,p){P[no]=p},open:open_,close:close_};
setInterval(function(){ui();b.classList.toggle('on',can()&&!window.SHOPON);if(window.SHOPON&&st!=='play')close_()},120);
addEventListener('keydown',function(e){
 if(window.SHOPON){e.stopImmediatePropagation();if((e.key==='Escape'||e.code==='KeyB')&&!e.repeat){e.preventDefault();close_()}return}
 if(e.code==='KeyB'&&!e.repeat&&can()){e.stopImmediatePropagation();open_()}
},true);
})();
