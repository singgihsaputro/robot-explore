// Obrolan dunia bersama sambil main, kabar siapa mengalahkan siapa, serta catatan menang dan kalah.
// Pesan disaring dan dibatasi server (pesanBersih dan obrol di worker/ruang.js) lalu tersimpan di sana. Saat kotaknya terbuka, menggulir ke atas memuat pesan yang lebih lama. Catatan menang kalah seumur main hanya ada di perangkat pemain.
const $ = (q) => document.querySelector(q), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
/** baris yang disimpan di layar saat tertutup dan saat riwayat dibuka, dan lama satu baris tampil penuh (milidetik). Sesudahnya hanya beberapa yang terbaru yang tinggal (.lama di style.css) */
const BARIS = 40, PENUH = 800, TAMPIL = 11000;
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], hari = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }, jam = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0'); };
const tanggal = (h) => { const s = Math.round((hari(Date.now()) - h) / 864e5), d = new Date(h); return s === 0 ? 'Hari ini' : s === 1 ? 'Kemarin' : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`; };
const WARNA = ['#ffcf70', '#8fd3ff', '#a7e88a', '#ffa69a', '#d8b4ff', '#7fe3d0', '#ffb3d9', '#e8d9a0'];
export class Obrolan {
  constructor(G) {
    this.G = G; this.ketik = false; this.bisu = new Set(); /* nama yang dibisukan, untuk pesan lama yang tidak punya nomor pemain */ this.bisuN = new Set(); this.awal = 0; this.habis = true; this.minta = 0; this.tampil = G.simpan.get('obrol') !== 0; this.sesi = [0, 0]; const r = G.simpan.get('rekor'); this.rekor = Array.isArray(r) && r.length === 2 && r.every((v) => Number.isInteger(v) && v >= 0) ? r : [0, 0];
    const f = this.f = $('#obf'), i = this.i = $('#obi'); this.d = $('#obl'); f.onsubmit = (e) => { e.preventDefault(); this.kirim(); };
    // tombol yang ditekan di kotak ini tidak boleh menggerakkan robot
    i.addEventListener('keydown', (e) => { e.stopPropagation(); const g = { ArrowUp: -60, ArrowDown: 60, PageUp: -300, PageDown: 300 }[e.key]; if (g) { e.preventDefault(); this.d.scrollTop += g; } }); i.addEventListener('keyup', (e) => e.stopPropagation()); this.d.addEventListener('scroll', () => this.gulir(), { passive: true });
    addEventListener('keydown', (e) => { if (this.ketik && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.tutup(); } }, true);
    // kursor bisa sedang terkunci untuk kamera, jadi roda di mana pun menggulir riwayat selama kotaknya terbuka
    addEventListener('wheel', (e) => { if (!this.ketik) return; e.stopImmediatePropagation(); if (!this.d.contains(e.target)) this.d.scrollTop += e.deltaY; }, { capture: true, passive: true });
    // di HP kotaknya tetap terbuka saat papan ketik ditutup, supaya riwayatnya bisa dibaca sambil main
    i.addEventListener('blur', () => setTimeout(() => { if (G.ui.touch) return; if (this.ketik && document.activeElement !== i && !f.contains(document.activeElement)) this.tutup(); }, 120));
    document.body.classList.toggle('tanpaobrol', !this.tampil); document.body.classList.toggle('belumobrol', !G.simpan.get('ngobrol')); this.gambarRekor(); /* mode uji: pemberitahuan tidak muncul sendiri */ this.diam = new URLSearchParams(location.search).has('manual');
  }
  /** beri tahu bahwa di sini bisa mengobrol, sesudah sapaan selamat datang selesai, sampai pemain ini pernah mengirim pesan. Menunggu kalau sedang di menu atau tumbang */
  sapa(jeda = 3900, sisa = 12) { if (this.diam || this.G.simpan.get('ngobrol')) return; clearTimeout(this.tS); this.tS = setTimeout(() => { const G = this.G; if (!G.bersama.on || this.ketik) return; if (G.state !== 'play' || G.luka.mati) { if (sisa) this.sapa(1500, sisa - 1); return; } G.ui.toast('Kamu bisa ngobrol di sini', G.ui.touch ? 'Sentuh ikon obrolan yang menyala di atas' : 'Tekan Enter untuk menulis ke semua pemain', innerHeight > 480); }, jeda); }
  /** masuk dunia bersama: isi pesan terakhir. L dari yang terlama: [pemain, nama, isi, nomor, waktu] */
  mulai(L) {
    this.d.textContent = ''; this.bisu.clear(); this.bisuN.clear(); this.sesi = [0, 0]; this.gambarRekor(); L = Array.isArray(L) ? L : []; this.awal = L[0]?.[3] || 0; this.habis = L.length < 40; this.minta = 0;
    for (const m of L) this.baris(...m); const E = [...this.d.children]; E.slice(0, -5).forEach((e) => e.classList.add('lama'));
  }
  /** pesan lebih lama dari server, ditaruh di atas tanpa menggeser yang sedang dibaca */
  lanjutan([, L, masih]) {
    this.minta = 0; if (!Array.isArray(L)) return; this.habis = !masih || !L.length; if (L.length) { this.awal = L[0][3]; const d = this.d, t0 = d.scrollHeight, y0 = d.scrollTop, F = document.createDocumentFragment(); for (const m of L) if (!this.bisuN.has(m[1])) { const e = this.buat(...m); e.classList.add('lama'); F.append(e); } d.prepend(F); this.sekat(); d.scrollTop = y0 + d.scrollHeight - t0; } else this.sekat(); this.gulir();
  }
  gulir() { const d = this.d; if (!this.ketik || this.habis || !this.awal || d.scrollTop > 90 || performance.now() - this.minta < 4000 || d.children.length > PENUH) return; this.minta = performance.now(); this.G.bersama.kirim('o', this.awal); }
  /** pemisah tanggal di antara pesan, dan tanda awal riwayat */
  sekat() { const d = this.d; for (const e of d.querySelectorAll('.tgl')) e.remove(); if (!this.ketik) return; let h = 0; if (this.habis) d.prepend(el('p', 'tgl', 'Awal obrolan')); for (const e of [...d.children]) if (e.wkt) { const k = hari(e.wkt); if (k !== h) { h = k; e.before(el('p', 'tgl', tanggal(k))); } } }
  buka() { const G = this.G; if (!G.bersama.on || G.state !== 'play' || this.ketik) return; if (!this.tampil) this.saklar(); this.ketik = true; for (const k in G.P.key) G.P.key[k] = false; G.lmb = G.rmb = 0; this.f.hidden = false; document.body.classList.add('mengetik'); this.sekat(); /* di HP papan ketiknya baru muncul saat kotaknya disentuh */ if (!G.ui.touch) this.i.focus({ preventScroll: true }); this.d.scrollTop = 1e6; this.gulir(); }
  tutup() { if (!this.ketik) return; this.ketik = false; this.f.hidden = true; document.body.classList.remove('mengetik'); this.i.blur(); this.sekat(); this.rapikan(); const t = performance.now(); for (const e of this.d.children) e.classList.toggle('lama', t - e.t > TAMPIL); this.d.scrollTop = 1e6; }
  /** saat tertutup cukup menyimpan pesan terbaru; yang lain diminta lagi saat dibuka */
  rapikan() { const d = this.d; if (this.ketik || d.children.length <= BARIS) return; while (d.children.length > BARIS) d.firstChild.remove(); this.habis = false; this.awal = [...d.children].find((e) => e.no)?.no || this.awal; }
  kirim() { const s = this.i.value.replace(/\s+/g, ' ').trim(); if (s) { this.G.bersama.kirim('c', s.slice(0, 120)); this.i.value = ''; this.G.simpan.set('ngobrol', 1); document.body.classList.remove('belumobrol'); } this.tutup(); }
  saklar() { this.tampil = !this.tampil; this.G.simpan.set('obrol', this.tampil ? 1 : 0); document.body.classList.toggle('tanpaobrol', !this.tampil); }
  bisukan(id) { const nama = this.G.bersama.L.get(id)?.nama; if (this.bisu.delete(id)) this.bisuN.delete(nama); else { this.bisu.add(id); if (nama) this.bisuN.add(nama); for (const e of [...this.d.children]) if (e.dari === id || nama && e.nama === nama) e.remove(); } }
  /** ['c', id, nama, isi, nomor, waktu], atau ['c', 0, sebab] bila pesan kita ditolak */
  terima([, id, nama, isi, no, t]) { if (!id) { this.G.ui.toast(nama === 'ulang' ? 'Pesan yang sama baru saja terkirim' : 'Pelan-pelan, tunggu sebentar sebelum mengirim lagi'); return; } if (!this.bisu.has(id)) { if (!this.awal) this.awal = no; this.baris(id, nama, isi, no, t); } }
  buat(id, nama, isi, no = 0, t = 0) { const e = el('p'), b = el('b', '', nama + ':'), aku = id ? id === this.G.bersama.id : nama === this.G.bersama.namaku; let k = 0; for (const c of nama) k = (k * 31 + c.charCodeAt(0)) >>> 0; b.style.color = aku ? 'var(--ak)' : WARNA[k % WARNA.length]; if (t) e.append(el('time', '', jam(t))); e.append(b, ' ', el('span', '', isi)); e.t = performance.now(); e.dari = id; e.nama = nama; e.no = no; e.wkt = t; return e; }
  baris(id, nama, isi, no, t) { this.tambah(this.buat(id, nama, isi, no, t)); }
  kabar(teks) { const e = el('p', 'kbr', teks); e.t = performance.now(); this.tambah(e); }
  tambah(e) {
    const d = this.d, dekat = !this.ketik || d.scrollHeight - d.scrollTop - d.clientHeight < 60, l = [...d.children].findLast((q) => q.wkt); if (this.ketik && e.wkt && (!l || hari(l.wkt) !== hari(e.wkt))) d.append(el('p', 'tgl', tanggal(hari(e.wkt)))); d.append(e); this.rapikan(); if (dekat) d.scrollTop = 1e6; setTimeout(() => { if (!this.ketik) { e.classList.add('lama'); d.scrollTop = 1e6; } }, TAMPIL);
  }
  /** ['x', pemenang, menangnya, yang kalah, kalahnya] sejak mereka masuk */
  tumbang([, a, m, b, k]) {
    const B = this.G.bersama, A = B.L.get(a), O = B.L.get(b), nm = (id, o) => (id === B.id ? 'Kamu' : o?.nama || 'Seseorang'); if (A) A.mn = m; if (O) O.kh = k; if (a === B.id) { this.sesi[0] = m; this.rekor[0]++; } if (b === B.id) { this.sesi[1] = k; this.rekor[1]++; }
    if (a === B.id || b === B.id) { this.G.simpan.set('rekor', this.rekor); this.gambarRekor(); } this.kabar(b === B.id ? `Kamu dikalahkan ${nm(a, A)}` : `${nm(a, A)} mengalahkan ${nm(b, O)}`); this.G.ui.dunia();
  }
  gambarRekor() { const [a, b] = document.querySelectorAll('#rk b'); a.textContent = this.sesi[0]; b.textContent = this.sesi[1]; }
}
