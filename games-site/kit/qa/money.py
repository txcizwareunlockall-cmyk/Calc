# Checks purchases, skips, Pro Kit and the app bridge: python3 kit/qa/money.py <slug>
import sys,os
from playwright.sync_api import sync_playwright
s=sys.argv[1]; F='file://'+os.path.abspath(os.path.dirname(__file__)+f'/../../games/{s}/index.html'); bad=0
def ok(n,c):
    global bad; print('ok  ' if c else 'BAD ',n); bad+=not c
FAKE='''window.L=[];window.NativeApp={start(g){window.G=g},store:{next:'success',n:0,async buy(id){L.push('buy '+id);return{status:this.next,tx:'t'+(++this.n)}},finish(t){L.push('finish '+t)},async restore(){return[]}},ads:{init(){L.push('init')},ready:()=>true,earn:true,async show(k){L.push('ad '+k);return this.earn},banner(o){L.push('banner '+o)},privacy(){L.push('privacy');return true}}}'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page(fake=0,q='?dev=1&home'):
        g=b.new_context(viewport={'width':360,'height':640}).new_page(); g.er=[]; g.on('pageerror',lambda e:g.er.append(str(e)[:200]))
        if fake: g.add_init_script(FAKE)
        g.goto(F+q); g.wait_for_timeout(1300); return g
    g=page(1); J=g.evaluate
    ok('app: ads start by themselves',J("L.includes('init')")); c=J('__T.save.data.coins')
    J("__T.buy('skips_3')"); ok('3 skips added',J('__T.save.data.skips')==4); ok('saved before finishing',J("L.includes('finish t1')"))
    J("NativeApp.store.next='cancelled';__T.buy('mega_pack')"); ok('cancelled gives nothing',J("__T.save.data.owned.length")==0 and J('__T.save.data.coins')==c)
    J("NativeApp.store.next='pending';__T.buy('coins_vault')"); ok('pending gives nothing yet',J('__T.save.data.coins')==c); J("G.grant('coins_vault','p9');G.grant('coins_vault','p9')"); ok('late purchase paid exactly once',J('__T.save.data.coins')==c+22500)
    J("NativeApp.store.next='success';__T.buy('mega_pack')"); d=J("(()=>{const d=__T.save.data;return[d.owned,d.coins,d.skips,d.skins.length,d.pro.day]})()"); ok('mega pack gives everything',d[0]==['mega_pack'] and d[1]==c+34500 and d[2]==34 and d[3]==11 and d[4]!=''); ok('no full-screen ads after it',J("__T.rules.canInterstitial(50,Date.now()+1e9)")==False)
    J("__T.save.data.level=9;__T.State.now='HOME';__T.Run.start(9)"); g.wait_for_timeout(300); J("__T.Run.fail({reason:'x'})"); g.wait_for_timeout(2600); t=g.inner_text('body'); ok('fail screen offers free continue and skip','free today' in t.lower() and '34 left' in t.lower())
    J("__T.Run.cont('pro')"); ok('free continue works once',J("__T.State.now")=='PLAYING' and J("__T.save.data.pro.cont")!=''); J("__T.Run.fail({reason:'x'})"); g.wait_for_timeout(1500); J("__T.Run.skip(1)"); g.wait_for_timeout(300); ok('skip moves on one level and uses one',J('__T.Run.level')==10 and J('__T.save.data.skips')==33)
    J("NativeApp.ads.earn=false;__T.Run.fail({reason:'x'})"); g.wait_for_timeout(1500); J("__T.Run.skip()"); g.wait_for_timeout(200); ok('ad closed early gives no skip',J('__T.Run.level')==10); J("G.revoke('mega_pack')"); ok('refund takes it back',J("__T.save.data.owned.length")==0); ok('app: no page errors '+str(g.er),not g.er)
    g=page(); g.evaluate("__T.State.go('SHOP')"); g.wait_for_timeout(600); t=g.inner_text('body'); ok('shop lists the new things',all(x.lower() in t.lower() for x in('Mega Pack','50,000','20 level skips','Pro Kit'))); ok('shop fits a small phone',g.evaluate("[...document.querySelectorAll('#screen .body *')].every(e=>{const r=e.getBoundingClientRect();return !r.width||r.right<=innerWidth+1})")); h=g.evaluate("document.querySelector('#screen .body').scrollHeight")
    for i,y in enumerate((0,520,1040,1560)): g.evaluate("y=>document.querySelector('#screen .body').scrollTop=y",y); g.wait_for_timeout(200); g.screenshot(path=f'/tmp/shop{i}.png')
    ok('website: no page errors '+str(g.er),not g.er); g=page(q='?dev=1&home&lite'); g.evaluate("__T.State.now='HOME';__T.Run.start(8)"); g.wait_for_timeout(1500); ok('battery saver runs '+str(g.evaluate('JSON.stringify(Toy3D.info())')),not g.er and g.evaluate('Toy3D.tier')==2); g.screenshot(path='/tmp/lite.png'); b.close()
print('all good' if not bad else f'{bad} BAD'); sys.exit(bad>0)
