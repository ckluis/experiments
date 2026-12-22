/* wijzer: the sea behind the page. One full-screen shader, facing south, lit by the sun and moon of the hour on the dial. */
(function () {
  'use strict';
  var WZ = window.WZ;
  /* sky colours by the height of the sun, in degrees: top of the sky, then the horizon */
  var KEY = [[-18, [6, 9, 28], [14, 22, 52]], [-11, [13, 21, 62], [48, 52, 108]], [-5, [38, 52, 118], [222, 128, 110]], [-.5, [84, 122, 182], [255, 168, 104]],
    [6, [92, 164, 214], [255, 220, 164]], [18, [62, 152, 218], [205, 236, 246]], [50, [44, 138, 214], [196, 234, 248]]];
  function mix(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
  function colours(alt) {
    if (alt <= KEY[0][0]) return [KEY[0][1], KEY[0][2]];
    for (var i = 1; i < KEY.length; i++) if (alt < KEY[i][0]) { var t = (alt - KEY[i - 1][0]) / (KEY[i][0] - KEY[i - 1][0]); return [mix(KEY[i - 1][1], KEY[i][1], t), mix(KEY[i - 1][2], KEY[i][2], t)]; }
    return [KEY[6][1], KEY[6][2]];
  }
  /* everything the picture needs for one moment in one place */
  function state(d, h) {
    var ms = d.at(h), s = WZ.sky.sunAt(ms, d.place), m = WZ.sky.moonAt(ms, d.place), c = colours(s.alt);
    var ft = WZ.sky.tideAt(ms, d.place);
    return { zen: c[0], hor: c[1], sun: [Math.sin(s.ha * Math.PI / 180), s.alt], moon: [Math.sin(m.ha * Math.PI / 180), m.alt], lit: [m.lit, m.age < 180 ? 1 : -1], arc: [.5, .3], tide: [Math.max(-.15, Math.min(1.1, ft / d.place.range))] };
  }
  var FS = [
  'precision highp float;uniform vec2 res;uniform float time,tide,hy,vs;uniform vec3 zen,hor;uniform vec2 sun,moon,lit;',
  'float h2(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
  'float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}',
  'float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}',
  'vec3 sky(vec2 p,float asp,float body){',
  ' float y=clamp((p.y-hy)/(1.-hy),0.,1.);float day=smoothstep(-6.,4.,sun.y),dark=1.-smoothstep(-14.,-5.,sun.y);',
  ' vec3 c=mix(hor,zen,pow(y,.5));',
  ' vec2 d=vec2((p.x-sun.x)*asp,p.y-(hy+sun.y/80.*vs*(1.-hy)));float r=length(d);',
  ' float low=1.-smoothstep(4.,28.,sun.y);float on=smoothstep(-9.,1.,sun.y);',
  ' c+=on*vec3(1.,.55,.25)*low*.55*exp(-abs(p.x-sun.x)*asp*1.5)*exp(-y*4.2);',
  ' c+=on*vec3(1.,.86,.6)*.35*exp(-r*5.);',
  ' vec2 q=vec2(p.x*asp*2.2+time*.006,y*7.);float cl=fb(q*vec2(1.,1.5));cl=smoothstep(.52,.86,cl+.10*(1.-y))*smoothstep(.0,.16,y)*(1.-smoothstep(.55,1.,y));',
  ' vec3 cc=mix(mix(zen*1.25+.02,vec3(1.),day*.85),vec3(1.,.62,.48),low*on*.75*(1.-y));c=mix(c,cc,cl*.55);',
  ' vec2 g=p*vec2(asp,1.)*res.y/3.2;vec2 id=floor(g);float st=h2(id);float tw=.6+.4*sin(time*1.3+st*900.);',
  ' c+=body*dark*step(.9972,st)*tw*smoothstep(.05,.4,y)*(1.-cl)*smoothstep(.75,.1,length(fract(g)-.5))*vec3(.9,.95,1.);',
  ' vec2 m=vec2((p.x-moon.x)*asp,p.y-(hy+moon.y/80.*vs*(1.-hy)));float R=.026;vec2 k=m/R;float mr=length(k);',
  ' float edge=(1.-2.*lit.x)*sqrt(max(0.,1.-k.y*k.y));float ph=smoothstep(-.06,.06,(k.x*lit.y-edge));float disc=1.-smoothstep(.95,1.03,mr);',
  ' float mv=mix(1.,.35,day)*(1.-.4*cl);vec3 mc=vec3(1.,.97,.88)*(.86+.14*fb(k*2.3+3.));',
  ' c+=(1.-day)*lit.x*vec3(.55,.62,.8)*.30*exp(-length(m)*7.);c=mix(c,mc,disc*ph*mv*body);',
  ' float sd=1.-smoothstep(.0305,.0325,r);c=mix(c,mix(vec3(1.,1.,.94),vec3(1.,.98,.90),1.-low),sd*body*smoothstep(-3.,0.,sun.y+1.));',
  ' return c;}',
  'void main(){',
  ' vec2 p=gl_FragCoord.xy/res;float asp=res.x/res.y;vec3 c;',
  ' if(p.y>hy){c=sky(p,asp,1.);}else{',
  '  float z=hy/(hy-p.y+.0015);vec2 w=vec2((p.x-.5)*asp*z*1.6,z*2.4);',            /* w: a point on the water or the sand */
  '  float day=smoothstep(-7.,6.,sun.y);float lum=mix(.10+.16*lit.x*smoothstep(-2.,8.,moon.y),1.,day);float low=1.-smoothstep(4.,28.,sun.y);float on=smoothstep(-9.,1.,sun.y);',
  '  float bars=(fb(vec2(w.x*.55,w.y*.9)+4.)-.5);float ground=1.62-.62*(z-1.)*1.55+bars*.85;',      /* the beach slopes down as it goes out */
  '  float swash=.05*sin(time*.75+w.x*.7+bars*6.);float water=tide*1.55+.12+swash;float depth=water-ground;',
  '  float a=1./(1.+z*.10);vec2 wv=vec2(w.x*.9,w.y*2.6);float n=fb(wv+vec2(time*.10,-time*.32))-.5;float n2=fb(wv*vec2(2.4,3.1)-vec2(time*.2,time*.5))-.5;',
  '  vec2 rp=vec2(p.x+(n*.05+n2*.02)*a,2.*hy-p.y+(n*.22+n2*.10)*a);rp.y=max(rp.y,hy+.002);vec3 rf=sky(vec2(rp.x,hy+(rp.y-hy)*.9),asp,0.);',
  '  vec3 deep=mix(vec3(.02,.05,.13),vec3(.04,.36,.50),day);vec3 shal=mix(vec3(.05,.10,.18),vec3(.36,.74,.74),day);',
  '  vec3 bodyc=mix(shal,deep,smoothstep(.0,1.3,depth));float fr=clamp(.30+.55*smoothstep(1.,14.,z)+n*.35,0.,1.);vec3 wc=mix(bodyc,rf,fr);',
  '  float gx=abs(p.x-sun.x)*asp;float gl=smoothstep(.10,.36,n2+n*.6+.10)*exp(-gx*gx*(18.+20.*low))*on;wc+=gl*mix(vec3(1.,.97,.85),vec3(1.,.62,.32),low)*.75;',
  '  float mx=abs(p.x-moon.x)*asp;wc+=smoothstep(.08,.34,n2+n*.6+.08)*exp(-mx*mx*60.)*(1.-day)*lit.x*smoothstep(-1.,4.,moon.y)*vec3(.80,.85,.95)*.85;',
  '  vec3 dry=vec3(.93,.80,.60),wet=vec3(.62,.49,.36);float wetk=smoothstep(.62,.05,-depth);float gr=(h2(floor(gl_FragCoord.xy/1.5))-.5)*.05+(fb(w*vec2(3.,9.))-.5)*.10;',
  '  vec3 sand=(mix(dry,wet,wetk)+gr)*mix(vec3(.55,.62,1.),mix(vec3(1.),vec3(1.12,.86,.70),low),day)*lum;sand=mix(sand,rf,wetk*.2);',
  '  float cover=smoothstep(-.015,.03,depth);float foam=(1.-smoothstep(.0,.13,abs(depth-.03)))*smoothstep(.34,.62,fb(w*vec2(5.,8.)+vec2(0.,time*.25)));',
  '  float line2=(1.-smoothstep(0.,.07,abs(depth-.42-.05*sin(time*.6+w.x))))*smoothstep(.48,.66,fb(w*vec2(4.,9.)-time*.15));',
  '  c=mix(sand,wc,cover);c+=(foam*.62+line2*.4*cover)*mix(.16,.85,lum)*vec3(1.);',
  '  c=mix(c,hor,smoothstep(8.,150.,z)*.75);',
  ' }',
  ' c+=(h2(gl_FragCoord.xy+fract(time))-.5)*.012;gl_FragColor=vec4(c,1.);}'].join('\n');

  function Scene(cv) {
    var gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }), me = this;
    this.cv = cv; this.cur = null; this.goal = null; this.ok = false; this.scale = 1;
    if (!gl) return;
    function sh(t, src) { var x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ['res', 'time', 'tide', 'hy', 'vs', 'zen', 'hor', 'sun', 'moon', 'lit'].forEach(function (n) { me.u[n] = gl.getUniformLocation(pr, n); });
    this.gl = gl; this.ok = true;
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); me.ok = false; cv.style.display = 'none'; });
  }
  Scene.prototype.size = function () {
    var r = Math.min(window.devicePixelRatio || 1, 1.5) * this.scale, w = Math.round(this.cv.clientWidth * r), h = Math.round(this.cv.clientHeight * r);
    if (this.ok && w && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; this.gl.viewport(0, 0, w, h); }
  };
  Scene.prototype.aim = function (s) { this.goal = s; if (!this.cur) this.cur = JSON.parse(JSON.stringify(s)); };
  Scene.prototype.ease = function (dt) {
    var k = 1 - Math.exp(-dt * 7), c = this.cur, g = this.goal, far = 0;
    if (!c) return 0;
    for (var n in g) for (var i = 0; i < g[n].length; i++) {
      var d = g[n][i] - c[n][i];
      if (n === 'lit' && i === 1) c[n][i] = g[n][i];
      else c[n][i] += d * k;
      far = Math.max(far, Math.abs(d));
    }
    return far;
  };
  Scene.prototype.draw = function (t) {
    if (!this.ok || !this.cur) return;
    this.size();
    var g = this.gl, u = this.u, c = this.cur;
    g.uniform2f(u.res, this.cv.width, this.cv.height); g.uniform1f(u.time, t); g.uniform1f(u.tide, c.tide[0]); g.uniform1f(u.hy, .34); g.uniform1f(u.vs, this.cv.width < this.cv.height ? .42 : 1);     /* on a phone the sun stays low, clear of the words */
    g.uniform3f(u.zen, c.zen[0] / 255, c.zen[1] / 255, c.zen[2] / 255); g.uniform3f(u.hor, c.hor[0] / 255, c.hor[1] / 255, c.hor[2] / 255);
    g.uniform2f(u.sun, c.arc[0] + c.arc[1] * c.sun[0], c.sun[1]); g.uniform2f(u.moon, c.arc[0] + c.arc[1] * c.moon[0], c.moon[1]); g.uniform2f(u.lit, c.lit[0], c.lit[1]);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };
  WZ.Scene = Scene; WZ.sceneState = state;
})();
