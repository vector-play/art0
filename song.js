'use strict';
// Bach's Prelude in C major, BWV 846, from The Well-Tempered Clavier, Book 1 (1722), entered from the score.
// Peter Samson's Harmony Compiler let the PDP-1 at MIT play music in the early 1960s, and the machine at the Computer History Museum
// plays this prelude. Nothing here comes from a recording of the machine. Every note was made for this game. The ending is laid down in song.mp3, and is made as it goes if that will not play.
// The figure has five notes in each half bar and there are five Cairns, so each of them keeps one note of the chord, lowest to highest.
window.PRELUDE=(()=>{
const S={C:0,D:2,E:4,F:5,G:7,A:9,B:11},num=s=>12*(+s.at(-1)+1)+S[s[0]]+(s[1]==='#'?1:s[1]==='b'?-1:0);
const CHORDS=`C4 E4 G4 C5 E5|C4 D4 A4 D5 F5|B3 D4 G4 D5 F5|C4 E4 G4 C5 E5|C4 E4 A4 E5 A5|C4 D4 F#4 A4 D5|B3 D4 G4 D5 G5|B3 C4 E4 G4 C5
A3 C4 E4 G4 C5|D3 A3 D4 F#4 C5|G3 B3 D4 G4 B4|G3 Bb3 E4 G4 C#5|F3 A3 D4 A4 D5|F3 Ab3 D4 F4 B4|E3 G3 C4 G4 C5|E3 F3 A3 C4 F4
D3 F3 A3 C4 F4|G2 D3 G3 B3 F4|C3 E3 G3 C4 E4|C3 G3 Bb3 C4 E4|F2 F3 A3 C4 E4|F#2 C3 A3 C4 Eb4|Ab2 F3 B3 C4 D4|G2 F3 G3 B3 D4
G2 E3 G3 C4 E4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|G2 Eb3 A3 C4 F#4|G2 E3 G3 C4 G4|G2 D3 G3 C4 F4|G2 D3 G3 B3 F4|C2 C3 G3 Bb3 E4`.split(/[|\n]/);
const LAST=['C2 C3 F3 A3 C4 F4 C4 A3 C4 A3 F3 A3 F3 D3 F3 D3','C2 B2 G4 B4 D5 F5 D5 B4 D5 B4 G4 B4 D4 F4 E4 D4'];
// Each note is its start and length in semiquavers, its pitch, and which of the five sings it
const notes=[];
CHORDS.forEach((c,b)=>{const p=c.split(' ').map(num);for(const h of[0,8]){const t=b*16+h;[0,1,2,3,4,2,3,4].forEach((v,i)=>notes.push({t:t+i,n:v===0?8:v===1?7:1,p:p[v],v,b}))}});
LAST.forEach((c,k)=>c.split(' ').map(num).forEach((p,i)=>notes.push({t:(32+k)*16+i,n:i===0?16:i===1?15:1,p,v:i===0?0:i===1?1:p>=(k?74:60)?4:p>=(k?71:57)?3:2,b:32+k})));
['C2','C3','E4','G4','C5'].forEach((p,v)=>notes.push({t:34*16+v*.35,n:16,p:num(p),v,b:34}));
const LENGTH=35*16;
// How fast, in seconds to a semiquaver. It broadens over the last three bars
const STEP=.208,when=t=>{const k=32*16;return t<=k?t*STEP:k*STEP+(t-k)*STEP*(1+(t-k)/48*.55)};
// ART-0 begins alone on a plain computer tone. The Cairns join one at a time from the fifth bar, lowest first, and the machine fades under them
const joins=v=>4+v*2;
const loud=b=>.62+.38*Math.sin(Math.min(1,b/34)*Math.PI*.5)*(b>22&&b<32?1:.82);
const freq=p=>440*2**((p-69)/12);
// A square wave through a soft filter, as a switched loudspeaker sounded
const machine=(ac,out,f,t,d,v)=>{const o=ac.createOscillator(),q=ac.createBiquadFilter(),a=ac.createGain();o.type='square';o.frequency.value=f;q.type='lowpass';q.frequency.value=Math.min(5200,f*7);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v,t+.006);a.gain.setValueAtTime(v,t+Math.max(.01,d-.03));a.gain.linearRampToValueAtTime(0,t+d);o.connect(q).connect(a).connect(out);o.start(t);o.stop(t+d+.02)};
// Struck stone, the tones of a bar that is free at both ends, which die away one after another. It is a chime and nothing else unless tap is given, which adds a soft knock.
// wear (0 to 1) dulls the top, adds a little colour and echo, and lets the pitch and the length stray by a hair. At most 5 cents, so it stays in tune
const grain=ac=>{if(ac.grain)return ac.grain;const n=ac.sampleRate*.3|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;return ac.grain=b};
const puff=(ac,to,t,f,q,v,l)=>{const s=ac.createBufferSource(),p=ac.createBiquadFilter(),a=ac.createGain();s.buffer=grain(ac);p.type='bandpass';p.frequency.value=f;p.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0004,t+l);s.connect(p).connect(a).connect(to);s.start(t,Math.random()*.1,l+.02)};
// Wear. Part of the note goes through a very short delay whose length is shaken by a narrow band of low noise, which follows the pitch. It colours the note
// and never hisses. The note is struck clean and only wears as it rings. The clean part is held back as long, so the two stay in step
const sand=ac=>{if(ac.sand)return ac.sand;const n=ac.sampleRate*2.3|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;return ac.sand=b};
const erode=(ac,to,t,l,k,f)=>{const D=()=>{const d=ac.createDelay(.02);d.delayTime.value=.0018;return d},G=v=>{const g=ac.createGain();g.gain.value=v;return g},B=(y,f,q)=>{const p=ac.createBiquadFilter();p.type=y;p.frequency.value=f;p.Q.value=q;return p};
 const c=Math.min(420,f*.5),w=.28+.12*k,i=G(1),dry=G(1),wet=G(0),d=D(),s=ac.createBufferSource();s.buffer=sand(ac);s.loop=true;
 s.connect(B('bandpass',c,2.6)).connect(G((.13+.12*k)/(6.283*f)/(.577*Math.sqrt(1.57*c/2.6*2/ac.sampleRate)))).connect(d.delayTime);
 for(const[g,a,b]of[[dry,1,1-w],[wet,0,w]]){g.gain.setValueAtTime(a,t);g.gain.linearRampToValueAtTime(b,t+.25)}
 i.connect(D()).connect(dry).connect(to);i.connect(d).connect(B('lowpass',Math.min(9000,f*4),.5)).connect(wet).connect(to);s.start(t,Math.random()*2);s.stop(t+l);return i};
