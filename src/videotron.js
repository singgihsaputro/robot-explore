// Videotron: layar LED besar di dinding gedung ikonik dan di tiang pinggir jalan, memutar iklan dari iklan.js. Semua layar digambar dalam satu panggilan.
// Layar di gedung didaftarkan oleh layar() di kawasan.js; yang berdiri sendiri ada di TITIK. Layar yang gedungnya rusak jadi bergaris, lalu mati.
import * as THREE from 'three';
import { S } from './worker.js';
import { U, UNI, NOISE, KABUT } from './shared.js';
import { kit, kotak, C, G } from './kawasan.js';
import { IKLAN, TAYANG, lembarIklan } from './iklan.js';

const { cos, sin, abs, min, max, hypot } = Math, TAU = Math.PI * 2;
/** layar yang berdiri sendiri: [tempat, x, z, arah hadap, lebar, tinggi, dasar layar, dua sisi]. Letaknya di trotoar atau taman, bukan di jalan */
export const TITIK = [
  ['Tosari', 20, 430, 2.75, 12, 6, 9, 1], ['Dukuh Atas', -120, 968, .62, 12, 6, 9, 1], ['Kuningan', 725, 2220, 3.27, 12, 6, 9, 1], ['Rasuna Said', 1102, 3290, -1.08, 12, 6, 9, 1], ['Semanggi', -951, 2639, 1.18, 14, 7, 10, 1], ['SCBD', -1823, 3672, -1.23, 6, 11, 7, 1],
  ['Senayan Timur', -2205.7, 2450, -2.25, 6, 11, 7, 1], ['Senayan Barat', -2295.7, 2447, 2.2, 12, 6, 8, 1], ['DPR', -2434, 1645, -3.04, 14, 7, 10, 1], ['Tanah Abang', -1395, -305, 5.89, 12, 6, 9, 1], ['Sarinah', 49, -975, -.2, 12, 6, 9, 1], ['Monas', 500, -2030, 1.18, 2.6, 4.4, .9, 1],
  ['Harmoni', -462, -3192, 3.8, 12, 6, 9, 1], ['Senen', 2058, -2297, 4.84, 12, 6, 9, 1], ['Kota Tua', -1074, -6683, 1.45, 2.6, 4.4, .9, 1], ['Kota Tua Timur', -1038, -6668, -2.36, 2.6, 4.4, .9, 1], ['Ancol', 1724, -8080, 5.89, 12, 6, 8, 1], ['JIS', 4162, -7570, -.98, 14, 7, 10, 1],
  ['Kelapa Gading', 9291, -4096, 2.75, 12, 6, 9, 1], ['Pecinan PIK', -9606, -11402, -1.24, 12, 6, 9, 1], ['Pantai PIK', -9520, -12431, .54, 2.6, 4.4, .9, 1], ['Pancoran', 2350, 5260, 3.27, 12, 6, 9, 1], ['Pancoran Barat', 2260, 5430, 2.75, 6, 11, 8, 1], ['Pasaraya', -2073, 5124, -1.78, 12, 6, 9, 1],
  ['Taman Literasi', -2748, 5447, .13, 2.6, 4.4, .9, 1], ['One Belpark', -3037, 12152, .51, 6, 11, 8, 1],
];

