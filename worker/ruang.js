// Aturan dunia bersama: siapa yang ada, siapa melihat siapa, dan bangunan apa saja yang roboh hari ini.
// Tidak bergantung pada Cloudflare, jadi bisa diuji langsung dengan Node. Pembungkusnya: dunia.js.
//
// Pesan berupa larik JSON, huruf pertama jenisnya.
//   dari pemain  masuk [versi, nama, tipe, warna, part] | g [keadaan] | t [tipe, warna, part] | a [gerakan] | l [ledakan] | r [petak, daftar roboh] | p [daftar petak]
//                k [daftar serangan: nomor korban, kerusakan, x, y, z] | h muncul lagi setelah tumbang
//                c [teks] obrolan untuk semua orang | o [nomor] minta pesan yang lebih lama dari nomor itu
//                d [nomor kiriman, 0 robot atau 1 orang] mengambil kapsul | w [senjata langit yang dipakai, 0 = tidak ada] | s [senjata, asal x y z, sasaran x y z] tembakan senjata langit
//   dari server  halo | + pemain datang | - pergi | g gerak yang dekat | m letak semua orang | t a l r p | pulih | tolak
//                n nyawa berubah [korban, sisa, berkurang, penyerang, x, y, z] | h nyawa penuh dan lama kebalnya [nomor, milidetik]; 0 saat yang kebal ikut menyerang
//                c obrolan [pemain, nama, isi, nomor, waktu], atau [0, sebab] bila ditolak | o riwayat [daftar [0, nama, isi, nomor, waktu] dari yang terlama, masih ada lagi] | x seseorang tumbang [pemenang, menangnya, yang kalah, kalahnya] sejak masuk
//                d kapsul diambil [nomor, 0 atau 1, pemain] | w s seperti di atas dengan nomor pemain di depan
// Yang menentukan kena atau tidak adalah layar penyerang; yang memegang angka nyawa dan membatasi kerusakannya adalah server.
// Daftar roboh: angka berurutan [jenis 0 rumah 1 gedung 2 pohon, nomor, arah jatuh, cara jatuh, ...]. Petak 'M' berisi menara.
import { NYAWA, nyawaBaru, nyawaKini } from '../src/nyawa.js';
import { LANGIT, kiriman, sudahMendarat, nomorAktif, kelas } from '../src/kiriman.js';
import { selesaiBala, pulihBerikut } from '../src/bala.js';
export const ATUR = { maks: 60, perIp: 12, dekat: 2600, jeda: 110, jedaPeta: 3000, jedaSimpan: 15000, senyap: 90000, isiPetak: 6000, petak: 6000, cache: 900, huruf: 120, kantongObrol: 4, tiapObrol: 2500, ulangObrol: 15000, halamanObrol: 40, simpanObrol: 20000 };
const HARI = 864e5, WIB = 7 * 36e5, TIPE = new Set(['macan', 'gatot', 'karvanth', 'suluhan', 'cakrabayu', 'kalageni', 'orang', 'guntur', 'lintang', 'waluku', 'nawasena', 'nika', 'dewa']);
/** tanggal di Jakarta, dan saat tengah malam berikutnya */
export const hariIni = (t) => new Date(t + WIB).toISOString().slice(0, 10), tengahMalam = (t) => (Math.floor((t + WIB) / HARI) + 1) * HARI - WIB;
/** kapan kota pulih berikutnya: saat bencana berkala selesai, atau tengah malam */
export const pulihNanti = (t) => Math.min(tengahMalam(t), pulihBerikut(t));

