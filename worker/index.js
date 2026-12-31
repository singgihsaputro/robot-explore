// Worker kecil di depan game: menerima catatan anonim dari game dan menyajikan dasbor /analytics.
// /api/dunia meneruskan sambungan WebSocket ke dunia bersama (dunia.js), /api/depan memberi tahu layar depan siapa yang sedang ada di sana dan berapa kali gim ini sudah dimainkan.
// Berkas game sendiri tetap disajikan langsung sebagai aset statis tanpa melewati kode ini.
import { DurableObject } from 'cloudflare:workers';
import { kenali } from './kenali.js';
import HAL_MASUK from './masuk.html';
import HAL_DASBOR from './dasbor.html';
export { Dunia } from './dunia.js';

const KARAKTER = new Set(['macan', 'gatot', 'karvanth', 'suluhan', 'cakrabayu', 'kalageni', 'orang', 'guntur', 'lintang', 'waluku', 'nawasena', 'nika', 'dewa']);
const SIMULASI = new Set(['gempa', 'tornado', 'meteor', 'nuklir', 'tsunami', 'gunung', 'kiamat', 'incursion']);
/** masalah sambungan dunia bersama yang dilaporkan gim atau dialami worker ini */
const DUNIA = new Set(['gagal', 'net', 'banyak', 'server', 'putus', 'menyerah', 'kuota', 'sibuk']);
/** galat Durable Object -> jenisnya: jatah harian habis, kewalahan, atau lainnya */
const jenisGalat = (e) => { const m = String(e?.message || e); return /exceeded|free tier|quota/i.test(m) ? 'kuota' : e?.overloaded || /overloaded|too many/i.test(m) ? 'sibuk' : 'server'; };
/** isi layar depan disimpan sebentar (milidetik), supaya banyak pengunjung tidak berarti banyak panggilan ke Durable Object */
const AWET = { nama: 5000, main: 60000 }, depan = { nama: { t: 0, v: null }, main: { t: 0, v: null } };
const RENTANG = { 1: 1, 7: 7, 30: 30, 90: 90, semua: 0 };
const HARI = 864e5, WIB = 7 * 36e5, SESI_LAMA = 30 * HARI, SIMPAN_SESI = 90 * HARI;
const hariKe = (t) => new Date(t + WIB).toISOString().slice(0, 10), jamKe = (t) => new Date(t + WIB).toISOString().slice(11, 13);
const enc = new TextEncoder(), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s))), acak = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
const angka = (v, a, b) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : 0), teks = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n) : '');
/** bandingkan dua string hex tanpa membocorkan posisi yang berbeda lewat waktu */
const sama = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
async function olah(sandi, garam) { const k = await crypto.subtle.importKey('raw', enc.encode(sandi), 'PBKDF2', false, ['deriveBits']); return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(garam), iterations: 60000 }, k, 256)); }

const BOT = /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|whatsapp|telegram|curl|wget|python|lighthouse|pingdom|uptime/i;

