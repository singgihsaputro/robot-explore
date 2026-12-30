// Alat bersama pesawat dan kapal: pembentuk badan licin (Rangka), bahan cat, logam, dan kaca, kumpulan gambar ber-instance (Armada), serta lampu kelip (Kelip).
import * as THREE from 'three';
import { U, UNI, NOISE, FOG, std, depthOf } from './shared.js';
import { Jala } from './mobil.js';
const PI = Math.PI, V3 = THREE.Vector3, bul = (n) => Array.from({ length: n }, (_, i) => i);
/** tanda bahan */
export const CAT = 0, PTH = 1, LOG = 2, HTM = 3, KCA = 4, SRT = 5, MRH = 6, HJU = 7, PTI = 8, ABU = 9, GLP = 10, KYU = 11, CAT2 = 12, KRM = 13, PTK = 14, DSR = 15, JGA = 16, BDR = 17, JRG = 18, DEK = 19;
/** bagian yang bergerak, dipakai sebagai [jenis, x, y, z poros] */
export const GERAK = { BALING: 1, ROTOR: 2, EKOR: 3, RODA: 4, HIDUNG: 5, FLAP: 6, AILERON: 7, ELEVATOR: 8, KEMUDI: 9 };

/** garis tengah dan tebal penampang sayap di x = 0 (depan) sampai 1 (belakang), sebagai bagian tali busur */
const tebal = (t, x) => 5 * t * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4);
const lengkung = (x, m = .018, p = .42) => x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x);

