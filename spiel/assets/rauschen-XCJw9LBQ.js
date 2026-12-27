import{$ as e,A as t,At as n,C as r,Dt as i,F as a,G as o,I as s,M as c,Mt as l,O as u,P as d,Pt as f,Q as p,S as ee,W as m,b as h,bt as g,d as _,dt as te,gt as v,h as ne,jt as y,k as re,kt as b,lt as x,m as S,n as C,r as w,u as T,vt as E,w as D,xt as O,y as ie,yt as k}from"./three.module-ChPZbXs1.js";import{n as A,t as j}from"./stil-mOoO0V0i.js";var M=()=>new y,N={uZeit:{value:0},uBiege:{value:{x:0,y:0,z:0,w:1}},uLampe:{value:Array.from({length:5},M)},uLampeF:{value:Array.from({length:5},M)},uSchein:{value:new y(0,.8,-8)},uScheinR:{value:new y(0,-.06,1)},uScheinF:{value:M()},uUmg:{value:null},uUmgK:{value:1},uDunst:{value:new l(.0048,.005,.0064,.034)},uBlick:{value:1},uKarteK:{value:1},uSonne:{value:new y(-.1225,.8387,.5307).normalize()},uSonneF:{value:new y(1,.83,.6)},uTonS:{value:new y(1,1,1)},uTonH:{value:new y(1,1,1)},tSonne:{value:null},uWegS:{value:0}};function P(e,t={}){let n=new O;for(let t of[`glslVersion`,`vertexShader`,`fragmentShader`,`side`,`transparent`,`depthWrite`,`depthTest`,`blending`,`blendSrc`,`blendDst`])n[t]=e[t];return n.defines={...e.defines,TAG:``},n.uniforms={...e.uniforms,...t},n.name=e.name,n}var F=`uniform vec4 uBiege;
vec3 biege(vec3 w){ float d=max(0.,abs(w.z)+uBiege.z); d*=d; return vec3(w.x+uBiege.x*d, w.y+uBiege.y*d, w.z); }`;function I(){C.project_vertex.includes(`biege(`)||(C.common+=`\n#ifdef USE_BIEGE\n${F}\n#endif\n`,C.project_vertex=C.project_vertex.replace(`gl_Position = projectionMatrix * mvPosition;`,`#ifdef USE_BIEGE
  gl_Position = projectionMatrix * viewMatrix * vec4( biege( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz ), 1.0 );
#else
  gl_Position = projectionMatrix * mvPosition;
#endif`),w.standard.uniforms.uBiege=w.physical.uniforms.uBiege=N.uBiege)}var L=e=>((e.defines??(e.defines={})).USE_BIEGE=``,e.needsUpdate=!0,e),R=`precision highp float; ${F}`,z=`precision highp float; precision highp sampler2DArray;
${A}#ifdef BUNT
// painted: half way to the colour all around, fresher, and nothing sinks into black
vec3 mal(vec3 c,vec3 rund){ c=mix(rund,c,.52); float l=max(.004,dot(c,vec3(.3,.59,.11))); return max(vec3(0.),mix(vec3(l),c,1.5))*pow(l,-.26)*.66; }
vec3 farbe(sampler2DArray t,vec3 p){ return mal(texture(t,p,.8).rgb,textureLod(t,p,6.).rgb); }
#else
vec3 farbe(sampler2DArray t,vec3 p){ return texture(t,p).rgb; }
#endif
#define LAMPEN 5
uniform float uZeit,uUmgK,uKarteK; uniform vec3 uLampe[LAMPEN],uLampeF[LAMPEN],uSchein,uScheinR,uScheinF; uniform samplerCube uUmg; uniform vec4 uDunst;
vec3 hell(vec3 c){ c*=c; return .35*c/max(vec3(1.)-c,vec3(.012)); }
// the three tilts the light was baked for
vec3 gewicht(vec3 N,vec3 T,vec3 B,vec3 n){ const float a=.8164966,b=.4082483,c=.7071068,d=.5773503; vec3 l=vec3(dot(n,T),dot(n,B),dot(n,N));
  vec3 w=max(vec3(0.),vec3(a*l.x+d*l.z,-b*l.x+c*l.y+d*l.z,-b*l.x-c*l.y+d*l.z)); w*=w; return w/max(1e-4,w.x+w.y+w.z); }
float ggx(float nh,float r){ float a=r*r, d=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*d*d); }
#ifdef TAG
uniform vec3 uSonne,uSonneF,uTonS,uTonH; uniform sampler2D tSonne; uniform float uWegS;
float gSonne=1.; // how much of the sun reaches the place that is being drawn
float inSonne(vec3 e){ return smoothstep(.30,.62,dot(e,vec3(.3,.59,.11))); }
vec3 ton(vec3 e){ float s=inSonne(e); gSonne=s; return e*mix(uTonH*4.2,uTonS,s); }
/** the shadow of the houses, at any height: followed along the light down to the road */
float sonneAn(vec3 P){ vec2 q=P.xz-uSonne.xz*(P.y/uSonne.y); return inSonne(1.73*hell(textureLod(tSonne,vec2(fract((uWegS-q.y+1.)/25.),(clamp(q.x,-2.85,2.85)+3.)/6.),0.).rgb)); }
/** light on something that moves: the sun, and what the street around it throws back */
vec3 tagLicht(vec3 P,vec3 n){ gSonne=sonneAn(P); return textureLod(uUmg,n,5.).rgb*uUmgK*1.15+uSonneF*uTonS*(max(0.,dot(n,uSonne))*gSonne); }
vec3 glanz(vec3 P,vec3 n,vec3 v,float r,float f0){ float nl=dot(n,uSonne); if(nl<=0.||gSonne<=0.) return vec3(0.); vec3 h=normalize(uSonne+v); float nv=max(.05,dot(n,v)), rr=max(r,.17); return min(vec3(9.),uSonneF*uTonS*3.1416*gSonne*nl*ggx(max(0.,dot(n,h)),rr)*(f0+(1.-f0)*pow(1.-max(0.,dot(h,v)),5.))/(4.*mix(nv*nl,1.,.35+rr*.4))); }
vec3 schein(vec3 P,vec3 n){ return vec3(0.); }
#else
/** shine of the lamps and the headlight on something wet */
vec3 glanz(vec3 P,vec3 n,vec3 v,float r,float f0){ vec3 s=vec3(0.); float nv=max(.05,dot(n,v));
  for(int i=0;i<LAMPEN;i++){ vec3 l=uLampe[i]-P; float d2=dot(l,l); l*=inversesqrt(d2); float nl=dot(n,l); if(nl<=0.) continue; vec3 h=normalize(l+v); float rr=max(r,.05/(1.+sqrt(d2))+r);
    s+=uLampeF[i]/d2*nl*ggx(max(0.,dot(n,h)),rr)*(f0+(1.-f0)*pow(1.-max(0.,dot(h,v)),5.))/(4.*mix(nv*nl,1.,.35+r*.4)); }
  { vec3 l=uSchein-P; float d2=dot(l,l)+.02; l*=inversesqrt(d2); float nl=dot(n,l), k=smoothstep(.80,.985,dot(-l,uScheinR)); if(nl>0.&&k>0.){ vec3 h=normalize(l+v); s+=uScheinF*k/d2*nl*ggx(max(0.,dot(n,h)),max(r,.08))*(f0+(1.-f0)*pow(1.-max(0.,dot(h,v)),5.))/(4.*mix(nv*nl,1.,.35+r*.4)); } }
  return s; }
vec3 schein(vec3 P,vec3 n){ vec3 l=uSchein-P; float d2=dot(l,l)+.02; l*=inversesqrt(d2); return uScheinF*(smoothstep(.80,.985,dot(-l,uScheinR))*max(0.,dot(n,l))/d2)*.3183; }
#endif
vec3 umgebung(vec3 r,float rauh){ return textureLod(uUmg,r,rauh*5.5).rgb*uUmgK; }
vec3 dunst(vec3 c,float weit){ float t=weit*uDunst.w; t=exp(-t*t); return mix(uDunst.rgb,c,t); }
/** a normal picture without tangents */
vec3 relief(vec3 P,vec3 N,vec2 uv,vec2 t){ vec3 a=dFdx(P),b=dFdy(P); vec2 c=dFdx(uv),d=dFdy(uv); vec3 x=cross(b,N)*c.x+cross(N,a)*d.x, y=cross(b,N)*c.y+cross(N,a)*d.y; float k=inversesqrt(max(1e-12,max(dot(x,x),dot(y,y)))); return normalize(x*k*t.x+y*k*t.y+N*sqrt(max(.05,1.-dot(t,t)))); }`,B=[`klein`,`laster`,`ape`],V=12,ae=13,oe=[9309456,0xd6c497,936533,0xb57c0e,0xd9d8d0,789777],se=[.82,.62,.76],ce=`${R}
in vec4 daten; // occlusion, material, lamp uv
out vec3 vW,vN,vF,vO,vQ,vAuge,vD; flat out float vM;
void main(){ mat4 M=modelMatrix*instanceMatrix; vec4 w=M*vec4(position,1.); mat3 R=mat3(M);
  vW=w.xyz; vN=R*normal; vF=instanceColor; vO=position; vQ=normal; vD=daten.xzw; vM=floor(daten.y*255.+.5);
  vAuge=(cameraPosition-M[3].xyz)*R; // the eye, in the car's own coordinates
  gl_Position=projectionMatrix*viewMatrix*vec4(biege(w.xyz),1.); }`,H=`${z}
uniform sampler2D tTropfen,tRau; uniform vec3 uKopf,uLicht; uniform vec4 uLenk,uSitz;
in vec3 vW,vN,vF,vO,vQ,vAuge,vD; flat in float vM; out vec4 o;
const vec3 BASIS[17]=vec3[17](vec3(.5),vec3(.004),vec3(.60,.62,.66),vec3(.006,.006,.007),vec3(1.),vec3(1.),vec3(.004),vec3(.007,.007,.008),vec3(.62,.6,.54),
  vec3(.17,.083,.033),vec3(.80,.57,.015),vec3(.045,.13,.016),vec3(.42,.022,.008),vec3(.55,.19,.008),vec3(.12,.105,.062),vec3(.60,.50,.31),vec3(.21,.215,.22));
const float RAUH[17]=float[17](.07,.03,.09,.52,.1,.1,.12,.45,.25,.62,.34,.55,.22,.12,.72,.12,.38);
const vec3 WARM=vec3(1.,.82,.56);

#ifdef NAH
// a driver, two seat backs, a wheel and the dash behind the panes: nothing of it is geometry
float ei(vec3 o,vec3 d,vec3 m,vec3 r,out vec3 n){ vec3 a=(o-m)/r, b=d/r; float A=dot(b,b), B=dot(a,b), C=dot(a,a)-1., D=B*B-A*C; n=vec3(0.,0.,1.); if(D<0.) return 1e5; float t=(-B-sqrt(D))/A; if(t<0.) return 1e5; n=normalize((a+b*t)/r); return t; }
vec3 innen(vec3 o,vec3 d){
  // what shows through: the dark lining, and the street behind through the far panes
  vec3 e=o+d*.95, n; float band=smoothstep(.14,.08,abs(e.y-uKopf.y))*(.3+.7*smoothstep(.015,.06,abs(abs(e.x)-.34)));
  vec3 c=mix(vec3(.0014,.0014,.0018),vec3(.007,.009,.016),band); float T=1e4;
  if(d.y<-.02){ float t=(uLenk.y-.035-o.y)/d.y; if(t>0.){ vec3 p=o+d*t; if(p.z<uLenk.z+.3&&p.z>uKopf.z){ T=t; vec2 q=vec2(p.x-uLenk.x,(p.z-uLenk.z-.1)*.7); c=vec3(.0028,.0024,.0022)+vec3(.05,.026,.008)*exp(-dot(q,q)*140.); } } }
  if(abs(d.z)>.05){ float t=(uSitz.x-o.z)/d.z; if(t>0.&&t<T){ vec3 p=o+d*t; vec2 q=vec2(abs(abs(p.x)-uSitz.z)-uSitz.w+.07,p.y-uSitz.y+.07); float s=length(max(q,0.))+min(max(q.x,q.y),0.)-.07; if(s<0.){ T=t; c=vec3(.0028,.0016,.0012)+vec3(.005,.006,.010)*smoothstep(-.022,0.,s)*step(0.,q.y); } } }
  { float t=ei(o,d,uKopf,vec3(.082,.108,.092),n); if(t<T){ T=t; vec3 p=o+d*t-uKopf; vec3 haut=vec3(.30,.17,.11), haar=vec3(.02,.012,.007); float nase=smoothstep(.028,.0,length((p.xy-vec2(0.,-.018))*vec2(1.6,.8))), auge=smoothstep(.016,.006,length(vec2(abs(p.x)-.032,p.y-.008)))*step(0.,p.z);
      c=mix(haut*(1.+.35*nase),haar,max(smoothstep(.022,.04,p.y-.45*p.z+.022),auge*.7))*(.008+.034*max(0.,n.z*.35+n.y*.3+n.x*.55))+vec3(.045,.02,.005)*max(0.,-n.y)*.45+vec3(.010,.014,.028)*pow(1.-abs(dot(n,d)),2.); } }
  { float t=ei(o,d,uKopf+vec3(0.,-.27,-.03),vec3(.21,.19,.125),n); if(t<T){ T=t; c=vec3(.006,.0065,.009)*(.5+max(0.,n.y+n.z*.4))+vec3(.010,.013,.022)*pow(1.-abs(dot(n,d)),3.); } }
  { float t=ei(o,d,uKopf+vec3(0.,.068,.006),vec3(.098,.052,.112),n); if(t<T){ T=t; c=vec3(.010,.0085,.007)*(.4+max(0.,n.y+n.z*.3))+vec3(.010,.013,.022)*pow(1.-abs(dot(n,d)),3.); } }
  if(abs(d.z)>.05){ float t=(uLenk.z-o.z)/d.z; if(t>0.&&t<T){ vec3 p=o+d*t; float l=length((p.xy-uLenk.xy)*vec2(1.,1.15)), r=abs(l-uLenk.w), s=max(smoothstep(.019,.012,r),smoothstep(.014,.008,abs(p.y-uLenk.y))*step(l,uLenk.w)); c=mix(c,vec3(.0022,.002,.002)+vec3(.012,.012,.014)*smoothstep(.012,.0,abs(p.y-uLenk.y-uLenk.w*.8)),s); } }
  return c; }
#endif

void main(){
  int m=int(vM+.5); vec3 N=normalize(vN), v=cameraPosition-vW; float weit=length(v); v/=weit; if(!gl_FrontFacing) N=-N;
  vec3 blick=normalize(vAuge-vO);
  if(m==4){ // headlamp: very bright, a fluted glass when one is close
    vec2 p=vD.yz*2.-1.; float r=length(p), glas=1.;
#ifdef NAH
    glas=(.72+.28*smoothstep(-.5,.5,sin(p.x*24.)))*(1.-.35*smoothstep(.07,0.,abs(r-.56)))*(1.-.25*smoothstep(.78,1.,r));
#endif
    float vorn=max(0.,blick.z); vec3 schein_=WARM*(.6+pow(vorn,8.)*(9.*glas+8.*exp(-r*r*11.)));
#ifdef TAG
    schein_=vec3(.55,.55,.52)*glas+schein_*.22;
#endif
    o=vec4(dunst(schein_,weit*.4),1.); return; }
  if(m==5){ vec2 p=vD.yz*2.-1.; o=vec4(dunst(vec3(1.,.022,.008)*(.22+2.6*pow(max(0.,-blick.z),3.)),weit*.5),1.); return; }
  vec3 c=m==0?vF:BASIS[m], n=N; float r=RAUH[m], ao=vD.x, dreck=smoothstep(.72,.22,vO.y), korn=.5;
#if defined(NAH)
  vec3 a=abs(vQ); vec2 tu=a.y>max(a.x,a.z)?vO.xz:a.x>a.z?vO.zy:vO.xy;
  korn=texture(tRau,tu*.9).g; dreck*=.4+1.2*korn;
  // rain standing on everything smooth, only where one can see it
#ifndef TAG
  if(weit<6.&&m!=3&&m!=8){ vec3 tr=texture(tTropfen,tu*2.3).rgb; float nass=smoothstep(.15,.6,tr.b)*smoothstep(6.,3.,weit);
    vec3 quer=a.x>max(a.y,a.z)?vec3(0.,0.,1.):vec3(1.,0.,0.), hoch=a.y>max(a.x,a.z)?vec3(0.,0.,1.):vec3(0.,1.,0.);
    n=normalize(n+(quer*(tr.r*2.-1.)+hoch*(tr.g*2.-1.))*nass*.6); r=mix(r,.02,nass); }
#endif
#endif
  if(m==0||m==15){ c=mix(c,vec3(.020,.016,.011),dreck*.42); r=mix(r,.4,dreck*.5); }
  // the sky between the roofs, the street around, the lamps
#ifdef TAG
  vec3 E=tagLicht(vW,n);
#else
  vec3 E=mix(vec3(.011,.009,.008),vec3(.040,.052,.090),n.y*.5+.5)*uKarteK+textureLod(uUmg,n,5.).rgb*uUmgK+schein(vW,n);
  for(int i=0;i<LAMPEN;i++){ vec3 l=uLampe[i]-vW; float d2=dot(l,l)+.3; E+=uLampeF[i]*(max(0.,dot(n,l)*inversesqrt(d2))/d2*.3183); }
#endif
  E*=ao;
  // its own headlamps spill onto what sits around them
  vec3 h=vec3(abs(vO.x),vO.yz)-uLicht; E+=WARM*(.3*exp(-dot(h,h)*75.));
  float nv=clamp(dot(n,v),0.,1.), f=pow(1.-nv,5.); vec3 R=reflect(-v,n);
  // nothing below the car reflects the sky
  float tief=mix(.35,1.,smoothstep(-.35,.15,R.y))*(.25+.75*ao);
  vec3 spiegel=umgebung(R,r)*tief, L;
  if(m==2||m==16){ // chrome and bare steel
    L=c*(spiegel*(m==2?1.25:.6)+glanz(vW,n,v,max(r,.09),.85)*.7+E*(m==2?.22:.5)+vec3(.012,.017,.032)*smoothstep(0.,.8,R.y)*ao); }
  else if(m==1){
    vec3 drin=vec3(.0022,.0026,.0034);
#ifdef NAH
    drin=innen(vO,-blick);
#endif
    float F=.045+.955*f; L=drin*(1.-F)+(spiegel+vec3(.006,.009,.018)*smoothstep(.1,.9,R.y))*F*1.25+glanz(vW,n,v,.07,.045)
      // a soft slanting sheen, as on any curved pane at night
      +vec3(.004,.0055,.010)*smoothstep(.35,0.,abs(fract((vO.x+vO.y*1.7+vO.z*.6)*1.3)-.5))*(.3+.7*nv); }
  else {
    float F=.045+.955*f, glatt=1.-smoothstep(.15,.6,r);
    L=c*E+spiegel*F*(.15+.85*glatt)*1.25+glanz(vW,n,v,clamp(r,.1,1.),.045)*glatt*ao;
    // the lacquer picks up the cold of the sky on every upward curve
    if(m==0||m==15) L+=vec3(.010,.015,.030)*smoothstep(.0,.9,R.y)*(.25+2.2*f)*ao+c*spiegel*.35;
    if(m==14) L*=.8+.4*korn;
    if(m==13) L+=vec3(.20,.060,.004);
    if(m==8) L+=c*.07*pow(max(0.,abs(blick.z)),4.); // the letters throw light back
  }
  o=vec4(dunst(L,weit),1.); }`,le=`${z}
in vec3 vW,vN,vF,vO,vAuge,vD; flat in float vM; out vec4 o;
void main(){ int m=int(vM+.5); vec3 N=normalize(vN); float weit=distance(cameraPosition,vW), vorn=normalize(vAuge-vO).z;
  if(m==4){ o=vec4(dunst(vec3(1.,.82,.56)*(1.+17.*pow(max(0.,vorn),4.)),weit*.4),1.); return; }
  if(m==5){ o=vec4(dunst(vec3(1.,.022,.008)*(.2+2.2*pow(max(0.,-vorn),3.)),weit*.5),1.); return; }
  vec3 c=m==0?vF:m==1?vec3(.02,.024,.034):m==2?vec3(.3):m==3||m==7?vec3(.008):m==9?vec3(.17,.08,.033):m==10?vec3(.8,.57,.015):m==11?vec3(.045,.13,.016):m==12?vec3(.42,.022,.008):m==14?vec3(.12,.105,.062):vec3(.45,.38,.24);
  o=vec4(dunst(c*(vec3(.03,.036,.056)*(1.+max(0.,N.y))+schein(vW,N))*vD.x,weit),1.); }`,ue=`${R} out vec2 vP; out vec3 vF; out float vK, vWeit;
void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=position.xz; vF=instanceColor; vK=length(instanceMatrix[1].xyz); vWeit=distance(cameraPosition,w.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(biege(w.xyz),1.); }`,de=`precision highp float; uniform vec4 uDunst; in vec2 vP; in vec3 vF; in float vK, vWeit; out vec4 o;
void main(){ vec2 q=abs(vP)-vec2(.46,.66); float d=length(max(q,0.))+min(max(q.x,q.y),0.), a=(1.-smoothstep(-.3,.38,d))*vK;
  vec2 v=vec2((abs(vP.x)-vF.z)/.15,(vP.y-vF.x)/.085), h=vec2((abs(vP.x)-.57)/.15,(vP.y-vF.y)/.085); a=max(a,.93*max(exp(-dot(v,v)*1.5),exp(-dot(h,h)*1.5)));
  float t=vWeit*uDunst.w; o=vec4(0.,0.,0.,a*exp(-t*t)); }`;function fe(e,t,n){let r=new _,i=new Int16Array(e,t+n.pos,n.v*3),o=new Float32Array(n.v*3);for(let e=0;e<o.length;e++)o[e]=i[e]*n.scale;return r.setAttribute(`position`,new T(o,3)),r.setAttribute(`normal`,new s(new a(new Int8Array(e,t+n.nor,n.v*4),4),3,0,!0)),r.setAttribute(`daten`,new T(new Uint8Array(e,t+n.dat,n.v*4),4,!0)),r.setIndex(new T(new Uint16Array(e,t+n.idx,n.i),1)),r}async function U(e,{rau:t,tropfen:n}={}){let i=await fetch(`./rom/autos.bin`);if(!i.ok)throw Error(`autos.bin: ${i.status}`);let a=await i.arrayBuffer(),o=new DataView(a).getUint32(0,!0),s=JSON.parse(new TextDecoder().decode(new Uint8Array(a,4,o))),f=4+o,m={};for(let[e,t]of Object.entries(s.mesh))m[e]=fe(a,f,t);let h=null;n||(h=new ie(new Uint8Array([128,128,0,255]),1,1),h.needsUpdate=!0);let g=e=>({value:e}),_={tTropfen:g(n??h),tRau:g(t)},b=(e,t,n)=>{let r=(t==null?void 0:t.kopf)??[0,-9,0],i=(t==null?void 0:t.lenk)??[0,-9,0,0],a=(t==null?void 0:t.sitz)??[0,-9,0,.1],o=t==null?void 0:t.lampe,s=o?new y(t.mass[0]*.32,o[1],o[2]-.03):new y(0,-99,0);return new O({glslVersion:u,vertexShader:ce,fragmentShader:e,defines:n,side:2,uniforms:{...N,..._,uKopf:g(new y(...r)),uLenk:g(new l(...i)),uSitz:g(new l(...a)),uLicht:g(s)}})},x=b(le,null,{}),S=new re,C=[];S.name=`autos`;let w=(e,t,n,r)=>{let i=new d(t,n,r);return i.name=e,i.instanceMatrix.setUsage(ee),i.instanceColor=new c(new Float32Array(r*3),3).setUsage(ee),i.frustumCulled=!1,i.count=0,i.visible=!1,i.userData={voll:n,fein:t},S.add(i),C.push(i),i},T=B.map(e=>s.auto[e]),E=B.map((e,t)=>w(`${e}-nah`,m[`${e}_nah`],b(H,T[t],{NAH:``}),V)),D=B.map((e,t)=>w(`${e}-fern`,m[`${e}_fern`],b(H,T[t],{}),V)),k=w(`rad-nah`,m.rad_nah,b(H,null,{NAH:``}),48),A=w(`rad-fern`,m.rad_fern,b(H,null,{}),48),j=w(`autos-schatten`,new te(2,2).rotateX(-Math.PI/2),new O({glslVersion:u,vertexShader:ue,fragmentShader:de,uniforms:{uBiege:N.uBiege,uDunst:N.uDunst},transparent:!0,depthWrite:!1}),V);j.renderOrder=-1,e.add(S);let M=oe.map(e=>new ne(e)),P=new p,F=new r(0,0,0,`YXZ`),I=new y,L=new y,R=new v,z=new v,U=new v,W=new v,G=new y(1,0,0),K=new y(0,1,0);W.setFromAxisAngle(K,Math.PI);let q=null,J=!1;function Y(e,t){P.makeRotationFromEuler(F.set(e.wippe||0,e.dreh||0,0)),I.set(0,-t.achse,0).applyMatrix4(P),P.setPosition(e.x+I.x,t.achse+I.y,e.z+I.z)}let X=(e,t)=>{let n=e.count++;if(P.toArray(e.instanceMatrix.array,n*16),t){let r=e.instanceColor.array;r[n*3]=t.r,r[n*3+1]=t.g,r[n*3+2]=t.b}},pe=new ne;return{group:S,meshes:C,setze(e,t){q=e;for(let e=0;e<C.length;e++)C[e].count=0;for(let n=0;n<t&&n<V;n++){let t=e[n],r=B.indexOf(t.typ);if(r<0)continue;let i=T[r],a=Math.abs(t.z)<ae;Y(t,i),X(a?E[r]:D[r],M[(t.farbe|0)%M.length]),R.setFromAxisAngle(K,t.dreh||0),z.setFromAxisAngle(G,(t.roll||0)/i.rad);for(let e=0;e<i.raeder.length;e++){let n=i.raeder[e];U.multiplyQuaternions(R,z),n[0]<0&&U.multiply(W),I.set(n[0],n[1],n[2]).applyQuaternion(R),I.x+=t.x,I.z+=t.z,P.compose(I,U,L.setScalar(i.rad)),X(a?k:A)}let o=i.mass[0]*.75,s=i.mass[2]*.625;P.compose(I.set(t.x,.006,t.z),R,L.set(o,se[r],s)),X(j,pe.setRGB(i.raeder[0][2]/s,i.raeder[i.raeder.length-1][2]/s,Math.abs(i.raeder[0][0])/o))}for(let e=0;e<C.length;e++){let t=C[e];t.visible=t.count>0&&!(J&&t===j),t.instanceMatrix.needsUpdate=t.instanceColor.needsUpdate=!0}},lampen(e,t=new y){let n=q[e],r=T[B.indexOf(n.typ)];return Y(n,r),t.set(r.lampe[0],r.lampe[1],r.lampe[2]).applyMatrix4(P)},stoff(e){J=e===`einfach`;for(let e=0;e<C.length;e++){let t=C[e];t===j?t.visible=!J&&t.count>0:t.material=J?x:t.userData.voll}for(let e=0;e<E.length;e++)E[e].geometry=J?D[e].userData.fein:E[e].userData.fein;k.geometry=J?A.userData.fein:k.userData.fein},get triangles(){return C.reduce((e,t)=>e+(t.visible?t.count*t.geometry.index.count/3:0),0)},masse:Object.fromEntries(B.map((e,t)=>[e,T[t].mass])),einfach:x}}var W=(e=null)=>({value:e}),G=()=>W(new n),K=(e,t,n={})=>new O({glslVersion:u,depthTest:!1,depthWrite:!1,defines:n,uniforms:t,vertexShader:`out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:`precision highp float; in vec2 v; out vec4 o;\n${e}`}),q=(e,n,r={})=>new f(e,n,{type:t,minFilter:m,magFilter:m,depthBuffer:!1,...r}),J=`uniform sampler2D tZ,tRau; uniform mat4 uInv; uniform vec3 uAuge,uL[LAMPEN],uLF[LAMPEN],uS,uSR,uSF; uniform float uZeit,uWeg,uStreu,uKegel;
float hg(float c,float g){ return (1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.25; }
void main(){ vec4 p=uInv*vec4(v*2.-1.,texture(tZ,v).r*2.-1.,1.); vec3 d=p.xyz/p.w-uAuge; float T=length(d); d/=T; T=min(T,45.); vec3 s=vec3(0.);
  for(int i=0;i<LAMPEN;i++){ vec3 q=uAuge-uL[i]; float b=dot(q,d), h=max(.07,sqrt(max(0.,dot(q,q)-b*b))); s+=uLF[i]*(atan((T+b)/h)-atan(b/h))/h*.09; }
  vec3 q=uAuge-uS; float b=dot(q,d); vec3 n=q-d*b; float h=max(.035,length(n)), A=atan(b/h), B=atan((T+b)/h), a=0.;
  for(int i=0;i<14;i++){ float t=h*tan(mix(A,B,(float(i)+.5)/14.)); vec3 r=n+d*t, P=uS+r; float c=dot(normalize(r+1e-5),uSR); vec2 w=vec2(P.x*.5+P.z*.21-uWeg*.21,P.y*.42+uZeit*.05); a+=smoothstep(.72,.99,c)*(.35+1.3*texture(tRau,w).g)*hg(dot(normalize(r),-d),.55); }
  s=s*uStreu+uSF*a*uKegel/14.*(B-A)/h; o=vec4(max(s,0.),1.); }`,Y=`uniform sampler2D tA,tZ,tN; uniform float near_,far_,uF,uA; uniform vec2 px;
void main(){ vec3 c=vec3(0.); float w=0., k=0.;
  for(int i=0;i<4;i++){ vec2 p=v+px*(vec2(i&1,i>>1)-.5); vec3 q=clamp(texture(tA,p).rgb,vec3(0.),vec3(40.)); float z=2.*near_*far_/(far_+near_-(texture(tZ,p).r*2.-1.)*(far_-near_)), g=1./(1.+max(q.r,max(q.g,q.b)));
    c+=q*g; w+=g; k+=clamp((z-uF)/z*uA,0.,1.); }
  o=vec4(c/w+texture(tN,v).rgb,k*.25); }`,X=`uniform sampler2D tC; uniform vec2 px; uniform float R;
// each look is as wide as the gap to the next (softer levels), or small lights fall apart into dots
void main(){ vec4 m=textureLod(tC,v,0.); vec4 s=vec4(m.rgb,1.); float L=clamp(log2(max(1.,R*m.a*3.6/sqrt(float(TAPS)))),0.,3.6);
  for(int i=1;i<TAPS;i++){ float r=sqrt(float(i)/float(TAPS)), a=float(i)*2.39996; vec4 q=textureLod(tC,v+vec2(cos(a),sin(a))*r*R*px,L); float l=r*R, w=smoothstep(l-1.5,l+1.5,(q.a>m.a?min(q.a,m.a+.12):q.a)*R)*(1.+.3*min(6.,max(q.r,max(q.g,q.b)))); s+=vec4(q.rgb*w,w); }
  o=vec4(s.rgb/s.a,m.a); }`,pe=`uniform sampler2D tA; uniform vec2 px; uniform float s;
void main(){ vec3 c=texture(tA,v).rgb*4.; for(int i=0;i<4;i++) c+=texture(tA,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb; c/=8.; if(s>0.){ c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(s,s*4.,l); } o=vec4(c,1.); }`,me=`uniform sampler2D tA,tB; uniform vec2 px;
void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=texture(tA,v+vec2(cos(a),sin(a))*px*(i%2==0?1.4:1.)).rgb; } o=vec4(texture(tB,v).rgb+c/8.*.9,1.); }`,Z=`uniform sampler2D tA,tB,tG,tN,tZ,tW; uniform mat4 uInv,uVor; uniform vec4 uRuhig; uniform float ex,kn,sm,vg,zt,uWisch,uScharf; uniform vec3 wb; uniform vec4 uBlende; uniform sampler2D tRau;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 agx(vec3 c){
  const mat3 A=mat3(.856627153315983,.137318972929847,.11189821299995,.0951212405381588,.761241990602591,.0767994186031903,.0482516061458583,.101439036467562,.811302368396859);
  const mat3 S=mat3(.6274,.0691,.0164,.3293,.9195,.0880,.0433,.0113,.8956);
  c=S*c; c=A*c; c=clamp((log2(max(c,1e-10))+12.47393)/(4.026069+12.47393),0.,1.); vec3 x2=c*c,x4=x2*x2;
  return 15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232; }
vec3 agi(vec3 c){
  const mat3 A=mat3(1.1271005818144368,-.1413297634984383,-.14132976349843826,-.11060664309660323,1.157823702216272,-.11060664309660294,-.016493938717834573,-.016493938717834257,1.2519364065950405);
  const mat3 S=mat3(1.6605,-.1246,-.0182,-.5876,1.1329,-.1006,-.0728,-.0083,1.1187);
  c=A*c; c=pow(max(c,0.),vec3(2.2)); return S*c; }
#if defined(TAG)||defined(KLAR)
vec3 bild(vec2 p){ return texture(tA,p).rgb; }
#else
vec3 bild(vec2 p){ vec4 b=texture(tB,p); return max(vec3(0.),mix(texture(tA,p).rgb,b.rgb-texture(tN,p).rgb,smoothstep(.05,.22,b.a))); }
#endif
// drawn smaller than it is shown: the edges back, without rings round the lamps
vec3 klar(vec2 p){ vec3 c=bild(p); if(uScharf<=0.) return c; vec2 e=1./vec2(textureSize(tA,0)); vec3 m=vec3(0.); for(int i=0;i<4;i++){ vec3 q=texture(tA,p+e*(vec2(i&1,i>>1)*2.-1.)*.75).rgb; m+=q/(1.+max(q.r,max(q.g,q.b))); } float k=1.+max(c.r,max(c.g,c.b)); vec3 s=c/k; s+=clamp(s-m*.25,-.06,.06)*uScharf*(1.-smoothstep(.05,.22,texture(tB,p).a)); s=clamp(s,0.,.985); return s/max(.015,1.-max(s.r,max(s.g,s.b))); }
void main(){ vec2 d=v-.5; float r2=dot(d,d); vec3 c;
#if WISCH > 0
  // where this point was a moment ago — the hamster runs along with the camera and stays sharp
  float z=texture(tZ,v).r; vec4 p=uInv*vec4(v*2.-1.,z*2.-1.,1.); p/=p.w; float ruhe=smoothstep(1.,1.5,length((p.xyz-uRuhig.xyz)*vec3(1.,1.,.55))/uRuhig.w); vec4 q=uVor*vec4(p.xyz,1.); vec2 w=(q.xy/q.w*.5+.5-v)*uWisch*ruhe; float l=length(w); w*=min(1.,.05/max(l,1e-5));
  if(l*float(textureSize(tA,0).y)<1.) c=klar(v); else { float j=h(gl_FragCoord.xy+zt)-.5; c=vec3(0.); for(int i=0;i<WISCH;i++) c+=min(bild(v+w*((float(i)+.5+j)/float(WISCH)-.5)),vec3(30.)); c/=float(WISCH); }
#else
  c=klar(v);
#endif
#ifndef TAG
  c+=texture(tN,v).rgb+texture(tW,v).rgb;
#endif
  vec3 g=texture(tG,v).rgb; c=c*(1.-sm*.3)+g*sm*.42; c*=wb; c*=1.-vg*smoothstep(.12,.62,r2*1.1)*.5;
  // water right on the lens, and the dark one falls into
  if(uBlende.w>.002){ vec2 q=vec2(d.x*.6,d.y); vec2 s2=vec2(q.x*2.2+.4*q.y*q.x,q.y*.55); float a=texture(tRau,s2+vec2(0.,zt*1.5)).r*.5+texture(tRau,s2*2.7+vec2(.3,zt*2.3)).g*.3+texture(tRau,s2*6.+vec2(.6,zt*3.4)).b*.2, f=smoothstep(1.02-uBlende.w*1.05,1.22-uBlende.w*.95,a+.18*r2+.12); vec3 w2=mix(vec3(.012,.020,.026),vec3(.16,.185,.20),smoothstep(.34,.70,a)); c=mix(c,w2*(1.25-r2),f); }
  { float a=length((v-uBlende.xy)*vec2(float(textureSize(tA,0).x)/float(textureSize(tA,0).y),1.)), z2=(1.-uBlende.z)*1.3; if(uBlende.z>.001) c*=1.-smoothstep(z2-.3,z2,a); }
  c*=ex; c=agx(c); c=mix(c,c*c*(3.-2.*c),.34); c=agi(c); c=clamp(c,0.,1.);
#ifdef TAG
${j?`  const float SATT=1.52;`:`  const float SATT=1.34;`}
#else
${j?`  const float SATT=1.26;`:`  const float SATT=1.08;`}
#endif
  float l2=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l2),c,SATT),0.); c=mix(c,c*vec3(.86,1.,1.24),(1.-smoothstep(.0,.16,l2))*.8); c+=vec3(.0006,.0012,.0026)*(1.-smoothstep(0.,.06,l2)); c*=mix(vec3(1.),vec3(1.03,.98,.91),smoothstep(.25,.95,l2));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(gl_FragCoord.xy+fract(zt)*917.)-.5)*kn*(1.15-l2); o=vec4(c,1.); }`,Q=(e,t,n=1)=>e.uniforms.px.value.set(n/t.width,n/t.height),he=class{constructor(t,n,{wisch:r=6,taps:i=22,tag:a=!1}={}){this.r=t,this.samples=4,this.focus=j?11:4.5,this.aperture=j?.6:.85,this.exposure=5,this.wisch=1,this.scatter=.006,this.beam=.012,this.key=``,this.down=[],this.up=[],this.mesh=new e(new te(2,2)),this.mesh.frustumCulled=!1,this.scene=new g,this.scene.add(this.mesh),this.cam=new x(-1,1,1,-1,0,1);let o=()=>new y,s=()=>W(Array.from({length:5},o));this.mN=K(J,{tZ:W(),tRau:W(n),uInv:W(new p),uAuge:W(o()),uL:s(),uLF:s(),uS:W(o()),uSR:W(o()),uSF:W(o()),uZeit:W(0),uWeg:W(0),uStreu:W(0),uKegel:W(0)},{LAMPEN:5}),this.mCoc=K(Y,{tA:W(),tZ:W(),tN:W(),near_:W(0),far_:W(0),uF:W(0),uA:W(0),px:G()}),this.mBokeh=K(X,{tC:W(),px:G(),R:W(10)},{TAPS:i}),this.mDown=K(pe,{tA:W(),px:G(),s:W(0)}),this.mUp=K(me,{tA:W(),tB:W(),px:G()}),this.mFilm=K(Z,{tA:W(),tB:W(),tG:W(),tN:W(),tZ:W(),tW:W(),uInv:W(new p),uVor:W(new p),uRuhig:W(new l(0,.06,0,.16)),uWisch:W(0),ex:W(1),kn:W(.04),sm:W(.2),vg:W(1),zt:W(0),uScharf:W(0),uBlende:W(new l(.5,.4,0,0)),tRau:W(n),wb:W(new y(.95,1,1.1))},{WISCH:r}),this.m=new p,this.tag=a,this.sparsam=!1;let c=e=>K(Z.replace(`*(1.-smoothstep(.05,.22,texture(tB,p).a))`,``),this.mFilm.uniforms,{WISCH:0,[e]:``});this.mTag=c(`TAG`),this.mKlar=c(`KLAR`)}resize(e,t,n,r=n){var i;let a=Math.round(e*n),s=Math.round(t*n),c=`${a}x${s}x${this.samples}`,l=`${e}x${t}x${r}`;if(l!==this.canvas&&(this.canvas=l,this.r.setPixelRatio(r),this.r.setSize(e,t,!1)),this.mFilm.uniforms.uScharf.value=n<r*.98?1.1:0,c===this.key)return;this.key=c,this.h=s,(i=this.a)==null||(i=i.depthTexture)==null||i.dispose();for(let e of[this.a,this.w,this.b,this.c,this.n,...this.down,...this.up])e==null||e.dispose();this.a=q(a,s,{depthBuffer:!0,depthTexture:new h(a,s,b),samples:this.samples});let u=a>>1,d=s>>1;this.tag||(this.w=q(a,s),this.c=q(u,d,{generateMipmaps:!0,minFilter:o}),this.b=q(u,d),this.n=q(Math.max(2,a>>2),Math.max(2,s>>2))),this.down=[],this.up=[];for(let e=0,t=u>>1,n=d>>1;e<5;e++,t=Math.max(2,t>>1),n=Math.max(2,n>>1))this.down.push(q(t,n)),this.up.push(q(t,n))}compile(){let{r:t,tag:n}=this,r=[],i=(n,i)=>{let a=new g;for(let t of n)a.add(new e(this.mesh.geometry,t));t.setRenderTarget(i),r.push(t.compileAsync(a,this.cam))};return i(n?[this.mDown,this.mUp]:[this.mN,this.mCoc,this.mBokeh],this.down[0]),i(n?[this.mTag]:[this.mFilm,this.mKlar],null),r}_draw(e,t){this.mesh.material=e,this.r.setRenderTarget(t),this.r.render(this.scene,this.cam)}render(e,t,{time:n,way:r,step:i,lamps:a,rain:o,drops:s}){let{r:c}=this;if(c.toneMapping=0,c.setRenderTarget(this.a),c.render(e,t),this.tag)return this.schein(this.a),this.letzter(this.mTag,n);s.tZ.value=this.a.depthTexture,c.setRenderTarget(this.w),c.render(o,t);let l=this.m.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),u=this.mFilm.uniforms;u.uVor.value.copy(l).multiply(new p().makeTranslation(0,0,-i)),l.invert(),u.uInv.value.copy(l);let d=this.mN.uniforms;d.uInv.value.copy(l),d.uAuge.value.setFromMatrixPosition(t.matrixWorld),d.tZ.value=this.a.depthTexture,a.at.forEach((e,t)=>(d.uL.value[t].copy(e),d.uLF.value[t].copy(a.f[t]))),d.uS.value.copy(a.s),d.uSR.value.copy(a.sr),d.uSF.value.copy(a.sf),d.uZeit.value=n,d.uWeg.value=r,d.uStreu.value=this.scatter,d.uKegel.value=this.beam,this._draw(this.mN,this.n),d=this.mCoc.uniforms,d.tA.value=this.a.texture,d.tZ.value=this.a.depthTexture,d.tN.value=this.n.texture,d.near_.value=t.near,d.far_.value=t.far,d.uF.value=this.focus,d.uA.value=this.aperture,Q(this.mCoc,this.a),this._draw(this.mCoc,this.c),this.sparsam||(d=this.mBokeh.uniforms,d.tC.value=this.c.texture,d.R.value=this.h*.0062,Q(this.mBokeh,this.c),this._draw(this.mBokeh,this.b)),this.schein(this.c),u.tB.value=this.b.texture,u.tN.value=this.n.texture,u.tZ.value=this.a.depthTexture,u.tW.value=this.w.texture,u.uWisch.value=this.wisch,this.letzter(this.sparsam?this.mKlar:this.mFilm,n)}schein(e){this.down.forEach((t,n)=>{this.mDown.uniforms.tA.value=e.texture,this.mDown.uniforms.s.value=n?0:.35,Q(this.mDown,e),this._draw(this.mDown,t),e=t});let t=this.down[4];for(let e=3;e>=0;e--)this.mUp.uniforms.tA.value=t.texture,this.mUp.uniforms.tB.value=this.down[e].texture,Q(this.mUp,t,1.2),this._draw(this.mUp,this.up[e]),t=this.up[e];this.glow=t}letzter(e,t){let n=e.uniforms;n.tA.value=this.a.texture,n.tG.value=this.glow.texture,n.ex.value=this.exposure,n.zt.value=t,n.kn.value=this.tag?.012:.04,n.vg.value=this.tag?.35:1,this._draw(e,null)}},ge=`./rom/`,$=async e=>{let t=await fetch(ge+e);if(!t.ok)throw Error(`${e}: ${t.status}`);return t},_e=async e=>createImageBitmap(await(await $(e)).blob(),{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`}),ve={Uint8Array,Int8Array,Uint16Array,Uint32Array,Float32Array};async function ye(e=`gasse.bin.gz`){let t=await $(e),n=new Uint8Array(await t.arrayBuffer()),r=n[0]===31&&n[1]===139?await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer():n.buffer,i=new DataView(r).getUint32(0,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(r,4,i))),o=4+i;for(let e of Object.values(a.parts)){for(let[t,n]of Object.entries(e))e[t]=new ve[n.t](r,o+n.at,n.n);let t=e.position,n=new Float32Array(t.length);for(let e=0;e<t.length;e++)n[e]=a.lo[e%3]+t[e]/65535*(a.hi[e%3]-a.lo[e%3]);e.position=n}return a}async function be(e,t=`tag.bin.gz`){let n=new Uint8Array(await(await $(t)).arrayBuffer()),r=n[0]===31&&n[1]===139?new Uint8Array(await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer()):n,i=0;for(let t of[`wand`,`laub`,`requisit`]){let n=e[t].position.length/3*4;e[t].lichtTag=r.subarray(i,i+=n)}if(i!==r.length)throw Error(`${t}: passt nicht zur Straße`)}async function xe(e,t,n,r,i){let a=await Promise.all(Array.from({length:n},(e,n)=>_e(`${t}/${String(n).padStart(2,`0`)}${r}.webp`))),o=e.getContext(),s=o.createTexture(),c=o.TEXTURE_2D_ARRAY,l=o.getExtension(`EXT_texture_filter_anisotropic`);e.state.activeTexture(o.TEXTURE0),e.state.bindTexture(c,s),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.pixelStorei(o.UNPACK_COLORSPACE_CONVERSION_WEBGL,o.NONE),o.texStorage3D(c,Math.log2(i)+1,r===`c`?o.SRGB8_ALPHA8:o.RGBA8,i,i,n),a.forEach((e,t)=>{o.texSubImage3D(c,0,0,0,t,i,i,1,o.RGBA,o.UNSIGNED_BYTE,e),e.close()}),o.generateMipmap(c),o.texParameteri(c,o.TEXTURE_MIN_FILTER,o.LINEAR_MIPMAP_LINEAR),o.texParameteri(c,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(c,o.TEXTURE_WRAP_S,o.REPEAT),o.texParameteri(c,o.TEXTURE_WRAP_T,o.REPEAT),l&&o.texParameterf(c,l.TEXTURE_MAX_ANISOTROPY_EXT,4);let u=new D(s);return u.isDataArrayTexture=!0,u}async function Se(e,{color:t=!1,repeat:n=!1,aniso:r=1,mip:a=!0}={}){let s=new i(await _e(e));return s.colorSpace=t?k:``,s.wrapS=s.wrapT=n?E:S,s.flipY=!1,s.generateMipmaps=a,a&&(s.minFilter=o),s.anisotropy=r,s.needsUpdate=!0,s}function Ce(e=256){let t=7,n=()=>(t=t*16807%0x7fffffff)/0x7fffffff,r=new Uint8Array(e*e*4),i=t=>{let r=Float32Array.from({length:t*t},n),i=e=>e*e*(3-2*e);return(n,a)=>{let o=n/e*t,s=a/e*t,c=Math.floor(o),l=Math.floor(s),u=i(o-c),d=i(s-l),f=(e,n)=>r[(n+t)%t*t+(e+t)%t];return(f(c,l)*(1-u)+f(c+1,l)*u)*(1-d)+(f(c,l+1)*(1-u)+f(c+1,l+1)*u)*d}},a=(e,t)=>{let n=Array.from({length:t},(t,n)=>i(e<<n));return(e,r)=>n.reduce((t,n,i)=>t+n(e,r)*.5**(i+1),0)/(1-.5**t)},s=a(4,6),c=a(11,5),l=a(64,3),u=Array.from({length:90},()=>[n()*e,n()*e]);for(let t=0;t<e;t++)for(let n=0;n<e;n++){let i=(t*e+n)*4,a=1e9;for(let r of u){let i=Math.abs(r[0]-n),o=Math.abs(r[1]-t);a=Math.min(a,Math.min(i,e-i)**2+Math.min(o,e-o)**2)}r[i]=255*s(n,t),r[i+1]=255*c(n,t),r[i+2]=255*l(n,t),r[i+3]=Math.min(255,Math.sqrt(a)*11)}let d=new ie(r,e,e);return d.wrapS=d.wrapT=E,d.magFilter=m,d.minFilter=o,d.generateMipmaps=!0,d.anisotropy=4,d.needsUpdate=!0,d}export{ye as a,F as c,P as d,I as f,be as i,z as l,N as m,Se as n,he as o,L as p,xe as r,U as s,Ce as t,R as u};