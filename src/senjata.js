// Senjata warga: senapan, senapan laser, basoka, dan pedang. Cara memegang, membidik, menembak, dan akibatnya.
// Peluru dan bilah tidak pernah melukai orang: mereka kaget lalu berlari menjauh.
import * as THREE from 'three';
import { U, clamp, damp, sstep, angd, rnd, lerp } from './shared.js';
import { RAGAM } from './ragam.js';
import { jalaAlat, bahanAlat, UKUR } from './alat.js';
import { genggam, kepalan } from './tubuh.js';
import { LANGIT } from './kiriman.js';
import { Bekas, PELURU, KACA, JELAGA, SAYAT, LELEH } from './bekas.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, E3 = THREE.Euler, PI = Math.PI;
const [DEBU, API, BUNGA, , , ASAP, KILAT, UAP] = [0, 1, 2, 3, 4, 5, 6, 7];
const X = new V3(1, 0, 0), Y = new V3(0, 1, 0), Z = new V3(0, 0, 1), halus = (x) => x * x * (3 - 2 * x);
const putar = (x, y = 0, z = 0, o = new Q4()) => o.setFromEuler(new E3(x, y, z, 'YXZ'));

/** urutan tombol Z */
export const TANGAN = ['', 'senapan', 'laser', 'basoka', 'pedang'];
export const NAMA = { '': 'Tangan kosong', senapan: 'Senapan', laser: 'Laser', basoka: 'Basoka', pedang: 'Pedang' };
/** bahu: letak popor di badan (koordinat badan berdiri), serong: dada menyamping dari bidikan, zum dan fov kamera saat membidik, turun: sikap santai [posisi genggaman, putaran], lari: sikap saat berlari */
const DATA = {
  senapan: { bahu: [-.138, 1.392, .062], serong: .58, zum: .46, fov: 45, laju: 3.1, tunduk: .20, miring: .15, turun: [[-.145, 1.075, .185], putar(.62, .74, -.10)], lari: [[-.125, 1.045, .215], putar(-.42, 1.02, .05)], jeda: .108, isi: 30, muat: 1.95 },
  laser: { bahu: [-.138, 1.392, .062], serong: .58, zum: .46, fov: 45, laju: 3.1, tunduk: .20, miring: .15, turun: [[-.145, 1.075, .185], putar(.62, .74, -.10)], lari: [[-.125, 1.045, .215], putar(-.42, 1.02, .05)] },
  basoka: { bahu: [-.176, 1.462, -.010], serong: .32, zum: .34, fov: 48, laju: 2.4, tunduk: .04, miring: -.05, turun: [null, putar(-.46, .05, 0)], lari: [null, putar(-.30, .05, 0)], jeda: .3, isi: 1, muat: 1.75 },
  pedang: { bilah: 1, zum: .12, fov: 54, laju: 4.2 },
};
// senjata kiriman langit memakai sikap yang sama: dipegang seperti laser, atau dipanggul seperti basoka
for (const [k, w] of Object.entries(LANGIT)) if (w.untuk) { NAMA[k] = w.nama; DATA[k] = { ...DATA[k === 'kunang' ? 'basoka' : 'laser'], langit: 1, pundak: k === 'kunang', jeda: w.jeda, muat: 1, isi: 1 }; }

// ---------- tangan ----------
const bX = new V3(), bM = new M4(), bI = new Q4(), bW = new V3(), bT = new V3();
/** kurva halus lewat baris [t, a, b, ...] */
function sampel(K, t) {
  const n = K.length; let i = 1; while (i < n - 1 && t > K[i][0]) i++; const a = K[i - 1], b = K[i], p = K[i - 2] || a, q = K[i + 1] || b, h = b[0] - a[0] || 1e-3, u = clamp((t - a[0]) / h, 0, 1), u2 = u * u, u3 = u2 * u, o = [];
  for (let k = 1; k < a.length; k++) { const m0 = (b[k] - p[k]) / (b[0] - p[0] || 1) * h * (K[i - 2] ? 1 : 0), m1 = (q[k] - a[k]) / (q[0] - a[0] || 1) * h * (K[i + 1] ? 1 : 0); o.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * m1); } return o;
}
/** jurus pedang. Baris: waktu, letak kepalan (3), arah bilah (3), arah mata bilah (3), putaran dada, condong, kadar tangan kiri. Arah +z = bidikan, +x = kiri. a = rentang waktu bilah menyayat */
const SIAGA = [-.10, 1.06, .34, .10, .72, .69, 0, -.69, .72, -.34, .05, 1], JURUS = {
  tebas1: { T: .50, a: [.15, .33], K: [[.14, -.36, 1.56, -.04, -.35, .78, -.52, .10, .50, .86, -.62, -.05, 0], [.22, -.14, 1.44, .40, -.28, .30, .91, .66, -.72, .22, -.10, .12, 0], [.29, .14, 1.12, .38, .56, -.28, .78, .52, -.80, -.28, .34, .20, 0], [.50, .25, 1.00, .16, .86, -.42, -.10, .10, -.70, -.70, .46, .12, 0]] },
  tebas2: { T: .48, a: [.13, .31], K: [[.12, .27, 1.26, .12, .80, .22, -.56, .56, .0, .83, .50, .02, 0], [.20, .10, 1.28, .42, .50, .06, .86, -.85, .0, .52, .12, .10, 0], [.27, -.20, 1.26, .42, -.50, .02, .86, -.86, .0, -.50, -.32, .10, 0], [.48, -.42, 1.18, .12, -.94, .06, -.24, .24, .0, -.95, -.60, .02, 0]] },
  tebas3: { T: .62, a: [.19, .37], K: [[.18, -.05, 1.76, -.02, .05, .28, -.95, 0, .95, .28, -.08, -.16, 1], [.27, -.03, 1.56, .40, 0, .62, .78, 0, -.78, .62, 0, .08, 1], [.34, -.02, 1.08, .42, 0, -.22, .97, 0, -.97, -.22, 0, .34, 1], [.62, -.03, .90, .34, .05, -.52, .84, 0, -.84, -.52, -.06, .28, 1]] },
  tusuk: { T: .58, a: [.17, .40], K: [[.14, -.32, 1.16, -.14, .06, .04, 1, 0, -1, .04, -.66, .06, 0], [.22, -.05, 1.31, .50, .02, .02, 1, 0, -1, .02, .36, .24, 0], [.42, -.05, 1.30, .50, .02, .0, 1, 0, -1, 0, .36, .26, 0], [.58, -.16, 1.12, .32, .06, .3, .95, 0, -.95, .3, -.10, .10, .6]] },
  putar: { T: .66, a: [.14, .54], K: [[.13, -.42, 1.14, .08, -.96, .02, -.26, -.26, 0, .96, -.70, .10, 0], [.24, -.44, 1.12, .20, -.98, .0, .20, .20, 0, .98, -.20, .12, 0], [.52, -.44, 1.10, .20, -.98, .0, .20, .20, 0, .98, -.10, .12, 0], [.66, -.36, 1.06, .24, -.70, .10, .70, .70, -.1, .70, -.24, .08, 0]] },
  belah: { T: 1.05, a: [.50, .68], K: [[.20, -.05, 1.84, -.04, .0, .34, -.94, 0, .94, .34, -.05, -.22, 1], [.48, -.04, 1.86, .02, 0, .50, -.86, 0, .86, .5, -.05, -.18, 1], [.57, -.03, 1.40, .44, 0, .30, .95, 0, -.95, .30, 0, .22, 1], [.64, -.02, .86, .40, 0, -.40, .92, 0, -.92, -.40, 0, .52, 1], [.86, -.02, .82, .38, 0, -.42, .90, 0, -.90, -.42, 0, .50, 1], [1.05, -.08, 1.0, .34, .08, .5, .86, 0, -.86, .5, -.2, .14, 1]] },
};

