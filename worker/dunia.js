// Dunia bersama di Cloudflare: satu Durable Object memegang semua sambungan, menyimpan kerusakan bangunan, dan memulihkan kota tiap bencana berkala selesai serta tiap tengah malam WIB.
// Aturannya ada di ruang.js. Sambungan memakai WebSocket yang bisa ditidurkan, jadi dunia yang sepi tidak memakai jatah waktu server.
import { DurableObject } from 'cloudflare:workers';
import { Ruang, pulihNanti, ATUR } from './ruang.js';
import { Kunjungan } from './kunjungan.js';
import { kenali } from './kenali.js';

/** buku tamu tidak boleh menggagalkan permainan: kalau penyimpanan menolak (misalnya jatah harian habis), catatannya saja yang hilang */
const aman = (o) => new Proxy(o, { get: (q, k) => (typeof q[k] === 'function' ? (...a) => { try { return q[k](...a); } catch { return undefined; } } : q[k]) });

export class Dunia extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql, satu = (s, ...a) => q.exec(s, ...a).toArray()[0]?.v; q.exec('CREATE TABLE IF NOT EXISTS rusak(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS obrolan(n INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, nama TEXT NOT NULL, isi TEXT NOT NULL);');
    /** riwayat obrolan: yang paling lama dibuang setelah melewati ATUR.simpanObrol pesan */
    const obrol = { tambah: (t, nama, isi) => { const n = q.exec('INSERT INTO obrolan(t, nama, isi) VALUES(?, ?, ?) RETURNING n', t, nama, isi).toArray()[0].n; if (n % 200 === 0) q.exec('DELETE FROM obrolan WHERE n <= ?', n - ATUR.simpanObrol); return n; }, ambil: (n, k) => q.exec('SELECT nama, isi, n, t FROM obrolan WHERE n < ? ORDER BY n DESC LIMIT ?', n || 1e15, k).toArray().reverse().map((r) => [0, r.nama, r.isi, r.n, r.t]) };
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', ',')); this.S = new Map(); this.buku = this.tamu = null; try { this.buku = new Kunjungan(q); this.tamu = aman(this.buku); } catch (e) { console.error('buku tamu', e); }
    this.ruang = new Ruang({ tamu: this.tamu, segar: (s) => ctx.getWebSocketAutoResponseTimestamp(s.ws)?.getTime() || 0, simpan: { obrol, baca: (k) => satu('SELECT v FROM rusak WHERE k = ?', k), tulis: (k, v) => q.exec('INSERT OR REPLACE INTO rusak VALUES(?, ?)', k, v), kosongkan: () => q.exec('DELETE FROM rusak'), ambil: () => { try { return JSON.parse(satu("SELECT v FROM meta WHERE k = 'ambil'") || '[]'); } catch { return []; } }, setAmbil: (L) => q.exec("INSERT OR REPLACE INTO meta VALUES('ambil', ?)", JSON.stringify(L)), hari: () => satu("SELECT v FROM meta WHERE k = 'hari'"), setHari: (h) => q.exec("INSERT OR REPLACE INTO meta VALUES('hari', ?)", h), bala: () => { const v = satu("SELECT v FROM meta WHERE k = 'bala'"); return v === undefined ? null : +v; }, setBala: (n) => q.exec("INSERT OR REPLACE INTO meta VALUES('bala', ?)", String(n)) } });
    for (const ws of ctx.getWebSockets()) this.ruang.sambungLagi(this.soket(ws), ws.deserializeAttachment()); this.tamu?.rapikan([...this.ruang.P.values()].map((p) => p.kv));
  }
  /** pembungkus tipis; mengirim ke sambungan yang baru saja putus tidak boleh menggagalkan yang lain */
  soket(ws) { let s = this.S.get(ws); if (!s) this.S.set(ws, s = { ws, kirim: (t) => { try { ws.send(t); } catch { /* sudah putus */ } }, tutup: (k, a) => { try { ws.close(k, a); } catch { /* sudah putus */ } }, ingat: (d) => { try { ws.serializeAttachment(d); } catch { /* sudah putus */ } } }); return s; }
  async fetch(req) {
    const [a, b] = Object.values(new WebSocketPair()), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new Date().toISOString().slice(0, 10) + (req.headers.get('cf-connecting-ip') || ''))); this.ctx.acceptWebSocket(b);
    b.serializeAttachment({ alat: kenali(req.headers.get('user-agent') || '').alat, ip: [...new Uint8Array(h)].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('') }); { const a = await this.ctx.storage.getAlarm(), b = pulihNanti(Date.now()) + 800; if (a === null || a > b) await this.ctx.storage.setAlarm(b); } return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(ws, m) { const s = this.soket(ws); if (this.ruang.P.has(s)) return this.ruang.terima(s, m, null); const d = ws.deserializeAttachment(); s.alat = d?.alat; this.ruang.terima(s, m, d?.ip); }
  webSocketClose(ws, kode) { const s = this.soket(ws); this.ruang.keluar(s, kode === 1006 ? 'terputus' : 'pamit'); this.S.delete(ws); s.tutup(kode === 1005 || kode === 1006 ? 1000 : kode, ''); }
  webSocketError(ws) { this.ruang.keluar(this.soket(ws), 'terputus'); this.S.delete(ws); }
  /** untuk layar depan gim, dipanggil worker/index.js: hanya nama panggilan, tanpa letak atau perangkat */
  online() { return this.ruang.daftar(); }
  /** untuk dasbor, dipanggil worker/index.js setelah pengelola masuk */
  laporan(n) { if (!this.buku) throw new Error('Buku tamu tidak bisa dibuka'); return { ...this.buku.laporan(n, Date.now()), kini: this.ruang.jumlah, maks: ATUR.maks, perIp: ATUR.perIp }; }
  /** bencana berkala selesai atau tengah malam: kerusakan dihapus dan semua pemain diberi tahu */
  async alarm() { this.ruang.cekHari(); this.ruang.cekBala(); if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(pulihNanti(Date.now()) + 800); }
}
