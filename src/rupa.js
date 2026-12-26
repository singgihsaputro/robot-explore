// Lembar tulisan papan nama toko: 28 papan mendatar dan 16 papan tegak, nama umum tanpa merek. Merah = tulisan, hijau = hiasan; warnanya dipilih di papan() pada cityshader.js.
import * as THREE from 'three';

/** [judul, keterangan, huruf 0..4, tata letak 0..3, lambang] */
const DATAR = [
  ['WARUNG NASI', 'masakan rumahan setiap hari', 0, 0, 'mangkuk'], ['BAKSO & MIE AYAM', 'urat  •  telur  •  tetelan', 0, 1, 'mangkuk'], ['APOTEK', 'resep dokter  •  obat bebas', 1, 0, 'palang'], ['LAUNDRY KILOAN', 'cuci  •  setrika  •  antar jemput', 1, 2, 'gelembung'],
  ['FOTOKOPI & ATK', 'jilid  •  laminating  •  cetak foto', 1, 3, ''], ['BENGKEL MOTOR', 'servis  •  ganti oli  •  tambal ban', 2, 0, 'roda'], ['TOKO BANGUNAN', 'semen  •  cat  •  besi  •  pipa', 2, 3, ''], ['SALON & BARBER', 'potong  •  creambath  •  warna', 3, 1, 'lingkar'],
  ['TOKO EMAS', 'beli  •  jual  •  tukar tambah', 3, 0, 'permata'], ['OPTIK', 'periksa mata  •  kacamata  •  lensa', 1, 1, 'kaca'], ['SERVIS AC', 'cuci  •  isi freon  •  bongkar pasang', 1, 2, 'bintang'], ['KOPI SUSU', 'es kopi  •  roti bakar  •  pisang goreng', 4, 0, 'gelas'],
  ['RUMAH MAKAN PADANG', 'rendang  •  gulai  •  ayam pop', 0, 3, ''], ['PULSA & KUOTA', 'token listrik  •  aksesori ponsel', 0, 1, 'ponsel'], ['KLINIK GIGI', 'praktik dokter gigi setiap hari', 1, 0, 'palang'], ['TOKO KUE', 'roti  •  tart  •  jajan pasar', 4, 1, 'lingkar'],
  ['AYAM GEPREK', 'pedasnya bisa pilih sendiri', 0, 2, 'api'], ['SATE MADURA', 'ayam  •  kambing  •  soto', 0, 3, ''], ['MINIMARKET', 'belanja hemat dekat rumah', 1, 2, ''], ['PERCETAKAN', 'undangan  •  spanduk  •  kartu nama', 1, 3, ''],
  ['TOKO ELEKTRONIK', 'televisi  •  kulkas  •  kipas angin', 2, 1, 'bintang'], ['KURSUS BAHASA', 'Inggris  •  Mandarin  •  Jepang', 1, 0, 'buku'], ['TOKO MAINAN', 'anak dan balita', 4, 2, 'bintang'], ['PENJAHIT', 'jas  •  kebaya  •  permak', 3, 3, ''],
  ['DEPOT AIR MINUM', 'isi ulang galon', 0, 1, 'tetes'], ['SEMBAKO', 'beras  •  minyak  •  gula  •  telur', 0, 3, ''], ['MARTABAK', 'manis dan telur', 4, 0, 'api'], ['TOKO BATIK', 'cap  •  tulis  •  seragam', 3, 2, 'permata'],
];
const TEGAK = ['KOPI', 'SALON', 'HOTEL', 'APOTEK', 'FOTO', 'GROSIR', 'BAKMI', 'SATE', 'KLINIK', 'BAKSO', 'OPTIK', 'KOS', 'LAUNDRY', 'BUBUR', 'TOKO', 'MEBEL'];
const HURUF = ['900 #px "Arial Black", Arial, "Noto Sans", sans-serif', '700 #px Arial, Helvetica, "Noto Sans", sans-serif', '900 #px Impact, "Arial Narrow", "Noto Sans", sans-serif', '700 #px Georgia, "Times New Roman", "Noto Serif", serif', 'italic 900 #px "Trebuchet MS", Verdana, "Noto Sans", sans-serif'];
const M = '#f00', H = '#0f0', TAU = Math.PI * 2;

