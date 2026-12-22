(function(){
"use strict";
// 구원의 마왕 설화 컷신 (게임 연결용). 순서·속도는 아래 타임라인만 고치면 됨.
// ================= 타임라인 (초) — 여기만 고치면 순서·속도가 바뀝니다 =================
var DUR=36.0;
// [이미지, 시작(T), 겹침시간(D), 전환(0디졸브 1균열 2소용돌이흡입 3흐림), 줌0, 줌1, 초점x0, y0, x1, y1, 회전, 줌감속]
var SC=[
 ['s1', 0.0,1.2,0, 1.00,1.16,.5,.46,.5,.46, 0,0],
 ['s2', 4.0,1.6,0, 1.00,1.24,.5,.30,.545,.30, 0,0],
 ['s3', 8.4,2.0,1, 1.24,1.02,.5,.18,.5,.36, 0,1],
 ['s4',12.2,.35,0, 1.00,1.12,.5,.5,.5,.5, 0,0],
 ['s5',16.0,2.2,2, 1.12,1.55,.5,.74,.5,.42, .45,0],
 ['s6',19.8,2.4,3, 1.00,1.35,.5,.62,.5,.64, 0,0]
];
var ORB=[.555,.30]; // s2 그림 속 붉은 구슬 위치(그림 좌표 0~1)
var ATM=[[0,.30,0,.9],[1,.20,1,.7],[1,.22,1,.8],[1,.14,0,1.0],[0,.34,0,1.0],[0,.30,0,.35]];
var BEATS=[19.9,20.95,22.1,23.4]; // 독자 시점 심장 박동
var DARK0=21.0,DARK1=24.6;       // 점점 어두워짐 → 완전 암전
// ============================================================================
var IMGS={s1:'img/kw_s1.jpg',s2:'img/kw_s2.jpg',s3:'img/kw_s3.jpg',s4:'img/kw_s4.jpg',s5:'img/kw_s5.jpg',s6:'img/kw_s6.jpg'};
var im={},loaded=0,total=0,ok=false;
// ---- 오버레이 DOM (게임 위에 얹는 전체화면 컷신 층) ----
var root=document.createElement('div');root.id='kwc';
root.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:4;background:#000;display:none;opacity:0;touch-action:none;-webkit-user-select:none;user-select:none;font-family:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif';
var sty=document.createElement('style');
sty.textContent='#kwc canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block;touch-action:none}#kwc .kb{position:absolute;top:calc(12px + env(safe-area-inset-top,0px));z-index:2;font-size:12px;line-height:1;color:#fff;opacity:.45;padding:8px 12px;border:1px solid rgba(255,255,255,.3);border-radius:8px;background:rgba(0,0,0,.25);cursor:pointer;display:none}#kwc .kb:hover{opacity:.9}#kwc .kp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;font-size:13px;color:#fff;opacity:.75;padding:8px 14px;border:1px solid rgba(255,255,255,.35);border-radius:8px;background:rgba(0,0,0,.5);display:none;pointer-events:none}#kwc .kr{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,255,255,.1);z-index:2;pointer-events:none}#kwc .kr i{display:block;height:100%;width:0;background:rgba(127,216,255,.7)}';
document.head.appendChild(sty);
var glc=document.createElement('canvas'),fxc=document.createElement('canvas'),uic=document.createElement('canvas');
fxc.style.mixBlendMode='screen';fxc.style.pointerEvents='none';uic.style.pointerEvents='none';glc.style.pointerEvents='none';
var skipEl=document.createElement('div'),muteEl=document.createElement('div'),psEl=document.createElement('div'),barEl=document.createElement('div'),barI=document.createElement('i');
skipEl.className='kb';skipEl.style.right='12px';skipEl.textContent='건너뛰기';skipEl.setAttribute('data-k','1');
muteEl.className='kb';muteEl.style.left='12px';muteEl.textContent='소리 켬';muteEl.setAttribute('data-k','1');
psEl.className='kp';psEl.textContent='일시정지 (화면을 누르면 계속)';barEl.className='kr';barEl.appendChild(barI);
[glc,fxc,uic,skipEl,muteEl,psEl,barEl].forEach(function(n){root.appendChild(n)});
document.body.appendChild(root);
var gl=null;try{gl=glc.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true})}catch(e){gl=null}
var fxx=fxc.getContext('2d'),cx=uic.getContext('2d');
var W=0,H=0,DPR=1,fbc=null;
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);W=Math.round(innerWidth*DPR);H=Math.round(innerHeight*DPR);[glc,fxc,uic].forEach(function(c){c.width=W;c.height=H});if(gl)gl.viewport(0,0,W,H)}
addEventListener('resize',function(){if(on)resize()});resize();
function cl(x,a,b){return x<a?a:x>b?b:x}
function lerp(a,b,t){return a+(b-a)*t}
function ease(t){t=cl(t,0,1);return t*t*(3-2*t)}
function easeOut(t){t=cl(t,0,1);return 1-Math.pow(1-t,3)}
function pr(t,a,b){return cl((t-a)/(b-a),0,1)}
function rnd(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function base(){return H>W?W*1.45:Math.min(W,H*1.6)}
var FF='px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

// ---------------- WebGL ----------------
var prog=null,U={},tex={};
var VS='#version 300 es\nin vec2 p;out vec2 vUv;void main(){vUv=vec2(p.x*.5+.5,1.-(p.y*.5+.5));gl_Position=vec4(p,0.,1.);}';
var FS=`#version 300 es
precision highp float;
in vec2 vUv;out vec4 o;
uniform sampler2D uA,uB;uniform vec4 uTA,uTB;uniform vec2 uRot,uRes,uCrack,uShift,uGhostOff;
uniform float uMix,uMode,uTime,uChroma,uZB,uBlur,uTwirl,uSuck,uGlitch,uDark,uVig,uGrain,uBloom,uPulse,uGhost;
uniform vec4 uShock,uFlash;
float hash(float n){return fract(sin(n)*43758.5453);}
vec2 hash2(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453);}
float hash21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 sImg(sampler2D t,vec4 T,float rot,vec2 uv,float lod){
 vec2 pp=(uv-.5)*uRes;float c=cos(rot),s=sin(rot);pp=vec2(c*pp.x-s*pp.y,s*pp.x+c*pp.y);
 return textureLod(t,T.xy+pp*T.zw,lod).rgb;}
float gm;
vec3 comp(vec2 uv,float lod){
 if(gm>.999)return sImg(uB,uTB,uRot.y,uv,lod);
 if(gm<.001)return sImg(uA,uTA,uRot.x,uv,lod);
 return mix(sImg(uA,uTA,uRot.x,uv,lod),sImg(uB,uTB,uRot.y,uv,lod),gm);}
void main(){
 float asp=uRes.x/uRes.y;vec2 uv=vUv+uShift;
 // 글리치: 가로 띠가 밀림
 if(uGlitch>0.){float band=floor(uv.y*34.+floor(uTime*26.));float h=hash(band);if(h>1.-uGlitch*.55)uv.x+=(hash(band+7.)-.5)*.16*uGlitch;}
 // 충격파
 {vec2 dd=uv-uShock.xy;dd.x*=asp;float sr=length(dd);float w=exp(-pow((sr-uShock.z)*7.,2.));vec2 dn=dd/(sr+1e-4);uv+=vec2(dn.x/asp,dn.y)*w*uShock.w;}
 // 소용돌이 흡입
 if(uTwirl!=0.||uSuck!=0.){vec2 tc=vec2(.5,.46);vec2 q=uv-tc;q.x*=asp;float tr=length(q);float an=uTwirl*exp(-tr*2.0);float c=cos(an),s=sin(an);q=vec2(c*q.x-s*q.y,s*q.x+c*q.y);q*=1.-uSuck*exp(-tr*1.5);uv=tc+vec2(q.x/asp,q.y);}
 uv=.5+(uv-.5)/(1.+uPulse);
 // 전환 마스크
 float m=0.;vec3 glow=vec3(0.);float lodX=0.;
 if(uMode<.5||(uMode>1.5&&uMode<2.5))m=smoothstep(0.,1.,uMix);
 else if(uMode>2.5){m=smoothstep(0.,1.,uMix);lodX=sin(3.14159*uMix)*3.6;}
 else{
  vec2 g=uv-uCrack;g.x*=asp;vec2 P=g*6.5;vec2 ip=floor(P),fp=fract(P);float F1=9.,F2=9.;vec2 cid=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 n=vec2(float(i),float(j));vec2 pt=hash2(ip+n);vec2 dv=n+pt-fp;float d=dot(dv,dv);if(d<F1){F2=F1;F1=d;cid=ip+n;}else if(d<F2){F2=d;}}
  float edge=sqrt(F2)-sqrt(F1);float thr=length(g)*.95+hash21(cid)*.4;float front=uMix*2.2-thr;
  m=smoothstep(0.,.05,front);float line=1.-smoothstep(0.,.07,edge);
  float ahead=smoothstep(-.8,0.,front);
  glow=vec3(1.,.22,.12)*line*ahead*(1.-smoothstep(0.,.3,front))*2.4;
  glow+=vec3(1.,.92,.75)*line*smoothstep(-.06,.02,front)*(1.-smoothstep(.02,.22,front))*3.;
 }
 gm=m;float lod=uBlur*6.+lodX;
 vec2 dir=uv-.5;vec3 col;
 if(uZB>.001){vec3 acc=vec3(0.);for(int k=0;k<9;k++){vec2 u2=mix(uv,vec2(.5),uZB*float(k)/9.);acc+=comp(u2,lod);}col=acc/9.;}
 else if(uChroma>.0004){col=vec3(comp(uv+dir*uChroma,lod).r,comp(uv,lod).g,comp(uv-dir*uChroma,lod).b);}
 else col=comp(uv,lod);
 if(uGhost>.001)col=mix(col,comp(uv+uGhostOff,lod+.6),uGhost);
 // 번지는 빛
 vec3 bl=comp(uv,5.0);col+=max(bl-.28,0.)*uBloom*1.7+glow;
 col=mix(col,uFlash.rgb,uFlash.a);
 float r=length((vUv-.5)*vec2(asp,1.));col*=1.-smoothstep(.32,.98,r*1.18)*uVig;
 col+=(hash21(vUv*uRes+fract(uTime)*91.)-.5)*uGrain;
 col*=1.-uDark;
 col=pow(max(col,0.),vec3(1.05));
 o=vec4(col,1.);
}`;
function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.log('SHADER',gl.getShaderInfoLog(s));return s}
function initGL(){
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);
 if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){console.log('LINK',gl.getProgramInfoLog(prog));return false}
 gl.useProgram(prog);
 var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 var loc=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 var n=gl.getProgramParameter(prog,gl.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var nm=gl.getActiveUniform(prog,i).name;U[nm]=gl.getUniformLocation(prog,nm)}
 for(var k in im){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im[k]);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);tex[k]=t}
 return true}
