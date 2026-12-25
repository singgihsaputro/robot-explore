// Badan kendaraan jalan raya: kulit melengkung dari irisan melintang, lengkung roda, kaca, lampu, velg. Rancangan umum, bukan merek tertentu.
import * as THREE from 'three';
const PI = Math.PI, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// tanda bahan: 0 cat, 1 abu logam, 2 hitam kusam, 4 perak, 5 lampu depan, 6 kaca, 7 lampu belakang
const CAT = 0, ABU = 1, HTM = 2, PRK = 4, LMP = 5, KCA = 6, MRH = 7;
/** kurva halus lewat titik kunci [x, y] tanpa melewati batas */
const kurva = (K) => { const n = K.length, m = K.map((_, i) => { if (!i || i === n - 1) return 0; const a = (K[i][1] - K[i - 1][1]) / (K[i][0] - K[i - 1][0]), b = (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }); m[0] = (K[1][1] - K[0][1]) / (K[1][0] - K[0][0]); m[n - 1] = (K[n - 1][1] - K[n - 2][1]) / (K[n - 1][0] - K[n - 2][0]); return (x) => { if (x <= K[0][0]) return K[0][1]; if (x >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (K[i + 1][0] < x) i++; const h = K[i + 1][0] - K[i][0], t = (x - K[i][0]) / h, u = 1 - t; return K[i][1] * (1 + 2 * t) * u * u + m[i] * h * t * u * u + K[i + 1][1] * t * t * (3 - 2 * t) - m[i + 1] * h * t * t * u; }; };
class Jala {
  constructor(tipe, ringan) { this.F = []; this.tipe = tipe; this.rg = ringan; }
  /** satu muka; s = kelompok halus (0 = rata) */
  muka(k, s, ...v) { const [a, b, c] = v, d = v[3] || v[2], x = [d[0] - a[0] || c[0] - a[0], 0, 0], e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], e2 = v[3] ? [d[0] - b[0], d[1] - b[1], d[2] - b[2]] : [c[0] - b[0], c[1] - b[1], c[2] - b[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n); if (l < 1e-7) return; this.F.push({ k, s, v, n, u: n.map((q) => q / l) }); }
  /** muka dan cerminannya di sisi kiri */
  dua(k, s, ...v) { this.muka(k, s, ...v); const c = v.map((p) => [-p[0], p[1], p[2]]).reverse(); this.muka(k, s, ...c); }
  /** t = 1: rincian kecil, dilewati pada model jauh */
  kotak(k, x0, x1, y0, y1, z0, z1, t = 0) { if (t && this.rg) return this; const X = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; for (const q of [[1, 0, 3, 2], [4, 5, 6, 7], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2], [0, 1, 5, 4]]) this.muka(k, 0, ...q.map((i) => X[i])); return this; }
  /** benda putar terhadap sumbu x di (y, z); R = [[x, r, bahan], ...] */
  putar(R, y, z, n, s, a0 = 0) { const P = (x, r, i) => { const a = a0 + i / n * 2 * PI; return [x, y + Math.cos(a) * r, z + Math.sin(a) * r]; }; for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) this.dua(R[j][2], s, P(R[j][0], R[j][1], i), P(R[j][0], R[j][1], i + 1), P(R[j + 1][0], R[j + 1][1], i + 1), P(R[j + 1][0], R[j + 1][1], i)); }
  /** roda kiri dan kanan: ban, velg berjari, tromol */
  roda(x, r, z, w, jari = 5, n = 18) {
    if (this.rg) return this.putar([[x - w, r * .98, HTM], [x, r * .98, HTM], [x, r * .66, ABU], [x - .02, r * .3, PRK], [x - .02, 0, ABU]], r, z, 9, 0);
    const g = r * .66; this.putar([[x - w, r * .93, HTM], [x - w * .8, r, HTM], [x - w * .2, r, HTM], [x, r * .95, HTM], [x + .008, r * .80, HTM], [x - .004, g, PRK], [x - .035, g * .93, HTM], [x - .06, 0, HTM]], r, z, n, 9);
    const T = (a, q, dx) => [x + dx, r + Math.cos(a) * q, z + Math.sin(a) * q]; for (let i = 0; i < jari; i++) { const a = i / jari * 2 * PI + .3, b = .30, c = .17; this.dua(PRK, 0, T(a - b * 1.2, g * .24, -.004), T(a + b * 1.2, g * .24, -.004), T(a + c, g * .96, -.012), T(a - c, g * .96, -.012)); for (const s of [1, -1]) { const p = [T(a + s * b * 1.2, g * .24, -.004), T(a + s * c, g * .96, -.012), T(a + s * c, g * .96, -.04), T(a + s * b * 1.2, g * .24, -.04)]; this.dua(ABU, 0, ...(s > 0 ? p : p.reverse())); } } this.putar([[x - .004, g * .27, PRK], [x + .012, g * .16, PRK], [x + .012, 0, ABU]], r, z, 10, 0);
  }
  /** lampu bundar pipih menghadap z */
  lampu(k, x, y, z, r, d, n = 12) { if (this.rg) n = 5; const q = Math.sign(d); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = (t, e, h) => [x + Math.cos(t) * r * e, y + Math.sin(t) * r * e, z + h], v = [p(a, 1, 0), p(b, 1, 0), p(b, .6, d), p(a, .6, d)], c = [p(a, .6, d), p(b, .6, d), [x, y, z + d * 1.15]]; this.dua(k, 0, ...(q > 0 ? v : v.reverse())); this.dua(k, 0, ...(q > 0 ? c : c.reverse())); } }
  geo() {
    const M = new Map(), ky = (p) => p.map((v) => Math.round(v * 2000)).join(); for (const f of this.F) if (f.s) for (const p of f.v) { const k = f.s + '|' + ky(p); (M.get(k) || M.set(k, []).get(k)).push(f); }
    const p = [], n = [], d = [], ix = [], I = new Map(); for (const f of this.F) { const id = f.v.map((v) => { let m = f.u; if (f.s) { m = [0, 0, 0]; for (const g of M.get(f.s + '|' + ky(v))) if (g.u[0] * f.u[0] + g.u[1] * f.u[1] + g.u[2] * f.u[2] > .55) for (let i = 0; i < 3; i++) m[i] += g.n[i]; const l = Math.hypot(...m) || 1; m = m.map((q) => q / l); } const k = ky(v) + '|' + m.map((q) => Math.round(q * 60)).join() + '|' + f.k; if (I.has(k)) return I.get(k); const i = p.length / 3; I.set(k, i); p.push(...v); n.push(...m); d.push(f.k, f.k === KCA || f.k === LMP || f.k === MRH ? 255 : Math.round(255 * Math.min(1, .42 + .58 * ss(.2, .85, v[1]))), this.tipe, 0); return i; }); ix.push(id[0], id[1], id[2]); if (id.length > 3) ix.push(id[0], id[2], id[3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Uint8Array(d), 4)); g.setIndex(ix); return g;
  }
}
const SISI = [[0, .955], [.16, .984], [.38, 1], [.60, .996], [.81, .978], [1, .945]], ATAP = [1, .94, .84, .62, .32, 0], KC = [0, .07, .90, 1];
/** kulit badan. o: z stasiun, ys/yb/yt/wb/wr kurva, roda [z], R jari lengkung, bahan sisi/atap/depan/belakang */
function badan(J, o) {
  const [zb, za] = [o.z[0], o.z[o.z.length - 1]], Z = new Set(o.z); for (const w of o.roda || []) for (const k of J.rg ? [-1, -.75, 0, .75, 1] : [-1, -.93, -.72, -.4, 0, .4, .72, .93, 1]) Z.add(w + k * o.R); let z0 = -99; const S = [...Z].sort((a, b) => a - b).filter((z) => z - z0 > (J.rg ? .075 : .012) || z === za ? (z0 = z, 1) : 0);
  // muka depan dan belakang melengkung bila dilihat dari atas dan dari samping
  const lekuk = (x, y, z) => { const f = ss(za - .55, za, z), b = ss(zb + .5, zb, z), q = 1 - Math.min(1, x / o.wb(z)) ** 2; return [x, y, z + f * (o.cd * q - o.md * ((y - o.yd) / .3) ** 2) - b * (o.cb * q - o.mb * ((y - o.yd) / .4) ** 2)]; };
  const bawah = (z) => { let y = o.ys(z); for (const w of o.roda || []) { const d = Math.abs(z - w); if (d < o.R) y = Math.max(y, o.rr + Math.sqrt(o.R * o.R - d * d)); } return y; };
  const iris = (z) => { const y0 = bawah(z), yb = o.yb(z), W = o.wb(z), yt = Math.max(yb, o.yt(z)), ada = yt > yb + .004, xb = W * SISI[5][1], wr = ada ? o.wr(z) : xb * .985, L = SISI.map(([t, w]) => [W * w, y0 + (yb - y0) * t]); for (const g of KC.slice(1)) L.push(ada ? [xb + (wr - xb) * g + .022 * Math.sin(PI * g) * Math.min(1, (yt - yb) * 2), yb + (yt - yb) * g] : [xb, yb]); const cr = o.cr ?? .055, tp = ATAP.map((c) => [wr * c, yt + (ada ? .012 : 0) * (c < 1 ? 1 : 0) + cr * (1 - c * c)]); return { L, tp, z }; };
  const I = S.map(iris), p = (i, q) => lekuk(q[0], q[1], I[i].z);
  for (let i = 0; i < I.length - 1; i++) { const a = I[i], b = I[i + 1], zm = (a.z + b.z) / 2; for (let j = 0; j < 8; j++) { const k = j < 5 ? o.sisi(zm, j, (a.L[j][1] + b.L[j + 1][1]) / 2) : o.jendela(zm, j - 5); J.dua(k, 1, p(i, a.L[j]), p(i, a.L[j + 1]), p(i + 1, b.L[j + 1]), p(i + 1, b.L[j])); }
    for (let j = 0; j < 5; j++) J.dua(o.atas(zm, j), 1, p(i, a.tp[j]), p(i, a.tp[j + 1]), p(i + 1, b.tp[j + 1]), p(i + 1, b.tp[j]));
    const q = [a.L[0], b.L[0]], g = (i, y, x) => lekuk(x, y, I[i].z); J.dua(HTM, 0, g(i, q[0][1], q[0][0]), g(i + 1, q[1][1], q[1][0]), g(i + 1, q[1][1], .48), g(i, q[0][1], .48)); J.muka(HTM, 0, [-.6, .27, a.z], [.6, .27, a.z], [.6, .27, b.z], [-.6, .27, b.z]); }
  // muka depan (1) dan belakang (0)
  for (const [i, d, f] of [[I.length - 1, 1, o.depan], [0, 0, o.belakang]]) { const L = I[i].L, n = o.tegak ? 8 : 5; for (let j = 0; j < n; j++) for (let c = 0; c < 5; c++) { const g = (r, e) => p(i, [L[r][0] * ATAP[e], L[r][1] + (r === n ? (o.cr ?? .055) * (1 - ATAP[e] ** 2) : 0)]), v = [g(j, c), g(j + 1, c), g(j + 1, c + 1), g(j, c + 1)]; J.dua(f(j, c), 1, ...(d ? v : v.reverse())); } }
  return lekuk;
}
/** lis mendatar menempel pada muka depan atau belakang; d = arah keluar */
const lis = (J, lk, k, x0, x1, y0, y1, z, d, t = .014) => { if (J.rg) return; const n = 8; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, g = (x, y, h) => { const q = lk(Math.abs(x), y, z); return [x, y, q[2] + d * h]; }; const f = (A, B, C, D) => J.muka(k, 0, ...(d > 0 ? [A, B, C, D] : [D, C, B, A])); f(g(a, y0, t), g(b, y0, t), g(b, y1, t), g(a, y1, t)); f(g(a, y1, t), g(b, y1, t), g(b, y1, 0), g(a, y1, 0)); f(g(b, y0, t), g(a, y0, t), g(a, y0, 0), g(b, y0, 0)); } };
const spion = (J, x, y, z) => { if (J.rg) return; J.dua(HTM, 0, [x - .10, y - .02, z], [x + .02, y + .02, z], [x + .02, y + .02, z - .05], [x - .10, y - .02, z - .05]); for (const [x0, x1] of [[x, x + .17], [-x - .17, -x]]) J.kotak(CAT, x0, x1, y - .03, y + .10, z - .07, z + .04); };
function mpv(r) {
  const J = new Jala(1, r), pil = [[.02, .10], [-1.02, -.94]], wr = kurva([[-2.1, .60], [-1.7, .665], [0, .69], [.5, .665], [1.1, .70]]);
  const lk = badan(J, { z: [-2.16, -2.08, -1.92, -1.72, -1.02, -.94, -.5, .02, .10, .48, .80, 1.12, 1.45, 1.8, 2.0, 2.13], ys: kurva([[-2.2, .34], [-1.9, .27], [1.9, .25], [2.2, .30]]), yb: kurva([[-2.2, 1.08], [-1, 1.03], [.4, .985], [1.12, .975], [1.7, .90], [2.13, .765]]), yt: kurva([[-2.16, 1.06], [-2.08, 1.20], [-1.92, 1.60], [-1.72, 1.675], [-.5, 1.72], [.10, 1.70], [.48, 1.62], [.80, 1.32], [1.12, .97], [1.3, .5]]), wb: kurva([[-2.16, .78], [-1.95, .845], [-1.2, .87], [1.2, .87], [1.8, .845], [2.13, .74]]), wr, roda: [-1.36, 1.36], R: .405, rr: .33, cd: .17, md: .05, cb: .10, mb: .02, yd: .5,
    sisi: (z, j, y) => j === 0 ? HTM : z > 1.93 && j === 3 ? KCA : z < -1.98 && j > 2 ? MRH : CAT,
    jendela: (z, j) => j === 0 ? HTM : j === 2 ? CAT : z > 1.0 || z < -2.0 ? CAT : pil.some(([a, b]) => z > a && z < b) ? HTM : z < -1.80 ? CAT : KCA,
    atas: (z, c) => z > .48 && z < 1.12 ? (c < 1 ? CAT : KCA) : z < -1.92 && z > -2.1 ? (c < 1 ? CAT : KCA) : CAT,
    depan: (j, c) => j === 0 ? HTM : j === 1 ? (c > 1 ? HTM : CAT) : j === 3 ? (c < 2 ? KCA : HTM) : j === 4 && c > 1 ? CAT : CAT, belakang: (j, c) => j === 0 ? HTM : j === 1 ? CAT : j > 2 && c < 1 ? MRH : CAT });
  for (const z of [1.36, -1.36]) J.roda(.855, .33, z, .21); for (const [x, y, q, d] of [[.625, .655, .058, .012], [.475, .655, .046, .012], [.63, .43, .036, .010]]) J.lampu(LMP, x, y, lk(x, y, 2.13)[2] + .004, q, d);
  lis(J, lk, PRK, -.40, .40, .672, .690, 2.13, 1); lis(J, lk, PRK, -.34, .34, .628, .638, 2.13, 1, .008); lis(J, lk, PRK, -.34, .34, .80, .835, -2.16, -1); lis(J, lk, HTM, -.55, .55, .36, .42, -2.16, -1, .02); J.kotak(HTM, -.60, .60, 1.70, 1.715, -2.02, -1.90, 1); spion(J, .84, 1.0, .82); for (const z of [-.06, -1.14]) for (const s of [1, -1]) J.kotak(PRK, s > 0 ? .855 : -.882, s > 0 ? .882 : -.855, .895, .922, z - .17, z - .02, 1); for (const s of [1, -1]) J.kotak(HTM, s * .60 - .015, s * .60 + .015, 1.735, 1.765, -1.55, .15, 1);
  J.kotak(HTM, -.02, .01, 1.76, 1.80, -1.62, -1.48, 1); return J.geo();
}
function sedan(r) {
  const J = new Jala(2, r), pil = [[-.10, -.02]];
  const lk = badan(J, { z: [-2.34, -2.24, -2.0, -1.68, -1.35, -1.02, -.62, -.10, -.02, .24, .62, 1.04, 1.5, 1.9, 2.12, 2.26], ys: kurva([[-2.34, .36], [-2, .25], [1.9, .22], [2.3, .28]]), yb: kurva([[-2.34, .95], [-1.6, .97], [-.2, .925], [1.04, .895], [1.7, .82], [2.26, .675]]), yt: kurva([[-1.8, .6], [-1.68, .965], [-1.35, 1.17], [-1.02, 1.345], [-.62, 1.42], [-.10, 1.435], [.24, 1.37], [.62, 1.15], [1.04, .89], [1.2, .4]]), wb: kurva([[-2.34, .76], [-2.0, .86], [-1.2, .90], [1.2, .90], [1.85, .865], [2.26, .74]]), wr: kurva([[-1.7, .70], [-1.02, .60], [-.4, .615], [.24, .60], [1.04, .73]]), roda: [-1.40, 1.45], R: .41, rr: .335, cd: .20, md: .05, cb: .12, mb: .03, yd: .48, cr: .045,
    sisi: (z, j) => j === 0 ? HTM : z > 2.0 && j === 3 ? KCA : z < -2.12 && j === 3 ? MRH : CAT,
    jendela: (z, j) => j === 0 ? HTM : j === 2 ? CAT : z > .92 || z < -1.36 ? CAT : pil.some(([a, b]) => z > a && z < b) ? HTM : KCA,
    atas: (z, c) => z > .24 && z < 1.04 ? (c < 1 ? CAT : KCA) : z < -1.02 && z > -1.68 ? (c < 1 ? CAT : KCA) : CAT,
    depan: (j, c) => j === 0 ? HTM : j === 1 ? (c > 0 ? HTM : CAT) : j === 3 ? (c < 2 ? KCA : HTM) : CAT, belakang: (j, c) => j === 0 ? HTM : j === 3 ? (c < 2 ? MRH : CAT) : CAT });
  for (const z of [1.45, -1.40]) J.roda(.885, .335, z, .22, 7); for (const [x, y, q, d] of [[.625, .555, .048, .012], [.50, .555, .040, .012]]) J.lampu(LMP, x, y, lk(x, y, 2.26)[2] + .004, q, d);
  lis(J, lk, PRK, -.42, .42, .590, .604, 2.26, 1); lis(J, lk, PRK, -.36, .36, .545, .553, 2.26, 1, .008); lis(J, lk, PRK, -.36, .36, .80, .815, -2.34, -1); lis(J, lk, HTM, -.50, .50, .40, .46, -2.34, -1, .02); spion(J, .84, .92, .62); for (const z of [-.16, -1.02]) for (const s of [1, -1]) J.kotak(PRK, s > 0 ? .882 : -.905, s > 0 ? .905 : -.882, .795, .820, z - .16, z, 1); J.kotak(HTM, -.025, .005, 1.47, 1.52, -.95, -.80, 1); return J.geo();
}
function bis(r) {
  const J = new Jala(3, r), S = []; for (let z = -4.9; z < 4.2; z += 1.52) S.push(z, z + .10);
  const lk = badan(J, { z: [-5.86, -5.72, -5.35, ...S, 4.55, 4.65, 5.35, 5.7, 5.84], ys: () => .36, yb: () => 1.42, yt: () => 2.86, wb: kurva([[-5.86, 1.12], [-5.6, 1.24], [5.4, 1.24], [5.84, 1.14]]), wr: kurva([[-5.86, 1.04], [-5.5, 1.15], [5.4, 1.15], [5.84, 1.06]]), roda: [-3.6, 3.75], R: .60, rr: .5, cd: .16, md: 0, cb: .06, mb: 0, yd: 1, cr: .16, tegak: 1,
    sisi: (z, j) => j === 0 ? HTM : z < -5.72 && j === 3 ? MRH : CAT, jendela: (z, j) => j === 0 ? HTM : j === 2 ? CAT : z < -5.35 ? CAT : z > 4.65 ? KCA : S.some((a, i) => i % 2 === 0 && z > a && z < a + .1) || z > 4.55 && z < 4.65 ? HTM : KCA,
    atas: () => CAT, depan: (j, c) => j === 0 ? HTM : j === 1 ? (c < 2 ? KCA : CAT) : j < 4 ? CAT : j < 7 ? KCA : HTM, belakang: (j, c) => j === 0 ? HTM : j === 2 && c < 1 || j === 3 && c < 1 ? MRH : j === 6 ? (c < 1 ? CAT : KCA) : j === 1 || j === 2 && c > 1 ? HTM : CAT });
  for (const z of [3.75, -3.6]) J.roda(1.215, .5, z, .30, 8, 20); for (const [x, q] of [[.92, .085], [.70, .07]]) J.lampu(LMP, x, .62, lk(x, .62, 5.84)[2] + .004, q, .014);
  J.kotak(CAT, -.85, .85, 3.0, 3.24, -2.6, 1.4).kotak(HTM, -.78, .78, 3.20, 3.26, -2.3, 1.1); for (const s of [1, -1]) { J.kotak(HTM, s * 1.36 - .10, s * 1.36 + .10, 1.75, 2.25, 5.72, 5.84); J.kotak(HTM, s * 1.25 - .06, s * 1.25 + .06, 2.25, 2.31, 5.70, 5.78, 1); }
  // pintu lipat di kiri (sisi trotoar)
  for (const z of [4.72, -1.0]) { J.kotak(HTM, -1.262, -1.225, .46, 2.62, z - .02, z + 1.0); for (const q of [.04, .52]) J.kotak(KCA, -1.272, -1.24, .62, 2.5, z + q, z + q + .42); } return J.geo();
}
function truk(r) {
  const J = new Jala(4, r); const lk = badan(J, { z: [1.42, 1.55, 1.75, 1.95, 2.55, 2.72, 2.95, 3.12, 3.22], ys: () => .50, yb: kurva([[1.4, 1.46], [3.22, 1.36]]), yt: kurva([[1.42, 2.36], [1.7, 2.42], [2.55, 2.42], [2.72, 2.34], [3.12, 1.62], [3.22, 1.42]]), wb: kurva([[1.42, .98], [2.8, 1.0], [3.22, .92]]), wr: kurva([[1.42, .87], [2.55, .88], [3.22, .90]]), roda: [2.42], R: .56, rr: .46, cd: .14, md: .02, cb: 0, mb: 0, yd: .9, cr: .05,
    sisi: (z, j) => j === 0 ? HTM : CAT, jendela: (z, j) => j === 0 ? HTM : j === 2 ? CAT : z < 1.75 || z > 3.12 ? CAT : KCA, atas: (z, c) => z > 2.72 && z < 3.2 ? (c < 1 ? HTM : KCA) : CAT, depan: (j, c) => j === 0 ? HTM : j === 1 ? (c < 2 ? KCA : HTM) : j === 3 ? HTM : CAT, belakang: () => CAT });
  J.muka(CAT, 0, [.85, .5, 1.42], [-.85, .5, 1.42], [-.85, 2.44, 1.42], [.85, 2.44, 1.42]); for (const s of [1, -1]) { J.kotak(HTM, s * .42 - .06, s * .42 + .06, .56, .78, -3.6, 3.0); J.kotak(HTM, s * 1.10 - .07, s * 1.10 + .07, 1.55, 2.0, 2.98, 3.06); }
  // bak kotak dengan rusuk dan pintu belakang
  J.kotak(PRK, -1.12, 1.12, .92, 3.02, -3.62, 1.22).kotak(HTM, -1.10, 1.10, .80, .92, -3.6, 1.2); for (let z = -3.55; z < 1.2; z += .585) for (const s of [1, -1]) J.kotak(PRK, s > 0 ? 1.12 : -1.145, s > 0 ? 1.145 : -1.12, .95, 3.0, z, z + .05, 1); J.kotak(HTM, -.012, .012, .98, 2.96, -3.635, -3.62); for (const s of [1, -1]) { J.kotak(ABU, s * .16 - .014, s * .16 + .014, 1.0, 2.94, -3.655, -3.62, 1); J.kotak(MRH, s * .88 - .12, s * .88 + .12, .62, .74, -3.64, -3.58); } J.kotak(HTM, -1.0, 1.0, .50, .58, -3.58, -3.50);
  J.roda(.985, .46, 2.42, .27, 6, 18); for (const z of [-2.1]) { J.roda(1.02, .46, z, .30, 6, 18); } for (const s of [1, -1]) J.kotak(ABU, s * .85 - .22, s * .85 + .22, .42, .80, -.4, .55); J.lampu(LMP, .74, .765, lk(.74, .765, 3.22)[2] + .004, .075, .014); lis(J, lk, PRK, -.5, .5, 1.12, 1.15, 3.22, 1); return J.geo();
}
/** bajaj roda tiga: hidung sempit, atap kanopi, sisi pengemudi terbuka */
function bajaj(r) {
  const J = new Jala(5, r), buka = (z) => z > -.02 && z < .56;
  const lk = badan(J, { z: [-1.32, -1.24, -1.05, -.72, -.20, -.02, .56, .66, .82, 1.0, 1.16, 1.26], ys: kurva([[-1.32, .36], [-1, .30], [.7, .30], [1.26, .44]]), yb: kurva([[-1.32, .96], [-.2, .98], [.56, .98], [.9, .96], [1.26, .80]]), yt: kurva([[-1.32, 1.52], [-1.24, 1.63], [-.9, 1.72], [.2, 1.74], [.56, 1.68], [.66, 1.58], [1.0, .97], [1.1, .5]]), wb: kurva([[-1.32, .56], [-1.1, .635], [.2, .64], [.7, .56], [1.0, .42], [1.26, .27]]), wr: kurva([[-1.32, .50], [-1, .555], [.3, .56], [.66, .50], [1.0, .38]]), roda: [-.86], R: .34, rr: .27, cd: .10, md: .03, cb: .06, mb: .02, yd: .62, cr: .06, tegak: 1,
    sisi: (z, j) => j === 0 ? HTM : buka(z) && j > 0 ? HTM : CAT, jendela: (z, j) => buka(z) ? (j === 2 ? CAT : HTM) : j === 2 ? CAT : z > .66 || z < -1.05 ? CAT : j === 0 ? HTM : z < -.20 ? KCA : HTM,
    atas: (z, c) => z > .66 && z < 1.0 ? (c < 1 ? HTM : KCA) : CAT, depan: (j) => j === 0 ? HTM : CAT, belakang: (j, c) => j === 0 ? HTM : j === 3 && c < 1 ? MRH : j === 6 && c > 0 ? KCA : CAT });
  J.roda(.625, .27, -.86, .13, 4, 14); J.roda(.07, .27, 1.0, .07, 4, 14); for (const q of [1, -1]) J.kotak(HTM, q * .10 - .014, q * .10 + .014, .26, .62, .98, 1.03, 1);
  // spatbor depan, lampu, bangku, setang, spion
  if (!r) for (let i = 0; i < 6; i++) { const a = -.9 + i * .34, b = a + .34, g = (x, t) => [x, .27 + Math.cos(t) * .315, 1.0 + Math.sin(t) * .315]; J.muka(CAT, 3, g(-.105, a), g(-.105, b), g(.105, b), g(.105, a)); }
  J.lampu(LMP, .13, .70, lk(.13, .70, 1.26)[2] + .004, .062, .02); J.kotak(HTM, -.50, .50, .52, .62, -.70, -.22).kotak(HTM, -.44, .44, .62, 1.10, -.76, -.66).kotak(HTM, -.22, .22, .55, .66, .02, .34, 1).kotak(HTM, -.27, .27, .98, 1.005, .60, .63, 1); lis(J, lk, PRK, -.44, .44, .47, .53, -1.32, -1, .03); spion(J, .56, 1.06, .70); return J.geo();
}
/** ringan = 1: model untuk jarak jauh dengan bentuk yang sama */
export const mobilBaru = (ringan = 0) => ({ v_mpv: mpv(ringan), v_sedan: sedan(ringan), v_bus: bis(ringan), v_truk: truk(ringan), v_bajaj: bajaj(ringan) });