export class Rangka extends Jala {
  constructor(tipe, ringan) { super(tipe, ringan); this.nw = 4; }
  /** sisi yang menghadap ke bawah sedikit lebih gelap */
  ao(f, v, m) { return f.k === KCA || f.k >= SRT && f.k <= PTI ? 1 : .74 + .26 * Math.max(0, Math.min(1, (m[1] + .75) / 1)); }
  /** kulit tertutup lewat cincin titik R[i][j]. k = tanda atau fungsi(i, j); i = -1 dan -2 untuk tutup depan dan belakang. Semua muka dibalik bersama supaya menghadap keluar. */
  kulit(k, s, R, { tutup = 3, dua = false, W = null } = {}) {
    const f = typeof k === 'function' ? k : () => k, m = R[0].length, F = []; for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < m; j++) { const q = (j + 1) % m; F.push([f(i, j), s, R[i][j], R[i][q], R[i + 1][q], R[i + 1][j]]); }
    for (const [b, i] of [[1, 0], [2, R.length - 1]]) if (tutup & b) { const c = [0, 1, 2].map((e) => R[i].reduce((a, p) => a + p[e], 0) / m); for (let j = 0; j < m; j++) { const q = (j + 1) % m; F.push([f(b === 1 ? -1 : -2, j), 0, c, ...(b === 1 ? [R[i][q], R[i][j]] : [R[i][j], R[i][q]])]); } }
    let isi = 0; const o = R[0][0]; for (const [, , ...v] of F) for (let e = 2; e < v.length; e++) { const [a, b, c] = [v[0], v[e - 1], v[e]].map((p) => [p[0] - o[0], p[1] - o[1], p[2] - o[2]]); isi += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]); }
    const W0 = this.W; if (W) this.W = W; for (const [kk, ss, ...v] of F) { if (isi < 0) v.reverse(); if (dua) this.dua(kk, this.rg ? 0 : ss, ...v); else this.muka(kk, this.rg ? 0 : ss, ...v); } this.W = W0; return this;
  }
  /** badan lonjong memanjang z: S = [[z, y tengah, setengah lebar, setengah tinggi, pangkat (2 = lonjong, 4 = mengotak)], ...]; x = geser ke samping */
  badan(k, s, S, n = 28, { x = 0, ...o } = {}) { if (this.rg) n = Math.max(6, Math.round(n * .36)); return this.kulit(k, s, S.map(([z, y, w, h, e = 2]) => bul(n).map((j) => { const a = j / n * 2 * PI, c = Math.cos(a), d = Math.sin(a), q = 2 / e; return [x + w * Math.sign(d) * Math.abs(d) ** q, y + h * Math.sign(c) * Math.abs(c) ** q, z]; })), o); }
  /** nilai di antara dua stasiun sayap menurut kunci q ('x' untuk sayap, 'y' untuk sirip) */
  antara(T, v, q = 'x') { let i = 1; while (i < T.length - 1 && T[i][q] < v) i++; const a = T[i - 1], b = T[i], t = (v - a[q]) / (b[q] - a[q] || 1), o = {}; for (const e of ['x', 'y', 'z', 'c', 't', 'g']) o[e] = (a[e] || 0) + ((b[e] || 0) - (a[e] || 0)) * t; return o; }
  /** potongan stasiun dari v0 sampai v1 */
  iris(T, v0, v1, q = 'x') { return [this.antara(T, v0, q), ...T.filter((o) => o[q] > v0 + .01 && o[q] < v1 - .01), this.antara(T, v1, q)]; }
  /** sayap, sirip, atau bilah lewat stasiun T = [{ x, y, z tepi depan, c lebar, t tebal, g miring (0 = mendatar, PI/2 = tegak) }]; a..b = bagian lebar yang dibuat */
  sayap(k, s, T, { a = 0, b = 1, n = 8, lk = .018, dua = true, W = null, tutup = 3 } = {}) {
    if (this.rg) n = 3; const X = bul(n + 1).map((i) => a + (b - a) * (a > 0 ? i / n : 1 - Math.cos(i / n * PI / 2))), P = (o) => { const g = o.g || 0, q = (x, u) => { const h = (lengkung(x, lk) + u * Math.max(tebal(o.t || .12, x), .0012)) * o.c; return [o.x - Math.sin(g) * h, o.y + Math.cos(g) * h, o.z - x * o.c]; }; return [...X.slice().reverse().map((x) => q(x, 1)), ...(a > 0 ? X : X.slice(1)).map((x) => q(x, -1))]; };
    return this.kulit(k, s, T.map(P), { dua, W, tutup });
  }
  /** bidang kendali di belakang engsel h: ikut berputar pada poros engselnya */
  kendali(k, T, h, jenis, v0, v1, o = {}) { const q = o.q || 'x', I = this.iris(T, v0, v1, q), W = (v) => { const e = this.antara(T, q === 'x' ? Math.abs(v[0]) : v[1], q); return [jenis, 0, q === 'x' ? e.y + lengkung(h, o.lk ?? .018) * e.c : 0, e.z - h * e.c]; }; return this.sayap(k, 3, I, { ...o, a: h + .012, b: 1, n: 3, W }); }
  /** benda putar memanjang z di (x, y): S = [[z, r, bahan], ...]; urutan depan ke belakang menghadap keluar, belakang ke depan menghadap ke dalam */
  pod(S, x, y, n = 20, s = 4, dua = false) { if (this.rg) { n = 8; s = 0; } const P = (j, i) => { const a = i / n * 2 * PI; return [x + Math.sin(a) * S[j][1], y + Math.cos(a) * S[j][1], S[j][0]]; }; for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < n; i++) (dua ? this.dua : this.muka).call(this, S[j + 1][2] ?? CAT, s, P(j, i), P(j, i + 1), P(j + 1, i + 1), P(j + 1, i)); return this; }
  /** baling-baling menghadap z di (x, y, z): nb bilah berputar pada porosnya */
  baling(x, y, z, r0, r1, nb, c, k = HTM, dua = false, jenis = 1) {
    const W0 = this.W; this.W = [jenis, Math.abs(x), y, z]; const st = this.rg ? 2 : 6, m = this.rg ? 2 : 5; for (let b = 0; b < nb; b++) { const a = b / nb * 2 * PI + .2, ca = Math.cos(a), sa = Math.sin(a), R = bul(st).map((i) => { const t = i / (st - 1), r = r0 + (r1 - r0) * t, lb = c * (.62 + 1.1 * t - 1.25 * t ** 3), p = 1.05 - .72 * t, th = c * (.10 - .07 * t); return bul(m * 2).map((j) => { const u = j / (m * 2) * 2 * PI, d = Math.cos(u) * lb * .5, h = Math.sin(u) * th, e = d * Math.cos(p) - h * Math.sin(p), f = d * Math.sin(p) + h * Math.cos(p); return [x + sa * r + ca * e, y + ca * r - sa * e, z + f]; }); }); this.kulit((i) => i >= st - 2 || i === -2 ? KRM : k, 3, R, { dua }); } this.W = W0; return this;
  }
  /** kaki roda: poros di p, telapak di (x, z), nr roda sejajar */
  kaki(p, x, z, r, nr, jenis, dua, tb = .24, jr = .34) { const W0 = this.W; this.W = [jenis, Math.abs(p[0]), p[1], p[2]]; const B = (k, a, b, r0, r1, n) => { const c = new Rangka(this.tipe, this.rg); c.W = this.W; c.batang(k, a, b, r0, r1, n); for (const f of c.F) { this.F.push(f); if (dua) this.F.push({ ...f, v: f.v.map((q) => [-q[0], q[1], q[2]]).reverse(), n: [-f.n[0], f.n[1], f.n[2]], u: [-f.u[0], f.u[1], f.u[2]] }); } }; B(PTH, p, [x, r + .12, z], r * .22, r * .17, 8); B(LOG, [x - (nr > 1 ? jr : 0), r, z], [x + (nr > 1 ? jr : .02), r, z], r * .15, r * .15, 7); if (!this.rg) B(ABU, [p[0], p[1] - .1, p[2] + (jenis === 5 ? -.9 : .9) * r * 2], [x, r + (p[1] - r) * .42, z], r * .09, r * .09, 6);
    for (let i = 0; i < nr; i++) { const q = x + (nr > 1 ? (i ? 1 : -1) * jr : 0), S = [[q - tb / 2, r * .55, LOG], [q - tb / 2, r * .92, HTM], [q - tb * .3, r, HTM], [q + tb * .3, r, HTM], [q + tb / 2, r * .92, HTM], [q + tb / 2, r * .55, HTM], [q + tb * .3, r * .5, LOG], [q + tb * .3, 0, LOG]], n = this.rg ? 7 : 18, P = (j, i) => { const a = i / n * 2 * PI; return [S[j][0], r + Math.cos(a) * S[j][1], z + Math.sin(a) * S[j][1]]; }; for (let j = 0; j < S.length - 1; j++) for (let e = 0; e < n; e++) (dua ? this.dua : this.muka).call(this, S[j + 1][2], this.rg ? 0 : 5, P(j, e), P(j, e + 1), P(j + 1, e + 1), P(j + 1, e)); const c = [q - tb * .3, r, z]; for (let e = 0; e < n; e++) (dua ? this.dua : this.muka).call(this, LOG, 0, c, P(0, e + 1), P(0, e)); } this.W = W0; return this; }
}

