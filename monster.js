'use strict';
// The monster of level 5. It is stone of Tor that has got up, with no face, no eyes and nothing of a Cairn in it
// p is how it holds itself, every part from 0 to 1. rear (drawn up before a blow), hit (the blow), shy (driven back by the ringing wall), still (calmed, and sunk in the pool with little of it showing), load (a stone taken up to throw), fling (the throw)
window.Monster=(()=>{
const TAU=Math.PI*2,sin=Math.sin,cos=Math.cos,lerp=(a,b,t)=>a+(b-a)*t,rn=(i,k=0)=>{const v=sin(i*127.1+k*311.7+1.3)*43758.5;return v-Math.floor(v)};
// A tapering piece along a bent line. L holds x, y and half the width
const along=(L,tip)=>{const a=[],b=[];L.forEach((p,i)=>{const q=L[Math.max(0,i-1)],r=L[Math.min(L.length-1,i+1)],l=Math.hypot(r[0]-q[0],r[1]-q[1])||1,nx=-(r[1]-q[1])/l,ny=(r[0]-q[0])/l;a.push([p[0]+nx*p[2],p[1]+ny*p[2]]);b.unshift([p[0]-nx*p[2],p[1]-ny*p[2]])});if(tip)a.push(tip);return a.concat(b)};
const turnAt=(P,x,y,a)=>{const c=cos(a),n=sin(a);return P.map(([u,v])=>[x+u*c-v*n,y+u*n+v*c])};
const KIND={
 // 1. The Organ. A sheaf of basalt columns that leans over like a wave about to break
 organ(p,ph,t,out){const N=10,curl=lerp(lerp(lerp(1.25+.10*sin(ph),-.10,p.rear),2.35,p.hit),.0,p.still)-1.15*p.shy-.45*p.load+1.0*p.fling,lean=.10-.22*p.rear+.34*p.hit-.34*p.shy-.12*p.load+.3*p.fling;let tip=null;
  const col=(i,z)=>{const u=i/(N-1),wave=Math.max(0,sin(ph-u*4.2))*7*(1-p.still)*p.walk,bx=74-132*u+(z?9:0)+(p.shy*26*(u-.2)),rise=Math.pow(sin(Math.PI*Math.min(1,.16+u*.80)),.8),H=(62+238*rise)*(.86+.22*rn(i,z))*(z?.94:1)*(1+.10*p.rear)*(1-.10*p.shy),k=(u>.86?.45:1)*(.62+.5*u),w=(13.4-3*Math.abs(u-.5))*(z?1.05:1),sh=(p.shy*sin(t*23+i*2)*.02)+(1-p.still)*sin(t*.9+i*.8)*.012;
   const L=[];let x=bx,y=-wave,a=lean*(.4+u)+sh;L.push([x,y+(wave?0:5),w*1.14]);const n=5;for(let j=1;j<=n;j++){const s=j/n;a+=curl*k*1.9*s*s/n*1.84+(rn(i*7+j,z)-.5)*.05;x-=sin(a)*H/n;y-=cos(a)*H/n;L.push([x,y,w*(1-.26*s)])}
   const e=L[n],f=(rn(i,5)-.5)*w*1.2,T=[e[0]-sin(a)*w*(.6+rn(i,6))+cos(a)*f,e[1]-cos(a)*w*(.6+rn(i,6))+sin(a)*f*-1];if(i===6&&!z)tip=[L[n-1][0]-cos(a)*34,L[n-1][1]+sin(a)*34,a];
   const d=z?.42:.74+.34*rn(i,2);out.push({v:along(L,T),c:[bx,-H*.5],a:-lean*.5+(rn(i,z+12)-.5)*1.5,r:w*1.3,mat:8,tint:[d*1.02,d*.92,d*.98],rough:1.3,round:.03,seed:rn(i,z+3),glow:z?[1,.26,.06,.55+.35*p.rear]:0})};
  for(const i of[0,2,4,5,6,7])col(i,1);for(const i of[0,1,2,3,4,5,6,7])col(i,0);
  // Broken stubs at its foot
  for(let i=8;i<N;i++)col(i,0);for(let i=0;i<5;i++){const x=-74+i*38+rn(i,9)*10,h=14+16*rn(i,8);out.push({v:[[x-15,5],[x-11,-h],[x+2,-h-7],[x+13,-h*.7],[x+17,5]],c:[x,-8],r:14,mat:8,tint:[.66,.60,.64],rough:1.4,round:.04,seed:rn(i,11)})}
  return{hold:[tip[0],tip[1]+14],ember:[-34,-105,105,.55]}},
 // 2. The Harrow. Long and low. A ploughshare of worn slate, with plates lapped like a roof behind it and blades of black glass standing between them
 harrow(p,ph,t,out){const N=11,chain=[];let x=226,y=-44+3*Math.abs(sin(ph))*p.walk-2*p.walk;const up=Math.max(p.rear,p.load*.8,p.shy*.55),dip=sin(Math.PI*Math.min(1,p.load))*.045*(1-p.rear);
  for(let k=0;k<N;k++){const w=sin(ph-k*.75)*.085*p.walk;let a=w+(k<4?.09:0)-(k>7?.10:0);a+=up*(k>4&&k<9?[.35,.72,1.02,1.1][k-5]:k>=9?[.7,.15][k-9]:0);a-=p.hit*(k>7?.25:0);a+=p.still*(k<5?.16:-.17);a-=p.fling*(k>7?.9:0)+(k>7?dip:0);const l=(36+5*sin(k*.5))*(1-.30*p.still);chain.push([x,y,a]);x-=cos(a)*l;y-=sin(a)*l}
  const size=k=>.46+.92*Math.pow(sin(Math.PI*Math.min(1,.10+k/N*.82)),.8),dig=[];
  // Jointed legs, in two sets that take turns. A set comes down each time ph passes a multiple of pi
  const legs=z=>{for(let n=0;n<5;n++){const k=1+n*2-(z?0:0),[cx,cy]=chain[Math.min(N-2,k)],s=size(k),q=ph+((n+z)%2)*Math.PI,sw=-cos(q)*17*p.walk,li=Math.max(0,sin(q))*17*p.walk,air=Math.max(0,-cy-96),hx=cx+(z?-15:5),hy=cy+6*s,fx=hx+20+sw*-1+(z?-6:0)+air*.05,fy=air>6?hy+52*s:3-li,kx=lerp(hx,fx,.3)+24*s+4*sin(q),ky=lerp(hy,fy,.38)-7*s-li*.35,d=z?.42:1;
    out.push({v:along([[hx-4,hy-8,13*s],[lerp(hx,kx,.6),lerp(hy,ky,.6),11.5*s],[kx+2,ky+2,8.5*s]]),c:[hx,hy],a:.7,r:13*s,mat:13,tint:[.95*d,.90*d,.92*d],rough:1.2,round:.06,seed:rn(n,z+20)});
    out.push({v:[[kx-9*s,ky-8*s],[kx+4*s,ky-12*s],[kx+13*s,ky-2*s],[lerp(kx,fx,.55)+9*s,lerp(ky,fy,.55)],[fx+6*s,fy-7],[fx-3,fy+4],[fx-13*s,fy-3],[fx-6*s,fy-13*s],[lerp(kx,fx,.5)-7*s,lerp(ky,fy,.5)]],c:[kx,ky],a:1.3,r:12*s,mat:13,tint:[1.15*d,1.06*d,1.05*d],rough:1,round:.03,seed:rn(n,z+30)});
    if(!z&&air<6)dig.push([fx,0,Math.max(0,1-li/5)*p.walk*Math.max(0,cos(q)*.5+.5)])}};
  legs(1);
  const blade=(k,z)=>{const[cx,cy,a]=chain[k],s=size(k)*(z?.80:1),q=.84+.36*rn(k,4+z),rip=1+.15*sin(ph-k*.85)*p.walk+.34*p.rear+.22*p.shy-.22*p.still,H=92*s*q*rip,le=(.34+.16*rn(k,1)-.34*(p.rear+p.shy*.6)+.30*p.still)+.07*sin(ph-k*.85+1)*p.walk,c=rn(k,6+z),T=(u,v)=>[(u*(15-9*v)+le*H*v*(.55+.45*v)/1)*1,-10*s-H*v],
   P=[T(-1*s,0),T(-.98*s,.30),[T(-1.02*s,.46)[0]+2.5,T(0,.46)[1]],T(-.95*s,.52),T(-.8*s,.80),c<.45?T(-.55,.93):T(-.3,1),...(c<.45?[[T(-.1,.90)[0],T(0,.90)[1]],T(.35,.95)]:[T(.25,.97)]),T(.55*s,.78),[T(.5*s,.66)[0]-2,T(0,.64)[1]],T(.8*s,.58),T(.95*s,.33),[T(.8*s,.25)[0]-1,T(0,.24)[1]],T(1.1*s,.02)];
   out.push({v:turnAt(P,cx+(z?13:0),cy,-a),c:turnAt([[le*H*.3,-10*s-H*.45]],cx+(z?13:0),cy,-a)[0],a:-a+.35,r:15*s,mat:12,tint:z?[.55,.55,.6]:[1,1,1],rough:.55,round:.0,seed:rn(k,7+z)})};
  for(const k of[2,4,5,7,9])blade(k,1);
  for(let k=0;k<N;k++){const[cx,cy,a]=chain[k],s=size(k),b=-a,st=1-.24*p.still,A=(P,o)=>out.push({v:turnAt(P.map(([u,v])=>[u*st,v]),cx,cy,b),c:[cx,cy],a:b,r:24*s,rough:1.5,round:.03,...o});
   // The flank below, then the blade, then the plate lapped over the foot of the one behind it
   A([[-30*s,2*s],[-20*s,-10*s],[24*s,-10*s],[40*s,0],[33*s,12*s],[12*s,20*s],[-4*s,17*s],[-22*s,14*s]],{mat:13,tint:[.62,.58,.62],seed:rn(k,3)});
   if(k&&k<N-1)blade(k,0);
   const P=[[-31*s,4*s],[-30*s,-10*s],[-17*s,-21*s],[6*s,-25*s],[30*s,-23*s],[(50+8*rn(k,8))*s,-17*s],[43*s,-9*s],[(47+6*rn(k,9))*s,-3*s],[34*s,3*s],[22*s,2*s],[6*s,8*s],[-12*s,5*s]];
   A(P.map(([u,v])=>[u+4,v+5]),{mat:9,r:7,glow:[0,0,0,.85],rough:0,round:0,seed:0});A(P,{mat:13,tint:[1.0+.35*rn(k,2),.95+.28*rn(k,2),.95+.22*rn(k,2)],seed:rn(k,5),rough:1.9})}
  legs(0);
  // The head. Heavy and blind, a brow over a share worn bright by the ground, and a jaw under it edged with broken glass
  const hx=x+14,hy=y+2,ha=-(chain[N-1][2]-.10+.25*p.load),g=.10+.30*Math.max(p.rear,p.load*(1-p.fling)*.42)+.16*p.shy-.06*p.still,U=P=>turnAt(P,hx,hy,ha+g*.45),J=P=>turnAt(turnAt(P.map(([u,v])=>[u-22,v-8]),0,0,-g*1.25).map(([u,v])=>[u+22,v+8]),hx,hy,ha),H=(v,o)=>out.push({v,c:[hx,hy],a:ha,r:34,mat:13,rough:1.6,round:.03,...o});
  H(U([[30,-10],[-60,-4],[-84,14],[-40,30],[20,28]]),{mat:8,tint:[.16,.14,.17],seed:.2});
  const tooth=(F,x,y,h,w,i)=>out.push({v:F([[x-w,y],[x-w*.2,y+h*.6],[x+w*.15,y+h],[x+w*.5,y+h*.5],[x+w,y]]),c:F([[x,y+h*.5]])[0],a:ha,r:7,mat:12,tint:[1.3,1.3,1.3],rough:.3,round:0,seed:rn(i,41)});
  for(let i=0;i<4;i++)tooth(J,-80+i*19,36-i*5,-(22+7*rn(i,40)),6.5,i);
  H(J([[38,4],[22,-4],[2,8],[-34,16],[-78,24],[-112,38],[-118,48],[-96,55],[-60,53],[-44,58],[-20,48],[10,42],[34,26]]),{tint:[.92,.85,.84],seed:.31,round:.04});
  for(let i=0;i<5;i++)tooth(U,-88+i*18,6+i*1.5,18+8*rn(i,42),6.5,i+9);
  const skull=[[46,2],[52,-26],[40,-44],[8,-54],[-26,-50],[-54,-35],[-96,-14],[-142,15],[-146,24],[-128,29],[-98,22],[-74,24],[-56,15],[-28,20],[-6,13],[22,20]];
  H(U(skull.map(([u,v])=>[u+3,v+7])),{mat:9,r:8,glow:[0,0,0,.8],rough:0,round:0});H(U(skull),{tint:[1.15,1.06,1.03],seed:.62,rough:2});
  // The share, ground down to bright stone, with nicks out of its edge
  H(U([[-70,-22],[-100,-12],[-146,14],[-150,25],[-131,31],[-120,26],[-108,29],[-92,20],[-84,4]]),{tint:[1.95,1.78,1.66],seed:.44,rough:1.2,r:20,c:U([[-112,10]])[0]});
  // The brow, a thick slab, with a second laid back over the neck
  const br=[[70,-58],[44,-60],[10,-70],[-28,-62],[-62,-38],[-58,-28],[-30,-36],[-8,-34],[18,-42],[46,-38]];H(U(br.map(([u,v])=>[u+1,v+8])),{mat:9,r:8,glow:[0,0,0,.9],rough:0,round:0});H(U(br),{tint:[1.35,1.24,1.2],seed:.83,rough:1.8,c:U([[4,-50]])[0]});
  if(!up&&p.walk)dig.push([U([[-128,30]])[0][0],0,.5*p.walk]);
  const mouth=U([[-74,20]])[0],ground=-20,hl=Math.min(1,p.load*4);return{hold:[mouth[0],lerp(ground,mouth[1]+2,hl*hl*(3-2*hl))],ember:null,dig}},
 // 3. The Gate. A hanging mass on four pillars, with a fringe of stone teeth under it. It walks over a house and sits down
 gate(p,ph,t,out){const up=34*p.rear,drop=96*p.hit+58*p.still+16*p.shy,tilt=.34*p.rear-.16*p.hit-.30*p.shy+.14*p.load-.26*p.fling,bob=Math.abs(sin(ph))*6*p.walk,cx=-6*sin(ph)*p.walk+30*p.shy-16*p.hit,cy=-176-up*.6+drop-bob,B=P=>turnAt(P,cx,cy,tilt);
  const leg=(hx,hy,f,near)=>{const q=ph+f,st=sin(q)*26*p.walk,li=Math.max(0,cos(q))*24*p.walk,fr=hx<0,[[ax,ay]]=B([[hx,hy]]),ra=fr?p.rear:0,gx=(hx<0?-92:88)+(near?0:20)+st+(hx<0?-20:20)*(p.hit+p.still*.6)+ra*-34+p.shy*(fr?34:22),gy=3-li-ra*112,w=near?1:.9;
   const kx=lerp(ax,gx,.55)+(fr?-9:9)-ra*20,ky=lerp(ay,gy,.52),d=near?1:.40;
   out.push({v:along([[ax,ay-16,33*w],[lerp(ax,kx,.55),lerp(ay,ky,.55),31*w],[kx,ky+14,23*w]]),c:[ax,ay],a:tilt,r:30,mat:0,tint:[.33*d,.31*d,.37*d],rough:2.4,round:.05,seed:rn(hx,f)});
   out.push({v:[[kx-25*w,ky-10],[kx+24*w,ky-14],[gx+17*w,gy-26],[gx+30*w,gy-4],[gx+26*w,gy+2],[gx+8,gy-4],[gx-4,gy+3],[gx-16,gy-4],[gx-34*w,gy+2],[gx-24*w,gy-24]],c:[kx,ky],r:28,mat:0,tint:[.42*d,.39*d,.45*d],rough:2,round:.04,seed:rn(hx,f+3)})};
  leg(-74,20,2.2,0);leg(70,26,5.3,0);
  const heat=.55+.45*p.rear+.25*p.load-.45*p.still;
  out.push({v:B([[-84,-6],[-60,-30],[0,-36],[62,-28],[84,-4],[60,26],[20,38],[-26,40],[-62,48]].map(([x,y])=>[x,y+14])),c:[cx,cy],a:tilt,r:46,mat:10,rough:1.6,round:.08,seed:.4,tint:[1,1,1],glow:[1,.34,.07,1.5*heat]});
  const T=9;for(let i=0;i<T;i++){const u=i/(T-1)*2-1,x=u*66-6,y=34+8*(1-u*u),len=(50+46*rn(i,1))*(1.15-.25*u)*(1+.12*p.rear),pinch=p.load*(1-p.fling),sw=sin(t*1.3+i)*.03+sin(ph+i*.5)*.05*p.walk-u*.30*pinch-.7*p.fling*(1-Math.abs(u))+.35*p.load*(1-p.fling),[[ax,ay]]=B([[x,y-14]]),a=sw+tilt*.3;
   const fl=Math.min(len,-ay+2);out.push({v:turnAt([[-15,-4],[13,-6],[9,fl*.45],[1+4*rn(i,3),fl],[-10,fl*.5]],ax,ay,a),c:[ax,ay],a,r:15,mat:8,tint:[.60,.54,.58],rough:1.2,round:.03,seed:rn(i,4)})}
  out.push({v:B([[-128,42],[-146,8],[-138,-44],[-104,-84],[-58,-98],[-6,-90],[44,-64],[92,-40],[122,-6],[124,40],[92,54],[66,30],[22,16],[-28,18],[-66,30],[-92,56]]),c:[cx,cy],a:tilt,r:80,mat:0,tint:[.34,.33,.40],rough:3.4,round:.03,seed:.77});
  for(const[x,y,w,h,q]of[[-84,-74,40,30,-.12],[-22,-84,34,24,.12],[36,-62,34,22,.28]])out.push({v:B(turnAt([[-w,16],[-w*.9,-h*.3],[-w*.35,-h],[w*.45,-h*.82],[w,-h*.1],[w*1.05,16]],x,y,q)),c:[cx,cy],a:tilt,r:30,mat:0,tint:[.40,.38,.45],rough:2.6,round:.04,seed:rn(x)});
  leg(-96,22,0,1);leg(88,26,3.1,1);
  const sw=p.load*(1-p.fling)*.5-p.fling*1.0,[[qx,qy]]=B([[0,0]]);return{hold:[qx+sin(sw)*110,Math.min(-24,qy+cos(sw)*104)],ember:[cx,cy+34,120,.55*heat]}}};
// stone paints one piece. dir is 1 when it faces left
const ZERO={walk:0,rear:0,hit:0,shy:0,still:0,load:0,fling:0},pics={};
// Stored pictures. Every part is painted once, with the shadows that fall on it, and after that it is only moved, turned and stretched to where its corners are.
// Call ready before Paint.begin. s is the scale in real pixels. look is anything that says how the light is, and a new one paints them afresh
const ready=(kind,s,look='')=>{const old=pics[kind];if(old&&old.look===look&&s<=old.s*1.02&&s>old.s*.45)return old;if(!window.Paint?.ok)return null;
 const S=s*1.12,out=[],W=Paint.cv.width,H=Paint.cv.height,pad=3/S,pages=[],L=[];KIND[kind]({...ZERO,walk:1},.8,0,out);
 const jobs=out.map((q,i)=>{if(q.mat===9)return null;const X=q.v.map(v=>v[0]),Y=q.v.map(v=>v[1]),x0=Math.min(...X)-pad,y0=Math.min(...Y)-pad,x1=Math.max(...X)+pad,y1=Math.max(...Y)+pad;
  return{i,q,x0,y0,x1,y1,w:Math.ceil((x1-x0)*S),h:Math.ceil((y1-y0)*S)}}).filter(Boolean).sort((a,b)=>b.h-a.h);
 if(jobs.some(j=>j.w>W||j.h>H))return null;
 let px=0,py=0,row=0,bag=[];const turnOut=()=>{if(!bag.length)return;Paint.begin([S,0,0],[]);for(const j of bag){const dx=j.px/S-j.x0,dy=j.py/S-j.y0,lay=q=>Paint.stone(q.v.map(([x,y])=>({x:x+dx,y:y+dy})),{...q,c:{x:q.c[0]+dx,y:q.c[1]+dy}});lay(j.q);
    for(let k=j.i+1;k<out.length;k++){const q=out[k];if(q.mat===9&&q.v.some(v=>v[0]>j.x0-30&&v[0]<j.x1+30&&v[1]>j.y0-30&&v[1]<j.y1+30)){const v=clip(q.v,j);if(v.length>2)lay({...q,v})}}}
   const c=document.createElement('canvas');c.width=W;c.height=Math.min(H,py+row);c.getContext('2d').drawImage(Paint.cv,0,0);for(const j of bag)L[j.i].pg=c;pages.push(c);bag=[];px=py=row=0};
 for(const j of jobs){if(px+j.w>W){px=0;py+=row;row=0}if(py+j.h>H)turnOut();j.px=px;j.py=py;px+=j.w+1;row=Math.max(row,j.h+1);bag.push(j);
  const n=j.q.v.length;let mx=0,my=0,a=0,b=0,d=0;for(const[x,y]of j.q.v){mx+=x/n;my+=y/n}for(const[x,y]of j.q.v){a+=(x-mx)**2;b+=(x-mx)*(y-my);d+=(y-my)**2}const D=a*d-b*b;L[j.i]={px,py:j.py,w:j.w,h:j.h,x0:j.x0,y0:j.y0,mx,my,r:j.q.v.map(([x,y])=>[((x-mx)*d-(y-my)*b)/D,((y-my)*a-(x-mx)*b)/D])};L[j.i].px=j.px}
 turnOut();return pics[kind]={s,S,look,L,pages}};
// A shadow is cut to the box of the part it falls on, so that it never reaches the next picture
const clip=(v,j)=>{for(const[m,e,d]of[[0,j.x0,1],[0,j.x1,-1],[1,j.y0,1],[1,j.y1,-1]]){const o=[];v.forEach((p,i)=>{const q=v[(i+1)%v.length],a=(p[m]-e)*d,b=(q[m]-e)*d;if(a>=0)o.push(p);if(a*b<0){const u=a/(a-b);o.push([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u])}});v=o}return v};
// With pictures ready they go straight on g, which must already be in the game's own measure. Without them each part is handed to put as a stone
const draw=(g,kind,o,put)=>{const p={...ZERO,...o.p},out=[],k=o.s||1,d=o.dir||1,X=x=>o.x+x*k*d,Y=y=>o.y+y*k,r=KIND[kind](p,o.ph||0,o.t||0,out),P=g&&!o.live&&pics[kind];
 if(P){g.save();g.translate(o.x,o.y);g.scale(k*d,k);out.forEach((q,i)=>{const e=P.L[i];if(!e)return;const n=q.v.length;let cx=0,cy=0,a=0,b=0,c=0,f=0;for(let m=0;m<n;m++){const[x,y]=q.v[m],[u,v]=e.r[m];cx+=x/n;cy+=y/n;a+=x*u;c+=x*v;b+=y*u;f+=y*v}if(o.bend)cy+=o.bend(X(cx))/k;
   g.save();g.transform(a,b,c,f,cx-a*e.mx-c*e.my,cy-b*e.mx-f*e.my);g.drawImage(e.pg,e.px,e.py,e.w,e.h,e.x0,e.y0,e.w/P.S,e.h/P.S);g.restore()});g.restore()}
 else for(const q of out){let v=q.v.map(([x,y])=>({x:X(x),y:Y(y)}));if(o.bend){const h=o.bend(X(q.c[0]));v.forEach(n=>n.y+=h)}if(d<0)v.reverse();put(v,{...q,c:{x:X(q.c[0]),y:Y(q.c[1])},a:(q.a||0)*d,r:q.r*k})}
 return{n:out.length,dig:(r.dig||[]).map(([x,y,k])=>({x:X(x),y:Y(y),k})),hold:{x:X(r.hold[0]),y:Y(r.hold[1])},ember:r.ember&&{x:X(r.ember[0]),y:Y(r.ember[1]),r:r.ember[2]*k,a:r.ember[3]}}};
// Dust where the feet dig in, soft and low. r is what draw gave back
const dust=(g,r,t,calm)=>{if(calm)return;for(const[i,d]of r.dig.entries()){if(d.k<.05)continue;for(let j=0;j<5;j++){const u=(t*(.9+.13*j)+i*.37+j*.27)%1,R=(16+40*u)*(.7+.5*d.k),x=d.x+(j-2)*13+(14+9*j)*u,y=d.y-2-(9+6*j)*u,a=(.46*Math.min(1,d.k*1.8)*Math.min(1,u*8)*(1-u)).toFixed(3),q=g.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,'rgba(184,150,126,'+a+')');q.addColorStop(.5,'rgba(172,138,116,'+a*.45+')');q.addColorStop(1,'rgba(150,118,98,0)');g.fillStyle=q;g.beginPath();g.ellipse(x,y,R*1.5,R*.8,0,0,7);g.fill()}}};
return{draw,ready,dust,kinds:Object.keys(KIND)}})();
