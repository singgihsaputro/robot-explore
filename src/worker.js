// Web Worker: buka petak peta lalu susun geometri (rumah instanced, panel gedung, jalan, jalan layang, taman, pohon).
// Tidak memakai Three.js. Bisa juga dipanggil langsung di thread utama bila Worker tidak tersedia.
export const S = { GLASS: 0, OFFICE: 1, APT: 2, HOUSE: 3, RUKO: 4, MALL: 5, CIVIC: 6, HOLY: 7, CANOPY: 8, CORE: 10, SLAB: 11, MARBLE: 12, GOLD: 13, DECK: 14, DECKTOP: 15, RAIL: 16, ROOF: 17, EQUIP: 18, BRONZE: 19, SEAT: 20, FIELD: 21 };

import { tepian, airDi, Kisi } from './tepian.js';
import { bersihLandas, lajurLandas, padLandas, gorong } from './landas.js';
import { LIN, BUANG_REL } from './petarel.js';
export async function unpack(j) {
  const s = atob(j.data), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i);
  const buf = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), T = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array }, o = {};
  for (const k in j.head) { const [t, off, len] = j.head[k]; o[k] = len ? new T[t](buf, off, len) : new T[t](buf); } return o;
}
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** penampung panel: tiap panel = keping datar yang bisa lepas sendiri */
export class Panels {
  constructor(n = 4096) { this.n = 0; this.m = 0; this.cap = n; this.al(n); this.ix = new Uint32Array(n * 2); this.pan = []; }
  al(n) { const g = (T, k, o) => { const a = new T(n * k); if (o) a.set(o); return a; }; this.pos = g(Float32Array, 3, this.pos); this.ctr = g(Float32Array, 3, this.ctr); this.nrm = g(Int8Array, 4, this.nrm); this.uv = g(Float32Array, 2, this.uv); this.sty = g(Uint8Array, 4, this.sty); this.bld = g(Float32Array, 1, this.bld); }
  grow(k, i) { if (this.n + k > this.cap) { this.cap = Math.max(this.cap * 2, this.n + k); this.al(this.cap); } if (this.m + i > this.ix.length) { const a = new Uint32Array(Math.max(this.ix.length * 2, this.m + i)); a.set(this.ix); this.ix = a; } }
  /** P: [x,y,z,...], uv: [u,v,...], tri: indeks lokal */
  add(P, N, UV, tri, st, seed, hh, bld) {
    const k = P.length / 3; this.grow(k, tri.length); let cx = 0, cy = 0, cz = 0; for (let i = 0; i < k; i++) { cx += P[i * 3]; cy += P[i * 3 + 1]; cz += P[i * 3 + 2]; } cx /= k; cy /= k; cz /= k;
    const o = this.n; for (let i = 0; i < k; i++) { const v = o + i; this.pos[v * 3] = P[i * 3]; this.pos[v * 3 + 1] = P[i * 3 + 1]; this.pos[v * 3 + 2] = P[i * 3 + 2]; this.ctr[v * 3] = cx; this.ctr[v * 3 + 1] = cy; this.ctr[v * 3 + 2] = cz; this.nrm[v * 4] = N[0] * 127; this.nrm[v * 4 + 1] = N[1] * 127; this.nrm[v * 4 + 2] = N[2] * 127; this.uv[v * 2] = UV[i * 2]; this.uv[v * 2 + 1] = UV[i * 2 + 1]; this.sty[v * 4] = st; this.sty[v * 4 + 1] = seed; this.sty[v * 4 + 2] = Math.min(255, hh); this.sty[v * 4 + 3] = hash(this.pan.length + cx * .37 + cz) * 255; this.bld[v] = bld; }
    for (let i = 0; i < tri.length; i++) this.ix[this.m + i] = o + tri[i]; this.n += k; this.m += tri.length; this.pan.push(cx, cy, cz, o, k, bld);
  }
  quad(a, b, c, d, N, u0, u1, v0, v1, st, seed, hh, bld) { this.add([...a, ...b, ...c, ...d], N, [u0, v0, u0, v1, u1, v1, u1, v0], [0, 1, 2, 0, 2, 3], st, seed, hh, bld); }
  out() { return { n: this.n, pos: this.pos.slice(0, this.n * 3), ctr: this.ctr.slice(0, this.n * 3), nrm: this.nrm.slice(0, this.n * 4), uv: this.uv.slice(0, this.n * 2), sty: this.sty.slice(0, this.n * 4), bld: this.bld.slice(0, this.n), ix: this.ix.slice(0, this.m), pan: new Float32Array(this.pan), kisi: this.kisi() }; }
  /** daftar panel dinding, atap, dan pagar atap per kubus 32 m untuk rinci.js: c pusat kubus, o awal daftar, l nomor panel */
  kisi() {
    const P = this.pan, K = new Map(); for (let i = 0; i < P.length; i += 6) { const o = P[i + 3], st = this.sty[o * 4], ny = this.nrm[o * 4 + 1]; if (!(st < 8 ? Math.abs(ny) < 12 : st === S.ROOF ? ny > 100 : st === S.EQUIP && P[i + 5] >= 0 && Math.abs(ny) < 12 && P[i + 4] === 4 && this.pos[o * 3 + 4] - this.pos[o * 3 + 1] < 1.05)) continue; const x = Math.floor(P[i] / 32), y = Math.floor(P[i + 1] / 32), z = Math.floor(P[i + 2] / 32), k = (x + 4096) * 1048576 + (z + 4096) * 64 + y; let L = K.get(k); if (!L) K.set(k, L = [x, y, z]); L.push(i / 6); }
    const c = new Float32Array(K.size * 3), o = new Uint32Array(K.size + 1); let n = 0, j = 0; for (const L of K.values()) n += L.length - 3; const l = new Uint32Array(n); n = 0; for (const L of K.values()) { c[j * 3] = L[0] * 32 + 16; c[j * 3 + 1] = L[1] * 32 + 16; c[j * 3 + 2] = L[2] * 32 + 16; o[j++] = n; for (let q = 3; q < L.length; q++) l[n++] = L[q]; } o[j] = n; return { c, o, l };
  }
}
/** kelompokkan segitiga panel menurut kotak n x n di petaknya, supaya kotak di luar layar tidak ikut digambar. P.s = [awal, jumlah, x, y, z, jari-jari] tiap kotak yang berisi */
export function sekat(P, ts, n = 7) {
  const p = P.pan, N = p.length / 6, K = Array.from({ length: n * n }, () => []), C = ts / n, ke = (v) => Math.min(n - 1, Math.max(0, v / C | 0)), a = new Uint32Array(N + 1); let m = 0;
  for (let i = 0; i < N; i++) { const o = p[i * 6 + 3], e = o + p[i * 6 + 4]; a[i] = m; while (m < P.ix.length && P.ix[m] >= o && P.ix[m] < e) m++; K[ke(p[i * 6]) + n * ke(p[i * 6 + 2])].push(i); } a[N] = m; if (m !== P.ix.length) return P;
  const X = new Uint32Array(m), s = []; m = 0; for (const L of K) { if (!L.length) continue; const m0 = m; let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const i of L) { for (let j = a[i]; j < a[i + 1]; j++) X[m++] = P.ix[j]; const o = p[i * 6 + 3], e = o + p[i * 6 + 4]; for (let v = o; v < e; v++) { const x = P.pos[v * 3], y = P.pos[v * 3 + 1], z = P.pos[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } } s.push(m0, m - m0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2); }
  P.ix = X; P.s = new Float32Array(s); return P;
}
export function earclip(p) {                      // p: [[x,z]..] CCW
  const n = p.length, I = [...Array(n).keys()], T = []; let g = 0; const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (I.length > 3 && g++ < n * n) { let ok = false; for (let i = 0; i < I.length; i++) { const a = I[(i + I.length - 1) % I.length], b = I[i], c = I[(i + 1) % I.length]; if (cr(p[a], p[b], p[c]) <= 1e-7) continue; let bad = false; for (const q of I) if (q !== a && q !== b && q !== c && cr(p[a], p[b], p[q]) >= 0 && cr(p[b], p[c], p[q]) >= 0 && cr(p[c], p[a], p[q]) >= 0) { bad = true; break; } if (bad) continue; T.push(a, b, c); I.splice(i, 1); ok = true; break; } if (!ok) { I.splice(0, 1); } }
  if (I.length === 3) T.push(...I); return T;
}
const inside = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export function cap(B, p, T, y, st, seed, hh, bld, up = 1) { const P = [], UV = []; for (const q of p) { P.push(q[0], y, q[1]); UV.push(q[0], q[1]); } const t = up > 0 ? T.map((_, i) => T[i - i % 3 + (2 - i % 3)]) : T; B.add(P, [0, up, 0], UV, t, st, seed, hh, bld); }
/** pelataran melingkar di sekeliling Stadion Utama GBK: titik tengah, jari-jari dalam (x, z) dan lebarnya */
export const GELANG = { x: (106.802606 - 106.8230) * 111320 * Math.cos(-6.1950 * Math.PI / 180), z: (6.218563 - 6.1950) * 110574, A: 103, B: 124, w: 53 };
/** gapura, lapak, dan pagar antrean di halaman GBK: [nama, x, z, arah muka, lebar, isi], dari titik tengah lapangan. Bentuknya di halaman.js; pohon tidak ditanam di sekitarnya */
export const LAPAK = (() => {
  const P = Math.PI, L = [['Gapura konser', 6.3, -176, P, 14, ['gapura']], ['Lapak suvenir', -4.4, -168, P / 2, 13.2, ['kaos', 'tongkat', 'poster', 'topi']], ['Lapak jajanan', 17, -168, -P / 2, 13.2, ['kopi', 'es', 'bakso', 'sate']]];
  const pol = (nama, der, m, isi) => { const a = der / 180 * P; L.push([nama, Math.cos(a) * (126 + m), Math.sin(a) * (147 + m), Math.atan2(-Math.cos(a) / 126, -Math.sin(a) / 147), isi.length * 3.3, isi]); };
  pol('Lapak timur laut', -66, 21, ['nasi', 'kelapa', 'tongkat']); pol('Lapak barat laut', -114, 21, ['martabak', 'kopi', 'kaos']); pol('Lapak barat', 187, 19, ['tiket', 'kaos', 'air']); pol('Lapak timur', 0, 21, ['bakso', 'es', 'poster']);
  for (const [nama, der] of [['utara', -90], ['timur laut', -47], ['barat laut', -133], ['timur', 0], ['barat', 180]]) { // di ujung luar tiap lorong
    const a = der / 180 * P, gx = 54 * Math.cos(a), gz = 76 * Math.sin(a), l = Math.hypot(Math.cos(a) / 54, Math.sin(a) / 76), nx = Math.cos(a) / 54 / l, nz = Math.sin(a) / 76 / l; let q = 60; while (((gx + nx * q) / 126) ** 2 + ((gz + nz * q) / 147) ** 2 < 1) q += .2; q += 3.4; L.push(['Antrean gerbang ' + nama, gx + nx * q, gz + nz * q, Math.atan2(nx, nz), 9.6, ['antre']]);
  }
  return L;
})();
/** ukuran petak pola dinding tiap gaya 0..7: lebar, tinggi lantai, tinggi lantai dasar (0 = sama). Harus sama dengan petak() di cityshader.js */
export const PETAK = [[4.68, 3.9, 0], [3.2, 3.6, 0], [4.2, 3.3, 0], [2.7, 3.2, 0], [4.6, 3.4, 4.4], [3, 1.5, 0], [3, 3.8, 0], [3.6, 4.6, 0]];
const POLOS = [0, .5, .55, .62, .26, 0, .75, .9];     // setengah lebar bidang tanpa jendela di batas petak
/** tinggi pola untuk dinding setinggi h: jumlah lantai dibulatkan supaya jendela teratas utuh */
export const tinggiPola = (st, h) => { const [, b, d] = PETAK[st]; return d + Math.max(d ? 0 : 1, Math.round((h - d) / b)) * b; };
/** batas baris panel [tinggi, v]; pas = jatuh tepat di batas lantai */
function baris(st, y0, y1, ph, v0, pas) {
  const H = y1 - y0, n = Math.max(1, Math.round(H / ph)), K = PETAK[st], L = []; if (!pas || !K) { for (let j = 0; j <= n; j++) L.push([y0 + H * j / n, y0 + H * j / n - v0]); return L; }
  const [, b, d] = K, alas = y0 < 2.6, g = alas ? d : 0, V0 = alas ? 0 : Math.ceil((y0 - d) / b) * b + d, V = alas ? tinggiPola(st, H) : Math.max(1, Math.round(H / b)) * b, F = Math.round((V - g) / b) + (g ? 1 : 0), m = Math.min(n, F);
  for (let j = 0; j <= m; j++) { const f = Math.round(j * F / m), v = g ? (f ? g + (f - 1) * b : 0) : f * b; L.push([y0 + H * v / V, V0 + v]); } return L;
}
/** dinding poligon. Pola gaya 0..7 direntangkan sedikit supaya pas di antara dua sudut; u membesar ke kanan dilihat dari luar */
export function walls(B, p, y0, y1, st, seed, hh, bld, pw, ph, v0 = 0, pas = 0) {
  const n = p.length, K = PETAK[st], Y = baris(st, y0, y1, ph, v0, pas), E = []; if (pas && K) hh = Math.max(0, hh + (Y[Y.length - 1][1] - y1) / 2);
  for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L >= .05) E.push([a, dx, dz, L]); }
  const sisi = (e, F, us) => { const [a, dx, dz, L] = e, N = [dz / L, 0, -dx / L]; for (let k = 0; k + 1 < F.length; k++) { const s = F[k], t = F[k + 1], ax = a[0] + dx * s, az = a[1] + dz * s, bx = a[0] + dx * t, bz = a[1] + dz * t; for (let j = 0; j + 1 < Y.length; j++) { const [c, vc] = Y[j], [d, vd] = Y[j + 1]; B.quad([ax, c, az], [ax, d, az], [bx, d, bz], [bx, c, bz], N, us(L * s), us(L * t), vc, vd, st, seed, hh, bld); } } };
  const bagi = (L, m) => { const nu = Math.max(1, Math.round(L / pw)), F = []; for (let k = 0; k <= nu; k++) F.push(m >= nu ? Math.round(k * m / nu) / m : k / nu); return F; };
  if (!K) { let u = 0; for (const e of E) { sisi(e, bagi(e[3], 0), (s) => u + s); u += e[3]; } return; }
  // rangkaian sisi yang hampir lurus (dinding lengkung) dihitung sebagai satu bidang
  const m = E.length, tajam = (i) => { const a = E[(i + m - 1) % m], b = E[i]; return (a[1] * b[1] + a[2] * b[2]) / (a[3] * b[3]) < .91; }; let s0 = 0; while (s0 < m && !tajam(s0)) s0++; if (s0 === m) s0 = 0; let U = 0;
  for (let i = 0; i < m;) { const R = [E[(s0 + i++) % m]]; while (i < m && !tajam((s0 + i) % m)) R.push(E[(s0 + i++) % m]); let L = 0, q = 0; for (const e of R) L += e[3]; const c = Math.round(L / K[0]), w = POLOS[st], span = c ? c * K[0] : w ? Math.min(L, w * 2) : L, u1 = c || !w ? U + span : U + span / 2; for (const e of R) { const q0 = q; sisi(e, bagi(e[3], R.length === 1 ? c : 0), (s) => u1 - span * (q0 + s) / L); q += e[3]; } U += Math.max(1, c) * K[0]; }
}
const scaleP = (p, k, c) => p.map((q) => [c[0] + (q[0] - c[0]) * k, c[1] + (q[1] - c[1]) * k]);
export function boxAt(B, x, y, z, w, h, d, a, st, seed, bld) { const c = Math.cos(a), s = Math.sin(a), p = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * w / 2 * c - j * d / 2 * s, z + i * w / 2 * s + j * d / 2 * c]); walls(B, p, y, y + h, st, seed, 1, bld, 1e9, 1e9, y); cap(B, p, [0, 1, 2, 0, 2, 3], y + h, st, seed, 1, bld); }
/** gedung poligon; det: 0 sederhana (jauh), 1 menengah, 2 menara lengkap dengan lantai + inti */
export function building(B, p, y0, H, st, seed, bld, det) {
  const T = earclip(p), hh = H / 2; let c = [0, 0]; for (const q of p) { c[0] += q[0] / p.length; c[1] += q[1] / p.length; }
  if (st === S.CANOPY) { y0 = Math.max(y0, H - .5); walls(B, p, y0, H, S.EQUIP, seed, 1, bld, 1e9, 1e9); cap(B, p, T, H, S.CANOPY, seed, 1, bld); cap(B, p, T, y0, S.CANOPY, seed, 1, bld, -1); return c; }
  const fl = st === S.GLASS ? 3.9 : 3.6, big = H - y0 > 40, pw = det === 0 ? 1e9 : big ? 7.8 : 9, ph = det === 0 ? 1e9 : big ? fl * 2 : Math.max(3.6, Math.min(7.2, (H - y0) / 2 + .1));
  walls(B, p, y0, H, st, seed, hh, bld, pw, ph, 0, 1); cap(B, p, T, H, S.ROOF, seed, hh, bld); if (y0 > 2) cap(B, p, T, y0, S.SLAB, seed, hh, bld, -1);
  const ok = inside(p, c[0], c[1]); let R = 1e9; for (const q of p) R = Math.min(R, Math.hypot(q[0] - c[0], q[1] - c[1]));
  if (det === 2 || (det === 1 && H > 14)) { const Y = baris(st, y0, H, ph, 0, 1); for (let j = 1; j < Y.length - 1; j++) cap(B, p, T, Y[j][0] - .2, S.SLAB, seed, hh, bld); if (ok && big) walls(B, scaleP(p, .36, c), y0, H + 3, S.CORE, seed, hh, bld, 9, ph * 2); }
  if (det === 2 || (det === 0 && H > 60)) {         // mahkota menara, ruang mesin, tiang
    const k = hash(seed + p.length); if (ok && R > 7) { if (H > 90 && k < .55) { const q = scaleP(p, .62, c), h2 = H + 5 + k * 16; walls(B, q, H, h2, k < .3 ? st : S.EQUIP, seed, hh, bld, det ? 9 : 1e9, 9, 0, 1); cap(B, q, T, h2, S.ROOF, seed, hh, bld); } else boxAt(B, c[0], H, c[1], R * .8, 4.2, R * .7, k * 3, S.EQUIP, seed, bld); if (H > 150 && k > .35) boxAt(B, c[0], H + 4, c[1], .9, 18 + k * 24, .9, 0, S.EQUIP, seed, bld); }
  } else if (det === 1 && ok && R > 5 && H > 8) { for (let i = 0; i < 2; i++) { const a = hash(seed * 3 + i) * 6.28, r = R * .45; boxAt(B, c[0] + Math.cos(a) * r, H, c[1] + Math.sin(a) * r, 1.6 + hash(seed + i) * 2.4, 1.2 + hash(seed * 7 + i) * 1.4, 1.8, a, S.EQUIP, seed, bld); } }
  if (det >= 1 && !big && H > 6 && st !== S.HOLY) walls(B, p, H, H + .9, S.EQUIP, seed, hh, bld, 1e9, 9, H);
  return c;
}

