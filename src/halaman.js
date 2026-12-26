// Halaman stadion saat konser: gapura, lapak suvenir dan jajanan, pagar antrean di gerbang, spanduk di dinding luar, dan letak orang yang antre, mengobrol, berswafoto, serta berjalan keliling.
// Koordinat relatif ke titik tengah lapangan. Letak lapaknya ada di LAPAK (worker.js) supaya pohon tidak ditanam di situ. Tulisan lapak hanya kata umum.
import * as THREE from 'three';
import { U, std } from './shared.js';
import { LAPAK } from './worker.js';
import { kit, G, C } from './kawasan.js';
import { S } from './worker.js';
import { GBK, GERBANG, rangka } from './stadion.js';
import { bungur, wungu } from './layar.js';
import { rupaAcak } from './ramai.js';

const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, hypot, abs, min, max, floor, atan2 } = Math;
/** satuan lapak: [tulisan, gerobak (1) atau tenda (0), warna atap, isi meja] */
const JUAL = { kaos: ['KAOS', 0, C.ungu, 'baju'], tongkat: ['TONGKAT CAHAYA', 0, C.putih, 'lampu'], poster: ['POSTER', 0, C.ungu, 'poster'], topi: ['TOPI', 0, C.putih, 'topi'], tiket: ['TIKET', 0, C.ungu, 'loket'], air: ['AIR MINUM', 0, C.putih, 'botol'], kopi: ['KOPI', 1, C.cokelat, 'gelas'], es: ['ES TEH', 1, C.hijau, 'gelas'], bakso: ['BAKSO', 1, C.biru, 'panci'], sate: ['SATE', 1, C.merah, 'bara'], nasi: ['NASI GORENG', 1, C.jingga, 'panci'], kelapa: ['ES KELAPA', 1, C.hijau, 'kelapa'], martabak: ['MARTABAK', 1, C.kuning, 'panci'] };
const LEBAR = 3.3, kot4 = (w, d) => [[w, d], [-w, d], [-w, -d], [w, -d]];
/** titik lokal lapak (x ke kiri muka, z ke depan) ke koordinat lapangan */
const ke = (L, x, z) => { const c = cos(L[3]), s = sin(L[3]); return [L[1] + x * c + z * s, L[2] - x * s + z * c]; };

