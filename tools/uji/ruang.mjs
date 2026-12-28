// Uji aturan dunia bersama (worker/ruang.js) tanpa jaringan: nama, siapa melihat siapa, kerusakan bersama, pembatasan, dan pemulihan tengah malam WIB.
import assert from 'node:assert/strict';
import { Ruang, namaBersih, hariIni, tengahMalam, ATUR } from '../../worker/ruang.js';
import { NYAWA } from '../../src/nyawa.js';
let t = Date.UTC(2026, 11, 28, 10, 0, 0); const antre = [], isi = new Map(); let hari = null;
const simpan = { baca: (k) => isi.get(k), tulis: (k, v) => isi.set(k, v), kosongkan: () => isi.clear(), hari: () => hari, setHari: (h) => { hari = h; } };
const buat = () => new Ruang({ kini: () => t, nanti: (f, ms) => antre.push([t + ms, f]), simpan });
const maju = (ms) => { const akhir = t + ms; for (;;) { antre.sort((a, b) => a[0] - b[0]); if (!antre.length || antre[0][0] > akhir) break; const [w, f] = antre.shift(); t = Math.max(t, w); f(); } t = akhir; };
let R = buat(); const soket = () => { const s = { L: [], tutupan: null, kirim: (x) => s.L.push(JSON.parse(x)), tutup: (k, a) => { s.tutupan = a; }, ingat: (d) => { s.d = d; }, ambil: (j) => s.L.filter((q) => q[0] === j), kosong: () => { s.L.length = 0; } }; return s; };
const kirim = (s, ...a) => R.terima(s, JSON.stringify(a), s.ip ?? 'ip'), masuk = (nama, v = 'v1', ip) => { const s = soket(); s.ip = ip ?? nama; kirim(s, 'masuk', v, nama, 'gatot', ['#112233', '#112233', '#112233', '#112233'], { set: 'baja' }); return s; }, g = (x, z, tanda = 0) => ['g', x, 0, z, 1, 0, 0, 0, 0, tanda, 0, 0, 0, 0, 0, 0, 0, 0];

// nama
assert.equal(namaBersih('  Budi   Santoso  '), 'Budi Santoso'); assert.equal(namaBersih('<b>Ayu</b>'), 'bAyub'); assert.match(namaBersih('k0nt0l'), /^Warga \d{3}$/); assert.match(namaBersih('Admin'), /^Warga/); assert.match(namaBersih(''), /^Warga/); assert.equal(namaBersih('x'.repeat(40)).length, 16);
// waktu Jakarta: jam 23.59 dan 00.00 WIB jatuh di hari yang berbeda
assert.equal(hariIni(Date.UTC(2026, 11, 28, 16, 59)), '2026-12-28'); assert.equal(hariIni(Date.UTC(2026, 11, 28, 17, 0)), '2026-12-29'); assert.equal(tengahMalam(Date.UTC(2026, 11, 28, 16, 59)), Date.UTC(2026, 11, 28, 17, 0));

