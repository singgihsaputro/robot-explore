// Tanjung Priok: derek dermaga, derek gantri lapangan, dan tumpukan peti kemas, serta tiang sorot tinggi (juga di apron Halim). Tanpa merek dan tanpa nama perusahaan.
import { S } from './worker.js';
import { G, C, kit, kotak } from './kawasan.js';
import { LANDAS, dariLandas } from './landas.js';

/** derek dermaga. Sumbu z setempat ke laut = -z; kaki di z = -12 dan 12, lengan setinggi 41 m menjulur ke atas kapal */
export const derek = (B, t, d) => {
  const k = kit(B, t, d, t.rot || 0), w = t.w ?? C.jingga, P = (a, b, r, st = G.CAT, sd = w) => k.pipa(a, b, r, r, st, sd, d ? 6 : 4), Y = 41;
  for (const s of [-1, 1]) {
    for (const z of [-12, 12]) { k.kotak(s * 8, 1.1, z, 1.5, 34, 1.7, G.CAT, w); k.kotak(s * 8, 35.1, z, 1.3, z < 0 ? 6 : 5, 1.5, G.CAT, w); if (d) for (const q of [-2.4, -.8, .8, 2.4]) k.kotak(s * 8 + q, 0, z, 1.1, 1.1, .7, S.EQUIP, 40); k.kotak(s * 8, .9, z, 7, .9, 1.2, G.CAT, w); }
    k.kotak(s * 8, 13.5, 0, 1.2, 1.8, 22.6, G.CAT, w); k.kotak(s * 8, 35.4, 0, 1.2, 1.7, 22.6, G.CAT, w); P([s * 8, 15, 11], [s * 8, 35.5, -10.8], .42);
    // lengan ganda, rangka menara, dan kabel penahan
    k.kotak(s * 2.7, Y, -12, .9, 1.7, 76, G.CAT, w); P([s * 8, 41, -12], [s * 2.2, 63, -9], .5); P([s * 8, 40, 12], [s * 2.2, 62.6, -7.6], .42); P([s * 2.3, 63, -9], [s * 2.7, 42.7, -46], .13, S.EQUIP, 40); P([s * 2.3, 63, -9], [s * 2.7, 42.7, -29], .13, S.EQUIP, 40); P([s * 2.3, 63, -8], [s * 2.7, 42.7, 24], .15, S.EQUIP, 40);
    if (d) { for (let z = -49; z < 25; z += 3) k.kotak(s * 3.9, Y + 1.7, z, .07, 1.1, .07, G.CAT, C.kuning); k.bidang([s * 3.92, Y + 2.8, -49.5], [s * 3.92, Y + 2.88, -49.5], [s * 3.92, Y + 2.88, 25.5], [s * 3.92, Y + 2.8, 25.5], G.CAT, C.kuning); k.kotak(s * 3.55, Y + 1.55, -12, .8, .1, 75, S.DECK, 40); }
  }
  for (const z of [-12, 12]) { k.kotak(0, 13.4, z, 15, 2, 1.5, G.CAT, w); k.kotak(0, 38.4, z, 17.5, 2.6, 1.6, G.CAT, w); } k.kotak(0, 62.2, -8.6, 5.6, 1.4, 1.8, G.CAT, w); for (const z of [-49.4, 25.4, -30]) k.kotak(0, Y + .1, z, 5.6, 1.3, .8, G.CAT, w);
  if (d) for (let i = 0; i < 7; i++) P([i % 2 ? -7.2 : 7.2, 16 + i * 3, 12], [i % 2 ? 7.2 : -7.2, 19 + i * 3, 12], .16);
  // rumah mesin, troli, kabin operator, dan sepreder yang memegang satu peti
  k.kotak(0, Y + 1.8, 14, 6.2, 5, 11, G.GENTENG, C.putih); k.kotak(0, Y - .8, t.tr ?? -1, 5.2, 1, 5.4, S.EQUIP, 40); k.kotak(0, Y - 3.7, (t.tr ?? -1) - 4.6, 2.3, 2.7, 2.6, S.GLASS, 26); const zt = t.tr ?? -1, yt = t.yt ?? 24; for (const [x, z] of [[-2, -.9], [2, -.9], [-2, .9], [2, .9]]) P([x * 1.1, Y - .8, zt + z], [x * 2.4, yt + 3.1, zt + z], .05, S.EQUIP, 40); k.kotak(0, yt + 2.62, zt, 12.2, .5, 2.4, G.CAT, C.kuning); k.kotak(0, yt, zt, 12.19, 2.6, 2.44, G.PETI, 3 + (t.i0 || 0) * 5);
  if (d) { // tangga zig-zag di kaki belakang
    for (let i = 0; i < 9; i++) { const y = 1.2 + i * 3.8, a = i % 2 ? 1.6 : 5.6, b = i % 2 ? 5.6 : 1.6; k.bidang([9.0, y, a + 5], [9.0, y + 3.8, b + 5], [9.9, y + 3.8, b + 5], [9.9, y, a + 5], S.DECK, 40); k.kotak(9.45, y + 3.7, b + 5, .95, .1, 1.1, S.DECK, 40); P([9.9, y + 1, a + 5], [9.9, y + 4.8, b + 5], .035, G.CAT, C.kuning); }
  }
  for (const [x, y, z] of [[0, 64, -8.6], [-2.7, Y + 2, -49.6], [2.7, Y + 2, -49.6]]) k.kotak(x, y, z, .5, .6, .5, G.NEON, C.merah); for (const z of [-34, -20, 4, 18]) k.kotak(0, Y - .25, z, 3.4, .22, .5, G.NEON, C.putih);
};
/** derek gantri beroda karet di lapangan peti kemas: lebar bukaan 20 m, membujur searah x */
export const gantri = (B, t, d) => {
  const k = kit(B, t, d, t.rot || 0), w = C.kuning; for (const s of [-1, 1]) { for (const x of [-4.2, 4.2]) { k.kotak(x, 1.4, s * 9.4, .9, 17.4, .9, G.CAT, w); k.kotak(x, 0, s * 9.4, 2.6, 1.5, 1.1, S.EQUIP, 40); } k.kotak(0, 1.2, s * 9.4, 11, .9, 1, G.CAT, w); if (d) k.pipa([-4.2, 3, s * 9.4], [4.2, 17, s * 9.4], .16, .16, G.CAT, w, 5); }
  for (const x of [-4.2, 4.2]) k.kotak(x, 18.8, 0, 1.1, 1.6, 20.4, G.CAT, w); k.kotak(0, 20.4, 3, 9.6, .8, 3.4, S.EQUIP, 40); k.kotak(0, 21.2, 3, 4.4, 1.9, 2.6, G.CAT, C.putih); k.kotak(-2.6, 16.3, 0, 1.9, 2.3, 2, S.GLASS, 26); for (const [x, z] of [[-2, 2.2], [2, 2.2], [-2, 3.8], [2, 3.8]]) k.pipa([x, 20.4, z], [x * 2, 15.7, z], .05, .05, S.EQUIP, 40, 4); k.kotak(0, 15.2, 3, 12.2, .45, 2.4, G.CAT, C.putih); for (const x of [-4.2, 4.2]) for (const s of [-1, 1]) k.kotak(x, 18.6, s * 5, .5, .2, .9, G.NEON, C.putih);
};
/** tumpukan peti kemas: t.n deret memanjang, t.m lajur; tiap tumpukan satu kotak, warnanya per lapis diatur shader */
export const tumpuk = (B, t, d) => {
  const k = kit(B, t, d, t.rot || 0), h1 = (i) => { const x = Math.sin(i * 78.233 + t.bh * 12.9) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < t.n; i++) for (let j = 0; j < t.m; j++) { const q = h1(i * 17 + j * 3 + 1), n = Math.max(q < .1 ? 0 : 1, Math.min(4, Math.round(1.1 + 3.1 * h1(i * 5 + (j >> 1) + 40) + (q - .5) * 1.4))); if (n) k.kotak((i - (t.n - 1) / 2) * 12.75, 0, (j - (t.m - 1) / 2) * 2.62, 12.19, n * 2.6, 2.44, G.PETI, 1 + ((i * 31 + j * 13 + t.bh * 7) % 240)); }
};
/** letak tiang sorot tinggi [x, z, putar]; sinarnya jatuh ke arah sumbu z setempat: apron utara dan selatan Halim, lalu lapangan peti kemas */
const TIANG = [
  ...[[943, -296], [1067, -296], [1290, -296], [1440, -296], [1650, 292], [1766, 292], [1833, 292], [1910, 292], [1992, 292]].map(([s, l]) => [...dariLandas(LANDAS[0], s, l), Math.atan2(LANDAS[0].uz, LANDAS[0].ux) + (l > 0 ? Math.PI : 0)]),
  [8246, -10663, -Math.PI / 2], [8426, -10681, Math.PI / 2], [8336, -10600, Math.PI], [8381, -10726, 0],
];
/** tiang sorot setinggi 24 m dengan empat lampu yang menunduk */
const tiangSorot = (B, t, d) => {
  const k = kit(B, t, d, t.rot || 0), H = 24; k.kotak(0, 0, 0, 1.1, .5, 1.1, S.DECK, 40); k.pipa([0, .4, 0], [0, H + .3, 0], .28, .16, G.CAT, C.abu, d ? 8 : 5); k.kotak(0, H - .1, 0, 5, .2, .34, S.EQUIP, 40);
  for (let i = 0; i < 4; i++) { const x = -1.95 + i * 1.3; k.kotak(x, H - .72, .12, .92, .6, .36, S.EQUIP, 40); k.bidang([x - .4, H - .72, .32], [x + .4, H - .72, .32], [x + .4, H - .2, .66], [x - .4, H - .2, .66], G.NEON, C.putih); }
  if (d) for (let y = 2.4; y < H - 1; y += .8) k.kotak(0, y, -.3, .42, .05, .05, S.EQUIP, 40);
};
/** pasang semuanya; buat dan rot dari kawasan(). Garis dermaga miring sedikit: 9 m tiap 250 m */
export function pelabuhan(buat, rot) {
  const a = .036, tepi = (x) => x < 8200 ? -10778 - (8200 - x) * .031 : -10778 + (x - 8200) * .036, D = (x, w, tr, yt, i0) => buat(x, tepi(x) + 15, rot(kotak(21, 76, 0, -12), a), 65, 'Derek dermaga', derek, { rot: a, w, tr, yt, i0, hp: 420 });
  D(8287, C.jingga, 3, 17, 0); D(8322, C.jingga, -3, 26, 3); D(8357, C.jingga, 7, 9, 7); D(7822, C.biru, 2, 14, 4); D(7862, C.biru, -4, 29, 9); D(8840, C.biru, 1, 12, 5); D(8880, C.biru, 5, 22, 2);
  let bh = 0; const T = (x, z, n, m) => buat(x, z, rot(kotak(n * 12.75, m * 2.62), a), 10.4, 'Tumpukan peti kemas', tumpuk, { rot: a, n, m, bh: ++bh, hp: 260 }), R = (x, z) => buat(x, z, rot(kotak(11.2, 20.6), a), 23, 'Derek gantri', gantri, { rot: a, hp: 160 });
  for (const [x0, z0, m] of [[8296, -10708, 6], [8296, -10681, 5], [8296, -10653.5, 6], [8296, -10622, 6]]) for (let i = 0; i < 3; i++) T(x0 + i * 47, z0 + i * 47 * a, 3, m - (i === 1 && m > 5 ? 1 : 0));
  R(8322, -10707); R(8371, -10651); R(8309, -10621.4);
  for (const [x, z, r] of TIANG) buat(x, z, rot(kotak(1.1, 1.1), r), 24.4, 'Tiang sorot', tiangSorot, { rot: r, hp: 60, lp: [14, 48].map((v, i) => [-Math.sin(r) * v, Math.cos(r) * v, 48 + i * 24, .5 - i * .12]) });
}