/** cat, logam, kaca, dan pola tiap jenis; ty: 0 jet penumpang, 1 pesawat baling-baling, 2 pesawat kecil, 3 helikopter, 4 truk pendorong, 5 berbadan lebar, 6 angkut militer, 8 dan seterusnya kapal, 30 dan seterusnya kereta */
const GLSL = /* glsl */`varying vec4 vD;varying vec3 vL;varying vec4 vG;float gKc=0.,gNy=0.,gLg=0.;
  float bk(vec2 q,vec2 h,float r,float px){q=abs(q)-h+r;return 1.-smoothstep(-px*.5,px*.5+.003,length(max(q,0.))+min(max(q.x,q.y),0.)-r);}
  float gr(float x,float h,float px){return 1.-smoothstep(h-px*.5,h+px*.5+.0015,abs(x));}
  // motif kawung: empat kelopak lonjong bersilang
  float kawung(vec2 p,float px){vec2 f=abs(fract(p)-.5),q=vec2(f.x+f.y,f.x-f.y)*.7071;float w=px+.012,d=length((q-vec2(.354,0.))*vec2(1.,1.95))-.265;return (1.-smoothstep(-w,w,d))*(1.-.8*(1.-smoothstep(.014-w*.5,.014+w,abs(q.y)))*step(abs(q.x-.354),.15));}`;

