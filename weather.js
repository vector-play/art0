'use strict';
// Weather on Tor. A dust wind, rain and a frost, rare and slow to come and go.
// Nothing here ever lies over the aim. Songs and level 1 have still air.
// The Cairns are never changed by weather. They only move, and hold up stones that are separate from them.
window.Weather=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const rng=s=>()=>{s=s*16807%2147483647;return s/2147483647},hash=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v)};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const S={wind:0,rain:0,frost:0,wet:0,ice:0},GW=14,FALL=300; // Rain falls at about half the speed it does on Earth, in drops nearly twice as wide
let E=null,kind='',force=null,left=0,next=200,t=0,drops=[],spl=[],dirt=0,dry=0,rut={},crust={},steam=[],spin=0,vx=0,told={},slabs=new Map(),flakes=[],silt=[];const LINE=new Float32Array(13);

// ---------- Textures, made once from noise ----------
const noiseTile=(w,h,octs,seed)=>{const o=rng(seed),F=new Float32Array(w*h);for(const[cx,cy,a]of octs){const G=new Float32Array(cx*cy).map(()=>o());for(let y=0;y<h;y++){const v=y/h*cy,j=v|0,f=v-j,fy=f*f*(3-2*f);for(let x=0;x<w;x++){const u=x/w*cx,i=u|0,e=u-i,fx=e*e*(3-2*e),q=(a,b)=>G[(b%cy)*cx+a%cx];F[y*w+x]+=a*lerp(lerp(q(i,j),q(i+1,j),fx),lerp(q(i,j+1),q(i+1,j+1),fx),fy)}}}return F};
const tint=(w,h,F,f)=>{const c=canvas(w,h),q=c.getContext('2d'),d=q.createImageData(w,h);for(let i=0;i<w*h;i++){const r=f(F[i],(i/w|0)/h,i%w/w);d.data.set(r,i*4)}q.putImageData(d,0,0);return c};
let X=null;const tex=()=>{if(X)return X;const C=noiseTile(512,192,[[9,3,.40],[19,6,.27],[40,13,.17],[84,27,.10],[170,60,.06]],77),D=noiseTile(512,128,[[3,5,.40],[7,13,.28],[15,30,.18],[34,60,.14]],31),L=noiseTile(256,128,[[13,1,.40],[37,1,.32],[90,2,.28]],19);
 const soft=(v,a,b)=>ease((v-a)/(b-a)),edge=(v,p=.28)=>ease(v/p)*ease((1-v)/p);
 X={deck:tint(512,192,C,(n,v)=>{const k=soft(n+(.5-v)*.42,.34,.72),l=soft(n,.3,.75);return[38+44*l,34+36*l,50+44*l,255*k*(1-ease((v-.55)/.45))]}),
  veil:tint(512,128,D,(n,v)=>[214,158,112,255*soft(n,.40,.80)*edge(v)]),mist:tint(512,128,D,(n,v)=>[176,192,224,200*soft(n,.38,.82)*edge(v,.4)]),
  curtain:tint(256,128,L,(n,v)=>[126,124,158,255*soft(n,.46,.86)*ease(v/.25)*ease((1-v)/.18)])};
 // Blown grains. Small soft specks, a little longer than they are high, thickest near the ground
 {const c=X.sand=canvas(512,96),q=c.getContext('2d'),o=rng(5);for(let i=0;i<620;i++){const y=96*(1-o()**2.3),r=.35+o()*.75,x=o()*512;for(const X0 of[x-512,x,x+512]){q.fillStyle=`rgba(${226-o()*40|0},${176-o()*30|0},${128-o()*26|0},${.22+o()*.5})`;q.beginPath();q.ellipse(X0,y,r*(1.6+o()*1.6),r,0,0,TAU);q.fill()}}}
 // One drop. A heavy round bead, blurred a little by its fall, with the light held along its lower half
 {const c=X.drop=canvas(24,48),q=c.getContext('2d'),d=q.createImageData(24,48);for(let y=0;y<48;y++)for(let x=0;x<24;x++){const u=(x-11.5)/7.5,v=(y-25)/19,e=Math.exp(-(u*u*1.9+v*v*v*v*2.2+v*v*.9)),w=Math.exp(-(u*u*5+((y-33)/7)**2));d.data.set([178+66*w,180+54*w,214+18*w,255*Math.min(1,e*.50*(.55+.45*ease((v+1)/1.6))+w*.42)],(y*24+x)*4)}q.putImageData(d,0,0)}
 // Dried mud. Plates of uneven size, curled and paler at their edges, with dark gaps that vary in width. Squashed, since the ground is seen at a low angle
 {const w=384,h=96,o=rng(23),P=[];for(let i=0;i<78;i++)P.push([o()*w,o()*h,o()]);const N=noiseTile(w,h,[[24,12,.5],[60,30,.5]],8);X.crack=tint(w,h,N,(n,v,u)=>{const x=u*w+(n-.5)*9,y=v*h+(n-.5)*6;let a=1e9,b=1e9,t=0;for(const[X0,Y0,z]of P){let dx=Math.abs(x-X0);dx=Math.min(dx,w-dx);const d=Math.hypot(dx,(y-Y0)*1.9);if(d<a){b=a;a=d;t=z}else if(d<b)b=d}const g=b-a,gap=1-ease(g/(1.4+n*2.6)),lip=ease(g/3)*(1-ease(g/9)),k=(.70+.34*t)*(.78+.44*n)+lip*.20;return[lerp(190*k,30,gap),lerp(151*k,19,gap),lerp(117*k,16,gap),255]})}
 X.sheen=tint(512,128,D,(n,v)=>[196,188,214,255*soft(n,.52,.74)*edge(v,.35)]);
 // Mud thrown up over ART-0, in five stages, in the machine's own measure (140 by 100, twice over)
 {const w=300,h=200,N=noiseTile(w,h,[[9,7,.34],[22,16,.26],[48,34,.22],[95,70,.18]],53),o=rng(9),B=[];for(let i=0;i<210;i++){const u=o(),y=h*(1-u**1.7*.92);B.push([o()*w,y,(1+o()*3.6)*(1.25-u*.6)])}
  X.mud=[0,1,2,3,4].map(s=>{const k=(s+1)/5,c=tint(w,h,N,(n,v)=>{const a=ease((n+(v-1)*1.25*(1.5-k)+k*.42-.44)/.09),l=.75+n*.6;return[255*l*.8,255*l*.8,255*l*.8,255*a*(.62+.34*n)]}),q=c.getContext('2d');for(let i=0;i<B.length*k;i++){const[x,y,r]=B[i],g=150+hash(i)*70;q.fillStyle=`rgba(${g},${g},${g},.94)`;q.beginPath();q.ellipse(x,y,r,r*.8,hash(i*3)*3,0,TAU);q.fill();q.fillRect(x-r*.3,y,r*.6,r*(1+hash(i*7)*2.4))}return c})}
 return X};

