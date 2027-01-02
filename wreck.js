'use strict';
// The Wedge, where it came to rest. A scout ship driven nose down into the floor of the chasm, so large that its stern is lost in the dark above.
// It is built once as a field of heights, plate by plate, with every seam, rib and tear in it. Light is then worked out from those heights, so a low lamp
// rakes across the plating and throws real shadows. Three pictures are kept, one of what the dark leaves and two of ART-0's light, from the left and from the right.
window.Wreck=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,k=y-j,u=f*f*(3-2*f),v=k*k*(3-2*k),a=hash(i,j),b=hash(i+1,j),c=hash(i,j+1),d=hash(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y,n)=>{let s=0,a=.5,t=0;for(let i=0;i<n;i++){s+=a*noise(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.2;a*=.5}return s/t};
// Noise with straight runs and sharp corners, for the way plate tears
const jag=(x,y)=>{const i=Math.floor(x),f=x-i;return hash(i,y)*(1-f)+hash(i+1,y)*f};
// Lettering. Squared, rounded at the corners and heavy on one side, as on the ships of 1970s television. Drawn here stroke by stroke on a grid five by seven
const GL={V:[[0,0,2.5,7,5,0]],T:[[0,0,5,0],[2.5,0,2.5,7]],'-':[[.9,3.6,4.1,3.6]],W:[[0,0,0,7,5,7,5,0],[2.5,2.4,2.5,7]],E:[[5,0,0,0,0,7,5,7],[0,3.5,4,3.5]],D:[[0,0,3.2,0,5,1.8,5,7,0,7,0,0]],G:[[5,0,0,0,0,7,5,7,5,3.8,3,3.8]],L:[[0,0,0,7,5,7]],O:[[0,0,5,0,5,7,0,7,0,0]],N:[[0,7,0,0,5,7,5,0]],R:[[0,7,0,0,5,0,5,3.4,0,3.4],[2.2,3.4,5,7]],A:[[0,7,0,2,1.7,0,3.3,0,5,2,5,7],[0,4.4,5,4.4]],0:[[1.3,0,3.7,0,5,1.3,5,5.7,3.7,7,1.3,7,0,5.7,0,1.3,1.3,0]],2:[[0,0,5,0,5,3.4,0,3.4,0,7,5,7]],3:[[0,0,5,0,5,7,0,7],[1.2,3.5,5,3.5]],1:[[1,0,2.9,0,2.9,7],[.6,7,5,7]],C:[[5,0,0,0,0,7,5,7]],P:[[0,7,0,0,5,0,5,3.8,0,3.8]],5:[[5,0,0,0,0,3.2,5,3.2,5,7,0,7]],6:[[5,0,0,0,0,7,5,7,5,3.4,0,3.4]],7:[[0,0,5,0,5,2,2.4,7]],H:[[0,0,0,7],[5,0,5,7],[0,3.5,5,3.5]],S:[[5,0,0,0,0,3.4,5,3.4,5,7,0,7]],'!':[[2.5,0,2.5,4.2],[2.5,6.6,2.5,7]],I:[[2.5,0,2.5,7]],M:[[0,7,0,0,2.5,3,5,0,5,7]],U:[[0,0,0,7,5,7,5,0]],Y:[[0,0,0,3.2,5,3.2,5,0],[2.5,3.2,2.5,7]],' ':[]};
const HEAVY={T:[2.5,2,2.5,7],W:[0,3,0,7],E:[0,3.2,0,7],D:[0,0,0,7],G:[0,0,0,7],L:[0,0,0,7],O:[0,0,0,7],N:[0,1,0,7],R:[0,2.6,0,7],A:[0,2.6,0,7],0:[5,1.5,5,5.5],2:[0,3.8,0,7],1:[2.9,2.5,2.9,7]};
// Gives a function that tells how much paint there is at a point, across and down, in letter heights. The word is centred
const stencil=t=>{const K=14,w=(t.length*7.2+2)*K|0,h=10*K,c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d',{willReadFrequently:true});q.scale(K,K);q.translate(1.9,1.5);q.lineJoin=q.lineCap='round';
 [...t].forEach((ch,i)=>{q.save();q.translate(i*7.2,0);const run=(P,lw)=>{q.lineWidth=lw;q.beginPath();for(let n=0;n<P.length;n+=2)n?q.lineTo(P[n],P[n+1]):q.moveTo(P[n],P[n+1]);q.stroke()};for(const P of GL[ch]||[])run(P,1.15);if(HEAVY[ch])run(HEAVY[ch],2.1);q.restore()});
 // The bridges of the stencil
 q.globalCompositeOperation='destination-out';q.fillRect(-2,5.25,t.length*7.2+3,.32);const d=q.getImageData(0,0,w,h).data;
 return(u,v)=>{const X=u*7*K+w/2-.5,Y=v*7*K+h/2-.5,x=Math.floor(X),y=Math.floor(Y);if(x<0||y<0||x>=w-1||y>=h-1)return 0;const f=X-x,k=Y-y,o=(y*w+x)*4+3,b=w*4;return((d[o]*(1-f)+d[o+4]*f)*(1-k)+(d[o+b]*(1-f)+d[o+b+4]*f)*k)/255}};
// Takes the steps out of an edge. F says what each point is made of, and wherever that changes the picture is averaged with its neighbours
const smooth=(d,w,h,F)=>{const a=d.data,s=new Uint8ClampedArray(a);for(let j=1;j<h-1;j++)for(let i=1,n=j*w+1;i<w-1;i++,n++){const f=F[n];if(f===F[n+1]&&f===F[n-1]&&f===F[n+w]&&f===F[n-w])continue;let r=0,g=0,b=0,A=0,W=0;for(let y=-1;y<2;y++)for(let x=-1;x<2;x++){const o=(n+y*w+x)*4,k=(2-Math.abs(x))*(2-Math.abs(y)),q=s[o+3]*k;r+=s[o]*q;g+=s[o+1]*q;b+=s[o+2]*q;A+=q;W+=k}if(A){const o=n*4;a[o]=r/A;a[o+1]=g/A;a[o+2]=b/A;a[o+3]=A/W}}};
// Armour in courses of plates. Gives the height to add, how pale the plate is, and whether it has gone
const plating=(u,v,seed)=>{const rh=46,r=Math.floor(v/rh),e=v-r*rh,o=hash(r,seed)*60,cw=44+hash(r,seed+1)*46,c=Math.floor((u+o+900)/cw),f=u+o+900-c*cw,d=Math.min(e,rh-e,f,cw-f),q=hash(c*7+r,seed+r*3),k=hash(c+r*13,seed+5);
 let z=(q-.5)*3.2+(f/cw-.5)*(k-.5)*5+(e/rh-.5)*(q-.5)*4;if(d<1.1)z-=3.4*(1-d/1.1)+.4;else if(d<2.4)z-=.5;
 // Bolts along the seams, and a smaller access plate here and there
 if(d>3&&d<5){const b=Math.hypot((Math.min(f,cw-f)<Math.min(e,rh-e)?e:f)%9-4.5,d-4);if(b<1)z+=.9}
 if(k>.72){const a1=Math.abs(f-cw*.5)-cw*.2,b1=Math.abs(e-rh*.5)-rh*.22,m=Math.max(a1,b1);if(m<0)z+=m>-1?-1.6:1}
 return[z,.82+q*.34,k]};
// Soft shade in the hollows, from a blurred copy of the heights
const soft=(H,w,h)=>{const sm=4,sw=Math.ceil(w/sm),sh=Math.ceil(h/sm),B=new Float32Array(sw*sh),C=new Float32Array(sw*sh);for(let j=0;j<sh;j++)for(let i=0;i<sw;i++)B[j*sw+i]=Math.max(-20,H[Math.min(h-1,j*sm)*w+Math.min(w-1,i*sm)]);
 for(let p=0;p<3;p++)for(const[S,D,dx,dy]of[[B,C,1,0],[C,B,0,1]])for(let j=0;j<sh;j++)for(let i=0;i<sw;i++){let s=0;for(let q=-3;q<=3;q++)s+=S[clamp(j+q*dy,0,sh-1)*sw+clamp(i+q*dx,0,sw-1)];D[j*sw+i]=s/7}
 return(x,y)=>{const a=Math.min(sw-1.01,x/sm),b=Math.min(sh-1.01,y/sm),i=a|0,j=b|0,f=a-i,k=b-j,o=j*sw+i;return(B[o]*(1-f)+B[o+1]*f)*(1-k)+(B[o+sw]*(1-f)+B[o+sw+1]*f)*k};};
// Shadows. A wave runs away from the light, and whatever lies under it is dark. dx and dy are the way the light travels, fall how fast the wave sinks
 const cast=function*(H,w,h,PX,dx,dy,fall){const N=w*h;const S=new Float32Array(N),O=new Float32Array(N);const hz=Math.abs(dx)>=Math.abs(dy),a=hz?w:h,b=hz?h:w,dir=(hz?dx:dy)>0?1:-1,sk=hz?dy/Math.abs(dx):dx/Math.abs(dy),st=fall*Math.hypot(1,sk)/PX;
  for(let m=0;m<a;m++){if(late())yield;const p=dir>0?m:a-1-m,pp=p-dir;for(let q=0;q<b;q++){const i=hz?q*w+p:p*w+q,z=H[i];let s=-999;if(m){const e=q-sk,e0=Math.floor(e),f=e-e0;if(e0>=0&&e0+1<b){const i0=hz?e0*w+pp:pp*w+e0,i1=hz?(e0+1)*w+pp:pp*w+e0+1;s=S[i0]*(1-f)+S[i1]*f-st}}O[i]=z<-900?0:1-clamp((s-z)/3.4,0,1);S[i]=Math.max(s,z)}}return O};
// The patch of the world that the pictures cover
const X0=800,Y0=-430,WW=790,HH=680,FLOOR=220,AX=1178,AY=128;
let tmp=null,key='';
// The work is a second or so, and is done in small pieces ahead of time. late() says when a piece has run long enough. work() gives warm, which starts it quietly, and get, which finishes it at once
let at0=0,slice=6;const late=()=>performance.now()-at0>slice,work=f=>{let pic=null,job=null,rush=false,last=0;return{done:()=>pic,warm:now=>{if(now)rush=Math.max(+rush,+now);if(pic||job)return;job=f();const go=()=>{if(pic)return;{const n=performance.now();slice=Math.max(rush>1?40:rush?14:6,Math.min(45,(n-(last||n))*.3));at0=last=n}const r=job.next();r.done?pic=r.value:setTimeout(go,rush?1:10)};setTimeout(go,10)},get:()=>{if(pic)return pic;job??=f();let r;do{at0=1e99;r=job.next()}while(!r.done);return pic=r.value}}};
// What holds the dish. A ring of round section, and four latches as heavy as anvils, each bolted down through the hull with its jaw closed over the rim.
// They are fields of heights like the hull, in two states, held and cut. at() gives height, paleness, kind (0 grey paint, 1 bare steel, 3 hazard ochre, 4 rust, 6 black) and how far inside
const COL=[[.50,.50,.505],[.44,.42,.40],[.56,.13,.10],[.74,.47,.10],[.33,.18,.10],[0,0,0],[.055,.05,.05]];
const relief=function*(W,H0,ox,oy,k,at){const w=Math.round(W*k),h=Math.round(H0*k),N=w*h,H=new Float32Array(N).fill(-999),A=new Float32Array(N),E=new Float32Array(N),G=new Uint8Array(N),F=new Uint8Array(N).fill(99),o=[0,0,0,0,0];
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=ox+(n+.5)/k,y=oy+(j+.5)/k;if(!at(x,y,o))continue;H[i]=o[0]+(fbm(x*.25,y*.25,3)-.5)*1.1;A[i]=o[1]*(.66+.6*fbm(x*.16,y*.16+9,4));G[i]=o[2];E[i]=clamp(o[3]*k+.5,0,1);F[i]=o[2]+o[4]*8}}
 const low=soft(H,w,h);yield;const sL=yield*cast(H,w,h,k,1,-.34,.62),sR=yield*cast(H,w,h,k,-1,-.34,.62);yield;
 const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');return{c,q,d:q.createImageData(w,h)}},P=[mk(),mk(),mk(),mk()];
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){if(H[i]<-900)continue;const v=(a,b)=>{const z=H[clamp(j+b,0,h-1)*w+clamp(n+a,0,w-1)];return z<-900?H[i]-1.2:z},gx=(v(1,0)-v(-1,0))*k*.5,gy=(v(0,1)-v(0,-1))*k*.5,l=1/Math.hypot(gx,gy,1),nx=-gx*l,ny=-gy*l,x=ox+n/k,y=oy+j/k,O=i*4,a=A[i],c=COL[G[i]];
  const ru=G[i]===6?.25*ease((fbm(x*.3,y*.3+5,3)-.45)*6):ease((fbm(x*.34+7,y*.22,4)-.47)*7)*.78,du=ease((-ny-.15)*2.4)*.62*(.5+.8*fbm(x*.3,y*.3+40,2)),oil=1-.5*ease((fbm(x*.13+31,y*.13,3)-.52)*7),cr=mix(mix(c[0]*a,.30*a+.05,ru)*oil,.56,du),cg=mix(mix(c[1]*a,.155*a+.03,ru)*oil,.43,du),cb=mix(mix(c[2]*a,.085*a+.02,ru)*oil,.33,du);
  const ao=clamp(1-(low(n,j)-H[i])*.05,.16,1.15),f=(.10+.10*Math.max(0,-ny))*ao,set=(q,r,g,b)=>{const d=q.d.data;d[O]=255*clamp(r,0,1);d[O+1]=255*clamp(g,0,1);d[O+2]=255*clamp(b,0,1);d[O+3]=255*E[i]};
  set(P[0],cr*f,cg*f*.88,cb*f*1.4);for(const[q,s,S]of[[P[1],1,sL],[P[2],-1,sR]]){const t=Math.max(0,nx*s*-.80-ny*.10+l*.50)*S[i]*mix(.5,1,Math.min(1,ao))*1.9;set(q,cr*t*1.14,cg*t*.98,cb*t*.78)}set(P[3],0,0,0)}}
 for(const q of P){smooth(q.d,w,h,F);q.q.putImageData(q.d,0,0)}return{amb:P[0].c,li:P[1].c,ri:P[2].c,sh:P[3].c,k,ox,oy,W,H:H0}};
