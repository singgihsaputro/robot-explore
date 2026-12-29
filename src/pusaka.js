// Bentuk senjata kiriman langit. Lima untuk robot (melayang di samping bahu) dan lima untuk orang (dipegang). Rancangan sendiri: keramik putih, cincin tembaga dan kuningan seperti gamelan, inti yang menyala.
// Ruang alat sama dengan alat.js: +z arah laras, +y atas. Senjata orang berpusat di kepalan tangan kanan; senjata robot berpusat di titik gantungnya dan diperbesar saat dipasang.
import * as THREE from 'three';
import { sisi, balok, tabung, gagang, pembidik, daftarAlat, POLIMER, BAJA, TERANG, KARET, NYALA, LENSA, KUNINGAN, KERAMIK, TEMBAGA, LUBANG } from './alat.js';
const PI = Math.PI, Zz = [0, 0, 1], M4 = THREE.Matrix4;
const cincin = (B, m, z, y, R, r, n = 26) => B.ring(m, [0, y, z], Zz, R, r, n, 8, 2), kubah = (B, m, z, y, P, n = 28) => B.prof(m, [0, y, z], Zz, P, n, 1, 2), keliling = (n, f, a0 = 0) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * 2 * PI; f(Math.cos(a), Math.sin(a), a, i); } };
/** kerangka popor terbuka di belakang */
const popor = (B) => { sisi(B, KERAMIK, [[-.130, .092], [-.262, .090], [-.292, .078], [-.300, -.036], [-.284, -.052], [-.256, -.046], [-.130, .014]], .026, .006, 0, [[[-.148, .074], [-.148, .034], [-.262, -.020], [-.274, -.014], [-.270, .062], [-.258, .072]]]); sisi(B, KARET, [[-.316, .080], [-.318, -.036], [-.296, -.052], [-.292, .084]], .034, .006); };

