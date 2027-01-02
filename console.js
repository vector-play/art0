'use strict';
// The old machine, seen close. It wants power, then its wires, then its program set straight. After that it is as good as it ever was
window.Console=(()=>{
const $=id=>document.getElementById(id),M=Machine,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,ease=v=>(v=clamp(v,0,1),v*v*(3-2*v)),lerp=(a,b,k)=>a+(b-a)*k,hy=Math.hypot,rnd=(a,b)=>a+Math.random()*(b-a),now=()=>performance.now()/1000,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cv,g,h,W=1,H=1,D=1,T=0,last=0,raf=0,up=0,stage='power',at0=0,cam=null,z=0,dir=1,tall=0,foot=0,wide=0,ac,room,out,live=[],hot=new Float32Array(17),rev=0,cpu,lastRing=-1,wired=0;
let power=0,lit=0,glow=1,hum=null,tries=0,plug={x:0,y:0,in:0},lead=[-150,170],joins=[0,0,0,0,0],ends=[],held=null,sel=0,off=[...M.OFF],tune=[...M.TUNE],loaded=0,war=null,say0='',calmAt=0,blink=0,sparks=[],picked=-1,zip=0,jolt=0,wake=[];
const go=(s)=>{stage=s;at0=T;live=[];bar()},later=(t,f)=>wake.push([T+t,f]),time=()=>ac&&ac.state==='running'?ac.currentTime:now();
// ---------- Sound. Noise and struck metal for the machine. The stones are the Cairns' own, and never quite dry ----------
const noise=(d,f=1)=>{const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(f?Math.exp(-i/n*7):1);const s=ac.createBufferSource();s.buffer=b;return s},
 hit=(L,d=.16,wait=0)=>{if(!ac||!out)return;const t=ac.currentTime+wait;for(const[F,Q,G]of L){const s=noise(d),q=ac.createBiquadFilter(),a=ac.createGain();q.type='bandpass';q.frequency.value=F*rnd(.95,1.05);q.Q.value=Q;a.gain.value=G*rnd(.85,1.1);s.connect(q).connect(a).connect(out);s.start(t)}},
 click=(v=1)=>hit([[140,1.2,.9*v],[1700,5,.25*v],[620,3,.4*v]],.12),clunk=(v=1)=>{hit([[62,1.4,4*v],[130,2,2.2*v],[410,7,.9*v],[980,11,.35*v]],.42);hit([[240,3,1.2*v],[1500,6,.3*v]],.1,.07)},relay=w=>hit([[900,6,.7],[2300,9,.4],[210,2,.9]],.07,w),
 fizz=()=>{if(!ac||!out)return;for(let i=0;i<7;i++)hit([[rnd(600,1500),2.5,rnd(.5,1.1)],[110,2,.9]],rnd(.02,.07),i*.035+rnd(0,.02))};
// Fans and a tired transformer. Both are only noise, pushed through a narrow gap
const humOn=()=>{if(hum||!ac||!out)return;const s=noise(3,0),G=ac.createGain();s.loop=true;G.gain.value=0;const L=[[50,9,2.2],[100,12,1],[151,14,.5],[210,5,.3]].map(([F,Q,a])=>{const q=ac.createBiquadFilter(),v=ac.createGain();q.type='bandpass';q.frequency.value=F;q.Q.value=Q;v.gain.value=a;s.connect(q).connect(v).connect(G);return[q,F]});G.connect(out);s.start();hum={s,G,L}},
 humTo=(v,rate,t)=>{if(!hum)return;const a=ac.currentTime;hum.G.gain.setTargetAtTime(v,a,t);for(const[q,F]of hum.L)q.frequency.setTargetAtTime(F*rate,a,t)},humOff=()=>{if(hum){const q=hum;humTo(0,.5,.12);setTimeout(()=>{try{q.s.stop();q.G.disconnect()}catch{}},700);hum=null}};
const stone=(k,t,v=.2)=>{if(ac&&room)PRELUDE.stone(ac,room,M.STONES[k],t??ac.currentTime+.01,.9,v*rnd(.85,1.1),Math.random()<.2?.3:0,.3)};
const ring=(stones,t)=>{if(!stones||t-lastRing<.045)return;lastRing=t;const at=Math.max(t,time()),row=(cpu.M[M.B0+2]&0o7777)-M.B0-16,lag=at-time();
 for(let k=0;k<5;k++)if(stones>>k&1){stone(k,ac?at:0);if(stage==='tune'){const x=M.GX(row),y=M.GY(k);live.push({x,y,at:T+lag,r:13});for(let a=0;a<14;a++)live.push({x:x+Math.cos(a*.449)*25,y:y+Math.sin(a*.449)*25,at:T+lag,r:3})}}
 if(stage==='tune')for(let y=-210;y<=230;y+=14)live.push({x:M.GX(row),y,at:T+lag,r:2,b:.5})};
// Only as much of the tune is read as there are lines in place, so it grows, and quickens, as they fall true
const BAD=M.OFF.filter(Boolean).length,left=()=>off.filter(Boolean).length,load=()=>{cpu=M.cpu(ring);cpu.load(M.MENDED,tune);rows();cpu.start(time()+.1)},
 rows=()=>{const n=left(),k=loaded||!n?16:Math.max(1,Math.ceil(16*(BAD-n)/BAD));for(let i=0;i<=16;i++)cpu.M[M.B0+16+i]=i<k?tune[i]:0;cpu.poke(14,['-31000','-44000','-62000','-100000'][Math.min(3,Math.ceil(n/3.4))])};
const save=()=>h.save({power,joins:[...joins],seen:h.saved?.seen||loaded||stage==='list'?1:0,off:[...off],loaded,tune:[...tune]});
// ---------- The first two jobs ----------
const P0=()=>tall?[0,272]:[240,20],toP=(x,y)=>{const p=P0();return[x+p[0],y+p[1]]},mouth=()=>{const[x,y]=toP(...M.INLET);return[x,y+30]},rest=()=>{const[x,y]=mouth();return tall?[x-4,y+36]:[x+46,y+32]};
const plugIn=()=>{const[x,y]=mouth();plug.x=x;plug.y=y+8;plug.in=1;clunk(1.2);jolt=1;sparks.push([x,y-4,T]);humOn();
 if(!tries){tries=1;relay(.35);later(.3,()=>{lit=.01;glow=.5;humTo(.35,.8,.3)});later(1.3,()=>{humTo(0,.4,.25);relay(0);glow=.25;note('It coughs')});later(1.75,()=>{lit=0;glow=1;plug.in=0;plug.y+=17;hit([[90,2,2.5],[700,6,.5]],.2);note('The plug has slipped. Push it home again')});return}
 plug.y-=2;note('');later(.4,()=>{relay(0);lit=.02;humTo(.8,1,1.3)});for(let i=0;i<5;i++)later(.8+i*.33,()=>relay(0));later(2.7,()=>{power=1;lit=1;save();go('wires')})};
const wireHome=i=>[[-46,2],[6,6],[22,-20],[64,10],[88,-8]][i];
const join=(i,t)=>{const p=M.TERM(t);if(joins.includes(t+1)){ends[i]=[...wireHome(i)];return click(.5)}
 if(M.TO[i]!==t){fizz();sparks.push([...toP(...p),T]);ends[i]=[p[0]+rnd(-7,7),p[1]-22];jolt=.5;glow=.3;note('It spits. Not that one');return}
 joins[i]=t+1;ends[i]=[...p];clunk(.5);relay(.12);stone(i,ac&&ac.currentTime+.22,.26);blink=T;jolt=.3;save();const n=joins.filter(Boolean).length;note(n<5?'A stone answers':'');
 if(n===5){picked=-1;later(1.1,()=>{go('war');startWar()})}};
// ---------- Spacewar! It was left running when the lights went out ----------
const GM=5.2e6,mk=i=>{const r=i?235:320,a=.8+(i?Math.PI:0),v=Math.sqrt(GM/r)*(i?1.05:.92);return{i,x:Math.cos(a)*r,y:-Math.sin(a)*r,vx:-Math.sin(a)*v,vy:-Math.cos(a)*v,h:Math.atan2(-Math.cos(a),-Math.sin(a)),w:0,gun:rnd(1.2,2.5)}},
 deal=()=>{war={...war,S:[mk(0),mk(1)],B:[],X:[],over:0}},startWar=(play=0)=>{war={play,mine:0,key:{}};deal();M.wipe();if(!play&&!calm)hit([[70,2,2],[1800,3,.15]],.5)};
const bang=s=>{s.dead=1;for(let i=0;i<70;i++){const a=rnd(0,TAU),v=rnd(0,90);war.X.push({x:s.x,y:s.y,vx:s.vx*.3+Math.cos(a)*v,vy:s.vy*.3+Math.sin(a)*v,t:rnd(.5,2)})}war.over=3.2;hit([[55,1.2,3],[300,1,.5]],.7)},
 fire=s=>{const a=s.h;war.B.push({x:s.x+Math.cos(a)*36,y:s.y+Math.sin(a)*36,vx:s.vx+Math.cos(a)*330,vy:s.vy+Math.sin(a)*330,t:2.2,by:s});click(.5)};
const fly=dt=>{const{S,B,X,key}=war;for(const s of S){if(s.dead)continue;const e=S[1-s.i],r=Math.max(30,hy(s.x,s.y)),k=GM/r**3*dt;s.vx-=s.x*k;s.vy-=s.y*k;s.x+=s.vx*dt;s.y+=s.vy*dt;s.burn=0;s.gun-=dt;
  if(war.mine&&s.i===1){s.w+=((key.r?2.6:0)-(key.l?2.6:0)-s.w)*Math.min(1,dt*9);s.h+=s.w*dt;if(key.u){s.vx+=Math.cos(s.h)*85*dt;s.vy+=Math.sin(s.h)*85*dt;s.burn=1}if((key.f||war.tap)&&s.gun<0){war.tap=0;s.gun=.45;fire(s)}}
  else{const V=Math.sqrt(GM/r),n=[s.x/r,s.y/r],spin=s.x*s.vy-s.y*s.vx<0?-1:1,R=s.i?235:320,dx=-n[1]*V*spin+n[0]*(R-r)*.7-s.vx,dy=n[0]*V*spin+n[1]*(R-r)*.7-s.vy;if(r>405||r<125)s.fix=1;else if(hy(dx,dy)<14)s.fix=0;
   const a=s.fix?Math.atan2(dy,dx):e.dead?Math.atan2(s.vy,s.vx):Math.atan2(e.y+(e.vy-s.vy)*.5-s.y,e.x+(e.vx-s.vx)*.5-s.x),q=((a-s.h+Math.PI)%TAU+TAU)%TAU-Math.PI;s.w+=(clamp(q*4,-1.5,1.5)-s.w)*Math.min(1,dt*4);s.h+=s.w*dt;if(s.fix&&Math.abs(q)<.35){s.vx+=Math.cos(s.h)*55*dt;s.vy+=Math.sin(s.h)*55*dt;s.burn=1}
   if(s.gun<0&&!s.fix&&!e.dead&&Math.abs(q)<.22){s.gun=rnd(1.6,4);fire(s)}}
  if(r<=30&&!s.dead)bang(s);if(hy(s.x,s.y)>530){const k=-515/hy(s.x,s.y);s.x*=k;s.y*=k}}
 for(const b of B){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(hy(b.x,b.y)<15)b.t=0;for(const s of S)if(!s.dead&&(s!==b.by||b.t<1.7)&&hy(s.x-b.x,s.y-b.y)<18){b.t=0;bang(s)}}war.B=B.filter(b=>b.t>0);for(const b of X){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt}war.X=X.filter(b=>b.t>0);
 const[a,b]=S;if(!a.dead&&!b.dead&&hy(a.x-b.x,a.y-b.y)<22){bang(a);bang(b)}if(war.over&&(war.over-=dt)<=0)deal()};
let stars=null;const scene=()=>{const P=[];stars??=M.sky(2400);for(let i=0;i<stars.length;i+=3)P.push([stars[i],stars[i+1],stars[i+2]*.7]);for(let j=0;j<4;j++){const a=rnd(0,TAU),l=rnd(8,26);for(let i=-l;i<=l;i+=3.4)P.push([Math.cos(a)*i,Math.sin(a)*i,.8])}
 for(const s of war.S){if(s.dead)continue;const C=Math.cos(s.h),N=Math.sin(s.h);for(const[a,b]of h.ships[s.i]){const u=(18-b)*1.6,v=a*1.6;P.push([s.x+u*C-v*N,s.y+u*N+v*C,1])}if(s.burn)for(let i=rnd(6,20);i>0;i-=3)P.push([s.x-C*(28+i),s.y-N*(28+i),1.3])}
 for(const b of war.B)P.push([b.x,b.y,1.4]);for(const b of war.X)P.push([b.x,b.y,Math.min(1,b.t)]);return P};
// What failing deflection does to a picture made of points. Bands of it slide, the whole of it rolls, some points land nowhere near, and a second copy stands beside the first
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s)},bad=(P,a,c=0)=>{if(calm)return c>.5?[]:P;if(a<.01&&c<.01)return P;const st=Math.floor(T*5),roll=a>.25?(a*a*900*Math.sin(T*1.3+1)):0,Q=[],two=a>.15;for(let i=0;i<P.length;i++){let[x,y,b]=P[i];const n=hash(i*1.7+.3);if(n<a*.55){x+=(hash(i+st*.37)-.5)*900*a;y+=(hash(i*2.3+st)-.5)*900*a;b*=.7}y=((y+roll+512)%1024+1024)%1024-512;const B=Math.floor((y+512)/73);x+=(hash(B+st*3.1)-.5)*420*a*(hash(B*9+st)>.45?1:.1)+Math.sin(y*.02+T*3)*50*a;x*=1+a*.3*Math.sin(T*2.1);x*=1-c;y*=1-c;Q.push([x,y,b]);if(two&&i%2)Q.push([x+70*a,y-22*a,b*.45])}return Q};
const warA=t=>t<.9?[1,1-ease(t/.9)*.25]:t<1.7?[.9,.75*(1-ease((t-.9)/.5))]:t<2.5?[.55,0]:t<2.9?[.8,ease((t-2.5)/.3)]:t<3.4?[.5,1-ease((t-2.9)/.4)]:t<5?[.5*(1-ease((t-3.4)/1.5)),0]:t<9.4?[t>7&&t<7.35?.22:0,0]:t<11?[ease((t-9.4)/1.5),0]:t<11.5?[1,ease((t-11)/.45)]:[1,1];
// The listing as loose points, for while it pulls itself together
const loose=()=>{const L=M.listing(off,-1,tune,0,HEAD()),P=[];for(let i=0;i<L.length;i+=3)P.push([L[i],L[i+1],L[i+2]]);return P};let LP=null;
// ---------- Lining up the program ----------
const pick=i=>{const n=(i+17)%17;if(n===sel)return;sel=n;zip=1;rev++;click(.35);bar()},tab=d=>{if(stage!=='list')return;const v=clamp(off[sel]+d,-2,2);if(v===off[sel])return click(.2);const n=left();off[sel]=v;zip=0;rev++;calmAt=T;
 if(!v){clunk(.45);jolt=.25;const y=M.LY(sel)+14;for(let x=-318;x<330;x+=12)live.push({x,y:y+20,at:T,r:2})}else click(.7);if(left()!==n)rows();save();bar();if(!left()){cpu.start(time()+.35);bar()}};
