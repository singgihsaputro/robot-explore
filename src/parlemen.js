// Kompleks parlemen di Senayan: Gedung Nusantara beratap dua belahan cangkang hijau yang bergeser, menara Nusantara I, Nusantara III, kolam, dan tiang bendera. Tafsir sendiri dari ciri umum bangunannya, tanpa lambang.
import { S } from './worker.js';
const TAU = Math.PI * 2;
/** pusat kolam, dipakai hiasan.js untuk pancurannya */
export const KOLAM = [-2421.4, 1620.2];
/** arah hadap: sumbu -z setempat menghadap plaza dan Jalan Gatot Subroto */
const HADAP = .904, PX = -2533, PZ = 1708;

export function pasangParlemen({ buat, ganti, kotak, rot, geser, bulat, kit, G, C }) {
  const alat = { G, C, kit, geser, bulat, kotak }, maju = (d, s = 0) => [PX + Math.sin(HADAP) * d + Math.cos(HADAP) * s, PZ - Math.cos(HADAP) * d + Math.sin(HADAP) * s];
  buat(PX, PZ, rot(kotak(112, 92), HADAP), 37, 'Gedung Nusantara DPR/MPR', nusantara(alat), { hp: 1400 });
  ganti(-2702, 1691, menara(alat), { H: 100 }); ganti(-2501, 1585, blok(alat), {});
  buat(...maju(142), rot(kotak(58, 34), HADAP), .9, 'Kolam Nusantara', kolam(alat), { hp: 9000 }); buat(...maju(108, -34), rot(kotak(3, 3), HADAP), 2, 'Tiang bendera Nusantara', tiang(alat), { hp: 200 });
}

