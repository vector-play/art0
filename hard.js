'use strict';
// The harder look. ART-0 as a working machine and a field that is barely there. The stone people are in cairns.js.
// Everything is drawn in the game's own units. The hull box, gun length, pivot and field radius are unchanged, so the physics is too.
window.Hard=(()=>{
const TAU=Math.PI*2;
const lin=(q,x0,y0,x1,y1,...c)=>{const k=q.createLinearGradient(x0,y0,x1,y1);c.forEach((v,i)=>k.addColorStop(i/(c.length-1),v));return k};
const path=(q,p)=>{q.beginPath();p.forEach((a,i)=>i?q.lineTo(a[0],a[1]):q.moveTo(a[0],a[1]));q.closePath()};
const line=(q,c,w,...p)=>{q.strokeStyle=c;q.lineWidth=w;q.beginPath();p.forEach((a,i)=>i?q.lineTo(a[0],a[1]):q.moveTo(a[0],a[1]));q.stroke()};
const disc=(q,x,y,r,f)=>{q.fillStyle=f;q.beginPath();q.arc(x,y,r,0,TAU);q.fill()};
// The parts are kept large. A browser that shrinks one a long way in a single step reads only a few of its rows and columns, and the fine lines
// break up into stripes. So each part also keeps halved copies of itself, and the nearest one that is still big enough is drawn
const SIZES=new WeakMap(),shrink=(g,c,x,y,w,h)=>{const m=g.getTransform(),px=Math.max(Math.hypot(m.a,m.b)*w,Math.hypot(m.c,m.d)*h*c.width/c.height);let L=SIZES.get(c);if(!L)SIZES.set(c,L=[c]);let i=0;
 while(L[i].width/2>=px&&L[i].width>8&&L[i].height>8){if(!L[i+1]){const s=L[i],n=document.createElement('canvas');n.width=Math.ceil(s.width/2);n.height=Math.ceil(s.height/2);n.getContext('2d').drawImage(s,0,0,n.width,n.height);L.push(n)}i++}
 g.drawImage(L[i],x,y,w,h)};
// The parts come from carriage.js
let hull,gun,tur,wheel,sprk;
// The track is a closed loop of separate links, so it can run
const LOOP=(()=>{const P=[],add=(x,y)=>P.push([x,y]),arc=(cx,cy,r,a,b)=>{for(let i=0;i<=10;i++){const t=a+(b-a)*i/10;add(cx+Math.cos(t)*r,cy+Math.sin(t)*r)}};
 arc(46,-16.5,8.4,-Math.PI/2,.95);add(34,-1.9);add(-34,-1.9);arc(-46,-16.5,8.4,Math.PI-.95,Math.PI*1.5);for(let x=-38;x<46;x+=6)add(x,-24.9+Math.sin((x+38)/84*Math.PI*3)**2*1.5);return P})();
const LEN=(()=>{let s=0;const L=[0];for(let i=0;i<LOOP.length;i++){const a=LOOP[i],b=LOOP[(i+1)%LOOP.length];s+=Math.hypot(b[0]-a[0],b[1]-a[1]);L.push(s)}return L})(),TOTAL=LEN[LEN.length-1];
const along=d=>{d=((d%TOTAL)+TOTAL)%TOTAL;let i=0;while(LEN[i+1]<d)i++;const a=LOOP[i],b=LOOP[(i+1)%LOOP.length],t=(d-LEN[i])/(LEN[i+1]-LEN[i]);return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]};
const track=(g,roll)=>{const n=62,p=TOTAL/n;for(let i=0;i<n;i++){const[x,y,a]=along(i*p+roll);g.save();g.translate(x,y);g.rotate(a);const top=Math.cos(a)>0;if(links){const c=links[(i*5+(i>>2))%4+(top?4:0)],k=p/4.3;shrink(g,c,-2.7*k,-2.5,5.4*k,4.4);if(!top){g.fillStyle='#0a070a94';g.fillRect(-p*.5,-1.3,p*1.01,2.5);if((i*5+(i>>2))%4!==2)g.fillRect(-.78*k,-2.35,1.56*k,1.05)}g.restore();continue}g.fillStyle='#0d0b0a';g.fillRect(-p*.5,-1.5,p*1.02,3);g.fillStyle=top?'#5d5950':'#3a3631';g.fillRect(-p*.4,-1.25,p*.74,2.1);g.fillStyle=top?'#a8a18d':'#6a6355';g.fillRect(-p*.4,-1.25,p*.74,.45);g.fillStyle='#24211e';g.fillRect(-p*.16,-2.3,p*.3,1.1);g.restore()}};
// Drawn small, a fine line looks sharp when it falls on a row of pixels and faint when it falls between two, so it pulses as the camera drifts.
// So the whole machine is first drawn several times larger, in step with the screen's pixels, and then halved down to size. Every pixel is a true average
// of what lies under it, and keeps its weight wherever the machine stands. box holds left, top, right and bottom in the machine's own units
const pads=[];
const steady=(g,box,f,own)=>{const m=g.getTransform(),k=Math.hypot(m.a,m.b),n=k<2?2:k<4?1:0;if(!n&&!own)return f(g);
 const X=[],Y=[];for(const x of[box[0],box[2]])for(const y of[box[1],box[3]]){X.push(m.a*x+m.c*y+m.e);Y.push(m.b*x+m.d*y+m.f)}
 const x0=Math.floor(Math.min(...X))-2,y0=Math.floor(Math.min(...Y))-2,w=Math.ceil(Math.max(...X))+2-x0,h=Math.ceil(Math.max(...Y))+2-y0;let S=1<<n;
 const pad=(i,W,H)=>{const c=pads[i]??=document.createElement('canvas');if(c.width<W||c.height<H){c.width=Math.max(c.width,W+32&~7);c.height=Math.max(c.height,H+32&~7)}const q=c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,W+2,H+2);return q};
 let q=pad(n,w*S,h*S);q.save();q.setTransform(m.a*S,m.b*S,m.c*S,m.d*S,(m.e-x0)*S,(m.f-y0)*S);f(q);q.restore();
 for(let i=n;i>1;i--,S/=2){q=pad(i-1,w*S/2,h*S/2);q.drawImage(pads[i],0,0,w*S,h*S,0,0,w*S/2,h*S/2)}
 g.save();g.setTransform(1,0,0,1,0,0);const z=n?2:1;g.drawImage(pads[z-1],0,0,w*z,h*z,x0,y0,w,h);g.restore()};
