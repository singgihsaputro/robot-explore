// Kendali pemain: gerak bebas darat, udara, dan laut; serangan; kamera.
import * as THREE from 'three';
import { U, SEA, clamp, lerp, damp, sstep, angd, rnd } from './shared.js';
import { Mech } from './mech.js';
import { Karvanth } from './karvanth.js';
import { Dewa } from './dewa.js';
import { Nika } from './nika.js';
import { Suluhan } from './suluhan.js';
import { Orang, langkah } from './human.js';
import { ksatria, ganti, lepasLandas } from './pahlawan.js';
import { Guntur, badai } from './guntur.js';
import { Lintang } from './lintang.js';
import { Cakrabayu } from './cakrabayu.js';
import { Kalageni } from './kalageni.js';
import { Nawasena } from './nawasena.js';
import { Waluku, bersihKapal, TINGGI } from './waluku.js';
import { jurus, majuJurus, bersihJurus } from './jurus.js';
import { mulai, pulang, batal, letak, kendara, misil, senjata, pukul, tembak, jejak } from './kendara.js';
import { rasa } from './hidup.js';
import { UAP } from './fx.js';
import { angin } from './angin.js';
import { RAGAM } from './ragam.js';
import { SAYAT } from './bekas.js';
import { Dahsyat } from './dahsyat.js';
const V3 = THREE.Vector3, UP = new V3(0, 1, 0);
export const SPEC = {
  macan: { name: 'Macan Wojo', walk: 13, run: 44, boost: 82, acc: 3.2, turn: 3.4, jump: 37, r: 4.6, h: 12.5, ujung: [6.5, -5.5], eye: 10, dist: 31, swim: 24, fly: 62, flyB: 165, hp: 1 },
  gatot: { name: 'Gatot Wesi', walk: 9.5, run: 29, boost: 62, acc: 3, turn: 3.6, jump: 34, r: 4.3, h: 17.5, eye: 14, dist: 34, swim: 19, fly: 72, flyB: 185, hp: 1.15 },
  karvanth: { name: 'KARVANTH', walk: 8, run: 37, boost: 72, acc: 3.2, turn: 3.2, jump: 44, r: 3.4, h: 9.4, ujung: [6, -6.5], eye: 7.4, dist: 27, swim: 17, fly: 52, flyB: 130, hp: 1.25 },
  dewa: { name: 'Dewa Perang', walk: 8, run: 29, boost: 68, acc: 3.2, turn: 3.5, jump: 38, r: 2.1, h: 9, eye: 7.8, dist: 26, swim: 17, fly: 72, flyB: 180, hp: 1.22 },
  nika: { name: 'NIKA', walk: 8, run: 27, boost: 64, acc: 3, turn: 3.4, jump: 35, r: 4, h: 18, sayap: [15, 15, -2.5], eye: 14.6, dist: 39, swim: 16, fly: 71, flyB: 188, hp: 1.16 },
  suluhan: { name: 'SULUHAN', walk: 6.5, run: 23, boost: 62, acc: 2.8, turn: 3.1, jump: 31, r: 3.9, h: 17.5, sayap: [12, 17, -3], eye: 14, dist: 38, swim: 17, fly: 66, flyB: 190, hp: 1.2 },
  cakrabayu: { name: 'CAKRABAYU', walk: 9, run: 30, boost: 66, acc: 3, turn: 3.5, jump: 37, r: 4.4, h: 17, eye: 13.8, dist: 35, swim: 18, fly: 76, flyB: 190, hp: 1.2 },
  kalageni: { name: 'KALAGENI', walk: 6.2, run: 21, boost: 52, acc: 3.2, turn: 3.6, jump: 27, r: 3.3, h: 10.8, eye: 8.4, dist: 23, swim: 13, fly: 50, flyB: 125, hp: 1.15 },
  nawasena: { name: 'NAWASENA', walk: 5.4, run: 18, boost: 44, acc: 2.6, turn: 2.6, jump: 24, r: 4.9, h: 18.6, eye: 15, dist: 41, swim: 13, fly: 44, flyB: 120, hp: 1.45 },
  orang: { name: 'Manusia', walk: 1.45, run: 3.6, boost: 6.8, acc: 9, turn: 11, jump: 5.4, r: .32, h: 1.75, eye: 1.55, dist: 3.4, swim: 1.5, fly: 0, flyB: 0, hp: 0 },
  guntur: { name: 'GUNTUR', walk: 1.45, run: 3.8, boost: 7.2, acc: 9, turn: 11, jump: 5.4, r: .32, h: 1.85, eye: 1.55, dist: 3.4, swim: 1.5, fly: 46, flyB: 372, hp: 1, lari: 44 },
  lintang: { name: 'LINTANG', walk: 1.45, run: 3.8, boost: 7.2, acc: 9, turn: 11, jump: 5.4, r: .32, h: 1.85, eye: 1.55, dist: 3.4, swim: 1.5, fly: 0, flyB: 0, hp: 1, lari: 262 },
  waluku: { name: 'WALUKU', walk: 0, run: 0, boost: 0, acc: 1, turn: 1, jump: 0, r: 12, h: 11, eye: 8, dist: 46, swim: 0, fly: 190, flyB: 900, hp: 1.6 },
};
/** tombol papan ketik untuk memilih karakter, sesuai urutan URUT */
export const TOMBOL = '1234567890-=[';
/** karakter seukuran manusia */
export const WARGA = { orang: 1, guntur: 1, lintang: 1 };
export const URUT = ['macan', 'gatot', 'karvanth', 'suluhan', 'cakrabayu', 'kalageni', 'orang', 'guntur', 'lintang', 'waluku', 'nawasena', 'nika', 'dewa'], EMPAT = { macan: 1, karvanth: 1 };
/** nama aksi per karakter, dipakai HUD dan tombol sentuh */
export const AKSI = {
  macan: { lmb: 'Cakar', rmb: 'Sabit', q: 'Auman', e: 'Terkam', f: 'Terbang' }, gatot: { lmb: 'Pukul', rmb: 'Tinju emas', q: 'Rekah', e: 'Hujan tinju', f: 'Terbang' },
  dewa: { lmb: 'Cakar', rmb: 'Sabit api', q: 'Tornado', e: 'Bola surya', f: 'Terbang' },
  nika: { lmb: 'Pedang', rmb: 'Laser', q: 'Sonik', e: 'Lima laras', f: 'Terbang' },
  karvanth: { lmb: 'Cakar', rmb: 'Sembur', q: 'Auman', e: 'Napas api', f: 'Terbang' }, suluhan: { lmb: 'Tebas', rmb: 'Senapan', q: 'Kepak', e: 'Mercusuar', f: 'Terbang' },
  cakrabayu: { lmb: 'Tebas', rmb: 'Cakra', q: 'Beliung', e: 'Belah', f: 'Terbang', v: 'Jadi jet' }, 'cakrabayu.k': { lmb: 'Kanon', rmb: 'Rudal', q: 'Sonik', e: 'Bom', f: '', v: 'Jadi robot', shift: 'Turbo' },
  kalageni: { lmb: 'Gerinda', rmb: 'Lahar', q: 'Roda api', e: 'Meriam', f: 'Terbang', v: 'Jadi mobil' }, 'kalageni.k': { lmb: 'Tabrak', rmb: 'Tembak', q: 'Donat', e: 'Nitro', f: '', x: '', v: 'Jadi robot', shift: 'Ngebut', space: 'Rem' },
  nawasena: { lmb: 'Hantam', rmb: 'Rudal', q: 'Bom', e: 'Salvo', f: 'Terbang', v: 'Jadi tank' }, 'nawasena.k': { lmb: 'Meriam', rmb: 'Beruntun', q: 'Terjang', e: 'Mortir', f: '', x: '', v: 'Jadi robot', shift: 'Ngebut', space: 'Rem' },
  orang: { lmb: 'Rekam', rmb: 'Rekam', q: 'Lambai', e: 'Rekam', f: 'Motor', v: 'Ke robot' },
  guntur: { lmb: 'Rekam', rmb: 'Rekam', q: 'Lambai', e: 'Rekam', f: 'Motor', v: 'Jadi hero' }, 'guntur.k': { lmb: 'Palu', rmb: 'Lempar', q: 'Badai', e: 'Petir', f: 'Terbang', v: 'Jadi warga', shift: 'Melesat' },
  lintang: { lmb: 'Rekam', rmb: 'Rekam', q: 'Lambai', e: 'Rekam', f: 'Motor', v: 'Jadi hero' }, 'lintang.k': { lmb: 'Rentetan', rmb: 'Lempar kilat', q: 'Waktu lambat', e: 'Terjang', f: 'Pusaran', v: 'Jadi warga', shift: 'Secepat kilat' },
  'sj.senapan': { lmb: 'Tembak', rmb: 'Bidik', q: 'Granat', e: 'Isi peluru' }, 'sj.laser': { lmb: 'Sinar', rmb: 'Bidik', q: 'Granat', e: 'Sinar penuh' }, 'sj.basoka': { lmb: 'Roket', rmb: 'Bidik', q: 'Granat', e: 'Pelacak' }, 'sj.pedang': { lmb: 'Tebas', rmb: 'Tusuk', q: 'Putar', e: 'Belah tanah' },
  dalam: { lmb: 'Kamera', rmb: '', q: 'Lambai', e: 'Kamera', f: 'Pakai', v: '', shift: 'Lari', space: '', x: '' },
  tumpang: { lmb: 'Kamera', rmb: '', q: 'Lambai', e: 'Kamera', f: 'Turun', v: '', shift: 'Lari', space: '', x: '' },
  stir: { lmb: 'Klakson', rmb: '', q: 'Klakson', e: 'Kamera', f: 'Turun', v: 'Ke robot', shift: 'Ngebut', space: 'Rem', x: '' },
  laut: { lmb: 'Klakson', rmb: '', q: 'Klakson', e: 'Kamera', f: 'Turun', v: 'Ke robot', shift: 'Ngebut', space: 'Rem', x: '' }, jetski: { lmb: 'Klakson', rmb: '', q: 'Klakson', e: 'Kamera', f: 'Turun', v: 'Ke robot', shift: 'Ngebut', space: 'Rem', x: '' },
  pesawat: { lmb: '', rmb: '', q: '', e: 'Kamera', f: 'Turun', v: 'Ke robot', shift: 'Gas penuh', space: 'Angkat', x: '' }, udara: { lmb: '', rmb: '', q: '', e: 'Kamera', f: 'Parasut', v: 'Ke robot', shift: 'Gas penuh', space: 'Naik', x: 'Rendah' },
  helidarat: { lmb: '', rmb: '', q: '', e: 'Kamera', f: 'Turun', v: 'Ke robot', shift: '', space: 'Naik', x: '' }, heli: { lmb: '', rmb: '', q: '', e: 'Kamera', f: 'Parasut', v: 'Ke robot', shift: 'Melaju', space: 'Naik', x: 'Rendah' },
  waluku: { lmb: 'Plasma', rmb: 'Torpedo', q: 'Gravitasi', e: 'Ke angkasa', f: '', v: 'Keluar', shift: 'Dorong' }, 'waluku.a': { lmb: '', rmb: '', q: 'Tujuan', e: 'Loncat', f: '', v: 'Pulang', shift: 'Dorong' },
};
/** tinggi yang bisa dilangkahi robot */
const LANGKAH = 3.3;
const BACK = { palung: 'baling', pasang: 'baling', kabut: 'roket' }, DIAM = { v: 0, vy: 0, mode: 'ground', turn: 0, look: { yaw: 0, pitch: 0 }, boost: false, jet: 0, aim: new V3(0, 0, 1), ground: null };
export class Player {
  constructor(env, city, fx, bots, sfx, traffic, sea) {
    Object.assign(this, { env, city, fx, bots, sfx, traffic, sea }); this.dy = new Dahsyat(env, fx); this.mechs = { macan: new Mech(bots, 'macan', env.scene), gatot: new Mech(bots, 'gatot', env.scene), karvanth: new Karvanth(bots, env.scene), dewa: new Dewa(bots, env.scene), nika: new Nika(bots, env.scene), suluhan: new Suluhan(bots, env.scene), cakrabayu: new Cakrabayu(bots, env.scene), kalageni: new Kalageni(bots, env.scene), nawasena: new Nawasena(bots, env.scene), orang: new Orang(bots, env.scene, traffic.mat), guntur: new Guntur(bots, env.scene, traffic.mat), lintang: new Lintang(bots, env.scene, traffic.mat), waluku: new Waluku(bots, env.scene) }; this.kend = null; for (const k of ['cakrabayu', 'kalageni', 'nawasena']) this.mechs[k].kunci = (p) => { fx.sparks(p.x, p.y, p.z, 7, 7, [1, .8, .5]); sfx.play('kunci'); }; this.type = 'macan'; for (const k in this.mechs) this.mechs[k].root.visible = k === 'macan'; for (const k of ['karvanth', 'suluhan', 'cakrabayu', 'kalageni']) this.mechs[k].spark = (p) => { fx.sparks(p.x, p.y, p.z, 16, 9, this.gc); };
    this.pos = new V3(0, 0, 0); this.vel = new V3(); this.yaw = 0; this.mode = 'ground'; this.cam = { yaw: .5, pitch: .16, dist: 31, z: 1, cur: 31, fov: 58, p: new V3() }; this.en = 100; this.key = {}; this.tm = { x: 0, y: 0 }; this.shake = 0; this.cd = {}; this.side = 1; this.crT = 0; this.beamT = 0; this.sinceHit = 9; this.combo = 0; this.stop = 0; this.on = {}; this.tr = [fx.trail(22), fx.trail(22), fx.trail(22), fx.trail(22)]; this.warp(0, 0); this.floor = 0; this.airT = 0;
  }
  get m() { return this.mechs[this.type]; }
  get sp() { return SPEC[this.type]; }
  get back() { const c = this.m.cfg; return c.punggung || BACK[c.set] || ''; }
  get manusia() { return !!WARGA[this.type]; }
  /** sedang berwujud pahlawan super */
  get sakti() { return !!this.m.hero; }
  /** titik kosong terdekat untuk berdiri: [x, z] */
  bebas(x, z) { const man = this.manusia, R = man ? 1 : 9, st = man ? 3 : 9; let X = x, Z = z; for (let r0 = man ? 260 : 0; r0 < 520; r0 += st) { const r = r0 % 260, ru = r0 < 260; if (ru && r0 > 110) { r0 = 260 - st; continue; } let ok = false; for (let a = 0; a < 8; a++) { X = x + Math.cos(a * .785 + r) * r; Z = z + Math.sin(a * .785 + r) * r; if (!this.city.push(new V3(X, 0, Z), R, 0, 16).length && !((man || ru) && this.city.houseAt(X, Z, 1, man ? 0 : 5))) { ok = true; break; } } if (ok) break; } return [X, Z]; }
  /** kamera karakter sekarang: [tinggi sasaran, jarak, geser bahu, jari-jari uji] */
  lensa() { const S = this.sp, z = Math.max(1, this.cam.z), pr = this.env.cam.aspect < 1; if (this.kend === 'mobil') return [1.55, 8.4 * z * (pr ? 1.4 : 1), 0, .3]; if (this.kend === 'tank') return [7.2, 25 * z * (pr ? 1.4 : 1), 0, .3]; if (this.stir) return [1.7, 8 * z * (pr ? 1.3 : 1), 0, .3]; if (this.manusia) return [1.5, (this.sakti ? 4.1 : 3.3) * z * (pr ? 1.25 : 1), .62, .35]; return [S.eye * .92, S.dist * z * (pr ? 1.45 : 1), 3.2, 1]; }
  /** seberapa lega tempat kamera di belakang titik ini: 0 terjepit, 1 bebas penuh */
  ruang(x, z, yaw, pit, atas = 0) {
    const C = this.city, [e, D, g, r] = this.lensa(), y0 = Math.max(C.ground(x, z), SEA) + e + atas, cp = Math.cos(pit), dx = -Math.sin(yaw) * cp, dy = Math.sin(pit), dz = -Math.cos(yaw) * cp, gx = -Math.cos(yaw) * g, gz = Math.sin(yaw) * g, isi = (a, b, c) => C.solid(a, b, c) || b < 26 && C.houseAt(a, c, b - .8, r);
    if (isi(x, y0, z) || isi(x + gx, y0, z + gz)) return 0; for (let i = 1; i <= 24; i++) { const s = D * 1.08 * i / 24, k = Math.min(1, s / (D * .22)); if (isi(x + dx * s + gx * k, y0 + dy * s, z + dz * s + gz * k)) return Math.max(0, s / D - .12); } if (atas) return 1;
    let n = 1; for (let i = 2; i < 12; i++) { const u = i / 12; if (isi(x + dx * D * u, y0 + dy * D * u - e * .8 * (1 - u), z + dz * D * u)) { n -= .22; break; } } for (const q of [-.42, .42]) if (isi(x + dx * D + Math.cos(yaw) * D * q, y0 + dy * D, z + dz * D - Math.sin(yaw) * D * q)) n -= .06; return n;
  }
  /** tempat mendarat yang lega untuk karakter dan kameranya: [x, z, arah pandang] */
  pijak(x, z, yaw) {
    const C = this.city, kecil = this.manusia || this.kend === 'mobil', R = this.stir ? 2.6 : this.manusia ? 1.2 : kecil ? 3 : 9, st = kecil ? 4 : 10, N = kecil ? 130 : 260, y0 = yaw ?? this.cam.yaw, pit = yaw === undefined ? this.cam.pitch : .02, [e, D] = this.lensa(), darat = C.ground(x, z) > -1.5 || !!C.kali(x, z), belok = yaw === undefined ? [0, .8, -.8, 1.6, -1.6, 2.4, -2.4, 3.14] : [0, .3, -.3, .6, -.6, 1, -1, 1.6, -1.6], bb = yaw === undefined ? .03 : .14; let b = null;
    for (let r = 0; r < N * .75; r += st) { if (b && b[3] >= 1 - r / N) break;
      for (let a = 0; a < (r ? 8 : 1); a++) { const X = x + Math.cos(a * .785 + r) * r, Z = z + Math.sin(a * .785 + r) * r; let s0 = 1 - r / N; if (darat && C.ground(X, Z) < -.6) s0 -= .6; if (C.houseAt(X, Z, 1, kecil ? R : 5)) { if (this.manusia) continue; s0 -= .35; } if (b && s0 <= b[3] || C.push(new V3(X, 0, Z), R, 0, Math.max(3, this.sp.h + 2)).length) continue;
        for (const q of belok) { const w = y0 + q; let s = s0 - Math.abs(q) * bb; if (b && s <= b[3]) break; s -= 1 - this.ruang(X, Z, w, pit); if (b && s <= b[3]) continue; const f = D * .4; if (C.solid(X + Math.sin(w) * f, e, Z + Math.cos(w) * f)) s -= .1; if (!b || s > b[3]) b = [X, Z, w, s]; } } }
    return b && b[3] > -.4 ? b : [...this.bebas(x, z), y0];
  }
  /** teleport ke petak yang belum termuat: titik mendarat dipilih ulang setelah bangunannya ada */
  menata(dt) {
    const T = this.tata, p = this.pos; T.t += dt; if (T.t > 14) { this.tata = null; return; } if (T.t < .1 || !this.city.siap(p.x, p.z, 110, T.t < 1.6)) return; this.tata = null; if (this.mode === 'fly') return;
    const pergi = Math.hypot(p.x - T.X, p.z - T.Z) > 14, jepit = this.city.houseAt(p.x, p.z, p.y + 1, this.manusia ? .4 : 0) || this.city.solid(p.x, p.y + 1.5, p.z); if (T.kam && !pergi) this.warp(T.x, T.z, T.yaw, 1); else if (jepit) this.warp(p.x, p.z, undefined, 1);
  }
  warp(x, z, yaw, kam) { if (this.tumpang) this.G.naik.lepas(); if (this.dalam) this.G.ruang.lepas(); const man = this.manusia, siap = this.city.siap(x, z, 110), [X, Z, W] = kam && siap && this.kend !== 'jet' && this.kend !== 'kapal' ? this.pijak(x, z, yaw) : this.bebas(x, z); this.tata = siap ? null : { x, z, yaw, kam, t: 0, X, Z }; this.pos.set(X, Math.max(this.city.ground(X, Z), this.city.ground(X, Z) < -8 ? SEA - 4 : -99) + .1, Z); this.vel.set(0, 0, 0); this.mode = 'air'; let naik = this.kend === 'jet' ? 130 : 45; if (kam && (this.kend === 'jet' || this.kend === 'kapal')) while (naik < 420 && this.ruang(X, Z, yaw ?? this.cam.yaw, .02, naik) < 1) naik += 40; if (this.kend === 'jet') { this.pos.y += naik; this.mode = 'fly'; this.pit = 0; this.laju = 105; this.e0 = 1; this.m.kk = 1; this.aman = 3; this.angkat = 0; } if (this.kend === 'kapal') { this.pos.y += naik; this.mode = 'fly'; this.pit = this.laju = this.vz2 = 0; this.darat = false; this.luncur = 0; } this.py = undefined; this.ride = false; if (yaw !== undefined) { this.yaw = yaw; this.cam.yaw = yaw; } if (kam) { if (W !== undefined) this.cam.yaw = W; this.cam.z = Math.max(1, this.cam.z); } this.cam.nk = 0; this.cam.snap = 1; if (this.parked && !man) this.lepas(); if (this.stir) this.G.ambil.pindah(); this.on.warp?.(); }
  /** robot yang diparkir hilang dari dunia */
  lepas() { if (this.parked && this.parked !== this.m) this.parked.root.visible = false; this.parked = null; }
  dekat() { return this.parked ? Math.hypot(this.parked.root.position.x - this.pos.x, this.parked.root.position.z - this.pos.z) : 1e9; }
  /** tombol V: robot berubah wujud, manusia naik lagi ke robotnya */
  ubah() { if (this.stir) this.G.ambil.lepas(); if (this.tumpang) this.G.naik.lepas(); if (this.dalam) this.G.ruang.lepas(); this.pay = null; if (this.kend === 'kapal') return this.on.keluar?.(); if (this.m.berubah) ganti(this); else if (this.manusia) this.naik(); else if (!this.m.bentuk) this.on.tetap?.(); else if (this.kend) pulang(this); else mulai(this); }
  /** manusia naik lagi ke robot yang diparkir; kalau jauh, robot terakhir dipanggil ke sini */
  naik() { if (this.manusia) this.swap(this.dekat() < 40 ? this.parked.type : this.akhir || 'macan'); }
  /** ganti karakter: t = nama, kosong = berikutnya sesuai urutan. Turun dari robot membuat robot itu parkir di tempat */
  swap(t) {
    if (this.G?.ang?.on) { this.on.pulangDulu?.(); return; }
    const a = this.m, man = this.manusia, tm = !!WARGA[t || URUT[(URUT.indexOf(this.type) + 1) % URUT.length]]; if (!t) t = URUT[(URUT.indexOf(this.type) + 1) % URUT.length]; if (t === this.type) return; if (this.stir) this.G.ambil.lepas(); if (this.tumpang) this.G.naik.lepas(); if (this.dalam) this.G.ruang.lepas(); this.pay = null; if (!man) this.akhir = this.type; if (this.beamT > 0) this.beamT = 0; bersihJurus(this); if (a.kapal) bersihKapal(this); this.later2 = null; const b = this.mechs[t], show = this.on.show?.(), kd = this.kend, turun = tm && (kd === 'mobil' || kd === 'tank') && !show && this.mode === 'ground'; this.kend = null; if (a.bentuk && !turun) batal(this, a); if (b.bentuk) { if (man && this.parked === b && b.kk >= 1 && this.dekat() < 60) this.kend = b.bentuk; else batal(this, b); } a.act = null; a.root.visible = false; this.ride = false;
    if (man && tm) { if (this.mode === 'fly') this.mode = 'air'; }
    else if (tm && !show && this.mode === 'ground' && !this.roofed && this.city.ground(this.pos.x, this.pos.z) > SEA) { this.lepas(); a.root.visible = true; this.parked = a; a.root.position.copy(this.pos); if (a.kapal) a.root.position.y += TINGGI; a.root.rotation.set(0, this.yaw, 0); const f = this.sp.r + 5.5; let best = null; for (let i = 0; i < 12 && !best; i++) { const an = this.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * .52, x = this.pos.x + Math.sin(an) * f, z = this.pos.z + Math.cos(an) * f; if (!this.city.push(new V3(x, 0, z), .8, 0, 3).length && !this.city.houseAt(x, z, 1)) best = [x, z]; } if (best) { this.pos.set(best[0], this.city.ground(...best) + .1, best[1]); } }
    else if (man && this.parked === b && this.dekat() < 60) { this.pos.copy(b.root.position); if (b.kapal) this.pos.y -= TINGGI; this.yaw = b.root.rotation.y; this.parked = null; }
    else if (man && !show) { this.type = t; this.lepas(); const [x, z] = [this.pos.x, this.pos.z], y = this.yaw; if (this.mode !== 'swim') this.warp(x, z, y); this.pos.y += 14; this.mode = this.mode === 'swim' ? 'swim' : 'air'; }
    else if (!tm) this.lepas();
    if (b.kapal) { this.kend = 'kapal'; this.laju = this.pit = this.vz2 = this.luncur = this.gaung = 0; this.rol = this.tr0 = 0; this.vel.set(0, 0, 0); this.darat = show || this.mode === 'ground' && man; if (!show && !this.darat && this.mode !== 'fly') this.pos.y += 9; this.mode = 'fly'; }
    this.type = t; b.root.visible = true; b.act = null; b.jadi?.(show); if (this.mode === 'fly' && tm) { this.mode = 'air'; } if (b.build.length && b.meshes.length) { b.build('semua'); for (const m of b.meshes) m.pop = 0; } else if (b.look1) b.pulse = 1; this.vel.multiplyScalar(tm ? 0 : 1); this.cam.snap = 1; this.cam.cur = this.sp.dist; this.cam.dist = this.sp.dist; this.env.bay.jangkau(tm); this.env.cam.near = tm ? .12 : .6; this.env.cam.updateProjectionMatrix();
    if (!tm) { const c = b.mat.u.uPal.value[5]; this.fx.wave(this.pos.x, this.pos.y, this.pos.z, 26, [c.r * 1.5, c.g * 1.5, c.b * 1.5], .8); this.sfx.play('pasang'); } this.tint(); this.on.swap?.();
  }
  tint() { const c = this.m.mat.u.uPal.value[5]; for (const t of this.tr) t.m.material.uniforms.c.value.copy(c); this.fx.beam.material.uniforms.c.value.copy(c); this.gc = [c.r, c.g, c.b]; }
  aimRay() { const c = this.env.cam, k = this.G?.kunci?.titik(), d = k ? k.sub(c.position).normalize() : c.getWorldDirection(new V3()); return [c.position, d]; }
  target(max = 900) { const [o, d] = this.aimRay(), s = o.distanceTo(this.pos) * .8, h = this.city.ray(o.clone().addScaledVector(d, s), d, max); return h.p; }
  /** kekuatan pahlawan super: k = l, r, q, e */
  kuasa(k) { if (!this.m.ub && this.m.hero) this.m.o.aksi(this, k); }
  /** ledakan ke segala hal: kota, lalu lintas, kapal. Besar tampilannya menurut asalnya: o.biasa pukulan biasa (percikan dan debu), jurus q dan e serta senjata langit (o.luka) paling heboh, sisanya tembakan biasa (ledakan kecil) */
  hit(p, r, k, dir, o) { if (!(o?.dmg < 1) && (!this.manusia || this.sakti) && !this.on.show?.()) { const besar = o?.biasa ? 1 : o?.luka || U.uTime.value < (this.jurusS || 0) ? 3 : 2; this.G?.bersama?.ledak(p, ...(besar < 2 ? [Math.min(r, 8.3), Math.min(k, 8.8 / Math.min(r, 8.3))] : besar < 3 ? [r * .72, k * .8] : [r, k])); const [a, b] = this.dy.kena(p, r, k, this.type, this, besar); r *= a; k *= b; } else if (r > 2.5) this.G?.bersama?.ledak(p, r, k * .5); if (!this.on.show?.()) this.G?.luka?.ledakan(p, r, k, o?.luka, o?.dmg < 1 ? o.dmg : 1); const a = this.city.blast(p, r, k, dir, o), c = this.traffic.hit(p, r, k), s = this.sea.hitShips(p, r, k, this.fx); if (a.holy) this.on.holy?.(); a.n = a.h + a.pan + c + s + a.fall.length; if (c) { this.city.stat.rp += c * 2.3e8; this.city.stat.mobil = (this.city.stat.mobil || 0) + c; } return a; }

