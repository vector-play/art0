'use strict';
// The ship that sets ART-0 down. Plain slabs and modules in military grey with red stripes. It was built in vacuum, so it has no wings, fin or nose.
// Ship.draw(g,o) is the whole of it. The origin is the ground under ART-0. ART-0 is drawn afterwards, so it hangs in the open bay.
window.Ship=(()=>{
const TAU=Math.PI*2,RED='#d63322';
// It is built like the Wedge, by the same yard and with the same tools, which are in wreck.js. Each part is a field of heights, and the light is worked out from those, so the sun rakes across the plating
const K=matchMedia('(pointer:coarse)').matches?2:3;
// Slabs as x, y, width, height, cuts at top left, top right, bottom right, bottom left, then how far it stands out, how pale it is, and its bevel. Later ones lie over earlier ones
const SLABS=[
 // Keel, seen dark in the gaps, and the back wall of the open bay
 [-214,-262,366,80,0,0,0,0,-12,.34,0],[-90,-184,182,33,0,0,0,0,-34,.42,0],
 // Square nozzles at the back, then the drive block
 [-264,-264,30,30,3,0,0,3,10,.42,3],[-264,-225,30,26,3,0,0,3,10,.42,3],[-264,-193,30,22,3,0,0,3,10,.42,3],
 [-236,-283,56,14,3,3,0,0,16,.74,2],[-248,-274,92,112,6,10,10,16,34,.97,4],[-226,-252,48,30,2,2,2,2,39,.92,2],
 // Container row
 [-148,-266,49,28,2,2,2,2,20,.9,2],[-95,-266,49,28,2,2,2,2,22,1,2],[-42,-266,49,28,2,2,2,2,19,.86,2],[11,-266,49,28,2,2,2,2,22,1.02,2],[64,-266,49,28,2,2,2,2,20,.8,2],[113,-262,30,24,2,2,2,2,12,.7,2],
 // Two blocks either side of the bay, and the long main slab
 [-160,-187,74,36,0,3,8,3,20,.86,3],[90,-187,70,36,3,0,3,8,20,.86,3],[-160,-238,304,54,3,3,3,3,28,1,3.5],
 // Command block, stepped
 [214,-236,24,46,2,5,5,2,20,.84,3],[150,-266,46,18,3,6,0,0,24,.86,2],[140,-252,78,84,5,8,14,3,38,1.04,4],[158,-188,40,14,2,2,2,2,42,.9,1.6]];
for(const X of[-118,118])SLABS.push([X-18,-145,36,27,0,0,5,5,30,.72,2],[X-22,-206,44,64,5,5,2,2,48,1.06,4]);
const top=(s,x,y)=>{const a=x-s[0],b=s[0]+s[2]-x,c=y-s[1],d=s[1]+s[3]-y;if(a<0||b<0||c<0||d<0)return-1;const r=.7071;return Math.min(a,b,c,d,(a+c-s[4])*r,(b+c-s[5])*r,(b+d-s[6])*r,(a+d-s[7])*r)};
const bake=function*(W,H0,ox,oy,at,soot){const{soft,cast,late,clamp,ease,mix,fbm}=Wreck.kit,w=W*K,h=H0*K,N=w*h,H=new Float32Array(N).fill(-999),A=new Float32Array(N),R=new Float32Array(N),E=new Float32Array(N),G=new Uint8Array(N),o=[0,0,0,0,0];
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){const x=ox+(n+.5)/K,y=oy+(j+.5)/K;if(!at(x,y,o))continue;H[i]=o[0]+(fbm(x*.05,y*.05,2)-.5)*2.2;A[i]=o[1]*(.84+.30*fbm(x*.06,y*.06+9,3))*(.86+.26*fbm(x*.4,y*.025+70,3));R[i]=o[2]&&fbm(x*.34,y*.34+5,3)<.70?1:0;G[i]=o[3];E[i]=clamp(o[4]*K+.5,0,1)}}
 const low=soft(H,w,h);yield;const S=yield*cast(H,w,h,K,-1,.52,.40);yield;
 const c=document.createElement('canvas');c.width=w;c.height=h;const q=c.getContext('2d'),d=q.createImageData(w,h);
 for(let j=0,i=0;j<h;j++){if(late())yield;for(let n=0;n<w;n++,i++){if(H[i]<-900)continue;const at2=(a,b)=>{const v=H[clamp(j+b,0,h-1)*w+clamp(n+a,0,w-1)];return v<-900?H[i]-9:v},gx=(at2(1,0)-at2(-1,0))*K*.5,gy=(at2(0,1)-at2(0,-1))*K*.5,l=1/Math.hypot(gx,gy,1),nx=-gx*l,ny=-gy*l,a=A[i]*soot(ox+n/K,oy+j/K),r=R[i],x=ox+n/K,y=oy+j/K;
  let cr=mix(.50*a,.62*a,r),cg=mix(.515*a,.115*a,r),cb=mix(.545*a,.085*a,r);const ao=clamp(1-(low(n,j)-H[i])*.045,.14,1.15),under=1-.55*ease((y+205)/60)*(W>100?1:.3);
  // A low sun from ahead, violet sky behind, and a little of the ground's own light from beneath
  const sun=Math.max(0,nx*.86-ny*.34+l*.13)*S[i]*(.50+.62*ease((x+150)/360)),sky=Math.max(0,-nx*.58-ny*.66+l*.05)*.38*ao*(1-.5*ease((x+40)/260)),f=.080*ao*under,up=Math.max(0,ny)*.07*ao;
  if(G[i]){const t=.03+.20*Math.pow(Math.max(0,1-Math.abs((x-206)/13)),2);cr=cg=cb=1;d.data.set([255*t*.62,255*t*.82,255*(t+.02),255],i*4);continue}
  d.data.set([255*clamp(cr*(f*.95+up*1.5+sun*1.95+sky*.86),0,1),255*clamp(cg*(f*.92+up*1.1+sun*1.60+sky*.78),0,1),255*clamp(cb*(f*1.22+up*.9+sun*1.20+sky*1.7),0,1),255*E[i]],i*4)}}
 q.putImageData(d,0,0);return c};
