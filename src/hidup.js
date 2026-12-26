// Tanda hidup semua karakter: kedip, lirikan, menoleh sendiri, napas yang makin berat saat lelah, dan badan yang lentur.
import { clamp, damp, angd } from './shared.js';
const acak = (a, b) => a + Math.random() * (b - a), ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export class Nyawa {
  /** o: { kedip: [menutup, tertutup, membuka] detik, jeda: [pendek, panjang] antar kedip, laju: [tenang, lelah] napas per detik, pulih: detik sampai napas tenang, pegas: kekakuan badan, redam, condong: rad per m/s2 } */
  constructor(o = {}) {
    Object.assign(this, { kd: [.07, .035, .15], jeda: [1.7, 5.4], laju: [.25, .66], pulih: 13, pegas: 11, redam: .62, condong: .012, ...o });
    this.tutup = 0; this.k = 0; this.kt = -1; this.kn = 0; this.kj = acak(.5, 3); this.sl = 0; // kedip
    this.lx = this.ly = 0; this.gx = this.gy = 0; this.gj = 1; // lirikan mata -1..1: x ke kiri badan, y ke atas
    this.toleh = this.dongak = 0; this.tx = this.ty = 0; this.tj = acak(2, 5); // menoleh sendiri, rad: toleh ke kiri, dongak positif = menunduk
    this.f = Math.random(); this.lelah = 0; this.napas = 0; this.dalam = .4; this.hembus = 0; // napas 0 kosong .. 1 penuh
    this.kibas = 0; this.kbt = acak(2, 6); this.kbs = 1; // kibasan ekor dan telinga
    this.angguk = this.av = 0; this.turun = this.tv = 0; this.v0 = null; this.miring = this.mv = 0; // pegas badan
  }
  /** kedipkan mata n kali */
  kedip(n = 1) { if (this.kt < 0) { this.kt = 0; this.kn = n; } }
  /** badan tersentak ke bawah, v dalam m/s */
  entak(v) { this.tv -= v; if (v > this.pegas * .12) this.kedip(); }
  /** s: { v: laju maju, vs: laju ke samping, giat: 0..1, silau: 0..1, diam: 0..1, lihat: { x, y } arah yang dilihat atau null } */
  update(dt, s) {
    if (!(dt > 0)) return; dt = Math.min(dt, .1); const diam = s.diam ?? 0;
    // kedip: menutup cepat, membuka lebih pelan, kadang dua kali
    if ((this.kj -= dt) < 0) { this.kj = acak(...this.jeda); this.kedip(Math.random() < .17 ? 2 : 1); }
    this.k = 0; if (this.kt >= 0) { const [a, b, c] = this.kd, t = this.kt += dt; this.k = t < a ? ss(0, a, t) : t < a + b ? 1 : 1 - ss(a + b, a + b + c, t); if (t > a + b + c) { if (--this.kn > 0) this.kt = 0; else this.kt = -1; } }
    this.sl = damp(this.sl, clamp(s.silau || 0, 0, 1), 3, dt);
    // menoleh sendiri saat berdiri; mata mendahului kepala
    if ((this.tj -= dt) < 0) { this.tj = acak(1.6, 5.5) * (this.tx ? .7 : 1); const p = Math.random() < .42; this.tx = p ? 0 : acak(-.75, .75); this.ty = p ? 0 : acak(-.16, .20); if (Math.random() < .55) this.kedip(); }
    const L = s.lihat, wx = L ? L.x : this.tx * diam, wy = L ? L.y : this.ty * diam; this.toleh = damp(this.toleh, wx, 3.4, dt); this.dongak = damp(this.dongak, wy, 3.4, dt);
    if ((this.gj -= dt) < 0) { this.gj = acak(.35, 2.4); this.gx = acak(-.45, .45) * (Math.random() < .5 ? .4 : 1); this.gy = acak(-.30, .30); }
    const sx = clamp((wx - this.toleh) * 2.4, -1, 1), sy = clamp((this.dongak - wy) * 2.4, -1, 1); this.lx = damp(this.lx, clamp(this.gx * (L ? .25 : 1) + sx, -1, 1), 38, dt); this.ly = damp(this.ly, clamp(this.gy * (L ? .25 : 1) + sy, -1, 1), 38, dt);
    this.tutup = 1 - (1 - this.k) * (1 - this.sl * .42) * (1 - Math.max(0, -this.ly) * .30);
    // napas: tarikan lebih singkat daripada embusan, makin cepat dan dalam saat lelah
    const gi = clamp(s.giat || 0, 0, 1); this.lelah = gi > this.lelah ? this.lelah + (gi - this.lelah) * Math.min(1, dt / 4.5) : Math.max(gi, this.lelah - dt / this.pulih); this.f += dt * (this.laju[0] + (this.laju[1] - this.laju[0]) * this.lelah); const f0 = this.fl; if (this.f >= 1) this.f -= 1; this.hembus = f0 !== undefined && f0 < .43 && this.f >= .43 ? 1 : 0; this.fl = this.f;
    this.napas = this.f < .43 ? ss(0, .43, this.f) : 1 - ss(.43, .90, this.f); this.dalam = damp(this.dalam, .38 + .62 * this.lelah, 1.5, dt);
    if ((this.kbt -= dt) < -1) { this.kbt = acak(1.6, 7); this.kbs = Math.random() < .5 ? -1 : 1; } const kb = this.kbt < 0 ? -this.kbt : 9; this.kibas = kb < 1 ? Math.exp(-kb * 6) * Math.sin(kb * 23) : 0;
    // badan seperti pegas: mengangguk saat mengerem, menekuk saat mendarat, miring saat didorong ke samping
    const v = s.v || 0, vs = s.vs || 0; if (this.v0 === null || Math.abs(v - this.v0) > 60) { this.v0 = v; this.vs0 = vs; } const a = clamp((v - this.v0) / dt, -40, 40), b = clamp((vs - this.vs0) / dt, -40, 40); this.v0 = v; this.vs0 = vs; const n = Math.ceil(dt * this.pegas * 2.5), h = dt / n, w2 = this.pegas ** 2, d2 = 2 * this.redam * this.pegas;
    for (let i = 0; i < n; i++) { this.av += ((a * this.condong - this.angguk) * w2 - this.av * d2) * h; this.angguk += this.av * h; this.mv += ((b * this.condong - this.miring) * w2 - this.mv * d2) * h; this.miring += this.mv * h; this.tv += (-this.turun * w2 - this.tv * d2) * h; this.turun += this.tv * h; }
  }
}
/** yang dirasakan badan pemain sekarang: laju menurut arah badan, silau matahari dan hujan, kamera yang ditatap, dan kerasnya pendaratan. mata = tinggi mata (m) */
export function rasa(P, mata) {
  const v = P.vel, p = P.pos, e = P.env, c = e.cam.position, si = Math.sin(P.yaw), co = Math.cos(P.yaw), dx = c.x - p.x, dz = c.z - p.z, h = Math.hypot(dx, dz) || 1, a = angd(P.yaw, Math.atan2(dx, dz)), diam = v.x * v.x + v.z * v.z < .3 && P.mode !== 'fly', S = e.sun, sx = S.position.x - S.target.position.x, sy = S.position.y - S.target.position.y, sz = S.position.z - S.target.position.z, sl = Math.hypot(sx, sy, sz) || 1;
  const t = P.tdr || 0; P.tdr = 0; const terik = S.intensity > 1.2 ? clamp(((sx * si + sz * co) / sl - .45) * 2.2, 0, 1) * (1 - (e.rain || 0)) : 0;
  return { maju: v.x * si + v.z * co, sisi: v.x * co - v.z * si, silau: Math.max(terik, (e.rain || 0) * .55 * (P.roofed ? 0 : 1)), lihat: diam && Math.abs(a) < 1.3 ? { x: clamp(a, -1.05, 1.05), y: clamp(-Math.atan2(c.y - p.y - mata, h), -.6, .45) } : null, tdr: t };
}
/** garis tengah mata robot dari titik-titik [samping1, tinggi, samping2]: tinggi = a + b * samping; k = 1 / setengah tinggi; ax = sumbu samping yang lebih panjang */
export function garisMata(T) {
  if (!T.length) return null; const R = [0, 2].map((j) => Math.max(...T.map((q) => q[j])) - Math.min(...T.map((q) => q[j]))), j = R[0] > R[1] ? 0 : 2, n = T.length; let su = 0, sy = 0, uu = 0, uy = 0; for (const q of T) { su += q[j]; sy += q[1]; uu += q[j] * q[j]; uy += q[j] * q[1]; }
  const b = (n * uy - su * sy) / (n * uu - su * su || 1), a = (sy - b * su) / n; return { a, b, k: 1 / Math.max(...T.map((q) => Math.abs(q[1] - a - b * q[j]))), ax: j };
}
/** watak tiap robot: seberapa cepat berkedip dan bernapas, seberapa berat badannya */
export const WATAK = {
  macan: { kd: [.09, .05, .18], jeda: [2, 6.5], laju: [.24, .85], pulih: 10, pegas: 5.6, redam: .40, condong: -.0034, dada: .030, uap: 1.3 },
  karvanth: { kd: [.10, .06, .22], jeda: [2.4, 7], laju: [.20, .70], pulih: 11, pegas: 5.2, redam: .42, condong: -.0036, dada: .026, uap: 1.1 },
  gatot: { kd: [.08, .05, .14], jeda: [2.6, 7.5], laju: [.15, .40], pulih: 9, pegas: 5.0, redam: .50, condong: .0036, dada: .010, uap: .8 },
  lain: { kd: [.07, .05, .12], jeda: [2.6, 7.5], laju: [.16, .42], pulih: 8, pegas: 6.0, redam: .55, condong: .0034, dada: .009, uap: .6 },
};
/** satu bingkai tanda hidup robot m: kedip pelat mata, kepala yang menoleh, dada mengembang, pegas badan */
export function hidupi(m, dt, s) {
  const n = m.nyawa ||= new Nyawa(WATAK[m.type] || WATAK.lain), yw = s.look?.yaw || 0, dp = !!s.lihat || Math.abs(yw) > 1.9, i = dp ? 1 : 1 - clamp(Math.abs(yw) * 1.6 - .2, 0, 1), L = m.lk ||= { x: 0, y: 0 };
  if (s.tdr > 4) n.entak(Math.min(8, s.tdr * .16)); n.update(dt, { v: s.maju ?? s.v, vs: s.sisi || 0, giat: s.giat || 0, silau: s.silau, lihat: s.lihat, diam: s.mode === 'ground' && s.v < .6 && !m.act ? 1 : .15 });
  L.x = damp(L.x, dp ? 0 : clamp(yw, -1.1, 1.1), 7, dt); L.y = damp(L.y, dp ? 0 : clamp(s.look?.pitch || 0, -.7, .6), 7, dt); m.look.x = clamp(L.x + n.toleh * i, -1.2, 1.2); m.look.y = L.y + n.dongak * i;
  const u = m.mat.u.uKd; if (u) u.value = m.view ? 0 : n.tutup; if (m.jaladada === undefined) { const N = m.n?.chest || m.n?.torso; m.jaladada = N ? N.children.filter((c) => c.isMesh).slice(0, 1) : []; } const d = 1 + n.napas * n.dada * (.45 + .75 * n.dalam); for (const c of m.jaladada) c.scale.set(d, d, d);
  return n;
}
