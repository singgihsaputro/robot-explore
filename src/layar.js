// Layar LED konser: gambar latar yang bergerak mengikuti ketukan, tulisan, dan tangkapan kamera panggung. Semua digambar shader; tulisan dan lambang bunga bungur dilukis sekali ke satu lembar.
import * as THREE from 'three';
import { U, UNI, NOISE, KABUT, GALAKSI } from './shared.js';
import { PANGGUNG, GBK, MAHKOTA } from './stadion.js';

const TAU = Math.PI * 2, { sin, cos, abs } = Math;
/** lambang: bunga bungur berkelopak enam yang berkerut */
export function bungur(g, x, y, r) { g.beginPath(); for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, k = r * (.40 + .60 * abs(cos(a * 3)) ** .55 * (1 + .045 * sin(a * 42))); g[i ? 'lineTo' : 'moveTo'](x + sin(a) * k, y - cos(a) * k); } g.closePath(); g.fill(); g.save(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = r * .035; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU + Math.PI / 6; g.beginPath(); g.moveTo(x + sin(a) * r * .30, y - cos(a) * r * .30); g.lineTo(x + sin(a) * r * .72, y - cos(a) * r * .72); g.stroke(); } g.beginPath(); g.arc(x, y, r * .20, 0, TAU); g.fill(); g.restore(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(x + sin(a) * r * .13, y - cos(a) * r * .13, r * .026, 0, TAU); g.fill(); } }
/** huruf TTS digambar dari garis bersudut, tinggi h, mulai di x, y (kiri bawah); mengembalikan lebarnya */
export function tts(g, x, y, h, t = h * .19) {
  const w = h * .8, sela = h * .16, r = t / 2;
  g.save(); g.translate(x, y); g.lineWidth = t; g.lineJoin = 'bevel'; g.lineCap = 'butt'; g.beginPath();
  for (let i = 0; i < 2; i++) {
    const a = i * (w + sela); g.moveTo(a, r - h); g.lineTo(a + w, r - h);
    g.moveTo(a + w / 2, r - h); g.lineTo(a + w / 2, 0);
  }
  const a = 2 * (w + sela);
  for (const [i, [u, v]] of [[1, 0], [.14, 0], [0, .14], [0, .36], [.14, .5], [.86, .5], [1, .64], [1, .86], [.86, 1], [0, 1]].entries())
    g[i ? 'lineTo' : 'moveTo'](a + r + u * (w - t), r - h + v * (h - t));
  g.stroke(); g.restore(); return a + w;
}
/** lembar 1024 x 1024: TTS | MALAM LEMBAYUNG | tulisan lain | lambang. Kotak tiap bagian ada di KOTAK [u, v, lebar, tinggi] dari atas */
export const KOTAK = { judul: [0, 0, 1, .25], sub: [0, .25, 1, .10], kasih: [0, .35, 1, .10], lambang: [0, .5, .5, .5], kata: [.5, .5, .5, .125] }, KATA = ['JAKARTA', 'NYANYI', 'LOMPAT', 'SORAK'];
function lembar() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = g.strokeStyle = '#fff'; const kc = document.createElement('canvas').getContext('2d'), w = tts(kc, 0, 0, 190); tts(g, (1024 - w) / 2, 222, 190);
  const T = (s, x, y, lebar, h, jarak = 0) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h}px "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif`; try { g.letterSpacing = jarak + 'px'; } catch { /* peramban lama */ } g.fillText(s, x, y, lebar); }; T('MALAM LEMBAYUNG', 518, 308, 1000, 74, 14); T('TERIMA KASIH, JAKARTA', 516, 411, 1000, 66, 6); KATA.forEach((s, i) => T(s, 768, 512 + 64 + i * 128, 496, 112, 2)); 
  const b = document.createElement('canvas'); b.width = b.height = 512; const e = b.getContext('2d'); e.fillStyle = '#fff'; bungur(e, 256, 256, 236); g.drawImage(b, 0, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
/** gambar yang terbentuk oleh lampu penonton di tribun utara */
export function tulisTribun() { const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 64); g.fillStyle = g.strokeStyle = '#fff'; const kc = document.createElement('canvas').getContext('2d'), w = tts(kc, 0, 0, 46, 9.5); tts(g, 256 - w / 2, 55, 46, 9.5); bungur(g, 72, 32, 27); bungur(g, 440, 32, 27); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }

/** latar bergerak. p tegak -1..1, mendatar -rs..rs; b ketukan; id nomor latar */
const LATAR = /* glsl */`
uniform sampler2D uTk,uKam;uniform vec4 uVi,uLd;uniform float uBt,uAl;
#define UNG vec3(.30,.05,.95)
#define MGT vec3(1.05,.10,.62)
#define LIL vec3(.78,.62,1.05)
float tk(vec4 k,vec2 q){return max(abs(q.x-.5),abs(q.y-.5))>.5?0.:texture2D(uTk,vec2(k.x+q.x*k.z,1.-k.y-k.w+q.y*k.w)).r;}
float judul(vec2 p,float h){return tk(vec4(0.,0.,1.,.25),vec2(p.x/(h*4.)+.5,p.y/h+.5));}
float bunga(vec2 p,float r){return tk(vec4(0.,.5,.5,.5),p/(r*2.12)+.5);}
float kelop(vec2 p,float t){float c=0.;for(int i=0;i<3;i++){float s=1.9+float(i)*1.5;vec2 q=p*s+vec2(t*.22*(1.+float(i)*.3)+sin(t*.6+p.y*3.)*.25,t*.42*(1.+float(i)*.2));vec2 g=floor(q),f=fract(q)-.5;vec2 h=h22(g+float(i)*17.);if(h.x<.60)continue;f-=(h-.5)*.5;float a=h.y*6.28+t*(h.x-.5)*3.;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;f.y*=1.6+sin(t*2.+h.x*30.)*.7;c+=smoothstep(1.,.70,dot(f,f)*44.)*smoothstep(-.004,.012,length(f-vec2(.160,0.))-.036)*(.45+.55*h.y)*clamp(.72+3.4*f.x,.2,1.2);}return c;}
vec3 latar(float id,vec2 p,float rs){
  if(id>7.5){
    vec2 a=vec2(abs(p.x),p.y);
    float debu=texture2D(uNoise,p*.64+uTime*.012).g-.5;
    float d=abs(abs(a.y+.08)-a.x*.58+debu*.48);
    float sinar=exp(-a.x*24.)+exp(-d*10.)*.53+.65*exp(-length(p)*4.);
    return galaksi(p)+vec3(1.02,.42,1.24)*sinar*(.66+.28*uKsr.w);
  }
  float b=uBt,t=uTime,f=fract(b),pk=exp(-f*3.2),r=length(p),a=atan(p.x,p.y);
  if(id<.5){ // judul
    vec3 c=mix(vec3(.05,.010,.16),vec3(.36,.07,.62),smoothstep(-1.1,1.1,-p.y+.25*sin(p.x*1.2+t*.2)));float n=texture2D(uNoise,p*.13+vec2(t*.012,0.)).r;c+=MGT*.30*smoothstep(.45,.8,n)*smoothstep(1.2,-.4,p.y);c+=LIL*kelop(p,t)*.40;
    float j=judul(p-vec2(0.,.14),min(.92,rs*.46)),s=tk(vec4(0.,.25,1.,.10),vec2(p.x/min(3.2,rs*1.7)+.5,(p.y+.47)/.32+.5));return mix(c*(1.-.5*smoothstep(1.4,.1,r)),vec3(.86,.78,1.)*(1.+.25*pk),max(j,s*.9));}
  if(id<1.5){ // lorong cahaya
    float z=.55/max(r,.03)+b*.5,s=floor(z*4.),q=fract(z*4.),u=a*2.5465+s*.18*sin(b*.196);float m=step(.55,fract(u*.5+.5*mod(s,2.)))*smoothstep(.0,.12,q)*smoothstep(.75,.55,q);vec3 c=mix(UNG,MGT,.5+.5*sin(s*.7+b*.785));c=mix(c,LIL*.75,step(.90,h11(s+floor(b*.5))));float e=smoothstep(.03,.0,abs(fract(z)-.5)-.44);return (c*m*(.32+.55*pk)+LIL*e*.35)*smoothstep(.05,.42,r)+LIL*exp(-r*7.)*(.5+pk);}
  if(id<2.5){ // sutra
    vec2 q=p*.9;for(int i=0;i<4;i++){float k=float(i);q+=vec2(sin(q.y*1.7+t*.31+k*1.7),cos(q.x*1.5-t*.27+k*2.1))*(.42/(1.+k*.35));}float s=.5+.5*sin(q.x*2.6+q.y*1.8),h=pow(s,9.);vec3 c=mix(vec3(.05,.01,.16),mix(UNG,MGT,smoothstep(-1.,1.5,q.y)),s*s);return c*(.75+.25*pk)+LIL*h*.55;}
  if(id<3.5){ // bulan di atas kota
    vec3 c=mix(vec3(.030,.012,.10),vec3(.20,.06,.36),smoothstep(1.,-.6,p.y));vec2 g=floor(p*26.),h=h22(g);c+=vec3(.9,.85,1.1)*smoothstep(.12,.0,length(fract(p*26.)-.2-.6*h))*step(.86,h.x)*(.5+.5*sin(t*2.+h.y*30.))*step(-.4,p.y);
    vec2 m=p-vec2(rs*.34,.36);float d=length(m),n=texture2D(uNoise,m*.55+.2).r*.6+texture2D(uNoise,m*1.7).g*.4;c=mix(c,vec3(.62,.52,.74)*(.30+.85*n*n*1.6),smoothstep(.375,.365,d));c+=vec3(.45,.24,.8)*exp(-max(d-.37,0.)*3.4)*.6;
    for(int i=0;i<3;i++){float k=float(i),w=.11+.04*k,x=p.x+k*3.7,j=floor(x/w),y=h11(j+k*31.),H=-.78+.18*k*0.+(.26-.05*k)*y*2.+(y>.93?.34:0.);vec2 v=vec2(fract(x/w)*7.,(p.y+1.)*34.);float o=step(p.y,H)*step(.06,fract(x/w));vec3 s=mix(vec3(.10,.05,.20),vec3(.020,.010,.05),k*.5);s+=vec3(1.,.72,.42)*step(.72,h21(floor(v)+j*9.+k))*step(.3,fract(v.x))*step(.4,fract(v.y))*.5;c=mix(c,s,o*step(-.82+.06*k,p.y+1.)*step(0.,1.+p.y));}
    float air=step(p.y,-.80);return mix(c,vec3(.10,.05,.22)+vec3(.8,.6,1.)*exp(-pow((p.x-rs*.34)*3.2,2.))*(.35+.35*sin(p.y*120.+t*2.+sin(p.x*20.+t)*2.)),air);}
  if(id<4.5){ // kawung yang berputar
    float k=.35+.12*sin(b*.0982);vec2 q=mat2(cos(k*3.),-sin(k*3.),sin(k*3.),cos(k*3.))*p*(2.2+.35*pk);q=mat2(.7071,.7071,-.7071,.7071)*q;vec2 g=floor(q),v=fract(q)-.5;float e=min(length(v*vec2(1.,2.25)-vec2(sign(v.x)*.0,0.)),length(v*vec2(2.25,1.)));vec2 c2=abs(v)-.5;float d=smoothstep(.45,.42,e)-smoothstep(.34,.31,e)*.75+smoothstep(.10,.07,length(v))+smoothstep(.09,.06,length(c2));float w=.5+.5*sin(length(g)*.9-b*1.5708);return mix(vec3(.10,.02,.28),vec3(.24,.05,.58),w)+mix(vec3(.95,.62,.22),LIL,step(.5,fract(b*.0625)))*clamp(d,0.,1.)*(.35+.9*w);}
  if(id<5.5){ // denyut lambang
    float u=(p.x/rs*.5+.5)*28.,k=floor(u),h=h21(vec2(k,floor(b*2.))),hh=mix(h21(vec2(k,floor(b*2.)-1.)),h,smoothstep(0.,.4,fract(b*2.)))*(.35+.65*pk)+.06;float m=step(.18,fract(u))*step(abs(p.y),hh*.9)*step(.25,fract(p.y*13.));vec3 c=mix(UNG,MGT,abs(p.y)*1.1)*m*.75+vec3(.035,.008,.12);float w=smoothstep(.06,.0,abs(r-fract(b*.5)*2.6))*(1.-fract(b*.5));c+=LIL*w*.8;float B=bunga(p,.62+.10*pk);return mix(c*(1.-.75*smoothstep(1.,.45,r)),mix(vec3(.46,.20,.86),vec3(.80,.62,1.02),pk),B);}
  if(id<6.5){ // lembayung senja
    float y=p.y*.5+.5;vec3 c=mix(vec3(1.25,.42,.22),vec3(.52,.10,.50),smoothstep(.0,.45,y));c=mix(c,vec3(.10,.035,.34),smoothstep(.35,1.,y));float n=texture2D(uNoise,vec2(p.x*.11+t*.008,p.y*.42)).r*.6+texture2D(uNoise,vec2(p.x*.31-t*.01,p.y*1.1)).g*.4;c=mix(c,vec3(1.1,.45,.52),smoothstep(.48,.74,n)*.55);c=mix(c,vec3(.06,.02,.16),smoothstep(-.62,-.66,p.y-.10*texture2D(uNoise,vec2(p.x*.07,.3)).r*2.));return c*(.62+.12*pk)+vec3(1.,.72,1.05)*kelop(p*1.1,t*1.1)*.55;}
  // kata besar, berganti tiap dua ketukan
  float w=mod(floor(b*.5),4.),x=mod(floor(b*.5),2.);vec2 q=p/(1.02+.10*pk);float s=tk(vec4(.5,.5+w*.125,.5,.125),vec2(q.x/min(rs*1.8,3.9)+.5,q.y/min(rs*.45,.98)+.5)),st=step(.5,fract((p.y+p.x*.25)*3.-b*.5));vec3 A=mix(UNG*.75,MGT*.8,x),B=vec3(1.1,1.05,1.25);return mix(A*(.35+.45*st),B,s)*(.85+.25*pk);}
`;
const VP = 'attribute vec4 aL;varying vec4 vL;varying vec2 vU;varying vec3 vWPos;void main(){vL=aL;vU=uv;vWPos=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
// aL: jenis (0 utama, 1 samping, 2 tengah, 3 pita keliling, 4 layar lengkung), lebar, tinggi
const FP = UNI + NOISE + KABUT + GALAKSI + LATAR + /* glsl */`
varying vec4 vL;varying vec2 vU;varying vec3 vWPos;
vec4 kamera(vec2 u,float rs){float k=max(1.,rs/.602);vec2 q=vec2(u.x,.5+(u.y-.5)/k+(1.-1./k)*.30);vec4 t=texture2D(uKam,clamp(q,.002,.998));float l=dot(t.rgb,vec3(.3,.59,.11));vec3 c=mix(t.rgb,mix(vec3(.10,.02,.30),vec3(1.05,.85,1.25),smoothstep(0.,.7,l)),.22);return vec4(c*1.25,smoothstep(.25,.75,t.a));}
void main(){
  float rs=vL.y/vL.z;vec2 p=(vU*2.-1.)*vec2(rs,1.);vec3 c;
  if(vL.x>3.5){
    float j=judul(p+vec2(0.,.16),1.52);
    float sub=tk(vec4(0.,.25,1.,.10),vec2(p.x/3.3+.5,(p.y-.67)/.32+.5));
    float tepi=smoothstep(1.8,3.8,abs(p.x));
    c=galaksi(p*.75)*(.18+.72*tepi)+vec3(.23,.018,.12)*exp(-abs(p.x)*.58);
    c+=vec3(2.1,1.08,1.6)*j+vec3(.97,.78,1.)*sub;
  }
  else if(vL.x>2.5){float u=vU.x*vL.y/9.6+uTime*.05,k=fract(u);vec2 q=vec2(k*9.6,(vU.y-.5));float s=max(tk(vec4(0.,0.,1.,.25),vec2((q.x-.2)/2.9,q.y/.78+.5)),max(tk(vec4(0.,.25,1.,.10),vec2((q.x-3.6)/4.9,q.y/.86+.5))*step(3.6,q.x),bunga(q-vec2(8.95,0.),.40)));float w=.5+.5*sin(vU.x*37.7-uBt*1.5708);c=mix(mix(UNG,MGT,w)*(.16+.22*w),vec3(1.05,.95,1.25),s);}
  else{c=latar(uVi.x,p,rs);if(uVi.z>.001){float g=smoothstep(0.,.25,uVi.z*1.25-h21(floor(p*7.))*.25);c=mix(c,latar(uVi.y,p,rs),g);}if(vL.x>.5&&uLd.x>.001){c=mix(c,kamera(vU,rs).rgb,uLd.x*(vL.x>1.5?1.:uLd.z));}else if(vL.x<.5&&uLd.y>.001){for(int i=0;i<3;i++){float o=i<1?-.56*rs:i<2?.56*rs:0.,z=1.-smoothstep(rs*.24,rs*.26,abs(p.x-o));vec4 m=kamera(vec2(.5+(p.x-o)/(rs*.52),vU.y),rs*.26);if(i<2)m=vec4(mix(UNG,LIL,smoothstep(0.,.8,dot(m.rgb,vec3(.33)))*1.2)*.75,m.a*.55);c=mix(c,m.rgb,m.a*z*uLd.y);}}}
  // butiran lampu tampak saat dekat
  float d=length(cameraPosition-vWPos),px=d*.0011;vec2 e=fract(vU*vL.yz/.05)-.5;c*=mix(1.,smoothstep(.52,.20,length(e))*1.9,smoothstep(.035,.012,px));
  c*=uVi.w*mix(.75,1.75,uNight)*nyala(vWPos);c+=vec3(.012,.012,.015)*(1.-uNight);if(uSem>.5)c=smc(c,vWPos);gl_FragColor=vec4(applyFog(c,vWPos),uAl);}`;

