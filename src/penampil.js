// Grup penampil konser: tujuh orang karangan sendiri beserta tariannya. Pose dihitung dari ketukan lagu, jadi selalu serempak dan bisa dimulai dari bagian mana pun.
// Koordinat panggung relatif ke tengah lapangan (lihat stadion.js); penonton di utara (-z).
import * as THREE from 'three';
import { U, std, depthOf, clamp, sstep } from './shared.js';
import { Rangka, gaya, panjangDaur, TULANG_VP } from './tubuh.js';
import { BAHAN } from './human.js';
import { pahat, pasang } from './pahat.js';
import { PANGGUNG, GBK } from './stadion.js';

const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, { sin, cos, min, max, abs, PI, floor, hypot, atan2 } = Math, lp = (a, b, k) => a + (b - a) * k, TAU = PI * 2;
/** [nama panggung, badan, warna atasan, bawahan, aksen, kulit, warna rambut, payet 0..1] */
export const ANGGOTA = [
  ['LINTANG', { rambut: 'acak', atasan: 'jaket' }, ['#e9e4f2', '#efeaf4', '#7d3cc9', '#c79a78'], '#b9a4e6', .9],
  ['BAYU', { rambut: 'pendek', atasan: 'jaket' }, ['#3d1a78', '#131118', '#c9c2dd', '#b48461'], '#16110f', .7],
  ['SAGARA', { rambut: 'gelombang', atasan: 'kaos' }, ['#15131b', '#17141d', '#8f56e0', '#c99c7b'], '#a8763a', .55],
  ['RIMBA', { rambut: 'ikal', atasan: 'batik' }, ['#34175e', '#141218', '#d8d2e6', '#a5775a'], '#2a1a12', .2],
  ['SENJA', { rambut: 'acak', atasan: 'jaket' }, ['#17141c', '#e6e1ee', '#b583ee', '#c08f6d'], '#5a1420', .8],
  ['GALIH', { rambut: 'gelombang', atasan: 'jaket' }, ['#9a7bd0', '#15131a', '#e8e4f0', '#b98a68'], '#120e0d', .6],
  ['ARUNA', { rambut: 'pendek', atasan: 'kaos' }, ['#efecf5', '#43217f', '#16131b', '#cba080'], '#4b3fae', .75],
];
export const NP = ANGGOTA.length;

