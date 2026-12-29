// Bentuk senjata warga: senapan, senapan laser, basoka, pedang, roket, dan granat. Rancangan sendiri, tanpa merek.
// Ruang alat: +z arah laras atau bilah, +y atas, +x kiri pemegang; titik nol = tengah kepalan tangan kanan. Satuan meter.
import * as THREE from 'three';
import { std } from './shared.js';
import { Bag } from './rakit.js';
import { kotak } from './ubah.js';
const V3 = THREE.Vector3, V2 = THREE.Vector2, M4 = THREE.Matrix4, PI = Math.PI;
/** kode bahan. Angka kedua tiap titik: 0 bersudut (tepinya aus), 1 bulat dan memanas saat dipakai, 2 bulat */
export const POLIMER = 0, BAJA = 1, TERANG = 2, ZAITUN = 3, PASIR = 4, KARET = 5, NYALA = 6, LENSA = 7, KUNINGAN = 8, LILIT = 9, KERAMIK = 10, BILAH = 11, TEMBAGA = 12, KUNING = 13, ORANYE = 14, LUBANG = 15;
const PUTAR = new M4().set(0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
/** siluet samping P = [[z, y], ...] setebal w di x, bertepi miring b */
export function sisi(B, m, P, w, b = .004, x = 0, lubang) {
  const S = new THREE.Shape(P.map((q) => new V2(...q))); for (const L of lubang || []) S.holes.push(new THREE.Path(L.map((q) => new V2(...q))));
  const g = new THREE.ExtrudeGeometry(S, { depth: Math.max(.0005, w - b * 2), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, steps: 1, curveSegments: 6 });
  return B.add(g, m, new M4().makeTranslation(x + w / 2 - b, 0, 0).multiply(PUTAR));
}
export const balok = (B, m, c, s, ex = 0) => B.add(new THREE.BoxGeometry(...s), m, new M4().makeTranslation(...c), ex);
/** kepala baut kecil menghadap d */
const baut = (B, c, d, r) => B.prof(TERANG, c, d, [[-.001, r * 1.25], [r * .15, r * 1.2], [r * .16, r], [r * .5, r * .88], [r * .5, 0]], 6, 1, 0);
export const tabung = (B, m, z0, z1, y, r, r1 = r, n = 18, ex = 2, x = 0) => B.cyl(m, [x, y, z0], [x, y, z1], r, r1, n, .002, 1, ex);
/** rel bergigi untuk pembidik */
function rel(B, z0, z1, y, x = 0) { balok(B, BAJA, [x, y, (z0 + z1) / 2], [.013, .006, z1 - z0]); for (let z = z0 + .005; z < z1; z += .0105) balok(B, BAJA, [x, y + .0052, z], [.021, .005, .0056]); }
/** pegangan pistol, picu, dan pelindungnya */
export function gagang(B, m) {
  sisi(B, m, [[.024, -.004], [-.030, -.004], [-.044, -.052], [-.062, -.108], [-.055, -.121], [-.020, -.118], [-.010, -.070], [.004, -.040]], .031, .009);
  for (const s of [1, -1]) sisi(B, KARET, [[.004, -.022], [-.030, -.022], [-.052, -.104], [-.024, -.106], [-.012, -.060]], .004, .0015, s * .0158);
  B.hose(BAJA, [[0, -.008, .082], [0, -.036, .080], [0, -.049, .060], [0, -.050, .030], [0, -.046, .008]], .0032, 18, 6); B.hose(TERANG, [[0, -.006, .040], [0, -.020, .043], [0, -.034, .038]], .0032, 8, 6);
}
export function pembidik(B, y, z) {
  B.prof(BAJA, [0, y, z], [0, 0, 1], [[0, .015], [0, .020], [.028, .021], [.031, .0155], [.088, .0155], [.094, .023], [.138, .024], [.138, .019], [.122, .018]], 22, 1, 2);
  B.prof(LENSA, [0, y, z + .124], [0, 0, 1], [[0, .0185], [.003, .012], [.0045, 0]], 22, 1, 2); B.prof(LENSA, [0, y, z + .004], [0, 0, -1], [[0, .0145], [.001, .009], [.002, 0]], 18, 1, 2);
  B.cyl(BAJA, [0, y + .012, z + .060], [0, y + .031, z + .060], .0095, .0095, 12, .002, 1, 2); B.cyl(BAJA, [-.012, y, z + .060], [-.031, y, z + .060], .0095, .0095, 12, .002, 1, 2);
  for (const q of [.040, .080]) { balok(B, BAJA, [0, y - .020, z + q], [.018, .016, .012]); B.ring(BAJA, [0, y, z + q], [0, 0, 1], .0172, .0034, 18, 6, 2); }
}
function senapan(B) {
  sisi(B, PASIR, [[-.300, .116], [-.300, -.040], [-.285, -.052], [-.215, -.050], [-.206, -.030], [-.122, -.030], [-.110, -.010], [.016, -.008], [.036, .004], [.258, .014], [.290, .032], [.290, .076], [.262, .090], [.120, .094], [.062, .108], [-.060, .114]], .046, .006);
  sisi(B, KARET, [[-.320, .108], [-.320, -.036], [-.296, -.054], [-.296, .118]], .041, .006); for (let i = 0; i < 6; i++) balok(B, LUBANG, [0, -.024 + i * .024, -.3203], [.034, .004, .0016]);
  sisi(B, BAJA, [[-.205, .110], [.095, .106], [.095, .124], [-.190, .124]], .029, .003); rel(B, -.125, .240, .1255); gagang(B, PASIR);
  // magasin melengkung di belakang pegangan
  sisi(B, BAJA, [[-.199, -.026], [-.137, -.026], [-.131, -.078], [-.118, -.128], [-.103, -.166], [-.157, -.184], [-.176, -.140], [-.190, -.085]], .024, .003); for (const s of [1, -1]) for (const [a, b] of [[-.183, -.166], [-.165, -.146]]) B.hose(BAJA, [[s * .0122, -.040, a], [s * .0122, -.090, a + .009], [s * .0122, -.140, b + .008], [s * .0122, -.160, b + .016]], .0021, 10, 5);
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) { balok(B, LUBANG, [s * .0231, .052, .082 + i * .031], [.0012, .020, .017]); balok(B, BAJA, [s * .0208, .052, .082 + i * .031], [.0016, .014, .012]); }
    sisi(B, PASIR, [[-.285, .092], [-.285, .012], [-.225, .004], [-.205, .040], [-.205, .092]], .004, .0016, s * .0245); baut(B, [s * .0225, .076, -.150], [s, 0, 0], .0045); baut(B, [s * .0225, .018, -.040], [s, 0, 0], .0045); baut(B, [s * .0225, .072, .262], [s, 0, 0], .004);
    B.cyl(BAJA, [s * .0215, .014, .004], [s * .0262, .014, .004], .0085, .0080, 14, .0012, 1, 2); balok(B, ORANYE, [s * .0266, .0185, .004], [.0016, .008, .0030]); balok(B, KERAMIK, [s * .0233, .086, .020], [.0008, .0045, .050]);
  }
  balok(B, LUBANG, [-.0232, .076, -.088], [.0014, .024, .062]); balok(B, TERANG, [-.0235, .076, -.094], [.0016, .017, .044]); B.cyl(BAJA, [.016, .100, .050], [.040, .100, .050], .0055, .0065, 10, .0015, 1, 2);
  // laras dan peredam kilat
  tabung(B, BAJA, .285, .310, .055, .0165, .0150, 18, 1); tabung(B, BAJA, .305, .430, .055, .0088, .0084, 16, 1); B.prof(BAJA, [0, .055, .418], [0, 0, 1], [[0, .0085], [0, .0135], [.004, .0145], [.052, .0145], [.057, .0125], [.057, .0055], [.030, .0050]], 18, 1, 1); for (let i = 0; i < 4; i++) for (let a = 0; a < 6; a++) balok(B, LUBANG, [Math.cos(a * PI / 3) * .0141, .055 + Math.sin(a * PI / 3) * .0141, .430 + i * .010], [.0030, .0030, .0044]);
  sisi(B, BAJA, [[.272, .088], [.284, .088], [.281, .128], [.276, .128]], .006, .001); pembidik(B, .166, -.062);
  sisi(B, KARET, [[.176, .016], [.240, .020], [.232, -.012], [.226, -.058], [.196, -.060], [.186, -.020]], .027, .008); B.ring(BAJA, [0, -.056, -.262], [1, 0, 0], .010, .0022, 14, 6, 2); B.ring(BAJA, [0, .010, .264], [1, 0, 0], .009, .0022, 14, 6, 2);
}
function laser(B) {
  sisi(B, POLIMER, [[-.150, .098], [-.158, .030], [-.120, .002], [.020, -.006], [.080, -.004], [.112, .014], [.330, .022], [.352, .040], [.352, .086], [.320, .098], [.180, .104], [.020, .106]], .038, .006); gagang(B, POLIMER);
  for (const s of [1, -1]) {
    sisi(B, KERAMIK, [[-.150, .094], [-.152, .046], [-.110, .020], [.010, .012], [.058, .030], [.092, .060], [.092, .096]], .008, .0035, s * .0205); sisi(B, KERAMIK, [[.104, .094], [.104, .060], [.078, .034], [.120, .028], [.320, .034], [.338, .048], [.338, .078], [.312, .092]], .008, .0035, s * .0205);
    sisi(B, ORANYE, [[.128, .086], [.133, .080], [.300, .078], [.310, .084]], .0012, .0004, s * .0251); for (let i = 0; i < 5; i++) sisi(B, LUBANG, [[.150 + i * .024, .066], [.160 + i * .024, .066], [.152 + i * .024, .044], [.142 + i * .024, .044]], .0012, .0004, s * .0249);
    balok(B, NYALA, [s * .0252, .036, -.045], [.0014, .0045, .058]); balok(B, NYALA, [s * .0252, .028, -.058], [.0014, .0030, .032]); baut(B, [s * .0245, .080, -.128], [s, 0, 0], .0042); baut(B, [s * .0245, .080, .072], [s, 0, 0], .0042); baut(B, [s * .0245, .042, .312], [s, 0, 0], .0038);
  }
  // popor rangka terbuka
  sisi(B, KERAMIK, [[-.146, .096], [-.300, .092], [-.326, .080], [-.332, -.040], [-.316, -.056], [-.286, -.050], [-.146, .024]], .026, .005, 0, [[[-.166, .078], [-.166, .040], [-.292, -.026], [-.306, -.020], [-.302, .066], [-.290, .076]]]); sisi(B, KARET, [[-.348, .082], [-.350, -.040], [-.328, -.056], [-.324, .086]], .033, .006); balok(B, KARET, [0, .0965, -.225], [.024, .010, .110]);
  // sel daya di punggung: tabung kaca berisi cahaya di antara dua rel
  tabung(B, NYALA, -.060, .148, .1240, .0088, .0088, 14); for (let i = 0; i < 7; i++) B.ring(TERANG, [0, .124, -.052 + i * .0325], [0, 0, 1], .0122, .0026, 18, 6, 2); for (const z of [-.070, .152]) B.prof(BAJA, [0, .124, z - .006], [0, 0, 1], [[0, .008], [.002, .0148], [.012, .0148], [.014, .008]], 16, 1, 2); for (const s of [1, -1]) sisi(B, POLIMER, [[-.080, .104], [.160, .104], [.152, .122], [-.072, .122]], .005, .0015, s * .0170);
  // laras berkumparan dan pemancar
  tabung(B, BAJA, .346, .500, .062, .0118, .0118, 16, 1); for (let i = 0; i < 6; i++) B.ring(TEMBAGA, [0, .062, .372 + i * .0205], [0, 0, 1], .0182, .0046, 20, 8, 1); for (const a of [.5, 2.6, 4.7]) { const c = Math.cos(a) * .0238, d = Math.sin(a) * .0238; B.cyl(POLIMER, [c, .062 + d, .346], [c, .062 + d, .506], .0040, .0040, 8, .001, 1, 2); }
  B.prof(KERAMIK, [0, .062, .496], [0, 0, 1], [[0, .012], [.004, .0265], [.046, .0275], [.062, .0215], [.062, .0170], [.040, .0145]], 24, 1, 2); B.prof(NYALA, [0, .062, .540], [0, 0, 1], [[0, .0150], [.004, .0095], [.006, 0]], 18, 1, 2); for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + PI / 2, c = Math.cos(a), d = Math.sin(a); B.hose(TERANG, [[c * .0255, .062 + d * .0255, .528], [c * .0275, .062 + d * .0275, .566], [c * .0165, .062 + d * .0165, .592]], .0036, 10, 6); }
  // pembidik kaca datar
  sisi(B, POLIMER, [[.020, .134], [.088, .134], [.082, .150], [.030, .150]], .034, .003); sisi(B, LENSA, [[.072, .150], [.076, .150], [.079, .192], [.075, .192]], .032, .0008); for (const s of [1, -1]) sisi(B, BAJA, [[.030, .148], [.084, .148], [.084, .196], [.072, .196]], .0035, .001, s * .0175); balok(B, BAJA, [0, .1965, .0778], [.0385, .0040, .013]);
  sisi(B, KARET, [[.186, .024], [.250, .028], [.240, -.016], [.232, -.056], [.204, -.058], [.196, -.018]], .026, .008);
}
function basoka(B) {
  const y = .125; gagang(B, ZAITUN);
  B.prof(ZAITUN, [0, y, -.500], [0, 0, 1], [[0, .050], [0, .0545], [.980, .0545], [.980, .048]], 30, 1, 2); B.prof(LUBANG, [0, y, .505], [0, 0, 1], [[0, 0], [.001, .049]], 24, 1, 2);
  B.prof(ZAITUN, [0, y, .400], [0, 0, 1], [[0, .055], [.014, .064], [.100, .067], [.166, .072], [.176, .070], [.176, .059], [.110, .050]], 30, 1, 2); B.ring(BAJA, [0, y, .574], [0, 0, 1], .0655, .0058, 30, 8, 2);
  // corong buang di belakang
  B.prof(BAJA, [0, y, -.490], [0, 0, -1], [[0, .055], [.006, .061], [.040, .061], [.048, .052], [.095, .057], [.190, .092], [.196, .090], [.190, .084], [.100, .045], [.060, .036], [.058, 0]], 28, 1, 1);
  // pelindung panas berlubang, cincin, dan garis petunjuk
  B.prof(BAJA, [0, y, .060], [0, 0, 1], [[0, .055], [.003, .0605], [.300, .0605], [.303, .055]], 30, 1, 2); for (let i = 0; i < 9; i++) for (let a = 0; a < 10; a++) { const t = (a + (i % 2) * .5) / 10 * 2 * PI; if (Math.sin(t) < -.6) continue; const q = new M4().makeRotationZ(t).setPosition(Math.cos(t) * .0604, y + Math.sin(t) * .0604, .080 + i * .032); B.add(new THREE.CylinderGeometry(.0072, .0072, .0014, 10).rotateZ(PI / 2), LUBANG, q, 2); }
  for (const z of [-.420, -.150, .040]) B.prof(BAJA, [0, y, z], [0, 0, 1], [[0, .0545], [.002, .0585], [.020, .0585], [.022, .0545]], 28, 1, 2); for (const [z, m] of [[-.385, KUNING], [-.368, KUNING]]) B.prof(m, [0, y, z], [0, 0, 1], [[0, .0543], [.0003, .0549], [.0097, .0549], [.010, .0543]], 30, 1, 2);
  // sandaran bahu, pipi, gagang depan
  sisi(B, KARET, [[-.330, .082], [-.110, .082], [-.110, .066], [-.150, .058], [-.200, .056], [-.250, .060], [-.300, .070], [-.330, .070]], .078, .008); sisi(B, POLIMER, [[-.035, .078], [.240, .078], [.240, .058], [.200, -.004], [.090, -.004], [-.030, -.002]], .036, .006, 0, [[[.052, .054], [.180, .054], [.168, .016], [.072, .016]]]);
  sisi(B, KARET, [[.166, .010], [.224, .014], [.216, -.030], [.208, -.082], [.176, -.086], [.172, -.030]], .029, .008);
  // pembidik kotak di sisi kiri dekat mata
  sisi(B, POLIMER, [[-.030, .186], [.110, .186], [.130, .200], [.130, .262], [.104, .272], [-.030, .268]], .052, .007, .066); balok(B, BAJA, [.045, .176, .040], [.020, .028, .060]); B.prof(KARET, [.066, .228, -.026], [0, 0, -1], [[0, .020], [.010, .019], [.030, .024], [.032, .020], [.012, .014]], 18, 1, 2); B.prof(LENSA, [.066, .228, -.030], [0, 0, -1], [[0, .014], [.001, 0]], 14, 1, 2); B.prof(LENSA, [.066, .230, .1305], [0, 0, 1], [[0, .021], [.0015, .012], [.002, 0]], 18, 1, 2); B.ring(BAJA, [.066, .230, .131], [0, 0, 1], .0222, .0032, 20, 6, 2); B.cyl(ORANYE, [.066, .270, .060], [.066, .280, .060], .010, .009, 12, .002, 1, 2);
  for (const s of [1, -1]) { baut(B, [s * .0175, .045, .020], [s, 0, 0], .005); baut(B, [s * .0175, .045, .214], [s, 0, 0], .005); } B.ring(BAJA, [0, .062, .300], [1, 0, 0], .012, .0026, 14, 6, 2); B.ring(BAJA, [0, .060, -.365], [1, 0, 0], .012, .0026, 14, 6, 2); B.hose(KARET, [[0, .050, .300], [.020, -.050, .180], [.030, -.110, -.020], [.020, -.060, -.240], [0, .050, -.365]], .0048, 26, 6);
}
function pedang(B) {
  // bilah melengkung bermata satu; punggung di +y, mata di -y
  const N = 34, L = .745, z0 = .066, lebar = (t) => t > .88 ? .0345 * Math.sqrt(Math.max(0, 1 - ((t - .88) / .12) ** 2.2)) + .0004 : .042 - .0085 * t, tb = (t) => .0036 * (1 - .45 * t) * (t > .9 ? Math.max(.12, 1 - (t - .9) / .1 * .85) : 1), S = [];
  for (let i = 0; i <= N; i++) { const t = i / N, w = lebar(t), h = tb(t), y = .052 * t * t - .004 * t + (t > .88 ? (.0345 - w) * .32 : 0), z = z0 + t * L; S.push([[h * .72, y + w * .5], [h, y + w * .36], [h, y - w * .02], [0, y - w * .5], [-h, y - w * .02], [-h, y + w * .36], [-h * .72, y + w * .5]].map(([a, b]) => new V3(a, b, z))); }
  const p = [[], []], n = [[], []], a = new V3(), b = new V3(), c = new V3(); for (let i = 0; i < N; i++) for (let j = 0; j < 7; j++) { const k = (j + 1) % 7, q = [S[i][j], S[i][k], S[i + 1][k], S[i + 1][j]], g = j === 2 || j === 3 ? 1 : 0; a.subVectors(q[1], q[0]); b.subVectors(q[2], q[0]); c.crossVectors(a, b).normalize(); const m = q[0].clone().add(q[2]).multiplyScalar(.5), balik = c.x * m.x + c.y * (m.y - (S[i][0].y + S[i][3].y) / 2) < 0, T = balik ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; if (balik) c.negate(); for (const e of T) { p[g].push(...q[e].toArray()); n[g].push(c.x, c.y, c.z); } }
  for (const g of [0, 1]) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p[g], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n[g], 3)); B.add(q, g ? TERANG : BILAH, null, 2); }
  // ganja, pelindung tangan berbentuk awan, gagang berlilit, dan ujung gagang
  sisi(B, KUNINGAN, [[.058, .028], [.074, .024], [.082, .012], [.074, -.022], [.058, -.026]], .012, .003); const s = new THREE.Shape(); for (let i = 0; i <= 64; i++) { const t = i / 64 * 2 * PI, r = 1 + .16 * Math.abs(Math.cos(t * 2)) ** .6 - .06, x = Math.cos(t) * .027 * r, y = Math.sin(t) * .040 * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } const g = new THREE.ExtrudeGeometry(s, { depth: .0035, bevelEnabled: true, bevelThickness: .0016, bevelSize: .0018, bevelSegments: 2, steps: 1 }); B.add(g, KUNINGAN, new M4().makeTranslation(0, .001, .0525), 2);
  B.prof(LILIT, [0, 0, .048], [0, 0, -1], [[0, .0150], [.020, .0165], [.060, .0148], [.110, .0150], [.165, .0172], [.192, .0165]], 18, .74, 2); for (const z of [.050, -.138]) B.prof(KUNINGAN, [0, 0, z], [0, 0, -1], [[0, .0145], [.001, .0180], [.012, .0184], [.014, .0150]], 18, .78, 2);
  B.prof(KUNINGAN, [0, 0, -.148], [0, 0, -1], [[0, .0160], [.006, .0205], [.016, .0225], [.026, .0170], [.031, .0080], [.036, .0085], [.041, .0055], [.043, 0]], 16, .82, 2);
}
function roket(B) {
  B.prof(ZAITUN, [0, 0, -.14], [0, 0, 1], [[0, .020], [.004, .026], [.200, .026], [.212, .043], [.270, .046], [.330, .040], [.380, .026], [.412, .010], [.418, .006]], 20, 1, 2); B.prof(KUNING, [0, 0, .118], [0, 0, 1], [[0, .0455], [.0006, .0468], [.016, .0466], [.017, .0450]], 20, 1, 2); B.prof(TERANG, [0, 0, .272], [0, 0, 1], [[0, .0085], [.014, .0060], [.018, 0]], 12, 1, 2); B.prof(BAJA, [0, 0, -.14], [0, 0, -1], [[0, .020], [.022, .016], [.040, .021], [.040, .015], [.020, .008], [.020, 0]], 16, 1, 1);
  for (let i = 0; i < 4; i++) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-.150, .020], [-.060, .020], [-.105, .072], [-.158, .078]].map((q) => new V2(...q))), { depth: .003, bevelEnabled: false }); B.add(g, BAJA, new M4().makeRotationZ(i * PI / 2 + PI / 4).multiply(new M4().makeTranslation(.0015, 0, 0)).multiply(PUTAR), 0); }
}
function granat(B) { B.prof(ZAITUN, [0, -.045, 0], [0, 1, 0], [[0, .020], [.004, .027], [.066, .027], [.074, .019], [.080, .013]], 16, 1, 2); for (const y of [-.030, -.012, .006]) B.ring(BAJA, [0, y, 0], [0, 1, 0], .0266, .0020, 18, 5, 2); B.cyl(BAJA, [0, .034, 0], [0, .052, 0], .012, .010, 12, .002, 1, 2); B.hose(TERANG, [[.004, .050, 0], [.024, .048, 0], [.032, .020, 0], [.030, -.014, 0]], .0034, 12, 6); B.ring(TERANG, [-.018, .046, 0], [0, 0, 1], .0095, .0016, 14, 5, 2); }
const selongsong = (B) => B.prof(KUNINGAN, [0, 0, -.018], [0, 0, 1], [[0, 0], [0, .0050], [.0015, .0050], [.0030, .0042], [.0045, .0050], [.026, .0050], [.030, .0034], [.036, .0034], [.036, .0026], [.030, 0]], 9, 1, 2);

