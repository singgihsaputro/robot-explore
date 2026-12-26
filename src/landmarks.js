// Bangunan ikonik bentuk khusus: Monas, Tugu Selamat Datang, kubah + menara Istiqlal, dan pendaftaran Stadion Utama GBK (bentuknya di stadion.js). Disusun dari panel agar ikut bisa runtuh.
import { S, boxAt, earclip } from './worker.js';
import { GBK, gelora, panggung, tengah, UNDAK } from './stadion.js';
import { lapakKota } from './halaman.js';
import { videotronKota } from './videotron.js';

const N3 = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((x) => x / l); };
/** cincin titik per ketinggian -> panel; tiap cincin {y, p:[[x,z]...]} */
function loft(B, rings, st, t, seg = 1, hh = 20) {
  let v = 0; for (let j = 0; j < rings.length - 1; j++) { const a = rings[j], b = rings[j + 1], n = a.p.length, dv = Math.hypot(b.y - a.y, Math.hypot(...a.p[0]) - Math.hypot(...b.p[0])); let u = 0; for (let i = 0; i < n; i++) { const p = a.p[i], q = a.p[(i + 1) % n], r = b.p[(i + 1) % n], s = b.p[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]) + .01, k = Math.max(1, seg), P = (e, f, w, y) => [t.ox + e[0] + (f[0] - e[0]) * w, y, t.oz + e[1] + (f[1] - e[1]) * w]; for (let m = 0; m < k; m++) { const A = P(p, q, m / k, a.y), D = P(p, q, (m + 1) / k, a.y), C = P(s, r, (m + 1) / k, b.y), E = P(s, r, m / k, b.y); let nn = N3(A, E, D); if (!isFinite(nn[0]) || Math.hypot(...nn) < .5) nn = N3(D, E, C); B.quad(A, E, C, D, nn, u + L * m / k, u + L * (m + 1) / k, v, v + dv, st, t.sd, hh, t.slot); } u += L; } v += dv; }
}
const sq = (h, y, c = 0) => ({ y, p: c ? [[-h, -h + c], [-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c]] : [[-h, -h], [h, -h], [h, h], [-h, h]] });
const el = (a, b, y, n = 48, tw = 0) => ({ y, p: Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.28319 + tw) * a, Math.sin(i / n * 6.28319 + tw) * b]) });
const disc = (B, t, p, y, st) => { const T = earclip(p), P = [], U = []; for (const q of p) { P.push(t.ox + q[0], y, t.oz + q[1]); U.push(...q); } B.add(P, [0, 1, 0], U, T.map((_, i) => T[i - i % 3 + 2 - i % 3]), st, t.sd, 20, t.slot); };
const lerpR = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return { y: a.y + (b.y - a.y) * k, p: a.p.map((q, j) => [q[0] + (b.p[j][0] - q[0]) * k, q[1] + (b.p[j][1] - q[1]) * k]) }; });