// ---------- jalan ----------
class Rib { constructor() { this.p = []; this.u = []; this.i = []; this.n = 0; }
  v(x, z, t, a, b) { this.p.push(x, t, z); this.u.push(a, b); return this.n++; }
  strip(P, w, t, off = 0, u0 = 0, s0 = 0, s1 = 1e9) { let L = u0, pa = -1, pb = -1; const n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], c = P[i]; if (i) L += Math.hypot(c[0] - P[i - 1][0], c[1] - P[i - 1][1]); let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let m = 1; if (i && i < n - 1) { const ex = c[0] - a[0], ez = c[1] - a[1], q = Math.hypot(ex, ez) || 1; m = 1 / Math.max(.5, Math.abs((ex * dx + ez * dz) / q)); } const h0 = off - w / 2, h1 = off + w / 2, A = this.v(c[0] - dz * h0 * m, c[1] + dx * h0 * m, t, L, h0), D = this.v(c[0] - dz * h1 * m, c[1] + dx * h1 * m, t, L, h1); if (pa >= 0) this.i.push(pa, pb, D, pa, D, A); pa = A; pb = D; } }
  disc(x, z, r, t) { const m = r > 3 ? 14 : 9, y = t ? .6 : 0, c = this.v(x, z, t, 0, y), o = this.n; for (let k = 0; k < m; k++) this.v(x + Math.cos(k / m * 6.2832) * r, z + Math.sin(k / m * 6.2832) * r, t, 0, y); for (let k = 0; k < m; k++) this.i.push(c, o + (k + 1) % m, o + k); }
  /** tutup bundar di ujung jalan: di satu persimpangan cukup satu, yang paling lebar, digambar setelah jalan terakhir yang bertemu di situ. D = daftar [x, z, r] sesuai urutan jalan */
  static tutup(D) { const M = new Map(); D.forEach((d, i) => { const k = Math.round(d[0] * 10) * 1e6 + Math.round(d[1] * 10), m = M.get(k); M.set(k, m ? [Math.max(m[0], d[2]), i] : [d[2], i]); }); const A = new Float32Array(D.length); for (const [r, i] of M.values()) A[i] = r; return A; }
  /** hasil akhir, dibagi jadi empat perempat petak supaya yang di luar layar tidak ikut digambar. Segitiga yang melintasi garis tengah dipotong tepat di garisnya dan urutan lukisnya tetap. k = awal tiap bagian di i, s = [x, z, jari-jari] tiap bagian */
  out(ts) {
    const { p, u, i } = this, m = ts / 2, K = [[], [], [], []], sisi = (a, b, c) => a <= m && b <= m && c <= m ? 0 : a >= m && b >= m && c >= m ? 1 : 2, titik = (q) => q.i ?? (p.push(q[0], q[1], q[2]), u.push(q[3], q[4]), q.i = this.n++), V = (j) => { const q = [p[j * 3], p[j * 3 + 1], p[j * 3 + 2], u[j * 2], u[j * 2 + 1]]; q.i = j; return q; };
    const belah = (P, e) => { const L = [[], []]; for (let j = 0; j < P.length; j++) { const a = P[j], b = P[(j + 1) % P.length], sa = a[e] - m, sb = b[e] - m; if (sa <= 0) L[0].push(a); if (sa >= 0) L[1].push(a); if (sa * sb < 0) { const t = sa / (sa - sb), q = a.map((v, k) => v + (b[k] - v) * t); q[e] = m; q[1] = a[1]; L[0].push(q); L[1].push(q); } } return L; };
    for (let t = 0; t < i.length; t += 3) { const a = i[t], b = i[t + 1], c = i[t + 2], x = sisi(p[a * 3], p[b * 3], p[c * 3]), z = sisi(p[a * 3 + 2], p[b * 3 + 2], p[c * 3 + 2]); if (x < 2 && z < 2) { K[x + z * 2].push(a, b, c); continue; } belah([V(a), V(b), V(c)], 0).forEach((P, x) => P.length > 2 && belah(P, 2).forEach((Q, z) => { for (let k = 2; k < Q.length; k++) K[x + z * 2].push(titik(Q[0]), titik(Q[k - 1]), titik(Q[k])); })); }
    const k = [0], s = []; let n = 0; const I = new Uint32Array(K.reduce((a, q) => a + q.length, 0)); for (const q of K) { I.set(q, n); k.push(n += q.length); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const j of q) { const x = p[j * 3], z = p[j * 3 + 2]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } s.push([(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 2]); }
    return { p: new Float32Array(p), u: new Float32Array(u), i: I, k, s };
  }
  /** isi sudut persimpangan: C sudut tajam, L titik lengkung */
  sudut(C, L, t) { const c = this.v(C[0], C[1], t, 0, .6), o = this.n; for (const p of L) this.v(p[0], p[1], t, 0, .6); const a = L[0], b = L.at(-1), kiri = (a[0] - C[0]) * (b[1] - C[1]) - (a[1] - C[1]) * (b[0] - C[0]) > 0; for (let k = 1; k < L.length; k++) if (kiri) this.i.push(c, o + k, o + k - 1); else this.i.push(c, o + k - 1, o + k); }
}
const trim = (P, a) => { if (P.length < 2) return P; const Q = P.map((q) => q.slice()); for (const rev of [0, 1]) { if (rev) Q.reverse(); let r = a; while (Q.length > 1) { const d = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]); if (d > r) { const k = r / d; Q[0] = [Q[0][0] + (Q[1][0] - Q[0][0]) * k, Q[0][1] + (Q[1][1] - Q[0][1]) * k]; break; } r -= d; Q.shift(); } if (rev) Q.reverse(); } return Q; };
function deck(B, a, b, ya, yb, w, st, along, seed) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .2) return along; if (L > 20) { const n = Math.ceil(L / 18), q = (i) => [a[0] + dx * i / n, a[1] + dz * i / n], h = (i) => ya + (yb - ya) * i / n; for (let i = 0; i < n; i++) along = deck(B, q(i), q(i + 1), h(i), h(i + 1), w, st, along, seed); return along; } const p0 = B.pan.length / 6, nx = -dz / L * w / 2, nz = dx / L * w / 2, th = 1.25, pr = st === S.RAIL ? .9 : 1.0, X = (p, s, y) => [p[0] + nx * s, y, p[1] + nz * s], NN = [nx / (w / 2), 0, nz / (w / 2)];
  B.quad(X(a, -1, ya), X(a, 1, ya), X(b, 1, yb), X(b, -1, yb), [0, 1, 0], along, along + L, -w / 2, w / 2, st, seed, 1, -1);
  for (const s of [1, -1]) { const lo = (y) => y < 2.6 ? 0 : y - th, N = [NN[0] * s, 0, NN[2] * s]; B.quad(X(a, s, lo(ya)), X(a, s, ya + pr), X(b, s, yb + pr), X(b, s, lo(yb)), N, along, along + L, 0, 2.2, S.DECK, seed, 1, -1); B.quad(X(a, s * .965, ya), X(a, s * .965, ya + pr), X(b, s * .965, yb + pr), X(b, s * .965, yb), [-N[0], 0, -N[2]], along, along + L, 0, 1, S.DECK, seed, 1, -1); B.quad(X(a, s * .965, ya + pr), X(a, s, ya + pr), X(b, s, yb + pr), X(b, s * .965, yb + pr), [0, 1, 0], along, along + L, 0, .3, S.DECK, seed, 1, -1); }
  if (ya > 2.6 && yb > 2.6) B.quad(X(a, -1, ya - th), X(a, 1, ya - th), X(b, 1, yb - th), X(b, -1, yb - th), [0, -1, 0], along, along + L, 0, w, S.DECK, seed, 1, -1);
  (B.dk ||= []).push(a[0], ya, a[1], b[0], yb, b[1], w / 2, p0, B.pan.length / 6);
  if (Math.floor((along + L) / 32) !== Math.floor(along / 32) && ya > 3.4) { const an = Math.atan2(dz, dx), p1 = B.pan.length / 6; boxAt(B, a[0], 0, a[1], 1.9, ya - th - 1.1, 2.4, an, S.DECK, seed, -1); boxAt(B, a[0], ya - th - 1.2, a[1], 2.2, 1.2, w * .86, an, S.DECK, seed, -1); (B.pl ||= []).push(a[0], a[1], ya - th, an, p1, B.pan.length / 6); }
  return along + L;
}

