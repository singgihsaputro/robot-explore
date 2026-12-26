// Uji penyesuaian resolusi tanpa browser. Jalankan dengan node tools/uji/kualitas.mjs
import assert from 'node:assert/strict';
import { Kinerja } from '../../src/senja.js';

const pengukur = new Kinerja();
let skala = 1;
function jalan(n, ms) {
  for (let i = 0; i < n; i++) {
    const hasil = pengukur.frame(ms, skala);
    if (hasil) skala = hasil.scale;
  }
  return skala;
}

assert.equal(jalan(50, 27), 1, 'Satu periode lambat masih ditoleransi');
assert.equal(jalan(50, 27), .92, 'Beban menetap menurunkan resolusi');
assert.equal(jalan(50, 16.67), .92);
assert.equal(jalan(50, 16.67), .98, 'Layar 60 Hz bisa memulihkan resolusi');
assert.equal(jalan(500, 16.67), 1);
assert.equal(jalan(200, 300), 1, 'Jeda tab dan pemuatan diabaikan');
assert.equal(jalan(50, 48), .86, 'Beban sangat berat segera ditangani');
assert.equal(jalan(500, 40), .5, 'Tidak turun di bawah setengah resolusi');
pengukur.reset();
jalan(50, 16);
pengukur.reset();
assert.equal(jalan(50, 16), .5, 'Sampel lama tidak terbawa saat pengukur direset');
assert.equal(jalan(1000, 16), 1);
console.log('Penyesuaian resolusi lulus');
