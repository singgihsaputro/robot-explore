// Menara-menara Jakarta di seberang: hanya ada di dunia satunya. Semua bentuknya rancangan sendiri.
import { S } from './worker.js';
import { G, C, kit, geser, bulat, lp, kanopi, pohonPot } from './kawasan.js';

const TAU = Math.PI * 2, KC = { biru: 6, hijau: 17, perak: 26, tembaga: 33, biruPita: 78, perakPita: 99 };
/** denah bergelombang: r jari-jari, m jumlah kelopak, e dalamnya lekuk, a putaran */
const bunga = (r, m, e, a = 0, n = 32, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const t = i / n * TAU, q = r * (1 + e * Math.cos(m * t)); return [x + Math.cos(t + a) * q, z + Math.sin(t + a) * q]; });
/** selubung: f(u) mengembalikan denah pada ketinggian relatif u 0..1 */
function selubung(k, y0, y1, f, sd, o = {}) {
  const st = o.st ?? S.GLASS, n = Math.max(2, Math.round((y1 - y0) / (k.d ? o.dy ?? 15 : o.jy ?? 60))), R = []; for (let i = 0; i <= n; i++) R.push({ y: lp(y0, y1, i / n), p: f(i / n) }); k.loft(R, st, sd, 1, (y1 - y0) / 2);
  if (k.d && o.lis !== 0) for (let i = 1; i < n; i++) { const p = geser(R[i].p, .7); k.loft([{ y: R[i].y - .5, p: R[i].p }, { y: R[i].y - .5, p }, { y: R[i].y + .5, p }, { y: R[i].y + .5, p: R[i].p }], G.CAT, o.lw ?? C.putih); } return R;
}
/** garis cahaya sepanjang titik-titik */
const garis = (k, T, r, w) => { for (let i = 0; i + 1 < T.length; i++) k.pipa(T[i], T[i + 1], r, r, G.NEON, w, k.d ? 6 : 4); };
/** cincin tebal mendatar dengan taman di atasnya */
function gelang(k, y, r0, r1, t, w, neon, x = 0, z = 0) {
  const n = k.d ? 40 : 18, a = bulat(r0, n, r0, x, z), b = bulat(r1, n, r1, x, z), m = bulat(lp(r0, r1, .5), n, undefined, x, z); k.loft([{ y: y + t, p: a }, { y: y + t * .1, p: a }, { y: y - t * .35, p: m }, { y: y + t * .1, p: b }, { y: y + t, p: b }], S.GLASS, w, 1, 12);
  k.loft([{ y: y + t, p: b }, { y: y + t + .25, p: bulat(r1 - 1.4, n, undefined, x, z) }, { y: y + t + .25, p: bulat(r0 + 1.2, n, undefined, x, z) }, { y: y + t, p: a }], G.DAUN, 60); k.loft([{ y: y + t * .1 - .2, p: geser(b, .5) }, { y: y + t * .1 + .9, p: geser(b, .5) }], G.NEON, neon); if (k.d) k.loft([{ y: y + t, p: geser(b, -.1) }, { y: y + t + 1.3, p: geser(b, -.1) }], S.GLASS, KC.perak);
}
/** alas: podium bertaman, pintu, pohon */
function alas(k, r, h, neon, m = 0) {
  const n = k.d ? 36 : 14, p = m ? bunga(r, m, .10, 0, n) : bulat(r, n), q = geser(p, -5); k.dinding(p, 0, h, S.MALL, 40, k.d ? 9 : 1e9, k.d ? 6 : 1e9, h); k.tutup(p, h, G.DAUN, 60); k.dinding(geser(p, .5), h - 1.2, h - .5, G.NEON, neon, 20); k.dinding(geser(p, .3), h - .5, h + 1, G.CAT, C.putih, 20);
  if (k.d) { k.dinding(q, h, h + .5, G.CAT, C.putih, 20); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4, s = k.sub(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), a - Math.PI / 2 + Math.PI); kanopi(s, 0, 0, 14, 9, 5.4, 0, C.putih); for (const e of [-1, 1]) pohonPot(s, e * 10, 1, 2.4); } }
}
const suluh = (k, y, h, w, r = 1.6) => { k.pipa([0, y, 0], [0, y + h, 0], r, .25, G.CAT, C.putih, k.d ? 8 : 5); k.pipa([0, y + h * .35, 0], [0, y + h * .37, 0], r * 2.2, r * 2.2, G.NEON, w, 8); k.bola(0, y + h, 0, 1.8, G.NEON, C.merah, 1.8, 6, 4); };

