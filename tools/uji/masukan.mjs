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
db.close();
console.log('LULUS masukan, kirim ulang, pembatasan, akses dasbor dan halaman berikutnya');
