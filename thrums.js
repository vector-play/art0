'use strict';
// The thrums, a second design. A tapering mop of soft hair in two tiers with a tip that curls over, two feathered feelers, small eyes under the fringe and two broad paws.
window.Thrums=(()=>{
const TAU=Math.PI*2,rng=s=>()=>{s=s*16807%2147483647;return s/2147483647},clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,ease=t=>(t=clamp(t,0,1),t*t*(3-2*t));
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],SUN=unit([.6,.68,.42]),VIO=unit([-.85,.25,.3]),HALF=unit([SUN[0],SUN[1],SUN[2]+1]);
// Pale, sand, russet, dark brown, grey-brown and a lichen grey. Each is near in colour to the ones beside it, and the second of each pair is the band at the hem
const COATS=[[[.50,.46,.39],[.30,.22,.21]],[[.39,.31,.19],[.21,.13,.16]],[[.335,.205,.135],[.19,.11,.125]],[[.19,.135,.10],[.11,.075,.095]],[[.29,.25,.215],[.17,.125,.14]],[[.27,.29,.21],[.17,.13,.14]]];
const W=52,H=44,OX=26,OY=40;
const noise=(x,y,z)=>Math.sin(x*.8+Math.sin(y*.5+z)*1.4)*.5+Math.sin(z*1.3-x*.6+y*.2)*.5;
const B=[{c:[0,7.5,0],r:[8.8,6.6,7.6],h:4.6,n:9500},{c:[.2,12.6,0],r:[7.9,6.2,6.8],h:4.3,n:8200},{c:[-.3,17.6,0],r:[6,5.2,5.2],h:3.8,n:5200},{c:[-2,22.4,0],r:[3.5,3.5,3.2],h:3,n:2200},{c:[-5.2,25.6,0],r:[1.7,1.5,1.6],h:2.6,n:900}];
const draw=function*(g,o){const D=o.dense||1,wide=D<1?1.45:1;const q=rng(o.seed*6151+29),[coat,band]=COATS[o.seed%6],S=o.k,X=x=>(OX+x)*S,Y=y=>(OY-y)*S;
 const col=(c,l)=>{const t=[0,1,2].map(i=>{const v=c[i]*l[i];return 255*clamp(v/(v*.55+.75)*1.2,0,1)});return`rgb(${t[0]|0},${t[1]|0},${t[2]|0})`};
 const line=(P,c,w)=>{g.strokeStyle=c;g.lineWidth=Math.max(.35,w*S);g.beginPath();P.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.stroke()};g.lineCap='round';
 g.fillStyle='#17120f';for(const e of B){g.beginPath();g.ellipse(X(e.c[0]),Y(e.c[1]),e.r[0]*S*.95,e.r[1]*S*.95,0,0,TAU);g.fill()}
 const L=[];for(const e of B)for(let i=0;i<e.n*D;i++){if(i%500===499)yield;const u=q()*2-1,t=q()*TAU,w=Math.sqrt(1-u*u),s=[w*Math.cos(t),u,w*Math.sin(t)];if(s[2]<-.35)continue;const p=[0,1,2].map(i=>e.c[i]+s[i]*e.r[i]);
  if(B.some(f=>f!==e&&((p[0]-f.c[0])/f.r[0])**2+((p[1]-f.c[1])/f.r[1])**2+((p[2]-f.c[2])/f.r[2])**2<.9))continue;const nn=unit([0,1,2].map(i=>s[i]/e.r[i])),cl=noise(p[0],p[1],p[2]),f=o.fright?1:0;
  const d=unit([nn[0]*(.5+f*.5)+cl*.22+(q()-.5)*.22,nn[1]*.3-.55+f*.75+(q()-.5)*.2,nn[2]*.5+(q()-.5)*.22]),len=e.h*(.6+.5*q()+.15*cl);
  const dif=clamp(dot(nn,SUN)*.68+.32,0,1),th=dot(d,HALF),sp=Math.pow(Math.max(0,1-th*th),16)*clamp(dot(nn,SUN)+.25,0,1),vi=clamp(dot(nn,VIO)*.8+.15,0,1),low=clamp((p[1]+2)/9,.3,1),sky=.17+.15*clamp(nn[1]*.5+.5,0,1);
  // A plum band at the hem of each tier
  const m=clamp(ease(1-Math.abs(p[1]-9.5)/2.2)+ease(1-Math.abs(p[1]-17)/1.7)+ease((p[1]-23.5)/2)-q()*.4,0,1),tn=.7+.5*q()+.15*cl,c=[0,1,2].map(i=>mix(coat[i],band[i],m)*tn),li=[0,1,2].map(i=>([1.45,1.04,.70][i]*dif+[.40,.33,.80][i]*vi*.75+[.95,.80,1.05][i]*sky)*low);
  L.push({z:p[2]+nn[2]*.8+p[1]*.16,p,d,len,a:col(c.map(v=>v*.36),li),b:col(c,li),t:col(c.map((v,i)=>v*1.25+sp*[.28,.22,.15][i]),li.map(v=>v*1.08+sp*.5)),w:(.12+.09*q())*wide})}
 L.sort((a,b)=>a.z-b.z);let nth=0;for(const h of L){if(++nth%350===0)yield;const P=[],x=h.p.slice(),d=h.d.slice();for(let i=0;i<=5;i++){P.push([x[0],Math.max(.12,x[1])]);for(let k=0;k<3;k++)x[k]+=d[k]*h.len/5;d[1]-=o.fright?.04:.16}line(P.slice(0,3),h.a,h.w*1.15);line(P.slice(1,5),h.b,h.w*.9);line(P.slice(3),h.t,h.w*.55)}
 // Paws
 for(const[x,l]of[[-1.5+(o.step?1:0),1],[4.6-(o.step?1:0),1.2]]){const a=g.createLinearGradient(X(x-2),0,X(x+2.4),0);a.addColorStop(0,'#1d1615');a.addColorStop(1,'#77604f');g.fillStyle=a;g.beginPath();g.ellipse(X(x),Y(.9),2.3*S,1.1*S,0,Math.PI,TAU);g.lineTo(X(x+2.3),Y(.1));g.lineTo(X(x-2.3),Y(.1));g.fill();for(const t of[-.7,.5])line([[x+t,1.2],[x+t+.15,.15]],'#1a1312',.2)}
 // Eyes, set deep, with the fringe falling over them
 for(const[x,r]of[[.7,1.05],[4.3,.9]]){const y=14.2,R=r*1.15*(o.fright?1.2:1);let e=g.createRadialGradient(X(x),Y(y),0,X(x),Y(y),R*1.9*S);e.addColorStop(0,'#0c080a');e.addColorStop(.55,'#0c080aee');e.addColorStop(1,'#0c080a00');g.fillStyle=e;g.fillRect(X(x-3),Y(y+3),6*S,6*S);e=g.createRadialGradient(X(x),Y(y-R*.5),0,X(x),Y(y),R*S);e.addColorStop(0,'#8a5a24');e.addColorStop(.6,'#2c1a10');e.addColorStop(1,'#070405');g.fillStyle=e;g.beginPath();g.arc(X(x),Y(y),R*S,0,TAU);g.fill();g.fillStyle='#f3e2c6';g.beginPath();g.arc(X(x+R*.35),Y(y+R*.35),R*.18*S,0,TAU);g.fill()}
 for(let i=0;i<420;i++){const x=-2.2+(q()+q())*4.7,y=16.9+q()*2.6-Math.abs(x-2.5)*.15,l=.8+q()*1.1,v=.65+.6*q(),li=.5+.07*x;line([[x,y],[x+.25,y-l*.6],[x+.2+(q()-.5)*.6,y-l]],col(coat.map(c=>c*v),[1.6*li,1.15*li,.8*li+.08]),.13)}
 // Feathered feelers
 for(const[x,m]of[[-1.4,-.55],[2.2,1]]){const P=[];for(let i=0;i<=16;i++){const t=i/16;P.push([x+m*t*8.5,21+(o.fright?8:6)*Math.sin(t*(o.fright?1.6:2.5)),0])}line(P,'#2b1a18',.4);for(let i=3;i<=16;i++)for(const k of[-1,1])for(let j=0;j<3;j++){const p=P[i],l=(1.9*Math.sin(i/16*2.7)+.3)*(.8+.4*q()),a=k*(1.1+.3*q());line([[p[0],p[1]],[p[0]+Math.cos(a)*l*m,p[1]+Math.sin(a)*l]],col(i>12?[.62,.36,.14]:band.map(v=>v*1.3),k>0?[1.5,1.1,.75]:[.6,.45,.6]),.12)}}
};
// The pictures are made a little at a time, a few thousandths of a second in each turn of the game, so that nothing stops whilst they are drawn
const K=matchMedia('(pointer:coarse)').matches?4:5,made=new Map();let job=null;const LIST=[];for(const fright of[0,1])for(let seed=0;seed<6;seed++)LIST.push({seed,fright});
const all=k=>{for(const q of LIST){const id=[q.seed,q.fright,k].join();if(!made.has(id)){const c=document.createElement('canvas');c.width=W*k;c.height=H*k;for(const _ of draw(c.getContext('2d'),{...q,k}));made.set(id,c)}}};
const ready=()=>{if(made.size>=LIST.length)return true;const end=performance.now()+5;while(performance.now()<end){if(!job){const q=LIST.find(q=>!made.has([q.seed,q.fright,K].join()));if(!q)return true;const c=document.createElement('canvas');c.width=W*K;c.height=H*K;job={c,id:[q.seed,q.fright,K].join(),it:draw(c.getContext('2d'),{...q,k:K,dense:.45})}}if(job.it.next().done){made.set(job.id,job.c);job=null}}return false};
const put=(g,x,y,o={})=>{const s=o.s||1,k=o.k||K,c=made.get([(o.seed||0)%6,o.fright||0,k].join());if(!c)return;g.save();g.translate(x,y);if(!o.air){g.save();g.scale(1,.15);const q=g.createRadialGradient(-3*s,0,0,-3*s,0,15*s);q.addColorStop(0,'rgba(6,4,8,.8)');q.addColorStop(1,'rgba(6,4,8,0)');g.fillStyle=q;g.fillRect(-20*s,-20*s,40*s,40*s);g.restore()}g.rotate(o.tilt||0);g.scale(s*(o.d||1)*(o.sx||1),s*Math.max(.02,o.sy??1));g.imageSmoothingQuality='high';g.drawImage(c,-OX,-OY,W,H);g.restore()};
return{put,ready,all}})();
