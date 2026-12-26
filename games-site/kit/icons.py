# App icons from the game's own icon drawing: python3 kit/icons.py <slug...>
import sys,os,io,base64
from playwright.sync_api import sync_playwright
from PIL import Image
G=os.path.abspath(os.path.dirname(__file__)+'/../games')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for s in sys.argv[1:]:
        g=b.new_page(viewport={'width':390,'height':844}); g.goto(f'file://{G}/{s}/index.html?dev=1&home'); g.wait_for_timeout(1300)
        d=g.evaluate("()=>{const o=document.createElement('canvas');o.width=o.height=1024;const c=o.getContext('2d');c.scale(4,4);__T.GAME.icon(c,256,0);return o.toDataURL('image/png')}"); i=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGB')
        for n in (512,192): i.resize((n,n),1).save(f'{G}/{s}/icon-{n}.png')
        g.close()
    b.close()