// cast means that the shadow is already down. o holds x, y, tilt, a (gun angle), kick, roll, back (the reversing light, 0 to 1), lamp (0 to 1), beacon (0 or 1), dim (0 to 1)
let links=null,cover=null,lens=null,mast=null,tail=null,jets=null,door=null;// The jets stay shut away in the hull. k goes from 0, stowed, to 1, out. The plates fall open on their hinges first, then the bells run down behind the edge
// of the hull and stop with a knock. Each plate is its hinge, its angle shut, and how far it swings
const HULL=[[-52,-31],[-47,-43],[31,-43],[55,-31.5],[52,-25],[-51,-25]],PLATES=[[-52.5,-26,Math.PI/2,1.75,.60],[-9.3,-24.7,0,1.62,1],[11.5,-24.7,Math.PI,-1.62,1],[43.4,-24.7,0,1.75,.84]];
const drop=(g,k)=>{const ease=u=>u*u*(3-2*u),c=(a,b)=>Math.min(1,Math.max(0,(k-a)/(b-a)));
 if(k>.12){g.save();g.beginPath();g.rect(-72,-33,144,40);HULL.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip('evenodd');g.beginPath();g.rect(-72,-33,144,40);for(const[a,b]of[[-52,-31],[-30.4,-10],[11.6,32]]){g.moveTo(a,-31.2);g.lineTo(b,-31.2);g.lineTo(b,-20.4);g.lineTo(b-2,-18.8);g.lineTo(a+2,-18.8);g.lineTo(a,-20.4);g.closePath()}g.clip('evenodd');
  Carriage.JET.forEach(([,,d],i)=>{const u=c(.16+.04*(i%2),.94+.06*(i%2)),q=(1-ease(u)-.055*Math.sin(Math.min(1,Math.max(0,(u-.72)/.28))*Math.PI))*(i%3?15:21);if(u<=0)return;const[x0,x1]=[[-66,-42],[-16,1.1],[1.1,18],[40,66]][i],X=-Math.sin(d)*q,Y=-Math.cos(d)*q;g.save();g.translate(X,Y);g.beginPath();g.rect(x0,-33,x1-x0,26);g.clip();shrink(g,jets,-65,-33,130,24);g.restore()});
  // The edge they come out from under throws its shadow on them
  g.globalCompositeOperation='source-atop';g.strokeStyle='#05030438';for(const w of[1.4,3,5]){g.lineWidth=w;g.beginPath();g.moveTo(-10,-25);g.lineTo(11.6,-25);g.moveTo(32,-25);g.lineTo(51,-25);g.stroke()}g.restore()}
 PLATES.forEach(([x,y,a,w,z],i)=>{const u=c(.02*i,.42+.03*i),t=ease(u)+.07*Math.sin(Math.min(1,Math.max(0,(c(.3,.8))))*Math.PI*2)*(1-c(.3,.8));g.save();g.translate(x,y);g.rotate(a+w*t);if(i===2)g.scale(1,-1);g.scale(z,1);shrink(g,door,-2,-2.5,14,5);g.restore()})};
