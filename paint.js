'use strict';
// Painted surfaces. Stone, sand and slate are lit per pixel in WebGL, then laid into the 2D scene.
// Everything is generated here from noise. There are no image files.
window.Paint=(()=>{
const N=512,rnd=(s=>()=>{s=s*16807%2147483647;return s/2147483647})(4242);
// Tileable noise, several octaves
const layer=(cells,amp,out,ridge)=>{const g=new Float32Array(cells*cells).map(()=>rnd());const k=cells/N;for(let y=0;y<N;y++){const v=y*k,j=v|0,f=v-j,fy=f*f*(3-2*f),a=j*cells,b=(j+1)%cells*cells;for(let x=0;x<N;x++){const u=x*k,i=u|0,e=u-i,fx=e*e*(3-2*e),i2=(i+1)%cells;let q=(g[a+i]*(1-fx)+g[a+i2]*fx)*(1-fy)+(g[b+i]*(1-fx)+g[b+i2]*fx)*fy;if(ridge)q=1-Math.abs(q*2-1);out[y*N+x]+=q*amp}}};
const H=new Float32Array(N*N),L=new Float32Array(N*N);
for(const[c,a,r]of[[6,.3,1],[13,.22,1],[27,.16,0],[54,.12,1],[110,.1,0],[220,.07,0]])layer(c,a,H,r);
for(const[c,a]of[[3,.5],[7,.3],[16,.2]])layer(c,a,L);
const tex=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,h=H[i],dx=H[y*N+(x+1)%N]-h,dy=H[(y+1)%N*N+x]-h;tex.set([128+dx*900,128+dy*900,h*255,L[i]*255].map(v=>Math.max(0,Math.min(255,v))),i*4)}
const tile=document.createElement('canvas');tile.width=tile.height=256;{const q=tile.getContext('2d'),d=q.createImageData(256,256);for(let i=0;i<65536;i++){const v=tex[((i>>8)*N+(i&255))*4+2]*.5+rnd()*128;d.data.set([v,v,v,255],i*4)}q.putImageData(d,0,0)}

const cv=document.createElement('canvas');let gl=null,U={},ok=false,lights=[];
const VS='attribute vec2 a;uniform vec4 box;uniform vec3 V;uniform vec2 res;varying vec2 p;void main(){p=mix(box.xy,box.zw,a);vec2 s=p*V.x+V.yz;gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,0,1);}';
const FS=`precision highp float;varying vec2 p;uniform vec2 P[28];uniform int n;uniform vec3 C;uniform vec4 S;uniform vec3 V,tint,kdir,kcol,mdir,mcol;uniform vec4 glow,haze;uniform int mat;uniform vec2 E;uniform sampler2D T;uniform vec4 L[8];uniform vec3 K[8];uniform vec4 G[18];uniform vec2 Gw[18];uniform vec4 gold;uniform int gn;uniform vec4 D[32];uniform int cn;uniform float mth;uniform vec2 foot;uniform vec4 wx;uniform float form;
// S is rounding, size, seed, edge roughness. C is centre and angle.
// A shadow needs only the distance to the outline, so it is done before any of the stone is worked out
void main(){if(mat==9&&S.x<=0.){float d=1e9,s=1.;vec2 b=P[0];for(int i=0;i<28;i++)if(i==n-1)b=P[i];for(int i=0;i<28;i++){if(i>=n)break;vec2 a=P[i],e=b-a,w=p-a,r=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(r,r));bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;b=a;}float sh=glow.a*(1.-smoothstep(-S.y,S.y,sqrt(d)*s));if(sh<.004)discard;gl_FragColor=vec4(vec3(.030,.022,.045)*sh,sh);return;}
 vec2 o=p-C.xy;float ca=cos(C.z),sa=sin(C.z);vec2 l=vec2(o.x*ca+o.y*sa,-o.x*sa+o.y*ca)*(mat==7?2.1:1.)+S.z*311.;
 vec4 big=texture2D(T,l/900.),mid=texture2D(T,l/330.+big.ab*.06),fine=texture2D(T,l.yx/118.);
 // The outline is worn by smooth noise. The slope channels are too fine for it and made it crinkle from pixel to pixel
 vec2 q=p;float soft=texture2D(T,l/210.+.3,1.).b,chip=(mid.a-.5)*1.5+(soft-.5)*1.3+max(0.,soft-.60)*3.2;
 float d=1e9;vec2 g=vec2(0);float s=1.;vec2 b=P[0];for(int i=0;i<28;i++)if(i==n-1)b=P[i];
 for(int i=0;i<28;i++){if(i>=n)break;vec2 a=P[i],e=b-a,w=q-a;vec2 r=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);float m=dot(r,r);if(m<d){d=m;g=r;}
  bvec3 c=bvec3(q.y>=a.y,q.y<b.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;b=a;}
 d=sqrt(d);g=d>1e-4?g/d*s:vec2(0);d=d*s-S.x+chip*S.w;
 if(mat==9){float sh=glow.a*(1.-smoothstep(-S.y,S.y,d));if(sh<.004)discard;gl_FragColor=vec4(vec3(.030,.022,.045)*sh,sh);return;} // A shadow. It only lands on stone that is already there
 vec2 cu=vec2(o.x*ca+o.y*sa,-o.x*sa+o.y*ca);
 // Where something was driven in, the lip has broken away
 if(cn>0&&mth>0.){vec2 w=cu-D[0].xy;d=max(d,2.6+(fine.b-.5)*7.+(soft-.5)*6.-length(w));}
 float aa=1./V.x,A=1.-smoothstep(-aa,aa,d);if(A<.004)discard;
 float dep=clamp(-d/(S.y*.62),0.,1.),t=pow(1.-dep,1.7);vec2 bm=(mid.rg-.5)*1.5+(fine.rg-.5)*1.15;bm=vec2(bm.x*ca-bm.y*sa,bm.x*sa+bm.y*ca);
 bool hard=mat!=1&&mat!=2;vec3 al;float h=mid.b*.65+fine.b*.35,zf=0.;float cut=1.;vec3 fn=vec3(0.,0.,1.);
 // Broken rock. The face is the nearest of thirteen planes, so light falls in hard facets with worn arrises
 if(hard){vec2 lp=(l-S.z*311.)/E/(mat==7?2.1:1.)+(vec2(mid.a,soft)-.5)*.16;float z1=9.,z2=9.;vec3 n2=fn;for(int i=0;i<13;i++){float k=float(i);vec3 r=fract(sin(vec3(k*12.99+S.z*78.2,k*39.35+S.z*27.1,k*7.73+S.z*161.))*4375.85);float az=(k+r.x*.9)*2.4,ti=i<3?.12+.3*r.y:.5+.72*r.y;vec3 m=vec3(cos(az)*sin(ti),sin(az)*sin(ti),cos(ti));float z=((i<3?.62:.70)+.26*r.z-dot(m.xy,lp))/m.z;if(z<z1){z2=z1;n2=fn;z1=z;fn=m;}else if(z<z2){z2=z;n2=m;}}
  float w=(z2-z1)/max(.15,length(fn.xy/fn.z-n2.xy/n2.z))*min(E.x,E.y),e=smoothstep(0.,max(1.5/V.x,(min(S.y*.05,1.9)+.4)*(.35+1.3*soft)),w);fn=normalize(mix(fn+n2,fn*2.,e));cut=smoothstep(0.,max(2./V.x,S.y*.11*soft),w+max(0.,.52-mid.a)*S.y*.5);zf=z1;fn.xy=vec2(fn.x*ca-fn.y*sa,fn.x*sa+fn.y*ca);}float rough=1.;vec3 em=vec3(0);
 if(mat==0||mat==7){vec4 lam=texture2D(T,vec2(l.x/1500.,l.y/170.)+mid.ab*.012),grit=texture2D(T,mat2(.80,.60,-.60,.80)*l/61.+mid.ab*.09);float bed=lam.b*.6+lam.a*.4;
  al=mix(vec3(.20,.145,.105),vec3(.62,.475,.34),smoothstep(.28,.74,h*.45+bed*.55));al=mix(al,vec3(.36,.20,.125),smoothstep(.52,.72,big.b)*.55);al=mix(al,vec3(.52,.48,.42),smoothstep(.60,.78,lam.a)*.45);al*=.72+.56*grit.b;
  float cr=smoothstep(.016,.002,abs(big.a-.5+(fine.b-.5)*.05))*smoothstep(.45,.6,mid.a);al*=1.-.3*cr;al=mix(al*1.14,al,cut);bm=bm*.42+(grit.rg-.5)*.42+vec2(0.,(lam.g-.5)*.4);
  // A Tor is crazed all over, with copper green in a few of the cracks. The cracks light when it sings
  // The Cairns are a mauve-grey stone, finer in the grain than the boulders. Their carvings are cut afterwards
  // Close to, it is a coarse crystalline stone, with pale and dark grains, weathered pale on top, a little lichen, and nicked where two faces meet
  if(mat==7){float v=dot(al,vec3(.36,.40,.24));al=mix(vec3(v),al,.16)*vec3(1.08,.975,1.07);al=al*.86+.030;vec4 c1=texture2D(T,l/340.+mid.ab*.05+fine.ab*.03);
   vec2 fu=l/104.+mid.ab*.03;float f0=texture2D(T,fu).b,hp=f0-texture2D(T,fu,3.).b,f1=texture2D(T,l/44.+mid.ab*.1).a,near=mix(.22,1.,smoothstep(1.2,4.5,V.x)),up=smoothstep(-.35,.75,-fn.y);
   al*=mix(1.,(.66+.68*f0)*(.86+.28*f1),mix(.5,1.,near))*mix(.84,1.10,up);al=mix(al,al*1.55+.045,smoothstep(.045,.085,hp)*.55*near);al*=1.-.46*smoothstep(.045,.085,-hp)*near;
   float li=smoothstep(.565,.64,big.a*.5+mid.a*.30+f1*.20+hp*.5)*(.30+.70*up);al=mix(al,mix(vec3(.235,.250,.185),vec3(.33,.315,.20),f1)*(.6+.8*f0),li*.66);
   float ck=smoothstep(.011,.002,abs(c1.a-.5))*smoothstep(.48,.62,mid.b);al*=1.-.55*ck;
   float nick=(1.-cut)*smoothstep(.48,.58,f1*.6+mid.a*.4);al*=1.+.42*nick;bm=bm*mix(.72,.95,near)+((texture2D(T,l/165.).rg-.5)*1.05*(1.-.5*li)+hp*vec2(1.6,-1.2))*near;}}
 else if(mat==1){float dp=clamp(o.y/120.,0.,1.);vec2 m=vec2(o.x,o.y*(3.2-dp*1.2));vec4 f=texture2D(T,m/230.),z=texture2D(T,m/58.),w=texture2D(T,m/900.),y=texture2D(T,m/21.);al=mix(vec3(.13,.10,.08),vec3(.46,.37,.285),smoothstep(.28,.78,f.b*.35+z.b*.35+w.a*.35));al*=.55+.9*y.b;float peb=smoothstep(.66,.74,z.b);al=mix(al,al*1.5,peb*.5);bm=(f.rg-.5)*.9+(z.rg-.5)*1.3+(y.rg-.5)*1.1;al*=mix(1.,.38,smoothstep(0.,130.,-d));t*=.35;}
 else if(mat==3){al=mix(vec3(.26,.42,.56),vec3(.80,.93,1.),smoothstep(.25,.8,h));al=mix(al,vec3(.95),smoothstep(.60,.64,big.b)*(1.-smoothstep(.64,.68,big.b)));bm*=.55;rough=.1;em=vec3(.03,.10,.17)*(.3+dep*.7);al=mix(vec3(.93,.98,1.),al,cut)*.62;rough=.12;}
 else if(mat==4){al=mix(vec3(.030,.022,.055),vec3(.17,.11,.30),smoothstep(.3,.9,mid.b));bm=(big.rg-.5)*3.4+(mid.rg-.5)*.5;rough=0.;al=mix(al*2.6+.05,al,cut);em=vec3(.20,.13,.42)*pow(smoothstep(.5,.85,big.b),2.)*.25;}
 else if(mat==5){float m=smoothstep(.52,.66,mid.b);al=mix(mix(vec3(.17,.045,.025),vec3(.52,.20,.10),h),vec3(.50,.48,.47),m*.8);bm*=.95;al=mix(al*1.35,al,cut);rough=mix(.9,.12,m);}
 else if(mat==6){al=mix(vec3(.06,.05,.05),vec3(.27,.22,.20),h);float v=smoothstep(.055,.0,abs(big.b-.5))+smoothstep(.03,0.,abs(mid.b-.52))*.6;em=vec3(1.7,.46,.07)*v*(.65+.35*sin(big.a*30.+S.z*60.));}
 // Lava, and what it sets to. Slabs of black skin float on it, and it shows bright between them. As it cools the gaps close, and what is left is ropy basalt
 else if(mat==10){float w=clamp(glow.a/1.7,0.,1.);vec2 u=l/mix(9.5,11.5,1.-w);u.y*=1.35;u+=(vec2(mid.a,soft)-.5)*4.6+(vec2(fine.b,fine.a)-.5)*1.0;vec2 ic=floor(u),fc=u-ic;float f1=9.,f2=9.;vec2 id=vec2(0.);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 v=vec2(float(x),float(y)),h2=fract(sin(vec2(dot(ic+v,vec2(127.1,311.7)),dot(ic+v,vec2(269.5,183.3))))*437.585);float z=length(v+h2-fc);if(z<f1){f2=f1;f1=z;id=h2;}else if(z<f2)f2=z;}
  float e=(f2-f1)*.5,sk=mid.b*.55+fine.b*.45,op=w*w*.15+w*.07,ed=op*(.35+1.5*sk)*(.55+.9*id.x),in0=1.-smoothstep(ed*.55,ed+.035,e);in0*=smoothstep(.0,.16,w-.62*id.y*(1.08-w));
  float hot=clamp((1.-e/max(ed,.02))*.75+w*.42-.34+(fine.a-.5)*.5,0.,1.)*smoothstep(.0,.55,w+.1);
  float ph=l.y*.95+(mid.a-.5)*26.+(soft-.5)*16.,rope=sin(ph)*smoothstep(.42,.58,big.b*.5+mid.b*.5+.06);
  vec2 ve=texture2D(T,l/46.).ba;float hole=smoothstep(.66,.74,ve.x);al=mix(vec3(.035,.037,.044),vec3(.155,.155,.17),h)*(1.+.28*rope);al*=1.-.7*hole;al=mix(al,al*1.5,smoothstep(.10,.03,e)*.5);bm=bm*.8+(ve-.5)*.5+vec2(0.,cos(ph))*.34;rough=.45;
  vec2 dg=g*pow(1.-clamp(dep*1.25,0.,1.),1.3);fn=normalize(mix(fn,normalize(vec3(dg*1.5,1.)),.35+.55*w));
  float pt=smoothstep(.60,.70,mid.b*.5+soft*.3+fine.b*.2+(w-1.)*.55);in0=max(in0,pt);hot=max(hot,pt*(.30+.35*fine.b));
  al=mix(al,vec3(.05,.015,.01),in0);vec3 rk=hot<.5?mix(vec3(.34,.022,.004),vec3(1.5,.24,.02),hot*2.):mix(vec3(1.5,.24,.02),vec3(3.0,1.45,.38),(hot-.5)*2.);
  em=rk*in0+vec3(.42,.045,.006)*w*w*(.25+.75*exp(-e*9.))*(1.-in0)*(.5+sk);}
 else if(mat==11){vec4 gr=texture2D(T,l/41.);al=mix(vec3(.335,.325,.295),vec3(.66,.645,.60),smoothstep(.30,.72,h));al=mix(al,vec3(.47,.40,.31),smoothstep(.55,.72,big.b)*.5);al*=.78+.44*gr.b;al=mix(al*1.2,al,cut);bm=bm*.45+(gr.rg-.5)*.5;
  float near=smoothstep(.55,1.6,V.x);for(int s=0;s<3;s++){float sz=s==0?15.:s==1?7.5:3.6;vec2 u=l/sz+(mid.ab-.5)*.9+float(s)*17.3,ic=floor(u),fc=u-ic;
   for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 v=vec2(float(x),float(y)),k=ic+v;vec3 r=fract(sin(vec3(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(74.7,246.1))))*437.585);if(r.z>.58)continue;vec2 w=v+.2+r.xy*.6-fc;w.y*=1.+.5*r.x;
    float R=.14+.5*r.z,q=length(w)+(gr.a-.5)*.14,in0=1.-smoothstep(R*.80,R*1.02,q);al*=1.-(.80-.25*float(s)*.5)*in0*smoothstep(-R*1.5,R*.7,dot(w,vec2(ca*0.+.35,.94))+R*.35);bm-=w/max(R,.05)*in0*.9*near;float lip=smoothstep(R*.9,R*1.04,q)*(1.-smoothstep(R*1.04,R*1.35,q));al*=1.+.30*lip*near;}}
  rough=1.;}
 // Volcanic glass, near black. It breaks in shells, each ringed like a ripple in a pond, and catches the light along its edges
 else if(mat==12){vec2 u=l/vec2(19.,27.)+(mid.ab-.5)*1.1,ic=floor(u),fc=u-ic;float f1=9.,f2=9.;vec2 sh=vec2(0.),id=sh;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 v=vec2(float(x),float(y)),h2=fract(sin(vec2(dot(ic+v,vec2(127.1,311.7)),dot(ic+v,vec2(269.5,183.3))))*437.585),w=v+h2-fc;float z=length(w);if(z<f1){f2=f1;f1=z;sh=w;id=h2;}else if(z<f2)f2=z;}
  float e=f2-f1,near=smoothstep(.8,2.2,V.x);al=mix(vec3(.010,.010,.014),vec3(.040,.036,.052),id.x)*(1.+.5*big.b);bm=sh*(.55+.5*id.y)+normalize(sh+.001)*cos(f1*(30.+14.*id.x)+mid.a*6.)*.07*near*smoothstep(.15,.5,f1)*smoothstep(1.,.6,f1)+(id-.5)*.5+(big.rg-.5)*.4;rough=0.;
  float lit=max(0.,dot(normalize(vec3(g,.25)),kdir)),chipn=smoothstep(.44,.60,soft*.5+fine.b*.5),ln=(1.-smoothstep(.2,.9+.5/V.x,-d))*chipn;em=vec3(.62,.56,.60)*ln*(.02+.60*lit*lit)*smoothstep(.35,.60,mid.a)+vec3(.34,.31,.44)*(1.-smoothstep(.02,.07,e))*max(0.,dot(normalize(sh+.001),-kdir.xy))*.30*near;al=mix(al+vec3(.07,.065,.09),al,cut);}
 // Old slate that has been dragged through the ground. It splits in layers, its edges are worn pale, and it is scored along its length
 else if(mat==13){vec4 ly=texture2D(T,vec2(l.x/420.,l.y/30.)+mid.ab*.02),gr=texture2D(T,l/37.);al=mix(vec3(.020,.020,.026),vec3(.118,.108,.112),smoothstep(.25,.78,h*.5+ly.b*.5));al*=.62+.76*gr.b;
  float near=smoothstep(.7,2.,V.x),s1=0.,s2=0.;if(near>0.){s1=texture2D(T,vec2((l.x*.97+l.y*.24)/420.,(l.y*.97-l.x*.24)/9.)+.2,-.5).b;s2=texture2D(T,vec2((l.x*.99-l.y*.12)/330.,(l.y*.99+l.x*.12)/6.)+.6,-.5).b;}
  float sc=(smoothstep(.72,.80,s1)+smoothstep(.75,.83,s2)*.7)*smoothstep(.47,.62,mid.a*.6+big.a*.4);al=mix(al,vec3(.26,.24,.23),min(1.,sc)*.55*near);bm=bm*.6+(gr.rg-.5)*.55+vec2(0.,(ly.g-.5)*1.1);
  float wear=(1.-smoothstep(.4,4.2,-d))*smoothstep(.40,.60,soft*.5+gr.b*.5);al=mix(al,vec3(.25,.225,.21),wear*.6);al=mix(al*1.6+.012,al,cut);
  float pit=smoothstep(.69,.76,gr.a*.5+gr.b*.5);al*=1.-.55*pit;al=mix(al,vec3(.20,.140,.095),smoothstep(.50,.74,big.a*.5+mid.b*.5)*.40);rough=.62;}
 else if(mat==8){vec2 ve=texture2D(T,l/46.).ba;float hole=smoothstep(.66,.74,ve.x);al=mix(vec3(.035,.037,.044),vec3(.155,.155,.17),h);al*=1.-.7*hole;al=mix(al*1.5,al,cut);bm=bm*.8+(ve-.5)*.5;rough=.45;float ck=smoothstep(.03,.0,abs(mid.a-.5+(fine.b-.5)*.1));al*=1.-.6*ck;float w=clamp(glow.a/1.7,0.,1.),m=mid.b*.5+fine.b*.5,op=max(smoothstep(.80-w*.5,.92-w*.5,m),ck*smoothstep(.0,.3,w));em=mix(vec3(.85,.10,.015),vec3(2.3,.95,.20),smoothstep(.40,.72,m)*w)*op*(.25+.85*w);}
 else{al=mix(vec3(.055,.075,.075),vec3(.30,.36,.34),smoothstep(.2,.9,h));al=mix(al,vec3(.62,.62,.55),smoothstep(.79,.86,mid.b)*.5);bm*=.42;t=pow(1.-dep,1.25)*1.25;rough=.35;}
 al*=tint;
 // Weather. wx is wet, frozen and dusty. The Cairns (7) and molten rock (8) keep their own look, and a stone with a crystal in it stays bare of frost
 float gloss=0.;if(mat!=7&&mat!=8&&mat!=10&&mat!=6&&wx.x+wx.y+wx.z>.005){float up=hard?smoothstep(-.25,.75,-fn.y):1.;
  float run=smoothstep(.30,.62,mid.a*.6+soft*.4+up*.2);gloss=wx.x*(hard?mix(.55,1.,run):.5+.5*smoothstep(.5,.62,big.b));al*=mix(1.,hard?.56:.60,gloss);rough*=1.-.72*gloss;bm*=1.-.35*gloss;
  float fr=wx.y*(hard?up*smoothstep(.16,.46,fine.b*.5+mid.b*.5+up*.14)+.16*smoothstep(.5,.62,fine.b):(1.-smoothstep(4.,50.,-d+mid.a*26.))*smoothstep(.34,.58,fine.b*.5+mid.b*.5))*(gn>0?.05:1.)*(1.-clamp(glow.a*3.,0.,1.));
  al=mix(al,vec3(.60,.67,.78)*(.66+.62*fine.b),clamp(fr,0.,1.)*.84);
  float du=wx.z*(hard?up:.5)*smoothstep(.3,.6,mid.b);al=mix(al,vec3(.47,.33,.22)*(.7+.5*fine.b),du*.42);}
 // Seams of gold, for a stone with a crystal in it. They are laid over the height of the faces, so they bend where two faces meet
 float gm=0.,gh=0.,gk=0.;vec2 gg=vec2(0.);bool hewn=gn>0&&gold.a<0.;if(gn>0){vec2 u=vec2(o.x*ca+o.y*sa,-o.x*sa+o.y*ca)+vec2(.16,-.13)*(hewn?.55:1.)*zf*min(E.x,E.y)+(vec2(mid.a,texture2D(T,l/210.+.3,1.).b)-.5)*(hewn?3.:S.y*.17);float gd=1e9,gr=1e9;
  for(int i=0;i<18;i++){if(i>=gn)break;vec2 e=G[i].zw-G[i].xy,w=u-G[i].xy;float k=clamp(dot(w,e)/dot(e,e),0.,1.);vec2 v=w-e*k;float q=length(v),hw=mix(Gw[i].x,Gw[i].y,k),x=q-hw*(hewn?.86+.28*fine.b:.25+1.5*fine.b);if(x<gd){gd=x;gk=clamp(-x/max(hw,.3),0.,1.);gg=v/max(q,.001);}gr=min(gr,q);}
  float px=.8/V.x;gm=1.-smoothstep(-px,px,gd-px*.5);gh=hewn?0.:exp(-gr*gr/(S.y*S.y*.012));gg=vec2(gg.x*ca-gg.y*sa,gg.x*sa+gg.y*ca);}
 // What a tool breaks open. A narrow gap with rubble and dust lying in it, walls that take the light, and pale crushed stone along its lips that flakes off unevenly
 float cm=0.,cs=0.,cp=0.,ck2=0.;vec2 cg=vec2(0.),cf=vec2(.5);if(cn>0){vec4 n1=texture2D(T,l/83.),n2=texture2D(T,l.yx/37.+.31);vec2 u=cu+(vec2(n1.b,n1.a)-.5)*3.4+(vec2(n2.b,n2.a)-.5)*1.9;float bd=1e9,hw=1.,m=0.;
  for(int i=1;i<32;i++){if(i>=cn)break;vec4 b2=D[i];if(b2.w<0.)continue;vec4 a2=D[i-1];vec2 e=b2.xy-a2.xy,w=u-a2.xy;float k=clamp(dot(w,e)/max(dot(e,e),.01),0.,1.);vec2 v=w-e*k;float q=length(v),h=mix(a2.z,b2.z,k)*(.62+.76*n1.b),x=h<.02?q+1.5:q-h,re=mix(abs(a2.w),abs(b2.w),k);if(x<bd){bd=x;cg=v/max(q,.001);hw=max(h,.4);}m=max(m,1.-max(x-(h<.02?1.5:0.),0.)/max(re*1.7,.1));}
  float px=.8/V.x;cm=1.-smoothstep(-px,px,bd-px*.45);cg=vec2(cg.x*ca-cg.y*sa,cg.x*sa+cg.y*ca);cf=vec2(n2.b*.6+fine.g*.4,n2.a*.6+fine.r*.4);
  cs=smoothstep(-.05,.07,m-(.22+1.9*(n1.a*.62+n2.b*.38-.34)))*step(.001,m)*(1.-cm);cp=smoothstep(0.,.8,-bd/hw);ck2=smoothstep(.46,.60,n2.b*.55+n1.b*.45);
  vec3 fr=mix(al,vec3(dot(al,vec3(.36,.40,.24))),.3)*1.32+.045;fr=min(fr,vec3(.46,.45,.45));al=mix(al,fr*(.40+1.15*n2.a),cs*.82);al=mix(al,fr*mix(.62,.34+.5*ck2,cp)*(.55+.9*n2.b),cm);}
 vec3 N;float ao;if(hard){float rim=1.-smoothstep(0.,.20,dep);rim*=rim;N=normalize(vec3(fn.xy*1.05+vec2(g.x,min(g.y,0.))*rim*.55+bm*.85,fn.z));ao=mix(.70,1.08,h)*mix(1.,mat==7?.50:.72,smoothstep(.05,.95,N.y));}
 else{N=normalize(vec3(g*t*1.55+bm,1.));ao=mix(.3,1.,smoothstep(0.,.3,dep))*mix(.72,1.06,h);}
 if(hewn&&gm>0.){al*=mix(1.,mix(1.12,.52,gk),gm);N=normalize(mix(N,vec3(fn.xy*.45-gg*1.25+(bm*.5),.55),gm));ao=mix(ao,mix(1.,.22,smoothstep(.15,.95,gk)),gm);rough=mix(rough,1.,gm);}else if(gm>0.){al=mix(al,gold.rgb*(.55+.65*fine.b),gm);N=normalize(mix(N,vec3(fn.xy*.8+gg*.55,fn.z),gm));ao=mix(ao,1.,gm);rough=mix(rough,.35,gm);}
 if(cs>0.||cm>0.){vec3 W=normalize(vec3(-cg*(.95-.5*cp)+(cf-.5)*1.5,.42+cp*.5));N=normalize(mix(N,normalize(vec3(fn.xy*.6-cg*.24*cs+(cf-.5)*2.3+bm*.4,fn.z)),cs));N=normalize(mix(N,W,cm));ao=mix(ao,1.02,cs*.7);ao=mix(ao,mix(.62,.13+.42*ck2,cp),cm);}
 vec3 key=kdir,vio=normalize(vec3(-.85,-.25,.3));
 float kd=max(0.,dot(N,key));vec3 c=al*(vec3(.10,.085,.125)+kcol*kd+mcol*max(0.,dot(N,mdir))+vec3(.46,.38,1.05)*max(0.,dot(N,vio))*.85)*ao;
 float sp=pow(max(0.,dot(N,normalize(key+vec3(0,0,1)))),mix(46.,10.,rough));c+=(kcol*sp+mcol*pow(max(0.,dot(N,normalize(mdir+vec3(0,0,1)))),mix(46.,10.,rough)))*mix(.26,.03,rough);
 if(gloss>0.)c+=vec3(.20,.19,.27)*gloss*pow(1.-N.z,2.2)*smoothstep(.3,-.7,N.y)*.9+(kcol*.5+mcol)*gloss*pow(max(0.,dot(N,normalize(key+vec3(0.,0.,1.)))),60.)*.30;
 for(int i=0;i<8;i++){if(L[i].w<=0.)continue;vec3 D=vec3(L[i].xy-p,L[i].z);float r=length(D);float f=clamp(1.-r/L[i].w,0.,1.);c+=(al*.9+.03)*K[i]*max(0.,dot(N,D/r))*f*f*ao*2.;}
 if(form>0.&&hard)c*=1.+form*(.28-1.28*smoothstep(-.6,1.1,dot(o,-normalize(kdir.xy))/S.y))*(1.-.7*max(gm,cm));
 if(gn>0&&!hewn)c+=gold.rgb*gold.a*(gm*(.07+.14*pow(max(0.,dot(N,normalize(key+vec3(0.,0.,1.)))),9.))+gh*.012);
 if(mat==7)c*=mix(.48,1.,smoothstep(0.,foot.y,foot.x-p.y)); // Little light gets in where it meets the ground
 c+=em;c+=(mat==7?.12:mat==8?.10:mat==10?0.:1.)*glow.rgb*glow.a*(.10+pow(1.-dep,3.)*1.1);
 if(hard&&mat!=7)c+=al*vec3(.20,.135,.118)*smoothstep(-.1,.9,N.y);
 c=mix(c,haze.rgb,haze.a);c=c/(c*.55+.75)*1.2;gl_FragColor=vec4(c*A,A);}`;
// The sky. Each pixel looks along a real direction, so the heavens turn as a sphere about the pole.
const QV='attribute vec2 a;varying vec2 s;uniform vec2 res;void main(){s=a*res;gl_Position=vec4(a*2.-1.,0,1);}';
const SKY=`precision highp float;varying vec2 s;uniform vec2 res,O;uniform float F;uniform mat3 M;uniform vec3 sun;uniform float day,dusk,glare;uniform sampler2D T;
float n(vec3 c,float k){vec3 w=c*c;return texture2D(T,c.yz*k).a*w.x+texture2D(T,c.xz*k+.37).a*w.y+texture2D(T,c.xy*k+.71).a*w.z;}
float h(vec3 c,float k){vec3 w=c*c;return texture2D(T,c.yz*k).b*w.x+texture2D(T,c.xz*k+.37).b*w.y+texture2D(T,c.xy*k+.71).b*w.z;}
void main(){vec2 q=vec2(s.x-O.x,s.y-(res.y-O.y))/F;float r=dot(q,q)/4.;vec3 d=vec3(q/(1.+r),(1.-r)/(1.+r));float up=max(0.,d.y);vec3 c=M*d;
 float g=dot(c,normalize(vec3(.55,-.35,.62)))+ (n(c,.5)-.5)*.22,band=exp(-g*g*16.),cl=n(c,.9)*.6+h(c,.45)*.5,lane=smoothstep(.42,.72,h(c,.7)+.25*exp(-g*g*120.));
 vec3 col=vec3(.011,.009,.021)+vec3(.020,.012,.042)*smoothstep(.35,.9,n(c,.35)*1.5);
 col+=band*mix(vec3(.10,.06,.24),vec3(.20,.17,.27),cl)*pow(cl,1.8)*2.1*(1.-lane*.75);
 col+=vec3(.16,.05,.05)*band*smoothstep(.62,.9,h(c,1.3))*.55;
 col*=mix(1.,.30,day);col+=vec3(.05,.045,.13)*day*(.35+.65*(1.-up));
 float mu=dot(d,sun),hz=exp(-up*4.5);vec3 low=mix(vec3(1.,.36,.10),vec3(1.,.66,.34),smoothstep(0.,.5,sun.y));
 col+=low*dusk*(pow(max(mu,0.),7.)*.26*glare+pow(max(mu,0.),60.)*.55*glare+hz*pow(.5+.5*mu,3.)*.48*mix(.55,1.,glare));
 col+=vec3(.34,.17,.52)*dusk*hz*pow(.5-.5*mu,1.5)*.12;col+=vec3(.045,.03,.05)*hz;
 vec2 fl=(d.xy-sun.xy)*mat2(.8,.6,-.6,.8);float an=atan(fl.y,fl.x),ray=texture2D(T,vec2(an*.35,.13)).b*texture2D(T,vec2(an*.9,.61)).b;col+=low*dusk*ray*pow(max(mu,0.),4.)*.42*smoothstep(.6,1.,glare)*step(0.,mu);
 float a=acos(clamp(mu,-1.,1.));vec3 warm=mix(vec3(.95,.40,.16),vec3(.98,.68,.40),smoothstep(0.,.45,sun.y)); // Seen through thin dust, so it has no edge
 col+=warm*(exp(-a*a*420.)*.46+exp(-a*12.)*.26+exp(-a*4.5)*.09)*smoothstep(-.12,.06,sun.y);
 col+=(texture2D(T,s/173.).r-.5)*.008;gl_FragColor=vec4(col/(col*.25+.9),1);}`;
// Lays the half size sky over the whole picture, with a little grain so that no bands show
const LAY='precision highp float;varying vec2 s;uniform vec2 res;uniform sampler2D T,B;void main(){vec3 c=texture2D(B,s/res).rgb;c+=(texture2D(T,s/173.).r-.5)*.010;gl_FragColor=vec4(c,1);}';
const STV=`attribute vec3 p;attribute vec4 k;uniform vec2 res,O;uniform float F,t,day;uniform mat3 M;uniform vec3 sun;varying vec4 v;void main(){vec3 d=vec3(dot(M[0],p),dot(M[1],p),dot(M[2],p));
 if(d.y<.004||d.z<-.5){gl_Position=vec4(9,9,9,1);gl_PointSize=1.;v=vec4(0);return;}vec2 q=d.xy*2./(1.+d.z)*F;vec2 s=vec2(O.x+q.x,O.y-q.y);gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,0,1);
 float air=exp(-.16/(d.y+.04)),tw=1.+(.10+.34*exp(-d.y*5.))*sin(t*(5.+fract(k.w*37.)*7.)+k.w*90.);float wash=1.-day*(.35+.6*smoothstep(-.2,1.,dot(d,sun)));
 gl_PointSize=max(1.5,k.w*F/560.)*3.;v=vec4(mix(vec3(1.,.55,.32),k.rgb,smoothstep(0.,.3,d.y)),clamp(k.w/2.2,.2,1.)*air*tw*wash);}`;
const STF='precision mediump float;varying vec4 v;void main(){float r=length(gl_PointCoord-.5)*2.,a=exp(-r*r*16.)+.16*exp(-r*r*4.)*(1.-r);gl_FragColor=vec4(v.rgb*a*v.a*1.5,0);}';
const MOV='attribute vec2 a;uniform vec2 res;uniform vec3 m;varying vec2 u;void main(){u=a*2.-1.;vec2 s=m.xy+u*m.z*1.05;u*=1.05;gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,0,1);}';
const MOF=`precision highp float;varying vec2 u;uniform vec3 m,S,tint;uniform float seed,dusk;uniform sampler2D T;void main(){float r=dot(u,u),A=1.-smoothstep(1.-2.5/m.z,1.,sqrt(r));if(A<=0.)discard;float z=sqrt(max(0.,1.-r));vec3 n=vec3(u,z);
 vec2 k=vec2(atan(u.x,z),asin(clamp(u.y,-1.,1.)))*.34+seed;vec4 a=texture2D(T,k),b=texture2D(T,k*2.7),c=texture2D(T,k*.6);vec3 N=normalize(n+vec3((a.rg-.5)*.55+(b.rg-.5)*.4,0.));
 float l=max(0.,dot(N,S))*smoothstep(-.05,.12,dot(n,S));float al=mix(.35,1.,smoothstep(.3,.68,c.a))*(.75+.5*a.b);vec3 col=tint*al*l*1.5+tint*vec3(.10,.08,.16)*.22*al+vec3(.012,.01,.022);col=mix(col,vec3(1.,.5,.25)*(.1+l),exp(-m.y*0.)*dusk*.10);gl_FragColor=vec4(col*A,A);}`;
// The banded giant on the horizon. Belts drift at different speeds, and one old storm comes round with them.
const JOF=`precision highp float;varying vec2 u;uniform vec3 m,S;uniform float t,dusk;uniform sampler2D T;
vec3 belt(float y){float a=.5+.5*sin(y*21.+sin(y*9.)*1.7),b=.5+.5*sin(y*47.+1.3);vec3 c=mix(vec3(.50,.25,.15),vec3(.93,.80,.62),smoothstep(.25,.75,a*.75+b*.25));c=mix(c,vec3(.74,.42,.24),smoothstep(.55,.95,b)*.45);return mix(c,vec3(.42,.34,.46),smoothstep(.55,.95,abs(y))*.75);}
void main(){float r=dot(u,u),d=sqrt(r),A=1.-smoothstep(1.-3./m.z,1.+.5/m.z,d);vec3 atm=vec3(.52,.40,1.)*exp(-max(0.,d-1.)*26.)*.5*smoothstep(1.16,1.,d);if(d>1.16)discard;float z=sqrt(max(0.,1.-r));vec3 n=vec3(u,z);
 float c=cos(-.16),s=sin(-.16);vec2 k=vec2(u.x*c-u.y*s,u.x*s+u.y*c);float y=k.y,lo=atan(k.x,max(z,1e-3)),sp=t*(.012+.007*sin(y*13.));
 vec2 q=vec2((lo+sp)*.30,y*.62);vec4 a=texture2D(T,q),b=texture2D(T,vec2(q.x*2.1,q.y*3.3)+a.ab*.05),e=texture2D(T,vec2(q.x*4.3,q.y*9.)+b.rg*.05);
 float shear=(a.a-.5)*.09+(b.b-.5)*.050+(e.b-.5)*.022;vec3 al=belt(y+shear);al*=.80+.40*e.b;
 float sl=mod(lo+t*.012+.35+3.14159,6.28318)-3.14159;vec2 o=vec2(sl*cos(y)/.27,(y-.33)/.125);float g=length(o),w=atan(o.y,o.x);float sw=.5+.5*sin(g*13.-w*2.+b.b*4.);
 al=mix(al,vec3(.95,.82,.66),smoothstep(1.35,1.05,g)*.8);al=mix(al,mix(vec3(.62,.20,.10),vec3(.86,.40,.22),sw),smoothstep(1.02,.86,g));
 float l=max(0.,dot(n,S))*smoothstep(-.08,.2,dot(n,S));vec3 sun=mix(vec3(1.,.92,.84),vec3(1.15,.80,.55),dusk);
 vec3 col=al*(sun*l*1.05+vec3(.13,.10,.25))*mix(.35,1.,pow(z,.45));col+=vec3(.42,.30,.95)*pow(1.-z,3.)*(.16+l*.5);col=col/(col*.35+.85);
 vec3 o_=col*A+atm*(1.-A)*(.35+.65*max(0.,dot(normalize(vec3(u,.25)),S)));gl_FragColor=vec4(o_,max(A,max(o_.r,max(o_.g,o_.b))));}`;
// Water. a holds x, y, the height of the surface there and the height of the bed, so the picture follows whatever shape the game gives it
const WV='attribute vec4 a;varying vec4 q;uniform vec3 V;uniform vec2 res;void main(){q=a;vec2 s=a.xy*V.x+V.yz;gl_Position=vec4(s.x/res.x*2.-1.,1.-s.y/res.y*2.,0,1);}';
const WF=`precision highp float;varying vec4 q;uniform sampler2D T;uniform vec3 V;uniform float t,front,day;uniform vec2 run,ends;uniform vec4 spr;uniform float thin;
// run is how far the current has carried the water, and how strong it is. spr is the spring, x, strength, size
void main(){vec2 p=q.xy;float s=p.y-q.z,A=smoothstep(ends.x,ends.x+max(3.,thin),p.x)*(1.-smoothstep(ends.y-5.,ends.y,p.x)),lit=.72+.34*day,dx=p.x-spr.x;
 if(s<0.){ // The far part of the surface, seen almost edge on
  float k=clamp(-s/7.,0.,1.);vec2 u=vec2((p.x+run.x)/(210.-k*110.),k*.34);float r=texture2D(T,u+vec2(t*.05,t*.021),1.).b-texture2D(T,u*1.3-vec2(t*.043,-t*.017),1.).b;
  float ring=sin(abs(dx)*.16-t*5.)*exp(-abs(dx)/(spr.z*2.6))*spr.y;r+=ring*.3;
  vec3 c=mix(vec3(.30,.30,.54),vec3(.21,.18,.36),k)+vec3(.75,.68,.85)*smoothstep(.10,.34,r)*.8-vec3(.12,.11,.14)*smoothstep(.05,.3,-r);
  A*=(1.-smoothstep(.55,1.,k))*.82;gl_FragColor=vec4(max(c,0.)*lit*A,A);return;}
 float D=max(q.w-q.z,1.),h=max(q.w-p.y,0.),e=exp(-s/62.),X=p.x+run.x;
 float slow=texture2D(T,vec2(X/620.,p.y/210.+t*.008)).a;
 float c1=texture2D(T,vec2(X/250.+t*.014,p.y/165.-t*.019)+slow*.10,2.).b,c2=texture2D(T,vec2(X/215.-t*.017+.4,p.y/140.+t*.013)-slow*.08,2.).b;
 float web=pow(max(0.,1.-abs(c1-c2)*6.),3.)*smoothstep(.40,.66,slow+.10*(c1-.5))*exp(-s/48.),ray=smoothstep(.50,.70,texture2D(T,vec2((p.x-s*.42)/360.+t*.006,.31+t*.003)).a)*e;
 float str=smoothstep(.52,.72,texture2D(T,vec2((X+run.x*.5)/520.,(p.y+slow*26.)/62.),1.).b)*min(1.,run.y);
 float k=smoothstep(0.,1.,pow(clamp(s/165.,0.,1.),.62));
 vec3 c=mix(vec3(.27,.31,.50),vec3(.035,.045,.125),k)*(.60+.8*slow);
 c+=vec3(.50,.52,.86)*(web*.30+ray*.30)+vec3(.40,.44,.74)*str*.17;
 // The spring lifts the water over it, clear and paler, with bubbles and a little of the bed in it
 float r=spr.z*(.34+h*.0062)+(slow-.5)*12.,w=dx+sin(h*.055-t*2.1)*(2.+h*.045)+sin(h*.13-t*3.7)*1.6,g=exp(-w*w/(r*r)),up=texture2D(T,vec2(w/95.+.2,(p.y+t*78.)/170.),1.5).b,up2=texture2D(T,vec2(w/60.+.7,(p.y+t*112.)/120.),1.5).b;
 float plume=g*spr.y*smoothstep(.30,.72,up*.6+up2*.4);c+=vec3(.42,.52,.70)*plume*(.55+.35*e);
 float boil=exp(-h/9.)*exp(-dx*dx/(spr.z*spr.z*1.1))*spr.y*smoothstep(.3,.7,up2);c=mix(c,vec3(.50,.38,.33),boil*.7);
 // The lift spreads out under the surface
 float fan=exp(-s/9.)*exp(-abs(dx)/(spr.z*2.2))*spr.y*smoothstep(.34,.7,texture2D(T,vec2((abs(dx)-t*46.)/150.,p.y/50.),1.).b);c+=vec3(.5,.56,.8)*fan*.6;
 vec2 bq=vec2(w/(.8+h*.006),p.y+t*64.)/vec2(5.5,7.),bi=floor(bq),bf=fract(bq)-.5;vec2 rn=fract(sin(vec2(dot(bi,vec2(127.1,311.7)),dot(bi,vec2(269.5,183.3))))*43758.5);
 float br=.07+.17*rn.y,bd=length(bf-(rn-.5)*.5),bub=step(.66,fract(rn.x*7.3+rn.y*3.1))*g*spr.y*(smoothstep(br+.10,br*.3,bd)*.42);c+=vec3(.75,.8,1.)*bub;
 // The edge of the surface, thin and bright, thickest where it is stirred
 float aa=1./V.x,rim=1.-smoothstep(.5,.6+aa*1.5,s),band=exp(-s/5.);c+=vec3(.42,.40,.62)*band*.5+vec3(.56,.54,.66)*rim*(.08+1.1*smoothstep(.35,.75,slow)+.6*exp(-abs(dx)/spr.z)*spr.y);
 float silt=texture2D(T,vec2(p.x/300.,.6)).a*9.+texture2D(T,vec2(p.x/90.,.2)).b*6.-5.,mud=(1.-smoothstep(silt-1.5,silt+1.,h))*step(p.x,ends.y-8.);c=mix(c,vec3(.20,.15,.17)*(.6+.8*texture2D(T,p/90.).b),mud*.92);
 float al=front>0.?clamp(mix(.16,.62,k)+web*.10*e+plume*.34+bub*.6+str*.08+rim*.4+boil*.3+mud*.6,0.,.95):mix(.62,.95,k)+rim*.3;
 al=min(al,1.)*A*smoothstep(-aa,aa,s);gl_FragColor=vec4(min(c*lit,1.)*al,al);}`;
// Running water. a holds x, y, how far across it is (-1 to 1) and how long ago this water left the lip. The pattern is fixed to the water, so it speeds up and draws out as it falls
const RF=`precision highp float;varying vec4 q;uniform sampler2D T;uniform float t,day,seed,pour,mist,from;uniform vec2 dark;
void main(){float u=q.z,ph=q.w,age=ph-t,brk=clamp(ph/1.5,0.,1.),fall=max(ph,0.);
 float deep=1.-smoothstep(dark.x,dark.y,q.y);
 if(mist>0.){float m=texture2D(T,vec2(u*.16+seed+t*.01,age*.16+seed)).a*.6+texture2D(T,vec2(u*.3-t*.02+seed,age*.34),1.5).b*.5;
  float A=smoothstep(1.,.1,abs(u))*smoothstep(.38,.80,m)*smoothstep(.1,.9,ph)*pour*mist*mix(.35,1.,deep)*smoothstep(1.62,1.3,ph);gl_FragColor=vec4(vec3(.50,.50,.74)*(.6+.3*day)*A,A*.75);return;}
 float v=u+(texture2D(T,vec2(seed+.3,age*.30)).a-.5)*(.25+.9*brk);
 float a=texture2D(T,vec2(v*(.11+.07*brk)+seed,age*.19+seed),.5).b,b=texture2D(T,vec2(v*(.27+.16*brk)+seed*2.,age*.42),0.).b,d=texture2D(T,vec2(v*.05+seed,age*.9),0.).b;
 float n=a*.5+b*.32+d*.18,thr=mix(.34,.60,brk)+(1.-pour)*.13;
 float wh=smoothstep(.06,.66,ph+(a-.5)*.45),torn=1.-smoothstep(.45,1.,abs(u)+(a-.5)*1.1),sound=1.-smoothstep(.35,1.,abs(u));
 float A=mix(sound*.94,torn*smoothstep(thr-.08,thr+.11,n),smoothstep(-.02,.42,ph));
 vec3 c=mix(vec3(.24,.27,.56),vec3(.60,.64,.90),smoothstep(.36,.58,n));c=mix(c,vec3(.95,.95,1.),smoothstep(.54,.74,n)*.9);
 // The lake's own colour, with the light drawn out in streaks where it gathers speed
 float slow=texture2D(T,vec2(age*.09,u*.06+seed)).a;vec3 lake=vec3(.27,.31,.50)*(.60+.8*slow)+vec3(.30,.32,.44)*smoothstep(.50,.74,n)*smoothstep(-.5,.25,ph)*.7+vec3(.30,.29,.38)*smoothstep(-.10,-.62,u)*(1.-smoothstep(.0,.3,ph))*.55;
 c=mix(lake,c,wh);A*=smoothstep(from,from+.34,ph);
 A*=mix(.10,1.,deep)*(1.-smoothstep(1.35,1.6,ph))*min(1.,pour*2.2);c*=(.72+.34*day)*mix(.45,1.,deep);gl_FragColor=vec4(c*A,A);}`;
let Q={},starN=0,starB,quadB,main,wetB;
let half=null;const halved=()=>{const w=Math.ceil(W/2),h=Math.ceil(Hh/2);if(half&&half.w===w&&half.h===h)return half;if(half?.f){gl.deleteFramebuffer(half.f);gl.deleteTexture(half.x)}
 const x=gl.createTexture(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
 gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);const good=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;gl.bindFramebuffer(gl.FRAMEBUFFER,null);return half={w,h,x,f:good?f:null}};
const extra=sh=>{const mk=(v,f,us)=>{const o=gl.createProgram();gl.attachShader(o,sh(gl.VERTEX_SHADER,v));gl.attachShader(o,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(o,0,v===STV?'p':'a');if(v===STV)gl.bindAttribLocation(o,1,'k');gl.linkProgram(o);if(!gl.getProgramParameter(o,gl.LINK_STATUS))throw gl.getProgramInfoLog(o);const u={};us.split(' ').forEach(k=>u[k]=gl.getUniformLocation(o,k));return{o,u}};
 Q.lay=mk(QV,LAY,'res B');gl.useProgram(Q.lay.o);gl.uniform1i(Q.lay.u.B,1);half=null;
 Q.sky=mk(QV,SKY,'res O F M sun day dusk glare');Q.star=mk(STV,STF,'res O F M sun day t');Q.moon=mk(MOV,MOF,'res m S tint seed dusk');Q.giant=mk(MOV.replace(/1\.05/g,'1.16'),JOF,'res m S t dusk');
 {const mw=(f,us)=>{const o=gl.createProgram();gl.attachShader(o,sh(gl.VERTEX_SHADER,WV));gl.attachShader(o,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(o,0,'a');gl.linkProgram(o);if(!gl.getProgramParameter(o,gl.LINK_STATUS))throw gl.getProgramInfoLog(o);const u={};us.split(' ').forEach(k=>u[k]=gl.getUniformLocation(o,k));return{o,u}};Q.water=mw(WF,'res V t front day run ends spr thin');Q.run=mw(RF,'res V t day seed pour mist from dark');wetB=gl.createBuffer()}
 // Samson's stars at their true places, then invented faint ones so that the rest of the sphere is not empty
 const d=[],put=(ra,de,w,c)=>d.push(Math.cos(de)*Math.cos(ra),Math.cos(de)*Math.sin(ra),Math.sin(de),...c,w),B=[[.66,.76,1],[.8,.86,1],[.95,.95,1],[1,.92,.78],[1,.80,.58],[1,.68,.44]];
 const warm={1537:5,1990:5,4842:4};(window.SAMSON||[]).forEach((L,k)=>L.forEach(([x,y])=>put(x/8192*Math.PI*2,y/512*22.5*Math.PI/180,[5.4,4.2,3.1,2.1][k]*(.92+rnd()*.16),B[k?rnd()*6|0:warm[x]??(rnd()*3|0)])));
 const G=[.55,-.35,.62],gl2=Math.hypot(...G);for(let i=0;i<11000;i++){const u=rnd()*2-1,a=rnd()*Math.PI*2,q=Math.sqrt(1-u*u),v=[q*Math.cos(a),q*Math.sin(a),u],g=(v[0]*G[0]+v[1]*G[1]+v[2]*G[2])/gl2;if(rnd()>.22+Math.exp(-g*g*14))continue;put(a,Math.asin(u),.55+Math.pow(rnd(),5)*(Math.abs(u)>.39?3.2:.8),B[rnd()*6|0])}
 starN=d.length/7;starB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,starB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW)};
const quad=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,quadB);gl.disableVertexAttribArray(1);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0)};
const start=()=>{try{gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});if(!gl)return;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o};
 const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw gl.getProgramInfoLog(pr);main=pr;extra(sh);gl.useProgram(pr);quadB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,tex);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 for(const k of['box','V','res','n','C','S','tint','glow','haze','mat','kdir','kcol','mdir','mcol','E','gold','gn','foot','cn','mth','wx','form'])U[k]=gl.getUniformLocation(pr,k);for(const k of['P','L','K','G','Gw','D'])U[k]=gl.getUniformLocation(pr,k+'[0]');
 gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);ok=true}catch(e){console.warn('Plain drawing in use',e);ok=false}};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});cv.addEventListener('webglcontextrestored',start);start();
