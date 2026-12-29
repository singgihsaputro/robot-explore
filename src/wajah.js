// Kepala manusia jarak dekat: tulang wajah, kelopak, bibir, telinga, dan rambut per helai.
import * as THREE from '../vendor/three.module.min.js';
const V3 = THREE.Vector3, PI = Math.PI, abs = Math.abs, ex = Math.exp, sat = (x) => Math.max(0, Math.min(1, x)), mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const acak = (i, s = 1) => { const x = Math.sin(i * 127.1 * s + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const pet = (T) => (x) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i], P = i > 1 ? T[i - 2] : T[i - 1], Q = i < T.length - 1 ? T[i + 1] : T[i], h = b - a, t = (x - a) / h, m0 = i > 1 ? (q - P[1]) / (b - P[0]) : 0, m1 = i < T.length - 1 ? (Q[1] - p) / (Q[0] - a) : (q - p) / h; return (1 + 2 * t) * (1 - t) ** 2 * p + t * (1 - t) ** 2 * h * m0 + t * t * (3 - 2 * t) * q + t * t * (t - 1) * h * m1; } return T[T.length - 1][1]; };
const gs = (x, y, X, Y, a, b) => ex(-(((x - X) / a) ** 2) - (((y - Y) / b) ** 2));
// siluet kepala: lebar, depan, belakang menurut tinggi
const LB = { p: pet([[1.447, .022], [1.455, .036], [1.468, .0475], [1.482, .0555], [1.497, .0612], [1.515, .0648], [1.54, .0695], [1.56, .0722], [1.585, .0742], [1.61, .0755], [1.635, .073], [1.655, .0655], [1.672, .0505], [1.683, .029], [1.688, .004]]), w: pet([[1.447, .013], [1.455, .0225], [1.468, .0310], [1.482, .0402], [1.497, .0490], [1.515, .0568], [1.54, .0665], [1.56, .0692], [1.585, .0715], [1.61, .0728], [1.635, .0705], [1.655, .063], [1.672, .049], [1.683, .028], [1.688, .004]]) };
const DP = pet([[1.447, .070], [1.452, .088], [1.460, .0955], [1.470, .0958], [1.482, .0918], [1.495, .0935], [1.512, .0950], [1.53, .0945], [1.55, .0925], [1.57, .0925], [1.585, .0975], [1.605, .0985], [1.625, .0945], [1.645, .0845], [1.665, .0635], [1.68, .034], [1.688, .004]]), BL = pet([[1.447, .030], [1.47, .052], [1.50, .070], [1.54, .090], [1.58, .1015], [1.61, .1025], [1.64, .092], [1.665, .068], [1.68, .038], [1.688, .004]]);
const MX = .0305, MY = 1.5665, MZ = .0715, MR = .0165; // pusat bola mata
/** tepi kelopak: az ke arah luar, e 1 atas / -1 bawah */
const kelopak = (az, e, f) => { const q = az / (f ? 1.05 : .99), c = .055 * q, k = abs(q) >= 1 ? 0 : 1; return e > 0 ? c + k * (f ? .365 : .262) * sat(1 - abs(q + .10 * (1 - q * q)) ** 2.3) ** .82 : c - k * (f ? .285 : .238) * sat(1 - abs(q - .12 * (1 - q * q)) ** 2.1) ** .9; };
const smax = (a, b, k) => { const h = sat(.5 + .5 * (a - b) / k); return mix(b, a, h) + k * h * (1 - h); };
export function muka(a, y, f) {
  const w = (f ? LB.w : LB.p)(y), s = Math.sin(a), c = Math.cos(a), p = c > 0 ? 2 / 2.3 : 2 / 2.05, x = Math.sign(s) * abs(s) ** p * w, X = abs(x); let z = (c > 0 ? DP(y) : -BL(y)) * abs(c) ** p; if (c <= 0) return [x, y, z];
  const F = ss(0, .35, c), nz = pet([[1.514, 0], [1.518, .003], [1.5225, .0105], [1.527, f ? .0138 : .0180], [1.5325, f ? .0150 : .0198], [1.539, f ? .0122 : .0172], [1.55, f ? .0072 : .0118], [1.562, f ? .0040 : .0072], [1.574, .0045], [1.586, .0008], [1.594, 0]])(y), nw = pet([[1.514, .010], [1.527, f ? .0078 : .0086], [1.536, f ? .0066 : .0074], [1.552, .0056], [1.57, .0062], [1.594, .010]])(y); let d = nz * ex(-((X / nw) ** 2.3));
  d += (f ? .0060 : .0088) * gs(X, y, f ? .0108 : .0128, 1.5258, .0054, .0046); // cuping hidung
  d -= (f ? .0072 : .0092) * gs(X, y, MX + .001, MY + .0025, .0165, .0082) + (f ? .0022 : .0035) * gs(X, y, .0165, 1.566, .005, .008); // rongga mata
  d += (f ? .0006 : .0038) * gs(X, y, .029, 1.5835, .019, .0052) + (f ? .0006 : .0016) * gs(X, y, 0, 1.586, .012, .006); // tulang alis
  d += (f ? .0042 : .0044) * gs(X, y, .046, 1.5435, .013, .0105) - (f ? .0004 : .0024) * gs(X, y, .044, 1.512, .012, .013); // pipi
  d -= (f ? .0005 : .0013) * gs(X, y, .0225 + (1.525 - y) * .35, 1.512, .0035, .013); // lipatan senyum
  const m = 1.4990 + .0022 * (X / .024) ** 2, lx = sat(1 - (X / (f ? .0212 : .0230)) ** 2.4), u = y - m, H1 = (f ? .0084 : .0070) * (1 - .22 * ex(-((X / .0032) ** 2))), H2 = f ? .0100 : .0086; // bibir
  if (u >= 0) d += (f ? .0058 : .0046) * lx * Math.sin(PI * sat(u / (H1 * 1.18)) ** .75); else d += (f ? .0066 : .0054) * lx * Math.sin(PI * sat(-u / (H2 * 1.15)) ** .7); d -= .0026 * sat(1 - (X / .0245) ** 4) * ex(-((u / .0013) ** 2)); d -= .0022 * gs(X, y, .0243, 1.5010, .0032, .0032);
  d -= .0014 * gs(X, y, 0, 1.5125, .0030, .0050) - .0007 * gs(X, y, .0052, 1.5125, .0022, .0055); d -= .0036 * gs(X, y, 0, 1.4835, .017, .0042); d += (f ? .0026 : .0044) * gs(X, y, f ? 0 : .007, 1.4655, f ? .011 : .0105, .0075); if (!f) d -= .0010 * gs(X, y, 0, 1.465, .0025, .006);
  const e = ss(.055, .035, X); z += d * F; const dx = X - MX, dy = y - MY, RL = MR + .0010, r2 = dx * dx + dy * dy; if (r2 < (RL * .985) ** 2) { const h = Math.sqrt(RL * RL - r2), az = Math.atan2(dx, h), el = Math.asin(dy / RL), zs = MZ + h; z = el < kelopak(az, 1, f) + .12 && el > kelopak(az, -1, f) - .12 && abs(az) < 1.04 ? zs - .0065 : smax(z, zs, .0022); }
  return [x + Math.sign(x) * d * .18 * (1 - e), y, z];
}
/** kisi permukaan bebas; f(u,v) titik [x, y, z, kedip], tutup = keliling u menyambung, bk = balik arah. kedip: sudut geser kelopak saat mata tertutup, disimpan sebagai pecahan nomor bahan */
export function kisi(m, tag, nu, nv, f, tutup = 0, bk = 0) {
  const o = m.p.length / 3, W = tutup ? nu : nu + 1, P = [], a = new V3(), b = new V3(), n = new V3(); for (let j = 0; j <= nv; j++) for (let i = 0; i < W; i++) P.push(f(i / nu, j / nv)); const G = (i, j) => P[Math.max(0, Math.min(nv, j)) * W + (tutup ? (i + W) % W : Math.max(0, Math.min(W - 1, i)))], N = (i, j) => { const A = G(i - 1, j), B = G(i + 1, j), C = G(i, j - 1), D = G(i, j + 1); a.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]); b.set(D[0] - C[0], D[1] - C[1], D[2] - C[2]); n.crossVectors(a, b); if (n.lengthSq() < 1e-22) return null; n.normalize(); if (bk) n.negate(); return [n.x, n.y, n.z]; };
  for (let j = 0; j <= nv; j++) for (let i = 0; i < W; i++) { const g = G(i, j); m.p.push(g[0], g[1], g[2]); m.n.push(...(N(i, j) || N(i, j + 1) || N(i, j - 1) || [0, 1, 0])); m.d.push(tag[0], tag[1] + (g[3] || 0) * .5); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = o + j * W + i, B = o + j * W + (tutup ? (i + 1) % W : i + 1), C = A + W, D = B + W; bk ? m.i.push(A, C, B, B, C, D) : m.i.push(A, B, C, B, D, C); } return m;
}
/** helai rambut pipih meruncing mengikuti kurva; n = arah permukaan kulit kepala */
function helai(m, k, P, n, w, t, sg = 7, uj = .12, NN = 6, b = 0) {
  const c = new THREE.CatmullRomCurve3(P.map((p) => p.isVector3 ? p : new V3(...p)), false, 'centripetal'), nn = n.clone(), o = new V3(), T = new V3(), s = new V3(), q = new V3(), F = []; for (let i = 0; i <= sg; i++) { const u = i / sg; c.getPoint(u, o); c.getTangent(u, T); s.crossVectors(T, nn).normalize(); q.crossVectors(s, T).normalize(); nn.copy(q); const g = (u < .18 ? mix(.62, 1, u / .18) : 1) * mix(1, uj, ss(.45, 1, u)); F.push([o.clone(), s.clone(), q.clone(), w * g, t * mix(1, .4, u)]); }
  return kisi(m, [b, k], NN, sg, (u, v) => { const [O, S, Q, a, h] = F[Math.round(v * sg)], r = u * 2 * PI, C = Math.cos(r) * a, D = Math.sin(r) * h; return [O.x + S.x * C + Q.x * D, O.y + S.y * C + Q.y * D, O.z + S.z * C + Q.z * D]; }, 1, 1);
}
// tempurung untuk akar rambut: th 0 di puncak, ph 0 ke depan
const KP = new V3(0, 1.607, -.002); function kulit(th, ph, o = 0) { const n = new V3(Math.sin(th) * Math.sin(ph) / .0765, Math.cos(th) / .0815, Math.sin(th) * Math.cos(ph) / (Math.cos(ph) > 0 ? .0985 : .1015)), p = new V3(Math.sin(th) * Math.sin(ph) * .0765, Math.cos(th) * .0815, Math.sin(th) * Math.cos(ph) * (Math.cos(ph) > 0 ? .0985 : .1015)).add(KP); n.normalize(); return [p.addScaledVector(n, o), n]; }
/** garis rambut: tinggi batas kulit kepala menurut sudut 0 depan .. PI belakang (sama dengan GARIS_GL) */
export const garis = (a, f) => { const d = mix(f ? 1.639 : 1.6395, f ? 1.627 : 1.6345, ss(0, .75, a)); let y = mix(d, 1.590, ss(.72, 1.12, a)); y = mix(y, 1.548, ss(1.12, 1.30, a)); y = mix(y, 1.586, ss(1.46, 1.60, a)); return mix(mix(y, 1.505, ss(1.80, 2.25, a)), 1.482, ss(2.25, 3.0, a)); };
/** tutup kelopak, lirikan (meter), dan napas untuk vertex. vKd: tutup 0..1, lirik x y */
export const HIDUP_VP = `flat varying vec3 vKd;
void kelopak(inout vec3 P,float m,float k){float d=(fract(m+.5)-.5)*2.;if(abs(d)<.003||k<.002||m>.5&&m<13.5||m>14.5)return;vec3 c=vec3(sign(P.x)*${MX},${MY},${MZ}),e=P-c;float r=length(e),z=atan(e.x,e.z),l=asin(clamp(e.y/r,-1.,1.))-d*k;r+=.0007*k*step(0.,d);P=c+r*vec3(sin(z)*cos(l),sin(l),cos(z)*cos(l));}
uniform vec4 uMj,uMk,uMl;
/** bentuk wajah pilihan pemain, tiap angka -1..1. uMj: lebar, rahang, dagu, pipi; uMk: mata, sudut mata, lebar hidung, mancung; uMl: bibir, alis, janggut yang digambar, 1 = aktif */
vec3 wajahP(vec3 P){float y=P.y,X=abs(P.x),h=smoothstep(1.440,1.475,y),F=smoothstep(.0,.05,P.z)*h,sx=(P.x<0.?-1.:1.)*smoothstep(0.,.014,X);
  float ex=X-${MX},ey=y-${MY},wm=exp(-pow(ex/.024,2.)-pow(ey/.017,2.))*smoothstep(.040,.060,P.z);
  float nz=exp(-pow(X/.021,2.)-pow((y-1.5265)/.0125,2.))*smoothstep(.086,.099,P.z),bt=exp(-pow(X/.0105,2.))*smoothstep(1.513,1.527,y)*smoothstep(1.582,1.545,y)*smoothstep(.086,.095,P.z),lp=exp(-pow(X/.026,2.)-pow((y-1.499)/.0125,2.))*smoothstep(.075,.088,P.z);
  vec3 Q=P;Q.x*=1.+uMj.x*.080*h+uMj.y*.150*h*exp(-pow((y-1.481)/.030,2.))*smoothstep(-.09,.02,P.z);
  float pp=exp(-pow((X-.047)/.024,2.)-pow((y-1.527)/.024,2.))*F;Q.x+=sx*uMj.w*.0050*pp;Q.z+=uMj.w*.0042*pp;
  Q.y-=uMj.z*.0105*smoothstep(1.535,1.468,y)*F;
  float mb=max(uMk.x,0.)*.19*wm;Q.x+=sx*ex*mb*.7;Q.y+=ey*mb+uMk.y*.0044*(ex/.016)*wm;
  Q.x*=1.+uMk.z*.42*nz;Q.z+=uMk.w*.0052*bt;Q.y+=(y-1.499)*uMl.x*.34*lp;Q.z+=uMl.x*.0020*lp;return Q;}
void wajah(inout vec3 P,inout vec3 N){if(uMl.w<.5||P.y<1.440)return;vec3 a=normalize(abs(N.y)<.9?cross(N,vec3(0.,1.,0.)):cross(N,vec3(1.,0.,0.))),b=cross(N,a),q=wajahP(P);N=normalize(cross(wajahP(P+a*.0012)-q,wajahP(P+b*.0012)-q));P=q;}
void dada(inout vec3 P,vec3 N,float n){float k=exp(-pow((P.y-1.27)/.105,2.))*smoothstep(.205,.150,abs(P.x));P+=N*n*k*(P.z>0.?1.:.45);P.y+=n*.32*smoothstep(1.16,1.40,P.y);}
`;
/** warna rambut pilihan: uRb rgb, w 1 = dipakai */
export const GARIS_GL = `flat varying vec3 vKd;uniform vec4 uRb,uMl;vec3 warnaRb(vec3 c){return uRb.w>.5?uRb.rgb*(c.r+c.g+c.b)/.065:c;}
float garisR(float a,float f){float y=mix(mix(mix(1.6395,1.639,f),mix(1.6345,1.627,f),smoothstep(0.,.75,a)),1.590,smoothstep(.72,1.12,a));y=mix(y,1.548,smoothstep(1.12,1.30,a));y=mix(y,1.586,smoothstep(1.46,1.60,a));return mix(mix(y,1.505,smoothstep(1.80,2.25,a)),1.482,smoothstep(2.25,3.,a));}
vec3 kulitW(vec3 c,vec3 P,vec3 N,float f,float n,float n2,vec3 no,out float ro,out vec2 hn){float X=abs(P.x),y=P.y,F=step(.03,P.z);ro=.46;hn=(vec2(texture2D(uNoise,P.xy*21.+P.z*9.).r,texture2D(uNoise,P.xy*21.+P.z*9.+.31).g)-.5)*.34;
#define GS(a,b,r,s) exp(-pow((X-(a))/(r),2.)-pow((y-(b))/(s),2.))
  c*=1.08+.15*n;c=mix(c,c*vec3(1.13,.86,.80),F*(.62*GS(.043,1.536,.017,.014)+.55*GS(0.,1.531,.010,.010)+.35*GS(0.,1.465,.014,.010)));c=mix(c,c*vec3(1.05,1.02,.90),F*.5*smoothstep(1.595,1.625,y));
  c*=1.-F*(.30*GS(.0305,1.5745,.020,.0050)+.20*GS(.0300,1.5545,.017,.0045)+.30*GS(.0165,1.5665,.0045,.0060)+.18*GS(.0205,1.5225,.0035,.0060)+.24*GS(0.,1.4845,.015,.0032));
  c*=1.+F*mix(.10,.26,f)*GS(0.,1.5105,.019,.0050);c*=1.+F*f*.10*GS(.03,1.575,.022,.012);
  float lub=F*smoothstep(-.25,-.75,N.y)*exp(-pow((X-.0068)/.0030,2.)-pow((y-1.5205)/.0034,2.));c=mix(c,c*vec3(.16,.09,.08),clamp(lub*1.25,0.,1.));
  float m=1.4990+.0022*pow(X/.024,2.),lx=clamp(1.-pow(X/mix(.0230,.0212,f),2.4),0.,1.),u=y-m,h=u>0.?mix(.0070,.0084,f)*(1.-.22*exp(-pow(X/.0032,2.)))*pow(lx,.75):mix(.0086,.0100,f)*pow(lx,.6),b=F*step(.05,P.z)*smoothstep(1.06,.86,abs(u)/max(h,1e-4))*step(.001,lx);
  vec3 bb=mix(c*vec3(1.10,.72,.68),mix(c,vec3(.62,.15,.14),.62),f);bb*=.86+.28*texture2D(uNoise,vec2(P.x*26.,y*3.)).r;bb*=u>0.?.95:1.08;c=mix(c,bb,b*mix(.80,.96,f));ro=mix(ro,mix(.38,.22,f),b);c*=1.-.72*F*exp(-pow(u/.0011,2.))*smoothstep(.0250,.0222,X)*step(.05,P.z);
  float t=(X-.0125)/mix(.0415,.0400,f),ty=mix(1.5822,1.5836,f)+.0066*sin(clamp(t,0.,1.)*2.35)-.0035*t,tb=mix(.0046,.0031,f)*(1.+uMl.y*.55)*pow(clamp(1.02-t,0.,1.),.62)*smoothstep(-.06,.12,t),q=(y-ty)/max(tb,1e-4),hh=texture2D(uNoise,vec2(X*13.+y*17.,y*34.-X*24.)).r;float al=F*step(-.05,t)*step(t,1.02)*smoothstep(1.25,.45,abs(q)+(.62-hh)*1.1);c=mix(c,uRb.w>.5?mix(vec3(.020,.014,.011),uRb.rgb*.55,.75):vec3(.020,.014,.011),clamp(al,0.,1.)*.90);ro=mix(ro,.6,al);
  float a=atan(X,P.z),g=garisR(a,f),st=texture2D(uNoise,vec2(a*9.,y*30.)).r,s2=texture2D(uNoise,vec2(a*31.,y*70.)).g,rb=smoothstep(-.10,1.,(y-g)/mix(.030,.010,f)+(st-.5)*.55+(s2-.5)*.35);c=mix(c,warnaRb(vec3(.020,.015,.013))*(.7+.6*s2),clamp(rb,0.,1.)*.93);ro=mix(ro,.62,rb);
  float jg=(1.-f)*(1.-b)*smoothstep(1.522,1.500,y)*smoothstep(1.435,1.455,y)*smoothstep(-.02,.03,P.z)+(1.-f)*(1.-b)*.8*F*GS(.008,1.5125,.016,.0045);c=mix(c,c*vec3(.74,.75,.80)*(.80+.40*s2),clamp(jg,0.,1.)*.42);if(uMl.z>.01)c=mix(c,warnaRb(vec3(.024,.018,.015))*(.7+.6*s2),clamp(jg*1.25*uMl.z*(.55+.75*st),0.,.92));return c;}
vec3 mataW(vec3 P,vec3 k,out float ro){vec2 e0=vec2(abs(P.x)-.0305,P.y-1.5668),e=e0-vec2(sign(P.x)*vKd.y,vKd.z);float r=length(e),a=atan(e.y,e.x);ro=.06;vec3 w=mix(vec3(.80,.78,.75),vec3(.66,.42,.36),smoothstep(.009,.0155,length(e0))*.55);float sr=.5+.5*sin(a*37.+sin(a*11.)*2.);vec3 ir=mix(vec3(.070,.030,.012),vec3(.21,.098,.036),smoothstep(.0024,.0050,r)*(.45+.55*sr))*(1.25-.9*smoothstep(-.004,.006,e.y));ir=mix(ir,vec3(.010,.006,.004),smoothstep(.0050,.0060,r));vec3 c=mix(ir,w,smoothstep(.0058,.0063,r));c=mix(vec3(.004),c,smoothstep(.0023,.0027,r));c*=mix(.42,1.,smoothstep(.0068,.0022,e0.y+vKd.x*.012));vec2 g=e0*vec2(sign(P.x),1.)-vec2(-.0017,.0022);return c+vec3(1.6)*smoothstep(.00115,.0007,length(g))+vec3(.35)*smoothstep(.0008,.0004,length(g-vec2(.0036,-.0044)));}
`;
/** gaya kepala yang menutup rambut dan leher dengan kain */
export const HIJAB = { kerudung: 1, pashmina: 1, syari: 1 };
/** pita lebar mengikuti kurva; n = arah luar di tiap titik, w = setengah lebar di awal dan akhir */
function pita(m, k, P, luar, w0, w1, nu, nv, lipat = 0) { const c = new THREE.CatmullRomCurve3(P.map((p) => new V3(...p)), false, 'centripetal'), F = []; for (let i = 0; i <= nv; i++) { const u = i / nv, o = c.getPoint(u), T = c.getTangent(u), n = luar(o, u).normalize(), s = new V3().crossVectors(T, n).normalize(); n.crossVectors(s, T).normalize(); F.push([o, s, n, mix(w0, w1, u)]); } return kisi(m, [0, k], nu, nv, (u, v) => { const [o, s, n, w] = F[Math.round(v * nv)], q = u * 2 - 1, h = lipat * (Math.sin(q * 9 + v * 5) + .5 * Math.sin(q * 17 - v * 7)) - .010 * q * q; return [o.x + s.x * q * w + n.x * h, o.y + s.y * q * w + n.y * h, o.z + s.z * q * w + n.z * h]; }, 0, 0); }
/** m Mold, f perempuan, R gaya rambut, T pembuat tabung */
export function kepala(m, f, R) {
  const Y = [0, 1]; for (let y = 1.447; y < 1.460; y += .0032) Y.push(y); for (let y = 1.4605; y < 1.600; y += .00205) Y.push(y); for (let y = 1.602; y < 1.67; y += .006) Y.push(y); Y.push(1.673, 1.679, 1.684, 1.687, 1.688); const nv = Y.length - 1;
  kisi(m, [0, 0], 100, nv, (u, v) => { const t = (u - .5) * 2 * PI, j = Math.round(v * nv), q = muka(t - .62 * Math.sin(t), j < 2 ? 1.447 : Y[j], f); if (j < 2) { const k = [.2, .66][j]; return [q[0] * k, 1.447 + [.010, .0036][j], mix(.012, q[2], k)]; } return q; }, 1); // dua lapis pertama menutup bawah dagu
  // mata: bola, kelopak berbentuk almond, bulu mata
  const bu = f ? 1.05 : .99; for (const s of [1, -1]) {
    const B = (az, el, r, kd = 0) => [s * MX + Math.sin(az) * Math.cos(el) * r, MY + Math.sin(el) * r, MZ + Math.cos(az) * Math.cos(el) * r, kd], tp = (az, e) => kelopak(az * s, e, f), buka = (az) => tp(az, 1) - tp(az, -1);
    kisi(m, [0, 13], 26, 18, (u, v) => B((u - .5) * 2.7, (v - .5) * 2.1, MR - .0040 * ss(1.0, 1.25, abs((u - .5) * 2.7)) + .0011 * ex(-(((u - .5) * 2.7 / .34) ** 2) - (((v - .5) * 2.1 / .34) ** 2))));
    for (const e of [1, -1]) kisi(m, [0, 0], 44, 10, (u, v) => { const az = (u - .5) * 2.62, t = tp(az, e), k = v < .13 ? 0 : (v - .125) / .875, r = v < .05 ? MR - .0002 : MR + mix(.0009, .0013, ss(0, .3, k)) - .0012 * ss(.74, 1, k) - .0012 * ss(1.14, 1.31, abs(az)); return B(az, t + e * k * .47, r, (1 - k) * (e > 0 ? buka(az) * .90 + .006 : buka(az) * -.12)); }, 0, e < 0);
    kisi(m, [0, 14], 34, 3, (u, v) => { const q = mix(-.97, f ? 1.12 : .99, u), az = q * s * bu, t = tp(Math.min(1, abs(q)) * Math.sign(q) * s * bu, 1), L = (f ? mix(.0016, .0048, ss(-.6, 1, q)) : .0014) * (1 - sat((2 * u - 1) ** 8) * .8); const n = (v - .15) * L * (f ? 26 : 24) * (f ? 1 : .8); return B(az + v * v * L * 9 * s * ss(0, 1, q), t + n, MR + .0014 + v * L, buka(Math.min(1, abs(q)) * Math.sign(q) * s * bu) * .90 + .006 + n * 1.7); }, 0, 0); kisi(m, [0, 14], 34, 3, (u, v) => { const q = mix(-.97, f ? 1.12 : .99, u), az = q * s * bu, t = tp(Math.min(1, abs(q)) * Math.sign(q) * s * bu, 1), L = (f ? mix(.0016, .0048, ss(-.6, 1, q)) : .0014) * (1 - sat((2 * u - 1) ** 8) * .8); const n = (v - .15) * L * (f ? 26 : 24) * (f ? 1 : .8); return B(az + v * v * L * 9 * s * ss(0, 1, q), t + n, MR + .0012 + v * L, buka(Math.min(1, abs(q)) * Math.sign(q) * s * bu) * .90 + .006 + n * 1.7); }, 0, 1);
    // telinga: daun, heliks, cekungan
    if (!HIJAB[R]) { const h = f ? .0262 : .0292, w = f ? .0160 : .0176, rl = pet([[0, .0015], [.22, .0010], [.40, .0052], [.55, .0085], [.68, .0068], [.80, .0112], [.92, .0118], [1, .0040]]); kisi(m, [0, 0], 30, 14, (u, v) => { const a = u * 2 * PI, r = 1 - v, sy = Math.sin(a), sx = Math.cos(a), W = w * (sy > 0 ? 1 : mix(1, .78, -sy)), y = sy * h * r, z = -sx * W * r - y * .16, lp = ss(-.5, -.9, sy) * r, dp = ss(.35, .95, sx * -1) * r; return [s * ((f ? .0675 : .0705) + mix(rl(r), .0052, Math.max(lp, dp * .8)) * (.42 + .72 * (sx * .5 + .5) ** .8) + .0020 * sy * r), 1.5535 + y, -.006 + z]; }, 1, s < 0); kisi(m, [0, 0], 30, 3, (u, v) => { const a = u * 2 * PI, r = 1 - v * .5, sy = Math.sin(a), sx = Math.cos(a), W = w * (sy > 0 ? 1 : mix(1, .78, -sy)), y = sy * h * r, z = -sx * W * r - y * .16; return [s * ((f ? .0675 : .0705) + .0042 * (.42 + .72 * (sx * .5 + .5) ** .8) - v * .012), 1.5535 + y, -.006 + z]; }, 1, s > 0); }
  }
  rambut(m, f, R);
}
function rambut(m, f, R) {
  const H = (a) => garis(abs(a), f);
  if (HIJAB[R]) {
    // ciput di dalam, kain kepala menempel di tepi wajah, lalu lilitan dada
    const O = new V3(0, 1.575, 0), bl = new V3(0, -.12, -1).normalize(), tepi = (t, k, o) => { const s = Math.sin(t), y = s > 0 ? 1.552 + .0785 * k * s : 1.552 + .1035 * s, a = Math.cos(t) * (s > 0 ? 1.02 : mix(1.02, .92, -s)) * k, q = muka(a, y, f), n = new V3(q[0] / .0055, (y - 1.56) / .0085, q[2] / .0095).normalize(); return new V3(...q).addScaledVector(n, o); };
    const hood = (d) => 1 / (abs(d.x / .0880) ** 2.4 + abs(d.y / (d.y > 0 ? .1205 : .1300)) ** 2.4 + abs(d.z / (d.z > 0 ? .1090 : .1190)) ** 2.4) ** (1 / 2.4);
    kisi(m, [0, 17], 46, 4, (u, v) => { const p = tepi(mix(.22, PI - .22, u), .925 + v * .12, .0012 + .0014 * Math.sin(v * PI)); return [p.x, p.y, p.z]; }, 0, 1);
    kisi(m, [0, 7], 84, 34, (u, v) => { const t = u * 2 * PI, p0 = tepi(t, 1, .0030), q = v < .06 ? 0 : (v - .06) / .94; if (v < .03) { const p = tepi(t, 1.015, -.0015); return [p.x, p.y, p.z]; } const d0 = p0.clone().sub(O), r0 = d0.length(); d0.divideScalar(r0); const w = Math.acos(Math.max(-1, Math.min(1, d0.dot(bl)))), e = q ** 1.15, d = d0.clone().multiplyScalar(Math.sin((1 - e) * w)).addScaledVector(bl, Math.sin(e * w)).divideScalar(Math.sin(w)), k = ss(0, .34, q), up = ss(-.5, .5, d.y), fl = (.0030 * Math.sin(t * 5 + q * 8 + Math.sin(t * 3)) + .0014 * Math.sin(t * 13 - q * 11)) * ss(.03, .3, q) * (1 - ss(.6, 1, q)); const r = mix(r0, hood(d), k) + .0034 * Math.sin(PI * sat(q / .13)) + fl * mix(1.0, .8, up); return [d.x * r, O.y + d.y * r, d.z * r]; }, 1, 1);
    kisi(m, [0, 7], 40, 6, (u, v) => { const t = u * 2 * PI, c = Math.cos(t), s = Math.sin(t), k = Math.cos(v * PI * .5); return [c * mix(.068, .0560, k), mix(1.4900, 1.434, v), s * (s > 0 ? mix(.080, .070, k) : mix(.096, .092, k)) - .004]; }, 1, 0); // kain di bawah rahang, menutup celah antara tudung dan lilitan
    if (R === 'pashmina') { // lilitan pendek di dada, lalu ujung panjang disampirkan lewat bahu kiri ke punggung
      kisi(m, [0, 7], 84, 26, (u, v) => { const t = u * 2 * PI, c = Math.cos(t), s = Math.sin(t), bk = ss(.93, .12, s), y0 = mix(1.4465, 1.540, bk), y = mix(y0, 1.265 + .06 * c ** 4 - .02 * c, v ** .9), dr = ss(.03, .3, v), lk = (.0078 * Math.sin(v * 15 + c * 3.5) + .0036 * Math.sin(c * 11 - v * 9)) * dr; return [c * ((f ? .180 : .208) * mix(mix(.30, .410 + .06 * ss(0, .08, v), bk), 1.12, ss(.08, .62, v)) + lk), y, s * (mix(mix(.058, .102, bk), .150, ss(0, .7, v)) + lk * 1.2) - .002]; }, 1, 0);
      pita(m, 7, [[-.098, 1.440, .010], [-.082, 1.418, .072], [-.020, 1.402, .112], [.052, 1.408, .108], [.112, 1.418, .058], [.136, 1.424, -.020], [.130, 1.385, -.100], [.114, 1.270, -.146], [.104, 1.130, -.152], [.098, .985, -.144]], (o, u) => new V3(o.x * mix(.7, .35, ss(.5, .8, u)), mix(.075, 0, ss(.55, .72, u)), o.z + .01), .036, .094, 22, 60, .0034); return;
    }
    const sy = R === 'syari' ? 1 : 0, bw = (f ? .192 : .222) + sy * .012, DX = pet([[0, .27], [.10, .50], [.21, .87], [.335, 1.09], [.51, 1.18], [.78, 1.20], [1, 1.21]]), DXb = pet([[0, .385], [.06, .435], [.16, .53], [.26, .79], [.37, 1.05], [.52, 1.17], [.78, 1.20], [1, 1.21]]), DZb = pet([[0, .1000], [.08, .1110], [.18, .1210], [.32, .134], [.55, .154], [.78, .168], [1, .170]]), DZ = pet([[0, .056], [.08, .090], [.20, .112], [.36, .134], [.55, .154], [.78, .168], [1, .170]]); kisi(m, [0, 7], 84, 34, (u, v) => { const t = u * 2 * PI, c = Math.cos(t), s = Math.sin(t), V = v, bk = ss(.93, .12, s), y0 = mix(1.4465, 1.545, bk), y1 = sy ? .905 + .085 * c ** 4 + .02 * s : 1.150 + .105 * c ** 4 + .012 * s, y = mix(y0, y1, v ** .92), w = s > -.2 ? 1 : .5, dr = ss(.03, .3, v), lk = (.0052 * Math.sin(c * 5.5 + v * 9.5 + Math.sin(c * 3 + 1) * 1.2) + .0030 * Math.sin(c * 12 - v * 13) + .0036 * Math.cos(t * 13) * ss(.45, 1, v)) * w * dr; const q = sy ? Math.min(1, V * 1.75) : V, lb = sy * ss(.45, 1, V); return [c * (bw * mix(DX(q), DXb(q), bk) + lk + lb * .062), y, s * (mix(DZ(q), DZb(q), bk) * (s < 0 ? .93 : 1) + lk * 1.25 + lb * .030) - .002]; }, 1, 0);
    return;
  }
  // rambut dasar melekat di kepala, tebal menurut gaya
  const dasar = (yb, th, k = 3, nv = 16) => kisi(m, [0, k], 72, nv, (u, v) => { const a = (u - .5) * 2 * PI, y0 = yb(abs(a)), y = mix(y0, 1.688, 1 - (1 - v) ** 1.6), p = muka(a, Math.min(1.6879, y), f), n = new V3(p[0] / .0765, (y - 1.607) / .0815 + .001, p[2] / .10).normalize(), t = th(abs(a), v) * ss(-.02, .22, v) - .0012 * (1 - ss(0, .1, v)); return [p[0] + n.x * t, p[1] + n.y * t, p[2] + n.z * t]; }, 1);
  const tinggi = (a) => mix(mix(1.6405, 1.625, ss(.5, 1.2, a)), 1.603, ss(1.6, 2.7, a)), CR = new V3(.008, 1.692, -.050);
  if (R === 'pendek' || R === 'ikal' || R === 'cepak') { dasar((a) => H(a) + .003, () => .0012, 3, 14); return; } // helainya dibuat cangkang()
  // berlapis dan acak-acakan: jatuh melewati ikat kepala
  if (R === 'acak' || R === 'gelombang') {
    dasar((a) => H(a) + .002, (a, v) => .0030 + .0055 * ss(.1, .8, v), 3, 14); const gl = R === 'gelombang';
    for (let i = 0; i < 172; i++) {
      const r = Math.sqrt((i + .5) / 172), ph = i * 2.39996 % (2 * PI), F = Math.cos(ph), A = (n) => acak(i, n), t0 = .06 + r * mix(1.18, .98, F * .5 + .5), tw = (A(3) - .5) * .62 + .16, L = (.46 + .34 * A(2)) * (F > .55 ? .82 : 1), pt = Math.max(F, Math.cos(ph + tw)) > .83 ? .90 + .10 * A(4) : 9, an = .55 + .75 * A(5), P = []; let n0;
      for (let j = 0; j <= 5; j++) { const q = j / 5, th = Math.min(pt, t0 + L * q), up = .0025 + .0165 * an * Math.sin(Math.min(1, q * 1.12) * PI) ** .8 + .0135 * ss(.92, 1.20, th) + .013 * q * q * A(6) + (pt < 9 ? .012 * q * q : 0), w = gl ? .16 * Math.sin(q * 7 + A(7) * 6) : 0, [p, n] = kulit(th, ph + tw * q ** 1.4 + w, up); if (!j) n0 = n; P.push(p); }
      helai(m, 3, P, n0, .0088 + .0036 * A(8), .0030, 9, .05, 5);
    } return;
  }
  if (R === 'peci') {
    dasar((a) => H(a) + .003, (a, v) => .0050 * (1 - v), 3, 12); const PY = (a) => 1.6300 - .012 * ss(.9, 2.6, abs(a)), PR = [[0, -.003, 0], [.02, 0, 0], [.10, .0008, .10], [.55, .0002, .60], [.90, -.0022, .955], [.965, -.0050, 1], [1, -.012, 1.004]];
    kisi(m, [0, 8], 84, 6, (u, v) => { const a = (u - .5) * 2 * PI, [, d, h] = PR[Math.round(v * 6)], y = mix(PY(a), 1.7000 + .004 * Math.cos(a), h); return [Math.sin(a) * (.0835 + d - .005 * h), y, Math.cos(a) * (Math.cos(a) > 0 ? .1070 : .1085) * (1 + (d - .005 * h) / .1) - .002]; }, 1);
    kisi(m, [0, 8], 84, 5, (u, v) => { const a = (u - .5) * 2 * PI, r = 1 - v, x = Math.sin(a) * .0665 * r, z = Math.cos(a) * .0900 * r - .002; return [x, 1.7045 + .004 * Math.cos(a) * r - .0085 * ex(-((x / .010) ** 2)) * ss(1, .75, r), z]; }, 1); return;
  }
  // terurai: belah tengah, jatuh lurus di sisi wajah dan punggung; bob berhenti di rahang
  if (R === 'panjang' || R === 'bob') {
    const bob = R === 'bob', n = 210; dasar((a) => H(a) + .0005, (a, v) => .0050 + .0075 * ss(.1, .8, v), 3, 18);
    for (let i = 0; i < n; i++) {
      const s = i & 1 ? 1 : -1, r = ((i >> 1) + .5) / (n / 2), al = mix(1.02, -1.30, r) + .05 * (acak(i, 9) - .5), pe = s * mix(1.16, 3.05, r ** .86), lp = acak(i, 2), n0 = new V3(s * (.014 + .05 * acak(i, 7) ** 2), Math.cos(al), Math.sin(al)).normalize(), n1 = new V3(Math.sin(pe), -.10, Math.cos(pe)).normalize(), P = [], up = .0050 + .0100 * lp;
      for (let j = 0; j <= 4; j++) { const q = j / 4, d = n0.clone().lerp(n1, q).normalize(), l = 1 / Math.hypot(d.x / .0765, d.y / .0815, d.z / (d.z > 0 ? .0985 : .1015)); P.push(KP.clone().addScaledVector(d, l + (j ? up + .006 * Math.sin(q * PI) : .001))); }
      const e = P[4], dp = abs(pe) < 1.62, y1 = bob ? 1.488 + .012 * acak(i, 5) + .010 * ss(2, 3, abs(pe)) : (dp ? 1.300 : 1.255) + .05 * acak(i, 5), xs = s * mix(.080, .092, lp), tj = 3;
      for (let j = 1; j <= tj; j++) { const q = j / tj, y = mix(e.y, y1, q); if (bob) P.push(new V3(e.x * (1 + .10 * Math.sin(q * PI) - .16 * q * q), y, e.z * (1 + .08 * Math.sin(q * PI) - .10 * q))); else if (dp) P.push(new V3(mix(e.x, xs, q), y, mix(e.z, .100 + .022 * lp, ss(.25, 1, q)))); else P.push(new V3(mix(e.x, e.x * 1.12, q), y, Math.min(mix(e.z, -.128 - .018 * lp, ss(.1, .75, q)), e.z))); }
      helai(m, 3, P, n0, .0088 + .0030 * acak(i, 3), .0026, 15, bob ? .35 : .22, 5);
    } return;
  }
  if (R === 'topi') {
    dasar((a) => H(a) + .003, (a, v) => .0055 * (1 - v), 3, 12); const TY = (a) => 1.6235 - .010 * ss(.9, 2.4, abs(a));
    kisi(m, [0, 5], 84, 22, (u, v) => { const a = (u - .5) * 2 * PI, q = v < .06 ? 0 : (v - .06) / .94, y0 = TY(a), t = q * PI / 2, r = Math.cos(t) ** .62, sg = 1 - .010 * ex(-(((((a / (PI / 3)) % 1 + 1) % 1 - .5) / .035) ** 2)) * ss(0, .1, q) * (1 - q), z = Math.cos(a), b = v < .06 ? -.004 * (1 - v / .06) : 0; return [Math.sin(a) * (.0845 + b) * r * sg, y0 + Math.sin(t) * (z > 0 ? .101 : .098) * sg - (v < .06 ? 0 : 0) - .004 * q * z, z * ((z > 0 ? .1085 : .110) + b) * r * sg - .002]; }, 1);
    for (const e of [0, 1]) kisi(m, [0, 5], 36, 12, (u, v) => { const a = (u - .5) * 2.30, x = Math.sin(a) * mix(.0835, .080, v), z0 = Math.cos(a) * .1065 - .002, L = .070 * Math.cos(a * .68) ** .8, c = (x / .08) ** 2; return [x, 1.6245 - v * .010 - c * .021 * ss(0, .5, v + .25) - (e ? .0030 * ss(0, .1, v) * (1 - ss(.93, 1, v)) : 0), z0 + v * L]; }, 0, e ? 0 : 1);
    const [k, n] = kulit(0, 0, .0215); m.cone([0, 5], [k.x, 1.7215, -.002], [k.x, 1.7275, -.002], .0062, .0045, 10, .3); return;
  }
  // kuncir dan sanggul: tersisir ke belakang; kuncir punya poni belah tengah dan ekor kuda berayun
  const IK = new V3(0, 1.628, -.112); dasar((a) => H(a) + .0005, (a, v) => .0045 + .0075 * ss(.1, .8, v) + .003 * ss(1.6, 2.8, a), 3, 18);
  for (let i = 0; i < 92; i++) { const a = mix(.10, PI - .06, ((i >> 1) + .5) / 46) * (i & 1 ? 1 : -1), y0 = H(a) + .004, p0 = new V3(...muka(a, y0, f)), P = []; const e0 = p0.clone().sub(KP), e1 = IK.clone().sub(KP), n0 = new V3(e0.x / .0765 ** 2, e0.y / .0815 ** 2, e0.z / .10 ** 2).normalize(); for (let j = 0; j <= 7; j++) { const q = j / 7, d = e0.clone().lerp(e1, q); d.y += Math.sin(q * PI) * .050 * ss(1.7, .2, abs(a)); const s = 1 / Math.hypot(d.x / .0765, d.y / .0815, d.z / (d.z > 0 ? .0985 : .1015)), N = d.clone().normalize(); P.push(KP.clone().addScaledVector(d, s).addScaledVector(N, (.0022 + .0100 * Math.sin(q * PI) ** .8 + .0022 * (acak(i, 3) - .5)) * (j ? 1 : .1))); } helai(m, 3, P, n0, .0066 + .003 * acak(i, 2), .0022, 12, .55); }
  if (R === 'sanggul') { const C = new V3(0, 1.634, -.136); kisi(m, [0, 3], 40, 22, (u, v) => { const a = v * PI, b = u * 2 * PI, g = 1 + .055 * Math.sin(b * 5 + a * 6) + .02 * Math.sin(b * 13 - a * 9), r = .0405 * g; return [C.x + Math.sin(a) * Math.cos(b) * r, C.y + Math.sin(a) * Math.sin(b) * r, C.z - Math.cos(a) * r * .82]; }, 1, 1); kisi(m, [0, 5], 28, 8, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, r = .0300 + .0042 * Math.cos(b); return [Math.cos(a) * r, 1.632 + Math.sin(a) * r, -.1125 - Math.sin(b) * .0046]; }, 1, 0); return; }
  for (const s of [1, -1]) for (let i = 0; i < 15; i++) { const r = acak(i, 5), k = i / 14, p = new V3(.006 * s + s * k * .014, 1.6840 - k * .012, .042 + k * .014), L = mix(1.532, 1.575, r) - .010 * k, P = [p, new V3(s * (.022 + .012 * k), 1.683 - .010 * k, .076 + .007 * r), new V3(s * (.044 + .008 * k), 1.654 - .006 * k, .0965 - .004 * k), new V3(s * (.0640 + .006 * k), 1.612, .0815 - .012 * k), new V3(s * (.0745 + .003 * r), 1.578, .062 - .012 * k), new V3(s * (.0715 + .008 * r), L, .060 - .014 * k)]; helai(m, 3, P, new V3(s * .3, .5, .8).normalize(), .0052 + .002 * r, .0018, 16, .10); }
  kisi(m, [0, 5], 18, 8, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, r = .0135 + .0052 * Math.cos(b); return [Math.cos(a) * r, 1.628 + Math.sin(a) * r * .95 + Math.sin(b) * .003, -.1135 - Math.sin(b) * .0072]; }, 1, 0);
  for (let i = 0; i < 74; i++) { const a = i * 2.39996, r = Math.sqrt((i + .5) / 74), x = Math.cos(a) * r, y = Math.sin(a) * r, l = .88 + .2 * acak(i, 2), w = .010 * (acak(i, 3) - .5), P = [new V3(x * .010, 1.628 + y * .009, -.108), new V3(x * .017, 1.640 + y * .012, -.138), new V3(x * .029, 1.606 + y * .010, -.166 + y * .016), new V3(x * .034 + w * .4, 1.545, -.172 - y * .022), new V3(x * .031 + w, 1.545 - .100 * l, -.160 - y * .022), new V3(x * .020 + w * 1.6, 1.545 - .192 * l, -.166 - y * .014)]; helai(m, 3, P, new V3(x, y, -.6).normalize(), .0068, .0036, 13, .10, 5); }
}

