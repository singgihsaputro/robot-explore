// Bayangan matahari empat lapis: diri pemain, benda bergerak (keduanya tiap frame), kota sekitar, dan kota jauh (keduanya disimpan lalu dipakai ulang).
import { RINGAN } from './mutu.js';
import * as THREE from 'three';
import { U, clamp, sstep } from './shared.js';
import { TINGGI, DASAR } from './pantul.js';
import { PETANG } from './lampu.js';

const V3 = THREE.Vector3, M4 = THREE.Matrix4, NOL = new V3(), ATAS = new V3(0, 1, 0), _m = new M4(), _i = new M4(), _p = new V3(), _q = new V3(), _c = new V3();
const peta = (n, baca) => { const t = new THREE.WebGLRenderTarget(n, n, { format: baca ? THREE.RGBAFormat : THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: new THREE.DepthTexture(n, n, THREE.UnsignedIntType) }), d = t.depthTexture; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; return t; };
/** satu lapis: lampu palsu yang hanya dipakai kameranya. D jarak lampu dari pusat, J dalamnya kotak di belakang pusat */
const lapis = (i, D, J) => { const l = new THREE.DirectionalLight(), s = l.shadow; l.matrixAutoUpdate = false; s.camera.near = 1; s.camera.far = D + J; return { i, l, s, D, J, n: 0, R: 0, hidup: 0, perlu: 0, inv: new M4(), c: new V3(), d: new V3(0, -1, 0) }; };