const stone=(ac,out,f,t,d,v,wear=0,tap=0)=>{const k=ac.createGain();let to=k;if(wear>.1){k.connect(erode(ac,out,t,d*1.4+1.2,wear,f));if(out.echo){const e=ac.createGain();e.gain.value=wear*.8;k.connect(e).connect(out.echo)}}else k.connect(out);
 const hit=10**((Math.random()+Math.random()-1)*3/20);v*=hit; // Up to 3 dB either way. A harder strike is a little brighter too
 const F=f*2**((Math.random()-.5)*wear*10/1200),D=d*(1+(Math.random()-.6)*wear*.45),low=f<200?1.7:1;
 for(const[r,g,l]of[[1,1,1],[2.01,.22*low,.6],[2.76,.16*low,.3],[5.4,.06,.12]]){const o=ac.createOscillator(),a=ac.createGain(),n=Math.max(1.1,D*1.3)*l+.25;if(F*r>9000)continue;o.frequency.value=F*r;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(v*g*(r>1?hit**(1+r*.25):1),t+.01);a.gain.exponentialRampToValueAtTime(.0006,t+n);o.connect(a).connect(to);o.start(t);o.stop(t+n+.02)}
 if(tap){puff(ac,to,t,900+f*.6,1.2,v*tap*.5,.014);puff(ac,to,t,420+f*.4,2,v*tap,.04)}};
