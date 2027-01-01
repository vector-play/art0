'use strict';
// Two volcanoes on the horizon. Gabbro is slowing Tor down, the drag heats the ground, and now and then it comes out here.
// This file keeps the time of each eruption and draws it. Where the lava lands is the game's business.
window.Volcano=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const rnd=(s=>()=>{s=s*16807%2147483647;return s/2147483647})(977);
// Each mountain is a real height field, worn by water, that is lit once by a low sun and kept as a picture. x is where it stands, w half its width at the foot, h its height, m the crater
const D=1.25,PX=1.7,TILT=.13,hash=(x,y)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
const noise=(x,y,p)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,k=y-j,u=f*f*(3-2*f),v=k*k*(3-2*k),q=p?n=>((n%p)+p)%p:n=>n,a=hash(q(i),j),b=hash(q(i+1),j),c=hash(q(i),j+1),d=hash(q(i+1),j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
const fbm=(x,y,n)=>{let s=0,a=.5;for(let i=0;i<n;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03+9.2;a*=.5}return s};
const mountain=(x,w,h,m,seed)=>{
 const ridge=v=>1-Math.abs(v*2-1),rise=(X,Y)=>{
  const wx=(fbm(X*.012+seed,Y*.012,3)-.44)*46,wy=(fbm(X*.012+seed+40,Y*.012+7,3)-.44)*46,px=X+wx*.55,py=Y+wy*.55,th=Math.atan2(py,px),r=Math.hypot(px,py),lop=1+.13*Math.cos(th-2.7)+.07*Math.cos(2*th+seed),t=clamp(r/(w*lop),0,1.2);
  // Steep and loose near the top, long and shallow at the foot
  let z=h*1.16*(Math.exp(-2.55*t)-.078)/.922*(1+.05*(1-t));if(t>.8)z-=(t-.8)*h*.06;
  // An older, broken mountain on one shoulder, and a small cone low on the other side
  const ox=X+w*.27,oy=Y+w*.10,o=Math.hypot(ox*.9,oy)/(w*.66);z=Math.max(z,h*.80*(Math.exp(-2.7*o)-.07)/.93-(o<.13?(.13-o)*h*1.3:0));
  const c=Math.hypot(X-w*.47,Y-w*.14)/(w*.13);if(c<1)z+=h*.085*(c<.25?.72+c:1-c)*(1.1);
  // Water has cut it into ribs that fork as they go down
  const a=th/TAU,cutIn=ease((t-.05)/.16)*(1-ease((t-.62)/.5));let g=ridge(noise(a*17+seed+t*1.6,t*2.2,0))*.6+ridge(noise(a*37+seed*3-t*2.1,t*5,0))*.28+ridge(noise(a*83+seed*5,t*9,0))*.15;z+=(g-.62)*h*.135*cutIn;
  z+=(fbm(X*.03+seed*2,Y*.03,5)-.48)*h*.075*(.35+t)+(fbm(X*.11,Y*.11+seed,3)-.44)*h*.022;
  // The crater. Its rim is uneven and one side has slumped away towards us
  const R=m*(1+.18*Math.sin(th*3+seed)),rim=h*(.965+.10*(noise(Math.cos(th)*1.4+9,Math.sin(th)*1.4+seed)-.5)+.03*(noise(th*7+3,seed*2)-.5)-.15*Math.exp(-Math.pow((((th-1.15+Math.PI*3)%TAU)-Math.PI)/.42,2)));if(r<R*1.9)z=Math.min(z,rim-Math.max(0,1-r/R)*m*.95);
  return z};
 const W=w*1.5,y0=-w*.5,y1=w*1.25,nx=Math.ceil(W*2/D),ny=Math.ceil((y1-y0)/D),Z=new Float32Array(nx*ny);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)Z[j*nx+i]=rise(-W+i*D,y0+j*D);
 const at=(X,Y)=>{const u=clamp((X+W)/D,0,nx-1.01),v=clamp((Y-y0)/D,0,ny-1.01),i=u|0,j=v|0,f=u-i,k=v-j,o=j*nx+i;return(Z[o]*(1-f)+Z[o+1]*f)*(1-k)+(Z[o+nx]*(1-f)+Z[o+nx+1]*f)*k};
 const cw=Math.ceil(W*2*PX),up=h*1.12,ch=Math.ceil((up+30)*PX),mk=()=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const q=c.getContext('2d');return{c,q,d:q.createImageData(cw,ch)}},body=mk(),sun=mk();
 // From the front backwards, each column fills upwards. Front slopes hide what lies behind
 const top=new Int16Array(cw).fill(ch);for(let j=ny-2;j>0;j--){const Y=y0+j*D;for(let c=0;c<cw;c++){const X=-W+c/PX,z=at(X,Y),sy=Math.round((up-z+(Y-0)*TILT-w*TILT*.55)*PX);if(sy>=top[c]||sy<0)continue;
   const e=1.5,dx=(at(X+e,Y)-at(X-e,Y))/(2*e),dy=(at(X,Y+e)-at(X,Y-e))/(2*e),l=Math.hypot(dx,dy,1),L=Math.max(0,(-dx*.80-dy*.34+.34)/l),sky=(1/l)*.6+.4*Math.max(0,(dx*.5-dy*.3+.5)/l);
   // Old flows are darker and smoother, and ash lies pale on the gentler ground near the top
   const th=Math.atan2(Y,X),r=Math.hypot(X,Y)/w,old=ease((noise(th*4.2+seed,r*1.3)-.56)*7)*ease((.8-r)*4),al=(.74+.5*fbm(X*.05+3,Y*.05,4))*(1-.42*old),low=clamp(z/h,0,1);
   const A=255,b=[20+30*sky*al,14+20*sky*al,26+30*sky*al],li=clamp(Math.pow(L,1.25)*al*1.15,0,1);for(let y=Math.max(0,sy);y<top[c];y++){const o=(y*cw+c)*4;body.d.data.set([b[0],b[1],b[2],A],o);sun.d.data.set([236,158,112,li*215],o)}top[c]=sy}}
 // The foot runs out into the ground instead of ending
 for(const k of[body,sun])k.q.putImageData(k.d,0,0);const mist=body.q;mist.globalCompositeOperation='source-atop';let q=mist.createLinearGradient(0,0,0,ch);q.addColorStop(0,'rgba(58,36,48,.10)');q.addColorStop(.55,'rgba(62,38,48,.34)');q.addColorStop(1,'rgba(66,40,46,.78)');mist.fillStyle=q;mist.fillRect(0,0,cw,ch);
 const fade=sun.q;fade.globalCompositeOperation='destination-out';q=fade.createLinearGradient(0,0,0,ch);q.addColorStop(0,'rgba(0,0,0,.18)');q.addColorStop(.6,'rgba(0,0,0,.45)');q.addColorStop(1,'rgba(0,0,0,.92)');fade.fillStyle=q;fade.fillRect(0,0,cw,ch);
 // Lava finds its own way down from the slumped side of the rim
 const flows=[],sc=(X,Y)=>[X,-(at(X,Y)-Y*TILT+w*TILT*.55)];let a0=1.1,lo=1e9;for(let a=.55;a<1.75;a+=.05){const z=at(Math.cos(a)*m*1.25,Math.sin(a)*m*1.25);if(z<lo){lo=z;a0=a}}
 let r0=m,hi=-1e9;for(let r=m*.9;r<m*3;r+=1){const z=at(Math.cos(a0)*r,Math.sin(a0)*r);if(z>hi){hi=z;r0=r+2}}
 const run=(X,Y,vx,vy,n)=>{const P=[];for(let i=0;i<n;i++){const e=6,gx=at(X-e,Y)-at(X+e,Y),gy=at(X,Y-e)-at(X,Y+e);let l=Math.hypot(gx,gy)||1;const ra=Math.hypot(X,Y)||1;vx=vx*.8+(gx/l*.5+X/ra*.9)*.2;vy=vy*.8+(gy/l*.5+Y/ra*.9)*.2;l=Math.hypot(vx,vy)||1;X+=vx/l*1.6;Y+=vy/l*1.6;if(i%2===0)P.push([...sc(X,Y),X,Y])}return P};
 const M=run(Math.cos(a0)*r0,Math.sin(a0)*r0,Math.cos(a0),Math.sin(a0),125);flows.push(M);{const f=M[22],l=Math.hypot(f[2],f[3]);flows.push(run(f[2],f[3],f[2]/l-.5,f[3]/l+.3,85))}
 // The air between, as a veil the shape of the mountain, thickest at its foot
 const veil=mk();veil.q.drawImage(body.c,0,0);veil.q.globalCompositeOperation='source-in';q=veil.q.createLinearGradient(0,0,0,ch);q.addColorStop(0,'rgba(92,72,96,.62)');q.addColorStop(1,'rgba(104,78,92,1)');veil.q.fillStyle=q;veil.q.fillRect(0,0,cw,ch);
 // Its skirts thin out to nothing at both sides, so the picture has no edge
 for(const{q:e}of[body,sun,veil]){e.globalCompositeOperation='destination-in';const f=e.createLinearGradient(0,0,cw,0);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(.2,'#000');f.addColorStop(.76,'#000');f.addColorStop(.97,'rgba(0,0,0,0)');e.fillStyle=f;e.fillRect(0,0,cw,ch)}
 return{veil:veil.c,body:body.c,sun:sun.c,W,up,flows,mouth:M[0][1],lip:M[0][0]}};