// ---------- untuk orang ----------
function karabin(B) {
  gagang(B, POLIMER); popor(B); sisi(B, KERAMIK, [[-.140, .100], [-.146, .024], [-.040, -.004], [.110, -.002], [.290, .016], [.330, .040], [.330, .082], [.290, .100]], .046, .011); sisi(B, POLIMER, [[.150, .018], [.250, .024], [.236, -.022], [.170, -.026]], .030, .008);
  B.ball(NYALA, [0, .118, .070], .030, 20); for (const z of [.046, .070, .094]) cincin(B, TEMBAGA, z, .118, .0335 - Math.abs(z - .07) * .22, .0036); for (const s of [1, -1]) { balok(B, NYALA, [s * .0236, .058, .180], [.0016, .010, .120]); sisi(B, TERANG, [[-.110, .080], [-.110, .056], [.020, .050], [.030, .080]], .002, .0006, s * .0236); }
  tabung(B, BAJA, .320, .470, .058, .0125); for (let i = 0; i < 4; i++) cincin(B, TEMBAGA, .350 + i * .030, .058, .0225 - i * .0012, .0046); kubah(B, KERAMIK, .462, .058, [[0, .013], [.006, .022], [.040, .026], [.058, .031], [.058, .026], [.030, .017]]); kubah(B, NYALA, .470, .058, [[0, .017], [.012, .012], [.016, 0]], 18);
}
function busur(B) {
  gagang(B, POLIMER); popor(B); sisi(B, KERAMIK, [[-.140, .098], [-.146, .024], [-.040, -.004], [.180, .004], [.250, .034], [.250, .082], [.200, .098]], .044, .011); sisi(B, POLIMER, [[.120, .006], [.220, .014], [.206, -.034], [.140, -.036]], .030, .008);
  tabung(B, NYALA, -.060, .130, .114, .0085); for (let i = 0; i < 6; i++) cincin(B, TERANG, -.050 + i * .034, .114, .0118, .0028, 18); for (let i = 0; i < 5; i++) cincin(B, TEMBAGA, .262 + i * .022, .058, .0290 - i * .0030, .0056); B.ball(NYALA, [0, .058, .385], .0165, 16);
  // sepasang lengan melengkung seperti busur, petir melompat di antara ujungnya
  for (const s of [1, -1]) { B.hose(TEMBAGA, [[s * .020, .058, .240], [s * .062, .058, .290], [s * .088, .058, .380], [s * .070, .058, .480], [s * .040, .058, .540]], .0082, 26, 10); B.hose(KERAMIK, [[s * .022, .058, .250], [s * .070, .058, .300], [s * .096, .058, .380]], .0110, 18, 10); B.ball(NYALA, [s * .038, .058, .546], .0125, 14); }
}
function tembus(B) {
  gagang(B, POLIMER); popor(B); sisi(B, KERAMIK, [[-.140, .098], [-.146, .024], [-.040, -.004], [.240, .004], [.380, .026], [.400, .046], [.400, .070], [.300, .098]], .042, .010); sisi(B, POLIMER, [[.170, .008], [.270, .014], [.256, -.030], [.190, -.032]], .030, .008); pembidik(B, .146, -.010);
  for (const s of [1, -1]) sisi(B, BAJA, [[.360, .066 + s * .020], [.360, .052 + s * .020], [.760, .055 + s * .015], [.780, .059 + s * .015], [.760, .063 + s * .015]], .020, .003); balok(B, NYALA, [0, .059, .560], [.0070, .0080, .400]); for (let i = 0; i < 6; i++) sisi(B, TEMBAGA, [[.410 + i * .060, .096], [.410 + i * .060, .022], [.422 + i * .060, .022], [.422 + i * .060, .096]], .030, .003); for (const s of [1, -1]) balok(B, NYALA, [s * .0216, .066, .120], [.0014, .006, .180]);
}
function kunang(B) {
  const y = .125; gagang(B, POLIMER); keliling(3, (c, s) => { const x = c * .040, h = y + s * .040; B.prof(KERAMIK, [x, h, -.330], Zz, [[0, .024], [0, .0345], [.760, .0345], [.772, .031], [.772, .026]], 22, 1, 2); B.prof(NYALA, [x, h, .425], Zz, [[0, .026], [.006, .018], [.010, 0]], 16, 1, 2); B.prof(LUBANG, [x, h, -.331], [0, 0, -1], [[0, 0], [.001, .024]], 16, 1, 2); }, PI / 2);
  for (const z of [-.280, -.060, .180, .390]) cincin(B, z > .3 ? KUNINGAN : TEMBAGA, z, y, .0765, .0068, 34); tabung(B, NYALA, -.300, .400, y, .0085); sisi(B, POLIMER, [[-.040, .066], [.230, .066], [.224, .044], [.180, -.004], [.080, -.004], [-.034, .002]], .034, .006); sisi(B, KARET, [[.166, .010], [.224, .014], [.216, -.030], [.206, -.080], [.176, -.084], [.172, -.030]], .029, .008); sisi(B, KARET, [[-.300, .060], [-.110, .060], [-.120, .040], [-.200, .034], [-.290, .044]], .070, .008); sisi(B, LENSA, [[.060, .206], [.066, .206], [.070, .262], [.064, .262]], .046, .001, .030); balok(B, BAJA, [.030, .204, .050], [.052, .008, .070]);
}
function nova(B) {
  gagang(B, POLIMER); popor(B); sisi(B, KERAMIK, [[-.140, .098], [-.146, .024], [-.040, -.004], [.060, -.002], [.080, .050], [.060, .098]], .044, .011); sisi(B, POLIMER, [[.130, -.018], [.230, -.012], [.216, -.056], [.150, -.060]], .032, .008);
  // inti berdenyut di dalam sangkar tembaga
  B.ball(NYALA, [0, .062, .160], .052, 22); keliling(8, (c, s) => B.hose(TEMBAGA, [[c * .022, .062 + s * .022, .072], [c * .062, .062 + s * .062, .110], [c * .074, .062 + s * .074, .165], [c * .060, .062 + s * .060, .218], [c * .034, .062 + s * .034, .252]], .0056, 16, 7)); cincin(B, KUNINGAN, .160, .062, .0760, .0060, 32);
  kubah(B, KERAMIK, .240, .062, [[0, .030], [.010, .044], [.120, .046], [.170, .060], [.178, .058], [.170, .048], [.110, .036]], 30); cincin(B, TEMBAGA, .300, .062, .0480, .0050, 30); kubah(B, NYALA, .330, .062, [[0, .036], [.004, .020], [.006, 0]], 22);
}