const RING=[63,39],CLAMPS=[[1108,128],[1176,92],[1246,122],[1208,168]],FIX=[1070,58,218,142];
const ringAt=(x,y,o)=>{const c=Math.cos(-.06),s=Math.sin(-.06),X=(x-AX)*c+(y-AY-2)*s,Y=-(x-AX)*s+(y-AY-2)*c,q=Math.hypot(X/RING[0],Y/RING[1]),g=Math.hypot(X/RING[0]/RING[0],Y/RING[1]/RING[1])/q,d=(q-1)/g,t=Math.atan2(Y/RING[1],X/RING[0]),a=((t/TAU+1)*18)%1,col=Math.abs(a-.5)<.13,R=col?5.4:4.3;if(Math.abs(d)>R)return false;
 let z=Math.sqrt(R*R-d*d)*1.25,al=.9,k=0;if(col){z+=.5;const b=Math.hypot((a-.5)*TAU/18*55,d-1);if(b<1.3)z+=1.2*Math.sqrt(1-b*b/1.69);if(Math.abs(Math.abs(a-.5)-.12)<.012)z-=1}else if(fbm(x*.2,y*.2+60,3)>.60){k=1}o[0]=z;o[1]=al;o[2]=k;o[3]=R-Math.abs(d);o[4]=col?2:1;return true};