const KASAR = ['anjing', 'anjeng', 'bangsat', 'kontol', 'memek', 'ngentot', 'entot', 'jancok', 'jancuk', 'goblok', 'tolol', 'bajingan', 'pepek', 'lonte', 'pelacur', 'perek', 'jembut', 'kimak', 'puki', 'peler', 'fuck', 'shit', 'bitch', 'nigger', 'nigga', 'faggot', 'cunt', 'porn', 'bokep'], JABATAN = ['admin', 'moderator', 'pengembang', 'singdev'];
/** huruf saja: angka pengganti huruf dikembalikan, huruf berulang dirapatkan */
const rapat = (s) => s.toLowerCase().replace(/[013457@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' })[c]).replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1'), BURUK = KASAR.map(rapat);
/** nama yang tampil ke pemain lain: pendek, tanpa tanda aneh, tanpa kata kasar, tanpa menyamar jadi pengelola */
export function namaBersih(s, acak = Math.random) {
  const n = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim(), k = rapat(n);
  return !n || [...BURUK, ...JABATAN.map(rapat)].some((q) => k.includes(q)) ? 'Warga ' + (100 + Math.floor(acak() * 900)) : n;
}
/** kata kasar utuh atau berimbuhan; kata lain yang kebetulan memuatnya (misalnya perekat) tidak ikut */
const kasar = (w) => { const k = rapat(w); return BURUK.some((q) => k === q || k.startsWith(q) && /^(?:nya|lah|kau|lu|lo|mu|ku|an|s|er|ed|ing)$/.test(k.slice(q.length))); };
/** isi obrolan: satu baris pendek; tautan, surel, nomor telepon, dan kata kasar (juga yang dieja per huruf) menjadi *** */
export function pesanBersih(s) {
  const n = String(s ?? '').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\p{M}{3,}/gu, '').replace(/\s+/g, ' ').trim(), t = '***';
  return [...n].slice(0, ATUR.huruf).join('').replace(/(?:https?:\/\/|www\.)\S+/gi, t).replace(/\S+@\S+\.\S+/g, t).replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|id|io|me|gg|xyz|site|online|link|ly|co|app|dev|info|shop|top|vip|tv)\b\S*/gi, t).replace(/\+?\d(?:[\s().-]*\d){8,}/g, t)
    .replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$][\s._*-]+){2,}[\p{L}\p{N}@$](?![\p{L}\p{N}])/gu, (m) => (kasar(m) ? t : m)).replace(/[\p{L}\p{N}@$]+/gu, (m) => (kasar(m) ? t : m)).trim();
}
const angka = (v, a, b, d = 100) => (Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v)) * d) / d : 0), bulat = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const PETAK = /^(?:M|-?\d{1,3}_-?\d{1,3})$/, VERSI = /^[\w.-]{1,24}$/;
const tipe = (v) => (TIPE.has(v) ? v : 'macan'), warna = (v) => (Array.isArray(v) && v.length === 4 && v.every((c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? v : null);
const part = (v) => { const o = {}; if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, n] of Object.entries(v).slice(0, 14)) if (/^\w{1,14}$/.test(k) && typeof n === 'string' && /^\w{1,16}$/.test(n)) o[k] = n; return o; };
/** keadaan gerak: x y z arah vx vy vz ragam tanda belok lihat dongak jet guling angguk setir, lalu nama kendaraan */
const BATAS = [[-9e4, 9e4], [-200, 2e4], [-9e4, 9e4], [-7, 7], [-1200, 1200], [-1200, 1200], [-1200, 1200], [0, 3], [0, 4095], [-4, 4], [-4, 4], [-2, 2], [0, 2], [-7, 7], [-7, 7], [-2, 2]];
const gerak = (a) => { const s = BATAS.map(([lo, hi], i) => angka(a[i + 1], lo, hi, i === 7 || i === 8 ? 1 : 100)); const k = a[BATAS.length + 1]; s.push(typeof k === 'string' && /^\w{1,16}$/.test(k) ? k : 0); return s; };
export const HILANG = 128;
const MENU = 64;

/** riwayat obrolan di memori, dipakai uji dan sebagai cadangan bila penyimpanan menolak. Bentuknya sama dengan simpanan di dunia.js */
export const gudangObrol = (L = []) => ({ L, tambah: (t, nama, isi) => { const n = (L.at(-1)?.[3] || 0) + 1; L.push([0, nama, isi, n, t]); if (L.length > 400) L.shift(); return n; }, ambil: (n, k) => L.filter((q) => !n || q[3] < n).slice(-k) });