// ---------- Mud ----------
// It lies on the open plain, deepest in the hollows. Pebbles and baked ground carry the tracks
const SOFT=[[690,150,.8],[1560,210,1],[1850,120,.9],[2440,190,1]]; // middle, half width, depth
const soft=x=>{let m=.30;for(const[c,w,k]of SOFT)m=Math.max(m,k*(1-ease((Math.abs(x-c)-w*.55)/(w*.6))));return m};
const mudOn=()=>E&&E.plain();
const cell=x=>Math.floor(x/GW);
const mudAt=x=>{if(!mudOn()||S.wet<.03)return 0;const y=E.ledge(x);if(y<-1||y>9)return 0;const i=cell(x),grip=clamp((E.gravelAt(x)-1)/3.5,0,1);return S.wet*soft(x)*(1-.94*grip)*(1-.95*ease((crust[i]||0)*1.6))};
const under=()=>{const T=E.tank;if(T.y<E.ledge(T.x)-E.gravelAt(T.x)-9||E.support(T.x)<E.ledge(T.x)-E.gravelAt(T.x)-4)return 0;return[-46,-24,0,24,46].reduce((m,d)=>m+mudAt(T.x+d),0)/5};
// How far the tracks carry ART-0 this step. v is what it would do on dry ground, and dir is 0 when nobody is driving.
// There is always some way forward, so mud can be slow but can never hold it for good
const drive=(v,dir)=>{const M=mudOn()?under():0;if(M<.05){spin=0;vx=v;return v}const up=-E.tank.tilt*dir,want=v*(1-.74*M)*(up>.05?.72:1);
 if(Math.sign(vx)!==Math.sign(want)&&want)vx*=.9;vx=lerp(vx,want,lerp(.5,.022,Math.sqrt(M)));if(want&&Math.abs(vx)<.30&&up<=.05)vx=lerp(vx,dir*.34,.1);if(want&&up>.05&&vx*dir<.3)vx=dir*.3;spin=dir?clamp(1-Math.abs(vx/(v||1)),0,1):0;return vx};
const slide=()=>{const M=mudOn()?under():0;if(M<.05){vx=0;return 0}const T=E.tank,down=Math.abs(T.tilt)>.07?Math.sign(T.tilt)*.34*M:0;vx=lerp(vx,down,.035);return Math.abs(vx)<.02?0:vx};
const press=dir=>{const T=E.tank;for(const d of[-46,-30,-15,0,15,30,46]){const x=T.x+d,m=mudAt(x);if(m<.12)continue;const i=cell(x);rut[i]=Math.min(1,(rut[i]||0)+.02*m);if(crust[i])crust[i]*=.9995}
 const M=under();if(M>.1){dirt=Math.min(.7,dirt+.0011*M*(1+spin*1.5));dry=0;for(let i=0;i<13;i++)LINE[i]=Math.max(0,LINE[i]-.25*M);if(!E.calm)for(const e of[-50,46])if(Math.random()<.28*M*(.4+spin))flakes.push({x:T.x+(dir>0?-Math.abs(e):Math.abs(e)),y:T.y-3-Math.random()*6,vx:-dir*(30+Math.random()*95),vy:-50-Math.random()*95,r:.8+Math.random()*1.9,t:0,l:2,mud:1});
  if(!told.slip&&M>.45){told.slip=1;E.say('The tracks are slipping. Pebbles from the Breaker would give them a grip',4.5)}}};
// The Breaker brings up the stones that lie under the mud, as well as breaking the ones on top
const burst=(x,y)=>{if(!mudOn()||S.wet<.1)return;const g=E.ledge(x);if(y<g-46||mudAt(x)<.1)return;for(let i=0;i<16;i++)E.stone(x+(Math.random()-.5)*64,g-6,(Math.random()-.5)*240,-150-Math.random()*190);for(let i=0;i<16;i++)flakes.push({x,y:g-3,vx:(Math.random()-.5)*230,vy:-60-Math.random()*170,r:1+Math.random()*2.6,t:0,l:2,mud:1})};
// The Melter drives the water off and leaves a pale crust. Rain softens it again
const bake=(x,y,dt)=>{if(!mudOn()||S.wet<.05||y<E.ledge(x)-9)return;const c=cell(x);for(let i=c-2;i<=c+2;i++){const X=(i+.5)*GW;if(Math.abs(E.ledge(X)-E.ledge(x))>14||E.ledge(X)>30)continue;crust[i]=Math.min(1,(crust[i]||0)+dt*(3.4-Math.abs(i-c)*.9))}
 if(steam.length<46&&Math.random()<.6)steam.push({x:x+(Math.random()-.5)*34,y:y-4,vx:(Math.random()-.5)*8,vy:-20-Math.random()*16,r:9+Math.random()*9,t:0,l:1.8+Math.random()*1.5,s:Math.random()*6});if(!told.bake){told.bake=1;E.say('The ground bakes hard. It will soften again if the rain goes on',4)}};

// ---------- The Cairns ----------
// Leaning stones on the plain, set up long ago. Anyone can get under one
const SHELTER=[[1672,-1],[2806,1]];
const leaning=([x,d])=>{const y=E.ledge(x),o=rng(Math.round(x)),P=(L,a=1)=>L.map(([u,v])=>({x:x+u*d+(o()-.5)*3,y:y+v+(o()-.5)*3})),look=(L,r,k,sd,a=0)=>{const c=L.reduce((m,p)=>({x:m.x+p.x/L.length,y:m.y+p.y/L.length}),{x:0,y:0});return[L,{c,a,r,round:.07,rough:1.9,seed:hash(x+sd),mat:0,tint:[.86*k,.80*k,.84*k]}]};
 const post=P([[68,3],[64,-42],[70,-92],[74,-128],[97,-138],[106,-84],[101,-32],[109,3]]),foot=P([[-98,3],[-102,-16],[-86,-34],[-64,-28],[-54,3]]),top=P([[-96,-14],[-91,-38],[-44,-76],[10,-116],[68,-157],[104,-176],[120,-168],[117,-146],[78,-123],[18,-83],[-36,-43],[-76,-10]]);
 return{x:x+d*34,d,at:x,back:[look(post,26,.62,1)],front:[look(foot,18,.9,2),look(top,26,1,3,-.6*d)]}};
let leans=null;const LEANS=()=>leans??=SHELTER.map(leaning);
const near=a=>{let b=null,m=300;for(const q of LEANS()){const d=Math.abs(q.x-a.x);if(d<m&&Math.abs(E.ledge(q.x)-E.ledge(a.x))<8){m=d;b=q}}return b};
const folk=dt=>{if(!E.plain()&&!Object.keys(slabs).length&&!slabs.size)return;const A=E.aliens.slice(0,3),busy=a=>a.going||a.run||a.still;
 const under=new Map();for(const[i,a]of A.entries()){const s=near(a);if(s&&i!==1&&!(under.get(s)>=2)){under.set(s,(under.get(s)||0)+1);a.wxS=s;a.wxN=under.get(s)}else a.wxS=null}
 for(const[i,a]of A.entries()){if(busy(a)){a.wx=null;const h=slabs.get(i);if(h)h.k=Math.max(0,h.k-dt*2);a.reach=a.wxReach?null:a.reach;a.wxReach=0;continue}
  const w=a.wx??={lean:0},rain=S.rain>.12&&E.plain(),wind=S.wind>.25&&E.plain();let to=0,lean=0;
  if(rain&&a.wxS)to=a.wxS.x-a.wxS.d*(a.wxN===1?0:50)-a.x;
  else if(rain&&near(a)){const q=near(a),X=q.at+q.d*222;if(Math.abs(E.ledge(X)-E.ledge(a.x))<2&&Math.abs(X-a.x)<300)to=X-a.x}
  if(wind&&!rain){const o=A.filter(b=>b!==a&&!busy(b)&&Math.abs(b.x-a.x)<230&&Math.abs(E.ledge(b.x)-E.ledge(a.x))<6);if(o.length){const q=near(a),X=q?q.at+q.d*205:0,mid=q&&E.ledge(X)===E.ledge(a.x)?X:(a.x+o.reduce((m,b)=>m+b.x,0))/(o.length+1),rank=[a,...o].sort((p,q)=>p.x-q.x||p.s-q.s).indexOf(a);to=mid+(rank-o.length/2)*56-a.x;lean=(rank<o.length/2?1:-1)*.95}else lean=-.5}
  // They go at a run when the first drops land, and wander back afterwards
  const f=a.fx||0,v=rain?3.1:1.4,m=clamp(to-f,-v,v);a.fx=f+m;w.walk=Math.abs(m)>.3;if(w.walk)w.ph=(w.ph||0)+Math.abs(m)*.07;a.fy=w.walk?-Math.abs(Math.sin(w.ph||0))*(rain?7:3):0;
  w.lean=lerp(w.lean,w.walk?0:lean,.03);w.in=lerp(w.in||0,rain&&a.wxS&&!w.walk?1:0,.06);
  // With no stone to get under, it lifts a thin one of its own. Nothing grips it. It lies across the ends of the two long limbs
  const h=slabs.get(i)||(rain&&!a.wxS&&!w.walk&&Math.abs(to-a.fx)<2?{k:0,x:a.x+a.fx,y:E.ledge(a.x),s:a.s,tip:0,sd:i*.31+.12,c:2+i}:null);if(h){slabs.set(i,h);const on=rain&&!a.wxS&&!w.walk&&(h.k>0||Math.abs(a.x+a.fx-h.x)<30);h.k=clamp(h.k+(on?dt*.75:-dt*.5),0,1);if(h.k>0||on){h.x=a.x+(a.fx||0);h.y=a.y}
   h.c-=dt;if(h.c<0)h.c=7+hash(t)*5;h.tip=lerp(h.tip,h.c<1.5&&h.k>.9?(i%2?-.20:.20):.035*Math.sin(t*.6+i),.05);const u=ease(h.k),Y=lerp(-6,-88,u);if(h.k>.01){a.wxReach=1;a.reach=[[lerp(-36,-19,u),Y-h.tip*19,1],[lerp(38,19,u),Y+h.tip*19,1]]}else if(a.wxReach){a.wxReach=0;a.reach=null}
   if(h.k===0&&S.wet<.02&&Math.abs(h.x-a.x)>400)slabs.delete(i)}}};