const send=()=>{loaded=1;go('send');clunk(.9);relay(.3);M.wipe()};
const cell=(i,k)=>{const v=tune[i]&31^1<<k;tune[i]=v||32;rows();if(v>>k&1)stone(k);rev++;save()};
// ---------- The words and buttons under it ----------
const FINE=()=>!matchMedia('(pointer:coarse)').matches;
let deckD=null,words=[],down={},dirty=1,cover=0,cur=[0,0],plate=[0,0,0,0];
const wrap=t=>{const n=deckD?Math.floor((deckD.D.win[2]-9)/6):24,L=[''];for(const w of t.toUpperCase().split(' ')){const l=L[L.length-1];l&&l.length+1+w.length>n?L.push(w):L[L.length-1]=l?l+' '+w:w}return L.slice(0,wide0()?4:3)},wide0=()=>deckD?.D.H===62;
const note=t=>{if(t!==say0||!t)$('mnote').textContent=t;say0=t;words=t?wrap(t):[];dirty=1};
// Which keys can be used now. The rest stay where they are, dark or under their cover
const lamps=()=>{const L={},n=left();if(stage==='list'){if(n){L.up=L.down=1;L.left=off[sel]>-2?1:0;L.right=off[sel]<2?1:0}else L.go=1}else if(stage==='tune'){L.up=L.down=L.left=L.right=L.go=L.clear=1}else if(stage==='war'&&war?.play)L.up=L.left=L.right=L.go=1;
 if(loaded&&stage!=='send'){L.code=stage==='done'?1:.4;L.tune=stage==='tune'?1:.4;L.war=stage==='war'?1:.4}return L};
