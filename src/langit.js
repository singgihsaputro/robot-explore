// Kiriman langit di dunia bersama: Kapal Caping datang tiap 10 menit, menurunkan kapsul senjata, dan senjatanya dipakai robot (melayang di bahu) atau orang (dipegang lewat senjata.js).
// Jadwal, tempat, dan angka senjatanya di kiriman.js, bentuknya di pusaka.js. Kerusakan terhadap pemain lain tetap lewat luka.js dan dibatasi server.
import * as THREE from 'three';
import { U, SEA, std, clamp, damp, lerp, sstep, rnd } from './shared.js';
import { Bag } from './rakit.js';
import { jalaAlat, bahanAlat, UKUR } from './alat.js';
import { alas } from './pusaka.js';
import { SPEC, WARGA, EMPAT } from './player.js';
import { SPARK, SMOKE, KILAT, FIRE } from './fx.js';
import { KIRIMAN, LANGIT, isiKapsul, kiriman, nomorAktif, sudahMendarat, kelas } from './kiriman.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, HERO = 4, HILANG = 128, WR = [[1, .62, .16], [.22, .86, 1], [.46, 1, .20]], ATAS = new V3(0, 1, 0), E = new THREE.Euler(0, 0, 0, 'YXZ'), bM = new THREE.Matrix4();
const detik = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 60 ? `${Math.ceil(s / 60)} menit` : `${s} detik`; };

/** Kapal Caping: topi petani raksasa dari anyaman bambu, berhias kuningan, dengan cahaya berlari di tepinya. Jari-jari 24 m */
function bentukCaping(B) {
  B.prof(0, [0, -1.2, 0], [0, 1, 0], [[0, 24], [1.7, 23.0], [4.4, 17.2], [7.6, 10.2], [10.4, 4.4], [11.6, 1.7], [11.8, 0]], 84, 1, 2); B.prof(2, [0, -1.2, 0], [0, -1, 0], [[0, 24], [.9, 20.5], [1.8, 13.4], [2.3, 7.4], [2.3, 0]], 72, 1, 2);
  B.ring(1, [0, -1.15, 0], [0, 1, 0], 24, .52, 96, 10, 2); B.ring(3, [0, -.45, 0], [0, 1, 0], 24.2, .24, 96, 8, 2); B.ring(1, [0, 3.3, 0], [0, 1, 0], 17.3, .24, 80, 8, 2); B.ring(1, [0, 6.5, 0], [0, 1, 0], 10.3, .22, 64, 8, 2); B.ring(3, [0, -3.1, 0], [0, 1, 0], 13.2, .42, 80, 8, 2); B.ring(1, [0, -3.5, 0], [0, 1, 0], 7.6, .50, 64, 8, 2);
  B.prof(3, [0, -3.4, 0], [0, -1, 0], [[0, 6.9], [.35, 4.2], [.5, 0]], 48, 1, 2); B.prof(1, [0, 10.2, 0], [0, 1, 0], [[0, 0], [0, 1.9], [.6, 2.5], [1.5, 1.3], [2.3, 1.7], [3.6, .6], [5.6, 0]], 28, 1, 2);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, c = Math.cos(a), s = Math.sin(a); B.ball(3, [c * 21.4, -2.75, s * 21.4], .72, 14); B.prof(1, [c * 21.4, -2.3, s * 21.4], [0, 1, 0], [[0, .85], [.35, .75], [.7, .2], [.9, 0]], 14, 1, 2); B.hose(1, [[c * 23.8, -.9, s * 23.8], [c * 17.6, 3.6, s * 17.6], [c * 10.6, 6.8, s * 10.6], [c * 2, 10.9, s * 2]], .15, 18, 6); } return B;
}
const bahanCaping = () => std({}, { key: 'caping', vp: 'attribute vec2 aM;flat varying vec2 vB;varying vec3 vL;', vt: 'vB=aM;vL=position;', fp: 'flat varying vec2 vB;varying vec3 vL;float cR,cM;vec3 cE;', fc: `{float k=vB.x,r=length(vL.xz),a=atan(vL.z,vL.x),n=texture2D(uNoise,vL.xz*.11).r;vec3 c;cE=vec3(0.);cM=0.;cR=.7;
  if(k<.5){float p=a*30.,q=r*2.1,s=sin(p+q),t=sin(p-q),w=smoothstep(-.2,.2,s*t);c=mix(vec3(.27,.165,.065),vec3(.60,.42,.19),w)*(.72+.55*n);c*=.62+.38*smoothstep(1.,.55,max(abs(s),abs(t)));float b=smoothstep(.55,.35,abs(r-13.8)-.9),d=abs(fract(a*7.639)-.5)*2.,e=abs(r-13.8)*.62;c=mix(c,mix(vec3(.30,.035,.025),vec3(.74,.50,.16),step(d+e,.72)-step(d+e,.40)),b*.9);cR=.62;}
  else if(k<1.5){c=vec3(.72,.47,.17)*(.7+.5*n);cM=1.;cR=.24+.2*n;}
  else if(k<2.5){float g=smoothstep(.93,.99,abs(sin(a*12.)))+smoothstep(.90,.98,abs(sin(r*1.15)));c=vec3(.055,.045,.04)*(.7+.7*n);c=mix(c,vec3(.45,.27,.09),clamp(g,0.,1.)*.5);cM=.7;cR=.38;}
  else{c=vec3(.02);float l=.5+.5*sin(a*10.-uTime*5.);cE=mix(vec3(1.7,.72,.16),vec3(.25,1.25,1.5),.5+.5*sin(a*3.+uTime*.7))*(.6+1.5*l*l);cR=.3;}diffuseColor.rgb=c;}`, fr: 'metalnessFactor=cM;roughnessFactor=cR;', fe: 'totalEmissiveRadiance+=cE;' });