const chilly=a=>S.frost<.05||a.run||a.reach||a.load||a.gone||a.sing>.1||a.going?{}:{cold:ease(S.frost),up:a.up*(1-.22*ease(S.frost))};
const pose=a=>{const w=a.wx;if(!w||a.run||!E.plain())return chilly(a);const dark=S.rain>.05||S.wind>.05;return{...chilly(a),lean:w.lean||0,...(w.in?{up:lerp(a.up,.12,w.in)}:{}),...(w.walk?{walk:1,phase:(w.ph||0)*3.4}:{}),...(dark&&!w.walk?{gaze:[S.wind>.3?.5:a.reach?0:.35,.25]}:{})}};
const slabV=h=>{const s=h.s*.92,u=ease(h.k),c=Math.cos(h.tip*u),n=Math.sin(h.tip*u),cy=h.y+lerp(-3.5,-87.5,u)*s;return{cy,s,v:[[-46,1],[-43,-4.5],[-17,-6.5],[20,-6],[45,-3.5],[48,1],[33,4.5],[-4,5.5],[-36,4.5]].map(([a,b])=>({x:h.x+(a*c-b*n)*s,y:cy+(a*n+b*c)*s}))}};
const drawLeans=(ls,front)=>{if(!E.plain()||!Paint.ok)return;const L=LEANS().filter(q=>E.seen(q.at,190));if(!L.length)return;if(!front)for(const q of L)Hard.shadow(E.g,q.at,2,108,.85);Paint.begin(E.view(),ls);for(const q of L)for(const[v,o]of front?q.front:q.back)Paint.stone(v,o);E.flush()};
const drawSlabs=ls=>{if(!slabs.size||!Paint.ok||!E.plain())return;Paint.begin(E.view(),ls);for(const h of slabs.values()){const q=slabV(h);Paint.stone(q.v,{c:{x:h.x,y:q.cy},a:h.tip*ease(h.k),r:13*q.s,round:.08,rough:.8,seed:h.sd,mat:0,tint:[.70,.68,.76]})}E.flush()};

// ---------- Rain ----------
const roof=(x,y0)=>{let y=E.ledge(x)-E.gravelAt(x),k='ground';for(const b of E.rocks){if(b.bounds.min.x>x||b.bounds.max.x<x)continue;const v=E.topAt(b,x);if(v<y&&v>y0){y=v;k='stone'}}const p=E.pool(x);if(p&&y>7){y=7;k='pool'}const T=E.tank,d=Math.abs(x-T.x),R=E.field;if(d<R){const v=T.y-46-Math.sqrt(R*R-d*d);if(v<y){y=v;k='field'}}
 if(E.plain()){for(const h of slabs.values())if(h.k>.5&&Math.abs(x-h.x)<47*h.s*.92){const v=slabV(h).cy-5;if(v<y){y=v;k='slab'}}for(const q of LEANS()){const u=x-q.at;if(Math.abs(u)<112){const P=q.front[1][0];const v=E.topAt({vertices:P},x);if(v<y&&v>-900){y=v;k='stone'}}}}return[y,k]};
const splash=(x,y,k)=>{if(spl.length>130)return;if(k==='pool'){spl.push({x,y,t:0,l:1.1,k});return}const n=k==='field'?2:3;for(let i=0;i<n;i++){const d=(i-1)*.9+(Math.random()-.5)*.6;spl.push({x,y:y-1,vx:d*(k==='field'?30:17),vy:-34-Math.random()*30,t:0,l:.5+Math.random()*.25,k,r:.5+Math.random()*.5,g:y})}};
const stepRain=dt=>{const[x0,x1,y0]=E.frame(),want=E.calm?0:S.rain*(E.phone?90:210);
 while(drops.length<want&&Math.random()<.8){const x=lerp(x0-20,x1+20,Math.random()),[g,k]=roof(x,y0);drops.push({x,y:y0-20-Math.random()*(drops.length<want*.5?420:120),g,k,z:.75+Math.random()*.5})}
 drops=drops.filter(d=>{d.y+=FALL*dt*(.9+d.z*.12);d.x-=S.wind*40*dt;if(d.y>=d.g){if(d.y<d.g+30)splash(d.x,d.g,d.k);return false}return d.x>x0-60&&d.x<x1+60});
 // Water runs off the lower edge of a slab that is held up, and pours when it is tipped
 for(const h of slabs.values())if(h.k>.8&&S.rain>.2&&!E.calm){const q=slabV(h),p=Math.abs(h.tip)>.1,d=h.tip>0?1:-1;if(Math.random()<(p?.95:.10)*S.rain){const[a,b]=[h.x+d*(46+Math.random()*3)*q.s,q.cy+Math.sin(h.tip)*d*46*q.s+2];spl.push({x:a,y:b,vx:d*(p?16+Math.random()*9:2),vy:p?8:0,t:0,l:1.6,k:'run',r:.8+Math.random()*.7,g:E.ledge(a)})}}
 if(S.rain>.2&&E.plain()&&!E.calm)for(const q of LEANS())if(E.seen(q.at,120)&&Math.random()<.10){const P=q.front[1][0],e=P.reduce((m,p)=>Math.abs(p.x-q.x)>Math.abs(m.x-q.x)&&p.y<-90+E.ledge(q.at)?p:m,P[5]);spl.push({x:e.x+(Math.random()-.5)*3,y:e.y+4,vx:0,vy:0,t:0,l:1.6,k:'run',r:1,g:E.ledge(e.x)})}
 spl=spl.filter(p=>{p.t+=dt;if(p.k==='pool')return p.t<p.l;p.vy+=190*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<p.l&&p.y<p.g+1})};

// ---------- Meltwater ----------
// A frost stone keeps its shape for a moment as water, then slumps, runs along whatever is under it and soaks away. Columns of water that push on each other
const CW=5,CN=150;let melts=[],damp=[];
const bedOf=w=>{for(let i=0;i<CN;i++){const x=w.x0+(i+.5)*CW;let[y,k]=roof(x,w.top-1);for(const b of E.rocks){if(b.bounds.min.x>x||b.bounds.max.x<x||b.bounds.max.y<w.mid||b.bounds.min.y>=w.top)continue;const v=E.topAt(b,x);if(v<w.top)y=Math.min(y,v)}
  if(w.bed[i]-y>12&&w.h[i]>0){let j=i,n=1;while(n<24&&j===i){for(const e of[i-n,i+n])if(w.bed[e]>y+12){j=e;break}n++}if(j!==i){w.h[j]+=w.h[i];w.h[i]=0;w.gap[i]=0}}
  w.bed[i]=y;w.pool[i]=k==='pool'?1:0}};