const machine=(g,o)=>{const fine=Carriage.parts();if(!fine)return;if(hull!==fine.hull||tur!==fine.tur)({hull,tur,gun,wheel,sprk,cover,links,lens,mast,tail,jets,door}=fine);const up=o.up||0;g.save();g.globalAlpha*=Carriage.shown();g.translate(o.x,o.y);
 if(up<300&&!o.cast){g.save();g.globalAlpha*=1-up/300;g.scale(1,.09);const k=g.createRadialGradient(-6,8,20,-10,8,82);k.addColorStop(0,'#040203e0');k.addColorStop(.6,'#04020390');k.addColorStop(1,'#04020300');g.fillStyle=k;g.beginPath();g.arc(-10,8,82,0,TAU);g.fill();g.restore()}
 g.translate(0,-up);g.rotate(o.tilt||0);
 const a=o.a-(o.tilt||0),tx=Math.cos(a)*84,ty=-50+Math.sin(a)*84;steady(g,[Math.min(-68,tx-8),Math.min(-87,ty-8),Math.max(60,tx+8),4],g=>{
 g.save();g.translate(0,-50);g.rotate(a);if(Math.abs(a)>Math.PI/2)g.scale(1,-1);shrink(g,gun,-(o.kick||0)*9,-12,92,24);g.restore();
 shrink(g,tur,-30,-70,60,34);
 shrink(g,hull,-65,-80,130,84);shrink(g,mast,-42,-88,16,46);shrink(g,lens[(o.lamp??1)?1:0],44.5,-43.6,8,9);shrink(g,tail[0],-59.65,-31.4,4,6);if(o.back>.01){const q=g.globalAlpha;g.globalAlpha=q*Math.min(1,o.back*1.25);shrink(g,tail[1],-59.65,-31.4,4,6);g.globalAlpha=q}
 const r=o.roll||0;const put=(c,x,y,k,n)=>{g.save();g.translate(x,y);g.save();g.rotate(r/7.1+n*1.9);shrink(g,c,-10*k,-10*k,20*k,20*k);g.restore();shrink(g,cover[n],-10*k,-10*k,20*k,20*k);g.restore()};
 put(sprk[0],46,-16.5,1,5);put(sprk[1],-46,-16.5,1,6);for(let i=0;i<5;i++)put(wheel[i],-31+i*15.5,-10.4,.98,i);track(g,r);
 // Skirts hang over the upper run of the track
 g.save();g.beginPath();for(const[x0,x1]of[[-52,-31],[-30.4,-10],[11.6,32]])g.rect(x0-.3,-31.4,x1-x0+.6,13);g.clip();shrink(g,hull,-65,-80,130,84);g.restore();drop(g,o.jets||0);
 // In low light the whole machine is shaded, and the lamps drawn after it are not
 if(o.dim){g.globalCompositeOperation='source-atop';g.globalAlpha=o.dim;g.fillStyle='#0f0a14';g.fillRect(-200,-200,400,400)}},o.dim);
 // The headlamp's light, and the one on the aerial
 const add=(X,Y,R,c,k)=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha=k;const q=g.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,c);q.addColorStop(.25,c+'55');q.addColorStop(1,c+'00');disc(g,X,Y,R,q);g.restore()};
 const L=o.lamp??1;if(L){const X=49.2,Y=-39.1;g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=L;shrink(g,lens[2],X,Y-42,168,84);
  const q=g.createRadialGradient(X,Y,0,X,Y,17);q.addColorStop(0,'#ffdca070');q.addColorStop(.12,'#ffcf8c48');q.addColorStop(.35,'#ffc07a1c');q.addColorStop(.65,'#ffb87008');q.addColorStop(1,'#ffb87000');disc(g,X,Y,17,q);
  // A few grains of dust cross the beam, slowly
  const t=performance.now()/1000,f=g.globalAlpha;g.fillStyle='#ffe9c4';for(let i=0;i<16;i++){const u=(i*.6180+t*(.006+.004*(i%3)))%1,x=6+u*95,y=(((i*.7548)%1)*2-1)*(1.5+x*.075)+Math.sin(t*.35+i*2)*1.5;g.globalAlpha=f*.55*Math.sin(u*Math.PI)*(.6+.4*Math.sin(t*.8+i));g.beginPath();g.arc(X+x,Y+y,.13+.07*(i%3),0,TAU);g.fill()}g.restore()}
 disc(g,-36,-84.3,.9,o.beacon?'#ffd9a0':'#6a2416');if(!o.beacon)disc(g,-36.25,-84.6,.28,'#b8644a');if(o.beacon)add(-36,-84,o.flare||9,'#ff9a50',.7);
 g.restore()};
