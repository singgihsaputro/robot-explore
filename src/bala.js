// Jadwal bencana dunia bersama: tiap 30 menit satu jenis bencana acak datang selama 10 menit dalam beberapa gelombang, lalu server memulihkan kota.
// Semuanya dihitung dari jam server, jadi jenis, tempat, dan waktunya sama di semua layar tanpa dikirimi kabar. Dipakai pemain (musibah.js) dan server (worker/ruang.js).
/** milidetik. tiap: jarak antarbencana; lama: berlangsungnya, sesudah itu kota pulih; siap: peringatan sebelum datang; cukup: sisa waktu paling sedikit supaya gelombang yang sudah berjalan masih ditampilkan ke yang baru masuk */
export const BALA = { tiap: 18e5, lama: 6e5, siap: 6e4, cukup: 45000 };
/** gelombang tiap jenis: [detik ke-, nomor skala di JENIS (bencana.js)]. Jaraknya lebih panjang dari lama kejadiannya. Incursion hanya yang tidak membuka kota kedua */
export const SUSUN = {
  gempa: [[0, 1], [110, 0], [210, 2], [340, 0], [440, 1]], tornado: [[0, 1], [115, 0], [215, 2], [340, 1], [460, 2]], meteor: [[0, 0], [90, 1], [200, 1], [310, 2], [460, 1]], nuklir: [[0, 0], [200, 1], [400, 2]],
  tsunami: [[0, 1], [300, 2]], gunung: [[0, 0], [160, 1], [320, 2], [450, 0]], kiamat: [[0, 0], [90, 1], [220, 2]], incursion: [[0, 1], [110, 2], [260, 1], [370, 2]],
};
/** titik acuan kejadian yang punya tempat; pemain yang berdiri di sini melihatnya paling jelas */
export const TEMPAT_BALA = [['Bundaran HI', 6, 92], ['Monas', 480, -2050], ['SCBD', -1874, 3690], ['Kota Tua', -1050, -6672], ['Gelora Bung Karno', -2252, 2407], ['Blok M', -2688, 5412], ['Dukuh Atas', -90, 1010], ['Pancoran', 2303, 5400], ['Gedung DPR/MPR', -2402, 1640]], PESISIR = ['Marina Ancol', 1735, -8160];
const JN = Object.keys(SUSUN), acak = (k, s) => { let x = Math.imul(k ^ Math.imul(s + 1, 0x9e3779b9), 0x85ebca6b); x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
/** urutan jenis dalam satu putaran: semuanya mendapat giliran sekali, dan tidak ada yang datang dua kali berturut-turut */
const kocok = (b) => { const L = [...JN]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(acak(b, i) * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const putaran = (b) => { const L = kocok(b), a = kocok(b - 1); if (L[0] === a[JN.length - 1] || L[0] === a[0] && a[JN.length - 1] === L[0]) [L[0], L[3]] = [L[3], L[0]]; return L; };
/** nomor bencana pada waktu t; yang ke-n mulai pada n * tiap */
export const nomorBala = (t) => Math.floor(t / BALA.tiap);
/** nomor bencana terakhir yang sudah selesai pada waktu t, dan kapan yang berikutnya selesai */
export const selesaiBala = (t) => Math.floor((t - BALA.lama) / BALA.tiap), pulihBerikut = (t) => (selesaiBala(t) + 1) * BALA.tiap + BALA.lama;
/** bencana ke-n: jenis, waktu mulai, dan gelombangnya { t milidetik sejak mulai, i skala, nama x z titik acuan (kosong bila seluruh kota), a arah, benih angka acak } */
export function bala(n) {
  const b = Math.floor(n / JN.length), jenis = putaran(b)[n - b * JN.length], m = Math.floor(acak(n, 40) * TEMPAT_BALA.length); return { n, jenis, mulai: n * BALA.tiap, gel: SUSUN[jenis].map(([s, i], k) => { const T = jenis === 'tsunami' ? PESISIR : jenis === 'tornado' || jenis === 'meteor' || jenis === 'nuklir' || jenis === 'gunung' && i === 2 ? TEMPAT_BALA[(m + k * 4) % TEMPAT_BALA.length] : null; return { t: s * 1000, i, nama: T?.[0], x: T?.[1], z: T?.[2], a: acak(n, 50 + k) * 6.283, benih: Math.floor(acak(n, 60 + k) * 2147483647) }; }) };
}