/** bentuk satu gugus lapak; j = nomor di LAPAK */
export const lapak = (j) => (B, t, d) => {
  const L = LAPAK[j], k = kit(B, t, d, -L[3]), isi = L[5], CAT = G.CAT;
  if (isi[0] === 'gapura') {
    for (const s of [-1, 1]) { if (d) rangka(k, [s * 6.6, 0, 0], [s * 6.6, 7.6, 0], .7, 1.2); else k.kotak(s * 6.6, 0, 0, .7, 7.6, .7, CAT, C.arang); k.kotak(s * 6.6, 0, 0, 1.9, .55, 1.9, CAT, C.hitam); k.kotak(s * 6.6, .55, 0, 1.5, .08, 1.5, G.NEON, C.ungu); }
    k.kotak(0, 4.35, 0, 12.3, 3.05, .5, CAT, C.hitam); if (d) rangka(k, [-6.6, 7.7, 0], [6.6, 7.7, 0], .55, 1.1); for (const y of [4.2, 7.42]) k.kotak(0, y, 0, 12.4, .07, .56, G.NEON, C.ungu); return;
  }
  if (isi[0] === 'antre') { // pagar besi rendah: lima jalur masuk
    const n = d ? 2 : 1; for (let i = 0; i <= 5; i++) for (let m = 0; m < n; m++) { const x = (i - 2.5) * 1.5, l = 5 / n, z = -2.5 + l * (m + .5); if (!d) { k.kotak(x, .1, z, .05, 1, l, CAT, C.abu); continue; } for (const y of [.18, 1.04]) k.pipa([x, y, z - l / 2 + .06], [x, y, z + l / 2 - .06], .024, .024, CAT, C.abu, 4); for (let q = 0; q < 8; q++) { const e = z - l / 2 + .06 + (l - .12) * q / 7, tb = q % 7 ? .010 : .024; k.pipa([x, q % 7 ? .18 : 0, e], [x, 1.04, e], tb, tb, CAT, C.abu, q % 7 ? 3 : 4); } }
    for (const s of [-1, 1]) { k.kotak(s * 4.6, 0, -2.2, .7, 1.05, .5, CAT, C.hitam); k.kotak(s * 4.6, 1.05, -2.2, .3, .24, .04, G.NEON, C.ungu); } return;
  }
  isi.forEach((nm, i) => {
    const [, gr, warna, barang] = JUAL[nm], q = k.sub(...(() => { const x = (i - (isi.length - 1) / 2) * LEBAR; return [x, 0]; })()), h = (a) => ((a * 7919 + i * 31 + j * 17) % 13) / 13;
    if (!gr) { // tenda berbahan kain, meja di depan, barang digantung di belakang
      for (const x of [-1.46, 1.46]) for (const z of [-1.46, 1.46]) q.kotak(x, 0, z, .055, 2.32, .055, CAT, C.abu); q.loft([{ y: 2.28, p: kot4(1.6, 1.6) }, { y: 2.62, p: kot4(1.18, 1.18) }, { y: 3.34, p: kot4(.05, .05) }], CAT, warna); q.loft([{ y: 2.27, p: kot4(1.58, 1.58) }, { y: 3.28, p: kot4(.03, .03) }].reverse(), CAT, warna); q.dinding(kot4(1.61, 1.61), 2.06, 2.29, CAT, warna === C.putih ? C.ungu : C.putih);
      q.kotak(0, 0, -1.44, 2.9, 2.1, .03, CAT, C.arang); q.kotak(0, .02, 1.08, 2.8, .90, .66, CAT, C.ungu); q.kotak(0, .92, 1.08, 2.9, .05, .74, CAT, C.putih); if (!d) return; q.kotak(0, 2.18, .2, 1.9, .05, .09, G.NEON, C.putih);
      if (barang === 'baju') for (let m = 0; m < 6; m++) { const w = [C.ungu, C.putih, C.hitam, C.merahMuda][(m + i) % 4], x = -1.15 + m * .46; q.kotak(x, 1.22, -1.38, .30, .58, .04, CAT, w); q.kotak(x, 1.60, -1.38, .43, .17, .035, CAT, w); if (m < 5) q.kotak(-1 + m * .5, .97, 1.08, .34, .06 + .07 * h(m), .26, CAT, [C.putih, C.ungu, C.hitam][m % 3]); }
      else if (barang === 'lampu') for (let m = 0; m < 18; m++) { const x = -1.2 + (m % 9) * .3, z = m < 9 ? .98 : 1.20; q.kotak(x, .97, z, .026, .20, .026, CAT, C.hitam); q.bola(x, 1.215, z, .052, G.NEON, m % 4 ? C.ungu : C.merahMuda, .052, 6, 3); }
      else if (barang === 'poster') { for (let m = 0; m < 4; m++) { q.kotak(-1.05 + m * .7, 1.05, -1.41, .58, .84, .02, CAT, m % 2 ? C.ungu : C.merahMuda); q.kotak(-1.05 + m * .7, 1.32, -1.395, .30, .30, .02, CAT, C.putih); } for (let m = 0; m < 9; m++) q.pipa([-1.1 + m * .24, .97, .95], [-1.06 + m * .24, 1.02 + .3 * h(m), 1.12], .035, .035, CAT, m % 2 ? C.putih : C.ungu, 5); }
      else if (barang === 'topi') for (let m = 0; m < 14; m++) { const x = -1.2 + (m % 7) * .4, w = [C.ungu, C.hitam, C.putih][m % 3]; if (m < 7) { q.bola(x, .99, 1.1, .11, CAT, w, .10, 7, 4); q.kotak(x, .975, 1.24, .15, .02, .12, CAT, w); } else { q.bola(x, 1.55, -1.33, .11, CAT, w, .10, 7, 4); q.kotak(x, 1.53, -1.20, .15, .02, .12, CAT, w); } }
      else if (barang === 'loket') { for (const x of [-.7, .7]) { q.kotak(x, .97, 1.0, .38, .27, .03, CAT, C.hitam); q.kotak(x, 1.0, .98, .33, .21, .02, G.NEON, C.langit); } q.kotak(0, .97, 1.2, .5, .12, .3, CAT, C.putih); }
      else for (let m = 0; m < 24; m++) q.pipa([-1.2 + (m % 12) * .218, .97, m < 12 ? 1.0 : 1.2], [-1.2 + (m % 12) * .218, 1.19, m < 12 ? 1.0 : 1.2], .032, .026, CAT, m % 5 ? C.langit : C.biru, 5);
      return;
    }
    // gerobak beratap dengan etalase, roda, dan payung
    q.kotak(0, .42, .55, 2.0, .52, .84, CAT, warna); q.kotak(0, .94, .55, 2.1, .05, .94, CAT, C.putih); for (const x of [-.98, .98]) for (const z of [.17, .93]) q.kotak(x, .97, z, .04, 1.08, .04, CAT, C.abu); q.kotak(0, 2.05, .55, 2.35, .06, 1.25, CAT, warna); q.kotak(0, 1.98, 1.12, 2.3, .20, .03, CAT, C.putih);
    if (!d) return; for (const x of [-.72, .72]) for (const z of [.10, .96]) q.pipa([x, .33, z - .03], [x, .33, z + .03], .33, .33, CAT, C.arang, 12); q.kotak(0, 1.5, .80, 1.9, .03, .22, CAT, C.abu); q.kotak(0, 1.98, .5, 1.1, .035, .06, G.NEON, C.krem);
    if (barang === 'panci') { q.pipa([-.45, .97, .5], [-.45, 1.28, .5], .27, .27, CAT, C.abu, 10); q.pipa([.42, .97, .5], [.42, 1.12, .5], .24, .32, CAT, C.hitam, 10); } else if (barang === 'bara') { q.kotak(-.1, .97, .62, 1.3, .16, .26, CAT, C.hitam); q.kotak(-.1, 1.10, .62, 1.2, .035, .18, G.NEON, C.jingga); for (let m = 0; m < 12; m++) q.kotak(-.65 + m * .1, 1.15, .62, .035, .03, .34, CAT, C.cokelat); } else if (barang === 'kelapa') for (let m = 0; m < 9; m++) q.bola(-.8 + m % 5 * .38, 1.08 + (m > 4 ? .19 : 0), .45 + (m > 4 ? .07 : 0), .14, CAT, C.hijauTua, .15, 7, 4); else for (let m = 0; m < 16; m++) q.pipa([-.8 + m % 8 * .22, .97, m < 8 ? .45 : .68], [-.8 + m % 8 * .22, 1.09, m < 8 ? .45 : .68], .034, .045, CAT, nm === 'kopi' ? C.putih : C.jingga, 6);
    const P = Array.from({ length: 10 }, (_, m) => [cos(m / 10 * TAU), sin(m / 10 * TAU)]), sk = (r, x = 1.5) => P.map(([a, b]) => [a * r + x, b * r + 1.6]); if (i % 2 === 0) { q.pipa([1.5, 0, 1.6], [1.5, 2.75, 1.6], .025, .025, CAT, C.abu, 5); q.loft([{ y: 2.28, p: sk(1.35) }, { y: 2.78, p: sk(.04) }], CAT, warna); q.loft([{ y: 2.75, p: sk(.03) }, { y: 2.27, p: sk(1.33) }], CAT, C.putih); }
  });
};
/** menara kota untuk tiap gugus, didaftarkan di landmarks.js; bisa roboh seperti bangunan lain */
export const lapakKota = () => LAPAK.map((L, j) => { const w = L[4] / 2 + .3, e = L[5][0] === 'gapura' ? 1 : L[5][0] === 'antre' ? 2.7 : 2, c = cos(L[3]), s = sin(L[3]); return { cx: GBK.x + L[1], cz: GBK.z + L[2], p: [[w, e], [-w, e], [-w, -e], [w, -e]].map(([x, z]) => [x * c + z * s, -x * s + z * c]), H: L[5][0] === 'gapura' ? 8 : 3.4, b: 0, s: S.CIVIC, name: L[0], build: lapak(j), hp: L[5][0] === 'gapura' ? 90 : 40 }; });

