'use strict';
// ART-0's own plating, made with the same tools as the ships. Hull, turret, gun and wheels are fields of heights, and a low sun from ahead is raked across them, so every plate and bolt throws a shadow.
// hard.js does the drawing. Until these are ready nothing is drawn, and then the machine comes up gently. Anything that needs it at once calls now().
window.Carriage=(()=>{
const K=matchMedia('(pointer:coarse)').matches?7:10,TAU=Math.PI*2;
// How far a point lies inside a shape with straight sides and no hollows. Below nothing is outside
const inP=(P,x,y)=>{let d=1e9;for(let i=0;i<P.length;i++){const[a,b]=P[i],[c,e]=P[(i+1)%P.length],l=Math.hypot(c-a,e-b);d=Math.min(d,((c-a)*(y-b)-(e-b)*(x-a))/l)}return d},rc=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// at(x,y,o) gives o height, paleness, kind (0 paint, 1 steel, 2 red, 3 ochre, 4 rust, 5 glass, 6 black) and how far inside. spin is set for a part that turns, which is lit from the front alone
const bake=function*(W,H0,ox,oy,at,spin,k=K,dust=1,Z=null){const{soft,cast,late,clamp,ease,mix,fbm,noise}=Wreck.kit,w=Math.round(W*k),h=Math.round(H0*k),N=w*h,H=new Float32Array(N).fill(-999),A=new Float32Array(N),E=new Float32Array(N),G=new Uint8Array(N).fill(99),o=[0,0,0,0];
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=ox+(n+.5)/k,y=oy+(j+.5)/k;if(!at(x,y,o))continue;H[i]=o[0]+(fbm(x*.16,y*.16,2)-.5)*.35;A[i]=o[1]*(.93+.14*fbm(x*.25,y*.25+9,3));G[i]=o[2];E[i]=clamp(o[3]*k+.5,0,1)}}
 const low=soft(H.map(v=>v<-900?-4:v*4),w,h);yield;const S=spin?null:yield*cast(H.map(v=>v<-900?v:v*3),w,h,k,-1,.62,2.1);yield;
 const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),d=q.createImageData(w,h),C=[[.85,.88,.895],[.47,.455,.43],[.66,.15,.10],[.72,.50,.15],[.36,.22,.15],[0,0,0],[.05,.046,.044],[.10,.13,.24],[.66,.50,.24]];
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){if(H[i]<-900)continue;const v=(a,b)=>{const z=H[clamp(j+b,0,h-1)*w+clamp(n+a,0,w-1)];return z<-900?H[i]-.25:z},gx=(v(1,0)-v(-1,0))*k*.5,gy=(v(0,1)-v(0,-1))*k*.5,l=1/Math.hypot(gx,gy,1),nx=-gx*l,ny=-gy*l,x=ox+n/k,y=oy+j/k,kind=G[i],a=A[i];
  if(kind===5){const t=.10+.5*Math.pow(Math.max(0,1-Math.abs(x+y*.5+5.3)/.7),2);d.data.set([255*t*.6,255*t*.85,255*t,255],i*4);continue}
  let[r,g,b]=C[kind];r*=a;g*=a;b*=a;
  // Rain has run down it, rust has run from the joints, and dust has come up from the ground
  if(kind===0||kind===2){const run=ease((fbm(x*1.5,y*.10+30,3)-.53)*6)*.15,ru=ease((fbm(x*1.9+50,y*.13,3)-.655)*9)*.46;r*=1-run*.8;g*=1-run*.9;b*=1-run;r=mix(r,.42,ru);g=mix(g,.235,ru);b=mix(b,.13,ru)}
  const du=spin?.16+(dust-1)*(.5+fbm(x*.9+ox,y*.9,2)):ease((y+37)/26)*(.20+.55*fbm(x*.14,y*.2+4,3))*((Z?Z.h:H0)===84?1:0)+(dust-1);r=mix(r,.56,du);g=mix(g,.45,du);b=mix(b,.345,du);
  const ao=clamp(1-(low(n,j)-H[i]*4)*.085,.22,1.1);
  if(spin){const f=(.30+.62*l)*ao;d.data.set([255*clamp(r*f*1.03,0,1),255*clamp(g*f,0,1),255*clamp(b*f*.99,0,1),255*E[i]],i*4);continue}
  const along=ease((x-(Z?Z.ox:ox))/(Z?Z.w:W)),down=(Z?Z.h:H0)===84?1-.34*ease((y+36)/20):1,sun=Math.max(0,nx*.60-ny*.54+l*.60)*S[i]*mix(.80,1.10,along)*down,sky=Math.max(0,-nx*.52-ny*.5+l*.46)*ao*mix(1.15,.75,along)*down,f=.11*ao;
  d.data.set([255*clamp(r*(f+sun*1.10+sky*.27),0,1),255*clamp(g*(f+sun*.99+sky*.265),0,1),255*clamp(b*(f*1.2+sun*.82+sky*.46),0,1),255*E[i]],i*4)}}
 Wreck.kit.smooth(d,w,h,G);q.putImageData(d,0,0);return c};
// The wheels are in two layers. What turns is the metal itself, with its rubber, paint, bolts, rust, grease and dust, and no two are alike.
// What does not turn is the light. It is worked out from the same section and laid over the top, so the shadow of the hull stays where it is while the wheel runs beneath it
const WK=matchMedia('(pointer:coarse)').matches?10:14,pit=(r,a,b,w)=>{const e=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};return e((r-a)/w+.5)*(1-e((r-b)/w+.5))};
// Height of a wheel, and of a sprocket, at each distance from its middle
const section=(r,s)=>s?(r>4.9?.5:r>4.3?1.9:r>1.9?1.0-.10*(4.3-r):1.9+Math.sqrt(Math.max(0,3.8-r*r))*.55):r>5.75?1.1+Math.sqrt(Math.max(0,1-Math.pow((r-6.6)/.98,2)))*1.5:r>5.15?2.3:r>2.55?.2+.62*(5.15-r)*.55:r>1.35?2.2:2.5+Math.sqrt(Math.max(0,1.9-r*r))*.8;
const rolling=function*(n,S){const{hash,noise,fbm,ease,mix,clamp,late,smooth}=Wreck.kit,k=WK,w=20*k,N=w*w,sd=n*13+(S?90:7),c=document.createElement('canvas');c.width=c.height=w;const q=c.getContext('2d'),d=q.createImageData(w,w),F=new Uint8Array(N),
 ring=(x,y,t,m,R,off=0)=>{const a=(Math.round((t-off)/TAU*m)/m)*TAU+off;return Math.hypot(x-Math.cos(a)*R,y-Math.sin(a)*R)};
 // The third wheel is a bare steel spare with spokes, the fifth has lost its cap, and the second has a bolt or two missing
 const spare=!S&&n===2,open=!S&&n===4;
 for(let j=0,i=0;j<w;j++){if(late())yield;for(let m=0;m<w;m++,i++){const x=(m+.5)/k-10,y=(j+.5)/k-10,r=Math.hypot(x,y),t=Math.atan2(y,x),ca=x/(r||1),sa=y/(r||1);let R=7.55,cr,cg,cb,f=1,id=0;
  // Fields that run round the wheel without a join
  const ru=fbm(x*.42+sd,y*.42,4),fine=fbm(x*1.3+sd,y*1.3+9,3),spin=fbm(ca*2.3+sd,sa*2.3+r*.35,3);
  if(S){const p=Math.abs((t/TAU*13+13)%1-.5)*2,worn=.35*hash((t/TAU*13+13)|0,sd);R=5.5+(1.9-worn)*ease((p-.34)/.30)}
  else{ // Lumps have been torn from the rubber
   R-=.9*ease((fbm(ca*5+sd,sa*5,2)-.60)*9)+.12*fine}
  if(r>R)continue;
  if(!S&&r>5.75){id=1;const crack=Math.abs(noise(ca*13+sd,sa*13+r*.25)-.5)<.035&&r>6.2?.45:1,du=ease((fbm(x*.5+sd,y*.5+40,3)-.38)*4)*.55+.28*pit(r,5.75,6.15,.3);const a=(.115+.06*fine)*crack*(1+.5*pit(r,7.0,7.5,.3));cr=mix(a*1.08,.40,du);cg=mix(a,.315,du);cb=mix(a*.95,.245,du);f=r<5.95?.5:1}
  else{let paint=S?.0:1,h=9;
   // Openings in the disc
   if(S){h=ring(x,y,t,5,3.1)-.92}else if(spare){const a=Math.abs(((t/TAU*6+6)%1)-.5)*TAU/6*r;h=r>2.9&&r<4.9?Math.max(.42-a+.0,2.95-r,r-4.85)*-1:9;h=r>2.9&&r<4.9?-Math.min(a-.48,r-2.95,4.85-r):9}else h=ring(x,y,t,6,3.85,.3)-.74;
   if(h<0){id=2;const du=ease((-h)*.9)*.5*fine*2;cr=.035+.16*du;cg=.028+.12*du;cb=.027+.09*du}
   else{id=3;let al=.9+.25*fine;const edge=Math.exp(-h*3.2);if(spare)paint=0;
    // Paint holds on the disc and has gone from every edge
    const bare=clamp((ease((ru-.50)*8)+.9*edge+1.0*pit(r,5.15,5.75,.25)+.7*pit(r,2.2,2.75,.3)-.25),0,1);paint*=1-bare;
    const st=S?[.40,.385,.37]:spare?[.43,.42,.41]:[.36,.345,.33];cr=mix(st[0],.80,paint)*al;cg=mix(st[1],.82,paint)*al;cb=mix(st[2],.82,paint)*al;
    // A worn red ring, as on the skirts
    if(!S&&!spare&&r>4.62&&r<4.98&&spin<.56){cr=.60*al;cg=.15*al;cb=.11*al}
    // Rust in the corners, running outwards as it was flung
    const rs=clamp(ease((ru-.47)*6)*.55+ease((spin-.52)*7)*.5+.55*edge+(spare?.28:0),0,.92)*(1-.6*paint);cr=mix(cr,.36*al,rs);cg=mix(cg,.185*al,rs);cb=mix(cb,.095*al,rs);
    // Bolts and their shadows
    for(const[m2,R2,b]of S?[[10,4.6,.26],[5,1.45,.28]]:[[12,5.45,.20],[spare?6:8,2.05,.30]]){const a=Math.round(t/TAU*m2),z=ring(x,y,t,m2,R2),gone=n===1&&!S&&R2<3&&(a+16)%8===3||S&&n===1&&R2>4&&(a+20)%10===6;if(z<b){const v=gone?.12:1.25+.5*(b-z)/b;cr=gone?.05:cr*v;cg=gone?.04:cg*v;cb=gone?.035:cb*v;id=4}else if(z<b+.16)f*=.5}
    f*=1-.55*Math.exp(-h*5);
    // Grease, thick about the axle and thrown out along the disc
    const gr=clamp(ease((2.9+2.2*(spin-.42)*3-r)/1.5)*.80*(r>1.35?1:.45)+(open&&r<2.2?.5:0),0,.88);cr=mix(cr,.060,gr);cg=mix(cg,.048,gr);cb=mix(cb,.042,gr);
    if(r<1.35){if(open){const g=Math.min(Math.abs(x),Math.abs(y));id=5;cr=cg=cb=.07;if(r<.62){cr=.42;cg=.38;cb=.34}else if(r>1.1){cr=.20;cg=.15;cb=.11}else if(g<.14){cr=.03;cg=cb=.025}}else{f*=r>1.18?.55:1;const k2=Math.abs(r-.62)<.07?.6:1;cr*=k2;cg*=k2;cb*=k2}}
    // Dust packed into the hollow of the disc
    const du=clamp((pit(r,S?3.6:4.0,S?4.4:5.2,.9)*.75+pit(r,2.5,3.0,.3)*.5)*ease((fbm(x*.38+sd+20,y*.38,3)-.30)*3.2)+.14,0,.80);cr=mix(cr,.50,du);cg=mix(cg,.395,du);cb=mix(cb,.305,du)}
   f*=1-.5*pit(r,5.0,5.25,.2)*(S?0:1)-.45*pit(r,2.5,2.75,.2)}
  F[i]=id+1;d.data.set([255*clamp(cr*f,0,1),255*clamp(cg*f,0,1),255*clamp(cb*f,0,1),255*clamp((R-r)*k+.5,0,1)],i*4)}}
 smooth(d,w,w,F);q.putImageData(d,0,0);return c};
