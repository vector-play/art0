// The worn plate that every pop-up is made of. Its pictures are drawn once by hardware.py, and nothing in them is ever stretched.
// A corner is taken from each corner of one large sheet and they meet in its calm middle. Bolts go round the frame at an even pitch, and patches of wear near the edges,
// chosen by the words of the title, so that each pop-up is worn in its own way and always the same way. The words themselves are real text on top
'use strict';
window.Plate=(()=>{
const V=(document.currentScript?.src.match(/\?v=[^"]*/)||[''])[0],K=1.8,S=920,AT={bolt0:[0,0,54,95],bolt1:[58,0,54,95],bolt2:[116,0,54,95],bolt3:[174,0,54,95],bolt4:[232,0,54,95],bolt5:[290,0,54,95],bolt6:[348,0,54,95],bolt7:[406,0,54,95],wear0:[464,0,216,126],wear1:[684,0,162,173],wear2:[850,0,252,97],wear3:[1106,0,180,144],wear4:[1290,0,126,198],wear5:[0,202,234,126],strip:[0,332,1584,54],red:[0,390,976,119],redIn:[0,513,976,119],grey:[0,636,976,119],greyIn:[0,759,976,119]};
const pic=n=>{const i=new Image();i.decoding='async';i.onload=()=>{i.decode?.().catch(()=>{}).then(all)};i.src=n+V;return i},has=i=>i.complete&&i.naturalWidth>0;
const live=new Set();const all=()=>{for(const f of live)f()};const sheet=pic('plate-sheet.webp'),parts=pic('plate-parts.webp');
// The title's letters are fetched early as well, so that they never change while being read
document.fonts?.load('20px "ART-0 Stencil"').catch(()=>{});
const tmp=document.createElement('canvas'),row=document.createElement('canvas');
const dice=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return(h>>>0)/4294967296}};
const open=(c,w,h)=>{if(c.width<w)c.width=w;if(c.height<h)c.height=h;const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);return g};
// Lays a wide picture down as its two ends, which fade into each other in the middle. All sizes are in dots of the picture drawn
const ends=(g,im,sx,sy,sw,sh,dx,dy,dw,dh,q,bottom)=>{const f=Math.min(40*q,dw*.2),L=dw/2+f/2,k=dh/sh,e=Math.ceil(L),t=open(tmp,e,Math.ceil(dh));
 g.drawImage(im,sx,sy,L/k,sh,dx,dy,L,dh);t.drawImage(im,sx+sw-L/k,sy,L/k,sh,0,0,L,dh);const a=t.createLinearGradient(0,0,f,0);a.addColorStop(0,'#000');a.addColorStop(1,'#0000');t.globalCompositeOperation='destination-out';t.fillStyle=a;t.fillRect(0,0,f,Math.ceil(dh));g.drawImage(tmp,0,0,e,Math.ceil(dh),dx+dw-L,dy,e,Math.ceil(dh))};
const part=(g,n,x,y,w,h)=>{const a=AT[n];g.drawImage(parts,a[0],a[1],a[2],a[3],x,y,w,h)};
// One plate. w and h are in CSS pixels, s is how large its frame is, lines are the heights at which the red stripes cross it
const draw=(c,w,h,s,seed,lines)=>{const q=Math.min(2,Math.max(1,devicePixelRatio||1));s=Math.max(s,w/S,h/S);c.width=Math.round(w*q);c.height=Math.round(h*q);if(!has(sheet)||!has(parts))return;const g=c.getContext('2d'),W=c.width,H=c.height,u=s*q,D=S*K,o=dice(seed),f=Math.min(40*u,H*.2),T=H/2+f/2;
 ends(g,sheet,0,0,D,T/u*K,0,0,W,T,u);const r=open(row,W,Math.ceil(T));ends(r,sheet,0,D-T/u*K,D,T/u*K,0,0,W,T,u);const a=r.createLinearGradient(0,0,0,f);a.addColorStop(0,'#000');a.addColorStop(1,'#0000');r.globalCompositeOperation='destination-out';r.fillStyle=a;r.fillRect(0,0,W,f);g.drawImage(row,0,0,W,Math.ceil(T),0,H-T,W,Math.ceil(T));
 g.globalCompositeOperation='source-atop';
 // Wear gathers along the edges and leaves the middle alone
 const P=(W+H)/u,N=Math.min(7,Math.max(2,Math.round(P/260))),turn=o();for(let i=0;i<N;i++){const A=AT['wear'+(o()*6|0)],pw=A[2]/K*u,ph=A[3]/K*u;let t=((i+turn+o()*.35)/N%1)*2*(W+H),x,y;const d=(8+o()*10)*u;if(t<W)x=t,y=d;else if((t-=W)<H)x=W-d,y=t;else if((t-=H)<W)x=t,y=H-d;else x=d,y=t-W;g.globalAlpha=.55+o()*.45;g.drawImage(parts,...A,x-pw/2,y-ph/2,pw,ph)}g.globalAlpha=1;
 for(const y of lines){g.save();g.beginPath();g.rect(20.6*u,0,W-41.6*u,H);g.clip();const A=AT.strip,hh=30*u,x=20*u,ww=W-40*u;ends(g,parts,...A,x,y*q,ww,hh,u);g.restore()}
 const nx=Math.max(1,Math.round((W/u-20)/53)),ny=Math.max(1,Math.round((H/u-20)/53)),B=[];for(let i=0;i<=nx;i++){const x=10+(W/u-20)*i/nx,e=i===0?6:i===nx?-6:0;B.push([x+e,e?16:10],[x+e,H/u-(e?16:10)])}for(let i=1;i<ny;i++)B.push([10,10+(H/u-20)*i/ny],[W/u-10,10+(H/u-20)*i/ny]);
 const gone=o()<.75?4+(o()*(B.length-4)|0):-1;B.forEach(([x,y],i)=>part(g,'bolt'+(i===gone?7:o()*7|0),(x-13)*u,(y-13)*u,26*u,46*u));g.globalCompositeOperation='source-over'};
// One button in its well, up or pressed in
const cap=(c,w,h,red,down)=>{const q=Math.min(2,Math.max(1,devicePixelRatio||1)),s=Math.max(h/44,w/520),m=11*h/44;c.width=Math.round((w+2*m)*q);c.height=Math.round((h+2*m)*q);c.style.inset=-m+'px';c.style.width=w+2*m+'px';c.style.height=h+2*m+'px';if(!has(parts))return;const A=AT[(red?'red':'grey')+(down?'In':'')];ends(c.getContext('2d'),parts,...A,0,0,c.width,c.height,q*s)};
const under=(e,k)=>{let c=e.querySelector(':scope>canvas.'+k);if(!c){c=document.createElement('canvas');c.className=k;c.setAttribute('aria-hidden','true');e.prepend(c)}return c};
const seen=new WeakMap(),watch=new ResizeObserver(L=>{for(const{target:e}of L)seen.get(e)?.()}),follow=(e,f)=>{seen.set(e,f);watch.observe(e);f()};
const shown=e=>e.isConnected&&e.offsetWidth>0;
const button=b=>{if(seen.has(b))return;let last='';const f=()=>{if(!shown(b))return;const k=[b.offsetWidth,b.offsetHeight,b.classList.contains('hot'),b.held||b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true',has(parts),devicePixelRatio].join();if(k===last)return;last=k;const a=k.split(',');cap(under(b,'cap'),+a[0],+a[1],a[2]==='true',a[3]==='true')};
 b.classList.add('worn');follow(b,f);const hold=v=>{b.held=v;f()};b.addEventListener('pointerdown',()=>hold(true));for(const k of['pointerup','pointerleave','pointercancel'])b.addEventListener(k,()=>hold(false));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')hold(true)});b.addEventListener('keyup',()=>hold(false));b.addEventListener('blur',()=>hold(false));new MutationObserver(f).observe(b,{attributes:true,attributeFilter:['aria-selected','aria-pressed','class']})};
// Makes a pop-up into a plate, and its buttons into caps. Calling it again only looks for what is new. Anything marked .bare is left as it is
const on=(e,seed='')=>{e.classList.add('plated');const c=under(e,'plate');let last='';const f=()=>{for(const g of live)if(!g.e.isConnected)live.delete(g);if(!shown(e))return;const r=e.getBoundingClientRect(),z=e.offsetWidth/r.width||1,s=parseFloat(getComputedStyle(e).getPropertyValue('--s'))||1,L=[...e.querySelectorAll('[data-stripe]')].filter(shown).map(t=>Math.round((t.getBoundingClientRect().bottom-r.top)*z+e.scrollTop*0)),k=[e.offsetWidth,e.offsetHeight,s,L,has(sheet)&&has(parts),devicePixelRatio].join();for(const b of e.querySelectorAll('button:not(.bare,#scopeb)'))button(b);if(k===last)return;last=k;draw(c,e.offsetWidth,e.offsetHeight,s,seed,L);e.classList.toggle('dry',!has(sheet)||!has(parts))};
 f.e=e;live.add(f);follow(e,f);for(const b of e.querySelectorAll('button'))if(seen.has(b)){const g=seen.get(b);g.e=b;live.add(g)}for(const t of e.querySelectorAll('[data-stripe]'))follow(t,f);return f};
return{on,button,ready:()=>has(sheet)&&has(parts)}})();
