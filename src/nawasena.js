// NAWASENA: benteng berjalan bersembilan laras ("nawa" sembilan, "sena" bala tentara). Rancangan asli untuk game ini: zirah bertingkat seperti candi bata, mahkota ratna, dan wajah Kala di dada yang mulutnya menjadi meriam.
// Sembilan laras: satu di mulut Kala, dua di lengan, dua di punggung, dua di pinggang, dua di pundak. Yang di punggung dan pinggang terlipat sampai jurus Sembilan laras.
// Bisa berubah menjadi tank: kedelapan laras yang terpisah (keping) pindah dari badan robot ke lambung dan kubah, wajah Kala menjadi muka kubah yang mengikuti bidikan, dan rantainya berputar menurut jarak tempuh. Geraknya di tank.js.
// Ruang model: +X depan, +Y atas, +Z kanan, tanah di y = 0. Satu satuan = 1,72 m.
import * as THREE from 'three';
import { clamp, lerp, damp, sstep } from './shared.js';
import { prisma, cer, cakram, besarkan, barisGigi, baji, pus3 } from './garang.js';
import { Ubah, A, pelat, tanduk, kotak, anggota, semburan, RELIEF } from './ubah.js';
const V3 = THREE.Vector3, PI = Math.PI;
export const PALET = [
  ['rangka', '#24272C', .62, .42], ['bata', '#A8422C', .10, .46], ['andesit', '#474E57', .22, .44], ['gading', '#EADFC6', .06, .38], ['baja', '#98A1A9', .90, .30], ['cahaya', '#D6FFF6', 0, .4, '#22D9B8'],
  ['hitam', '#0E1114', .20, .60], ['emas', '#D3A548', .86, .26], ['lensa', '#CFFFF4', 0, .08, '#1FE0BC'], ['nosel', '#4F4A48', .92, .36], ['bara', '#FFE2B0', 0, .5, '#FF8A2C'],
];
const [GR, BT, AN, GD, BJ, CY, HT, MS, LN, NZ, AP] = PALET.map((_, i) => i);
const MAT = { cat: [BT, AN, GD], dasar: GR, aus: .22, mata: [3, BT], ...RELIEF, gl: RELIEF.gl + 'if(k==5){g=uGlow*(x>2.5?2.2+3.*uPulse:x>1.5?1.15:.9);}if(k==8){g=1.1+2.4*uPulse+uLamp*6.;}if(k==10){g=.10+uLamp*2.2;}' };
export const SET_NAWASENA = Object.fromEntries([['Laras', 'dasar'], ['Gapura', 'gapura']].map(([n, s]) => [n, [{ set: s }, ['#A8422C', '#474E57', '#EADFC6', '#22D9B8']]]));
export const PART_NAWASENA = { kepala: 'Mahkota ratna', badan: 'Wajah Kala', bahu: 'Pundak candi', lengan: 'Lengan berlaras', kaki: 'Kaki', rok: 'Rok zirah', punggung: 'Meriam punggung', pinggang: 'Meriam pinggang', gapura: 'Perisai gapura' };
const Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const KIT = { gapura: 'gapura' };
const J = { pelvis: [0, 5.35, 0], torso: [0, 5.95, 0], neck: [-.02, 9.0, 0], sh: [0, 8.35, 2.15], el: [-.05, 6.55, 2.46], wr: [.05, 4.95, 2.54], hip: [0, 5.18, .82], kn: [.14, 3.05, 1.0], an: [-.06, .84, 1.08] };
const L0 = anggota(J, { a: AN, b: BT, t: MS, f: GR, s: BJ, e: CY, h: HT }, 1.02), O = [0, 0, 0], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
/** poros meriam punggung dan pinggang kanan */
const PP = [-1.02, 9.86, 1.22], PG = [-.12, 5.50, 1.78];
const ruas = (B, m, a, b, R, o) => pelat(B, m, a, b, R, -PI, PI, { pp: .60, th: .06, edge: GR, rim: GR, ...o });
/** relief bertingkat seperti dinding candi: segi Q ditumpuk n undak ke arah N, makin kecil */
const undak = (B, ms, Q, N, t, n = 3, k = .17, o = {}) => { const a = Q.map(A), c = pus3(a), d = A(N).normalize(); for (let i = 0; i < n; i++) { const S = 1 - k * i, di = (q, h, s) => q.clone().sub(c).multiplyScalar(s).add(c).addScaledVector(d, h); baji(B, ms[i % ms.length], a.map((q) => di(q, t * (i - .2), S)), a.map((q) => di(q, t * (i + 1), S * .97)), { b: .04, e: .12, ...o }); } };
const kaca = (B, c, n, R, ex) => { for (let i = 0; i < 4; i++) { const r = R * (1 - i * .24); B.prof(LN, A(c).addScaledVector(A(n).normalize(), i * .02), n, [[0, r], [.05, r - .015], [.012, r - R * .18]], 24, 1, ex); } return B; };
/** laras segi delapan sepanjang +X dari x0 ke x1 dengan moncong berundak */
const laras = (B, x0, x1, r, y = 0, z = 0) => { B.cyl(GR, [x0, y, z], [x1, y, z], r * .62, r * .56, 18).prof(AN, [x0, y, z], X, [[0, r * .7], [.06, r], [(x1 - x0) * .52, r * .94], [(x1 - x0) * .55, r * .7]], 8, 1, 0, PI / 8); for (const u of [.16, .34]) B.prof(MS, [lerp(x0, x1, u), y, z], X, [[0, r * 1.0], [.02, r * 1.10], [.10, r * 1.10], [.12, r]], 8, 1, 0, PI / 8); B.prof(BT, [x1 - r * 2.6, y, z], X, [[0, r * .62], [.05, r * .95], [r * .7, r * .95], [r * .7, r * 1.12], [r * 1.5, r * 1.12], [r * 1.5, r * 1.28], [r * 2.5, r * 1.28], [r * 2.6, r * 1.14], [r * 2.6, r * .74], [r * 1.8, r * .66]], 8, 1, 0, PI / 8).ring(MS, [x1 - r * .5, y, z], X, r * 1.22, r * .10, 24, 6); kaca(B, [x1 - r * .55, y, z], X, r * .66, 4); };

