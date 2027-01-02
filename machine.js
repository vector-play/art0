'use strict';
// An old computer thrown clear when the Wedge came down. It is the shape of a PDP-1, and its round screen is what you find.
// This file holds the machine itself. Its looks are a field of heights, lit once, like everything else people made. Its program is really run, an instruction at a time.
window.Machine=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,coarse=matchMedia('(pointer:coarse)').matches;
// ---------- The body. 0,0 is the middle of the glass, which is 138 across ----------
const GLASS=69,HEX=[[-104,0],[-52,-90],[52,-90],[104,0],[52,90],[-52,90]];
// Lamps stand in threes, as anyone reading octal wants them. Twelve for the program counter and eighteen for the accumulator
const LAMPS=[];for(let r=0;r<2;r++)for(let i=r?0:6;i<18;i++)LAMPS.push({r,bit:17-i,x:-70+i*6.2+(i/3|0)*3.2,y:108+r*9});
const at=function(){const{hash,fbm,ease,stencil,jag}=Wreck.kit,inP=Carriage.inP,rc=Carriage.rc,hy=Math.hypot,ab=Math.abs,NAME=stencil('WEDGE 01'),PC=stencil('PC'),AC=stencil('AC'),
 put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true},chip=(x,y,e,w=1.6)=>e<w*2&&fbm(x*.55,y*.55,4)>.53+e*.05/w;
 return(x,y,o)=>{const r=hy(x,y),e=inP(HEX,x,y);
  if(e>0){
   if(r<GLASS)return put(o,2,.5,6,e);
   // Its plate, bolted on below the glass
   const pe=inP(rc(-37,76.4,37,90.6),x,y);if(pe>0){const q=ab(x)<32&&NAME(x/7.4,(y-83.4)/7.4)>.5&&fbm(x*.6,y*.6,3)<.74;let z=18.5-Math.max(0,.8-pe)*1.3,k=q?6:0,al=q?1.3:.9;if(!q&&(pe<.9&&fbm(x*.5,y*.5,3)>.45||fbm(x*.3+40,y*.3,4)>.62)){k=4;al=1}if(hy(ab(x)-34.2,y-83.4)<1.2){z+=.7;k=1;al=1}return put(o,z,al,k,e)}
   if(r<GLASS+6.5){const u=(r-GLASS)/6.5,t=Math.atan2(y,x),b=ab(((t/TAU+1)*12)%1-.5)*TAU/12*r,w=fbm(x*.3,y*.3,4);let z=12+Math.sqrt(Math.max(0,1-Math.pow(u*2-1,2)))*3.4;if(b<1.35&&ab(u-.5)<.27)z+=1.1-(ab(b)<.25?.9:0);return put(o,z,.8+.3*w,w>.56?4:1,3)}
   // Six flat faces fall from the rim of the case to the ring
   const a=Math.atan2(y,x),seam=(()=>{let m=99;for(const[p,q]of HEX)if(p*x+q*y>0)m=Math.min(m,ab(p*y-q*x)/104);return m})();
   if(e<8){let z=17-Math.max(0,1.6-e)*1.5-Math.max(0,e-6.4)*1.6;if(seam<.35)z-=.9;const w=chip(x,y,e);return put(o,z,w?.9:.96,w?(fbm(x*.3,y*.3,3)>.52?4:1):0,e)}
   let z=12.5-(8-Math.min(8,e))*0-(e-8)*.14,k=7,al=1.02+.5*fbm(x*.06,y*.06,3);if(seam<.4)z-=1;else if(seam<.9)z+=.25;if(e<8.9)z-=1.1;
   // The stripes, across the lower right face
   if(x>30&&y>0&&x*.866>y*.5){const s=e-12;if(s>0&&s<3.6||s>5&&s<6.1){if(fbm(x*.22,y*.22,4)<.57&&x<97){k=2;al=1.05}}}
   // Bolts down each side of every seam
   for(const[p,q]of HEX){const d=(p*x+q*y)/104,s=(p*y-q*x)/104;for(const D of[82,90])if(hy(d-D,ab(s)-4.6)<1.3){const h=hy(d-D,ab(s)-4.6);return put(o,z+1.3-h*.3,.9,fbm(x,y,2)>.5?4:1,e)}}
   const w=fbm(x*.15+20,y*.15,5),fl=fbm(x*.5,y*.5,4);if(k!==2&&(w>.645||fl>.69)){k=w>.66||fl>.72?4:1;al=.62;z-=.3}if(ab(y-x*.31+73)<.22&&x>-30&&x<22){k=1;al=1.2}
   return put(o,z,al,k,e)}
  // The neck, and the console with its lamps and switches
  let c=inP([[-112,97],[-108,93],[108,93],[112,97],[118,150],[-118,150]],x,y);
  if(c>0){let z=13-Math.max(0,1.4-c)*1.6,k=0,al=.92;const g=inP(rc(-92,100,92,146),x,y);
   if(g>0){if(g<1)return put(o,z+.9,.8,1,c);z=9;k=6;al=1.5+.5*fbm(x*.2,y*.2,3);for(const q of LAMPS){const d=hy(x-q.x,y-q.y);if(d<2.7)return put(o,d<1.8?8:10.6,d<1.8?.8:1,d<1.8?4:1,c)}
    if(PC((x+50)/5.4,(y-108)/5.4)>.5||AC((x+82)/5.4,(y-117)/5.4)>.5)if(fbm(x*.7,y*.7,2)<.76)return put(o,9.2,.85,0,c);
    for(let i=0;i<18;i++){const X=-70+i*6.2+(i/3|0)*3.2,up=hash(i,4)>.5,d=hy(x-X,y-133);const s=up?-1:1,v=(y-133)*s;if(ab(x-X)<1.25+v*.07&&v>-1&&v<7)return put(o,12+v*.35,1.15,fbm(x,y,2)>.6?4:1,c);if(d<2.5)return put(o,10.5,.8,1,c)}
    if((i=>i<.35&&y>126&&y<141)(ab(((x+70+4.7)%21.8+21.8)%21.8-0)))return put(o,9.4,.7,0,c);
    // The start switch and its fellows
    for(const[i,Y]of[106,119,132].entries()){const d=hy(x-76,y-Y);if(d<5)return put(o,d<3.4?13.5-d*.25:10.8,i?1:1.1,d<3.4?(i?0:2):1,c)}
    return put(o,z,al,fbm(x*.4,y*.4,4)>.70?4:6,c)}
   for(const a of[-105,105])for(const b of[101,143])if(hy(x-a,y-b)<1.7)z+=1.1;if(x<-95&&ab(y-122)<9)z-=ab(y-122)%3<1.3?2.6:0;if(x>95&&y>112&&y<116)k=2;const w=chip(x,y,c);if(k===0&&(w||fbm(x*.14,y*.14,5)>.655))k=fbm(x*.2,y*.2,3)>.5?4:1;return put(o,z,al,k,c)}
  const n=inP([[-46,84],[46,84],[54,97],[-54,97]],x,y);return n>0?put(o,6,.6,ab((x+200)%9-4.5)<1?6:1,n):false}};