const melt=b=>{meltSound(b);const B=b.bounds,V=b.vertices,x0=b.position.x-CN*CW/2,w={x0,top:B.min.y,mid:b.position.y,bed:new Float32Array(CN).fill(1e5),h:new Float32Array(CN),gap:new Float32Array(CN),vg:new Float32Array(CN),q:new Float32Array(CN+1),pool:new Uint8Array(CN),t:0};bedOf(w);
 for(let i=0;i<CN;i++){const x=x0+(i+.5)*CW;let a=1e9,c=-1e9;for(let j=0;j<V.length;j++){const p=V[j],q=V[(j+1)%V.length];if((p.x<=x)===(q.x<=x))continue;const y=p.y+(q.y-p.y)*(x-p.x)/(q.x-p.x);a=Math.min(a,y);c=Math.max(c,y)}if(c>a){w.h[i]=(c-a);w.gap[i]=Math.max(0,w.bed[i]-c)}}
 melts.push(w);if(melts.length>5)melts.shift();
 if(!E.calm)for(let i=0;i<16;i++)spl.push({x:lerp(B.min.x,B.max.x,Math.random()),y:lerp(B.min.y,B.max.y,Math.random()),vx:(Math.random()-.5)*46,vy:-10-Math.random()*40,t:0,l:2.2,k:'run',r:.8+Math.random()*1.1,g:E.ledge(b.position.x)});
 for(let i=0;i<4;i++)steam.push({x:b.position.x+(Math.random()-.5)*(B.max.x-B.min.x)*.7,y:B.min.y+4,vx:(Math.random()-.5)*8,vy:-14-Math.random()*12,r:8+Math.random()*8,t:0,l:1.5+Math.random(),s:Math.random()*6})};
const stepMelt=dt=>{for(const b of E.rocks){const u=Math.max(b.thaw||0,b.kind==='ice'||S.ice>.3&&b.bounds.max.y>-9e3?b.heat||0:0);if(u<.04||E.calm||Math.random()>.10+u*.4||spl.length>130)continue;const x=lerp(b.bounds.min.x,b.bounds.max.x,Math.random()),y=E.topAt(b,x);spl.push({x,y:lerp(y,b.bounds.max.y,Math.random()),vx:0,vy:0,t:0,l:1.6,k:'run',r:.7+Math.random()*.7,g:b.bounds.max.y})}
 melts=melts.filter(w=>{w.t+=dt;if((w.n=(w.n||0)+1)%12===0)bedOf(w);const{h,gap,vg,bed,q}=w;let sum=0;
  for(let i=0;i<CN;i++)if(gap[i]>0){vg[i]+=186*dt;gap[i]=Math.max(0,gap[i]-vg[i]*dt)}
  for(let k=0;k<2;k++){const d=dt/2;for(let i=1;i<CN;i++){const a=i-1,A=bed[a]-gap[a]-h[a],B=bed[i]-gap[i]-h[i];
    // Neighbours only share water where they touch. Over a step it simply spills
    const from=A<B?a:i,hi=h[from];if(hi<.02){q[i]=0;continue}q[i]=(q[i]+186*clamp(B-A,-hi*1.2,hi*1.2)*d/CW)*.985;q[i]=clamp(q[i],-170,170)}
   const o=h.slice();for(let i=1;i<CN;i++){const v=q[i],f=v>0?i-1:i,t=v>0?i:i-1,m=Math.min(o[f]*.45,Math.abs(v)*o[f]*d/CW,h[f]);if(m<=0)continue;if(h[t]<.3)gap[t]=Math.max(0,Math.min(gap[f],bed[t]-(bed[f]-gap[f])));h[f]-=m;h[t]+=m}h[0]=h[CN-1]=0}
  for(let i=0;i<CN;i++){if(h[i]>0&&gap[i]<=0){const x=w.x0+(i+.5)*CW;if(w.pool[i]){if(h[i]>.6&&Math.random()<.04)splash(x,7,'pool');h[i]=Math.max(0,h[i]-dt*(20+h[i]*3))}else{h[i]=Math.max(0,h[i]-dt*(.30+Math.min(.5,w.t*.05)+h[i]*.30));if(h[i]>.5){const c=cell(x);let e=damp.find(q=>q.c===c&&Math.abs(q.y-bed[i])<8);if(!e&&Math.abs(bed[i]-E.ledge(x))<2){e={c,y:bed[i],k:0};damp.push(e)}if(e)e.k=Math.min(1,e.k+dt*2)}}}sum+=h[i]}
  return sum>3&&w.t<40});
 if(damp.length)damp=damp.filter(e=>(e.k-=dt/16)>0)};
// Clear water, a little blue, with the light lying along the top of it
const drawMelt=()=>{const g=E.g;for(const w of melts){let P=[];const sm=(A,i)=>(A[i-1]+A[i]*2+A[i+1])/4,end=()=>{if(P.length>1){const a=P[0],z=P[P.length-1],top=Math.min(...P.map(p=>p[1])),bot=Math.max(...P.map(p=>p[2])),f=g.createLinearGradient(0,top,0,bot+1);f.addColorStop(0,'rgba(186,214,240,.74)');f.addColorStop(.45,'rgba(112,146,190,.62)');f.addColorStop(1,'rgba(52,70,112,.70)');g.fillStyle=f;
   g.beginPath();g.moveTo(a[0]-CW*.8,a[2]);P.forEach((p,i)=>{const n=P[i+1]||p;g.quadraticCurveTo(p[0],p[1],(p[0]+n[0])/2,(p[1]+n[1])/2)});g.lineTo(z[0]+CW*.8,z[2]);for(let i=P.length;i--;)g.lineTo(P[i][0],P[i][2]);g.closePath();g.fill();
   g.strokeStyle='rgba(240,247,255,.72)';g.lineWidth=.9;g.beginPath();P.forEach((p,i)=>{const n=P[i+1]||p,l=hash(Math.floor((p[0]+w.t*9)/17))>.38;l&&i?g.quadraticCurveTo(p[0],p[1]+.5,(p[0]+n[0])/2,(p[1]+n[1])/2+.5):g.moveTo((p[0]+n[0])/2,(p[1]+n[1])/2+.5)});g.stroke()}P=[]};
  for(let i=1;i<CN-1;i++){const h=sm(w.h,i),x=w.x0+(i+.5)*CW,y=w.bed[i]-w.gap[i];if(h<.12||P.length&&Math.abs(y-P[P.length-1][2])>26)end();if(h>=.12)P.push([x,y-h-(h>1?Math.sin(x*.09+w.t*5)*Math.min(1,h*.08):0),y+(w.gap[i]>0||w.pool[i]?0:1.2+Math.min(8,h*.9)*(.75+.25*Math.sin(x*.05)+.2*Math.sin(x*.13)))])}end()}};
const drawDamp=()=>{const g=E.g;for(const e of damp){const x=(e.c+.5)*GW,q=g.createRadialGradient(x,e.y+7,0,x,e.y+7,GW*1.3);q.addColorStop(0,`rgba(14,10,16,${.40*ease(e.k)})`);q.addColorStop(1,'rgba(14,10,16,0)');g.fillStyle=q;g.fillRect(x-GW*1.3,e.y,GW*2.6,GW*1.6)}};