const hex=(u,v,r)=>{const a=Math.abs(u),b=Math.abs(v);return r-Math.max(a*.866+b*.5,b)};
const latchAt=cut=>(x,y,o)=>{let i=0,best=1e9;CLAMPS.forEach(([a,b],n)=>{const d=Math.hypot(x-a,y-b);if(d<best){best=d;i=n}});if(best>40)return false;const[cx,cy]=CLAMPS[i],an=Math.atan2((cy-AY)*1.7,cx-AX),c=Math.cos(an),s=Math.sin(an),u=(x-cx)*c+(y-cy)*s,v=-(x-cx)*s+(y-cy)*c,w=Math.abs(v),put=(z,al,k,e,id)=>{o[0]=z;o[1]=al;o[2]=k;o[3]=e;o[4]=id;return true};
 // How far out from the seat of the cut, where the jaw has been burnt through
 const burn=u-(2.6+(jag(v*.5+i*20,5)-.5)*4.4);
 // The great pins that the jaw swings on
 {const e=3.0-Math.hypot(u-5.5,w-7.4);if(e>0){const h=hex(u-5.5,w-7.4,1.9);return put(17.5-Math.max(0,1-e)*1.4+(h>0?1.6*Math.min(1,h/.35):0),.95,h>0?1:0,e,3)}}
 // The jaw. A thick forged arm that spreads into a hooked head over the rim
 const hw=u<-6?8.2:u<1?8.2-(u+6)*.34:5.7,ej=Math.min(hw-w,u+15.5,16.5-u,(u+15.5+8.2-w-3.2)*.707);if(ej>0&&(!cut||burn>0)){let z=16-Math.max(0,1.5-ej)*1.6-(u<-9?(-9-u)*.55:0)+(u<-5?1.2:0),al=1,k=3;const slot=Math.min(2.5-w,u+3.5,14-u);if(slot>0){z-=5*Math.min(1,slot/.5);k=1;const r=1.7-w;if(r>0&&u>-1){z+=Math.sqrt(1.7*1.7-v*v)*1.9;al=u>7?.8:1.5}else al=.5}
  else{if(u<-3.2){k=(u+v*.9+200)%6.2<3.1?3:6;if(Math.abs(u+10.6)<.45)z-=1.1}else k=0;const wear=fbm(x*.42+i*9,y*.42,3);if(wear>.585||ej<1.5&&wear>.47){k=1;al=.95;z-=.25}const b=Math.hypot(u+13,w-4.6);if(b<1.1&&u<-11)z+=.8}
  if(cut){if(burn<3.2){k=6;al=1.3}if(burn<1.2)z-=1.2*(1.2-burn)}return put(z,al,k,cut?Math.min(ej,burn):ej,4)}
 // Cheeks on either side of it
 {const e=Math.min(10.6-w,w-5.9,19-u,Math.max(u-2,4.9-Math.hypot(u-5.5,w-7.4)));if(e>0)return put(11.5-Math.max(0,1-e)*1.5-Math.max(0,u-10)*.35,.95,0,e,5)}
 // The foot, a slab of armour let into the hull with six bolts
 const ef=Math.min(14-w,u-7,26-u,(14-w+u-7-3.5)*.707,(14-w+26-u-3.5)*.707);if(ef>0){let z=5.5-Math.max(0,1.4-ef)*1.8,al=.92,k=0;for(const[a,b]of[[10.6,11.2],[22.8,11.2],[22.8,3.6]]){const d=Math.hypot(u-a,w-b);if(d<2.5)z+=.5;const h=hex(u-a,w-b,1.55);if(h>0){z+=1.9*Math.min(1,h/.35);k=1}}if(Math.abs(u-18.4)<.35&&w<9)z-=1;if(k===0&&fbm(x*.3+50,y*.3,3)>.60)k=1;return put(z,al,k,ef,6)}
 return false};
