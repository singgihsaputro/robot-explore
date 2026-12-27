// Stadion Utama GBK: tribun berundak yang bisa dinaiki, lorong dari gerbang ke lapangan, selasar bertiang, dan atap temu gelang. Juga panggung konser serta letak tiap kursi untuk penontonnya (dipakai konser.js).
// Bentuknya tafsir sendiri dari denah peta dan ciri umum bangunannya. Koordinat relatif ke titik tengah lapangan: +x timur, +z selatan; panggung di ujung selatan.
import { S, GELANG } from './worker.js';
import { kit, geser, G, C } from './kawasan.js';

const TAU = Math.PI * 2, { cos, sin, hypot, min, max, abs } = Math, lp = (a, b, k) => a + (b - a) * k;
export const GBK = { x: GELANG.x, z: GELANG.z, A: 126, B: 147, H: 44, alas: .35 };
/** baris kursi: [jari-jari x dan z tepi dalam, x dan z tepi luar, tinggi pijakan]; tribun bawah 33 baris lalu tribun atas 35 baris */
export const BARIS = [];
for (let i = 0; i < 33; i++) BARIS.push([54 + i * .85, 76 + i * .82, 54.85 + i * .85, 76.82 + i * .82, 2.2 + i * .352]);
for (let i = 0; i < 35; i++) BARIS.push([85 + i * .86, 106 + i * .86, 85.86 + i * .86, 106.86 + i * .86, 16.5 + i * .486]);
export const NB = 33;                              // banyaknya baris tribun bawah
/** gerbang: sudut di elips; lorongnya lurus dari selasar ke tepi lapangan */
export const LORONG = 6.4, GERBANG = [-90, -47, -133, 0, 180, 56, 124].map((d) => { const a = d / 360 * TAU, x = 54 * cos(a), z = 76 * sin(a), nx = cos(a) / 54, nz = sin(a) / 76, l = hypot(nx, nz); return { a, x, z, nx: nx / l, nz: nz / l }; });
/** jarak ke samping dari sumbu lorong; NaN kalau titiknya bukan di sisi gerbang itu */
const samping = (g, x, z) => (x - g.x) * g.nx + (z - g.z) * g.nz < -4 ? NaN : (z - g.z) * g.nx - (x - g.x) * g.nz;
export const diLorong = (x, z, m = 0) => GERBANG.some((g) => abs(samping(g, x, z)) < LORONG / 2 + m);
/** tangga dari lapangan ke baris pertama, dua di tiap gerbang selain yang di belakang panggung: titik di pagar depan, arah naik, setengah lebar */
export const TANGGA = GERBANG.filter((g) => g.z < 45).flatMap((g) => [-1, 1].map((s) => { const a = g.a + s * 5.2 / hypot(54 * sin(g.a), 76 * cos(g.a)), x = 54 * cos(a), z = 76 * sin(a), nx = cos(a) / 54, nz = sin(a) / 76, l = hypot(nx, nz); return { x, z, nx: nx / l, nz: nz / l, w: 1.3 }; }));
/** tangga terdekat: q jarak dari pagar ke luar, s ke samping; null kalau jauh */
const T0 = { f: null, q: 0, s: 0 }, diTangga = (x, z, m = 0, dalam = 3, luar = .1) => { for (const f of TANGGA) { const dx = x - f.x, dz = z - f.z, q = dx * f.nx + dz * f.nz; if (q < -dalam - m || q > luar) continue; const s = dz * f.nx - dx * f.nz; if (abs(s) < f.w + m) { T0.f = f; T0.q = q; T0.s = s; return T0; } } return null; }, tinggiTangga = (q) => .35 + .30834 * (max(0, min(5, Math.floor((q + 3) / .5))) + 1);
/** kursi yang tertutup panggung */
const tertutup = (x, z) => z > 45 && abs(x) < 39;

