// Nyawa pemain di dunia bersama: siapa yang kena serangan, percikan dan sentakannya, badan yang makin bundas, tumbang, dan muncul lagi di tempat ikonik.
// Layar penyerang menentukan kena atau tidak, server memegang angka nyawanya (serang di worker/ruang.js). Angka aturannya di nyawa.js. Tanpa darah: robot tumbang, orang terbaring, lalu muncul lagi.
import * as THREE from 'three';
import { SEA, clamp, damp, lerp, sstep, rnd } from './shared.js';
import { SPEC, WARGA, EMPAT } from './player.js';
import { TEMPAT } from './kawasan.js';
import { batal } from './kendara.js';
import { bersihJurus } from './jurus.js';
import { SPARK, SMOKE, KILAT } from './fx.js';
import { NYAWA, nyawaBaru, nyawaKini } from './nyawa.js';
const V3 = THREE.Vector3, WUJUD = 2, MENU = 64, HILANG = 128, kini = () => performance.now(), bul = (v) => Math.round(v * 10) / 10;
/** tempat muncul lagi, dipilih acak; namanya harus ada di TEMPAT. Rumah ibadah sengaja tidak dipakai */
export const MUNCUL = ['Bundaran HI', 'Monas', 'Gelora Bung Karno', 'Dukuh Atas dan Wisma 46', 'Kota Tua, Museum Fatahillah', 'Gedung DPR/MPR', 'Patung Pancoran', 'Blok M Plaza', 'SCBD', 'Stadion JIS', 'PIK, gerbang pecinan', 'Marina Ancol'];
/** seberapa bundas badan pada sisa nyawa hp: 0 mulus sampai 1 hancur */
export const bundas = (hp) => clamp((90 - hp) / 78, 0, 1);

export class Luka {
  constructor(G) { this.G = G; this.ny = nyawaBaru(0, 0); this.kl = this.lay = this.tk = this.tm = this.ts = 0; this.L = new Map(); this.bp = {}; this.a = new V3(); }
  /** sedang terbaring; tombol dan pindah tempat terkunci */
  get mati() { return this.G.bersama?.on ? this.ny.mati : 0; }
  get hp() { return nyawaKini(this.ny, kini()); }
  mulai() { this.ny = nyawaBaru(kini()); this.kl = this.lay = 0; this.L.clear(); }