let bits=null;
const make=function*(){const PX=matchMedia('(pointer:coarse)').matches?1.5:2.5,w=WW*PX|0,h=HH*PX|0,N=w*h,H=new Float32Array(N).fill(-999),A=new Float32Array(N).fill(.5),R=new Float32Array(N),OPEN=new Float32Array(N),E=new Float32Array(N),M=new Uint8Array(N),F=new Uint8Array(N);
 // Each part of the ship has its own lean. u runs across it and v up it, measured from the transmitter bay
 const part=(a,ox,oy)=>{const c=Math.cos(a),s=Math.sin(a);return(x,y)=>{const dx=x-AX-ox,dy=y-AY-oy;return[dx*c+dy*s,dx*s-dy*c]}};
 const LOW=part(.10,0,0),UP=part(.19,16,-6),half=v=>136+.43*v;
 const torn=(u,v)=>(jag(u*.021,v)-.5)*44+(jag(u*.067,v+5)-.5)*26+(jag(u*.21,v+9)-.5)*8;
 const NAME=stencil('WEDGE'),NUM=stencil('01'),RANGE=stencil('LONG RANGE');
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=X0+n/PX,y=Y0+j/PX;let[u,v]=LOW(x,y),low=true,cut=154+torn(u,3)+u*.16,d=cut-v;if(d<0){const q=UP(x,y),e=q[1]-(176+torn(q[0]+300,19)+q[0]*.12);if(e>0){[u,v]=q;d=e;low=false}else d=Math.max(d,e)}
  const W=half(v),k=Math.abs(u)/W;if(k>=1||y>221||y<-412+(jag(x*.019,61)-.5)*52+(jag(x*.06,62)-.5)*26+(jag(x*.2,63)-.5)*7)continue;
  const face=.5,slope=k<face?0:(k-face)/(1-face),base=52-64*slope-(k>.97?(k-.97)*500:0);let z=base,al=1,red=0,open=0;
  const bayU=Math.abs(u+1)-90,bayV=Math.abs(v-2)-56,bay=low?Math.max(bayU,bayV,(bayU+bayV)*.7+10)+(jag(Math.atan2(v-2,(u+1)*.65)*3.4+40,3)-.5)*20+(jag(Math.atan2(v-2,(u+1)*.65)*9+90,4)-.5)*8:99;
  // A long gash in the near flank, opened when it went through the dam
  const ga=!low?Math.abs(u+W*.66+(v-330)*.13+(jag(v*.05,4)-.5)*34+(jag(v*.17,6)-.5)*9)-(17+14*Math.sin((v-215)/190*Math.PI))*(v>215&&v<405?1:0):99;
  if(d<0||bay<0||ga<0){ // Inside. Frames across, stringers up, and a dark back wall
   open=1;const U=u+(noise(v*.012,2)-.5)*26+(bay<0?0:Math.sin(v*.05)*3),I=Math.floor((U+900)/29),fr=U+900-I*29-14.5,V=v+(noise(u*.02,8)-.5)*12,J=Math.floor((V+900)/43),st=V+900-J*43-21,gone=hash(I,low?3:4)<.22;z=base-64;al=.5;
   // Deck edges and the frames behind them, each set at its own depth
   if(Math.abs(((U*.8+v*.25+900)%47)-23)<2.6){z=base-50;al=.5}if(Math.abs(st)<2.2+hash(J,1)*2.5){z=base-38+Math.abs(st);al=.62}if(!gone&&Math.abs(fr)<2.6+hash(I,7)*2.4){const e=Math.abs(fr);z=base-(bay<0?34:21)-e*1.1-hash(I,2)*9;al=.72;if((v+900)%14<5&&e<1.5)z-=7}
   // Pipes, and cable that has come down
   for(let c=0;c<5;c++){const y=low&&bay<0?-44+c*26:152+c*13,e=Math.abs(v-y-Math.sin(u*.022+c*2)*(7+c*3)-Math.pow((u-20)/80,2)*(c%2?6:-4));if(e<2.1){z=Math.max(z,base-24+Math.sqrt(4.5-e*e)*1.6);al=c%2?.5:.8}}
   if(bay<0)z=Math.min(z,base-27)}
  else{const[pz,pa,pk]=plating(u,v,low?3:8);z+=pz;al=pa;const edge=Math.min(d,bay<60?bay:99,ga<60?ga:99);
   // Plates peel outwards where the hull has torn
   if(edge<17){const c=jag(u*.055+v*.03,31);z+=(17-edge)*(c>.45?(c-.45)*2.6:-.25)}
   // Two heavy beams run the length of it, one each side of the flat face, with blocks bolted on between
   const bm=Math.abs(k-face)*W;if(bm<11)z+=15*ease((11-bm)/2.5);else if(bm<14)z-=3;
   if(!low){for(const[a,b,c,e,t]of[[-104,300,-44,372,13],[-30,322,4,452,20],[14,334,66,398,15],[10,412,70,520,24],[-60,470,-2,540,12]]){const m=Math.min(u-a,c-u,v-b,e-v);if(m>0){z+=t*ease(m/2.2)+(m>6&&m<7.4?-1.8:0);if(t===13&&m>9&&(v%7)<3.4)z-=7}}}
   else{for(const[a,b,c,e,t]of[[-50,76,50,112,11],[-46,-112,46,-68,10]]){const m=Math.min(u-a,c-u,v-b,e-v);if(m>0)z+=t*ease(m/2.2)+(m>5&&m<6.3?-1.6:0)}}
   // Red stripes, which no longer meet across the break
   if((v>128&&v<150||v>120&&v<123.5)&&low||(v>204&&v<226||v>196&&v<199.5)&&!low)red=1;if(Math.abs(u-W*.79)<7)red=1;
   if(red&&fbm(u*.07,v*.07+30,4)>.60)red=0;
   {const ink=(m,k)=>{if(m>.01){const q=m*clamp((.66-k-fbm(u*.11,v*.11+12,3))*14+.5,0,1);al*=1-.86*q;if(q>.5)F[i]=8}};if(low){if(u<-60)ink(NUM((u+W*.735)/27,-(v-84)/27),.0);else if(v>77&&v<91)ink(RANGE(u/6.6,-(v-84)/6.6),-.2)}else if(v>232&&v<294)ink(NAME((u+24)/33,-(v-262)/33),.02)}
   z+=(fbm(u*.02+4,v*.02,3)-.5)*13+(noise(u*.5,v*.5)-.5)*.5;al*=.74+.5*fbm(u*.045,v*.045+80,4);
   // Scorched towards the nose, and run with long stains
   al*=mix(.55,1,ease((v+70)/330));al*=.78+.4*fbm(u*.22,v*.012+40,3)}
  H[i]=z;E[i]=clamp((1-k)*W*PX*.7,0,1)*clamp((221-y)*PX,0,1);A[i]=al;R[i]=red;OPEN[i]=open}}
 // What fell around it. Squared stones from the dam, plates torn off the hull, a bent frame, all half sunk in drifts of dust. Every piece is old and lies still
 // Each is a middle, a size, a turn, a kind (0 plate, 1 stone, 2 frame, 3 tube), how high it lies and how it tips
 const LIE=[[1400,150,58,50,.18,1,24,.1],[1452,186,52,58,-.10,1,20,-.1],[1346,182,54,46,-.34,1,40,.2],[1398,204,46,38,.40,1,34,.1],[1322,138,104,46,-1.02,0,58,.35],[1430,118,92,15,.74,2,46,.2],[1372,196,128,40,-.20,0,62,-.25],[1462,206,78,28,.16,0,52,.3],[1300,206,70,12,.12,3,66,0],
  [1010,196,104,36,-.28,0,26,.3],[1058,186,84,13,-.86,2,40,.2],[962,207,60,30,.24,0,22,-.3],[1040,212,52,10,.10,3,44,0],[914,213,36,15,-.15,0,20,.2],[1076,206,40,30,.5,1,36,.1]];
 for(const[id,[cx,cy,bw,bh,a,kind,lift,tip]]of LIE.entries()){if(late())yield;const c=Math.cos(a),s=Math.sin(a),q=(bw+bh)*.62;for(let j=Math.max(0,(cy-q-Y0)*PX|0);j<Math.min(h,(cy+q-Y0)*PX);j++)for(let n=Math.max(0,(cx-q-X0)*PX|0);n<Math.min(w,(cx+q-X0)*PX);n++){const x=X0+n/PX,y=Y0+j/PX,i=j*w+n;if(y>221)continue;const u=(x-cx)*c+(y-cy)*s,v=-(x-cx)*s+(y-cy)*c,e=bh/2-Math.abs(v),f=bw/2-Math.abs(u);let z,al,r=0,m=0,edge;
   if(kind===1){edge=Math.min(e,f)-(fbm(x*.09,y*.09+id,3)-.35)*7;if(edge<0)continue;z=lift+10*ease(edge/8)+(fbm(x*.07,y*.07+id*9,4)-.5)*17+u*tip*.3;al=.66+.4*fbm(x*.06,y*.06+id,3);m=1}
   else if(kind===0){edge=Math.min(e-(jag(u*.10,id+50)-.3)*9,f-(jag(v*.16,id+60)-.2)*17);if(edge<0)continue;const pz=plating(u+id*77,v+id*31,id+20);z=lift+pz[0]+v*tip+Math.pow(Math.abs(u)/bw*2,3)*13*(hash(id,2)-.35)+(edge<7?(7-edge)*(jag(u*.12,id)-.3)*1.5:0);al=pz[1]*(.55+.6*fbm(x*.06,y*.06+id,4));if(id%3===1&&Math.abs(v)<5.5&&fbm(x*.09,y*.09,3)<.57)r=1}
   else if(kind===2){const k=Math.sin(u/bw*3)*9,g=Math.abs(v-k);edge=Math.min(bh/2-g,f);if(edge<0)continue;z=lift+(g>bh*.31?8:0)+(Math.abs((u+900)%17-8.5)<4&&g<bh*.24?-26:0)+u*tip*.3;al=.62;if(Math.abs((u+900)%17-8.5)<4&&g<bh*.24)continue}
   else{edge=Math.min(e,f);if(edge<0)continue;z=lift+Math.sqrt(Math.max(0,bh*bh/4-v*v))*1.5+((u+900)%19<2?2:0);al=.6}
   if(H[i]>-900&&z<H[i]-60)continue;H[i]=z;A[i]=al;R[i]=r;M[i]=m;OPEN[i]=0;E[i]=Math.max(E[i],clamp(edge*PX,0,1))}}
 // The drifts, highest against the hull on each side
 for(let n=0;n<w;n++){if(late())yield;const x=X0+n/PX,top=219.5-(50*Math.exp(-Math.pow((x-1352)/88,2))+25*Math.exp(-Math.pow((x-1030)/92,2))+13*Math.exp(-Math.pow((x-1185)/90,2)))*(.84+.32*fbm(x*.03,3,3))*ease((x-830)/60);
  for(let j=Math.max(0,(top-2-Y0)*PX|0);j<h;j++){const y=Y0+j/PX,i=j*w+n,d=y-top;if(d<0||y>221||x>1499)continue;const z=4+d*1.25+(fbm(x*.045,y*.10,4)-.5)*13+(noise(x*.6,y*.6)-.5)*1.1+40*Math.exp(-Math.pow((x-1210)/150,2));if(H[i]>z+22+14*noise(x*.1,y*.1)&&M[i]!==2&&d<9)continue;H[i]=z;A[i]=.8+.3*fbm(x*.1,y*.1,3);R[i]=0;M[i]=2;OPEN[i]=0;E[i]=Math.max(E[i],clamp(d*PX*.8,0,1))*clamp((221-y)*PX,0,1)}}
 const low=soft(H,w,h);yield;
 const sL=yield*cast(H,w,h,PX,1,-.34,.42),sR=yield*cast(H,w,h,PX,-1,-.34,.42),sT=yield*cast(H,w,h,PX,-.35,1,.75);
 const mk=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d');return{c,q,d:q.createImageData(w,h)}},amb=mk(),li=mk(),ri=mk();
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){if(H[i]<-900)continue;const at=(a,b)=>{const q=H[clamp(j+b,0,h-1)*w+clamp(n+a,0,w-1)];return q<-900?H[i]-3:q},gx=(at(1,0)-at(-1,0))*PX*.5,gy=(at(0,1)-at(0,-1))*PX*.5,l=1/Math.hypot(gx,gy,1),nx=-gx*l,ny=-gy*l,nz=l,x=X0+n/PX,y=Y0+j/PX;
  // Dust lies on whatever faces up, and thickest near the floor
  const du=clamp(ease((-ny-.12)*2.2)*1.1+ease((y-96)/130)*.75*fbm(x*.03,y*.05,3)*1.5+(fbm(x*.05,y*.03+60,4)-.56)*1.5,0,.92)*(OPEN[i]?.55:1)*(M[i]===2?0:1),a=A[i],r=R[i],m=M[i];
  const base=m===2?[.60*a,.475*a,.40*a]:m?[.56*a,.44*a,.40*a]:[mix(.50*a,.56*a,r),mix(.505*a,.135*a,r),mix(.53*a,.10*a,r)],cr=mix(base[0],.60,du),cg=mix(base[1],.46,du),cb=mix(base[2],.36,du);
  const ao=clamp(1-(low(n,j)-H[i])*.030,.12,1.15),o=i*4,ht=1-ease((y+330)/620);
  // What the dark leaves. A little violet from above, and a cold edge of sky on the highest plates
  const top=Math.max(0,nx*.33-ny*.80+nz*.18)*Math.max(sT[i],y>80?.35:0)*(.16+.5*ht+.34*ease((y-70)/60)*Math.max(ease((x-1290)/90),ease((1110-x)/90))),f=.055*ao;
  amb.d.data.set([255*clamp(cr*(f*1.0+top*.62),0,1),255*clamp(cg*(f*.84+top*.56),0,1),255*clamp(cb*(f*1.35+top*.95),0,1),255*E[i]],o);
  const lit=(s,sh)=>{const k=Math.max(0,nx*s*-.80+ny*.16+nz*.44)*sh[i]*mix(.55,1,clamp(ao,0,1))*1.75;return[255*clamp(cr*k*1.16,0,1),255*clamp(cg*k*.98,0,1),255*clamp(cb*k*.76,0,1),255*E[i]]};
  li.d.data.set(lit(1,sL),o);ri.d.data.set(lit(-1,sR),o)}}
 for(let i=0;i<N;i++)F[i]+=(H[i]<-900?64:0)+OPEN[i]+R[i]*2+M[i]*16;{const k=matchMedia('(pointer:coarse)').matches?3:5,[a,b,c,d]=FIX,ring=yield*relief(c,d,a,b,k,ringAt),held=yield*relief(c,d,a,b,k,latchAt(false)),cut=yield*relief(c,d,a,b,k,latchAt(true));bits={ring,held,cut};const g=document.createElement('canvas').getContext('2d');for(const s of[0,1]){yield;bayDish(g,s,.5)}}
 for(const k of[amb,li,ri]){yield;smooth(k.d,w,h,F);k.q.putImageData(k.d,0,0)}tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
 return{amb:amb.c,li:li.c,ri:ri.c,PX}};
