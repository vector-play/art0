'use strict';
// What a knock does to ART-0 once its force field has failed, and what is left of it when the hull goes. Dents are pressed into the same fields of heights as the plates, so the low sun falls into them.
// Each place on the machine has three stages, all painted ahead of time. The hull's own bar decides how deep they are, so they are beaten out again as it is mended.
window.Dents=(()=>{
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),K=matchMedia('(pointer:coarse)').matches?7:10;
// Where it can be dented. s is the sprite, x and y the middle in that sprite's own units, r how far the dent reaches, and a the way it faces from the middle of the machine
const AT=[{s:'hull',x:34.5,y:-36.6,r:8.2,a:-.02},{s:'hull',x:23.4,y:-25,r:7.4,a:.55},{s:'hull',x:-39.5,y:-37.2,r:8,a:3.12},{s:'hull',x:-42.6,y:-25.2,r:7.4,a:2.75},{s:'hull',x:-19.6,y:-25,r:7.4,a:2.3},{s:'tur',x:10.2,y:-10.6,r:7.4,a:-1.05},{s:'tur',x:-14,y:-10.4,r:6.6,a:-2.15}];
const BOX={hull:[130,84,-65,-80],tur:[60,34,-30,-30]},NEED=[2.5,13,27];
// Presses dents into at, which gives the height of a plate at a point. The plate is dragged in towards the blow, a lip is raised round it, and the folds run out from the middle with the paint gone along them
const press=(at,L,fbm)=>(x,y,o)=>{let X=x,Y=y,dz=0,bare=0,gap=0,rim=0;
 for(const q of L){const u=x-q.x,v=y-q.y;if(Math.abs(u)>q.r*1.7||Math.abs(v)>q.r*1.7)continue;const c=Math.cos(q.t),s=Math.sin(q.t),U=(u*c+v*s)/q.r,V=(v*c-u*s)*1.3/q.r,rr=Math.hypot(U,V)*(.80+.42*fbm(x*.21+q.n*9,y*.21,2)),p=rr<1?(1-rr*rr)**1.5:0,lip=Math.exp(-(((rr-1.04)/.17)**2));
  dz+=-q.d*p+q.d*.24*lip;X+=u*.20*p*q.k;Y+=v*.26*p*q.k;
  const t=Math.atan2(V,U);let f=0;for(let i=0;i<q.f;i++){const a=q.n*2.1+i*TAU/q.f+.5*Math.sin(i*3.7+q.n)+.25*Math.sin(rr*5+i),d=Math.abs(Math.atan2(Math.sin(t-a),Math.cos(t-a)))*rr*q.r;if(Math.cos(t-a)>0)f=Math.max(f,(1-d/(.95-.25*rr))*clamp(rr*5,0,1)*clamp((1.25-rr)*3,0,1))}
  dz+=f>0?q.d*.26*f:0;bare=Math.max(bare,(p*.42+lip*.52+Math.max(0,f)*.55)*q.k);
  // At the worst the plate has split along a fold, and its edges curl out
  if(q.k>1.2){const a=q.n*2.1+.2,w=Math.abs(V*Math.cos(a)-U*Math.sin(a)+.10*Math.sin(U*9+q.n)+.05*Math.sin(V*17))*q.r,l=Math.abs(U*Math.cos(a)+V*Math.sin(a)),W=.95*Math.sqrt(Math.max(0,1-(l/.72)**2));if(w<W)gap=1;else if(W>0&&w<W+.8)rim=Math.max(rim,1-(w-W)/.8)}}
 if(!at(X,Y,o))return false;if(o[2]===6&&o[0]<-3||!dz&&!bare)return true;
 if(gap){o[0]=-3.5;o[1]=.8;o[2]=6;return true}o[0]+=dz+rim*1.5;
 const n=fbm(x*.85+3,y*.85,4);if(o[2]!==5&&(rim>.25||bare>.14&&n<.28+bare*.44)){o[2]=fbm(x*.6+20,y*.6,3)>.60-.16*(n<.2+bare*.3)?4:1;o[1]=rim>.25?1.15:.95}return true};
const of=(i,n)=>{const q=AT[i],L=[{...q,t:i*1.3+.4,n:i+1,d:[1.5,2.9,4.1][n],k:[.62,1,1.3][n],r:q.r*[.66,.92,1.08][n],f:[3,5,6][n]}];
 // Later blows land beside the first
 if(n>0)L.push({...q,x:q.x+q.r*.62*Math.cos(i*2.4),y:q.y+q.r*.5*Math.sin(i*2.4),t:i*2.1,n:i+4.3,d:[0,1.3,2.1][n],k:[0,.6,.9][n],r:q.r*[0,.45,.6][n],f:3});return L};
// One stage of one place, with the rest of the plate lit round it and then faded out to nothing at the edge
const patch=function*(i,n){const P=Carriage.now(),q=AT[i],[W,H,ox,oy]=BOX[q.s],R=q.r*1.45,m=7,x0=Math.floor(Math.max(ox,q.x-R-m)),y0=Math.floor(Math.max(oy,q.y-R-m)),x1=Math.ceil(Math.min(ox+W,q.x+R+m)),y1=Math.ceil(Math.min(oy+H,q.y+R+m)),c=yield*Carriage.bake(x1-x0,y1-y0,x0,y0,press(P[q.s+'At'],of(i,n),Wreck.kit.fbm),0,K,1,{w:W,h:H,ox});
 const k=document.createElement('canvas');k.width=c.width;k.height=c.height;const g=k.getContext('2d'),z=K*R,f=g.createRadialGradient((q.x-x0)*K,(q.y-y0)*K,z*.82,(q.x-x0)*K,(q.y-y0)*K,z*1.02);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');g.fillStyle=f;g.fillRect(0,0,k.width,k.height);const h=c.getContext('2d');h.globalCompositeOperation='destination-in';h.drawImage(k,0,0);return{c,k,x:(x0-ox)*K,y:(y0-oy)*K}};

// ---------- The broken machine ----------
// Torn pieces of the same plates, dented as deep as they go. P is the outline, going clockwise, and the edges listed in T are torn
const PIECES={
 skirtA:{s:'hull',P:[[-53,-31.2],[-30.6,-31.2],[-30.6,-18],[-53,-18]],T:[0],b:[-55,-33,27,17]},
 skirtC:{s:'hull',P:[[11.5,-31.2],[32.2,-31.2],[32.2,-18],[11.5,-18]],T:[0,3],b:[9,-33,26,17]}};
// Scraps, torn all round
PIECES.scrapA={s:'hull',P:[[-50,-43],[-40,-44],[-35,-38],[-41,-33],[-51,-35]],T:[0,1,2,3,4],b:[-53,-46,20,15]};PIECES.scrapB={s:'hull',P:[[12,-43],[25,-44],[28,-37],[20,-33],[11,-36]],T:[0,1,2,3,4],b:[9,-46,21,15]};PIECES.scrapC={s:'tur',P:[[-20,-18],[-11,-20],[-7,-12],[-14,-7],[-21,-10]],T:[0,1,2,3,4],b:[-23,-22,18,17]};
const torn=(at,q,fbm,jag)=>(x,y,o)=>{let e=9,t=9;for(let i=0;i<q.P.length;i++){const[a,b]=q.P[i],[c,d]=q.P[(i+1)%q.P.length],l=Math.hypot(c-a,d-b);let v=((c-a)*(y-b)-(d-b)*(x-a))/l;if(q.T.includes(i)){v+=-.2-1.9*jag((x+y*1.3)*.34+i*5,7)-.7*jag((x-y)*1.1,3);t=Math.min(t,v)}e=Math.min(e,v)}
 if(e<0||!at(x,y,o))return false;if(o[2]===6&&o[0]<-3)return false;o[3]=Math.min(o[3],e);if(t<1.7){o[0]+=(1.7-t)*(.9+.7*Math.sin(x*.7+y*.5));if(t<.55+.5*fbm(x,y,3)){o[2]=fbm(x*.9,y*.9,3)>.52?4:1;o[1]=1.15}}return true};
// What is left standing is most of ART-0. press gives the dented plates, and here the whole shape is bent. Under falling rock it is flattened and folds like a can, with the turret driven down into it.
// In a crash the end that hit, 1 for the nose and -1 for the tail, is shortened into pleats and rides up, and the rest keeps its height
// Where the upper armour meets the thin side plates. The armour keeps its shape and breaks clean across in one place, where its two halves have dropped. The side plates below take the weight
const CUT=11.3,seam=x=>-8+3.6*Math.max(0,1-Math.abs(x-CUT)/46)-(x>CUT?1.3:0);
const RIPS={crush:[[[10.6,-19],[12.2,-14],[10.6,-9],[12.4,-3]]],1:[[[14,-26.6],[16.5,-21.6],[13.5,-16.6],[17,-11.6],[15,-6.6]],[[24,-24.6],[27,-18.6],[25,-12.6]]],'-1':[[[-26,-27.6],[-28.5,-22.6],[-25.5,-17.6],[-28,-12.6]],[[-36,-23.6],[-38,-17.6],[-35.5,-12.6]]]};
const DROP=16.4,turret=k=>k==='crush'?[2,-14.2,.09,.95]:[k*1.5,-40+DROP,k*.09,1];
const body=(kind,hull,tur)=>(x,y,o)=>{const{fbm,jag}=Wreck.kit,rag=jag(x*.5+y*.3,7)-.5;let X=x,Y=y,f=0,w=0;
 // It lies on its belly, with the wheels driven up inside it, so the side plates come down to the ground. The turret has sunk into the roof, behind the near plates
 const T=turret(kind),c=Math.cos(T[2]),s=Math.sin(T[2]),u=(x-T[0])*c+(y-T[1])*s,v=((y-T[1])*c-(x-T[0])*s)/T[3];
 if(kind==='crush'){const k=seam(x);if(y<k)Y=-31+(y-k)/.95;else{Y=-18+(y+.4)*13/(-.4-k);w=1}f=Math.sin(Y*.62+X*.05+5*fbm(x*.07+2,y*.05,3))}
 else{Y=y=y-DROP;const p=kind>0?13:-24,L=kind>0?27:20,S=kind>0?44:32,d=(x-p)*kind;if(d>0){const q=d/L;X=p+kind*(d+(S-L)*Math.pow(q,1.5))+rag*3*q;Y=y+6*q*q+1.7*Math.sin(d*.62+1)*q-(y+20)*.12*q;w=clamp(q*2.2,0,1);f=Math.sin(d*.86+3.4*fbm(x*.05,y*.11+4,3))}}
 if(!hull(X,Y,o)||Y>-25.5&&o[0]<-1){if(v>1||!tur(u,v-3,o))return false;o[0]-=4;return true}
 if(o[2]===6&&o[0]<-3)return true;o[0]+=f*w*1.9;y+=kind==='crush'?0:DROP;
 // The folds have lost their paint along the top
 const n=fbm(x*.8+9,y*.8,4);if(o[2]!==5&&w*f>.55&&n<.34+.26*(f-.55)){o[2]=fbm(x*.6,y*.6+7,3)>.5?4:1;o[1]=1}
 for(const R of RIPS[kind]){let d=99,at=0;for(let i=1;i<R.length;i++){const[a,b]=R[i-1],[e,h]=R[i],l=(e-a)**2+(h-b)**2,t=clamp(((x-a)*(e-a)+(y-b)*(h-b))/l,0,1),z=Math.hypot(x-a-(e-a)*t,y-b-(h-b)*t);if(z<d){d=z;at=(i-1+t)/(R.length-1)}}
  const W=1.55*Math.sin(Math.PI*clamp(at,.04,.96))+.5*rag;if(d<W){o[0]=-4.5;o[1]=.8;o[2]=6;return true}if(d<W+1.1){o[0]+=1.9*(1-(d-W)/1.1);o[1]=1.15;o[2]=n>.5?4:1}}
 return true};
const wreck=function*(){const P=Carriage.now(),{fbm,jag}=Wreck.kit,T={},H=BOX.hull,all=AT.map((q,i)=>[q.s,of(i,2)]),hurt=(s,n,only)=>press(P[s+'At'],AT.flatMap((q,i)=>q.s===s&&(!only||only(q))?of(i,n):[]),fbm);
 for(const k of['crush',1,-1])T[k]=yield*Carriage.bake(...H,body(k,hurt('hull',k==='crush'?2:1,k==='crush'?q=>q.y<-30:q=>q.x*k<0),hurt('tur',1)),0,K,k==='crush'?1.05:1,{w:130,h:k==='crush'?83:84,ox:-65});
 for(const n in PIECES){const q=PIECES[n],[x,y,w,h]=q.b,[W,H,ox]=BOX[q.s],L=all.filter(a=>a[0]===q.s).flatMap(a=>a[1]);T[n]={c:yield*Carriage.bake(w,h,x,y,torn(press(P[q.s+'At'],L,fbm),q,fbm,jag),0,K,1,{w:W,h:H,ox}),x,y,w,h}}return T};

// The stages, in the order they are likely to be wanted, and then the pieces
const shelf=new Map();let job=null,bits=null;const make=function*(){for(let n=0;n<3;n++)for(let i=0;i<AT.length;i++)if(!shelf.has(i*3+n)){shelf.set(i*3+n,yield*patch(i,n));stale=1}return 1};
const warm=now=>{job??=Wreck.kit.work(make);job.warm(now);if(job.done()){bits??=Wreck.kit.work(wreck);bits.warm(now)}};
let harm=AT.map(()=>0),last=null,shownAs='',stale=0,aim=null,cloth=null;
const stage=v=>v>=NEED[2]?3:v>=NEED[1]?2:v>=NEED[0]?1:0;
// Lays the stages wanted over a clean copy of each sprite. Only done when one of them changes
const dress=()=>{const P=Carriage.parts();if(!P)return;const want=AT.map((q,i)=>{let n=stage(harm[i]);while(n&&!shelf.has(i*3+n-1))n--;return n}),key=want.join('');if(key===shownAs)return;shownAs=key;
 cloth??={hull:P.hull,tur:P.tur};if(!want.some(Boolean)){P.hull=cloth.hull;P.tur=cloth.tur;return}
 for(const s of['hull','tur']){const c=document.createElement('canvas');c.width=cloth[s].width;c.height=cloth[s].height;const g=c.getContext('2d');g.drawImage(cloth[s],0,0);want.forEach((n,i)=>{if(!n||AT[i].s!==s)return;const p=shelf.get(i*3+n-1);g.globalCompositeOperation='destination-out';g.drawImage(p.k,p.x,p.y);g.globalCompositeOperation='lighter';g.drawImage(p.c,p.x,p.y);g.globalCompositeOperation='source-over'});P[s]=c}};
// The next loss of hull came from here. x and y are measured from the foot of the machine, without its tilt
const from=(x,y)=>{aim=Math.atan2(y+38,x)};
const share=d=>{const a=aim??-Math.PI/2+(Math.random()-.5)*2;aim=null;const L=AT.map((q,i)=>{const t=Math.abs(Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a)));return[t+harm[i]*.004,i]}).sort((p,q)=>p[0]-q[0]);harm[L[0][1]]+=d*.72;harm[L[1][1]]+=d*.28};
// Called on every step with what is left of the hull. Returns 1 to 3 if a dent has just been made or made worse, and where
const step=hull=>{last??=hull;let hit=0,at=null;if(hull<last-.01){const was=harm.map(stage);share(last-hull);harm.forEach((v,i)=>{const n=stage(v);if(n>was[i]&&n>hit){hit=n;at=i}})}else if(hull>last){const k=last>=100?0:clamp((100-hull)/(100-last),0,1);harm=harm.map(v=>v*k);aim=null}last=hull;if(hit||hull<100||stale){stale=0;dress()}else if(shownAs&&!harm.some(v=>v>=NEED[0]))dress();
 if(!hit)return null;const q=AT[at];return{n:hit,x:q.x,y:q.y+(q.s==='tur'?-40:0)}};

