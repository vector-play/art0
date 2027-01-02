'use strict';
{
// ---------- Setup ----------
// World units are pixels. The ground is y = 0 and up is negative. Time runs in fixed steps of 1/60 s.
const VERSION='0.5.19'; // Goes up by 0.0.1 with every release
window.ART0V='?v='+VERSION;
// Browsers keep old files. Every address carries the version, and the title page asks the site which version is newest. If this one is older it goes and gets it,
// only ever from the title page. Just after a release the site can name the new version and still send the old page, so it looks at the page first, and if that
// is the old one it asks again a minute later, five times at most
const newer=(a,b)=>{const p=a.split('.').map(Number),q=b.split('.').map(Number);for(let i=0;i<3;i++)if(p[i]!==q[i])return p[i]>q[i];return false};
let asking=0,tries=0,touchedAt=-1e9,askedAt=-1e9;const atTitle=()=>mode==='title'&&!$('card').hidden&&$('card').className==='title'&&performance.now()-touchedAt>2500;
const fresh=()=>{if(window!==window.top||!/^https?:$/.test(location.protocol)||asking||navigator.onLine===false)return;asking=1;askedAt=performance.now();
 fetch('version.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{const v=d?.version,q=new URLSearchParams(location.search);if(!/^\d+\.\d+\.\d+$/.test(v||''))return;
  if(!newer(v,VERSION)){if(q.has('v')){q.delete('v');q.delete('r');const k=q.toString();history.replaceState(null,'',location.pathname+(k?'?'+k:'')+location.hash);fetch(location.pathname,{cache:'reload'}).catch(()=>{})}return}
  if(!atTitle())return;const n=q.get('v')===v?+(q.get('r')||0)+1:0;if(n>3)return;q.set('v',v);if(n)q.set('r',n);else q.delete('r');const to=location.pathname+'?'+q;
  return fetch(to,{cache:'reload'}).then(r=>r.ok?r.text():'').then(h=>{if(h.includes('game.js?v='+v+'"')){if(atTitle())location.replace(to+location.hash)}else if(tries++<5)setTimeout(()=>{if(atTitle())fresh()},6e4)})}).catch(()=>{}).finally(()=>{setTimeout(()=>{asking=0},4000)})};
addEventListener('pointerdown',()=>{touchedAt=performance.now()},true);addEventListener('keydown',()=>{touchedAt=performance.now()},true);
addEventListener('pageshow',()=>{if(atTitle())fresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&atTitle())fresh()});
const {Engine,Composite,Body,Bodies,Vertices,Query,Events,Sleeping}=Matter;
const $=id=>document.getElementById(id), cv=$('c'), g=cv.getContext('2d');
const DT=1/60, GRAV=.2778, SHELLG=900, TAU=Math.PI*2;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let R=rng(7);const rr=(a,b)=>a+R()*(b-a),jig=(a,b)=>a+Math.random()*(b-a);

const GUN=80, FIELD=90, PIV=-46; // The force field is a dome just longer than the gun
// The whole crossing is one piece of ground. The dig is at 0, the plain begins where it ends, and the ridge of the stone people stands at the far side
const EXIT=610, RIDGE=4200, CHILDX=3955, LINES=[3410,3545,3680];
const BANDS=[{y:-170,f:147,c:'#ff8a5c',n:'Low'},{y:-275,f:220,c:'#ffd166',n:'Middle'},{y:-380,f:294,c:'#7fd0e8',n:'High'},{y:-485,f:392,c:'#c79bff',n:'Top'}];
const WEAPONS=[
 {id:'borer',n:'Borer',d:'Drills a narrow channel until it is spent. Drive over one on the ground to take it back',reload:.35,trem:7,max:20,regen:1.5,turn:4},
 {id:'melter',n:'Melter',d:'A sweeping laser that melts small stones. Move your aim while it burns. Large boulders stop it',reload:.5,trem:3,max:6,regen:2.5,turn:1},
 {id:'breaker',n:'Breaker',d:'Shatters rock where it lands and shakes everything',reload:.45,trem:32,max:8,regen:2.5,turn:1},
 {id:'mine',n:'Mine',d:'Burrows into a boulder, then bursts it from inside a moment later',reload:.5,trem:38,max:4,regen:5,turn:.5},
 {id:'glue',n:'Glue',d:'Sprays resin that seals rock in place. Sweep it across a ceiling before you dig beneath. Blasts crack it',reload:.3,trem:0,max:4,regen:9,turn:.5},
 {id:'pulse',n:'Pulse',d:'Shoves loose stone away without breaking it',reload:.8,trem:12},
 {id:'chime',n:'Chime',d:'Sings at the top of its arc. Burst it at the height of each note',reload:.2,trem:0},
 {id:'call',n:'Call',d:'Sings to the '+FOLK.many+'. They belt a rock to wherever it bursts',reload:.4,trem:0,max:3,regen:4,turn:3},
 {id:'hush',n:'Hush',d:'Catches a stone in the air. Point near it and fire',reload:.3,trem:0,max:4,regen:5,turn:1},
 {id:'glow',n:'Glow',d:'A drifting light. They love to watch one, and it calms them',reload:.4,trem:0,max:3,regen:7,turn:1}];
// Among the stone people ART-0 carries only what cannot harm them
const BUILD=['call','borer','melter','breaker','mine','glue','pulse'];
const GENTLE=['chime','hush','glow','pulse'];
const W=Object.fromEntries(WEAPONS.map(w=>[w.id,w]));

let s0=0,hinted=0,unlocked=0,spot=0,fade=0,probing=false,scan=null;let beam=null,mines=[],field=100,fieldHit=0;
const DOME=(()=>{const p=[];for(let i=0;i<=16;i++){const a=Math.PI*(1-i/16)*1.345-.54;p.push({x:Math.cos(a)*FIELD,y:Math.min(0,PIV-Math.sin(a)*FIELD)})}return Vertices.hull(p)})(),DOMEC=Vertices.centre(DOME);
const domeAt=x=>({x:x+DOMEC.x,y:DOMEC.y+tank.y});
let eng,rocks=[],tank,tankB,child=null,childB=null,walls=[],shells=[],parts=[],rings=[],timers=[];
let act=0,mode='title',T=0,real=0,hull=100,trem=0,fear=70,wep='borer',reload=0,stock={},shake=0;
let aim={x:200,y:-120},drive=0,cam={x:2840,y:60,s:.7},cine=null,stats,line=0,song=null,answer=[],lastNote=0,phrase=[],throwT=5,held=0,won=0,grace=0,best=1,over=false;
// Turns. In the digging parts the game alternates between 'shoot' (time stands still) and 'fall' (the rock moves and the guns are locked).
// The rock holds still while you aim ('shoot'). After a shot it hangs for a moment, long enough for more, then it comes down.
const HANG=1.3,HANGMAX=6;let phase='shoot',calmT=0,fallT=0,turn=0,shot=0,hangT=0,hangAll=0,nextStone=null,falling=[];
const turns=()=>act===1||act===1.5||act===3||act===4||act===HILL&&!hill?.build||act===WALLS&&(wall?.st||0)<4||act===CHASM&&(deep?.st||0)<3, frozen=()=>mode==='play'&&turns()&&phase==='shoot';
let aliens=[];
try{best=+localStorage.art0act||1}catch{}

// ---------- Sound ----------
let ac,all,out,mus,hum,muted=false;try{muted=localStorage.art0mute==='1'}catch{}
const audio=()=>{if(ac)return ac.resume();try{ac=new(window.AudioContext||webkitAudioContext)();all=ac.createGain();all.gain.value=muted?0:.5;({sounds:out,music:mus}=Levels.make(ac,all));hum=ac.createGain();hum.connect(out);
 for(const[f,v]of[[55,.05],[82.6,.03],[110.4,.02]]){const o=ac.createOscillator(),a=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.type='triangle';o.frequency.value=f;a.gain.value=v;l.frequency.value=.05+f/2000;lg.gain.value=v*.6;l.connect(lg).connect(a.gain);o.connect(a).connect(hum);o.start();l.start()}loadRocks();loadHull();loadMach();loadBelt();loadCV();loadLand()}catch{ac=null}};
// Everything in play goes through fx, so that leaving for the title can fade it all at once. hushed keeps a new world quiet whilst its rocks settle
let fx=null,hushed=0;const fxOut=()=>{if(!fx||fx.context!==ac){fx=ac.createGain();fx.connect(out)}return fx};
// Nothing but the tune sounds while the song plays. Any note that rings has a little of the cave behind it
const singing=()=>mode==='cine'&&cine?.k==='song';
const tone=(f,d,v=.2,type='sine',to)=>{if(!ac||hushed||singing())return;const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.03);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(fxOut());if(d>=.4&&f>170&&!to&&type!=='square'&&type!=='sawtooth')a.connect(inCave().echo);o.start(t);o.stop(t+d)};
const noise=(d,f,v=.3)=>{if(!ac||hushed||singing())return;if(mode==='title')v*=3;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n)**2;const s=ac.createBufferSource(),q=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;a.gain.value=v;s.connect(q).connect(a).connect(fxOut());s.start()};
// A Cairn strikes one stone with another. The sound waits for the stone to land
let cave=null;const LEAD=.16,keyOf=s=>s[0].o*3+s[1].o+s[2].o*.37;
const inCave=()=>{if(!cave||cave.fx!==fxOut()){cave=PRELUDE.room(ac,fxOut(),3.6);cave.fx=fx}return cave};
const strike=(a,f,d=.8,v=.2,c)=>{if(a){a.hitAt=real+LEAD;a.chip=1;if(c)a.c=c}if(!ac)return;inCave();const k=Math.random(),e=scared();cave.send.gain.setTargetAtTime(.12+(1-e)*.35,ac.currentTime,.3);PRELUDE.stone(ac,cave,f,ac.currentTime+(a?LEAD:0),d*(1.25-e*.5),v*1.25,act===2?.12+e*.6+(k<.2?.15:0):k<.2?.3+k*1.6:0,.3)};
// In the songs the notes are rough whilst the Cairns are afraid, and ring clearer and longer as they calm
const scared=()=>act===2?clamp(fear/70,0,1):0;
const swing=a=>{const t=real-a.hitAt,on=t<2.4||act===2&&line<3||cine?.k==='song'&&cine.bar<34;a.anv=clamp((a.anv||0)+(on?DT*(t<0?9:4):-DT*1.6),0,1);if(!a.anv)return 0;if(t>=0&&a.chip){a.chip=0;const s=a.s,x=a.x+Cairns.side(keyOf(a.shape))*39*s,y=a.y-16*s;for(let i=0;i<3;i++)parts.push({x,y,vx:(Math.random()-.5)*60,vy:-20-Math.random()*40,r:1.1*s,t:0,l:.4,c:'#e8d4bc'})}
 let u=.6;if(t<-LEAD)u=.6;else if(t<0){const k=1+t/LEAD;u=.6*(1-k*k)+.45*Math.sin(Math.PI*k)*(1-k)}else u=.6*ease(clamp((t-.05)/.3,0,1));return{u,k:ease(a.anv)}};
const bell=f=>{tone(f*2,1.6,.2);tone(f*4.02,1.1,.07);tone(f*5.4,.6,.04)};

// How a rock sounds tells its size. Small ones clack, high and dry. Big ones land low and slow, with the hall behind them.
// rocks.mp3 holds eleven sounds, each 2.6 seconds from the next. At most six play together, and a quiet one gives way to a loud one
let rocksB=null,knocks=[],lastKnock=0,squash=null;const SLOT=2.6;
const loadRocks=()=>{if(rocksB||!ac)return;rocksB='wait';fetch('rocks.mp3'+ART0V).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((y,n)=>{ac.decodeAudioData(b,y,n)?.catch?.(()=>{})})).then(b=>{rocksB=b}).catch(()=>{rocksB='none'})};
const rockSound=(i,v,rate=1,x,low,own)=>{if(!ac||hushed||v<.03||singing())return true;if(typeof rocksB!=='object'||!rocksB){loadRocks();return false}const t=ac.currentTime;knocks=knocks.filter(k=>k.end>t);if(t-lastKnock<.035&&v<.5)return true;if(knocks.length>5){const q=knocks.reduce((a,b)=>a.v<b.v?a:b);if(q.v>v)return true;q.g.gain.setTargetAtTime(0,t,.03);knocks.splice(knocks.indexOf(q),1)}lastKnock=t;
 const F=fxOut();if(!squash||squash.fx!==F){squash=ac.createDynamicsCompressor();squash.threshold.value=-14;squash.ratio.value=6;squash.connect(F);squash.fx=F}
 const s=ac.createBufferSource(),g=ac.createGain();let n=g;s.buffer=own?own[0]:rocksB;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);if(low){const q=ac.createBiquadFilter();q.type='lowpass';q.frequency.value=low;g.connect(q);n=q}if(x!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp((x-cam.x)*cam.s/VW*1.3,-.7,.7);n.connect(p);n=p}n.connect(squash);s.start(t,own?own[1]:i*SLOT+.01,own?2.3:SLOT-.06);knocks.push({v,g,end:t+SLOT/rate*(i<2||i===6||i===9?.3:i<4?.5:.9)});return true};
// What the machines do. machines.mp3 holds the engine and tracks, which loop, and then the gun, the Melter, the mine's winding and tick, a latch torn through, the lamp's Morse, the drone taking off, the probe's ping, and the Borer catching on a crack
let machB=null,engine=null,wasX=0;const MACH={press:[11.04,.4],drive:[0,5],gun:[5.25,2.2],melter:[7.7,2.4],arm:[10.35,1.1],tick:[11.7,.5],latch:[12.45,3],lamp:[15.7,2.22],drone:[18.166,2.9],probe:[21.316,1.1],lock:[22.666,.42],grind:[23.336,.62]};
const loadFile=(n,put)=>{put('wait');fetch(n+ART0V).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((y,n)=>{ac.decodeAudioData(b,y,n)?.catch?.(()=>{})})).then(put).catch(()=>put('none'))};
// The Cairns' voice, recorded struck stone.
// Each height has two takes. A call picks the nearest height, moves it to the note asked for, and varies loudness and height a hair so no two are alike
let cvB=null,cvLast='';const CV={'73.4a':[0.0,3.2],'73.4b':[3.45,3.2],'147a':[6.9,2.6],'147b':[9.75,2.6],'220a':[12.6,2.3],'220b':[15.15,2.3],'330a':[17.7,2.0],'330b':[19.95,2.0],'523a':[22.2,1.5],'523b':[23.95,1.5],whimperA:[25.7,3.2],whimperB:[29.15,3.2],whimperSmall:[32.6,3.0]};
const loadCV=()=>{if(!cvB&&ac)loadFile('cairns.mp3',b=>{cvB=b})};
const cvPlay=(k,v,rate,d)=>{const[t0,L]=CV[k],s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime,l=L/rate,e=d?Math.min(l,Math.max(.5,d*1.6)):l;s.buffer=cvB;s.playbackRate.value=rate;g.gain.setValueAtTime(v*10**((Math.random()-.5)*3/20),t);if(e<l)g.gain.setTargetAtTime(0,t+e*.45,e*.18);s.connect(g).connect(inCave());s.start(t,t0,L);if(e<l)s.stop(t+e*1.4)};
const cvReady=()=>{if(typeof cvB==='object'&&cvB)return true;loadCV();return false};
// Same arguments as before, height, length and loudness. Until the file is in, a plain struck stone stands in
const voice=(f,d=.8,v=.16)=>{if(!ac||hushed||singing())return;if(!cvReady())return strike(0,f,d,v*.8);const h=['73.4','147','220','330','523'].reduce((a,b)=>Math.abs(Math.log(f/b))<Math.abs(Math.log(f/a))?b:a);let k=h+(Math.random()<.5?'a':'b');if(k===cvLast)k=h+(k.endsWith('a')?'b':'a');cvLast=k;cvPlay(k,v*2.3,f/h*2**((Math.random()-.5)*10/1200),d)};
// Fear. s is the Cairn's own size, a.s, so the small one is higher. Never a growl
const whimper=(s=1,v=.4)=>{if(!ac||hushed||singing()||!cvReady())return;const small=s<.7;cvPlay(small?'whimperSmall':Math.random()<.5?'whimperA':'whimperB',v*(small?.85:1),(small?1:s**-.35)*(.96+Math.random()*.08))};
// The one nearest whimpers first and then the small one, so a crowd takes fright
const frighten=()=>{whimper(1);after2(.5,()=>whimper(.55))};
// The landing, recorded noise and struck metal. Each piece is [where it starts in the file, length, when it begins on the LAND clock]
let landB=null,landOn=[];const LS={down:[0,8.6,0],winch:[8.85,4.7,5.2],drop:[13.8,7.1,7.3],up:[21.15,6.4,8],field:[27.8,2.3,7.8],jerk:[30.35,4.1]};
const loadLand=()=>{if(!landB&&ac)loadFile('landing.mp3',b=>{landB=b})};
// Loud. The pieces overlap, and overlap more when the game stutters, so a limiter catches what would clip. Nothing is changed below it
let landBus=null;const landOut=()=>{const F=fxOut();if(landBus?.fx!==F){const a=ac.createGain(),c=ac.createDynamicsCompressor(),z=ac.createGain();a.gain.value=.5;c.threshold.value=-1.5;c.knee.value=0;c.ratio.value=20;c.attack.value=.002;c.release.value=.2;z.gain.value=1.81;a.connect(c).connect(z).connect(F);landBus=a;landBus.fx=F}return landBus};
// A rock hitting ART-0, recorded. Two takes of three sizes. d is the harm done and A the rock's area, or 0 if there is no rock
let hullB=null,hullAt=0,hullV=0,hullG=null;const HS={small:[0,2.1,2.35],mid:[4.7,3.0,7.95],large:[11.2,4.2,15.65]};
const loadHull=()=>{if(!hullB&&ac)loadFile('hull.mp3',b=>{hullB=b})};
// Below the landing at its loudest. A pile of blows together is heard as its heaviest, so they don't add up to a roar, and each new blow lets the echo of the last one go. field is a blow the force field takes, duller and softer
const hullHit=(d,A=0,field=false)=>{if(!ac||hushed||singing())return true;if(typeof hullB!=='object'||!hullB){loadHull();return false}const t=ac.currentTime,q=A?Math.sqrt(A):d*5,k=q<46?'small':q<84?'mid':'large',[a,L,b]=HS[k],v=(.62+.38*clamp(d/22,0,1))*1.5*(field?.5:1);if(t-hullAt<.25&&v<=hullV*1.15)return true;hullG?.gain.setTargetAtTime(0,t,t-hullAt<.25?.04:.12);hullAt=t;hullV=v;
 const s=ac.createBufferSource(),g=hullG=ac.createGain(),p=ac.createBiquadFilter();s.buffer=hullB;s.playbackRate.value=clamp(({small:36,mid:64,large:108}[k]/Math.max(20,q))**.3,.85,1.2)*(.96+Math.random()*.08);p.type='lowpass';p.frequency.value=field?420:6000;g.gain.value=v*10**((Math.random()-.5)*2/20);s.connect(p).connect(g).connect(landOut());s.start(t,Math.random()<.5?a:b,L);return true};
// late is how many seconds of the piece have already gone by. False means the file isn't in yet
const landPlay=(k,v=1.3,late=0)=>{if(!ac||hushed||singing())return true;if(typeof landB!=='object'||!landB){loadLand();return false}const[o,L]=LS[k],q=Math.max(0,late);if(q>L-.1)return true;const s=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime;s.buffer=landB;g.gain.setValueAtTime(q>.05?0:v,t);if(q>.05)g.gain.linearRampToValueAtTime(v,t+.12);s.connect(g).connect(landOut());s.start(t,o+q,L-q);landOn.push(g);s.onended=()=>{landOn=landOn.filter(x=>x!==g)};return true};
const landStop=(d=.08)=>{for(const g of landOn)g.gain.setTargetAtTime(0,ac.currentTime,d);landOn=[]};
// Call every step of the landing with its clock. Each piece starts once, part way in if the file came late
const landSound=(t,f)=>{for(const k of['down','winch','field','drop','up']){const at=LS[k][2];if(t>=at&&!f['s'+k]&&landPlay(k,1.7,t-at))f['s'+k]=1}};
const loadMach=()=>{if(!machB&&ac)loadFile('machines.mp3',b=>{machB=b})};
const machine=(k,v,rate=1)=>{if(!ac||hushed||singing())return true;if(typeof machB!=='object'||!machB){loadMach();return false}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=machB;s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(fxOut());s.start(ac.currentTime,...MACH[k]);return true};
// The engine is heard while the tracks turn. It labours when something is in the way, and dies down when they stop
const stepEngine=()=>{const moved=Math.abs(tank.x-wasX),on=mode==='play'&&!over&&drive&&!drone&&moved<20;wasX=tank.x;if(!on){if(engine){const e=engine;engine=null;e.g.gain.setTargetAtTime(0,ac.currentTime,.12);e.s.stop(ac.currentTime+.9)}return}
 if(!ac||hushed)return;if(typeof machB!=='object'||!machB)return loadMach();if(!engine){const s=ac.createBufferSource(),g=ac.createGain();s.buffer=machB;s.loop=true;s.loopStart=.5;s.loopEnd=4.5;s.playbackRate.value=.8;g.gain.value=0;s.connect(g).connect(fxOut());s.start(0,.5+Math.random()*3.5);engine={s,g}}
 const t=ac.currentTime,k=clamp(moved/1.9,0,1);engine.g.gain.setTargetAtTime(.34+.14*k,t,.1);engine.s.playbackRate.setTargetAtTime(.80+.20*k,t,.18)};
// A thrown stone. Air rushes past it, lower the bigger it is, and louder and higher as it gains speed and comes near. It tumbles, and the sound turns with it.
// belt.mp3 holds a heavy wind and a light one, which loop, and then two small landings, two middling and two big. Three stones at most are heard at once, the nearest and largest
let beltB=null,winds=[],thuds=[];const loadBelt=()=>{if(!beltB&&ac)loadFile('belt.mp3',b=>{beltB=b})},AIRS=3;
const fly=b=>{loadBelt();winds.push({b,v:0,r:1,f:500,d:Math.sqrt(b.area),x:b.position.x,y:b.position.y,far:Math.hypot(b.position.x-tank.x,b.position.y-tank.y+40)});return b};
const still=w=>{if(!w.g)return;w.g.gain.setTargetAtTime(0,ac.currentTime,.035);w.s.stop(ac.currentTime+.3);w.g=null};
const stepWinds=()=>{if(!winds.length)return;if(singing()||mode==='title')return winds=winds.filter(still);
 winds=winds.filter(w=>{const p=w.b.position,sp=Math.hypot(p.x-w.x,p.y-w.y),far=Math.hypot(p.x-tank.x,p.y-tank.y+40),near=(w.far-far);w.x=p.x;w.y=p.y;w.far=far;if(!rocks.includes(w.b)){still(w);return false}
  const k=clamp(sp/17,0,1.5);w.v=sp>60?0:Math.min(1,k**1.4)*(.16+.84/(1+(far/360)**2))*clamp(.3+w.d/120,.4,1)*(.76+.24*Math.cos(w.b.angle*2));
  w.r=clamp(((w.d>62?90:44)/w.d)**.45,.7,1.45)*(.70+.30*k)*(1+.10*clamp(near/14,-1,1));w.f=420+2700/(1+(far/420)**2);return true});
 const top=[...winds].sort((a,b)=>b.v-a.v).slice(0,AIRS).filter(w=>w.v>.012),n=Math.sqrt(Math.max(1,top.length));for(const w of winds)if(!top.includes(w))still(w);
 if(!ac||hushed||typeof beltB!=='object'||!beltB)return;const t=ac.currentTime;
 for(const w of top){if(!w.g){const s=w.s=ac.createBufferSource(),q=w.q=ac.createBiquadFilter(),g=w.g=ac.createGain(),a=w.d>62?0:5;s.buffer=beltB;s.loop=true;s.loopStart=a+.5;s.loopEnd=a+4.5;s.playbackRate.value=w.r;q.type='lowpass';q.frequency.value=w.f;g.gain.value=0;s.connect(q).connect(g);let e=g;if(ac.createStereoPanner){w.p=ac.createStereoPanner();g.connect(w.p);e=w.p}e.connect(fxOut());s.start(0,a+.5+Math.random()*3.5)}
  w.g.gain.setTargetAtTime(w.v*.62/n,t,.05);w.s.playbackRate.setTargetAtTime(w.r,t,.06);w.q.frequency.setTargetAtTime(w.f,t,.06);w.p?.pan.setTargetAtTime(clamp((w.x-cam.x)*cam.s/VW*1.5,-.8,.8),t,.06)}};
// The first thing a thrown stone meets takes its whole weight. True if one of the two was in the air
const thud=(a,b,v,x)=>{const w=winds.find(w=>w.b===a||w.b===b);if(!w)return false;winds.splice(winds.indexOf(w),1);still(w);const k=w.d<46?0:w.d<80?1:2,far=Math.abs(x-tank.x);thuds=[...thuds.slice(-40),[real,k,w.d,v,x]];if(typeof beltB!=='object'||!beltB)return false;
 return rockSound(0,clamp(.34+v*.045,.3,1)*[.62,.82,1][k]*(.35+.65/(1+(far/700)**2))*rr(.92,1.05),clamp(([36,62,104][k]/w.d)**.4,.8,1.25)*rr(.96,1.04),x,0,[beltB,10+(k*2+(Math.random()<.5))*2.4+.005])};
// The size that is heard. About 30 across is small, 75 is middling and 130 is large
const landing_=(A,v,kind,x)=>{const d=Math.sqrt(A),k=d<52?0:d<98?2:4,mid=[38,0,74,0,128][k],b=KINDS[kind];return rockSound(k+(Math.random()<.5),clamp(v*.075,0,1)*[.45,.6,.85][k/2],clamp((mid/d)**.45,.72,1.45)*(kind==='glass'?1.35:kind==='basalt'?.88:kind==='iron'?1.12:1)*(.97+Math.random()*.06),x,kind==='basalt'?900:kind==='ice'?2600:0)};
const crumbles=(A,x,kind)=>rockSound(Math.sqrt(A)<70?6:7,clamp(.3+Math.sqrt(A)/260,.3,.85),(kind==='glass'?1.5:1)*(.93+Math.random()*.14),x,kind==='basalt'?1100:0);

// ---------- Kinds of rock ----------
// dens is relative to sandstone. mix lists what a probe finds, with a share range for each.
const KINDS={
 sand:{n:'Sandstone',mat:0,dens:1,hard:3,c:'#d8a878',mix:[['Quartz',62,74,'#e6c79a'],['Feldspar',12,18,'#c98f6a'],['Iron oxide',5,9,'#a04a2a'],['Empty pores',6,12,'#1a1210']]},
 ice:{n:'Frostrock',mat:3,dens:.42,hard:2,c:'#a8dcf4',say:'Frozen right through. Heat ruins it at any size, and it floats',mix:[['Water ice',66,78,'#cfeeff'],['Ammonia ice',10,16,'#8fb8ff'],['Dust',8,14,'#8a7a68']]},
 glass:{n:'Glassrock',mat:4,dens:1.05,hard:5,c:'#b79bff',say:'Brittle volcanic glass. Light goes straight through it, but a shock wave shatters it',mix:[['Silica glass',74,84,'#5a4a86'],['Crystal seeds',8,13,'#d8ccff'],['Strain cracks',5,10,'#ffffff']]},
 iron:{n:'Ironstone',mat:5,dens:2.1,hard:9,c:'#e0704a',say:'Dense and heavy. Shells ring off the outside, so it has to be burst from within',mix:[['Haematite',48,58,'#a8452a'],['Nickel iron',22,30,'#b8b4b0'],['Silicate',12,18,'#6a4a3a']]},
 fire:{n:'Firestone',mat:6,dens:1.15,hard:4,c:'#ff9a3a',say:'Full of trapped gas. Any blast or heat sets it off. Drill it and the gas escapes safely',mix:[['Basalt',60,70,'#4a4040'],['Trapped methane',16,24,'#ff8a2a'],['Sulphur',8,13,'#ffe060']]},
 basalt:{n:'Basalt',mat:8,dens:1.3,hard:7,c:'#8fa0b8',say:'Lava that has gone hard. It welds itself to whatever it lands on. It was liquid once, and the laser makes it liquid again',mix:[['Plagioclase',46,54,'#7d8796'],['Pyroxene',30,38,'#3b4a44'],['Olivine',8,14,'#8fae5a']]}};
const SPECIAL=['ice','iron','glass','fire'];let met0={sand:1};

// ---------- Rocks ----------
const LOOK=['#a87850','#8c5f3e','#b88a60','#7d5236','#9a6b48'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
const shade=(c,k)=>`rgb(${c.map(v=>clamp(v*k,0,255)|0).join()})`;
const mk=(verts,o={})=>{const b=Body.create({position:Vertices.centre(verts),vertices:verts,friction:.85,frictionStatic:1.4,restitution:.02,density:.001,frictionAir:.004,sleepThreshold:45,slop:.04,...o.b});
 b.kind=o.kind||'sand';if(b.kind!=='sand')Body.setDensity(b,.001*KINDS[b.kind].dens);b.look=o.look??(R()*LOOK.length|0);b.seed=R();b.bound=0;b.born=T;rocks.push(b);Composite.add(eng.world,b);return b};
const rock=(x,y,r,o)=>{const n=6+(R()*3|0),q=rr(.78,1),a0=R()*TAU,p=[];for(let i=0;i<n;i++){const a=a0+(i+rr(-.28,.28))/n*TAU,k=r*rr(.86,1.1);p.push({x:x+Math.cos(a)*k,y:y+Math.sin(a)*k*q})}return mk(Vertices.hull(p),o)};
const drop=b=>{if(b.stuck&&rocks.includes(b))for(const t of b.stuck){const o=outward(b,{x:t[0],y:t[1]});stray(o.x,o.y,b.velocity.x*20+jig(-25,25),b.velocity.y*20-30,t[2]+b.angle)}const i=rocks.indexOf(b);if(i>=0)rocks.splice(i,1);Composite.remove(eng.world,b)};
const wake=()=>{for(const b of rocks)if(!b.isStatic&&!b.scenery)Sleeping.set(b,false)};
const dust=(x,y,n,spread=20,c='#b8946a',sp=90)=>{for(let i=0;i<n&&parts.length<420;i++){const a=Math.random()*TAU,v=Math.random()*sp;parts.push({x:x+(Math.random()-.5)*spread,y:y+(Math.random()-.5)*spread,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,r:2+Math.random()*6,l:.5+Math.random()*.8,t:0,c})}};
// Fine dust pushed out along the ground by something heavy, which hangs and thins
const billow=(x,n,w=60)=>{for(let i=0;i<n&&parts.length<420;i++){const u=(Math.random()-.5)*2;parts.push({x:x+u*w*.6,y:-2-Math.random()*8,vx:u*(50+Math.random()*110),vy:-14-Math.random()*40,r:4+Math.random()*9,l:1.1+Math.random()*1.7,t:0,c:'#b39478',soft:1})}};
// Cut a convex polygon by the line through p along d. Returns the two sides.
const cut=(v,p,d)=>{const s=q=>(q.x-p.x)*d.y-(q.y-p.y)*d.x,A=[],B=[];for(let i=0;i<v.length;i++){const a=v[i],b=v[(i+1)%v.length],sa=s(a),sb=s(b);(sa>=0?A:B).push({x:a.x,y:a.y});if(sa*sb<0){const t=sa/(sa-sb),m={x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)};A.push(m);B.push({...m})}}return[A,B]};
const area=v=>v.length<3?0:Math.abs(Vertices.area(v,true));
let chips=null;const pieces=(b,list,kill,push=0,p,kind=b.kind)=>{const v=b.velocity;free(b);drop(b);for(const q of list){const A=area(q);if(A<20)continue;const c=Vertices.centre(q);if(A<520||kill(c,A)){dust(c.x,c.y,clamp(A/(chips?220:90),2,16),Math.sqrt(A));if(chips)chip(q,A,b,chips);continue}
  const n=mk(q,{look:b.look,kind});if(b.under)under(n);if(b.bound){n.bound=b.bound;Body.setStatic(n,true);const c=Math.cos(b.angle),s=Math.sin(b.angle);n.blobs=(b.blobs||[]).map(q=>({...q,x:b.position.x+q.x*c-q.y*s,y:b.position.y+q.x*s+q.y*c})).filter(q=>near(n,q.x,q.y)<10).map(q=>({...q,x:q.x-n.position.x,y:q.y-n.position.y}));continue}Body.setVelocity(n,{x:v.x,y:v.y});if(p){const dx=c.x-p.x,dy=c.y-p.y,l=Math.hypot(dx,dy)||1,k=push*clamp(3000/A,.3,1.2);Body.setVelocity(n,{x:v.x+dx/l*k,y:v.y+dy/l*k});Body.setAngularVelocity(n,rr(-.03,.03))}}};
// A gas-filled stone goes off shortly after it is disturbed, and can set off its neighbours
const ignite=b=>{if(b.lit)return;b.lit=1;b.heat=1;after(.22,()=>{if(!rocks.includes(b))return;const{x,y}=b.position,z=clamp(.7+Math.sqrt(b.area)/110,.9,1.9);drop(b);blast(x,y,z);dust(x,y,26,40,'#ff8a2a',260)})};
const crack=(b,p,push,z)=>{chips=p;try{return crackOpen(b,p,push,z)}finally{chips=null}},crackOpen=(b,p,push=2.5,z=1)=>{if(b.kind==='fire')return ignite(b);if(b.kind!=='iron'||z>=1.3)crumbles(b.area,p.x,b.kind);if(b.kind==='iron'&&z<1.3){tone(1900,.5,.12,'triangle',1500);dust(p.x,p.y,8,8,'#ffd08a',260);say('It rings like a bell. Shells can’t break ironstone from outside',2);return}if(b.kind==='basalt'){const d={x:-Math.sin(b.angle),y:Math.cos(b.angle)};let L=[b.vertices.map(q=>({x:q.x,y:q.y}))];for(const o of[-17,17])L=L.flatMap(q=>cut(q,{x:p.x+d.y*o,y:p.y-d.x*o},d)).filter(q=>q.length>2);return pieces(b,L,(c,A)=>A<700,push,p)}const c=b.position,m={x:lerp(p.x,c.x,.35),y:lerp(p.y,c.y,.35)},n=b.area>15000?3:2,a0=R()*Math.PI;let L=[b.vertices.map(q=>({x:q.x,y:q.y}))];
 for(let i=0;i<n;i++){const a=a0+(i+rr(-.2,.2))*Math.PI/n,d={x:Math.cos(a),y:Math.sin(a)};L=L.flatMap(q=>cut(q,{x:m.x+rr(-6,6),y:m.y+rr(-6,6)},d)).filter(q=>q.length>2)}
 pieces(b,L,(c,A)=>Math.hypot(c.x-p.x,c.y-p.y)<36*z||A<(act===HILL||act===WALLS||act===DAM?900:1300),push,p)};
// Half the width of the channel a Borer leaves
const HOLEW=3,bore=(b,p,d)=>{const n={x:-d.y*HOLEW,y:d.x*HOLEW},v=b.vertices.map(q=>({x:q.x,y:q.y}));
 const[a,rest]=cut(v,{x:p.x+n.x,y:p.y+n.y},d),[mid,c]=rest.length>2?cut(rest,{x:p.x-n.x,y:p.y-n.y},d):[[],[]];
 if(b.kind==='fire'){for(let i=0;i<5;i++)after(i*.08,()=>dust(p.x,p.y,7,12,'#ffd9a0',200));noise(.9,3000,.2)}
 const s=[a,mid,c].filter(q=>q.length>2),ms=s.find(q=>{const o=Vertices.centre(q);return Math.abs((o.x-p.x)*d.y-(o.y-p.y)*d.x)<=HOLEW+.5});
 if(ms){const o=Vertices.centre(ms);for(let i=-3;i<4;i++)dust(o.x+d.x*i*14,o.y+d.y*i*14,3,10)}
 pieces(b,s.filter(q=>q!==ms),()=>false,0,null,b.kind==='fire'?'sand':b.kind)};
const near=(b,x,y)=>{if(Vertices.contains(b.vertices,{x,y}))return 0;let m=1e9;const v=b.vertices;for(let i=0;i<v.length;i++){const a=v[i],c=v[(i+1)%v.length],ex=c.x-a.x,ey=c.y-a.y,t=clamp(((x-a.x)*ex+(y-a.y)*ey)/(ex*ex+ey*ey||1),0,1);m=Math.min(m,Math.hypot(x-a.x-ex*t,y-a.y-ey*t))}return m};
const kick=(b,vx,vy)=>{if(b.isStatic||b.scenery)return;Sleeping.set(b,false);Body.setVelocity(b,{x:b.velocity.x+vx,y:b.velocity.y+vy})};
const live=()=>rocks.filter(b=>!b.scenery);
const hitAt=(x,y)=>rocks.find(b=>!b.scenery&&x>b.bounds.min.x&&x<b.bounds.max.x&&y>b.bounds.min.y&&y<b.bounds.max.y&&Vertices.contains(b.vertices,{x,y}));
const PLAIN=1.5; // The journey sits between the dig (1) and the songs (2)
// The plain. Pools are cut into the ground, and the ledge near the end has to be climbed.
// Each pool shelves from either bank. The tracks can wade the first stretch, and the middle has to be filled.
const shelve=(a,b,d,s)=>({a,b,d,bed:[[a,0],[a+s*.3,d*.09],[a+s*.6,d*.3],[a+s*.84,d*.62],[a+s*1.08,d*.9],[(a+b)/2-8,d],[b-s*1.14,d*.93],[b-s*.88,d*.65],[b-s*.62,d*.33],[b-s*.3,d*.11],[b,0]]});
const POOLS=[shelve(926,1238,76,116),shelve(1958,2302,86,126)],bedAt=(p,x)=>{const B=p.bed;for(let i=1;i<B.length;i++)if(x<=B[i][0]){const[u,v]=B[i-1],[w,y]=B[i];return v+(y-v)*(x-u)/(w-u)}return 0};
const RISE=2630,RISEH=-92,GOALX=3130,SPOTS=[670,1290,1710,2330],SLOPE=[3080,3330];
const onPlain=()=>act===PLAIN,pool=x=>act<DAM?POOLS.find(p=>x>p.a&&x<p.b):null;
// The front of the ledge can be smashed down to a step
const LIPW=96,lip={h:RISEH,hp:3,body:null};
// The dam. A river crosses the gully from the right and is lost down a chasm on the left.
const RIVER=1;

const CHASM=7,OPEN6=1,WALLS=6,HOLLOW={a:960,b:1260,d:100},hollowAt=x=>x>HOLLOW.a&&x<HOLLOW.b?HOLLOW.d*ease(Math.min(x-HOLLOW.a,HOLLOW.b-x)/90):0;
const HILL=5,LINE0=340,HOLE={a:740,b:1220,d:150},holeAt=x=>HOLE.d*ease(Math.min(x-HOLE.a,HOLE.b-x)/80);
const DAM=4,GULLY={a:260,c:380,b:1060,d:170,fill:24};
const DRY=[1490,2710]; // The channel they cut, never yet wet
const ledge=x=>{if(act===CHASM){if(x>=2800)return 0;for(const q of TERR)if(x<q[1])return q[2];return -110}if(act===WALLS)return x>=1540?-90:hollowAt(x);if(act===HILL)return x>HOLE.a&&x<HOLE.b&&!hill?.bed[Math.floor((x-HOLE.a)/30)]?holeAt(x):0;if(act===DAM)return x>DRY[0]&&x<DRY[1]?22:x<GULLY.a||x>GULLY.b?0:x<GULLY.c?620:GULLY.d;const p=pool(x);return p?bedAt(p,x):x<RISE?0:x<RISE+LIPW?lip.h:x<SLOPE[0]?RISEH:x<SLOPE[1]?RISEH*(SLOPE[1]-x)/(SLOPE[1]-SLOPE[0]):x<RIDGE?0:x<RIDGE+165?-120:x<RIDGE+345?-230:-340};

// ---------- World ----------
const setLip=()=>{if(lip.body)Composite.remove(eng.world,lip.body);lip.body=Bodies.rectangle(RISE+LIPW/2,lip.h/2+20,LIPW,40-lip.h,{isStatic:true,friction:.8});Composite.add(eng.world,lip.body)};
// Where each stone person stops on the way home. The last place is on the ridge
const HOPS=[[1310,1760,2360,2870,3230,4295],[1755,1900,2360,2820,3290,4425],[2370,2750,2960,3350,4505],[4620],[4715]];
// The rocks of the plain lie there from the first moment, so nothing has to be changed when you drive out
const seedPlain=()=>{const S=EXIT+60,K=(x,r,k='sand',y=-r)=>rock(x+S,y,r,{kind:k});K(150,42);K(234,40);K(596,24);K(690,26);
  K(800,58,'iron');K(872,40);K(928,54,'fire');K(1000,40,'glass');K(840,46,'sand',-150);K(905,42,'glass',-150);K(962,36,'sand',-145);K(880,40,'ice',-235);
  K(1130,46,'ice');K(1200,45,'iron');K(1262,42);K(1084,41);K(1668,24);K(1720,45,'glass');K(1790,30);K(1862,44);
  for(let i=0;i<150;i++)phys();parts=[];shake=0;seedGems(5,b=>b.position.x>EXIT+660)};
const newWorld=(...a)=>{hushed=1;gravel={};bits=[];try{return layWorld(...a)}finally{hushed=0}};
const layWorld=(at=0)=>{eng=Engine.create({enableSleeping:true,positionIterations:8,velocityIterations:6});rocks=[];strays=[];pumice=[];smoke=[];wasAt=[];lavas=[];shells=[];beam=null;mines=[];parts=[];rings=[];gems=[];timers=[];walls=[];spray=null;child=childB=null;trem=0;shake=0;over=false;
 const st={isStatic:true,friction:1};
 if(act===DAM){const{a,c,b,d}=GULLY,R=(x0,x1,y)=>Bodies.rectangle((x0+x1)/2,y+300,x1-x0,600,st);Composite.add(eng.world,[R(-1700,a,0),R(c,b,d),R(b,DRY[0],0),R(DRY[0],DRY[1],22),R(DRY[1],4200,0)]);river=newRiver()}
 else if(act===CHASM){for(const[a,b,y]of TERR)Composite.add(eng.world,Bodies.rectangle((a+b)/2,y+300,b-a,600,st));Composite.add(eng.world,Bodies.rectangle(4800,300,4000,600,st));deep=newDeep()}
 else if(act===HILL||act===WALLS){const W5=act===WALLS,{a,b}=W5?HOLLOW:HOLE,at=W5?hollowAt:holeAt,Q=(x0,x1)=>{const v=[{x:x0,y:at(x0)},{x:x1,y:at(x1)},{x:x1,y:400},{x:x0,y:400}];return Body.create({...st,position:Vertices.centre(v),vertices:v})};Composite.add(eng.world,[Bodies.rectangle((a-1700)/2,200,a+1700,400,st),Bodies.rectangle((b+4200)/2,200,4200-b,400,st)]);for(let x=a;x<b;x+=20)Composite.add(eng.world,Q(x,x+20));if(W5){Composite.add(eng.world,Bodies.rectangle(2540,-40,2000,100,st));wall=newWall()}else hill=newHill()}
 else{let x=-1700;for(const p of POOLS){Composite.add(eng.world,[Bodies.rectangle((x+p.a)/2,200,p.a-x,400,st),...p.bed.slice(1).map(([X,Y],i)=>{const[u,w]=p.bed[i],v=[{x:u,y:w},{x:X,y:Y},{x:X,y:260},{x:u,y:260}];return Body.create({...st,position:Vertices.centre(v),vertices:v})})]);x=p.b}
  const v=[{x:SLOPE[0]-4,y:RISEH},{x:SLOPE[0],y:RISEH},{x:SLOPE[1],y:0},{x:SLOPE[1],y:30},{x:SLOPE[0]-4,y:30}],b=Bodies.rectangle;
  Composite.add(eng.world,[b((x+7000)/2,200,7000-x,400,st),b((RISE+LIPW+SLOPE[0])/2,RISEH/2+20,SLOPE[0]-RISE-LIPW,40-RISEH,st),Body.create({...st,position:Vertices.centre(v),vertices:v}),b(RIDGE+600,-60,1200,120,st),b(RIDGE+765,-175,1200,110,st),b(RIDGE+945,-285,1200,110,st)]);lip.h=RISEH;lip.hp=3;lip.body=null;setLip()}
 tank={x:at,a:-.6,y:0,tilt:0,f:0,b:0};belts=0;probing=false;scan=null;tankB=Body.create({position:domeAt(at),vertices:DOME.map(p=>({...p})),isStatic:true,friction:.35,collisionFilter:{category:2,mask:-1,group:0}});Composite.add(eng.world,tankB);
 Events.on(eng,'collisionStart',e=>{for(const{bodyA:a,bodyB:b,collision:c}of e.pairs){if(!a.isSensor&&!b.isSensor){if(a.thrown)a.down=1;if(b.thrown)b.down=1}const t=a===tankB||b===tankB?'t':childB&&(a===childB||b===childB)?'c':0;const o=a===tankB||a===childB?b:a;
   const v=Math.abs((a.velocity.x-b.velocity.x)*c.normal.x+(a.velocity.y-b.velocity.y)*c.normal.y);
   if(v>2&&winds.length&&thud(a,b,v,o.position.x)){const p=c.supports[0]||o.position,k=clamp(v*Math.sqrt(o.area)/1400,0,1);dust(p.x,p.y,k*9|0,20);shake=Math.max(shake,k*8)}else if(v>4){const A=Math.min(a.isStatic?1e9:a.area,b.isStatic?1e9:b.area),k=clamp(v*Math.sqrt(A)/1400,0,1);if(k>.12){const p=c.supports[0]||o.position;dust(p.x,p.y,k*9|0,20);shake=Math.max(shake,k*8);if(!landing_(A,v,o.kind,p.x)&&Math.random()<.5)noise(.25+k*.5,160+200*(1-k),k*.4)}else if(k>.03)landing_(A,v*.7,o.kind,o.position.x)}
   if(t&&v>3&&!o.soft&&grace<=0&&mode==='play'){const dmg=clamp((v-3)*Math.sqrt(o.area*(KINDS[o.kind]?.dens||1))/30*(o.ease<1?HEFT:1),0,42);if(dmg>1.5)t==='t'?hurt(dmg,o.area):hurtChild(dmg)}}});
 const h=(x,s,i)=>({x,y:ledge(x),s,i,up:.35,want:.35,sing:0,c:'#a99bff',arm:0,gone:0,shape:stones(40+i)});
 if(act===CHASM){aliens=[1.1,.9,1.2,.95,.55].map((s,i)=>h(RIM+330+i*82,s,[1,0,3,2,4][i]));for(const a of aliens){a.up=a.want=1;a.y=0}return}
 if(act===WALLS){aliens=[[-60,1.1,1],[-112,.9,0],[-205,1.2,3],[-318,.95,2],[-430,.55,4]].map(q=>h(...q));for(const a of aliens){a.up=a.want=1;a.home=a.x}return}
 if(act===HILL){aliens=[[1310,1.1,1],[1385,.9,0],[1460,1.2,3],[1530,.95,2],[1600,.55,4]].map(q=>h(...q));for(const a of aliens){a.up=a.want=1;a.home=a.x}return}
 if(act===DAM){aliens=[h(1135,1.1,1),h(1215,.9,0),h(1290,1.2,3),h(1362,.95,2),h(1430,.55,4)];for(const a of aliens){a.up=a.want=1}return}
 const n=[1,1.15,.9,1.25,1];aliens=act?HOPS.map((H,i)=>{const k=Math.max(0,H.findIndex(x=>x>tank.x+250)),a=h(act>PLAIN?H[H.length-1]:H[k],n[i],i);a.hop=act>PLAIN?H.length-1:k;return a}):[2790,2862,2925,2990,3050].map((x,i)=>h(x,n[i],i));seedPlain()
};
const stones=s=>{const q=rng(s),L=[];for(const[w,hh,y]of[[40,22,0],[32,20,-22],[37,21,-43],[25,16,-62],[15,11,-77]]){const n=9,p=[];for(let i=0;i<n;i++){const a=i/n*TAU,k=.9+q()*.16;p.push([Math.cos(a)*w/2*k,Math.sin(a)*hh/2*k])}L.push({p,y,o:q()*4-2,look:q()*LOOK.length|0})}return L};
const hurt=(d,A=0)=>{const d0=d;if(act===CHASM)d*=.5;fieldHit=1;const f=Math.min(field,d*2.2);field-=f;d-=f/2.2;if(A>=0)hullHit(d0,A,d<=.1);if(field<=0&&f>0)say('The field is down. The next blow reaches the hull',2.5);if(d<=.1)return;hull=Math.max(0,hull-d);stats.hits+=d;shake=Math.max(shake,8);if(hull<=0&&!over){over=true;after2(.6,()=>fail(act))}};
const hurtChild=d=>{if(!child||child.free)return;child.hp=Math.max(0,child.hp-d);child.flash=.5;if(real>(child.cry||0)){child.cry=real+1.5;whimper(.55)}if(child.hp<=0&&!over){over=true;after2(.6,()=>fail(3))}};
const after=(s,f)=>timers.push({t:T+s,f});

// The pile. Small stones pack in first, the giants close the lid. No two burials are the same, in what falls, where, how large or in what order.
// What stays within bounds is how much falls in all, that some of it lands close on both sides, and that there is a lid
const pour=()=>{R=rng(pourSeed);R();R();const L=[],lean=rr(-60,60),n=30+(R()*9|0),near=7+(R()*3|0),pick=()=>R()<.62?rr(18,36):R()<.7?rr(34,50):rr(48,64);for(let i=0;i<n;i++){const side=i<near?(i%2?1:-1)*rr(72,155):rr(-470,470)*(.55+.45*R())+lean;L.push({x:clamp(side,-480,470),r:i<near?rr(25,41):pick()})}
 const big=6+(R()*3|0),slot=Array.from({length:big},(_,i)=>lerp(-345,335,(i+.5)/big)+rr(-38,38)),G=slot.map(x=>({x,r:rr(68,122),g:1})),k=Math.sqrt(66000/G.reduce((v,q)=>v+q.r*q.r,0));for(const q of G)q.r=clamp(q.r*k,62,120);const lid=G.reduce((m,q)=>Math.abs(q.x-20)<Math.abs(m.x-20)?q:m);lid.r=Math.max(lid.r,98);lid.x=clamp(lid.x,-26,62);
 for(let i=G.length;i-->1;){const j=R()*(i+1)|0;[G[i],G[j]]=[G[j],G[i]]}for(const q of G)if(R()<.3)L.splice(n-1-(R()*8|0),0,q);else L.push(q);for(let i=6+(R()*5|0);i--;)L.push({x:rr(-270,340),r:rr(17,42)});
 for(let i=1+(R()*3|0);i--;){const q=L[near+(R()*(n-near)|0)];if(!q.g)q.kind='ice'}let t=0;for(const q of L){q.t=t;t+=q.g?rr(.10,.24):rr(.06,.19);q.vx=-1.2+rr(-1.3,1.3);q.vy=rr(6.5,9.5);q.va=rr(-.07,.07)}const z=Math.min(1,5.9/t);for(const q of L)q.t*=z;return L};
const newPour=()=>{pourSeed=1+(Math.random()*2e9|0)};
let pourSeed=11,pourHeld=0,pourQ=[],pourT=0;
const addWalls=()=>{walls=[-555,540].map(x=>Bodies.rectangle(x,-900,60,1800,{isStatic:true,friction:.1}));Composite.add(eng.world,walls)};
const stepPour=()=>{pourT+=DT;while(pourQ.length&&pourT>pourQ[0].t){const q=pourQ.shift(),b=rock(q.x+90,-980-q.r,q.r,{kind:q.kind});Body.setVelocity(b,{x:q.vx,y:q.vy});Body.setAngularVelocity(b,q.va);fly(b)}};
const loadPour=()=>{pourQ=pour();pourT=0};
const freeWalls=()=>{Composite.remove(eng.world,walls);walls=[];wake()};
// Water answers a stone by its size and its speed. stir holds the waves, which run to the banks and back and die away
let stir=[],wade=0;const SEA=7;
const splash=(x,d,v,slow)=>{const z=clamp(d/120,.15,1.3),f=clamp(v/9,0,1.4),p=pool(x);if(hushed)return;stir.push({x,t:0,a:clamp(z*(3+f*9),1,15),l:26+z*46,p});if(stir.length>9)stir.shift();
 const n=slow?5+z*12:z*(26+f*80);for(let i=0;i<n&&parts.length<400;i++){const side=Math.random()<.5?-1:1,u=Math.random(),w=u*u,up=(slow?30:(48+110*f)*(.55+z*.5));parts.push({wet:1,x:x+side*d*(.34+Math.random()*.2),y:3,vx:side*(10+Math.random()*26+w*40*f),vy:-up*(.25+w*1.05)*(.85+Math.random()*.3),r:.6+(1-w)*Math.random()*(.9+z*1.5),l:9,t:0,c:Math.random()<.5?'#dbe2ff':'#9aa6ea'})}
 if(!rockSound(slow?8:d<55?9:10,slow?.3+z*.3:clamp(.25+f*.3+z*.3,.2,.95),slow?1:clamp((d<55?38:110)/d,.75,1.3),x)){noise(.5,900,.1+z*.15);tone(190,.3,.08*z,'sine',70)}};
// How far the surface is lifted at x
const heave=x=>{let y=0;for(const q of stir){if(!q.p||x<q.p.a||x>q.p.b)continue;const run=q.t*105;for(const[c,k]of[[q.x,1],[2*q.p.a-q.x,.55],[2*q.p.b-q.x,.55]]){const r=Math.abs(x-c),e=Math.max(0,1-Math.abs(r-run)/(q.l*1.7+run*.28));if(e)y+=q.a*k*e*e*Math.cos((r-run)/q.l*TAU*.6)*Math.exp(-q.t*.75)}y+=q.a*.3*Math.exp(-q.t*.5)*Math.sin(q.t*3.1)*Math.cos((x-q.p.a)/(q.p.b-q.p.a)*Math.PI)*(q.x<(q.p.a+q.p.b)/2?-1:1)}return clamp(y,-16,9)};
const stepWater=()=>{let dry_=0;for(const p of parts)if(p.wet){p.t+=DT;p.vy+=170*DT;p.x+=p.vx*DT;p.y+=p.vy*DT;if(p.y>SEA+2&&p.vy>0||p.y>=ledge(p.x)-1&&!pool(p.x)||p.t>6)p.gone=dry_=1}if(dry_)parts=parts.filter(p=>!p.gone);for(const q of stir)q.t+=DT;stir=stir.filter(q=>q.t<7);if(mode==='play'&&act<DAM&&act>=1&&pool(tank.x+34*(drive||1))&&drive&&(wade-=DT)<0){wade=.45;const x=tank.x+36*drive,p=pool(x);if(p&&ledge(x)>8){stir.push({x,t:0,a:2.4,l:22,p});if(Math.random()<.4)rockSound(8,.14,1.25,x)}}};
const float=()=>{if(act>=DAM)return;for(const b of live()){if(b.isStatic)continue;const p=pool(b.position.x);if(!p||b.bounds.max.y<8){b.wet=0;continue}const h=b.bounds.max.y-b.bounds.min.y,f=clamp((b.bounds.max.y-8)/h,0,1);if(!b.wet){b.wet=1;splash(b.position.x,Math.sqrt(b.area),b.speed,b.speed<3.4)}
 b.force.y-=f*b.area*.001*.55*.001;Body.setVelocity(b,{x:b.velocity.x*(1-.05*f),y:b.velocity.y*(1-.07*f)});Body.setAngularVelocity(b,b.angularVelocity*(1-.05*f))}};
const phys=()=>{float();if(act===DAM)leanOn();Engine.update(eng,1000/60);for(const b of live())if(b.speed>34)Body.setVelocity(b,{x:b.velocity.x*34/b.speed,y:b.velocity.y*34/b.speed})};
const fastPile=()=>{const h0=hushed;hushed=1;addWalls();loadPour();for(let i=0;i<700;i++){stepPour();phys()}freeWalls();for(let i=0;i<260;i++)phys();parts=[];shake=0;hushed=h0};

// ---------- Acts ----------
const initStock=()=>{stock={};for(const w of WEAPONS)if(w.max)stock[w.id]=w.max;reload=0};
// Tools are handed over one at a time during the first dig
const COACH=[[1,'Point at the stones on your right and fire the Borer'],[2,'You have the Melter now. Choose it below to clear small stones, and keep moving your aim while it burns'],[2,'Drive to the right. The tracks climb small rocks and push loose ones'],[3,'The Breaker shatters a boulder, but it shakes the whole pile'],[4,'The Probe looks inside a rock and shows what it is holding up. Try one with seams of gold'],[5,'The Glue seals loose rock. Sweep it across the ceiling and dig your tunnel underneath'],[6,'A Mine burrows into a giant and bursts it from inside'],[7,'The Pulse shoves loose stone away from you'],[8,'Hyperspace is a last resort. It throws you somewhere near, and each jump is riskier than the last'],[99,'Dig out to the right. Where a shadow gathers on the stones, one is about to come down']];
const KEY={borer:1,melter:2,breaker:3,probe:4,glue:5,mine:6,pulse:7,jump:8,chime:9};
const armed=()=>act===CHASM?(deep?.st>=3?['chime']:['call','borer','melter','breaker','mine','glue','pulse']).map(i=>W[i]):act===WALLS?(wall?.st===4?['chime']:['call','chime','borer','melter','breaker','mine','pulse','hush']).map(i=>W[i]):act===DAM||act===HILL?BUILD.map(i=>W[i]):act===2?GENTLE.map(i=>W[i]):WEAPONS.filter(w=>KEY[w.id]<=unlocked&&(w.id!=='chime'||act===3));
// A new tool never takes the place of the one in hand. Its button lights for a moment instead
const freshen=n=>{const e=$((n==='probe'||n==='jump'?'':'w-')+n);if(e){e.classList.remove('fresh');void e.offsetWidth;e.classList.add('fresh')}};
const coach=()=>{const c=COACH[Math.min(turn,COACH.length-1)];goal(c[1]);if(c[0]>unlocked){const n=Object.keys(KEY).find(k=>KEY[k]===c[0]);unlocked=c[0];hudShow();if(n){if(turn)machine('lock',.4,.85);freshen(n)}}};
const startAct=(n,quick)=>{Carriage.now();$('card').hidden=$('term').hidden=true;act=n;s0=0;later=[];river=null;hill=wall=deep=null;dammed=0;dry=null;if(n!==DAM)wetted=0;drone=null;pins=[];seen=new Set();charge=CHARGE;clouds=[];glows=[];stats??={shots:0,hits:0,tries:0};hyper=null;jumps=0;if(n!==1)unlocked=99;if(quick){R=rng(100+n+stats.tries*17);newWorld(n===PLAIN?SPOTS[spot]:n===2?GOALX+10:n===3?LINES[2]:0);phase='fall';calmT=fallT=0;hull=field=100;trem=0}else if(n===1){phase='fall';calmT=fallT=0;hull=field=100;trem=0}else hull=Math.min(100,hull+35);
 // Driving on from one part to the next changes nothing in the world, only what you can do in it
 initStock();turn=shot=0;nextStone=null;falling=[];grace=quick?1:.3;mode='play';cine=null;hinted=0;if(quick)fade=1;best=Math.max(best,n);try{localStorage.art0act=best}catch{}if(!loading)startPlace({line:0});
 if(n===1){if(!quick)for(const[i,a]of aliens.entries()){a.hop=0;a.x=HOPS[i][0];a.y=ledge(a.x);a.base=a.y;a.going=0;a.want=.35;a.c='#a99bff'}if(quick){if(!pourHeld)newPour();pourHeld=0;fastPile()}wep='borer';aim={x:230,y:-90};seedGems(6,b=>Math.abs(b.position.x-tank.x-60)<330&&b.position.y>-330);
say(`Level 1, ${LEVELS[0]}`,2.2);after(2.5,()=>act===1&&say('The '+FOLK.many+' live here. They saw you and they panicked',3.5));after(6.3,()=>act===1&&!turn&&say('Daylight is to the right',3));coach()}
 if(n===PLAIN){if(quick&&!spot){const L=new Set(rocks);fastPile();for(const b of[...rocks])if(!L.has(b)&&b.bounds.max.x>EXIT-10)drop(b)}placeTank();if(quick){wep='pulse';aim={x:tank.x+220,y:-120};for(const b of[...rocks])if(Math.abs(b.position.x-tank.x)<FIELD+10)drop(b)}
  goal(spot?'Cross the plain and follow the '+FOLK.many+'':'Follow the '+FOLK.many+' across the plain')}
 if(n===CHASM){const A=deepAt;if(A>=.5&&A<2)Wreck.build();tank.x=A>=.5?960:60;tank.y=tank.f=tank.b=ledge(tank.x);placeTank();wep='breaker';aim={x:tank.x+300,y:tank.y-180};seedDeep();if(A>=1){for(const b of[...rocks])if(b.kind==='fire')drop(b);deep.st=2;deep.cut=[1,1,1,1];tank.x=1180;placeTank()}for(let i=0;i<90;i++)phys();parts=[];shake=0;goal(A>=1?'Climb out. The far side is not so steep':'Find a way down to whatever is singing');
  if(A>=2)toRim();else if(!A)card(head(6),`<p>The dam holds, but the old chasm beside it has begun to widen, and something at the bottom is singing. Eight notes, over and over.</p><p>The largest of the Unsung takes the end of the cable. It lets you down slowly into the dark and then it waits.</p><p>The steps are too tall for the tracks. Loose rock hangs above each of them, so bring it down with the Breaker and drive on what falls. Mind the glass, and mind the firestone.</p>`,[['Go down',()=>{}]])}
 if(n===WALLS){tank.x=40;placeTank();tankB.collisionFilter.mask=0;wep='chime';aim={x:800,y:-170};calls=0;seedWall();for(let i=0;i<260;i++)phys();parts=[];shake=0;goal('Burst a Chime beside the empty wall');
  card(head(5),`<p>At dawn one of the new houses is down. Wide tracks lead away from it, towards the iron field. The ${FOLK.many} call the big ones the Unsung and say they are monsters.</p><p>They only ever break walls that are singing. They cannot hear, but they can feel a song through their feet, when it comes through stone that touches stone. Ironstone stops it. Glue would too, so leave that behind.</p><p>There is an empty wall out there. Make it ring, and see what happens. Nothing you carry will be pointed at them.</p>`,[['Go out and meet it',()=>{}]])}
 if(n===HILL){tank.x=-60;placeTank();wep='breaker';aim={x:420,y:-120};calls=0;seedHill();goal('Drive up to the hill');for(let i=0;i<220;i++)phys();parts=[];shake=0;
  card(head(4),`<p>With water on the ridge the families want to live beside it. The only ground there is a hillside, with a hollow at the foot of it.</p><p>Everything above the line has to go below the line. Blast stone into the hollow, or push it with the field. Low stone is ground up under your tracks and carried in the hopper, and the hopper pours out to fill the last gaps. Grinding wastes some, so push what you can. If you run short, Call for more.</p>`,[['Plant the mast',()=>goal('Drive up to the hill')]])}
 if(n===DAM){tank.x=60;placeTank();wep='call';aim={x:500,y:-230};calls=0;ruin();channel();for(let i=0;i<150;i++)phys();parts=[];shelf(1);if(wetted)startDry();else 
  card(head(3),`<p>The ${FOLK.many} had a dam here. It lifted the river to a channel that would have carried it home. Sixteen years ago something fell out of the sky and went through it, and the river has run away down the chasm ever since.</p><p>They throw rock when they are afraid. They also throw it when they are asked. Burst a Call above the gully and one of them will belt a stone to that spot.</p><p>Build on what is left of the old wall until the water reaches the line, and then it has to hold. The bright thread shows where water still gets through. Deep water pushes, so make the wall thick at the foot. Glue seals a gap.</p>`,[['Go and look',()=>{goal('Send the drone ahead');$('drone')?.classList.add('fresh')}]])}
 if(n===2){for(const b of rocks)if(b.position.x<tank.x-200){b.scenery=1;b.under=0;Body.setStatic(b,true)}
  placeTank();goal('');fear=70;line=0;wep='chime';aim={x:tank.x+270,y:-275};phrase=[];answer=[];throwT=14;
  say('You lock your guns away. Nothing you carry now can hurt them',3.6);after(4,()=>say('They throw because they are frightened. They also sing',3.4));after(7.8,()=>{nextPhrase();say('Four notes, four heights. Burst a Chime at each, in the same order',5)})}
 if(n===3){if(quick)fear=25;placeTank();wep='glue';aim={x:CHILDX-90,y:-150};for(const b of[...rocks])if(!b.scenery&&b.position.x>tank.x+50)drop(b);
  child={x:CHILDX,hp:100,free:0,flash:0,shape:stones(77)};childB=Bodies.rectangle(CHILDX,-26,58,52,{isStatic:true});Composite.add(eng.world,childB);grace=99;
  cine={k:'fall',t:0};mode='cine';goal('');hudShow()}
 hudShow()};
const childPile=()=>{const L=[[-62,30],[62,32],[-112,38],[112,34],[0,62],[-88,44],[84,50],[-30,48],[48,42],[-150,30],[6,82],[-70,34],[95,30],[-170,40],[-140,46],[-35,56]];L.forEach(([x,r],i)=>after(i*.14,()=>{const b=rock(CHILDX+x,-620-r,r,{kind:{3:'ice',6:'glass',8:'ice',11:'fire'}[i]});Body.setVelocity(b,{x:0,y:6})}))};
const fail=n=>{setProbe(false);stats.tries++;voice(73.4,2,.16);
 card(n===3?'The small '+FOLK.one+' is hurt':n===WALLS?'Three houses down':'Crushed',n===WALLS?'<p>They were looking for the song and could not find it. When one grows restless, burst a Chime beside an empty wall to draw it off.</p>':n===PLAIN?'<p>The field went down and the rock came through. It recovers a little after every rockfall.</p>':n===3?'<p>It has gone quiet and the elders are pulling the stones back to start again. Seal the rock with Glue before you cut, and keep Breaker well away.</p>':n===2?'<p>The rocks got through. Push them aside with Pulse, catch them in a Hush, or drive clear before they land.</p>':'<p>The roof came down. Let the tremor settle between shots, and glue what hangs above you before you break what holds it up.</p>',[['Try again',()=>startAct(n,true)]])};
const placeTank=()=>{Body.setPosition(tankB,domeAt(tank.x))};
const nextPhrase=()=>{const n=line+2,p=[];while(p.length<n){const k=Math.random()*4|0;if(k!==p[p.length-1])p.push(k)}phrase=p;answer=[];sing();goal('Answer the song with Chime shells at the same heights')};
const sing=()=>{if(act!==2||!phrase.length)return;song={t:-.4,i:-1}};
const note=(k,x,y)=>{if(act===CHASM)return deepNote(k,x,y);if(act===WALLS)return wallNote(k,x,y);if(act===3){if(child&&!child.free&&Math.abs(x-child.x)<320){child.hp=Math.min(100,child.hp+6);say('The small '+FOLK.one+' hums back',2)}return}
 if(act!==2||!phrase.length)return;if(k<0){say('That burst fell between the notes',2);return}
 if(T-lastNote>9)answer=[];lastNote=T;answer.push(k);const i=answer.length-1;
 if(answer[i]!==phrase[i]){answer=[];fear=Math.min(99,fear+5);say('Wrong note. They flinch and sing it again',3);frighten();after(1.2,sing);return}
 fear=Math.max(5,fear-2);
 if(answer.length===phrase.length){phrase=[];answer=[];line++;fear=Math.max(8,fear-18);throwT=9;after(.7,()=>{aliens.forEach((a,i)=>{a.sing=1.2;a.c=BANDS[i%4].c;after(i*.09,()=>strike(a,BANDS[i%4].f,1.4,.1))})});
  if(line<3){say('They understood. They let you come closer',4);goal('Drive slowly to the glowing stones')}else{say('The whole ridge is singing',4);goal('');after(3.2,()=>startAct(3))}}};
const phone=()=>{if(!matchMedia('(pointer:coarse)').matches)return;try{document.documentElement.requestFullscreen?.().catch(()=>{})}catch{}};
let cineZ=[];const startIntro=()=>{phone();stats={shots:0,hits:0,tries:0,t0:T};act=0;newWorld();newPour();R=rng(pourSeed);{const Z=[22,30,46,26,70,34,58,30,86].map(r=>r*rr(.8,1.2));for(let i=9;i-->1;){const j=R()*(i+1)|0;[Z[i],Z[j]]=[Z[j],Z[i]]}cineZ=Z}mode='cine';cine={k:'land',t:0,f:{}};tank.a=-.12;grace=99;closeCard();for(let i=0;i<1;i++)stepCam(1);hudShow()};
const skip=()=>{if(!cine)return;if(cine.k==='intro'||cine.k==='land'){landStop();startAct(1,true)}else if(cine.k==='song')endSong();};
const once=(k,t,f)=>{if(cine.t>=t&&!cine.f[k]){cine.f[k]=1;f()}};
// Where there is a Hush to answer with, a thrown stone takes nearly a second longer, and stays low enough to be seen all the way
let calls=0,hushSaid=0;const HEFT=3.4;const hurl=(a,tx,ty,r,fl,kind)=>{const slow=act===2||act===WALLS,x=a.x+(a.fx||0),y=a.y-95*a.s,n=(slow?fl+.9:fl)*60,e=slow?Math.min(1,1700/(GRAV*n*n)):1,b=rock(x,y,r,{b:{frictionAir:0},kind:kind||(act===2&&R()<.45?SPECIAL[R()*4|0]:'sand')});if(act===2){meet(b.kind);if(!hushSaid&&fear<99){hushSaid=1;after(2.6,()=>say('To stop a stone in the air, choose the Hush, point near it and fire',3.5))}}b.thrown=1;b.ease=e;Body.setVelocity(b,{x:(tx-x)/n,y:(ty-y)/n-GRAV*e*n/2});Body.setAngularVelocity(b,rr(-.08,.08));a.arm=1;return fly(b)};
// The landing. The ship comes down, lowers the carriage on two cables, and goes without waiting
const LAND={down:4.4,lower:5.3,set:7.3,up:8.6,end:13.6};
const shipAt=t=>t<LAND.down?980*Math.pow(1-t/LAND.down,2.3):t<LAND.up?0:46*Math.pow(t-LAND.up,2.5);
const slung=t=>shipAt(Math.min(t,LAND.set))+86*(1-ease((t-LAND.lower)/(LAND.set-LAND.lower)));
const burn=t=>t<LAND.down?.55+.45*t/LAND.down:t<LAND.down+.35?1-(t-LAND.down)/.35:t<LAND.up-.5?0:t<LAND.up?(t-LAND.up+.5)*2:1;
const stepLand=t=>{landSound(t,cine.f);const h=shipAt(t),f=burn(t);
  once('a',.2,()=>say(`The ${WORLDS.star} system. ${WORLDS.home}, a moon of ${WORLDS.giant}`,3.4));
  if(f>.05&&t<LAND.end-1){
   const k=f*clamp(1-h/420,0,1);if(k>.05){shake=Math.max(shake,k*3);for(const x of[-118,118])if(Math.random()<k)parts.push({x:tank.x+x+(Math.random()-.5)*50,y:-4,vx:Math.sign(x)*(120+Math.random()*260)*k,vy:-20-Math.random()*50,r:4+Math.random()*9,l:.9+Math.random()*1.1,t:0,c:'#b39478',soft:1})}}
  once('b',LAND.down,()=>{shake=9;billow(tank.x-170,19,50);billow(tank.x+170,19,50)});
  once('d',LAND.set,()=>{shake=8;billow(tank.x,20,90);say('This is where you get off',2)});
  once('e',LAND.set+.5,()=>{fieldHit=1});
  once('f',LAND.up+1.9,()=>say('It does not wait',2.4));
  if(t>=LAND.end)cine={k:'intro',t:0,f:{}}};
// The landing waits under an empty sky until ART-0's plating is made, which is a second or two at most and usually nothing
const stepCine=()=>{if(cine.k==='land'&&!Carriage.parts()){cine.wait??=performance.now();if(performance.now()-cine.wait>2500)Carriage.now();else return Carriage.hurry()}cine.t+=DT;const t=cine.t;
 if(cine.k==='land')stepLand(t);else if(cine.k==='song')stepSong(t);else
 if(cine.k==='intro'){
  once('a',.3,()=>{say('On a ridge across the plain, somebody saw that',3);voice(147,1.2)});once('b',1.6,()=>{aliens[1].want=aliens[3].want=.8;voice(220,1)});
  once('c',3.4,()=>{say('Something is sitting where there was nothing',3)});once('d',5.35,()=>{machine('lamp',.7);say('ART-0 flashes a greeting',2.4)});
  once('e',7.3,()=>{aliens.forEach(a=>{a.want=1;a.c='#ff7a3a';a.sing=2.5});frighten();say('They remember the last thing that fell from the sky',2.6)});
  for(let i=0;i<9;i++)once('h'+i,8.6+i*.3,()=>hurl(aliens[(i+(pourSeed%5))%5],rr(-150,190),-40,cineZ[i]||40,rr(2.7,3.1)));
  once('w',12.6,()=>{addWalls();loadPour();cine.p=1});if(cine.p)stepPour();
  once('f',21,freeWalls);once('g',23.5,()=>startAct(1));
 }else if(cine.k==='fall'){cine.f??={};
  once('a',.2,()=>{say('A ledge gives way',2.5);noise(1.6,120,.6);shake=10});once('b',.8,childPile);once('c',3.4,()=>{say('There is a small '+FOLK.one+' under there',3);voice(440,.6)});
  once('d',5.2,()=>{mode='play';cine=null;grace=.5;child.hp=100;for(const a of aliens){a.want=1;a.c='#ffd166'}
say('You know what to do. Glue the rock before you cut',4);goal('Free the small '+FOLK.one+' without letting the rock fall on it');hudShow()});
 }else if(cine.k==='end'){cine.f??={};
  once('a',.4,()=>{say('It climbs out and does not run',3);voice(440,1)});
  for(const[i,a]of aliens.entries())once('w'+i,2+i*.5,()=>{a.walk=tank.x+172+i*47;a.want=1;a.c='#a99bff';strike(a,BANDS[i%4].f,1.2,.12)});
  for(let i=0;i<5;i++)once('s'+i,8+i*.8,()=>{cine.cairn=i+1;noise(.2,300,.2);bell(BANDS[i%4].f)});
  once('z',12.4,()=>[0,1,2,3].forEach(i=>after(i*.25,()=>strike(aliens[i],BANDS[i].f,3,.13))));
  once('c',13.6,()=>{learn('fault');const m=Math.round((T-stats.t0)/60);mode='card';card('First contact',`<p>They have built a cairn beside you, one stone from each of them. It is their word for one of themselves, and it seems to mean you.</p><dl><dt>Shells fired</dt><dd>${stats.shots}</dd><dt>Hull damage taken</dt><dd>${Math.round(stats.hits)}</dd><dt>Fresh starts</dt><dd>${stats.tries}</dd><dt>Time on the planet</dt><dd>${Math.max(1,m)} min</dd></dl>`,[['Hear what they know',()=>{learn('fault');card('What the '+FOLK.many+' know',`<p>The small one takes a pebble, turns it until the light is right, and taps it once. It opens like a hand.</p>${loreText(LORE[0])}`,[RIVER?['Help them mend their dam',()=>startAct(DAM,true)]:['Listen to them',playSong]])}]])});
 }};

// ---------- The song ----------
// The ending. ART-0 plays a tune it was given long ago, and the five of them take it up, one note of each chord apiece.
// Night passes while they play, every note goes up among the stars, and the sun and the giant come back on the last chord.
const HUES=['#ff8a5c','#ffd166','#9ff0c0','#7fd0e8','#c79bff'];let motes=[],lines=0,skyWas=0;
const WORDS=[[.4,()=>'ART-0 plays the oldest thing it knows'],[4.2,()=>`The ${FOLK.many} play five stones`],[10,()=>'Prelude in C. Johann Sebastian Bach, 1722'],[14.5,()=>'Music inspired by the version by Peter Samson for the PDP-1'],[19,()=>'The stars are Peter Samson’s, 1962'],[22.5,()=>'ELIZA inspired by Joseph Weizenbaum, 1966'],[25.5,()=>'Designed by David M. Berry'],[28.5,()=>`The ${FOLK.many} were drawn by Hedda the Amazing`],[33.9,()=>'First contact']];
const playSong=()=>{phone();closeCard();stats??={shots:0,hits:0,tries:0,t0:T};act=3;later=[];newWorld(3560);for(const b of[...rocks])if(b.position.x>3300)drop(b);placeTank();tank.a=-.5;
 child={x:3682,hp:100,free:1,flash:0,shape:stones(77)};aliens.forEach((a,i)=>{a.x=3768+i*100;a.y=ledge(a.x);a.up=a.want=1;a.c=HUES[i];a.walk=0;a.sing=0});
 motes=[];lines=0;skyWas=skyAt;skyAt=313-real;hull=field=100;fade=1;grace=99;goal('');mode='cine';cine={k:'song',t:0,f:{},bar:0};hum?.gain.setTargetAtTime(0,ac.currentTime,.6);
 cine.p=PRELUDE.play(ac,mus,(v,sec,n)=>{cine.bar=n.b;const a=aliens[n.v],m=MUZ(),from=v<0?{x:m.x+Math.cos(tank.a)*GUN,y:m.y+Math.sin(tank.a)*GUN}:{x:a.x+Cairns.side(keyOf(a.shape))*39*a.s,y:a.y-20*a.s};if(v>=0)a.sing=clamp(sec*.9,.4,1.2);motes.push({...from,x0:from.x,t:0,c:v<0?'#fff0d0':HUES[n.v],r:n.v<2?4.5:3.2,w:Math.random()*TAU,l:7+Math.random()*3})},()=>cine?.k==='song'?cine.t:0,v=>{const a=aliens[v];a.hitAt=real+PRELUDE.LEAD;a.chip=1});hudShow()};
const endSong=()=>{cine?.p?.stop();motes=[];lines=0;skyAt=skyWas;hum?.gain.setTargetAtTime(1,ac.currentTime,1);fade=1;title()};
const stepSong=t=>{const done=cine.p.step(),b=cine.bar;skyAt+=DT*.6;lines=lerp(lines,b<6?0:b<29?1:.25,.01);
 for(const m of motes){m.t+=DT;m.y-=DT*(70+m.t*34);m.x=m.x0+Math.sin(m.w+m.t*1.3)*(6+m.t*5)}motes=motes.filter(m=>m.t<m.l);
 for(const[i,[at,f]]of WORDS.entries())if(b+.01>=Math.floor(at))once('w'+i,0,()=>after((at%1)*3.3,()=>cine?.k==='song'&&say(f(),i===8?7:5.5)));
 if(b>=34)once('joy',3.2,()=>aliens.forEach(a=>{a.joy=1}));
 if(done){cine.out=(cine.out||0)+DT;if(cine.out>2.5)endSong()}};
const drawMotes=()=>{if(!motes.length)return;g.save();g.globalCompositeOperation='lighter';for(const m of motes){const k=Math.min(1,m.t*5)*(1-m.t/m.l),R=m.r*(5-m.t*.25),q=g.createRadialGradient(m.x,m.y,0,m.x,m.y,R);q.addColorStop(0,m.c);q.addColorStop(.25,m.c+'70');q.addColorStop(1,m.c+'00');g.globalAlpha=k*.85;disc(m.x,m.y,R,q);g.globalAlpha=k;disc(m.x,m.y,m.r*.42,'#fffaf0')}g.restore()};

// ---------- Firing ----------
const MUZ=()=>({x:tank.x+Math.sin(tank.tilt)*50,y:tank.y-Math.cos(tank.tilt)*50});
const HUSHV=950,solve=(w,p)=>{const m=MUZ();let dx=p.x-m.x,dy=p.y-m.y;if(w==='chime'||w==='glow'||w==='call'){const h=Math.max(30,-dy),vy=Math.sqrt(2*SHELLG*h),t=vy/SHELLG;return{vx:dx/t,vy:-vy,apex:t,g:SHELLG}}
 const l=Math.hypot(dx,dy)||1,s=w==='borer'||w==='melter'||w==='glue'?1300:w==='hush'?HUSHV:w==='pulse'?0:clamp(l*2.6,420,1250);return{vx:dx/l*s,vy:dy/l*s,g:w==='borer'||w==='melter'||w==='glue'||w==='hush'?0:SHELLG}};
const aimAngle=(w,p)=>{const v=solve(w,p),m=MUZ();return w==='pulse'?Math.atan2(p.y-m.y,p.x-m.x):Math.atan2(v.vy,v.vx)};
// ---------- The Borer in stone ----------
// It spends itself on the stone it grinds through, faster in hard stone than in soft, and stops when it is spent. The hole stays, and the next Borer down it goes on from the end.
// In open air it flies straight for a while, then drops. GRIND is how much sandstone one Borer can get through
const GRIND=250,STRAIGHT=430,TOUGH={ice:.6,sand:1,fire:1.3,glass:1.5},tough=b=>TOUGH[b.kind]||1,stony=b=>b.kind==='iron'||b.kind==='basalt';
const droop=(q,u,h)=>{if(u>STRAIGHT){const k=1-1.9*h;q.vx*=k;q.vy=q.vy*k+1250*h}};
const inward=(b,x,y)=>{const c=Math.cos(b.angle),n=Math.sin(b.angle),X=x-b.position.x,Y=y-b.position.y;return{x:X*c+Y*n,y:Y*c-X*n}},outward=(b,q)=>{const c=Math.cos(b.angle),n=Math.sin(b.angle);return{x:b.position.x+q.x*c-q.y*n,y:b.position.y+q.x*n+q.y*c}};
// How much stone lies ahead in this one, and how much of that an earlier Borer has already taken out
const ahead=(b,x,y,c,n)=>{let L=0;while(L<520&&Vertices.contains(b.vertices,{x:x+c*(L+4),y:y+n*(L+4)}))L+=4;let d=0;if(b.holes){const q=inward(b,x,y),a=Math.atan2(n,c)-b.angle;for(const o of b.holes)if(Math.hypot(o[0]-q.x,o[1]-q.y)<20&&Math.cos(o[2]-a)>.94)d=Math.max(d,Math.min(o[3],L))}return[Math.max(L,6),d]};
const grindSound=s=>{if(!ac||hushed||singing()||typeof machB!=='object'||!machB)return;const q=ac.createBufferSource(),g=ac.createGain(),t=ac.currentTime;q.buffer=machB;q.playbackRate.value=1.08-.16*tough(s.into.b);g.gain.value=.95;q.connect(g).connect(fxOut());q.start(t,...MACH.grind);s.snd=g},grindEnd=s=>{if(s.snd){s.snd.gain.setTargetAtTime(0,ac.currentTime,.05);s.snd=null}};
const bite=(s,b)=>{const v=Math.hypot(s.vx,s.vy)||1,c=s.vx/v,n=s.vy/v,[L,d]=ahead(b,s.x,s.y,c,n);s.into={b,p:inward(b,s.x,s.y),a:Math.atan2(n,c)-b.angle,L,d,e:0};grindSound(s);dust(s.x,s.y,7,10)};
// One small step through the stone. Answers 0 whilst it grinds, 1 when it comes out and 2 when it is spent
const grindOn=(s,h)=>{const q=s.into,b=q.b;if(!rocks.includes(b)){s.into=null;grindEnd(s);return 1}const k=s.e/GRIND,w=tough(b),v=(300+950*k)/w,a=q.a+b.angle,c=Math.cos(a),n=Math.sin(a),o=outward(b,q.p);q.d+=v*h;s.e-=v*h*w;s.x=o.x+c*q.d;s.y=o.y+n*q.d;s.vx=c*v;s.vy=n*v;
 if((q.e+=v*h)>9){q.e=0;shake=Math.max(shake,1.6);const m=Math.max(0,q.d-16);if(parts.length<400)for(let i=0;i<3;i++)parts.push({x:o.x-c*3+(Math.random()-.5)*8,y:o.y-n*3+(Math.random()-.5)*8,vx:-c*(70+Math.random()*130)+(Math.random()-.5)*60,vy:-n*(70+Math.random()*130)+(Math.random()-.5)*60-20,r:1.6+Math.random()*3.4,l:.5+Math.random()*.6,t:0,c:KINDS[b.kind].c});if(bits.length<70&&Math.random()<.4)chip([{x:o.x-4,y:o.y-4},{x:o.x+4,y:o.y-4},{x:o.x,y:o.y+4}],60,b,{x:o.x+c*6,y:o.y+n*6})}
 if(q.d>=q.L){bore(b,o,{x:c,y:n});s.into=null;grindEnd(s);const z=1300*(.3+.7*Math.max(0,s.e)/GRIND);s.vx=c*z;s.vy=n*z;noise(.3,520,.3);shake=Math.max(shake,3);wake();for(const t of live())if(near(t,s.x,s.y)<140)kick(t,rr(-.25,.25),rr(-.15,.1));return 1}
 if(s.e<=0){const H=b.holes??=[],i=H.findIndex(t=>Math.hypot(t[0]-q.p.x,t[1]-q.p.y)<20&&Math.cos(t[2]-q.a)>.94),hole=[q.p.x,q.p.y,q.a,q.d],tip=inward(b,s.x-c*9,s.y-n*9);(b.stuck??=[]).push([tip.x,tip.y,q.a]);if(i>=0)H[i]=[H[i][0],H[i][1],H[i][2],Math.max(H[i][3],q.d)];else H.push(hole);grindEnd(s);dust(o.x,o.y,10,12);noise(.25,300,.3);if(!spentSaid){spentSaid=1;say('The Borer is spent. Another down the same hole goes on from there',3.5)}return 2}return 0};
let spentSaid=0;const drawHoles=()=>{const now=shells.filter(q=>q.into&&rocks.includes(q.into.b)).map(q=>[q.into.b,[q.into.p.x,q.into.p.y,q.into.a,q.into.d]]);for(const[b,t]of[...rocks.flatMap(b=>(b.holes||[]).map(t=>[b,t])),...now]){const o=outward(b,{x:t[0],y:t[1]}),a=t[2]+b.angle,c=Math.cos(a),n=Math.sin(a),x=o.x+c*Math.max(0,t[3]-3),y=o.y+n*Math.max(0,t[3]-3);g.save();g.beginPath();b.vertices.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.clip();g.lineCap='round';const W=Math.max(HOLEW*1.7,2/cam.s);g.strokeStyle='#e8b98a66';g.lineWidth=W+Math.max(1.3,1/cam.s);g.beginPath();g.moveTo(o.x-c*6,o.y-n*6+.5);g.lineTo(x,y+.5);g.stroke();g.strokeStyle='#0d080a';g.lineWidth=W;g.beginPath();g.moveTo(o.x-c*6,o.y-n*6);g.lineTo(x,y);g.stroke();g.restore()}};
// Where a Borer fired now would end up
const borePath=p=>{const v=solve('borer',p),m=MUZ(),L=[],q={vx:v.vx,vy:v.vy};let{x,y}=m,u=0;for(let i=0;i<420;i++){const h=1/240;droop(q,u,h);x+=q.vx*h;y+=q.vy*h;u+=Math.hypot(q.vx,q.vy)*h;if(y>ledge(x)||hitAt(x,y))break;if(i%3===0)L.push({x,y})}return L};
// The Borer shows only the way to the first stone, and not far even then. What it does inside is for the player to judge
const SEEN=330,boreAim=p=>{const m=MUZ(),e=.9/Math.sqrt(cam.s);g.fillStyle=COL.borer;let l=0,o=m,n=0;for(const q of borePath(p)){const d=Math.hypot(q.x-o.x,q.y-o.y);l+=d;o=q;if(l>SEEN)break;if(l<n)continue;n=l+13;g.globalAlpha=.9*(1-l/SEEN)**1.15;g.beginPath();g.arc(q.x,q.y,2.2*e+.3,0,TAU);g.fill()}g.globalAlpha=1};
// A straight shot is drawn no further than the place pointed at
const REACH=640,path=(w,p)=>{if(w==='borer'&&!lock)return borePath(p);const v=solve(w,p),m=MUZ(),L=[],far=v.g?0:clamp(Math.hypot(p.x-m.x,p.y-m.y),GUN+10,w==='melter'?REACH:1400);let{x,y}=m,vy=v.vy,t=0;for(let i=0;i<260;i++){t+=1/120;if(v.apex&&t>=v.apex)break;vy+=v.g/120;x+=v.vx/120;y+=vy/120;if(far&&Math.hypot(x-m.x,y-m.y)>far){L.push({x,y});break}if(i%3===0)L.push({x,y});if(y>ledge(x)||!(w==='call'&&act>=HILL)&&hitAt(x,y)){L.push({x,y,hit:1});break}}return L};
// Flame from the mouth of the gun and from the slots in its brake, then smoke. The gentle shells go off with a cough
const muzzle=(m,w)=>{const a=tank.a,c=Math.cos(a),n=Math.sin(a),x=m.x+c*(GUN+2),y=m.y+n*(GUN+2),soft=w==='chime'||w==='glow'||w==='hush'||w==='call',q=soft?.45:1;rings.push({flash:1,k:q,x,y,a,t:0,l:soft?.09:.12,r:30,c:'#ffb870'});for(let i=0;i<(soft?5:11)&&parts.length<420;i++){const s=i%3-1,v=40+Math.random()*150*q,side=i>7?1:0;parts.push({x:x+(Math.random()-.5)*6-c*side*8,y:y+(Math.random()-.5)*6-n*side*8,vx:side?-n*s*90:c*v+(Math.random()-.5)*26,vy:side?c*s*90:n*v+(Math.random()-.5)*26-8,r:2.4+Math.random()*3.2,l:.45+Math.random()*.7,t:0,c:'#bfb0a4',as:5})}};
const have=id=>W[id].max&&!(id==='chime')?stock[id]:1;
const shoot=(w,p)=>{if(w!=='pulse'&&w!=='chime'&&W[w].max){if(stock[w]<1)return false;stock[w]--}stats.shots++;const m=MUZ(),v=solve(w,p);tank.a=aimAngle(w,p);tank.kick=1;
 if(act!==2)trem+=W[w].trem;
 if(w==='pulse'){const a=tank.a;for(const q of aliens){const X=q.x+(q.fx||0)-m.x,Y=q.y-34*q.s-m.y,D=Math.atan2(Y,X)-a;if(Math.hypot(X,Y)<300&&Math.abs(Math.atan2(Math.sin(D),Math.cos(D)))<.5)startle(q,1)}noise(.5,500,.4);tone(70,.5,.3,'sine',35);rings.push({x:m.x,y:m.y,a,t:0,l:.45,r:300,cone:1,c:'#a99bff'});if(act===2)fear=Math.min(99,fear+1.5);
  for(const b of live()){const dx=b.position.x-m.x,dy=b.position.y-m.y,d=Math.max(1,near(b,m.x,m.y)),c=Math.atan2(dy,dx),df=Math.abs(Math.atan2(Math.sin(c-a),Math.cos(c-a)));if(d<300&&df<.55){const k=(b.thrown?17:9)*(1-d/340)*clamp(3200/b.area,.22,1.3);kick(b,Math.cos(a)*k,Math.sin(a)*k);b.thrown=0;if(b.kind==='glass'){tone(2400,.7,.14,'sine',1700);crack(b,{x:b.position.x-Math.cos(a)*12,y:b.position.y-Math.sin(a)*12},3,1.9)}}}}
 else if(w==='melter'){beam={t:1.5,a:tank.a,L:60};machine('melter',.8)||tone(55,1.5,.16,'triangle',64);if(act===2)fear=Math.min(99,fear+3)}
 else if(w==='glue')spray={t:1.1,n:0,a:tank.a};
 else{shells.push({w,...m,...v,t:0,e:GRIND,u:0,to:{x:p.x,y:p.y}});muzzle(m,w);const soft=w==='chime'||w==='glow'||w==='hush'||w==='call';machine('gun',soft?.42:.95,(soft?1.22:1)*(.96+Math.random()*.08))||noise(.25,500,.3)}
 return true};
const fire=()=>{if(drone&&mode==='play')return dropPin();if(mode!=='play'||over||hyper||reload>0||spray)return;if(beam){if(beam.on&&beam.t<1.3)beam.t=.05;return}const on=wep==='borer'&&lock,to=wep==='hush'&&net,p=on?{x:lock.x,y:lock.y}:to?{x:to.x,y:to.y}:{...aim},mk0=wep==='melter'?markAt(p):null;if(mk0){if(mk0.far)return say('Too far for the beam. Drive nearer',2.5);if(!mk0.cut)return say('Point lower on the stone to mark the cut',2.5);p.y=-mk0.y}
 if(!shoot(wep,p))return say(`${W[wep].n} is reloading. Another shell is on its way`,1.6);
 if(on)shells[shells.length-1].on=on.b;if(to)shells[shells.length-1].net=to.b;if(mk0)beam.on={h:mk0.h,k:mk0.k,both:mk0.both,to:mk0.y,x:mk0.x,y:-mk0.h.h[mk0.k]};reload=W[wep].reload;if(act===DAM&&!dammed&&!dry){dammed=1;goal('Mend the dam until the water reaches the line')}if(turns()){shot=1;if(phase==='shoot'){phase='hang';hangAll=0}if(phase==='hang')hangT=HANG;phaseUI()}};
const flying=()=>shells.length||beam||spray||mines.length;
const smash=(x,y,k)=>{if(act>=DAM||lip.h>RISEH)return;const dx=Math.max(0,RISE-x,x-RISE-LIPW),dy=Math.max(0,RISEH-y);if(Math.hypot(dx,dy)>(k>2?75:12))return;lip.hp-=k;dust(Math.max(x,RISE),Math.min(y,-10),20,40);noise(.6,220,.5);if(lip.hp>0)return say('The ledge is cracking',1.8);
 lip.h=-44;setLip();for(let i=0;i<5;i++)rock(RISE-22-i*17,-30-i*16,rr(11,17));dust(RISE+40,-70,40,90);shake=Math.max(shake,10);wake();say('The ledge breaks into a step. You can climb that',3)};
// A Hush cloud hangs for a few seconds. It can hold two stones out of the air. Rock inside it slows, settles and crumbles without a sound
let clouds=[],glows=[];
const puff=(x,y,b)=>{clouds.push({x,y,t:0,b});tone(220,.9,.1,'sine',110);noise(.9,500,.12)};
const lantern=(x,y)=>{if(act===2&&aliens.some(a=>Math.hypot(a.x-x,a.y-50-y)<120)){fear=Math.min(99,fear+5);say('A little too close. They ducked',2)}glows.push({x,y,t:0,c:['#ffd166','#9ff0c0','#ff9fb8'][glows.length%3]});tone(880,1.2,.07,'sine',1320)};
const stepGentle=()=>{for(const b of rocks)if(b.thrown&&b.ease<1)Body.setVelocity(b,{x:b.velocity.x,y:b.velocity.y-GRAV*(1-b.ease)});
 clouds=clouds.filter(c=>{c.t+=DT;if(c.t>=4.5)return c.t<7.8;for(const b of live()){const air=b===c.b||airborne(b);if(act===WALLS&&!b.hurled||near(b,c.x,c.y)>(air||b.held?HUSHR:95))continue;if(air&&!b.held){if((c.n||0)>1)continue;c.n=(c.n||0)+1;b.held=1;b.ease=1;if(!c.b)c.b=b}b.thrown=0;const k=b.held?.72:.86;Body.setVelocity(b,{x:b.velocity.x*k,y:b.held?lerp(b.velocity.y,1.1,.28):b.velocity.y*k});Body.setAngularVelocity(b,b.angularVelocity*.9);b.hush=(b.hush||0)+DT;const q=b.hush/(b.held?.7+b.area/16000:1.1+b.area/9000);if(b.held&&Math.random()<.35)dust(b.position.x,b.position.y+8,1+q*3|0,Math.sqrt(b.area)*.8,'#d8c6a8',24);if(q>1){dust(b.position.x,b.position.y,16,Math.sqrt(b.area)*.9,'#d8c6a8',30);free(b);drop(b);tone(520,.3,.05,'sine',380)}}
  if(c.b){if(rocks.includes(c.b)){c.x=lerp(c.x,c.b.position.x,.12);c.y=lerp(c.y,c.b.position.y,.12)}else c.t=Math.max(c.t,3.5)}return true});
 glows=glows.filter(l=>{l.t+=DT;l.y+=9*DT;l.x+=Math.sin(l.t*1.3)*.25;if(act===2&&!over)fear=Math.max(5,fear-2.2*DT);return l.t<9})};
const drawGentle=()=>{g.save();for(const c of clouds){const v=c.seen==null||c.t<c.seen?c.t:lerp(c.seen,c.t,.12);c.seen=v;Carriage.cloud(g,c,HUSHR,v,{sun:H0?.sun?.[0],k:1/Math.sqrt(1+.8*clouds.filter(d=>d!==c&&Math.hypot(d.x-c.x,d.y-c.y)<60).length),held:rocks.filter(b=>b.held&&Math.hypot(b.position.x-c.x,b.position.y-c.y)<HUSHR+30).map(b=>[b.position.x,b.position.y,Math.sqrt(b.area)*.8,b.id%50])})}
 g.globalCompositeOperation='lighter';for(const l of glows){const k=Math.min(1,l.t*2)*Math.min(1,9-l.t),q=g.createRadialGradient(l.x,l.y,2,l.x,l.y,120);q.addColorStop(0,l.c+'99');q.addColorStop(.25,l.c+'33');q.addColorStop(1,l.c+'00');g.globalAlpha=k;disc(l.x,l.y,120,q);g.save();g.globalCompositeOperation='source-over';Carriage.flare(g,l,k,real);g.restore()}g.restore()};
const blast=(x,y,z=1)=>{rough=true;scare(x,y,64*z);rings.push({x,y,t:0,l:.42*z,r:95*z,c:'#ffb870',boom:1});dust(x,y,26,30,'#ffb38a',330);dust(x,y,16,50);for(let i=0;i<7&&parts.length<420;i++)parts.push({x:x+(Math.random()-.5)*40*z,y:y+(Math.random()-.5)*30*z,vx:(Math.random()-.5)*70,vy:-20-Math.random()*50,r:(7+Math.random()*6)*z,l:.9+Math.random()*.9,t:0,c:'#4a3f3b',as:5});noise(.9,260,.8);tone(75,.6,.5,'sine',30);shake=Math.max(shake,12);
 for(const b of live()){const d=near(b,x,y);if(b.bound&&d<150*z)loosen(b,d<42*z?3:d<85*z?2:1);if(act===WALLS&&b.kind==='iron'&&z>1.3&&d<110){dust(b.position.x,b.position.y,24,60,'#b0563a',120);drop(b);continue}if(b.grip&&d<42)letLoose(b);if(d<42*(act===WALLS?Math.min(z,1):z))crack(b,{x,y},2.5*z,z);else if(d<170*z){const dx=b.position.x-x,dy=b.position.y-y,l=Math.hypot(dx,dy)||1,k=4.5*(1-d/170)*clamp(3000/b.area,.15,1.2);kick(b,dx/l*k*(act===WALLS?.08:1),dy/l*k*(act===WALLS?.08:1))}else if(d<480&&act!==WALLS)kick(b,rr(-.5,.5),rr(-.3,.3))}
 smash(x,y,3);
 const q=Math.hypot(x-tank.x,y-PIV-tank.y)-FIELD;if(q<40)hurt(15*z*(1-Math.max(0,q)/70));
 if(child&&!child.free){const c=Math.hypot(x-child.x,y+26)-30;if(c<130)hurtChild(34*z*(1-c/130))}rough=false;wake()};
// Glue holds a rock where it is until it has been cracked three times, by blasts, heavy blows or a shower of stones
let spray=null;
const seal=(b,x,y)=>{if(!b.isStatic)Body.setStatic(b,true);if(!b.bound)tone(300,.12,.05,'sine',420);b.bound=3;b.thrown=0;const c=Math.cos(-b.angle),n=Math.sin(-b.angle),X=x-b.position.x,Y=y-b.position.y;(b.blobs??=[]).push({x:X*c-Y*n,y:X*n+Y*c,r:6+Math.random()*7});if(b.blobs.length>16)b.blobs.shift()};
const loosen=(b,k=1)=>{if(!b.bound)return;b.bound-=k;dust(b.position.x,b.position.y,6,Math.sqrt(b.area),'#e0a040',70);tone(1100,.12,.08,'triangle',500);if(b.bound<=0){b.bound=0;b.blobs=null;b.weld=0;if(!b.under)Body.setStatic(b,false);wake()}};
const stepSpray=()=>{if(!spray)return;spray.t-=DT;spray.a=tank.a;spray.n+=DT;if(spray.n>.045){spray.n=0;const m=MUZ(),a=spray.a+(Math.random()-.5)*.09;shells.push({w:'glue',...m,vx:Math.cos(a)*1000,vy:Math.sin(a)*1000,g:0,t:0,left:0,to:m});noise(.05,1500,.06)}if(spray.t<=0)spray=null};
const blobs=()=>{for(const b of rocks)if(b.blobs&&!b.weld){const c=Math.cos(b.angle),n=Math.sin(b.angle);for(const q of b.blobs){const x=b.position.x+q.x*c-q.y*n,y=b.position.y+q.x*n+q.y*c;g.globalAlpha=.96;Carriage.resin(g,x,y,q.r,b.bound<2,q.r*7|0)}}g.globalAlpha=1};
// ---------- A Cairn that takes fright ----------
// A shot that touches one never hurts it. It whimpers, throws a light stone that bursts into dust, slips away behind the dust and crouches there, then looks out and comes back.
// Only where it is drawn changes. The song, the walls and the Call go on from where it lives, so nothing waits for it and nothing can be lost. One with a stone in its arms only flinches.
// Coming up fast does the same whilst they hardly know ART-0, and less and less as they come to trust it
const TRUST={[PLAIN]:.6,2:.6,3:.5,[DAM]:.3,[HILL]:.15,[WALLS]:.12,[CHASM]:.06};let pumice=[],smoke=[],scareAt=-99,scareTold=0,wasAt=[];
const laden=a=>{const i=aliens.indexOf(a);return hill?.raise&&hill.raise.st<3&&(i===2||i===3)||hill?.carry&&i<2||a.walk};
const toss=a=>{const d=Math.sign(tank.x-a.x)||-1,x=a.x+(a.fx||0),y=a.y-58*a.s,X=x+d*40,n=.42;a.arm=1;pumice.push({x:x+d*18,y,vx:(X-x-d*18)/n,vy:(a.y-16-y)/n-380*n/2,t:0,n,a:0,d})};
const startle=(a,hit)=>{if(mode!=='play'||over||!a)return;const d=Math.sign(a.x-tank.x)||1;if(hit&&real>(a.cry||0)){a.cry=real+2.2;whimper(a.s,.5)}if(laden(a)){a.cw=1;return}if(a.run){if(hit&&a.run.st>2){a.run.st=2;a.run.t=0}return}
 a.frights=Math.min(4,(a.frights||0)+(hit?1:.5));let to=0;for(const e of[d,-d]){for(const w of[190,150,110,70])if([.35,.7,1].every(k=>Math.abs(ledge(a.x+e*w*k)-ledge(a.x))<9)){to=e*w;break}if(to)break}
 a.run={st:0,t:0,to,d,hit,stay:3+2.2*a.frights};a.calmAt=real+26;
 for(const o of aliens)if(o!==a&&!o.run&&!laden(o)&&Math.abs(o.x-a.x)<170&&Math.abs(o.y-a.y)<130)o.run={st:9,t:0,to:d*16,d,stay:1.6};
 if(hit&&!scareTold){scareTold=1;after2(1.4,()=>say(armed().some(w=>w.id==='chime')?'You startled it. A Chime close by will bring it back sooner':'You startled it. It will come back when it feels safe',3.5))}};
const scare=(x,y,r)=>{if(mode!=='play'||cine)return;for(const a of aliens){const X=a.x+(a.fx||0);if(Math.hypot(x-X,(y-a.y+34*a.s)*.9)<r+30*a.s)startle(a,1)}for(const u of wall?.uns||[])if(Math.hypot(x-u.x,y-u.y+50*u.s)<r+38*u.s&&real>(u.cry||0)){u.cry=real+2.5;whimper(1.4,.45)}};
const along=(a,c,n,L,w)=>{const m=MUZ(),X=a.x+(a.fx||0)-m.x,Y=a.y-34*a.s-m.y,t=X*c+Y*n;return t>0&&t<L+20&&Math.abs(X*n-Y*c)<w+26*a.s};
const stepFright=()=>{smoke=smoke.filter(q=>(q.t+=DT)<q.l);pumice=pumice.filter(p=>{p.t+=DT;p.x+=p.vx*DT;p.y+=p.vy*DT;p.vy+=380*DT;p.a+=9*DT*p.d;if(p.t<p.n)return true;
  for(let i=0;i<15;i++){const a=i*2.4,v=8+i%5*7;smoke.push({x:p.x-p.d*(8+i%5*11)+Math.cos(a)*10,y:p.y-8-(i%5)*12,vx:Math.cos(a)*v-p.d*9,vy:-5-i%4*4,r:23+i%4*7,t:-i*.018,l:2.1+i%5*.28,i,o:Math.random()*6})}for(let i=0;i<7;i++)parts.push({x:p.x,y:p.y,vx:jig(-80,80),vy:jig(-90,-10),r:jig(.8,2),l:jig(.3,.7),t:0,c:'#d9d0c2'});rockSound(0,.22,.62,p.x);noise(.34,360,.1);return false});
 if(mode!=='play'||cine){for(const a of aliens)if(a.run||a.fx){a.run=null;a.fx=a.fy=a.cw=a.ln=0}return}
 if(beam&&beam.t>0)for(const a of aliens)if(along(a,Math.cos(beam.a),Math.sin(beam.a),beam.L||0,5))startle(a,1);if(spray)for(const a of aliens)if(along(a,Math.cos(tank.a),Math.sin(tank.a),240,10))startle(a,1);
 // How far ART-0 has come in the last second and a half. Creeping up a little at a time never sets them off
 wasAt.push(tank.x);if(wasAt.length>90)wasAt.shift();const rush=tank.x-wasAt[0];
 if(act>=2&&!over&&!frozen()&&Math.abs(rush)>75&&real-scareAt>7)for(const a of aliens){const D=a.x-tank.x;if(Math.abs(D)<235&&D*rush>0&&!a.run&&real>(a.calmAt||0)){a.calmAt=real+26;if(Math.random()<(TRUST[act]||0)){scareAt=real;startle(a);break}}}
 for(const a of aliens){const q=a.run;if(!q){if(a.cw)a.cw=Math.max(0,a.cw-DT*.8);continue}if(laden(a)&&q.st<4){q.st=4;q.t=0}const was=q.t;q.t+=DT*(q.soft&&q.st===2?3:1);let fx=0,cw=0,ln=0,v=0;
  // It leans away with the stone raised, throws, and goes as the dust opens
  if(q.st===0){const w=q.hit?.3:.75;ln=-q.d*.16*Math.min(1,q.t/w*1.6)*-1;cw=.25;a.arm=Math.max(a.arm,.9);fx=a.fx||0;if(q.t>=w){toss(a);q.st=1;q.t=0}}
  else if(q.st===1){fx=a.fx||0;cw=.45;ln=q.d*.16;if(q.t>.5){q.st=2;q.t=0}}
  else if(q.st===2){fx=q.to;v=q.hit?4.6:3.8;cw=Math.abs((a.fx||0)-q.to)<2?.9:.15;if(q.t>q.stay+1){q.st=3;q.t=0}}
  else if(q.st===3){fx=q.to;v=3;cw=.9-.75*ease(clamp(q.t/.8,0,1));ln=-q.d*.12*ease(clamp((q.t-.5)/.6,0,1));if(q.t>2.2){q.st=4;q.t=0}}
  // For a while it stands a little further off than before
  else if(q.st===4){const keep=laden(a)||Math.abs(q.to)<60?0:Math.sign(q.to)*42;fx=q.t<14?keep:0;v=laden(a)?6:1.3;if(!fx&&Math.abs(a.fx||0)<1){a.run=null;a.fx=0}}
  else{fx=q.t<q.stay?q.to:0;v=1.6;cw=q.t<q.stay?.4:0;ln=q.t<q.stay?q.d*.07:0;if(q.t>q.stay&&Math.abs(a.fx||0)<1){a.run=null;a.fx=0}}
  const f=a.fx||0,m=clamp(fx-f,-v,v);a.fx=f+m;a.mv=Math.abs(m)>.3;if(a.mv)a.ph=(a.ph||0)+Math.abs(m)*.07;a.fy=a.mv?-Math.abs(Math.sin(a.ph))*(q.st===2?9:4):0;a.cw=lerp(a.cw||0,cw,.14);a.ln=lerp(a.ln||0,ln,.16)}};
const drawFright=ls=>{if(!pumice.length&&!smoke.length)return;if(pumice.length){Paint.begin(viewOf(),ls);for(const p of pumice){const c=Math.cos(p.a),n=Math.sin(p.a);Paint.stone(pebbleV[1].map(([u,v])=>({x:p.x+(u*c-v*n)*7,y:p.y+(u*n+v*c)*7})),{c:{x:p.x,y:p.y},a:p.a,r:7,round:.1,rough:1.4,seed:.3,mat:7,tint:[1.5,1.44,1.34]})}flush()}
 g.save();for(const q of smoke){const u=clamp(q.t/q.l,0,1),e=1-(1-u)**2.2,R=q.r*(.55+1.5*e),k=Math.min(1,Math.max(0,q.t)*9)*(1-u)**1.5;if(k<=0)continue;Carriage.puff(g,q.i,q.x+q.vx*e*1.9,q.y+q.vy*e*2.6,R,R*.84,q.i%3?'#cfc4b6':'#9f9390',k*.62,q.o+q.t*.12)}g.restore()};
// ---------- Borers on the ground ----------
// One that misses, glances off or comes loose when its stone breaks lies where it falls. ART-0 takes it back by driving over it. It is only steel on the ground and never stands in the way
let strays=[],strayTold=0;const stray=(x,y,vx,vy,a,spin)=>{if(mode!=='play'||hushed||act===2)return;strays.push({x,y,vx:clamp(vx,-260,260),vy:clamp(vy,-240,200),a,w:spin?jig(8,15)*(vx<0?-1:1):jig(-5,5),t:0});if(strays.length>30)strays.shift()};
const stepStrays=()=>{if(!strays.length||mode!=='play')return;strays=strays.filter(q=>{q.t+=DT;if(q.y>600||q.x<-1400)return false;const dx=tank.x-q.x,dy=tank.y-20-q.y,d=Math.hypot(dx,dy);
  if(q.t>.5&&!over&&(d<80||q.up)){q.up=(q.up||0)+DT;const k=Math.min(.5,.1+q.up*.8);q.x+=dx*k;q.y+=dy*k;q.a+=.25;if(d>24&&q.up<1)return true;stock.borer=Math.min(W.borer.max,(stock.borer||0)+1);machine('lock',.55,1.35);if(strayTold<2){strayTold=2;say('You have the Borer back',1.8)}return false}
  const y0=ledge(q.x)-gravelAt(q.x)-2,flat=x=>{const s=Math.atan2(ledge(x+8)-ledge(x-8),16);return Math.abs(s)>.7?0:s};
  if(q.rest){if(q.y>=y0-1.5){if(Math.abs(q.lie-q.a)>.01)q.a=lerp(q.a,q.lie,.3);return true}q.rest=0}
  // Dead weight. It slips off any stone to the lower side, and where two stones hold it, slides down in front of them. Only the ground stops it
  q.vy=Math.min(620,q.vy+900*DT);let X=q.x+q.vx*DT,Y=q.y+q.vy*DT;const b=q.thru?null:hitAt(X,Y+2);
  if(b){q.slip=(q.slip||0)+DT;const B=b.bounds,T=x=>topAt(b,clamp(x,B.min.x+.5,B.max.x-.5));if(q.off!==b){q.off=b;const t=T(q.x+5)-T(q.x-5);q.way=Math.abs(t)>.6?Math.sign(t):q.x<(B.min.x+B.max.x)/2?-1:1;if(q.vy>90&&!hushed)machine('tick',clamp(q.vy/700,.1,.35),1.5)}
   X=q.x+q.way*170*DT;const up=T(X)-2;q.vx=q.way*40;q.w=0;if(up>q.y-7&&(X>B.min.x&&X<B.max.x)){Y=Math.max(up,q.y-7);q.vy=60;q.a=lerp(q.a,Math.atan2(T(X+5)-T(X-5),10)+(Math.cos(q.a)<0?Math.PI:0),.25)}else Y=q.y+1;
   const c=hitAt(X,Y-1);if(q.slip>1.3||c&&c!==b||Vertices.contains(b.vertices,{x:X,y:Y-3})){q.thru=1;q.vx=0;q.vy=40}}
  q.x=X;q.y=Y;const g0=ledge(q.x)-gravelAt(q.x)-2;
  if(q.y>=g0){if(!hushed&&q.vy>50)machine('tick',clamp(q.vy/620,.15,.5),1.2);q.y=g0;q.rest=1;q.vx=q.vy=q.w=0;const s=flat(q.x);q.a=Math.atan2(Math.sin(q.a),Math.cos(q.a));q.lie=Math.abs(q.a)>Math.PI/2?Math.sign(q.a||1)*Math.PI+s:s;if(!strayTold&&Math.abs(q.x-tank.x)<700){strayTold=1;say('Drive over the Borer to take it back',3)}}
  q.a+=q.w*DT;return true})};
const drawStrays=()=>{const z=Math.max(1,.62/cam.s),put=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);Carriage.put(g,'borer');g.restore()};
 for(const b of rocks)if(b.stuck)for(const t of b.stuck){const o=outward(b,{x:t[0],y:t[1]});g.save();g.beginPath();b.vertices.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.clip();put(o.x,o.y,t[2]+b.angle);g.restore()}
 for(const q of strays){const f=q.rest?q.y+3:Math.min(ledge(q.x),q.y+60),k=q.rest?1:clamp(1-(f-q.y)/60,0,1);g.save();g.globalAlpha=.5*k;g.fillStyle='#0a060c';g.beginPath();g.ellipse(q.x+2,f,10*z,2.1*z,0,0,TAU);g.fill();g.restore();put(q.x,q.y,q.a);if(q.rest)Carriage.glow(g,q.x-Math.cos(q.a)*11*z,q.y-Math.sin(q.a)*11*z,7*z,'#ffe2b0',calm?.6:.35+.35*Math.sin(real*2.6+q.x))}};
const HARD=new Set(['borer','breaker','mine']);const stepShell=s=>{s.t+=DT;const n=8;for(let i=0;i<n;i++){const h=DT/n;if(i%3===0&&HARD.has(s.w))scare(s.x,s.y,6);if(s.into){const q=grindOn(s,h);if(q===2)return false;if(!q)continue}if(s.w==='borer'&&!s.on){s.u+=Math.hypot(s.vx,s.vy)*h;droop(s,s.u,h)}if(hill?.build&&s.w==='glue'&&gluePost(s.x,s.y))return false;if(s.w==='hush'){const b=live().find(b=>airborne(b)&&near(b,s.x,s.y)<(b===s.net?46:70));if(b){puff(s.x,s.y,b);return false}if(s.net&&rocks.includes(s.net)&&airborne(s.net)){s.to=lead(s.net,s.x,s.y);const X=s.to.x-s.x,Y=s.to.y-s.y,L=Math.hypot(X,Y)||1;s.vx=X/L*HUSHV;s.vy=Y/L*HUSHV}if((s.to.x-s.x)*s.vx+(s.to.y-s.y)*s.vy<=0){puff(s.x,s.y);return false}}if(s.w==='call'&&s.t>=s.apex){bell(392);after(.12,()=>bell(523));rings.push({x:s.x,y:s.y,t:0,l:1,r:80,c:'#9ff0c0'});const a=aliens[calls++%4];a.sing=1;if(hill?.build){const q=pointed(s.x,50);if(q){if(hill.raise&&hill.raise.st<3)say('They have their hands full. Ask again in a moment',3);else fetchStone(q.h,q.k);return false}}if(act===CHASM){askDeep(s.x);return false}after(.5,()=>{if(act===WALLS)return lob(a,s.x);const k=calls%4===3?'iron':'sand';hurl(a,s.x,ledge(s.x)>300?0:ledge(s.x)-30,k==='iron'?rr(24,31):rr(25,41),1.7,k)});return false}if(s.w==='glow'&&s.t>=s.apex){lantern(s.x,s.y);return false}if(s.apex&&s.t>=s.apex){let k=BANDS.findIndex(b=>Math.abs(b.y-s.y)<50);rings.push({x:s.x,y:s.y,t:0,l:1.1,r:90,c:k<0?'#f3e7d0':BANDS[k].c});for(const a of aliens)if(a.run&&Math.hypot(a.x-s.x,a.y-s.y)<420)a.run.soft=1;bell(k<0?170:BANDS[k].f);dust(s.x,s.y,10,10,k<0?'#f3e7d0':BANDS[k].c,90);
   if(act===2&&aliens.some(a=>Math.hypot(a.x-s.x,a.y-50-s.y)<190)){fear=Math.min(99,fear+8);say('Too close. It startled them',2)}note(k,s.x,s.y);return false}
  s.vy+=s.g*h;s.x+=s.vx*h;s.y+=s.vy*h;if(s.on&&Math.hypot(s.x-s.to.x,s.y-s.to.y)<12){const o=s.on;if(rocks.includes(o)){if(o.lump)splitLump(o);else letGo(o)}stray(s.x,s.y,jig(-40,40),-60,Math.atan2(s.vy,s.vx));return false}const b=act===WALLS&&(s.w==='call'||s.w==='chime')||s.w==='call'&&(act===CHASM||hill?.build)?null:hitAt(s.x,s.y),gnd=s.y>ledge(s.x);
  if(s.x<-1500||s.x>6000||s.y<-2500)return false;
  if(!b&&!gnd)continue;
  if(s.w==='breaker'){blast(s.x,s.y);return false}
  if(s.w==='mine'){const l=Math.hypot(s.vx,s.vy)||1,m={x:s.x,y:Math.min(s.y,ledge(s.x)-4),b:b||null,t:1.5};if(b){for(let k=0;k<70&&Vertices.contains(b.vertices,{x:m.x+s.vx/l*26,y:m.y+s.vy/l*26});k+=5){m.x+=s.vx/l*5;m.y+=s.vy/l*5}const c=Math.cos(-b.angle),n=Math.sin(-b.angle),dx=m.x-b.position.x,dy=m.y-b.position.y;m.lx=dx*c-dy*n;m.ly=dx*n+dy*c}mines.push(m);dust(s.x,s.y,10,16);machine('arm',.85)||noise(.3,500,.3);return false}
  if(s.w==='hush'){puff(s.x,Math.min(s.y,ledge(s.x)-30));return false}if(s.w==='glow')return false;if(s.w==='glue'){if(b){seal(b,s.x,s.y);for(const o of live())if(o!==b&&near(o,s.x,s.y)<20)seal(o,s.x,s.y)}return false}
  if(gnd&&s.w==='borer'){smash(s.x,s.y,1);stray(s.x,Math.min(s.y,ledge(s.x)-3),s.vx*.12,-Math.min(150,Math.abs(s.vy)*.25)-30,Math.atan2(s.vy,s.vx))}if(s.w==='chime'||gnd){dust(s.x,s.y,6);return false}
  if(s.w==='borer'&&(s.on?s.on===b:onFault(b,s.x,s.y))){b.lump?splitLump(b):letGo(b);stray(s.x,s.y,jig(-40,40),-60,Math.atan2(s.vy,s.vx));return false}
  // It cannot get into the hardest stone. It glances off the face with a ring and a few sparks, and falls
  if(stony(b)){const l=Math.hypot(s.vx,s.vy)||1;let x=s.x,y=s.y;for(let k=0;k<12&&Vertices.contains(b.vertices,{x,y});k++){x-=s.vx/l*4;y-=s.vy/l*4}let e=null,m=1e9;const V=b.vertices;for(let i=0;i<V.length;i++){const p=V[i],q=V[(i+1)%V.length],X=q.x-p.x,Y=q.y-p.y,L=Math.hypot(X,Y)||1,d=Math.abs((x-p.x)*Y-(y-p.y)*X)/L,u=((x-p.x)*X+(y-p.y)*Y)/L/L;if(u>-.1&&u<1.1&&d<m){m=d;e=[Y/L,-X/L]}}if(!e||e[0]*s.vx+e[1]*s.vy>0)e=e?[-e[0],-e[1]]:[-s.vx/l,-s.vy/l];const k=2*(s.vx*e[0]+s.vy*e[1]),X=s.vx-k*e[0],Y=s.vy-k*e[1];
   machine('lock',.9,.72);rockSound(5,.5,1.25,x);shake=Math.max(shake,3);for(let i=0;i<14&&parts.length<420;i++){const a=Math.atan2(Y,X)+jig(-.7,.7),v=jig(90,330);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:jig(.7,1.7),l:jig(.18,.5),t:0,c:i%3?'#ffc27a':'#fff1d0'})}
   stray(x,y,X*.22+e[0]*40,Y*.22+e[1]*40-50,Math.atan2(s.vy,s.vx),1);say(`The Borer glances off. That one is ${b.kind==='iron'?'ironstone':'basalt'}`,2);return false}
  bite(s,b)}
 return true};

// The laser melts every small stone it touches, and passes through to the next until something large stops it
const MELT=7000;
const stepBeam=()=>{if(!beam)return;beam.t-=DT;beam.a=tank.a;const m=MUZ(),c=Math.cos(beam.a),n=Math.sin(beam.a),seen=new Set();let L=GUN;
 if(deep&&Math.hypot(aim.x-tank.x,aim.y-tank.y-PIV)<90)for(let i=0;i<5;i++)deepBeam(aim.x,aim.y);
 const end=beam.on?Math.hypot(beam.on.x-m.x,beam.on.y-m.y)+POSTW/2:clamp(Math.hypot(aim.x-m.x,aim.y-m.y)+12,GUN+10,REACH);
 if(beam.on)trimming();else for(;L<end;L+=5){const x=m.x+c*L,y=m.y+n*L;if(y>ledge(x))break;if(deep)deepBeam(x,y);if(childB&&Vertices.contains(childB.vertices,{x,y})){hurtChild(45*DT);break}
  const b=hitAt(x,y);if(!b)continue;if(b.kind==='glass')continue;if(b.kind==='iron'||b.area>MELT&&b.kind!=='ice'&&b.kind!=='basalt'){b.heat=Math.min(.8,(b.heat||0)+DT*(seen.has(b)?0:1.2));seen.add(b);break}
  if(!seen.has(b)){seen.add(b);b.heat=(b.heat||0)+DT/(.1+b.area/MELT*(b.kind==='ice'?.13:b.kind==='basalt'?.2:.32));if(b.kind==='fire'&&b.heat>.4)ignite(b)}}
 if(!beam)return;if(beam.on)L=end;beam.L=L;const X=m.x+c*L,Y=m.y+n*L;if(Math.random()<.7)dust(X,Y,2,10,Math.random()<.5?'#ff8a3a':'#ffe0a0',150);
 for(const b of seen)if(b.heat>=1&&b.kind!=='fire'&&rocks.includes(b)){for(let i=0;i<14;i++)dust(b.position.x,b.position.y,1,Math.sqrt(b.area)*.9,['#ff6a1a','#ffb04a','#7a2a10'][i%3],60);rings.push({x:b.position.x,y:b.position.y,t:0,l:.25,r:Math.sqrt(b.area)*.8,c:'#ff8a3a'});noise(.3,1600,.2);free(b);drop(b);wake()}
 if(beam.t<=0)beam=null};
const stepMines=()=>{mines=mines.filter(m=>{m.t-=DT;if(m.b&&rocks.includes(m.b)){const c=Math.cos(m.b.angle),n=Math.sin(m.b.angle);m.x=m.b.position.x+m.lx*c-m.ly*n;m.y=m.b.position.y+m.lx*n+m.ly*c}else{m.b=null;m.v=(m.v||0)+GRAV;if(!hitAt(m.x,m.y+8))m.y=Math.min(ledge(m.x)-4,m.y+m.v);else m.v=0}
 const k=Math.floor(m.t*(m.t<.6?10:4));if(k!==m.k){m.k=k;machine('tick',.8,.97+Math.random()*.06)||tone(190,.05,.1,'triangle')}if(m.t>0)return true;blast(m.x,m.y,1.5);return false})};

// ---------- Lava ----------
// Now and then the far volcanoes throw lava this far. It splats on the rock, goes hard as basalt and welds what it touches.
// It never comes down on you, and it only falls where there is rock to play with.
let lavas=[],seenLava=0,throws=0,hotT=0;
const erupt=(k,v)=>{const loud=mode==='play'||mode==='cine';if(k==='wake'){if(loud){tone(38,4.5,.16,'sine',52);noise(3.5,90,.16)}if(mode==='play'&&!seenLava&&sayT<real){say('The horizon is glowing. A volcano is waking',3.5)}return}
 if(k==='burst'){if(loud){noise(2.6,180,.3);tone(46,2.4,.22,'triangle',30)}if(mode==='play'){shake=Math.max(shake,4);if((act===1&&turn>6||onPlain())&&!over&&real-quakeAt>300&&Math.random()<.3)later.push({t:real+5,f:()=>{if(mode==='play'&&!over&&(act===1||onPlain()))quake(.55)}})}return}
 if(mode!=='play'||over||!(act===1||onPlain()))return;throws++;if(throws>1&&throws%2||live().filter(b=>b.kind==='basalt').length>7)return;const n=act===1?2:3;for(let i=0;i<n;i++)later.push({t:real+2+i*.55+Math.random()*.3,f:()=>{if(mode==='play'&&!over)fling()}})};
const lavaSize=()=>{const q=Math.random();return q<.52?7+Math.random()*6:q<.88?14+Math.random()*10:27+Math.random()*13},
// A throw breaks up on the way. The crumbs that come with it are too small to weld to anything, and only spit where they land
 crumbsOf=q=>{for(let i=1+(Math.random()*4|0);i--;)lavas.push({...q,lump:0,crumb:1,x:q.x+(Math.random()-.5)*130,y:q.y-Math.random()*90,vx:q.vx*(.8+Math.random()*.4),r:2.5+Math.random()*4,a:Math.random()*9})};
const fling=()=>{const lo=tank.x-430,hi=tank.x+620,ok=x=>Math.abs(x-tank.x)>FIELD+110&&!aliens.some((a,i)=>[a.x,...HOPS[i]].some(h=>Math.abs(h-x)<120))&&!(act===1&&x>EXIT-90)&&!(x>RISE-60&&x<SLOPE[1]),L=live().filter(b=>!b.under&&b.position.x>lo&&b.position.x<hi&&ok(b.position.x)&&b.area>1500&&b.kind!=='basalt');let x;if(L.length&&Math.random()<.8){const b=L[Math.random()*L.length|0];x=b.position.x+(Math.random()-.5)*20}else for(let i=0;i<20&&!ok(x=lerp(lo,hi,Math.random()));i++);if(!ok(x))return;
 const d=-1,vy=560,g=260,t=1.65,y1=-120;{const q={x:x-d*170*t,y:y1-vy*t-g*t*t/2,vx:d*170,vy,g,r:lavaSize(),t:0,a:Math.random()*9};lavas.push(q);crumbsOf(q)}if(!seenLava){seenLava=1;say('Lava, coming down. It will weld itself to whatever it hits',4)}tone(900,1.6,.05,'sine',240)};
const splat=(q,b)=>{const{x,y,r}=q;if(q.crumb){if(!hushed)noise(.06+Math.random()*.06,2400+Math.random()*1600,.025);for(let i=0;i<3;i++)dust(x,y-3,1,r*2,['#ff8a3a','#5a2a20','#ffc06a'][i],70);return}const big=clamp(r/22,.35,1.9);if(q.lump){lumpAt(x,-4,q.lump);shake=8*q.lump;noise(.8*q.lump,200/q.lump,.4*q.lump);dust(x,-10,40*q.lump|0,120*q.lump,'#ff8a3a',200);wake();return}hotT=16;noise(.22+.28*big,420/Math.sqrt(big),.12+.18*big);if(big>.6)noise(.35*big,110,.3*big);shake=Math.max(shake,3*big);for(let i=0;i<8+14*big;i++)dust(x,y-4,1,r*1.6,['#ff6a1a','#ffc06a','#ff8a3a','#5a2a20'][i%4],190);rings.push({x,y,t:0,l:.5,r:r*4,c:'#ff7a2a'});
 if(frozen()&&(b?.kind==='fire'||b?.kind==='ice'))toFall(1);if(b?.kind==='fire')return ignite(b);if(b?.kind==='ice'){for(let i=0;i<4;i++)puff(x+(i-1.5)*16,y-10);free(b);drop(b);wake();say('The lava turned the Frostrock to steam',2.5);return}
 const wet=!b&&pool(x);if(wet){noise(1.4,2600,.22);dust(x,-4,26,60,'#d8d4ea',70)}
 // Lie along the face it hit
 let a=0;if(b){let m=1e9;const V=b.vertices;for(let i=0;i<V.length;i++){const p=V[i],c=V[(i+1)%V.length],ex=c.x-p.x,ey=c.y-p.y,t=clamp(((x-p.x)*ex+(y-p.y)*ey)/(ex*ex+ey*ey||1),0,1),l=Math.hypot(x-p.x-ex*t,y-p.y-ey*t);if(l<m){m=l;a=Math.atan2(ey,ex)}}if(Math.cos(a)<0)a+=Math.PI;a=Math.atan2(Math.sin(a),Math.cos(a));a=clamp(a,-.75,.75)}
 const c=Math.cos(a),n=Math.sin(a),W2=r*(wet?1.25:2.1),H2=r*(wet?1:.62),P=[];for(let i=0;i<9;i++){const t=i/9*TAU,k=.86+Math.random()*.2,u=Math.cos(t)*W2*k,v=(Math.sin(t)>0?Math.sin(t)*H2*.75:Math.sin(t)*H2)*k;P.push({x:x+u*c-v*n,y:y-(b?2:wet?0:H2*.7)+u*n+v*c})}
 const s=mk(Vertices.hull(P),{kind:'basalt',look:0});s.heat=1;s.cool=1;s.chill=clamp(20/r,.5,2.4);
 // What is painted has runs hanging from it, which the solid part does not need
 {const q=[],X=s.position.x,Y=s.position.y,put=(u,v,dy=0)=>q.push({x:x+u*c-v*n-X,y:y-(b?2:wet?0:H2*.7)+u*n+v*c+dy-Y});for(const[u,v]of[[-1.05,.2],[-.62,-.62],[.02,-.95],[.58,-.7],[1.05,.15]])put(u*W2,v*H2);if(b){const d1=r*(.5+Math.random()*1.5),d2=r*(.9+Math.random()*1.9),k=Math.random()<.5;put(W2*.72,H2*.55);put(W2*.5,H2*.5,k?d2:d1);put(W2*.26,H2*.6,0);put(-W2*.05,H2*.6,r*.25);put(-W2*.28,H2*.55,k?d1:d2);put(-W2*.5,H2*.5,0)}else{put(.6*W2,.75*H2);put(-.6*W2,.75*H2)}s.skin=q}if(act===HILL){s.warm=turn+2;return}if(!b)return;
 const near2=live().filter(o=>o!==s&&!o.under&&(o===b||o.vertices.some(p=>near(s,p.x,p.y)<5)||s.vertices.some(p=>near(o,p.x,p.y)<5)));for(const o of[s,...near2]){if(!o.bound){o.weld=1;if(!o.isStatic)Body.setStatic(o,true)}o.bound=3;o.thrown=0}s.on=b};
const stepLava=()=>{lavas=lavas.filter(q=>{q.t+=DT;q.vy+=q.g*DT;q.x+=q.vx*DT;q.y+=q.vy*DT;if(Math.random()<.5)parts.length<380&&parts.push({x:q.x,y:q.y,vx:q.vx*.2,vy:q.vy*.2,r:2+Math.random()*3,l:.5,t:0,c:'#ff7a2a'});if(q.y<-1400)return true;const b=hitAt(q.x,q.y+q.r*.5);if(b){splat(q,b);return false}const f=pool(q.x)?-4:ledge(q.x);if(q.y>=f-4){q.y=f;splat(q);return false}return q.t<6});
 for(const b of[...rocks])if(b.on&&b.bound&&!rocks.includes(b.on)){b.on=null;loosen(b,9)}};
const drawLava=()=>{if(!lavas.length)return;g.save();g.globalCompositeOperation='lighter';for(const q of lavas){const l=Math.hypot(q.vx,q.vy),c=q.vx/l,n=q.vy/l,T=q.r*7,w=g.createLinearGradient(q.x,q.y,q.x-c*T,q.y-n*T);w.addColorStop(0,'#ff8a30cc');w.addColorStop(1,'#ff3a1000');g.strokeStyle=w;g.lineWidth=q.r*1.1;g.lineCap='round';g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x-c*T,q.y-n*T);g.stroke();const k=g.createRadialGradient(q.x,q.y,0,q.x,q.y,q.r*3.4);k.addColorStop(0,'#ffb060aa');k.addColorStop(1,'#ff4a1000');disc(q.x,q.y,q.r*3.4,k)}g.restore();
 for(const q of lavas){g.save();g.translate(q.x,q.y);g.rotate(Math.atan2(q.vy,q.vx));const k=g.createRadialGradient(-q.r*.1,0,0,0,0,q.r*1.2);k.addColorStop(0,'#fff0c4');k.addColorStop(.45,'#ffae46');k.addColorStop(1,'#d8400e');g.fillStyle=k;g.beginPath();for(let i=0;i<=12;i++){const t=i/12*TAU,m=q.r*(1+.14*Math.sin(t*3+q.a+q.t*9));g.lineTo(Math.cos(t)*m*1.25,Math.sin(t)*m*.8)}g.fill();g.restore()}};

// ---------- Stone lore ----------
// What the stone people teach stays with you, in this crossing and the next
const LORE=[{id:'fault',n:'Every stone remembers where it broke',t:'A stone was once part of a greater stone, and the parting left a line in it. Strike anywhere else and it fights you. Strike on the line and it lets go.',s:'You can now see the fault in a rock when you aim at it. Point the Borer at the line until it locks on, and the rock opens along it without a tremor. Ironstone never lets go.'},
 {id:'water',n:'Water goes around, stone stays',t:'No single stone holds a river. Each one leaves a gap, and the next one answers it. The '+FOLK.many+' have the same word for a wall and for a family.',s:'The '+FOLK.many+' now have water. They will need somewhere to live beside it.'},
 {id:'level',n:'A thing stands when it wants nothing from you',t:'Lean a stone on a friend and it stands while the friend stands. Set it level and it can be left. They say this about children as well.',s:'The '+FOLK.many+' have five houses. The ground below them is not quiet.'},
 {id:'feel',n:'Not everyone listens with the same part',t:'A song goes through the air to some and through the ground to others. If a friend does not answer, find out where they are standing.',s:'The Unsung stand by the walls now and the walls stay up. Something under the chasm is still singing.'},
 {id:'star',n:'A song that nobody answers is still a song',t:'It went on for sixteen years with no one to hear it, and it was heard all that time. Sing anyway. Somebody is standing on the other end of the stone.',s:'The message left Tor in 2220. It will reach Earth in 2224.'}];
let lore=[];try{lore=JSON.parse(localStorage.art0lore||'[]')}catch{}
const knows=k=>lore.includes(k),learn=k=>{if(!knows(k))lore.push(k);try{localStorage.art0lore=JSON.stringify(lore)}catch{}const to={fault:DAM,water:HILL,level:WALLS,feel:CHASM}[k];if(to)putPlace({act:to});else if(k==='star')putPlace(null)};
const loreText=l=>`<p><b>${l.n}.</b> ${l.t}</p><p>${l.s}</p>`;
const loreBook=()=>{const from=act?closeCard:title;card('Stone lore',LORE.filter(l=>knows(l.id)).map(loreText).join(''),[['Back',from]])};
// The fault runs through the middle of a rock at an angle of its own. This returns its two ends on the surface.
const fault=b=>{const a=b.lump?b.angle:(b.seed*977%1)*Math.PI+b.angle,dx=Math.cos(a),dy=Math.sin(a),{x,y}=b.position,v=b.vertices,E=[];for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length],s=(p.x-x)*dy-(p.y-y)*dx,t=(q.x-x)*dy-(q.y-y)*dx;if(s*t<0){const k=s/(s-t);E.push({x:lerp(p.x,q.x,k),y:lerp(p.y,q.y,k)})}}return E.length>1?E:null};
const onFault=(b,x,y)=>{if(!knows('fault')&&!b.lump||b.kind==='iron')return false;const E=fault(b);if(!E)return false;const[p,q]=E,ex=q.x-p.x,ey=q.y-p.y,t=clamp(((x-p.x)*ex+(y-p.y)*ey)/(ex*ex+ey*ey||1),0,1);return Math.hypot(x-p.x-ex*t,y-p.y-ey*t)<(b.lump?25:15)};
const letGo=b=>{const[p,q]=fault(b),dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy)||1,kind=b.kind==='fire'?'sand':b.kind,v=b.velocity;free(b);for(let i=0;i<20;i++){const t=i/19;dust(lerp(p.x,q.x,t),lerp(p.y,q.y,t),1,8,'#ffe9b0',60)}const L=cut(b.vertices.map(q=>({x:q.x,y:q.y})),p,{x:dx/l,y:dy/l}),m=b.position;drop(b);
 // It opens into two along the crack. What is left too small to matter goes to sand
 for(const V of L){const A=areaOf(V);if(A<20)continue;const c=Vertices.centre(V);if(A<900){dust(c.x,c.y,clamp(A/70,4,18),Math.sqrt(A),'#c9a06c',45);continue}const h=mk(Vertices.hull(V),{look:b.look,kind}),s=Math.sign((c.x-m.x)*-dy+(c.y-m.y)*dx)||1,k=clamp(3000/A,.35,1)*1.1;Body.setVelocity(h,{x:v.x-dy/l*s*k,y:v.y+dx/l*s*k});Body.setAngularVelocity(h,s*.012)}
 trem=Math.max(0,trem-W.borer.trem);crumbles(b.area*.8,m.x,kind);noise(.3,420,.22);wake()};
// Point a Hush anywhere near a stone in the air and it takes hold of that one. The shell goes to where the stone will be, and follows it if it is knocked aside
const airborne=b=>b.thrown&&!b.down&&!b.square&&!b.hush&&!(act===WALLS&&!b.hurled),lead=(b,x,y)=>{const{x:X,y:Y}=b.position,v=b.velocity;let t=0,p={x:X,y:Y};for(let i=0;i<5;i++){p={x:X+v.x*60*t,y:Math.min(Y+v.y*60*t+GRAV*(b.ease??1)*1800*t*t,ledge(X+v.x*60*t)-40)};t=Math.hypot(p.x-x,p.y-y)/HUSHV}return p};
// A mark that has just caught flashes twice, then holds. There is no sound
const blink=t=>calm||t<.11||t>.4||t>.2&&t<.31?1:.06;
const HUSHR=130;let netAt=0,net=null,netB=null;const stepNet=()=>{const had=net?.b;net=null;if(wep!=='hush'||mode!=='play'||over||probing)return;let best=Math.max(440,160/cam.s);for(const b of live()){if(!airborne(b)||shells.some(s=>s.net===b))continue;const m=MUZ(),p=lead(b,m.x,m.y),d=Math.min(Math.hypot(aim.x-b.position.x,aim.y-b.position.y),Math.hypot(aim.x-p.x,aim.y-p.y))*(had===b?.6:1);if(d<best){best=d;net={b,x:p.x,y:p.y}}}if(net&&net.b!==netB)netAt=real;netB=net?.b||null};
// Point the Borer at a crack and it locks on. The mark slides along the crack with the aim, the shot goes exactly there, and the stone opens. Pointing away lets go.
// The Borer drills through as many as two stones on the way. It will not lock on to a crack behind more than that, or behind ironstone
let caught=0,lock=null,lockB=null,lockAt=-9;const stepLock=()=>{const had=lock;lock=null;if(wep==='borer'&&mode==='play'&&!over&&!probing&&!drone&&!hyper&&act!==2&&(knows('fault')||hill)){const R0=clamp((matchMedia('(pointer:coarse)').matches?24:14)/cam.s,12,38),m=MUZ();let best=1e9;
  for(const b of live()){if(b.kind==='iron'||b.area<900||b.slab||!b.lump&&!knows('fault'))continue;const r=had?.b===b?R0*1.5:R0;if(aim.x<b.bounds.min.x-r||aim.x>b.bounds.max.x+r||aim.y<b.bounds.min.y-r||aim.y>b.bounds.max.y+r)continue;const E=fault(b);if(!E)continue;const[p,q]=E,ex=q.x-p.x,ey=q.y-p.y,t=clamp(((aim.x-p.x)*ex+(aim.y-p.y)*ey)/(ex*ex+ey*ey||1),.06,.94),x=p.x+ex*t,y=p.y+ey*t,d=Math.hypot(aim.x-x,aim.y-y);if(d>r||d*(had?.b===b?.5:1)>=best)continue;
   const D=Math.hypot(x-m.x,y-m.y),c=(x-m.x)/D,n=(y-m.y)/D;let clear=1,cost=0;for(let u=10;u<D;u+=5){const h=hitAt(m.x+c*u,m.y+n*u);if(h===b)break;if(h)cost+=5*tough(h);if(h&&stony(h)||cost>GRIND*.85||m.y+n*u>ledge(m.x+c*u)){clear=0;break}}if(clear){best=d*(had?.b===b?.5:1);lock={b,x,y}}}}
 if(lock){if(lock.b!==lockB||real-lockAt>.5){caught=real;lockB=lock.b}lockAt=real}};
const drawFaults=()=>{if(!knows('fault')&&!hill||mode!=='play'||act===2||probing)return;for(const b of live()){if(b.kind==='iron'||b.area<900||b.slab||!b.lump&&!knows('fault'))continue;const d=near(b,aim.x,aim.y);if(d>120)continue;const E=fault(b);if(!E)continue;const[p,q]=E,k=lock?.b===b?1:(d?(1-d/120)*.3:.5);g.save();g.globalCompositeOperation='lighter';g.lineCap='round';const on=lock?.b===b,X=q.x-p.x,Y=q.y-p.y,N=Math.hypot(X,Y)||1,o=rng(b.seed*1e6|0),P=[p];for(let i=1;i<7;i++){const t=i/7,j=(o()-.5)*N*.045;P.push({x:p.x+X*t-Y/N*j,y:p.y+Y*t+X/N*j})}P.push(q);g.lineJoin='round';g.save();g.beginPath();b.vertices.forEach((e,i)=>i?g.lineTo(e.x,e.y):g.moveTo(e.x,e.y));g.clip();const wide=clamp(N/100,.5,1);
  const run=(c,w,a,u=0,v=0)=>{g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w*wide;g.beginPath();P.forEach((e,i)=>i?g.lineTo(e.x+u,e.y+v):g.moveTo(e.x+u,e.y+v));g.stroke()},A=on?1:d?k*2:.92;
  run('#ffb52e',12,A*(on?.20:.07));run('#ffc038',6,A*(on?.30:.12));g.globalCompositeOperation='source-over';run('#b8741a',3.4,A);run('#f2b233',2.5,A);run('#ffe9a0',.9,A,-.45,-.6);g.globalCompositeOperation='lighter';
  const T=calm?.5:(real*.36+b.seed*3)%1.5,z=.16,h=w=>{const l=g.createLinearGradient(p.x,p.y,q.x,q.y),S=[[T-z,0],[T,1],[T+z,0]];l.addColorStop(0,'#fff3c800');for(const[t,e]of S)if(t>0&&t<1)l.addColorStop(t,e?'#fff3c8':'#fff3c800');l.addColorStop(1,'#fff3c800');return l};
  if(T-z<1){const l=h();run(l,8,A*(on?.55:.35));run(l,2.8,A)}g.restore();g.globalCompositeOperation='lighter';g.globalAlpha=A;if(lock?.b===b){const z=1/cam.s,w=9*z;g.globalAlpha=A*blink(real-caught);g.strokeStyle='#fff6d8';g.lineWidth=2*z;for(let i=0;i<4;i++){g.beginPath();g.arc(lock.x,lock.y,w,i*TAU/4+.35,i*TAU/4+1.2);g.stroke()}}g.restore()}};

// ---------- The river ----------
// They built in squared stone. Two courses still stand at the lip of the chasm, and the rest lies where it was thrown.
const channel=()=>{const put=(x,y,r,kind)=>{const b=rock(x,y,r,kind?{kind}:{});b.fall=1;return b};
 for(const[c,K]of[[1790,['','','ice','','','','','ice']],[2160,['iron','','glass','','','iron','','','glass']],[2540,['','basalt','','ice','fire','','iron','','']]]){let i=0;for(let row=0;i<K.length;row++){const n=4-row;for(let k=0;k<Math.max(1,n)&&i<K.length;k++,i++)put(c+(k-(n-1)/2)*62+rr(-7,7),-14-row*58,rr(25,37),K[i]||0)}}
 const b=mk([[1440,0],[1444,-112],[1457,-126],[1484,-122],[1492,-50],[1491,0]].map(([x,y])=>({x,y})),{look:0});b.ruin=b.sluice=1;Body.setStatic(b,true)};
// Kept out of play until the dam holds
const shelf=on=>{for(const b of rocks)if(b.fall||b.sluice){b.scenery=on?1:0;Body.setStatic(b,on||b.sluice?true:false)}};
// ---------- The dry channel ----------
// The sluice stone shuts its head. Water let in too soon drives the loose rubble up against the next rockfall and packs it there. Let in last, it sweeps the channel clean.
let dry=null,wetted=0;
const startDry=()=>{wetted=1;dry={on:0,x:DRY[0]+6,t:0,end:0};river.done=1;river.lv=GULLY.fill;over=false;for(const b of[...rocks])if(!b.fall&&!b.sluice){b.scenery=1;Body.setStatic(b,true)}shelf(0);tank.x=1592;placeTank();hull=field=100;trem=0;drone=null;pins=pins.filter(p=>p.x>DRY[0]);wep='borer';aim={x:1790,y:-60};for(const[i,a]of aliens.entries()){a.x=2790+i*78;a.y=0;a.face='look'}phase='fall';calmT=fallT=0;shot=0;fade=1;mode='play';
 goal('Clear the three rockfalls. Leave the sluice stone until last');hudShow();say('They laid a slab over the chasm, and you drove across their dam',4);after2(4.5,()=>dry&&!dry.on&&say('The stone behind you holds the water back',3.5))};
const bedStones=()=>live().filter(b=>b.bounds.max.x>DRY[0]&&b.bounds.min.x<DRY[1]&&b.bounds.max.y>2);
const stepDry=()=>{if(!dry||mode==='card'||dry.end)return;dry.t+=DT;
 if(!dry.on){if(!live().some(b=>b.position.x<DRY[0]+30&&b.position.x>1400&&b.bounds.max.y-b.bounds.min.y>34&&b.bounds.max.y>-8)){dry.on=1;dry.early=dryLeft()>0;noise(3,420,.22);tone(70,2.5,.16,'sine',46);say(dry.early?'The water is in, and it is packing the rubble ahead of it':'The water is in',3)}return}
 const S=bedStones(),big=S.filter(b=>b.bounds.max.y-b.bounds.min.y>=36||b.isStatic||b.bound).sort((a,b)=>a.bounds.min.x-b.bounds.min.x),w=big.find(b=>b.bounds.max.x>dry.x-30),lim=w?w.bounds.min.x-2:DRY[1];
 dry.x=clamp(dry.x+(dry.x<lim?230:-90)*DT,DRY[0],Math.max(DRY[0],lim));
 for(const b of S){if(b.isStatic||b.bounds.min.x>dry.x+14)continue;const h=b.bounds.max.y-b.bounds.min.y;if(h<36){if(frozen()){b.position.x<0}Sleeping.set(b,false);Body.setVelocity(b,{x:lerp(b.velocity.x,3.1,.2),y:b.velocity.y});Body.setAngularVelocity(b,.08);if(b.position.x>DRY[1]-30){dust(b.position.x,b.position.y,4);drop(b)}}}
 // Rubble jammed against a rockfall sets hard
 if(w&&dry.x>=lim-3)for(const b of S)if(!b.bound&&!b.isStatic&&b.bounds.max.y-b.bounds.min.y<36&&w.bounds.min.x-b.bounds.max.x<16&&b.position.x<w.position.x){b.jam=(b.jam||0)+DT;if(b.jam>2.2){b.bound=1;Body.setStatic(b,true)}}
 if(Math.random()<.5)parts.length<420&&parts.push({x:dry.x-Math.random()*16,y:4,vx:30+Math.random()*50,vy:-30-Math.random()*60,r:1.5+Math.random()*2.4,l:.5,t:0,c:'#c6d0ff'});
 if(dry.x>=DRY[1]-4){dry.end=1;over=true;goal('');learn('water');for(const a of aliens){a.face='happy';a.sing=2.4}[0,1,2,3].forEach(i=>after2(i*.25,()=>strike(aliens[i],BANDS[i].f,2.5,.13)));say('The water has reached them',4);
  after2(6.5,()=>card('The water arrives',`<p>It comes down the last stretch slowly, pushing a line of dust ahead of it. The ${FOLK.many} cut this channel by hand over three hundred years and have never seen it wet. The small one is the first to put a foot in.</p>${loreText(LORE[1])}`,[['ELIZA has something to say',()=>{lastSignal();[246.9,293.7,392,587.3,698.5,392,587.3,698.5].forEach((f,i)=>after2(1.2+i*.24,()=>tone(f,1.6,.035,'sine')))}]]))}};
const dryLeft=()=>[1790,2160,2540].filter(c=>live().some(b=>Math.abs(b.position.x-c)<170&&b.bounds.max.y>2&&b.bounds.max.y-b.bounds.min.y>=36)).length;
const drawDry=()=>{if(!dry?.on)return;const x0=1446,x1=dry.x,w=x=>3+Math.sin(x*.06-real*6)*1.5+Math.sin(x*.021-real*3);g.save();const q=g.createLinearGradient(0,0,0,24);q.addColorStop(0,'#8f9cf8d0');q.addColorStop(1,'#3a3f92d8');g.fillStyle=q;g.beginPath();g.moveTo(x0,24);for(let x=x0;x<=x1;x+=9)g.lineTo(x,w(x));g.quadraticCurveTo(x1+12,8,x1+16,23);g.lineTo(x0,24);g.fill();g.globalCompositeOperation='lighter';g.strokeStyle='#cfd7ff88';g.lineWidth=1.6;g.setLineDash([26,14,8,18]);g.lineDashOffset=-real*190;g.beginPath();for(let x=x0;x<=x1;x+=9)g.lineTo(x,w(x)+1);g.stroke();g.setLineDash([]);
 if(dry.end){const k=Math.min(1,(dry.pool=(dry.pool||0)+.006));g.globalCompositeOperation='source-over';g.fillStyle='#8f9cf8d0';g.beginPath();g.ellipse(DRY[1]+k*190,0,k*200,4+Math.sin(real*3),0,0,TAU);g.fill()}g.restore()};
const ruin=()=>{const d=GULLY.d,B=(x,y,w,h,a,st)=>{const c=Math.cos(a),n=Math.sin(a),b=mk([[-w,-h],[w*.96,-h*1.03],[w,h],[-w*.98,h*.98]].map(([u,v])=>({x:x+(u*c-v*n)/2,y:y+(u*n+v*c)/2})),{look:0});b.ruin=1;if(st)Body.setStatic(b,true);return b};
 B(418,d-17,66,34,0,1);B(484,d-17,62,34,0,1);B(406,d-50,44,32,.01,1);B(570,d-20,58,34,.12);B(668,d-20,62,34,-.2);B(742,d-22,36,34,.6);B(838,d-20,56,33,.06)};
// Water leans on whatever holds it, and leans harder the deeper it stands. A wall that is thin at the foot will walk.
const LEAN=9.5e-7;const lean=()=>{river.push=new Map();for(const b of live()){if(b.bounds.max.y<=river.lv||b.bounds.min.x<GULLY.c-40)continue;let f=0;for(const p of river.left)if(p.y>river.lv&&p.y>b.bounds.min.y&&p.y<b.bounds.max.y&&p.x>b.position.x&&p.x<b.bounds.max.x+CELL*1.8)f+=CELL*(p.y-river.lv);if(f)river.push.set(b,f*LEAN)}};
const leanOn=()=>{if(!river?.push||river.done)return;for(const[b,f]of river.push)if(!b.isStatic&&rocks.includes(b)){Sleeping.set(b,false);Body.applyForce(b,b.position,{x:-f,y:0});if(!river.told&&b.velocity.x<-.35&&b.speed<3&&f>.0015){river.told=1;say('The water is pushing. Make the wall thicker at the foot, or glue it',4)}}};
// ---------- Level ground ----------
// The hill has to go into the hollow. Loose stone can be shoved in whole. What the tracks run over is ground up and carried in the hopper, which loses some of it,
// and the hopper is poured out to fill the last gaps a strip at a time.
const ST=30,ROOMS=[440,600,760,920,1080],POSTW=24,LOW=50;let hill=null;
const newHill=()=>({mast:0,hop:0,bed:[],slabs:[],build:0,houses:[],spot:null,next:5,lumpT:3,carry:null,quake:0,shook:0,end:0,ask:0});
const areaOf=v=>v.length>2?Math.abs(Vertices.area(v,true)):0;
const stationOf=x=>x>HOLE.a&&x<HOLE.b?Math.floor((x-HOLE.a)/ST):-1,NST=(HOLE.b-HOLE.a)/ST;
const seedHill=()=>{const K=['','','iron','','glass','','','ice','','','','iron','','','','fire','','','',''];let i=0;
 for(let row=0;row<4;row++){const n=7-row,y=-34-row*62;for(let k=0;k<n;k++,i++){const big=row<2&&(k+row)%3===1;const b=rock(LINE0+45+row*20+k*60+rr(-6,6),y-(big?8:0),big?rr(42,50):rr(28,37),K[i%K.length]?{kind:K[i%K.length]}:{});b.look=row%3}}};
// How much of a strip is still empty below the line
const voidAt=i=>{const x0=HOLE.a+i*ST,L=rocks.filter(b=>b.bounds.max.x>x0&&b.bounds.min.x<x0+ST&&b.bounds.max.y>0&&b.speed<1.5);let n=0;for(let x=x0+3.75;x<x0+ST;x+=7.5)for(let y=4,d=holeAt(x);y<d;y+=8)if(!L.some(b=>Vertices.contains(b.vertices,{x,y})))n++;return n*60};
// Take off everything that stands above the line, and bed what is left below it
const grind=(b,keep=.8)=>{const[A,B]=cut(b.vertices.map(q=>({x:q.x,y:q.y})),{x:0,y:0},{x:1,y:0}),hard=b.kind==='iron'||b.kind==='basalt';free(b);if(!hard)hill.hop+=areaOf(A)*keep;dust(b.position.x,Math.min(-4,b.position.y),7,24,hard?'#ffd08a':'#c9a06c',70);noise(.16,hard?1500:420,.1);drop(b);wake();
 if(areaOf(B)>160){const s=mk(Vertices.hull(B),{kind:b.kind,look:b.look});s.scenery=1;s.seed=b.seed;Body.setStatic(s,true)}};
const pave=i=>{const need=voidAt(i);if(hill.hop<need)return false;hill.hop-=need;hill.bed[i]=1;const x0=HOLE.a+i*ST;for(const b of[...rocks])if(b.bounds.max.x>x0&&b.bounds.min.x<x0+ST&&b.bounds.max.y>1){if(b.bounds.min.y<-1)grind(b);else if(b.position.x>x0&&b.position.x<x0+ST){b.scenery=1;Body.setStatic(b,true)}}
 const c=Bodies.rectangle(x0+ST/2,9,ST,18,{isStatic:true,friction:1});Composite.add(eng.world,c);dust(x0+ST/2,-2,8,ST,'#d8b483',50);noise(.25,700,.1);return true};
// Returns true when the strip ahead cannot carry the tracks yet
const edge=(x,dir)=>{const i=stationOf(x+dir*56);if(i<0||hill.bed[i])return false;const x0=HOLE.a+i*ST;for(const b of[...live()])if(b.bounds.max.x>x0-(dir<0?60:0)&&b.bounds.min.x<x0+ST+(dir>0?60:0)&&b.bounds.min.y<-2&&b.bounds.min.y>-STEP&&b.bounds.max.y>-14&&b.speed<1)grind(b);if(pave(i))return false;if(real>hill.ask){hill.ask=real+7;say(hill.hop>900?'Not enough in the hopper to reach the line here. Shove more stone in, or Call for some just ahead':'The hollow is open here. Shove stone into it, then drive over low stone to fill the hopper',4)}return true};
const proud=()=>live().filter(b=>b.bounds.min.y<-12&&b.position.x>LINE0-10&&b.position.x<LINE0+900);
const graded=()=>{let n=0;for(let i=0;i<NST;i++)n+=hill.bed[i]?1:0;return n/NST};
const hillTurn=()=>{for(const b of live())if(b.warm&&turn>=b.warm){b.warm=0;if(b.bounds.min.y<4){const N=live().filter(o=>o!==b&&!o.under&&(o.vertices.some(p=>near(b,p.x,p.y)<5)||b.vertices.some(p=>near(o,p.x,p.y)<5)));for(const o of[b,...N]){if(!o.bound){o.weld=1;if(!o.isStatic)Body.setStatic(o,true)}o.bound=3}b.on=N[0]||null}tone(900,.3,.05,'triangle',400)}
 if(hill.spot){if(--hill.spot.n<=0){const x=hill.spot.x;hill.spot=null;hill.next=turn+4;{const q={x:x+280,y:-120-560*1.65-130*1.65*1.65,vx:-170,vy:560,g:260,r:Math.max(13,lavaSize()),t:0,a:Math.random()*9};lavas.push(q);crumbsOf(q)}}}
 else if(turn>=hill.next&&hill.mast){Volcano.wake(erupt,0);hill.spot={n:3,x:clamp(tank.x+rr(230,520),LINE0,LINE0+860)};say('The ground is glowing there. Lava lands in three volleys',4)}};
// ---------- The houses ----------
const newPosts=h=>{const a=rr(92,112),d=rr(24,46);h.h=R()<.5?[a,a+d]:[a+d,a];h.glue=h.roof=0;h.hot=[0,0]};
const uneven=h=>Math.abs(h.h[0]-h.h[1]),sound=h=>uneven(h)<=10,ready=h=>!h.roof&&!h.taken&&(sound(h)||h.glue);
const postAt=(x,y)=>{for(const h of hill.houses)for(const k of[0,1])if(Math.abs(x-h.x-(k?42:-42))<POSTW/2+1&&y>-h.h[k])return{h,k};return null};
// A cut is marked before it is made. The mark goes level across the upright that is pointed at, and settles on the height of its partner when it is close.
// The beam wears the stone down to the mark from the top and never past it. From far off, or from up on a stone, it runs level enough to take both uprights at once
const TOP=k=>k?42:-42,pointed=(x,r=62)=>{let m=null,d=r;for(const h of hill.houses)if(!h.roof&&!h.taken)for(const k of[0,1]){const q=Math.abs(h.x+TOP(k)-x);if(q<d){d=q;m={h,k}}}return m};
const markAt=p=>{if(!hill?.build)return null;const q=pointed(p.x);if(!q)return null;const{h,k}=q,H=h.h[k],o=h.h[1-k];let y=-p.y;if(y>H+34)return null;y=clamp(y,LOW,H);if(o<H-3&&Math.abs(y-o)<clamp(13/cam.s,10,20))y=o;
 const m=MUZ(),x=h.x+TOP(k),flat=Math.abs((-y-m.y)/(x-m.x||1))*84<=8,both=flat&&o>y+1&&!h.glue;return{h,k,x,y,both,far:Math.abs(x-m.x)>950,cut:H-y>1||both}};
const trimming=()=>{const q=beam.on,h=q.h;let left=0,x=0,y=0,n=0;for(const k of q.both?[q.k,1-q.k]:[q.k])if(h.h[k]>q.to){h.h[k]=Math.max(q.to,h.h[k]-46*DT);h.hot[k]=.2;h.glue=0;left=1;if(Math.random()<.5)dust(h.x+TOP(k),-h.h[k],2,16,Math.random()<.5?'#ff8a3a':'#ffd9a0',90)}
 q.y=-h.h[q.k]-1;if(left&&beam.t>DT)return;beam.t=Math.min(beam.t,.12);if(left||q.done)return;q.done=1;noise(.2,900,.1);
 if(sound(h)){bell(523);say('Level. That will carry a roof',2)}else if(h.h[q.k]<h.h[1-q.k]-10&&(!hill.told||Math.min(...h.h)<LOW+12)){hill.told=1;say('Cut too far? Burst a Call over the stone, and they will bring another',5)}};
// The Cairns take a spoilt stone away and stand a new one in its place. Two of them do it, one on each side, and they wait for the beam to go out first
const fetchStone=(h,k)=>{const a=h.h[1-k];h.taken=1;h.glue=0;hill.asked=(hill.asked||0)+1;hill.raise={h,k,st:0,t:0,to:clamp(Math.round(a+rr(14,38)),98,158),from:h.h[k]};say(hill.asked%3?'They are coming with another stone':'They look at the stone, and then at you, and go to find another',3.5)};
const stepRaise=()=>{const q=hill.raise;if(!q)return;const{h,k}=q,x=h.x+TOP(k),A=aliens[2],B=aliens[3],go=(a,X)=>{const d=clamp(X-a.x,-6,6);a.x+=d;a.walk=Math.abs(d)>.5?1:0;return!a.walk},grip=(a,d)=>{const H=h.h[k],c=h.tip||0,s=a.s*.92,y=Math.min(H*.72,76*s);const X=x+Math.sin(c)*y-d*POSTW*.4,R=[null,null];R[d>0?1:0]=[(X-a.x)/s,-Math.max(4,Math.cos(c)*y)/s,1];a.reach=R};
 if(q.st===0){const a=go(A,x-40),b=go(B,x+40);if(a&&b&&!beam){q.st=1;q.t=0;noise(.2,170,.12)}return}
 q.t+=DT;if(q.st===1){const e=clamp(q.t/1,0,1);h.tip=ease(e)*1.5;h.h[k]=q.from*(1-.9*ease(clamp((e-.7)/.3,0,1)));grip(A,1);grip(B,-1);if(e>=1){dust(x+30,-6,18,70);noise(.4,260,.25);shake=3;h.h[k]=q.to;h.tip=-1.5;h.up=0;q.st=2;q.t=0}return}
 if(q.st===2){const e=clamp(q.t/1.7,0,1),w=e<.25?.08*Math.sin(e*4*Math.PI):ease((e-.25)/.75);h.tip=-1.5*(1-w);h.up=clamp(e*4,0,1);grip(A,1);grip(B,-1);if(e>=1){h.tip=0;h.up=1;dust(x,-3,14,46);noise(.35,220,.3);shake=3;A.reach=B.reach=null;h.taken=0;q.st=3;voice(330,.4,.12)}return}
 const a=go(A,A.home),b=go(B,B.home);if(a&&b){A.walk=B.walk=0;hill.raise=null}};
const gluePost=(x,y)=>{const q=Math.abs(x-aim.x)<40&&postAt(x,y);if(!q)return false;const h=q.h;if(!h.roof&&!h.glue&&!sound(h)){if(uneven(h)>24){if(real>hill.ask){hill.ask=real+3;say('Too great a step for glue. Trim the taller one first',3)}}else{h.glue=1;say('Glued. It will hold a roof, as long as nothing shakes it',3);tone(300,.3,.07,'sine',420)}}return true};
const lumpAt=(x,y,z=1)=>{const f=Math.random()<.5?-1:1,w=.55+z*.45,j=k=>(Math.random()-.5)*k,b=mk(Vertices.hull([[-66,8],[-60,-16],[-22,-25],[30,-24],[62,-12],[68,8],[58,23],[-56,23]].map(([u,v])=>({x:x+f*(u+j(13))*w,y:y-24*z+(v>20?23:v+j(8))*z}))),{kind:'basalt',look:0});b.heat=1;b.cool=1;b.lump=1;b.chill=1/z;return b};
const splitLump=b=>{const{x,y}=b.position,a=b.angle,c=Math.cos(a),n=Math.sin(a);drop(b);for(const k of[-1,1]){const s=mk([[-63,-9],[-20,-10],[62,-9],[63,9],[-62,9]].map(([u,v])=>({x:x+u*c-(v+k*11)*n,y:y+u*n+(v+k*11)*c})),{kind:'basalt',look:0});s.slab=1}dust(x,y,26,90,'#8a8494',60);tone(1040,.7,.1,'triangle',1040);tone(1560,.5,.06,'sine');say('It opens along the fault into two flat slabs',2.5);wake()};
const toBuild=()=>{hill.build=1;tankB.collisionFilter.mask=0;hill.spot=null;phase='shoot';shot=0;trem=0;hull=field=100;for(const b of[...rocks])if(!b.scenery&&b.position.x>LINE0-60)drop(b);hill.houses=ROOMS.map(x=>{const h={x};newPosts(h);return h});wep='melter';aim={x:900,y:-100};setProbe(false);
 for(const a of aliens){a.face='happy';a.sing=1.6}[0,1,2,3].forEach(i=>after2(i*.2,()=>strike(aliens[i],BANDS[i].f,1.6,.13)));hudShow();
 card('Level ground',`<p>It is flat from end to end. The ${FOLK.many} walk up and down on it for some time. Then they bring out the stones they have been saving, two for each house.</p><p>A house is a slab across two uprights. The uprights have to match to within 10, so trim them with the Melter. Point at a stone to mark the cut, and the beam will wear it down to the mark. Fire again to stop it early. From far off, or from up on a stone, the beam runs level and can trim both together. Glue will hold a small step.</p><p>If a stone is cut too far, burst a Call over it and they will bring another.</p><p>The mountain will send the slabs. Basalt splits flat when the Borer strikes it along its fault.</p>`,[['Begin building',()=>goal('Trim each pair of uprights until they match')]])};
const carryOn=()=>{const q=hill.carry,A=aliens[0],B=aliens[1],go=(a,x)=>{const d=clamp(x-a.x,-4,4);a.x+=d;a.y=-Math.abs(Math.sin(a.x*.05))*9;return Math.abs(d)<.5};
 if(!q){go(A,A.home);go(B,B.home);const h=hill.houses.find(ready),s=h&&live().filter(b=>b.slab&&!b.under&&b.speed<.4&&(b.heat||0)<.3)[0];if(s){h.taken=1;hill.carry={h,s,x:s.position.x,y:s.position.y,k:0,t:0};s.scenery=1;Body.setStatic(s,true);Composite.remove(eng.world,s);voice(330,.4,.12)}return}
 const top=-(q.h.h[0]+q.h.h[1])/2-10;if(q.k===0){const a=go(A,q.x-52),b=go(B,q.x+52);if(a&&b){q.k=1;tone(180,.3,.08,'triangle',240)}}
 else if(q.k===1){q.y=lerp(q.y,-112,.05);if(q.y<-96){const d=clamp(q.h.x-q.x,-2.6,2.6);q.x+=d;go(A,q.x-52);go(B,q.x+52);if(Math.abs(d)<.5){q.k=2;q.t=0}}}
 else{q.t+=DT;q.y=lerp(q.y,top,.08);if(q.t>.9){const h=q.h;h.roof=1;h.taken=0;const i=rocks.indexOf(q.s);if(i>=0)rocks.splice(i,1);hill.carry=null;dust(h.x,top,14,110);noise(.3,240,.3);shake=3;bell(h.glue?330:440);const n=hill.houses.filter(h=>h.roof).length;say(n<5?`${['','One house','Two houses','Three houses','Four houses'][n]}. ${h.glue?'The glue is holding it':'It stands by itself'}`:'Five houses',3)}}
 if(hill.carry){const a=q.k===2?lerp(0,Math.atan2(-(q.h.h[1]-q.h.h[0]),84),Math.min(1,q.t*2)):0;Body.setPosition(q.s,{x:q.x,y:q.y});Body.setAngle(q.s,a)}};
// The basalt always comes down where it can be seen, whatever the shape of the window, clear of ART-0 and clear of the houses if there is room
const inView=(x,m=84)=>Math.abs(x-cam.x)*cam.s<VW/2-m*cam.s;
const landing=B=>{const ok=[];for(let x=-340;x<=1250;x+=15)if(inView(x)&&Math.abs(x-tank.x)>165&&!B.some(b=>(b.lump||b.slab)&&Math.abs(b.position.x-x)<140))ok.push(x);const free=ok.filter(x=>x<305||x>1215),L=free.length?free:ok;return L.length?L[Math.random()*L.length|0]:null};
const fallDown=h=>{const y=-(h.h[0]+h.h[1])/2-10;dust(h.x,-50,40,110);noise(.9,200,.5);shake=10;const s=mk([[-63,-9],[-20,-10],[62,-9],[63,9],[-62,9]].map(([u,v])=>({x:h.x+u,y:y+v})),{kind:'basalt',look:0});s.slab=1;newPosts(h)};
const hillEnd=()=>{hill.end=1;over=true;goal('');learn('level');for(const a of aliens){a.face='happy';a.want=1}say('Night is coming, and they are going in',4);
 hill.houses.forEach((h,i)=>after2(4+i*1.1,()=>{h.lit=1;bell([262,330,392,523,659][i])}));[261.6,329.6,392,523.3,659.3,392,523.3,659.3].forEach((f,i)=>after2(10.5+i*.24,()=>tone(f,1.8,.04,'sine')));
 after2(15,()=>card('Five doorways',`<p>The light in the doorways is the colour they turn when they sing. Something else is singing too, eight notes from under the floor, and the houses ring with it.</p>${loreText(LORE[2])}`,[['Wait for morning',()=>beginAt(WALLS)()]]))};
const stepHill=()=>{if(act!==HILL||!hill||mode==='card')return;if(hill.end){if((H0.sun?.[1]??0)>-.22)skyAt+=DT*26;hill.night=Math.min(1,(hill.night||0)+DT*.16);return}if(mode!=='play'||over)return;
 if(!hill.mast&&tank.x>130){hill.mast=real;tone(220,3.5,.05,'sine',330);tone(1320,.3,.06);say('The mast is up. Warm rock stands above the line, and the cool hollow lies below it',5);goal('Shove the hill into the hollow until the ground lies on the line')}
 if(!hill.build){if(hill.mast&&graded()>=1&&!proud().length&&phase==='shoot'){hill.mast=1;after2(.1,()=>0);toBuild()}else if(graded()>=1&&!hill.last){hill.last=1;goal('The hollow is full. Clear what still stands above the line')}return}
 carryOn();stepRaise();const H=hill.houses;for(const h of H)for(const k of[0,1])h.hot[k]=Math.max(0,h.hot[k]-DT*.25);
 if(hill.quake){hill.quake+=DT;shake=Math.max(shake,hill.quake<12?9:0);if(Math.random()<.3)dust(LINE0+Math.random()*900,-2,1,20);const g=H.find(h=>h.roof&&h.glue);if(g&&hill.quake>3&&hill.quake>(hill.felt||3)){hill.felt=hill.quake+1.4;fallDown(g)}if(hill.quake>12){hill.quake=0;hill.shook=1;const n=H.filter(h=>!h.roof).length;if(n){say(n===1?'One house is down. It can be built again':`${n} houses are down. They can be built again`,4);goal('Build again, and this time make the uprights match')}}return}
 if(H.every(h=>h.roof)){if(hill.shook)return hillEnd();if(!hill.warn){hill.warn=real+5;for(const a of aliens)a.face='scared';say('They have stopped singing. The ground is about to shift',4);tone(31,4,.2,'sine',44);goal('Only what truly stands will be left standing')}else if(real>hill.warn){hill.quake=.01;noise(12,110,.4)}return}
 // Keep enough basalt coming
 const B=live(),have=B.filter(b=>b.slab).length+B.filter(b=>b.lump).length*2+(hill.carry?1:0)+lavas.filter(q=>q.lump).length*2;if(have<H.filter(h=>!h.roof).length){hill.lumpT-=DT;if(hill.lumpT<0){hill.lumpT=5;const x=landing(B);if(x!==null){Volcano.wake(erupt,0);const z=.78+Math.random()**1.6*.56,q={lump:z,x:x+280,y:-120-560*1.65-130*1.65*1.65,vx:-170,vy:560,g:260,r:34*z,t:0,a:Math.random()*9};lavas.push(q);crumbsOf(q)}}}};
const hillGround=ls=>{const{a,b,d}=HOLE,G={c:{x:0,y:0},r:26,rough:2.5,mat:1},P=[];for(let x=a;x<=b;x+=20)P.push({x,y:holeAt(x)});Paint.begin(viewOf(),ls);Paint.stone(box(a-20,3,b+20,d+130),{...G,tint:[.30,.27,.36],mat:0,c:{x:980,y:60},r:120,rough:3});
 for(let i=0;i<NST;i++)if(hill?.bed[i]){let j=i;while(hill.bed[j+1])j++;const x0=a+i*ST,x1=a+(j+1)*ST;Paint.stone([{x:x0,y:0},{x:x1,y:0},{x:x1,y:d+110},{x:x0,y:d+110}],{...G,tint:[1.12,.98,.84],mat:0,c:{x:900,y:40},r:60,rough:1.2,seed:.6});i=j}
 flush();Paint.begin(viewOf(),ls);Paint.stone([{x:-4200,y:0},...P,{x:7000,y:0},{x:7000,y:900},{x:-4200,y:900}],G);for(const q of SCREE)if(q.c.x<LINE0-60||q.c.x>LINE0+930)Paint.stone(q.v,q);flush()};
const drawHill=ls=>{if(!hill)return;g.save();const F=(w,z)=>`${w} ${z/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;
 if(hill.build){Paint.begin(viewOf(),ls);for(const h of hill.houses){const dark={c:{x:h.x,y:-50},r:40,rough:1.2,round:.06,mat:0,seed:h.x%7/7};for(const k of[0,1]){const x=h.x+(k?42:-42),q=hill.raise?.h===h&&hill.raise.k===k&&hill.raise.st<3,a=q?h.tip||0:0,H=h.h[k]*(q?h.up??1:1),T=(u,v)=>({x:x+u*Math.cos(a)-v*Math.sin(a),y:v*Math.cos(a)+u*Math.sin(a)-Math.abs(Math.sin(a))*POSTW/2});if(H<4)continue;Paint.stone([T(-POSTW/2-2,1),T(-POSTW/2,-H),T(POSTW/2,-H),T(POSTW/2+2,1)],{...dark,c:{x,y:-H/2},r:20,tint:[1.22,1.14,1.02],glow:h.hot[k]>.02?[1,.34,.07,h.hot[k]*6]:0})}if(h.roof){const L=-h.h[0],Q=-h.h[1],e=(Q-L)/84*20;Paint.stone([{x:h.x-66,y:L-e-19},{x:h.x+66,y:Q+e-20},{x:h.x+67,y:Q+e},{x:h.x-65,y:L-e}],{...dark,c:{x:h.x,y:(L+Q)/2-10},r:34,mat:KINDS.basalt.mat,tint:[1,1,1]})}}flush();
  for(const h of hill.houses){if(h.glue)for(const k of[0,1])Carriage.resin(g,h.x+(k?42:-42),-h.h[k]-1,6.5,0,k,0,1.8);if(h.lit){h.on=Math.min(1,(h.on||0)+.02);g.globalCompositeOperation='lighter';const q=g.createRadialGradient(h.x,-34,4,h.x,-34,120);q.addColorStop(0,`rgba(150,245,200,${.2*h.on})`);q.addColorStop(1,'rgba(150,245,200,0)');disc(h.x,-34,120,q);{const q=g.createRadialGradient(h.x,-12,4,h.x,-26,78);q.addColorStop(0,`rgba(168,232,200,${.5*h.on})`);q.addColorStop(.5,`rgba(96,170,140,${.3*h.on})`);q.addColorStop(1,'rgba(40,80,70,0)');g.fillStyle=q}g.fillRect(h.x-29,-Math.min(...h.h)+1,58,Math.min(...h.h)-1);g.globalCompositeOperation='source-over'}
   else if(!h.roof&&!h.taken){g.textAlign='center';g.font=F(600,12);g.fillStyle=sound(h)?'#9ff0c0':'#ffe0ac';for(const k of[0,1])g.fillText(Math.round(h.h[k]),h.x+(k?42:-42),-h.h[k]-9/cam.s)}}
  for(const b of live())if(b.lump&&!inView(b.position.x,0)){const k=b.position.x<cam.x?-1:1,x=cam.x+k*(VW/2-20)/cam.s,z=1/cam.s;g.fillStyle='#ffb340';g.beginPath();g.moveTo(x+k*9*z,-30);g.lineTo(x-k*5*z,-30-9*z);g.lineTo(x-k*5*z,-30+9*z);g.fill();g.font=F(600,12);g.textAlign=k<0?'left':'right';g.fillText('Basalt',x-k*10*z,-30+4*z)}
  const q=wep==='melter'&&!beam&&mode==='play'&&!over&&!probing?markAt(aim):null;if(q&&q.cut&&!q.far){const z=1/cam.s,ok=q.both||Math.abs(q.h.h[1-q.k]-q.y)<=10,c=ok?'#9ff0c0':'#ffc27a';for(const k of q.both?[0,1]:[q.k]){const x=q.h.x+TOP(k),H=q.h.h[k];g.fillStyle='#ff6a2a55';g.fillRect(x-POSTW/2-1,-H,POSTW+2,H-q.y);g.fillStyle=c;g.fillRect(x-POSTW/2-7*z,-q.y-1*z,POSTW+14*z,2*z)}
   g.fillStyle=c;g.textAlign=q.k?'left':'right';g.font=F(700,13);g.fillText(Math.round(q.y),q.h.x+TOP(q.k)+(q.k?1:-1)*(POSTW/2+11*z),-q.y+4.5*z)}}
 else{const L0=LINE0,L1=LINE0+900,k=hill.mast?Math.min(1,(real-hill.mast)/2.5):0;
  if(k){g.globalCompositeOperation='lighter';for(const b of proud()){if(b.position.x>L0+900*k)continue;g.fillStyle='#ff7a2a22';g.beginPath();b.vertices.forEach((q,i)=>i?g.lineTo(q.x,Math.min(0,q.y)):g.moveTo(q.x,Math.min(0,q.y)));g.fill()}for(let i=0;i<NST;i++)if(!hill.bed[i]&&HOLE.a+i*ST<L0+900*k){const x=HOLE.a+i*ST;g.fillStyle='#4f86ff2e';g.beginPath();g.moveTo(x,1);g.lineTo(x+ST-1.5,1);for(let u=ST-1.5;u>=0;u-=5.7)g.lineTo(x+u,Math.max(1,holeAt(x+u)));g.fill()}
   g.lineCap='butt';for(const[c,w,d]of[['#ff3a2a1c',7,[]],['#ff4a3a66',2.2,[47,2,83,3,21,1]],['#ffb09acc',.8,[90,5,31,2,140,7]]]){g.strokeStyle=c;g.lineWidth=w/cam.s;g.setLineDash(d);g.beginPath();g.moveTo(L0,-1);g.lineTo(L0+900*k,-1);g.stroke()}g.setLineDash([]);g.globalCompositeOperation='source-over';
   for(const x of[L0-8,...(k>=1?[L1+8]:[])]){Carriage.stake(g,x,0,real);Carriage.bulb(g,x,-2,2.4,1,'#ff9a78')}}
  if(hill.spot){const q=g.createRadialGradient(hill.spot.x,0,2,hill.spot.x,0,70);q.addColorStop(0,`rgba(255,110,40,${.6+.25*Math.sin(real*5)})`);q.addColorStop(1,'rgba(255,80,20,0)');g.globalCompositeOperation='lighter';disc(hill.spot.x,0,70,q);g.globalCompositeOperation='source-over';g.fillStyle='#ffe0ac';g.textAlign='center';g.font=F(700,16);g.fillText(hill.spot.n,hill.spot.x,-22/cam.s)}}
 g.restore()};

// ---------- Walls that sing ----------
// For this they bring squared stone, which stays where it is put
const lob=(a,x)=>{const w=rr(56,78),h=rr(42,54);if(live().some(o=>!o.thrown&&o.bounds.max.x>x-w*.3&&o.bounds.min.x<x+w*.3&&o.bounds.min.y<-230))return say('The pile is too high there. Burst the Call a little to one side',3);const X=a.x,Y=a.y-95*a.s,n=102,q=()=>rr(-3,3),b=mk([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>({x:X+u+q(),y:Y+v+q()})),{look:R()*3|0,b:{frictionAir:0}}),ty=live().reduce((m,o)=>o!==b&&!o.thrown&&o.bounds.max.x>x-w*.3&&o.bounds.min.x<x+w*.3?Math.min(m,topAt(o,clamp(x,o.bounds.min.x+2,o.bounds.max.x-2))):m,ledge(x))-h/2-16;b.thrown=1;b.square=1;b.tx=x;b.collisionFilter.mask=0;Body.setInertia(b,b.inertia*6);Body.setVelocity(b,{x:(x-X)/n,y:(ty-Y)/n-GRAV*n/2});a.arm=1;return fly(b)};
// The Unsung cannot hear. They feel a song through their feet, when it comes through stone touching stone. Ironstone stops it.
// The line starts at a singing wall. A song will jump a crack no wider than JOIN.
const JOIN=14,BEDS=[{a:690,b:900,y:0,at:850},{a:1290,b:1410,y:0,at:1372},{a:1540,b:1700,y:-90,at:1640}],HOMES5=[-150,-262,-374];let wall=null;
const newWall=()=>({st:0,src:null,lit:[],hop:[],gap:null,ok:[0,0,0],held:0,n:0,rest:0,lost:0,empt:[],uns:BEDS.map((b,i)=>({x:i?b.at:1020,y:b.y,s:[1.62,1.5,1.72][i],key:61+i*7.3,to:i?b.at:1020,calm:0,ph:0})),ph:null,ans:[],quiet:0,end:0});
const seedWall=()=>{const stack=(x,L,o)=>{let y=0;return L.map((r,i)=>{const b=rock(x+(i%2?3:-3),y-r*.8,r,{});y-=r*1.5;b.look=i%3;Object.assign(b,o);b.scenery=1;Body.setStatic(b,true);return b})};
 wall.src=[...stack(150,[30,26,21],{src:1}),...stack(200,[29,24,18],{src:1})];wall.empt=[800,1440,1492].map(x=>({x,on:0,R:stack(x,[24,20,15],{empty:1})}));
 for(const[x,r,k]of[[300,32],[365,27,'iron'],[478,34],[560,27],[634,29]])rock(x,-r,r,k?{kind:k}:{});
 for(let row=0;row<2;row++)for(let k=0;k<5-row;k++){const x=(row?1010:1046)+k*(row?56:43)+rr(-3,3);rock(x,hollowAt(x)-32-(row?34:0),rr(row?26:22,row?30:25),{kind:'ice'})};for(let k=0;k<5;k++)rock(1000+k*54,-34,rr(24,31),{})};
const ringy=b=>b.kind!=='iron'&&!b.blobs&&!b.empty&&(b.src||b.speed<.6),boxOf=p=>[{x:p.a,y:p.y},{x:p.b,y:p.y},{x:p.b,y:p.y+26},{x:p.a,y:p.y+26}];
const apart=(a,b)=>{const A=a.bounds,B=b.bounds;if(A.min.x-B.max.x>60||B.min.x-A.max.x>60||A.min.y-B.max.y>60||B.min.y-A.max.y>60)return 99;let m=99;for(const p of a.vertices)m=Math.min(m,near(b,p.x,p.y));for(const p of b.vertices)m=Math.min(m,near(a,p.x,p.y));return m};
const trace=()=>{const beds=BEDS.map((p,i)=>{const v=boxOf(p);return{bed:i+1,vertices:v,bounds:{min:{x:p.a,y:p.y},max:{x:p.b,y:p.y+26}},position:{x:(p.a+p.b)/2,y:p.y+6}}}),N=[...rocks.filter(b=>ringy(b)&&!b.thrown&&b.position.x>100&&b.position.x<1760),...beds];
 const go=ice=>{const S=new Map(),Q=N.filter(b=>b.src);Q.forEach(b=>S.set(b,null));while(Q.length){const a=Q.shift();for(const b of N)if(!S.has(b)&&(ice||b.kind!=='ice')&&apart(a,b)<=JOIN){S.set(b,a);Q.push(b)}}return S};
 const S=go(true),D=go(false);wall.ok=beds.map(b=>D.has(b)?2:S.has(b)?1:0);wall.hop=[...S].filter(([b,a])=>a).map(([b,a])=>({a:a.bed?{x:clamp(b.position.x,BEDS[a.bed-1].a,BEDS[a.bed-1].b),y:a.position.y}:a.position,b:b.bed?{x:clamp(a.position.x,BEDS[b.bed-1].a,BEDS[b.bed-1].b),y:b.position.y}:b.position,ice:b.kind==='ice'||a.kind==='ice'}));wall.lit=[...S.keys()].filter(b=>!b.bed);
 // A stone that rings takes hold of its neighbours and stays put, until ironstone or a blast knocks it loose
 for(const b of rocks)if(b.grip&&!D.has(b)){letLoose(b);b.calm=0;if(phase==='shoot')toFall(0)}
 for(const b of D.keys())if(!b.bed&&!b.src&&!b.isStatic&&(b.calm=b.speed<.12?(b.calm||0)+1:0)>1){Body.setStatic(b,true);b.grip=1;if(real>(wall.ping||0)){wall.ping=real+.12;tone([294,330,392,440,523,587][wall.lit.length%6],.5,.05,'sine')}}
 // The first gap, between the furthest ringing stone and whatever comes next
 wall.gap=null;const k=Math.min(2,Math.max(0,wall.st-1)),F=wall.ok[k]===1?D:S,L=(wall.ok[k]===2?[]:[...F.keys()]).filter(b=>b.bounds.min.y>-170).sort((a,b)=>b.bounds.max.x-a.bounds.max.x).slice(0,1);if(wall.ok[k]===2)return;let m=1e9;for(const a of L)for(const b of N)if(!F.has(b)&&(F===S||b.kind!=='ice')&&b.bounds.max.x>a.bounds.max.x+6&&b.bounds.max.y>-150){const x=Math.max(0,b.bounds.min.x-a.bounds.max.x),y=Math.max(0,a.bounds.min.y-b.bounds.max.y,b.bounds.min.y-a.bounds.max.y),d=Math.hypot(x,y);if(d<m){m=d;wall.gap={x0:a.bed?BEDS[a.bed-1].b:a.bounds.max.x,y0:a.bed?BEDS[a.bed-1].y:a.position.y,x1:b.bounds.min.x,y1:b.bed?BEDS[b.bed-1].y+4:b.position.y}}}};
const letLoose=b=>{if(!b.grip)return;b.grip=0;Body.setStatic(b,false);wake()};
// When one of them can feel the song, everything that carries it locks where it is
const lockLine=()=>{trace();for(const b of wall.lit)if(!b.src&&b.kind!=='ice'){if(!b.isStatic)Body.setStatic(b,true);b.grip=1}};
const ringEmpty=x=>{const e=wall.empt.find(e=>!e.on&&Math.abs(e.x-x)<170);if(!e)return false;const u=wall.uns[wall.st===0?0:Math.min(2,wall.st-1)];if(u.calm||u.busy)return false;e.on=real;u.busy=1;u.to=e.x+44;u.e=e;wall.rest=0;[147,220,294].forEach((f,i)=>after2(.2+i*.25,()=>voice(f,2.5,.1)));say('The empty wall is ringing. It has felt that',3.5);return true};
const knockDown=e=>{for(const b of e.R){b.scenery=0;b.empty=0;b.thrown=0;if(rocks.includes(b)){dust(b.position.x,b.position.y,12,30);drop(b)}}noise(1.1,160,.5);shake=12;e.gone=1};
const wallTurn=()=>{if(!wall.st||wall.st>3)return;for(const b of[...rocks])if(b.kind==='ice'&&wall.st>=2){b.thaw=(b.thaw||0)+.03;if(b.thaw>=1)melted(b)}
 const u=wall.uns[wall.st-1];if(u.calm||u.busy)return;wall.rest++;if(wall.rest%11===0&&wall.rest<36){const lo=[230,920,1420][wall.st-1],hi=[680,1270,1530][wall.st-1],x=rr(lo,hi);u.arm=1;say('It is about to throw ironstone. Point a Hush near it and fire',3);after2(1.2,()=>{if(act!==WALLS||over||mode!=='play')return;if(phase!=='fall')toFall(shot);const b=hurl({x:u.x,y:u.y-60,s:1.6},x,-30,rr(24,31),1.9,'iron');b.hurled=1})}
 if(wall.rest===32)say('It is growing restless. Burst a Chime by an empty wall to draw it off',4);if(wall.rest>=40){wall.rest=0;u.busy=2;u.to=HOMES5[wall.lost]+40;say('It has gone for one of the houses',3)}};
const melted=b=>{dust(b.position.x,b.position.y,16,Math.sqrt(b.area),'#cfe6ff',60);noise(.5,1800,.1);free(b);drop(b);wake();if(phase==='shoot')toFall(0)};
const mirror=()=>{const u=((real+20)%64)/26;return wall?.st===2&&u<1?u:-1};
const wallNote=(k,x,y)=>{if(wall.st<4){ringEmpty(x);return}if(!wall.ph||wall.end)return;if(k<0){say('That burst fell between the notes',2);return}const i=wall.ans.length;if(wall.ph[i]!==k){wall.ans=[];say('They lose the thread of it, and begin again',3);after2(1.5,singFive);return}wall.ans.push(k);for(const u of wall.uns)u.hum=1;if(wall.ans.length===wall.ph.length)wallEnd()};
const singFive=()=>{if(!wall||wall.end)return;wall.ans=[];wall.show=real;wall.ph.forEach((k,i)=>after2(i*.7,()=>{if(!wall)return;const a=aliens[i%5];a.sing=1;a.c=BANDS[k].c;strike(a,BANDS[k].f,.9,.2)}))};
const wallEnd=()=>{wall.end=1;over=true;goal('');learn('feel');say('They answer. It is one note, and it is lower than any of them has ever sung',5);for(let i=0;i<3;i++)after2(.8+i*.9,()=>{wall.uns[i].hum=4;voice(73.4,5,.14);tone(36.7,5,.12,'sine');shake=4});for(const a of aliens){a.face='happy';a.sing=1.5}
 after2(8,()=>{for(const u of wall.uns)u.turn=1;say('Then they turn round, all three, towards the chasm',4);[261.6,329.6,440,659.3,880,440,659.3,880].forEach((f,i)=>after2(.6+i*.24,()=>tone(f,1.8,.04,'sine')))});
 after2(14,()=>card('The deaf ones',`<p>Nobody was hurt, and nobody had ever been angry. They had been standing beside walls for a hundred years, trying to feel what was in them.</p>${loreText(LORE[3])}`,[OPEN6?['Follow them to the chasm',()=>{deepAt=0;beginAt(CHASM)()}]:['Listen to them',playSong]]))};
const STAGE=['','Lay stone from the singing wall to the Unsung','Carry the line across the frozen hollow','Carry the line up to the shelf'];
const stepWall=()=>{if(act!==WALLS||!wall||mode==='card')return;for(const u of wall.uns){u.hum=Math.max(0,(u.hum||0)-DT);u.arm=Math.max(0,(u.arm||0)-DT);const d=clamp(u.to-u.x,-(u.busy===2?5:2.1),u.busy===2?5:2.1);u.x+=d;u.going=Math.abs(d)>.05;if(u.going)u.ph+=Math.abs(d)*.03;
  if(!u.going&&u.busy===1&&u.e){if(!u.wait){u.wait=real+1.2;u.arm=1.2}else if(real>u.wait){knockDown(u.e);u.e=null;u.wait=0;const i=wall.uns.indexOf(u);u.stay=real+(wall.st?14:3)}}
  if(!u.going&&u.busy===1&&!u.e&&real>u.stay){u.busy=0;u.to=BEDS[wall.uns.indexOf(u)].at;if(!wall.st){wall.st=1;goal(STAGE[1]);say('It is standing on bare rock that would ring. Call for stone, and build outwards from the singing wall',5)}}
  if(!u.going&&u.busy===2){if(!u.wait){u.wait=real+1;u.arm=1}else if(real>u.wait){u.wait=0;wall.lost++;dust(HOMES5[wall.lost-1],-50,50,110);noise(1.2,160,.5);shake=14;u.busy=0;u.to=BEDS[wall.uns.indexOf(u)].at;if(wall.lost>=3){over=true;after2(1.5,()=>fail(WALLS))}else say(wall.lost===1?'One house is down. Two are left':'Two houses are down. One is left',4)}}}
 if(mode!=='play'||over)return;if(wall.st<4&&wall.n++%20===0)trace();
 for(const q of live())if(q.hurled&&q.speed>1.5)for(const b of live())if(b.grip&&apart(q,b)<7){letLoose(b);q.hurled=0;tone(700,.3,.08,'triangle',300)}
 for(const b of live())if(b.square&&b.thrown&&b.position.x>=b.tx-Math.abs(b.velocity.x)*.6){b.thrown=0;b.collisionFilter.mask=-1;b.frictionAir=.02;Body.setVelocity(b,{x:0,y:1.5});Body.setAngularVelocity(b,0)}
 const M=mirror();if(M>=0){if(!wall.mir){wall.mir=1;tone(587,4,.03,'sine');say('The Mirror is overhead. Point at the frost and it will send you sunlight',4)}for(const b of[...rocks])if(b.kind==='ice'&&Math.abs(b.position.x-aim.x)<60){b.thaw=(b.thaw||0)+DT*.3;if(Math.random()<.1)dust(b.position.x,b.position.y-10,1,20,'#e8f4ff',40);if(b.thaw>=1)melted(b)}}else wall.mir=0;
 if(wall.st>0&&wall.st<4){const k=wall.st-1,u=wall.uns[k];if(wall.ok[k]===1&&!wall.told){wall.told=1;say('It rings through the frost, but frost does not last. The stones have to meet',4)}
  if(wall.ok[k]===2&&!u.busy&&phase==='shoot'){wall.held+=DT;if(wall.held>.7){wall.held=0;wall.rest=0;lockLine();u.calm=1;u.hum=3;voice(73.4,3,.13);after2(1,()=>[147,220,294].forEach((f,i)=>after2(i*.3,()=>voice(f,2,.08))));say(['It has stopped. It can feel them','That makes two','All three'][k],4);if(k<2){wall.st++;goal(STAGE[wall.st])}else wall.st=3.5}}else wall.held=0;
  if(wall.st===3.5){const bad=wall.ok.findIndex(v=>v<2);if(bad>=0){if(real>(wall.ask||0)){wall.ask=real+9;goal('The line has broken further back. Mend it');say('The line has broken further back',3)}}else{wall.st=4;wall.ph=[];while(wall.ph.length<5){const k=Math.random()*4|0;if(k!==wall.ph[wall.ph.length-1])wall.ph.push(k)}wep='chime';aim={x:tank.x+130,y:-275};hudShow();goal('Hold the song. Burst a Chime at each height in turn');say('The Cairns sing five notes into the stone'.replace('Cairns',FOLK.many),4);after2(2.5,singFive)}}}};
const wallGround=ls=>{const G={c:{x:0,y:0},r:26,rough:2.5,mat:1},P=[];for(let x=HOLLOW.a;x<=HOLLOW.b;x+=20)P.push({x,y:hollowAt(x)});Paint.begin(viewOf(),ls);Paint.stone(box(HOLLOW.a-20,3,HOLLOW.b+20,230),{...G,tint:[.30,.27,.36],mat:0,c:{x:1110,y:60},r:120,rough:3});flush();Paint.begin(viewOf(),ls);
 Paint.stone([{x:1536,y:10},{x:1540,y:-88},{x:1700,y:-92},{x:2400,y:-90},{x:5000,y:-90},{x:5000,y:40},{x:1536,y:40}],{...G,tint:[.86,.62,.54],mat:0,c:{x:1900,y:-40},r:60,rough:3,seed:.37});Paint.stone([{x:-4200,y:0},...P,{x:7000,y:0},{x:7000,y:900},{x:-4200,y:900}],G);
 for(const q of SCREE)if(q.c.x<120||q.c.x>BEDS[1].b+10&&q.c.x<1500)Paint.stone(q.v,q);for(const p of BEDS)Paint.stone([{x:p.a,y:p.y+1},{x:p.a+8,y:p.y-4},{x:p.b-8,y:p.y-4},{x:p.b,y:p.y+1},{x:p.b-4,y:p.y+17},{x:p.a+5,y:p.y+17}],{c:{x:(p.a+p.b)/2,y:p.y+6},r:26,rough:1,round:.1,mat:2,seed:p.a%7/7,tint:[1.25,1.2,1.3]});
 for(const[i,x]of HOMES5.entries())if(i>=(wall?.lost||0)){for(const k of[-42,42])Paint.stone([{x:x+k-14,y:1},{x:x+k-12,y:-86},{x:x+k+12,y:-86},{x:x+k+14,y:1}],{c:{x:x+k,y:-43},r:20,rough:1.2,round:.06,mat:0,seed:.3+i*.2,tint:[1.22,1.14,1.02]});Paint.stone([{x:x-66,y:-105},{x:x+66,y:-106},{x:x+67,y:-87},{x:x-65,y:-86}],{c:{x,y:-96},r:34,rough:1.2,round:.06,mat:KINDS.basalt.mat,seed:.7,tint:[1,1,1]})}flush()};
const drawUnsung=()=>{if(!wall)return;for(const[i,u]of wall.uns.entries()){if(i&&i>wall.st-1&&wall.st<3.5)continue;u.dk=lerp(u.dk??.62,u.calm?.12:.55,.01);drawStones({going:u.going},u.x,u.y+(u.going?-Math.abs(Math.sin(u.ph*3))*4:0),u.s,1,'#ff9a6a',Math.min(1,u.hum||0),[{o:u.key/3},{o:0},{o:0}],0,0,u.arm>0?.8:0,u.hum>0?'sing':'look',{dark:u.dk,iron:1,gaze:u.turn?[1,0]:[clamp((tank.x-u.x)/260,-1,1),0]})}};
const drawWall=()=>{if(!wall)return;g.save();g.globalCompositeOperation='lighter';const glow=(x,y,r,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00');g.globalAlpha=a;disc(x,y,r,q)};
 for(const e of wall.empt)if(e.on&&!e.gone)glow(e.x,-34,90,'#9ff0c0',.5+.2*Math.sin(real*6));const beat=(real*.9)%1;for(const b of wall.lit)glow(b.position.x,b.position.y,Math.sqrt(b.area)*.8+6,b.kind==='ice'?'#8fd0ff':'#9ff0c0',b.src?.34:.2);
 g.lineCap='round';for(const h of wall.hop){const x=lerp(h.a.x,h.b.x,beat),y=lerp(h.a.y,h.b.y,beat);g.globalAlpha=.3;g.strokeStyle=h.ice?'#8fd0ff':'#9ff0c0';g.lineWidth=2;g.beginPath();g.moveTo(h.a.x,h.a.y);g.lineTo(h.b.x,h.b.y);g.stroke();glow((h.a.x+h.b.x)/2,(h.a.y+h.b.y)/2,13,'#e8fff2',.55);glow(x,y,9,'#ffffff',.8)}
 for(const[i,p]of BEDS.entries())if(wall.ok[i]===2){g.globalAlpha=.25;g.fillStyle='#9ff0c0';g.fillRect(p.a,p.y-5,p.b-p.a,20)}g.globalCompositeOperation='source-over';g.globalAlpha=1;
 if(wall.gap&&wall.st>0&&wall.st<4){const q=wall.gap,k=4/cam.s;g.strokeStyle='#ffb340';g.lineWidth=2.5/cam.s;g.setLineDash([7,6]);g.beginPath();g.moveTo(q.x0,q.y0);g.lineTo(q.x1,q.y1);g.stroke();g.setLineDash([]);disc(q.x0,q.y0,k,'#ffb340');disc(q.x1,q.y1,k,'#ffb340')}
 const M=mirror();if(M>=0&&!over){const x=aim.x,a=Math.min(1,M*8,(1-M)*8),f=hollowAt(x);g.globalCompositeOperation='lighter';g.globalAlpha=a;const q=g.createLinearGradient(x-60,0,x+60,0);q.addColorStop(0,'#ffe9b000');q.addColorStop(.3,'#ffe9b03c');q.addColorStop(.7,'#ffe9b03c');q.addColorStop(1,'#ffe9b000');g.fillStyle=q;g.beginPath();g.moveTo(x-46+120,-900);g.lineTo(x+46+120,-900);g.lineTo(x+60,f);g.lineTo(x-60,f);g.fill();g.globalCompositeOperation='source-over';g.globalAlpha=1}
 if(wall.st===4){for(const[i,b]of BANDS.entries()){g.globalAlpha=.12;g.fillStyle=b.c;g.fillRect(-1200,b.y-46,4200,92);g.globalAlpha=1;g.font=`600 ${14/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='left';g.fillStyle=b.c;g.fillText(b.n,Math.max(tank.x-150,cam.x-VW/2/cam.s+14/cam.s),b.y+5/cam.s)}const n=wall.show?Math.floor((real-wall.show)/.7):-1;if(wall.ph)wall.ph.forEach((k,i)=>{const x=tank.x+190+i*46;if(i<wall.ans.length||i===n){g.globalAlpha=i===n?1:.9;disc(x,BANDS[k].y,i===n?17:11,BANDS[k].c)}});g.globalAlpha=1}
 g.restore()};

// ---------- One more star ----------
// The chasm goes down in terraces to the wreck and up again on the far side. Every step is too tall for the tracks, so rock has to be brought down to make a slope.
const TERR=[[-900,400,0],[400,800,110],[800,1500,220],[1500,1850,110],[1850,2200,0],[2200,2800,-110]],RIM=3200,SATS=[{n:'Relay',k:0},{n:'Ear',k:1},{n:'Mirror',k:2}],STAR={x:3560,y:-445};
const CLAMPS=[[1108,128],[1176,92],[1246,122],[1208,168]];let deep=null,deepAt=0;
const newDeep=()=>({st:0,cut:CLAMPS.map(()=>0),n:0,tick:0,sat:0,t:0,got:[],lock:0,sent:0,ask:0});
// Loose rock hangs over the foot of every step
const hang=(x,y,kind)=>{for(let i=0;i<4;i++)for(let j=0;j<2;j++){const X=x-42+j*84+rr(-3,3),Y=y-235-i*80;if(live().some(b=>Math.abs(b.position.x-X)<78&&Math.abs(b.position.y-Y)<76))continue;const b=mk(Vertices.hull([[-41,-38],[0,-40+rr(-2,2)],[41,-37],[40,38],[-38+rr(0,8),38]].map(([a,c])=>({x:X+a,y:Y+c}))),{look:(i+j)%3,...(kind&&i===0?{kind}:{})});b.bound=3;b.weld=1;b.hung=1;Body.setStatic(b,true)}};
const seedDeep=()=>{hang(492,110);hang(892,220);hang(1408,220);hang(1758,110);hang(2108,0);
 for(const[x,h]of[[600,112],[668,126],[736,106]]){const v=[[-13,0],[-11,-h],[9,-h-4],[14,0]].map(([a,c])=>({x:x+a,y:110+c})),b=mk(v,{kind:'glass'});b.pane=1}
 for(const[x,r]of[[1010,30],[1064,26],[1036,24]])rock(x,x===1036?150:220-r,r,{kind:'fire'})};
const stepDown=x=>support(x);
// Nobody is left at the foot of a step with nothing to climb. A Call brings fresh rock to hang over it. If that goes wrong as well, a second Call has whatever is in the way hauled up and two squared stones let down as a stair
const STEPS=[1500,1850,2200],RISER=[[-122,37],[-41,74]];
const askDeep=x=>{const F=STEPS.filter(f=>f>tank.x+20||f>tank.x-60&&ledge(tank.x)>ledge(f+5)+20),f=F[0];if(f===undefined||deep.st<2){say(deep.st<2?'They hear you. The way out is past the wreck, once the clamps are cut':'They hear you, but there is nothing left to climb here',3.5);return}
 deep.calls??={};const n=deep.calls[f]=(deep.calls[f]||0)+1;if(n%2){for(const b of[...rocks])if(b.hung&&b.isStatic&&Math.abs(b.position.x-f+92)<120)drop(b);hang(f-92,ledge(f-92));noise(.8,160,.25);say('They roll fresh rock to the edge for you. If that goes wrong too, Call again',5)}else{deep.stair={f,t:-1,b:null};say(tank.x>f-262?'They want to set stones there. Back away from the step':'They are letting two stones down to you',4)}};
const stepStair=()=>{const q=deep.stair;if(!q)return;const y0=ledge(q.f-50);if(q.t<0){if(tank.x>q.f-262||flying())return;q.t=0;for(const b of[...rocks])if(b.position.x>q.f-215&&b.position.x<q.f+70&&b.position.y<y0+20){dust(b.position.x,b.position.y,5,Math.sqrt(b.area));drop(b)}
  q.b=RISER.map(([u,h],i)=>{const b=mk([[-41,0],[-40,-h+2],[-36,-h],[37,-h],[41,-h+3],[41,0]].map(([a,c])=>({x:q.f+u+a,y:y0+c})),{look:i});b.bound=9;b.weld=1;b.hung=1;b.home=b.position.y;Body.setStatic(b,true);Body.setPosition(b,{x:b.position.x,y:b.home-620});return b});landPlay('winch',.7);return}
 const was=q.t;q.t+=DT;q.b.forEach((b,i)=>{const e=clamp((q.t-i*.5)/2.1,0,1);Body.setPosition(b,{x:b.position.x,y:b.home-620*(1-ease(e))});if(e>=1&&!b.set){b.set=1;shake=5;dust(b.position.x,y0-3,16,80);rockSound(3,.6,.9,b.position.x)}});if(q.t>2.9){for(const b of q.b)b.hung=0;deep.stair=null;say('Drive up when you are ready',3);wake()}};
// The cable takes the weight on the way down, so it will lower you over a short drop
const DROP=94;const deepGo=(x,dir,push)=>{if(deep.st>=3)return dir>0?x>RIM+50?1:0:x<RIM-120?1:0;if(dir<0&&x<-200||dir>0&&deep.st<2&&x>1400||x>2640)return 1;const base=dir>0?tank.f:tank.b,e=x+dir*62,tell=t=>{if(real>deep.ask){deep.ask=real+6;say(t,3.5)}return 1};
 if(support(x+dir*60)<tank.y-78)return tell('That one is too tall for the tracks. Break it down');if(ledge(e)<base-78&&support(x+dir*50)>ledge(e)+78){deep.steep=real;deep.foot=x+dir*92}if(deep.steep===real){deep.steeps=(deep.steeps||0)+1;return tell(deep.steeps%40>20||deep.st===2&&deep.asked!==1&&(deep.asked=1)?'Too steep. Bring down the rock that hangs above and climb on it. If it goes wrong, Call for more':'Too steep. Back away, bring down the rock that hangs above, then climb on it')}
 if(support(x+dir*50)>tank.y+DROP&&support(x+dir*72)>tank.y+DROP&&support(x)>ledge(x)-9&&!deep.warn){deep.warn=real;return tell('A long drop. Rock brought down over the edge would make a slope. Push on, and the cable will have to catch you')}if(deep.warn&&real-deep.warn<1.4)return 1;return push||(tank.tilt*dir<-.12?2:0)};
// A finger is blunter than a mouse, so the latches are easier to catch on a touch screen
// Anything inside a latch's ring counts as a hit, however large the ring is drawn. Where two rings meet, the nearer latch takes it. A wider ring holds more of the beam, so each part of it cuts less
const deepBeam=(x,y)=>{if(deep.st>1)return;const R=Wreck.ringR(1/cam.s)+2+1/cam.s,near=CLAMPS.map(([X,Y],i)=>deep.cut[i]>=1?1e9:Math.hypot(x-X,y-Y)),n0=near.indexOf(Math.min(...near));CLAMPS.forEach(([X,Y],i)=>{if(i!==n0||near[i]>R)return;deep.cut[i]+=DT*1.1*15/R;if(Math.random()<.4)dust(X,Y,2,8,'#ffd08a',160);if(deep.cut[i]>=1){machine('latch',1)||tone(84,.6,.35,'sine',38);const n=deep.cut.filter(v=>v>=1).length;if(n<4)return say(['','Three clamps left','Two clamps left','One clamp left'][n],2);
  deep.st=2;deepAt=1;hull=Math.min(100,hull+40);goal('');after2(4.2,()=>{if(deep?.st!==2)return;say('The tune has stopped. Nothing on the moon makes a sound',4)});after2(9,()=>{if(deep?.st!==2)return;goal('Climb out. The far side is not so steep');say('You have the transmitter. Sixteen years is long enough to wait for an answer',4.5)})}})};
const toRim=()=>{landPlay('winch',.8);deep.st=3;deepAt=2;fade=1;tank.x=RIM-60;tank.y=tank.f=tank.b=tank.tilt=0;shells=[];placeTank();for(const b of[...rocks])drop(b);skyAt=313-real;wep='chime';aim={x:RIM+150,y:-170};hull=field=100;trem=0;phase='shoot';goal('Catch the Relay. Burst a Chime beside it as it crosses the mark');say('They haul you up. The mast is already standing, and the sun has gone behind Gabbro',5);deep.t=-3;hudShow()};
const satAt=()=>{const s=SATS[deep.sat];if(!s||deep.t<0)return null;const u=deep.t/8.5;return{x:lerp(RIM-430,RIM+720,u),y:BANDS[s.k].y-Math.sin(u*Math.PI)*12,s}};
const deepNote=(k,x,y)=>{if(deep.st!==3)return;const q=satAt();if(!q)return;if(Math.hypot(x-q.x,(y-q.y)*1.1)<78){deep.got.push(deep.sat);voice(BANDS[q.s.k].f,2.6,.16);bell(BANDS[q.s.k].f);rings.push({x:q.x,y:q.y,t:0,l:1.2,r:110,c:BANDS[q.s.k].c});deep.sat++;deep.t=-2.5;if(deep.sat<3){goal(`Catch the ${SATS[deep.sat].n}. Burst a Chime beside it as it crosses the mark`);say(`The ${q.s.n} has it`,2.5)}else{deep.st=3.5;goal('Point the dish at the yellow star in Cassiopeia, and hold it there');say('All three are holding. Now the long way home',4)}}else if(Math.abs(y-q.y)>50)say(`The ${q.s.n} crosses at the height marked ${BANDS[q.s.k].n}`,3)};
const TUNE=[261.6,329.6,392,523.3,659.3,392,523.3,659.3];
const stepDeep=()=>{if(act!==CHASM||!deep||mode==='card')return;
 // The wreck has been playing the first bar to itself for sixteen years
 if(deep.st<2){deep.tick+=DT;if(deep.tick>.25){deep.tick=0;const near1=clamp(1-Math.abs(tank.x-1170)/1500,.08,1);tone(TUNE[deep.n++%8],.16,.028*near1,'square')}}
 if(mode!=='play'||over)return;
 // A fall is caught by the cable, which jars
 if(deep.st<3){const y=tank.y;deep.hi=Math.min(deep.hi??y,y);if(y-deep.hi>DROP&&Math.abs(y-(deep.ly??y))<.4){hurt(9,-1);say('The cable catches you with a jerk',2);deep.hi=y;deep.warn=0;shake=8;landPlay('jerk')||rockSound(5,.5,1,tank.x)}else if(Math.abs(y-(deep.ly??y))<.05){deep.hi=y}deep.ly=y}
 // When the rock over a step is used up, those on the rim send more down
 if(deep.st<3&&deep.steep&&phase==='shoot'&&real-deep.steep>1.5&&real-deep.steep<60){const x=TERR.map(q=>q[0]).filter(v=>Math.abs(v-deep.foot)<110)[0];if(x&&live().filter(b=>b.hung&&b.isStatic&&Math.abs(b.position.x-x)<190).length<3){deep.steep=0;hang(x-92,ledge(x-92));say('They roll more rock to the edge for you',3);noise(.8,160,.25)}}
 if(deep.st===0&&tank.x>1000){deep.st=1;deepAt=Math.max(deepAt,.5);hudShow();freshen('melter');goal('Cut the four clamps that hold the transmitter with the Melter');say('The Wedge. It is standing on its point, and it is still running its memory test',5)}
 stepStair();if(deep.st===2&&tank.x>2420&&phase!=='hang'&&!flying())toRim();
 if(deep.st===3){deep.t+=DT;if(deep.t>8.5)deep.t=-1.5}
 if(deep.st===3.5){const d=Math.hypot(aim.x-STAR.x,aim.y-STAR.y)<46;deep.lock=clamp(deep.lock+(d?DT/1.6:-DT),0,1);if(d&&Math.random()<.2)tone(1320+deep.lock*600,.05,.03);if(deep.lock>=1){deep.st=4;deep.sent=real;over=true;goal('');learn('star');voice(523,3,.12);say('It is on its way. Four years to get there, and four more to hear back',5);for(const a of aliens){a.face='happy';a.sing=2}
  after2(7,()=>card('One more star',`<p class="tele">TO ANYONE WHO IS LISTENING. WE FOUND SOMEBODY. THEY WERE FRIGHTENED AND SO WERE WE. THEY SING. THIS IS WHAT THEY SOUND LIKE</p><p>The ${FOLK.many} know the tune already. It has been coming up through the floor for as long as the small one has been alive.</p>${loreText(LORE[4])}`,[['Let them sing',playSong],['Title screen',title]]))}}};
const CAVE=(()=>{const o=rng(21),L=[];for(const[a,b,y]of TERR)for(let x=a-20;x<b+20;x+=70+o()*50){const w=60+o()*50,h=60+o()*80,top=y-560,p=[];for(let k=0;k<8;k++){const t=k/8*TAU,m=.85+o()*.3;p.push({x:x+Math.cos(t)*w*m,y:top+Math.sin(t)*h*m})}L.push({v:p,c:{x,y:top},r:w*.8,round:.12,rough:3,seed:o(),tint:[.46,.42,.5]})}return L})();
const deepGround=ls=>{if(deep?.st>=3){const G={c:{x:0,y:0},r:26,rough:2.5,mat:1};Paint.begin(viewOf(),ls);Paint.stone([{x:1000,y:0},{x:7000,y:0},{x:7000,y:900},{x:1000,y:900}],G);for(const q of SCREE)Paint.stone(q.v.map(v=>({x:v.x+2400,y:v.y})),{...q,c:{x:q.c.x+2400,y:q.c.y}});return flush()}
 g.save();g.fillStyle='#0b0810';g.fillRect(-3000,-2600,9000,4600);g.restore();Paint.begin(viewOf(),ls);for(let i=0;i<9;i++)Paint.stone(box(-700+i*420,-560+(i%3)*50,-260+i*420,430),{c:{x:-480+i*420,y:-90},r:190,rough:4,round:.06,seed:i*.13+.1,mat:0,tint:[.22,.19,.26]});for(const b of CAVE)Paint.stone(b.v,b);flush();Paint.begin(viewOf(),ls);
 const P=[{x:-3000,y:0}];for(const[a,b,y]of TERR){if(a>-900)P.push({x:a,y});P.push({x:b,y})}P.push({x:5000,y:-110},{x:5000,y:1200},{x:-3000,y:1200});Paint.stone(P,{c:{x:0,y:0},r:26,rough:2.5,mat:1,tint:[.9,.86,.95]});for(const q of SCREE)if(q.c.x>-300&&q.c.x<2600&&TERR.some(([a,b])=>q.c.x>a+40&&q.c.x<b-40)){const y=ledge(q.c.x);Paint.stone(q.v.map(v=>({x:v.x,y:v.y+y})),{...q,c:{x:q.c.x,y:q.c.y+y}})}flush()};
const drawWedge=()=>Wreck.draw(g,{t:real,st:deep.st,cut:deep.cut,n:deep.n,lamp:[tank.x+50,tank.y-36]});
const drawDeep=()=>{if(!deep)return;if(deep.st<3)return drawWedge();g.save();const X=RIM+120;
 const t=deep.st>=3.5?Math.atan2((deep.st===4?STAR.y:aim.y)+156,(deep.st===4?STAR.x:aim.x)-X):-1.1;Wreck.mast(g,{x:X,ang:t,t:real,on:Math.sin(real*4)>0});
 for(const i of deep.got){const s=SATS[i],x=RIM+230+i*120,y=BANDS[s.k].y-60;g.globalAlpha=.5;g.strokeStyle=BANDS[s.k].c;g.lineWidth=1.2;g.setLineDash([3,7]);g.beginPath();g.moveTo(X,-156);g.lineTo(x,y);g.stroke();g.setLineDash([]);g.globalAlpha=1;Carriage.sat(g,i,x,y,34,real);g.font=`500 ${12/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='center';g.fillStyle=BANDS[s.k].c;g.fillText(s.n,x,y-10/cam.s)}
 if(deep.st===3){const q=satAt(),s=SATS[deep.sat],b=BANDS[s.k];g.globalAlpha=.10;g.fillStyle=b.c;g.fillRect(RIM-900,b.y-46,2600,92);g.globalAlpha=.8;g.strokeStyle=b.c;g.lineWidth=2;g.setLineDash([5,5]);g.beginPath();g.arc(RIM+190,b.y,40,0,TAU);g.stroke();g.setLineDash([]);g.globalAlpha=1;if(q){Carriage.sat(g,deep.sat,q.x,q.y,46,real);g.font=`600 ${13/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='center';g.fillStyle=b.c;g.fillText(q.s.n,q.x,q.y-14/cam.s)}}
 if(deep.st>=3.5){const C=[[-96,26],[-52,-22],[-6,14],[42,-26],[84,18]];g.globalAlpha=.35;g.strokeStyle='#cfd8ff';g.lineWidth=1;g.beginPath();C.forEach(([x,y],i)=>i?g.lineTo(STAR.x+x,STAR.y+y-34):g.moveTo(STAR.x+x,STAR.y+y-34));g.stroke();g.globalAlpha=1;for(const[x,y]of C)disc(STAR.x+x,STAR.y+y-34,2.2,'#dfe6ff');const k=3.4+Math.sin(real*3)*.6;g.globalCompositeOperation='lighter';const q=g.createRadialGradient(STAR.x,STAR.y,0,STAR.x,STAR.y,26);q.addColorStop(0,'#ffe9a8cc');q.addColorStop(1,'#ffe9a800');disc(STAR.x,STAR.y,26,q);g.globalCompositeOperation='source-over';disc(STAR.x,STAR.y,k,'#fff3c4');g.strokeStyle='#ffe0ac';g.lineWidth=2.5;g.beginPath();g.arc(STAR.x,STAR.y,34,-Math.PI/2,-Math.PI/2+TAU*deep.lock);g.stroke();
  if(deep.st===4){const u=(real-deep.sent);g.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const v=((u*.35+i/7)%1),x=lerp(X,STAR.x,v),y=lerp(-156,STAR.y,v);g.globalAlpha=.7*(1-v*.6);disc(x,y,3.5*(1-v*.6),'#fff0c4')}g.globalAlpha=.2;g.strokeStyle='#fff0c4';g.lineWidth=2;g.beginPath();g.moveTo(X,-156);g.lineTo(STAR.x,STAR.y);g.stroke()}}
 g.restore()};
const drawRim=()=>{if(act!==CHASM||!deep||deep.st<3)return;[[RIM-250,1.5,61],[RIM-380,1.62,68.3],[RIM-500,1.72,75.6]].forEach(([x,s,k],i)=>drawStones(0,x,0,s,1,'#ff9a6a',deep.st===4?.8:0,[{o:k/3},{o:0},{o:0}],0,0,0,deep.st===4?'sing':'look',{dark:.1,iron:1}))};

// Now and then the ground shifts. The far volcanoes give warning of it. Resin cracks, and whatever only seemed to stand comes down.
let quakeAt=-1e9;const quake=k=>{quakeAt=real;say('The ground is about to shift',3.2);tone(31,3.4,.2,'sine',44);noise(3,70,.2);
 later.push({t:real+3.2,f:()=>{if(mode!=='play'||over||hyper)return;shake=15*k;noise(3.2,120,.4);if(phase!=='hang')toFall(0);stats.quakes=(stats.quakes||0)+1;for(const b of[...live()])if(b.bound&&!b.weld&&act===DAM)loosen(b,1);
  for(let i=0;i<9;i++)later.push({t:real+i*.26,f:()=>{if(mode!=='play')return;shake=Math.max(shake,11*k);const d=i%2?1:-1;for(const b of live())if(b.bounds.max.y>-900)kick(b,d*rr(.5,1.7)*k,-rr(0,.8)*k)}})}})};
// The gully is a grid of small cells. Rock and glue close them, and gaps too narrow to matter count as closed.
// The water stands as high as the lowest way over or through the dam, which is found by always following the easiest opening.
const CELL=11;let river=null;
const newRiver=()=>({lv:GULLY.d-7,out:GULLY.d-7,path:[],left:[],n:0,won:0,still:0});
const flow=()=>{const{a,c,b,d}=GULLY,NX=Math.ceil((b-c)/CELL),y0=-66,NY=Math.ceil((d-y0)/CELL),S=new Uint8Array(NX*NY),L=live().filter(o=>o.bounds.max.x>c-8&&o.bounds.min.x<b&&o.speed<1.2);
 for(const o of L){const B=o.bounds,i0=Math.max(0,((B.min.x-8-c)/CELL)|0),i1=Math.min(NX-1,((B.max.x+8-c)/CELL)|0),j0=Math.max(0,((B.min.y-8-y0)/CELL)|0),j1=Math.min(NY-1,((B.max.y+8-y0)/CELL)|0);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=j*NX+i;if(!S[k]&&near(o,c+(i+.5)*CELL,y0+(j+.5)*CELL)<6.5)S[k]=1}
  if(o.blobs){const cs=Math.cos(o.angle),sn=Math.sin(o.angle);for(const q of o.blobs){const x=o.position.x+q.x*cs-q.y*sn,y=o.position.y+q.x*sn+q.y*cs,R=q.r+13;for(let j=Math.max(0,((y-R-y0)/CELL)|0);j<=Math.min(NY-1,((y+R-y0)/CELL)|0);j++)for(let i=Math.max(0,((x-R-c)/CELL)|0);i<=Math.min(NX-1,((x+R-c)/CELL)|0);i++)if(Math.hypot(c+(i+.5)*CELL-x,y0+(j+.5)*CELL-y)<R)S[j*NX+i]=1}}}
 // Widest-first search from the foot of the far bank to the chasm. Lower rows are tried first.
 const from=new Int32Array(NX*NY).fill(-2),B=Array.from({length:NY},()=>[]);let top=NY-1,end=-1;for(let j=NY-1;j>=0;j--)if(!S[j*NX+NX-1]){B[j].push(j*NX+NX-1);from[j*NX+NX-1]=-1;top=j;break}
 let row=top,hi=top;while(row>=0&&end<0){const q=B[row].pop();if(q===undefined){row--;continue}hi=Math.min(hi,row);const i=q%NX,j=q/NX|0;if(i===0){end=q;break}for(const[u,v]of[[-1,0],[0,1],[0,-1],[1,0]]){const X=i+u,Y=j+v;if(X<0||X>=NX||Y<0||Y>=NY)continue;const k=Y*NX+X;if(S[k]||from[k]!==-2)continue;from[k]=q;B[Math.min(Y,row)].push(k)}}
 const p=[];for(let q=end;q>=0;q=from[q])p.push({x:c+(q%NX+.5)*CELL,y:y0+((q/NX|0)+.5)*CELL});
 river.out=end<0?y0:Math.min(d-7,y0+(hi+.5)*CELL);river.path=p;
 // How far left the standing water reaches in each row
 const wet=new Uint8Array(NX*NY),Q=[],lim=Math.max(0,Math.floor((river.lv-y0)/CELL),end<0?0:hi+1);for(let j=NY-1;j>=lim;j--)if(!S[j*NX+NX-1]){wet[j*NX+NX-1]=1;Q.push(j*NX+NX-1)}while(Q.length){const q=Q.pop(),i=q%NX,j=q/NX|0;for(const[u,v]of[[-1,0],[0,1],[0,-1],[1,0]]){const X=i+u,Y=j+v,k=Y*NX+X;if(X<0||X>=NX||Y<lim||Y>=NY||S[k]||wet[k])continue;wet[k]=1;Q.push(k)}}
 river.left=[];for(let j=lim;j<NY;j++){let i=NX-1;for(let k=0;k<NX;k++)if(wet[j*NX+k]){i=k;break}river.left.push({x:c+i*CELL-5,y:y0+j*CELL})}};
const stepRiver=()=>{if(act!==DAM||!river||mode==='card')return;if(dry)return stepDry();if(river.n++%15===0){flow();lean()}const t=Math.max(river.out,GULLY.fill-8);river.lv+=clamp(t-river.lv,-.22,.9);if(Math.random()<.3)parts.length<420&&parts.push({x:GULLY.b-14+Math.random()*10,y:river.lv,vx:-Math.random()*50,vy:-40-Math.random()*50,r:1.5+Math.random()*2,l:.5,t:0,c:'#b9c8ff'});
 if(mode!=='play'||over)return;
 // One earthquake comes when the wall is a little over half way up. After that they are rare.
 if(phase==='shoot'&&!over){if(!river.shook&&river.lv<GULLY.d-82){river.shook=1;Volcano.wake(erupt,0);quake(1)}else if(river.shook&&real-quakeAt>330&&Math.random()<.0002)quake(1)}
 // When the water arrives the wall has to hold it for a while before it counts
 if(river.lv>GULLY.fill+3){river.won=river.test=0;return}if(!river.test&&phase==='shoot'&&real-quakeAt>7){river.test=1;say('The water is there. Now the wall has to hold',3);toFall(0);return}
 if(river.test&&phase==='shoot')river.won+=DT;if(river.won>.6){over=true;goal('');river.done=1;startPlace({wetted:1});for(const a of aliens){a.face='happy';a.sing=2}[0,1,2,3].forEach(i=>after2(i*.25,()=>strike(aliens[i],BANDS[i].f,2.5,.13)));say('The wall holds. The water is at the head of the channel',4);after2(5,()=>card('The dam holds',`<p>The river has climbed to the mouth of the channel, and it goes no further. A standing stone shuts it. Beyond that the channel has lain open for sixteen years, and the cliffs have been falling into it.</p><p>There are three rockfalls between here and the ridge.</p>`,[['Drive across',startDry]]))}};
// What ELIZA has kept back since the landing
// ---------- The drone ----------
// It rides behind the turret and flies for half a minute on a charge. Behind a ridge the picture breaks up, unless the Relay is overhead to pass it on.
const CHARGE=30,SIGHTS=[{x:320,y:60,n:'The chasm',t:'The river is going down there. The edge is scorched'},{x:690,y:110,n:'The gap',t:'Squared stone. Somebody built this wall, and something went through it'},{x:950,y:150,n:'Torn plate',t:'That is ship’s plate. It has a red stripe'},{x:1470,y:-50,n:'The sluice stone',t:'A standing stone shuts the head of a channel'},{x:1790,y:0,n:'First rockfall',t:'The channel is dry, and it is blocked here'},{x:2160,y:0,n:'Second rockfall',t:'Blocked again'},{x:2540,y:0,n:'Third rockfall',t:'And again. Beyond that it runs on towards the ridge'}];
let dammed=0,drone=null,charge=CHARGE,lift=0,pins=[],seen=new Set();
const relay=()=>{const u=((real+95)%130)/46;return u<1?u:-1}; // Where it is in its pass, or -1 when it has set
const launch=()=>{if(mode!=='play'||over||act!==DAM)return;if(drone){drone.home=1;return}if(charge<6){say('The drone is charging',2);return}setProbe(false);closeScan();drive=lift=0;drone={x:tank.x-20,y:tank.y-62,vx:0,vy:-130,t:0,bad:0};machine('drone',.8)||tone(420,.5,.03,'triangle',700);
 if(!seen.size)say(matchMedia('(pointer:coarse)').matches?'Steer with the left pad. Fire drops a pin':'It follows the pointer, or the arrow keys. Click to drop a pin',4)};
const dropPin=()=>{const q=SIGHTS.find(o=>Math.abs(o.x-drone.x)<130);pins=pins.filter(p=>Math.abs(p.x-drone.x)>60);if(pins.length>2)pins.shift();pins.push({x:drone.x,y:ledge(drone.x)>400?40:ledge(drone.x),n:q?.n||'Pin'});machine('probe',.4,.86)};
const stepDrone=()=>{const r=relay();if(act===DAM&&r>=0&&!relay.up&&mode==='play'){relay.up=1;tone(147,5,.035,'sine');if(drone)say('The Relay is overhead. The picture clears',2.5)}if(r<0)relay.up=0;
 if(!drone){charge=Math.min(CHARGE,charge+DT*1.6);return}if(mode!=='play')return;const d=drone;d.t+=DT;charge=Math.max(0,charge-DT);
 if(charge<=0&&!d.home){d.home=1;say('The charge is low. It is coming home',2.5)}
 const far=clamp((Math.abs(d.x-tank.x)-1150)/800,0,1)*(.55+.45*clamp((d.y+420)/300,0,1)),fuzz=r>=0?far*.12:far;d.fuzz=lerp(d.fuzz||0,fuzz,.06);d.bad=d.fuzz>.8?d.bad+DT:0;if(d.bad>1.6&&!d.home){d.home=1;say('The signal is lost. It is coming home. Wait for the Relay',3.5)}
 let ax=drive,ay=lift;if(d.home){const X=tank.x-20-d.x,Y=tank.y-62-d.y;if(Math.hypot(X,Y)<26){drone=null;noise(.3,500,.06);return}ax=clamp(X/90,-1,1);ay=Math.abs(X)>150?clamp((-240-d.y)/80,-1,1):clamp(Y/60,-1,1)}
 else if(!ax&&!ay&&ptr&&!matchMedia('(pointer:coarse)').matches&&ptr.y<VH-hudH){const q=toWorld(ptr.x,ptr.y),X=q.x-d.x,Y=q.y-d.y,L=Math.hypot(X,Y);if(L>26){const k=Math.min(1,(L-26)/170);ax=X/L*k;ay=Y/L*k}}
 const top=d.home?620:430;d.vx=lerp(d.vx,ax*top,.07);d.vy=lerp(d.vy,ay*top*.75,.08);d.x=clamp(d.x+d.vx*DT,-500,2860);d.y+=d.vy*DT;const f=Math.min(150,ledge(d.x))-26;if(d.y>f){d.y=f;d.vy=Math.min(0,d.vy)}if(d.y<-430){d.y=-430;d.vy=0}
 if(d.fuzz<.5)for(const o of SIGHTS)if(!seen.has(o.n)&&Math.hypot(o.x-d.x,(o.y-d.y)*.6)<190&&real>sayT-.6){seen.add(o.n);say(o.t,3.4);machine('probe',.4,1.06);break}};
const drawDrone=()=>{for(const p of pins)Carriage.flag(g,p.x,p.y);
 if(act!==DAM)return;const d=drone||{x:tank.x-20,y:tank.y-62+(tank.tilt||0)*-20,vx:0,vy:0,rest:1},on=!!drone;g.save();g.translate(d.x,d.y);g.rotate(on?clamp(d.vx/1500,-.3,.3):tank.tilt||0);if(!on)g.scale(.8,.8);
 if(on){Carriage.downlight(g,9)}
 Carriage.drone(g,on,real);g.restore()};
// Pins out of sight are kept at the edge of the picture, and a poor signal shows as it did on an old set
const overDrone=()=>{if(act!==DAM)return;const H=VH-hudH;g.save();g.setTransform(DPR,0,0,DPR,0,0);g.font='500 12px -apple-system,BlinkMacSystemFont,system-ui,sans-serif';
 const r=relay();if(r>=0){const x=VW*(.04+.92*r),y=H*(.34-.24*Math.sin(r*Math.PI));g.fillStyle='#fff';g.globalAlpha=Math.min(1,r*9,(1-r)*9);Carriage.sat(g,0,x,y,26,real);if(drone){g.globalAlpha*=.75;g.textAlign='center';g.fillText('Relay',x,y+17)}g.globalAlpha=1}
 for(const p of pins){const x=(p.x-cam.x)*cam.s+VW/2,y=(p.y-38-cam.y)*cam.s+H;if(x>14&&x<VW-14){if(drone){g.textAlign='center';g.fillStyle='#ffe0ac';g.fillText(p.n,x+8,y-8)}continue}const k=x<VW/2?0:1,X=k?VW-12:12,Y=clamp(y,VH<500?78:130,H-60);g.fillStyle='#ffb340';g.beginPath();g.moveTo(X,Y-6);g.lineTo(X+(k?9:-9),Y);g.lineTo(X,Y+6);g.fill();g.textAlign=k?'right':'left';g.fillStyle='#ffe0ac';g.shadowColor='#000';g.shadowBlur=4;g.fillText(p.n,X+(k?-6:6),Y+4);g.shadowBlur=0}
 if(drone){const f=drone.fuzz||0;if(f>.02){for(let i=0;i<f*150;i++){const v=Math.random()*255|0;g.fillStyle=`rgba(${v},${v},${v+12},${.10+f*.5})`;g.fillRect(Math.random()*VW-60,Math.random()*VH,40+Math.random()*240*f,1+Math.random()*3.5)}g.fillStyle=`rgba(18,16,24,${f*.5})`;g.fillRect(0,0,VW,VH)}
  const X=VW/2-62,Y=H-46;g.fillStyle='#17121fb8';g.beginPath();g.roundRect?.(X-12,Y-13,148,26,13);g.fill();g.fillStyle='#ffffff2e';g.fillRect(X+50,Y-2,76,4);g.fillStyle=charge<8?'#ff7a45':'#ffb340';g.fillRect(X+50,Y-2,76*charge/CHARGE,4);g.textAlign='left';g.fillStyle='#f5f3f7';g.fillText('Charge',X,Y+4)}g.restore()};
const lastSignal=()=>card('The last signal of the Wedge',`<p class="tele">WEDGE TO NEEDLE. CAME IN TOO FAST. USED THE HYPERFIELD TO SLOW DOWN. CAME OUT LOW OVER A GULLY. THERE IS A WALL HERE. IT IS A DAM. SOMEBODY BUILT IT</p><p class="tele">THAT WAS SIXTEEN YEARS AGO. IT WAS OUR SHIP. I DID NOT KNOW HOW TO BEGIN. WOULD YOU HAVE WANTED ME TO</p><p>The ${FOLK.many} are watching the water. One of them starts to sing, and then they all look at you.</p>`,[['Follow them up to the ridge',()=>beginAt(HILL)()]]);
// These timers run while the rock is held still as well
let later=[];const after2=(s,f)=>later.push({t:real+s,f});

// ---------- Crystals ----------
// Some rocks hold a crystal. Cutting, melting or a pulse sets it free. A blast shatters it.
const GEMS={field:{n:'violet',c:'#ab95d8',say:'The field drinks it in'},charge:{n:'amber',c:'#dba04c',say:'Every tool is charged'},mend:{n:'green',c:'#86c49c',say:'The hull knits, and one jump comes back'}};
let gems=[],rough=false;const GK=Object.keys(GEMS);
const free=b=>{const k=b.gem;if(!k)return;b.gem=null;const{x,y}=b.position;if(rough){dust(x,y,8,18,'#b9aca6',120);for(let i=0;i<24&&parts.length<420;i++){const a=Math.random()*TAU,v=40+Math.random()*230;parts.push({x:x+(Math.random()-.5)*16,y:y+(Math.random()-.5)*16,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,r:1.6+Math.random()*3,l:.9+Math.random()*1.1,t:0,c:GEMS[k].c,gem:k})}tone(2600,.5,.12,'triangle',900);say(`The blast shattered ${k==='charge'?'an':'a'} ${GEMS[k].n} crystal`,2.2);return}gems.push({k,x,y,v:-3,t:0});tone(1320,.7,.1,'triangle',1760);say(`${k==='charge'?'An':'A'} ${GEMS[k].n} crystal. Drive up to it`,2)};
const stepGems=()=>{gems=gems.filter(q=>{q.t+=DT;const dx=tank.x-q.x,dy=tank.y-30-q.y,d=Math.hypot(dx,dy);if(q.t>.5&&d<FIELD+46){q.x+=dx*.14;q.y+=dy*.14;if(d>26)return true;
  if(q.k==='field')field=Math.min(100,field+60);else if(q.k==='charge'){for(const w of WEAPONS)if(w.max)stock[w.id]=w.max}else{hull=Math.min(100,hull+30);if(jumps){jumps--;hudShow()}}
  say(GEMS[q.k].say,2.2);rings.push({x:tank.x,y:tank.y-35,r:130,t:0,l:.8,c:GEMS[q.k].c});[660,880,1320].forEach((f,i)=>tone(f*(1+i*.01),.5+i*.2,.07,'sine'));return false}
 q.v=Math.min(12,q.v+GRAV);if(q.v>0&&(q.y+10>=ledge(q.x)||hitAt(q.x,q.y+12)))q.v=0;else q.y+=q.v;return true})};
const drawGems=()=>{for(const q of gems){const d=Math.hypot(tank.x-q.x,tank.y-30-q.y),b=hitAt(q.x,q.y+14);Crystals.draw(g,q,b||q.v===0?q.y+11:ledge(q.x),q.t>.5?clamp(1-(d-26)/(FIELD+20),0,1):0,calm?0:real,b&&b.vertices,rocks.filter(r=>r.bounds.min.x<q.x+30&&r.bounds.max.x>q.x-30&&r.bounds.min.y<q.y+35&&r.bounds.max.y>q.y-25).map(r=>r.vertices),clamp((.75-cam.s)/.35,0,1))}}; // the star was here
// Seed crystals through the rocks. The choice follows the level's own random numbers
const seedGems=(n,ok)=>{const L=live().filter(b=>b.area>2600&&b.kind!=='iron'&&b.kind!=='fire'&&ok(b));for(let i=0;i<n&&L.length;i++)L.splice(R()*L.length|0,1)[0].gem=GK[i%3]};

// ---------- Turns ----------
const toFall=s=>{phase='fall';calmT=fallT=0;if(s)shot=1;phaseUI()};
// The stone people call it belting a rock. Each new kind turns up in order, then they come at random
let belts=0;const belt=()=>{belts++;if(act===1)return belts%3===0?'ice':'sand';if(belts%2===0)return'sand';const k=(belts-1)/2;return k<4?SPECIAL[k]:SPECIAL[R()*4|0]};
const meet=k=>{const first=!met0[k];met0[k]=1;say(k==='sand'?'The '+FOLK.many+' belt another rock':first?`The ${FOLK.many} belt a new kind of rock. ${KINDS[k].n}`:`The ${FOLK.many} belt a rock. ${KINDS[k].n}`,first?4:2.2)};
// The middle of the widest stretch of open water in a pool
const shallow=p=>{let best=0,at=(p.a+p.b)/2,run=0;for(let x=p.a;x<=p.b;x+=6){if(support(x)>WADE){run+=6;if(run>best){best=run;at=x-run/2}}else run=0}return at};
const shapeNext=()=>{const n=6+(R()*3|0),q=rr(.78,1),a0=R()*TAU;nextStone.v=Vertices.hull(Array.from({length:n},(_,i)=>{const a=a0+(i+rr(-.28,.28))/n*TAU,k=nextStone.r*rr(.86,1.1);return{x:Math.cos(a)*k,y:Math.sin(a)*k*q}}));nextStone.look=R()*LOOK.length|0;nextStone.seed=R();};
let warned=0;const forewarn=()=>{if(nextStone?.n<=1&&!warned){warned=1;say('A shadow is gathering. The '+FOLK.many+' are about to throw a stone there',5)}};const pickStone=()=>{pickNext();if(nextStone){shapeNext();}},pickNext=()=>{if(act>=DAM)return;if(act===1&&turn<4)return;const c=act===3?CHILDX+rr(-150,90):tank.x+(act===1?rr(-40,230):rr(150,330));const gap=onPlain()&&POOLS.find(p=>tank.x>p.a-320&&tank.x<p.b);nextStone={x:gap?clamp(shallow(gap),Math.min(tank.x+FIELD+44,gap.b-70),gap.b-70):act===1?Math.min(c,EXIT-120):onPlain()?Math.min(c,RISE-60):c,r:gap?rr(24,36):act===1?rr(30,62):onPlain()?rr(28,46):rr(22,40),n:gap?1:act===1?2:3,soft:!!gap,kind:gap?'sand':belt()}};
const volley=()=>{shot=0;turn++;if(act===HILL)hillTurn();if(act===WALLS)wallTurn();if(act===1)coach();hull=Math.min(100,hull+1);field=Math.min(100,field+7);for(const w of WEAPONS)if(w.max)stock[w.id]=Math.min(w.max,stock[w.id]+w.turn);stock.borer=Math.max(8,stock.borer);
 if(!nextStone)pickStone();else if(--nextStone.n<=0){const q=nextStone;pickStone();const b=q.v?mk(q.v.map(p=>({x:p.x+q.x,y:p.y-880})),{kind:q.kind,look:q.look}):rock(q.x,-880,q.r,{kind:q.kind});if(q.seed)b.seed=q.seed;falling.push({b,x:q.x,r:q.r,k:0,out:0});b.soft=q.soft; // A stone meant for the water does no harm
  if(turn%3===0&&q.kind!=='iron'&&q.kind!=='fire')b.gem=GK[turn/3%3|0];Body.setVelocity(b,{x:0,y:8});meet(q.kind);fly(b);wake();calmT=fallT=0;forewarn();return 1}forewarn()};
// No stone may hang in the air. Everything that holds is followed up from the ground, the field and the walls, stone by stone, and whatever that does not reach is let go.
// Glue and basalt fix a stone to its neighbours, so when the last of those has gone it has to come down too
const upheld=()=>{const L=live().filter(b=>!b.thrown),on=(x,y)=>[-9,0,9].some(d=>y>ledge(x+d)-8),ok=new Set(L.filter(b=>b.hung&&b.isStatic||b.vertices.some(p=>on(p.x,p.y))||near(b,tank.x,tank.y+PIV)<FIELD+8||childB&&childB.vertices.some(p=>near(b,p.x,p.y)<8))),Q=[...ok],rest=L.filter(b=>!ok.has(b)),hit=(a,b)=>a.bounds.max.x>b.bounds.min.x-6&&a.bounds.min.x<b.bounds.max.x+6&&a.bounds.max.y>b.bounds.min.y-6&&a.bounds.min.y<b.bounds.max.y+6&&(a.vertices.some(p=>near(b,p.x,p.y)<6)||b.vertices.some(p=>near(a,p.x,p.y)<6));
 while(Q.length&&rest.length){const a=Q.pop();for(let i=rest.length;i--;)if(hit(a,rest[i]))Q.push(...rest.splice(i,1))}return rest};
let dropAt=0;const noneAdrift=()=>{if(mode!=='play'||over||phase==='hang'&&turns()||real<dropAt)return;dropAt=real+.4;let n=0;for(const b of upheld()){if(b.isStatic){if(b.bound)loosen(b,9);b.under=b.weld=0;b.on=null;b.collisionFilter.mask=-1;Body.setStatic(b,false);n++}else if(b.isSleeping||frozen())n++;if(b.isSleeping)Sleeping.set(b,false)}if(n){wake();if(frozen())toFall(0)}};
const settle=()=>{if(phase==='hang'){hangAll+=DT;if(!flying())hangT-=DT;if(hangT<=0||hangAll>HANGMAX)toFall(1);return}
 fallT+=DT;const busy=flying()||timers.length||drive;calmT=(busy||live().some(b=>!b.isStatic&&!b.isSleeping&&b.speed>.75))&&fallT<4?0:calmT+DT;
 if(shot&&fallT>7){volley();fallT=Math.min(fallT,1);return}
 if(calmT<.15&&fallT<5||busy)return;
 if(shot&&volley())return;
 // Time never stops on a stone in mid air
 if(fallT<9&&upheld().some(b=>b.speed>.3)){calmT=0;return}
 phase='shoot';phaseUI()};
const phaseUI=()=>{const e=$('phase'),t=turns()&&mode!=='cine';e.hidden=!t;e.className=phase;e.textContent={shoot:'Take aim',hang:'Hanging',fall:'Rockfall'}[phase];if(phase!=='hang')e.style.background='';$('hud').dataset.phase=t?phase:''};

// ---------- Hyperspace, after Martin Graetz's routine in Spacewar! ----------
// The original allows eight jumps and adds an eighth to the odds of failure each time, so the last is certain to fail.
// There a failed jump destroys the ship. Here the generator bursts and takes the field and half the hull with it.
const JUMPS=8;let jumps=0,hyper=null;
const canJump=()=>(act===1||onPlain())&&unlocked>=8&&mode==='play'&&!over&&!hyper&&!flying()&&jumps<JUMPS&&(!turns()||frozen());
const jumpTo=()=>{for(let i=0;i<40;i++){const x=clamp(tank.x+(Math.random()<.5?-1:1)*(90+Math.random()*190),act===1?-380:EXIT+40,act===1?EXIT-170:RISE-150);if(Math.abs(x-tank.x)>70&&!(onPlain()&&POOLS.some(p=>x>p.a-75&&x<p.b+75)))return x}return tank.x};
const scatter=(x,y)=>{for(let i=0;i<46;i++){const a=Math.random()*TAU,v=40+Math.random()*190;parts.push({x:x+(Math.random()-.5)*60,y:y-20,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,r:1.6,l:.5+Math.random()*.8,t:0,c:Math.random()<.4?'#dfe9ff':'#9ff0c0'})}};
const jumpNow=()=>{if(!canJump()){if(mode==='play'&&jumps>=JUMPS)say('The hyperfield generator has burnt out',2);return}jumps++;setProbe(false);hyper={t:0,x:jumpTo(),bad:Math.random()<jumps/JUMPS};scatter(tank.x,tank.y-20);tone(900,.5,.16,'sawtooth',60);hudShow()};
const stepHyper=()=>{hyper.t+=DT;for(const p of parts){p.t+=DT;p.x+=p.vx*DT;p.y+=p.vy*DT}parts=parts.filter(p=>p.t<p.l);if(hyper.t<.9)return;
 const bad=hyper.bad;tank.x=hyper.x;hyper=null;tank.y=tank.f=tank.b=ledge(tank.x);for(const b of rocks)if(b.under){b.under=0;b.collisionFilter.mask=-1;if(!b.bound)Body.setStatic(b,false)}placeTank();
 Body.setPosition(probe,domeAt(tank.x));let n=0;for(const c of Query.collides(probe,live())){const b=c.bodyA===probe?c.bodyB:c.bodyA;if(c.depth>3&&rocks.includes(b)){dust(b.position.x,b.position.y,10,40);drop(b);n++}}
 trem=Math.min(95,trem+12+n*6);scatter(tank.x,tank.y-20);rings.push({x:tank.x,y:tank.y-40,r:120,t:0,l:.5,c:'#9ff0c0'});tone(70,.6,.22,'sawtooth',500);noise(.4,700,.3);wake();
 const left=JUMPS-jumps;if(bad){field=0;shake=14;hull=Math.max(0,hull-50);stats.hits+=50;say('The hyperfield generator burst on the way out',3);if(hull<=0&&!over){over=true;after2(.8,()=>fail(act))}}else say(left?`Through. The next jump has ${jumps+1} chances in ${JUMPS} of failing`:'Through. The generator is spent',3);
 if(turns())toFall(1);hudShow()};
// The Needle and the Wedge, from their outline tables in the Spacewar! source. Each digit is one step of the pen.
const pen=w=>{const P=[];let x=0,y=0,k=null;for(const d of w){if(d==='7')break;if(d==='6'){if(k){[x,y]=k;k=null}else k=[x,y];continue}if(d==='1')y++;else if(d==='2')x++;else if(d==='3'){x++;y++}else if(d==='4')x--;else if(d==='5'){x--;y++}P.push([x,y]);if(x)P.push([-x,y])}return P};
const SHIPS=[pen('111131111111111111111163311111146111111114'),pen('013113113111116313131111161151111633365114')];
// planetarium.js flies them in the About box

// ---------- Step ----------
const probe=Body.create({position:{...DOMEC},vertices:DOME.map(p=>({...p})),isStatic:true});
// Small rocks slip beneath the field and the tracks climb over them. STEP is the tallest rise they can take.
const STEP=66;
const under=b=>{b.under=1;b.collisionFilter.mask=~2;if(!b.isStatic)Body.setStatic(b,true)};
const topAt=(b,x)=>{const v=b.vertices;let y=1e3;for(let i=0;i<v.length;i++){const p=v[i],q=v[(i+1)%v.length];if((p.x<=x)!==(q.x<=x))y=Math.min(y,lerp(p.y,q.y,(x-p.x)/(q.x-p.x)))}return y};
// The surface the tracks would rest on at x. Deeper than WADE is too deep, though the tracks can bridge a gap of SPAN.
// ---------- Gravel ----------
// What a shell knocks off a stone falls between the others and lies on the ground as a low bed of pebbles. It is a height for every 14 units of ground and not
// a heap of bodies, so it costs a phone nothing, never gets in the way, and the tracks ride up on to it
const GW=14;let gravel={},bits=[],gritAt=0;const gravelCap=()=>act===HILL||act===WALLS||act===CHASM?12:22;
const gravelAt=x=>{const u=x/GW-.5,i=Math.floor(u),a=gravel[i]?.[0]||0,b=gravel[i+1]?.[0]||0;return a||b?lerp(a,b,u-i):0};
const beds=i=>{const x=(i+.5)*GW;return ledge(x)<=24&&!pool(x)};
const settleGrit=(x,m,k,l)=>{let i=Math.floor(x/GW);if(!beds(i))return;const c=gravel[i]??=[0,k,l];c[0]+=m/GW;for(let n=0;n<14;n++){const y=ledge((i+.5)*GW),h=gravel[i][0];let to=null,low=h-4.5;for(const j of Math.random()<.5?[i-1,i+1]:[i+1,i-1]){const q=gravel[j]?.[0]||0;if(q<low&&beds(j)&&Math.abs(ledge((j+.5)*GW)-y)<5){low=q;to=j}}if(to===null)break;const d=(h-low)/2;gravel[i][0]-=d;(gravel[to]??=[0,k,l])[0]+=d;i=to}for(let j=i-14;j<i+15;j++)if(gravel[j])gravel[j][0]=Math.min(gravelCap(),gravel[j][0])};
const chip=(q,A,b,p)=>{const c=Vertices.centre(q),n=clamp(Math.round(A/110),2,9),w=Math.sqrt(A)*.7;for(let i=0;i<n;i++){if(bits.length>90)bits.shift();const x=c.x+(Math.random()-.5)*w,y=c.y+(Math.random()-.5)*w;bits.push({x,y,vx:(x-p.x)*(1+Math.random()*2)+(Math.random()-.5)*60,vy:-30-Math.random()*120,a:Math.random()*6,w:(Math.random()-.5)*12,r:4.5+Math.random()*4,m:A/n*.55,k:b.kind==='fire'?'sand':b.kind,l:b.look,s:Math.random()*5|0})}};
const grit=(v=.05)=>{if(real<gritAt)return;gritAt=real+.05+Math.random()*.06;noise(.04+Math.random()*.05,420+Math.random()*700,v*1.3*(.6+Math.random()*.8))};
const stepBits=()=>{if(!bits.length)return;if(mode==='title'){bits=[];return}for(const q of bits){q.vy+=800*DT;q.x+=q.vx*DT;q.y+=q.vy*DT;q.a+=q.w*DT;const y=ledge(q.x)-gravelAt(q.x);if(q.y<y-2)continue;if(!q.hop&&q.vy>140){q.hop=1;q.y=y-2;q.vy*=-.22;q.vx*=.45;grit(.04)}else{q.gone=1;if(q.m)settleGrit(q.x,q.m,q.k,q.l)}}bits=bits.filter(q=>!q.gone&&q.y<300)};
// Tracks on gravel crunch it, press it down a little and throw a pebble or two out behind
const tread=()=>{for(const d of[-44,44]){const x=tank.x+d,i=Math.floor(x/GW),c=gravel[i];if(!c||c[0]<3||Math.random()>.2)continue;grit(.07);c[0]=Math.max(3,c[0]*.985);if(bits.length<40&&Math.random()<.5)bits.push({x,y:ledge(x)-c[0]-3,vx:-drive*(40+Math.random()*80),vy:-40-Math.random()*70,a:0,w:9,r:2+Math.random()*1.6,m:c[0]*.1,k:c[1],l:c[2],s:i%5?1:3,hop:1})}};
const gritLook=(x,y,r,a,k,l,s,d=1)=>{const t=k==='sand'?[[1,1,1],[.86,.82,.8],[1.1,1.03,.95],[.95,.8,.72],[.84,.86,.9]][l]||[1,1,1]:[1,1,1];return{c:{x,y},a,r,round:.16,rough:.3,seed:s,mat:KINDS[k]?.mat??0,tint:t.map(v=>v*d)}};
const drawGravel=ls=>{const H=VW/2/cam.s+20,i0=Math.floor((cam.x-H)/GW),i1=Math.ceil((cam.x+H)/GW),L=[];for(const key in gravel){const i=+key,[h,k,l]=gravel[key];if(i<i0||i>i1||h<.6)continue;const n=Math.ceil(h/7);for(let j=0;j<n;j++){const f=q=>{const v=Math.sin(i*12.9898+j*78.233+q*37.7)*43758.5;return v-Math.floor(v)},r=Math.min(4.6+f(1)**1.5*4.8,2.4+h*.6),x=(i+.5)*GW+(f(2)-.5)*13,top=ledge(x)-gravelAt(x);L.push([j,x,Math.min(ledge(x)-r*.35,top+r*.55+j*7),r,f(3)*6,k,l,f(4),f(5)*5|0])}}
 if(!L.length&&!bits.length)return;L.sort((a,b)=>b[0]-a[0]);for(const q of bits)L.push([0,q.x,q.y,q.r,q.a,q.k,q.l,q.s*.19+.1,q.s]);const V=(x,y,r,a,s)=>{const c=Math.cos(a),n=Math.sin(a);return pebbleV[s].map(([u,v])=>({x:x+(u*c-v*n)*r,y:y+(u*n+v*c)*r}))};
 if(Paint.ok){Paint.begin(viewOf(),ls);for(const[j,x,y,r,a,k,l,s,t]of L)Paint.stone(V(x,y,r,a,t),gritLook(x,y,r,a,k,l,s,1-j*.16));flush()}else for(const[j,x,y,r,a,k,l,s,t]of L){g.fillStyle=k==='sand'?shade(LOOK[l]||LOOK[0],1-j*.16):KINDS[k].c;g.beginPath();V(x,y,r,a,t).forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.fill()}};

// Whilst the houses go up ART-0 can drive up on to any stone there, to bring the gun level with a cut
const climbable=b=>!b.scenery&&!b.thrown&&b.speed<1&&b.bounds.min.y>tank.y-88;
const WADE=34,SPAN=58;const support=x=>rocks.reduce((m,b)=>b.under||(pool(x)||act===CHASM)&&!b.scenery&&b.speed<1&&b.bounds.min.y>-STEP+tank.y||hill?.build&&climbable(b)?Math.min(m,topAt(b,x)):m,ledge(x)-gravelAt(x));
const wades=x=>{let run=0;for(let d=-56;d<=56;d+=7){if(support(x+d)>WADE){run+=7;if(run>SPAN)return true}else run=0}return false};
const pose=()=>{const U=rocks.filter(b=>b.under);for(const b of U)if(Math.abs(b.position.x-tank.x)>FIELD+Math.sqrt(b.area)*.6+6){b.under=0;b.collisionFilter.mask=-1;if(!b.bound)Body.setStatic(b,false);wake()}
 for(const b of live())if(!b.under&&!b.hung&&(pool(b.position.x)||act===CHASM)&&Math.abs(b.position.x-tank.x)<120&&b.speed<1&&b.bounds.min.y>-STEP+tank.y||hill?.build&&!b.under&&Math.abs(b.position.x-tank.x)<120&&climbable(b))under(b);
 if(act===CHASM)for(const b of U)if(b.under&&!b.bound&&Math.abs(b.position.x-tank.x)>58&&b.bounds.min.y<tank.y-78){b.under=0;b.collisionFilter.mask=-1;Body.setStatic(b,false);wake()}
 const at=d=>{const y=support(tank.x+d);return y>WADE&&act!==CHASM?WADE*.7:y},H=[-52,-30,-10,10,30,52].map(d=>[d,at(d)]);let f=H[5][1],k=H[0][1];for(const[d,h]of H){const t=(d+52)/104,y=lerp(k,f,t);if(h<y){f+=(h-y)*(.35+t*.65);k+=(h-y)*(1-t*.65)}}
 if(act===CHASM||hill?.build){const m=(f+k)/2,h=clamp((f-k)/2,-36,36);f=m+h;k=m-h}const v=.16;tank.f=lerp(tank.f,f,v);tank.b=lerp(tank.b,k,v);const y=(tank.f+tank.b)/2;if(Math.abs(y-tank.y)>.02){tank.y=y;placeTank();for(const b of live())if(!b.isStatic&&Math.abs(b.position.x-tank.x)<190)Sleeping.set(b,false)}tank.tilt=Math.atan2(tank.f-tank.b,104)};
const blocked=(x,dir)=>{if(hill?.build){if(dir>0?x>LINE0+850:x<-420)return 1;const w=live().find(b=>!b.thrown&&b.speed<1&&b.bounds.min.y<tank.y-88&&b.bounds.max.y<4&&(b.bounds.min.x-x)*dir<62&&(b.position.x-x)*dir>0);if(w){if(real>hill.ask){hill.ask=real+5;say('Too tall to climb. Blast it down, or climb from a lower stone',3)}return 1}return tank.tilt*dir<-.12?2:0}if(act===WALLS)return dir>0?x>890?1:0:x<-420?1:0;const base=dir>0?tank.f:tank.b,L=live().filter(b=>!b.under&&b.bounds.max.x>x-FIELD-8&&b.bounds.min.x<x+FIELD+8&&b.bounds.max.y>-FIELD+PIV+tank.y);let stop=0,push=0;
 // A rock already pressed into the field never blocks a move that eases it out again
 const was=new Map();Body.setPosition(probe,domeAt(x));for(const c of Query.collides(probe,L))was.set(c.bodyA===probe?c.bodyB:c.bodyA,c.depth);Body.setPosition(probe,domeAt(x+dir*4));
 for(const c of Query.collides(probe,L)){const b=c.bodyA===probe?c.bodyB:c.bodyA;if(c.depth<2||was.get(b)>=c.depth-.3)continue;const q=c.supports.filter(Boolean),sx=q.length?q.reduce((m,p)=>m+p.x,0)/q.length:b.position.x,sy=q.length?q.reduce((m,p)=>m+p.y,0)/q.length:b.position.y;
  if((sx-x)*dir<12||sy<PIV-52+tank.y)continue;
  if(act===HILL&&b.bounds.min.y>-STEP){if(b.bound)loosen(b,3);grind(b);continue}
  if(b.area<1100){drop(b);chip(b.vertices,b.area,b,b.position);dust(b.position.x,b.position.y,4,20);noise(.2,500,.15);wake();continue}
  if(b.bounds.min.y>Math.max(base-STEP,act===CHASM?tank.y-74:ledge(b.position.x)-(onPlain()&&b.position.x>RISE-330?112:74))){under(b);noise(.2,260,.15);continue}if(b.bound){loosen(b,3);push=2;continue}if(c.depth>7||b.isStatic)stop=1;else push=KINDS[b.kind].dens>1.5?3:2}
 if(stop)return 1;if(act===CHASM)return deepGo(x,dir,push);if(act===HILL)return dir>0?x>LINE0+850||edge(x,1)?1:push:x<-420||edge(x,-1)?1:push;
 if(onPlain()){if(wades(x)){const p=POOLS.find(p=>x>p.a-60&&x<p.b+60);if(p&&(x<(p.a+p.b)/2?-1:1)===dir)return push;if(!hinted){hinted=6;say('The rock has sunk. Back out to the bank, then push in more',3)}return 1}if(wades(x+dir*5)){if(!hinted){hinted=6;say('Too deep to cross. Push rocks in until the tracks can reach',3.5)}return 1}const e=x+dir*60;if(ledge(e)<(dir>0?tank.f:tank.b)-STEP&&support(x+dir*50)>ledge(e)+STEP){if(!hinted){hinted=6;say('Too steep. Smash the ledge down to a step, or climb from a stone',3.5)}return 1}if(dir<0&&x<-520)return 1;return push||(tank.tilt*dir<-.12?2:0)}
 if(childB&&dir>0&&x>child.x-118)return 1;if(dry)return dir>0?x>2660?1:push:x<1588?1:push||(tank.tilt*dir<-.12?2:0);if(act===DAM)return dir>0?x>GULLY.a-72?1:push:x<-420?1:push;if(dir>0&&x>RIDGE-132)return 1;if(dir<0&&x<(act===1?-520:SLOPE[0]-10))return 1;return push||(tank.tilt*dir<-.12?2:0)};
const stepLoose=()=>{for(const b of rocks)if(b.heat)b.heat=Math.max(0,b.heat-DT*(b.kind==='basalt'&&b.cool?.065*(b.chill||1):.35));
 for(const p of parts){if(p.wet)continue;p.t+=DT;p.vy+=160*DT;p.vx*=.97;p.x+=p.vx*DT;p.y+=p.vy*DT;const f=ledge(p.x)-1;if(p.y>f)p.y=f}parts=parts.filter(p=>p.t<p.l);
 for(const r of rings)r.t+=DT;rings=rings.filter(r=>r.t<r.l);};
const tick=()=>{real+=DT;stepBits();stepStrays();stepFright();stepWinds();stepEngine();if(cine?.k!=='song')Volcano.step(DT,erupt,mode==='title'?0:null);
 if(song){song.t+=DT;const i=Math.floor(song.t/.75);if(i>song.i&&i<phrase.length){song.i=i;const b=BANDS[phrase[i]],a=aliens[i%5];a.sing=.9;a.c=b.c;strike(a,b.f,.9,.24);song.o={k:phrase[i],x:a.x,y:a.y-60,t:0}}if(song.o)song.o.t+=DT;if(!phrase.length||i>phrase.length)song=null}
 for(const a of aliens){a.up=lerp(a.up,a.want,.04);a.sing=Math.max(0,a.sing-DT);a.arm=Math.max(0,a.arm-DT*1.6)}
 stepCam();if(hyper)return stepHyper();for(const t of later.filter(t=>t.t<=real)){later.splice(later.indexOf(t),1);t.f()}stepRiver();stepHill();stepWall();stepDeep();stepWater();stepDrone();reload=Math.max(0,reload-DT);noneAdrift();stepLock();stepNet();if(mode==='play')tank.a=beam?.on?Math.atan2(beam.on.y-MUZ().y,beam.on.x-MUZ().x):aimAngle(wep,wep==='borer'&&lock||net||aim);if(turns()&&mode==='play'&&phase!=='fall'&&drive&&!drone&&!over)toFall(shot);if(frozen()||mode==='card'||mode==='title'){if(clouds.length){for(const c of clouds)c.t+=DT;clouds=clouds.filter(c=>c.t<7.8)}gloom=lerp(gloom,murk(),.012);if(mode==='title'){T+=DT;stepStage()}else if(frozen()&&(lavas.length||hotT>0)){hotT-=DT;stepLava();stepLoose();shake*=.9}return}
 T+=DT;grace=Math.max(0,grace-DT);shake*=.9;if(mode==='cine')stepCine();
 for(const t of timers.filter(t=>t.t<=T)){timers.splice(timers.indexOf(t),1);t.f()}
 if(mode==='card')return;
 for(const b of[...rocks]){if(b.position.y>300||b.position.x<-1400)drop(b)}
 if(live().length>120){const s=live().filter(b=>!b.bound).sort((a,b)=>a.area-b.area)[0];if(s){drop(s);dust(s.position.x,s.position.y,6)}}
 if(!(turns()&&phase==='hang'&&mode==='play'))phys();shells=shells.filter(stepShell);stepBeam();stepSpray();stepMines();stepGentle();stepGems();stepLava();stepLoose();
 hinted=Math.max(0,hinted-DT);pose();stepRibs();fieldHit=Math.max(0,fieldHit-DT*2.5);tank.kick=Math.max(0,(tank.kick||0)-DT*5);
 if(cine?.k==='end')for(const a of aliens)if(a.walk){a.x+=clamp(a.walk-a.x,-2.4,2.4);a.y=lerp(a.y,ledge(a.x),.12)}
 if(child){child.flash=Math.max(0,child.flash-DT);if(child.free){child.free+=DT;stepKid()}}
 if(mode!=='play')return;if(turns())settle();
 if(!turns())field=Math.min(100,field+3*DT);for(const w of WEAPONS)if(w.max&&stock[w.id]<w.max)stock[w.id]=Math.min(w.max,stock[w.id]+DT/w.regen);
 
 if(drive&&!drone&&!over){const b=blocked(tank.x,drive);held=b;if(b!==1){tread();tank.x+=drive*(b===3?.5:b===2?.9:act===1?1.25:1.9);tank.roll=(tank.roll||0)+drive*1.4;placeTank();for(const r of live())if(!r.isStatic&&Math.abs(r.position.x-tank.x)<190)Sleeping.set(r,false)}}
 stepTape();if(pdpHere()&&!tape.loaded&&!drive&&Math.abs(tank.x-PDPX)<125){if((pdpSaid+=DT)>1.6&&pdpSaid<90){pdpSaid=99;say(tape.power?'The old computer is still here, under the rock':'Something in the rock here catches the light. The Probe might say what',4.5)}}else if(pdpSaid<90||Math.abs(tank.x-PDPX)>400)pdpSaid=0;
 if(act!==2){trem=Math.max(0,trem-9*DT);if(trem>=100){trem=35;for(const b of[...rocks])if(act!==CHASM)loosen(b);stats.falls=(stats.falls||0)+1;const c=act===3?CHILDX:tank.x;if(act===DAM){quake(.8);return}if(act===WALLS){if(wall)wall.rest+=2;return}if(act===CHASM){say('Dust runs down the walls',2);return}say(act!==3?'They felt that. More stones are coming':'The ridge shakes loose above it',3);whimper(1);for(let i=0;i<5;i++)after(1.3+i*.18,()=>{const b=rock(c+rr(-170,190),-900,rr(22,50));Body.setVelocity(b,{x:0,y:7})})}}
 if(act===1&&tank.x>=EXIT&&!over){bell(220);after(.5,()=>bell(330));spot=0;startAct(PLAIN);say(`Level 2, ${LEVELS[1]}`,2.4);after(2.7,()=>onPlain()&&say('Open air. They have run ahead and keep looking back',4))}
 if((onPlain()||act===2&&aliens.some((a,i)=>a.going||Math.abs(a.x-HOPS[i][HOPS[i].length-1])>1))&&!over){if(onPlain()&&!spot&&!s0&&tank.x>POOLS[0].a-230){s0=1;say('Push rock into the water and drive across it',4)}if(onPlain())for(let i=SPOTS.length-1;i>spot;i--)if(tank.x>SPOTS[i]){spot=i;say(['','Across. They are watching','Through the wall','Over the water'][i],2.5);hull=Math.min(100,hull+25)}
  // The scouts hop ahead whenever you come close
  for(const[i,a]of aliens.entries()){const H=HOPS[i];a.hop??=0;if(act===2)a.hop=H.length-1;if(act===2?Math.abs(a.x-H[a.hop])>1&&!a.going:tank.x>a.x-250&&!a.going&&a.hop<H.length-1){a.hop=Math.min(H.length-1,a.hop+1);a.going=1;if(onPlain()&&drive>0&&!a.run&&real-scareAt>8&&Math.random()<TRUST[PLAIN]){scareAt=real;toss(a)}tone(500+i*120,.12,.1,'triangle',900)}const to=H[a.hop],d=clamp(to-a.x,-3.4,3.4);a.x+=d;if(Math.abs(d)<.1)a.going=0;const g0=ledge(a.x)>0?0:ledge(a.x);a.base=lerp(a.base??g0,g0,.2);a.y=a.base-(a.going?Math.abs(Math.sin(a.x*.045))*34:0);a.want=a.going?1:.55+.45*(Math.sin(real*.6+i*2)>0);a.face=a.going?'scared':'look'}
  if(onPlain()&&tank.x>GOALX)startAct(2)}
 if(act===2&&!over){fear=Math.max(5,fear-.7*DT);for(const a of aliens){if(a.gone)a.gone=Math.max(0,a.gone-DT);a.want=fear>75?.3:fear>45?.6:1;if(!a.sing)a.c=fear>70?'#ff8a5c':'#a99bff'}
  if(line<3){const L=LINES[line];if(tank.x>L+45){fear=Math.min(99,fear+14*DT);if(Math.random()<.01)say('Too close. Back away from the glowing stones',2)}
   if(!phrase.length&&line>0&&tank.x>L-25&&timers.length===0)nextPhrase();
   throwT-=DT;if(throwT<=0){throwT=lerp(12,4.2,fear/100);const a=aliens.filter(a=>!a.gone)[Math.random()*4|0]||aliens[0];a.c='#ff7a3a';a.sing=.8;rockSound(2,.3,.9,a.x);after(.6,()=>hurl(a,tank.x+rr(-45,45),-40,rr(17,31),rr(2,2.6)))}
   if(fear>=99){fear=72;say('Panic. Everything they can lift is in the air',3);frighten();for(let i=0;i<6;i++)after(.5+i*.3,()=>hurl(aliens[i%5],tank.x+rr(-110,110),-40,rr(18,38),2.4))}}}
 if(act===3&&child&&!child.free&&!over&&grace<=0){const L=live(),sky=[-26,0,26].every(o=>!Query.ray(L,{x:child.x+o,y:-60},{x:child.x+o,y:-1200}).length);const side=tank.x>child.x-124;won=sky||side?won+DT:0;
  if(won>.9){child.free=.01;won=0;Composite.remove(eng.world,childB);childB=null;grace=99;goal('');for(const b of[...live()])if(b.position.x>tank.x-60&&b.position.x<RIDGE+150){dust(b.position.x,b.position.y,6,40);drop(b)}aim={x:tank.x+150,y:-170};tank.a=-.6;mode='cine';cine={k:'end',t:0,f:{}};hudShow()}}
};

// ---------- Camera ----------
let quality=1,slow=0;let VW=1,VH=1,DPR=1,hudH=0;
// The space there is, taken from the canvas's own box. A phone that has just been turned can go on giving the old size for a while, so it is measured
// again over the next second and a half, and the loop keeps an eye on it too
const room_=()=>[cv.clientWidth||innerWidth,cv.clientHeight||innerHeight];
const fit=()=>{const[w,h]=room_();if(w!==VW||h!==VH)size();if(scrollX||scrollY)scrollTo(0,0);snug()};
// The About box is shrunk a little when a browser's own bars leave too little height for it
const snug=()=>{const c=$('card');if(c.hidden||!c.classList.contains('about'))return;const b=c.firstElementChild,H=Math.min(innerHeight,visualViewport?.height||1e4)-24;if(b.dataset.fit===H+'x'+innerWidth)return;b.dataset.fit=H+'x'+innerWidth;b.classList.remove('long');b.style.zoom='';let z=H/b.offsetHeight;if(z<1){/* smaller words wrap less, so grow again while it still fits */const at=q=>{b.style.zoom=q.toFixed(3);return b.offsetHeight*q<=H};z=Math.max(.6,z*.99);while(z<.98&&at(z+.02))z+=.02;if(z<.74){b.style.zoom='';b.classList.add('long')}else at(z)}};
const turned=()=>{fit();for(const t of[60,180,400,800,1500])setTimeout(fit,t)};
const size=()=>{setHome();DPR=Math.min(matchMedia('(pointer:coarse)').matches?1.6:2,devicePixelRatio||1)*quality;[VW,VH]=room_();cv.width=VW*DPR;cv.height=VH*DPR;Paint.size(cv.width,cv.height);hudH=$('hud').hidden?0:Math.max(0,(VH<500?$('guns'):$('hud').querySelector('.row')).offsetHeight-(VH<500?6:14))};
const view=()=>{const wide=(x,w,h,y=70)=>({x,w,h,y});if(drone)return wide(drone.x+clamp(drone.vx*.25,-90,90),VH>VW?620:900,520,Math.min(230,drone.y+290));if(mode==='title')return VH>VW?wide(92,1100,560,640):wide(10+Math.sin(T*.07)*14,1420,640,VH<500?165:150);
 if(cine?.k==='land'){const t=cine.t,h=t<LAND.down?shipAt(t):t<LAND.up+1.6?0:Math.min(1500,shipAt(t)-shipAt(LAND.up+1.6));return t>LAND.up+3?wide(40,620,400,70):wide(40+h*.1,820+h*.5,520+h*.75,60)}
 if(cine?.k==='intro'){const t=cine.t;if(t<3.2)return wide(2910,620,420,-50);if(t<7)return wide(60,520,330,60);if(t<9.2)return wide(2910,660,460,-40);if(t<11.4)return wide(1420,3100,1300);return wide(20,1150,700)}
 if(cine?.k==='song'){const k=ease(cine.t/34),j=ease((cine.t-30)/80);if(VH>VW)return wide(lerp(3650,3822,k),lerp(420,640,k),500,150);return wide(lerp(3640,3850,k),lerp(560,900,k)+j*420,lerp(360,540,k)+j*330,64+j*20)}
 if(cine?.k==='fall')return wide(CHILDX-60,900,620);if(cine?.k==='end')return wide(tank.x+190,820,480);
 if(act===2&&tank.x<PDPX+145&&tank.x>PDPX-400)return VH>VW?wide(tank.x+60,560,620,150):VH<500?wide(PDPX+300,1250,560,110):wide(tank.x+190,1180,640,70);if(act===1)return wide(tank.x*.75+95,1080,620);if(dry){const f=dry.end||dry.on&&!frozen()&&dry.x>tank.x?Math.max(tank.x+190,dry.x-140):tank.x+190;return wide(Math.min(f,2760),VH>VW?820:1080,600,VH>VW?190:105)}if(act===CHASM){const P=VH>VW;if(deep?.st>=3)return P?wide(deep.st===3?RIM+190:RIM+230,800,700,300):wide(RIM+150,1300,700,100);return wide(tank.x+(P?90:150),P?700:1020,600,ledge(tank.x)*.35+tank.y*.65+(P?260:150))}if(act===WALLS){const P=VH>VW,C=wall?.end?(P?700:620):wall?.st===4?tank.x+(P?110:150):[470,470,960,1180,1100][Math.ceil(wall?.st||0)];return P?wide(Math.min(C,tank.x+(wall?.st>1?700:420)),wall?.end?1900:900,640,wall?.st===4?120:330):wide(wall?.end||wall?.st===4?C:clamp(C+110,tank.x+300,tank.x+(wall?.st>1?690:640)),wall?.end?2100:VH<480?1560:1440,wall?.st===4?700:600,wall?.st===4?110:235)}if(act===HILL)return VH>VW?wide(clamp(tank.x+230,200,1180),860,600,340):wide(hill?.end?800:740,1700,640,250);if(act===DAM)return VH>VW?wide(575,1180,640,330):wide(650,1560,680,284);if(onPlain())return wide(tank.x+190,1080,600,105);if(act===2)return wide((tank.x+4760)/2-30,4760-tank.x+150,720);return wide((tank.x+CHILDX)/2+40,CHILDX-tank.x+560,640)};
const stepCam=(k=calm?1:.045)=>{const v=view(),top=mode==='play'?62:0,s=Math.min(VW/v.w,(VH-hudH-top)/v.h);if(mode==='cine'&&v.y>0)v.y=Math.max(v.y,VH*.07/s+26);if(chart&&probing&&mode==='play')v.y-=(VH-hudH)*.52/s; // Reading the sky, look up
 cam.x=lerp(cam.x,v.x,k);cam.y=lerp(cam.y,v.y,k);cam.s=lerp(cam.s,s,k)};
const toWorld=(px,py)=>({x:(px-VW/2)/cam.s+cam.x,y:(py-(VH-hudH))/cam.s+cam.y});

// ---------- Drawing ----------
const q0=rng(3);
// Far boulders in three depths, rounded like wind-worn sandstone
const FAR=[0,1,2].map(l=>{const L=[];for(let x=-2600;x<6400;){const big=q0()<.3,w=(big?150:46)+q0()*(big?200:70),h=w*(big?.8:1.1+q0()*1.1),n=10,p=[];for(let i=0;i<n;i++){const a=i/n*TAU,k=.9+q0()*.2;p.push({x:x+Math.cos(a)*w/2*k,y:-h*.34+Math.sin(a)*h*.55*k})}L.push({v:p,c:{x,y:-h*.34},r:Math.min(w,h)*.5,round:.1,rough:4,seed:q0(),tint:[1,.94+q0()*.1,.9]});x+=w*(.55+q0()*(q0()<.25?2.6:.5))}return L});
const poly=(p,c)=>{g.fillStyle=c;g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fill()};
const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()};
const grad=(x,y,X,Y,...c)=>{const q=g.createLinearGradient(x,y,X,Y);c.forEach((k,i)=>q.addColorStop(i/(c.length-1),k));return q};
// The sky turns once in ten minutes about a pole that lies behind the viewer, who faces the celestial equator.
// Bodies rise on the left and set on the right. The sky keeps turning while the rock is held still.
const DAY=600,LAT=.58,cl=Math.cos(LAT),sl=Math.sin(LAT);let skyAt=0,H0={};
// Hour angle and declination to a direction (right, up, away)
const dirOf=(h,d)=>[Math.cos(d)*Math.sin(h),Math.sin(d)*sl+Math.cos(d)*Math.cos(h)*cl,Math.cos(d)*Math.cos(h)*sl-Math.sin(d)*cl];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// This world is a moon of the banded giant, and the other two moons are its sisters. The giant rises and sets as this one spins.
// It gains a little on the sun, so about eight minutes in the sun passes behind its northern edge.
const GIANT={h:-.36,rate:1.25,d:-.68};
// Tor circles Gabbro backwards, so Gabbro goes over faster than either outer moon and leaves them behind. They lie beyond it, so it always hides them.
const MOONS=[{h:-.62,rate:.93,d:-.55,r:.06,seed:.2,tint:[.95,.86,.76]},{h:-1.15,rate:1.15,d:-.05,r:.02,seed:.63,tint:[.72,.74,.95]}];
const heavens=()=>{const t=(real+skyAt)/DAY*TAU,sun=dirOf(.8+t,-.3),L=1.15+t,cL=Math.cos(L),sL=Math.sin(L);
 // Rows of M take a direction on screen to its place among the stars (hour angle is L minus right ascension)
 const X=[0,cl,sl],Z=[0,sl,-cl],W=[1,0,0],c0=[0,1,2].map(i=>X[i]*cL+W[i]*sL),c1=[0,1,2].map(i=>X[i]*sL-W[i]*cL);
 const M=[c0[0],c1[0],Z[0],c0[1],c1[1],Z[1],c0[2],c1[2],Z[2]],up=sun[1];
 const moons=MOONS.map(m=>({...m,v:dirOf(m.h+t*m.rate,m.d)}));
 const gv=dirOf(GIANT.h+t*GIANT.rate,GIANT.d),lit=ease((Math.acos(clamp(dot(sun,gv),-1,1))-.45)/.12);
 return H0={sun,M,moons,gv,lit,day:ease((up+.02)/.3)*(.3+.7*lit),dusk:ease((up+.3)/.34)}};
const aimKeys=()=>{const{sun,moons}=H0,u=sun[1],I=ease((u+.05)/.16)*(.18+.82*H0.lit),w=ease(u/.45),m=moons[0],f=ease(m.v[1]/.2)*(.35+.65*(.5-.5*dot(sun,m.v)))*(1-I*.75);
 Paint.key(norm([sun[0],-Math.max(.16,u),.42]),[1.75*I,lerp(.92,1.42,w)*I,lerp(.42,1.05,w)*I],norm([m.v[0],-Math.max(.25,m.v[1]),.5]),[.72*f+.36,.72*f+.33,1.0*f+.46])};
// A vast glassy dome on the horizon
const farDome=(x,y,r)=>{g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,Math.PI,0);g.closePath();g.save();g.clip();let q=g.createRadialGradient(r*.15,0,r*.05,0,0,r);q.addColorStop(0,'#5a78e088');q.addColorStop(.35,'#3a2ba066');q.addColorStop(.8,'#1c124a99');q.addColorStop(1,'#6a4ad0aa');g.fillStyle=q;g.fillRect(-r,-r,r*2,r);
 q=g.createLinearGradient(0,-r*.35,0,0);q.addColorStop(0,'#7aa8ff00');q.addColorStop(1,'#a8d8ffa0');g.fillStyle=q;g.fillRect(-r,-r*.35,r*2,r*.35);
 for(const[u,w2,c]of[[-.45,.05,'#b9a8ff18'],[.52,.03,'#ffd9a82a']]){g.strokeStyle=c;g.lineWidth=r*w2;g.beginPath();g.ellipse(0,0,Math.abs(u)*r*1.6,r*.94,0,u<0?Math.PI:1.5*Math.PI,u<0?1.5*Math.PI:TAU);g.stroke()}g.restore();
 g.strokeStyle='#9a84ff88';g.lineWidth=Math.max(1.5,r*.008);g.beginPath();g.arc(0,0,r,Math.PI,0);g.stroke();g.strokeStyle='#ffc98acc';g.lineWidth=Math.max(1.5,r*.011);g.beginPath();g.arc(0,0,r,-1.05,-.12);g.stroke();g.restore()};
// The probe can name the sky. Lines and names turn with Samson's stars, and the one you point at brightens.
let chart=false;const SKYV={};const toSky=(x,y)=>{const a=x/8192*TAU,d=y/512*22.5*Math.PI/180;return[Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d)]};
for(const[k,f]of Object.entries(window.FIGURES||{})){const v=[];for(let i=0;i<f.s.length;i+=2)v.push(toSky(f.s[i],f.s[i+1]));SKYV[k]=v}
let named=false;try{named=localStorage.art0stars==='1'}catch{}
const charted=()=>mode==='title'?named:chart; // The title page has a switch of its own
const figures=(S,at,hz)=>{const chart=charted();const M=S.M,loc=c=>[M[0]*c[0]+M[1]*c[1]+M[2]*c[2],M[3]*c[0]+M[4]*c[1]+M[5]*c[2],M[6]*c[0]+M[7]*c[1]+M[8]*c[2]],to=c=>{const v=loc(c);if(v[2]<-.5)return null;const p=at(v);return{x:p[0]/DPR,y:p[1]/DPR}},dim=1-.45*S.day,A=[],home=mode==='title',mx=home?ptr?.x??-999:(aim.x-cam.x)*cam.s+VW/2,my=home?ptr?.y??-999:(aim.y-cam.y)*cam.s+VH-hudH;
 for(const k in SKYV){const P=SKYV[k].map(to);if(P.some(p=>!p))continue;const X=P.map(p=>p.x),Y=P.map(p=>p.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);if(x1<0||x0>VW||y1<0||y0>hz)continue;let d=1e9;for(const p of P)d=Math.min(d,Math.hypot(p.x-mx,p.y-my));A.push({k,P,d,x:P.reduce((m,p)=>m+p.x,0)/P.length,y:y1,y0})}
 const near0=A.reduce((m,a)=>a.d<m.d?a:m,{d:90});g.save();g.lineCap='round';const box=[];
 for(const a of A.sort((p,q)=>p.d-q.d)){const on=chart&&a===near0,L=FIGURES[a.k].l;g.strokeStyle=on?'#dfe9ff':'#a9bcff';g.globalAlpha=(on?.75:chart?.26:.3*lines)*dim;g.lineWidth=on?1.4:1;g.beginPath();for(let i=0;i<L.length;i+=2){const p=a.P[L[i]],q=a.P[L[i+1]],l=Math.hypot(q.x-p.x,q.y-p.y);if(l<14)continue;const u=(q.x-p.x)/l*5,w=(q.y-p.y)/l*5;g.moveTo(p.x+u,p.y+w);g.lineTo(q.x-u,q.y-w)}g.stroke();if(!chart)continue;
  g.font=`500 ${on?14:12}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='center';const t=SKYNAMES[a.k],w=g.measureText(t).width/2+5,y=a.y+18>hz-6||on&&a.y0>80?a.y0-12:a.y+18;if(y<16||a.x<w||a.x>VW-w||y>hz||box.some(b=>Math.abs(b.x-a.x)<b.w+w&&Math.abs(b.y-y)<16))continue;box.push({x:a.x,y,w});g.globalAlpha=(on?1:.62)*dim;g.fillStyle=on?'#fff':'#c9d4ff';g.fillText(t,a.x,y)}
 if(!chart)return g.restore();g.font='600 13px -apple-system,BlinkMacSystemFont,system-ui,sans-serif';g.textAlign='center';if(!home){const H=VH-hudH,F=Math.max(H*.78,VW*.42);for(const[v,R,n]of[[S.sun,30,WORLDS.sun],[S.gv,Math.min(VW*.8,H)*.43,WORLDS.giant],...S.moons.map((m,i)=>[m.v,m.r*F,WORLDS.moons[i]])]){if(v[2]<-.3)continue;const p=at(v),x=p[0]/DPR,y=p[1]/DPR,Y=n===WORLDS.giant?y-R-14:y+R+18;if(x<-40||x>VW+40||Y>hz||Y<14)continue;g.globalAlpha=.9*dim;g.fillStyle='#ffe9cf';g.fillText(n,x,Y);box.push({x,y:Y,w:g.measureText(n).width/2+4})}}
 g.font='500 11px -apple-system,BlinkMacSystemFont,system-ui,sans-serif';g.textAlign='left';for(const[x,y,n]of STARNAMES){const p=to(toSky(x,y));if(!p||p.y>hz||p.y<0||p.x<0||p.x>VW)continue;const w=g.measureText(n).width/2;if(box.some(b=>Math.abs(b.x-p.x-8-w)<b.w+w&&Math.abs(b.y-p.y)<14))continue;g.globalAlpha=.55*dim;g.fillStyle='#ffe3bd';g.fillText(n,p.x+8,p.y+4)}g.restore()};
const setChart=v=>{chart=v;$('setrock').setAttribute('aria-pressed',!v);$('setsky').setAttribute('aria-pressed',v);descT=0;if(v){closeScan();say('The bright stars are Peter Samson’s, in their true places',2.6)}};
const sky=()=>{const H=VH-hudH,S=heavens(),hz=(0-cam.y)*cam.s+H+4;g.fillStyle='#07060b';g.fillRect(0,0,VW,VH);
 const F=Math.max(H*.78,VW*.42)*DPR,O=[(VW/2-clamp((cam.x-700)/1500,-1,1)*VW*.05)*DPR,hz*DPR],at=v=>{const k=2/(1+v[2])*F;return[O[0]+v[0]*k,O[1]-v[1]*k]};
 if(Paint.ok){aimKeys();
  Paint.sky({O,F,M:S.M,sun:S.sun,day:S.day,dusk:S.dusk,glare:mode==='title'?0:.34,t:calm?0:real,moons:S.moons.filter(m=>m.v[1]>-.3&&m.v[2]>-.6).map(m=>{const R=norm(cross([0,1,0],m.v)),U=cross(m.v,R);return{at:[...at(m.v),m.r*F],S:[dot(S.sun,R),-dot(S.sun,U),-dot(S.sun,m.v)],tint:m.tint,seed:m.seed}})});flush()}meteor();
if(charted()||lines>.01)figures(S,at,hz);
{const v=S.gv,R=Math.min(VW*.8,H)*.43,X=VW/2+(at(v)[0]/DPR-VW/2),Y=at(v)[1]/DPR;if(Paint.ok&&v[2]>-.4&&Y-R*1.2<hz){const A=norm(cross([0,1,0],v)),U=cross(v,A);Paint.giant({at:[X*DPR,Y*DPR,R*DPR],S:norm([dot(S.sun,A),-dot(S.sun,U),.8-dot(S.sun,v)]),t:calm?0:real,dusk:S.dusk});flush()}else if(!Paint.ok)farDome(VW*.36,hz,R)}};
const HAZE=[[.15,.10,.18,.80],[.135,.088,.145,.72],[.10,.068,.11,.66]];
let met=null;const meteor=()=>{if(calm||H0.day>.5)return;if(!met&&Math.random()<.0025)met={x:Math.random()*VW,y:Math.random()*VH*.3,a:.35+Math.random()*.5,t:0,s:Math.random()<.5?-1:1};if(!met)return;met.t+=1/60;const k=met.t/.55,l=VW*.13,d=k*VW*.3,c=Math.cos(met.a)*met.s,n=Math.sin(met.a);const X=met.x+c*d,Y=met.y+n*d,q=g.createLinearGradient(X,Y,X-c*l,Y-n*l);q.addColorStop(0,`rgba(255,240,214,${.9*(1-k)})`);q.addColorStop(1,'rgba(180,160,255,0)');g.strokeStyle=q;g.lineWidth=2;g.beginPath();g.moveTo(X,Y);g.lineTo(X-c*l,Y-n*l);g.stroke();if(k>=1)met=null};
const flush=()=>{g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(Paint.cv,0,0);g.restore()};
const viewOf=()=>[cam.s*DPR,(VW/2+jx-cam.x*cam.s)*DPR,(VH-hudH+jy-cam.y*cam.s)*DPR];let jx=0,jy=0;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
const lights=()=>{const L=[];if(cine?.k==='land'&&Carriage.parts()){const f=burn(cine.t)*clamp(1-shipAt(cine.t)/700,0,1);if(f>0)for(const x of[-118,118])L.push({x:tank.x+x,y:-50-shipAt(cine.t)*.5,z:90,r:620,c:[1.7*f,1.25*f,1.0*f]})}if(singing()){L.push({x:tank.x+330,y:-250,z:170,r:680,c:[.66,.57,.56]});return L}L.push({x:tank.x+150,y:tank.y-95,z:80,r:330,c:[1.1,.95,.75]},{x:tank.x,y:tank.y-60,z:60,r:230,c:[.42+fieldHit*.9,.3+fieldHit*.6,1.0+fieldHit]});
 for(const r of rings)if(L.length<6)L.push({x:r.x,y:r.y,z:60,r:420,c:hex(r.c).map(v=>v*2.6*(1-r.t/r.l))});if(beam){const m=MUZ();L.push({x:m.x+Math.cos(beam.a)*beam.L,y:m.y+Math.sin(beam.a)*beam.L,z:45,r:330,c:[2.6,1.1,.4]})}for(const q of mines)if(L.length<7)L.push({x:q.x,y:q.y,z:50,r:150,c:[1.6*(q.k%2),.3,.1]});for(const q of lavas)if(L.length<7)L.push({x:q.x,y:q.y,z:50,r:380,c:[2.4,.9,.25]});for(const b of rocks)if(b.cool&&b.heat>.1&&L.length<6)L.push({x:b.position.x,y:b.position.y-10,z:40,r:210,c:[1.5*b.heat,.5*b.heat,.12*b.heat]});for(const q of shells)if(L.length<7)L.push({x:q.x,y:q.y,z:40,r:200,c:hex(COL[q.w])});
 return L};
const RIDGEV=(X=>[[X-50,4],[X-22,-60],[X-4,-121],[X+150,-121],[X+164,-170],[X+168,-231],[X+330,-231],[X+343,-290],[X+352,-341],[X+1900,-341],[X+1900,40],[X-50,40]].map(([x,y])=>({x,y})))(RIDGE),GROUNDV=[{x:-4200,y:0},{x:7000,y:0},{x:7000,y:700},{x:-4200,y:700}];
const SCREE=(()=>{const o=rng(8),L=[];for(let i=0;i<270;i++){const x=-1400+i*25+o()*20,w=5+o()*o()*26,p=[];for(let k=0;k<7;k++){const a=k/7*TAU,m=.8+o()*.35;p.push({x:x+Math.cos(a)*w*m,y:10+i*7%46+Math.sin(a)*w*.5*m})}L.push({v:p,c:{x,y:10+i*7%46},r:w*.6,round:.05,rough:.9,seed:o(),tint:[.72,.72,.74]})}return L})();
const CLIFF=(()=>{const o=rng(5),L=[];for(const[x0,x1,y]of[[RIDGE-46,RIDGE+10,0],[RIDGE+118,RIDGE+172,-120],[RIDGE+300,RIDGE+356,-230],[RIDGE+560,RIDGE+1100,-340]])for(let x=x0;x<x1;x+=20+o()*26){const w=16+o()*30,p=[];for(let k=0;k<8;k++){const a=k/8*TAU,m=.85+o()*.25;p.push({x:x+Math.cos(a)*w*m,y:y-w*.35+Math.sin(a)*w*.8*m})}L.push({v:p,c:{x,y:y-w*.35},r:w*.8,round:.3,rough:2,seed:o()})}return L})();
const skinOf=b=>{const c=Math.cos(b.angle),n=Math.sin(b.angle);return b.skin.map(q=>({x:b.position.x+q.x*c-q.y*n,y:b.position.y+q.x*n+q.y*c}))};
// Gold seams, after the Japanese mending of broken pots. One runs right across the stone and a few finer ones leave it.
// They are old and dull, fixed to the stone, and never gleam. That is left to the Borer's crack. The gold leans towards the colour of the crystal
const GOLD={charge:[.66,.37,.08,1],field:[.66,.40,.28,1],mend:[.45,.41,.17,1]},seamed=new WeakMap();
const seamOf=b=>{let m=seamed.get(b);if(m&&m.k===b.gem&&m.a===b.area)return m;const o=rng((b.seed*1e6|0)+7),c=Math.cos(b.angle),n=Math.sin(b.angle),P=b.vertices.map(q=>{const x=q.x-b.position.x,y=q.y-b.position.y;return[x*c+y*n,y*c-x*n]}),z=Math.sqrt(b.area/Math.PI),g=new Float32Array(72),w=new Float32Array(36);let i=0;
 const out=t=>{const x=Math.cos(t),y=Math.sin(t);let d=z;P.forEach((p,i)=>{const q=P[(i+1)%P.length],ex=q[0]-p[0],ey=q[1]-p[1],k=x*ey-y*ex;if(Math.abs(k)<1e-6)return;const r=(p[0]*ey-p[1]*ex)/k,u=(p[0]*y-p[1]*x)/k;if(r>0&&u>=0&&u<=1)d=r});return[x*d*1.04,y*d*1.04]};
 const W=Math.max(.36,Math.min(.74,z*.011)),put=(p,q,a,e)=>{if(i<18){g.set([...p,...q],i*4);w.set([a*W,e*W],i*2);i++}},t0=o()*TAU,A=out(t0),B=out(t0+Math.PI+(o()-.5)*1.3),hub=[(o()-.5)*z*.5,(o()-.5)*z*.5],M=[A];
 for(const[p,q]of[[A,hub],[hub,B]]){const dx=q[0]-p[0],dy=q[1]-p[1];for(const u of[.36,.68]){const j=(o()-.5)*.34;M.push([p[0]+dx*(u+(o()-.5)*.12)-dy*j,p[1]+dy*(u+(o()-.5)*.12)+dx*j])}M.push(q)}
 for(let k=0;k<6;k++)put(M[k],M[k+1],[.75,1,1.1,1.25,1.1,.9][k],[1,1.1,1.25,1.1,.9,.7][k]);
 // Two finer seams leave the middle for the outline, so the stone looks mended from a few large pieces. Short ones die away inside it
 const th=Math.atan2(B[1]-hub[1],B[0]-hub[0]),ta=Math.atan2(A[1]-hub[1],A[0]-hub[0]),turn=d=>((d%TAU)+TAU)%TAU,gap=turn(ta-th);for(const[p,a]of[[M[3],th+gap*(.4+o()*.2)],[M[o()<.5?2:4],th-(TAU-gap)*(.4+o()*.2)]]){const e=out(a),q=[0,1].map(k=>p[k]+(e[k]-p[k])*(.45+o()*.1)),j=(o()-.5)*.3,x=e[0]-p[0],y=e[1]-p[1];q[0]-=y*j;q[1]+=x*j;put(p,q,.85,.6);put(q,e,.6,.5);
  const h=Math.atan2(y,x)+(o()<.5?-1:1)*(.8+o()*.5),L=z*(.2+o()*.14),v=[q[0]+Math.cos(h)*L,q[1]+Math.sin(h)*L];put(q,v,.5,.3);put(v,[v[0]+Math.cos(h+.5)*L*.6,v[1]+Math.sin(h+.5)*L*.6],.3,.08)}
 for(const k of[1,5]){const p=M[k],q=M[k+1],h=Math.atan2(q[1]-p[1],q[0]-p[0])+(o()<.5?-1:1)*(.8+o()*.6),L=z*(.16+o()*.16);put(p,[p[0]+Math.cos(h)*L,p[1]+Math.sin(h)*L],.55,.1)}
 m={k:b.gem,a:b.area,g,w,n:i,c:[...GOLD[b.gem]]};seamed.set(b,m);return m};
const seamLit=b=>{const m=seamOf(b);m.c[3]=1+1.1*Crystals.swell(calm?0:real,b.seed*997);return m};
const rockLook=b=>{const r=Math.sqrt(b.area/Math.PI),f=b.bound<2;return{c:b.position,a:b.angle,r,round:b.skin?.2:b.ruin?.05:.08,rough:clamp(r*.05,.8,3.4),seed:b.seed,seam:b.gem?seamLit(b):null,mat:KINDS[b.kind].mat,tint:b.ruin?[1.22,1.14,1.02]:b.kind!=='sand'?[1,1,1]:[[1,1,1],[.86,.82,.8],[1.1,1.03,.95],[.95,.8,.72],[.84,.86,.9]][b.look],glow:b.heat>.02?[1,.34,.07,Math.min(1,b.heat)*1.7]:b.bound&&!b.weld?(f?[1,.3,.12,.5]:[1,.62,.18,.22]):0}};
const plainLand=()=>{poly(RIDGEV.map(p=>[p.x,p.y]),'#6d4a30');g.fillStyle='#8a6444';g.fillRect(-4000,0,12000,900)};
const land=ls=>{const home=mode==='title'; // On the title page one volcano stands by itself, with the rocks cleared from in front of it
 const s=cam.s*DPR,H=VH-hudH;{g.save();if(home){const Y=(0-cam.y)*cam.s+H,tall=VH>VW,k=Y*(tall?.12:.082)/186;g.setTransform(k*DPR,0,0,k*.74*DPR,(VW*(tall?.5:.043)-430*k)*DPR,(Y-2)*DPR);Volcano.draw(g,real,{day:H0.day,dusk:.9,far:.62},0)}else{g.setTransform(s*1.05,0,0,s*1.05,(VW/2)*DPR-(cam.x-900)*s*.07,((0-cam.y)*cam.s+H+6)*DPR);Volcano.draw(g,real,H0);}g.restore()}Paint.begin(viewOf(),[]);FAR.forEach((F,l)=>{const k=.14+l*.17,z=s*(.5+l*.2);Paint.view([z,(VW/2)*DPR-(cam.x-900)*s*k-400*z,((0-cam.y)*cam.s+H+6)*DPR]);const X=(VW/2)*DPR-(cam.x-900)*s*k-400*z;for(const b of F)if(!home||VH>VW||X+b.c.x*z+b.r*z>VW*.33*DPR)Paint.stone(b.v,{...b,haze:HAZE[l]})});
 flush();Paint.begin(viewOf(),ls);if(act===HILL){flush();return hillGround(ls)}if(act===WALLS){flush();return wallGround(ls)}if(act===CHASM){flush();return deepGround(ls)}if(act===DAM){flush();return gullyGround(ls)}Paint.stone(RIDGEV,{c:{x:RIDGE+600,y:-150},r:70,rough:5,seed:.37,tint:[.60,.57,.63]});for(const b of CLIFF)Paint.stone(b.v,b);flush();plainGround(ls)};
const box=(a,t,b,u)=>[{x:a,y:t},{x:b,y:t},{x:b,y:u},{x:a,y:u}];
const plainGround=ls=>{for(const p of POOLS){g.fillStyle=grad(0,0,0,p.d,'#3a2c3c','#15101f');g.beginPath();g.moveTo(p.a,2);g.lineTo(p.b,2);for(const[x,y]of[...p.bed].reverse())g.lineTo(x,y+6);g.fill()}
 Paint.begin(viewOf(),ls);const G={c:{x:0,y:0},r:26,rough:2.5,mat:1};Paint.stone(lip.h>RISEH?[{x:RISE+6,y:lip.h},{x:RISE+48,y:lip.h-5},{x:RISE+LIPW-8,y:lip.h+1},{x:RISE+LIPW,y:RISEH},{x:SLOPE[0]-20,y:RISEH},{x:SLOPE[0]+30,y:RISEH+8},{x:SLOPE[1],y:2},{x:SLOPE[1],y:90},{x:RISE-16,y:90},{x:RISE-9,y:-20}]:[{x:RISE,y:RISEH},{x:SLOPE[0]-20,y:RISEH},{x:SLOPE[0]+30,y:RISEH+8},{x:SLOPE[1],y:2},{x:SLOPE[1],y:90},{x:RISE-16,y:90},{x:RISE-9,y:-40}],{c:{x:RISE+600,y:-40},r:60,rough:4,seed:.37,tint:[.95,.9,.86]});Paint.stone([{x:-4200,y:0},...POOLS.flatMap(p=>p.bed.map(([x,y])=>({x,y}))),{x:7000,y:0},{x:7000,y:700},{x:-4200,y:700}],G);
 for(const b of SCREE)if((b.c.x<RISE-40||b.c.x>SLOPE[1]+10)&&!POOLS.some(p=>b.c.x>p.a-34&&b.c.x<p.b+34))Paint.stone(b.v,b);for(const p of POOLS)for(const[e,k]of[[p.a,-1],[p.b,1]])for(let i=-6;i<4;i++){const b=SCREE[(i*13+(e|0)+78)%150],X=e+k*(4+i*(i<0?13:9)),Y=ledge(X)+4+(i&1)*3;Paint.stone(b.v.map(v=>({x:X+(v.x-b.c.x)*1.3,y:Y+(v.y-b.c.y)*1.5})),{...b,c:{x:X,y:Y},r:b.r*1.3})}flush()};
const gullyGround=ls=>{Paint.begin(viewOf(),ls);const{a,c,b,d}=GULLY,G={c:{x:0,y:0},r:26,rough:2.5,mat:1};Paint.stone(box(a-20,6,b+20,900),{...G,tint:[.30,.27,.36],mat:0,c:{x:650,y:300},r:200,rough:3});Paint.stone([{x:-4200,y:0},{x:a-4,y:0},{x:a+4,y:40},{x:a-10,y:200},{x:a+6,y:900},{x:-4200,y:900}],G);Paint.stone([{x:c-4,y:d},{x:b+40,y:d},{x:b+40,y:900},{x:c-14,y:900},{x:c+6,y:d+90}],{...G,tint:[.8,.78,.9]});
 Paint.stone([{x:b+2,y:GULLY.fill+4},{x:b+10,y:GULLY.fill+2},{x:b+34,y:GULLY.fill},{x:b+40,y:0},{x:DRY[0]-14,y:0},{x:DRY[0]+4,y:22},{x:DRY[1]-4,y:22},{x:DRY[1]+14,y:0},{x:5200,y:0},{x:5200,y:900},{x:b+8,y:900},{x:b-6,y:90}],{...G,mat:0,c:{x:b+300,y:80},r:60,rough:3,seed:.37});
 for(const q of SCREE)if(q.c.x<a-30||q.c.x>b+70)Paint.stone(q.v,q);for(const[e,k]of[[a,-1],[b+40,1]])for(let i=0;i<5;i++){const q=SCREE[(i*13+(e|0))%150],X=e+k*(8+i*11),Y=3;Paint.stone(q.v.map(v=>({x:X+(v.x-q.c.x)*1.4,y:Y+(v.y-q.c.y)*1.6})),{...q,c:{x:X,y:Y},r:q.r*1.4})}flush();scrap()};
// A scrap of plate from the thing that fell, with a red stripe on it
const scrap=()=>{g.save();g.translate(944,GULLY.d-9);g.rotate(-.42);g.fillStyle='#07050699';g.beginPath();g.ellipse(-2,15,38,7,0,0,TAU);g.fill();Carriage.put(g,'scrap');g.restore()};
// The reservoir, laid behind the dam in full and over it as a tint
const drawRiver=front=>{if(!river)return;const{b,d}=GULLY,Y=river.lv,w=x=>Y+Math.sin(x*.05+real*1.7)*1.6+Math.sin(x*.023-real)*1.4,L=river.left.filter(p=>p.y>Y);const x0=L.length?L[0].x:b-20;
 g.beginPath();g.moveTo(b+3,d+4);g.lineTo(b+3,w(b));for(let x=b;x>x0;x-=8)g.lineTo(x,w(x));for(const p of L)g.lineTo(p.x,p.y);g.lineTo(L.length?L[L.length-1].x:b,d+4);g.closePath();if(front){g.fillStyle='#4a50d055';g.fill();return}
 g.fillStyle=grad(0,Y,0,d,'#8f8cf0d8','#3436a0e8');g.fill();g.beginPath();for(let x=x0;x<=b;x+=8)x===x0?g.moveTo(x,w(x)):g.lineTo(x,w(x));g.strokeStyle='#dcdcffcc';g.lineWidth=2.5;g.stroke();
 // The fall from the spring, high on the far bank
 if(!river.done){g.save();g.globalCompositeOperation='lighter';for(let i=0;i<5;i++){g.strokeStyle=`rgba(170,185,255,${.16+.05*Math.sin(real*9+i*2)})`;g.lineWidth=7-i;g.setLineDash([22,7]);g.lineDashOffset=-real*(210+i*40);g.beginPath();g.moveTo(b+2,70+i*2);g.quadraticCurveTo(b-12-i*2,80,b-16-i*2,Math.max(Y,84));g.stroke()}g.setLineDash([]);g.restore()}};
const drawLeak=()=>{if(!river)return;const{c,b,fill}=GULLY,P=river.path.filter(p=>p.x<b-10);if(P.length>3&&!river.done&&river.lv<river.out+14){const s=P[0].x<P[P.length-1].x?[...P].reverse():P;g.save();g.globalCompositeOperation='lighter';g.lineJoin=g.lineCap='round';for(const[w,a]of[[9,.16],[3.5,.6]]){g.strokeStyle=`rgba(175,195,255,${a})`;g.lineWidth=w;g.setLineDash([16,9]);g.lineDashOffset=-real*120;g.beginPath();s.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));const e=s[s.length-1];g.quadraticCurveTo(c-16,e.y,c-26,e.y+70);g.lineTo(c-32,420);g.stroke()}g.setLineDash([]);g.restore()}
 g.save();g.setLineDash([12,9]);g.strokeStyle='#9ff0c0cc';g.lineWidth=2.5;g.beginPath();g.moveTo(c+10,fill);g.lineTo(b+2,fill);g.stroke();g.setLineDash([]);g.fillStyle='#9ff0c0';g.font=`600 ${14/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='right';g.fillText('Fill to here',b-14,fill-8);g.restore();
 // The channel carries water once it is reached
 if(river.done){const k=Math.min(1,(river.fl=(river.fl||0)+.006));g.fillStyle='#8f9cf8';g.beginPath();g.ellipse(b+40+k*200,-2,k*210,4+Math.sin(real*3),0,0,TAU);g.fill()}};
// Water is laid over the rocks so that whatever has sunk is seen through it
// The shallows are nearly clear, so the bed shows through them, and the colour gathers with depth
// The old computer. It was thrown clear when the Wedge came down and lies sunk in the high ground behind the songs. Small, dark and easy to miss, but for a glint off the glass and a cable end in the dust
const PDPX=2950,PDPAT=[PDPX+15,RISEH-12,.165,.10];let tape={},tapeOn=0,tapeN=0,tapeP=null,tapeT=0,pdpSaid=0,deskCam=null;try{tape=JSON.parse(localStorage.art0tape||'{}')||{}}catch{}
const keepTape=o=>{tape={...tape,...o};try{localStorage.art0tape=JSON.stringify(tape)}catch{}},pdpHere=()=>act===PLAIN||act===2||act===3,
 overPdp=p=>pdpHere()&&Math.hypot(p.x-PDPX-10,p.y-RISEH+16)<Math.max(36,26/cam.s);
const drawPdp=ls=>{if(mode==='title'||!pdpHere()||Math.abs(cam.x-PDPX)>VW/cam.s*.5+700)return;const w=Machine.work();if(!w.done())w.warm();if(Math.abs(cam.x-PDPX)>VW/cam.s*.5+130)return;const Y=RISEH,X=PDPX,[mx,my,mk,ma]=PDPAT;
 if(w.done()){g.save();g.beginPath();g.rect(X-130,Y-130,260,131);g.clip();g.save();g.translate(X-27,Y+15);g.rotate(-.21);g.scale(.29,.29);Machine.cabinets(g,.7);g.restore();
  g.save();g.translate(mx,my);g.rotate(ma);g.scale(mk,mk);Machine.draw(g,{t:real,on:0,lit:tape.power?1:0,dust:1,dim:.42,calm,live:[],small:1,ac:Math.floor(real*3)*40503&0o777777,pc:Math.floor(real*4)*13&0o7777});g.restore();g.restore();
  // Nothing can be read at this size. Dead, the glass only catches the light now and then. Once the program runs there are a few points on it
  const P=tape.loaded?[[-5,2],[-2.5,-1],[0,-4],[2.5,-1],[5,-4]]:tape.seen?[[-4,-3],[0,1],[3,-2]]:[];P.forEach(([x,y],i)=>{const k=calm?.8:.55+.45*Math.sin(real*5-i*1.1),q=Math.max(.75,.9/cam.s);Carriage.glow(g,mx+x,my+y,q*6,'#a6df72',k*.5);g.globalAlpha=k;disc(mx+x,my+y,q,'#dcecff');g.globalAlpha=1});
  const hot=probing&&overPdp(aim),k=hot?.9:P.length?0:calm?.5:Math.max(0,Math.sin(real*.9+tank.x*.011))**14;if(k>.02){const x=mx+5,y=my-6.5,q=Math.max(3.2,4/cam.s);g.save();g.globalCompositeOperation='lighter';Carriage.glow(g,x,y,q*2.6,'#ffe3b8',k*.75);g.globalAlpha=k;g.fillStyle='#fff3dc';g.beginPath();for(const[a,b]of[[q*1.9,q*.16],[q*.16,q*1.3]]){g.moveTo(x-a,y);g.quadraticCurveTo(x,y,x,y-b);g.quadraticCurveTo(x,y,x+a,y);g.quadraticCurveTo(x,y,x,y+b);g.quadraticCurveTo(x,y,x-a,y)}g.fill();g.restore()}}
 if(Paint.ok){Paint.begin(viewOf(),ls);PDPROCK.forEach(([v,o])=>Paint.stone(v,o));flush()}
 if(w.done()){Machine.wire(g,[mx+15,my+12,mx+26,Y-3,mx+30,Y+1,mx+46,Y-3],'#6d625c',1.9);Carriage.glow(g,mx+47,Y-3.2,2.6,'#d9b26a',.5)}};
const PDPROCK=(()=>{const q=rng(41);return[[-62,34,15],[-42,40,22],[-17,30,13],[5,24,7],[37,24,9],[-30,16,7],[24,12,5]].map(([x,w,h])=>{const P=[];for(let i=0;i<9;i++){const a=i/9*TAU;P.push({x:PDPX+x+Math.cos(a)*w*.55*(.88+q()*.2),y:RISEH+4-h*.3+Math.sin(a)*h*.66*(.88+q()*.2)})}return[Vertices.hull(P),{c:{x:PDPX+x,y:RISEH-h*.3},a:0,r:Math.min(w,h)*.55,round:.1,rough:1.2,seed:q(),mat:0,tint:[.72,.66,.66],glow:0}]})})();
// The Probe opens it, and the view goes all the way in. The world waits
const deskOut=()=>{$('desk').hidden=true;document.body.classList.remove('desk');if(deskCam)cam=deskCam;deskCam=null;closeCard();hudShow();if(tape.loaded&&!tape.told){keepTape({told:1});say(act===2?'ART-0 has a new tool. Tape sings to the '+FOLK.many+' by itself':'ART-0 has the tune now. Somebody ought to hear it',4.5)}};
const sitDown=()=>{if(mode!=='play'||over||hyper)return;if(Math.abs(tank.x-PDPX)>185)return say('There is a machine in there. Bring ART-0 closer',3);audio();drive=0;setProbe(false);card.back='play';card.at=performance.now();mode='card';$('tip').hidden=true;$('desk').hidden=false;document.body.classList.add('desk');deskCam={...cam};machine('probe',.75);const[mx,my,mk,ma]=PDPAT,H=VH-hudH;
 Console.open({from:{x:(mx-cam.x)*cam.s+VW/2,y:(my-cam.y)*cam.s+H,s:mk*cam.s,a:ma},audio,ac:()=>ac,out:()=>ac&&fxOut(),room:()=>ac&&inCave(),ships:SHIPS,saved:tape,save:keepTape,done:deskOut,world:(c,e)=>{if(e>.74)return;const s=c.s/mk;cam={...cam,s,x:mx-(c.X-VW/2)/s,y:my-(c.Y-H)/s};draw()}})};
// ART-0's copy of the tape. While it runs, ART-0 answers each song by itself, one Chime to a note. If nothing has been asked, the Cairns are played the tune
const playTune=()=>{const L=[],c=Machine.cpu((s,t)=>{if(L.length<40)L.push([s,t])});c.load(Machine.MENDED,tape.tune||Machine.TUNE);c.start(0);for(let t=.1;t<6.4;t+=.1)c.run(t);for(const[s,t]of L)after(t+.15,()=>{if(act===2&&tapeOn)for(let k=0;k<5;k++)if(s>>k&1){const a=aliens[k%aliens.length];a.sing=.5;strike(a,Machine.STONES[k],.9,.13,HUES[k])}})};
const setTape=v=>{tapeOn=v;tapeP=null;hudShow();machine('latch',.5);if(v&&!phrase.length&&!song&&!timers.length)playTune();say(v?'The tape is running. ART-0 will sing for you':'The tape has stopped. The Chimes are yours again',2.6)};
const stepTape=()=>{if(act!==2||!tapeOn)return;if(phrase!==tapeP){tapeP=phrase;tapeN=answer.length;tapeT=T+.8}if(!phrase.length)return;if(song){tapeN=answer.length;tapeT=Math.max(tapeT,T+.5);return}if(T<tapeT||over)return;
 // A Chime can be knocked off its way. Then the tape waits, and takes up again from the last note they heard
 if(tapeN>=phrase.length){if(T-tapeT>3){tapeN=answer.length;tapeT=T}return}if(shells.some(s=>s.w==='chime'||s.id==='chime')&&T-tapeT<2)return;
 const p={x:tank.x+270,y:BANDS[phrase[tapeN]].y};shoot('chime',p);tapeN++;tapeT=T+.45};
const water=()=>{const day=H0.day||0,d=H0.dusk||0;for(const p of POOLS){if((p.b-cam.x)*cam.s<-VW||(p.a-cam.x)*cam.s>VW)continue;const B=p.bed,w=x=>SEA+Math.sin(x*.07+real*1.9)*1.1+Math.sin(x*.031-real*1.2)*1+heave(x);
 const e0=B[0][0]+(B[1][0]-B[0][0])*SEA/B[1][1],n=B.length-1,e1=B[n][0]-(B[n][0]-B[n-1][0])*SEA/B[n-1][1],lap=Math.sin(real*.9)*2.5;
 // Stone stays dark where the water has just been
 g.lineCap='round';g.lineJoin='round';for(const[e,k]of[[e0,-1],[e1,1]])for(const[o,a]of[[22,.20],[13,.26],[6,.3]]){g.strokeStyle=`rgba(14,10,22,${a})`;g.lineWidth=8;g.beginPath();for(let x=e+k*o,i=0;i<7;i++){const X=x-k*i*(o+14)/6;g.lineTo(X,ledge(X)+3)}g.stroke()}
 const shape=()=>{g.beginPath();for(let x=e0-lap;x<=e1+lap;x+=6)g.lineTo(x,w(x));for(const[x,y]of[...B].slice(1,-1).reverse())g.lineTo(x,y+3);g.closePath()};
 g.save();shape();g.clip();const q=g.createLinearGradient(0,SEA,0,p.d+4);q.addColorStop(0,'rgba(132,140,214,.20)');q.addColorStop(.16,'rgba(92,98,186,.36)');q.addColorStop(.5,'rgba(46,48,126,.66)');q.addColorStop(1,'rgba(13,12,46,.90)');g.fillStyle=q;g.fillRect(p.a,0,p.b-p.a,p.d+10);
 // Depth is felt from the side as well, so the middle is darker than the banks
 const m=g.createLinearGradient(p.a,0,p.b,0);m.addColorStop(0,'rgba(8,8,34,0)');m.addColorStop(.38,'rgba(8,8,34,.34)');m.addColorStop(.62,'rgba(8,8,34,.34)');m.addColorStop(1,'rgba(8,8,34,0)');g.fillStyle=m;g.fillRect(p.a,0,p.b-p.a,p.d+10);
 g.globalCompositeOperation='lighter';
 // Light bent by the ripples moves over the shallow bed
 g.lineWidth=1.1;for(let i=0;i<26;i++){const x=p.a+(i+.5)*(p.b-p.a)/26+Math.sin(real*.8+i*2.1)*5,y=ledge(x)-1;if(y<SEA+2||y>46)continue;g.strokeStyle=`rgba(190,190,255,${.22*(1-y/46)*(.5+.5*Math.sin(real*1.7+i*1.3))})`;g.beginPath();g.moveTo(x-9,ledge(x-9)-1);g.quadraticCurveTo(x,y-3,x+9,ledge(x+9)-1);g.stroke()}
 // The surface is seen at a low angle, so it carries a thin band of sky
 const t=g.createLinearGradient(0,SEA-2,0,SEA+13);t.addColorStop(0,`rgba(${150+d*90|0},${140+d*40|0},${205-d*70|0},${.34+day*.12})`);t.addColorStop(1,'rgba(120,120,200,0)');g.fillStyle=t;g.fillRect(p.a,0,p.b-p.a,24);
 for(let i=0;i<8;i++){const y=SEA+2.5+i*i*.22,l=26-i*1.5,x=p.a+((i*71+real*(7+i*1.5))%(p.b-p.a+60))-30;g.fillStyle=`rgba(${185+d*70|0},${170+d*30|0},${235-d*95|0},${.20-i*.018})`;g.beginPath();g.ellipse(x,y,l,.9,0,0,TAU);g.fill()}g.restore();
 g.beginPath();for(let x=e0-lap;x<=e1+lap;x+=6)g.lineTo(x,w(x));g.strokeStyle='rgba(206,206,246,.55)';g.lineWidth=1.3;g.stroke();
 // A little froth where it laps the bank
 for(const[e,k]of[[e0-lap,1],[e1+lap,-1]]){g.strokeStyle='rgba(232,228,250,.5)';g.lineWidth=2;g.beginPath();g.moveTo(e,w(e)-.5);g.lineTo(e+k*9,w(e+k*9)-.5);g.stroke()}}};
const LX=-.5,LY=-.86;
const drawRock=b=>{const v=b.vertices,c=LOOK[b.look],n=v.length,ca=Math.cos(b.angle),sa=Math.sin(b.angle),r=Math.sqrt(b.area)*.16,ox=(b.seed-.5)*r*2,oy=(b.seed*7%1-.5)*r*2,cx=b.position.x+ox*ca-oy*sa,cy=b.position.y+ox*sa+oy*ca;
 for(let i=0;i<n;i++){const a=v[i],d=v[(i+1)%n],ex=d.x-a.x,ey=d.y-a.y,l=Math.hypot(ex,ey)||1,k=(ey*LX-ex*LY)/l;g.fillStyle=g.strokeStyle=shade(c,1+k*.42);g.lineWidth=.8;g.beginPath();g.moveTo(cx,cy);g.lineTo(a.x,a.y);g.lineTo(d.x,d.y);g.closePath();g.fill();g.stroke()}
 for(let i=0;i<n;i++){const a=v[i],d=v[(i+1)%n],ex=d.x-a.x,ey=d.y-a.y,l=Math.hypot(ex,ey)||1;if((ey*LX-ex*LY)/l>.45){g.strokeStyle='#e9b59a';g.lineWidth=2;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(d.x,d.y);g.stroke()}}
 if(b.bound){const f=b.bound<2;g.strokeStyle=f?'#ff7a3a':'#a99bff';g.lineWidth=4;g.beginPath();v.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();g.globalAlpha=.25;g.fillStyle='#a99bff';g.fill();g.globalAlpha=1;g.stroke()}};
// Aliens are cairns of dark river slate. Glow goes down first, the stones are queued for the lit pass.
// The Cairns' bodies, carvings and eyes are all in cairns.js. This says where each one is and how it feels
// At first the Cairns are shapes and eyes in the dark. They are seen more clearly as they come to trust you, and best when they sing.
let gloom=.5;const GIFT=[[[-33,11],[-35,2],[-26,-9],[-6,-13],[19,-11],[33,-4],[36,6],[29,12]],[[-25,12],[-29,1],[-21,-11],[-2,-15],[17,-12],[27,-2],[23,11]],[[-27,7],[-28,-2],[-15,-8],[9,-10],[26,-6],[27,4],[15,8]],[[-16,11],[-20,0],[-13,-11],[3,-14],[16,-8],[19,3],[13,11]],[[-9,9],[-13,1],[-9,-9],[1,-13],[10,-9],[13,1],[9,9]]],GY=[-11,-35,-53,-73,-96],GX=[0,3,-2,2,0];
// The reward. One stone from each of them, cut like their own, each set down with a small settle. The dark one goes on last, as it does on a Cairn
const drawGift=ls=>{const X=tank.x-128,S=.94;cine.set??=[];Hard.shadow(g,X-4,2,44*S,.9);Paint.begin(viewOf(),ls);for(let i=0;i<cine.cairn;i++){const t=clamp((real-(cine.set[i]??=real))/.45,0,1),d=-(1-t*t)*16,a=[-.02,.05,-.06,.09,.02][i]+Math.sin(t*9)*(1-t)*.09,c=Math.cos(a),n=Math.sin(a),x=X+GX[i]*S,y=GY[i]*S+d,k=i===4?.34:[.98,.9,1.04,.94][i];Paint.stone(GIFT[i].map(([u,v])=>({x:x+(u*c-v*n)*S,y:y+(u*n+v*c)*S})),{c:{x,y},a,r:15*S,round:.07,rough:.5,seed:i*.17+.3,mat:7,tint:[k,k*.97,k*.95],glow:[0,0,0,0]})}flush()};
const murk=()=>cine?.k==='song'||cine?.k==='end'?.04:act<2?.5:act===2?lerp(.16,.46,clamp(fear/75,0,1)):act===3?.16:act>=HILL?.06:.1;
// Great Mis, the elder, whose stone has sodalite in it. A slight deep blue, and nobody else has it
let BLUE=0;
const drawStones=(a,x,y,s,up,col,sing,shape,tremble,gone,carry,mood,more)=>{const m=mood||(tremble||carry?'scared':sing>.15?'sing':'look'),e=glows.length?glows[glows.length-1]:{x:tank.x,y:tank.y-50},X=x;
 // The shadow stays on the ground when they jump or climb. The higher they are, the smaller, softer and fainter it gets
 const floor=Math.max(y,more?.base??(mode==='title'?0:Math.min(0,ledge(x)))),high=floor-y;if(!gone&&high<110)Hard.shadow(g,X-3*s,floor+1,54*s*(1-.4*Math.min(1,high/60)),.75*(1-high/110),Math.min(1,high/50));
 Cairns.add({x:X,y,s,lift:high,key:keyOf(shape),knock:a&&a.hitAt!=null&&!gone?swing(a):0,t:calm?0:mode==='title'?real*.3:real,up,col,sing:m==='sing'?Math.min(1,sing):0,mood:m,carry:carry||0,gone,walk:a&&(a.going||a.walk)?1:0,phase:x*.244/s,gaze:[clamp((e.x-x)/260,-1,1),clamp((e.y-y+44*s)/260,-1,1)],dark:gloom*(1-.45*clamp(sing||0,0,1)),cower:tremble?1:0,sway:act===2&&mode!=='title'||cine?.k==='song'?1:0,...more})};
const folk=ls=>Cairns.render(g,{plain:!Paint.ok,paint:L=>{Paint.begin(viewOf(),ls);for(const[v,o]of L)Paint.stone(v,o);flush()}});
// The carriage is painted once at high resolution, with worn paint, grime and two-sided light.
const P2=(q,p,c)=>{q.fillStyle=c;q.beginPath();p.forEach((a,i)=>i?q.lineTo(...a):q.moveTo(...a));q.closePath();q.fill()},GR=(q,y0,y1,...c)=>{const k=q.createLinearGradient(0,y0,0,y1);c.forEach((v,i)=>k.addColorStop(i/(c.length-1),v));return k};
// How hard the rock leans on each part of the field, from left to right over the top. It gives a little, bulges where nothing presses, and rings when a load comes or goes
const RIB=49,ribs=Array.from({length:RIB},()=>({f:0,x:0,v:0,w:0}));let ribN=0;
const stepRibs=()=>{if(mode==='title'||cine)return;if(ribN++%5===0){const cy=PIV+tank.y,L=live().filter(b=>Math.abs(b.position.x-tank.x)<700);for(const r of ribs)r.w=0;
  for(const b of L){if(b.bounds.min.x>tank.x+FIELD+8||b.bounds.max.x<tank.x-FIELD-8||b.bounds.min.y>tank.y-4||b.bounds.max.y<cy-FIELD-8)continue;let d=1e9,a=0;const V=b.vertices;for(let i=0;i<V.length;i++){const p=V[i],q=V[(i+1)%V.length],ex=q.x-p.x,ey=q.y-p.y,t=clamp(((tank.x-p.x)*ex+(cy-p.y)*ey)/(ex*ex+ey*ey||1),0,1),X=p.x+ex*t-tank.x,Y=p.y+ey*t-cy,D=Math.hypot(X,Y);if(D<d){d=D;a=Math.atan2(X,-Y)}}
   if(d>FIELD+6||Math.abs(a)>2)continue;const R=Math.sqrt(b.area)*.5;let m=b.area*KINDS[b.kind].dens;for(const c of L)if(c!==b&&c.position.y<b.position.y-8&&Math.abs(c.position.x-b.position.x)<R+Math.sqrt(c.area)*.25)m+=c.area*KINDS[c.kind].dens*.7;
   const w=clamp(m/15000,.12,1)*(.45+.55*Math.max(0,Math.cos(a)));for(let i=0;i<RIB;i++){const u=(i/(RIB-1)*2-1)*2.1-a;ribs[i].w=Math.max(ribs[i].w,w*Math.exp(-u*u/.022))}}}
 const all=ribs.reduce((v,r)=>v+r.w,0)/RIB;ribs.forEach((r,i)=>{const goal=r.w-Math.min(.55,all*1.3)*(1-r.w),L=ribs[Math.max(0,i-1)],N=ribs[Math.min(RIB-1,i+1)];r.v+=((goal-r.x)*150+(L.x+N.x-2*r.x)*260)*DT;r.v*=.9;r.f=lerp(r.f,r.w,.12)});for(const r of ribs)r.x=clamp(r.x+r.v*DT,-1.2,1.4)};
const drawField=()=>Hard.field(g,{ribs:mode==='play'||mode==='card'?ribs:null,x:tank.x,y:PIV+tank.y,r:FIELD,ground:tank.y,power:field,hit:fieldHit,t:calm?0:real});
// The ship is drawn in ship.js. Its legs come down on the way in and fold away once it has left
const drawShip=()=>{if(cine?.k!=='land'||!Carriage.parts())return;const t=cine.t,h=shipAt(t);if(h>2600)return;const dip=t>LAND.down&&t<LAND.down+.9?Math.sin((t-LAND.down)/.9*Math.PI)*7:0,cut=LAND.set+.5,top=-h-172+dip;
 Ship.draw(g,{x:tank.x,h,dip,burn:burn(t),gear:t<LAND.down?ease((t-1.3)/1.5):1-ease((t-LAND.up-.7)/1.4),cable:t>=LAND.lower-.1&&t<cut+.9?[top,t<cut?-slung(t)-46:lerp(-46,top,ease((t-cut)/.8))]:null,strobe:Math.sin(t*7)>.7,lamps:t<LAND.up+2?1:0,main:ease((t-LAND.up-1.4)/1.2)})};
// On the title page the gun sits in the gloom, lamp out and field down
let dim=null;const quietTank=()=>{const k=cam.s*DPR*.84,w=300,h=170;dim??=document.createElement('canvas');dim.width=Math.ceil(w*k);dim.height=Math.ceil(h*k);const q=dim.getContext('2d');q.setTransform(k,0,0,k,120*k,150*k);Hard.machine(q,{x:0,y:0,up:0,tilt:tank.tilt,a:-.12,kick:0,roll:0,lamp:0,beacon:false,flare:9});q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-atop';q.fillStyle='#0f0a14';q.globalAlpha=.66;q.fillRect(0,0,dim.width,dim.height);g.drawImage(dim,tank.x-120*.84,tank.y-150*.84,w*.84,h*.84)};
// The lamp sends three short, three long, three short, in step with the recording. Each pair is a start and a length, in units of .066 s
const SOS=[[0,1],[2,1],[4,1],[8,3],[12,3],[16,3],[22,1],[24,1],[26,1]],keyed=t=>SOS.some(([a,l])=>t>=a*.066&&t<(a+l)*.066);
const drawTank=()=>{if(hyper)return;if(mode==='title')return quietTank();const up=cine?.k==='land'?slung(cine.t):0,blink=cine?.k==='intro'&&cine.t>5.2&&cine.t<7.25;
 Hard.machine(g,{x:tank.x,y:tank.y,up,tilt:tank.tilt,a:tank.a,kick:tank.kick,roll:tank.roll,lamp:blink||singing()?0:1,dim:singing()?.45:0,beacon:blink?keyed(cine.t-5.38):Math.sin(real*3)>.6,flare:blink?60:9});if(!singing()&&(cine?.k!=='land'||cine.t>LAND.set+.5))drawField()};
const outline=(b,c,w)=>{g.strokeStyle=c;g.lineWidth=w/cam.s;g.beginPath();b.vertices.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.closePath();g.stroke()};
const arrow=(p,c,n)=>{g.fillStyle=c;p.forEach((q,i)=>{g.globalAlpha=clamp(1.1-i/p.length*.55,.3,1);g.beginPath();g.arc(q.x,q.y,2.4/Math.sqrt(cam.s),0,TAU);g.fill()});g.globalAlpha=1;const e=p[p.length-1];if(!e)return;g.strokeStyle=c;g.lineWidth=2.5/cam.s;g.beginPath();g.arc(e.x,e.y,11/cam.s,0,TAU);g.stroke();if(n){disc(e.x,e.y,11/cam.s,c);g.fillStyle='#1a1210';g.font=`700 ${14/cam.s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='center';g.fillText(n,e.x,e.y+5/cam.s)}};
const COL={borer:'#f3e7d0',melter:'#ff7a3a',mine:'#ffcf8a',breaker:'#ff8a5c',glue:'#f0b840',hush:'#d8d0ff',glow:'#ffd166',call:'#9ff0c0',pulse:'#a99bff',chime:'#ffd166'};
const ghost=(w,p,n)=>{if(!n&&w!=='chime'){const m=MUZ();g.strokeStyle='#f3e7d0';g.globalAlpha=.4;g.lineWidth=1.5/cam.s;if(w!=='borer'){g.setLineDash([5/cam.s,7/cam.s]);g.beginPath();g.moveTo(m.x,m.y);g.lineTo(p.x,p.y);g.stroke()}const k=9/cam.s;g.setLineDash([]);g.globalAlpha=.9;g.beginPath();g.moveTo(p.x-k,p.y);g.lineTo(p.x+k,p.y);g.moveTo(p.x,p.y-k);g.lineTo(p.x,p.y+k);g.stroke();g.globalAlpha=1}if(w==='pulse'){const m=MUZ(),a=aimAngle(w,p);g.fillStyle='#a99bff';g.globalAlpha=.16;g.beginPath();g.moveTo(m.x,m.y);g.arc(m.x,m.y,300,a-.55,a+.55);g.fill();g.globalAlpha=1;if(n)arrow([{x:m.x+Math.cos(a)*200,y:m.y+Math.sin(a)*200}],COL.pulse,n);return}
 if(w==='borer')return boreAim(p);const L=path(w,p);arrow(L,COL[w],n);const e=L[L.length-1];if(e&&!n&&(w==='breaker'||w==='mine')){g.globalAlpha=.13;disc(e.x,e.y,w==='breaker'?42:63,COL[w]);g.globalAlpha=1}};
// Nothing shows of a stone the Cairns are about to throw but a soft shade where it will land. It gathers on the turn before, and draws in and darkens as the stone comes down
const shadeOn=(x,y,rx,ry,a)=>{g.translate(x,y);g.scale(1,ry/rx);const f=g.createRadialGradient(0,0,0,0,0,rx);for(const[t,v]of[[0,1],[.45,.94],[.66,.6],[.84,.2],[1,0]])f.addColorStop(t,`rgba(10,5,12,${a*v})`);g.fillStyle=f;g.fillRect(-rx,-rx,rx*2,rx*2)};
// The shade lies on each stone that is open to the sky under it, softest at its rim, and on the ground where there is no stone
const drawShade=(q,k,A)=>{const w=q.r*lerp(1.7,1.05,k);if(!q.on||real-q.seen>.25){q.seen=real;const R=q.r*1.75,L=live().filter(b=>!b.thrown&&b!==q.b&&b.bounds.max.x>q.x-R&&b.bounds.min.x<q.x+R),M=new Map();let low=0,up=1e4;for(let i=0;i<25;i++){const x=q.x+(i/12-1)*R;let y=ledge(x)-gravelAt(x),o=null;for(const b of L){const t=topAt(b,x);if(t<y){y=t;o=b}}if(o){if(!M.has(o)||M.get(o)>y)M.set(o,y)}else low++;if(Math.abs(i-12)<7)up=Math.min(up,y)}q.on={M,low,up}}
 if(q.on.low){g.save();shadeOn(q.x,ledge(q.x)+3,w*1.25,11,A);g.restore()}
 for(const[b,y]of q.on.M){const c=b.position;g.save();g.beginPath();b.vertices.forEach((p,i)=>{const X=lerp(p.x,c.x,.02),Y=lerp(p.y,c.y,.02);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.clip();shadeOn(q.x,y,w*1.35,q.r*lerp(1.9,1.7,k),A);g.restore()}};
const drawNext=()=>{if(nextStone?.n<=1&&turns()){nextStone.in=Math.min(1,(nextStone.in||0)+.02);drawShade(nextStone,0,.5*nextStone.in)}
 falling=falling.filter(q=>{if(!rocks.includes(q.b))return false;drawShade(q,q.k,(.5+.4*q.k)*(1-q.out));const h=q.on.up-q.b.bounds.max.y;q.k=Math.max(q.k,clamp(1-h/820,0,1));if(h<8||q.b.speed<1)q.out+=.08;return q.out<1})};
let grain=null;const draw=()=>{if(scan)tube();g.setTransform(DPR,0,0,DPR,0,0);sky();const s=cam.s,k=calm?0:shake;jx=(Math.random()-.5)*k;jy=(Math.random()-.5)*k;g.translate(VW/2+jx,VH-hudH+jy);g.scale(s,s);g.translate(-cam.x,-cam.y);
 const ls=lights();if(Paint.ok)land(ls);else plainLand();
 if(mode!=='title'&&act===2){for(const[i,b]of BANDS.entries()){g.globalAlpha=.15;g.fillStyle=b.c;g.fillRect(tank.x-120,b.y-46,1700,92);g.globalAlpha=1;const x=Math.max(tank.x-110,cam.x-VW/2/s+10/s);g.fillStyle='#1a1210';g.fillRect(x,b.y-12/s,64/s,24/s);g.fillStyle=b.c;g.font=`600 ${14/s}px -apple-system,BlinkMacSystemFont,system-ui,sans-serif`;g.textAlign='left';g.fillText(b.n,x+8/s,b.y+5/s)}
  if(answer.length)answer.forEach((k,i)=>disc(tank.x+20+i*34,-110,9,BANDS[k].c))}
 for(const a of aliens)drawStones(a,a.x+(a.fx||0),a.y+(a.fx?ledge(a.x+a.fx)-ledge(a.x):0)+(a.fy||0),a.s,a.up*(1-.5*(a.cw||0)),a.c,a.sing,a.shape,act===2&&fear>60||cine?.k==='intro'&&cine.t>7,a.gone,a.arm||(cine?.k==='intro'&&cine.t>7.8?1:0),cine?.k==='end'&&a.walk||a.joy?'happy':a.sing>.1&&a.c!=='#ff7a3a'?'sing':glows.length&&act===2&&fear<75?'happy':a.run&&a.run.st!==4?'scared':a.face,{...(a.run?{lean:a.ln||0,walk:a.mv||a.going?1:0,dark:Math.min(.85,gloom+.3*(a.cw||0))}:{}),...(a.i===1&&BLUE?{blue:BLUE}:{}),...(a.reach?{reach:a.reach}:{})});
 if(mode==='title'&&Paint.ok)nameScene(ls);
 if(act===0&&mode!=='title')drawStones(0,1530,-120,.55,.5,'#ffd166',0,KID,0,0,0,'look',{base:-120});
 folk(ls);
 if(song?.o){const o=song.o,b=BANDS[o.k],t=ease(o.t/.35),x=lerp(o.x,1180,t),y=lerp(o.y,b.y,t);g.globalAlpha=.3;g.fillStyle=b.c;g.fillRect(tank.x-120,b.y-46,1700,92);disc(x,y,46,b.c);g.globalAlpha=1;disc(x,y,20,b.c)}
 if(act===2&&line<3){const x=LINES[line]+62;for(let i=-2;i<3;i++){g.globalAlpha=.3+.15*Math.sin(real*3+i);disc(x+i*11,-7,15,'#a99bff');g.globalAlpha=1;disc(x+i*11,-5,5.5,'#e2dcff')}}
 if(act&&act<=PLAIN&&tank.x<EXIT+420){g.globalAlpha=clamp((EXIT+420-tank.x)/420,0,1);g.fillStyle=grad(EXIT-150,0,EXIT+190,0,'#ffc27a00','#ffc27a2a','#ffc27a00');g.beginPath();g.moveTo(EXIT-130,-2200);g.lineTo(EXIT+20,-2200);g.lineTo(EXIT+190,0);g.lineTo(EXIT-150,0);g.fill();g.globalAlpha=1}
 g.lineJoin='round';g.fillStyle=g.strokeStyle='#0d0808';
 if(child&&!child.free)drawStones(0,child.x,0,.62,.35,child.flash?'#ff7a3a':'#ffd166',0,child.shape,1,0,0,'scared');if(child?.free)drawKid(ls);
 drawUnsung();drawRim();if(act>=CHASM-1)Wreck.warm();if(act===CHASM)drawDeep();
 folk(ls);
 drawGravel(ls);if(Paint.ok){Paint.begin(viewOf(),ls);for(const b of rocks)Paint.stone(b.skin?skinOf(b):b.vertices,rockLook(b));flush()}else{rocks.forEach(drawRock)}if(act===DAM){drawRiver(1);drawLeak();drawDry();drawTank();drawDrone()}else if(act===HILL){drawHill(ls);drawTank()}else if(act===WALLS){drawWall();drawTank()}else if(act===CHASM){drawTank();if(deep?.stair?.b)for(const b of deep.stair.b)if(!b.set)for(const u of[-26,26])Carriage.rope(g,b.position.x+u,b.bounds.min.y-900,b.position.x+u,b.bounds.min.y);if(deep)Wreck.marks(g,{px:1/cam.s,t:real,st:deep.st,cut:deep.cut})}else{drawPdp(ls);drawShip();drawTank();water()}
 if(cine?.cairn)drawGift(ls);
 if(mode==='play')drawNext();
 if(beam){const m=MUZ(),c=Math.cos(beam.a),n=Math.sin(beam.a),f=.85+Math.random()*.3,k=Math.min(1,beam.t*6,(1.5-beam.t)*10+.2);g.save();g.globalCompositeOperation='lighter';g.lineCap='round';Carriage.ray(g,m.x,m.y,beam.a,GUN,beam.L,k,calm?0:real);g.restore()}
 drawMotes();drawHoles();drawStrays();drawLava();blobs();drawFaults();drawGems();drawGentle();drawFright(ls);
 for(const q of mines)Carriage.mine(g,q.x,q.y,q.k%2);
 {const m=MUZ();for(const q of shells){if(!q.out){if(Math.hypot(q.x-m.x,q.y-m.y)<GUN)continue;q.out=1}if(q.w!=='glue'){Carriage.shell(g,q,COL[q.w]);continue}const a=Math.atan2(q.vy,q.vx),n=q.x*3+q.y|0;Carriage.resin(g,q.x,q.y,3.4,0,n,a,2.3);Carriage.resin(g,q.x-Math.cos(a)*13,q.y-Math.sin(a)*13,1.7,0,n+1,a,3.4)}}
 for(const p of parts){const k=1-p.t/p.l;if(p.wet){g.globalAlpha=.8;g.strokeStyle=p.c;g.lineWidth=p.r*1.7;g.lineCap='round';g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);g.stroke();continue}if(p.soft){const r=p.r*(2+p.t*3),q=g.createRadialGradient(p.x,p.y,0,p.x,p.y,r);q.addColorStop(0,p.c);q.addColorStop(1,p.c+'00');g.globalAlpha=k*.3;disc(p.x,p.y,r,q);continue}p.gem?Crystals.chip(g,p,k):Carriage.bit(g,p,k)}g.globalAlpha=1;
 for(const r of rings)Carriage.ring(g,r,Math.min(1,r.t/r.l));g.globalAlpha=1;
 if(mode==='play'&&probing){const b=hitAt(aim.x,aim.y);if(b&&b!==scan?.b)outline(b,KINDS[b.kind].c,2)}
 if(scan&&rocks.includes(scan.b)){const b=scan.b,m=MUZ(),t=Math.min(1,(real-scan.t)/.35),X=lerp(m.x,b.position.x,t),Y=lerp(m.y,b.position.y,t);g.globalAlpha=.6;g.setLineDash([3,6]);g.strokeStyle=KINDS[b.kind].c;g.lineWidth=1.5;g.beginPath();g.moveTo(m.x,m.y);g.lineTo(X,Y);g.stroke();g.setLineDash([]);g.globalAlpha=1;disc(X,Y,5,'#f3e7d0');disc(X,Y,2.5,KINDS[b.kind].c);if(t>=1){outline(b,KINDS[b.kind].c,3);const h=b.bounds.max.y-b.bounds.min.y,y=b.bounds.min.y+h*(.5+.5*Math.sin(real*2.4));g.save();g.beginPath();b.vertices.forEach((q,i)=>i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.clip();g.fillStyle=KINDS[b.kind].c;g.globalAlpha=.35;g.fillRect(b.bounds.min.x,y-3,999,6);g.restore();g.globalAlpha=.3;for(const q of scan.load)outline(q,'#ffd166',2);g.globalAlpha=1}}
 overDrone();
 if(tipB&&!$('tip').hidden)outline(tipB,KINDS[tipB.kind].c,2);if(mode==='play'&&!over&&!probing&&!drone){ghost(wep,wep==='borer'&&lock||net||aim);if(net){const q=net.b.position,z=1/cam.s,w=Math.sqrt(net.b.area/Math.PI)+9*z;g.save();g.strokeStyle='#e9e2ff';g.globalAlpha=blink(real-netAt);g.lineWidth=2*z;for(let i=0;i<4;i++){g.beginPath();g.arc(q.x,q.y,w,i*TAU/4+.35,i*TAU/4+1.2);g.stroke()}g.restore()}};
 g.setTransform(DPR,0,0,DPR,0,0);
 const dark=act===CHASM&&deep?.st<3?.62:act===1?clamp((EXIT-tank.x)/260,0,1)*lerp(.14,.1,H0.dusk||0):cine?.k==='intro'&&cine.t>13?ease((cine.t-13)/8)*.5:0;
 if(dark){const x=(tank.x-cam.x)*s+VW/2,y=(-40-cam.y)*s+VH-hudH,q=g.createRadialGradient(x,y,130*s,x,y,620*s);q.addColorStop(0,'#07040600');q.addColorStop(1,`rgba(7,4,6,${dark})`);g.fillStyle=q;g.fillRect(0,0,VW,VH)}
 {const q=g.createRadialGradient(VW/2,VH*.42,Math.min(VW,VH)*.4,VW/2,VH*.45,Math.max(VW,VH)*.72);q.addColorStop(0,'#05030500');q.addColorStop(1,'#05030560');g.fillStyle=q;g.fillRect(0,0,VW,VH);grain??=g.createPattern(Paint.tile,'repeat');g.save();g.globalCompositeOperation='overlay';g.globalAlpha=.13;g.translate(-(Math.random()*200|0),-(Math.random()*200|0));g.fillStyle=grain;g.fillRect(0,0,VW+200,VH+200);g.restore()}
 if(fade>0){g.fillStyle=`rgba(5,3,4,${fade})`;g.fillRect(0,0,VW,VH);fade-=.03}
 if(mode==='cine'){const h=VH*.07;g.fillStyle='#050304';g.fillRect(0,0,VW,h);g.fillRect(0,VH-h,VW,h)}
 if(mode==='play'&&turns()&&phase==='hang'){const k=clamp(Math.min(hangT/HANG,(HANGMAX-hangAll)/1.5),0,1);$('phase').style.background=`linear-gradient(90deg,#ffb340 ${k*100}%,#a9854a ${k*100}%)`}};
const KID=stones(77);

// ---------- Title ----------
// The name stands on the plain, balanced out of the same stone that will bury you.
const NAME=(()=>{const o=rng(31),L=[],b=(x,y,w,h,a=0)=>{const n=10,p=[],ca=Math.cos(a),sa=Math.sin(a);for(let i=0;i<n;i++){const t=(i+o()*.5)/n*TAU,c=Math.cos(t),d=Math.sin(t),k=Math.pow(Math.pow(Math.abs(c),4)+Math.pow(Math.abs(d),4),-1/4)*(.93+o()*.12),u=c*k*w/2,v=d*k*h/2;p.push({x:x-365+u*ca-v*sa,y:y+u*sa+v*ca})}L.push({v:p,c:{x:x-365,y},a,r:Math.min(w,h)*.5,round:.07,rough:1.9,seed:o(),tint:[[1,1,1],[1.1,1.04,.96],[.84,.82,.82]][o()*3|0]})};
 b(16,-36,74,76,.1);b(38,-106,68,70,.24);b(60,-172,64,70,.3);b(84,-236,62,66,.3);b(196,-34,78,72,-.1);b(176,-102,66,72,-.26);b(154,-170,66,68,-.3);b(130,-236,58,66,-.3);b(106,-124,88,40,.05);b(106,-293,84,54,-.05);
 b(300,-38,76,80);b(296,-110,68,70,.06);b(302,-176,70,66,-.05);b(297,-238,68,64,.04);b(340,-292,160,52,.03);b(408,-226,68,92,.1);b(362,-172,112,46,-.08);b(374,-104,70,78,-.5);b(422,-36,82,76,-.2);
 b(590,-40,88,84);b(584,-112,70,68,.07);b(593,-176,76,64,-.06);b(587,-234,64,58,.05);b(590,-292,236,60,-.025);
 const N=11;for(let i=0;i<N;i++){const t=(i+.5)/N*TAU;b(838+Math.cos(t)*80,-160+Math.sin(t)*126,62+o()*10,76+o()*8,t)}return L})();
// Whilst the title stands the Cairns keep themselves amused. One does something small, then all is quiet for a while.
const PEEK=[[-262,.95,2],[118,1.15,0],[316,.8,4],[566,1.1,1]];
let rocker=[],yard=null,jobs=[],pose0=[],knockT=-9,grab=null;
const LETTER=i=>i<10?0:i<19?1:i<24?2:3;let who=[],shove=[0,0,0,0],sway=[0,0,0,0],show=null,rest=3,lastShow='',ptr=null;
const resetStage=()=>{yard=null;rocker=NAME.map(()=>({th:0,om:0,t:0,k:0,lag:0}));jobs=[];pose0=[];who=PEEK.map(([x,s,i])=>({x,home:x,s,i,up:1}));shove=[0,0,0,0];sway=[0,0,0,0];show=null;rest=3};
const wait=function*(t){while(t>0){t-=DT;yield}};
const walkTo=function*(w,x,v=17,stop=.5){while(Math.abs(x-w.x)>.3){const d=clamp(x-w.x,-v*DT,v*DT);w.x+=d;w.walk=1;yield}w.walk=0;yield*wait(stop)};
const ACTS={
 // One leans on a letter until it grates along a little. Later another puts it back
 push:function*(){const T=Math.random()<.5,k=T?2:3,out=Math.abs(shove[k])>2,w=who[T?(out?1:2):(out?3:2)],d=T?(out?1:-1):(out?-1:1),edge=T?(d<0?272:178):(d<0?594:356),by=17,x0=edge+shove[k]-d*(38*w.s*1.25);yield*walkTo(w,x0);w.push=d;yield*wait(1.1);
  let m=0,g0=0;const from={x:edge+shove[k],y:-60};while(m<by){const v=(.35+.65*Math.max(0,Math.sin(T+m*.9)))*7*DT;m+=v;shove[k]+=d*v;w.x+=d*v;g0-=DT;if(g0<0){g0=.85;noise(.5,170,.05);rattle(k,from,d*.75)}yield}rattle(k,from,-d*.55);if(out)shove[k]=0;noise(.25,120,.07);yield*wait(.6);w.push=0;yield*wait(.7);yield*walkTo(w,w.home)},
 // It slips behind a stone, and looks out again
 peep:function*(){const w=who[Math.random()<.5?3:1],to=w===who[3]?520:78;yield*walkTo(w,to,24);for(let t=0;t<1;t+=DT*1.4){w.up=lerp(1,.35,ease(t));yield}yield*wait(2.2);for(let t=0;t<1;t+=DT*.7){w.up=lerp(.35,1,ease(t));yield}yield*wait(.8);yield*walkTo(w,w.home,14)},
 // It sits, nods off, and wakes with a start
 doze:function*(){const w=who[Math.random()*4|0];for(let t=0;t<1;t+=DT*.3){w.up=lerp(1,.28,ease(t));yield}yield*wait(1.2);w.doze=1;yield*wait(7);w.doze=0;for(let t=0;t<1;t+=DT*3){w.up=lerp(.28,1.04,ease(t));yield}w.up=1},
 // The top stone rocks, and two hands go up to hold it
 steady:function*(){const w=who[Math.random()*4|0];for(let t=0;t<1.6;t+=DT){w.wob=Math.min(1,t);yield}for(let t=0;t<1;t+=DT*1.6){w.carry=ease(t);yield}for(let t=0;t<1;t+=DT){w.wob=1-t;yield}w.wob=0;yield*wait(.9);for(let t=0;t<1;t+=DT){w.carry=1-ease(t);yield}w.carry=0},
 // Two of them turn and look at each other
 look:function*(){const a=Math.random()<.5?[0,1]:[2,3],[u,v]=a.map(i=>who[i]);u.gaze=[1,0];yield*wait(1.1);v.gaze=[-1,0];yield*wait(2.6);u.gaze=[1,-.9];v.gaze=[-1,-.9];yield*wait(2);u.gaze=v.gaze=null},
 step:function*(){const w=who[Math.random()*3|0];yield*walkTo(w,w.home+(w===who[2]?-7:14),12);yield*wait(3);yield*walkTo(w,w.home,12)}};
const stepStage=()=>{if(!who.length)resetStage();stepRock();if(stepYard()||calm)return;for(const w of who)w.dark=lerp(w.dark??.8,(w.push||w.hi||w.carry||w.reach?.3:w.walk?.6:.8)-Volcano.heat()*.16,.02); // They keep to the shadows, and come a little way into the light when they are busy
 // They wave when the pointer comes near
 if(ptr){const q=toWorld(ptr.x,ptr.y);for(const w of who)if(Math.hypot(q.x-w.x,q.y+40*w.s)<70&&!w.re&&!w.push&&!w.doze&&!w.carry)w.hi=Math.min(1,(w.hi||0)+DT*3),w.hold=1.6}for(const w of who)if((w.hold=(w.hold||0)-DT)<0)w.hi=0;
 if(who.some(w=>w.re))return;if(show){if(show.next().done){show=null;rest=5+Math.random()*6}return}if((rest-=DT)<0){const k=Object.keys(ACTS).filter(k=>k!==lastShow&&(k!=='push'||1)),n=lastShow!=='push'&&Math.random()<.4?'push':k[Math.random()*k.length|0];lastShow=n;show=ACTS[n]()}};
// The player can knock the letters about. A tap rocks one and a shove brings it down. The Cairns jump, and then each of them builds a letter again,
// throwing the stones up as they once threw them at you, and setting them straight at the end.
const GC=NAME.map(b=>Vertices.centre(b.v)),KIN=[0,1,2,3].map(k=>NAME.map((b,i)=>i).filter(i=>LETTER(i)===k));
const openYard=()=>{if(yard)return;yard=Engine.create({positionIterations:8});const fix={isStatic:true,friction:.9};Composite.add(yard.world,[Bodies.rectangle(100,60,3000,120,fix),Bodies.rectangle(-490,-400,60,1600,fix),Bodies.rectangle(690,-400,60,1600,fix)]);
 pose0=NAME.map((b,i)=>{const o=Bodies.fromVertices(GC[i].x,GC[i].y,[b.v.map(p=>({...p}))],{friction:.8,restitution:.05,density:.002});Body.setStatic(o,true);o.nr=i;Composite.add(yard.world,o);return{m:0,o,x:GC[i].x,y:GC[i].y,a:0}});
 Events.on(yard,'collisionStart',e=>{for(const{bodyA:a,bodyB:b}of e.pairs){const v=Math.hypot(a.velocity.x-b.velocity.x,a.velocity.y-b.velocity.y);if(v>3&&real-clack>.07){clack=real;noise(.22,150+Math.random()*120,Math.min(.16,v*.014))}
  if(v>3.4&&real-knockT<2.5)for(const[p,q]of[[a,b],[b,a]])if(p.nr!=null&&q.nr!=null&&pose0[p.nr].m===1&&pose0[q.nr].m===0)later.push({t:real,f:()=>topple(LETTER(q.nr),p.velocity.x*.5,0,q.nr)})}})};
let clack=0;const workFree=i=>{const P=pose0[i],o=P.o;if(P.m===1)return;Body.setPosition(o,{x:P.x,y:P.y});Body.setAngle(o,P.a);o.collisionFilter.mask=-1;Body.setStatic(o,false);Body.setVelocity(o,{x:0,y:0});P.m=1};
const topple=(k,vx,vy,hit)=>{if(mode!=='title')return;openYard();const c=pose0[hit]||GC[hit];for(const i of KIN[k]){const P=pose0[i];if(P.m===0)P.x+=shove[k];Object.assign(rocker[i],{th:0,om:0,t:0,lag:0});workFree(i);const n=Math.max(.18,1-Math.hypot(P.x-c.x,P.y-c.y)/190);Body.setVelocity(P.o,{x:clamp(vx,-13,13)*n+(Math.random()-.5)*.8,y:clamp(vy,-9,9)*n});Body.setAngularVelocity(P.o,clamp(vx,-9,9)*.006*n)}
 shove[k]=sway[k]=0;jobs[k]=null;noise(.5,120,.16);if(show){show=null}for(const[n,w]of who.entries()){if(jobs[n]){w.scare=.5;continue}ease0(w);w.walk=0;w.re=null;w.lean=w.hide=w.sing=0;w.gaze=null;w.up=1;w.scare=1.3}rest=6};
// A Cairn lifts with its two long arms. hold() keeps both of them on the stone it has, wherever that goes.
// A stone in front is gripped by its sides and one overhead is carried from below. w.e is how far up the letter it has climbed.
const SPAN1=i=>{const v=NAME[i].v,c=GC[i],X=v.map(p=>p.x-c.x),Y=v.map(p=>p.y-c.y);return{w:Math.max(...X),h:Math.max(...Y)}},WIDE=NAME.map((b,i)=>SPAN1(i));
const hold=(w,i)=>{const P=pose0[i],k=w.s*1.15,S=WIDE[i],up=clamp((-P.y-(w.e||0)-50*k)/(34*k),0,1),gx=Math.min(lerp(S.w*.92,S.w*.5,up),36*k),gy=lerp(4,S.h*.78,up);w.reach=[-1,1].map(d=>[(P.x+d*gx-w.x)/k,(P.y+gy+(w.e||0)+(w.hop||0))/k,1])};
const carryTo=function*(w,i,s,f){const P=pose0[i];for(let t=0;t<1;){t=Math.min(1,t+DT/s);f(t,P);hold(w,i);yield}};
const climb=function*(w,i,x1,e1){const x0=w.x,e0=w.e||0,P=i==null?null:pose0[i],dx=P?P.x-x0:0,dy=P?P.y+e0:0,n=Math.max(1,Math.round(Math.abs(e1-e0)/62));for(let q=0;q<n;q++){const a=q/n,b=(q+1)/n;for(let t=0;t<1;){t=Math.min(1,t+DT/(i==null?.13:.24));const u=ease(t);w.x=lerp(x0,x1,lerp(a,b,u));w.e=lerp(e0,e1,lerp(a,b,Math.min(1,u*1.25)));w.lean=Math.sin(t*Math.PI)*.35*(q%2?1:-1);if(P){P.x=w.x+dx*(1-lerp(a,b,u));P.y=-w.e+dy;hold(w,i)}yield}if(e1>0)noise(.06,300,.04)}w.lean=0};
const tidy=function*(k){const w=who[k],K=w.s*1.15,q=KIN[k].filter(i=>pose0[i].m).sort((a,b)=>GC[b].y-GC[a].y);w.re=null;ease0(w);w.walk=0;yield*wait(.3+k*.25);ease0(w);w.re=null;w.walk=0;w.busy=1;
 for(const i of q){const P=pose0[i],o=P.o,S=WIDE[i];P.x=o.position.x;P.y=o.position.y;P.a=o.angle;if(Math.abs(w.x-P.x)>10)yield*walkTo(w,P.x,270,.03);
  P.x=o.position.x;P.y=o.position.y;P.a=o.angle;P.m=2;Body.setStatic(o,true);o.collisionFilter.mask=0;
  // Down it goes, gets hold of the stone, and heaves. It gives a little before it comes
  const a0=P.a%TAU,a1=a0-TAU*Math.round(a0/TAU),x0=P.x,y0=P.y,top=-(72*K+S.h*.9),hv=.36+NAME[i].r*.004;yield*carryTo(w,i,.2,t=>{w.up=lerp(1,.6,ease(t))});noise(.12,170,.05);
  yield*carryTo(w,i,hv,(t,P)=>{const e=t<.3?.07*Math.sin(t/.3*Math.PI):ease((t-.3)/.7);w.up=lerp(.6,1,ease(Math.min(1,t*1.2)));P.x=lerp(x0,w.x,e);P.y=lerp(y0,Math.min(y0,top),e);P.a=lerp(a1,0,e)});
  // The lowest place to stand from which its arms will reach, either the ground or a stone already set
  const X=GC[i].x,Y=GC[i].y,need=-Y-S.h*.8-82*K;let at={x:X,e:0};if(need>0){const L=KIN[k].filter(j=>j!==i&&!pose0[j].m).map(j=>({x:GC[j].x,e:-(GC[j].y-WIDE[j].h*.8)})).filter(s=>Math.abs(s.x-X)<46*K).sort((a,b)=>a.e-b.e);at=L.find(s=>s.e>=need)||L[L.length-1]||at;at={x:lerp(at.x,X,.35),e:Math.min(at.e,Math.max(need+8,0))}}
  const x1=at.e?at.x:X;if(Math.abs(w.x-x1)>4){const dx=Math.abs(w.x-x1),h0=P.y,s=w.x,tt=dx/190+.06;w.walk=1;yield*carryTo(w,i,tt,(t,P)=>{w.x=lerp(s,x1,t);P.x=w.x;P.y=h0+Math.abs(Math.sin(w.x*.12))*1.6});w.walk=0}
  if(at.e)yield*climb(w,i,at.x,at.e);
  const px=P.x,py=P.y,far=Math.max(0,need-at.e);yield*carryTo(w,i,.26+Math.abs(Y-py)*.0014,(t,P)=>{const e=ease(t);P.x=lerp(px,X,e);P.y=lerp(py,Y,e);P.a=0;w.hop=Math.min(far,16)*e});
  P.x=X;P.y=Y;P.a=0;P.m=0;Body.setPosition(o,{x:X,y:Y});Body.setAngle(o,0);o.collisionFilter.mask=-1;noise(.16,240,.09);dustUp(X,Y+S.h*.8);rocker[i].t=real+.01;rocker[i].k=(Math.random()<.5?-1:1)*.35;yield*wait(.08);w.reach=null;w.hop=0;if(w.e)yield*climb(w,null,w.x,0);w.e=0}
 yield*wait(.3);w.gaze=[clamp((KIN[k].reduce((v,i)=>v+GC[i].x,0)/KIN[k].length-w.x)/80,-1,1),-1];yield*wait(.8);w.gaze=null;w.hi=1;w.hold=1.5;yield*wait(1.6);yield*walkTo(w,w.home,40);w.busy=0};
const dustUp=(x,y)=>{for(let i=0;i<4;i++)parts.push({x,y,vx:(Math.random()-.5)*50,vy:-Math.random()*26,r:4+Math.random()*5,t:0,l:.8,c:'#b8937a',soft:1})};
// True whilst there is anything to put right
const stepYard=()=>{for(const p of parts){p.t+=DT;p.x+=p.vx*DT;p.y+=p.vy*DT}parts=parts.filter(p=>p.t<p.l);for(const w of who){w.scare=Math.max(0,(w.scare||0)-DT);if(w.re?.next().done)w.re=null}if(!yard)return false;Engine.update(yard,1000/60);let busy=false,quick=0;for(const P of pose0)if(P.m===1){P.x=P.o.position.x;P.y=P.o.position.y;P.a=P.o.angle;quick=Math.max(quick,P.o.speed);if(P.y>90||Math.abs(P.x-100)>700){Body.setPosition(P.o,{x:clamp(P.x,-400,620),y:-60});Body.setVelocity(P.o,{x:0,y:0})}}
 const ready=real-knockT>6||real-knockT>1.8&&quick<.5;for(const k of[0,1,2,3]){if(jobs[k]){busy=true;if(jobs[k].next().done)jobs[k]=null}else if(KIN[k].some(i=>pose0[i].m)){busy=true;if(ready)jobs[k]=tidy(k)}}return busy};
const stoneAt=e=>{const q=toWorld(e.x,e.y);let n=-1;NAME.forEach((b,i)=>{const P=pose0[i],c=P||GC[i],x=c.x+(P?.m?0:shove[LETTER(i)]);if(Math.hypot(q.x-x,q.y-c.y)<b.r+12)n=i});return n};
const knock=(e,t)=>{if(mode!=='title'||$('card').className!=='title'||!NAME.length)return;
 if(t==='down'){if(e.target.closest?.('button,a'))return;audio();const i=stoneAt(e);grab={x:e.x,y:e.y,lx:e.x,ly:e.y,t:performance.now(),i,vx:0,vy:0,done:0};return}
 if(!grab)return;if(t==='move'){const k=1/cam.s,now=performance.now(),d=Math.max(8,now-grab.t);grab.vx=lerp(grab.vx,(e.x-grab.lx)*k/d*16,.6);grab.vy=lerp(grab.vy,(e.y-grab.ly)*k/d*16,.6);grab.lx=e.x;grab.ly=e.y;grab.t=now;if(Math.hypot(e.x-grab.x,e.y-grab.y)>14&&now>grab.done){const i=stoneAt(e);if(i<0)return;grab.done=now+240;grab.moved=1;knockT=real;const s=Math.sign(grab.vx)||1,vx=s*Math.max(4,Math.abs(grab.vx)*.8);if(pose0[i]?.m===1){Body.setVelocity(pose0[i].o,{x:clamp(vx,-12,12),y:clamp(grab.vy*.8,-12,6)})}else topple(LETTER(i),vx,grab.vy*.5,i)}return}
 if(t==='up'){const{i,moved}=grab;grab=null;if(moved)return;const n=cairnAt(e);if(n>=0){greet(n);return}if(i<0)return;const k=LETTER(i);if(pose0[i]?.m===1){knockT=real;Body.setVelocity(pose0[i].o,{x:(Math.random()-.5)*5,y:-5});return}if(jobs[k])return;
  // A tap rocks it. Three quick ones are as good as a shove
  rock3[k]=real-tapT[k]<1.3?rock3[k]+1:1;tapT[k]=real;const s=GC[i].x<toWorld(e.x,e.y).x?-1:1;if(rock3[k]>2){rock3[k]=0;knockT=real;topple(k,s*6,0,i)}else{rattle(k,GC[i],s*(.7+.3*rock3[k]));noise(.2,190,.1);for(const w of who)if(Math.abs(w.x-GC[i].x)<130)w.scare=.7}}};
// Touch a Cairn and it does one small thing, never the same twice running
const ramp=function*(s,f){for(let t=0;t<1;t=Math.min(1,t+DT/s)){f(t);yield}f(1)};
const atYou=w=>{const q=ptr&&toWorld(ptr.x,ptr.y);return q?[clamp((q.x-w.x)/160,-.8,.8),clamp((q.y+45*w.s)/160,-.5,.7)]:[0,.4]},HIDE=[-176,62,236,512];
const REACT={
 // A slow wave with one long arm
 wave:function*(w){const d=w.x<150?1:-1,i=d>0?1:0,R=[null,null];w.reach=R;w.gaze=atYou(w);yield*ramp(.5,t=>{R[i]=[d*lerp(44,46,t),lerp(-4,-84,ease(t))];w.lean=-d*.5*ease(t)});yield*ramp(2,t=>{R[i]=[d*(46+Math.sin(t*TAU*3)*13),-84+Math.abs(Math.sin(t*TAU*3))*4]});yield*ramp(.5,t=>{R[i]=[d*46,lerp(-84,-4,ease(t))];w.lean=-d*.5*(1-ease(t))})},
 // It scuttles behind its letter, looks out twice, and comes back
 hide:function*(w){const n=who.indexOf(w),to=HIDE[n],d=Math.sign(w.home-to);w.hi=0;yield*walkTo(w,to,105);yield*ramp(.35,t=>{w.up=lerp(1,.5,ease(t))});yield*wait(.7);for(const k of[26,38]){w.gaze=[d,0];yield*ramp(.5,t=>{w.x=to+d*k*ease(t);w.lean=d*.9*ease(t)});yield*wait(.55);yield*ramp(.22,t=>{w.x=to+d*k*(1-t);w.lean=d*.9*(1-t)});yield*wait(.35)}w.up=1;yield*walkTo(w,w.home,45)},
 // It tosses its top stone, loses it for a moment, and catches it
 toss:function*(w){const d=Math.random()<.5?-1:1,i=d>0?1:0,R=[null,null];yield*ramp(.3,t=>{w.up=lerp(1,.75,ease(t))});yield*ramp(.75,t=>{w.up=lerp(.75,1,Math.min(1,t*4));w.top=[0,-Math.sin(t*Math.PI)*42,t*TAU*d]});w.gaze=[d,-.8];yield*ramp(.85,t=>{w.top=[d*15*Math.sin(t*Math.PI*.5),-Math.sin(t*Math.PI)*30+4*t,d*t*1.4]});w.reach=R;yield*ramp(.28,t=>{R[i]=[d*lerp(34,27,t),lerp(-30,-62,ease(t))];w.top=[d*15,4,d*1.4]});yield*wait(.35);yield*ramp(.6,t=>{const e=ease(t);R[i]=[d*lerp(27,16,e),lerp(-62,-74,e)];w.top=[d*15*(1-e),4*(1-e),d*1.4*(1-e)]});w.top=null;noise(.05,900,.06);yield*ramp(.5,t=>{R[i]=[d*lerp(16,44,ease(t)),lerp(-74,-4,ease(t))]});w.gaze=atYou(w);w.hi=1;w.hold=1.2},
 // It finds a pebble and holds it out to you
 gift:function*(w){const d=w.x<150?1:-1,i=d>0?1:0,R=[null,null];w.reach=R;w.gaze=[d,.9];yield*ramp(.6,t=>{R[i]=[d*lerp(44,52,t),-2];w.lean=d*ease(t)});w.pebble=i;noise(.05,700,.05);yield*wait(.25);w.gaze=atYou(w);yield*ramp(.9,t=>{const e=ease(t);R[i]=[d*lerp(52,33,e),lerp(-2,-36,e)];w.lean=d*(1-e)});yield*ramp(1.9,t=>{R[i]=[d*33,-36-Math.abs(Math.sin(t*TAU*1.5))*7]});yield*ramp(.7,t=>{const e=ease(t);R[i]=[d*lerp(33,48,e),lerp(-36,-2,e)]});w.pebble=null},
 // It goes over to its neighbour and taps it, and both of them look at you
 nudge:function*(w){const n=who.indexOf(w),v=who[[1,2,1,2][n]],d=Math.sign(v.x-w.x),i=d>0?1:0,R=[null,null];if(v.re||v.walk||v.push)return yield*REACT.hop(w);yield*walkTo(w,v.x-d*88*Math.max(w.s,v.s),115);w.reach=R;for(const k of[0,1]){yield*ramp(.2,t=>{R[i]=[d*lerp(44,58,ease(t)),-44]});v.lean=d*.8;noise(.04,800,.05);yield*ramp(.22,t=>{R[i]=[d*lerp(58,44,ease(t)),-44];v.lean=d*.8*(1-t)})}w.reach=null;v.lean=0;v.gaze=[-d,0];w.gaze=[d,0];yield*wait(.7);v.gaze=atYou(v);w.gaze=atYou(w);v.hi=w.hi=1;v.hold=w.hold=1.7;yield*wait(1.7);v.gaze=null;w.gaze=null;w.hi=0;yield*walkTo(w,w.home,60)},
 // Two small hops and a puff of dust
 hop:function*(w){w.gaze=atYou(w);for(const h of[30,17]){yield*ramp(.2,t=>{w.up=lerp(1,.6,ease(t))});yield*ramp(.42,t=>{w.hop=Math.sin(t*Math.PI)*h;w.up=lerp(.6,1,Math.min(1,t*3));w.top=[0,-Math.max(0,Math.sin((t-.25)*Math.PI/.75))*h*.35,0]});w.hop=0;w.top=null;noise(.09,210,.08);dustUp(w.x-22*w.s,-2);dustUp(w.x+22*w.s,-2);yield*ramp(.16,t=>{w.up=1-Math.sin(t*Math.PI)*.35})}w.up=1;w.hi=1;w.hold=1},
 // It nods off where it stands, and wakes with a start
 nap:function*(w){yield*ramp(.9,t=>{w.up=lerp(1,.3,ease(t))});w.doze=1;yield*ramp(2.6,t=>{w.up=.3+Math.sin(t*TAU*2)*.05;w.lean=.45*ease(Math.min(1,t*1.3))});w.doze=0;w.lean=0;w.scare=1.3;w.up=1;yield*wait(1.3);w.gaze=atYou(w);yield*wait(.8)},
 // It knocks out three notes of a tune on a standing stone
 play:function*(w){const n=who.indexOf(w),T=[[262,330,392],[330,392,523],[392,523,659],[523,392,330]][n];w.sing=.4;for(const f of T){strike(w,f,1.2,.12);yield*wait(.42)}yield*wait(.5);yield*ramp(.5,t=>{w.sing=.4*(1-t)});w.hi=1;w.hold=1.1;yield*wait(1)}};
const ease0=w=>{w.reach=w.top=w.pebble=w.gaze=null;w.busy=w.hop=w.e=w.lean=w.hide=w.doze=w.sing=w.wob=w.carry=w.push=0;w.up=1};
const greet=n=>{const w=who[n];if(w.re||jobs[n]||KIN[n].some(i=>pose0[i]?.m))return;if(show){show=null;rest=5;for(const v of who)if(!v.re){ease0(v);if(v!==w&&Math.abs(v.x-v.home)>1)v.re=walkTo(v,v.home,30)}}w.walk=0;ease0(w);w.hi=w.hold=0;let k=Object.keys(REACT).filter(k=>!w.did?.includes(k)),d=k[Math.random()*k.length|0];w.did=[d,...(w.did||[])].slice(0,3);
 w.re=(function*(){yield*REACT[d](w);w.reach=w.top=w.pebble=w.gaze=null;if(Math.abs(w.x-w.home)>1)yield*walkTo(w,w.home,45)})();rest=Math.max(rest,4)};
// The small one, once it is free. It is never still for long and never does the same thing twice running. It looks at the sky, copies the others, stacks pebbles
// that fall down, runs after one that rolls, listens to the ground, reaches for the lights, falls asleep. A jump is a rare treat, and no two are alike
const mr=(a,b)=>a+Math.random()*(b-a),KS=.62,KU=KS*.92;let kid=null;
const pebbleV=Array.from({length:5},(_,k)=>Array.from({length:7},(_,i)=>{const a=(i+.35*Math.sin(k*5+i*3))/7*TAU,m=.82+.2*Math.sin(k*7+i*2.3);return[Math.cos(a)*m,Math.sin(a)*m*.72]}));
const newKid=()=>{kid={x:child.x,s:KS,up:1,pebs:[],did:[],rest:.6,n:0,next:5+Math.random()*4|0};ease0(kid);kid.re=(function*(){yield*KIDS.jump(kid);if(Math.abs(kid.x-kidHome())>8)yield*walkTo(kid,kidHome(),70);kid.in=1;yield*REACT.wave(kid)})()};
// Where a hand must be, in its own units, to touch a place on the ground or above it
const kidTo=(x,y)=>[(x-kid.x)/KU,y/KU,1],kidHome=()=>tank.x+(cine?.k==='song'?118:104),kidMost=()=>cine?.k==='song'?46:12,kidSpot=(a,b)=>kidHome()+lerp(a,b,Math.random());
const newPeb=(x,y,r)=>{const p={x,y,r,a:Math.random()*.6-.3,k:Math.random()*5|0,vx:0,vy:0,va:0,on:0};kid.pebs.push(p);if(kid.pebs.length>6)kid.pebs.shift();return p};
const KIDS={
 // It leans back and follows something across the sky
 sky:function*(w){const d=Math.random()<.5?-1:1,T=mr(3,5.5);yield*ramp(.8,t=>{w.gaze=[-d*.7*t,-t];w.lean=d*.25*t});yield*ramp(T,t=>{w.gaze=[-d*lerp(.7,-.8,t),-1];w.lean=d*lerp(.25,-.35,t)});yield*ramp(.5,t=>{w.lean*=1-t*.3});w.lean=0},
 // It watches the nearest of them strike, and tries it with its own small arm, a little late
 copy:function*(w){const a=[...aliens].sort((p,q)=>Math.abs(p.x-w.x)-Math.abs(q.x-w.x))[0];w.gaze=[1,-.3];yield*wait(mr(.8,1.6));w.pebble=1;const n=2+(Math.random()*3|0);for(let i=0;i<n;i++){let t=0;if(a?.hitAt!=null)while((t+=DT)<2.2&&!(real-a.hitAt>=0&&real-a.hitAt<.12))yield;yield*wait(.12+Math.random()*.15);
  yield*ramp(.22,t=>{w.reach=[null,[lerp(40,48,t),lerp(-20,-62,ease(t))]]});yield*ramp(.11,t=>{w.reach=[null,[lerp(48,40,t),lerp(-62,-3,t*t),1]];w.lean=.25*t});dustUp(w.x+40*KU,-2);yield*ramp(.25,t=>{w.lean=.25*(1-t)})}w.pebble=w.reach=null;w.gaze=[.9,-.6];w.hi=1;yield*wait(mr(.7,1.3));w.hi=0},
 // It puts one pebble on another until they come down, and looks round to see who noticed
 stack:function*(w){const d=Math.random()<.5?-1:1,i=d>0?1:0,X=w.x+d*46*KU,n=3+(Math.random()*3|0),P=[];let y=0;w.gaze=[d*.8,.9];for(let j=0;j<n;j++){const q=7.5-j*.9,R=[null,null];w.reach=R;
  yield*ramp(mr(.35,.6),t=>{R[i]=[d*lerp(44,58,Math.sin(t*Math.PI)),-2,1];w.lean=d*.5*Math.sin(t*Math.PI)});const p=newPeb(X+d*6,-q*.7,q);P.push(p);const x1=X+mr(-1.6,1.6),y1=y-q*.66;yield*ramp(mr(.5,.85),t=>{const e=ease(t);p.x=lerp(X+d*6,x1,e);p.y=lerp(-q*.7,y1,e)-Math.sin(t*Math.PI)*7;R[i]=kidTo(p.x-d*q*.4,p.y-q*.5)});y-=q*1.28;yield*wait(mr(.1,.4))}
  w.reach=null;w.gaze=[d*.7,.3];yield*wait(mr(.3,1.2));yield*ramp(.5,t=>P.forEach((p,j)=>{p.x+=Math.sin(t*16)*j*.09}));P.forEach((p,j)=>{p.on=1;p.vx=d*mr(6,16)*(j+.4)*(Math.random()<.3?-1:1);p.vy=-mr(0,16);p.va=p.vx*.12});w.scare=.5;yield*wait(.6);w.scare=0;w.gaze=[-d*.8,0];yield*wait(mr(.6,1.2));w.gaze=[d*.5,.9];yield*wait(.7)},
 // One rolls away and it runs to fetch it
 chase:function*(w){const d=w.x>kidHome()?-1:1,p=newPeb(w.x-d*30,-6,7.5);p.on=1;p.vx=d*mr(62,84);p.va=p.vx/8;w.gaze=[-d*.8,.7];yield*wait(.35);w.gaze=[d,.7];yield*wait(.25);let t=0;while((t+=DT)<2.6&&(Math.abs(p.x-w.x)>34||Math.abs(p.vx)>22)){p.vx*=1-.55*DT;w.x+=clamp(p.x-d*24-w.x,-88*DT,88*DT);if(Math.abs(p.x-kidHome())>74)p.vx*=.9;w.walk=1;yield}w.walk=0;p.on=0;p.vx=0;
  const e=Math.sign(p.x-w.x)||1,i=e>0?1:0,R=[null,null];w.reach=R;yield*ramp(.3,t=>{R[i]=kidTo(p.x-e*3,p.y-6*t);w.lean=e*.6*ease(t)});yield*ramp(.5,t=>{w.lean=e*.6*(1-t)});w.hi=0;w.gaze=[e*.7,.8];yield*wait(mr(.5,1.1))},
 // Both hands flat on the ground. Song carries through stone
 listen:function*(w){const d=Math.random()<.5?-1:1;yield*ramp(.7,t=>{const e=ease(t);w.up=lerp(1,.45,e);w.lean=d*.8*e;w.reach=[[lerp(-44,-36,e),-1,1],[lerp(44,36,e),-1,1]];w.gaze=[d*.6,t]});w.doze=1;yield*wait(mr(1.6,3.2));w.doze=0;w.gaze=[-d*.8,-.2];yield*wait(.5);yield*ramp(.4,t=>{w.up=lerp(.45,1,ease(t));w.lean=d*.8*(1-t)});w.reach=null;w.lean=0},
 // It goes right up to ART-0, touches it, and thinks better of it
 touch:function*(w){yield*walkTo(w,tank.x+92,mr(20,36),.2);w.gaze=[-1,-.5];yield*wait(mr(.4,.9));yield*ramp(.7,t=>{w.reach=[[lerp(-44,-54,ease(t)),lerp(-4,-40,ease(t))],null];w.lean=-.3*t});yield*wait(.25);yield*ramp(.16,t=>{w.reach=[[lerp(-54,-40,t),lerp(-40,-24,t)],null];w.lean=.5*t});w.reach=null;w.lean=0;w.gaze=[-.8,-.8];yield*wait(mr(.6,1.4));if(Math.random()<.5)yield*REACT.wave(w)},
 // It tries to catch a light as it goes up
 reach:function*(w){const n=2+(Math.random()*2|0);w.gaze=[-.4,-1];yield*wait(.5);for(let k=0;k<n;k++){const d=Math.random()<.5?-1:1,i=d>0?1:0,R=[null,null],x=mr(8,26),h=mr(84,98);w.reach=R;yield*ramp(.24,t=>{w.up=lerp(1,.8,t)});yield*ramp(.2,t=>{const e=ease(t);w.up=lerp(.8,1.06,e);R[i]=[d*lerp(40,x,e),lerp(-30,-h,e)];w.hop=e*4});yield*ramp(.25,t=>{R[i]=[d*lerp(x,30,t),lerp(-h,-44,t)];w.hop=4*(1-t)});w.gaze=[d*.5,.2];yield*wait(mr(.3,.8));w.gaze=[d*.2,-1]}w.up=1;w.reach=null},
 // It sways along, lifting one foot of a hand and then the other
 sway:function*(w){const T=mr(3,5),v=mr(.55,.85);yield*ramp(T,t=>{const q=Math.sin(t*T*TAU*v*.5),m=Math.min(1,t*6,(1-t)*6);w.lean=q*.7*m;w.gaze=[q*.5,-.2];w.reach=[[-44,-3-Math.max(0,q)*26*m],[44,-3-Math.max(0,-q)*26*m]];w.top=[q*1.5*m,0,q*.16*m]});w.top=w.reach=null;w.lean=0},
 // It nods off, leans too far, and wakes
 doze:function*(w){yield*ramp(mr(.9,1.6),t=>{w.up=lerp(1,.35,ease(t))});w.doze=1;const d=Math.random()<.5?-1:1;yield*ramp(mr(3,6),t=>{w.up=.35+Math.sin(t*TAU*3)*.03;w.lean=d*t*t*.9});w.doze=0;w.scare=.35;yield*ramp(.15,t=>{w.lean=d*.9*(1-t);w.up=lerp(.35,1,t)});yield*wait(.35);w.scare=0;w.gaze=[-d*.6,0];yield*wait(.8)},
 toss:function*(w){yield*REACT.toss(w)},wave:function*(w){yield*REACT.wave(w)},
 wander:function*(w){yield*walkTo(w,kidSpot(-16,kidMost()-4),mr(14,30),.3);w.gaze=[Math.random()*2-1,.8];yield*wait(mr(.5,1.5))},
 jump:function*(w){const n=1+(Math.random()*2.4|0);for(let k=0;k<n;k++){const h=mr(10,30)*(k?.7:1),l=.26+h*.007,tw=(Math.random()-.5)*1.6,dx=mr(-9,9);yield*ramp(mr(.12,.24),t=>{w.up=lerp(1,.6,ease(t))});const x0=w.x;yield*ramp(l,t=>{w.hop=Math.sin(t*Math.PI)*h;w.x=x0+dx*t;w.up=lerp(.6,1,Math.min(1,t*3));w.lean=Math.sin(t*Math.PI)*tw*.5;w.top=[tw*3*Math.sin(t*Math.PI),-Math.max(0,Math.sin((t-.2)*Math.PI/.8))*h*.3,tw*Math.sin(t*Math.PI)]});w.hop=0;w.top=null;w.lean=0;dustUp(w.x,-2);yield*ramp(.16,t=>{w.up=1-Math.sin(t*Math.PI)*.3})}w.up=1;w.hi=1;yield*wait(mr(.5,1));w.hi=0}};
const stepKid=()=>{if(!kid||kid.of!==child){newKid();kid.of=child}const w=kid;w.scare=Math.max(0,(w.scare||0)-DT);
 for(const p of w.pebs){if(!p.on)continue;p.vy+=420*DT;p.x+=p.vx*DT;p.y+=p.vy*DT;p.a+=p.va*DT;const f=-p.r*.62;if(p.y>f){p.y=f;p.vy*=-.25;p.vx*=1-1.6*DT;p.va=p.vx/p.r;if(Math.abs(p.vx)<2)p.on=p.vx=p.va=0}}
 if(w.re){if(w.re.next().done){w.re=null;ease0(w);w.hi=0;w.rest=Math.random()<.25?mr(3,6):mr(.5,2.4)}}
 else if((w.rest-=DT)<0){let k=Object.keys(KIDS).filter(k=>k!=='jump'&&!w.did.includes(k)&&(k!=='reach'||motes.length)&&(k!=='copy'||cine?.k==='song'&&cine.bar>4&&cine.bar<32));let d=k[Math.random()*k.length|0];if(--w.next<0){d='jump';w.next=6+Math.random()*6|0}w.did=[d,...w.did].slice(0,6);w.last=d;w.re=KIDS[d](w)}if(w.in)w.x=clamp(w.x,tank.x+84,kidHome()+kidMost());child.x=w.x};
const drawKid=ls=>{const w=kid;if(!w)return;if(w.pebs.length){Paint.begin(viewOf(),ls);for(const p of w.pebs){const c=Math.cos(p.a),n=Math.sin(p.a);Paint.stone(pebbleV[p.k].map(([u,v])=>({x:p.x+(u*c-v*n)*p.r,y:p.y+(u*n+v*c)*p.r})),{c:{x:p.x,y:p.y},a:p.a,r:p.r,round:.07,rough:.5,seed:p.k*.19+.1,mat:7,tint:[.62,.6,.62]})}flush()}
 drawStones({going:w.walk},w.x,-(w.hop||0),KS,w.up,'#ffd166',w.sing||0,child.shape,0,0,0,w.scare>0?'scared':w.hi||aliens[0]?.joy&&!w.doze?'happy':'look',{lean:w.lean||0,reach:w.reach,top:w.top,pebble:w.pebble,doze:w.doze,...(w.gaze?{gaze:w.gaze}:{})})};
// The Cairn under the pointer, with room to spare for a thumb. A letter in front of it comes first
const cairnAt=e=>{const q=toWorld(e.x,e.y),pad=(e.pointerType==='touch'?16:6)/cam.s;if(NAME.some((b,i)=>{const P=pose0[i],c=P||GC[i];return Math.hypot(q.x-c.x-(P?.m?0:shove[LETTER(i)]),q.y-c.y)<b.r*.9}))return -1;let n=-1,m=1e9;who.forEach((w,i)=>{const k=w.s*1.25,d=Math.abs(q.x-w.x);if(d<50*k+pad&&q.y>-80*k-pad-(w.hop||0)&&q.y<10+pad&&d<m){m=d;n=i}});return n};
const rock3=[0,0,0,0],tapT=[-9,-9,-9,-9];
const moved=(b,i)=>{const P=pose0[i];if(P&&(P.m||P.a||P.x!==GC[i].x)){const c=Math.cos(P.a),n=Math.sin(P.a),G=GC[i],f=p=>({x:P.x+(p.x-G.x)*c-(p.y-G.y)*n,y:P.y+(p.x-G.x)*n+(p.y-G.y)*c});return{...b,v:b.v.map(f),c:f(b.c),a:b.a+P.a}}
 const{x,y,a}=rest0(i);if(!a&&Math.abs(x)<.05)return b;const c=Math.cos(a),n=Math.sin(a),G=GC[i],f=p=>({x:G.x+x+(p.x-G.x)*c-(p.y-G.y)*n,y:G.y+y+(p.x-G.x)*n+(p.y-G.y)*c});return{...b,v:b.v.map(f),c:f(b.c),a:b.a+a}};
// A standing stone rocks like any block on its base. It tips about one lower corner, falls back, knocks, and tips about the other, losing a little each time.
// Large ones are slow and small ones quick. A push runs through the letter from stone to stone and is weaker the further it goes.
const FOOT=NAME.map((b,i)=>{const G=GC[i],m=Math.max(...b.v.map(p=>p.y)),L=b.v.filter(p=>p.y>m-b.r*.55).map(p=>p.x-G.x);return{l:Math.min(...L)*.75,r:Math.max(...L)*.75,h:m-G.y}});
const UNDER=NAME.map((b,i)=>{let n=-1,d=1e9;for(const j of KIN[LETTER(i)])if(GC[j].y>GC[i].y+20){const q=Math.hypot(GC[j].x-GC[i].x,(GC[j].y-GC[i].y)*.8);if(q<d){d=q;n=j}}return n});
const rattle=(k,from,s)=>{for(const i of KIN[k]){const q=rocker[i],L=Math.hypot(GC[i].x-from.x,GC[i].y-from.y);q.t=real+L/330;q.k=s*Math.exp(-L/210)*Math.sqrt(30/NAME[i].r)}};
const stepRock=()=>{rocker.forEach((q,i)=>{const r=NAME[i].r,k=LETTER(i);q.lag+=(shove[k]-q.lag)*(calm?1:.16/(1+(-GC[i].y)/110));if(q.t&&real>=q.t){q.om+=q.k;q.t=0;q.at=real;if(Math.abs(q.k)>.3)dustUp(GC[i].x+(q.k>0?-1:1)*r*.6,GC[i].y+FOOT[i].h)}if(!q.th&&!q.om)return;
  const was=q.th,g=(q.th||q.om)>0?1:-1;q.om-=g*DT*(260/r);q.th+=q.om*DT;if(was*q.th<0||!was&&q.om*g<0){if(Math.abs(q.om)>.16&&real-clack>.05){clack=real;noise(.07,520-r*6,Math.min(.05,Math.abs(q.om)*.05))}q.om*=.7;if(Math.abs(q.om)<DT*(260/r)*1.8||real-q.at>4)q.om=q.th=0}q.th=clamp(q.th,-.16,.16)})};
// Where a standing stone has got to, carried by whatever it stands on
const rest0=i=>{const q=rocker[i],F=FOOT[i],a=q.th,px=a>0?F.r:F.l,c=Math.cos(a),n=Math.sin(a);let x=px-(px*c-F.h*n),y=F.h-(px*n+F.h*c);const u=UNDER[i];if(u>=0){const b=rocker[u].th,f=FOOT[u],o=b>0?f.r:f.l,dx=GC[i].x-GC[u].x-o,dy=-(f.h+NAME[u].r*.8);x+=-dy*b*.9;y+=dx*b*.5}return{x:x+q.lag,y,a}};
const nameScene=ls=>{if(!who.length)resetStage();const put=w=>drawStones({going:w.walk,hitAt:w.hitAt,get anv(){return w.anv},set anv(v){w.anv=v},get chip(){return w.chip},set chip(v){w.chip=v},x:w.x,y:0,s:w.s*1.25,shape:aliens[w.i].shape},w.x,w.scare>.9?-Math.sin((1.3-w.scare)/.4*Math.PI)*16:-(w.hop||0)-(w.e||0),w.s*1.25,w.up,'#a99bff',w.sing||0,aliens[w.i].shape,0,0,w.carry||0,w.scare>0?'scared':w.hi?'happy':'look',{push:w.push||0,doze:w.doze,wob:w.wob||0,lean:w.lean||0,reach:w.reach,top:w.top,pebble:w.pebble,dark:Math.min(.94,(w.dark??.8)+(w.hide||0)*.14),...(w.gaze?{gaze:w.gaze}:{})});
 for(const w of who)if(!w.busy)put(w);folk(ls);[[-349,0],[-169,0],[-65,1],[57,1],[225,2],[435,3],[510,3]].forEach(([x,k])=>{if(!KIN[k].some(i=>pose0[i]?.m))Hard.shadow(g,x-10+shove[k],2,76,.85)});pose0.forEach((P,i)=>{if(P.m&&P.y>-130)Hard.shadow(g,P.x-6,2,NAME[i].r*1.9,.8*(1+P.y/140))});Paint.begin(viewOf(),ls);const lay=f=>NAME.forEach((b,i)=>{if((pose0[i]?.m===2)!==f)return;b=moved(b,i);Paint.stone(b.v,b)});lay(false);flush();
 // Whoever is building stands in front of the letter, with the stone it is carrying in front of that
 if(who.some(w=>w.busy)){for(const w of who)if(w.busy)put(w);folk(ls);Paint.begin(viewOf(),ls);lay(true);flush()}};
addEventListener('pointermove',e=>{ptr={x:e.clientX,y:e.clientY};knock(e,'move');const on=mode==='title'&&$('card').className==='title'&&who.length&&!e.target.closest?.('button,a')&&cairnAt(e)>=0;document.body.classList.toggle('onCairn',!!on)});addEventListener('pointerdown',e=>{ptr={x:e.clientX,y:e.clientY};knock(e,'down')});addEventListener('pointerup',e=>knock(e,'up'));addEventListener('pointercancel',()=>{grab=null});

// ---------- Probe ----------
// Reading a rock costs no turn. It reports what the rock is made of, what it is holding up, and what to use on it.
const advise=b=>{const a=b.area,h=b.bounds.max.y-b.bounds.min.y;if(b.kind==='ice')return['melter','It melts at any size.','breaker'];
 if(b.kind==='basalt')return['melter',b.heat>.15?'It is still soft, so melt it now.':'The laser turns it back to lava at any size.','pulse'];if(b.kind==='glass')return['pulse','One shock wave shatters it. Get within reach.','melter'];if(b.kind==='iron')return['mine','Lodge a Mine in it and burst it from inside.','borer'];if(b.kind==='fire')return['borer','Drill a hole and let the gas out.','breaker'];
 if(h<STEP)return['melter','It melts in a moment, or you can drive straight over it.','mine'];if(a<MELT)return['melter','Small enough to melt in one sweep.','mine'];if(a>20000)return['mine','Too big for one shell. A Mine will split it from inside.','melter'];return['breaker','One good hit will shatter it.','melter']};
// Pointing at a rock says what it is, what to do with it and which tool suits it
const ABOUT={basalt:'Lava from the far volcanoes, gone hard. It has welded itself to its neighbours. A Borer only glances off it. The laser melts it again, and a hard hit splits it into columns.',ice:'Frozen right through. It melts at any size and it floats.',glass:'Brittle. One shock wave shatters it. The laser passes straight through.',iron:'Very heavy, and a Borer only glances off it. It has to be burst from inside.',fire:'Full of gas. A blast or heat sets it off, so drill it to let the gas out.'};
let tipB=null,tipT=0;
const explain=b=>{let[w,why]=advise(b);const h=b.bounds.max.y-b.bounds.min.y;if(act===2)return['hush','Burst a Hush on it and it crumbles to sand, or push it aside with Pulse.'];
 if(b.gem&&(w==='breaker'||w==='mine'))w='borer';if(KEY[w]>unlocked)w='borer';
 const t=b.kind!=='sand'?ABOUT[b.kind]:h<STEP?'Small. The tracks will climb it, or it melts in a moment.':w==='borer'?'The Borer cuts a clean channel through it.':w==='melter'?'Small enough to melt in one sweep.':w==='mine'?'Too big for one shell. Burst it from inside.':'One good hit shatters it.';
 if(knows('fault')&&b.kind!=='iron'&&b.area>=900&&act!==2&&!(b.kind==='sand'&&h<STEP))return['borer','You can see its fault. Put the Borer on the line and the whole rock lets go.'+(b.gem?' The crystal inside comes free.':'')];
 return[w,t+(b.gem?' The gold seams mean there is a crystal inside. A blast would shatter it.':'')+(b.bound?' It is glued in place.':'')]};
const tip=()=>{const e=$('tip'),b=mode==='play'&&!over&&!probing&&!beam&&!spray&&!drive&&!drone?hitAt(aim.x,aim.y):null;if(b!==tipB){tipB=b;tipT=real}
 const on=b&&real-tipT>.18;for(const q of document.querySelectorAll('#guns .best'))if(!on||q.id!=='w-'+e.dataset.w)q.classList.remove('best');if(!on){e.hidden=true;return}
 const[w,t]=explain(b),key=b.id+w+t;if(e.dataset.k!==key){e.dataset.k=key;e.dataset.w=w;e.innerHTML=`<b>${KINDS[b.kind].n}</b><span>${t}</span><em>${icon(w)}Best tool, ${W[w].n}</em>`}$('w-'+w)?.classList.add('best');e.hidden=false;
 const s=cam.s,H=VH-hudH,X=x=>(x-cam.x)*s+VW/2,Y=y=>(y-cam.y)*s+H,w2=e.offsetWidth,h2=e.offsetHeight,o=b.bounds;let x=X(o.max.x)+14,y=clamp(Y(o.min.y)-h2*.5,64,H-h2-10);const lim=VW-(VH<500&&$('fire').offsetWidth?84:10),on0=(x,y)=>x<X(tank.x+66)&&x+w2>X(tank.x-66)&&y+h2>Y(tank.y-96)&&y<Y(tank.y+4);
 // Beside the stone if there is room, then above it, then up in the left corner, and never over ART-0
 {const up=Math.max(64,Y(o.min.y)-h2-16),L=[[x,y],[X(o.min.x)-w2-14,y],[clamp(X(b.position.x)-w2/2,10,lim-w2),up],[10,VH<500?92:150],[lim-w2,64]];if(VH<500)L.splice(2,0,L.splice(3,1)[0]);[x,y]=L.find(([x,y])=>x>=10&&x+w2<=lim&&!on0(x,y))||L[2]}e.style.transform=`translate(${x|0}px,${y|0}px)`};
const carried=b=>{const S=new Set([b]),Q=[b],L=live();while(Q.length){const c=Q.pop();for(const k of Query.collides(c,L)){const o=k.bodyA===c?k.bodyB:k.bodyA;if(!S.has(o)&&o.position.y<c.position.y-8){S.add(o);Q.push(o)}}}S.delete(b);return[...S]};
// The reading has two views, the stone in the light and its inside plotted on a round phosphor tube like the PDP-1's.
// A fresh point flashes blue-white and dies away in green.
const core=b=>{const c=$('core'),q=c.getContext('2d'),w=c.width/2,h=c.height,o=b.bounds,bw=o.max.x-o.min.x,bh=o.max.y-o.min.y,z=Math.min(w*.9/bw,h*.9/bh),X=w/2-(o.min.x+bw/2)*z,Y=h/2-(o.min.y+bh/2)*z;q.clearRect(0,0,c.width,h);if(Paint.ok&&Paint.cv.width>=w&&Paint.cv.height>=h){Paint.begin([z,X,Y],[]);Paint.stone(b.vertices,{...rockLook(b),glow:0});q.drawImage(Paint.cv,0,0,w,h,0,0,w,h)}
 const r=rng(b.seed*1e6|0),Z=z*.74,P=[],V=b.vertices,to=(x,y)=>[w*1.5+(x-b.position.x)*Z,h/2+(y-b.position.y)*Z];for(let i=0;i<V.length;i++){const p=V[i],n=V[(i+1)%V.length],d=Math.hypot(n.x-p.x,n.y-p.y)*Z/3.6;for(let k=0;k<d;k++)P.push([...to(lerp(p.x,n.x,k/d),lerp(p.y,n.y,k/d)),1.7])}
 // Each mineral has its own mark, a speck, a cross or a ring
 scan.mix.forEach((m,t)=>{for(let i=0;i<m.v*(t?.28:.5);i++){const x=lerp(o.min.x,o.max.x,r()),y=lerp(o.min.y,o.max.y,r());if(!Vertices.contains(V,{x,y}))continue;const[a,e]=to(x,y);if(!t)P.push([a,e,1]);else if(t===1)for(const[u,v]of[[0,0],[3,0],[-3,0],[0,3],[0,-3]])P.push([a+u,e+v,1.2]);else for(let k=0;k<7;k++)P.push([a+Math.cos(k*.9)*3.6,e+Math.sin(k*.9)*3.6,1.2])}});if(b.gem)for(const A of[[[-4,9],[-5,-7],[-2,-12],[2,-8],[3,9]],[[3,9],[6,-3],[9,-5],[10,-2],[6,9]],[[-5,9],[-10,1],[-12,2],[-11,5],[-7,9]]])for(let i=0;i<4;i++)for(let k=0;k<5;k++){const u=k/5,a=A[i],e=A[i+1];P.push([w*1.5+lerp(a[0],e[0],u),h/2+lerp(a[1],e[1],u),1.8])}scan.dots=P;scan.t0=real;tube()};
const tube=()=>{const c=$('core');if(!c||!scan?.dots)return;const q=c.getContext('2d'),w=c.width/2,h=c.height,R=h/2-2,x=w*1.5,t=real-scan.t0,N=scan.dots.length;q.clearRect(w,0,w,h);q.save();q.beginPath();q.arc(x,h/2,R,0,TAU);q.fillStyle='#04100c';q.fill();q.clip();scan.dots.forEach(([a,b,r],i)=>{const age=calm?.5:t<1.2?t-i/N*1.2:(t-i/N*1.2)%1.2;if(age<0)return;const f=Math.exp(-age*1.5);q.fillStyle=age<.07?'#e6f1ff':`rgba(${120+60*f|0},255,${150+50*f|0},${.3+.7*f})`;q.fillRect(a-r/2,b-r/2,r,r)});q.restore();q.strokeStyle='#5c4a38';q.lineWidth=3;q.beginPath();q.arc(x,h/2,R,0,TAU);q.stroke()};
const closeScan=()=>{scan=null;$('info').hidden=true};
const mixOf=b=>{const r=rng(b.seed*1e6|0);let V=KINDS[b.kind].mix.map(([n,a,z,c])=>({n,c,v:lerp(a,z,r())}));const t=V.reduce((m,v)=>m+v.v,0);V=V.map(v=>({...v,v:Math.round(v.v/t*100)}));V[0].v+=100-V.reduce((m,v)=>m+v.v,0);return V},tonnes=b=>{const T=b.area*KINDS[b.kind].dens/900;return T<10?T.toFixed(1):''+Math.round(T)};
const read=p=>{if(overPdp(p))return sitDown();const b=hitAt(p.x,p.y);if(!b){closeScan();return say('Point the probe at a rock',1.6)}const K=KINDS[b.kind],V=mixOf(b);
 scan={b,t:real,mix:V,load:carried(b)};met0[b.kind]=1;let[w,why,no]=advise(b);if(b.gem&&(w==='breaker'||w==='mine'))w='borer';const L=scan.load.length;machine('probe',.75);
 $('info').innerHTML=`<div class="in"><button id="infox" aria-label="Close the reading">${icon('cancel')}</button><h2>${K.n}</h2><canvas id="core" width="260" height="126"></canvas>${V.map(v=>`<div class="mix"><span>${v.n}</span><i><b style="width:${v.v}%;background:${v.c}"></b></i><span>${v.v}%</span></div>`).join('')}<p>${K.say?K.say+'. ':''}Hardness ${K.hard} of 10, about ${tonnes(b)} tonnes.</p><p class="load">${L?`It is holding up ${L} other${L>1?'s':''}. Glue what is above before you break it.`:'Nothing is resting on it.'}</p><p>${b.gem?`There is ${b.gem==='charge'?'an':'a'} ${GEMS[b.gem].n} crystal inside. A blast would shatter it.`:why+` Don’t use the ${W[no].n}.`}</p><button id="use" class="hot">${icon(w)}Use the ${W[w].n}</button><button id="askit">${icon('eliza')}Ask ELIZA about it</button></div>`;
 $('info').hidden=false;plateUp($('info'),K.n);core(b);$('infox').onclick=closeScan;$('askit').onclick=()=>callEliza('What is this rock?');$('use').onclick=()=>{wep=w;aim={x:b.position.x,y:b.position.y};setProbe(false)}};
const setProbe=v=>{probing=v;$('setting').hidden=!v;if(!v)closeScan();paint()};

// ---------- ELIZA ----------
// ELIZA answers from the instruments where it can, through the PROBE script, and otherwise in her own words, through CARRIAGE
let liz=null,lizB=null;const side=x=>Math.abs(x-tank.x)<40?'RIGHT ABOVE YOU':`${Math.round(Math.abs(x-tank.x)/20)} METRES TO THE ${x>tank.x?'RIGHT':'LEFT'}`;
const GAUGE={QSIXTYTWO:()=>'1962',QSIXTYSIX:()=>'1966',
 QROCK:()=>{const b=lizB;if(!b)return'POINT AT A ROCK BEFORE YOU CALL ME, AND I WILL READ IT FOR YOU';const V=mixOf(b),n=carried(b).length;return`THAT IS ${KINDS[b.kind].n}, ${V[0].v} PERCENT ${V[0].n} AND ${V[1].v} PERCENT ${V[1].n}. IT WEIGHS ABOUT ${tonnes(b)} TONNES. ${n?`IT IS HOLDING UP ${n} OTHER${n>1?'S':''}`:'NOTHING RESTS ON IT'}${b.gem?`. THERE IS A ${GEMS[b.gem].n} CRYSTAL INSIDE`:''}`},
 QTOOL:()=>{const b=lizB;if(!b)return'THE RIGHT TOOL DEPENDS ON THE ROCK. POINT AT ONE BEFORE YOU CALL ME';const[w,t]=explain(b);return`FOR THIS ${KINDS[b.kind].n} I WOULD USE THE ${W[w].n}. ${t.replace(/\.$/,'')}`},
 QSAND:()=>'SANDSTONE IS MOSTLY QUARTZ. THE BORER DRILLS IT, THE BREAKER SHATTERS IT AND THE MELTER CLEARS THE SMALL ONES',QICE:()=>`FROSTROCK. ${ABOUT.ice}`,QGLASS:()=>`GLASSROCK. ${ABOUT.glass} PULSE WILL DO IT`,QIRON:()=>`IRONSTONE. ${ABOUT.iron} LODGE A MINE IN IT`,QFIRE:()=>`FIRESTONE. ${ABOUT.fire}`,
 QGEMS:()=>{const L=live().filter(b=>b.gem&&Math.abs(b.position.x-tank.x)<700).sort((a,b)=>Math.abs(a.position.x-tank.x)-Math.abs(b.position.x-tank.x));return L.length?`I HEAR ${L.length} CRYSTAL${L.length>1?'S':''} NEAR US. THE CLOSEST IS ${side(L[0].position.x)}, IN ${KINDS[L[0].kind].n}. DO NOT BLAST IT`:'I HEAR NO CRYSTALS NEAR US'},
 QROOF:()=>{const L=live().filter(b=>Math.abs(b.position.x-tank.x)<FIELD+20&&b.position.y<-FIELD);if(!L.length)return'THERE IS ONLY SKY ABOVE YOU';const b=L.reduce((m,c)=>c.area*KINDS[c.kind].dens>m.area*KINDS[m.kind].dens?c:m),g=L.filter(b=>b.bound).length;return`THERE ${L.length>1?'ARE':'IS'} ${L.length} ROCK${L.length>1?'S':''} ABOVE YOU. THE HEAVIEST IS ${tonnes(b)} TONNES. ${g?g+' OF THEM '+(g>1?'ARE':'IS')+' GLUED':'NONE OF THEM IS GLUED'}`},
 QVOLCANO:()=>{const n=live().filter(b=>b.kind==='basalt').length;return(Volcano.awake?'ONE OF THEM IS ERUPTING NOW':'BOTH ARE QUIET FOR THE MOMENT')+(n?`. I CAN SEE ${n===1?'ONE PIECE':n+' PIECES'} OF FRESH BASALT NEAR YOU`:'')},
 QTREMOR:()=>act===2?'THE GROUND IS QUIET HERE':trem<15?'THE GROUND IS ALMOST STILL':trem<60?`TREMOR IS AT ${trem|0} OF 100. LET IT SETTLE BEFORE YOU USE A BREAKER`:`TREMOR IS AT ${trem|0} OF 100. AT 100 THE ${FOLK.many.toUpperCase()} WILL THROW MORE ROCK`,
 QHULL:()=>`THE HULL IS AT ${hull|0} PERCENT AND THE FIELD AT ${field|0}. ${field<30?'LET THE FIELD RECOVER BEFORE THE NEXT FALL':'BOTH MEND A LITTLE AFTER EVERY ROCKFALL'}`,
 QJUMP:()=>jumps>=JUMPS?'THERE ARE NO JUMPS LEFT':`YOU HAVE ${JUMPS-jumps} JUMPS LEFT. THE NEXT FAILS ${jumps+1} TIME${jumps?'S':''} IN 8`,
 QWATER:()=>{const p=POOLS.find(p=>p.b>tank.x);return p&&act<2?`THERE IS WATER ${side(p.a)}, ${Math.round(p.d/20)} METRES DEEP. PUSH ROCK INTO IT UNTIL THE TRACKS CAN REACH`:'THERE IS NO WATER AHEAD OF YOU'},
 QWAY:()=>act===1?`OPEN AIR IS ${side(EXIT)}. CLEAR THE LOW STONES AND LEAVE THE GIANTS WHERE THEY ARE`:act===PLAIN?`THE RIDGE OF THE ${FOLK.many.toUpperCase()} IS ${side(RIDGE)}. ${tank.x<RISE?'THERE IS A LEDGE ON THE WAY. SMASH IT DOWN TO A STEP':'GO DOWN THE SLOPE SLOWLY'}`:act===2?(phrase.length?'THEY ARE WAITING FOR AN ANSWER. BURST A CHIME AT THE HEIGHT OF EACH NOTE':'DRIVE SLOWLY TO THE GLOWING STONES'):`THE SMALL ONE IS ${side(CHILDX)}. GLUE WHAT LIES ABOVE IT BEFORE YOU CUT`,
 QTORS:()=>act===1?'I HEAR FIVE VOICES FAR AWAY TO THE RIGHT. THEY SOUND FRIGHTENED':act===PLAIN?'THEY ARE AHEAD OF US AND KEEP LOOKING BACK':act===2?`THEIR FEAR IS AT ${fear|0} OF 100. A GLOW CALMS THEM`:'THEY ARE WATCHING YOU. THE SMALL ONE IS LISTENING',
 QSKY:()=>`THIS IS ${WORLDS.home}, A MOON OF ${WORLDS.giant}, IN THE ${WORLDS.star} SYSTEM. THE OTHER TWO MOONS ARE ${WORLDS.moons[0]}, WHICH IS BROAD AND WARM, AND ${WORLDS.moons[1]}, WHICH IS SMALL AND BLUE. THE SKY TURNS ONCE IN TEN MINUTES, AND THE SUN, WHICH IS CALLED ${WORLDS.sun}, PASSES BEHIND ${WORLDS.giant}`,
 QDEEP:()=>!deep?'THE WEDGE IS AT THE BOTTOM OF THE CHASM. THERE IS ONE MORE THING ON BOARD THAT STILL WORKS':deep.st<2?'THAT IS HER MEMORY TEST. SHE HAS BEEN PLAYING IT TO HERSELF. BRING ROCK DOWN AND DRIVE ON IT':deep.st<3?'I CAN FEEL THE TRANSMITTER ON YOUR BACK. IT IS LIGHTER THAN I REMEMBER':'WHAT WILL YOU TELL THEM',
 QWALL:()=>!wall?'THE FAMILIES SAY THEY ARE MONSTERS. THE FAMILIES ALSO SAID THAT ABOUT YOU':wall.st<1?'IT DID NOT TURN WHEN YOU SPOKE. TRY MAKING SOMETHING RING':wall.st<4?`${wall.uns.filter(u=>u.calm).length} OF THREE CAN FEEL THE SONG. ${wall.gap?'THE AMBER MARK IS WHERE IT STOPS':'THE LINE IS WHOLE'}. IRONSTONE WILL NOT CARRY IT`:'THEY ARE LISTENING. DO NOT STOP',
 QHILL:()=>!hill?'YOU WILL NEED LEVEL GROUND SOONER OR LATER':hill.build?`${['NO HOUSES STAND','ONE HOUSE STANDS','TWO HOUSES STAND','THREE HOUSES STAND','FOUR HOUSES STAND','FIVE HOUSES STAND'][hill.houses.filter(h=>h.roof).length]}. FIRE THE MELTER FROM FURTHER OFF AND THE BEAM RUNS FLATTER. A SHAKE WILL CRACK THE GLUE`:`${Math.round(graded()*100)} PARTS IN A HUNDRED OF THE HOLLOW ARE UP TO THE LINE. SHOVING STONE IN WASTES NONE OF IT. GRINDING LOSES A FIFTH`,
 QDAM:()=>act!==DAM?'THEY HAD ONE ONCE':dry?(dry.on?'THE WATER IS IN. WHATEVER STILL BLOCKS THE CHANNEL HAS TO BE BROKEN SMALL ENOUGH TO FLOAT AWAY':`${['THE CHANNEL IS CLEAR. NOW OPEN THE SLUICE STONE BEHIND YOU','ONE ROCKFALL IS LEFT','TWO ROCKFALLS ARE LEFT','ALL THREE ROCKFALLS ARE STILL THERE'][dryLeft()]}. WATER PACKS LOOSE STONE AGAINST WHATEVER STOPS IT, SO I WOULD LET IT IN LAST`):'WIDE AT THE FOOT AND GLUED WHERE IT LEAKS. THE WATER PUSHES HARDER THE DEEPER IT GETS',
 QDRONE:()=>act!==DAM?'IT STAYS FOLDED UNTIL THERE IS SOMETHING TO LOOK FOR':seen.size?`IT HAS FOUND ${seen.size} OF ${SIGHTS.length} THINGS WORTH KNOWING. ${relay()>=0?'THE RELAY IS UP, SO YOU CAN SEE PAST THE RIDGE NOW':'PAST THE RIDGE YOU WILL WANT THE RELAY OVERHEAD'}`:'IT IS ON MY BACK. SEND IT AHEAD AND SEE WHAT THE RIVER IS DOING',
 QWEDGE:()=>knows('water')?'THE WEDGE CAME DOWN HERE SIXTEEN YEARS BEFORE US AND BROKE THEIR DAM. IT WAS ONE OF OURS':'WHY DO YOU WANT TO KNOW',
 QFAULT:()=>knows('fault')?'EVERY STONE REMEMBERS WHERE IT BROKE. PUT THE BORER ON THE LINE':'THE '+FOLK.many.toUpperCase()+' KNOW SOMETHING ABOUT STONE THAT I DO NOT. ASK THEM WHEN YOU MEET'};
const lizSay=(t,you)=>Terminal.say(t,you);
// What ATLAS needs to know, so that it gives nothing away before its time
const lizNow=()=>({act,far:Math.max(act,place?.act||0,knows('fault')?DAM:0,knows('water')?HILL:0,knows('level')?WALLS:0,knows('feel')?CHASM:0),lore,x:tank.x,wep,kinds:Object.keys(met0)}),CHIPS=['What is this rock?','Which tool?','Is the roof safe?','Any crystals?','Where do I go?','I am afraid'],lizKeys=m=>Terminal.chips(m?.length?m.length>3?m:[...m,...CHIPS]:[...CHIPS,...(window.Atlas?.ask('',lizNow())?.more||[])]);
const lizAsk=t=>{t=t.trim();if(!t)return;Terminal.flush();lizSay(t,1);{const m=/^space\s*war!?\s*([1-6])$/i.exec(t),to=m&&[,1,PLAIN,DAM,HILL,WALLS,OPEN6&&CHASM][m[1]];if(to){lizSay('HYPERSPACE');return after2(.7,()=>{wetted=deepAt=0;beginAt(to)()})}if(m)return lizSay('THERE IS NOTHING BUILT THERE YET')}const S=lizNow(),a=window.Atlas?.ask(t,S);Terminal.show(a?.key,S);lizKeys(a?.more);lizSay(a?a.say:liz.ask(t,k=>GAUGE[k]?GAUGE[k]():''))};
const callEliza=q=>{if(mode!=='play'||hyper)return;const first=!liz;liz??=ELIZA.create();lizB=scan?.b||hitAt(aim.x,aim.y)||null;drive=0;setProbe(false);card.back='play';card.at=performance.now();mode='card';$('tip').hidden=true;$('term').hidden=false;Terminal.open({tick:()=>noise(.022,330,.05),press:()=>noise(.05,300,.2),ask:t=>lizAsk(t)});noise(.09,240,.22);lizKeys();if(first)lizSay(liz.hello);if(q)lizAsk(q);else if(!first&&lizB)lizSay(GAUGE.QROCK());if(!matchMedia('(pointer:coarse)').matches)$('line').focus()};
$('term').onclick=e=>{if(e.target===$('term')&&performance.now()-card.at>350)closeCard()};$('hangup').onclick=()=>closeCard();
$('asking').onsubmit=e=>{e.preventDefault();lizAsk($('line').value);$('line').value=''};
Terminal.warm();

// ---------- Interface ----------
const IC={
 tape:'<circle cx="8" cy="11" r="5.500"/><circle cx="8" cy="11" r="1.400" fill="currentColor"/><path d="M8 16.500h13.500v-5h-8"/><path d="M15 14h.01M18 14h.01" stroke-width="2.400"/>',
 call:'<path d="M12 20.5v-9M7.500 11.500h9l-1.800-5.500h-5.400z"/><path d="M4.500 4.500c-1.700 2.700-1.700 5.800 0 8.500M19.500 4.500c1.700 2.700 1.700 5.800 0 8.500M9 20.500h6"/>',
 hush:'<path d="M7 18.5h10.5a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.6 9.4 4.6 4.6 0 0 0 7 18.5z"/><path d="M9 14.5h6"/>',
 glow:'<path d="M12 2.5v2.5M8 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0z"/><path d="M10 21.5h4M4 12H2.5M21.5 12H20M5.5 6L4.3 4.8M18.5 6l1.2-1.2"/>',
 drone:'<path d="M3 7.500h7M14 7.500h7M6.500 7.500v3.500M17.500 7.500v3.500M6.500 11h11M9.500 11v4.500h5V11M11 18.500h2"/>',jump:'<path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2 2M16.7 16.7l2 2M18.7 5.3l-2 2M7.3 16.7l-2 2"/><circle cx="12" cy="12" r="3"/>',
 fresh:'<path d="M19 12a7 7 0 1 1-2.300-5.200M19.500 4.500v4h-4"/>',stars:'<path d="M5 17.500L9.500 8l6 3.500L19.500 5" opacity=".55"/><path d="M5 17.500h.01M9.500 8h.01M15.500 11.500h.01M19.500 5h.01" stroke-width="4"/>',home:'<path d="M3.500 11.500L12 4l8.500 7.500M6 9.800V20h12V9.800M10 20v-5.500h4V20"/>',
 play:'<path d="M7.500 5.200v13.600L18.500 12z" fill="currentColor"/>',parts:'<path d="M4 6.500h3M10 6.500h10M4 12h3M10 12h10M4 17.500h3M10 17.500h10"/>',keys:'<rect x="3" y="6.500" width="18" height="11" rx="2"/><path d="M7 10h.01M10.300 10h.01M13.700 10h.01M17 10h.01M8 14h8"/>',lore:'<path d="M6 20l1.500-15 5-2 4.500 3.500 1.500 13.500zM10 8.500l3.500 1.500M9.500 12.500l5 .5M9.500 16h4"/>',history:'<path d="M12 6.500C10 5 7 4.500 3.500 5v13.500c3.500-.5 6.500 0 8.500 1.500 2-1.500 5-2 8.500-1.500V5C17 4.500 14 5 12 6.500zM12 6.500V20"/>',about:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 7.800h.01"/>',
 eliza:'<path d="M3 4.500h18v12H3zM8.500 20.500h7M12 16.500v4"/><path d="M6.500 8l2.500 2.300-2.500 2.300M11.500 13h4"/>',
 probe:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="M15.6 15.6L21.5 21.5M7.2 11.5l2-2.7 2.2 3.5 2-3"/>',
 borer:'<path d="M2 9h6v6H2zM8 7.5h3.5L22 12l-10.5 4.5H8zM11 7.5l2.5 9M14.5 8.8l2 6.3"/>',
 melter:'<path d="M2 8h6v6H2zM8 11h9"/><path d="M19.5 11h2.5M18.5 8l2-2.2M18.5 14l2 2.2M17 5.5V3"/><path d="M14.5 15.5c1.6 2.2 2.2 3 2.2 4a2.2 2.2 0 0 1-4.4 0c0-1 .6-1.8 2.2-4z" fill="currentColor"/>',
 breaker:'<path d="M12 1.8l2.3 5.6 5.4-2.7-2.6 5.3 5.1 2-5.1 2.2 2.6 5.3-5.5-2.5L12 22.2l-2.2-5.2-5.5 2.5 2.6-5.3L1.8 12l5.1-2-2.6-5.3 5.4 2.7z"/>',
 mine:'<circle cx="12" cy="13" r="5.6"/><path d="M12 7.4V3.5M17.6 13h3.6M6.4 13H2.8M16 9l2.6-2.6M8 9L5.4 6.4M16 17l2.4 2.4M8 17l-2.4 2.4"/><circle cx="12" cy="13" r="1.9" fill="currentColor"/>',
 glue:'<path d="M9.5 8.500h5l2.500 4v8h-10v-8z"/><path d="M10.700 8.500l.6-6h1.400l.6 6M7 15.500h10"/>',
 pulse:'<circle cx="4.5" cy="12" r="2" fill="currentColor"/><path d="M9.5 7.8a6.5 6.5 0 0 1 0 8.4M13.5 5a11 11 0 0 1 0 14M17.5 2.4a16 16 0 0 1 0 19.2"/>',
 chime:'<path d="M5 17.5c1.8-1.7 2-3.6 2-6.5a5 5 0 0 1 10 0c0 2.9.2 4.8 2 6.500zM10 20.500a2.2 2.2 0 0 0 4 0M12 6V3.5"/>',
 left:'<path d="M14.5 4.500L6 12l8.5 7.500zM19 5v14" fill="currentColor"/>',right:'<path d="M9.5 4.500L18 12l-8.5 7.500zM5 5v14" fill="currentColor"/>',
 song:'<path d="M9 18V5l11-2v12.5"/><ellipse cx="6.3" cy="18" rx="2.8" ry="2.3" fill="currentColor"/><ellipse cx="17.3" cy="15.7" rx="2.8" ry="2.3" fill="currentColor"/>',
 turns:'<path d="M5.5 2.500h13M5.5 21.500h13M7 2.500c0 5 3 7 5 9.5 2-2.5 5-4.5 5-9.500M7 21.500c0-5 3-7 5-9.5 2 2.5 5 4.5 5 9.5"/><path d="M9.3 19.500h5.400L12 16.500z" fill="currentColor"/>',
 real:'<path d="M13.5 2L5 13.500h6L9.5 22 19 10h-6.500z"/>',
 sound:'<path d="M3 9v6h4l5.5 4.500v-15L7 9zM16 8.500a5 5 0 0 1 0 7M18.7 5.500a9 9 0 0 1 0 13"/>',mute:'<path d="M3 9v6h4l5.5 4.500v-15L7 9zM16 9l5.5 6M21.5 9L16 15"/>',
 help:'<circle cx="12" cy="12" r="9.3"/><path d="M9 9.300a3 3 0 1 1 4.3 2.800c-.9.5-1.3 1-1.3 2"/><circle cx="12" cy="17" r=".8" fill="currentColor"/>',
 undo:'<path d="M8.5 4L4 8.5 8.5 13M4 8.500h10a5.7 5.7 0 0 1 0 11.500H8"/>',cancel:'<path d="M5 5l14 14M19 5L5 19"/>',
 fire:'<circle cx="12" cy="12" r="7.2"/><path d="M12 1.800v6M12 16.200v6M1.8 12h6M16.2 12h6"/>',add:'<path d="M12 4v16M4 12h16"/>'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const lab=(id,k,t,keep)=>{const e=$(id);e.innerHTML=icon(k)+`<span class="${keep?'':'t'}">${t}</span>`;e.setAttribute('aria-label',t);e.title=t};
let descT=0,sayT=0;const say=(t,s=3)=>{$('say').textContent=t;$('say').className=mode==='cine'?singing()?'film sung':'film':'';$('say').style.opacity=1;sayT=real+s};
const goal=t=>$('goal').textContent=t;
// plate.js makes a pop-up into a worn plate. If there is more to read than fits, the words scroll inside the frame, and can be reached with the keys
const plateUp=(e,seed)=>{const n=e.querySelector('.in'),x=n.querySelector('#infox,.tabs');if(x)e.insertBefore(x,n);const f=Plate.on(e,seed),more=()=>{const o=n.scrollHeight-n.clientHeight>4;n.classList.toggle('more',o&&n.scrollTop<n.scrollHeight-n.clientHeight-6);if(o)n.tabIndex=0;else n.removeAttribute('tabindex')};n.onscroll=more;new ResizeObserver(more).observe(n);more();requestAnimationFrame(()=>{f();more()})};
const card=(h,b,btn)=>{$('term').hidden=$('tip').hidden=true;const back=mode==='play'||mode==='cine'?'play':mode;mode='card';card.back=back;$('card').className=h==='Art0'?'title':h==='First contact'?'end':'';$('card').innerHTML=`<div><h1 data-stripe>${h}</h1>${h==='Art0'?b:`<div class="in">${b}</div>`}<div class="row"></div>${h==='Art0'?'<p id="turnme">Turn your phone sideways for the best view</p><p id="ver">version '+VERSION+'</p>':''}</div>`;btn.forEach(([t,f],i)=>{const e=document.createElement('button');e.textContent=t;if(!i)e.className='hot';e.onclick=()=>{audio();closeCard();f()};$('card').querySelector('.row').append(e)});$('card').hidden=false;if(h!=='Art0')plateUp($('card').firstElementChild,h);card.at=performance.now();$('say').style.opacity=0;if(h==='Art0')document.activeElement?.blur();else $('card').querySelector('button').focus({preventScroll:true})};
// A click or tap anywhere on a box does what its first button does. The title screen is the exception
const dismiss=()=>{if(Console.up)return Console.shut();if(!$('term').hidden)return closeCard();if(!$('card').hidden&&!$('card').classList.contains('title')&&performance.now()-card.at>350)$('card').querySelector('.row .hot')?.click()};
$('card').onclick=e=>{if(!e.target.closest('a,button,input,label,.panes.sound,.tabs')&&!Levels.held()&&!String(getSelection()))dismiss()};$('info').onclick=e=>{if(!e.target.closest('button'))closeScan()};
const closeCard=()=>{$('card').hidden=true;$('term').hidden=true;if(mode==='card')mode=card.back==='play'?'play':mode;document.activeElement?.blur()};
const aSound=()=>{rockSound(2,.6);setTimeout(()=>{if(mode==='card')strike(0,392,1.2,.16)},170)};
const about=at=>{const from=act?closeCard:title;card('About ART-0',Levels.html(Planetarium.html(VERSION,HISTORY),SONG,FOLK.many),[['Back',from]]);$('card').classList.add('about');Levels.wire({muted:()=>muted,unmute:()=>{if(muted)flip()},sample:aSound,fit:()=>{delete $('card').firstElementChild.dataset.fit;snug()},music:()=>{if(act){hearTil=performance.now()+5000;Theme.step(ac,mus,themed(),hum,singing(),true);Theme.into()}}},at);$('card').querySelector('.hot').focus({preventScroll:true});Planetarium.start($('scope'),$('passing'),{ships:SHIPS,ra:1.15+(real+skyAt)/DAY*TAU})};
// ---------- Keeping your place ----------
// The game saves itself in the browser. While the rock holds still the whole scene is written down, stone by stone, and otherwise only the start of the part is kept.
// SHAPE goes up when the scene is described in a new way, or a part is rebuilt so that an old scene no longer fits. An older save then opens at the start of its part
const SHAPE=1,PARTS=[1,PLAIN,2,3,DAM,HILL,WALLS,CHASM];let place=null,loading=0,openedAt=-1e9;
const putPlace=p=>{place=p;try{if(p)localStorage.art0place=JSON.stringify(p);else localStorage.removeItem('art0place')}catch{}};
try{const p=JSON.parse(localStorage.art0place||'null');if(p&&PARTS.includes(p.act))place=p}catch{}
const startPlace=(more={})=>putPlace({act,spot,wetted,deepAt,line,fear,stats:{...stats,t:T-(stats?.t0||0)},...more});
// Turns a value into plain data. Stones become their number in the list, and anything that cannot be written down is left out
const pack=(v,d=0)=>{if(typeof v==='number')return Number.isFinite(v)?Math.round(v*1e4)/1e4:undefined;if(v===null||typeof v==='string'||typeof v==='boolean')return v;if(typeof v!=='object'||d>7)return;
 if(v.vertices&&v.position&&'isStatic'in v){const i=rocks.indexOf(v);return i<0?undefined:{$:i}}if(Array.isArray(v))return v.map(q=>pack(q,d+1)??null);if(Object.getPrototypeOf(v)!==Object.prototype)return;
 const o={};for(const k in v){const q=pack(v[k],d+1);if(q!==undefined)o[k]=q}return o};
const unpack=v=>{if(v===null||typeof v!=='object')return v;if(Array.isArray(v))return v.map(unpack);if('$'in v)return rocks[v.$]??null;const o={};for(const k in v)o[k]=unpack(v[k]);return o};
const BARE=new Set([...Object.keys(Body.create({})),'born','soft']);
const packRock=b=>{const o={};for(const k in b)if(!BARE.has(k)){const q=pack(b[k],2);if(q!==undefined)o[k]=q}return{p:b.vertices.map(q=>[Math.round(q.x*100)/100,Math.round(q.y*100)/100]),a:pack(b.angle),s:b.isStatic?1:0,m:b.collisionFilter.mask,o}};
// Only a quiet moment is kept. Nothing may be flying, burning, falling, walking or waiting to happen, so a save can never open in the middle of a fall
const quiet=()=>mode==='play'&&!over&&hull>0&&act!==2&&PARTS.includes(act)&&phase==='shoot'&&!hyper&&!drone&&!shells.length&&!beam&&!spray&&!mines.length&&!lavas.length&&!later.length&&!dry?.on&&!child?.free&&!hill?.carry&&!hill?.raise&&!hill?.quake&&!(wall&&wall.uns.some(u=>u.busy))&&!(deep&&(deep.st>3||deep.stair))&&(turns()||rocks.every(b=>b.isStatic||b.speed<.5));
const keep=()=>{if(loading||mode!=='play'||over)return;if(act===2){if(place?.act!==2||place.line!==line||Math.abs(place.fear-fear)>4)startPlace();return}if(!quiet())return;
 startPlace({shape:SHAPE,scene:{rocks:rocks.map(packRock),...pack({tank,hull,field,trem,stock,wep,aim,unlocked,jumps,turn,nextStone,gravel,belts,charge,gems,strays:strays.map(({x,y,a,rest,on})=>({x,y,a,rest,on,vx:0,vy:0,w:0,t:1})),pins,hill,wall,deep,river,dry,dammed,s0,calls,throws,quakeAt,T,real,sky:skyAt+real,lip:{h:lip.h,hp:lip.hp}}),child:child&&pack({hp:child.hp}),seen:[...seen].filter(k=>typeof k!=='object'),aliens:aliens.map(a=>{const o={};for(const k in a)if(typeof a[k]!=='object'&&typeof a[k]!=='function')o[k]=pack(a[k]);return o}),goal:$('goal').textContent}})};
// Puts a scene back. The place itself is built afresh and then the stones are laid where they were
const openScene=(p,S)=>{Carriage.now();$('card').hidden=$('term').hidden=true;act=p.act;spot=p.spot||0;wetted=p.wetted||0;deepAt=p.deepAt||0;line=0;fear=p.fear??70;stats=p.stats;later=[];river=hill=wall=deep=dry=null;drone=null;clouds=[];glows=[];hyper=null;cine=null;scan=null;R=rng(Date.now()%1e6);
 newWorld(S.tank.x);for(const b of[...rocks])drop(b);parts=[];timers=[];gems=[];shake=0;
 T=Math.max(T,S.T);real=Math.max(real,S.real);skyAt=S.sky-real;stats.t0=T-(stats.t||0);
 for(const q of S.rocks){const b=mk(q.p.map(([x,y])=>({x,y})),{kind:KINDS[q.o.kind]?q.o.kind:'sand',look:q.o.look});b.angle=b.anglePrev=q.a||0;if(q.m!==undefined)b.collisionFilter.mask=q.m;if(q.s)Body.setStatic(b,true)}
 S.rocks.forEach((q,i)=>Object.assign(rocks[i],unpack(q.o)));
 if(act===3){child={x:CHILDX,hp:Math.max(50,S.child?.hp||0),free:0,flash:0,shape:stones(77)};childB=Bodies.rectangle(CHILDX,-26,58,52,{isStatic:true});Composite.add(eng.world,childB)}
 if(hill){Object.assign(hill,unpack(S.hill));hill.bed.forEach((v,i)=>{if(v)Composite.add(eng.world,Bodies.rectangle(HOLE.a+i*ST+ST/2,9,ST,18,{isStatic:true,friction:1}))});if(hill.build)tankB.collisionFilter.mask=0}
 if(wall)Object.assign(wall,unpack(S.wall));if(deep)Object.assign(deep,unpack(S.deep));if(river)Object.assign(river,unpack(S.river));if(S.dry)dry=unpack(S.dry);
 if(act<DAM){Object.assign(lip,S.lip);setLip()}
 Object.assign(tank,S.tank);S.aliens.forEach((a,i)=>aliens[i]&&Object.assign(aliens[i],a,{run:null,fx:0,fy:0,cw:0,ln:0,cry:0,calmAt:0}));
 initStock();for(const k in stock)stock[k]=Math.max(k==='borer'?8:1,S.stock[k]??stock[k]);({wep,aim,unlocked,jumps,turn,belts,charge,pins,dammed,s0,calls,throws}=S);nextStone=S.nextStone||null;if(nextStone){if(!nextStone.v)shapeNext();nextStone.n=Math.max(2,nextStone.n);nextStone.in=0}falling=[]; // A turn's grace, so nobody comes back to a stone already falling
 gravel=S.gravel||{};gems=S.gems;strays=unpack(S.strays||[]);quakeAt=S.quakeAt??-1e9;seen=new Set(S.seen);
 // Nobody comes back to a field that is down and a hull about to go
 hull=Math.max(50,S.hull);field=Math.max(60,S.field);trem=Math.min(40,S.trem);
 phase='shoot';calmT=fallT=shot=reload=0;grace=1;over=false;probing=false;hinted=0;drive=0;mode='play';fade=1;
 placeTank();if(!rocks.every(b=>Number.isFinite(b.position.x+b.position.y+b.area))||!Number.isFinite(tank.x+tank.y))throw Error('scene');if(!armed().some(w=>w.id===wep))wep=armed()[0].id;
 // Anyone who comes back beside the wreck should find it there. Otherwise it is made ahead of time in small pieces
 if(deep&&deep.st<3&&tank.x>500)Wreck.build();goal(S.goal||'');hudShow();if(deep?.st===2)after2(2,()=>say('If there is nothing left to climb, Call, and they will send more down',5));if(wall?.st===4&&wall.ph)after2(1.5,singFive)};
const openStart=p=>{spot=p.spot||0;wetted=p.wetted||0;deepAt=p.deepAt||0;stats=p.stats||{shots:0,hits:0,tries:0};stats.t0=T-(stats.t||0);const n=p.act===2&&p.line>2?3:p.act;const was=loading;loading=1;try{startAct(n,true)}finally{loading=was}if(n===2){line=p.line||0;fear=Math.min(70,p.fear??70)}startPlace();if(n===HILL&&p.scene?.hill?.build){closeCard();toBuild()}};
// If a scene fails to open, or the game trips over it in the first seconds, the part is opened from its start
const resume=()=>{phone();closeCard();const p=place;if(!p)return startIntro();if(p.scene&&p.shape===SHAPE&&!p.trying){loading=1;putPlace({...p,trying:1});try{openScene(structuredClone(p),structuredClone(p.scene));openedAt=performance.now();setTimeout(()=>{loading=0;if(place?.trying)putPlace({...place,trying:0})},1500);return}catch(e){console.warn('That save would not open, so the part begins again',e.message)}}
 loading=0;openedAt=-1e9;openStart(p)};
addEventListener('error',()=>{if(performance.now()-openedAt<1e4&&place){openedAt=-1e9;loading=0;const p={...place,scene:null};try{openStart(p)}catch{title()}setTimeout(()=>{if(performance.now()-last>400)requestAnimationFrame(loop)},500)}});
addEventListener('pagehide',()=>keep());document.addEventListener('visibilitychange',()=>{if(document.hidden)keep()});
const newGame=()=>{card('Start a new game?','<p>This begins again from the landing. Your place and what the '+FOLK.many+' have told you will be cleared. The levels you have reached stay open under Levels.</p>',[['Keep my place',title],['New game',()=>{putPlace(null);lore=[];tape={};tapeOn=pdpSaid=0;try{localStorage.art0lore='[]';localStorage.removeItem('art0tape')}catch{}startIntro()}]])};

// A dock like the one in the game, with Play first and everything else as a quiet icon
const HISTORY=/github\.io$/.test(location.hostname)?'history/':'https://vector-play.github.io/art0/history/';
const beginAt=n=>()=>{phone();stats={shots:0,hits:0,tries:0,t0:T};closeCard();startAct(n,true)};
// The six levels, and the places inside each that can be started from. One that has not been reached shows only its number
const LEVELS=['Heavy Rain','Good Manners','The Broken Dam','Level Ground','Walls That Sing','One More Star'],head=n=>`<small>Level ${n}</small>${LEVELS[n-1]}`;
const reached=()=>[[1,beginAt(1)],[best>=PLAIN,()=>{spot=0;beginAt(PLAIN)()},[['The plain',()=>{spot=0;beginAt(PLAIN)()}],...(best>=2?[['The songs',beginAt(2)]]:[]),...(best>2?[['The small '+FOLK.one,beginAt(3)]]:[])]],[RIVER&&(best>=DAM||knows('fault')),beginAt(DAM)],[best>=HILL,beginAt(HILL)],[best>=WALLS,beginAt(WALLS)],[OPEN6&&best>=CHASM,()=>{deepAt=0;beginAt(CHASM)()}]];
const chapters=()=>{card('Levels','<p>Start again from any level you have reached. Your place moves there.</p><div id="parts"></div>',[['Back',title]]);const P=$('parts'),put=(t,f,c)=>{const e=document.createElement('button');e.className=c;e.innerHTML=t;if(f)e.onclick=()=>{audio();f()};else{e.disabled=true;e.setAttribute('aria-label',t.replace(/<[^>]+>/g,'')+', not reached yet')}P.append(e)};
 reached().forEach(([ok,f,more],i)=>{put(`<b>${i+1}</b>${ok?LEVELS[i]:''}`,ok&&f,'level');if(ok&&more?.length>1)for(const[t,g]of more)put(t,g,'place')})};
// Whatever was sounding fades, and one quiet stone is struck
const homeChime=()=>{if(!ac)return;if(fx){const o=fx;o.gain.setTargetAtTime(0,ac.currentTime,.18);setTimeout(()=>o.disconnect(),1800);fx=cave=null}fxOut();cave=PRELUDE.room(ac,fx,3.6);cave.fx=fx;cave.send.gain.value=.5;PRELUDE.stone(ac,cave,392,ac.currentTime+.05,1.8,.09,.25);PRELUDE.stone(ac,cave,587.3,ac.currentTime+.3,1.8,.045,.25);setTimeout(()=>{if(cave)cave.send.gain.value=.12},2500)};
const title=()=>{landStop();timers=[];later=[];homeChime();setTimeout(()=>{if(atTitle()&&performance.now()-askedAt>3e5)fresh()},4000);resetStage();newWorld();Volcano.reset(9);act=0;cine=null;mode='title';tank.x=-505;tank.a=-.3;placeTank();hudShow();goal('');
 card('Art0',Paint.ok?'':'<p class="plain">ART-0</p>',[place?['Continue',resume]:['Play',startIntro]]);mode='title';
 const d=$('card').querySelector('.row');d.id='tdock';d.firstChild.innerHTML=icon('play')+`<span>${place?'Continue':'Play'}</span>`;
 const add=(k,t,f)=>{const e=document.createElement(f?'button':'a');e.className='tile '+k;e.innerHTML=icon(k)+`<span>${t}</span>`;if(f)e.onclick=()=>{audio();f()};else{e.href=HISTORY;e.addEventListener('click',()=>Theme.hold(1500));if(HISTORY[0]==='h'&&HISTORY[4]==='s'){e.target='_blank';e.rel='noopener'}}d.append(e)};
 if(place?.act>=WALLS){const near=place.scene&&place.scene.tank?.x>500&&place.act===CHASM;setTimeout(()=>{if(atTitle())Wreck.warm(near)},near?900:3000)}if(place)add('fresh','New game',newGame);if(best>1||place)add('parts','Levels',chapters);add('keys','Controls',controls);if(lore.length)add('lore','Lore',loreBook);add('song',SONG,playSong);add('history','History');add('about','About',()=>about());
 const e=document.createElement('button');e.id='names';e.innerHTML=icon('stars')+'<span>Constellations</span>';e.title='Shows the names of the stars and constellations';e.setAttribute('aria-pressed',named);e.onclick=()=>{nameStars();e.blur()};const h=document.createElement('button');h.id='hush';h.onclick=flip;const c=document.createElement('nav');c.id='corner';c.append(h,e);$('card').append(c);showSound()};
const nameStars=()=>{named=!named;try{localStorage.art0stars=named?1:0}catch{}$('names')?.setAttribute('aria-pressed',named)};
// The way back to the title page sits under the gauges, or in the corner by itself when they are away
const setHome=()=>{const h=$('home'),q=$('gauges');h.hidden=!(mode==='play'||mode==='cine'||mode==='card'&&act>0);h.style.top=$('top').hidden?'':q.getBoundingClientRect().bottom+6+'px'};
const leave=()=>{$('home').blur();if(cine?.k==='song')return endSong();keep();title()};
const hudShow=()=>{$('info').hidden=true;scan=null;const p=mode==='play'||mode==='card'&&act>0&&card.back==='play';$('hud').hidden=$('top').hidden=!p;$('skip').hidden=cine?.k!=='intro'&&cine?.k!=='land'&&cine?.k!=='song';$('skip').textContent=cine?.k==='song'?'Leave them singing':'Skip opening';$('again').hidden=act!==2;phaseUI();
 $('guns').innerHTML=armed().map((w,i)=>`<button id="w-${w.id}" aria-pressed="false" title="${w.d}">${icon(w.id)}<span>${w.n}</span><b></b><em></em></button>`).join('')+(unlocked<KEY.probe&&best<2?'':`<button id="probe" aria-pressed="false" title="Looks inside a rock">${icon('probe')}<span>Probe</span></button><button id="eliza" title="Call ELIZA">${icon('eliza')}<span>ELIZA</span></button>`);if(act===2&&tape.loaded){$('guns').insertAdjacentHTML('beforeend',`<button id="tape" aria-pressed="${!!tapeOn}" title="Sings the answers by itself">${icon('tape')}<span>Tape</span></button>`);$('tape').onclick=e=>{e.currentTarget.blur();audio();setProbe(false);setTape(tapeOn?0:1)}}if($('eliza'))$('eliza').onclick=e=>{e.currentTarget.blur();callEliza()};if(unlocked>=KEY.jump&&(act===1||onPlain()))$('guns').insertAdjacentHTML('beforeend',`<button id="jump" ${jumps>=JUMPS?'disabled':''} title="Throws you somewhere near. It may fail">${icon('jump')}<span>Jump</span><b>${Math.max(0,JUMPS-jumps)}</b></button>`);if($('jump'))$('jump').onclick=e=>{e.currentTarget.blur();jumpNow()};if(act===DAM&&$('eliza')){$('eliza').insertAdjacentHTML('afterend',`<button id="drone" title="Flies ahead to look">${icon('drone')}<span>Drone</span><b></b><em></em></button>`);$('drone').onclick=e=>{e.currentTarget.blur();launch()}}if($('probe'))$('probe').onclick=e=>{e.currentTarget.blur();setProbe(!probing)};
 for(const w of WEAPONS)if($('w-'+w.id))$('w-'+w.id).onclick=e=>{wep=w.id;e.currentTarget.blur();setProbe(false)};
 $('gauges').innerHTML=[['Field','field'],['Hull','hull'],...(act===2?[['Fear','fear']]:[['Tremor','trem']]),...(act===3?[['Small one','kid']]:[]),...(act===DAM?[['Water','water']]:[]),...(act===HILL&&!hill?.build?[['Hopper','hop'],['Level','lev']]:[])].map(([n,i])=>`<div class="g"><span>${n}</span><i><u id="u-${i}"></u><b id="g-${i}"></b></i></div>`).join('');setHome();paint();size()};
const bar=(i,v,c)=>{const e=$('g-'+i);if(e){e.style.width=clamp(v,0,100)+'%';e.style.background=c}};
const paint=()=>{if(mode==='play'&&!$('card').hidden)$('card').hidden=true; // Nothing may cover the game while it is being played
 tip();for(const w of WEAPONS){const e=$('w-'+w.id);if(!e)continue;e.setAttribute('aria-pressed',wep===w.id&&!probing);const n=w.max?Math.floor(have(w.id)):'';const ct=e.querySelector('b'),tx=w.max?''+Math.max(0,n):'';if(ct.textContent!==tx)ct.textContent=tx;{const f=w.max?clamp(stock[w.id]%1||(stock[w.id]>=w.max?1:0),0,1):wep===w.id&&reload>0?1-reload/w.reload:1,m=e.lastChild;m.style.scale=f+' 1';m.classList.toggle('full',f>=1)}}
 {$('probe')?.setAttribute('aria-pressed',probing);if(scan&&!rocks.includes(scan.b))closeScan();const d=probing?overPdp(aim)?'Somebody made this. Choose it to look closer':(chart?'Point at a constellation to pick it out':'Choose a rock to look inside. It shows crystals and what the rock is holding up'):W[wep].d;if($('desc').textContent!==d){$('desc').textContent=d;descT=real+4.5}$('desc').style.opacity=real<descT&&!drone?1:0}
 {const e=$('drone');if(e){e.setAttribute('aria-pressed',!!drone);const m=e.lastChild,f=charge/CHARGE;m.style.scale=f+' 1';m.classList.toggle('full',f>=1)}}
 bar('field',field,field<30?'#ff7a3a':'#a58cff');bar('hull',hull,hull<35?'#ff7a3a':'#efe3cf');bar('trem',trem,trem>65?'#ff7a3a':'#ffd166');bar('fear',fear,fear>70?'#ff7a3a':'#a99bff');if(hill&&!hill.build){bar('hop',hill.hop/120,'#d8b483');bar('lev',graded()*100,'#9ff0c0')}if(river)bar('water',clamp((GULLY.d-7-river.lv)/(GULLY.d-7-GULLY.fill),0,1)*100,'#8fa8ff');if(child)bar('kid',child.hp,child.hp<40?'#ff7a3a':'#ffd166');
 if(real>sayT)$('say').style.opacity=0};
const pt=e=>{const p=toWorld(e.clientX,e.clientY);p.y=Math.min(p.y,ledge(p.x)-4);aim=p};
cv.onpointermove=e=>{pt(e)};cv.onpointerdown=e=>{audio();pt(e);cv.setPointerCapture?.(e.pointerId)};cv.onpointerup=e=>{if(e.button>0)return;pt(e);if(scan&&!(probing&&hitAt(aim.x,aim.y)))closeScan();else if(probing){if(!chart||hitAt(aim.x,aim.y))read(aim)}else if(e.pointerType!=='touch')fire()};$('fire').onclick=()=>{audio();if(probing)read(aim);else fire()};
// On a touch screen the left thumb drives and the right thumb aims. The aiming pad works like a laptop's, so the finger never covers the rock.
{const P=$('pad'),K=P.firstElementChild,A=$('aimpad');let a=null;const go=e=>{const o=P.getBoundingClientRect(),m=o.width*.3,x=clamp(e.clientX-o.left-o.width/2,-m,m),y=clamp(e.clientY-o.top-o.height/2,-m,m);K.style.transform=`translate(${x}px,${y}px)`;drive=drone?x/m:x>10?1:x<-10?-1:0;lift=drone?y/m:0};
 P.onpointerdown=e=>{audio();P.setPointerCapture(e.pointerId);go(e)};P.onpointermove=e=>{if(P.hasPointerCapture(e.pointerId))go(e)};P.onpointerup=P.onpointercancel=()=>{drive=lift=0;K.style.transform=''};
 A.onpointerdown=e=>{audio();A.setPointerCapture(e.pointerId);a={x:e.clientX,y:e.clientY,t:performance.now(),m:0}};A.onpointermove=e=>{if(!a||!A.hasPointerCapture(e.pointerId))return;const dx=e.clientX-a.x,dy=e.clientY-a.y,l=Math.hypot(dx,dy),k=(hill?.build&&wep==='melter'?.7+Math.min(.8,l*.05):1.5+Math.min(2,l*.12))/cam.s;a.x=e.clientX;a.y=e.clientY;a.m+=l;const w=VW/2/cam.s-20,x=clamp(aim.x+dx*k,cam.x-w,cam.x+w);aim={x,y:clamp(aim.y+dy*k,cam.y-(VH-hudH-50)/cam.s,ledge(x)-4)}};
 A.onpointerup=()=>{if(a&&a.m<8&&performance.now()-a.t<260){if(probing)read(aim);else fire()}a=null};A.onpointercancel=()=>{a=null}}
for(const[i,d]of[['left',-1],['right',1]]){const b=$(i);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);drive=d};b.onpointerup=b.onpointercancel=()=>{drive=0};b.onkeydown=e=>{if(e.key==='Enter')drive=d};b.onkeyup=()=>drive=0}
$('setrock').onclick=()=>setChart(false);$('setsky').onclick=()=>setChart(true);
$('again').onclick=e=>{e.currentTarget.blur();sing()};$('skip').onclick=skip;lab('home','home','Title page');$('home').onclick=leave;
const showSound=()=>{lab('mute',muted?'mute':'sound',muted?'Sound off':'Sound on');const q=muted||!ac;if($('hush'))lab('hush',q?'mute':'sound',q?'Sound off':'Sound on')};
const flip=()=>{const first=!ac||Theme.blocked();audio();if(!first||muted)muted=!muted;try{localStorage.art0mute=muted?1:0}catch{}if(all)all.gain.value=muted?0:.5;showSound();document.activeElement?.blur()};$('mute').onclick=flip;
// Music on the title page and the pages opened from it. A browser only lets sound begin with a touch, so the first touch anywhere on the title begins it
let hearTil=0;const themed=()=>!muted&&(mode==='title'||mode==='card'&&(act===0&&card.back!=='play'||performance.now()<hearTil));
for(const k of['click','touchend','keydown'])addEventListener(k,()=>{if(themed()){if(!ac)audio();if($('hush')?.title!=='Sound on')showSound()}Theme.step(ac,mus,themed(),hum,singing(),true)});
const controls=()=>{const at=mode==='title';card('Controls',`<dl><dt>Aim and fire</dt><dd>${matchMedia('(pointer:coarse)').matches?'Drag to aim, then press Fire':'Click, or <kbd>Space</kbd>'}</dd><dt>Drive</dt><dd><kbd>A</kbd><kbd>D</kbd> or the arrow keys</dd><dt>Choose a tool</dt><dd><kbd>1</kbd> to <kbd>${at?'8':armed().length}</kbd></dd><dt>Several shots</dt><dd>Rock hangs for a moment after each one. Keep firing before it falls.</dd><dt>About a rock</dt><dd>Point at it</dd><dt>Inside a rock</dt><dd><kbd>Q</kbd> and choose one. The probe finds crystals and weight.</dd><dt>Name the stars</dt><dd><kbd>C</kbd>, or Sky when the probe is out</dd><dt>ELIZA</dt><dd><kbd>E</kbd> and ask what the probe has found</dd><dt>Hyperspace</dt><dd><kbd>H</kbd> and hope. Each jump is likelier to fail.</dd></dl>`,at?[['Back',title]]:[['Back',closeCard],...(lore.length?[['Stone lore',loreBook]]:[]),['About',()=>about()],['Sound',()=>about('sound')],['Restart this level',()=>{closeCard();startAct(act,true)}],['Title screen',title]])};$('help').onclick=()=>{if(mode==='play')controls()};
addEventListener('keydown',e=>{if(e.target.matches?.('input')&&e.key.startsWith('Arrow')||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase();if(k==='escape'&&mode==='card')return dismiss();if(mode==='title'&&k==='c')return nameStars();if(mode==='title'&&(k==='enter'||k===' ')&&e.target===document.body){e.preventDefault();return $('tdock').firstChild.click()}if(mode!=='play')return;const btn=e.target.tagName==='BUTTON';
 if(k==='f')launch();else if(drone&&(k==='w'||k==='arrowup')){e.preventDefault();lift=-1}else if(drone&&(k==='s'||k==='arrowdown')){e.preventDefault();lift=1}else if(k==='escape'&&drone)launch();else if(k==='a'||k==='arrowleft'){drive=-1}else if(k==='d'||k==='arrowright'){drive=1}
 else if(k>='1'&&k<=''+armed().length){wep=armed()[k-1].id;setProbe(false)}else if(k==='h')jumpNow();else if(k==='e'){e.preventDefault();callEliza()}else if(k==='c'&&unlocked>=KEY.probe)setChart(!chart);else if(k==='q'&&unlocked>=KEY.probe){setProbe(!probing)}else if(k===' '&&!btn){e.preventDefault();if(!probing)fire()}else if(k==='escape'&&probing)setProbe(false)});
addEventListener('keyup',e=>{if(/^(a|d|arrowleft|arrowright)$/i.test(e.key))drive=0;if(/^(w|s|arrowup|arrowdown)$/i.test(e.key))lift=0});addEventListener('blur',()=>drive=lift=0);for(const k of['resize','orientationchange','pageshow'])addEventListener(k,turned);visualViewport?.addEventListener('resize',turned);screen.orientation?.addEventListener?.('change',turned);document.addEventListener('visibilitychange',()=>{if(!document.hidden)turned()});

for(const[i,k,t]of[['left','left','Drive left'],['right','right','Drive right'],['again','song','Hear song'],['mute','sound','Sound on'],['help','help','Help']])lab(i,k,t);lab('fire','fire','Fire',1);
let last=0,acc=0,seen_=0;const loop=t=>{Theme.step(ac,mus,themed(),hum,singing());if(++seen_%20===0)fit();if(seen_%90===0)keep();const dtr=t-last;acc=Math.min(acc+(t-last)/1000||0,.1);last=t;if(Console.up){acc=0;slow=0}else if(!window.art0?.hold){while(acc>=DT){tick();acc-=DT}paint();draw();slow=clamp(slow+(dtr>26&&dtr<200?1:-1),0,90);if(slow>=90&&quality>.5){quality*=.8;slow=0;size()}}requestAnimationFrame(loop)};
// The welcome shows once, when the page is opened. Any click, tap or key puts it away, and as browsers only allow sound after a touch, that is also what starts the music.
// It keeps the touch to itself, so that nothing behind it is pressed or knocked over
const welcome=()=>{const w=$('welcome'),c=$('card');w.hidden=false;document.body.classList.add('greet');c.inert=true;const plate=w.firstElementChild,im=plate.querySelector('.plate img'),up=()=>plate.classList.remove('wait'),bare=()=>{plate.classList.add('bare');up()};im.onerror=bare;if(im.complete&&!im.naturalWidth)bare();else(im.decode?im.decode():Promise.resolve()).then(up,()=>setTimeout(up,300));setTimeout(up,1500);plate.focus({preventScroll:true});let gone=false;
 try{const O=new(window.OfflineAudioContext||webkitOfflineAudioContext)(1,1,44100);fetch('machines.mp3'+ART0V).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>O.decodeAudioData(b,d=>{if(!machB||machB==='none')machB=d},()=>{})?.catch?.(()=>{})).catch(()=>{})}catch{}
 const go=()=>{if(gone)return;gone=true;removeEventListener('keydown',key,true);audio();showSound();Theme.step(ac,mus,themed(),hum,singing(),true);document.body.classList.remove('greet');c.inert=false;document.activeElement?.blur();
  // The button goes in whatever was touched, and a moment later the plate fades
  if(typeof machB==='object'&&machB)machine('press',.5,.84);w.classList.add('in');w.style.pointerEvents='none';setTimeout(()=>{w.classList.add('going');setTimeout(()=>w.remove(),800)},calm?0:190)};
 const key=e=>{e.stopImmediatePropagation();if(e.ctrlKey||e.metaKey||e.altKey||/^(Tab|Shift|Control|Alt|Meta|CapsLock)$/.test(e.key))return;e.preventDefault();go()};
 addEventListener('keydown',key,true);for(const k of['pointerdown','pointermove','pointerup','touchend'])w.addEventListener(k,e=>e.stopPropagation());w.onclick=e=>{e.stopPropagation();go()}};
const boot=d=>{title();if(!d?.act)welcome();stepCam(1);if(d?.act){stats=d.stats;closeCard();startAct(d.act,true)}requestAnimationFrame(loop)};
window.art0={get hullBlow(){return[typeof hullB,hullAt,hullV]},stray:(...a)=>stray(...a),get cam(){return cam},get tape(){return tape},get tapeOn(){return tapeOn},overPdp,PDPX,get songNow(){return{line,phrase:[...phrase],answer:[...answer],fear,song:!!song}},begin:n=>beginAt(n)(),get gravel(){return gravel},get bits(){return bits},gravelAt:x=>gravelAt(x),voices:{voice,whimper,frighten},get lock(){return lock},get net(){return net},get strays(){return strays},startle:(i,h)=>startle(aliens[i],h),get smoke(){return smoke},get pumice(){return pumice},hurl:(i,x)=>hurl(aliens[i],x,-40,rr(17,31),rr(2,2.6)),get winds(){return winds.map(w=>({d:w.d,v:w.v,r:w.r,f:w.f,x:w.x,y:w.y,pan:(w.x-cam.x)*cam.s/VW,id:w.b.id}))},get thuds(){return thuds},get engine(){return engine?[engine.g.gain.value,engine.s.playbackRate.value]:null},landReady:()=>typeof landB==='object'&&!!landB,get landOn(){return landOn.length},keep:()=>keep(),resume:()=>resume(),get place(){return place},quiet:()=>quiet(),kid:n=>{if(!kid)newKid();kid.of=child;ease0(kid);kid.re=KIDS[n](kid)},get kidNow(){return kid},set BLUE(v){BLUE=v},splash:(x,d,v,s)=>splash(x,d,v,s),knocks:()=>knocks.length,rocksReady:()=>typeof rocksB==='object'&&!!rocksB,stir:()=>stir,greet:n=>greet(n),songState:()=>[mode,cine?.k,cine?.bar,cine?.p?.at?.()],seek:t=>cine.p.seek(t),topple:(k,v)=>{knockT=real;topple(k,v,0,KIN[k][0])},busyJobs:()=>jobs.filter(Boolean).length,did:n=>[who[n].did,!!who[n].re,+who[n].x.toFixed(1),who[n].up],fallen:()=>pose0.filter(P=>P.m).length,strike:(i,f)=>strike(aliens[i],f||BANDS[i%4].f),title:()=>title(),react:(k,n)=>{const w=who[n];show=null;ease0(w);w.x=w.home;w.re=REACT[k](w)},whoAt:n=>({x:(who[n].x-cam.x)*cam.s+VW/2,y:(0-cam.y)*cam.s+VH-hudH}),song:()=>playSong(),get eng(){return eng.world},read,setProbe,rock,KINDS,advise,unlock:()=>{unlocked=99;hudShow()},sky:v=>{skyAt=v},get H0(){return H0},dirOf,hold:false,run:n=>{for(let i=0;i<n;i++)tick()},get jumps(){return jumps},set jumps(v){jumps=v},jumpNow,canJump,about,clock:v=>{real=v},get clockNow(){return real},draw:()=>{fade=0;stepCam(1);paint();draw()},get s(){return{shots:stats?.shots,hits:()=>stats.hits,act,mode,tank,hull,trem,fear,rocks,child,phrase,line,cine,T,over,stock,reload,best,aliens,shells,beam,mines,gems,clouds,glows,field,stats,river}},learn,knows,fault,loreBook,set:o=>{if('aim'in o)aim=o.aim;if('wep'in o)wep=o.wep;if('drive'in o)drive=o.drive},bump:()=>stats.tries++,fire,toWorld,get spot(){return spot},set spot(v){spot=v},get turnState(){return{phase,turn,nextStone,frozen:frozen()}},startAct,startIntro,skip,closeCard,playSong,get pose0(){return pose0},get jobs(){return jobs},greet,launch,get drone(){return drone},get pins(){return pins},get seen(){return[...seen]},relay,ptr:(x,y)=>{ptr={x,y}},get deep(){return deep},satAt:()=>satAt(),STAR,get deepAt(){return deepAt},set deepAt(v){deepAt=v},get wall(){return wall},trace:()=>trace(),mirror:()=>mirror(),get hill(){return hill},toBuild:()=>toBuild(),graded:()=>graded(),proud:()=>proud().length,voidAt:i=>voidAt(i),startDry:()=>startDry(),get dry(){return dry},dryLeft:()=>dryLeft(),get rocker(){return rocker},ribs,GC,project:i=>({x:(GC[i].x-cam.x)*cam.s+VW/2,y:(GC[i].y-cam.y)*cam.s+VH-hudH}),knockAt:(i,v)=>{knockT=real;topple(LETTER(i),v,0,i)},perform:n=>{show=ACTS[n]()},get who(){return who},get shove(){return shove},set pourSeed(v){pourSeed=v;pourHeld=1},get pourSeed(){return pourSeed},fling,get lavas(){return lavas},get bar(){return cine?.bar}};
// Each mountain is worked out once. Doing it here keeps the landing smooth
try{const c=document.createElement('canvas');c.width=c.height=8;Volcano.draw(c.getContext('2d'),0,{day:0,dusk:.5})}catch{}
boot();
}