export class Langit {
  constructor(G) {
    this.G = G; this.env = G.env; this.fx = G.fx; this.sfx = G.sfx; this.city = G.city; this.selisih = null; this.diambil = new Set(); this.K = new Map(); this.punya = [null, null]; this.cd = 0; this.w0 = 0; this.rt = 0; this.tm = 0; this.J = []; this.R = []; this.N = []; this.S = []; this.C = []; this.RL = new Map(); this.bh = {}; this.kabar = new Set(); this.minta = new Map();
    const sc = this.env.scene, B = bentukCaping(new Bag([0, 0, 0], 1)); this.kapal = new THREE.Mesh(B.geo(), bahanCaping()); this.kapal.castShadow = this.kapal.receiveShadow = true; this.kapal.visible = false; sc.add(this.kapal); this.sorot = this.sinar([.5, 1, 1.1]); this.alas = alas(new Bag([0, 0, 0], 1)).geo(); this.badan = null; for (const j of [0, 1]) this.kapsul(j);
  }
  /** bahan alat dengan warna nyala tiap senjata */
  bahan(j) { return this.bh[j] ||= (() => { const m = bahanAlat(); m.u.uNyala.value.setRGB(...isiKapsul(j).w).multiplyScalar(1.9); return m; })(); }
  benda(j) { const m = new THREE.Mesh(jalaAlat(j), this.bahan(j)); m.castShadow = m.receiveShadow = true; m.visible = false; this.env.scene.add(m); return m; }
  /** tabung cahaya: skala (r, r, panjang), menghadap +z */
  sinar(w) { const b = this.fx.beam, m = new THREE.Mesh(b.geometry, b.material.clone()); m.material.uniforms.uTime = U.uTime; m.material.uniforms.c.value.setRGB(...w); m.visible = false; m.frustumCulled = false; m.renderOrder = 19; this.env.scene.add(m); return m; }
  kapsul(j) { const u = bahanAlat(); u.u.uNyala.value.setRGB(...WR[j]).multiplyScalar(1.9); const a = new THREE.Mesh(this.alas, u), s = this.sinar(WR[j].map((v) => v * .8)); a.receiveShadow = true; a.visible = false; s.rotation.x = -PI / 2; this.env.scene.add(a); const q = { j, a, s, m: null, w: null, k: -1 }; this.C.push(q); return q; }

  // ---------- jam dan keadaan ----------
  get kini() { return performance.now() + this.selisih; }
  /** dari pesan halo: kapsul yang sudah diambil dan jam server */
  mulai(L, t) { this.selisih = (Number.isFinite(t) ? t : Date.now()) - performance.now(); this.diambil = new Set(Array.isArray(L) ? L : []); this.kabar.clear(); this.minta.clear(); this.w0 = 0; }
  satu(k) { let q = this.K.get(k); if (!q) { this.K.set(k, q = kiriman(k)); if (this.K.size > 24) this.K.delete(this.K.keys().next().value); } return q; }
  /** kapsul yang masih bisa diambil: [{ k, j, g, senjata, nama, x, z, sisa }]. g golongannya: 0 robot, 1 orang, 2 pemulih kota untuk siapa saja */
  daftar() { if (!this.G.bersama?.on || this.selisih === null) return []; const t = this.kini, L = []; for (const k of nomorAktif(t)) { const q = this.satu(k); if (t < q.t) continue; for (const j of [0, 1]) if (!this.diambil.has(k + '|' + j)) L.push({ k, j, g: q.isi[j] === 'pulih' ? 2 : j, senjata: q.isi[j], nama: q.nama, x: q.p[j][0], z: q.p[j][1], sisa: q.t + KIRIMAN.umur - t }); } return L; }
  /** milidetik sampai kapal berikutnya tiba */
  get berikut() { return KIRIMAN.tiap - this.kini % KIRIMAN.tiap; }
  /** senjata langit yang sesuai badan sekarang */
  get milik() { const P = this.G.P; return this.punya[kelas(P.type)]; }
  /** yang melayang di bahu: robot, dan pahlawan yang sedang berwujud hero */
  get melayang() { const P = this.G.P, w = this.milik; return w && (!P.manusia || P.sakti) && !P.stir && !this.G.ang?.on ? w : null; }
  /** nama untuk tombol tembak */
  get label() { return this.melayang ? LANGIT[this.melayang.j].nama : ''; }