export class Ruang {
  /** o.tamu (boleh kosong) mencatat kunjungan dan penolakan untuk dasbor: kunjungan.js.
   *  o.simpan { baca(k), tulis(k, isi), kosongkan(), hari(), setHari(h), bala() dan setBala(n) nomor bencana terakhir yang sudah dipulihkan, obrol { tambah(t, nama, isi) -> nomor, ambil(sebelum, banyak) } riwayat obrolan }; o.kini() waktu; o.nanti(f, ms); o.segar(soket) kapan terakhir terdengar.
   *  soket: { kirim(teks), tutup(kode, alasan), ingat(data) } */
  constructor(o) { this.o = { kini: Date.now, nanti: (f, ms) => setTimeout(f, ms), segar: () => 0, ...o }; this.P = new Map(); this.R = new Map(); this.no = 0; this.kotor = new Set(); this.ubah = new Set(); this.tm = 0; this.tSimpan = 0; this.tPeta = 0; this.tSapu = 0; this.n = 0; this.H = o.simpan?.obrol || gudangObrol(); this.A = new Map(o.simpan?.ambil?.() || []); }
  get jumlah() { return this.P.size; }
  /** nama panggilan semua yang sedang ada, dari yang paling dulu masuk; dipakai layar depan gim. Sambungan yang sudah lama diam tidak ikut dihitung */
  daftar() { const t = this.o.kini(); this.sapu(t); return [...this.P].filter(([s, p]) => t - (this.o.segar(s) || p.t) <= ATUR.senyap).sort((a, b) => a[1].id - b[1].id).map(([, p]) => p.nama); }
  // ---------- keluar masuk ----------
  baru(d) { const t = this.o.kini(); return { ny: nyawaBaru(t), jk: NYAWA.kantong, js: NYAWA.kuat, tj: t, ts: t, menu: 0, mn: 0, kl: 0, jc: ATUR.kantongObrol, tc: t, ...d, tahu: new Set(), nd: -1, isi: 1600, pesan: 90, t: this.o.kini(), ti: this.o.kini(), ta: 0 }; }
  /** pemain yang masih tersambung setelah objek server dibangunkan lagi */
  sambungLagi(soket, d) { if (!d?.id) return; this.no = Math.max(this.no, d.id); this.P.set(soket, this.baru(d)); }
  info(p) { const t = this.o.kini(), n = p.ny; return [p.id, p.nama, p.tipe, p.warna, p.part, [Math.round(nyawaKini(n, t) * 10) / 10, Math.min(1e6, t - n.th), n.mati ? 1 : 0, Math.max(0, n.kebal - t)], p.w || 0, p.daya ? 1 : 0, [p.mn, p.kl]]; }
  masuk(soket, a, ip) {
    if (this.P.has(soket)) return; const t = this.o.kini(); this.sapu(t); const [, versi, nama, tp, w, pt] = a; if (typeof versi !== 'string' || !VERSI.test(versi)) return this.tolak(soket, 'versi'); if (this.P.size >= ATUR.maks) return this.tolak(soket, 'penuh', 'penuh'); let sama = 0; for (const q of this.P.values()) if (ip && q.ip === ip) sama++; if (sama >= ATUR.perIp) return this.tolak(soket, 'penuh', 'jaringan');
    this.cekHari(t); this.cekBala(t); const p = this.baru({ id: ++this.no, v: versi, ip, nama: namaBersih(nama), tipe: tipe(tp), warna: warna(w), part: part(pt), s: null }); this.P.set(soket, p); p.kv = this.o.tamu?.masuk({ nama: p.nama, tipe: p.tipe, alat: soket.alat, ip }, this.P.size, t); p.tz = t; this.ingat(soket, p);
    soket.kirim(JSON.stringify(['halo', p.id, pulihNanti(t) - t, hariIni(t), p.nama, this.larik(this.petak(p.v, 'M')), [...this.P.values()].filter((q) => q !== p).map((q) => this.info(q)), [...this.A.keys()], t, this.riwayat(0)])); this.semua(JSON.stringify(['+', this.info(p)]), soket); this.tPeta = 0; return p;
  }
  tolak(soket, sebab, rinci = sebab) { this.o.tamu?.galat(rinci, this.o.kini()); soket.kirim(JSON.stringify(['tolak', sebab])); soket.tutup(1008, sebab); }
  /** sebab: pamit, terputus, senyap, banjir, besar */
  keluar(soket, sebab = 'pamit', t = this.o.kini()) { const p = this.P.get(soket); if (!p) return; this.P.delete(soket); this.lepasDaya(p, t); if (p.kv) this.o.tamu?.keluar(p, sebab, t); this.kotor.delete(p); for (const q of this.P.values()) q.tahu.delete(p.id); this.semua(JSON.stringify(['-', p.id])); if (!this.P.size) this.simpan(); }
  ingat(soket, p) { p.ta = this.o.kini(); if (p.kv && p.ta - (p.tz || 0) > 120000) { p.tz = p.ta; this.o.tamu?.denyut(p.kv, p.ta); } soket.ingat({ id: p.id, v: p.v, ip: p.ip, nama: p.nama, tipe: p.tipe, warna: p.warna, part: p.part, s: p.s, ny: p.ny, kv: p.kv, tz: p.tz, w: p.w, daya: p.daya, mn: p.mn, kl: p.kl }); }
  semua(teks, kecuali) { for (const [s] of this.P) if (s !== kecuali) s.kirim(teks); }
  /** sambungan yang sudah lama tidak terdengar ditutup */
  sapu(t) { if (t - this.tSapu < 20000) return; this.tSapu = t; for (const [s, p] of [...this.P]) { const akhir = Math.max(p.t, this.o.segar(s)); if (t - akhir <= ATUR.senyap) continue; this.keluar(s, 'senyap', akhir); s.tutup(1001, 'senyap'); } }