export class Catatan extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.q = ctx.storage.sql; this.laju = new Map();
    this.q.exec(`CREATE TABLE IF NOT EXISTS hit(h TEXT, d TEXT, k TEXT, n REAL NOT NULL, PRIMARY KEY(h, d, k)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS unik(h TEXT, x TEXT, PRIMARY KEY(h, x)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS sesi(s TEXT PRIMARY KEY, a INTEGER, z INTEGER, det REAL DEFAULT 0, neg TEXT, kota TEXT, alat TEXT, brw TEXT, os TEXT, asal TEXT, main INTEGER DEFAULT 0, kar TEXT DEFAULT '', sim INTEGER DEFAULT 0, muat REAL, fps REAL) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS sesi_z ON sesi(z);
      CREATE TABLE IF NOT EXISTS masukan(id TEXT PRIMARY KEY, t INTEGER NOT NULL, jenis TEXT NOT NULL, pesan TEXT NOT NULL) WITHOUT ROWID;
      CREATE INDEX IF NOT EXISTS masukan_t ON masukan(t, id);
      CREATE TABLE IF NOT EXISTS jeda_ide(k TEXT PRIMARY KEY, sampai INTEGER NOT NULL) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS masuk(t TEXT PRIMARY KEY, x INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS gagal(i TEXT PRIMARY KEY, n INTEGER, x INTEGER) WITHOUT ROWID;`);
  }
  satu(s, ...a) { return this.q.exec(s, ...a).toArray()[0]; }
  tambah(h, d, k, n = 1) { if (n) this.q.exec('INSERT INTO hit VALUES(?, ?, ?, ?) ON CONFLICT(h, d, k) DO UPDATE SET n = n + excluded.n', h, d, k, n); }
  /** garam acak yang diganti tiap hari lalu dibuang, supaya pengunjung tidak bisa dilacak antarhari */
  garam(h) {
    const r = this.satu("SELECT v FROM meta WHERE k = 'garam'"), g = r && JSON.parse(r.v); if (g?.h === h) return g.v; const v = acak(16), t = Date.now(); this.q.exec("INSERT OR REPLACE INTO meta VALUES('garam', ?)", JSON.stringify({ h, v }));
    this.q.exec('DELETE FROM jeda_ide WHERE sampai < ?', t); this.q.exec('DELETE FROM unik WHERE h < ?', h); this.q.exec('DELETE FROM sesi WHERE z < ?', t - SIMPAN_SESI); this.q.exec('DELETE FROM masuk WHERE x < ?', t); this.q.exec('DELETE FROM gagal WHERE x < ?', t); return v;
  }
  /** Pisahkan pesan dari sesi permainan. ID kiriman tetap sama saat koneksi terputus dan pemain mencoba lagi. */
  async simpanMasukan({ id, jenis, pesan }, ip) {
    const t = Date.now(), k = await sha(this.garam(hariKe(t)) + 'ide:' + ip);
    if (this.satu('SELECT 1 FROM masukan WHERE id = ?', id)) return true;
    if (this.satu('SELECT 1 FROM jeda_ide WHERE k = ? AND sampai > ?', k, t)) return false;
    this.q.exec('INSERT INTO masukan(id, t, jenis, pesan) VALUES(?, ?, ?, ?)', id, t, jenis, pesan);
    this.q.exec('INSERT OR REPLACE INTO jeda_ide VALUES(?, ?)', k, t + 30000);
    return true;
  }
  /** berapa kali gim ini dimainkan sejak dicatat. Dijumlahkan sekali dari catatan harian, sesudah itu ditambah satu demi satu oleh catat(), supaya tidak membaca seluruh catatan berulang kali */
  totalMain() { const r = this.satu("SELECT v FROM meta WHERE k = 'main'"); if (r) return +r.v; const n = this.satu("SELECT coalesce(sum(n), 0) AS n FROM hit WHERE d = 'jumlah' AND k = 'main'").n; this.q.exec("INSERT OR REPLACE INTO meta VALUES('main', ?)", String(n)); return n; }
  galatDunia(k) { this.tambah(hariKe(Date.now()), 'dunia', k); }
  async catat(p, o) {
    const t = Date.now(), h = hariKe(t), x = (await sha(this.garam(h) + o.ip + o.ua)).slice(0, 20);
    const m = Math.floor(t / 6e4); if (this.lm !== m) { this.lm = m; this.laju.clear(); } const c = (this.laju.get(x) || 0) + 1; this.laju.set(x, c); if (c > 40) return;
    const T = (d, k, n) => this.tambah(h, d, k, n); let s = this.satu('SELECT * FROM sesi WHERE s = ?', p.s);
    if (!s) {
      if (!p.b) return; s = { det: 0, main: 0, kar: '', sim: 0, z: t }; this.q.exec('INSERT INTO sesi(s, a, z, neg, kota, alat, brw, os, asal) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)', p.s, t, t, o.neg, o.kota, o.alat, o.brw, o.os, p.r);
      T('jumlah', 'kunjungan'); T('jam', jamKe(t)); T('negara', o.neg); if (o.kota) T('kota', o.kota); T('alat', o.alat); T('browser', o.brw); T('os', o.os); T('asal', p.r);
      if (this.q.exec('INSERT OR IGNORE INTO unik VALUES(?, ?)', h, x).rowsWritten) T('jumlah', 'unik');
    }
    // lama main tidak boleh melebihi waktu yang benar-benar lewat sejak kabar terakhir
    const det = Math.min(p.d, (t - s.z) / 1000 + 5), kar = new Set(s.kar.split(',').filter(Boolean)); if (p.t && s.muat == null) T('jumlah', 'muat'); if (p.m && !s.main) { T('jumlah', 'main'); this.q.exec("UPDATE meta SET v = v + 1 WHERE k = 'main'"); } T('jumlah', 'detik', det); if (s.det < 60 && s.det + det >= 60) T('jumlah', 'semenit');
    const jd = p.k.reduce((a, [, n]) => a + n, 0), sk = jd > det ? det / jd : 1; for (const [k, n] of p.k) { T('karakter', k, n * sk); if (!kar.has(k)) { kar.add(k); T('pakai', k); } }
    for (const k of p.sim) T('simulasi', k); for (const k of p.tp) { const ada = this.satu("SELECT 1 AS a FROM hit WHERE h = ? AND d = 'tempat' AND k = ?", h, k) || this.satu("SELECT count(*) AS n FROM hit WHERE h = ? AND d = 'tempat'", h).n < 200; T('tempat', ada ? k : 'Lainnya'); }
    for (const [k, n] of p.wj) T('wujud', k, n); p.rb.forEach((n, i) => T('runtuh', ['rumah', 'gedung', 'menara'][i], n)); if (p.q) T('kualitas', p.q); for (const e of p.e) { const n = this.satu("SELECT count(*) AS n FROM hit WHERE h = ? AND d = 'galat'", h).n; if (n < 50) T('galat', e); } for (const [k, n] of p.dn) T('dunia', k, n);
    this.q.exec('UPDATE sesi SET z = ?, det = det + ?, main = max(main, ?), kar = ?, sim = sim + ?, muat = coalesce(muat, ?), fps = coalesce(?, fps) WHERE s = ?', t, det, p.m ? 1 : 0, [...kar].join(), p.sim.length, p.t || null, p.f || null, p.s);
  }
  // ---------- akun dan sesi masuk ----------
  akun() { const r = this.satu("SELECT v FROM meta WHERE k = 'akun'"); return r ? JSON.parse(r.v) : null; }
  async pasang(user, sandi) { const g = acak(16); this.q.exec("INSERT OR REPLACE INTO meta VALUES('akun', ?)", JSON.stringify({ user, g, p: await olah(sandi, g) })); this.q.exec('DELETE FROM masuk'); }
  /** secret AKUN_AWAL ("username:password") memasang atau mengganti akun, sekali untuk setiap nilai baru */
  async awal() { const v = this.env.AKUN_AWAL, i = v?.indexOf(':'); if (!v || i < 1) return; const h = await sha('awal' + v); if (this.satu("SELECT v FROM meta WHERE k = 'awal'")?.v === h) return; await this.pasang(v.slice(0, i), v.slice(i + 1)); this.q.exec("INSERT OR REPLACE INTO meta VALUES('awal', ?)", h); }
  /** hasil: {t} token sesi, {kunci: menit} bila terlalu banyak gagal, atau {} */
  async masuk(user, sandi, ip) {
    await this.awal(); const t = Date.now(), i = (await sha(this.garam(hariKe(t)) + 'masuk' + ip)).slice(0, 20), g = this.satu('SELECT * FROM gagal WHERE i = ?', i); if (g && g.x > t && g.n >= 8) return { kunci: Math.ceil((g.x - t) / 6e4) };
    this.q.exec('INSERT OR REPLACE INTO gagal VALUES(?, ?, ?)', i, g && g.x > t ? g.n + 1 : 1, t + 9e5); const a = this.akun(), p = await olah(sandi, a?.g || '-'), ok = a && sama(p, a.p) & sama(await sha(user.toLowerCase()), await sha(a.user.toLowerCase())); if (!ok) return {};
    this.q.exec('DELETE FROM gagal WHERE i = ?', i); const k = acak(); this.q.exec('INSERT INTO masuk VALUES(?, ?)', await sha(k), t + SESI_LAMA); return { t: k };
  }
  async sah(k) { return !!k && !!this.satu('SELECT 1 AS a FROM masuk WHERE t = ? AND x > ?', await sha(k), Date.now()); }
  async keluar(k) { if (k) this.q.exec('DELETE FROM masuk WHERE t = ?', await sha(k)); }
  async ganti(k, lama, baru, ip) { if (!await this.sah(k)) return { e: 'Sesi sudah habis. Masuk lagi dulu.' }; const a = this.akun(), r = await this.masuk(a.user, lama, ip); if (r.kunci) return { e: `Terlalu banyak percobaan. Coba lagi ${r.kunci} menit lagi.` }; if (!r.t) return { e: 'Password lama salah.' }; await this.pasang(a.user, baru); return this.masuk(a.user, baru, ip); }
  // ---------- isi dasbor ----------
  data(r, halaman = 0) {
    const t = Date.now(), n = RENTANG[r], hi = hariKe(t), awal = n ? hariKe(t - (n - 1) * HARI) : this.satu("SELECT min(h) AS h FROM hit")?.h || hi, lalu = n ? hariKe(t - (2 * n - 1) * HARI) : null;
    const G = {}; for (const { d, k, n: v } of this.q.exec("SELECT d, k, sum(n) AS n FROM hit WHERE h >= ? GROUP BY d, k", awal)) (G[d] ||= []).push([k, v]); for (const d in G) G[d].sort((a, b) => b[1] - a[1]); const jml = (h0, h1) => Object.fromEntries(this.q.exec("SELECT k, sum(n) AS n FROM hit WHERE h >= ? AND h < ? AND d = 'jumlah' GROUP BY k", h0, h1).toArray().map((x) => [x.k, x.n]));
    const D = {}; for (const { h, k, n: v } of this.q.exec("SELECT h, k, n FROM hit WHERE h >= ? AND d = 'jumlah'", awal)) (D[h] ||= {})[k] = v; const hari = []; for (let q = Date.parse(awal); q <= Date.parse(hi); q += HARI) { const h = new Date(q).toISOString().slice(0, 10), x = D[h] || {}; hari.push([h, x.kunjungan || 0, x.unik || 0, x.main || 0]); }
    const jam = Array(24).fill(0); for (const [k, v] of G.jam || []) jam[+k] = v; const a0 = Date.parse(awal) - WIB, P = {}; for (const x of this.q.exec('SELECT alat, muat, fps FROM sesi WHERE z >= ? AND (muat IS NOT NULL OR fps IS NOT NULL) ORDER BY z DESC LIMIT 4000', a0)) { const p = P[x.alat] ||= { m: [], f: [] }; if (x.muat != null) p.m.push(x.muat); if (x.fps != null) p.f.push(x.fps); }
    const med = (l) => (l.length ? l.sort((a, b) => a - b)[l.length >> 1] : null), perf = Object.entries(P).map(([alat, p]) => ({ alat, n: Math.max(p.m.length, p.f.length), muat: med(p.m), fps: med(p.f), berat: p.f.length ? p.f.filter((f) => f < 24).length / p.f.length : null })).sort((a, b) => b.n - a.n);
    const sejak = n ? a0 : 0, banyak = 15;
    const jumlah = this.satu('SELECT count(*) AS n FROM masukan WHERE t >= ?', sejak).n;
    const nomor = Math.min(halaman, Math.max(0, Math.ceil(jumlah / banyak) - 1));
    const daftar = this.q.exec('SELECT t, jenis, pesan FROM masukan WHERE t >= ? ORDER BY t DESC, id DESC LIMIT ? OFFSET ?', sejak, banyak, nomor * banyak).toArray();
    const top = (d, k = 8) => (G[d] || []).slice(0, k); return {
      masukan: { jumlah, nomor, banyak, daftar },
      t, r, awal, kini: this.satu('SELECT count(*) AS n FROM sesi WHERE z > ?', t - 1e5).n, jml: jml(awal, '9'), lalu: lalu && this.satu('SELECT 1 AS a FROM hit WHERE h < ? LIMIT 1', awal) ? jml(lalu, awal) : null, hari, jam,
      karakter: top('karakter'), pakai: G.pakai || [], simulasi: G.simulasi || [], tempat: top('tempat', 10), wujud: top('wujud'), runtuh: G.runtuh || [], asal: top('asal'), negara: top('negara'), kota: top('kota'), alat: top('alat'), browser: top('browser'), os: top('os'), kualitas: top('kualitas'), galat: top('galat', 6), dunia: G.dunia || [], perf,
      akhir: this.q.exec('SELECT a, z, det, neg, kota, alat, brw, os, asal, main, kar, sim, muat, fps FROM sesi WHERE z >= ? ORDER BY z DESC LIMIT 30', a0).toArray() };
  }
}