// ---------- Getting clean again ----------
// Water takes the mud off and clouds for a while. The tracks come clean first, and the rest as the water breaks over it. Out of the mud, what is left dries and drops off in lumps, sooner if ART-0 is moving
let lastX=0;const shed=dt=>{const T=E.tank,go=Math.abs(T.x-lastX)>.2;lastX=T.x;if(dirt<=0)return;
 const p=E.pool(T.x),c=Math.cos(T.tilt||0),n=Math.sin(T.tilt||0);let low=99,wash=0;
 for(let i=0;i<13;i++){const o=(i-6)*12,x=T.x+o*c,d=E.pool(x)?T.y+o*n-7:0;if(d>2||p&&T.y>12){/* Under the line at once, and above it as the bow wave breaks over */const at=LINE[i]<d+5+4*hash(i)?60:go?34+12*hash(i*3):16;if(LINE[i]<100){LINE[i]=Math.min(100,LINE[i]+dt*at);if(!E.calm&&go&&LINE[i]<80&&Math.random()<.10&&spl.length<120)spl.push({x:x+(Math.random()-.5)*10,y:T.y+o*n-LINE[i]*.7,vx:(Math.random()-.5)*26,vy:-16-Math.random()*26,t:0,l:1.3,k:'run',r:.7+Math.random()*.9,g:7});wash++;if(!E.calm&&silt.length<40&&Math.random()<.10*Math.min(1,dirt*3))silt.push({x:x+(Math.random()-.5)*8,y:Math.max(13,T.y-4-Math.random()*Math.min(d,60)),vx:(Math.random()-.5)*9,vy:3+Math.random()*4,r:7+Math.random()*8,t:0,l:2.6+Math.random()*2})}}if(Math.abs(o)<62)low=Math.min(low,LINE[i])}
 if(low>66)dirt=Math.max(0,dirt-dt*.5);
 if(under()<.05){if(!p||T.y<12)dry=Math.min(1,dry+dt/22);dirt=Math.max(0,dirt-dt*(.007+.011*dry)*(go?1.7:1));
  if(!E.calm&&Math.random()<dt*(2+dirt*7)*(go?1.8:1)){const o=(Math.random()-.5)*104,i=Math.round(o/12)+6,h=3+Math.random()**2*40;if(LINE[i]<h&&!E.pool(T.x+o))flakes.push({x:T.x+o*c,y:T.y+o*n-h,vx:(Math.random()-.5)*10-S.wind*30,vy:0,r:1.1+Math.random()**2*2.5,t:0,l:5,clod:1,d:dry,a:Math.random()*6})}}
 if(dirt<=0){LINE.fill(0);dry=0}};

// ---------- Sound ----------
// One file with every piece in it. Each step books its own fading out, so if the steps stop the sound does too
// No two showers the same. Call once a step with r = Weather.S.rain and dt in seconds, and it gives the gain of each rain loop. All three run together and only their gains move.
// The shower arrives from far off and comes close at its height. Each wanders slowly in its own time, and now and then the near rain draws off for a while and comes back
let shower=null;const RAIN={light:[.3,.26],near:[14.15,.42],far:[65.6,.42]};      // where each loop starts, 13 s long, and its gain
const rainMix=(r,dt)=>{if(r<.005){shower=null;return{light:0,near:0,far:0}}const R=Math.random,ez=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const s=shower??={t:0,p:[R()*6,R()*6],w:[.10+R()*.08,.07+R()*.06],near:.65+R()*.35,c:R()<.6?18+R()*40:1e9,cl:14+R()*18,loud:.8+R()*.3};s.t+=dt;
 const sway=i=>.5+.5*Math.sin(s.p[i]+s.t*s.w[i]),lull=ez((s.t-s.c)/6)*ez((s.c+s.cl-s.t)/6),near=ez((r-.3)/.6)*s.near*(.4+.6*sway(0))*(1-.8*lull),far=(1-.8*near)*(.55+.45*sway(1)),n=Math.hypot(near,far)||1,f=ez((r-.12)/.6)*s.loud*(1-.25*lull);
 return{light:RAIN.light[1]*Math.min(1,r/.3)*(1-.8*Math.min(1,f)),near:RAIN.near[1]*f*near/n,far:RAIN.far[1]*f*far/n}};
const SND={light:[.3,13],near:[14.15,13],far:[65.6,13],wind:[28,16,.18]},MELTS=[[44.55,6.2],[51,6.2]];let sndB=null,V={},pace=1;
const sound=()=>{const{ac,out,hushed,load}=E.audio();if(!ac||hushed)return null;if(!sndB)load('weather.mp3',b=>{sndB=b});return typeof sndB==='object'&&sndB?{ac,out:out()}:null};
const voice=(A,k,v,rate=1,tc=.3)=>{const t=A.ac.currentTime;let o=V[k];if(o&&(o.out!==A.out||o.s.context!==A.ac)){try{o.s.stop()}catch{}o=V[k]=null}
 if(!o){if(v<.003)return;const[a,L]=SND[k],s=A.ac.createBufferSource(),g=A.ac.createGain();s.buffer=sndB;s.loop=true;s.loopStart=a;s.loopEnd=a+L;g.gain.value=0;s.connect(g).connect(A.out);s.start(0,a+Math.random()*(L-.1));o=V[k]={s,g,out:A.out,idle:0}}
 o.idle=v<.003?o.idle+1:0;if(o.idle>240){o.s.stop();V[k]=null;return}o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(v,t,tc);o.g.gain.setTargetAtTime(0,t+.35,.12);o.s.playbackRate.setTargetAtTime(rate,t,.1)};
const hear=()=>{const need=S.rain>.01||S.wind>.01||Object.values(V).some(Boolean);if(!need)return;const A=sound();if(!A)return;const q=rainMix(S.rain,1/60);if(!shower)pace=.96+Math.random()*.08;for(const k of['light','near','far'])voice(A,k,q[k],pace);voice(A,'wind',SND.wind[2]*S.wind);};
const meltSound=b=>{const A=sound();if(!A){E.hiss();return}const s=A.ac.createBufferSource(),g=A.ac.createGain(),p=A.ac.createStereoPanner?.(),d=b.position.x-E.cam.x,[a,L]=MELTS[Math.random()*2|0];s.buffer=sndB;s.playbackRate.value=clamp((4500/(b.area||4500))**.12,.92,1.1);g.gain.value=.25/(1+(d/620)**2);if(p)p.pan.value=clamp(d/700,-.7,.7);s.connect(g);(p?g.connect(p):g).connect(A.out);s.start(0,a,L)};

// ---------- The clock ----------
// A spell lasts a minute or two, and then there is nothing for several minutes. set() holds one on, for trying it out
const still=()=>E.still();
const step=dt=>{if(!E)return;t+=dt;if(force===null){if(!still()){next-=dt;if(kind){left-=dt;if(left<0){kind='';next=210+Math.random()*240}}else if(next<0){const r=Math.random();kind=r<.42?'rain':r<.75?'wind':'frost';left=75+Math.random()*45}}else kind=''}else kind=force;
 const on=still()?'':kind,sp=force!==null?.45:.075;for(const k of['wind','rain','frost'])S[k]=clamp(S[k]+(on===k?sp:-sp)*dt,0,1);
 const r=S.rain,fast=force!==null?4:1;S.wet=clamp(S.wet+(r>.2?r*.045*fast:-(.011+S.wind*.02)*(force!==null?3:1))*dt,0,1);S.ice=clamp(S.ice+(S.frost>.3?.05*fast:-.03*fast)*dt,0,1);
 for(const i in crust){if(r>.2)crust[i]-=dt*r/40;if(crust[i]<=0||S.wet<.02)delete crust[i]}for(const i in rut)if(S.wet<.02&&(rut[i]-=dt*.01)<=0)delete rut[i];
 shed(dt);
 silt=silt.filter(p=>{p.t+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.99;return p.t<p.l});flakes=flakes.filter(p=>{p.t+=dt;if(p.clod){if(p.on)return p.t<p.l;const y=E.ledge(p.x)+3+hash(p.a)*5;p.vy+=124*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y>=y){p.y=y;p.on=1;p.t=p.l-2.5}return true}p.vy+=330*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;return p.t<p.l&&p.y<E.ledge(p.x)+4});if(flakes.length>110)flakes.splice(0,flakes.length-110);steam=steam.filter(p=>{p.t+=dt;p.x+=(p.vx-S.wind*40)*dt;p.y+=p.vy*dt;p.vy*=.992;return p.t<p.l});stepRain(dt);stepMelt(dt);folk(dt);hear()};