// ---------- Breaking up ----------
// The pieces move in a small world of their own, made of the ground and the stones about it, so that nothing of theirs can touch the level
let W=null;const M=()=>window.Matter;
// Leaves out the points of a line that are within a unit of straight, as long flat faces are kinder to fall on
const thin=L=>{if(L.length<3)return L;const a=L[0],b=L[L.length-1],l=Math.hypot(b.x-a.x,b.y-a.y)||1;let m=0,n=0;for(let i=1;i<L.length-1;i++){const d=Math.abs((b.x-a.x)*(L[i].y-a.y)-(b.y-a.y)*(L[i].x-a.x))/l;if(d>m){m=d;n=i}}return m<1.2?[a,b]:[...thin(L.slice(0,n+1)).slice(0,-1),...thin(L.slice(n))]};
// kind is 'crush', or 1 or -1 for a crash on the nose or the tail. o holds x, y, tilt, a (the gun), vx, vy (units a second), roll, solids (a list of outlines, each {v} closed or {line} open with its solid side on the right as you go) and rocks (bodies that may still be moving)
const smash=o=>{const{Engine,Bodies,Body,Composite,Constraint}=M(),B=bits?.get?.()||(bits=Wreck.kit.work(wreck),bits.get()),P=Carriage.now(),e=Engine.create();e.gravity.y=1;e.positionIterations=8;const c=Math.cos(o.tilt||0),s=Math.sin(o.tilt||0),L=[],st=[],R=560;
 const wall={isStatic:true,friction:.9,restitution:.1,collisionFilter:{category:1,mask:14}},part={friction:.75,frictionAir:.006,frictionStatic:1.2,collisionFilter:{category:2,mask:49}},plate={category:4,mask:49};
 const edge=(p,q,d)=>{const l=Math.hypot(q.x-p.x,q.y-p.y);if(l<.5||Math.hypot((p.x+q.x)/2-o.x,(p.y+q.y)/2-o.y)>R+l)return;const a=Math.atan2(q.y-p.y,q.x-p.x),nx=-Math.sin(a)*d,ny=Math.cos(a)*d;st.push(Bodies.rectangle((p.x+q.x)/2+nx*30,(p.y+q.y)/2+ny*30,l+4,60,{...wall,angle:a}))};
 for(const k of o.solids||[]){if(k.line){const N=thin(k.line);for(let i=1;i<N.length;i++)edge(N[i-1],N[i],1)}else{let A=0;const V=k.v;V.forEach((p,i)=>{const q=V[(i+1)%V.length];A+=p.x*q.y-q.x*p.y});V.forEach((p,i)=>edge(p,V[(i+1)%V.length],A>0?1:-1))}}
 // Nothing that comes loose goes far
 for(const k of[-1,1])st.push(Bodies.rectangle(o.x+k*(76+30),o.y-60,60,700,{isStatic:true,friction:0,restitution:.2,collisionFilter:{category:32,mask:6}}));
 const rocks=(o.rocks||[]).map(b=>{const m=Bodies.fromVertices(b.position.x,b.position.y,[b.vertices.map(v=>({x:v.x,y:v.y}))],{...wall,collisionFilter:{category:16,mask:6}});return m&&{m,b,a:b.angle}}).filter(Boolean);
 // Puts a piece where it was in the machine. X and Y are its middle there
 const add=(body,X,Y,draw,z,kick=1)=>{const a=o.tilt||0;Body.setPosition(body,{x:o.x+X*c-Y*s,y:o.y+X*s+Y*c});Body.setAngle(body,body.angle+a);const r=o.rnd||Math.random,out=Math.atan2(Y+30,X);Body.setVelocity(body,{x:(o.vx||0)/60*.35+X*.030*kick+(r()-.5)*1.6,y:-Math.max(0,(o.vy||0))/60*.18-(1.2+r()*2.6)*kick*(Y<-30?1.25:.7)});Body.setAngularVelocity(body,(r()-.5)*.13*kick+X*.0009);L.push({b:body,draw,z,w:0});return body};
 const poly=(n,z,kick)=>{const q=PIECES[n],t=B[n],dy=q.s==='tur'?-40:0,V=q.P.map(([x,y])=>({x,y:y+dy})),m=M().Vertices.centre(V),body=Bodies.fromVertices(0,0,[V],{...part,restitution:.14,density:.002,collisionFilter:plate});add(body,m.x,m.y,g=>Hard.shrink(g,t.c,t.x-m.x,t.y+dy-m.y,t.w,t.h),z,kick);return body};
 let foot=0;const kind=o.kind??'crush',flat=kind==='crush',d=flat?1:kind,a0=(o.a||0)-(o.tilt||0),T=turret(kind),spin=Math.random()*9;
 // The body, with all that still hangs on it or leans against it. It gives way in the first moment, and the rest comes down after it
 {const V=(flat?[[-54,-12],[-46,-22],[-20,-34],[18,-34],[56,-13],[54,0],[-52,0]]:kind>0?[[-55,-20],[-50,-31],[-16,-49],[18,-49],[38,-36],[42,-20],[40,-3.4],[-52,3.4]]:[[-45,-20],[-40,-36],[-18,-49],[16,-49],[54,-27],[56,-14],[52,3.4],[-43,-3.4]]).map(([x,y])=>({x,y})),m=M().Vertices.centre(V),b=(foot=-m.y,Bodies).fromVertices(0,0,[V],{...part,density:.006,restitution:.06,friction:.95,collisionFilter:{category:8,mask:1}}),low=x=>flat?0:-x*kind*.0735;
  // How far a piece has come since it was shaken loose, with one small bounce at the end
  const down=t0=>{const u=clamp((W.t-t0)/.55,0,1);return u<.62?[1-(u/.62)**2,1-u/.62]:[.13*Math.sin(Math.PI*(u-.62)/.38),0]},
  loose=(g,x,y,a,t0,turn,hop,f)=>{const[h,k]=down(t0);g.save();g.translate(x*(1-.35*k),low(x)+y-h*hop);g.rotate(a+k*turn);f(g);g.restore()},
  piece=(g,n)=>{const t=B[n],q=PIECES[n].P,x=q.reduce((p,v)=>p+v[0],0)/q.length,y=q.reduce((p,v)=>p+v[1],0)/q.length;Hard.shrink(g,t.c,t.x-x,t.y-y,t.w,t.h)},
  wheel=(g,x,y,k,im,cv,t,wide,i)=>{g.save();g.translate(x,low(x)+y);g.rotate(t);g.scale(wide,1);g.save();g.rotate((o.roll||0)/7.1+i+spin);Hard.shrink(g,im,-10*k,-10*k,20*k,20*k);g.restore();Hard.shrink(g,cv,-10*k,-10*k,20*k,20*k);g.restore()},
  // The track, which has come off and lies in a heap against the hull. P is the line it follows
  track=(g,P,t0)=>{const[h]=down(t0);let n=0,left=0;for(let i=1;i<P.length;i++){const[x0,y0]=P[i-1],[x1,y1]=P[i],l=Math.hypot(x1-x0,y1-y0),t=Math.atan2(y1-y0,x1-x0);for(;left<l;left+=4.15){const x=x0+(x1-x0)*left/l,y=y0+(y1-y0)*left/l;g.save();g.translate(x,low(x)+y*(1+h*.8));g.rotate(t);Hard.shrink(g,P0.links[n++*5%4+(y<-6?4:0)],-2.7,-2.5,5.4,4.4);g.restore()}left-=l}},P0=P,
  curl=L=>{const R=[];for(let i=0;i<L.length-1;i++){const A=L[Math.max(0,i-1)],B=L[i],C=L[i+1],D=L[Math.min(L.length-1,i+2)];for(let u=0;u<1;u+=.2)R.push([0,1].map(k=>.5*(2*B[k]+(C[k]-A[k])*u+(2*A[k]-5*B[k]+4*C[k]-D[k])*u*u+(3*B[k]-A[k]-3*C[k]+D[k])*u*u*u)))}R.push(L[L.length-1]);return R},
  heap=curl([[26,-1.6],[50,-1.6],[64,-1.8],[71,-4],[72,-9],[66,-12],[59,-9.5],[58,-5],[63,-3],[69,-4.6]].map(([x,y])=>[x*d-(flat?0:d*7),y])),tail=curl([[-36,-1.6],[-54,-1.6],[-62,-3],[-63,-7],[-57,-8.5],[-52,-5.5]].map(([x,y])=>[x*d,y])),
  // The barrel sags from the mount until it lies on the nose or the ground. In a crash on the nose it snaps, and the far half leans on the hull
  mouth=[T[0]+16*Math.cos(T[2]),T[1]-11*T[3]+16*Math.sin(T[2])],rest=flat?.32:kind>0?.34:.30,snap=kind===1,barrel=(g,part)=>{g.save();if(part!==0){g.beginPath();const S=[[-4,-9],[-2,-5],[-6,-2],[-3,1],[-7,4],[-4,9]],e=part<0?-60:70;g.moveTo(e,-14);for(const[x,y]of S)g.lineTo(x,y*1.3);g.lineTo(e,14);g.clip()}Hard.shrink(g,P.gun,-38.5,-12,92,24);g.restore()};
  add(b,m.x,m.y,g=>{g.translate(-m.x,-m.y);const u=clamp(W.t/.13,0,1),e=1-u*u,give=()=>{if(flat)g.scale(1-.05*e,1+.6*e);else{g.translate(-kind*44,-DROP*e);g.scale(1+.16*e,1);g.translate(kind*44,0)}};
   // Deep shadow under the plates, and the wheels splayed out in it, half in the ground
   g.save();g.beginPath();g.moveTo(-90,low(-90)+.6);g.lineTo(90,low(90)+.6);g.lineTo(90,-90);g.lineTo(-90,-90);g.clip();g.fillStyle='#08060a';g.beginPath();const sx=flat?50:kind>0?31:44,sl=flat?-50:kind>0?-50:-39,sy=flat?-7:-16;g.moveTo(sl,low(sl)+2);g.lineTo(sl+2,sy);g.lineTo(sx-2,sy);g.lineTo(sx,low(sx)+2);g.fill();
   for(const[i,x,y,t,w]of flat?[[0,-44,-4,-.5,.8],[1,-3,-3.4,.25,.9],[2,10,-2.6,-.4,.7],[3,30,-3.6,.4,.85]]:[[0,-38*d,-3.8,-.35*d,.85],[2,-4*d,-4.6,.2,.95],[3,9*d,-4,-.45,.8],[4,30*d,-2.5,.5*d,.7]])wheel(g,x,y,.98,P.wheel[i],P.cover[i],t,w,i);
   const end=flat?-55:-50*d;wheel(g,end,flat?-4.5:-7,1,P.sprk[1],P.cover[6],-.35*d,.5,6);g.restore();
   track(g,tail,.1);
   // The aerial folds over the back
   {const x=flat?-33:kind>0?-33:-27,y=flat?-20:-43+DROP,v=clamp(W.t/.75,0,1),t=-(flat?2.03:kind>0?2.3:2.02)*v*v+(v===1?.1*Math.exp(-(W.t-.75)*6)*Math.sin((W.t-.75)*22):0);g.save();g.translate(x,y);g.rotate(t);Hard.shrink(g,P.mast,-9,-43,16,46);g.restore();W.tip=[x+Math.sin(t)*40-3*Math.cos(t)-m.x,y-Math.cos(t)*40-3*Math.sin(t)-m.y]}
   {const v=clamp((W.t-.08)/.5,0,1),h=v*v,from=Math.atan2(Math.sin(a0),Math.cos(a0)),t=from+(rest-from)*h+(v===1?-.09*Math.exp(-(W.t-.58)*7)*Math.abs(Math.sin((W.t-.58)*13)):0);g.save();g.translate(...mouth);g.rotate(t);g.translate(28,0);barrel(g,snap&&W.t>.1?-1:0);g.restore()}
   g.save();give();Hard.shrink(g,B[kind],-65,-80,130,84);g.restore();
   if(snap&&W.t>.1)loose(g,53,-18,.86,.1,-1.6,16,g=>{g.translate(-17,0);barrel(g,1)});
   loose(g,(flat?57:kind>0?47:-49),-9.5,d*.62,.14,d*2.2,22,g=>piece(g,flat||kind>0?'skirtC':'skirtA'));
   track(g,heap,.18);
   for(const[n,x,y,t,w]of[['scrapA',-24,-2.6,.25,.2],['scrapB',5,-2.8,-.3,.26],['scrapC',-57*d,-3.4,.5,.3],['scrapC',34*d,-2.9,2.2,.34],['scrapB',66*d,-2.4,2.9,.24]])loose(g,x,y,t,w,3,26,g=>{g.scale(.8,.8);piece(g,n)})},5,0);Body.setVelocity(b,{x:(o.vx||0)/60*.2,y:0});Body.setAngularVelocity(b,0)}
 const disc=(x,y,k,im,cv)=>{const r=7.2*k,b=Bodies.circle(0,0,r,{...part,friction:.5,frictionAir:.004,restitution:.42,density:.003});Body.setAngle(b,(o.roll||0)/7.1);add(b,x,y,g=>{Hard.shrink(g,im,-10*k,-10*k,20*k,20*k);g.rotate(-b.angle);Hard.shrink(g,cv,-10*k,-10*k,20*k,20*k)},2,1.25)};
 disc(46*d,-16.5,1,P.sprk[0],P.cover[5]);disc(-20*d,-12,.98,P.wheel[1],P.cover[1]);
 Composite.add(e.world,[...st,...rocks.map(r=>r.m),...L.map(l=>l.b)]);L.sort((a,b)=>a.z-b.z);W={e,L,rocks,t:0,body:L.find(l=>l.z===5).b,tip:[0,0],foot,knock:0,x:o.x,y:o.y,still:0,fx:[]};return W};