/** warna dasar menurut tanda bahan k, jenis ty, dan letak L di badan */
const ALAT_FP = /* glsl */`
  float sk(vec2 q,vec2 h,float r){q=abs(q)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  float isi(float d,float px){return 1.-smoothstep(-px*.5,px*.5+.003,d);}
  float grs(float d,float w,float px){return (1.-smoothstep(w,w+px+.002,abs(d)))*(1.-smoothstep(.05,.18,px));}
  // deret jendela kabin: jarak p, ukuran h; menyala acak saat malam
  void kabin(inout vec3 b,vec2 q,float p,vec2 h,float px){float i=floor(q.x/p),jl=1.-smoothstep(.25,.7,px/p),d=sk(vec2((fract(q.x/p)-.5)*p,q.y),h,min(h.x,h.y)*.92),m=mix(4.*h.x*h.y/(p*h.y*2.6)*(1.-smoothstep(h.y*.9,h.y*1.4,abs(q.y))),isi(d,px),jl);b=mix(b,b*.80,isi(d-.025,px)*jl);gKc=max(gKc,m);gNy=max(gNy,m*mix(.55,step(.22,h11(i*1.7+vG.z*31.))*(.55+.5*h11(i+vG.z*7.)),jl));}
  void pintu(inout vec3 b,vec2 q,vec2 h,float px){b*=1.-.62*grs(sk(q,h,.16),.009,px);}
`, WARNA_FP = /* glsl */`  vec3 warna(int k,int ty,vec3 L,vec3 cat,float px){float kj=1.;if(ty==5){kj=1.62;L/=kj;px/=kj;ty=0;}int pl=int(-vG.y*10.+.5);if(ty==6&&k==4)return mix(vec3(.02,.028,.036),cat*.8,gr(abs(fract(L.x/.6)-.5)*.6,.035,px));if(ty==6&&k==1)return cat*(.86+.22*texture2D(uNoise,L.zy*.05+L.x*.02).r)*(1.-.16*grs(abs(fract(L.z/2.4)-.5)*2.4,.008,px));float ax=abs(L.x),n=texture2D(uNoise,L.zy*.071+L.x*.031).r;
    vec3 b=k==0?cat:k==1?vec3(.74,.75,.755):k==2?vec3(.52,.525,.54):k==3?vec3(.020):k==4?vec3(.03,.04,.05):k==5?vec3(.8):k==6?vec3(.45,.02,.015):k==7?vec3(.01,.30,.07):k==8?vec3(.8):k==9?vec3(.36,.37,.385):k==10?vec3(.045):k==12?mix(cat,vec3(.9),.5):k==13?vec3(.70,.685,.64):k==16?vec3(.62,.135,.012):vec3(.26,.045,.032);if(ty>29)return sepur(k,ty,L,cat,px,b,n);if(ty>7)return laut(k,ty,L,cat,px,b,n);
    if(ty<2&&k==1&&ax<2.1){float c=ty==0?1.:.70,yc=ty==0?3.94:2.37,y=(L.y-yc)/c,z=L.z/c;bool bd=ty==0?L.y<5.99&&L.y>1.7&&ax<1.95:L.y<3.86&&L.y>.9&&ax<1.5;if(bd){
        b=mix(b,vec3(.33,.34,.36),1.-smoothstep(-px,px+.01,y+.98-.25*smoothstep(8.,18.,z)));
        float s=z+9.6-y*1.55-.35*y*y;if(pl==1){b=mix(b,cat,1.-smoothstep(-px,px+.004,s+3.4));b=mix(b,cat,gr(y+.36,.045,px)*step(s,24.));b=mix(b,mix(cat,vec3(.9),.5),gr(y+.47,.02,px));}
        else if(pl==2){vec3 pt=b;b=cat;b=mix(b,pt,1.-smoothstep(-px,px+.01,y+.92-.10*smoothstep(8.,18.,z)));b=mix(b,vec3(.85),gr(s-15.,.10,px)*step(-.8,y));}
        else if(pl==3){b=mix(b,vec3(.80,.79,.74),.35);float f=smoothstep(-6.8,-14.5,z-y*.8);b=mix(b,mix(cat,vec3(.50,.76,.78),.42+.42*step(.5,fract((z-y*1.3)*.42))),f);b=mix(b,cat,gr(y+.98-.10*z*.0,.03,px));}
        else if(pl==4){float q=z+5.2-y*2.3-.8*y*y;b=mix(b,cat,1.-smoothstep(-px,px+.004,q));b=mix(b,vec3(.85),gr(q+1.5,.16,px));b=mix(b,mix(cat,vec3(.9),.55),gr(q-.55,.10,px));}else{b=mix(b,cat,1.-smoothstep(-px,px+.004,s));b=mix(b,mix(cat,vec3(.88),.45),gr(s-.62,.17,px));b=mix(b,mix(cat,vec3(.88),.70),gr(s-1.13,.07,px));
        float ku=1.-smoothstep(-1.,-5.5,s);b=mix(b,mix(cat,vec3(.9),.34),(1.-ku)*kawung(vec2(L.z,L.y)*.95,px*.95)*.85);}
        if(ax>.7*c){if(ty==0){if(z>-9.9&&z<13.2)kabin(b,vec2(L.z,L.y-4.34),.533/kj,vec2(.112,.165)/kj,px);for(int i=0;i<2;i++)pintu(b,vec2(L.z-(i==0?14.05:-11.05),L.y-4.08),vec2(.43,.93),px);if(L.z>-.2&&L.z<1.9)pintu(b,vec2(abs(L.z-.8)-.53,L.y-4.30),vec2(.27,.50),px);}
          else{if(L.z>-6.2&&L.z<7.6)kabin(b,vec2(L.z,L.y-2.70),.79,vec2(.135,.19),px);pintu(b,vec2(L.z+7.3,L.y-2.55),vec2(.36,.80),px);pintu(b,vec2(L.z-8.75,L.y-2.42),vec2(.62,.72),px);}}
        // kaca kokpit: tiga lembar di tiap sisi, sudut diukur dari titik di belakang hidung
        float z0=ty==0?15.05:9.55,a=atan(ax,max(L.z-z0,.001)),y0=ty==0?4.33+.10*a:2.62+.08*a,y1=ty==0?4.98-.05*a:3.10-.03*a;if(L.z>z0){float pa=px/max(1.,L.z-z0),w=smoothstep(y0-px,y0+px,L.y)*(1.-smoothstep(y1-px,y1+px,L.y))*smoothstep(.022-pa,.022+pa,a)*(1.-smoothstep(1.36-pa,1.36+pa,a+(L.y-y0)*.18))*smoothstep(.022-pa,.022+pa,abs(a-.56))*smoothstep(.022-pa,.022+pa,abs(a-1.02));b=mix(b,vec3(.03),smoothstep(y0-.07-px,y0-.07+px,L.y)*(1.-smoothstep(y1+.06-px,y1+.06+px,L.y))*(1.-smoothstep(1.42-pa,1.42+pa,a+(L.y-y0)*.18)));gKc=max(gKc,w);gNy=max(gNy,w*.10);}
        b*=1.-.20*grs(abs(fract(L.z/2.13+.3)-.5)*2.13,.005,px);b*=1.-.16*grs(abs(y)-.62,.005,px);
      }else if(ty==0?L.y>5.9:L.y>3.6){b=cat;}}
    if(ty<2&&k==0&&pl>0){float v=L.y*.85+L.z*.50;b=pl==3?mix(cat,vec3(.52,.80,.82),clamp(.17*floor(mod(v*1.15+40.,5.)),0.,.72)):pl==4?mix(cat,vec3(.88),gr(L.y+L.z*.62+2.1,.22,px)):pl==1?mix(cat,mix(cat,vec3(.9),.45),step(.5,fract(v*.34+.2))*.55):cat;}
    else if(ty<2&&k==0){float s=ty==0?1.:.8;b=mix(cat,mix(cat,vec3(.9),.34),kawung(vec2(L.z+L.y*.35,L.y)*.95/s,px*.95/s)*.85*smoothstep(.02,.10,ax<.6?1.:0.));}
    if(ty==2&&k==1){float y0=1.30+.02*L.z;if(ax<.7&&L.y<2.3&&L.z<3.1){b=mix(b,cat,gr(L.y-y0+.13,.085,px)+gr(L.y-y0-.045,.022,px));b=mix(b,cat,1.-smoothstep(-px,px,L.y-.93));
        float at=2.10-.02*abs(L.z),bw=1.66;vec2 q=vec2(L.z,L.y);float m=0.;if(ax>.33){float d=max(max(bw-L.y,L.y-at),max(L.z-1.42+(L.y-bw)*1.30,-1.72-L.z-(L.y-bw)*1.1));d=max(d,.035-min(abs(L.z+.62),abs(L.z-.42+(L.y-bw)*.25)));m=isi(d+.02,px);}
        float kd=isi(max(1.80-L.y,abs(L.z-1.12+(L.y-1.8)*.95)-.36)+.02,px)*step(ax,.50);m=max(m,L.z>.5?kd*smoothstep(.012,.022+px,ax):0.);m=max(m,isi(max(1.84-L.y,L.y-2.12)+.02,px)*step(L.z,-1.05)*step(ax,.34)*step(-2.1,L.z));gKc=max(gKc,m);gNy=max(gNy,m*.10);pintu(b,vec2(L.z+.12,L.y-1.46),vec2(.52,.60),px);}
      else if(ax>4.4)b=mix(b,cat,smoothstep(4.62,4.62+px,ax)*(1.-smoothstep(5.1,5.1+px,ax)));}
    if(ty==3&&k==0&&L.z>-3.4&&ax<1.3){float y0=1.46+.10*sin(L.z*.8+.4);b=mix(vec3(.76),cat,1.-smoothstep(-px,px,L.y-y0));b=mix(b,mix(cat,vec3(.9),.5),gr(L.y-y0-.075,.028,px));
        float m=0.,r=length(vec2(L.z-2.3,L.y-1.9));if(L.z>1.62&&L.y<2.74){float d=max(1.12+.10*(4.2-L.z)-L.y,1.86-L.z);d=max(d,.04-ax);d=max(d,.028-abs(L.y-1.40-.42*(4.2-L.z)*.32));m=isi(d,px);}
        if(ax>.55&&L.z<1.78&&L.z>-1.5){vec2 q=vec2(L.z,L.y);float d=min(sk(q-vec2(1.02,2.08),vec2(.58,.38),.16),sk(q-vec2(-.42,2.10),vec2(.62,.36),.16));m=max(m,isi(d,px));pintu(b,q-vec2(1.02,1.68),vec2(.68,.88),px);pintu(b,q-vec2(-.42,1.68),vec2(.70,.86),px);}gKc=max(gKc,m);gNy=max(gNy,m*.05);}
    return b*(.90+.16*n);}`;