// The long-range dish, the same one in the wreck and on the mast. A true bowl, seen from tip radians off its axis, which lies along x. L is the way to the light.
// Returns what the dark leaves and what the light adds. R is its size in pixels
const TAG=stencil('WEDGE 01'),DEEP=.34,dishes=new Map();
const bowl=(R,tip,L,key,dust=0,pc=2.5)=>{const hit=dishes.get(key);if(hit)return hit;const n=Math.ceil(R*2.5),s=Math.sin(tip),c=Math.cos(tip),mk=()=>{const k=document.createElement('canvas');k.width=k.height=n;const q=k.getContext('2d');return{k,q,d:q.createImageData(n,n)}},a=mk(),b=mk(),l=Math.hypot(...L),lx=L[0]/l,ly=L[1]/l,lz=L[2]/l,L1=lx*s+lz*c,L2=ly,L3=lx*c-lz*s,D=DEEP,cv=v=>clamp(v*R+.5,0,1),so=(v,k=14)=>clamp(v*k+.5,0,1);
 // Three struts carry the horn at the focus. They are round bars, and their shadows fall across the bowl. Each is two ends and two thicknesses, along the axis, across and up
 const bars=[.9,3.0,5.15].map(w=>[[D*.60,Math.cos(w)*.76,Math.sin(w)*.76],[.84,0,0],.026,.020]);bars.push([[.74,0,0],[1.04,0,0],.060,.098]);
 const m1=Math.hypot(L2,L3)||1,e1=[0,L3/m1,-L2/m1],e2=[L2*e1[2]-L3*e1[1],L3*e1[0]-L1*e1[2],L1*e1[1]-L2*e1[0]],on=(p,e)=>p[0]*e[0]+p[1]*e[1]+p[2]*e[2],seg=(x,y,x0,y0,x1,y1)=>{const u=x1-x0,v=y1-y0,t=clamp(((x-x0)*u+(y-y0)*v)/(u*u+v*v+1e-9),0,1);return[x-x0-u*t,y-y0-v*t,t]};
 const scr=bars.map(([p,q,r,z])=>[p[0]*s+p[2]*c,p[1],q[0]*s+q[2]*c,q[1],r,z]),sha=bars.map(([p,q,r,z])=>[on(p,e1),on(p,e2),on(q,e1),on(q,e2),r,z]);
 for(let j=0,o=0;j<n;j++)for(let i=0;i<n;i++,o+=4){const X=(i+.5-n/2)/R+.16*s,Y=(j+.5-n/2)/R;let Ar=0,Ag=0,Ab=0,Br=0,Bg=0,Bb=0,W=0;
  const A=D*s*s,B=-(2*D*X*c*s+c),C=D*(Y*Y+X*X*c*c)-X*s,q=B*B-4*A*C;
  if(q>=0){const r=Math.sqrt(q);for(const t of A<1e-6?[-C/B]:[(-B+r)/(2*A),(-B-r)/(2*A)]){const q1=X*s+t*c,q2=Y,q3=X*c-t*s,rho=Math.hypot(q2,q3);if(rho>1)continue;const psi=Math.atan2(q3,q2),pe=(psi/TAU+1)*12%12,P=pe|0,f=Math.min(pe-P,1-pe+P)*rho*TAU/12;let vis=clamp((1-rho)*R*.9+.25,0,1);
   // One petal has lost its outer half, and another is bitten at the edge
   if(P===1)vis*=Math.max(cv(.60+.05*jag(pe*9,2)-rho),clamp(1-f*R,0,1));if(P===8)vis*=Math.max(cv(.90+.07*jag(pe*11,5)-rho),clamp(1-f*R,0,1));if(vis<.02)continue;
   let n1=1,n2=-2*D*q2,n3=-2*D*q3,wob=.20*(fbm(q2*5+9,q3*5,2)-.5)+.05*(hash(P,3)-.5);n2+=wob;n3-=wob*.7;
   // Each petal is a pressed sheet, turned up a little along its joints, with a rib across it
   const side=pe-P<.5?1:-1,lip=(Math.max(0,1-Math.abs(f-.022)/.016)*.5)*side;n2+=Math.sin(psi)*-lip;n3+=Math.cos(psi)*lip;const rb=(rho-.52)/.018;if(Math.abs(rb)<1.6){const k=rb*Math.exp(-rb*rb)*1.3;n2+=q2/rho*k;n3+=q3/rho*k}
   const nl=Math.hypot(n1,n2,n3);n1/=nl;n2/=nl;n3/=nl;const nz=n1*c-n3*s,inside=nz>0;if(!inside){n1=-n1;n2=-n2;n3=-n3}
   let al=.78+.09*(hash(P,9)-.5)-.24*ease((fbm(q2*3.1,q3*3.1+20,4)-.46)*6)-.20*ease((fbm(psi*3.5,rho*1.2+7,3)-.49)*6)*rho,sh=1;
   al*=1-.72*cv(.0095-f);al*=1-.30*cv(.013-Math.abs(rho-.52));al*=1-.5*cv(.006-Math.abs(rho-.955));
   // Rivets along every joint
   {const u=rho*15%1-.5,k=Math.hypot(u/15,f-.038);if(rho>.2)al*=1-.5*cv(.0065-k)}
   if(rho<.15)al*=rho>.135?.35:.55;if(!inside){al*=.62;if(f<.05)al*=1.4;if(rho<.26)al*=.6}
   al*=1-.5*so(fbm(q2*14,q3*14,2)-.62)*so(rho-.85,30);
   if(inside){const m=TAG(((pc-psi+TAU*1.5)%TAU-Math.PI)*.74/.175,(.75-rho)/.175);if(m>.01)al*=1-.84*m*(.15+.85*so(.60-fbm(q2*9,q3*9+4,3)))}
   const N=Math.max(0,n1*L1+n2*L2+n3*L3);if(inside&&N>0){const u=(L1+2*D*-(q2*L2+q3*L3))/(D*(L2*L2+L3*L3)+1e-6),h2=q2+L2*u,h3=q3+L3*u,e=Math.hypot(h2,h3);sh=clamp((e-.96)/.07,0,1);
    const p=[q1,q2,q3],x=on(p,e1),y=on(p,e2);for(const z of sha){const[a1,b1,t2]=seg(x,y,z[0],z[1],z[2],z[3]),r2=z[4]+(z[5]-z[4])*t2;sh*=clamp((Math.hypot(a1,b1)-r2)/.022+.5,.10,1)}}
   const ru=ease((fbm(psi*6,rho*1.1+3,3)-.58)*8)*.55,du=dust*ease((q3-.1)*1.6)*fbm(q2*4,q3*4+50,3)*1.3,cr=mix(mix(al*.93,.40,ru),.55,du),cg=mix(mix(al*.90,.235,ru),.43,du),cb=mix(mix(al*.84,.14,ru),.33,du),k=N*sh*1.55,z=inside?.11+.07*rho:.07;
   Ar=cr*z;Ag=cg*z*.9;Ab=cb*z*1.5;Br=cr*k*1.1;Bg=cg*k*.98;Bb=cb*k*.84;W=vis;break}}
  for(const[id,z]of scr.entries()){const[u,v,t]=seg(X,Y,z[0],z[1],z[2],z[3]);let r=z[4]+(z[5]-z[4])*t,e=Math.hypot(u,v);const horn=id===3;if(!horn&&(Math.abs(t-.12)<.05||Math.abs(t-.55)<.035))r*=1.45;if(horn&&(Math.abs(t-.25)<.07||Math.abs(t-.9)<.08))r*=1.14;const k=cv(r-e);if(k<=0)continue;
   const w=Math.min(1,e/r),nz=Math.sqrt(1-w*w),N=Math.max(0,(u*lx+v*ly)/(e||1)*w+nz*lz);let al=(.50+.45*fbm(u*9+t*7+id*5,v*9+t*3,3))*(horn?1.05:.9);const ru=ease((fbm(t*9+id*7,u*20+v*20,3)-.52)*8)*.7;if(horn&&Math.abs(t-.57)<.05)al*=.35;if(!horn&&Math.abs(Math.abs(t-.12)-.05)<.008)al*=.4;
   const cr=mix(al*.80,.34,ru),cg=mix(al*.77,.19,ru),cb=mix(al*.72,.11,ru),q=N*1.5,a2=.10+.10*nz;Ar=mix(Ar,cr*a2,k);Ag=mix(Ag,cg*a2*.9,k);Ab=mix(Ab,cb*a2*1.5,k);Br=mix(Br,cr*q*1.1,k);Bg=mix(Bg,cg*q*.98,k);Bb=mix(Bb,cb*q*.84,k);W=Math.max(W,k)}
  if(W<=0)continue;const T=v=>255*clamp(v,0,1);a.d.data[o]=T(Ar);a.d.data[o+1]=T(Ag);a.d.data[o+2]=T(Ab);a.d.data[o+3]=T(W);b.d.data[o]=T(Br);b.d.data[o+1]=T(Bg);b.d.data[o+2]=T(Bb);b.d.data[o+3]=T(W)}
 for(const m of[a,b])m.q.putImageData(m.d,0,0);
 const out={a:a.k,b:b.k,n,R};if(dishes.size>40)dishes.delete(dishes.keys().next().value);dishes.set(key,out);return out};