/** bangunan satu videotron: tapak beton, tiang baja, kotak layar, dan titian perawatan */
const tiang = (j) => (B, t, d) => {
  const [, , , yaw, w, h, y0, dua] = TITIK[j], k = kit(B, t, d, -yaw), D = 1.1, n = d ? 14 : 7, P = kotak(w + .5, D), r = max(.42, hypot(w, h) * .046);
  if (y0 < 3) { k.kotak(0, 0, 0, w + .9, y0 - .1, 1.7, G.CAT, C.arang); for (const s of d ? [-1, 1] : []) k.kotak(s * (w / 2 + .32), y0 - .1, 0, .14, h + .6, 1.3, G.CAT, C.abu); }
  else {
    k.kotak(0, 0, 0, r * 4.6, .55, r * 4.6, G.CAT, C.abu); k.pipa([0, .5, 0], [0, y0 + .1, 0], r, r * .86, G.CAT, C.arang, n); if (d) { k.pipa([0, .55, 0], [0, .72, 0], r * 1.5, r * 1.5, G.CAT, C.arang, n); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.kotak(cos(a) * r * 1.3, .55, sin(a) * r * 1.3, .12, .3, .12, G.CAT, C.abu); } }
    for (const s of [-1, 1]) k.pipa([0, y0 - 2.4, 0], [s * w * .30, y0 - .1, 0], r * .34, r * .30, G.CAT, C.arang, d ? 8 : 4);
    for (const s of dua ? [-1, 1] : [1]) { const z = s * (D / 2 + .55); k.kotak(0, y0 - .85, z, w + .3, .07, .95, G.CAT, C.abu); if (d) { for (const y of [y0 - .45, y0 - .08]) k.pipa([-w / 2, y, z + s * .42], [w / 2, y, z + s * .42], .025, .025, G.CAT, C.abu, 4); for (let i = 0; i <= Math.ceil(w / 1.8); i++) { const x = -w / 2 + w * i / Math.ceil(w / 1.8); k.pipa([x, y0 - .8, z + s * .42], [x, y0 - .06, z + s * .42], .025, .025, G.CAT, C.abu, 4); } } }
    if (d) { for (const s of [-.21, .21]) k.pipa([s, .9, -r - .16], [s, y0 - .8, -r - .16], .03, .03, G.CAT, C.abu, 4); for (let y = 1.2; y < y0 - .9; y += .42) k.pipa([-.21, y, -r - .16], [.21, y, -r - .16], .02, .02, G.CAT, C.abu, 4); }
  }
  k.prisma(P, y0 - .3, y0 + h + .3, G.CAT, C.arang); const Q = kotak(w, D); if (d && !dua) for (let i = 0; i < Math.floor(w / 2.4); i++) k.kotak(-w / 2 + 1.2 + i * 2.4, y0 + .6, -D / 2 - .12, 1.5, h - 1.2, .22, G.CAT, C.abu);
  k.layar(Q, 2, 0, 1, y0, y0 + h, 40 + j, .06); if (dua) k.layar(Q, 0, 0, 1, y0, y0 + h, 90 + j, .06);
};
export const videotronKota = () => TITIK.map(([n, x, z, yaw, w, h, y0], j) => { const r = y0 < 3 ? [w / 2 + .5, .9] : [1.6, 1.6], c = cos(yaw), s = sin(yaw); return { cx: x, cz: z, p: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => [a * r[0] * c + b * r[1] * s, -a * r[0] * s + b * r[1] * c]), H: y0 + h + .4, b: 0, s: S.CIVIC, name: 'Videotron ' + n, build: tiang(j), hp: y0 < 3 ? 40 : 90 }; });