// n is 0 to 4 for the road wheels from the back, 5 for the front sprocket and 6 for the idler behind. Each has its own share of the hull's shadow
const fixed=function*(n){const{ease,clamp,late,fbm}=Wreck.kit,S=n>4,k=WK,w=20*k,c=document.createElement('canvas');c.width=c.height=w;const q=c.getContext('2d'),d=q.createImageData(w,w),[deep,line]=[[.86,.6],[.86,.2],[.72,-2.6],[.84,-.4],[.80,-1.4],[.45,-4.2],[.90,1.5]][n],L=[.60,-.50,.62];
 for(let j=0,i=0;j<w;j++){if(late())yield;for(let m=0;m<w;m++,i++){const x=(m+.5)/k-10,y=(j+.5)/k-10,r=Math.hypot(x,y),M=S?7.1:7.5;if(r>M+.1)continue;const g=(section(r+.06,S)-section(r-.06,S))/.12*.85,l=1/Math.hypot(g,1);let v=Math.max(0,(-g*x/(r||1)*L[0]-g*y/(r||1)*L[1]+L[2])*l)/L[2];
   // The lip of the tyre keeps the sun off the near part of the disc
   if(!S){const u=Math.hypot(x+.9*L[0],y+.9*L[1]),z=Math.hypot(x+1.3*L[0],y+1.3*L[1]);if(r<5.2&&z>5.2)v*=1-.55*clamp((z-5.2)/.5,0,1);if(r>2.55&&r<5.2&&Math.hypot(x+1.25*.77,y-1.25*.64)<2.5)v*=.52}
   v*=1-deep*ease((line-y+.22*x+(fbm(x*.3+n,1,2)-.5))/3.4);v*=1-.42*ease((y-4.2)/3.2);if(!S&&n<4)v*=1-.35*ease((x-4.6)/2.8);v*=.96;
   const a=clamp((M-r)*k+.5,0,1);if(v<1)d.data.set([9,6,11,255*(1-v)*a],i*4);else d.data.set([255,224,184,255*Math.min(.42,(v-1)*.40)*a],i*4)}}
 q.putImageData(d,0,0);return c};
// The glass of the headlamp, unlit and lit, behind its wire cage, and the beam. The housing is part of the hull so that it throws a shadow on it
const LX=48.5,LY=-39.1,headlamp=function*(){const{fbm,hash,ease,mix,clamp,late}=Wreck.kit,k=WK*1.7,w=Math.round(8*k),h=Math.round(9*k),out=[];
 for(const on of[0,1]){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),d=q.createImageData(w,h);
  for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=(n+.5)/k-4,y=(j+.5)/k-4.5,u=x/1.55,v=y/2.75,r=Math.hypot(u,v);if(r>1.04)continue;
   // Dust lies in the foot of the glass, and a stone has starred it near the top
   const dirt=clamp(ease((v+.25)*.75)*.75+(fbm(x*1.1+3,y*.9,4)-.42)*1.5+ease((r-.72)/.3)*.5,0,1),sx=x-.25,sy=y+1.15,sr=Math.hypot(sx,sy),st=Math.atan2(sy,sx),leg=Math.abs(((st/TAU*7+7+.16*Math.sin(sr*3.1))%1)-.5),crack=sr<.22||sr<2.5*hash(Math.floor(st/TAU*7+7),4)+.5&&(.5-leg)*sr<.055?1:0;
   let R,g,b;if(on){const hot=Math.exp(-(x*x*.55+y*y*.20)*1.1),t=(1-.62*dirt)*(.78+.22*hot);R=1.0*mix(.90,1,hot)*t;g=mix(.66,.95,hot)*t;b=mix(.34,.80,hot)*t;if(crack){R*=.62;g*=.52;b*=.42}}
   else{const bowl=.08+.15*ease((r-.35)/.5)*(y>0?1:.5),shine=Math.exp(-Math.pow((u*.8-v*.5-.62)/.13,2))*.34*(r<.9?1:0);R=bowl+shine*.9;g=bowl*1.04+shine*.95;b=bowl*1.14+shine;R=mix(R,.34,dirt*.75);g=mix(g,.27,dirt*.75);b=mix(b,.21,dirt*.75);if(crack){R+=.30;g+=.30;b+=.29}}
   d.data.set([255*clamp(R,0,1),255*clamp(g,0,1),255*clamp(b,0,1),255*clamp((1-r)*1.55*k+.5,0,1)],i*4)}}
  q.putImageData(d,0,0);q.setTransform(k,0,0,k,4*k,4.5*k);q.lineCap='round';
  // The cage, two hoops and three bars, one of them knocked in
  const bars=()=>{q.beginPath();q.ellipse(0,0,2.3,2.85,0,-Math.PI/2,Math.PI/2);q.moveTo(0,-2.85);q.bezierCurveTo(1.1,-2.3,1.0,1.9,0,2.85);q.moveTo(.1,-1.5);q.lineTo(1.95,-1.45);q.moveTo(.1,.1);q.quadraticCurveTo(1.2,.55,2.25,.1);q.moveTo(.1,1.6);q.lineTo(1.9,1.55);q.stroke()};
  q.strokeStyle='#0d0a09';q.lineWidth=.50;bars();q.strokeStyle=on?'#33211a':'#5a4437';q.lineWidth=.30;bars();q.save();q.translate(.05,-.07);q.strokeStyle=on?'#8a6038':'#9c9282';q.lineWidth=.10;q.setLineDash([1.3,.5,.7,.9]);bars();q.restore();out.push(c)}
 // The beam falls off to the sides and with distance. Dust hangs in it unevenly, the cage leaves faint dark lanes, and a little grain keeps it from banding
 const bk=3,c=document.createElement('canvas');c.width=168*bk;c.height=84*bk;const q=c.getContext('2d'),d=q.createImageData(c.width,c.height);
 for(let j=0,i=0;j<c.height;j++){if(late())yield;for(let n=0;n<c.width;n++,i++){const x=n/bk,y=j/bk-42,a=(y-x*.012)/(2.6+x*.19),e=ease((fbm(a*2.2+7,x*.010,3)-.25)*1.9),m=ease((fbm(x*.045,y*.075+30,4)-.22)*1.9);
  let v=Math.exp(-a*a*1.9)*Math.pow(1+x/42,-1.05)*(1-ease((x-70)/96))*ease((x+1)/3)*(.45+.55*e)*(.50+.75*m);for(const b of[-.50,.08,.56])v*=1-.26*Math.exp(-Math.pow((a-b)/.075,2));v*=1-ease((Math.abs(y)-30)/11);
  d.data.set([255,mix(214,232,ease(x/60)),mix(150,190,ease(x/60)),Math.max(0,255*.46*v+hash(n,j)-.5)],i*4)}}
 q.putImageData(d,0,0);out.push(c);return out};
// The aerial, a jointed whip on a coil spring, bound with tape where it broke, and the cup that holds its light
const whip=function*(put){const{fbm}=Wreck.kit;return yield*bake(16,46,-42,-88,(x,y,o)=>{
 {const r=Math.hypot(x+36,y+84);if(y<-82.7&&y>-84.2&&Math.abs(x+36)<1.25)return put(o,3-Math.pow((x+36)/1.25,2)*1.5,.8,fbm(x*2,y*2,2)>.5?4:1,1.25-Math.abs(x+36));if(r<1.15)return put(o,2,.5,6,1.15-r)}
 if(y<-84||y>-42.9)return false;
 if(y>-46.6){const e=Math.min(2.2+(y+43)*.16-Math.abs(x+29.5),y+46.6);if(e>0)return put(o,2.5+Math.sqrt(Math.max(0,4.6-Math.pow(x+29.5,2)))*.6-(Math.abs((y+90)%1.15-.57)<.2?.9:0),.85,fbm(x*.9,y*.9,3)>.54?4:1,e)}
 const t=(42-Math.sqrt(Math.max(0,1764+12*(45+y))))/6,c=-29.5-3*t-3.5*t*t+.35*Math.sin(t*9)*t;let r=.52-.17*t,k=1,z=0;if(t<.13){r=1.0;z=Math.abs((y*1.25+x*.5+200)%1.2-.6)<.25?-.9:0}else for(const s of[.36,.70])if(Math.abs(t-s)<.018){r=.85;z=.4}if(Math.abs(t-.53)<.045){r=.72;k=2;z=Math.abs((y+x*.6+200)%.7-.35)<.1?-.3:0}
 const e=r-Math.abs(x-c);if(e<=0)return false;if(k===1&&fbm(x*.6,y*.34+4,3)>.53)k=4;return put(o,2+Math.sqrt(Math.max(0,r*r-(x-c)*(x-c)))*1.1+z,k===1?1.15:1,k,e)},0,K*1.5,1.06)};
// The reversing light, a small square lamp on a bracket behind the last skirt. Its ribbed glass unlit and lit, and the spill of white light behind it
const TX=-56.2,TY=-28.4,taillamp=function*(){const{fbm,hash,ease,mix,clamp,late}=Wreck.kit,k=WK*1.7,w=Math.round(4*k),h=Math.round(6*k),out=[];
 for(const on of[0,1]){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),d=q.createImageData(w,h);
  for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=(n+.5)/k-2,y=(j+.5)/k-3,u=Math.abs(x/1.02),v=Math.abs(y/2.12),r=Math.pow(Math.pow(u,3.2)+Math.pow(v,4.5),1/3.6);if(r>1.05)continue;
   // Mouldings run across the glass. Mud lies in the foot of it, a corner is gone, and stones have scratched it
   const rib=.5+.5*Math.cos(y*TAU/.62),dirt=clamp(ease((y/2.12+.05)*.8)*.72+(fbm(x*1.4+11,y*1.1,4)-.43)*1.6+ease((r-.74)/.28)*.5,0,1);
   const cut=(a,b,s,t,z)=>Math.abs((x-a)*Math.cos(t)+(y-b)*Math.sin(t))<.045+.03*fbm(x*4,y*4,2)&&Math.abs(-(x-a)*Math.sin(t)+(y-b)*Math.cos(t))<z,mark=cut(.1,-.9,0,.5,1.1)||cut(-.3,.2,0,1.1,.7)||cut(.2,-.2,0,.72,.9)||cut(-.1,1.1,0,2.2,.5),gone=x-.35+(y+1.35)*.9<-1.15&&y<0;
   let R,g,b;if(on){const hot=Math.exp(-(x*x*.8+(y+.15)*(y+.15)*.55)),t=(1-.42*dirt)*(.84+.16*rib+.35*hot);R=t*1.02;g=t*mix(.93,.99,hot);b=t*mix(.80,.96,hot);if(gone)R=g=b=1;if(mark){R*=.66;g*=.62;b*=.56}}
   else{const sh=Math.exp(-Math.pow((x+.45+y*.05)/.2,2))*.26*(r<.86?1:0);R=.20+.13*rib+sh;g=R*1.02;b=R*1.04;R=mix(R,.36,dirt*.78);g=mix(g,.29,dirt*.78);b=mix(b,.22,dirt*.78);if(gone){R=.05;g=.045;b=.045}if(mark){R+=.15;g+=.145;b+=.13}}
   d.data.set([255*clamp(R,0,1),255*clamp(g,0,1),255*clamp(b,0,1),255*clamp((1-r)*1.1*k+.5,0,1)],i*4)}}
  q.putImageData(d,0,0);out.push(c)}
 // The light is wider and shorter than the headlamp's, tips towards the ground, and is thick with dust off the tracks. The ribs leave it in uneven bands
 const bk=3,c=document.createElement('canvas');c.width=140*bk;c.height=110*bk;const q=c.getContext('2d'),d=q.createImageData(c.width,c.height);
 for(let j=0,i=0;j<c.height;j++){if(late())yield;for(let n=0;n<c.width;n++,i++){const x=140-n/bk,y=j/bk-50,a=(y-x*.10)/(2.2+x*.33),far=clamp(x/120,0,1);
  const band=ease((fbm(a*2.6+31,x*.008,3)-.24)*1.9),m=ease((fbm(x*.050+60,y*.065,4)-.26)*2.1),low=1+.55*ease((y-4)/26)*fbm(x*.07+5,y*.12,3);
  let v=Math.exp(-a*a*1.7)*Math.pow(1+x/26,-1.15)*(1-ease((x-52)/84))*ease((x+1)/2.4)*(.42+.58*band)*(.34+.95*m)*low;for(const b of[-.62,-.12,.44])v*=1-.20*Math.exp(-Math.pow((a-b)/.07,2));v*=1-ease((Math.abs(y-5)-38)/12);
  d.data.set([255,mix(246,236,far),mix(228,206,far),Math.max(0,255*.62*v+hash(n,j)-.5)],i*4)}}
 q.putImageData(d,0,0);out.push(c);return out};