function u1(n,v){if(U[n]!=null)gl.uniform1f(U[n],v)}
function u2(n,a,b){if(U[n]!=null)gl.uniform2f(U[n],a,b)}
function u4(n,a,b,c,d){if(U[n]!=null)gl.uniform4f(U[n],a,b,c,d)}

// ---------------- 장면 변환(줌·이동) ----------------
function sceneIdx(t){var c=0;for(var i=0;i<SC.length;i++)if(t>=SC[i][1])c=i;return c}
function xform(i,t){ // 화면 → 그림 좌표 변환 값
 var s=SC[i],img=im[s[0]],nx=SC[i+1],end=nx?nx[1]+nx[2]:s[1]+8,tt=cl((t-s[1])/(end-s[1]),0,1),e=s[11]?easeOut(tt):ease(tt);
 var z=lerp(s[4],s[5],e)*(1+.004*Math.sin(t*.9));
 var sc=Math.max(W/img.width,H/img.height)*z,fx=lerp(s[6],s[8],e)+Math.sin(t*.55)*.002,fy=lerp(s[7],s[9],e)+Math.cos(t*.43)*.002;
 var hx=(W/2)/(img.width*sc),hy=(H/2)/(img.height*sc);
 if(!s[10]){fx=cl(fx,hx,1-hx);fy=cl(fy,hy,1-hy)}
 return{x:fx,y:fy,zx:1/(img.width*sc),zy:1/(img.height*sc),rot:s[10]*e,sc:sc,img:img}}
function toScreen(i,t,u,v){var X=xform(i,t);return[W/2+(u-X.x)/X.zx,H/2+(v-X.y)/X.zy]}

