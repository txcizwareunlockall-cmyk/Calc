# Contact sheet of Blender models drawn by the game engine: python3 kit/qa/models.py out.png set [set...]
import sys,os,json,math
from playwright.sync_api import sync_playwright
K=os.path.abspath(os.path.dirname(__file__)+'/..'); out,sets=sys.argv[1],sys.argv[2:]; M={s:json.load(open(f'{K}/models/{s}.json')) for s in sets}; items=[(s,p) for s in sets for p in M[s]['parts']]; n=len(items); W=5; H=math.ceil(n/W)
js=open(K+'/three.min.js').read(); toy=open(K+'/toy3d.js').read(); lm=open(K+'/src/_models.js').read()
h=f"""<body style="margin:0;background:#9fb4cc"><canvas id=g></canvas><canvas id=o width={W*220} height={H*220} style="position:absolute;left:0;top:0"></canvas><script>{js}</script><script>{toy}</script><script>const T3=Toy3D,P2=Math.PI/2,MODELS={json.dumps(M)};{lm}
T3.init(g);T3.size(390,844,1);const c=o.getContext('2d');{json.dumps(items)}.forEach(([s,p],i)=>{{const v=T3.snap(s+p,()=>M3(s,p),200,190,{{px:3,ry:-.55,rx:.42,pad:1.05}}),x=i%{W}*220+10,y=Math.floor(i/{W})*220+5;c.drawImage(v,x,y,200,190);c.fillText(s+'.'+p+'  '+MODELS[s].parts[p].i/3,x,y+206)}})</script>"""
open('/tmp/_m.html','w').write(h)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':W*220,'height':H*220}); g.on('pageerror',lambda e:print('ERR',str(e)[:300])); g.goto('file:///tmp/_m.html'); g.wait_for_timeout(1500); g.screenshot(path=out); b.close()