// The cabinets behind it. Three tall bays with louvred doors, and one door gone
const tall=function(){const{hash,fbm}=Wreck.kit,inP=Carriage.inP,rc=Carriage.rc,ab=Math.abs,hy=Math.hypot,put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true};
 return(x,y,o)=>{if(y<-150||y>60||ab(x)>93)return false;const n=clamp(Math.floor((x+93)/62),0,2),X=x+93-n*62-31,e=Math.min(31-ab(X),y+150);let z=12-Math.max(0,1.3-e)*2,k=0,al=.9;
  const d=inP(rc(-27,-142,27,54),X,y);if(d>0){if(n===1){if(d<1)return put(o,z+.5,.8,1,e);z=-3;k=6;al=1;const row=Math.floor((y+200)/15),f=(y+200)%15,c=Math.floor((X+40)/4.4),g=(X+40)%4.4;if(f<1.6)return put(o,6,.8,1,e);if(f<12&&g<3.1&&hash(c,row)>.13)return put(o,2+hash(c,row+9)*1.5,.5+hash(c+3,row)*.45,hash(c,row+2)>.8?3:hash(c,row+5)>.6?0:4,e);return put(o,z,al,k,e)}
   z+=d<.8?-1.4:1;if(y>-128&&y<-96||y>-10&&y<22){if((y+200)%5<1.8&&ab(X)<21)z-=3}if(hy(X-22,y+60)<2.6){z+=1.4;k=1}if(n===0&&y>-78&&y<-74||n===0&&y>-72.5&&y<-71)k=2}
  if(k===0&&(fbm(x*.09+n*7,y*.07,5)>.57||e<2.4&&fbm(x*.5,y*.5,3)>.5))k=fbm(x*.2,y*.2,3)>.47?4:1;return put(o,z,al,k,e)}};
// The hatch in its side. Six brass terminals on a black strip, five holes the wires come out of, and a mains inlet at the foot
const TERM=i=>[-52+i*26,36],HOLE=i=>[-40+i*26,-64],INLET=[-88,70],MARKS=['12','17','15','23','31','26'];
const side=function(){const{hash,fbm,stencil}=Wreck.kit,inP=Carriage.inP,rc=Carriage.rc,hy=Math.hypot,ab=Math.abs,NUM=MARKS.map(stencil),DO=stencil('CHIME PLAYER'),put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true},OUT=[[-112,-82],[-102,-92],[102,-92],[112,-82],[112,82],[102,92],[-102,92],[-112,82]];
 return(x,y,o)=>{let e=inP(OUT,x,y);const q=inP(rc(-103,56,-73,98),x,y);
  // The inlet hangs below the plate, and its mouth opens downwards
  if(q>0){if(ab(x+88)<9&&y>84)return put(o,y>95?9:3,.5,6,q);let z=19-Math.max(0,1.6-q)*1.6,w=fbm(x*.3,y*.3,4);if(hy(ab(x+88)-11.6,y-61)<1.5)z+=1;return put(o,z,.95,w>.58?4:1,q)}
  if(e<=0)return false;
  const d=inP(rc(-68,-76,96,60),x,y);
  if(d>0){if(d<1.2)return put(o,9.5,.9,1,e);
   for(let i=0;i<5;i++){const[a,b]=HOLE(i),h=hy(x-a,y-b);if(h<7)return put(o,h<4?-4:6.5-ab(h-5.5)*.8,.8,h<4?6:8,e)}
   if(y>24&&y<48&&x>-65&&x<91){for(let i=0;i<6;i++){const[a,b]=TERM(i),h=hy(x-a,y-b);if(h<8.4){const sl=ab((x-a)*.6+(y-b)*.8)<.8&&h<5;return put(o,(h<5.4?12-h*.16:7.6)-(sl?1.5:0),sl?.5:1.1,fbm(x*.4,y*.4,3)>.66?4:8,e)}}return put(o,5-(ab((x+65)%26)<.7?1:0),1.5,6,e)}
   for(let i=0;i<6;i++)if(ab(x-TERM(i)[0])<9&&y>49&&y<58&&NUM[i]((x-TERM(i)[0])/7.2,(y-53.6)/7.2)>.5&&fbm(x*.6,y*.6,2)<.8)return put(o,.4,1.15,0,e);
   return put(o,-1+fbm(x*.2,y*.2,3),.9+.4*fbm(x*.08,y*.08,3),fbm(x*.12+5,y*.12,4)>.6?4:6,e)}
  let z=12-Math.max(0,1.5-e)*1.6,k=7,al=1+.5*fbm(x*.06+7,y*.06,3);const w=fbm(x*.14+40,y*.14,5),fl=fbm(x*.5,y*.5,4);
  const np=inP(rc(-68,-90.4,34,-77.6),x,y);if(np>0){const burn=x-17+(fbm(x*.16,y*.16+3,4)-.5)*34,ink=ab(y+84)<3.6&&x>-62&&x<29&&DO((x+17)/6,(y+84)/6)>.5&&fl<.74;if(hy(x+65.4,y+84)<1.2||hy(x-31.4,y+84)<1.2)return put(o,z+2.4,.9,1,e);return put(o,z+1.5-Math.max(0,.9-np)*1.2,ink?1.2:burn>10?.5:1.05,ink?6:burn>10?6:burn>2||fl>.66?4:0,e)}
  if(y>70&&y<73&&x>-60||y>75&&y<76.2&&x>-60){if(fbm(x*.22,y*.22,4)<.58){k=2;al=1.05}}
  for(const a of[-104,104])for(const b of[-84,0,82])if(hy(x-a,y-b)<2.1)return put(o,z+1.5,.9,fbm(x,y,2)>.5?4:1,e);
  if(k===7&&(w>.64||fl>.69||e<3&&fl>.5)){k=w>.66||fl>.72?4:1;al=.65;z-=.3}
  return put(o,z,al,k,e)}};
const plug=function(){const{fbm}=Wreck.kit,ab=Math.abs;return(x,y,o)=>{const put=(z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true};
 // Two brass blades, a steel collar and a ribbed rubber grip
 if(y<-16)return ab(ab(x)-4)<1.5&&y>-27?put(4+1.5-ab(ab(x)-4),1.1,8,1):false;const w=y<-8?9:y<17?8-ab(y-4)*.06:5;if(y>24||ab(x)>w)return false;const e=w-ab(x),R=Math.sqrt(Math.max(0,1-(x/w)**2))*w;
 if(y<-8)return put(4+R*.9,.95,fbm(x*.4,y*.4,3)>.58?4:1,e);return put(2+R*.95-((y+40)%4<1.3?1.2:0),1.6,fbm(x*.3,y*.3,3)>.72?4:6,e)}};