export class Armada {
  /** pola = GLSL fungsi laut() untuk cat kapal; rel = GLSL fungsi sepur() untuk cat kereta */
  constructor(env, pola = 'vec3 laut(int k,int ty,vec3 L,vec3 cat,float px,vec3 b,float n){return b;}', rel = 'vec3 sepur(int k,int ty,vec3 L,vec3 cat,float px,vec3 b,float n){return b;}') {
    this.env = env; this.J = new Map(); this.antre = []; this.minta = 0; this.fr = new THREE.Frustum(); this.M = new THREE.Matrix4(); this.b = new THREE.Sphere(); this.kelip = new Kelip(env);
    const vp = `attribute vec4 aD,aW,iG,iH;varying vec4 vD;varying vec3 vL;varying vec4 vG;
      void gerak(inout vec3 P,inout vec3 N){float k=aW.x;if(k<.5)return;vec3 c=aW.yzw;float s=P.x<0.?-1.:1.,a;int m;if(k<2.5||k>3.5&&k<4.5)c.x*=s;
        if(k<1.5){a=iG.x*(aW.y>.01?s:1.);m=2;}else if(k<2.5){a=iG.x;m=1;}else if(k<3.5){a=iG.x*4.3;m=0;}else if(k<4.5){a=(iG.y-1.)*1.5*s;m=2;}else if(k<5.5){a=(iG.y-1.)*1.75;m=0;}
        else if(k<6.5){a=-iG.z*.62;m=0;P.z-=iG.z*.26;P.y-=iG.z*.05;}else if(k<7.5){a=-iH.x*.36*s;m=0;}else if(k<8.5){a=iH.y*.42;m=0;}else{a=-iH.z*.42;m=1;}
        float o=cos(a),i=sin(a);vec3 q=P-c,n=N;if(m==0){P.yz=c.yz+vec2(q.y*o-q.z*i,q.y*i+q.z*o);N.yz=vec2(n.y*o-n.z*i,n.y*i+n.z*o);}else if(m==1){P.xz=c.xz+vec2(q.x*o+q.z*i,q.z*o-q.x*i);N.xz=vec2(n.x*o+n.z*i,n.z*o-n.x*i);}else{P.xy=c.xy+vec2(q.x*o-q.y*i,q.x*i+q.y*o);N.xy=vec2(n.x*o-n.y*i,n.x*i+n.y*o);}
        if(k>3.5&&k<5.5)P=mix(P,c,smoothstep(.10,.02,iG.y));}`, vt = 'transformed=pP;vD=aD;vL=position;vG=vec4(iG.w,iH.w,fract(dot(instanceColor,vec3(3.7,5.1,7.3))),0.);';
    this.mat = std({ roughness: .3, metalness: 0 }, { key: 'armada', vp, vn: 'vec3 pP=position,pN=normal;gerak(pP,pN);objectNormal=pN;', vt, fp: GLSL + ALAT_FP + pola + rel + WARNA_FP, fc: `{int k=int(vD.x+.5),ty=int(vD.z+.5);vec3 L=vL,cat=diffuseColor.rgb;float px=length(fwidth(vL))*.7+1e-4;diffuseColor.rgb=warna(k,ty,L,cat,px)*vD.y/255.;if(vG.y>.01){float q=texture2D(uNoise,L.zy*.09+L.x*.05).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.019,.018),smoothstep(.72-vG.y*.5,.9-vG.y*.4,q)*min(1.,vG.y*1.5));}}`,
      fr: `{int k=int(vD.x+.5);if(k==4)gKc=1.;if(gKc>.01){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.05,.068),gKc);metalnessFactor=mix(metalnessFactor,.62,gKc);roughnessFactor=mix(roughnessFactor,.07,gKc);}
        else if(k==2){metalnessFactor=.92;roughnessFactor=.27;}else if(k==0||k==1||k==12){roughnessFactor=mix(.27,.14,uWet);metalnessFactor=.06;}else if(k==3||k==10){roughnessFactor=.78;}else if(k==9){roughnessFactor=.42;}else if(k==11){roughnessFactor=mix(.72,.3,uWet);}else if(k==13){roughnessFactor=mix(.44,.2,uWet);}else if(k>13){roughnessFactor=mix(.62,.3,uWet);}if(gLg>0.){metalnessFactor=mix(metalnessFactor,.9,gLg);roughnessFactor=mix(roughnessFactor,.27,gLg);}}`,
      fe: `{int k=int(vD.x+.5);float on=max(uNight,.4*uWet);if(k==5)totalEmissiveRadiance+=vec3(1.,.93,.80)*(.25+vG.x*(2.+uNight*14.));else if(k==6)totalEmissiveRadiance+=vec3(1.,.03,.02)*(.3+on*7.);else if(k==7)totalEmissiveRadiance+=vec3(.03,1.,.22)*(.3+on*6.);else if(k==8)totalEmissiveRadiance+=vec3(1.,.95,.9)*(.2+on*5.);
        if(gKc>.01){float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);totalEmissiveRadiance+=mix(uZen,uHor,.32)*(.045+.22*pow(1.-nv,3.))*gKc;}totalEmissiveRadiance+=vec3(1.,.83,.58)*gNy*uNight;}` });
    this.dep = depthOf({ key: 'armada', vp, vt: 'vec3 pP=position,pN=normal;gerak(pP,pN);transformed=pP;' });
    // cakram kabur baling-baling yang berputar cepat
    const g = new THREE.PlaneGeometry(2, 2), n = 40; this.ck = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2, vertexShader: UNI + 'attribute vec2 iK;varying vec2 q,k;varying vec3 w,n;void main(){q=position.xy;k=iK;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: UNI + FOG + 'varying vec2 q,k;varying vec3 w,n;void main(){float r=length(q);if(r>1.)discard;float a=atan(q.y,q.x),v=abs(dot(normalize(cameraPosition-w),normalize(n)));float b=.10+.07*sin(a*k.y+uTime*7.)+.05*sin(a*2.+uTime*23.);b*=smoothstep(.06,.2,r)*(1.-smoothstep(.985,1.,r));float t=smoothstep(.90,.915,r)*(1.-smoothstep(.975,.985,r));vec3 c=mix(vec3(.03),vec3(.55,.45,.12),t*.8)*(uSunCol*max(uSunDir.y,.05)*.25+uHor*.5);c+=uSunCol*pow(max(1.-abs(sin(a+.6)),0.),40.)*.10*uSunVis*max(uSunDir.y,0.);float al=clamp(b*(1.+1.6*(1.-v))+t*.10,0.,.6)*k.x;gl_FragColor=vec4(applyFog(c,w),al);}' }), n); this.ck.geometry.setAttribute('iK', this.iK = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); this.iK.setUsage(THREE.DynamicDrawUsage); this.ck.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.ck.frustumCulled = false; this.ck.renderOrder = 7; this.ck.count = 0; env.scene.add(this.ck);
  }
  /** daftarkan satu bentuk: buat(ringan) mengembalikan geometri; n = jumlah terbanyak; jauh = jarak mulai memakai bentuk ringan. Bentuknya dirakit belakangan, satu per frame */
  daftar(nama, buat, n, jauh = 420, r = 22) { this.J.set(nama, { nama, buat, n, jauh, r, a: null, b: null }); this.antre.push([nama, 'b']); }
  /** jumlah bentuk ringan yang belum dirakit; bentuk rinci menyusul setelah semuanya ada */
  rakit() {
    const q = this.antre.shift(); if (!q) return; const j = this.J.get(q[0]); if (q[1] === 'b' && !j.a) this.antre.push([q[0], 'a']); if (j[q[1]]) return; const dekat = q[1] === 'a', g = j.buat(dekat ? 0 : 1), n = j.n, m = new THREE.InstancedMesh(g, this.mat, n); g.computeBoundingSphere(); j.r = Math.max(j.a || j.b ? j.r : 0, g.boundingSphere.radius + 1); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); for (const k of ['iG', 'iH']) { g.setAttribute(k, m[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); m[k].setUsage(THREE.DynamicDrawUsage); }
    m.customDepthMaterial = this.dep; m.frustumCulled = false; m.castShadow = dekat; m.receiveShadow = true; m.count = 0; m.visible = false; this.env.scene.add(m); j[q[1]] = m;
  }
  mulai(cam) { this.kam = cam.position; this.M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.M); for (const j of this.J.values()) { if (j.a) j.a.count = 0; if (j.b) j.b.count = 0; } this.ck.count = 0; this.kelip.n = 0; Kelip.pik.value = Math.tan(cam.fov * PI / 360) / this.env.H; }
  /** taruh satu benda: M matriks, w warna [r, g, b], g = [sudut baling, roda 0..1, flap 0..1, lampu depan], h = [aileron, elevator, kemudi, hangus]; mengembalikan jarak ke kamera, atau -1 bila di luar pandangan */
  taruh(nama, M, w, g, h) {
    const j = this.J.get(nama), e = M.elements; this.b.center.set(e[12], e[13], e[14]); this.b.radius = j.r; const d = this.b.center.distanceTo(this.kam); if (d > 700 && !this.fr.intersectsSphere(this.b)) return -1; const dekat = d - j.r < j.jauh, m = (dekat ? j.a : j.b) || j.a || j.b; if (dekat && !j.a || !j.b) this.minta = 1; if (!m) return d; const i = m.count; if (i >= j.n) return -1; m.count = i + 1; m.instanceMatrix.array.set(e, i * 16); m.instanceColor.array.set(w, i * 3); m.iG.array.set(g, i * 4); m.iH.array.set(h, i * 4); return d;
  }
  /** sembunyikan semuanya, misalnya saat pemain di luar angkasa */
  kosong(cam) { this.mulai(cam); this.selesai(); }
  /** cakram kabur; q = matriks dunia bidangnya, k = pekat, nb = jumlah bilah */
  cakram(q, k, nb) { const i = this.ck.count; if (i >= 40 || k < .02) return; this.ck.count = i + 1; this.ck.instanceMatrix.array.set(q.elements, i * 16); this.iK.array.set([k, nb], i * 2); }
  selesai() { if (this.antre.length && (this.minta || this.muat)) { this.minta = 0; this.rakit(); } for (const j of this.J.values()) for (const m of [j.a, j.b]) { if (!m) continue; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = m.iG.needsUpdate = m.iH.needsUpdate = true; } this.ck.visible = this.ck.count > 0; if (this.ck.count) this.ck.instanceMatrix.needsUpdate = this.iK.needsUpdate = true; this.kelip.kirim(); }
}

