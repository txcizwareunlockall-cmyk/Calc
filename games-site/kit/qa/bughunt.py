# Bug hunt for one or more games: python3 bughunt.py slug [slug...]
# Uses every booster, skin, screen, continue, pause, undo, retry and resize, then mashes random input. Prints only problems.
import sys,os
from playwright.sync_api import sync_playwright
ROOT='file://'+os.path.abspath(os.path.dirname(__file__)+'/../../games')+'/'
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
LIB='''()=>{const T=window.__T,G=T.GAME,Q=window.Q={bad:[]};const S=()=>T.State.now;
Q.note=(w,x)=>{const s=w+': '+x;if(!Q.bad.includes(s))Q.bad.push(s)};
Q.try=(w,f)=>{try{return f()}catch(e){Q.note(w,String(e)+' '+String(e.stack).split('\\n').slice(1,3).join(' ').replace(/file:[^ ]*index.html[^:]*/g,''))}};
Q.step=k=>{for(let i=0;i<k;i++){if(!['PLAYING','WIN','FAIL'].includes(S()))break;Q.try('step',()=>{T.Run.tick(1/60);G.step(1/60);T.Fx.step(1/60)})}};
Q.home=()=>{T.Pop.clear();T.State.now='HOME';T.Screens.show()};
Q.start=L=>{Q.home();Q.try('start L'+L,()=>T.Run.start(L));if(S()!=='PLAYING')Q.note('start','level '+L+' did not start')};
Q.act=(g)=>{if(!g)return Q.step(2);if(g.type==='tap'||g.type==='dbl'){for(let i=0;i<(g.type==='dbl'?2:1);i++){G.down(g.x,g.y);G.up(g.x,g.y);Q.step(4)}Q.step(g.wait||12)}else if(g.type==='press'){G.down(g.x,g.y);Q.step(1);let k=0;while(S()==='PLAYING'&&!T.Run.done&&!G.guideRelease()&&k++<1500)Q.step(1);G.up(g.x,g.y);Q.step(g.wait||2)}else if(g.type==='hold'){G.down(g.x,g.y);Q.step(300);G.up(g.x,g.y)}else{G.down(g.x,g.y);Q.step(1);for(let i=1;i<=6;i++){G.move(g.x+(g.x2-g.x)*i/6,g.y+(g.y2-g.y)*i/6);Q.step(1)}G.up(g.x2,g.y2);Q.step(g.wait||18)}};
Q.play=(n,lim=9000)=>{let c=0,t=0;while(c<n&&t++<lim&&S()==='PLAYING'&&!T.Run.done){const g=Q.try('guide',()=>G.guide());if(!g){Q.step(1);continue}c++;Q.try('act',()=>Q.act(g))}return c};
Q.why=()=>{const g=Q.try('guide',()=>G.guide());return g?'(still has moves: '+JSON.stringify(g).slice(0,90)+')':'(no good move left; undo '+(G.tools?'available':'NOT available')+')'};
Q.finite=(w)=>{const seen=new Set();const go=(o,p,d)=>{if(d>5||!o||typeof o!=='object'||seen.has(o)||o instanceof Node||o.isObject3D)return;seen.add(o);for(const k in o){const x=o[k];if(typeof x==='number'&&Number.isNaN(x))Q.note('NaN '+w,p+'.'+k);else if(typeof x==='object')go(x,p+'.'+k,d+1)}};go({pos:G.pos,r:G.r,s:G.s},'G',0)}}'''
RUN='''async()=>{const T=__T,G=T.GAME,Q=window.Q,S=()=>T.State.now,d=T.save.data,B=['b1','b2','b3'],wait=ms=>new Promise(r=>setTimeout(r,ms));d.settings.consent=false;d.coins=99999;for(const b of B)d.boosters[b]=99;
 // 1. boosters, at the start and in the middle of a level
 for(const L of[4,9,16,25,38])for(let i=0;i<3;i++)for(const pre of[0,3]){Q.start(L);Q.step(40);if(pre)Q.play(pre);if(S()!=='PLAYING'||T.Run.done)continue;const was=d.boosters[B[i]];Q.try('booster '+(i+1)+' L'+L,()=>T.Run.boost(i));if(T.Run.armed===i){const r=T.Lay.play;for(let k=0;k<160&&T.Run.armed===i;k++){Q.try('armed '+(i+1),()=>{G.down(r.x+Math.random()*r.w,r.y+Math.random()*r.h);G.up(r.x+r.w/2,r.y+r.h/2)});Q.step(4)}if(T.Run.armed===i){Q.note('booster '+(i+1),'armed on L'+L+' but no tap ever used it');T.Run.boost(i)}}if(d.boosters[B[i]]<was-1)Q.note('booster '+(i+1),'charged twice');Q.step(120);Q.play(400);if(S()==='PLAYING'&&!T.Run.done)Q.note('stuck','L'+L+' after booster '+(i+1)+' (pre '+pre+') '+Q.why())}
 // 2. fail, continue, and make sure the level can still end
 for(const L of[5,12,24,36]){Q.start(L);Q.step(30);Q.play(4);if(S()!=='PLAYING'||T.Run.done)continue;T.Run.fail({reason:'test'});T.Run.shown=true;Q.step(5);await T.Run.cont(false);if(S()!=='PLAYING')Q.note('continue','did not go back to play on L'+L);Q.step(30);Q.play(500);if(S()==='PLAYING'&&!T.Run.done)Q.note('stuck','L'+L+' after continue '+Q.why())}
 // 3. lose for real by mashing, continue, mash again
 const r0=()=>T.Lay.play;let ends={WIN:0,FAIL:0,none:0};for(let n=0;n<14;n++){const L=[3,7,11,15,19,23,28,33,40,47,55,63,77,95][n];Q.start(L);for(let k=0;k<900&&S()==='PLAYING'&&!T.Run.done;k++){const r=r0(),x=r.x+Math.random()*r.w,y=r.y+Math.random()*r.h;Q.try('mash L'+L,()=>{G.down(x,y);Q.step(1+Math.random()*12|0);if(Math.random()<.5)G.move(x+(Math.random()-.5)*200,y+(Math.random()-.5)*200);if(Math.random()<.06)G.cancel&&G.cancel();else G.up(x+(Math.random()-.5)*90,y+(Math.random()-.5)*90);if(G.tools&&Math.random()<.05)G.undo&&G.undo()});Q.step(Math.random()*20|0);if(k===200&&S()==='PLAYING')T.Run.id===0}ends[S()]===undefined?ends.none++:ends[S()]++;Q.finite('L'+L);if(S()==='FAIL'&&!T.Run.failInfo.soft&&!T.Run.failInfo.noCont){T.Run.shown=true;await T.Run.cont(false);Q.step(60);for(let k=0;k<120&&S()==='PLAYING'&&!T.Run.done;k++){const r=r0();Q.try('mash2',()=>{G.down(r.x+Math.random()*r.w,r.y+Math.random()*r.h);Q.step(8);G.up(r.x+Math.random()*r.w,r.y+Math.random()*r.h)});Q.step(10)}}}
 // 4. leaving in the middle
 Q.start(8);Q.play(2);T.UI.pause();T.Pop.cur&&T.Pop.close();if(S()!=='PLAYING')Q.note('pause','resume broke: '+S());Q.play(3);Q.home();Q.start(9);Q.play(1);
 // 5. undo right back
 if(G.tools&&G.undo){Q.start(14);Q.play(6);let u=0;while(Q.try('undo',()=>G.undo())&&u++<50)Q.step(30);Q.play(500);if(S()==='PLAYING'&&!T.Run.done)Q.note('stuck','L14 after undoing everything')}
 // 6. boosters pressed at the worst moment, in the middle of every animation, up to and after the winning move
 for(const L of[6,13,24])for(let i=0;i<3;i++){Q.start(L);Q.step(30);let k=0;while(k++<90&&S()==='PLAYING'&&!T.Run.done){const g=Q.try('guide',()=>G.guide());if(g){if(g.type==='tap'){G.down(g.x,g.y);G.up(g.x,g.y);Q.step(2)}else Q.act({...g,wait:1})}else Q.step(3);if(k%2){Q.try('rush booster '+(i+1),()=>T.Run.boost(i));Q.step(1);if(T.Run.armed===i)T.Run.boost(i)}}Q.play(600);if(S()==='PLAYING'&&!T.Run.done)Q.note('stuck','L'+L+' after pressing booster '+(i+1)+' mid-animation '+Q.why())}
 return ends}'''
