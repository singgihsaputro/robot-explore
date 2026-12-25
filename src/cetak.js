// Perakit geometri kecil. Berkas ini, tubuh.js, dan wajah.js juga dimuat pekerja latar, jadi Three.js diimpor lewat jalur lengkap (tanpa peta impor).
import * as THREE from '../vendor/three.module.min.js';
const V3 = THREE.Vector3, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** perakit geometri kecil: tabung bercincin dan kerucut bebas arah */
export class Mold {
  constructor() { this.p = []; this.n = []; this.d = []; this.i = []; }
  tube(tag, rings, cx = 0, cz = 0, N = 7) {
    const o = this.p.length / 3; rings.forEach(([y, rx, rz, ox = 0, oz = 0], k) => { const a = rings[Math.max(0, k - 1)], b = rings[Math.min(rings.length - 1, k + 1)], sl = (a[1] - b[1]) / (Math.abs(b[0] - a[0]) || 1) * Math.sign(b[0] - a[0] || 1); for (let j = 0; j < N; j++) { const t = j / N * 6.2832, c = Math.cos(t), s = Math.sin(t), n = new V3(c, clamp(sl, -2, 2), s).normalize(); this.p.push(cx + ox + c * rx, y, cz + oz + s * rz); this.n.push(n.x, n.y, n.z); this.d.push(...tag); } });
    const up = rings[rings.length - 1][0] > rings[0][0]; for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < N; j++) { const a = o + k * N + j, b = o + k * N + (j + 1) % N, c = a + N, d = b + N; up ? this.i.push(a, c, b, b, c, d) : this.i.push(a, b, c, b, d, c); } return this;
  }
  cone(tag, a, b, r0, r1, N = 7, g = .5) {
    const A = new V3(...a), B = new V3(...b), z = B.clone().sub(A).normalize(), x = new V3(0, 1, 0).cross(z); if (x.lengthSq() < .01) x.set(1, 0, 0); x.normalize(); const y = z.clone().cross(x), o = this.p.length / 3, v = new V3();
    [[A, r0 * .55, -r0 * g], [A, r0, 0], [B, r1, 0], [B, r1 * .55, r1 * g]].forEach(([c, r, e], k) => { for (let j = 0; j < N; j++) { const t = j / N * 6.2832; v.set(0, 0, 0).addScaledVector(x, Math.cos(t)).addScaledVector(y, Math.sin(t)); const n = v.clone().addScaledVector(z, k === 0 ? -1.2 : k === 3 ? 1.2 : 0).normalize(); this.p.push(c.x + v.x * r + z.x * e, c.y + v.y * r + z.y * e, c.z + v.z * r + z.z * e); this.n.push(n.x, n.y, n.z); this.d.push(...tag); } });
    for (let k = 0; k < 3; k++) for (let j = 0; j < N; j++) { const q = o + k * N + j, w = o + k * N + (j + 1) % N; this.i.push(q, w, q + N, w, w + N, q + N); } for (let j = 1; j < N - 1; j++) { this.i.push(o, o + j + 1, o + j, o + 3 * N, o + 3 * N + j, o + 3 * N + j + 1); } return this;
  }
  box(tag, x, y, z, w, h, d, tw = 1, tz = 0) { const X = w / 2, Z = d / 2, H = h / 2, c = [[-X, -H, -Z], [X, -H, -Z], [X, -H, Z], [-X, -H, Z], [-X * tw, H, -Z + tz], [X * tw, H, -Z + tz], [X * tw, H, Z + tz], [-X * tw, H, Z + tz]].map((q) => [q[0] + x, q[1] + y, q[2] + z]); for (const f of [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [2, 6, 7, 3], [1, 5, 6, 2], [3, 7, 4, 0]]) { const [a, b, e] = f.map((k) => new V3(...c[k])), n = b.clone().sub(a).cross(e.clone().sub(a)).normalize(), o = this.p.length / 3; for (const k of f) { this.p.push(...c[k]); this.n.push(n.x, n.y, n.z); this.d.push(...tag); } this.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } return this; }
  geo(name, k, inst) { const g = inst ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute(name, new THREE.Float32BufferAttribute(this.d, k)); g.setIndex(this.i); return g; }
}
