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
// dark (0 to 1) keeps it in the shadows, with its eyes still catching the light.
// push (-1 or 1, leaning on something), doze and wob (the top stone rocking, 0 to 1) are for quiet moments.
// knock {u, k} has it strike a standing stone with one it holds. u is how high the held one is (0 touching), k how far the standing one is out of the ground.
// reach [[x,y],[x,y]] moves an arm (null leaves it), top [dx,dy,turn] moves the top stone, and pebble (0 or 1) puts a small stone in that hand.
// o holds x, y, s, key (any number that is its own), t, up (0 crouched to 1), col and sing (the note it sings), mood (look, sing, happy, scared), carry, walk, phase, gaze [x,y], back, gone
const add=o=>{const{x,y,key:K,t=0,up=1,sing=0,mood='look',carry=0,walk=0,gaze=[0,0],col='#a99bff'}=o,s=o.s*SIZE,q=rng(Math.floor(Math.abs(K)*7919)+11),seed=q(),flip=q()<.35?-1:1,hp=mood==='happy',sc=mood==='scared',lit=clamp(sing,0,1),dark=o.dark||0;
 const stone=(layer,P,c,a,r,tone,sd)=>L[layer].push([P.map(p=>({x:x+p[0]*s,y:y+p[1]*s})),{c:{x:x+c[0]*s,y:y+c[1]*s},a,r:r*s,round:.07,rough:.42*s,seed:(seed+sd*.137)%1,mat:7,foot:[y+(o.lift||0),15*s],tint:o.blue?[tone*lerp(1,.62,o.blue)*(1-dark),tone*lerp(1,.76,o.blue)*(1-dark*.97),tone*lerp(1,1.42,o.blue)*(1-dark*.84)]:o.iron?[tone*1.25*(1-dark),tone*.86*(1-dark),tone*.74*(1-dark)]:[tone*(1-dark),tone*(1-dark*.97),tone*(1-dark*.9)],glow:[0,0,0,0]}]);
 // The shadow one stone throws on those behind it. dx and dy are how far it falls, away from the sun
 const SX=-Math.sign((window.Paint&&Paint.sun||[1])[0]||1),cast=(P,dx,dy,soft,k)=>L[0].push([P.map(p=>({x:x+(p[0]+SX*dx)*s,y:y+(p[1]+dy)*s})),{c:{x,y},r:soft*s,round:0,rough:0,mat:9,glow:[0,0,0,k]}]);
 if(o.gone){const k=clamp(o.gone,0,1);[[F.body,.72],[F.slab,.8],[TOPS[0],1],[TOPS[1],.8],[TOPS[2],.9]].forEach(([P,z],i)=>{const cx=P.reduce((v,p)=>v+p[0],0)/P.length,cy=P.reduce((v,p)=>v+p[1],0)/P.length,X=(i-2)*25*k,Y=-9-(4-i)*13*(1-k),a=i*k*.8,ca=Math.cos(a),sa=Math.sin(a);stone(0,P.map(p=>{const u=(p[0]-cx)*z,v=(p[1]-cy)*z;return[X+u*ca-v*sa,Y+u*sa+v*ca]}),[X,Y],a,7,i===2?.3:1,i)});return}
 const st=was.get(K)||{},dt=t-(st.t??-99),snap=!(dt>=0&&dt<.5),e=snap?1:1-Math.exp(-dt*(sc||st.fr>.05?4:9)),ez=snap?1:1-Math.exp(-dt*2.5),fr=st.fr=lerp(st.fr??0,sc?1:0,ez),gz=st.gz=lerp(st.gz??gaze[0],gaze[0],ez),phase=o.phase||0,dir=walk&&!snap&&phase!==st.ph?Math.sign(phase-st.ph):st.dir||0;
 const breathe=walk?-Math.abs(Math.sin(phase))*1.6:Math.sin(t*1.5+K)*.6,sp=lerp(.62,1,up),low=(1-sp)*44+fr*(o.cower?7:4),
  // Nobody shivers. In the chime game and the song each one leans and shifts its weight slowly, in its own time
  sway=o.sway&&!walk?Math.sin(t*(.42+.16*Math.abs(Math.sin(K*7.3)))+K*5)*.7+Math.sin(t*.23+K*11)*.3:0,tilt=(walk?Math.sin(phase)*.03+dir*.03:Math.sin(t*.8+K)*.02+gz*.05+sway*.05)+(hp?Math.sin(t*5+K)*.035:0)+(o.push||0)*.10+(o.lean||0)*.13+(o.doze?.07+Math.sin(t*2)*.015:0),dx=walk?0:gz*1.5+sway*2.2,py=-44;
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
 const cuts=[[1,2,4,3],[3,4,2,1],[4,1,3,2],[2,3,1,4]][q()*4|0],arms=[-1,1].map((d,i)=>{const[sx,sy]=at(...F.arm[i]),[rx,ry]=F.hand[i],[gx,gy]=gait(i,8);let X=rx+gx,Y=ry+.6+gy,hi=0;const r=i?1:0;
  if(o.knock&&d===flip){const u=o.knock.u;X=lerp(39,50,u);X*=d;Y=lerp(-20.5,-50,u)+low*.4;hi=1}else if(o.reach?.[i]){X=o.reach[i][0];Y=o.reach[i][1]+(o.reach[i][2]?0:low*.5);hi=1}else if(o.push){X=o.push*(d===o.push?37:25);Y=(d===o.push?-54:-43)+low+Math.sin(phase)*1.5;hi=1}else if(carry){X=lerp(X,d*19,carry);Y=lerp(Y,-88+low,carry);hi=carry}else if(hp){const big=d===flip;X=d*(big?43+Math.sin(t*7+K)*6:45);Y=big?-76+low:-52+low+Math.sin(t*3.5+K)*3;hi=1}else if(sc){X=d*6.5+3;Y=-69+low;hi=2}else if(lit>.15&&!o.knock){const z=Math.min(1,lit*1.5);X=lerp(X,d*47,z);Y=lerp(Y,-58+low+Math.sin(t*2.200+K+d)*3,z);hi=z}
  const S='a'+i,v=st[S]||[X,Y,hi],sure=o.knock&&d===flip||o.reach?.[i],z=sure?Math.max(e,o.knock?.75:o.reach?.[i]?.[2]?1:.3):e,N=[lerp(v[0],X,z),lerp(v[1],Y,z),lerp(v[2],hi,z)];st[S]=N;return{d,A:[sx,sy],B:[N[0],N[1]],up:N[2],i}});
 const arm=(a,layer)=>{const high=a.B[1]<a.A[1]+4;limb(layer,a.A,a.B,13,33,[8.600,8.800,6.400],high?a.d:-a.d,.97,30+a.i*3,cuts[a.i?3:0])};
 for(const a of arms)if(a.up<=.5)arm(a,0);
 // Slab, top stone and body. The top stone sits still, and shifts a very little when a Cairn is afraid.
 const top=()=>{const P=TOPS[(q2*5)|0];let r=(q3-.5)*.5+fr*Math.sin(t*1.1+K)*.05+(o.wob||0)*Math.sin(t*9)*.13;const[tx,ty,tr]=o.top||[0,0,0];r+=tr;mass(0,P.map(([u,v])=>[tx+F.top[0]+(u*Math.cos(r)-v*Math.sin(r)),ty+F.top[1]+u*Math.sin(r)+v*Math.cos(r)]),8,.30,3,[[2.6,3.2,2.8,.62]])},q2=q(),q3=q();
 mass(0,F.slab,6,.86,1);top();mass(0,F.body,15,1,2,[[0,0,2.6,.42],[3,6.5,5,.55]]);const face=F.body.map(p=>at(...p));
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
 {const away=o.cower&&!walk?clamp(Math.sin(t*.5+K*3)*3,0,1)*fr:0,g=walk?[dir*.9,.1]:away?[lerp(gaze[0],gaze[0]<0?.8:-.8,away),lerp(gaze[1],.6,away)]:gaze;M[0].push({eyes:[[-10.300,-48,5.700,3.250,.03],[8.500,-48,5.700,3.250,-.03]].map(([u,v,a,b,r])=>{const p=at(u,v);return{x:x+p[0]*s,y:y+p[1]*s,a:a*s,b:b*s*(sc?1.22:hp?.78:1),r:r+tilt}}),g,hp,sc,dark,blink:o.doze||o.cower&&(t*.3+K*3)%2<.3||!hp&&!sc&&(t*.9+K*3)%4.200<.12,s,lit,col})}
 st.t=t;st.ph=phase;st.dir=dir;was.set(K,st)};
