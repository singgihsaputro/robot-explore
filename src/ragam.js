// Daftar ragam kendaraan jalan raya: ukuran, peluang muncul, warna, dan sifat kemudinya. Rancangan umum tanpa merek.
const UMUM = [[.8, .8, .8], [.55, .57, .6], [.03, .03, .035], [.09, .1, .12], [.4, .03, .03], [.05, .12, .3], [.35, .3, .22], [.7, .7, .72]], TRUK = [[.7, .5, .06], [.1, .3, .16], [.65, .65, .62], [.08, .2, .42]], MTR = [[.45, .03, .03], [.03, .03, .035], [.75, .75, .76], [.04, .10, .38], [.30, .31, .33], [.10, .11, .13]];
/** golongan k: 0 mobil, 1 sedan, 2 truk, 3 bus, 4 bajaj, 5 motor */
const R = (n, nama, k, f, w, l, h, warna, vm, a, sudut, berat, jok = 0) => ({ n, nama, k, f, w, l, h, warna, vm, a, sudut, berat, jok });
// n bentuk, nama, k golongan, f peluang, w dan l setengah lebar dan panjang, h tinggi, warna, vm laju penuh (m/s), a percepatan, sudut setir terbesar, berat (ton), jok = letak pengendara motor
export const RAGAM = [
  R('v_mpv', 'Mobil keluarga', 0, .150, .92, 2.25, 1.76, UMUM, 47, 4.6, .60, 1.3),
  R('v_hatch', 'Mobil kecil', 0, .090, .86, 1.95, 1.56, [...UMUM, [.72, .42, .04], [.12, .36, .40]], 48, 5.0, .64, 1.0),
  R('v_suv', 'SUV', 0, .070, .98, 2.40, 1.90, UMUM, 52, 5.6, .58, 1.9),
  R('v_angkot', 'Angkot', 0, .035, .84, 2.10, 2.03, [[.05, .30, .52], [.05, .30, .52], [.50, .05, .04], [.06, .30, .10]], 36, 3.4, .64, 1.2),
  R('v_pikap', 'Pikap', 0, .030, .90, 2.52, 1.79, [[.75, .75, .75], [.03, .03, .035], [.35, .36, .38], [.05, .12, .3]], 42, 4.0, .60, 1.5),
  R('v_sedan', 'Sedan', 1, .060, .92, 2.40, 1.52, UMUM, 58, 6.2, .58, 1.4),
  R('v_taksi', 'Taksi', 1, .035, .92, 2.40, 1.58, [[.72, .52, .05], [.72, .52, .05], [.70, .72, .74], [.06, .28, .22]], 52, 5.2, .60, 1.4),
  R('v_sport', 'Mobil sport', 1, .020, .97, 2.30, 1.24, [[.50, .02, .02], [.75, .52, .03], [.70, .20, .02], [.03, .10, .42], [.02, .02, .025], [.78, .78, .78]], 88, 12, .56, 1.3),
  R('v_truk', 'Truk boks', 2, .035, 1.15, 3.55, 3.02, TRUK, 31, 2.4, .62, 6),
  R('v_bak', 'Truk bak', 2, .030, 1.14, 3.55, 2.50, TRUK, 32, 2.5, .62, 6),
  R('v_bus', 'Bus', 3, .045, 1.25, 5.90, 3.26, [[.05, .2, .5], [.6, .1, .06], [.75, .75, .72]], 33, 2.3, .66, 11),
  R('v_bajaj', 'Bajaj', 4, .060, .65, 1.35, 1.80, [[.03, .16, .5]], 20, 2.6, .70, .5),
  R('v_motor', 'Motor bebek', 5, .090, .36, .95, 1.60, MTR, 33, 6.0, .66, .11, [0, 0]),
  R('v_matic', 'Motor matic', 5, .160, .36, .95, 1.60, [...MTR, [.55, .16, .30], [.35, .42, .30]], 34, 6.4, .68, .12, [0, 0]),
  R('v_msport', 'Motor sport', 5, .050, .36, 1.00, 1.50, [[.50, .03, .02], [.03, .03, .035], [.03, .12, .50], [.06, .35, .08]], 72, 13, .50, .18, [0, .16]),
  R('v_trail', 'Motor trail', 5, .040, .40, 1.05, 1.70, [[.75, .75, .76], [.10, .42, .06], [.72, .24, .02], [.04, .12, .42]], 40, 8.4, .66, .13, [.045, 0]),
];
/** pilih acak menurut peluang; sempit = jalan kecil, tanpa truk dan bus */
export function acak(sempit) { let r = Math.random(), g = 0; while (g < RAGAM.length - 1 && (r -= RAGAM[g].f) > 0) g++; return sempit && (RAGAM[g].k === 2 || RAGAM[g].k === 3) ? 0 : g; }