// The gas jets, drawn over the tracks. Where their mouths are, and how far each leans outwards
const JET=[[-58,-14.6,-.5],[-4.2,-14.4,-.1],[6.4,-14.4,.1],[57.6,-14.2,.5]];
const jetset=function*(put){const{fbm,ease}=Wreck.kit,rot=(x,y,s=.55,t=.54)=>fbm(x*s+70,y*s,4)>t;return yield*bake(130,24,-65,-33,(x,y,o)=>{let e;
  // Four dented bells on bolted valves, one at each end and a pair between the skirts. u runs across each and v along it, 0 at the mouth
  for(const[i,[X,Y,d]]of JET.entries()){const C=Math.cos(d),S=Math.sin(d),u=(x-X)*C-(y-Y)*S,v=(x-X)*S+(y-Y)*C;if(Math.abs(u)>6||v<-15||v>2.5)continue;
   const a=Math.abs(u),n=i*17,L=v+8,dent=1.5*Math.exp(-(Math.pow((u+(i%2?1.2:-1.3))/1.1,2)+Math.pow((v+2.9+i%3*.7)/1.0,2)));
   // The mouth, seen a little from below, with a beaten lip. Cold gas has left a bloom of frost about it
   const el=Math.hypot(u/4.5,(v-.1)/1.25),frost=.55+.9*fbm(x*1.7+n,y*1.7,3);
   if(el<.80)return put(o,2-(.8-el)*2,.25,6,1);
   if(el<1.03+.05*Math.sin(u*3+n))return put(o,7.2+.7*Math.sin((el-.8)/.23*Math.PI),frost,fbm(x*1.2+n,y*1.2,3)>.55?4:1,(1.03-el)*4);
   // The bell, bound with two hoops and scorched by nothing but weather
   const R=1.75+2.7*Math.pow(Math.max(0,L)/8,1.7);
   if(L>=0&&v<.3&&(e=R-a)>0){let z=5.2+Math.sqrt(Math.max(0,R*R-u*u))*.95-dent;const hoop=Math.min(Math.abs(v+5.1),Math.abs(v+2.1));if(hoop<.38)z+=.55*Math.sqrt(1-hoop*hoop/.1444);
    const fr=ease((v+2.6+fbm(x*.9+n,y*.9,3)*2.4-1.2)/2.2);return put(o,z,.72+.35*fbm(x*.9+n,y*2,3)+fr*.75,rot(x+n,y,1,.56-.02*i)&&fr<.6?4:1,e)}
   // A collar with its bolts
   if((e=Math.min(3.1-a,.72-Math.abs(v+8.6)))>0)return put(o,7.1+Math.sqrt(Math.max(0,9.6-u*u))*.5+(Math.abs((u*1.15+40)%1.7-.85)<.34?.75:-.05)-Math.max(0,.25-e)*1.5,.9,rot(x+n,y,1,.53)?4:1,e);
   // The valve, off-white once, with a thin red band and a maker's tag gone
   if((e=Math.min(2.45-a,v+13.1,-9.2-v))>0){let z=6.1+Math.sqrt(Math.max(0,6.2-u*u))*.75-Math.max(0,.35-e)*1.6;if(Math.hypot(u-.3,v+11.9)<.62)z+=.9-(Math.abs(u-.3)<.15?.5:0);const w=fbm(x*1.4+n,y*1.4,3)>.53;return put(o,z,w?.8:1,w?(rot(x,y,1.2,.5)?4:1):Math.abs(v+10.3)<.38?2:0,e)}
   // The feed, a ribbed hose at the ends and a straight pipe in the middle
   if(v<-13&&(e=.85-Math.abs(u))>0)return put(o,4.9+Math.sqrt(e)*1.1+(Math.abs((v+40)%.9-.45)<.14?-.3:0),1.3,i%3?1:6,e)}
})};
// The plate that closes over a stowed jet, seen on its edge, with its hinge at the left. Off-white, with the paint gone along the free end
const hatch=function*(put){const{fbm}=Wreck.kit;return yield*bake(14,5,-2,-2.5,(x,y,o)=>{let e;if((e=1.15-Math.hypot(x,y))>0)return put(o,2.4+Math.sqrt(e)*.8-(Math.hypot(x,y)<.35?.6:0),.9,fbm(x*1.3,y*1.3,3)>.5?4:1,e);
 if((e=Math.min(x,10.4-x,.88+.06*Math.sin(x*1.9)-Math.abs(y-.1-.12*Math.sin(x*.7))))>0){const w=fbm(x*1.1+4,y*1.4,3)>.60-.12*(x>8.6);return put(o,1.9-Math.max(0,.5-e)*1.1+(Math.abs((x+.4)%2.6-1.3)<.26?.35:0),w?.75:.80,w?(fbm(x*.9,y,3)>.5?4:1):0,e)}})};
