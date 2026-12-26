// Lalu lintas laut: feri, speedboat, kapal peti kemas, pinisi, kapal nelayan, kapal tunda, dan jetski yang berlayar, merapat, bersandar, lalu berangkat lagi.
// Semuanya bisa dikemudikan pemain (sumber untuk src/ambil.js). Kapal yang jauh ditidurkan lalu dipakai lagi di jalur terdekat dari pemain, jadi laut selalu ramai tanpa membebani.
import * as THREE from 'three';
import { U, UNI, NOISE, SKYF, FOG, SEA, clamp, damp, lerp, sstep, rnd, angd } from './shared.js';
import { KAPAL } from './kapallaut.js';
import { TAMBAT } from './kawasan.js';
import { kejar } from './ambil.js';
import { angin } from './angin.js';
import { rasa } from './hidup.js';
import { SMOKE, SPRAY, FIRE } from './fx.js';
const V3 = THREE.Vector3, PI = Math.PI, TAU = PI * 2, NOLH = [0, 0, 0, 0], H = 15;

/** watak berlayar. vj laju jelajah, vm laju terbesar (m/s), a tenaga, bl belok terbesar (rad/s), kem cepat kemudi menggigit, sl tahanan ke samping, tuas cepat gas naik, ol oleng, kuat = daya tahan */
const WATAK = {
  feri: { vj: 9.5, vm: 17, a: 1.3, bl: .20, kem: 1.1, sl: .7, tuas: 1.1, ol: .55, kuat: 2.4, nada: .42 },
  cepat: { vj: 16, vm: 31, a: 5, bl: .72, kem: 3.2, sl: 1.5, tuas: 3, ol: -.36, kuat: .7, nada: 1.12, luncur: 1 },
  kargo: { vj: 6, vm: 13, a: .42, bl: .075, kem: .5, sl: .35, tuas: .7, ol: .25, kuat: 7, nada: .30 },
  nelayan: { vj: 4.4, vm: 10.5, a: 1.5, bl: .46, kem: 2, sl: 1.1, tuas: 2, ol: .5, kuat: .7, nada: .60 },
  pinisi: { vj: 4.6, vm: 11, a: .85, bl: .20, kem: 1, sl: .7, tuas: 1, ol: .6, kuat: 1.6, nada: .46 },
  tunda: { vj: 5, vm: 10, a: 1.7, bl: .42, kem: 1.8, sl: 1, tuas: 1.6, ol: .5, kuat: 2, nada: .40 },
  jetski: { vj: 12, vm: 27, a: 8.5, bl: 1.75, kem: 5, sl: 2.2, tuas: 5, ol: -1.5, kuat: .3, nada: 1.7, luncur: 1 },
  rakit: { vj: 0, vm: 0, a: 0, bl: 0, kem: 1, sl: 1, tuas: 1, ol: 0, kuat: 1, nada: 1 },
};
const CAT = {
  feri: [[.012, .075, .22], [.02, .20, .17], [.36, .05, .03]], cepat: [[.36, .03, .02], [.02, .16, .34], [.55, .20, .01], [.03, .22, .20], [.05, .05, .06]], kargo: [[.015, .045, .11], [.17, .022, .018], [.02, .10, .075], [.03, .032, .036]],
  nelayan: [[.012, .09, .26], [.02, .20, .15], [.40, .05, .03], [.44, .22, .02], [.05, .17, .22], [.30, .06, .16]], pinisi: [[.03, .12, .26], [.02, .13, .10], [.13, .055, .025]], tunda: [[.02, .024, .03], [.04, .09, .16]], jetski: [[.55, .05, .03], [.03, .22, .42], [.52, .34, .01], [.45, .46, .47]], rakit: [[.6, .14, .01]],
};
/** tempat bersandar: [x, z, arah kapal, x dan z titik ancang-ancang di laut, 1 = haluan harus searah] */
const SANDAR = {
  angke1: [-5240, -10145.4, 1.212, -5210, -10226], angke2: [-5198.8, -10130, 1.212, -5168, -10211], untung: [-13349.2, -24038, 0, -13425, -24010], tidung: [-36410, -43800.6, PI / 2, -36385, -43722], pramuka: [-22859, -49662, 0, -22785, -49690],
  ancol1: [1779.3, -8316, PI, 1801, -8387], ancol2: [1779.3, -8299, PI, 1803, -8381], bidadari: [-8218.9, -17713.9, .4, -8161.8, -17738], pramuka2: [-22861.7, -49703, 0, -22812, -49738, 1], harapan: [-27170.7, -60097, 1.90, -27190.7, -60155.6], sepa: [-26220.6, -68965, 0, -26160, -68940], priok: [8330, -10782, PI / 2, 8330, -10960],
};
/** jalur [x, z] yang aman dari daratan dan karang, dihitung dari peta kedalaman */
const JALUR = {
  untung: [[-5060, -10480], [-4990, -10740], [-5090, -10920], [-5600, -11300], [-7344, -13552], [-13104, -21616], [-13430, -23650]], tidung: [[-13488, -24304], [-30672, -39664], [-36250, -43560]],
  pramuka: [[-5050, -10480], [-4980, -10740], [-5080, -10930], [-5600, -11320], [-7344, -13552], [-13104, -21616], [-13480, -24150], [-20304, -43312], [-22128, -48016], [-22500, -49100], [-22478, -49560], [-22490, -49720], [-22690, -49735]],
  bidadari: [[1772, -8560], [1760, -8800], [1600, -9200], [-8100, -17800]], jauh: [[1776, -8560], [1764, -8800], [1610, -9200], [-18192, -39184], [-21648, -46960], [-22470, -48880], [-22455, -49560], [-22470, -49750], [-22700, -49775]],
  harapan: [[-22560, -49790], [-22224, -50128], [-25392, -59056], [-25872, -60496], [-26352, -60304], [-26900, -60420], [-27165, -60330]], sepa: [[-27270, -60330], [-27504, -60740], [-28080, -62608], [-27984, -64528], [-26736, -66928], [-26256, -68368], [-26120, -68880]],
  priok: [[8000, -11180], [7152, -11440], [6768, -11760], [4200, -22000], [900, -36000]], pinisi: [[-1390, -8760], [-3600, -19000], [-9000, -36000]], tunda: [[7100, -11400], [7800, -11130], [9500, -10980], [9900, -11180], [8200, -11340], [7300, -11470]], jetski: [[1845, -8450], [1835, -8740], [1860, -8900], [1945, -8880], [1980, -8650], [1955, -8450]],
};
/** trayek: h tempat singgah (null = laut lepas), j jalur di antaranya, putar = jalur melingkar */
const TRAYEK = { feri: [{ h: ['angke1', 'untung', 'tidung'], j: ['untung', 'tidung'] }, { h: ['angke2', 'pramuka'], j: ['pramuka'] }], cepat: [{ h: ['ancol1', 'bidadari'], j: ['bidadari'] }, { h: ['ancol2', 'pramuka2', 'harapan', 'sepa'], j: ['jauh', 'harapan', 'sepa'] }], kargo: [{ h: ['priok', null], j: ['priok'] }], pinisi: [{ h: [null, null], j: ['pinisi'] }], tunda: [{ putar: 'tunda' }], jetski: [{ putar: 'jetski' }] };
const JUMLAH = { feri: 3, cepat: 5, kargo: 1, pinisi: 1, tunda: 1, jetski: 2, nelayan: 8 };
/** kapal yang selalu ada: [jenis, x, z, arah, warna, 1 = terikat di dermaga] */
const TETAP = [
  ['cepat', 1779.3, -8254, PI, 0, 1], ['cepat', 1779.3, -8275, PI, 1, 1], ['cepat', 1770.7, -8284, PI, 2, 1], ['cepat', 1770.7, -8306, PI, 3, 1], ['jetski', 1770.6, -8242, -PI / 2, 0, 1], ['jetski', 1770.6, -8246.5, -PI / 2, 1, 1], ['jetski', 1770.6, -8251, -PI / 2, 2, 1], ['jetski', 1770.6, -8255.5, -PI / 2, 3, 1], ['feri', -5281.2, -10160.9, 1.212 + PI, 2, 1],
  ['pinisi', -1478, -8298, .02, 0, 1], ['pinisi', -1463, -8297, -.02, 1, 1], ['pinisi', -1448, -8298, .02, 2, 1], ['pinisi', -1433, -8296, 0, 0, 1], ['kargo', 7850, -10802, PI / 2, 1, 1], ['kargo', 8855, -10768, -PI / 2, 2, 1], ['tunda', 9060, -10769, PI / 2, 1, 1], ['nelayan', -5589, -10178, .35, 0, 0], ['nelayan', -5581, -10199, .35, 2, 0], ['nelayan', -5573, -10220, .35, 3, 0],
];
/** kapal berlabuh jangkar di teluk dan di sekitar pulau: [bujur, lintang, arah, jenis] */
const LABUH = [[106.8085, -6.1165, 1.5, 'nelayan'], [106.8078, -6.1135, 1.6, 'nelayan'], [106.835, -6.105, .4, 'pinisi'], [106.80, -6.09, 2.4, 'nelayan'], [106.87, -6.075, 3.8, 'kargo'], [106.75, -6.02, .9, 'kargo'], [106.715, -5.985, 2.1, 'nelayan'], [106.63, -5.868, 5.1, 'pinisi'], [106.505, -5.808, .3, 'nelayan'], [106.62, -5.755, 1.2, 'nelayan'], [106.60, -5.742, 3.6, 'nelayan'], [106.585, -5.66, 2.8, 'pinisi'], [106.592, -5.565, 4.4, 'nelayan'], [106.468, -5.212, .2, 'pinisi']];
/** gelombang yang sama dengan vertex shader laut: [arah x, arah z, rapat, tinggi, laju] */
const GELOMBANG = [[.8, .6, .055, .42, .75], [-.5, .86, .09, .26, 1], [.98, -.17, .17, .13, 1.5], [.3, -.95, .31, .07, 2.1]];
const arahKe = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]);
/** letak kamera, mata di ruang kemudi, dan lampu sorot [z, y, jauh, terang] */
const SOROT = { feri: [16, 7, 190, 8], cepat: [4, 2.6, 110, 6], kargo: [60, 22, 300, 10], nelayan: [5, 3.4, 90, 5], pinisi: [14, 7, 130, 6], tunda: [9, 8, 150, 8], jetski: [1.6, 1, 60, 3], rakit: [0, 1, 10, 0] };