/** lambang kecil di dalam lingkaran berjari-jari r */
function lambang(c, k, x, y, r) {
  const L = (a, b, q) => { c.beginPath(); c.arc(a, b, q, 0, TAU); c.fill(); }; c.save(); c.fillStyle = M; L(x, y, r); c.globalCompositeOperation = 'destination-out'; c.lineWidth = r * .16; c.lineCap = 'round';
  if (k === 'palang') { c.fillRect(x - r * .18, y - r * .62, r * .36, r * 1.24); c.fillRect(x - r * .62, y - r * .18, r * 1.24, r * .36); }
  else if (k === 'mangkuk') { c.beginPath(); c.arc(x, y - r * .02, r * .6, 0, Math.PI); c.fill(); c.fillRect(x - r * .3, y + r * .5, r * .6, r * .14); for (const i of [-1, 0, 1]) { c.beginPath(); c.moveTo(x + i * r * .26, y - r * .2); c.quadraticCurveTo(x + i * r * .26 + r * .16, y - r * .42, x + i * r * .26, y - r * .62); c.stroke(); } }
  else if (k === 'roda') { L(x, y, r * .68); c.globalCompositeOperation = 'source-over'; L(x, y, r * .4); c.globalCompositeOperation = 'destination-out'; L(x, y, r * .16); }
  else if (k === 'gelembung') { L(x - r * .2, y + r * .12, r * .42); L(x + r * .38, y - r * .24, r * .24); L(x + r * .3, y + r * .42, r * .14); }
  else if (k === 'permata') { c.beginPath(); c.moveTo(x - r * .62, y - r * .1); c.lineTo(x - r * .34, y - r * .5); c.lineTo(x + r * .34, y - r * .5); c.lineTo(x + r * .62, y - r * .1); c.lineTo(x, y + r * .62); c.fill(); }
  else if (k === 'kaca') { for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * .34, y, r * .26, 0, TAU); c.stroke(); } }
  else if (k === 'gelas') { c.beginPath(); c.moveTo(x - r * .42, y - r * .42); c.lineTo(x + r * .42, y - r * .42); c.lineTo(x + r * .28, y + r * .62); c.lineTo(x - r * .28, y + r * .62); c.fill(); c.beginPath(); c.moveTo(x + r * .08, y - r * .4); c.lineTo(x + r * .28, y - r * .8); c.stroke(); }
  else if (k === 'ponsel') { c.fillRect(x - r * .3, y - r * .6, r * .6, r * 1.2); c.globalCompositeOperation = 'source-over'; c.fillRect(x - r * .22, y - r * .48, r * .44, r * .84); }
  else if (k === 'api' || k === 'tetes') { c.beginPath(); c.moveTo(x, y - r * .7); c.quadraticCurveTo(x + r * .62, y + r * .1, x + r * .36, y + r * .42); c.quadraticCurveTo(x, y + r * .82, x - r * .36, y + r * .42); c.quadraticCurveTo(x - r * .62, y + r * .1, x, y - r * .7); c.fill(); }
  else if (k === 'buku') { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * .05, y - r * .36); c.lineTo(x + s * r * .62, y - r * .5); c.lineTo(x + s * r * .62, y + r * .36); c.lineTo(x + s * r * .05, y + r * .5); c.fill(); } }
  else if (k === 'bintang') { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = r * (i % 2 ? .3 : .7); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }
  else { c.beginPath(); c.arc(x, y, r * .6, 0, TAU); c.stroke(); L(x, y, r * .22); }
  c.restore();
}
/** gambar sekali di kanvas; k = 1 ukuran penuh, .5 untuk kualitas rendah */
export function lembarPapan(k = 1) {
  const cv = document.createElement('canvas'), W = 2048, T = 1024; cv.width = W * k; cv.height = T * k; const c = cv.getContext('2d'); c.scale(k, k); c.fillStyle = '#000'; c.fillRect(0, 0, W, T); c.textBaseline = 'middle';
  const tulis = (s, x, y, w, h, f, rata) => { c.font = HURUF[f].replace('#', h); const l = c.measureText(s).width, q = Math.min(1, w / l); c.save(); c.translate(x, y); c.scale(q, 1); c.textAlign = rata; c.fillText(s, 0, 0); c.restore(); return l * q; };
  DATAR.forEach(([a, b, f, t, l], i) => {
    const x = i % 4 * 512, h = 102.4, y = T - (.296875 + (Math.floor(i / 4) + 1) * .1) * T; c.save(); c.beginPath(); c.rect(x, y, 512, h); c.clip(); c.globalCompositeOperation = 'lighter'; c.fillStyle = H;
    if (t === 0) c.fillRect(x, y + h - 11, 512, 11); else if (t === 1) { c.fillRect(x, y + 5, 512, 3); c.fillRect(x, y + h - 8, 512, 3); } else if (t === 2) { c.beginPath(); c.moveTo(x + 402, y); c.lineTo(x + 512, y); c.lineTo(x + 512, y + h); c.lineTo(x + 366, y + h); c.fill(); } else { c.fillRect(x, y + 66, 512, h - 66); }
    c.globalCompositeOperation = 'source-over'; const kiri = l && t !== 2, r = 36, x0 = x + (kiri ? 94 : 20), w = 512 - (kiri ? 94 : 20) - (t === 2 ? 156 : 20); if (l) lambang(c, l, kiri ? x + 48 : x + 452, y + 47, r);
    c.globalCompositeOperation = 'lighter'; c.fillStyle = M; if (t === 3) { tulis(a, x + 256, y + 36, 476, 54, f, 'center'); tulis(b, x + 256, y + 85, 470, 25, 1, 'center'); } else { tulis(a, x0, y + 37, w, 52, f, 'left'); tulis(b, x0, y + 74, w, 23, 1, 'left'); } c.restore();
  });
  TEGAK.forEach((s, i) => { const x = i * 128, y = T - .296875 * T, h = 304; c.save(); c.beginPath(); c.rect(x, y, 128, h); c.clip(); c.globalCompositeOperation = 'lighter'; c.fillStyle = H; c.fillRect(x, y, 128, 12); c.fillRect(x, y + h - 12, 128, 12); if (i % 3 === 0) { c.fillRect(x, y, 9, h); c.fillRect(x + 119, y, 9, h); } c.fillStyle = M; const n = s.length, d = (h - 40) / n; for (let j = 0; j < n; j++) tulis(s[j], x + 64, y + 22 + d * (j + .5), 96, Math.min(78, d * 1.06), i % 2 ? 1 : 0, 'center'); c.restore(); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t;
}