/** jenis bidang tanah yang diberi lampu taman (rumput, lapangan, pelataran, taman) dan lampu dermaga */
const TERANG = new Set([0, 3, 4, 7, 11]);
/** lampu pendek di tepi jalan setapak dalam taman, di pinggir pelataran, dan di pinggir dermaga. Sudutnya ditambah 100 sebagai tanda lampu pendek */
function lampuTaman(L, bid, jln, ged, H, basah, ts, G) {
  const kotak = bid.map((P) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of P.V) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; }), Kb = new Kisi(ts / 40), Kr = new Kisi(ts / 40), Kg = new Kisi(ts / 40), rs = [];
  bid.forEach((P, i) => { if (P.t !== 11) Kb.taruh(i, ...kotak[i]); }); for (const r of jln) for (let k = 1; k < r.P.length; k++) { const a = r.P[k - 1], b = r.P[k], h = r.w + 1.1; Kr.taruh(rs.length, Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h); rs.push([a, b, r]); }
  ged.forEach((g, i) => { if (!g.p) return; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of g.p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } Kg.taruh(i, a - 1.5, b - 1.5, c + 1.5, d + 1.5); });
  const dlm = (x, z) => Kb.di(x, z).some((i) => { const P = bid[i], k = kotak[i]; if (x < k[0] || z < k[1] || x > k[2] || z > k[3]) return false; for (let e = 0; e < P.I.length; e += 3) { const [a, b, c] = [P.V[P.I[e]], P.V[P.I[e + 1]], P.V[P.I[e + 2]]], s = (p, r) => (r[0] - p[0]) * (z - p[1]) - (r[1] - p[1]) * (x - p[0]), u = s(a, b), v = s(b, c), w = s(c, a); if (u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0) return true; } return false; });
  const bebas = (x, z, sendiri) => { if (x < 22 || z < 22 || x > ts - 22 || z > ts - 22 || basah(x, z)) return false; for (let i = 0; i < L.length; i += 3) if ((L[i] - x) ** 2 + (L[i + 1] - z) ** 2 < 196) return false;
    for (const i of Kr.di(x, z)) { const [[ax, az], [bx, bz], r] = rs[i], h = r.w + (r === sendiri ? .45 : 1.1), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 < h * h) return false; }
    for (const i of Kg.di(x, z)) { const p = ged[i].p; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j]; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if ((ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 < 2) return false; } if (c) return false; }
    if (H?.n) { const gs = ts / 40, a = Math.min(39, x / gs | 0), b = Math.min(39, z / gs | 0); for (let i = Math.max(0, a - 1); i <= Math.min(39, a + 1); i++) for (let j = Math.max(0, b - 1); j <= Math.min(39, b + 1); j++) for (let k = H.grid[j * 40 + i]; k < H.grid[j * 40 + i + 1]; k++) { const o = H.list[k] * 4; if (Math.hypot(H.A[o] - x, H.A[o + 1] - z) < Math.hypot(H.A[o + 2], H.A[o + 3]) / 2 + .8) return false; } } return true; };
  let n = 0; const taruh = (x, z, a, r) => { if (n < 340 && bebas(x, z, r)) { L.push(x, z, a + 100); n++; } };
  for (const P of bid) { if (P.t !== 11 && P.t !== 4) continue; const E = new Map(); let A = 0, K = 0; for (let e = 0; e < P.I.length; e += 3) { const t = [P.I[e], P.I[e + 1], P.I[e + 2]], [a, b, c] = t.map((i) => P.V[i]); A += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2; for (let j = 0; j < 3; j++) { const i0 = t[j], i1 = t[(j + 1) % 3], k = Math.min(i0, i1) * 65536 + Math.max(i0, i1); E.has(k) ? E.set(k, null) : E.set(k, [P.V[i0], P.V[i1], P.V[t[(j + 2) % 3]]]); } }
    for (const e of E.values()) if (e) K += Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); const lb = A / (K / 2 || 1), tp = Math.min(1.6, lb * .16); if (lb < 2.4) continue; for (const e of E.values()) { if (!e) continue; const [[ax, az], [bx, bz], c] = e, dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); if (l < 14) continue; let nx = -dz / l, nz = dx / l; if ((c[0] - ax) * nx + (c[1] - az) * nz < 0) { nx = -nx; nz = -nz; } for (let j = 0, m = Math.max(1, Math.round(l / 28)); j < m; j++) { const f = (j + .5) / m; taruh(ax + dx * f + nx * tp, az + dz * f + nz * tp, Math.atan2(nx, nz)); } } }
  for (const r of jln) if ((r.c === 9 || r.c === 8) && r.w > .9) { // jalan lebar diberi lampu di kedua sisinya, yang sempit berselang-seling
    const lebar = r.w > 5, jr = lebar ? 26 : 30; let al = 10, s = 1; for (let k = 1; k < r.P.length; k++) { const [ax, az] = r.P[k - 1], [bx, bz] = r.P[k], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
      for (; al < l; al += jr) for (const e of lebar ? [1, -1] : [s = -s]) { const x = ax + dx / l * al + dz / l * e * (r.w + .8), z = az + dz / l * al - dx / l * e * (r.w + .8); if (dlm(x, z)) taruh(x, z, Math.atan2(-dz * e, dx * e), r); } al -= l; } }
  // jalan yang menikung tajam melebar di sudutnya: buang lampu yang ternyata jatuh di aspalnya
  const Kl = new Kisi(ts / 40), g = ts / 40, buang = new Set(), { p, i: I } = G; for (let e = L.length - n * 3; e < L.length; e += 3) Kl.taruh(e, L[e], L[e + 1], L[e], L[e + 1]);
  for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, y = Math.round(p[a + 1]); if (y !== 1 && y !== 2 && y !== 6) continue; const x0 = Math.min(p[a], p[b], p[c]), x1 = Math.max(p[a], p[b], p[c]), z0 = Math.min(p[a + 2], p[b + 2], p[c + 2]), z1 = Math.max(p[a + 2], p[b + 2], p[c + 2]);
    for (let u = Math.max(0, Math.floor(x0 / g)); u <= Math.min(39, Math.floor(x1 / g)); u++) for (let v = Math.max(0, Math.floor(z0 / g)); v <= Math.min(39, Math.floor(z1 / g)); v++) for (const e of Kl.L[v * 40 + u] || []) { const x = L[e], z = L[e + 1]; if (x < x0 || x > x1 || z < z0 || z > z1) continue; const s = (P, Q) => (p[Q] - p[P]) * (z - p[P + 2]) - (p[Q + 2] - p[P + 2]) * (x - p[P]), q = s(a, b), r = s(b, c), w = s(c, a); if (q >= 0 && r >= 0 && w >= 0 || q <= 0 && r <= 0 && w <= 0) buang.add(e); } }
  for (const e of [...buang].sort((a, b) => b - a)) L.splice(e, 3);
}

