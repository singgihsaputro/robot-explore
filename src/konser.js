// Konser "TTS: Malam Lembayung" di Gelora Bung Karno: penonton memenuhi tribun, lapangan, dan halaman stadion. Grup, lagu, lambang, tarian, dan tata panggungnya karangan sendiri.
// Semua mengikuti satu jam lagu (ketukan): tarian di penampil.js, layar di layar.js, berkas lampu di sorot.js, penonton di ramai.js, lagunya di lagu.js. Kalau stadion diserang atau ada bencana, konser berhenti dan semua orang keluar dengan selamat.
import * as THREE from 'three';
import { U, clamp, damp, sstep, rnd } from './shared.js';
import { GBK, BARIS, PANGGUNG, kursi, bolehBerdiri } from './stadion.js';
import { Ramai, uR, rupaAcak } from './ramai.js';
import { Penampil, ACARA, BIRAMA, NP } from './penampil.js';
import { Layar, tulisTribun } from './layar.js';
import { Spanduk, kerumunan } from './halaman.js';
import { Berkas, Konfeti, KembangApi } from './sorot.js';
import { Lagu, URUTAN } from './lagu.js';
import { lafal } from './gubah.js';

const TAU = Math.PI * 2, { sin, cos, min, max, floor, hypot, abs, atan2 } = Math, V3 = THREE.Vector3;
export const BPM = 124, DT = 60 / BPM;              // DT = detik per ketukan
const UNG = [.42, .09, 1], MGT = [1, .13, .62], LIL = [.72, .55, 1], PTH = [1, .94, 1.08], BIR = [.20, .34, 1], LSR = [.22, .85, 1.1];
/** tata acara tiap bagian lagu, berganti tiap empat birama: l layar, p pola lampu penonton, g gaya sorot, w warna, k terang, s semangat penonton, ls laser */
const TATA = {
  buka: { l: [8], p: [0, 2], g: ['sapu'], w: [UNG, LIL], k: .55, s: .55 }, bait: { l: [8, 2, 8, 6], p: [0, 1, 3, 0], g: ['kipas', 'sapu'], w: [UNG, MGT], k: .75, s: .75 }, jelang: { l: [8, 1], p: [2, 1], g: ['putar', 'silang'], w: [BIR, LIL], k: .9, s: .9 },
  reff: { l: [8, 5, 8, 7], p: [3, 1, 4, 6], g: ['silang', 'kipas', 'kumpul', 'putar'], w: [UNG, MGT], k: 1.15, s: 1.1, ls: 1 }, jembatan: { l: [3], p: [5, 5, 0, 5], g: ['bintang'], w: [LIL, BIR], k: .55, s: .22 }, puncak: { l: [8, 1, 4, 8], p: [6, 1, 3, 4], g: ['silang', 'putar', 'kipas', 'kumpul'], w: [MGT, PTH], k: 1.3, s: 1.25, ls: 1 },
  tutup: { l: [0], p: [5], g: ['langit'], w: [LIL, UNG], k: .9, s: .6 }, sorak: { l: [8, 3], p: [0, 5], g: ['sapu'], w: [UNG, LIL], k: .5, s: .8 },
};
/** penampil yang bernyanyi sendiri dan disorot kamera, berganti tiap dua birama */
const SIAPA = [0, 2, 4, 1, 0, 5, 3, 6, 0, 1, 6, 2];
/** bilangan acak berbenih supaya penontonnya selalu sama */
const acakan = (n) => () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;