const bar=()=>{let t='';const n=left();
 if(stage==='power')t='Plug in the lead from ART-0';else if(stage==='wires')t='The glass is dark. Join the loose wires';
 else if(stage==='list')t=!n?'GO sends it to ART-0':n===BAD&&!sel?FINE()?'Cursor keys or WASD. Tab each line into its column':'Tap a line. Left and right tab it into its column':M.LINES[sel][2];
 else if(stage==='send')t='ART-0 is listening';else if(stage==='done')t='Look for Tape among the tools of ART-0';else if(stage==='tune')t='Tap a point to give that stone a beat';else if(stage==='war'&&war?.play)t=FINE()?'WASD or cursor keys fly it. Space fires':'You fly the Needle. Up burns, GO fires';
 note(t);keys()};
const keys=()=>{const L=lamps();for(const n of M.NAMES){const b=$('k'+n),o=!(L[n]>0);if(b.disabled!==o)b.disabled=o}dirty=1};
// What it says of itself, over the listing, always in the same two lines
const HEAD=()=>stage==='tune'?['CHIME PLAYER','WRITE IT A TUNE']:loaded&&stage!=='send'?['TAPE IS ABOARD ART-0','USE TAPE WHERE CAIRNS SING']:stage==='send'?['CHIME PLAYER','SENDING TO ART-0']:left()||stage==='war'?['CHIME PLAYER. DAMAGED','LINE IT UP AND IT WILL PLAY']:['CHIME PLAYER. READY','PRESS GO AND ART-0 PLAYS IT'];
const act=n=>{if(stage==='list'){if(n==='up')pick(sel-1);else if(n==='down')pick(sel+1);else if(n==='left')tab(-1);else if(n==='right')tab(1);else if(n==='go'&&!left())send()}
 else if(stage==='tune'&&M.NAMES.indexOf(n)<5){if(n==='go')return cell(...cur);cur=[clamp(cur[0]+(n==='right')-(n==='left'),0,15),clamp(cur[1]+(n==='up')-(n==='down'),0,4)];rev++;click(.3)}
 if(!loaded||stage==='send')return;if(n==='clear'&&stage==='tune'){const empty=tune.every(v=>v===32);tune=empty?[...M.TUNE]:tune.map(()=>32);rows();rev++;click();save();note(empty?'The old tune is back':'Clear. Press again for the old tune');return}
 if(n==='code'&&stage!=='done'||n==='tune'&&stage!=='tune'){click();M.wipe();war=null;rev++;go(n==='code'?'done':'tune')}else if(n==='war'&&stage!=='war'){click();startWar(1);go('war')}};