const monas = (B, t, d) => { t = { ...t, sd: 253 }; // 253 = marmer yang disorot lampu warna pada malam hari
  const s = d ? 3 : 1; loft(B, [sq(40, 0), sq(40, 3.2)], S.MARBLE, t, d ? 8 : 1); disc(B, t, sq(40, 0).p, 3.2, S.MARBLE); loft(B, [sq(10, 3.2), sq(8.4, 6.5), sq(9.4, 10), sq(14, 14), sq(22.5, 16.6), sq(22.5, 18.2)], S.MARBLE, t, s * 2); disc(B, t, sq(22.5, 0).p, 18.2, S.MARBLE);
  const sh = [sq(7.6, 18.2, 1.2), sq(5.4, 24, .8), sq(4.4, 40, .6)]; loft(B, sh, S.MARBLE, t, 1); loft(B, lerpR(sq(4.4, 40, .6), sq(2.7, 113, .4), d ? 10 : 2), S.MARBLE, t, 1); loft(B, [sq(2.7, 113), sq(5.5, 115.4), sq(5.5, 117.2)], S.MARBLE, t, s); disc(B, t, sq(5.5, 0).p, 117.2, S.MARBLE);
  const fl = []; for (let i = 0; i <= 9; i++) { const k = i / 9; fl.push({ y: 117.2 + k * 14.8, p: el(1, 1, 0, 14).p.map((q, j) => { const r = (2 + 1.7 * Math.sin(Math.min(1, k * 1.6) * 2.2)) * (1 - k ** 2.6) * (1 + .16 * Math.sin(j / 14 * 25.13 + k * 5)) + .05, a = Math.atan2(q[1], q[0]) + k * 1.1; return [Math.cos(a) * r, Math.sin(a) * r]; }) }); } loft(B, fl, S.GOLD, t);
};
const tugu = (B, t, d) => { // interpretasi geometris tugu penyambut: dua figur melambai di atas tiang ganda
  loft(B, [el(16, 16, 0, 28), el(16, 16, 1.4, 28)], S.MARBLE, t); disc(B, t, el(16, 16, 0, 28).p, 1.4, S.MARBLE); const X = t.ox, Z = t.oz; for (const s of [-1, 1]) { boxAt(B, X + s * 1.7, 1.4, Z, 1.1, 21, 3.4, 0, S.MARBLE, t.sd, t.slot); const o = { ...t, ox: X + s * 1.35 }; boxAt(B, o.ox - .42, 23.4, Z, .6, 3, .7, 0, S.BRONZE, t.sd, t.slot); boxAt(B, o.ox + .42, 23.4, Z + .3, .6, 3, .7, 0, S.BRONZE, t.sd, t.slot); loft(B, [el(.72, .5, 26.2, 8), el(.62, .45, 27, 8), el(.95, .55, 28.4, 8), el(.4, .3, 28.9, 8)], S.BRONZE, o); loft(B, [el(.2, .2, 28.8, 8), el(.42, .46, 29.3, 8), el(.36, .4, 29.8, 8), el(.05, .05, 30.1, 8)], S.BRONZE, o); const arm = (dx, y0, dy) => { const c = [o.ox + dx * .9, Z]; for (let k = 0; k < 3; k++) boxAt(B, c[0] + dx * k * .32, y0 + dy * k, c[1] + .15 * k, .34, Math.abs(dy) + .5, .34, 0, S.BRONZE, t.sd, t.slot); }; arm(s, 28.1, .95); arm(-s * .7, 26.9, -.3); }
  boxAt(B, X, 22.4, Z, 5.4, 1, 3.8, 0, S.MARBLE, t.sd, t.slot);
};
const kubah = (B, t, d) => { const r = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.5; r.push(el(22.5 * Math.cos(a), 22.5 * Math.cos(a), 24 + 21 * Math.sin(a), 32)); } loft(B, r, S.MARBLE, t); boxAt(B, t.ox, 44, t.oz, .7, 15, .7, 0, S.GOLD, t.sd, t.slot); };
const minaret = (B, t) => { loft(B, [el(3.2, 3.2, 0, 14), el(3, 3, 20, 14), el(3, 3, 42, 14), el(3.6, 3.6, 43, 14), el(3, 3, 44, 14), el(2.9, 2.9, 64, 14), el(3.6, 3.6, 66, 14), el(.5, .5, 72, 14), el(.12, .12, 95, 14)], S.HOLY, t); };

export function specials(w) {
  const ll = (lon, lat) => [(lon - 106.8230) * 111320 * Math.cos(-6.1950 * Math.PI / 180), -(lat + 6.1950) * 110574], mk = (lon, lat, p, H, name, build, o = {}) => { const [cx, cz] = ll(lon, lat); return { cx, cz, p, H, b: 0, s: S.MARBLE, name, build, ...o }; };
  return [mk(106.82717, -6.1754, sq(22, 0).p, 118, 'Monumen Nasional', monas, { hp: 1500 }), mk(106.82306, -6.19498, el(5, 5, 0, 8).p, 30, 'Tugu Selamat Datang', tugu, { hp: 320 }), mk(106.802606, -6.218563, el(GBK.A, GBK.B, 0, 36).p, GBK.H, 'Stadion Utama GBK', gelora, { hp: 2200, s: S.CIVIC, undak: UNDAK }), { cx: GBK.x, cz: GBK.z + 48, p: [[-34, -12.4], [34, -12.4], [34, 11], [-34, 11]], H: 21.8, b: 0, s: S.CIVIC, name: 'Panggung konser', build: panggung, hp: 420 }, { cx: GBK.x, cz: GBK.z - 4, p: [[-30, -38], [30, -38], [30, 43], [-30, 43]], H: 14.8, b: 0, s: S.CIVIC, name: 'Panggung tengah', build: tengah, hp: 260 }, ...lapakKota(), ...videotronKota(), mk(106.83108, -6.17015, el(22, 22, 0, 16).p, 46, 'Masjid Istiqlal', kubah, { s: S.HOLY }), mk(106.8320, -6.1712, el(3.2, 3.2, 0, 10).p, 95, 'Menara Istiqlal', minaret, { s: S.HOLY, cx: 934, cz: -2616 })];
}
