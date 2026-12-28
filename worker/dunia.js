// Dunia bersama di Cloudflare: satu Durable Object memegang semua sambungan, menyimpan kerusakan hari ini, dan memulihkan kota tiap tengah malam WIB.
// Aturannya ada di ruang.js. Sambungan memakai WebSocket yang bisa ditidurkan, jadi dunia yang sepi tidak memakai jatah waktu server.
import { DurableObject } from 'cloudflare:workers';
import { Ruang, tengahMalam } from './ruang.js';

export class Dunia extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); const q = ctx.storage.sql, satu = (s, ...a) => q.exec(s, ...a).toArray()[0]?.v; q.exec('CREATE TABLE IF NOT EXISTS rusak(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID;');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', ',')); this.S = new Map();
    this.ruang = new Ruang({ segar: (s) => ctx.getWebSocketAutoResponseTimestamp(s.ws)?.getTime() || 0, simpan: { baca: (k) => satu('SELECT v FROM rusak WHERE k = ?', k), tulis: (k, v) => q.exec('INSERT OR REPLACE INTO rusak VALUES(?, ?)', k, v), kosongkan: () => q.exec('DELETE FROM rusak'), hari: () => satu("SELECT v FROM meta WHERE k = 'hari'"), setHari: (h) => q.exec("INSERT OR REPLACE INTO meta VALUES('hari', ?)", h) } });
    for (const ws of ctx.getWebSockets()) this.ruang.sambungLagi(this.soket(ws), ws.deserializeAttachment());
  }
  /** pembungkus tipis; mengirim ke sambungan yang baru saja putus tidak boleh menggagalkan yang lain */
  soket(ws) { let s = this.S.get(ws); if (!s) this.S.set(ws, s = { ws, kirim: (t) => { try { ws.send(t); } catch { /* sudah putus */ } }, tutup: (k, a) => { try { ws.close(k, a); } catch { /* sudah putus */ } }, ingat: (d) => { try { ws.serializeAttachment(d); } catch { /* sudah putus */ } } }); return s; }
  async fetch(req) {
    const [a, b] = Object.values(new WebSocketPair()), h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(new Date().toISOString().slice(0, 10) + (req.headers.get('cf-connecting-ip') || ''))); this.ctx.acceptWebSocket(b);
    b.serializeAttachment({ ip: [...new Uint8Array(h)].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('') }); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(tengahMalam(Date.now()) + 1500); return new Response(null, { status: 101, webSocket: a });
  }
  webSocketMessage(ws, m) { const s = this.soket(ws); this.ruang.terima(s, m, this.ruang.P.has(s) ? null : ws.deserializeAttachment()?.ip); }
  webSocketClose(ws, kode) { const s = this.soket(ws); this.ruang.keluar(s); this.S.delete(ws); s.tutup(kode === 1005 || kode === 1006 ? 1000 : kode, ''); }
  webSocketError(ws) { this.ruang.keluar(this.soket(ws)); this.S.delete(ws); }
  /** tengah malam: kerusakan dihapus dan semua pemain diberi tahu */
  async alarm() { this.ruang.cekHari(); if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(tengahMalam(Date.now()) + 1500); }
}
