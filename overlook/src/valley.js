/* Draws the valley. Everything is flat ink: light falls in three steps, haze in six, like a silkscreened park poster.
   The land is carved from the streams in model.js, so water always runs from a fact to whatever was built on it. */
(function () {
  const T = THREE, V3 = (x, y, z) => new T.Vector3(x, y, z);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
  };
  const fbm = (x, y, o = 4) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s; };
  const ridge = (x, y) => { let a = .55, s = 0; for (let i = 0; i < 5; i++) { const n = 1 - Math.abs(noise(x, y) * 2 - 1); s += a * n * n; x = x * 2.07 + 5; y = y * 2.07 + 31; a *= .48; } return s; };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* Moods: one palette per time of day. */
  const C = h => new T.Color(h);
  const MOODS = {
    dusk:   { top: '#1f3358', mid: '#8a4f6a', low: '#f7a35c', sun: '#ffe1a0', lit: '#ffbd88', shade: '#645a86', haze: '#d9826a', river: '#e9a57c', sea: '#5a4a78', glint: '#ffd296', night: .55, dir: 0 },
    night:  { top: '#0a1230', mid: '#13244b', low: '#2f5578', sun: '#e8efff', lit: '#6f8fb8', shade: '#1b2a52', haze: '#1d3558', river: '#5f8db4', sea: '#122446', glint: '#a9c6e4', night: 1, dir: 0 },
    dawn:   { top: '#5a8fa8', mid: '#b9c3b4', low: '#fbd3a0', sun: '#fff3cf', lit: '#ffe0b4', shade: '#5f7488', haze: '#e6c9a8', river: '#f4e3c0', sea: '#7fa3ac', glint: '#fff1cf', night: .15, dir: 0 },
    day:    { top: '#3f94a8', mid: '#9ccbc2', low: '#f2ecc8', sun: '#fffbe6', lit: '#fff8dc', shade: '#6f93a0', haze: '#c9ddcb', river: '#2f86a6', sea: '#3a8ea6', glint: '#e8f6ea', night: 0, dir: 1 },
    golden: { top: '#c9773f', mid: '#eda659', low: '#ffe2a2', sun: '#fff6d2', lit: '#ffdf9c', shade: '#80605f', haze: '#f0bd7c', river: '#fff0bf', sea: '#c98a58', glint: '#fff3c8', night: .1, dir: 1 }
  };
  const COLS = ['top', 'mid', 'low', 'sun', 'lit', 'shade', 'haze', 'river', 'sea', 'glint'];

  const GL_NOISE = `
    float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
    float edge(float t,float v){float w=fwidth(v)*.75+1e-5;return smoothstep(t-w,t+w,v);}`;
  const GL_COMMON = GL_NOISE + `
    uniform vec3 uTop,uMid,uLow,uSun,uLit,uShade,uHaze,uRiver,uSea,uGlint,uDir;
    uniform float uNight,uTime,uMap,uChat;
    uniform vec4 uFire[6];
    vec3 inks(vec3 alb,float l){float b=.42*edge(.34,l)+.33*edge(.56,l)+.25*edge(.78,l);return alb*mix(uShade,uLit,b);}
    vec3 fires(vec3 col,vec3 alb,vec3 p){float g=0.;for(int i=0;i<6;i++){float d=distance(p,uFire[i].xyz);g+=uFire[i].w*(.5*step(d,4.6)+.3*step(d,9.)+.2*step(d,15.));}
      g=min(g,1.)*(.25+.75*uNight);return mix(col,alb*vec3(1.75,.86,.36)+vec3(.1,.02,0.),g*.85);}
    vec3 haze(vec3 col,float d){float f=smoothstep(120.,420.,d);f=floor(f*7.+.5)/7.;return mix(col,uHaze,f*.86);}`;

  window.Valley = function (canvas, M, opt) {
    const still = opt.still;
    const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 1, 9000);
    const U = { uTime: { value: 0 }, uMap: { value: 0 }, uChat: { value: 0 }, uNight: { value: .5 }, uDir: { value: V3(0, 1, 0) },
      uFire: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -999, 0, 0)) }, uSunMix: { value: 0 }, uDay: { value: 0 }, uPx: { value: 1 } };
    COLS.forEach(k => U['u' + k[0].toUpperCase() + k.slice(1)] = { value: C(MOODS.dusk[k]) });
    const shader = (vs, fs, u = {}, o = {}) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: GL_COMMON + fs, uniforms: Object.assign({}, U, u), extensions: { derivatives: true } }, o));

    /* ---------- land ---------- */
    const coast = z => 47 + 6 * Math.sin(z * .045 + .6) + 3.5 * Math.sin(z * .11);
    const base = (x, z) => { const d = coast(z) - x; return d < 0 ? Math.max(-7, d * .4) : .5 + 19 * (1 - Math.exp(-d / 78)) + d * .03; };
    const wild = (x, z) => {
      const d = coast(z) - x + (fbm(x * .05, z * .05) - .5) * 9;
      if (d < 0) return Math.max(-7, d * .4);
      const back = sm(-52, -118, z) * sm(4, 62, d), left = sm(98, 165, d) * .85 * sm(78, 10, z);
      return .5 + 19 * (1 - Math.exp(-d / 78)) + d * .03 + (fbm(x * .028 + 3, z * .028, 3) - .42) * 15 * sm(2, 34, d) + Math.max(back, left) * ridge(x * .017 + 1.7, z * .017 + 4.2) * 58;
    };
    const Y = {};
    for (const k in M.springs) { const [x, z] = M.springs[k].at; Y[k] = Math.min(34, wild(x, z) * .82); }
    for (const k in M.places) { const [x, z] = M.places[k].at; Y[k] = Math.max(1.4, base(x, z) * .74); }
    for (let i = 0; i < 8; i++) for (const s of M.streams) if (s.b !== 'sea') Y[s.b] = Math.min(Y[s.b], Y[s.a] - .8);

    const paths = {}, cells = new Map(), CELL = 24;
    const put = p => { const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(p); };
    const at2 = id => (M.places[id] || M.springs[id]).at;
    for (const s of M.streams) {
      const y0 = Y[s.a], y1 = s.b === 'sea' ? .08 : Y[s.b], pts = [at2(s.a), ...s.via, ...(s.b === 'sea' ? [] : [at2(s.b)])];
      const c = new T.CatmullRomCurve3(pts.map(p => V3(p[0], 0, p[1])), false, 'centripetal'), L = c.getLength(), n = Math.ceil(L / 1.1), out = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n, p = c.getPointAt(u); let y = mix(y0, y1, s.b === 'sea' ? clamp(u * 1.7) : u);
        const a = c.getTangentAt(u); p.x += a.z * Math.sin(u * L * .32) * .9 * sm(0, .15, u) * sm(1, .85, u); p.y = y; out.push(p); put(p);
      }
      paths[s.id] = { s, L, pts: out, at: u => { const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)); return out[i].clone().lerp(out[i + 1], f - i); } };
    }
    const nearWater = (x, z) => {
      let best = 1e9, w = 0, y = 0; const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get((cx + i) + ',' + (cz + j)) || []) {
        const d2 = (p.x - x) ** 2 + (p.z - z) ** 2, k = 1 / (d2 * d2 + .05); if (d2 < best) best = d2; w += k; y += k * p.y;
      }
      return [Math.sqrt(best), w ? y / w : 0];
    };
    const height = (x, z) => {
      let h = wild(x, z); const [d, wy] = nearWater(x, z);
      if (d < 22) h = mix(wy > .3 ? wy + .55 : Math.min(-.7, h), h, sm(2, wy > .3 ? 21 : 9, d));
      for (const k in M.places) { const [a, b] = M.places[k].at, r = Math.hypot(a - x, b - z); if (r < 13) h = mix(Y[k] + .7, h, sm(6, 13, r)); }
      if (d < 2.6 && wy > .3) h = Math.min(h, wy - 1.1 + 1.6 * sm(1, 2.6, d));
      return h;
    };
    const N = opt.small ? 190 : 264, X0 = -205, Z0 = -185, W = 298, st = W / N, H = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = height(X0 + i * st, Z0 + j * st);
    const hAt = (x, z) => {
      const f = clamp((x - X0) / st, 0, N - .001), g = clamp((z - Z0) / st, 0, N - .001), i = f | 0, j = g | 0, u = f - i, v = g - j, k = j * (N + 1) + i;
      return mix(mix(H[k], H[k + 1], u), mix(H[k + N + 1], H[k + N + 2], u), v);
    };
    const SUNS = [V3(.6, .27, -.75).normalize(), V3(-.62, .62, .48).normalize()];
    {
      const g = new T.BufferGeometry(), n = N + 1, pos = new Float32Array(n * n * 3), sh = new Float32Array(n * n * 2), ix = [];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, x = X0 + i * st, z = Z0 + j * st, y = H[k]; pos.set([x, y, z], k * 3);
        SUNS.forEach((s, q) => { let lit = 1; for (let a = 1; a < 26; a++) { const r = a * a * .16 + a * .9; const o = hAt(x + s.x * r, z + s.z * r) - (y + .3 + s.y * r); if (o > 0) { lit = Math.min(lit, 1 - clamp(o / 1.6)); if (lit <= 0) break; } } sh[k * 2 + q] = lit; });
        if (i < N && j < N) ix.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSh', new T.BufferAttribute(sh, 2)); g.setIndex(ix); g.computeVertexNormals();
      scene.add(new T.Mesh(g, shader(`attribute vec2 aSh;varying vec3 vP,vN;varying vec2 vS;varying float vD;
        void main(){vP=position;vN=normal;vS=aSh;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`, `
        uniform float uSunMix;varying vec3 vP,vN;varying vec2 vS;varying float vD;
        void main(){
          vec3 n=normalize(vN);float w=fb(vP.xz*.09),w2=fb(vP.xz*.022+7.),h=vP.y;
          vec3 alb=mix(vec3(.62,.66,.36),vec3(.74,.72,.42),edge(.5,w2+w*.25));
          alb=mix(alb,vec3(.36,.50,.34),edge(.53,w2*.75+w*.35)*step(h,30.));
          alb=mix(alb,vec3(.62,.50,.44),max(edge(.30,1.-n.y+w*.1)*step(6.,h),edge(27.,h+w*9.)));
          alb=mix(alb,vec3(.96,.95,.92),edge(39.,h+w*13.-(1.-n.y)*10.));
          alb=mix(alb,vec3(.90,.78,.55),1.-edge(1.25,h+w*.9));
          float s=mix(vS.x,vS.y,uSunMix),l=(dot(n,uDir)*.62+.42)*mix(.42,1.,s);
          vec3 col=inks(alb,l);
          col=mix(col,alb*vec3(1.35,.52,.24),uChat*(.35+.3*edge(.5,w))*smoothstep(-1.,2.,h));
          col=haze(fires(col,alb,vP),vD);
          float c=h/2.5,cw=fwidth(c),line=1.-smoothstep(cw*.5,cw*1.5,abs(fract(c-.5)-.5)),c5=h/12.5,w5=fwidth(c5),line5=1.-smoothstep(w5*.9,w5*2.1,abs(fract(c5-.5)-.5));
          vec3 paper=vec3(.955,.93,.845);paper=mix(paper,vec3(.83,.88,.74),edge(.53,w2*.75+w*.35)*step(h,30.)*step(1.2,h));paper*=mix(.93,1.,edge(.5,dot(n,normalize(vec3(-.6,.7,-.4)))));
          paper=mix(paper,vec3(.72,.50,.33),max(line*.5,line5*.85));
          gl_FragColor=vec4(mix(col,paper,uMap),1.);}`, { uSunMix: U.uSunMix })));
    }

    /* ---------- sky and sea ---------- */
    const sky = new T.Mesh(new T.SphereGeometry(7000, 32, 20), shader(`varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `
      varying vec3 vD;
      void main(){
        vec3 d=normalize(vD);float e=d.y,az=atan(d.x,-d.z);
        float t=clamp(e*2.1,0.,1.),q=(floor(t*11.)+edge(.5,fract(t*11.))*0.)/11.;
        vec3 col=mix(uLow,uMid,smoothstep(0.,.42,q));col=mix(col,uTop,smoothstep(.32,1.,q));
        vec3 sd=normalize(mix(vec3(.40,.103,-.88),vec3(.30,.34,-.88),smoothstep(-.7,.4,uDir.z)));
        float a=acos(clamp(dot(d,sd),-1.,1.));
        col=mix(col,uSun,(.16*(1.-edge(.34,a))+.18*(1.-edge(.2,a))+.2*(1.-edge(.115,a)))*(1.-uNight*.55));
        col=mix(col,uSun,1.-edge(mix(.062,.034,uNight),a));
        float cl=fb(vec2(az*2.6+uTime*.004,e*17.))*.75+vn(vec2(az*9.,e*40.))*.18;
        float band=smoothstep(.03,.1,e)*smoothstep(.5,.2,e);
        col=mix(col,mix(uLow,uSun,.45),edge(.53,cl*band+.02)*.75);col=mix(col,mix(uMid,uHaze,.5),edge(.6,cl*band+.02)*.6);
        vec2 g=vec2(az,e)*95.;vec2 id=floor(g);float r=h21(id);vec2 o=fract(g)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.7;
        col=mix(col,vec3(1.,.97,.88),step(.968,r)*(1.-smoothstep(.05,.1,length(o)*(1.6-r*.6)))*smoothstep(.06,.3,e)*uNight*uNight);
        for(int i=0;i<3;i++){float k=float(i);float m=smoothstep(.75-k*.1,-.5,az);
          float hh=.012+m*(.115-k*.034)*(.35+fb(vec2(az*(2.6+k*1.7)+k*9.,k))*1.25)+(1.-m)*.02*max(0.,fb(vec2(az*4.+k*5.,2.))-.42+k*.02);
          vec3 rc=mix(uHaze,mix(uShade,uMid,.45),.22+k*.2);col=mix(rc,col,edge(hh,e));}
        gl_FragColor=vec4(mix(col,vec3(.955,.93,.845),uMap),1.);}`, {}, { side: T.BackSide, depthWrite: false }));
    sky.renderOrder = -2; scene.add(sky);
    {
      const g = new T.PlaneGeometry(14000, 14000); g.rotateX(-Math.PI / 2);
      const m = new T.Mesh(g, shader(`varying vec3 vP;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`, `
        varying vec3 vP;varying float vD;
        void main(){
          vec3 v=normalize(vP-cameraPosition);float far=smoothstep(90.,900.,vD);far=floor(far*8.)/8.;
          vec3 col=mix(uSea,mix(uLow,uSea,.25),far);
          float coast=47.+6.*sin(vP.z*.045+.6)+3.5*sin(vP.z*.11),out_=vP.x-coast;
          float r=vn(vec2(vP.x*.06-uTime*.1,vP.z*.55))*.6+vn(vec2(vP.x*.15+uTime*.12,vP.z*1.3))*.4;
          vec2 s=normalize(vec2(.36,-.88)),vv=normalize(v.xz);float a=acos(clamp(dot(vv,s),-1.,1.));
          float gl=smoothstep(.34,.0,a);float n2=vn(vec2(vP.x*.012,vP.z*.05-uTime*.25))*.5+r*.5;
          col=mix(col,uGlint,edge(.80-gl*.42,mix(r,n2,smoothstep(150.,600.,vD)))*(.35+.65*gl)*step(.01,gl+.12));
          float foam=edge(.55,sin(out_*.9-uTime*.55+vn(vP.xz*.12)*5.)*.5+.5)*smoothstep(11.,1.,out_)*step(-3.,out_);
          col=mix(col,mix(uGlint,uSea,.35),foam*.55);
          vec3 alb=vec3(.55);col=fires(col,alb,vP);
          col=mix(col,vec3(.9,.36,.18),uChat*.25*smoothstep(160.,0.,out_));
          vec3 map=vec3(.68,.83,.86);map=mix(map,vec3(.60,.77,.82),edge(.5,sin(out_*.32)*.5+.5)*smoothstep(46.,0.,out_)*.7);
          gl_FragColor=vec4(mix(col,map,uMap),1.);}`));
      m.position.y = 0; scene.add(m);
    }

    /* ---------- streams ---------- */
    const SI = {}; M.streams.forEach((s, i) => SI[s.id] = i); const NS = M.streams.length;
    const flow = { dye: new Float32Array(NS), clean: new Float32Array(NS), wet: new Float32Array(NS).fill(1), hi: new Float32Array(NS) };
    {
      const pos = [], uv = [], ed = [], ix = []; let b = 0;
      M.streams.forEach((s, e) => {
        const p = paths[s.id], n = p.pts.length, w0 = M.springs[s.a] ? .7 : 1.25, w1 = s.b === 'sea' ? 3 : 1.6;
        p.pts.forEach((q, i) => {
          const a = p.pts[Math.max(0, i - 1)], c = p.pts[Math.min(n - 1, i + 1)], dx = c.x - a.x, dz = c.z - a.z, l = Math.hypot(dx, dz) || 1, u = i / (n - 1), w = mix(w0, w1, u);
          for (const k of [-1, 1]) { pos.push(q.x - dz / l * w * k, q.y + .06 + e * .003, q.z + dx / l * w * k); uv.push(u, k); ed.push(e + (s.b === 'sea' ? .3 : 0), p.L); }
          if (i < n - 1) { const o = b + i * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
        }); b += n * 2;
      });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aE', new T.Float32BufferAttribute(ed, 2)); g.setIndex(ix);
      scene.add(new T.Mesh(g, shader(`attribute vec2 aE;uniform float uDye[${NS}],uClean[${NS}],uWet[${NS}],uHi[${NS}];varying vec2 vU;varying vec4 vF;varying float vL,vD,vSea;varying vec3 vP;
        void main(){int e=int(aE.x+.5);vSea=step(.2,fract(aE.x));vU=uv;vF=vec4(uDye[e],uClean[e],uWet[e],uHi[e]);vL=aE.y;vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vD=length(m.xyz);gl_Position=projectionMatrix*m;}`, `
        varying vec2 vU;varying vec4 vF;varying float vL,vD,vSea;varying vec3 vP;
        void main(){
          float s=vU.x*vL,wob=vn(vec2(s*.8,vU.y*2.+uTime*.6))*.05;
          vec3 col=uRiver;float dash=edge(.63,vn(vec2(s*.42-uTime*1.5,vU.y*2.4+vL)));
          col=mix(col,mix(uRiver,uGlint,.75),dash*.8);col=mix(col,uSea,edge(.74,abs(vU.y))*.35);
          float dy=(1.-edge(vF.x*1.08-wob,vU.x))*step(.001,vF.x)*(1.-(1.-edge(vF.y*1.08-wob,vU.x))*step(.001,vF.y));
          vec3 rust=mix(vec3(.80,.20,.10),vec3(.98,.42,.18),dash);
          vec3 hi=mix(vec3(.25,.80,.78),vec3(.85,1.,.92),dash);col=mix(col,hi,(1.-edge(vF.w*1.08-wob,vU.x))*step(.001,vF.w));
          col=mix(col,rust,dy);
          col=fires(col,vec3(.7),vP);
          vec3 bed=vec3(.55,.45,.36)*mix(uShade,uLit,.55);bed=mix(bed,bed*.82,edge(.6,vn(vec2(s*1.3,vU.y*3.))));
          float wet=1.-edge(vF.z*1.08-wob,vU.x);if(vF.z>.999)wet=1.;col=mix(bed,col,wet);
          col=haze(col,vD);
          vec3 map=mix(vec3(.24,.55,.68),vec3(.82,.25,.12),dy);
          gl_FragColor=vec4(mix(col,map,uMap),1.-vSea*edge(.62-abs(vU.y)*.12+wob,vU.x));}`, { uDye: { value: flow.dye }, uClean: { value: flow.clean }, uWet: { value: flow.wet }, uHi: { value: flow.hi } }, { side: T.DoubleSide, transparent: true })));
    }

    /* ---------- things standing on the land ---------- */
    const solid = shader(`attribute vec3 color;varying vec3 vN,vP,vC;varying float vD;
      void main(){vec4 p=vec4(position,1.);vec3 n=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
      #endif
      vC=color;vec4 w=modelMatrix*p;vN=normalize(mat3(modelMatrix)*n);vP=w.xyz;vec4 m=viewMatrix*w;vD=length(m.xyz);gl_Position=projectionMatrix*m;}`, `
      varying vec3 vN,vP,vC;varying float vD;
      void main(){vec3 n=normalize(vN);float l=dot(n,uDir)*.6+.46;vec3 col=inks(vC,l);
        float win=step(1.5,vC.r);col=mix(col,vec3(1.,.80,.42),win*max(.15,uNight));
        col=mix(col,vC*vec3(1.3,.5,.24),uChat*.45*(1.-win));
        col=haze(fires(col,min(vC,1.),vP),vD);
        vec3 ink=mix(vec3(.30,.24,.20),vec3(.52,.62,.42),step(vC.r+.04,vC.g));
        gl_FragColor=vec4(mix(col,ink,uMap),1.);}`, {}, { side: T.DoubleSide });
    const paint = (g, hex, m) => { g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); g.computeVertexNormals(); const c = Array.isArray(hex) ? hex : C(hex).toArray(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
    const merge = gs => { const o = new T.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const L = gs.reduce((s, g) => s + g.attributes[k].array.length, 0), a = new Float32Array(L); let i = 0; gs.forEach(g => { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); o.setAttribute(k, new T.BufferAttribute(a, 3)); } return o; };
    const tr = (x, y, z, ry = 0, s = 1) => new T.Matrix4().compose(V3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V3(s, s, s));
    const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0) => new T.BoxGeometry(w, h, d).applyMatrix4(tr(x, y, z, ry));
    const gable = (w, h, d, y) => { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, y, -d / 2); };

    const roofs = ['#b4512f', '#8f3f2c', '#c97a3a', '#55656b', '#a85f3f'], town = {}, cabins = [];
    for (const k in M.places) {
      const P = M.places[k], [px, pz] = P.at, spots = []; let tries = 0;
      while (spots.length < P.homes && tries++ < 400) {
        const a = rnd() * 6.283, r = 3.6 + rnd() * 4.6, x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
        if (nearWater(x, z)[0] < 3 || spots.some(s => Math.hypot(s.x - x, s.z - z) < 3.5) || coast(z) - x < 4) continue;
        spots.push(V3(x, hAt(x, z), z));
      }
      spots.forEach((s, i) => {
        const m = tr(s.x, s.y - .2, s.z, Math.round(rnd() * 3) * .5 + .3, i ? .92 + rnd() * .3 : 1.35), roof = roofs[(i + k.length) % roofs.length];
        cabins.push(paint(box(2.1, 1.5, 2.7, 0, .75), '#efe2c6', m), paint(gable(2.7, 1.35, 3.1, 1.5), roof, m), paint(box(.36, 1, .36, .6, 2.6, .6), '#8a7466', m));
        for (const z of [-.7, .7]) for (const x of [-1.07, 1.07]) cabins.push(paint(box(.03, .55, .5, x, .9, z), [2, 1.5, .8], m));
        cabins.push(paint(box(.6, .55, .03, 0, .9, 1.37), [2, 1.5, .8], m));
      });
      const fs = spots.length ? null : 0; let fx = px, fz = pz; tries = 0;
      do { const a = rnd() * 6.283; fx = px + Math.cos(a) * 3.9; fz = pz + Math.sin(a) * 3.9; } while (tries++ < 200 && (nearWater(fx, fz)[0] < 2.6 || spots.some(s => Math.hypot(s.x - fx, s.z - fz) < 2.9)));
      town[k] = { spots, fire: V3(fx, hAt(fx, fz), fz), y: Y[k] };
      cabins.push(paint(new T.CylinderGeometry(.55, .95, 1.1, 7), '#857a74', tr(fx, town[k].fire.y + .4, fz)));
    }
    // springs: a ring of stones round each source
    for (const k in M.springs) { const [x, z] = M.springs[k].at; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .3; cabins.push(paint(new T.DodecahedronGeometry(.62 + (i % 3) * .2), '#a99c90', tr(x + Math.cos(a) * 2.2, Y[k] + .2, z + Math.sin(a) * 2.2, a))); } }
    scene.add(new T.Mesh(merge(cabins), solid));

    {
      const g = merge([paint(new T.ConeGeometry(1, 2.5, 6), '#3f6a4c', tr(0, 2, 0)), paint(new T.ConeGeometry(.72, 1.9, 6), '#4a7a55', tr(0, 3.3, 0)), paint(new T.CylinderGeometry(.16, .2, 1, 5), '#6a4d3b', tr(0, .4, 0))]);
      const list = []; let t = 0; const want = opt.small ? 1500 : 3000;
      while (list.length < want && t++ < 60000) {
        const x = -170 + rnd() * 222, z = -130 + rnd() * 232, w = fbm(x * .035 + 2, z * .035 + 8, 3); if (w < .43 + rnd() * .14) continue;
        const y = hAt(x, z), [d] = nearWater(x, z); if (y < 2 || y > 31 || d < 3.6) continue;
        if (Object.values(M.places).some(p => Math.hypot(p.at[0] - x, p.at[1] - z) < 10)) continue;
        list.push(tr(x, y - .1, z, rnd() * 6, .55 + rnd() * .6));
      }
      const I = new T.InstancedMesh(g, solid, list.length); list.forEach((m, i) => I.setMatrixAt(i, m)); I.frustumCulled = false; scene.add(I);
    }

    /* gates, boats, keeper */
    const GATE = { website: ['website-qbr', .2], halcyon: ['halcyon-sea', .34], bramble: ['bramble-sea', .3], tickets: ['tickets-sea', .36], qbr: ['qbr-sea', .34] };
    const gates = {};
    for (const k in GATE) {
      const [id, u] = GATE[k], p = paths[id], c = p.at(u), d = p.at(u + .03).sub(p.at(u - .03)), ry = Math.atan2(d.x, d.z), g = new T.Group(); g.position.copy(c); g.rotation.y = ry;
      const wood = '#7a4a33'; g.add(new T.Mesh(merge([paint(box(.5, 4.4, .5, -2.9, 1.2), wood), paint(box(.5, 4.4, .5, 2.9, 1.2), wood), paint(box(7, .5, .6, 0, 3.5), '#93593b'), paint(box(7.6, .24, 1, 0, 3.9), '#b4512f')]), solid));
      const door = new T.Mesh(merge([-2, -1, 0, 1, 2].map(i => paint(box(.94, 1.7, .22, i * .98, .5), i % 2 ? '#c98d55' : '#b87a48'))), solid); g.add(door);
      const kp = new T.Group(); kp.add(new T.Mesh(merge([paint(new T.ConeGeometry(.62, 2, 8), '#2f5d62', tr(0, 1, 0)), paint(new T.SphereGeometry(.38, 8, 6), '#e8c29a', tr(0, 2.2, 0)), paint(new T.ConeGeometry(.6, .4, 8), '#54432f', tr(0, 2.6, 0)), paint(box(.36, .46, .36, .9, 1.3), [2, 1.5, .8]), paint(box(.7, .1, .1, .5, 1.6), '#2f5d62')]), solid));
      kp.position.set(4.3, .7, 0); kp.scale.setScalar(.001); g.add(kp); scene.add(g);
      gates[k] = { door, kp, lift: 0, to: 0, keep: 0, path: p, u };
    }
    const boatGeo = () => {
      const hull = new T.CylinderGeometry(.95, .55, .8, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 2.1), s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(1.9, 0), new T.Vector2(0, 3.3)]), s2 = new T.Shape([new T.Vector2(0, 0), new T.Vector2(-1.1, .1), new T.Vector2(0, 2.5)]);
      return merge([paint(hull, '#a2452b', tr(0, .4, 0)), paint(box(.14, 3.9, .14, 0, 2.3, .2), '#5a3d2c'), paint(new T.ShapeGeometry(s).rotateY(Math.PI / 2), '#f6ecd2', tr(0, .95, .12)), paint(new T.ShapeGeometry(s2).rotateY(Math.PI / 2), '#e9b45f', tr(0, 1, .3))]);
    };
    const BG = boatGeo(), fleet = [];
    const boat = (k, u, go) => { const m = new T.Mesh(BG, solid), b = { k, m, u, go, path: gates[k].path, end: gates[k].path.s.b === 'sea' }; m.scale.setScalar(1.05); scene.add(m); fleet.push(b); return b; };
    const drift = V3();
    const sail = (b, dt, t) => {
      if (b.go) b.u += dt * b.go / b.path.L * (b.u > 1 ? 1.25 : 1);
      if (b.hold != null && b.u >= b.hold) { b.u = b.hold; b.go = 0; b.hold = null; if (b.then) b.then(b); }
      if (b.u >= 1 && b.path.s.b !== 'sea') { b.path = paths[M.streams.find(s => s.a === b.path.s.b && s.b === 'sea').id]; b.u = 0; }
      const out = Math.max(0, b.u - 1) * b.path.L; b.path.at(Math.min(b.u, 1), drift); const p = b.path.at(Math.min(b.u, 1)), q = b.path.at(Math.min(b.u, 1) - .02);
      const d = p.clone().sub(q).setY(0).normalize(), a = clamp(out / 60); const hd = d.lerp(V3(.86, 0, -.5), a).normalize();
      b.m.position.set(p.x + (out ? hd.x * out : 0), Math.max(p.y, .05) + Math.sin(t * 1.4 + b.u * 9) * .08, p.z + (out ? hd.z * out : 0)); b.m.rotation.set(0, Math.atan2(hd.x, hd.z), Math.sin(t * 1.1 + b.u * 5) * .05);
      if (out > 420) { scene.remove(b.m); fleet.splice(fleet.indexOf(b), 1); }
    };
    [[70, -120, .5], [120, -40, 2], [96, 30, 1.2]].forEach(([x, z, r]) => { const m = new T.Mesh(BG, solid); m.position.set(x, .05, z); m.rotation.y = r; m.scale.setScalar(1.1); m.userData.idle = 1; scene.add(m); });

    /* ---------- fires, smoke, lights ---------- */
    const quad = () => { const g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); return g; };
    const bill = `vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));`;
    const flame = `
      float body(vec2 p,float k){float y=p.y/k;if(y<0.||y>1.)return 0.;float wb=(vn(vec2(vPh*9.+y*2.6-uTime*2.1,vPh*31.))-.5)*y*1.1;float w=.60*k*pow(y+.02,.42)*pow(1.-y,.72)*1.25;return 1.-smoothstep(-.02,.02,abs(p.x+wb*k)-w);}`;
    const F6 = Array.from({ length: 6 }, () => ({ k: null, on: 0, to: 0, p: V3(0, -999, 0) }));
    const fa = new T.InstancedBufferAttribute(new Float32Array(24), 4); fa.setUsage(T.DynamicDrawUsage);
    {
      const g = quad(); g.setAttribute('aF', fa); g.instanceCount = 6;
      const f = new T.Mesh(g, shader(`attribute vec4 aF;varying vec2 vQ;varying float vPh,vOn;void main(){${bill}vPh=fract(aF.x*.137+aF.z*.311);vOn=aF.w;vQ=vec2(position.x*2.,position.y+.5)*vec2(1.6,1.6)-vec2(0.,.3);
        vec3 p=aF.xyz+rt*position.x*13.+vec3(0.,(position.y+.5)*13.-2.4+1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(aF.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`, `
        varying vec2 vQ;varying float vPh,vOn;${flame}
        void main(){vec2 p=vQ/max(vOn,.05)*1.35;float a=body(p,1.),b=body(p-vec2(0.,.03),.66),c=body(p-vec2(0.,.05),.36);
          float r=length(vQ-vec2(0.,.32));float halo=(.13*(1.-edge(.95,r))+.15*(1.-edge(.64,r)))*uNight*vOn;
          vec3 col=vec3(1.,.55,.22);float al=halo;col=mix(col,vec3(.91,.27,.10),a);al=max(al,a);col=mix(col,vec3(1.,.62,.15),b);col=mix(col,vec3(1.,.94,.70),c);
          gl_FragColor=vec4(mix(col,vec3(.83,.22,.10),uMap),al);}`, {}, { transparent: true, depthWrite: false })); f.frustumCulled = false; f.renderOrder = 5; scene.add(f);
      const g2 = quad(); g2.setAttribute('aF', fa); g2.instanceCount = 6;
      const s = new T.Mesh(g2, shader(`attribute vec4 aF;varying vec2 vQ;varying float vPh,vOn;void main(){${bill}vPh=fract(aF.x*.137+aF.z*.311);vOn=aF.w;vQ=uv;
        vec3 p=aF.xyz+rt*(position.x*18.+uv.y*uv.y*7.)+vec3(0.,uv.y*34.+4.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(aF.w<.01)gl_Position=vec4(2.,2.,2.,1.);}`, `
        varying vec2 vQ;varying float vPh,vOn;
        void main(){float y=vQ.y,x=(vQ.x-.5)*2.;x+=(vn(vec2(y*4.-uTime*.35,vPh*40.))-.5)*.75*y;float w=.07+.42*y+.16*vn(vec2(y*9.-uTime*.8,vPh*9.+sign(x)));
          float in_=1.-edge(w,abs(x));float fade=floor((1.-y)*5.)/5.;gl_FragColor=vec4(mix(mix(uHaze,uLow,.35),uShade,.25),in_*fade*.62*vOn*(1.-uMap));}`, {}, { transparent: true, depthWrite: false })); s.frustumCulled = false; s.renderOrder = 4; scene.add(s);
    }
    {
      // One working day: 960 messages. The first seven are the ones that needed a person.
      const keys = Object.keys(M.places), loud = ['launch', 'website', 'halcyon', 'qbr', 'tickets', 'pricing', 'bramble'], A = new Float32Array(M.day.all * 4), Q = [];
      for (let i = 0; i < M.day.all; i++) {
        let x, z, t = 0; do { const p = M.places[i < 7 ? loud[i] : keys[Math.floor(rnd() * keys.length)]].at, a = rnd() * 6.283, r = Math.pow(rnd(), .7) * (i < 7 ? 6 : 30); x = p[0] + Math.cos(a) * r; z = p[1] + Math.sin(a) * r; } while (t++ < 40 && (hAt(x, z) < 1.2 || nearWater(x, z)[0] < 2 || Q.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (i < 7 ? 400 : 1.6))));
        Q.push([x, z]); A.set([x, hAt(x, z), z, i < 7 ? 1 : 0], i * 4);
      }
      const g = quad(); g.setAttribute('aF', new T.InstancedBufferAttribute(A, 4)); g.instanceCount = M.day.all;
      const m = new T.Mesh(g, shader(`attribute vec4 aF;uniform float uDay,uChat;varying vec2 vQ;varying float vPh,vS;void main(){${bill}vPh=fract(aF.x*.137+aF.z*.311);
        float on=max(uChat,aF.w*uDay)*smoothstep(0.,.35,uChat*1.35-vPh*.35+aF.w*uDay);vS=on;float s=mix(3.6,8.5,aF.w*(1.-uChat))*on;vQ=vec2(position.x*2.,position.y+.5)*1.15;
        vec3 p=aF.xyz+rt*position.x*s+vec3(0.,(position.y+.5)*s,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(on<.02)gl_Position=vec4(2.,2.,2.,1.);}`, `
        varying vec2 vQ;varying float vPh,vS;${flame}void main(){float a=body(vQ,1.),b=body(vQ,.62),c=body(vQ,.32);if(a<.02)discard;vec3 col=mix(mix(vec3(.91,.27,.10),vec3(1.,.62,.15),b),vec3(1.,.94,.70),c);gl_FragColor=vec4(col,a);}`, { uDay: U.uDay }, { transparent: true, depthWrite: false }));
      m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
      const pg = new T.BufferGeometry(), pp = new Float32Array(M.day.quiet * 3); for (let i = 0; i < M.day.quiet; i++) pp.set([A[(i + 7) * 4], A[(i + 7) * 4 + 1] + 1.1, A[(i + 7) * 4 + 2]], i * 3);
      pg.setAttribute('position', new T.BufferAttribute(pp, 3));
      const p = new T.Points(pg, shader(`uniform float uDay,uPx,uChat;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;vA=uDay*(1.-uChat);gl_PointSize=uPx*clamp(780./-m.z,2.,9.)*step(.02,vA);}`, `varying float vA;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(1.,.86,.55,(r<.24?1.:.22)*vA);}`, { uDay: U.uDay, uPx: U.uPx }, { transparent: true, depthWrite: false })); p.frustumCulled = false; p.renderOrder = 3; scene.add(p);
    }
    const SL = 5, lp = [], keys = Object.keys(M.places), la = new Float32Array(keys.length * SL);
    keys.forEach(k => { for (let i = 0; i < SL; i++) { const s = town[k].spots[i % town[k].spots.length]; lp.push(s.x, s.y + 4.3 + (i >= town[k].spots.length ? 1.4 : 0), s.z); } });
    const lg = new T.BufferGeometry(), laA = new T.BufferAttribute(la, 1); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('aA', laA);
    { const p = new T.Points(lg, shader(`attribute float aA;uniform float uPx,uDay,uChat;varying float vA;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;vA=aA*(1.-uChat)*(1.-uDay);gl_PointSize=uPx*clamp(2600./-m.z,11.,46.)*step(.02,vA);}`, `varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=1.-edge(.34,r);float a=max(c,(.16+.2*(1.-edge(.66,r)))*max(.35,uNight));gl_FragColor=vec4(mix(vec3(1.,.72,.30),vec3(1.,.95,.74),c),a*vA*(1.-uMap));}`, { uPx: U.uPx }, { transparent: true, depthWrite: false })); p.material.uniforms.uDay = U.uDay; p.frustumCulled = false; p.renderOrder = 4; scene.add(p); }

    /* ---------- the overlook itself: a rail and pines, close to where you stand ---------- */
    const ledge = new T.Group();
    {
      const g = [], wood = '#6b4436';
      for (let i = -5; i <= 5; i++) g.push(paint(box(.34, 3, .34, i * 3.6, -.2, 0), wood));
      g.push(paint(box(40, .34, .3, 0, 1, 0), '#80533f'), paint(box(40, .26, .24, 0, -.1, 0), wood));
      const rock = new T.PlaneGeometry(60, 14, 30, 6).rotateX(-Math.PI / 2), p = rock.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, -1.6 + noise(p.getX(i) * .5, p.getZ(i) * .6) * .7 - (p.getZ(i) < -1 ? (-1 - p.getZ(i)) * 1.4 : 0)); g.push(paint(rock, '#6d5a55'));
      // coin viewer
      g.push(paint(new T.CylinderGeometry(.2, .32, 2.6, 10), '#3d5a5e', tr(10.9, -.2, 1.2)), paint(box(1.25, .8, 1, 10.9, 1.5, 1.2), '#4c7074'), paint(new T.CylinderGeometry(.27, .32, .7, 12).rotateX(Math.PI / 2), '#2f474b', tr(10.6, 1.5, .5)), paint(new T.CylinderGeometry(.27, .32, .7, 12).rotateX(Math.PI / 2), '#2f474b', tr(11.2, 1.5, .5)));
      ledge.add(new T.Mesh(merge(g), solid));
      const pine = (x, z, s) => { for (let i = 0; i < 7; i++) g2.push(paint(new T.ConeGeometry((2.3 - i * .29) * s, 2.3 * s, 9), i % 2 ? '#2f4f42' : '#385c49', tr(x, (.6 + i * 1.32) * s - 1, z, i))); g2.push(paint(new T.CylinderGeometry(.2 * s, .3 * s, 3 * s, 6), '#4a342c', tr(x, -1, z))); }, g2 = [];
      pine(-13.5, -.6, 1.15); pine(-17.2, -1.4, 1.5); pine(14.8, -1, 1.05); ledge.add(new T.Mesh(merge(g2), solid));
    }
    scene.add(ledge);

    /* ---------- state ---------- */
    const S = { mood: 'dusk', chat: 0, day: 0, map: 0, lights: {}, dye: null, wet: { a: 1, b: 1 }, ghost: null };
    const view = { p: V3(-22, 44, 126), t: V3(6, 6, -30), fov: 34, ox: 0, oy: 0 }, want = { p: view.p.clone(), t: view.t.clone(), fov: 34, ox: 0, oy: 0 };
    const sunDir = SUNS[0].clone(), dyeT = { t: -1, clean: -1 };
    let w = 1, h = 1, clock = 0, night = .55, sunMix = 0; const stepOf = {}, STEP = 2.4;
    const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
    M.downstream(M.recall.fact).streams.forEach(s => stepOf[s.id] = s.step);

    const api = {
      state: S, want, view, town, Y, paths, gates, height: hAt,
      size(W, Hh, dpr) { w = W; h = Hh; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; U.uPx.value = dpr * Math.min(1.15, h / 800); },
      ledgeAt(p, look) { ledge.position.copy(p); ledge.rotation.y = Math.atan2(p.x - look.x, p.z - look.z); },
      fire(k, on) { let f = F6.find(f => f.k === k); if (!f) { if (!on) return; f = F6.find(f => !f.k || (f.to === 0 && f.on < .02)); if (!f) return; f.k = k; const sp = M.springs[k]; f.p.copy(sp ? V3(sp.at[0] + 3.4, Y[k] + .8, sp.at[1] + 1) : town[k].fire).setY((sp ? Y[k] : town[k].fire.y) + .7); } f.to = on ? 1 : 0; },
      keeper(k, on) { gates[k].keep = on ? 1 : 0; },
      boat(k, go, u) { return boat(k, u == null ? gates[k].u - .13 : u, go || 0); }, boatsAt: k => fleet.filter(b => b.k === k && b.u < 1),
      dyeStart() { dyeT.t = 0; dyeT.clean = -1; }, dyeClean() { dyeT.clean = 0; }, dyeReset() { dyeT.t = dyeT.clean = -1; },
      reached(step) { return dyeT.t > step * STEP * .92 && dyeT.t >= 0; }, dyeDone() { return dyeT.t > 4 * STEP; }, stepTime: STEP,
      project(v) { const p = v.clone().project(cam); return { x: (p.x * .5 + .5) * w, y: (-p.y * .5 + .5) * h, z: p.z, d: v.distanceTo(cam.position) }; },
      top(k) { return M.springs[k] ? V3(M.springs[k].at[0], Y[k] + 4, M.springs[k].at[1]) : V3(M.places[k].at[0], Y[k] + 7.5, M.places[k].at[1]); },
      snap() { view.p.copy(want.p); view.t.copy(want.t); view.fov = want.fov; view.ox = want.ox; view.oy = want.oy; },
      frame(dt, hard) {
        clock += still ? 0 : dt; const f = hard ? 1e3 : 1, k = hard ? 1e3 : 2.1;
        U.uTime.value = clock;
        view.p.lerp(want.p, 1 - Math.exp(-k * dt)); view.t.lerp(want.t, 1 - Math.exp(-k * 1.12 * dt)); view.fov = damp(view.fov, want.fov, k, dt); view.ox = damp(view.ox, want.ox, k * 1.4, dt); view.oy = damp(view.oy, want.oy, k * 1.4, dt);
        cam.fov = view.fov; cam.position.copy(view.p); if (!still) { cam.position.x += Math.sin(clock * .13) * .5 * (1 - S.map); cam.position.y += Math.sin(clock * .19) * .22; }
        const g = view.t; cam.up.set(0, 1, 0); if (Math.hypot(g.x - cam.position.x, g.z - cam.position.z) < 4) cam.up.set(0, 0, -1);
        const floor = hAt(cam.position.x, cam.position.z) + 4; if (cam.position.y < floor && cam.position.x < 50) cam.position.y = floor;
        cam.lookAt(g); cam.setViewOffset(w, h, -view.ox * w, -view.oy * h, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sky.position.copy(cam.position);
        const m = MOODS[S.mood], c = 1 - Math.exp(-1.6 * f * dt); COLS.forEach(n => U['u' + n[0].toUpperCase() + n.slice(1)].value.lerp(m._ && m._[n] || ((m._ = m._ || {})[n] = C(m[n])), c));
        night += (m.night - night) * c; U.uNight.value = night; sunMix += (m.dir - sunMix) * c; U.uSunMix.value = sunMix; sunDir.copy(SUNS[0]).lerp(SUNS[1], sunMix).normalize(); U.uDir.value.copy(sunDir);
        U.uChat.value = damp(U.uChat.value, S.chat, 1.9 * f, dt); U.uDay.value = damp(U.uDay.value, S.day, 1.9 * f, dt); U.uMap.value = damp(U.uMap.value, S.map, 3 * f, dt);
        ledge.visible = S.map < .5 && view.p.distanceTo(ledge.position) < 46;
        F6.forEach((q, i) => { q.on = damp(q.on, q.to, (q.to ? 3 : 2) * f, dt); const s = q.on * (1 - U.uChat.value) * (1 - U.uDay.value); fa.setXYZW(i, q.p.x, q.p.y, q.p.z, s); U.uFire.value[i].set(q.p.x, q.p.y, q.p.z, s); }); fa.needsUpdate = true;
        keys.forEach((n, j) => { for (let i = 0; i < SL; i++) la[j * SL + i] = damp(la[j * SL + i], i < (S.lights[n] || 0) ? 1 : 0, 3 * f, dt); }); laA.needsUpdate = true;
        for (const n in gates) { const q = gates[n]; q.to = fleet.some(b => b.go && b.hold == null && b.path === q.path && b.u > q.u - .22 && b.u < q.u + .16) ? 1 : 0; q.lift = damp(q.lift, q.to, 3 * f, dt); q.door.position.y = q.lift * 2.1; q.kp.scale.setScalar(Math.max(.001, damp(q.kp.scale.x, q.keep * 1.25, 4 * f, dt))); }
        for (const b of [...fleet]) sail(b, still && b.go ? 1 : dt, clock);
        if (dyeT.t >= 0) dyeT.t += hard ? 99 : dt; if (dyeT.clean >= 0) dyeT.clean += hard ? 99 : dt * 1.8;
        for (const id in stepOf) { const i = SI[id], a = d => d < 0 ? 0 : clamp((d - stepOf[id] * STEP) / STEP); flow.dye[i] = a(dyeT.t); flow.clean[i] = a(dyeT.clean); }
        for (const q of ['a', 'b']) { const i = SI[M.futures[q].arm]; flow.wet[i] = damp(flow.wet[i], S.wet[q], 1.1 * f, dt); if (S.wet[q] && flow.wet[i] > .99) flow.wet[i] = 1; flow.hi[i] = S.ghost === q ? Math.min(1, flow.hi[i] + dt * .55 * f) : 0; }
        R.render(scene, cam);
      }
    };
    return api;
  };
})();
