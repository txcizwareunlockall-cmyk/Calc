# Quick look: python3 kit/qa/peek.py slug [slug...]  ->  /tmp/peek_<slug>.png (home, 4 moments, win)
import sys
from playwright.sync_api import sync_playwright
from PIL import Image
from bughunt import ARGS
from album import shoot,play
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for s in sys.argv[1:]:
        im=shoot(b,s,[("()=>{Q.home()}",900),play(1,0,30),play(5,2,14),play(14,5,10),play(30,7,14,'s4'),("()=>{__T.save.data.skin='classic';Q.start(9);Q.play(900);Q.step(60)}",500)]); o=Image.new('RGB',(390*len(im),844)); [o.paste(x,(i*390,0)) for i,x in enumerate(im)]; o.save(f'/tmp/peek_{s}.png')
    b.close()
