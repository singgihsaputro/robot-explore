// Uji penyesuaian resolusi tanpa browser. Jalankan dengan node tools/uji/kualitas.mjs
import assert from 'node:assert/strict';
import { Kinerja } from '../../src/senja.js';

let pengukur = new Kinerja();
let skala = 1;
/** ms: lama frame, atau fungsi dari skala bila bebannya mengikuti jumlah piksel */
function jalan(n, ms) {
  for (let i = 0; i < n; i++) {
    const hasil = pengukur.frame(ms.call ? ms(skala) : ms, skala);
    if (hasil) skala = hasil.scale;
  }
  return skala;
}

assert.equal(jalan(50, 27), 1, 'Satu periode lambat masih ditoleransi');
assert.equal(jalan(50, 27), .92, 'Beban menetap menurunkan resolusi');
assert.equal(jalan(50, 16.67), .92);
assert.equal(jalan(50, 16.67), .98, 'Layar 60 Hz bisa memulihkan resolusi');
assert.equal(jalan(500, 16.67), .98, 'Resolusi yang barusan terlalu berat tidak langsung dicoba lagi');
assert.equal(jalan(900, 16.67), 1, 'Sesudah 20 detik dicoba lagi');
assert.equal(jalan(200, 300), 1, 'Jeda tab dan pemuatan diabaikan');
assert.equal(jalan(50, 48), .86, 'Beban sangat berat segera ditangani');
assert.equal(jalan(1500, (s) => 40 + 90 * s * s), .5, 'Beban yang melonjak tetap berakhir di batas bawah, tidak di bawah setengah resolusi');
pengukur.reset();
jalan(50, 16);
pengukur.reset();
assert.equal(jalan(50, 16), .5, 'Sampel lama tidak terbawa saat pengukur direset');
assert.equal(jalan(9000, 16), 1);

// Turun jauh tanpa hasil berarti yang lambat bukan jumlah pikselnya: ketajamannya dikembalikan dan dibiarkan dulu
pengukur = new Kinerja(); let percuma = 0;
for (let i = 0; i < 300; i++) { const h = pengukur.frame(40, skala); if (h) { skala = h.scale; percuma += h.percuma; } }
assert.equal(percuma, 1); assert.equal(skala, 1, 'Tidak buram percuma');

// Lima menit bermain di perangkat tiruan. pr: kerja prosesor, gr: kerja kartu grafis pada resolusi penuh, V: jeda layar (ms)
function main(pr, gr, V) {
  let a = 7; const acak = () => (a = a * 16807 % 2147483647) / 2147483647, k = new Kinerja();
  let s = 1, t = 0, siap = 0, ganti = 0, tajam = 0, n = 0;
  while (t < 3e5) {
    siap = Math.max(siap, t - V) + Math.max(pr, gr * s * s) * (.93 + acak() * .14);
    const t1 = Math.max(t + V, Math.ceil(siap / V - 1e-6) * V), ms = t1 - t; t = t1; tajam += s * ms; n++;
    const h = k.frame(ms, s); if (h && h.scale !== s) { ganti++; s = h.scale; }
  }
  return { ganti, tajam: tajam / t, fps: n / t * 1000, akhir: s };
}
const uji = (nama, h, syarat) => { console.log(`${nama}: ${h.ganti} kali ganti, resolusi rata-rata ${h.tajam.toFixed(2)}, ${h.fps.toFixed(0)} gambar per detik`); assert.ok(syarat(h), nama); };
uji('perangkat cepat tetap tajam', main(5, 8, 16.67), (h) => h.ganti === 0);
uji('layar 120 Hz tetap tajam', main(3, 7, 8.33), (h) => h.ganti === 0);
uji('perangkat pas-pasan lancar tanpa bolak-balik', main(6, 18.6, 16.67), (h) => h.ganti < 16 && h.fps > 58 && h.tajam > .85);
uji('perangkat lambat jadi lancar', main(7, 30, 16.67), (h) => h.ganti < 20 && h.fps > 56);
uji('perangkat sangat lambat turun ke batas bawah', main(8, 58, 16.67), (h) => h.akhir < .6 && h.fps > 50);
uji('prosesor yang lambat tidak membuat buram', main(28, 10, 16.67), (h) => h.tajam > .9);
uji('layar yang dibatasi 30 gambar per detik tidak membuat buram', main(5, 8, 33.33), (h) => h.tajam > .9);
console.log('Penyesuaian resolusi lulus');
