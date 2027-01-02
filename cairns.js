'use strict';
// The Cairns, from the drawing by Hedda the Amazing. A broad low body with a slab lying aslant on it and a dark stone balanced on that,
// two long arms that also serve as legs, two legs in front and three dark ones behind. The carvings differ from one to the next.
// Cairns.add(o) queues one of them. Cairns.render(g,o) lights the stones, cuts the carvings and sets the eyes. Nothing else in the game knows their shape.
window.Cairns=(()=>{
const TAU=Math.PI*2,rng=s=>()=>{s=(s*16807)%2147483647;return s/2147483647},SIZE=.92,lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Outlines traced from the drawing. One unit is about 9.5 of its pixels, and the ground is at 0
const F={body:[[-23.2,-52.1],[-12.1,-57.9],[-2.6,-59.5],[13.2,-58.4],[23.7,-48.9],[25.3,-42.1],[22.6,-35.3],[14.2,-32.1],[1.6,-28.4],[-14.2,-31.1],[-24.5,-36.8],[-25.6,-44.2]],
 slab:[[-27.4,-57.7],[-23.2,-61.6],[-15.5,-63.5],[-11.6,-67.2],[1,-68.1],[8.1,-64.7],[9.4,-57.5],[-2.6,-56.5],[-12,-54],[-23.7,-50.6]],top:[3.3,-72.3],mid:[3.4,-57.6,-2.2,-36.5],
 hip:[[-7.9,-38],[7.6,-38]],foot:[-14.2,12.4],arm:[[-22,-37],[22.5,-41]],hand:[[-39,-1.5],[46,-3]]};
const TOPS=[[[-8.2,-1.1],[-2.8,-6.9],[5.4,-7.4],[8.8,2.300],[5.1,7.2],[-6.5,4.6]],[[-7.5,-3],[0,-8],[7,-5],[8.5,3],[2,7],[-7,5.500]],[[-9.500,0],[-5,-5.500],[4,-6.500],[9.500,-2],[7,5],[-5,5.500]],[[-6,-5.500],[3,-9],[7.500,-3],[6,6],[-3,7],[-7.500,2]],[[-7.800,-4],[-1,-6.500],[7.800,-5],[8,4],[0,7.500],[-6.500,5]]];
const bend=(ax,ay,bx,by,A,B,side)=>{let dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy)||.01;const m=clamp(d,Math.abs(A-B)*1.03,(A+B)*.99);dx*=m/d;dy*=m/d;d=m;const u=(A*A-B*B+d*d)/(2*d),h=Math.sqrt(Math.max(0,A*A-u*u))*side;return[ax+dx/d*u-dy/d*h,ay+dy/d*u+dx/d*h,ax+dx,ay+dy]};
let L=[[],[]],M=[[],[]],D=[];const was=new Map();
// Where each one looks. Mostly its eyes rest. Now and then it glances at something, each in its own time, and sometimes a slow blink goes with the change.
// The game says once a frame what there is to see. art is ART-0 (stirring when it has just moved), sky is which way Gabbro lies, grief is when ART-0 is lost and nobody looks anywhere else, and tell() is for news, such as a shot or a falling stone
let SEE={now:0,still:true,art:null,stir:0,sky:null},news=null,told=0;
const see=o=>{SEE=o},tell=(at,near=900)=>{news={n:++told,at,near}},R=(a,b)=>a+Math.random()*(b-a);
const towards=(m,x,y)=>{const u=x-m.x,v=y-m.y,d=Math.hypot(u,v)||1,k=d/(d+60);return[u/d*k,v/d*k]};
const glance=(m,o,now)=>{const W=[['aside',1.5,()=>m.to]],A=SEE.art;if(A)W.push(['art',now-SEE.stir<4?4:1.8,()=>towards(m,A.x,A.y)]);else W.push(['out',1.5,()=>[0,.05]]);if(SEE.sky){const S=SEE.sky;W.push(['sky',1.3,()=>SEE.sky||S])}if(o.carry>.5)W.push(['load',3,()=>[0,-.8]]);
 let n=null,near=520;for(const[K,q]of was){const e=q.m;if(!e||e===m||now-e.now>.3)continue;const d=Math.hypot(e.x-m.x,e.y-m.y);if(d>8&&d<near*R(.6,1.3)){near=d;n=e}}if(n)W.push(['friend',n.sing>.2?5:2.6,()=>towards(m,n.x,n.y)]);
 for(const w of W)if(w[0]===m.was)w[1]*=.25;let r=Math.random()*W.reduce((v,w)=>v+w[1],0),w=W[0];for(const q of W)if((r-=q[1])<=0){w=q;break}
 m.was=w[0];m.to=w[0]==='aside'?[(Math.random()<.5?-1:1)*R(.55,.95),R(-.25,.45)]:m.to;m.at=w[2];m.till=now+(w[0]==='sky'?R(2,4.2):R(1.1,2.8));m.rests=0};
const rest=(m,o,now)=>{const b=o.rest||(SEE.art?[clamp((SEE.art.x-m.x)/900,-.35,.35),.05]:[0,.05]),p=[b[0]+R(-.3,.3),b[1]+R(-.08,.22)];m.at=()=>p;m.till=now+R(2.4,6.5);m.rests=1};
const mind=(st,o,X,Y,dir)=>{const now=SEE.now,m=st.m||(st.m={now:-99,nx:0,to:[0,0]}),dt=now-m.now,fresh=!(dt>=0&&dt<.6),old=m.at;m.now=now;m.x=X;m.y=Y;m.sing=o.sing||0;
 if(fresh){rest(m,o,now);m.till=now+R(.3,5);m.heard=told;m.due=0;m.busy=now+R(0,2);m.blink=now+R(1,6);m.shut=0;m.lid=0;m.a=m.g=null}
 if(news&&m.heard!==news.n){m.heard=news.n;if(now>m.busy&&!m.due&&Math.random()<.85){const[x,y]=news.at(),d=Math.hypot(x-X,y-Y);if(d<news.near){m.due=now+R(.1,.55);m.what=news.at}}}
 if(m.due&&now>m.due){const f=m.what;m.due=0;m.at=()=>towards(m,...f());m.till=now+R(1.2,2.4);m.busy=m.till+R(1.5,4);m.rests=0;m.was='news'}
 else if(now>m.till){if(m.rests)glance(m,o,now);else rest(m,o,now)}
 const g=o.walk?[dir*.9,.1]:o.gaze_||(SEE.grief&&SEE.art?towards(m,SEE.art.x,SEE.art.y+30):m.at());
 // A large change of gaze sometimes goes under a slow blink
 if(m.at!==old&&m.g&&!o.gaze_&&Math.hypot(g[0]-m.g[0],g[1]-m.g[1])>.6&&Math.random()<.4){m.shut=now+.30;m.slow=1;m.blink=now+R(3,8)}
 if(now>m.blink){m.slow=Math.random()<.2;m.shut=now+(m.slow?.34:.12);m.blink=now+R(2.8,8)}
 const e=fresh?1:1-Math.exp(-dt*13);m.a=m.a?[lerp(m.a[0],g[0],e),lerp(m.a[1],g[1],e)]:g;m.g=m.g?[lerp(m.g[0],m.a[0],e),lerp(m.g[1],m.a[1],e)]:g;
 const c=o.doze?1:o.mood!=='scared'&&now<m.shut?1:0;m.lid=lerp(m.lid,c,fresh?1:1-Math.exp(-dt*(o.doze?5:m.slow?9:18)));return m};
// dark (0 to 1) keeps it in the shadows, with its eyes still catching the light.
// push (-1 or 1, leaning on something), doze and wob (the top stone rocking, 0 to 1) are for quiet moments.
// knock {u, k} has it strike a standing stone with one it holds. u is how high the held one is (0 touching), k how far the standing one is out of the ground.
// reach [[x,y],[x,y]] moves an arm (null leaves it), top [dx,dy,turn] moves the top stone, and pebble (0 or 1) puts a small stone in that hand.
// o holds x, y, s, key (any number that is its own), t, up (0 crouched to 1), col and sing (the note it sings), mood (look, sing, happy, scared), carry, walk, phase, gaze [x,y], back, gone
const add=o=>{let gaze=o.gaze_||o.rest||o.gaze||[0,0];const{x,y,key:K,t=0,up=1,sing=0,mood='look',carry=0,walk=0,col='#a99bff'}=o,s=o.s*SIZE,q=rng(Math.floor(Math.abs(K)*7919)+11),seed=q(),flip=q()<.35?-1:1,hp=mood==='happy',sc=mood==='scared',lit=clamp(sing,0,1),dark=o.dark||0;
 const stone=(layer,P,c,a,r,tone,sd)=>L[layer].push([P.map(p=>({x:x+p[0]*s,y:y+p[1]*s})),{c:{x:x+c[0]*s,y:y+c[1]*s},a,r:r*s,round:.07,rough:.42*s,seed:(seed+sd*.137)%1,mat:7,foot:[y+(o.lift||0),15*s],tint:o.blue?[tone*lerp(1,.62,o.blue)*(1-dark),tone*lerp(1,.76,o.blue)*(1-dark*.97),tone*lerp(1,1.42,o.blue)*(1-dark*.84)]:o.iron?[tone*1.25*(1-dark),tone*.86*(1-dark),tone*.74*(1-dark)]:[tone*(1-dark),tone*(1-dark*.97),tone*(1-dark*.9)],glow:[0,0,0,0]}]);
 // The shadow one stone throws on those behind it. dx and dy are how far it falls, away from the sun
 const SX=-Math.sign((window.Paint&&Paint.sun||[1])[0]||1),cast=(P,dx,dy,soft,k)=>L[0].push([P.map(p=>({x:x+(p[0]+SX*dx)*s,y:y+(p[1]+dy)*s})),{c:{x,y},r:soft*s,round:0,rough:0,mat:9,glow:[0,0,0,k]}]);
 if(o.gone){const k=clamp(o.gone,0,1);[[F.body,.72],[F.slab,.8],[TOPS[0],1],[TOPS[1],.8],[TOPS[2],.9]].forEach(([P,z],i)=>{const cx=P.reduce((v,p)=>v+p[0],0)/P.length,cy=P.reduce((v,p)=>v+p[1],0)/P.length,X=(i-2)*25*k,Y=-9-(4-i)*13*(1-k),a=i*k*.8,ca=Math.cos(a),sa=Math.sin(a);stone(0,P.map(p=>{const u=(p[0]-cx)*z,v=(p[1]-cy)*z;return[X+u*ca-v*sa,Y+u*sa+v*ca]}),[X,Y],a,7,i===2?.3:1,i)});return}
 const st=was.get(K)||{},dt=t-(st.t??-99),snap=!(dt>=0&&dt<.5),e=snap?1:1-Math.exp(-dt*(sc||st.fr>.05?4:9)),ez=snap?1:1-Math.exp(-dt*2.5),fr=st.fr=lerp(st.fr??0,sc?1:0,ez),phase=o.phase||0,dir=walk&&!snap&&phase!==st.ph?Math.sign(phase-st.ph):st.dir||0,mi=SEE.still?null:mind(st,o,x,y-48*s,dir);if(mi)gaze=mi.g;const gz=st.gz=lerp(st.gz??gaze[0],gaze[0]*(o.gaze_?1:.7),ez);
 const breathe=walk?-Math.abs(Math.sin(phase))*1.6:Math.sin(t*1.5+K)*.6,sp=lerp(.62,1,up),low=(1-sp)*44+fr*(o.cower?7:4),
  // In a frost they hug themselves and shiver slightly for a moment, each in its own time, and then are still
  cold=walk?0:o.cold||0,cu=(t*(.135+.03*Math.abs(Math.sin(K*9.1)))+Math.abs(Math.sin(K*4.7))*7)%1,chill=cold?cold*(cu<.15?Math.sin(cu/.15*Math.PI)**2:0)*(Math.sin(t*37+K)*.75+Math.sin(t*51+K*3)*.25):0,
  // Nobody shivers anywhere else. In the chime game and the song each one leans and shifts its weight slowly, in its own time
  sway=o.sway&&!walk?Math.sin(t*(.42+.16*Math.abs(Math.sin(K*7.3)))+K*5)*.7+Math.sin(t*.23+K*11)*.3:0,tilt=(walk?Math.sin(phase)*.03+dir*.03:Math.sin(t*.8+K)*.02+gz*.05+sway*.05)+(hp?Math.sin(t*5+K)*.035:0)+(o.push||0)*.10+(o.lean||0)*.13+chill*.006+(o.doze?.07+Math.sin(t*2)*.015:0),dx=walk?0:gz*1.5+sway*2.2,py=-44;
 const ca=Math.cos(tilt),sa=Math.sin(tilt),at=(u,v)=>[dx+u*ca-(v-py)*sa,py+low+breathe+u*sa+(v-py)*ca];
 const mass=(layer,P,r,tone,sd,sh)=>{const Q=P.map(p=>at(...p)),c=[0,1].map(k=>Q.reduce((v,p)=>v+p[k],0)/Q.length);if(sh)for(const a of sh)cast(Q,...a);stone(layer,Q,c,tilt,r,tone,sd)};
 const mark=(layer,P,w=.62)=>M[layer].push({P:P.map(p=>({x:x+p[0]*s,y:y+p[1]*s})),w:w*s,lit,col,dark});
 // A limb is two tapering stones. The marks that come with it run along the lower one
 const limb=(layer,A,B,la,lb,w,side,tone,sd,cut)=>{const[ex,ey,fx,fy]=bend(...A,...B,la,lb,side);
  const seg=(x0,y0,x1,y1,w0,w1,k,end)=>{const a=Math.atan2(y1-y0,x1-x0),n=Math.hypot(x1-x0,y1-y0),c=Math.cos(a),d=Math.sin(a),T=(u,v)=>[x0+u*c-v*d,y0+u*d+v*c];if(layer)cast([[-w0*.42,-w0*.45],[n,-w1*.4],[n,w1*.4],[-w0*.42,w0*.45]].map(p=>T(...p)),3.4,2.6,3.6,.72);stone(layer,[[-w0*.28,-w0*.3],[w0*.1,-w0*.5],[n*.5,-(w0+w1)*.262],[n-w1*.1,-w1*.5],[n+end*.8,-w1*.28],[n+end,w1*.22],[n-w1*.05,w1*.5],[n*.5,(w0+w1)*.245],[w0*.1,w0*.5],[-w0*.3,w0*.25]].map(p=>T(...p)),T(n/2,0),a,Math.min(w0,w1)*.5,tone*k,sd+k);return[T,n,w1]};
  seg(...A,ex,ey,w[0],w[1],.95,w[1]*.3);const[T,n,w1]=seg(ex,ey,fx,fy,w[1],w[2],1,w[2]*.18);if(fy>-5&&(o.lift||0)<18)D.push([x+(fx+SX*1.2)*s,y+(o.lift||0)+.4*s,w[2]*.95*s,clamp(1+fy/5,0,1)*.62*(1-(o.lift||0)/18)]);
  const h=v=>v*w[1]*.5;if(cut===1)for(const i of[0,1,2])mark(layer,[T(n*(.34+i*.1),h(-.5)),T(n*(.27+i*.1),h(.5))],.6);if(cut===1)for(const v of[-.2,.2])mark(layer,[T(n*.25,h(v)),T(n*.58,h(v*1.1))],.6);
  if(cut===2)for(let i=0;i<4;i++){const z=.62-i*.11;mark(layer,[-1,-.5,0,.5,1].map(v=>T(n*(.24+i*.13)+(1-v*v)*1.5,h(v*z))),.65)}
  if(cut===3)for(const[v,a,b]of[[-.45,.3,.6],[-.12,.22,.82],[.2,.26,.8],[.5,.44,.72]])mark(layer,[T(n*a,h(v)),T(n*b,h(v*.8))],.65);
  if(cut===4)for(let i=0;i<4;i++){mark(layer,[T(n*(.18+i*.07),h(-.55)),T(n*(.28+i*.07),h(.5))],.55);mark(layer,[T(n*(.30+i*.07),h(-.5)),T(n*(.18+i*.07),h(.55))],.55)}};
 const gait=(i,len=7)=>{if(!walk)return[0,0];const p=phase+i*Math.PI;return[Math.cos(p)*len,-Math.max(0,-Math.sin(p))*6]};
 // Three dark legs behind
 [[-13,-34,-20,0],[1.5,-32,2,1],[16,-35,24,0]].forEach(([hx,hy,fx,ph],i)=>{const[gx,gy]=gait(ph+(i===1?0:1),6);limb(0,at(hx,hy),[fx+gx,-.9+gy],16,16.5,[9,8.600,8],fx<0?1:-1,.24,20+i*2)});
 // Arms. They stand on the ground at rest, rise in greeting and song, and hold the top stone steady in fear
 const cuts=[[1,2,4,3],[3,4,2,1],[4,1,3,2],[2,3,1,4]][q()*4|0],arms=[-1,1].map((d,i)=>{const[sx,sy]=at(...F.arm[i]),[rx,ry]=[F.hand[i][0]*(1-.20*cold),F.hand[i][1]],[gx,gy]=gait(i,8);let X=rx+gx,Y=ry+.6+gy,hi=0;const r=i?1:0;
  if(o.knock&&d===flip){const u=o.knock.u;X=lerp(39,50,u);X*=d;Y=lerp(-20.5,-50,u)+low*.4;hi=1}else if(o.reach?.[i]){X=o.reach[i][0];Y=o.reach[i][1]+(o.reach[i][2]?0:low*.5);hi=1}else if(o.push){X=o.push*(d===o.push?37:25);Y=(d===o.push?-54:-43)+low+Math.sin(phase)*1.5;hi=1}else if(carry){X=lerp(X,d*19,carry);Y=lerp(Y,-88+low,carry);hi=carry}else if(hp){const big=d===flip;X=d*(big?43+Math.sin(t*7+K)*6:45);Y=big?-76+low:-52+low+Math.sin(t*3.5+K)*3;hi=1}else if(sc){X=d*6.5+3;Y=-69+low;hi=2}else if(lit>.15&&!o.knock){const z=Math.min(1,lit*1.5);X=lerp(X,d*47,z);Y=lerp(Y,-58+low+Math.sin(t*2.200+K+d)*3,z);hi=z}
  const S='a'+i,v=st[S]||[X,Y,hi],sure=o.knock&&d===flip||o.reach?.[i],z=sure?Math.max(e,o.knock?.75:o.reach?.[i]?.[2]?1:.3):e,N=[lerp(v[0],X,z),lerp(v[1],Y,z),lerp(v[2],hi,z)];st[S]=N;return{d,A:[sx,sy],B:[N[0],N[1]],up:N[2],i}});
 const arm=(a,layer)=>{const high=a.B[1]<a.A[1]+4;limb(layer,a.A,a.B,13,33,[8.600,8.800,6.400],high?a.d:-a.d,.97,30+a.i*3,cuts[a.i?3:0])};
 for(const a of arms)if(a.up<=.5)arm(a,0);
 // Slab, top stone and body. The top stone sits still, and shifts a very little when a Cairn is afraid.
 const top=()=>{const P=TOPS[(q2*5)|0];let r=(q3-.5)*.5-chill*.065+fr*Math.sin(t*1.1+K)*.05+(o.wob||0)*Math.sin(t*9)*.13;const[tx,ty,tr]=o.top||[0,0,0];r+=tr;mass(0,P.map(([u,v])=>[tx+F.top[0]+(u*Math.cos(r)-v*Math.sin(r)),ty+F.top[1]+u*Math.sin(r)+v*Math.cos(r)]),8,.30,3,[[2.6,3.2,2.8,.62]])},q2=q(),q3=q();
 mass(0,chill?F.slab.map(([u,v])=>[u+chill*.72,v+chill*(u+9)*.022]):F.slab,6,.86,1);top();mass(0,F.body,15,1,2,[[0,0,2.6,.42],[3,6.5,5,.55]]);const face=F.body.map(p=>at(...p));
 const held=(a,z,sd)=>{const c=[a.B[0]+a.d*1.5,a.B[1]+2];stone(1,TOPS[sd%5].map(([u,v])=>[c[0]+u*z,c[1]+v*z]),c,.3*a.d,6*z,.42,50+sd)};
 if(o.knock){const k=o.knock.k,X=flip*39,Y=13*(1-k);stone(1,[[-8,1],[-7.5,-9],[-5.5,-14.5],[1,-15.5],[6.5,-13.5],[8,-5],[8.5,1]].map(([u,v])=>[X+u,Math.min(1,v+Y)]),[X,-7],0,7,.62,61)}
 for(const a of arms)if(a.up>.5){arm(a,1);if(o.knock&&a.d===flip)held(a,.62*o.knock.k,1);else if(o.pebble===a.i)held(a,.55,3)}
 // Body carvings. Waves on one side, zigzags on the other, a double line down the middle
 const cv=P=>{mark(0,P.map(p=>at(...p)));M[0][M[0].length-1].clip=face.map(p=>({x:x+p[0]*s,y:y+p[1]*s}))},n1=3+(q()*3|0),n2=1+(q()<.85),rmax=10.500;
 const W=(m,k)=>{for(let i=0;i<k;i++){const R=(i+1.1)*rmax/k,P=[];for(let j=0;j<=18;j++){const a=-.12+j/18*1.72,r=R+Math.sin(j*1.15+i*.6)*Math.min(1,.35+R*.06);P.push([m*(-23.300+Math.cos(a)*r*1.040),-53.800+Math.sin(a)*r*1.2+(1-Math.cos(a))*.6])}cv(P.filter(p=>Math.abs(p[0])<24.600&&p[1]>-52.500-Math.max(0,(24-Math.abs(p[0])))*.42))}};
 const Z=(m,k)=>{const V=[[16.800,-52.400],[18.600,-49.500],[15.800,-46.300],[18.600,-43.200],[15.600,-40],[18,-36]],U=[[20.300,-49.500],[22.800,-46.900],[20.300,-43.900],[22.600,-41.200],[20.400,-38]];cv(V.map(p=>[m*p[0],p[1]]));if(k>1)cv(U.map(p=>[m*p[0],p[1]]))};
 W(flip,n1);Z(flip,n2);{const[a,b,c,d]=F.mid;for(const o of[-.9,.9])cv([[a+o,b],[lerp(a,c,.5)+o+.2,lerp(b,d,.5)],[c+o,d]])}
 // Front legs stand before the body
 F.hip.forEach((h,i)=>{const[gx,gy]=gait(i,7);limb(1,at(...h),[F.foot[i]+gx,gy],19.4,18.8,[11.400,10,7.200],i?-1:1,1.02,40+i*3,cuts[1+i])});
 {const away=o.cower&&!walk?clamp(Math.sin(t*.5+K*3)*3,0,1)*fr:0,g=walk&&!mi?[dir*.9,.1]:away?[lerp(gaze[0],gaze[0]<0?.8:-.8,away),lerp(gaze[1],.6,away)]:gaze;M[0].push({eyes:[[-10.300,-48,5.700,3.250,.03],[8.500,-48,5.700,3.250,-.03]].map(([u,v,a,b,r])=>{const p=at(u,v);return{x:x+p[0]*s,y:y+p[1]*s,a:a*s,b:b*s*(sc?1.22:hp?.78:1),r:r+tilt}}),g,hp,sc,dark,t,seed:Math.abs(K),lid:Math.max(mi?mi.lid:0,(v=>st.lid=lerp(st.lid??v,v,snap?1:1-Math.exp(-dt*16)))(!mi&&o.doze||o.cower&&(t*.3+K*3)%2<.3?1:0)),s,lit,col})}
 st.t=t;st.ph=phase;st.dir=dir;was.set(K,st)};
const stroke=(g,m,c,w,o=0)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();m.P.forEach((p,i)=>i?g.lineTo(p.x+o,p.y+o):g.moveTo(p.x+o,p.y+o));g.stroke()};
// The Cairns' eyes. Each is grown in stone. The pictures are made once for each eye, and only the part that shows where it looks is moved
const Eyes=(()=>{const W=216,H=148,TAU=Math.PI*2,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(v,a=0,b=1)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mx=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),G=(v,w)=>Math.exp(-v*v/(w*w));
const hs=(x,y,s=0)=>{const v=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return v-Math.floor(v)},ns=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),u=sm(x-i),v=sm(y-j);return(hs(i,j,s)*(1-u)+hs(i+1,j,s)*u)*(1-v)+(hs(i,j+1,s)*(1-u)+hs(i+1,j+1,s)*u)*v},fb=(x,y,s,n=4)=>{let q=0,a=.5,t=0;for(let i=0;i<n;i++){q+=a*ns(x,y,s+i);t+=a;x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return q/t};
// The same almond as ever
const B=[[-1,.10,-.72,-1.02,-.2,-1.12,.1,-1.08],[.1,-1.08,.6,-1.02,.86,-.5,1,-.02],[1,-.02,.72,.92,.2,1.12,-.1,1.08],[-.1,1.08,-.6,1,-.84,.6,-1,.10]],R=1.754,path=(g,a,b)=>{g.moveTo(-a,b*.1);for(const q of B)g.bezierCurveTo(q[2]*a,q[3]*b,q[4]*a,q[5]*b,q[6]*a,q[7]*b);g.closePath()};
const PT=[];for(const q of B)for(let i=0;i<11;i++){const t=i/11,c=1-t,f=k=>c*c*c*q[k]+3*c*c*t*q[k+2]+3*c*t*t*q[k+4]+t*t*t*q[k+6];PT.push([f(0)*R,f(1)])}
// How far inside the edge each place is (in units of the eye's half height), and which way the edge lies
let SD=null;const field=()=>{if(SD)return SD;SD=new Float32Array(W*H*3);for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k+=3){const x=((i+.5)/W*3-1.5)*R,y=(j+.5)/H*3.6-1.8;let m=9,gx=0,gy=0,c=false;for(let n=0,l=PT.length-1;n<PT.length;l=n++){const[a,b]=PT[l],[p,q]=PT[n],ex=p-a,ey=q-b,t=cl(((x-a)*ex+(y-b)*ey)/(ex*ex+ey*ey)),dx=a+ex*t-x,dy=b+ey*t-y,d=Math.hypot(dx,dy);if(d<m){m=d;gx=dx;gy=dy}if((b>y)!==(q>y)&&x<a+(y-b)/(q-b)*ex)c=!c}SD[k]=c?m:-m;const l=(m||1)*(c?1:-1);SD[k+1]=gx/l;SD[k+2]=gy/l}return SD};
const pic=f=>{const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d'),I=q.createImageData(W,H),S=field();for(let j=0,k=0;j<H;j++)for(let i=0;i<W;i++,k++){const o=f((i+.5)/W*3-1.5,(j+.5)/H*3.6-1.8,S[k*3],S[k*3+1],S[k*3+2]);if(o)for(let n=0;n<4;n++)I.data[k*4+n]=255*cl(o[n])}q.putImageData(I,0,0);return c};
const edge=d=>sm(d,-.02,.07);
// Polished dark stone. A deeper place in it follows what it looks at
const kind=s=>({back:pic((u,v,d,nx,ny)=>{if(d<-.03)return;const c=cl(d/.85),g=fb(u*13,v*9,s),q=.120+.125*sm(v*.8+.4)+.08*(g-.5)+(hs(Math.floor(u*60),Math.floor(v*34),s)>.985?.10*c:0);return[q*1.06,q*.96,q*1.10,edge(d)]}),move:pic((u,v)=>[.018,.014,.026,sm(1.02-Math.hypot(u*1.42,v*.90),0,.50)*.94]),gx:.42,gy:.36});
// What the stone round the eye does. It folds over the top, dips at the edge and catches light on the lower lip, and it is chipped and grained
const shade=s=>pic((u,v,d,nx,ny)=>{const up=sm(.5-v*.85),dn=1-up,g=fb(u*9,v*7,s+20),ch=fb(u*4,v*3.4,s+21);if(d>0){const k=.86*(1-sm(d,0,.30+.34*up))*(.25+.85*up)+.30*(1-sm(d,0,.16));return[.012,.008,.018,k]}const e=-d,k=.60*G(e,.085+.10*up+.05*ch)*(.45+.55*up)+.34*up*G(e-.34-.06*ch,.085)*(.5+g)+.20*(1-sm(e,0,.62))*(.6+.8*g)+(ch>.60&&e<.30?.30*sm(ch,.60,.70)*(1-e/.30):0);return[.03,.018,.035,k]}),
 lip=s=>pic((u,v,d,nx,ny)=>{if(d>0)return;const e=-d,up=sm(-v*1.1,.35,1),dn=sm(v*1.1,.18,.9),g=fb(u*12,v*9,s+30);return[.93,.84,.80,(dn*.52*G(e-.17,.085)+up*.20*G(e-.19,.07))*(.35+1.1*g)]});
const store=new Map(),get=s=>{let q=store.get(s);if(!q){if(store.size>60)store.clear();store.set(s,q={...kind(s),shade:shade(s),lip:lip(s)})}return q};
// e is where it is, m how it feels and where it looks, lid runs from 0 (open) to 1 (shut)
const draw=(g,e,m,i,lid=0)=>{const s=+(((m.seed||0)*17.3+i*5.1)%97).toFixed(2),q=get(s),a=e.a*1.11,b=e.b*1.12,z=1-m.dark*.72,put=(c,x=0,y=0)=>g.drawImage(c,x-a*1.5,y-b*1.8,a*3,b*3.6),sun=window.Paint&&Paint.sun||[.7,.4],k=sun[0]<0?-1:1,gx=cl(m.g[0],-1,1),gy=cl(m.g[1],-1,1);
 const L=Math.max(lid,m.hp?.10:.05),y0=-b*1.14+L*b*2.26,bow=b*(.62*(L-.28)),line=()=>{g.moveTo(-a*1.1,y0+(b*.12-y0)*.75*(L>.5?1:.6));g.quadraticCurveTo(0,y0+bow,a*1.1,y0+(0-y0)*.75*(L>.5?1:.6))};
 const A0=g.globalAlpha,M=g.getTransform(),far=1-sm(a*Math.hypot(M.a,M.b),9,38),up=1+.85*far,zz=(1-m.dark*.30)*(1+.45*far);
 if(L<.97){g.save();g.beginPath();line();g.lineTo(a*1.1,b*1.3);g.lineTo(-a*1.1,b*1.3);g.closePath();g.clip();
  put(q.back);
  g.beginPath();path(g,a*.985,b*.985);g.clip();
  put(q.move,gx*q.gx*a,gy*q.gy*b);
  if(m.dark>.02){g.fillStyle=`rgba(6,4,9,${m.dark*.74})`;g.fillRect(-a*1.1,-b*1.3,a*2.2,b*2.6)}
  g.globalCompositeOperation='lighter';
  // The sky lies across the top of the curve, and the sun is a soft place on the side it comes from. No two eyes hold it quite alike
  {const j=hs(s,1)-.5,R2=(x,y,w,h,c,o)=>{g.save();g.globalAlpha=Math.min(1,A0*zz*o);g.translate(x,y);g.rotate(k*-.35+j*.25);g.scale(w,h);const f=g.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,`rgba(${c},1)`);f.addColorStop(.35,`rgba(${c},.5)`);f.addColorStop(1,`rgba(${c},0)`);g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()};
   R2(-k*a*.18+gx*a*.16,-b*.50+gy*b*.10,a*.62,b*.36,'140,128,206',.36+.16*m.dark);R2(k*a*(.30+j*.10)+gx*a*.40,-b*(.28+j*.10)+gy*b*.34,a*.20*up,b*.27*up,'255,226,200',.74);
   // Away from where it looks, the stone is less deep and a little light comes back through it
   const w=Math.min(1,Math.hypot(gx,gy));if(w>.15)R2(-gx*a*.62,-gy*b*.62,a*(.34+.5*Math.abs(gy)),b*(.34+.62*Math.abs(gx)),'150,128,140',.55*(w-.15)*(1-.5*m.dark));R2(k*a*.50,b*.52,a*.34,b*.16,'214,130,96',.22)}
  g.restore()}
 // The lid is the same stone as the face, so it is the face showing, with a shadow under its edge
 g.save();if(L>.12){g.save();g.beginPath();path(g,a*1.03,b*1.03);g.clip();g.lineCap='round';for(const[w,o]of[[.52,.20],[.28,.28],[.11,.45]]){g.beginPath();line();g.lineWidth=b*w;g.strokeStyle=`rgba(8,5,10,${o})`;g.stroke()}g.translate(0,-b*.16);g.beginPath();line();g.lineWidth=b*.12;g.strokeStyle=`rgba(236,220,214,${.20*z})`;g.stroke();g.restore()}
 g.globalAlpha=A0*(L>.5?1-(L-.5)*.9:1);put(q.shade);g.globalAlpha=A0*z;put(q.lip);g.restore()};