/** saring kiriman dari game: hanya nilai yang dikenal dan masuk akal yang lolos */
function saring(j, tuan) {
  if (!j || !/^[0-9a-f]{24}$/.test(j.s)) return null; const L = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []); let r = 'Langsung'; const rr = teks(j.r, 80).toLowerCase(); if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(rr) && rr !== tuan) r = rr.replace(/^(www|m|l|lm|out)\./, '');
  return {
    s: j.s, b: !!j.b, r, t: j.t ? angka(j.t, 1, 180000) : 0, m: !!j.m, d: angka(j.d, 0, 150), k: L(j.k, 7).filter((e) => Array.isArray(e) && KARAKTER.has(e[0])).map((e) => [e[0], angka(e[1], 0, 150)]), sim: L(j.sim, 6).filter((e) => typeof e === 'string' && SIMULASI.has(e.split(':')[0]) && /^[a-z]+:[0-3]$/.test(e)), tp: L(j.tp, 8).map((e) => teks(e, 48)).filter(Boolean),
    wj: L(j.wj, 3).filter((e) => Array.isArray(e) && (e[0] === 'jet' || e[0] === 'mobil' || e[0] === 'tank' || e[0] === 'kapal')).map((e) => [e[0], Math.round(angka(e[1], 0, 60))]), rb: [0, 1, 2].map((i) => Math.round(angka(j.rb?.[i], 0, 60000))), f: angka(j.f, 0, 240), q: ['ringan', 'rendah', 'sedang', 'tinggi', 'ultra'].includes(j.q) ? j.q : '', e: L(j.e, 3).map((e) => teks(e, 140)).filter(Boolean),
    dn: L(j.dn, 8).filter((e) => Array.isArray(e) && DUNIA.has(e[0]) && e[1] > 0).map((e) => [e[0], Math.round(angka(e[1], 1, 50))]) };
}
const KEPALA = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { ...KEPALA, 'content-type': 'application/json; charset=utf-8', ...h } });
function halaman(isi, s = 200) { const n = acak(12); return new Response(isi.replaceAll('__NONCE__', n), { status: s, headers: { ...KEPALA, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': `default-src 'none'; script-src 'nonce-${n}'; style-src 'nonce-${n}' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'` } }); }
const kue = (v, umur) => ({ 'set-cookie': `rj_an=${v}; Path=/analytics; Max-Age=${umur}; HttpOnly; Secure; SameSite=Lax` });

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), p = u.pathname.replace(/\/+$/, '') || '/', POST = req.method === 'POST', ip = req.headers.get('cf-connecting-ip') || '-', DB = () => env.CATATAN.get(env.CATATAN.idFromName('utama'), { locationHint: 'apac' }), RUANG = () => env.DUNIA.get(env.DUNIA.idFromName('jakarta'), { locationHint: 'apac' });
    if (p !== '/api/catat' && p !== '/api/masukan' && p !== '/api/dunia' && p !== '/api/depan' && p !== '/analytics' && !p.startsWith('/analytics/')) return env.ASSETS.fetch(req);
    if (POST && req.headers.get('origin') !== u.origin) return json({ e: 'Asal permintaan tidak dikenal' }, 403);
    if (p === '/api/dunia') {
      if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ e: 'Gunakan WebSocket.' }, 426);
      if (req.headers.get('origin') !== u.origin) return json({ e: 'Asal permintaan tidak dikenal' }, 403);
      try { return await RUANG().fetch(req); } catch (e) { const k = jenisGalat(e), c = (async () => DB().galatDunia(k))().catch(() => { }); ctx?.waitUntil ? ctx.waitUntil(c) : await c; return json({ e: 'Dunia bersama sedang tidak bisa dihubungi.' }, k === 'server' ? 503 : 429); }
    }
    if (p === '/api/depan') {
      if (req.method !== 'GET') return json({ e: 'Gunakan GET.' }, 405);
      // yang gagal dibaca menjadi null; layar depan cukup menyembunyikan bagian itu
      const baca = async (k, f) => { const d = depan[k]; if (Date.now() - d.t > AWET[k]) { try { const v = await f(); d.v = v; d.t = Date.now(); } catch { d.v = null; d.t = Date.now() - AWET[k] + 5000; } } return d.v; };
      const [nama, main] = await Promise.all([baca('nama', () => RUANG().online()), baca('main', () => DB().totalMain())]); return nama || main ? json({ nama, main }) : json({ e: 'Isi layar depan sedang tidak bisa dibaca.' }, 503);
    }
    if (p === '/api/masukan') {
      if (!POST) return json({ e: 'Gunakan POST.' }, 405);
      if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json({ e: 'Format tidak sesuai.' }, 415);
      if (Number(req.headers.get('content-length')) > 8192) return json({ e: 'Pesan terlalu panjang.' }, 413);
      let j;
      try { const t = await req.text(); if (t.length <= 8192) j = JSON.parse(t); } catch { /* periksa di bawah */ }
      const { id, jenis, pesan } = j || {};
      if (typeof id !== 'string' || !/^[a-f0-9]{32}$/.test(id) || !['fitur', 'saran', 'masalah'].includes(jenis)
          || typeof pesan !== 'string' || !pesan.trim() || pesan.length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(pesan))
        return json({ e: 'Pilih jenis masukan dan tulis pesan maksimal 1.000 karakter.' }, 400);
      const ok = await DB().simpanMasukan({ id, jenis, pesan: pesan.trim() }, ip);
      return ok ? json({ ok: 1 }, 201) : json({ e: 'Tunggu 30 detik sebelum mengirim masukan berikutnya.' }, 429, { 'Retry-After': '30' });
    }
    if (p === '/api/catat') {
      if (!POST) return new Response(null, { status: 405 }); const ua = req.headers.get('user-agent') || ''; if (!ua || BOT.test(ua) || +(req.headers.get('content-length') || 0) > 4096) return new Response(null, { status: 204 });
      let d; try { const t = await req.text(); d = t.length <= 4096 ? saring(JSON.parse(t), u.hostname) : null; } catch { d = null; } if (!d) return new Response(null, { status: 400 }); const cf = req.cf || {}; await DB().catat(d, { ip, ua, neg: /^[A-Z0-9]{2}$/.test(cf.country) ? cf.country : 'XX', kota: teks(cf.city, 48), ...kenali(ua) }); return new Response(null, { status: 204 });
    }
    const db = DB(), k = /(?:^|;\s*)rj_an=([0-9a-f]{64})/.exec(req.headers.get('cookie') || '')?.[1], isi = async () => { try { const j = JSON.parse((await req.text()).slice(0, 2000)); return j && typeof j === 'object' ? j : {}; } catch { return {}; } };
    if (p === '/analytics' && !POST) return await db.sah(k) ? halaman(HAL_DASBOR) : halaman(HAL_MASUK);
    if (p === '/analytics/masuk' && POST) { const j = await isi(); if (typeof j.user !== 'string' || typeof j.sandi !== 'string' || !j.user || !j.sandi) return json({ e: 'Isi username dan password.' }, 400); const r = await db.masuk(j.user.trim().slice(0, 60), j.sandi.slice(0, 200), ip); return r.t ? json({ ok: 1 }, 200, kue(r.t, SESI_LAMA / 1000)) : r.kunci ? json({ e: `Terlalu banyak percobaan. Coba lagi ${r.kunci} menit lagi.` }, 429) : json({ e: 'Username atau password salah.' }, 401); }
    if (!await db.sah(k)) return json({ e: 'Belum masuk' }, 401);
    if (p === '/analytics/data' && !POST) { const r = u.searchParams.get('r') || '7'; const hal = Number(u.searchParams.get('hal')); if (!Object.hasOwn(RENTANG, r) || !Number.isSafeInteger(hal) || hal < 0) return json({ e: 'Rentang tidak dikenal' }, 400); const [d, ruang] = await Promise.all([db.data(r, hal), (async () => RUANG().laporan(RENTANG[r]))().catch((e) => ({ e: jenisGalat(e) }))]); return json({ ...d, ruang }); }
    if (p === '/analytics/keluar' && POST) { await db.keluar(k); return json({ ok: 1 }, 200, kue('', 0)); }
    if (p === '/analytics/sandi' && POST) { const j = await isi(); if (typeof j.baru !== 'string' || j.baru.length < 8 || j.baru.length > 200 || typeof j.lama !== 'string') return json({ e: 'Password baru minimal 8 karakter.' }, 400); const r = await db.ganti(k, j.lama.slice(0, 200), j.baru, ip); return r.t ? json({ ok: 1 }, 200, kue(r.t, SESI_LAMA / 1000)) : json({ e: r.e || 'Gagal mengganti password.' }, 400); }
    return json({ e: 'Tidak ada' }, 404);
  },
};