// Draws the dish at x, y with radius r, its axis turned to ang on the screen. lit is how much of the light reaches it.
// Each picture of it serves for a span of angles, and the two nearest are mixed, so that it can turn without being worked out again
const STEP=.4,dish=(g,o)=>{const{x,y,r,ang,tip,light,lit=1,dust=0,px=2,word=2.75}=o,k=ang/STEP,k0=Math.floor(k),R=Math.round(r*px);
 g.save();g.translate(x,y);g.rotate(ang);const A=g.globalAlpha;for(const[n,m]of o.still?[[k,1]]:[[k0,1],[k0+1,k-k0]]){if(m<.01)continue;const c=Math.cos(-n*STEP),s=Math.sin(-n*STEP),L=[light[0]*c-light[1]*s,light[0]*s+light[1]*c,light[2]],p=bowl(R,tip,L,[R,tip,n,light,dust,word].join(),dust,word),w=p.n/p.R*r;g.globalAlpha=A*m;
  let q=p.sum;if(!q||p.lit!==lit){q=p.sum??=document.createElement('canvas');q.width=q.height=p.n;const z=q.getContext('2d');z.drawImage(p.a,0,0);z.globalCompositeOperation='lighter';z.globalAlpha=lit;z.drawImage(p.b,0,0);z.globalCompositeOperation='destination-in';z.globalAlpha=1;z.drawImage(p.a,0,0);p.lit=lit}g.drawImage(q,-w/2,-w/2,w,w)}g.restore()};
