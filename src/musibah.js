// Bencana berkala di dunia bersama, sisi pemain: memberi peringatan, menjalankan gelombang yang sedang berlangsung, dan menyusulkan kerusakan bagi yang baru masuk.
// Jadwalnya bala.js, kejadiannya bencana.js. Yang memulihkan kota adalah server (cekBala di worker/ruang.js).
import { BALA, bala, nomorBala } from './bala.js';
import { JENIS } from './bencana.js';
export class Musibah {
  constructor(G) { this.G = G; this.n = this.siap = null; this.g = -1; /* di mode uji (?manual) bencana tidur, supaya uji lain tidak bergantung pada jam */ this.tidur = new URLSearchParams(location.search).has('manual'); }
  /** { ada, q bencananya, w gelombang sekarang atau yang pertama, sisa milidetik sampai selesai atau sampai datang }; null saat main sendiri */
  keadaan() {
    const L = this.G.langit; if (!this.G.bersama.on || L.selisih === null) return null; const t = L.kini, n = nomorBala(t), e = t - n * BALA.tiap; if (e >= BALA.lama) { const q = bala(n + 1); return { ada: false, q, w: q.gel[0], sisa: q.mulai - t }; }
    const q = bala(n); let k = q.gel.length - 1; while (k > 0 && q.gel[k].t > e) k--; return { ada: true, q, k, w: q.gel[k], sisa: BALA.lama - e, e };
  }
  teks(s) { return `${JENIS[s.q.jenis].n}${s.w.nama ? ' di sekitar ' + s.w.nama : ''}`; }
  update() {
    const G = this.G, s = this.tidur ? null : this.keadaan(); if (!s) { this.n = this.siap = null; return; }
    if (!s.ada) { if (s.sisa < BALA.siap && this.siap !== s.q.n) { this.siap = s.q.n; G.ui.toast(`Bencana ${Math.max(5, Math.round(s.sisa / 5000) * 5)} detik lagi`, this.teks(s), 1); G.sfx.play('horn', 0, .5); } return; }
    if (G.ang.on) return; if (this.n !== s.q.n) { this.n = s.q.n; this.g = -1; } if (s.k <= this.g) return;
    // gelombang yang terlewat hanya menyusulkan kerusakannya, tanpa pertunjukan
    for (let i = this.g + 1; i < s.k; i++) G.bc.terlewat(s.q.jenis, s.q.gel[i]); this.g = s.k; const habis = (s.q.gel[s.k + 1]?.t ?? BALA.lama) - s.e; if (habis > BALA.cukup) G.bc.mulai(s.q.jenis, s.w.i, { ...s.w }); else G.bc.terlewat(s.q.jenis, s.w);
  }
}
