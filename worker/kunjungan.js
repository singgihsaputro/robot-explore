// Buku tamu dunia bersama untuk dasbor /analytics: siapa yang masuk, kapan, berapa lama, dan masalah sambungannya.
// Disimpan di SQLite milik Durable Object Dunia. Yang berisi nama terhapus setelah SIMPAN_NAMA hari; angka harian tanpa nama tetap ada.
const HARI = 864e5, WIB = 7 * 36e5, JEDA = 12e4;
export const SIMPAN_NAMA = 30;
const hariKe = (t) => new Date(t + WIB).toISOString().slice(0, 10);

export class Kunjungan {
  /** q: penyimpanan SQL dengan exec(perintah, ...nilai) */
  constructor(q) {
    this.q = q; this.baru = new Map(); this.bersih = null;
    q.exec(`CREATE TABLE IF NOT EXISTS kunjungan(id INTEGER PRIMARY KEY AUTOINCREMENT, nama TEXT NOT NULL, a INTEGER NOT NULL, z INTEGER NOT NULL, hidup INTEGER NOT NULL DEFAULT 1, tipe TEXT, alat TEXT, sambung INTEGER NOT NULL DEFAULT 0, sebab TEXT);
      CREATE INDEX IF NOT EXISTS kunjungan_a ON kunjungan(a);
      CREATE TABLE IF NOT EXISTS hitungan(h TEXT, k TEXT, n REAL NOT NULL, t INTEGER, PRIMARY KEY(h, k)) WITHOUT ROWID;`);
  }
  tambah(t, k, n = 1) { this.q.exec('INSERT INTO hitungan VALUES(?, ?, ?, ?) ON CONFLICT(h, k) DO UPDATE SET n = n + excluded.n, t = excluded.t', hariKe(t), k, n, t); }
  /** nama yang sudah melewati masa simpan dibuang; cukup sekali sehari */
  buang(t) { const h = hariKe(t); if (this.bersih === h) return; this.bersih = h; this.q.exec('DELETE FROM kunjungan WHERE a < ? AND hidup = 0', t - SIMPAN_NAMA * HARI); }
  /** pemain masuk; hasilnya nomor kunjungan. Yang terputus sebentar lalu masuk lagi dihitung satu kunjungan yang sama */
  masuk({ nama, tipe, alat, ip }, orang, t) {
    this.buang(t); for (const [k, b] of this.baru) if (t - b.t > JEDA) this.baru.delete(k); const k = ip + '|' + nama, b = ip && this.baru.get(k); let id;
    if (b) { this.baru.delete(k); id = b.id; this.q.exec('UPDATE kunjungan SET hidup = 1, z = ?, sambung = sambung + 1, sebab = NULL WHERE id = ?', t, id); this.tambah(t, 'detik', -b.d); this.tambah(t, 'lagi'); }
    else { id = this.q.exec('INSERT INTO kunjungan(nama, a, z, tipe, alat) VALUES(?, ?, ?, ?, ?) RETURNING id', nama, t, t, tipe, alat || null).toArray()[0].id; this.tambah(t, 'masuk'); }
    this.q.exec("INSERT INTO hitungan VALUES(?, 'puncak', ?, ?) ON CONFLICT(h, k) DO UPDATE SET t = CASE WHEN excluded.n > n THEN excluded.t ELSE t END, n = max(n, excluded.n)", hariKe(t), orang, t); return id;
  }
  /** tanda masih ada, supaya lamanya tetap benar kalau server mati mendadak */
  denyut(id, t) { this.q.exec('UPDATE kunjungan SET z = ? WHERE id = ?', t, id); }
  /** pemain keluar. sebab: pamit, terputus, senyap, banjir, besar */
  keluar({ kv: id, nama, tipe, ip }, sebab, t) {
    const r = this.q.exec('SELECT a, hidup FROM kunjungan WHERE id = ?', id).toArray()[0]; if (!r?.hidup) return; const d = Math.max(0, t - r.a) / 1000; this.q.exec('UPDATE kunjungan SET hidup = 0, z = max(a, ?), tipe = ?, sebab = ? WHERE id = ?', t, tipe, sebab, id); this.tambah(t, 'detik', d); if (sebab !== 'pamit' && ip) this.baru.set(ip + '|' + nama, { id, t, d }); if (sebab === 'terputus' || sebab === 'senyap') this.tambah(t, 'g:' + sebab);
  }
  /** penolakan dan pemutusan oleh server: penuh, jaringan, versi, banjir, besar */
  galat(k, t) { this.tambah(t, 'g:' + k); }
  /** setelah server dibangunkan: kunjungan yang sambungannya sudah tidak ada ditutup pada tanda terakhirnya */
  rapikan(ada) { const A = new Set(ada); for (const r of this.q.exec('SELECT id, a, z FROM kunjungan WHERE hidup = 1').toArray()) if (!A.has(r.id)) { this.q.exec("UPDATE kunjungan SET hidup = 0, sebab = 'terputus' WHERE id = ?", r.id); this.tambah(r.z, 'detik', (r.z - r.a) / 1000); } }
  /** isi dasbor untuk n hari terakhir (0 = semua) */
  laporan(n, t) {
    this.buang(t); const h = n ? hariKe(t - (n - 1) * HARI) : '', a0 = n ? Date.parse(h) - WIB : 0, J = {}, galat = [];
    for (const r of this.q.exec('SELECT k, sum(n) AS n, max(n) AS m, max(t) AS t FROM hitungan WHERE h >= ? GROUP BY k', h).toArray()) if (r.k.startsWith('g:')) galat.push([r.k.slice(2), r.n, r.t]); else J[r.k] = r.k === 'puncak' ? r.m : r.n;
    const kolom = 'nama, a, z, hidup, tipe, alat, sambung, sebab'; return { t, simpan: SIMPAN_NAMA, jml: J, galat, jumlah: this.q.exec('SELECT count(*) AS n FROM kunjungan WHERE a >= ? OR hidup = 1', a0).toArray()[0].n, daftar: this.q.exec(`SELECT ${kolom} FROM kunjungan WHERE a >= ? OR hidup = 1 ORDER BY hidup DESC, a DESC LIMIT 200`, a0).toArray() };
  }
}
