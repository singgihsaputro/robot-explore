// Mouse di laptop: selama bermain ia disembunyikan dan gerakannya memutar pandangan. Klik layar menyembunyikannya, Esc memunculkannya.
// Browser menolak permintaan ini sekitar satu detik setelah Esc, atau sebelum ada klik dan tombol. Penolakan itu biasa: dicoba lagi sendiri, tidak pernah dianggap tidak bisa selamanya.
const JEDA = 1300, ULANG = 5;
export class Tetikus {
  /** lihat(dx, dy): putar pandangan */
  constructor(G, cv, lihat) {
    Object.assign(this, { G, cv, lihat }); this.bisa = !!cv.requestPointerLock; this.gagal = 0; this.minta = -1e9; this.tolakan = 0; this.tepi = 0; this.t = 0; this.E = document.getElementById('tik');
    document.addEventListener('pointerlockerror', () => this.tolak()); document.addEventListener('pointerlockchange', () => { if (this.terkunci) { this.gagal = 0; this.tepi = 0; clearTimeout(this.jam); this.kenalkan(); } }); document.documentElement.addEventListener('pointerleave', () => { this.tepi = 0; });
  }
  get terkunci() { return document.pointerLockElement === this.cv; }
  /** pemain sedang bermain dengan mouse, bukan mengetik atau membuka lembar */
  get main() { const G = this.G; return G.state === 'play' && !G.nolock && !G.obrolan?.ketik && !document.querySelector('dialog[open]'); }
  /** browser ini tampaknya memang tidak mengizinkan; klik tetap dipakai menyerang, dan tiap klik tetap mencoba lagi */
  get buntu() { return !this.bisa || this.gagal > 2; }
  /** minta browser menyembunyikan mouse. Dipanggil saat mulai bermain, dan dari tiap klik dan tombol selama mouse masih tampak */
  sembunyikan() { const t = performance.now(); if (!this.bisa || !this.main || this.terkunci || t - this.minta < 250) return; this.minta = t; try { this.cv.requestPointerLock()?.catch?.(() => this.tolak()); } catch { this.tolak(); } }
  tolak() { if (this.tolakan === this.minta) return; this.tolakan = this.minta; this.gagal++; clearTimeout(this.jam); if (this.gagal <= ULANG) this.jam = setTimeout(() => this.sembunyikan(), JEDA); }
  /** mouse bergerak saat belum terkunci: pandangan tetap ikut, dan di tepi layar terus berputar. Mengembalikan true bila sudah diurus */
  gerak(e) { if (e.pointerType !== 'mouse' || !this.main || this.terkunci) return false; this.tepi = e.clientX < 3 ? -1 : e.clientX > innerWidth - 4 ? 1 : 0; if (e.target === this.cv) this.lihat(Math.max(-120, Math.min(120, e.movementX)), Math.max(-120, Math.min(120, e.movementY))); return true; }
  /** sekali saja: cara memunculkan mouse lagi */
  kenalkan() { const G = this.G; if (G.simpan.get('tikus') || this.kn) return; this.kn = 1; setTimeout(() => { if (!this.terkunci) { this.kn = 0; return; } G.simpan.set('tikus', 1); G.ui.toast('Mouse disembunyikan', 'Tekan Esc untuk memunculkannya lagi'); }, 5200); }
  update(dt) {
    const m = this.main && !this.G.ui.touch, lepas = m && !this.terkunci; document.body.classList.toggle('tikus', m); if (lepas && this.tepi) this.lihat(this.tepi * dt * 760, 0); this.t = lepas ? this.t + dt : 0; const E = this.E, ada = this.t > .7; if (E.hidden === ada) E.hidden = !ada; const b = this.buntu; if (ada && E.dataset.b !== String(b)) { E.dataset.b = b; E.querySelector('span').innerHTML = b ? 'Browser ini belum mengizinkan mouse disembunyikan. <b>Geser mouse</b> untuk melihat, atau buka gimnya di Chrome' : '<b>Klik layar</b> untuk menyembunyikan mouse'; }
  }
}