// The mast it is raised on at the end, lashed up from the wreck's own frames. x is its foot, on ground at 0, and ang is where the dish points
const mast=(g,o)=>{const{x,ang,on}=o,TOP=-156;g.save();g.translate(x,0);let q=g.createRadialGradient(10,3,0,10,3,58);q.addColorStop(0,'rgba(0,0,0,.6)');q.addColorStop(1,'rgba(0,0,0,0)');g.save();g.scale(1,.16);g.fillStyle=q;g.fillRect(-50,-60,130,130);g.restore();
 for(const a of[-96,52,98]){Carriage.rope(g,0,-138,a,0,1.3);Carriage.put(g,'block',a,2,.62)}
 Carriage.put(g,'mast');for(let i=0;i<8;i++){const l=(o.t*4|0)%8===i;g.fillStyle=l?'#ffdca0':'#3a1a10';g.fillRect(-11.6+i*3,-24.4,1.9,2.2)}Carriage.glow(g,-10.6+((o.t*4|0)%8)*3,-23.3,7,'#ffb060',.8);
 dish(g,{x:0,y:TOP,r:42,ang,tip:1.0,light:[.56,-.54,.62],lit:.88,px:matchMedia('(pointer:coarse)').matches?1.8:2.6});
 g.fillStyle=on?'#ff5a40':'#5a1c16';g.beginPath();g.arc(9,TOP+15,2.3,0,TAU);g.fill();if(on)Carriage.glow(g,9,TOP+15,16,'#ff5a3c',.6);g.restore()};
const{warm,get:build,done}=work(make);let born=0;
// o holds t, lamp [x,y], and whether the game's lamp is on
// Nothing waits for it. If it is not ready it comes up out of the dark when it is
const draw=(g,o)=>{const p=done();if(!p)return warm(true);born||=o.t;const up=ease((o.t-born)/1.4);if(Math.abs(o.lamp[0]-AX)>1900||up<=0)return;g.save();g.globalAlpha=up;show(g,o,p);g.restore()};
const show=(g,o,p)=>{const [lx,ly]=o.lamp,q=tmp.getContext('2d'),P=p.PX;
 g.drawImage(p.amb,X0,Y0,WW,HH);
 // Light spreads from the lamp and is soon lost
 const right=ease((lx-AX+90)/180),now=(lx|0)+','+(ly|0);if(key!==now){key=now;q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,tmp.width,tmp.height);if(right<1){q.globalAlpha=1-right;q.drawImage(p.li,0,0)}if(right>0){q.globalCompositeOperation='lighter';q.globalAlpha=right;q.drawImage(p.ri,0,0)}
 q.globalCompositeOperation='destination-in';q.globalAlpha=1;const X=(lx-X0)*P,Y=(ly-Y0)*P,k=q.createRadialGradient(X,Y,0,X,Y,430*P);k.addColorStop(0,'rgba(0,0,0,1)');k.addColorStop(.28,'rgba(0,0,0,.86)');k.addColorStop(.6,'rgba(0,0,0,.34)');k.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=k;q.fillRect(0,0,tmp.width,tmp.height)}
 g.save();g.globalCompositeOperation='lighter';g.drawImage(tmp,X0,Y0,WW,HH);g.restore();
 bay(g,o,right);ground(g,o)};