const stroke=(g,m,c,w,o=0)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();m.P.forEach((p,i)=>i?g.lineTo(p.x+o,p.y+o):g.moveTo(p.x+o,p.y+o));g.stroke()};
const eye=(g,e,m)=>{g.save();g.translate(e.x,e.y);g.rotate(e.r);const E=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,Math.max(.01,b),0,0,TAU);g.fill()};
 // An almond cut into the face with a heavy rim, quartz showing at the corners, a large polished black stone and a square glint
 const A=(a,b)=>{g.beginPath();g.moveTo(-a,b*.10);g.bezierCurveTo(-a*.72,-b*1.02,-a*.2,-b*1.12,a*.1,-b*1.08);g.bezierCurveTo(a*.6,-b*1.02,a*.86,-b*.5,a,-b*.02);g.bezierCurveTo(a*.72,b*.92,a*.2,b*1.12,-a*.1,b*1.08);g.bezierCurveTo(-a*.6,b*1.0,-a*.84,b*.6,-a,b*.10);g.closePath()};
 // The stone dips towards the eye, and the lower lip of the socket takes the light
 g.save();g.scale(1,e.b*1.75/(e.a*1.5));{const q=g.createRadialGradient(0,0,e.a*.95,0,0,e.a*1.5);q.addColorStop(0,'#0a060fa0');q.addColorStop(.45,'#0a060f48');q.addColorStop(1,'#0a060f00');g.fillStyle=q;g.beginPath();g.arc(0,0,e.a*1.5,0,TAU);g.fill()}g.restore();
 g.save();g.globalAlpha=.34*(1-m.dark*.75);g.translate(0,.50*m.s);A(e.a*1.14,e.b*1.22);{const q=g.createLinearGradient(0,0,0,e.b*1.3);q.addColorStop(0,'#e2d2cc00');q.addColorStop(1,'#e2d2cc');g.fillStyle=q}g.fill();g.restore();A(e.a*1.15,e.b*1.2);g.fillStyle='#0c090e';g.fill();
 if(m.blink){g.strokeStyle='#8d7f8f';g.lineWidth=.6*m.s;g.beginPath();g.moveTo(-e.a*.85,.3*m.s);g.quadraticCurveTo(0,e.b*.5,e.a*.85,.2*m.s);g.stroke();g.restore();return}
 A(e.a*.93,e.b*.88);g.save();g.clip();{const z=1-m.dark*.45,q=g.createLinearGradient(0,-e.b,0,e.b),C=(k,...c)=>q.addColorStop(k,`rgb(${c.map(v=>v*z|0)})`);C(0,58,50,56);C(.36,130,120,116);C(.8,166,155,145);C(1,120,109,108);g.fillStyle=q}g.fillRect(-e.a,-e.b*1.2,e.a*2,e.b*2.4);const gx=m.g[0]*1.1*m.s,gy=m.g[1]*.4*m.s,r=m.sc?.70:.80;
 const q=g.createRadialGradient(gx-e.a*.1,gy+e.b*.45,0,gx,gy,e.a*r);q.addColorStop(0,'#231b28');q.addColorStop(1,'#070509');const ry=Math.max(e.a*r*.72,e.b*(m.sc?.86:1));E(gx,gy,e.a*r,ry,q);
 // Polished stone. It holds a little of the violet sky below and of the low sun to one side
 {const z=1-m.dark*.6,w=g.createRadialGradient(gx,gy-ry*.35,ry*.55,gx,gy-ry*.15,ry*1.25);w.addColorStop(0,'#8f7fd800');w.addColorStop(.72,`rgba(110,96,180,${.05*z})`);w.addColorStop(1,`rgba(140,120,205,${.30*z})`);E(gx,gy,e.a*r*.97,ry*.96,w);
  const k=(window.Paint&&Paint.sun||[1])[0]<0?-1:1,h=g.createRadialGradient(gx+k*e.a*r*.72,gy+ry*.1,0,gx+k*e.a*r*.72,gy+ry*.1,e.a*.42);h.addColorStop(0,`rgba(255,176,110,${.15*z})`);h.addColorStop(1,'rgba(255,176,110,0)');E(gx,gy,e.a*r*.97,ry*.96,h)}
 // The upper lid throws its shadow across the eye
 {const w=g.createLinearGradient(0,-e.b,0,-e.b*.1);w.addColorStop(0,'#050308c0');w.addColorStop(1,'#05030800');g.fillStyle=w;g.fillRect(-e.a,-e.b*1.2,e.a*2,e.b*1.2)}

 g.fillStyle=`rgb(216,208,196)`;g.beginPath();const u=e.a*.14,X=gx+e.a*(m.sc?.16:.26),Y=gy-e.b*(m.sc?.3:.46);g.moveTo(X-u,Y-u*.8);g.lineTo(X+u,Y-u);g.lineTo(X+u*.85,Y+u*.55);g.lineTo(X+u*.1,Y+u*.95);g.lineTo(X-u*.9,Y+u*.45);g.fill();g.restore();
 // A raised lower edge, which is all the smile it has
 if(m.hp){g.strokeStyle='#0c090e';g.lineWidth=.9*m.s;g.beginPath();g.moveTo(-e.a*.9,e.b*.95);g.quadraticCurveTo(0,e.b*.35,e.a*.9,e.b*.9);g.stroke()}g.restore()};
