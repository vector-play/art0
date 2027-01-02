'use strict';
// How loud the music and the sounds are. Each has its own gain between what makes it and the master, which is where the sound button mutes everything.
// Everything goes through these gains, since an iPhone takes no notice of the volume of an audio element.
// REST is where the sliders start, and plays everything exactly as it was made. The top of a slider is about 6 dB above that, and a limiter catches what that would clip
const Levels=(()=>{const REST=70,KEY='art0levels',at={music:REST,sounds:REST},bus={};let ac=null,touched=-1e9,lastSample=-1e9;
try{const s=JSON.parse(localStorage[KEY]||'{}');for(const k in at)if(Number.isFinite(s[k]))at[k]=Math.max(0,Math.min(100,s[k]))}catch{}
const gain=k=>(at[k]/REST)**2;
const make=(a,all)=>{ac=a;for(const k in at){bus[k]=a.createGain();bus[k].gain.value=gain(k);bus[k].connect(all)}
 // The browser's compressor lifts everything a little by itself. The gain after it takes that off again, so that nothing below the limit is changed
 const c=a.createDynamicsCompressor(),z=a.createGain();c.threshold.value=-1.5;c.knee.value=0;c.ratio.value=20;c.attack.value=.001;c.release.value=.15;z.gain.value=.906;all.connect(c).connect(z).connect(a.destination);return bus};
const set=(k,v)=>{at[k]=v;if(ac)bus[k].gain.setTargetAtTime(gain(k),ac.currentTime,.03);try{localStorage[KEY]=JSON.stringify(at)}catch{}};
const tabs='<div class="tabs" role="tablist" aria-label="About ART-0"><button type="button" role="tab" id="tab-about" aria-controls="p-about" aria-selected="true">About</button><button type="button" role="tab" id="tab-sound" aria-controls="p-sound" aria-selected="false" tabindex="-1">Sound</button></div>';
const row=(k,t,d)=>`<div class="lv"><label for="lv-${k}">${t}</label><output id="lo-${k}" for="lv-${k}"></output><input type="range" id="lv-${k}" min="0" max="100" step="5" aria-describedby="ld-${k}"><p id="ld-${k}">${d}</p></div>`;
// body is what the box held before, and becomes the first of its two panels
const html=(body,song,many)=>`${tabs}<div class="panes"><div id="p-about" role="tabpanel" aria-labelledby="tab-about">${body}</div><div id="p-sound" role="tabpanel" aria-labelledby="tab-sound" hidden><div class="soundbox">${row('music','Music',`The title page and ${song}`)}${row('sounds','Sounds',`Machines, stones, and the chimes and voices of the ${many}`)}<div class="lvfoot"><span id="lvsay" role="status"></span><button type="button" id="lvon" hidden>Turn sound on</button><button type="button" id="lvrest">Usual levels</button></div></div></div></div>`;
// h.muted() and h.unmute() belong to the sound button. h.music() is called as the music slider moves, h.sample() when the other is let go, and h.fit() when the panel changes
const wire=(h,open)=>{const $=i=>document.getElementById(i),T=[$('tab-about'),$('tab-sound')],P=[$('p-about'),$('p-sound')],box=P[0].parentNode;
 const show=()=>{for(const k in at){const e=$('lv-'+k);e.value=at[k];e.style.setProperty('--v',at[k]+'%');const t=at[k]?at[k]+'%':'Off';$('lo-'+k).textContent=t;e.setAttribute('aria-valuetext',t)}const m=h.muted();$('lvsay').textContent=m?'All sound is off':'';$('lvon').hidden=!m;$('lvrest').disabled=Object.values(at).every(v=>v===REST)};
 const pick=(i,focus)=>{T.forEach((t,j)=>{t.setAttribute('aria-selected',i===j);t.tabIndex=i===j?0:-1});P[1].hidden=!i;P[0].inert=!!i;box.classList.toggle('sound',!!i);show();h.fit();if(focus)T[i].focus({preventScroll:true})};
 T.forEach((t,i)=>{t.onclick=()=>pick(i);t.onkeydown=e=>{const k=e.key;if(k==='ArrowLeft'||k==='ArrowRight'||k==='Home'||k==='End'){e.preventDefault();pick(k==='Home'?0:k==='End'?1:1-i,true)}}});
 for(const k in at){const e=$('lv-'+k),sound=()=>{const n=performance.now();touched=n;if(k==='sounds'&&!h.muted()&&n-lastSample>220){lastSample=n;h.sample()}};
  e.oninput=()=>{touched=performance.now();set(k,+e.value);show();if(k==='music'&&!h.muted())h.music()};e.onchange=sound;e.onpointerup=e.onpointercancel=()=>{touched=performance.now()}}
 $('lvrest').onclick=()=>{for(const k in at)set(k,REST);show();$('lv-music').focus({preventScroll:true});if(!h.muted())h.sample()};$('lvon').onclick=()=>{h.unmute();show();$('lv-music').focus({preventScroll:true});h.sample()};
 pick(open==='sound'?1:0)};
return{make,html,wire,held:()=>performance.now()-touched<400,get at(){return{...at}},gains:()=>Object.fromEntries(Object.entries(bus).map(([k,g])=>[k,g.gain.value]))}})();