export class Pelayaran {
  constructor(G) {
    const { env, city, fx } = G; Object.assign(this, { G, env, city, fx, P: G.P, ar: G.armada }); this.L = []; this.rk = []; this.kokpit = 1; this.t = 0; this.isi = {}; this.pp = new V3(1e9, 0, 0); this.baru = 0;
    for (const [n, k] of [['feri', 6], ['cepat', 12], ['kargo', 6], ['nelayan', 34], ['pinisi', 9], ['tunda', 3], ['jetski', 8], ['rakit', 4]]) { const D = KAPAL[n]; this.ar.daftar(n, D.buat, k, { feri: 130, cepat: 60, kargo: 260, nelayan: 70, pinisi: 130, tunda: 90, jetski: 40, rakit: 40 }[n], D.r); }
    this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.M = new THREE.Matrix4(); this.p1 = new V3(); this.q1 = new V3(); this.s1 = new V3(1, 1, 1); this.buih = new Buih(env, city); this.titikJalur(); this.susun(); G.ambil.sumber.push(this);
  }
  /** contoh titik di semua trayek tiap 220 m, untuk memilih tempat munculnya kapal */
  titikJalur() { this.tj = {}; for (const jn in TRAYEK) { const O = this.tj[jn] = []; TRAYEK[jn].forEach((T, tr) => { const D = T.putar ? [T.putar] : T.j; D.forEach((nm, ruas) => { const J = JALUR[nm]; for (let i = 0; i + 1 < J.length; i++) { const L = Math.hypot(J[i + 1][0] - J[i][0], J[i + 1][1] - J[i][1]), n = Math.ceil(L / 220); for (let k = 0; k < n; k++) { const f = (k + .5) / n; O.push([lerp(J[i][0], J[i + 1][0], f), lerp(J[i][1], J[i + 1][1], f), tr, ruas, i]); } } }); }); } }
  buat(jn, o) { const D = KAPAL[jn], W = WATAK[jn], u = this, k = { sumber: this, jn, D, W, w: CAT[jn][o.wr % CAT[jn].length], nama: D.nama, x: 0, y: SEA, z: 0, a: 0, v: 0, vx: 0, vz: 0, w0: 0, pt: 0, rl: 0, gas: 0, kem: 0, hp: 100, hg: 0, st: 'tidur', t: 0, sd: Math.random(), lj: rnd(.86, 1.12), J: null, i: 0, off: 0, jk: [], jt: 0, cam: 1e9, sorot: SOROT[jn], mesin: 0, get aksi() { return jn === 'jetski' ? 'jetski' : 'laut'; }, get ket() { return `${D.nama}, ${Math.round(Math.abs(this.v) * 1.944)} knot`; }, ...o }; u.L.push(k); return k; }
  /** semua kapal di tempat awalnya */
  susun() {
    this.L.length = 0; this.rk.length = 0; this.isi = {}; let n = 0; const T = (jn, x, z, a, wr, ikat) => { const o = this.buat(jn, { wr, asal: [x, z, a], ikat, siaga: 1 }); this.kembali(o); return o; };
    for (const [jn, x, z, a, wr, ik] of TETAP) T(jn, x, z, a, wr, ik); for (const [x, z, a, i] of TAMBAT) T('nelayan', x, z, a, i, 1);
    LABUH.forEach(([bj, ln, a, jn], i) => { let x = (bj - 106.8230) * 111320 * .99416, z = -(ln + 6.1950) * 110574; for (let k = 0; k < 60 && this.city.ground(x, z) > (jn === 'kargo' ? -7 : -4); k++) { z -= 60; x += (k % 2 ? 1 : -1) * k * 12; } T(jn, x, z, a, i, 0); });
    for (const jn in JUMLAH) for (let i = 0; i < JUMLAH[jn]; i++) this.buat(jn, { wr: n++, off: { feri: 34, cepat: 22, kargo: 70, pinisi: 40, tunda: 26, jetski: 9, nelayan: 0 }[jn] * rnd(.8, 1.3) }); this.baru = 1;
  }
  kembali(o) { const [x, z, a] = o.asal; Object.assign(o, { x, z, a, v: 0, vx: 0, vz: 0, w0: 0, gas: 0, hp: 100, hg: 0, sk: 0, hj: 0, st: 'labuh', t: rnd(20), mesin: 0, y: SEA }); o.jk.length = 0; }
  bersih() { if (this.P.stir?.sumber === this) this.G.ambil.lepas(); this.susun(); }
  /** sesudah bencana: kapal yang terseret kembali ke tempatnya */
  tenang() { for (const o of this.L) if (o.hj) { if (o === this.P.stir) o.hj = 0; else if (o.siaga) this.kembali(o); else this.tidur(o); } }
  /** titik dunia dari titik di badan kapal (x kiri, z depan) */
  dunia(o, x, z) { const c = Math.cos(o.a), s = Math.sin(o.a); return [o.x + x * c + z * s, o.z - x * s + z * c]; }
  setempat(o, x, z) { const c = Math.cos(o.a), s = Math.sin(o.a), a = x - o.x, b = z - o.z; return [a * c - b * s, a * s + b * c]; }
  /** setengah lebar badan di jarak Z dari tengah kapal: haluan meruncing */
  lebar(D, Z) { const f = Z / D.l1; return D.w * (f > .42 ? Math.max(.06, 1 - ((f - .42) / .58) ** 1.7) : 1); }
  /** muka air di satu titik: laut, laut yang surut, atau gelombang tsunami */
  air(x, z) { const m = this.city.air?.(x, z); return m == null ? SEA - (this.G.sea.surut || 0) : m; }

  // ---------- ombak ----------
  /** tinggi ombak di (x, z); am = besarnya di tempat itu */
  ombak(x, z, am) { const t = U.uTime.value; let y = 0; for (const [a, b, k, h, s] of GELOMBANG) y += h * Math.sin((x * a + z * b) * k + t * s); return y * am; }
  /** kapal naik turun, mengangguk, dan mengoleng mengikuti ombak, laju, dan belokannya */
  goyang(o, dt) {
    const D = o.D, W = o.W, v = Math.abs(o.v), m = this.air(o.x, o.z), dk = o.cam < 1000; let hy = 0, hp = 0, hr = 0; if (dk) { const [sd, dp] = this.city.sample(o.x, o.z), q = clamp((o.cam - 900) / -840, 0, 1), am = clamp(dp / 8, .12, 1) * (sd < 4 ? 1 : 0) * q * q * (3 - 2 * q) * (1 + (this.env.rain || 0)), lz = (D.l1 - D.l0) * .36, lx = D.w * .85, c = Math.cos(o.a), s = Math.sin(o.a), h = (X, Z) => this.ombak(o.x + X * c + Z * s, o.z - X * s + Z * c, am), a = h(0, lz), b = h(0, -lz), p = h(lx, 0), r = h(-lx, 0); hy = (a + b + p + r) / 4; hp = Math.atan2(a - b, 2 * lz); hr = Math.atan2(p - r, 2 * lx) * (D.w > 6 ? .5 : .8); }
    const t = U.uTime.value + o.sd * 40, ln = W.luncur ? sstep(5, 13, v) : 0, dor = o.st === 'pemain' ? (o.ac || 0) : 0; hr += Math.sin(t * .62) * .012 * (D.w > 6 ? .6 : 1.4); hr += clamp(o.w0 * v * .05 * W.ol, -.42, .42); hp += ln * (.085 - .045 * sstep(14, 28, v)) + clamp(dor * .010, -.05, .09); hy += ln * (o.jn === 'jetski' ? .16 : .26);
    const k = 9 / (1 + (D.l1 - D.l0) * .06); if (o.udara) { o.vy -= 9.8 * dt; o.y += o.vy * dt; if (o.y <= m + hy) { const i = -o.vy; o.udara = 0; o.y = m + hy; o.vy = 0; if (i > 2) this.cebar(o, i); } } else { const y0 = o.y; o.y = Math.abs(m + hy - o.y) > 6 ? m + hy : damp(o.y, m + hy, k * 1.6, dt); const vy = (o.y - y0) / Math.max(dt, .004); if (W.luncur && v > 15 && o.st === 'pemain' && (o.vn || 0) > 1.15 && vy < (o.vn || 0) - .5) { o.udara = 1; o.vy = o.vn * 1.25; } o.vn = vy; }
    o.pt = damp(o.pt, o.udara ? clamp(o.vy * .03, -.2, .16) : hp, k, dt); o.rl = damp(o.rl, hr + (o.mi || 0), k * .8, dt); o.y -= o.sk || 0;
  }
  /** hempasan air saat haluan jatuh dari puncak ombak */
  cebar(o, i) { const [x, z] = this.dunia(o, 0, o.D.l1 * .5); this.fx.splash(x, z, 2 + i * .5, .5 + i * .06, o.y); this.G.sfx.play('splash', 20, clamp(i / 9, .15, .6)); if (this.P.stir === o) this.P.shake = Math.max(this.P.shake, clamp(i * .03, 0, .35)); }