// A cut made by hand. It starts and ends thin, and is never quite the same width
const cut=(g,m)=>{const P=m.P,n=P.length,a=[],b=[];let T=0;const d=[0];for(let i=1;i<n;i++)d.push(T+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y));
 const at=u=>{let i=1;while(i<n-1&&d[i]<u)i++;const k=(u-d[i-1])/((d[i]-d[i-1])||1),p=P[i-1],q=P[i];return[p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,(q.x-p.x)/((d[i]-d[i-1])||1),(q.y-p.y)/((d[i]-d[i-1])||1)]};
 const N=Math.max(6,Math.min(22,n*3)),h=(P[0].x*0+T*7.3+n)%6;for(let i=0;i<=N;i++){const t=i/N,[x,y,c,s]=at(T*t),w=m.w*.62*(.30+.70*Math.pow(Math.sin(Math.PI*Math.min(1,Math.max(0,.04+t*.92))),.55))*(1+.15*Math.sin(t*9+h)+.06*Math.sin(t*23+h*2));a.push([x-s*w,y+c*w]);b.push([x+s*w,y-c*w])}
 return[...a,...b.reverse()]};
const fillCut=(g,Q,c,x=0,y=0)=>{g.fillStyle=c;g.beginPath();Q.forEach((p,i)=>i?g.lineTo(p[0]+x,p[1]+y):g.moveTo(p[0]+x,p[1]+y));g.closePath();g.fill()};
// o holds paint (the lit pass, given a list of stones) and plain (true where WebGL is missing)
const render=(g,o)=>{for(const[x,y,w,a]of D){g.save();g.translate(x,y);g.scale(1,.24);const q=g.createRadialGradient(0,0,w*.3,0,0,w*1.5);q.addColorStop(0,`rgba(5,3,6,${a})`);q.addColorStop(1,'rgba(5,3,6,0)');g.fillStyle=q;g.beginPath();g.arc(0,0,w*1.5,0,TAU);g.fill();g.restore()}D=[];
 for(const k of[0,1]){if(!L[k].length)continue;if(o.plain)for(const[v,s]of L[k]){const c=90*s.tint[0]+14;g.fillStyle=`rgb(${c*1.03|0},${c*.94|0},${c*1.07|0})`;g.beginPath();v.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fill()}else o.paint(L[k]);
  g.save();g.lineJoin=g.lineCap='round';for(const m of M[k]){if(m.eyes){for(const e of m.eyes)eye(g,e,m);continue}
   if(m.clip){g.save();g.beginPath();m.clip.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.clip()}
   {const Q=cut(g,m),z=m.w*.55,X=(window.Paint&&Paint.sun||[1])[0]<0?1:-1;g.globalAlpha=1-m.dark*.9;stroke(g,m,'#0d081126',m.w*2.1);fillCut(g,Q,'#f0dccb58',X*z,z*.9);fillCut(g,Q,'#140d18e0');g.globalAlpha=1}
   if(m.lit>.15){g.save();g.globalCompositeOperation='lighter';g.globalAlpha=m.lit*.10;stroke(g,m,m.col,m.w*3);g.globalAlpha=m.lit*.5;stroke(g,m,m.col,m.w*.9);g.restore()}if(m.clip)g.restore()}g.restore()}
 L=[[],[]];M=[[],[]]};
// Which side it strikes on
const side=K=>{const q=rng(Math.floor(Math.abs(K)*7919)+11);q();return q()<.35?-1:1};
return{add,render,side}})();