/** semua layar dalam satu gambar: utama, dua samping, dua di tengah lapangan, pita di pagar tribun atas, dan layar lengkung */
export class Layar {
  constructor(env) {
    this.env = env; const P = [], N = [], Q = [], I = [], t = lembar(); this.u = { uTk: { value: t }, uKam: { value: null }, uVi: { value: new THREE.Vector4(0, 1, 0, 1) }, uLd: { value: new THREE.Vector4() }, uBt: { value: 0 }, uAl: { value: 1 } };
    const kotak = (j, x, z, w, y0, y1, a = 0) => { const n = P.length / 3, c = cos(a), s = sin(a), H = y1 - y0; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const e = (.5 - u) * w; P.push(GBK.x + x + c * e, y0 + v * H, GBK.z + z + s * e); Q.push(u, v); N.push(j, w, H, 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, p = PANGGUNG;
    kotak(0, p.layar.x, p.layar.z + .04, p.layar.w, p.layar.y0, p.layar.y1); for (const s of [-1, 1]) { const h = p.sisi, a = s * h.putar; kotak(1, s * h.x - sin(a) * .14, h.z + cos(a) * .14, h.w, h.y0, h.y1, a); kotak(2, s * p.tengah.x, p.tengah.z + 1.66, p.tengah.w, p.tengah.y0, p.tengah.y1); }
    { const n = 96, R = [84.86, 105.86], L = Array.from({ length: n + 1 }, (_, i) => { const a = i / n * TAU; return [cos(a) * R[0], sin(a) * R[1]]; }); let l = 0; const S = [0]; for (let i = 1; i <= n; i++) S.push(l += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const m = P.length / 3; for (let i = 0; i <= n; i++) for (const v of [0, 1]) { P.push(GBK.x + L[i][0], 16.46 + v * .92, GBK.z + L[i][1]); Q.push(S[i] / l, v); N.push(3, l, .92, 0); } for (let i = 0; i < n; i++) { const q = m + i * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); } }
    const { titik, atas, bawah } = MAHKOTA, m = P.length / 3, n = titik.length - 1;
    let lebar = 0;
    for (let i = 1; i <= n; i++) lebar += Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][1] - titik[i - 1][1]);
    titik.forEach(([x, z], i) => {
      const j = m + i * 2;
      for (const v of [0, 1]) {
        P.push(GBK.x + x, v ? atas : bawah, GBK.z + z);
        Q.push(i / n, v); N.push(4, lebar, atas - bawah, 0);
      }
      if (i < n) I.push(j, j + 1, j + 3, j, j + 3, j + 2);
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aL', new THREE.Float32BufferAttribute(N, 4)); g.setIndex(I); g.computeBoundingSphere();
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: FP, uniforms: { ...U, ...this.u }, side: 2 })); env.scene.add(this.m);
    // layar utama saja, untuk latar tangkapan kamera (layarnya sendiri tidak boleh menggambar dirinya)
    this.m2 = new THREE.Mesh(g.clone(), new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: FP, uniforms: { ...U, ...this.u, uLd: { value: new THREE.Vector4() }, uKam: { value: null }, uAl: { value: 0 } }, side: 2 })); this.m2.geometry.setDrawRange(0, 6); this.m2.layers.set(5); env.scene.add(this.m2);
  }
}
