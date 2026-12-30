// Mengambil alih kendaraan orang lain saat menjadi manusia: mencari yang terdekat, naik, mengemudi mobil dan motor, menabrak, lalu turun.
// P.stir = kendaraan yang sedang dikemudikan (null = jalan kaki). Kapal dan pesawat memakai kelas ini juga lewat `sumber`.
import * as THREE from 'three';
import { U, SEA, clamp, damp, lerp, sstep, rnd, angd } from './shared.js';
import { RAGAM } from './ragam.js';
import { kendaraan } from './traffic.js';
import { halangan } from './human.js';
import { rasa } from './hidup.js';
import { DUST, SMOKE, SPRAY } from './fx.js';
/** dinding rumah: bukan kaca */
const RUMAH = { p: { s: -1 } };
const V3 = THREE.Vector3, G9 = 9.8;
/** daya cengkeram ban ke samping (m/s2) tiap golongan */
const CENGKERAM = [10.5, 11.5, 6.4, 5.8, 7, 11];
/** nada mesin tiap golongan; angka kecil = berat */
const NADA = [1, 1.06, .62, .55, 1.35, 1.75];
/** arah hadap kendaraan sebagai [x, z]; kanan = [-z, x] */
const arah = (c) => [Math.sin(c.a), Math.cos(c.a)];

