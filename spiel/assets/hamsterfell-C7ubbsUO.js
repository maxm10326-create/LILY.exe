import{G as e,N as t,W as n,Z as r,d as i,it as a,jt as o,nt as s,ot as c,u as l,vt as u,wt as d,y as f}from"./three.module-ChPZbXs1.js";var{clamp:p,lerp:m,smoothstep:h}=r,g=e=>[16,8,0].map(t=>((e>>t&255)/255)**2.2),_=(e,t,n)=>{let r=p(n,0,1);return[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r]},v=([e,t,n],r)=>[e*r,t,n],y=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]};function b(e=7){let t=e;return()=>(t=t*16807%0x7fffffff)/0x7fffffff}var x=(e,t,n)=>{let r=Math.sin(e*127.1+t*311.7+n*74.7)*43758.5453;return r-Math.floor(r)};function S(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=h(e-r,0,1),s=h(t-i,0,1),c=h(n-a,0,1),l=(e,t,n)=>x(r+e,i+t,a+n);return m(m(m(l(0,0,0),l(1,0,0),o),m(l(0,1,0),l(1,1,0),o),s),m(m(l(0,0,1),l(1,0,1),o),m(l(0,1,1),l(1,1,1),o),s),c)}var C=(e,t,n)=>({bone:n,d(n,r,i){let a=(n-e[0])/t[0],o=(r-e[1])/t[1],s=(i-e[2])/t[2],c=Math.sqrt(a*a+o*o+s*s),l=a/t[0],u=o/t[1],d=s/t[2],f=Math.sqrt(l*l+u*u+d*d);return f<1e-9?-Math.min(t[0],t[1],t[2]):c*(c-1)/f},min:[e[0]-t[0],e[1]-t[1],e[2]-t[2]],max:[e[0]+t[0],e[1]+t[1],e[2]+t[2]]}),w=(e,t,n,r,i)=>{let a=t[0]-e[0],o=t[1]-e[1],s=t[2]-e[2],c=a*a+o*o+s*s;return{bone:i,d(t,i,l){let u=((t-e[0])*a+(i-e[1])*o+(l-e[2])*s)/c;u=u<0?0:u>1?1:u;let d=t-e[0]-a*u,f=i-e[1]-o*u,p=l-e[2]-s*u;return Math.sqrt(d*d+f*f+p*p)-(n+(r-n)*u)},min:[0,1,2].map(i=>Math.min(e[i]-n,t[i]-r)),max:[0,1,2].map(i=>Math.max(e[i]+n,t[i]+r))}},T=(e,t)=>(n,r,i)=>{let a=9;for(let o=0;o<e.length;o++){let s=e[o].d(n,r,i),c=.5+.5*(s-a)/t;c=c<0?0:c>1?1:c,a=s+(a-s)*c-t*c*(1-c)}return a};function E(e,t,n){let r=[e];for(;r[r.length-1]<t;)r.push(r[r.length-1]+n(r[r.length-1]));return r}function D(e,t,n,r){let i=T(e,n),a=Array.isArray(t)?t:[()=>t,()=>t,()=>t],[o,s,c]=[0,1,2].map(t=>{let n=Math.min(...e.map(e=>e.min[t])),r=Math.max(...e.map(e=>e.max[t]));return E(n-a[t](n)*1.5,r+a[t](r)*1.5,a[t])}),l=o.length,u=s.length,d=c.length,f=(e,t,n)=>e+l*(t+u*n),p=new Float32Array(l*u*d);for(let e=0;e<d;e++)for(let t=0;t<u;t++)for(let n=0;n<l;n++)p[f(n,t,e)]=i(o[n],s[t],c[e]);let h=new Int32Array(p.length).fill(-1),g=[],_=[],v=new Float64Array(8),b=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];for(let e=0;e<d-1;e++)for(let t=0;t<u-1;t++)for(let n=0;n<l-1;n++){let r=0;for(let i=0;i<8;i++)v[i]=p[f(n+(i&1),t+(i>>1&1),e+(i>>2))],v[i]<0&&r++;if(!r||r===8)continue;let i=0,a=0,l=0,u=0;for(let[e,t]of b){if(v[e]<0==v[t]<0)continue;let n=v[e]/(v[e]-v[t]);i+=m(e&1,t&1,n),a+=m(e>>1&1,t>>1&1,n),l+=m(e>>2,t>>2,n),u++}h[f(n,t,e)]=g.length,g.push([o[n]+i/u*(o[n+1]-o[n]),s[t]+a/u*(s[t+1]-s[t]),c[e]+l/u*(c[e+1]-c[e])])}for(let e=1;e<d-1;e++)for(let t=1;t<u-1;t++)for(let n=1;n<l-1;n++){let r=p[f(n,t,e)]<0,i=(e,t,n,i,a)=>{if(r===e<0)return;let o=r?[t,n,i,a]:[a,i,n,t];_.push([o[0],o[1],o[2]],[o[0],o[2],o[3]])};i(p[f(n+1,t,e)],h[f(n,t-1,e-1)],h[f(n,t,e-1)],h[f(n,t,e)],h[f(n,t-1,e)]),i(p[f(n,t+1,e)],h[f(n-1,t,e-1)],h[f(n-1,t,e)],h[f(n,t,e)],h[f(n,t,e-1)]),i(p[f(n,t,e+1)],h[f(n-1,t-1,e)],h[f(n,t-1,e)],h[f(n,t,e)],h[f(n-1,t,e)])}let x=4e-4;return{verts:g.map(t=>{let n=(e=>y([i(e[0]+x,e[1],e[2])-i(e[0]-x,e[1],e[2]),i(e[0],e[1]+x,e[2])-i(e[0],e[1]-x,e[2]),i(e[0],e[1],e[2]+x)-i(e[0],e[1],e[2]-x)]))(t),a=i(t[0],t[1],t[2]),o=[t[0]-n[0]*a,t[1]-n[1]*a,t[2]-n[2]*a],s=e.map(e=>e.d(o[0],o[1],o[2])),c=Math.min(...s),l=new Map;e.forEach((e,t)=>l.set(e.bone,(l.get(e.bone)??0)+Math.exp(-(s[t]-c)/r)));let u=[...l].sort((e,t)=>t[1]-e[1]).slice(0,4),d=u.reduce((e,t)=>e+t[1],0);return{p:o,n,w:u.map(([e,t])=>[e,t/d])}}),tris:_,sdf:i}}function O(e,t,n){let r=y(n),i=e=>[t[0]+r[0]*e,t[1]+r[1]*e,t[2]+r[2]*e],a=0,o=.002;for(;o<.15&&e(...i(o))<0;)a=o,o+=.002;for(let t=0;t<16;t++){let t=(a+o)/2;e(...i(t))<0?a=t:o=t}let s=i(a),c=4e-4;return{p:s,n:y([0,1,2].map(t=>{let n=[...s],r=[...s];return n[t]+=c,r[t]-=c,e(...n)-e(...r)}))}}var k=[0,.149,.006],A={hip:[0,.048,-.004],chest:[0,.083,0],neck:[0,.108,.002],tail:[0,.044,-.042],shoulder:[.029,.096,.003],elbow:[.055,.079,.006],wrist:[.078,.063,.012],thigh:[.023,.046,-.004],ankle:[.035,.011,-.002],cheek:[.03,.128,.022],ear:[.032,.186,-.002],eye:[.0222,.1535,.047],goggles:[0,.188,.036],stars:[0,.228,.006]},j=.027,M={backe:A.cheek,ohr:A.ear,lid:A.eye,oberarm:A.shoulder,unterarm:A.elbow,hand:A.wrist,bein:A.thigh,fuss:A.ankle},N={rumpf:A.hip,brust:A.chest,kopf:A.neck,schwanz:A.tail,brille:A.goggles,sterne:A.stars,...Object.fromEntries(Object.entries(M).flatMap(([e,t])=>[[`${e}L`,t],[`${e}R`,v(t,-1)]])),...Object.fromEntries([`L`,`R`].flatMap((e,t)=>Array.from({length:9},(n,r)=>[`tuch${e}${r}`,[t?-.3:.3,0,r*j]])))},P=Object.keys(N),F=Object.fromEntries(P.map((e,t)=>[e,t])),I=[C([0,.151,.002],[.052,.046,.047],F.kopf),C([0,.137,.012],[.043,.031,.039],F.kopf),C([.029,.1295,.021],[.0265,.022,.0255],F.backeL),C([-.029,.1295,.021],[.0265,.022,.0255],F.backeR),C([0,.1335,.043],[.0205,.0145,.0175],F.kopf),C([.0085,.1305,.0545],[.0105,.0092,.0095],F.kopf),C([-.0085,.1305,.0545],[.0105,.0092,.0095],F.kopf),C([0,.1195,.0405],[.0135,.009,.0125],F.kopf)],ee=[C([0,.0595,-.002],[.044,.04,.038],F.rumpf),C([0,.048,-.011],[.041,.031,.036],F.rumpf),C([0,.086,.001],[.0355,.031,.031],F.brust),C([0,.107,.003],[.029,.024,.027],F.brust),C([.025,.048,-.01],[.022,.025,.027],F.rumpf),C([-.025,.048,-.01],[.022,.025,.027],F.rumpf),w([0,.044,-.04],[0,.052,-.062],.0095,.0062,F.schwanz)],te=T(I.slice(0,4),.008),ne=(e,t)=>[w(v(A.shoulder,e),v(A.elbow,e),.0165,.0132,F[`oberarm${t}`]),w(v(A.elbow,e),v(A.wrist,e),.0128,.0098,F[`unterarm${t}`])],re=(e,t)=>[w(v(A.thigh,e),v(A.ankle,e),.0205,.0108,F[`bein${t}`])],L=[[0,56],[34,59],[58,68],[82,104],[105,119],[132,104],[180,101]];function R(e){let t=180/Math.PI*Math.abs(e),n=1;for(;n<L.length-1&&L[n][0]<t;)n++;let[r,i]=L[n-1],[a,o]=L[n];return m(i,o,h(t,r,a))*(Math.PI/180)}function ie(e,t,n){let r=e-k[0],i=t-k[1],a=n-k[2],o=Math.hypot(r,i,a);return o<.02||o>.075?0:1-h(Math.acos(p(i/o,-1,1))-R(Math.atan2(r,a)),-.14,-.01)}var z=g(0xe09036),B=g(0xa4561a),V=g(0xffe4ba),ae=g(0xf2c493);function H(e,t,n){let r=[S(e[0]*70,e[1]*70,e[2]*70)-.5,S(e[0]*70+9,e[1]*70,e[2]*70)-.5,S(e[0]*70,e[1]*70+9,e[2]*70)-.5],i=[n[0]+r[0]*.35,n[1]+r[1]*.35,n[2]+r[2]*.35],a=i[0]*t[0]+i[1]*t[1]+i[2]*t[2];return y([i[0]-t[0]*a,i[1]-t[1]*a,i[2]-t[2]*a])}function oe(e,t){let[n,r,i]=e,a=Math.abs(n),o=S(n*110,r*110,i*110)-.5,s=S(n*260+3,r*260,i*260)-.5,c=h(r,.106,.118),l=h(-i,.006,.04)*(1-h(a+o*.008,.01,.032)),u=_(z,B,l*.85+h(r,.176,.196)*.45+o*.35),d=.1425-.004*h(a,.028,.05),f=c*h(i,.002,.02)*h(d-r+o*.003,-.0022,.0022),g=m(.0075,.003,h(r,.14,.175)),v=h(i,.03,.044)*(1-h(a+o*.0015,g*.6,g))*h(r,.135,.143),b=(1-c)*h(i+o*.007,.004,.02)*(1-h(a+o*.008-.3*Math.max(0,.075-r),.024,.036)),x=h(-t[1],.55,.9)*(1-c),C=h(-i,.046,.056)*(1-h(Math.abs(r-.05),.012,.022)),w=Math.max(f,v,b,x,C);u=_(u,V,w),u=_(u,ae,Math.exp(-(((a-.04)/.012)**2)-((r-.137)/.008)**2)*h(i,.015,.035)*.45),u=_(u,s>0?V:B,Math.abs(s)*.22);let T=Math.hypot(a-A.eye[0],r-A.eye[1],(i-A.eye[2])*.6);u=_(u,B,(1-h(T,.0155,.022))*.6*(1-w));let E=c*h(i,.008,.032),D=.0058;D=m(D,.0042,c),D=m(D,.0027,E),D=m(D,.0052,c*h(a,.038,.05)*(1-h(r,.13,.145))),D=m(D,.0016,h(i,.042,.054)*(1-h(r,.14,.15))),D=m(D,7e-4,h(i,.057,.063)),D=m(D,15e-5,1-h(T,.0145,.019));let O=ie(n,r,i);D=m(D,2e-4,O),D=m(D,.0012,h(r,.098,.104)*(1-h(r,.116,.122))),D*=.93+.14*S(n*120,r*120,i*120);let k=y([n,r-.134,i-.072]),j=[n*3,-1,-.45],M=[m(j[0],k[0],c),m(j[1],k[1]-.25,c),m(j[2],k[2]-.35,c)];return{c:u,len:D,back:p(l*.6+h(r,.17,.19)*.2,0,1)*(1-w),belly:w,comb:H(e,t,M)}}function U(e,t,n){let[r,i]=t,a=h(-n[0]*Math.sign(r)-n[1]*.5,.35,.85),o=S(r*130,i*130,t[2]*130)-.5,s=e?1-h(i+o*.006,.016,.026):h(Math.abs(r)+o*.006,.062,.072),c=_(z,B,.12+o*.5);return c=_(c,V,Math.max(a,s)),{c,len:m(.0042,.0022,s),back:0,belly:Math.max(a,s),comb:H(t,n,e?[0,-1,-.2]:[Math.sign(r),-.7,.2])}}function se(){let e=[()=>.0085,e=>e>.11?.0079:.0096,e=>e>.03?.0067:.0092],t=[[D([...I,...ee],e,.008,.0055),oe],...[[1,`L`],[-1,`R`]].flatMap(([e,t])=>[[D(ne(e,t),.0084,.005,.003),(e,t)=>U(!1,e,t)],[D(re(e,t),.0092,.005,.003),(e,t)=>U(!0,e,t)]])],n=[],r=[];for(let[e,i]of t){let t=n.length;for(let t of e.verts)n.push(Object.assign(t,i(t.p,t.n)));for(let n of e.tris)r.push([n[0]+t,n[1]+t,n[2]+t])}return{verts:n,tris:r,sdf:t[0][0].sdf}}var W=()=>new d(new o(0,.3,0),.62),G=(e,t,n)=>e.replace(`#include <${t}>`,`#include <${t}>\n${n}`),K=e=>`
{
  float rimF = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 2.4 );
  vec3 rimW = inverseTransformDirection( geometryNormal, viewMatrix );
  vec3 rimC = mix( vec3( 0.34, 0.5, 1.0 ), vec3( 1.0, 0.62, 0.3 ), smoothstep( -0.35, 0.45, rimW.x ) );
  reflectedLight.indirectDiffuse += rimC * rimF * smoothstep( -0.55, 0.55, rimW.y ) * ( sqrt( max( material.diffuseColor, vec3( 0.0 ) ) ) * 0.8 + 0.08 ) * ${e.toFixed(3)} * ( 1.0 - 0.55 * material.diffuseColor.b );
}`,q=104,J=46,Y=1.3/J,ce=.12;function X(e,t){let n=new Float32Array(e*e*4);for(let e=0;e<n.length;e++)n[e]=t();let r={dx:0,dy:0,a:0,b:0};return{find:(t,i)=>{let a=t*e,o=i*e,s=a|0,c=o|0,l=81,u=0,d=0,f=0;for(let t=-1;t<=1;t++){let r=(c+t+e)%e*e;for(let i=-1;i<=1;i++){let p=(r+(s+i+e)%e)*4,m=s+i+n[p]-a,h=c+t+n[p+1]-o,g=m*m+h*h;g<l&&(l=g,u=p,d=m,f=h)}}return r.dx=d/e,r.dy=f/e,r.a=n[u+2],r.b=n[u+3],l},hit:r}}function le(t,r,i){let o=new f(r,t,t);return o.wrapS=o.wrapT=u,o.magFilter=i?a:n,o.minFilter=i?c:e,o.generateMipmaps=!0,o.anisotropy=i?1:4,o.needsUpdate=!0,o}function ue(e){let{find:t,hit:n}=X(q,e),r=new Uint8Array(1048576);for(let e=0;e<512;e++)for(let i=0;i<512;i++){let a=t(i/512,e/512),o=(e*512+i)*4,s=(.72+.28*n.a)*(1.14-a*1.2);r[o]=s<=0?0:s>=1?255:255*s,r[o+1]=255*n.b,r[o+3]=255}return le(512,r)}function de(e){let{find:t,hit:n}=X(J,e),r=new Uint8Array(262144);for(let e=0;e<256;e++)for(let i=0;i<256;i++){t((i+.5)/256,(e+.5)/256);let a=(e*256+i)*4;r[a]=255*n.a,r[a+1]=255*Math.max(0,Math.min(1,.5+n.dx/Y/2)),r[a+2]=255*Math.max(0,Math.min(1,.5+n.dy/Y/2)),r[a+3]=255}return le(256,r,!0)}var fe=`
float gAO, gH, gShift, gGloss;
vec3 gT;
void RE_Direct_Fur( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  vec3 l = directLight.direction, v = geometryViewDir, n = geometryNormal;
  float nl = dot( n, l ), nv = saturate( dot( n, v ) );
  float wrap = saturate( ( nl + 0.4 ) / 1.4 );
  // (a little of the colour is taken out of the lamps: under the cold one cream would turn grey-green)
  vec3 lamp = mix( directLight.color, vec3( dot( directLight.color, vec3( 0.36, 0.52, 0.12 ) ) ), 0.45 );
  reflectedLight.directDiffuse += lamp * wrap * gAO * material.diffuseColor * RECIPROCAL_PI;
  vec3 h = normalize( l + v );
  float a = dot( normalize( gT + n * ( 0.1 + gShift ) ), h ), b = dot( normalize( gT + n * ( gShift - 0.28 ) ), h );
  float sharp = pow( max( 0.0, 1.0 - a * a ), 70.0 ), soft = pow( max( 0.0, 1.0 - b * b ), 12.0 );
  float lit = smoothstep( -0.35, 0.45, nl ) * gAO * smoothstep( 0.2, 0.9, gH );
  reflectedLight.directSpecular += directLight.color * lit * ( vec3( 0.07 * gGloss * sharp ) + material.diffuseColor * soft * 0.22 );
  // light through the seam: from behind him, where the hair is thin
  float fwd = pow( saturate( dot( -v, l ) ), 3.0 ), rim = 1.0 - nv;
  float seam = rim * rim * smoothstep( -0.55, 0.15, nl ) * gH * gH;
  vec3 warm = sqrt( max( material.diffuseColor, vec3( 0.0 ) ) ) * vec3( 1.0, 0.82, 0.6 );
  reflectedLight.directDiffuse += directLight.color * warm * seam * ( fwd * 2.2 + 0.08 );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Fur
`,pe=`
// what faces down catches the warm wet street
float gDown = saturate( 0.4 - inverseTransformDirection( geometryNormal, viewMatrix ).y );
reflectedLight.indirectDiffuse *= gAO * mix( vec3( 1.15, 1.05, 0.95 ), vec3( 2.0, 1.5, 1.05 ), gDown );
reflectedLight.indirectSpecular *= gAO * gH * min( gGloss, 1.4 ) * 0.6 * ( sqrt( max( material.diffuseColor, vec3( 0.0 ) ) ) * 1.25 + 0.1 );
${K(.55)}
`;function me(e){e.fragmentShader=G(e.fragmentShader,`lights_physical_pars_fragment`,fe),e.fragmentShader=G(e.fragmentShader,`lights_fragment_end`,pe)}var he=`
{
  vec3 t = normalize( aComb + normal * 0.4 );
  #ifdef USE_SKINNING
    t = ( skinMatrix * vec4( t, 0.0 ) ).xyz;
  #endif
  vHairT = normalMatrix * t;
}`;function ge(e){let t=new s({vertexColors:!0,roughness:.55,alphaToCoverage:!0});return t.onBeforeCompile=t=>{Object.assign(t.uniforms,e),t.vertexShader=G(t.vertexShader,`common`,`attribute vec3 aComb, aFur; attribute vec2 aUv; uniform float uShells; uniform vec3 uSway; varying vec3 vFur, vHairT; varying vec2 vUvF; varying float vLen;`),t.vertexShader=G(t.vertexShader,`skinnormal_vertex`,he),t.vertexShader=G(t.vertexShader,`begin_vertex`,`
{
  // outermost first: what lies under it is then mostly hidden already
  float h = uShells > 1.5 ? 1.0 - float( gl_InstanceID ) / ( uShells - 1.0 ) : 0.0;
  // sleek: the hair lies down along the lie of the coat
  transformed += normal * ( aFur.x * h * 0.62 ) + aComb * ( aFur.x * ( 0.35 * h + 0.5 * h * h ) ) + uSway * ( h * h * aFur.x * 30.0 );
  vFur = vec3( h, aFur.yz );
  vUvF = aUv;
  vLen = aFur.x;
}`),t.fragmentShader=G(t.fragmentShader,`common`,`uniform sampler2D uStrand, uClump; varying vec3 vFur, vHairT; varying vec2 vUvF; varying float vLen;`),t.fragmentShader=G(t.fragmentShader,`color_fragment`,`
{
  float h = vFur.x;
  vec4 cl = texture2D( uClump, vUvF );
  vec2 off = ( cl.gb - 0.5 ) * ${(2*Y).toFixed(5)};
  float hh = h / ( 0.85 + 0.3 * cl.r );
  // the tips lean together only a little: neat, not wet
  float pinch = 0.22 * smoothstep( 0.2, 1.0, hh ) * smoothstep( 0.002, 0.006, vLen );
  float reach = length( off ) * ${J.toFixed(1)} / ( 1.0 - pinch );
  vec4 st = texture2D( uStrand, vUvF - off * ( pinch / ( 1.0 - pinch ) ) );
  // strands finer than a pixel would sparkle like sand: from afar the coat turns into velvet
  float far = smoothstep( 0.35, 0.95, length( fwidth( vUvF ) ) * ${q.toFixed(1)} );
  float alpha = 1.0;
  if ( h > 0.001 ) {
    float over = st.r - hh * 0.84 - smoothstep( 0.85, 1.2, reach );
    alpha = mix( clamp( over / clamp( fwidth( over ), 0.02, 0.5 ) + 0.5, 0.0, 1.0 ), ( 1.0 - smoothstep( 0.35, 1.15, hh ) ) * 0.8, far );
    if ( alpha < 0.04 ) discard;
  }
  float g = st.g;
  vec3 coat = diffuseColor.rgb;
  // the short hair of the face is one smooth surface; only the longer coat shows strands
  float deep = smoothstep( 0.0018, 0.0048, vLen );
  vec3 c = coat * mix( mix( 0.93, 0.66, deep ), mix( 1.03, 1.08, deep ), smoothstep( 0.0, 0.7, hh ) );
  float guard = step( 1.0 - 0.3 * vFur.y, fract( g * 3.17 + cl.r * 0.37 ) );
  c = mix( c, vec3( 0.09, 0.04, 0.015 ), guard * smoothstep( 0.45, 0.9, hh ) * 0.6 * deep );
  c *= mix( 1.0, ( 0.86 + 0.28 * fract( g * 7.31 ) ) * ( 0.95 + 0.1 * fract( cl.r * 9.7 ) ), ( 1.0 - far ) * ( 0.3 + 0.7 * deep ) );
  c = mix( c, c * 1.16 + 0.006, step( 0.9, fract( g * 13.7 ) ) * smoothstep( 0.5, 0.9, hh ) * ( 1.0 - far ) );
  diffuseColor = vec4( c, alpha );
  float valley = clamp( length( off ) * ${(J*1.3).toFixed(1)}, 0.0, 1.0 );
  gAO = mix( 0.55, 1.0, pow( h, 0.7 ) ) * ( 1.0 - 0.12 * valley * ( 1.0 - 0.5 * h ) );
  // very short fur has no depth to be dark in
  gAO = mix( 0.96, gAO, deep );
  gH = h;
  gShift = ( g - 0.5 ) * 0.22 + ( cl.r - 0.5 ) * 0.14;
  gGloss = 0.4 + 1.1 * pow( fract( g * 5.3 + cl.r * 0.6 ), 3.0 );
  gGloss = mix( gGloss, 0.55, far ) * ( 0.35 + 0.65 * smoothstep( 0.0025, 0.006, vLen ) );
  gT = normalize( vHairT );
}`),me(t)},t.customProgramCacheKey=()=>`hamster-fell`,t}function _e(e){let t=new s({vertexColors:!0,roughness:.5,alphaToCoverage:!0,side:2});return t.onBeforeCompile=t=>{Object.assign(t.uniforms,e),t.vertexShader=G(t.vertexShader,`common`,`attribute vec3 aComb, aFur; attribute vec4 aCard; attribute vec2 aUv; uniform vec3 uSway; varying vec3 vHairT; varying vec2 vUvF; varying vec4 vCard;`),t.vertexShader=G(t.vertexShader,`skinnormal_vertex`,he.replace(`aComb + normal * 0.4`,`aComb`)),t.vertexShader=G(t.vertexShader,`begin_vertex`,`transformed += uSway * ( aCard.y * aCard.y * aFur.x * 30.0 ); vUvF = aUv; vCard = vec4( aCard.zw, aFur.y, aCard.y );`),t.vertexShader=G(t.vertexShader,`skinning_vertex`,`
{
  vec3 eyeL = ( ( cameraPosition - modelMatrix[ 3 ].xyz ) * mat3( modelMatrix ) ) / dot( modelMatrix[ 0 ].xyz, modelMatrix[ 0 ].xyz );
  vec3 along = aComb;
  #ifdef USE_SKINNING
    along = ( skinMatrix * vec4( along, 0.0 ) ).xyz;
  #endif
  transformed += normalize( cross( along, eyeL - transformed ) + vec3( 1e-6 ) ) * aCard.x;
}`),t.fragmentShader=G(t.fragmentShader,`common`,`varying vec3 vHairT; varying vec2 vUvF; varying vec4 vCard;`),t.fragmentShader=G(t.fragmentShader,`color_fragment`,`
{
  float u = vUvF.x, v = vUvF.y, rnd = vCard.y, kind = vCard.x, alpha = 0.0, shade = 1.0;
  float fw = max( fwidth( u ), 0.001 );
  if ( kind < 0.5 ) {
    // a soft tuft: five hairs that end close together
    for ( int i = 0; i < 5; i ++ ) {
      float r = fract( rnd * float( i * 7 + 3 ) * 1.618 + float( i ) * 0.371 );
      float x = ( float( i ) - 2.0 ) * 0.38 + ( r - 0.5 ) * 0.3;
      x *= 1.0 - 0.6 * v * v;
      float w = ( 0.1 + 0.08 * r ) * ( 1.0 - 0.75 * v ) * clamp( ( 0.66 + 0.45 * r - v ) * 5.0, 0.0, 1.0 );
      float cover = clamp( ( w - abs( u - x ) ) / fw + 0.5, 0.0, 1.0 ) * min( 1.0, w / fw * 2.0 + 0.1 );
      if ( cover > alpha ) { alpha = cover; shade = 0.85 + 0.35 * r; }
    }
  } else {
    float w = 0.8 * ( 1.0 - 0.6 * v );
    alpha = clamp( ( w - abs( u ) ) / fw + 0.5, 0.0, 1.0 ) * min( 1.0, w / fw * 1.6 ) * ( 1.0 - 0.45 * v );
  }
  if ( alpha < 0.04 ) discard;
  diffuseColor = vec4( diffuseColor.rgb * mix( 0.75, 1.1, v ) * shade, alpha );
  gAO = mix( 0.65, 1.0, v );
  gH = kind > 0.5 ? 0.8 : 0.55 + 0.45 * v;
  gShift = ( rnd - 0.5 ) * 0.3;
  gGloss = 0.3 + 1.0 * rnd * rnd;
  gT = normalize( vHairT );
}`),t.fragmentShader=G(t.fragmentShader,`normal_fragment_begin`,`normal = normalize( vNormal ); nonPerturbedNormal = normal;`),me(t)},t.customProgramCacheKey=()=>`hamster-strich`,t}var ve={position:3,normal:3,color:3,aUv:2,aComb:3,aFur:3,aCard:4,skinIndex:4,skinWeight:4};function Z(e,t,n){for(let n in t){let r=t[n];e.setAttribute(n,new l(n===`skinIndex`?new Uint8Array(r):new Float32Array(r),ve[n]??r.length/(t.position.length/3)))}return e.setIndex(new l(t.position.length/3>65535?new Uint32Array(n):new Uint16Array(n),1)),e.boundingSphere=W(),e}function Q(e,t){for(let i=0;i<4;i++){var n,r;e.skinIndex.push(((n=t[i])==null?void 0:n[0])??0),e.skinWeight.push(((r=t[i])==null?void 0:r[1])??0)}}var ye=[[2,1],[2,0],[1,0]];function be({verts:e,tris:n}){let r={position:[],normal:[],color:[],aUv:[],aComb:[],aFur:[],skinIndex:[],skinWeight:[]},i=[],a=new Map;for(let t of n){let n=0,o=-1;for(let r=0;r<3;r++){let i=Math.abs(e[t[0]].n[r]+e[t[1]].n[r]+e[t[2]].n[r]);i>o&&(o=i,n=r)}let s=e[t[0]].n[n]+e[t[1]].n[n]+e[t[2]].n[n]>0?0:1;for(let o of t){let t=o*6+n*2+s,c=a.get(t);if(c===void 0){c=r.position.length/3,a.set(t,c);let i=e[o];r.position.push(...i.p),r.normal.push(...i.n),r.color.push(...i.c),r.aUv.push(i.p[ye[n][0]]/ce*.4,i.p[ye[n][1]]/ce+s*.37+n*.19),r.aComb.push(...i.comb),r.aFur.push(i.len,i.back,i.belly),Q(r,i.w)}i.push(c)}}return Z(new t,r,i)}function xe({verts:e,tris:t},n,r,a){let o={position:[],normal:[],color:[],aUv:[],aComb:[],aFur:[],aCard:[],skinIndex:[],skinWeight:[]},s=[],c=({root:e,n:t,dir:n,len:r,width:i,color:c,back:l=0,w:u,kind:d=0,droop:f=.2,steps:p=2})=>{let m=o.position.length/3,h=a();for(let a=0;a<=p;a++){let g=a/p,_=[e[0]+n[0]*r*g,e[1]+n[1]*r*g-f*r*g*g,e[2]+n[2]*r*g],v=y([n[0],n[1]-2*f*g,n[2]]),b=i*(1-.55*g);for(let e of[-1,1])o.position.push(..._),o.normal.push(...t),o.color.push(...c),o.aUv.push(e,g),o.aComb.push(...v),o.aFur.push(r,l,0),o.aCard.push(e*b,g,d,h),Q(o,u);if(a){let e=m+(a-1)*2;s.push(e,e+1,e+2,e+1,e+3,e+2)}}};for(let e of n)c(e);let l=new Float32Array(t.length),u=0;t.forEach((t,n)=>{let[r,i,a]=t.map(t=>e[t]),o=i.p[0]-r.p[0],s=i.p[1]-r.p[1],c=i.p[2]-r.p[2],d=a.p[0]-r.p[0],f=a.p[1]-r.p[1],p=a.p[2]-r.p[2],m=Math.hypot(s*p-c*f,c*d-o*p,o*f-s*d),h=Math.max(0,(r.len-.0022)/.004),g=Math.abs(r.p[0])>.036&&r.p[1]>.11&&r.p[1]<.147?5:0,_=r.belly>.5&&r.p[2]>.018&&r.p[1]<.11?1.5:0,v=r.p[2]<-.044?4:0;u+=m*h*(1+g+_+v),l[n]=u});for(let n=0;n<r;n++){let n=a()*u,r=0,i=t.length-1;for(;r<i;){let e=r+i>>1;l[e]<n?r=e+1:i=e}let o=t[r].map(t=>e[t]),s=Math.sqrt(a()),d=a(),f=[1-s,s*(1-d),s*d],p=e=>e(o[0])*f[0]+e(o[1])*f[1]+e(o[2])*f[2],m=e=>[0,1,2].map(t=>p(n=>n[e][t])),h=m(`p`),g=y(m(`n`)),_=m(`comb`),v=p(e=>e.len),b=Math.abs(h[0])>.036&&h[1]>.108&&h[1]<.147,x=.15+a()*a()*.45,S=y([_[0]+g[0]*x+(a()-.5)*.25+(b?Math.sign(h[0])*.7:0),_[1]+g[1]*x+(a()-.5)*.25-(b?.25:0),_[2]+g[2]*x+(a()-.5)*.25]),C=.92+a()*.22,w=m(`c`).map(e=>e*C),T=f[0]>f[1]?f[0]>f[2]?0:2:f[1]>f[2]?1:2;c({root:[h[0]+g[0]*v*.2,h[1]+g[1]*v*.2,h[2]+g[2]*v*.2],n:g,dir:S,color:w,w:o[T].w,len:v*(b?1.5+a()*.9:1+a()*.5),width:9e-4+a()*9e-4,back:p(e=>e.back),droop:.06})}return Z(new i,o,s)}var $=[1,11],Se=900;function Ce(e,t){let n=b(4711),r={uStrand:{value:ue(n)},uClump:{value:de(n)},uShells:{value:$[1]},uSway:{value:new o}},i=be(e);i.instanceCount=$[1];let a=xe(e,t,Se,n);return{shells:{geometry:i,material:ge(r)},cards:{geometry:a,material:_e(r)},sway:r.uSway.value,detail(e){let t=$[+!!e];i.instanceCount=t,r.uShells.value=t,a.setDrawRange(0,e?1/0:0)}}}export{v as C,T as D,D as E,b as S,g as T,C as _,X as a,y as b,F as c,P as d,A as f,w as g,R as h,Ce as i,k as l,se as m,K as n,Z as o,N as p,G as r,Q as s,W as t,j as u,_ as v,te as w,O as x,S as y};