  // ---------- mengambil ----------
  /** kabar server: kapsul k|j diambil pemain id */
  ambil([, k, j, id]) {
    const n = k + '|' + j, q = this.satu(k), w = q.isi[j], W = isiKapsul(w), G = this.G, sudah = this.diambil.has(n); this.diambil.add(n); this.minta.delete(n); if (sudah) return; const [x, z] = q.p[j], g = this.city.ground(x, z), c = WR[w === 'pulih' ? 2 : j], dk = Math.hypot(x - G.env.cam.position.x, z - G.env.cam.position.z);
    if (dk < 1500) { const s = j ? .3 : 1; this.fx.wave(x, g + 1, z, 26 * s, c, .8); this.fx.sparks(x, g + 5 * s, z, 40, 26 * s + 4, c); this.fx.add(KILAT, x, g + 6 * s, z, 0, 0, 0, .25, 9 * s, 26 * s, ...c, 1); this.sfx.play('emas', dk, .9); }
    if (w === 'pulih') G.pemulih.dapat(k, id); else if (id === G.bersama.id) { this.punya[j] = { j: w, n: W.n }; this.cd = .5; G.ui.toast(`Dapat ${W.nama}`, `${W.ket}. ${j && !G.P.sakti ? 'Sudah di tanganmu' : G.ui.touch ? 'Pakai tombol tembak' : 'Tembak dengan klik kanan'}, ${W.n} kali`, 1); if (j) { G.sj.milik = w; if (!G.P.sakti && G.P.manusia) G.sj.ganti(w); } this.sfx.play('pasang'); G.ui.char(); } else { const o = G.bersama.L.get(id); if (o && dk < 900) G.ui.toast(`${o.nama} mengambil ${W.nama}`); }
  }
  /** kabar server: pemulih kota yang tidak jadi dipakai kembali ke kapsul k */
  balik([, k, id]) { this.diambil.delete(k + '|0'); this.minta.delete(k + '|0'); this.G.pemulih.balik(k, id); }
  /** senjata habis atau hilang */
  habis(j, pesan) { const w = this.punya[j]; if (!w) return; this.punya[j] = null; if (j) { const s = this.G.sj; s.milik = null; if (LANGIT[s.kini]) s.ganti(''); } if (pesan) this.G.ui.toast(`${LANGIT[w.j].nama} habis`, `Kiriman berikutnya ${detik(this.berikut)} lagi`); this.G.ui.char(); }
  tumbang() { this.habis(0); this.habis(1); }
  /** badan yang berdiri di kapsul mengambilnya; yang salah ukuran diberi tahu */
  sentuh(t) {
    const G = this.G, P = G.P, B = G.bersama, sy = kelas(P.type); if (P.stir || G.luka.mati || G.ang.on || P.on.show?.() || P.tata) return; for (const c of this.daftar()) { if (!sudahMendarat(c.k, t)) continue; const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z), g = this.city.ground(c.x, c.z); if (P.pos.y - g > (sy ? 4 : 26)) continue; const bebas = c.g === 2; if (bebas && G.pemulih.punya) continue; if (bebas || c.j === sy) { if (d > (sy ? bebas ? 6.5 : 2.6 : P.sp.r + 6.5)) continue; const n = c.k + '|' + c.j; if ((this.minta.get(n) || 0) > t) continue; this.minta.set(n, t + 2500); B.kirim('d', c.k, c.j); } else if (d < (sy ? 9 : 14)) G.once('salahkapsul', 12, () => G.ui.toast(c.j ? 'Kapsul ini untuk orang' : 'Kapsul ini untuk robot', c.j ? 'Ganti karakter ke Manusia untuk mengambilnya' : 'Ganti karakter ke robot untuk mengambilnya')); }
  }

  // ---------- Kapal Caping ----------
  /** letak kapal pada s detik sejak tiba; null = sudah pergi */
  jalur(q, s, o) {
    const [[x, z], [a, b]] = q.p, X = (x + a) / 2, Z = (z + b) / 2, g = Math.max(0, this.city.ground(X, Z)), D = KIRIMAN.datang / 1000, L = KIRIMAN.pergi / 1000; if (s < -D || s > L + 15) return null; const H = 74;
    if (s < 0) { const u = (s + D) / D, e = 1 - (1 - u) ** 3; o.set(X + Math.sin(q.arah) * 3000 * (1 - e), g + H + 460 * (1 - e) ** 1.4, Z + Math.cos(q.arah) * 3000 * (1 - e)); } else if (s < L) o.set(X, g + H + Math.sin(s * 1.3) * 1.2, Z); else { const v = (s - L) / 15; o.set(X + Math.sin(q.pulang) * 5200 * v ** 3, g + H + 1500 * v ** 2.2, Z + Math.cos(q.pulang) * 5200 * v ** 3); } return o;
  }
  gambarKapal(t, dt) {
    const m = this.kapal, p = this.kp ||= new V3(), b = this.kb ||= new V3(); let q = null, s = 0; if (this.selisih !== null) { q = this.satu(Math.floor((t + KIRIMAN.datang) / KIRIMAN.tiap)); s = (t - q.t) / 1000; } if (!q || !this.jalur(q, s, p)) { m.visible = this.sorot.visible = false; return; } this.jalur(q, s - .1, b); const v = b.sub(p).multiplyScalar(-10), dk = p.distanceTo(this.env.cam.position); m.visible = dk < 5200; m.position.copy(p); m.rotation.set(clamp(v.z * .0022, -.34, .34), t * .0005 % 6.2832, clamp(-v.x * .0022, -.34, .34), 'YXZ');
    const n = q.k + (s < 0 ? 'a' : 'b'), G = this.G, jr = Math.hypot(p.x - G.P.pos.x, p.z - G.P.pos.z); if (s > -KIRIMAN.datang / 1000 + 1 && !this.kabar.has(n)) { this.kabar.add(n); const d = Math.hypot(q.p[0][0] - G.P.pos.x, q.p[0][1] - G.P.pos.z), J = d < 950 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`; if (s < 0) { G.ui.toast('Kapal Caping datang', `Membawa ${q.isi[0] === 'pulih' ? 'Pemulih Kota' : 'senjata'} ke ${q.nama}, ${J} dari sini`, 1); this.sfx.play('gong', 0, .8); } else if (s < 60) G.ui.toast(`${q.isi[0] === 'pulih' ? 'Pemulih Kota' : 'Senjata'} mendarat di ${q.nama}`, `${isiKapsul(q.isi[0]).nama} untuk ${q.isi[0] === 'pulih' ? 'siapa saja' : 'robot'}, ${LANGIT[q.isi[1]].nama} untuk orang`, 1); }
    // sorot penurun, angin, dan debu di bawah kapal
    const k = sstep(-1.5, .6, s) * (1 - sstep(10.5, 13, s)), g = this.city.ground(p.x, p.z), L = Math.max(1, p.y - 3.6 - g); this.sorot.visible = k > .01 && m.visible; if (this.sorot.visible) { this.sorot.position.set(p.x, p.y - 3.6, p.z); this.sorot.rotation.x = PI / 2; this.sorot.scale.set(11, 11, L); this.sorot.material.uniforms.a.value = k * .17; }
    if (dk < 900) { if ((this.bz = (this.bz || 0) - dt) < 0) { this.bz = 1.1; this.sfx.play('denging', dk * .6, .55); } if (s > -6 && s < 15 && Math.random() < dt * 16) { const a = rnd(6.28), r = rnd(8, 24); this.fx.dust(p.x + Math.cos(a) * r, g + .5, p.z + Math.sin(a) * r, 3.5, .5); } if (jr < 60 && s > -3 && s < 14) G.P.shake = Math.max(G.P.shake, .12); }
  }

  // ---------- kapsul ----------
  gambarKapsul(t) {
    const cam = this.env.cam.position; let i = 0; for (const c of this.daftar()) {
      const s = (t - c.k * KIRIMAN.tiap) / 1000, turun = KIRIMAN.turun / 1000; if (s < 1.2) continue; let q = this.C.find((v) => v.j === c.j && v.t !== t); if (!q) q = this.kapsul(c.j); q.t = t; i++; const g = this.city.ground(c.x, c.z), dk = Math.hypot(c.x - cam.x, c.z - cam.z), u = clamp((s - 1.2) / (turun - 1.2), 0, 1), y = g + 68 * (1 - u) ** 2, R = c.j ? 1.05 : 5.4, sk = c.j ? 1.55 : 9.5, akhir = c.sisa < 6e4 ? .55 + .45 * Math.sin(t * .012) : 1;
      if (q.w !== c.senjata) { if (q.m) this.env.scene.remove(q.m); q.m = this.benda(c.senjata); q.w = c.senjata; q.a.material.u.uNyala.value.setRGB(...WR[c.g]).multiplyScalar(1.9); q.s.material.uniforms.c.value.setRGB(...WR[c.g].map((v) => v * (c.g === 2 ? .45 : .8))); } const lihat = dk < (c.j ? 420 : 1100); q.a.visible = q.m.visible = lihat; if (lihat) { q.a.position.set(c.x, y + .03, c.z); q.a.scale.set(R, c.j ? 1.1 : 4.6, R); q.a.rotation.y = t * .0003 % 6.2832; q.m.position.set(c.x, y + (c.j ? 1.2 : 8.4) + Math.sin(t * .0018 + c.k) * (c.j ? .07 : .45), c.z); q.m.scale.setScalar(sk); q.m.rotation.set(c.g === 2 ? 0 : -.16, t * .0008 % 6.2832, 0, 'YXZ'); if (dk < 260 && Math.random() < .12) this.fx.add(SPARK, c.x + rnd(-R, R), y + rnd(0, R), c.z + rnd(-R, R), 0, rnd(1, 4) * (c.j ? .5 : 1), 0, rnd(.7, 1.4), c.j ? .03 : .14, .01, ...WR[c.g]); }
      const r = Math.max(c.j ? .34 : 1.5, dk * .0021); q.s.visible = u >= 1 && dk < 7000; if (q.s.visible) { q.s.position.set(c.x, y + (c.j ? 2.4 : 14), c.z); q.s.scale.set(r, r, c.j ? 95 : 190); q.s.material.uniforms.a.value = (c.j ? .42 : .55) * akhir * sstep(4, 26, dk + (c.j ? 12 : 0)); }
      if (u >= 1 && !this.kabar.has('t' + c.k + c.j)) { this.kabar.add('t' + c.k + c.j); if (s < turun + 2 && dk < 900) { this.fx.wave(c.x, g + .4, c.z, c.j ? 6 : 24, WR[c.g], .7); this.fx.dust(c.x, g + .3, c.z, c.j ? 1.4 : 7, 1); this.sfx.play('land', dk, c.j ? .4 : 1); } }
    } for (const q of this.C) if (q.t !== t) { q.a.visible = q.s.visible = false; if (q.m) q.m.visible = false; } return i;
  }

  // ---------- senjata yang melayang di bahu ----------
  /** letak dan arah senjata terhadap badan: o = { tipe, p kaki, yaw, arah kepala, dongak } */
  gantung(m, tipe, p, yaw, ay, ap, hentak) {
    const S = SPEC[tipe], h = WARGA[tipe], sk = h ? .92 : S.r > 10 ? 13 : 5.6 + S.r * .55, sisi = h ? .62 : S.r > 10 ? 13 : S.r + sk * .36, y = h ? 1.62 : S.r > 10 ? 6 : S.h * (EMPAT[tipe] ? 1.02 : .92), T = U.uTime.value, b = h ? .03 : .3; m.scale.setScalar(sk); m.quaternion.setFromEuler(E.set(-ap, ay, 0, 'YXZ')); m.position.set(p.x - Math.cos(yaw) * sisi, p.y + y + Math.sin(T * 1.7 + p.x) * b, p.z + Math.sin(yaw) * sisi); if (hentak > .001) m.position.addScaledVector(this.v1 ||= new V3(), 0).add(new V3(0, 0, -hentak * sk * .16).applyQuaternion(m.quaternion)); m.visible = true; m.updateMatrixWorld(); return m;
  }
  gambarBahu(dt) {
    const G = this.G, P = G.P, w = this.melayang; this.rt = damp(this.rt, 0, 7, dt); if (this.bd && (!w || this.bd.j !== w.j || G.luka.mati)) { this.env.scene.remove(this.bd.m); this.bd = null; } if (w && !G.luka.mati) { this.bd ||= { j: w.j, m: this.benda(w.j) }; const r = P.m.root.position; this.gantung(this.bd.m, P.type, r, P.yaw, P.cam.yaw, -P.cam.pitch + .04, this.rt); }
    const ada = new Set(); for (const o of G.bersama.L.values()) { if (!o.w || !o.m || !o.s || o.s[16] || o.ny.mati || o.s[8] & HILANG || !LANGIT[o.w] || LANGIT[o.w].untuk !== kelas(o.tipe)) continue; ada.add(o.id); let q = this.RL.get(o.id); if (!q || q.j !== o.w) { if (q) this.env.scene.remove(q.m); this.RL.set(o.id, q = { j: o.w, m: this.benda(o.w), rt: 0 }); } q.rt = damp(q.rt, 0, 7, dt); this.gantung(q.m, o.tipe, o.p, o.s[3], o.s[3] + o.s[10], -o.s[11] + .04, q.rt); } for (const [id, q] of this.RL) if (!ada.has(id)) { this.env.scene.remove(q.m); this.RL.delete(id); }
  }

  // ---------- menembak ----------
  /** tombol tembak robot dan pahlawan; benar bila senjata langit yang menangani */
  tembak() {
    const w = this.melayang, G = this.G, P = G.P; if (!w || !this.bd || G.luka.mati || P.m.ub) return false; if (this.cd > 0) return true; const W = LANGIT[w.j], M = this.bd.m.localToWorld(new V3(...UKUR[w.j].mulut)), T = P.target(W.cara === 'meteor' ? 700 : 900); this.cd = W.jeda; this.rt = 1; this.lepas(w, M, T); return true;
  }
  /** senjata langit di tangan orang, dipanggil senjata.js */
  tembakTangan(M, T) { const w = this.punya[1]; if (!w) return; this.lepas(w, M, T); }
  lepas(w, M, T) { const B = this.G.bersama, W = LANGIT[w.j], b = (v) => Math.round(v * 10) / 10; this.letus(w.j, M, T, 1); B.kirim('s', w.j, b(M.x), b(M.y), b(M.z), b(T.x), b(T.y), b(T.z)); this.G.P.shake = Math.max(this.G.P.shake, W.untuk ? .10 : .5); if (--w.n <= 0) { const j = W.untuk; this.J.push([W.lama || .35, () => this.habis(j, 1)]); } this.k0 = -1; }
  /** tembakan pemain lain: tampak saja, kerusakannya dikabarkan terpisah */
  kabarTembak([, id, j, ...a]) { const o = this.G.bersama.L.get(id), W = LANGIT[j]; if (!o || !W) return; const q = this.RL.get(id), M = q?.m.visible ? q.m.localToWorld(new V3(...UKUR[j].mulut)) : new V3(a[0], a[1], a[2]); if (M.distanceTo(this.env.cam.position) > 1800) return; if (q) q.rt = 1; this.letus(j, M, new V3(a[3], a[4], a[5]), 0); }
  letus(j, M, T, asli) {
    const W = LANGIT[j], fx = this.fx, G = this.G, bs = !W.untuk, d = T.clone().sub(M), L = d.length() || 1; d.multiplyScalar(1 / L); const dk = M.distanceTo(this.env.cam.position); fx.moncong(M, d, bs ? 3.6 : .30, W.w); this.env.boom(M, bs ? .12 : .0004, W.w);
    if (W.cara === 'plasma') { fx.shoot(M, d, bs ? 250 : 130, { w: bs ? 1.9 : .085, l: bs ? 8 : .9, c: W.w, semu: !asli, hit: (q, dd) => this.meledak(q, W, dd, asli) }); this.sfx.play('plasma', dk, bs ? 1 : .45); }
    else if (W.cara === 'rudal') { const S = asli ? this.incar(M, d, W.butir, bs ? 480 : 160) : []; for (let i = 0; i < W.butir; i++) this.J.push([i * (bs ? .06 : .05), () => { const a = i / W.butir * 6.283, x = new V3().crossVectors(d, ATAS).normalize(), y = new V3().crossVectors(x, d), v = d.clone().addScaledVector(x, Math.cos(a) * .42).addScaledVector(y, Math.sin(a) * .42 + .22).normalize(); this.R.push({ p: M.clone(), v, T: S.length ? S[i % S.length] : T.clone().add(new V3(rnd(-1, 1), rnd(-.4, .4), rnd(-1, 1)).multiplyScalar(bs ? 5 : .8)), t: 0, W, asli, bs }); this.sfx.play('rudal', dk, bs ? .6 : .35); }]); }
    else if (W.cara === 'sinar') { const s = { t: W.lama, W, asli, T, M, m: this.sinar(W.w), i: this.sinar([1.2, 1, 1]), h: 0, id: asli ? 0 : 1 }; this.S.push(s); this.sfx.play('laser', dk, 1.2); }
    else if (W.cara === 'tembus') { const h = asli ? null : T; const e = h || T, m = this.sinar(W.w); m.visible = true; m.position.copy(M); m.lookAt(e); m.scale.set(.05, .05, M.distanceTo(e)); this.S.push({ t: .28, T0: .28, W, m, kilas: 1 }); this.meledak(e.clone(), W, d, asli); this.sfx.play('kanon', dk, .5); for (let i = 0; i < 18; i++) { const u = rnd(L); fx.add(SPARK, M.x + d.x * u, M.y + d.y * u, M.z + d.z * u, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(.3, .7), .05, .01, ...W.w); } }
    else if (W.cara === 'petir') { fx.petir(M, T, W.w, bs ? 4.2 : .42, bs ? 1 : .22); fx.petir(M, T, [1.2, 1.3, 1.6], bs ? 1.6 : .18, bs ? 1 : .22); this.meledak(T.clone(), W, d, asli); this.sfx.play('petir', dk * .5, bs ? 1 : .5); if (asli) { let a = T, sd = new Set(); for (let i = 0; i < W.lompat; i++) { const n = this.terdekat(a, bs ? 55 : 14, sd); if (!n) break; sd.add(n.o); const q = n.q.clone(), b = a.clone(); this.J.push([.09 * (i + 1), () => { fx.petir(b, q, W.w, bs ? 3 : .32, bs ? 1 : .3); this.meledak(q, W, q.clone().sub(b).normalize(), asli, .6); G.bersama.kirim('s', j, ...[b.x, b.y, b.z, q.x, q.y, q.z].map((v) => Math.round(v * 10) / 10)); }]); a = q; } } }
    else if (W.cara === 'meteor') { const g = Math.max(this.city.ground(T.x, T.z), SEA); fx.petir(M, M.clone().add(new V3(0, 130, 0)), W.w, 3); for (const t of [0, .35, .7]) this.J.push([t, () => fx.wave(T.x, Math.max(g, T.y - 2), T.z, 26 - t * 18, W.w, .5)]); this.sfx.play('isi', dk, 1); this.J.push([.75, () => { const a = new V3(T.x + rnd(-110, 110), T.y + 430, T.z + rnd(-110, 110)), v = T.clone().sub(a).normalize(); fx.shoot(a, v, 360, { w: 5.5, l: 22, c: W.w, suar: 1, semu: 1, hit: (q, dd) => { this.meledak(q, W, dd, asli); fx.fire(q.x, q.y, q.z, 12, 1.6); fx.cincin(q.x, g + .4, q.z, 38, 1); } }); this.sfx.play('fall', dk, .5); }]); }
    else if (W.cara === 'nova') { const w = clamp(L / 44, .22, 2.4), v = T.clone().sub(M).multiplyScalar(1 / w); v.y += 7.5 * w; if (v.length() > 90) v.setLength(90); this.N.push({ p: M.clone(), v, t: 0, W, asli }); this.sfx.play('peluncur', dk, .9); }
  }
  /** pemain lain terdekat dari titik a yang belum kena; { o, q titik badan } */
  terdekat(a, r, sudah) { let b = null; for (const o of this.G.luka.sasaran()) { if (sudah.has(o)) continue; const [q, d] = this.G.luka.dekat(o, a); if (d > .5 && d < r) { r = d; b = { o, q }; } } return b; }
  /** sasaran rudal: pemain lain di arah bidik, yang paling dekat ke tengah bidikan dulu */
  incar(M, d, n, jauh) { const L = []; for (const o of this.G.luka.sasaran()) { const [R, a, b] = this.G.luka.badan(o), q = new V3(o.p.x, o.p.y + (a + b) / 2, o.p.z).sub(M), l = q.length(); if (l > jauh) continue; const s = q.dot(d) / l; if (s > .86) L.push({ o, s: o === this.G.kunci.o ? 2 : s, h: (a + b) / 2, R }); } if (this.G.kunci.o && L[0] && L.some((q) => q.s === 2)) return L.filter((q) => q.s === 2); return L.sort((a, b) => b.s - a.s).slice(0, n); }
  meledak(q, W, d, asli, kali = 1) {
    const fx = this.fx, bs = !W.untuk, dk = q.distanceTo(this.env.cam.position), c = W.w, s = bs ? 1 : .22, r = W.r; if (dk > 2600) return; if (asli) this.G.P.hit(q.clone(), r, W.k, d, { luka: W.luka * kali }); fx.add(KILAT, q.x, q.y, q.z, 0, 0, 0, .14, r * .9, r * 1.7, ...c, 1); fx.sparks(q.x, q.y, q.z, bs ? 34 : 12, 30 * s + 3, c); if (!asli) return;
    fx.boom(q, r * (bs ? .75 : .6), bs ? 1 : .8, c, W.cara === 'sinar' ? .10 : bs ? .55 : .05); if (r > 5) { fx.wave(q.x, q.y, q.z, r * 1.7, c, .5); fx.chunks(q.x, q.y, q.z, bs ? 14 : 8, 22 * s + 5, bs ? 1 : .3); } this.sfx.play(r > 5 ? 'explode' : 'hit', dk, bs ? 1 : .5); this.G.P.shake = Math.max(this.G.P.shake, (bs ? 1 : .35) / (1 + dk / 80));
  }
  /** rudal, nova, sinar, dan kejadian tertunda; tetap berjalan walau pemain berganti karakter */
  terbang(dt) {
    const C = this.city, fx = this.fx, K = this.G.luka, padat = (p) => p.y < C.ground(p.x, p.z) || C.solid(p.x, p.y, p.z) || p.y < 24 && C.houseAt(p.x, p.z, p.y); if (this.J.length) { const L = this.J; this.J = []; for (const j of L) { j[0] -= dt; if (j[0] <= 0) j[1](); else this.J.push(j); } }
    const u = this.v2 ||= new V3(); this.R = this.R.filter((r) => {
      r.t += dt; const T = r.T.o ? (r.T.o.s && !r.T.o.ny.mati ? u.set(r.T.o.p.x, r.T.o.p.y + r.T.h, r.T.o.p.z) : (r.T = r.p.clone().addScaledVector(r.v, 400), r.T)) : r.T, sp = r.bs ? Math.min(210, 60 + r.t * 170) : Math.min(80, 26 + r.t * 70), q = T.clone().sub(r.p), l = q.length(); r.v.lerp(q.multiplyScalar(1 / (l || 1)), 1 - Math.exp(-dt * (r.t < .16 ? 0 : r.bs ? 5.5 : 7))).normalize(); const L = sp * dt, n = Math.max(1, Math.ceil(L / 2)); let kena = r.t > 7 || l < L + (r.bs ? 2.5 : .5); for (let i = 0; i < n && !kena; i++) { r.p.addScaledVector(r.v, L / n); if (padat(r.p) || r.asli && K.di(r.p.x, r.p.y, r.p.z, .3)) kena = true; }
      const s = r.bs ? 1 : .16; fx.add(KILAT, r.p.x, r.p.y, r.p.z, 0, 0, 0, .06, 1.6 * s, 2.4 * s, ...r.W.w, .95); fx.add(SMOKE, r.p.x, r.p.y, r.p.z, 0, .4, 0, rnd(.5, 1.1), .5 * s, 1.9 * s, .72, .70, .66, .34); if (kena) this.meledak(r.p, r.W, r.v.clone(), r.asli); return !kena;
    });
    this.N = this.N.filter((b) => { b.t += dt; b.v.y -= 15 * dt; const L = b.v.length() * dt, n = Math.max(1, Math.ceil(L / .5)); let kena = b.t > 6; for (let i = 0; i < n && !kena; i++) { b.p.addScaledVector(b.v, dt / n); if (padat(b.p) || b.asli && K.di(b.p.x, b.p.y, b.p.z, .1)) kena = true; } fx.add(KILAT, b.p.x, b.p.y, b.p.z, 0, 0, 0, .05, .34, .55, ...b.W.w, 1); if (Math.random() < .7) fx.add(SPARK, b.p.x, b.p.y, b.p.z, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), .5, .06, .01, ...b.W.w); if (kena) this.meledak(b.p, b.W, b.v.clone().normalize(), b.asli); return !kena; });
    this.S = this.S.filter((s) => {
      s.t -= dt; if (s.t <= 0) { for (const m of [s.m, s.i]) if (m) { this.env.scene.remove(m); m.material.dispose(); } return false; } if (s.kilas) { const k = s.t / s.T0; s.m.material.uniforms.a.value = k * 1.4; s.m.scale.x = s.m.scale.y = .015 + .05 * k; return true; }
      // sinar pembelah menyapu mengikuti bidikan; di layar lain menuju titik terakhir yang dikabarkan
      let M = s.M, T = s.T; if (s.asli) { if (!this.bd || this.bd.j !== 'belah') { s.t = 0; return true; } M = this.bd.m.localToWorld(new V3(...UKUR.belah.mulut)); T = this.G.P.target(900); this.rt = Math.max(this.rt, .35); } const d = T.clone().sub(M), L = d.length() || 1, w = 1.15 * sstep(0, .2, s.t) * (.9 + rnd(.2)); for (const [m, k] of [[s.m, 1.5], [s.i, .5]]) { m.visible = true; m.position.copy(M); m.lookAt(T); m.scale.set(w * k, w * k, L); } if ((s.h -= dt) < 0) { s.h = .13; this.meledak(T.clone(), s.W, d.multiplyScalar(1 / L), s.asli); }
      return true;
    });
  }

  // ---------- tiap bingkai ----------
  update(dt) {
    const G = this.G, B = G.bersama; this.cd -= dt; this.terbang(dt); if (!B.on || this.selisih === null) { if (this.on) this.bersih(); return; } this.on = 1; const t = this.kini; if (this.G.ang.on) return; this.gambarKapal(t, dt); this.gambarKapsul(t); this.gambarBahu(dt); if ((this.tm -= dt) < 0) { this.tm = .15; this.sentuh(t); }
    const w = this.milik, j = w && !G.P.stir ? w.j : 0; if (j !== this.w0) { this.w0 = j; B.kirim('w', j); } this.papan();
  }
  /** nama dan sisa tembakan di atas bar nyawa */
  papan() { const w = this.milik, k = w ? w.j + w.n : ''; if (k === this.k0) return; this.k0 = k; const e = this.el ||= document.getElementById('sl'); e.hidden = !w; if (!w) return; e.children[0].textContent = LANGIT[w.j].nama; e.children[1].textContent = w.n; e.style.setProperty('--n', w.n / LANGIT[w.j].n); e.style.setProperty('--w', WR[LANGIT[w.j].untuk].map((v) => Math.round(Math.min(1, v) * 255)).join()); }
  bersih() { this.on = 0; this.selisih = null; this.tumbang(); this.kapal.visible = this.sorot.visible = false; for (const q of this.C) { q.a.visible = q.s.visible = false; if (q.m) q.m.visible = false; } for (const [, q] of this.RL) this.env.scene.remove(q.m); this.RL.clear(); if (this.bd) { this.env.scene.remove(this.bd.m); this.bd = null; } this.w0 = 0; this.papan(); }
}