// ---------- tulang ----------
const A = new V3(), B = new V3(), T = new V3(), S = new V3(), D = new V3(), N = new V3(), U1 = new V3(), F1 = new V3(), K = new V3(), X = new V3(), Y = new V3(), Z = new V3(), X0 = new V3(), Z0 = new V3(), Y0 = new V3(), M = new M4(), M2 = new M4(), Q = new Q4(), Q1 = new Q4(), Q2 = new Q4(), E = new THREE.Euler();
const arah = (rest, dir, bend, z, o) => { X.copy(dir); Z.copy(bend).addScaledVector(dir, -bend.dot(dir)).normalize(); Y.crossVectors(X, Z); M.makeBasis(X, Z, Y); X0.copy(rest).normalize(); Z0.set(0, 0, z).addScaledVector(X0, -X0.z * z).normalize(); Y0.crossVectors(X0, Z0); M2.makeBasis(X0, Z0, Y0).transpose(); return o.setFromRotationMatrix(M.multiply(M2)); };
/** kaki menapak di titik t (letak mata kaki); lutut condong ke arah h; telapak menghadap yaw dan menjinjit sebesar jn */
function tapak(R, b, t, h, yaw, jn) {
  const L1 = R.r[b].distanceTo(R.r[b + 1]), L2 = R.r[b + 1].distanceTo(R.r[b + 2]); S.copy(R.p[b]); D.copy(t).sub(S); const L = min(D.length(), L1 + L2 - .003); D.normalize(); const w = Math.acos(clamp((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1)); N.copy(h).addScaledVector(D, -h.dot(D)).normalize(); U1.copy(D).multiplyScalar(cos(w)).addScaledVector(N, sin(w)); K.copy(S).addScaledVector(U1, L1); F1.copy(S).addScaledVector(D, L).sub(K).normalize();
  arah(A.copy(R.r[b + 1]).sub(R.r[b]), U1, B.copy(F1).addScaledVector(N, -.25), -1, Q1); arah(A.copy(R.r[b + 2]).sub(R.r[b + 1]), F1, B.copy(F1).sub(U1).addScaledVector(N, -.25), -1, Q2); R.q[b].copy(Q.copy(R.g[0]).invert().multiply(Q1)); R.q[b + 1].copy(Q.copy(Q1).invert().multiply(Q2)); E.set(jn, yaw, 0, 'YXZ'); R.q[b + 2].copy(Q.copy(Q2).invert()).multiply(Q.setFromEuler(E)); E.set(-jn * .85, 0, 0); R.q[b + 3].setFromEuler(E); R.hitung(b, b + 4);
}
/** pose tari: angka-angka yang bisa dicampur. tr turun, x z geser pinggul, up lompat, p pinggul [x,y,z], d dada, k kepala, i dan n tangan kiri dan kanan (letak di sekitar dada), si sn arah siku, a b kaki kiri dan kanan [x, z, angkat, yaw, jinjit], g kepalan [kiri, kanan] */
const DIAM = { tr: .02, x: 0, z: 0, up: 0, p: [0, 0, 0], d: [0, 0, 0], k: [0, 0, 0], i: [.27, .93, .06], n: [-.27, .93, .06], si: [.6, -.3, -.7], sn: [-.6, -.3, -.7], a: [.13, 0, 0, .12, 0], b: [-.13, 0, 0, -.12, 0], g: [.25, .25] }, KN = Object.keys(DIAM);
const P1 = (o) => ({ ...DIAM, ...o });
const balik = (p) => ({ ...p, x: -p.x, p: [p.p[0], -p.p[1], -p.p[2]], d: [p.d[0], -p.d[1], -p.d[2]], k: [p.k[0], -p.k[1], -p.k[2]], i: [-p.n[0], p.n[1], p.n[2]], n: [-p.i[0], p.i[1], p.i[2]], si: [-p.sn[0], p.sn[1], p.sn[2]], sn: [-p.si[0], p.si[1], p.si[2]], a: [-p.b[0], p.b[1], p.b[2], -p.b[3], p.b[4]], b: [-p.a[0], p.a[1], p.a[2], -p.a[3], p.a[4]], g: [p.g[1], p.g[0]] });
const campur = (a, b, k, o) => { for (const n of KN) if (typeof a[n] === 'number') o[n] = lp(a[n], b[n], k); else { const q = o[n] ||= [], u = a[n], v = b[n]; for (let i = 0; i < u.length; i++) q[i] = lp(u[i], v[i], k); } return o; };
const salin = (a) => campur(a, a, 0, {});

/** gerakan: daftar [ketukan, pose, tajam]; sepanjang n ketukan lalu berulang. tajam 1 = menyentak lalu ditahan, 0 = mengalir */
const G = {};
{ // KELOPAK: tangan bersilang di dada, mekar ke atas seperti bunga, lalu membuka lebar
  const kc = P1({ tr: .10, i: [-.10, 1.26, .20], n: [.10, 1.26, .20], si: [.9, -.5, 0], sn: [-.9, -.5, 0], k: [.22, 0, 0], d: [.12, 0, 0], a: [.17, .02, 0, .25, 0], b: [-.17, .02, 0, -.25, 0], g: [.2, .2] }), na = P1({ tr: .02, i: [.05, 1.92, .10], n: [-.05, 1.92, .10], si: [1, .1, -.2], sn: [-1, .1, -.2], k: [-.30, 0, 0], d: [-.12, 0, 0], a: [.16, 0, 0, .2, .15], b: [-.16, 0, 0, -.2, .15], g: [0, 0] }), mk = P1({ tr: .05, i: [.62, 1.62, .12], n: [-.62, 1.62, .12], si: [.4, -1, -.2], sn: [-.4, -1, -.2], k: [-.18, 0, 0], d: [-.14, 0, 0], a: [.26, 0, 0, .35, 0], b: [-.26, 0, 0, -.35, 0], g: [0, 0] });
  const gy = (s, o) => P1({ tr: .07, x: .07 * s, p: [0, .12 * s, .10 * s], d: [0, -.16 * s, -.08 * s], k: [0, .2 * s, .10 * s], i: [.42 + .06 * s, 1.18, .24], n: [-.42 + .06 * s, 1.18, .24], si: [.8, -.6, -.2], sn: [-.8, -.6, -.2], a: [.22, 0, s > 0 ? 0 : .02, .3, s > 0 ? 0 : .5], b: [-.22, 0, s > 0 ? .02 : 0, -.3, s > 0 ? .5 : 0], g: [.1, .1], ...o });
  G.kelopak = { n: 8, L: [[0, kc, 1], [1, { ...kc, tr: .14 }, 1], [2, na, .6], [3, { ...na, i: [.10, 1.95, .06], n: [-.10, 1.95, .06] }, 1], [4, mk, 1], [5, { ...mk, tr: .09, i: [.60, 1.52, .16], n: [-.60, 1.52, .16] }, 1], [6, gy(1), 1], [7, gy(-1), 1]] }; }
{ // DENYUT: dada menghentak, tangan kanan di jantung, kiri menunjuk
  const h = (o) => P1({ tr: .06, n: [-.02, 1.24, .19], sn: [-1, -.2, .1], i: [.34, 1.02, .26], si: [.8, -.6, -.4], g: [.8, .1], a: [.20, 0, 0, .3, 0], b: [-.20, 0, 0, -.3, 0], ...o });
  G.denyut = { n: 8, L: [[0, h({ d: [-.20, 0, 0], z: .02 }), 1], [.5, h({ d: [.14, 0, 0], tr: .09 }), 1], [1, h({ d: [-.20, 0, 0] }), 1], [2, h({ x: .10, i: [.72, 1.42, .20], si: [.3, -1, 0], k: [0, .5, 0], d: [0, .15, .06], g: [0, .1] }), 1], [3, h({ x: .10, i: [.74, 1.46, .20], si: [.3, -1, 0], k: [0, .5, .1], d: [0, .15, .06], tr: .10, g: [0, .1] }), 1], [4, h({ d: [-.18, 0, 0], x: -.06 }), 1], [5, h({ x: -.12, n: [-.50, 1.76, .20], sn: [-1, -.2, -.1], i: [.20, 1.0, .22], k: [-.2, -.3, 0], g: [.8, 0], b: [-.30, 0, 0, -.4, 0] }), 1], [6, h({ tr: .16, d: [.24, 0, 0], k: [.2, 0, 0], i: [.18, .80, .28], n: [-.18, .80, .28], a: [.26, 0, 0, .45, 0], b: [-.26, 0, 0, -.45, 0], g: [.9, .9] }), 1], [7, h({ tr: .03, d: [-.12, 0, 0], i: [.36, 1.36, .22], n: [-.36, 1.36, .22], si: [1, -.6, 0], sn: [-1, -.6, 0] }), 1]] }; }
{ // OMBAK: lengan merentang dan gelombang berjalan dari kiri ke kanan badan
  const o = (f) => { const w = (q) => sin(f * TAU / 8 * 2 - q); return P1({ tr: .06 + .03 * w(0), x: .06 * w(.4), p: [0, 0, .08 * w(0)], d: [.06 * w(1), 0, -.12 * w(.8)], k: [-.05, .25 * w(1), .10 * w(1.2)], i: [.66, 1.40 + .22 * w(0), .10], n: [-.66, 1.40 + .22 * w(2.4), .10], si: [.2, -1, .3 * w(.6)], sn: [-.2, -1, .3 * w(1.8)], a: [.24, 0, 0, .3, .2 * max(0, w(0))], b: [-.24, 0, 0, -.3, .2 * max(0, -w(0))], g: [0, 0] }); }; G.ombak = { n: 8, L: Array.from({ length: 16 }, (_, i) => [i / 2, o(i / 2), 0]) }; }
{ // LANGKAH: melangkah ke samping, tepuk di atas kepala
  const s1 = P1({ tr: .09, x: .16, p: [0, .1, .05], d: [0, -.15, 0], a: [.40, 0, 0, .3, 0], b: [-.10, .02, .06, -.1, .4], i: [.44, 1.10, .20], n: [-.20, 1.16, .30], g: [.7, .7] }), t1 = P1({ tr: .03, x: .22, a: [.36, 0, 0, .2, 0], b: [.08, 0, 0, -.1, 0], i: [.05, 1.98, .10], n: [-.03, 1.98, .10], si: [1, 0, -.2], sn: [-1, 0, -.2], k: [-.22, .1, 0], g: [0, 0] }), t0 = P1({ tr: .10, x: .20, a: [.36, 0, 0, .2, 0], b: [.06, 0, 0, -.1, 0], i: [.30, 1.70, .14], n: [-.30, 1.70, .14], si: [1, -.3, 0], sn: [-1, -.3, 0], g: [0, 0] });
  G.langkah = { n: 8, L: [[0, s1, 1], [1, t0, 1], [2, t1, 1], [3, t0, 1], [4, balik(s1), 1], [5, balik(t0), 1], [6, balik(t1), 1], [7, balik(t0), 1]] }; }
{ // KUNCI: sudut siku-siku yang berganti tiap ketukan
  const q = (i, n, si, sn, o) => P1({ tr: .08, i, n, si, sn, g: [0, 0], a: [.20, 0, 0, .3, 0], b: [-.20, 0, 0, -.3, 0], ...o }), U = [0, -1, 0], Oi = [1, -.1, 0], On = [-1, -.1, 0];
  G.kunci = { n: 8, L: [[0, q([.40, 1.62, .14], [-.40, 1.10, .20], U, On, { k: [0, .35, 0] }), 1], [1, q([.40, 1.10, .20], [-.40, 1.62, .14], Oi, U, { k: [0, -.35, 0] }), 1], [2, q([.06, 1.36, .30], [-.36, 1.36, .22], Oi, On, { d: [0, -.18, 0] }), 1], [3, q([.36, 1.36, .22], [-.06, 1.36, .30], Oi, On, { d: [0, .18, 0] }), 1], [4, q([.22, 1.72, .16], [-.22, 1.72, .16], Oi, On, { tr: .13, k: [.12, 0, 0] }), 1], [4.5, q([.34, 1.50, .22], [-.34, 1.50, .22], Oi, On, { tr: .05 }), 1], [5, q([.55, 1.38, .16], [-.55, 1.38, .16], U, U, { tr: .10, d: [-.1, 0, 0] }), 1], [6, q([.10, 1.02, .30], [-.10, 1.16, .30], Oi, On, { tr: .14, x: .08, d: [.1, .2, 0], k: [.2, .2, 0] }), 1], [7, q([.10, 1.16, .30], [-.10, 1.02, .30], Oi, On, { tr: .10, x: -.08, d: [.1, -.2, 0], k: [.1, -.2, 0] }), 1]] }; }
{ // LONCAT: melompat sambil mengepalkan tangan, mengajak penonton
  const b = P1({ tr: .17, i: [.30, 1.10, .24], n: [-.28, 1.50, .22], sn: [-1, -.5, 0], g: [.9, 1], k: [.05, 0, 0], a: [.18, 0, 0, .2, 0], b: [-.18, 0, 0, -.2, 0] }), u = P1({ tr: .0, up: .24, i: [.36, 1.20, .16], n: [-.20, 1.98, .10], sn: [-1, 0, 0], g: [.9, 1], k: [-.22, 0, 0], d: [-.08, 0, 0], a: [.15, -.03, .02, .2, .7], b: [-.15, -.03, .02, -.2, .7] }); G.loncat = { n: 2, L: [[0, b, .5], [.42, u, .5], [1, balik(b), .5], [1.42, balik(u), .5]] }; }
{ // LUTUT: merendah satu lutut lalu bangkit sambil merentangkan tangan
  const lt = P1({ tr: .42, z: .02, a: [.16, .30, 0, .1, 0], b: [-.12, -.30, .05, -.1, 1.05], i: [.24, 1.05, .34], n: [-.46, 1.04, .10], d: [.16, .12, 0], k: [.10, 0, 0], g: [.3, .1] }), l2 = { ...lt, i: [.10, 1.36, .36], n: [-.70, 1.52, .16], sn: [-.2, -1, 0], k: [-.12, -.3, 0], d: [.0, -.18, 0], g: [.1, 0] }, b1 = P1({ tr: .12, a: [.20, .10, 0, .2, 0], b: [-.18, -.12, 0, -.2, .3], i: [.50, 1.30, .22], n: [-.50, 1.30, .22], g: [0, 0] }), b2 = P1({ tr: .0, a: [.22, .0, 0, .3, .2], b: [-.22, 0, 0, -.3, .2], i: [.46, 1.88, .06], n: [-.46, 1.88, .06], si: [.7, -.6, -.3], sn: [-.7, -.6, -.3], k: [-.32, 0, 0], d: [-.14, 0, 0], g: [0, 0] }); G.lutut = { n: 8, L: [[0, lt, 1], [1.5, l2, .3], [3, lt, .3], [4, b1, .6], [5, b2, .6], [6.5, { ...b2, x: .06, d: [-.12, 0, .1] }, .2]] }; }
{ // PUTAR: ayunan lebar menuju putaran penuh (putarannya di yaw badan)
  const w = P1({ tr: .12, d: [.05, .35, 0], i: [.30, 1.10, .30], n: [-.60, 1.22, -.10], g: [.2, .2], a: [.24, .05, 0, .3, 0], b: [-.24, 0, 0, -.3, 0] }), t = P1({ tr: .03, d: [0, -.10, 0], i: [.16, 1.28, .24], n: [-.16, 1.28, .24], si: [1, -.3, 0], sn: [-1, -.3, 0], a: [.09, 0, 0, .1, .55], b: [-.10, .02, .16, -.1, .8], g: [.6, .6] }), f = P1({ tr: .13, i: [.30, .92, .20], n: [-.30, 1.92, .08], sn: [-1, 0, -.2], k: [-.1, -.3, 0], d: [0, -.12, .06], a: [.30, 0, 0, .4, 0], b: [-.26, 0, 0, -.3, 0], g: [.8, 0] }); G.putar = { n: 8, putar: [3, 5], L: [[0, w, 1], [1, balik(w), 1], [2, w, 1], [3, t, 1], [4.8, t, 0], [5, f, 1], [7, { ...f, tr: .08, n: [-.36, 1.86, .10] }, .2]] }; }
{ // SANTAI: bernyanyi sambil berayun, satu tangan mengulur ke penonton
  const s = (q, o) => P1({ tr: .03, x: .05 * q, p: [0, .05 * q, .05 * q], d: [0, .10 * q, -.05 * q], k: [-.04, .16 * q, .07 * q], n: [-.045, 1.440, .155], sn: [-.8, -1, .1], g: [.15, 1.2], a: [.16, .02, 0, .2, q < 0 ? .25 : 0], b: [-.15, -.02, 0, -.2, q > 0 ? .25 : 0], ...o }); G.santai = { n: 8, L: [[0, s(1, { i: [.34, 1.12, .34] }), 0], [2, s(-1, { i: [.42, 1.30, .44], si: [.6, -1, 0] }), 0], [4, s(1, { i: [.56, 1.44, .40], si: [.6, -1, 0], k: [-.12, .3, .06] }), 0], [6, s(-1, { i: [.30, 1.10, .28] }), 0]] }; }
{ // LAMBAI: menyapa penonton
  const s = (q, o) => P1({ tr: .02, x: .04 * q, n: [-.34 + .12 * q, 1.90, .10], sn: [-1, -.4, 0], i: [.27, .95, .10], k: [-.12, .25 * q, 0], g: [.2, 0], ...o }); G.lambai = { n: 4, L: [[0, s(1), 0], [.5, s(-1), 0], [1, s(1), 0], [1.5, s(-1), 0], [2, s(1), 0], [2.5, s(-1), 0], [3, s(1), 0], [3.5, s(-1), 0]] }; }
{ // SIAP: pose diam menunggu ketukan pertama, kepala menunduk
  const s = P1({ tr: .04, k: [.42, 0, 0], d: [.06, 0, 0], i: [.25, .90, .08], n: [-.25, .90, .08], a: [.24, 0, 0, .3, 0], b: [-.24, 0, 0, -.3, 0], g: [.8, .8] }); G.siap = { n: 4, L: [[0, s, 0], [2, { ...s, tr: .045, d: [.05, 0, 0] }, 0]] }; }
{ // POSE akhir
  const s = P1({ tr: .10, n: [-.30, 1.95, .06], sn: [-1, 0, -.2], i: [.30, 1.02, .16], si: [1, -.2, -.4], k: [-.28, -.2, 0], d: [-.10, -.1, 0], a: [.28, .06, 0, .4, 0], b: [-.24, -.04, 0, -.3, 0], g: [.8, 0] }); G.akhir = { n: 4, L: [[0, s, 0], [2, { ...s, tr: .11, d: [-.08, -.1, 0] }, 0]] }; }
export const TARI = Object.keys(G);

const OUT = salin(DIAM), OUT2 = salin(DIAM);
/** pose sebuah gerakan pada ketukan b */
function ambil(nama, b, o) {
  const g = G[nama], L = g.L, n = g.n; b = ((b % n) + n) % n; let i = L.length - 1; while (i > 0 && L[i][0] > b) i--; const a = L[(i + L.length - 1) % L.length], c = L[i], e = L[(i + 1) % L.length], T0 = c[0], T1 = i + 1 < L.length ? e[0] : n, u = (b - T0) / (T1 - T0), tj = c[2];
  // menyentak: berangkat dari pose sebelumnya dan sampai sebelum setengah jeda. mengalir: menuju pose berikutnya sepanjang jeda
  if (tj > .01) { const k = clamp(u / lp(1, .42, tj), 0, 1); return campur(a[1], c[1], 1 - (1 - k) ** 3 * (1 + 2.2 * k * tj * .6), o); } const k = u * u * (3 - 2 * u); return campur(c[1], e[1], k, o);
}
/** pasang pose ke rangka */
function pasangPose(R, p, bibit) {
  R.nol(); R.akar.set(p.x, -p.tr + p.up, p.z); R.put(0, p.p[0] + p.tr * .5, p.p[1], p.p[2]); R.put(1, p.d[0] * .4 + p.tr * .25, p.d[1] * .4, p.d[2] * .45); R.put(2, p.d[0] * .6 - p.tr * .1, p.d[1] * .6, p.d[2] * .55); R.put(3, p.k[0] * .4 - p.tr * .3, p.k[1] * .42, p.k[2] * .4); R.put(4, p.k[0] * .6 - p.tr * .2, p.k[1] * .58, p.k[2] * .6); R.hitung();
  for (const s of [1, 0]) { const t = s ? p.i : p.n, h = s ? p.si : p.sn, b = s ? 5 : 9; R.titik(2, t[0], t[1], t[2], T); R.raih(s, T, H.set(...h).applyQuaternion(R.g[2]), 1); const g = p.g[s ? 0 : 1]; if (g > .01) { R.put(b + 3, 0, 0, (s ? -1 : 1) * g * 1.15); R.hitung(b + 3, b + 4); } }
  for (const [b, f, s] of [[13, p.a, 1], [17, p.b, -1]]) { const jn = f[4]; T.set(f[0], .088 + p.up + f[2] + jn * .085, -.022 + f[1] - jn * .02); H.set(sin(f[3]) + s * .10, .05, cos(f[3])); tapak(R, b, T, H, f[3], jn); }
}
const H = new V3();

// ---------- susunan di panggung ----------
const W = PANGGUNG.depan + 3.2; // baris depan
/** letak tujuh orang [x, z] */
const F = {
  vi: [[0, W], [-2.0, W + 1.5], [2.0, W + 1.5], [-4.0, W + 3], [4.0, W + 3], [-6.0, W + 4.5], [6.0, W + 4.5]], baris: [[0, W], [-2.4, W], [2.4, W], [-4.8, W], [4.8, W], [-7.2, W], [7.2, W]], dua: [[-1.3, W], [1.3, W], [0, W + 2.2], [-2.7, W + 2.2], [2.7, W + 2.2], [-5.2, W + 2.2], [5.2, W + 2.2]], lingkar: [0, 1, 2, 3, 4, 5, 6].map((i) => i ? [2.9 * sin(i / 6 * TAU), W + 3.2 - 2.9 * cos(i / 6 * TAU)] : [0, W + 3.2]), lebar: [[0, W - .8], [-5.4, W + .4], [5.4, W + .4], [-10.8, W], [10.8, W], [-16, W + 1], [16, W + 1]], panah: [[0, W + 3.6], [-1.7, W + 2.2], [1.7, W + 2.2], [-3.4, W + .9], [3.4, W + .9], [-5.1, W - .3], [5.1, W - .3]], latar: [[0, 53.2], [-2, 53.6], [2, 53.6], [-4, 53.8], [4, 53.8], [-6, 53.9], [6, 53.9]],
  pulau: [0, 1, 2, 3, 4, 5, 6].map((i) => i ? [4.1 * sin((i - .5) / 6 * TAU), -4.1 * cos((i - .5) / 6 * TAU)] : [0, 0]), pulauV: [[0, -3.6], [-1.9, -2.2], [1.9, -2.2], [-3.6, -.6], [3.6, -.6], [-1.9, 1.6], [1.9, 1.6]],
};
const DI = (f) => f.startsWith('pulau');
/** susunan acara dalam birama (4 ketukan): [birama, nama bagian, susunan, gerakan per dua birama, lama pindah (ketukan)]. Bagian lagunya disusun sama di lagu.js */
export const ACARA = [
  [0, 'buka', 'latar', ['siap', 'siap', 'siap', 'lambai'], 0],
  [8, 'bait', 'vi', ['denyut', 'kunci', 'denyut', 'langkah'], 7],
  [16, 'bait', 'dua', ['kunci', 'ombak', 'denyut', 'putar'], 5],
  [24, 'jelang', 'lingkar', ['ombak', 'ombak', 'langkah', 'loncat'], 5],
  [32, 'reff', 'vi', ['kelopak', 'denyut', 'kelopak', 'putar'], 4],
  [40, 'reff', 'baris', ['kelopak', 'langkah', 'kelopak', 'loncat'], 5],
  [48, 'bait', 'lebar', ['langkah', 'loncat', 'kunci', 'lambai'], 7],
  [56, 'jelang', 'panah', ['ombak', 'kunci', 'langkah', 'loncat'], 7],
  [64, 'reff', 'vi', ['kelopak', 'denyut', 'kelopak', 'putar'], 5],
  [72, 'reff', 'dua', ['kelopak', 'kunci', 'kelopak', 'loncat'], 5],
  [80, 'jembatan', 'pulau', ['santai', 'santai', 'santai', 'santai', 'santai', 'santai', 'santai', 'ombak'], 28],
  [96, 'puncak', 'pulauV', ['kelopak', 'denyut', 'kelopak', 'putar'], 3],
  [104, 'puncak', 'pulau', ['kelopak', 'loncat', 'kelopak', 'loncat'], 4],
  [112, 'tutup', 'pulauV', ['akhir', 'lambai', 'lambai', 'lambai'], 3],
  [120, 'sorak', 'baris', ['lambai', 'lambai', 'santai', 'lambai'], 27],
];
export const BIRAMA = 128;                          // satu putaran acara
const cariA = (b) => { let i = ACARA.length - 1; while (i > 0 && ACARA[i][0] * 4 > b) i--; return i; };
export const bagian = (b) => ACARA[cariA(((b % (BIRAMA * 4)) + BIRAMA * 4) % (BIRAMA * 4))][1];
/** lintasan orang ke-i dari susunan p ke q; k 0..1. Naik turun panggung bundar selalu lewat jalan tengah */
function lintas(p, q, i, k, o) {
  const a = F[p][i], b = F[q][i]; if (DI(p) === DI(q)) { o[0] = lp(a[0], b[0], k); o[1] = lp(a[1], b[1], k); return hypot(b[0] - a[0], b[1] - a[1]); } const lx = (i % 3 - 1) * 1.15, P = DI(p) ? [a, [lx * .8, 5.2], [lx, 38.4 + (i % 2)], b] : [a, [lx, 38.6 + (i % 2)], [lx * .8, 5.2], b], L = [0]; for (let j = 1; j < 4; j++) L[j] = L[j - 1] + hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); const s = k * L[3]; let j = 1; while (j < 3 && s > L[j]) j++; const u = (s - L[j - 1]) / max(.01, L[j] - L[j - 1]); o[0] = lp(P[j - 1][0], P[j][0], u); o[1] = lp(P[j - 1][1], P[j][1], u); return L[3];
}
const LT = [0, 0], LS = [0, 0];
/** letak, arah hadap, kadar berjalan orang ke-i pada ketukan b (0..BIRAMA*4) */
function letak(i, b, o) {
  const n = cariA(b), e = ACARA[n], s = ACARA[(n + ACARA.length - 1) % ACARA.length], T = e[4], u = b - e[0] * 4 - i * .12; let k = T > 0 ? clamp(u / (T - .8), 0, 1) : 1; const jauh = DI(s[2]) !== DI(e[2]), es = jauh ? k : k * k * (3 - 2 * k), L = lintas(s[2], e[2], i, es, LT); o.x = LT[0]; o.z = LT[1]; o.jalan = 0; o.laju = 0;
  const depan = DI(e[2]) && e[2] === 'pulau' ? (i ? atan2(F.pulau[i][0], F.pulau[i][1]) : PI) : PI; o.yaw = depan + clamp(-o.x * .02, -.3, .3) * (e[2] === 'pulau' ? 0 : 1);
  if (k > 0 && k < 1 && L > .3) { lintas(s[2], e[2], i, min(1, es + .004), LS); const h = atan2(LS[0] - LT[0], LS[1] - LT[1]); o.laju = L * (jauh ? 1 : 6 * k * (1 - k)) / (T - .8) * 2.067; o.jalan = sstep(0, .10, k) * sstep(1, .90, k) * sstep(.15, .5, o.laju); let d = (h - o.yaw) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; const mundur = !jauh && abs(d) > 2.2; if (mundur) d -= PI * Math.sign(d); o.yaw += d * o.jalan * (jauh ? 1 : .75); o.mundur = mundur; o.tempuh = L * es; } return o;
}