let hallB=null;const hall=ac=>hallB??=fetch('hall.mp3'+(window.ART0V||'')).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((y,n)=>{const p=ac.decodeAudioData(b,y,n);p?.catch?.(()=>{})})).then(b=>[0,1].map(i=>{const n=b.sampleRate*3.6|0,o=ac.createBuffer(2,n,b.sampleRate);for(let c=0;c<2;c++)o.copyToChannel(b.getChannelData(Math.min(c,b.numberOfChannels-1)).subarray(i*n,(i+1)*n),c);return o})).catch(()=>null);
// A cave to play in. Some of it is always heard, since a chime with no echo at all sounds false. echo is a longer tail that single notes, and the whole ending, can be sent to
const room=(ac,out,long=2.6)=>{const tail=(s,p)=>{const n=ac.sampleRate*s|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const x=b.getChannelData(c);let y=0;for(let i=0;i<n;i++){const k=i/n,a=.75-.6*k;y+=((Math.random()*2-1)-y)*a;x[i]=y*(1-k)**p*.6}}const k=ac.createConvolver();k.buffer=b;return k};
 // Once hall.mp3 is in, two moments of a better hall take over, and the sound drifts slowly from one to the other
 const halls=(from,to)=>{const k=tail(2.6,3.4);from.connect(k).connect(to);hall(ac).then(B=>{if(!B)return;const o=ac.createOscillator();o.frequency.value=.07;B.forEach((b,i)=>{const c=ac.createConvolver(),a=ac.createGain(),l=ac.createGain();c.buffer=b;a.gain.value=.5;l.gain.value=i?.5:-.5;o.connect(l).connect(a.gain);from.connect(c).connect(a).connect(to)});o.start();k.disconnect()})};
 const m=ac.createGain(),dry=ac.createGain(),w=ac.createGain(),e=ac.createGain(),eo=ac.createGain();w.gain.value=.26;eo.gain.value=.2;m.connect(dry).connect(out);const into=ac.createGain();into.connect(w).connect(out);if(long===2.6||long>5){m.connect(tail(2.6,3.4)).connect(into);e.connect(tail(long,2.6)).connect(eo).connect(out)}else{const x=ac.createGain();m.connect(x);e.connect(x);halls(x,into);w.gain.value=.44};m.echo=e;m.dry=dry;m.echoOut=eo;m.send=ac.createGain();m.send.gain.value=0;m.connect(m.send).connect(e);return m};
// Over the last bars the stones move away into the cave, until only the echo is left
const ending=(m,bus,t0)=>{const at=b=>t0+when(b*16),R=(p,L)=>{for(const[b,v]of L)p.linearRampToValueAtTime(v,at(b))};m.send.gain.setValueAtTime(.16,at(0));R(m.send.gain,[[3,.3],[6,.17],[9,.33],[12.5,.18],[15.5,.38],[19,.2],[22.5,.43],[26,.24],[29,.5],[31,.44],[33,.8],[34,1.05]]);m.echoOut.gain.setValueAtTime(.2,at(21));R(m.echoOut.gain,[[31,.25],[34,.33]]);m.dry.gain.setValueAtTime(1,at(27));R(m.dry.gain,[[31,.8],[33,.5],[34,.24]]);
 const e=at(35);bus.gain.setValueAtTime(1,e);bus.gain.linearRampToValueAtTime(.55,e+2.5);bus.gain.linearRampToValueAtTime(0,e+6.5)};
// About one note in six is worn, and all of them wear a very little as the piece goes on
const worn=e=>{const h=Math.sin(e.t*12.9898+e.p*78.233)*43758.5453,k=h-Math.floor(h);return k<.16?.45+k*3:e.b/34*.2};
// Puts one note on the machine's clock. A place to swap in another sound
const sound=(ac,out,e,t0)=>{const t=t0+when(e.t),d=when(e.t+e.n)-when(e.t),L=loud(e.b),f=freq(e.p),in_=e.b>=joins(e.v),m=e.b<4?1:Math.max(.16,1-(e.b-4)/12);
 machine(ac,out,f,t,d,.05*m*L*(e.v<2?.8:1));if(in_)stone(ac,out,f,t,d,(e.p<48?.3:.2)*L*Math.min(1,.5+(e.b-joins(e.v))*.25),worn(e))};
// play() returns a handle. tell(v, seconds) is called as each Cairn sounds, so that it can light up
// lead(v) is called LEAD seconds before, so that the stone it swings can land on the note
const LEAD=.16;
// clock() gives seconds since the start, and is used when there is no sound
const perform=(ac,out,tell,clock,lead)=>{const live=ac&&ac.state!=='closed',bus=live&&ac.createGain();if(bus)bus.connect(out);const to=live&&room(ac,bus,5.5),t0=live?ac.currentTime+.3:0;if(live)ending(to,bus,t0);let i=0,j=0,h=0,done=false;const q=[...notes].sort((a,b)=>a.t-b.t);
 return{step(){if(done)return true;const now=live&&ac.state==='running'?ac.currentTime-t0:clock();while(live&&i<q.length&&when(q[i].t)<now+.35){if(when(q[i].t)>now-.15)sound(ac,to,q[i],t0);i++}while(lead&&h<q.length&&when(q[h].t)<=now+LEAD){const e=q[h++];if(e.b>=joins(e.v)&&when(e.t)>now-.2)lead(e.v)}while(j<q.length&&when(q[j].t)<=now){const e=q[j++];if(when(e.t)>now-.5||j===q.length)tell(e.b>=joins(e.v)?e.v:-1,when(e.t+e.n)-when(e.t),e)}return done=now>when(LENGTH)+6.6},stop(){if(bus)bus.gain.cancelScheduledValues(ac.currentTime),bus.gain.setTargetAtTime(0,ac.currentTime,.25);done=true}}};
