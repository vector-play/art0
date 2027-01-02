'use strict';
// The automatic jets that ART-0 clamps to the Wedge's transmitter, and the transmitter flying on them. Two packs, one on each side of the dish, each with its own bottle of gas
// and a pair of the same dented bells that ART-0 has, shut away until they are wanted. Drawn with the same tools as everything else that people made.
window.Auto=(()=>{
const TAU=Math.PI*2,R=58,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),soft=u=>{u=clamp(u,0,1);return u*u*(3-2*u)},hy=Math.hypot,ab=Math.abs;
const parts=function*(){const{fbm,stencil,jag}=Wreck.kit,{bake,inP,rc}=Carriage,T={},put=(o,z,a,k,e)=>{o[0]=z;o[1]=a;o[2]=k;o[3]=e;return true},chip=(x,y,e,w=1)=>e<w&&fbm(x*1.1,y*1.1,3)>.48+e*.14,K=matchMedia('(pointer:coarse)').matches?6:10;
 const add=function*(n,w,h,ox,oy,at,k=K,d=1.16){const c=yield*bake(w,h,ox,oy,at,0,k,d),m=document.createElement('canvas');m.width=c.width;m.height=c.height;const q=m.getContext('2d');q.drawImage(c,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='#0a0710b8';q.fillRect(0,0,m.width,m.height);T[n]={c,m,w,h,ox,oy}};
 // A pack. The rim of the dish is at 0,0 and the pack stands out from it. s is the side
 for(const s of[-1,1]){const N=stencil(s<0?'01':'02');yield*add('pack'+s,32,50,s<0?-24:-8,-31,(x,y,o)=>{const u=s*x;let e;
  // The jaw, forged, with a hook closed over the rim and a great pin through it
  {const r=hy(u-3.2,y);if(r<2.3){const h=1.5-Math.max(ab(u-3.2)*.866+ab(y)*.5,ab(y));return put(o,14+(h>0?1.1*Math.min(1,h/.3):0),1,h>0?1:0,2.3-r)}
   e=Math.min(u+6.2,8-u,(u<-1.5?5.6:3.7)-ab(y),(u+6.2+5.6-ab(y)-2.4)*.707);if(e>0){const slot=u>-4.6&&u<-2.6&&ab(y)<2.4;return put(o,slot?6:12-Math.max(0,1-e)*1.3+(u<-1.5?.8:0),slot?.5:.95,slot?6:e<.9||fbm(x*.5+9,y*.5,3)>.57?(fbm(x*.6,y*.6+4,3)>.50?4:1):(u+y*.9+40)%4.2<2.1?3:6,e)}}
  // The box at the foot, where the bells live, with a thin red stripe and a hatch
  if((e=inP([[3,7.5],[18,7.5],[19.2,9],[19.2,16.4],[18.4,17.4],[2.6,17.4],[1.8,16.4],[1.8,9]],u,y))>0){let z=9-Math.max(0,.9-e)*1.5,k=0,al=1;if(ab(y-15.1)<.55)k=fbm(x*.5,y*.5,3)<.62?2:1;const g=inP(rc(7.2,9.3,15.4,13.5),u,y);if(g>0)z+=g<.28?-.7:.35;if(ab(u-10.5)<.22&&y>15.7)z-=.8;
   for(const a of[3.6,17.4])for(const b of[9.2,12.2])if(hy(u-a,y-b)<.55)z+=.7;const lamp=hy(u-17.3,y-5.9);if(k===0&&chip(x,y+30*s,e,1.5)){k=fbm(x,y+4,3)>.5?4:1;al=.9}return put(o,z,al,k,e)}
  // Straps that hold the bottle
  for(const b of[-13.2,1.6])if((e=Math.min(.85-ab(y-b),7.1-ab(u-10.5)))>0)return put(o,8.2+Math.sqrt(Math.max(0,50-(u-10.5)**2))*.9+(ab(u-5.6)<.7?1:0),.9,fbm(x*.9+3,y,3)>.54?4:1,e);
  // The bottle of gas. Off-white once, one red band, dented where it has been dropped
  {const cy=clamp(y,-14.5,5),d=hy(u-10.5,y-cy),r=6.3;if(d<r){e=r-d;let z=7+Math.sqrt(r*r-d*d)*.92-1.5*Math.exp(-(((u-13)/1.8)**2+((y+11.2+s)/1.9)**2)),k=0,al=1;if(ab(y+16.6)<.8)k=fbm(x*.4,y*.7,3)<.60?2:1;const m=N((x-s*10.4)/5.4,(y+5.8)/5.4),say=ab(y+5.8)<4.6&&ab(u-10.5)<5.4;if(m>.5&&fbm(x*.9,y*.9+8,3)<.66){k=6;al=1.6}
    if(k===0&&(fbm(x*.34+s*9,y*.20,4)>(say?.69:.585)||chip(x,y+60,e,1.6))){k=fbm(x*.5,y*.5,3)>.47?4:1;al=.9}return put(o,z,al,k,e)}}
  // The valve on its head, a hand wheel, and the pipe that runs down to the box
  if((e=Math.min(1.5-ab(u-10.5),y+24.4,-20.4-y))>0)return put(o,9+Math.sqrt(Math.max(0,2.25-(u-10.5)**2)),.95,fbm(x,y,3)>.56?4:1,e);
  if((e=Math.min(3.6-ab(u-10.5),.8-ab(y+25.3)))>0)return put(o,10-ab(u-10.5)*.25+(ab((u+40)%1.5-.75)<.25?-.5:0),1,2,e);
  {const px=u<17?Math.min(.75-ab(y+22.2),u-11,18-u):.75-ab(u-17.7);if(px>0&&y<9&&y>-23)return put(o,5+Math.sqrt(px)*1.3+(ab((y+50)%5.5-2.7)<.5?.5:0),.95,fbm(x*.6,y*.3,3)>.50?4:1,px)}
  // A bracket between the jaw and the box
  if((e=.9-ab((u-2.2)*.95-(y-3)*.12))>0&&y>2&&y<9)return put(o,7,.8,fbm(x,y,2)>.5?4:1,e);return false})}
 // The transmitter itself, hung under the dish. Grey, like the ship it came out of, with eight lamps
 {const BN=stencil('WEDGE');yield*add('box',46,34,-23,-17,(x,y,o)=>{let e=inP([[-19,-10],[-16,-13],[16,-13],[19,-10],[19,9],[16,12],[-16,12],[-19,9]],x,y);if(e>0){let z=12-Math.max(0,1.2-e)*1.5,k=0,al=.66;if(y>-9.2&&y<-4.2&&ab(x)<14.5){z-=1.2;k=6;al=1.2}if(ab(y-9.1)<.55){k=fbm(x*.4,y*.4,3)<.62?2:1;al=1}const m=BN(x/5,(y-2.2)/5);if(m>.5){k=6;al=1.6}for(const a of[-17,17])for(const b of[-9.3,0,8.2])if(hy(x-a,y-b)<.75)z+=.8;if(ab(x)>18.2)z-=.6;
   if(k===0&&(chip(x,y,e,2.2)||fbm(x*.22+5,y*.3,4)>.58)){k=fbm(x*.6,y*.6,3)>.46?4:1;al=.9}return put(o,z,al,k,e)}
   // Torn leads, and two lugs where it hangs from the beam
   if(ab(ab(x)-10)<1.6&&y<-12&&y>-16.5)return put(o,8,.9,1,1.6-ab(ab(x)-10));for(const[a,b]of[[-12,1.2],[3,-1.5],[9,.8]])if((e=.62-ab(x-a-Math.sin((y-12)*.5)*b))>0&&y>11&&y<15.2+ab(b))return put(o,4,.6,6,e);return false})}
 return T};
let job=null;const ready=()=>job??=Wreck.kit.work(parts),warm=()=>{Carriage.now();ready().warm()},all=()=>ready().get();
const put=(g,n,lit=1)=>{const t=all()[n],A=g.globalAlpha,S=c=>Hard.shrink(g,c,t.ox,t.oy,t.w,t.h);if(lit>=.99)return S(t.c);S(t.m);if(lit>.01){g.globalAlpha=A*lit;S(t.c);g.globalAlpha=A}};
// Where the mouths are when the bells are out, measured from the middle of the dish's rim, and how far each leans
const MOUTH=[];for(const s of[-1,1])for(const i of s<0?[0,1]:[0,1])MOUTH.push([s*R+s*10.5+(i?6.4:-6.4),29.6,i?.1:-.1]);
// One pack, its rim clamp at 0,0. out runs from 0, shut, to 1. The plates drop first, then the bells run down and stop with a knock
const pack=(g,s,o)=>{const{out=0,lit=1,t=0,lamp=1}=o,P=Carriage.parts(),c=(a,b)=>clamp((out-a)/(b-a),0,1);
 if(P&&out>.14){const u=c(.18,.95),q=(1-soft(u)-.05*Math.sin(clamp((u-.72)/.28,0,1)*Math.PI))*17;g.save();g.beginPath();g.rect(s*10.5-14,17,28,24);g.clip();g.translate(s*10.5,17-q);g.scale(1.2,1.2);g.translate(-1.1,25);g.beginPath();g.rect(-16,-28,34,24);g.clip();Hard.shrink(g,P.jets,-65,-33,130,24);if(lit<1){g.globalCompositeOperation='source-atop'}g.restore();
  // The box throws its shadow on them
  g.save();const k=g.createLinearGradient(0,17,0,22);k.addColorStop(0,'#05030490');k.addColorStop(1,'#05030400');g.fillStyle=k;g.fillRect(s*10.5-8,17,16,5);g.restore()}
 if(P)for(const[h,d]of[[2.4,1],[18.6,-1]]){const u=c(0,.42);g.save();g.translate(s*h,17.3);g.scale(s*d*.56,.8);g.rotate((soft(u)+.06*Math.sin(c(.3,.8)*TAU)*(1-c(.3,.8)))*1.75);Hard.shrink(g,P.door,-2,-2.5,14,5);g.restore()}
 put(g,'pack'+s,lit);const b=lamp&&Math.sin(t*5+(s>0?.9:0))>.1;Carriage.bulb(g,s*16.8,10.6,1.35,b,'#ff8a60');if(b)Carriage.glow(g,s*16.8,10.6,13,'#ff5a40',.8)};
const lamps=(g,y,n)=>{for(let i=0;i<8;i++){const x=-12.2+i*3.5,on=(n+7)%8===i;g.fillStyle=on?'#ffdca0':'#4a2214';g.fillRect(x-1,y-1.2,2,2.4);if(on)Carriage.glow(g,x,y,11,'#ffb060',.9)}};
// Cold gas from the four bells. k is how hard they blow
const plume=(g,t,k)=>{if(k<.02)return;MOUTH.forEach(([x,y,d],n)=>{for(let i=0;i<10;i++){const u=(i/10+t*2.5+n*.31)%1,L=u*(26+44*k),w=Math.sin(t*31+i*2.1+n)*u*3;Carriage.puff(g,i+n,x+Math.sin(d)*L+Math.cos(d)*w,y+1+L-Math.sin(d)*w,3+u*8.5,5+u*10,u<.45?'#ffffff':'#dfe9ee',.8*k*(1-u)**.8*Math.min(1,u*9+.25),-d)}})};
// The whole thing in the air. x and y are the middle of the rim. o has tilt, t, n (the note of its tune), out (0 to 1), blow (0 to 1) and lit (0 to 1)
const fly=(g,o)=>{const{x,y,tilt=0,t=0,n=0,out=1,blow=1,lit=1}=o;g.save();g.translate(x,y);g.rotate(tilt);plume(g,t,blow*clamp(out*4-3,0,1));
 Wreck.dish(g,{x:0,y:9,r:R,ang:-Math.PI/2,tip:1.02,light:[.56,-.54,.62],lit:Math.round(clamp(.22+lit*.72,0,1)*24)/24,dust:1,still:1,px:matchMedia('(pointer:coarse)').matches?2:3.2});
 if(o.seen)Carriage.glow(g,8,4,62,'#bcd2ff',.34*o.seen);
 for(const s of[-1,1])Carriage.rope(g,s*10.4,27,s*(R+5),11,1.1);g.save();g.translate(0,41);put(g,'box',lit);lamps(g,-6.7,n);g.restore();
 for(const[i,s]of[-1,1].entries()){const u=(o.k||[1,1])[i];if(u<=0)continue;const q=1-soft(u/.8);g.save();g.globalAlpha*=clamp(u*4,0,1);g.translate(s*(R+q*26),-q*12);g.rotate(s*q*.25);pack(g,s,{out,lit,t,lamp:u>=1});g.restore()}g.restore()};
// The drone's light, turned to fall on whatever follows it. Draw it before the transmitter, and the drone itself after
const beam=(g,x,y,tx,ty,a=1)=>{const A=Math.atan2(ty-y,tx-x)-Math.PI/2,L=hy(tx-x,ty-y);g.save();g.translate(x,y);g.rotate(A);g.globalAlpha*=a;const k=clamp(L/190,.55,1.3);g.scale(k*1.25,k);Carriage.downlight(g,3);g.restore()};
// The packs on the dish while it still lies in the wreck. k holds how far each is fitted, left then right, from 0 to 1, and out opens the bells
const RIM=[[1119.5,132.5],[1234.5,120]],fit=(g,o)=>{const{t=0,k=[1,1],out=0,lit=1}=o;[-1,1].forEach((s,i)=>{const u=k[i];if(u<=0)return;const[x,y]=RIM[i],q=1-soft(u/.8),j=u>.8?Math.sin((u-.8)/.2*Math.PI)*-1.2:0;g.save();g.globalAlpha*=clamp(u*4,0,1);g.translate(x+s*(q*26+j),y-q*12);g.rotate(-.109+s*q*.25);
  const r=g.createRadialGradient(s*7,3,4,s*7,3,27);r.addColorStop(0,'#020103c0');r.addColorStop(1,'#02010300');g.save();g.translate(-4,4);g.scale(1,1.15);g.fillStyle=r;g.fillRect(-40,-30,80,60);g.restore();pack(g,s,{out,lit,t,lamp:u>=1});g.restore()})};
return{fly,fit,beam,pack,warm,all,MOUTH,RIM,R}})();