// A finger or a key throws the same switch. Held down, up and down run on by themselves, and a line stops when it falls true
let touched=0,again=0;const throwOn=n=>{if(!(lamps()[n]>0))return;wakeSound();down[n]=1e9;dirty=1;clearTimeout(again);if(stage==='war'&&war?.play&&FLY[n]){if(!war.mine){take();war.S[1].gun=0}war.key[FLY[n]]=1;if(n==='go')war.tap=1;return}act(n);if(!(n in{up:1,down:1,left:1,right:1}))return;
 const run=()=>{if(!(down[n]>T+1)||stage!=='list'&&stage!=='tune'||stage==='list'&&(n==='left'||n==='right')&&!off[sel])return;act(n);again=setTimeout(run,n==='up'||n==='down'?62:150)};again=setTimeout(run,260)},throwOff=n=>{if(down[n])down[n]=T+.09;dirty=1;if(war&&FLY[n])war.key[FLY[n]]=0};
const FLY={left:'l',right:'r',up:'u',go:'f'};
// The plate never moves. Its size is settled by the screen alone, and not by the step
const measure=()=>{const side=W>H&&H<500,w1=!side&&W>=870,w=w1?0:side?Math.min(300,Math.floor(W*.38)):Math.min(W-16,420);deckD=M.deckWork(Math.floor(w/2),w1);deckD.w.warm(2);const{D}=deckD,pw=D.W*2,ph=D.H*2,x=side?W-pw-8:(W-pw)/2,y=H-ph-8;plate=[x,y,pw,ph];wide=side?pw+14:0;foot=side?0:ph+14;
 const b=$('mbar');Object.assign(b.style,{left:x+'px',top:y+'px',width:pw+'px',height:ph+'px'});const c=$('mkeys'),dp=Math.min(3,devicePixelRatio||1);c.width=Math.round(pw*dp);c.height=Math.round(ph*dp);for(const n of M.NAMES){const k=D.K[n];Object.assign($('k'+n).style,{left:k.x*2+'px',top:k.y*2+'px',width:k.w*2+'px',height:k.h*2+'px'})}note(say0)};
