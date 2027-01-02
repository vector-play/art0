'use strict';
{const calm=matchMedia('(prefers-reduced-motion:reduce)'),all=[...document.querySelectorAll('.film')].filter(f=>f.querySelector('video')).map(f=>({v:f.querySelector('video'),b:f.querySelector('button'),seen:false,own:null,refused:false,pic:null}));
const wants=f=>f.own??!calm.matches,say=f=>{f.b.textContent=wants(f)&&(!f.refused||f.pic?.isConnected)?'Pause':'Play'};
const swap=(f,on)=>{const v=f.v;if(on&&v.dataset.moving){f.pic??=Object.assign(new Image(v.width,v.height),{alt:v.getAttribute('aria-label')});if(!f.pic.isConnected){f.pic.src=v.dataset.moving;v.before(f.pic);v.hidden=true;v.style.display='none'}}else if(f.pic?.isConnected){f.pic.remove();v.hidden=false;v.style.display=''}};
const go=f=>{if(!wants(f)){f.v.pause();swap(f,0)}else if(f.pic?.isConnected);else if(!f.seen)f.v.pause();else f.v.play().then(()=>{f.refused=false;say(f)},e=>{if(e.name==='AbortError')return;f.refused=true;swap(f,1);say(f)});say(f)};
const eye=new IntersectionObserver(es=>{for(const e of es){const f=all.find(f=>f.v===e.target);if(f.pic?.isConnected)continue;f.seen=e.isIntersecting;go(f)}},{threshold:.35});
for(const f of all){f.v.muted=true;f.b.hidden=false;say(f);f.b.onclick=e=>{e.stopPropagation();f.own=f.b.textContent==='Play';f.seen=true;go(f)};f.v.addEventListener('error',()=>{f.refused=true;if(wants(f))swap(f,1);say(f)});calm.addEventListener('change',()=>{f.own=null;go(f);if(calm.matches)f.v.load()});eye.observe(f.v)}
for(const k of['click','keydown'])addEventListener(k,()=>{for(const f of all)if(f.refused&&f.seen&&!f.pic?.isConnected&&wants(f))go(f)})}