const cone=(x,w,h,m,seed)=>({x,w,h,m,seed,t:-1,hot:0,pic:null});
const V=[cone(430,360,186,15,3.7),cone(-640,270,112,11,8.3)];let wait=32,now=null;
const SWELL=6,END=19;
const spark=Array.from({length:22},()=>[rnd(),rnd(),rnd(),.6+rnd()*.8]),ash=Array.from({length:46},()=>[rnd(),rnd(),rnd()]);
const heat=v=>v.t<0?0:v.t<SWELL?ease(v.t/SWELL)*.45:v.t<END-5?.45+.55*ease((v.t-SWELL)/1.2):ease((END-v.t)/5);
// Tells the game when one wakes and when its lava leaves the crater
const step=(dt,tell,one)=>{for(const v of V)v.hot=Math.max(0,v.hot-dt/70);if(now){const a=now.t;now.t+=dt;if(a<SWELL&&now.t>=SWELL)tell('burst',now);if(a<SWELL+2.2&&now.t>=SWELL+2.2)tell('throw',now);now.hot=Math.max(now.hot,heat(now));if(now.t>=END){now.t=-1;now=null;wait=one==null?95+Math.random()*110:45+Math.random()*30}}else if((wait-=dt)<0)wake(tell,one)};
const wake=(tell,i)=>{if(now)return;now=V[i??(Math.random()<.68?0:1)];now.t=0;tell?.('wake',now)};
const mix=(a,b,t)=>`rgb(${a.map((v,i)=>v+(b[i]-v)*t|0).join()})`;
// one picks out a single volcano, as the title page does. g is the page, already moved so that the horizon is y 0 and one unit is one pixel at the far plain
// Low hills that it stands behind, on the title page
const hills=(g,x,w,far)=>{for(const[H,s,c]of[[15,5.1,'66,48,66'],[9,8.7,'52,37,50']]){g.fillStyle=`rgb(${c})`;g.beginPath();g.moveTo(x-w*2,20);for(let X=-w*2;X<=w*7;X+=5)g.lineTo(x+X,5-H*(.35+1.5*fbm(X*.011+s,s,4))*(1-ease((X/w-1)/5.5)));g.lineTo(x+w*7,20);g.fill()}};
const draw=(g,t,S,one)=>{for(const v of one==null?V:[V[one]]){const{x,w,h,m}=v,k=heat(v),p=v.pic??=mountain(x,w,h,m,v.seed),top=p.mouth,d=S.dusk*.55+S.day*.45;
 const puff=(X,Y,r,c,a)=>{const q=g.createRadialGradient(X,Y,0,X,Y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.5,`rgba(${c},${a*.45})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(X-r,Y-r,r*2,r*2)};
 if(k>0){g.save();g.globalCompositeOperation='lighter';puff(x,top,h*(.4+k*.3),'150,40,24',.26*k);g.restore()}
 // A thread of steam at all times. Ash when it is awake, a thin leaning column that catches the glow only at its foot
 {const out=v.t>SWELL?v.t-SWELL:-1,gas=(u,a)=>{const q=Math.pow(u,1.5);return[x+p.lip*.5+q*h*1.05+Math.sin(u*9+a*6-t*.25)*(2+u*10)+(a-.5)*(5+u*34),top-2-Math.pow(u,.8)*h*.95+(a*7%1-.5)*(4+u*24)]};
  for(const[i,[a,b]]of ash.entries()){if(i<14){const u=(a+t*.018)%1,[X,Y]=gas(u*.5,b);puff(X,Y,4+u*17,'116,88,98',.085*ease(u*7)*(1-u)*(.5+d))}
   if(out>=0){const n=out*.065*(.75+b*.4)-a*.8;if(n<0||n>1)continue;const[X,Y]=gas(n,b),lit=Math.pow(1-n,5)*k;puff(X,Y,6+n*44,`${50+120*lit|0},${37+34*lit|0},${47-8*lit|0}`,.36*Math.pow(1-n,1.2)*ease(n*12))}}}
 const at=[x-p.W,-p.up,p.W*2,p.up+30];Hard.shrink(g,p.body,...at);g.save();g.globalAlpha*=clamp(.12+d*.95,0,1);Hard.shrink(g,p.sun,...at);g.globalAlpha=(S.far??.3);Hard.shrink(g,p.veil,...at);g.restore();if(one!=null)hills(g,x,w,S.far??.3);
 // Lava comes down in threads. Each one cools from its front backwards, through dull red to black
 if(v.hot>.02){g.save();g.lineCap='round';g.lineJoin='round';const run=v.t>SWELL?ease((v.t-SWELL)/11):v.t>=0?0:1;for(const[n,P]of p.flows.entries()){const N=Math.floor(P.length*(n?clamp(run*1.6-.5,0,1):run));for(let i=1;i<N;i++){const u=i/P.length,T=clamp(v.hot*1.15-u*.62-(1-run)*0+.12*Math.sin(i*.83+n*2)*Math.sin(i*.31),0,1);g.lineWidth=(n?1.1:1.7)*(1-u*.45)*(.8+.3*Math.sin(i*1.7+n));g.strokeStyle=T>.03?`rgba(${70+165*T|0},${14+88*T*T*T|0},${14+22*T*T*T|0},${Math.min(.95,.3+T)})`:'rgba(14,9,13,.5)';g.beginPath();g.moveTo(x+P[i-1][0],P[i-1][1]);g.lineTo(x+P[i][0],P[i][1]);g.stroke();
   if(i%5===0&&T>.25){g.globalCompositeOperation='lighter';puff(x+P[i][0],P[i][1],8,'150,34,16',.10*T);g.globalCompositeOperation='source-over'}}}g.restore()}
 if(k>0||v.hot>.05){g.save();g.globalCompositeOperation='lighter';const K=Math.max(k,v.hot*.3)*(.92+.08*Math.sin(t*5.1)*Math.sin(t*3.3));g.save();g.translate(x+p.lip,top);g.scale(1,.55);puff(0,0,m*1.1,'214,74,30',.7*K);g.restore();
  if(v.t>SWELL){const e=v.t-SWELL,on=ease((END-3-v.t)/3);for(const[a,b,c,z]of spark){const T=1.1+c*.6,n=e/T+a,u=(n%1)*T;if(n<1&&e<a*.6||on<b*.6)continue;const X=x+p.lip+(b-.5)*18*u,Y=top-(20+c*24)*u+21*u*u,o=1-u/T;g.fillStyle=`rgba(${130+90*o|0},${34+62*o|0},24,${.75*o})`;g.fillRect(X,Y,.9*z,.9*z)}
   // What it throws at the plain goes up much higher than the rest
   const n=e-2.2;if(one==null&&n>0&&n<1.7)for(let i=0;i<3;i++){const X=x-(20+i*26)*n,Y=top-(250-i*40)*n+46*n*n;puff(X,Y,5,'226,104,48',.9*(1-n/1.7))}}g.restore()}}};
return{step,draw,wake,get awake(){return now&&{k:heat(now),t:now.t,i:V.indexOf(now)}},heat:()=>now?heat(now):0,reset(n=32){for(const v of V){v.t=-1;v.hot=0}now=null;wait=n}}})();