// ---------- Drawing ----------
// A strip of texture that repeats across the view and drifts. Everything is in screen points
const strip=(c,x,y,w,h,a,off,op)=>{if(a<.004)return;const g=E.g;g.globalAlpha=a;if(op)g.globalCompositeOperation=op;let X0=-((off%w)+w)%w;for(;X0<x;X0+=w)g.drawImage(c,X0,y,w+1,h);g.globalCompositeOperation='source-over';g.globalAlpha=1};
const screen=f=>{const g=E.g,[VW,VH,DPR]=E.size();g.save();g.setTransform(DPR,0,0,DPR,0,0);f(g,VW,VH);g.restore()};
const T0=()=>E.calm?30:t;
// Over the sky, behind the land
const back=()=>{if(S.wind+S.rain+S.frost<.01)return;const q=tex();screen((g,W,H)=>{const hz=E.horizon(),T=T0();
 if(S.rain>0){const k=ease(S.rain);g.globalAlpha=k*.62;const v=g.createLinearGradient(0,0,0,hz);v.addColorStop(0,'#15121c');v.addColorStop(.55,'#211c2bcc');v.addColorStop(1,'#3b3242aa');g.fillStyle=v;g.fillRect(0,0,W,hz+4);strip(q.deck,W,-hz*.06,W*1.5+300,hz*.80,k*.92,T*5);strip(q.deck,W,-hz*.20,W*2.1+400,hz*.72,k*.80,T*9+400);strip(q.curtain,W,hz*.30,W*1.2+200,hz*.72,k*.24,T*7)}
 if(S.wind>0){const k=ease(S.wind),v=g.createLinearGradient(0,0,0,hz);v.addColorStop(0,'rgba(92,60,48,.10)');v.addColorStop(.6,'rgba(146,94,64,.38)');v.addColorStop(1,'rgba(196,130,84,.62)');g.globalAlpha=k;g.fillStyle=v;g.fillRect(0,0,W,hz+4);strip(q.veil,W,hz*.30,W*1.8+300,hz*.62,k*.34,T*34)}
 if(S.frost>0){const k=ease(S.frost),v=g.createLinearGradient(0,hz*.45,0,hz);v.addColorStop(0,'rgba(120,140,190,0)');v.addColorStop(1,'rgba(150,170,214,.34)');g.globalAlpha=k;g.fillStyle=v;g.fillRect(0,0,W,hz+4)}})};
// Between the far boulders and the ground that is played on
const mid=()=>{if(S.wind+S.rain+S.frost<.01)return;const q=tex();screen((g,W,H)=>{const hz=E.horizon(),T=T0(),c=E.cam.x*E.cam.s*.5;
 if(S.rain>0){const k=ease(S.rain);strip(q.curtain,W,hz*.16,W*.9+160,hz*.86,k*.17,T*11+c);const v=g.createLinearGradient(0,hz*.55,0,hz);v.addColorStop(0,'rgba(92,86,116,0)');v.addColorStop(1,'rgba(96,90,120,.40)');g.globalAlpha=k;g.fillStyle=v;g.fillRect(0,0,W,hz+6)}
 if(S.wind>0){const k=ease(S.wind);strip(q.veil,W,hz-hz*.50,W*1.3+300,hz*.54,k*.50,T*85+c);strip(q.veil,W,hz-hz*.26,W*.9+240,hz*.30,k*.55,T*140+c+300)}
 if(S.frost>0)strip(q.mist,W,hz-hz*.22,W*1.4+300,hz*.27,ease(S.frost)*.52,T*6+c)})};
const cells=canvas(1,1),plane=canvas(1,1);
// The ground, before anything stands on it
const ground=ls=>{if(damp.length)drawDamp();if(!mudOn()||S.wet<.03&&!Object.keys(rut).length)return;const g=E.g,[x0,x1]=E.frame(),i0=cell(x0)-1,i1=cell(x1)+1,w=ease(S.wet*1.2),sky=S.rain>.3?'178,174,208':'206,176,176';g.save();g.lineCap='round';
 const ok=i=>{const x=(i+.5)*GW,y=E.ledge(x);return y>-1&&y<2.5},at=(i,o)=>E.ledge((i+.5)*GW)+o;
 // Dark wet mud where it is soft
 const wash=(val,y0,h,cols,tile)=>{const n=i1-i0+1;cells.width=n;cells.height=1;const q=cells.getContext('2d'),d=q.createImageData(n,1);let any=0;for(let i=0;i<n;i++){const a=ok(i+i0)?clamp(val(i+i0),0,1):0;any=Math.max(any,a);d.data.set([255,255,255,a*255],i*4)}if(any<.03)return;q.putImageData(d,0,0);const S=E.cam.s,[,,D]=E.size(),W=Math.ceil(n*GW*S*D),H=Math.ceil(h*S*D);if(plane.width!==W||plane.height!==H){plane.width=W;plane.height=H}const p=plane.getContext('2d');p.globalCompositeOperation='copy';p.imageSmoothingEnabled=true;p.drawImage(cells,0,0,n,1,0,0,W,H);p.globalCompositeOperation='source-in';const f=p.createLinearGradient(0,0,0,H);cols.forEach(([t,c])=>f.addColorStop(t,c));p.fillStyle=f;p.fillRect(0,0,W,H);if(tile){p.globalCompositeOperation='source-atop';p.globalAlpha=tile[3];const k=S*D,tw=tile[1]*k,X0=-(((i0*GW)%tile[1])+tile[1])%tile[1]*k;for(let x=X0;x<W;x+=tw)p.drawImage(tile[0],x,0,tw+1,tile[2]*k);p.globalAlpha=1;if(tile[4]){p.globalCompositeOperation='destination-in';p.fillStyle=f;p.fillRect(0,0,W,H)}}g.drawImage(plane,i0*GW,y0,n*GW,h)};const tx=tex();
 wash(i=>w*soft((i+.5)*GW)*(1-(crust[i]||0)),-1,54,[[0,'rgba(24,15,15,.90)'],[.5,'rgba(25,16,16,.74)'],[1,'rgba(30,21,21,0)']],[tx.sheen,300,40,.24]);
 // Two ruts, the far one and the near one. Each is a dark cut with a lit lip, and it fills
 const J=(n,o)=>(hash(n*1.7+o)-.5)*2;for(const[o,wd,k]of[[7,4.2,.75],[21,7,1]]){const Y=i=>at(i,o)+J(i,o)*1.9+Math.sin(i*.37+o)*1.8,run=[];for(let i=i0;i<=i1+1;i++){const r=[-3,-2,-1,0,1,2,3].reduce((m,e)=>m+(rut[i+e]||0),0)/7*(1-.8*(crust[i]||0));if(r<.05||!ok(i)||!ok(i+1)){run.push(null);continue}run.push([i,ease(r*1.5)*k])}
  // Each stretch is one soft-edged shape of uneven width, so that it looks pressed and not ruled
  const bands=(f,c)=>{let P=[];const end=()=>{if(P.length>1){g.beginPath();P.forEach(([x,y,a],j)=>j?g.lineTo(x,y-a):g.moveTo(x,y-a));for(const[x,y,,b]of[...P].reverse())g.lineTo(x,y+b);g.closePath();g.fillStyle=c;g.fill()}P=[]};for(const q of run){if(!q){end();continue}const[i,a]=q;P.push([i*GW+J(i,o+9)*3,Y(i),...f(i,a)])}end()};
  bands((i,a)=>[wd*.9*a,wd*(1.0+.3*J(i,o+5))*a],'rgba(18,12,13,.42)');bands((i,a)=>[wd*.55*a,wd*(.5+.25*J(i,o+2))*a],'rgba(10,6,8,.55)');
  // The mud squeezed up on the near side catches the light here and there
  for(const q of run){if(!q)continue;const[i,a]=q,n=hash(i*2.3+o);if(n<.62)continue;g.strokeStyle=`rgba(150,116,98,${.24*a*n})`;g.lineWidth=.8+n*1.1;g.beginPath();g.moveTo(i*GW+2,Y(i)+wd*.95);g.quadraticCurveTo(i*GW+7,Y(i)+wd*(.8+.5*n),i*GW+GW,Y(i+1)+wd*.95);g.stroke()}
  // Water stands in the lower lengths
  for(let i=i0;i<=i1;i++){const n=hash(Math.floor(i/5)*5.3+o);if(n<.42||(i%5+5)%5||!rut[i]||rut[i]<.4||!ok(i)||!ok(i+4))continue;const len=GW*(2.2+hash(i)*2.1),a=clamp((rut[i]-.4)*3,0,1)*w*k*(1-(crust[i+1]||0)),x=i*GW+hash(i+2)*14+len/2,y=Y(i+1);g.save();g.translate(x,y);g.scale(1,wd*.34/len*2);const q=g.createLinearGradient(0,-len/2,0,len/2);q.addColorStop(0,`rgba(${sky},${.66*a})`);q.addColorStop(1,`rgba(${sky},${.16*a})`);g.fillStyle=q;g.beginPath();for(let j=0;j<14;j++){const e=j/14*TAU,m=len/2*(.74+.26*hash(i*3+j));g.lineTo(Math.cos(e)*m,Math.sin(e)*m)}g.closePath();g.fill();g.restore()}}
 // Puddles in the hollows. They are flat, so they show the sky at the far edge and darken towards us
 for(let n=Math.floor(x0/120);n<=x1/120;n++){const x=(n+.2+hash(n)*.6)*120,i=cell(x),m=clamp((S.wet-.35)*1.6*soft(x)*(1-(crust[i]||0)),0,1);if(m<.25||[-4,-2,0,2,4].some(e=>!ok(i+e)))continue;const y=15+hash(n*3)*24,R=m*(20+hash(n*7)*34),B=(f,c)=>{g.fillStyle=c;g.beginPath();for(let j=0;j<=26;j++){const a=j/26*TAU,k=R*f*(.80+.14*Math.sin(a*3+n)+.10*Math.sin(a*5+n*2.3));const X0=x+Math.cos(a)*k,Y0=y+Math.sin(a)*k*.115;j?g.lineTo(X0,Y0):g.moveTo(X0,Y0)}g.fill()};
  B(1.16,'rgba(14,9,11,.30)');B(1.07,'rgba(14,9,11,.42)');const q=g.createLinearGradient(0,y-R*.1,0,y+R*.1);q.addColorStop(0,`rgba(${sky},.44)`);q.addColorStop(.5,`rgba(${sky},.17)`);q.addColorStop(1,'rgba(40,34,52,.30)');B(1,q)}
 // Baked ground, pale and cracked into plates
 wash(i=>ease((crust[i]||0)*1.3)*w,-1,34,[[0,'rgba(190,151,117,1)'],[.62,'rgba(190,151,117,.9)'],[1,'rgba(190,151,117,0)']],[tx.crack,150,34,1,1]);
 g.restore()};