  // ---------- pengatur lalu lintas ----------
  update(dt) {
    const c = this.env.cam.position, p = this.P.pos; this.t += dt; if (this.pp.distanceTo(p) > 400) this.baru = 1; this.pp.copy(p); const jauh = p.z > -2500 && c.z > -2500; this.jauh = jauh && !this.P.stir; if (this.jauh) { for (const o of this.L) if (!o.siaga && o.st !== 'tidur') this.tidur(o); this.buih.mesh.visible = false; return; }
    const lalu = this.G.bc?.s?.kena && this.G.bc.s.psi; for (const o of this.L) {
      if (o.st === 'tidur') continue; o.cam = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z); o.t += dt; if (o.siaga && o.cam > 9000 && o.st === 'labuh') continue; if (!o.siaga && o !== this.P.stir && Math.hypot(o.x - p.x, o.z - p.z) > 5600) { this.tidur(o); continue; } if (o.hj && this.hanyut(o, dt)) { this.goyang(o, dt); continue; }
      this['s_' + o.st](o, dt); if (o.st === 'tidur') continue; if (o !== this.P.stir) { o.x += o.vx * dt; o.z += o.vz * dt; o.kem = damp(o.kem, clamp(-o.w0 / o.W.bl, -1, 1), 2, dt); this.goyang(o, dt); } if (o.hp < 60 && o.cam < 900 && Math.random() < dt * 5) this.fx.add(SMOKE, o.x + rnd(-1, 1) * o.D.w, o.y + o.D.dek + 1, o.z + rnd(-1, 1) * o.D.w, rnd(-.5, .5), rnd(2, 4), rnd(-.5, .5), rnd(2, 4), .8, rnd(3, 6), .12, .12, .12, .5);
    }
    if (lalu) this.gelombang(); if (this.baru || (this.tm = (this.tm || 0) - dt) <= 0) { this.tm = .35; let n = this.baru ? 99 : 1; for (const o of this.L) if (o.st === 'tidur' && n > 0 && this.muncul(o, this.baru)) n--; this.baru = 0; } this.rakitan(dt);
  }
  tidur(o) { if (o.hd && this.isi[o.hd] === o) this.isi[o.hd] = null; o.hd = null; o.st = 'tidur'; o.jk.length = 0; o.mesin = 0; o.hj = 0; o.sk = 0; o.hp = 100; o.hg = 0; o.mi = 0; }
  /** ledakan besar mengombang-ambingkan kapal */
  gelombang() { const s = this.G.bc.s; if (s.gd) return; const t = s.t - s.ti; for (const o of this.L) { if (o.gk === s || o.st === 'tidur') continue; const d = Math.hypot(o.x - s.x, o.z - s.z); if (d > t * 340) continue; o.gk = s; const k = s.psi(d); if (k > 9 && o !== this.P.stir) this.tenggelamkan(o); else o.rl += clamp(k * .06, 0, .4) * (o.sd > .5 ? 1 : -1); } }
  /** memilih tempat muncul di jalur sekitar pemain, di luar pandangan atau cukup jauh */
  muncul(o, baru) {
    const p = this.P.pos, c = this.env.cam, F = c.getWorldDirection(this.q1); if (o.jn === 'nelayan') return this.melaut(o, baru); if (o.st !== 'tidur') return 0; const Tr = TRAYEK[o.jn];
    if (baru || Math.random() < .25) for (const T of Tr) if (T.h) for (let h = 0; h < T.h.length; h++) { const S = SANDAR[T.h[h]]; if (!S || this.isi[T.h[h]]) continue; const d = Math.hypot(S[0] - p.x, S[1] - p.z); if (d < 1900 && (baru ? Math.random() < .7 : d > 700 && (S[0] - c.position.x) * F.x + (S[1] - c.position.z) * F.z < 0)) { this.isi[T.h[h]] = o; Object.assign(o, { tr: T, h, hd: T.h[h], arah: h === 0 ? 1 : h === T.h.length - 1 ? -1 : Math.random() < .5 ? 1 : -1, x: S[0], z: S[1], a: S[2] + (Math.random() < .5 ? PI : 0), v: 0, vx: 0, vz: 0, w0: 0, st: 'sandar', t: 0, diam: rnd(14, 46), mesin: 1 }); return 1; } }
    const Q = this.tj[o.jn].filter((q) => { const d = Math.hypot(q[0] - p.x, q[1] - p.z); return d < 4300 && d > (baru ? 120 : o.jn === 'jetski' ? 500 : 1100) && (baru || d > 2400 || (q[0] - c.position.x) * F.x + (q[1] - c.position.z) * F.z < 0) && !this.L.some((b) => b !== o && b.st !== 'tidur' && (b.x - q[0]) ** 2 + (b.z - q[1]) ** 2 < (b.D.r + o.D.r + 90) ** 2); }); if (!Q.length) return 0; const q = Q[Math.random() * Q.length | 0], T = Tr[q[2]];
    if (T.putar) { const J = JALUR[T.putar]; Object.assign(o, { tr: T, J, i: (q[4] + 1) % J.length, ps: J[q[4]], a: arahKe(J[q[4]], J[(q[4] + 1) % J.length]) }); } else { const J0 = JALUR[T.j[q[3]]], maju = (J0[q[4] + 1][0] - J0[q[4]][0]) * (p.x - q[0]) + (J0[q[4] + 1][1] - J0[q[4]][1]) * (p.z - q[1]) > 0 ? 1 : -1, ar = Math.random() < .75 ? maju : -maju; o.tr = T; o.arah = ar; o.h = ar > 0 ? q[3] : q[3] + 1; this.jalur(o); const i = ar > 0 ? q[4] + 1 : J0.length - 1 - q[4]; o.i = i; o.ps = o.J[i - 1] || [q[0], q[1]]; o.a = arahKe(o.ps, o.J[i]); }
    const nx = -Math.cos(o.a), nz = Math.sin(o.a); Object.assign(o, { x: q[0] + nx * o.off, z: q[1] + nz * o.off, v: o.W.vj * .9, w0: 0, st: 'layar', t: 0, mesin: 1, y: SEA }); o.vx = Math.sin(o.a) * o.v; o.vz = Math.cos(o.a) * o.v; return 1;
  }
  /** jalur dari tempat singgah o.h ke berikutnya menurut o.arah */
  jalur(o) { const T = o.tr, k = o.h + o.arah; if (k < 0 || k >= T.h.length) { o.arah *= -1; return this.jalur(o); } const J = JALUR[T.j[Math.min(o.h, k)]].slice(); if (o.arah < 0) J.reverse(); const S = SANDAR[T.h[k]]; if (S) J.push([S[3], S[4]]); o.J = J; o.i = 0; o.ps = null; o.tj = T.h[k] || null; o.hb = k; }
  /** kapal nelayan memilih sendiri putaran di laut sekitar pemain */
  melaut(o, baru) {
    const p = this.P.pos, C = this.city, c = this.env.cam, F = c.getWorldDirection(this.q1); for (let e = 0; e < (baru ? 14 : 5); e++) { const a = rnd(TAU), r = baru ? rnd(160, 2300) : rnd(700, 2600), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, [sd, dp] = C.sample(x, z); if (sd > -90 || dp < 2.4 || z > -7800) continue; if (this.lintasan(x, z) < 420) continue; if (!baru && r < 1500 && (x - c.position.x) * F.x + (z - c.position.z) * F.z > 0) continue; if (this.L.some((b) => b.st !== 'tidur' && (b.x - x) ** 2 + (b.z - z) ** 2 < 140 ** 2)) continue;
      const J = [[x, z]], R = rnd(160, 420), a0 = rnd(TAU); let ok = true; for (let i = 1; i < 7 && ok; i++) { const b = a0 + i / 6 * TAU, q = [x + (Math.sin(b) - Math.sin(a0)) * R, z + (Math.cos(b) - Math.cos(a0)) * R], l = J[i - 1], n = Math.ceil(R / 24), nx = (q[1] - l[1]) / R, nz = (l[0] - q[0]) / R; for (let k = 1; k <= n && ok; k++) { const X = lerp(l[0], q[0], k / n), Z = lerp(l[1], q[1], k / n), [s2, d2] = C.sample(X, Z); if (s2 > -45 || d2 < 2) ok = false; if (C.ground(X, Z) > SEA - .8) ok = false; } if (i < 6) { if (ok && this.lintasan(...q) < 170) ok = false; J.push(q); } } if (!ok) continue; // keenam sisinya diperiksa, termasuk yang menutup putaran
      if (!this.lapang(J)) continue; o.pasti = 0;
      Object.assign(o, { tr: { putar: 1 }, J, i: 1, ps: J[0], x, z, y: SEA, a: arahKe(J[0], J[1]), v: o.W.vj * .8, w0: 0, t: 0, st: Math.random() < .4 ? 'jaring' : 'layar', diam: rnd(30, 80), mesin: 1 }); o.vx = o.vz = 0; return 1; } return 0;
  }
  /** putaran J tidak menyentuh dermaga atau jembatan, yang di laut bisa hanya selebar 5 m */
  lapang(J) { const C = this.city, n = J.length; for (let i = 0; i < n; i++) { const [ax, az] = J[i], [bx, bz] = J[(i + 1) % n], L = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / L, nz = (ax - bx) / L, m = Math.ceil(L / 4); for (const s of [0, 20, -20]) for (let k = 0; k <= m; k++) if (C.ground(lerp(ax, bx, k / m) + nx * s, lerp(az, bz, k / m) + nz * s) > SEA - .8) return false; } return true; }
  /** kapal yang menempel (o.nb, dari depan()) mendesak kapal ini keluar, paling cepat m meter per detik */
  desak(o, dt, m) { if (!o.nb) return; const q = this.p1; for (const Z of [o.D.l1 * .8, 0, o.D.l0 * .8]) { [q.x, q.z] = this.dunia(o, 0, Z); const h = this.sentuh(o.nb, q, this.lebar(o.D, Z) + .4); if (h) { const g = Math.min(h.d, m * dt + h.d * .1); o.x += h.nx * g; o.z += h.nz * g; } } }
  /** putaran kapal nelayan diperiksa lagi setelah petak kotanya dimuat, karena dermaganya baru diketahui saat itu; true = kapalnya ditarik */
  pastikan(o, dt) { if (o.pasti || o.jn !== 'nelayan' || (o.cp = (o.cp || 0) - dt) > 0) return false; o.cp = .7; if (!this.city.siap(o.x, o.z, 700)) return false; if (this.lapang(o.J)) { o.pasti = 1; return false; } if (o.cam < 350) return false; this.tidur(o); return true; }
  /** jarak ke trayek kapal terdekat */
  lintasan(x, z) { let m = 1e9; for (const jn in this.tj) for (const [a, b] of this.tj[jn]) { const d = (a - x) ** 2 + (b - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); }
  /** kapal lain atau pemain di depan haluan: 0 = kosong, 1 = sangat dekat; o.hx = sisi yang kosong */
  depan(o) {
    const Fx = Math.sin(o.a), Fz = Math.cos(o.a), jr = o.D.l1 + 40 + o.v * (o.D.w > 6 ? 16 : 12); let k = 0; o.hx = 0; const cek = (x, z, r, v2) => { const dx = x - o.x, dz = z - o.z, d = dx * Fx + dz * Fz, s = dx * Fz - dz * Fx; if (d < 0 || d > jr + r) return; const lb = o.D.w * 1.2 + r + 6 + d * .07; if (Math.abs(s) > lb) return; const q = 1 - clamp((d - o.D.l1 - r) / (jr - o.D.l1), 0, 1); if (q * (v2 > o.v * .8 ? .3 : 1) > k) { k = q * (v2 > o.v * .8 ? .3 : 1); o.hx = s > 0 ? -1 : 1; } }; // s > 0: penghalang di kiri
    o.nb = null; let nd = 1e9; for (const b of this.L) if (b !== o && b.st !== 'tidur' && Math.abs(b.x - o.x) < 420 && Math.abs(b.z - o.z) < 420) { const e = Math.hypot(b.x - o.x, b.z - o.z) - b.D.r - o.D.r; if (e < nd) { nd = e; if (e < 2) o.nb = b; } const l = Math.min(b.D.r, 26), q = Math.cos(b.a - o.a) > .5 ? b.v : 0; cek(b.x, b.z, b.D.r > 26 ? b.D.w + 6 : l * .6, q); if (b.D.r > 26) for (const e of [.7, -.7]) { const [x, z] = this.dunia(b, 0, b.D.l1 * e); cek(x, z, b.D.w + 8, q); } }
    const P = this.P; if (!P.stir || P.stir.sumber !== this) { if (P.pos.y < 14 && this.city.ground(P.pos.x, P.pos.z) < SEA - 1) { const k0 = k; cek(P.pos.x, P.pos.z, P.sp.r + 3, 0); if (k > k0 && k > .3 && o.cam < 400) this.tut(o); } } return k;
  }
  tut(o) { if ((o.tk || 0) > this.t) return; o.tk = this.t + rnd(5, 9); this.G.sfx.terompet(o.W.nada, o.cam); }
  /** robot raksasa di dekatnya membuat kapal kecil menjauh */
  takut(o) { const P = this.P; if (P.manusia && !P.sakti || o.jn === 'kargo') return 0; const dx = o.x - P.pos.x, dz = o.z - P.pos.z, d = Math.hypot(dx, dz); if (d > 150 || P.pos.y > 60 || this.city.ground(P.pos.x, P.pos.z) > SEA - 1) return 0; if (o.cam < 500) this.tut(o); o.kb = Math.atan2(dx, dz); return 1 - d / 150; }

  // ---------- keadaan ----------
  s_layar(o, dt) {
    if (this.pastikan(o, dt)) return; const J = o.J, W = o.W, T = J[o.i], S = o.ps || [o.x, o.z], putar = !!o.tr.putar, akhir = !putar && o.i === J.length - 1; if (!T) { this.balik(o); return; } if (!o.ps) o.ps = S; const dx = T[0] - S[0], dz = T[1] - S[1], L = Math.hypot(dx, dz) || 1, s = ((o.x - S[0]) * dx + (o.z - S[1]) * dz) / L, sisa = L - s;
    if (akhir && o.tj && sisa < (o.D.w > 6 ? 330 : 190)) { // menunggu di luar sampai dermaganya kosong; terlalu lama menunggu, berbalik
      const S2 = SANDAR[o.tj], sepi = !this.isi[o.tj] && !this.ramai(o, S2[0], S2[1]); if (sepi && sisa < Math.max(60, o.D.l1 * 3)) { this.isi[o.tj] = o; o.hd = o.tj; this.ancang(o, S2); return; }
      if (!sepi) { o.tg = (o.tg || 0) + dt; o.v = damp(o.v, 0, .5, dt); o.w0 = damp(o.w0, 0, 1, dt); o.gas = damp(o.gas, .06, 1, dt); this.maju(o); this.depan(o); this.desak(o, dt, 6); if (o.tg > 170) { o.tg = 0; o.h = o.hb; this.balik(o); } return; } o.tg = 0;
    }
    if (sisa < Math.max(14, o.v * 3.2)) { o.ps = T; o.i++; if (putar) { o.i %= J.length; if (o.jn === 'nelayan' && Math.random() < .6) { o.st = 'jaring'; o.t = 0; o.diam = rnd(30, 85); } } else if (o.i >= J.length) { this.balik(o); return; } return; }
    const la = Math.max(26, o.v * 6 + o.D.l1), q = Math.min(L, s + la), off = o.off * (akhir && o.tj ? sstep(60, 400, sisa) : 1), tx = S[0] + dx / L * q - dz / L * off, tz = S[1] + dz / L * q + dx / L * off, k = this.depan(o), tk = this.takut(o); let ah = Math.atan2(tx - o.x, tz - o.z); if (k > .12 && o.hx) ah += o.hx * (.35 + .75 * k); if (tk) ah = o.kb; const e = angd(o.a, ah), v = W.vj * o.lj * (1 - .5 * Math.min(1, Math.abs(e))) * (1 - .8 * sstep(.35, .9, k)) * (tk ? 1.6 : 1) * (akhir && o.tj ? lerp(.55, 1, sstep(50, 420, sisa)) : 1);
    o.v = damp(o.v, v, W.a * .22, dt); o.w0 = damp(o.w0, clamp(e * 1.3, -1, 1) * W.bl * .7 * clamp(o.v / W.vj * 1.4, .3, 1), W.kem, dt); o.a += o.w0 * dt; o.gas = damp(o.gas, v / W.vj * .6, 1, dt); this.maju(o);
    this.desak(o, dt, 3);
    if (putar && (o.ck = (o.ck || 0) - dt) < 0) { o.ck = .8;  const [x, z] = this.dunia(o, 0, o.D.l1 + 8 + o.v * 4); if (this.city.ground(x, z) > SEA - .3) { J.reverse(); o.i = (J.length - o.i) % J.length; o.ps = [o.x, o.z]; } } // ada dermaga di depan: berbalik lewat titik sebelumnya
  }
  maju(o) { const f = Math.sin(o.a), g = Math.cos(o.a); o.vx = f * o.v; o.vz = g * o.v; }
  /** sampai di ujung laut lepas: putar haluan ke tempat singgah sebelumnya */
  balik(o) { o.h = o.hb ?? o.h; this.jalur(o); o.ps = [o.x, o.z]; o.st = 'layar'; }
  /** menebar jaring: hanyut pelan, mesin hampir mati */
  s_jaring(o, dt) { if (this.pastikan(o, dt)) return; o.v = damp(o.v, .35, .4, dt); o.w0 = damp(o.w0, .02 * Math.sin(this.t * .1 + o.sd * 9), .5, dt); o.a += o.w0 * dt; o.gas = damp(o.gas, .08, 1, dt); this.maju(o); if (this.takut(o) || o.t > o.diam || this.L.some((b) => b.st === 'layar' && b.D.r > 12 && Math.abs(b.x - o.x) < 260 && Math.abs(b.z - o.z) < 260 && Math.abs((o.x - b.x) * Math.cos(b.a) - (o.z - b.z) * Math.sin(b.a)) < 34 && (o.x - b.x) * Math.sin(b.a) + (o.z - b.z) * Math.cos(b.a) > 0)) { o.st = 'layar'; o.t = 0; } }
  /** lengkung halus dari tempat sekarang ke dermaga, atau dari dermaga ke jalur */
  lengkung(o, x1, z1, a1, k0, k1, a0 = o.a) { const d = Math.hypot(x1 - o.x, z1 - o.z), H0 = [o.x, o.z, Math.sin(a0) * d * k0, Math.cos(a0) * d * k0, x1, z1, Math.sin(a1) * d * k1, Math.cos(a1) * d * k1], N = 20, K = [0]; let [x, z] = [o.x, o.z], l = 0; for (let i = 1; i <= N; i++) { const p = this.di2(H0, i / N); l += Math.hypot(p[0] - x, p[1] - z); [x, z] = p; K.push(l); } return { H: H0, K, l, N }; }
  di2(q, t) { const a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = 1 - a, d = t ** 3 - t * t; return [q[0] * a + q[2] * b + q[4] * c + q[6] * d, q[1] * a + q[3] * b + q[5] * c + q[7] * d]; }
  dititik(B, f) { const s = f * B.l; let i = 1; while (i < B.N && B.K[i] < s) i++; const t = (i - 1 + (s - B.K[i - 1]) / Math.max(1e-6, B.K[i] - B.K[i - 1])) / B.N; return this.di2(B.H, clamp(t, 0, 1)); }
  /** arah dari dermaga ke laut, tegak lurus kapal yang bersandar */
  samping(S) { const n = S[2] + PI / 2, d = Math.atan2(S[3] - S[0], S[4] - S[1]); return Math.abs(angd(n, d)) < PI / 2 ? n : n + PI; }
  /** ada kapal lain yang sedang merapat atau berangkat di dekat titik ini */
  ramai(o, x, z, r = 150) { return this.L.some((b) => b !== o && (b.st === 'merapat' || b.st === 'lepas') && (b.x - x) ** 2 + (b.z - z) ** 2 < r * r); }
  /** kapal yang sedang lewat di jalur keluar dermaga kapal ini */
  dekat(o) { const S = SANDAR[o.hd]; return this.L.some((b) => b !== o && b.st === 'layar' && b.v > .6 && (b.x - S[3]) ** 2 + (b.z - S[4]) ** 2 < 120 ** 2); }
  ancang(o, S) { const ah = Math.atan2(S[0] - o.x, S[1] - o.z), a1 = S[5] || Math.abs(angd(ah, S[2])) < PI / 2 ? S[2] : S[2] + PI; o.B = this.lengkung(o, S[0], S[1], this.samping(S) + PI, .7, .42); o.a1 = a1; o.a00 = o.a; o.st = 'merapat'; o.t = 0; o.T = Math.max(7, 2 * o.B.l / Math.max(2.2, o.v)); }
  s_merapat(o, dt) { const f = clamp(o.t / o.T, 0, 1), u = 1 - (1 - f) ** 2, p = this.dititik(o.B, u), g = this.dititik(o.B, Math.min(1, u + .03)), jl = u < .96 ? Math.atan2(g[0] - p[0], g[1] - p[1]) : o.a1, a = jl + angd(jl, o.a1) * sstep(.22, .72, u), w = angd(o.a, a); this.geser(o, p, o.a + clamp(w, -o.W.bl * 1.6 * dt, o.W.bl * 1.6 * dt), dt); o.gas = .25 * (1 - f); if (f >= 1) { o.w0 = 0; o.a += angd(o.a, o.a1) * (1 - Math.exp(-dt * 1.5)); if (Math.abs(angd(o.a, o.a1)) < .02) { o.st = 'sandar'; o.t = 0; o.diam = rnd(26, 60); o.v = o.vx = o.vz = 0; o.h = o.hb; } } }
  geser(o, p, a, dt) { const d = Math.max(dt, .004), vx = (p[0] - o.x) / d, vz = (p[1] - o.z) / d; o.w0 = angd(o.a, a) / d; o.a = a; o.vx = vx; o.vz = vz; o.v = damp(o.v, vx * Math.sin(a) + vz * Math.cos(a), 6, dt); }
  s_sandar(o, dt) { o.v = o.vx = o.vz = 0; o.w0 = 0; o.gas = damp(o.gas, .06, 1, dt); if (o.t < o.diam) return; if (o.t < o.diam + 90 && (this.ramai(o, o.x, o.z) || this.dekat(o))) return; if (o.cam < 900) this.G.sfx.terompet(o.W.nada, o.cam); this.jalur(o); const S = SANDAR[o.hd], J = o.J[0], M = [S[3], S[4]], a1 = arahKe(M, J); o.B = this.lengkung(o, M[0], M[1], a1, .5, .8, this.samping(S)); o.a1 = a1; o.a00 = o.a; o.st = 'lepas'; o.t = 0; o.T = Math.max(9, 2 * o.B.l / (o.W.vj * .55), Math.abs(angd(o.a, a1)) / (o.W.bl * .55)); }
  s_lepas(o, dt) { const f = clamp(o.t / o.T, 0, 1), p = this.dititik(o.B, f * f * (1.6 - .6 * f)), a = o.a00 + angd(o.a00, o.a1) * sstep(.12, 1, f); this.geser(o, p, a, dt); o.gas = .3; if (f > .4 && o.hd) { this.isi[o.hd] = null; o.hd = null; } if (f >= 1) { o.st = 'layar'; o.v = Math.max(o.v, 1.5); o.ps = [o.x, o.z]; o.i = 0; o.t = 0; } }
  /** berlabuh atau terikat di dermaga */
  s_labuh(o, dt) { o.v = o.vx = o.vz = 0; o.w0 = 0; if (!o.ikat) o.a = o.asal[2] + Math.sin(this.t * .02 + o.sd * 9) * .22; }
  s_pemain() { }
  /** ditinggal pemain: melambat sendiri, lalu pulang setelah pemain jauh */
  s_tinggal(o, dt) { o.gas = damp(o.gas, 0, 1.2, dt); const k = Math.exp(-dt * .35); o.vx *= k; o.vz *= k; o.w0 *= Math.exp(-dt); o.a += o.w0 * dt; o.v = o.vx * Math.sin(o.a) + o.vz * Math.cos(o.a); if (Math.hypot(o.vx, o.vz) > .3) this.tahan(o, dt); o.mesin = 0; if (o.t > 90 && Math.hypot(o.x - this.P.pos.x, o.z - this.P.pos.z) > 520) this.pulang(o); }
  pulang(o) { if (o.siaga) this.kembali(o); else this.tidur(o); }
  s_tenggelam(o, dt) { const t = o.t, L = o.D.l1 - o.D.l0; o.v *= Math.exp(-dt * .5); this.maju(o); o.sk = sstep(1, 26, t) * (o.D.atas + 6 + L * .1) * (t < 26 ? 1 : 1 + (t - 26) * .1); o.mi = sstep(0, 14, t) * (o.sd > .5 ? .5 : -.5); if (o.cam < 900 && Math.random() < dt * 9 && t < 22) { const [x, z] = this.dunia(o, rnd(-1, 1) * o.D.w, rnd(o.D.l0, o.D.l1) * .8); this.fx.add(t < 9 ? SMOKE : SPRAY, x, SEA + .4, z, rnd(-.6, .6), rnd(1, 3.4), rnd(-.6, .6), rnd(1, 3), .5, rnd(1.4, 3.6), t < 9 ? .14 : .8, t < 9 ? .14 : .86, t < 9 ? .14 : .9, .5); } if (t > 46) { o.st = 'karam'; o.t = 0; } }
  s_karam(o) { o.sk = 400; o.v = o.vx = o.vz = 0; if (o.t > 30 && Math.hypot(o.x - this.P.pos.x, o.z - this.P.pos.z) > 300 || o.t > 120) { o.mi = 0; o.sk = 0; this.pulang(o); } }
  /** diseret tsunami, lalu terdampar di darat; benar selama masih hanyut */
  hanyut(o, dt) { const h = o.hj, C = this.city; if (h.m != null) { o.x += h.vx * dt; o.z += h.vz * dt; o.a += h.w * dt; h.m = null; return true; } const g = C.ground(o.x, o.z), m = SEA - (this.G.sea.surut || 0); if (g > m - o.D.sarat * .5) { o.y = damp(o.y, g + o.D.sarat * .55, 2, dt); o.rl = damp(o.rl, (o.sd > .5 ? 1 : -1) * .16, 1, dt); o.pt = damp(o.pt, .03, 1, dt); o.v = o.vx = o.vz = 0; h.kering = 1; return false; } if (o !== this.P.stir) o.hj = 0; return false; }
  /** dipanggil bencana.js tiap frame tsunami: fw = laju air */
  tsunami(bc, s, D, fw, dt) { for (const o of this.L) { if (o.st === 'tidur' || o.st === 'karam' || o.cam > 9000) continue; const m = bc.muka(o.x, o.z); if (m == null || D.H < 3.1 || s.K < .5) continue; const e = bc.jarak(o.x, o.z), b = s.arah(o.x, o.z), v = !s.tp && e < Math.min(s.X * .5, 500) ? fw * .55 : 0; if (o.hd) { this.isi[o.hd] = null; o.hd = null; } if (o !== this.P.stir) { o.hj = { m, vx: Math.cos(b) * v, vz: Math.sin(b) * v, w: .05 * v * .1 * (o.sd > .5 ? 1 : -1) }; if (o.st === 'layar' || o.st === 'sandar' || o.st === 'merapat' || o.st === 'lepas' || o.st === 'jaring') { o.st = 'tinggal'; o.t = -60; } } else { o.vx += Math.cos(b) * v * .8 * dt; o.vz += Math.sin(b) * v * .8 * dt; } } }

  // ---------- kerusakan ----------
  /** senjata dan peluru yang mengenai badan kapal */
  di(x, y, z) { if (z > -6000) return null; for (const o of this.L) { if (o.st === 'tidur' || o.st === 'karam' || o.sk > 3 || Math.abs(o.x - x) > o.D.r || Math.abs(o.z - z) > o.D.r || y > o.y + o.D.atas || y < o.y - o.D.sarat) continue; const [X, Z] = this.setempat(o, x, z); if (Z < o.D.l1 && Z > o.D.l0 && Math.abs(X) < this.lebar(o.D, Z) + .3) return o; } return null; }
  kena(p, r, k = 1) { if (p.z > -6000) return 0; let n = 0; for (const o of this.L) { if (o.st === 'tidur' || o.st === 'tenggelam' || o.st === 'karam' || p.y > o.y + o.D.atas + r) continue; const [X, Z] = this.setempat(o, p.x, p.z), D = o.D, d = Math.hypot(Math.max(0, Math.abs(X) - D.w), Math.max(0, Z - D.l1, D.l0 - Z)); if (d > r) continue; n++; o.hp -= 78 * k * (1 - d / r * .6) / o.W.kuat; o.rl += rnd(-.12, .12) / o.W.kuat; if (o.hp <= 0) this.tenggelamkan(o); } return n; }
  /** kapal karam; awaknya pindah ke rakit penyelamat, pemain melompat ke air */
  tenggelamkan(o) {
    if (o.st === 'tenggelam' || o.st === 'karam' || o.st === 'tidur') return; const pm = this.P.stir === o; this.fx.boom(this.p1.set(o.x, o.y + o.D.dek + 1, o.z), 5 + o.D.w, .8, [1, .6, .25]); this.G.sfx.play('explode', o.cam * .4); if (o.hd) { this.isi[o.hd] = null; o.hd = null; } o.st = 'tenggelam'; o.t = 0; o.hg = 1; o.hp = 0; o.mesin = 0; o.udara = 0;
    if (!pm && o.jn !== 'jetski' && this.rk.length < 4) { const [x, z] = this.dunia(o, o.D.w + 5, 0); this.rk.push({ jn: 'rakit', D: KAPAL.rakit, W: WATAK.rakit, x, z, y: SEA, a: rnd(TAU), v: 0, w0: .05, pt: 0, rl: 0, sd: Math.random(), t: 0, st: 'rakit', vx: rnd(-.6, .6), vz: rnd(-.6, .6), cam: 0 }); this.G.once('rakit', 40, () => this.G.ui.toast('Awak kapal selamat', 'Mereka pindah ke rakit penyelamat')); } if (pm) this.G.ambil.turun();
  }
  rakitan(dt) { const c = this.env.cam.position; for (const k of this.rk) { k.t += dt; k.cam = Math.hypot(k.x - c.x, k.z - c.z); k.x += k.vx * dt; k.z += k.vz * dt; k.a += k.w0 * dt; this.goyang(k, dt); } this.rk = this.rk.filter((k) => k.t < 90 || k.cam < 160 && k.t < 240); }

  // ---------- tabrakan ----------
  /** badan kapal menahan orang, kendaraan, robot, dan kapal lain */
  dorong(p, r, y0, y1, diri) {
    if (p.z > -6000) return null; let b = null; for (const o of this.L) { if (o === diri || o.st === 'tidur' || o.st === 'karam' || o === this.P.stir && !diri || y0 > o.y + o.D.y1 || y1 < o.y - o.D.sarat) continue; const h = this.sentuh(o, p, r); if (h && (!b || h.d > b.d)) b = h; } return b;
  }
  /** lingkaran p berjari-jari r melawan lambung kapal o: arah keluar dan dalamnya */
  sentuh(o, p, r) {
    const D = o.D, dx = p.x - o.x, dz = p.z - o.z, R = D.r + r + 2; if (dx * dx + dz * dz > R * R) return null; const [X, Z] = this.setempat(o, p.x, p.z), w = this.lebar(D, clamp(Z, D.l0, D.l1)), ez = Z > D.l1 ? Z - D.l1 : Z < D.l0 ? Z - D.l0 : 0, ex = Math.abs(X) > w ? X - Math.sign(X) * w : 0, d = Math.hypot(ex, ez); if (d >= r) return null; let nx, nz, dp; if (d > 1e-4) { nx = ex / d; nz = ez / d; dp = r - d; } else { const a = w - Math.abs(X), c = Math.min(D.l1 - Z, Z - D.l0); if (a < c) { nx = Math.sign(X || 1); nz = 0; dp = a + r; } else { nx = 0; nz = D.l1 - Z < Z - D.l0 ? 1 : -1; dp = c + r; } } const c = Math.cos(o.a), s = Math.sin(o.a); return { nx: nx * c + nz * s, nz: -nx * s + nz * c, d: dp, o };
  }
  /** daratan, dermaga, atau air yang terlalu dangkal untuk kapal ini */
  dangkal(o, x, z) { const C = this.city, g = C.ground(x, z), m = this.air(x, z); return g > m - Math.min(1.15, .35 + o.D.sarat * .3); }
  /** menahan kapal di dinding dermaga, bangunan, karang, dan kapal lain; mengembalikan laju benturan */
  tahan(o, dt) {
    const D = o.D, C = this.city, q = this.q1, n = Math.max(2, Math.ceil((D.l1 - D.l0) / (D.w * 1.9))), y0 = o.y, y1 = o.y + Math.min(D.atas, 9); let pukul = 0, hx = 0, hz = 0; const geser = (nx, nz, d, arm) => { o.x += nx * d; o.z += nz * d; const i = -(o.vx * nx + o.vz * nz); if (i > 0) { o.vx += nx * i * 1.12; o.vz += nz * i * 1.12; const t = (Math.cos(o.a) * nx - Math.sin(o.a) * nz) * Math.sign(arm) * i / (D.l1 - D.l0); o.w0 += clamp(t, -.25, .25); if (i > pukul) { pukul = i; hx = q.x - nx * D.w; hz = q.z - nz * D.w; } } };
    for (let i = 0; i < n; i++) { const Z = lerp(D.l1 - D.w * .55, D.l0 + D.w * .8, i / (n - 1)), r = Math.max(.35, this.lebar(D, Z)); [q.x, q.z] = this.dunia(o, 0, Z); q.y = y0; for (const h of C.push(q, r, y0, y1, .25)) { geser(h.nx, h.nz, h.d, Z); q.x += h.nx * h.d; q.z += h.nz * h.d; } for (const h of C.pilar(q, r, y0)) { geser(h.nx, h.nz, h.d, Z); q.x += h.nx * h.d; q.z += h.nz * h.d; } const h = this.dorong(q, r, y0, y1, o) || this.G.udara.dorong(q, r, y0, y1); if (h) { geser(h.nx, h.nz, h.d, Z); if (h.o?.sumber === this && h.o.st === 'layar') { h.o.x -= h.nx * h.d * .5; h.o.z -= h.nz * h.d * .5; } } }
    for (const [X, Z] of [[0, D.l1 * .92], [D.w * .8, D.l1 * .45], [-D.w * .8, D.l1 * .45], [D.w * .9, 0], [-D.w * .9, 0], [D.w * .85, D.l0 * .9], [-D.w * .85, D.l0 * .9]]) for (let e = 0; e < 8; e++) { [q.x, q.z] = this.dunia(o, X, Z); if (!this.dangkal(o, q.x, q.z)) break; let nx = 0, nz = 0; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, R = 2.5 + e * 1.5, s = this.dangkal(o, q.x + Math.cos(a) * R, q.z + Math.sin(a) * R) ? -1 : 1; nx += Math.cos(a) * s; nz += Math.sin(a) * s; } const l = Math.hypot(nx, nz); if (l < .1) { const w = angd(0, Math.atan2(o.x - q.x, o.z - q.z)); nx = Math.sin(w); nz = Math.cos(w); } else { nx /= l; nz /= l; } geser(nx, nz, .35, Z); o.kd = this.t; o.kr = C.ground(q.x, q.z) < SEA + .35; }
    if (pukul > 1.6) this.benturan(o, pukul, hx, hz); return pukul;
  }
  benturan(o, i, x, z) { if ((this.bT || 0) > this.t) return; this.bT = this.t + .3; const P = this.P, G = this.G, y = o.y + o.D.dek * .7; G.sfx.play('hit', clamp(o.cam * .4 - i * 3, 0, 90), clamp(i / 12, .15, 1)); G.fx.sparks(x, y, z, 4 + i | 0, 5 + i * .4, [1, .75, .4]); G.fx.splash(x, z, 1.5 + i * .3, .5 + i * .05, o.y); if (P.stir === o) P.shake = Math.max(P.shake, clamp(i * .035, .05, .6)); if (i > 5) { o.hp -= (i - 4) * 4.5 / o.W.kuat; G.fx.chunks(x, y, z, Math.min(16, i | 0), 6 + i * .2, .3); if (o.hp <= 0) this.tenggelamkan(o); } }

  // ---------- sumber untuk ambil.js ----------
  /** kapal terdekat yang bisa dinaiki dari dermaga, pantai, atau saat berenang di sampingnya */
  cari(P) {
    const p = P.pos; if (p.z > -6000 || P.mode !== 'ground' && P.mode !== 'swim') return null; let b = null; for (const o of this.L) { if (o.st === 'tidur' || o.st === 'tenggelam' || o.st === 'karam' || Math.hypot(o.vx, o.vz) > 3.6) continue; const D = o.D, dx = o.x - p.x, dz = o.z - p.z, R = D.r + 5; if (dx * dx + dz * dz > R * R || p.y > o.y + D.dek + 4.5 || p.y < o.y - 4) continue; const [X, Z] = this.setempat(o, p.x, p.z), zc = clamp(Z, D.l0, D.l1), w = this.lebar(D, zc), jr = Math.hypot(Math.max(0, Math.abs(X) - w), Z - zc) - .5; if (jr < 2.3 && (!b || jr < b.jr)) { b = { k: o, jr }; const [nx, nz] = this.dunia(o, clamp(X, -w, w), clamp(zc, D.l0 * .8, D.l1 * .8)); o.nx = nx; o.nz = nz; o.ny = Math.max(p.y + 1.5, o.y + 1.2); } } return b;
  }
  naik(P, o) {
    if (o.hd && this.isi[o.hd] === o) this.isi[o.hd] = null; const jet = o.jn === 'jetski'; o.tk2 = 0; if (!jet) for (const s of [1, -1]) { const [x, z] = this.dunia(o, (o.D.w + 1.6) * s, 0); if (this.city.pijak(x, z, 3, .2) > SEA + .3) { o.tk2 = 2.6; o.sisi = -s; } } Object.assign(o, { hd: null, st: 'pemain', t: 0, mesin: 1, hj: 0, udara: 0, mi: 0, gas: 0 }); P.ride = jet; P.m.mesh.visible = jet; P.vel.set(0, 0, 0); P.mode = 'ground'; P.filmT = P.waveT = 0; P.pay = null; if (P.km === 2) P.km = 0; P.cam.snap = 0; P.cam.yaw = o.a; P.cam.pitch = .2; P.rpm = .2; this.G.ambil.nada = o.W.nada; this.G.sfx.play(jet ? 'motor' : 'pintu'); if (!jet) this.G.sfx.play('motor'); const t = this.G.ui.touch;
    this.G.once('k' + o.jn, 600, () => this.G.ui.toast(o.D.nama, jet || o.jn === 'cepat' ? (t ? 'Dorong analog untuk melaju, tahan Ngebut di laut terbuka' : 'W melaju, A dan D membelok, Shift ngebut') : t ? 'Dorong analog ke depan. Kapal besar butuh waktu untuk berhenti' : 'W maju, S mundur, A dan D kemudi. Kapal besar butuh waktu untuk berhenti', 1));
  }
  minta() { this.G.ambil.turun(); }
  /** turun: ke dermaga atau pantai kalau ada di samping kapal, kalau tidak ke air */
  lepas(P, o) {
    const C = this.city, D = o.D, q = this.p1; this.G.udara.kok.sembunyi(); P.yaw = o.a; if (P.km === 2) P.km = 0; const tegak = o.st === 'tenggelam'; let ok = null; const [X0, Z0] = [0, clamp(this.setempat(o, P.cam.t?.x ?? o.x, P.cam.t?.z ?? o.z)[1], D.l0 * .6, D.l1 * .6)]; void X0;
    for (const jr of [1, 2, 3, 4.2]) { for (const f of [0, .3, -.3, .6, -.6, .85, -.85]) { for (const s of [1, -1]) { const Z = clamp(Z0 + f * D.l1, D.l0, D.l1), [x, z] = this.dunia(o, (this.lebar(D, Z) + jr) * s, Z), y = C.pijak(x, z, o.y + 3.4, .1); if (y < this.air(x, z) + .3 || y > o.y + D.dek + 3.2) continue; if (C.push(q.set(x, y, z), .34, y, y + 1.7, .5).length || C.houseAt(x, z, y + 1, .3) || this.dorong(q, .3, y, y + 1.7)) continue; ok = [x, y, z]; break; } if (ok) break; } if (ok) break; }
    if (ok) { P.pos.set(...ok); P.mode = 'ground'; } else { const s = tegak ? 3 : 1.2, [x, z] = this.dunia(o, -(D.w + s), 0); P.pos.set(x, this.air(x, z) - .4, z); P.mode = 'swim'; this.fx.splash(x, z, 2.2, .7, this.air(x, z)); P.sfx.play('splash', 0, .5); } P.vel.set(0, 0, 0); P.spd = 0; if (o.st === 'pemain') { o.st = 'tinggal'; o.t = 0; o.mesin = 0; }
  }
  /** teleport sambil mengemudi: kapal ikut kalau ada laut di dekat tujuan, kalau tidak ditinggal */
  pindah(P, o) {
    const C = this.city, p = P.pos, D = o.D; for (let r = 0; r < 1100; r += 30) for (let i = 0; i < Math.max(1, r / 14); i++) { const a = i / Math.max(1, r / 14) * TAU, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, [sd, dp] = C.sample(x, z); if (sd > -(D.r * .7 + 14) || dp < 1.6 || C.ground(x, z) > SEA - 1 || this.dorong(this.p1.set(x, 0, z), D.r * .7, -2, 4, o)) continue; Object.assign(o, { x, z, a: r ? Math.atan2(p.x - x, p.z - z) + PI : P.yaw, vx: 0, vz: 0, v: 0, w0: 0, gas: 0, y: SEA, udara: 0 }); o.jk.length = 0; P.pos.set(x, o.y, z); P.yaw = o.a; P.cam.yaw = o.a; P.cam.pitch = .2; P.mode = 'ground'; P.cam.snap = 1; return; }
    P.stir = null; this.G.ambil.pulih(); this.pulang(o);
  }
  klakson(P, o) { this.G.sfx.terompet(o.W.nada, 0); for (const b of this.L) if (b !== o && (b.st === 'layar' || b.st === 'jaring') && Math.hypot(b.x - o.x, b.z - o.z) < 160) { b.off += b.off > 0 ? 12 : 8; if (b.st === 'jaring') b.t = b.diam; } }
  jalan(P, o, dt) {
    const K = P.key, W = o.W, D = o.D, c = P.cam, jet = o.jn === 'jetski'; let ix = clamp((K.d ? 1 : 0) - (K.a ? 1 : 0) + P.tm.x, -1, 1), iy = clamp((K.w ? 1 : 0) - (K.s ? 1 : 0) + P.tm.y, -1, 1), rem = !!K.space, bst = !!K.shift; if (P.on.show?.()) { ix = iy = 0; rem = bst = false; } if (o.st !== 'pemain') { P.stir = null; this.G.ambil.pulih(); return; } o.mesin = 1;
    const Fx = Math.sin(o.a), Fz = Math.cos(o.a); let f = o.vx * Fx + o.vz * Fz, l = -o.vx * Fz + o.vz * Fx; const f0 = f, vm = W.vm * (bst ? 1 : .62), tg = rem ? 0 : iy > 0 ? iy * (bst ? 1.25 : .85) : iy * .45; o.gas = damp(o.gas, tg, W.tuas, dt); const da = o.udara ? 0 : o.gas * W.a, ht = W.a * (bst ? 1.25 : .85) / (vm * vm); f += (da - ht * f * Math.abs(f) - f * .02) * dt; if (rem || iy < 0 && f > 0) f = damp(f, 0, .5 + W.a * .10, dt); if (!iy) f *= Math.exp(-dt * (.05 + W.a * .03)); l *= Math.exp(-dt * W.sl * (o.udara ? .1 : 1)); if (o.tk2 > 0) { o.tk2 -= dt; l = damp(l, -o.sisi * 1.5, 3, dt); } o.ac = damp(o.ac || 0, (f - f0) / Math.max(dt, .004), 3, dt);
    const kf = clamp(f / (W.vj * .5), -1, 1), wt = -ix * W.bl * (Math.abs(kf) * (1 - .3 * sstep(.6, 1, Math.abs(f) / W.vm)) * (kf < 0 ? -1 : 1) + .26 * (1 - Math.abs(kf))); o.w0 = damp(o.w0, o.udara ? o.w0 : wt, W.kem, dt); o.kem = damp(o.kem, ix, 5, dt); o.vx = Fx * f - Fz * l; o.vz = Fz * f + Fx * l; o.a += o.w0 * dt;
    const n = Math.max(1, Math.min(6, Math.ceil(Math.hypot(o.vx, o.vz) * dt / Math.max(.5, D.w * .5)))); for (let i = 0; i < n; i++) { o.x += o.vx * dt / n; o.z += o.vz * dt / n; this.tahan(o, dt); if (P.stir !== o) return; } o.v = o.vx * Math.sin(o.a) + o.vz * Math.cos(o.a); if (o.kd > this.t - .1 && o.kr && Math.abs(f0) > 2) this.G.once('dangkal', 12, () => this.G.ui.toast('Airnya terlalu dangkal', 'Putar haluan ke air yang lebih dalam')); this.goyang(o, dt);
    P.pos.set(o.x, o.y, o.z); P.yaw = o.a; P.spd = Math.hypot(o.vx, o.vz); P.vel.set(o.vx, 0, o.vz); P.mode = 'ground'; P.floor = o.y; P.roofed = false; P.en = clamp(P.en + dt * 14, 0, 100); P.boost = bst && iy > 0; P.gas = Math.min(1, Math.abs(o.gas)); P.rpm = damp(P.rpm || 0, .14 + .62 * Math.min(1, Math.abs(o.v) / W.vm) + .2 * Math.min(1, Math.abs(o.gas)) + (o.udara ? .22 : 0), 5, dt); P.wet = false;
    const m = P.m; this.matriks(o); if (jet) { m.mesh.visible = true; const S = this.p1.set(0, .16, -.42).applyMatrix4(this.M); m.root.position.copy(S); m.root.rotation.set(0, o.a, 0); m.update(dt, { ...rasa(P, 1.6), vy: 0, giat: 0, v: P.spd, mode: 'ground', ride: true, turn: 0, film: false, wave: false, toleh: clamp(angd(o.a, c.yaw), -1, 1) * .6, dongak: 0 }); m.steps.length = 0; m.root.rotation.set(-o.pt, o.a, o.rl); m.root.updateMatrixWorld(true); } else { m.mesh.visible = false; m.root.position.copy(P.pos); }
    if (P.km === 2 && D.mata) { const cam = this.env.cam, yw = angd(o.a, c.yaw) * .9; cam.position.set(...D.mata).applyMatrix4(this.M); cam.quaternion.copy(this.Q).multiply(this.Q2 ||= new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), PI)); cam.rotateY(yw); cam.rotateX(-c.pitch * .7); if (cam.fov !== 64) { cam.fov = 64; cam.updateProjectionMatrix(); } c.fov = 64; this.env.speedFx = 0; P.under = false; cam.updateMatrixWorld(); if (U.uTime.value - (P.lk ?? -9) > 1.2) { c.yaw += angd(c.yaw, o.a) * (1 - Math.exp(-dt * 2.4)); c.pitch = damp(c.pitch, .06, 1.6, dt); } this.G.udara.kok.taruh(o, o.jn === 'cepat' ? 'cepat' : 'kapal', this.M, D.mata, dt, { laut: 1, v: P.spd, a: o.a, x: o.x, z: o.z, pt: o.pt, rl: o.rl, gas: Math.min(1, Math.abs(o.gas)), kemudi: o.kem, dalam: Math.max(0, this.air(o.x, o.z) - this.city.ground(o.x, o.z)), tuju: this.tujuan(o), batas: o.kd > this.t - 1.5 || -this.city.ground(...this.dunia(o, 0, D.l1 + 12 + P.spd * 3)) < 2.4 ? 'DANGKAL' : '' }); return; }
    this.G.udara.kok.sembunyi(); if (P.km === 2) P.km = 0; const p = P.pos.y; P.pos.y = damp(this.ky ?? p, p, 5, dt); if (Math.abs(P.pos.y - p) > 3) P.pos.y = p; this.ky = P.pos.y; kejar(P, dt, o, { l: (D.l1 - D.l0) / 2, h: D.atas * .5, jauh: D.jauh, mata: Math.min(D.atas * .6, 14), cepat: W.vm, tunduk: jet ? .16 : .2 }); P.pos.y = p;
  }
  /** pelabuhan terdekat untuk peta di ruang kemudi */
  tujuan(o) { let b = null, d = 1e12; for (const [k, n] of [['ancol1', 'Ancol'], ['angke1', 'Muara Angke'], ['priok', 'Tanjung Priok'], ['bidadari', 'P. Bidadari'], ['untung', 'Untung Jawa'], ['tidung', 'P. Tidung'], ['pramuka', 'P. Pramuka'], ['harapan', 'P. Harapan'], ['sepa', 'P. Sepa']]) { const S = SANDAR[k], e = (S[3] - o.x) ** 2 + (S[4] - o.z) ** 2; if (e < d && e > 14400) { d = e; b = [n, S[3], S[4]]; } } return b; }

  // ---------- gambar ----------
  matriks(o) { return this.M.compose(this.p1.set(o.x, o.y, o.z), this.Q.setFromEuler(this.E.set(-o.pt, o.a, o.rl)), this.s1); }
  gambar(dt) {
    const A = this.ar, K = A.kelip, c = this.env.cam.position, nt = U.uNight.value, tm = U.uTime.value, W = this.p1, Pk = this.P.stir; if (this.jauh) return; const buih = []; const satu = (o) => {
      const D = o.D, d = Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z); if (d > Math.min(13000, D.r * 230 + 500) || o.st === 'tidur' || o.st === 'karam') return; const M = this.matriks(o), lampu = !o.hg && (o.mesin || o.st === 'sandar' || o.st === 'layar' || o.st === 'jaring' || o.sd < .7) ? 1 : 0; A.taruh(o.jn, M, o.w || CAT.rakit[0], [0, 1, 0, lampu * (o.jn === 'nelayan' ? nt : .8)], [0, 0, o.kem || 0, o.hg]); if (d < 1500 && Math.hypot(o.vx || 0, o.vz || 0) > 1.2 && !o.udara) buih.push([d, o]);
      if (o.st === 'rakit') { if (nt > .2 && tm % 1.6 < .3) { W.set(0, 1.7, 0).applyMatrix4(M); K.tambah(W.x, W.y, W.z, .1, [1, .9, .7], 5 * nt); } return; } if (o.hg) return; const nl = (q, r, w, k) => { W.set(q[0], q[1], q[2]).applyMatrix4(M); K.tambah(W.x, W.y, W.z, r, w, k); };
      if (nt > .12 && lampu && D.hij) { const k = .4 + nt * 2.4, r = D.w > 6 ? .22 : .09; nl(D.hij, r, [.05, 1, .3], k); nl(D.mer, r, [1, .05, .03], k); nl(D.tiang, r * 1.2, [1, .96, .88], k * 1.3); nl(D.bur, r, [1, .96, .9], k * .8); if (o.jn === 'nelayan' && d < 5000) for (const s of [1.4, -1.4]) for (const z of [2, -.3]) nl([s, 3.2, z], .16, [.86, 1, .92], 5.5 * nt); if (o.jn === 'kargo') for (const z of [58, 20, -20, -42]) nl([0, z > 50 ? 19 : 25.6, z], .3, [1, .86, .62], 5 * nt); if (o.jn === 'pinisi') for (const q of [[0, 8.4, 7.4], [0, 9, -4], [0, 6.2, -7]]) nl(q, .12, [1, .8, .5], 3 * nt); }
      if (d < 700 && o.mesin && this.t > (o.at || 0)) { o.at = this.t + (D.w > 6 ? .16 : .3); if (D.asap && o.gas > .03) { W.set(...D.asap).applyMatrix4(M); const s = D.w > 6 ? 2.4 : 1, a = angin.di(W.x, W.y, W.z, this.wd ||= [0, 0, 0]); this.fx.add(SMOKE, W.x, W.y, W.z, (o.vx || 0) * .4 + a[0] * .5, rnd(1.6, 2.6), (o.vz || 0) * .4 + a[2] * .5, rnd(3, 5) * (s > 1 ? 1.3 : 1), .35 * s, rnd(2, 3.4) * s, .17, .17, .18, .10 + .14 * o.gas); } }
      const v = Math.abs(o.v || 0); if (d < 420 && v > 5 && !o.udara) for (let i = this.fx.n(dt * v * (o.W.luncur ? 2.1 : .7)); i--;) { const s = Math.random() < .5 ? 1 : -1, z = D.l1 * rnd(.12, .55), Fx = Math.sin(o.a), Fz = Math.cos(o.a), [x, zz] = this.dunia(o, s * this.lebar(D, z), z), q = v * .1 + .8; this.fx.add(SPRAY, x, this.air(x, zz) + .25, zz, Fz * s * q * rnd(.8, 1.7) + Fx * v * .35, rnd(.8, 1.4) + v * .07, -Fx * s * q * rnd(.8, 1.7) + Fz * v * .35, rnd(.4, .9), .22, rnd(.6, 1.2) + D.w * .16, .82, .87, .90, .42); }
      if (Pk === o && o.W.luncur && v > 9 && !o.udara) for (let i = this.fx.n(dt * v * 1.4); i--;) { const [x, zz] = this.dunia(o, rnd(-.5, .5) * D.w, D.l0); this.fx.add(SPRAY, x, this.air(x, zz) + .2, zz, o.vx * .5 + rnd(-1, 1), rnd(1.2, 2.4) + v * .10, o.vz * .5 + rnd(-1, 1), rnd(.4, .9), .2, rnd(.7, 1.5), .84, .88, .91, .4); }
    }; for (const o of this.L) satu(o); for (const o of this.rk) satu(o); buih.sort((a, b) => a[0] - b[0]); this.buih.susun(buih.slice(0, this.buih.N).map((e) => e[1]), this, dt); for (const o of this.L) if (o.st !== 'tidur' && o.v !== undefined) this.jejak(o, dt);
  }
  /** riwayat letak buritan untuk jejak buih */
  jejak(o, dt) { if (o.cam > 1500) { if (o.jk.length) o.jk.length = 0; return; } const D = o.D, [x, z] = this.dunia(o, 0, D.l0), J = o.jk, a = J[0], v = Math.hypot(o.vx, o.vz), j = Math.max(1.6, (D.l1 - D.l0) * .22, v * .32); for (const q of J) q[4] += dt; if (!a || Math.hypot(x - a[0], z - a[1]) > j) { if (a && Math.hypot(x - a[0], z - a[1]) > 60) J.length = 0; J.unshift([x, z, Math.sin(o.a), Math.cos(o.a), 0, clamp(v / 9, .15, 1.3)]); if (J.length > H) J.length = H; } }
}