const deckDraw=dt=>{const want=loaded?1:0;if(cover<want){cover=calm?1:Math.min(1,cover+dt*1.1);dirty=1}for(const n in down)if(down[n]<=T){delete down[n];dirty=1}if(!dirty||!deckD?.w.done())return;dirty=0;const c=$('mkeys'),q=c.getContext('2d'),k=c.width/deckD.D.W;q.setTransform(k,0,0,k,0,0);M.drawDeck(q,deckD,{lit:lamps(),down,text:words,open:cover})};
// ---------- Where the eye is ----------
const view=()=>{const w=W-wide,H1=H-foot,top=12;if(stage==='power'||stage==='wires'||stage==='send'){const join=stage==='wires',b=tall?[-122,join?-36:-98,122,join?372:416]:wide&&join?[-36,-98,358,160]:[-126,-98,358,190],s=Math.min(w/(b[2]-b[0]+10),(H1-top)/(b[3]-b[1]+6));return{s,x:(b[0]+b[2])/2,y:(b[1]+b[3])/2,cx:w/2,cy:top+(H1-top)/2}}
 const s=Math.min(w,H1-4)/147;return{s,x:0,y:0,cx:w/2,cy:H1/2+1}};
const layout=()=>{const v=view();return{s:v.s,X:v.cx-v.x*v.s,Y:v.cy-v.y*v.s}};
const fit=()=>{if(!up)return;const r=$('mpic').getBoundingClientRect();if(r.width!==W||r.height!==H){D=Math.min(2,devicePixelRatio||1);W=r.width||1;H=r.height||1;measure();cv.width=W*D;cv.height=H*D;}tall=H>W*1.05?1:0;if(!held&&!plug.in){[plug.x,plug.y]=rest()}else if(plug.in){const[x,y]=mouth();plug.x=x;plug.y=y+6}lead=tall?[-260,430]:[-460,200];cam=layout()};
const put=()=>{const L=layout(),k=calm?1:.085,f=1-Math.pow(1-k,(T-last)*60||1);cam??=L;const a=Math.log(cam.s),b=Math.log(L.s);cam={s:Math.exp(lerp(a,b,f)),X:lerp(cam.X,L.X,f),Y:lerp(cam.Y,L.Y,f)};
 // Coming in from the world, it grows out of the spot where it lay
 const o=h.from,e=ease(z);return e>=1||!o?{...cam,a:0}:{s:o.s*Math.pow(cam.s/o.s,e),X:lerp(o.x,cam.X,e),Y:lerp(o.y,cam.Y,e),a:o.a*(1-e)}};