// ---------- gambar layar ----------
const PUTAR = 7.2;                                 // detik tiap tayangan
const VP = `attribute vec4 aL;varying vec2 vU;varying vec4 vL;varying vec3 vWPos,vNr;varying float vAda;uniform float uAda[NT];attribute float aT;
void main(){vU=uv;vL=aL;vNr=normal;vAda=uAda[int(aT+.5)];vec3 p=position;vec3 k=cameraPosition-p;float d=length(k);p+=k/d*min(d*.0022,d*.2);vWPos=position;gl_Position=vAda<.05?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`;
const warna = (h) => { const c = new THREE.Color(h); return `vec3(${[c.r, c.g, c.b].map((v) => v.toFixed(4)).join()})`; };
const FP = UNI + NOISE + KABUT + `varying vec2 vU;varying vec4 vL;varying vec3 vNr,vWPos;varying float vAda;uniform sampler2D uIk;uniform float uPx;
const vec3 WA[${IKLAN.length * 3}]=vec3[${IKLAN.length * 3}](${IKLAN.flatMap((e) => e.w.map(warna)).join()});const int TY[${TAYANG.length}]=int[${TAYANG.length}](${TAYANG.join()});
vec3 latar(int s,vec2 p,float t){
  vec3 a=WA[s*3],b=WA[s*3+1],c=WA[s*3+2];float r=length(p),q=atan(p.y,p.x),n=texture2D(uNoise,p*.16+vec2(t*.013,-t*.009)).r;
  if(s==0){float w=sin(p.x*2.1+t*.5+sin(p.y*2.6-t*.3)*1.4)+sin(p.y*3.4+t*.4);vec3 o=mix(a,b,smoothstep(-1.4,1.7,w));o+=c*.34*smoothstep(.52,.86,n)*smoothstep(.9,-.5,p.y);vec2 g=p*7.+vec2(0.,-t*.35),f=fract(g)-.5;float h=h21(floor(g));return o+vec3(1.,.8,1.)*smoothstep(.11,.0,length(f-(vec2(h,fract(h*7.3))-.5)*.7))*step(.72,h)*(.4+.4*sin(t*1.7+h*40.));}
  if(s==1){float w=fract((p.x+p.y)*1.35-t*.10);return mix(a,b,.42+.30*p.y+.14*smoothstep(.0,.02,w)*smoothstep(.52,.50,w))+c*.05*smoothstep(.75,.0,r);}
  if(s==2){float w=smoothstep(-.12,.12,sin(q*9.+t*.35));return mix(b,a,.18+.62*w*smoothstep(.0,.35,r))+c*.22*smoothstep(.55,.0,r);}
  if(s==3){vec2 g=abs(fract(p*5.+vec2(t*.05,t*.03))-.5);float l=smoothstep(.485,.497,max(g.x,g.y));vec2 g2=abs(fract(p*1.25+vec2(t*.0125,t*.0075))-.5);return mix(a,b,.40+.5*n-.2*r)+c*(.09*l+.15*smoothstep(.488,.496,max(g2.x,g2.y)));}
  if(s==4){float w=sin(r*13.-t*.8+q*2.+n*5.);return mix(a,b,.42+.22*w*smoothstep(1.1,.2,r)+.2*n)+c*.10*smoothstep(.6,.0,r);}
  if(s==5){float y=p.y+.16;vec3 o=mix(vec3(.10,.52,.86),vec3(.62,.90,.98),smoothstep(.75,.0,y));float w=sin(p.x*17.+t*1.1+sin(y*40.)*.6)*.5+.5;vec3 l=mix(b,a,smoothstep(.0,-.5,y))+vec3(.5,.6,.6)*pow(w,9.)*smoothstep(-.42,.0,y)*step(.4,fract(y*18.-t*.12));return mix(l,o,smoothstep(-.004,.004,y));}
  if(s==6){vec2 g=p*13.+vec2(t*.12,0.),f=fract(g)-.5;float h=h21(floor(g));return mix(a,b,smoothstep(.75,-.75,p.y)*.55+n*.35)+vec3(1.,.96,.9)*smoothstep(.09,.0,length(f-(vec2(h,fract(h*9.1))-.5)*.7))*step(.80,h)*(.5+.5*sin(t*.9+h*50.));}
  float w=sin(p.x*7.+sin(p.y*6.+t*.6)*1.6+t*.4)*sin(p.y*8.+sin(p.x*5.-t*.5)*1.5);return mix(a,b,.45+.35*p.y+.25*n)+c*.16*smoothstep(.75,.98,1.-abs(w));
}
vec4 kotakI(int k,vec2 q,vec2 dx,vec2 dy){if(max(abs(q.x-.5),abs(q.y-.5))>.497)return vec4(0.);return textureGrad(uIk,vec2((float(k%4)+q.x)*.25,1.-(float(k/4)+1.-q.y)*.25),dx*.25,dy*.25);}
vec3 iklan(int s,vec2 p,float a,float t,vec2 dx,vec2 dy){ // p tinggi layar = 1, a = lebar per tinggi, t = detik sejak tayang
  vec3 c=latar(s,p,uTime);float L;vec2 A,B;if(a>1.15){L=min(.98,a*.485);float g=max(0.,a-2.*L)*.18;A=vec2(-L*.5-g,0.);B=vec2(L*.5+g,0.);}else{L=min(a*.96,.485);A=vec2(0.,L*.5+.005);B=vec2(0.,-L*.5-.005);}
  float m=1.-pow(1.-clamp(t/.8,0.,1.),3.),m2=1.-pow(1.-clamp((t-.18)/.8,0.,1.),3.);vec2 ar=a>1.15?vec2(1.,0.):vec2(0.,-1.);
  vec2 q=(p-A+ar*(1.-m)*.5-vec2(0.,sin(uTime*.9)*.008))/(L*(1.+.014*sin(uTime*.7)))+.5;vec4 g=kotakI(s*2,q,dx/L,dy/L);c=c*(1.-g.a*m)+g.rgb*m;
  q=(p-B-ar*(1.-m2)*.4)/L+.5;g=kotakI(s*2+1,q,dx/L,dy/L);float ki=smoothstep(.10,.0,abs(q.x+q.y*.35-fract(uTime*.09+float(s)*.13)*4.));c=c*(1.-g.a*m2)+g.rgb*m2*(1.+.5*ki);return c;
}
void main(){
  vec2 wh=vL.xy,u=clamp(vU,0.,1.);float a=wh.x/wh.y,d=length(cameraPosition-vWPos),px=d*uPx;
  if(vAda<.7){float b=floor(u.y*wh.y/.48),h=h21(vec2(b,floor(uTime*1.6)+vL.z));u.x=fract(u.x+(h-.5)*.22*step(.62,h));} // rusak: barisnya bergeser
  vec2 p=(u-.5)*vec2(a,1.),dx=dFdx((vU-.5)*vec2(a,1.)),dy=dFdy((vU-.5)*vec2(a,1.));float w=uTime/${PUTAR.toFixed(1)}+vL.z,k=floor(w),f=fract(w)*${PUTAR.toFixed(1)};int i=int(mod(k,${TAYANG.length}.));
  vec3 c=iklan(TY[i],p,a,f,dx,dy);float g=smoothstep(${(PUTAR - .55).toFixed(2)},${PUTAR.toFixed(2)},f)*(a+.5)-.25;if(g>-.25){float e=p.x+a*.5+p.y*.18;c=mix(c,latar(TY[(i+1)%${TAYANG.length}],p,uTime),smoothstep(g+.02,g-.02,e));c+=vec3(.9)*smoothstep(.05,.0,abs(e-g));}
  if(vAda<.7){vec2 q=floor(u*wh/.96);float h=h21(q+vL.z*7.);c*=step(.26,h);c=mix(c,c.brg,step(.85,h));}
  // kisi modul dan butiran lampu, hanya tampak saat dekat
  vec2 q=abs(fract(vU*wh/.96)-.5);c*=1.-.10*smoothstep(.492,.499,max(q.x,q.y))*smoothstep(.030,.006,px);vec2 e=fract(vU*wh/.032)-.5;c*=mix(1.,smoothstep(.55,.18,length(e))*1.75,smoothstep(.016,.006,px));
  vec3 v=(cameraPosition-vWPos)/d;c*=.42+.58*pow(clamp(dot(normalize(vNr),v),0.,1.),.55);
  c*=mix(1.55,1.24,uNight)*nyala(vWPos);c+=(vec3(.012)+uHor*.022)*(1.-uNight);if(uSem>.5)c=smc(c,vWPos);gl_FragColor=vec4(applyFog(c,vWPos),1.);
}`;
/** pantulan cahaya layar di tanah depannya pada malam hari */
const VC = `attribute vec4 aL;varying vec2 vU;varying float vS,vAda;varying vec3 vWPos;uniform float uAda[NT];attribute float aT;void main(){vU=uv;vS=aL.z;vAda=uAda[int(aT+.5)];vWPos=position;gl_Position=vAda<.7||uNight<.05?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(position,1.);}`;
const FC = UNI + NOISE + KABUT + `varying vec2 vU;varying float vS,vAda;varying vec3 vWPos;const vec3 WA[${IKLAN.length * 3}]=vec3[${IKLAN.length * 3}](${IKLAN.flatMap((e) => e.w.map(warna)).join()});const int TY[${TAYANG.length}]=int[${TAYANG.length}](${TAYANG.join()});
void main(){vec2 u=clamp(vU,0.,1.);float w=uTime/${PUTAR.toFixed(1)}+vS;int i=int(mod(floor(w),${TAYANG.length}.)),s=TY[i],s2=TY[(i+1)%${TAYANG.length}];float g=smoothstep(${(1 - .55 / PUTAR).toFixed(3)},1.,fract(w));vec3 c=mix(WA[s*3+1]*.8+WA[s*3+2]*.25,WA[s2*3+1]*.8+WA[s2*3+2]*.25,g);
  float x=(u.x-.5)*2.,a=smoothstep(1.,.15,abs(x))*smoothstep(0.,.16,u.y)*pow(1.-u.y,1.7);gl_FragColor=vec4(c*a*.085*uNight*nyala(vWPos)*(1.-smoothstep(260.,420.,length(cameraPosition-vWPos))),0.);}`;