const make=function*(){const{hash,plating,stencil,fbm,jag,clamp,ease}=Wreck.kit,NAME=stencil('NEEDLE'),NUM=stencil('02'),box=(x,y,a,b,c,d)=>x>a&&x<c&&y>b&&y<d;
 const hullAt=(x,y,o)=>{let s=null,e=-1,id=0;for(let i=SLABS.length-1;i>=0;i--){const d=top(SLABS[i],x,y);if(d>=0){s=SLABS[i];e=d;id=i;break}}
  // The lift nozzles, round, under the pods
  if(!s){const X=x<0?-118:118,u=x-X,k=(y+118)/13;if(k<0||k>1||Math.abs(u)>12+2*k)return false;o[0]=18+Math.sqrt(Math.max(0,196-u*u))*.9-(Math.abs(k-.35)<.07?2:0);o[1]=.5;o[2]=o[3]=0;o[4]=Math.min(12+2*k-Math.abs(u),-105-y);return true}
  const[sx,sy,w,h]=s;let z=s[8],al=s[9],red=0,glass=0;const u=x-sx,v=y-sy;
  if(id===0){z+=(Math.abs(u%9-4.5)<1.2?5:0)}
  else if(id===1){const k=(x+900)%21;z+=k<3?15-Math.abs(k-1.5)*2:0;if(Math.abs(y+161)<1.6)z+=9;if(Math.abs(y+174)<1)z+=5}
  else if(id<5){const m=Math.min(u-4,v-5,h-5-v);if(m>0)z-=14*ease(m/2)}
  else{z-=Math.max(0,s[10]-e)*1.1;if(e>s[10]+.4){const q=plating(x*2.1+id*37,y*2.1+id*53,id+40);z+=q[0]*.40;al*=.5+.5*q[1]}
   if(e>s[10]+.6&&e<s[10]+1.5&&(u+v)%5<1)z+=.5;
   // Doors and ribs on the containers
   if(id>=8&&id<=12&&e>4){if(Math.abs(u-24.5)<.7)z-=1.8;const k=(u+.5)%6;if(k<1.1)z-=1;if(Math.abs(v-14)<1&&Math.abs(u-24.5)>2&&Math.abs(u-24.5)<7)z+=2}
   // Louvres in the drive block
   if(id===7&&e>4&&v%4<2)z-=3.5}
  if(id===16){ // Main slab. Stripes, the name, hatches, and a cable duct along the lower edge
   if(box(y,0,-222,-1,-215,1)||box(y,0,-212.6,-1,-210.8,1))red=1;const k=NAME(x/14,(y+199.5)/14);if(k>.5&&fbm(x*.34,y*.34,3)<.68)al=3.3;if(box(x,y,-86,-209,-62,-195)){const m=Math.min(x+86,-62-x,y+209,-195-y);z+=m<1?0:-2;if(m>2&&(y+300)%3<1.3)z-=2.5}
   if(box(x,y,62,-208,86,-192)){const m=Math.min(x-62,86-x,y+208,-192-y);z+=m<.8?-1.6:1.2}if(Math.abs(y+188.5)<1.7)z+=3*Math.sqrt(1-Math.pow((y+188.5)/1.7,2))}
  if(id===19){if(y>-240.5&&y<-232.5&&x>167){z-=3;if(y>-239.6&&y<-233.2&&Math.abs((x-167)%17-17)>1.1&&x<217)glass=1}if(y>-222&&y<-215)red=1;const k=NUM((x-178)/16,(y+201)/16);if(k>.5&&fbm(x*.34,y*.34+8,3)<.68)al=3.3}
  if(id===6){const k=x+248;if(k>16&&k<29||k>34&&k<38)red=1}
  if(id===11&&(v<5&&v>1||v>21&&v<25))red=1;
  if(id>20&&h===64){if(box(y,0,-170,-1,-164,1)||box(y,0,-161.5,-1,-159.7,1))red=1;const X=sx+22,r=Math.hypot(Math.abs(x-X)-15,y+197);if(r<2.4)z+=2;if(r<1)z-=1.6;if(box(x,y,X-11,-192,X+11,-175)){const m=Math.min(x-X+11,X+11-x,y+192,-175-y);z+=m<.8?-1.6:1}}
  if(id>20&&h===27&&e>2&&Math.abs((x+900)%6-3)<1.1&&y>-140&&y<-127)z-=4;
  // Small knocks, and bare metal at the corners
  if(e<2&&id>4&&fbm(x*.25,y*.25+30,3)>.60)al*=1.28,red=0;
  let out=Math.max(e,0);if(out<1/K){for(let i=0;i<SLABS.length;i++)if(i!==id)out=Math.max(out,top(SLABS[i],x,y))}
  o[0]=z;o[1]=al;o[2]=red;o[3]=glass;o[4]=out;return true};
 // Soot about the nozzles, from a good many landings
 const soot=(x,y)=>(1-.55*ease((y+150)/34)*clamp(1.3-Math.abs(Math.abs(x)-118)/44,0,1))*(1-.5*ease((-226-x)/34)*fbm(x*.05,y*.14,3)*1.5);
 const hull=yield*bake(540,240,-270,-320,hullAt,soot);
 // One leg, hinged at its top. 20 to each side, 172 long
 const gear=yield*bake(60,176,-30,-4,(x,y,o)=>{const p=Math.abs(x);let z=-99,e=0,al=.8,red=0;if(y>150&&y<157&&p<7){e=Math.min(7-p,3);z=12;al=.5}if(y>=90&&y<156&&p<4){e=4-p;z=6+Math.sqrt(16-p*p)*2;al=1.25}if(y>-2&&y<92&&p<9){e=Math.min(9-p,y+2);z=22-Math.max(0,2-e)*1.5-(p<4.5&&y>8&&y<60?4:0)-(Math.abs(y%23-11)<.6?1.5:0);red=y>68&&y<73?1:0;al=.95}if(y>86&&y<95&&p<10.5){e=Math.min(10.5-p,y-86,95-y);z=27-Math.max(0,1.5-e);al=.6}if(y>157&&y<166&&p<24){e=Math.min(24-p,y-157,166-y);z=18-Math.max(0,2.5-e)*1.4-(Math.abs(p-15)<.6?2:0);al=.85}
  if(z<-90)return false;o[0]=z;o[1]=al;o[2]=red;o[3]=0;o[4]=e;return true},(x,y)=>1-.35*ease((y-120)/50));
 return{hull,gear}};
