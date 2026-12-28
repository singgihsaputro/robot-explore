// Server WebSocket kecil tanpa paket tambahan untuk uji dunia bersama. Aturannya memakai worker/ruang.js yang sama dengan server sungguhan; hanya simpanannya di memori.
const { createHash } = require('crypto'), pt = require('path');
/** satu sambungan: membaca bingkai teks dari browser dan mengirim bingkai balasan */
function sambungan(s, pesan, putus) {
  let sisa = Buffer.alloc(0), potong = [], tutup = false; const bingkai = (op, d) => { const n = d.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127]), (() => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; })()]); return Buffer.concat([h, d]); };
  const o = { kirim: (t) => { if (!tutup && !s.destroyed) s.write(bingkai(1, Buffer.from(t))); }, tutup: (k, a = '') => { if (tutup) return; tutup = true; const d = Buffer.alloc(2); d.writeUInt16BE(k); s.end(bingkai(8, Buffer.concat([d, Buffer.from(a)]))); }, ingat: () => { } };
  s.on('data', (d) => { sisa = Buffer.concat([sisa, d]); for (;;) { if (sisa.length < 2) return; const op = sisa[0] & 15, akhir = sisa[0] & 128; let n = sisa[1] & 127, i = 2; if (n === 126) { if (sisa.length < 4) return; n = sisa.readUInt16BE(2); i = 4; } else if (n === 127) { if (sisa.length < 10) return; n = Number(sisa.readBigUInt64BE(2)); i = 10; } if (sisa.length < i + 4 + n) return; const m = sisa.subarray(i, i + 4), b = Buffer.from(sisa.subarray(i + 4, i + 4 + n)); for (let q = 0; q < n; q++) b[q] ^= m[q & 3]; sisa = sisa.subarray(i + 4 + n); if (op === 8) { s.end(); return; } if (op === 9) { s.write(bingkai(10, b)); continue; } if (op > 2) continue; potong.push(b); if (akhir) { const t = Buffer.concat(potong).toString(); potong = []; if (t === '.') o.kirim(','); else pesan(o, t); } } });
  const usai = () => { if (o.usai) return; o.usai = tutup = true; putus(o); }; s.on('close', usai); s.on('error', usai); return o;
}
/** o.waktu menggeser jam server, supaya tengah malam bisa diuji */
exports.pasang = (srv) => {
  const D = { ruang: null, geser: 0, isi: new Map(), hari: null }; const muat = import(pt.join(__dirname, '../../worker/ruang.js')).then(({ Ruang }) => { D.ruang = new Ruang({ kini: () => Date.now() + D.geser, simpan: { baca: (k) => D.isi.get(k), tulis: (k, v) => D.isi.set(k, v), kosongkan: () => D.isi.clear(), hari: () => D.hari, setHari: (h) => { D.hari = h; } } }); });
  srv.on('upgrade', async (q, s) => { if (!q.url.startsWith('/api/dunia')) return s.destroy(); await muat; s.setNoDelay(true); s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); sambungan(s, (o, t) => D.ruang.terima(o, t, 'uji'), (o) => D.ruang.keluar(o)); });
  return D;
};