export class Konser {
  constructor(G) {
    this.G = G; this.env = G.env; const q = this.q = G.env.q; this.isi = q.part < .5 ? .34 : q.part < .9 ? .80 : .97; this.ramai = this.pn = null; uR.uPst.value.set(GBK.x, GBK.z, 122, 143); U.uKsr.value.set(GBK.x, GBK.z, 0, 0); this.k = 0; this.tl = 8 * 4 * DT; this.st = 'main'; this.tb = 0; this.w = [0, 1, 2, 3].map(() => [0, 0, 0]); this.v = new V3(); this.v2 = new V3();
  }
  jarak(p) { return hypot(p.x - GBK.x, p.z - GBK.z); }
  /** ketukan sekarang, 0 sampai BIRAMA * 4 */
  get b() { return this.tl / DT % (BIRAMA * 4); }
  /** susun penonton sedikit demi sedikit supaya permainan tidak tersendat */
  *susun() {
    const R = this.ramai, r = acakan(52611), S = Array.from({ length: 12 }, () => []), gaya = () => { const a = r(); return a < .46 ? 0 : a < .56 ? 1 : a < .68 ? 2 : a < .86 ? 3 : 4; }, pegang = (g) => g === 3 ? 2 : g < 3 && r() < .84 ? 1 : 0;
    for (let b = 0; b < BARIS.length; b += 2) { kursi(this.isi, r, (x, y, z, h, i, w) => { const g = gaya(); S[floor(((w / TAU + 1.25) % 1) * 12)].push([x + GBK.x, y, z + GBK.z, h, rupaAcak(r()), g === 1 && i > 40 ? 0 : g, r(), pegang(g)]); }, b, min(BARIS.length, b + 2)); yield; }
    const acak = (L) => { for (let i = L.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
    for (const L of S) if (L.length) { acak(L); yield; R.tambah(L, { tribun: 1 }); yield; }
    // lapangan: makin dekat panggung makin rapat
    const F = Array.from({ length: 6 }, () => []); for (let z = -73, i = 0; z < 41; z += .66) { if (++i % 12 === 0) yield; for (let x = -51; x < 51; x += .66) { const u = x + (r() - .5) * .42, v = z + (r() - .5) * .42; if (!bolehBerdiri(u, v)) continue; const dp = min(hypot(max(0, abs(u) - 3), max(0, 0 - v) * .5), 40 - v), k = .52 + .40 * sstep(46, 6, dp); if (r() > k * this.isi) continue; const a = r(), g = a < .36 ? 0 : a < .60 ? 1 : a < .74 ? 2 : a < .92 ? 3 : 4, tz = v > 30 ? 48 : v < -14 ? 4 : v + 14; F[(u > 0 ? 3 : 0) + (v < -34 ? 0 : v < 4 ? 1 : 2)].push([u + GBK.x, GBK.alas, v + GBK.z, atan2(-u, tz - v), rupaAcak(r()), g, r(), pegang(g)]); } }
    yield; for (const L of F) if (L.length) { R.tambah(acak(L), { lapangan: 1 }); yield; }
    // halaman: menunggu petak kota dan lapaknya termuat supaya tidak ada orang di dalam pohon atau tembok
    const C = this.G.city, v = new V3(); while (!C.siap(GBK.x, GBK.z, 190) || this.jarak(this.env.cam.position) > 700) yield true; this.sp = new Spanduk(this.env); yield; const ph = []; for (const T of C.tiles.values()) if (T) { const Q = T.r.T; for (let i = 0; i < Q.n; i++) { const x = T.x + Q.T[i * 4] - GBK.x, z = T.z + Q.T[i * 4 + 1] - GBK.z; if (hypot(x, z) < 200) ph.push([x, z]); } } yield;
    yield* kerumunan(r, this.isi, (x, z, j) => { if (ph.some((q) => hypot(q[0] - x, q[1] - z) < j + .7)) return false; v.set(x + GBK.x, 0, z + GBK.z); return !C.kali(v.x, v.z) && !C.houseAt(v.x, v.z, 1, j) && !C.push(v, j, 0, 1.7, .3).length; }, (L, o) => R.tambah(L, o));
  }
  /** lampu kepala putar: [x, y, z, gugus, nomor, banyaknya] */
  lampu() {
    const L = [], p = PANGGUNG, g = (n, k, f) => { for (let i = 0; i < n; i++) L.push([...f(i, n > 1 ? i / (n - 1) * 2 - 1 : 0), k, i, n]); }, hm = this.q.part < .5; g(hm ? 8 : 12, 'depan', (i, s) => [s * 22, p.atap - .3, p.depan + .6]); g(hm ? 6 : 10, 'belakang', (i, s) => [s * 20, p.atap - .3, p.belakang - .6]); g(8, 'lantai', (i, s) => [(s < 0 ? -1 : 1) * (18.8 + abs(s) * 4.4), p.y + .35, p.belakang - 1.6]); g(hm ? 12 : 24, 'atap', (i) => { const a = (i + .5) / (hm ? 12 : 24) * TAU; return [cos(a) * 65, 40.1, sin(a) * 86]; }); g(8, 'langit', (i) => { const a = (i + .5) / 8 * TAU; return [cos(a) * 128, 37, sin(a) * 149]; }); return L;
  }
  /** rakit semua benda pertunjukan (sekali), satu bagian per frame supaya tidak tersentak. pn diisi paling akhir: tandanya semua sudah siap */
  *pasang() {
    const e = this.env, pn = new Penampil(e, this.q); pn.grup.visible = false; yield; this.ly = new Layar(e); this.ly.m.visible = this.ly.m2.visible = false; yield; this.H = this.lampu(); this.bk = new Berkas(e, this.H.length + 44); this.bk.mulai(); this.bk.selesai(); yield; const p = PANGGUNG, kf = []; for (const s of [-1, 1]) for (const x of [6, 14, 21]) kf.push([GBK.x + s * x, p.y + .4, GBK.z + p.depan + .8]); for (const s of [-1, 1]) kf.push([GBK.x + s * 5.4, p.y + .3, GBK.z]); this.kf = new Konfeti(e, this.q.part < .5 ? 900 : this.q.part < .9 ? 2600 : 4200, kf); yield; this.ka = new KembangApi(e, 14, this.q.part < .5 ? 90 : 170); yield; uR.uTulis.value = tulisTribun(); yield;
    if (this.q.part >= .5) { this.km = new THREE.PerspectiveCamera(30, .602, .3, 90); this.km.layers.set(5); e.sun.layers.enable(5); e.fill.layers.enable(5); this.rk = new THREE.WebGLRenderTarget(300, 498, { type: THREE.HalfFloatType, samples: 4 }); this.ly.u.uKam.value = this.rk.texture; }
    this.pn = pn;
  }
  /** kamera panggung mengikuti satu penampil; gambarnya tampil di layar samping */
  rekam(b) {
    const P = this.pn, e = this.env, c = this.km, s = floor(b / 8), i = SIAPA[s % 12], j = [0, 1, 2, 1, 0, 2, 1][s % 7], O = P.O[i], u = b % 8 / 8, [D, f, h] = [[2.5, 27, .06], [3.4, 30, -.10], [5.8, 34, -.42]][j], a = O.l.yaw + (u - .5) * .30 * (s % 2 ? 1 : -1); for (const o of P.O) o.kamera = o === O; if (!O.ada0) return 0; P.titik(i, 4, this.v); this.v.y += h; this.kh ||= this.v.clone(); if (this.ks !== s) { this.ks = s; this.kh.copy(this.v); } this.kh.lerp(this.v, .25); c.position.set(this.kh.x + sin(a) * D, this.kh.y + .06 - h * .2, this.kh.z + cos(a) * D); c.lookAt(this.kh); if (c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld();
    const r = e.r, r0 = r.getRenderTarget(), ac = r.autoClear, cl = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), lihat = P.O.map((o) => [o.m[0].visible, o.m[1].visible]); for (const o of P.O) { const dk = !!o.ada0 && (o === O || e.cam.position.distanceTo(o.g.position) < 26); o.m[0].visible = dk; o.m[1].visible = !dk; } r.setRenderTarget(this.rk); r.setClearColor(0x0a0418, 0); r.autoClear = true; const uh = U.uShow.value; r.render(e.scene, c); U.uShow.value = uh; r.setRenderTarget(r0); r.setClearColor(cl, ca); r.autoClear = ac; P.O.forEach((o, i) => { o.m[0].visible = lihat[i][0]; o.m[1].visible = lihat[i][1]; }); return 1;
  }
  /** arah semua sorot untuk ketukan b */
  sorot(b, A, k0, jauh) {
    const B = this.bk, t = U.uTime.value, f = b % 1, pk = this.G.P.still ? .4 : (1 - f) ** 2, d = this.v, n4 = floor(b / 4), dua = floor(b / 2) % 2, W1 = A.w[0], W2 = A.w[1], tenang = A.g[0] === 'bintang', g = A.g[floor(b / 16) % A.g.length], isl = this.pn.O[0].l.z < 20; B.mulai();
    this.H.forEach(([x, y, z, gr, i, n], q) => {
      const s = n > 1 ? i / (n - 1) * 2 - 1 : 0; let L = 95, r = .11, sp = .030, w = i % 2 ? W1 : W2, k = k0;
      if (gr === 'langit') { const a = (i + .5) / n * TAU, m = .16 + .13 * sin(t * .21 + i * .9); d.set(cos(a + sin(t * .13) * .8) * m, 1, sin(a + sin(t * .13) * .8) * m); L = 820; r = .5; sp = .012; w = i % 2 ? UNG : LIL; k = .50 * (.75 + .25 * pk); }
      else if (jauh > 900) return;
      else if (gr === 'atap') { const m = floor(b / 16) % 2, a = (i + .5) / n * TAU; if (tenang && i < NP && this.pn.O[i]) { this.pn.titik(i, 2, d); d.x -= GBK.x + x; d.y -= y; d.z -= GBK.z + z; L = d.length() + 1; sp = .018; w = PTH; k = k0 * 1.5; } else if (tenang) return; else { const R = m ? 34 + 10 * sin(b * .3927 + i) : 26, e = a + (m ? .5 * sin(b * .196) : .9 + .4 * sin(b * .098 + i * .5)); d.set(cos(e) * R - x, 1.5 - y, sin(e) * R * 1.4 - 8 - z); L = d.length(); sp = .026; k = k0 * .42 * (((i + floor(b)) % 3) ? .55 : 1.1); } }
      else {
        const atas = gr === 'lantai'; if (g === 'sapu') d.set(s * .55 + .45 * sin(t * .55 + i * .35), atas ? .9 : .02 + .22 * sin(t * .42 + i * .5), -1); else if (g === 'kipas') d.set(s * 1.05, atas ? 1.1 : .12 + .26 * sin(b * .3927 + (gr === 'depan' ? 0 : 1.6)), -1); else if (g === 'silang') d.set((i % 2 ? 1 : -1) * (dua ? .75 : .35) + s * .25, atas ? .8 + .4 * dua : dua ? .20 : -.04, -1); else if (g === 'putar') { const a = b * .7854 + i * .8; d.set(s * .5 + .42 * cos(a), (atas ? .9 : .14) + .30 * sin(a), -1); } else if (g === 'kumpul') { d.set((isl ? 0 : 0) - x, (isl ? 3 : 3) - y, (isl ? 0 : PANGGUNG.depan + 4) - z); L = d.length() + 2; sp = .016; } else d.set(s * .22, 1, atas ? -.12 : -.30);
        if (tenang) k *= gr === 'depan' ? .18 : .5; else if (g !== 'sapu') k *= .40 + .85 * ((i + floor(b * (A.k > 1 ? 2 : 1))) % 2 ? pk : 1 - pk * .6); if (gr === 'belakang' && A.k > 1 && n4 % 2) w = PTH;
      }
      if (gr === 'belakang') d.y = min(d.y, -.035); d.normalize(); B.isi(GBK.x + x, y, GBK.z + z, d.x, d.y, d.z, L, r, sp, w, k * .55);
    });
    if (A.ls && jauh < 900 && this.q.part >= .5) for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const e = (i / 10 * 2 - 1), a = e * (.55 + .35 * sin(b * .196)) - s * .25, h = .10 + .16 * sin(b * .3927 + s) + .10 * abs(e) * (floor(b / 8) % 2); d.set(sin(a), h, -cos(a)).normalize(); B.isi(GBK.x + s * 20.5, 8.6, GBK.z + PANGGUNG.belakang - 1, d.x, d.y, d.z, 190, .016, .0004, floor(b / 16) % 2 ? LSR : MGT, .9 * k0 * (.35 + .65 * pk)); }
    B.selesai();
  }
  /** api, uap dingin, konfeti, dan kembang api pada ketukan tertentu */
  letusan(b0, b1, A, nama, dt) {
    const fx = this.G.fx, p = PANGGUNG, lewat = (m, o = 0) => floor((b1 - o) / m) !== floor((b0 - o) / m) && b1 - b0 < 2, C = this.env.cam.position; if (this.jarak(C) > 420) this.fl = 0;
    const br = b1 / 4, awal = ACARA.some((e) => e[0] === floor(br) && (e[1] === 'reff' || e[1] === 'puncak')) && lewat(4); if (awal) this.lagu?.sorak(1); if (awal && this.jarak(C) < 420) for (const s of [-1, 1]) for (const x of [9.5, 16.5]) for (let i = 0; i < 16; i++) fx.add(7, GBK.x + s * x, p.y + .4, GBK.z + p.depan + .7, rnd(-.7, .7), rnd(15, 24), rnd(-1.2, .2), rnd(.7, 1.3), .5, rnd(2, 3.4), .78, .70, .95, .5, i * .035);
    if (A.ls && lewat(8, 0) && floor(br) % 4 > 1) this.fl = .55; if (this.fl > 0) { this.fl -= dt; if (this.jarak(C) < 420) for (const s of [-1, 1]) for (const x of [7, 12.2, 17.4]) for (let i = 0; i < (this.q.part < .5 ? 1 : 2); i++) fx.add(1, GBK.x + s * x, p.y + .5, GBK.z + p.depan + .5, rnd(-.5, .5), rnd(11, 17), rnd(-.5, .5), rnd(.28, .55), .35, rnd(1, 1.7), 1, .62, .30, 1); }
    if (nama === 'puncak' && lewat(32)) this.kf.tembak(); if (nama === 'tutup' && lewat(64, 448)) this.kf.tembak();
    if (nama === 'puncak' && lewat(4) || nama === 'tutup' && lewat(1.5) && b1 < 464) { const n = nama === 'tutup' ? 2 : 3; for (let i = 0; i < n; i++) this.ka.tembak(GBK.x + rnd(-120, 120), rnd(110, 185), GBK.z + rnd(110, 210), [[.62, .18, 1.2], [1.2, .28, .85], [.95, .80, 1.3], [1.25, .85, .35]][floor(rnd(4))], rnd(38, 68), i * rnd(.1, .4)); this.G.sfx.play('boom', 240 + this.jarak(C) * .8, .5); }
  }
  /** konser dihentikan; semua orang berlari ke luar */
  bubarkan() { if (this.st === 'bubar') return; this.st = 'bubar'; this.tb = this.ramai ? 0 : 60; this.lagu?.henti(); if (this.ramai && this.jarak(this.G.P.pos) < 420) this.G.ui.toast('Konser dihentikan', 'Semua orang diarahkan ke pintu keluar'); }
  /** ada ledakan atau hantaman di p sejauh r */
  guncang(p, r = 4, k = 1) { if (this.st === 'main' && this.ramai && k * r > 1.2 && this.jarak(p) < 185 + r) this.bubarkan(); }
  /** warga menitipkan senjata di pintu masuk; dikembalikan saat keluar dari area stadion */
  titip(P) { const j = this.G.sj, n = this.jarak(P.pos), di = this.st === 'main' && P.manusia && n < (j.titip === undefined ? 184 : 194) && !!this.ramai; if (di && j.titip === undefined) { const k = j.kini || ''; if (k) { j.ganti(''); this.G.ui.toast('Senjata disimpan di pintu masuk', 'Dikembalikan saat kamu keluar dari area stadion'); } j.titip = k; } else if (!di && j.titip !== undefined) { const k = j.titip; j.titip = undefined; if (k && P.manusia && !j.kini) { j.ganti(k); this.G.ui.toast('Senjata dikembalikan'); } } }
  /** menu dibuka: lagunya jalan terus tapi pelan */
  jeda() { if (this.lagu && this.st === 'main' && this.jarak(this.env.cam.position) < 1600) this.lagu.update(0, this, this.env.cam, .35); }
  pulih() { this.st = 'main'; this.tb = 0; uR.uKt.value.z = -1; uR.uKt.value.w = 0; }
  update(dt) {
    const G = this.G, C = this.env.cam.position, P = G.P, d = this.jarak(C), ada = U.uSem.value < .5 && !G.ang?.on && U.uShow.value < .5, K = uR.uKt.value, n = U.uNight.value; if (!ada) { this.sembunyi(); return; } if (!this.ramai && d > 3000) { U.uKsr.value.z = 0; if (d > 9000) return; }
    { const t = this.menara ||= this.cari(); if (this.st === 'main' && (G.bc?.s && d < 6000 || t.some((q) => q && (q.dead || q.hp < q.max * .5)))) this.bubarkan(); } if (this.st === 'bubar') { // keluar 16 detik; kembali kalau sudah aman dan stadionnya masih berdiri
      if (this.pulang) { this.tb -= dt; if (this.tb <= 0) { this.pulang = 0; this.pulih(); this.tl = 0; } } else { this.tb += dt; if (this.tb > 80 && !G.bc?.s && !G.bc?.sisa && this.menara.every((q) => q && !q.dead && q.hp > q.max * .5)) { this.pulang = 1; this.tb = 15; } } K.z = this.st === 'bubar' ? min(this.tb, 40) : -1; K.w = this.pulang ? 1 : 0; }
    const main = this.st === 'main'; if (main && this.bt === undefined) { const w = this.lagu?.waktu(), L = BIRAMA * 4 * DT; this.tl += dt; // maju mulus tiap frame, lalu digeser pelan ke jam suara (jam suara di HP melompat-lompat, dan bisa macet)
      if (w !== undefined && w !== this.wl) { const e = ((w - this.tl) % L + L * 1.5) % L - L / 2; this.tl += Math.abs(e) > .18 ? e : e * min(1, dt * 5); } this.wl = w; this.tl = (this.tl % L + L) % L; }
    const b1 = this.bt ?? this.b, b0 = this.b0 ?? b1; this.b0 = b1; let ia = ACARA.length - 1; while (ia > 0 && ACARA[ia][0] * 4 > b1) ia--; const nama = ACARA[ia][1], A = TATA[nama], ke = b1 - ACARA[ia][0] * 4, i4 = floor(ke / 16), pk = P.still ? .3 : max(0, 1 - b1 % 1) ** 2; this.nama = nama;
    // ---- cahaya yang menerpa stadion ----
    const kt = main ? 1 : .35, l = .10 + .90 * n, W = U.uKsC.value, ku = d < 2600 ? 1 : 0; this.k = damp(this.k, ku, 3, dt); U.uKsr.value.z = this.k; U.uKsr.value.w = main ? pk : .3; U.uKsB.value = b1; const [c1, c2] = main ? A.w : [[.8, .7, .55], [.8, .7, .55]], a = (i, w, k) => { const q = this.w[i]; for (let j = 0; j < 3; j++) q[j] = dt > .001 ? damp(q[j], w[j] * k, 3.5, dt) : w[j] * k; W[i].set(q[0] * l, q[1] * l, q[2] * l); }; a(0, c1, .44 * kt * (.55 + .45 * A.k)); a(1, c2, .36 * kt * (.55 + .45 * A.k)); a(2, this.fl > 0 ? [1.6, .8, .35] : [.85, .70, 1], (this.fl > 0 ? 1.3 : .70 * A.k) * kt); a(3, [.46, .10, 1], 1.7 * kt);
    // ---- penonton ----
    K.x = b1 / 2 % 1; K.y = main ? damp(K.y, A.s, 2, dt) : .1; const pl = A.p[i4 % A.p.length], pp = i4 ? A.p[(i4 - 1) % A.p.length] : TATA[ACARA[(ia + ACARA.length - 1) % ACARA.length][1]].p[0]; uR.uPola.value.set(pp, pl, sstep(0, 1.5, ke % 16), main ? 1 : .35);
    if (!this.ramai && d < 1500) { this.ramai = new Ramai(this.env, this.q); this.buat = this.susun(); } if (this.buat) for (const t = performance.now(); ;) { const r = this.buat.next(); if (r.done) this.buat = null; if (r.done || r.value || performance.now() - t > 2.5) break; } // value: sedang menunggu kota, lanjutkan di frame berikutnya
    if (this.ramai) { const g = this.ramai, dl = this.jarak(C), habis = !main && this.tb > 16.5 && !this.pulang; g.grup.visible = d < 2600 && !habis; this.usik(P); this.titip(P); g.update(dt, (o) => (o.o.halaman ? dl < 96 && C.y < 40 : dl > 150 && C.y < 34) ? 0 : 1); if (this.sp) { this.sp.m.visible = d < 1400 && (dl > 96 || C.y > 34); this.sp.update(G.city); } }
    // ---- panggung ----
    if (!this.pn && d < 900) (this.psg ||= this.pasang()).next(); if (this.pn) {
      const pn = this.pn, dekat = d < 900 && main; pn.grup.visible = dekat && this.hidup(); if (pn.grup.visible) { const po = URUTAN[floor(b1 / 32)], s = floor(b1 / 8); pn.update(dt, b1, C, [po ? lafal(po, b1 % 32 * 4) : '', nama === 'bait' || nama === 'jembatan' ? SIAPA[s % 12] : -1]); } pn.uL.uKy.value.set(1, .90, .96).multiplyScalar((nama === 'jembatan' ? .62 : .80) * l * (.85 + .15 * pk)); pn.uL.uRm.value.set(...c1).multiplyScalar(1.05 * l);
      const y = this.ly.u, L0 = A.l[i4 % A.l.length], Lp = i4 ? A.l[(i4 - 1) % A.l.length] : TATA[ACARA[(ia + ACARA.length - 1) % ACARA.length][1]].l[0]; y.uVi.value.set(Lp, L0, sstep(0, 1.2, ke % 16), main ? .82 : .10); y.uBt.value = b1; this.ly.m.visible = d < 2600 && this.hidup(); this.ly.m2.visible = pn.grup.visible; let kam = 0; if (this.rk && pn.grup.visible && d < 260 && nama !== 'buka') { this.fr = (this.fr || 0) + 1; if (this.fr % (this.q.part < .9 ? 3 : 2) === 0 && dt > 0 && G.manual !== 2) this.kmOk = this.rekam(b1); kam = this.kmOk ? 1 : 0; }
      // Saat latar galaksi (8), kamera tetap tampil di menara samping lapangan.
      y.uLd.value.z = damp(y.uLd.value.z, L0 === 8 ? 0 : 1, 4, dt);
      y.uLd.value.x = damp(y.uLd.value.x, kam, 4, dt); y.uLd.value.y = damp(y.uLd.value.y, kam && (nama === 'jembatan' || i4 % 4 === 3) ? 1 : 0, 3, dt);
      if (main && n > .02) this.sorot(b1, A, A.k * n, d); else { this.bk.mulai(); this.bk.selesai(); } if (dekat) this.letusan(b0, b1, A, nama, dt); this.kf.update(dt); this.ka.update();
    }
    this.semangat = K.y; if (!this.lagu && d < 900) this.lagu = new Lagu(G.sfx, this.q.part < .5); if (this.lagu) { if (d < 1600) { this.lagu.update(dt, this, this.env.cam); this.jl = 0; } else { this.lagu.jauh(); if ((this.jl = (this.jl || 0) + dt) > 40) { this.lagu.buang(); this.lagu = null; } } }
  }
  /** panggung masih berdiri? */
  hidup() { const t = this.menara ||= this.cari(); return !t[1] || !t[1].dead; }
  cari() { const f = (n) => this.G.city.tw.find((t) => t.name === n); return [f('Stadion Utama GBK'), f('Panggung konser'), f('Panggung tengah')]; }
  /** orang menyibak di sekitar pemain dan robot yang diparkir */
  usik(P) { const u = uR.uUsik.value, r = P.stir ? 2.6 : P.manusia ? .62 : (P.sp.r || 3) + 2.2; u[0].set(P.pos.x, P.pos.y + (P.manusia ? .8 : 1.5), P.pos.z, r); const q = P.parked && P.parked !== P.m ? P.parked.root.position : null; if (q) u[1].set(q.x, q.y + 1.5, q.z, 5.5); else u[1].w = 0;
    const c = this.env.cam.position, l = hypot(c.x - P.pos.x, c.z - P.pos.z); if (P.manusia && !P.stir && l < 9 && l > .8) { u[2].set(c.x, P.pos.y + .8, c.z, .95); u[3].set((c.x + P.pos.x) / 2, P.pos.y + .8, (c.z + P.pos.z) / 2, .70); } else u[2].w = u[3].w = 0; } // orang di antara kamera dan pemain ikut menyingkir
  sembunyi() { U.uKsr.value.z = 0; this.k = 0; for (const g of [this.sp?.m, this.ramai?.grup, this.pn?.grup, this.ly?.m, this.ly?.m2, this.bk?.m, this.kf?.m, this.ka?.m]) if (g) g.visible = false; this.lagu?.jauh(); }
}