let job=null;const work=()=>job??=Wreck.kit.work(function*(){const k=coarse?4:5.5,b=yield*Carriage.bake(240,252,-120,-94,at(),0,k,1.03),c=yield*Carriage.bake(190,214,-95,-152,tall(),0,coarse?2:2.5,1.06),p=yield*Carriage.bake(230,194,-115,-94,side(),0,k-.5,1.04),u=yield*Carriage.bake(24,54,-12,-28,plug(),0,k,1.02);return{b,c,p,u}});

// ---------- The glass ----------
// Points on a square of 1,024 by 1,024, as on the real one. A point flashes blue white and then glows on, yellow green, for a second or so
const FONT={};`A 01110 10001 10001 11111 10001 10001 10001|B 11110 10001 10001 11110 10001 10001 11110|C 01110 10001 10000 10000 10000 10001 01110|D 11110 10001 10001 10001 10001 10001 11110|E 11111 10000 10000 11110 10000 10000 11111|F 11111 10000 10000 11110 10000 10000 10000|G 01110 10001 10000 10111 10001 10001 01110|H 10001 10001 10001 11111 10001 10001 10001|I 01110 00100 00100 00100 00100 00100 01110|J 00111 00010 00010 00010 00010 10010 01100|K 10001 10010 10100 11000 10100 10010 10001|L 10000 10000 10000 10000 10000 10000 11111|M 10001 11011 10101 10101 10001 10001 10001|N 10001 11001 10101 10011 10001 10001 10001|O 01110 10001 10001 10001 10001 10001 01110|P 11110 10001 10001 11110 10000 10000 10000|Q 01110 10001 10001 10001 10101 10010 01101|R 11110 10001 10001 11110 10100 10010 10001|S 01111 10000 10000 01110 00001 00001 11110|T 11111 00100 00100 00100 00100 00100 00100|U 10001 10001 10001 10001 10001 10001 01110|V 10001 10001 10001 10001 10001 01010 00100|W 10001 10001 10001 10101 10101 10101 01010|X 10001 10001 01010 00100 01010 10001 10001|Y 10001 10001 01010 00100 00100 00100 00100|Z 11111 00001 00010 00100 01000 10000 11111|0 01110 10001 10001 10001 10001 10001 01110|1 00100 01100 00100 00100 00100 00100 01110|2 01110 10001 00001 00110 01000 10000 11111|3 01110 10001 00001 00110 00001 10001 01110|4 00010 00110 01010 10010 11111 00010 00010|5 11111 10000 11110 00001 00001 10001 01110|6 01110 10000 10000 11110 10001 10001 01110|7 11111 00001 00010 00100 00100 00100 00100|8 01110 10001 10001 01110 10001 10001 01110|9 01110 10001 10001 01111 00001 00001 01110|, 00000 00000 00000 00000 00100 00100 01000|. 00000 00000 00000 00000 00000 01100 01100|- 00000 00000 00000 11111 00000 00000 00000|+ 00000 00100 00100 11111 00100 00100 00000|> 10000 01000 00100 00010 00100 01000 10000|/ 00001 00001 00010 00100 01000 10000 10000|= 00000 00000 11111 00000 11111 00000 00000`.split('|').forEach(l=>{FONT[l[0]]=l.slice(2).split(' ')});
const word=(P,t,x,y,d=5,b=1)=>{[...t].forEach((c,i)=>FONT[c.toUpperCase()]?.forEach((r,j)=>{for(let k=0;k<5;k++)if(r[k]==='1')P.push(x+(i*6+k)*d,y+j*d,b)}))};
let N=0,faces=[],cur=null,trace=null,tn=0;const wipe=()=>{faces=[];cur=null;trace=null};
// Moving things are struck afresh each time round, and leave their glow on a second sheet that fades
const field=(g,R,F,n,calm)=>{if(!trace||trace.width!==n){trace=document.createElement('canvas');trace.width=trace.height=n}const q=trace.getContext('2d'),u=n/1024,lay=(q,F,r)=>{for(const lv of[0,1,2]){q.globalAlpha=[.3,.62,1][lv];q.beginPath();for(const p of F){if((p[2]<.5?0:p[2]<.9?1:2)!==lv)continue;const x=(p[0]+512)*u,y=(p[1]+512)*u,z=Math.max(.6,r*u*(p[2]>1.2?1.3:1));q.moveTo(x+z,y);q.arc(x,y,z,0,TAU)}q.fill()}};
 if(++tn%4===0){q.globalCompositeOperation='destination-out';q.globalAlpha=.17;q.fillRect(0,0,n,n);q.globalCompositeOperation='source-over';q.fillStyle='#a6df72';lay(q,F,2)}
 g.globalAlpha=.55;g.drawImage(trace,-R,-R,R*2,R*2);const k=R/512;g.save();g.scale(k,k);g.translate(-512,-512);g.fillStyle='#cfe6ff';for(const lv of[0,1,2]){g.globalAlpha=[.34,.68,1][lv];g.beginPath();for(const p of F){if((p[2]<.5?0:p[2]<.9?1:2)!==lv)continue;const z=p[2]>1.2?2.9:2.1;g.moveTo(p[0]+512+z,p[1]+512);g.arc(p[0]+512,p[1]+512,z,0,TAU)}g.fill()}g.restore()};
