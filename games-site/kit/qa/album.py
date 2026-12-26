# Photo album for checking by eye: python3 album.py slug  ->  /tmp/album_<slug>.png (levels and moments, then menus)
import sys,os
from playwright.sync_api import sync_playwright
from PIL import Image
from bughunt import LIB,ARGS,ROOT
def shoot(b,s,shots,size=(390,844)):
    q=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=True).new_page(); seen=set(); q.on('pageerror',lambda e:(str(e) in seen) or (seen.add(str(e)) or print(s,'ERR',str(e)[:200],(e.stack or '')[:300]))); q.goto(ROOT+s+'/index.html?dev=1'); q.wait_for_timeout(2200); q.evaluate("()=>{document.getElementById('dev').style.display='none'}"); q.evaluate(LIB); q.evaluate("__T.save.data.settings.consent=false;for(const b of['b1','b2','b3'])__T.save.data.boosters[b]=9"); im=[]
    for js,ms in shots: q.evaluate(js); q.wait_for_timeout(ms); q.screenshot(path='/tmp/_al.png'); im.append(Image.open('/tmp/_al.png').convert('RGB'))
    q.close(); return im
def play(L,n,w=0,k='classic'): return (f"()=>{{__T.save.data.skins=['classic','{k}'];__T.save.data.skin='{k}';Q.start({L});Q.step(30);Q.play({n});Q.step({w});__T.Screens.cap('')}}",550)
if __name__=='__main__':
  with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for s in sys.argv[1:]:
        S=[play(1,1,10),play(6,3,14),play(15,5,8,'s3'),play(28,8,20,'s6'),play(44,4,5,'founder'),play(63,12,12,'x2'),("()=>{__T.save.data.skin='classic';Q.start(18);Q.play(900);Q.step(70)}",700)]
        im=shoot(b,s,S); o=Image.new('RGB',(390*len(im),844)); [o.paste(x,(i*390,0)) for i,x in enumerate(im)]; o.save(f'/tmp/album_{s}.png')
    b.close()