const nusantara = ({ G, C, kit, geser, bulat, kotak }) => (B, t, d) => {
  const k = kit(B, t, d, HADAP), W = 56, L = 46, R = 57, H = 35.5, y0 = 11.2, GS = 6;
  // panggung: dua lantai kaca di balik kisi beton tegak, pelat atap menjorok
  const P = kotak(W * 2, L * 2); k.dinding(geser(P, -2.2), 0, 10, S.GLASS, 30, d ? 6 : 1e9); k.kotak(0, 0, 0, W * 2 + 2, .7, L * 2 + 2, G.CAT, C.abu); k.kotak(0, 5.1, 0, W * 2 - 2.6, .55, L * 2 - 2.6, G.CAT, C.putih); k.prisma(geser(P, 2.6), 9.6, y0, G.CAT, C.putih, { top: S.MARBLE, tsd: 60 }); k.kotak(0, 9.25, 0, W * 2 + 3.4, .4, L * 2 + 3.4, G.CAT, C.krem);
  if (d) { const kisi = (n, l, f) => { for (let i = 0; i <= n; i++) { const u = -l + 2 * l * i / n; f(u); } }; kisi(46, W - .3, (u) => { for (const s of [1, -1]) { if (s < 0 && Math.abs(u) < 19) continue; k.kotak(u, .7, s * (L - .3), .46, 8.7, 2.3, G.CAT, C.putih); } }); kisi(38, L - .3, (u) => { for (const s of [1, -1]) k.kotak(s * (W - .3), .7, u, 2.3, 8.7, .46, G.CAT, C.putih); }); }
  // tangga depan bertingkat dengan tembok sayap
  const nt = d ? 18 : 5, lt = 27; for (let i = 0; i < nt; i++) { const y = 9.6 * (1 - i / nt); k.kotak(0, 0, -L - 1.6 - (i + .5) * lt / nt, 38, y, lt / nt * 1.01, S.MARBLE, 60); } for (const s of [1, -1]) { const A = [s * 19.6, 10.6, -L - 1], E = [s * 19.6, .9, -L - 2 - lt], F = [s * 19.6, 0, -L - 2 - lt], D = [s * 19.6, 0, -L - 1]; for (const o of [0, 1.1]) { const q = [A, E, F, D].map(([x, y, z]) => [x + s * o, y, z]); k.bidang(...q, G.CAT, C.putih); k.bidang(...q.reverse(), G.CAT, C.putih); } k.bidang(A, [A[0] + s * 1.1, A[1], A[2]], [E[0] + s * 1.1, E[1], E[2]], E, G.CAT, C.putih); k.bidang(E, [E[0] + s * 1.1, E[1], E[2]], [A[0] + s * 1.1, A[1], A[2]], A, G.CAT, C.putih); if (d) k.kotak(s * 9.5, 1.2, -L - 14, .12, 5, .12, G.CAT, C.abu); }
  // serambi masuk: kaca tinggi di belakang tangga
  k.kotak(0, .7, -L + 1.4, 37, 8.6, .3, S.GLASS, 30); if (d) for (let i = 0; i <= 8; i++) k.pipa([-18 + i * 4.5, .7, -L - .4], [-18 + i * 4.5, 9.4, -L - .4], .42, .42, G.CAT, C.putih, 10);
  const tiangRuang = []; // ruang sidang: dinding kaca bundar di bawah cangkang
  const n = d ? 40 : 18, dr = (r, a = 1) => bulat(r, n, r * a); k.dinding(dr(41, .84), y0, y0 + 12, S.GLASS, 30, d ? 4 : 1e9); if (d) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) < .12) continue; tiangRuang.push([c, s]); }
  // dua belahan cangkang: masing-masing setengah kubah, bergeser berlawanan arah sepanjang garis potongnya, tepinya terangkat seperti sayap
  const nu = d ? 44 : 9, nr = d ? 18 : 5, tepi = (f) => y0 + 1.4 + 5.6 * Math.sin(2 * f) ** 2 * (1 - .25 * Math.cos(f) ** 2), titik = (s, f, r, tb = 0) => { const q = r * R, y = tepi(f) + (H - tepi(f)) * (1 - r ** 2.35) ** .72 + tb * (.4 + .6 * r); return [s * (Math.cos(f) * q * .97 + 1.6), y, Math.sin(f) * q * .90 + s * GS]; };
  for (const [c, q] of tiangRuang) { const s = Math.sign(c), r = .74, f = Math.atan2(q, Math.abs(c)), a = titik(s, f, r, -2.1); k.pipa([a[0] * .97, y0, a[2] * .97], a, .34, .24, G.CAT, C.putih, 6); }
  for (const s of [1, -1]) {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nr; j++) { const f0 = -Math.PI / 2 + Math.PI * i / nu, f1 = f0 + Math.PI / nu, g = (e) => Math.sin(e / nr * Math.PI / 2) ** .92, r0 = g(j), r1 = g(j + 1), q = [titik(s, f0, r0), titik(s, f1, r0), titik(s, f1, r1), titik(s, f0, r1)], b = [titik(s, f0, r0, -1.5), titik(s, f1, r0, -1.5), titik(s, f1, r1, -1.1), titik(s, f0, r1, -1.1)]; k.bidang(...(s > 0 ? [q[3], q[2], q[1], q[0]] : q), G.GENTENG, C.patina); k.bidang(...(s > 0 ? b : b.reverse()), G.CAT, C.putih); }
    // bibir beton di tepi luar, rusuk di bawah cangkang
    for (let i = 0; i < nu; i++) { const f0 = -Math.PI / 2 + Math.PI * i / nu, f1 = f0 + Math.PI / nu, a = titik(s, f0, 1), b = titik(s, f1, 1), lu = ([x, y, z], e, h) => [x + s * Math.cos(f0) * e, y + h, z + Math.sin(f0) * e]; const q = [lu(a, .5, .35), lu(b, .5, .35), lu(b, .5, -1.5), lu(a, .5, -1.5)], w = [a, b, lu(b, .5, .35), lu(a, .5, .35)]; for (const e of [q, w]) { k.bidang(...e, G.CAT, C.putih); k.bidang(...[...e].reverse(), G.CAT, C.putih); } }
    if (d) for (let i = 2; i < nu; i += 4) { const f = -Math.PI / 2 + Math.PI * i / nu; for (let j = 0; j < 5; j++) k.pipa(titik(s, f, .52 + j * .096, -1.7), titik(s, f, .52 + (j + 1) * .096, -1.6), .34, .30, G.CAT, C.krem, 5); }
    // busur beton besar di garis potong, dari kaki depan ke kaki belakang
    const N = d ? 30 : 12, bs = (u) => { const e = u * 2 - 1; return [s * 1.7, y0 + (H + 1.6 - y0) * (1 - Math.abs(e) ** 2.35) ** .74, e * 45.5 + s * GS * .6]; }; for (let i = 0; i < N; i++) { const a = bs(i / N), b = bs((i + 1) / N); for (const [x0, x1] of [[-.95, .95]]) { const T = [[a[0] + x0, a[1] + 1.1, a[2]], [a[0] + x1, a[1] + 1.1, a[2]], [b[0] + x1, b[1] + 1.1, b[2]], [b[0] + x0, b[1] + 1.1, b[2]]], U = T.map(([x, y, z]) => [x, y - 2.5, z]); k.bidang(T[3], T[2], T[1], T[0], G.CAT, C.putih); k.bidang(T[0], T[1], T[2], T[3], G.CAT, C.putih); k.bidang(...U, G.CAT, C.putih); for (const [p, q2] of [[0, 3], [1, 2]]) { const e = [T[p], T[q2], U[q2], U[p]]; k.bidang(...e, G.CAT, C.putih); k.bidang(...[...e].reverse(), G.CAT, C.putih); } } }
    for (const e of [1, -1]) k.kotak(s * 1.7, y0, s * GS * .6 + e * 45.5, 2.9, 1.3, 3.4, G.CAT, C.krem);
  }
  // celah kaca di antara kedua belahan
  const M = d ? 22 : 8; for (let i = 0; i < M; i++) { const g = (u) => { const e = (u * 2 - 1) * .93; return [e * R * .9, tepi(Math.PI / 2) + (H - tepi(Math.PI / 2)) * (1 - Math.abs(e) ** 2.35) ** .72 - .6]; }, a = g(i / M), b = g((i + 1) / M); k.bidang([-1, b[1], b[0]], [1, b[1], b[0]], [1, a[1], a[0]], [-1, a[1], a[0]], S.GLASS, 30); }
};