const face=(pts,n)=>{const mk=c=>{const e=document.createElement('canvas');e.width=e.height=n;const q=e.getContext('2d'),u=n/1024;q.fillStyle=c;for(let i=0;i<pts.length;i+=3){const b=pts[i+2];q.globalAlpha=Math.min(1,b);const r=(b>1?2.5:1.95)*u;q.beginPath();q.arc((pts[i]+512)*u,(pts[i+1]+512)*u,Math.max(.55,r),0,TAU);q.fill()}return e};return{hot:mk('#cfe6ff'),warm:mk('#a6df72')}};
// What is on the glass is a list of points under a name. When the name changes, the old points glow on as the new ones are struck
const show=(key,pts,n,t)=>{if(cur?.key===key&&cur.n===n)return;if(cur)faces.push({f:cur.f,at:t,w:key[0]==='m'?.1:1});faces=faces.slice(-5);cur={key,n,f:face(pts(),n),from:t}};
const tube=(g,R,s)=>{const t=s.t,px=g.getTransform(),n=Math.round(clamp(R*2*Math.hypot(px.a,px.b),40,1100)/20)*20;g.save();g.beginPath();g.arc(0,0,R,0,TAU);g.clip();
 // The face of the tube is a pale thing even when it is dark
 let q=g.createRadialGradient(-R*.1,-R*.16,0,0,0,R);q.addColorStop(0,s.on?'#1b211c':'#23261f');q.addColorStop(.62,s.on?'#11161a':'#181a17');q.addColorStop(.93,'#0a0c0e');q.addColorStop(1,'#020303');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);
 if(s.small);else if(s.key)show(s.key,s.pts,n,t);else if(cur){faces.push({f:cur.f,at:t});cur=null}
 g.globalCompositeOperation='lighter';if(!s.small)for(const f of faces){const k=Math.exp(-(t-f.at)/.75);g.globalAlpha=k*.8*(f.w??1);g.drawImage(f.f.warm,-R,-R,R*2,R*2)}if(!s.small)faces=faces.filter(f=>t-f.at<4);if(s.field)field(g,R,s.field,Math.min(n,720),s.calm);
 if(cur&&!s.small){const k=Math.min(1,(t-cur.from)*5),w=s.calm?1:.93+.07*Math.sin(t*37);g.globalAlpha=.42;g.drawImage(cur.f.warm,-R,-R,R*2,R*2);g.globalAlpha=k*w;g.drawImage(cur.f.hot,-R,-R,R*2,R*2);if(R>60){g.globalAlpha=.20;const b=R*.012;for(const[a,c]of[[b,0],[-b,0],[0,b],[0,-b]])g.drawImage(cur.f.warm,-R+a,-R+c,R*2,R*2)}}
 if(s.flick!=null&&cur&&!s.small){const y=(LY(s.flick)-3)/512*R,h=37/512*R;g.save();g.beginPath();g.rect(-R,y,R*2,h);g.clip();g.globalAlpha=.3+.3*Math.sin(t*6.5);g.drawImage(cur.f.hot,-R,-R,R*2,R*2);g.restore()}
 const u=R/512;for(const[x,y,b,r]of s.marks||[]){g.globalAlpha=Math.min(1,b);g.fillStyle='#e2f0ff';g.beginPath();g.arc(x*u,y*u,(r||4)*u,0,TAU);g.fill()}
 for(const p of s.live||[]){const a=t-p.at,f=Math.exp(-a/.12),w=p.quick?0:Math.exp(-a/.8);if(a<0||f<.02&&w<.02)continue;g.globalAlpha=Math.min(1,w*.75*(p.b||1));g.fillStyle='#a6df72';g.beginPath();g.arc(p.x*u,p.y*u,(p.r||3)*u,0,TAU);g.fill();if(f>.04){g.globalAlpha=Math.min(1,f*(p.b||1));g.fillStyle='#e2f0ff';g.beginPath();g.arc(p.x*u,p.y*u,(p.r||3)*u,0,TAU);g.fill()}}
 if(s.on){g.globalAlpha=1;q=g.createRadialGradient(0,0,0,0,0,R);q.addColorStop(0,'#6f9a5a1c');q.addColorStop(1,'#6f9a5a04');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2)}
 // Glass over it all. The low light catches the curve, and sixteen years of dust lie in the lower lip
 g.globalCompositeOperation='source-over';g.globalAlpha=1;q=g.createRadialGradient(0,0,R*.80,0,0,R);q.addColorStop(0,'#00000000');q.addColorStop(1,'#000000c8');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);
 grime??=dirt();g.globalAlpha=s.on?.34:s.dust>.5?1:.6;g.drawImage(grime,-R,-R,R*2,R*2);g.globalAlpha=1;
 g.globalCompositeOperation='lighter';q=g.createRadialGradient(R*.42,-R*.52,0,R*.42,-R*.52,R*.52);q.addColorStop(0,'#ffdcae30');q.addColorStop(.4,'#ffcf9a10');q.addColorStop(1,'#ffcf9a00');g.fillStyle=q;g.fillRect(-R,-R,R*2,R*2);g.restore()};
let grime=null;const dirt=()=>{const{fbm,ease}=Wreck.kit,n=420,c=document.createElement('canvas');c.width=c.height=n;const q=c.getContext('2d'),d=q.createImageData(n,n);for(let j=0,i=0;j<n;j++)for(let k=0;k<n;k++,i+=4){const x=(k/n-.5)*2,y=(j/n-.5)*2,r=Math.hypot(x,y),a=ease((y*.75+r*.55-.62+(fbm(x*3+9,y*3+4,4)-.5)*.9)*1.5)*.62+ease((fbm(x*11,y*11+30,3)-.62)*9)*.22,wipe=ease((Math.hypot(x+.12,(y+.08)*1.15)-.55)*4);d.data.set([150,118,88,255*Math.min(.9,a)*(.35+.65*wipe)],i)}q.putImageData(d,0,0);
 q.strokeStyle='#d8cdb855';q.lineWidth=.8;for(const L of[[95,70,150,118,163,160],[300,310,336,286,352,240],[120,330,150,352]]){q.beginPath();for(let i=0;i<L.length;i+=2)q.lineTo(L[i],L[i+1]);q.stroke()}return c};
// Draws it whole. s.on is the glass, s.lit how far the lamps have come up, s.ac and s.pc what they say, s.dim how far it stands in the dark
const draw=(g,s)=>{const m=work().get(),c=s.dim?dark(m.b,s.dim):m.b;Hard.shrink(g,c,-120,-94,240,252);tube(g,GLASS,s);
 if(s.lit)LAMPS.forEach((q,i)=>{if(i/LAMPS.length>s.lit||!((((q.r?s.ac:s.pc)>>q.bit)&1)||s.lit<1&&i/LAMPS.length>s.lit-.35))return;const k=s.glow??1;g.save();g.globalAlpha=k;Carriage.bulb(g,q.x,q.y,1.9,1,'#ffb45a','#c8481c');Carriage.glow(g,q.x,q.y,6.5,'#ff8a3a',.6*k);g.restore()})};
// ---------- The control plate. One place and one size from first to last. Measured in halves of a screen point ----------
// STRIP is one row with the words at its left end, LINE is one row with the words in a slim line over it, and STACK, for a phone held upright, is two rows
const STRIP=0,LINE=1,STACK=2,NAMES=['up','down','left','right','go','code','tune','war','clear'],deck=(W,how)=>{const K={};
 // Keys in a row from a to b. Widths grow only a little, and the rest of the room goes between them
 const row=(N,w,gap,a,b,y)=>{const s=w.reduce((p,q)=>p+q),G=gap.reduce((p,q)=>p+q,0),f=Math.min(1.12,(b-a)/(s+G)),k=(b-a-s*f)/G;let x=a;N.forEach((n,i)=>{K[n]={x,y,w:w[i]*f,h:22};x+=w[i]*f+(gap[i]||0)*k})},Q=[24,24,24,24,36,34,34,64,40],g=[8,8,8,15,24,8,8,8];let win,H;
 if(how===STRIP){H=30;const a=W-12-395;row(NAMES,Q,g,a,W-12,3.5);win=[12,7,a-34,16]}
 else if(how===LINE){H=42;win=[11,4.5,W-22,11.5];row(NAMES,Q,g,11,W-11,17)}
 else{H=71;win=[11,5,W-22,12.5];row(NAMES.slice(0,5),[28,28,28,28,36],[7,7,7,9],11,W-11,19.5);row(NAMES.slice(5),[29,29,57,35],[6,6,6],11,W-11,45)}
 const c=K.code,e=K.clear;return{W,H,win,K,cover:[c.x-3,c.y-.5,e.x+e.w-c.x+6,c.h+1.5]}};
