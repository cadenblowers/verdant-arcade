// Draws the world out of text.
//
//  1. Solid things (people, horses, houses, trees) are drawn as tiny low-resolution 3D shapes,
//     6 brightness samples for every character cell.
//  2. Each cell is matched to the character whose ink sits in the same six places.
//     That is what makes edges come out as / \ | _ instead of mush.
//  3. Grass, fur, flowers and water are thousands of separate strokes and letters in 3D.
//  4. A soft glow is added on top.
import { MAP, HALF, riverX, riverDist, pathDist, noise, regionAt, RIVER_W, BRIDGE_Z, rng, hash2, LIB_X, inRoom, flooded } from './world.js';

const PITCH = 0.80, SP = Math.sin(PITCH), CP = Math.cos(PITCH), DEPTH = 80, NL = 8, NP = 8;
export const CHARS = ' .,:;\'`-_~=+*^"|/\\<>()[]{}!?ilcovxzsneauwmrtjkyqpdbfgh0123456789ABCDEFGHKLMNOPQRSTUVWXYZ#%&@$';
export const G = c => CHARS.indexOf(c);
export const RING = 126, BLOB = 127;
const AC = 16, AR = 8, GW = 40, GH = 60;

const COMMON = `#version 300 es
precision highp float; precision highp int;
#define SP ${SP.toFixed(6)}
#define CP ${CP.toFixed(6)}
uniform vec2 uCam, uRes, uOff; uniform float uS, uTime;
uniform vec4 uL[${NL}]; uniform vec3 uLC[${NL}]; uniform vec3 uAmb;
vec2 toPx(vec3 p){ return uOff + vec2((p.x-uCam.x)*uS, (p.y*CP-(p.z-uCam.y)*SP)*uS); }
float toZ(vec3 p){ return (-p.y*SP-(p.z-uCam.y)*CP)/${DEPTH.toFixed(1)}; }
vec3 light(vec3 p){ vec3 c=uAmb; for(int i=0;i<${NL};i++){ if(uL[i].w<=0.) continue; float a=max(0.,1.-length(uL[i].xyz-p)/uL[i].w); c+=uLC[i]*a*a; } return c; }
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
`;
const SOLID_VS = COMMON + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec3 c0; layout(location=3) in vec3 c1; layout(location=4) in vec3 c2; layout(location=5) in vec3 c3;
layout(location=6) in vec3 aC; layout(location=7) in vec2 aE;
out vec3 vN, vC, vP, vL; out vec2 vE;
void main(){ vec3 p=c0*aP.x+c1*aP.y+c2*aP.z+c3;
  vN=normalize(c0*aN.x/dot(c0,c0)+c1*aN.y/dot(c1,c1)+c2*aN.z/dot(c2,c2));
  vP=p; vC=aC; vE=aE; vL=aP;
  gl_Position=vec4(toPx(p)/uRes*2.-1., toZ(p), 1.); }`;
const SOLID_FS = COMMON + `
in vec3 vN, vC, vP, vL; in vec2 vE; uniform vec3 uMe; layout(location=0) out vec4 o;
void main(){
  // Open a window around the player when something tall is in front of them.
  vec2 d=(toPx(vP)-toPx(vec3(uMe.x,.9,uMe.z)))/uS;
  if(toZ(vP) < toZ(vec3(uMe.x,.9,uMe.z))-.018 && length(d)<1.5+.5*h21(floor(vP.xz*6.))) discard;
  vec3 n=normalize(vN); float pat=vE.y, k=1.;
  if(pat>.5&&pat<1.5){ float r=fract(vP.y*4.2); float c=fract((vP.x+vP.z)*2.4+floor(vP.y*4.2)*.5); k=r<.3?.3:(c<.18?.45:1.05); }
  else if(pat<2.5&&pat>1.5){ k=fract((vP.x+vP.z)*2.)<.2?.45:.95; }
  else if(pat<3.5&&pat>2.5){ k=.35+1.05*h21(floor(vP.xy*5.+vP.z*2.)); }
  else if(pat<4.5&&pat>3.5){ k=.65+.5*h21(floor(vP.xy*4.)); }
  float moon=max(0.,dot(n,normalize(vec3(-.55,.75,.45))));
  float rim=pow(1.-max(0.,dot(n,vec3(0.,SP,CP))),2.);
  vec3 c=vC*k*(light(vP)*(.16+1.05*moon*moon)+vec3(.32,.36,.5)*moon*moon*.8+rim*.2);
  o=vec4(mix(c,vC,vE.x),1.); }`;
const QUAD_VS = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(p*4.-1.,0.,1.); }`;
const CELL_FS = N => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uC, uD; uniform vec3 uG[${N * 2}]; uniform vec2 uSeed;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*ivec2(4,6); float v[6]; vec3 c=vec3(0.); float a=0., m=0., z=1.;
  for(int r=0;r<3;r++) for(int x=0;x<2;x++){ float s=0.;
    for(int j=0;j<2;j++) for(int i=0;i<2;i++){ ivec2 q=b+ivec2(x*2+i,(2-r)*2+j); vec4 t=texelFetch(uC,q,0);
      if(t.a>.5){ c+=t.rgb; a+=1.; s+=max(t.r,max(t.g,t.b)); z=min(z,texelFetch(uD,q,0).r); } }
    v[r*2+x]=s*.25; m=max(m,s*.25); }
  if(a<7.) discard;
  c/=a; float mc=max(c.r,max(c.g,c.b)); int best=0;
  if(m>.035){ float bd=1e9;
    for(int i=0;i<6;i++){ float u=min(1.,v[i]); v[i]=pow(u/min(1.,m),1.7)*pow(min(1.,m),.6)*(.8+.45*h21(floor(gl_FragCoord.xy+uSeed)+float(i)*7.3)); }
    vec3 A=vec3(v[0],v[1],v[2]), B=vec3(v[3],v[4],v[5]);
    for(int i=0;i<${N};i++){ vec3 p=uG[i*2]-A, q=uG[i*2+1]-B; float d=dot(p,p)+dot(q,q); if(d<bd){ bd=d; best=i; } } }
  o0=vec4(c/max(mc,.001)*pow(min(1.,max(mc,m*.8)),.75), float(best)/255.);
  float d=z*255.; o1=vec4(floor(d)/255., floor(fract(d)*255.)/255., fract(fract(d)*255.), 1.); }`;
const COMP_FS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D uC, uD, uA; uniform vec2 uCell, uGrid; out vec4 o;
void main(){ vec2 g=(gl_FragCoord.xy+uGrid)/uCell; ivec2 c=ivec2(g); vec4 d=texelFetch(uD,c,0); if(d.a<.5) discard;
  vec4 k=texelFetch(uC,c,0); float i=floor(k.a*255.+.5); vec2 f=fract(g); f.y=1.-f.y;
  float a=textureGrad(uA,(vec2(mod(i,${AC}.),floor(i/${AC}.))+f)/vec2(${AC}.,${AR}.),vec2(1./uCell.x/${AC}.,0.),vec2(0.,1./uCell.y/${AR}.)).r;
  float l=max(k.r,max(k.g,k.b));
  o=vec4(vec3(.012,.012,.03)+k.rgb*l*l*.2+k.rgb*min(1.,a*1.35),1.);
  gl_FragDepth=d.r+d.g/255.+d.b/65025.; }`;