export class Ambil {
  constructor(G) { this.G = G; this.P = G.P; this.t = 0; this.dekat = null; /** daftar { cari(P, r) -> kendaraan atau null, jalan(P, k, dt), turun(P, k) } untuk kapal dan pesawat */ this.sumber = []; }
  /** nama kendaraan untuk ditampilkan */
  nama(k) { return k.nama || RAGAM[k.g].nama; }
  /** jarak dari titik ke badan kendaraan darat */
  jarak(c, p) { const [fx, fz] = arah(c), dx = p.x - c.x, dz = p.z - c.z, r = RAGAM[c.g]; return Math.hypot(Math.max(0, Math.abs(dx * fx + dz * fz) - r.l), Math.max(0, Math.abs(dx * fz - dz * fx) - r.w)); }
  /** kendaraan terdekat yang bisa dinaiki */
  cari() {
    const P = this.P, p = P.pos; let b = null, bd = 2.3; if (P.mode !== 'swim') P.traffic.sekitar(p.x, p.z, 10, (c) => { if (c.st === 1 || c.st === 5 || c.st === 2 || c.st === 6 || Math.abs(c.y - p.y) > 1.6 || Math.abs(c.v || 0) > 9) return; const d = this.jarak(c, p) + (c.st === 4 ? -.2 : 0); if (d < bd) { bd = d; b = c; } });
    for (const s of this.sumber) { const k = s.cari(P); if (k && k.jr < bd) { bd = k.jr; b = k.k; } } return b;
  }
  /** dipanggil tiap frame saat pemain berjalan kaki sebagai warga */
  pandu(dt) { if ((this.t -= dt) > 0) return; this.t = .12; this.dekat = this.P.sakti || this.P.m.ub ? null : this.cari(); }
  /** tombol F: naik, turun, atau memanggil motor sendiri */
  tombol() { const P = this.P; if (P.tumpang) return this.G.naik.turun(); if (P.dalam) return this.G.ruang.tombol(); if (P.stir) return this.minta(); this.dekat = this.cari(); if (this.dekat) return this.naik(this.dekat); if (P.mode === 'swim' || P.pay || P.mode === 'air' && P.pos.y - (P.floor ?? 0) > 3) return; this.panggil(); }
  /** motor milik sendiri muncul di tempat pemain berdiri */
  panggil() {
    const P = this.P, T = P.traffic, g = RAGAM.findIndex((r) => r.n === 'v_matic'), k = new THREE.Color(P.m.pal[0]).multiplyScalar(.9); T.cars = T.cars.filter((c) => !c.milik || c.st === 6); const c = kendaraan({ k: 5, g, L: 0, ln: 1, of: 0, col: [k.r, k.g, k.b], jk: [.5, .5, .5], x: P.pos.x, y: P.pos.y, z: P.pos.z, a: P.yaw, v: 0, top: 10, st: 4, t: 0, px: 0, pz: 0, pt: 0, sr: 0, rm: 0, rs: 0, seed: Math.random(), nk: 0, mc: 0, milik: 1 }); T.cars.push(c); this.naik(c, 1);
  }
  /** naik; pengemudinya turun dulu dengan selamat */
  naik(k, langsung) {
    const P = this.P, G = this.G; this.dekat = null; if (k.sumber) { P.stir = k; k.sumber.naik(P, k); this.masuk = 0; G.ui.char(); return; }
    const c = k, r = RAGAM[c.g], [fx, fz] = arah(c); if (!c.st) { this.turunkan(c); if (r.k === 3) for (let i = 0; i < 3; i++) this.turunkan(c, -1, -1.4 * i + 1.5); } c.e = null; c.st = 6; c.t = 0; c.f = c.v || 0; c.vx = fx * c.f; c.vz = fz * c.f; c.vy = 0; c.px ||= c.sl || 0; c.pz ||= 0; c.rs ||= 0; c.kd = 0; c.bel = 0; c.wy = 0; c.udara = 0; delete c.hd;
    P.stir = c; P.ride = r.k === 5 || r.k === 4; this.masuk = langsung ? 0 : .42; this.t0 = this.masuk; this.asal = P.pos.clone(); P.vel.set(0, 0, 0); P.mode = 'ground'; P.filmT = P.waveT = 0; this.akhiri = 0; this.nada = NADA[r.k] * (r.n === 'v_sport' || r.n === 'v_msport' ? 1.18 : r.n === 'v_trail' ? .86 : 1); P.rpm = .2; P.gas = 0; P.cam.snap = 0; if (r.k !== 5) G.sfx.play('pintu'); G.sfx.play('motor'); G.ui.char(); P.on.stir?.(c, r);
  }
  /** pengemudi atau penumpang keluar dan berjalan ke pinggir; sisi 1 = pintu kanan */
  turunkan(c, sisi = 1, maju = .2) { const L = this.G.ppl, e = c.e || this.jalanDekat(c); if (!e) return; const r = RAGAM[c.g], [fx, fz] = arah(c), s = (r.w + .55) * sisi, x = c.x - fz * s + fx * maju, z = c.z + fx * s + fz * maju, o = {}; let S = c.s ?? 0; if (!c.e) S = e.S; const q = L.add({ e: c.e || e.e, s: clamp(S, 0, (c.e || e.e).len), side: 1, x, y: c.y, z, a: c.a, st: 0, pn: 0 }); if (!q) return; this.P.traffic.at(q.e, q.s, o); q.side = (x - o.x) * o.dz - (z - o.z) * o.dx > 0 ? 1 : -1; L.rejoin(q); }
  /** ruas jalan terdekat dari sebuah titik: { e, S } */
  jalanDekat(c, jr = 40) { const T = this.P.traffic; let b = null, bd = jr * jr; for (const L of T.E.values()) for (const e of L) for (let i = 0; i < e.n; i++) { const d = (e.p[i * 3] - c.x) ** 2 + (e.p[i * 3 + 2] - c.z) ** 2; if (d < bd) { bd = d; b = { e, S: e.c[i] }; } } return b; }
  /** pemain minta turun: kendaraan mengerem dulu kalau masih melaju */
  minta() { const P = this.P, k = P.stir; if (k.sumber) return k.sumber.minta(P, k); if (this.masuk > 0) return; if (Math.abs(k.f) < 4 || k.udara) this.turun(); else this.akhiri = 1; }
  /** titik kosong di samping kendaraan untuk berdiri */
  tepi(c) {
    const P = this.P, C = P.city, r = RAGAM[c.g], [fx, fz] = arah(c), q = new V3(), s = r.w + .6; for (const [a, b] of [[s, .2], [-s, .2], [s, -r.l * .7], [-s, -r.l * .7], [0, -r.l - .7], [0, r.l + .7]]) { q.set(c.x - fz * a + fx * b, c.y, c.z + fx * a + fz * b); let isi = C.push(q, .34, q.y, q.y + 1.7, .5).length > 0 || C.houseAt(q.x, q.z, q.y + 1, .3) || Math.abs(C.pijak(q.x, q.z, q.y + .4, .8) - c.y) > 1.2; if (!isi) P.traffic.sekitar(q.x, q.z, 8, (b2) => { if (b2 !== c && this.jarak(b2, q) < .35 && Math.abs(b2.y - q.y) < 2) isi = true; }); if (!isi) return q; } return q.set(c.x, c.y + r.h + .1, c.z);
  }
  /** turun; kendaraan ditinggal di tempat (st 4) atau meluncur sendiri (st 7). pental = [x, y, z] kecepatan saat terlempar */
  turun(pental, cebur) {
    const P = this.P, c = P.stir; if (!c) return; if (c.sumber) { c.sumber.lepas(P, c); P.stir = null; this.pulih(); return; } const r = RAGAM[c.g], cepat = Math.abs(c.f) > 4; if (cebur) { P.pos.set(c.x, c.y + 1, c.z); P.mode = 'swim'; c.st = 1; c.t = 0; c.vx *= .3; c.vz *= .3; c.vy = -1; c.rx = rnd(-.4, .4); c.rz = rnd(-.3, .3); c.at = null; c.mt = 0; } else { if (r.k === 5 && pental) P.pos.set(c.x, c.y + .9, c.z); else P.pos.copy(this.tepi(c)); c.st = cepat ? 7 : 4; c.t = 0; c.v = 0; c.wy ||= 0; if (r.k === 5 && !cepat) c.pz = -.15; P.mode = pental ? 'air' : 'ground'; }
    P.vel.set(0, 0, 0); if (pental) P.vel.set(...pental); P.yaw = c.a; c.rm = 0; c.sr *= .4; P.stir = null; P.spd = 0; if (r.k !== 5 && !cebur) P.sfx.play('pintu'); this.pulih();
  }
  pulih() { const P = this.P; P.ride = false; P.m.mesh.visible = true; P.m.root.rotation.set(0, P.yaw, 0); P.cam.snap = 0; P.jetV = 0; P.boost = false; this.t = .5; this.G.ui.char(); }
  /** ledakan atau bencana mengenai kendaraan yang sedang dikemudikan */
  pental(c, x, y, z) { if (this.P.stir === c) this.turun([x, Math.max(3, y), z]); }
  /** teleport sambil mengemudi: kendaraannya ikut */
  pindah() { const P = this.P, c = P.stir; if (c.sumber) { c.sumber.pindah(P, c); return; } Object.assign(c, { x: P.pos.x, y: Math.max(0, P.city.ground(P.pos.x, P.pos.z)), z: P.pos.z, a: P.yaw, vx: 0, vz: 0, vy: 0, f: 0, v: 0, wy: 0, kd: 0, udara: 0, yl: undefined, px: 0, pz: 0, pj: 0 }); P.ride = c.k === 5 || c.k === 4; P.mode = 'ground'; this.masuk = 0; if (!P.traffic.cars.includes(c)) P.traffic.cars.push(c); }
  /** tombol saat mengemudi; benar bila sudah ditangani */
  kunci(k) { const P = this.P; if (k === 'f') { this.minta(); return true; } if (k === 'q' || k === 'lmb') { this.klakson(); return true; } if (k === 'e') { P.km = ((P.km || 0) + 1) % (P.stir.sumber?.kokpit ? 3 : 2); this.G.sfx.play('klik'); return true; } return k === 'j' || k === 'k'; }
  /** klakson: orang di depan minggir, kendaraan di depan bergerak kalau bisa */
  klakson() { const P = this.P, c = P.stir, G = this.G; if (c.sumber) { c.sumber.klakson?.(P, c); return; } G.sfx.klakson(this.nada, RAGAM[c.g].k); const [Fx, Fz] = arah(c); for (const q of G.ppl.L) { const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz); if (d < 22 && q.st < 2 && dx * Fx + dz * Fz > 0 && Math.abs(dx * Fz - dz * Fx) < 4 + d * .12) { q.pn = 3 + rnd(2); q.re = rnd(.3); } } P.traffic.sekitar(c.x + Fx * 14, c.z + Fz * 14, 16, (b) => { if (!b.st && b.v < 1.5) { b.nk = Math.max(b.nk, 1.6); b.mc += 1.6; } }); }
  /** pindah dunia, ganti karakter, atau berubah wujud: lepaskan kendaraan tanpa gerakan */
  lepas() { if (this.P.stir) { this.P.stir.f = 0; this.turun(); } }

  /** satu langkah simulasi saat pemain mengemudi */
  jalan(dt) {
    const P = this.P, k = P.stir; for (const q in P.cd) P.cd[q] -= dt; if (P.q) { for (const e of P.q) e[0] -= dt; const r = P.q.filter((e) => e[0] <= 0); P.q = P.q.filter((e) => e[0] > 0); r.forEach((e) => e[1]()); } for (const t of P.tr) t.on = 0; P.fx.beam.visible = false; P.beamOn = 0; P.wet = false; P.jetV = 0; P.shake = Math.max(0, P.shake - dt * 2.6);
    if (k.sumber) { k.sumber.jalan(P, k, dt); return; } if (k.st !== 6) { P.stir = null; this.pulih(); return; }
    this.darat(k, dt); if (P.stir !== k) return; kejar(P, dt, k, RAGAM[k.g]);
  }
  /** gas, rem, belok, tabrakan, dan suspensi kendaraan darat */
  darat(c, dt) {
    const P = this.P, C = P.city, K = P.key, r = RAGAM[c.g], mtr = r.k === 5, p = P.pos, fx0 = this.G.fx; let ix = (K.d ? 1 : 0) - (K.a ? 1 : 0) + P.tm.x, iy = (K.w ? 1 : 0) - (K.s ? 1 : 0) + P.tm.y; ix = clamp(ix, -1, 1); iy = clamp(iy, -1, 1); let rt = !!K.space; if (P.on.show?.()) ix = iy = 0;
    if (this.masuk > 0) { this.masuk -= dt; ix = iy = 0; rt = 1; } if (this.akhiri) { iy = 0; rt = 1; if (Math.abs(c.f) < 2) { this.turun(); return; } } const bst = !!K.shift && iy > .05, basah = 1 - .28 * (P.env.rain || 0);
    let [Fx, Fz] = arah(c), f = c.vx * Fx + c.vz * Fz, l = -c.vx * Fz + c.vz * Fx; const f0 = f, top = r.vm * (bst ? 1 : .62) * (c.rs > .8 ? .55 : 1), cg = CENGKERAM[r.k] * (r.vm > 70 ? 1.3 : 1) * basah; let yr = 0, rem = 0;
    if (!c.udara) {
      if (iy > .05) { if (f < -.5) { f = Math.min(0, f + 11 * dt); rem = 1; } else f += Math.max(0, 1 - (f / top) ** 2) * r.a * (bst ? 1.35 : 1) * iy * dt; if (f > top) f = damp(f, top, .7, dt); } else if (iy < -.05) { if (f > .5) { f = Math.max(0, f - (mtr ? 10.5 : 11.5) * basah * -iy * dt); rem = 1; } else f = Math.max(mtr ? -2.4 : -8, f - r.a * .8 * dt); } else { const g = (.25 + Math.abs(f) * .035) * dt; f = Math.abs(f) < g ? 0 : f - Math.sign(f) * g; }
      if (rt) { const g = (this.akhiri || this.masuk > 0 ? 15 : 6.2) * dt; f = Math.abs(f) < g ? 0 : f - Math.sign(f) * g; rem = 1; }
      const mx = r.sudut * lerp(1, .16, sstep(4, 46, Math.abs(f))); c.kd = damp(c.kd || 0, -ix * mx, ix ? 6.5 : 9, dt); yr = f * Math.tan(c.kd) / (r.l * 1.28); const b = cg / Math.max(3, Math.abs(f)) * (rt && !this.akhiri ? 1.75 : 1); yr = clamp(yr, -b, b); l *= Math.exp(-dt * (rt && !mtr && Math.abs(f) > 5 && !this.akhiri ? 1.15 : lerp(11, 5.2, sstep(18, 62, Math.abs(f))) * basah));
    } else { c.vy -= 17 * dt * (P.ringan ?? 1); yr = -ix * .35; }
    c.wy = damp(c.wy || 0, 0, 3.2, dt); c.vx = Fx * f - Fz * l; c.vz = Fz * f + Fx * l; c.a += (yr + c.wy) * dt; [Fx, Fz] = arah(c); let sp = Math.hypot(c.vx, c.vz);
    // tabrakan dengan bangunan, pohon, pagar, dan kapal di dermaga
    const w = mtr ? .42 : r.w * .98, nb = mtr ? 2 : Math.max(2, Math.ceil(r.l / r.w)), bagi = Math.max(1, Math.min(8, Math.ceil(sp * dt / .55))), q = new V3(), bump = (o) => (nx, nz, d, ob) => { c.x += nx * d; c.z += nz * d; q.x += nx * d; q.z += nz * d; const i = -(c.vx * nx + c.vz * nz); if (i <= 0) return; const pt = 1 + .22 * Math.min(1, i / 9); c.vx += nx * i * pt; c.vz += nz * i * pt; c.wy += clamp((Fz * nx - Fx * nz) * Math.sign(o || 1) * i * .10, -1.6, 1.6); if (i > 2.6 && this.benturan(c, i, q.x - nx * w, q.z - nz * w) && ob && i > 5) P.fx.bentur({ x: q.x - nx * w, y: c.y + r.h * rnd(.3, .5), z: q.z - nz * w }, { x: nx, y: 0, z: nz }, clamp(i / 24, 0, 1), clamp(.45 + i * .05, .5, 1.6), ob); };
    if (sp > 6.5 && !mtr && !c.udara && r.berat > .8) { for (const [x, z, lamp] of C.tebang(c.x + Fx * (r.l + .2) * Math.sign(f || 1), c.z + Fz * (r.l + .2) * Math.sign(f || 1), r.w + .25, { x: Fx, z: Fz }, c.y)) { const k = lamp ? .9 : clamp(1 - 3.4 / (r.berat * Math.max(4, sp)), .45, .96); c.vx *= k; c.vz *= k; this.benturan(c, lamp ? 5 : 8 * (1 - k) + 5, x, z); if (lamp) fx0.sparks(x, c.y + 4.5, z, 14, 8, [1, .85, .5]); else fx0.dust(x, c.y + 2.5, z, 2, .5); } }
    for (let ib = 0; ib < bagi; ib++) { c.x += c.vx * dt / bagi; c.z += c.vz * dt / bagi; for (let i = 0; i < nb; i++) { const o = mtr ? (i ? -.55 : .6) : (r.l - r.w) * (1 - 2 * i / (nb - 1)), B = bump(o); q.set(c.x + Fx * o, c.y, c.z + Fz * o); for (const h of C.push(q, w, c.y, c.y + r.h, .55)) B(h.nx, h.nz, h.d, h); if (c.y < 32) { for (const h of C.pilar(q, w, c.y)) B(h.nx, h.nz, h.d); for (const h of C.dekPush(q, w, c.y, c.y + r.h, .7)) B(h.nx, h.nz, h.d); } if (c.y < 6) { const h = P.sea.dorong(q, w, c.y, c.y + r.h); if (h) B(h.nx, h.nz, h.d); } halangan(P, q, w, (nx, nz, d) => B(nx, nz, d, RUMAH), 1); if (P.stir !== c) return; } if (c.y > .5) { q.set(c.x, c.y, c.z); const x = q.x, z = q.z, i = C.pagar(q, P.vel.set(c.vx, 0, c.vz), w); c.x += q.x - x; c.z += q.z - z; if (i > 1) { c.vx = P.vel.x; c.vz = P.vel.z; if (i > 3) this.benturan(c, i, q.x - Fz * w, q.z + Fx * w); } } this.mobilLain(c, r); if (P.stir !== c) return; this.orangLewat(c, r, dt); }
    sp = Math.hypot(c.vx, c.vz); f = c.vx * Fx + c.vz * Fz;
    // permukaan jalan, tanjakan, lompatan, air
    const tg = (o) => { const x = c.x + Fx * o, z = c.z + Fz * o; return Math.max(C.ground(x, z), C.dek(x, z, c.y + 1.1), C.roof(x, z, c.y, .8)); }, L = r.l * .62, yd = tg(L), yb = tg(-L), fl = Math.max((yd + yb) / 2, tg(0)), air = C.muka(c.x, c.z); if (fl < air - .9 && c.y < air - .35) { fx0.splash(c.x, c.z, 4.5, 1.2, air); P.sfx.play('splash'); P.shake = Math.max(P.shake, .5); this.turun(null, 1); return; }
    const vt = clamp((fl - (c.yl ?? fl)) / Math.max(dt, .004), -20, 14); c.yl = fl; if (c.udara) { c.y += c.vy * dt; if (c.y <= fl) { const i = -c.vy; c.y = fl; c.udara = 0; c.vy = 0; c.sus = -Math.min(.16, i * .014); if (i > 3) { P.sfx.play('hit', 50, clamp(i / 14, .2, .9)); P.shake = Math.max(P.shake, clamp(i / 26, .05, .5)); fx0.dust(c.x, fl, c.z, 1.6 + i * .08, .5); } if (i > 13) c.rs = Math.min(1, c.rs + i * .012); } } else if (c.y > fl + .28 + sp * dt * .15) { c.udara = 1; c.vy = Math.max(0, c.vg || 0); } else { c.y = damp(c.y, fl, 24, dt); c.vg = damp(c.vg || 0, vt, 10, dt); }
    // suspensi: menunduk saat mengerem, miring saat menikung; motor rebah ke dalam tikungan
    const ac = (f - f0) / Math.max(dt, .004), tj = c.udara ? clamp(-c.vy * .012, -.25, .22) : Math.abs(yd - yb) > r.l ? 0 : -Math.atan((yd - yb) / (2 * L)); c.pj = damp(c.pj || 0, tj, c.udara ? 2.5 : 11, dt); c.ang = damp(c.ang || 0, clamp(-ac * (mtr ? .006 : .0042), -.05, .05), 6, dt); c.px = c.pj + c.ang; c.pz = damp(c.pz || 0, mtr ? clamp(-Math.atan(yr * f / G9 * .92), -.86, .86) : clamp(yr * f * .0062, -.075, .075) * (r.k > 1 ? 1.5 : 1), mtr ? 7 : 6, dt);
    c.f = c.v = f; c.pt = (c.pt + (rt && Math.abs(f) > 2 && !this.akhiri ? f * .3 : f) * dt) % 200; c.sr = c.kd * (mtr ? .6 : 1); c.rm = rem ? 1 : 0;
    // gigi, suara mesin, asap ban, debu di tanah
    const BG = [0, .13, .27, .45, .68, 1.01]; let gi = 1; const kf = Math.abs(f) / r.vm; while (gi < 5 && kf > BG[gi]) gi++; const rp = clamp((kf - BG[gi - 1]) / (BG[gi] - BG[gi - 1]), 0, 1); P.gas = damp(P.gas || 0, Math.max(0, iy) * (this.masuk > 0 ? 0 : 1), 9, dt); P.rpm = damp(P.rpm || 0, .13 + .75 * rp * (.55 + .45 * P.gas) + (iy > 0 ? .10 : 0), 9, dt); if (gi !== c.gi) { if (gi > (c.gi || 1) && r.k !== 4) P.sfx.play('gigi', 0, .7); c.gi = gi; }
    const geser = !c.udara && (Math.abs(l) > 2.6 || rt && sp > 7 && !this.akhiri || iy > .5 && f > .3 && f < 3.4 && r.a > 5 && bst); if (geser) { P.sfx.play('decit', 0, clamp(.22 + Math.abs(l) * .05, 0, .7)); c.sl1 = (c.sl1 || 0) + Math.max(sp, 4) * dt; const j = c.sl1 > .8; if (j) c.sl1 = 0; for (const s of mtr ? [0] : [1, -1]) { const x = c.x - Fx * r.l * .62 + Fz * r.w * .82 * s, z = c.z - Fz * r.l * .62 - Fx * r.w * .82 * s; if (j && !P.roofed) fx0.decal(x, c.y + .01, z, mtr ? .42 : .8, -Math.atan2(c.vx + Fx * .1, c.vz + Fz * .1), 3); if (Math.random() < dt * 22) fx0.add(DUST, x, c.y + .25, z, -c.vx * .06 + rnd(-1, 1), rnd(.4, 1.3), -c.vz * .06 + rnd(-1, 1), rnd(.9, 2), .35, rnd(1.4, 2.6), .86, .86, .88, .34); } }
    if (c.rs > .55 && Math.random() < dt * 9 * c.rs) fx0.add(SMOKE, c.x + Fx * r.l * .75, c.y + r.h * .55, c.z + Fz * r.l * .75, c.vx * .4 + rnd(-.3, .3), rnd(1, 2.4), c.vz * .4 + rnd(-.3, .3), rnd(1.2, 2.6), .4, 2.2, .30, .29, .28, .5);
    { const a = !c.udara && C.kali(c.x, c.z), hj = (P.env.rain || 0) > .3 ? 1 : 0; if ((hj || a && a.j) && sp > 6) for (let i = fx0.n(sp * dt * 1.6); i--;) { const s = Math.random() < .5 ? 1 : -1; fx0.add(SPRAY, c.x - Fx * r.l * .5 + Fz * r.w * s, c.y + .12, c.z - Fz * r.l * .5 - Fx * r.w * s, c.vx * .35 + Fz * s * rnd(1, 3), rnd(.6, 2 + sp * .05), c.vz * .35 - Fx * s * rnd(1, 3), rnd(.3, .6), .12, rnd(.5, 1.1), .62, .68, .74, .34); } }
    this.tubuh(c, r, dt, f, ix);
  }
  /** letak badan pemain: duduk di motor atau bajaj, tersembunyi di dalam mobil */
  tubuh(c, r, dt, f, ix) {
    const P = this.P, m = P.m, p = P.pos, k = this.masuk > 0 ? 1 - this.masuk / this.t0 : 1, [Fx, Fz] = arah(c); p.set(c.x, c.y, c.z); P.yaw = c.a; P.vel.set(c.vx, c.vy || 0, c.vz); P.spd = Math.hypot(c.vx, c.vz); P.boost = !!P.key.shift && f > 4; P.en = clamp(P.en + dt * 14, 0, 100); P.floor = c.y; P.roofed = false; P.filmT = P.waveT = 0; const duduk = r.k === 5 || r.k === 4, s = r.k === 4 ? [0, -.02, .10] : r.jok ? [0, r.jok[0], r.jok[1]] : [0, 0, 0], cp = Math.cos(c.px), sn = Math.sin(c.px); m.root.position.set(c.x + Fx * (s[2] * cp), c.y + s[1] - s[2] * sn + .05, c.z + Fz * (s[2] * cp));
    if (k < 1) { const a = this.asal, t = sstep(0, 1, k), X = duduk ? c.x : c.x - Fz * r.w * .5, Z = duduk ? c.z : c.z + Fx * r.w * .5; m.root.position.set(lerp(a.x, X, t), c.y + Math.sin(t * 3.14) * .12, lerp(a.z, Z, t)); } m.root.rotation.set(0, k < 1 ? Math.atan2(c.x - this.asal.x, c.z - this.asal.z) : c.a, 0); m.update(dt, { ...rasa(P, 1.6), vy: 0, giat: 0, v: k < 1 ? 2.2 : P.spd, mode: 'ground', ride: duduk && k >= .6, turn: 0, film: false, wave: false, toleh: clamp(angd(c.a, P.cam.yaw), -1, 1) * .6, dongak: 0 }); m.steps.length = 0; if (k >= 1) m.root.rotation.set(c.px, c.a, c.pz); m.root.updateMatrixWorld(true); m.mesh.visible = duduk ? !this.dalam : k < .8;
  }
  /** kerusakan, bunyi, dan percikan saat menabrak sesuatu dengan laju i */
  benturan(c, i, x, z) { const P = this.P, t = U.uTime.value; if (i > 5) c.rs = Math.min(1, (c.rs || 0) + (i - 4) * .018); if ((this.bT || 0) > t) return 0; this.bT = t + .16; const y = c.y + .7; P.sfx.play('hit', clamp(60 - i * 3, 0, 60), clamp(i / 16, .15, 1)); P.shake = Math.max(P.shake, clamp(i * .028, .05, .7)); this.G.fx.sparks(x, y, z, 4 + i | 0, 6 + i * .5, [1, .72, .34]); if (i > 7) { this.G.fx.chunks(x, y, z, Math.min(14, i * .7 | 0), 6 + i * .3, .28); this.G.fx.dust(x, y, z, 1.4, .5); if (RAGAM[c.g].k !== 5) { this.G.fx.beling(x, y + .35, z, Math.min(26, i * 1.3), 2 + i * .22, .075, .35); if (i > 11) P.sfx.play('pecah', 4, .8); } } if (RAGAM[c.g].k === 5 && i > 9) { const s = Math.min(9, i * .5); this.turun([c.vx * .5 + rnd(-1, 1), 3 + s * .35, c.vz * .5 + rnd(-1, 1)]); } return 1; }
  /** benturan dengan kendaraan lain: saling mendorong menurut beratnya */
  mobilLain(c, r) {
    const T = this.P.traffic, h = this.hs ||= {}; T.sekitar(c.x, c.z, r.l + 8, (b) => {
      if (b === c || b.st === 1 || b.st === 5) return; const d = T.tumpuk(c, b, 0, h); if (!(d > 0)) return; const s = RAGAM[b.g], nx = h.x, nz = h.z, mb = s.berat, ma = r.berat, [gx, gz] = arah(b), bx = b.st === 7 ? b.vx : b.st > 1 ? 0 : gx * b.v, bz = b.st === 7 ? b.vz : b.st > 1 ? 0 : gz * b.v, vn = (c.vx - bx) * nx + (c.vz - bz) * nz, k = mb / (ma + mb); // n mengarah dari c ke b
      c.x -= nx * d * k; c.z -= nz * d * k; if (vn <= 0) return; const j = vn * 1.18 / (1 / ma + 1 / mb), px = (c.x + b.x) / 2, pz = (c.z + b.z) / 2; c.vx -= nx * j / ma; c.vz -= nz * j / ma; const vb = j / mb;
      if (vb > .6) { if (b.st === 0) { b.pd = 0; if (s.k === 5 && vb > 2.2) { b.pd = 2; b.vx = 0; b.vz = 0; this.G.ppl.pental(b, nx, nz, Math.min(9, 2 + vb * .55)); } else if (vb > 3.4) b.pd = 1; } if (b.st !== 7) { b.vx = bx; b.vz = bz; b.wy = 0; b.px = b.st ? b.px || 0 : b.sl || 0; b.pz = b.st ? b.pz || 0 : 0; b.sb = b.st; b.st = 7; b.t = 0; b.v = 0; } b.vx += nx * vb; b.vz += nz * vb; const lg = (c.x + nx * r.l * .5 - b.x) * gx + (c.z + nz * r.l * .5 - b.z) * gz; b.wy = clamp((b.wy || 0) + (gz * nx - gx * nz) * lg * vb * .055, -3, 3); if (vb > 5) b.rs = Math.min(1, (b.rs || 0) + (vb - 3) * .022); }
      if (vn > 1.4) this.benturan(c, vn * k * 1.6, px, pz);
    });
  }
  /** orang di depan mobil menghindar; yang tersenggol terjatuh lalu bangun lagi */
  orangLewat(c, r, dt) {
    const L = this.G.ppl.L, sp = Math.hypot(c.vx, c.vz), [Fx, Fz] = arah(c), ux = sp > .5 ? c.vx / sp : Fx, uz = sp > .5 ? c.vz / sp : Fz, J = r.l + 1 + sp * 1.15; for (const q of L) { const dx = q.x - c.x, dz = q.z - c.z; if (dx > J || dx < -J || dz > J || dz < -J || q.st > 2 || q.x !== q.x || Math.abs(q.y - c.y) > 1.6) continue; const Z = dx * Fx + dz * Fz, X = dx * Fz - dz * Fx; if (Math.abs(X) < r.w + .3 && Math.abs(Z) < r.l + .3) { if (sp > 2.4) { const d = Math.hypot(dx, dz) || 1, v = Math.min(8, 1.5 + sp * .32); this.G.ppl.toss(q, ux * .75 + dx / d * .4, uz * .75 + dz / d * .4, v); this.P.sfx.play('hit', 70, .35); c.vx *= .97; c.vz *= .97; } else { const s = Math.sign(X || 1) * (r.w + .32 - Math.abs(X)); q.ox += Fz * s; q.oz -= Fx * s; } continue; }
      if (sp < 3) continue; const ah = dx * ux + dz * uz, sd = dx * uz - dz * ux; if (ah < 0 || ah > r.l + 2 + sp * 1.05 || Math.abs(sd) > r.w + .75) continue; const s = Math.sign(sd || 1) * 5.2 * dt; q.ox += uz * s; q.oz -= ux * s; q.v = Math.max(q.v, 3.4); if (q.pn <= 0) { q.pn = 5 + rnd(4); q.re = 0; } q.st = 2; }
  }
}