/** Nusantara I: menara 24 lantai, pita putih mendatar dengan kaca gelap di antaranya, inti lift tegak, dan mahkota atap */
const menara = ({ G, C, kit, geser }) => (B, t, d) => {
  const k = kit(B, t, d), p = t.p, H = t.H, n = 24, h = (H - 9) / n; k.dinding(geser(p, -1.1), 0, H - 5, S.GLASS, 30, d ? 9 : 1e9, d ? h : 1e9); k.dinding(geser(p, .9), 0, 5.2, G.CAT, C.krem, 8); k.tutup(geser(p, .9), 5.2, S.ROOF, 90);
  for (let i = 0; i < n; i++) { const y = 5.4 + i * h; if (d || i % 2 === 0) k.prisma(p, y + h * .58, y + h * (d ? 1.02 : 1.6), G.CAT, C.putih); if (d && i % 6 === 5) k.dinding(geser(p, .35), y + h * .9, y + h * 1.05, G.CAT, C.abu); }
  // sirip tegak di tiap sudut dan tiap 14 m
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = d ? Math.max(1, Math.round(l / 14)) : 1, ar = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j < m; j++) { const u = j / m; k.kotak(a[0] + (b[0] - a[0]) * u, 5, a[1] + (b[1] - a[1]) * u, 1.5, H - 6, 1.7, G.CAT, C.krem, ar); } });
  k.prisma(geser(p, -1), H - 5, H - 1, G.CAT, C.krem, { top: S.ROOF, tsd: 90 }); k.dinding(geser(p, .5), H - 3.2, H - .2, G.CAT, C.putih); k.tutup(geser(p, .5), H - 1.2, S.ROOF, 90); k.kotak(0, H - 1, 0, 26, 6, 15, S.EQUIP, 60, .9); if (d) { k.kotak(9, H + 5, 4, 6, 3.4, 6, S.EQUIP, 60, .9); k.pipa([-6, H + 5, 0], [-6, H + 19, 0], .35, .10, G.CAT, C.merah, 6); }
};
/** Nusantara III: blok rendah dengan pelat menjorok, sirip beton rapat, dan taman atap */
const blok = ({ G, C, kit, geser }) => (B, t, d) => {
  const k = kit(B, t, d), p = t.p, H = t.H, n = Math.max(3, Math.round(H / 4.3)), h = H / n; k.dinding(geser(p, -1.4), 0, H, S.GLASS, 30, d ? 8 : 1e9, h); for (let i = 1; i <= n; i++) k.prisma(geser(p, .5), i * h - .75, i * h, G.CAT, C.putih, i === n ? { top: S.ROOF, tsd: 90 } : {}); if (d) p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 3.2)), ar = Math.atan2(b[1] - a[1], b[0] - a[0]); for (let j = 0; j <= m; j++) k.kotak(a[0] + (b[0] - a[0]) * j / m, h, a[1] + (b[1] - a[1]) * j / m, .34, H - h - .7, 1.3, G.CAT, C.putih, ar); }); k.dinding(geser(p, .55), H, H + 1.1, G.CAT, C.krem);
};
/** kolam depan dengan patung logam tegak dan pancuran */
const kolam = ({ G, C, kit, bulat }) => (B, t, d) => {
  const k = kit(B, t, d, HADAP), n = d ? 56 : 20, e = (a, b) => bulat(a, n, b); k.loft([{ y: 0, p: e(29, 17) }, { y: .75, p: e(29, 17) }, { y: .75, p: e(27.6, 15.6) }, { y: .3, p: e(27.6, 15.6) }], S.MARBLE, 60); k.tutup(e(27.6, 15.6), .52, G.AIR, 60); k.prisma(e(6.4, 4.4), .3, 1.3, S.MARBLE, 60);
  const bt = (x, z, h, a, w, c) => { const m = d ? 9 : 4; for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m, X = (q) => x + Math.sin(q * 2.4 + a) * w * q, Z = (q) => z + Math.cos(q * 1.9 + a) * w * .6 * q; k.pipa([X(u), 1.3 + h * u, Z(u)], [X(v), 1.3 + h * v, Z(v)], .62 * (1 - u * .72), .62 * (1 - v * .72), S.BRONZE, 60, 8); } void c; }; bt(-1.6, 0, 15, .3, 3.4); bt(1.6, .4, 12.5, 3.0, 3.0); bt(0, -1.0, 17.5, 1.6, 2.4); k.bola(.3, 9.2, 0, 1.5, S.GOLD, 60, 1.5, 14, 8);
};
const tiang = ({ G, C, kit }) => (B, t, d) => { const k = kit(B, t, d, HADAP); k.kotak(0, 0, 0, 5, .5, 5, S.MARBLE, 60); k.kotak(0, .5, 0, 3, .6, 3, S.MARBLE, 60); if (d) for (let i = 0; i < 8; i++) { const s = i - 3.5; k.pipa([s * 6, 0, 6], [s * 6, 9, 6], .07, .04, G.CAT, C.putih, 6); } };
