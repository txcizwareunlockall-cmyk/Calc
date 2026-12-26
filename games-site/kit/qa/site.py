# Checks the website like a visitor: python3 -m http.server 8123 in games-site, then python3 kit/qa/site.py [picture folder]
import sys, os, json, glob
from playwright.sync_api import sync_playwright
U='http://localhost:8123/'; out=sys.argv[1] if len(sys.argv)>1 else '/tmp/siteqa'; os.makedirs(out,exist_ok=True)
slugs=sorted(os.path.basename(os.path.dirname(p)) for p in glob.glob('games/*/game.json')); bad=[]
def ok(c,m):
    print('ok  ' if c else 'BAD ',m)
    if not c: bad.append(m)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for n,(w,h) in {'phone':(390,844),'small':(320,568),'tablet':(820,1180),'laptop':(1186,650),'pc':(1366,768)}.items():
        c=b.new_context(viewport={'width':w,'height':h},has_touch=n!='pc'); g=c.new_page(); er=[]; outside=set()
        g.on('pageerror',lambda e:er.append(str(e)[:200]) if 'Transition was' not in str(e) else 0)  # the browser skipping a page animation is fine
        g.on('console',lambda m:er.append(m.text[:200]) if m.type=='error' else 0)
        g.on('response',lambda r:er.append(f'{r.status} {r.url}') if r.status>=400 else 0); g.on('request',lambda r:outside.add(r.url[:80]) if r.url.startswith('http') and not r.url.startswith(U) else 0)
        for path in ['','puzzle/','quick/','smash/','chill/','my-games/','parents/','credits/','play/goo-sort/','play/ragbox/']:
            g.goto(U+path); g.wait_for_timeout(250); s=g.evaluate('[document.documentElement.scrollWidth,innerWidth]')
            if s[0]>s[1]: ok(False,f'{n} /{path} is {s[0]} wide on a {s[1]} screen')
            if path in('','puzzle/','play/goo-sort/','my-games/','parents/','play/ragbox/'):
                g.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); g.wait_for_timeout(400); g.screenshot(path=f'{out}/{n}-{path.replace("/","_") or "home"}.png',full_page=True); 
                if not path: g.screenshot(path=f'{out}/{n}-first.png')
        g.goto(U); g.evaluate("document.querySelectorAll('img').forEach(i=>i.loading='eager')"); g.wait_for_timeout(500); odd=g.evaluate("[...document.querySelectorAll('.art img')].filter(i=>{const r=i.getBoundingClientRect(),q=r.width/r.height;return r.width&&Math.abs(q-1)>.06&&!i.closest('.big')}).length"); ok(not odd,f'{n}: no stretched pictures')
        g.evaluate("scrollTo(0,document.querySelector('.pick').offsetTop-10)"); g.wait_for_timeout(500); g.click('.pick [data-cat=chill]'); g.wait_for_timeout(1000); ok(g.evaluate("document.querySelector('.pick').getBoundingClientRect().top>=54"),f'{n}: type buttons stay clear of the menu'); ok(g.evaluate("[...document.querySelectorAll('#games li')].filter(i=>!i.hidden&&i.offsetWidth).length")==sum('chill' in json.load(open(f'games/{s}/game.json'))['cats'] for s in slugs),f'{n}: picking a type shows only those games'); g.click('.pick [data-cat=""]')
        g.goto(U); g.wait_for_timeout(1800); r=g.locator('.rag canvas').bounding_box(); D=lambda:int(g.evaluate("document.querySelector('.dmg b').textContent.replace(/\\D/g,'')")); g.screenshot(path=f'{out}/{n}-rag.png')
        for k in range(9):
            for q in (.42,.5,.55,.6,.65):
                g.mouse.click(r['x']+r['width']*q,r['y']+r['height']*(.5+k%3*.08)); 
            g.wait_for_timeout(420)
            if D()>0: break
        ok(D()>0,f'{n}: punching the dummy counts damage'); ok('/play/' not in g.url,f'{n}: playing with him does not leave the page'); g.click('.rag .btn'); g.wait_for_url('**/play/ragbox/**'); ok(True,f'{n}: Play Ragbox opens it')
        g.goto(U); g.evaluate("document.querySelector('.bento li:nth-child(3)').scrollIntoView({block:'center'})"); g.wait_for_timeout(500); q=g.locator('.bento li:nth-child(3)').bounding_box(); g.mouse.move(q['x']+q['width']/2,q['y']+q['height']/2); g.mouse.wheel(0,3); g.wait_for_timeout(1800); ok(g.evaluate("!!document.querySelector('.art video')"),f'{n}: a tile shows real play')
        broken=0
        g.goto(U); links=g.evaluate("[...new Set([...document.querySelectorAll('a[href]')].map(a=>a.href))]")
        for l in links: broken+=c.request.get(l).status>=400
        ok(not broken,f'{n}: {len(links)} links on the home page all work'); ok(all(any(f'/play/{s}/' in l for l in links) for s in slugs),f'{n}: all {len(slugs)} games are on the home page')
        g.is_visible('.open') and g.click('.open'); g.fill('#q','car'); g.wait_for_timeout(100); ok('Parking Panic' in g.inner_text('.hits'),f'{n}: searching "car" finds Parking Panic'); g.screenshot(path=f'{out}/{n}-search.png')
        g.fill('#q','zzzz'); ok('No game' in g.inner_text('.hits'),f'{n}: a search with no match says so'); g.fill('#q','goosort'); g.keyboard.press('Enter'); g.wait_for_url('**/play/goo-sort/**'); ok(True,f'{n}: Enter opens the game page')
        g.click('.fav'); ok(g.get_attribute('.fav','aria-pressed')=='true',f'{n}: heart saves the game')
        g.click('.go'); g.wait_for_timeout(3500); full=g.evaluate("document.documentElement.classList.contains('full')"); ok(full==(w<760),f'{n}: game fills the screen on phones only'); f=g.query_selector('iframe').content_frame(); ok(f.evaluate("document.querySelectorAll('canvas').length")>0,f'{n}: the game is running'); g.screenshot(path=f'{out}/{n}-playing.png')
        if full: g.click('.bar button'); ok(g.query_selector('iframe') is None and g.is_visible('.go'),f'{n}: Close goes back to the page')
        else: g.click('.wide'); g.wait_for_timeout(500); ok(g.evaluate("!!document.fullscreenElement||document.documentElement.classList.contains('full')"),f'{n}: Full screen works')
        k=next(json.load(open(f'games/{s}/game.json'))['save'] for s in ['goo-sort'])
        g.goto(U+'parents/'); g.evaluate("k=>{const d=JSON.parse(localStorage.getItem(k)||'{}');d.level=7;localStorage.setItem(k,JSON.stringify(d))}",k); g.goto(U); g.wait_for_timeout(200); t=g.inner_html('#recent'); ok('Goo Sort' in t and 'Level 7' in t,f'{n}: Carry on playing shows the game and level')
        g.screenshot(path=f'{out}/{n}-back.png'); g.goto(U+'my-games/'); ok('Goo Sort' in g.inner_html('#favs'),f'{n}: saved game is on Your games')
        g.goto(U); g.click('.lucky'); g.wait_for_url('**/play/**'); ok('ragbox' not in g.url,f'{n}: Surprise me opens a game')
        if n in('phone','pc'):
            for s in slugs:
                g.goto(f'{U}play/{s}/'); g.click('.go'); g.wait_for_timeout(2600); f=g.query_selector('iframe').content_frame(); z=f.evaluate("[innerWidth,innerHeight,document.body.innerText.length]")
                if s in('ragbox','fade-craft','tow-boss'): g.screenshot(path=f'{out}/{n}-play-{s}.png')
                if z[2]<3: ok(False,f'{n}: {s} looks empty')
        ok(not er,f'{n}: no errors {er[:4]}'); ok(not outside,f'{n}: nothing loaded from other sites {list(outside)[:3]}'); c.close()
    b.close()
print('ALL GOOD' if not bad else f'{len(bad)} PROBLEMS'); sys.exit(bool(bad))
