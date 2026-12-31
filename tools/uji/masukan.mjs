// Uji Worker memakai SQLite sementara di memori. Jalankan dengan Node 22.13+.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import assert from 'node:assert/strict';

const baca = (f) => readFileSync(new URL('../../worker/' + f, import.meta.url), 'utf8');
const sumber = baca('index.js').replace(/^(?:import|export \{) .*;$/gm, '') + '\nreturn { Catatan, worker: layanan };';
const { Catatan, worker } = Function('DurableObject', 'HAL_MASUK', 'HAL_DASBOR', sumber.replace('export class', 'class').replace('export default', 'const layanan ='))(class {}, 'masuk', baca('dasbor.html'));
const db = new DatabaseSync(':memory:');
const sql = { exec(s, ...args) {
  if (s.startsWith('CREATE')) return db.exec(s);
  const rows = db.prepare(s).all(...args);
  rows.toArray = () => rows;
  return rows;
} };
const catatan = new Catatan({ storage: { sql } }, {});
const env = { CATATAN: { get: () => catatan, idFromName: (s) => s } };
const origin = 'https://game.test';
const kirim = (data, asal = origin) => worker.fetch(new Request(origin + '/api/masukan', {
  method: 'POST', headers: { origin: asal, 'content-type': 'application/json' }, body: JSON.stringify(data),
}), env);
const ide = { id: 'a'.repeat(32), jenis: 'fitur', pesan: '  Tambah kereta ke GBK  ' };
assert.equal((await kirim(ide, 'https://lain.test')).status, 403);
for (const salah of [{ pesan: ' ' }, { pesan: 'x'.repeat(1001) }, { jenis: 'lain' }, { id: '' }])
  assert.equal((await kirim({ ...ide, ...salah })).status, 400);
assert.equal((await kirim(ide)).status, 201);
assert.equal((await kirim(ide)).status, 201);
assert.equal((await kirim({ ...ide, id: 'b'.repeat(32) })).status, 429);
const bacaData = (hal) => worker.fetch(new Request(origin + '/analytics/data?r=7&hal=' + hal), env);
assert.equal((await bacaData(0)).status, 401);
catatan.sah = async () => true;
const D = (await (await bacaData(0)).json()).masukan;
assert.equal(D.jumlah, 1);
assert.equal(D.daftar[0].pesan, ide.pesan.trim());
assert.deepEqual(Object.keys(D.daftar[0]).sort(), ['jenis', 'pesan', 't']);
for (let i = 0; i < 16; i++) sql.exec('INSERT INTO masukan VALUES(?, ?, ?, ?)', String(i), Date.now() + i, 'saran', 'Kota');
assert.equal((await (await bacaData(1)).json()).masukan.daftar.length, 2);
assert.equal((await bacaData(-1)).status, 400);
// layar depan: jumlah permainan dari catatan lama lalu bertambah satu per kunjungan yang benar-benar bermain, dan nama yang sedang online
{
  const T = Date.now, dorong = (ms) => { const k = Date.now() + ms; Date.now = () => k; }; let ruang = { online: async () => ['Ayu', 'Budi'] }, panggil = 0; const E = { CATATAN: { get: () => catatan, idFromName: (s) => s }, DUNIA: { get: () => { panggil++; return ruang; }, idFromName: (s) => s } };
  const depan = async (method = 'GET') => { const r = await worker.fetch(new Request(origin + '/api/depan', { method, headers: { origin } }), E); return [r.status, await r.json()]; };
  sql.exec("INSERT INTO hit VALUES('2026-12-01', 'jumlah', 'main', 40)"); sql.exec("INSERT INTO hit VALUES('2026-12-02', 'jumlah', 'main', 2)"); sql.exec("INSERT INTO hit VALUES('2026-12-02', 'jumlah', 'kunjungan', 90)");
  assert.deepEqual(await depan(), [200, { nama: ['Ayu', 'Budi'], main: 42 }]); await depan(); assert.equal(panggil, 1, 'jawaban disimpan sebentar'); assert.equal((await depan('POST'))[0], 405);
  const main = (s, m) => catatan.catat({ s: s.repeat(24), b: 1, r: 'Langsung', t: 0, m, d: 5, k: [], sim: [], tp: [], wj: [], rb: [0, 0, 0], f: 0, q: '', e: [], dn: [] }, { ip: s, ua: 'x', neg: 'ID', kota: '', alat: 'HP', brw: 'Chrome', os: 'Android' }); await main('a', true); await main('a', true); await main('b', false); assert.equal(catatan.totalMain(), 43); assert.equal(sql.exec("SELECT sum(n) AS n FROM hit WHERE d = 'jumlah' AND k = 'main'")[0].n, 43, 'sama dengan catatan harian');
  ruang = { online: async () => { throw new Error('Exceeded allowed volume of requests'); } }; dorong(61000); assert.deepEqual(await depan(), [200, { nama: null, main: 43 }]); catatan.totalMain = () => { throw new Error('mati'); }; dorong(61000); assert.equal((await depan())[0], 503); ruang = { online: async () => [] }; dorong(6000); assert.deepEqual(await depan(), [200, { nama: [], main: null }], 'pulih sendiri'); Date.now = T;
}
db.close();
console.log('LULUS masukan, kirim ulang, pembatasan, akses dasbor, halaman berikutnya, dan isi layar depan');