/** persimpangan: sambungkan ujung jalan yang tidak tepat bertemu, lalu bulatkan sudut-sudutnya (hasil di sdt) */
function simpang(R, parts, ts, sdt) {
  const K = new Kisi(ts / 40), rs = [], nd = new Map(), sim = [], kunci = (p) => Math.round(p[0] * 5) + 40960 + (Math.round(p[1] * 5) + 40960) * 131072, lengan = (p, q, r) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); return l > 1 ? { x: dx / l, z: dz / l, w: r.w / 2, l, c: r.c, a: Math.atan2(dz, dx) } : null; };
  R.forEach((r, i) => { if (r.c > 8) return; for (const P of parts[i]) P.forEach((p, k) => { const q = kunci(p); let n = nd.get(q); if (!n) nd.set(q, n = { p, L: [], i, lain: 0 }); if (n.i !== i) n.lain = 1; for (const e of [k - 1, k + 1]) if (P[e]) { const l = lengan(p, P[e], r); if (l) n.L.push(l); } if (k) { const a = P[k - 1], h = r.w / 2 + 8; K.taruh(rs.length, Math.min(a[0], p[0]) - h, Math.min(a[1], p[1]) - h, Math.max(a[0], p[0]) + h, Math.max(a[1], p[1]) + h); rs.push([a, p, r, i]); } }); });
  R.forEach((r, i) => { if (r.c > 8) return; for (const P of parts[i]) for (const akhir of [0, 1]) {
    const p = akhir ? P[P.length - 1] : P[0], n = nd.get(kunci(p)); if (!n || n.lain || P.length < 2) continue; let bd = 1e9, T = null; for (const j of K.di(p[0], p[1])) { const [a, b, o, m] = rs[j]; if (m === i) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d - o.w / 2 < 3.5 && d < bd) { bd = d; T = [q, a, b, o]; } }
    if (!T) continue; const [q, a, b, o] = T, L = [lengan(q, a, o), lengan(q, b, o), lengan(q, akhir ? P[P.length - 2] : P[1], r)]; if (bd > .3) { if (akhir) P.push(q); else P.unshift(q); } sim.push({ p: q, L: L.filter(Boolean) });
  } });
  for (const { p, L } of [...nd.values(), ...sim]) {
    if (L.length < 3) continue; L.sort((a, b) => a.a - b.a); L.forEach((a, i) => {
      const b = L[(i + 1) % L.length]; let th = b.a - a.a; if (th <= 0) th += Math.PI * 2; if (th < .4 || th > 2.7) return; const s = Math.sin(th), C = [p[0] + (a.x * b.w + b.x * a.w) / s, p[1] + (a.z * b.w + b.z * a.w) / s], sa = (b.w + a.w * Math.cos(th)) / s, sb = (a.w + b.w * Math.cos(th)) / s, tn = Math.tan(th / 2), cb = Math.max(a.c, b.c), r = Math.min(cb <= 4 ? 6 : cb <= 6 ? 2.6 : 1.7, (a.l * .8 - sa) * tn, (b.l * .8 - sb) * tn); if (r < .7) return;
      const t = r / tn, hb = r / Math.sin(th / 2), bx = a.x + b.x, bz = a.z + b.z, bl = Math.hypot(bx, bz), O = [C[0] + bx / bl * hb, C[1] + bz / bl * hb], a0 = Math.atan2(C[1] + a.z * t - O[1], C[0] + a.x * t - O[0]); let da = Math.atan2(C[1] + b.z * t - O[1], C[0] + b.x * t - O[0]) - a0; if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; const m = Math.max(3, Math.round(Math.abs(da) * (cb <= 4 ? 5 : 3))), c = Math.min(a.c, b.c);
      sdt.push({ C, O, r, L: Array.from({ length: m + 1 }, (_, k) => [O[0] + Math.cos(a0 + da * k / m) * r, O[1] + Math.sin(a0 + da * k / m) * r]), t: cb <= 4 ? 1 : 2, k: c <= 4 ? c : -1 });
    });
  }
}