return{draw}})();
// A cut made by hand. It starts and ends thin, and is never quite the same width
const cut=(g,m)=>{const P=m.P,n=P.length,a=[],b=[];let T=0;const d=[0];for(let i=1;i<n;i++)d.push(T+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y));
 const at=u=>{let i=1;while(i<n-1&&d[i]<u)i++;const k=(u-d[i-1])/((d[i]-d[i-1])||1),p=P[i-1],q=P[i];return[p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,(q.x-p.x)/((d[i]-d[i-1])||1),(q.y-p.y)/((d[i]-d[i-1])||1)]};
 const N=Math.max(6,Math.min(22,n*3)),h=(P[0].x*0+T*7.3+n)%6;for(let i=0;i<=N;i++){const t=i/N,[x,y,c,s]=at(T*t),w=m.w*.62*(.30+.70*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,.04+t*.92))),.55))*(1+.15*Math.sin(t*9+h)+.06*Math.sin(t*23+h*2));a.push([x-s*w,y+c*w]);b.push([x+s*w,y-c*w])}
 return[...a,...b.reverse()]};
const fillCut=(g,Q,c,x=0,y=0)=>{g.fillStyle=c;g.beginPath();Q.forEach((p,i)=>i?g.lineTo(p[0]+x,p[1]+y):g.moveTo(p[0]+x,p[1]+y));g.closePath();g.fill()};
// o holds paint (the lit pass, given a list of stones) and plain (true where WebGL is missing)
const render=(g,o)=>{for(const[x,y,w,a]of D){g.save();g.translate(x,y);g.scale(1,.24);const q=g.createRadialGradient(0,0,w*.3,0,0,w*1.5);q.addColorStop(0,`rgba(5,3,6,${a})`);q.addColorStop(1,'rgba(5,3,6,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,w*1.5,0,TAU);g.fill();g.restore()}D=[];
 for(const k of[0,1]){if(!L[k].length)continue;if(o.plain)for(const[v,s]of L[k]){const c=90*s.tint[0]+14;g.fillStyle=`rgb(${c*1.03|0},${c*.94|0},${c*1.07|0})`;g.beginPath();v.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fill()}else o.paint(L[k]);
  g.save();g.lineJoin=g.lineCap='round';for(const m of M[k]){if(m.eyes){m.eyes.forEach((e,i)=>{g.save();g.translate(e.x,e.y);g.rotate(e.r);Eyes.draw(g,e,m,i,m.lid);g.restore()});continue}
   if(m.clip){g.save();g.beginPath();m.clip.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.clip()}
   {const Q=cut(g,m),z=m.w*.55,X=(window.Paint&&Paint.sun||[1])[0]<0?1:-1;g.globalAlpha=1-m.dark*.9;stroke(g,m,'#0d081126',m.w*2.1);fillCut(g,Q,'#f0dccb58',X*z,z*.9);fillCut(g,Q,'#140d18e0');g.globalAlpha=1}
   if(m.lit>.15){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=m.lit*.10;stroke(g,m,m.col,m.w*3);g.globalAlpha=m.lit*.5;stroke(g,m,m.col,m.w*.9);g.restore()}if(m.clip)g.restore()}g.restore()}
 L=[[],[]];M=[[],[]]};
// Which side it strikes on
const side=K=>{const q=rng(Math.floor(Math.abs(K)*7919)+11);q();return q()<.35?-1:1};
return{add,render,side,see,tell,get minds(){return was}}})();