// Mud laps over the foot of the tracks, so that ART-0 sits in it and not on it
const lap=()=>{if(!mudOn())return;const T=E.tank,g=E.g,M=under();if(M<.1)return;g.save();for(let d=-62;d<62;d+=4){const x=T.x+d,m=mudAt(x);if(m<.1)continue;const y=E.ledge(x),h=m*(4.5+3.2*hash(Math.floor((x)/6)))*(1-ease((Math.abs(d)-48)/14));g.fillStyle='#21171a';g.beginPath();g.ellipse(x,y+1.2,5.2,h,0,Math.PI,TAU);g.fill();g.fillStyle=`rgba(150,122,118,${.30*m})`;g.beginPath();g.ellipse(x-.6,y-h*.66,2.1,.55,0,0,TAU);g.fill()}g.restore()};
// What has dried is pale. mask is the machine itself, so that the mud lies only on metal
let buf=null;const muddy=paint=>{if(dirt<.02)return;const g=E.g,T=E.tank,q=tex(),[,,DPR]=E.size(),k=E.cam.s*DPR,w=Math.ceil(210*k),h=Math.ceil(150*k);buf??=canvas(1,1);if(buf.width!==w||buf.height!==h){buf.width=w;buf.height=h}const b=buf.getContext('2d');b.setTransform(1,0,0,1,0,0);b.globalCompositeOperation='copy';b.fillStyle='rgba(0,0,0,0)';b.fillRect(0,0,w,h);b.globalCompositeOperation='source-over';b.setTransform(k,0,0,k,100*k,130*k);paint(b);
 b.globalCompositeOperation='source-in';const C=canvas2(),c=C.getContext('2d'),M=canvas3(),m=M.getContext('2d'),s=clamp(dirt*5,0,4.99),i=s|0;
 // The coat thins from one stage to the next, and is gone below the line the water has reached
 m.globalCompositeOperation='copy';m.globalAlpha=s-i;m.drawImage(q.mud[i],0,0);m.globalAlpha=1;m.globalCompositeOperation='source-over';if(i)m.drawImage(q.mud[i-1],0,0);
 m.globalCompositeOperation='destination-out';for(const[e,a]of[[0,1],[5,.5],[10,.35]]){if(!LINE.some(v=>v>.5))break;m.globalAlpha=a;m.beginPath();m.moveTo(0,201);for(let x=0;x<=300;x+=5){const u=clamp((x/2-3)/12,0,12),j=Math.min(11,u|0),v=lerp(LINE[j],LINE[j+1],u-j);m.lineTo(x,(97-v)*2-(v>1?e+(hash(x*.31)-.5)*9+Math.sin(x*.09)*4:-12))}m.lineTo(300,201);m.fill()}m.globalAlpha=1;
 c.globalCompositeOperation='copy';c.globalAlpha=1;c.drawImage(M,0,0);c.globalCompositeOperation='multiply';const D=ease(dry*1.3);c.fillStyle=`rgb(${lerp(66,196,D)|0},${lerp(45,158,D)|0},${lerp(37,124,D)|0})`;c.fillRect(0,0,300,200);c.globalCompositeOperation='destination-in';c.drawImage(M,0,0);
 b.save();b.rotate(T.tilt||0);b.globalAlpha=.93;b.drawImage(C,-75,-97,150,100);b.restore();g.drawImage(buf,T.x-100,T.y-130,w/k,h/k)};
