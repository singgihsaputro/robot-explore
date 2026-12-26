// Cahaya lampu jalan, lobi, toko, dan teras yang jatuh di sekitarnya pada malam hari. Tiap sumber dilukis sebagai bercak lembut ke kanal keempat peta langit (U.uLangit),
// yang siang harinya berisi tanah yang tersorot matahari. Semua bahan membacanya lewat kotaMalam() di pantul.js, jadi aspal, dinding, orang, rumput, dan mobil ikut terang.
import * as THREE from 'three';
import { S } from './worker.js';

const MAKS = 6000, DEKAT = 330, GELAP = new Set([S.HOLY, S.DECK, S.DECKTOP, S.RAIL, S.CANOPY]);
/** sorot tiang tinggi di tempat luas yang tidak punya lampu jalan di data peta: [x, z, jari-jari, kuat] */
export const SOROT = [
  ...[...Array(10)].map((_, i) => [6 + Math.sin(i * .628) * 40, Math.cos(i * .628) * 40, 26, .30]), // Bundaran HI
];
/** malam dianggap mulai saat uNight melewati angka ini; sebelum itu kanal keempat masih milik matahari */
export const PETANG = .42;

export class Lampu {
  constructor(city) {
    this.city = city; this.n = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 4), 4); this.a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', this.a); g.instanceCount = 0;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uP: { value: new THREE.Vector4() } }, vertexShader: 'attribute vec4 iP;varying vec2 vU;varying float vK;uniform vec4 uP;void main(){vU=position.xy;vK=iP.w;gl_Position=vec4((iP.xy+position.xy*iP.z-uP.xy)*uP.z*2.,0.,1.);}',
      fragmentShader: 'varying vec2 vU;varying float vK;void main(){gl_FragColor=vec4(0.,0.,0.,vK*max(0.,exp(-dot(vU,vU)*3.4)-.0334));}', depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor }));
    this.m.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.m); this.c = new THREE.Camera();
  }
  /** kumpulkan sumber cahaya di sekitar pusat peta p = [x, z, 1/lebar] */
  kumpul(p) {
    const A = this.a.array, C = this.city, R = .5 / p.z + 20, ts = C.ts; let n = 0; const taruh = (x, z, r, k) => { if (n < MAKS && Math.abs(x - p.x) < R && Math.abs(z - p.y) < R) { A[n * 4] = x; A[n * 4 + 1] = z; A[n * 4 + 2] = r; A[n++ * 4 + 3] = k; } };
    for (const T of C.tiles.values()) if (T?.r?.L && Math.abs(T.x + ts / 2 - p.x) < R + ts / 2 && Math.abs(T.z + ts / 2 - p.y) < R + ts / 2) for (let L = T.r.L, i = 0; i < L.length / 3; i++) if (!(T.ld?.[i * 2] > 0)) { const a = L[i * 3 + 2], t = a > 50 ? 1 : 2.4; taruh(L[i * 3] + T.x + Math.sin(a - (t < 2 ? 100 : 0)) * t, L[i * 3 + 1] + T.z + Math.cos(a - (t < 2 ? 100 : 0)) * t, t < 2 ? 15 : 19, t < 2 ? .46 : .5); }
    for (const [x, z, r, k] of SOROT) taruh(x, z, r, k);
    for (const t of C.tw) { if (t.lp && !t.dead) for (const [x, z, r = 9, k = .6] of t.lp) taruh(t.cx + x, t.cz + z, r, k); if (t.dead || t.sem && !C.sem || t.b > 1 || t.H < 9 || GELAP.has(t.s) || Math.hypot(t.cx - p.x, t.cz - p.y) > R + t.R) continue; const P = t.p; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); if (l < 5) continue; for (let j = 0, m = Math.max(1, Math.round(l / 12)); j < m; j++) { const f = (j + .5) / m; taruh(t.cx + a[0] + dx * f + dz / l * 1.5, t.cz + a[1] + dz * f - dx / l * 1.5, 15, .25); } } }
    C.houses(p.x, p.y, Math.min(R, DEKAT), (T, i, X, Z, w, d, H, st) => {
      const h = Math.abs(Math.sin(i * 12.9898 + T.x * .013) * 43758.5453) % 1; if (st === S.HOLY || h > (st === S.RUKO ? .85 : .34)) return; const x = p.x + X, z = p.y + Z; if (st !== S.RUKO) { taruh(x, z, Math.max(w, d) * .5 + 8, .34); return; }
      const an = T.r.H.B[i * 4], co = Math.cos(an), si = Math.sin(an); for (const [a, b, l] of [[1, 0, d], [-1, 0, d], [0, 1, w], [0, -1, w]]) for (let j = 0, m = Math.max(1, Math.round(l / 9)); j < m; j++) { const f = ((j + .5) / m - .5) * l, u = a ? a * (w / 2 + 1.5) : f, v = b ? b * (d / 2 + 1.5) : f; taruh(x + u * co + v * si, z - u * si + v * co, 11, .25); }
    });
    this.g.instanceCount = this.n = n; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, n * 4); this.a.needsUpdate = true; this.m.material.uniforms.uP.value.copy(p); return n;
  }
  /** lukis ke sasaran rt yang sudah berisi peta langit */
  lukis(r, rt, p) { if (!this.kumpul(p)) return; const t0 = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rt); r.render(this.s, this.c); r.setRenderTarget(t0); r.autoClear = ac; }
}
