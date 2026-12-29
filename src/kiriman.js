// Kiriman senjata di dunia bersama: tiap 10 menit Kapal Caping menurunkan dua kapsul, satu untuk robot dan satu untuk orang.
// Semuanya dihitung dari jam server, jadi setiap pemain melihat kapal, tempat, dan isi yang sama tanpa perlu dikirimi kabar. Server hanya mencatat siapa yang mengambil lebih dulu (worker/ruang.js).
/** milidetik. tiap: jarak antarkiriman; umur: lama kapsul bertahan sejak kapal tiba; datang: kapal terlihat selama ini sebelum tiba; turun: kapsul menyentuh tanah dan bisa diambil; pergi: kapal mulai pergi */
export const KIRIMAN = { tiap: 6e5, umur: 36e5, datang: 26000, turun: 9000, pergi: 14000 };
/** tempat mendarat yang lapang dan jauh dari jalan raya: [nama, x z kapsul robot, x z kapsul orang]. Kalau peta berubah, periksa lagi dengan node tools/uji/semua.js langit */
export const TITIK = [
  ['Bundaran HI', -27, 103, -26, 129], ['Kota Tua', -1050, -6672, -1026, -6672], ['Gelora Bung Karno', -2252, 2407, -2251, 2433], ['Marina Ancol', 1735, -8160, 1736, -8134], ['Patung Pancoran', 2303, 5400, 2291, 5423],
  ['Monas', 480, -2050, 481, -2024], ['Blok M Plaza', -2890, 5518, -2895, 5543], ['Stadion JIS', 4107, -7550, 4085, -7536], ['SCBD', -1874, 3690, -1891, 3709], ['Sunda Kelapa', -1457, -8258, -1456, -8232],
  ['Gedung DPR/MPR', -2435, 1590, -2434, 1616], ['Bandara Halim', 7866, 7987, 7867, 8013], ['Dukuh Atas', -112, 1046, -111, 1072], ['PIK, gerbang pecinan', -9655, -11385, -9667, -11362], ['Taman Literasi Blok M', -2697, 5393, -2722, 5401],
  ['Pantai Indah Kapuk', -9221, -9446, -9235, -9468], ['One Belpark', -3010, 12200, -3022, 12223], ['Pelabuhan Muara Angke', -5211, -10067, -5210, -10041], ['Blok M Square', -2393, 5426, -2392, 5452], ['PIK, pantai pasir putih', -9511, -12416, -9510, -12390],
];
/** isi kapsul: untuk 0 robot (melayang di samping bahu), 1 orang (dipegang; pahlawan melayang). n peluru, jeda detik antartembakan, luka terhadap pemain lain, r dan k ledakan terhadap kota */
export const LANGIT = {
  surya: { untuk: 0, nama: 'Meriam Surya', ket: 'Bola plasma yang meledak besar', cara: 'plasma', n: 14, jeda: .85, luka: 22, r: 15, k: 1.9, w: [1, .52, .12] },
  tawon: { untuk: 0, nama: 'Sarang Tawon', ket: 'Enam rudal kecil yang mengejar', cara: 'rudal', n: 9, jeda: 1.7, luka: 7, r: 7.5, k: 1.1, w: [1, .80, .16], butir: 6 },
  belah: { untuk: 0, nama: 'Sinar Pembelah', ket: 'Sinar panjang yang memotong gedung', cara: 'sinar', n: 8, jeda: 2.6, luka: 6, r: 8.5, k: .8, w: [1, .16, .34], lama: 1.5 },
  kilat: { untuk: 0, nama: 'Badai Kilat', ket: 'Petir yang melompat ke sasaran berikutnya', cara: 'petir', n: 14, jeda: .95, luka: 19, r: 9.5, k: 1.3, w: [.50, .72, 1.6], lompat: 3 },
  meteor: { untuk: 0, nama: 'Panggil Meteor', ket: 'Batu berapi jatuh di titik bidik', cara: 'meteor', n: 5, jeda: 3.2, luka: 36, r: 22, k: 2.6, w: [1, .36, .08] },
  karabin: { untuk: 1, nama: 'Karabin Plasma', ket: 'Tembakan plasma beruntun', cara: 'plasma', n: 60, jeda: .22, luka: 7, r: 1.9, k: .5, w: [.12, 1, .62] },
  busur: { untuk: 1, nama: 'Busur Kilat', ket: 'Petir kecil yang melompat', cara: 'petir', n: 26, jeda: .55, luka: 13, r: 1.8, k: .5, w: [.46, .66, 1.7], lompat: 2 },
  kunang: { untuk: 1, nama: 'Peluncur Kunang', ket: 'Tiga cahaya kecil yang mengejar', cara: 'rudal', n: 14, jeda: 1.1, luka: 9, r: 2.8, k: .7, w: [.78, 1, .20], butir: 3 },
  tembus: { untuk: 1, nama: 'Senapan Tembus', ket: 'Satu garis cahaya, sangat kuat', cara: 'tembus', n: 12, jeda: 1.35, luka: 32, r: 2.6, k: .9, w: [1, .30, .78] },
  nova: { untuk: 1, nama: 'Pelontar Nova', ket: 'Bola melambung yang meledak lebar', cara: 'nova', n: 9, jeda: 1.5, luka: 28, r: 6.5, k: 1.2, w: [.66, .38, 1.5] },
};
/** isi kapsul yang bukan senjata. Kira-kira satu dari enam kiriman, menggantikan senjata robot, dan boleh diambil siapa saja. Dipakai sekali untuk memulihkan seluruh kota (src/pemulih.js) */
export const PEMULIH = { nama: 'Pemulih Kota', ket: 'Semua gedung yang roboh berdiri lagi', peluang: 1 / 6, w: [.62, 1, .30] };
/** keterangan isi kapsul menurut namanya, senjata ataupun 'pulih' */
export const isiKapsul = (j) => LANGIT[j] || PEMULIH;
const JR = Object.keys(LANGIT).filter((k) => !LANGIT[k].untuk), JO = Object.keys(LANGIT).filter((k) => LANGIT[k].untuk);
/** angka acak tetap 0..1 dari nomor kiriman */
const acak = (k, s) => { let x = Math.imul(k ^ (s * 0x9e3779b9), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
/** satu kiriman: k nomor (menit ke-10 sejak 1970), t waktu kapal tiba, tempat, dan isi [robot, orang]. Tempatnya tidak berulang dalam 20 kiriman */
export function kiriman(k) { const T = TITIK[(k * 7 + Math.floor(k / TITIK.length) * 3) % TITIK.length], [nama, x, z, a, b] = T; return { k, t: k * KIRIMAN.tiap, nama, p: [[x, z], [a, b]], isi: [acak(k, 5) < PEMULIH.peluang ? 'pulih' : JR[Math.floor(acak(k, 1) * JR.length)], JO[Math.floor(acak(k, 2) * JO.length)]], arah: acak(k, 3) * 6.283, pulang: acak(k, 4) * 6.283 }; }
/** nomor kiriman yang kapsulnya masih ada pada waktu t, termasuk kapal yang sedang datang; yang terbaru dulu */
export function nomorAktif(t) { const L = []; for (let k = Math.floor((t + KIRIMAN.datang) / KIRIMAN.tiap); k * KIRIMAN.tiap + KIRIMAN.umur > t; k--) L.push(k); return L; }
export const sudahMendarat = (k, t) => t >= k * KIRIMAN.tiap + KIRIMAN.turun && t < k * KIRIMAN.tiap + KIRIMAN.umur;
/** karakter seukuran manusia mengambil kapsul orang (1), yang lain kapsul robot (0) */
export const kelas = (tipe) => (tipe === 'orang' || tipe === 'guntur' || tipe === 'lintang' ? 1 : 0);