// ---------- Drawing ----------
const bundle=i=>{const a=M.HOLE(i),e=ends[i],on=joins[i];return[a[0],a[1],a[0]+(i-2)*2,a[1]+34,on?e[0]+(i-2)*3:e[0]+(a[0]<e[0]?-16:16),on?e[1]-34:e[1]-22,e[0],e[1]]};
const frame=()=>{if(!up)return;raf=requestAnimationFrame(frame);last=T;T=now();const dt=Math.min(.05,T-last);for(const w of[...wake])if(T>=w[0]){wake.splice(wake.indexOf(w),1);w[1]()}
 z=clamp(z+dir*dt/(calm?.01:dir>0?.95:.6),0,1);if(dir<0&&z<=0){up=0;cancelAnimationFrame(raf);h.done();return}
 const e=ease(z),c=put(),t=T-at0,ph=joins.filter(Boolean).length;jolt*=.88;glow+=(1-glow)*.05;if(cpu&&(stage==='list'||stage==='tune'||stage==='done'))cpu.run(time()+.09);live=live.filter(p=>T-p.at<4);
 h.world?.(c,e);
 // ----- the background, dark rock
 g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);const veil=ease((z-.3)/.42);if(veil>0){g.globalAlpha=veil;const q=g.createRadialGradient(c.X,c.Y,c.s*50,c.X,c.Y,c.s*260);q.addColorStop(0,'#221822');q.addColorStop(.5,'#120d14');q.addColorStop(1,'#070509');g.fillStyle=q;g.fillRect(0,0,W,H);g.globalAlpha=1}
 g.globalAlpha=ease(z/.3);g.translate(c.X+rnd(-1,1)*jolt*4,c.Y+rnd(-1,1)*jolt*4);g.scale(c.s,c.s);g.rotate(c.a);
 const s={t:T,on:0,lit,glow:glow*(stage==='war'?1:.9+.1*Math.sin(T*3)),calm,live,ac:cpu?.ac??(Math.floor(T*3)*40503&0o777777),pc:cpu?.pc??(Math.floor(T*4)*13&0o7777),dust:1,dim:power?0:.28};
 if(stage==='wires'){const k=T-blink;if(blink&&k<1.5&&!calm){s.on=1;war||startWar();fly(dt);s.field=bad(scene().filter((_,i)=>hash(i)<.1+ph*.16),.9-ph*.07,ease((k-.9)/.5)).map(p=>[p[0],p[1],p[2]*.6])}else if(blink)M.wipe()}
 else if(stage==='war'){s.on=1;for(let i=0;i<2;i++)fly(dt/2);if(war.play){s.field=scene();if(!war.mine){const P=[];M.head(P,FINE()?['WASD OR CURSOR KEYS','SPACE FIRES']:['THE SWITCHES FLY IT','GO FIRES']);for(let i=0;i<P.length;i+=3)s.field.push([P[i],P[i+1],.8])}}else{const[a,c]=warA(t);if(t<11.5)s.field=bad(scene(),a,c);else if(t<12)s.field=[[0,0,1.4],[2,1,1.4],[-2,-1,1.4]];else{LP??=loose();const a=1-ease((t-12)/2.2);s.field=bad(LP,a,1-ease((t-12)/.6));if(t>14.4){LP=null;war=null;sel=0;load();rev++;calmAt=T;go('list');save()}}}}
 else if(stage==='list'||stage==='done'||stage==='send'){s.on=1;if(stage==='send'){const n=Math.min(17,Math.floor(Math.max(0,t-1)/.19));s.key='s'+n;s.pts=()=>M.listing(off,-1,tune,n,HEAD());if(t>1&&n<17){for(let i=0;i<5;i++)live.push({x:rnd(-300,300),y:rnd(M.LY(n),500),at:T,r:2.4,quick:i%4});if(Math.floor(t/.095)!==Math.floor((t-dt)/.095))hit([[rnd(700,1000),5,.6],[170,2,1],[2600,7,.2]],.05)}s.pc=Math.random()*4096|0;s.ac=Math.random()*262144|0;
   if(t>5.1){clunk(.8);rows();cpu.start(time()+.2);save();rev++;h.sent?.();go('done')}}
  else{s.key=(zip?'m':'l')+rev;s.pts=()=>M.listing(off,stage==='list'&&left()?sel:-1,tune,0,HEAD())}
  // The line being read glows at the left
  if(stage!=='send'&&cpu){for(let i=0;i<17;i++){if(cpu.seen>>i&1)hot[i]=1;hot[i]*=.86}cpu.seen=0;s.marks=[];hot.forEach((v,i)=>{if(v>.06)for(let j=0;j<3;j++)s.marks.push([-352+off[i]*M.TAB-j*11,M.LY(i)+16,v*(.9-j*.25),3.4])})}
  if(stage==='list'&&left()&&T-calmAt>35&&!calm)s.flick=off.findIndex(Boolean)}
 else if(stage==='tune'){s.on=1;s.key='t'+rev;s.pts=()=>M.grid(tune,cur,HEAD())}
 M.draw(g,s);
 // ----- the hatch in its side, and the lead
 const near=stage==='power'||stage==='wires'||stage==='send'||cam.s<layout().s*.92;if(near&&veil>0){g.globalAlpha=veil;const[px,py]=P0(),dark=stage==='power';
  // Two short pipes join it to the case
  g.save();g.translate(px,py);if(tall)for(const x of[-60,60])M.wire(g,[x,-118,x,-110,x,-98,x,-88],'#4b4247',9);else for(const y of[-46,8])M.wire(g,[-140,y,-130,y,-118,y,-106,y],'#4b4247',9);M.pic(g,'p',0,0);
  g.save();g.translate(-99,-56);g.rotate(-.05);g.shadowColor='#000a';g.shadowBlur=4*c.s;g.shadowOffsetY=2*c.s;g.drawImage(M.cardPic(),0,0,36,58);g.restore();
  for(const i of[0,1,2,3,4].sort((a,b)=>(a===held?.wire)-(b===held?.wire)||!!joins[b]-!!joins[a])){const[col,n]=M.COLS[i];M.wire(g,bundle(i),col,5.2,n,{lug:1});if(i===picked){g.strokeStyle='#f5f3f7aa';g.lineWidth=.8;g.beginPath();g.arc(...ends[i],9+Math.sin(T*5),0,TAU);g.stroke()}}
  if(power&&joins.some(Boolean))joins.forEach((j,i)=>{if(j){const[x,y]=M.TERM(j-1);Carriage.glow(g,x,y,9,'#ff9a4a',.22+.08*Math.sin(T*4+i))}});
  if(dark&&!power){g.fillStyle='#07050955';g.fillRect(-69,-77,166,138)}g.restore();
  const P=plug,L=lead,swing=held?.plug||P.in?0:Math.sin(T*1.1)*.03,run=[L[0],L[1],L[0]+70,L[1]+(tall?-4:6),P.x-6,P.y+62,P.x,P.y+22];M.wire(g,run,'#6d625c',7.5);
  // Current, or the program, going along it
  if(stage==='send'&&t>1.2&&t<4.8)for(let i=0;i<9;i++){const u=1-((T*.9+i/9)%1),v=1-u,a=v*v*v,b=3*v*v*u,d=3*v*u*u,f=u*u*u;Carriage.glow(g,a*run[0]+b*run[2]+d*run[4]+f*run[6],a*run[1]+b*run[3]+d*run[5]+f*run[7],7,'#ffb060',.5)}
  M.pic(g,'u',P.x,P.y,swing);if(P.in||stage!=='power'){const[x,y]=mouth();g.save();g.beginPath();g.rect(x-15,y-26,30,24);g.clip();M.pic(g,'p',px,py);g.restore()}
  sparks=sparks.filter(k=>T-k[2]<.5);for(const[x,y,a]of sparks){const k=(T-a)/.5;g.fillStyle='#ffe2b0';for(let i=0;i<9;i++){const q=hash(i+a)*TAU,d=k*(12+18*hash(i*3+a));g.globalAlpha=(1-k)*.9;g.beginPath();g.arc(x+Math.cos(q)*d,y+Math.sin(q)*d+k*k*16,.7,0,TAU);g.fill()}Carriage.glow(g,x,y,16,'#ffc980',(1-k)*.6)}g.globalAlpha=1}
 g.globalAlpha=1;$('desk').style.setProperty('--on',deckD?.w.done()?ease((z-.7)/.3):0);deckDraw(dt)};