// ---------- spanduk dan papan nama ----------
const TULIS = Object.values(JUAL).map((e) => e[0]);
/** lembar 1024 x 1024: papan besar (atas), umbul-umbul tegak (kiri), tulisan lapak (kanan, 2 x 8) */
function lembar() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = g.strokeStyle = '#fff'; const kc = document.createElement('canvas').getContext('2d'), lambang = (x, y, r) => { const b = document.createElement('canvas'); b.width = b.height = 256; const e = b.getContext('2d'); e.fillStyle = '#fff'; bungur(e, 128, 128, 122); g.drawImage(b, x - r, y - r, r * 2, r * 2); }, T = (s, x, y, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h}px "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif`; g.fillText(s, x, y, w); };
  const w = wungu(kc, 0, 0, 120); wungu(g, 560 - w / 2, 142, 120); T('MALAM LEMBAYUNG', 560, 202, 720, 62); lambang(108, 128, 92); lambang(960, 128, 46);
  lambang(128, 372, 92); { const W = ['W', 'U', 'N', 'G', 'U']; W.forEach((s, i) => T(s, 128, 540 + i * 100, 200, 104)); }
  TULIS.forEach((s, i) => T(s, 256 + 192 + (i % 2) * 384, 256 + 48 + (i >> 1) * 96, 350, s.length > 9 ? 52 : 66));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; return t;
}
const KT = { papan: [0, 0, 1, .25], umbul: [0, .25, .25, .75] }, kotakTulis = (s) => { const i = TULIS.indexOf(s); return [.25 + (i % 2) * .375, .25 + (i >> 1) * .09375, .375, .09375]; };
/** semua spanduk dalam satu gambar; bagian yang lapaknya sudah roboh disembunyikan */
export class Spanduk {
  constructor(env) {
    const P = [], N = [], Q = [], A = [], W = [], I = [], kain = (x, y, z, w, h, yaw, [u, v, uw, vh], [r, g, b], no, goyang = 0, sg = 1) => { const n = P.length / 3, c = cos(yaw), s = sin(yaw); for (let i = 0; i <= sg; i++) for (const e of [0, 1]) { const f = i / sg, X = (e - .5) * w; P.push(GBK.x + x + X * c, y + h * (1 - f), GBK.z + z - X * s); N.push(s, 0, c); Q.push(u + uw * e, 1 - v - vh * f); A.push(no, goyang * f, f, 0); W.push(r, g, b); } for (let i = 0; i < sg; i++) { const a = n + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }, U1 = [.16, .030, .42], U2 = [.05, .012, .16];
    LAPAK.forEach((L, j) => { const isi = L[5]; if (isi[0] === 'antre') return; if (isi[0] === 'gapura') { for (const s of [1, -1]) { const [x, z] = ke(L, 0, s * .27); kain(x, 4.45, z, 11.4, 2.85, L[3] + (s < 0 ? PI : 0), KT.papan, U1, j); } return; } isi.forEach((nm, i) => { const [tl, gr] = JUAL[nm], lx = (i - (isi.length - 1) / 2) * LEBAR, [x, z] = ke(L, lx, gr ? 1.145 : 1.63), h = gr ? .22 : .36; kain(x, gr ? 1.97 : 2.02, z, h * 4 * (gr ? 1.5 : 1.4), h, L[3], kotakTulis(tl), gr ? [.55, .50, .42] : U2, j); }); });
    const NK = 72; for (let i = 0; i < NK; i += 3) { const a = i / NK * TAU, x = cos(a) * 125.6, z = sin(a) * 146.6, yaw = atan2(cos(a) / 126, sin(a) / 147); if (abs(cos(a)) < .1 && sin(a) < 0) continue; kain(x, 9.2, z, 3.5, 13.4, yaw, KT.umbul, i % 2 ? U1 : [.30, .035, .24], LAPAK.length, .55, 7); } // umbul-umbul di antara tiang luar
    kain(0, 8.6, -147.9, 19, 4.75, PI, KT.papan, U1, LAPAK.length); for (const s of [-1, 1]) kain(s * 13.4, 8.6, -146.9, 4.3, 16.1, PI, KT.umbul, U1, LAPAK.length, .4, 7);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('aD', new THREE.Float32BufferAttribute(W, 3)); g.setIndex(I); g.computeBoundingSphere();
    this.u = { uTl: { value: lembar() }, uAda: { value: new Float32Array(LAPAK.length + 1).fill(1) } };
    this.m = new THREE.Mesh(g, std({ side: 2, roughness: .86 }, { key: 'spanduk', vp: `attribute vec4 aS;attribute vec3 aD;varying vec2 vQ;varying vec4 vD;uniform float uAda[${LAPAK.length + 1}];`, vt: 'vQ=uv;vD=vec4(aD,aS.z);{float w=aS.y;transformed+=normal*w*(.5+.6*sin(uTime*1.7+position.x*.31+position.z*.27+aS.z*2.4)+.25*sin(uTime*3.1+position.x*.9));if(uAda[int(aS.x+.5)]<.5)transformed=vec3(position.x,-60.,position.z);}', fp: 'varying vec2 vQ;varying vec4 vD;uniform sampler2D uTl;', fc: 'float hT=texture2D(uTl,vQ).r;diffuseColor.rgb=mix(vD.rgb*(1.25-.5*vD.w),vD.r>.5?vec3(.05,.02,.10):vec3(.86,.80,.92),hT);', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(uNight*.62*nyala(vWPos));' }, this.u)); this.m.receiveShadow = true; env.scene.add(this.m);
  }
  /** kota: dipakai untuk mengetahui lapak mana yang masih berdiri */
  update(city) { const a = this.u.uAda.value; this.t ||= [...LAPAK.map((L, j) => city.tw.find((t) => t.name === L[0] && abs(t.cx - GBK.x - L[1]) < .1 && abs(t.cz - GBK.z - L[2]) < .1)), city.tw.find((t) => t.name === 'Stadion Utama GBK')]; this.t.forEach((t, j) => { a[j] = t && !t.dead && (t.hp ?? 1) > (t.max ?? 1) * .3 ? 1 : 0; }); }
}

// ---------- letak orang ----------
/** susun orang di halaman sedikit demi sedikit. bebas(x, z, r) = tidak ada pohon, bangunan, atau air; pasang(larik, sifat) dipanggil per gugus */
export function* kerumunan(r, isi, bebas, pasang) {
  const S6 = Array.from({ length: 8 }, () => []), taruh = (x, z, h, g, p = 0) => S6[floor(((atan2(z / 147, x / 126) / TAU + 1.0625) % 1) * 8)].push([x + GBK.x, 0, z + GBK.z, h, rupaAcak(r()), g, r(), p]), pilih = (L, x, z) => { const [a, b] = ke(L, x, z); return [a, b, L[3]]; };
  for (const L of LAPAK) { yield; // penjual, pembeli, dan antrean gerbang
    const n = L[5].length; if (L[5][0] === 'gapura') { for (let i = 0; i < 9 * isi; i++) { const [x, z] = pilih(L, (r() - .5) * 9, 2.2 + r() * 2.4); if (bebas(x, z, .4)) taruh(x, z, L[3] + PI + (r() - .5) * .8, r() < .5 ? 3 : 4, 2 * (r() < .5)); } continue; }
    if (L[5][0] === 'antre') { for (let i = 0; i < 5; i++) for (let m = 0; m < 12; m++) { if (m === 0) yield; if (r() > isi * .9) continue; const [x, z, h] = pilih(L, (i - 2) * 1.5 + (r() - .5) * .3, -2.1 + m * .62 + (r() - .5) * .2); if (m > 7 && !bebas(x, z, .35)) continue; taruh(x, z, h + PI + (r() - .5) * .5, 4); } for (const s of [-1, 1]) { const [x, z, h] = pilih(L, s * 4.6, -2.9); taruh(x, z, h, 4); } continue; }
    for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * LEBAR, gr = JUAL[L[5][i]][1]; { const [x, z, h] = pilih(L, X + (r() - .5) * .6, gr ? -.35 : -.2); taruh(x, z, h + (r() - .5) * .4, 4); } const m = floor((3 + r() * 4) * (.4 + .6 * isi)); let bx = X + (r() - .5) * .8; for (let q = 0; q < m; q++) { bx += (r() - .5) * .22; const [x, z, h] = pilih(L, bx, (gr ? 1.9 : 2.25) + q * .66); if (!bebas(x, z, .3)) break; taruh(x, z, h + PI + (r() - .5) * .35, 4); } }
  } yield;
  let n = floor(540 * isi), coba = 0; while (n > 0 && coba++ < 4200) { // rombongan yang mengobrol, berfoto, dan bernyanyi bersama; paling ramai di utara
    if (coba % 16 === 0) yield; const a = r() < .52 ? -PI / 2 + (r() + r() - 1) * 1.0 : r() * TAU, R = 1.075 + .135 * r(), x = cos(a) * 126 * R, z = sin(a) * 147 * R; if (!bebas(x, z, 1.1) || GERBANG.some((g) => { const dx = x - g.x, dz = z - g.z; return dx * g.nx + dz * g.nz > 0 && abs(dz * g.nx - dx * g.nz) < 2.4; })) continue; n--;
    const j = r(), m = 2 + floor(r() * r() * 5), pusat = atan2(-x, -z), h0 = r() * TAU; if (j < .62) for (let i = 0; i < m; i++) { const q = h0 + i / m * TAU + (r() - .5) * .3, d = .36 + m * .085; taruh(x + sin(q) * d, z + cos(q) * d, q + PI + (r() - .5) * .5, 4); }
    else if (j < .84) for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * .52, s = sin(pusat), c = cos(pusat); taruh(x + c * u, z - s * u, pusat + (j < .74 ? PI : 0) + (r() - .5) * .25, i === (m >> 1) || r() < .25 ? 3 : 4, i === (m >> 1) ? 2 : 0); } // berfoto dengan latar stadion, atau merekam stadionnya
    else for (let i = 0; i < m + 3; i++) { const q = h0 + i * 2.4, d = .42 * Math.sqrt(i + .3) * 1.25; taruh(x + sin(q) * d, z + cos(q) * d, pusat + (r() - .5) * .9, r() < .55 ? 0 : 2, 1); }
  } yield;
  for (const L of S6) if (L.length) { for (let i = L.length - 1; i > 0; i--) { const q = floor(r() * (i + 1)); [L[i], L[q]] = [L[q], L[i]]; } pasang(L, { halaman: 1 }); yield; }
  const J = [], jl = (n, a, b) => { for (let i = 0; i < n; i++) J.push([r() * TAU, 0, a + (b - a) * r(), 0, rupaAcak(r()), 5, r(), 0]); }; jl(floor(420 * isi), 1.095, 1.128); jl(floor(170 * isi), .905, .945); pasang(J, { halaman: 1, keliling: 1 });
}
