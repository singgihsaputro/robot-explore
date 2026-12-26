// Parasut merah putih: kain bersekat yang mengembang, tali, dan penerjun yang bukan pemain. Dipakai pemain saat melompat dari pesawat dan pilot yang keluar dari pesawat rusak.
import * as THREE from 'three';
import { std, depthOf, clamp } from './shared.js';
const N = 10, PI = Math.PI;

/** kain sembilan sekat melengkung di atas titik gantungan (0, 0, 0), dengan tali ke bahu */
function bentuk() {
  const p = [], w = [], ix = [], M = 9, K = 4, C = 7, titik = (u, v, s) => { // u -1..1 melebar, v 0..1 depan ke belakang, s 1 atas, -1 bawah
    const a = u * 1.02, R = 4.15 + (s > 0 ? .34 * Math.sin(Math.min(1, v * 1.9) * PI * .5) * (1 - v * v * .92) : 0) * (1 - Math.abs(u) ** 6 * .8) + .075 * Math.abs(Math.sin((u + 1) * .5 * M * PI)) * (s > 0 ? 1 : -.7), l = 1 - .16 * u * u; return [Math.sin(a) * R, Math.cos(a) * R + .62, (.98 - v * 2.35) * l + .1]; };
  for (const s of [1, -1]) for (let i = 0; i < M * K; i++) for (let j = 0; j < C; j++) { const o = p.length / 3, q = (a, b) => { const u = a / (M * K) * 2 - 1, v = b / C; p.push(...titik(u, v, s)); w.push(Math.floor(i / K) % 2, .72 + .28 * Math.abs(Math.sin((u + 1) * .5 * M * PI)), v); }; q(i, j); q(i + 1, j); q(i + 1, j + 1); q(i, j + 1); s > 0 ? ix.push(o, o + 1, o + 2, o, o + 2, o + 3) : ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  // tali: dari batas sekat ke dua gantungan di bahu
  const tali = (a, b, r) => { const o = p.length / 3; for (const [x, y] of [[r, 0], [-r * .5, r * .87], [-r * .5, -r * .87]]) for (const t of [a, b]) { p.push(t[0] + x, t[1], t[2] + y); w.push(2, 1, 0); } for (let i = 0; i < 3; i++) { const a0 = o + i * 2, b0 = o + (i + 1) % 3 * 2; ix.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); } };
  for (let i = 0; i <= M; i++) for (const v of [.04, .40, .78]) { const u = i / M * 2 - 1, s = i > M / 2 ? 1 : -1; tali(titik(u, v, -1), [s * .20, .95, v * -.16], .007); } for (const s of [1, -1]) for (const z of [0, -.12]) tali([s * .20, .95, z], [s * .17, 0, z * .5], .013);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(w, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export class Parasut {
  constructor(env) {
    const g = bentuk(), vp = 'attribute vec3 aK;attribute vec4 iQ;varying vec3 vK;', gerak = `{float b=iQ.x,k=smoothstep(.0,1.,b);vec3 q=transformed;if(aK.x<1.5||q.y>1.){float l=mix(.10,1.,k),f=sin(uTime*9.+q.x*2.3+iQ.y)*.05*(1.2-k)+sin(uTime*3.1+q.x*1.1+q.z*2.+iQ.y)*.028;q.x*=l;q.z=mix(q.z*.12,q.z,k);q.y=mix(q.y*.92,q.y,k)+f*step(aK.x,1.5);}transformed=q;}`;
    this.m = new THREE.InstancedMesh(g, std({ side: 2, roughness: .82 }, { key: 'parasut', vp, vt: gerak + 'vK=aK;', fp: 'varying vec3 vK;', fc: 'diffuseColor.rgb=(vK.x<.5?vec3(.62,.022,.028):vK.x<1.5?vec3(.80,.79,.77):vec3(.10))*vK.y;', fe: 'if(vK.x<1.5){float t=max(dot(-normalize(vNormal),normalize((viewMatrix*vec4(uSunDir,0.)).xyz)),0.);totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*(.05+.16*t)*(1.-uNight);}' }), N); this.m.customDepthMaterial = depthOf({ key: 'parasut', vp, vt: gerak }); g.setAttribute('iQ', this.q = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); this.q.setUsage(THREE.DynamicDrawUsage);
    this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.frustumCulled = false; this.m.castShadow = this.m.receiveShadow = true; this.m.count = 0; this.m.visible = false; env.scene.add(this.m); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.Q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); this.M = new THREE.Matrix4();
  }
  mulai() { this.m.count = 0; }
  /** x, y, z = bahu penerjun; a = arah hadap; b = kembang 0..1; miring ke samping dan ke depan */
  taruh(x, y, z, a, b, rl = 0, pt = 0, sd = 0) { const i = this.m.count; if (i >= N) return; this.m.count = i + 1; this.M.compose(this.p.set(x, y, z), this.Q.setFromEuler(this.E.set(pt, a, rl)), this.s); this.m.instanceMatrix.array.set(this.M.elements, i * 16); this.q.array.set([clamp(b, 0, 1), sd * 9, 0, 0], i * 4); }
  selesai() { this.m.visible = this.m.count > 0; if (this.m.count) this.m.instanceMatrix.needsUpdate = this.q.needsUpdate = true; }
}
