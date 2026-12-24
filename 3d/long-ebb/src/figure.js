// Loads a baked figure into a skinned mesh, and holds the one shader that can draw it two ways:
// as a lit 3D model (uInk 0) or as flat, inked 2D animation (uInk 1).
(function () {
const E = self.EBB = self.EBB || {};
const PAT = { none: 0, face: 1, skin: 2, cloth: 3, leather: 4, metal: 5, hair: 6, wood: 7, glow: 8, glass: 9, fur: 10, quilt: 11, blade: 12, scale: 13 };
const MOTIF = { none: 0, wave: 1, leaf: 2, star: 3, diamond: 4, stripe: 5 };
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const lin = h => new THREE.Color(h).convertSRGBToLinear();

E.world = { // shared by every figure and every place
  uZenith: { value: lin('#5b86c4') }, uHorizon: { value: lin('#f4cfa6') }, uGround: { value: lin('#8a6a58') },
  uAmbient: { value: 1 }, uRim: { value: lin('#ffe6c4') }, uRimK: { value: .6 }, uTime: { value: 0 }, uFogC: { value: lin('#e8c3a4') }, uFog: { value: new THREE.Vector4(.004, 0, 0, 0) },
};
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
E.NOISE = NOISE;

const VERT = `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec3 aInfo; // occlusion, material, part
uniform sampler2D tMat; uniform float uHull, uInk; uniform vec2 uRes;
varying vec3 vN, vV, vW, vR, vRN; varying vec2 vUv2; varying float vAO, vFogD; flat varying float vMat, vPart;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vR=position; vRN=normal;
  #include <skinning_vertex>
  vAO=aInfo.x/255.; vMat=aInfo.y; vPart=aInfo.z; vUv2=uv;
  vec4 worldPosition=modelMatrix*vec4(transformed,1.);
  vec4 mv=viewMatrix*worldPosition;
  vN=normalize(transformedNormal); vV=-mv.xyz; vW=worldPosition.xyz; vFogD=-mv.z;
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*mv;
  #ifdef HULL
  { vec4 m3=texture2D(tMat,vec2((vMat+.5)/32.,.875)); vec2 n=-normalize((projectionMatrix*vec4(vN,0.)).xy+1e-5); float w=uHull*m3.w*mix(.45,1.15,vAO)*clamp(4.2/ -mv.z*projectionMatrix[1][1]*.4,.35,1.6); gl_Position.xy+=n*w*gl_Position.w*2./uRes; gl_Position.z+=.00006*gl_Position.w; }
  #endif
}`;
const FRAG = `

#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform sampler2D tMat, tFace; uniform vec3 uZenith,uHorizon,uGround,uRim,uFogC; uniform float uAmbient,uRimK,uTime,uInk,uFade,uFlash,uGlow,uWet; uniform vec4 uFog,uFaceCell; uniform vec3 uFlashC,uKeyDir,uInkLight,uInkShade; uniform float uMode;
varying vec3 vN,vV,vW,vR,vRN; varying vec2 vUv2; varying float vAO,vFogD; flat varying float vMat,vPart;
${NOISE}
vec3 env(vec3 d,float r){ float y=d.y; vec3 s=mix(uHorizon,uZenith,smoothstep(-.02-r*.4,.55+r*.3,y)); s=mix(uGround,s,smoothstep(-.12-r*.5,.06+r*.5,y)); s+=uHorizon*.8*(1.-r)*exp(-pow((y-.09)*9.,2.)); return s; }
float ggx(float nh,float a){ a=max(a*a,.002); float d=nh*nh*(a*a-1.)+1.; return a*a/(3.14159*d*d); }
float stepAA(float e,float x){ float w=fwidth(x)*.75+.002; return smoothstep(e-w,e+w,x); }
void main(){
  vec4 a=texture2D(tMat,vec2((vMat+.5)/32.,.125)), b=texture2D(tMat,vec2((vMat+.5)/32.,.375)), c=texture2D(tMat,vec2((vMat+.5)/32.,.625)), d=texture2D(tMat,vec2((vMat+.5)/32.,.875));
  vec3 base=a.rgb, shade=b.rgb, trim=c.rgb; float metal=a.a, rough=b.a; int pat=int(c.a+.5);
  if(uFade<1.){ if(h21(floor(gl_FragCoord.xy/2.))>uFade) discard; }
  #ifdef HULL
    gl_FragColor=vec4(mix(shade*.16,vec3(.012,.008,.02),.55),1.); gl_FragColor.rgb=mix(gl_FragColor.rgb,uFlashC,uFlash);
  #include <encodings_fragment>
  return;
  #endif
  #ifdef IDS
    gl_FragColor=vec4(normalize(vN)*.5+.5,(vPart+1.)/256.); return;
  #endif
  vec3 N=normalize(vN), V=normalize(vV); if(!gl_FrontFacing) N=-N;
  vec3 WN=inverseTransformDirection(N,viewMatrix), WV=inverseTransformDirection(V,viewMatrix);
  float ao=vAO, spk=1., line=0.; vec2 uv=vUv2; vec3 bump=vec3(0.); vec4 face=vec4(0.);
  float near=clamp(3.2-vFogD*.22,0.,1.)*(1.-uInk);
  // surface detail, all in rest space so it sticks to the figure
  if(pat==1){ vec2 q=uv; if(q.x>.02&&q.x<.98&&q.y>.0&&q.y<1.&&vRN.z>.05){ face=texture2D(tFace,(q+uFaceCell.xy)*uFaceCell.zw); if(face.a>0.) face.rgb=pow(face.rgb/face.a,vec3(2.2)); } }
  if(pat==1||pat==2){ base=mix(base,base*vec3(1.05,.93,.9),near*.5*(fbm(vR*60.)-.3)); }
  if(pat==3||pat==11){ float w=sin(vR.x*2600.)*sin(vR.y*2600.); base*=1.+near*.06*w; float f=fbm(vR*14.); base*=mix(1.,.86+.28*f,(1.-uInk)*.8); shade*=mix(1.,.86+.28*f,(1.-uInk)*.8); }
  if(pat==11){ vec2 q=vec2(uv.x*6.,uv.y*9.); vec2 g=abs(fract(vec2(q.x+q.y,q.x-q.y))-.5); float s=min(.5-g.x,.5-g.y); line=smoothstep(.07,.02,s); ao*=1.-line*.45; }
  if(pat==4){ float g=fbm(vR*95.); base*=1.+(g-.5)*.5*(1.-uInk); rough=clamp(rough+(g-.5)*.3,.1,1.); }
  if(pat==5||pat==12){ float g=fbm(vR*vec3(30.,9.,30.)), s=fbm(vR*vec3(160.,20.,160.)); rough=clamp(rough+(g-.45)*.42*(1.-uInk)+(s-.5)*.1,.06,.9); base*=mix(1.,.82+.36*g,(1.-uInk)); base=mix(base,shade*.8,(1.-uInk)*.5*smoothstep(.75,.3,ao)); }
  if(pat==7){ float g=fbm(vR*vec3(60.,6.,60.)); base*=.7+.6*g; }
  if(pat==10){ float g=fbm(vR*vec3(90.,40.,40.)); base*=.8+.4*g*(1.-uInk)+.2*uInk; }
  if(d.y>d.x){ float t=step(d.x,uv.y)*step(uv.y,d.y); float e=(uv.y-d.x)/(d.y-d.x); int mo=int(d.z*16.+.5); 
    float m=1.; if(mo==1){ float y=.5+.2*sin(uv.x*6.2832); m=max(smoothstep(.17,.1,abs(e-y)),max(step(.93,e),step(e,.07))); } else if(mo==2){ vec2 q=vec2(fract(uv.x)-.5,e-.5); m=max(1.-smoothstep(.0,.05,abs(q.x)+abs(q.y)*.6-.24),max(step(.92,e),step(e,.08))); } else if(mo==3){ vec2 q=vec2(fract(uv.x)-.5,e-.5); float r=length(q),an=atan(q.y,q.x); m=max(1.-smoothstep(.0,.04,r-.14-.14*pow(abs(cos(an*2.)),6.)),max(step(.93,e),step(e,.07))); } else if(mo==4){ vec2 q=abs(vec2(fract(uv.x)-.5,e-.5)); m=max(1.-smoothstep(.0,.04,abs(q.x+q.y-.3)-.06),max(step(.93,e),step(e,.07))); }
    base=mix(base,trim,t*m); shade=mix(shade,trim*.42*vec3(.9,.75,1.),t*m); }
  if(pat==6){ float st=sin(uv.x*50.+fbm(vR*30.)*5.)*.5+.5; base*=mix(1.,.82+.3*st,(1.-uInk)); shade*=mix(1.,.8+.3*st,1.-uInk); float tip=smoothstep(.35,1.,uv.y); base=mix(base,trim,tip*d.x); shade=mix(shade,trim*.35,tip*d.x); }
  if(pat==10){ float k=stepAA(.5,uv.y+.06*(fbm(vR*70.)-.5)*(1.-uInk)); base=mix(base,trim,k); shade=mix(shade,trim*vec3(.55,.42,.48),k); }
  vec3 key=uKeyDir; vec3 L=normalize((viewMatrix*vec4(key,0.)).xyz); vec3 sun=vec3(0.); float sh=1.;
  #if NUM_DIR_LIGHTS > 0
    L=directionalLights[0].direction; sun=directionalLights[0].color; sh=getShadowMask();
  #endif
  if(uInk>.5) L=normalize((viewMatrix*vec4(key,0.)).xyz);
  vec3 H=normalize(L+V); float nl=dot(N,L), nh=max(dot(N,H),0.), nv=max(dot(N,V),0.), fr=pow(1.-nv,4.);
  vec3 col;
  if(uInk>.5){
    // cel: two flat tones, a hard highlight, nothing in between
    float lum=nl*.5+.5; float th=pat==1?.46:.5; float t=stepAA(th,lum*mix(.62,1.08,smoothstep(.15,.8,ao))); float deep=1.-stepAA(.2,ao)*1.;
    if(metal>.4){ vec3 R=reflect(-V,N); float y=inverseTransformDirection(R,viewMatrix).y; vec3 hi=mix(base,vec3(1.),.55); col=mix(shade,base,stepAA(-.18,y+nl*.35)); col=mix(col,hi,stepAA(.42,y+nl*.3)*(1.-stepAA(.74,y+nl*.3))); col=mix(col,shade*.8,1.-stepAA(.3,ao)); }
    else col=mix(shade,base,t);
    if(pat==6){ vec3 Nh=normalize(vec3(N.x,N.y,N.z)); float y=dot(inverseTransformDirection(normalize(N+vec3(0.,.12*sin(uv.x*19.),0.)),viewMatrix),normalize(vec3(.05,.72,.0)+.55*WV)); float hl=stepAA(.90,y)*(1.-stepAA(.985,y))*t; col=mix(col,trim,hl*.75); }
    if(pat==4&&metal<.4) col=mix(col,mix(base,vec3(1.,.95,.85),.3),stepAA(.93,nh)*t);
    if(pat==11) col=mix(col,shade,line*.55);
    if(pat==8) col=base*1.15; if(pat==9){ col=mix(base,trim,stepAA(.55,1.-nv)); col=mix(col,vec3(1.),stepAA(.965,nh)); }
    if(pat==1||pat==2){ col=mix(col,mix(shade,vec3(.75,.2,.2),.25),.0); }
    float rim=stepAA(.62,1.-nv)*stepAA(.1,dot(N,normalize(vec3(-L.x,.35,-.6)))); col=mix(col,mix(base,uRim,.65),rim*uRimK*step(float(pat),7.5)*(pat==1?.0:1.));
    col=mix(col,face.rgb*mix(vec3(1.),shade/max(base,.05)*1.15,(1.-t)*.35),face.a);
    col*=mix(uInkShade,uInkLight,t);
  } else {
    float soft=pat==1?.22:.32; float wrap=pat<=2&&pat>0?.18:.06; float lit=smoothstep(-soft*.35-wrap,soft,nl)*mix(1.,sh,.96)*smoothstep(.0,.35,ao+.12);
    vec3 dif=base*(1.-metal*.92);
    vec3 amb=mix(uGround*.85,mix(uHorizon,uZenith,.55),WN.y*.5+.5)*uAmbient;
    float aoc=mix(ao,1.,.0); vec3 occ=mix(shade/max(base,.04)*.75,vec3(1.),aoc); occ=min(occ,1.);
    vec3 term=mix(vec3(1.),vec3(1.14,.86,.74),smoothstep(0.,.45,lit)*smoothstep(1.,.45,lit)*(pat==1||pat==2?1.:.35));
    col=dif*(sun*lit*term*.92+amb*occ*aoc);
    // spec
    float f0=metal>.4?1.:.045; vec3 F0=mix(vec3(.045),base,metal); vec3 R=reflect(-WV,WN); vec3 F=F0+(1.-F0)*fr*(1.-rough*.7);
    float so=mix(1.,clamp(ao*1.5-.15,0.,1.),.9);
    col+=env(R,rough)*F*so*mix(.6,1.,metal)*uAmbient*(pat==1||pat==2?.35:1.);
    col+=sun*F0*ggx(nh,rough)*max(nl,0.)*sh*so*.5*(pat==1?.5:1.);
    if(pat==6){ vec3 T=normalize(cross(N,vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]))); T=normalize(cross(T,N)); float th=dot(T,H)+.10*sin(uv.x*19.)+.05*sin(uv.x*57.); float hs=pow(max(1.-th*th,0.),70.)*smoothstep(-.1,.5,nl+.25); col+=trim*(sun*sh*.34+amb*.2)*hs*ao; }
    if(pat==3||pat==11||pat==10) col+=base*fr*.35*(amb+sun*.15)*ao;
    col+=uRim*uRimK*pow(1.-nv,3.2)*smoothstep(-.35,.6,WN.y+.2)*ao*(pat==1?.35:.8)*(.25+.75*max(0.,-dot(normalize(vec3(L.x,0.,L.z)),normalize(vec3(N.x,0.,N.z)))*.5+.5));
    if(pat==8) col=base*(2.2+uGlow*2.); if(pat==9){ col=mix(col,base*.6+env(R,.05)*1.1,.7); col+=sun*pow(nh,220.)*3.; }
    vec3 fc=face.rgb*(sun*mix(.42,.85,lit)+amb*.95); col=mix(col,fc,face.a);
    #if NUM_POINT_LIGHTS > 0
    for(int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 l=pointLights[i].position+vV; float ds=length(l); l/=ds; float at=pow(clamp(1.-ds/max(pointLights[i].distance,.01),0.,1.),1.6)/(1.+ds*ds*.25); float n2=dot(N,l); vec3 lc=pointLights[i].color*at; vec3 bc=mix(dif,face.rgb,face.a); col+=bc*lc*smoothstep(-.25,.75,n2)*mix(.3,1.,ao)+lc*F0*ggx(max(dot(N,normalize(l+V)),0.),rough)*max(n2,0.)*so*.6; }
    #endif
    float fg=1.-exp(-vFogD*vFogD*uFog.x*uFog.x); col=mix(col,uFogC,fg);
  }
  col=mix(col,uFlashC,uFlash);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`;

let blank; const blankTex = () => { if (!blank) { blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; } return blank; };
function matTexture(mats) {
  const d = new Float32Array(32 * 4 * 4), put = (row, i, v) => d.set(v, (row * 32 + i) * 4);
  mats.forEach((m, i) => { const c = lin(m.c), s = lin(m.s || m.c), t = lin(m.t || m.c), b = m.band || (m.tip ? [m.tip, -1] : m.p === 'hair' ? [0, -1] : [1, 0]); put(0, i, [c.r, c.g, c.b, m.m || 0]); put(1, i, [s.r, s.g, s.b, m.r ?? .7]); put(2, i, [t.r, t.g, t.b, PAT[m.p] || 0]); put(3, i, [b[0], b[1], MOTIF[m.motif || 'none'] / 16, m.ink ?? 1]); });
  const t = new THREE.DataTexture(d, 32, 4, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}
E.geometry = function (d) { // shared by every copy of the same figure
  if (d.geo) return d.geo; const g = new THREE.BufferGeometry(), P = new Uint16Array(bytes(d.P).buffer), n = d.nv, p = new Float32Array(n * 3), T = new Int16Array(bytes(d.T).buffer), uv = new Float32Array(n * 2), W = bytes(d.W);
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) p[i * 3 + c] = d.lo[c] + P[i * 3 + c] / 65535 * (d.hi[c] - d.lo[c]); uv[i * 2] = T[i * 2] / 4096; uv[i * 2 + 1] = T[i * 2 + 1] / 4096; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.N).buffer), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.BufferAttribute(bytes(d.A), 3, false)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(d.J), 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true));
  const I = bytes(d.I); g.setIndex(new THREE.BufferAttribute(d.wide ? new Uint32Array(I.buffer) : new Uint16Array(I.buffer), 1));
  for (const k of 'PNTAJWI') delete d[k];
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 3.2); d.geo = g; d.matTex = matTexture(d.mats); return g;
};
E.figure = function (name) {
  const d = E_DATA(name), geo0 = E.geometry(d), geo = new THREE.BufferGeometry(); for (const k in geo0.attributes) geo.setAttribute(k, geo0.attributes[k]); geo.setIndex(geo0.index); geo.boundingSphere = geo0.boundingSphere;
  const own = { tMat: { value: d.matTex }, tFace: { value: blankTex() }, uFaceCell: { value: new THREE.Vector4(0, 0, 1, 1) }, uHull: { value: 0 }, uInk: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 0 }, uWet: { value: 0 }, uMode: { value: 0 }, uRes: E.res, uKeyDir: { value: new THREE.Vector3(.5, .7, .6).normalize() }, uInkLight: { value: new THREE.Color(1, 1, 1) }, uInkShade: { value: new THREE.Color(1, 1, 1) } };
  const mk = (defs, side) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, skinning: true, side, defines: defs, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), own, E.world) }); m.extensions.derivatives = true; return m; };
  const mat = mk({}, THREE.DoubleSide), hull = mk({ HULL: 1 }, THREE.BackSide), ids = mk({ IDS: 1 }, THREE.DoubleSide);
  const bones = d.bones.map(b => { const o = new THREE.Bone(); o.name = b[0]; return o; }); d.bones.forEach((b, i) => { const p = b[1] >= 0 ? d.bones[b[1]] : [0, 0, 0, 0, 0]; bones[i].position.set(b[2] - p[2], b[3] - p[3], b[4] - p[4]); if (b[1] >= 0) bones[b[1]].add(bones[i]); });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(bones[0]); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const line = new THREE.SkinnedMesh(geo, hull); line.bind(mesh.skeleton, new THREE.Matrix4()); line.frustumCulled = false; line.visible = false; mesh.add(line);
  const group = new THREE.Group(); group.add(mesh);
  const byName = {}; bones.forEach(b => byName[b.name] = b);
  const f = { name, data: d, meta: d.meta, group, mesh, line, u: own, mats: { mat, hull, ids }, bones: byName, list: bones, rest: {}, shown: {} };
  d.bones.forEach(b => f.rest[b[0]] = new THREE.Vector3(b[2], b[3], b[4]));
  f.show = s => { // which optional groups are drawn, e.g. {fistR:1, sword:1}
    Object.assign(f.shown, s); const ks = Object.keys(d.groups).filter(k => k === 'body' || f.shown[k]); f.groupsOn = ks; const key = ks.join(); if (f._k === key) return; f._k = key;
    geo.clearGroups(); let last = null; for (const k of ks) { const [a, n] = d.groups[k]; if (last && last[0] + last[1] === a) last[1] += n; else geo.groups.push({ start: a, count: n, materialIndex: 0 }), last = [a, n], geo.groups.at(-1); if (last) geo.groups.at(-1).count = last[1]; }
  };
  mesh.material = [mat]; line.material = [hull];
  f.ink = on => { own.uInk.value = on ? 1 : 0; line.visible = !!on; };
  f.pass = p => { mesh.material = [p === 'ids' ? ids : mat]; line.visible = p !== 'ids' && own.uInk.value > .5; };
  f.show({ fistR: 1, fistL: 1, openR: 0, openL: 0 });
  return f;
};
const E_DATA = n => { const d = (self.EBB_DATA || {})[n]; if (!d) throw Error('missing figure ' + n); return d; };
E.res = { value: new THREE.Vector2(1280, 720) }; E.lin = lin;
})();