/** rambut pendek: lapisan cangkang yang dilubangi menjadi ribuan helai; vM = 23, uv kulit kepala, tinggi lapisan */
export function cangkang(B, f, ik, D = 1, pj = 1) {
  const NL = Math.round(18 * Math.min(1, .4 + .6 * D)), nu = Math.round(76 * D), nv = Math.round(26 * D), CR = new V3(.010, 1.692, -.050), A = []; const W = nu + 1;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = (i / nu - .5) * 2 * PI, v = j / nv, y0 = garis(abs(a), f) - .003, y = Math.min(1.6879, mix(y0, 1.6885, 1 - (1 - v) ** 1.7)), q = muka(a, y, f), p = new V3(...q), n = new V3(q[0] / .0765 / .0765, (y - 1.607) / .0815 / .0815 + .5, q[2] / .0100).setZ(q[2] / .0100).set(q[0] / .00585, (y - 1.600) / .0070, q[2] / .0100).normalize();
    const at = ss(1.612, 1.664, y), dp = ss(-.02, .07, q[2]), d = p.clone().sub(CR); d.x = d.x * (1 - .45 * dp) + .034 * dp; d.lerp(new V3(q[0] * .4, -1, -.35 + dp * .1).multiplyScalar(.08), 1 - at); d.addScaledVector(n, -d.dot(n)).normalize();
    const L = pj * mix(mix(.0035, .0125, ss(.0, .055, y - y0)), ik ? .034 : .030, at) * (1 + (ik ? .05 : .38) * dp * at) * ss(-.003, .010, y - y0 + .004), dir = new V3(q[0], y - 1.607, q[2]), th = Math.acos(sat((dir.y / dir.length()) * .5 + .5) * 2 - 1), ph = Math.atan2(q[0], q[2]); A.push([p, n, d, L, th * Math.sin(ph) * .088, th * Math.cos(ph) * .088]);
  }
  for (let l = 0; l < NL; l++) { const h = (l + .6) / NL; B.kisi(23, nu, nv, (u, v) => { const [p, n, d, L, x, y] = A[Math.round(v * nv) * W + Math.round(u * nu)], up = ik ? h * .92 : h * .98 - .36 * h * h, dt = ik ? .12 * h : .22 * h + .74 * h * h; return [p.x + (n.x * up + d.x * dt) * L, p.y + (n.y * up + d.y * dt) * L, p.z + (n.z * up + d.z * dt) * L, x, y, h]; }, () => [[4, 1]], { tutup: 0 }); }
}

