# Records a short clip of a robot really playing each game: python3 kit/thumbs/clip.py [slug...] -> games/<slug>/clip.mp4
import sys,os,base64,subprocess,tempfile,shutil
from playwright.sync_api import sync_playwright
K=os.path.abspath(os.path.dirname(__file__)+'/..'); G=K+'/../games/'; ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
PRE='''(()=>{let q=[],now=0;window.__man=false;const R=window.requestAnimationFrame.bind(window),P=performance.now.bind(performance);window.requestAnimationFrame=f=>{if(!window.__man)return R(f);q.push(f);return 1};performance.now=()=>window.__man?now:P();window.__tick=ms=>{now=(now||P())+ms;const a=q;q=[];a.forEach(f=>f(now))}})()'''
REC='''async([L,N])=>{const T=__T,G=T.GAME,d=T.save.data;d.settings.consent=false;d.coins=500;d.level=L;document.getElementById('dev').style.display='none';T.State.now='HOME';T.Run.start(L);T.Screens.cap&&T.Screens.cap('');window.__man=true;await new Promise(r=>setTimeout(r,120));
const o=document.createElement('canvas');o.width=o.height=264;const c=o.getContext('2d'),cv=document.getElementById('cv'),gl=document.getElementById('gl'),out=[];let a=null,rest=4;const k=cv.width/T.Lay.w,P=()=>T.Lay.play;
const act=()=>{if(T.State.now!=='PLAYING'||T.Run.done)return;if(a){const g=a.g;a.n++;if(g.type==='press'||g.type==='hold'){if((G.guideRelease&&G.guideRelease())||a.n>150){G.up(g.x,g.y);a=null;rest=1}}else if(g.type==='tap'||g.type==='dbl'){a=null;rest=g.fast?0:5}else{const u=Math.min(1,a.n/6);G.move(g.x+(g.x2-g.x)*u,g.y+(g.y2-g.y)*u);if(u>=1){G.up(g.x2,g.y2);a=null;rest=6}}return}if(rest-->0)return;const g=G.guide&&G.guide();if(!g)return;G.down(g.x,g.y);if(g.type==='tap'||g.type==='dbl')G.up(g.x,g.y);a={g,n:0}};
let restarts=0;for(let f=0;f<N;f++){for(let i=0;i<3;i++){act();window.__tick(25)}if(T.Run.shown&&restarts++<3){T.State.now='HOME';T.Run.start(L+restarts);T.Screens.cap('')}const p=P(),S=Math.min(p.w,p.h),x=(p.x+(p.w-S)/2)*k,y=(p.y+(p.h-S)/2)*k;c.fillStyle='#000';c.fillRect(0,0,264,264);if(gl&&gl.width&&T.GAME.world3){const q=gl.width/T.Lay.w;c.drawImage(gl,(p.x+(p.w-S)/2)*q,(p.y+(p.h-S)/2)*q,S*q,S*q,0,0,264,264)}c.drawImage(cv,x,y,S*k,S*k,0,0,264,264);out.push(o.toDataURL('image/jpeg',.9))}return out}'''
SLOW={}
want=sys.argv[1:] or [d for d in sorted(os.listdir(G)) if '__T' in open(f'{G}{d}/index.html').read()]
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for s in want:
        try:
            g=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1).new_page(); g.add_init_script(PRE); g.goto('file://'+os.path.abspath(f'{G}{s}/index.html')+'?dev=1'); g.wait_for_timeout(1500)
            F=g.evaluate(REC,[9,54]); t=tempfile.mkdtemp()
            for i,d in enumerate(F): open(f'{t}/{i:03}.jpg','wb').write(base64.b64decode(d.split(',')[1]))
            subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','14','-i',t+'/%03d.jpg','-c:v','libx264','-pix_fmt','yuv420p','-crf','29','-preset','slow','-movflags','+faststart','-an',f'{G}{s}/clip.mp4'],check=True); shutil.rmtree(t); print(s,os.path.getsize(f'{G}{s}/clip.mp4')//1024,'KB',flush=True)
        except Exception as e: print(s,'FAIL',str(e)[:300],flush=True)
        g.close()
    b.close()