// The white light behind ART-0 when it reverses. It lights the ground and the faces of the stones it reaches, and hangs in the dust up to them.
// rays are where it is stopped, and stones are the outlines it falls on, both in the game's own units. k is how bright the bulb is, 0 to 1
const reverse=(g,{x,y,tilt=0,k,at,rays,stones,ground,t=0})=>{if(!tail||k<.02)return;const warm=`255,${Math.round(190+54*k)},${Math.round(120+104*k)}`;g.save();
 g.globalCompositeOperation='color-dodge';const fall=(r,a)=>{const q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,`rgba(${warm},${a*k})`);q.addColorStop(.3,`rgba(${warm},${a*.62*k})`);q.addColorStop(.65,`rgba(${warm},${a*.2*k})`);q.addColorStop(1,`rgba(${warm},0)`);return q};
 // The outline is drawn in a little at a time, so that the light stops softly and inside the rough edge of the stone
 for(const d of stones.length?[1.5,2.4,3.3,4.2,5.1,6,7,8,9,10]:[]){g.save();g.beginPath();for(const V of stones){let X=0,Y=0;for(const p of V){X+=p.x/V.length;Y+=p.y/V.length}V.forEach((p,i)=>{const k=1-d/Math.max(10,Math.hypot(p.x-X,p.y-Y));i?g.lineTo(X+(p.x-X)*k,Y+(p.y-Y)*k):g.moveTo(X+(p.x-X)*k,Y+(p.y-Y)*k)});g.closePath()}g.clip();g.translate(at.x,at.y);g.fillStyle=fall(135,.05);g.fillRect(-150,-150,158,300);g.restore()}
 g.save();g.beginPath();g.rect(x-230,ground,240,60);g.clip();g.translate(x-88,ground+4);g.scale(1,.30);g.fillStyle=fall(74,.50);g.fillRect(-74,-74,148,148);g.restore();
 // The light in the dust
 g.globalCompositeOperation='lighter';g.save();g.beginPath();g.moveTo(at.x+1,at.y-16);for(const p of rays)g.lineTo(p.x,p.y);g.lineTo(at.x+1,at.y+16);g.closePath();g.clip();g.translate(x,y);g.rotate(tilt);g.globalAlpha=k;shrink(g,tail[2],-57.8-140,-28.4-50,140,110);
 // Dust off the tracks, rising and turning over in it
 g.fillStyle='#fff6e6';for(let i=0;i<22;i++){const u=(i*.6180+t*(.05+.03*(i%3)))%1,X=4+u*84,Y=(((i*.7548)%1)*2-1)*(2+X*.30)+X*.10+Math.sin(t*.9+i*2)*2-u*5;g.globalAlpha=k*.5*Math.sin(u*Math.PI)*(.55+.45*Math.sin(t*1.7+i));g.beginPath();g.arc(-57.8-X,-28.4+Y,.14+.09*(i%4),0,TAU);g.fill()}
 g.restore();g.translate(at.x,at.y);g.globalAlpha=k;const q=g.createRadialGradient(0,0,0,0,0,13);q.addColorStop(0,`rgba(${warm},.75)`);q.addColorStop(.14,`rgba(${warm},.34)`);q.addColorStop(.4,`rgba(${warm},.08)`);q.addColorStop(1,`rgba(${warm},0)`);disc(g,0,0,13,q);g.restore()};
