// Made by tools/build.mjs from src/js. Change it there.
(() => { 'use strict'; const room = {};
// gl
room['gl'] = (() => {
// The little of WebGL2 this page needs: programs, textures, targets.
function start(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  gl.floatLinear = !globalThis.silkHalf && !!gl.getExtension('OES_texture_float_linear');
  gl.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.par = gl.getExtension('KHR_parallel_shader_compile');
  return gl;
}

const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n';
// Positions are read with smoothing. iPhones and many Android chips cannot smooth 32-bit floats, and 16-bit ones alone are too
// coarse (the folds would show steps): there every value is kept as two halves, a coarse one and the rest, one above the other.
const POSITIONS = (gl) => (gl.floatLinear ? '#define PICK(s,x,y) texture(s,vec2(x,y))\n' : '#define PICK(s,x,y) (texture(s,vec2(x,(y)*.5))+texture(s,vec2(x,(y)*.5+.5)))\n#define SPLIT\n');
// Programs are compiled side by side: ask for all of them first, look at the result later.
function program(gl, vs, fs, name) {
  const p = gl.createProgram();
  const part = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + POSITIONS(gl) + src); gl.compileShader(s); gl.attachShader(p, s); return s; };
  const v = part(gl.VERTEX_SHADER, vs), f = part(gl.FRAGMENT_SHADER, fs);
  gl.linkProgram(p);
  const u = {};
  return {
    p, u, name,
    ready: () => !gl.par || gl.getProgramParameter(p, gl.par.COMPLETION_STATUS_KHR),
    finish() {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(v) || ''} ${gl.getShaderInfoLog(f) || ''} ${gl.getProgramInfoLog(p) || ''}`);
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; }
    },
    use() { gl.useProgram(p); },
    set(values) {
      for (const k in values) {
        const e = u[k]; if (!e) continue; const x = values[k];
        switch (e.t) {
          case gl.FLOAT: x.length ? gl.uniform1fv(e.l, x) : gl.uniform1f(e.l, x); break;
          case gl.FLOAT_VEC2: gl.uniform2fv(e.l, x); break;
          case gl.FLOAT_VEC3: gl.uniform3fv(e.l, x); break;
          case gl.FLOAT_VEC4: gl.uniform4fv(e.l, x); break;
          case gl.FLOAT_MAT4: gl.uniformMatrix4fv(e.l, false, x); break;
          default: gl.uniform1i(e.l, x);
        }
      }
    },
  };
}

function texture(gl, unit, { w, h, data = null, inner, format, type, filter = gl.LINEAR, min = filter, wrap = gl.CLAMP_TO_EDGE }) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}
// a table of positions, w by h, four numbers each
function positions(gl, unit, w, h) {
  const whole = gl.floatLinear, t = texture(gl, unit, { w, h: whole ? h : h * 2, inner: whole ? gl.RGBA32F : gl.RGBA16F, format: gl.RGBA, type: gl.FLOAT }), rough = whole ? null : new Float32Array(w * h * 4), rest = whole ? null : new Float32Array(w * h * 4);
  return (data, first = 0, rows = h) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); const a = first * w * 4, n = rows * w * 4;
    if (whole) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, w, rows, gl.RGBA, gl.FLOAT, data, a); return; }
    for (let i = a; i < a + n; i++) { const r = Math.round(data[i] * 8) / 8; rough[i] = r; rest[i] = data[i] - r; }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, w, rows, gl.RGBA, gl.FLOAT, rough, a); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, h + first, w, rows, gl.RGBA, gl.FLOAT, rest, a);
  };
}

function pictureTexture(gl, unit, img) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (gl.aniso) gl.texParameterf(gl.TEXTURE_2D, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
function target(gl, tex, attachment = gl.COLOR_ATTACHMENT0) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, tex, 0);
  if (attachment === gl.DEPTH_ATTACHMENT) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return f;
}

return { start, program, texture, positions, pictureTexture, target };
})();
// shader-common
room['shader-common'] = (() => {
// GLSL shared by the programs.
const NOISE = `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h13(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h11(i),h11(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1)),f.x),f.y);}
`;

// The dyes. Linear light.
const DYES = `
const vec3 TEAL=vec3(.010,.400,.335),MAGENTA=vec3(.600,.006,.105),SAFFRON=vec3(.950,.385,.012),WHITE=vec3(.88,.83,.74),INK=vec3(.012,.006,.011),COBALT=vec3(.018,.075,.50);
vec3 dye(float k){return k<.5?TEAL:k<1.5?MAGENTA:k<2.5?WHITE:k<3.5?SAFFRON:k<4.5?INK:COBALT;}
`;

// The cloth's surface, smoothed from the simulated points (two halves, so that it can part like a curtain).
const CLOTH = `
uniform sampler2D uCloth; uniform vec2 uGrid; // points per half, points along
vec4 bspline(sampler2D s,vec2 st){
  vec2 sz=vec2(textureSize(s,0));
  #ifdef SPLIT
  sz.y*=.5;
  #endif
  vec2 p=st-.5,i=floor(p),f=p-i;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.;
  vec2 g0=w0+w1,g1=w2+w3,a=(i-.5+w1/g0)/sz,b=(i+1.5+w3/g1)/sz;
  return (PICK(s,a.x,a.y)*g0.x+PICK(s,b.x,a.y)*g1.x)*g0.y+(PICK(s,a.x,b.y)*g0.x+PICK(s,b.x,b.y)*g1.x)*g1.y;
}
vec4 clothAt(vec2 uv,float half_){ // uv over the whole cloth
  float x=clamp(uv.x*2.-half_,0.,1.);
  return bspline(uCloth,vec2(half_*(uGrid.x+2.)+1.5+x*(uGrid.x-1.),1.5+uv.y*(uGrid.y-1.)));
}
`;

// Silk: a highlight that runs across the threads, broken into streaks, over soft body colour.
const SILK = `
uniform vec3 uSun; uniform float uGloss;
vec3 silk(vec3 C,vec3 N,vec3 T,vec3 V,float sh,float ao,float streak){
  vec3 L=uSun,H=normalize(L+V);
  float nl=dot(N,L),nv=max(dot(N,V),0.);
  float body=max(0.,(nl+.35)/1.35); body*=body;
  vec3 T1=normalize(T+N*(streak-.5)*.34),T2=normalize(T+N*(.12+(streak-.5)*.6));
  float th=dot(T1,H),s1=pow(max(0.,1.-th*th),42.);
  th=dot(T2,H); float s2=pow(max(0.,1.-th*th),7.);
  float gate=smoothstep(-.15,.55,nl);
  float face=pow(max(dot(N,H),0.),3.);
  vec3 sky=mix(vec3(.34,.30,.33),vec3(.50,.56,.60),N.y*.5+.5);
  vec3 col=C*(body*1.05*sh+sky*ao*.62);
  col+=mix(C,vec3(1.,.96,.9),.38)*s1*face*gate*sh*uGloss*(.35+.95*streak);
  col+=C*s2*gate*sh*.42*uGloss;
  float rim=pow(1.-nv,3.5); col+=(C*.75+.05)*rim*.55*ao;
  return col;
}
vec3 srgb(vec3 c){c=max(c,0.); c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c)); return mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
`;

const SHADOW = `
uniform sampler2DShadow uShadow; uniform float uShadowPx; uniform int uTaps; // fewer looks at the shadow on a slow machine
float shade(vec4 lp,float soft,float bias){
  vec3 q=lp.xyz/lp.w*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;
  float r=0.; vec2 e=vec2(soft*uShadowPx);
  float a=h21(gl_FragCoord.xy)*6.283; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
  const vec2 k[8]=vec2[8](vec2(-.33,-.94),vec2(.95,-.1),vec2(-.82,.3),vec2(.2,.45),vec2(.5,-.55),vec2(-.35,-.2),vec2(-.15,.95),vec2(.75,.62));
  q.z-=bias;
  #define LOOK(i) textureLod(uShadow,vec3(q.xy+m*k[i]*e,q.z),0.)
  r=LOOK(0)+LOOK(1); if(uTaps<4)return r*.5;
  r+=LOOK(2)+LOOK(3); if(uTaps<8)return r*.25;
  r+=LOOK(4)+LOOK(5)+LOOK(6)+LOOK(7); return r*.125;
}
`;

return { NOISE, DYES, CLOTH, SILK, SHADOW };
})();
// shader-ikat
room['shader-ikat'] = (() => {
// The atlas pattern, drawn once into a texture. Ikat is dyed on the warp before weaving, so every
// thread carries the drawing a little higher or lower than its neighbour: that makes the flames.
const { NOISE, DYES } = room['shader-common'];
const ikatVS = `void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}`;
const ikatFS = `uniform vec2 uSize; out vec4 o;${NOISE}${DYES}
float tri(float x){return abs(fract(x)-.5)*2.;}
// an almond with a toothed edge: below zero inside
float almond(vec2 p,float w,float h,float teeth,float n){
  float y=p.y/h; float r=1.-pow(abs(y),1.7); 
  return abs(p.x)-w*(r<0.?r*.6:pow(r,.72))-teeth*(tri(y*n)-.5)*smoothstep(0.,.4,r);
}
vec3 band(vec3 c,vec3 d,float f){return mix(c,d,step(f,0.));}
vec3 pattern(vec2 p){ // p: x -.5..5, y -.5...5, one repeat
  vec3 c=MAGENTA;
  // ground: teal flames between the almonds
  vec2 q=vec2(abs(p.x)-.5,p.y);
  float s=abs(q.x)-(.115+.045*cos(p.y*12.566)+.02*(tri(p.y*10.)-.5)); 
  c=band(c,INK,s-.030); c=band(c,SAFFRON,s-.012); c=band(c,TEAL,s);
  c=band(c,WHITE,s+.055); c=band(c,INK,s+.078);
  c=band(c,MAGENTA,almond(vec2(q.x,abs(abs(p.y)-.25)-.25),.05,.10,.0,1.));
  // the great almond
  float a=almond(p,.300,.430,.030,9.);
  c=band(c,INK,a-.034); c=band(c,WHITE,a-.014); c=band(c,TEAL,a+.030);
  float b=almond(p,.205,.330,.026,7.);
  c=band(c,WHITE,b-.012); c=band(c,SAFFRON,b+.012);
  float d=almond(p,.130,.235,.020,5.);
  c=band(c,INK,d-.010); c=band(c,MAGENTA,d+.010);
  float e=almond(p,.058,.130,.012,3.);
  c=band(c,WHITE,e-.012); c=band(c,INK,e+.010);
  // between two almonds: a small pomegranate with a comb-toothed edge
  vec2 r=vec2(p.x,abs(p.y)-.5);
  float k=almond(r,.088,.078,.022,3.);
  c=band(c,INK,k-.018); c=band(c,SAFFRON,k); c=band(c,INK,k+.030); c=band(c,WHITE,k+.046);
  return c;
}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize; float cols=uSize.x/2.,i=floor(uv.x*cols);
  // threads were bound in bundles before dyeing: bundles shift together, threads a little on their own
  float g=floor(i/7.);
  float j=(h11(i+3.)-.5)*.030+(h11(g+91.)-.5)*.026+(n1(i*.09)-.5)*.034;
  if(h11(i+500.)>.93)j+=(h11(i+77.)-.5)*.07;
  vec3 c=vec3(0);
  for(int t=0;t<9;t++){
    vec2 p=vec2((i+.5)/cols,uv.y+j*1.0+(float(t)-4.)*.0016);
    p.x=fract(p.x)-.5; p.y=fract(p.y)-.5; c+=pattern(p);
  }
  c/=9.;
  c*=.80+.32*h11(i+900.);                        // each thread took the dye differently
  c*=.90+.2*n2(vec2(i*.7,uv.y*90.));
  o=vec4(c,1);
}`;

return { ikatVS, ikatFS };
})();
// shader-thread
room['shader-thread'] = (() => {
// Threads: every one is a ribbon turned to the reader and lit as a round, twisted yarn.
// Three states: 0 flying in a stream, 1 warp of the cloth (or its fringe), 2 yarn of a cord, 3 weft on its way in.
const { NOISE, DYES, CLOTH, SILK, SHADOW } = room['shader-common'];

const PLACE = `
uniform float uMix,uSoft,uN,uSeg,uTime,uAspect,uGrow,uWild;
uniform vec3 uStream[49]; uniform float uFan;
uniform float uFront,uFringe,uLoose; uniform vec2 uPat;
uniform sampler2D uCurve; uniform float uRows,uRow,uRowN,uFrom,uFrac,uTwist,uPlies; uniform vec3 uMove;
uniform vec4 uHand; // where, how hard
int gI; float gId; vec3 gH; float gDeep;
vec3 streamAt(int k,float s){
  float x=clamp(s,0.,1.)*6.; int i=int(min(5.,floor(x))); float f=x-float(i); int o=k*7;
  vec3 a=uStream[o+max(i-1,0)],b=uStream[o+i],c=uStream[o+i+1],d=uStream[o+min(i+2,6)];
  return .5*(2.*b+(c-a)*f+(2.*a-5.*b+4.*c-d)*f*f+(3.*b-a-3.*c+d)*f*f*f);
}
vec3 flight(float s){
  int k=gI%7; float g=clamp(uGrow*1.7-gH.x*.7,0.,1.); s=s*g+(gH.y-.5)*.10;
  vec3 c=streamAt(k,s);
  float mid=exp(-pow((s-.5)/.26,2.)),wide=mix(uFan,.10,mid);
  float a=gH.z*6.283+s*(3.+4.*gH.x)+uTime*.05,r=wide*sqrt(gH.x)*(.55+.45*sin(s*9.+gH.y*6.));
  vec3 p=c+vec3(cos(a)*r,sin(a)*r,sin(a*1.3+gH.y*5.)*r*.8);
  // slack: slow curls, larger for a few wild threads
  float w=uWild*(.030+.34*pow(gH.y,14.));
  p+=w*vec3(sin(s*11.+gH.x*40.+uTime*.35),sin(s*13.+gH.z*40.+uTime*.29),sin(s*9.+gH.y*40.));
  vec2 d=(p.xy-uHand.xy); float q=exp(-dot(d,d)*9.)*uHand.w; p.xy+=normalize(d+1e-4)*q*.16; p.z+=q*.10;
  gDeep=smoothstep(.08,-.30,p.z)*.32;
  return p;
}
vec3 warp(float s){
  float u=(gId+.5)/uN,h=step(.5,u); gDeep=0.;
  if(uFront>=.999){ // the cloth is finished: only the fringe is left of the loose threads
    float up=step(.42,gH.y),v=up,e=.012; vec3 a=clothAt(vec2(u,v),h).xyz,b=clothAt(vec2(u,mix(e,1.-e,v)),h).xyz;
    vec3 d=normalize(a-b); float l=uFringe*(.55+.45*gH.x),c=sin(gH.z*6.3+s*3.)*.5+sin(u*160.)*.8;
    gDeep=.25*(1.-s);
    return a+d*l*s+vec3(c*.022*s*s,0.,cos(gH.z*20.)*.018*s)+vec3(sin(uTime*.9+u*9.)*.02*s*s,0,0);
  }
  float f=uFront+(gH.x-.5)*.012,v=mix(f-.01,1.03,s); vec4 q=clothAt(vec2(u,min(v,1.)),h);
  float away=smoothstep(0.,.45,v-f)*uLoose; vec3 p=q.xyz;
  p+=away*vec3((n1(u*37.+v*3.)-.5)*.10+(gH.y-.5)*.04,0.,(gH.z-.5)*.30+sin(v*7.+gH.x*6.+uTime*.6)*.03);
  gDeep=smoothstep(.02,-.14,p.z-q.z)*.6;
  return p;
}
vec3 cord(float s){
  float row=uRow+mod(gId,uRowN),y0=(row*2.+.5)/(uRows*2.),y1=(row*2.+1.5)/(uRows*2.);
  float S=mix(uFrom,uFrac,s),x=(clamp(S,0.,1.)*511.+.5)/512.; vec4 c=PICK(uCurve,x,y0);
  vec3 t=normalize(PICK(uCurve,min(x+.004,.998),y0).xyz-PICK(uCurve,max(x-.004,.002),y0).xyz+1e-6),n=PICK(uCurve,x,y1).xyz;
  n=normalize(n-t*dot(n,t)+1e-6); vec3 b=cross(t,n);
  int kk=gI%7; float ply=uPlies>.5?(kk==0||kk==5?0.:kk==1||kk==6?1.:2.):floor(gH.x*3.),A=ply*2.0944+S*uTwist,B=gH.y*6.283-S*uTwist*1.9,r=sqrt(gH.z)*(1.+.25*pow(gH.y,18.)*sin(s*60.));
  vec2 o=vec2(cos(A),sin(A))*.52+vec2(cos(B),sin(B))*.50*r;
  gDeep=smoothstep(1.02,.45,length(o))*.92+.0;
  return c.xyz+(n*o.x+b*o.y)*c.w+uMove;
}
vec3 weft(float s){
  float k=(gId+1.-fract(uFront*160.))/uN,v=min(uFront+k*.16,1.),d=mod(gId+floor(uFront*160.),2.)*2.-1.;
  float u=s,h=step(.5,u); vec3 p=clothAt(vec2(u,v),h).xyz; float lift=smoothstep(0.,.8,k);
  p.x+=d*lift*lift*uAspect*2.6; p.z+=lift*(.16+.10*sin(s*8.+gH.x*9.))+.004; p.y+=lift*.10*sin(s*6.+gH.y*7.); gDeep=0.; return p;
}
#ifndef TO
vec3 place(float s){return FROM(s);}
#else
vec3 place(float s){
  float t=uSoft>0.?clamp(uMix*(1.13+uSoft)-s-gH.x*.12,0.,uSoft)/uSoft:clamp(uMix*1.45-gH.y*.45,0.,1.);
  t=t*t*(3.-2.*t);
  vec3 a=FROM(s); float da=gDeep; vec3 b=TO(s); gDeep=mix(da,gDeep,t);
  return mix(a,b,t)+vec3(0,0,sin(t*3.14159)*.12*(gH.z-.3));
}
#endif`;