export class Bayang {
  constructor(env) {
    this.env = env; this.mata = new THREE.Camera(); this.mata.layers.enableAll(); this.wakil = []; this.L = [lapis(0, 400, 1500), lapis(1, 700, 1400), lapis(2, 3600, 1400), lapis(3, 5200, 4200)]; this.antre = 0; this.aktif = 0; this.kotor = 1; this.kotorJ = 1; this.jedaJ = 0; this.jedaK = 0; this.v = new V3(); this.f0 = null; this.Rd = 90; this.Rk = 230; this.R0 = 12; this.p0 = new V3(); this.jb = { visible: true, layers: new THREE.Layers(), children: [] };
    // peta atap: kota dari atas untuk pantulan dan cahaya langit. Dua lembar bergantian supaya yang sedang dipakai tidak pernah setengah jadi
    const E = this.E = lapis(4, TINGGI, DASAR); E.s.camera.up.set(0, 0, -1); E.rt = [null, null]; E.b = 0; E.siap = 0; E.hitung = 0; E.p = new THREE.Vector4(); this.jedaE = 0; this.jedaH = 0; this.kotorE = 1;
    // peta digambar dari dalam render utama karena di situlah Three.js siap memakai bahan kedalaman tiap benda
    const sm = env.r.shadowMap, asli = sm.render; sm.enabled = true; sm.type = THREE.PCFShadowMap; this.asli = (q, isi) => { this.lm ||= []; this.lm[0] = q.l; asli.call(sm, this.lm, isi, this.mata); }; this.kosong = peta(1); env.r.initRenderTarget(this.kosong); for (const k of ['uB0', 'uB1', 'uB2', 'uB3']) U[k].value = this.kosong.depthTexture; // sampler bayangan tidak boleh kosong, bendanya jadi gagal digambar
    sm.render = () => { if (this.antre) { this.antre = 0; this.gambar(); } };
  }
  /** ukuran peta menurut kualitas: diri, dekat, kota, jauh (0 = tidak ada) */
  pasang(q) {
    q.sh.forEach((n, i) => { const L = this.L[i]; if (L.n === n) return; L.rt?.depthTexture.dispose(); L.rt?.dispose(); L.n = n; L.rt = n ? peta(n, i === 0 || i === 2) : null; if (L.rt) this.env.r.initRenderTarget(L.rt); L.s.map = L.rt; L.s.mapSize.set(n || 1, n || 1); L.hidup = 0; U['uB' + i].value = (L.rt || this.kosong).depthTexture; if (i === 0 || i === 2) U['uB' + i + 'r'].value = L.rt ? L.rt.texture : null; U.uBp.value[i].w = 0; });
    { const E = this.E, [n, R, m] = q.at; if (E.n !== n) { E.rt.forEach((t) => { t?.depthTexture.dispose(); t?.dispose(); }); E.rt = [0, 1].map(() => { const t = peta(n, 1); this.env.r.initRenderTarget(t); return t; }); E.n = n; E.s.mapSize.set(n, n); E.hidup = 0; U.uAtapP.value.w = 0; } E.Rn = R; if (this.lt?.width !== m) { this.lt?.dispose(); this.lt = new THREE.WebGLRenderTarget(m, m, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); U.uAtapP.value.w = 0; } this.wA = q.ao ? 1 : .5; this.kotorE = 1; }
    this.kotor = this.kotorJ = 1; this.jangkau(this.man);
  }
  /** luas peta: sempit dan tajam saat pemain seukuran manusia */
  jangkau(man) { this.man = man; const q = this.env.q; this.Rd = man ? q.rd[1] : q.rd[0]; this.Rk = man ? q.rk[1] : q.rk[0]; this.kotor = 1; }
  /** kota berubah bentuk; dur = berapa detik lagi puingnya masih bergerak */
  tandai(dur = 0) { this.kotor = 1; this.kotorJ = 1; this.kotorE = 1; this.aktif = Math.max(this.aktif, U.uTime.value + dur); }
  /** letakkan kotak cahaya: pusat ditempel ke kisi texel supaya tepinya tidak bergetar */
  letak(L, c, d, R) {
    if (L.R !== R) { L.R = R; const k = L.s.camera; k.left = k.bottom = -R; k.right = k.top = R; k.updateProjectionMatrix(); } const tx = 2 * R / L.n; _m.lookAt(d, NOL, ATAS); _i.copy(_m).invert(); _p.copy(c).applyMatrix4(_i); _p.x = Math.round(_p.x / tx) * tx; _p.y = Math.round(_p.y / tx) * tx; L.c.copy(_p); L.inv.copy(_i); L.d.copy(d); _p.applyMatrix4(_m);
    L.l.target.matrixWorld.setPosition(_p); L.l.matrixWorld.setPosition(_q.copy(_p).addScaledVector(d, L.D)); U.uBp.value[L.i].set(1 / L.n, .5 / R, L.D + L.J - 1, 1);
  }
  /** bola yang memuat seluruh badan pemain dalam pose sekarang, dibulatkan supaya ukuran texel jarang berubah */
  badan(T) {
    let r = 0; const c = _c.copy(T.root.position), K = this.bk ||= [], dasar = c.y; K.length = 0; if (T.meshes?.length) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (const m of T.meshes) { if (!m.visible || !m.parent?.visible) continue; const b = m.geometry.boundingSphere || (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere); _p.copy(b.center).applyMatrix4(m.matrixWorld); const q = b.radius * .86 * m.matrixWorld.getMaxScaleOnAxis(); if (!(q < 200)) continue; const e = q * .62, h = Math.max(.2, _p.y - dasar); K.push([_p.x, _p.y, _p.z, e, e * e / (h * h + e * e)]); x0 = Math.min(x0, _p.x - q); x1 = Math.max(x1, _p.x + q); y0 = Math.min(y0, _p.y - q); y1 = Math.max(y1, _p.y + q); z0 = Math.min(z0, _p.z - q); z1 = Math.max(z1, _p.z + q); } if (x1 > x0) { c.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); r = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 * .92; } }
    if (!r) { // seukuran manusia: dua telapak, dua lutut, badan
      const t = T.root, s = Math.sin(t.rotation.y), k = Math.cos(t.rotation.y), f = Math.sin((T.lfs || 0) * 6.2832) * .26 * (T.ljl || 0), B = (x, y, z, e) => K.push([t.position.x + x * k + z * s, t.position.y + y, t.position.z - x * s + z * k, e, 1]); B(.1, .07, f + .03, .135); B(-.1, .07, .03 - f, .135); B(.09, .42, f * .4, .13); B(-.09, .42, -f * .4, .13); B(0, 1, 0, .25); r = 1.75; c.y += .95; } const n = Math.ceil(Math.log(r) / .182); if (!(Math.exp(n * .182) < this.R0 * 1.01) || r < this.R0 * .62) this.R0 = Math.exp(n * .182); K.sort((a, b) => b[4] - a[4]); const G = U.uKk.value; for (let i = 0; i < 8; i++) { const b = K[i]; if (b) G[i].set(b[0], b[1], b[2], b[3]); else G[i].w = 0; } U.uKp.value.set(T.root.position.x, dasar, T.root.position.z, this.R0 * 2.4); return c;
  }
  /** dipanggil tiap frame: tentukan letak keempat peta dan peta tersimpan mana yang sudah waktunya digambar ulang */
  atur(dt, f, d) {
    const [A, B, C, D] = this.L, T = this.env.tokoh, K = this.env.kota, luar = !!K && K.parent !== this.env.scene; this.f0 ||= f.clone(); if (this.f0.distanceTo(f) > 120) { this.f0.copy(f); this.v.set(0, 0, 0); this.kotor = 1; } if (dt > 0) { _q.subVectors(f, this.f0).divideScalar(Math.max(dt, .004)); this.v.lerp(_q, 1 - Math.exp(-4 * dt)); this.f0.copy(f); }
    A.hidup = A.n && T?.root ? 1 : 0; if (A.hidup) this.letak(A, this.badan(T), d, this.R0); else U.uBp.value[0].w = U.uKp.value.w = 0; if (luar) { U.uKp.value.w = 0; B.hidup = 0; for (let i = 1; i < 4; i++) U.uBp.value[i].w = 0; C.hidup = D.hidup = 0; this.kotor = this.kotorJ = this.kotorE = 1; U.uAtapP.value.w = 0; this.E.siap = this.E.hidup = 0; return; }
    { const E = this.E; this.jedaE -= dt; this.jedaH -= dt; if (this.jedaE < 0 && (!E.hidup || this.kotorE || Math.hypot(f.x - E.p.x, f.z - E.p.y) > E.Rn * (RINGAN ? .32 : .2))) { E.perlu = 1; this.jedaE = E.hidup ? RINGAN ? 3 : 1.3 : .25; this.kotorE = 0; const t = 2 * E.Rn / E.n; E.px = Math.round(f.x / t) * t; E.pz = Math.round(f.z / t) * t; } this.ds ||= new V3(); if (E.hidup && this.jedaH < 0 && 1 - this.ds.dot(d) > 3e-5) { E.hitung = 1; this.jedaH = .5; } if (E.hitung || E.siap) this.ds.copy(d); }
    B.hidup = B.n ? 1 : 0; const cm = this.env.cam; if (B.hidup) { cm.getWorldDirection(_q); _c.copy(f); _c.x += _q.x * this.Rd * .38; _c.z += _q.z * this.Rd * .38; this.letak(B, _c, d, this.Rd); }
    // kota sekitar: digambar ulang saat pemain hampir keluar dari tengah peta, matahari bergeser, atau ada yang runtuh
    if (C.n) { this.jedaK -= dt; const g = U.uGoy.value, geser = 1 - C.d.dot(d), gerak = U.uTime.value < this.aktif || g.x + g.y > .02; _p.copy(f).setY(clamp(f.y, -8, 60)).applyMatrix4(C.inv); const jauh = Math.max(Math.abs(_p.x - C.c.x), Math.abs(_p.y - C.c.y)) / this.Rk; if (!C.hidup || C.R !== this.Rk || jauh > .55 || geser > 4e-5 || this.jedaK < 0 && (jauh > .24 || geser > 1e-6 || this.kotor || gerak)) { this.jedaK = gerak || geser > 1e-6 ? .045 : .2; this.kotor = 0; C.perlu = 1; const s = Math.min(1, .2 * this.Rk / (Math.hypot(this.v.x, this.v.z) + .01)); _c.copy(f).setY(clamp(f.y, -8, 60)); _c.x += this.v.x * s; _c.z += this.v.z * s; this.pk ||= new V3(); this.pk.copy(_c); this.dk ||= new V3(); this.dk.copy(d); } }
    if (D.n) { this.jedaJ -= dt; if ((!D.hidup || this.kotorJ || 1 - D.d.dot(d) > 6e-6 || Math.hypot(f.x - D.x, f.z - D.z) > 260) && this.jedaJ < 0 && !(C.perlu && D.hidup)) { D.perlu = 1; this.jedaJ = 1.4; this.kotorJ = 0; D.x = f.x; D.z = f.z; this.pj ||= new V3(); this.pj.set(f.x, 0, f.z); this.dj ||= new V3(); this.dj.copy(d); } }
  }
  /** sebelum render utama: pakai lembar atap terbaru dan hitung ulang cahaya langit bila perlu */
  langit(env) { const E = this.E, nt = U.uNight.value, lm = this.lampu && nt > PETANG ? 1 : 0; if (lm !== this.lmp) { this.lmp = lm; E.hitung = 1; } U.uLmp.value = lm ? Math.max(.02, sstep(PETANG, .74, nt)) : -sstep(PETANG - .16, PETANG, nt); if (E.siap) { E.siap = 0; E.hidup = 1; E.hitung = 1; E.p.set(E.px, E.pz, .5 / E.Rn, this.wA); U.uAtap.value = E.rt[E.b].texture; } if (!E.hidup || !E.hitung) return; E.hitung = 0; U.uAtapP.value.copy(E.p); U.uLangit.value = null; env.pass(env.mLangit, this.lt); if (lm) this.lampu.lukis(env.r, this.lt, E.p); U.uLangit.value = this.lt.texture; }
  /** gambar peta yang perlu; daftar gambar utama sudah tersusun, jadi benda boleh disembunyikan sebentar di sini */
  gambar() {
    const { env } = this, [A, B, C, D] = this.L, K = env.kota, T = env.tokoh, tr = T?.root, M = U.uBm.value;
    // tingkat Ringan: badan pemain dan benda bergerak bergantian, tiap bingkai satu
    const t0 = U.uTime.value, lama = (L) => !(Math.abs(t0 - L.tg) < .07), gilir = RINGAN ? this.gl = (this.gl || 0) % 2 + 1 : 0, kota = env.peta;
    if (A.hidup && (gilir !== 2 || lama(A))) { A.tg = t0; const m = T.mesh, v = m && !T.hero && !m.visible; if (v) m.visible = true; const lihat = tr.visible; tr.visible = true; this.asli(A, tr); tr.visible = lihat; if (v) m.visible = false; M[0].copy(A.s.matrix); }
    if (B.hidup && (gilir !== 1 || lama(B))) { B.tg = t0; const k = K?.visible, t = tr?.visible; if (K) K.visible = false; if (tr) tr.visible = false; for (const w of this.wakil) w.visible = true; this.asli(B, env.scene); for (const w of this.wakil) w.visible = false; if (K) K.visible = k; if (tr) tr.visible = t; M[1].copy(B.s.matrix); }
    if (C.perlu && K) { C.perlu = 0; C.hidup = 1; this.letak(C, this.pk, this.dk, this.Rk); kota?.sekat(this.pk, this.Rk * 1.5 + 60); this.asli(C, K); kota?.sekat(); M[2].copy(C.s.matrix); }
    { const E = this.E; if (E.perlu && env.farCasters.length) { // lembar cadangan digambar, baru dipakai mulai frame berikutnya
      E.perlu = 0; const R = E.Rn, k = E.s.camera; if (E.R !== R) { E.R = R; k.left = k.bottom = -R; k.right = k.top = R; k.updateProjectionMatrix(); } E.l.target.matrixWorld.setPosition(E.px, 0, E.pz); E.l.matrixWorld.setPosition(E.px, TINGGI, E.pz); E.s.map = E.rt[E.b ^= 1]; this.jb.children = env.farCasters; kota?.sekat(null); this.asli(E, this.jb); kota?.sekat(); E.siap = 1; } }
    if (D.perlu && env.farCasters.length) { D.perlu = 0; D.hidup = 1; this.letak(D, this.pj, this.dj, 1900); this.jb.children = env.farCasters; kota?.sekat(null); this.asli(D, this.jb); kota?.sekat(); M[3].copy(D.s.matrix); }
  }
}

