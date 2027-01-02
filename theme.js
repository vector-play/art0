'use strict';
// The music under the title page. Requiem for Joe Plant by meme, 2026, made with Abliterator.
// It streams from requiem.mp3. Nothing is fetched until the player first touches the page, as browsers allow no sound before that. The piece rises out of silence and sinks back into it, so the turn
// is made in the quiet. One audio element is kept for good, because a phone only lets a sound start again by itself if a touch started it the first time
const Theme=(()=>{const LEVEL=.3,IN=.8,OUT=.3;let el=null,g=null,on=false,offAt=0,held=0,bad=false,blocked=false;
const make=(ac,out)=>{el=new Audio();el.preload='none';el.loop=true;el.onerror=()=>{bad=true};el.src='requiem.mp3'+(window.ART0V||'');g=ac.createGain();g.gain.value=0;ac.createMediaElementSource(el).connect(g).connect(out)};
// want is whether the title page is showing with the sound on. Called on every frame, and with touch set from a touch. The low drone of the planet gives way to the music, and
// comes back after it, except in the Song, which keeps it down itself
const step=(ac,out,want,hum,sung,touch)=>{if(touch)blocked=false;if(!ac||bad||location.protocol==='file:')return;const now=performance.now();want=want&&!document.hidden&&now>held&&!blocked&&(touch||ac.state==='running');
 if(want&&!on){if(!el)make(ac,out);on=true;offAt=0;el.play()?.catch?.(()=>{if(!on)return;on=false;blocked=true;hum?.gain.setTargetAtTime(1,ac.currentTime,1)});hum?.gain.setTargetAtTime(0,ac.currentTime,1);g.gain.cancelScheduledValues(ac.currentTime);g.gain.setTargetAtTime(LEVEL,ac.currentTime,IN)}
 else if(!want&&on){on=false;offAt=now+OUT*6000;g.gain.cancelScheduledValues(ac.currentTime);g.gain.setTargetAtTime(0,ac.currentTime,OUT);if(!sung)hum?.gain.setTargetAtTime(1,ac.currentTime,1)}
 if(offAt&&now>offAt){offAt=0;el.pause()}};
// Frames stop when the page is hidden, so this does not wait for one
const hush=()=>{on=false;offAt=0;if(el){el.pause();g.gain.cancelScheduledValues(0);g.gain.value=0}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});addEventListener('pagehide',hush);
// Past the slow opening, for when a few seconds have to show how loud it is
const into=()=>{if(el&&el.currentTime<9)el.currentTime=14};
return{step,into,blocked:()=>blocked,hold:ms=>{held=performance.now()+ms},state:()=>({on,t:el?.currentTime,paused:el?.paused,gain:g?.gain.value,bad})}})();