// Moves the pieces on by a sixtieth of a second. knock(v,x,y) is called as they land
const fall=(knock)=>{if(!W)return;const{Engine,Body}=M();W.t+=1/60;if(W.t>7)return;for(const r of W.rocks)if(r.b.position.x!==r.m.px||r.b.position.y!==r.m.py){if(r.m.px!==undefined){Body.setPosition(r.m,{x:r.m.position.x+r.b.position.x-r.m.px,y:r.m.position.y+r.b.position.y-r.m.py});Body.setAngle(r.m,r.m.angle+r.b.angle-r.a)}r.a=r.b.angle;r.m.px=r.b.position.x;r.m.py=r.b.position.y}
 const V=W.L.map(l=>l.b.velocity.y);Engine.update(W.e,1000/120);Engine.update(W.e,1000/120);let m=0,X=0,Y=0;W.L.forEach((l,i)=>{const b=l.b,v=Math.hypot(b.velocity.x,b.velocity.y);if(v>16)Body.setVelocity(b,{x:b.velocity.x*16/v,y:b.velocity.y*16/v});const j=V[i]-b.velocity.y;if(j>1.6&&b.mass*j>m){m=b.mass*j;X=b.position.x;Y=b.bounds.max.y}
  // The weight of old plate. It rocks once or twice and then lies still
  if(W.t>1.1){const k=clamp((W.t-1.1)*.06,0,W.t<3?.07:.2);Body.setVelocity(b,{x:b.velocity.x*(1-k),y:b.velocity.y*(1-k*.3)});Body.setAngularVelocity(b,b.angularVelocity*(1-k))}});if(m&&knock)knock(Math.min(1,m/9),X,Y)};