DRAW='''async()=>{const T=__T,G=T.GAME,Q=window.Q,c=document.createElement('canvas').getContext('2d');c.canvas.width=780;c.canvas.height=1688;const W=ms=>new Promise(r=>setTimeout(r,ms));
 for(const id of['classic','s2','s3','s4','s5','s6','s7','founder','x1','x2','x3']){if(!T.save.data.skins.includes(id))T.save.data.skins.push(id);T.save.data.skin=id;Q.try('menu picture '+id,()=>{c.save();G.drawSkin(c,id,130,92,1);c.restore()});Q.start(11);Q.play(2);await W(250)}T.save.data.skin='classic';
 for(let i=0;i<3;i++)Q.try('booster icon '+i,()=>G.boosters[i].icon(c,44,0));T.save.data.collection=[...Array(G.collection.count).keys()];for(let i=0;i<G.collection.count;i++)Q.try('collection '+i,()=>{c.save();G.collection.draw(c,i,100,88,true,0);G.collection.draw(c,i,100,88,false,0);c.restore();if(/undefined|NaN/.test(G.collection.label(i)))throw Error('label '+G.collection.label(i))})}'''
OVER='''()=>{const out=[],seen=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};for(const e of document.querySelectorAll('#app button,#app b,#app p,#app i,#app h1,#app h2,#app span,#cap,#toast div,#hudmid,#hudmid div,.pill,.price,.sect')){if(!seen(e)||e.closest('.hide,#slam,.jump,.won .hero')||!e.textContent.trim()||e.classList.contains('coin')||e.closest('.confetti')||e.closest('#dev')||e.matches('.pill,.cur,.dot')||e.querySelector('.q,.st'))continue;const cs=getComputedStyle(e);if((e.scrollWidth>e.clientWidth+3&&cs.display!=='inline')||(e.scrollHeight>e.clientHeight+6&&['BUTTON','DIV'].includes(e.tagName)&&cs.display!=='inline'))out.push('text too big: "'+e.textContent.trim().slice(0,32)+'" '+(e.id||e.className||e.tagName)+' '+e.scrollWidth+'/'+e.clientWidth+' '+e.scrollHeight+'/'+e.clientHeight);const r=e.getBoundingClientRect();if(r.right>innerWidth+3&&r.left<innerWidth||r.left<-3&&r.right>0)out.push('off the side: "'+e.textContent.trim().slice(0,32)+'" '+(e.id||e.className||e.tagName))}
 const cap=document.getElementById('cap');if(cap&&seen(cap)&&!cap.classList.contains('hide')){const R=document.createRange();R.selectNodeContents(cap);const a=R.getBoundingClientRect(),b=cap.getBoundingClientRect();if(a.bottom>b.bottom+1||a.top<b.top-1)out.push('caption spills: "'+cap.textContent.slice(0,40)+'"')}return[...new Set(out)]}'''