  // ---------- pesan ----------
  terima(soket, teks, ip) {
    if (typeof teks !== 'string' || teks.length > 60000) { this.o.tamu?.galat('besar', this.o.kini()); this.keluar(soket, 'besar'); return soket.tutup(1009, 'besar'); } let a; try { a = JSON.parse(teks); } catch { return; } if (!Array.isArray(a)) return; const p = this.P.get(soket), t = this.o.kini(); if (!p) { if (a[0] === 'masuk') this.masuk(soket, a, ip); return; }
    // jatah pesan dan jatah bangunan terisi kembali seiring waktu; pengirim yang membanjiri diabaikan, lalu diputus
    const d = (t - p.t) / 1000; p.t = t; p.pesan = Math.min(90, p.pesan + d * 36) - 1; if (p.pesan < 0) { if (p.pesan < -400) { this.o.tamu?.galat('banjir', t); this.keluar(soket, 'banjir'); soket.tutup(1008, 'banjir'); } return; }
    if (a[0] === 'g') { p.s = gerak(a); this.kotor.add(p); if (!(p.s[8] & MENU)) { p.menu = 0; if (p.ny.mati && t - p.ny.mati > NYAWA.lupa) this.hidup(soket, p, t); } else p.menu ||= t; if (t - p.ta > 6000) this.ingat(soket, p); this.denyut(); }
    else if (a[0] === 't') { p.tipe = tipe(a[1]); p.warna = warna(a[2]); p.part = part(a[3]); this.ingat(soket, p); this.semua(JSON.stringify(['t', p.id, p.tipe, p.warna, p.part]), soket); }
    else if (a[0] === 'a') { if (typeof a[1] === 'string' && /^\w{1,16}$/.test(a[1])) this.sekitar(soket, p, JSON.stringify(['a', p.id, a[1], angka(a[2], .05, 12), a[3] < 0 ? -1 : 1])); }
    else if (a[0] === 'l') this.sekitar(soket, p, JSON.stringify(['l', p.id, angka(a[1], -9e4, 9e4, 10), angka(a[2], -200, 2e4, 10), angka(a[3], -9e4, 9e4, 10), angka(a[4], 0, 60, 10), angka(a[5], 0, 4, 10)]));
    else if (a[0] === 'k') this.serang(p, a[1], t);
    else if (a[0] === 'h') { if (p.ny.mati && t - p.ny.mati > NYAWA.tumbang - 800) this.hidup(soket, p, t); }
    else if (a[0] === 'c') this.obrol(soket, p, a[1], t);
    else if (a[0] === 'o') { if (Number.isSafeInteger(a[1]) && a[1] > 0 && t - (p.to || 0) >= 250) { p.to = t; const L = this.riwayat(a[1]); soket.kirim(JSON.stringify(['o', L, L.length === ATUR.halamanObrol])); } }
    else if (a[0] === 'd') this.ambil(soket, p, a[1], a[2], t);
    else if (a[0] === 'u') this.pulihkan(soket, p, t);
    else if (a[0] === 'w') { p.w = Object.hasOwn(LANGIT, a[1]) ? a[1] : 0; this.ingat(soket, p); this.semua(JSON.stringify(['w', p.id, p.w]), soket); }
    else if (a[0] === 's') { if (Object.hasOwn(LANGIT, a[1]) && !p.ny.mati) this.sekitar(soket, p, JSON.stringify(['s', p.id, a[1], ...[2, 3, 4, 5, 6, 7].map((i) => angka(a[i], i % 3 === 0 ? -200 : -9e4, i % 3 === 0 ? 2e4 : 9e4, 10))])); }
    else if (a[0] === 'r') this.roboh(soket, p, a[1], a[2], t);
    else if (a[0] === 'p' && Array.isArray(a[1])) { this.cekHari(t); for (const k of a[1].slice(0, 24)) if (typeof k === 'string' && PETAK.test(k)) { const L = this.larik(this.petak(p.v, k)); if (L.length) soket.kirim(JSON.stringify(['p', k, L])); } }
  }
  /** satu halaman riwayat obrolan sebelum pesan nomor n (0 = yang terbaru), dari yang terlama */
  riwayat(n) { try { return this.H.ambil(n, ATUR.halamanObrol) || []; } catch { return []; } }
  /** obrolan untuk semua orang. Tersimpan tetap; kalau penyimpanannya menolak, pesannya tetap sampai ke yang sedang ada */
  obrol(soket, p, s, t) {
    if (typeof s !== 'string' || s.length > 600) return; const isi = pesanBersih(s); if (!isi) return; p.jc = Math.min(ATUR.kantongObrol, p.jc + (t - p.tc) / ATUR.tiapObrol); p.tc = t; if (p.jc < 1) return soket.kirim('["c",0,"cepat"]'); if (p.oc === isi && t - p.ot < ATUR.ulangObrol) return soket.kirim('["c",0,"ulang"]');
    p.jc--; p.oc = isi; p.ot = t; let n = 0; try { n = this.H.tambah(t, p.nama, isi) || 0; } catch { /* jatah simpanan habis */ } this.semua(JSON.stringify(['c', p.id, p.nama, isi, n, t]));
  }
  /** kirim ke pemain di dekat p */
  sekitar(soket, p, teks) { if (!p.s) return; for (const [s, q] of this.P) if (s !== soket && q.s && this.lihat(q, p)) s.kirim(teks); }
  lihat(a, b) { return !((a.s[8] | b.s[8]) & HILANG) && Math.hypot(a.s[0] - b.s[0], a.s[2] - b.s[2]) < ATUR.dekat; }