// ---------- Hands ----------
const at=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-cam.X)/cam.s,(e.clientY-r.top-cam.Y)/cam.s]},touch=()=>Math.max(11,24/cam.s);
const press=e=>{if(dir<0||z<.9)return;h.audio();ac=h.ac();room=h.room();out=h.out();if(power)humOn(),humTo(.3,1,.5);const[x,y]=at(e),gx=x/M.GLASS*512,gy=y/M.GLASS*512,[px,py]=P0();cv.setPointerCapture?.(e.pointerId);
 if(stage==='power'&&!plug.in&&x>plug.x-touch()-8&&x<plug.x+touch()+8&&y>plug.y-44&&y<plug.y+48){held={plug:1,dx:plug.x-x,dy:plug.y-y,x,y};click(.4);return}
 if(stage==='wires'){let b=-1,d=touch()+5;for(let i=0;i<5;i++)if(!joins[i]){const k=hy(ends[i][0]+px-x,ends[i][1]+py-y);if(k<d){d=k;b=i}}
  if(b>=0){held={wire:b,x,y,was:picked};picked=b;click(.3);return}if(picked>=0){const k=term(x-px,y-py);if(k>=0){join(picked,k);if(joins[picked])picked=-1;return}}}
 if(stage==='list'&&hy(gx,gy)<520){if(left()){const i=M.lineAt(gy);pick(i);held={line:1,x:gx}}return}
 if(stage==='tune'&&hy(gx,gy)<520){const c=M.cellAt(gx,gy);if(c){cur=c;cell(...c)}return}
 if(stage==='war'||stage==='send')return;
 // Anywhere off the machine lets go of it
 const on=stage==='power'||stage==='wires'?x>-126&&x<124&&y>-98&&y<160||Math.abs(x-px)<126&&Math.abs(y-py)<112||y>plug.y-50&&Math.abs(x-plug.x)<70:hy(x,y)<M.GLASS*1.3;if(!on)shut()};
const term=(x,y)=>{let b=-1,d=touch()+4;for(let i=0;i<6;i++){const[a,c]=M.TERM(i),k=hy(a-x,(c-y)*.8);if(k<d){d=k;b=i}}return b};
const drag=e=>{if(!held)return;const[x,y]=at(e),[px,py]=P0();if(held.plug){const[mx,my]=mouth();plug.x=x+held.dx;plug.y=y+held.dy;if(hy(plug.x-mx,plug.y-20-my)<14){plug.x=lerp(plug.x,mx,.6)}if(Math.abs(plug.x-mx)<9&&plug.y<my+22&&plug.y>my-26){held=null;plugIn()}}
 else if(held.wire!=null){const i=held.wire;if(hy(x-held.x,y-held.y)>3)held.moved=1;if(held.moved)ends[i]=[clamp(x-px,-66,94),clamp(y-py,-50,58)]}
 else if(held.line){const gx=x/M.GLASS*512,d=gx-held.x;if(Math.abs(d)>M.TAB*.7){tab(Math.sign(d));held.x+=Math.sign(d)*M.TAB;if(!left())held=null}}};