// Marks the latches still to be cut. It is drawn over the rocks, and keeps its weight however small the picture is
// px is how many of the game's units one point of the screen covers
const ringR=px=>Math.max(17,11.5*px);
const marks=(g,o)=>{if(o.st!==1||!done())return;const m=g.getTransform(),u=Math.min(2.2,Math.max(1,1.9*Math.min(2,devicePixelRatio||1)/Math.hypot(m.a,m.b)));g.save();g.lineCap='round';CLAMPS.forEach(([x,y],i)=>{if(o.cut[i]>=1)return;const b=.5+.5*Math.sin(o.t*3.4+i*.9),px=o.px,r=ringR(px)+b*1.2,ring=(R,c,w,a)=>{g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=a;g.beginPath();g.arc(x,y,R,0,TAU);g.stroke()};
  // The dish and the hot rock are both amber, so the ring is pale blue on a dark band, and a fainter one spreads out from it now and then
  ring(r,'#05060c',4.8*px,.65);ring(r,'#bfe6ff',2*px,.8+.2*b);const e=(o.t*.55+i*.25)%1;ring(r+e*10*px,'#bfe6ff',1.3*px,.6*(1-e)*(1-e))
  if(o.cut[i]>.02){g.globalAlpha=1;g.strokeStyle='#ffb84a';g.lineWidth=2.6*px;g.beginPath();g.arc(x,y,r,-TAU/4,-TAU/4+TAU*o.cut[i]);g.stroke()}
  // A glint that runs across the bare steel now and then
  const f=(o.t*.5+i*.23)%1;if(f<.16){const k=Math.sin(f/.16*Math.PI);g.globalCompositeOperation='lighter';g.globalAlpha=k;g.strokeStyle='#ffe9c0';for(const[p,q]of[[8,0],[0,8]]){g.lineWidth=1*u;g.beginPath();g.moveTo(x-p*k,y-q*k);g.lineTo(x+p*k,y+q*k);g.stroke()}g.globalCompositeOperation='source-over'}});g.restore()};
// How much of ART-0's light reaches a place
const reach=(o,x,y)=>{const d=Math.hypot(x-o.lamp[0],y-o.lamp[1])/430;return d>1?0:Math.pow(1-d,1.5)};
const bayDish=(g,s,lit)=>dish(g,{x:AX-1,y:AY+5,r:58,ang:-1.68,tip:.74,light:s?[.72,-.30,.62]:[-.72,-.30,.62],lit:Math.round(lit*24)/24,dust:1,still:1,word:2.75,px:matchMedia('(pointer:coarse)').matches?2:3.4});
// Lays down one of the fixtures, or the part of it inside a box, with its shadow thrown away from the lamp
const lay=(g,p,lit,right,box)=>{const[x,y,w,h]=box||[p.ox,p.oy,p.W,p.H],k=p.k,at=(c,dx=0,dy=0)=>g.drawImage(c,(x-p.ox)*k,(y-p.oy)*k,w*k,h*k,x+dx,y+dy,w,h),d=1-2*right;g.save();const A=g.globalAlpha;for(const[m,a]of[[1.6,.34],[3.4,.28],[5.4,.20]]){g.globalAlpha=A*a;at(p.sh,d*m,m*.75)}g.globalAlpha=A;at(p.amb);g.globalCompositeOperation='lighter';if(right<1){g.globalAlpha=A*(1-right)*lit;at(p.li)}if(right>0){g.globalAlpha=A*right*lit;at(p.ri)}g.restore()};
const bay=(g,o,right)=>{const{t,cut,st}=o,free=st>=2,lit=clamp(reach(o,AX,AY)*1.25,0,1),puff=(x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)};
 lay(g,bits.ring,clamp(lit*1.15,0,1),right);
 if(!free){const l=Math.min(1,.12+lit);if(right<1)bayDish(g,0,l);if(right>0){g.save();g.globalAlpha=right;bayDish(g,1,l);g.restore()}
  // Its own lamp still burns under the bowl
  g.save();g.globalCompositeOperation='lighter';const b=.5+.5*Math.sin(t*2.1);puff(AX,AY+2,70,'255,120,50',.05+.06*b);g.restore()}
 else{g.strokeStyle='#0c0b0d';g.lineWidth=2.6;for(const[a,b,c]of[[-28,30,44],[12,22,58],[34,34,40]]){g.beginPath();g.moveTo(AX+a,AY-30);g.bezierCurveTo(AX+a+6,AY,AX+b-14,AY+c*.5,AX+b-20,AY+c);g.stroke()}}
 CLAMPS.forEach(([x,y],i)=>{const a=Math.atan2((y-AY)*1.7,x-AX),c=Math.cos(a),s=Math.sin(a),done=cut[i]>=1,hot=cut[i]>.02&&!done,l=clamp(.16+reach(o,x,y)*1.5,0,1),X=x+c*5,Y=y+s*5;lay(g,done?bits.cut:bits.held,l,right,[X-29,Y-29,58,58]);
  g.save();g.globalCompositeOperation='lighter';if(done){const b=.75+.25*Math.sin(t*5+i*2);puff(x+c*3.4,y+s*3.4,11,'255,84,26',.5*b);g.lineCap='round';g.strokeStyle=`rgba(255,150,70,${.55*b})`;g.lineWidth=1.3;g.beginPath();g.moveTo(x+c*3.4-s*-4.4,y+s*3.4+c*-4.4);g.lineTo(x+c*3.4-s*4.4,y+s*3.4+c*4.4);g.stroke()}
  // While the laser is on it, the cut glows right across the arm
  if(hot){puff(x+c*2.6,y+s*2.6,21,'255,165,75',.45+.5*cut[i]);g.lineCap='round';g.strokeStyle=`rgba(255,230,180,${.3+.7*cut[i]})`;g.lineWidth=1+cut[i]*1.6;g.beginPath();g.moveTo(x+c*2.6+s*5,y+s*2.6-c*5);g.lineTo(x+c*2.6+s*(5-10*cut[i]),y+s*2.6-c*(5-10*cut[i]));g.stroke()}g.restore();
  });
 // The memory test. Eight lamps, one for each note, walking along with the tune
 if(!free){const c=Math.cos(.10),s=Math.sin(.10);g.save();for(let i=0;i<8;i++){const u=-35+i*10,v=97,x=AX+u*c+v*s,y=AY+u*s-v*c,on=(o.n+7)%8===i;g.fillStyle='#09070a';g.fillRect(x-2.6,y-2.1,5.2,4.2);g.fillStyle=on?'#ffdca0':'#4a2214';g.fillRect(x-1.7,y-1.3,3.4,2.6);if(on){g.globalCompositeOperation='lighter';puff(x,y,20,'255,150,60',.55);g.globalCompositeOperation='source-over'}}g.restore()}};
const ground=(g,o)=>{
 // Dust hangs in the lamp
 g.save();g.globalCompositeOperation='lighter';const[x,y]=o.lamp,q=g.createRadialGradient(x+60,y+30,0,x+60,y+30,260);q.addColorStop(0,'rgba(190,140,96,.07)');q.addColorStop(1,'rgba(190,140,96,0)');g.fillStyle=q;g.fillRect(x-200,y-230,520,FLOOR-y+230);g.restore()};
return{draw,marks,ringR,build,warm,dish,mast,kit:{hash,noise,fbm,jag,ease,mix,clamp,stencil,plating,soft,cast,late,work,smooth,relief,lay}}})();
