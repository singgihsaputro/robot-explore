// Dunia bersama: sambungan ke server, badan pemain lain, dan kerusakan kota yang sama untuk semua orang. Aturan servernya di worker/ruang.js.
// Yang dibagi: pemain (letak, gerak, wujud, kendaraan) dan bangunan atau pohon yang roboh. Yang tetap milik masing-masing: lalu lintas, warga, jam, dan cuaca.
import * as THREE from 'three';
import { U, clamp, damp, lerp, sstep, angd } from './shared.js';
import { Mech } from './mech.js';
import { SPEC, WARGA } from './player.js';
import { RAGAM } from './ragam.js';
import { kendaraan } from './traffic.js';
import { nyawaBaru, nyawaKini } from './nyawa.js';
const V3 = THREE.Vector3, MODE = ['ground', 'air', 'fly', 'swim'], NOL = [0, 0, 0, 0];
/** tanda keadaan */
const NGEBUT = 1, WUJUD = 2, HERO = 4, REKAM = 8, LAMBAI = 16, PAYUNG = 32, MENU = 64, HILANG = 128;
/** pemain lain digambar selambat ini (detik) supaya geraknya mulus walau pesannya datang tidak teratur */
const TUNDA = .24;
/** badan rinci paling banyak menurut kualitas gambar; sisanya cukup nama dan titik di peta */
const BADAN = { rendah: 5, sedang: 9, tinggi: 16, ultra: 20 };
/** bangunan dinomori menurut data peta. Naikkan angka ini setiap kali assets/tiles, world.json, kawasan.js, pencakar.js, atau landmarks.js berubah */
export const PETA = 'peta3';
/** lama menunggu sambungan (milidetik); jaringan seluler yang lambat bisa butuh belasan detik */
const BATAS = 25000;
const GAGAL = { net: 'Internetmu sedang putus atau sangat lambat. Coba pindah jaringan atau matikan VPN, lalu masuk lagi.', banyak: 'Server sedang terlalu ramai. Coba lagi beberapa menit lagi, atau main sendiri dulu.', server: 'Server dunia bersama sedang bermasalah. Coba lagi sebentar, atau main sendiri dulu.', gagal: 'Dunia bersama belum bisa dihubungi. Coba lagi sebentar, atau main sendiri dulu.' };
const bul = (v, d = 100) => Math.round(v * d) / d;

export class Bersama {
  constructor(G) { this.G = G; this.on = false; this.L = new Map(); this.kolam = {}; this.rb = new Map(); this.minta = new Set(); this.nd = 0; this.tk = this.tl = this.tr = 0; this.coba = 0; this.t = 0; this.act0 = null; this.jauh = []; this.V = new V3(); const n = this.nama = document.createElement('div'); n.id = 'nama'; n.setAttribute('aria-hidden', 'true'); document.body.insertBefore(n, document.getElementById('hud')); }
  get jumlah() { return this.L.size + (this.ws?.siap ? 1 : 0); }
  /** milidetik sampai kota pulih */
  get sisa() { return Math.max(0, (this.pulihPada || 0) - performance.now()); }
  /** hal yang hanya boleh saat main sendiri; true berarti ditolak */
  larang(a) { if (!this.on) return false; this.G.once('larang', 1.5, () => this.G.ui.toast(a === 'pulih' ? 'Kota pulih sendiri tiap bencana selesai' : 'Di sini bencana datang sendiri tiap 30 menit', a === 'pulih' ? `Tinggal ${this.waktu()} lagi` : 'Di dunia bersama, kotanya dipakai semua orang')); return true; }
  waktu() { const m = Math.ceil(this.sisa / 6e4); return m >= 60 ? `${Math.floor(m / 60)} jam ${m % 60} menit` : `${m} menit`; }

