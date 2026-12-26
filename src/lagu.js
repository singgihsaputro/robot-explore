// Pemutar lagu konser: memesan potongan lagu ke pekerja latar (gubah.js), menyambungnya tepat di ketukan memakai jam suara, dan mengatur keras, redam, serta arahnya menurut letak pendengar.
import { clamp, damp, lerp, sstep } from './shared.js';
import { POTONG } from './gubah.js';
import { GBK } from './stadion.js';

/** potongan untuk tiap delapan birama, sejalan dengan ACARA di penampil.js; null = hanya sorak penonton */
export const URUTAN = ['buka', 'bait', 'bait', 'jelang', 'reff', 'reff', 'bait', 'jelang', 'reff', 'reff', 'jembatan', 'naik', 'puncak', 'puncak', 'tutup', null];
const N = URUTAN.length, IKUT = { reff: .5, puncak: .75 };   // penonton ikut bernyanyi di bagian ini

export class Lagu {
  constructor(sfx, hemat) { this.s = sfx; this.sr = hemat ? 22050 : 32000; this.B = {}; this.L = []; this.main = 0; this.g = 0; this.f = 400; this.sk = 0; this.pn = 0; }
  /** simpul suara dibuat sekali, setelah pemain menyentuh layar (aturan peramban) */
  simpul() {
    const c = this.s.c; if (this.c === c) return 1; if (!c) return 0; this.c = c; const G = (v, t) => { const g = c.createGain(); g.gain.value = v; if (t) g.connect(t); return g; }, F = (t) => { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400; f.Q.value = .5; f.connect(t); return f; };
    this.gm = G(0, this.s.m); this.gk = G(0, this.s.m); this.sal = c.createStereoPanner ? c.createStereoPanner() : G(1); this.sal.connect(this.gm); this.fm = F(this.sal); this.fk = F(this.gk); this.gd = G(0, this.s.rv); this.fm.connect(this.gd); this.ms = G(1, this.fm); this.mk = G(1, this.fk); return 1;
  }
  /** minta satu potongan; mengembalikan penyangganya kalau sudah jadi */
  pesan(n) {
    const q = this.B[n]; if (q) return q.b; if (this.sibuk || this.gagal) return null; this.sibuk = 1; this.B[n] = {};
    if (!this.w) try { this.w = new Worker(new URL('./gubah.js', import.meta.url), { type: 'module' }); this.w.onmessage = ({ data: { nama, sr, L } }) => { this.sibuk = 0; if (!this.B[nama] || !this.c) return; const b = this.c.createBuffer(1, L.length, sr); b.copyToChannel(L, 0); this.B[nama].b = b; }; this.w.onerror = (e) => { e.preventDefault?.(); this.gagal = 1; this.sibuk = 0; }; } catch { this.gagal = 1; return null; }
    this.w.postMessage({ nama: n, sr: this.sr }); return null;
  }
  /** detik lagu menurut jam suara; undefined kalau lagunya belum berbunyi */
  waktu() { const c = this.c; if (!this.main || !c || c.state !== 'running') return undefined; return Math.max(0, c.currentTime - (c.outputLatency || c.baseLatency || 0) - this.t0) % (N * POTONG); }
  /** bunyikan potongan b mulai saat t (jam suara) */
  bunyi(b, t, tuju, v = 1) { const c = this.c, s = c.createBufferSource(), g = c.createGain(), kini = c.currentTime + .02, lewat = Math.max(0, kini - t); if (lewat > b.duration - .1) return; s.buffer = b; g.gain.setValueAtTime(lewat ? 0 : v, Math.max(t, kini)); if (lewat) g.gain.linearRampToValueAtTime(v, kini + .06); s.connect(g); g.connect(tuju); s.start(Math.max(t, kini), lewat); const q = { s, g }; this.L.push(q); s.onended = () => { this.L = this.L.filter((e) => e !== q); g.disconnect(); }; }
  /** hentikan lagunya (riuh penonton tetap diatur update) */
  henti(k = .12) { const t = this.c?.currentTime; for (const { s, g } of this.L) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, k); s.stop(t + k * 6); } this.L = []; this.main = 0; }
  /** pendengar jauh atau pindah dunia: diamkan, lalu lepaskan memorinya */
  jauh() { if (!this.c) return; if (this.main) this.henti(); if (this.g > 0) { this.g = 0; const t = this.c.currentTime; this.gm.gain.setTargetAtTime(0, t, .2); this.gk.gain.setTargetAtTime(0, t, .2); this.gd.gain.setTargetAtTime(0, t, .2); } this.s.konser = 0; }
  buang() { this.jauh(); if (this.rs) { this.rs.stop(); this.rs = null; } this.B = {}; this.w?.terminate(); this.w = null; this.sibuk = 0; }
  /** K konser, C kamera (Object3D), k kadar (menu dibuka = pelan) */
  update(dt, K, C, k = 1) {
    if (!this.simpul()) return; const c = this.c, now = c.currentTime, p = C.position, x = p.x - GBK.x, z = p.z - GBK.z, e = Math.hypot(x / GBK.A, z / GBK.B), ds = Math.hypot(x, z - 46, p.y - 8), main = K.st === 'main', boleh = this.s.mus && this.s.on && main && !this.gagal;
    // ---- dari mana suara terdengar ----
    let g, f; if (e < .98 && p.y < 47) { g = .60 + .40 * Math.exp(-ds / 48); f = 15000 - 60 * ds; const bawah = sstep(.44, .52, e) * sstep(0, -1.5, p.y - 2.2 - (e - .46) * 62); g *= 1 - .45 * bawah; f = lerp(f, 900, bawah); } else { const j = Math.max(0, e - 1) * 135, a = clamp((p.y - 46) / 50, 0, 1) * Math.exp(-ds / 420); g = lerp(.34 * Math.exp(-j / 240), .55, a); f = lerp(420 - 120 * Math.min(1, j / 500), 4200, a); }
    if (g < .012) { this.jauh(); return; } this.g = damp(this.g, g * k, 4, dt || .016); this.f = damp(this.f, K.G.P.under ? 200 : Math.max(200, f), 4, dt || .016); this.s.konser = boleh && this.g > .05 ? 1 : 0;
    const S = (q, v, w = .08) => q.setTargetAtTime(v, now, w), m = C.matrixWorld.elements, l = Math.hypot(x, z - 46) || 1; S(this.gm.gain, boleh ? 1.0 * this.g : 0); S(this.fm.frequency, this.f); S(this.fk.frequency, Math.min(9000, this.f * 1.2)); S(this.gd.gain, boleh && e < .98 ? .10 * this.g : 0, .2); if (this.sal.pan) S(this.sal.pan, clamp((-x * m[0] - (z - 46) * m[2]) / l, -1, 1) * .45 * Math.min(1, ds / 25), .12);
    // ---- riuh penonton ----
    this.sk = damp(this.sk, 0, .45, dt); const R = this.pesan('riuh'); if (R && !this.rs) { const s = this.rs = c.createBufferSource(); s.buffer = R; s.loop = true; s.connect(this.mk); s.start(); } const ramai = main ? .16 + .26 * K.semangat + .5 * this.sk : Math.max(0, .75 * (1 - K.tb / 17)); S(this.gk.gain, K.ramai ? ramai * this.g * (e < .98 ? 1 : .7) : 0, .15); if (this.rs) S(this.rs.playbackRate, main ? 1 : 1.07, .3);
    // ---- lagu ----
    if (!boleh) { if (this.main) this.henti(.2); return; } if (c.state !== 'running') return;
    if (!this.main) { const i = Math.floor(K.tl / POTONG) % N, n = URUTAN[i]; if (n && !this.pesan(n)) return; this.main = 1; this.t0 = now + .05 - K.tl; this.no = i; }
    const i0 = Math.floor((now - this.t0) / POTONG); if (this.no < i0) this.no = i0; while (this.t0 + this.no * POTONG < now + .7) { const n = URUTAN[this.no % N], t = this.t0 + this.no * POTONG; if (n) { const b = this.pesan(n); if (!b) break; this.bunyi(b, t, this.ms); if (IKUT[n]) { const q = this.pesan('paduan'); if (q) this.bunyi(q, t, this.mk, IKUT[n]); } } this.no++; }
    for (let i = 1; i < N && !this.sibuk; i++) { const n = URUTAN[(this.no + i - 1) % N]; if (n) this.pesan(n); } if (!this.sibuk) this.pesan('paduan'); if (!this.sibuk && this.w) { this.w.terminate(); this.w = null; }
  }
  /** penonton bersorak keras sesaat */
  sorak(k = 1) { this.sk = Math.max(this.sk, k); }
}