  // ---------- siapa yang kena ----------
  /** tabung badan pemain lain: [jari-jari, bawah, atas] terhadap letaknya */
  badan(o) { const S = SPEC[o.tipe], f = o.s[8]; return o.s[16] ? [2.4, -.4, 2.6] : S.r > 10 ? [10, -5, 6] : WARGA[o.tipe] ? [.55, 0, S.h] : f & WUJUD ? o.tipe === 'kalageni' ? [4, 0, 4] : o.tipe === 'nawasena' ? [6.2, 0, 7.6] : [7, 6.6, 12.8] : [S.r + (EMPAT[o.tipe] ? 1.6 : .4), 0, S.h]; }
  /** pemain lain yang bisa dikenai sekarang */
  *sasaran() { const B = this.G.bersama; if (!B?.on || this.ny.mati) return; for (const o of B.L.values()) if (o.s && o.dekat && !o.ny.mati && !(o.s[8] & HILANG)) yield o; }
  /** titik di permukaan badan o yang terdekat dari p, dan jaraknya */
  dekat(o, p) { const [R, a, b] = this.badan(o), y = clamp(p.y, o.p.y + a + Math.min(R, (b - a) / 2), o.p.y + b - Math.min(R, (b - a) / 2)), v = new V3(p.x - o.p.x, p.y - y, p.z - o.p.z), l = v.length(), d = Math.max(0, l - R); if (d > 0) v.multiplyScalar(R / l); return [v.add(this.a.set(o.p.x, y, o.p.z)), d]; }
  /** ledakan di p sejauh r mengenai pemain lain; luka = kerusakan pasti, kosong berarti menurut kekuatan k */
  ledakan(p, r, k, luka, kecil = 1) { for (const o of this.sasaran()) { if (Math.hypot(p.x - o.p.x, p.z - o.p.z) > r + 14) continue; const [q, d] = this.dekat(o, p); if (d < r) this.serang(o, (luka ?? clamp(3 + 5 * k, 2, 14)) * (1 - .6 * d / r) * kecil, q); } }
  /** sentuhan pertama garis dari o ke arah d dengan badan pemain lain: { t, p, n, o } */
  sinar(a, d, max, mulai = 0) {
    let h = null; for (const o of this.sasaran()) {
      const [R, y0, y1] = this.badan(o), X = a.x - o.p.x, Z = a.z - o.p.z, A = d.x * d.x + d.z * d.z, B = X * d.x + Z * d.z, C = X * X + Z * Z - R * R; let u = mulai, v = max; if (A < 1e-9) { if (C > 0) continue; } else { const D = B * B - A * C; if (D < 0) continue; const s = Math.sqrt(D); u = Math.max(u, (-B - s) / A); v = Math.min(v, (-B + s) / A); }
      const Y = a.y - o.p.y; if (Math.abs(d.y) < 1e-9) { if (Y < y0 || Y > y1) continue; } else { const e = (y0 - Y) / d.y, f = (y1 - Y) / d.y; u = Math.max(u, Math.min(e, f)); v = Math.min(v, Math.max(e, f)); } if (u > v) continue; max = u; const p = new V3().copy(a).addScaledVector(d, u); h = { t: u, p, n: new V3(p.x - o.p.x, 0, p.z - o.p.z).normalize(), o };
    } return h;
  }
  /** benar bila titik ada di badan pemain lain, untuk peluru yang terbang */
  di(x, y, z, m = .6) { for (const o of this.sasaran()) { const [R, a, b] = this.badan(o); if (y > o.p.y + a - m && y < o.p.y + b + m && Math.hypot(x - o.p.x, z - o.p.z) < R + m) return true; } return false; }
  /** pemain ini melukai o di titik p. Dikumpulkan sebentar, lalu dikirim sekaligus */
  serang(o, d, p) {
    if (!o.s || o.ny.mati || this.ny.mati) return; if (o.s[8] & MENU && o.diam > NYAWA.menu / 1000) return; if (o.ny.kebal > kini()) { if (this.G.t - (o.te || 0) > .15) { o.te = this.G.t; this.G.fx.sparks(p.x, p.y, p.z, 6, 6, [.3, .8, 1]); this.G.sfx.play('tek', o.d); } return; }
    const q = this.L.get(o.id); if (q) q[1] = Math.min(40, q[1] + d); else this.L.set(o.id, [o.id, d, bul(p.x), bul(p.y), bul(p.z)]); this.ny.kebal = 0; this.tanda = .16; if (this.G.t - (o.te || 0) > .07) { o.te = this.G.t; this.efek(p, d, WARGA[o.tipe] && !o.s[16], o.d); }
  }

  // ---------- kabar dari server ----------
  /** nyawa seseorang berkurang */
  kena([, id, hp, d, dari, x, y, z]) {
    const G = this.G, B = G.bersama, aku = id === B.id, o = B.L.get(id), n = aku ? this.ny : o?.ny, t = kini(); if (!n) return; n.hp = hp; n.th = t; n.kebal = 0; const p = new V3(x, y, z); if (aku) this.terpukul(p, d, dari); else { o.kl = Math.min(1, (o.kl || 0) + .35 + d * .05); if (dari !== B.id && o.dekat && o.d < 1400) this.efek(p, d, WARGA[o.tipe], o.d); o.m?.nyawa?.entak(Math.min(5, 1 + d * .3)); }
    if (hp > 0 || n.mati) return; n.mati = t; if (aku) this.tumbang(B.L.get(dari)); else { this.hancur(o.p, o.tipe, o.d); if (dari === B.id) { G.ui.toast(`${o.nama} tumbang`, 'Sebentar lagi muncul di tempat lain', 1); G.sfx.play('emas', 0, .6); } }
  }
  /** seseorang muncul lagi dengan nyawa penuh */
  hidup([, id, kebal]) { const B = this.G.bersama, o = B.L.get(id); if (id === B.id) { if (this.ny.mati) this.muncul(true); this.ny = nyawaBaru(kini(), kebal); } else if (o) { o.ny = nyawaBaru(kini(), kebal); o.kl = 0; } }