/** titik cahaya yang tetap terlihat dari jauh: lampu sayap, suar, lampu landasan, lampu dermaga */
export class Kelip {
  constructor(env, n = 420) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.N = n; this.n = 0; const A = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.p = A('iP'); this.c = A('iC'); this.a = A('iA'); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, uPik: Kelip.pik }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: `attribute vec4 iP,iC,iA;uniform float uPik;varying vec2 q;varying vec3 c,w;
      void main(){q=position.xy;vec3 v=cameraPosition-iP.xyz;float L=length(v);v/=L;float s0=iP.w*5.,s=max(s0,L*uPik*2.6),t=pow(s0/s,.85);float d=iA.w>0.?pow(max(dot(v,iA.xyz),0.),iA.w):1.;c=iC.rgb*t*d*iC.w;w=iP.xyz;vec4 p=viewMatrix*vec4(iP.xyz+v*min(iP.w*1.5,L*.3),1.);p.xy+=position.xy*s;gl_Position=max(c.r,max(c.g,c.b))<.002?vec4(2.,2.,2.,1.):projectionMatrix*p;}`,
      fragmentShader: UNI + NOISE + FOG + 'varying vec2 q;varying vec3 c,w;void main(){float r=dot(q,q);if(r>1.)discard;float a=pow(1.-r,2.);vec3 f=max(applyFog(vec3(1.),w)-applyFog(vec3(0.),w),0.);gl_FragColor=vec4(c*f*(a*a*.30+smoothstep(.10,.0,r)*1.5),0.);}' })); this.m.frustumCulled = false; this.m.renderOrder = 19; env.scene.add(this.m);
  }
  /** x, y, z, jari-jari, warna, kuat; arah [x, y, z] dan sempit = lampu yang hanya terlihat dari depan */
  tambah(x, y, z, r, w, k = 1, a = null, sempit = 0) { const i = this.n; if (i >= this.N || k <= .01) return; this.n = i + 1; const o = i * 4, p = this.p.array, c = this.c.array, d = this.a.array; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = r; c[o] = w[0]; c[o + 1] = w[1]; c[o + 2] = w[2]; c[o + 3] = k; d[o] = a ? a[0] : 0; d[o + 1] = a ? a[1] : 0; d[o + 2] = a ? a[2] : 0; d[o + 3] = a ? sempit : 0; }
  kirim() { this.m.geometry.instanceCount = this.n; this.m.visible = this.n > 0; if (this.n) for (const a of [this.p, this.c, this.a]) a.needsUpdate = true; }
}
/** setengah lebar satu titik layar pada jarak 1 m; diisi env saat ukuran layar berubah */
Kelip.pik = { value: .0008 };
