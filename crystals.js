'use strict';
// The crystals. Three minerals, each grown as a cluster of uneven six-sided points on a piece of the rock it came from.
// Violet is amethyst, amber is smoky golden quartz, green is apatite. A ray is followed into the stone, bent, and out at the back, so the faces behind show through,
// the colour is deepest where the crystal is thickest, and the root is cloudy. Each picture is made once, in small pieces ahead of time.
window.Crystals=(()=>{
const TAU=Math.PI*2,C=matchMedia('(pointer:coarse)').matches,K=C?6:8,W=44,H=42,OX=-22,OY=-33,SUN=[.62,.50,.60],LOW=[.66,.52,-.54],ETA=1/1.54;
const {fbm,hash,ease,clamp,mix,late,work}=Wreck.kit,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},at=(o,d,t)=>[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// eat is how much of red, green and blue is lost along the way. tip is the slope of the end faces, flat cuts the point off square, as apatite's is
const KIND={field:{eat:[.185,.300,.105],milk:[.56,.50,.64],edge:[.84,.76,1],tip:.60,flat:0,slim:1.12,line:.5,seed:11,n:11,lamp:[150,92,255]},
 charge:{eat:[.066,.178,.450],milk:[.66,.56,.42],edge:[1,.84,.58],tip:.66,flat:0,slim:.86,line:.45,seed:47,n:10,lamp:[255,168,40]},
 mend:{eat:[.300,.125,.215],milk:[.48,.60,.52],edge:[.78,1,.86],tip:.86,flat:.90,slim:1.16,line:.35,seed:83,n:9,lamp:[56,232,138]}};
const point=(b,a,r,L,s,M)=>{const u=unit(cross(a,Math.abs(a[1])<.9?[0,1,0]:[1,0,0])),v=cross(a,u),P=[],t0=hash(s,1)*TAU,ct=M.tip,cp=Math.sqrt(1-ct*ct);
 for(let i=0;i<6;i++){const t=t0+i*TAU/6,n=[0,1,2].map(k=>u[k]*Math.cos(t)+v[k]*Math.sin(t));P.push({n,o:r*(.80+.34*hash(s,i+3)),side:1});P.push({n:[0,1,2].map(k=>n[k]*cp+a[k]*ct),o:L*ct*(i%2?1.0+.10*hash(s,i+20):.90+.09*hash(s,i+20))})}
 P.push({n:a.map(k=>-k),o:2});if(M.flat)P.push({n:a,o:L*M.flat*(.97+.06*hash(s,40))});
 // Old breaks healed inside it, each a cloudy sheet
 const rift=[0,1,2].map(i=>({n:unit([hash(s,50+i)-.5,hash(s,60+i)*.9-.2,hash(s,70+i)-.5]),o:(hash(s,80+i)-.35)*L*.45}));return{b,a,r,L,s,P,rift,mid:at(b,a,L*.5),R:L*.62+r+2}};
// One tall point leans, its neighbours crowd it on one side, and smaller ones have filled the gaps
const grow=(M,v)=>{const o=i=>hash(i+v*131,M.seed),L=[],way=v?-1:1;for(let i=0;i<M.n+7;i++){const big=i===0,mid=i<5,tiny=i>=M.n,side=(mid?i===4?-1:1:o(i+9)>.5?1:-1)*way,lean=big?-way*(.10+.12*o(3)):(mid?.12+.20*i*(.7+.6*o(i+10)):.40+.95*o(i+10))*side,z=(o(i+30)-.30)*(big?.25:1),h=big?21.5:mid?17.5-3*i+4*o(i+50):tiny?1.8+1.8*o(i+50):4+5*o(i+50);
  L.push(point([big?-way*1.5:side*(mid?.9+1.45*i*(.6+.5*o(i+70)):tiny?10*o(i+70):2.5+7*o(i+70)),tiny?2.3:3,(o(i+90)-.25)*5+(mid?0:tiny?3.4:2)],unit([Math.sin(lean),Math.cos(lean),z*.55]),(big?3.7:mid?1.75+1.25*o(i+110):tiny?.55+.45*o(i+110):1.0+.75*o(i+110))*M.slim,h,i*17+v*7+M.seed,M))}return L};
// Where a ray meets one point. Gives the way in, the way out and the faces it used
const hit=(o,d,c)=>{const q=[c.mid[0]-o[0],c.mid[1]-o[1],c.mid[2]-o[2]],m=dot(q,d);if(dot(q,q)-m*m>c.R*c.R)return null;let t0=-1e9,t1=1e9,i0=-1,i1=-1;const r=[o[0]-c.b[0],o[1]-c.b[1],o[2]-c.b[2]];for(let i=0;i<c.P.length;i++){const p=c.P[i],dn=dot(d,p.n),e=p.o-dot(r,p.n);if(Math.abs(dn)<1e-6){if(e<0)return null;continue}const t=e/dn;if(dn>0){if(t<t1){t1=t;i1=i}}else if(t>t0){t0=t;i0=i}if(t0>t1)return null}return{t0,t1,i0,i1}};
// The rock it was broken out of, a few angular lumps
const LUMP=[[-.5,1.0,-.4,7.0],[-6.4,.5,1.0,4.9],[6.2,.3,.7,5.2],[3.0,.6,3.4,4.4],[-2.6,.4,3.8,4.3]].map(([x,y,z,r],i)=>{const P=[];for(let k=0;k<15;k++){const t=hash(k,i+5)*TAU,c=hash(k+20,i+5)*2-1,s=Math.sqrt(1-c*c),n=[s*Math.cos(t),c,s*Math.sin(t)];P.push({n,o:r*(.62+.26*hash(k+40,i+5))*(1-.52*Math.abs(n[1]))})}P.push({n:[0,1,0],o:r*.44},{n:[0,-1,0],o:r*.5},{n:[1,0,0],o:r},{n:[-1,0,0],o:r},{n:[0,0,1],o:r*.8},{n:[0,0,-1],o:r*.8});return{b:[x,y,z],mid:[x,y,z],R:r*1.5,P}});
const rock=(o,d)=>{let T=1e9,N=null;for(const c of LUMP){const h=hit(o,d,c);if(h&&h.t0>.02&&h.t0<T){T=h.t0;N=c.P[h.i0].n}}return N&&{t:T,n:N}};
const sky=r=>{const s=Math.max(0,dot(r,SUN)),h=Math.max(0,r[1]);return[.055+.10*h+.34*Math.pow(s,5)+3.4*Math.pow(s,90),.048+.085*h+.27*Math.pow(s,5)+3.1*Math.pow(s,90),.070+.125*h+.20*Math.pow(s,5)+2.6*Math.pow(s,90)]};
const refr=(d,n,e)=>{const c=-dot(d,n),k=1-e*e*(1-c*c);return k<0?null:unit([0,1,2].map(i=>e*d[i]+(e*c-Math.sqrt(k))*n[i]))},refl=(d,n)=>{const c=2*dot(d,n);return[d[0]-c*n[0],d[1]-c*n[1],d[2]-c*n[2]]};
// How much of the sunlight gets through everything between a place and the sun
const through=(p,S,L,M,skip)=>{let r=[1,1,1];for(const c of L){if(c===skip)continue;const h=hit(p,S,c);if(!h||h.t1<.05)continue;const T=h.t1-Math.max(0,h.t0);r=r.map((v,i)=>v*(.16+.84*Math.exp(-M.eat[i]*T*1.1))*.86)}return r};
const shade=(o,d,L,M,c,h)=>{const p=at(o,d,h.t0),f=c.P[h.i0],ax=dot([p[0]-c.b[0],p[1]-c.b[1],p[2]-c.b[2]],c.a),u=clamp(ax/c.L,0,1);
 // Fine growth lines run across the long faces
 const w=f.side?M.line*.10*Math.sin(ax*7.5+5*fbm(ax*1.4+c.s,h.i0*3.1,2)):0,g=(fbm(p[0]*1.1+c.s,p[1]*1.1+p[2],2)-.5)*.16,N=unit([0,1,2].map(i=>f.n[i]+c.a[i]*(w+g)));
 const F=.045+.955*Math.pow(1-clamp(-dot(d,N),0,1),5),R=sky(refl(d,N)),D=refr(d,N,ETA)||d,q=at(p,D,.01),b=hit(q,D,c)||{t1:.1,i1:0},T=Math.max(.05,b.t1),x=at(q,D,T),B=c.P[b.i1],D2=refl(D,B.n),b2=hit(at(x,D2,.02),D2,c),T2=b2?Math.max(0,b2.t1):0,B2=b2?c.P[b2.i1]:B;
 // Light comes in by the faces that look towards the sun, and is carried through to these
 const face=.72+.56*hash(b.i1+7,c.s),in1=Math.max(0,dot(B.n,SUN)),in2=Math.max(0,dot(B2.n,SUN)),thru=through(p,SUN,L,M,c),lit=(thru[0]+thru[1]+thru[2])/3,glow=(.055+1.10*in1+.95*in2*(.6+.4*hash(b2?b2.i1:0,c.s+3)))*face*mix(.30,1,lit)+.07*u;
 const deep=.55+.65*u;let col=M.eat.map(e=>(glow*2.5)*Math.exp(-e*deep*(T+T2*.55+1.2)));
 // Cloud at the root, and a few threads of it higher up
 let fog=0;for(let i=0;i<4;i++){const s=at(q,D,T*(i+.5)/4),a=dot([s[0]-c.b[0],s[1]-c.b[1],s[2]-c.b[2]],c.a)/c.L,n=fbm(s[0]*.75+c.s,s[1]*.75+s[2]*.6,3);fog+=T/4*(ease((.56-a)*2.3)*(.10+.55*ease((n-.28)*2.4))+.30*ease((fbm(s[0]*.9+40+c.s,s[1]*.45+s[2]*.9,3)-.60)*6))}fog=1-Math.exp(-fog*.62);
 const day=.20+.80*Math.max(0,dot(N,SUN)*.75+.25)*mix(.35,1,lit);col=col.map((v,i)=>mix(v,M.milk[i]*day*.80,fog*.86));
 for(const[i,r]of c.rift.entries()){const dn=dot(D,r.n);if(Math.abs(dn)<.05)continue;const t=(r.o+dot(c.b,r.n)+2-dot(q,r.n))/dn;if(t<0||t>T)continue;const s=at(q,D,t),m=ease((fbm(s[0]*.8+i*9+c.s,s[1]*.8+s[2]*.8,3)-.47)*6)*.13*(.2+.8*lit);col=col.map((v,k)=>v+m*M.edge[k]*(.45+.55*Math.abs(dn)))}
 // Where two faces meet the light gets out, and the corner is a little chipped
 let e=9;for(let i=0;i<c.P.length;i++)if(i!==h.i0){const k=c.P[i];e=Math.min(e,(k.o-dot([p[0]-c.b[0],p[1]-c.b[1],p[2]-c.b[2]],k.n))/Math.sqrt(Math.max(.06,1-Math.pow(dot(k.n,f.n),2))))}
 const rim=(.075*Math.exp(-e/.40)+.55*Math.exp(-e/.07)*ease((fbm(p[0]*1.1+9+c.s,p[1]*1.1+p[2],2)-.50)*6))*(.15+.85*lit)*(.25+.9*Math.max(0,dot(N,SUN)+.1));col=col.map((v,i)=>v+rim*M.edge[i]);
 const rr=refl(d,N),s0=Math.max(0,dot(rr,SUN)),gl=(.42*Math.pow(s0,9)+1.5*Math.pow(s0,70))*(.25+.75*lit)*(.55+.9*ease((fbm(p[0]*.7+c.s,p[1]*.35+p[2],3)-.3)*2.6));col=col.map((v,i)=>v+gl*[1,.93,.84][i]);const root=.34+.66*ease((ax-.2)/3.4);return[0,1,2].map(i=>(col[i]*(1-F)+R[i]*(F*1.25+.055)*mix(.3,1,lit))*root)};
const stone=(p,n,L,M,v)=>{const e=.22,F=(a,b,c)=>fbm(a*.75+c*.31+v*5,b*.75+c*.66+30,4),f=F(...p),N=unit([n[0]-(F(p[0]+e,p[1],p[2])-f)*2.2,n[1]-(F(p[0],p[1]+e,p[2])-f)*2.2,n[2]-(F(p[0],p[1],p[2]+e)-f)*2.2]),t=through(at(p,N,.15),SUN,L,M),k=Math.max(0,dot(N,SUN)),low=.42+.58*ease((p[1]-.1)/3),g=.62+.7*f,dark=fbm(p[0]*.35+60,p[1]*.4+p[2]*.3,3)>.55?.62:1;
 // Seed crystals glitter in it here and there
 const s=fbm(p[0]*2.3+80,p[1]*2.3+p[2]*2,2)>.70?.16*k:0;return[.44,.345,.285].map((c,i)=>c*g*dark*low*(.15+1.15*k*t[i]+.10*Math.max(0,N[1]))+s*M.edge[i])};
const DOWN=.30,VD=unit([0,-DOWN,-Math.sqrt(1-DOWN*DOWN)]),VU=[0,-VD[2],VD[1]];
const paint=function*(M,v){const w=W*K,h=H*K,L=grow(M,v),cv=document.createElement('canvas');cv.width=w;cv.height=h;const q=cv.getContext('2d'),d=q.createImageData(w,h),lit=[0,1,2].map(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}),ld=lit.map(()=>q.createImageData(w,h)),main=L[0],facet=main.P.reduce((m,f,i)=>f.side&&dot(f.n,VD)<-.2&&(m<0||-dot(f.n,VD)*(.4+dot(f.n,SUN))>-dot(main.P[m].n,VD)*(.4+dot(main.P[m].n,SUN)))?i:m,-1);
 const one=(x,y)=>{const o=[x+VU[0]*-y-VD[0]*60,VU[1]*-y-VD[1]*60,VU[2]*-y-VD[2]*60];let best=1e9,c=null,hh=null;for(const k of L){const t=hit(o,VD,k);if(t&&t.t0<best){best=t.t0;c=k;hh=t}}const r=rock(o,VD,v);if(r&&r.t<best&&at(o,VD,r.t)[1]>-.4)return[...stone(at(o,VD,r.t),r.n,L,M,v),1];if(!c||at(o,VD,best)[1]<.2)return null;const p=at(o,VD,best),e=[p[0]-c.b[0],p[1]-c.b[1],p[2]-c.b[2]],ax=dot(e,c.a),f=c.P[hh.i0],off=Math.abs(dot(cross(c.a,VD),e))/c.r;
  // The light inside gathers along the middle of each point and in its upper half, and never reaches past its edges
  return[...shade(o,VD,L,M,c,hh),1,ease((ax/c.L-.12)*1.9)*(.35+.65*ease((1.05-off)*1.5))*ease((c.r-.5)*1.4),c===main&&hh.i0===facet?ease((ax/c.L-.1)*3):0,Math.exp(-(x*x*.8+Math.pow(-y-7.5,2))/95)*(.30+.70*ease((1.1-off)*1.4))]};
 for(let j=0,i=0;j<h;j++)for(let n=0;n<w;n++,i++){if(!(n&15)&&late())yield;const x=OX+n/K,y=OY+j/K;let R=0,G=0,B=0,A=0,I=0,J=0,Q=0;for(const[a,b]of[[.25,.3],[.75,.7]]){const z=one(x+a/K,y+b/K);if(z){R+=z[0];G+=z[1];B+=z[2];A++;I+=z[4]||0;J+=z[5]||0;Q+=z[6]||0}}ld[0].data.set([...M.lamp,127.5*I],i*4);ld[1].data.set([255,246,228,127.5*J],i*4);ld[2].data.set([...M.lamp,127.5*Q],i*4);if(!A)continue;const t=v=>255*Math.pow(clamp(1-Math.exp(-v/A*1.45),0,1),.80);const m=(M.flat?.14:.06)*(.3*t(R)+.55*t(G)+.15*t(B));d.data.set([m+(M.flat?.86:.94)*t(R),m+(M.flat?.86:.94)*t(G),m+(M.flat?.86:.94)*t(B),127.5*A],i*4)}
 q.putImageData(d,0,0);lit.forEach((c,i)=>c.getContext('2d').putImageData(ld[i],0,0));
 // What falls on the ground, a shadow where the stone is and coloured light where the crystal is
 const gk=4,gw=64,gh=16,gc=document.createElement('canvas');gc.width=gw*gk;gc.height=gh*gk;const gq=gc.getContext('2d'),gd=gq.createImageData(gc.width,gc.height);
 for(let j=0,i=0;j<gc.height;j++){for(let n=0;n<gc.width;n++,i++){if(!(n&15)&&late())yield;let s=0,l=[0,0,0];for(let k=0;k<5;k++){const x=-44+n/gk+(hash(k,3)-.5)*1.6,z=(j/gk-4)/DOWN*.85+(hash(k,5)-.5)*3,p=[x,0,z],S=unit([LOW[0]+(hash(k,7)-.5)*.10,LOW[1]+(hash(k,9)-.5)*.08,LOW[2]]),r=rock(p,S,v,1);if(r){s++;continue}const t=through(p,S,L,M);if(t[0]+t[1]+t[2]<2.98){s+=.55;t.forEach((v,i)=>{l[i]+=Math.pow(v,.8)})}}
   s/=5;if(!s)continue;const m=Math.max(l[0],l[1],l[2],.001),c=l.map(v=>v/5),a=clamp(s*.80,0,.86),br=Math.min(1,m/5*1.6);gd.data.set([mix(7,255*c[0]*.95/Math.max(.3,m/5)*.62,br*.62),mix(5,255*c[1]*.95/Math.max(.3,m/5)*.62,br*.62),mix(9,255*c[2]*.95/Math.max(.3,m/5)*.62,br*.62),255*a*ease((1-Math.abs(n/gc.width*2-1))*3)*ease((gc.height-j)/gk/5)],i*4)}}
 gq.putImageData(gd,0,0);return{c:cv,lit,g:gc,gw,gh}};
// Splinters, for when a blast gets to it first
const chips=function*(M){const out=[];for(let s=0;s<3;s++){const k=K*1.5,w=Math.round(10*k),cv=document.createElement('canvas');cv.width=cv.height=w;const q=cv.getContext('2d'),d=q.createImageData(w,w),c=point([-3.4,-1.2,0],unit([.93,.36,.1*s]),1.25+.3*s,7.4-s,M.seed+s*5+200,M);for(let j=0,i=0;j<w;j++){if(late())yield;for(let n=0;n<w;n++,i++){const o=[(n+.5)/k-5,5-(j+.5)/k,40],h=hit(o,[0,0,-1],c);if(!h)continue;const z=shade(o,[0,0,-1],[c],M,c,h).map(v=>255*Math.pow(1-Math.exp(-v*3),.8));d.data.set([...z,255],i*4)}}q.putImageData(d,0,0);out.push(cv)}return out};
const job=work(function*(){const T={};for(const k in KIND){T[k]={a:[yield*paint(KIND[k],0),yield*paint(KIND[k],1)],chips:yield*chips(KIND[k])}}return T});addEventListener('load',()=>setTimeout(()=>job.warm(),3200));
const body=(g,k,v,x,y,s=1,r=0,a=1,inner=0,glint=0,heart=0)=>{const p=job.get()[k].a[v&1];g.save();g.globalAlpha*=a;g.translate(x,y);g.rotate(r);if(v&2)g.scale(-1,1);Hard.shrink(g,p.c,OX*s,OY*s,W*s,H*s);g.globalCompositeOperation='lighter';const A=g.globalAlpha;[heart,inner,glint].forEach((n,j)=>{if(n>.01){const i=[2,0,1][j];if(j>1)g.globalCompositeOperation='source-over';g.globalAlpha=A*n;Hard.shrink(g,p.lit[i],OX*s,OY*s,W*s,H*s)}});g.restore()};
// Strained quartz gives off a little cold light of its own. It comes from the heart of the cluster and swells and fades slowly, each in its own time.
// swell runs from 0 to 1. The seams of a stone that holds a crystal use it too
const swell=(t,n)=>t?.5+.5*Math.sin(t*TAU/(5.4+(Math.abs(n)*7|0)%5*.45)+Math.abs(n)*1.7):.5;
// q is one lying loose. floor is the height of what it lies on, and pull runs from 0 to 1 as ART-0 draws it in. on is the outline of the stone under it, if there is one,
// and by holds the outlines of the stones close enough to catch its light. When the view is far off, as on a phone (far, 0 to 1), more light shows inside and one facet
// catches the sun for a moment every eight seconds or so
const path=(g,P)=>{P.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath()};
const draw=(g,q,floor,pull,t,on,by=[],far=0)=>{if(!job.done())return job.warm(true);const v=(Math.abs(q.x0??(q.x0=q.x))|0)%4,p=job.get()[q.k].a[v&1],up=Math.max(0,floor-(q.y+11)),near=Math.max(0,1-up/26)*(1-pull),s=1-.45*pull,w=swell(t,q.x0);
 if(near>0){g.save();g.globalAlpha*=near;if(on){g.beginPath();path(g,on);g.clip()}g.translate(q.x,q.y+11+up);g.drawImage(p.g,-44,-4,p.gw,p.gh);g.restore()}
 // A faint tint on the stone and the ground beside it, and nowhere else, so the air stays clear. Screened on, it shows more in shadow than in sun
 const c=KIND[q.k].lamp,a=(on?.30:.22)+.22*w,y=q.y+5,l=g.createRadialGradient(q.x,y,3,q.x,y,30);for(const[u,k]of[[0,1],[.35,.55],[.7,.14],[1,0]])l.addColorStop(u,`rgba(${c},${(a*k).toFixed(3)})`);
 g.save();g.beginPath();by.forEach(P=>path(g,P));if(!on)g.rect(q.x-31,floor,62,40);g.clip();g.globalCompositeOperation='screen';g.fillStyle=l;g.fillRect(q.x-30,y-30,60,60);g.restore();
 body(g,q.k,v,q.x,q.y+11-pull*6,s,((v*7%5)-2)*.035+Math.min(.5,up*.012)*(v&1?1:-1)+pull*Math.sin(t*3+v)*.25,1,(q.k==='charge'?.58:.72)*far*(.82+.18*w),t&&far?far*Math.pow(Math.max(0,1-Math.abs((t+Math.abs(q.x0)*.37)%8-.45)/.45),1.5):0,(q.k==='field'?.42+.42*w:.26+.42*w)*(1-.45*far))};
const chip=(g,p,k)=>{if(!job.done())return;const L=job.get()[p.gem].chips,i=(p.r*977|0)%3,s=p.r*.34;g.save();g.globalAlpha=Math.min(1,k*2.2);g.translate(p.x,p.y);g.rotate(p.r*40+p.t*((p.r*131|0)%9-4)*2);g.drawImage(L[i],-5*s,-5*s,10*s,10*s);g.restore()};
return{swell,draw,chip,body,ready:()=>!!job.done(),build:()=>job.get(),warm:()=>job.warm()}})();