/** bentuk ringan pengganti kendaraan untuk peta bayangan: irisan samping yang ditarik selebar badan, sedikit lebih kecil dari aslinya */
export function siluet(geo, n = 9, k = .06) {
  const P = geo.attributes.position, N = P.count; let z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { const z = P.getZ(i); if (z < z0) z0 = z; if (z > z1) z1 = z; } const h = (z1 - z0) / n, I = [...Array(n + 1)].map(() => [0, 0, 0, 1e9]), ix = geo.index, S = (i) => ix ? ix.getX(i) : i, T = ix ? ix.count : N;
  // tiap segitiga dicatat di semua irisan yang dilewatinya
  for (let t = 0; t < T; t += 3) { let a = 1e9, b = -1e9, y = -1e9, yb = 1e9, x = 0; for (let j = 0; j < 3; j++) { const i = S(t + j), z = P.getZ(i); a = Math.min(a, z); b = Math.max(b, z); y = Math.max(y, P.getY(i)); yb = Math.min(yb, P.getY(i)); x = Math.max(x, Math.abs(P.getX(i))); } for (let q = Math.max(0, Math.ceil((a - z0) / h - .3)); q <= Math.min(n, Math.floor((b - z0) / h + .3)); q++) { const s = I[q]; s[0] = Math.max(s[0], Math.min(y, s[4] ?? 9)); if (y - yb < 9) s[1] = Math.max(s[1], x); s[2] = 1; s[3] = Math.min(s[3], yb); } }
  const p = [], id = []; I.forEach(([y, x], q) => { const z = z0 + q * h + (q === 0 ? k : q === n ? -k : 0), w = Math.max(.05, x - k), t = Math.max(.3, y - k), m = Math.max(.25, t * .62); p.push(-w, .16, z, -w, m, z, -w * .84, t, z, w * .84, t, z, w, m, z, w, .16, z); }); for (let q = 0; q < n; q++) for (let j = 0; j < 6; j++) { const a = q * 6 + j, b = q * 6 + (j + 1) % 6; id.push(a, b, a + 6, b, b + 6, a + 6); } for (const o of [0, n * 6]) for (let j = 1; j < 5; j++) id.push(o, o + j, o + j + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
/** versi hemat untuk dilihat dari jauh: titik yang berdekatan (kisi c meter) dan sebahan (atribut tanda) digabung, segitiga yang menciut dibuang */
export function ringkas(geo, c, tanda = 'aD') {
  const A = geo.attributes, P = A.position, N = A.normal, D = A[tanda], ix = geo.index, S = (i) => ix ? ix.getX(i) : i, T = ix ? ix.count : P.count, K = new Map(), J = [], id = [], ada = new Set(), titik = (i) => { const k = `${Math.round(P.getX(i) / c)},${Math.round(P.getY(i) / c)},${Math.round(P.getZ(i) / c)},${D ? D.getX(i) : 0}`; let j = K.get(k); if (j === undefined) { K.set(k, j = J.length); J.push([0, 0, 0, 0, 0, 0, 0, i]); } const q = J[j]; q[0] += P.getX(i); q[1] += P.getY(i); q[2] += P.getZ(i); q[3] += N.getX(i); q[4] += N.getY(i); q[5] += N.getZ(i); q[6]++; return j; };
  for (let t = 0; t < T; t += 3) { const a = titik(S(t)), b = titik(S(t + 1)), d = titik(S(t + 2)); if (a === b || b === d || a === d) continue; const k = [a, b, d].sort((x, y) => x - y).join(); if (ada.has(k)) continue; ada.add(k); id.push(a, b, d); }
  const g = new THREE.BufferGeometry(), n = J.length, p = new Float32Array(n * 3), m = new Float32Array(n * 3); J.forEach((q, i) => { const l = Math.hypot(q[3], q[4], q[5]) || 1; for (let k = 0; k < 3; k++) { p[i * 3 + k] = q[k] / q[6]; m[i * 3 + k] = q[3 + k] / l; } }); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setIndex(id);
  for (const nama in A) if (nama !== 'position' && nama !== 'normal' && !A[nama].isInstancedBufferAttribute) { const s = A[nama], u = s.itemSize, a = new s.array.constructor(n * u); J.forEach((q, i) => { for (let k = 0; k < u; k++) a[i * u + k] = s.array[q[7] * u + k]; }); g.setAttribute(nama, new THREE.BufferAttribute(a, u, s.normalized)); } return g;
}
/** orang berdiri dari beberapa balok, untuk bayangan warga yang jauh */
export function orangBalok() {
  const p = [], id = [], K = (x, y, z, w, h, d, m = 0) => { const o = p.length / 3; for (const Y of [0, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x + a * w / 2 + m * Y, y + Y * h, z + b * d / 2 + (Y ? 0 : m * 6)); for (const f of [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]]) id.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]); };
  K(-.09, 0, .10, .13, .86, .14, .012); K(.09, 0, -.10, .13, .86, .14, -.012); K(0, .82, 0, .34, .62, .2); K(-.22, .8, 0, .09, .58, .1); K(.22, .8, 0, .09, .58, .1); K(0, 1.46, .01, .17, .25, .2); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g;
}