const RAMBUT = BAHAN.fc.replace('c=mix(vec3(.0055,.0042,.0038),vec3(.034,.023,.017),h*h*.75+.35*(st-.35));', 'c=mix(uRb*.30,uRb*1.25,h*h*.75+.35*(st-.35));').replace('c=mix(vec3(.010,.0075,.0065),vec3(.040,.027,.020),st*st*.9+s3*.3);', 'c=mix(uRb*.34,uRb*1.30,st*st*.9+s3*.3);');
if (RAMBUT.split('uRb').length < 5) console.warn('warna rambut penampil tidak terpasang');

export class Penampil {
  /** L: lapisan kamera panggung (layar besar) */
  constructor(env, q) {
    this.env = env; this.grup = new THREE.Group(); env.scene.add(this.grup); this.rinci = q.part < .5 ? .15 : q.part < .9 ? .30 : .46; this.siap = 0; this.O = []; this.uL = { uKy: { value: new THREE.Vector3(1, .92, 1) }, uRm: { value: new THREE.Vector3(.5, .2, 1) }, uKyD: { value: new THREE.Vector3(0, .5, -.87) } };
    ANGGOTA.forEach(([nama, c, w, rb, py], i) => {
      const o = { i, nama, R: new Rangka(), J: new Rangka(), g: new THREE.Group(), l: { x: 0, z: 0, yaw: PI, jalan: 0, laju: 0, mundur: false, tempuh: 0 } }, u = o.u = { uPot: { value: new THREE.Vector4() }, uW: { value: w.map((s) => new THREE.Color(s)) }, uBt: { value: c.atasan === 'batik' ? 1 : 0 }, uB: { value: o.R.larik }, uKd: { value: new THREE.Vector4() }, uAk: { value: new THREE.Vector4(0, 0, 0, i * .13) }, uRb: { value: new THREE.Color(rb) }, uPy: { value: py }, uMl: { value: new THREE.Vector2() }, ...this.uL };
      const mt = std({ roughness: .8 }, { key: 'penampil', vp: TULANG_VP + 'uniform vec2 uMl;', vn: 'vec3 pP=position,pN=normal;pP.y-=uMl.x*.0085*smoothstep(1.500,1.480,pP.y)*smoothstep(1.420,1.452,pP.y)*smoothstep(.030,.060,pP.z);vLN=normal;vM=aM;tulang(pP,pN);objectNormal=pN;', vt: 'transformed=pP;vL=position;', ...BAHAN, fp: BAHAN.fp + 'uniform vec3 uRb,uKy,uRm,uKyD;uniform float uPy;uniform vec2 uMl;', fc: RAMBUT + 'if(uMl.x>.02&&floor(vM.x+.5)==0.&&vL.z>.05){float h=.0125*uMl.x,w=mix(.0205,.0110,uMl.y),m=1.4990+.0022*pow(abs(vL.x)/.024,2.);vec2 q=vec2(vL.x/w,(vL.y-m+h*.62)/h);float r=dot(q,q);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.085,.075),smoothstep(1.75,1.25,r)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.020,.004,.006),vec3(.50,.47,.43),smoothstep(.42,.55,q.y)*smoothstep(.86,.74,abs(q.x))*(1.-uMl.y*.8)),smoothstep(1.,.78,r));}' + 'float pyt=0.;{float k=floor(vM.x+.5);if(uPy>.01&&(k==1.||k==12.)&&uBt<.5){vec2 q=vM.yz*230.,g=floor(q);float h=fract(sin(dot(g,vec2(12.98,78.2)))*43758.5),r=length(fract(q)-.5);pyt=step(1.-uPy*.55,h)*smoothstep(.5,.30,r)*smoothstep(1.25,.95,vL.y+.2*fract(h*7.))*(1.-smoothstep(.004,.012,fwidth(vL.y)));}}', fr: BAHAN.fr + 'roughnessFactor=mix(roughnessFactor,.22,pyt);metalnessFactor=mix(metalnessFactor,.9,pyt);', fe: BAHAN.fe + `if(uShow<.5){vec3 nw=inverseTransformDirection(normal,viewMatrix),vd=normalize(cameraPosition-vWPos);float r=1.-max(dot(nw,vd),0.),ky=max(dot(nw,uKyD),0.);totalEmissiveRadiance+=diffuseColor.rgb*(uKy*(ky*.95+.10)+uRm*(max(dot(nw,vec3(.35,.35,.87)),0.)+max(dot(nw,vec3(-.45,.30,.84)),0.))*.9)+uRm*pow(r,3.2)*.16*vM.w;if(pyt>.01){float h=fract(sin(dot(floor(vM.yz*230.),vec2(39.3,11.1)))*24634.6);vec3 hv=normalize(uKyD+vd);totalEmissiveRadiance+=(uKy+uRm)*pyt*pow(max(dot(normalize(nw+(vec3(h,fract(h*7.),fract(h*13.))-.5)*.9),hv),0.),26.)*2.6;}}` }, u), dp = depthOf({ key: 'orang', vp: TULANG_VP, vt: 'vec3 pN=normal;tulang(transformed,pN);' }, u);
      o.m = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mt); m.customDepthMaterial = dp; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.visible = false; m.layers.enable(5); o.g.add(m); return m; }); o.g.scale.setScalar(1 + .012 * (i % 3)); this.grup.add(o.g); this.O.push(o);
      const cc = { sosok: 'pria', bawahan: 'panjang', bawaan: 'kosong', ...c }; pahat({ ...cc, rambut: c.rambut === 'acak' ? 'pendek' : c.rambut === 'gelombang' ? 'ikal' : c.rambut }, .15, (L) => { pasang(o.m[1].geometry, L); o.ada1 = 1; this.siap++; if (this.rinci > .2) pahat(cc, this.rinci, (L) => { pasang(o.m[0].geometry, L); o.ada0 = 1; }); });
    });
  }
  /** b ketukan lagu (pecahan), dt detik, C letak kamera, mulut: huruf yang sedang dinyanyikan dan siapa penyanyinya (-1 semua) */
  update(dt, b, C, mulut) {
    const N1 = BIRAMA * 4; b = ((b % N1) + N1) % N1; const n = cariA(b), e = ACARA[n], ke = b - e[0] * 4, gi = floor(ke / 8) % e[3].length, nama = e[3][gi], prev = gi > 0 ? e[3][gi - 1] : null, T = performance.now() / 1000;
    for (const o of this.O) {
      const i = o.i, l = letak(i, b, o.l), R = o.R, md = i % 2 && (nama === 'langkah' || nama === 'putar' || nama === 'lutut'), kn = nama === 'ombak' ? i * .22 : nama === 'lambai' ? i * .37 : (i * 7 % 5 - 2) * .012; let p = ambil(nama, b - kn, OUT); if (md) p = campur(balik(p), balik(p), 0, OUT2);
      // sambungan antar gerakan diratakan setengah ketukan
      const u = ke % 8; if (u < .5 && prev && prev !== nama) { const q = salin(ambil(prev, b - kn, salin(DIAM))); campur(q, p, sstep(0, .5, u), p); } if (e[1] === 'buka' && ke > 20) { const q = salin(ambil('siap', b, salin(DIAM))); campur(q, p, sstep(20 + i * .5, 23 + i * .5, ke), p); }
      pasangPose(R, p, i); if (l.jalan > .01) { // berpindah: kaki melangkah, badan atas tetap ikut irama
        const J = o.J, r = sstep(2.0, 3.4, l.laju), f = (l.tempuh + i * .3) / panjangDaur(1, r); gaya(J, { ph: (((l.mundur ? -f : f) % 1) + 1) % 1, g: 1, r, t: b * .5 }); for (let j = 0; j < R.q.length; j++) R.q[j].slerp(J.q[j], j < 13 && j > 0 ? l.jalan * (r * .7 + .25) : l.jalan); R.akar.lerp(J.akar, l.jalan); R.hitung() }
      const pt = G[nama].putar, y = l.yaw + (pt ? TAU * sstep(pt[0], pt[1], u) * (md ? -1 : 1) : 0) * (1 - l.jalan); o.g.position.set(GBK.x + l.x, PANGGUNG.y, GBK.z + l.z); o.g.rotation.y = y; R.selesai(); o.g.updateMatrixWorld(true);
      // kedip dan kain yang tertinggal gerak
      const kd = (T * .31 + i * .37) % 1; o.u.uKd.value.set(kd < .035 ? sin(kd / .035 * PI) : 0, sin(T * .7 + i) * .0022, 0, .004 + .004 * sin(b * PI / 2)); const a = o.u.uAk.value, vx = (R.p[2].x - (o.lx ?? R.p[2].x)) / max(dt, .008), vy = (R.p[2].y - (o.ly ?? R.p[2].y)) / max(dt, .008); o.lx = R.p[2].x; o.ly = R.p[2].y; a.x += (clamp(-vx * 2.5, -5, 5) - a.x) * min(1, dt * 9); a.y += (clamp(-vy * 3, -7, 7) - a.y) * min(1, dt * 9); a.z += (sin(b * PI) * .9 - a.z) * min(1, dt * 5);
      const H = mulut && (mulut[1] < 0 || mulut[1] === i) ? mulut[0] : '', ml = o.u.uMl.value, bk = { a: 1, e: .62, i: .36, o: .82, u: .50 }[H] || 0; ml.x += (bk * (.86 + .14 * sin(b * 9 + i)) - ml.x) * min(1, dt * 22); if (H && H !== 'm') ml.y += ((H === 'o' || H === 'u' ? 1 : 0) - ml.y) * min(1, dt * 14); U.uKsK.value[i].set(l.x, l.z, .78);
      const d = o.g.position.distanceTo(C), dk = o.ada0 && (d < 26 || o.kamera); o.m[0].visible = !!dk; o.m[1].visible = !dk && !!o.ada1;
    }
  }
  /** titik dunia sebuah sendi */
  titik(i, j, o) { const q = this.O[i]; return o.copy(q.R.p[j]).multiplyScalar(q.g.scale.x).applyQuaternion(q.g.quaternion).add(q.g.position); }
}