const GROUND_FS = COMMON + `
uniform sampler2D uM, uN; out vec4 o;
void main(){ vec2 p=(gl_FragCoord.xy-uOff)/uS; vec3 w=vec3(uCam.x+p.x,0.,uCam.y-p.y/SP);
  vec4 m=texture(uM,w.xz/${(HALF * 2).toFixed(1)}+.5);
  vec3 c=mix(vec3(.016,.020,.040),vec3(.042,.036,.050),m.r); c=mix(c,vec3(.012,.040,.095),m.g);
  if(w.x>150.){ vec4 q=texture(uN,vec2((w.x-160.)/120.,(w.z+72.)/140.)); c=mix(vec3(.003,.003,.007),mix(vec3(.040,.032,.030),vec3(.008,.040,.060),q.g),smoothstep(.4,.6,q.r)); }
  c*=.8+.5*h21(floor(gl_FragCoord.xy*.5));
  vec3 l=light(w); o=vec4(c*(.55+l*2.2)+(l-uAmb)*vec3(.045,.035,.03)*(w.x>150.?min(1.,max(c.r,c.g)*30.):1.),1.); }`;
const BLADE_VS = COMMON + `
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC;
uniform vec3 uP[${NP}]; uniform float uPx; out vec4 vC; out float vS;
void main(){ float t=float(gl_VertexID>>1), s=float(gl_VertexID&1)*2.-1.; vec3 b=aA.xyz, d=aB.xyz; float sw=aB.w;
  if(sw>0.){ float w=sin(uTime*1.5+b.x*.45+b.z*.3)+.5*sin(uTime*2.7+b.x*1.3-b.z); d.x+=w*sw*.09; d.z+=w*sw*.03;
    for(int i=0;i<${NP};i++){ vec2 q=b.xz-uP[i].xy; float l=length(q); if(l<uP[i].z){ float k=(uP[i].z-l)/uP[i].z; d.xz+=q/max(l,.05)*k*.4; d.y*=1.-.65*k; } } }
  vec2 p0=toPx(b), p1=toPx(b+d); vec2 n=normalize(vec2(-(p1-p0).y,(p1-p0).x)+1e-4);
  vec2 p=mix(p0,p1,t)+n*s*(aA.w*uPx*mix(1.,.55,t)*.5+.6);
  vS=s*(aA.w*uPx*.5+.6); vec3 l=light(b+d*.5);
  vC=vec4(aC.rgb*(sw>0.?l*mix(.5,1.25,t):.35+l),aC.a);
  gl_Position=vec4(p/uRes*2.-1., toZ(b+d*t)-.0015, 1.); }`;