const make=function*(){const{stencil,fbm,hash,ease,jag}=Wreck.kit,NAME=stencil('ART-0'),chip=(x,y,e)=>e<.75&&fbm(x*1.5,y*1.5,3)>.53+e*.16;
 // Bolts at even steps round the inside of an upright plate
 const bolts=(x,y,x0,y0,x1,y1,m=.95,step=2.6,r=.36)=>{let b=9;const nx=Math.max(1,Math.round((x1-x0-2*m)/step)),ny=Math.max(1,Math.round((y1-y0-2*m)/step)),sx=(x1-x0-2*m)/nx,sy=(y1-y0-2*m)/ny,i=Math.max(0,Math.min(nx,Math.round((x-x0-m)/sx))),j=Math.max(0,Math.min(ny,Math.round((y-y0-m)/sy)));
  for(const[a,c]of[[i,0],[i,ny],[0,j],[nx,j]])b=Math.min(b,Math.hypot(x-x0-m-a*sx,y-y0-m-c*sy));return b<r?.42*Math.sqrt(1-b*b/r/r)+.1:b<r+.16?-.12:0};
 const SIDE=[[-52,-31],[-47,-43],[31,-43],[55,-31.5],[52,-25],[-51,-25]],PL=[[[-46.2,-42.2],[-23.2,-42.2],[-23.2,-32.2],[-50.2,-32.2]],[[-22.2,-42.2],[9.4,-42.2],[9.4,-32.2],[-22.2,-32.2]],[[10.4,-42.2],[30.6,-42.2],[51,-32.2],[10.4,-32.2]]],SK=[[-52,-31],[-30.4,-10],[11.6,32]];
 // Bolts at even steps along the sides of any plate, m in from its edge
 const round=(P,x,y,m=.95,step=2.7,r=.36)=>{let b=9;for(let i=0;i<P.length;i++){const[a,c]=P[i],[d,e]=P[(i+1)%P.length],l=Math.hypot(d-a,e-c),ux=(d-a)/l,uy=(e-c)/l,t=(x-a)*ux+(y-c)*uy,q=-(x-a)*uy+(y-c)*ux;if(Math.abs(q-m)>1||l<3)continue;const n=Math.max(1,Math.round((l-2.4*m)/step)),s=(l-2.4*m)/n,j=Math.max(0,Math.min(n,Math.round((t-1.2*m)/s)));b=Math.min(b,Math.hypot(t-1.2*m-j*s,q-m))}return b<r?.42*Math.sqrt(1-b*b/r/r)+.1:b<r+.16?-.12:0};
 const put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true};
 const rot=(x,y,s=.55,t=.54)=>fbm(x*s+70,y*s,4)>t,hullAt=(x,y,o)=>{let e;
  // The headlamp. A dented bucket on a bolted fork, a proud rim, a bent peak over it, and a cable run back into the hull
  {const u=x-LX,v=y-LY,a=Math.abs(v);
   if((e=Math.min(1.05-Math.hypot(u+3.2,v-.1)))>0)return put(o,8.6+Math.sqrt(e)*.5+(e>.55?.5:e>.4?-.4:0),.95,rot(x,y,1.1)?4:1,e);
   if((e=Math.min(.95-Math.abs(u+3.2+v*.05),v,4-v))>0)return put(o,7.9-Math.max(0,.3-e)*1.5,.85,rot(x,y,.9,.5)?4:1,e);
   if((e=inP([[-6.3,2.5],[.6,3.15],[1.6,4.6],[-6.3,3.8]],u,v))>0)return put(o,4.6-Math.max(0,.3-e)*1.5+(Math.min(Math.hypot(u+5.2,v-3.2),Math.hypot(u+.2,v-3.9))<.36?.5:0),.85,rot(x,y,.8)?4:1,e);
   if((e=Math.min(3.15-a,.72-Math.abs(u+.55)))>0){const c=Math.abs(v*1.6+40)%2<.25?-.3:0;return put(o,3.4+Math.sqrt(Math.max(0,10.5-v*v))*1.35+c,.95,rot(x,y,1,.53)?4:1,e)}
   if((e=Math.min(.34-Math.abs(v+3.25+(u>.6?-(u-.6)*.22:0)+.25*Math.sin(u*1.3)),u+1.2,2.5-u))>0)return put(o,8.4,1,rot(x,y,1,.5)?4:0,e);
   const R=u<-1?2.85*Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,-u-2.6)/3.5,2))):0;
   if((e=R-a)>0&&u<-1){let z=3.2+Math.sqrt(Math.max(0,R*R-v*v))*1.35;z-=1.5*Math.exp(-(Math.pow((u+2.5)/1.0,2)+Math.pow((v+1.5)/.75,2)))+.9*Math.exp(-(Math.pow((u+4.7)/.7,2)+Math.pow((v-.6)/.9,2)));if(Math.abs(u+4.35)<.13)z-=.5;
    const c=fbm(x*1.5,y*1.5,3)>.55-.1*(u<-4.3);return put(o,z,c?.85:1,c?(rot(x,y,1.2,.5)?4:1):0,e)}
   // Cable, sagging on to the slope
   const s=Math.max(0,Math.min(1,(-5.6-u)/7.4)),cy=.15+2.3*Math.sin(s*2.0)*(1-.35*s)+.25*Math.sin(s*17);if(u<-5.5&&u>-13.1&&(e=.42-Math.abs(v-cy))>0)return put(o,4.2+Math.sqrt(e)*.8+(Math.abs((u+40)%.8-.4)<.12?-.25:0),1.7,6,e);
   if((e=.95-Math.hypot(u+13.1,v-1.55))>0)return put(o,4.1+(e>.5?-.8:.2),.9,rot(x,y,1)?4:1,e)}
  // The reversing light. A pressed steel box with a knocked corner, a rim held by a clip, a lip over it, and a strap to the skirt
  {const u=x-TX,v=y-TY,a=Math.abs(v);
   if((e=Math.min(.36-Math.abs(v+2.72-(u<-.9?(u+.9)*.28:0)+.10*Math.sin(u*2.1)),u+2.7,2.3-u))>0)return put(o,7.4,1,rot(x,y,1,.5)?4:0,e);
   if((e=Math.min(2.55-a,.52-Math.abs(u+.95)))>0)return put(o,5.9+Math.sqrt(e)*.5-(Math.abs(v*1.5+40)%2<.22?.3:0),.95,rot(x,y,1.1,.52)?4:1,e);
   if((e=Math.min(2.15-a-.10*Math.max(0,u),u+.9,2.3-u))>0){let z=4.4+.9*(1-Math.pow(a/2.3,4))-Math.max(0,.4-e)*1.6;z-=1.4*Math.exp(-(Math.pow((u-1.5)/.8,2)+Math.pow((v+1.1)/.7,2)))+.8*Math.exp(-(Math.pow((u-.3)/.6,2)+Math.pow((v-1.3)/.5,2)));if(Math.abs(u-.55)<.13)z-=.45;if(Math.hypot(u-1.6,v-1.2)<.34)z+=.5;
    const c=fbm(x*1.6+9,y*1.6,3)>.53-.1*(v>1);return put(o,z,c?.85:1,c?(rot(x,y,1.2,.5)?4:1):0,e)}
   if((e=inP([[2.1,-1.0],[5.9,-1.5],[6.3,1.3],[2.1,1.2]],u,v))>0)return put(o,5.2-Math.max(0,.3-e)*1.5+(Math.min(Math.hypot(u-5.3,v+.65),Math.hypot(u-5.4,v-.55))<.38?.6:0),.85,rot(x,y,.9,.5)?4:1,e);
   // Its cable goes up under the edge of the hull
   const s=Math.max(0,Math.min(1,(-1.9-v)/3.0)),cx=1.5+2.6*s*s+.28*Math.sin(s*7);if(v<-1.8&&v>-4.9&&(e=.36-Math.abs(u-cx))>0)return put(o,3.8+Math.sqrt(e)*.8+(Math.abs((v+40)%.8-.4)<.12?-.25:0),1.6,6,e)}
  // Skirts, each two thicknesses of plate, scarred at the foot
  for(const[i,[a,b]]of SK.entries()){const P=[[a,-31],[b,-31],[b,-20.4],[b-2,-18.8],[a+2,-18.8],[a,-20.4]];e=inP(P,x,y);if(e<0)continue;let z=4.6-Math.max(0,.5-e)*1.5,al=1,k=0;const f=Math.min(x-a-2.6,b-2.6-x,y+28.6,-20.9-y);if(f>0)z+=.55*Math.min(1,f/.22);z+=f>0?0:bolts(x,y,a,-31,b,-18.8,1.25,3.9,.5);if(i===1&&f>.6&&Math.abs((x-a)%5-2.5)<.22)z-=.3;
   if(f>0&&y>-24.2&&y<-22.6&&fbm(x*.8,y*.8+3,3)<.60){k=2}z-=Math.max(0,fbm(x*.22+i*9,y*.22,2)-.62)*3*ease((y+27)/6);if(chip(x,y,e)){k=1;al=.75}return put(o,z,al,k,e)}
  // Stowage, exhaust, lamp housing, aerial foot and tow eye
  if((e=inP(rc(-46,-48.6,-33,-43),x,y))>=0){let z=1.6-Math.max(0,.45-e)*1.5;if(Math.abs(y+46.9)<.16)z-=.5;for(const X of[-43,-36])if(Math.abs(x-X)<.6&&y>-47.9&&y<-45.6)z+=.5;z+=bolts(x,y,-46,-46.6,-33,-43,.8,2.4,.26)-1.2*Math.exp(-(Math.pow((x+39.2)/1.5,2)+Math.pow((y+44.9)/.9,2)));if(Math.abs(x+39.6)<.5)return put(o,z+.5,.6,Math.abs(y+45.6)<.5?1:6,e);return put(o,z,chip(x,y,e)?.7:.90,chip(x,y,e)?(rot(x,y)?4:1):0,e)}
  if((e=inP([[-54,-37],[-49.6,-37],[-50.8,-32.4],[-54,-32.4]],x,y))>=0){const r=Math.hypot(x+53.2,y+34.7);const hot=Math.exp(-Math.pow((r-1.4)/.9,2));return put(o,r<1.3?-1:r<1.75?2.5:1.8-Math.max(0,.4-e)*1.5+(Math.abs((x+60)%1.3-.65)<.2?.35:0),r<1.3?.4:(.55+1.1*fbm(x*1.3,y*1.3,3))*(1-.6*hot),r<1.3?6:rot(x,y,1.2,.57)?1:4,e)}
  if((e=inP([[-31,-45.4],[-28,-45.4],[-27.4,-43],[-31.6,-43]],x,y))>=0)return put(o,2-Math.max(0,.3-e)*1.5,.7,rot(x,y,.9)?4:1,e);
  if((e=inP([[49.6,-30.2],[52.6,-30.2],[53.6,-27.6],[52.4,-26.2],[49.6,-27.4]],x,y))>=0)return put(o,Math.hypot(x-50.7,y+28.9)<.42?4.3:3.7-Math.max(0,.35-e)*1.5,.9,rot(x,y,.8,.5)?4:1,e);
  {const r=Math.hypot(x-52.8,y+26.4);e=.75-Math.abs(r-1.75);if(e>=0)return put(o,3+Math.sqrt(1-Math.pow(1-e/.75,2))*.8,.6+.6*fbm(x*1.6,y*1.6,3),rot(x,y,.9,.47)?4:1,e)}
  // The sloped upper side, with a bolted plate on each part of it
  e=inP(SIDE,x,y);if(e>=0){const hi=Math.max(0,-31.5-y);let z=2.2-hi*.16-Math.max(0,.55-e)*1.1,al=.93,k=0;if(Math.abs(y+31.5)<.22)z-=.7;
   for(const[i,P]of PL.entries()){const f=inP(P,x,y);if(f<0){if(f>-.3)z-=.25;continue}z+=.62*Math.min(1,f/.22);al=1+(hash(i,3)-.5)*.05;
    if(f>.2)z+=round(P,x,y);
    if(i===0){const g=inP([[-43.2,-40],[-26,-40],[-26,-34.2],[-45.2,-34.2]],x,y);if(g>0){const v=((x+y*-.14)+900)%2.3;const n=Math.floor((x+y*-.14+900)/2.3),bent=hash(n,5)>.62?.5:0;z=g<.35?z+.35:2.1-hi*.16-1.4+(v<1.15?v*(1.35-bent*(y>-37.5?1:.2)):0);al=.62+.5*fbm(x*.9,y*.35,3);if(g>=.35&&v<1.15&&rot(x,y,.6,.50))k=4;else if(g>=.35&&v<1.15&&fbm(x,y*.6+9,3)>.5)k=1;if(g>=.35&&v>=1.15){k=6;al=1.2}}}
    if(i===1){const m=NAME((x+6.5)/5.1,(y+37.2)/5.1);if(m>.5&&fbm(x*1.1,y*1.1+3,3)<.72){k=6;al=1.5;z-=.04}}
    if(i===2){let g=inP(rc(14,-39.6,26.4,-33.9),x,y);if(g>0){z+=g<.18?-.45:.5;if(g>.2)z-=Math.max(0,.5-g);const s=Math.min(1.9-Math.abs(x-20.2),.42-Math.abs(y+36.4));if(s>0)z+=.55}for(const X of[16.4,24])if(Math.min(1-Math.abs(x-X),.6-Math.abs(y+39.6))>0)z+=.8}}
   // One short run of hazard marking at the nose, mostly rubbed away
   if(x>34&&x<41.5&&y>-30.9&&y<-28.3&&fbm(x*1.2,y*1.2,3)<.60){k=(x+y*.8+900)%2.5<1.2?6:3;al=k===6?1.6:1}
   if(k===0&&chip(x,y,e)){k=1;al=.8}return put(o,z,al,k,e)}
  // The running gear sits in the dark
  e=inP([[-50,-25],[50,-25],[46,-4],[-46,-4]],x,y);if(e<0)return false;for(let i=0;i<5;i++){const a=-27+i*16,b=-20,c=-32+i*16,d2=-10,t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d2-b))/(25+100))),r=Math.hypot(x-a-(c-a)*t,y-b-(d2-b)*t);if(r<1.15)return put(o,-3.5+Math.sqrt(1.33-r*r)+(Math.abs(t-.35)<.05?.5:0),.35+.35*fbm(x*.9,y*.9,3),rot(x,y,.7,.48)?4:1,e)}return put(o,-6,1.0,6,e)},hull=yield*bake(130,84,-65,-80,hullAt);
 const TUR=[[-22,-3.4],[-19,-14.6],[-9,-18],[7,-18],[17.6,-9.6],[18,-3.4]];
 const turAt=(x,y,o)=>{let e;
  if((e=inP(TUR,x,y))>=0){let z=6-Math.max(0,.55-e)*1.3-Math.max(0,-12.6-y)*.30-Math.max(0,x-9.5)*.16,al=.96,k=0;
   // A cheek plate, a rear plate, and a weld between
   for(const[i,P]of[[[-18.1,-13.9],[-10.6,-16.5],[-10.6,-4.4],[-20.6,-4.4]],[[-9.4,-16.8],[6.6,-16.8],[15.9,-9.4],[16.6,-4.4],[-9.4,-4.4]]].entries()){const f=inP(P,x,y);if(f<0){if(f>-.3)z-=.25;continue}z+=.7*Math.min(1,f/.22);al=1;if(f>.2)z+=round(P,x,y);
    if(!i){const g=Math.min(x+17.6,-12.2-x,y+9.6,-6.2-y);if(g>0){z+=g<.16?-.5:.55-Math.max(0,.45-g)*.9;if(Math.min(Math.hypot(x+17,y+9),Math.hypot(x+12.8,y+9),Math.hypot(x+17,y+6.8),Math.hypot(x+12.8,y+6.8))<.24)z+=.35}}
    else{const g=Math.min(x+6.2,-1-x,y+14,-8.4-y);if(g>0){z+=g<.18?-.5:.65-Math.max(0,.5-g)*.9-.6*Math.exp(-(Math.pow((x+2.3)/.9,2)+Math.pow((y+9.9)/.8,2)))}for(const Y of[-12.8,-9.7])if(Math.min(.62-Math.abs(x+6.3),.55-Math.abs(y-Y))>0)z+=.95;const s=Math.min(1.25-Math.abs(x+3.2),.32-Math.abs(y+11.4));if(s>0){z+=.9;k=1}else if(s>-.25)z-=.15;if(x>9&&x<10.3&&fbm(x,y*.9,3)<.60||x>11&&x<11.45&&fbm(x,y*.9,3)<.60)k=2}}
   if(chip(x,y,e)){k=1;al=.8}return put(o,z,al,k,e)}
  if((e=inP([[-15.5,-19.6],[-10.4,-20.8],[-10.4,-17],[-15.5,-15.2]],x,y))>=0){const f=Math.abs((x+20)%1.7-.85)<.22;return put(o,4-Math.max(0,.4-e)*1.5+(f?.6:0)+(Math.hypot(x+13,y+18)<1.1?-.8:0),.95,chip(x,y,e)||f&&rot(x,y,.9,.48)?(rot(x,y,.9,.46)?4:1):0,e)}
  if((e=inP(rc(2.6,-22.6,6.4,-17.8),x,y))>=0){const g=Math.min(x-4.1,6-x,y+21.9,-19.7-y);if(g>0){const c=Math.abs(x-4.6-(y+21.9)*.5-.15*Math.sin(y*7))<.09;return put(o,4.2,c?2.2:1,c?1:5,e)}return put(o,5-Math.max(0,.35-e)*1.5+(g>-.28?.5:0)+(Math.min(Math.hypot(x-3.2,y+21.9),Math.hypot(x-3.2,y+18.6),Math.hypot(x-5.7,y+18.6))<.27?.4:0),.95,rot(x,y,.8,.55)?4:fbm(x*1.3,y*1.3+5,3)>.53?1:0,e)}
  if((e=inP([[-6,-21.2],[1.6,-21.2],[2.4,-17.8],[-6.8,-17.8]],x,y))>=0)return put(o,4-Math.max(0,.45-e)*1.5-(Math.abs(y+19.6)<.14?.5:0)+(y>-19.3&&Math.hypot((x+90)%2-1,y+18.6)<.28?.4:0)+(Math.min(.8-Math.abs(x+2.2),.45-Math.abs(y+20.5))>0?.7:0),.97,chip(x,y,e)||rot(x,y,.9,.60)?(rot(x,y,.7,.5)?4:1):0,e);
  if((e=inP([[-17,-.5],[-15,-3.5],[15,-3.5],[17,-.5]],x,y))>=0)return put(o,2+(Math.abs((x+900)%2-1)<.5?.4:0),.45,1,e);return false},tur=yield*bake(60,34,-30,-30,turAt);
 // Gun. Round, so its height follows from how thick it is at each place along it
 const gun=yield*bake(92,24,0,-12,(x,y,o)=>{let r=0,k=1,al=1,f=0;const a=Math.abs(y);
  if(x>=7&&x<31){r=x<15?7.4-(x-7)*.125:x<22?6.4-(x-15)*.229:4.8-(x-22)*.089;k=0;f=1}else if(x>=31&&x<44.6){r=3.5;k=0}else if(x>=44.6&&x<46.4){r=3.9;al=.8}else if(x>=54&&x<61){r=3.5;k=0}else if(x>=68&&x<=80){r=3.3+(x-68)*.05;al=.82}else if(x>=30&&x<76)r=2.5;
  if(a<r){const e=Math.min(r-a,x-7,80-x);let z;
   if(f){const s=a/r;z=r*(s<.5?.92-.10*s:.87-(s-.5)*1.15);if(Math.abs(x-21.5)<.17)z-=.5;const b=Math.min(Math.hypot(x-12,(a-3.6)),Math.hypot(x-12,y),Math.hypot(x-19.4,a-2.7),Math.hypot(x-27.5,a-1.9));if(b<.6)z+=.45*Math.sqrt(1-b*b/.36)+.05;else if(b<.8)z-=.12;if(chip(x,y,Math.min(e,x-7))){k=1;al=.8}}
   else{z=Math.sqrt(r*r-y*y);for(const X of[54.7,60.3,31.8,36.5,42.8])if(Math.abs(x-X)<.16)z-=.4;if(x>68){for(const X of[70.4,74.9])if(x>X&&x<X+2.6&&a<2.3){const g=Math.min(x-X,X+2.6-x,2.3-a);z-=2.2*Math.min(1,g/.2);if(g>.2){k=6;al=.7}}if(x>79.4)z-=.5}if(k===0&&x<44&&x>38.6&&x<41.4&&fbm(x,y*.9,3)<.60)k=2;if(k===0&&fbm(x*1.1,y*1.1+40,3)>.655){k=1;al=.9}
    if(k===1){al*=.62+.75*fbm(x*.35,y*1.5+8,4);if(fbm(x*.42+15,y*.8,4)>(x>67?.55:.57)){k=4;al=.75+.6*fbm(x,y,3)}if(x>68){if(Math.abs(x-68.9)<.14)z-=.5;if(Math.min(Math.hypot(x-69.6,a-2.2),Math.hypot(x-78.6,a-2.4))<.34)z+=.45;let s=0;for(const X of[71.7,76.2])s=Math.max(s,Math.exp(-Math.pow(Math.max(0,Math.abs(x-X)-1.2)/.9,2)-Math.pow(Math.max(0,a-1.9)/1.0,2)));s=Math.max(s,ease((x-78.4)/1.6));al*=1-.72*s*(.6+.8*fbm(x*.8,y*.8,3))}else if(Math.abs((x*1.0+y*.25+90)%7-3)<.12)z-=.18}}
   if(k===0&&f===0&&x>32&&x<41&&y<-1.6&&y>-2.9&&Math.abs((x+900)%1.6-.8)<.13){k=6;al=2}
   return put(o,z+2,al,k,e)}
  if(x>10&&x<41&&y>=3&&y<6){const e=Math.min(x-10,41-x,6-y);return put(o,Math.sqrt(Math.max(0,2.3-Math.pow(y-4.6,2)))-.2+(Math.abs(x-40)<.8?.4:0)+(Math.abs((x+2)%9-4.5)<.5?.45:0),.6+.6*fbm(x*.5,y*1.2,3),fbm(x*.4+4,y*.8,3)>.53?4:1,e)}return false});
 const wheel=[],sprk=[],cover=[];for(let n=0;n<5;n++)wheel.push(yield*rolling(n,false));for(let n=0;n<2;n++)sprk.push(yield*rolling(n,true));for(let n=0;n<7;n++)cover.push(yield*fixed(n));
 // One link of the track, in four states of wear, as it lies on the ground and as it runs over the top
 const links=[];for(let n=0;n<8;n++)links.push(yield*bake(5.4,4.4,-2.7,-2.5,(x,y,o)=>{const e=inP(rc(-1.95,-1.2,1.75,1.05),x,y),pad=inP(rc(-.75,-2.3,.75,-1.0),x,y);if(e>0)return put(o,1.6-Math.max(0,.3-e)*2+(Math.abs(x)<.25?-.5:0)+(Math.abs(Math.abs(x)-1.2)<.2&&Math.abs(y)<.3?.3:0),.78+.5*fbm(x*.8+n*9,y*.8,3),fbm(x*.7+n*7,y*.7+5,3)>.56?4:1,e);if(pad>0&&n%4!==2)return put(o,1,.62,1,pad);const f=inP(rc(-2.5,-.75,2.5,.6),x,y);return f>0?put(o,.3,1.6,6,f):false},1,12,n>3?1.06:1.16));
 const lens=yield*headlamp(),mast=yield*whip(put),tail=yield*taillamp(),jets=yield*jetset(put),door=yield*hatch(put);return{hullAt,turAt,jets,door,tail,hull,tur,gun,wheel,sprk,cover,links,lens,mast}};
