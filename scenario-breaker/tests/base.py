# 공통: 게임을 크롬으로 열고 시나리오 2의 원하는 지점으로 건너뛴다. (pip install playwright, playwright install chromium)
from playwright.sync_api import sync_playwright
import sys,time,pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
BOT=(ROOT/'tests'/'bot.js').read_text(encoding='utf-8')
def run(fn,W=390,H=760):
    with sync_playwright() as p:
        try: b=p.chromium.launch(args=['--allow-file-access-from-files'])
        except Exception: b=p.chromium.launch(channel='chrome',args=['--allow-file-access-from-files','--no-sandbox'])
        g=b.new_page(viewport={'width':W,'height':H});errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)[:300]))
        g.on('console',lambda m:m.type=='error' and 'Failed to load' not in m.text and errs.append(m.text[:300]))
        g.goto((ROOT/'index.html').as_uri());g.wait_for_timeout(900)
        fn(g,W,H);print(f'{W}x{H} 오류:',errs[:6] or '없음');b.close()
def start(g,jump,ch=0):
    g.evaluate("([j,c])=>{localStorage.clear();cur=c;window.SC={id:'s2',no:2,name:'조우',free:false};reset();SC2.jump(j)}",[jump,ch])