/** bahan semua alat; u.uPanas 0..1 memijarkan laras, u.uNyala warna sel daya */
export function bahanAlat() {
  const u = { uPanas: { value: 0 }, uNyala: { value: new THREE.Color(.10, 1.5, 2.1) } };
  const m = std({}, { key: 'alat', vp: 'attribute vec2 aM;flat varying vec2 vB;varying vec3 vL,vN0;', vt: 'vB=aM;vL=position;vN0=normal;', fp: 'flat varying vec2 vB;varying vec3 vL,vN0;uniform float uPanas;uniform vec3 uNyala;float aR,aMt,aH;vec3 aE;vec3 tonjolA(vec3 N,vec3 V,float h){vec3 a=dFdx(-V),b=dFdy(-V),r=cross(b,N),t=cross(N,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*t);return normalize(abs(d)*N-g);}',
    fc: `{float k=vB.x;vec3 an=abs(vN0);vec2 q=an.x>an.y&&an.x>an.z?vL.zy:an.y>an.z?vL.zx:vL.xy;float n=texture2D(uNoise,q*2.3).r,n2=texture2D(uNoise,q*9.7+.3).g,n3=texture2D(uNoise,q*37.).r,go=texture2D(uNoise,vec2(q.x*3.1,q.y*41.)).b,dk=1.-smoothstep(.0008,.0040,fwidth(vL.z)+fwidth(vL.y));
      float tp=max(an.x,max(an.y,an.z)),tepi=vB.y<.5?smoothstep(.94,.86,tp)*(.35+.65*n2):0.;vec3 c;aR=.5;aMt=0.;aE=vec3(0.);aH=0.;
      if(k<.5){c=vec3(.034,.036,.038)*(.85+.3*n);aR=.70-.12*tepi;c=mix(c,vec3(.085,.088,.090),tepi*.55);aH=n3*.00016*dk;}
      else if(k<1.5){c=vec3(.060,.063,.072)*(.8+.4*n);aMt=.86;aR=.34+.18*(n2-.5)+.10*go;float w=clamp(tepi+smoothstep(.74,.86,n2)*.35,0.,1.);c=mix(c,vec3(.36,.36,.37),w*.7);aR=mix(aR,.30,w);}
      else if(k<2.5){c=vec3(.50,.51,.53)*(.82+.25*go);aMt=1.;aR=.22+.18*go;}
      else if(k<3.5){float w=clamp(smoothstep(.66,.76,n2*.6+go*.4)+tepi*.9,0.,1.);c=vec3(.098,.108,.056)*(.80+.35*n);c=mix(c,vec3(.16,.155,.145),w*.62);aMt=w*.7;aR=mix(.62,.38,w);aH=n3*.00010*dk;}
      else if(k<4.5){c=vec3(.232,.186,.124)*(.84+.28*n);c=mix(c,vec3(.36,.31,.23),tepi*.5);c=mix(c,vec3(.10,.085,.062),smoothstep(.66,.80,n2)*.35);aR=.66-.08*tepi;aH=n3*.00016*dk;}
      else if(k<5.5){c=vec3(.020,.020,.021)*(.8+.4*n);aR=.92;aH=sin(vL.y*1500.)*.00028*dk;}
      else if(k<6.5){c=vec3(.02);float al=.75+.35*sin(vL.z*70.-uTime*9.)+.25*sin(vL.z*31.+uTime*6.);aE=uNyala*(1.15+al*.8)*(1.+uPanas*1.2);aR=.2;}
      else if(k<7.5){c=mix(vec3(.010,.012,.030),vec3(.05,.015,.05),n);aR=.04;aMt=.35;}
      else if(k<8.5){c=vec3(.60,.41,.16)*(.72+.45*n);c=mix(c,vec3(.10,.06,.025),smoothstep(.55,.35,n2)*.55);aMt=1.;aR=.26+.22*n2;}
      else if(k<9.5){float a=atan(vL.y,vL.x*1.35)*5.,z=vL.z*150.;float r=abs(sin(a+z)),s=abs(sin(a-z));float t=max(r,s),g=smoothstep(.96,.80,t);c=mix(vec3(.11,.020,.016),vec3(.030,.008,.007),g*.8)*(.75+.5*n);aH=(t-g*.6)*.0007*dk;aR=.62;}
      else if(k<10.5){c=vec3(.60,.605,.59)*(.93+.10*n);c=mix(c,vec3(.33,.32,.30),smoothstep(.72,.84,n2)*.35+tepi*.25);aR=.33;}
      else if(k<11.5){float f=texture2D(uNoise,vec2(vL.z*1.6,vL.y*7.)).r*2.4+texture2D(uNoise,vec2(vL.z*5.,vL.y*19.)).g*.8,w=smoothstep(-.25,.35,sin(f*15.+vL.y*260.));c=mix(vec3(.17,.17,.18),vec3(.50,.50,.52),w);aMt=1.;aR=mix(.42,.24,w);aH=w*.00008*dk;}
      else if(k<12.5){c=vec3(.62,.27,.15)*(.75+.4*n);aMt=1.;aR=.28+.2*n2;}
      else if(k<13.5){c=vec3(.62,.41,.045)*(.75+.3*n);c=mix(c,vec3(.10,.11,.06),smoothstep(.62,.74,n2)*.8);aR=.6;}
      else if(k<14.5){c=vec3(.74,.19,.035)*(.85+.2*n);aR=.45;}
      else{c=vec3(.004);aR=.9;}
      if(vB.y>.5&&vB.y<1.5)aE+=vec3(2.6,.42,.05)*uPanas*uPanas*(.5+.8*n)*step(k,5.);
      diffuseColor.rgb=c;}`, fr: 'metalnessFactor=aMt;roughnessFactor=clamp(aR,.05,1.);', fn: 'normal=tonjolA(normal,vViewPosition,aH);', fe: 'totalEmissiveRadiance+=aE;' }, u);
  m.u = u; return m;
}
const BENTUK = { senapan, laser, basoka, pedang, roket, granat, selongsong }, jala = {};
/** menambah bentuk dan ukuran alat dari modul lain (pusaka.js) */
export function daftarAlat(B, U) { Object.assign(BENTUK, B); Object.assign(UKUR, U); }
/** jala satu alat; dibuat sekali saat pertama dibutuhkan */
export function jalaAlat(k) { if (!jala[k]) { const B = new Bag([0, 0, 0], 1, { bolt: TERANG, edge: BAJA, dark: LUBANG }); BENTUK[k](B); jala[k] = B.geo(); } return jala[k]; }
/** titik penting di ruang alat: mulut laras, popor, pegangan tangan kiri, dan lubang buang selongsong */
export const UKUR = {
  senapan: { mulut: [0, .055, .480], popor: [0, .034, -.320], depan: [0, -.022, .210], buang: [-.030, .078, -.085] },
  laser: { mulut: [0, .062, .600], popor: [0, .020, -.350], depan: [0, -.020, .220] },
  basoka: { mulut: [0, .125, .590], belakang: [0, .125, -.700], popor: [0, .068, -.215], depan: [0, -.034, .194], isi: [0, .125, .330] },
  pedang: { pangkal: [0, 0, .080], ujung: [0, .048, .806] },
};