/** baris (pecahan) di titik x, z untuk elips X,Z yang melebar a,b tiap baris */
const cari = (x, z, X, Z, a, b) => { let s = 0; for (let i = 0; i < 6; i++) { const p = X + a * s, q = Z + b * s, u = x / p, v = z / q, f = u * u + v * v - 1; s += f / (2 * (u * u * a / p + v * v * b / q) || 1); } return s; };
/** kaki dan badan di tribun: undakan dihitung langsung dari rumusnya, bukan dari sel tabrakan, supaya bisa dinaiki baris demi baris. t.bolong = sel yang pijakannya sudah runtuh */
export const UNDAK = {
  /** tinggi pijakan (h) dan sisi bawahnya (b) di titik ini; null kalau bukan tribun */
  di(t, x, z) {
    const e = (x / 54) ** 2 + (z / 76) ** 2; if (e < 1) { if (e > .8 && diTangga(x, z)) { o.h = tinggiTangga(T0.q); o.b = -1; return o; } return null; }
    if ((x / 115.1) ** 2 + (z / 136.1) ** 2 > 1 || t.bolong?.has((Math.floor(x) + 2048) * 4096 + Math.floor(z) + 2048)) return null; let i = Math.floor(cari(x, z, 54, 76, .85, .82)), h; if (i < NB) { if (i < 0) return null; const l = diLorong(x, z); if (l && i < 8) return null; h = BARIS[i][4]; o.b = l ? 4.2 : h - 1; } else { i = Math.floor(cari(x, z, 85, 106, .86, .86)); if (i < 0 || i > 34) return null; h = BARIS[NB + i][4]; o.b = h - 1; } o.h = h; return o;
  },
  lantai(t, x, z, y) { const q = this.di(t, x, z); return q && q.h <= y ? q.h : -1e9; },
  isi(t, x, y, z) { const q = this.di(t, x, z); return !!q && y < q.h && y > q.b; },
  /** dorong badan ke arah lapangan sampai undakan di bawahnya cukup rendah untuk dilangkahi */
  dorong(t, x, z, r, y0, y1, st) {
    if (diTangga(x, z, r) && tinggiTangga(T0.q) > y0 + st && abs(T0.s) > T0.f.w - .1 && T0.q < -.1) { const k = Math.sign(T0.s); return { nx: -T0.f.nz * k, nz: T0.f.nx * k, d: T0.f.w + r - abs(T0.s) }; } // sisi tangga
    let nx = x / (54 * 54), nz = z / (76 * 76); const l = hypot(nx, nz); if (l < 1e-6) return null; nx /= l; nz /= l; const q = this.di(t, x + nx * r, z + nz * r) || this.di(t, x + nx * r * .5, z + nz * r * .5) || this.di(t, x, z); if (!q || q.h <= y0 + st || q.b > y1) return null;
    const atas = q.h > 16, [X, Z, a, b, y, dy] = atas ? [85, 106, .86, .86, 16.5, .486] : [54, 76, .85, .82, 2.2, .352], c = max(0, Math.ceil((y0 + st - y) / dy + 1e-6)), d = (cari(x + nx * r, z + nz * r, X, Z, a, b) - c) * .85; return d > 0 ? { nx: -nx, nz: -nz, d: min(d, r + 1) } : null;
  },
};
const o = { h: 0, b: 0 };

const el = (X, Z, y, n, a0 = 0) => ({ y, p: Array.from({ length: n }, (_, i) => [cos(a0 + i / n * TAU) * X, sin(a0 + i / n * TAU) * Z]) });
/** bagian ruas A-B (0..1) yang tidak dilewati lorong */
function sisa(A, B, potong) {
  let R = [[0, 1]]; for (const g of potong === 2 ? [...GERBANG, ...TANGGA] : GERBANG) { const w = g.w || LORONG / 2, a = samping(g, ...A), b = samping(g, ...B); if (a !== a || b !== b || a > w && b > w || a < -w && b < -w) continue; const t = (s) => abs(b - a) < 1e-6 ? 0 : (s - a) / (b - a), k0 = max(0, min(t(-w), t(w))), k1 = min(1, max(t(-w), t(w))); R = R.flatMap(([p, q]) => [[p, min(q, k0)], [max(p, k1), q]]).filter(([p, q]) => q - p > .004); } return R;
}
/** pita melingkar antara dua elips; f(A,B,C,D) empat sudut [x,z]: dalam awal, luar awal, luar akhir, dalam akhir */
function pita(X0, Z0, X1, Z1, n, potong, f) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, A = [cos(a) * X0, sin(a) * Z0], D = [cos(b) * X0, sin(b) * Z0], B = [cos(a) * X1, sin(a) * Z1], E = [cos(b) * X1, sin(b) * Z1]; const R = potong ? sisa(A, D, potong) : null; if (!R || R.length === 1 && R[0][0] === 0 && R[0][1] === 1) { f(A, B, E, D, i); continue; } const Q = sisa(B, E, potong); R.forEach(([p, q], j) => { const [r, s] = Q[min(j, Q.length - 1)] || [p, q], m = (U, V, k) => [lp(U[0], V[0], k), lp(U[1], V[1], k)]; f(m(A, D, p), m(B, E, r), m(B, E, s), m(A, D, q), i); }); } }