const BLADE_FS = `#version 300 es
precision highp float; in vec4 vC; in float vS; uniform float uPx; out vec4 o;
void main(){ float a=vC.a*clamp(1.6-abs(vS)/max(.6,uPx*.6),0.,1.); o=vec4(vC.rgb*a,a); }`;
const SPR_VS = COMMON + `
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec4 aC;
out vec4 vC; out vec2 vU; out float vG;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); vec3 p=aA.xyz; float g=aB.x, mode=aB.y, ph=aB.z, a=aC.a; vec3 l=light(p);
  if(mode==1.) p.x+=sin(uTime*1.5+p.x*.45+p.z*.3)*.05;
  if(mode==2.){ float t=uTime*.35+ph*6.; p.z+=mod(t,1.4)-.7; float e=abs(mod(t,1.4)-.7)/.7; a*=(1.-e*e)*(.55+.45*sin(uTime*1.2+ph*40.)); }
  vec2 s = g>=${RING}. ? vec2(1.,SP) : vec2(.6667,1.); s*=aA.w*uS;
  vC=vec4(mode==3.?aC.rgb:aC.rgb*(.25+l*1.1), a); vU=(vec2(mod(g,${AC}.),floor(g/${AC}.))+vec2(q.x,1.-q.y))/vec2(${AC}.,${AR}.); vG=mode;
  gl_Position=vec4((toPx(p)+(q-.5)*s)/uRes*2.-1., g>=${RING}.&&mode!=3. ? .98 : toZ(p)-.002, 1.); }`;