def main():
  with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS)
    for s in sys.argv[1:]:
        P=[]
        def pg(w,h,flat,slow):
            q=b.new_context(viewport={'width':w,'height':h},has_touch=True).new_page(); q.on('pageerror',lambda e:P.append('page error: '+(str(e)+' '+(e.stack or ''))[:260])); q.on('console',lambda m:P.append('console: '+m.text[:160]) if m.type=='error' and 'ERR_FILE' not in m.text else 0)
            if slow: q.add_init_script("window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),5000)")
            q.goto(ROOT+s+'/index.html?dev=1'+('&flat' if flat else '')); q.wait_for_timeout(2000); q.evaluate("()=>{document.getElementById('dev').style.display='none'}"); q.evaluate(LIB); return q
        q=pg(390,844,True,True); q.set_default_timeout(200000)
        try: print(s,'mashing ended:',q.evaluate(RUN))
        except Exception as e: P.append('CRASH '+str(e)[:300])
        P+=q.evaluate('Q.bad'); q.close()
        q=pg(390,844,False,False)
        try: q.evaluate(DRAW)
        except Exception as e: P.append('DRAW '+str(e)[:300])
        P+=q.evaluate('Q.bad')
        # resize during play
        q.evaluate("Q.start(12);Q.play(2)"); 
        for w,h in((844,390),(768,1024),(320,568),(390,844)): q.set_viewport_size({'width':w,'height':h}); q.wait_for_timeout(350)
        q.evaluate("Q.play(500)"); 
        if q.evaluate("__T.State.now==='PLAYING'&&!__T.Run.done"): P.append('stuck after resizing')
        P+=q.evaluate('Q.bad'); q.close()
        for w,h in((320,568),(390,844),(768,1024)):
            q=pg(w,h,False,False); q.evaluate("__T.save.data.collection=[...Array(__T.GAME.collection.count).keys()];__T.save.data.settings.consent=false")
            def chk(n): P.extend(f'{w}x{h} {n}: {x}' for x in q.evaluate(OVER))
            for st in('HOME','SHOP','LEVEL_MAP','SKINS','DAILY','SETTINGS','COLLECTION'): q.evaluate("s=>{__T.State.now='HOME';if(s!=='HOME')__T.State.go(s);else __T.Screens.show()}",st); q.wait_for_timeout(120); chk(st)
            for L in(1,2,3,9,21): q.evaluate("L=>Q.start(L)",L); q.wait_for_timeout(150); chk(f'L{L}')
            q.evaluate("()=>{const G=__T.GAME,S=G.newThings?G.newThings():[];window._c=[...G.tutorial]}")
            for t in q.evaluate("window._c"): q.evaluate("t=>__T.Screens.cap(t,true)",t); chk('tip')
            for m in('win','fail'): q.evaluate("m=>{Q.start(21);const T=__T;m==='win'?T.Run.win({stars:3,detail:'A fairly long detail line here'}):T.Run.fail({reason:'A fairly long reason that explains what went wrong here.'});T.Run.shown=true;T.Screens.show()}",m); q.wait_for_timeout(150); chk(m)
            q.close()
        print(s,'PROBLEMS' if P else 'clean'); [print('   ',x) for x in dict.fromkeys(P)]; sys.stdout.flush()
    b.close()
if __name__=="__main__": main()