// ---------------- 연출 곡선 ----------------
function decay(t,t0,len,pw){return(t<t0||t>t0+len)?0:Math.pow(1-(t-t0)/len,pw||2)}
function pulse(t){var v=0;BEATS.forEach(function(b){if(t>b)v+=Math.exp(-(t-b)*5.5)});return Math.min(1,v)}
function curves(t){
 var C={};
 var sh=decay(t,9.55,.9,2)*.022+decay(t,12.2,.8,2)*.03+decay(t,16.0,.7,1)*.012+pr(t,8.0,9.5)*(t<9.55?1:0)*.0035;
 C.shift=[Math.sin(t*93)*sh,Math.cos(t*77)*sh*.8];
 C.chroma=.0012+decay(t,9.55,.9,2)*.012+decay(t,12.2,.8,2)*.016+decay(t,16.0,.9,1)*.01+pr(t,19.8,23)*.003;
 C.zb=decay(t,9.55,.55,2)*.4+decay(t,12.2,.4,2)*.34+decay(t,4.0,1.5,1)*.06*Math.sin(Math.PI*pr(t,4.0,5.5));
 C.shock=[.5,.42,easeOut(pr(t,9.55,10.65))*1.0,decay(t,9.55,1.1,2)*.045];
 var s2=decay(t,12.2,.95,2)*.04;if(s2>0)C.shock=[.38,.58,easeOut(pr(t,12.2,13.0))*.9,s2];
 var ang=0,suck=0;if(t>=16.0&&t<19.6){var p=pr(t,16.0,18.2);ang=Math.sin(Math.PI*Math.min(1,p*1.05))*9;suck=Math.sin(Math.PI*Math.min(1,p*1.05))*.55;ang*= (t<18.2?1:0)}
 C.twirl=ang;C.suck=suck;
 C.glitch=(t>=15.55&&t<16.5)?(1-pr(t,15.9,16.5))*Math.min(1,pr(t,15.55,15.75)+.3):0;
 C.blur=0;var pov=pr(t,DARK0-1.6,DARK1);
 if(t>=SC[5][1])C.blur=ease(pr(t,20.9,24.0))*(.82+.1*Math.sin(t*2.2))+pulse(t)*.05;
 C.ghost=t>=SC[5][1]+.8?ease(pr(t,21.2,23.6))*.4:0;C.ghostOff=[Math.sin(t*1.3)*.012*ease(pr(t,21.2,23.8)),Math.cos(t*1.1)*.006];
 C.pulse=pulse(t)*.012;
 C.vig=Math.min(1,.55+pov*.5+pulse(t)*.1);
 C.bloom=.28+pulse(t)*.14+decay(t,9.55,1.4,1)*.5+decay(t,12.2,.8,1)*.4+Math.sin(t*2.7)*.03;
 var dk=0;if(t>=DARK0)dk=Math.pow(pr(t,DARK0,DARK1),1.5);if(t<1.2)dk=Math.max(dk,1-ease(t/1.2));C.dark=dk;
 var fl=[0,0,0,0];
 var f1=decay(t,9.55,1.1,2)*.95,f2=decay(t,12.2,.5,2),f3=decay(t,16.0,.6,2)*.45;
 if(f1>fl[3]){fl=[1,1,1,f1]}if(f2>fl[3]){fl=[1,1,1,f2]}if(f3>fl[3]){fl=[1,.12,.18,f3]}
 var rb=ease(pr(t,8.0,9.5))*.26*(t<9.6?1:0);if(rb>fl[3])fl=[1,.15,.2,rb]; // 변신 직전 붉은 빛
 C.flash=fl;return C}

// ---------------- 안개·입자 (2D) ----------------
function mk(){var c=document.createElement('canvas');return c}
function mkFog(r,g,b){var S=256,c=mk();c.width=c.height=S;var x=c.getContext('2d'),d=x.createImageData(S,S);
 var gr=[8,16,32].map(function(n){var a=[];for(var i=0;i<n*n;i++)a.push(Math.random());return{n:n,a:a}});
 function sp(g,u,v){var n=g.n,fx=u*n,fy=v*n,x0=Math.floor(fx)%n,y0=Math.floor(fy)%n,x1=(x0+1)%n,y1=(y0+1)%n,tx=fx-Math.floor(fx),ty=fy-Math.floor(fy);tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);var a=g.a;return lerp(lerp(a[y0*n+x0],a[y0*n+x1],tx),lerp(a[y1*n+x0],a[y1*n+x1],tx),ty)}
 for(var j=0;j<S;j++)for(var i=0;i<S;i++){var v=sp(gr[0],i/S,j/S)*.55+sp(gr[1],i/S,j/S)*.3+sp(gr[2],i/S,j/S)*.15;v=cl((v-.3)*1.9,0,1);var p=(j*S+i)*4;d.data[p]=r;d.data[p+1]=g;d.data[p+2]=b;d.data[p+3]=Math.round(v*255)}
 x.putImageData(d,0,0);return c}