  // ---------- gerak ----------
  denyut() { if (this.tm) return; this.tm = 1; this.o.nanti(() => { this.tm = 0; this.sebar(); }, ATUR.jeda); }
  /** kirim gerak terbaru; tiap pemain hanya menerima yang dekat dengannya */
  sebar() {
    const t = this.o.kini(), teks = new Map(), isi = (q) => { let s = teks.get(q); if (!s) teks.set(q, s = JSON.stringify([q.id, ...q.s])); return s; };
    for (const [s, p] of this.P) { if (!p.s) continue; const L = [], pergi = []; let nd = 0; for (const q of this.P.values()) { if (q === p || !q.s) continue; if (this.lihat(p, q)) { nd++; const kenal = p.tahu.has(q.id); if (!kenal) p.tahu.add(q.id); if (!kenal || this.kotor.has(q)) L.push(isi(q)); } else if (p.tahu.delete(q.id)) pergi.push(q.id); } if (L.length || pergi.length || nd !== p.nd) { p.nd = nd; s.kirim(`["g",[${L.join()}],${nd},[${pergi.join()}]]`); } } this.cekBala(t);
    this.kotor.clear(); if (t - this.tPeta > ATUR.jedaPeta) { this.tPeta = t; this.semua(JSON.stringify(['m', [...this.P.values()].filter((q) => q.s && !(q.s[8] & HILANG)).map((q) => [q.id, Math.round(q.s[0]), Math.round(q.s[2])])])); } this.sapu(t);
  }

