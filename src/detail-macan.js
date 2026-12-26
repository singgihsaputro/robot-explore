// Tambahan per-bagian mengikuti IK, warna hangar dan animasi urai yang sudah ada.
// Gabung sebelum upload ke GPU, sehingga jumlah draw call dan bone tidak berubah.
import * as THREE from 'three';
import { Bag, face } from './rakit.js';

const cat = { dark: 6, bolt: 4, rod: 4, frame: 2, edge: 3 };
const X = [1, 0, 0];
function gabung(g, b) {
  const { position, normal, aD } = g.attributes;
  const n = position.count, m = b.p.length / 3;
  const p = new Float32Array((n + m) * 3), nr = new Int8Array((n + m) * 4), data = new Uint8Array(nr.length);
  p.set(position.array); p.set(b.p, n * 3);
  nr.set(normal.array); data.set(aD.array);
  for (let i = 0; i < m; i++) {
    const j = (i + n) * 4;
    for (let k = 0; k < 3; k++) nr[j + k] = Math.round(127 * b.n[i * 3 + k]);
    data[j] = b.m[i * 2]; data[j + 1] = 234; data[j + 3] = 102;
  }
  const ind = new (n + m > 65535 ? Uint32Array : Uint16Array)(g.index.count + m);
  ind.set(g.index.array);
  for (let i = 0; i < m; i++) ind[g.index.count + i] = n + i;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true));
  g.setAttribute('aD', new THREE.BufferAttribute(data, 4));
  g.setIndex(new THREE.BufferAttribute(ind, 1));
  g.computeBoundingSphere();
}

export function detailMacan(geo) {
  // Rotor bahu dan paha. Cincin terputus membingkai inti asli.
  for (const [nama, x, y, z] of [['t_fu', 1.60, .1, -.05], ['t_hu', 1.62, .15, .1]]) {
    const b = new Bag(undefined, 1, cat);
    b.prof(2, [x - .095, y, z], X, [[0, .59], [.11, .57], [.15, .52], [.15, .41], [.09, .40]], 32);
    b.ring(4, [x + .037, y, z], X, .538, .026, 32, 5);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      b.bolt([x + .049, y + .47 * Math.cos(a), z + .47 * Math.sin(a)], X, .035);
      if (i % 2) continue;
      const g = new THREE.TorusGeometry(.575, .029, 5, 9, 1.03);
      g.rotateY(Math.PI / 2).rotateX(a + .25).translate(x + .019, y, z);
      b.add(g, 5);
    }
    gabung(geo[nama], b);
  }

  // Unit optik pipi, bilah pelindung yang menyapu ke belakang, saluran pendingin.
  // Batang hidraulik, klem dan tutup engsel. Sumbu lokal mengikuti tiap ruas kaki.
  for (const [nama, y, z, lebar] of [
    ['t_fl', -3.75, 1, .78], ['t_hl', -2.3, -3.3, .74], ['t_hm', -2.05, .9, .63]
  ]) {
    const b = new Bag(undefined, 1, cat);
    const panjang = Math.hypot(y, z);
    const titik = (t, d) => [lebar, y*t - z*d/panjang, z*t + y*d/panjang];
    b.prof(2, [lebar-.08, 0, 0], X, [[0,.55],[.16,.54],[.21,.47],[.21,.29],[.13,.26]], 24);
    b.cyl(4, [lebar,0,0], [lebar+.18,0,0], .26, .25, 16);
    b.ring(3, [lebar+.22, 0, 0], X, .38, .03, 24, 5);
    for (const d of [-.26, .26]) {
      b.cyl(2, titik(.13,d), titik(.5,d), .115, .125, 10);
      b.cyl(4, titik(.48,d), titik(.83,d), .073, .073, 10);
      for (const t of [.19, .45, .77]) b.cyl(3, titik(t,d), titik(t+.035,d), .141, .141, 10);
    }
    for (const t of [.16, .8]) {
      b.cyl(1, titik(t,-.42), titik(t,.42), .155, .155, 10);
      b.bolt(titik(t,0).map((x,i)=>i ? x : x+.15), X, .065);
    }
    gabung(geo[nama], b);
  }

  for (const nama of ['t_head_maung', 't_head_barong']) {
    const b = new Bag(undefined, 1, cat);
    for (const s of [-1, 1]) {
      const n = [s, 0, 0], pos = [1.39 * s, -.17, .45];
      b.prof(2, pos, n, [[0, .47], [.13, .46], [.20, .39], [.20, .26], [.15, .25], [.15, 0]], 24);
      b.ring(3, [1.58 * s, -.17, .45], n, .35, .042, 24, 6);
      b.prof(4, pos, n, [[.15, .215], [.22, .19], [.22, .13]], 16);
      b.ball(5, [1.57 * s, -.17, .45], .135, 12);
      for (let j = 0; j < 3; j++) {
        const y = .34 - j * .45;
        const back = 1.55 - j * .14;
        const points = [[.5, .15], [.09, .29], [-back, .42 - .47 * j], [-.92, -.13 - .26 * j], [-.21, -.19]];
        b.panel(j === 1 ? 1 : 0, points.map(([z, h]) => [-s * z, h]), .11,
          face([s * (1.38 - j * .047), y, -.33], [s, -.13, -.15]), { edge: j === 1 ? 4 : 3, br: .038 });
      }
      b.hose(2, [[1.31 * s, -.55, .88], [1.23 * s, -.91, .15], [.84 * s, -.94, -.78]], .085, 10, 6);
      b.hose(3, [[1.07 * s, .61, 2.81], [1.29 * s, .88, 1.59], [1.20 * s, .84, .97]], .046, 10, 5);
    }
    gabung(geo[nama], b);
  }

  const b = new Bag(undefined, 1, cat);
  for (const s of [-1, 1]) {
    // Selubung knalpot berlapis, terlihat dari kamera pengejar.
    const origin = [.95 * s, 1.35, -2.4], axis = [.12 * s, .16, -1];
    b.prof(2, origin, axis, [[.39, .55], [.76, .61], [.86, .60], [.94, .53], [.94, .49]], 24);
    const v = new THREE.Vector3(...axis).normalize();
    for (const [l, r, k] of [[.52, .58, 4], [.72, .608, 3], [.84, .591, 5]]) {
      b.ring(k, new THREE.Vector3(...origin).addScaledVector(v, l), axis, r, .032, 24, 5);
    }
  }
  gabung(geo.t_pelvis, b);
}