var FOG=[mkFog(255,70,80),mkFog(170,190,230)];
function mkDot(r,g,b){var c=mk();c.width=c.height=64;var x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba('+r+','+g+','+b+',1)');gr.addColorStop(.35,'rgba('+r+','+g+','+b+',.35)');gr.addColorStop(1,'rgba('+r+','+g+','+b+',0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return c}
var DOT=[mkDot(255,140,70),mkDot(205,215,235),mkDot(255,60,70)];
function fxLayer(t,cur,mix){
 fxx.setTransform(1,0,0,1,0,0);fxx.clearRect(0,0,W,H);
 var w=[0,0,0,0,0,0];if(cur>0){w[cur]=ease(mix);w[cur-1]=1-ease(mix)}else w[0]=1;
 var fogAmt=[0,0],partA=[0,0];for(var j=0;j<6;j++){if(w[j]<=0)continue;var c=ATM[j];fogAmt[c[0]]+=c[1]*w[j];partA[c[2]]+=c[3]*w[j]}
 var pv=1-pr(t,DARK0-.5,DARK1)*.85;
 for(var f=0;f<2;f++){if(fogAmt[f]<=.005)continue;for(var L=0;L<2;L++){var sz=Math.max(W,H)*(L?1.1:1.7),ox=-(t*(L?14:6)*DPR)%sz,oy=((t*(L?3:1.5))*DPR)%sz*(L?-1:1);
  fxx.save();fxx.globalAlpha=fogAmt[f]*(L?.5:.8)*pv;for(var x=ox-sz;x<W;x+=sz)for(var y=oy-sz;y<H;y+=sz)fxx.drawImage(FOG[f],x,y,sz,sz);fxx.restore()}}
 for(var p=0;p<2;p++){if(partA[p]<=.01)continue;var N=Math.round(70*Math.min(1,partA[p]));fxx.save();
  for(var n=0;n<N;n++){var r0=rnd(n+p*500),r1=rnd(n*3.1+7),r2=rnd(n*5.7+2),sp=.012+r2*.03,px=(r0+Math.sin(t*.4+n)*.02+t*sp*(p?.4:-.2)*3)%1,py=1-((r1+t*sp*(p?.7:1.4))%1);if(px<0)px+=1;
   var rs=(p?3:3.5+r2*6)*DPR*(1+r2),tw=.55+.45*Math.sin(t*(2+r2*4)+n);fxx.globalAlpha=Math.min(1,partA[p])*tw*(p?.55:.8)*pv;fxx.drawImage(DOT[p],px*W-rs,py*H-rs,rs*2,rs*2)}
  fxx.restore()}
 // 구슬에 힘이 모임 (변신 준비)
 if(t>=4.6&&t<10.4){var o=toScreen(1,t,ORB[0],ORB[1]);var ps=ease(pr(t,4.6,8.4)),fade=1-ease(pr(t,9.5,10.4));
  var R=Math.min(W,H)*(.05+.22*ps)*(1+.08*Math.sin(t*9));
  fxx.save();var g=fxx.createRadialGradient(o[0],o[1],0,o[0],o[1],R);g.addColorStop(0,'rgba(255,170,150,'+(.85*fade)+')');g.addColorStop(.25,'rgba(255,50,60,'+(.5*fade)+')');g.addColorStop(1,'rgba(255,30,40,0)');fxx.fillStyle=g;fxx.fillRect(o[0]-R,o[1]-R,R*2,R*2);
  var NP=Math.round(10+60*ps);for(var n=0;n<NP;n++){var cyc=((t*.55+rnd(n)*3)%1),ang=rnd(n+9)*6.28+t*(1.6+rnd(n+3))*(n%2?1:-1)+cyc*3,rad=(1-cyc)*Math.min(W,H)*(.12+.5*rnd(n+5))*(.5+ps),a=Math.sin(Math.PI*cyc)*ps*fade;
   var x=o[0]+Math.cos(ang)*rad,y=o[1]+Math.sin(ang)*rad*.8,rs=(4+rnd(n+1)*7)*DPR;fxx.globalAlpha=a;fxx.drawImage(DOT[2],x-rs,y-rs,rs*2,rs*2)}
  fxx.restore()}
}

// ---------------- 시스템 창 / 대사 (ui 캔버스) ----------------
function chamfer(c,x,y,w,h,a,b,d,e){c.beginPath();c.moveTo(x+a,y);c.lineTo(x+w-b,y);c.lineTo(x+w,y+b);c.lineTo(x+w,y+h-d);c.lineTo(x+w-d,y+h);c.lineTo(x+e,y+h);c.lineTo(x,y+h-e);c.lineTo(x,y+a);c.closePath()}
function sysWin(t,t0,t1,lines,opt){
 opt=opt||{};if(t<t0||t>t1+.1)return;
 var op=easeOut(pr(t,t0,t0+.45)),cs=1-ease(pr(t,t1-.4,t1));var a=Math.min(op,cs);if(a<=0)return;
 var fl=op<1?(.65+.35*Math.sin(t*95+rnd(t0)*9)):1;
 var fs=Math.round(base()*(opt.size||.05));
 cx.save();cx.font='700 '+fs+FF;
 var lw=0;lines.forEach(function(l){lw=Math.max(lw,cx.measureText(l).width)});
 var padX=fs*1.5,padY=fs*.85,w=lw+padX*2+fs*.6,h=lines.length*fs*1.38+padY*2+fs*.25,maxw=W*.86;
 if(w>maxw){fs=Math.floor(fs*maxw/w);cx.font='700 '+fs+FF;lw=0;lines.forEach(function(l){lw=Math.max(lw,cx.measureText(l).width)});padX=fs*1.5;padY=fs*.85;w=lw+padX*2+fs*.6;h=lines.length*fs*1.38+padY*2+fs*.25}
 var x=(opt.x==null?.5:opt.x)*W-w/2,y=(opt.y==null?.5:opt.y)*H-h/2,sy=lerp(.06,1,op);
 cx.translate(W/2,y+h/2);cx.scale(1,Math.max(.02,sy));cx.translate(-W/2,-(y+h/2));
 cx.globalAlpha=a*fl;
 var cA=fs*.3,cB=fs*.3,cD=fs*.6,cE=fs*.3;
 cx.shadowColor='rgba(70,170,255,.95)';cx.shadowBlur=fs*1.1;chamfer(cx,x,y,w,h,cA,cB,cD,cE);cx.fillStyle='rgba(30,90,230,.9)';cx.fill();cx.shadowBlur=0;
 var g=cx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#3a78ff');g.addColorStop(.5,'#2160ee');g.addColorStop(1,'#1546cf');
 chamfer(cx,x,y,w,h,cA,cB,cD,cE);cx.fillStyle=g;cx.fill();
 cx.save();chamfer(cx,x,y,w,h,cA,cB,cD,cE);cx.clip();
 cx.fillStyle='rgba(255,255,255,.07)';for(var i=0;i<4;i++){var bx0=x+w*(.08+i*.26);cx.beginPath();cx.moveTo(bx0,y);cx.lineTo(bx0+w*.1,y);cx.lineTo(bx0-w*.12,y+h);cx.lineTo(bx0-w*.22,y+h);cx.closePath();cx.fill()}
 var g2=cx.createLinearGradient(0,y,0,y+h*.5);g2.addColorStop(0,'rgba(255,255,255,.14)');g2.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=g2;cx.fillRect(x,y,w,h*.5);cx.restore();
 cx.lineWidth=Math.max(1.5,fs*.05);cx.strokeStyle='rgba(150,235,255,.95)';chamfer(cx,x+fs*.17,y+fs*.17,w-fs*.34,h-fs*.34,cA*.8,cB*.8,cD*.8,cE*.8);cx.stroke();
 cx.lineWidth=Math.max(1,fs*.03);cx.strokeStyle='rgba(120,215,255,.75)';chamfer(cx,x+fs*.05,y+fs*.05,w-fs*.1,h-fs*.1,cA,cB,cD,cE);cx.stroke();
 cx.strokeStyle='rgba(120,215,255,.55)';chamfer(cx,x-fs*.1,y-fs*.1,w+fs*.2,h+fs*.2,cA+fs*.1,cB+fs*.1,cD+fs*.1,cE+fs*.1);cx.stroke();
 cx.fillStyle='#2f7dff';cx.fillRect(x-fs*.2,y+h*.15,fs*.2,fs*.5);cx.fillRect(x-fs*.2,y+h*.62,fs*.2,fs*.28);cx.fillRect(x+w,y+h*.1,fs*.2,fs*.5);cx.fillRect(x+w,y+h*.58,fs*.2,fs*.34);
 cx.fillStyle='rgba(120,240,230,.55)';[.62,.7,.78].forEach(function(p,i){cx.fillRect(x+w*p,y+h-fs*.12,fs*(.3+.14*i),fs*.2)});
 cx.fillStyle='rgba(170,240,255,.8)';cx.fillRect(x+fs*.52,y+h*.22,Math.max(1.5,fs*.045),h*.56);cx.beginPath();cx.arc(x+fs*.545,y+h*.5,fs*.07,0,6.3);cx.fill();
 var ic=fs*.34,ix=x+w-fs*1.5-ic*2.2,iy=y+fs*.36;cx.strokeStyle='rgba(255,255,255,.9)';cx.lineWidth=Math.max(1,fs*.04);
 for(var q=0;q<3;q++){var qx=ix+q*ic*1.12;cx.strokeRect(qx,iy,ic,ic*.9);cx.beginPath();
  if(q==0){cx.moveTo(qx+ic*.22,iy+ic*.45);cx.lineTo(qx+ic*.78,iy+ic*.45)}else if(q==1){cx.rect(qx+ic*.25,iy+ic*.2,ic*.5,ic*.5)}else{cx.moveTo(qx+ic*.25,iy+ic*.2);cx.lineTo(qx+ic*.75,iy+ic*.7);cx.moveTo(qx+ic*.75,iy+ic*.2);cx.lineTo(qx+ic*.25,iy+ic*.7)}cx.stroke()}
 cx.textAlign='center';cx.textBaseline='middle';cx.shadowColor='rgba(170,230,255,.9)';cx.shadowBlur=fs*.28;cx.fillStyle='#ffffff';
 lines.forEach(function(l,i){cx.fillText(l,x+w/2,y+padY+fs*.12+fs*1.38*(i+.5))});
 cx.restore()}
function subtitle(t,t0,t1,text,opt){
 opt=opt||{};if(t<t0||t>t1)return;var a=Math.min(pr(t,t0,t0+.5),1-pr(t,t1-.5,t1));
 var fs=Math.round(base()*(opt.size||.048));cx.save();cx.font='600 '+fs+FF;var tw=cx.measureText(text).width;if(tw>W*.9){fs=Math.floor(fs*W*.9/tw);cx.font='600 '+fs+FF}
 cx.globalAlpha=a;cx.textAlign='center';cx.textBaseline='middle';cx.shadowColor='rgba(0,0,0,.95)';cx.shadowBlur=fs*.5;cx.lineWidth=fs*.14;cx.strokeStyle='rgba(0,0,0,.8)';
 var y=(opt.y||.87)*H;cx.strokeText(text,W/2,y);cx.fillStyle=opt.color||'#fff';cx.fillText(text,W/2,y);cx.restore()}
var TEXT='나도 당신들과 결말을 보고 싶다',TYPE_T0=25.0,TYPE_DT=.17,TYPE_END=29.0;
function wistful(t){ // 암전 속에서 한 글자씩 타이핑되듯 떠오르는 흰 글씨
 if(t<TYPE_T0-.3||t>TYPE_END)return;
 var out=1-ease(pr(t,TYPE_END-.9,TYPE_END));
 var fs=Math.round(base()*.05);cx.save();cx.font='300 '+fs+FF;
 if('letterSpacing' in cx)cx.letterSpacing=(fs*.08)+'px';
 var tw=cx.measureText(TEXT).width;
 if(tw>W*.88){fs=Math.floor(fs*W*.88/tw);cx.font='300 '+fs+FF;if('letterSpacing' in cx)cx.letterSpacing=(fs*.08)+'px';tw=cx.measureText(TEXT).width}
 cx.textAlign='left';cx.textBaseline='middle';var x0=(W-tw)/2,y=H*.45,shown=0;
 for(var i=0;i<TEXT.length;i++){var ct=TYPE_T0+i*TYPE_DT,age=t-ct;if(age<=0)break;shown=i+1;
  var a=ease(age/.55),xi=cx.measureText(TEXT.slice(0,i)).width,bl=fs*(1.1-.95*a)+fs*.4*(1-out),yy=y+(1-a)*fs*.28;
  cx.shadowColor='rgba(255,255,255,.75)';cx.shadowBlur=bl;cx.fillStyle='#f2f2f8';
  cx.globalAlpha=a*out*.92;cx.fillText(TEXT[i],x0+xi,yy);cx.globalAlpha=a*out*.3;cx.shadowBlur=bl*2.4;cx.fillText(TEXT[i],x0+xi,yy)}
 var lastT=TYPE_T0+(TEXT.length-1)*TYPE_DT; // 깜빡이는 커서
 if(t<lastT+1.4){var on=Math.sin(t*7)>-.2?1:0,cxp=x0+cx.measureText(TEXT.slice(0,shown)).width;
  cx.shadowColor='rgba(255,255,255,.8)';cx.shadowBlur=fs*.6;cx.globalAlpha=.6*on*out*(1-ease(pr(t,lastT+.7,lastT+1.4)));cx.fillRect(cxp+fs*.04,y-fs*.55,Math.max(2,fs*.05),fs*1.1)}
 cx.restore()}

// ---------------- 한 프레임 ----------------
function render(t){
 t=cl(t,0,DUR);if(!gl||!prog)return;
 var ci=sceneIdx(t),S=SC[ci],mix=ci==0?1:cl((t-S[1])/S[2],0,1),C=curves(t);
 var tb=xform(ci,t),ta=ci>0?xform(ci-1,t):tb;
 gl.useProgram(prog);gl.viewport(0,0,W,H);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[SC[ci>0?ci-1:0][0]]);gl.uniform1i(U.uA,0);
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[S[0]]);gl.uniform1i(U.uB,1);
 u4('uTA',ta.x,ta.y,ta.zx,ta.zy);u4('uTB',tb.x,tb.y,tb.zx,tb.zy);u2('uRot',ta.rot,tb.rot);u2('uRes',W,H);
 var cs=toScreen(1,Math.min(t,9.0),ORB[0],ORB[1]);u2('uCrack',cs[0]/W,cs[1]/H);
 u1('uMix',mix);u1('uMode',ci==0?0:S[3]);u1('uTime',t);u1('uChroma',C.chroma);u1('uZB',C.zb);u1('uBlur',C.blur);u1('uTwirl',C.twirl);u1('uSuck',C.suck);
 u1('uGlitch',C.glitch);u1('uDark',C.dark);u1('uVig',C.vig);u1('uGrain',.06);u1('uBloom',C.bloom);u1('uPulse',C.pulse);u1('uGhost',C.ghost);
 u2('uShift',C.shift[0],C.shift[1]);u2('uGhostOff',C.ghostOff[0],C.ghostOff[1]);u4('uShock',C.shock[0],C.shock[1],C.shock[2],C.shock[3]);u4('uFlash',C.flash[0],C.flash[1],C.flash[2],C.flash[3]);
 gl.drawArrays(gl.TRIANGLES,0,3);
 fxLayer(t,ci,mix);
 cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,W,H);
 sysWin(t,1.8,4.4,['[남은 공략 시간은 10분입니다.]'],{y:.80});
 subtitle(t,5.4,7.6,'…마왕이 되겠다.',{color:'#ffecec'});
 subtitle(t,13.4,15.4,'정말 멋진 이야기잖아, 안 그래?');
 sysWin(t,17.2,19.9,['[당신은 시나리오에 실패했습니다.]'],{y:.16});
 sysWin(t,18.6,20.7,['[당신은 시나리오에서','추방되었습니다.]'],{y:.84});
 wistful(t);
 sysWin(t,29.0,31.6,['[누군가가 열 번째 메인 시나리오를','클리어하였습니다.]'],{y:.5});
 sysWin(t,32.2,35.4,['[당신의 수식언은','\'구원의 마왕\'입니다.]'],{y:.5,size:.058});
 barI.style.width=(t/DUR*100)+'%'}