const BENTUK = {
  // kelopak yang berpuntir ke atas, mahkotanya mekar
  pilin(k, H, r, w) {
    alas(k, r * 1.35, 24, w, 5); const n = k.d ? 40 : 15, tw = 2.3, h = H * .90, f = (u) => bunga(r * (1 - .42 * u ** 1.2), 5, .13, u * tw, n); selubung(k, 24, h, f, KC.biru); k.tutup(f(1), h, G.DAUN, 60);
    for (let j = 0; j < 5; j++) { const T = [], m = k.d ? 44 : 14; for (let i = 0; i <= m; i++) { const u = i / m, a = j / 5 * TAU + u * tw, q = r * (1 - .42 * u ** 1.2) * 1.13 + .8; T.push([Math.cos(a) * q, lp(24, h, u), Math.sin(a) * q]); } garis(k, T, .75, w); const a = j / 5 * TAU + tw, q = r * .58 * 1.13, e = [Math.cos(a), Math.sin(a)], s = [-e[1] * r * .22, e[0] * r * .22], b = [e[0] * q, h, e[1] * q], t = [e[0] * q * .45, H, e[1] * q * .45]; k.bidang([b[0] - s[0], h, b[2] - s[1]], t, t, [b[0] + s[0], h, b[2] + s[1]], S.GLASS, KC.perak, 40); garis(k, [b, t], .8, w); }
  },
  // dua menara yang bersandar, disatukan jembatan taman
  ganda(k, H, r, w) {
    alas(k, r * 1.45, 18, w); const n = k.d ? 28 : 12, R = r * .50, P = (s, u) => { const x = s * lp(r * .78, r * .46, Math.sin(u * Math.PI / 2)), z = s * r * .34 * Math.sin(u * Math.PI); return [x, z]; }, q = (u) => R * (1 - .30 * u);
    for (const s of [-1, 1]) { const h = s < 0 ? H : H * .88, f = (u) => { const [x, z] = P(s, u); return bulat(q(u), n, q(u) * .86, x, z); }; selubung(k, 18, h, f, s < 0 ? KC.biruPita : KC.perakPita); k.tutup(f(1), h, G.DAUN, 60); const [x, z] = P(s, 1); k.bola(x, h + 1, z, q(1) * .82, S.GLASS, KC.hijau, q(1) * .9, k.d ? 18 : 8, k.d ? 8 : 4); k.dinding(geser(f(1), .4), h - 1.6, h - .4, G.NEON, w, 20); }
    for (const u of [.22, .42, .62, .80]) { const y = lp(18, H * .88, u), a = P(-1, u), b = P(1, u), L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = k.sub((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0])); e.kotak(0, y, 0, L, 7, R * .8, S.GLASS, KC.perak); e.kotak(0, y + 7, 0, L, .4, R * .8, G.DAUN, 60); e.kotak(0, y - .7, 0, L, .6, R * .84, G.NEON, w); }
  },
  // batang ramping dengan cincin hunian
  cincin(k, H, r, w) {
    alas(k, r * 1.1, 16, w); const n = k.d ? 28 : 10, c = r * .34, f = (u) => bunga(c * (1 - .35 * u), 3, .08, u * .8, n); selubung(k, 16, H * .93, f, KC.perak); suluh(k, H * .93, H * .16, w, 2.4); const m = 5; for (let i = 0; i < m; i++) { const u = .20 + i * .165, y = H * u, R = r * (1.15 - .13 * i), i0 = R * .62; gelang(k, y, i0, R, 9, i % 2 ? KC.biru : KC.perakPita, w); for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + i * .5; k.pipa([Math.cos(a) * c * .9, y - 16, Math.sin(a) * c * .9], [Math.cos(a) * (i0 + 1), y + 2, Math.sin(a) * (i0 + 1)], 1.3, .8, G.CAT, C.putih, k.d ? 8 : 4); if (j % 2) k.pipa([Math.cos(a) * c * .8, y + 5, Math.sin(a) * c * .8], [Math.cos(a) * (i0 + 1), y + 5, Math.sin(a) * (i0 + 1)], 2.2, 2.2, S.GLASS, KC.perak, k.d ? 8 : 4); } }
  },
  // kebun bertingkat yang berputar
  teras(k, H, r, w) {
    const n = 8, m = 9; let y = 0; for (let i = 0; i < m; i++) { const h = H * .92 / m, R = r * (1.25 - .105 * i), a = i * .26, p = Array.from({ length: n }, (_, j) => { const t = (j >> 1) * TAU / 4 + (j % 2 ? .34 : -.34) + a; return [Math.cos(t) * R, Math.sin(t) * R]; }); k.dinding(p, y, y + h, S.GLASS, i % 3 === 1 ? KC.tembaga : KC.hijau, k.d ? 9 : 1e9, k.d ? 9 : 1e9, h); k.tutup(p, y + h, G.DAUN, 60); const q = geser(p, 1.1); k.dinding(q, y + h - 1.5, y + h + 1, G.CAT, C.putih, 16); k.tutup(q, y + h - 1.5, G.CAT, C.putih, -1); k.dinding(geser(p, 1.25), y + h - .9, y + h - .3, G.NEON, w, 16); if (k.d) for (let j = 0; j < 8; j++) { const t = j / 8 * TAU + a; k.bola(Math.cos(t) * R * .84, y + h + 1.7, Math.sin(t) * R * .84, 1.9, G.DAUN, 10 + j, 2.1, 7, 4); } y += h; } suluh(k, y, H * .16, w, 2);
  },
  // tiga sayap yang mundur berundak seperti ulir
  sayap(k, H, r, w) {
    alas(k, r * 1.3, 20, w, 3); const n = k.d ? 14 : 7, L = 7; for (let s = 0; s < 3; s++) { const a = s / 3 * TAU, e = k.sub(0, 0, a); for (let i = 0; i < L; i++) { const y1 = lp(H * .26, H * .86, (i + s / 3) / L), y0 = i ? lp(H * .26, H * .86, (i - 1 + s / 3) / L) : 20, x = r * (1.05 - i * .135), b = r * (.36 - i * .022), p = [[0, -b], ...Array.from({ length: n }, (_, j) => { const t = -Math.PI / 2 + j / (n - 1) * Math.PI; return [x - b + Math.cos(t) * b, Math.sin(t) * b]; }), [0, b]]; e.dinding(p, y0, y1, S.GLASS, i % 2 ? KC.biru : KC.perak, k.d ? 10 : 1e9, k.d ? 12 : 1e9, H * .86); e.tutup(p, y1, G.DAUN, 60); e.dinding(geser(p, .5), y1 - 1.4, y1 - .5, G.NEON, w, 20); } }
    const f = (u) => bulat(r * .30 * (1 - .75 * u), k.d ? 20 : 8); selubung(k, H * .5, H, f, KC.perakPita); suluh(k, H, H * .13, w, 2);
  },
  // gerbang raksasa: dua kaki menyatu di puncak
  gerbang(k, H, r, w) {
    const T = [], m = k.d ? 34 : 12, W = r * 1.05; for (let i = 0; i <= m; i++) { const t = Math.PI * i / m; T.push([Math.cos(t) * W * (1 - .12 * Math.sin(t)), Math.sin(t) ** .82 * H]); }
    const D = (i) => lp(r * .42, r * .22, Math.sin(Math.PI * i / m)), pt = (i, x, y) => { const a = T[Math.max(0, i - 1)], b = T[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; return [T[i][0] + nx * x, Math.max(0, T[i][1] + ny * x), y]; };
    for (let i = 0; i < m; i++) { const a = D(i), b = D(i + 1), q = [[1, -1], [1, 1], [-1, 1], [-1, -1]]; for (let j = 0; j < 4; j++) { const u = q[j], v = q[(j + 1) % 4], A = pt(i, u[0] * a * .7, u[1] * a), B = pt(i, v[0] * a * .7, v[1] * a), E = pt(i + 1, v[0] * b * .7, v[1] * b), F = pt(i + 1, u[0] * b * .7, u[1] * b); k.bidang(A, F, E, B, S.GLASS, j % 2 ? KC.biru : KC.perakPita, H / 2); } for (const z of [-1, 1]) garis(k, [pt(i, -a * .72, z * a * 1.02), pt(i + 1, -b * .72, z * b * 1.02)], .8, w); }
    for (const y of [.42, .66]) { const x = r * (y < .5 ? .92 : .74); k.kotak(0, H * y, 0, x * 2, 9, r * .3, S.GLASS, KC.hijau); k.kotak(0, H * y + 9, 0, x * 2, .4, r * .3, G.DAUN, 60); k.kotak(0, H * y - .8, 0, x * 2, .7, r * .32, G.NEON, w); }
  },
  // kuncup: menggembung di tengah lalu menguncup
  kuncup(k, H, r, w) {
    alas(k, r * 1.2, 16, w, 8); const n = k.d ? 48 : 16, g = (u) => r * (.62 + .42 * Math.sin(Math.PI * Math.min(1, u * 1.18 + .06)) - .30 * u ** 3), f = (u) => bunga(g(u), 8, .06, u * .9, n); selubung(k, 16, H * .90, f, KC.tembaga); k.tutup(f(1), H * .90, G.DAUN, 60); for (let j = 0; j < 8; j++) for (const s of [-1, 1]) { const T = [], m = k.d ? 30 : 10; for (let i = 0; i <= m; i++) { const u = i / m, a = j / 8 * TAU + u * 1.6 * s, q = g(u) * 1.07 + .6; T.push([Math.cos(a) * q, lp(16, H * .9, u), Math.sin(a) * q]); } if (s < 0) garis(k, T, .55, w); else for (let i = 0; i < m; i++) k.pipa(T[i], T[i + 1], .8, .8, G.CAT, C.putih, k.d ? 6 : 3); } suluh(k, H * .9, H * .2, w, 2.4);
  },
};
/** [bentuk, x, z, tinggi, jari-jari, warna cahaya, nama] */
const D = [
  ['pilin', 392, 160, 880, 52, C.langit, 'Menara Puspa'], ['cincin', -322, -360, 640, 60, C.krem, 'Menara Lima Cincin'], ['ganda', -640, 500, 740, 58, C.langit, 'Menara Kembar Taman'], ['kuncup', 378, -414, 560, 44, C.krem, 'Menara Kuncup'], ['teras', 418, -1124, 480, 52, C.krem, 'Kebun Tegak Sabang'], ['sayap', 672, -1930, 700, 58, C.langit, 'Menara Tiga Sayap'], ['cincin', 118, -1720, 520, 48, C.langit, 'Cincin Medan Merdeka'],
  ['gerbang', -1120, 1080, 520, 80, C.langit, 'Gerbang Karet'], ['pilin', -894, 1980, 760, 50, C.krem, 'Menara Pusaran'], ['sayap', -1720, 2316, 900, 62, C.langit, 'Menara Semanggi Tinggi'], ['ganda', -1174, 3172, 680, 50, C.krem, 'Kembar Sudirman'], ['kuncup', -1720, 2892, 620, 50, C.langit, 'Kuncup Senayan'], ['teras', -2110, 4120, 540, 58, C.krem, 'Kebun Tegak Senayan'], ['pilin', -2094, 4662, 700, 52, C.langit, 'Pusaran Blok M'], ['cincin', -2486, 5250, 560, 56, C.krem, 'Cincin Melawai'],
  ['sayap', 1222, 1402, 720, 56, C.krem, 'Sayap Kuningan'], ['gerbang', 480, 1696, 500, 76, C.langit, 'Gerbang Setiabudi'], ['pilin', 1226, 2910, 820, 54, C.langit, 'Pusaran Kuningan'], ['ganda', 1542, 3852, 640, 56, C.langit, 'Kembar Mampang'], ['kuncup', 2322, 3468, 520, 50, C.krem, 'Kuncup Pancoran'], ['teras', 864, 286, 560, 58, C.langit, 'Kebun Tegak Menteng'], ['cincin', 2418, 1234, 580, 60, C.langit, 'Cincin Manggarai'], ['sayap', -2608, -1508, 640, 58, C.krem, 'Sayap Tomang'],
  ['cincin', -1182, -5720, 540, 58, C.krem, 'Cincin Kota Tua'], ['kuncup', 42, -7698, 600, 56, C.langit, 'Kuncup Ancol'], ['pilin', -9720, -10490, 780, 56, C.langit, 'Pusaran PIK'], ['ganda', -9552, -10294, 560, 50, C.krem, 'Kembar PIK'], ['sayap', 2460, -5368, 700, 60, C.langit, 'Sayap Kemayoran'], ['teras', 9280, -5224, 560, 60, C.krem, 'Kebun Tegak Kelapa Gading'], ['pilin', 4336, 4880, 660, 54, C.krem, 'Pusaran Cawang'], ['ganda', -3720, 12084, 620, 56, C.langit, 'Kembar Simatupang'], ['gerbang', -1920, 8084, 460, 74, C.langit, 'Gerbang Kemang'], ['cincin', -9238, -1564, 560, 60, C.langit, 'Cincin Puri'], ['sayap', 8308, -8518, 580, 56, C.krem, 'Sayap Priok'], ['kuncup', 8580, 12276, 500, 54, C.langit, 'Kuncup Taman Mini'],
];
/** tambahkan ke daftar menara; di dunia kita semuanya tersembunyi */
export function megah(tw) {
  for (const [b, x, z, H, r, w, name] of D) tw.push({ cx: x, cz: z, p: b === 'gerbang' ? [[-r * 1.45, -r * .42], [r * 1.45, -r * .42], [r * 1.45, r * .42], [-r * 1.45, r * .42]] : bulat(r * (b === 'cincin' ? 1.1 : 1.12), 20), H, b: 0, s: S.GLASS, name, sem: 1, bentuk: b, build(B, t, d) { BENTUK[b](kit(B, t, d, b === 'gerbang' ? 0 : x * .7 + z), H, r, w); } });
}
