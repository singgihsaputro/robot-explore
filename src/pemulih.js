// Pemulih Kota: isi kapsul yang bukan senjata. Yang membawanya bisa membangunkan lagi semua yang roboh, sekali pakai, dan terlihat di layar semua pemain.
// Server yang menghapus kerusakannya (pulihkan di worker/ruang.js). Di sini: gunungan yang melayang di atas kepala pembawanya, tombolnya, gelombang cahaya, dan gedung yang bangkit dari puing.
import * as THREE from 'three';
import { U, rnd, sstep } from './shared.js';
import { SPEC, WARGA } from './player.js';
import { PEMULIH, kiriman } from './kiriman.js';
import { KILAT, SPARK } from './fx.js';
import { bahanAlat } from './alat.js';
const V3 = THREE.Vector3, W = PEMULIH.w, EMAS = [1, .78, .30];
/** laju gelombang (m/detik), lama satu gedung bangkit (detik), jauhnya yang digerakkan (m) */
export const BANGKIT = { laju: 300, lama: 2.6, jauh: 1500 };

export class Pemulih {
  constructor(G) { this.G = G; this.punya = 0; this.L = []; this.D = new Map(); this.minta = 0; this.gl = null; }
  // ---------- membawa ----------
  /** kabar server: kapsul k diambil pemain id */
  dapat(k, id) {
    const G = this.G, B = G.bersama; if (id !== B.id) { const o = B.L.get(id); if (o) { o.daya = 1; G.ui.toast(`${o.nama} mendapat ${PEMULIH.nama}`, PEMULIH.ket); } return; } this.pegang(k); G.ui.toast(`Dapat ${PEMULIH.nama}`, `${PEMULIH.ket}. ${G.ui.touch ? 'Sentuh Pulihkan kota' : 'Tekan R'} kapan saja`, 1); G.sfx.play('pasang');
  }
  pegang(k) { this.punya = k; this.minta = 0; document.body.classList.toggle('daya', !!k); }
  /** pembawanya tumbang atau keluar: kekuatannya kembali ke kapsulnya selama kapsul itu belum kedaluwarsa */
  balik(k, id) { const G = this.G, o = G.bersama.L.get(id), n = kiriman(k).nama; if (o) o.daya = 0; if (this.punya === k) this.pegang(0); G.ui.toast(`${PEMULIH.nama} kembali ke kapsulnya`, `Di ${n}, siapa cepat dia dapat`); }
  /** tombol R */
  pakai() { const G = this.G; if (!this.punya || !G.bersama.on || G.luka.mati || this.minta > performance.now()) return; this.minta = performance.now() + 1500; G.bersama.kirim('u'); }