// The laid down ending. HEAD is the silence at the start of the file. If a browser won't play the file as it arrives, it is fetched whole and played from memory,
// with reel standing in for the audio element. Only if that fails too is the piece performed note by note
const HEAD=.3,FADE=12.6;
const reel=(ac,bus)=>{const r={currentTime:0,paused:true,ended:false,error:null,pause(){try{r.s?.stop()}catch{}r.paused=true},removeAttribute(){}};r.ready=fetch('song.mp3'+(window.ART0V||'')).then(x=>x.ok?x.arrayBuffer():Promise.reject()).then(b=>new Promise((y,n)=>{const p=ac.decodeAudioData(b,y,n);p?.catch?.(()=>{})})).then(b=>{if(r.dead)return;const s=r.s=ac.createBufferSource(),t=ac.currentTime;s.buffer=b;s.connect(bus);s.onended=()=>{r.ended=true};s.start(t);r.paused=false;Object.defineProperty(r,'currentTime',{get:()=>Math.min(b.duration,ac.currentTime-t)})});return r};
const play=(ac,out,tell,clock,lead)=>{const q=[...notes].sort((a,b)=>a.t-b.t);let el=null,bus=null,alt=null,j=0,h=0,at=0,seen=-1,done=false;let t0=performance.now(),whole=0;const live=()=>{if(alt||done)return;try{el?.pause();if(el)el.dead=1}catch{}el=null;alt=perform(ac,out,tell,clock,lead)},
 other=()=>{if(whole||alt||done)return;if(!bus||location.protocol==='file:')return live();whole=1;try{el?.pause()}catch{}t0=performance.now();el=reel(ac,bus);el.ready.catch(live)};
 try{if(!ac||location.protocol==='file:')throw 0;el=new Audio('song.mp3'+(window.ART0V||''));el.preload='auto';bus=ac.createGain();bus.gain.value=1.1;ac.createMediaElementSource(el).connect(bus).connect(out);el.onerror=other;window.songWay=()=>alt?'performed':whole?'memory':'file';el.play()?.catch?.(other)}catch{other()}
 return{at:()=>alt?'performed':[+el.currentTime.toFixed(2),el.paused,el.error?.code],seek:t=>{el.currentTime=t},step(){if(alt)return alt.step();if(done)return true;const c=el.currentTime,w=performance.now();if(c!==seen){seen=c;at=w}if(!c&&w-t0>(whole?25000:8000)){whole?live():other();return false}const now=c?c+(el.paused?0:Math.min(.25,(w-at)/1000))-HEAD:-1;
  while(lead&&h<q.length&&when(q[h].t)<=now+LEAD){const e=q[h++];if(e.b>=joins(e.v)&&when(e.t)>now-.2)lead(e.v)}while(j<q.length&&when(q[j].t)<=now){const e=q[j++];if(when(e.t)>now-.5||j===q.length)tell(e.b>=joins(e.v)?e.v:-1,when(e.t+e.n)-when(e.t),e)}return done=el.ended||now>when(LENGTH)+FADE},
  stop(){if(alt)return alt.stop();done=true;if(bus)bus.gain.setTargetAtTime(0,ac.currentTime,.25);const a=el;setTimeout(()=>{a?.pause();a?.removeAttribute('src')},1400)}}};
// The whole piece laid out at once, for saving to a file
const lay=(ac,out)=>{const bus=ac.createGain();bus.connect(out);const to=room(ac,bus,5.5);ending(to,bus,.1);for(const e of notes)sound(ac,to,e,.1)};
return{notes,when,LENGTH,LEAD,joins,play,sound,room,stone,lay}})();