const drop=e=>{if(!held)return;const k=held;held=null;const[x,y]=at(e),[px,py]=P0();if(k.plug){if(hy(x-k.x,y-k.y)<4){const[mx,my]=mouth();const a=[plug.x,plug.y];for(let i=1;i<=8;i++)later(i*.022,()=>{plug.x=lerp(a[0],mx,i/8);plug.y=lerp(a[1],my+18,i/8);if(i===8)plugIn()})}else if(!plug.in){const a=[plug.x,plug.y],b=rest();for(let i=1;i<=8;i++)later(i*.02,()=>{if(held||plug.in)return;plug.x=lerp(a[0],b[0],i/8);plug.y=lerp(a[1],b[1],i/8)})}}
 else if(k.wire!=null&&k.moved){const i=k.wire,t=term(ends[i][0],ends[i][1]);if(t>=0)join(i,t);if(picked===i)picked=-1}else if(k.wire!=null&&k.was===k.wire)picked=-1};
// Keys are known by where they lie, so that other keyboards work too
const keyOf=e=>({ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'go',NumpadEnter:'go',Space:'go'})[e.code];
const key=e=>{if(!up||e.key==='Escape'||e.ctrlKey||e.metaKey||e.altKey)return;const n=keyOf(e),on=document.activeElement?.tagName==='BUTTON'&&$('desk').contains(document.activeElement);e.stopPropagation();if(dir<0||on&&n==='go')return;let did=!!n;
 if(e.code==='Tab'){if(stage!=='list'||!left())return;did=1;wakeSound();tab(e.shiftKey?-1:1)}else if(e.repeat);
 else if(stage==='power'&&n==='go'){if(!plug.in){wakeSound();plugIn()}}else if(stage==='wires'&&e.key>='1'&&e.key<='6'){wakeSound();const i=+e.key-1;if(picked<0){if(i<5&&!joins[i])picked=i}else{join(picked,i);picked=-1}did=1}
 else if(n)throwOn(n);if(did)e.preventDefault()},
 take=()=>{if(!war.mine){war.mine=1;deal();bar()}},wakeSound=()=>{h.audio();ac=h.ac();room=h.room();out=h.out()};
const wire=()=>{if(wired)return;wired=1;cv=$('mcv');g=cv.getContext('2d');new ResizeObserver(fit).observe($('mpic'));cv.onpointerdown=press;cv.onpointermove=drag;cv.onpointerup=drop;cv.onpointercancel=()=>{held=null};
 $('mclose').onclick=()=>shut();
 for(const n of M.NAMES){const b=$('k'+n);b.onpointerdown=e=>{if(b.disabled)return;b.setPointerCapture(e.pointerId);touched=1;throwOn(n)};b.onpointerup=b.onpointercancel=()=>{throwOff(n);b.blur()};b.onclick=e=>{if(touched){touched=0;return}throwOn(n);throwOff(n)};b.oncontextmenu=e=>e.preventDefault()}
 addEventListener('keydown',key,true);addEventListener('keyup',e=>{const n=keyOf(e);if(n)throwOff(n)},true);addEventListener('blur',()=>{for(const n in down)throwOff(n)})};
const shut=()=>{if(!up||dir<0)return;dir=-1;held=null;wake=[];cpu=null;humOff();h.leave?.()};
// The game hands over its sound, what was saved, and the place on the screen where the machine lies
const open=host=>{h=host;wire();cancelAnimationFrame(raf);up=1;dir=1;z=h.from?0:1;T=last=now();at0=T;live=[];wake=[];sparks=[];held=null;picked=-1;jolt=0;blink=0;war=null;LP=null;cpu=null;cam=null;M.wipe();ac=h.ac();room=h.room();out=h.out();lastRing=-1;rev++;
 const s=h.saved||{},arr=(a,n,f,d)=>Array.isArray(a)&&a.length===n&&a.every(f)?[...a]:[...d];power=s.power?1:0;tries=0;lit=power;glow=1;joins=arr(s.joins,5,(v,i)=>v===0||v===M.TO[i]+1,[0,0,0,0,0]);ends=joins.map((j,i)=>j?[...M.TERM(j-1)]:[...wireHome(i)]);off=arr(s.off,17,v=>Number.isInteger(v)&&Math.abs(v)<3,M.OFF);loaded=s.loaded?1:0;if(loaded)off=off.map(()=>0);tune=arr(s.tune,16,v=>v>0&&v<33,M.TUNE);sel=0;calmAt=T;plug.in=power;
 if(power){humOn();humTo(.3,1,.6)}const all=joins.every(Boolean);stage=!power?'power':!all?'wires':loaded?'done':s.seen?'list':'war';if(stage==='war')startWar();if(stage==='list'||stage==='done')load();cover=loaded;cur=[0,0];down={};W=0;fit();bar();frame()};
return{open,shut,get up(){return up},get state(){return{plate:plate.map(Math.round),words:[...words],deck:!!deckD?.w.done(),stage,z,power,joins:[...joins],off:[...off],sel,loaded,tune:[...tune],t:T-at0}},spot:(k,i)=>{const f=([x,y])=>{const r=cv.getBoundingClientRect();return[r.left+cam.X+x*cam.s,r.top+cam.Y+y*cam.s]};return k==='plug'?f([plug.x,plug.y+6]):k==='mouth'?f([mouth()[0],mouth()[1]+14]):k==='wire'?f(toP(...ends[i])):k==='term'?f(toP(...M.TERM(i))):f([0,M.LY(i)/512*M.GLASS+1.8])},skip:t=>{at0-=t}}})();
