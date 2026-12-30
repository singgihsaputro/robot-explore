// Obrolan dunia bersama sambil main, kabar siapa mengalahkan siapa, serta catatan menang dan kalah.
// Pesan disaring dan dibatasi server (pesanBersih dan obrol di worker/ruang.js) dan tidak disimpan. Catatan seumur main hanya ada di perangkat pemain.
const $ = (q) => document.querySelector(q), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** baris yang disimpan di layar, dan lama satu baris tampil saat tidak mengetik (milidetik) */
const BARIS = 40, TAMPIL = 11000;
const WARNA = ['#ffcf70', '#8fd3ff', '#a7e88a', '#ffa69a', '#d8b4ff', '#7fe3d0', '#ffb3d9', '#e8d9a0'];
export class Obrolan {
  constructor(G) {
    this.G = G; this.ketik = false; this.bisu = new Set(); this.tampil = G.simpan.get('obrol') !== 0; this.sesi = [0, 0]; const r = G.simpan.get('rekor'); this.rekor = Array.isArray(r) && r.length === 2 && r.every((v) => Number.isInteger(v) && v >= 0) ? r : [0, 0];
    const f = this.f = $('#obf'), i = this.i = $('#obi'); this.d = $('#obl'); f.onsubmit = (e) => { e.preventDefault(); this.kirim(); };
    // tombol yang ditekan di kotak ini tidak boleh menggerakkan robot
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); this.tutup(); } }); i.addEventListener('keyup', (e) => e.stopPropagation()); i.addEventListener('blur', () => setTimeout(() => { if (this.ketik && document.activeElement !== i && !f.contains(document.activeElement)) this.tutup(); }, 120));
    document.body.classList.toggle('tanpaobrol', !this.tampil); document.body.classList.toggle('belumobrol', !G.simpan.get('ngobrol')); this.gambarRekor(); /* mode uji: pemberitahuan tidak muncul sendiri */ this.diam = new URLSearchParams(location.search).has('manual');
  }
  /** beri tahu bahwa di sini bisa mengobrol, sesudah sapaan selamat datang selesai, sampai pemain ini pernah mengirim pesan. Menunggu kalau sedang di menu atau tumbang */
  sapa(jeda = 3900, sisa = 12) { if (this.diam || this.G.simpan.get('ngobrol')) return; clearTimeout(this.tS); this.tS = setTimeout(() => { const G = this.G; if (!G.bersama.on || this.ketik) return; if (G.state !== 'play' || G.luka.mati) { if (sisa) this.sapa(1500, sisa - 1); return; } G.ui.toast('Kamu bisa ngobrol di sini', G.ui.touch ? 'Sentuh ikon obrolan yang menyala di atas' : 'Tekan Enter untuk menulis ke semua pemain', innerHeight > 480); }, jeda); }
  /** masuk dunia bersama: tampilkan obrolan beberapa menit terakhir */
  mulai(L) { this.d.textContent = ''; this.bisu.clear(); this.sesi = [0, 0]; this.gambarRekor(); for (const m of Array.isArray(L) ? L.slice(-6) : []) this.baris(m[0], m[1], m[2]); }
  buka() { const G = this.G; if (!G.bersama.on || G.state !== 'play' || this.ketik) return; if (!this.tampil) this.saklar(); this.ketik = true; for (const k in G.P.key) G.P.key[k] = false; G.lmb = G.rmb = 0; this.f.hidden = false; document.body.classList.add('mengetik'); this.i.focus({ preventScroll: true }); this.d.scrollTop = 1e6; }
  tutup() { if (!this.ketik) return; this.ketik = false; this.f.hidden = true; document.body.classList.remove('mengetik'); this.i.blur(); const t = performance.now(); for (const e of this.d.children) e.classList.toggle('lama', t - e.t > TAMPIL); }
  kirim() { const s = this.i.value.replace(/\s+/g, ' ').trim(); if (s) { this.G.bersama.kirim('c', s.slice(0, 120)); this.i.value = ''; this.G.simpan.set('ngobrol', 1); document.body.classList.remove('belumobrol'); } this.tutup(); }
  saklar() { this.tampil = !this.tampil; this.G.simpan.set('obrol', this.tampil ? 1 : 0); document.body.classList.toggle('tanpaobrol', !this.tampil); }
  bisukan(id) { if (!this.bisu.delete(id)) { this.bisu.add(id); for (const e of [...this.d.children]) if (e.dari === id) e.remove(); } }
  /** ['c', id, nama, isi], atau ['c', 0, sebab] bila pesan kita ditolak */
  terima([, id, nama, isi]) { if (!id) { this.G.ui.toast(nama === 'ulang' ? 'Pesan yang sama baru saja terkirim' : 'Pelan-pelan, tunggu sebentar sebelum mengirim lagi'); return; } if (!this.bisu.has(id)) this.baris(id, nama, isi); }
  baris(id, nama, isi) { const e = el('p'), b = el('b', '', nama + ':'); b.style.color = id === this.G.bersama.id ? 'var(--ak)' : WARNA[id % WARNA.length]; e.append(b, ' ', el('span', '', isi)); this.tambah(e, id); }
  kabar(teks) { this.tambah(el('p', 'kbr', teks), 0); }
  tambah(e, dari) { e.t = performance.now(); e.dari = dari; this.d.append(e); while (this.d.children.length > BARIS) this.d.firstChild.remove(); this.d.scrollTop = 1e6; setTimeout(() => { if (!this.ketik) e.classList.add('lama'); }, TAMPIL); }
  /** ['x', pemenang, menangnya, yang kalah, kalahnya] sejak mereka masuk */
  tumbang([, a, m, b, k]) {
    const B = this.G.bersama, A = B.L.get(a), O = B.L.get(b), nm = (id, o) => (id === B.id ? 'Kamu' : o?.nama || 'Seseorang'); if (A) A.mn = m; if (O) O.kh = k; if (a === B.id) { this.sesi[0] = m; this.rekor[0]++; } if (b === B.id) { this.sesi[1] = k; this.rekor[1]++; }
    if (a === B.id || b === B.id) { this.G.simpan.set('rekor', this.rekor); this.gambarRekor(); } this.kabar(b === B.id ? `Kamu dikalahkan ${nm(a, A)}` : `${nm(a, A)} mengalahkan ${nm(b, O)}`); this.G.ui.dunia();
  }
  gambarRekor() { const [a, b] = document.querySelectorAll('#rk b'); a.textContent = this.sesi[0]; b.textContent = this.sesi[1]; }
}