let c2=null,c3=null;const canvas2=()=>c2??=canvas(300,200),canvas3=()=>c3??=canvas(300,200);
// Ice grows in from the banks of a pool, and never reaches the middle. Called once the water is drawn
const pools=()=>{if(S.ice<.03)return;const g=E.g;g.save();for(const p of E.POOLS){if(!E.seen((p.a+p.b)/2,(p.b-p.a)/2))continue;const L=(p.b-p.a)*.34*ease(S.ice);for(const[e,d]of[[p.a+14,1],[p.b-14,-1]]){const q=g.createLinearGradient(e,0,e+d*L,0);q.addColorStop(0,'rgba(214,228,246,.92)');q.addColorStop(.7,'rgba(170,192,232,.72)');q.addColorStop(1,'rgba(150,174,226,.30)');g.fillStyle=q;g.beginPath();g.moveTo(e-d*4,5.5);for(let i=0;i<=8;i++)g.lineTo(e+d*L*i/8,5.4+hash(i+p.a)*.8);for(let i=8;i>=0;i--)g.lineTo(e+d*L*(i/8)*(.97+.03*hash(i)),9.5+(1-i/8)*3.4+hash(i*3+p.a)*1.8);g.closePath();g.fill();g.strokeStyle='rgba(246,250,255,.8)';g.lineWidth=1;g.beginPath();g.moveTo(e,5.4);g.lineTo(e+d*L*.96,5.6);g.stroke();g.strokeStyle='rgba(92,112,170,.5)';g.lineWidth=.7;for(let i=1;i<5;i++){const x=e+d*L*(i/5+.06*hash(i+p.b));g.beginPath();g.moveTo(x,5.8);g.lineTo(x+d*(3-6*hash(i*5)),11.5);g.stroke()}}}g.restore()};
// In front of the stones, and under the aim and everything that can be read
const front=()=>{const g=E.g,q=X;if(melts.length)drawMelt();if(S.wind+S.rain+S.frost<.01&&!flakes.length&&!silt.length&&!steam.length&&!spl.length)return;tex();g.save();
 const[x0,x1,y0]=E.frame();
 if(drops.length){const a=.95;for(const d of drops){const h=17*d.z,w=6.4*d.z;g.globalAlpha=a*clamp(d.z*.95-.15,0,1);g.drawImage(X.drop,d.x-w/2,d.y-h,w,h)}}
 for(const p of spl){const k=1-p.t/p.l;if(p.k==='pool'){const r=3+p.t*15;g.globalAlpha=k*.55;g.strokeStyle='#dfe2fb';g.lineWidth=.9;g.beginPath();g.ellipse(p.x,p.y+1.5,r,r*.14,0,0,TAU);g.stroke();continue}if(p.k==='run'){g.globalAlpha=.8;const h=6+p.vy*.045;g.drawImage(X.drop,p.x-p.r*1.6,p.y-h,p.r*3.2,h*1.1);continue}g.globalAlpha=k*.85;g.fillStyle=p.k==='field'?'#c9c0ff':'#d6d6ee';g.beginPath();g.ellipse(p.x,p.y,p.r,p.r*1.25,0,0,TAU);g.fill()}
 for(const p of silt){const k=p.t/p.l,r=p.r*(1+k*2.2),m=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r);m.addColorStop(0,'rgba(104,74,56,.55)');m.addColorStop(.5,'rgba(96,68,54,.26)');m.addColorStop(1,'rgba(90,64,52,0)');g.globalAlpha=Math.min(1,p.t*3)*(1-k)*.8;g.fillStyle=m;g.beginPath();g.ellipse(p.x,Math.max(p.y,8+r*.6),r*1.3,r*.6,0,0,TAU);g.fill()}
 for(const p of flakes){if(p.clod){const D=ease(p.d*1.3),a=p.a;g.globalAlpha=clamp((p.l-p.t)*1.2,0,1);g.fillStyle=`rgb(${lerp(44,150,D)|0},${lerp(30,118,D)|0},${lerp(26,92,D)|0})`;g.beginPath();for(let j=0;j<6;j++){const e=a+j/6*TAU,k=p.r*(.7+.5*hash(j+a));g.lineTo(p.x+Math.cos(e)*k,p.y+Math.sin(e)*k*.78)}g.closePath();g.fill();continue}g.globalAlpha=clamp((p.l-p.t)*4,0,1);g.fillStyle=p.mud?'#2b1d1a':'#b9946f';g.beginPath();p.mud?g.ellipse(p.x,p.y,p.r*.8+Math.hypot(p.vx,p.vy)*.012,p.r*.42,Math.atan2(p.vy,p.vx),0,TAU):g.ellipse(p.x,p.y,p.r,p.r*.72,p.t*5,0,TAU);g.fill()}
 for(const p of steam){const k=p.t/p.l,r=p.r*(1+k*2.6),m=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r);m.addColorStop(0,'rgba(226,216,220,.5)');m.addColorStop(.5,'rgba(206,198,210,.22)');m.addColorStop(1,'rgba(200,194,210,0)');g.globalAlpha=Math.min(1,p.t*5)*(1-k)*.62;g.fillStyle=m;g.beginPath();g.ellipse(p.x+Math.sin(p.s+p.t*2)*3,p.y,r,r*1.15,0,0,TAU);g.fill()}
 g.restore();
 if(S.wind>.01||S.frost>.01)screen((g,W,H)=>{const hz=E.horizon(),T=T0(),s=E.cam.s,c=E.cam.x*s;
  if(S.wind>0){const k=ease(S.wind);strip(X.veil,W,hz-118*s,W*1.1+300,150*s,k*.20,T*210+c);if(!E.calm){strip(X.sand,W,hz-66*s,620*s,74*s,k*.85,T*330+c);strip(X.sand,W,hz-120*s,820*s,128*s,k*.42,T*260+c+200)}}
  if(S.frost>0){const k=ease(S.frost);strip(X.mist,W,hz-44*s,W*1.2+300,74*s,k*.34,T*9+c);if(!E.calm)for(let i=0;i<22;i++){const u=hash(i*3.3),x=((u*W*1.3-c*.9+T*(3+u*5))%W+W)%W,y=hz*(.35+.62*hash(i*7.7))+Math.sin(T*.4+i)*9,b=Math.max(0,Math.sin(T*(.8+u)+i*2.1))**9;if(b>.03){g.globalAlpha=k*b*.9;g.fillStyle='#f2f7ff';g.beginPath();g.arc(x,y,.9+u*.6,0,TAU);g.fill()}}}})};
// How the light falls. The sun loses itself in cloud, reddens in dust and turns cold over a frost
const key=(a,b,c,d)=>{const{rain:r,wind:w,frost:f}=S,m=(v,k)=>v.map((x,i)=>x*(1+(k[i]-1)));return[a,m(b,[1-.50*r+.02*w-.16*f,1-.44*r-.16*w-.04*f,1-.28*r-.34*w+.20*f]),c,m(d,[1+.10*r+.20*w-.06*f,1+.10*r,1+.16*r-.20*w+.16*f])]};
return{S,noise:()=>sound()&&typeof sndB==='object'?sndB:null,get mud(){return mudOn()?under():0},bind:e=>{E=e},step,key,get look(){return[ease(S.wet),ease(S.ice),ease(S.wind),0]},back,mid,ground,lap,muddy,pools,front,drive,slide,press,burst,bake,melt,pose,drawLeans,drawSlabs,mudAt:x=>mudAt(x),
 // What is kept when the page is closed
 save:()=>({S:{...S},kind,left,next,dirt,dry,line:[...LINE].map(v=>Math.round(v)),rut:{...rut},crust:{...crust}}),
 load(o){if(!o)return;for(const k in S)if(Number.isFinite(o.S?.[k]))S[k]=clamp(o.S[k],0,1);if(force===null){kind=['rain','wind','frost'].includes(o.kind)?o.kind:'';left=+o.left||0;next=Number.isFinite(o.next)?o.next:200}dirt=clamp(+o.dirt||0,0,.7);dry=clamp(+o.dry||0,0,1);for(let i=0;i<13;i++)LINE[i]=+o.line?.[i]||0;rut={...o.rut};crust={...o.crust}},
 get spin(){return spin},get line(){return LINE},get wind(){return S.wind},get dirt(){return dirt},set:k=>{force=k;if(k!==null)kind=k},get kind(){return kind},
 reset(){rut={};crust={};dirt=dry=vx=0;LINE.fill(0);silt=[];melts=[];damp=[];drops=[];spl=[];flakes=[];steam=[];slabs.clear();if(E)for(const a of E.aliens){if(a.wxReach)a.reach=null;a.wx=null;a.wxReach=0}},jump(o){for(const k in o)if(k in S)S[k]=o[k];if('dirt'in o)dirt=o.dirt;if('dry'in o)dry=o.dry;if(o.rut)for(let x=o.rut[0];x<o.rut[1];x+=GW)rut[cell(x)]=1},get crust(){return crust},get slabs(){return slabs}}})();