export class Videotron {
  /** tw = daftar bangunan kota sesudah semuanya dibangun; layar tiap bangunan ada di t.vt: { a, b, y0, y1 } dengan a dan b ujung kiri dan kanan di dunia, dilihat dari belakang layar */
  constructor(env, city, q) {
    this.env = env; const T = this.T = city.tw.filter((t) => t.vt?.length && !t.sem), P = [], N = [], Q = [], A = [], O = [], I = [], P2 = [], Q2 = [], A2 = [], O2 = [], I2 = []; let no = 0;
    T.forEach((t, i) => { for (const { a, b, y0, y1 } of t.vt) {
      const dx = b[0] - a[0], dz = b[1] - a[1], w = hypot(dx, dz), h = y1 - y0, nx = dz / w, nz = -dx / w, n = P.length / 3, s = (no++ * 5) % TAYANG.length + (no * .37) % 1; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(b[0] - dx * u + nx * .05, y0 + v * h, b[1] - dz * u + nz * .05); N.push(nx, 0, nz); Q.push(u, v); A.push(w, h, s, 0); O.push(i); } I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      if (y0 < 26) { const m = P2.length / 3, l = h * 1.4 + y0 * .9, e = .7 + y0 * .035; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const f = (u - .5) * (1 + (e + .5) * v), x = (a[0] + b[0]) / 2 - dx * f + nx * (.4 + l * v), z = (a[1] + b[1]) / 2 - dz * f + nz * (.4 + l * v); P2.push(x, .09, z); Q2.push(u, v); A2.push(w, h, s, 0); O2.push(i); } I2.push(m, m + 1, m + 2, m, m + 2, m + 3); }
    } });
    this.u = { uIk: { value: this.lb = lembarIklan(q.part < .5 ? 256 : 512) }, uAda: { value: new Float32Array(max(1, T.length)).fill(1) }, uPx: { value: .001 } }; const jala = (P, N, Q, A, O, I) => { const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); F('position', P, 3); if (N) F('normal', N, 3); F('uv', Q, 2); F('aL', A, 4); F('aT', O, 1); g.setIndex(I); return g; }, df = '#define NT ' + max(1, T.length) + '\n';
    this.m = new THREE.Mesh(jala(P, N, Q, A, O, I), new THREE.ShaderMaterial({ vertexShader: df + VP, fragmentShader: FP, uniforms: { ...U, ...this.u } }));
    this.c = new THREE.Mesh(jala(P2, null, Q2, A2, O2, I2), new THREE.ShaderMaterial({ vertexShader: df + UNI + VC, fragmentShader: FC, uniforms: { ...U, ...this.u }, side: 2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); this.c.renderOrder = -7;
    for (const m of [this.m, this.c]) { m.frustumCulled = false; env.scene.add(m); } this.n = no; this.t = 0;
  }
  update(dt) {
    const e = this.env, a = this.u.uAda.value; this.m.visible = U.uShow.value < .5; this.c.visible = this.m.visible && U.uNight.value > .05; this.u.uPx.value = 2 * Math.tan(e.cam.fov * Math.PI / 360) / e.rt.height; if ((this.t -= dt) > 0) return; this.t = .12; if (!this.ft && e.cam.position.y < 400) { this.ft = 1; this.lb.potret(); }
    this.T.forEach((t, i) => { const r = (t.hp ?? 1) / (t.max ?? t.hp ?? 1); a[i] = t.dead || t.puing ? 0 : r < .35 ? .3 : r < .8 ? .5 : 1; });
  }
}