// Everything else of ours. Small, so each is made the first time it is wanted or soon after the carriage is done
const things=function*(){const{hash,fbm,ease,stencil,jag}=Wreck.kit,T={},put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true},chip=(x,y,e,w=.75)=>e<w&&fbm(x*1.3,y*1.3,3)>.50+e*.16,N3=stencil('03'),hy=Math.hypot,ab=Math.abs;
 const add=function*(n,w,h,ox,oy,at,k,d=1.10){T[n]={c:yield*bake(w,h,ox,oy,at,0,k||K,d),w,h,ox,oy}};
 // The drone, 40 across in the air and 23 folded. A small box of instruments with one eye, and a rotor in a duct on each side that folds up against it
 yield*add('drone',18,18,-9,-9,(x,y,o)=>{let e;if(ab(x-2.6)<.34&&y<-4.4&&y>-7.2)return put(o,2,.8,1,.34-ab(x-2.6));
  if((e=1.55-hy(x+.2,y-4.7))>0){const r=hy(x+.2,y-4.7);return put(o,r<.95?3.2:5.2,1,r<.95?5:1,e)}
  if((e=inP([[-5.6,-3.6],[-4.4,-4.8],[4.4,-4.8],[5.6,-3.6],[5.6,2.6],[4.2,4],[-4.2,4],[-5.6,2.6]],x,y))>0){let z=5-Math.max(0,.9-e)*1.3,k=0,al=1;if(y>-2.5&&y<-.7)k=2;const g=inP(rc(-3.9,.3,3.9,2.7),x,y);if(g>0)z+=g<.22?-.5:.35;if(Math.min(hy(ab(x)-4.5,y+3.7),hy(ab(x)-4.5,y-2.5))<.42)z+=.5;if(chip(x*.9,y*.9+7,e,1.2)){k=fbm(x,y,3)>.5?4:1;al=.85}return put(o,z,al,k,e)}
  return ab(y+.4)<.75&&ab(x)<8.4?put(o,2.2,.75,1,.75-ab(y+.4)):false},14);
 yield*add('duct',16,8,-8,-4,(x,y,o)=>{let e;const u=ab(x),a=ab(y);if((e=Math.min(7-u,a-1.25,2.75-a))>0){const s=y<0?0:1;return put(o,3.6+Math.sqrt(Math.max(0,e))*.9+(ab(u-5)<.34?.5:0),.95,chip(x*.8+s*9,y,e,.8)?(fbm(x*.9,y+s*5,3)>.52?4:1):s===0&&ab(x-1.8)<1.3?2:0,e)}
  if(u<.75&&a<1.6)return put(o,2.8,.7,1,.75-u);if(u>5.9&&u<6.7&&a<1.5)return put(o,2.6,.7,1,.4);return u<6.4&&a<1.5?put(o,-2,1,6,1):false},14);
 // Its box on the back deck, and one half of the lid
 yield*add('bay',16,10,-8,-9,(x,y,o)=>{let e;if((e=Math.min(6.9-ab(x),y+7.5,-y))<=0)return false;let z=4.4-Math.max(0,.7-e)*1.5,k=0,al=1;if(y<-6.5)z+=.7;if(ab(y+2.1)<.42)k=2;for(const u of[-5.9,0,5.9])if(hy(ab(x)-ab(u),y+5.1)<.42)z+=.5;const g=inP(rc(-3.6,-5.6,3.6,-3),x,y);if(g>0)z+=g<.24?-.6:.3;
  if(chip(x*.9+3,y+5,e,1.1)){k=fbm(x+2,y,3)>.5?4:1;al=.85}return put(o,z,al,k,e)},14);
 yield*add('baylid',8,3,-.5,-1.6,(x,y,o)=>{const e=Math.min(x,6.95-x,y+1.25,-y);if(e<=0)return false;return put(o,4.6-Math.max(0,.45-e),.98,chip(x+5,y*1.4,e,.9)?(fbm(x,y+4,3)>.5?4:1):ab(x-5.2)<.55?2:0,e)},14);
 // A mine. Two cast halves bolted together, and six blunt feelers
 yield*add('mine',28,28,-14,-14,(x,y,o)=>{const r=hy(x,y),t=Math.atan2(y,x);if(r<8.4){let z=Math.sqrt(Math.max(0,74-r*r))*.9,k=0,al=.62;if(ab(y+.2)<.5)z-=.9;if(ab(y+.2)<1.9&&ab(y+.2)>.6&&ab((x+20)%3.2-1.6)<.6)z+=.7;if(r<3.5){z=r<2.7?4.5:8.6;k=r<2.7?6:1;al=1}else if(y<-3.4&&y>-5.6){k=(x+y+40)%3.4<1.7?3:6;al=1}if(k===0&&fbm(x*.35,y*.35,4)>.53){k=4;al=1.2}return put(o,z,al,k,8.4-r)}const a=Math.round(t/TAU*6)*TAU/6,u=x*Math.cos(a)+y*Math.sin(a),v=ab(-x*Math.sin(a)+y*Math.cos(a)),w=u>11?1.7:1.1;return u<12.6&&v<w?put(o,2+Math.sqrt(w*w-v*v),.75,fbm(x*.5,y*.5,2)>.5?4:1,Math.min(w-v,12.6-u)):false},8);
 // Shells, flying to the right. A drill, a fat breaking round, a capsule for the mine, and bells and canisters that do no harm
 const shell=(n,L,r0,band,f)=>add(n,L+4,r0*2+4,-L*.62-2,-r0-2,(x,y,o)=>{const u=(x+L*.62)/L,a=ab(y);if(u<0||u>1)return false;const r=f(u)*r0;if(a>=r)return false;let z=Math.sqrt(r*r-y*y)*1.1,k=1,al=1;if(u>band[0]&&u<band[1]){k=band[2];al=1.1}if(ab(u-band[0])<.03||ab(u-band[1])<.03)z-=.35;if(n==='borer'&&u>.2){z+=((u*L*.9+y*.8+20)%1.9<.8?-.8:.3)}if(n==='chime'&&u>.5&&ab(y)<r0*.5&&ab((u*L)%2.2-1.1)<.5){z-=1.2;k=6}if(k!==2&&k!==3&&fbm(x*.5+n.length*7,y*.5,3)>.60)k=4;return put(o,z,al,k,Math.min(r-a,u*L,(1-u)*L+.3))},12);
 yield*shell('borer',27,2.1,[.05,.15,7],u=>u<.78?1:Math.max(.08,1-(u-.78)/.22));yield*shell('breaker',20,4.8,[.40,.58,2],u=>u<.10?.8:u<.58?1:Math.sqrt(Math.max(0,1-Math.pow((u-.58)/.42,2))));yield*shell('mineS',17,5,[.42,.60,3],u=>Math.pow(Math.max(0,1-Math.pow(ab(u*2-1),3.4)),.5));
 yield*shell('chime',17,4.6,[.16,.34,8],u=>u<.10?.55:Math.pow(Math.max(0,1-Math.pow(ab((u-.1)/.9*2-1),3)),.4));yield*shell('other',16,4.4,[.34,.62,0],u=>u<.08||u>.92?.6:u<.16||u>.84?.82:1);
 // Three satellites, sixteen years out of the yard and looking it. The Relay has a dish, the Ear a long boom, the Mirror a great dented sheet
 const cell=(x,y,o,a,b,miss)=>{const e=inP(rc(a,-5,b,5),x,y);if(e<0)return false;const u=(x-a)%4.1,v=(y+5)%5,i=(x-a)/4.1|0,j=(y+5)/5|0;if(hash(i+miss*7,j+miss)<.16&&e>.5)return ab(u-v)<.5?put(o,0,.6,1,1):false;const fr=u<.45||v<.45||e<.45;return put(o,fr?1.5:.9+(hash(i,j+miss)-.5)*.5+(u-v)*.05,fr?.8:.8+.7*hash(i+3,j+miss*3),fr?1:7,e)};
 for(const[i,n]of['sat0','sat1','sat2'].entries())yield*add(n,64,38,-32,-22,(x,y,o)=>{let e;
  if((e=inP([[-6.5,-4],[-4.5,-6],[4.5,-6],[6.5,-4],[6.5,5],[5,6.5],[-5,6.5],[-6.5,5]],x,y))>0){let z=6-Math.max(0,.9-e)*1.4,k=0,al=1;if(y>1.4&&y<3)k=2;const g=inP(rc(-4.4,-4,1,.4),x,y);if(g>0)z+=g<.25?-.6:.5;if(x>2&&y<0){k=8;al=.8+.3*hash(x*1.2|0,y*1.2|0);z+=(hash(x*.9|0,y*.9|0)-.5)*.7}if(k===0&&chip(x,y,e,1.6)){k=fbm(x,y,2)>.5?4:1}return put(o,z,al,k,e)}
  if(i===0){const r=hy(x,(y+12.5)*1.9);if(y<-9&&r<8.5)return put(o,3+r*.35,.95,r<1.6?1:0,(8.5-r)*.6);if(ab(x)<.7&&y<-5&&y>-13)return put(o,2,.7,1,.7-ab(x))}
  if(i===1){if(y<-5&&y>-21&&ab(x)<.75)return put(o,2+(ab((y+30)%3-1.5)<.4?.8:0),.8,1,.75-ab(x));for(const[a,w]of[[-20,6],[-16,8.5],[-12,11]])if(ab(y-a)<.5&&ab(x)<w)return put(o,2,.85,1,.5-ab(y-a))}
  if(i===2){const q=inP([[-16,-20],[15,-18.5],[16.5,-9],[-15,-8]],x,y);if(q>0){const b=fbm(x*.10,y*.14,3),s=ab((x+40)%10.5-5)<.25||ab(y+14)<.25;return put(o,3+b*6-(s?.6:0),1.05,s||q<.5?1:0,q)}if(ab(ab(x)-3)<.5&&y<-5&&y>-9)return put(o,1,.7,1,.5)}
  const d=i===1?.0:1;if(d||x>0)if(cell(ab(x),y,o,10,i===2?22:30.5,i*2+(x>0?1:0)))return true;if(!d&&cell(ab(x),y,o,10,26.2,5))return true;return ab(y)<.8&&ab(x)<11?put(o,1.6,.7,1,.8-ab(y)):false},8);
 // The plate torn from the Wedge, sixteen years in the gully. Scorched at one end, buckled, and holed where the rivets pulled
 yield*add('scrap',90,46,-45,-24,(x,y,o)=>{let e=inP([[-33,16],[-39,-9],[-12,-18],[16,-17],[39,-18],[42,5],[31,17]],x,y);e-=(ab(x)>24?2.6:.9)*jag(x*.16+y*.21,9)+.8*jag(x*.7-y*.6,4);if(e<0)return false;
  const hole=hy((x-23)*.8,y+9.5)-2.6-1.3*jag(Math.atan2(y+9.5,x-23)*2+9,5);if(hole<0)return put(o,-3,.6,6,e);let z=6+Math.sin(x*.11+1)*2.2+Math.sin(x*.05+y*.16)*1.6-Math.max(0,.9-e)*1.6+(hole<.9?1.1*(.9-hole):0),k=1,al=.86+.3*fbm(x*.1,y*.3,3);
  for(const X of[-11+y*.07,15+y*.05]){const d=ab(x-X);if(d<.28)z-=1;else if(d<2.1)z+=.55}if(ab(y-9.5)<.25)z-=.8;
  let b=9;for(const X of[-12.3+y*.07,-9.7+y*.07,13.7+y*.05,16.3+y*.05])b=Math.min(b,hy(x-X,(y+90)%4.4-2.2));b=Math.min(b,hy((x+90)%5-2.5,y-8.2),hy((x+90)%5-2.5,y+13));if(b<.62)z+=.55;else if(b<.9)z-=.25;
  const paint=fbm(x*.13+4,y*.16,4)<.55-.12*(e<2.4);if(y>-6&&y<-.4&&fbm(x*.3,y*.5,3)<.60)k=2,al=1;else if(paint)k=0,al=.62;if(k!==2&&fbm(x*.16+30,y*.2,4)>.53||fbm(x*.4,y*.4+7,3)>.64)k=4,al=.8+.5*fbm(x*.5,y*.5,2);
  const burn=ease((-20-x+9*fbm(x*.2,y*.2,3))/12);al*=1-.72*burn;return put(o,z,al,k,e)},6,1.12);
 // The flare hangs from a small patched parachute. Its light is at 0,0
 yield*add('chute',34,44,-17,-41,(x,y,o)=>{let e;if((e=1.9-ab(x))>0&&y>-9.5&&y<-.6)return put(o,4+Math.sqrt(Math.max(0,3.7-x*x))+(ab((y+20)%2.9-1.4)<.25?-.5:0),y>-2.6?.35:.9,y>-2.6?6:y<-6.6&&y>-8.2?2:fbm(x,y,3)>.52?4:1,Math.min(e,y+9.5,-.6-y));
  const u=x/14.5,top=-39+13*(1-Math.sqrt(Math.max(0,1-u*u))),n=ab((x/4.8+20.5)%1-.5)*2,foot=-26.4-1.7*(1-n*n);if(ab(u)<1&&y>top&&y<foot){e=Math.min((y-top)*.8,foot-y,14.5-ab(x));const g=Math.floor(x/4.8+20.5),patch=inP([[3,-35.5],[7.6,-34],[7,-29.6],[2.2,-30.6]],x,y)>0;return put(o,4+(1-n*n)*1.9+Math.sqrt(Math.max(0,1-u*u))*3+(patch?.5:0)+.5*fbm(x*.5,y*.3,3),patch?.72:.58+.34*fbm(x*.3,y*.2+4,3)-.2*(n>.93),patch?3:g===19&&fbm(x*.5,y*.5,3)<.62?2:fbm(x*.4+9,y*.35,3)>.60?4:0,e)}
  if(y<=-9&&y>-27.5){const t=(y+9.5)/-17.5;for(const a of[-13.6,-7,0,7,13.6])if(ab(x-a*t)<.26)return put(o,2,.5,6,.26-ab(x-a*t))}return false},8,1.06);
 // A marker flag, cut from hull plate, and a survey stake
 yield*add('flag',28,44,-4,-41,(x,y,o)=>{let e=.95-ab(x);if(e>0&&y>-39.5&&y<2)return put(o,2+Math.sqrt(e)*1.2+(ab((y+50)%9-4.5)<.3?.4:0),.85,fbm(x,y*.3,3)>.57?4:1,Math.min(e,y+39.5));e=Math.min(y+38.5,-24.5-y,x-.4,(20.5-x)*.34-ab(y+31.5)+(jag(x*.35,3)-.5)*1.1);if(e>0){const b=ab(x-6)<1.1?1:0;let z=1.6+Math.sin(x*.42)*.9;for(const q of[-36.5,-31.5,-26.5])if(hy(x-2.2,y-q)<.55)z+=.6;return put(o,z,1,chip(x,y,e,1.3)?4:b?6:3,e)}return false},8);
 yield*add('stake',20,72,-10,-68,(x,y,o)=>{let e=inP(rc(-7.5,-65.5,7.5,-54),x,y);if(e>0){let z=6-Math.max(0,.9-e)*1.4,k=fbm(x*.4,y*.4,3)<.60?2:1;const g=hy(x,y+59.8);if(g<3){z+=g<2?-1.5:.8;k=g<2?5:1}for(const a of[-6,6])for(const b of[-64,-55.5])if(hy(x-a,y-b)<.55)z+=.5;return put(o,z,1,k,e)}e=1.7-ab(x);if(e>0&&y<3&&y>-55){const b=((y+60)%16)<8&&y>-44;return put(o,2+Math.sqrt(1.7*1.7-x*x)+(ab(y+28)<1.2?1:0),1,fbm(x*.8,y*.4,3)>.60?4:b?2:0,e)}e=inP([[-5,3],[-3,-3],[3,-3],[5,3]],x,y);return e>0?put(o,3-Math.max(0,.6-e),.8,1,e):false},7);
 // The block and hook on the end of each landing cable
 yield*add('block',14,14,-7,-9,(x,y,o)=>{let e=inP([[-4.6,-5],[-3,-7.5],[3,-7.5],[4.6,-5],[4.6,1],[3.2,3],[-3.2,3],[-4.6,1]],x,y);if(e>0){const r=hy(x,y+2.4);return put(o,4-Math.max(0,.8-e)*1.4+(r<2?1.2:r<2.4?-.6:0),1,r<2?1:y>.4?fbm(x,y,2)<.62?2:1:chip(x,y,e,1.3)?4:1,e)}return ab(x)<1.1&&y<4.6&&y>2?put(o,2,.7,1,1.1-ab(x)):false},10);
 // The mast, lashed up from the wreck's own frames. Tubes are laid one over another
 {const TOP=-156,W=y=>5+9*(y-TOP)/-TOP,tubes=[];for(let y=0,i=0;y>-136;y-=19,i++){const a=W(y),b=W(y-19);tubes.push([i%2?-a:a,y,i%2?b:-b,y-19,1.0,0]);if(i!==4)tubes.push([i%2?a:-a,y,i%2?-b:b,y-19,1.05,2.4]);tubes.push([-a,y,a,y,.95,3.6])}tubes.push([-14,2,-5,TOP+8,2.1,5],[14,2,5,TOP+8,2.1,5],[0,TOP+16,0,TOP,4,6],[-8,TOP+9,8,TOP+9,1.7,9]);
  const BN=stencil('WEDGE');yield*add('mast',48,172,-24,-166,(x,y,o)=>{let e=inP([[-15,-28],[-13.5,-29.5],[13.5,-29.5],[15,-28],[15,-4.5],[13.5,-3],[-13.5,-3],[-15,-4.5]],x,y);if(e>0){let z=13-Math.max(0,1-e)*1.4,k=0,al=.95;if(y>-11&&y<-7.6)k=fbm(x*.4,y*.4,3)<.62?2:1;if(y>-25.5&&y<-21)z-=1;const m=BN(x/4.2,(y+16.4)/4.2);if(m>.5){k=6;al=1.6}for(const a of[-13.4,13.4])for(const b of[-27.8,-4.8])if(hy(x-a,y-b)<.6)z+=.6;if(k===0&&chip(x,y,e,1.8))k=4;return put(o,z,al,k,e)}
   for(const a of[-10,9.4])if((e=inP(rc(a-4.6,-83,a+4.6,-63),x,y))>0){let z=10-Math.max(0,.8-e)*1.4;for(const b of[-80.5,-76,-70,-65.5])for(const c of[-2.6,2.6])if(hy(x-a-c,y-b)<.75)z+=.8;return put(o,z,1,fbm(x*.3,y*.3,3)<.58?2:4,e)}
   let hit=0,best=-9;for(const[a,b,c,d,r,z0]of tubes){const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v))),q=hy(x-a-u*t,y-b-v*t);if(q<r){const z=z0+Math.sqrt(r*r-q*q)*1.2;if(z>best){best=z;hit=r-q}}}if(best<-5)return false;return put(o,best+(ab((y+200)%19-9.5)<.5&&hit>1?.5:0),.9,fbm(x*.22,y*.10+20,4)>.55?4:fbm(x*.3+9,y*.2,2)>.52?0:1,hit)},5)}
 return T};
