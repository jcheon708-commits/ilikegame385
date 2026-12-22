window.BOT=function(id,skill){ // 사람 흉내: 0.2초마다 판단, 가끔 실수
 var R={hits:0,t0:performance.now(),dmg0:null},hp=pl.hp;
 var dashTo=function(x_,y_){mx=x_;my=y_;if(charges>=1&&!dash)doDash()};
 var iv=setInterval(function(){
  var q=SC2.state,c=q.ph==='tunnel'?q.tn:q.ph==='route'?q.rt:q.ck,B=c&&c.boss;
  if(st==='pick'){st='play';return}
  if(st!=='play'){return}
  if(pl.hp<hp){R.hits+=hp-pl.hp;pl.hp=hp=9}
  hp=pl.hp=9;
  K={};if(!B||!B.e){if(R.seen){clearInterval(iv);R.done=(performance.now()-R.t0)/1000;K={}}return}
  if(!R.seen){R.seen=1;R.t0=performance.now()}
  R.hp=B.hp;R.s=B.s;
  if(Math.random()>skill)return;
  var go=function(tx,ty){if(tx>pl.x+8)K.d=1;if(tx<pl.x-8)K.a=1;if(ty>pl.y+8)K.s=1;if(ty<pl.y-8)K.w=1};
  var away=function(x_,y_){go(pl.x+(pl.x-x_),pl.y+(pl.y-y_))};
  var z=(B.z||[]).filter(function(z){return !z.f&&Math.hypot(z.x-pl.x,z.y-pl.y)<z.r+20})[0];
  if(z){away(z.x,z.y);if(z.t<.25)dashTo(pl.x+(pl.x-z.x)*4,pl.y+(pl.y-z.y)*4);return}
  var rg=(B.rg||[]).filter(function(g){var d=Math.hypot(pl.x-g.x,(pl.y-g.y)*1.5)-g.r;return !g.h&&d>0&&d<55})[0];if(rg){dashTo(rg.x,rg.y);return}
  var bu=Bu.filter(function(b){return Math.hypot(b.x-pl.x,b.y-pl.y)<80})[0];if(bu){K={};go(pl.x-bu.vy,pl.y+bu.vx);if(Math.hypot(bu.x-pl.x,bu.y-pl.y)<45)dashTo(bu.x,bu.y);return}
  if(B.s==='runw'||B.s==='run'){dashTo(pl.x-(B.dy||0)*120,pl.y+(B.dx||1)*120);return}
  if(B.sl){var s=B.sl.filter(function(s){return s.s&&Math.abs(pl.x-s.x)<s.w/2+8&&Math.abs(pl.y-s.y)<s.h/2+8})[0];if(s){var f=B.sl.filter(function(s){return !s.s}).sort(function(a,b){return Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y)})[0];if(f){go(f.x,f.y);if(s.t<.3)dashTo(f.x,f.y)}return}}
  var near=E.filter(function(e){return !e.dead&&e!==B.e&&e.x>-10&&e.x<W+10&&e.s2!=='fogf'}).sort(function(a,b){return Math.hypot(a.x-pl.x,a.y-pl.y)-Math.hypot(b.x-pl.x,b.y-pl.y)})[0];
  if(B.id==='store'&&B.s==='wind'&&B.t<.4){dashTo(B.x+B.fxx*-40,B.y+B.fyy*-40);return}
  if(B.vul&&!(B.id==='oksu'&&(B.s==='charge'||B.s==='aim'))){var tx=B.x,ty=B.y;if(B.id==='fog'&&Math.random()<.2&&B.fk.length){tx=B.fk[0].x;ty=B.fk[0].y}var d=Math.hypot(tx-pl.x,ty-pl.y)||1;if(charges>=1)dashTo(tx+(tx-pl.x)/d*70,ty+(ty-pl.y)/d*70);else if(d<100)away(tx,ty);return}
  if(B.s==='aim'||B.s==='charge'){if(B.id==='mall'){var P=B.pil.filter(function(p){return !p.dead})[0];if(P&&B.s==='aim'){var dx=P.x-B.x,dy=P.y-B.y,dd=Math.hypot(dx,dy)||1;go(P.x+dx/dd*50,P.y+dy/dd*50)}else dashTo(pl.x-(B.dy||0)*120,pl.y+(B.dx||1)*120)}else{K={};if((B.dx||0)>0)K.w=1;else K.s=1;if(B.t<.2)dashTo(pl.x-(B.dy||0)*120,pl.y+(B.dx||1)*120)}return}
  if(B.id==='water'){var cb=B.cab.slice().sort(function(a,b){return (((B.ct+b.p)%4.2)-((B.ct+a.p)%4.2))})[0];var a=Math.atan2(cb.y-B.y,cb.x-B.x);go(cb.x+Math.cos(a)*75,cb.y+Math.sin(a)*60);if(Math.hypot(B.x-pl.x,B.y-pl.y)<60)dashTo(cb.x+Math.cos(a)*90,cb.y+Math.sin(a)*70);return}
  if(B.s==='lock'||B.s==='dig'){away(B.x,B.y);if(B.s==='lock'&&B.t<.3&&Math.hypot(B.x-pl.x,B.y-pl.y)<75)dashTo(pl.x<W/2?W-60:60,pl.y);return}
  if(near&&Math.hypot(near.x-pl.x,near.y-pl.y)<150){dashTo(near.x,near.y);return}
  away(B.x,B.y);
 },110);
 window.BR=R;return 1};
