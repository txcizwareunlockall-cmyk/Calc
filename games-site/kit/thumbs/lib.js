async back=>{
const W=480,Z=2,cv=document.createElement('canvas');cv.width=cv.height=W*Z;const c=cv.getContext('2d');c.scale(Z,Z);
const AT=(x,y,a,k,f)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(k,k);f();c.restore()};
const RAYS=(x,y,col,n)=>{c.fillStyle=col;for(let i=0;i<n;i+=1){const a=i/n*TAU,b=(i+.5)/n*TAU;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*700,y+Math.sin(a)*700);c.lineTo(x+Math.cos(b)*700,y+Math.sin(b)*700);c.fill()}};
const ZIP=(x,y,X,Y)=>{const a=Math.atan2(Y-y,X-x),l=Math.hypot(X-x,Y-y);AT(x,y,a,1,()=>{for(let i=0;i<4;i++)PL(c,[[l*(.1+i*.09),-34+i*22],[l,-28+i*18]],{close:0,w:10-i,col:'rgba(255,255,255,.85)'})})};
const FACE=(x,y,k,m=0)=>AT(x,y,0,k,()=>{for(const q of[-1,1]){CI(c,q*24,0,17,'#fff',{w:5,col:'#1a1226'});CI(c,q*24+4,m===1?4:-2,8,'#1a1226');CI(c,q*24+7,m===1?1:-6,3,'#fff');if(m===1)PL(c,[[q*44,-26],[q*8,-12]],{close:0,w:8,col:'#1a1226'})}c.beginPath();if(m===2){c.arc(0,26,13,0,TAU);c.fillStyle='#8a1a2a';c.fill();c.lineWidth=5;c.strokeStyle='#1a1226';c.stroke()}else{c.arc(0,20,20,0,Math.PI);c.closePath();c.fillStyle='#8a1a2a';c.fill();c.lineWidth=5;c.strokeStyle='#1a1226';c.stroke();c.fillStyle='#fff';c.fillRect(-15,20,30,7)}});
await document.fonts.ready;
if(/*FLAT*/){c.save();/*SCENE*/
;c.restore()}
else{
  // the 3D games: their real play area behind, the game's own models big in front
  const im=await new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=back}),cs=getComputedStyle(document.documentElement);
  c.save();c.filter='blur(5px) saturate(1.35) brightness(1.04)';c.translate(240,200);c.rotate(-.09);const w=640,h=w*im.height/im.width;c.drawImage(im,-w/2,-h*.44,w,h);c.restore();
  c.save();c.globalCompositeOperation='soft-light';RAYS(240,190,'rgba(255,255,255,.85)',14);c.restore();
  const g=c.createRadialGradient(240,190,30,240,190,250);g.addColorStop(0,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,W);
  // the icon's models without its background: only what it draws as pictures counts
  const o=document.createElement('canvas');o.width=o.height=1000;const q=o.getContext('2d');for(const k of['fillRect','fill','stroke','strokeRect'])q[k]=()=>{};GAME.icon(q,1000,0);
  const d=q.getImageData(0,0,1000,1000).data;let a=1000,b=1000,e=0,f=0;for(let y=0;y<1000;y+=4)for(let x=0;x<1000;x+=4)if(d[(y*1000+x)*4+3]>60){a=Math.min(a,x);b=Math.min(b,y);e=Math.max(e,x);f=Math.max(f,y)}
  if(e>a){const bw=e-a,bh=f-b,k=Math.min(430/bw,385/bh);const s2=document.createElement('canvas');s2.width=s2.height=1000;const z=s2.getContext('2d');z.drawImage(o,0,0);z.globalCompositeOperation='source-in';z.fillStyle='#fff';z.fillRect(0,0,1000,1000);
    AT(240,192,-.05,k,()=>{c.save();c.translate(-(a+e)/2,-(b+f)/2);c.globalAlpha=.32;c.filter='brightness(0) blur(8px)';c.drawImage(s2,14,26);c.filter='none';c.globalAlpha=1;const t=7/k;for(let i=0;i<16;i++)c.drawImage(s2,Math.cos(i/16*TAU)*t,Math.sin(i/16*TAU)*t);c.drawImage(o,0,0);c.restore()})}else console.log('no models');
}
// sparkle bits so nothing sits still
const r=rng(GAME.title.length*31+7);for(let i=0;i<9;i++){const x=r()*W,y=r()*300,z=5+r()*9;if(Math.hypot(x-240,y-190)<150)continue;c.fillStyle='#fff';c.globalAlpha=.9;c.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,l=k%2?z*.3:z;c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)}c.fill();c.globalAlpha=1}
const v=c.createLinearGradient(0,270,0,W);v.addColorStop(0,'rgba(10,6,26,0)');v.addColorStop(.75,'rgba(10,6,26,.3)');v.addColorStop(1,'rgba(10,6,26,.42)');c.fillStyle=v;c.fillRect(0,270,W,210);
// sticker lettering in the game's own typeface
const INKS_=[['#fff27a','#ffb01a'],['#ffffff','#ffe9b8'],['#ffffff','#b8f0ff'],['#fff9a0','#8af05a'],['#ffffff','#ffc2e0'],['#ffe14a','#ff8a4a']];const T=GAME.title,ws=T.split(' ');let L=[T];if(T.length>10&&ws.length>1){let best=null;for(let i=1;i<ws.length;i++){const A=ws.slice(0,i).join(' '),B=ws.slice(i).join(' '),m=Math.max(A.length,B.length);if(!best||m<best[0])best=[m,A,B]}L=[best[1],best[2]]}
const F=z=>`400 ${z}px Toy,system-ui`,cap=L.length>1?80:112;let z=cap;c.font=F(100);const mw=Math.max(...L.map(t=>c.measureText(t).width));z=Math.min(cap,430/mw*100);
AT(240,L.length>1?W-24-z*.98:W-26-z*.42,-.045,1,()=>{c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font=F(z);L.forEach((t,i)=>{const y=L.length>1?(i-.5)*z*.98+z*.22:0;c.lineWidth=z*.34;c.strokeStyle='#120c26';c.strokeText(t,0,y+z*.1);c.strokeText(t,0,y);const g=c.createLinearGradient(0,y-z*.42,0,y+z*.42),p=INKS_[(T.charCodeAt(0)*7+T.length*3+T.charCodeAt(T.length-1))%INKS_.length];g.addColorStop(.25,p[0]);g.addColorStop(.85,p[1]);c.fillStyle=c.strokeStyle=g;if(/*BOLD*/){c.lineWidth=z*.075;c.strokeText(t,0,y)}c.fillText(t,0,y)})});
return cv.toDataURL('image/png')}
