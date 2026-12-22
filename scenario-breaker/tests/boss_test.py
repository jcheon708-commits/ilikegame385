# 봇이 우두머리와 싸워 걸린 시간과 맞은 횟수를 잰다 (사람 체감과는 다르다. 전후 비교용)
# 사용: python tests/boss_test.py 390x760 cboss,b_rail,b_water,b_mall,b_fog,b_store,chief
from base import *
def t(g,W,H):
    g.evaluate(BOT)
    for j in (sys.argv[2] if len(sys.argv)>2 else 'cboss').split(','):
        start(g,j);g.evaluate("()=>{pl.mh=9;pl.hp=9;sh=0;D.nl=1;K={};BOT('x',.8);clearInterval(window._w);window._w=setInterval(()=>{var q=SC2.state,k=q.ph==='tunnel'?q.tn:q.rt;if(k&&!k.boss&&!k.arena&&!BR.seen)pl.x=Math.min(W-20,pl.x+40)},60)}")
        t0=time.time()
        while time.time()-t0<90 and not g.evaluate("!!BR.done"): g.wait_for_timeout(700)
        r=g.evaluate("[BR.done&&+BR.done.toFixed(1),BR.hits]");print(j,'시간',r[0] or '90초 초과','맞은 횟수',r[1])
v=(sys.argv[1] if len(sys.argv)>1 else '390x760').split('x');run(t,int(v[0]),int(v[1]))