  // ---------- sambungan ----------
  alamat() { const u = new URLSearchParams(location.search).get('dunia'); if (u && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return u; return location.protocol.startsWith('http') ? location.origin.replace(/^http/, 'ws') + '/api/dunia' : null; }
  /** masuk; hasilnya '' bila berhasil, atau alasan gagalnya */
  masuk(nama) { if (this.on) return Promise.resolve(''); this.namaku = nama; this.G.simpan.set('nama', nama); return new Promise((r) => { this.jawab = r; this.sambung(); }); }
  sambung() {
    const a = this.alamat(); if (!a) { this.selesai('Dunia bersama hanya ada di situs gim ini.'); return; } let ws; try { ws = this.ws = new WebSocket(a); } catch { this.selesai('Dunia bersama belum bisa dihubungi.'); return; }
    const batas = setTimeout(() => ws.close(), BATAS); ws.onopen = () => { const P = this.G.P; this.wj = this.rupa(); ws.send(JSON.stringify(['masuk', PETA, this.namaku, ...this.wj.a])); }; ws.onmessage = (e) => { if (ws !== this.ws || e.data === ',') return; let d; try { d = JSON.parse(e.data); } catch { return; } if (d[0] === 'halo') clearTimeout(batas); this.terima(d); };
    ws.onclose = () => { clearTimeout(batas); if (ws === this.ws) this.putus(); };
  }
  selesai(s) { const f = this.jawab; this.jawab = null; f?.(s); }
  putus() {
    const pernah = this.ws?.siap; this.ws = null; clearInterval(this.ping); this.kosongkan(); if (!this.on) { const s = this.sebab; this.sebab = null; if (s) this.selesai(s); else this.selidik().then((k) => { this.G.catatDunia?.(k); this.selesai(GAGAL[k]); }); return; }
    if (pernah) this.G.catatDunia?.('putus'); if (pernah) this.G.ui.toast('Sambungan terputus', 'Mencoba masuk lagi'); if (++this.coba > 9) { this.G.catatDunia?.('menyerah'); this.keluar('Dunia bersama tidak terjangkau. Kamu sekarang main sendiri.'); return; } this.ulang = setTimeout(() => this.sambung(), Math.min(20000, 800 * 1.7 ** this.coba)); this.G.ui.dunia();
  }
  /** kenapa sambungan tidak jadi: net = internet pemain putus atau sangat lambat, banyak = server menolak karena terlalu ramai, server = server galat, gagal = server hidup tetapi WebSocket-nya tidak jadi */
  async selidik() { const t = performance.now(); try { const r = await fetch('/api/dunia', { cache: 'no-store', signal: AbortSignal.timeout(8000) }); return r.status === 429 ? 'banyak' : r.status >= 500 ? 'server' : performance.now() - t > 2500 ? 'net' : 'gagal'; } catch { return 'net'; } }
  /** kembali main sendiri; kotanya utuh lagi */
  keluar(pesan = 'Kamu sekarang main sendiri') { if (!this.on) return; this.on = false; clearTimeout(this.ulang); clearInterval(this.ping); const w = this.ws; this.ws = null; w?.close(); this.kosongkan(); document.body.classList.remove('bersama'); this.rb.clear(); this.G.obrolan.tutup(); this.G.kotaBaru(); this.G.ui.toast('Keluar dari dunia bersama', pesan, 1); this.G.ui.dunia(); }
  kosongkan() { for (const id of [...this.L.keys()]) this.pergi(id); this.jauh = []; this.nd = 0; this.s0 = null; }
  kirim(...a) { if (this.ws?.siap && this.ws.readyState === 1) this.ws.send(JSON.stringify(a)); }

  // ---------- pesan masuk ----------
  terima(d) {
    const G = this.G, [j] = d;
    if (j === 'halo') {
      const [, id, sisa, hari, nama, menara, orang, ambil, jam, obrol] = d, baru = !this.on; this.id = id; this.coba = 0; this.pulihPada = performance.now() + sisa; this.ingat = sisa > 9e4 ? 1 : 0; if (baru || hari !== this.hari) { G.kotaBaru(); } this.hari = hari; this.namaku = nama; this.on = true; this.ws.siap = true; document.body.classList.add('bersama'); this.ping = setInterval(() => { if (this.ws?.readyState === 1) this.ws.send('.'); }, 30000);
      for (const o of orang) this.datang(o); G.city.terapkan('M', menara, false); this.minta.clear(); for (const [k, T] of G.city.tiles) if (T) this.minta.add(k); this.kirimRusak(); G.luka.mulai(); G.langit.mulai(ambil, jam); G.obrolan.mulai(obrol); this.selesai(''); G.ui.toast(baru ? `Selamat datang, ${nama}` : 'Tersambung lagi', orang.length ? `${orang.length} pemain lain ada di Jakarta` : 'Belum ada pemain lain. Ajak temanmu!', 1); if (baru) G.obrolan.sapa(); G.ui.dunia();
    } else if (j === 'tolak') this.sebab = { penuh: 'Dunia bersama sedang penuh. Coba lagi sebentar.', versi: 'Versi gim ini sudah lama. Muat ulang halaman dulu.' }[d[1]] || 'Belum bisa masuk.';
    else if (!this.on) return;
    else if (j === 'g') { const t = this.t; for (const [id, ...s] of d[1]) { const o = this.L.get(id); if (!o) continue; const a = o.B.at(-1); o.B.push({ t: a ? Math.max(t, a.t + .02) : t, s }); if (o.B.length > 12) o.B.shift(); o.dekat = true; } this.nd = d[2]; for (const id of d[3] || []) { const o = this.L.get(id); if (o) { o.dekat = false; o.B.length = 0; this.lepas(o); } } }
    else if (j === 'm') this.jauh = d[1].filter((q) => q[0] !== this.id);
    else if (j === '+') { this.datang(d[1]); G.once('datang', 4, () => G.ui.toast(`${d[1][1]} datang`, SPEC[d[1][2]]?.name)); G.ui.dunia(); }
    else if (j === '-') { this.pergi(d[1]); G.ui.dunia(); }
    else if (j === 't') { const o = this.L.get(d[1]); if (o) { [o.tipe, o.warna, o.part] = [SPEC[d[2]] ? d[2] : 'macan', d[3], d[4]]; this.lepas(o); } G.ui.dunia(); }
    else if (j === 'a') { const o = this.L.get(d[1]); if (o?.m && !(o.f & WUJUD)) o.m.start?.(d[2], d[3], { side: d[4] }); }
    else if (j === 'l') this.ledakan(d);
    else if (j === 'c') G.obrolan.terima(d);
    else if (j === 'o') G.obrolan.lanjutan(d);
    else if (j === 'x') G.obrolan.tumbang(d);
    else if (j === 'n') G.luka.kena(d);
    else if (j === 'h') G.luka.hidup(d);
    else if (j === 'd') G.langit.ambil(d);
    else if (j === 's') G.langit.kabarTembak(d);
    else if (j === 'w') { const o = this.L.get(d[1]); if (o) o.w = d[2]; }
    else if (j === 'b') G.langit.balik(d);
    else if (j === 'r') { if (d[1] === 'M' || G.city.tiles.get(d[1])) G.city.terapkan(d[1], d[2], true); }
    else if (j === 'p') G.city.terapkan(d[1], d[2], false);
    else if (j === 'pulih') { this.hari = d[1]; this.pulihPada = performance.now() + d[2]; this.ingat = 1; this.rb.clear(); const o = this.L.get(d[3]), aku = d[3] === this.id; G.pemulih.pulih(...d.slice(3, 6)); G.ui.toast(aku ? 'Kamu memulihkan Jakarta' : o ? `${o.nama} memulihkan Jakarta` : d[6] === 'bala' ? 'Bencana berlalu, Jakarta pulih' : 'Hari baru di Jakarta', 'Semua yang roboh berdiri lagi', 1); G.ui.dunia(); }
  }
  /** ledakan milik pemain lain: cahaya, debu, dan bekas di dinding. Yang roboh diputuskan oleh pembuatnya */
  ledakan([, id, x, y, z, r, k]) { const G = this.G, p = new V3(x, y, z), d = p.distanceTo(G.env.cam.position); if (d > 2200 || r < .6) return; if (d < 900) G.city.blast(p, r, k, null, { bekas: 1, low: 0 }); if (r > 4) { G.P.dy.kena(p, r, k, this.L.get(id)?.tipe || 'orang'); if (d < 420) G.P.shake = Math.max(G.P.shake, Math.min(.7, r * .03) / (1 + d / 90)); } else G.fx.sparks(x, y, z, 8, 9); G.sfx.play(r > 4 ? 'boom' : 'hit', d, clamp(r / 12, .25, 1)); }

  // ---------- pemain lain ----------
  datang([id, nama, tipe, warna, part, n, w, daya, rek]) { if (id === this.id) return; this.pergi(id); const e = document.createElement('div'); const tn = document.createElement('span'), bn = document.createElement('i'); tn.textContent = nama; e.append(tn, bn); e.addEventListener('pointerdown', (v) => { v.preventDefault(); v.stopPropagation(); this.G.kunci.pilih(id); }); e.hidden = true; this.nama.append(e); const t = performance.now(), ny = nyawaBaru(t, n?.[3] || 0); if (n) { ny.hp = n[0]; ny.th = t - n[1]; ny.mati = n[2] ? t - 2000 : 0; } this.L.set(id, { id, nama, tipe: SPEC[tipe] ? tipe : 'macan', warna, part, B: [], m: null, e, tn, bn, ny, w, daya, mn: rek?.[0] || 0, kh: rek?.[1] || 0, f: 0, dekat: false, p: new V3(), v: new V3(), d: 1e9 }); }
  pergi(id) { const o = this.L.get(id); if (!o) return; this.lepas(o); o.e.remove(); this.L.delete(id); }
  /** badan dipinjam dari kolam menurut jenisnya, karena merakit robot baru butuh puluhan milidetik */
  pinjam(o) {
    const G = this.G, P = G.P, K = this.kolam[o.tipe] ||= []; let m = K.pop(); if (!m) { const a = P.mechs[o.tipe], C = a.constructor, sc = G.env.scene; m = C === Mech ? new Mech(G.bots, o.tipe, sc) : WARGA[o.tipe] ? new C(G.bots, sc, G.traffic.mat) : new C(G.bots, sc); m.spark = m.kunci = m.kunci && typeof m.kunci === 'function' ? () => { } : m.kunci; m.pal0 = [...m.pal]; m.cfg0 = { ...m.cfg }; /* badannya dipahat tanpa mendahului milik pemain sendiri */ m.tamu = 1; }
    m.cfg = { ...m.cfg0 }; for (const q in m.cfg) if (o.part?.[q] && G.slotOk(o.tipe, q, o.part[q])) m.cfg[q] = o.part[q]; m.pal = [...(o.warna || m.pal0)]; if (m.repaint) m.repaint(); else G.bots.paint(m.mat, m.pal); m.build(); for (const q of m.meshes || []) q.pop = 1; m.act = null; if (m.bentuk) { m.kT = m.kk = o.f & WUJUD ? 1 : 0; for (const q of m.K) q.e = 0; } if (m.jadi) m.jadi(o.f & HERO ? 1 : 0); m.root.visible = true; m.siapkan?.(); o.m = m; o.tm = o.tipe;
  }
  lepas(o) { if (o.m) { o.m.root.visible = false; (this.kolam[o.tm] ||= []).push(o.m); o.m = null; } if (o.c) { const T = this.G.traffic; T.cars = T.cars.filter((c) => c !== o.c); o.c = null; } o.e.hidden = true; }
  /** keadaan pada saat t: campuran dua kabar terdekat, atau dilanjutkan sebentar menurut lajunya */
  baca(o, t) {
    const B = o.B; if (!B.length) return null; while (B.length > 2 && B[1].t <= t) B.shift(); const a = B[0], b = B[1]; if (!b || t <= a.t) { const q = clamp(t - a.t, 0, .35), s = a.s.slice(); s[0] += s[4] * q; s[1] += s[5] * q; s[2] += s[6] * q; return s; }
    const k = clamp((t - a.t) / (b.t - a.t), 0, 1.25), s = b.s.slice(); if (Math.hypot(b.s[0] - a.s[0], b.s[2] - a.s[2]) > 260 + 3 * Math.hypot(b.s[4], b.s[6])) return s; for (const i of [0, 1, 2, 4, 5, 6, 9, 10, 11, 12, 15]) s[i] = lerp(a.s[i], b.s[i], k); for (const i of [3, 13, 14]) s[i] = a.s[i] + angd(a.s[i], b.s[i]) * k; return s;
  }
  update(dt) {
    this.t += dt; if (!this.on) return; const G = this.G, P = G.P; this.lapor(dt); if (this.ingat && this.sisa < 6e4) { this.ingat = 0; G.ui.toast('Kota segera pulih', 'Satu menit lagi semua bangunan berdiri lagi'); }
    const cam = G.env.cam, c = cam.position, D = []; for (const o of this.L.values()) { const s = this.baca(o, this.t - TUNDA); o.s = s; if (!s || G.ang.on || s[8] & HILANG) { if (o.m || o.c) this.lepas(o); o.e.hidden = true; continue; } if (o.ada && !s[16] && Math.hypot(s[0] - o.p.x, s[2] - o.p.z) > 260 + Math.hypot(s[4], s[6]) * .5) G.pindah.orang(o.tipe, o.p, this.V.set(s[0], s[1], s[2]).clone(), s[3]); o.ada = true; o.p.set(s[0], s[1], s[2]); o.d = o.p.distanceTo(c); D.push(o); } D.sort((a, b) => a.d - b.d); const N = BADAN[G.qn] || 9; let rakit = 0;
    D.forEach((o, i) => { const kecil = WARGA[o.tipe], R = kecil ? 420 : 1900; if (i >= N || o.d > R * (o.m ? 1.1 : 1)) { if (o.m || o.c) this.lepas(o); } else { if (!o.m && !rakit) { rakit = 1; o.f = o.s[8]; this.pinjam(o); } if (o.m) this.gerak(o, dt); } this.label(o, cam); });
  }
  gerak(o, dt) {
    const G = this.G, s = o.s, m = o.m, f = s[8], kd = s[16], r = m.root, v = Math.hypot(s[4], s[6]); o.v.set(s[4], s[5], s[6]); const mode = MODE[s[7]] || 'ground', c = kd ? this.kendara(o, kd, s, dt) : null; if (!kd && o.c) { const T = G.traffic; T.cars = T.cars.filter((q) => q !== o.c); o.c = null; }
    if (m.jadi && (o.f ^ f) & HERO) m.berubah(f & HERO ? 1 : 0); if (m.bentuk) m.kT = f & WUJUD ? 1 : 0; o.f = f; r.position.copy(o.p); r.rotation.set(0, s[3], 0); const maju = s[4] * Math.sin(s[3]) + s[6] * Math.cos(s[3]), sisi = s[4] * Math.cos(s[3]) - s[6] * Math.sin(s[3]), bst = !!(f & NGEBUT), laju = mode === 'fly' || mode === 'swim' ? o.v.length() : v, look = { yaw: s[10], pitch: s[11] };
    if (kd) { const duduk = c && (RAGAM[c.g].k === 5 || RAGAM[c.g].k === 4), q = c && RAGAM[c.g]; m.mesh.visible = !!duduk && !m.hero; if (duduk) { const jk = q.k === 4 ? [0, -.02, .10] : q.jok ? [0, q.jok[0], q.jok[1]] : NOL; r.position.set(s[0] + Math.sin(s[3]) * jk[2], s[1] + jk[1] + .05, s[2] + Math.cos(s[3]) * jk[2]); m.update(dt, { v, vy: 0, mode: 'ground', ride: true, turn: 0, toleh: 0, dongak: 0, look, lihat: null, silau: 0, tdr: 0 }); r.rotation.set(s[14], s[3], s[13]); r.updateMatrixWorld(true); } m.steps.length = 0; return; }
    if (m.kapal) m.update(dt, { r: s[13], p: s[14], ab: clamp(.12 + laju / 300 + (bst ? .6 : 0), 0, 1.4), gir: mode === 'ground' || s[12] > .5 ? 1 : 0, cw: 0 });
    else { if (m.mesh && !m.hero && !m.ub) m.mesh.visible = true; if (m.att) { m.att.r = damp(m.att.r, s[13], 8, dt); m.att.p = s[14]; } m.update(dt, { maju, sisi, silau: 0, lihat: null, tdr: 0, giat: bst ? .5 : 0, v: laju, vel: o.v, vy: s[5], mode, turn: s[9], look, boost: bst, jet: s[12], ab: s[12], aim: this.V.set(Math.sin(s[3]), 0, Math.cos(s[3])), ground: null, ride: false, film: !!(f & REKAM), wave: !!(f & LAMBAI), toleh: s[10], dongak: s[11], payung: !!(f & PAYUNG), terjun: mode === 'air' && s[5] < -15, ang: mode === 'fly' ? Math.asin(clamp(s[5] / (laju || 1), -1, 1)) : 0, bank: s[13], lantai: o.p.y - 1e3 }); }
    if (o.tipe === 'nika' && mode === 'fly' && o.d < 290) m.sembur(G.fx, dt, o.v, true);
    if (m.steps?.length) { if (!m.mesh && o.d < 420) G.sfx.play('step', o.d, .8); m.steps.length = 0; }
  }
  /** kendaraan yang dikemudikan pemain lain: mobil dan motor lewat lalu lintas, pesawat dan kapal lewat armada */
  kendara(o, kd, s, dt) {
    const G = this.G, T = G.traffic, g = RAGAM.findIndex((q) => q.n === kd); if (g < 0) { if (o.c) { T.cars = T.cars.filter((q) => q !== o.c); o.c = null; } const A = G.armada; if (!A.J.has(kd)) return null; const M = (this.M ||= new THREE.Matrix4()).compose(o.p, (this.Q ||= new THREE.Quaternion()).setFromEuler((this.E ||= new THREE.Euler(0, 0, 0, 'YXZ')).set(-s[14], s[3], s[13])), this.S1 ||= new V3(1, 1, 1)), w = this.W ||= new THREE.Color(); w.set(o.warna?.[0] || '#d8d2c4').lerp(this.W2 ||= new THREE.Color('#fff'), .5); if (o.d < 9000) A.taruh(kd, M, [w.r, w.g, w.b], [this.t * 40 % 6283, s[1] > 6 ? 0 : 1, 0, 1], NOL); return null; }
    if (!o.c || o.c.g !== g) { if (o.c) T.cars = T.cars.filter((q) => q !== o.c); const w = (this.W ||= new THREE.Color()).set(o.warna?.[0] || '#c8c2b4').multiplyScalar(.9); o.c = kendaraan({ k: RAGAM[g].k, g, col: [w.r, w.g, w.b], jk: [.5, .5, .5], st: 6, seed: .5, jauh: 1 }); }
    const c = o.c, v = Math.hypot(s[4], s[6]) * (s[4] * Math.sin(s[3]) + s[6] * Math.cos(s[3]) < 0 ? -1 : 1); Object.assign(c, { x: s[0], y: s[1], z: s[2], a: s[3], px: s[14], pz: s[13], vx: s[4], vy: 0, vz: s[6], v, dx: Math.sin(s[3]), dz: Math.cos(s[3]), sr: s[15], pt: (c.pt + v * dt + 200) % 200 }); if (o.d < 900 && !T.cars.includes(c)) T.cars.push(c); return c;
  }
  label(o, cam) {
    const h = o.s[16] ? 4 : SPEC[o.tipe].h + (WARGA[o.tipe] ? .45 : 2.5), p = this.V.copy(o.p); p.y += h; p.project(cam); const lihat = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05 && o.d < 2600 && this.G.state === 'play'; if (o.e.hidden === lihat) o.e.hidden = !lihat; if (!lihat) return;
    const t = o.nama + (o.d > 160 ? `  ${o.d < 950 ? Math.round(o.d / 10) * 10 + ' m' : (o.d / 1000).toFixed(1).replace('.', ',') + ' km'}` : '') + (o.s[8] & MENU ? '  (istirahat)' : ''); if (o.tx !== t) o.tn.textContent = o.tx = t; const hp = Math.ceil(nyawaKini(o.ny, performance.now())); if (o.hp !== hp) { o.hp = hp; o.bn.style.setProperty('--n', hp / 100); o.bn.classList.toggle('low', hp < 30); } o.e.style.transform = `translate(-50%,-100%) translate(${((p.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-p.y * .5 + .5) * innerHeight).toFixed(1)}px)`; o.e.style.opacity = lerp(1, .55, sstep(200, 1800, o.d)).toFixed(2);
  }
  /** pemain lain untuk peta: [x, z, nama, warna, id] */
  titik() { if (!this.on) return []; const R = []; for (const o of this.L.values()) { const j = o.dekat && o.s ? [o.s[0], o.s[2]] : this.jauh.find((q) => q[0] === o.id)?.slice(1); if (j) R.push([j[0], j[1], o.nama, o.warna?.[3] || '#ffcf70', o.id]); } return R; }
  /** pindah ke dekat seorang pemain */
  temui(id) { const q = this.titik().find((r) => r[4] === id), o = this.L.get(id); if (!q || !o) { this.G.ui.toast('Pemain itu sedang di luar angkasa'); return; } const a = Math.random() * 6.28, R = this.G.P.manusia ? 6 : 34; this.G.travel(q[0] + Math.cos(a) * R, q[1] + Math.sin(a) * R, `Ke tempat ${o.nama}`, Math.atan2(-Math.cos(a), -Math.sin(a))); }

  // ---------- kabar dari sini ----------
  /** rupa sendiri: jenis, warna, dan part. orang di balik kendaraan tetap orang */
  rupa() { const P = this.G.P, m = P.m, a = [P.type, m.pal.map((c) => (/^#[0-9a-f]{6}$/i.test(c) ? c : '#888888')), { ...m.cfg }]; return { a, k: JSON.stringify(a) }; }
  keadaan(menu) {
    const G = this.G, P = G.P, m = P.m, c = P.stir, r = m.root.position, T = c && c.sumber ? c.jn : c ? RAGAM[c.g].n : 0, f = (P.boost || P.key.shift ? NGEBUT : 0) | (P.kend && P.kend !== 'kapal' ? WUJUD : 0) | (P.sakti ? HERO : 0) | (P.filmT > 0 ? REKAM : 0) | (P.waveT > 0 ? LAMBAI : 0) | (P.pay ? PAYUNG : 0) | (menu ? MENU : 0) | (G.ang.on ? HILANG : 0), q = menu ? 0 : 1;
    const [x, y, z, a] = c ? [c.x, c.y, c.z, c.a] : [r.x, r.y, r.z, P.yaw], v = c ? [c.vx || 0, c.vy || 0, c.vz || 0] : P.tumpang ? [0, 0, 0] : [P.vel.x, P.vel.y, P.vel.z], gul = c ? (c.sumber ? c.rl : c.pz) || 0 : m.kapal ? P.rol || 0 : m.att && P.kend ? m.att.r : m.berubah ? P.bk1 || 0 : 0, ang = c ? (c.sumber ? c.pt : c.px) || 0 : m.kapal || P.kend ? P.pit || 0 : 0;
    return [bul(x), bul(y), bul(z), bul(angd(0, a)), ...v.map((n) => bul(n * q)), Math.max(0, MODE.indexOf(P.mode)), f, bul(m.turn || 0), bul(clamp(angd(P.yaw, P.cam.yaw), -3.1, 3.1)), bul(clamp(P.cam.pitch, -1.3, 1.3)), bul(clamp(m.kapal ? m.gir : P.jetV || m.jet || 0, 0, 2)), bul(angd(0, gul)), bul(angd(0, ang)), bul(c?.sr || 0), T];
  }
  lapor(dt, menu) {
    if (!this.ws?.siap) return; const P = this.G.P; if ((this.tw = (this.tw || 0) - dt) < 0) { this.tw = 1; const w = this.rupa(); if (w.k !== this.wj.k) { this.wj = w; this.kirim('t', ...w.a); } }
    // gerakan memukul, menebas, melempar
    const a = P.m.act; if (a && a !== this.act0 && this.nd > 0 && !P.kend && typeof a.name === 'string' && /^\w{1,16}$/.test(a.name)) this.kirim('a', a.name, bul(a.dur), a.side < 0 ? -1 : 1); this.act0 = a;
    // sering bila ada orang di dekat, jarang bila sendirian, dan tidak sama sekali bila diam
    this.tk -= dt; const s = this.s0, n = this.keadaan(menu), beda = !s || n[8] !== s[8] || n[7] !== s[7] || n[16] !== s[16]; if (beda ? this.tk < -.02 || !s : this.tk < 0) { const jauh = !s || Math.abs(n[0] - s[0]) + Math.abs(n[1] - s[1]) + Math.abs(n[2] - s[2]) > .04 || Math.abs(n[3] - s[3]) > .02 || this.nd > 0 && (Math.abs(n[10] - s[10]) > .12 || Math.abs(n[4] - s[4]) + Math.abs(n[6] - s[6]) > .05); if (jauh || beda) { this.kirim('g', ...n); this.s0 = n; this.tk = this.nd > 0 ? .125 : 1.1; } }
    if ((this.tr -= dt) < 0) { this.tr = .3; this.kirimRusak(); }
  }
  /** saat menu terbuka gimnya berhenti, tetapi sambungannya tetap diurus */
  diam() { const t = performance.now(), dt = Math.min(1, (t - (this.td || t)) / 1000); this.td = t; if (!this.on) return; this.t += dt; this.lapor(dt, true); if (this.nama.firstChild) for (const o of this.L.values()) o.e.hidden = true; }
  rusak(k, j, i, a, m) { if (!this.on || this.sunyi) return; let L = this.rb.get(k); if (!L) this.rb.set(k, L = []); if (L.length < 8000) L.push(j, i, bul(angd(0, a), 10), m); }
  /** petak yang baru dirakit: tanyakan apa yang sudah roboh di sana */
  petak(k) { if (this.on) this.minta.add(k); }
  kirimRusak() { if (!this.ws?.siap) return; for (const [k, L] of this.rb) this.kirim('r', k, L); this.rb.clear(); if (this.minta.size) { const L = [...this.minta]; this.minta.clear(); for (let i = 0; i < L.length; i += 24) this.kirim('p', L.slice(i, i + 24)); } }
  ledak(p, r, k) { if (!this.on || this.nd < 1 || this.t - this.tl < .09) return; this.tl = this.t; this.kirim('l', bul(p.x, 10), bul(p.y, 10), bul(p.z, 10), bul(r, 10), bul(k, 10)); }
}