// The field. No glass and no highlight, only a thin disturbance that thickens near the ground and where rock leans on it
const field=(g,o)=>{const{x,y,r,ground,power,hit=0,t=0}=o,low=power<=0,c=low?'#ff7a45':'#9d90e8';g.save();g.beginPath();g.rect(x-r-20,y-r-20,r*2+40,ground-(y-r-20));g.clip();g.globalCompositeOperation='lighter';
 // ribs, when given, say how hard the rock presses from left to right over the top (f) and how far the field has given there (x)
 const B=o.ribs,n=B?84:120,A=Math.asin(Math.min(1,(ground-y)/r)),rib=(a,k)=>{if(!B)return 0;let u=(a+Math.PI/2);u=(u+Math.PI*3)%(Math.PI*2)-Math.PI;const v=Math.max(0,Math.min(1,(u/2.1+1)/2))*(B.length-1),i=Math.min(B.length-2,v|0),e=v-i;return B[i][k]*(1-e)+B[i+1][k]*e},P=[];
 for(let i=0;i<=n;i++){const a=Math.PI-A+(Math.PI+2*A)*i/n,R=r-rib(a,'x')*8,f=rib(a,'f');P.push([x+Math.cos(a)*R,y+Math.sin(a)*R,a,f])}
 const q=g.createRadialGradient(x,y,r*.8,x,y,r);q.addColorStop(0,c+'00');q.addColorStop(1,c);g.globalAlpha=.07+hit*.35;g.fillStyle=q;g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fill();
 const M=g.getTransform(),thin=2/Math.hypot(M.a,M.b);g.lineCap='butt';for(let i=0;i<n;i++){const[X,Y,a,f]=P[i],[X1,Y1]=P[i+1],u=i/n,low2=Math.pow(Math.abs(u*2-1),3),fl=.5+.5*Math.sin(a*23+t*1.7)*Math.sin(a*9-t);g.strokeStyle=c;const lw=.7+f*1.9,wide=Math.max(lw,thin);g.lineWidth=wide;g.globalAlpha=lw/wide*Math.min(1,(.06+.15*fl+.5*low2)*(low?.5+.5*(Math.sin(t*31)>0):.5+.5*power/100)+hit*.8+f*.55);g.beginPath();g.moveTo(X,Y);g.lineTo(X1,Y1);g.stroke();
  // Where it is strained the light spreads inwards, and turns from violet towards white
  if(f>.25){g.strokeStyle=low?'#ffc0a0':'#e6e0ff';g.lineWidth=.8+f*.8;g.globalAlpha=(f-.25)*.9;g.stroke();g.strokeStyle=c;g.lineWidth=5+f*9;g.globalAlpha=(f-.25)*.17;g.stroke()}}
 g.restore()};