// ---------------- 합성 사운드 (리버브·컴프레서·악기별 레이어) ----------------
var AC=null,MG=null,base0=0,muted=false;
function initAudio(){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){AC=null}}
function buildAudio(ctx,base,live){
 function T(t){return base+t}
 var sr=ctx.sampleRate;
 var NB=ctx.createBuffer(1,sr*2,sr),nd=NB.getChannelData(0);for(var i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 var master=ctx.createGain();master.gain.value=(live&&muted)?0:.9;if(live)MG=master;
 var comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.knee.value=14;comp.ratio.value=5;comp.attack.value=.006;comp.release.value=.3;
 master.connect(comp);comp.connect(ctx.destination);
 var worldLP=ctx.createBiquadFilter();worldLP.type='lowpass';worldLP.frequency.value=20000;worldLP.Q.value=.5;
 var world=ctx.createGain();world.connect(worldLP);worldLP.connect(master);
 var uiB=ctx.createGain();uiB.connect(master);
 // 공간감: 어두운 홀 리버브
 var len=Math.floor(sr*3.4),ir=ctx.createBuffer(2,len,sr);
 for(var c=0;c<2;c++){var d=ir.getChannelData(c),y=0;for(var i=0;i<len;i++){var k=i/len,x=(Math.random()*2-1)*Math.pow(1-k,3);y+=(x-y)*(.8-.74*k);d[i]=y}}
 var conv=ctx.createConvolver();conv.buffer=ir;var revG=ctx.createGain();revG.gain.value=.75;conv.connect(revG);revG.connect(master);
 function route(g,o){o=o||{};var node=g;if(o.pan){var p=ctx.createStereoPanner();p.pan.value=o.pan;g.connect(p);node=p}
  node.connect(o.bus=='ui'?uiB:world);if(o.send){var sg=ctx.createGain();sg.gain.value=o.send;node.connect(sg);sg.connect(conv)}}
 function tone(t0,type,f0,f1,dur,vol,o){o=o||{};var os=ctx.createOscillator(),g=ctx.createGain();os.type=type;os.frequency.setValueAtTime(f0,T(t0));
  if(f1!=f0)os.frequency.exponentialRampToValueAtTime(Math.max(1,f1),T(t0+dur));
  var att=o.att==null?Math.min(.015,dur*.3):o.att;g.gain.setValueAtTime(.0001,T(t0));g.gain.exponentialRampToValueAtTime(vol,T(t0+att));g.gain.exponentialRampToValueAtTime(.0001,T(t0+dur));
  var n=os;if(o.lp){var f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;os.connect(f);n=f}n.connect(g);route(g,o);os.start(T(t0));os.stop(T(t0+dur+.05))}
 function nz(t0,dur,vol,ft,f0,f1,q,o){o=o||{};var sc=ctx.createBufferSource();sc.buffer=NB;sc.loop=true;var f=ctx.createBiquadFilter();f.type=ft;f.Q.value=q||1;
  f.frequency.setValueAtTime(f0,T(t0));f.frequency.exponentialRampToValueAtTime(Math.max(10,f1),T(t0+dur));
  var g=ctx.createGain(),att=o.att==null?Math.min(.03,dur*.2):o.att;g.gain.setValueAtTime(.0001,T(t0));g.gain.exponentialRampToValueAtTime(vol,T(t0+att));g.gain.exponentialRampToValueAtTime(.0001,T(t0+dur));
  sc.connect(f);f.connect(g);route(g,o);sc.start(T(t0),Math.random());sc.stop(T(t0+dur+.05))}
 function pad(pts,freqs,o){o=o||{};var g=ctx.createGain();g.gain.setValueAtTime(.0001,T(pts[0][0]));pts.forEach(function(p,i){if(i)g.gain.linearRampToValueAtTime(Math.max(.0001,p[1]),T(p[0]))});
  var lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.lp||260;lp.Q.value=.6;
  var lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.09;lg.gain.value=(o.lp||260)*.35;lfo.connect(lg);lg.connect(lp.frequency);
  var a0=pts[0][0],a1=pts[pts.length-1][0];lfo.start(T(a0));lfo.stop(T(a1)+.2);
  freqs.forEach(function(f,i){[-7,0,6].forEach(function(dt){var os=ctx.createOscillator();os.type=i%2?'sine':'triangle';os.frequency.value=f;os.detune.value=dt;var og=ctx.createGain();og.gain.value=.17;os.connect(og);og.connect(lp);os.start(T(a0));os.stop(T(a1)+.2)})});
  lp.connect(g);route(g,o)}
 function bell(t0,f,vol,dur){var o={att:.004,send:.65,bus:'ui'};tone(t0,'sine',f,f,dur,vol,o);tone(t0,'sine',f*2.76,f*2.76,dur*.25,vol*.3,o);tone(t0,'sine',f*5.4,f*5.4,dur*.1,vol*.12,o)}
 function ping(t0){bell(t0,1568,.07,.7);bell(t0+.06,2349,.045,.5);nz(t0,.25,.02,'highpass',3000,9000,.8,{bus:'ui',att:.1});tone(t0,'sine',190,95,.14,.06,{bus:'ui',lp:400})}
 function heart(t0,v){tone(t0,'sine',74,40,.32,v,{lp:190,att:.012,send:.25});nz(t0,.09,v*.5,'lowpass',220,80,1,{att:.006});
  tone(t0+.2,'sine',62,36,.26,v*.7,{lp:170,att:.012,send:.25});nz(t0+.2,.07,v*.3,'lowpass',190,70,1,{att:.006})}
 // ---- 1. 마왕성: 낮은 울림 + 바람 ----
 pad([[0,0],[2.5,.10],[8.0,.16],[9.45,.22],[9.55,.015],[10.6,.12],[12.15,.12],[12.2,.005],[12.9,.08],[15.5,.12],[16.0,.18],[19.8,.17],[24.0,.04],[24.8,.01]],[55,82.4,110,164.8],{lp:240,send:.35});
 pad([[15.8,0],[17.2,.05],[19.8,.05],[22,0]],[58.3,116.6],{lp:200,send:.3}); // 불협(소용돌이)
 nz(0.2,4.4,.07,'bandpass',320,480,.7,{att:1.6,send:.45,pan:-.3});nz(1.0,4.0,.05,'bandpass',500,380,.8,{att:1.4,send:.45,pan:.4});
 ping(1.8);
 // ---- 2~3. 구슬에 힘이 모임 → 균열 → 변신 ----
 tone(5.4,'sine',110,520,4.0,.10,{att:2.2,send:.5,lp:2000});tone(5.6,'triangle',55,260,3.8,.07,{att:2.2,lp:800});
 nz(5.8,3.6,.07,'bandpass',900,7000,5,{att:3.0,send:.5});nz(6.0,3.4,.11,'lowpass',90,140,1,{att:3.0});
 for(var k=0;k<12;k++){var tk=8.0+Math.pow(k/11,1.5)*1.4;nz(tk,.06,.10+.035*Math.min(k,8),'bandpass',2200+Math.random()*3600,1500+Math.random()*2000,7,{att:.004,pan:(Math.random()*2-1)*.6,send:.3})}
 tone(8.3,'sawtooth',70,50,1.1,.04,{lp:260,att:.4});
 tone(9.5,'sine',74,26,1.8,.62,{att:.006,send:.25});nz(9.5,1.4,.44,'lowpass',3500,90,.8,{att:.004,send:.6});nz(9.5,.13,.36,'highpass',1800,9000,.7,{att:.002});
 [55,82.4,110,164.8,220].forEach(function(f){tone(9.52,'triangle',f,f*.99,2.8,.085,{lp:600,att:.03,send:.55})});
 nz(9.75,1.1,.20,'bandpass',300,2200,1.2,{att:.35,pan:-.45,send:.75});nz(9.9,1.2,.20,'bandpass',2200,350,1.2,{att:.25,pan:.45,send:.75});bell(9.6,880,.05,3.2);
 // ---- 4. 칼 ----
 nz(12.08,.14,.16,'bandpass',1200,4800,1.5,{att:.06});
 nz(12.2,.1,.42,'highpass',2000,9000,.7,{att:.001});tone(12.2,'sine',85,30,.8,.58,{att:.004,send:.2});nz(12.2,.55,.2,'lowpass',1800,160,.9,{att:.003,send:.4});
 tone(12.2,'sine',2470,2470,1.0,.05,{att:.002,send:.6,bus:'ui'});tone(12.2,'sine',3710,3710,.7,.03,{att:.002,send:.6,bus:'ui'});
 // ---- 5. 시나리오 실패: 글리치 → 소용돌이 ----
 for(var g=0;g<14;g++){var tg=15.55+g*.048;tone(tg,'square',150+Math.random()*1500,100+Math.random()*900,.04,.03,{lp:3000,att:.002});nz(tg,.03,.06,'bandpass',800+Math.random()*4000,600+Math.random()*3000,4,{att:.001,pan:Math.random()*2-1})}
 tone(15.9,'sawtooth',400,40,.55,.05,{lp:900,att:.02});
 nz(16.0,4.4,.30,'bandpass',2600,140,1.6,{att:1.0,send:.6,pan:-.55});nz(16.25,4.2,.26,'bandpass',2200,120,1.6,{att:1.0,send:.6,pan:.55});
 tone(16.0,'sine',90,32,4.2,.28,{att:.6});tone(16.0,'sine',900,120,3.8,.05,{att:.5,pan:.5,send:.6});
 ping(17.2);ping(18.6);
 // ---- 6. 독자 시점: 점점 먹먹해짐 + 이명 + 심장 박동 ----
 worldLP.frequency.setValueAtTime(20000,T(20.2));worldLP.frequency.exponentialRampToValueAtTime(420,T(23.8));
 tone(20.8,'sine',3900,3900,4.3,.011,{att:2.8,bus:'ui'});tone(20.8,'sine',4260,4260,4.3,.007,{att:2.8,bus:'ui'});
 BEATS.forEach(function(b,i){heart(b,.40-i*.05)});
 // ---- 7. 암전 속 대사: 오르골 선율 + 타이핑 소리 ----
 [[25.5,659.25],[26.4,523.25],[27.3,587.33],[28.3,440]].forEach(function(n){bell(n[0],n[1],.075,3.6)});
 for(var c=0;c<TEXT.length;c++){if(TEXT[c]==' ')continue;var tc=TYPE_T0+c*TYPE_DT;tone(tc,'sine',1250+Math.random()*250,800,.05,.035,{bus:'ui',att:.002,send:.5});nz(tc,.03,.012,'bandpass',2200,1800,1.2,{bus:'ui',att:.002})}
 // ---- 8. 시스템 창 ----
 ping(29.0);ping(32.2);
 tone(32.4,'sine',110,110,6,.20,{att:.01,send:.7,bus:'ui'});tone(32.4,'sine',220,219,4.5,.09,{att:.01,send:.7,bus:'ui'});tone(32.4,'sine',331,331,3.5,.045,{att:.01,send:.7,bus:'ui'});
 pad([[28.4,0],[30.5,.05],[33.5,.085],[34.8,.075],[36,0]],[110,164.8,220,329.6],{lp:800,send:.6,bus:'ui'});
}
function setMute(m){muted=m;if(MG)MG.gain.value=m?0:.9;muteEl.textContent=m?'소리 끔':'소리 켬'}
window.__audio=function(){var oc=new OfflineAudioContext(2,44100*DUR,44100);buildAudio(oc,0,false);return oc.startRendering().then(function(b){return{l:Array.from(b.getChannelData(0)),r:Array.from(b.getChannelData(1)),sr:b.sampleRate}})};

// ================= 게임 연결 =================
var on=false,paused=false,tcur=0,lastNow=0,fixedT=null;
try{muted=localStorage.getItem('kwc_mute')=='1'}catch(e){}
function nowT(){return AC?Math.max(0,AC.currentTime-base0):tcur}
function begin(){
 if(on||!ok)return false;
 on=true;paused=false;tcur=0;lastNow=performance.now();resize();
 root.style.transition='none';root.style.opacity='0';root.style.display='block';void root.offsetWidth;root.style.transition='opacity .5s';root.style.opacity='1';
 skipEl.style.display='block';muteEl.style.display='block';psEl.style.display='none';muteEl.textContent=muted?'소리 끔':'소리 켬';
 if(!AC)initAudio();
 if(AC){try{AC.resume()}catch(e){}base0=AC.currentTime+.25;try{buildAudio(AC,base0,true)}catch(e){console.log('KWC audio',e)}}
 try{render(0)}catch(e){console.log('KWC render',e)}
 return true}
function finish(skipped){
 if(!on)return;on=false;
 if(typeof J!=='undefined'&&J&&J.hk==='kw')J.hold=.0001; // 게임 쪽 타이머를 끝내 → kwEnd(전멸·폭발 효과) 실행
 var d=skipped?.3:.9;root.style.transition='opacity '+d+'s';root.style.opacity='0';
 skipEl.style.display='none';muteEl.style.display='none';psEl.style.display='none';
 var a=AC;AC=null;
 if(a){try{if(MG){MG.gain.cancelScheduledValues(a.currentTime);MG.gain.setValueAtTime(MG.gain.value,a.currentTime);MG.gain.linearRampToValueAtTime(0,a.currentTime+(skipped?.25:.6))}}catch(e){}
  setTimeout(function(){try{a.close()}catch(e){}},900)}
 setTimeout(function(){if(!on)root.style.display='none'},d*1000+100)}
function skipNow(){if(on)finish(true)}
function togglePause(){if(!on)return;paused=!paused;psEl.style.display=paused?'block':'none'}
function frame(){
 if(!on)return;
 try{
  var now=performance.now(),dt=Math.min(.1,(now-lastNow)/1000);lastNow=now;
  if(J.hk!=='kw'){finish(true);return}                       // 판이 다시 시작되는 등 컷신 상태가 사라지면 정리
  var stop=paused||st!=='play'||document.hidden;             // 일시정지·DEV 창·탭 숨김이면 시간 정지
  if(AC){if(stop){if(AC.state==='running')AC.suspend()}else if(AC.state==='suspended')AC.resume()}
  if(!stop)tcur=fixedT!=null?fixedT:(AC?nowT():tcur+dt);
  if(tcur>=DUR){finish(false);return}
  J.hold=Math.max(.0004,DUR-tcur+.03);                      // 게임 타이머를 컷신 시계에 묶음
  render(tcur)
 }catch(e){console.log('KWC frame',e);finish(true)}}
root.addEventListener('pointerdown',function(e){e.stopPropagation();if(e.target&&e.target.getAttribute&&e.target.getAttribute('data-k'))return;togglePause()});
skipEl.addEventListener('click',function(e){e.stopPropagation();skipNow()});
muteEl.addEventListener('click',function(e){e.stopPropagation();setMute(!muted);try{localStorage.setItem('kwc_mute',muted?'1':'0')}catch(_){}});
addEventListener('keydown',function(e){if(!on)return;e.stopImmediatePropagation();if(e.key==='Escape')skipNow();else if(e.key===' '||e.key==='p'||e.key==='P'){e.preventDefault();togglePause()}},true);
document.addEventListener('visibilitychange',function(){if(on&&AC&&document.hidden&&AC.state==='running')AC.suspend()});
// 게임 함수에 얹기: 설화 발동 버튼 → 새 컷신, 매 프레임 갱신
var _kg=window.kgPress,_jo=window.jOver,_kc=window.kwCut;
if(typeof _kg==='function'&&typeof _jo==='function'){
 window.kgPress=function(id){
  var can=id==='KW'&&ok&&!on&&!(J.hold>0)&&mw>0&&(J.kg||0)>=100;
  var r=_kg.apply(this,arguments);
  if(can&&J.hk==='kw'&&begin()){J.hold=J.hm=DUR+1}
  return r};
 window.jOver=function(){var r=_jo.apply(this,arguments);if(on)frame();return r};
 window.kwCut=function(t){if(!on&&typeof _kc==='function')return _kc.apply(this,arguments)};
}
function ready(){
 if(!gl||!initGL()){console.log('KWC: WebGL2 없음 → 기존 컷신 사용');return}
 ok=true}
window.KWC={begin:begin,skip:skipNow,render:render,frame:frame,DUR:DUR,isOn:function(){return on},ok:function(){return ok},seek:function(t){fixedT=t},audio:window.__audio};
function loadAll(){for(var k in IMGS){total++;(function(k){var i=new Image();i.onload=function(){im[k]=i;if(++loaded==total)ready()};i.onerror=function(){if(++loaded==total)ready()};i.src=IMGS[k]})(k)}}
if(document.readyState==='complete')setTimeout(loadAll,300);else addEventListener('load',function(){setTimeout(loadAll,300)});

})();