  // ---------- efek ----------
  /** percikan, kilatan, dan serpihan di titik yang kena */
  efek(p, d, kecil, jauh) {
    const fx = this.G.fx, s = this.G.sfx, k = clamp(d / 10, .25, 2.2); if (kecil) { fx.sparks(p.x, p.y, p.z, 5 + k * 5, 3 + k * 2.5, [1, .85, .6]); fx.add(KILAT, p.x, p.y, p.z, 0, 0, 0, .10, .25, .6 + k * .7, 1, .86, .6, .9); fx.dust(p.x, p.y - .3, p.z, .5 + k * .5, .5, [.62, .58, .5]); if (k > .8) fx.wave(p.x, p.y - .4, p.z, 2.5 + k, [1, .85, .6], .25); s.play('hit', jauh, .35 + k * .3); return; }
    fx.sparks(p.x, p.y, p.z, 10 + k * 20, 14 + k * 9, [1, .72, .3]); fx.sparks(p.x, p.y, p.z, 4 + k * 6, 22 + k * 8, [1, .95, .85]); fx.add(KILAT, p.x, p.y, p.z, 0, 0, 0, .13, 2 + k * 2, 5 + k * 6, 1, .8, .5, 1); fx.chunks(p.x, p.y, p.z, 2 + k * 5, 12 + k * 5, .45); for (let i = fx.n(3 + k * 3); i--;) fx.add(SMOKE, p.x + rnd(-1, 1), p.y + rnd(-1, 1), p.z + rnd(-1, 1), rnd(-4, 4), rnd(1, 5), rnd(-4, 4), rnd(.6, 1.3), 1, rnd(2.4, 4.4), .2, .19, .18, .5);
    if (k > .6) { fx.wave(p.x, p.y - 1, p.z, 5 + k * 5, [1, .66, .3], .32); this.G.env.boom(p, .07 * k, [1, .7, .4]); } if (k > 1) fx.fire(p.x, p.y, p.z, 2 + k * 1.4, .8); s.play('hit', jauh, .6 + k * .3); s.play('beradu', jauh, .5 + k * .3);
  }
  /** badan sendiri yang kena: tersentak menjauh, layar bergetar dan memerah */
  terpukul(p, d) {
    const P = this.G.P, kecil = P.manusia, k = clamp(d / 10, .2, 2.4); this.kl = Math.min(1, this.kl + .4 + k * .4); this.lay = Math.min(1, this.lay + .28 + k * .3); P.shake = Math.max(P.shake, .3 + k * .5); this.efek(p, d, kecil && !P.stir, 0); P.m.nyawa?.entak(Math.min(6, 1.5 + k * 2)); if (P.stir || P.kend || this.ny.mati) return;
    const v = this.a.set(P.pos.x - p.x, 0, P.pos.z - p.z), l = v.length(); if (l < .05) v.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)); else v.multiplyScalar(1 / l); P.vel.addScaledVector(v, kecil ? 2 + k * 3.4 : 5 + k * 9); if (k > .9 && P.mode === 'ground') { P.vel.y = Math.max(P.vel.y, kecil ? 1.6 + k * 1.6 : 4 + k * 5); P.pos.y += .05; P.mode = 'air'; }
  }
  /** ledakan besar saat seseorang tumbang */
  hancur(p, tipe, jauh) {
    const G = this.G, fx = G.fx; if (jauh > 2600) return; if (WARGA[tipe]) { fx.dust(p.x, p.y + .2, p.z, 1.6, 1); fx.sparks(p.x, p.y + 1, p.z, 16, 6, [1, .85, .6]); fx.wave(p.x, p.y, p.z, 5, [1, .85, .6], .5); G.sfx.play('land', jauh, .8); return; }
    const q = new V3(p.x, p.y + SPEC[tipe].h * .55, p.z); G.P.dy.kena(q, 8.5, 1.1, tipe); fx.boom(q, 10, 1); fx.fire(q.x, q.y, q.z, 7, 1.6); fx.chunks(q.x, q.y, q.z, 26, 24, .8); fx.sparks(q.x, q.y, q.z, 70, 40, [1, .7, .3]); for (let i = 0; i < 4; i++) fx.petir(q, new V3(q.x + rnd(-13, 13), q.y + rnd(-6, 10), q.z + rnd(-13, 13)), [.6, .8, 1], 1.4); G.sfx.play('explode', jauh, 1.2); G.sfx.play('boom', jauh); G.P.shake = Math.max(G.P.shake, 1.6 / (1 + jauh / 90));
  }
  /** asap, percik, dan sengatan listrik dari badan yang sudah rusak */
  bocor(p, tipe, b, dt, jauh) {
    if (b < .3 || jauh > 800) return; const fx = this.G.fx, S = SPEC[tipe], di = () => [p.x + rnd(-S.r, S.r) * .55, p.y + (S.r > 10 ? rnd(-3, 4) : S.h * rnd(.4, .92)), p.z + rnd(-S.r, S.r) * .55], acak = (n) => Math.random() < dt * n;
    if (WARGA[tipe]) { if (b > .55 && acak(3)) { const [x, y, z] = di(); fx.sparks(x, y, z, 2, 1.2, [1, .8, .5]); } return; }
    if (acak(3 + 13 * b)) { const [x, y, z] = di(), g = lerp(.34, .10, b); fx.add(SMOKE, x, y, z, rnd(-1, 1), rnd(3, 6), rnd(-1, 1), rnd(1.6, 3), rnd(.7, 1.3), rnd(3, 5.4), g, g * .97, g * .94, .2 + b * .28); }
    if (b > .5 && acak(5 * b)) { const [x, y, z] = di(); fx.sparks(x, y, z, 7, 9, [1, .7, .3]); if (jauh < 200) this.G.sfx.play('tek', jauh, .5); } if (b > .68 && acak(3.2 * b)) { const a = new V3(...di()), c = new V3(...di()); fx.petir(a, c, [.55, .8, 1], .55); fx.add(KILAT, a.x, a.y, a.z, 0, 0, 0, .08, .8, 2.4, .6, .85, 1, .9); } if (b > .8 && acak(4)) { const [x, y, z] = di(); fx.fire(x, y, z, 1.5, .4); }
  }

  // ---------- tumbang dan muncul lagi ----------
  tumbang(o) {
    const G = this.G, P = G.P; G.langit.tumbang(); if (P.stir) G.ambil.lepas(); P.pay = null; P.q = null; P.beamT = 0; bersihJurus(P); P.m.act = null; if (P.kend && P.kend !== 'kapal') batal(P, P.m); if (P.mode === 'fly' && P.kend !== 'kapal') { P.mode = 'air'; P.airT = 1; } this.L.clear(); this.lay = 1; this.jatuh = 0; this.hancur(P.pos, P.type, 0);
    G.ui.toast(o ? `Kamu tumbang oleh ${o.nama}` : 'Kamu tumbang', 'Kapal Caping datang menjemputmu', 1); navigator.vibrate?.(180);
  }
  /** badan rebah: robot berkaki empat dan kapal ke samping, yang lain telentang. t = detik sejak tumbang */
  rebah(m, tipe, p, t) {
    const S = SPEC[tipe], r = m.root, a = clamp(t / .85, 0, 1), e = a < 1 ? a * a : 1 - .05 * Math.sin(clamp((t - .85) / .3, 0, 1) * Math.PI), orang = WARGA[tipe]; r.rotation.order = 'YXZ'; m.act = null; if (S.r > 10) { r.rotation.x += .22 * e; r.rotation.z += .5 * e; r.position.y = lerp(r.position.y, Math.max(this.G.city.ground(p.x, p.z), SEA) + 4, clamp(t / 1.6, 0, 1) ** 2); return; } if (EMPAT[tipe]) { r.rotation.z = 1.4 * e; r.position.y += S.r * .42 * e; } else { r.rotation.x = -1.5 * e; r.position.y += (orang ? .13 : S.r * .42) * e; }
  }
  tegak() { const r = this.G.P.m.root; r.rotation.x = r.rotation.z = 0; }
  /** nyawa penuh lagi di salah satu tempat ikonik, bukan di dekat tempat tumbang */
  muncul(diam) {
    const G = this.G, p = G.P.pos, L = MUNCUL.map((n) => TEMPAT.find((t) => t.n === n)).filter((t) => t && t.n !== this.lalu && Math.hypot(t.x - p.x, t.z - p.z) > 600), t = L[Math.floor(Math.random() * L.length)]; this.lalu = t.n; this.ny = nyawaBaru(kini()); this.kl = this.lay = 0; this.tegak(); if (!diam) G.bersama.kirim('h'); G.travel(t.x, t.z, `Muncul lagi di ${t.n}`, Math.atan2(t.tx - t.x, t.tz - t.z), { robot: t.robot, tx: t.tx, tz: t.tz, jemputan: 1 }); G.sfx.play('emas', 0, .7);
  }

  // ---------- tiap bingkai, sesudah semua badan ditempatkan ----------
  /** b bundas, k kilat saat kena (di bawah nol: perisai setelah muncul) */
  cat(m, b, k) { const v = m.mat?.u?.uLuka?.value; if (v) { v.x = b; v.y = k; } }
  kilat(n, k, t) { return n.kebal > t ? -.55 - .35 * Math.sin(t * .009) : k; }
  update(dt) {
    const G = this.G, B = G.bersama, P = G.P, t = kini(); if (!B.on) { if (this.on) this.bersih(); return; } this.on = 1; this.kl = Math.max(0, this.kl - dt * 4.5); this.lay = damp(this.lay, 0, 3.2, dt);
    if (this.L.size && (this.tk -= dt) < 0) { this.tk = .12; B.kirim('k', [...this.L.values()].slice(0, 8).map((q) => [q[0], bul(q[1]), q[2], q[3], q[4]])); this.L.clear(); }
    const hp = nyawaKini(this.ny, t), b = bundas(hp), k = this.kilat(this.ny, this.kl, t); for (const m of Object.values(P.mechs)) this.cat(m, b, m === P.m ? k : 0); G.env.hurt = Math.max(this.lay * (P.still ? .35 : .9), hp < 30 ? (1 - hp / 30) * (P.still ? .25 : .32 + .12 * Math.sin(t * .006)) : 0); if (!P.stir) this.bocor(P.pos, P.type, b, dt, 0);
    if (this.ny.mati) { const s = (t - this.ny.mati) / 1000; for (const q in P.key) P.key[q] = false; G.lmb = G.rmb = 0; P.tm.x = P.tm.y = 0; if (s > NYAWA.tumbang / 1000) this.muncul(); else { this.rebah(P.m, P.type, P.pos, s); G.jemput.angkat('aku', P.type, P.pos, P.m, s, true); if (s > .85 && !this.jatuh) { this.jatuh = 1; const w = P.manusia; G.fx.dust(P.pos.x, P.pos.y + .3, P.pos.z, w ? 1 : 8, 1); G.sfx.play('land', 0, w ? .4 : 1); P.shake = Math.max(P.shake, w ? .1 : .7); } } }
    for (const o of B.L.values()) { o.kl = Math.max(0, (o.kl || 0) - dt * 4.5); o.diam = o.s && o.s[8] & MENU ? (o.diam || 0) + dt : 0; if (!o.m || !o.s) continue; const c = bundas(nyawaKini(o.ny, t)); this.cat(o.m, c, this.kilat(o.ny, o.kl, t)); if (o.s[16]) continue; this.bocor(o.p, o.tipe, c, dt, o.d); if (o.ny.mati) { const s = (t - o.ny.mati) / 1000; this.rebah(o.m, o.tipe, o.p, s); G.jemput.angkat(o.id, o.tipe, o.p, o.m, s); } else if (o.rb) o.m.root.rotation.x = 0; o.rb = o.ny.mati; }
    if ((this.tanda || 0) > 0) this.tanda -= dt; const T = (this.tanda || 0) > 0; if (T !== this.tl) { this.tl = T; (this.ret ||= document.getElementById('ret')).classList.toggle('kena', T); } this.papan(hp);
  }
  /** bar nyawa di layar */
  papan(hp) { const h = Math.ceil(hp), kb = this.ny.kebal > kini(), s = h + (kb ? 'k' : ''); if (s === this.s0) return; this.s0 = s; const e = this.el ||= document.getElementById('hp'); e.querySelector(':scope>div>i').style.transform = `scaleX(${hp / 100})`; e.querySelector(':scope>b').textContent = h; e.classList.toggle('low', hp < 30); e.classList.toggle('kebal', kb); }
  /** keluar dari dunia bersama: badan mulus lagi */
  bersih() { this.on = 0; this.ny = nyawaBaru(0, 0); this.kl = this.lay = 0; this.L.clear(); this.G.env.hurt = 0; this.tegak(); for (const m of Object.values(this.G.P.mechs)) this.cat(m, 0, 0); }
}