const SPR_FS = `#version 300 es
precision highp float; in vec4 vC; in vec2 vU; in float vG; uniform sampler2D uA; out vec4 o;
void main(){ float a=min(1.,texture(uA,vU).r*1.25)*vC.a; o=vec4(vC.rgb*a, vG==3.?0.:a); }`;
const BLUR_FS = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uD; uniform float uCut; out vec4 o;
void main(){ vec2 r=1./vec2(textureSize(uT,0)), u=gl_FragCoord.xy*r*(uCut>0.?4.:1.); vec3 c=vec3(0.); float w=0.;
  if(uCut>0.){ for(int y=-1;y<=1;y+=2) for(int x=-1;x<=1;x+=2) c+=texture(uT,u+vec2(x,y)*r).rgb*.25; float m=max(c.r,max(c.g,c.b)); c*=smoothstep(uCut,uCut+.45,m); }
  else { for(int i=-6;i<=6;i++){ float k=exp(-float(i*i)/14.); c+=texture(uT,u+uD*r*float(i)*1.4).rgb*k; w+=k; } c/=w; }
  o=vec4(c,1.); }`;
const FINAL_FS = `#version 300 es
precision highp float; uniform sampler2D uT, uB; uniform vec2 uRes; uniform float uHurt, uGrey; out vec4 o;
void main(){ vec2 u=gl_FragCoord.xy/uRes; vec3 c=texture(uT,u).rgb+texture(uB,u).rgb*.75;
  float v=length((u-.5)*vec2(.95,1.05)); c*=1.-smoothstep(.32,.85,v)*.7; c+=vec3(.5,.02,.06)*uHurt*smoothstep(.25,.75,v);
  c=mix(c,vec3(dot(c,vec3(.33))),uGrey); o=vec4(c,1.); }`;

const LINES = [
  'the first lamp was lit by someone who was afraid of the dark and lit it anyway. ',
  'here the river is written down so that it may be remembered when it is gone. ',
  'a name said twice is a door. a name said three times is only noise. ',
  'return what you borrow. return it dry. return it before it learns to walk. ',
  'in the year of the long rain the shelves were moved up and then up again. ',
  'the king wore antlers because he had forgotten how to wear a crown. ',
  'if you can read this then the water has not reached this line yet. ',
];
const onBridge = (x, z) => Math.abs(z - BRIDGE_Z) < 2.7 && riverDist(x, z) < 5.6;

function shapes() {
  const out = {};
  const mesh = f => { const v = []; f((p, n) => v.push(...p, ...n)); return new Float32Array(v); };
  const quad = (e, a, b, c, d, n) => { for (const p of [a, b, c, a, c, d]) e(p, n); };
  out.box = mesh(e => { const h = .5;
    for (const [n, u, w] of [[[1,0,0],[0,1,0],[0,0,1]], [[-1,0,0],[0,1,0],[0,0,1]], [[0,1,0],[1,0,0],[0,0,1]], [[0,-1,0],[1,0,0],[0,0,1]], [[0,0,1],[1,0,0],[0,1,0]], [[0,0,-1],[1,0,0],[0,1,0]]]) {
      const P = (s, t) => [0, 1, 2].map(i => (n[i] + u[i] * s + w[i] * t) * h); quad(e, P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n); } });
  out.ball = mesh(e => { const U = 12, V = 8, S = (i, j) => { const a = i / U * 6.28319, b = j / V * 3.14159; return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; };
    for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) { const n = S(a, b); e(n.map(x => x * .5), n); } });
  const tube = top => mesh(e => { const U = 10; for (let i = 0; i < U; i++) { const a = i / U * 6.28319, b = (i + 1) / U * 6.28319, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)], ny = (1 - top) * .7;
    const p = (q, y, r) => [q[0] * r * .5, y, q[1] * r * .5], n = q => [q[0], ny, q[1]];
    e(p(A, -.5, 1), n(A)); e(p(B, -.5, 1), n(B)); e(p(B, .5, top), n(B)); e(p(A, -.5, 1), n(A)); e(p(B, .5, top), n(B)); e(p(A, .5, top), n(A));
    if (top) { e([0, .5, 0], [0, 1, 0]); e(p(A, .5, top), [0, 1, 0]); e(p(B, .5, top), [0, 1, 0]); } } });
  out.tube = tube(1); out.cone = tube(0.02);
  // A ridge roof, ridge running along x.
  out.roof = mesh(e => { const a = [-.5,-.5,.5], b = [.5,-.5,.5], c = [.5,.5,0], d = [-.5,.5,0], f = [-.5,-.5,-.5], g = [.5,-.5,-.5];
    quad(e, a, b, c, d, [0, .45, .9]); quad(e, f, g, c, d, [0, .45, -.9]); for (const p of [a, d, f]) e(p, [-1, 0, 0]); for (const p of [b, c, g]) e(p, [1, 0, 0]); });
  return out;
}

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.canvas = canvas; this.zoom = 1; this.quality = 1; this.cam = { x: 0, z: 0 };
    this.lights = []; this.pushers = []; this.solids = {}; this.blades = []; this.sprites = []; this.chunks = new Map(); this.hurt = 0; this.grey = 0;
    this.atlas();
    this.prog = {
      solid: this.program(SOLID_VS, SOLID_FS), cell: this.program(QUAD_VS, CELL_FS(CHARS.length)), comp: this.program(QUAD_VS, COMP_FS), ground: this.program(QUAD_VS, GROUND_FS),
      blade: this.program(BLADE_VS, BLADE_FS), spr: this.program(SPR_VS, SPR_FS), blur: this.program(QUAD_VS, BLUR_FS), final: this.program(QUAD_VS, FINAL_FS),
    };
    this.mesh = {};
    for (const [k, v] of Object.entries(shapes())) {
      const vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
      for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
      gl.bindBuffer(gl.ARRAY_BUFFER, ib);
      for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, i < 5 ? 3 : 2, gl.FLOAT, false, 68, i * 12); gl.vertexAttribDivisor(2 + i, 1); }
      this.mesh[k] = { vao, ib, n: v.length / 6 }; this.solids[k] = [];
    }
    this.empty = gl.createVertexArray();
    this.dynBlades = this.strip(null); this.dynSprites = this.strip(null);
    this.groundMap(); this.resize();
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace('[0]', ''); u[n] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  tex(w, h, data, { f, i, t, filter, wrap, mip } = {}) {
    const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, i || gl.RGBA8, w, h, 0, f || gl.RGBA, t || gl.UNSIGNED_BYTE, data || null);
    const l = filter || gl.NEAREST; if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : l); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, l);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return x;
  }
  fbo(colors, depth) {
    const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    colors.forEach((c, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, c, 0));
    gl.drawBuffers(colors.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    if (depth) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);
    return f;
  }
  atlas() {
    const c = document.createElement('canvas'); c.width = AC * GW; c.height = AR * GH; const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `600 ${GH * 0.86}px ui-monospace, Menlo, Consolas, "Roboto Mono", "DejaVu Sans Mono", monospace`;
    const cell = i => [(i % AC) * GW, Math.floor(i / AC) * GH];
    [...CHARS].forEach((ch, i) => { const [a, b] = cell(i); x.save(); x.beginPath(); x.rect(a + 1, b + 1, GW - 2, GH - 2); x.clip(); x.translate(a + GW / 2, b + GH * .53); const w = x.measureText(ch).width; if (w > GW) x.scale(GW / w, 1); x.fillText(ch, 0, 0); x.restore(); });
    const d = x.getImageData(0, 0, c.width, c.height).data; let v = [];
    for (let i = 0; i < CHARS.length; i++) { const [a, b] = cell(i); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { let s = 0; for (let py = 0; py < GH / 3; py++) for (let px = 0; px < GW / 2; px++) s += d[((b + r * GH / 3 + py) * c.width + a + k * GW / 2 + px) * 4]; v.push(s / 255 / (GH / 3 * GW / 2)); } }
    const mx = Math.max(...v); this.vectors = new Float32Array(v.map(q => q / mx * 1.0));
    for (const [i, f] of [[BLOB, r => Math.max(0, 1 - r) ** 2], [RING, r => Math.max(0, 1 - Math.abs(r - .88) * 12)]]) {
      const [a, b] = cell(i), im = x.createImageData(GW, GH);
      for (let py = 0; py < GH; py++) for (let px = 0; px < GW; px++) { const q = f(Math.hypot((px + .5) / GW * 2 - 1, (py + .5) / GH * 2 - 1)) * 255, o = (py * GW + px) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = q; im.data[o + 3] = 255; }
      x.putImageData(im, a, b);
    }
    const gl = this.gl, t = this.atlasTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3);
  }
  groundMap() { // red: path, green: water
    const N = 480, d = new Uint8Array(N * N * 4);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + .5) / N * HALF * 2 - HALF, z = (j + .5) / N * HALF * 2 - HALF, o = (j * N + i) * 4;
      d[o] = 255 * Math.max(0, Math.min(1, 1.9 - pathDist(x, z)) * (.55 + .6 * noise(x * .8, z * .8))); d[o + 1] = 255 * Math.max(0, Math.min(1, (RIVER_W + .4 - riverDist(x, z)) * 1.2)); }
    this.ground = this.tex(N, N, d, { filter: this.gl.LINEAR });
    const W = 480, H = 560, q = new Uint8Array(W * H * 4); // the library: red floor, green flooded
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = 160 + (i + .5) / 4, z = -72 + (j + .5) / 4, o = (j * W + i) * 4; if (inRoom(x, z)) { q[o] = 255; if (flooded(x, z)) q[o + 1] = 255; } }
    this.floor = this.tex(W, H, q, { filter: this.gl.LINEAR });
  }
  strip(data) {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); }
    return { vao, b, n: data ? data.length / 12 : 0 };
  }
  resize() {
    const gl = this.gl, css = [this.canvas.clientWidth || innerWidth, this.canvas.clientHeight || innerHeight];
    const dpr = Math.min(devicePixelRatio || 1, 2.25) * this.quality;
    this.dpr = dpr; this.w = Math.max(2, Math.round(css[0] * dpr)); this.h = Math.max(2, Math.round(css[1] * dpr));
    this.canvas.width = this.w; this.canvas.height = this.h;
    this.S = Math.max(26 * dpr, Math.min(this.w / 8.6, this.h / 9.4)) * this.zoom;
    this.cw = Math.max(5, Math.round(Math.max(3 * dpr, this.S / 22))); this.ch = Math.round(this.cw * 1.5);
    this.cols = Math.ceil(this.w / this.cw) + 2; this.rows = Math.ceil(this.h / this.ch) + 2;
    for (const t of this.targets || []) gl.deleteTexture(t); for (const f of this.fbos || []) gl.deleteFramebuffer(f);
    const D = { i: gl.DEPTH_COMPONENT24, f: gl.DEPTH_COMPONENT, t: gl.UNSIGNED_INT }, L = { filter: gl.LINEAR };
    const T = this.T = { sc: this.tex(this.cols * 4, this.rows * 6), sd: this.tex(this.cols * 4, this.rows * 6, null, D), c0: this.tex(this.cols, this.rows), c1: this.tex(this.cols, this.rows), m: this.tex(this.w, this.h, null, L), md: this.tex(this.w, this.h, null, D) };
    this.bw = Math.max(1, this.w >> 2); this.bh = Math.max(1, this.h >> 2); T.b0 = this.tex(this.bw, this.bh, null, L); T.b1 = this.tex(this.bw, this.bh, null, L);
    this.F = { solid: this.fbo([T.sc], T.sd), cell: this.fbo([T.c0, T.c1]), main: this.fbo([T.m], T.md), b0: this.fbo([T.b0]), b1: this.fbo([T.b1]) };
    this.targets = Object.values(T); this.fbos = Object.values(this.F);
  }
  // World position to CSS pixels, and a screen point back to the ground.
  project(x, y, z) { const k = this.dpr; return [(this.w / 2 + (x - this.cam.x) * this.S) / k, (this.h - (this.h / 2 + (y * CP - (z - this.cam.z) * SP) * this.S)) / k]; }
  unproject(px, py) { const k = this.dpr; return [this.cam.x + (px * k - this.w / 2) / this.S, this.cam.z + (py * k - this.h / 2) / this.S / SP]; }

  // ---- things to draw this frame ----
  // m is a 3x4 matrix as 12 numbers. Colour is [r,g,b]; glow 0..1; pat 1 tiles, 2 planks, 3 leaves, 4 stone.
  solid(shape, m, sx, sy, sz, c, glow = 0, pat = 0) {
    this.solids[shape].push(m[0] * sx, m[1] * sx, m[2] * sx, m[3] * sy, m[4] * sy, m[5] * sy, m[6] * sz, m[7] * sz, m[8] * sz, m[9], m[10], m[11], c[0], c[1], c[2], glow, pat);
  }
  stroke(x, y, z, dx, dy, dz, w, c, a = 1) { this.blades.push(x, y, z, w, dx, dy, dz, 0, c[0], c[1], c[2], a); }
  sprite(x, y, z, size, g, c, a = 1, mode = 0) { this.sprites.push(x, y, z, size, g, mode, 0, 0, c[0], c[1], c[2], a); }
  light(x, y, z, r, c) { this.lights.push([x, y, z, r, c]); }

  chunk(cx, cz) {
    const k = cx + ',' + cz; let c = this.chunks.get(k); if (c) return c;
    const r = rng(cx * 7919 + cz * 104729 + 5), B = [], S = [], N = 10, x0 = cx * N, z0 = cz * N;
    const blade = (x, z, len, lean, col, w, a) => B.push(x, 0, z, w, Math.cos(lean) * len * .45, len, Math.sin(lean) * len * .3, 1, col[0], col[1], col[2], a);
    const spr = (x, y, z, size, ch, col, a, mode = 1) => S.push(x, y, z, size, G(ch), mode, r(), 0, col[0], col[1], col[2], a);
    if (x0 >= LIB_X) { // floors made of writing, worn away in places, and lost in the last room
      for (let j = 0; j < 24; j++) { const z = z0 + (j + .5) * .4167, line = LINES[Math.floor(hash2(j + cz * 24, 5) * LINES.length)], shift = Math.floor(hash2(j + cz * 24, 9) * 40);
        for (let i = 0; i < 44; i++) { const x = x0 + (i + .5) * .2273; if (!inRoom(x, z, .15)) continue; const wet = flooded(x, z), blank = z < -34;
          if (wet) { if (r() < .28) S.push(x, .03, z, .32, G('~~-_~'[Math.floor(r() * 5)]), 2, r(), 0, .35, .75, .95, .8); continue; }
          const c = line[(i + cx * 44 + shift) % line.length], g = G(c); if (g < 1 || noise(x * .35, z * .35) < (blank ? .5 : .3)) continue;
          const v = (.35 + noise(x * .5 + 3, z * .5) * .5) * (blank ? .8 : 1); spr(x, .02, z, .3, c, blank ? [.62 * v, .5 * v, .85 * v] : [.72 * v, .56 * v, .38 * v], .62, 0); } }
      c = { b: this.strip(new Float32Array(B)), s: this.strip(new Float32Array(S)) }; this.chunks.set(k, c); return c;
    }
    for (let i = 0; i < 3600; i++) {
      // Rows from far to near, so nearer blades land on top.
      const x = x0 + r() * N, z = z0 + (i / 3600) * N, g = regionAt(x, z), pd = pathDist(x, z), rd = riverDist(x, z);
      if (rd < RIVER_W + .2 || Math.abs(x) > HALF + 6 || Math.abs(z) > HALF + 6) continue;
      if (onBridge(x, z)) continue;
      const n = noise(x * .16, z * .16), v = .55 + r() * .75;
      const keep = Math.min(1, Math.max(0, (pd - 1) * .7)) * (g === 'village' ? .55 : g === 'cairn' ? .5 : g === 'throne' ? .15 : 1) * (.45 + n);
      if (r() > keep) { if (pd < 2 && r() < .16) spr(x, .02, z, .16 + r() * .1, '.,:;\'`'[Math.floor(r() * 6)], [.5, .42, .42], .55); continue; }
      const col = g === 'cairn' || g === 'throne' ? [.36 * v, .42 * v, .48 * v] : g === 'wood' ? [.13 * v, .40 * v, .46 * v] : r() < .12 ? [.26 * v, .62 * v, .30 * v] : [.22 * v, .52 * v, .44 * v];
      blade(x, z, .18 + r() * r() * .75 * (.5 + n), r() * 6.28, col, .9 + r() * .7, .55 + r() * .45);
    }
    for (let i = 0; i < 34; i++) { // little flowers
      const x = x0 + r() * N, z = z0 + r() * N, g = regionAt(x, z); if (riverDist(x, z) < RIVER_W + .6 || pathDist(x, z) < 1.4) continue;
      if (noise(x * .22 + 40, z * .22) < (g === 'meadow' ? .46 : .6)) continue;
      const c = g === 'wood' ? [.5, .8, .95] : [.88, .9, 1]; spr(x, .3, z, .3, '*', c, .9);
      if (r() < .4) { spr(x - .2, .27, z, .24, 'o', c, .8); spr(x + .2, .27, z, .24, 'o', c, .8); }
    }
    const letters = 'QQQ0Q8aQ0qdc', leaf = (x, y, z, col, a) => spr(x, y, z, .34, letters[Math.floor(r() * letters.length)], col, a);
    for (let j = 0; j < N / .36; j++) for (let i = 0; i < N / .27; i++) { // rose thickets, set in rows like lines of text
      const x = x0 + i * .27, z = z0 + j * .36, g = regionAt(x, z); if ((g !== 'briar' && g !== 'meadow') || onBridge(x, z)) continue;
      const n = noise(x * .3 + 7, z * .3 - 3); if (n < (g === 'briar' ? .55 : .64) || r() < .35 || pathDist(x, z) < 1.8 || riverDist(x, z) < 5) continue;
      const v = .5 + r() * .6; leaf(x, .3 + (n - .6) * 1.6, z, [.62 * v, .18 * v, .42 * v], .85); if (r() < .05) S.push(x, .5, z, 1.5, BLOB, 3, 0, 0, .16, .12, .26, .8);
    }
    for (let j = 0; j < N / .42; j++) for (let i = 0; i < N / .5; i++) { // water
      const x = x0 + i * .5 + r() * .3, z = z0 + j * .42; if (riverDist(x, z) > RIVER_W || r() < .12) continue;
      if (Math.abs(z - BRIDGE_Z) < 2.6) continue;
      spr(x, .02, z, .34, '~~~-_~'[Math.floor(r() * 6)], [.5, .75, 1.1], .95, 2);
    }
    for (const p of MAP.props) if (p.t === 'bush' && Math.floor(p.x / N) === cx && Math.floor(p.z / N) === cz)
      for (let y = 5; y >= 0; y--) for (let i = -4; i <= 4; i++) { const w = Math.sqrt(Math.max(0, 1 - (y / 6) ** 2)) * 4.4; if (Math.abs(i) > w || r() < .14) continue;
        const v = .55 + y * .1 + r() * .35; leaf(p.x + i * .2 * p.s, (.15 + y * .26) * p.s, p.z + .1, regionAt(p.x, p.z) === 'briar' ? [.78 * v, .2 * v, .5 * v] : [.42 * v, .3 * v, .66 * v], .95); }
    c = { b: this.strip(new Float32Array(B)), s: this.strip(new Float32Array(S)) }; this.chunks.set(k, c); return c;
  }

  frame(time, me) {
    const gl = this.gl, S = this.S, cam = this.cam, P = this.prog, T = this.T, F = this.F;
    const L = this.lights.sort((a, b) => Math.hypot(a[0] - cam.x, a[2] - cam.z) - a[3] - Math.hypot(b[0] - cam.x, b[2] - cam.z) + b[3]).slice(0, NL);
    const lp = new Float32Array(NL * 4), lc = new Float32Array(NL * 3); L.forEach((l, i) => { lp.set(l.slice(0, 4), i * 4); lc.set(l[4], i * 3); });
    const pu = new Float32Array(NP * 3); this.pushers.slice(0, NP).forEach((p, i) => pu.set(p, i * 3));
    // Text cells are pinned to the world, not the screen, so houses do not shimmer as you walk past.
    const mod = (a, b) => ((a % b) + b) % b, ox = this.cw - mod(this.w / 2 - cam.x * S, this.cw), oy = this.ch - mod(this.h / 2 + cam.z * SP * S, this.ch);
    const use = (q, res, off) => { gl.useProgram(q.p); const u = q.u;
      if (u.uCam) { gl.uniform2f(u.uCam, cam.x, cam.z); gl.uniform2f(u.uRes, res[0], res[1]); gl.uniform2f(u.uOff, off[0], off[1]); gl.uniform1f(u.uS, S); }
      if (u.uTime) gl.uniform1f(u.uTime, time % 3600); if (u.uAmb) gl.uniform3fv(u.uAmb, cam.x > LIB_X ? [.50, .44, .46] : [.56, .60, .74]); if (u.uL) { gl.uniform4fv(u.uL, lp); gl.uniform3fv(u.uLC, lc); } return u; };
    const bind = (i, t, loc) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, i); };
    const target = (f, w, h) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); };
    const screen = [this.w, this.h], mid = [this.w / 2, this.h / 2], tri = () => { gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };

    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LEQUAL); gl.clearColor(0, 0, 0, 0);
    target(F.solid, this.cols * 4, this.rows * 6); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let u = use(P.solid, [this.cols * this.cw, this.rows * this.ch], [mid[0] + ox, mid[1] + oy]); gl.uniform3f(u.uMe, me.x, 0, me.z);
    for (const k in this.solids) { const a = this.solids[k]; if (!a.length) continue; const m = this.mesh[k];
      gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, a.length / 17); a.length = 0; }

    gl.disable(gl.DEPTH_TEST); target(F.cell, this.cols, this.rows); gl.clear(gl.COLOR_BUFFER_BIT);
    u = use(P.cell); bind(0, T.sc, u.uC); bind(1, T.sd, u.uD); gl.uniform3fv(u.uG, this.vectors);
    gl.uniform2f(u.uSeed, mod(Math.round((cam.x * S - this.w / 2 - ox) / this.cw), 997), mod(Math.round((-cam.z * SP * S - this.h / 2 - oy) / this.ch), 997)); tri();

    target(F.main, this.w, this.h); gl.clear(gl.DEPTH_BUFFER_BIT);
    u = use(P.ground, screen, mid); bind(0, this.ground, u.uM); bind(1, this.floor, u.uN); tri();
    gl.enable(gl.DEPTH_TEST); u = use(P.comp); bind(0, T.c0, u.uC); bind(1, T.c1, u.uD); bind(2, this.atlasTex, u.uA); gl.uniform2f(u.uCell, this.cw, this.ch); gl.uniform2f(u.uGrid, ox, oy); tri();

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const near = [], hw = this.w / 2 / S, hh = this.h / 2 / S / SP;
    for (let z = Math.floor((cam.z - hh) / 10); z <= Math.floor((cam.z + hh + 1.2) / 10); z++) for (let x = Math.floor((cam.x - hw - .5) / 10); x <= Math.floor((cam.x + hw + .5) / 10); x++) near.push(this.chunk(x, z));
    const draw = (b) => { if (b.n) { gl.bindVertexArray(b.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.n); } };
    const dyn = (b, a) => { b.n = a.length / 12; if (b.n) { gl.bindBuffer(gl.ARRAY_BUFFER, b.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STREAM_DRAW); } a.length = 0; };
    dyn(this.dynBlades, this.blades); dyn(this.dynSprites, this.sprites);
    u = use(P.blade, screen, mid); gl.uniform3fv(u.uP, pu); gl.uniform1f(u.uPx, Math.max(1, S / 46)); for (const c of near) draw(c.b); draw(this.dynBlades);
    u = use(P.spr, screen, mid); bind(0, this.atlasTex, u.uA); for (const c of near) draw(c.s); draw(this.dynSprites);

    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    const blur = (src, f, dx, dy, cut) => { target(f, this.bw, this.bh); const q = use(P.blur); bind(0, src, q.uT); gl.uniform2f(q.uD, dx, dy); gl.uniform1f(q.uCut, cut); tri(); };
    blur(T.m, F.b0, 0, 0, .42); blur(T.b0, F.b1, 1, 0, 0); blur(T.b1, F.b0, 0, 1, 0);
    target(null, this.w, this.h); u = use(P.final); bind(0, T.m, u.uT); bind(1, T.b0, u.uB); gl.uniform2f(u.uRes, this.w, this.h); gl.uniform1f(u.uHurt, this.hurt); gl.uniform1f(u.uGrey, this.grey); tri();
    this.lights.length = 0; this.pushers.length = 0;
    if (this.chunks.size > 90) { const keep = new Set(near); for (const [k, c] of this.chunks) if (!keep.has(c)) { for (const q of [c.b, c.s]) { gl.deleteBuffer(q.b); gl.deleteVertexArray(q.vao); } this.chunks.delete(k); } }
  }
}
