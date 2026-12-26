import os,sys,json
from playwright.sync_api import sync_playwright
U='http://localhost:8200/'; bad=[]
def ok(c,m):
    print('ok ' if c else 'BAD',m); c or bad.append(m)
P=['']+[d+'/' for d in sorted(os.listdir('dist')) if os.path.isdir('dist/'+d) and d!='fonts']
with sync_playwright() as p:
    b=p.chromium.launch(); er=[]
    for n,(w,h) in {'phone':(360,740),'tablet':(768,1024),'pc':(1280,800)}.items():
        c=b.new_context(viewport={'width':w,'height':h},service_workers='block'); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e))); g.on('response',lambda r:er.append(f'{r.status} {r.url}') if r.status>399 else 0)
        for u in P:
            g.goto(U+u); g.wait_for_timeout(120)
            if g.evaluate('document.documentElement.scrollWidth>innerWidth'): ok(0,f'{n} /{u} too wide')
            if any(x in g.inner_text('main') for x in('NaN','undefined')): ok(0,f'{u} shows a broken value')
            for l in g.evaluate("[...document.querySelectorAll('a[href]')].filter(a=>a.origin===location.origin).map(a=>a.href)"):
                if n=='pc' and c.request.get(l).status>399: ok(0,f'{u} dead link {l}')
            if u in('','concrete/','invoice/','quote/','gst/','about/'): g.screenshot(path=f'/tmp/u-{n}-{u.strip("/") or "home"}.png',full_page=True)
        c.close()
    c=b.new_context(viewport={'width':390,'height':844},accept_downloads=True); g=c.new_page(); g.on('pageerror',lambda e:er.append(str(e)))
    g.goto(U); g.click('[data-i="0"][data-by="1"]'); ok(g.inner_text('.book .sum .t:last-child')=='$1,237.50','home quote adds up'); g.click('.book .btn'); g.wait_for_url('**/quote/'); ok(g.input_value('#q0')=='7','home quote carries over')
    g.goto(U+'concrete/'); g.fill('#l','2'); ok(g.inner_text('.ans')=='0.66 m³','calculator updates'); g.click('.seg >> text=Post holes'); ok(g.is_visible('#count') and not g.is_visible('#l'),'post holes swaps the boxes'); g.click('.seg >> text=Slab, path'); g.click('.add'); g.click('.said a'); ok('Premix' in g.input_value('#d3'),'material lands in the quote'); g.fill('#p3','9.5')
    g.goto(U+'gravel/'); g.select_option('#mat','mulch'); ok(g.input_value('#kg')=='0.5','mulch changes the weight'); g.fill('#l',''); 
    g.goto(U+'tiles/'); g.fill('#tl',''); ok(g.inner_text('.ans')=='Not yet','blank box explains itself')
    g.goto(U+'quote/'); g.fill('#to','Sam & <b>Co</b>\n1 Test St'); g.click('.toinv'); g.wait_for_url('**/invoice/'); ok(g.inner_text('[data-bad=name]')=='','no warnings before you start'); ok(g.input_value('#d3').startswith('Premix') and '<b>' in g.inner_text('.sheet'),'quote becomes an invoice, text stays text')
    g.click('.save'); ok('business name' in g.inner_text('.said'),'asks for business name first'); g.fill('#name','Test Carpentry'); g.fill('#abn','51 824 753 557'); ok("isn't right" in g.inner_text('[data-bad=abn]'),'catches a wrong ABN'); g.fill('#abn','51 824 753 556'); g.fill('#to',''); ok('$1,000' in g.inner_text('[data-bad=to]'),'asks for the customer at $1,000'); g.fill('#to','Sam Example\n1 Test St'); g.fill('#pay','PayID: test@example.com')
    ok(g.inner_text('.sheet h2')=='Tax invoice','says tax invoice'); tot=g.inner_text('.sheet .sum dd.t')
    with g.expect_download() as d: g.click('.save')
    d.value.save_as('/tmp/inv.pdf'); ok(d.value.suggested_filename=='Invoice INV-001.pdf','PDF name'); g.screenshot(path='/tmp/u-inv-filled.png',full_page=True)
    g.uncheck('[name=reg]'); ok(g.inner_text('.sheet h2')=='Invoice' and 'No GST' in g.inner_text('.sheet'),'no GST switches the heading'); g.check('[name=reg]')
    g.click('.new'); ok(g.input_value('#no')=='INV-002' and g.input_value('#name')=='Test Carpentry','new invoice keeps details and counts up'); g.click('[data-open]'); ok(g.input_value('#no')=='INV-001' and g.inner_text('.sheet .sum dd.t')==tot,'past invoice opens again')
    g.goto(U); g.wait_for_timeout(1500); c.set_offline(True); g.goto(U+'fence/'); ok(g.inner_text('.ans')=='10 posts','opens with no signal'); c.set_offline(False)
    ok(not er,f'no errors {er[:3]}'); b.close()
print(tot,'ALL GOOD' if not bad else f'{len(bad)} PROBLEMS')