// soft (0 to 1) blurs it out, for something off the ground
const shadow=(g,x,y,w,a=.75,soft=0)=>{g.save();g.translate(x,y);g.scale(1,.11);const q=g.createRadialGradient(0,0,w*.25*(1-soft),0,0,w);q.addColorStop(0,`rgba(5,3,4,${a})`);q.addColorStop(.55,`rgba(5,3,4,${a*(.55-.25*soft)})`);q.addColorStop(1,'rgba(5,3,4,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,w,0,TAU);g.fill();g.restore()};
// The shadow of something above uneven ground. It is worked out in a small picture of two-unit squares fixed to the ground, so it can't shimmer, and drawn large,
// which also softens it. half is half the width of the thing, and belly(d) the height of its underside at d from the middle. floor(x,y) gives the ground there as
// base, and as y the top of whatever lies on it below y. w goes to 0 where a stone stands higher than y, since that one is beside the thing and not beneath it.
// The shadow is darkest where the two touch, and wider, softer and fainter as the gap grows
const CW=150,CH=150,CU=2;let sheet=null,dots=null;
const cast=(g,{x,half,belly,floor,dark=.88,lean=.22})=>{const X0=Math.floor((x-half-70)/CU)*CU,n=Math.min(CW,Math.ceil((half*2+120)/CU)),S=[],ss=t=>{t=t<0?0:t>1?1:t;return t*t*(3-2*t)};let lo=1e9,hi=-1e9,touch=0;
 const fall=(d,h)=>{const w=4+.42*h,k=-Math.min(46,lean*h);if(h>330)return 0;return ss((d+half-k+w)/(2*w))*ss((half+k+w-d)/(2*w))},deep=(a,h)=>a*(dark*(1-h/330)/(1+h/150)+(.96-dark)*Math.exp(-h/3.5)),long=h=>10+Math.min(12,h*.14);
 for(let i=0;i<n;i++){const X=X0+(i+.5)*CU,d=X-x,b=belly(Math.max(-half,Math.min(half,d))),f=floor(X,b),h=Math.max(0,f.y-b),H=Math.max(0,f.base-b),a=fall(d,h)*f.w,G=deep(fall(d,H),H);
  S.push({y:f.y,base:f.base,h,a,A:deep(a,h),T:long(h)+(f.grit||0),G,U:long(H)});if(a<.01&&G<.01)continue;touch=Math.max(touch,a*Math.exp(-h/3.5));lo=Math.min(lo,h<30?Math.min(b,f.y):f.y);hi=Math.max(hi,f.base)}
 if(hi<lo)return;
 // The steep side of a stone turns away from what is above it
 for(let i=1;i<n-1;i++){const k=Math.abs(S[i+1].y-S[i-1].y)/(CU*2);S[i].A*=1/(1+k*k*.9)}
 if(!sheet){sheet=document.createElement('canvas');sheet.width=CW;sheet.height=CH;dots=sheet.getContext('2d').createImageData(CW,CH)}
 const Y0=Math.floor((lo-4)/CU)*CU,m=Math.min(CH,Math.ceil((hi+24-Y0)/CU)),D=dots.data;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){const q=S[i],Y=Y0+(j+.5)*CU,d=Y-q.y,e=Y-q.base;let v=0;
  if(d>-1&&e<1){const t=d/q.T;if(t<1)v=q.A*(1-Math.pow(Math.max(0,t),1.5))*Math.min(1,(d+1)/2)}else if(d<=-1&&q.h<30&&d>-q.h-1)v=q.a*touch*.55*Math.pow(1-q.h/30,1.5);
  if(e>-1){const t=e/q.U;if(t<1)v=Math.max(v,q.G*(1-Math.pow(Math.max(0,t),1.5))*Math.min(1,(e+1)/2))}
  const o=(j*CW+i)*4;D[o]=5;D[o+1]=3;D[o+2]=4;D[o+3]=v*255}
 sheet.getContext('2d').putImageData(dots,0,0,0,0,n,m);g.drawImage(sheet,0,0,n,m,X0,Y0,n*CU,m*CU)};
return{cast,shrink,reverse,machine,field,shadow}})();
