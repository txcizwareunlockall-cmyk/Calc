# Draws the site's thumbnails: python3 kit/thumbs/make.py [slug...]  ->  games/<slug>/thumb.webp
import sys,os,re,json,subprocess,base64,io
from playwright.sync_api import sync_playwright
from PIL import Image
K=os.path.abspath(os.path.dirname(__file__)+'/..'); G=K+'/../games/'; ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
flat=json.loads(subprocess.check_output(['node','-e',f"import('{K}/thumbs/flat.mjs').then(m=>console.log(JSON.stringify(m.default)))"]))
FULL=('shadow-bridge','ice-breaker','cut-the-tower','fridge-fill','goo-sort','parking-panic','suitcase-jam','unscrew-it','untangle'); LIB=open(K+'/thumbs/lib.js').read(); want=sys.argv[1:] or [d for d in sorted(os.listdir(G)) if os.path.exists(f'{K}/src/{d}.js')]
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for s in want:
        h=open(f'{G}{s}/index.html').read(); scene='' if os.path.exists(f'{K}/src3/{s}.js') else flat.get(s,'')
        h=h.replace('window.__T={','window.__thumb='+LIB.replace('/*SCENE*/',scene).replace('/*BOLD*/','true' if scene and s not in FULL else 'false').replace('/*FLAT*/','true' if scene else 'false')+';window.__T={',1); f=f'{G}{s}/_t.html'; open(f,'w').write(h)
        g=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2).new_page(); g.on('pageerror',lambda e:print(s,'ERR',str(e)[:200]))
        try:
            g.goto('file://'+os.path.abspath(f)+'?dev=1'); g.wait_for_timeout(1300); back=''
            if not scene:
                g.evaluate("()=>{document.getElementById('dev').style.display='none';__T.State.now='HOME';__T.Run.start(9)}"); g.wait_for_timeout(900); g.evaluate("()=>{document.getElementById('hud').style.display='none'}"); g.wait_for_timeout(100); back='data:image/png;base64,'+base64.b64encode(g.screenshot(type='png')).decode()
            d=g.evaluate('b=>window.__thumb(b)',back); Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB').save(f'{G}{s}/thumb.webp',quality=84,method=6)
        except Exception as e: print(s,'FAIL',str(e)[:260])
        os.remove(f); g.close()
    b.close()
