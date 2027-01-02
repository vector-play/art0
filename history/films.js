'use strict';
{const calm=matchMedia('(prefers-reduced-motion:reduce)'),all=[],eyeC=document.createElement('canvas').getContext('2d',{willReadFrequently:true});eyeC.canvas.width=16;eyeC.canvas.height=12;
const lit=v=>{try{eyeC.drawImage(v,0,0,16,12);const d=eyeC.getImageData(0,0,16,12).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>60)n++;return n>12}catch{return false}};
class Film{
 constructor(el){this.el=el;this.box=el.querySelector('.screen');this.still=el.querySelector('.still');this.key=el.querySelector('.key');this.b=el.querySelector('figcaption button');this.own=null;this.seen=false;this.live=false;this.pic=null;this.refused=false;
  this.key.setAttribute('role','button');this.key.onclick=e=>{e.preventDefault();e.stopPropagation();this.press(true)};this.key.onkeydown=e=>{if(e.key===' '){e.preventDefault();this.press(true)}};this.b.hidden=false;this.b.onclick=e=>{e.stopPropagation();this.press(!this.moving())};this.box.onclick=()=>{if(this.moving())this.press(false)};this.say()}
 wants(){return this.own??!calm.matches}
 moving(){return!!(this.pic?.isConnected||this.live&&!this.v.paused)}
 say(){const m=this.moving();this.el.classList.toggle('live',this.live);this.el.classList.toggle('moving',m);this.b.textContent=m?'Pause':'Play'}
 fetch(){if(this.v)return;const v=this.v=document.createElement('video');v.muted=v.defaultMuted=v.loop=v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='none';v.width=this.still.width;v.height=this.still.height;v.setAttribute('aria-hidden','true');v.tabIndex=-1;v.disableRemotePlayback=true;v.src=this.key.getAttribute('href');
  const look=()=>{if(!this.live&&!v.paused&&v.currentTime>0&&lit(v)){this.live=true;this.refused=false;clearTimeout(this.wait);this.drop()}this.say()};
  for(const k of['timeupdate','playing','pause'])v.addEventListener(k,look);if(v.requestVideoFrameCallback){const each=()=>{look();if(!this.live)v.requestVideoFrameCallback(each)};this.each=()=>v.requestVideoFrameCallback(each)}
  for(const k of['error','emptied'])v.addEventListener(k,()=>{this.live=false;this.say();if(k==='error')this.other()});this.box.prepend(v)}
 press(on){this.own=on;this.seen=true;if(on){this.drop();this.start()}else this.stop()}
 start(){this.fetch();if(this.pic?.isConnected)return;this.each?.();clearTimeout(this.wait);
  const from=Date.now(),check=()=>{if(this.live||!this.wants()||!this.seen)return;if(this.v.currentTime>1.5||Date.now()-from>12000)this.other();else this.wait=setTimeout(check,700)};this.wait=setTimeout(check,2500);
  const p=this.v.play();p&&p.then(()=>this.say(),e=>{if(e.name!=='AbortError'){this.refused=true;this.other()}})}
 stop(){clearTimeout(this.wait);this.v?.pause();this.drop();this.say()}
 drop(){if(this.pic?.isConnected)this.pic.remove();this.say()}
 other(){const s=this.el.dataset.moving;if(!s||this.live)return this.say();if(!this.pic){this.pic=new Image(this.still.width,this.still.height);this.pic.alt='';this.pic.className='other';this.pic.src=s}const p=this.pic;(p.decode?p.decode():new Promise((a,b)=>{p.onload=a;p.onerror=b})).then(()=>{if(this.live||!this.wants()||!this.seen)return;this.v.pause();this.box.append(p);this.say()},()=>this.say())}
 see(on){if(on===this.seen&&this.v)return;this.seen=on;if(on){if(this.wants())this.start()}else{clearTimeout(this.wait);this.v?.pause();this.drop();this.live=false;this.say()}}}
for(const e of document.querySelectorAll('.film[data-moving]'))all.push(new Film(e));const of=t=>all.find(f=>f.box===t);
const near=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){near.unobserve(e.target);of(e.target).fetch()}},{rootMargin:'200% 0px'}),eye=new IntersectionObserver(es=>{for(const e of es)of(e.target).see(e.isIntersecting&&e.intersectionRatio>.3)},{threshold:[0,.35]});for(const f of all){near.observe(f.box);eye.observe(f.box)}
calm.addEventListener('change',()=>{for(const f of all){f.own=null;if(!f.wants())f.stop();else if(f.seen)f.start()}});
for(const k of['click','keydown'])addEventListener(k,()=>{for(const f of all)if(f.refused&&f.seen&&!f.pic?.isConnected&&f.wants())f.start()});window.FILMS=all}