  // ---------- memulihkan ----------
  /** kota dipulihkan server. id pembawanya dan letaknya; tanpa itu berarti hari baru */
  pulih(id, x, z) {
    const G = this.G, B = G.bersama, c = G.env.cam.position, siapa = B.L.get(id), aku = id === B.id, L = G.city.rebah(c, BANGKIT.jauh, G.env.q.tower); if (siapa) siapa.daya = 0; if (aku) this.pegang(0); if (!Number.isFinite(x)) { x = c.x; z = c.z; } G.kotaBaru(); if (G.ang.on) return;
    // yang dekat dibuat tampak roboh dulu, lalu bangkit saat gelombangnya lewat. Fisikanya sudah utuh sejak sekarang
    const t = U.uTime.value; for (const q of this.L) q.q.puing = 0; this.L = L.map((q) => ({ ...q, t0: t + .35 + Math.hypot(q.x - x, q.z - z) / BANGKIT.laju, lama: q.m === 2 ? 2.8 + q.H * .02 : 1.6 + Math.sqrt(q.H * .3), s: 0 })); for (const q of this.L) this.tulis(q, Math.max(.001, t - 60)); const y = Math.max(0, G.city.ground(x, z)), dk = Math.hypot(x - c.x, z - c.z); this.usai(); this.gl = { x, y, z, t: 0, n: 0, m: G.langit.benda('pulih'), s: G.langit.sinar(EMAS) }; { const u = this.emas ||= bahanAlat(), g = this.gl, l = Math.max(.1, dk), j = Math.max(0, 145 - dk) / l; u.u.uNyala.value.setRGB(...EMAS).multiplyScalar(2.4); g.m.material = u; if (dk < 1) g.gx = x, g.gz = z + 145; else { g.gx = x + (x - c.x) * j; g.gz = z + (z - c.z) * j; } } G.env.flash = Math.max(G.env.flash, .5); G.env.mark(6);
    if (dk < 2500) { G.fx.sparks(x, y + 14, z, 60, 46, EMAS); if (dk < 400) G.P.shake = Math.max(G.P.shake, .5); } G.sfx.play('gong', dk * .2, 1); G.sfx.play('emas', dk * .2, 1); if (L.length) G.sfx.play('beliung', 60, .5); this.L.sort((a, b) => a.t0 - b.t0);
  }
  tulis(q, t) { const C = this.G.city; q.q.puing = t ? 1 : 0; C.wb(q.slot, 0, t, t ? q.a : 0, t ? q.m : 0, C.btA[q.slot * 8 + 3]); }
  bangkit(dt) {
    const G = this.G, fx = G.fx, t = U.uTime.value, g = this.gl; if (g) {
      g.t += dt; const M = [[.1, 260, .9], [.4, 620, 1.7], [.8, 1300, 3.2]]; while (g.n < M.length && g.t >= M[g.n][0]) { const [, r, T] = M[g.n]; fx.wave(g.x, g.y + 1, g.z, r, g.n % 2 ? W : EMAS, T); g.n++; }
      // gunungan raksasa berdiri di arah pemakainya, paling dekat 145 m dari kamera supaya terlihat utuh, berputar, lalu kembali mengecil
      const k = sstep(0, .8, g.t) * (1 - sstep(3.1, 3.8, g.t)), s = 46 * k + .01, Y = g.y + 16 + 30 * k; g.m.visible = g.s.visible = k > .004; g.m.scale.setScalar(s); g.m.position.set(g.gx, Y, g.gz); g.m.rotation.set(0, 1.2 + g.t * .9 + 5 * (1 - sstep(0, 1.1, g.t)), 0); g.s.position.set(g.x, g.y, g.z); g.s.rotation.x = -Math.PI / 2; g.s.scale.set(5 * k + .1, 5 * k + .1, 900); g.s.material.uniforms.a.value = .32 * k;
      if (k > .3) for (let i = 0; i < 3; i++) { const a = rnd(6.28), r = rnd(4, 40) * k; fx.add(SPARK, g.gx + Math.cos(a) * r, g.y + rnd(2, 90), g.gz + Math.sin(a) * r, 0, rnd(12, 34), 0, rnd(.7, 1.5), .5, .05, ...(i ? EMAS : W)); } if (g.t > 3.8) this.usai();
    }
    // tingkat rendah: petanya cukup dikirim ke kartu grafis dua gambar sekali
    this.gj = !this.gj; if (!this.L.length || G.env.q.tower < 20 && this.gj) return;
    this.L = this.L.filter((q) => {
      if (q.q.dead || q.T && G.city.tiles.get(q.T.k) !== q.T) { q.q.puing = 0; return false; } const u = (t - q.t0) / BANGKIT.lama; if (u < 0) return true; if (u >= 1) { this.tulis(q, 0); return false; }
      if (!q.s) { q.s = 1; const dk = Math.hypot(q.x - G.env.cam.position.x, q.z - G.env.cam.position.z), y = Math.max(0, G.city.ground(q.x, q.z)); if (dk < 900) { for (let i = 0; i < 5; i++) { const a = rnd(6.28); fx.dust(q.x + Math.cos(a) * q.R, y + 1, q.z + Math.sin(a) * q.R, Math.min(12, 3 + q.R * .2), .8); } const c = q.H > 60 ? EMAS : W; for (const h of [.12, .45, .8]) fx.sparks(q.x, y + q.H * h, q.z, 14, 10 + q.R * .8, c); fx.wave(q.x, y + .6, q.z, q.R * 2.2, c, .9); fx.add(KILAT, q.x, y + 4, q.z, 0, 8, 0, .5, q.R * .6, q.R * 1.5, ...c, .5); G.sfx.play('crumble', dk, .6); } }
      const e = u * u * (3 - 2 * u); this.tulis(q, t - q.lama * (1 - e) - .001); return true;
    });
  }

  // ---------- gunungan di atas kepala ----------
  gambar(id, tipe, p, badan) {
    const L = this.G.langit; let m = this.D.get(id); if (!m) this.D.set(id, m = L.benda('pulih')); const h = WARGA[tipe], sk = h ? .46 : 6.5, t = U.uTime.value; m.visible = true; m.scale.setScalar(sk); m.position.set(p.x, p.y + (badan || SPEC[tipe].h) + sk * .72 + (h ? .5 : 4.5) + Math.sin(t * 1.6) * sk * .05, p.z); m.rotation.set(0, t * 1.1, 0); if (!h && Math.random() < .12) this.G.fx.sparks(m.position.x, m.position.y, m.position.z, 1, 3, EMAS); return m;
  }
  update(dt) {
    const G = this.G, B = G.bersama; this.bangkit(dt); if (!B.on) { if (this.punya || this.D.size) this.bersih(); return; } const ada = new Set(), P = G.P; if (this.punya && !G.luka.mati && !G.ang.on && !P.stir) { ada.add(0); this.gambar(0, P.type, P.m.root.position); } for (const o of B.L.values()) if (o.daya && o.m && o.s && !o.ny.mati && !o.s[16]) { ada.add(o.id); this.gambar(o.id, o.tipe, o.p); } for (const [id, m] of this.D) if (!ada.has(id)) { G.env.scene.remove(m); this.D.delete(id); }
  }
  usai() { const g = this.gl; if (!g) return; this.gl = null; for (const m of [g.m, g.s]) this.G.env.scene.remove(m); g.s.material.dispose(); }
  bersih() { this.pegang(0); this.usai(); for (const q of this.L) { q.q.puing = 0; if (!q.q.dead) this.tulis(q, 0); } this.L.length = 0; for (const m of this.D.values()) this.G.env.scene.remove(m); this.D.clear(); }
}