const WAY={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
// The bat itself, lying along y with its foot at nought
const batArt=function(){const{fbm}=Wreck.kit,ab=Math.abs;return(x,y,o)=>{if(y<-11||y>1.5)return false;const w=y<-7?Math.sqrt(Math.max(0,1-((y+7)/4)**2))*2.7:1.5+1.2*(-y/7),e=w-ab(x);if(e<=0)return false;o[0]=3+Math.sqrt(Math.max(0,1-(x/w)**2))*w*1.1;o[1]=1.1;o[2]=fbm(x*.5,y*.5,3)>.68?4:1;o[3]=e;return true}};
const deckArt=function(D,GO='G0'){const{fbm,stencil}=Wreck.kit,inP=Carriage.inP,rc=Carriage.rc,ab=Math.abs,hy=Math.hypot,{W,H,win:[wx,wy,ww,wh]}=D,put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true},L={};for(const n of NAMES.slice(4))L[n]=stencil({go:GO,code:'C0DE',war:'SPACEWAR!'}[n]||n.toUpperCase());
 const S=Math.min(6,...NAMES.slice(5).map(n=>(D.K[n].w-6)/(n==='war'?9:n.length)/1.03)),OUT=[[0,4],[4,0],[W-4,0],[W,4],[W,H-4],[W-4,H],[4,H],[0,H-4]],C=NAMES.map(n=>[n,D.K[n]]);
 return(x,y,o)=>{const e=inP(OUT,x,y);if(e<=0)return false;const fl=fbm(x*.5,y*.5,4),w=fbm(x*.14+9,y*.14+30,5);
  const q=inP(rc(wx,wy,wx+ww,wy+wh),x,y);if(q>-1.6&&q<=0&&x>wx-1.6&&x<wx+ww+1.6&&y>wy-1.6&&y<wy+wh+1.6)return put(o,13.4,.9,fl>.56?4:1,e);if(q>0)return put(o,4,.5,6,e);
  for(const[n,k]of C){if(x<k.x||x>k.x+k.w||y<k.y||y>k.y+k.h)continue;const cx=k.x+k.w/2;
   // A little lamp over each key, and the key in its well
   if(hy(x-cx,y-k.y-3)<2.3)return put(o,hy(x-cx,y-k.y-3)<1.4?8:12.6,.9,1,e);if(y<k.y+6)break;
   if(n in WAY){const[ax,ay]=WAY[n],cy=k.y+6+(k.h-6)/2,u=x-cx,v=y-cy,b=inP(rc(k.x+.4,k.y+6,k.x+k.w-.4,k.y+k.h-.4),x,y),r=hy(u,v);if(b<=0)break;if(b<.9)return put(o,10.6,1.1,6,e);
    // A bat handled switch in a steel bush, and an arrow for the way it throws
    if(r<4.6){if(r<2.4)return put(o,7,.6,6,e);const t=Math.atan2(v,u),hex=4.4*Math.cos(Math.PI/6)/Math.cos(((t+TAU)%(TAU/6))-Math.PI/6);return r<hex?put(o,15.4-(r>hex-.7?.8:0),1,fl>.62?4:1,e):put(o,11.6,1,7,e)}
    const ux=ax?0:k.w/2-4.4,D=ax?k.w/2-3.4:1.2,f=(u-ux)*ax+v*ay-D,s=ab((u-ux)*ay-v*ax);if(f>-3&&f<1.2&&s<(1.2-f)*.8&&fl<.76)return put(o,12,1.25,0,e);break}
   const b=inP(rc(k.x+.4,k.y+6,k.x+k.w-.4,k.y+k.h-.4),x,y);if(b<=0)break;if(b<1.1)return put(o,3,1.2,6,e);const u=x-cx,v=y-(k.y+6+k.h)/2-.2-k.y/2,z=17-Math.max(0,3.4-b)*1.5+(b>3.4?-.5*(1-Math.min(1,hy(u,v)/12)):0);let ink=0;
   if(b>3.2){const s=n==='go'?Math.min(8,(k.w-7)/GO.length/1.03):S;ink=L[n](u/s,v/s)>.5}
   const red=n==='go';const calm=ab(v)<5&&b>4.5;if(ink&&fl<.86)return put(o,z-.3,red?1.5:1.3,red?0:6,e);const wear=!calm&&(fl>.75||b<3.4&&fl>.56);return put(o,z,wear?.8:1,wear?(fl>.7?4:1):red?2:0,e)}
  let z=12-Math.max(0,1.6-e)*1.6,k=7,a=1+.5*fbm(x*.06+70,y*.06,3);for(const u of[4.4,W-4.4])for(const v of[4.4,H-4.4])if(hy(x-u,y-v)<1.6)return put(o,z+1.4,.9,fl>.5?4:1,e);
  if(w>.655||fl>.71||e<2.6&&fl>.5){k=w>.675||fl>.735?4:1;a=.66;z-=.3}return put(o,z,a,k,e)}};
// Bolted over the last four keys until there is something for them to do
const coverArt=function(W,H){const{fbm}=Wreck.kit,inP=Carriage.inP,rc=Carriage.rc,hy=Math.hypot;return(x,y,o)=>{const e=inP(rc(.5,.5,W-.5,H-.5),x,y);if(e<=0)return false;const fl=fbm(x*.5+30,y*.5,4),w=fbm(x*.1+3,y*.1+8,5);let z=21-Math.max(0,1.6-e)*1.6,k=0,a=.9;for(const u of[4.6,W-4.6])for(const v of[4.6,H-4.6])if(hy(x-u,y-v)<1.8){o[0]=z+1.5;o[1]=.9;o[2]=fl>.5?4:1;o[3]=e;return true}
 const s=(x+y)%22;if(s<5&&y>H*.3&&y<H*.7&&fl<.6){k=2;a=1}if(w>.64||fl>.72||e<2.4&&fl>.52){k=w>.66||fl>.74?4:1;a=.7;z-=.3}o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true}};