// ---------- untuk robot ----------
/** gantungan: cincin gong dengan cahaya pengangkat di bawah */
const gantung = (B, y = -.19) => { B.prof(KUNINGAN, [0, y, 0], [0, 1, 0], [[0, .030], [0, .150], [.020, .160], [.034, .110], [.060, .060], [.060, 0]], 28, 1, 2); B.prof(NYALA, [0, y - .002, 0], [0, -1, 0], [[0, .120], [.010, .080], [.016, 0]], 24, 1, 2); balok(B, BAJA, [0, y + .095, 0], [.060, .110, .120]); };
function surya(B) {
  gantung(B, -.25); kubah(B, KERAMIK, -.400, 0, [[0, 0], [0, .070], [.050, .150], [.180, .190], [.330, .180], [.380, .150]], 32); B.ball(NYALA, [0, 0, .010], .165, 26); cincin(B, KUNINGAN, -.010, 0, .200, .022, 40);
  // mahkota surya: enam belas lidah kuningan mengelilingi inti
  keliling(16, (c, s, a, i) => { const l = i % 2 ? .330 : .270; B.add(new THREE.ConeGeometry(.026, l - .20, 5), i % 2 ? KUNINGAN : TEMBAGA, new M4().makeRotationZ(a - PI / 2).setPosition(c * (l + .20) / 2, s * (l + .20) / 2, -.010)); });
  keliling(4, (c, s) => B.hose(KERAMIK, [[c * .150, s * .150, -.060], [c * .205, s * .205, .060], [c * .185, s * .185, .200], [c * .130, s * .130, .280]], .026, 18, 10), PI / 4); kubah(B, KERAMIK, .240, 0, [[0, .090], [.010, .130], [.220, .125], [.330, .165], [.345, .160], [.330, .135], [.200, .095]], 34); for (const z of [.290, .350, .410]) cincin(B, TEMBAGA, z, 0, .134, .013, 34); kubah(B, NYALA, .430, 0, [[0, .098], [.010, .060], [.016, 0]], 26);
}
function tawon(B) {
  gantung(B, -.30); const R = .108, T = [[0, 0]]; keliling(6, (c, s) => T.push([c * R * 1.78, s * R * 1.78]), PI / 6); for (const [x, y] of T) { B.prof(KERAMIK, [x, y, -.280], Zz, [[0, 0], [0, R * .90], [.030, R], [.600, R], [.620, R * .93], [.620, R * .72]], 6, 1, 0); B.prof(LUBANG, [x, y, .338], Zz, [[0, 0], [.001, R * .72]], 6, 1, 2); B.prof(NYALA, [x, y, .300], Zz, [[0, R * .62], [.030, R * .40], [.050, 0]], 14, 1, 2); B.prof(TEMBAGA, [x, y, .325], Zz, [[0, R * 1.02], [.016, R * 1.02], [.018, R * .92]], 6, 1, 0); }
  // sepasang sayap tawon di belakang
  for (const s of [1, -1]) { sisi(B, TERANG, [[-.300, .02], [-.620, .20], [-.700, .14], [-.560, -.02], [-.360, -.08]], .018, .005, s * .230); sisi(B, NYALA, [[-.360, .010], [-.600, .150], [-.610, .138], [-.380, -.010]], .022, .002, s * .230); } balok(B, BAJA, [0, 0, -.300], [.300, .120, .060]);
}
function belah(B) {
  gantung(B, -.22); kubah(B, KERAMIK, -.420, 0, [[0, 0], [0, .060], [.060, .130], [.260, .150], [.330, .120], [.340, .070]], 30); for (const z of [-.300, -.230, -.160]) cincin(B, KUNINGAN, z, 0, .150, .014, 36);
  // kristal panjang diapit dua bilah berlekuk seperti keris
  B.prof(NYALA, [0, 0, -.100], Zz, [[0, 0], [.040, .050], [.620, .036], [.860, 0]], 6, 1, 0); for (const s of [1, -1]) { const P = []; for (let i = 0; i <= 16; i++) { const u = i / 16; P.push([-.060 + u * .860, s * (.105 - .062 * u) + .020 * Math.sin(u * 15) * (1 - u * .5)]); } for (let i = 16; i >= 0; i--) { const u = i / 16; P.push([-.060 + u * .840, s * (.185 - .130 * u) + .020 * Math.sin(u * 15) * (1 - u * .5)]); } sisi(B, TERANG, P, .034, .009); } for (const s of [1, -1]) B.hose(TEMBAGA, [[s * .120, 0, -.200], [s * .150, 0, .020], [s * .090, 0, .220], [s * .050, 0, .330]], .017, 20, 9);
}
function kilat(B) {
  gantung(B, -.26); kubah(B, KERAMIK, -.380, 0, [[0, 0], [0, .080], [.060, .160], [.220, .180], [.300, .150], [.310, .090]], 30); tabung(B, POLIMER, -.080, .420, 0, .046, .030, 20);
  // tumpukan gong tembaga mengecil ke depan, bola petir di ujungnya
  for (let i = 0; i < 6; i++) { const z = -.050 + i * .076, R = .205 - i * .024; B.prof(TEMBAGA, [0, 0, z], Zz, [[0, .040], [0, R - .012], [.010, R], [.030, R], [.040, R - .012], [.034, .044]], 32, 1, 2); } B.ball(NYALA, [0, 0, .470], .078, 22); keliling(3, (c, s) => { B.hose(KERAMIK, [[c * .170, s * .170, -.120], [c * .270, s * .270, .100], [c * .240, s * .240, .360], [c * .130, s * .130, .560]], .022, 24, 10); B.ball(NYALA, [c * .122, s * .122, .572], .034, 14); }, PI / 2);
}
function meteor(B) {
  gantung(B, -.26); kubah(B, KERAMIK, -.300, 0, [[0, 0], [0, .090], [.050, .170], [.200, .170], [.250, .130]], 30);
  // piring pemanggil: gong besar yang menengadah ke depan
  B.prof(KUNINGAN, [0, .030, .020], [0, .35, 1], [[0, .050], [.020, .120], [.080, .260], [.150, .340], [.160, .336], [.095, .245], [.045, .110], [.040, 0]], 40, 1, 2); B.ball(NYALA, [0, .100, .270], .074, 22); keliling(3, (c, s) => B.hose(TEMBAGA, [[c * .300, .080 + s * .300, .150], [c * .200, .095 + s * .200, .260], [c * .070, .100 + s * .070, .280]], .014, 16, 8), PI / 6); for (const z of [-.250, -.190, -.130]) cincin(B, TEMBAGA, z, 0, .172, .013, 34); for (const s of [1, -1]) sisi(B, TERANG, [[-.260, .10], [-.420, .30], [-.340, .32], [-.160, .16]], .020, .005, s * .130);
}
// ---------- untuk siapa saja ----------
/** gunungan wayang, lambang pembuka dan penutup cerita: pohon hayat bercahaya di antara dua keping kuningan. Berdiri tegak, tinggi sekitar 1,4 */
function pulih(B) {
  const daun = (k) => { const L = [[0, .78], [.045, .66], [.120, .53], [.225, .38], [.310, .20], [.335, .03], [.300, -.13], [.215, -.25], [.135, -.33], [.120, -.41], [.160, -.50], [.175, -.60]].map(([z, y]) => [z * k, (y - .06) * k + .06]); return [...L, ...L.slice(1).reverse().map(([z, y]) => [-z, y])]; };
  sisi(B, KUNINGAN, daun(1), .050, .012); sisi(B, NYALA, daun(.885), .066, .004); sisi(B, KERAMIK, daun(.845), .082, .010);
  for (const s of [1, -1]) {
    const x = s * .046; B.hose(NYALA, [[x, -.46, 0], [x, -.10, .008], [x, .22, -.006], [x, .56, 0]], .0150, 26, 10); for (const [y, l, n] of [[-.16, .19, .05], [-.02, .235, .13], [.13, .200, .22], [.28, .130, .27]]) for (const q of [1, -1]) { B.hose(NYALA, [[x, y, 0], [x, y + n * .30, q * l * .55], [x, y + n * .78, q * l]], .0095, 18, 8); B.ball(TEMBAGA, [x, y + n * .78, q * l], .0240, 14); }
    B.ring(TEMBAGA, [x, -.02, 0], [1, 0, 0], .060, .0120, 26, 8, 2); B.ball(NYALA, [x, -.02, 0], .040, 18); for (const q of [1, -1]) sisi(B, TEMBAGA, [[q * .030, -.47], [q * .118, -.47], [q * .118, -.38], [q * .074, -.32], [q * .030, -.38]], .008, .002, s * .044);
  }
  B.ball(NYALA, [0, .80, 0], .034, 16);
}
/** mulut: tempat tembakan keluar; popor dan depan hanya untuk yang dipegang */
export const UKUR_LANGIT = {
  karabin: { mulut: [0, .058, .530], popor: [0, .030, -.305], depan: [0, -.018, .200] }, busur: { mulut: [0, .058, .560], popor: [0, .030, -.305], depan: [0, -.026, .172] }, tembus: { mulut: [0, .059, .790], popor: [0, .030, -.305], depan: [0, -.022, .222] }, nova: { mulut: [0, .062, .430], popor: [0, .030, -.305], depan: [0, -.050, .182] }, kunang: { mulut: [0, .125, .460], popor: [0, .046, -.205], depan: [0, -.034, .194] },
  surya: { mulut: [0, 0, .600] }, tawon: { mulut: [0, 0, .360] }, belah: { mulut: [0, 0, .780] }, kilat: { mulut: [0, 0, .580] }, meteor: { mulut: [0, .110, .320] }, pulih: { mulut: [0, 0, 0] },
};
daftarAlat({ karabin, busur, tembus, kunang, nova, surya, tawon, belah, kilat, meteor, pulih }, UKUR_LANGIT);
/** alas kapsul: cincin bercahaya di tanah, jari-jari 1 */
export function alas(B) { B.prof(KERAMIK, [0, 0, 0], [0, 1, 0], [[0, .98], [.050, 1], [.100, .93], [.110, .74], [.070, .70], [.060, 0]], 48, 1, 2); B.ring(NYALA, [0, .108, 0], [0, 1, 0], .840, .030, 48, 8, 2); B.ring(TEMBAGA, [0, .060, 0], [0, 1, 0], .985, .032, 48, 8, 2); keliling(6, (c, s, a) => { B.add(new THREE.BoxGeometry(.16, .16, .10), KUNINGAN, new M4().makeRotationY(-a).setPosition(c * .98, .07, s * .98)); B.ball(NYALA, [c * 1.03, .11, s * 1.03], .034, 10); }); return B; }