let small=null;const all=()=>small??=Wreck.kit.work(things);
let job=null,done=null,since=0;const ready=()=>job??=Wreck.kit.work(function*(){done=yield*make();since=performance.now();return done});
const now=()=>{if(!done){ready().get();since=-1e9}return done},shown=()=>Math.min(1,(performance.now()-since)/700);
addEventListener('load',()=>{setTimeout(()=>ready().warm(true),60);setTimeout(()=>all().warm(),2500)});
const put=(g,n,x=0,y=0,k=1)=>{const t=all().get()[n];Hard.shrink(g,t.c,x+t.ox*k,y+t.oy*k,t.w*k,t.h*k)},glow=(g,x,y,r,c,a)=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha*=a;const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(.3,c+'66');q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore()};
// ---------- Smoke, fire, dust and light ----------
// Small pictures made once. They are grey, and each colour that is asked for is laid over a copy and kept
const fxMake=function*(){const{fbm,ease,clamp,mix,late}=Wreck.kit,X={puff:[],resin:[],old:[]},N=72,pic=function*(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),d=q.createImageData(w,h);for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const v=f(n,j);d.data.set(v.map(a=>255*clamp(a,0,1)),i*4)}}q.putImageData(d,0,0);return c};
 // Smoke, lumpy and soft at the edge, lit from ahead and above
 for(let s=0;s<5;s++){const D=(x,y)=>{const r=Math.hypot(x,y);return Math.max(0,1-r*1.06+(fbm(x*1.7+s*9+5,y*1.7+s*4,3)-.5)*.95+(fbm(x*3.1+s*7,y*3.1,4)-.5)*.75)*ease((1-r)*5)};
  X.puff.push(yield*pic(N,N,(n,j)=>{const x=(n+.5)/N*2-1,y=(j+.5)/N*2-1,d=D(x,y);if(d<=0)return[0,0,0,0];const e=.07,l=clamp(.70+((d-D(x+e,y))*.9-(d-D(x,y+e))*-.2+(d-D(x,y-e))*1.0)*1.7,.30,1.15);return[l,l*.985,l*.97,ease(d*1.35)*(.62+.38*fbm(x*6+s,y*6,2))]}))}
 // Resin, as it lands and after it has begun to fail. Thick amber with grit in it
 for(const[L,bad]of[[X.resin,0],[X.old,1]])for(let s=0;s<4;s++)L.push(yield*pic(56,56,(n,j)=>{const x=(n+.5)/28-1,y=(j+.5)/28-1,a=Math.atan2(y,x),r=Math.hypot(x,y)/(.76+.42*(fbm(Math.cos(a)*1.4+s*5+3,Math.sin(a)*1.4+bad,3)-.3));if(r>1.06)return[0,0,0,0];const h=Math.sqrt(Math.max(0,1-r*r)),b=fbm(x*3+s*4,y*3,3),l=.50+.55*clamp(x/r*.35*r*r-y*.55+h*.35,-.6,.9),gr=fbm(x*8+s,y*8+4,2)>.72?.84:1,cr=bad&&Math.abs(fbm(x*2.6+s*3,y*2.6,2)-.5)<.022?.25:1,sp=Math.exp(-(Math.pow((x-.26)/.11,2)+Math.pow((y+.36)/.07,2)))*(bad?.10:.42),th=.45+.55*h;
   return[mix(bad?.38:.46,bad?.60:.92,th*b*1.5)*l*gr*cr*1.25+sp,mix(.20,bad?.30:.56,th*b*1.5)*l*gr*cr*1.2+sp*.9,mix(.05,.13,b)*l*gr*cr+sp*.6,(1.06-r)*9*.93]}));
 // The edge of a blast, broken where the air was thin
 X.ring=yield*pic(200,200,(n,j)=>{const x=(n+.5)/100-1,y=(j+.5)/100-1,r=Math.hypot(x,y),a=Math.atan2(y,x),c=Math.cos(a),s=Math.sin(a),w=fbm(c*2.2+4,s*2.2+4,3),q=r-.90-(w-.5)*.12,v=Math.exp(-Math.pow(q/(q>0?.022:.075),2))*ease((fbm(c*3.4+9,s*3.4,3)-.22)*2.2)+.22*ease((r-.25)/.6)*(q<0?1:0)*ease((fbm(x*4,y*4+3,4)-.3)*2);return[1,1,1,v*ease((1-r)*14)]});
 // A length of the laser. Hot air tears at its edge, and it joins to itself end to end
 X.ray=yield*pic(192,64,(n,j)=>{const t=n/192*TAU,v=(j+.5)/32-1,A=f=>fbm(Math.cos(t)*f+9,Math.sin(t)*f+v*.8+9,3),w=(A(2.6)-.5)*.10,q=v-w,a=Math.exp(-Math.pow(q/.050,2)),m=Math.exp(-Math.pow(q/(.10+.10*A(5)),2)),h=Math.exp(-Math.pow(v/.42,2))*(.25+.85*fbm(Math.cos(t)*4+20,Math.sin(t)*4+v*4,4))*ease((1-Math.abs(v))*4);const o=clamp(a+m*.75+h*.34,0,1);return[1,clamp(.24+.30*m+.60*a,0,1),clamp(.05+.10*m+.80*a,0,1),o]});
 // Fine dust. Thin, torn and soft to nothing at the edge, with no light of its own, so it can be turned any way
 X.mist=[];for(let s=0;s<7;s++)X.mist.push(yield*pic(112,112,(n,j)=>{const x=(n+.5)/56-1,y=(j+.5)/56-1,r=Math.hypot(x,y);if(r>=1)return[0,0,0,0];const a=fbm(x*1.5+s*11,y*1.5+4,3)-.5,b=fbm(x*1.5+5,y*1.5+s*7,3)-.5,v=fbm(x*1.9+a*2.6+s*3,y*1.9+b*2.6,4);return[1,1,1,Math.pow(1-r*r,1.7)*ease((v-.24)/.52)*(.72+.56*fbm(x*7+a*3+s,y*7+b*3,3))]}));
 return X};