/** pindahkan semua titik yang dibuat sejak i0 dengan matriks M */
const pindah = (B, i0, M) => { const v = new V3(), R = new THREE.Matrix3().setFromMatrix4(M); for (let i = i0; i < B.p.length; i += 3) { v.set(B.p[i] + B.o[0], B.p[i + 1] + B.o[1], B.p[i + 2] + B.o[2]).applyMatrix4(M); B.p[i] = v.x - B.o[0]; B.p[i + 1] = v.y - B.o[1]; B.p[i + 2] = v.z - B.o[2]; v.set(B.n[i], B.n[i + 1], B.n[i + 2]).applyMatrix3(R).normalize(); B.n[i] = v.x; B.n[i + 1] = v.y; B.n[i + 2] = v.z; } return B; };
/** wajah Kala di koordinat dada: mata melotot, alis, taring, sulur, dan mulut meriam */
const kala = (B) => {
  for (const s of [1, -1]) { const c = (P) => cer(s, P); B.prof(MS, [.98, 8.22, s * .33], [1, .05, s * .16], [[0, .25], [.10, .25], [.15, .19], [.09, .16]], 10).prof(CY, [1.06, 8.225, s * .333], [1, .05, s * .16], [[0, .155], [.05, .11], [.07, 0]], 16, 1, 3).prof(HT, [1.115, 8.225, s * .342], [1, .05, s * .16], [[0, .055], [.03, .04], [.035, 0]], 12); prisma(B, GD, c([[1.16, 8.40, .05], [1.05, 8.66, .30], [.92, 8.66, .66], [.98, 8.46, .62], [1.10, 8.44, .34]]), [1, .1, s * .3], .12); tanduk(B, MS, c([[1.12, 7.44, .52], [1.04, 7.16, .80], [.96, 7.36, 1.12], [.96, 7.70, 1.06], [1.0, 7.66, .86]]), .085, .018, 22, 8); B.prof(GD, [1.30, 7.00, s * .30], [.12, 1, 0], [[0, .10], [.18, .085], [.36, .035], [.42, 0]], 8); }
  B.prof(AN, [.80, 7.44, 0], X, [[0, .58], [.34, .58], [.42, .50], [.48, .50], [.54, .44], [.54, .36], [.26, .32]], 12, 1, 0, PI / 12).ring(MS, [1.30, 7.44, 0], X, .47, .045, 36, 6); kaca(B, [1.08, 7.44, 0], X, .30, 4); barisGigi(B, GD, [[1.34, 7.86, -.40], [1.38, 7.93, 0], [1.34, 7.86, .40]], [.08, -1, 0], 7, .22, .055, 6); prisma(B, MS, [[1.24, 8.12, -.10], [1.24, 8.12, .10], [1.36, 7.94, .14], [1.36, 7.94, -.14]], [1, .4, 0], .10); prisma(B, BT, [[1.02, 8.92, 0], [1.08, 8.62, .16], [1.12, 8.44, 0], [1.08, 8.62, -.16]], [1, .3, 0], .12); kaca(B, [1.14, 8.63, 0], [1, .3, 0], .06, 4); return B;
};
/** mahkota candi di koordinat kepala: undakan segi delapan dan ratna di puncaknya */
const mahkota = (B) => { B.prof(BT, [-.06, 10.02, 0], Y, [[0, .52], [.13, .52], [.13, .43], [.27, .43], [.27, .34], [.41, .34], [.41, .24], [.56, .24], [.56, .15], [.78, .10], [1.02, .03], [1.08, 0]], 8, 1, 0, PI / 8); for (const [y, r] of [[.13, .50], [.27, .41], [.41, .32], [.56, .22]]) B.prof(MS, [-.06, 9.99 + y, 0], Y, [[0, r], [.012, r + .03], [.035, r + .03], [.045, r]], 8, 1, 0, PI / 8); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; B.prof(GD, [-.06 + Math.cos(a) * .42, 10.16, Math.sin(a) * .42], Y, [[0, .07], [.06, .075], [.10, .05], [.24, 0]], 8); } return B; };