const decks=new Map(),deckWork=(W,how)=>{const key=W+'-'+how;let d=decks.get(key);if(!d){const D=deck(W,how);d={D,w:Wreck.kit.work(function*(){const k=coarse?4:3.4,p=yield*Carriage.bake(D.W,D.H,0,0,deckArt(D),0,k,1.02),c=yield*Carriage.bake(D.cover[2],D.cover[3],0,0,coverArt(D.cover[2],D.cover[3]),0,k,1.04),b=yield*Carriage.bake(8,15,-4,-12,batArt(),0,6,1),G=D.K.go,l=yield*Carriage.bake(G.w+8,G.h+8,G.x-4,G.y-4,deckArt(D,'LEAVE'),0,k,1.02);return{p,c,b,l}})};decks.set(key,d)}return d};
// s has lit (how bright each lamp is, by name), down (the key held), text (lines), open (0 to 1, the cover coming away)
const drawDeck=(g,d,s)=>{const{D}=d,m=d.w.get();g.clearRect(-20,-20,D.W+40,D.H+60);Hard.shrink(g,m.p,0,0,D.W,D.H);const G=D.K.go,leave=()=>{if(!s.leave)return;g.save();g.beginPath();g.rect(G.x-1,G.y+5,G.w+2,G.h-4);g.clip();Hard.shrink(g,m.l,G.x-4,G.y-4,G.w+8,G.h+8);g.restore()};leave();
 for(const n of NAMES){const k=D.K[n],l=s.lit[n]||0,cx=k.x+k.w/2;const held=s.down[n]>0;if(held&&!(n in WAY)){g.save();g.beginPath();g.rect(k.x+1.4,k.y+7,k.w-2.8,k.h-8.4);g.clip();g.translate(0,1.1);Hard.shrink(g,m.p,0,0,D.W,D.H);if(n==='go')leave();g.translate(0,-1.1);g.fillStyle='#0a060e59';g.fillRect(k.x,k.y,k.w,k.h);g.restore()}
  if(n in WAY){const[ax,ay]=WAY[n],cy=k.y+6+(k.h-6)/2;g.save();g.translate(cx,cy);g.rotate(Math.atan2(ax,-ay));g.fillStyle='#05030799';g.beginPath();g.ellipse(1,held?-3:.6,3,held?6.4:3.4,0,0,TAU);g.fill();g.scale(.86,held?.74:.32);if(!held)g.translate(0,4);Hard.shrink(g,m.b,-4,-12,8,15);g.restore()}
  if(!l){g.fillStyle='#08050b8c';g.fillRect(k.x+1.4,k.y+7,k.w-2.8,k.h-8.4)}else{g.save();g.globalAlpha=l;Carriage.bulb(g,cx,k.y+3,1.5,1,'#ffb45a','#c8481c');Carriage.glow(g,cx,k.y+3,6,'#ff8a3a',.7*l);g.restore()}}
 if(s.open<1){const[x,y,w,h]=D.cover,e=s.open*s.open;g.save();g.translate(x,y+e*26);g.rotate(e*.12);g.globalAlpha=1-e;g.fillStyle='#04020666';g.fillRect(1.4,2.2,w,h);Hard.shrink(g,m.c,0,0,w,h);g.restore()}
 // Words in small lamps behind a dusty pane
 const[x,y,w,h]=D.win,c=Math.min(1,(w-6)/(Math.max(1,...s.text.map(t=>t.length))*6)),n=s.text.length,Y=y+(h-(n*7+(n-1)*3.4)*c)/2;s.text.forEach((t,i)=>{const P=[];word(P,t,0,0,c,1);const X=x+(w-(t.length*6-1)*c)/2;g.globalAlpha=.22;g.fillStyle='#ff7a2a';g.beginPath();for(let j=0;j<P.length;j+=3){const a=X+P[j]+c*.5,b=Y+i*10.4*c+P[j+1]+c*.5;g.moveTo(a+c,b);g.arc(a,b,c,0,TAU)}g.fill();g.globalAlpha=1;g.fillStyle='#ffc98a';g.beginPath();for(let j=0;j<P.length;j+=3){const a=X+P[j]+c*.5,b=Y+i*10.4*c+P[j+1]+c*.5;g.moveTo(a+c*.44,b);g.arc(a,b,c*.44,0,TAU)}g.fill()});
 const q=g.createLinearGradient(x,y,x+w*.5,y+h);q.addColorStop(0,'#ffe2b81a');q.addColorStop(.5,'#ffe2b806');q.addColorStop(1,'#00000000');g.globalAlpha=1;g.fillStyle=q;g.fillRect(x,y,w,h)};
// The wiring card, scorched across one corner. It says which wire goes to which terminal
const COLS=[['#a8463a',0],['#c08a35',1],['#4f7691',2],['#b9ad97',3],['#5f7a52',4]],TO=[2,4,0,5,1],HANG=[0,1,2,3,4],HOME=[[-46,2],[6,6],[22,-20],[64,10],[88,-8]];let paper=null;
const OLD={to:[...TO],hang:[...HANG],home:HOME.map(p=>[...p])},mixed=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// to is the terminal for each wire, hang the hole it comes out of, and home where its loose end lies. The last number on the card is half burnt,
// so what can still be read of it must never fit the terminal that is left over
const newDeal=()=>{let to,free;do{const a=mixed([0,1,2,3,4,5]);to=a.slice(0,5);free=a[5]}while(MARKS[to[4]][0]===MARKS[free][0]||to.every((t,i)=>t===TO[i]));const hang=mixed([0,1,2,3,4]);let home;do home=hang.map(k=>[Math.max(-56,Math.min(90,HOLE(k)[0]-14+Math.random()*38)),-22+Math.random()*32].map(Math.round));while(home.some((p,i)=>home.some((q,j)=>j<i&&Math.hypot(p[0]-q[0],p[1]-q[1])<20)));
 const off=Array(17).fill(0);for(const i of mixed([...Array(16).keys()]).slice(0,11))off[i+1]=(Math.random()<.5?-1:1)*(i<13&&Math.random()<.4?2:1);return{to,hang,home,off}};