  // ---------- serangan ----------
  can(n, cd, en = 0) { if ((this.cd[n] || 0) > 0 || this.en < en) { if (this.en < en) this.on.low?.(); return false; } this.cd[n] = cd; this.en -= en; if (n === 'q' || n === 'e') { this.jurusS = U.uTime.value + (n === 'e' ? 8 : 5); if (!this.kend) this.dy.siap(this, n === 'e'); } return true; }
  melee(ketuk = false) {
    if (this.manusia) return this.kuasa('l'); if (this.kend) return senjata(this, 'l'); const m = this.m, c = m.cfg; if (m.act && m.act.t / m.act.dur < .62 || this.beamT > 0 || m.kk > .3) return; const D = this.sinceHit < 1.1 ? ++this.combo : (this.combo = 0); this.side = -this.side; this.sinceHit = 0; const f = new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)), at = (d, y) => this.pos.clone().addScaledVector(f, d).setY(this.pos.y + y);
    if (this.type === 'nika') {
      if (m.act?.name === 'sonik') return;
      m.start('tebas', .62, { ketuk, side: this.side, at: .52, hit: () => {
        const o = m.pedang.localToWorld(new V3(0, -88, 0));
        this.sfx.play('bilah');
        this.strike(o, 8.5, 1.42, new V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)));
        this.fx.sparks(o.x, o.y, o.z, 9, 14, [.66, .08, 1]);
      } });
    }
    else if (this.type === 'dewa') {
      if (m.act && m.act.name !== 'cakar') return;
      m.start('cakar', .56, { side: this.side, at: .48, hit: () => this.strike(at(5, 5), 5, 1.35, f) });
      this.sfx.play('bilah');
    }
    else if (m.bentuk) pukul(this, D, f, at);
    else if (this.type === 'karvanth') { const sp = Math.hypot(this.vel.x, this.vel.z); if (sp > 28 || this.mode === 'air') { if (this.mode === 'ground') { this.vel.y = 17; this.vel.addScaledVector(f, 22); this.mode = 'air'; } else this.vel.addScaledVector(f, 14); m.start('terkam', .9, { at: .48, hit: () => { for (const [d, y] of [[9, 4], [13, 7]]) this.strike(at(d, y), 11, 1.6, f); } }); } else if (D % 3 === 2) m.start('injak', .85, { at: .5, hit: () => { const q = at(5, 1); this.strike(q, 11.5, 1.2, f); this.retak(q, 9); } }); else { if (this.mode === 'ground') this.vel.addScaledVector(f, 15); m.start('cakar', .6, { side: this.side > 0 ? 1 : -1, at: .44, hit: () => this.strike(at(10, 5), 11, 1.55, f) }); } this.sfx.play('whoosh'); this.sfx.play('servo'); }
    else if (this.type === 'suluhan') { if (this.mode === 'ground') this.vel.addScaledVector(f, 11); if (D % 3 === 2) m.start('silang', .84, { side: this.side, at: .42, hit: () => { this.strike(at(10, 9), 12.5, 1.7, f); const o = at(9, 9); this.fx.wave(o.x, o.y, o.z, 14, this.gc, .35); this.fire(o, 240, { w: 1.1, l: 7, c: this.gc, r: 11, k: 1.3 }); } }); else m.start('tebas', .54, { side: this.side, at: .4, hit: () => this.strike(at(10.5, 9), 11, 1.3, f) }); this.sfx.play('bilah'); this.sfx.play('servo'); }
    else if (this.type === 'macan') { const E = c.cakar === 'energi', sp = Math.hypot(this.vel.x, this.vel.z);
      if (sp > 30 || this.mode === 'air') { if (this.mode === 'ground') { this.vel.y = 15; this.vel.addScaledVector(f, 24); this.mode = 'air'; } else this.vel.addScaledVector(f, 14); this.sfx.play('auman', 0, .55); m.start('terkam', .85, { at: .46, hit: () => { for (const [d, y] of [[9, 4], [13, 8]]) this.strike(at(d, y), E ? 11.5 : 9.5, E ? 1.7 : 1.35, f); } }); }
      else if (D % 4 === 3 && m.cfg.ekor === 'gada') { m.start('cakar', .6, { side: this.side, at: .4, hit: () => this.strike(at(9, 5), 13, 1.8, f) }); } else { if (this.mode === 'ground') this.vel.addScaledVector(f, 9); m.start('cakar', .56, { side: this.side, at: .42, hit: () => this.strike(at(9.5, 5.5), E ? 10 : 8.5, E ? 1.25 : .95, f) }); } this.sfx.play('whoosh'); }
    else { const s = this.side, w = s > 0 ? c.kiri : c.kanan; if (this.mode === 'ground') this.vel.addScaledVector(f, 8); if (w === 'meriam') { this.cannon(s > 0 ? 0 : 1); return; } if (w === 'keris') m.start('tebas', .58, { side: s, v: D % 3 === 2 ? 0 : 1, at: .42, hit: () => { this.strike(at(9, 10), 10, 1.35, f); } }); else if (w === 'bor') m.start('pukul', .95, { side: s, at: .4, hit: () => { for (let i = 0; i < 4; i++) this.later(i * .09, () => this.strike(at(8 + i * 2.4, 10), 7.5, .85, f)); } }); else m.start('pukul', w === 'perisai' ? .62 : .5, { side: s, at: .42, hit: () => this.strike(at(8, 10), w === 'perisai' ? 10 : 8.5, w === 'perisai' ? 1.2 : 1.05, f) }); this.sfx.play('whoosh'); this.sfx.play('servo'); }
  }
  /** tanah retak dan debu menyembur di titik hantam */
  retak(q, r) { const g = this.city.ground(q.x, q.z); if (q.y > g + 9) return; this.fx.retakan(q.x, g, q.z, r); this.fx.cincin(q.x, g + .4, q.z, r * 1.5, .6); this.fx.chunks(q.x, g + 1, q.z, 7, 12, .7); this.shake = Math.max(this.shake, .38); this.sfx.play('land', 0, .7); }
  strike(p, r, k, f) { if (this.mode === 'fly') p.addScaledVector(this.vel, .06); const a = this.hit(p, r, k * this.sp.hp, f, { biasa: 1 }); if (a.n) { this.stop = .045; this.shake = Math.max(this.shake, Math.min(.36, .24 * k)); this.sfx.play('hit'); this.fx.sparks(p.x, p.y, p.z, 12, 20, this.gc); this.fx.dust(p.x, p.y, p.z, r * .5, .55); this.fx.chunks(p.x, p.y, p.z, 7, 14, .8); } return a; }
  later(t, f) { (this.q ||= []).push([t, f]); }
  cannon(i) { const m = this.m; if (!this.can('m' + i, .34, 5)) return; m.start('tembak', .5, { arm: i, at: .3, hit: () => { const p = m.arms[i].muz.getWorldPosition(new V3()); this.fire(p, 330, { w: .5, l: 11, c: [1, .62, .22], r: 9.5, k: 1.15 }); } }); }
  fire(p, v, o) { const d = this.target().sub(p).normalize(); this.fx.shoot(p, d, v, { ...o, hit: (q, dd) => { this.hit(q, o.r, o.k, dd); this.fx.boom(q, o.r * .85, .8, o.c); this.fx.chunks(q.x, q.y, q.z, 8, 16, .8); this.sfx.play('boom', q.distanceTo(this.pos), .75); this.shake = Math.max(this.shake, .5 / (1 + q.distanceTo(this.pos) / 60)); } }); this.fx.moncong(p, d, o.w * 3.4, o.c); this.env.boom(p, .22, o.c); this.sfx.play('shot'); this.shake = Math.max(this.shake, .16); }
  shoot() { const m = this.m; if (!this.on.show?.() && this.G?.langit?.tembak()) return; if (this.manusia) return this.kuasa('r'); if (this.kend) return senjata(this, 'r'); if (this.beamT > 0 || m.kk > .3) return; if (!(this.type === 'karvanth' && m.cfg.set === 'badai') && jurus(this, 'r')) return; if (m.bentuk) return tembak(this);
    if (this.type === 'suluhan') { const M = m.on === 'mercu' && !m.sw; if (!this.can('g', M ? .7 : .5, M ? 10 : 7)) return; if (!m.act) m.start('suar', .5); if (M) for (const i of [0, 1]) this.later(.05 + i * .09, () => this.fire(m.laras(i), 300, { w: .7, l: 8, c: this.gc, r: 12, k: 1.55 })); else for (let i = 0; i < 6; i++) this.later(.03 + i * .035, () => this.fire(m.laras(i), 420, { w: .24, l: 12, c: this.gc, r: 6.5, k: .5 })); return; }
    if (this.type === 'karvanth' && m.cfg.set === 'badai') { if (!this.can('g', .5, 8)) return; if (!m.act) m.start('tembak', .36); const a = m.mz.getWorldPosition(new V3()).add(new V3(0, 3.2, 0)), h = this.target(420), d = h.clone().sub(a).normalize(); this.fx.petir(a, h, [.62, .46, 1], 3.2); this.hit(h, 9, 1.1, d); this.fx.boom(h, 4, .3, [.7, .6, 1]); this.fx.sparks(h.x, h.y, h.z, 26, 24, [.7, .6, 1]); this.sfx.play('petir', h.distanceTo(this.pos) * .4); this.shake = Math.max(this.shake, .35); return; }
    if (this.type === 'karvanth') { if (!this.can('g', .3, 5)) return; if (!m.act) m.start('tembak', .3); this.fire(m.mz.getWorldPosition(new V3()), 350, { w: .46, l: 11, c: [1, .58, .16], r: 9, k: 1.05 }); return; }
    if (m.guns) { if (!this.can('g', .3, 6)) return; this.gi = 1 - (this.gi || 0); if (!m.act) m.start('tembak', .32); this.fire(m.guns[this.gi].getWorldPosition(new V3()), 380, { w: .55, l: 13, c: [1, .6, .2], r: 11, k: 1.35 }); return; } if (this.type === 'gatot') { const i = m.arms.findIndex((a) => a.k === 'meriam'); if (i >= 0 && !m.act) { this.cannon(i); return; } } if (!this.can('s', .24, 4)) return; if (!m.act) m.start('mulut', .24); this.fire(m.mz.getWorldPosition(new V3()), 340, { w: .34, l: 9, c: this.gc, r: 7, k: .75 }); }
  special() {
    if (this.manusia) return this.kuasa('q'); if (this.kend) return senjata(this, 'q'); if (this.beamT > 0 || this.m.kk > .3) return; if (jurus(this, 'q')) return; if (!this.can('q', 6, 30)) return; const m = this.m, t = this.type === 'macan' || this.type === 'karvanth', S3 = this.type === 'suluhan'; m.start(t ? 'auman' : S3 ? 'kepak' : 'hentak', t ? 1.7 : 1.05, { at: t ? .2 : .52, hit: () => { const p = this.pos.clone(); this.shake = 1.4; this.sfx.play(t ? 'auman' : S3 ? 'kabut' : 'horn'); this.env.shock(p.clone().setY(p.y + 6), 9); if (S3) { this.fx.wave(p.x, p.y + 12, p.z, 26, this.gc, .5); for (let i = 0; i < 60; i++) { const a = rnd(6.283), r = rnd(4, 12); this.fx.add(2, p.x + Math.cos(a) * r, p.y + rnd(8, 22), p.z + Math.sin(a) * r, Math.cos(a) * rnd(14, 34), rnd(-4, 12), Math.sin(a) * rnd(14, 34), rnd(.8, 1.9), rnd(.4, .9), .15, ...this.gc); } } if (this.type === 'karvanth' && m.cfg.set === 'badai') for (let i = 0; i < 9; i++) this.later(.1 + i * .07, () => { const a = rnd(6.28), R = rnd(20, 55), e = new V3(p.x + Math.cos(a) * R, 0, p.z + Math.sin(a) * R); e.y = this.city.ground(e.x, e.z) + 1; this.fx.petir(this.pos.clone().setY(this.pos.y + 11), e, [.62, .46, 1], 3.6); this.sfx.play('petir', R); }); if (!t) this.sfx.play('land'); const g = this.city.ground(p.x, p.z), low = p.y < g + 30; for (let i = 0; i < 3; i++) this.later(i * .12, () => this.fx.wave(p.x, p.y + (low ? 0 : 5), p.z, 34 + i * 18, this.gc.map((v) => v * 1.3 + .1), .8)); if (low && !t) this.fx.retakan(p.x, p.y, p.z, 24, { w: this.gc, k: .8 }); if (low) this.fx.cincin(p.x, p.y + .5, p.z, 60, 2);
      for (const [R, n, d] of [[16, 6, .05], [34, 11, .2], [52, 16, .36]]) for (let i = 0; i < n; i++) { const a = (i + rnd(.5)) / n * 6.283; this.later(d + rnd(.05), () => { const q = new V3(p.x + Math.cos(a) * R, p.y + 5, p.z + Math.sin(a) * R); this.hit(q, 10.5, t ? .8 : 1.05, new V3(Math.cos(a), 0, Math.sin(a))); if (low && i % 2 === 0) this.fx.dust(q.x, p.y, q.z, 8, .7); }); } } });
  }
  beam() { if (this.manusia) return this.kuasa('e'); if (this.kend) return senjata(this, 'e'); if (this.beamT > 0 || this.m.kk > .3) return; this.beamJ = null; if (jurus(this, 'e')) return; if (!this.can('e', 8, 45)) return; this.beamT = 2.5; this.beamD = null; this.m.start('laser', 2.5); this.sfx.play(this.type === 'suluhan' ? 'kabut' : 'horn', 0, .5); }

  // ---------- gerak ----------
  /** terbaring atau sedang berangkat teleport: tombol dan analog tidak berlaku, laju mendatar habis */
  terkunci(dt) { for (const k in this.key) this.key[k] = false; this.tm.x = this.tm.y = 0; if (this.G) this.G.lmb = this.G.rmb = 0; const e = Math.exp(-dt * 7); this.vel.x *= e; this.vel.z *= e; if (this.laju) this.laju *= e; if (this.mode === 'fly' || this.mode === 'swim') this.vel.y *= e; }
  update(dt, look) {
    if (this.G?.ang?.on) { this.G.ang.update(dt); return; } if (this.tata) this.menata(dt); if (this.G?.luka?.mati || this.G?.pindah?.sibuk) this.terkunci(dt);
    if (this.parked && this.parked !== this.m) { const b = this.parked, d = this.dekat(); if (d > 1500) this.lepas(); else { DIAM.look.yaw = Math.sin(U.uTime.value * .3) * .3; b.act = null; b.update(dt, DIAM); b.steps.length = 0; } }
    misil(this, dt); majuJurus(this, dt); badai(this, dt); if (this.manusia) { if (this.tumpang) { this.G.naik.jalan(dt); return; } if (this.dalam) { this.G.ruang.jalan(dt); return; } if (this.stir) this.G.ambil.jalan(dt); else (this.sakti || this.m.ub ? ksatria : langkah)(this, dt); return; } if (this.kend) { kendara(this, dt); return; }
    const S = this.sp, K = this.key, c = this.cam, C = this.city, p = this.pos, v = this.vel, m = this.m; if (this.stop > 0) { this.stop -= dt; dt *= .12; } for (const k in this.cd) this.cd[k] -= dt; this.sinceHit += dt; if (this.q) { for (const e of this.q) e[0] -= dt; const r = this.q.filter((e) => e[0] <= 0); this.q = this.q.filter((e) => e[0] > 0); r.forEach((e) => e[1]()); }
    let ix = (K.d ? 1 : 0) - (K.a ? 1 : 0) + this.tm.x, iy = (K.w ? 1 : 0) - (K.s ? 1 : 0) + this.tm.y; const il = Math.hypot(ix, iy); if (il > 1) { ix /= il; iy /= il; } const want = Math.min(1, il), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), dx = fx * iy - fz * ix, dz = fz * iy + fx * ix, back = this.back; if (look) { this.idle = 1; }
    const bst = K.shift && want > .1 && this.en > 1 && !this.tired; if (this.en <= 1) this.tired = true; if (this.en > 22) this.tired = false; const gnd = C.ground(p.x, p.z), /* dasar kawah meteor ada di bawah muka laut tetapi kering */ kering = !!C.relief && !!C.relief(p.x, p.z), depth = kering ? 0 : SEA - gnd, under = !kering && p.y < SEA - 2.5; if (depth > 8 && p.y < SEA - 4 && this.mode !== 'fly') { if (this.mode !== 'swim') { this.mode = 'swim'; if (v.y < -8) { this.fx.splash(p.x, p.z, 13, 1.8); this.sfx.play('splash'); } v.y *= .3; } }
    let sp = Math.hypot(v.x, v.z), turn = 0, jet = 0; const sprint = K.shift && K.w !== false && bst; let boosting = false;
    const face = (yaw, rate) => { const d = angd(this.yaw, yaw), s = clamp(d * 6, -rate, rate); this.yaw += s * dt; turn = s; };
    const menembak = this.type === 'nika' && this.beamT > 0;
    if (menembak) this.yaw = c.yaw;
    if (this.type === 'dewa' && m.act?.name === 'tornado' && !this.G?.luka?.mati && !this.G?.pindah?.sibuk) {
      // Terjang sesuai arah bidikan. Tabrakan dan pijakan tetap ditangani seperti biasa.
      const k = m.act.t / m.act.dur;
      const laju = 45 * sstep(.09, .24, k) * (1 - sstep(.76, .95, k));
      face(c.yaw, 4.2);
      v.x = laju * Math.sin(this.yaw);
      v.z = laju * Math.cos(this.yaw);
      if (this.mode === 'air') { this.airT += dt; v.y -= 40 * dt * (this.ringan ?? 1); }
      else v.y = 0;
    } else if (this.mode === 'ground' || this.mode === 'air') {
      const heavy = m.act && ['auman', 'hentak', 'laser', 'salvo', 'surya'].includes(m.act.name), wade = depth > 1 && p.y < SEA ? clamp(1 - depth / 16, .45, 1) : 1; let tv = heavy ? 0 : want * (bst ? S.boost * (back === 'roket' ? 1.22 : 1) : K.alt || (this.tm.on && want < .75) ? S.walk : S.run) * wade; if (bst && sp > S.run * .8) { boosting = true; jet = 1; this.en -= dt * 7; }
      if (want > .08 && !heavy && !menembak) face(Math.atan2(dx, dz), S.turn * lerp(1, .5, sstep(20, 80, sp))); else if (this.beamT > 0) face(c.yaw, 2.2);
      const f = this.mode === 'ground' ? S.acc : .9, al = want > .08 ? Math.max(.25, Math.cos(angd(this.yaw, Math.atan2(dx, dz)))) : 1, X = Math.sin(this.yaw) * tv * al, Z = Math.cos(this.yaw) * tv * al, kk = tv < sp ? (this.mode === 'ground' ? 4.2 : .35) : f * (bst ? .75 : 1); v.x = damp(v.x, X, kk, dt); v.z = damp(v.z, Z, kk, dt);
      if (this.mode === 'ground') { if (K.space && !this.jl && !heavy) { v.y = S.jump * (bst ? 1.15 : 1); this.mode = 'air'; this.airT = 0; this.jl = true; this.sfx.play('dash', 0, .8); this.sfx.play('servo'); this.fx.dust(p.x, p.y, p.z, 9, 1.2); } }
      else { this.airT += dt; v.y -= 40 * dt * (this.ringan ?? 1); if (K.space && !this.jl) { this.fly(); } } if (!K.space) this.jl = false;
    } else if (this.mode === 'fly' && this.type === 'nika' && m.act?.name === 'sonik' && !this.G?.luka?.mati && !this.G?.pindah?.sibuk) {
      // Dorongan maju tanpa perlu menahan W. Naik dulu bila dekat tanah.
      face(c.yaw, 3.8);
      const tinggi = p.y - gnd, sudut = clamp(-c.pitch, lerp(.19, -.85, sstep(4, 35, tinggi)), .85);
      const laju = lerp(260, 430, sstep(0, .34, m.act.t)) * (1 - .58 * sstep(.95, 1.25, m.act.t));
      const d = new V3(Math.sin(this.yaw) * Math.cos(sudut), Math.sin(sudut), Math.cos(this.yaw) * Math.cos(sudut));
      v.copy(d).multiplyScalar(laju);
      boosting = true; jet = 1.6;
      if (laju > 340) this.fx.kerucut(p.clone().setY(p.y + 11), d, laju, 7, 6);
    } else if (this.mode === 'fly') {
      const top = bst ? S.flyB * ({ sayap: 1.35, roket: 1.9, baling: .8 }[back] || 1) : S.fly * (back === 'sayap' ? 1.2 : 1), cp = Math.cos(c.pitch * 1.0), sy = -Math.sin(c.pitch) * 1.25; const V = new V3(dx * cp, iy > 0 ? sy * iy : -sy * Math.min(0, iy) * -.4, dz * cp).multiplyScalar(top); const uy = (K.space ? 1 : 0) - (K.x || K.control ? 1 : 0); V.y += uy * (bst ? 58 : 34); const kk = V.length() > v.length() ? (bst ? 1.15 : 1.9) : 1.5; v.x = damp(v.x, V.x, kk, dt); v.y = damp(v.y, V.y, 2.4, dt); v.z = damp(v.z, V.z, kk, dt); if (want > .08 && !menembak) face(Math.atan2(dx, dz), 2.6); else if (this.beamT > 0) face(c.yaw, 2.2); jet = .35 + .3 * want + (bst ? .6 : 0); boosting = bst; if (bst) this.en -= dt * 4; if (p.y < SEA - 6 && depth > 9) { this.mode = 'swim'; this.fx.splash(p.x, p.z, 16, 2.4); this.sfx.play('splash'); this.shake = .8; v.multiplyScalar(.45); }
    } else { // berenang
      const top = (bst ? 2 : 1) * S.swim * (back === 'baling' ? 1.9 : 1), sy = -Math.sin(c.pitch) * 1.15, V = new V3(dx, sy * Math.max(0, iy), dz).multiplyScalar(top); V.y += ((K.space ? 1 : 0) - (K.x || K.control ? 1 : 0)) * 17; v.x = damp(v.x, V.x, 1.8, dt); v.y = damp(v.y, V.y, 2.2, dt); v.z = damp(v.z, V.z, 1.8, dt); if (want > .08) face(Math.atan2(dx, dz), 2.2); if (bst) { this.en -= dt * 4; boosting = true; } jet = bst ? .35 : 0; if (Math.random() < dt * (3 + v.length() * .5)) this.fx.bubbles(p.x - Math.sin(this.yaw) * 5, p.y + 6, p.z - Math.cos(this.yaw) * 5, 2, 2.5);
      if (p.y > SEA - 5.2) { p.y = damp(p.y, SEA - 5.2, 6, dt); if (v.y > 0) v.y *= .6; if (K.space && !this.jl) { this.jl = true; this.jw = (this.jw || 0) + 1; } if (K.space) { this.up = (this.up || 0) + dt; if (this.up > .55) { this.up = 0; this.fly(); v.y = 44; this.fx.splash(p.x, p.z, 15, 2.4); this.sfx.play('splash'); } } else this.up = 0; } if (!K.space) this.jl = false; if (depth < 7) this.mode = 'ground';
    }
    this.en = clamp(this.en + dt * (boosting ? 0 : 13), 0, 100); this.boost = boosting; const pecah = Math.min(12, Math.max(1, Math.ceil(v.length() * dt / (S.r * .42)))); for (let i = 0; i < pecah; i++) { const x0 = p.x, z0 = p.z; p.addScaledVector(v, dt / pecah); if (this.tabrak(S, v.length()) && C.batal(p, x0, z0, p.y + LANGKAH, p.y + S.h)) { v.x *= .7; v.z *= .7; } } this.crT -= dt; this.sayap(S, dt); sp = Math.hypot(v.x, v.z); const spd = this.mode === 'fly' || this.mode === 'swim' ? v.length() : sp;
    // lantai: tanah atau atap
    const g2 = C.ground(p.x, p.z), rf = p.y > -3 ? Math.max(C.roof(p.x, p.z, p.y, LANGKAH), C.dek(p.x, p.z, p.y + LANGKAH)) : -1e9, fl = Math.max(g2, rf); this.floor = fl; this.roofed = rf > g2;
    if (this.mode === 'ground') { if (p.y > fl + 1.6) { this.mode = 'air'; v.y = Math.min(v.y, 0); this.airT = 1; } else { p.y = damp(p.y, fl, 18, dt); v.y = 0; } if (depth > 9 && !this.roofed) this.mode = 'swim'; }
    else if (p.y <= fl) { if (this.mode === 'swim') { p.y = fl; v.y = Math.max(0, v.y); } else { const im = -v.y; p.y = fl; if (this.mode === 'air' || this.mode === 'fly' && (v.y < -3 || K.x || K.control)) { const wasF = this.mode === 'fly'; this.mode = 'ground'; v.y = 0; this.tdr = im; if (im > 9) { angin.hembus(p.x, p.z, 42, Math.min(20, im * .5), .6); m.act || m.start('mendarat', .5); this.sfx.play('land', 0, clamp(im / 45, .3, 1.2)); this.shake = Math.max(this.shake, im / 46); this.fx.dust(p.x, p.y, p.z, 8 + im * .12, 1.4); if (im > 34 && !this.roofed) { this.fx.retakan(p.x, p.y, p.z, 10 + im * .11); this.fx.cincin(p.x, p.y + .3, p.z, 16 + im * .3, .8); this.fx.chunks(p.x, p.y + 1, p.z, 20, 20, 1); this.hit(new V3(p.x, p.y + 2, p.z), 9 + im * .1, 1, null); } else if (im > 19 && !this.roofed) this.fx.retakan(p.x, p.y, p.z, 5 + im * .11, { D: .7, n: .7 }); } } else if (v.y < 0) v.y = 0; } }
    if (p.y > 2600) { p.y = 2600; v.y = Math.min(0, v.y); }
    // rumah remuk terinjak / tersapu
    this.injak(S, dt, spd, g2); this.tk = (this.tk || 0) - dt; if (this.tk < 0 && p.y < g2 + 7 && p.y > -4 && spd > 2) { this.tk = .07; const q = new V3(p.x + v.x * .08, p.y + 2, p.z + v.z * .08); let any = 0; C.houses(q.x, q.z, 7, (T, i, a, b, w, d, H, st) => { if (st !== 7 && Math.abs(a) < w * .5 + 3.8 && Math.abs(b) < d * .5 + 3.8) any = 1; }); if (any || this.traffic.cars.some((c2) => c2.st !== 1 && Math.abs(c2.x - q.x) < 6 && Math.abs(c2.z - q.z) < 6 && Math.abs(c2.y - p.y) < 5)) { const a = this.hit(q, 5.6, .55, v.clone().normalize(), { dmg: .4 }); if (a.n) { this.shake = Math.max(this.shake, .22); v.x *= .985; v.z *= .985; } } }
    if (this.mode === 'fly' && depth > 1 && p.y < 26 && spd > 45 && Math.random() < dt * 24) this.fx.splash(p.x + rnd(-6, 6), p.z + rnd(-6, 6), 4 + spd * .018, .35);
    if (boosting && this.mode === 'ground' && Math.random() < dt * 34) this.fx.dust(p.x - v.x * .06 + rnd(-3, 3), p.y + .5, p.z - v.z * .06 + rnd(-3, 3), 3.4, .35); if (boosting && !this.wasB) { this.sfx.play('dash'); this.on.boost?.(); } this.wasB = boosting;
    // animasi
    const near = !this.roofed && C.sample(p.x, p.z)[0] < 60, co = Math.cos(this.yaw), si = Math.sin(this.yaw); letak(this); m.root.rotation.set(0, this.yaw, 0); const aim = this.target(500).sub(p.clone().setY(p.y + S.eye)).normalize(); const st = { ...rasa(this, S.eye), giat: this.mode === 'ground' ? sstep(S.run * .8, S.boost * .8, spd) : boosting ? .4 : 0, v: this.pajang || spd, vy: v.y, mode: this.mode === 'ground' ? 'ground' : this.mode, turn, look: { yaw: angd(this.yaw, c.yaw), pitch: c.pitch * .7 }, boost: boosting, jet: this.mode === 'air' && v.y > 5 ? Math.max(jet, .7) : jet, aim, ground: near ? (L, g) => clamp(C.ground(p.x + g.x * co + g.z * si, p.z - g.x * si + g.z * co) - p.y, -3, 3) : null }; m.update(dt, st);
    for (const L of m.steps) { this.step(L, spd); m.nyawa?.entak(.35 + Math.min(1, spd * .012)); } m.steps.length = 0; if (m.nyawa?.hembus) this.embus(m); if (this.type === 'nika' && this.mode === 'fly') m.sembur(this.fx, dt, v); this.trails(m); this.doBeam(dt, m); this.camera(dt, spd); this.spd = spd; this.under = this.env.cam.position.y < SEA - .15 && !(this.city.relief && this.city.relief(this.env.cam.position.x, this.env.cam.position.z)); this.jetV = m.jet; this.shake = Math.max(0, this.shake - dt * 2.6); this.wet = p.y < SEA + 1 && depth > 1.5;
  }
  /** badan robot membentur pelan atau menyerempet dinding: dinding gompal, kaca retak, dan goresan panjang yang bersambung */
  senggol(h, q, S, into, spd) {
    const v = this.vel, n = { x: h.nx, y: 0, z: h.nz }, tg = v.x * h.nz - v.z * h.nx, w = new V3(q.x - h.nx * (S.r - h.d), 0, q.z - h.nz * (S.r - h.d)), atas = (h.p.H ?? h.p.h) - .6;
    if (into > 5) { this.crT = .28; w.y = Math.min(atas, this.pos.y + S.h * rnd(.3, .6)); const k = clamp(into / 24, 0, 1), kaca = this.fx.bentur(w, n, k, S.r * (.5 + k * .5), h); this.sfx.play('hit', 30, .35 + k * .4); this.sfx.play(kaca ? 'pecah' : 'crumble', 25, .5 + k * .4); this.shake = Math.max(this.shake, .08 + k * .3); }
    else if (Math.abs(tg) > 11 && h.d > 1e-4) {
      this.crT = .05; if (U.uTime.value - (this.grT || 0) > .4) this.grY = S.h * rnd(.32, .55); this.grT = U.uTime.value; w.y = Math.min(atas, this.pos.y + this.grY); this.fx.sparks(w.x + h.nx * .2, w.y, w.z + h.nz * .2, 3, 5 + Math.abs(tg) * .12, [1, .72, .36]); if (Math.random() < .35) this.fx.dust(w.x + h.nx, w.y, w.z + h.nz, 1.6, .5, [.60, .57, .52]);
      if (!this.grP || this.grP.distanceTo(w) > 2.3) { (this.grP ||= new V3()).copy(w); this.fx.tempel?.(w, n, SAYAT, 3.6, new V3(h.nz, 0, -h.nx)); if (this.city.kaca(h.p, w.x, w.y, w.z)) this.fx.beling(w.x + h.nx * .3, w.y, w.z + h.nz * .3, 6, 3, .3, .5, n); this.sfx.play('seret', 12); }
    }
  }
  /** dorong badan keluar dari gedung, jalan layang, dan kapal; yang ditabrak kencang akan hancur */
  tabrak(S, spd) {
    const C = this.city, p = this.pos, v = this.vel, si = Math.sin(this.yaw), co = Math.cos(this.yaw), q = new V3(); let tipis = false; for (const o of S.ujung ? [0, ...S.ujung] : [0]) {
      const taruh = () => q.set(p.x + si * o, p.y, p.z + co * o); taruh();
      for (const h of C.push(q, S.r, p.y, p.y + S.h, LANGKAH)) {
        if (h.p.dead) continue; if (h.sel) tipis = true; const into = -(v.x * h.nx + v.z * h.nz), suci = h.p.s === 7, keras = !suci && into > (h.sel ? 9 : 24);
        if (keras && this.crT <= 0) { this.crT = .09; const c2 = new V3(q.x - h.nx * S.r * .8, p.y + S.h * (h.sel ? .32 : .45), q.z - h.nz * S.r * .8), d = v.clone().normalize(); this.hit(c2, 9.5 + spd * .025, .8 + spd * .011, d); this.fx.dust(c2.x, c2.y, c2.z, 9, 1); this.fx.chunks(c2.x, c2.y, c2.z, 14, 20, 1.2); this.sfx.play('hit'); this.sfx.play('crumble'); this.shake = Math.max(this.shake, .7); v.multiplyScalar(h.p.dead ? .93 : h.sel ? .9 : .8); if (h.p.dead) continue; } else if (!suci && this.crT <= 0) this.senggol(h, q, S, into, spd);
        const d = keras ? Math.max(0, h.d - S.r * .4) : h.d, k = keras ? .35 : 1; p.x += h.nx * d; p.z += h.nz * d; taruh(); if (into > 0) { v.x += h.nx * into * k; v.z += h.nz * into * k; }
      }
      if (p.y < 26) C.kotak(q.x, q.z, S.r * .8, (T, i, X, Z, w, d, H, ch, sh, st) => { if (H < p.y + LANGKAH || st !== 7 && spd > 2) return; const a = w + S.r * .8 - Math.abs(X), b = d + S.r * .8 - Math.abs(Z), lx = a < b ? Math.sign(X || 1) : 0, lz = a < b ? 0 : Math.sign(Z || 1), nx = lx * ch - lz * sh, nz = lx * sh + lz * ch, k = Math.min(a, b), e = st === 7 ? k : Math.min(k, .25); p.x += nx * e; p.z += nz * e; taruh(); const into = -(v.x * nx + v.z * nz); if (into > 0) { v.x += nx * into; v.z += nz * into; } });
      if (p.y < 40) for (const h of C.dekPush(q, S.r * .85, p.y, p.y + S.h, LANGKAH)) { const into = -(v.x * h.nx + v.z * h.nz); if (into > 11) { this.dobrak(h, v, spd); continue; } p.x += h.nx * h.d; p.z += h.nz * h.d; taruh(); if (into > 0) { v.x += h.nx * into; v.z += h.nz * into; } }
      if (p.y < 32) for (const h of C.pilar(q, S.r * .8, p.y)) { const into = -(v.x * h.nx + v.z * h.nz); if (into > 11) { this.dobrak(h, v, spd); continue; } p.x += h.nx * h.d; p.z += h.nz * h.d; taruh(); if (into > 0) { v.x += h.nx * into; v.z += h.nz * into; } }
      if (p.y < 12) { const h = this.sea.dorong(q, S.r * .9, p.y, p.y + S.h); if (h) { const into = -(v.x * h.nx + v.z * h.nz); if (into > 12 && this.crT <= 0) { this.crT = .12; const c2 = new V3(q.x - h.nx * S.r, Math.max(3, p.y + 3), q.z - h.nz * S.r); this.hit(c2, 7, .5 + spd * .012, v.clone().normalize()); if (h.s) this.fx.splash(c2.x, c2.z, 9, 1.2); else this.fx.dust(c2.x, c2.y, c2.z, 5, .8); this.fx.sparks(c2.x, c2.y, c2.z, 20, 18, [1, .7, .35]); this.fx.chunks(c2.x, c2.y, c2.z, 10, 16, .9); this.sfx.play('hit'); this.shake = Math.max(this.shake, .6); } p.x += h.nx * h.d; p.z += h.nz * h.d; taruh(); if (into > 0) { v.x += h.nx * into; v.z += h.nz * into; } } }
    } return tipis;
  }
  /** jebol ruas atau pilar jalan layang */
  dobrak(h, v, spd) {
    const C = this.city, T = h.T, A = h.dek ? T.r.dk : T.r.pl, i = h.i, D = v.clone().normalize(), x = T.x + (h.dek ? (A[i] + A[i + 3]) / 2 : A[i]), z = T.z + (h.dek ? (A[i + 2] + A[i + 5]) / 2 : A[i + 1]), y = h.dek ? h.y : A[i + 2] / 2; if (!C.putus(T, A[h.dek ? i + 7 : i + 4], A[h.dek ? i + 8 : i + 5], D, Math.min(1.6, spd / 40), U.uTime.value)) return;
    this.fx.dust(x, y, z, 9, 1.1); this.fx.awan?.(x, y, z, 7, 3, { v: 9, up: 1, life: .6, k: .9 }); this.fx.chunks(x, y, z, 16, 17, 1.3); this.fx.sparks(x, y, z, 14, 16, [1, .75, .4]); this.sfx.play('hit'); this.sfx.play('crumble'); this.shake = Math.max(this.shake, .65); v.multiplyScalar(.9); C.stat.dek = (C.stat.dek || 0) + 1; C.stat.rp += 9e9; this.traffic.hit(new V3(x, y, z), 9, .5); C.env.mark(3);
  }
  /** ujung sayap lebar yang menyentuh gedung merontokkan kaca dan dinding, bukan menembusnya */
  sayap(S, dt) {
    const w = S.sayap && this.mode === 'fly' ? S.sayap : (this.back === 'sayap' && this.mode === 'fly' ? [10.8, 11, -3] : null); if (!w || (this.syT = (this.syT || 0) - dt) > 0) return; const C = this.city, p = this.pos, v = this.vel, si = Math.sin(this.yaw), co = Math.cos(this.yaw), k = this.mode === 'fly' ? 1 : .8;
    for (const s of [-1, 1]) for (const f of [1, .62]) { const x = p.x + co * s * w[0] * k * f + si * w[2], z = p.z - si * s * w[0] * k * f + co * w[2], y = p.y + w[1], h = C.solid(x, y, z); if (!h || h.dek) continue; if (h.s === 7) { p.x -= co * s * .8; p.z += si * s * .8; v.x *= .9; v.z *= .9; break; } this.syT = .1; const q = new V3(x, y, z), D = v.clone().normalize(), a = this.hit(q, 4.6, .55, D, { dmg: .2, low: 0 }); if (a.pan) { this.fx.sparks(x, y, z, 10, 14, this.gc); this.fx.chunks(x, y, z, 5, 11, .7); this.sfx.play('crumble', 30); this.shake = Math.max(this.shake, .2); v.x *= .985; v.z *= .985; } break; }
  }
  /** pohon dan lampu jalan roboh kena badan, bangkai mobil terdorong kaki */
  injak(S, dt, spd, g2) {
    if ((this.phT = (this.phT || 0) - dt) > 0 || spd < 1.2 || this.pos.y > g2 + 9) return; this.phT = .05; const p = this.pos, v = this.vel, D = new V3(v.x, 0, v.z).normalize(), rendah = this.pos.y < g2 + 4.5; let n = 0;
    for (const o of S.ujung ? [S.ujung[0], 0] : [0]) for (const [x, z, l] of this.city.tebang(p.x + Math.sin(this.yaw) * o + v.x * .05, p.z + Math.cos(this.yaw) * o + v.z * .05, S.r * (rendah ? 1 : .6), D)) { if (n++ > 5) continue; const y = this.city.ground(x, z); if (l) this.fx.sparks(x, y + 5, z, 12, 9, [1, .85, .5]); else this.fx.dust(x, y + 3, z, 2.4, .5); }
    if (n) this.sfx.play('crumble', 60, .5); this.traffic.tendang(p, S.r + 1.4, v);
  }
  fly() { this.mode = 'fly'; this.jl = true; this.vel.y = Math.max(this.vel.y, 16); this.sfx.play('dash'); this.fx.wave(this.pos.x, this.pos.y, this.pos.z, 15, this.gc, .5); this.fx.dust(this.pos.x, this.pos.y, this.pos.z, 9, 1); this.on.fly?.(); }
  /** lampu sorot yang ikut karakter pada malam hari: mercusuar SULUHAN, senter manusia, lampu depan motor */
  suar(dt) {
    const q = U.uSuar.value, D = U.uSuarD.value, C = U.uSuarC.value, R = U.uSuarR.value, nt = sstep(.25, .75, U.uNight.value), m = this.m, a = this.sa ||= new V3(), d = this.sd ||= new V3(); let k = 0;
    if (nt > 0 && this.type === 'suluhan' && !m.view && this.beamT <= 0) { m.mz.getWorldPosition(a); d.set(1, 0, 0).transformDirection(m.mz.matrixWorld); k = 11; C.set(1, .80, .54, .9915); R.x = 95; m.capai = this.city.ray(a, d, 260).t; }
    else if (nt > 0 && this.kend === 'tank') { const f = this.yaw; d.set(Math.sin(f), -.12, Math.cos(f)).normalize(); a.copy(this.pos).add(new V3(Math.sin(f) * 6.4, 3.4, Math.cos(f) * 6.4)); C.set(1, .95, .87, .84); R.x = 74; k = 5.2; }
    else if (nt > 0 && this.kend === 'mobil') { const f = this.yaw; d.set(Math.sin(f), -.085, Math.cos(f)).normalize(); a.copy(this.pos).add(new V3(Math.sin(f) * 3.3, .8, Math.cos(f) * 3.3)); C.set(1, .95, .87, .885); R.x = 52; k = 4.4; }
    else if (nt > 0 && this.stir && !this.stir.sumber && this.stir.k !== 5) { const f = this.yaw, l = RAGAM[this.stir.g].l; d.set(Math.sin(f), -.075, Math.cos(f)).normalize(); a.copy(this.pos).add(new V3(Math.sin(f) * l, .85, Math.cos(f) * l)); C.set(1, .94, .84, .88); R.x = 46; k = 4.4; }
    else if (nt > 0 && this.stir?.sumber) { const o = this.stir, f = this.yaw, [l, h, r, kt] = o.sorot; d.set(Math.sin(f), -.10, Math.cos(f)).normalize(); a.copy(this.pos).add(new V3(Math.sin(f) * l, h, Math.cos(f) * l)); C.set(1, .95, .86, .90); R.x = r; k = o.mesin ? kt : 0; }
    else if (nt > 0 && this.manusia && !this.sakti && !this.under) { const r = this.ride, f = this.yaw; if (r) { d.set(Math.sin(f), -.10, Math.cos(f)).normalize(); a.copy(this.pos).add(new V3(Math.sin(f) * .8, .95, Math.cos(f) * .8)); C.set(1, .93, .80, .90); R.x = 24; k = 5.6; } else { d.copy(this.aimRay()[1]); a.copy(this.pos).addScaledVector(d, .45); a.y += 1.15; C.set(1, .95, .86, .925); R.x = 13; k = 2.6; } }
    q.w = damp(q.w, k * nt, 9, dt); if (q.w < .002) { q.w = 0; return; } if (!k) return; q.x = a.x; q.y = a.y; q.z = a.z; D.copy(d); const t = this.city.ray(a, d, this.manusia ? 60 : 260).t; R.y = t < R.y ? t : damp(R.y, t, 10, dt);
  }
  toggleFly() { if (this.manusia) { if (!this.sakti) return; if (this.m.o.f) return this.m.o.f(this); if (this.mode === 'fly') { this.mode = 'air'; this.airT = 1; this.jl = true; } else lepasLandas(this); return; } if (this.kend) return this.ubah(); if (this.mode === 'fly') { this.mode = 'air'; this.airT = 1; this.jl = true; } else this.fly(); }
  /** embusan napas robot: uap dari moncong, makin tebal saat lelah, malam, atau hujan */
  embus(m) { const n = m.nyawa, k = clamp(n.lelah * 1.1 + (this.env.rain || 0) * .25 + U.uNight.value * .22 - .05, 0, 1) * (n.uap || 1); if (k < .08 || this.wet || m.kk > 0 || !m.mz) return; const w = m.mz.getWorldPosition(new V3()), q = new V3(Math.sin(this.yaw), -.25, Math.cos(this.yaw)), u = m.bentuk ? .6 : 1; this.sfx.play('napas', this.env.cam.position.distanceTo(w), k); for (let i = this.fx.n(3 + k * 7); i--;) { const v = rnd(3, 8) * u; this.fx.add(UAP, w.x + rnd(-.4, .4), w.y + rnd(-.3, .3), w.z + rnd(-.4, .4), this.vel.x * .6 + q.x * v + rnd(-1, 1), q.y * v + rnd(.2, 1.6), this.vel.z * .6 + q.z * v + rnd(-1, 1), rnd(.7, 1.5), .5 * u, rnd(2.2, 4.2) * u, .86, .88, .92, .13 + .2 * k); } }
  /** badan yang melaju kencang atau menyalakan roket di dekat tanah meniup pohon, bendera, dan kain di sekitarnya */
  tiup() { const m = this.manusia, sp = this.spd || 0, h = Math.max(0, this.pos.y - Math.max(this.floor ?? 0, SEA)), J = m ? 16 : 46, k = h < J ? Math.min(17, sp * (m ? .10 : .16) + (h > .5 ? (this.jetV || 0) * (m ? 3 : 9) : 0)) * (1 - h / J) : 0; if (k > 1.5) angin.dorong(this.pos.x, this.pos.z, m ? 12 : 30 + sp * .1, k); }
  step(L, spd) { const w = L.p.getWorldPosition(new V3()), t = !!EMPAT[this.type], y = this.floor, h = clamp(.45 + spd / 70, .4, 1.2) * (t ? .8 : 1.2); this.sfx.play('step', 0, h); this.shake = Math.max(this.shake, .11 * h); const air = this.city.kali(w.x, w.z); if (this.wet || air?.j && y < air.m) { this.fx.splash(w.x, w.z, 4.5, .7, air?.j ? air.m : -1); this.sfx.play('splash', 40); return; } this.fx.dust(w.x, y + .3, w.z, t ? 2.6 : 3.4, .55 * h); if (!this.roofed) this.fx.decal(w.x, y, w.z, t ? 2.3 : 2.9, -this.yaw, t ? 1 : 2); if (spd > 30) this.fx.chunks(w.x, y + .3, w.z, 2, 7, .35); if (!this.roofed && spd > (t ? 55 : 34) && Math.random() < (t ? .3 : .75)) this.fx.retakan(w.x, y, w.z, rnd(3.2, 4.4) * (t ? .85 : 1), { D: .34, n: spd > 80 && !t ? .4 : 0 }); }
  trails(m) { const a = m.act, T = this.tr, tg = (t, n, p, q) => { if (n) { t.on = 1; t.a = n.localToWorld(new V3(...p)); t.b = n.localToWorld(new V3(...q)); } else t.on = 0; }; for (const t of T) t.on = 0;
    if (this.type === 'dewa') {
      if (a?.name === 'cakar' || a?.name === 'tornado') m.arms.forEach((l, i) => {
        if (a.side && l.s !== a.side) return;
        T[i].m.material.uniforms.c.value.setRGB(1, .42, .03);
        tg(T[i], l.fore, [9, -34, 0], [9, -91, 0]);
      });
      return;
    }
    if (this.type === 'nika') {
      if (a?.name === 'tebas' && a.t > .25 && a.t < .49) {
        T[2].m.material.uniforms.c.value.setRGB(.56, .025, 1.15);
        tg(T[2], m.pedang, [0, -22, 0], [0, -146, 0]);
      }
      if (this.boost && this.mode === 'fly') m.legs.forEach((l, i) => {
        T[i].m.material.uniforms.c.value.setRGB(.035, .33, .94);
        tg(T[i], l.wing, [191, -1.5, 0], [196, -1, 0]);
      });
      return;
    }
    if (m.bentuk) { jejak(this, m, T, tg); if (this.boost && this.mode === 'fly') for (const i of [2, 3]) tg(T[i], m.legs[i - 2].p, [-.25, 0, -.5], [.25, 0, -.5]); return; } const k = a ? a.t / a.dur : 0; if (this.type === 'karvanth') { if (a && a.name === 'cakar' && k > .26 && k < .72) { const L = m.legs[a.side > 0 ? 1 : 0]; [-.5, 0, .5].forEach((z, i) => tg(T[i], L.p, [.7, -.1, z], [1.7, -.45, z * 1.15])); } else if (a && a.name === 'terkam' && k > .2 && k < .8) for (const i of [0, 1]) { tg(T[i * 2], m.legs[i].p, [.7, -.1, -.5], [1.6, -.4, -.55]); tg(T[i * 2 + 1], m.legs[i].p, [.7, -.1, .5], [1.6, -.4, .55]); } return; } if (this.type === 'suluhan') { if (a && (a.name === 'tebas' || a.name === 'silang') && k > .24 && k < .78) m.pedang.forEach((q, i) => { if (a.name === 'silang' || q.s === (a.side > 0 ? 1 : -1)) { tg(T[i], q.g, [0, 3.2, 0], [0, 5.9, 0]); } }); else if (this.mode === 'fly' && this.boost) [2, 3, 8, 9].forEach((w, i) => tg(T[i], ...m.ujung(w))); return; } if (this.type === 'macan') { const E = m.cfg.cakar === 'energi' ? 1.5 : 1; if (a?.name === 'cakar' && k > .22 && k < .8) { const L = m.legs[a.side > 0 ? 0 : 1]; tg(T[0], L.p, [-.8, -1.2, 1.4], [-1.1 * E, -1.6, 3.2 * E]); tg(T[1], L.p, [.8, -1.2, 1.4], [1.1 * E, -1.6, 3.2 * E]); } else if (a?.name === 'terkam' && k > .15 && k < .85) for (const i of [0, 1]) { tg(T[i * 2], m.legs[i].p, [-.8, -1.2, 1.4], [-1.1 * E, -1.8, 3.2 * E]); tg(T[i * 2 + 1], m.legs[i].p, [.8, -1.2, 1.4], [1.1 * E, -1.8, 3.2 * E]); } else if (this.boost && this.spd > 60) for (const i of [2, 3]) tg(T[i], m.n.pelvis, [i === 2 ? 1.5 : -1.5, .6, -3], [i === 2 ? 1.75 : -1.75, .8, -3]); } else { if (a && ['tebas', 'pukul', 'hentak'].includes(a.name) && k > .24 && k < .8) for (const i of a.name === 'hentak' ? [0, 1] : [a.side > 0 ? 0 : 1]) { const A = m.arms[i], K2 = A.k === 'keris'; tg(T[i], A.l, [0, K2 ? -4 : -3, .2], [0, K2 ? -11 : -5.4, .4]); } if (this.boost && this.mode === 'fly') for (const i of [2, 3]) tg(T[i], m.legs[i - 2].p, [-.25, 0, -.8], [.25, 0, -.8]); } }
  doBeam(dt, m) { const b = this.fx.beam; if (this.beamT <= 0) { b.visible = false; this.beamOn = 0; this.beamJ = null; return; } this.beamT -= dt; const e = 2.5 - this.beamT; if (this.beamJ) { b.visible = false; this.beamJ(dt, e, m); return; } if (e < .38) { const p = m.mz.getWorldPosition(new V3()); this.fx.add(2, p.x + rnd(-4, 4), p.y + rnd(-4, 4), p.z + rnd(-4, 4), 0, 0, 0, .3, .2, .05, ...this.gc); return; } this.beamOn = 1; const p = m.mz.getWorldPosition(new V3()), t = this.target(1100), d = t.sub(p).normalize(); this.beamD ||= d.clone(); this.beamD.lerp(d, 1 - Math.exp(-dt * 7)).normalize(); const h = this.city.ray(p, this.beamD, 1100), w = 1.25 * sstep(.38, .55, e) * sstep(0, .25, this.beamT) * (.9 + rnd(.2)); b.visible = true; b.position.copy(p); b.lookAt(h.p); b.scale.set(w, w, h.p.distanceTo(p)); b.material.uniforms.a.value = 1; this.shake = Math.max(this.shake, .3); this.bt = (this.bt || 0) - dt; if (this.bt < 0 && !h.miss) { this.bt = .07; this.hit(h.p, 8.5, .5, this.beamD); this.fx.fire(h.p.x, h.p.y, h.p.z, 5, .4); { const H = U.uHot.value, i = this.hi = ((this.hi || 0) + 1) % 6; H[i].set(h.p.x, h.p.y, h.p.z, U.uTime.value); } this.fx.sparks(h.p.x, h.p.y, h.p.z, 8, 22, this.gc); this.env.boom(h.p, .3, this.gc); this.sfx.play('crumble', h.t); } }
  camera(dt, spd) {
    // Sisakan ruang di atas tangan saat Dewa Perang mengangkat bola surya.
    const a = this.m.act;
    const surya = a?.name === 'surya' ? 1 - sstep(.63, .92, a.t / a.dur) : 0;
    const c = this.cam, S = this.sp, p = this.pos, cam = this.env.cam; const fast = sstep(40, 260, spd), D = S.dist * c.z * (cam.aspect < 1 ? 1.45 : 1) * (1 + fast * .35 + .56 * surya); c.dist = c.snap ? D : damp(c.dist, D, 4, dt); const ty = p.y + 4 * surya + S.eye * (c.z < .5 ? 1 : .92), t = new V3(p.x, ty, p.z), cp = Math.cos(c.pitch), d = new V3(-Math.sin(c.yaw) * cp, Math.sin(c.pitch), -Math.cos(c.yaw) * cp); c.t ||= t.clone(); if (c.snap) { c.t.copy(t); c.cur = c.dist; c.snap = 0; } else { c.t.x = damp(c.t.x, t.x, 16, dt); c.t.z = damp(c.t.z, t.z, 16, dt); c.t.y = damp(c.t.y, t.y, 9, dt); if (c.t.distanceTo(t) > 24) c.t.lerp(t, .3); }
    const C = this.city, isi = (x, y, z) => C.solid(x, y, z) || y < 26 && C.houseAt(x, z, y - .8, .6), rt = new V3(-Math.cos(c.yaw), 0, Math.sin(c.yaw)), sp = 3.2 * Math.min(1, c.z), t0 = c.t, off = (s) => { const k = sp * Math.min(1, s / 7); return [t0.x + d.x * s + rt.x * k, t0.y + d.y * s, t0.z + d.z * s + rt.z * k]; }; const jauh = () => { for (let s = 3.6; s < c.dist + 1.2; s += 1.2) if (isi(...off(s))) return Math.max(4.5, s - 2); return c.dist; }, miring = (u) => { const q = Math.min(1.35, c.pitch + u), k = Math.cos(q); d.set(-Math.sin(c.yaw) * k, Math.sin(q), -Math.cos(c.yaw) * k); }; let L = jauh(), nk = 0; if (L < 11) { let b = L; for (const u of [.22, .45, .7, 1]) { miring(u); const l = jauh(); if (l > b + 1.5) { b = l; nk = u; if (l > 13) break; } } } c.nk = damp(c.nk || 0, nk, nk > (c.nk || 0) ? 7 : 1.6, dt); if (c.nk > .004) { miring(c.nk); L = jauh(); } c.cur = L < c.cur ? damp(c.cur, L, 18, dt) : damp(c.cur, L, 3, dt); while (c.cur > 4.6 && isi(...off(c.cur))) c.cur = Math.max(4.5, c.cur - 1.2); const o = new V3(...off(c.cur)), sh = this.shake * this.shake * (this.still ? .08 : .63), T = U.uTime.value; const gy = this.city.ground(o.x, o.z) + 1.3; if (o.y < gy) o.y = gy; if (Math.abs(o.y - SEA) < .5 && this.city.ground(o.x, o.z) < -2) o.y = o.y > SEA ? SEA + .5 : SEA - .5; o.x += Math.sin(T * 61) * sh; o.y += Math.sin(T * 73 + 1) * sh; o.z += Math.sin(T * 67 + 2) * sh; o.y = Math.max(o.y, gy - .9); cam.position.copy(o); const lk = c.t.clone().addScaledVector(d, -30).addScaledVector(rt, 3.2 * Math.min(1, c.z)); cam.lookAt(lk); // Kamera ikut menikung saat melaju, tanpa miring sewaktu pemain hanya menoleh.
    const putar = angd(c.prevYaw ?? this.yaw, this.yaw) / Math.max(dt, .001);
    c.prevYaw = this.yaw;
    const bank = this.still || this.on?.show?.() ? 0 : clamp(putar * .027, -.048, .048) * sstep(20, 92, spd);
    c.bank = damp(c.bank || 0, bank, 5.4, dt);
    cam.rotateZ(c.bank + Math.sin(T * 59) * sh * .01);
    const fv = (this.on?.show?.() ? 53 : 56) + fast * 16 + (this.boost ? 4 : 0); c.fov = damp(c.fov, fv, 4, dt); if (Math.abs(cam.fov - c.fov) > .02) { cam.fov = c.fov; cam.updateProjectionMatrix(); } this.env.speedFx = damp(this.env.speedFx || 0, this.still ? 0 : this.boost ? .25 + fast * .6 : fast * .35, 5, dt); cam.updateMatrixWorld();
  }
}