let fxJob=null;const fxs=()=>fxJob??=Wreck.kit.work(fxMake),fx=()=>fxs().get(),tints=new Map();addEventListener('load',()=>setTimeout(()=>fxs().warm(),1500));
const tint=(c,col)=>{let m=tints.get(c);if(!m)tints.set(c,m=new Map());let t=m.get(col);if(!t){if(m.size>40)m.clear();t=document.createElement('canvas');t.width=c.width;t.height=c.height;const q=t.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='multiply';q.fillStyle=col;q.fillRect(0,0,t.width,t.height);q.globalCompositeOperation='destination-in';q.drawImage(c,0,0);m.set(col,t)}return t};
const puff=(g,i,x,y,w,h,col,a=1,rot=0)=>{const p=fx().puff;g.save();g.globalAlpha*=Math.max(0,Math.min(1,a));g.translate(x,y);g.rotate(rot);g.drawImage(tint(p[(i%5+5)%5|0],col),-w,-h,w*2,h*2);g.restore()};
// A lamp behind dirty glass
const bulb=(g,x,y,r,on,lit='#ffd0a0',edge='#c2381c')=>{const q=g.createRadialGradient(x+r*.1,y+r*.1,0,x,y,r);if(on){q.addColorStop(0,'#fff4dc');q.addColorStop(.35,lit);q.addColorStop(.85,edge);q.addColorStop(1,'#3a100a')}else{q.addColorStop(0,'#7a2618');q.addColorStop(.7,'#47140d');q.addColorStop(1,'#1c0806')}g.fillStyle=q;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.fillStyle=on?'#ffffff50':'#e9a89050';g.beginPath();g.ellipse(x+r*.34,y-r*.40,r*.26,r*.14,.6,0,TAU);g.fill()};
// One scrap of whatever is flying about. Hot colours throw sparks, which cool as they go, and smoke. The rest is grit and dust
const bit=(g,p,k)=>{let s=p.is;if(!s){const n=parseInt(p.c.slice(1,7),16),R=n>>16,B=n&255,hot=R>240&&B<190||p.r===1.6;s=p.is=p.as||(p.r===1.6?1:B>R+30&&R>150?5:hot?(p.r<5.4?1:2):p.r<3.6?3:4);p.n=(p.r*977|0)%97;if(s===2)p.c='#8a6a58'}
 if(s===1){const v=Math.hypot(p.vx,p.vy)||1,l=p.r===1.6?2+v*.012:Math.min(15,v*.042)+1;g.save();g.globalCompositeOperation='lighter';g.globalAlpha=Math.min(1,k*1.5);g.lineCap='round';g.strokeStyle=p.r!==1.6&&k>.72?'#ffe3ae':p.c;g.lineWidth=.35+p.r*.12*k;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx/v*l,p.y-p.vy/v*l);g.stroke();g.restore();return}
 if(s===3){const a=p.n+p.t*(p.n%7-3)*2.4,r=p.r*.72;g.globalAlpha=Math.min(1,k*2);for(const[c,d]of[['#1a1212',.35],[p.c,0]]){g.fillStyle=c;g.beginPath();for(let i=0;i<4;i++){const b=a+i*1.6+(p.n>>i&1)*.5,q=r*(.7+((p.n>>i+1)&1)*.5);g.lineTo(p.x+Math.cos(b)*q-d,p.y+Math.sin(b)*q+d)}g.fill()}return}
 const R=p.r*(1.9+p.t*3.4);puff(g,p.n,p.x,p.y,R,R*.9,p.c,k*(s===5?.5:.62),p.n+p.t*(p.n%5-2)*.3)};
