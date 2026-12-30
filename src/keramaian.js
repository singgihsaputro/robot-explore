// Orang di mana-mana: pedagang kaki lima dengan gerobaknya, orang mengobrol di trotoar, duduk di bangku, berfoto di plaza, dan menunggu di peron.
// Letaknya tetap menurut jalan dan tempatnya. Begitu ada robot mendekat atau ledakan, mereka berdiri lalu lari sebagai warga biasa (people.js).
import * as THREE from 'three';
import { U, std, clamp } from './shared.js';
import { Figuran, acak } from './figuran.js';
import { Isi, M, W } from './perabot.js';
import { TEMPAT } from './kawasan.js';
import { STASIUN } from './petarel.js';
import { PERON, CELAH, TP } from './stasiun.js';
const PI = Math.PI, H2 = PI / 2, hyp = Math.hypot;
/** jarak pandang, orang paling banyak, dan jarak badan halus tiap tingkat */
const BATAS = { ringan: [70, 44, 10], rendah: [95, 80, 14], sedang: [135, 170, 17], tinggi: [175, 270, 26] };
/** gerobak: [tulisan, warna badan, warna atap] */
const DAGANG = [['BAKSO', [.07, .20, .42], [.60, .60, .56]], ['ES CENDOL', [.09, .34, .16], [.66, .58, .20]], ['NASI GORENG', [.46, .06, .05], [.12, .14, .18]], ['SATE', [.42, .27, .06], [.44, .07, .05]], ['BUAH SEGAR', [.60, .58, .52], [.10, .34, .20]], ['GORENGAN', [.50, .24, .05], [.10, .24, .36]]];

function bentukGerobak(j) {
  const [, c, a] = DAGANG[j], I = new Isi(j + 1), r = I.r, roda = (x, z, R) => { for (let i = 0; i < 14; i++) { const u = i / 14 * 2 * PI, v = (i + 1) / 14 * 2 * PI; for (const s of [-1, 1]) for (const [p, q] of [[0, 0], [Math.sin(u), Math.cos(u)], [Math.sin(v), Math.cos(v)]]) I.titik3(x + s * .03, R + p * R, z + q * R, s, 0, 0, W.hitam, 0, 0); for (const [p, q, s] of [[u, 0, -1], [v, 0, -1], [v, 0, 1], [u, 0, -1], [v, 0, 1], [u, 0, 1]]) I.titik3(x + s * .03, R + Math.sin(p) * R, z + Math.cos(p) * R, 0, Math.sin(p), Math.cos(p), W.abuTua, 0, 0); } };
  I.kotak(-.80, .80, .42, .96, -.33, .33, c).kotak(-.86, .86, .96, 1.0, -.38, .38, W.kayuMuda).kotak(-.80, .80, .46, .52, .33, .345, W.putih).kotak(-.80, .80, .86, .92, .33, .345, W.putih); for (const s of [-1, 1]) roda(s * .62, -.1, .30); for (const x of [-.74, .74]) I.kotak(x - .02, x + .02, 0, .42, .24, .28, W.abuTua); for (const x of [-.82, .82]) for (const z of [-.34, .34]) I.kotak(x - .016, x + .016, 1.0, 2.12, z - .016, z + .016, W.putih);
  I.muka([[-1.05, 2.22, -.62], [1.05, 2.22, -.62], [1.05, 2.04, .72], [-1.05, 2.04, .72]], [0, .99, .13], a, M.kain, 0); I.muka([[-1.05, 2.21, -.62], [-1.05, 2.03, .72], [1.05, 2.03, .72], [1.05, 2.21, -.62]], [0, -.99, -.13], a.map((v) => v * .7), M.kain, 0); for (let i = 0; i < 7; i++) I.kotak(-1.05 + i * .3, -1.05 + (i + 1) * .3, 1.88, 2.05, .70, .72, i % 2 ? W.putih : a);
  if (j === 4) { for (let x = -.68; x < .7; x += .17) for (const z of [-.2, 0, .2]) I.bola(x, 1.07 + (z + .2) * -.1, z, .075, [[.60, .10, .05], [.62, .42, .05], [.16, .36, .07], [.58, .24, .04]][Math.floor(r() * 4)], 0, 1, 0, 7); } else { I.kotak(-.72, .02, 1.0, 1.42, -.2, .28, [.44, .52, .54]).kotak(-.74, .04, 1.42, 1.45, -.22, .30, W.baja); I.lembar(-.68, -.02, 1.04, 1.38, .284, [.52, .40, .22], M.barang); I.tabung(.40, 0, 1.0, 1.24, .19, .20, W.baja, 0, 14).tabung(.40, 0, 1.24, 1.27, .21, .19, W.abu, 0, 14); I.tabung(.70, .2, 1.0, 1.16, .04, .035, [.55, .08, .04], 0, 8); }
  I.bola(0, 1.92, .1, .05, [1, .82, .52], M.lampu, 1, 2.6, 6); return { I, jml: I.p.length / 3 };
}

