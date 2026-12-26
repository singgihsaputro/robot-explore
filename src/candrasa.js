// CANDRASA: pendekar pedang rembulan. Desain asli: mantel panjang bersulam fase bulan, bahu sabit, kuncir tinggi bersisir perak, dan pedang bulan berukir sulur dari besi pamor.
// Jurusnya: tebasan beruntun, sabit candra (tebasan gelap yang melesat dan membelah gedung), kelebat, dan gerhana.
import * as THREE from 'three';
import { U, SEA, clamp, lerp, damp, rnd, sstep } from './shared.js';
import { Mold } from './cetak.js';
import { kepala, kisi } from './wajah.js';
import { Pahlawan, hadap, kelap, siluet } from './pahlawan.js';
import { dasar, rompi, sibuk } from './trio.js';
import { BENTUK, BAHAN, kulit, ambil, gerak, padat, jauh, guncang, hadapkan, garis } from './jurus.js';
import { DUST, SPARK, KILAT } from './fx.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, PERAK = [.62, .84, 1.7];
export const SLOT_CANDRASA = { sosok: { label: 'Sosok', opt: { pria: 'Laki-laki', wanita: 'Perempuan' } }, rambut: { label: 'Rambut', opt: { tinggi: 'Kuncir tinggi', pendek: 'Pendek', ikal: 'Ikal' } } };
export const SET_CANDRASA = {
  Purnama: [{ sosok: 'pria', rambut: 'tinggi' }, ['#1c2352', '#54243c', '#c9d3e0', '#b98563']],
  Sabit: [{ sosok: 'wanita', rambut: 'tinggi' }, ['#2c1b42', '#1f3b44', '#d8dbe6', '#c48f6c']],
  Gerhana: [{ sosok: 'pria', rambut: 'pendek' }, ['#17191d', '#6a1f1c', '#b9a678', '#96684a']],
  Subuh: [{ sosok: 'wanita', rambut: 'tinggi' }, ['#d9dbe4', '#2b2a5a', '#7f95bd', '#a87350']],
};
// ---------- bentuk ----------
/** kisi yang arah luarnya dipilih sendiri; L(u, v) titik, N arah luar kira-kira */
export const lapis = (m, tag, nu, nv, L, N, tutup = 0) => { const p = (u, v) => new V3(...L(u, v)), n = p(.62, .5).sub(p(.38, .5)).cross(p(.5, .56).sub(p(.5, .44))); return kisi(m, tag, nu, nv, L, tutup, n.dot(N) < 0 ? 1 : 0); };
/** tabung bebas: u keliling, v memanjang; arah luarnya dihitung sendiri */
export const tabung = (m, tag, nu, nv, f) => { const P = (u, v) => new V3(...f(u, v)), c = new V3(); for (let i = 0; i < 8; i++) c.add(P(i / 8, .5)); c.multiplyScalar(.125); const p = P(0, .5), n = P(.03, .5).sub(P(.97, .5)).cross(P(0, .53).sub(P(0, .47))); return kisi(m, tag, nu, nv, f, 1, n.dot(p.sub(c)) < 0 ? 1 : 0); };
/** kain tipis dua sisi: L(u, v) titik, N arah luar, t setengah tebal */
export const lembaran = (m, tag, nu, nv, L, N, t = .002) => { const d = N.clone().normalize(); for (const s of [1, -1]) lapis(m, tag, nu, nv, (u, v) => { const p = L(u, v); return [p[0] + d.x * t * s, p[1] + d.y * t * s, p[2] + d.z * t * s]; }, N.clone().multiplyScalar(s)); };
/** bulan sabit pejal: pusat C, X ke samping, Y arah kedua ujungnya; R luar, r dalam, g geser lingkar dalam, t tebal */
function sabit(m, tag, C, X, Y, R, r, g, t, n = 26) {
  const c = new V3(...C), x = new V3(...X).normalize(), y = new V3(...Y).normalize(), z = x.clone().cross(y), a0 = PI - Math.acos(clamp((R * R + g * g - r * r) / (2 * R * g), -1, 1)); // sudut tempat kedua lingkar bertemu
  const luar = (a) => [Math.sin(a) * R, -Math.cos(a) * R], dalam = (a) => { const s = Math.sin(a), k = -Math.cos(a), b = k * g, D = b + Math.sqrt(Math.max(0, b * b - g * g + r * r)); return [s * D, k * D]; };
  return kisi(m, tag, 4, n, (u, v) => { const a = (v * 2 - 1) * Math.min(a0, 2.9), [ox, oy] = luar(a), [ix, iy] = dalam(a), q = Math.round(u * 4) % 4, w = Math.min(1, (1 - Math.abs(v * 2 - 1)) * 5), h = [0, t, 0, -t][q] * w, k = [0, .5, 1, .5][q], px = lerp(ox, ix, k), py = lerp(oy, iy, k); return [c.x + x.x * px + y.x * py + z.x * h, c.y + x.y * px + y.y * py + z.y * h, c.z + x.z * px + y.z * py + z.z * h]; }, 1, 0);
}
/** titik di kulit badan pada sudut a (0 depan) dan tinggi y, terangkat g */
export const badanDi = (tr, a, y, g) => { let i = 0; while (i < tr.length - 2 && tr[i + 1][0] < y) i++; const p = tr[i], q = tr[i + 1], k = clamp((y - p[0]) / (q[0] - p[0]), 0, 1), e = (j) => lerp(p[j] || 0, q[j] || 0, k); return [Math.sin(a) * (e(1) + g) + e(3), y, Math.cos(a) * (e(2) + g) + e(4)]; };
/** pita kain mengikuti badan; J(v) → [sudut, tinggi], w lebar, g jarak dari badan */
export function pita(o, b, k, J, w, g, n = 22) {
  const L = (u, v) => { const e = .01, A = J(Math.max(0, v - e)), B = J(Math.min(1, v + e)), c = J(v), dx = (B[0] - A[0]) * .15, dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, s = (u - .5) * w; return badanDi(o.tr, c[0] - dy / l * s / .15, c[1] + dx / l * s, g + .0045 * (1 - (2 * u - 1) ** 4)); };
  const c = L(.5, .5); lapis(o.m, [b, k], 6, n, L, new V3(c[0], 0, c[2]));
}
function badan(c) {
  const o = dasar(c, { badan: 25, kaki: 33, sepatu: 22, lengan: 34, tangan: 0 }), { m, f, T, C, ax } = o, k = f ? .9 : 1.05; kepala(m, f, c.rambut); T(0, 0, [[1.38, .05, .054], [1.42, .05, .054, 0, -.004], [1.47, .05, .054, 0, -.008], [1.53, .050, .050, 0, -.020]], 0, 0, 24);
  // mantel: badan, kerah tegak, kelim bersilang dari bahu kanan ke pinggang kiri
  rompi(o, 34, .95, 1.40, .013, 40); T(0, 34, [[1.386, .150, .100, 0, -.002], [1.402, .118, .094, 0, -.005], [1.424, .090, .088, 0, -.009], [1.452, .079, .084, 0, -.013], [1.486, .082, .089, 0, -.017], [1.490, .078, .085, 0, -.017], [1.470, .070, .076, 0, -.014]], 0, 0, 36);
  T(0, 21, [[1.484, .081, .088, 0, -.017], [1.489, .085, .092, 0, -.017], [1.494, .081, .088, 0, -.017]], 0, 0, 36); const kl = (v) => [lerp(-.62, .66, v), lerp(1.405, .985, v ** .92)]; pita(o, 0, 38, kl, .040, .0175); pita(o, 0, 21, (v) => { const [a, y] = kl(v); return [a + .135, y + .012]; }, .006, .0205); pita(o, 0, 21, (v) => { const [a, y] = kl(v); return [a - .135, y - .012]; }, .006, .0205);
  for (let i = 0; i < 4; i++) { const v = .16 + i * .21, [a, y] = kl(v), p = badanDi(o.tr, a, y, .020), q = badanDi(o.tr, a, y, .027); C(0, 21, p, q, .0085, .007, 12, .2); }
  // lambang sabit di punggung, menyala saat jurus
  { const p = badanDi(o.tr, PI, 1.262, .0175); sabit(m, [0, 21], p, [-1, 0, 0], [.45, .89, 0], .066, .056, .022, .004); sabit(m, [0, 23], [p[0], p[1], p[2] - .0015], [-1, 0, 0], [.45, .89, 0], .052, .047, .013, .0045); }
  // pinggul celana menutup celah di antara kedua paha
  const pg = (L) => f ? L.map(([y, a, b]) => [y, a * .92, b * .93]) : L; T(0, 33, pg([[.985, .150, .108], [.93, .160, .116], [.88, .159, .115], [.832, .1555, .1115], [.800, .116, .095], [.785, .060, .050]]), 0, 0, 32);
  // selempang pinggang putih, tali perak, simpul, dan dua juntai
  T(0, 38, pg([[.914, .160, .117], [.921, .1765, .1335], [.955, .1755, .1325], [1.000, .1705, .1275], [1.016, .1690, .1260], [1.022, .158, .114]]), 0, 0, 40); T(0, 21, pg([[.961, .1745, .1315], [.966, .1800, .1370], [.971, .1745, .1315]]), 0, 0, 40);
  { const p = badanDi(o.tr, .72, .962, .030); o.bola(0, 38, p[0], p[1], p[2], .026, .021, .020, 14); for (const [dx, h, a] of [[-.012, .33, .02], [.020, .27, -.05]]) lembaran(m, [9, 38], 2, 10, (u, v) => [p[0] + dx + (u - .5) * .036 * (1 + v * .5) + a * v, p[1] - .01 - v * h, p[2] + .004 + .012 * Math.sin(v * 5 + a * 40) + .010 * v], new V3(0, 0, 1)); }
  for (const [s, a, d] of [[1, 1, 5], [-1, 3, 7]]) {
    const x = s * .085, X = s * ax, L = f ? .95 : 1.02;
    // celana longgar menggembung di atas lilitan betis
    T(a, 33, [[.92, .064 * L, .084 * L], [.86, .080 * L, .098 * L], [.76, .091 * L, .107 * L], [.64, .092 * L, .107 * L], [.52, .087, .100], [.44, .083, .098, 0, .002], [.385, .084, .099, 0, -.002], [.345, .080, .094, 0, -.006], [.322, .067, .080, 0, -.010], [.330, .055, .066, 0, -.010]], x, 0, 26);
    T(a, 35, [[.335, .058, .070, 0, -.012], [.330, .0655, .0785, 0, -.012], [.26, .0615, .0725, 0, -.011], [.19, .0555, .0635, 0, -.008], [.12, .0500, .0585, 0, -.003], [.108, .0520, .0640, 0, .001], [.100, .044, .052, 0, .002]], x, 0, 24); T(a, 21, [[.316, .0655, .0785, 0, -.012], [.323, .0700, .0830, 0, -.012], [.330, .0655, .0785, 0, -.012]], x, 0, 24); sabit(m, [a, 21], [x, .235, .062], [1, 0, 0], [0, 1, -.08], .040, .034, .014, .005, 18);
    // lengan mantel melebar di siku, pelindung pergelangan pamor
    T(d, 34, [[1.150, .050 * k, .055 * k], [1.10, .054 * k, .060 * k], [1.03, .063 * k, .071 * k], [.972, .072 * k, .083 * k], [.966, .069 * k, .080 * k], [.985, .056 * k, .064 * k], [1.03, .046 * k, .050 * k]], X, 0, 24); T(d, 21, [[.961, .0700 * k, .0810 * k], [.968, .0745 * k, .0855 * k], [.976, .0715 * k, .0825 * k]], X, 0, 24);
    T(d, 26, [[.872, .029 * k, .033 * k], [.879, .037 * k, .041 * k], [.93, .0450 * k, .0490 * k], [.985, .0500 * k, .0540 * k]], X, 0, 20); for (const [y, e] of [[.880, 0], [.935, .004]]) T(d, 21, [[y - .005, (.038 + e) * k, (.042 + e) * k], [y, (.044 + e) * k, (.048 + e) * k], [y + .005, (.038 + e) * k, (.042 + e) * k]], X, 0, 20);
    T(d, 34, [[1.415, .010, .012, -s * .048], [1.408, .036 * k, .046 * k, -s * .034], [1.384, .056 * k, .067 * k, -s * .014], [1.340, .066 * k, .075 * k, s * .001], [1.27, .064 * k, .071 * k], [1.19, .057 * k, .062 * k], [1.13, .050 * k, .054 * k]], X, 0, 24);
    if (s > 0) { // bahu kiri: cangkang pamor bertepi perak dan sabit yang berdiri
      T(d, 26, [[1.296, .070, .079, s * .010], [1.302, .077, .086, s * .010], [1.345, .077, .086, s * .006], [1.386, .060, .070, -s * .006], [1.410, .030, .038, -s * .024], [1.417, .004, .006, -s * .034]], X, 0, 28); T(d, 21, [[1.290, .074, .083, s * .010], [1.298, .0815, .0905, s * .010], [1.307, .076, .085, s * .010]], X, 0, 28); sabit(m, [d, 21], [X + s * .052, 1.408, 0], [0, 0, 1], [s * .42, .90, 0], .112, .094, .040, .011, 30); C(d, 23, [X + s * .076, 1.342, 0], [X + s * .088, 1.344, 0], .017, .014, 18, .1); C(d, 21, [X + s * .070, 1.341, 0], [X + s * .081, 1.343, 0], .025, .022, 18, .2);
    } else T(d, 21, [[1.302, .0655 * k, .0735 * k], [1.308, .0695 * k, .0775 * k], [1.314, .0655 * k, .0735 * k]], X, 0, 24);
  }
  // sisir sabit di ikatan rambut
  if (c.rambut === 'tinggi') { sabit(m, [0, 21], [0, 1.700, -.080], [1, 0, 0], [0, .90, -.42], .052, .043, .019, .005, 26); C(0, 23, [0, 1.664, -.068], [0, 1.668, -.060], .0065, .005, 10, .2); } else { const hz = -.012; T(0, 21, [[1.617, .0855, .1055, 0, hz], [1.620, .0890, .1090, 0, hz], [1.626, .0890, .1090, 0, hz], [1.629, .0855, .1055, 0, hz]], 0, 0, 40); sabit(m, [0, 21], [0, 1.640, hz + .106], [1, 0, 0], [0, 1, -.12], .026, .0215, .0095, .004, 20); }
  return m;
}
// bilah: lengkung punggung dan lebar (rumus yang sama ada di bahan 37 pada pahlawan.js)
const BY = .36, BL = 1.34, punggung = (t) => -.055 - .33 * t ** 2.2, lebar = (t) => (.150 + .060 * Math.sin(PI * Math.min(1, t * 1.05))) * Math.sqrt(Math.max(1e-3, 1 - t ** 6));
/** pedang bulan: gagang di titik nol, bilah ke +y, mata ke +z */
function pedang() {
  const m = new Mold(), C = (k, a, e, r0, r1, n = 14, g = .3) => m.cone([10, k], a, e, r0, r1, n, g), th = (t) => .0095 * (1 - .72 * t), Y = (t) => BY + BL * t, muka = (N, A, B, n) => lapis(m, [10, 37], n, 46, (u, v) => { const a = A(v), b = B(v); return [lerp(a[0], b[0], u), Y(v), lerp(a[1], b[1], u)]; }, new V3(...N));
  for (const s of [1, -1]) { const S = (v) => [s * th(v), punggung(v)], G = (v) => [s * th(v) * .94, punggung(v) + lebar(v) * .655], E = (v) => [0, punggung(v) + lebar(v)]; muka([s, 0, 0], S, G, 2); muka([s, 0, .2], G, E, 1); } muka([0, 0, -1], (v) => [-th(v), punggung(v)], (v) => [th(v), punggung(v)], 1);
  // cincin purnama di pangkal, sabit bercahaya di dalamnya, kerah awan, dan pelindung tangan
  kisi(m, [10, 21], 34, 8, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, r = .068 + .0125 * Math.cos(b); return [Math.sin(b) * .0125, .284 + Math.sin(a) * r, Math.cos(a) * r + .004]; }, 1, 0); sabit(m, [10, 23], [0, .284, .004], [0, 0, 1], [0, 1, 0], .046, .039, .015, .006, 22);
  m.box([10, 21], 0, .366, .020, .030, .030, .158, .72); for (const z of [-.052, .092]) C(21, [0, .356, z], [0, .392, z + (z < 0 ? -.010 : .010)], .012, .003, 8); sabit(m, [10, 21], [0, .238, .002], [0, 0, 1], [0, 1, 0], .104, .093, .040, .014, 30); C(21, [0, .150, 0], [0, .222, 0], .017, .024, 16);
  C(22, [0, -.330, 0], [0, .156, 0], .0150, .0165, 14); for (let i = 0; i < 15; i++) C(i % 5 === 2 ? 21 : 22, [0, -.312 + i * .031, 0], [0, -.298 + i * .031, 0], .0182, .0182, 12, .15);
  C(21, [0, -.352, 0], [0, -.322, 0], .020, .018, 14); kisi(m, [10, 21], 20, 6, (u, v) => { const a = u * 2 * PI, b = v * 2 * PI, r = .019 + .0045 * Math.cos(b); return [Math.sin(b) * .0045, -.374 + Math.sin(a) * r, Math.cos(a) * r]; }, 1, 0); o_rumbai(C); return m;
}
const o_rumbai = (C) => { C(38, [0, -.420, 0], [0, -.392, 0], .010, .012, 10); C(21, [0, -.424, 0], [0, -.416, 0], .0125, .0125, 10, .2); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .009 * Math.sqrt((i + .5) / 16); C(38, [Math.cos(a) * r, -.420, Math.sin(a) * r], [Math.cos(a) * r * 2.4, -.560 - .02 * Math.sin(i * 5), Math.sin(a) * r * 2.4], .0032, .0016, 5); } };
// ---------- jurus ----------
// sabit candra: inti gelap yang menelan cahaya, tepi perak menyala, sobekan cahaya tertinggal di belakang
BENTUK.bulan = () => kulit(56, 14, (u, v) => { const a = (u - .5) * 2.7, w = .60 * Math.cos((u - .5) * PI) ** .7, r = 1 - v * w, c = Math.cos(a) * r - .66; return [Math.sin(a) * r, c * .94 + v * v * w * .10, c * .60 - v * w * .55]; });
BAHAN.bulan = (c) => new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNoise: U.uNoise, c: { value: new THREE.Color(...c) }, a: { value: 1 } }, transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform sampler2D uNoise;uniform float uTime,a;uniform vec3 c;
void main(){float u=clamp(vU.x,0.,1.),v=clamp(vU.y,0.,1.)/* di tepi segitiga nilainya bisa melewati batas */,uj=smoothstep(0.,.16,u)*smoothstep(1.,.84,u),n=texture2D(uNoise,vec2(u*2.3,v*.5-uTime*1.9)).r,n2=texture2D(uNoise,vec2(u*7.1+.3,v*.9-uTime*3.7)).g,s=pow(n2,2.4);
  float tepi=exp(-v*26.)*3.4+exp(-abs(v-.07)*46.)*.8,sob=smoothstep(.46,.74,n*.62+n2*.42)*smoothstep(1.,.12,v)*(.35+.9*exp(-v*5.)),gelap=smoothstep(.015,.10,v)*(1.-smoothstep(.40+.40*n,.62+.40*n,v));
  vec3 k=mix(c,vec3(1.),exp(-v*40.)*.8)*(tepi+sob*.9+s*.25*(1.-v))+vec3(.10,.05,.34)*sob*.8;gl_FragColor=vec4(k*uj*a,gelap*.95*uj*a);}` });
/** sabit candra melesat dari o ke arah d. s setengah lebar, putar kemiringan, tembus berapa dinding yang dipotong */
export function sabitCandra(P, o, d, { s = 4.2, v = 122, jarak = 520, r = 5.2, k = 1.15, tembus = 4, putar = 0, belah = 0 }) {
  const m = ambil(P, 'bulan', PERAK), q = o.clone(), x = new V3(); m.position.copy(o); hadapkan(m, d, putar); x.set(1, 0, 0).applyQuaternion(m.quaternion); let sisa = tembus, lw = 0, lb = 0, ld = 0, t0 = 0; const n1 = Math.max(2, Math.ceil(s / 2.6)), datar = new V3(d.x, 0, d.z), sd = Math.atan2(d.x, d.z);
  gerak(P, (dt, t) => {
    const L = v * (.30 + .70 * sstep(.02, .24, t)) * dt, n = Math.max(1, Math.ceil(L / 2.4)); for (let i = 0; i < n && sisa > 0; i++) {
      q.addScaledVector(d, L / n); lw -= L / n; ld -= L / n; lb -= L / n; const g = P.city.ground(q.x, q.z);
      if (ld < 0) { ld = 5; P.traffic.hit(q.clone().setY(Math.max(g + .5, q.y)), Math.max(3, s * .9), .75); P.ppl?.toss?.(q, s, .4); if (g < SEA - .3 && q.y < s + 3) P.fx.splash(q.x, q.z, 2 + s * .8, 1); }
      if (belah && lb < 0 && g > SEA && datar.lengthSq() > .02) { lb = 13; P.fx.belah(q.x, q.z, sd, 15, { s: belah, v: 4 }); P.fx.dust(q.x, g + .6, q.z, 3.4, .8); P.fx.chunks(q.x, g + .5, q.z, 5, 12, .7); }
      if (lw > 0) continue; let ada = 0; for (let j = 0; j < n1; j++) { const w = q.clone().addScaledVector(x, (j / (n1 - 1) * 2 - 1) * s * .82); if (w.y < P.city.ground(w.x, w.z) + .4) continue; if (!padat(P, w)) continue; ada = 1; P.hit(w, r, k, d); P.fx.sparks(w.x, w.y, w.z, 14, 24, PERAK); P.fx.chunks(w.x, w.y, w.z, 5, 16, .8); P.fx.dust(w.x, w.y, w.z, r * .55, .5); }
      if (!ada && q.y < g + .1) { ada = 1; sisa = belah ? sisa : 1; if (!belah) { P.hit(q.clone().setY(g + .5), r * .8, k, d); P.fx.belah(q.x, q.z, sd, 7 + s, { s: .55 + s * .05, v: 9 }); } else { q.y = g + .1; ada = 0; } }
      if (ada) { lw = 7; sisa--; P.sfx.play('crumble', jauh(P, q)); P.sfx.play('beradu', jauh(P, q) * .5); guncang(P, q, .35 + s * .03); }
    }
    const h = clamp(Math.min(t * 12, (jarak - q.distanceTo(o)) / 50), 0, 1), S = s * (1 + Math.min(.6, q.distanceTo(o) / 260)); m.position.copy(q); m.scale.set(S * (.5 + .5 * h), S * (.8 + .2 * h), S); m.material.uniforms.a.value = h; if ((t0 -= dt) < 0) { t0 = .012; for (let i = 0; i < 2; i++) { const e = rnd(-1, 1) * s * .9; P.fx.add(SPARK, q.x + x.x * e, q.y + x.y * e, q.z + x.z * e, -d.x * 14 + rnd(-2, 2), rnd(-1, 3), -d.z * 14 + rnd(-2, 2), rnd(.2, .5), .05 + s * .012, .02, ...PERAK); } }
    if (P.fx.n(1) && jauh(P, q) > 7) P.env.boom(q, .0016 + s * .0005, PERAK); return sisa <= 0 || q.distanceTo(o) > jarak;
  }, m);
}
/** gerhana di langit: piringan gelap berkorona, di arah pandang */
function gerhana(P, d, T) {
  const m = P.grh ||= (() => { const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNoise: U.uNoise, a: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 vU;uniform sampler2D uNoise;uniform float uTime,a;
void main(){float r=length(vU)*2.6,t=atan(vU.y,vU.x);float n=texture2D(uNoise,vec2(t*.6366,uTime*.012)).r,n2=texture2D(uNoise,vec2(t*1.2732+.4,r*.10-uTime*.03)).g,k=max(r-1.,0.);float d=smoothstep(1.006,.992,r),co=exp(-k*(3.2+3.*n))*(.5+1.1*n2)+exp(-k*34.)*2.6;co*=step(.992,r)*smoothstep(2.55,1.5,r);
  vec3 c=vec3(.60,.80,1.35)*co+vec3(1.4,1.6,2.)*pow(max(0.,cos(t-1.05)),160.)*exp(-abs(r-1.)*9.)*2.4;gl_FragColor=vec4(c*a,d*a);}` })); q.frustumCulled = false; q.renderOrder = 3; P.env.scene.add(q); return q; })();
  const e = d.clone().setY(0).normalize(), h = new V3(e.x * .86, .50, e.z * .86).normalize(); m.visible = true; gerak(P, (dt, t) => { const c = P.env.cam.position; m.position.copy(c).addScaledVector(h, 9000); m.quaternion.copy(P.env.cam.quaternion); m.scale.setScalar(4300); m.material.uniforms.a.value = sstep(0, .55, t) * (1 - sstep(T - .7, T, t)); return t > T; }, m);
}
const depan = (P) => P.mode === 'fly' ? P.aimRay()[1] : hadap(P);
const kuasa = {
  aksi(P, k) {
    const m = P.m; if (m.kl > 0) return; if (k === 'q') { if (m.act?.name === 'gerhana' || !P.can('q', 1.1, 11)) return; kelebat(P); return; } if (sibuk(m)) return;
    if (k === 'l') {
      const D = P.sinceHit < 1.1 ? ++P.combo : (P.combo = 0), f = depan(P), j = D % 3; P.sinceHit = 0; P.arahT = .55; if (P.mode === 'ground') P.vel.addScaledVector(f, j === 2 ? 13 : 9);
      const kena = (r, kk, y) => { const q = P.pos.clone().addScaledVector(f, 2.3).setY(P.pos.y + y + f.y * 2), a = P.strike(q, r, kk, f); if (a.n) { P.fx.sparks(q.x, q.y, q.z, 22, 18, PERAK); kelap(P, q, 12, 13); P.sfx.play('beradu'); P.stop = .045; } return q; };
      if (j < 2) m.start('tebas', .48, { side: j ? -1 : 1, at: .40, hit: () => kena(4.8, 1.3, 1.2) }); else m.start('belah', .66, { at: .46, hit: () => { const q = kena(5.8, 1.6, .5), g = P.city.ground(q.x, q.z); if (P.pos.y < g + 4 && g > SEA) { P.fx.belah(q.x, q.z, Math.atan2(f.x, f.z), 11, { s: .8, v: 30 }); P.fx.dust(q.x, g + .3, q.z, 2.6, .7); P.fx.wave(q.x, g, q.z, 9, PERAK, .4); P.shake = Math.max(P.shake, .45); P.sfx.play('hantam', 0, .7); } } }); P.sfx.play('tebas', 0, j === 2 ? 1.2 : 1); P.sfx.play('whoosh', 0, .5);
    }
    if (k === 'r') { if (!P.can('sr', .5, 9)) return; const s = P.side = -P.side; P.arahT = .7; P.sfx.play('rembulan', 0, .7); m.start('luncur', .62, { side: s, at: .47, hit: () => { const o = m.ujung(.9), f = depan(P), T = P.target(560), a = P.pos.clone().setY(P.pos.y + 1.5).addScaledVector(f, 2.2), d = T.sub(a).normalize(); o.copy(a); sabitCandra(P, o, d, { putar: s * -.80 }); P.sfx.play('sabit'); P.sfx.play('rembulan'); P.shake = Math.max(P.shake, .28); kelap(P, o, 16, 14); if (P.mode === 'ground') P.fx.dust(P.pos.x + f.x, P.pos.y, P.pos.z + f.z, 1.3, .5); else P.vel.addScaledVector(d, -6); } }); }
    if (k === 'e') { if (!P.can('e', 9, 44)) return; const f = depan(P); P.arahT = 2.2; m.start('gerhana', 2.3, { at: .66, hit: () => { const d = P.target(900).sub(P.pos).setY(0).normalize(), o = P.pos.clone().addScaledVector(d, 6), g = P.city.ground(o.x, o.z); o.y = Math.max(g, P.pos.y) + (P.mode === 'fly' ? 0 : 9); P.fx.wave(P.pos.x, P.pos.y, P.pos.z, 26, [.25, .34, .72], .6); P.env.boom(o, .018, PERAK); P.env.shock(o, 14); P.shake = 1.4; P.stop = .09; P.sfx.play('hantam'); P.sfx.play('gerhana2'); P.sfx.play('sonik', 0, .6); sabitCandra(P, o, d, { s: 17, v: 165, jarak: 760, r: 12, k: 2.3, tembus: 15, putar: PI / 2 - .22, belah: 1.9 }); if (P.mode === 'ground') { P.retak(P.pos.clone().addScaledVector(d, 3), 8); P.fx.cincin(P.pos.x, P.pos.y + .3, P.pos.z, 15, .9); } } }); P.sfx.play('gerhana'); gerhana(P, f, 5.4); redup(P, 3.4); }
  },
  /** melesat satu kelebat: badan tinggal bayangan, yang dilewati teriris sesaat kemudian */
  kendali(P, dt) {
    const m = P.m; if (!(m.kl > 0)) return false; m.kl -= dt; P.vel.copy(m.kd).multiplyScalar(m.kl > 0 ? 205 : 16); if ((m.kb -= dt) < 0) { m.kb = .022; siluet(P, PERAK, .34); } P.yaw = Math.atan2(m.kd.x, m.kd.z); if (m.kl <= 0) { selesaiKelebat(P); if (P.mode === 'air') P.vel.y = Math.max(P.vel.y, 2); } return true;
  },
  laga, pose,
  cas: (P) => { const a = P.m.act; return a?.name === 'gerhana' ? sstep(.05, .5, a.t / a.dur) : a?.name === 'luncur' ? .55 : P.m.kl > 0 ? .8 : undefined; },
  tiap(P, dt, { sp }) {
    const m = P.m, a = m.act, k = a ? a.t / a.dur : 0, t = P.tr[0]; if (a && (a.name === 'tebas' && k > .28 && k < .62 || a.name === 'belah' && k > .34 && k < .60 || a.name === 'luncur' && k > .34 && k < .62 || a.name === 'gerhana' && k > .58 && k < .72) || m.kl > 0) { t.on = 1; t.a = m.ujung(.75); t.b = m.ujung(1.68); }
    if (a?.name === 'gerhana' && k < .62) { const q = m.ujung(1.5); for (let i = 0; i < 2; i++) { const b = rnd(6.283), r = rnd(1.5, 3.6), e = q.clone().add(new V3(Math.cos(b) * r, rnd(-3, 3), Math.sin(b) * r)), v = q.clone().sub(e).multiplyScalar(2.6); P.fx.add(SPARK, e.x, e.y, e.z, v.x, v.y, v.z, .38, .07, .02, ...PERAK); } P.fx.add(KILAT, q.x, q.y, q.z, 0, 0, 0, .06, .5 + k * 2.2, .2, ...PERAK, .5); if (P.mode === 'ground' && Math.random() < dt * 30) P.fx.dust(P.pos.x + rnd(-2, 2), P.pos.y, P.pos.z + rnd(-2, 2), .6, .3); P.shake = Math.max(P.shake, k * .22); }
    if (P.mode === 'fly' && sp > 90 && P.fx.n(1)) { const p = P.pos, d = P.vel; P.fx.add(SPARK, p.x + rnd(-.4, .4), p.y + rnd(.6, 1.6), p.z + rnd(-.4, .4), d.x * .5, d.y * .5, d.z * .5, .3, .05, .02, ...PERAK); }
  },
  pudar(P) { P.m.kl = 0; },
  muncul(P) { const p = P.pos.clone(); P.sfx.play('rembulan'); P.sfx.play('tebas'); P.env.boom(p.clone().setY(p.y + 1.6), .02, PERAK); P.shake = .35; P.fx.wave(p.x, p.y, p.z, 12, PERAK, .55); const s = ambil(P, 'bulan', PERAK); gerak(P, (dt, t) => { const a = P.yaw + PI + t * 7.5, h = t / .9; s.position.set(p.x, p.y + .2 + h * 1.9, p.z); s.rotation.set(-.5, a, 0); s.scale.setScalar(1.5 - h * .3); s.material.uniforms.a.value = Math.sin(Math.min(1, h) * PI); return t > .9; }, s); for (let i = 0; i < 18; i++) P.later(i * .05, () => { const a = i * .8; kelap(P, new V3(p.x + Math.cos(a) * .8, p.y + i / 18 * 2, p.z + Math.sin(a) * .8), 3, 3); }); P.later(.95, () => { P.fx.wave(p.x, p.y, p.z, 7, PERAK, .35); P.sfx.play('beradu', 0, .7); }); },
};
/** langit meredup selama T detik lalu pulih, dipulihkan badai() di guntur.js */
export function redup(P, T, c = [.040, .046, .085]) { P.gh = T; if (!P.G?.bc?.s && !P.bk) { const e = P.env; P.bk = [e.kc, e.kd, e.kn, e.kl, e.kc2]; e.kc = c; e.kd = 5e-5; e.kn = .86; e.kl = 2.6; e.kc2 = 1; e.kelamT = .86; } }
function kelebat(P) {
  const m = P.m, d = new V3(), K = P.key; if (P.mode === 'fly') d.copy(P.aimRay()[1]); else if (P.vel.lengthSq() > 9 && (K.w || K.a || K.s || K.d || Math.hypot(P.tm.x, P.tm.y) > .1)) d.copy(P.vel).setY(0); else d.copy(hadap(P)); d.normalize(); m.kd = d; m.kl = .135; m.kb = 0; m.kA = P.pos.clone(); m.start('kelebat', .42); P.fx.wave(P.pos.x, P.pos.y, P.pos.z, 5, PERAK, .3); P.fx.dust(P.pos.x, P.pos.y, P.pos.z, 1.4, .5); P.sfx.play('dash', 0, .8); P.sfx.play('tebas', 0, .7);
}
function selesaiKelebat(P) {
  const a = P.m.kA, b = P.pos.clone(), L = a.distanceTo(b), d = P.m.kd; if (L < 2) return; const u = new V3(0, 1.2, 0); P.later(.16, () => { const n = Math.ceil(L / 6); P.sfx.play('beradu'); P.sfx.play('sabit', 0, .5); for (let i = 0; i < 5; i++) { const s = i / 4, c = a.clone().lerp(b, .12 + s * .76).add(u), e = new V3(rnd(-1, 1), rnd(-.5, .8), rnd(-1, 1)).normalize().multiplyScalar(rnd(2.4, 4)); garis(P, c.clone().sub(e), c.clone().add(e), .035, PERAK, .24); } for (let i = 0; i <= n; i++) P.strike(a.clone().lerp(b, i / n).add(u), 3.4, 1, d); });
}
// ---------- pose ----------
function pose(m, B, s, dt) {
  const v = s.v, lari = sstep(5, 11, v); if (s.mode === 'ground') { // berjalan: pedang disandang di bahu; berlari: diseret di belakang badan
    const k = 1 - lari; B.aR = [lerp(-.30, .34, k), lerp(-.42, -.07, k), 0]; B.eR[0] = lerp(.22, 2.24, k); B.wr = lerp(2.86, -.02, k); B.tw = lerp(2.5, 0, k); B.w[1] = B.w[1] * .7 + .10 * k; if (v < .4) { B.aL = [.06, .24, 0]; B.eL[0] = .55; B.hL[1] += .03; } else B.aR[0] += Math.sin(m.ph) * .05; }
  else if (s.mode === 'air') { B.aR = [-.35, -.65, 0]; B.eR[0] = .35; B.wr = 2.5; B.tw = 1.8; B.aL = [.5, .8, 0]; }
  else { const f = sstep(8, 62, v), h = 1 - f; B.tilt = Math.min(B.tilt, 1.22); B.aR = [lerp(.30, -.30, f), lerp(-.10, -.42, f), 0]; B.eR[0] = lerp(2.2, .16, f); B.wr = lerp(-.02, 1.95, f); B.tw = lerp(0, 1.7, f); B.aL = [lerp(.10, -.35, f), lerp(.45, .40, f), 0]; B.eL[0] = lerp(.6, .22, f); B.kL[0] = lerp(.95, .75, f); B.hL[0] = lerp(.5, .35, f); B.n[0] = -.62 * f; }
}
function laga(m, B, a, k, W, mix, s) {
  const si = a.side || 1, R = (e, x, p0, p1) => mix(B[e], mix(p0, p1, x.e), x.c), L = (k2, x, p0, p1) => { B[k2] = lerp(B[k2], lerp(p0, p1, x.e), x.c); };
  if (a.name === 'tebas') { const x = { e: W(.28, .50), c: W(0, .20) * (1 - W(.76, 1)) }; B.w = R('w', x, [.10, -.95 * si, 0], [.26, 1.0 * si, 0]); B.aR = R('aR', x, si > 0 ? [1.30, -1.45, 0] : [1.25, 1.00, 0], si > 0 ? [1.20, .95, 0] : [1.55, -1.30, 0]); B.eR[0] = lerp(B.eR[0], lerp(si > 0 ? .75 : 1.25, .12, x.e), x.c); L('wr', x, .15, 1.62); L('tw', x, si * 1.45, si * 1.70); L('dua', x, si > 0 ? 0 : .9, 0); B.aL = R('aL', x, [.9, si > 0 ? -.2 : .4, 0], [-.35, .75, 0]); B.eL[0] = lerp(B.eL[0], .9, x.c); B.hL[0] = lerp(B.hL[0], .62 * si, x.c); B.hR[0] = lerp(B.hR[0], -.62 * si, x.c); B.kL[0] = lerp(B.kL[0], .65, x.c); B.kR[0] = lerp(B.kR[0], .55, x.c); B.dy -= .11 * x.c; B.tilt *= 1 - x.c * .6; }
  else if (a.name === 'belah') { const x = { e: W(.36, .54), c: W(0, .26) * (1 - W(.80, 1)) }; B.w = R('w', x, [-.34, -.10, 0], [.78, .06, 0]); B.aR = R('aR', x, [2.75, .12, 0], [.82, .20, 0]); B.eR[0] = lerp(B.eR[0], lerp(1.15, .16, x.e), x.c); L('wr', x, .10, 1.30); L('tw', x, 0, 0); L('dua', x, 1, 1); B.hL[0] = lerp(B.hL[0], .85, x.c); B.kL[0] = lerp(B.kL[0], 1.05, x.c); B.hR[0] = lerp(B.hR[0], -.45, x.c); B.kR[0] = lerp(B.kR[0], .75, x.c); B.dy -= lerp(.02, .22, x.e) * x.c; B.n[0] = lerp(B.n[0], .1, x.c); B.tilt *= 1 - x.c * .8; }
  else if (a.name === 'luncur') { const x = { e: W(.36, .56), c: W(0, .24) * (1 - W(.82, 1)) }; B.w = R('w', x, [.34, -1.05 * si, 0], [-.10, .95 * si, 0]); B.aR = R('aR', x, si > 0 ? [-.35, -.55, 0] : [1.05, .95, 0], si > 0 ? [2.35, .55, 0] : [2.30, -.95, 0]); B.eR[0] = lerp(B.eR[0], lerp(.55, .14, x.e), x.c); L('wr', x, si > 0 ? 2.35 : 2.0, 1.25); L('tw', x, si * 2.4, si * 2.3); L('dua', x, si > 0 ? 0 : .8, si > 0 ? .75 : 0); B.aL = R('aL', x, [.8, .1, 0], [-.4, .7, 0]); B.hL[0] = lerp(B.hL[0], .7, x.c); B.kL[0] = lerp(B.kL[0], lerp(1.05, .5, x.e), x.c); B.hR[0] = lerp(B.hR[0], -.55, x.c); B.kR[0] = lerp(B.kR[0], .6, x.c); B.dy -= lerp(.20, .08, x.e) * x.c; B.tilt *= 1 - x.c * .8; }
  else if (a.name === 'gerhana') { const x = { e: W(.60, .69), c: W(0, .16) * (1 - W(.90, 1)) }, g = Math.sin(m.t * 53) * .012 * W(.2, .55) * (1 - x.e); B.w = R('w', x, [-.16 + g, 0, 0], [.80, 0, 0]); B.aR = R('aR', x, [2.78 + g, .14, 0], [.78, .20, 0]); B.eR[0] = lerp(B.eR[0], lerp(.42, .16, x.e), x.c); L('wr', x, 1.62, 1.22); L('tw', x, 0, 0); L('dua', x, 1, 1); B.n = R('n', x, [-.50, 0, 0], [.12, 0, 0]); B.hL = R('hL', x, [.22, .22, 0], [1.05, .14, 0]); B.kL[0] = lerp(B.kL[0], lerp(.30, 1.35, x.e), x.c); B.hR = R('hR', x, [-.12, -.24, 0], [-.55, -.10, 0]); B.kR[0] = lerp(B.kR[0], lerp(.22, .95, x.e), x.c); B.dy -= lerp(.03, .30, x.e) * x.c; B.tilt *= 1 - x.c; }
  else if (a.name === 'kelebat') { const x = { e: 1, c: W(0, .06) * (1 - W(.55, 1)) }; B.w = R('w', x, [.62, .5, 0], [.62, .5, 0]); B.aR = R('aR', x, [.55, -1.0, 0], [.55, -1.0, 0]); B.eR[0] = lerp(B.eR[0], .2, x.c); L('wr', x, 2.3, 2.3); L('tw', x, 1.6, 1.6); B.aL = R('aL', x, [-.6, .5, 0], [-.6, .5, 0]); B.hL[0] = lerp(B.hL[0], 1.1, x.c); B.kL[0] = lerp(B.kL[0], 1.1, x.c); B.hR[0] = lerp(B.hR[0], -.75, x.c); B.kR[0] = lerp(B.kR[0], .5, x.c); B.dy -= .16 * x.c; }
}
export class Candrasa extends Pahlawan { constructor(b, s, m) { super(b, s, m, { type: 'candrasa', sets: SET_CANDRASA, sipil: ['#3c4358', '#22242c', '#cfd3da'], badan, alat: pedang, kain: { L: .80, W0: .66, W1: 1.34, lingkar: 2.05, rx: .169, rz: .126, y: .936, motif: 2 }, cahaya: [.62, .92, 2.1], gerak: { lari: 13.5, ngebut: 50, terbang: 40, melesat: 250, renang: 70, kilau: PERAK }, ...kuasa }); } }