const a = masuk('Ayu'), b = masuk('Budi'); assert.equal(a.ambil('halo').length, 1); assert.equal(b.ambil('halo')[0][6].length, 1); assert.equal(a.ambil('+')[0][1][1], 'Budi'); assert.equal(R.jumlah, 2);
// berdekatan: saling melihat; menjauh: diberi tahu; sembunyi di angkasa: tidak terlihat
kirim(a, ...g(0, 0)); kirim(b, ...g(100, 0)); maju(200); assert.equal(a.ambil('g').at(-1)[1][0][0], 2); assert.equal(a.ambil('g').at(-1)[2], 1); a.kosong(); b.kosong(); maju(1000); assert.equal(a.L.length, 0, 'diam tidak mengirim apa-apa');
kirim(a, 'l', 1, 2, 3, 8, 1); kirim(a, 'a', 'pukul', .6, -1); assert.equal(b.ambil('l').length, 1); assert.equal(b.ambil('a')[0][4], -1); assert.equal(a.L.length, 0, 'tidak memantul ke pengirim');
kirim(b, ...g(9000, 0)); maju(200); assert.deepEqual(a.ambil('g').at(-1)[3], [2]); assert.equal(a.ambil('g').at(-1)[2], 0); b.kosong(); kirim(a, 'l', 1, 2, 3, 8, 1); assert.equal(b.ambil('l').length, 0);
kirim(b, ...g(50, 0, 128)); maju(200); assert.equal(a.ambil('g').at(-1)[2], 0, 'di angkasa tidak terlihat'); kirim(b, ...g(50, 0)); maju(200); assert.equal(a.ambil('g').at(-1)[2], 1);
// kerusakan: sampai ke yang lain, tidak digandakan, dan tersimpan untuk yang datang belakangan
kirim(a, 'r', '0_0', [0, 5, 1.23, 1, 1, 7, 2, 2]); assert.deepEqual(b.ambil('r')[0], ['r', '0_0', [0, 5, 1.2, 1, 1, 7, 2, 2]]); b.kosong(); kirim(a, 'r', '0_0', [0, 5, 3, 1]); assert.equal(b.ambil('r').length, 0, 'sudah roboh'); kirim(b, 'r', 'M', [1, 33, 0, 2]);
const c = masuk('Citra'); assert.deepEqual(c.ambil('halo')[0][5], [1, 33, 0, 2]); kirim(c, 'p', ['0_0', '4_4', 'jahat']); assert.deepEqual(c.ambil('p'), [['p', '0_0', [0, 5, 1.2, 1, 1, 7, 2, 2]]]);
const lain = masuk('Dewi', 'v2'); kirim(lain, 'p', ['0_0']); assert.equal(lain.ambil('p').length, 0, 'peta versi lain terpisah'); R.keluar(lain);
// data aneh diabaikan
for (const x of [['r', '../x', [0, 1, 1, 1]], ['r', '0_0', [0, 1, 1]], ['r', '0_0', [9, 1, 1, 1]], ['r', '0_0', 'x'], ['r', '0_0', [0, 1e9, 1, 1]], ['g', 'a', null, {}], ['a', '<b>'], ['p', 'x'], ['?']]) kirim(a, ...x); R.terima(a, '{', 'x'); R.terima(a, 'null', 'x'); maju(300); assert.equal(R.larik(R.petak('v1', '0_0')).length, 8); assert.ok(R.P.get(a).s.slice(0, 16).every(Number.isFinite));
// jatah: satu pemain tidak bisa meratakan seluruh kota sekaligus
t += 60000; let n = 0; for (let k = 0; k < 10; k++) { const L = []; for (let i = 0; i < 500; i++) L.push(0, i, 0, 1); kirim(a, 'r', '9_' + k, L); } for (let k = 0; k < 10; k++) n += R.petak('v1', '9_' + k).size; assert.ok(n <= 1600 && n > 1000, 'jatah ' + n);
// server dibangunkan lagi: kerusakan terbaca dari simpanan dan pemain tetap dikenal
maju(ATUR.jedaSimpan + 1000); const R1 = R; R = buat(); for (const s of [a, b, c]) R.sambungLagi(s, s.d); assert.equal(R.jumlah, 3); c.kosong(); kirim(c, 'p', ['0_0']); assert.equal(c.ambil('p')[0][2].length, 8); assert.ok(R1);
// tengah malam WIB: semua pulih, semua diberi tahu, hitungan mundur mulai lagi
R.cekHari(); for (const s of [a, b, c]) s.kosong(); t = tengahMalam(t) + 5; assert.equal(R.cekHari(), true); assert.equal(isi.size, 0); assert.equal(a.ambil('pulih').length, 1); assert.ok(a.ambil('pulih')[0][2] > 23.9 * 36e5); c.kosong(); kirim(c, 'p', ['0_0', 'M']); assert.equal(c.ambil('p').length, 0); assert.equal(R.cekHari(), false);
// nyawa: perisai saat baru datang, batas kerusakan, jarak, pulih sendiri, tumbang, muncul lagi, menu, dan pesan palsu
{
  const W = buat(), k = (x, ...m) => W.terima(x, JSON.stringify(m), x.ip), baru = (nama) => { const x = soket(); x.ip = nama; k(x, 'masuk', 'v1', nama, 'gatot', null, {}); k(x, ...g(0, 0)); return x; }, [u, v] = [baru('Uli'), baru('Vina')], n = () => v.ambil('n').at(-1), hp = () => n()?.[2];
  k(u, 'k', [[2, 20, 0, 5, 0]]); assert.equal(v.ambil('n').length, 0, 'baru datang masih kebal'); assert.deepEqual(v.ambil('h'), [['h', 1, 0]], 'yang menyerang kehilangan perisainya, dan semua diberi tahu'); u.kosong(); v.kosong(); maju(NYAWA.kebal + 10); k(u, 'k', [[2, 20, 1, 5, 2]]); assert.deepEqual(n(), ['n', 2, 80, 20, 1, 1, 5, 2]); assert.equal(u.ambil('n').length, 1, 'penyerang juga diberi tahu');
  k(u, 'k', [[2, 9999, 0, 0, 0], [2, 40, 0, 0, 0]]); assert.equal(hp(), 100 - NYAWA.kantong, 'paling banyak satu kantong sekaligus'); maju(1000); k(u, 'k', [[2, 40, 0, 0, 0]]); assert.ok(Math.abs(hp() - (100 - NYAWA.kantong - NYAWA.isi)) < .3, 'sesudahnya sebanyak isi per detik ' + hp());
  const h0 = hp(); maju(NYAWA.jeda + 4000); k(u, 'k', [[2, 1, 0, 0, 0]]); assert.ok(Math.abs(hp() - (h0 + 4 * NYAWA.pulih - 1)) < .3, 'pulih sendiri ' + hp()); const w = soket(); w.ip = 'Wati'; k(w, 'masuk', 'v1', 'Wati', 'macan', null, {}); assert.equal(w.ambil('halo')[0][6].find((q) => q[0] === 2)[5][0], hp(), 'yang datang belakangan tahu nyawanya');
  let m = v.ambil('n').length; for (const x of [[[1, 30, 0, 0, 0]], [[99, 30]], [[2, -5]], [[2, 'x']], [2, 30], 'x', [null], [[2]]]) k(u, 'k', x); assert.equal(v.ambil('n').length, m, 'serangan palsu atau ke diri sendiri diabaikan'); k(v, ...g(NYAWA.jarak + 50, 0)); k(u, 'k', [[2, 9, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'terlalu jauh'); k(v, ...g(0, 0, 128)); k(u, 'k', [[2, 9, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'sedang di angkasa');
  k(v, ...g(0, 0, 64)); maju(NYAWA.menu + 100); k(u, 'k', [[2, 9, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'sedang membuka menu'); k(v, ...g(0, 0)); k(v, 'h'); assert.equal(v.ambil('h').length, 0, 'yang masih hidup tidak bisa meminta nyawa penuh');
  for (let i = 0; i < 12 && hp() > 0; i++) { maju(1000); k(u, 'k', [[2, 40, 0, 0, 0]]); } assert.equal(hp(), 0); m = v.ambil('n').length; k(u, 'k', [[2, 40, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'yang tumbang tidak dipukul lagi'); k(v, 'k', [[1, 30, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'yang tumbang tidak bisa menyerang'); k(v, 'h'); assert.equal(v.ambil('h').length, 0, 'belum waktunya muncul lagi'); maju(NYAWA.tumbang); k(v, 'h'); assert.deepEqual(u.ambil('h')[0], ['h', 2, NYAWA.kebal]); k(u, 'k', [[2, 9, 0, 0, 0]]); assert.equal(v.ambil('n').length, m, 'kebal setelah muncul lagi');
  maju(NYAWA.kebal); k(u, 'k', [[2, 30, 0, 0, 0]]); const W2 = buat(); W2.sambungLagi(v, JSON.parse(JSON.stringify(v.d))); assert.equal(W2.info([...W2.P.values()][0])[5][0], 70, 'nyawa tetap diingat saat server dibangunkan lagi');
  for (let i = 0; i < 12 && hp() > 0; i++) { maju(1000); k(u, 'k', [[2, 40, 0, 0, 0]]); } m = v.ambil('h').length; maju(NYAWA.lupa + 100); k(v, ...g(5, 0)); assert.equal(v.ambil('h').length, m + 1, 'yang lupa memberi kabar dibangunkan server');
}
// sambungan mati disapu, dunia penuh menolak, satu alamat dibatasi, pembanjir diputus
kirim(a, ...g(0, 0)); t += ATUR.senyap + 30000; kirim(a, ...g(1, 0)); maju(300); assert.equal(R.jumlah, 1); assert.equal(b.tutupan, 'senyap');
for (let i = 0; i < ATUR.perIp + 3; i++) masuk('S' + i, 'v1', 'sekolah'); assert.equal(R.jumlah, 1 + ATUR.perIp); for (let i = 0; i < 90; i++) masuk('P' + i); assert.equal(R.jumlah, ATUR.maks); assert.equal(masuk('Telat').ambil('tolak')[0][1], 'penuh');
for (let i = 0; i < 700; i++) kirim(a, ...g(i, 0)); assert.equal(a.tutupan, 'banjir');
console.log('LULUS dunia bersama: nama, jarak pandang, kerusakan bersama, jatah, nyawa, bangun tidur, dan pemulihan tengah malam WIB');
