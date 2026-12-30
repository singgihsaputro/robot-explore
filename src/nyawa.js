// Aturan nyawa di dunia bersama. Dipakai server (worker/ruang.js) dan pemain (src/luka.js), jadi angkanya cukup diubah di sini.
/** waktu dalam milidetik.
 *  jeda: lama tanpa kena serangan sampai nyawa mulai pulih; pulih: nyawa per detik sesudahnya; tumbang: lama terbaring lalu dijemput Kapal Caping (jemput.js) sebelum muncul lagi;
 *  kebal: lama tidak bisa dilukai setelah muncul, habis lebih cepat bila ikut menyerang; menu: pemain yang membuka menu selama ini tidak bisa dilukai lagi;
 *  jarak: serangan terjauh (m); kantong dan isi: paling banyak kehilangan nyawa sekaligus, dan per detik sesudahnya, dari semua penyerang;
 *  kuat dan tenaga: hal yang sama untuk seluruh serangan satu pemain; lupa: pemain tumbang yang tidak memberi kabar dibangunkan server */
export const NYAWA = { penuh: 100, jeda: 8000, pulih: 5, tumbang: 4800, kebal: 5000, menu: 4000, jarak: 1300, kantong: 36, isi: 22, kuat: 120, tenaga: 45, lupa: 15000 };
/** keadaan awal: hp nyawa saat terakhir kena, th waktunya, mati waktu tumbang (0 = hidup), kebal sampai kapan */
export const nyawaBaru = (t, kebal = NYAWA.kebal) => ({ hp: NYAWA.penuh, th: 0, mati: 0, kebal: t + kebal });
/** nyawa pada waktu t, sudah termasuk yang pulih sendiri */
export const nyawaKini = (q, t) => (q.mati ? 0 : Math.min(NYAWA.penuh, q.hp + Math.max(0, t - q.th - NYAWA.jeda) / 1000 * NYAWA.pulih));