// one program for each kind of journey: from, or from and to
const threadVS = (cast, from, to) => `#define FROM ${from}\n${to ? `#define TO ${to}\n` : ''}${from === 'warp' || to === 'warp' ? '#define DYED\n' : ''}${cast ? "#define CAST\n" : ""}
${NOISE}${DYES}${CLOTH}
uniform mat4 uCam; uniform vec3 uEye; uniform float uPx,uWide; uniform mat4 uSunM;
uniform sampler2D uIkat; uniform float uDye,uWhite; uniform vec4 uTint; uniform vec3 uTints[7];
${PLACE}
out vec3 vC,vT,vP; out float vX,vS,vDeep,vK; out vec4 vL; flat out float vId;
void main(){
  gI=gl_InstanceID; gId=float(gI); gH=h13(gId*1.37+2.1);
  float s=float(gl_VertexID>>1)/uSeg,side=float(gl_VertexID&1)*2.-1.,e=.35/uSeg;
  vec3 b=place(min(s+e,1.)),p=place(max(s-e,0.)),T=b-p; float L=length(T); T=L>1e-6?T/L:vec3(0,1,0); p=(p+b)*.5;
  // colour: the stream's dye, then the pattern of the cloth
  int k=gI%7; vec3 c=k==0?TEAL:k==1?MAGENTA:k==2?WHITE:k==3?WHITE:k==4?vec3(.80,.10,.012):k==5?TEAL:MAGENTA; if(gH.x>.965)c=INK;
  if(uTint.w>.5)c=uTint.rgb; if(uTint.w>1.5)c=uTints[gI%7];
  c*=.72+.56*gH.z;
  #ifdef DYED
  {
    float u=(gId+.5)/uN,v=uFront>=.999?step(.42,gH.y):mix(uFront,1.03,s);
    vec3 d=textureLod(uIkat,vec2(u,v)*uPat,0.).rgb; d=mix(d,WHITE*(.85+.2*gH.x),smoothstep(0.,1.,uWhite*2.3-v-gH.x*.3));
    c=mix(c,d,smoothstep(0.,1.,uDye*1.6-gH.x*.6));
  }
  #endif
  float w=uWide*(.8+.4*gH.y); 

  #ifdef CAST
  vec4 q=uSunM*vec4(p,1.); vec4 q2=uSunM*vec4(p+T*.01,1.); vec2 d2=normalize(q2.xy-q.xy+1e-6); q.xy+=vec2(-d2.y,d2.x)*side*max(w*.6,.0016); gl_Position=q;
  #else
  vec3 V=normalize(uEye-p),S=normalize(cross(T,V)+1e-6); float dist=length(uEye-p),least=uPx*dist*.62;
  vK=clamp(w/least,.45,1.); w=max(w,least); w*=smoothstep(0.,.02,L*uSeg);
  vec3 P=p+S*side*w; gl_Position=uCam*vec4(P,1.); vX=side; vS=s; vC=c; vT=T; vP=P; vDeep=gDeep; vId=gId;
  vL=uSunM*vec4(P+V*.004,1.);
  #endif
}`;

const threadFS = `
${NOISE}${SILK}${SHADOW}
in vec3 vC,vT,vP; in float vX,vS,vDeep,vK; in vec4 vL; flat in float vId; out vec4 o;
uniform vec3 uEye; uniform float uGlow,uPly; uniform sampler2D uWords; uniform vec4 uWordsAt; uniform float uUnder,uCeil,uFray,uShade;
void main(){
  if(gl_FragCoord.y>uCeil+h11(vId)*uFray)discard;
  // the headline: some threads pass under its letters
  if(uUnder>0.){
    vec2 q=(gl_FragCoord.xy-uWordsAt.xy)*uWordsAt.zw;
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture(uWords,q).a>.5){
      float over=step(uUnder*.985,h11(floor(vS*7.+h11(vId)*7.)+vId*3.1)); if(over<.5)discard;
    }
  }
  vec3 V=normalize(uEye-vP),T=normalize(vT),S=normalize(cross(T,V)),U=cross(S,T); float x=clamp(vX,-1.,1.);
  vec3 N=normalize(S*x*.92+U*sqrt(max(.02,1.-x*x*.85)));
  float px=fwidth(vX),near=1.-smoothstep(.25,.8,px); // close by: plies and fibres show
  float ply=sin(x*2.2+vS*uPly+vId*7.),fib=h21(vec2(floor(x*9.+vS*uPly*.8),floor(vS*uPly*1.7)+vId));
  T=normalize(T+S*near*.45*cos(x*2.2+vS*uPly+vId*7.));
  float sh=mix(1.,shade(vL,1.6,.0022),uShade),ao=1.-vDeep;
  vec3 c=vC*mix(1.,.60+.52*smoothstep(-.9,.5,ply)+.30*(fib-.5),near);
  vec3 col=silk(c,N,T,V,sh*mix(1.,ao,.75),ao,h11(vId*3.7));
  col*=mix(1.,.55+.45*ao,1.); col=mix(col,vC*2.1+.25*vC.grb*0.+.10,uGlow);
  o=vec4(srgb(col),1.);
}`;

// a soft halo for the thread that glows: round spots, close together, of which the brightest counts (gl.MAX), so a sharp bend leaves no edge
const haloVS = `
uniform mat4 uCam; uniform float uWide,uAspect,uN;
uniform sampler2D uCurve; uniform float uRows,uRow,uFrac;
out vec2 vQ; out float vS;
void main(){
  float s=(float(gl_InstanceID)+.5)/uN,x=(clamp(s*uFrac,0.,1.)*511.+.5)/512.; vQ=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vS=s;
  gl_Position=uCam*vec4(PICK(uCurve,x,(uRow*2.+.5)/(uRows*2.)).xyz,1.); gl_Position.xy+=vQ*uWide*vec2(1./uAspect,1.)*4.; }`;
const haloFS = `in vec2 vQ; in float vS; out vec4 o; uniform vec4 uTint; uniform float uGlow,uTime;
void main(){ float a=pow(max(0.,1.-length(vQ)),2.4)*uGlow*(.55+.45*pow(.5+.5*sin(vS*9.-uTime*3.),3.)); a*=smoothstep(0.,.05,vS)*smoothstep(1.,.95,vS); vec3 c=pow(uTint.rgb,vec3(1./2.2)); o=vec4(mix(c,vec3(1.),.25)*a,a); }`;

return { threadVS, threadFS, haloVS, haloFS };
})();
// shader-cloth
room['shader-cloth'] = (() => {
// The woven cloth: a satin of warp threads over a thin weft, dyed with the atlas pattern.
const { NOISE, DYES, CLOTH, SILK, SHADOW } = room['shader-common'];

const RELIEF = `
uniform float uRelief; uniform vec3 uReliefAt; uniform vec2 uReliefTurn; // height, place and scale, rotation
float box(vec2 p,vec4 b,float r){vec2 q=abs(p-b.xy)-b.zw+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
// a chat as it lies on the screen: head, messages from the left and from the right, the field below
const vec4 B[9]=vec4[9](vec4(-.335,.800,.058,.058),vec4(-.08,.800,.16,.020),vec4(-.13,.520,.27,.090),vec4(.16,.300,.24,.055),vec4(.10,.140,.30,.055),vec4(-.09,-.080,.31,.090),vec4(.13,-.330,.27,.110),vec4(-.20,-.570,.20,.055),vec4(-.03,-.835,.37,.052));
const float SIDE[9]=float[9](0.,0.,-1.,1.,1.,-1.,1.,-1.,0.);
float bubble(vec2 p,int i){ // every message has one sharp corner, on its sender's side
  vec2 q=p-B[i].xy; float r=min(.058,B[i].w); if(SIDE[i]*q.x>0.&&q.y<0.)r=.012; return box(p,B[i],r);
}
vec2 onPhone(vec2 w){vec2 p=(w-uReliefAt.xy)/uReliefAt.z; return vec2(p.x*uReliefTurn.x+p.y*uReliefTurn.y,-p.x*uReliefTurn.y+p.y*uReliefTurn.x);}
float relief(vec2 w){ // the shape that presses through the undyed cloth: a phone and its messages
  if(uRelief<=0.)return 0.;
  vec2 p=onPhone(w); float d=box(p,vec4(0,0,.46,1.),.13); if(d>1.3)return 0.;
  float h=(1.-smoothstep(-.05,.09,d))*.62+exp(-max(d,0.)*6.)*.24,m=1e3;
  for(int i=0;i<9;i++)m=min(m,bubble(p,i));
  h+=(1.-smoothstep(-.040,.045,m))*.10;
  float a=atan(p.y*.46,p.x); h+=.11*sin(a*17.+2.*sin(a*3.))*smoothstep(.02,.16,d)*exp(-max(d,0.)*3.2); // the pull of the cloth around it
  return h*uRelief;
}`;

const clothVS = (cast) => `${cast ? "#define CAST\n" : ""}
layout(location=0) in vec2 aUV;
${CLOTH}${NOISE}${RELIEF}
uniform mat4 uCam,uSunM; uniform float uHalf,uHang;
out vec3 vP,vN,vT; out vec2 vUV; out float vHollow; out vec4 vL;
void main(){
  vec2 uv=vec2((aUV.x+uHalf)*.5,aUV.y),e=vec2(.006,.008);
  vec4 c=clothAt(uv,uHalf); vec3 p=c.xyz;
  #ifdef CAST
  p.z+=relief(p.xy); p.y+=smoothstep(.93,1.,uv.y)*uHang;
  gl_Position=uSunM*vec4(p,1.);
  #else
  vec2 x0=vec2(max(uv.x-e.x,uHalf*.5),uv.y),x1=vec2(min(uv.x+e.x,uHalf*.5+.5),uv.y),y0=vec2(uv.x,max(uv.y-e.y,0.)),y1=vec2(uv.x,min(uv.y+e.y,1.));
  vec3 a=clothAt(x1,uHalf).xyz-clothAt(x0,uHalf).xyz,b=clothAt(y1,uHalf).xyz-clothAt(y0,uHalf).xyz;
  vN=normalize(cross(a,b)); vT=normalize(b); p.z+=relief(p.xy);
  vP=p; vUV=uv; vHollow=c.w; gl_Position=uCam*vec4(p,1.); vL=uSunM*vec4(p,1.);
  #endif
}`;

const clothFS = `
${NOISE}${DYES}${SILK}${SHADOW}${RELIEF}
in vec3 vP,vN,vT; in vec2 vUV; in float vHollow; in vec4 vL; out vec4 o;
uniform sampler2D uIkat; uniform vec3 uEye; uniform vec2 uPat,uYarns; uniform float uFront,uDye,uWhite,uWeave; float drained;
void main(){
  float U=vUV.x*uYarns.x,W=vUV.y*uYarns.y,i=floor(U),r=h11(i+17.);
  if(uFront<.999&&vUV.y>uFront+(r-.5)*.010)discard;
  vec3 V=normalize(uEye-vP),N=normalize(vN),T=normalize(vT); float face=dot(N,V)<0.?-1.:1.; N*=face;
  if(uRelief>0.){float e=.004;vec2 w=vP.xy;float h=relief(w);vec3 g=vec3((relief(w+vec2(e,0))-h)/e,(relief(w+vec2(0,e))-h)/e,0.);N=normalize(N-g*face);T=normalize(T+vec3(0,0,g.y));}
  vec3 S=normalize(cross(T,N));
  drained=smoothstep(0.,1.,uWhite*2.3-vUV.y-r*.3); // the dye runs out along every thread
  vec3 dyed=texture(uIkat,vUV*uPat).rgb;
  vec3 c=mix(dyed,WHITE*vec3(1.02,1.0,.98)*(.94+.10*r),drained);
  // threads: seen one by one only when the camera is close
  float fu=fwidth(U),fv=fwidth(W),near=(1.-smoothstep(.14,.34,fu))*uWeave; 
  float streak=mix(n1(vUV.x*uYarns.x*.21+n1(vUV.y*5.)*1.5),r,.5);
  float ao=exp(-max(0.,vHollow*face)*4.2);
  if(near>0.){
    float x=fract(U)-.5,row=floor(W),y=fract(W)-.5;
    float up=step(mod(row+floor(i)*3.,8.),.5);                         // satin of eight: the weft shows once in eight
    float dip=1.-smoothstep(.2,1.3,min(abs(mod(W+i*3.,8.)-.5),8.-abs(mod(W+i*3.,8.)-.5)));  // the warp bends down beside it
    vec3 warpN=normalize(N+S*x*1.75+T*dip*.5*sign(y)),weftN=normalize(N+T*y*1.6+S*x*.5);
    float edge=smoothstep(.5,.30,abs(x)),tw=sin((x*2.6+W*.62)*3.14159+r*6.);
    vec3 warpC=c*(.45+.62*edge)*(.86+.20*tw)*(1.-.45*dip)*(.9+.25*h21(vec2(floor(x*8.)+i*9.,floor(W*2.3))));
    vec3 weftC=mix(vec3(.16,.012,.05),WHITE*.9,drained)*(.4+.6*smoothstep(.5,.2,abs(y)));
    N=normalize(mix(N,mix(warpN,weftN,up),near)); c=mix(c,mix(warpC,weftC,up),near);
    T=normalize(mix(T,mix(T+S*.22*cos(x*2.6+W*.62),S,up),near)); ao*=mix(1.,.55+.45*edge,near);
  }
  float graze=pow(1.-max(dot(N,V),0.),2.); c=mix(c,mix(vec3(.42,.02,.12),WHITE,drained),graze*.18);   // shot silk: the weft's colour at the turn of a fold
  float sh=shade(vL,2.6,.0035);
  vec3 col=silk(c,N,T,V,sh,ao,streak);
  if(face<0.)col*=.80;
  col*=1.+.16*drained;
  if(uRelief>0.){ // the screen shines through the undyed silk: light and colour, not one word
    vec2 p=onPhone(vP.xy); float on=uRelief/.115,d=box(p,vec4(0,0,.43,.97),.11),lit=1.-smoothstep(-.10,.10,d); vec3 g=vec3(.30,.76,.82);
    for(int i=2;i<9;i++){float k=1.-smoothstep(-.065,.070,bubble(p,i)); g=mix(g,SIDE[i]>0.?vec3(1.05,.30,.02):vec3(1.05,1.02,.98),k*.92);}
    col=mix(col,g*(.30+.95*dot(col,vec3(.33)))*(.93+.14*streak),lit*.86*on);
    col+=vec3(.04,.30,.32)*exp(-max(d,0.)*3.6)*(1.-lit)*.75*on;
  }
  o=vec4(srgb(col),1.);
}`;

return { clothVS, clothFS };
})();
// shader-phone
room['shader-phone'] = (() => {
// The phone, and the shadow everything throws on the page.
const { NOISE, SHADOW, SILK } = room['shader-common'];
const phoneVS = (cast) => `${cast ? "#define CAST\n" : ""}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aPart;
uniform mat4 uCam,uSunM,uModel; out vec3 vP,vN,vO; out float vPart; out vec4 vL;
void main(){ vec4 p=uModel*vec4(aP,1.); 
  #ifdef CAST
  gl_Position=uSunM*p;
  #else
  vP=p.xyz; vN=normalize(mat3(uModel)*aN); vO=aP; vPart=aPart; gl_Position=uCam*p; vL=uSunM*p;
  #endif
}`;
const phoneFS = `${NOISE}${SILK}${SHADOW}
in vec3 vP,vN,vO; in float vPart; in vec4 vL; out vec4 o;
uniform vec3 uEye; uniform sampler2D uScreenA,uScreenB; uniform float uTurn; uniform vec2 uBody; uniform float uLit;
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vP),R=reflect(-V,N); float sh=shade(vL,3.,.004);
  float sky=smoothstep(-.3,.9,R.y+.35*R.x),strip=smoothstep(.80,.90,dot(R,normalize(vec3(-.55,.55,.62))));
  if(vPart>.5&&vPart<1.5){
    float d=rr(vO.xy,uBody-.020,.108); float aa=fwidth(d);
    vec2 q=(vO.xy/(uBody-.020))*.5+.5;
    float col=floor(q.x*150.),t=uTurn*1.7-.25*h11(col)-.45*q.y; // the new picture is woven in, thread by thread
    vec3 a=texture(uScreenA,q,-.35).rgb,b=texture(uScreenB,q,-.35).rgb;
    vec3 s=mix(a,b,smoothstep(0.,.03,t)); s*=mix(.80,1.,sh)*uLit;
    vec3 glass=vec3(.006)+sky*.03;
    vec3 c=mix(s,glass,smoothstep(-aa,aa,d));
    float fres=.03+.5*pow(1.-max(dot(N,V),0.),5.); c+=(sky*.5+strip*1.1)*fres;
    vec3 e=mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); o=vec4(e,1.); return;
  }
  vec3 m=vec3(.10,.095,.10); float br=.5+.5*n1(vO.y*400.); 
  vec3 c=m*(.35+.8*sky)*mix(.5,1.,sh)+vec3(1.,.95,.9)*strip*.55*mix(.4,1.,sh)+pow(1.-max(dot(N,V),0.),3.)*.25*vec3(.9,.95,1.);
  c*=.95+.05*br; o=vec4(srgb(c),1.);
}`;
const groundVS = `uniform mat4 uCam,uSunM; uniform float uZ,uFlat; uniform vec2 uSpan; out vec4 vL; out vec2 vQ;
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vQ=p; vec4 w=uFlat>.5?vec4(p.x*uSpan.x,uZ,-p.y*uSpan.y,1.):vec4(p*uSpan,uZ,1.); vL=uSunM*w; gl_Position=uCam*w;}`;
const groundFS = `${NOISE}${SHADOW} in vec4 vL; in vec2 vQ; out vec4 o; uniform float uDark;
void main(){ float s=uTaps>4?(shade(vL,14.,.002)+shade(vL,30.,.002)+shade(vL,6.,.002))/3.:shade(vL,16.,.002); float a=(1.-s)*uDark; o=vec4(vec3(.05,.0,.03)*a,a); }`;

return { phoneVS, phoneFS, groundVS, groundFS };
})();
// math
room['math'] = (() => {
// Small helpers: easing, noise, 4x4 matrices (column-major, as WebGL wants them).
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  }
  return o;
}
function lookAt(eye, at, up = [0, 1, 0]) {
  const z = norm(sub(eye, at)), x = norm(cross(up, z)), y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
// shift moves the finished picture on the screen (in clip units), like a view camera's shift lens
function perspective(tanHalf, aspect, near, far, shift = [0, 0]) {
  const f = 1 / tanHalf, nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -shift[0], -shift[1], (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function ortho(w, h, near, far) {
  return new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (far - near), 0, 0, 0, -(far + near) / (far - near), 1]);
}
function pose(p, [rx, ry, rz], s) {
  const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  // Ry * Rx * Rz
  return new Float32Array([
    s * (c * e + d * b * f), s * a * f, s * (-d * e + c * b * f), 0,
    s * (-c * f + d * b * e), s * a * e, s * (d * f + c * b * e), 0,
    s * d * a, s * -b, s * c * a, 0, p[0], p[1], p[2], 1]);
}
const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
function noise1(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(hash(i), hash(i + 1), u) * 2 - 1; }

// Catmull-Rom through points, t in 0..1
function spline(pts, t) {
  const n = pts.length - 1, x = clamp(t) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i;
  const p = (k) => pts[clamp(k, 0, n)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return [0, 1, 2].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}

return { clamp, mix, smooth, mix3, sub, add, cross, dot, norm, mul, lookAt, perspective, ortho, pose, apply, hash, noise1, spline };
})();
// cloth
room['cloth'] = (() => {
// The cloth: a grid of points pulled toward the pose of the moment, tied to their neighbours,
// with weight and inertia. Two halves side by side, so that it can part like a curtain.
const { clamp } = room['math'];

class Cloth {
  constructor(n = 44, m = 60) {
    Object.assign(this, { n, m, w: 2 * (n + 2), h: m + 2, count: 2 * n * m });
    for (const k of ['p', 'q', 'g']) this[k] = new Float32Array(this.count * 3);
    this.data = new Float32Array(this.w * this.h * 4);
    this.u = new Float32Array(2 * n); this.v = new Float32Array(m);
    for (let i = 0; i < 2 * n; i++) this.u[i] = i < n ? .5 * i / (n - 1) : .5 + .5 * (i - n) / (n - 1);
    for (let j = 0; j < m; j++) this.v[j] = j / (m - 1);
    this.out = new Float32Array(3); this.fresh = true; this.energy = 1;
  }
  // pose(u, v, side, out) writes the point where the cloth would like to be
  // (every other row a frame: the wish moves slowly, the points follow it every frame)
  aim(pose, whole) {
    const { n, m, g, out } = this, all = whole || this.fresh, by = all ? 1 : 2; this.odd = (this.odd | 0) ^ 1;
    for (let j = all ? 0 : this.odd; j < m; j += by) for (let i = 0, k = j * n * 6; i < 2 * n; i++, k += 3) {
      pose(this.u[i], this.v[j], i < n ? 0 : 1, out); g[k] = out[0]; g[k + 1] = out[1]; g[k + 2] = out[2];
    }
    if (this.fresh) { this.p.set(g); this.q.set(g); this.fresh = false; }
  }
  step(o) {
    const { n, m, p, q, g } = this, N = 2 * n, damp = o.damp, k0 = o.pull, hand = o.hand;
    let e = 0;
    for (let k = 0; k < p.length; k += 3) {
      let fx = 0, fy = 0, fz = 0;
      if (hand) { // the hand: found on the screen, so it works from every camera
        const M = hand.m, x = p[k], y = p[k + 1], z = p[k + 2], w = M[3] * x + M[7] * y + M[11] * z + M[15];
        const dx = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w - hand.x) * hand.a, dy = (M[1] * x + M[5] * y + M[9] * z + M[13]) / w - hand.y;
        const d = (dx * dx + dy * dy) * hand.r;
        if (d < 5) { const f = Math.exp(-d) * hand.f; fx = hand.dx * f + dx * f * .05; fy = hand.dy * f + dy * f * .05; fz = -f * hand.push; }
      }
      for (let c = 0; c < 3; c++) {
        const now = p[k + c], vel = (now - q[k + c]) * damp;
        q[k + c] = now; p[k + c] = now + vel + (g[k + c] - now) * k0 + (c === 0 ? fx : c === 1 ? fy : fz);
        e += vel * vel;
      }
    }
    this.energy = e / this.count;
    for (let t = 0; t < o.ties; t++) for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < N; i++, k += 3) {
      if (i !== n - 1 && i !== N - 1) this.tie(k, k + 3, o.stiff);
      if (j < m - 1) this.tie(k, k + N * 3, o.stiff);
    }
    if (o.joined) for (let j = 0; j < m; j++) { // one sheet again: both edges of the parting are the same line
      const a = (j * N + n - 1) * 3, b = a + 3;
      for (let c = 0; c < 3; c++) p[a + c] = p[b + c] = (p[a + c] + p[b + c]) / 2;
    }
  }
  tie(a, b, s) {
    const { p, g } = this;
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
    const X = g[b] - g[a], Y = g[b + 1] - g[a + 1], Z = g[b + 2] - g[a + 2];
    const l = Math.sqrt(x * x + y * y + z * z) || 1e-6, r = Math.sqrt(X * X + Y * Y + Z * Z), d = clamp((l - r) / l, -.5, .5) * .5 * s;
    p[a] += x * d; p[a + 1] += y * d; p[a + 2] += z * d; p[b] -= x * d; p[b + 1] -= y * d; p[b + 2] -= z * d;
  }
  // points for the graphics card: xyz and, in w, how hollow the cloth is there (for soft shade in the folds)
  pack() {
    const { n, m, w, h, p, data } = this, N = 2 * n;
    for (let j = 0; j < m; j++) for (let i = 0; i < N; i++) {
      const s = (j * N + i) * 3, d = ((j + 1) * w + (i < n ? i + 1 : i + 3)) * 4;
      data[d] = p[s]; data[d + 1] = p[s + 1]; data[d + 2] = p[s + 2]; data[d + 3] = this.hollow(i, j);
    }
    // one more row outside every edge, so that smoothing ends exactly on the edge
    const ext = (to, a, b) => { for (let c = 0; c < 4; c++) data[to + c] = c === 3 ? data[a + c] : 2 * data[a + c] - data[b + c]; };
    for (let j = 1; j <= m; j++) for (let s = 0; s < 2; s++) {
      const r = (j * w + s * (n + 2)) * 4;
      ext(r, r + 4, r + 8); ext(r + (n + 1) * 4, r + n * 4, r + (n - 1) * 4);
    }
    for (let i = 0; i < w; i++) { ext(i * 4, (w + i) * 4, (2 * w + i) * 4); ext(((h - 1) * w + i) * 4, ((h - 2) * w + i) * 4, ((h - 3) * w + i) * 4); }
    return data;
  }
  hollow(i, j) {
    const { n, m, p } = this, N = 2 * n, at = (a, b) => (b * N + a) * 3;
    const lo = i < n ? 0 : n, hi = i < n ? n - 1 : N - 1, S = 2;
    const a = at(Math.max(lo, i - S), j), b = at(Math.min(hi, i + S), j), c = at(i, Math.max(0, j - S)), d = at(i, Math.min(m - 1, j + S)), o = at(i, j);
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[c], vy = p[d + 1] - p[c + 1], vz = p[d + 2] - p[c + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    if (i - S < lo || i + S > hi || j < S || j + S >= m) return 0;
    const lx = p[a] + p[b] + p[c] + p[d] - 4 * p[o], ly = p[a + 1] + p[b + 1] + p[c + 1] + p[d + 1] - 4 * p[o + 1], lz = p[a + 2] + p[b + 2] + p[c + 2] + p[d + 2] - 4 * p[o + 2];
    return (lx * nx + ly * ny + lz * nz) / l / (Math.sqrt(ux * ux + uy * uy + uz * uz) + Math.sqrt(vx * vx + vy * vy + vz * vz) + 1e-4);
  }
}

return { Cloth };
})();
// phone
room['phone'] = (() => {
// The phone's body: a rounded slab built ring by ring, so its edge catches the light. Part 1 is the screen side.
const BODY = [.4613, 1]; // half width, half height
function phoneMesh() {
  const P = [], I = [], R = .128, D = .046, seg = 12, ring = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= seg; i++) {
    const a = (a0 + 90 * i / seg) * Math.PI / 180; ring.push([sx * (BODY[0] - R), sy * (BODY[1] - R), Math.cos(a), Math.sin(a)]);
  }
  const n = ring.length, profile = []; // inset, z, normal out, normal z
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; profile.push([.014 * (1 - Math.sin(a)), D - .014 * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; profile.push([.014 * (1 - Math.cos(a)), -D + .014 * (1 - Math.sin(a)), Math.cos(a), -Math.sin(a)]); }
  for (const [inset, z, o, nz] of profile) for (const [x, y, c, s] of ring) P.push(x + c * (R - inset), y + s * (R - inset), z, c * o, s * o, nz, 0);
  for (let r = 0; r < profile.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = r * n + i, b = r * n + j, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
  for (const [z, nz, part] of [[D, 1, 1], [-D, -1, 2]]) {
    const base = P.length / 7; P.push(0, 0, z, 0, 0, nz, part);
    for (const [x, y, c, s] of ring) P.push(x + c * (R - .014), y + s * (R - .014), z, 0, 0, nz, part);
    for (let i = 0; i < n; i++) I.push(base, base + 1 + i, base + 1 + (i + 1) % n);
  }
  for (const [y, h, x] of [[.42, .11, 1], [.50, .07, -1], [.30, .07, -1]]) { // the keys on the sides
    const base = P.length / 7, X = x * (BODY[0] + .010), d = .014;
    for (const [yy, zz] of [[y - h, -d], [y + h, -d], [y + h, d], [y - h, d]]) P.push(X, yy, zz, x, 0, 0, 0);
    for (const [yy, zz] of [[y - h, -d], [y + h, -d], [y + h, d], [y - h, d]]) P.push(X - x * .02, yy, zz, 0, zz > 0 ? .3 : -.3, zz > 0 ? 1 : -1, 0);
    I.push(base, base + 1, base + 2, base, base + 2, base + 3); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(base + i, base + j, base + 4 + i, base + j, base + 4 + j, base + 4 + i); }
  }
  return { points: new Float32Array(P), index: new Uint16Array(I) };
}

return { BODY, phoneMesh };
})();
// cords
room['cords'] = (() => {
// The cords: paths that yarns follow. Each path is two rows of a texture: points (with thickness) and normals.
const { cross, dot, norm, sub, add, spline, mix, clamp, smooth } = room['math'];

const SAMPLES = 512, ROWS = 11, KEY = 0, LOGO = 1, LINKS = 2, SEAM = 9, NEEDLE = 10;
const paths = new Float32Array(SAMPLES * ROWS * 2 * 4);

// points evenly spaced along the path; r(t) is the thickness
function lay(row, pts, r, dense = 900) {
  const line = [], len = [0];
  for (let i = 0; i <= dense; i++) { line.push(spline(pts, i / dense)); if (i) len.push(len[i - 1] + Math.hypot(...sub(line[i], line[i - 1]))); }
  let k = 0, n = null, before = null; const all = len[dense];
  for (let i = 0; i < SAMPLES; i++) {
    const at = all * i / (SAMPLES - 1); while (k < dense - 1 && len[k + 1] < at) k++;
    const f = clamp((at - len[k]) / (len[k + 1] - len[k] || 1)), p = add(line[k], sub(line[k + 1], line[k]), f), t = norm(sub(line[k + 1], line[k]));
    if (!n) n = norm(cross(t, Math.abs(t[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
    else { const b = cross(before, t), s = Math.hypot(...b); if (s > 1e-6) n = norm(sub(n, [t[0] * dot(n, t), t[1] * dot(n, t), t[2] * dot(n, t)])); }
    before = t;
    const a = (row * 2 * SAMPLES + i) * 4, c = a + SAMPLES * 4;
    paths.set(p, a); paths[a + 3] = r(i / (SAMPLES - 1)); paths.set(n, c); paths[c + 3] = 0;
  }
  return all;
}

// The free end of the cord, tied into a key: ring, shaft and two bits. It lies on the belly of the bundle.
function layKey(neck, belly, floor) {
  const pts = [], R = .080, wind = 2.6, a = belly * 1.06, b = (neck - floor) * .53, yc = floor + (neck - floor) * .47;
  for (let i = 0; i <= wind * 14; i++) { const w = i / 14 * 2 * Math.PI + 1.571 - wind * 2 * Math.PI; pts.push([Math.cos(w) * R, neck - .015 + (i / 14 - wind / 2) * .030, Math.sin(w) * R]); }
  const top = neck - .17, r = .092, cx = 0, cy = top - r, end = cy - r - .13, key = [];
  key.push([.01, neck - .07], [.0, neck - .11]);
  for (let i = 0; i <= 27; i++) { const w = Math.PI / 2 - i / 18 * 2 * Math.PI; key.push([cx + Math.cos(w) * r, cy + Math.sin(w) * r]); }
  // the bits: the line steps out and back twice, like the teeth of a key
  for (const y of [.03, .08]) key.push([0, cy - r - y]);
  for (const y of [end, end - .125]) key.push([0, y + .012], [.02, y], [.085, y], [.118, y - .012], [.120, y - .032], [.120, y - .046], [.100, y - .062], [.03, y - .062], [.004, y - .074], [0, y - .10]);
  for (const [x, y] of key) {
    const u = 1 - (x * x) / (a * a) - ((y - yc) / b) ** 2; let z = a * Math.sqrt(Math.max(.0, u)) + .022;
    z = Math.max(z, R + .02 + (neck - y) * .25); pts.push([x, y, z]);
  }
  lay(KEY, pts, (t) => .0165 * Math.min(1, t * 30 + .3), 1600);
  return end;
}

// One line draws the logo: in from the right, along the base, round the bubble and up into the 1.
function layLogo(cx, cy, size, from) {
  const k = size / 710, P = (x, y, z = 0) => [cx + (x - 518) * k, cy - (y - 505) * k, z], pts = [];
  pts.push(...from, P(1000, 905, .02), P(760, 868), P(640, 860), P(540, 860), P(400, 860), P(280, 860), P(205, 860), P(172, 852), P(163, 820), P(163, 740), P(163, 620));
  for (let i = 0; i <= 34; i++) { const w = Math.PI - i / 34 * 1.5 * Math.PI; pts.push(P(518 + Math.cos(w) * 355, 505 - Math.sin(w) * 355, .03 * Math.sin(i / 34 * 6.28))); }
  const n0 = pts.length;
  pts.push(P(519, 838, .06), P(519, 800, .08), P(519, 750, .08), P(519, 680, .07), P(519, 600, .06), P(519, 500, .06), P(519, 420, .06), P(519, 345, .06), P(503, 306, .06), P(466, 334, .06), P(428, 370, .06), P(388, 408, .06), P(350, 444, .06));
  const all = pts.length - 1;
  lay(LOGO, pts, (t) => t, 1800);
  // thickness by place: a loose fan at first, a cord round the bubble, a thick one in the 1
  const a = LOGO * 2 * SAMPLES * 4; let inner = false;
  for (let i = 0; i < SAMPLES; i++) {
    const x = (paths[a + i * 4] - cx) / k + 518, y = 505 - (paths[a + i * 4 + 1] - cy) / k; if (i > 340 && Math.abs(x - 518) < 14 && y > 780 && y < 850) inner = true;
    let r = 33; if (x > 640 && i < 180) r = mix(33, 150, clamp((x - 640) / 900)); if (inner) r = mix(60, 33, smooth(690, 850, y)); const end = clamp((i - SAMPLES + 17) / 16); r *= Math.sqrt(1 - end * end); // a round end, as in the logo
    paths[a + i * 4 + 3] = r * k;
  }
  return n0 / all;
}

// The quiet white page is sewn: one cord runs above every part of it, turning at the margins, and leaves at the side.
// rules: [{ y, a, b }] in window widths and heights turned into the picture's units; out: how far to the side it turns
function laySeam(rules, A, r) {
  const pts = [], n = rules.length; let dir = 1;
  rules.forEach(({ y, a, b }, i) => {
    const from = dir > 0 ? a : b, to = dir > 0 ? b : a, len = to - from, steps = 9;
    if (!i) pts.push([-dir * (A + .25), y + .10, .02], [-dir * (A + .08), y + .035, .02]);
    for (let k = 0; k <= steps; k++) pts.push([from + len * k / steps, y + Math.sin(k * 2.1 + i * 1.7) * .0035, .012]); // laid by hand, not with a ruler
    const next = rules[i + 1];
    if (next) { // round the margin, down, and back
      const R = Math.min(r, (y - next.y) / 2.2), x = to + dir * R;
      for (let k = 1; k <= 5; k++) { const w = k / 5 * Math.PI / 2; pts.push([to + dir * Math.sin(w) * R, y - R + Math.cos(w) * R, .012]); }
      const down = y - next.y - 2 * R, m = Math.max(1, Math.round(down / .12)); for (let k = 1; k < m; k++) pts.push([x + Math.sin(k * 1.9 + i) * .003, y - R - down * k / m, .012]);
      for (let k = 0; k <= 5; k++) { const w = k / 5 * Math.PI / 2, side = next.y + R; pts.push([to + dir * Math.cos(w) * R, side - Math.sin(w) * R, .012]); }
      dir = -dir;
    } else pts.push([to + dir * .12, y - .004, .02], [dir * (A + .1), y - .05, .02], [dir * (A + .35), y - .12, .02]);
  });
  return lay(SEAM, pts, () => 1, Math.max(900, pts.length * 14));
}
const thicken = (row, w) => { const a = (row * 2 * SAMPLES) * 4; for (let i = 0; i < SAMPLES; i++) paths[a + i * 4 + 3] = w; };
// the needle, ahead of the cord's end
function layNeedle(at, size) {
  const a = SEAM * 2 * SAMPLES * 4, x = clamp(at) * (SAMPLES - 1), i = Math.min(SAMPLES - 2, x | 0), f = x - i, P = (k) => [0, 1, 2].map((c) => paths[a + clamp(k, 0, SAMPLES - 1) * 4 + c]);
  const p = add(P(i), sub(P(i + 1), P(i)), f), t = norm(sub(P(i + 3), P(Math.max(0, i - 2))));
  lay(NEEDLE, [add(p, t, -.012), add(p, t, size * .3), add(p, t, size * .7), add(p, t, size)].map((q) => [q[0], q[1], q[2] + .012]), (s) => size * .030 * Math.min(1, s * 12 + .5) * Math.min(1, (1 - s) * 3.2), 60);
}
const seamY = (i) => paths[(SEAM * 2 * SAMPLES + i) * 4 + 1];

return { SAMPLES, paths, lay, layKey, layLogo, laySeam, thicken, layNeedle, seamY, ROWS, KEY, LOGO, LINKS, SEAM, NEEDLE };
})();
// render
room['render'] = (() => {
// Draws one moment of the story.
const { start, program, texture, positions, pictureTexture, target } = room['gl'];
const { ikatVS, ikatFS } = room['shader-ikat'];
const { threadVS, threadFS, haloVS, haloFS } = room['shader-thread'];
const { clothVS, clothFS } = room['shader-cloth'];
const { phoneVS, phoneFS, groundVS, groundFS } = room['shader-phone'];
const { Cloth } = room['cloth'];
const { phoneMesh, BODY } = room['phone'];
const { paths, SAMPLES, ROWS, KEY, LOGO, SEAM, NEEDLE } = room['cords'];
const { lookAt, perspective, ortho, mul, norm, add } = room['math'];

const NOTHING = 'void main(){}', SUN = norm([-.46, .66, .60]), BIG = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, .1, 0, 0, 0, 0, 1]), U = { cloth: 0, ikat: 1, curve: 2, shadow: 3, a: 4, b: 5, words: 6 };
const TEAL = [.010, .400, .335], MAGENTA = [.600, .006, .105], SAFFRON = [.950, .385, .012], PLIES = new Float32Array([TEAL, MAGENTA, SAFFRON, SAFFRON, SAFFRON, TEAL, MAGENTA].flat());

class Stage {
  constructor(canvas, small) {
    const gl = this.gl = start(canvas); if (!gl) return;
    this.canvas = canvas; this.small = small; this.shadowSize = small ? 768 : 1024;
    this.P = {
      ikat: program(gl, ikatVS, ikatFS, 'ikat'), cloth: program(gl, clothVS(0), clothFS, 'cloth'), clothCast: program(gl, clothVS(1), NOTHING, 'cloth cast'),
      halo: program(gl, haloVS, haloFS, 'halo'),
      phone: program(gl, phoneVS(0), phoneFS, 'phone'), phoneCast: program(gl, phoneVS(1), NOTHING, 'phone cast'), ground: program(gl, groundVS, groundFS, 'ground'),
    };
    // thread programs, the first view's first; each is used as soon as it is ready
    for (const [name, from, to] of [['flight', 'flight'], ['weave', 'flight', 'warp'], ['weft', 'weft'], ['fringe', 'warp'], ['draw', 'flight', 'cord'], ['cord', 'cord']]) {
      this.P[name] = program(gl, threadVS(0, from, to), threadFS, name); if (name !== 'fringe') this.P[name + 'Cast'] = program(gl, threadVS(1, from, to), NOTHING, name + ' cast');
    }
    this.sim = small ? new Cloth(34, 46) : new Cloth(44, 60);
    this.empty = gl.createVertexArray();
  }
  get compiled() { return ['ikat', 'ground', 'flight', 'flightCast'].every((k) => this.P[k].ready()); }
  prog(name) { const p = this.P[name]; if (!p) return null; if (!p.done) { if (!p.ready()) return null; p.finish(); p.done = true; } return p; }
  finish() {
    const { gl, sim, small } = this;
    this.putCloth = positions(gl, U.cloth, sim.w, sim.h);
    const iw = small ? 768 : 1280, ih = iw * 2;
    this.ikatTex = texture(gl, U.ikat, { w: iw, h: ih, inner: gl.SRGB8_ALPHA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, wrap: gl.REPEAT });
    const f = target(gl, this.ikatTex); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, iw, ih);
    gl.bindVertexArray(this.empty); gl.disable(gl.DEPTH_TEST); this.prog('ikat').use(); this.P.ikat.set({ uSize: [iw, ih] }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f);
    gl.activeTexture(gl.TEXTURE0 + U.ikat); gl.bindTexture(gl.TEXTURE_2D, this.ikatTex); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (gl.aniso) gl.texParameterf(gl.TEXTURE_2D, gl.aniso.TEXTURE_MAX_ANISOTROPY_EXT, small ? 4 : 8);
    this.putCurves = positions(gl, U.curve, SAMPLES, ROWS * 2); this.putCurves(paths);
    const S = this.shadowSize;
    this.shadowTex = texture(gl, U.shadow, { w: S, h: S, inner: gl.DEPTH_COMPONENT24, format: gl.DEPTH_COMPONENT, type: gl.UNSIGNED_INT });
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    this.shadowTo = target(gl, this.shadowTex, gl.DEPTH_ATTACHMENT);
    for (const u of [U.a, U.b, U.words]) texture(gl, u, { w: 1, h: 1, data: new Uint8Array([255, 255, 255, 0]), inner: gl.RGBA, format: gl.RGBA, type: gl.UNSIGNED_BYTE });
    this.meshCloth(small ? 60 : 104, small ? 84 : 132); this.meshPhone();
  }
  buffer(data, attributes, stride, index) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    attributes.forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, at); });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n: index.length };
  }
  meshCloth(a, b) {
    const p = [], q = [];
    for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) p.push(i / a, j / b);
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const k = j * (a + 1) + i; q.push(k, k + 1, k + a + 1, k + 1, k + a + 2, k + a + 1); }
    this.clothMesh = this.buffer(new Float32Array(p), [[2, 0]], 8, new Uint16Array(q));
  }
  meshPhone() { const m = phoneMesh(); this.phoneMesh = this.buffer(m.points, [[3, 0], [3, 12], [1, 24]], 28, m.index); }
  // have the driver build the later programs in quiet moments, one a frame, so that no chapter starts with a jolt
  get cool() { return !!this.cold && !this.cold.length; }
  warm() {
    const gl = this.gl; this.cold ??= Object.keys(this.P).filter((k) => !['ikat', 'flight', 'flightCast'].includes(k));
    if (!this.cold.length) return; const p = this.prog(this.cold[0]); if (!p) return; this.cold.shift();
    p.use(); p.set({ uCloth: U.cloth, uIkat: U.ikat, uCurve: U.curve, uShadow: U.shadow, uScreenA: U.a, uScreenB: U.b, uWords: U.words, uRows: ROWS, uSeg: 1, uTaps: 8, uN: 9, uFrac: 1, uAspect: 1 });
    const cast = p.name.endsWith('cast'); gl.bindFramebuffer(gl.FRAMEBUFFER, cast ? this.shadowTo : null); gl.viewport(0, 0, 1, 1); gl.bindVertexArray(this.empty); if (!p.name.startsWith('cloth') && !p.name.startsWith('phone')) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    if (p.name.startsWith('phone')) { gl.bindVertexArray(this.phoneMesh.vao); gl.drawElements(gl.TRIANGLES, 3, gl.UNSIGNED_SHORT, 0); }
    if (!p.name.startsWith('cloth')) return; // drivers build the cloth anew when the veil's relief is first switched on: do that now too
    p.set({ uTaps: 8, uRelief: .1, uReliefAt: [0, 0, 1], uReliefTurn: [1, 0], uGrid: [this.sim.n, this.sim.m], uEye: [0, 0, 4], uFront: 1, uWhite: 1, uYarns: [900, 300], uWeave: 1, uPat: [1, 1], uSun: SUN, uCam: BIG, uSunM: BIG });
    gl.bindVertexArray(this.clothMesh.vao); gl.drawElements(gl.TRIANGLES, this.clothMesh.n, gl.UNSIGNED_SHORT, 0);
  }
  picture(which, img) { pictureTexture(this.gl, U[which], img); }
  words(canvas) { // the headline's letters, so that threads can pass under them
    const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + U.words); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  }
  curves(first = 0, count = ROWS) {
    this.putCurves(paths, first * 2, count * 2);
  }

  draw(s, L, t, hand, wordsAt) {
    const { gl, sim } = this, w = this.canvas.width, h = this.canvas.height, A = L.A, q = L.quality;
    const cam = mul(perspective(.25, A, .05, 14, s.shift), lookAt(s.eye, s.at)), S = s.sunSize;
    const sunM = mul(ortho(S, S, .5, 11), lookAt(add(s.sunAt, SUN, 5), s.sunAt));
    this.cam = cam;
    if (s.cloth) this.putCloth(sim.pack());
    const pat = [s.W / 1.12, s.H / 2.24], N = Math.round((L.wide ? 1500 : 780) * q);
    const all = { uCam: cam, uSunM: sunM, uSun: SUN, uEye: s.eye, uCloth: U.cloth, uIkat: U.ikat, uCurve: U.curve, uShadow: U.shadow, uShadowPx: 1 / this.shadowSize, uGrid: [sim.n, sim.m], uTime: t, uAspect: A, uPat: pat, uFront: s.front, uDye: s.dye, uWhite: s.white, uRows: ROWS, uScreenA: U.a, uScreenB: U.b, uWords: U.words, uGloss: 1 - .55 * s.white, uYarns: [s.W * 300, s.H * 120], uWeave: 1, uHang: s.hang, uPx: 2 * .25 * 2 / h, uTaps: L.taps, uTints: PLIES };
    const relief = { uRelief: s.relief, uReliefAt: L.relief, uReliefTurn: [Math.cos(L.reliefTurn), Math.sin(L.reliefTurn)] };
    const threads = [];
    if (s.threads === 'warp') threads.push({ kind: s.mix > 0 ? 'weave' : 'flight', n: N, uMix: s.mix, uSoft: .42, uWide: s.mix > 0 ? .0022 + (s.W / N * .56 - .0022) * s.mix : .0022, uN: N });
    else if (s.threads === 'fringe') threads.push({ kind: 'fringe', n: N, seg: 10, uMix: 0, uWide: .0019, uN: N });
    // (once the line is drawn, the lighter program for a cord is enough; the strands inside the rope are left out)
    else if (s.threads === 'logo') threads.push({ n: Math.round(N * (s.mix >= 1 ? .55 : .8)), kind: s.mix >= 1 ? 'cord' : s.mix > 0 ? 'draw' : 'flight', seg: s.mix <= 0 ? 72 : Math.round((this.small ? 200 : 300) * Math.max(.7, q)), uPlies: 1, uMix: s.mix, uSoft: .35, uWide: L.wide ? .0030 : .0026, uN: N, uRow: LOGO, uRowN: 1, uFrac: 1, uTwist: 74, uCeil: L.ceil, uFray: (L.wide ? -170 : -110) * h / L.h, uMove: [0, s.logoY || 0, 0] });
    if (s.weft) threads.push({ kind: 'weft', n: 40, uMix: 0, uWide: .0024, uN: 40, uTint: [.42, .02, .12, 1], uPly: 1150 });
    if (s.key > 0) threads.push({ n: Math.round(260 * Math.max(.6, q)), kind: 'cord', seg: 220, uMix: 0, uWide: .0021, uN: 1, uRow: KEY, uRowN: 1, uFrac: s.key, uTwist: 150, uTint: [.86, .80, .68, 1] });
    for (const l of s.links) threads.push({ n: 26, kind: 'cord', seg: 150, uMix: 0, uWide: .0022, uN: 1, uRow: l.row, uRowN: 1, uFrac: l.frac, uTwist: 46, uTint: [...l.tint, 1], uGlow: l.glow * .55 });
    if (s.sewn) { // the cord that sews the quiet page together, and its needle
      threads.push({ n: Math.round(42 * Math.max(.6, q)), kind: 'cord', seg: 260, uMix: 0, uWide: .0021, uN: 1, uRow: SEAM, uRowN: 1, uFrom: s.sewn.from, uFrac: s.sewn.to, uPlies: 1, uTwist: s.sewn.twist, uTint: [0, 0, 0, 2], uMove: [0, s.sewn.y, 0], uShade: .7 });
      if (s.sewn.needle) threads.push({ n: 30, kind: 'cord', seg: 24, uMix: 0, uWide: .0026, uN: 1, uRow: NEEDLE, uRowN: 1, uTwist: 0, uTint: [.34, .33, .36, 1], uMove: [0, s.sewn.y, 0], uPly: 0, uShade: .7 });
    }
    const base = { uRelief: 0, uMix: 0, uSoft: 0, uGrow: s.grow, uWild: 1, uStream: L.streams, uFan: L.wide ? .20 : .16, uFringe: s.fringe, uLoose: s.loose, uTwist: 60, uPlies: 0, uMove: [0, 0, 0], uFrom: 0, uFrac: 1, uRow: 0, uRowN: 1, uTint: [0, 0, 0, 0], uGlow: 0, uPly: s.threads === 'warp' ? 800 : 260, uUnder: 0, uCeil: 1e6, uFray: 14, uShade: s.threads === 'warp' ? .55 : 1, uHand: hand };
    const strand = (name, o, seg, n) => { const p = this.prog(name); if (!p) return; p.use(); p.set(all); p.set(base); p.set(o); p.set({ uSeg: seg, uTaps: Math.min(4, L.taps) }); gl.bindVertexArray(this.empty); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, n); };
    const segs = this.small ? 54 : 72;

    // 1. what the sun sees
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowTo); gl.viewport(0, 0, this.shadowSize, this.shadowSize); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
    const cloth = (name) => { const p = this.prog(name); if (!p) return; p.use(); p.set(all); p.set(relief); gl.bindVertexArray(this.clothMesh.vao); for (const k of [0, 1]) { p.set({ uHalf: k }); gl.drawElements(gl.TRIANGLES, this.clothMesh.n, gl.UNSIGNED_SHORT, 0); } };
    const phone = (name) => { const p = this.prog(name); if (!p) return; p.use(); p.set(all); p.set({ uModel: s.phoneM, uTurn: s.turn, uBody: BODY, uLit: 1 }); gl.bindVertexArray(this.phoneMesh.vao); gl.drawElements(gl.TRIANGLES, this.phoneMesh.n, gl.UNSIGNED_SHORT, 0); };
    const woven = s.cloth && s.front > .002;
    if (woven && s.front >= .999) cloth('clothCast');
    if (s.phone) phone('phoneCast');
    for (const o of threads) strand(o.kind + 'Cast', { ...o, uWide: o.uWide * 1.4 }, Math.round((o.seg || segs) * .6), Math.ceil(o.n * (o.n > 300 ? .45 : 1)));
    gl.disable(gl.POLYGON_OFFSET_FILL);

    // 2. what the reader sees
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.empty);
    if (s.wall > .004 || s.floorShade > .004) {
      const g = this.prog('ground'); g.use(); g.set(all);
      if (s.wall > .004) { g.set({ uFlat: 0, uZ: s.wallZ, uSpan: [A * 1.3, 1.3], uDark: s.wall  }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      if (s.floorShade > .004) { g.set({ uFlat: 1, uZ: s.floor - .035, uSpan: [2.6, 2.2], uDark: s.floorShade }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
    if (s.phone) phone('phone');
    if (woven) cloth('cloth');
    for (const o of threads) strand(o.kind, { ...o, uUnder: s.threads === 'warp' && wordsAt ? s.under : 0, uWordsAt: wordsAt || [0, 0, 0, 0] }, o.seg || segs, o.n);
    const lit = s.links.find((l) => l.glow > 0);
    if (lit) { gl.enable(gl.BLEND); gl.depthMask(false); gl.blendEquation(gl.MAX); strand('halo', { uRow: lit.row, uFrac: lit.frac, uN: 160, uWide: L.wide ? .080 : .040, uTint: [...lit.tint, 1], uGlow: lit.glow * .75 }, 1, 160); gl.blendEquation(gl.FUNC_ADD); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]); // phones need not carry the depth back to memory
  }
  clear() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
}

return { Stage };
})();
// poses
room['poses'] = (() => {
// Where the cloth wants to be in each chapter. u runs across, v from the bottom to the top.
const { clamp, mix, smooth } = room['math'];
const sq = (x) => x * x;
const { sin, cos, exp, PI, abs, atan2, hypot, min, max } = Math;

// a hung sheet in the wind, a little larger than the window
const sheet = (o) => (u, v, side, out) => {
  const x = (u - .5) * o.W, y = (v - .5) * o.H, t = o.t, a = o.wind, hang = 1.12 - v * .75;
  const swell = sin(x * 1.5 + y * .9 - t * .75) * .5 + sin(x * 2.9 - y * 1.7 - t * 1.05 + 2) * .27 + sin(x * .7 + y * 3.1 + t * .55) * .22;
  const fold = sin(x * 7.5 + 1.6 * sin(y * 1.3 + t * .2) + t * .16) * .16 + sin(x * 12.7 - y * 1.1 - t * .3) * .05;
  const dx = (x - o.at[0]) / .62, dy = (y - o.at[1]) / 1.05, calm = 1 - o.taut * exp(-(dx * dx + dy * dy)); // stretched over what is behind
  out[0] = x + a * .12 * sin(y * 2 + t * .6) * hang; out[1] = y + o.y + a * .04 * sin(x * 2.2 + t * .5); out[2] = (swell * hang + fold * o.folds) * a * calm + o.z;
};

// two halves drawn aside; o.open 0..1
const curtain = (o) => {
  const base = sheet(o), A = o.A, K = o.pleats;
  return (u, v, side, out) => {
    base(u, v, side, out);
    const s = side ? 1 : -1, k = side ? (1 - u) * 2 : u * 2; // k: 0 at the outer edge, 1 at the parting
    const tie = exp(-sq((v - .40) / .15)), flare = smooth(.40, 0, v);
    const w = o.fold * (1 - .50 * tie + .26 * flare + .05 * v), f = k * K * 2 * PI + sin(v * 3 + side) * .5 + sin(o.t * .5 + v * 4 + side * 2) * .10;
    const x = s * (A + o.over - w * k + sin(2 * f) * w / K * .16 + .025 * sin(o.t * .6 + v * 3) * flare), depth = o.depth * (1 - .5 * tie);
    const sag = .16 * k * exp(-sq((v - .52) / .22));
    const z = .1 + sin(f) * depth + .06 * sin(k * PI), e = o.open * 1.35 - .35 * (1 - k), q = smooth(0, 1, e);
    out[0] = mix(out[0], x, q); out[1] = mix(out[1], (v - .5) * o.H + o.y - sag, q); out[2] = mix(out[2], z, q);
  };
};

// The bundle: a square sheet on the floor whose rim is bent up, over and tied. The profile keeps its
// length, only its bending grows, as real cloth does.
const bundle = (o) => {
  const S = o.size, c = o.close, L = S * .7072, M = 72, R = new Float32Array(M + 1), Y = new Float32Array(M + 1);
  const rn = .70; // the neck, as a share of the half diagonal
  let r = 0, y = 0;
  for (let i = 0; i < M; i++) {
    const q = (i + .5) / M; R[i] = r; Y[i] = y;
    const x = min(1, q / rn), body = PI * mix(x, x * x, .3); // nearly a ball, flatter where it stands
    const ear = mix(body, PI * .42, smooth(rn - .04, rn + .06, q)) - .44 * PI * smooth(rn + .02, 1, q);
    const a = ear * smooth(0, 1, c * 1.7 - .7 * (1 - q)); r += cos(a) * L / M; y += sin(a) * L / M;
  }
  R[M] = r; Y[M] = y;
  const e = (rn * M) | 0, off = R[e] * c; for (let i = 0; i <= M; i++) R[i] -= off * smooth(.35, 1, i / e); // the rim meets at the neck
  const tieR = .055, tight = smooth(.72, 1, c);
  const pose = (u, v, side, out) => {
    const px = (u - .5) * S, pz = (.5 - v) * S, rho = hypot(px, pz), th = atan2(pz, px), q = rho / L, f = clamp(q) * M, i = min(M - 1, f | 0);
    let rr = mix(R[i], R[i + 1], f - i), yy = mix(Y[i], Y[i + 1], f - i);
    const neck = exp(-sq((q - rn) / .05));
    rr = mix(rr, max(rr, .03), c); rr = mix(rr, tieR, neck * tight);
    const extra = clamp(1 - abs(rr) / (rho + 1e-3)), K = 14, w = K * th + 1.3 * sin(th * 3 + 1) + 1.1 * sin(th * 5 + 4) + .7 * sin(th * 7 + 2);
    const amp = extra * smooth(.2, .55, q) * c * (1 - .6 * neck);
    // beyond the neck the cloth gathers toward its four corners: the ears
    const ear = smooth(rn, rn + .10, q) * c, corner = (Math.round((th / PI) * 2 - .5) + .5) * PI / 2, th2 = mix(th, corner, ear * .38);
    const rad = rr * (1 + .20 * amp * sin(w)) + amp * .022 * sin(w), sway = sin(o.t * .7 + corner) * .02 * ear;
    out[0] = cos(th2) * rad + sway + sin(w + 1.2) * amp * .018 * -sin(th); out[1] = o.y + yy * (1 + .0 * ear) + amp * .012 * cos(w * .5) + ear * .03 * sin(w);
    out[2] = sin(th2) * rad + sin(w + 1.2) * amp * .018 * cos(th);
    if (c < 1) { // the loose sheet lies in soft waves
      const l = 1 - c; out[1] += l * (.030 * sin(px * 5 + 1) * sin(pz * 4) + .018 * sin(px * 11 + pz * 3)) * smooth(.15, .6, q);
    }
  };
  pose.neck = o.y + Y[e]; pose.belly = R.reduce((a, b, i) => (i < e ? max(a, b) : a), 0);
  return pose;
};

const blend = (a, b, k, apart = 0) => {
  if (k <= 0) return a; if (k >= 1) return b; const o = new Float32Array(3);
  return (u, v, side, out) => {
    a(u, v, side, out); b(u, v, side, o);
    const d = .30 * (.5 - .5 * cos(2 * PI * v + apart * side)), t = clamp((k * 1.3 - d)), q = t * t * (3 - 2 * t);
    out[0] = mix(out[0], o[0], q); out[1] = mix(out[1], o[1], q); out[2] = mix(out[2], o[2], q);
  };
};

return { sheet, curtain, bundle, blend };
})();
// story
room['story'] = (() => {
// The story: from the place in the page (T, see STORY.md) to what the camera, cloth, phone and threads do.
const { clamp, mix, mix3, smooth, apply, pose } = room['math'];
const { sheet, curtain, bundle, blend } = room['poses'];
const { LINKS } = room['cords'];

const BLUE = [.022, .205, .76], ORANGE = [.95, .24, .012], GREEN = [.014, .39, .165];
const FLOOR = -.56;
// value at x along points [[x, y], ...], eased between them
const track = (x, pts) => { let i = 0; if (x <= pts[0][0]) return pts[0][1]; while (i < pts.length - 1 && x > pts[i + 1][0]) i++; if (i === pts.length - 1) return pts[i][1]; const [a, b] = [pts[i], pts[i + 1]], k = smooth(a[0], b[0], x); return Array.isArray(a[1]) ? a[1].map((v, n) => mix(v, b[1][n], k)) : mix(a[1], b[1], k); };

// Seven streams that meet in a tangle: seven points each.
function streams(A, wide) {
  const H = wide ? [A * .80, .10] : [.04, -.42], R = wide ? .44 : .34, out = [];
  const ends = wide ? [[186, 38], [174, 338], [70, 312], [20, 181], [326, 96], [352, 168], [300, 84]] : [[205, 30], [150, 320], [250, 60], [330, 170], [285, 118], [15, 215], [265, 350]];
  ends.forEach(([a, b], k) => {
    const far = (d, m, z) => { const w = d * Math.PI / 180; return [H[0] + Math.cos(w) * m * (wide ? 1.25 : .9), H[1] + Math.sin(w) * m, z]; };
    const s = k % 2 ? 1 : -1, t = 40 + k * 51, loop = (d, m, z) => { const w = (t + d * s) * Math.PI / 180; return [H[0] + Math.cos(w) * R * m, H[1] + Math.sin(w) * R * m * .86, z]; };
    out.push(far(a, wide ? 3.0 : 2.0, -.3), far(a + 14 * s, 1.25, .1 * s), loop(0, .95, .16 * s), loop(130, .60, -.20 * s), loop(265, .98, .14), far(b - 16 * s, 1.2, -.12 * s), far(b, wide ? 3.0 : 2.0, .2));
  });
  return new Float32Array(out.flat());
}

function tell(T, t, L) {
  const { A, wide } = L, W = 2 * A * 1.16 + .25, H = 2.62, s = { W, H, links: [] };
  // cloth
  const wind = track(T, [[0, .10], [.5, .05], [.95, .16], [1.3, .16], [2, .05], [5.6, .05], [6, .085], [6.6, .085], [7, .12]]);
  const veil = smooth(5.6, 6, T), base = { W, H, A, t, wind, y: 0, z: 0, folds: 1 + veil * 3, taut: veil * .9, at: L.relief };
  const lift = Math.max(0, L.next + H / 2); // the hem of the last cloth is sewn to the top of the next section
  const gone = s.gone = T > 6.6 && L.next > 1.14; // the last cloth has left the window
  s.cloth = T > .19 && !gone && T < 7.9;
  s.front = track(T, [[.30, 0], [.52, .40], [.72, .50], [.96, 1]]); if (T > .96) s.front = 1;
  s.dye = smooth(.42, .85, T); s.white = clamp((T - 5.36) / .52); s.relief = smooth(5.82, 6.10, T) * .115;
  const open = smooth(1.34, 1.92, T), curt = () => curtain({ ...base, open, pleats: wide ? 5.5 : 3.5, fold: wide ? .40 : .135, over: wide ? .07 : .075, depth: wide ? .085 : .05 });
  const close = smooth(3.72, 4.28, T) * (1 - smooth(5.30, 5.75, T)), bun = () => bundle({ size: 2.75, close, y: FLOOR, t });
  const fall = wide ? 3.30 : 3.42; // when the curtains leave their places
  if (T < 1.34) s.pose = sheet(base);
  else if (T < fall) s.pose = curt();
  else if (T < 3.92) s.pose = blend(curt(), bun(), clamp((T - fall) / (3.92 - fall)), 1.2);
  else if (T < 5.42) s.pose = bun();
  else if (T < 6) s.pose = blend(bun(), sheet({ ...base, z: .05 }), clamp((T - 5.42) / .55));
  else s.pose = sheet({ ...base, z: .05, y: lift });
  s.joined = T < 1.3 || T > 3.8; s.pull = T > 6 && lift ? .35 : T < 1.3 ? .10 : .16;
  s.neck = s.pose.neck; s.belly = s.pose.belly; s.floor = FLOOR;

  // camera: flat on the page, except for the dive into the weave and the look down on the bundle
  const dive = smooth(.34, .56, T) * (1 - smooth(.70, .97, T)), down = smooth(3.35, 3.95, T) * (1 - smooth(5.42, 5.95, T)), near = smooth(4.85, 5.05, T) * (1 - smooth(5.32, 5.6, T));
  const far = wide ? 1 : 1.42, fy = (s.front - .5) * H, fx = wide ? .22 : 0;
  s.eye = mix3([0, 0, 4], [fx - .16, fy - .40, .74], dive); s.at = mix3([0, 0, 0], [fx, fy + .06, 0], dive);
  s.eye = mix3(s.eye, mix3([0, 1.35 * far, 3.75 * far], [.30 * far, .42 * far, (wide ? 3.05 : 3.4) * far], near), down); s.at = mix3(s.at, mix3([0, -.12, 0], [0, -.10, .1], near), down);
  s.shift = mix3([0, 0, 0], wide ? [.44, mix(-.04, -.09, near), 0] : [0, mix(Math.min(-.36, L.under[4] - .64), Math.min(-.54, L.under[5] - .67), smooth(4.62, 5, T)), 0], down); s.down = down;
  s.sunAt = mix3([0, 0, 0], [fx, fy, 0], dive); s.sunAt = mix3(s.sunAt, [0, -.1, 0], down);
  s.sunSize = mix(mix(Math.max(A, 1) * 1.18 + .3, .85, dive), 1.5, down);

  // phone
  const sx = wide ? A * .30 : 0, sy = wide ? -.03 : mix(Math.min(-.46, L.under[2] - .60), Math.min(-.46, L.under[3] - .60), smooth(2.78, 3.10, T)), size = wide ? .82 : .60, turn = smooth(2.78, 3.10, T), lie = smooth(3.32, 3.90, T);
  s.phone = T > 1.3 && T < 4.6;
  const arrive = smooth(1.45, 2.0, T), idle = Math.sin(t * .6) * .012;
  s.phoneAt = mix3(mix3([sx, sy - .10 * (1 - arrive), -.30 * (1 - arrive)], [wide ? A * .34 : .0, sy, .02], turn), [0, FLOOR + .16, .06], lie);
  s.phoneTurn = mix3([.02 + idle, mix(mix(-.50, -.24, arrive), .26, turn) + idle, wide ? mix(.03, -.02, turn) : 0], [-1.40, .10, .12], lie);
  s.phoneSize = mix(size, .40, lie); s.turn = turn; s.sink = smooth(3.9, 4.25, T);
  s.phoneAt[1] += s.sink * .10; s.phoneSize *= mix(1, .72, s.sink);
  s.phoneM = pose(s.phoneAt, s.phoneTurn, s.phoneSize);

  // account threads: round the phone's left edge and onto the badge of each chat
  const tie = smooth(1.86, 2.16, T) * (1 - smooth(2.62, 2.92, T));
  if (tie > 0) [ORANGE, BLUE, ORANGE, GREEN, BLUE, ORANGE, GREEN].forEach((tint, i) => {
    const Y = L.badges[i], on = (x, y, z) => apply(s.phoneM, [x, y, z]), side = i % 2 ? .02 : -.02;
    const high = wide ? .75 : Math.min(.3, L.under[2] - .16), far = [A + .5, high - i * (wide ? .27 : .19) + Math.sin(t * .5 + i) * .03, -.12 + (i % 3) * .05], b = L.badgeX;
    s.links.push({ row: LINKS + i, tint, frac: clamp(tie * 1.25 - i * .04), glow: 0, wide: .0085, pts: [far, [mix(far[0], sx, .45), far[1] * .7 + Y * .25 + .05 * Math.sin(t * .7 + i * 2), -.22], on(.15, Y * .92 + side, -.24), on(-.36, Y + side, -.17), on(-.56 - .05 * ((i * 5) % 3), Y + side * .8, .0), on(-.515 - .02 * (i % 3), Y + side * .3, .10), on(-.455, Y + .002, .085), on(b, Y, .050)] });
  });
  // the reply: one thread from the message to its account's tag
  const one = smooth(2.94, 3.14, T) * (1 - smooth(3.34, 3.5, T));
  if (one > 0 && L.tag) {
    const on = (x, y, z) => apply(s.phoneM, [x, y, z]), a = L.tag, w = Math.sin(t * .8) * .02;
    const pts = wide
      ? [a, [a[0] + .10, a[1] + .015, .05], [mix(a[0], sx, .45), a[1] - .03 + w, .10], [sx + A * .04 - .52, a[1] - .16 + w, .13], on(-.74, -.36 - w, .12), on(-.66, -.62 + w, .10), on(-.53, -.735, .14), on(-.34, -.725, .10), on(L.bubble - .15, -.738, .085), on(L.bubble - .012, -.738, .056)]
      : [a, [a[0] + .05, a[1] + .012, .08], [mix(a[0], A, .5), a[1] + .01, .12], [A * .90, a[1] - .10, .14], [A * .90 + w, mix(a[1], sy, .6), .16], on(.62, -.52, .16), on(.50, -.72, .12), on(.38, -.74, .056)];
    s.links.push({ row: LINKS + 2, tint: ORANGE, frac: one, glow: smooth(3.0, 3.2, T) * (1 - smooth(3.3, 3.42, T)), wide: .013, pts });
  }

  // threads
  s.hang = T > 1.1 && T < 3.4 ? 1 : 0; s.fringe = .075; s.loose = 1; s.grow = L.intro; s.logo = 0;
  if (T < 1.02) { s.threads = 'warp'; s.mix = clamp((T - .15) / .33); s.under = 1 - smooth(.20, .31, T); }
  else if (!gone) s.threads = 'fringe';
  else if (L.inkAt < 1.04) { const end = Math.max(wide ? .52 : .64, L.logoEnd + .05); s.threads = 'logo'; s.mix = clamp((end + (wide ? .50 : .44) - L.logoAt) / (wide ? .50 : .44)); s.grow = smooth(1.02, .56, L.inkAt); } // the ending follows the place of the logo, however long the page is
  else s.threads = '';
  s.weft = T > .36 && T < .97;
  s.key = smooth(4.72, 5.12, T) * (1 - smooth(5.30, 5.46, T));
  s.wall = (1 - down) * (T < 1 ? .09 : T > 6 ? track(L.next, [[.7, .12], [1.1, .04], [1.5, .28]]) * smooth(.55, 1.04, L.inkAt) : wide ? .30 : .15); s.wallZ = T < 1.2 ? -.34 : -.24; s.floorShade = down * .55;
  s.alive = T < 1.02 || !gone || (s.threads === 'logo' && s.mix < 1); // otherwise the picture changes with the page only
  return s;
}

return { BLUE, streams, tell };
})();
// input
room['input'] = (() => {
// The hand on the cloth. Nothing here stops or steers scrolling.
class Hand {
  constructor(L, wake) {
    Object.assign(this, { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, on: 0, want: 0 });
    const move = (e) => { this.tx = e.clientX / L.w * 2 - 1; this.ty = 1 - e.clientY / L.h * 2; if (!this.want) { this.x = this.tx; this.y = this.ty; } this.want = 1; wake(); };
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', move, { passive: true });
    addEventListener('touchmove', (e) => move(e.touches[0]), { passive: true });
    const off = () => { this.want = 0; };
    document.documentElement.addEventListener('pointerleave', off); addEventListener('touchend', off, { passive: true }); addEventListener('touchcancel', off, { passive: true }); addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') off(); });
  }
  step() {
    const px = this.x, py = this.y;
    this.x += (this.tx - this.x) * .35; this.y += (this.ty - this.y) * .35; this.on += (this.want - this.on) * .12;
    this.vx = this.x - px; this.vy = this.y - py;
  }
}

return { Hand };
})();
// reveal
room['reveal'] = (() => {
// Texts are woven in when their chapter arrives and come undone when it leaves.
// how early each chapter's text may come, and the first one leaves before the weaving starts
// (on an upright screen the words wait until their chapter stands still: the phone is right below them)
const LEAD = { 1: .10, 2: .20, 3: .22, 4: -.02, 5: .26, 6: .16 }, TALL = { 2: .03, 3: .03, 5: .06 }, UNTIL = { 0: .22, 3: .66, 5: .50 };
class Reveal {
  constructor(chapters) { this.list = chapters.flatMap((c, k) => [...c.querySelectorAll('.reveal')].map((el) => ({ el, k, on: false, timer: 0 }))); }
  at(place, wide) {
    for (const r of this.list) {
      const on = place > r.k - ((!wide && TALL[r.k]) || (LEAD[r.k] ?? .14)) && place < r.k + (!wide && r.k === 3 ? .50 : UNTIL[r.k] ?? .93); if (on === r.on) continue;
      r.on = on; clearTimeout(r.timer); r.el.classList.toggle('done', on && !!this.now); r.el.classList.toggle('in', on); if (this.now) continue; // words that were there before the silk stay as they are
      if (on) r.timer = setTimeout(() => r.el.classList.add('done'), 1000);
    }
  }
}

return { Reveal };
})();
// seam
room['seam'] = (() => {
// The quiet white page: where the sewing cord runs, and how far it is sewn.
const { laySeam, thicken, layNeedle, seamY, SAMPLES, SEAM } = room['cords'];
const { clamp } = room['math'];

class Seam {
  constructor() { this.at = 0; this.goal = 0; this.moving = false; }
  // reads the places of the parts from the page; base is the top of the white page
  measure(L, base, scroll) {
    const { w, h, A } = L, X = (px) => (px / w * 2 - 1) * A, Y = (py) => 1 - 2 * (py - base) / h, rules = [], rows = new Set(); this.base = base; this.h = h;
    const rule = (y, r) => rules.push({ y: Y(y), a: X(r.left), b: X(r.right) }); let side = 20, r;
    for (const e of document.querySelectorAll('[data-sewn]')) {
      r = e.getBoundingClientRect(); side = r.left;
      const tops = e.classList.contains('facts') ? [...e.children].map((c) => c.getBoundingClientRect().top) : [r.top];
      for (const t of tops) { const k = Math.round(t); if (!rows.has(k)) { rows.add(k); rule(t + scroll, r); } }
    }
    rule(r.bottom + scroll + (L.wide ? 34 : 26), r); // the last line, under the questions
    this.length = laySeam(rules, A, Math.min(side * .52, 58) / h * 2); thicken(SEAM, L.wide ? .0095 : .0090); this.size = L.wide ? .15 : .11;
  }
  find(y) { let a = 0, b = SAMPLES; while (a < b) { const m = (a + b) >> 1; seamY(m) >= y ? a = m + 1 : b = m; } return a / (SAMPLES - 1); } // the cord only ever goes down
  step(y0, dt) { // y0: the page's place at the top of the window
    const { h, base } = this, Y = (py) => 1 - 2 * (py - base) / h, top = this.find(Y(y0 - 60)), low = this.find(Y(y0 + h + 60));
    this.goal = this.find(Y(y0 + h * .66)); const gap = this.goal - this.at, most = dt * 3.6 / this.length;
    this.at = clamp(this.at + clamp(gap * (1 - Math.exp(-dt * 6)), -most, most), Math.min(top, this.goal), Math.max(low, this.goal)); if (Math.abs(this.goal - this.at) < 2e-4) this.at = this.goal;
    this.moving = this.at !== this.goal; const from = Math.max(0, top - .01), to = Math.min(this.at, low + .01); if (to - from < 1e-3) return null;
    const needle = this.at < .985 && this.at <= low; if (needle) layNeedle(this.at, this.size);
    return { from, to, y: 2 * (y0 - base) / h, twist: this.length * 27, needle };
  }
}

return { Seam };
})();
// pace
room['pace'] = (() => {
// Keeps the page quick: draws less when frames come late, more again when there is room, and says when even the least is too much.
// px: share of the pixels' width, q: share of the threads, taps: looks at the shadow for each point
const GEARS = [{ px: 1, q: 1, taps: 8 }, { px: .84, q: .8, taps: 4 }, { px: .68, q: .62, taps: 4 }, { px: .52, q: .45, taps: 2 }];

// A first guess from what the browser tells about the graphics chip. Only a guess: the frames decide.
function guess(gl, small) {
  const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
  if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return -1; // drawn by the processor: the still page is better
  const memory = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  if (/Mali-(4|T|G31|G51|G52)|Adreno.*\b([345]\d\d|61\d)\b|PowerVR/i.test(name) || memory <= 2) return 2;
  if (/Intel.*\b(U?HD|HD Graphics)\b/i.test(name)) return 2;
  if (/Intel|Mali-G(57|68)|Adreno.*\b6[2-4]\d\b/i.test(name) || memory <= 4 || (small && cores <= 4)) return 1;
  return 0;
}

class Pace {
  constructor(gear, change) { Object.assign(this, { gear, change, beat: 16.7, from: 0, n: 0, late: 0, sum: 0, good: 0, falls: 0, bad: 0 }); }
  // how often this screen can draw at all (a phone saving its battery draws 30 times a second: that is not our slowness)
  listen(gaps) { if (gaps.length > 5) this.beat = Math.min(34, Math.max(6, [...gaps].sort((a, b) => a - b)[gaps.length >> 1])); }
  pause(ms) { this.from = performance.now() + ms; this.n = this.late = this.sum = 0; }
  frame(ms) {
    if (ms > 1000 || performance.now() < this.from) return;
    this.n++; this.sum += Math.min(ms, 250); if (ms > Math.max(21, this.beat * 1.45)) this.late++;
    const mean = this.sum / this.n, crawl = this.n >= 8 && mean > 70;
    if (this.n < 30 && !crawl) return;
    const late = this.late / this.n, slow = Math.max(21, this.beat * 1.4); this.n = this.late = this.sum = 0;
    if (late > .4 || mean > slow) {
      this.good = 0;
      if (this.gear < GEARS.length - 1) { this.falls++; this.set(Math.min(GEARS.length - 1, this.gear + (mean > 45 ? 2 : 1))); }
      else if (mean > Math.max(48, this.beat * 1.7) && ++this.bad > 2) this.change(-1); // about 20 a second or fewer, at the least there is
    } else { this.bad = Math.max(0, this.bad - .5); if (late < .08 && ++this.good > 14 + this.falls * 20 && this.gear > 0) { this.good = 0; this.set(this.gear - 1); } }
  }
  set(gear) { this.gear = gear; this.change(gear); this.from = performance.now() + 400; }
}

return { GEARS, guess, Pace };
})();
// menu
room['menu'] = (() => {
// The menu: it stays with the reader, marks the part being read, and on an upright screen steps aside while reading on.
function menu() {
  const tall = matchMedia('(max-aspect-ratio: 1/1), (max-width: 760px)'), facts = document.querySelectorAll('.facts > details');
  const fold = () => { for (const d of facts) { d.open = !tall.matches || d.classList.contains('first'); d.firstElementChild.tabIndex = tall.matches ? 0 : -1; } }; fold(); tall.addEventListener('change', fold); // on a narrow page the facts are a list to open, the longest one open already
  const mast = document.querySelector('.mast'), jump = mast.querySelector('.jump'), links = [...mast.querySelectorAll('nav a')], ids = ['what', 'privacy', 'money', 'questions'], parts = ids.map((id) => document.getElementById(id)), last = document.querySelector('.finale');
  let before = scrollY, turn = scrollY, here = null, due = false;
  const look = () => {
    due = false; const y = scrollY, line = Math.min(innerHeight * .4, 240); let now = null;
    parts.forEach((p, i) => { if (p.getBoundingClientRect().top < line) now = ids[i]; }); if (last.getBoundingClientRect().top < line) now = null;
    if (now !== here) { here = now; for (const a of links) a.hash === '#' + here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
    if ((y > before) !== (before > turn)) turn = before; before = y; // where the reader last changed direction
    if (y < innerHeight * .5 || turn - y > 24) mast.classList.remove('aside'); else if (y - turn > 24 && !jump.open) mast.classList.add('aside');
  };
  addEventListener('scroll', () => { if (!due) { due = true; requestAnimationFrame(look); } }, { passive: true });
  mast.addEventListener('focusin', () => mast.classList.remove('aside'));
  jump.addEventListener('click', (e) => { if (e.target.closest('a')) jump.open = false; });
  addEventListener('pointerdown', (e) => { if (jump.open && !jump.contains(e.target)) jump.open = false; }, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && jump.open) { jump.open = false; jump.firstElementChild.focus(); } });
  look();
}

return { menu };
})();
// main
room['main'] = (() => {
// Ties the page to the stage: reads the scroll, keeps the clock, saves the battery.
const { Stage } = room['render'];
const { tell, streams } = room['story'];
const { Hand } = room['input'];
const { Reveal } = room['reveal'];
const { Seam } = room['seam'];
const { Pace, GEARS, guess } = room['pace'];
const { menu } = room['menu'];
const { lay, layKey, layLogo, LINKS, NEEDLE } = room['cords'];
const { bundle } = room['poses'];
const { clamp, smooth } = room['math'];

const root = document.documentElement, canvas = document.getElementById('silk'), folder = document.body.dataset.pictures;
const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = Math.min(innerWidth, innerHeight) < 600 || (navigator.deviceMemory || 8) <= 3;
const chapters = [...document.querySelectorAll('[data-chapter]')], reveal = new Reveal(chapters), studio = document.getElementById('studio'), h1 = document.querySelector('.hero h1'), statement = document.querySelector('.statement');
const L = { quality: 1, taps: 8, intro: 1 }, seam = new Seam();
let stage, hand, pace, T = 0, goal = 0, tops = [], raf = 0, last = 0, clock = 0, awake = 0, y0 = 0, scale = 1, words = null, live = false, over = false, stale = true, dirty = true, keyed = false, undone = 7, images = {}, locked = null, hopped = 0, losses = 0;

const load = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
const here = () => { const y = scrollY; let k = 0; while (k < tops.length - 2 && y >= tops[k + 1]) k++; return k + (y - tops[k]) / (tops[k + 1] - tops[k]); };
function places() { tops = chapters.map((c) => c.getBoundingClientRect().top + scrollY); tops.push(tops.at(-1) + chapters.at(-1).offsetHeight); }
// the page changes its height when the silk comes or goes: the reader stays where they were
function keep(change) { places(); const at = here(); change(); places(); const k = Math.min(chapters.length - 1, Math.floor(at)); if (at > .02) scrollTo({ top: tops[k] + (at - k) * (tops[k + 1] - tops[k]), behavior: 'instant' }); }

function measure() {
  stale = false; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
  L.A = w / h; L.wide = L.A > 1.02; L.h = h; L.w = w; fit(h1, h * .17); fit(statement, h * .17);
  L.streams = streams(L.A, L.wide);
  // the next ground never comes up over words that are still being read, however long they are in this language
  for (const c of chapters.slice(2, 6)) { const pin = c.querySelector('.pin'), box = pin.firstElementChild; c.style.minHeight = `${Math.round((parseFloat(getComputedStyle(pin).top) || 0) + box.offsetTop + box.offsetHeight + 118 + h * .15)}px`; }
  L.relief = L.wide ? [L.A * .55, -.02, .80] : [.04, -.52, .60]; L.reliefTurn = L.wide ? -.10 : -.07;
  const y = (px) => (1 - 2 * px / 1951) * .98; L.badges = [0, 1, 2, 3, 4, 5, 6].map((i) => y(634 + 176.4 * i)); L.badgeX = (40 / 900 * 2 - 1) * .4413; // the chats in img/*/inbox.webp
  L.bubble = ({ ru: .414, uz: .374 }[root.lang] || .448) * .8826 - .4413; // left edge of the last answer in img/*/chat.webp
  places();
  const ink = document.querySelector('.finale .stage').getBoundingClientRect(), W = (x) => (x / w * 2 - 1) * L.A, end = tops.at(-1);
  L.logo = { x: W(ink.left + ink.width / 2), page: ink.top + scrollY + ink.height / 2, top: ink.top + scrollY + 6, size: Math.min(ink.height, ink.width) / h * 2 * .80 };
  L.logoEnd = (L.logo.page - (end - innerHeight)) / h; L.end = end;
  const e = L.logo; layLogo(e.x, 0, e.size, [[L.A + .5, .12, -.1], [L.A + .1, -e.size * .55, .05]]);
  // on an upright screen the silk keeps below the words of its chapter
  L.under = chapters.map((c) => { const e = c.querySelector('.pin:last-of-type .reveal:last-child'); return e ? 1 - 2 * (e.getBoundingClientRect().bottom - e.parentElement.getBoundingClientRect().top + 14) / h : 0; });
  if (!L.wide) L.relief[1] = Math.min(-.52, L.under[6] - .64);
  seam.measure(L, tops[7], scrollY); resize(); drawWords(); dirty = true;
}
// a headline fills its line in whatever narrow face this system has, in every language
function fit(e, most) {
  const lines = [...e.children]; e.style.fontSize = '';
  const wide = Math.max(...lines.map((l) => l.scrollWidth)), room = e.clientWidth, now = parseFloat(getComputedStyle(e).fontSize);
  if (wide > room || (e === h1 && L.w < L.h)) e.style.fontSize = `${Math.min(now * room / wide * .995, most)}px`;
}
function resize() {
  const d = Math.min(devicePixelRatio || 1, small ? 2 : 1.75) * scale, w = Math.round(L.w * d), h = Math.round(L.h * d);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
}
function gear(g) {
  if (g < 0) { still(); return; }
  const G = GEARS[g]; scale = G.px; L.quality = G.q * (small ? .85 : 1); L.taps = G.taps; if (L.w) resize();
}
// the headline's letters as a mask, so that threads can go under them
function drawWords() {
  const box = h1.getBoundingClientRect(), k = Math.min(1, 1400 / box.width), c = document.createElement('canvas');
  const pad = 24; c.width = Math.ceil((box.width + pad * 2) * k); c.height = Math.ceil((box.height + pad * 2) * k);
  const caps = (x) => x.toLocaleUpperCase(root.lang), g = c.getContext('2d'), st = getComputedStyle(h1); if (!g) return; g.scale(k, k);
  g.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; if ('fontStretch' in g) g.fontStretch = 'condensed';
  if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing; g.textBaseline = 'alphabetic';
  for (const line of h1.children) {
    const r = line.getBoundingClientRect(), m = g.measureText(caps(line.textContent)), asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
    g.save(); g.translate(r.left - box.left + pad, r.top - box.top + pad + (r.height + asc - desc) / 2); g.scale(r.width / m.width, 1); g.fillText(caps(line.textContent), 0, 0); g.restore();
  }
  stage.words(c); words = { pad, w: box.width + pad * 2, h: box.height + pad * 2 };
}
function read() {
  goal = here(); reveal.at(goal, L.wide);
  // Over the white page and the ending everything belongs to the page, so there the canvas travels with it and cannot lag behind a fast finger
  const lock = goal >= 7; if (lock !== locked) { locked = lock; canvas.style.position = lock ? 'absolute' : ''; if (!lock) canvas.style.transform = ''; }
  y0 = lock ? Math.min(scrollY, L.end - L.h) : scrollY; if (lock) canvas.style.transform = `translate3d(0,${y0}px,0)`;
  const w = Math.round(7 * (1 - smooth(.17, .31, goal)) * 4) / 4; if (w !== undone) { undone = w; h1.style.setProperty('--w', w + 'px'); h1.classList.toggle('undoing', w < 7); }
  if (goal > 2.8 && goal < 3.6) { const r = studio.getBoundingClientRect(); L.tag = [((r.right - 4) / L.w * 2 - 1) * L.A, 1 - (r.top + r.height / 2) / L.h * 2, .005]; }
  L.next = 1 - 2 * (tops[7] - y0) / L.h; L.logoAt = (L.logo.page - y0) / L.h; L.inkAt = (tops[8] - y0) / L.h;
  L.ceil = canvas.height * (1 - ((L.wide ? tops[8] - 45 : L.logo.top) - y0) / L.h); // the threads of the ending keep to its black ground, on an upright screen below its words
}
function wake() { awake = performance.now(); if (live && !raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

let turn = 0, moved = 0;
function frame(now) {
  raf = 0; if (!live) return;
  const ms = last ? now - last : 0; last = now; if (ms) { pace.frame(ms); if (!live) return; }
  if (stale) measure();
  const dt = Math.min(ms || 16.7, 40) / 1000; read();
  const sleepy = 1 - smooth(14000, 19000, now - awake); clock += dt * sleepy;
  const gap = goal - T;
  if (Math.abs(gap) > 1.6) { T = goal; stage.sim.fresh = true; hopped = now; canvas.style.transition = 'none'; canvas.style.opacity = 0; } // a jump by the menu: the silk of the new place fades in, instead of racing there through itself
  else { T += gap * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - T) < 1e-4) T = goal; }
  if (T !== goal) moved = now; const alive = draw(dt);
  if (hopped && now - hopped > 60) { hopped = 0; canvas.style.transition = ''; canvas.style.opacity = 1; }
  if (alive && sleepy > 0 || T !== goal || hopped || hand.on > .02 && alive) raf = requestAnimationFrame(frame);
}
function draw(dt) {
  if (L.intro < 1) L.intro = Math.min(1, L.intro + dt / 2.2); // on arrival the threads shoot in
  const s = tell(T, clock, L); s.sewn = T > 6.4 ? seam.step(y0, dt) : null; if (s.gone && !s.sewn) s.wall = 0;
  hand.step(); if (performance.now() - moved > 180) stage.warm(); // later programs are made ready while the page stands still
  if (s.cloth) {
    const sim = stage.sim; sim.aim(s.pose);
    const h = hand.on > .01 && stage.cam ? { m: stage.cam, x: hand.x, y: hand.y, a: L.A, r: s.down > .5 ? 16 : 7, f: hand.on, dx: clamp(hand.vx * L.A, -.12, .12) * .20, dy: clamp(hand.vy, -.12, .12) * .20, push: s.down > .5 ? .001 : .0052 } : null;
    const rush = clamp((Math.abs(goal - T) - .12) * 3); // in very fast scrolling the cloth is held closer to its pose, so that folds do not run through each other
    const o = { damp: .90 - .25 * rush, pull: s.pull * .35 + .30 * rush, ties: small ? 1 : 2, stiff: .55, joined: s.joined, hand: h };
    const steps = clamp(Math.round(dt * 60), 1, 2); for (let i = 0; i < steps; i++) sim.step(o);
  } else stage.sim.fresh = true;
  if (s.links.length) { turn ^= 1; for (const l of s.links) if (s.links.length < 3 || (l.row & 1) === turn) lay(l.row, l.pts, () => l.wide, 130); stage.curves(LINKS, 7); }
  if (!keyed) { const b = bundle({ size: 2.75, close: 1, y: -.56, t: 0 }); layKey(b.neck, b.belly, -.56); stage.curves(0, 1); keyed = true; }
  if (s.sewn?.needle) stage.curves(NEEDLE, 1);
  if (dirty && T > 6.3) { stage.curves(1, 1); stage.curves(NEEDLE - 1, 2); dirty = false; }
  if (s.threads === 'logo') s.logoY = 1 - 2 * (L.logo.page - y0) / L.h;
  const px = canvas.width / L.w, box = s.threads === 'warp' && words ? h1.getBoundingClientRect() : null;
  const at = box && !silk.bare ? [(box.left - words.pad) * px, canvas.height - (box.top - words.pad + words.h) * px, 1 / (words.w * px), 1 / (words.h * px)] : null;
  stage.draw(s, L, clock, [hand.x * L.A, hand.y, 0, hand.on * (s.threads === 'warp' ? 1 : 0)], at);
  return s.alive || !!s.sewn && seam.moving;
}

// a stage on the canvas: once at the start, and again if the system took the graphics away for a while (iPhones do in the background)
async function build() {
  stage = new Stage(canvas, small); if (!stage.gl) return false;
  const gaps = []; let before = 0; while (!stage.compiled) await new Promise((r) => { const t = setTimeout(r, 120); requestAnimationFrame((n) => { if (before) gaps.push(n - before); before = n; clearTimeout(t); r(); }); });
  if (stage.gl.isContextLost()) throw new Error('the graphics went away');
  stage.finish(); keyed = false; dirty = stale = true; for (const k in images) stage.picture(k, images[k]); return gaps;
}
// back to the complete page of still pictures, for good
function still() {
  if (over) return; over = true; live = false; canvas.style.cssText = ''; h1.style.fontSize = statement.style.fontSize = ''; h1.style.removeProperty('--w'); h1.classList.remove('undoing'); for (const c of chapters) c.style.minHeight = '';
  if (root.classList.contains('live')) keep(() => root.classList.remove('live', 'will')); else root.classList.remove('will');
  try { stage?.gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* gone already */ }
}
async function boot() {
  if (!root.classList.contains('will')) return;
  const gaps = await build(); if (!gaps) return still();
  const first = silk.gear ?? guess(stage.gl, small); if (first < 0) return still();
  if (performance.now() > 12000 && scrollY > innerHeight * .4) return still(); // too late: the reader is well into the still page
  pace = new Pace(first, gear); pace.listen(gaps); gear(first); hand = new Hand(L, wake);
  keep(() => root.classList.add('live')); measure(); reveal.now = true; read(); reveal.now = false; T = goal; live = true; L.intro = T < .1 && !(root.classList.contains('wait') && document.querySelector('.hero .still img').complete) ? 0 : 1; // the silk shoots in, unless its picture has been standing there already
  for (const [k, f] of [['a', 'inbox'], ['b', 'chat']]) load(`${folder}${f}.avif`).catch(() => load(`${folder}${f}.webp`)).then((i) => { images[k] = i; stage.picture(k, i); wake(); }).catch((e) => { console.warn(e); still(); });
  addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', () => { pace.pause(600); wake(); });
  const renew = () => { if (stale || canvas.clientWidth === L.w && canvas.clientHeight === L.h && Math.abs(document.body.offsetHeight - tops.at(-1)) < 1) return; stale = true; pace.pause(500); wake(); }; // an address bar that slides away changes nothing here
  new ResizeObserver(renew).observe(document.body); addEventListener('resize', renew); document.fonts?.addEventListener?.('loadingdone', () => { stale = true; wake(); });
  calm.addEventListener('change', () => { if (calm.matches) still(); });
  let waiting = 0; const giveUp = () => { if (live || over) return; if (document.hidden) document.addEventListener('visibilitychange', () => { waiting = setTimeout(giveUp, 1800); }, { once: true }); else still(); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (over) return; live = false; waiting = setTimeout(giveUp, 1800); });
  canvas.addEventListener('webglcontextrestored', () => { clearTimeout(waiting); if (over) return; if (++losses > 3) return still(); build().then((ok) => { if (!ok) return still(); live = true; pace.pause(1500); wake(); }).catch(still); });
  if (T < .1) { h1.style.setProperty('--w', '7px'); h1.classList.add('undoing'); setTimeout(() => { if (undone === 7) h1.classList.remove('undoing'); }, 160); } // the browser prepares the letters' undoing now, not in the first scroll
  pace.pause(1500); wake(); canvas.style.opacity = 1; silk.ready = Math.round(performance.now());
}
window.silk = { get T() { return T; }, get gears() { return pace?.gear; }, get scale() { return scale; }, get stage() { return stage; }, get over() { return over; }, L, ...window.silk };
L.w = innerWidth; L.h = innerHeight; if (root.classList.contains('will')) fit(h1, L.h * .17); // the headline takes its size at once, not when the silk comes
menu(); boot().catch((e) => { console.error(e); still(); });

return {  };
})();
})();
