// Naik KRL, MRT, dan LRT sebagai orang: menunggu di peron, masuk saat pintunya terbuka, berjalan di dalam gerbong, lalu turun di stasiun mana pun.
// Penumpang menempel pada kereta sungguhan dari sepur.js, jadi jadwalnya sama untuk semua pemain. Bagian dalam gerbong hanya dibuat untuk tiga gerbong di sekitar pemain.
import * as THREE from 'three';
import { U, std, clamp, damp, sstep, angd } from './shared.js';
import { STASIUN } from './petarel.js';
import { BADAN } from './kereta.js';
import { PERON, TP, CELAH } from './stasiun.js';
import { Figuran, acak } from './figuran.js';
import { rasa } from './hidup.js';
const V3 = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, KEPALA = .20;
/** nama yang dilihat pemain, dan pintu di sepanjang gerbong */
export const JENIS_KERETA = { krl: { n: 'KRL', pintu: [-7.35, -2.45, 2.45, 7.35], kursi: [.46, .035, .05], lantai: [.17, .18, .19] }, mrt: { n: 'MRT', pintu: [-7.35, -2.45, 2.45, 7.35], kursi: [.03, .16, .40], lantai: [.21, .22, .235] }, lrt: { n: 'LRT', pintu: [-5.25, 0, 5.25], kursi: [.50, .05, .06], lantai: [.20, .20, .21] }, lrtj: { n: 'LRT', pintu: [-5.6, 0, 5.6], kursi: [.62, .20, .03], lantai: [.20, .20, .21] } };
const menit = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}.${String(s % 60).padStart(2, '0')}`; };

// ---------- bagian dalam gerbong ----------
/** kumpulan kotak dan batang berwarna. g: 0 diam, 1 daun pintu kanan ke +z, 2 daun pintu kiri; tandanya arah bergeser. e: kuat cahaya sendiri */
class Susun {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }
  muka(q, n, c, e, g) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[i]); this.n.push(...n); this.c.push(...c, e); this.g.push(g); } }
  kotak(x0, x1, y0, y1, z0, z1, c, e = 0, g = 0) {
    this.muka([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c, e, g); this.muka([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c, e, g); this.muka([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c, e, g); this.muka([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c, e, g); this.muka([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c, e, g); this.muka([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c, e, g);
  }
  /** batang segi enam dari a ke b */
  batang(a, b, r, c) { const d = new V3(...b).sub(new V3(...a)).normalize(), u = Math.abs(d.y) > .9 ? new V3(1, 0, 0) : new V3(0, 1, 0), s = u.clone().cross(d).normalize(), t = d.clone().cross(s), T = (P, k) => { const w = k * PI / 3; return [P[0] + (s.x * Math.cos(w) + t.x * Math.sin(w)) * r, P[1] + (s.y * Math.cos(w) + t.y * Math.sin(w)) * r, P[2] + (s.z * Math.cos(w) + t.z * Math.sin(w)) * r]; }; for (let k = 0; k < 6; k++) { const w = (k + .5) * PI / 3; this.muka([T(a, k), T(a, k + 1), T(b, k + 1), T(b, k)], [s.x * Math.cos(w) + t.x * Math.sin(w), s.y * Math.cos(w) + t.y * Math.sin(w), s.z * Math.cos(w) + t.z * Math.sin(w)], c, 0, 0); } }
  geo() { const g = new THREE.BufferGeometry(), A = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); A('position', this.p, 3); A('normal', this.n, 3); A('aC', this.c, 4); A('aG', this.g, 1); return g; }
}
export const UKUR_DALAM = Object.fromEntries(Object.entries(BADAN).map(([j, B]) => [j, { w: B.w - .09, y: B.y0 + .05, a: B.yt - .40, l: B.p - .05, pj: B.pj }]));
const WB = 2.00, WT = 2.86;
function dalam(j) {
  const J = JENIS_KERETA[j], { w: W, y: fy, a: cy, l: L } = UKUR_DALAM[j], S = new Susun(), dd = [.70, .71, .69], pt = [.62, .635, .63], bj = [.55, .57, .59], gl = [.06, .065, .07], D = J.pintu, E = [-L, ...D.flatMap((d) => [d - .72, d + .72]), L];
  S.kotak(-W, W, fy - .06, fy, -L, L, J.lantai); S.kotak(-.34, .34, fy, fy + .004, -L, L, J.lantai.map((v) => v * 1.35)); S.kotak(-W, W, cy, cy + .06, -L, L, dd); for (const x of [-.62, .62]) S.kotak(x - .09, x + .09, cy - .03, cy, -L + .4, L - .4, [1, .98, .93], 1.5); S.kotak(-.26, .26, cy - .05, cy, -L + .8, L - .8, [.42, .43, .44]); for (let z = -L + 1.2; z < L - 1; z += .34) S.kotak(-.24, .24, cy - .056, cy - .05, z, z + .12, gl);
  for (const s of [1, -1]) {
    const K = (x0, x1, y0, y1, z0, z1, c, e, g) => (s > 0 ? S.kotak(x0, x1, y0, y1, z0, z1, c, e, g) : S.kotak(-x1, -x0, y0, y1, z0, z1, c, e, g));
    for (let i = 0; i < E.length; i += 2) {
      const a = E[i], b = E[i + 1], n = b - a; if (n < .3) continue; K(W, W + .05, fy, WB, a, b, pt); K(W, W + .05, WT, cy, a, b, dd); const pil = n > 1.4 ? .24 : .16; K(W, W + .05, WB, WT, a, a + pil, dd); K(W, W + .05, WB, WT, b - pil, b, dd); const nj = Math.max(1, Math.round((n - pil * 2) / 1.5)); for (let k = 1; k < nj; k++) { const z = a + pil + (n - pil * 2) * k / nj; K(W, W + .04, WB, WT, z - .03, z + .03, gl); } K(W - .015, W, WB - .03, WB, a + pil, b - pil, bj); K(W - .015, W, WT, WT + .03, a + pil, b - pil, bj);
      // langkan iklan di atas jendela dan bangku panjang yang menghadap ke tengah
      K(W - .02, W, WT + .07, cy - .06, a + .15, b - .15, [.36, .40, .44]); if (n < 1.5) continue; const p = a + .10, q = b - .10; K(W - .50, W - .02, fy + .36, fy + .45, p, q, J.kursi); K(W - .44, W - .04, fy + .08, fy + .36, p + .05, q - .05, [.10, .105, .11]); K(W - .10, W - .015, fy + .50, WB - .08, p, q, J.kursi); for (let z = p + .47; z < q - .3; z += .47) K(W - .505, W - .02, fy + .448, fy + .456, z - .008, z + .008, gl);
      for (const z of [p, q]) { K(W - .50, W, fy + .45, fy + 1.28, z - .012, z + .012, [.34, .37, .39]); S.batang([s * (W - .52), fy, z], [s * (W - .52), cy, z], .017, bj); } S.batang([s * (W - .54), fy + 1.90, p], [s * (W - .54), fy + 1.90, q], .015, bj); for (let z = p + .25; z < q - .1; z += .42) { K(W - .555, W - .525, fy + 1.66, fy + 1.90, z - .012, z + .012, [.30, .31, .32]); K(W - .546, W - .534, fy + 1.57, fy + 1.585, z - .046, z + .046, [.80, .76, .60]); for (const e of [-.04, .04]) K(W - .546, W - .534, fy + 1.57, fy + 1.665, z + e - .006, z + e + .006, [.80, .76, .60]); K(W - .546, W - .534, fy + 1.655, fy + 1.667, z - .046, z + .046, [.80, .76, .60]); }
    }
    for (const d of D) { // dua daun pintu berkaca yang bergeser ke dinding
      for (const h of [1, -1]) { const g = h * (s > 0 ? 1 : 2), a = h > 0 ? d : d - .72, x0 = W + .012, x1 = W + .042; K(x0, x1, fy, WB + .02, a, a + .72, pt, 0, g); K(x0, x1, 2.82, 3.02, a, a + .72, pt, 0, g); const c = d + h * .34; K(x0, x1, WB + .02, 2.82, a, c - .215, pt, 0, g); K(x0, x1, WB + .02, 2.82, c + .215, a + .72, pt, 0, g); K(x0 - .01, x1 + .01, fy, 3.02, d + h * .008 - .008, d + h * .008 + .008, gl, 0, g); }
      K(W, W + .05, 3.02, cy, d - .72, d + .72, dd); K(W - .05, W, 3.02, Math.min(cy - .02, 3.24), d - .56, d + .56, [.03, .032, .036]); S.batang([0, fy, d], [0, cy, d], .019, bj);
    }
  }
  for (const s of [1, -1]) { for (const q of [1, -1]) { S.kotak(q > 0 ? .56 : -W, q > 0 ? W : -.56, fy, cy, s * L - .03, s * L + .03, dd); S.kotak(q * .60 - .03, q * .60 + .03, fy, 3.05, Math.min(s * L, s * (L + .5)), Math.max(s * L, s * (L + .5)), [.12, .125, .13]); } S.kotak(-.56, .56, 3.05, cy, s * L - .03, s * L + .03, dd); S.kotak(-.60, .60, fy - .04, fy, Math.min(s * L, s * (L + .5)), Math.max(s * L, s * (L + .5)), [.22, .225, .23]); S.kotak(-.60, .60, 3.05, 3.10, Math.min(s * L, s * (L + .5)), Math.max(s * L, s * (L + .5)), [.12, .125, .13]); }
  return S.geo();
}
/** pose penumpang: dua yang duduk, dua yang berdiri */
const PENUMPANG = ['duduk', 'dudukW', 'berdiri', 'berdiriW'];

export class Naik {
  constructor(G) {
    this.G = G; this.P = G.P; this.S = G.sepur; this.k = { sumber: this, nama: '', nx: 0, ny: 0, nz: 0 }; this.st = null; this.tS = 0; this.bk = new THREE.Vector2(); this.v = new V3(); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.s1 = new V3(1, 1, 1); this.o1 = [0, 0, 0]; this.o2 = [0, 0, 0]; this.jl = {}; this.tuju = null; this.tP = 0; this.orang = new Figuran(G.env, G.env.scene);
    G.ambil.sumber.push(this);
  }
  get on() { return !!this.P.tumpang; }

  // ---------- stasiun dan jadwal ----------
  /** letak setempat di stasiun: [menyamping, memanjang] */
  setempat(s, p) { const c = Math.cos(s.a), i = Math.sin(s.a), dx = p.x - s.x, dz = p.z - s.z; return [dx * c - dz * i, dx * i + dz * c]; }
  dunia(s, x, z) { const c = Math.cos(s.a), i = Math.sin(s.a); return [s.x + x * c + z * i, s.z - x * i + z * c]; }
  /** titik di peron sisi sx yang benar-benar berlantai; model Blok M berbeda dari stasiun lain */
  titikPeron(s, sx, z) { const C = this.G.city, y0 = s.y + TP; for (const o of [1.1, 1.9, 2.7, 3.5, 4.3, 5.1, 5.9]) { const [x, q] = this.dunia(s, sx * (s.w / 2 + CELAH + o), z), h = Math.max(C.roof(x, q, y0 + .8, .7), C.dek(x, q, y0 + .8)); if (Math.abs(h - y0) < .75) return [x, h + .05, q]; } const [x, q] = this.dunia(s, sx * (s.w / 2 + CELAH + 1.1), z); return [x, y0 + .06, q]; }
  /** titik peron terdekat dari z yang tidak ditumpuki gedung lain; Tanah Abang dan beberapa stasiun berhimpit dengan bangunan di sekitarnya */
  titikBebas(s, sx, z) { const L = PERON[s.j].L / 2 - 3; let b = null; for (const o of [0, 6, -6, 14, -14, 24, -24, 38, -38, 56, -56, 78, -78]) { if (Math.abs(z + o) > L) continue; const v = this.titikPeron(s, sx, z + o); b ||= v; if (!this.G.city.push({ x: v[0], y: v[1], z: v[2] }, .34, v[1], v[1] + 1.7, .5).some((h) => h.d > .02)) return v; } return b; }
  /** stasiun yang peronnya sedang dipijak */
  diPeron(p) { for (const s of STASIUN) { if (Math.abs(p.x - s.x) > 130 || Math.abs(p.z - s.z) > 130 || Math.abs(p.y - s.y - TP) > 2.4) continue; const R = PERON[s.j], [x, z] = this.setempat(s, p); if (Math.abs(z) < R.L / 2 + 4 && Math.abs(x) < s.w / 2 + CELAH + R.w + 2.5) return s; } return null; }
  /** kedatangan berikutnya di stasiun s: [{ g, i, arah, dtk }], dtk <= 0 berarti sedang berhenti (sisa henti di `sisa`) */
  jadwal(s, T = this.S.jam) {
    const H = []; for (const l of this.S.L) { if (l.l.j !== s.j) continue; for (const g of l.leg) { const i = g.st.findIndex((q) => q[0] === s.n); if (i < 0) continue; const D = g.S.find((q) => !q[3] && Math.abs(q[2] - g.F[i]) < 1); if (!D || D === g.S.at(-1) && !g.bukaB) continue; const u = (((T - g.off - D[0]) % l.H) + l.H) % l.H; H.push({ g, i, arah: g.arah, lin: l.l.n, dtk: u < D[1] ? 0 : l.H - u, sisa: u < D[1] ? D[1] - u : 0 }); } } return H.sort((a, b) => a.dtk - b.dtk);
  }
  /** perhentian kereta q sekarang dan berikutnya: { di, nama, sisa, lanjut, dtk, ujung } */
  perjalanan(g, t) { let a = 0; while (a < g.S.length - 1 && g.S[a + 1][0] <= t) a++; const q = g.S[a], nama = (f) => { const i = g.F.findIndex((x) => Math.abs(x - f) < 1); return i < 0 ? '' : g.st[i][0]; }; if (!q[3]) { const b = g.S[a + 1]; return { di: nama(q[2]), sisa: q[0] + q[1] - t, lanjut: b && !(b[5]) ? nama(b[2] + b[3]) : '', ujung: !b || !!b[5] }; } return { di: '', lanjut: nama(q[2] + q[3]) || g.arah, dtk: q[0] + q[1] - t, ujung: !!q[5] }; }

  // ---------- letak kereta ----------
  /** letak ujung depan kereta yang ditumpangi pada detik T */
  muka(k, T) { const w = this.S.tunda.get(k.id), t0 = T - k.g.off - k.n * k.H; return [this.S.depan(k.g, w ? Math.max(0, t0 - w.d) : t0), w ? Math.max(0, t0 - w.d) : t0, w]; }
  gerbong(g, f, i) { const s = f - (i + .5) * g.B.pj, a = g.R.di(s + g.B.bg, this.o1), b = g.R.di(s - g.B.bg, this.o2), dx = a[0] - b[0], dz = a[1] - b[1]; return { x: (a[0] + b[0]) / 2, y: (a[2] + b[2]) / 2 + KEPALA, z: (a[1] + b[1]) / 2, a: Math.atan2(dx, dz), t: Math.atan2(a[2] - b[2], hyp(dx, dz)) }; }
  taruh(M, c, lx, ly, lz) { return this.v.set(c.x + Math.cos(c.a) * lx + Math.sin(c.a) * lz, c.y + ly + Math.tan(c.t) * lz, c.z - Math.sin(c.a) * lx + Math.cos(c.a) * lz); }

  // ---------- ajakan naik (dipanggil ambil.js) ----------
  cari(P) {
    const p = P.pos, s = this.st; if (!s || P.mode === 'swim') return null; let b = null, bd = 4.2; for (const q of this.S.aktif) { if (q.g.j !== s.j || Math.abs(q.v) > .25 || q.w?.k || q.w?.hilang) continue; const r = this.perjalanan(q.g, q.t); if (r.di !== s.n || r.sisa < 1.2) continue; for (let i = 0; i < q.g.J.n; i++) { const c = this.gerbong(q.g, q.f, i); if (hyp(c.x - p.x, c.z - p.z) > q.g.B.pj) continue; const C = Math.cos(c.a), I = Math.sin(c.a), dx = p.x - c.x, dz = p.z - c.z, x = dx * C - dz * I, z = dx * I + dz * C; for (const d of JENIS_KERETA[q.g.j].pintu) { const e = hyp(Math.abs(x) - q.g.B.w, z - d); if (e < bd) { bd = e; b = { q, i, c, sisi: Math.sign(x) || 1, d }; } } } }
    if (!b) return null; const k = this.k, v = this.taruh(null, b.c, b.sisi * b.q.g.B.w, 2.1, b.d); k.nx = v.x; k.ny = v.y; k.nz = v.z; k.x = v.x; k.z = v.z; k.y = v.y; k.pilih = b; k.nama = `${JENIS_KERETA[b.q.g.j].n} arah ${b.q.g.arah}`; return { k, jr: bd * .5 };
  }
  naik(P, k) {
    P.stir = null; const b = k.pilih, q = b?.q; if (!q) return; const [, , n] = q.id.split('|').map(Number), l = this.S.L.find((x) => x.leg.includes(q.g)); P.tumpang = { id: q.id, g: q.g, n, H: l.H, i: b.i, x: b.sisi * .35, z: b.d, vx: 0, vz: 0, a: null, sisi: b.sisi, t: 0 }; P.vel.set(0, 0, 0); P.mode = 'ground'; P.ride = false; P.filmT = P.waveT = 0; if (this.mode === undefined) this.mode = 0; this.siapkan(q.g.j); this.G.sj.ganti?.('kosong'); this.G.sfx.play('pintu'); P.cam.pitch = .06; P.cam.yaw = b.c.a - b.sisi * PI / 2 * .999; P.yaw = P.cam.yaw; this.G.ui.char(); this.G.once?.('tumpang', 9999, () => this.G.ui.toast('Kamu di dalam kereta', this.G.ui.touch ? 'Sentuh Turun saat kereta berhenti di stasiun' : 'F untuk turun saat berhenti, E untuk ganti kamera'));
  }
  /** tombol F: turun hanya saat berhenti di stasiun */
  turun() {
    const P = this.P, k = P.tumpang; if (!k) return; const [f, t, w] = this.muka(k, this.S.jam), r = this.perjalanan(k.g, t), s = r.di && STASIUN.find((q) => q.n === r.di && q.j === k.g.j); if (!s || w && w.l < .5) { this.G.once('turunkereta', 2, () => this.G.ui.toast('Kereta masih berjalan', r.lanjut ? `Berhenti di ${r.lanjut} ${menit(r.dtk)} lagi` : '')); return; }
    const c = this.gerbong(k.g, f, k.i), p = this.taruh(null, c, 0, 0, k.z), [x, z] = this.setempat(s, p), sx = Math.sign(x) || 1, [X, Y, Z] = this.titikBebas(s, sx, clamp(z, -PERON[s.j].L / 2 + 3.2, PERON[s.j].L / 2 - 3.2)); this.keluar(X, Y, Z, Math.atan2(X - p.x, Z - p.z)); this.G.ui.toast(`Stasiun ${s.n.replace(' LRT', '')}`, '');
  }
  keluar(x, y, z, a) { const P = this.P; P.tumpang = null; P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.mode = 'ground'; if (a !== undefined) P.yaw = P.cam.yaw = a; P.cam.snap = 1; P.cam.t = null; P.m.mesh.visible = true; this.sembunyi(); this.G.sfx.play('pintu'); this.G.ui.char(); }
  /** ganti karakter, teleport, tumbang, atau kereta anjlok: penumpang diturunkan di samping rel */
  lepas() { const k = this.P.tumpang; if (!k) return; const [f] = this.muka(k, this.S.jam), c = this.gerbong(k.g, f, k.i), v = this.taruh(null, c, (k.sisi || 1) * 5.5, 0, k.z).clone(); this.keluar(v.x, Math.max(this.G.city.ground(v.x, v.z), this.G.city.dek(v.x, v.z, c.y + 2)) + .1, v.z, c.a); }

  // ---------- tiap bingkai saat menumpang (menggantikan langkah di human.js) ----------
  jalan(dt) {
    const P = this.P, k = P.tumpang, K = P.key, c = P.cam, m = P.m, T = this.S.jam; this.S.beku = T; const [f, t, w] = this.muka(k, T); if (w?.k || t >= k.g.T - .2) { const an = !!w?.k; if (an) { this.lepas(); this.G.ui.toast('Keretanya anjlok'); } else this.lepas(); return; } k.t += dt;
    const g = k.g, r = this.r = this.perjalanan(g, t), [f2] = this.muka(k, T + .05), v = (f2 - f) / .05, A = UKUR_DALAM[g.j], J = JENIS_KERETA[g.j]; let car = this.gerbong(g, f, k.i); if (k.a !== null) { const d = angd(k.a, car.a); c.yaw += d; P.yaw += d; } k.a = car.a;
    // berjalan di lantai gerbong, relatif terhadap keretanya
    let ix = (K.d ? 1 : 0) - (K.a ? 1 : 0) + P.tm.x, iy = (K.w ? 1 : 0) - (K.s ? 1 : 0) + P.tm.y; const il = hyp(ix, iy); if (il > 1) { ix /= il; iy /= il; } const want = Math.min(1, il), y = c.yaw - car.a, fx = Math.sin(y), fz = Math.cos(y), sp = K.shift ? 2.7 : 1.35, tx = (fx * iy - fz * ix) * sp, tz = (fz * iy + fx * ix) * sp; k.vx = damp(k.vx, tx, 9, dt); k.vz = damp(k.vz, tz, 9, dt); k.x += k.vx * dt; k.z += k.vz * dt; let turn = 0; if (want > .08) { const d = angd(P.yaw, car.a + Math.atan2(k.vx, k.vz)), s = clamp(d * 9, -7, 7); P.yaw += s * dt; turn = s; }
    const n = g.J.n, H = g.B.pj / 2, kab = g.B.hd + 1.7, uj = (k.i === 0 && k.z > 0) || (k.i === n - 1 && k.z < 0), dp = J.pintu.some((d) => Math.abs(k.z - d) < .62), W = Math.abs(k.z) > A.l - .25 ? .34 : dp ? A.w - .30 : A.w - .72; if (uj) k.z = Math.sign(k.z) * Math.min(Math.abs(k.z), A.l - kab); k.x = clamp(k.x, -W, W); if (k.z > H && k.i > 0) { k.i--; k.z -= H * 2; car = this.gerbong(g, f, k.i); k.a = car.a; } else if (k.z < -H && k.i < n - 1) { k.i++; k.z += H * 2; car = this.gerbong(g, f, k.i); k.a = car.a; }
    // guncangan halus, letak, dan gerak badan
    const gy = P.still ? 0 : Math.min(1, v / 14), goy = Math.sin(f * .43) * .006 * gy + Math.sin(f * 1.7) * .003 * gy, q = this.taruh(null, car, k.x + goy, A.y, k.z); P.pos.copy(q); P.vel.set(Math.sin(car.a) * v, 0, Math.cos(car.a) * v); P.spd = Math.abs(v); P.floor = q.y; P.roofed = true; P.wet = false; P.under = false; P.boost = false; P.jetV = 0; P.shake = Math.max(0, P.shake - dt * 2.6); P.beamOn = 0; P.fx.beam.visible = false; for (const e of P.tr) e.on = 0; P.waveT = Math.max(0, (P.waveT || 0) - dt); P.filmT = Math.max(0, (P.filmT || 0) - dt);
    m.root.position.copy(q); m.root.rotation.set(0, P.yaw, 0); const ld = hyp(k.vx, k.vz); m.update(dt, { ...rasa(P, 1.6), silau: 0, terik: 0, maju: ld, sisi: 0, vy: 0, giat: 0, v: ld < .08 ? 0 : ld, mode: 'ground', ride: false, turn, alat: null, mundur: false, film: P.filmT > 0, wave: P.waveT > 0, toleh: angd(P.yaw, c.yaw), dongak: c.pitch, payung: false, terjun: false, tarik: 0 }); for (const _ of m.steps || []) P.sfx.play('langkah', 0, .5); if (m.steps) m.steps.length = 0;
    this.kamera(dt, car, k, A, g); this.gambar(dt, g, f, k, r, v); if (r.di && r.ujung && r.sisa < 2.5) { this.G.ui.toast('Stasiun terakhir', 'Semua penumpang turun'); this.turun(); }
    if (r.di && !k.ding && r.sisa < 4) { k.ding = 1; this.G.sfx.play('lonceng', 20, .6); } if (!r.di) k.ding = 0; if (!r.di && !k.kabar && r.dtk < 13 && r.lanjut) { k.kabar = 1; this.G.ui.toast(`Berikutnya ${r.lanjut.replace(' LRT', '')}`, 'Bersiap turun kalau mau berhenti di sini'); } if (r.di) k.kabar = 0;
  }
  /** 0 di belakang bahu, 1 dari mata, 2 dari luar */
  ganti() { this.mode = ((this.mode || 0) + 1) % 3; this.P.cam.cur = undefined; this.G.ui.toast(['Kamera di belakang', 'Kamera dari mata', 'Kamera di luar kereta'][this.mode]); }
  kamera(dt, car, k, A, g) {
    const P = this.P, c = P.cam, cam = P.env.cam, C = P.city, md = this.mode || 0, cp = Math.cos(c.pitch), d = this.d ||= new V3(), o = this.o ||= new V3(); d.set(-Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp); o.copy(P.pos); o.y += 1.56; let L = 0;
    if (md === 2) { const D = 24 * (c.z || 1); o.y += 2.2; for (L = 4; L < D; L += 1.2) if (C.solid(o.x + d.x * L, o.y + d.y * L, o.z + d.z * L)) break; k.cl = damp(k.cl ?? D, L, L < (k.cl ?? D) ? 14 : 3, dt); o.addScaledVector(d, k.cl); o.y = Math.max(o.y, C.ground(o.x, o.z) + .6); }
    else if (md === 0) { // kamera tetap di dalam gerbong: jarak dipendekkan sampai tidak menembus dinding
      const ca = Math.cos(car.a), sa = Math.sin(car.a), lx = d.x * ca - d.z * sa, lz = d.x * sa + d.z * ca, kx = lx ? ((lx > 0 ? A.w - .16 : -A.w + .16) - k.x) / lx : 9, ky = d.y ? ((d.y > 0 ? A.a - .14 : A.y + .25) - A.y - 1.56) / d.y : 9; L = Math.max(0, Math.min(2.1, kx, ky)); k.cl = damp(k.cl ?? L, L, L < (k.cl ?? L) ? 22 : 5, dt); const sh = Math.min(.34, Math.max(0, A.w - .2 - Math.abs(k.x))); o.addScaledVector(d, k.cl); o.x -= Math.cos(c.yaw) * sh * .8; o.z += Math.sin(c.yaw) * sh * .8; }
    else o.addScaledVector(d, -.12); P.m.mesh.visible = md === 2 ? false : md === 0 && k.cl > .62; cam.position.copy(o); cam.lookAt(this.v.copy(o).addScaledVector(d, -12)); const fv = md === 2 ? 54 : innerWidth < innerHeight ? 74 : 66; c.fov = damp(c.fov || fv, fv, 5, dt); const nr = md === 2 ? .6 : .12; if (Math.abs(cam.fov - c.fov) > .02 || cam.near !== nr) { cam.near = nr; cam.fov = c.fov; cam.updateProjectionMatrix(); } P.env.speedFx = 0; cam.updateMatrixWorld();
  }

  // ---------- gambar bagian dalam ----------
  siapkan(j) {
    if (this.jl[j]) return this.jl[j]; const sc = this.P.env.scene, un = this.un ||= { uBk: { value: this.bk }, uLw: { value: 1 } }, m = new THREE.InstancedMesh(dalam(j), this.bahan ||= std({ roughness: .62, side: 2 }, { key: 'dalamkereta', vp: 'attribute vec4 aC;attribute float aG;varying vec4 vC;varying vec3 vDk,vWk;uniform vec2 uBk;', vt: 'vC=aC;vDk=position;transformed.z+=sign(aG)*(abs(aG)>1.5?uBk.y:abs(aG)>.5?uBk.x:0.)*.66;vWk=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;', fp: 'varying vec4 vC;varying vec3 vDk,vWk;uniform float uLw;', fc: 'if(abs(vDk.x)<uLw&&vDk.y>1.7&&distance(vWk,cameraPosition)<.62)discard;diffuseColor.rgb=vC.rgb*(.95+.05*step(.5,fract(vDk.z*1.7)));', fr: 'roughnessFactor=mix(.62,.34,step(.54,vC.r)*step(vC.r,.56));', fe: 'totalEmissiveRadiance+=vC.rgb*(vC.w>0.?vC.w:.13+.20*uNight);' }, un), 3); m.frustumCulled = false; m.receiveShadow = m.castShadow = this.P.env.q.tower >= 10; m.visible = false; sc.add(m);
    const D = JENIS_KERETA[j].pintu, pl = new THREE.PlaneGeometry(1.08, .19), p = [], n = [], uv = [], ix = [], A = UKUR_DALAM[j], cy = Math.min(A.a - .02, 3.24) - .11; for (const s of [1, -1]) for (const d of D) { const o = p.length / 3, a = pl.attributes; for (let i = 0; i < 4; i++) { p.push(s * (A.w - .053), cy + a.position.getY(i), d - s * -a.position.getX(i)); n.push(-s, 0, 0); uv.push(a.uv.getX(i), a.uv.getY(i)); } for (const q of [0, 2, 1, 2, 3, 1]) ix.push(o + q); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    if (!this.tx) { this.cv = document.createElement('canvas'); this.cv.width = 512; this.cv.height = 90; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; } const l = new THREE.InstancedMesh(g, this.bahanL ||= std({ map: this.tx, roughness: .4, side: 2 }, { key: 'layarkereta', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*1.1;' }), 3); l.frustumCulled = false; l.visible = false; sc.add(l); for (const p of PENUMPANG) this.orang.pesan(p); return this.jl[j] = { m, l };
  }
  gambar(dt, g, f, k, r, v) {
    const X = this.siapkan(g.j), A = UKUR_DALAM[g.j], n = g.J.n; this.un.uLw.value = A.w - .1; const luar = (this.mode || 0) === 2, L = [k.i - 1, k.i, k.i + 1].filter((i) => i >= 0 && i < n); this.S.sembunyi = luar ? null : { id: k.id, i: new Set(L) }; X.m.visible = X.l.visible = !luar; for (const j in this.jl) if (j !== g.j) this.jl[j].m.visible = this.jl[j].l.visible = false; if (luar) { this.orang.sembunyi(); return; }
    // pintu di sisi peron terbuka selama berhenti
    const s = r.di && STASIUN.find((q) => q.n === r.di && q.j === g.j); let sisi = 0; if (s) { const c = this.gerbong(g, f, k.i), [x] = this.setempat(s, this.taruh(null, c, 0, 0, 0)), [x2] = this.setempat(s, this.taruh(null, c, 1, 0, 0)); sisi = Math.sign(x) === Math.sign(x2 - x) ? 1 : -1; } const lm = g.J.henti, bu = s ? sstep(.6, 2.0, lm - r.sisa) * sstep(.8, 2.4, r.sisa) : 0; this.bk.x = damp(this.bk.x, sisi > 0 ? bu : 0, 8, dt); this.bk.y = damp(this.bk.y, sisi < 0 ? bu : 0, 8, dt);
    const C = L.map((i) => this.gerbong(g, f, i)), pasang = (m) => { C.forEach((c, i) => { this.M.compose(this.v.set(c.x, c.y, c.z), this.Q.setFromEuler(this.E.set(-c.t, c.a, 0)), this.s1); m.setMatrixAt(i, this.M); }); m.count = C.length; m.instanceMatrix.needsUpdate = true; }; pasang(X.m); pasang(X.l);
    // penumpang: letaknya tetap menurut kereta, gerbong, dan stasiun terakhir
    const O = this.orang, rm = this.P.env.q.tower < 10 ? .30 : .52, wk = this.G.env.h, sibuk = (wk > 6 && wk < 9.5 || wk > 16 && wk < 20) ? 1.25 : wk < 5 || wk > 22 ? .4 : .8, bn = k.n * 7 + g.st.length * 13; O.mulai(); L.forEach((i, e) => { const c = C[e], tr = (o, x, y, z, a, bb) => { const v = this.taruh(null, c, x, y, z); O.taruh(PENUMPANG[o], v.x, v.y, v.z, c.a + a, bb); };
      const D = JENIS_KERETA[g.j].pintu, E = [-A.l, ...D.flatMap((d) => [d - .72, d + .72]), A.l]; for (const sd of [1, -1]) for (let q = 0; q < E.length; q += 2) { const a = E[q] + .10, b = E[q + 1] - .10; if (b - a < 1.3) continue; for (let z = a + .34, h = 0; z < b - .30; z += .49, h++) { const bb = bn + i * 57 + q * 9 + h * 1.7 + sd * 3; if (acak(bb) > rm * sibuk || i === k.i && hyp(z - k.z, sd * (A.w - .5) - k.x) < .55) continue; tr(acak(bb, 7) < .5 ? 0 : 1, sd * (A.w - .43), A.y, z, -sd * PI / 2, bb); } }
      for (let h = 0; h < 7; h++) { const bb = bn + i * 91 + h * 5.3, z = ((h + .5 + (acak(bb, 5) - .5) * .45) / 7 - .5) * (A.l * 2 - 2.4), x = (acak(bb, 6) - .5) * .9; if (acak(bb) > rm * sibuk * .75 || i === k.i && hyp(z - k.z, x - k.x) < .75) continue; tr(acak(bb, 7) < .5 ? 2 : 3, x, A.y, z, acak(bb, 8) * 6.28, bb); } }); O.selesai();
    const tl = r.di ? `Stasiun ${r.di}` : `Berikutnya ${r.lanjut}`; if (tl !== this.tl) { this.tl = tl; const x = this.cv.getContext('2d'); x.fillStyle = '#05080a'; x.fillRect(0, 0, 512, 90); x.fillStyle = r.di ? '#7be08a' : '#ffc46a'; x.font = '600 50px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(tl.replace(' LRT', ''), 256, 47, 490); this.tx.needsUpdate = true; }
  }
  sembunyi() { this.S.sembunyi = null; for (const j in this.jl) this.jl[j].m.visible = this.jl[j].l.visible = false; this.orang.sembunyi(); const cam = this.P.env.cam, nr = this.P.manusia && !this.P.sakti ? .12 : .6; if (cam.near !== nr) { cam.near = nr; cam.updateProjectionMatrix(); } }

  // ---------- papan jadwal, percepat, dan ajakan dari menu ----------
  /** hanya saat main sendiri: jam kereta dimajukan supaya tidak menunggu */
  get bisaCepat() { return !this.G.bersama.on; }
  cepat() {
    const P = this.P, T = this.S.jam; if (!this.bisaCepat) return; let d = 0; if (P.tumpang) { const r = this.perjalanan(P.tumpang.g, this.muka(P.tumpang, T)[1]); d = r.di ? r.sisa - .2 : r.dtk - 9; } else if (this.st) { const L = this.jadwal(this.st).filter((q) => q.dtk > 0); d = L.length ? L[0].dtk - 7 : 0; } if (d < 1.5) return; this.G.ui.fade(); this.S.geser += d; this.S.tunda.clear(); this.tP = 0;
  }
  /** dari menu teleport: ke peron stasiun yang keretanya datang sebentar lagi. j menyaring jenis kereta */
  pergi(j) {
    const G = this.G, P = this.P, T = this.S.jam; let b = null, bs = 1e9; for (const s of STASIUN) { if (s.n === 'Blok M' || j && !(s.j === j || j === 'lrt' && s.j === 'lrtj')) continue; for (const q of this.jadwal(s, T)) { const n = q.dtk > 0 ? q.dtk : q.sisa > 14 ? 9 : q.dtk + 270, w = Math.abs(n - 14) + (n < 7 ? 60 : 0) + hyp(s.x - P.pos.x, s.z - P.pos.z) / 900; if (w < bs) { bs = w; b = { s, q }; } } } if (!b) return; if (!P.manusia || P.sakti) P.swap('orang'); const { s, q } = b, t0 = this.sisiRel(s, q.g), [x, z] = this.dunia(s, t0 * (s.w / 2 + CELAH + 1.9), 3), [tx, tz] = this.dunia(s, 0, 3); const a = Math.atan2(tx - x, tz - z); this.tuju = { s, sx: t0, x, z, y: s.y + TP + .1, a, t: 0 }; G.travel(x, z, `Stasiun ${s.n.replace(' LRT', '')}`, a);
  }
  /** sisi peron yang dilewati kereta arah g */
  sisiRel(s, g) { const i = g.st.findIndex((q) => q[0] === s.n), o = g.R.di(g.F[i] - g.pj / 2, [0, 0, 0]); return Math.sign(this.setempat(s, { x: o[0], z: o[1] })[0]) || 1; }

  /** setelah teleport: begitu kota di sekitarnya siap, pemain ditaruh di peron, bukan di jalan di bawahnya */
  kePeron(dt) { const q = this.tuju, P = this.P, G = this.G; if (!P.manusia || P.tumpang) { this.tuju = null; return; } if (P.tata || G.pindah.sibuk) return; q.t += dt; q.asal ||= P.pos.clone(); if (q.t > 45 || hyp(P.pos.x - q.asal.x, P.pos.z - q.asal.z) > 5) { this.tuju = null; return; } if (hyp(P.pos.x - q.x, P.pos.z - q.z) > 260 || Math.max(G.city.dek(q.x, q.z, q.y + .8), G.city.roof(q.x, q.z, q.y + .8, .6)) < q.y - .6) return; P.pos.set(...this.titikBebas(q.s, q.sx, 3)); P.vel.set(0, 0, 0); P.mode = 'ground'; P.yaw = P.cam.yaw = q.a; P.cam.snap = 1; P.cam.t = null; this.tuju = null; this.tS = 0; }

  /** tiap bingkai, juga saat tidak menumpang */
  update(dt) {
    const P = this.P, G = this.G; if (P.tumpang && (!P.manusia || P.sakti || G.ang.on || G.luka.mati || P.stir)) this.lepas(); if (this.tuju) this.kePeron(dt);
    if ((this.tS -= dt) < 0) { this.tS = .3; this.st = P.manusia && !P.sakti && !P.tumpang && !P.stir && !G.ang.on ? this.diPeron(P.pos) : null; if (this.st) this.siapkan(this.st.j); } if ((this.tP -= dt) < 0) { this.tP = .25; this.papan(); }
  }
  papan() {
    const E = this.el ||= document.getElementById('kt'), P = this.P, k = P.tumpang, main = this.G.state === 'play'; if (!E) return; if (!main || !k && !this.st) { if (!E.hidden) E.hidden = true; return; } E.hidden = false; const [b, d, c] = [E.querySelector('b'), E.querySelector(':scope>div>div'), E.querySelector('button')], T = this.S.jam; let j = '', L = [], cp = false;
    if (k) { const r = this.perjalanan(k.g, this.muka(k, T)[1]); j = `${JENIS_KERETA[k.g.j].n} arah ${k.g.arah}`; L = r.di ? [[r.di, 'pintu terbuka'], [r.lanjut ? 'Berikutnya ' + r.lanjut : 'Stasiun terakhir', `berangkat ${menit(r.sisa)}`]] : [['Berikutnya ' + r.lanjut, menit(r.dtk)]]; cp = r.di ? r.sisa > 5 : r.dtk > 12; }
    else { const J = this.jadwal(this.st, T); j = `Stasiun ${this.st.n}`; L = J.slice(0, 3).map((q) => [`${JENIS_KERETA[q.g.j].n} arah ${q.arah}`, q.dtk > 0 ? menit(q.dtk) : 'sedang berhenti']); cp = J.length > 0 && J[0].dtk > 9; }
    const tx = j + '|' + L.map((q) => q[0]).join(); if (E.dataset.k !== tx) { E.dataset.k = tx; b.textContent = j.replace(' LRT', ''); d.replaceChildren(...L.map(([a]) => { const p = document.createElement('p'), i = document.createElement('i'); p.append(a.replace(' LRT', ''), i); return p; })); } L.forEach((q, i) => { d.children[i].lastChild.textContent = q[1]; }); c.hidden = !(cp && this.bisaCepat);
  }
}