let job=null;const ready=()=>job??=Wreck.kit.work(make),warm=()=>ready().warm();
// o holds x, h (height of the feet), dip, burn (0 to 1), gear (0 folded, 1 down), cable (null or [top,bottom] heights), strobe, lamps, main (0 to 1)
const draw=(g,o)=>{const{hull,gear}=ready().get(),{x,h,dip=0,burn=0,gear:G=1,cable,strobe,lamps=1,main=0}=o,Y=-h;
 const glow=(X,y,R,c,a=1)=>{g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;const q=g.createRadialGradient(X,y,0,X,y,R);q.addColorStop(0,c);q.addColorStop(.3,c+'55');q.addColorStop(1,c+'00');g.fillStyle=q;g.beginPath();g.arc(X,y,R,0,TAU);g.fill();g.restore()};
 if(h<500)Hard.shadow(g,x,2,270,.7*(1-h/500));
 // Lift jets. A narrow white core that cools to amber and violet, with faint shock bands
 if(burn>0){g.save();g.globalCompositeOperation='lighter';for(const m of[-1,1]){const X=x+m*118,y0=Y-105+dip,L=Math.min((190+Math.random()*22)*burn,h+105);if(L<2)continue;const k=g.createLinearGradient(0,y0,0,y0+L);k.addColorStop(0,'#fffaf0');k.addColorStop(.14,'#ffd9a6');k.addColorStop(.5,'#8f86ff66');k.addColorStop(1,'#6a58d800');g.fillStyle=k;
   for(let i=0;i<12;i++){const w=(1-i/12)*12+.8;g.globalAlpha=.05+i*.014;g.beginPath();g.moveTo(X-Math.min(w,9.500),y0);g.bezierCurveTo(X-w*1.500,y0+L*.3,X-w*.8,y0+L*.7,X-w*.25,y0+L);g.lineTo(X+w*.25,y0+L);g.bezierCurveTo(X+w*.8,y0+L*.7,X+w*1.500,y0+L*.3,X+Math.min(w,9.500),y0);g.fill()}
   for(let i=0;i<5;i++){const y=y0+13+i*19;if(y>y0+L-10)break;const r=6-i*.8,q=g.createRadialGradient(X,y,0,X,y,r*1.800);q.addColorStop(0,'#fff4e0');q.addColorStop(1,'#fff4e000');g.globalAlpha=.42-i*.07;g.fillStyle=q;g.beginPath();g.ellipse(X,y,r,r*1.700,0,0,TAU);g.fill()}
   g.globalAlpha=1}g.restore();for(const m of[-1,1])glow(x+m*118,Y-103+dip,70*burn,'#ffd8a0',.6)}
 if(main>0){g.save();g.globalCompositeOperation='lighter';const X=x-256,y=Y-208+dip,L=(230+Math.random()*24)*main,k=g.createLinearGradient(X,0,X-L,0);k.addColorStop(0,'#fffaf0');k.addColorStop(.2,'#ffd2a0aa');k.addColorStop(1,'#6a58d800');g.fillStyle=k;for(let i=0;i<8;i++){const w=12*(1-i/9);g.globalAlpha=.1+i*.02;g.beginPath();g.moveTo(X,y-w);g.quadraticCurveTo(X-L*.4,y-w*1.200,X-L,y);g.quadraticCurveTo(X-L*.4,y+w*1.200,X,y+w);g.fill()}g.restore();glow(X,y,80*main,'#ffd8a0',.7)}
 // Legs swing back into the hull
 for(const m of[-1,1]){const lean=0,len=(.5+.5*G)*(166-dip)/166/Math.cos(lean);g.save();g.translate(x+m*(m>0?186:194),Y-166+dip-(1-G)*14);g.rotate(m*(1-G)*1.500-lean);g.scale(1,len);Hard.shrink(g,gear,-30,-4,60,176);g.restore()}
 if(cable)for(const m of[-38,38])Carriage.rope(g,x+m,cable[0],x+m,cable[1]);
 Hard.shrink(g,hull,x-270,Y-320+dip,540,240);
 if(cable)for(const m of[-38,38])Carriage.block(g,x+m,cable[1]-3);
 glow(x,Y-172+dip,46,'#ff3a24',.35*lamps);glow(x+236,Y-233+dip,strobe?30:5,'#ffe9c4',.8);glow(x-208,Y-283+dip,strobe?26:5,'#ff5038',.9);if(lamps)for(const m of[-90,93])glow(x+m,Y-152+dip,15,'#ffe9c4',.8*lamps)};
// The picture is worked out quietly while the title page is up
addEventListener('load',()=>setTimeout(warm,1200));
return{draw,warm}})();