// A blast, a burst or a shove. f is how far through it is
const ring=(g,r,f)=>{const X=fx(),e=Wreck.kit.ease(Math.min(1,f*1.4)),seed=(r.x*7+r.y*3|0)%60;g.save();g.translate(r.x,r.y);g.globalCompositeOperation='lighter';
 if(r.soft){const R=8+r.r*e,q=g.createRadialGradient(0,0,0,0,0,R);q.addColorStop(0,r.c+'18');q.addColorStop(.5,r.c+'10');q.addColorStop(.8,r.c+'b0');q.addColorStop(1,r.c+'00');g.globalAlpha=.6*(1-f)*Math.min(1,f*6);g.fillStyle=q;g.beginPath();g.arc(0,0,R,0,7);g.fill();return g.restore()}
 if(r.flash){const k=(1-f)*(r.k||1),n=seed+(f*3|0);g.rotate(r.a);puff(g,n,15,0,24,8.5,'#ffb45a',k);puff(g,n+1,7,0,13,7,'#fff0cc',k);for(const s of[-1,1])puff(g,n+2,-6,s*8,5,10,'#ff9a4a',k*.8,s*.35);glow(g,4,0,44,'#ffc880',k*.6);return g.restore()}
 if(r.boom){const k=Math.max(0,1-f*1.5),R=r.r*(.30+.38*e);if(k>0){glow(g,0,0,r.r*1.25,'#ffb060',k*.7);puff(g,seed,0,0,R,R,'#ff8a3a',k*1.1,seed);puff(g,seed+2,0,0,R*.62,R*.62,'#ffe2a0',k*k*1.2,seed+f)}}
 if(r.cone){g.rotate(r.a);g.beginPath();g.moveTo(0,0);g.arc(0,0,r.r*1.05,-.55,.55);g.clip();for(const[d,a]of[[1,.95],[.84,.5],[.68,.28]]){const R=Math.max(1,r.r*f*d*1.1);g.save();g.rotate(seed+d*9);g.globalAlpha=(1-f)*a;g.drawImage(tint(X.ring,r.c),-R,-R,R*2,R*2);g.restore()}return g.restore()}
 const R=r.r*e*1.08;g.rotate(seed);g.globalAlpha=(1-f)*(r.boom?.75:.9);g.drawImage(tint(X.ring,r.c),-R,-R,R*2,R*2);g.restore()};
// The laser, from x,y along a, from the muzzle at l0 to l1
const ray=(g,x,y,a,l0,l1,k,t)=>{const X=fx(),W=150,h=30*(.90+.10*Math.sin(t*31))*k;g.save();g.translate(x,y);g.rotate(a);g.globalCompositeOperation='lighter';let u=l0,o=(W-t*420%W)%W;while(u<l1-.5){const n=Math.min(W-o,l1-u);g.drawImage(X.ray,o/W*192,0,Math.max(.5,n/W*192),64,u,-h,n+.35,h*2);u+=n;o=0}
 const n=t*24|0;puff(g,n,l0+4,0,11*k,6*k,'#ff9a50',.8,n);puff(g,n,l1,0,24*k,20*k,'#ff7a30',.75,n*1.7);puff(g,n+2,l1,0,11*k,10*k,'#fff0cc',.95,n*2.3);glow(g,l1,0,62*k,'#ff8a3a',.6);g.restore()};
const resin=(g,x,y,r,old,n=0,a=0,st=1)=>{const L=old?fx().old:fx().resin;g.save();g.translate(x,y);g.rotate(a);g.drawImage(L[(n%4+4)%4|0],-r*1.25*st,-r*1.25/Math.sqrt(st),r*2.5*st,r*2.5/Math.sqrt(st));g.restore()};
const flare=(g,l,k,t)=>{g.save();g.globalAlpha=k;g.translate(l.x,l.y);g.rotate(Math.sin(l.t*1.3)*.10);put(g,'chute');g.globalCompositeOperation='lighter';const n=t*15|0;puff(g,n,0,3.4,5.5,7.5,l.c,.9,n%3*.2);puff(g,n+1,0,1.8,3.2,4,'#fff6e0',1);glow(g,0,2,30+2*Math.sin(t*9),l.c,.8);for(let i=0;i<4;i++){const u=(t*1.1+i*.27)%1;g.globalAlpha=k*(1-u);g.fillStyle='#ffe2b0';g.fillRect(Math.sin(i*5+l.x+u*3)*5*u,4+u*24,.8,1.5)}g.restore()};
// A cloud of fine dust in thin air. R is how far it reaches and age how long it has been open. It bursts small, spreads, thins, and leaves wisps that go one by one
const HASH=(i,s)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v)},soft=(v,a,b)=>{v=Math.max(0,Math.min(1,(v-a)/(b-a)));return v*v*(3-2*v)},
 waft=(g,i,x,y,w,h,col,a,rot)=>{if(a<.004)return;const p=fx().mist;g.save();g.globalAlpha*=Math.min(1,a);g.translate(x,y);g.rotate(rot);g.drawImage(tint(p[i%p.length|0],col),-w,-h,w*2,h*2);g.restore()};
const cloud=(g,c,R,age,o={})=>{const s=c.seed??=Math.random()*97,sx=(o.sun??1)<0?-1:1,open=1-Math.exp(-age*3.4),dens=(o.k??1)*soft(age,-.05,.25)*(1+.5*Math.exp(-age*2.6))*(1-.58*soft(age,1.8,4.5)),sink=5*age+2.2*Math.max(0,age-3.5)**2;
 for(let i=0;i<20;i++){const q=n=>HASH(i+1,s+n*7.3),end=4.9+q(1)*2.9,a=dens*soft(end-age,0,2.6);if(a<.01)continue;
  const th=i*2.4+q(2)*1.5+age*(.05+.11*q(3))*(q(4)<.5?-1:1),d=R*.80*Math.sqrt((i+.4)/20)*(.35+.65*open)*(1+.035*age),wob=Math.sin(age*(.35+.3*q(5))+q(6)*6)*R*.035,X=c.x+Math.cos(th)*d+wob,Y=c.y+Math.sin(th)*d*.86+sink*(.6+.8*q(7))-wob*.6,w=R*(.46+.42*q(8)*q(8))*(.45+.55*open)*(1+.05*age),h=w*(.62+.34*q(9)),
   lit=((X-c.x)*sx*.55-(Y-c.y-sink))/R+(q(10)-.5)*.35;
  waft(g,i+(s*7|0),X,Y,w,h,lit>.22?'#e6d6c8':lit>-.16?'#a9a0bb':'#5d566f',a*(.18+.14*q(11))*(lit>.22?.82:lit<-.16?1.25:1),q(12)*6.3+age*(.05+.10*q(13))*(q(14)<.5?-1:1))}
 // It gathers a little round whatever it has caught
 for(const[x,y,r,n]of o.held||[])for(let i=0;i<4;i++){const q=m=>HASH(i+3,s+m*5.1+n),b=q(1)*6.3+i*1.57+age*.22;waft(g,i+n,x+Math.cos(b)*r*.72,y+Math.sin(b)*r*.6+r*.12,r*(.75+.5*q(2)),r*(.55+.4*q(3)),i%2?'#d6c8c4':'#9990ab',dens*.30,q(4)*6.3+age*.1)}
 // Single grains out to the edge of its reach
 const f=dens*soft(6.4-age,0,2.5);if(f>.02){g.save();for(let i=0;i<44;i++){const q=n=>HASH(i+60,s+n*3.7),b=q(1)*6.3+age*.09*(q(2)-.3),d=R*Math.sqrt(q(3))*(.3+.7*open),z=.5+q(4)*.8;g.globalAlpha=f*(.16+.34*q(5))*(.6+.4*Math.sin(age*(1+q(6)*2)+i));g.fillStyle=q(7)<.6?'#eadccb':'#aaa2c4';g.fillRect(c.x+Math.cos(b)*d,c.y+Math.sin(b)*d+sink*q(8),z,z)}g.restore()}};
// The drone's lamp, shining down through the same dirty glass as ART-0's
const downlight=(g,y)=>{const L=done?.lens?.[2];if(!L)return;g.save();g.globalCompositeOperation='lighter';g.translate(0,y);g.rotate(Math.PI/2);g.drawImage(L,-1,-86,205,172);g.drawImage(L,-1,-60,190,120);g.restore()};
// A wire rope, old and furred with rust. Short strokes across it show the lay of the strands
const rope=(g,x0,y0,x1,y1,w=1.8)=>{g.save();g.lineCap='butt';for(const[c,l,d]of[['#0c0a0b',w+.9,0],['#5b4a3f',w,0],['#a3917f',w*.45,[1.3,1.5]],['#3a2218',w,[2,23]]]){g.strokeStyle=c;g.lineWidth=l;g.setLineDash(d||[]);g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}g.restore()};
const blade=(g,x,y,w,a)=>{if(w<.5)return;const q=g.createLinearGradient(x-w,0,x+w,0);for(const[s,v]of[[0,0],[.18,1],[.46,.45],[.54,.45],[.82,1],[1,0]])q.addColorStop(s,`rgba(206,190,170,${a*v})`);g.fillStyle=q;g.beginPath();g.ellipse(x,y,w,1,0,0,TAU);g.fill()};
const bay=(g,open)=>{put(g,'bay');for(const k of[-1,1]){g.save();g.translate(k*6.95,-7.4);g.scale(-k,1);g.rotate(-open*2.05);put(g,'baylid');g.restore()}};
 const drone=(g,on,t,fold=on?0:1)=>{const f=fold*fold*(3-2*fold);for(const k of[-1,1]){g.save();g.translate(k*(13.3-5.7*f),-.4-2.1*f);g.rotate(-k*f*Math.PI/2);if(on&&f<.5)blade(g,0,-.3,6.4*Math.abs(Math.sin(t*40+k)),.34);put(g,'duct');if(on&&f<.5)blade(g,0,.2,6.4*Math.abs(Math.sin(t*40+k)),.24);g.restore()}put(g,'drone');
 // Its light is kept to a size that can be found when the whole level is in view
 const far=Math.max(1,1.1/Math.max(.05,Math.hypot(g.getTransform().a,g.getTransform().b)));if(on)glow(g,-.2,4.7,6*far,'#a8c8ff',.75);const b=on&&Math.sin(t*6)>.2;bulb(g,2.6,-7.5,.95*Math.min(2,far),b,'#ff8a60');if(b)glow(g,2.6,-7.5,8*far,'#ff5a40',.8)};
const mine=(g,x,y,on)=>{g.save();g.translate(x,y);put(g,'mine');bulb(g,0,0,2.3,on);if(on)glow(g,0,0,34,'#ff5a2a',.85);g.restore()};
// The colour of each kind shows in a lamp at its tail, so they can still be told apart
const shell=(g,q,c)=>{const a=Math.atan2(q.vy,q.vx);g.save();g.translate(q.x,q.y);g.rotate(a);const L=Math.min(52,Math.hypot(q.vx,q.vy)*.05),n=(q.t||0)*40|0,quiet=q.w==='chime';if(!quiet)for(let i=5;i>0;i--)puff(g,n+i,-8-L*i/5+Math.sin(n*3+i)*1.5,Math.sin(n*1.7+i*2)*.28*i,2.6+i*1.15,1.5+i*.55,'#a3958a',.50-i*.07,n+i);if(quiet)glow(g,0,0,17,c,.5);else{g.save();g.globalCompositeOperation='lighter';puff(g,n,-11,0,7,2.1,c,1);puff(g,n+1,-9,0,3.2,1.4,'#fff2d8',1);g.restore()}put(g,{borer:'borer',breaker:'breaker',mine:'mineS',chime:'chime',call:'chime'}[q.w]||'other');glow(g,-9,0,10,c,.55);g.restore()};
const sat=(g,i,x,y,w,t=0)=>{g.save();g.translate(x,y);g.rotate(-.10+Math.sin(t*.5+i)*.05);put(g,'sat'+i,0,0,w/60);const b=Math.sin(t*4+i)>.3;if(b)glow(g,0,-w*.02,w*.22,'#ffe6c0',.8);g.restore()};
const flag=(g,x,y)=>{Hard.shadow(g,x+3,y+1,15,.5);put(g,'flag',x,y)},stake=(g,x,y,t)=>{Hard.shadow(g,x+3,y+2,17,.6);put(g,'stake',x,y);glow(g,x,y-59.8,12+2*Math.sin(t*5),'#ff5a40',.9)},block=(g,x,y)=>put(g,'block',x,y);
return{JET,bake,inP,rc,parts:()=>done,now,shown,hurry:()=>ready().warm(2),all:()=>all().get(),rope,bay,drone,mine,shell,sat,flag,stake,block,put,glow,bit,ring,ray,resin,flare,cloud,bulb,downlight,puff}})();
