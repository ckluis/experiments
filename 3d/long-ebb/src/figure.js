// Loads a baked figure into a skinned mesh, and holds the one shader that can draw it two ways:
// as a lit 3D model (uInk 0) or as flat, inked 2D animation (uInk 1).
(function () {
const E = self.EBB = self.EBB || {};
const PAT = { none: 0, face: 1, skin: 2, cloth: 3, leather: 4, metal: 5, hair: 6, wood: 7, glow: 8, glass: 9, fur: 10, quilt: 11, blade: 12, scale: 13, board: 14, plaster: 15, stone: 16, coral: 17, sail: 18, rock: 19, cord: 20, pane: 21, cobble: 22, sand: 23, flag: 24, leafy: 25, moss: 26, water: 27 };
const MOTIF = { none: 0, wave: 1, leaf: 2, star: 3, diamond: 4, stripe: 5, chitin: 14, patina: 15 };
const bytes = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
const lin = h => new THREE.Color(h).convertSRGBToLinear();

E.world = { // shared by every figure and every place
  uZenith: { value: lin('#5b86c4') }, uHorizon: { value: lin('#f4cfa6') }, uGround: { value: lin('#8a6a58') },
  uAmbient: { value: 1 }, uRim: { value: lin('#ffe6c4') }, uRimK: { value: .6 }, uTime: { value: 0 }, uFogC: { value: lin('#e8c3a4') }, uFog: { value: new THREE.Vector4(.004, 0, 0, 0) }, uSunD: { value: new THREE.Vector3(.5, .3, -.8).normalize() }, uSunC: { value: lin('#ffd9a0') }, uLamp: { value: 1 },
  tGround: { value: (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })() }, uGroundB: { value: new THREE.Vector4(0, 0, 1, 0) }, // baked contact shade under the scenery: centre x z, half size, strength
};
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vo(vec2 x,out vec2 id,out float e){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 o=.5+.36*sin(6.2831*vec2(h21(n+g),h21(n+g+17.3)));vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}e=sqrt(b)-sqrt(a);return sqrt(a);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
E.NOISE = NOISE;

const VERT = `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
attribute vec3 aInfo; // occlusion, material, part
attribute float aCurve;
uniform sampler2D tMat; uniform float uHull, uInk; uniform vec2 uRes;
varying vec3 vN, vV, vW, vR, vRN; varying vec2 vUv2; varying float vAO, vFogD, vCv; flat varying float vMat, vPart, vSeed;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  vR=position; vRN=normal;
  #include <skinning_vertex>
  float seed=0.;
  #ifdef USE_INSTANCING
  transformed=(instanceMatrix*vec4(transformed,1.)).xyz; seed=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.73); vRN=vec3(0.);
  #endif
  vSeed=seed+fract(modelMatrix[3].x*.31+modelMatrix[3].z*.57);
  vCv=aCurve; vAO=aInfo.x/255.; vMat=aInfo.y; vPart=aInfo.z; vUv2=uv;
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
varying vec3 vN,vV,vW,vR,vRN; varying vec2 vUv2; varying float vAO,vFogD,vCv; flat varying float vMat,vPart,vSeed; uniform vec3 uSunD,uSunC; uniform float uLamp; uniform sampler2D tGround; uniform vec4 uGroundB;
${NOISE}
vec3 bumpN(vec3 N,vec3 P,float h){vec3 dx=dFdx(P),dy=dFdy(P),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(det)*N-g);}
vec3 haze(vec3 col,float d,vec3 W,vec3 dir){float hf=exp(-max(0.,W.y-uFog.z)*uFog.y);float f=1.-exp(-d*d*uFog.x*uFog.x*(.35+.65*hf));vec3 c=mix(uFogC,uSunC,pow(max(dot(dir,uSunD),0.),5.)*uFog.w);return mix(col,c,f);}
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
  float ao=vAO, spk=1., line=0.; vec3 col0=vec3(0.); vec2 uv=vUv2; vec3 bump=vec3(0.); vec4 face=vec4(0.);
  float near=clamp(3.2-vFogD*.22,0.,1.)*(1.-uInk);
  // surface detail, all in rest space so it sticks to the figure
  if(pat==1){ vec2 q=uv; if(q.x>.02&&q.x<.98&&q.y>.0&&q.y<1.&&vRN.z>.05){ face=texture2D(tFace,(q+uFaceCell.xy)*uFaceCell.zw); if(face.a>0.) face.rgb=pow(face.rgb/face.a,vec3(2.2)); } }
  if(pat==1||pat==2){ base=mix(base,base*vec3(1.05,.93,.9),near*.5*(fbm(vR*60.)-.3)); }
  if(pat==5&&d.z>.92){ float run=fbm(vR*vec3(17.,3.2,17.)+3.), pit=fbm(vR*26.); float g=smoothstep(.50,.62,run*.72+pit*.34+.30*smoothstep(.05,-.5,vCv)-.34*smoothstep(.1,.5,vCv)-.02); if(uInk>.5) g=step(.55,g); base=mix(base,vec3(.115,.42,.34)*(.75+.6*pit),g*.9); shade=mix(shade,vec3(.03,.14,.16),g); metal*=1.-g; rough=mix(rough,.9,g); }
  if(pat==10&&d.z>.86&&d.z<.89){ float bl=smoothstep(.5,.62,fbm(vR*13.)); base=mix(base,base*vec3(.5,.36,.5),bl*.7); base=mix(base,trim,smoothstep(.74,.8,vn(vR*95.))*.3); base=mix(base,trim,.65*smoothstep(.2,.6,vCv)); rough=.36; }
  float det=clamp(2.2-vFogD*.42,0.,1.)*(1.-uInk), mid=clamp(1.6-vFogD*.13,0.,1.)*(1.-uInk), hf=0.;
  if(uInk<.5&&pat<14&&pat!=1&&pat!=8&&pat!=9){ float cv=vCv+(fbm(vR*70.)-.45)*.5*step(.02,abs(vCv)); float up=smoothstep(.16,.62,cv), dn=smoothstep(-.10,-.55,cv);
    if(pat==3||pat==11){ base*=1.+.16*up-.34*dn; } else if(pat==4){ base=mix(base,mix(base*1.7,vec3(.62,.44,.28),.35),up*.55); base*=1.-.45*dn; rough=mix(rough,.42,up*.5); } else if(pat==5||pat==12){ base=mix(base,mix(base,vec3(1.),.42),up*.75); rough=mix(rough,.18,up*.6); base*=1.-.55*dn; } else if(pat==2){ base*=1.-.2*dn; } else { base*=1.+.22*up-.35*dn; } }
  if(pat==3){ vec3 aw=abs(vRN); vec2 wq=aw.x>max(aw.y,aw.z)?vR.zy:aw.y>aw.z?vR.xz:vR.xy; vec2 g=wq*820.; float wv=max(sin(g.x)*sin(g.y*.5+1.57*floor(g.x/3.1416)),0.); hf+=det*wv*.00016; base*=1.-det*.10*(1.-wv); hf+=mid*(fbm(vR*24.)*.0034+fbm(vR*58.+3.)*.0009); rough=clamp(rough+.08*fbm(vR*30.),.1,1.); }
  if(pat==11){ hf+=mid*fbm(vR*30.)*.0016; }
  if(pat==4){ vec2 ci;float ce;vec3 aw=abs(vRN); vec2 lq=aw.x>max(aw.y,aw.z)?vR.zy:aw.y>aw.z?vR.xz:vR.xy; vo(lq*420.,ci,ce); hf+=det*smoothstep(0.,.35,ce)*.00022+mid*(fbm(vR*42.)*.0022); }
  if(pat==5||pat==12){ hf+=mid*(fbm(vR*22.)*.0011); float sc=smoothstep(.80,.86,vn(vR*vec3(240.,32.,240.)+vPart)); base*=1.-.18*sc*mid; }
  if(pat==6){ hf+=mid*(sin(uv.x*62.8+fbm(vR*30.)*3.)*.00050+sin(uv.x*182.+fbm(vR*50.)*4.)*.00016); }
  if(pat==10){ if(d.z>.86) hf+=mid*(fbm(vR*55.)*.0022+smoothstep(.6,.8,vn(vR*95.))*.0008); else hf+=mid*fbm(vR*vec3(150.,150.,34.))*.0030; }
  if(pat==7){ hf+=mid*fbm(vR*vec3(110.,12.,110.))*.0022; }
  if(hf!=0.){ N=bumpN(N,-vV,hf); WN=inverseTransformDirection(N,viewMatrix); }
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
  // scenery: worn, stained and pitted, scaled to buildings rather than people
  float gao=1.,through=0.;
  if(pat>=14){ vec3 q=vR+vSeed*31.; float id=h21(vec2(vPart,vSeed*9.+1.)), far=clamp(1.-vFogD/38.,0.,1.); float hgt=0.;
    if(pat==14){ float g=fbm(vec3(uv.x*1.3,uv.y*26.,vPart*3.1)),f=vn(vec3(uv.x*9.,uv.y*120.,vPart)); float w=fbm(q*1.7); base=mix(base,trim,smoothstep(.42,.75,w)*.55); base*=(.72+.5*id)*(.72+.55*g); hgt=(g*.012+f*.003)*far*far; rough=.62+.3*g; float kn=length(vec2(fract(uv.x*.7+id)-.5,(uv.y-.1)*3.)); base*=mix(.62,1.,smoothstep(.03,.09,kn)); }
    if(pat==15){ float f=fbm(q*1.1),g=fbm(q*7.),dr=fbm(vec3(q.x*5.+q.z*5.,q.y*.5,3.)); base=mix(base,trim,smoothstep(.45,.8,f*.6+dr*.5)*.65); base*=.86+.28*g; hgt=g*.012+smoothstep(.62,.66,fbm(q*2.3+9.))*-.012; base*=1.-.25*smoothstep(.62,.66,fbm(q*2.3+9.)); }
    if(pat==16){ float f=fbm(q*2.6),g=fbm(q*11.); base*=(.7+.5*id)*(.66+.62*f); base=mix(base,trim,smoothstep(.55,.78,fbm(q*1.3+4.))*.6); hgt=f*.03+g*.012; rough=.78; }
    if(pat==17){ float f=fbm(q*9.); float s=sin((q.y+f*.22)*42.); base=mix(base,trim,smoothstep(.45,.95,ao)*smoothstep(.35,.7,f)*.8); base*=.86+.14*s; hgt=s*.004+f*.02; rough=.6; }
    if(pat==18){ float w=sin(uv.x*180.)*sin(uv.y*180.)*far; float st=step(.5,fract(uv.x*1.1+.25)); base=mix(base,trim,st*step(.5,d.z*16.)); base*=.88+.24*fbm(q*2.2)+.03*w; through=.55; }
    if(pat==19){ float f=fbm(vec3(q.x*.5,q.y*3.2,q.z*.5)),g=fbm(q*3.1),h=fbm(q*13.); base=mix(base,trim,smoothstep(.44,.66,f)*.7); base*=.6+.7*g; hgt=f*.1+g*.09+h*.018; base=mix(base,vec3(.86,.83,.78),smoothstep(.55,.9,WN.y)*smoothstep(.4,.7,g)*.55); rough=.85; }
    if(pat==20){ float s=sin(uv.y*260.+uv.x*12.566); base*=.68+.42*s*far+.2*(1.-far); hgt=s*.004*far; }
    if(pat==21){ vec2 g=abs(fract(uv*vec2(2.,2.))-.5); float m=smoothstep(.44,.47,max(g.x,g.y)); float fl=.86+.14*sin(uTime*2.3+vSeed*40.+vPart); vec3 gl=mix(base,trim,.4+.4*uv.y)*(1.2+.9*id)*fl*uLamp; base=mix(vec3(.05,.06,.09),shade,.2); col0=gl*(1.-m); }
    if(pat>=22&&pat<=24||pat==26){ q=vW; vec2 gb=(vW.xz-uGroundB.xy)/uGroundB.z*.5+.5; gb.y=1.-gb.y; gao=mix(1.,texture2D(tGround,gb).r,uGroundB.w*step(0.,gb.x)*step(gb.x,1.)*step(0.,gb.y)*step(gb.y,1.)); }
    if(pat==22){ vec2 ci; float e; vec2 cp=q.xz*vec2(3.5,4.4)+.35*vec2(vn(q*.7),vn(q*.7+5.)); vo(cp,ci,e); float n=h21(ci+3.); float f=fbm(q*5.); float stn=smoothstep(.02,.16+fwidth(e),e); base=mix(base*.42,mix(base,trim,n)*(.72+.45*f),stn); hgt=(smoothstep(.0,.45,e)*.028+f*.012)*smoothstep(0.,.5,far); float wet=smoothstep(.52,.68,fbm(vec3(q.xz*.35,2.)))*(1.-stn*.6); rough=mix(.8,.12,wet); base*=mix(1.,.55,wet); ao*=mix(.55,1.,stn); base=mix(base,uGround*.9,smoothstep(.55,.8,fbm(vec3(q.xz*.6,8.)))*.5); }
    if(pat==23){ float big=fbm(vec3(q.xz*.16,1.)),f=fbm(vec3(q.xz*1.4,2.)); float rp=sin((q.x*.55+q.z)*9.+big*22.+f*5.); float pool=smoothstep(.59,.615,big+f*.05); base=mix(base,trim,smoothstep(.2,.8,fbm(vec3(q.xz*.45,6.)))*.8+.2*f); base*=.84+.1*rp*(1.-pool)*far; hgt=(rp*.012+f*.03)*(1.-pool)*far; rough=mix(mix(.75,.42,smoothstep(.46,.56,big)),.045,pool); base*=mix(1.,.7,smoothstep(.45,.6,big)); float dp=smoothstep(.61,.72,big+f*.05); base=mix(base,mix(vec3(.10,.30,.33),shade*.3,dp),pool); base+=vec3(.5,.42,.36)*smoothstep(.012,.0,abs(big+f*.05-.603))*.5; hgt+=pool*(.006*sin(q.x*7.+uTime*1.1+sin(q.z*5.+uTime))+.02*vn(vec3(q.xz*2.2,uTime*.5)))*far; float sh2=step(.985,h21(floor(q.xz*14.)))*far; base=mix(base,vec3(.95,.86,.78),sh2*(1.-pool)*step(length(fract(q.xz*14.)-.5),.3)); }
    if(pat==24){ float f=fbm(q*2.2),g=fbm(q*9.); base*=(.68+.5*id)*(.68+.55*f); hgt=f*.02+g*.01; float wet=smoothstep(.46,.6,fbm(vec3(q.xz*.8,3.))); rough=mix(.75,.1,wet); base*=mix(1.,.5,wet); base=mix(base,trim,smoothstep(.58,.75,fbm(q*1.6+7.))*.6*(1.-wet)); }
    if(pat==25){ base=mix(base,trim,clamp(uv.y,0.,1.)*.8); base*=.75+.5*id; through=.6; }
    if(pat==26){ float f=fbm(q*6.); base=mix(base,trim,f); hgt=f*.05; }
    if(pat==27){ q=vW; float w1=vn(vec3(q.xz*2.6,uTime*.45)),w2=vn(vec3(q.xz*7.+w1*2.,uTime*.8)); hgt=.03*w1+.011*w2; base=mix(shade,base,w1); base+=trim*smoothstep(.62,.9,w2*w1*1.7)*.5; rough=.06; }
    if(hgt!=0.){ N=bumpN(N,-vV,hgt); WN=inverseTransformDirection(N,viewMatrix); }
    ao*=gao;
  }
  vec3 key=uKeyDir; vec3 L=normalize((viewMatrix*vec4(key,0.)).xyz); vec3 sun=vec3(0.); float sh=1.;
  #if NUM_DIR_LIGHTS > 0
    L=directionalLights[0].direction; sun=directionalLights[0].color; sh=getShadowMask();
  #endif
  if(uInk>.5) L=normalize((viewMatrix*vec4(key,0.)).xyz);
  vec3 H=normalize(L+V); float nl=dot(N,L), nh=max(dot(N,H),0.), nv=max(dot(N,V),0.), fr=pow(1.-nv,4.);
  vec3 col;
  if(uInk>.5){
    if(pat==1||pat==2) shade=mix(shade,base*vec3(.93,.80,.84),.5);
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
    vec3 dif=base*(1.-metal*.92);if(pat==1||pat==2)dif*=1.12;
    vec3 amb=mix(uGround*.85,mix(uHorizon,uZenith,.55),WN.y*.5+.5)*uAmbient;
    if(pat==1||pat==2) amb*=1.55;
    float aoc=mix(ao,1.,.0); vec3 occ=mix(shade/max(base,.04)*.75,vec3(1.),aoc); occ=min(occ,1.);
    vec3 term=mix(vec3(1.),vec3(1.14,.86,.74),smoothstep(0.,.45,lit)*smoothstep(1.,.45,lit)*(pat==1||pat==2?1.:.35));
    col=dif*(sun*lit*term*.92+amb*occ*aoc);
    // spec
    float f0=metal>.4?1.:.045; vec3 F0=mix(vec3((float(pat)>21.5&&float(pat)<24.5||float(pat)>26.5)?mix(.30,.045,smoothstep(.05,.3,rough)):.045),base,metal); vec3 R=reflect(-WV,WN); vec3 F=F0+(1.-F0)*fr*(1.-rough*.7);
    float so=mix(1.,clamp(ao*1.5-.15,0.,1.),.9)*mix(1.,.35,step(13.5,float(pat))*(1.-metal)*step(.3,rough));
    col+=env(R,rough)*F*so*mix(.6,1.,metal)*uAmbient*(pat==1||pat==2?.35:1.);
    col+=sun*F0*ggx(nh,rough)*max(nl,0.)*sh*so*.5*(pat==1?.5:1.);
    if(pat==6){ vec3 T=normalize(cross(N,vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]))); T=normalize(cross(T,N)); float th=dot(T,H)+.10*sin(uv.x*19.)+.05*sin(uv.x*57.); float hs=pow(max(1.-th*th,0.),70.)*smoothstep(-.1,.5,nl+.25); col+=trim*(sun*sh*.34+amb*.2)*hs*ao; }
    if(pat==3||pat==11||pat==10) col+=base*fr*.35*(amb+sun*.15)*ao;
    col+=uRim*uRimK*pow(1.-nv,3.2)*smoothstep(-.35,.6,WN.y+.2)*ao*(pat>=14?.12:pat==1?.35:.8)*(.25+.75*max(0.,-dot(normalize(vec3(L.x,0.,L.z)),normalize(vec3(N.x,0.,N.z)))*.5+.5));
    if(pat==8) col=base*(2.2+uGlow*2.); if(pat==9){ col=mix(col,base*.6+env(R,.05)*1.1,.7); col+=sun*pow(nh,220.)*3.; }
    vec3 fc=face.rgb*(sun*mix(.42,.85,lit)+amb*.95); col=mix(col,fc,face.a);
    #if NUM_POINT_LIGHTS > 0
    for(int i=0;i<NUM_POINT_LIGHTS;i++){ vec3 l=pointLights[i].position+vV; float ds=length(l); l/=ds; float at=pow(clamp(1.-ds/max(pointLights[i].distance,.01),0.,1.),1.6)/(1.+ds*ds*.25); float n2=dot(N,l); vec3 lc=pointLights[i].color*at; vec3 bc=mix(dif,face.rgb,face.a); col+=bc*lc*smoothstep(-.25,.75,n2)*mix(.3,1.,ao)+lc*F0*ggx(max(dot(N,normalize(l+V)),0.),rough)*max(n2,0.)*so*.6; }
    #endif
    col+=col0; if(through>0.) col+=base*sun*through*smoothstep(.1,-.8,nl)*mix(.55,1.,ao);
    col=haze(col,vFogD,vW,-WV);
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
  if (d.geo) return d.geo; const g = new THREE.BufferGeometry(), P = new Uint16Array(bytes(d.P).buffer), n = d.nv, p = new Float32Array(n * 3), T = new Int16Array(bytes(d.T).buffer), uv = new Float32Array(n * 2), W = d.W && bytes(d.W), CV = d.C ? new Int8Array(bytes(d.C).buffer) : null;
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) p[i * 3 + c] = d.lo[c] + P[i * 3 + c] / 65535 * (d.hi[c] - d.lo[c]); uv[i * 2] = T[i * 2] / 4096; uv[i * 2 + 1] = T[i * 2 + 1] / 4096; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(d.N).buffer), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aInfo', new THREE.BufferAttribute(bytes(d.A), 3, false)); if (CV) g.setAttribute('aCurve', new THREE.BufferAttribute(CV, 1, true)); if (d.J) { g.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(d.J), 4, false)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); }
  const I = bytes(d.I); g.setIndex(new THREE.BufferAttribute(d.wide ? new Uint32Array(I.buffer) : new Uint16Array(I.buffer), 1));
  for (const k of 'PNTAJWIC') delete d[k];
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
// a set of scenery pieces baked into one file; piece(name) gives a mesh, many(name, matrices) gives a crowd of them
E.set = function (name) {
  const d = E_DATA(name), geo0 = E.geometry(d), own = E.sceneryUniforms(d.matTex); const m = E.scenery(d.matTex, own), sub = {};
  const piece = n => { if (sub[n]) return sub[n]; const g = new THREE.BufferGeometry(), [a, c] = d.groups[n] || (() => { throw Error('no piece ' + n); })(); const idx = geo0.index.array.subarray(a, a + c); let lo = 1e9, hi = 0; for (const i of idx) { if (i < lo) lo = i; if (i > hi) hi = i; } for (const k in geo0.attributes) { const A = geo0.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(A.array.subarray(lo * A.itemSize, (hi + 1) * A.itemSize), A.itemSize, A.normalized)); } const I = hi - lo > 65535 ? new Uint32Array(c) : new Uint16Array(c); for (let i = 0; i < c; i++) I[i] = idx[i] - lo; g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return sub[n] = g; };
  const S = { d, mat: m, u: own, geo: piece, names: Object.keys(d.groups), piece: (n, x = 0, y = 0, z = 0, ry = 0, s = 1) => { const o = new THREE.Mesh(piece(n), m); o.position.set(x, y, z); o.rotation.y = ry; if (typeof s === 'number') o.scale.setScalar(s); else o.scale.set(...s); o.castShadow = o.receiveShadow = true; o.name = n; return o; },
    many: (n, list) => { const g = piece(n), o = new THREE.InstancedMesh(g, m, list.length), D = new THREE.Object3D(); D.rotation.order = 'YXZ'; list.forEach(([x, y, z, ry = 0, s = 1, rx = 0, rz = 0], i) => { D.position.set(x, y, z); D.rotation.set(rx, ry, rz); if (typeof s === 'number') D.scale.setScalar(s); else D.scale.set(...s); D.updateMatrix(); o.setMatrixAt(i, D.matrix); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.name = n; return o; } };
  return S;
};
E.sceneryUniforms = tex => ({ tMat: { value: tex }, tFace: { value: blankTex() }, uFaceCell: { value: new THREE.Vector4(0, 0, 1, 1) }, uHull: { value: 0 }, uInk: { value: 0 }, uFade: { value: 1 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 0 }, uWet: { value: 0 }, uMode: { value: 0 }, uRes: E.res, uKeyDir: { value: new THREE.Vector3(.5, .7, .6).normalize() }, uInkLight: { value: new THREE.Color(1, 1, 1) }, uInkShade: { value: new THREE.Color(1, 1, 1) } });
E.scenery = (tex, own, side) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, side: side ?? THREE.DoubleSide, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.lights), own, E.world) }); m.extensions.derivatives = true; return m; };
E.matTexture = matTexture;
const E_DATA = n => { const d = (self.EBB_DATA || {})[n]; if (!d) throw Error('missing figure ' + n); return d; };
E.res = { value: new THREE.Vector2(1280, 720) }; E.lin = lin;
})();