  // ---------- kiriman senjata ----------
  /** siapa cepat dia dapat: kapsul k yang sudah mendarat, sesuai ukuran badan, dan pemainnya memang di sana */
  ambil(soket, p, k, j, t) {
    if (!Number.isInteger(k) || j !== 0 && j !== 1 || !p.s || p.ny.mati || p.s[8] & HILANG || !sudahMendarat(k, t)) return; const pulih = kiriman(k).isi[j] === 'pulih'; if (pulih ? p.daya : kelas(p.tipe) !== j) return; const n = k + '|' + j, siapa = this.A.get(n); if (siapa !== undefined) return soket.kirim(JSON.stringify(['d', k, j, siapa]));
    const [x, z] = kiriman(k).p[j]; if (Math.hypot(p.s[0] - x, p.s[2] - z) > (j ? 45 : 90)) return; const hidup = new Set(nomorAktif(t)); for (const q of this.A.keys()) if (!hidup.has(+q.split('|')[0])) this.A.delete(q); this.A.set(n, p.id); this.o.simpan?.setAmbil?.([...this.A]); if (pulih) { p.daya = k; this.ingat(soket, p); } this.semua(JSON.stringify(['d', k, j, p.id]));
  }
  /** pembawa Pemulih Kota memakainya: semua kerusakan hari ini dihapus, sekali pakai */
  pulihkan(soket, p, t) { if (!p.daya || p.ny.mati || !p.s || p.s[8] & HILANG) return; p.daya = 0; this.ingat(soket, p); if (!this.cekHari(t)) { this.o.simpan?.kosongkan(); this.R.clear(); this.ubah.clear(); this.n = 0; } this.semua(JSON.stringify(['pulih', this.hari, pulihNanti(t) - t, p.id, Math.round(p.s[0]), Math.round(p.s[2])])); }
  /** pembawanya keluar atau tumbang sebelum memakainya: kapsulnya terisi lagi */
  lepasDaya(p, t) { const k = p.daya; if (!k) return; p.daya = 0; if (nomorAktif(t).includes(k) && this.A.delete(k + '|0')) this.o.simpan?.setAmbil?.([...this.A]); this.semua(JSON.stringify(['b', k, p.id])); }

  // ---------- nyawa ----------
  serang(p, L, t) {
    if (!Array.isArray(L) || !p.s || p.ny.mati || p.s[8] & HILANG) return; p.js = Math.min(NYAWA.kuat, p.js + (t - p.ts) / 1000 * NYAWA.tenaga); p.ts = t; let lepas = p.ny.kebal > t;
    for (const a of L.slice(0, 8)) {
      if (!Array.isArray(a)) continue; const [s, q] = [...this.P].find(([, r]) => r.id === a[0]) || []; if (!q || q === p || !q.s) continue; const n = q.ny; if (lepas) { lepas = false; p.ny.kebal = 0; this.semua(JSON.stringify(['h', p.id, 0])); }
      if (n.mati || t < n.kebal || q.s[8] & HILANG || q.menu && t - q.menu > NYAWA.menu || Math.hypot(p.s[0] - q.s[0], p.s[2] - q.s[2]) > NYAWA.jarak) continue; q.jk = Math.min(NYAWA.kantong, q.jk + (t - q.tj) / 1000 * NYAWA.isi); q.tj = t;
      const d = Math.min(angka(a[1], 0, 40, 10), q.jk, p.js); if (d < .1) continue; q.jk -= d; p.js -= d; n.hp = Math.max(0, nyawaKini(n, t) - d); n.th = t; if (n.hp < .5) { n.hp = 0; n.mati = t; p.mn++; q.kl++; this.lepasDaya(q, t); }
      this.semua(JSON.stringify(['n', q.id, Math.round(n.hp * 10) / 10, Math.round(d * 10) / 10, p.id, angka(a[2], -9e4, 9e4, 10), angka(a[3], -200, 2e4, 10), angka(a[4], -9e4, 9e4, 10)])); if (n.mati) { this.semua(JSON.stringify(['x', p.id, p.mn, q.id, q.kl])); this.ingat([...this.P].find(([, r]) => r === p)[0], p); } if (n.mati || t - q.ta > 1500) this.ingat(s, q);
    }
  }
  hidup(soket, p, t) { p.ny = nyawaBaru(t); p.jk = NYAWA.kantong; this.ingat(soket, p); this.semua(JSON.stringify(['h', p.id, NYAWA.kebal])); }