const perm=(a,n,m)=>Array.isArray(a)&&a.length===n&&new Set(a).size===n&&a.every(v=>Number.isInteger(v)&&v>=0&&v<m),sound=d=>!!d&&perm(d.to,5,6)&&perm(d.hang,5,5)&&Array.isArray(d.home)&&d.home.length===5&&d.home.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))&&Array.isArray(d.off)&&d.off.length===17&&d.off.every(v=>Number.isInteger(v)&&Math.abs(v)<3)&&d.off.filter(Boolean).length===11;
const useDeal=d=>{d=sound(d)?d:{...OLD,off:OFF0};TO.splice(0,5,...d.to);HANG.splice(0,5,...d.hang);HOME.splice(0,5,...d.home);OFF.splice(0,17,...d.off);paper=null};
const cardPic=()=>{if(paper)return paper;const{fbm,stencil}=Wreck.kit,k=6,w=46,h=74,c=document.createElement('canvas');c.width=w*k;c.height=h*k;const q=c.getContext('2d'),d=q.createImageData(w*k,h*k),N=TO.map((t,i)=>i<4?MARKS[t]:MARKS[t][0]).map(stencil),hx=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),C=COLS.map(a=>hx(a[0]));
 for(let j=0,i=0;j<h*k;j++)for(let m=0;m<w*k;m++,i+=4){const x=m/k,y=j/k,f=fbm(x*.25,y*.25,4),g=fbm(x*1.4,y*1.4,3),edge=Math.min(x,y,w-x,h-y)-(g-.3)*1.6;if(edge<0)continue;let v=.78+f*.3,P=[196*v,176*v,136*v];const row=Math.floor((y-6)/13),t=(y-6)%13;
  if(row>=0&&row<5){const[,n]=COLS[row];if(x>5&&x<22&&t>3.5&&t<8.5){P=C[row].map(a=>a*(.75+g*.4));for(let b=0;b<n;b++)if(Math.abs(x-9-b*3.3)<.8)P=[30,24,22]}if(x>25&&x<41&&N[row]((x-(row===4?30.6:33))/7,(t-6)/7)>.5&&g<.74)P=[44,32,30]}
  // Something very hot once lay on its lower corner
  const b=Math.hypot(x-46,y-69)-9-(f-.5)*12;if(b<0&&b<-4)continue;const s=Math.max(0,Math.min(1,1-b/9));P=P.map((a,z)=>a*(1-s*[.86,.92,.95][z]));d.data.set([...P,255],i)}
 q.putImageData(d,0,0);return paper=c};