export class Keramaian {
  constructor(G) {
    this.G = G; const env = this.env = G.env, q = Object.keys(BATAS).find((k) => k === G.qn) || 'sedang'; [this.R, this.maks, this.halus] = BATAS[q]; const n = Math.ceil(this.maks / 3); this.dekat = new Figuran(env, env.scene, Math.min(40, n), true); this.jauh = new Figuran(env, env.scene, n, false, .05, q === 'tinggi' ? .035 : .05);
    /** kelompok yang sudah ditata, menurut petak 60 m */
    this.K = new Map(); this.antre = []; this.t = 0; this.tb = 0; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); const L = G.ppl, h = L.hit.bind(L), k = L.kaget.bind(L); L.hit = (p, r, e) => { this.kaget(p, r + 70, r); h(p, r, e); }; L.kaget = (p, r) => { this.kaget(p, r); k(p, r); };
  }
  gerobak() {
    if (this.gb) return this.gb; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const x = cv.getContext('2d'); DAGANG.forEach(([n, c], i) => { x.fillStyle = `rgb(${c.map((v) => Math.round(Math.sqrt(v) * 215)).join()})`; x.fillRect(0, i * 64, 512, 64); x.fillStyle = '#fff3d6'; x.font = '700 46px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 256, i * 64 + 34, 480); }); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const bh = std({ roughness: .7, side: 2 }, { key: 'gerobak', vp: 'attribute vec4 aC;attribute vec2 aU;varying vec4 vC;varying vec2 vU;', vt: 'vC=aC;vU=aU;', fp: 'varying vec4 vC;varying vec2 vU;uniform sampler2D tG;', fc: 'diffuseColor.rgb=vU.x>-.5?texture2D(tG,vU).rgb:vC.rgb;', fe: 'totalEmissiveRadiance+=vC.w>0.?vC.rgb*vC.w*(.25+uNight):diffuseColor.rgb*uNight*.30;' }, { tG: { value: tx } });
    return this.gb = DAGANG.map((_, j) => { const { I, jml } = bentukGerobak(j), p = [...I.p], n = [...I.n], c = [...I.c], u = new Array(jml * 2).fill(-1); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(-.70 + a * 1.4, .55 + b * .28, .347); n.push(0, 0, 1); c.push(1, 1, 1, 0); u.push(a, 1 - (j + 1 - b) * 64 / 384); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('aU', new THREE.Float32BufferAttribute(u, 2)); const m = new THREE.InstancedMesh(g, bh, 24); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = this.env.q.tower >= 10; m.receiveShadow = true; this.env.scene.add(m); return m; });
  }

  // ---------- menata ----------
  /** bolehkah ada yang berdiri di sini: bukan jalan, air, gedung, atau rumah. e: ruas yang trotoarnya dipakai */
  kosong(x, z, r, e) {
    const G = this.G, C = G.city; if (C.sample(x, z)[0] < 6 || C.kali(x, z)?.j || C.ground(x, z) < -.2) return false; if (C.push({ x, y: .1, z }, r, .1, 1.8, .5).length || C.dekPush?.({ x, y: .1, z }, r, .1, 1.8, .5).length || C.pilar?.({ x, y: .1, z }, r, .1).length) return false; let ada = false; C.kotak(x, z, r, () => { ada = true; }); if (ada) return false;
    for (const L of G.traffic.E.values()) for (const q of L) { if (q === e) continue; const k = (q.n >> 1) * 3; if (hyp(q.p[k] - x, q.p[k + 2] - z) > q.len / 2 + 30) continue; for (let i = 0; i < q.n - 1; i++) { const ax = q.p[i * 3], az = q.p[i * 3 + 2], ex = q.p[i * 3 + 3] - ax, ez = q.p[i * 3 + 5] - az, l = ex * ex + ez * ez || 1, t = clamp(((x - ax) * ex + (z - az) * ez) / l, 0, 1); if (hyp(x - ax - ex * t, z - az - ez * t) < q.w / 2 + r * .7) return false; } } return true;
  }
  /** kelompok jenis j di (x, z) menghadap a */
  buat(j, x, z, a, b, y = 0) {
    const g = { x, y, z, a, j, ger: -1, org: [], bangku: 0, b, pergi: 0 }, o = (p, X, Z, h) => { const c = Math.cos(a), s = Math.sin(a), k = g.org.length; g.org.push({ p, x: x + c * X + s * Z, z: z - s * X + c * Z, a: a + h, b: b * 97 + k * 7.31, y }); }, lp = (n) => acak(b, n);
    if (j === 'dagang') { g.ger = Math.floor(lp(1) * DAGANG.length); o(lp(2) < .5 ? 'layan' : 'layanW', .1, -.72, 0); const n = 1 + Math.floor(lp(3) * 3.4); for (let i = 0; i < n; i++) o(['berdiri', 'berdiriW', 'ngobrol', 'ngobrolW', 'lihat'][Math.floor(lp(4 + i) * 5)], -.8 + i * .72 + lp(9 + i) * .2, .95 + lp(14 + i) * .5, PI + (lp(20 + i) - .5) * .7); }
    else if (j === 'ngobrol') { const n = 2 + Math.floor(lp(3) * 2.6), R = .42 + n * .09; for (let i = 0; i < n; i++) { const t = i / n * 2 * PI + lp(5) * 2; o(['ngobrol', 'ngobrolW', 'berdiri', 'berdiriW'][Math.floor(lp(6 + i) * 4)], Math.sin(t) * R, Math.cos(t) * R, t + PI); } }
    else if (j === 'foto') { o('lihat', 0, -1.5, 0); const n = 1 + Math.floor(lp(3) * 3); for (let i = 0; i < n; i++) o(['lambai', 'berdiri', 'berdiriW', 'ngobrolW'][Math.floor(lp(6 + i) * 4)], (i - (n - 1) / 2) * .62, .6 + lp(9 + i) * .2, PI); }
    else if (j === 'peron') o(['berdiri', 'berdiriW', 'lihat', 'ngobrol', 'ngobrolW'][Math.floor(lp(3) * 5)], 0, 0, (lp(4) - .5) * 1.4); else o(['berdiri', 'berdiriW', 'lihat', 'ngobrolW'][Math.floor(lp(3) * 4)], 0, 0, lp(4) * 6.28); return g;
  }
  /** calon tempat di petak (i, j) 60 m: tepi jalan, tempat terkenal, dan peron */
  petak(i, j) {
    const L = [], G = this.G, x0 = i * 60, z0 = j * 60, di = (x, z) => x >= x0 && x < x0 + 60 && z >= z0 && z < z0 + 60, o = {}; for (const E of G.traffic.E.values()) for (const e of E) { if (!G.ppl.ok(e) || e.len < 16) continue; const k = (e.n >> 1) * 3; if (hyp(e.p[k] - x0 - 30, e.p[k + 2] - z0 - 30) > e.len / 2 + 60) continue; const hs = acak(e.p[0] * .13 + e.p[2] * .07, e.len); for (let s = 9 + hs * 9, n = 0; s < e.len - 8; s += 17, n++) { G.traffic.at(e, s, o); if (!di(o.x, o.z)) continue; for (const sd of [1, -1]) { const b = acak(hs * 91 + n, sd * 3.7); if (b > .62) continue; const w = b < .17 ? 2.7 : 1.7 + acak(b, 2) * 1.3, l = sd * (e.w / 2 + w), x = o.x + o.dz * l, z = o.z - o.dx * l, a = Math.atan2(o.dz * sd, -o.dx * sd); L.push({ j: b < .17 ? 'dagang' : b < .40 ? 'ngobrol' : 'sendiri', x, z, a, b: acak(b, 5), e, r: b < .17 ? 1.35 : .8 }); } } }
    for (const t of TEMPAT) { const { x, z } = t; if (!(hyp(x - x0 - 30, z - z0 - 30) < 170)) continue; for (let n = 0; n < 34; n++) { const u = acak(x * .1 + n, 1) * 6.28, d = 12 + Math.sqrt(acak(z * .1 + n, 2)) * 110, X = x + Math.sin(u) * d, Z = z + Math.cos(u) * d, b = acak(n + x * .01, 7); if (di(X, Z)) L.push({ j: b < .16 ? 'dagang' : b < .52 ? 'ngobrol' : b < .80 ? 'foto' : 'sendiri', x: X, z: Z, a: acak(n, 9) * 6.28, b: acak(b, 5), r: 1.5 }); } }
    for (const s of STASIUN) { if (hyp(s.x - x0 - 30, s.z - z0 - 30) > 170 || s.n === 'Blok M') continue; const P = PERON[s.j], c = Math.cos(s.a), q = Math.sin(s.a); for (let n = 0; n < 26; n++) { const sd = n % 2 ? 1 : -1, l = (acak(n + s.x * .01, 3) - .5) * (P.L - 12), m = sd * (s.w / 2 + CELAH + 1.0 + acak(n, 4) * Math.max(.4, P.w - 2.4)), x = s.x + c * m + q * l, z = s.z - q * m + c * l; if (di(x, z)) L.push({ j: 'peron', x, z, y: s.y + TP, a: s.a - sd * H2, b: acak(n + s.z * .01, 6), r: .5 }); } } return L;
  }
  atur(p) {
    const R = this.R, i0 = Math.floor((p.x - R) / 60), i1 = Math.floor((p.x + R) / 60), j0 = Math.floor((p.z - R) / 60), j1 = Math.floor((p.z + R) / 60); for (const [k, q] of this.K) if (hyp(q.x - p.x, q.z - p.z) > R + 130) this.K.delete(k);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i + '_' + j; if (this.K.has(k)) continue; const x = i * 60 + 30, z = j * 60 + 30; if (!this.G.city.siap(x, z, 60)) continue; const q = { x, z, L: [] }; this.K.set(k, q); this.antre.push(...this.petak(i, j).map((c) => [q, c])); }
  }
  /** periksa beberapa calon tiap bingkai supaya tidak tersendat */
  tata(n) { while (n-- > 0 && this.antre.length) { const [q, c] = this.antre.pop(); if (c.y !== undefined) { const h = this.G.city.roof(c.x, c.z, c.y + .6, .7); if (Math.abs(h - c.y) < .5 && !this.G.city.push({ x: c.x, y: c.y, z: c.z }, .3, c.y, c.y + 1.7, .5).length) q.L.push(this.buat('peron', c.x, c.z, c.a, c.b, h)); } else if (!q.L.some((g) => hyp(g.x - c.x, g.z - c.z) < 3.4) && this.kosong(c.x, c.z, c.r, c.e)) q.L.push(this.buat(c.j, c.x, c.z, c.a, c.b)); } }

  // ---------- bahaya ----------
  /** ada yang menakutkan di p: orang dalam jarak r lari; gerobak dalam jarak hancur ikut ringsek */
  kaget(p, r, hancur = 0) { for (const q of this.K.values()) { if (hyp(q.x - p.x, q.z - p.z) > r + 45) continue; for (const g of q.L) { const d = hyp(g.x - p.x, g.z - p.z); if (d < r && !g.pergi) this.bubar(g); if (hancur && g.ger >= 0 && d < hancur + 2 && p.y < 12) this.ringsek(g); } } }
  ringsek(g) { const F = this.G.fx; g.ger = -1; F.dust(g.x, g.y + .6, g.z, 3, .8); F.chunks(g.x, g.y + .5, g.z, .6, 9, .4); }
  bubar(g) { g.pergi = 1; const L = this.G.ppl, A = this.G.ambil; if (hyp(g.x - this.G.P.pos.x, g.z - this.G.P.pos.z) > 150 || g.y > 2) return; for (const o of g.org) { const e = A.jalanDekat(o, 60); if (!e) break; const c = L.add({ e: e.e, s: clamp(e.S, 0, e.e.len), side: acak(o.b) < .5 ? 1 : -1, x: o.x, y: g.y, z: o.z, a: o.a, st: 2, pn: 14 + acak(o.b, 3) * 10 }); if (c) L.rejoin(c); } }
  /** orang dan gerobak menahan badan pemain yang berjalan kaki */
  dorong(p, r, bump) { for (const q of this.K.values()) { if (Math.abs(q.x - p.x) > 36 || Math.abs(q.z - p.z) > 36) continue; for (const g of q.L) { if (Math.abs(p.y - g.y) > 1.6) continue; if (!g.pergi) for (const o of g.org) { const dx = p.x - o.x, dz = p.z - o.z, d = hyp(dx, dz), R = .24 + r; if (d < R && d > .001) bump(dx / d, dz / d, R - d); } if (g.ger < 0) continue; const X0 = p.x - g.x, Z0 = p.z - g.z, c = Math.cos(g.a), s = Math.sin(g.a), X = X0 * c - Z0 * s, Z = X0 * s + Z0 * c, hx = .86 + r, hz = .38 + r; if (Math.abs(X) >= hx || Math.abs(Z) >= hz) continue; const px = hx - Math.abs(X), pz = hz - Math.abs(Z), lx = px < pz ? Math.sign(X || 1) : 0, lz = px < pz ? 0 : Math.sign(Z || 1); bump(lx * c + lz * s, -lx * s + lz * c, Math.min(px, pz)); } } }

  // ---------- tiap bingkai ----------
  update(dt) {
    const G = this.G, P = G.P, p = P.pos; if (U.uSem.value > .5 || G.ppl.sepi || p.y > 420) { if (this.ada) { this.dekat.sembunyi(); this.jauh.sembunyi(); for (const m of this.gb || []) m.visible = false; this.ada = 0; } return; } this.tata(3); if ((this.tb -= dt) < 0) { this.tb = .7; this.atur(p); }
    if ((this.t -= dt) > 0) return; this.t = .2; this.ada = 1; const N = this.dekat, F = this.jauh, L = []; for (const q of this.K.values()) for (const g of q.L) { const d = hyp(g.x - p.x, g.z - p.z); if (d > this.R || Math.abs(g.y - p.y) > 200) continue; if (!P.manusia && !g.pergi && d < 46 && p.y < 40) this.bubar(g); if (!P.manusia && g.ger >= 0 && d < 4.5 && p.y < 3) this.ringsek(g); if (g.pergi && P.manusia && d > 60) g.pergi = 0; L.push([d, g]); } L.sort((a, b) => a[0] - b[0]);
    const T = this.gerobak(); for (const m of T) m.count = 0; N.mulai(); F.mulai(); let n = 0; const jm = G.env.h, k = jm < 5 ? .25 : jm > 22.5 ? .5 : 1; for (const [d, g] of L) { if (g.ger >= 0) { const m = T[g.ger]; if (m.count < 24) { this.M.compose(this.v.set(g.x, g.y, g.z), this.Q.setFromEuler(this.E.set(0, g.a, 0)), this.s); m.setMatrixAt(m.count++, this.M); } } if (g.pergi || g.b > k) continue; for (const o of g.org) { if (n >= this.maks) break; n++; (d < this.halus ? N : F).taruh(o.p, o.x, g.y, o.z, o.a, o.b); } } for (const m of T) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; } N.selesai(); F.selesai(); this.jml = n;
  }
}