  // ---------- kerusakan ----------
  petak(v, k) {
    const n = v + '/' + k; let e = this.R.get(n); if (e) { this.R.delete(n); this.R.set(n, e); return e; } e = new Map(); const s = this.o.simpan?.baca(n); if (s) { const L = JSON.parse(s); for (let i = 0; i < L.length; i += 4) e.set(L[i] * 65536 + L[i + 1], [L[i + 2], L[i + 3]]); } this.R.set(n, e);
    if (this.R.size > ATUR.cache) for (const q of this.R.keys()) { if (this.R.size <= ATUR.cache * .8) break; if (!this.ubah.has(q)) this.R.delete(q); } return e;
  }
  larik(e) { const L = []; for (const [n, [a, c]] of e) L.push(Math.floor(n / 65536), n % 65536, a, c); return L; }
  roboh(soket, p, k, L, t) {
    if (typeof k !== 'string' || !PETAK.test(k) || !Array.isArray(L) || L.length % 4) return; this.cekHari(t); p.isi = Math.min(1600, p.isi + (t - p.ti) / 1000 * 160); p.ti = t; const n = p.v + '/' + k, e = this.petak(p.v, k), B = []; if (!e.size && !this.ubah.has(n)) { if (this.n >= ATUR.petak) return; this.n++; }
    for (let i = 0; i < L.length && p.isi >= 1; i += 4) { const [j, q, a, c] = L.slice(i, i + 4); if (!bulat(j, 0, 2) || !bulat(q, 0, 65535) || e.size >= ATUR.isiPetak) continue; p.isi--; const id = j * 65536 + q; if (e.has(id)) continue; const v = [angka(a, -7, 7, 10), c === 2 ? 2 : 1]; e.set(id, v); B.push(j, q, ...v); }
    if (!B.length) return; this.ubah.add(n); const teks = JSON.stringify(['r', k, B]); for (const [s, q] of this.P) if (s !== soket && q.v === p.v) s.kirim(teks); if (!this.tSimpan) { this.tSimpan = 1; this.o.nanti(() => { this.tSimpan = 0; this.simpan(); }, ATUR.jedaSimpan); }
  }
  simpan() { for (const n of this.ubah) { const e = this.R.get(n); if (e) this.o.simpan?.tulis(n, JSON.stringify(this.larik(e))); } this.ubah.clear(); }
  /** bencana berkala selesai: semua yang roboh berdiri lagi */
  cekBala(t = this.o.kini()) { const n = selesaiBala(t), S = this.o.simpan; this.bl ??= S?.bala?.() ?? null; if (this.bl === n) return false; const lama = this.bl; this.bl = n; S?.setBala?.(n); if (lama === null) return false; S?.kosongkan(); this.R.clear(); this.ubah.clear(); this.n = 0; this.semua(JSON.stringify(['pulih', this.hari, pulihNanti(t) - t, 0, null, null, 'bala'])); return true; }
  /** dipanggil alarm tengah malam, dan diperiksa lagi setiap ada yang masuk atau meminta petak */
  cekHari(t = this.o.kini()) { const h = hariIni(t), S = this.o.simpan; this.hari ??= S?.hari() || null; if (this.hari === h) return false; const lama = this.hari; this.hari = h; S?.kosongkan(); S?.setHari(h); this.R.clear(); this.ubah.clear(); this.n = 0; this.C = []; if (lama) this.semua(JSON.stringify(['pulih', h, pulihNanti(t) - t])); return true; }
}