/** buih di sekeliling lambung, gelombang haluan, dan jejak baling-baling di belakang kapal: satu jala untuk semua kapal */
class Buih {
  constructor(env, city) {
    const N = this.N = 12, B = this.B = 6, R = this.R = B + H, V = N * R * 2; this.p = new Float32Array(V * 3); this.d = new Float32Array(V * 4); const ix = []; for (let n = 0; n < N; n++) for (let i = 0; i + 1 < R; i++) { const a = (n * R + i) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aB', new THREE.BufferAttribute(this.d, 4).setUsage(THREE.DynamicDrawUsage)); g.setIndex(ix); this.g = g;
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, uMk: this.mk = { value: SEA } }, transparent: true, depthWrite: false, side: 2, vertexShader: UNI + city.GY + `attribute vec4 aB;uniform float uMk;varying vec4 vB;varying vec3 vWPos;
      void main(){vec3 w=position;vec4 g=gS(w.xz);float L=length(w.xz-cameraPosition.xz);float am=clamp(g.y/8.,.12,1.)*step(g.x,4.)*smoothstep(900.,60.,L)*(1.+uWet);float t=uTime,y=0.;vec2 q=w.xz;
      #define GB(D,K,H,S) y+=H*sin(dot(q,D)*K+t*S);
      GB(vec2(.8,.6),.055,.42,.75)GB(vec2(-.5,.86),.09,.26,1.0)GB(vec2(.98,-.17),.17,.13,1.5)GB(vec2(.3,-.95),.31,.07,2.1)
      w.y=uMk+y*am+.05;vB=aB;vWPos=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);gl_Position.z-=1.2*(.014+.34/max(gl_Position.w,1.));}`,
      fragmentShader: UNI + NOISE + SKYF + FOG + `varying vec4 vB;varying vec3 vWPos;
      void main(){vec2 w=vWPos.xz;float u=vB.x/max(vB.z,.01),x=abs(u)*vB.z,s=vB.y,k=vB.w;float px=length(fwidth(w)),a1=texture2D(uNoise,w*.11+uTime*.012).r,a2=texture2D(uNoise,w*.37-uTime*.02).g,a3=mix(texture2D(uNoise,w*1.25+uTime*vec2(.05,-.03)).r,.5,smoothstep(.15,.5,px)),a4=mix(texture2D(uNoise,w*3.4-uTime*.04).g,.5,smoothstep(.05,.18,px)),n=clamp((a1*.22+a2*.26+a3*.30+a4*.22-.5)*2.3+.5,0.,1.);
        float tepi=smoothstep(1.,.90,abs(u))*smoothstep(.62,.92,abs(u))*exp(-s*.020);float tengah=smoothstep(1.,.25,abs(u)*(1.+s*.012))*exp(-s*.017);float fo=(tepi*.9+tengah*1.05)*k;float cv=clamp(fo*.80,0.,.93);fo=smoothstep(1.-cv,1.-cv+.30,n)*(.30+.62*cv)*smoothstep(0.,.12,cv);
        if(fo<.01)discard;float sh=bayang(vWPos,vec3(0.),1.);vec3 c=vec3(.66+.22*n)*(uSunCol*.3*sh*max(uSunDir.y,.15)+uHor*.7);c=applyFog(c,vWPos);float L=length(cameraPosition-vWPos);gl_FragColor=vec4(c,fo*smoothstep(1500.,1000.,L));}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; env.scene.add(this.mesh);
  }
  susun(L, S) {
    const { p, d, B, R } = this; this.mesh.visible = L.length > 0; if (!L.length) return; this.mk.value = SEA - (S.G.sea.surut || 0); L.forEach((o, n) => {
      const D = o.D, v = Math.hypot(o.vx, o.vz), k = clamp(v / (o.W.vj * .8), .2, 1.25), pj = D.l1 - D.l0; let i = n * R * 2; const tulis = (x, z, ax, az, w, s, q) => { for (const e of [1, -1]) { p[i * 3] = x + az * w * e; p[i * 3 + 1] = 0; p[i * 3 + 2] = z - ax * w * e; d[i * 4] = w * e; d[i * 4 + 1] = s; d[i * 4 + 2] = w; d[i * 4 + 3] = q; i++; } }, sn = Math.sin(o.a), cs = Math.cos(o.a);
      for (let b = 0; b < B; b++) { const f = b / (B - 1), Z = D.l1 * .96 - (D.l1 * .96 - D.l0) * f; tulis(o.x + sn * Z, o.z + cs * Z, sn, cs, S.lebar(D, Z) * .92 + .2 + f * pj * .10 * k, f * 4, k * (.35 + .65 * f)); } const w0 = D.w * .92 + .2 + pj * .10 * k; let s = 4, px = o.x + sn * D.l0, pz = o.z + cs * D.l0; for (let j = 0; j < H; j++) { const q = o.jk[j]; if (q) { s += Math.hypot(q[0] - px, q[1] - pz); px = q[0]; pz = q[1]; tulis(q[0], q[1], q[2], q[3], w0 + (s - 4) * .15 * Math.min(1, q[5] + .3), s * 9 / (6 + v), q[5] * k * (1 - j / H) * (1 - sstep(16, 26, q[4]))); } else tulis(px, pz, sn, cs, .01, 999, 0); }
    }); this.g.setDrawRange(0, L.length * (R - 1) * 6); this.g.attributes.position.needsUpdate = this.g.attributes.aB.needsUpdate = true;
  }
}