/** ambil data petak; berkas boleh berisi satu petak, atau beberapa petak sekaligus (kunci -> petak) */
const packs = new Map();
export async function loadTile(url, key) { if (!url.includes('/packs/')) return (await fetch(url)).json(); if (!packs.has(url)) { const p = fetch(url).then((r) => r.json()); p.catch(() => packs.delete(url)); packs.set(url, p); if (packs.size > 5) packs.delete(packs.keys().next().value); } return (await packs.get(url))[key]; }
/** jalan milik petak tetangga yang menjorok ke petak lain (dibuat tools/lintas.js) */
let lintas = null; const muatLintas = (url) => lintas ||= fetch(new URL('../lintas.json', url)).then((r) => r.ok ? r.json() : {}).catch(() => ({}));
/** tugas petak dari city.js: { url, key, ts, q, skip, tanam, menara } */
export const muat = async (m) => { const [j, l] = await Promise.all([loadTile(m.url, m.key), muatLintas(m.url)]); return buildTile(j, m.key, m.ts, m.q, m.skip, m.tanam, l[m.key], m.menara); };
export async function buildTile(j, key, ts, q, skip = [], tanam = [], tamu = [], menara = []) {
  const D = await unpack(j), jln = [], sdt = [], zebra = [], bid = [], [tx, tz] = key.split('_').map(Number), out = { key }, sd = tx * 131 + tz * 17, SK = skip.map(([x, z, r, jl]) => [x - tx * ts, z - tz * ts, r * r, jl]), lajur = lajurLandas(tx, tz, ts), pad = padLandas(tx, tz, ts), kena = (x, z, jl) => SK.some((s) => (!jl || s[3]) && (x - s[0]) ** 2 + (z - s[1]) ** 2 < s[2]) || lajur.length + pad.length > 0 && !jl && bersihLandas(x + tx * ts, z + tz * ts);
  { // rumah
    let n = D.Hx ? D.Hx.length : 0; const buangH = new Set(BUANG_REL[key]?.[1]), C = ts / 4, cells = Array.from({ length: 16 }, () => []), X = new Float32Array(n), Z = new Float32Array(n); let x = 0, z = 0;
    for (let i = 0; i < n; i++) { x += D.Hx[i]; z += D.Hz[i]; X[i] = x / q; Z[i] = z / q; if (kena(X[i], Z[i]) || buangH.has(i)) continue; cells[Math.min(3, X[i] / C | 0) + 4 * Math.min(3, Z[i] / C | 0)].push(i); }
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), cs = new Uint32Array(17); let o = 0;
    cells.forEach((c, k) => { cs[k] = o; c.sort((a, b) => D.Hw[b] * D.Hd[b] - D.Hw[a] * D.Hd[a]); for (const i of c) { A[o * 4] = X[i]; A[o * 4 + 1] = Z[i]; A[o * 4 + 2] = D.Hw[i] / 4; A[o * 4 + 3] = D.Hd[i] / 4; B[o * 4] = D.Ha[i] / 255 * Math.PI / 2; B[o * 4 + 1] = D.Hh[i] / 8; B[o * 4 + 2] = D.Hs[i]; B[o * 4 + 3] = hash(i + sd); o++; } }); cs[16] = n = o;
    const G = 40, gs = ts / G, cnt = new Uint32Array(G * G + 1), gi = (i) => Math.min(G - 1, A[i * 4] / gs | 0) + G * Math.min(G - 1, A[i * 4 + 1] / gs | 0); for (let i = 0; i < n; i++) cnt[gi(i) + 1]++; for (let i = 0; i < G * G; i++) cnt[i + 1] += cnt[i]; const li = new Uint32Array(n), w = cnt.slice(); for (let i = 0; i < n; i++) li[w[gi(i)]++] = i;
    out.H = { n, A, B, cs, grid: cnt, list: li };
  }
  const B = new Panels(8192), polys = [], buangB = new Set(BUANG_REL[key]?.[0]);
  if (D.Bn) { let o = 0; for (let i = 0; i < D.Bn.length; i++) { const p = []; let x = 0, z = 0; for (let k = 0; k < D.Bn[i]; k++) { x += D.Bxy[o++]; z += D.Bxy[o++]; p.push([x / q, z / q]); } if (buangB.has(i)) { polys.push({ p, h: -9, b: -9, s: S.RUKO }); continue; } if (SK.length || lajur.length) { let cx = 0, cz = 0; for (const e of p) { cx += e[0] / p.length; cz += e[1] / p.length; } if (kena(cx, cz)) { polys.push({ p, h: -9, b: -9, s: S.RUKO }); continue; } } const h = D.Bh[i] / 10, b = D.Bb[i] / 10; building(B, p, b, h, D.Bs[i], hash(i * 1.7 + sd) * 255 | 0, i, 1); polys.push({ p, h, b, s: D.Bs[i] }); } }
  const bidL = [];
  const G = new Rib(), R = [], road = { n: [], w: [], c: [], f: [], a: [], b: [], m: [], xy: [], y: [] };
  if (D.Rn) {
    let o = 0, yo = 0; for (let i = 0; i < D.Rn.length; i++) { const P = [], Y = []; let x = 0, z = 0, hi = 0; for (let k = 0; k < D.Rn[i]; k++) { x += D.Rxy[o++]; z += D.Rxy[o++]; P.push([x / q, z / q]); const y = D.Ry[yo++] / 8; Y.push(y); hi = Math.max(hi, y); } R.push({ P, Y, hi, c: D.Rc[i], w: D.Rw[i] / 10, f: D.Rf[i] }); if (D.Rc[i] <= 4) { road.n.push(P.length); road.w.push(D.Rw[i] / 10); road.c.push(D.Rc[i]); road.f.push(D.Rf[i]); road.a.push(D.Ra[i]); road.b.push(D.Rb[i]); road.m.push(D.Rm[i]); for (let k = 0; k < P.length; k++) { road.xy.push(P[k][0], P[k][1]); road.y.push(Y[k]); } } }
    const pot = SK.some((s) => s[3]), parts = R.map((r) => { if (r.hi < .3 && !pot) return [r.P]; const a = []; let c = []; r.P.forEach((p, k) => { if (r.Y[k] < .3 && !(pot && kena(p[0], p[1], 1))) c.push(p); else { if (c.length > 1) a.push(c); c = []; } }); if (c.length > 1) a.push(c); return a; });
    simpang(R, parts, ts, sdt); const uj = [];
    R.forEach((r, i) => { const e = r.c <= 4 ? 4.6 : r.c === 9 ? 0 : 1.1; for (const P of parts[i]) if (P.length > 1) jln.push({ P, h: (r.w + e) / 2, w: r.w / 2, c: r.c, k: r.c <= 4 }); if (e) for (const P of parts[i]) if (r.c <= 7) uj.push([...P[0], (r.w + e) / 2], [...P[P.length - 1], (r.w + e) / 2]); });
    { const A = Rib.tutup(uj); let n = 0; R.forEach((r, i) => { const e = r.c <= 4 ? 4.6 : r.c === 9 ? 0 : 1.1; if (e) for (const P of parts[i]) { G.strip(P, r.w + e, 0); if (r.c <= 7) for (const q of [P[0], P[P.length - 1]]) { const a = A[n++]; if (a) G.disc(...q, a, 0); } } }); }
    // gang digambar lebih dulu supaya jalan besar menutup ujungnya
    for (const g of [2, 5, 1]) { for (const q of sdt) if (q.t === g) G.sudut(q.C, q.L, g); const J = [], jenis = (r) => r.c <= 4 ? 1 : r.c === 9 ? 5 : 2; R.forEach((r, i) => { if (jenis(r) === g && r.w > 3) for (const P of parts[i]) J.push([...P[0], r.w / 2], [...P[P.length - 1], r.w / 2]); }); const A = Rib.tutup(J); let n = 0; R.forEach((r, i) => { if (jenis(r) === g) for (const P of parts[i]) { G.strip(P, r.w, g); if (r.w > 3) for (const q of [P[0], P[P.length - 1]]) { const a = A[n++]; if (a) G.disc(...q, a, g); } } }); }
    R.forEach((r, i) => { if (r.c > 4 || r.w < 5) return; for (const P0 of parts[i]) { let L = 0; for (let k = 1; k < P0.length; k++) L += Math.hypot(P0[k][0] - P0[k - 1][0], P0[k][1] - P0[k - 1][1]); if (L < 22) continue; const P = trim(P0, 8), one = r.f & 1, nl = Math.max(one ? 1 : 2, Math.round(r.w / 3.4)); G.strip(P, .16, 3, r.w / 2 - .3); G.strip(P, .16, 3, -r.w / 2 + .3); for (let k = 1; k < nl; k++) { const of = -r.w / 2 + r.w * k / nl; G.strip(P, !one && k * 2 === nl ? .3 : .14, !one && k * 2 === nl ? 3 : 4, of); } } });
    for (const r of R) if (r.hi >= .3) { let al = 0; for (let k = 1; k < r.P.length; k++) if (r.Y[k] >= .3 || r.Y[k - 1] >= .3) al = deck(B, r.P[k - 1], r.P[k], Math.max(.05, r.Y[k - 1]), Math.max(.05, r.Y[k]), r.w + .8, S.DECKTOP, al, (r.c <= 2 ? 128 : 0) + Math.round(r.w / 3.4)); }
  }
  if (D.Ln) { let o = 0, yo = 0; for (let i = 0; i < D.Ln.length; i++) { const P = [], Y = []; let x = 0, z = 0; for (let k = 0; k < D.Ln[i]; k++) { x += D.Lxy[o++]; z += D.Lxy[o++]; P.push([x / q, z / q]); Y.push(D.Ly[yo++] / 8); } if (Math.max(...Y) < .3) { G.strip(P, 4.2, 6); jln.push({ P, h: 2.1, w: 2.1, c: -1 }); } else { let al = 0; for (let k = 1; k < P.length; k++) al = deck(B, P[k - 1], P[k], Math.max(.05, Y[k - 1]), Math.max(.05, Y[k]), 5.2, S.RAIL, al, 1); } } }
  // MRT layang, dan rel KRL di tanah yang digeser tools/rel.js, tidak ada di petak: dibuat dari jalurnya
  for (const l of LIN) for (const P0 of l.P) { let al = 0, C = []; const X = tx * ts, Z = tz * ts, tanah = () => { if (C.length > 1) { G.strip(C, 4.2, 6); jln.push({ P: C, h: 2.1, w: 2.1, c: -1 }); } C = []; }; for (let i = 1; i < P0.length; i++) { const [a, b] = [P0[i - 1], P0[i]]; if (Math.max(a[0], b[0]) < X - 20 || Math.min(a[0], b[0]) > X + ts + 20 || Math.max(a[1], b[1]) < Z - 20 || Math.min(a[1], b[1]) > Z + ts + 20) { tanah(); continue; } const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 18)); for (let e = 0; e < n; e++) { const f = (t) => [a[0] + (b[0] - a[0]) * t - X, a[1] + (b[1] - a[1]) * t - Z], u = f(e / n), v = f((e + 1) / n), mx = (u[0] + v[0]) / 2, mz = (u[1] + v[1]) / 2, ya = a[2] + (b[2] - a[2]) * e / n, yb = a[2] + (b[2] - a[2]) * (e + 1) / n, dlm = mx >= 0 && mz >= 0 && mx < ts && mz < ts; if (dlm && Math.max(ya, yb) < .3) { if (!C.length) C.push(u); C.push(v); } else { tanah(); if (dlm && l.j === 'mrt') al = deck(B, u, v, Math.max(.05, ya), Math.max(.05, yb), 5.2, S.RAIL, al, 1); } } } tanah(); }
  if (D.Zx) for (let i = 0; i < D.Zx.length; i++) { const a = D.Za[i] / 1000, w = D.Zw[i] / 10, x = D.Zx[i] / q, z = D.Zz[i] / q, dx = Math.sin(a), dz = Math.cos(a), P = [[x - dx * 2, z - dz * 2], [x + dx * 2, z + dz * 2]]; G.strip(P, w - .8, 7); zebra.push([x, z, a, w / 2]); }
  out.G = G.out(ts); const pn = sekat(B.out(), ts); out.P = pn; out.polys = polys; out.dk = new Float32Array(B.dk || []); out.pl = new Float32Array(B.pl || []);
  out.road = { n: new Uint16Array(road.n), w: new Float32Array(road.w), c: new Uint8Array(road.c), f: new Uint8Array(road.f), a: new Uint32Array(road.a), b: new Uint32Array(road.b), m: new Uint16Array(road.m), xy: new Float32Array(road.xy), y: new Float32Array(road.y) };
  const glg = Math.floor(GELANG.x / ts) === tx && Math.floor(GELANG.z / ts) === tz; // petak yang memuat GBK
  if (D.At || pad.length) { // bidang tanah; segitiganya dibalik supaya menghadap ke atas
    const p = [], ix = []; let v = 0, k = 0;
    for (let i = 0; i < (D.At?.length || 0); i++) {
      const t = D.At[i], V = []; let x = 0, z = 0; for (let e = 0; e < D.An[i]; e++, v++) { x += D.Av[v * 2]; z += D.Av[v * 2 + 1]; V.push([x / q, z / q]); } let P = { t, V, I: Array.from(D.Ai.subarray(k, k + D.Am[i])) }; k += D.Am[i]; if (t === 1) for (const l of lajur) P = gorong(P, l); if (t === 1 || t === 11) bid.push(P); if (TERANG.has(t)) bidL.push(P);
      const o = p.length / 3; for (const [a, b] of P.V) p.push(a, t, b); for (let e = 0; e < P.I.length; e += 3) ix.push(o + P.I[e], o + P.I[e + 2], o + P.I[e + 1]);
    }
    if (glg) { const o = p.length / 3, n = 72, X = GELANG.x - tx * ts, Z = GELANG.z - tz * ts; for (let e = 0; e < n; e++) { const h = e / n * 6.28319, c = Math.cos(h), d = Math.sin(h); p.push(X + c * GELANG.A, 4, Z + d * GELANG.B, X + c * (GELANG.A + GELANG.w), 4, Z + d * (GELANG.B + GELANG.w)); const i = o + e * 2, j = o + (e + 1) % n * 2; ix.push(i, j + 1, i + 1, i, j, j + 1); } }
    for (const [a, b] of pad) { const o = p.length / 3, n = 28; p.push(a, 9, b); for (let e = 0; e < n; e++) { const h = e / n * 6.28319; p.push(a + Math.cos(h) * 11, 9, b + Math.sin(h) * 11); ix.push(o, o + 1 + (e + 1) % n, o + 1 + e); } }
    out.A = { p: new Float32Array(p), i: new Uint32Array(ix) };
  }
  for (const t of tamu) { let x = t[2] / q, z = t[3] / q; const P = [[x, z]]; for (let k = 4; k < t.length; k += 2) { x += t[k] / q; z += t[k + 1] / q; P.push([x, z]); } const c = t[0], w = t[1] / 10; jln.push({ P, h: (w + (c < 0 || c === 9 ? 0 : c <= 4 ? 4.6 : 1.1)) / 2, w: w / 2, c, k: c >= 0 && c <= 4 }); }
  const tn = tepian(bid, jln, { ts, zebra, sudut: sdt, ged: polys.concat(menara), H: out.H, sd: Math.abs(sd) % 997 }), basah = (x, z) => tn.W && (airDi(tn.W, x, z)?.j || 0) > 0; out.W = tn.W; out.air = tn.air; out.B = tn.B;
  { const n0 = D.Tx ? D.Tx.length : 0, C = ts / 4, cells = Array.from({ length: 16 }, () => []); let x = 0, z = 0, n = 0; const X = [], Z = []; for (let i = 0; i < n0; i++) { x += D.Tx[i]; z += D.Tz[i]; X.push(x / q); Z.push(z / q); /* hanya sebagian pohon yang ditanam supaya kota tidak tertutup daun */ if (hash(i * 5.3 + sd * 1.9) > .3 || kena(X[i], Z[i]) || basah(X[i], Z[i]) || glg && LAPAK.some((L) => Math.hypot(X[i] + tx * ts - GELANG.x - L[1], Z[i] + tz * ts - GELANG.z - L[2]) < L[4] / 2 + 3.5)) continue; n++; cells[Math.min(3, X[i] / C | 0) + 4 * Math.min(3, Z[i] / C | 0)].push(i); } const Tk = [...(D.Tk || [])]; tanam.forEach(([a, b], j) => { const i = n0 + j; X[i] = a - tx * ts; Z[i] = b - tz * ts; Tk[i] = 1; n++; cells[Math.min(3, X[i] / C | 0) + 4 * Math.min(3, Z[i] / C | 0)].push(i); }); const T = new Float32Array(n * 4), cs = new Uint32Array(17); let o = 0; cells.forEach((c, k) => { cs[k] = o; c.sort((a, b) => Tk[a] - Tk[b]); for (const i of c) { T[o * 4] = X[i]; T[o * 4 + 1] = Z[i]; T[o * 4 + 2] = .75 + hash(i + sd) * .6; T[o * 4 + 3] = Tk[i] + hash(i * 3 + sd) * .9; o++; } }); cs[16] = o; out.T = { n, T, cs }; }
  { const n = D.Px ? D.Px.length : 0, L = []; for (let i = 0; i < n; i++) if (!basah(D.Px[i] / q, D.Pz[i] / q)) L.push(D.Px[i] / q, D.Pz[i] / q, D.Pa[i] / 255 * Math.PI * 2);
    if (bidL.length) lampuTaman(L, bidL, jln, polys.concat(menara), out.H, basah, ts, out.G); out.L = new Float32Array(L); }
  for (const d of [out.A, out.G]) if (d?.i.length) petakTanah(d, ts); return out;
}
/** daftar segitiga jalan dan bidang tanah per petak kecil (40 × 40), supaya jenis tanah di satu titik ditemukan tanpa memeriksa semuanya.
 *  d.o = awal daftar tiap petak, d.l = nomor segitiganya; yang menjulur keluar petak kota masuk petak tepi */