const P0 = {
  panggul(B) {
    B.prof(GR, O, Y, [[4.72, .3], [4.78, .60], [5.22, .74], [5.72, .66], [5.98, .46], [6.02, .1]], 18, 1.25); undak(B, [AN, BT, GD], [[.42, 5.82, -.58], [.42, 5.82, .58], [.42, 4.86, .40], [.42, 4.86, -.40]], [1, -.06, 0], .16, 3, .20); undak(B, [AN, BT], [[-.42, 5.80, -.56], [-.42, 5.80, .56], [-.42, 4.90, .42], [-.42, 4.90, -.42]], [-1, 0, 0], .18, 2, .2); B.prof(MS, [.93, 5.36, 0], X, [[0, .16], [.05, .16], [.09, .11], [.05, .09]], 8, 1, 0, PI / 8); kaca(B, [.95, 5.36, 0], X, .09, 4);
    for (const s of [1, -1]) { B.cyl(GR, [0, 5.18, s * .3], [0, 5.18, s * .86], .38, .38, 20); B.cyl(AN, [PG[0], PG[1], s * .6], [PG[0], PG[1], s * (PG[2] - .28)], .30, .26, 18, .04); }
  },
  badan(B) {
    ruas(B, AN, [0, 5.86, 0], [0, 6.86, 0], [[0, .54, .74], [.45, .58, .82], [1, .70, .98]], { th: 0, ex: 50 }); undak(B, [BT, GD, BT], [[.50, 6.74, -.52], [.50, 6.74, .52], [.44, 5.98, .38], [.44, 5.98, -.38]], [1, -.1, 0], .12, 3, .20); for (const s of [1, -1]) B.piston([.05, 5.95, s * .86], [.1, 7.0, s * 1.16], .09);
    pelat(B, (v, t) => [Math.abs(t) > 1.9 ? BT : AN, 50], [0, 6.72, 0], [0, 9.10, 0], [[0, .60, .86], [.14, .80, 1.20], [.44, .96, 1.58, .04], [.74, .92, 1.62], [.92, .72, 1.34], [1, .46, .76, -.04]], -PI, PI, { th: 0, pp: .60 });
    for (const s of [1, -1]) {
      const c = (P) => cer(s, P); undak(B, [BT, GD, BT], c([[.72, 8.66, .74], [.56, 8.54, 1.62], [.62, 7.34, 1.56], [.80, 7.06, .78]]), [1, .06, s * .26], .13, 3, .17); undak(B, [AN, BT], c([[.10, 9.16, .50], [.10, 8.94, 1.46], [.74, 8.72, 1.40], [.82, 8.88, .46]]), [.35, 1, s * .2], .13, 2, .2); B.cyl(GR, [0, 8.35, s * 1.2], [0, 8.35, s * 2.0], .46, .42, 22).ring(MS, [0, 8.35, s * 1.72], Z, .46, .05, 28, 6);
      undak(B, [AN, BT, AN], c([[-.72, 8.72, .30], [-.66, 8.62, 1.40], [-.60, 7.20, 1.20], [-.66, 7.06, .30]]), [-1, .05, s * .15], .14, 3, .18); for (let i = 0; i < 3; i++) kotak(B, i === 1 ? CY : HT, [-1.16, 8.25 - i * .22, s * .80], [.05, .08, .52], [0, s * .15, 0], 2);
      B.cyl(AN, [-.55, 8.9, s * PP[2] * .82], [PP[0], PP[1], s * PP[2]], .24, .22, 14).cyl(GR, [PP[0], PP[1], s * (PP[2] - .42)], [PP[0], PP[1], s * (PP[2] + .42)], .27, .27, 22, .04); for (const q of [-1, 1]) B.prof(MS, [PP[0], PP[1], s * PP[2] + q * .42], [0, 0, q], [[0, .20], [.05, .20], [.09, .12], [.09, 0]], 18);
      B.cyl(NZ, [-.80, 6.96, s * .52], [-1.28, 6.42, s * .60], .22, .33, 20).prof(AP, [-1.285, 6.415, s * .60], [-.66, -.75, 0], [[0, .27], [.01, 0]], 16);
    }
    kala(B); B.prof(MS, [0, 8.98, 0], Y, [[0, .56], [.05, .60], [.14, .60], [.18, .50], [.18, 0]], 8, 1, 0, PI / 8);
  },
  kepala(B) {
    B.cyl(GR, [-.02, 8.9, 0], [.0, 9.42, 0], .28, .28, 18); const i0 = B.p.length, C = { gelap: HT, logam: MS }; pelat(B, (v, a) => [Math.abs(a) > 1.2 ? BT : AN, 0], [-.04, 9.14, 0], [-.04, 10.10, 0], [[0, .34, .36], [.22, .46, .47], [.62, .52, .50], [.90, .44, .44], [1, .34, .34]], -PI, PI, { th: 0, pp: .62 }); prisma(B, HT, [[.44, 9.86, .40], [.52, 9.86, 0], [.44, 9.86, -.40], [.40, 9.30, -.32], [.48, 9.24, 0], [.40, 9.30, .32]], X, .06);
    barisGigi(B, GD, [[.50, 9.48, -.24], [.585, 9.50, 0], [.50, 9.48, .24]], [.1, -1, 0], 7, .13, .04, 6); barisGigi(B, GD, [[.48, 9.24, -.20], [.55, 9.22, 0], [.48, 9.24, .20]], [.1, 1, 0], 6, .11, .038, 6); prisma(B, MS, [[.60, 9.58, 0], [.50, 9.54, .28], [.48, 9.48, .28], [.585, 9.51, 0], [.48, 9.48, -.28], [.50, 9.54, -.28]], X, .08); prisma(B, AN, [[.56, 9.24, 0], [.47, 9.24, .24], [.40, 9.08, .20], [.48, 9.02, 0], [.40, 9.08, -.20], [.47, 9.24, -.24]], X, .10); prisma(B, MS, [[.62, 9.72, 0], [.60, 9.58, .07], [.66, 9.52, 0], [.60, 9.58, -.07]], X, .08);
    for (const s of [1, -1]) {
      const m = (P, d = 0) => P.map(([x, y, z]) => [x + d, y, z * s]); prisma(B, CY, m([[.52, 9.665, .08], [.46, 9.76, .22], [.35, 9.86, .40], [.37, 9.745, .40], [.47, 9.63, .24]], .03), [1, .02, s * .55], .05, 40); prisma(B, GD, m([[.66, 9.74, 0], [.54, 9.82, .22], [.33, 9.98, .47], [.20, 10.16, .53], [.46, 10.02, .28], [.60, 9.95, 0]]), [1, .12, s * .5], .12);
      prisma(B, BT, m([[.34, 9.74, .43], [.46, 9.46, .37], [.34, 9.06, .30], [.02, 9.02, .38], [-.20, 9.46, .50], [-.14, 9.84, .51]]), [.4, 0, s], .10); prisma(B, MS, m([[.18, 9.62, .52], [.24, 9.44, .49], [.12, 9.22, .44], [-.02, 9.24, .46], [-.08, 9.46, .53], [-.04, 9.64, .54]]), [.4, 0, s], .07); cakram(B, C, [-.12, 9.80, s * .52], s, .15); tanduk(B, MS, m([[-.12, 9.95, .60], [-.24, 10.22, .72], [-.12, 10.48, .74], [.02, 10.42, .68]]), .07, .015, 16, 8);
    }
    // mahkota candi: undakan segi delapan dan ratna di puncaknya, dengan empat ratna kecil di sudut
    mahkota(B); B.prof(MS, [.47, 10.10, 0], [1, .2, 0], [[-.05, .12], [.05, .11], [.09, .08]], 8, 1, 0, PI / 8).prof(LN, [.53, 10.112, 0], [1, .2, 0], [[0, .075], [.05, .05], [.065, 0]], 18, 1, 4); besarkan(B, i0, 1.16, [0, 9.1, 0]);
  },
  bahu(B) {
    B.ball(GR, J.sh, .48, 18); const tk = (m, w, y0, y1, z0, z1, w2 = w, k = 0) => baji(B, m, [[-w, y0, z0], [w, y0, z0], [w, y0, z1], [-w, y0, z1]], [[-w2, y1, z0 + k], [w2, y1, z0 + k], [w2, y1, z1 - k], [-w2, y1, z1 - k]], { b: .05, e: .10 });
    tk(BT, .98, 7.70, 8.86, 1.62, 3.10, 1.02, 0); tk(GD, 1.10, 8.84, 8.98, 1.56, 3.20, 1.10, 0); tk(BT, .84, 8.96, 9.22, 1.72, 3.00, .82, .02); tk(GD, .90, 9.20, 9.29, 1.66, 3.06, .90, 0); tk(AN, .62, 9.28, 9.50, 1.92, 2.80, .58, .03); tk(MS, .36, 9.49, 9.62, 2.12, 2.60, .30, .05); B.prof(GD, [0, 9.62, 2.36], Y, [[0, .13], [.08, .14], [.16, .08], [.40, 0]], 8);
    undak(B, [AN, GD, BT], [[-.70, 8.66, 3.06], [.70, 8.66, 3.06], [.58, 7.86, 3.04], [-.58, 7.86, 3.04]], [0, .02, 1], .11, 3, .24); for (const q of [1, -1]) undak(B, [AN, BT], [[q * .98, 8.66, 1.92], [q * .98, 8.66, 2.84], [q * .96, 7.92, 2.74], [q * .96, 7.92, 2.00]], [q, 0, 0], .10, 2, .22);
  },
  lenganAtas(B) { const s = J.sh, e = J.el; B.cyl(GR, s, e, .28, .26, 18); ruas(B, AN, s, e, [[.28, .36, .36], [.36, .46, .44], [.72, .44, .42], [.86, .35, .35]], { ex: 50 }); ruas(B, MS, s, e, [[.52, .47, .45], [.55, .50, .48], [.60, .50, .48], [.63, .46, .44]]); for (const q of [1, -1]) B.piston([q * .27, s[1] - .55, s[2] + .05], [q * .24, e[1] + .1, e[2]], .06); },
  lenganBawah(B) {
    const e = J.el, w = J.wr, y = (k) => lerp(e[1], w[1], k), z = (k) => lerp(e[2], w[2], k); B.cyl(GR, [e[0], e[1], e[2] - .42], [e[0], e[1], e[2] + .42], .34, .34, 22, .05); for (const s of [1, -1]) B.prof(MS, [e[0], e[1], e[2] + s * .42], [0, 0, s], [[0, .23], [.05, .23], [.08, .14], [.08, 0]], 18); B.cyl(GR, e, w, .24, .22, 16);
    ruas(B, BT, e, w, [[.14, .36, .36], [.24, .54, .50], [.58, .58, .52], [.60, .52, .47], [.82, .50, .46], [.84, .44, .40], [.98, .42, .38]], { ex: 50 }); for (const [k, r] of [[.24, .56], [.59, .59], [.83, .51]]) ruas(B, GD, e, w, [[k, r - .02, r - .06], [k + .015, r + .03, r - .01], [k + .06, r + .03, r - .01], [k + .075, r - .02, r - .06]]);
    for (const k of [.30, .72]) kotak(B, AN, [.05, y(k), z(k) + .55], [.34, .20, .34]); kotak(B, CY, [.60, y(.42), z(.42)], [.05, .30, .10], [0, 0, .03], 2);
  },
  tangan: L0.tangan,
  paha(B) { const h = J.hip, k = J.kn, y = (t) => lerp(h[1], k[1], t), z = (t) => lerp(h[2], k[2], t); B.ball(GR, h, .46).cyl(GR, h, k, .33, .30, 18); ruas(B, AN, h, k, [[.08, .40, .40], [.18, .56, .52, .03], [.56, .60, .54, .05], [.80, .48, .46, .06], [.87, .38, .36, .06]], { ex: 50 }); undak(B, [BT, GD, BT], [[.56, y(.24), z(.3) - .34], [.56, y(.24), z(.3) + .34], [.60, y(.70), z(.7) + .28], [.60, y(.70), z(.7) - .28]], [1, 0, 0], .10, 3, .24); undak(B, [BT, GD], [[-.34, y(.26), z(.3) + .50], [.36, y(.26), z(.3) + .50], [.28, y(.68), z(.7) + .50], [-.26, y(.68), z(.7) + .50]], [0, 0, 1], .10, 2, .24); for (const s of [1, -1]) B.piston([-.32, h[1] - .55, h[2] + s * .26], [-.22, k[1] + .35, k[2] + s * .24], .08); },
  betis(B) {
    const k = J.kn, a = J.an, y = (t) => lerp(k[1], a[1], t), z = (t) => lerp(k[2], a[2], t); B.cyl(GR, [k[0], k[1], k[2] - .50], [k[0], k[1], k[2] + .50], .38, .38, 24, .05); for (const s of [1, -1]) B.prof(MS, [k[0], k[1], k[2] + s * .50], [0, 0, s], [[0, .27], [.06, .27], [.10, .17], [.10, 0]], 20); B.cyl(GR, k, a, .32, .27, 18);
    pelat(B, (v, t) => [Math.abs(t) > 2.0 ? AN : BT, 50], k, a, [[.12, .40, .42, .02], [.22, .58, .56, .02], [.44, .62, .60, -.02], [.46, .56, .54, -.02], [.70, .60, .60, .0], [.72, .68, .68, .02], [.98, .76, .78, .05], [1.12, .80, .84, .06], [1.16, .66, .70, .06]], -PI, PI, { pp: .60, th: .06, edge: GR, rim: GR }); for (const [t, r] of [[.44, .63], [.71, .69], [1.04, .82]]) ruas(B, GD, k, a, [[t, r - .02, r - .02, .02], [t + .012, r + .03, r + .03, .02], [t + .05, r + .03, r + .03, .02], [t + .062, r - .02, r - .02, .02]]);
    undak(B, [AN, GD, BT], [[k[0] + .44, k[1] + .52, k[2]], [k[0] + .46, k[1] + .20, k[2] + .40], [k[0] + .46, k[1] - .46, k[2] + .32], [k[0] + .46, k[1] - .46, k[2] - .32], [k[0] + .46, k[1] + .20, k[2] - .40]], [1, .05, 0], .12, 3, .24); kaca(B, [k[0] + .84, k[1] - .02, k[2]], X, .09, 4); B.cyl(NZ, [-.46, y(.40), k[2]], [-.92, y(.58), k[2]], .22, .30, 18).prof(AP, [-.93, y(.582), k[2]], [-.71, -.70, 0], [[0, .24], [.01, 0]], 16); for (let i = 0; i < 3; i++) kotak(B, HT, [-.66, y(.76 + i * .08), z(.8)], [.05, .08, .56], [0, 0, .06]);
  },
  telapak(B) {
    const a = J.an, z = a[2], tk = (m, x0, x1, y0, y1, w, k = .04) => baji(B, m, [[x0, y0, z - w], [x1, y0, z - w * .92], [x1, y0, z + w * .92], [x0, y0, z + w]], [[x0 + k, y1, z - w + k], [x1 - k, y1, z - w * .92 + k], [x1 - k, y1, z + w * .92 - k], [x0 + k, y1, z + w - k]], { b: .04, e: .12 }); B.cyl(GR, [a[0], a[1], z - .42], [a[0], a[1], z + .42], .29, .29, 20).ball(GR, a, .35, 16); tk(HT, -1.0, 1.50, .0, .09, .66, 0); tk(AN, -1.04, 1.56, .08, .26, .70, .03); tk(GD, -.98, 1.48, .25, .33, .66, 0); tk(BT, -.90, 1.34, .32, .54, .58, .08); tk(BT, -.70, .86, .53, .76, .46, .10); undak(B, [GD, MS], [[1.24, .50, z - .30], [1.24, .50, z + .30], [1.42, .18, z + .36], [1.42, .18, z - .36]], [1, .5, 0], .08, 2, .3); for (const s of [1, -1]) kotak(B, CY, [.2, .43, z + s * .585], [.60, .045, .03], [0, 0, 0], 1);
  },
};
const Q0 = {
  rokDepan(B) { undak(B, [BT, GD, BT], [[0, .24, -.36], [0, .24, .34], [0, -1.02, .24], [0, -1.24, -.10], [0, -1.02, -.30]], X, .10, 3, .22); },
  rokBelakang(B) { undak(B, [AN, BT], [[0, .24, -.40], [0, .24, .44], [0, -1.02, .32], [0, -1.02, -.28]], [-1, 0, 0], .12, 2, .22); },
  /** meriam punggung: panjang, sepanjang +X dari porosnya */
  punggung(B) { B.cyl(AN, [0, 0, -.30], [0, 0, .30], .40, .40, 8, .04); kotak(B, BT, [.30, .10, 0], [1.10, .62, .56]); kotak(B, GD, [.30, .44, 0], [.80, .10, .42]); kotak(B, AN, [-.70, .06, 0], [.80, .50, .46]); kotak(B, MS, [-1.12, .06, 0], [.10, .56, .52]); laras(B, .74, 5.60, .30, .10); kotak(B, BT, [2.0, .46, 0], [2.0, .12, .18]); for (const s of [1, -1]) kotak(B, CY, [.30, .10, s * .29], [.70, .07, .02], [0, 0, 0], 2); },
  /** meriam pinggang: pendek dan gemuk, berpenampang kotak */
  pinggang(B) { B.cyl(AN, [0, 0, -.26], [0, 0, .26], .38, .38, 8, .04); baji(B, BT, [[.10, -.34, -.28], [.10, .34, -.28], [.10, .34, .28], [.10, -.34, .28]], [[2.30, -.28, -.24], [2.30, .28, -.24], [2.30, .28, .24], [2.30, -.28, .24]], { ex: 50 }); for (const x of [.62, 1.70]) baji(B, GD, [[x, -.37, -.31], [x, .37, -.31], [x, .37, .31], [x, -.37, .31]], [[x + .14, -.36, -.30], [x + .14, .36, -.30], [x + .14, .36, .30], [x + .14, -.36, .30]], { b: .04, e: .1 }); laras(B, 2.20, 4.30, .30); kotak(B, AN, [-.52, 0, 0], [.74, .52, .44]); for (const s of [1, -1]) kotak(B, CY, [1.16, 0, s * .285], [.62, .08, .02], [0, 0, 0], 2); },
};
const KITS = {
  /** separuh candi bentar sebagai perisai lengan: sisi dalamnya rata, sisi luarnya berundak */
  gapura(B) { const T = [[-2.50, -2.18, .92, AN], [-2.18, -1.02, .76, BT], [-1.02, -.82, .86, GD], [-.82, .52, .66, BT], [.52, .72, .78, GD], [.72, 1.42, .56, BT], [1.42, 1.58, .66, GD], [1.58, 2.10, .44, BT], [2.10, 2.24, .52, GD], [2.24, 2.62, .30, BT], [2.62, 2.74, .36, MS]]; for (const [y0, y1, w, m] of T) baji(B, m, [[-.40, y0, -.10], [-.40 + w * 1.7, y0, -.10], [-.40 + w * 1.7, y0, .22], [-.40, y0, .22]], [[-.40, y1, -.10], [-.40 + w * 1.66, y1, -.10], [-.40 + w * 1.66, y1, .22], [-.40, y1, .22]], { b: .03, e: .08 }); B.prof(MS, [-.14, 2.74, .06], Y, [[0, .14], [.08, .15], [.18, .08], [.46, 0]], 8); undak(B, [AN, MS], [[-.22, .30, .20], [.46, .30, .20], [.46, -.62, .20], [-.22, -.62, .20]], Z, .08, 2, .24); kaca(B, [.12, -.16, .37], Z, .17, 4); for (const y of [-1.6, 1.06]) kotak(B, CY, [.12, y, .235], [.44, .08, .03], [0, 0, 0], 2); B.cyl(GR, [0, .5, -.60], [0, .5, -.08], .11, .11, 12).cyl(GR, [0, -.5, -.60], [0, -.5, -.08], .11, .11, 12); },
};
// ---------- wujud tank ----------
/** rantai: LT panjang lurus, NT tapak lurus, MT tapak tiap setengah lingkaran; jari-jarinya dipilih supaya jarak antartapak sama di sepanjang rantai */
const LT = 4.9, NT = 13, MT = 7, JT = LT / NT, RT = MT * JT / PI, YT = RT + .08, ZT = 2.06, TX = -.35;
const tapak = (B, x, y, th) => { const a = th - PI / 2, n = [Math.cos(th), Math.sin(th)]; kotak(B, HT, [x, y, ZT], [JT * .90, .12, 1.24], [0, 0, a]); kotak(B, NZ, [x + n[0] * .07, y + n[1] * .07, ZT], [.11, .10, 1.14], [0, 0, a]); for (const z of [-.34, .34]) kotak(B, BJ, [x - n[0] * .08, y - n[1] * .08, ZT + z], [.16, .10, .10], [0, 0, a]); };
const rodaRantai = (B, x) => { for (const q of [-1, 1]) { const z = ZT + q * .40; B.cyl(GR, [x, YT, z - .13], [x, YT, z + .13], RT - .13, RT - .13, 28); for (let i = 0; i < MT * 2; i++) { const a = (i + .5) * PI / MT; kotak(B, BJ, [x + Math.cos(a) * (RT - .16), YT + Math.sin(a) * (RT - .16), z], [.18, .12, .20], [0, 0, a]); if (q > 0) kotak(B, i % 2 ? AN : MS, [x + Math.cos(a) * .36, YT + Math.sin(a) * .36, z + .14], [.34, .07, .05], [0, 0, a]); } B.prof(MS, [x, YT, z + q * .13], [0, 0, q], [[0, .24], [.08, .24], [.13, .15], [.13, 0]], 18); } };
const T0 = {
  /** rangka rantai yang diam: roda jalan, pelindung berundak, dan sepatbor */
  rantai(B) {
    kotak(B, HT, [0, YT, ZT - .10], [LT, .92, .74]); for (let i = 0; i < 6; i++) { const x = -1.95 + i * .78; for (const q of [-1, 1]) B.prof(AN, [x, .16 + .37, ZT + q * .38], [0, 0, q], [[-.13, .37], [.12, .37], [.15, .33], [.10, .27], [.10, 0]], 24).prof(MS, [x, .53, ZT + q * .47], [0, 0, q], [[0, .14], [.07, .13], [.09, 0]], 14); }
    for (let i = 0; i < 4; i++) { const a = -2.40 + i * 1.22, b = a + 1.14; undak(B, [AN, BT, GD, BT], [[a, 1.86, 2.68], [b, 1.86, 2.68], [b - .05, 1.02, 2.72], [(a + b) / 2, .86, 2.73], [a + .05, 1.02, 2.72]], [0, .02, 1], .08, 4, .17); } B.cyl(MS, [-2.5, 1.90, 2.70], [2.5, 1.90, 2.70], .06, .06, 10);
    for (const [x0, y0, x1, y1] of [[2.42, 1.93, 3.30, 1.66], [-2.42, 1.93, -3.30, 1.70]]) { baji(B, BT, [[x0, y0, 1.42], [x1, y1, 1.42], [x1, y1, 2.76], [x0, y0, 2.76]], [[x0, y0 + .13, 1.42], [x1, y1 + .13, 1.42], [x1, y1 + .13, 2.76], [x0, y0 + .13, 2.76]], { b: .03, e: .1 }); baji(B, GD, [[x1 - .06, y1 - .10, 1.40], [x1 + .06, y1 - .12, 1.40], [x1 + .06, y1 - .12, 2.78], [x1 - .06, y1 - .10, 2.78]], [[x1 - .06, y1 + .18, 1.40], [x1 + .06, y1 + .16, 1.40], [x1 + .06, y1 + .16, 2.78], [x1 - .06, y1 + .18, 2.78]], { b: .03, e: .08 }); }
    B.prof(MS, [2.92, 2.04, ZT + .28], [1, .25, 0], [[0, .20], [.18, .22], [.24, .20], [.24, .15]], 14).prof(CY, [3.12, 2.09, ZT + .28], [1, .25, 0], [[0, .16], [.05, .12], [.07, 0]], 16, 1, 2);
  },
  atas(B) { for (let i = 0; i < NT; i++) tapak(B, -LT / 2 + (i + .5) * JT, YT + RT, PI / 2); },
  bawah(B) { for (let i = 0; i < NT; i++) tapak(B, -LT / 2 + (i + .5) * JT, YT - RT, -PI / 2); },
  depan(B) { rodaRantai(B, LT / 2); for (let i = 0; i < MT; i++) { const a = PI / 2 - (i + .5) * PI / MT; tapak(B, LT / 2 + Math.cos(a) * RT, YT + Math.sin(a) * RT, a); } },
  belakang(B) { rodaRantai(B, -LT / 2); for (let i = 0; i < MT; i++) { const a = -PI / 2 - (i + .5) * PI / MT; tapak(B, -LT / 2 + Math.cos(a) * RT, YT + Math.sin(a) * RT, a); } },
  /** lambung: kaki candi dengan moncong bertaring */
  lambung(B) {
    const bk = (m, x0, x1, y0, w0, X0, X1, y1, w1, o) => baji(B, m, [[x0, y0, -w0], [x1, y0, -w0], [x1, y0, w0], [x0, y0, w0]], [[X0, y1, -w1], [X1, y1, -w1], [X1, y1, w1], [X0, y1, w1]], { b: .04, e: .08, ...o }), N = [.61, .79, 0];
    bk(GR, -2.85, 2.60, .46, 1.24, -3.20, 3.38, 1.22, 1.36); bk(AN, -3.20, 3.38, 1.20, 1.36, -3.05, 2.36, 2.00, 1.40, { ex: 50 }); bk(GD, -3.06, 2.50, 1.98, 2.66, -3.06, 2.46, 2.10, 2.66); bk(BT, -2.96, 2.36, 2.09, 2.54, -2.84, 2.18, 2.34, 2.42); bk(AN, -2.80, 2.14, 2.33, 2.34, -2.78, 2.10, 2.42, 2.28, { ex: 50 }); for (const [x, w] of [[1.98, 2.0], [-2.10, .34]]) kotak(B, GD, [x, 2.43, 0], [.07, .05, w * 2]);
    undak(B, [BT, GD, BT], [[2.46, 1.95, -1.02], [2.46, 1.95, 1.02], [3.28, 1.32, .92], [3.28, 1.32, -.92]], N, .11, 3, .20); B.prof(MS, [3.02, 1.90, 0], N, [[-.06, .26], [.06, .26], [.10, .20]], 8, 1, 0, PI / 8); kaca(B, [3.06, 1.94, 0], N, .19, 4);
    barisGigi(B, GD, [[3.26, 1.20, -1.18], [3.40, 1.20, 0], [3.26, 1.20, 1.18]], [.22, -1, 0], 9, .46, .115, 6); prisma(B, MS, [[3.52, 1.34, 0], [3.42, 1.34, 1.30], [3.34, 1.18, 1.30], [3.46, 1.18, 0], [3.34, 1.18, -1.30], [3.42, 1.34, -1.30]], X, .10); undak(B, [AN, BT, GD], [[-3.12, 1.92, -1.1], [-3.12, 1.92, 1.1], [-3.20, 1.22, 1.0], [-3.20, 1.22, -1.0]], [-1, .1, 0], .10, 3, .2);
    for (const s of [1, -1]) {
      tanduk(B, GD, cer(s, [[3.12, 1.42, 1.22], [3.66, 1.12, 1.42], [4.02, 1.24, 1.44], [4.14, 1.66, 1.36]]), .17, .03, 20, 9); B.prof(MS, [3.10, 1.43, s * 1.21], [.86, -.46, s * .28], [[0, .24], [.10, .24], [.13, .19]], 8, 1, 0, PI / 8);
      for (const x of [1.86, -2.56]) B.prof(BT, [x, 2.40, s * 2.10], Y, [[0, .22], [.12, .22], [.12, .16], [.22, .16], [.22, 0]], 8, 1, 0, PI / 8).prof(GD, [x, 2.62, s * 2.10], Y, [[0, .12], [.07, .14], [.14, .08], [.38, 0]], 8); for (let i = 0; i < 4; i++) kotak(B, HT, [-2.62 + i * .17, 2.43, s * .92], [.09, .05, 1.0]); B.cyl(NZ, [-2.86, 2.34, s * .62], [-3.34, 2.62, s * .66], .20, .27, 18).prof(AP, [-3.35, 2.624, s * .66], [-.86, .50, 0], [[0, .21], [.01, 0]], 16); for (const x of [-1.6, .2]) kotak(B, CY, [x, 2.21, s * 2.50], [.70, .06, .05], [s * .42, 0, 0], 2);
      B.cyl(AN, [1.05, 1.58, s * .72], [2.60, 1.62, s * .72], .44, .40, 8, .06);
    }
  },
  /** kubah: badan candi segi delapan bermuka Kala, dengan mahkota di puncaknya */
  kubah(B) {
    const t = (m, y, L) => B.prof(m, [TX, y, 0], Y, L, 8, 1, 0, PI / 8), lis = (y, R) => t(GD, y, [[0, R - .10], [.02, R], [.10, R], [.12, R - .10]]); B.cyl(GR, [TX, 2.36, 0], [TX, 2.54, 0], 1.34, 1.34, 32, .03); t(AN, 2.50, [[0, 0], [0, 1.50], [.10, 1.66], [.20, 1.66]]); t(BT, 2.68, [[0, 1.60], [.52, 1.56], [.56, 1.40]]); lis(3.18, 1.70); t(AN, 3.28, [[0, 1.42], [.30, 1.36], [.34, 1.2]]); lis(3.58, 1.44); t(BT, 3.68, [[0, 1.10], [.26, 1.04], [.28, 0]]); lis(3.90, 1.12); t(AN, 4.0, [[0, .92], [.14, .84], [.15, 0]]);
    { const i0 = B.p.length; mahkota(B); pindah(B, i0, new M4().makeTranslation(TX, 4.12, 0).multiply(new M4().makeScale(1.12, .94, 1.12)).multiply(new M4().makeTranslation(.06, -10.02, 0))); }
    baji(B, AN, [[.86, 2.54, -1.16], [1.16, 2.54, -1.06], [1.16, 2.54, 1.06], [.86, 2.54, 1.16]], [[.80, 3.84, -.98], [1.06, 3.84, -.90], [1.06, 3.84, .90], [.80, 3.84, .98]], { b: .05, e: .10 }); { const i0 = B.p.length; kala(B); pindah(B, i0, new M4().makeTranslation(1.10, 3.16, 0).multiply(new M4().makeScale(.90, .84, .90)).multiply(new M4().makeTranslation(-.90, -7.95, 0))); }
    undak(B, [AN, GD, BT], [[TX - 1.50, 3.10, -.58], [TX - 1.50, 3.10, .58], [TX - 1.52, 2.62, .56], [TX - 1.52, 2.62, -.56]], [-1, 0, 0], .16, 3, .16);
    for (const s of [1, -1]) { B.cyl(AN, [TX + .20, 2.98, s * 1.30], [TX + .20, 2.98, s * 1.72], .36, .30, 18, .04).cyl(AN, [TX - .55, 3.72, s * .80], [TX - .55, 3.72, s * 1.10], .34, .30, 18, .04); kotak(B, BT, [TX + .42, 4.10, s * .66], [.62, .24, .40]); kotak(B, GD, [TX + .42, 4.23, s * .66], [.70, .06, .46]); undak(B, [BT, GD, BT], cer(s, [[TX - .95, 3.10, 1.42], [TX - .28, 3.10, 1.58], [TX - .28, 2.70, 1.64], [TX - .95, 2.70, 1.46]]), [-.3, 0, s], .09, 3, .2); for (let i = 0; i < 3; i++) B.cyl(NZ, [TX - .62 - i * .20, 3.30, s * (1.30 - i * .10)], [TX - .50 - i * .20, 3.62, s * (1.56 - i * .10)], .085, .085, 12); }
  },
  larasLengan(B) { laras(B, 0, 2.50, .24); }, larasPundak(B) { laras(B, 0, 1.30, .20); },
};
/** poros laras di badan tank: lengan, punggung, dan pundak di kubah, pinggang di lambung. [x, y, z, ukuran] */
const PL = { lengan: [TX + .20, 2.98, 1.92, .92], punggung: [TX - .55, 3.72, 1.38, .84], pundak: [TX + .42, 4.42, .66, .92], pinggang: [1.20, 1.60, .72, .78] };
export const SKALA = 1.72;
const v1 = new V3(), v2 = new V3(), ZZ = new V3(0, 0, 1), MT1 = new M4();
export class Nawasena extends Ubah {
  constructor(bots, scene) {
    super(scene, { type: 'nawasena', wujud: 'tank', P: PALET, mat: MAT, alat: { dark: GR, bolt: BJ, rod: BJ, frame: GR, edge: MS }, skala: SKALA, sets: SET_NAWASENA, kitOf: KIT, ease: (x) => 1 - (1 - x) ** 3, J, T: 1.5, geser: .34, hc: 0, mz: [1.44, 7.44, 0], luncur: [36, 46], isi: {},
      lipatan: { p: [-.3, -.35, 0], z: 0, s: [.30, .30, .30], r: { pelvis: [0, 0, 0], torso: [0, 0, -1.1], neck: [0, 0, .5], armL: [0, 0, -.6], armR: [0, 0, -.6], foreL: [0, 0, 1.4], foreR: [0, 0, 1.4], thighL: [0, 0, 1.35], thighR: [0, 0, 1.35], shinL: [0, 0, -2.4], shinR: [0, 0, -2.4], footL: [0, 0, .4], footR: [0, 0, .4] } } }); this.bk = 0; this.mkM = new M4(); Object.assign(this.att, { tu: 0, el: 0, rl: 0, rr: 0, lob: 0 }); this.make(); this.repaint();
  }
  repaint() { const k = this.mat.u.uK.value, e = this.mat.u.uE.value, p = this.pal; k[BT].set(p[0]); k[AN].set(p[1]); k[GD].set(p[2]); for (const i of [CY, LN]) { e[i].set(p[3]); k[i].set(p[3]).lerp(new THREE.Color('#fff'), i === LN ? .55 : .72); } this.mat.u.uPal.value[5].set(p[3]); }
  make() {
    this.rangkaBadan(P0); const N = this.n, pas = (nama, p, at, dari, part, f, s = 1) => { const g = this.node(p, [at[0], at[1], at[2] * s], dari, nama); if (f) this.mesh(g, part, f, O, s); return g; }, mulut = (g, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); g.add(o); return o; };
    this.rok = [-1, 1].map((s) => ({ s, d: pas('rokDepan', N.pelvis, [.70, 5.56, .62], J.pelvis, 'rok', Q0.rokDepan, s), b: pas('rokBelakang', N.pelvis, [-.72, 5.52, .52], J.pelvis, 'rok', Q0.rokBelakang, s) }));
    this.pg = [-1, 1].map((s) => N['poros1' + (s < 0 ? 'L' : 'R')] = pas('punggung' + s, N.torso, PP, J.torso, 'punggung', null, s)); this.pi = [-1, 1].map((s) => N['poros2' + (s < 0 ? 'L' : 'R')] = pas('pinggang' + s, N.pelvis, PG, J.pelvis, 'pinggang', null, s));
    // delapan laras lepas: digambar dari porosnya, lalu dipasang ke tulang robot atau ke badan tank
    const E = J.el, W = J.wr, lepas = (n, part, f, b, p, q, menara, t) => this.pasang(n, part, f, O, b, p, q, { t, a: 1.1 }).map((k) => { const [x, y, z, u] = PL[n]; k.c.set(x, y, z * k.s); k.u = u; k.menara = menara; k.laras = 1; k.hen = 0; k.v.compose(k.c, k.q0 = new Q4(), new V3(u, u, u)); return k; }), putar = new Q4().setFromAxisAngle(A(Z), -PI / 2);
    this.lr = { lengan: lepas('lengan', 'lengan', T0.larasLengan, 'fore', [.05, lerp(E[1], W[1], .10), lerp(E[2], W[2], .2) + .80], putar, 1, .10), punggung: lepas('punggung', 'punggung', Q0.punggung, 'poros1', PP, null, 1, .02), pinggang: lepas('pinggang', 'pinggang', Q0.pinggang, 'poros2', PG, null, 0, .06), pundak: lepas('pundak', 'bahu', T0.larasPundak, 'pad', [1.06, 8.30, 2.38], null, 1, .16) };
    // badan tank: tersimpan kecil di dalam panggul, dada, dan betis, lalu membesar saat berubah
    const lb = this.keping('lambung', 'lambung', T0.lambung, [0, 1.4, 0], 'pelvis', [0, 5.4, 0], null, { k: .24, t: 0, a: .2 }), kb = this.keping('kubah', 'kubah', T0.kubah, [TX, 2.5, 0], 'torso', [0, 7.4, 0], null, { k: .28, t: .20, a: .6 }), rt = this.pasang('rantai', 'rantai', T0.rantai, [0, YT, ZT], 'shin', [.02, 1.95, 1.04], new Q4().setFromAxisAngle(A(Z), PI / 2), { k: .24, t: .08, a: .8, roda: 1 }); kb.menara = 1; this.dalam = [lb, kb, ...rt];
    for (const k of rt) k.jalan = [[T0.atas, 0], [T0.bawah, 0], [T0.depan, LT / 2], [T0.belakang, -LT / 2]].map(([f, x]) => { const g = new THREE.Group(); g.position.set(x, 0, 0); k.g.add(g); this.mesh(g, 'rantai', f, [x, YT, ZT * k.s], k.s); return g; });
    this.mulutK = mulut(kb.g, 1.62, .24, 0);
    // urutan sembilan moncong: mulut Kala, lengan kiri dan kanan, punggung, pinggang, pundak
    this.lepasan = [...this.lr.lengan, ...this.lr.punggung, ...this.lr.pinggang, ...this.lr.pundak]; this.moncong = [this.mz, ...this.lr.lengan.map((k) => mulut(k.g, 2.6, 0, 0)), ...this.lr.punggung.map((k) => mulut(k.g, 5.7, .10, 0)), ...this.lr.pinggang.map((k) => mulut(k.g, 4.4, 0, 0)), ...this.lr.pundak.map((k) => mulut(k.g, 1.4, 0, 0))];
    this.api = [[N.torso, [-1.31, 6.39, .60], [-.66, -.75, 0], 1.7], [null, [-.94, 1.76, 1.0], [-.71, -.70, 0], 1.0]].flatMap(([p, at, d, k]) => [-1, 1].map((s, i) => { const m = semburan('#FFF1CC', '#FF8A2C'), n = p || this.legs[i].l, dari = p ? J.torso : [J.kn[0], J.kn[1], J.kn[2] * s]; m.position.set(at[0] - dari[0], at[1] - dari[1], at[2] * s - dari[2]); m.quaternion.setFromUnitVectors(new V3(-1, 0, 0), A(d).normalize()); m.k = k; n.add(m); return m; }));
  }
  kit(set) {
    if (this.kits[set]) return this.kits[set]; const K = this.kits[set] = []; if (set === 'gapura') this.arms.forEach((R) => { const g = this.node(R.l, [-.10, 5.78, 3.92 * R.s], [J.el[0], J.el[1], J.el[2] * R.s], 'gapura'); g.visible = false; this.mesh(g, 'gapura', KITS.gapura, O, R.s, this.matK); K.push({ part: 'gapura', g, s: R.s, sock: 'gapura', dir: new V3(0, 0, R.s) }); }); return K;
  }
  /** letak moncong ke-i (0..8) dalam koordinat dunia */
  laras(i) { return (i % 9 || this.kk < .5 ? this.moncong[i % 9] : this.mulutK).getWorldPosition(new V3()); }
  /** hentakan mundur laras ke-i (1..8) sesudah menembak dalam wujud tank */
  hentak(i, k = 1) { const q = this.lepasan[i - 1]; if (q) q.hen = Math.max(q.hen, k); }
  /** kubah berputar sendiri di atas lambung */
  sikap(a) { super.sikap(a); this.mkM.copy(this.mk).multiply(MT1.makeTranslation(TX, 0, 0)).multiply(MT1.makeRotationY(a.tu || 0)).multiply(MT1.makeTranslation(-TX, 0, 0)); }
  /** bidikan kubah, rantai, dan hentakan laras. s.rl dan s.rr laju rantai kiri dan kanan (m/dtk) */
  tank(dt, s) {
    const at = this.att, on = this.kk > 0; for (const k of this.dalam) k.g.visible = on; if (!on) { at.tu = at.el = 0; for (const k of this.lepasan) k.hen = 0; return; }
    const mau = this.kT ? s.look?.yaw || 0 : 0, d = Math.atan2(Math.sin(mau - at.tu), Math.cos(mau - at.tu)); at.tu += clamp(d * 7, -2.6, 2.6) * dt; at.el = damp(at.el, at.lob > 0 ? .86 : clamp(.10 - (s.look?.pitch || 0) * .9, -.09, .62), at.lob > 0 ? 5 : 8, dt);
    for (const k of this.lepasan) { k.hen = damp(k.hen, 0, 7, dt); const e = k.menara ? at.el : clamp(at.el, -.02, at.lob > 0 ? .7 : .14), h = k.hen * .75; k.v.compose(v1.set(k.c.x - Math.cos(e) * h, k.c.y - Math.sin(e) * h, k.c.z), k.q0.setFromAxisAngle(ZZ, e), v2.set(k.u, k.u, k.u)); }
    at.rl += (s.rl ?? s.v) * dt / SKALA; at.rr += (s.rr ?? s.v) * dt / SKALA; for (const k of this.dalam) if (k.jalan) { const j = k.s < 0 ? at.rl : at.rr, m = ((j % JT) + JT) % JT, [a, b, c, e] = k.jalan; a.position.x = m; b.position.x = -m; c.rotation.z = e.rotation.z = -m / RT; }
  }
  pose(dt, s) {
    super.pose(dt, s); const a = this.act, k = a ? a.t / a.dur : 0; if (!a || this.kk > 0) return;
    // sembilan laras: kuda-kuda rendah, kedua lengan lurus ke depan, badan menahan hentakan
    if (a.name === 'salvo') { const w = sstep(0, .16, k) * (1 - sstep(.90, 1, k)), g = Math.sin(this.t * 46) * .012 * sstep(.2, .24, k) * (1 - sstep(.84, .88, k)), N = this.n, dk = this.look.y; N.pelvis.position.y -= .55 * w; N.pelvis.position.x += -.10 * w + g; N.torso.rotation.z += .05 * w + g; for (const R of this.arms) { R.u.rotation.x = lerp(R.u.rotation.x, -R.s * .10, w); R.u.rotation.y = lerp(R.u.rotation.y, 0, w); R.u.rotation.z = lerp(R.u.rotation.z, 1.50 - dk * .8, w); R.l.rotation.z = lerp(R.l.rotation.z, .05, w); R.f1.rotation.x = R.f2.rotation.x = lerp(R.f1.rotation.x, R.s * 1.5, w); } }
  }
  gerak(dt, s) {
    this.tank(dt, s); if (this.kk >= 1) { for (const m of this.api) m.visible = false; this.mat.u.uLamp.value = damp(this.mat.u.uLamp.value, s.ab || 0, 9, dt); return; }
    const a = this.act, k = a ? a.t / a.dur : 0, N = this.n, W = this.w, ex = this.exT, salvo = a?.name === 'salvo', laser = a?.name === 'laser', b = salvo ? sstep(0, .15, k) * (1 - sstep(.92, 1, k)) : this.view === 'punggung' || this.view === 'pinggang' ? 1 : 0; this.bk = damp(this.bk, b, salvo ? 16 : 6, dt);
    const dk = -this.look.y * .95 * this.bk, ay = (this.still ? 0 : Math.sin(this.t * 1.1) * .012) + W.mv * (1 - W.fly) * Math.sin(this.ph * 4 * PI) * .02, hen = salvo ? Math.abs(Math.sin(this.t * 40)) * .10 * sstep(.2, .24, k) * (1 - sstep(.84, .88, k)) : 0;
    this.pg.forEach((g, i) => { const z = i ? 1 : -1; g.rotation.z = lerp(1.88 + ay, dk - N.torso.rotation.z * this.bk, this.bk); g.position.copy(g.home).add(v1.set(-1.1 * ex - hen, .8 * ex, .4 * z * ex)); }); this.pi.forEach((g, i) => { const z = i ? 1 : -1; g.rotation.z = lerp(-2.30 - ay - .25 * W.fly, dk, this.bk); g.rotation.y = -z * .03 * this.bk; g.position.copy(g.home).add(v1.set(-hen, 0, 1.2 * z * ex)); });
    this.rok.forEach((r, i) => { const h = clamp(this.legs[i].u.rotation.z - N.pelvis.rotation.z, -1.2, 1.6); r.r1 = damp(r.r1 || 0, Math.max(.04, h * .9 + .04), 18, dt); r.r2 = damp(r.r2 || 0, Math.min(-.06, h * .5 - .05), 14, dt); r.d.rotation.z = r.r1; r.b.rotation.z = r.r2; for (const [n, d] of [['d', 1], ['b', -1]]) r[n].position.copy(r[n].home).add(v1.set(d * ex, 0, .3 * ex * r.s)); });
    this.mat.u.uLamp.value = damp(this.mat.u.uLamp.value, salvo ? sstep(.05, .2, k) : laser ? 1 : a?.name === 'tembak' ? .5 : clamp(this.jet, 0, 1) * .4, 9, dt); const j = this.jet; for (const m of this.api) { m.visible = j > .04 && !this.view; const L = m.k * (.2 + 2.0 * j); m.material.uniforms.a.value = clamp(j * 1.2, 0, 1.15); m.scale.set(L, .28 * m.k, .28 * m.k); }
  }
}