const buf=new Float32Array(56),NO=[0,0,0,0];let W=1,Hh=1,view=[1,0,0],K=[[.6,-.68,.42],[1.75,1.32,.9],[0,-1,0],[0,0,0]];
// How much shadow there is. 0 is none, 1 is the light touch
let shade=1.6;const lit=()=>clampd(K[1][0]/1.3,.45,1); // Less of it at night, when there is no sun to cast any
const dropOf=(v,o)=>{const[x,y]=K[0],l=Math.hypot(x,y)||1,d=o.far||clampd(o.r*.24,2,15),X=-x/l*d,Y=-y/l*d;return[v.map(q=>({x:q.x+X,y:q.y+Y})),{c:{x:o.c.x+X,y:o.c.y+Y},r:clampd(o.r*.38,3,17),round:0,rough:0,seed:0,mat:9,glow:[0,0,0,Math.min(.9,(.62*o.drop*shade)*lit())]}]},clampd=(v,a,b)=>v<a?a:v>b?b:v;
return{get ok(){return ok},cv,tile,get shade(){return shade},set shade(v){shade=v},get lit(){return lit()},
 size(w,h){W=w;Hh=h;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}},
 // s holds O (horizon centre), F (scale), M (local to celestial), sun, day, dusk, glare (0 to 1, how much the sun floods the sky), t and the moons
 sky(s){if(!ok)return;gl.viewport(0,0,W,Hh);const use=k=>{const q=Q[k];gl.useProgram(q.o);gl.uniform2f(q.u.res,W,Hh);if(q.u.O){gl.uniform2fv(q.u.O,s.O);gl.uniform1f(q.u.F,s.F);gl.uniformMatrix3fv(q.u.M,false,s.M);gl.uniform3fv(q.u.sun,s.sun);gl.uniform1f(q.u.day,s.day)}if(q.u.dusk)gl.uniform1f(q.u.dusk,s.dusk);return q.u};
  quad();gl.disable(gl.BLEND);{const H2=halved(),u=use('sky');gl.uniform1f(u.glare,s.glare??1);if(H2.f){const a=H2.w/W,b=H2.h/Hh;gl.uniform2f(u.res,H2.w,H2.h);gl.uniform2f(u.O,s.O[0]*a,s.O[1]*b);gl.uniform1f(u.F,s.F*a);gl.bindFramebuffer(gl.FRAMEBUFFER,H2.f);gl.viewport(0,0,H2.w,H2.h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);use('lay')}gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.bindBuffer(gl.ARRAY_BUFFER,starB);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);const u=use('star');gl.uniform1f(u.t,s.t);gl.drawArrays(gl.POINTS,0,starN);
  quad();gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);for(const m of s.moons){const v=use('moon');gl.uniform3fv(v.m,m.at);gl.uniform3fv(v.S,m.S);gl.uniform3fv(v.tint,m.tint);gl.uniform1f(v.seed,m.seed);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}},
 giant(s){if(!ok)return;gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);quad();const{o,u}=Q.giant;gl.useProgram(o);gl.uniform2f(u.res,W,Hh);gl.uniform3fv(u.m,s.at);gl.uniform3fv(u.S,s.S);gl.uniform1f(u.t,s.t);gl.uniform1f(u.dusk,s.dusk);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)},
 key(a,b,c,d){K=window.Weather?Weather.key(a,b,c,d):[a,b,c,d]},get sun(){return K[0]},
 begin(v,ls){if(ok){gl.useProgram(main);quad();['kdir','kcol','mdir','mcol'].forEach((n,i)=>gl.uniform3fv(U[n],K[i]))}if(!ok)return;gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(U.res,W,Hh);gl.uniform4fv(U.wx,window.Weather?Weather.look:NO);const a=new Float32Array(32),b=new Float32Array(24);ls.slice(0,8).forEach((l,i)=>{a.set([l.x,l.y,l.z??40,l.r],i*4);b.set(l.c,i*3)});gl.uniform4fv(U.L,a);gl.uniform3fv(U.K,b);this.view(v)},
 // Water. wipe clears the sheet for it. Each mesh is a strip, four numbers to a corner
 wipe(v){view=v;gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)},
 wet(k,mesh,n,o){const{o:pr,u}=Q[k];gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,wetB);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.DYNAMIC_DRAW);gl.disableVertexAttribArray(1);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.uniform2f(u.res,W,Hh);gl.uniform3fv(u.V,view);for(const i in o){const v=o[i];typeof v==='number'?gl.uniform1f(u[i],v):v.length===2?gl.uniform2fv(u[i],v):gl.uniform4fv(u[i],v)}gl.drawArrays(gl.TRIANGLE_STRIP,0,n)},
 view(v){view=v;if(ok)gl.uniform3fv(U.V,v)},
 // verts is a list of {x,y}. Options are c (centre), a (angle), r (size), round, rough, seed, mat, tint, glow, haze
 stone(v,o){if(!ok)return;const dp=shade&&o.drop;if(dp&&!o.alone)this.stone(...dropOf(v,o));gl.uniform1f(U.form,dp?Math.min(.6,.28*shade*o.drop*lit()):0);let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const k=1-(o.round||0),n=Math.min(28,v.length),c=o.c;let ex=1,ey=1;const qa=Math.cos(o.a||0),qb=Math.sin(o.a||0);for(let i=0;i<n;i++){const dx=v[i].x-c.x,dy=v[i].y-c.y;ex=Math.max(ex,Math.abs(dx*qa+dy*qb));ey=Math.max(ey,Math.abs(dy*qa-dx*qb));const X=c.x+(v[i].x-c.x)*k,Y=c.y+(v[i].y-c.y)*k;buf[i*2]=X;buf[i*2+1]=Y;if(X<x0)x0=X;if(X>x1)x1=X;if(Y<y0)y0=Y;if(Y>y1)y1=Y}
  const R=(o.round||0)*o.r,m=R+(o.rough||0)*2+2+(o.mat===9?o.r:0);x0-=m;y0-=m;x1+=m;y1+=m;const[s,ox,oy]=view;if(x1*s+ox<0||x0*s+ox>W||y1*s+oy<0||y0*s+oy>Hh)return;
  x0=Math.max(x0,-ox/s);x1=Math.min(x1,(W-ox)/s);y0=Math.max(y0,-oy/s);y1=Math.min(y1,(Hh-oy)/s);
  gl.uniform4f(U.box,x0,y0,x1,y1);gl.uniform2fv(U.P,buf);gl.uniform1i(U.n,n);gl.uniform3f(U.C,c.x,c.y,o.a||0);gl.uniform2f(U.E,ex,ey);gl.uniform4f(U.S,R,o.r,o.seed||0,o.rough||0);gl.uniform3fv(U.tint,o.tint||[1,1,1]);gl.uniform4fv(U.glow,o.glow||NO);gl.uniform4fv(U.haze,o.haze||NO);gl.uniform1i(U.mat,o.mat||0);const ft=o.foot;gl.uniform2f(U.foot,ft?ft[0]:1e5,ft?ft[1]:1);if(o.mat===9)gl.blendFunc(gl.DST_ALPHA,gl.ONE_MINUS_SRC_ALPHA);const cq=o.crack;gl.uniform1i(U.cn,cq?cq.n:0);if(cq){gl.uniform4fv(U.D,cq.d);gl.uniform1f(U.mth,cq.mouth)}const sm=o.seam;gl.uniform1i(U.gn,sm?sm.n:0);if(sm){gl.uniform4fv(U.G,sm.g);gl.uniform2fv(U.Gw,sm.w);gl.uniform4fv(U.gold,sm.c)}gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(o.mat===9)gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}};
})();