export const KOTAK = 40;
export function petakTanah(d, ts) {
  const { p, i } = d, N = KOTAK, g = ts / N, m = i.length / 3, R = new Uint8Array(m * 4), o = d.o = new Uint32Array(N * N + 1), c = (v) => v <= 0 ? 0 : v >= ts ? N - 1 : v / g | 0;
  for (let k = 0; k < m; k++) { const a = i[k * 3] * 3, b = i[k * 3 + 1] * 3, e = i[k * 3 + 2] * 3, x0 = R[k * 4] = c(Math.min(p[a], p[b], p[e])), z0 = R[k * 4 + 1] = c(Math.min(p[a + 2], p[b + 2], p[e + 2])), x1 = R[k * 4 + 2] = c(Math.max(p[a], p[b], p[e])), z1 = R[k * 4 + 3] = c(Math.max(p[a + 2], p[b + 2], p[e + 2])); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) o[z * N + x + 1]++; }
  for (let k = 0; k < N * N; k++) o[k + 1] += o[k]; const l = d.l = new (m < 65536 ? Uint16Array : Uint32Array)(o[N * N]), t = o.slice(); for (let k = 0; k < m; k++) for (let z = R[k * 4 + 1]; z <= R[k * 4 + 3]; z++) for (let x = R[k * 4]; x <= R[k * 4 + 2]; x++) l[t[z * N + x]++] = k;
}
export function buildTower(p, y0, H, st, seed, bld) { const B = new Panels(2048); building(B, p, y0, H, st, seed, bld, 2); return B.out(); }
export const buffers = (o, a = []) => { for (const k in o) { const v = o[k]; if (ArrayBuffer.isView(v)) { if (!a.includes(v.buffer)) a.push(v.buffer); } else if (v && typeof v === 'object' && !Array.isArray(v)) buffers(v, a); } return a; };

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async (e) => {
    const m = e.data; try { const r = m.t === 'tile' ? await muat(m) : buildTower(...m.a); self.postMessage({ id: m.id, r }, buffers(r)); } catch (x) { self.postMessage({ id: m.id, err: String(x) }); }
  };
}
