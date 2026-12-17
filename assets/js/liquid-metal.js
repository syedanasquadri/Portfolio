var Fe=`#version 300 es
in vec2 position; void main(){ gl_Position = vec4(position,0.,1.); }`,le=`#version 300 es
precision highp float;
out vec4 o;

uniform vec2  uC;        // pill centre, device px
uniform vec2  uHalf;     // pill half-extent, device px
uniform float uT;        // seconds
uniform float uHover;    // 0..1
uniform float uPress;    // 0..1, eased
uniform vec4  uRip[3];   // xy centre (button heights, +y down), z start, w live
uniform vec4  uRipK;     // speed, ring width, decay, amplitude
uniform vec4  uRipK2;    // facet depth, facet count, crest sharpness, emission
uniform vec4  uPtr;      // xy trailing cursor, z strength, w normalised speed
uniform vec4  uPtrK;     // radius, base amplitude, speed amplitude, rim lift

#define PI 3.14159265

float sdPill(vec2 p, vec2 b, float r){
  vec2 q = abs(p) - b + r;
  return min(max(q.x,q.y),0.) + length(max(q,0.)) - r;
}

/* Expanding ring from each press, in button-height units.  Three slots so a
   quick double-tap overlaps instead of cutting the first one off.

   Two things keep it from reading as a water ripple: the wavefront is
   faceted rather than circular \u2014 its radius is modulated by angle, and the
   facets rotate as it travels \u2014 and the crest profile is a cusp rather than
   a gaussian, so it lands as a crease in sheet metal instead of a soft swell. */
float ripple(vec2 p, float t){
  float sum = 0.;
  for(int i = 0; i < 3; i++){
    if(uRip[i].w < 0.5) continue;
    float age = t - uRip[i].z;
    if(age < 0. || age > 4.) continue;
    vec2  rp = p - uRip[i].xy;
    float facet = 1. + uRipK2.x * cos(uRipK2.y * atan(rp.y, rp.x) + age * 2.1 + float(i) * 2.4);
    float x = (length(rp) - age * uRipK.x * facet) / uRipK.y;
    sum += exp(-pow(abs(x) + 1e-4, uRipK2.z)) * exp(-age * uRipK.z);
  }
  return sum;
}

/* A soft well under the cursor.  It lags behind the real pointer and swells
   with speed, so moving across the button drags the metal rather than sliding
   a static blob over it. */
float pointerW(vec2 p){
  if(uPtr.z < 0.001) return 0.;
  float d = length(p - uPtr.xy) / uPtrK.x;
  return exp(-d*d) * uPtr.z;
}
/* Displacing the sample point, not the field value, is what makes this read as
   liquid: the bands bulge and stretch around the cursor like a lens instead of
   just getting brighter under it. */
vec2 pointerWarp(vec2 p){
  float w = pointerW(p);
  if(w <= 0.) return vec2(0.);
  return normalize(p - uPtr.xy + vec2(1e-5)) * w * (uPtrK.y + uPtrK.z * uPtr.w);
}
`,ke=le+`
uniform float uBw;       // stroke half-width, device px
uniform float uE[8];     // base, hot, chroma-across, chroma-along, speed,
                         // topBias, press lift, ripple lift

/* Arc-length position around the pill, 0..1, starting at the right-hand
   extreme and running counter-clockwise.  Straight runs and caps are measured
   in real length so a highlight travels at a constant speed all the way
   round instead of stalling on the caps. */
float perim(vec2 d, float a, float r){
  float P = 4.*a + 2.*PI*r;
  float s;
  if(d.x >= a){                                   // right cap
    float th = atan(d.y, d.x - a); if(th < 0.) th += 2.*PI;
    s = (th <= PI*0.5) ? r*th : P - r*(2.*PI - th);
  } else if(d.x <= -a){                           // left cap
    float th = atan(d.y, d.x + a); if(th < 0.) th += 2.*PI;
    s = r*PI*0.5 + 2.*a + r*(th - PI*0.5);
  } else if(d.y >= 0.){                           // top run
    s = r*PI*0.5 + (a - d.x);
  } else {                                        // bottom run
    s = r*PI*1.5 + 2.*a + (d.x + a);
  }
  return s / P;
}
// periodic bump, so a highlight wraps cleanly at s = 0
float pb(float u, float w){ u = fract(u); float x = min(u, 1.-u); return exp(-(x*x)/(w*w)); }

// travelling brightness around the rim \u2014 three lobes at different speeds and
// widths, which never quite re-align, so the light keeps re-pooling
float rimHot(float s, float t){
  float v = uE[0];
  v += 0.62 * pb(s - t*uE[4],             0.075);
  v += 0.44 * pb(s + t*uE[4]*0.63 + 0.41, 0.135);
  v += 0.30 * pb(s - t*uE[4]*0.34 + 0.73, 0.200);
  return v;
}
// soft band riding the pill edge, offset per channel to fringe across the stroke
float rimBand(float sd, float off){ return 1. - smoothstep(0., uBw*1.05, abs(sd + uBw*0.55 + off)); }

void main(){
  vec2  d  = gl_FragCoord.xy - uC;
  float sd = sdPill(d, uHalf, uHalf.y);
  if(sd > uBw*2.5 || sd < -uBw*3.5){ o = vec4(0.); return; }

  /* Each channel is offset both *across* the stroke and *along* it, so the rim
     fringes red-outside / cyan-inside and its hue also drifts as a highlight
     slides past \u2014 the two together are what read as metal rather than as a
     moving white dot. */
  float a = max(uHalf.x - uHalf.y, 0.);
  float s = perim(d, a, uHalf.y);
  float top = mix(1., 0.5 + 0.5 * (d.y / uHalf.y), uE[5]);

  // pressing lifts the whole outline, and each ripple flares it again as the
  // ring sweeps past \u2014 so the rim reports the press twice, once as a step and
  // once as a wave running round the edge
  // \u2026and the stretch of outline nearest the cursor picks up a little too
  vec2  p   = vec2(d.x, -d.y) / (uHalf.y * 2.);
  float lift = 1. + uPress * uE[6] + ripple(p, uT) * uE[7]
             + pointerW(p) * uPtrK.w;

  o = vec4(vec3(
    rimBand(sd,  uE[2]) * rimHot(s + uE[3], uT),
    rimBand(sd,  0.   ) * rimHot(s,         uT),
    rimBand(sd, -uE[2]) * rimHot(s - uE[3], uT)
  ) * uE[1] * top * lift, 1.);
}`,Me=le+`
uniform float uP[21];    // tunables

float h21(vec2 p){
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  float a = h21(i), b = h21(i+vec2(1,0)), c = h21(i+vec2(0,1)), d = h21(i+vec2(1,1));
  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y) * 2. - 1.;
}
// normalised to roughly -1..1; low gain keeps the first octave dominant, which
// is what keeps the ribbons big and smooth instead of turbulent
float fbm(vec2 p, float g){
  float s = 0., a = 1., n = 0.;
  for(int i=0;i<4;i++){ s += a*vn(p); n += a; p = p*2.03 + 11.7; a *= g; }
  return s / n;
}
float fbm(vec2 p){ return fbm(p, 0.5); }

/* p is in button-height units, +y down, origin at the pill centre.

   The bands in the reference are a *family of parallel curves*: one swooping
   valley repeated up the button, dense where the light is pinched and pulled
   wide open where it is not.  So the field is built that way explicitly \u2014

       V = (y - valley(x)) * density(x)

   \u2014 rather than hoping 2-D noise happens to produce it.  Level sets of V are
   all vertical translates of the same valley curve, which is what makes the
   ribbons laminar and near-parallel; a density that varies along x is what makes
   them crowd into razor fringes at one end and open into a broad wash at the
   other.  A soft plateau over V then paints them, sampled once per
   wavelength at slightly offset heights, so every edge opens into a prism of
   width dispersion / |grad V|.                                             */

// smooth 1-D wiggle that drifts slowly with time
float wig(float x, float t, float seed){
  return vn(vec2(x,          t*0.150 + seed)) * 0.60
       + vn(vec2(x*2.07 + 4., t*0.105 + seed)) * 0.27
       + vn(vec2(x*4.30 - 7., t*0.080 + seed)) * 0.13;
}

float valleyAt(vec2 p, float t){ return wig(p.x*uP[0], t, 0.0) * uP[1]; }
float densAt  (vec2 p, float t){ return uP[2] * exp(uP[3] * wig(p.x*uP[4] + 9.0, t, 2.7)); }

float surface(vec2 p, float t){
  float V = (p.y - valleyAt(p,t)) * densAt(p,t);
  V += uP[5] * fbm(p*vec2(0.8, 1.7)*uP[6] + vec2(t*0.05, -t*0.03), uP[17]);
  return V - uP[7];
}
// One plateau per unit of V \u2014 so the density is literally bands per button height.
// A plateau rather than a step is what puts warm on the low edge and cool on
// the high edge of every ribbon.
float tone(float v){
  float u = fract(v);
  float e = uP[9], W = uP[10] * 0.5;
  return smoothstep(0.5-W-e, 0.5-W, u) * (1. - smoothstep(0.5+W, 0.5+W+e, u));
}
vec3 spec(float t){ return clamp(vec3(1.5) - abs(4.*t - vec3(3.,2.,1.)), 0., 1.); }

void main(){
  vec2  d  = gl_FragCoord.xy - uC;
  float sd = sdPill(d, uHalf, uHalf.y);
  float pill = 1. - smoothstep(-1., 1., sd);
  float S = uHalf.y * 2.;                 // button height, device px
  float t = uT;

  // rgb is premultiplied by the mask and alpha carries it, so the blur that
  // follows can normalise and keep a clean edge instead of a dark vignette
  if(uHover <= 0.0015 || pill <= 0.0015){ o = vec4(0., 0., 0., pill); return; }

  vec2  p = vec2(d.x, -d.y) / S;          // gl_FragCoord is y-up
  vec2  q = p + pointerWarp(p);           // the cursor drags the sheet

  // self-refraction: bend the lookup along the field's own slope, which piles
  // iso-lines up into folds instead of leaving them evenly spaced
  float h0 = surface(q, t);
  vec2  gp = vec2(dFdx(h0), -dFdy(h0)) * S;          // grad in p-units
  float V  = surface(q - gp * uP[8] / max(uP[2], .001), t);

  // gradient-aligned filaments: fast variation across the iso-lines, slow
  // along them, so the fine detail reads as drawn-out fibres of light
  vec2  gd = normalize(gp + vec2(1e-5));
  V += uP[13] * fbm(vec2(dot(q,gd)*uP[14], dot(q, vec2(-gd.y,gd.x))*uP[14]*0.04) + vec2(0., t*0.06));

  // press ripple: displacing the field rather than adding light means the
  // bands themselves bow outwards as the ring passes, which is what sells it
  // as a disturbance *in* the metal instead of a decal over it
  float rip  = ripple(p, t);
  float well = pointerW(p);
  V += rip * uRipK.w;

  // Real dispersion is not linear in wavelength \u2014 the blue end bends far more
  // than the red (Cauchy).  Skewing the sample offsets the same way is what
  // gives the reference its broad cool wash against a tight warm edge.
  const int N = 21;
  float mid = 1. - pow(0.5, uP[12]);
  vec3 col = vec3(0.), wsum = vec3(0.);
  for(int i=0;i<N;i++){
    float k = float(i)/float(N-1);
    vec3  w = spec(k);
    col  += w * tone(V + ((1. - pow(1. - k, uP[12])) - mid) * uP[11]);
    wsum += w;
  }
  col /= wsum;
  col = pow(col, vec3(uP[15]));

  // light envelope \u2014 the ribbons only exist where the sheet is lit, and the
  // dark upper region is bounded by the same valley curve the bands follow
  float lit = smoothstep(uP[18], uP[19], q.y - valleyAt(q, t));
  lit *= mix(1., lit, 0.55);                     // deepen the unlit crescent
  col *= uP[16] * lit;

  // the crest runs hotter, and carries a little light of its own so it stays
  // legible through the softening blur and across the unlit part of the pill
  col = col * (1. + rip * 1.15 + well * 0.60);

  o = vec4(col * pill * uHover, pill);
}`,Se=`#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uTex, uTex2;
uniform vec2 uDstTexel;   // 1 / destination size  (maps dest fragCoord -> uv)
uniform vec2 uSrcTexel;   // 1 / source size       (tap spacing)
uniform float uAdd;       // 1 to include uTex2
void main(){
  vec2 uv = gl_FragCoord.xy * uDstTexel;
  // Taps sit a quarter of a *destination* texel out, so for a 2x reduction
  // they land exactly on the four source texel centres.  Spacing them by a
  // whole source texel instead \u2014 as this did originally \u2014 skips every other
  // pixel, and any fine detail in the field folds down into low-frequency
  // moir\xE9 that no amount of subsequent blurring can remove.
  vec2 e = uDstTexel * 0.25;
  vec4 s = texture(uTex, uv + vec2(-e.x,-e.y)) + texture(uTex, uv + vec2( e.x,-e.y))
         + texture(uTex, uv + vec2(-e.x, e.y)) + texture(uTex, uv + vec2( e.x, e.y));
  s *= 0.25;
  if(uAdd > 0.5){
    vec4 r = texture(uTex2, uv + vec2(-e.x,-e.y)) + texture(uTex2, uv + vec2( e.x,-e.y))
           + texture(uTex2, uv + vec2(-e.x, e.y)) + texture(uTex2, uv + vec2( e.x, e.y));
    s.rgb += r.rgb * 0.25;
  }
  o = s;
}`,Ue=`#version 300 es
precision highp float;
out vec4 o;
uniform sampler2D uTex; uniform vec2 uTexel; uniform vec2 uDir; uniform float uR;
void main(){
  vec2 uv = gl_FragCoord.xy * uTexel;
  vec2 st = uTexel * uDir * uR;
  vec4 s = texture(uTex, uv) * 0.1964;
  s += (texture(uTex, uv + st*1.4118) + texture(uTex, uv - st*1.4118)) * 0.2969;
  s += (texture(uTex, uv + st*3.2941) + texture(uTex, uv - st*3.2941)) * 0.0944;
  s += (texture(uTex, uv + st*5.1765) + texture(uTex, uv - st*5.1765)) * 0.0104;
  o = s;
}`,Ie=le+`
uniform sampler2D uSoft, uRim, uGlow;
uniform vec2  uRes;
uniform float uGlowGain, uGlowIn, uOccl, uDim, uPunch;

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 glow = texture(uGlow, uv).rgb;

  vec2  d    = gl_FragCoord.xy - uC;
  float sd   = sdPill(d, uHalf, uHalf.y);
  float pill = 1. - smoothstep(-1., 1., sd);

  // normalised blur: dividing by the blurred coverage keeps the softened metal
  // full strength right up to the edge instead of fading into the mask
  vec4 m = texture(uSoft, uv);

  // Scrim, applied *after* the blur: knock the metal back through the middle
  // where the label sits, leaving the top and bottom at full brightness.  Doing
  // this before the blur would smear the protection away at high blur values.
  float veil = 1. - smoothstep(0.46, 0.88, abs(d.y) / uHalf.y);

  // Blurring flattens the tonal range into a wash; putting the contrast back
  // with a power curve \u2014 after the blur, so it costs no smoothness \u2014 is what
  // makes it read as poured metal rather than a soft glow.  Highlights keep
  // their level while the mid-tones drop away.
  vec3 metal = pow(max(m.rgb / max(m.a, 1e-3), 0.), vec3(uPunch));

  vec3 core = metal * pill * mix(1., uDim, veil) + texture(uRim, uv).rgb;

  // The ripple's own light is added here, after the blur, so the crease stays
  // a hard line.  Its displacement of the field still rides inside the
  // softened metal \u2014 the sheet bows, and the crest glints along the fold.
  float rip = ripple(vec2(d.x, -d.y) / (uHalf.y * 2.), uT);
  core += vec3(rip * rip) * uRipK2.w * pill * mix(1., 0.42, veil);

  // The button occludes its own bloom over the patch where its shadow falls,
  // so the drop shadow keeps its contrast even when the face is blown out.
  float sdSh = sdPill(d + vec2(0., uHalf.y * 0.62), uHalf * 0.94, uHalf.y * 0.94);
  float occl = uOccl * exp(-max(sdSh, 0.) / (uHalf.y * 0.75));

  // Bloom spills mostly outward; a little of it is allowed back inside so the
  // hot rim bleeds onto the face, as it does on the reference component.
  vec3 rgb = core + glow * uGlowGain * mix(1., uGlowIn, pill) * (1. - occl * (1. - pill));

  // premultiplied \u2014 the page's ambient pool and the button's drop shadow are
  // CSS underneath, and this layer adds light on top of them
  float a = clamp(max(rgb.r, max(rgb.g, rgb.b)), 0., 1.);
  o = vec4(min(rgb, vec3(1.)), a);
}`,se=document.getElementById("fx"),e=se.getContext("webgl2",{alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"high-performance"}),L=document.getElementById("stage"),x=document.getElementById("btn"),He=document.querySelector(".plate"),ue=window.__P={valFreq:.5,valAmp:.55,dens:2.4,densVar:2.2,densFreq:.32,wobAmp:.12,wobFreq:1.6,lift:.05,refract:.18,edge:.04,width:.46,disp:.3,skew:1.5,fineAmp:0,fineFreq:9,gamma:1,gain:1.9,octGain:.32,litLo:-.26,litHi:.1,dim:.44},Te=Object.keys(ue),ye=window.__E={base:.2,hot:.82,chromA:.42,chromS:.03,speed:.07,top:.35,press:.85,ripple:1.6},be=Object.keys(ye),B=window.__C={glow:1.95,glowR:1.3,glowIn:.3,occl:.62,soften:.24,punch:1.5},a=window.__R={speed:1.85,width:.2,decay:1.35,amp:1.35,facet:.18,lobes:6,sharp:1.15,emit:.45,ptrRad:.55,ptrAmp:.32,ptrFast:.4,ptrRim:.8,ptrLag:.0016,ptrVref:4.5};if(!e)L.classList.add("no-gl");else{let fe=function(t,r){let o=e.createShader(t);if(e.shaderSource(o,r),e.compileShader(o),!e.getShaderParameter(o,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(o)+`
`+r);return o},C=function(t){let r=e.createProgram();if(e.attachShader(r,fe(e.VERTEX_SHADER,Fe)),e.attachShader(r,fe(e.FRAGMENT_SHADER,t)),e.bindAttribLocation(r,0,"position"),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(r));let o={},H=e.getProgramParameter(r,e.ACTIVE_UNIFORMS);for(let R=0;R<H;R++){let F=e.getActiveUniform(r,R);o[F.name.replace("[0]","")]=e.getUniformLocation(r,F.name)}return{p:r,u:o}},k=function(){let t=e.createTexture();e.bindTexture(e.TEXTURE_2D,t),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let r=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,r),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0),{tex:t,fbo:r,w:0,h:0}},M=function(t,r,o){t.w===r&&t.h===o||(t.w=r,t.h=o,e.bindTexture(e.TEXTURE_2D,t.tex),Pe?e.texImage2D(e.TEXTURE_2D,0,e.RGBA16F,r,o,0,e.RGBA,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,r,o,0,e.RGBA,e.UNSIGNED_BYTE,null))},he=function(){let t=L.getBoundingClientRect(),r=x.getBoundingClientRect();P=Math.min(window.devicePixelRatio||1,2);let o=Math.max(2,Math.round(t.width*P)),H=Math.max(2,Math.round(t.height*P));(o!==g||H!==h)&&(g=o,h=H,se.width=g,se.height=h),X=r.width*P,T=r.height*P,W=(r.left-t.left)*P+X/2,z=h-((r.top-t.top)*P+T/2),M($,g,h),M(O,g,h);let R=Math.max(2,Math.ceil(g/2)),F=Math.max(2,Math.ceil(h/2));M(c,R,F),M(j,R,F),N=Math.max(1,Math.min(4,Math.round(T/ce)));let q=Math.max(2,Math.ceil(g/N)),V=Math.max(2,Math.ceil(h/N));M(w,q,V),M(J,q,V),Q=!1},b=function(t){e.bindFramebuffer(e.FRAMEBUFFER,t?t.fbo:null),e.viewport(0,0,t?t.w:g,t?t.h:h),e.drawArrays(e.TRIANGLES,0,3)},pe=function(t,r){let o=G[te];te=(te+1)%G.length,o.x=t,o.y=r,o.t=U,o.on=1},re=function(t){let r=x.getBoundingClientRect(),o=r.height;return[(t.clientX-(r.left+r.width/2))/o,(t.clientY-(r.top+r.height/2))/o]},Y=function(){me&&!oe&&(oe=!0,requestAnimationFrame(t=>{oe=!1,Ae(t)}))},Ae=function(t){let r=(t-de)/1e3;de=t;let o=Math.min(r,1/20);ge.matches||(U+=o);let H=S>A?1-Math.pow(.0012,o):1-Math.pow(12e-5,o);A+=(S-A)*H,Math.abs(S-A)<8e-4&&(A=S);let R=K>E?1-Math.pow(1e-9,o):1-Math.pow(.004,o);E+=(K-E)*R,Math.abs(K-E)<.002&&(E=K);for(let i=0;i<G.length;i++){let p=G[i];p.on&&U-p.t>4&&(p.on=0),_[i*4]=p.x,_[i*4+1]=p.y,_[i*4+2]=p.t,_[i*4+3]=p.on}let F=G.some(i=>i.on),q=1-Math.pow(a.ptrLag,o),V=(d.x-v.x)*q,xe=(d.y-v.y)*q;v.x+=V,v.y+=xe;let we=Math.min(Math.hypot(V,xe)/Math.max(o,.001)/a.ptrVref,1);I+=(we-I)*(1-Math.pow(we>I?.001:.02,o));let ae=n.over||n.press?1:0;D+=(ae-D)*(1-Math.pow(.004,o)),Math.abs(ae-D)<.002&&(D=ae),Q&&he();let ie=ge.matches&&!F&&D<.002?`${A}|${E}|${g}|${h}`:null;if(ie!==null&&ie===ve){Y();return}ve=ie;for(let i=0;i<Z.length;i++)Z[i]=ue[Te[i]];for(let i=0;i<ee.length;i++)ee[i]=ye[be[i]];let _e=Math.max(1.5,3.2*(T/516));e.useProgram(u.p),e.uniform2f(u.u.uC,W,z),e.uniform2f(u.u.uHalf,X/2,T/2),e.uniform1f(u.u.uT,U),e.uniform1f(u.u.uHover,A),e.uniform1f(u.u.uPress,E),e.uniform4fv(u.u.uRip,_),e.uniform4f(u.u.uRipK,a.speed,a.width,a.decay,a.amp),e.uniform4f(u.u.uRipK2,a.facet,a.lobes,a.sharp,a.emit),e.uniform4f(u.u.uPtr,v.x,v.y,D,I),e.uniform4f(u.u.uPtrK,a.ptrRad,a.ptrAmp,a.ptrFast,a.ptrRim),e.uniform1fv(u.u.uP,Z),b($),e.useProgram(l.p),e.uniform2f(l.u.uC,W,z),e.uniform2f(l.u.uHalf,X/2,T/2),e.uniform1f(l.u.uT,U),e.uniform1f(l.u.uBw,_e),e.uniform1f(l.u.uPress,E),e.uniform4fv(l.u.uRip,_),e.uniform4f(l.u.uRipK,a.speed,a.width,a.decay,a.amp),e.uniform4f(l.u.uRipK2,a.facet,a.lobes,a.sharp,a.emit),e.uniform4f(l.u.uPtr,v.x,v.y,D,I),e.uniform4f(l.u.uPtrK,a.ptrRad,a.ptrAmp,a.ptrFast,a.ptrRim),e.uniform1fv(l.u.uE,ee),b(O),e.useProgram(m.p),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,$.tex),e.uniform1i(m.u.uTex,0),e.uniform1f(m.u.uAdd,0),e.uniform2f(m.u.uDstTexel,1/c.w,1/c.h),e.uniform2f(m.u.uSrcTexel,1/g,1/h),b(c),e.useProgram(f.p),e.uniform1i(f.u.uTex,0),e.uniform2f(f.u.uTexel,1/c.w,1/c.h);let ne=B.soften*(T*.5)*.95;if(ne>.1){let i=Math.min(4,Math.max(1,Math.ceil(ne/3)));e.uniform1f(f.u.uR,ne/Math.sqrt(i)/1.95);for(let p=0;p<i;p++)e.bindTexture(e.TEXTURE_2D,c.tex),e.uniform2f(f.u.uDir,1,0),b(j),e.bindTexture(e.TEXTURE_2D,j.tex),e.uniform2f(f.u.uDir,0,1),b(c)}e.useProgram(m.p),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,c.tex),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,O.tex),e.uniform1i(m.u.uTex,0),e.uniform1i(m.u.uTex2,1),e.uniform1f(m.u.uAdd,1),e.uniform2f(m.u.uDstTexel,1/w.w,1/w.h),e.uniform2f(m.u.uSrcTexel,1/c.w,1/c.h),b(w),e.useProgram(f.p),e.activeTexture(e.TEXTURE0),e.uniform1i(f.u.uTex,0),e.uniform2f(f.u.uTexel,1/w.w,1/w.h);let De=B.glowR*(T/N)/ce;for(let i of[1,2.3,5.2,9].map(p=>p*De))e.uniform1f(f.u.uR,i),e.bindTexture(e.TEXTURE_2D,w.tex),e.uniform2f(f.u.uDir,1,0),b(J),e.bindTexture(e.TEXTURE_2D,J.tex),e.uniform2f(f.u.uDir,0,1),b(w);e.useProgram(s.p),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,c.tex),e.uniform1i(s.u.uSoft,0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,O.tex),e.uniform1i(s.u.uRim,1),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,w.tex),e.uniform1i(s.u.uGlow,2),e.uniform2f(s.u.uRes,g,h),e.uniform2f(s.u.uC,W,z),e.uniform2f(s.u.uHalf,X/2,T/2),e.uniform1f(s.u.uT,U),e.uniform4fv(s.u.uRip,_),e.uniform4f(s.u.uRipK,a.speed,a.width,a.decay,a.amp),e.uniform4f(s.u.uRipK2,a.facet,a.lobes,a.sharp,a.emit),e.uniform1f(s.u.uGlowGain,B.glow),e.uniform1f(s.u.uGlowIn,B.glowIn),e.uniform1f(s.u.uOccl,B.occl),e.uniform1f(s.u.uDim,ue.dim),e.uniform1f(s.u.uPunch,B.punch),b(null),Y()},u=C(Me),l=C(ke),m=C(Se),f=C(Ue),s=C(Ie),Ee=e.createVertexArray();e.bindVertexArray(Ee);let Re=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,Re),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);let Pe=!!e.getExtension("EXT_color_buffer_half_float"),$=k(),O=k(),c=k(),j=k(),w=k(),J=k(),g=0,h=0,P=1,X=0,T=0,W=0,z=0,N=4,ce=129,Q=!0;new ResizeObserver(()=>{Q=!0}).observe(L);let Z=new Float32Array(Te.length),ee=new Float32Array(be.length),A=0,S=0,U=0,de=performance.now(),G=[0,1,2].map(()=>({x:0,y:0,t:-99,on:0})),_=new Float32Array(12),te=0,E=0,K=0,d={x:0,y:0},v={x:0,y:0},D=0,I=0,me=!0,oe=!1;new IntersectionObserver(([t])=>{me=t.isIntersecting,Y()}).observe(L);let ge=matchMedia("(prefers-reduced-motion: reduce)"),ve=null,n={over:!1,press:!1,focus:!1},y=()=>{S=n.over||n.press||n.focus?1:0,K=n.press?1:0,L.classList.toggle("hot",S>.5),L.classList.toggle("press",n.press)};x.addEventListener("pointerenter",t=>{t.pointerType==="mouse"&&([d.x,d.y]=re(t),v.x=d.x,v.y=d.y,I=0,n.over=!0,y())}),x.addEventListener("pointerleave",t=>{t.pointerType==="mouse"&&(n.over=!1,y())}),window.addEventListener("pointermove",t=>{!n.over&&!n.press||([d.x,d.y]=re(t))},{passive:!0}),x.addEventListener("pointerdown",t=>{[d.x,d.y]=re(t),n.press=!0,y(),pe(d.x,d.y)}),window.addEventListener("pointerup",()=>{n.press=!1,y()}),window.addEventListener("pointercancel",()=>{n.press=!1,y()}),x.addEventListener("focus",()=>{n.focus=x.matches(":focus-visible"),y()}),x.addEventListener("blur",()=>{n.focus=!1,y()}),x.addEventListener("keydown",t=>{t.key!=="Enter"&&t.key!==" "||t.repeat||(n.press=!0,y(),pe(0,0))}),x.addEventListener("keyup",t=>{t.key!=="Enter"&&t.key!==" "||(n.press=!1,y())}),he(),Y()}