/** kamera yang mengikuti kendaraan dari belakang dan lurus sendiri saat pemain tidak menoleh. o: { l setengah panjang, h tinggi, d jarak tambahan } */
export function kejar(P, dt, k, o) {
  const c = P.cam, p = P.pos, cam = P.env.cam, C = P.city, S = P.spd || 0, ky = o.kamera ?? P.km ?? 0, por = cam.aspect < 1 ? 1.3 : 1, D0 = o.jauh ?? 3.1 + o.l * 1.45, fast = sstep(12, o.cepat || 60, S), D = (D0 + fast * D0 * .16) * (ky === 1 ? 1.75 : 1) * clamp(c.z, .6, 5) * por, t = new V3(p.x, p.y + (o.mata ?? o.h * .74 + .25), p.z); c.lk = U.uTime.value - (P.lk ?? -9); if (c.lk > .85 && S > 1.6) { const mundur = (k.f ?? S) < -1; if (!mundur) c.yaw += angd(c.yaw, k.a) * (1 - Math.exp(-dt * 3.1)); c.pitch = damp(c.pitch, o.tunduk ?? .17, 1.7, dt); }
  c.t ||= t.clone(); if (c.snap || c.t.distanceTo(t) > 40) { c.t.copy(t); c.cur = D; c.snap = 0; } else { const u = 26; c.t.x = damp(c.t.x, t.x, u, dt); c.t.z = damp(c.t.z, t.z, u, dt); c.t.y = damp(c.t.y, t.y, 11, dt); } const cp = Math.cos(c.pitch), d = new V3(-Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp); let L = D; for (let s = Math.min(D * .4, o.l * .8); s < D; s += .5) { const x = c.t.x + d.x * s, y = c.t.y + d.y * s, z = c.t.z + d.z * s; if (C.solid(x, y, z) || y < 26 && C.houseAt(x, z, y, .15)) { L = Math.max(1.2, s - .8); break; } } c.cur = L < c.cur ? damp(c.cur, L, 16, dt) : damp(c.cur, L, 3.2, dt);
  const q = c.t.clone().addScaledVector(d, c.cur), gy = Math.max(C.ground(q.x, q.z), p.y - 6 < C.muka(q.x, q.z) ? C.muka(q.x, q.z) + .3 : -1e9) + .35, T = U.uTime.value, sh = P.still ? 0 : P.shake * P.shake * .3 + fast * fast * .010; if (q.y < gy) q.y = gy; q.x += Math.sin(T * 61) * sh; q.y += Math.sin(T * 73 + 1) * sh; q.z += Math.sin(T * 67 + 2) * sh; cam.position.copy(q); cam.lookAt(c.t.clone().addScaledVector(d, -30)); const fv = 57 + fast * 19; c.fov = damp(c.fov, fv, 4, dt); if (Math.abs(cam.fov - c.fov) > .02) { cam.fov = c.fov; cam.updateProjectionMatrix(); } P.env.speedFx = damp(P.env.speedFx || 0, fast * .34, 5, dt); P.under = cam.position.y < SEA - .1; cam.updateMatrixWorld();
}
