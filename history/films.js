'use strict';
// Each film plays while it is in view. A reader who pauses one, or who asks for less motion, is left with a still
{const calm=matchMedia('(prefers-reduced-motion:reduce)'),all=[...document.querySelectorAll('.film')].map(f=>({v:f.querySelector('video'),b:f.querySelector('button'),seen:false,own:null}));
const go=f=>{const on=f.seen&&(f.own??!calm.matches);if(on)f.v.play().catch(()=>{});else f.v.pause()};
const eye=new IntersectionObserver(es=>{for(const e of es){const f=all.find(f=>f.v===e.target);f.seen=e.isIntersecting;go(f)}},{threshold:.35});
for(const f of all){const say=()=>{f.b.textContent=(f.own??!calm.matches)?'Pause':'Play'};f.v.muted=true;f.b.hidden=false;say();f.b.onclick=()=>{f.own=!(f.own??!calm.matches);say();go(f)};calm.addEventListener('change',()=>{f.own=null;say();go(f);if(calm.matches)f.v.load()});eye.observe(f.v)}}