// When the light flashes, in seconds after the end of ART-0, and how bright. The last goes out as the Cairns' chorus does
const FLASH=[[.3,1],[1,.86],[1.85,.68],[2.9,.48],[4.1,.28],[5.35,.12]];
const draw=(g,t,light=1,tone=null)=>{if(!W)return;{const b=W.body;g.save();g.translate(b.position.x,b.position.y);g.rotate(b.angle);Hard.shadow(g,3,W.foot-.5,98,.95*clamp(W.t*4,0,1));g.restore()}
 const put=g=>{for(const l of W.L){const b=l.b;g.save();g.translate(b.position.x,b.position.y);g.rotate(b.angle);l.draw(g);g.restore()}};tone?tone(g,W.L,put):put(g);
 // The light on the aerial. Each flash comes later than the last and is weaker, and the sixth is the end of it. What it throws on the ground and the plates goes with it
 const a=light*FLASH.reduce((m,[at,k])=>{const d=W.t-at;return d<0||d>1.6?m:Math.max(m,k*Math.min(1,d/.07)*(d<.16?1:Math.exp(-(d-.16)*4.6)))},0),b=W.body,c=Math.cos(b.angle),s=Math.sin(b.angle),x=b.position.x+W.tip[0]*c-W.tip[1]*s,y=b.position.y+W.tip[0]*s+W.tip[1]*c;Carriage.bulb(g,x,y,1.1,false);
 if(a>.015){g.save();g.globalAlpha=Math.min(1,a*1.3);Carriage.bulb(g,x,y,1.1,true,'#ff8a60');g.restore();Carriage.glow(g,x,y,13+17*a,'#ff5a40',.9*a);g.save();g.translate(x,y+2);g.scale(1,.3);Carriage.glow(g,0,0,30+34*a,'#ff4a30',.34*a);g.restore();Carriage.glow(g,x+(b.position.x-x)*.16,y-7,24+24*a,'#ff4a30',.16*a)}};
return{AT,step,from,warm,smash,fall,draw,clear:()=>{W=null},get broken(){return W},save:()=>harm.map(v=>Math.round(v*10)/10),load:(a,hull)=>{const t=Array.isArray(a)?a.reduce((p,q)=>p+q,0):0,k=t>0?Math.min(1,(100-hull)/t):0;harm=AT.map((_,i)=>(a?.[i]||0)*k);last=hull;stale=1},set:(a,hull)=>{harm=a;last=hull;stale=1;dress()},get ready(){return shelf.size}}})();
