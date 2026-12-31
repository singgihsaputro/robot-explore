// Layar depan: siapa yang sedang main online di dunia bersama, dan berapa kali gim ini sudah dimainkan. Datanya dari `/api/depan` di worker/index.js.
// Hanya bertanya selama layar depan terlihat. Bila servernya tidak ada atau bermasalah, bagian ini disembunyikan dan gimnya tetap jalan seperti biasa.
import { ikon } from './ikon.js';
const JEDA = 15000, USANG = 60000;
const buat = (t, c, isi) => { const e = document.createElement(t); if (c) e.className = c; if (isi !== undefined) e.textContent = isi; return e; };
export class Depan {
  constructor() { this.E = document.getElementById('onl'); this.nama = null; this.main = 0; this.semua = false; this.tanya = -1e9; this.kabar = 0; this.kunci = null; this.cek(); this.jam = setInterval(() => this.cek(), 2500); document.addEventListener('visibilitychange', () => this.cek()); addEventListener('resize', () => this.gambar()); }
  get terlihat() { const s = document.body.dataset.s; return !document.hidden && (s === 'load' || s === 'ready'); }
  async cek() {
    const t = performance.now(); if (!this.terlihat || this.sibuk || t - this.tanya < JEDA) return; this.tanya = t; this.sibuk = true;
    try { const r = await fetch('/api/depan', { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (r.status === 404) clearInterval(this.jam); /* gim dibuka tanpa servernya */ if (!r.ok) throw r.status; const { nama, main } = await r.json(); this.nama = Array.isArray(nama) ? nama.map(String) : null; this.main = main > 0 ? main : this.main; this.kabar = performance.now(); this.gambar(); } catch { if (!this.kabar || performance.now() - this.kabar > USANG) this.E.hidden = true; }
    this.sibuk = false;
  }
  /** nama yang tidak muat diringkas jadi tombol "+3 lagi". Di layar pendek daftarnya hanya satu baris */
  gambar() {
    if (!this.kabar) return; const N = this.nama, n = N?.length || 0, sempit = innerWidth <= 760, sebaris = sempit && innerHeight <= 700, muat = sebaris || innerHeight <= 480 ? 3 : sempit ? 6 : 10, buka = this.semua && n > 1, k = JSON.stringify([N, this.main, muat, buka, sebaris && innerWidth]); if (k !== this.kunci) {
      this.kunci = k; const E = this.E, fokus = E.contains(document.activeElement), isi = []; E.classList.toggle('sepi', !n); E.classList.toggle('buka', buka); E.hidden = false;
      if (this.main) { const p = buat('p', 'kali'), i = buat('i'); i.append(ikon('main')); p.append(i, 'Sudah dimainkan ', buat('b', '', `${this.main.toLocaleString('id-ID')} kali`)); isi.push(p); }
      if (N) { const p = buat('p', 'orang'); p.append(buat('i'), buat('b', '', n ? `${n} orang` : 'Belum ada orang'), n ? ' sedang main online' : ' yang main online'); isi.push(p); }
      const L = buat('ul'), li = buat('li', 'lagi'), b = buat('button'); let m = buka ? n : Math.min(n, muat); if (n) { for (const q of N.slice(0, m)) L.append(buat('li', '', q)); li.append(b); L.append(li); isi.push(L); b.setAttribute('aria-expanded', buka); b.onclick = () => { this.semua = !buka; this.gambar(); }; }
      E.replaceChildren(...isi); const tombol = () => { li.hidden = m === n && !buka; b.textContent = buka ? 'Ringkas' : `+${n - m} lagi`; }; tombol(); if (sebaris && !buka) while (m > 1 && L.scrollWidth > L.clientWidth) { li.previousSibling.remove(); m--; tombol(); } if (fokus) b.focus();
    } this.E.hidden = !this.E.firstChild;
  }
}