// ---------- peluru bercahaya ----------
class Kilas {
  constructor(env, n = 30) {
    this.n = n; this.i = 0; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
    for (const k of ['k0', 'k1', 'k2']) { const a = this[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    // k0 awal + waktu, k1 arah + panjang lintasan, k2 warna + laju
    const m = this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 k0,k1,k2;varying vec2 q;varying vec3 c;uniform float uTime;void main(){float t=uTime-k0.w,L=k1.w,s=k2.w*t,b=min(s,L),a=clamp(s-min(9.,L*.6),0.,L);q=position.xy;c=k2.rgb;vec3 A=k0.xyz+k1.xyz*a,B=k0.xyz+k1.xyz*b,P=mix(A,B,position.y);float d=distance(P,cameraPosition);vec3 e=normalize(cross(k1.xyz,cameraPosition-P));gl_Position=t<0.||a>=L||k0.w<=0.?vec4(0.,0.,-9.,1.):projectionMatrix*viewMatrix*vec4(P+e*position.x*max(.011,d*.0011),1.);}', fragmentShader: 'varying vec2 q;varying vec3 c;void main(){float f=1.-abs(q.x);gl_FragColor=vec4((c*f*2.6+vec3(2.6)*pow(f,5.))*pow(q.y,1.7),1.);}' }));
    m.frustumCulled = false; m.renderOrder = 19; m.visible = false; env.scene.add(m); this.t = -99;
  }
  add(a, d, L, v, c) { const i = this.i; this.i = (i + 1) % this.n; this.k0.setXYZW(i, a.x, a.y, a.z, U.uTime.value); this.k1.setXYZW(i, d.x, d.y, d.z, L); this.k2.setXYZW(i, c[0], c[1], c[2], v); for (const k of [this.k0, this.k1, this.k2]) { k.addUpdateRange(i * 4, 4); k.needsUpdate = true; } this.t = U.uTime.value; this.m.visible = true; }
  update() { if (this.m.visible && U.uTime.value - this.t > 3) this.m.visible = false; }
}

export class Persenjataan {
  constructor(G) {
    this.G = G; this.P = G.P; this.env = G.env; this.fx = G.fx; this.city = G.city; this.sfx = G.sfx; this.kini = ''; this.L = this.R = 0; this.an = 0; this.ab = 0; this.sg = 0; this.ya = this.pa = this.yl = 0; this.jb = 40; this.tuju = new V3(); this.tl = 0; this.cd = 0; this.mt = 0; this.gt = 0; this.pn = 0; this.kc = 0; this.pl = 30; this.combo = 0; this.lepasBidik = 0;
    const b = this.benda = new THREE.Object3D(); this.mat = bahanAlat(); this.jl = {}; b.visible = false; this.gp = new V3(); this.gq = new Q4(); this.F = [...SIAGA]; this.roket = []; this.granat = []; this.asap = []; this.kn = new Set();
  }
  get D() { return DATA[this.kini]; }
  /** urutan tombol Z, termasuk senjata langit yang sedang dimiliki */
  get pilihan() { return this.milik ? [...TANGAN, this.milik] : TANGAN; }
  /** senjata sedang di tangan dan bisa dipakai */
  get pegang() { const P = this.P; return !!this.kini && P.manusia && !P.sakti && !P.m.ub && !P.stir && !P.pay && P.mode !== 'swim' && !(P.mode === 'air' && P.vel.y < -15) && !this.G.ang?.on; }
  get bekas() { return this.bk ||= new Bekas(this.env); }
  get kilas() { return this.kl ||= new Kilas(this.env); }
  /** teks di pojok kiri bawah */
  get ket() { const k = this.kini; return k === 'senapan' ? this.mt > 0 ? 'Mengisi peluru' : `Senapan, ${this.pl} peluru` : k === 'laser' ? this.panas ? 'Laser terlalu panas' : `Laser, panas ${Math.round(this.pn * 100)}%` : k === 'basoka' ? this.mt > 0 ? 'Memasang roket' : 'Basoka, siap' : this.D?.langit ? 'Senjata langit' : 'Pedang'; }

  /** sisa jeda tombol Q dan E (0 = siap) */
  sisa(k) { const c = this.P.cd, b = this.kini; return clamp(k === 'q' ? (c.q || 0) / (b === 'pedang' ? 2.2 : 3) : b === 'laser' ? (c.e || 0) / 6 : b === 'pedang' ? (c.e || 0) / 4 : this.mt / this.D.muat, 0, 1); }
  /** lingkaran di titik bidik: kemajuan mengisi, atau panas laras laser */
  get cincin() { return this.mt > 0 ? 1 - this.mt / this.D.muat : this.kini === 'laser' ? this.pn : 0; }
  /** renggang garis bidik (piksel) */
  get renggang() { return this.D.bilah ? 0 : this.bidik ? 0 : 5 + Math.min(9, this.P.spd * 1.6) + this.tl * 5; }

  /** ganti senjata; tanpa nama = berikutnya, arah -1 = sebelumnya */
  ganti(k, arah = 1) {
    const T = this.pilihan; if (k === undefined) k = T[(T.indexOf(this.kini) + arah + T.length) % T.length]; if (!T.includes(k)) return; if (k && this.titip !== undefined) { this.G.once('titip', 3, () => this.G.ui.toast('Senjata disimpan selama konser', 'Dikembalikan saat kamu keluar dari area stadion')); return; } const lama = this.kini; this.kini = k; this.lepasBidik = 0; this.mt = this.gt = this.cd = 0; this.srg = null; this.sinarT = 0; this.ab = 0; this.an = 0; this.sg = 0; if (k === 'basoka' && this.kosong) this.mt = DATA.basoka.muat * .6;
    if (k !== lama) this.sfx.play(k === 'pedang' ? 'hunus' : k ? 'magasin' : 'kain', 0, k ? .8 : .5); if (k) this.P.filmT = this.P.waveT = 0; this.G.ui?.senjata(k); this.G.ui?.char();
  }
  jala(k) { let m = this.jl[k]; if (!m) { m = this.jl[k] = new THREE.Mesh(jalaAlat(k), this.mat); m.castShadow = m.receiveShadow = true; this.benda.add(m); } return m; }
  /** tombol papan ketik atau layar sentuh; benar kalau dipakai */
  tombol(k) {
    if (k === 'z') { this.ganti(undefined, this.P.key.shift ? -1 : 1); return true; } if (!this.pegang) return false; const b = this.kini === 'pedang';
    if (k === 'q') { b ? this.jurus('putar') : this.lemparGranat(); return true; }
    if (k === 'e') { if (b) this.jurus('belah'); else if (this.kini === 'senapan') this.isiUlang(); else if (this.kini === 'laser') this.sinarPenuh(); else if (!this.D.langit) this.luncur(1); return true; }
    if (k === 'rmb') { if (b) this.jurus('tusuk'); else this.lepasBidik ^= 1; return true; } if (k === 'k') { if (b) this.jurus('tusuk'); return true; } if (k === 'j') return true; return false;
  }

  // ---------- garis tembak ----------
  /** benda padat di satu titik: 0 kosong, 1 tanah, 2 air, 3 gedung, 4 rumah, 5 kapal atau pesawat, 6 robot yang diparkir */
  isi(x, y, z) {
    const C = this.city, g = C.ground(x, z); this.ob = null; if (y < g) return 1; if (g < -.05) { const a = C.air?.(x, z) ?? C.muka(x, z); if (a > g && y < a) return 2; } if ((this.ob = C.solid(x, y, z))) return 3; if (y < 26 && C.houseAt(x, z, y)) return 4; if (this.fx.sasar?.(x, y, z)) return 5;
    const P = this.P, b = P.parked; if (b && P.pk) { const o = b.root.position, X = x - o.x, Z = z - o.z, y0 = y - o.y; if (X * X + Z * Z < 400 && y0 < 6 && y0 > 0) { const h = P.pk.dorong(X, Z, .06, y0 - .05, y0 + .05); if (h && h.d > 0) return 6; } } return 0;
  }
  /** sentuhan pertama garis dari o ke arah d: { t, p, n, j, c } dengan j seperti isi(), 7 = kendaraan, 8 = pemain lain (o) di dunia bersama */
  sinar(o, d, max, mulai = 0) {
    const h = { t: max, j: 0, c: null, p: new V3(), n: new V3(0, 1, 0), ob: null }, hd = d.x * d.x + d.z * d.z || 1e-9;
    for (const c of this.G.traffic.cars) {
      if (c.a === undefined) continue; const R = RAGAM[c.g], X0 = o.x - c.x, Z0 = o.z - c.z, t0 = clamp(-(X0 * d.x + Z0 * d.z) / hd, 0, h.t), ex = X0 + d.x * t0, ez = Z0 + d.z * t0; if (ex * ex + ez * ez > (R.l + 1.2) ** 2) continue;
      const co = Math.cos(c.a), si = Math.sin(c.a), A = [X0 * co - Z0 * si, o.y - c.y, X0 * si + Z0 * co], B = [d.x * co - d.z * si, d.y, d.x * si + d.z * co];
      const kotak = (w, y0, y1, l0, l1) => { let a = mulai, b = h.t, s = -1, e = 1; for (const [i, lo, hi] of [[0, -w, w], [1, y0, y1], [2, l0, l1]]) { if (Math.abs(B[i]) < 1e-7) { if (A[i] < lo || A[i] > hi) return; continue; } let u = (lo - A[i]) / B[i], v = (hi - A[i]) / B[i], g = -1; if (u > v) { [u, v] = [v, u]; g = 1; } if (u > a) { a = u; s = i; e = g; } if (v < b) b = v; if (a > b) return; } if (s < 0 || a >= h.t) return; h.t = a; h.c = c; h.j = 7; const n = [0, 0, 0]; n[s] = e; h.n.set(n[0] * co + n[2] * si, n[1], -n[0] * si + n[2] * co); };
      if (R.k === 5) kotak(R.w * .7, .2, R.h * .8, -R.l * .9, R.l * .9); else if (R.h > 2.4) kotak(R.w, .4, R.h, -R.l, R.l); else { kotak(R.w * .96, .22, R.h * .58, -R.l, R.l); kotak(R.w * .82, R.h * .5, R.h, -R.l * .72, R.l * .42); }
    }
    const lk = this.G.luka.sinar(o, d, h.t, mulai); if (lk) { h.t = lk.t; h.j = 8; h.c = null; h.o = lk.o; h.n.copy(lk.n); }
    const uji = (t) => this.isi(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t); let t = mulai, a = t, j = 0;
    while (t < h.t) { a = t; t = Math.min(h.t, t + (t < 30 ? .35 : t < 120 ? 1 : 2.4)); if (o.y + d.y * t > 420 && d.y >= 0) break; if ((j = uji(t))) break; }
    if (j) { let b = t, ob = this.ob; for (let i = 0; i < 9; i++) { const m = (a + b) / 2, q = uji(m); if (q) { b = m; j = q; ob = this.ob; } else a = m; } h.t = a; h.j = j; h.c = null; h.ob = ob; h.p.copy(o).addScaledVector(d, a); if (j > 2) this.arah(h, o, d); else h.n.set(0, 1, 0); } else h.p.copy(o).addScaledVector(d, h.t); return h;
  }
  /** arah permukaan dinding di titik sentuh, dari dua garis sejajar di dekatnya */
  arah(h, o, d) {
    const e1 = new V3().crossVectors(d, Y).normalize(), e2 = new V3().crossVectors(e1, d), q = new V3(), coba = (e) => { for (const s of [.09, -.09]) { let a = h.t - .7, b = h.t + .7; const u = (t) => this.isi(o.x + e.x * s + d.x * t, o.y + e.y * s + d.y * t, o.z + e.z * s + d.z * t); if (u(a) || !u(b)) continue; for (let i = 0; i < 10; i++) { const m = (a + b) / 2; if (u(m)) b = m; else a = m; } return q.copy(e).multiplyScalar(s).addScaledVector(d, a - h.t).clone().multiplyScalar(Math.sign(s)); } return null; };
    const a = coba(e1), b = coba(e2); if (a && b) h.n.crossVectors(a, b).normalize(); else if (a) h.n.crossVectors(a, Y).normalize(); else h.n.copy(d).setY(0).normalize().negate(); if (h.n.dot(d) > 0) h.n.negate(); if (!(h.n.lengthSq() > .5)) h.n.copy(d).negate();
  }
  /** titik di alat (koordinat alat) ke dunia */
  titik(p) { return this.benda.localToWorld(new V3(...p)); }
  /** garis dari kamera lewat titik bidik, lalu dipastikan tidak terhalang di depan laras */
  bidikan(sebar, dari, max = 900) {
    const [o, w] = this.P.aimRay(), d = w.clone(); if (sebar) { const a = rnd(6.283), r = Math.sqrt(Math.random()) * sebar, u = new V3().crossVectors(d, Y).normalize(), v = new V3().crossVectors(u, d); d.addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r).normalize(); }
    const h = this.sinar(o, d, max, this.mula(o, d)); h.d = h.p.clone().sub(dari); const L = h.d.length(); h.d.multiplyScalar(1 / (L || 1)); if (h.d.dot(w) < .5) { h.d.copy(w); h.t = L; return h; } const g = this.sinar(dari, h.d, Math.min(L - .1, 5)); if (g.j && L > .3) { g.d = h.d; return g; } h.t = L; return h;
  }
  /** jarak dari kamera sampai melewati badan pemain */
  mula(o, d) { const p = this.P.pos; return Math.max(.3, (p.x - o.x) * d.x + (p.y + 1.3 - o.y) * d.y + (p.z - o.z) * d.z + .45); }

  // ---------- tiap frame, sebelum badan bergerak ----------
  mulai(dt) {
    const P = this.P, K = P.key, c = P.cam; if (!this.pegang) { this.an = 0; this.sg = 0; this.srg = null; this.dash = null; this.benda.visible = false; this.L = this.R = 0; return null; }
    const D = this.D, diam = P.on.show?.(); let L = !diam && (this.L || K.j), R = !diam && !D.bilah && (this.R || K.k || this.lepasBidik); const gerak = K.w || K.a || K.s || K.d || P.tm.x || P.tm.y; this.ab = Math.min(1, this.ab + dt / .38); this.cd -= dt; this.tk = !!(L || R);
    if (D.bilah) { if (L && !this.L0) { if (!this.srg || this.srg.t > this.srg.J.T * .52) this.jurus('tebas' + (1 + this.combo % 3)); else this.antre = 1; } if (!diam && this.R && !this.R0) this.jurus('tusuk'); this.R0 = this.R; }
    this.L0 = L; this.tekan = L; this.bidik = R ? 1 : 0; if (L || R || this.sinarT > 0 || this.srg) this.sg = D.bilah ? 1.5 : 1.1; else this.sg -= dt; if (K.shift && gerak && !this.tk && !this.srg) this.sg = Math.min(this.sg, 0); this.siaga = this.sg > 0; this.an = damp(this.an, this.siaga && !this.mepet ? 1 : 0, this.siaga ? 15 : 7, dt); if (this.an > .995) this.an = 1;
    if (this.an > .02 || this.bidik) { const [o, d] = P.aimRay(), S = bT.set(-.15, 1.42, 0).applyAxisAngle(Y, P.yaw).add(P.pos); if (D.bilah) { this.ya = c.yaw; this.pa = 0; } else { const h = this.sinar(o, d, 260, this.mula(o, d)); this.jb = damp(this.jb, h.t, h.t < this.jb ? 24 : 12, dt); this.kena = h; this.tuju.copy(o).addScaledVector(d, this.jb); const q = this.tuju.clone().sub(S), l = q.length(); if (l < 1.3) q.copy(d); else q.multiplyScalar(1 / l); this.ya = Math.atan2(q.x, q.z); this.pa = Math.asin(clamp(q.y, -1, 1)); const m = UKUR[this.kini].mulut[2] + .16, w = this.sinar(S, q, m + .25, .2); this.mepet = w.j > 2 && w.t < m + (this.mepet ? .2 : 0); } } else { this.ya = P.yaw; this.mepet = false; }
    c.zum = damp(c.zum || 0, this.G.ui.touch ? 0 : this.bidik, 11, dt); c.zd = D.zum; c.zf = D.fov; this.laju = this.bidik ? 1.75 : D.laju; if (this.srg) this.laju = 1.2; return this;
  }
  /** arah kaki saat membidik: diam = agak menyamping, bergerak = ke arah langkah, mundur kalau menjauhi bidikan. null = kaki tidak perlu berputar */
  kaki(want, dx, dz) {
    const P = this.P, se = (this.D.serong || .4) * .5; if (this.srg?.n === 'putar') return null; if (want < .08) { const t = this.ya - se, d = Math.abs(angd(P.yaw, t)); this.mundur = 0; if (d > .5) this.pt = 1; else if (d < .05) this.pt = 0; return this.pt || this.srg ? t : null; }
    const mv = Math.atan2(dx, dz), off = angd(this.ya, mv); this.mundur = Math.abs(off) > (this.mundur ? 1.55 : 1.95) ? 1 : 0; this.pt = 1; return this.ya + clamp(this.mundur ? angd(this.ya, mv + PI) : off, -1.2, 1.2);
  }

  // ---------- sikap badan (ruang badan, dipanggil Orang.update) ----------
  pose(R, o, s, dt) {
    const D = this.D, b = this.benda; if (!D) return; if (b.parent !== o.mesh) o.mesh.add(b); this.jala(this.kini); if (this.roketTangan) this.roketTangan.visible = false; if (this.granatTangan) this.granatTangan.visible = false; for (const k in this.jl) this.jl[k].visible = k === this.kini; b.visible = this.ab > .28; this.tl = damp(this.tl, 0, 13, dt);
    this.yl = clamp(angd(o.root.rotation.y, this.ya), -2, 2); if (this.srg?.n === 'putar') { const q = this.srg; q.yl ??= this.yl; this.yl = lerp(q.yl, this.yl, sstep(.55, .66, q.t)); } this.lr = damp(this.lr || 0, sstep(3.8, 5.4, s.v), 7, dt); if (D.bilah) this.poseBilah(R, o, dt); else this.poseSenapan(R, o, dt, D); b.position.copy(this.gp); b.quaternion.copy(this.gq); R.sk = 0;
  }
  /** kepala menghadap arah q di ruang badan, k kadar; tunduk = leher maju ke popor */
  kepala(R, q, k, tunduk, geser) { const g = new Q4().copy(R.g[2]).slerp(q, .5).multiply(putar(tunduk, 0, geser)); R.q[3].slerp(bI.copy(R.g[2]).invert().multiply(g), k); R.hitung(3, 4); R.q[4].slerp(bI.copy(R.g[3]).invert().multiply(q), k); R.hitung(4, 5); }
  poseSenapan(R, o, dt, D) {
    const u = UKUR[this.kini], bz = this.kini === 'basoka' || !!D.pundak, e = halus(this.an), yl = this.yl, pa = this.pa, tw = clamp(yl - D.serong, -1.3, 1.3) * e, am = halus(clamp(this.ab, 0, 1)); R.put(1, 0, tw * .45); R.put(2, -pa * .26 * e, tw * .55); R.hitung(1, 13);
    this.kepala(R, putar(-pa * .86, yl, D.miring), e, D.tunduk * e, D.miring * .6);
    // letak alat: santai mengikuti dada, membidik mengikuti bidikan
    const Qa = putar(-pa, yl), ql = D.turun[1].clone().slerp(D.lari[1], this.lr), Qc = R.g[2].clone().multiply(ql), Ps = R.titik(2, ...D.bahu), pp = new V3(...u.popor), Ga = Ps.clone().sub(pp.clone().applyQuaternion(Qa)), g0 = D.turun[0], g1 = D.lari[0], Gc = g0 ? R.titik(2, lerp(g0[0], g1[0], this.lr), lerp(g0[1], g1[1], this.lr), lerp(g0[2], g1[2], this.lr)) : Ps.clone().sub(pp.clone().applyQuaternion(Qc));
    if (am < 1) { const Qs = R.g[2].clone().multiply(putar(-1.9, .5, 0)); Gc.lerp(R.titik(2, -.20, 1.52, -.15), 1 - am); Qc.slerp(Qs, 1 - am); } // diambil dari balik bahu
    const Q = this.gq.copy(Qc).slerp(Qa, e), G = this.gp.copy(Gc).lerp(Ga, e); let c1 = new V3(...u.depan), kl = bz ? Math.max(e, this.mt > 0 ? 1 : 0) : 1, tk = 1.2;
    if (this.mt > 0) { const T = D.muat, t = 1 - this.mt / T, r = sstep(0, .16, t) * (1 - sstep(.82, 1, t)); if (bz) { Q.multiply(putar(-.16 * r, .10 * r, 0)); G.add(new V3(0, -.02, -.17).applyQuaternion(Q).multiplyScalar(r)); const w = sampel([[0, ...u.depan], [.22, .26, -.16, .02], [.42, .20, -.05, .40], [.56, .03, .10, .74], [.72, .02, .11, .60], [1, ...u.depan]], t); c1.set(...w); tk = lerp(1.2, .8, r); this.pasangRoket(t, c1); } else { Q.multiply(putar(-.10 * r, .06 * r, .50 * r)); G.y -= .05 * r; const w = sampel([[0, ...u.depan], [.20, .02, -.13, -.150], [.30, .03, -.20, -.120], [.46, .14, -.34, -.02], [.62, .04, -.22, -.115], [.74, .0, -.12, -.150], [.80, .0, -.10, -.150], [1, ...u.depan]], t); c1.set(...w); } }
    if (this.tl > .001) { Q.multiply(putar(-this.tl * (bz ? .10 : .022), 0, 0)); G.add(new V3(0, 0, -this.tl * (bz ? .05 : .020)).applyQuaternion(Q)); }
    if (this.gt > 0) kl *= this.poseLempar(R, 1 - this.gt / .62);
    const ex = new V3(1, 0, 0).applyQuaternion(Q), cr = new V3(0, -.050, -.014).applyQuaternion(Q).add(G), ca = genggam(R, 0, cr, ex, new V3(0, .94, .34).applyQuaternion(Q), new V3(-.62, -.86, -.30), sstep(0, .34, this.ab), 1.25); G.add(ca.sub(cr));
    if (kl > .01) genggam(R, 1, c1.applyQuaternion(Q).add(G), ex, new V3(0, .95, .30).applyQuaternion(Q), new V3(.50, -.90, .05), kl * sstep(.45, 1, this.ab), tk); if (this.granatTangan?.visible) this.granatTangan.position.copy(kepalan(R, 1));
  }
  /** lengan kiri melempar granat; mengembalikan sisa kadar tangan kiri di senjata */
  poseLempar(R, t) {
    const k = sstep(0, .16, t) * (1 - sstep(.74, 1, t)), w = sampel([[0, .20, 1.10, .18], [.26, .40, 1.46, -.20], [.46, .24, 1.78, .30], [.62, .12, 1.36, .50], [1, .12, 1.10, .30]], t), a = R.g[2]; genggam(R, 1, R.titik(2, ...w), new V3(1, 0, 0).applyQuaternion(a), new V3(-.2, .5, .8).applyQuaternion(a), new V3(.8, -.5, -.3), k, t < .46 ? 1 : .1);
    if (t < .46) { const m = this.granatTangan ||= (() => { const q = new THREE.Mesh(jalaAlat('granat'), this.mat); this.P.m.mesh.add(q); return q; })(); if (m.parent !== this.P.m.mesh) this.P.m.mesh.add(m); m.visible = true; } return 1 - k;
  }
  /** roket cadangan di tangan kiri saat basoka diisi */
  pasangRoket(t, c) { const m = this.roketTangan ||= (() => { const q = new THREE.Mesh(jalaAlat('roket'), this.mat); this.benda.add(q); return q; })(); m.visible = t > .24 && t < .74; m.position.set(lerp(c.x, 0, sstep(.46, .56, t)), lerp(c.y, .125, sstep(.46, .56, t)), c.z - .02); m.rotation.set(lerp(-.9, 0, sstep(.24, .5, t)), 0, 0); }
  poseBilah(R, o, dt) {
    const s = this.srg, e = halus(this.an); if (s) { const f = sampel(s.K, s.t); for (let i = 0; i < 12; i++) this.F[i] = f[i]; } else for (let i = 0; i < 12; i++) this.F[i] = damp(this.F[i], SIAGA[i], 9, dt); const F = this.F, yl = this.yl, qy = putar(0, yl), am = sstep(0, 1, this.ab), tw = clamp(yl + F[9], -1.35, 1.35) * e;
    R.put(1, F[10] * .45 * e, tw * .45); R.put(2, F[10] * .55 * e, tw * .55); R.hitung(1, 13); this.kepala(R, putar(-.02, yl, 0), e * .9, 0, 0);
    // bilah: sumbu z alat = arah bilah, -y = mata bilah
    const d = new V3(F[3], F[4], F[5]).normalize(), m = new V3(-F[6], -F[7], -F[8]); m.addScaledVector(d, -m.dot(d)).normalize(); const x = new V3().crossVectors(m, d), W = new Q4().setFromRotationMatrix(bM.makeBasis(x, m, d)).premultiply(qy), dy = R.p[2].y - 1.20, C = new V3(F[0], F[1] + dy, F[2]).applyQuaternion(qy); C.x += R.p[0].x; C.z += R.p[0].z * .5;
    R.put(11, .34 * (1 - e), 0, 0); R.hitung(11, 13); if (am < 1) { const a = 1 - am; C.lerp(R.titik(2, .10, 1.02, .16), a); W.slerp(R.g[2].clone().multiply(putar(.5, 2.5, 0)), a); } const k = Math.max(e, 1 - am); genggam(R, 0, C, new V3(1, 0, 0).applyQuaternion(W), new V3(0, 0, 1).applyQuaternion(W), new V3(-.62, -.72, -.32).applyQuaternion(qy), k, 1.25, this.gp); if (k < .99) { R.q[12].setFromAxisAngle(Z, 1.25); R.hitung(12, 13); }
    this.gq.copy(R.g[11]); const kk = F[11] * e; if (kk > .02) genggam(R, 1, new V3(0, 0, -.098).applyQuaternion(this.gq).add(this.gp), new V3(1, 0, 0).applyQuaternion(this.gq), new V3(0, 0, 1).applyQuaternion(this.gq), new V3(.6, -.8, -.2).applyQuaternion(qy), kk, 1.2);
  }

  // ---------- menembak: setelah badan bergerak, dari mulut laras yang sebenarnya ----------
  tembak(dt) {
    const k = this.kini, siap = this.an > .86 && this.mt <= 0 && this.gt <= 0 && this.ab >= 1; if (this.D.bilah) { this.ayun(dt); return; }
    if (this.mt > 0) { const D = this.D, a = 1 - this.mt / D.muat; this.mt -= dt; const b = 1 - this.mt / D.muat; for (const [w, n] of k === 'basoka' ? [[.30, 'kain'], [.60, 'magasin'], [.74, 'kunci']] : [[.18, 'magasin'], [.72, 'magasin'], [.86, 'kunci']]) if (a < w && b >= w) this.sfx.play(n, 0, .8); if (this.mt <= 0) { this.mt = 0; this.kosong = 0; if (k === 'senapan') this.pl = D.isi; } }
    if (this.gt > 0) { const a = this.gt; this.gt -= dt; if (a > .335 && this.gt <= .335) this.lepasGranat(); }
    if (k === 'senapan') { if (this.tekan && siap && this.cd <= 0) { if (this.pl > 0) this.letus(); else this.isiUlang(); } if (this.pl <= 0 && !this.mt && this.cd < -.12) this.isiUlang(); }
    else if (k === 'laser') this.sorot(dt, siap); else if (this.D.langit) { this.mat.u.uNyala.value.setRGB(...LANGIT[k].w).multiplyScalar(1.9); if (this.tekan && siap && this.cd <= 0) { this.cd = this.D.jeda; const M = this.titik(UKUR[k].mulut), h = this.bidikan(this.bidik ? .0012 : .005, M, 700); this.hentak(k === 'karabin' ? .7 : 1.5, k === 'karabin' ? .004 : .016); this.gentar(M, 42); this.G.langit.tembakTangan(M, h.p.clone()); } } else if (this.tekan && siap && this.cd <= 0) this.luncur(0);
  }
  isiUlang() { if (this.mt > 0 || this.pl >= DATA.senapan.isi) return; this.mt = DATA.senapan.muat; this.lepasBidik = 0; }
  hentak(k, putaran) { this.tl = Math.min(1.6, this.tl + k); const c = this.P.cam, q = this.bidik ? .62 : 1; c.pitch = clamp(c.pitch - putaran * q, -1.25, 1.35); c.yaw += rnd(-.45, .45) * putaran * q; }
  letus() {
    const P = this.P, fx = this.fx, M = this.titik(UKUR.senapan.mulut); this.cd = DATA.senapan.jeda; this.pl--; const h = this.bidikan(this.bidik ? .0016 : .0075 + Math.min(.006, P.spd * .0012), M), d = h.d; this.hentak(.62, .0042); this.sfx.play('senapan'); this.kilas.add(M, d, h.t, 420, [1, .62, .22]); this.env.boom(M, .0011, [1, .72, .36]);
    fx.add(KILAT, M.x, M.y, M.z, 0, 0, 0, .05, .16, .30, 1, .78, .42, .9); for (let i = 0; i < 2; i++) { const v = rnd(3, 10); fx.add(API, M.x, M.y, M.z, d.x * v, d.y * v, d.z * v, rnd(.03, .06), .05, .12, 1, 1, 1, 1); } fx.add(ASAP, M.x, M.y, M.z, d.x * 1.6 + rnd(-.3, .3), d.y * 1.6 + .3, d.z * 1.6 + rnd(-.3, .3), rnd(.5, .9), .05, .34, .62, .62, .62, .13);
    const q = this.titik(UKUR.senapan.buang), kn = new V3(-1, 0, 0).applyQuaternion(this.benda.getWorldQuaternion(new Q4())); this.selongsong(q, kn.multiplyScalar(rnd(1.7, 2.6)).add(P.vel).add(new V3(0, rnd(1.2, 2), 0))); this.gentar(M, 42); if (h.j) P.later(h.t / 420, () => this.tumbuk(h, d));
  }
  /** peluru senapan mengenai sesuatu */
  tumbuk(h, d) {
    const { p, n, j } = h, fx = this.fx, dk = this.env.cam.position.distanceTo(p); if (j === 7) return this.lukaMobil(h.c, p, n, 1); if (j === 8) return this.G.luka.serang(h.o, 2.4, p); if (j === 2) { fx.splash(p.x, p.z, .38, .3, p.y); this.sfx.play('percik', dk); return; } if (j > 4) { this.bunga(p, n, 5); this.sfx.play('desing', dk); if (j === 5) this.P.sea.hitShips(p, .8, .05, fx); return; }
    this.gentar(p, 16); const kaca = j === 3 && this.G.city.kaca(h.ob, p.x, p.y, p.z) && Math.random() < .8, w = j === 1 ? this.warnaTanah(p) : [.66, .62, .55]; for (let i = 0; i < 2; i++) { const v = rnd(.6, 2.2); fx.add(DEBU, p.x, p.y, p.z, n.x * v + rnd(-.4, .4), n.y * v + rnd(.1, .6), n.z * v + rnd(-.4, .4), rnd(.4, .9), .05, rnd(.22, .42), ...w, .36); }
    if (kaca) { const g = lerp(1, .22, U.uNight.value); for (let i = 0; i < 3; i++) fx.add(BUNGA, p.x, p.y, p.z, n.x * rnd(1, 4) + rnd(-1.4, 1.4), rnd(-.5, 2), n.z * rnd(1, 4) + rnd(-1.4, 1.4), rnd(.4, .9), rnd(.010, .020), .008, .62 * g, .78 * g, .92 * g); fx.beling(p.x + n.x * .05, p.y, p.z + n.z * .05, 7, 1.5, .075, .06, n); this.sfx.play('pecah', dk); this.bekas.tempel(p, n, KACA, rnd(.5, .85)); } else { fx.chunks(p.x + n.x * .05, p.y + n.y * .05, p.z + n.z * .05, 2, 2.4, .035); this.bekas.tempel(p, n, PELURU, rnd(.11, .17)); this.sfx.play(Math.random() < .3 ? 'desing' : 'tek', dk); }
  }
  warnaTanah(p) { const k = this.fx.bahan?.(p.x, p.z, 4)?.(p.x, p.z); return k === 2 ? [.30, .24, .15] : k === 1 ? [.34, .34, .35] : [.60, .57, .52]; }
  bunga(p, n, k, w = [1, .74, .36]) { for (let i = 0; i < k; i++) this.fx.add(BUNGA, p.x, p.y, p.z, n.x * rnd(1, 6) + rnd(-2.2, 2.2), n.y * rnd(1, 5) + rnd(-.4, 3), n.z * rnd(1, 6) + rnd(-2.2, 2.2), rnd(.16, .5), .035, .015, ...w); this.fx.add(KILAT, p.x, p.y, p.z, 0, 0, 0, .05, .10, .26, 1, .8, .5, .8); }
  /** kendaraan yang kena: pengemudi kabur, lalu mesin berasap, akhirnya meledak */
  lukaMobil(c, p, n, k) {
    const G = this.G, dk = this.env.cam.position.distanceTo(p); this.bunga(p, n, 4); if (k < .5) { if (Math.random() < .3) this.sfx.play('desing', dk); } else this.sfx.play('tek', dk, 1.3); if (c.st === 1 || c.st === 5) return; c.lk = (c.lk || 0) + k; const R = RAGAM[c.g], tahan = R.k === 5 ? 9 : R.berat > 3 ? 40 : 24;
    if (c.st === 0 && c.lk > 1.5) { c.st = 3; c.t = 0; c.v = 0; c.px = c.sl || 0; c.pz = 0; G.ppl.eject(c, R.k === 3 ? 5 : R.k === 5 ? 1 : 1 + (Math.random() * 2 | 0)); this.sfx.play('decit', dk); } if (c.lk > tahan * .5 && !c.bs && c.st !== 2) { c.bs = 1; this.asap.push([c, 14]); } if (c.lk > tahan && c.st !== 2) { c.lk = 0; const q = new V3(c.x, c.y + .8, c.z); G.traffic.hit(q, 1.4, .62); this.fx.boom(q, 2.6, .7, undefined, .3); this.sfx.play('explode', dk); this.city.stat.rp += 2.3e8; this.city.stat.mobil = (this.city.stat.mobil || 0) + 1; }
  }
  /** orang di sekitar p kaget lalu lari */
  gentar(p, r) { if ((this.gT || 0) > U.uTime.value) return; this.gT = U.uTime.value + .2; this.G.ppl.kaget(p, r); }

  // ---------- laser ----------
  sorot(dt, siap) {
    const P = this.P, fx = this.fx; if (this.sinarT > 0) this.sinarT -= dt; const penuh = this.sinarT > 0 && this.sinarT < .95, on = siap && !this.panas && (this.tekan || penuh); this.pn = clamp(this.pn + dt * (on ? penuh ? .1 : .21 : -.34), 0, 1); if (this.pn >= 1) { this.panas = 1; this.sfx.play('uap'); } if (this.panas && this.pn < .32) this.panas = 0; this.mat.u.uPanas.value = damp(this.mat.u.uPanas.value, on ? Math.max(.35, this.pn) : this.pn * .8, 6, dt); if (this.panas && Math.random() < dt * 14) { const q = this.titik([rnd(-.02, .02), .09, rnd(.35, .5)]); fx.add(UAP, q.x, q.y, q.z, 0, .8, 0, .9, .03, .3, .9, .9, .92, .3); }
    this.mat.u.uNyala.value.setRGB(.10, 1.5, 2.1); if (!on) { this.garis(null); return; } const M = this.titik(UKUR.laser.mulut), h = this.bidikan(0, M, 700), k = penuh ? 1 : 0; this.garis(M, h.p, h.t, k); this.hentak(dt * (penuh ? 3 : 1.4), dt * (penuh ? .05 : .010)); if ((this.lt = (this.lt || 0) - dt) < 0) { this.lt = .09; this.sfx.play('laras', 0, k ? 1.5 : 1); } this.env.boom(M, .0005, [.25, .8, 1]); this.gentar(M, 30); if (!h.j) return;
    const { p, n, j } = h; this.env.boom(h.p.clone().addScaledVector(h.n, .8), .0007 + k * .003, [1, .55, .25]); if ((this.st = (this.st || 0) - dt) > 0) return; this.st = .06; const dk = this.env.cam.position.distanceTo(p);
    if (j === 2) { fx.uap(p, 1, 2 + k * 5); return; } fx.add(KILAT, p.x + n.x * .05, p.y + n.y * .05, p.z + n.z * .05, 0, 0, 0, .09, .22 + k, .5 + k * 2, .55, .85, 1, .9); this.bunga(p, n, 2 + k * 6, [1, .62, .28]); fx.add(ASAP, p.x, p.y, p.z, n.x * .8, .9, n.z * .8, rnd(.8, 1.8), .08 + k * .4, .6 + k * 1.6, .22, .21, .2, .45);
    if (j === 8) this.G.luka.serang(h.o, k ? 2.6 : .95, p); else if (j === 7) this.lukaMobil(h.c, p, n, k ? 6 : .55); else { if (j !== 5 && j !== 6 && (!this.lp || this.lp.distanceTo(p) > .10 + k * .3)) { this.lp = p.clone(); this.bekas.tempel(p, n, LELEH, k ? rnd(1.2, 1.7) : rnd(.20, .30)); } if ((this.lh = (this.lh || 0) - .06) <= 0) { this.lh = k ? .06 : .18; if (j !== 1 || k) P.hit(p, k ? 2.6 : 1.15, k ? .55 : .24, h.d, { low: k ? 1 : 0 }); if (j === 4) fx.fire(p.x, p.y, p.z, .5 + k, .3); } } if (Math.random() < .2) this.sfx.play('crumble', dk, .25 + k * .5);
  }
  sinarPenuh() { if (this.panas || this.pn > .55 || this.sinarT > 0 || !this.P.can('e', 6, 25)) return; this.sinarT = 1.45; this.pn += .3; this.sg = 2; this.sfx.play('isi', 0, .45); }
  /** sinar laser dari a ke b; k 1 = sinar penuh */
  garis(a, b, L, k) {
    let m = this.bl; if (!a) { if (m) m.visible = false; return; }
    if (!m) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); m = this.bl = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, a: { value: new V3() }, b: { value: new V3() }, w: { value: .03 }, c: { value: new THREE.Color(.10, .62, 1) } }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'uniform vec3 a,b;uniform float w;varying vec2 q;varying float s;void main(){vec3 p=mix(a,b,position.y),d=normalize(b-a),v=cameraPosition-p;float l=length(v);vec3 e=normalize(cross(d,v));q=vec2(position.x,position.y*distance(a,b));float r=max(w,l*.0030);s=r/w;gl_Position=projectionMatrix*viewMatrix*vec4(p+e*position.x*r,1.);}', fragmentShader: 'uniform vec3 c;uniform float uTime;varying vec2 q;varying float s;void main(){float f=1.-abs(q.x),d=.82+.18*sin(q.y*7.-uTime*90.);gl_FragColor=vec4((c*(pow(f,1.6)*1.5)+vec3(.75,1.,1.)*pow(f,7.)*3.2)*d,1.);}' })); m.frustumCulled = false; m.renderOrder = 19; this.env.scene.add(m); }
    m.visible = true; const u = m.material.uniforms; u.a.value.copy(a); u.b.value.copy(b); u.w.value = (k ? .19 : .034) * (.88 + .24 * Math.random());
  }

  // ---------- basoka dan granat ----------
  luncur(pelacak) {
    if (this.kini !== 'basoka' || this.mt > 0 || this.an < .8 && !pelacak) return; let tg = null; if (pelacak) { tg = this.sasaran(); if (!tg) { this.G.ui.toast('Belum ada sasaran', 'Arahkan bidikan ke kendaraan, pesawat, atau kapal'); return; } if (this.an < .8) { this.sg = 2; this.P.later(.22, () => this.luncur(1)); return; } }
    const P = this.P, fx = this.fx, M = this.titik(UKUR.basoka.mulut), B = this.titik(UKUR.basoka.belakang), h = this.bidikan(.002, M, 1200), d = h.d; this.kosong = 1; this.mt = DATA.basoka.muat; this.lepasBidik = 0; this.cd = .3; this.hentak(1.4, .030); P.shake = Math.max(P.shake, .30); this.sfx.play('peluncur'); this.gentar(M, 90);
    let m = this.roket.find((r) => !r.on); if (!m) { m = { M: new THREE.Mesh(jalaAlat('roket'), this.mat), p: new V3(), v: new V3() }; m.M.castShadow = true; this.env.scene.add(m.M); this.roket.push(m); } m.on = 1; m.t = 0; m.p.copy(M); m.v.copy(d).multiplyScalar(42); m.tg = tg; m.l0 = undefined; m.ps = 0; m.d = d.clone(); m.M.visible = true;
    fx.add(KILAT, M.x, M.y, M.z, 0, 0, 0, .09, .5, 1.1, 1, .72, .4, 1); this.env.boom(M, .004, [1, .66, .34]); for (let i = 0; i < 7; i++) { const v = rnd(4, 15); fx.add(i < 3 ? API : ASAP, B.x, B.y, B.z, -d.x * v + rnd(-1.6, 1.6), -d.y * v - rnd(0, 2.4), -d.z * v + rnd(-1.6, 1.6), i < 3 ? rnd(.05, .10) : rnd(.6, 1.3), i < 3 ? .10 : .16, i < 3 ? .32 : rnd(.8, 1.5), .74, .72, .70, i < 3 ? .8 : .26); } if (P.pos.y - (P.floor ?? 0) < .6) fx.dust(B.x - d.x, P.pos.y + .1, B.z - d.z, .8, .5, this.warnaTanah(B));
  }
  /** kendaraan, pesawat, atau kapal yang paling dekat dengan titik bidik */
  /** kendaraan, pesawat, atau kapal yang paling dekat dengan titik bidik dan tidak terhalang */
  sasaran() { const [o, d] = this.P.aimRay(), q = new V3(), L = []; const uji = (c, y, max) => { q.set(c.x - o.x, c.y + y - o.y, c.z - o.z); const l = q.length(); if (l < 8 || l > max) return; const a = Math.acos(clamp(q.dot(d) / l, -1, 1)) * (1 + l * .0022); if (a < .16) L.push({ c, y, a, l, q: q.clone().multiplyScalar(1 / l) }); }; for (const c of this.G.traffic.cars) if (c.st !== 2 && c.a !== undefined) uji(c, .8, 420); for (const c of this.G.udara.L) if (c.st !== 'lewat' && c.st !== 'rongsok' && !c.hilang) uji(c, 2, 1600); for (const c of this.G.laut.L) if (c.st !== 'tidur' && c.st !== 'karam') uji(c, 1.5, 900); L.sort((a, b) => a.a - b.a); const m = this.mula(o, d); for (const b of L.slice(0, 6)) { const h = this.sinar(o, b.q, b.l - 3, m); if (!h.j || h.c === b.c || h.j === 5) return b; } return null; }
  lemparGranat() { const P = this.P; if (this.gt > 0 || this.mt > 0 || !P.can('q', 3)) return; this.gt = .62; this.sg = Math.max(this.sg, .7); this.sfx.play('kunci', 0, .5); }
  lepasGranat() {
    const P = this.P, [, d] = P.aimRay(), a = this.granatTangan?.visible ? this.granatTangan.getWorldPosition(new V3()) : P.pos.clone().add(new V3(0, 1.7, 0)); let g = this.granat.find((r) => !r.on); if (!g) { g = { M: new THREE.Mesh(jalaAlat('granat'), this.mat), v: new V3() }; g.M.castShadow = true; this.env.scene.add(g.M); this.granat.push(g); } g.on = 1; g.t = 1.9; Object.assign(g, { x: a.x, y: a.y, z: a.z, vx: d.x * 17 + P.vel.x * .6, vy: d.y * 17 + 4.6, vz: d.z * 17 + P.vel.z * .6 }); g.M.visible = true; this.sfx.play('whoosh', 0, .5);
  }
  meledak(p, r, k, d) { const P = this.P, l = p.distanceTo(P.pos), dk = this.env.cam.position.distanceTo(p); P.hit(p, r, k, d, { luka: r > 6 ? 30 : 24 }); this.fx.boom(p, r * .72, 1, undefined, .2); this.fx.chunks(p.x, p.y, p.z, 9, 11, .35); this.sfx.play('explode', dk); P.shake = Math.max(P.shake, 1.1 / (1 + l * .06)); this.bk?.hapus(p, r * 1.2); if (l < r + 1 && !P.stir && P.manusia) { const a = P.pos.clone().sub(p).setY(0).normalize(), f = 1.2 - l / (r + 1); P.vel.addScaledVector(a, f * 11); P.vel.y = Math.max(P.vel.y, f * 6.5); P.pos.y += .05; P.mode = 'air'; } }

  // ---------- pedang ----------
  jurus(n) {
    const P = this.P, s = this.srg; if (!this.D?.bilah || this.ab < .7 || s && s.t < s.J.T * .52 || P.on.show?.()) return; if (n === 'putar' && !P.can('q', 2.2, 12) || n === 'belah' && (P.mode !== 'ground' || !P.can('e', 4, 22)) || n === 'tusuk' && !P.can('t', .9, 8)) return; const J = JURUS[n], K = [[0, ...this.F], ...J.K]; this.srg = { n, J, K, t: 0, y0: P.yaw }; if (n.startsWith('tebas')) this.combo++; else this.combo = 0; this.antre = 0; this.kn.clear(); this.B0 = null; this.sg = 1.6; this.an = Math.max(this.an, .6); P.m.nyawa?.entak(1.4); P.later(J.a[0] * .7, () => this.sfx.play(n === 'belah' ? 'whoosh' : 'tebas', 0, n === 'putar' ? 1.2 : 1)); if (n === 'belah') { P.vel.y = 6.6; P.mode = 'air'; P.jl = true; }
  }
  ayun(dt) {
    const P = this.P, s = this.srg, tr = this.tr ||= (() => { const q = this.fx.trail(24), m = q.m.material; m.uniforms.c.value.setRGB(.12, .15, .19); m.vertexShader = 'attribute float al;varying float a,e;void main(){a=al;e=mod(float(gl_VertexID),2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'; m.fragmentShader = 'varying float a,e;uniform vec3 c;void main(){float t=e*e;gl_FragColor=vec4(c*a*a*(t*1.5+smoothstep(.80,.985,e)*6.*a),1.);}'; return q; })(); tr.on = 0; this.dash = null; if (!s) return; const t0 = s.t, J = s.J, [a, b] = J.a; s.t += dt; const [, ad] = P.aimRay(), f = new V3(ad.x, 0, ad.z).normalize();
    if (s.n === 'tusuk' && s.t > a - .02 && s.t < b - .06) this.dash = f.multiplyScalar(13.5); if (s.n === 'belah' && s.t < .5) this.dash = f.multiplyScalar(5.5); if (J.K.length < 6 && s.n[0] === 't' && s.n !== 'tusuk' && s.t > a - .04 && s.t < b && P.mode === 'ground' && !P.key.s) this.dash = f.multiplyScalar(2.6); if (s.n === 'putar' && s.t > .12 && s.t < .56) P.yaw += dt * 2 * PI / .44;
    if (s.t >= a && t0 < b) { const A = this.titik(UKUR.pedang.pangkal), B = this.titik(UKUR.pedang.ujung); tr.on = 1; tr.a = A.clone().lerp(B, .35); tr.b = B; this.sayat(s, A, B); } if (s.n === 'belah' && t0 < .60 && s.t >= .60) this.belahTanah(f);
    if (s.t >= J.T * (this.antre ? .56 : 1)) { const l = this.antre; this.srg = null; this.antre = 0; if (l) { this.F.length = 12; this.jurus('tebas' + (1 + this.combo % 3)); } else if (s.n.startsWith('tebas')) this.cbT = U.uTime.value; } if (!this.srg && this.combo && U.uTime.value - (this.cbT || 0) > .8) this.combo = 0;
  }
  /** bilah melintas: apa pun di sepanjang bilah tersayat sekali tiap ayunan */
  sayat(s, A, B) {
    const P = this.P, G = this.G, kn = this.kn, d = B.clone().sub(A), L = d.length(); d.normalize(); const B0 = this.B0; this.B0 = B.clone(); if (!B0) return; const gerak = B.clone().sub(B0); if (gerak.lengthSq() < 1e-6) return; gerak.normalize(); for (const r of [L, L * .55]) for (const [x, z, l] of this.city.tebang(A.x + d.x * r, A.z + d.z * r, .55, gerak, A.y + d.y * r)) { this.fx.dust(x, 1, z, .8, .6, l ? undefined : [.36, .42, .2]); this.sfx.play(l ? 'tek' : 'crumble', 4, .8); }
    const h = this.sinar(A, d, L); this.gentar(A, 14); if (!h.j || h.j === 2) return; const { p, n, j } = h; if (j === 8) { if (kn.has(h.o)) return; kn.add(h.o); this.bunga(p, n, 14); this.G.luka.serang(h.o, s.n === 'belah' ? 18 : 10, p); this.sfx.play('beradu', 0); P.shake = Math.max(P.shake, .12); return; } if (j === 7) { if (kn.has(h.c)) return; kn.add(h.c); this.bunga(p, n, 14); this.lukaMobil(h.c, p, n, s.n === 'belah' ? 14 : 6); this.sfx.play('beradu', 0); P.shake = Math.max(P.shake, .12); h.c.gy = 1; return; }
    if (j > 4) { if (!kn.has(j)) { kn.add(j); this.bunga(p, n, 14); this.sfx.play('beradu', 0); } return; } const k = 'd' + j; this.bunga(p, n, 3); if (kn.has(k)) return; kn.add(k); this.bekas.tempel(p, n, SAYAT, rnd(.6, .95), gerak); this.sfx.play('beradu', 0, .8); for (let i = 0; i < 3; i++) this.fx.add(DEBU, p.x, p.y, p.z, n.x * rnd(.4, 1.4) + rnd(-.5, .5), rnd(-.2, .5), n.z * rnd(.4, 1.4) + rnd(-.5, .5), rnd(.5, 1), .08, rnd(.3, .6), .62, .59, .54, .34); this.fx.chunks(p.x + n.x * .1, p.y, p.z + n.z * .1, 5, 3, .06); P.shake = Math.max(P.shake, .10); if (j === 3) P.hit(p, 1.0, .22, d, { low: 0, dmg: .4 });
  }
  belahTanah(f) { const P = this.P, p = P.pos.clone().addScaledVector(f, .115), C = this.city, g = C.ground(p.x, p.z), q = p.clone().addScaledVector(f, .1); q.y = P.floor ?? g; this.sfx.play('hantam', 0, .7); P.shake = Math.max(P.shake, .45); this.fx.dust(q.x, q.y + .1, q.z, 2, 1.2); this.fx.chunks(q.x, q.y + .2, q.z, 8, 5, .12); this.bunga(q, Y, 16); if (Math.abs(g - q.y) < .4 && g > -.3) { this.fx.belah(q.x, q.z, Math.atan2(f.x, f.z), 9, { s: 1.5, v: 34 }); this.fx.cincin(q.x, g + .2, q.z, 5, .5); } for (let i = 1; i < 4; i++) { const w = q.clone().addScaledVector(f, i * 2.4); P.later(i * .07, () => { this.G.traffic.hit(w, 1.3, .5); C.tebang(w.x, w.z, 1.1, f, w.y); }); } }

  // ---------- benda lepas: selongsong, roket, granat, asap ----------
  selongsong(p, v) { const S = this.sl ||= (() => { const m = new THREE.InstancedMesh(jalaAlat('selongsong'), this.mat, 26); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; const o = new M4().makeScale(0, 0, 0); for (let i = 0; i < 26; i++) m.setMatrixAt(i, o); this.env.scene.add(m); return { m, i: 0, L: [] }; })(); S.L[S.i] = { p: p.clone(), v, q: putar(rnd(6), rnd(6)), w: new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), s: rnd(14, 30), t: 0, n: 0 }; S.i = (S.i + 1) % 26; }
  /** roket, granat, bekas, dan sisa efek tetap berjalan walau pemain berganti karakter */
  update(dt) {
    if (!this.pegang) { this.garis(null); this.benda.visible = false; if (this.tr) this.tr.on = 0; this.P.cam.zum = damp(this.P.cam.zum || 0, 0, 9, dt); } this.kl?.update(); this.bk?.update((x, y, z) => this.isi(x, y, z)); if (this.kini !== 'laser' && this.mat.u.uPanas.value > .001) this.mat.u.uPanas.value = damp(this.mat.u.uPanas.value, 0, 2, dt);
    if (this.sl) { const { m, L } = this.sl; let u = 0; L.forEach((s, i) => { if (!s || s.t > 7) return; s.t += dt; if (s.n < 3) { s.v.y -= 9.8 * dt; s.p.addScaledVector(s.v, dt); s.q.premultiply(bI.setFromAxisAngle(s.w, s.s * dt)); const g = Math.max(this.city.ground(s.p.x, s.p.z), this.P.floor ?? -9) + .006; if (s.p.y < g) { s.p.y = g; if (Math.abs(s.v.y) > .6) { s.v.y *= -.32; s.v.x *= .5; s.v.z *= .5; if (!s.n++) this.sfx.play('denting2', 1.5); } else { s.n = 3; s.q.setFromEuler(new E3(0, rnd(6), 0)); } } } bM.compose(s.p, s.q, bX.setScalar(s.t > 6.9 ? 0 : 1)); m.setMatrixAt(i, bM); u = 1; }); m.visible = !!u; if (u) m.instanceMatrix.needsUpdate = true; }
    for (const r of this.roket) if (r.on) this.gerakRoket(r, dt); for (const g of this.granat) if (g.on) this.gerakGranat(g, dt);
    if (this.asap.length) this.asap = this.asap.filter((a) => { a[1] -= dt; const c = a[0]; if (a[1] <= 0 || c.st === 2 || c.st === 1) { c.bs = 0; return false; } if (Math.random() < dt * 9) { const R = RAGAM[c.g], X = c.x + Math.sin(c.a) * R.l * .7, Q = c.z + Math.cos(c.a) * R.l * .7; this.fx.add(ASAP, X, c.y + R.h * .55, Q, rnd(-.3, .3), rnd(1, 2), rnd(-.3, .3), rnd(1.6, 3), .2, rnd(.9, 1.7), .3, .29, .28, .5); } return true; });
  }
  gerakRoket(r, dt) {
    const fx = this.fx; r.t += dt; const sp = r.tg ? Math.min(82, 40 + r.t * 60) : Math.min(118, 42 + r.t * 170); let dekat = 0; if (r.tg) { const c = r.tg.c, q = bT.set(c.x - r.p.x, c.y + r.tg.y - r.p.y, c.z - r.p.z), l = q.length(); if (c.st === 2 || c.st === 'karam' || c.st === 'rongsok') r.tg = null; else { r.l0 ??= l; dekat = l < 2.4; q.y += Math.min(26, l * .22) * sstep(60, 150, r.l0) * (1 - sstep(.5, 1.1, r.t)); q.normalize(); const a = r.d.angleTo(q), m = (r.t < .1 ? 0 : 5 + r.t * 3) * dt; if (a > 1e-3) r.d.lerp(q, Math.min(1, m / a)).normalize(); } } else r.d.y -= dt * .012; r.v.copy(r.d).multiplyScalar(sp);
    const L = sp * dt, h = this.sinar(r.p, r.d, L); r.p.addScaledVector(r.d, h.j ? h.t : L); for (let s = r.ps; s < L; s += .9) { const x = r.p.x - r.d.x * (L - s + .4), y = r.p.y - r.d.y * (L - s + .4), z = r.p.z - r.d.z * (L - s + .4); fx.add(ASAP, x, y, z, rnd(-.4, .4), rnd(.1, .7), rnd(-.4, .4), rnd(1.4, 2.8), .16, rnd(.8, 1.5), .78, .77, .76, .42); if (r.t < 3) fx.add(API, x, y, z, -r.d.x * 6, -r.d.y * 6, -r.d.z * 6, rnd(.05, .10), .13, .30, 1, 1, 1, 1); } r.ps = .9 - (L - r.ps) % .9; fx.add(KILAT, r.p.x - r.d.x * .3, r.p.y - r.d.y * .3, r.p.z - r.d.z * .3, 0, 0, 0, .04, .3, .4, 1, .7, .4, .9); this.env.boom(r.p, .0025, [1, .6, .3]);
    r.M.position.copy(r.p); r.M.lookAt(bW.copy(r.p).add(r.d)); r.M.rotateZ(r.t * 9); if (h.j || dekat || r.t > 9 || r.p.y > 900) { r.on = 0; r.M.visible = false; if (h.j === 2) { fx.splash(r.p.x, r.p.z, 7, 1.6, r.p.y); this.sfx.play('splash', this.env.cam.position.distanceTo(r.p)); this.P.hit(r.p, 5, .8, r.d); } else if (h.j || dekat) { const q = r.p.clone().addScaledVector(h.n, .15); if (h.j === 1 || h.j === 3 || h.j === 4) this.bekas.tempel(q, h.n, JELAGA, rnd(6, 8)); this.meledak(q, 6.4, 1.1, r.d.clone()); if (h.j === 1) this.bekas.tempel(q, h.n, JELAGA, rnd(6, 8)); } }
  }
  gerakGranat(g, dt) {
    g.t -= dt; const n = 2; for (let i = 0; i < n; i++) { const h = dt / n, py = g.y; g.vy -= 9.8 * h; g.x += g.vx * h; g.y += g.vy * h; g.z += g.vz * h; const k = this.city.benda(g, .05, py); if (k && g.im > 1.4) this.sfx.play('tek', this.env.cam.position.distanceTo(g), .7); const y = Math.max(this.city.ground(g.x, g.z), k === 2 ? g.y : -1e9) + .04; if (g.y <= y) { g.y = y; if (g.vy < -1.2) this.sfx.play('tek', this.env.cam.position.distanceTo(g), .8); g.vy = g.vy < -1 ? -g.vy * .34 : 0; const f = Math.exp(-h * 7); g.vx *= f; g.vz *= f; } }
    g.M.position.set(g.x, g.y, g.z); g.M.rotation.x += Math.hypot(g.vx, g.vz) * dt * 2.2; g.M.rotation.z += dt * 3 * Math.min(1, Math.abs(g.vx)); if (g.t <= 0) { g.on = 0; g.M.visible = false; const p = new V3(g.x, g.y + .2, g.z); this.meledak(p, 5.2, .85, new V3(0, .3, 0)); if (this.city.ground(g.x, g.z) > g.y - .3) this.bekas.tempel(p.setY(g.y - .03), Y, JELAGA, rnd(4, 5)); }
  }
  /** dinding lepas di sekitar p: bekasnya ikut hilang */
  hapus(p, r, tegak) { this.bk?.hapus(p, r, tegak); }
  bersih() { this.bk?.bersih(); for (const r of [...this.roket, ...this.granat]) { r.on = 0; r.M.visible = false; } this.asap = []; }
}
