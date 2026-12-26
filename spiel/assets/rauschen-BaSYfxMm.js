import{At as e,C as t,D as n,Et as r,F as i,N as a,Nt as o,O as s,Ot as c,P as l,Q as u,S as d,U as f,W as p,Z as m,_t as h,b as g,bt as _,ct as v,d as ee,h as y,ht as b,j as te,jt as x,k as S,kt as C,m as w,n as T,r as E,u as D,ut as O,vt as k,w as A,y as j,yt as M}from"./three.module-CQLbn0Ui.js";var N=()=>new e,P={uZeit:{value:0},uBiege:{value:{x:0,y:0,z:0,w:1}},uLampe:{value:Array.from({length:5},N)},uLampeF:{value:Array.from({length:5},N)},uSchein:{value:new e(0,.8,-8)},uScheinR:{value:new e(0,-.06,1)},uScheinF:{value:N()},uUmg:{value:null},uUmgK:{value:1},uDunst:{value:new x(.0048,.005,.0064,.034)},uBlick:{value:1},uKarteK:{value:1}},F=`uniform vec4 uBiege;
vec3 biege(vec3 w){ float d=max(0.,abs(w.z)+uBiege.z); d*=d; return vec3(w.x+uBiege.x*d, w.y+uBiege.y*d, w.z); }`;function I(){T.project_vertex.includes(`biege(`)||(T.common+=`\n#ifdef USE_BIEGE\n${F}\n#endif\n`,T.project_vertex=T.project_vertex.replace(`gl_Position = projectionMatrix * mvPosition;`,`#ifdef USE_BIEGE
  gl_Position = projectionMatrix * viewMatrix * vec4( biege( ( modelMatrix * vec4( transformed, 1.0 ) ).xyz ), 1.0 );
#else
  gl_Position = projectionMatrix * mvPosition;
#endif`),E.standard.uniforms.uBiege=E.physical.uniforms.uBiege=P.uBiege)}var L=e=>((e.defines??(e.defines={})).USE_BIEGE=``,e.needsUpdate=!0,e),R=`precision highp float; ${F}`,z=`precision highp float; precision highp sampler2DArray;
#define LAMPEN 5
uniform float uZeit,uUmgK,uKarteK; uniform vec3 uLampe[LAMPEN],uLampeF[LAMPEN],uSchein,uScheinR,uScheinF; uniform samplerCube uUmg; uniform vec4 uDunst;
vec3 hell(vec3 c){ c*=c; return .35*c/max(vec3(1.)-c,vec3(.012)); }
// the three tilts the light was baked for
vec3 gewicht(vec3 N,vec3 T,vec3 B,vec3 n){ const float a=.8164966,b=.4082483,c=.7071068,d=.5773503; vec3 l=vec3(dot(n,T),dot(n,B),dot(n,N));
  vec3 w=max(vec3(0.),vec3(a*l.x+d*l.z,-b*l.x+c*l.y+d*l.z,-b*l.x-c*l.y+d*l.z)); w*=w; return w/max(1e-4,w.x+w.y+w.z); }
float ggx(float nh,float r){ float a=r*r, d=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*d*d); }
/** shine of the lamps and the headlight on something wet */
vec3 glanz(vec3 P,vec3 n,vec3 v,float r,float f0){ vec3 s=vec3(0.); float nv=max(.05,dot(n,v));
  for(int i=0;i<LAMPEN;i++){ vec3 l=uLampe[i]-P; float d2=dot(l,l); l*=inversesqrt(d2); float nl=dot(n,l); if(nl<=0.) continue; vec3 h=normalize(l+v); float rr=max(r,.05/(1.+sqrt(d2))+r);
    s+=uLampeF[i]/d2*nl*ggx(max(0.,dot(n,h)),rr)*(f0+(1.-f0)*pow(1.-max(0.,dot(h,v)),5.))/(4.*mix(nv*nl,1.,.35+r*.4)); }
  { vec3 l=uSchein-P; float d2=dot(l,l)+.02; l*=inversesqrt(d2); float nl=dot(n,l), k=smoothstep(.80,.985,dot(-l,uScheinR)); if(nl>0.&&k>0.){ vec3 h=normalize(l+v); s+=uScheinF*k/d2*nl*ggx(max(0.,dot(n,h)),max(r,.08))*(f0+(1.-f0)*pow(1.-max(0.,dot(h,v)),5.))/(4.*mix(nv*nl,1.,.35+r*.4)); } }
  return s; }
vec3 schein(vec3 P,vec3 n){ vec3 l=uSchein-P; float d2=dot(l,l)+.02; l*=inversesqrt(d2); return uScheinF*(smoothstep(.80,.985,dot(-l,uScheinR))*max(0.,dot(n,l))/d2)*.3183; }
vec3 umgebung(vec3 r,float rauh){ return textureLod(uUmg,r,rauh*5.5).rgb*uUmgK; }
vec3 dunst(vec3 c,float weit){ float t=weit*uDunst.w; t=exp(-t*t); return mix(uDunst.rgb,c,t); }
/** a normal picture without tangents */
vec3 relief(vec3 P,vec3 N,vec2 uv,vec2 t){ vec3 a=dFdx(P),b=dFdy(P); vec2 c=dFdx(uv),d=dFdy(uv); vec3 x=cross(b,N)*c.x+cross(N,a)*d.x, y=cross(b,N)*c.y+cross(N,a)*d.y; float k=inversesqrt(max(1e-12,max(dot(x,x),dot(y,y)))); return normalize(x*k*t.x+y*k*t.y+N*sqrt(max(.05,1.-dot(t,t)))); }`,B=[`klein`,`laster`,`ape`],V=12,ne=13,re=[9309456,0xd6c497,936533,0xb57c0e,0xd9d8d0,789777],ie=[.82,.62,.76],ae=`${R}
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
    float vorn=max(0.,blick.z); o=vec4(dunst(WARM*(.6+pow(vorn,8.)*(9.*glas+8.*exp(-r*r*11.))),weit*.4),1.); return; }
  if(m==5){ vec2 p=vD.yz*2.-1.; o=vec4(dunst(vec3(1.,.022,.008)*(.22+2.6*pow(max(0.,-blick.z),3.)),weit*.5),1.); return; }
  vec3 c=m==0?vF:BASIS[m], n=N; float r=RAUH[m], ao=vD.x, dreck=smoothstep(.72,.22,vO.y), korn=.5;
#ifdef NAH
  vec3 a=abs(vQ); vec2 tu=a.y>max(a.x,a.z)?vO.xz:a.x>a.z?vO.zy:vO.xy;
  korn=texture(tRau,tu*.9).g; dreck*=.4+1.2*korn;
  // rain standing on everything smooth, only where one can see it
  if(weit<6.&&m!=3&&m!=8){ vec3 tr=texture(tTropfen,tu*2.3).rgb; float nass=smoothstep(.15,.6,tr.b)*smoothstep(6.,3.,weit);
    vec3 quer=a.x>max(a.y,a.z)?vec3(0.,0.,1.):vec3(1.,0.,0.), hoch=a.y>max(a.x,a.z)?vec3(0.,0.,1.):vec3(0.,1.,0.);
    n=normalize(n+(quer*(tr.r*2.-1.)+hoch*(tr.g*2.-1.))*nass*.6); r=mix(r,.02,nass); }
#endif
  if(m==0||m==15){ c=mix(c,vec3(.020,.016,.011),dreck*.42); r=mix(r,.4,dreck*.5); }
  // the sky between the roofs, the street around, the lamps
  vec3 E=mix(vec3(.011,.009,.008),vec3(.040,.052,.090),n.y*.5+.5)*uKarteK+textureLod(uUmg,n,5.).rgb*uUmgK+schein(vW,n);
  for(int i=0;i<LAMPEN;i++){ vec3 l=uLampe[i]-vW; float d2=dot(l,l)+.3; E+=uLampeF[i]*(max(0.,dot(n,l)*inversesqrt(d2))/d2*.3183); }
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
  o=vec4(dunst(L,weit),1.); }`,oe=`${z}
in vec3 vW,vN,vF,vO,vAuge,vD; flat in float vM; out vec4 o;
void main(){ int m=int(vM+.5); vec3 N=normalize(vN); float weit=distance(cameraPosition,vW), vorn=normalize(vAuge-vO).z;
  if(m==4){ o=vec4(dunst(vec3(1.,.82,.56)*(1.+17.*pow(max(0.,vorn),4.)),weit*.4),1.); return; }
  if(m==5){ o=vec4(dunst(vec3(1.,.022,.008)*(.2+2.2*pow(max(0.,-vorn),3.)),weit*.5),1.); return; }
  vec3 c=m==0?vF:m==1?vec3(.02,.024,.034):m==2?vec3(.3):m==3||m==7?vec3(.008):m==9?vec3(.17,.08,.033):m==10?vec3(.8,.57,.015):m==11?vec3(.045,.13,.016):m==12?vec3(.42,.022,.008):m==14?vec3(.12,.105,.062):vec3(.45,.38,.24);
  o=vec4(dunst(c*(vec3(.03,.036,.056)*(1.+max(0.,N.y))+schein(vW,N))*vD.x,weit),1.); }`,se=`${R} out vec2 vP; out vec3 vF; out float vK, vWeit;
void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=position.xz; vF=instanceColor; vK=length(instanceMatrix[1].xyz); vWeit=distance(cameraPosition,w.xyz);
  gl_Position=projectionMatrix*viewMatrix*vec4(biege(w.xyz),1.); }`,ce=`precision highp float; uniform vec4 uDunst; in vec2 vP; in vec3 vF; in float vK, vWeit; out vec4 o;
void main(){ vec2 q=abs(vP)-vec2(.46,.66); float d=length(max(q,0.))+min(max(q.x,q.y),0.), a=(1.-smoothstep(-.3,.38,d))*vK;
  vec2 v=vec2((abs(vP.x)-vF.z)/.15,(vP.y-vF.x)/.085), h=vec2((abs(vP.x)-.57)/.15,(vP.y-vF.y)/.085); a=max(a,.93*max(exp(-dot(v,v)*1.5),exp(-dot(h,h)*1.5)));
  float t=vWeit*uDunst.w; o=vec4(0.,0.,0.,a*exp(-t*t)); }`;function le(e,t,n){let r=new ee,a=new Int16Array(e,t+n.pos,n.v*3),o=new Float32Array(n.v*3);for(let e=0;e<o.length;e++)o[e]=a[e]*n.scale;return r.setAttribute(`position`,new D(o,3)),r.setAttribute(`normal`,new i(new l(new Int8Array(e,t+n.nor,n.v*4),4),3,0,!0)),r.setAttribute(`daten`,new D(new Uint8Array(e,t+n.dat,n.v*4),4,!0)),r.setIndex(new D(new Uint16Array(e,t+n.idx,n.i),1)),r}async function U(r,{rau:i,tropfen:o}={}){let c=await fetch(`./rom/autos.bin`);if(!c.ok)throw Error(`autos.bin: ${c.status}`);let l=await c.arrayBuffer(),u=new DataView(l).getUint32(0,!0),f=JSON.parse(new TextDecoder().decode(new Uint8Array(l,4,u))),p=4+u,h={};for(let[e,t]of Object.entries(f.mesh))h[e]=le(l,p,t);let g=null;o||(g=new j(new Uint8Array([128,128,0,255]),1,1),g.needsUpdate=!0);let v=e=>({value:e}),ee={tTropfen:v(o??g),tRau:v(i)},S=(t,r,i)=>{let a=(r==null?void 0:r.kopf)??[0,-9,0],o=(r==null?void 0:r.lenk)??[0,-9,0,0],s=(r==null?void 0:r.sitz)??[0,-9,0,.1],c=r==null?void 0:r.lampe,l=c?new e(r.mass[0]*.32,c[1],c[2]-.03):new e(0,-99,0);return new _({glslVersion:n,vertexShader:ae,fragmentShader:t,defines:i,side:2,uniforms:{...P,...ee,uKopf:v(new e(...a)),uLenk:v(new x(...o)),uSitz:v(new x(...s)),uLicht:v(l)}})},C=S(oe,null,{}),w=new s,T=[];w.name=`autos`;let E=(e,t,n,r)=>{let i=new a(t,n,r);return i.name=e,i.instanceMatrix.setUsage(d),i.instanceColor=new te(new Float32Array(r*3),3).setUsage(d),i.frustumCulled=!1,i.count=0,i.visible=!1,i.userData={voll:n,fein:t},w.add(i),T.push(i),i},D=B.map(e=>f.auto[e]),k=B.map((e,t)=>E(`${e}-nah`,h[`${e}_nah`],S(H,D[t],{NAH:``}),V)),A=B.map((e,t)=>E(`${e}-fern`,h[`${e}_fern`],S(H,D[t],{}),V)),M=E(`rad-nah`,h.rad_nah,S(H,null,{NAH:``}),48),N=E(`rad-fern`,h.rad_fern,S(H,null,{}),48),F=E(`autos-schatten`,new O(2,2).rotateX(-Math.PI/2),new _({glslVersion:n,vertexShader:se,fragmentShader:ce,uniforms:{uBiege:P.uBiege,uDunst:P.uDunst},transparent:!0,depthWrite:!1}),V);F.renderOrder=-1,r.add(w);let I=re.map(e=>new y(e)),L=new m,R=new t(0,0,0,`YXZ`),z=new e,U=new e,W=new b,G=new b,K=new b,q=new b,J=new e(1,0,0),Y=new e(0,1,0);q.setFromAxisAngle(Y,Math.PI);let X=null,Z=!1;function Q(e,t){L.makeRotationFromEuler(R.set(e.wippe||0,e.dreh||0,0)),z.set(0,-t.achse,0).applyMatrix4(L),L.setPosition(e.x+z.x,t.achse+z.y,e.z+z.z)}let $=(e,t)=>{let n=e.count++;if(L.toArray(e.instanceMatrix.array,n*16),t){let r=e.instanceColor.array;r[n*3]=t.r,r[n*3+1]=t.g,r[n*3+2]=t.b}},ue=new y;return{group:w,meshes:T,setze(e,t){X=e;for(let e=0;e<T.length;e++)T[e].count=0;for(let n=0;n<t&&n<V;n++){let t=e[n],r=B.indexOf(t.typ);if(r<0)continue;let i=D[r],a=Math.abs(t.z)<ne;Q(t,i),$(a?k[r]:A[r],I[(t.farbe|0)%I.length]),W.setFromAxisAngle(Y,t.dreh||0),G.setFromAxisAngle(J,(t.roll||0)/i.rad);for(let e=0;e<i.raeder.length;e++){let n=i.raeder[e];K.multiplyQuaternions(W,G),n[0]<0&&K.multiply(q),z.set(n[0],n[1],n[2]).applyQuaternion(W),z.x+=t.x,z.z+=t.z,L.compose(z,K,U.setScalar(i.rad)),$(a?M:N)}let o=i.mass[0]*.75,s=i.mass[2]*.625;L.compose(z.set(t.x,.006,t.z),W,U.set(o,ie[r],s)),$(F,ue.setRGB(i.raeder[0][2]/s,i.raeder[i.raeder.length-1][2]/s,Math.abs(i.raeder[0][0])/o))}for(let e=0;e<T.length;e++){let t=T[e];t.visible=t.count>0&&!(Z&&t===F),t.instanceMatrix.needsUpdate=t.instanceColor.needsUpdate=!0}},lampen(t,n=new e){let r=X[t],i=D[B.indexOf(r.typ)];return Q(r,i),n.set(i.lampe[0],i.lampe[1],i.lampe[2]).applyMatrix4(L)},stoff(e){Z=e===`einfach`;for(let e=0;e<T.length;e++){let t=T[e];t===F?t.visible=!Z&&t.count>0:t.material=Z?C:t.userData.voll}for(let e=0;e<k.length;e++)k[e].geometry=Z?A[e].userData.fein:k[e].userData.fein;M.geometry=Z?N.userData.fein:M.userData.fein},get triangles(){return T.reduce((e,t)=>e+(t.visible?t.count*t.geometry.index.count/3:0),0)},masse:Object.fromEntries(B.map((e,t)=>[e,D[t].mass])),einfach:C}}var W=(e=null)=>({value:e}),G=()=>W(new C),K=(e,t,r={})=>new _({glslVersion:n,depthTest:!1,depthWrite:!1,defines:r,uniforms:t,vertexShader:`out vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:`precision highp float; in vec2 v; out vec4 o;\n${e}`}),q=(e,t,n={})=>new o(e,t,{type:S,minFilter:f,magFilter:f,depthBuffer:!1,...n}),J=`uniform sampler2D tZ,tRau; uniform mat4 uInv; uniform vec3 uAuge,uL[LAMPEN],uLF[LAMPEN],uS,uSR,uSF; uniform float uZeit,uWeg,uStreu,uKegel;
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
  o=vec4(s.rgb/s.a,m.a); }`,Z=`uniform sampler2D tA; uniform vec2 px; uniform float s;
void main(){ vec3 c=texture(tA,v).rgb*4.; for(int i=0;i<4;i++) c+=texture(tA,v+px*(vec2(i&1,i>>1)*2.-1.)).rgb; c/=8.; if(s>0.){ c=min(c,vec3(30.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(s,s*4.,l); } o=vec4(c,1.); }`,Q=`uniform sampler2D tA,tB; uniform vec2 px;
void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7854; c+=texture(tA,v+vec2(cos(a),sin(a))*px*(i%2==0?1.4:1.)).rgb; } o=vec4(texture(tB,v).rgb+c/8.*.9,1.); }`,$=`uniform sampler2D tA,tB,tG,tN,tZ,tW; uniform mat4 uInv,uVor; uniform vec4 uRuhig; uniform float ex,kn,sm,vg,zt,uWisch,uScharf; uniform vec3 wb; uniform vec4 uBlende; uniform sampler2D tRau;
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
vec3 bild(vec2 p){ vec4 b=texture(tB,p); return max(vec3(0.),mix(texture(tA,p).rgb,b.rgb-texture(tN,p).rgb,smoothstep(.05,.22,b.a))); }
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
  c+=texture(tN,v).rgb+texture(tW,v).rgb;
  vec3 g=texture(tG,v).rgb; c=c*(1.-sm*.3)+g*sm*.42; c*=wb; c*=1.-vg*smoothstep(.12,.62,r2*1.1)*.5;
  // water right on the lens, and the dark one falls into
  if(uBlende.w>.002){ vec2 q=vec2(d.x*.6,d.y); vec2 s2=vec2(q.x*2.2+.4*q.y*q.x,q.y*.55); float a=texture(tRau,s2+vec2(0.,zt*1.5)).r*.5+texture(tRau,s2*2.7+vec2(.3,zt*2.3)).g*.3+texture(tRau,s2*6.+vec2(.6,zt*3.4)).b*.2, f=smoothstep(1.02-uBlende.w*1.05,1.22-uBlende.w*.95,a+.18*r2+.12); vec3 w2=mix(vec3(.012,.020,.026),vec3(.16,.185,.20),smoothstep(.34,.70,a)); c=mix(c,w2*(1.25-r2),f); }
  { float a=length((v-uBlende.xy)*vec2(float(textureSize(tA,0).x)/float(textureSize(tA,0).y),1.)), z2=(1.-uBlende.z)*1.3; if(uBlende.z>.001) c*=1.-smoothstep(z2-.3,z2,a); }
  c*=ex; c=agx(c); c=mix(c,c*c*(3.-2.*c),.34); c=agi(c); c=clamp(c,0.,1.);
  float l2=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l2),c,1.08),0.); c=mix(c,c*vec3(.86,1.,1.24),(1.-smoothstep(.0,.16,l2))*.8); c+=vec3(.0006,.0012,.0026)*(1.-smoothstep(0.,.06,l2)); c*=mix(vec3(1.),vec3(1.03,.98,.91),smoothstep(.25,.95,l2));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); c+=(h(gl_FragCoord.xy+fract(zt)*917.)-.5)*kn*(1.15-l2); o=vec4(c,1.); }`,ue=class{constructor(t,n,{wisch:r=6,taps:i=22}={}){this.r=t,this.samples=4,this.focus=4.5,this.aperture=.85,this.exposure=5,this.wisch=1,this.scatter=.006,this.beam=.012,this.key=``,this.down=[],this.up=[],this.mesh=new u(new O(2,2)),this.mesh.frustumCulled=!1,this.scene=new M,this.scene.add(this.mesh),this.cam=new v(-1,1,1,-1,0,1);let a=()=>new e,o=()=>W(Array.from({length:5},a));this.mN=K(J,{tZ:W(),tRau:W(n),uInv:W(new m),uAuge:W(a()),uL:o(),uLF:o(),uS:W(a()),uSR:W(a()),uSF:W(a()),uZeit:W(0),uWeg:W(0),uStreu:W(0),uKegel:W(0)},{LAMPEN:5}),this.mCoc=K(Y,{tA:W(),tZ:W(),tN:W(),near_:W(0),far_:W(0),uF:W(0),uA:W(0),px:G()}),this.mBokeh=K(X,{tC:W(),px:G(),R:W(10)},{TAPS:i}),this.mDown=K(Z,{tA:W(),px:G(),s:W(0)}),this.mUp=K(Q,{tA:W(),tB:W(),px:G()}),this.mFilm=K($,{tA:W(),tB:W(),tG:W(),tN:W(),tZ:W(),tW:W(),uInv:W(new m),uVor:W(new m),uRuhig:W(new x(0,.06,0,.16)),uWisch:W(0),ex:W(1),kn:W(.04),sm:W(.2),vg:W(1),zt:W(0),uScharf:W(0),uBlende:W(new x(.5,.4,0,0)),tRau:W(n),wb:W(new e(.95,1,1.1))},{WISCH:r}),this.m=new m}resize(e,t,n,r=n){var i;let a=Math.round(e*n),o=Math.round(t*n),s=`${a}x${o}x${this.samples}`,l=`${e}x${t}x${r}`;if(l!==this.canvas&&(this.canvas=l,this.r.setPixelRatio(r),this.r.setSize(e,t,!1)),this.mFilm.uniforms.uScharf.value=n<r*.98?1.1:0,s===this.key)return;this.key=s,this.h=o,(i=this.a)==null||(i=i.depthTexture)==null||i.dispose();for(let e of[this.a,this.w,this.b,this.c,this.n,...this.down,...this.up])e==null||e.dispose();this.a=q(a,o,{depthBuffer:!0,depthTexture:new g(a,o,c),samples:this.samples}),this.w=q(a,o);let u=a>>1,d=o>>1;this.c=q(u,d,{generateMipmaps:!0,minFilter:p}),this.b=q(u,d),this.n=q(Math.max(2,a>>2),Math.max(2,o>>2)),this.down=[],this.up=[];for(let e=0,t=u>>1,n=d>>1;e<5;e++,t=Math.max(2,t>>1),n=Math.max(2,n>>1))this.down.push(q(t,n)),this.up.push(q(t,n))}compile(){let{r:e}=this,t=[],n=(n,r)=>{let i=new M;for(let e of n)i.add(new u(this.mesh.geometry,e));e.setRenderTarget(r),t.push(e.compileAsync(i,this.cam))};return n([this.mN,this.mCoc,this.mBokeh,this.mDown,this.mUp],this.n),n([this.mFilm],null),t}_draw(e,t){this.mesh.material=e,this.r.setRenderTarget(t),this.r.render(this.scene,this.cam)}render(e,t,{time:n,way:r,step:i,lamps:a,rain:o,drops:s}){let{r:c}=this,l=(e,t,n=1)=>e.uniforms.px.value.set(n/t.width,n/t.height);c.toneMapping=0,c.setRenderTarget(this.a),c.render(e,t),s.tZ.value=this.a.depthTexture,c.setRenderTarget(this.w),c.render(o,t);let u=this.m.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),d=this.mFilm.uniforms;d.uVor.value.copy(u).multiply(new m().makeTranslation(0,0,-i)),u.invert(),d.uInv.value.copy(u);let f=this.mN.uniforms;f.uInv.value.copy(u),f.uAuge.value.setFromMatrixPosition(t.matrixWorld),f.tZ.value=this.a.depthTexture,a.at.forEach((e,t)=>(f.uL.value[t].copy(e),f.uLF.value[t].copy(a.f[t]))),f.uS.value.copy(a.s),f.uSR.value.copy(a.sr),f.uSF.value.copy(a.sf),f.uZeit.value=n,f.uWeg.value=r,f.uStreu.value=this.scatter,f.uKegel.value=this.beam,this._draw(this.mN,this.n),f=this.mCoc.uniforms,f.tA.value=this.a.texture,f.tZ.value=this.a.depthTexture,f.tN.value=this.n.texture,f.near_.value=t.near,f.far_.value=t.far,f.uF.value=this.focus,f.uA.value=this.aperture,l(this.mCoc,this.a),this._draw(this.mCoc,this.c),f=this.mBokeh.uniforms,f.tC.value=this.c.texture,f.R.value=this.h*.0062,l(this.mBokeh,this.c),this._draw(this.mBokeh,this.b);let p=this.c;this.down.forEach((e,t)=>{this.mDown.uniforms.tA.value=p.texture,this.mDown.uniforms.s.value=t?0:.35,l(this.mDown,p),this._draw(this.mDown,e),p=e});let h=this.down[4];for(let e=3;e>=0;e--)this.mUp.uniforms.tA.value=h.texture,this.mUp.uniforms.tB.value=this.down[e].texture,l(this.mUp,h,1.2),this._draw(this.mUp,this.up[e]),h=this.up[e];d.tA.value=this.a.texture,d.tB.value=this.b.texture,d.tN.value=this.n.texture,d.tZ.value=this.a.depthTexture,d.tG.value=h.texture,d.tW.value=this.w.texture,d.ex.value=this.exposure,d.zt.value=n,d.uWisch.value=this.wisch,this._draw(this.mFilm,null)}},de=`./rom/`,fe=async e=>{let t=await fetch(de+e);if(!t.ok)throw Error(`${e}: ${t.status}`);return t},pe=async e=>createImageBitmap(await(await fe(e)).blob(),{imageOrientation:`flipY`,premultiplyAlpha:`none`,colorSpaceConversion:`none`}),me={Uint8Array,Int8Array,Uint16Array,Uint32Array,Float32Array};async function he(e=`gasse.bin.gz`){let t=await fe(e),n=new Uint8Array(await t.arrayBuffer()),r=n[0]===31&&n[1]===139?await new Response(new Blob([n]).stream().pipeThrough(new DecompressionStream(`gzip`))).arrayBuffer():n.buffer,i=new DataView(r).getUint32(0,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(r,4,i))),o=4+i;for(let e of Object.values(a.parts)){for(let[t,n]of Object.entries(e))e[t]=new me[n.t](r,o+n.at,n.n);let t=e.position,n=new Float32Array(t.length);for(let e=0;e<t.length;e++)n[e]=a.lo[e%3]+t[e]/65535*(a.hi[e%3]-a.lo[e%3]);e.position=n}return a}async function ge(e,t,n,r,i){let a=await Promise.all(Array.from({length:n},(e,n)=>pe(`${t}/${String(n).padStart(2,`0`)}${r}.webp`))),o=e.getContext(),s=o.createTexture(),c=o.TEXTURE_2D_ARRAY,l=o.getExtension(`EXT_texture_filter_anisotropic`);e.state.activeTexture(o.TEXTURE0),e.state.bindTexture(c,s),o.pixelStorei(o.UNPACK_FLIP_Y_WEBGL,!1),o.pixelStorei(o.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),o.pixelStorei(o.UNPACK_COLORSPACE_CONVERSION_WEBGL,o.NONE),o.texStorage3D(c,Math.log2(i)+1,r===`c`?o.SRGB8_ALPHA8:o.RGBA8,i,i,n),a.forEach((e,t)=>{o.texSubImage3D(c,0,0,0,t,i,i,1,o.RGBA,o.UNSIGNED_BYTE,e),e.close()}),o.generateMipmap(c),o.texParameteri(c,o.TEXTURE_MIN_FILTER,o.LINEAR_MIPMAP_LINEAR),o.texParameteri(c,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(c,o.TEXTURE_WRAP_S,o.REPEAT),o.texParameteri(c,o.TEXTURE_WRAP_T,o.REPEAT),l&&o.texParameterf(c,l.TEXTURE_MAX_ANISOTROPY_EXT,4);let u=new A(s);return u.isDataArrayTexture=!0,u}async function _e(e,{color:t=!1,repeat:n=!1,aniso:i=1,mip:a=!0}={}){let o=new r(await pe(e));return o.colorSpace=t?k:``,o.wrapS=o.wrapT=n?h:w,o.flipY=!1,o.generateMipmaps=a,a&&(o.minFilter=p),o.anisotropy=i,o.needsUpdate=!0,o}function ve(e=256){let t=7,n=()=>(t=t*16807%0x7fffffff)/0x7fffffff,r=new Uint8Array(e*e*4),i=t=>{let r=Float32Array.from({length:t*t},n),i=e=>e*e*(3-2*e);return(n,a)=>{let o=n/e*t,s=a/e*t,c=Math.floor(o),l=Math.floor(s),u=i(o-c),d=i(s-l),f=(e,n)=>r[(n+t)%t*t+(e+t)%t];return(f(c,l)*(1-u)+f(c+1,l)*u)*(1-d)+(f(c,l+1)*(1-u)+f(c+1,l+1)*u)*d}},a=(e,t)=>{let n=Array.from({length:t},(t,n)=>i(e<<n));return(e,r)=>n.reduce((t,n,i)=>t+n(e,r)*.5**(i+1),0)/(1-.5**t)},o=a(4,6),s=a(11,5),c=a(64,3),l=Array.from({length:90},()=>[n()*e,n()*e]);for(let t=0;t<e;t++)for(let n=0;n<e;n++){let i=(t*e+n)*4,a=1e9;for(let r of l){let i=Math.abs(r[0]-n),o=Math.abs(r[1]-t);a=Math.min(a,Math.min(i,e-i)**2+Math.min(o,e-o)**2)}r[i]=255*o(n,t),r[i+1]=255*s(n,t),r[i+2]=255*c(n,t),r[i+3]=Math.min(255,Math.sqrt(a)*11)}let u=new j(r,e,e);return u.wrapS=u.wrapT=h,u.magFilter=f,u.minFilter=p,u.generateMipmaps=!0,u.anisotropy=4,u.needsUpdate=!0,u}export{ue as a,z as c,L as d,P as f,he as i,R as l,_e as n,U as o,ge as r,F as s,ve as t,I as u};