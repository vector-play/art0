'use strict';
// The picture in the About box. Spacewar! as it looked on the PDP-1's round display, with Peter Samson's Expensive Planetarium behind it.
// The stars are the ones in stars.js. As in his routine, the display holds an eighth of the sky, 45 degrees across, and the stars drift
// from left to right as they do for someone facing south. His sky moved far too slowly to watch. This one turns at the speed of the sky over Tor,
// once in ten minutes, and opens on the part of it that is highest there at that moment.
// The Needle and the Wedge fly themselves. They fall round the star, steer when an orbit drifts too near or too far, and fire now and then.
window.Planetarium=(()=>{
const TAU=Math.PI*2,ALL=8192,HALF=512,DAY=600,GM=5.2e6,CORE=15,LIFE=2.3,mod=(a,n)=>((a%n)+n)%n,turn=(a,b)=>mod(b-a+Math.PI,TAU)-Math.PI,rnd=(a,b)=>a+Math.random()*(b-a);
const GLOW='#bfd4ff',WARM='#9fd0a0'; // the flash of the phosphor, and what lingers after it
let run=0;
// Constellations by where they lie along the sky
const mid=Object.entries(window.FIGURES||{}).map(([k,f])=>{const X=f.s.filter((_,i)=>!(i%2)),x0=X[0],D=X.map(x=>mod(x-x0+ALL/2,ALL)-ALL/2);return[k,mod(x0+D.reduce((a,b)=>a+b,0)/D.length,ALL),f.s.length]});
const off=(x,c)=>mod(x-c+ALL/2,ALL)-ALL/2;
const list=a=>a.length<2?a[0]||'':a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const passing=c=>{const F=mid.filter(m=>Math.abs(off(m[1],c))<330).sort((a,b)=>b[2]-a[2]).slice(0,2).map(m=>SKYNAMES[m[0]]);return F.length?'High over '+WORLDS.home+' now, '+list(F):'A quiet stretch of sky over '+WORLDS.home};
// o.ships are the two outlines, and o.ra is the right ascension now overhead on Tor, in radians
const start=(cv,cap,o)=>{const me=++run,g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let W=0,c=o.ra/TAU*ALL,last=0,S,T=[],B=[],over=0,said='',sayAt=0,tt=0;
 const reset=()=>{T=[];over=0;S=[1,-1].map((s,i)=>{const r=i?235:330,a=Math.PI*.25+(i?Math.PI:0),v=Math.sqrt(GM/r)*(i?1.08:.9);return{p:o.ships[i],x:Math.cos(a)*r,y:-Math.sin(a)*r,vx:-Math.sin(a)*v,vy:-Math.cos(a)*v,h:Math.atan2(-Math.cos(a),-Math.sin(a)),w:0,burn:0,gun:rnd(2.5,6),old:[]}})};
 const pull=(b,dt)=>{const r=Math.max(30,Math.hypot(b.x,b.y)),k=GM/r/r/r*dt;b.vx-=b.x*k;b.vy-=b.y*k;b.x+=b.vx*dt;b.y+=b.vy*dt;return r};
 const burst=s=>{s.dead=1;for(let i=0;i<90;i++){const a=rnd(0,TAU),v=rnd(5,110)*Math.random();B.push({x:s.x,y:s.y,vx:s.vx*.25+Math.cos(a)*v,vy:s.vy*.25+Math.sin(a)*v,t:rnd(.5,2.2)})}over=3.4};
 const step=dt=>{tt+=dt;for(const[i,s]of S.entries()){if(s.dead)continue;const e=S[1-i],r=pull(s,dt);s.burn=0;
   // Near the edge or near the star it steers for a round orbit. Otherwise it turns to face the other ship
   const V=Math.sqrt(GM/r),n=[s.x/r,s.y/r],spin=s.x*s.vy-s.y*s.vx<0?-1:1,R=i?235:320,wx=-n[1]*V*spin+n[0]*(R-r)*.7,wy=n[0]*V*spin+n[1]*(R-r)*.7,dx=wx-s.vx,dy=wy-s.vy,need=Math.hypot(dx,dy);
   if(r>405||r<120)s.fix=1;else if(need<14)s.fix=0;
   let aim;if(s.fix)aim=Math.atan2(dy,dx);else if(e.dead)aim=Math.atan2(s.vy,s.vx);else{const d=Math.hypot(e.x-s.x,e.y-s.y),t=d/330;aim=Math.atan2(e.y+(e.vy-s.vy)*t*.8-s.y,e.x+(e.vx-s.vx)*t*.8-s.x)}
   const q=turn(s.h,aim);s.w+=(Math.max(-1.5,Math.min(1.5,q*4))-s.w)*Math.min(1,dt*4);s.h+=s.w*dt;
   if(s.fix&&Math.abs(q)<.35){s.vx+=Math.cos(s.h)*55*dt;s.vy+=Math.sin(s.h)*55*dt;s.burn=1}
   if((s.gun-=dt)<0&&!s.fix&&!e.dead&&Math.abs(q)<.2){s.gun=rnd(2.5,7);const a=s.h+rnd(-.2,.2);T.push({x:s.x+Math.cos(a)*34,y:s.y+Math.sin(a)*34,vx:s.vx+Math.cos(a)*330,vy:s.vy+Math.sin(a)*330,t:LIFE,by:s,old:[]})}}
  for(const b of T){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(Math.hypot(b.x,b.y)<CORE)b.t=0;for(const s of S)if(!s.dead&&(s!==b.by||b.t<LIFE-.5)&&Math.hypot(s.x-b.x,s.y-b.y)<17){b.t=0;burst(s)}}T=T.filter(b=>b.t>0);
  for(const b of B){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt}B=B.filter(b=>b.t>0);
  const[a,b]=S;if(!a.dead&&!b.dead&&Math.hypot(a.x-b.x,a.y-b.y)<20){burst(a);burst(b)}
  if(over&&(over-=dt)<=0)reset()};
 const dot=(x,y,r)=>{g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)};
 const ship=(s,x,y,h,r,z)=>{const C=Math.cos(h),N=Math.sin(h);for(const[a,b]of s.p){const u=(18-b)*z,v=a*z;dot(x+u*C-v*N,y+u*N+v*C,r)}};
 const draw=()=>{const d=Math.min(devicePixelRatio||1,3),w=Math.round(cv.clientWidth*d);if(!w)return;if(w!==W)cv.width=cv.height=W=w;const k=W/2/HALF,u=W/270;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(W/2,W/2,W/2,0,TAU);g.clip();
  let q=g.createRadialGradient(W/2,W*.46,0,W/2,W/2,W/2);q.addColorStop(0,'#10151b');q.addColorStop(.8,'#0a0d11');q.addColorStop(1,'#040506');g.fillStyle=q;g.fillRect(0,0,W,W);g.translate(W/2,W/2);
  // The constellations he noted beside his stars, drawn faintly so that the picture can be read. The PDP-1 showed only the points
  const css=cv.clientWidth,near=mid.filter(m=>Math.abs(off(m[1],c))<620);g.strokeStyle='#8fa9e8';g.lineWidth=Math.max(1,.75*u);g.globalAlpha=.34;g.beginPath();
  for(const[n]of near){const f=FIGURES[n],P=[];for(let i=0;i<f.s.length;i+=2)P.push([-off(f.s[i],c)*k,-f.s[i+1]*k]);for(let i=0;i<f.l.length;i+=2){const a=P[f.l[i]],b=P[f.l[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),e=3.2*u;if(l<e*2.5||l>W*.6)continue;const x=(b[0]-a[0])/l*e,y=(b[1]-a[1])/l*e;g.moveTo(a[0]+x,a[1]+y);g.lineTo(b[0]-x,b[1]-y)}}g.stroke();
  g.fillStyle='#b9c9f5';g.font=`500 ${(css<190?8.5:10)*W/css}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='center';const box=[];
  for(const[n,X,z]of[...near].sort((a,b)=>b[2]-a[2])){const f=FIGURES[n].s,x=-off(X,c)*k,low=Math.min(...f.filter((_,i)=>i%2))*k,w=g.measureText(SKYNAMES[n]).width/2,h=12*W/css,y=Math.min(-low+h,W*.4),edge=Math.sqrt(Math.max(0,W*W*.235-y*y))-w;if(z<6||Math.abs(x)>edge||box.some(b=>Math.abs(b[0]-x)<b[2]+w+4&&Math.abs(b[1]-y)<h))continue;box.push([x,y,w]);g.globalAlpha=.72*Math.min(1,(edge-Math.abs(x))/(20*u));g.fillText(SKYNAMES[n],x,y)}
  // His four classes of brightness. At first the program made a star brighter by drawing it more often, and the glass glowed on between
  SAMSON.forEach((L,m)=>{g.fillStyle=GLOW;g.globalAlpha=[1,.95,.8,.55][m];g.beginPath();for(const[X,Y]of L){const x=-off(X,c);if(x*x+Y*Y<HALF*HALF)dot(x*k,-Y*k,[2.2,1.65,1.15,.85][m]*u)}g.fill()});
  // The heavy star is a line of points thrown out at a new angle each time
  g.fillStyle=GLOW;for(let j=0;j<4;j++){const a=rnd(0,TAU),l=rnd(8,26);g.globalAlpha=.75;g.beginPath();for(let i=-l;i<=l;i+=3.2)dot(Math.cos(a)*i*k,Math.sin(a)*i*k,.62*u);g.fill()}
  for(const s of S){g.fillStyle=WARM;s.old.forEach((p,i)=>{g.globalAlpha=.16*(i+1)/s.old.length;g.beginPath();dot(p[0]*k,p[1]*k,1.5*u);g.fill()});if(s.dead)continue;const z=1.45*k;
   g.fillStyle=GLOW;g.globalAlpha=.95;g.beginPath();ship(s,s.x*k,s.y*k,s.h,.58*u,z);g.fill();
   if(s.burn){const l=rnd(6,20);g.fillStyle='#fff';g.beginPath();for(let i=0;i<l;i+=2.6)dot((s.x-Math.cos(s.h)*(26+i))*k,(s.y-Math.sin(s.h)*(26+i))*k,.6*u);g.fill()}}
  for(const b of T){g.fillStyle=WARM;b.old.forEach((p,i)=>{g.globalAlpha=.4*(i+1)/b.old.length;g.beginPath();dot(p[0]*k,p[1]*k,.7*u);g.fill()});g.fillStyle='#fff';g.globalAlpha=1;g.beginPath();dot(b.x*k,b.y*k,1.05*u);g.fill()}
  g.fillStyle=GLOW;for(const b of B){g.globalAlpha=Math.min(1,b.t);g.beginPath();dot(b.x*k,b.y*k,.75*u);g.fill()}
  g.restore();g.globalAlpha=1};
 const trail=()=>{for(const s of S){if(s.dead)s.old.shift();else{s.old.push([s.x,s.y]);if(s.old.length>46)s.old.shift()}}for(const b of T){b.old.push([b.x,b.y]);if(b.old.length>9)b.old.shift()}};
 const say=()=>{const t=passing(mod(c,ALL));if(t!==said)cap.textContent=said=t};
 const B1=document.getElementById('scopeb'),B2=document.getElementById('how'),H=document.getElementById('howto');if(B1&&B2&&H)B1.onclick=B2.onclick=()=>{const on=H.hidden;H.hidden=!on;H.parentNode.classList.toggle('how',on);B1.setAttribute('aria-pressed',on);B2.textContent=on?'Back to the credits':'How the stars get there'};
 reset();for(let i=0;i<90;i++){step(1/60);if(i%2)trail()}say();
 if(still){draw();addEventListener('resize',function f(){if(me===run&&cv.isConnected)draw();else removeEventListener('resize',f)});return}
 let acc=0,n=0;const go=t=>{if(me!==run||!cv.isConnected||cv.closest('[hidden]'))return;const dt=Math.min(.05,(t-last)/1000||0);last=t;c+=dt/DAY*ALL;acc+=dt;while(acc>=1/60){step(1/60);if(++n%2)trail();acc-=1/60}if(t>sayAt){sayAt=t+1500;say()}draw();requestAnimationFrame(go)};requestAnimationFrame(go)};
const row=(t,d)=>`<dt>${t}</dt><dd>${d}</dd>`,out=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
// The words of the About box. Every name credited here has to stay
// How the stars reach the screen, read from the source of versions 2B and 3.1. The scope and the button under it swap this for the credits
const BENCH='https://spacewar1962.github.io/spacewar/research/';
const stars=()=>`<div id="howto" hidden><h2>How the stars reach the screen</h2><ol><li><b>The table.</b> Spacewar! needed a night sky, so Peter Samson entered 469 real stars, each as two numbers, how far round the sky it lies and how far above or below the celestial equator. A full circle is 8,192 steps.</li><li><b>The window.</b> The screen shows 1,024 of those steps at a time, an eighth of the sky. The round tube cuts off the corners.</li><li><b>The brightness.</b> The stars come in four classes. In April 1962 the program drew the brightest twice on every pass, the next once, the third on every second pass and the faintest on every fourth, and the afterglow of the tube did the rest. By September each class had its own setting on the display.</li><li><b>The drift.</b> Every 32 passes the window moves one step and the stars slide to the right. That was too slow to watch here, so this sky turns once in ten minutes, as ${WORLDS.home}’s does.</li></ol><p>The PDP-1 showed only the points. The lines and names are added.${` ${out(BENCH,'The Spacewar! Research Bench')}`} runs the sky of each version.</p></div>`;
// What is marked x is left out on the smallest screens
const html=(version,history)=>{const W=WORLDS,x=t=>`<span class="x">${t}</span>`;return`<div class="aboutbox"><figure><button id="scopeb" type="button" aria-pressed="false" aria-label="Spacewar! on a round display. Two small ships circle a star in front of Peter Samson’s star field. Press to read how the stars reach the screen"><canvas id="scope"></canvas></button><figcaption><b id="passing"></b><span>Spacewar! on the PDP-1’s round display. The Needle and the Wedge fall round the star. Peter Samson wrote the sky behind them for Spacewar! Here it is speeded up to keep time with Tor’s</span><button id="how" type="button">How the stars get there</button></figcaption></figure><div class="words"><dl>${
 row('Designer','David M. Berry')+row('The '+FOLK.many,'Drawn by Hedda the Amazing. They are named after the piles of stones that mark a path')
 +row('The place',`${W.home}, named after the granite outcrops of Dartmoor, is a moon of the banded giant ${W.giant} in the ${W.star} system. Its sun is ${W.sun} and its sister moons are ${W.moons[0]} and ${W.moons[1]}. See ${out(history,`A History of ${W.home}`)}`)
 +row('Spacewar!',`Steve Russell with Martin Graetz, Wayne Wiitanen, Dan Edwards, Peter Samson, Alan Kotok and Robert A. Saunders, for the PDP-1 at MIT, 1961 to 1962.${x(' Hyperspace and the probe’s round tube come from it.')} In the public domain, from ${out('https://spacewar1962.github.io/spacewar/','the Spacewar! 1962 archive')}`)
 +row('The stars','Peter Samson wrote the Expensive Planetarium in 1962 to put a real night sky behind Spacewar!'+x(' All 469 of its stars turn over this game too, in their true places'))
 +row(SONG,'Prelude in C by Johann Sebastian Bach, 1722. Music inspired by the version by Peter Samson for the PDP-1')
 +row('Title music',`Requiem for Joe Plant by meme, 2026. Made with ${out('https://vector-lab-tools.github.io/abliterator/','Abliterator')}`)
 +row('ELIZA','Inspired by the program Joseph Weizenbaum described in 1966. Her words are new, and the pattern matching is Anthony Hay’s JavaScript')
 +row('The tribbles','In fond acknowledgement of Star Trek, from “The Trouble with Tribbles” by David Gerrold, 1967')
 +row('Inspired by','Douglas Adams')
 +row('Rockfall','Matter.js by Liam Brummitt')}</dl>${stars()}</div></div><p class="aboutver">Version ${version}</p>`};
return{start,html,passing}})();
