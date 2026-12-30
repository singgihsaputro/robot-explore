// Jemputan bagi yang tumbang di dunia bersama: Kapal Caping kecil datang, menyorot, mengangkat badannya, lalu pergi. Sesudah itu pemainnya muncul lagi di tempat ikonik (muncul di luka.js).
// Tampak di semua layar tanpa pesan tambahan, karena dihitung dari saat tumbangnya. Bentuk dan bahan kapalnya dipinjam dari langit.js.
import * as THREE from 'three';
import { SEA, clamp, lerp, sstep, rnd } from './shared.js';
import { SPEC, WARGA } from './player.js';
import { KILAT, SPARK } from './fx.js';
const V3 = THREE.Vector3, W = [.5, 1, 1.1];
/** detik sejak tumbang. Kapalnya harus sudah pergi sebelum NYAWA.tumbang (nyawa.js) */
export const URUTAN = { datang: .8, tiba: 1.6, naik: 2.0, masuk: 3.7, pergi: 4.6 };
export class Jemput {
  constructor(G) { this.G = G; this.L = new Map(); this.kolam = []; this.n = 0; this.v = new V3(); this.kolam.push(this.buat()); }
  buat() { const G = this.G, k = new THREE.Mesh(G.langit.kapal.geometry, G.langit.kapal.material), s = G.langit.sinar(W); k.castShadow = true; k.visible = false; G.env.scene.add(k); return { k, s }; }
  /** id siapa, p letak kakinya, m badannya yang sudah rebah, t detik sejak tumbang. Dipanggil tiap bingkai sesudah semua badan ditempatkan */
  angkat(id, tipe, p, m, t, aku) {
    const G = this.G, U = URUTAN, S = SPEC[tipe], kecil = WARGA[tipe], sk = kecil ? .17 : S.r > 10 ? 1 : .62, H = kecil ? 12 : S.r > 10 ? 64 : 46; let q = this.L.get(id); if (!q) { q = this.kolam.pop() || this.buat(); Object.assign(q, { a: rnd(6.28), y: p.y, m, s0: m?.root.scale.clone(), b: 0 }); this.L.set(id, q); } q.n = this.n; if (q.m !== m) { q.m = m; q.s0 = m?.root.scale.clone(); } if (t < U.tiba) q.y = Math.max(p.y, SEA - (kecil ? 0 : 5));
    const u = clamp((t - U.datang) / (U.tiba - U.datang), 0, 1), e = (1 - u) ** 3, v = clamp((t - U.masuk - .12) / (U.pergi - U.masuk - .12), 0, 1), jr = 1500 * (e + v ** 2.6), x = p.x + Math.sin(q.a) * jr, z = p.z + Math.cos(q.a) * jr, y = q.y + H + 620 * e + 900 * v ** 2.2 + Math.sin(t * 2) * .02 * H; q.k.visible = t > U.datang && v < 1; q.k.position.set(x, y, z); q.k.scale.setScalar(sk); q.k.rotation.set(0, t * 1.1, 0);
    const terang = sstep(U.tiba, U.tiba + .3, t) * (1 - sstep(U.masuk, U.masuk + .25, t)), alas = y - 3.6 * sk; q.s.visible = terang > .01; if (q.s.visible) { q.s.position.set(x, alas, z); q.s.rotation.x = Math.PI / 2; q.s.scale.set(11 * sk, 11 * sk, Math.max(.1, alas - q.y)); q.s.material.uniforms.a.value = terang * .30; }
    const d = Math.hypot(p.x - G.env.cam.position.x, p.z - G.env.cam.position.z), w = clamp((t - U.naik) / (U.masuk - U.naik), 0, 1), n = w * w * (3 - 2 * w), tinggi = (alas - q.y - S.h * .3) * n;
    if (q.b < 1 && t > U.datang) { q.b = 1; G.sfx.play('desing', d, 1); } if (q.b < 2 && t > U.tiba) { q.b = 2; G.sfx.play('denging', d, .8); if (d < 900) G.fx.wave(p.x, q.y, p.z, 26 * sk + 2, W, .7); } if (q.b < 3 && w >= 1) { q.b = 3; G.sfx.play('emas', d, .7); G.fx.add(KILAT, x, alas, z, 0, 0, 0, .22, 9 * sk, 34 * sk, ...W, 1); }
    if (terang > .2 && d < 900) for (let i = 0; i < 3; i++) if (Math.random() < .5) { const a = rnd(6.28), r = rnd(9) * sk; G.fx.add(SPARK, p.x + Math.cos(a) * r, q.y + rnd(H * .5), p.z + Math.sin(a) * r, 0, rnd(20, 60) * sk, 0, rnd(.4, .9), .5 * sk, .05, ...W); }
    if (m) { const r = m.root; r.position.y += tinggi; r.rotation.y += n * 7; r.rotation.x *= 1 - .55 * n; r.scale.copy(q.s0).multiplyScalar(w >= 1 ? .001 : lerp(1, .16, sstep(.70, 1, w))); }
    // kamera pemain mengikuti badannya naik
    if (aku) { const c = G.env.cam, f = sstep(U.tiba - .3, U.naik + .5, t); if (f > 0) { this.v.set(p.x, q.y + S.h * .5 + tinggi * .85, p.z).lerp(q.k.position, .75 * sstep(U.masuk, U.masuk + .2, t)); const a = c.quaternion.clone(); c.lookAt(this.v); c.quaternion.slerpQuaternions(a, c.quaternion.clone(), f); c.updateMatrixWorld(); } }
  }
  /** kapal yang tidak dipakai lagi pada bingkai ini disimpan, dan badannya dikembalikan ke ukurannya */
  update() { for (const [id, q] of this.L) if (q.n !== this.n) { q.k.visible = q.s.visible = false; if (q.m) q.m.root.scale.copy(q.s0); q.m = null; this.L.delete(id); this.kolam.push(q); } this.n++; }
}