/** kumis dan janggut dari lapisan berlubang yang sama dengan rambut pendek. J: kumis, jenggot (dagu saja), brewok */
export function janggut(B, J, D = 1) {
  const NL = Math.round(11 * Math.min(1, .45 + .55 * D)), lapis = (nu, nv, A0, bawah, atas, panjang, arah) => {
    const W = nu + 1, A = [], t = (a, y) => new V3(...muka(a, y, false)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = i / nu * 2 - 1, a = q * A0, y = mix(bawah(a), atas(a), j / nv), p = t(a, y), n = t(a + .02, y).sub(t(a - .02, y)).cross(t(a, y + .0015).sub(t(a, y - .0015))); if (n.lengthSq() < 1e-16) n.set(0, 0, 1); n.normalize(); if (n.z * p.z + n.x * p.x < 0) n.negate(); const d = arah(q); d.addScaledVector(n, -d.dot(n)).normalize(); A.push([p, n, d, panjang(q, j / nv), a * .085, y]); }
    for (let l = 0; l < NL; l++) { const h = (l + .6) / NL; B.kisi(23, nu, nv, (u, v) => { const [p, n, d, L, x, y] = A[Math.round(v * nv) * W + Math.round(u * nu)]; return [p.x + (n.x * h * .75 + d.x * h * h * .7) * L, p.y + (n.y * h * .75 + d.y * h * h * .7) * L, p.z + (n.z * h * .75 + d.z * h * h * .7) * L, x, y, h]; }, () => [[4, 1]], { tutup: 0 }); }
  }, tp = (q, v) => ss(1, .80, abs(q)) * ss(0, .14, v) * ss(1, .84, v);
  if (J === 'kumis' || J === 'brewok') lapis(Math.round(40 * D), 8, .30, (a) => 1.5092 - .0085 * ss(.12, .30, abs(a)), (a) => 1.5188 - .0085 * ss(.10, .30, abs(a)), (q, v) => .0062 * tp(q, v) * (1 - .35 * ex(-((q / .07) ** 2))), (q) => new V3(q * 1.6, -1, .25));
  if (J === 'jenggot') lapis(Math.round(34 * D), 12, .34, () => 1.4495, (a) => 1.4865 - .016 * ss(.12, .34, abs(a)), (q, v) => .0165 * tp(q, v), (q) => new V3(q * .1, -1, .15));
  if (J === 'brewok') lapis(Math.round(96 * D), 18, 1.36, (a) => 1.4500 + .040 * ss(.75, 1.36, abs(a)), (a) => { const b = abs(a); return b < .30 ? 1.4865 + .003 * ss(.1, .3, b) : mix(1.4895, 1.5560, ss(.30, 1.30, b)); }, (q, v) => .0115 * ss(1, .74, abs(q)) * ss(0, .10, v) * ss(1, .80, v), (q) => new V3(q * .2, -1, .1));
}