/** gaya kursi (S.SEAT): 0 sandaran di dinding undak, 1 pijakan, 2 kain penutup, 3 versi jauh */
export function gelora(B, t, d) {
  const k = kit(B, t, d), atas = (A, E, F, D, y, st, sd) => k.bidang([A[0], y, A[1]], [E[0], y, E[1]], [F[0], y, F[1]], [D[0], y, D[1]], st, sd), tegak = (A, D, y0, y1, st, sd) => k.bidang([A[0], y0, A[1]], [A[0], y1, A[1]], [D[0], y1, D[1]], [D[0], y0, D[1]], st, sd), tutup = (A) => tertutup(...A);
  k.tutup(el(54, 76, 0, d ? 64 : 40).p, GBK.alas, S.FIELD, d ? 1 : 0); // dekat: lantai pelindung rumput
  const luar = (y) => [118 + 8 * y / 33, 139 + 8 * y / 33], LT = [0, 8, 16.2, 24.4, 33.4];
  if (!d) { // dari jauh: kerucut halus dan pita lantai
    k.loft([el(115, 136, 33.5, 40), el(85, 106, 16.5, 40), el(82, 103, 13.9, 40), el(54, 76, 2.2, 40), el(54, 76, 0, 40)], S.SEAT, 3);
    for (let i = 0; i < 4; i++) { const a = luar(LT[i] + 1.2), b = luar(LT[i + 1]), c = luar(LT[i]); k.loft([el(...c, LT[i], 40), el(...a, LT[i] + 1.2, 40)], G.CAT, C.putih); k.loft([el(a[0] - 2.5, a[1] - 2.5, LT[i] + 1.2, 40), el(b[0] - 2.5, b[1] - 2.5, LT[i + 1], 40)], G.SOROT, C.arang); }
    k.loft([el(126, 147, 33.4, 40), el(126, 147, 34.6, 40), el(115, 136, 34.6, 40), el(115, 136, 33.5, 40)], G.CAT, C.putih); k.loft([el(129, 150, 37.5, 40), el(108, 129, 44, 40), el(64, 85, 42, 40), el(64, 85, 41, 40), el(108, 129, 42.4, 40), el(129, 150, 36.2, 40), el(129, 150, 37.5, 40)], G.CAT, C.putih);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; k.pipa([cos(a) * 124, 33, sin(a) * 145], [cos(a) * 127, 37, sin(a) * 148], .6, .5, G.CAT, C.abu, 3); } return;
  }
  // ---------- tribun ----------
  const NS = 60; k.bidang.n = 0;
  pita(54, 76, 54, 76, NS * 2, 2, (A, E, F, D) => tegak(A, D, 0, 3.1, G.CAT, C.arang)); // pagar depan, setinggi dada penonton baris pertama
  pita(54, 76, 54.25, 76.25, NS, 2, (A, E, F, D) => atas(A, E, F, D, 3.1, G.CAT, C.putih));
  for (const f of TANGGA) { const q = k.sub(f.x, f.z, Math.atan2(-f.nx, f.nz)); for (let i = 0; i < 6; i++) q.kotak(0, 0, -2.75 + i * .5, f.w * 2, .35 + .30834 * (i + 1), .5, S.SEAT, 4); for (const s of [-1, 1]) { const x = s * (f.w + .03); q.pipa([x, 1.45, -2.95], [x, 3.15, -.1], .028, .028, S.SEAT, 5, 5); q.pipa([x, 1.0, -2.95], [x, 2.7, -.1], .018, .018, S.SEAT, 5, 4); for (const e of [0, .5, 1]) q.pipa([x, .35 + 1.75 * e, -2.95 + 2.85 * e], [x, 1.45 + 1.7 * e, -2.95 + 2.85 * e], .028, .028, S.SEAT, 5, 5); } } // tangga lapangan ke tribun
  BARIS.forEach(([X0, Z0, X1, Z1, y], i) => { const cut = i < 8, y2 = i === NB - 1 ? 13.9 : i === BARIS.length - 1 ? 34.6 : BARIS[i + 1][4]; pita(X0, Z0, X1, Z1, NS, cut, (A, E, F, D) => { const q = tutup(E) && tutup(F) ? 2 : 1; atas(A, E, F, D, y, S.SEAT, q); tegak(E, F, y, y2, i === BARIS.length - 1 ? G.CAT : S.SEAT, i === BARIS.length - 1 ? C.putih : q === 2 ? 2 : 0); }); });
  // jalan keliling di antara dua tribun, dinding tribun atas dengan pintu, dan pagarnya
  pita(82.05, 103.06, 85, 106, NS, 0, (A, E, F, D) => { atas(A, E, F, D, 13.9, G.CAT, C.abu); tegak(E, F, 13.9, 17.5, G.CAT, C.krem); }); pita(85, 106, 85.22, 106.22, NS, 0, (A, E, F, D) => atas(A, E, F, D, 17.5, G.CAT, C.putih));
  for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU, x = cos(a) * 84.9, z = sin(a) * 105.9, r = Math.atan2(cos(a) / 85, -sin(a) / 106); if (tertutup(x, z)) continue; const q = k.sub(x, z, r); q.kotak(0, 13.9, .2, 2.6, 2.3, .3, G.SOROT, C.arang); q.kotak(0, 16.2, .28, 3.0, .24, .5, G.NEON, C.putih); // pintu
    for (let j = 0; j < 7; j++) q.kotak(3.4 + j * .44, 13.9, .72, .44, .37 * (j + 1), 1.1, G.CAT, C.abu); } // tangga ke tribun atas
  // dinding belahan tribun di tiap lorong, langit-langit, lampu, dan ambang gerbangnya
  for (const g of GERBANG) {
    const L = 7.2, T = 50.5, w = LORONG / 2, P = (q, s) => [g.x + g.nx * q - g.nz * s, g.z + g.nz * q + g.nx * s], ti = (q) => 2.2 + q * .414;
    for (const s of [-w, w]) { const a = P(-.05, s), b = P(L, s), e = P(T, s); k.bidang([a[0], 0, a[1]], [a[0], 3.1, a[1]], [b[0], ti(L) + 1.1, b[1]], [b[0], 0, b[1]], G.CAT, C.krem); const m = 8; for (let j = 0; j < m; j++) { const u = P(lp(L, T, j / m), s), v = P(lp(L, T, (j + 1) / m), s); tegak(u, v, 0, 4.2, G.CAT, j % 2 ? C.krem : C.putih); } void e; }
    { const a = P(L, -w), b = P(L, w); tegak(a, b, 4.2, ti(L) + 1.1, G.CAT, C.ungu); for (let j = 0; j < 8; j++) { const q0 = lp(L, T, j / 8), q1 = lp(L, T, (j + 1) / 8); atas(P(q0, -w), P(q1, -w), P(q1, w), P(q0, w), 4.2, G.CAT, C.abu); const c = P((q0 + q1) / 2, 0); k.sub(c[0], c[1], Math.atan2(g.nz, g.nx)).kotak(0, 4.02, 0, 3.2, .14, .5, G.NEON, C.putih); } }
    for (let j = 0; j < 12; j++) { const q0 = lp(-.5, T + 2, j / 12), q1 = lp(-.5, T + 2, (j + 1) / 12); atas(P(q0, -w), P(q1, -w), P(q1, w), P(q0, w), GBK.alas + .012, G.CAT, C.arang); } // lantai lorong
    { const a = P(T + 2, -w), b = P(T + 2, w), a1 = P(T + 5.2, -w), b1 = P(T + 5.2, w); k.bidang([a[0], GBK.alas, a[1]], [a1[0], .02, a1[1]], [b1[0], .02, b1[1]], [b[0], GBK.alas, b[1]], G.CAT, C.arang); } // landai masuk
  }
  // ---------- selasar luar ----------
  const NK = 72; for (let i = 0; i < 4; i++) {
    const y = LT[i], y1 = LT[i + 1], [X, Z] = luar(y), [X1, Z1] = luar(y + 1.15), atap = i === 3, dl = i === 3 ? 108 : 104, dz = dl + 21;
    if (i) { pita(dl, dz, X + .5, Z + .5, NK, 0, (A, E, F, D) => { atas(A, E, F, D, y, G.CAT, C.abu); atas(A, E, F, D, y - .55, G.CAT, C.putih); tegak(E, F, y - .55, y, G.CAT, C.putih); }); pita(X + .25, Z + .25, X1 + .25, Z1 + .25, NK, 0, (A, E, F, D) => k.bidang([A[0], y, A[1]], [E[0], y + 1.15, E[1]], [F[0], y + 1.15, F[1]], [D[0], y, D[1]], G.CAT, C.putih)); }
    if (!atap) pita(dl, dz, dl, dz, NK, i === 0, (A, E, F, D, j) => tegak(A, D, i ? y : 0, y1 - .55, G.CAT, i === 0 ? j % 3 ? C.krem : C.merah : j % 4 ? C.putih : C.arang)); // dinding dalam dengan pintu loket
    if (!atap) for (let j = 0; j < NK; j += 2) { const a = (j + .5) / NK * TAU; k.sub(cos(a) * (X * .5 + dl * .5), sin(a) * (Z * .5 + dz * .5), a).kotak(0, y1 - .74, 0, .28, .16, 3.4, G.NEON, C.putih); } // lampu langit-langit
    if (i === 0) for (const g of GERBANG) { const w = LORONG / 2, T = 50.5, a = [g.x + g.nx * T + g.nz * w, g.z + g.nz * T - g.nx * w], b = [g.x + g.nx * T - g.nz * w, g.z + g.nz * T + g.nx * w]; tegak(a, b, 4.2, y1 - .55, G.CAT, C.ungu); }
  }
  pita(104, 125, 116, 137, NK, 0, (A, E, F, D) => k.bidang([A[0], 26.4, A[1]], [E[0], 33, E[1]], [F[0], 33, F[1]], [D[0], 26.4, D[1]], G.CAT, C.abu)); // perut tribun atas
  pita(115, 136, 126.6, 147.6, NK, 0, (A, E, F, D) => { atas(A, E, F, D, 33.5, G.CAT, C.abu); tegak(E, F, 32.7, 34.9, G.CAT, C.putih); });
  for (let i = 0; i < NK; i++) { // tiang miring dari tanah sampai penyangga atap
    const a = (i + .5) / NK * TAU, c = cos(a), s = sin(a), nx = c / 122, nz = s / 143, l = hypot(nx, nz), n = [nx / l, nz / l], u = [-n[1], n[0]], P = (q, y, w, dl) => { const [X, Z] = luar(y); return [c * X + n[0] * dl + u[0] * w * q, y, s * Z + n[1] * dl + u[1] * w * q]; };
    if (diLorong(c * 118, s * 139, 1.6)) continue; const Y = [0, 16.2, 33.4]; for (let j = 0; j < 2; j++) { const y0 = Y[j], y1 = Y[j + 1], w = .42, e = [1.5, 1.1, .8]; for (const [q0, d0, d1, q1, e0, e1] of [[-1, e[j], e[j + 1], 1, e[j], e[j + 1]], [-1, -1.2, -1.2, -1, e[j], e[j + 1]], [1, e[j], e[j + 1], 1, -1.2, -1.2]]) k.bidang(P(q0, y0, w, d0), P(q0, y1, w, d1), P(q1, y1, w, e1), P(q1, y0, w, e0), G.CAT, C.putih); }
    const b = P(0, 34.6, 0, -.6); k.pipa(b, [c * 128, 37, s * 149], .30, .24, G.CAT, C.abu, 4); k.pipa(b, [c * 118, 39.6, s * 139], .24, .18, G.CAT, C.abu, 4);
  }
  const { titik, bawah, atas: tinggi } = MAHKOTA;
  for (let i = 1; i < titik.length; i++) {
    const [x, z] = titik[i - 1], [u, v] = titik[i];
    const w = hypot(u - x, v - z), q = k.sub((x + u) / 2, (z + v) / 2, Math.atan2(z - v, x - u));
    q.kotak(0, bawah - .72, .52, w + .04, tinggi - bawah + 1.35, .76, G.CAT, C.hitam);
    q.kotak(0, bawah - .54, .02, w, .08, .16, G.NEON, C.ungu);
    if (i % 4 === 0 || i === 1) {
      const a = Math.atan2(i === 1 ? x / 51 : u / 51, i === 1 ? z / 55 : v / 55);
      k.pipa([51 * sin(a), tinggi, 55 * cos(a)], [65 * sin(a), 41.4, 86 * cos(a)], .28, .42, G.CAT, C.arang, 4);
    }
  }
  // ---------- atap temu gelang ----------
  const R0 = [129, 150, 37.5], R1 = [108, 129, 44], R2 = [64, 85, 42]; for (const [a, b, m] of [[R0, R1, 2], [R1, R2, 4]]) for (let j = 0; j < m; j++) { const q = (e) => a.map((v, i) => lp(v, b[i], e)), u = q(j / m), v = q((j + 1) / m); pita(u[0], u[1], v[0], v[1], NK, 0, (A, E, F, D) => { k.bidang([A[0], u[2], A[1]], [E[0], v[2], E[1]], [F[0], v[2], F[1]], [D[0], u[2], D[1]], S.CANOPY, 8); }); }
  pita(129, 150, 129, 150, NK, 0, (A, E, F, D) => tegak(A, D, 36.2, 37.6, G.CAT, C.putih)); pita(64, 85, 64, 85, NK, 0, (A, E, F, D) => tegak(A, D, 40.4, 42.1, G.CAT, C.putih));
  for (let i = 0; i < NK; i++) { const a = i / NK * TAU, c = cos(a), s = sin(a), P = (e, y) => [c * e, y, s * (e + 21)]; k.bidang(P(128, 36.4), P(128, 37.2), P(108, 43.6), P(108, 41.8), G.CAT, C.abu); k.bidang(P(108, 41.8), P(108, 43.6), P(64.3, 41.8), P(64.3, 40.5), G.CAT, C.abu); }
  for (const [X, y] of [[118, 39.4], [96, 41.3], [80, 40.8]]) pita(X, X + 21, X, X + 21, NK, 0, (A, E, F, D) => tegak(A, D, y, y + .7, G.CAT, C.abu));
}