// A cloth covered wire, or the heavy lead. Woven, faded and fraying at the end
const along=(g,P)=>{g.beginPath();g.moveTo(P[0],P[1]);g.bezierCurveTo(...P.slice(2))};
const wire=(g,P,c,w,n=0,o={})=>{g.save();g.lineCap='round';g.globalAlpha=.55;g.strokeStyle='#050307';g.lineWidth=w*1.15;g.translate(-w*.5,w*.9);along(g,P);g.stroke();g.translate(w*.5,-w*.9);g.globalAlpha=1;g.strokeStyle='#120c10';g.lineWidth=w;along(g,P);g.stroke();g.strokeStyle=c;g.lineWidth=w*.82;along(g,P);g.stroke();
 g.globalAlpha=.34;g.strokeStyle='#0b070b';g.lineWidth=w*.8;g.lineCap='butt';g.setLineDash([w*.16,w*.34]);along(g,P);g.stroke();g.setLineDash([w*1.1,w*2.3,w*.5,w*3.7]);g.globalAlpha=.3;along(g,P);g.stroke();
 if(n){g.globalAlpha=.85;g.strokeStyle='#1c1517';g.setLineDash([]);const at=t=>{const u=1-t,a=u*u*u,b=3*u*u*t,d=3*u*t*t,e=t*t*t;return[a*P[0]+b*P[2]+d*P[4]+e*P[6],a*P[1]+b*P[3]+d*P[5]+e*P[7]]};g.lineWidth=w*.84;for(let i=0;i<n;i++){const t=.60+i*.075,p=at(t),q=at(t+.028);g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke()}}
 g.setLineDash([]);g.globalAlpha=.3;g.strokeStyle='#ffe2b8';g.lineWidth=w*.17;g.translate(w*.2,-w*.2);along(g,P);g.stroke();g.restore();
 if(o.lug){const[x,y]=[P[6],P[7]],a=Math.atan2(P[7]-P[5],P[6]-P[4]);g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#0a0608aa';g.beginPath();g.arc(-.8,1.6,4.4,0,TAU);g.fill();const q=g.createLinearGradient(0,-4,0,4);q.addColorStop(0,'#d9b26a');q.addColorStop(.5,'#8d6a34');q.addColorStop(1,'#3c2a18');g.fillStyle=q;g.fillRect(-7,-2.3,6,4.6);g.beginPath();g.arc(0,0,4.3,0,TAU);g.arc(0,0,1.7,0,TAU,true);g.fill();g.strokeStyle=c;g.lineWidth=.45;for(let i=-2;i<3;i++){g.beginPath();g.moveTo(-7,i*.7);g.lineTo(-9.4,i*1.5);g.stroke()}g.restore()}};
const pic=(g,k,x,y,a=0)=>{const m=work().get();g.save();g.translate(x,y);g.rotate(a);k==='p'?Hard.shrink(g,m.p,-115,-94,230,194):Hard.shrink(g,m.u,-12,-28,24,54);g.restore()};
const shade=new WeakMap(),dark=(c,k)=>{let o=shade.get(c);if(o?.k===k)return o.c;const e=document.createElement('canvas');e.width=c.width;e.height=c.height;const q=e.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='source-atop';q.fillStyle=`rgba(9,6,14,${k})`;q.fillRect(0,0,e.width,e.height);shade.set(c,{k,c:e});return e};
const cabinets=(g,k)=>{const m=work().get();Hard.shrink(g,dark(m.c,k),-95,-152,190,214)};

// ---------- The program ----------
// Written for this game, in the manner of the PDP-1's own assembler. Numbers are octal, a comma ends a label, and a slash begins a remark.
// rng is not an instruction the real machine had. It is wired to the five stones, as the lamps of the real one were once wired to loudspeakers
const B0=0o100,LINES=[
 ['go','law tun','begin at the top of the tune'],
 ['','dap get','put that in the next line'],
 ['get','lac .','pick up one row of stones'],
 ['','sza i','skip on if it is not empty'],
 ['','jmp go','an empty row, so start over'],
 ['','and all','keep the stones that may sing'],
 ['','rng','ring them'],
 ['','lac tem','how long to wait'],
 ['','dac cnt','put it where it can be counted'],
 ['wai','isp cnt','count up. skip on at nought'],
 ['','jmp wai','not there yet'],
 ['','idx get','move down one row'],
 ['','jmp get','and go round again'],
 ['all','37','which stones may sing'],
 ['tem','-31000','the wait between rows'],
 ['cnt','0','the count itself'],
 ['tun','tune','the tune, in sixteen rows']];
const MENDED=LINES.map(l=>l[1]);
const SYM={};LINES.forEach((l,i)=>{if(l[0])SYM[l[0]]=B0+i});
const OPS={law:0o700000,dap:0o260000,lac:0o200000,jmp:0o600000,and:0o020000,ior:0o040000,xor:0o060000,dac:0o240000,isp:0o460000,idx:0o440000},FIX={'sza i':0o650100,sza:0o640100,rng:0o720021,nop:0o760000,'lac .':0o200000};
const asm=v=>{if(v in FIX)return FIX[v];if(/^-?\d+$/.test(v)){const n=parseInt(v,8);return n<0?0o777777+n:n}const[o,a]=v.split(' '),[l,p]=a.split('+');return OPS[o]+SYM[l]+(p?parseInt(p,8):0)};
const oct=(n,w)=>n.toString(8).padStart(w,'0');
// Runs the program at the real machine's speed, five microseconds to a look at the core. ring(stones, when) is called for each rng
const cpu=ring=>{const M=new Int32Array(4096),c={M,ac:0,pc:B0,t:0,idle:0,load(src,tune){src.forEach((v,i)=>{M[B0+i]=v==='tune'?tune[0]:asm(v)});tune.forEach((v,i)=>{M[SYM.tun+i]=v});M[SYM.tun+tune.length]=0},
 // Changing one word leaves the rest as it stands, so it can be mended while it runs
 poke(i,v){M[B0+i]=asm(v)},start(t){c.pc=B0;c.ac=0;c.t=t},
 seen:0,run(to){let n=0;while(c.t<to&&n++<9000){if(c.pc>=B0&&c.pc<B0+17)c.seen|=1<<c.pc-B0;const w=M[c.pc],y=w&0o7777,op=w>>12&0o76;c.pc=c.pc+1&0o7777;let us=10;switch(op){
  case 0o02:c.ac&=M[y];break;case 0o04:c.ac|=M[y];break;case 0o06:c.ac^=M[y];break;case 0o20:c.ac=M[y];break;case 0o24:M[y]=c.ac;break;case 0o26:M[y]=M[y]&0o770000|c.ac&0o7777;break;
  case 0o44:case 0o46:{let v=M[y]+1;if(v>=0o777777)v=v-0o777777;M[y]=c.ac=v;if(op===0o46&&!(v&0o400000))c.pc=c.pc+1&0o7777;
   // The wait is this line and a jump back to it, thousands of times over. Going through it in strides comes to the same
   if(op===0o46&&v&0o400000&&M[c.pc]===(0o600000|c.pc-1&0o7777)){const left=0o777777-v,k=Math.max(0,Math.min(left-1,Math.floor((to-c.t)/15e-6)));M[y]+=k;c.t+=k*15e-6}break}
  case 0o60:c.pc=y;us=5;break;case 0o64:{let s=(w&0o100)&&c.ac===0;if(w&0o10000)s=!s;if(s)c.pc=c.pc+1&0o7777;us=5;break}
  case 0o70:c.ac=w&0o10000?0o777777-y:y;us=5;break;case 0o72:if((w&0o7777)===0o21)ring(c.ac&0o37,c.t);us=5;break;default:us=5}c.t+=us*1e-6}if(c.t<to)c.t=to}};return c};
const TUNE=[1,2,4,8,16,4,8,16,1,2,8,16,4,8,16,8];
// Where the seventeen lines stand on the glass
const LY=i=>-282+i*37,lineAt=y=>clamp(Math.round((y+266)/37),0,16);
const head=(P,H)=>H.forEach((t,i)=>word(P,t,-(t.length*6-1)*2.1,-412+i*50,4.2,1.15));
// Each line may stand some tab stops out of true. A true line is bright, and the faint uprights show where the columns belong
const TAB=64,OFF=[0,1,0,-1,2,0,-2,1,0,0,-1,2,1,0,-2,0,1],OFF0=[...OFF];
const listing=(off,sel,tune,gone=0,H=[])=>{const P=[];head(P,H);if(!gone)for(const x of[-328,-216,-102,148])for(let y=-296;y<350;y+=17)P.push(x,y,.25);MENDED.forEach((v,i)=>{if(i<gone)return;const on=i===sel,b=on?1.5:off[i]?.58:1,c=on?1.5:off[i]?.4:.62,l=LINES[i],x=-318+off[i]*TAB,y=LY(i);word(P,oct(B0+i,3),x,y,4.6,c);word(P,l[0]?l[0]+',':'',x+112,y,4.6,b);word(P,v==='tune'?'...':v,x+226,y,4.6,b);word(P,oct(v==='tune'?tune[0]:asm(v),6),x+476,y,4.6,c)});return P};
// The tune, sixteen rows of five stones, laid on its side so that it reads from left to right
const GX=i=>-372+i*49.6,GY=k=>196-k*92,grid=(tune,at,H=[])=>{const P=[];head(P,H);if(at)for(let a=0;a<4;a++)for(let j=6;j<13;j+=3)for(const q of[-1,1]){const u=(a&1?1:-1)*(25-(q<0?j:0)),v=(a&2?1:-1)*(25-(q>0?j:0));P.push(GX(at[0])+u,GY(at[1])+v,1.2)}
 for(let i=0;i<16;i++)for(let k=0;k<5;k++){const x=GX(i),y=GY(k);if(tune[i]>>k&1){P.push(x,y,1.6);for(let a=0;a<7;a++)P.push(x+Math.cos(a/7*TAU)*8,y+Math.sin(a/7*TAU)*8,1.3);for(let a=0;a<12;a++)P.push(x+Math.cos(a/12*TAU)*16,y+Math.sin(a/12*TAU)*16,1.1)}else P.push(x,y,i%4?.5:.95)}
 // A stone for each row, the largest at the foot
 for(let k=0;k<5;k++){const r=27-k*4;for(let a=0;a<16;a++){const t=a/16*TAU,z=1+.1*Math.sin(t*3+k*2);P.push(-444+Math.cos(t)*r*z,GY(k)+Math.sin(t)*r*.62*z,.9)}}
 for(let i=0;i<16;i+=4)for(let a=-4;a<5;a++)P.push(GX(i)-24.8,0+a*50,.28);return P};
const cellAt=(x,y)=>{const i=Math.round((x+372)/49.6),k=Math.round((196-y)/92);return i>=0&&i<16&&k>=0&&k<5?[i,k]:null};
// Samson's stars, for when it has been mended
const sky=ra=>{const P=[];(window.SAMSON||[]).forEach((L,m)=>{for(const[X,Y]of L){const x=-(((X-ra+4096)%8192+8192)%8192-4096);if(x*x+Y*Y<480*480)P.push(x,-Y,[1.9,1.2,.8,.45][m])}});return P};
return{newDeal,useDeal,sound,HANG,HOME,head,work,draw,deckWork,drawDeck,NAMES,wire,pic,cardPic,COLS,TO,TERM,HOLE,INLET,TAB,OFF,wipe,tube,cabinets,word,cpu,listing,grid,sky,lineAt,cellAt,GX,GY,LY,LINES,MENDED,TUNE,B0,asm,oct,GLASS,STONES:[146.83,220,293.66,392,493.88]}})();
