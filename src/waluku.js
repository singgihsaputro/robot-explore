// WALUKU: kapal antarbintang, dinamai dari rasi bajak (Orion) penanda musim tanam di Jawa. Rancangan asli untuk game ini.
// Haluannya terbelah seperti mata bajak, tiga bintang sabuk di punggung, tiga lengkung cahaya mengitari buritan. +X hidung, +Y atas, +Z kanan, satuan meter.
import * as THREE from 'three';
import { U, SEA, clamp, lerp, damp, sstep, rnd, angd } from './shared.js';
import { Modular, easeOutBack } from './rakit.js';
import { luncur } from './kendara.js';
import { A, face, poly, deret, cangkang, bilah, kotak, semburan, RELIEF } from './ubah.js';
import { DUST, FIRE, SMOKE, UAP, KILAT, SPARK, SPRAY } from './fx.js';
const V3 = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, NOL = [0, 0, 0];
export const PALET = [
  ['rangka', '#23272C', .62, .44], ['mutiara', '#E9E8E3', .16, .24], ['grafit', '#3A4048', .55, .36], ['tembaga', '#B4703A', .92, .28], ['baja', '#A9B2B8', .92, .28], ['cahaya', '#D8FBFF', 0, .4, '#4FD6FF'],
  ['kaca', '#0B1218', .10, .04], ['hitam', '#0C0F12', .2, .62], ['nosel', '#5A5048', .92, .36], ['jendela', '#FFF0D0', 0, .4, '#FFC36A'], ['merah', '#FF5A4A', 0, .5, '#FF2A18'], ['hijau', '#7CFFB0', 0, .5, '#18FF70'],
];
const [GR, MU, GF, TB, BJ, CY, KC, HT, NZ, JD, LM, LH] = PALET.map((_, i) => i);
const MAT = { cat: [MU], dasar: GR, aus: .06, ...RELIEF, gl: RELIEF.gl + 'if(k==5){float p=x>9.5?.5+.5*sin(uSeq*6.283-(x-10.)*1.1):1.;g=uGlow*(.55+.9*p)+uPulse*2.4;}if(k==9){g=.55+.8*uNight;}if(k==10||k==11){g=step(.86,fract(uSeq*.5+(k==11?.5:0.)))*3.+.35;}' };
export const SET_WALUKU = { Mutiara: [{ set: 'dasar' }, ['#E9E8E3', '#3A4048', '#B4703A', '#4FD6FF']], Segara: [{ set: 'dasar' }, ['#1E4F63', '#22303A', '#C9A45A', '#6FFFE0']], Lembayung: [{ set: 'dasar' }, ['#4A2E52', '#2A2230', '#D98A5A', '#FF9BE0']] };
export const PART_WALUKU = { badan: 'Badan', haluan: 'Haluan belah', kokpit: 'Anjungan', sayap: 'Sayap', lengkung: 'Tiga lengkung cahaya', mesin: 'Mesin', sabuk: 'Bintang sabuk', kaki: 'Kaki pendarat' };
const Rl = 6.4, Xl = -8.2;
/** jari-jari badan pada x: [atas, samping] */
const BD = [[0, .75, 1.25], [.06, 1.25, 1.95], [.2, 1.78, 2.65], [.38, 2.05, 3.05], [.55, 1.85, 2.7], [.70, 1.42, 2.05], [.82, 1.0, 1.5], [.92, .62, 1.0], [1, .30, .62]];
const jr = (x) => { const v = clamp((x + 13) / 27, 0, 1); let i = 0; while (i < BD.length - 2 && BD[i + 1][0] < v) i++; const k = (v - BD[i][0]) / (BD[i + 1][0] - BD[i][0]); return [lerp(BD[i][1], BD[i + 1][1], k), lerp(BD[i][2], BD[i + 1][2], k)]; };
const D = {
  badan(B) {
    // kulit utama: punggung mutiara, perut grafit, sabuk tembaga di pertemuannya
    cangkang(B, (v, t) => { const a = Math.abs(t); return a > 1.92 ? [GF, 50] : a > 1.80 ? [TB, 0] : a > 1.66 ? [HT, 0] : [MU, a < .9 ? 50 : 51]; }, [-13, 0, 0], [14, 0, 0], BD, -PI, PI, { e: .82, us: [...new Set([...deret(0, .1, 5), ...deret(.1, .9, 34), ...deret(.9, 1, 6)])], nv: 0, th: 0 });
    // garis cahaya di sepanjang lambung
    for (const s of [1, -1]) { for (let i = 0; i < 26; i++) { const x = -9.6 + i * .78, r = jr(x); kotak(B, CY, [x, .06, s * (r[1] * 1.0 + .015)], [.56, .05, .05], NOL, 10 + i * .28); } for (let i = 0; i < 9; i++) { const x = 1.2 + i * .62, r = jr(x); kotak(B, JD, [x, r[0] * .60, s * (r[1] * .84 + .02)], [.30, .13, .05], [s * -.62, 0, 0]); } }
    // parit mesin di perut dan punggung
    for (let i = 0; i < 24; i++) { const x = -11.2 + i * .82, r = jr(x), w = .25 + ((i * 7) % 5) * .07, h = .10 + ((i * 11) % 4) * .05; kotak(B, i % 3 ? GR : BJ, [x, -r[0] * .965 - h * .3, ((i * 5) % 3 - 1) * .34], [.62, h, w * 1.6]); if (i % 4 === 1) B.cyl(BJ, [x - .5, -r[0] - .04, .7], [x + 1.6, -r[0] * .98 - .04, .7], .055, .055, 8).cyl(TB, [x - .5, -r[0] - .04, -.7], [x + 1.6, -r[0] * .98 - .04, -.7], .055, .055, 8); }
    B.loft(GR, [[-12.6, 1.25, .30, .55], [-10, 1.72, .42, .72], [-4, 2.16, .34, .66], [.6, 2.02, .22, .5], [2.2, 1.82, .06, .3]], 14, .7, 51); for (let i = 0; i < 9; i++) kotak(B, i % 2 ? BJ : HT, [-11.6 + i * .42, 1.95 + i * .035, 0], [.16, .10, .9]);
    // pendorong kecil pengatur sikap
    for (const s of [1, -1]) for (const x of [9.4, -10.4]) { const r = jr(x); for (const q of [-.28, .28]) B.prof(NZ, [x + q, r[0] * .5, s * r[1] * .84], [0, .55, s], [[0, .12], [.12, .10], [.2, .15], [.2, .12], [.1, .06], [.1, 0]], 12); kotak(B, GR, [x, r[0] * .46, s * r[1] * .82], [1.0, .08, .34], [s * -.6, 0, 0]); }
    B.cyl(GR, [-2, 2.4, 0], [-3.4, 3.7, 0], .05, .025, 8).cyl(GR, [-1.4, 2.3, .3], [-2.2, 3.0, .3], .04, .02, 8); B.ball(LM, [-3.42, 3.72, 0], .07, 8);
    for (const [x, z] of [[4.6, .9], [4.6, -.9], [-6.6, 1.2], [-6.6, -1.2]]) { const r = jr(x); B.ring(GF, [x, r[0] * .93, z], [0, 1, z * .35], .34, .035, 24, 6); }
  },
  haluan(B) { for (const s of [1, -1]) {
    // dua mata bajak memeluk hidung
    cangkang(B, (v, t) => [Math.abs(t) > 2.0 ? GF : MU, 51], [1.2, -.62, s * 2.62], [18.6, -.95, s * 1.72], [[0, .20, .16], [.10, .58, .34], [.34, .86, .42], [.62, .72, .34], [.84, .42, .22], [1, .05, .05]], -PI, PI, { e: .8, nu: 26, nv: 26, th: 0 });
    for (let i = 0; i < 13; i++) kotak(B, CY, [5.2 + i * .82, -.50 - i * .02, s * (2.62 - (5.2 + i * .82 - 1.2) * .0517 + .34 - i * .012)], [.58, .045, .05], NOL, 14 + i * .28);
    B.cyl(GR, [4.6, -.6, s * 1.2], [5.0, -.7, s * 2.4], .22, .18, 12).cyl(GR, [9.6, -.7, s * .8], [9.9, -.8, s * 2.0], .17, .14, 12).cyl(TB, [16.4, -.92, s * 1.86], [18.0, -.94, s * 1.76], .13, .10, 14).cyl(HT, [18.0, -.94, s * 1.76], [19.1, -.95, s * 1.72], .07, .06, 12).ring(CY, [18.9, -.95, s * 1.72], [1, 0, 0], .085, .022, 18, 6, 3); } },
  kokpit(B) {
    cangkang(B, KC, [4.2, .10, 0], [12.6, -.02, 0], [[0, 1.60, 1.35], [.12, 1.72, 1.42], [.35, 1.60, 1.25], [.65, 1.10, .92], [.88, .66, .62], [1, .42, .42]], -1.02, 1.02, { e: .82, nu: 16, nv: 14, th: .05, rim: TB, edge: GR });
    for (const q of [-1.02, -.35, .35, 1.02]) { const p = [0, .12, .35, .65, .88, 1].map((v, i) => { const R = [[1.60, 1.35], [1.72, 1.42], [1.60, 1.25], [1.10, .92], [.66, .62], [.42, .42]][i], c = Math.cos(q), n = Math.sin(q), e = (w) => Math.sign(w) * Math.abs(w) ** .82; return [4.2 + v * 8.4, .10 - .12 * v + e(c) * R[0] * 1.012, e(n) * R[1] * 1.012]; }); B.hose(GR, p, .045, 22, 6); } },
  sayap(B, s) {
    bilah(B, (u, c) => c < .03 ? [TB, 0] : c > .75 ? [GF, 50] : [MU, 50], [0, -.35, s * 2.3], [0, -.16, s], [0, 1, 0], [[0, 3.6, -8.8, .46, 0], [2.6, -.6, -9.6, .32, 0], [6.6, -5.0, -11.2, .20, 0], [9.6, -8.6, -12.6, .10, 0]], { nu: 6, tip: GF });
    // sirip ujung menekuk ke atas dan ke bawah
    bilah(B, (u, c) => [c < .05 ? TB : MU, 0], [0, -1.86, s * 11.75], [0, 1, s * .30], [0, -.30, s], [[-1.5, -11.0, -13.4, .06, 0], [0, -8.3, -12.7, .13, 0], [3.1, -11.6, -13.9, .05, 0]], { nu: 5, tip: GF });
    for (let i = 0; i < 12; i++) { const u = .8 + i * .68, x = lerp(-9.05, -12.1, u / 9.4) + .35; kotak(B, CY, [x, -.35 - u * .162 + .0, s * (2.3 + u * .987)], [.10, .06, .50], [s * .16, s * -.30, 0], 17 + i * .3); }
    B.cyl(GR, [-1.6, -.95, s * 5.0], [2.0, -.95, s * 5.0], .24, .20, 16).prof(BJ, [2.0, -.95, s * 5.0], [1, 0, 0], [[0, .20], [.1, .16], [1.3, .13], [1.3, .08], [.4, .07], [.4, 0]], 14).ring(CY, [2.2, -.95, s * 5.0], [1, 0, 0], .19, .03, 20, 6, 12); kotak(B, GR, [-.5, -.82, s * 5.0], [1.8, .3, .18]); B.ball(s > 0 ? LH : LM, [-11.9, 1.18, s * 12.72], .09, 10); },
  // satu lengkung: tiga ruas zirah, sisi dalamnya menyala
  lengkung(B) { const b = 1.72, n = 40, P = (a, r, x) => new V3(x, Math.cos(a) * r, Math.sin(a) * r), kul = (mat, F, ex) => { const p = [], T = (a, c, d) => p.push(...a.toArray(), ...c.toArray(), ...d.toArray()); for (let i = 0; i < n; i++) { const a0 = (i / n - .5) * b, a1 = ((i + 1) / n - .5) * b, k = (a) => { const q = Math.min(1, (b / 2 - Math.abs(a)) / .14); return .35 + .65 * Math.sqrt(Math.max(0, q)); }, A0 = F(a0, k(a0)), A1 = F(a1, k(a1)); for (let j = 0; j < A0.length - 1; j++) { T(A0[j], A1[j + 1], A1[j]); T(A0[j], A0[j + 1], A1[j + 1]); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); B.add(g, mat, null, ex); };
    const irisan = (a, k) => [[-.36, 1.05], [.34, 1.25], [.52, .85], [.52, -.7], [.30, -1.15], [-.34, -.95]].map(([r, x]) => P(a, Rl + r * k, Xl + x * k)); kul(MU, irisan, 51); kul(GF, (a, k) => [P(a, Rl - .34 * k, Xl - .95 * k), P(a, Rl - .40 * k, Xl - .55 * k)], 0); kul(CY, (a, k) => [P(a, Rl - .40 * k, Xl - .55 * k), P(a, Rl - .47 * k, Xl), P(a, Rl - .40 * k, Xl + .62 * k)], 12); kul(GF, (a, k) => [P(a, Rl - .40 * k, Xl + .62 * k), P(a, Rl - .36 * k, Xl + 1.05 * k)], 0);
    for (const e of [-1, 1]) { const a = e * b / 2, c = P(a, Rl, Xl); B.ball(TB, c.toArray(), .34, 14); } for (let i = -3; i <= 3; i++) { const a = i * .24, c = P(a, Rl + .53, Xl + .1); B.add(new THREE.BoxGeometry(1.1, .07, .26), i % 2 ? GF : TB, new M4().makeRotationX(a).setPosition(c)); } },
  // gelang diam dan tiang penopang lengkung
  poros(B) { B.ring(GF, [Xl, 0, 0], [1, 0, 0], 5.55, .12, 80, 8).ring(BJ, [Xl + .3, 0, 0], [1, 0, 0], 5.62, .05, 80, 6); for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + PI / 3, c = Math.cos(a), n = Math.sin(a), r = jr(Xl); B.cyl(GR, [Xl - 1.2, c * r[0] * .8, n * r[1] * .8], [Xl, c * 5.5, n * 5.5], .34, .15, 14, .04, .6).cyl(BJ, [Xl + 1.3, c * r[0] * .85, n * r[1] * .85], [Xl + .1, c * 5.4, n * 5.4], .12, .09, 10); kotak(B, CY, [Xl - .4, c * 4.1, n * 4.1], [.10, .10, .10], NOL, 12); } },
  mesin(B) { for (const [y, z, r] of [[.05, 0, .98], [-.12, 1.75, .62], [-.12, -1.75, .62]]) { B.prof(GR, [-11.6, y, z], [-1, 0, 0], [[0, r * .9], [.4, r * 1.12], [1.5, r * 1.06], [1.9, r * 1.14]], 36).prof(NZ, [-13.4, y, z], [-1, 0, 0], [[0, r * 1.12], [.9, r * .92], [.9, r * .82], [.2, r * .74], [.1, 0]], 36).ring(TB, [-13.45, y, z], [1, 0, 0], r * 1.13, .045, 44, 8).ring(CY, [-13.9, y, z], [1, 0, 0], r * .72, .05, 40, 8, 12); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; B.add(new THREE.BoxGeometry(.9, .05, .20), BJ, new M4().makeRotationX(a).setPosition(-13.9, y + Math.cos(a) * r * 1.02, z + Math.sin(a) * r * 1.02)); } B.ball(CY, [-13.5, y, z], r * .34, 16); } },
  sabuk(B) { [[-6.4, 2.62], [-3.6, 2.74], [-.8, 2.62]].forEach(([x, y], i) => { B.prof(GR, [x, y - .72, 0], [0, 1, 0], [[0, .72], [.28, .66], [.42, .54], [.42, 0]], 28).ring(TB, [x, y - .28, 0], [0, 1, 0], .54, .07, 36, 8).ball(CY, [x, y - .10, 0], .44, 24); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; B.hose(BJ, [[x + Math.cos(a) * .56, y - .34, Math.sin(a) * .56], [x + Math.cos(a) * .52, y + .06, Math.sin(a) * .52], [x + Math.cos(a) * .22, y + .33, Math.sin(a) * .22]], .045, 10, 6); } }); },
  kaki(B) { B.cyl(GR, NOL, [.12, -2.05, 0], .19, .15, 14).cyl(BJ, [.08, -1.3, 0], [.16, -2.5, 0], .10, .10, 12).piston([-.75, -.15, 0], [.08, -1.55, 0], .085); B.loft(GF, [[-.62, -2.62, .06, .20], [-.35, -2.56, .12, .36], [.55, -2.56, .12, .36], [.86, -2.62, .06, .20]], 10, .6); kotak(B, HT, [.12, -2.70, 0], [1.2, .06, .6]); },
};
export class Waluku extends Modular {
  constructor(bots, scene) { super(scene, { type: 'waluku', P: PALET, mat: MAT, skala: 1, sets: SET_WALUKU, kitOf: {}, ease: easeOutBack }); this.kapal = 1; this.make(); this.repaint(); }
  useSet(n) { this.pal = [...this.o.sets[n][1]]; this.repaint(); }
  kit(s) { return this.kits[s] ||= []; }
  make() {
    const N = this.n = {}, g = (n, at = NOL) => { const q = new THREE.Group(); q.name = n; q.position.set(...at); q.home = q.position.clone(); (N.badan || this.rig).add(q); N[n] = q; return q; }; g('badan'); this.mesh(N.badan, 'badan', D.badan, NOL); this.mesh(g('haluan'), 'haluan', D.haluan, NOL); this.mesh(g('kokpit'), 'kokpit', D.kokpit, NOL); this.mesh(g('sayapR'), 'sayap', (B) => D.sayap(B, 1), NOL); this.mesh(g('sayapL'), 'sayap', (B) => D.sayap(B, -1), NOL); this.mesh(g('poros'), 'lengkung', D.poros, NOL); this.mesh(g('mesin'), 'mesin', D.mesin, NOL); this.mesh(g('sabuk'), 'sabuk', D.sabuk, NOL);
    this.cincin = [0, 1, 2].map((i) => { const q = g('ring' + i); this.mesh(q, 'lengkung', D.lengkung, NOL); q.a0 = i * 2 * PI / 3; return q; });
    this.kaki = [[8.4, -.9, 0], [-6.2, -1.3, 2.0], [-6.2, -1.3, -2.0]].map((at, i) => { const q = g('kaki' + i, at); this.mesh(q, 'kaki', D.kaki, NOL); return q; });
    this.api = [[.05, 0, .98], [-.12, 1.75, .62], [-.12, -1.75, .62]].map(([y, z, r]) => { const m = semburan('#EAFBFF', '#1E7BFF'); m.position.set(-14.1, y, z); m.r = r; N.badan.add(m); return m; }); this.mz = new THREE.Object3D(); this.mz.position.set(19, -.9, 0); N.badan.add(this.mz); this.ujung = [1, -1].map((s) => { const o = new THREE.Object3D(); o.position.set(19.2, -.95, s * 1.72); N.badan.add(o); return o; }); this.sw3 = 0; this.gir = 1; this.sp = 0; this.dorong = 0;
  }
  repaint() { const k = this.mat.u.uK.value, p = this.pal; k[MU].set(p[0]); k[GF].set(p[1]); k[TB].set(p[2]); k[CY].set(p[3]).lerp(new THREE.Color('#fff'), .6); this.mat.u.uE.value[CY].set(p[3]); this.mat.u.uPal.value[5].set(p[3]); }
  /** s: { r, p: miring dan dongak, ab: tenaga mesin, gir: kaki turun 0..1, cw: lonjakan cahaya } */
  update(dt, s) {
    this.t += dt; const t = this.t, u = this.mat.u, a = this.act; if (a) { a.t += dt; if (a.t > a.dur) this.act = null; } this.exT = damp(this.exT, this.explode, 5, dt); this.pulse = Math.max(0, (this.pulse || 0) - dt * 1.4); this.dorong = damp(this.dorong, s.ab ?? .02, 4, dt); this.gir = damp(this.gir, s.gir ?? 1, 2.4, dt); this.cw = damp(this.cw || 0, s.cw || 0, 3, dt);
    this.sp += dt * (.35 + this.dorong * 1.3 + this.cw * 9); u.uSeq.value = (this.still ? 0 : t * .55 + this.sp * .2) % 100; u.uGlow.value = damp(u.uGlow.value, .85 + this.dorong * .8 + this.cw * 3.4, 6, dt); u.uPulse.value = Math.sin(this.pulse * PI) + this.cw * .8; this.swap(dt);
    const N = this.n, e = this.exT; N.badan.rotation.set(s.r || 0, 0, s.p || 0, 'YZX'); this.cincin.forEach((q, i) => { q.rotation.x = q.a0 + this.sp * (i % 2 ? 1 : 1); const r = q.a0 + this.sp; q.position.set(-e * 5, Math.cos(r) * e * 2.4, Math.sin(r) * e * 2.4); }); for (const [n, v] of [['haluan', [5, -.6, 0]], ['kokpit', [1.5, 2.6, 0]], ['sayapR', [0, -.4, 4]], ['sayapL', [0, -.4, -4]], ['mesin', [-8, 0, 0]], ['poros', [-5, 0, 0]], ['sabuk', [0, 2.2, 0]]]) N[n].position.set(v[0] * e, v[1] * e, v[2] * e);
    this.kaki.forEach((q, i) => { const k = this.gir; q.rotation.z = lerp(i ? 1.62 : -1.62, 0, sstep(0, 1, k)); q.position.copy(q.home); q.position.y += lerp(.9, 0, sstep(.1, .8, k)) - e * 2; q.visible = k > .02 || !!this.view; });
    const ab = this.dorong + this.cw * 1.2; for (const m of this.api) { m.visible = ab > .06 && !this.view; const L = (1.6 + ab * 9) * m.r; m.scale.set(L, m.r * (.72 + .12 * ab), m.r * (.72 + .12 * ab)); m.material.uniforms.a.value = Math.min(1.5, .25 + ab * .9); } this.lihat(s);
  }
}
// ---------- terbang di Jakarta ----------
const arah = (P, p = P.pit || 0) => new V3(Math.sin(P.yaw) * Math.cos(p), Math.sin(p), Math.cos(P.yaw) * Math.cos(p)), kanan = (P) => new V3(-Math.cos(P.yaw), 0, Math.sin(P.yaw));
/** titik-titik uji tabrakan sepanjang badan dan sayap [maju, kanan, atas] */
const UJI = [[18, 0, 0], [10, 0, 0], [0, 0, 1], [-9, 0, 2], [-9, 0, -3], [-10, 9, -1], [-10, -9, -1], [-2, 4, 0], [-2, -4, 0], [-14, 0, 0]];
export const TINGGI = 4.1;
export function kapal(P, dt, ix, iy, bst, diam) {
  const K = P.key, c = P.cam, C = P.city, p = P.pos, v = P.vel, m = P.m; if (P.beamT > 0) P.beamT = 0; majuInti(P, dt);
  if (P.luncur > 0) { P.luncur += dt; bst = true; iy = 1; ix = 0; c.pitch = damp(c.pitch, -1.02, 1.6, dt); P.darat = false; if (K.s || K.x) P.luncur = 0; }
  const naik = (K.space ? 1 : 0) - (K.x || K.control ? 1 : 0), g0 = Math.max(C.ground(p.x, p.z), C.roof(p.x, p.z, p.y, 3) || -99), air = g0 < SEA, fl = Math.max(g0, SEA), rendah = p.y - fl; P.floor = g0; P.roofed = false;
  if (Math.abs(ix) > .05) c.yaw -= ix * .9 * dt; const mendarat = P.darat = !!(P.darat && !iy && naik <= 0 && !bst) || naik < 0 && rendah < 1.4 && !air && v.length() < 14, L0 = P.laju || 0;
  // gas mengikuti ketinggian: pelan di antara gedung, kencang di langit
  const langit = sstep(60, 700, p.y), maks = bst ? lerp(230, 900, langit) : lerp(75, 190, langit), tg = diam || mendarat ? 0 : iy > .05 ? maks * iy : bst ? maks : iy < -.05 ? -28 : 0; P.laju = damp(L0, tg, Math.abs(tg) > Math.abs(L0) ? .85 : 1.5, dt); if (!P.key.w && !bst && Math.abs(P.laju) < .4) P.laju = 0;
  const f1 = 1 - .45 * sstep(200, 800, P.laju), want = clamp(angd(P.yaw, c.yaw) * 2.6, -1.5, 1.5) * f1, maju = sstep(6, 60, Math.abs(P.laju)); P.tr0 = damp(P.tr0 || 0, diam ? 0 : want, 4, dt); if (!diam && !mendarat) P.yaw += P.tr0 * dt; const tp = clamp(-(c.pitch - .12) * 1.15 + naik * .4, -1.1, 1.2) * maju; P.pit = damp(P.pit || 0, tp, 2.4, dt); const d = arah(P);
  const vy = naik * lerp(24, 90, langit) * (1 - maju * .5); P.vz2 = damp(P.vz2 || 0, diam ? 0 : vy, 2.6, dt); v.copy(d).multiplyScalar(P.laju); v.y += P.vz2; if (mendarat) v.y = -Math.min(7, Math.max(0, (p.y - fl - 0) * 1.8)); P.boost = bst; P.en = clamp(P.en + dt * 11, 0, 100);
  // bantalan angkat: menahan jarak dari tanah dan atap
  if (!mendarat && !diam) { const a = fl + (naik < 0 ? 0 : 5); if (p.y < a) v.y += (a - p.y) * 2.4; }
  const n = Math.max(1, Math.min(14, Math.ceil(v.length() * dt / 5))), R = kanan(P); P.serT = (P.serT || 0) - dt; for (let i = 0; i < n && !diam; i++) {
    p.addScaledVector(v, dt / n); for (const [a, b, h] of UJI) { const x = p.x + d.x * a + R.x * b, y = p.y + TINGGI + d.y * a + h, z = p.z + d.z * a + R.z * b, rumah = y < 24 && C.houseAt(x, z, y); if (!C.solid(x, y, z) && !rumah) continue; const q = new V3(x, y, z), L = v.length(); let nx = -d.x, nz = -d.z, dd = 1.2; const H = C.push(q, 2.2, y, y + .6, 0).filter((e) => !e.p.dead)[0]; if (H) { nx = H.nx; nz = H.nz; dd = Math.min(H.d, 4); }
      if (P.serT <= 0) { P.serT = .08; P.hit(q, 7 + L * .012, .7 + L * .004, d); P.fx.sparks(x, y, z, 22, 26, [.7, .9, 1]); P.fx.chunks(x, y, z, 10, 20, 1); P.fx.dust(x, y, z, 6, .8); P.sfx.play('hit'); P.sfx.play('crumble'); P.shake = Math.max(P.shake, .3 + L * .002); if (L > 220) P.fx.boom(q, 7, .7, [.8, .9, 1]); P.m.pulse = .8; }
      if (C.solid(x, y, z)) { p.x += nx * dd; p.z += nz * dd; const k = -(v.x * nx + v.z * nz); if (k > 0) { v.x += nx * k; v.z += nz * k; } P.laju *= L > 220 ? .93 : .8; } else P.laju *= .97; break; } }
  if (p.y < fl) { if (v.y < -9) { P.sfx.play('land', 0, clamp(-v.y / 40, .3, 1)); P.shake = Math.max(P.shake, clamp(-v.y / 50, .1, .8)); P.fx.dust(p.x, fl, p.z, 14, 1); } p.y = fl; P.vz2 = Math.max(0, P.vz2); if (mendarat && P.gir0 !== 1) { P.gir0 = 1; P.sfx.play('land', 60, .5); P.fx.dust(p.x, fl, p.z, 12, .8); } } if (!mendarat) P.gir0 = 0;
  // angin di bawah badan saat rendah
  if (p.y - fl < 26 && !diam && !(mendarat && p.y - fl < .3)) { const k = 1 - (p.y - fl) / 26; for (let i = P.fx.n(dt * 46 * k * (.4 + maju)); i--;) { const e = rnd(6.28), r = rnd(3, 9), x = p.x + Math.cos(e) * r, z = p.z + Math.sin(e) * r, w = rnd(10, 22) * k; if (air) P.fx.add(SPRAY, x, SEA + .3, z, Math.cos(e) * w, rnd(1, 4), Math.sin(e) * w, rnd(.6, 1.3), .5, rnd(1.4, 2.6), .8, .9, 1, .5); else P.fx.add(DUST, x, fl + .4, z, Math.cos(e) * w, rnd(.3, 1.6), Math.sin(e) * w, rnd(.8, 1.8), 1, rnd(3, 5.5), .62, .57, .5, .22 * k); } }
  if (L0 < 343 && P.laju >= 343) { P.env.shock(p.clone(), 10); P.sfx.play('sonik'); P.shake = Math.max(P.shake, .7); P.on.sonik?.(); for (let i = P.fx.n(40); i--;) { const e = rnd(6.28), r = rnd(6, 10); P.fx.add(UAP, p.x + R.x * Math.cos(e) * r, p.y + 4 + Math.sin(e) * r, p.z + R.z * Math.cos(e) * r, d.x * 120 + R.x * Math.cos(e) * 24, d.y * 120 + Math.sin(e) * 24, d.z * 120 + R.z * Math.cos(e) * 24, rnd(.4, .8), 3, rnd(8, 14), .95, .97, 1, .5); } }
  if (p.y > 1900 && !P.gaung) { P.gaung = 1; P.on.angkasa?.('dekat'); } if (p.y < 1500) P.gaung = 0; if (p.y > 2500 && !diam) { P.on.angkasa?.('naik'); return; }
  const bank = clamp(-P.tr0 * .8 * (.35 + .65 * maju), -1.0, 1.0); P.rol = damp(P.rol || 0, bank, 3.4, dt); const at = P.laju > 0 ? 1 : 0, bob = (1 - maju) * (mendarat ? 0 : 1); m.root.position.set(p.x, p.y + TINGGI + Math.sin(U.uTime.value * 1.1) * .22 * bob, p.z); m.root.rotation.set(0, P.yaw, 0); P.mode = mendarat && p.y - fl < .4 ? 'ground' : 'fly';
  m.update(dt, { r: P.rol, p: P.pit + clamp((tg - L0) * .0006, -.05, .05) * bob, ab: diam ? .12 : mendarat ? .02 : clamp(Math.abs(P.laju) / maks * .5 + (bst ? .75 : 0) + (naik > 0 ? .25 : 0) + .12, 0, 1.5) * (at || naik ? 1 : .6), gir: diam || mendarat || rendah < 9 && Math.abs(P.laju) < 20 ? 1 : 0, cw: P.sing > 0 ? .8 : 0 }); P.sing = Math.max(0, (P.sing || 0) - dt); P.jetV = .2 + (bst ? .9 : .35 * maju); P.spd = v.length(); P.wet = false;
  ['L', 'R'].forEach((k, i) => { const t = P.tr[i]; if (P.laju > 140) { t.on = 1; const N = m.n['sayap' + k], s = k === 'R' ? 1 : -1; t.a = N.localToWorld(new V3(-13.4, 1.0, 12.6 * s)); t.b = N.localToWorld(new V3(-13.4, 1.14, 12.66 * s)); } });
}
// ---------- senjata ----------
/** k: 'l' plasma kembar, 'r' torpedo, 'q' inti gravitasi, 'e' meluncur ke angkasa */
export function senjataKapal(P, k) {
  const m = P.m, d = arah(P), W = (o) => o.getWorldPosition(new V3());
  if (k === 'l') { if (!P.can('t', .11)) return; P.gi = 1 - (P.gi || 0); const o = W(m.ujung[P.gi]), a = P.target(1600).sub(o).normalize(); P.fx.shoot(o, a, 900, { w: .42, l: 22, c: [.45, .85, 1], hit: (q, dd) => { P.hit(q, 6.5, .9, dd); P.fx.boom(q, 4.2, .35, [.4, .8, 1]); P.fx.sparks(q.x, q.y, q.z, 14, 24, [.5, .85, 1]); P.fx.chunks(q.x, q.y, q.z, 4, 14, .6); P.sfx.play('crumble', q.distanceTo(P.pos), .7); } }); P.fx.add(KILAT, o.x, o.y, o.z, 0, 0, 0, .07, 1.8, 2.8, .5, .85, 1, .8); P.sfx.play('plasma'); m.pulse = Math.max(m.pulse, .35); }
  if (k === 'r') { if (!P.can('m', .9, 8)) return; const T = P.target(1600); [0, 1].forEach((i) => P.later(i * .16, () => { const o = W(m.ujung[i]).addScaledVector(d, -12); o.y -= 1.4; luncur(P, o, arah(P, (P.pit || 0) - .04), Math.max(120, P.laju + 60), { T: T.clone().add(new V3(rnd(-4, 4), rnd(-3, 3), rnd(-4, 4))), r: 17, k: 2.2, s: 2.6 }); P.sfx.play('rudal'); P.shake = Math.max(P.shake, .25); })); }
  if (k === 'q') { if (!P.can('q', 9, 40)) return; lepasInti(P, W(m.mz), P.target(420)); }
  if (k === 'e') { if (P.luncur > 0) return; P.luncur = .01; m.pulse = 1; P.sfx.play('isi'); P.sfx.play('dash'); P.on.luncur?.(); }
}
/** inti gravitasi: bola gelap yang menyedot puing dan asap, lalu meledak */
function lepasInti(P, o, T) {
  if (!P.inti) { const g = new THREE.SphereGeometry(1, 32, 20), u = { a: { value: 0 }, uTime: U.uTime }, b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x000000 })), h = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v;void main(){v=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*(c+vec4(position.xy*s,s*.12,0.));}', fragmentShader: 'varying vec2 v;uniform float a,uTime;void main(){float r=length(v)*4.2,t=atan(v.y,v.x);if(r>4.2)discard;float e=exp(-pow((r-1.12)/.10,2.))*2.6;float s=.5+.5*sin(t*3.+9./max(r,.4)-uTime*11.);float d=smoothstep(1.,1.25,r)*exp(-(r-1.)*1.15)*(.35+.9*s);float g=smoothstep(1.02,1.2,r);gl_FragColor=vec4((vec3(.55,.85,1.)*e+mix(vec3(1.,.62,.3),vec3(.35,.6,1.),smoothstep(1.,2.6,r))*d*1.7)*a*mix(.0,1.,step(1.,r)+0.*g),1.);}' })); h.scale.setScalar(4.2); h.renderOrder = 8; b.add(h); b.visible = false; b.frustumCulled = h.frustumCulled = false; P.env.scene.add(b); P.inti = { b, u, s: 0 }; }
  const I = P.inti; I.s = 1; I.t = 0; I.p = o; I.T = T; I.d = T.clone().sub(o).normalize(); I.b.visible = true; P.sfx.play('isi'); P.sing = .6; P.m.pulse = 1;
}
function majuInti(P, dt) {
  const I = P.inti; if (!I?.s) return; I.t += dt; const C = P.city, p = I.p;
  if (I.s === 1) { const L = Math.max(230, P.laju + 160) * dt; for (let i = 0; i < 3 && I.s === 1; i++) { p.addScaledVector(I.d, L / 3); if (p.distanceTo(I.T) < 8 || C.solid(p.x, p.y, p.z) || P.G?.luka?.di(p.x, p.y, p.z) || p.y < Math.max(C.ground(p.x, p.z), SEA) + 7 || I.t > 5) { I.s = 2; I.t = 0; p.addScaledVector(I.d, -4); P.sfx.play('beliung', p.distanceTo(P.pos)); } } I.b.scale.setScalar(1.6); I.u.a.value = 1; }
  else if (I.s === 2) { const x = I.t / 2.1, r = 3 + 11 * sstep(0, .8, x); I.b.scale.setScalar(r * (1 - .7 * sstep(.88, 1, x))); I.u.a.value = 1 + x; P.shake = Math.max(P.shake, .35 / (1 + p.distanceTo(P.pos) / 130));
    I.k = (I.k || 0) - dt; if (I.k <= 0) { I.k = .22; for (let i = 0; i < 3; i++) { const a = rnd(6.28), R = rnd(4, 20), q = new V3(p.x + Math.cos(a) * R, Math.max(2, p.y + rnd(-14, 8)), p.z + Math.sin(a) * R); P.hit(q, 8, .55, p.clone().sub(q).normalize()); } }
    for (let i = P.fx.n(dt * 110); i--;) { const a = rnd(6.28), b = rnd(-1, 1), R = rnd(18, 34), c = Math.sqrt(1 - b * b), o = new V3(Math.cos(a) * c, b * .7, Math.sin(a) * c), v = rnd(24, 40); P.fx.add(i % 3 ? DUST : SPARK, p.x + o.x * R, Math.max(1, p.y + o.y * R), p.z + o.z * R, -o.x * v - o.z * 16, -o.y * v, -o.z * v + o.x * 16, rnd(.5, .95), i % 3 ? 2.4 : .3, i % 3 ? .6 : .2, .62, .6, .56, i % 3 ? .4 : .9); }
    if (x >= 1) { I.s = 0; I.b.visible = false; P.hit(p, 30, 3, I.d); P.later(.1, () => P.hit(p, 40, 1.6, I.d)); P.fx.boom(p, 26, 1.1, [.55, .8, 1]); P.fx.wave(p.x, Math.max(C.ground(p.x, p.z), SEA) + 1, p.z, 60, [.6, .9, 1.4], 1); P.fx.chunks(p.x, p.y, p.z, 40, 46, 2); P.env.shock(p.clone(), 16); P.sfx.play('boom', p.distanceTo(P.pos)); P.sfx.play('hantam', p.distanceTo(P.pos)); P.shake = Math.max(P.shake, 1.3 / (1 + p.distanceTo(P.pos) / 160)); } }
}
export function bersihKapal(P) { P.luncur = 0; if (P.inti) { P.inti.s = 0; P.inti.b.visible = false; } }
/** kamera di belakang kapal, menjauh saat kencang */
export function kameraKapal(P, dt) {
  const c = P.cam, p = P.pos, cam = P.env.cam, C = P.city, cp = Math.cos(c.pitch), d = new V3(-Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp), k = sstep(40, 700, P.spd || 0), por = cam.aspect < 1 ? 1.35 : 1, D0 = (46 + 16 * k) * c.z * por; c.dist = damp(c.dist, D0, 3, dt); const t = new V3(p.x, p.y + TINGGI + 3.4, p.z); c.t ||= t.clone(); if (c.snap || c.t.distanceTo(t) > 90) { c.t.copy(t); c.cur = c.dist = D0; c.snap = 0; } else c.t.lerp(t, 1 - Math.exp(-dt * lerp(12, 26, k))); c.nk = 0;
  let L = c.dist; for (let s = 12; s < c.dist; s += 1.6) { const x = c.t.x + d.x * s, y = c.t.y + d.y * s, z = c.t.z + d.z * s; if (C.solid(x, y, z) || y < 26 && C.houseAt(x, z, y - .8, .6)) { L = Math.max(16, s - 2.4); break; } } c.cur = L < c.cur ? damp(c.cur, L, 14, dt) : damp(c.cur, L, 2.4, dt); const o = c.t.clone().addScaledVector(d, c.cur), gy = Math.max(C.ground(o.x, o.z), SEA) + 1.6; if (o.y < gy) o.y = gy;
  const sh = P.shake * P.shake * .9, T = U.uTime.value; o.x += Math.sin(T * 61) * sh; o.y += Math.sin(T * 73 + 1) * sh; o.z += Math.sin(T * 67) * sh; cam.position.copy(o); cam.lookAt(c.t.clone().addScaledVector(d, -60).add(new V3(0, 2.2, 0))); cam.rotateZ((P.rol || 0) * -.10); c.fov = damp(c.fov, 58 + 24 * k + (P.boost ? 5 : 0), 3, dt); if (Math.abs(cam.fov - c.fov) > .02) { cam.fov = c.fov; cam.updateProjectionMatrix(); } P.env.speedFx = damp(P.env.speedFx || 0, P.boost ? .3 + k * .8 : k * .4, 4, dt); cam.updateMatrixWorld();
}