// ---------- panggung ----------
/** ukuran panggung, dipakai juga oleh konser.js */
export const PANGGUNG = {
  y: 2.2, depan: 39, belakang: 57, lebar: 24, sayap: 35, atap: 20.6,
  layar: { x: 0, z: 55.6, w: 30, y0: 2.6, y1: 19.6 },
  sisi: { x: 26.4, z: 51.5, w: 17.4, y0: 2.8, y1: 19.3, putar: -.32 },
  tengah: { x: 39, z: -22, w: 6.4, y0: 8.4, y1: 12.6 },
};
/** Layar di bibir atap selatan. Rangka dan gambar mengikuti busur yang sama. */
export const MAHKOTA = { bawah: 29, atas: 41, titik: Array.from({ length: 41 }, (_, i) => {
  const a = (i / 40 - .5) * 2.04; return [-51 * sin(a), 55 * cos(a)];
}) };
/** Satu keliling tanpa sambungan di simpang Y. Ujung lorong tetap terbuka ke panggung utama. */
const kiri = [[-12, PANGGUNG.depan], [-4, 33], [-4, 8], [-9, 4], [-20, -3], [-22, -.5], [-34, -9], [-25, -21], [-13, -12.5], [-15, -10], [-7, -5.5]];
export const JALUR = [...kiri, [0, -9], ...kiri.slice().reverse().map(([x, z]) => [-x, z])];
const pagar = geser(JALUR, 1.55), batas = geser(JALUR, 2.25);
// Sambungan dengan pagar depan, tepat di kedua sisi mulut lorong.
pagar[0] = [-9.6, PANGGUNG.depan - 3.2];
pagar[pagar.length - 1] = [9.6, PANGGUNG.depan - 3.2];
function dekatJalur(x, z) {
  if (abs(x) > 38 || z < -25) return false;
  let di = false;
  for (let i = 0, j = batas.length - 1; i < batas.length; j = i++) {
    const [a, b] = batas[i], [c, d] = batas[j];
    if ((b > z) !== (d > z) && x < a + (z - b) * (c - a) / (d - b)) di = !di;
  }
  return di;
}
/** rangka baja: balok dari a ke b, lebar s */
export function rangka(k, a, b, s = .8, sel = 1.9) {
  const D = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...D), f = D.map((v) => v / L), up = abs(f[1]) > .9 ? [1, 0, 0] : [0, 1, 0], u = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]], l = hypot(...u); u.forEach((v, i) => { u[i] = v / l; }); const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], h = s / 2, P = (q, i, j) => [0, 1, 2].map((e) => a[e] + f[e] * q + u[e] * h * i + v[e] * h * j), K = [[-1, -1], [1, -1], [1, 1], [-1, 1]], n = max(1, Math.round(L / sel));
  for (const [i, j] of K) k.pipa(P(0, i, j), P(L, i, j), .055, .055, G.CAT, C.arang, 3);
  for (let m = 0; m < n; m++) K.forEach((q, i) => { const r = K[(i + 1) % 4], z = (m + i) % 2; k.pipa(P(L * (m + (z ? 1 : 0)) / n, ...q), P(L * (m + (z ? 0 : 1)) / n, ...r), .03, .03, G.CAT, C.arang, 3); });
}
/** deretan pengeras suara yang menggantung melengkung */
const jajar = (k, x, z, y, n, a, w = 1.35) => { let py = y, pz = 0, m = .02; const q = k.sub(x, z, a); for (let i = 0; i < n; i++) { q.kotak(0, py - .37, pz, w, .35, .75, G.CAT, C.hitam); py -= .39 * cos(m); pz += .39 * sin(m); m += .055; } };
/** garis lampu di bibir panggung */
const neon = (k, p, y) => { k.dinding(p, y - .15, y - .05, G.NEON, C.ungu); k.dinding(p, y * .5, y * .5 + .05, G.NEON, C.ungu); };
/** panggung utama; t berpusat di (0, 48) dari tengah lapangan */
export function panggung(B, t, d) {
  const k = kit(B, t, d, 0, 0, -48), p = PANGGUNG, kot = (x0, x1, z0, z1, y0, y1, sd = C.hitam) => k.kotak((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, G.CAT, sd);
  const deck = [[p.lebar, p.belakang], [-p.lebar, p.belakang], [-p.lebar, p.depan], [p.lebar, p.depan]]; k.dinding(deck, 0, p.y, G.CAT, C.hitam); k.tutup(deck, p.y, S.FIELD, 2); neon(k, deck.map(([x, z]) => [x * 1.001, z > 50 ? z : z - .03]), p.y); const L = p.layar, H = p.sisi;
  kot(L.x - L.w / 2 - .5, L.x + L.w / 2 + .5, L.z + .1, L.z + 1.1, p.y, L.y1 + .5); // kotak layar belakang
  for (const s of [-1, 1]) { const q = k.sub(s * H.x, H.z, s * H.putar); q.kotak(0, H.y0 - .5, .62, H.w + 1, H.y1 - H.y0 + 1, .9, G.CAT, C.hitam); if (d) for (const e of [-1, 1]) q.kotak(e * (H.w / 2 - .8), 0, .7, .5, H.y0 - .5, .5, G.CAT, C.arang); }
  if (!d) { for (const x of [-25, 25]) for (const z of [p.depan + 1, p.belakang]) k.kotak(x, 0, z, .8, p.atap, .8, G.CAT, C.arang); kot(-26, 26, p.depan - .5, p.belakang + 1, p.atap, p.atap + 1.2, C.arang); return; }
  for (const s of [-1, 1]) { kot(s > 0 ? p.lebar : -p.sayap, s > 0 ? p.sayap : -p.lebar, 44, 55, 0, 1.75); for (let i = 0; i < 6; i++) { const z = 44 - .32 * (i + 1); kot(s * 29 - 2, s * 29 + 2, z, z + .32, 0, 1.75 - .29 * (i + 1), C.arang); } }
  // menara dan rangka atap
  const X = [-25.4, 25.4], Z = [p.depan + .6, p.belakang + .8]; for (const x of X) for (const z of [...Z, 48]) rangka(k, [x, .2, z], [x, p.atap, z]); for (const z of [...Z, 44.5, 50.5]) rangka(k, [X[0], p.atap, z], [X[1], p.atap, z]); for (const x of [...X, -8.4, 8.4]) rangka(k, [x, p.atap, Z[0]], [x, p.atap, Z[1]]);
  k.kotak(0, p.atap + .6, 48.7, 53, .12, 19.4, G.CAT, C.hitam); for (const x of X) for (const z of Z) k.kotak(x, 0, z, 2.6, .5, 2.6, G.CAT, C.hitam);
  for (const s of [-1, 1]) { jajar(k, s * 16.4, p.depan + .6, 20.2, 21, Math.PI, 1.55); jajar(k, s * 25.4, p.depan + .6, 20.2, 18, Math.PI - s * .45, 1.2); for (let i = 0; i < 7; i++) k.kotak(s * (12.8 + i * 1.7), GBK.alas, p.depan - 1.1, 1.3, .95, .9, G.CAT, C.hitam); } // pengeras dan bas
  for (let i = 0; i < 9; i++) if (abs(i - 4) > .5) k.kotak((i - 4) * 5, p.y, p.depan + .5, .7, .28, .5, G.CAT, C.hitam); // monitor lantai
  // Deret lampu di atas layar utama.
  for (let i = -6; i <= 6; i++) {
    k.kotak(i * 1.3, p.atap + .72, 40, .88, .62, .7, G.CAT, C.hitam);
    k.kotak(i * 1.3, p.atap + .8, 39.62, .55, .44, .1, G.NEON, i % 3 ? C.merahMuda : C.putih);
  }
  // pagar pembatas di depan panggung
  for (let i = 0; i < 24; i++) { const x = -27.6 + i * 2.4; if (abs(x) < 10.8) continue; k.kotak(x, GBK.alas, p.depan - 3.2, 2.36, 1.05, .06, G.CAT, C.arang); }
}
/** jalan ke tengah lapangan, panggung bercabang, menara suara, dan meja pengatur; t berpusat di (0, -4) */
export function tengah(B, t, d) {
  const k = kit(B, t, d, 0, 0, 4), p = PANGGUNG, a = GBK.alas;
  k.dinding(JALUR, a, p.y, G.CAT, C.hitam); k.tutup(JALUR, p.y, S.FIELD, 3);
  neon(k, geser(JALUR, .035), p.y);
  if (d) for (let i = 1; i < JALUR.length; i++) {
    const [x, z] = JALUR[i - 1], [u, v] = JALUR[i], L = hypot(u - x, v - z);
    const q = k.sub(x, z, Math.atan2(v - z, u - x)), n = Math.ceil(L / 2.1);
    for (let j = 0; j < n; j++) q.kotak((j + .5) * L / n, p.y - .55, -.04, L / n * .48, .12, .09, G.NEON, C.putih);
    const [x0, z0] = pagar[i - 1], [x1, z1] = pagar[i];
    k.kotak((x0 + x1) / 2, a, (z0 + z1) / 2, hypot(x1 - x0, z1 - z0), 1.05, .06, G.CAT, C.arang, Math.atan2(z1 - z0, x1 - x0));
  }
  for (const s of [-1, 1]) { const T = p.tengah, x = s * T.x; if (d) { for (const e of [-1, 1]) for (const f of [-1, 1]) rangka(k, [x + e * 1.5, a, T.z + f * 1.2], [x + e * 1.5, 14.6, T.z + f * 1.2], .45, 1.5); jajar(k, x, T.z - 1.6, 14.2, 7, 0, 1.1); k.kotak(x, 14.6, T.z, 4.2, .16, 3.4, G.CAT, C.hitam); k.kotak(x, a, T.z, 4.6, .6, 3.8, G.CAT, C.hitam); } k.kotak(x, T.y0 - .3, T.z + 1.9, T.w + .5, T.y1 - T.y0 + .6, .4, G.CAT, C.hitam); if (!d) k.kotak(x, 0, T.z, 2, 14, 2, G.CAT, C.arang); }
  k.kotak(0, a, -38, 11, .9, 7, G.CAT, C.arang); k.kotak(0, 4.3, -38, 11.6, .18, 7.6, G.CAT, C.hitam); for (const x of [-5.2, 5.2]) for (const z of [-41, -35]) k.kotak(x, a, z, .16, 4, .16, G.CAT, C.abu);
  if (d) { for (let i = 0; i < 3; i++) { k.kotak(-3.4 + i * 3.4, 1.25, -35.6, 2.6, .95, .9, G.CAT, C.hitam); k.kotak(-3.4 + i * 3.4, 2.2, -35.4, 1.2, .5, .06, G.NEON, C.ungu); }
  }
}

// ---------- letak penonton ----------
/** semua kursi yang terisi: f(x, y, z, hadap, baris, sudut); isi 0..1 = kepadatan */
export function kursi(isi, acak, f, b0 = 0, b1 = BARIS.length) {
  const N = 480; for (let b = b0; b < b1; b++) {
    const [X0, Z0, X1, Z1, y] = BARIS[b], X = (X0 + X1) / 2, Z = (Z0 + Z1) / 2; let px = X, pz = 0, l = 0, tj = .3; for (let i = 1; i <= N; i++) { const a = i / N * TAU, x = cos(a) * X, z = sin(a) * Z, e = hypot(x - px, z - pz); while (tj < l + e) { const k = (tj - l) / e, u = px + (x - px) * k, v = pz + (z - pz) * k, w = Math.atan2(v / Z, u / X); tj += .56; const g = ((w / TAU * 40) % 1 + 1) % 1; if (g < .055 || tertutup(u, v) || b < 9 && diLorong(u, v, .5) || b < NB && diTangga(u, v, -.55, 0, 30) || acak() > isi) continue; const q = .45 + .1 * b / 68, hx = -u * q + (0 - u) * (1 - q), hz = (44 - v) * (1 - q) - v * q; f(u, y, v, Math.atan2(hx, hz), b, w); } l += e; px = x; pz = z; }
  }
}
/** titik di lapangan boleh ditempati penonton */
export function bolehBerdiri(x, z) {
  const p = PANGGUNG; if ((x / 50.5) ** 2 + (z / 72.5) ** 2 > 1 || z > p.depan - 4.2 && abs(x) < 36 || z > 40) return false; if (dekatJalur(x, z)) return false; if (abs(x) < 7.4 && z < -32.6 && z > -43.4) return false; if (abs(abs(x) - p.tengah.x) < 3.4 && abs(z - p.tengah.z) < 3) return false; if (abs(z + 27.5) < 1.3 || abs(x) < 1.1 && z < -10 || diTangga(x, z, .3, 4.4)) return false; for (const g of GERBANG) { const dx = x - g.x, dz = z - g.z, q = -(dx * g.nx + dz * g.nz), s = abs(dz * g.nx - dx * g.nz); if (q < 9 && s < 3.4 + q * .1) return false; } return true;
}
