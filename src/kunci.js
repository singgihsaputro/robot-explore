// Kunci bidikan ke pemain lain di dunia bersama: siapa saja yang terlihat dalam jarak pandang, memilih dan mengganti sasaran, kamera yang mengikuti, dan penandanya di layar.
// Yang diarahkan hanya kamera dan garis bidik (aimRay di player.js) serta peluru biasa (fx.kejar). Tembakan tetap bisa terhalang gedung, dan kerusakannya tetap dibatasi server.
import * as THREE from 'three';
import { clamp, damp, angd } from './shared.js';
import { SPEC, WARGA } from './player.js';
const V3 = THREE.Vector3, HILANG = 128, PI = Math.PI, $ = (i) => document.getElementById(i);
/** jarak pandang (m) menurut ukuran badan pengamat dan sasaran; hilang: detik terhalang sampai kuncinya lepas sendiri */
export const PANDANG = { robot: 1100, orang: 380, hilang: 2.5 };
const jauh = (d) => (d < 950 ? `${Math.max(1, Math.round(d / (d < 60 ? 1 : 10)) * (d < 60 ? 1 : 10))} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`);

export class Kunci {
  constructor(G) { this.G = G; this.o = null; this.V = new Map(); this.tv = 0; this.ac = 0; this.gelap = 0; this.v = new V3(); G.fx.kejar = () => (this.o && this.terlihat(this.o) ? this : null); }
  /** titik tengah badan pemain o, agak ke atas untuk yang berdiri tegak */
  tengah(o, q = new V3()) { const [, a, b] = this.G.luka.badan(o); return q.set(o.p.x, o.p.y + a + (b - a) * (WARGA[o.tipe] ? .68 : .56), o.p.z); }
  /** titik sasaran sekarang, atau null; dipakai aimRay dan peluru yang mengejar */
  titik() { return this.o?.s && this.terlihat(this.o) ? this.tengah(this.o) : null; }
  terlihat(o) { return !!this.V.get(o)?.lihat; }
  batas(o) { return this.G.P.manusia || WARGA[o.tipe] && !o.s?.[16] ? PANDANG.orang : PANDANG.robot; }
  bisa() { const G = this.G, P = G.P; return G.bersama?.on && !G.luka.mati && !P.stir && !G.ang?.on; }
  /** garis lurus dari mata ke badan tidak terhalang gedung, rumah, atau tanah */
  garis(o) {
    const P = this.G.P, C = this.G.city, [, a, b] = this.G.luka.badan(o), m = P.m.root.position, y0 = m.y + SPEC[P.type].eye, u = this.v; for (const k of [.85, .45]) { u.set(o.p.x - m.x, o.p.y + a + (b - a) * k - y0, o.p.z - m.z); const L = u.length(), n = Math.max(2, Math.ceil(L / 5)); let buka = true; for (let i = 1; i < n && buka; i++) { const q = i / n, x = m.x + u.x * q, y = y0 + u.y * q, z = m.z + u.z * q; if (y < C.ground(x, z) - .2 || C.solid(x, y, z) || y < 24 && C.houseAt(x, z, y)) buka = false; } if (buka) return true; } return false;
  }
  /** periksa siapa yang terlihat; beberapa kali per detik */
  pandang() {
    const G = this.G, p = G.P.m.root.position, V = new Map(); if (this.bisa()) for (const o of G.bersama.L.values()) { if (!o.s || !o.dekat || o.ny.mati || o.s[8] & HILANG) continue; const d = Math.hypot(o.p.x - p.x, o.p.y - p.y, o.p.z - p.z), B = this.batas(o) * (o === this.o ? 1.2 : 1); if (d > B) continue; V.set(o, { d, yaw: Math.atan2(o.p.x - p.x, o.p.z - p.z), lihat: this.garis(o) }); } this.V = V; document.body.classList.toggle('lawan', this.calon().length > 0);
  }
  /** pemain yang bisa dikunci, yang terdekat dulu */
  calon() { return [...this.V].filter(([o, v]) => v.lihat || o === this.o).sort((a, b) => a[1].d - b[1].d).map(([o]) => o); }

  // ---------- memilih ----------
  /** tombol Y: kunci pemain yang paling dekat ke tengah bidikan, atau lepas */
  alih() {
    const G = this.G; if (this.o) { this.lepas('Kunci dilepas'); return; } if (!G.bersama.on) { G.once('kunci0', 3, () => G.ui.toast('Kunci bidikan hanya di dunia bersama')); return; } this.pandang(); const y = G.P.cam.yaw, L = this.calon(); if (!L.length) { G.once('kunci1', 1.5, () => G.ui.toast('Tidak ada pemain dalam jarak pandang')); return; } const nilai = (o) => { const v = this.V.get(o); return Math.abs(angd(y, v.yaw)) + v.d / this.batas(o) * .35; }; this.pasang(L.sort((a, b) => nilai(a) - nilai(b))[0]);
  }
  /** kunci pemain tertentu menurut nomornya; memilih yang sedang terkunci berarti melepas */
  pilih(id) { const o = this.G.bersama.L.get(+id); if (!o) return; if (o === this.o) { this.lepas('Kunci dilepas'); return; } this.pandang(); if (!this.terlihat(o)) { this.G.ui.toast(`${o.nama} tidak terlihat dari sini`); return; } this.pasang(o); }
  /** pindah ke pemain di sebelah kanan (1) atau kiri (-1), melingkar */
  geser(arah = 1) {
    if (!this.o) { this.alih(); return; } this.pandang(); const y = this.V.get(this.o)?.yaw ?? this.G.P.cam.yaw, L = this.calon().filter((o) => o !== this.o && this.terlihat(o)); if (!L.length) { this.G.once('kunci2', 1.5, () => this.G.ui.toast('Tidak ada pemain lain yang terlihat')); return; } const put = (o) => ((angd(y, this.V.get(o).yaw) * -arah) % (2 * PI) + 2 * PI) % (2 * PI); this.pasang(L.sort((a, b) => put(a) - put(b))[0]);
  }
  pasang(o) { this.o?.e.classList.remove('kunci'); this.o = o; this.gelap = 0; this.ac = 0; o.e.classList.add('kunci'); document.body.classList.add('mengunci'); this.tombol('Lepas'); this.G.sfx.play('kunci', 0, .9); navigator.vibrate?.(12); this.G.once('kunci3', 1e9, () => this.G.ui.toast(`Mengunci ${o.nama}`, this.G.ui.touch ? 'Usap ke samping untuk pindah' : 'Tab pindah sasaran, Y melepas')); this.jajar(1); }
  lepas(pesan) { if (!this.o) return; this.o.e.classList.remove('kunci'); this.o = null; this.tombol('Kunci'); document.body.classList.remove('mengunci'); this.G.sfx.play('klik'); if (pesan) this.G.ui.toast(pesan); this.jajar(1); }
  tombol(n) { for (const e of document.querySelectorAll('.kci')) (e.querySelector('span') || e.lastChild)[e.querySelector('span') ? 'textContent' : 'nodeValue'] = n; }
  /** saat terkunci, sentakan mouse atau jari ke samping memindahkan sasaran. Benar bila gerakannya sudah dipakai */
  seret(dx) { if (!this.o) return false; this.ac += dx; const b = this.G.ui.touch ? 110 : 260; if (Math.abs(this.ac) > b) { const a = Math.sign(this.ac); this.ac = 0; if (this.calon().length > 1) this.geser(a); } return true; }

  // ---------- tiap bingkai ----------
  update(dt) {
    const G = this.G, P = G.P, B = G.bersama; if ((this.tv -= dt) < 0) { this.tv = .22; this.pandang(); this.jajar(); } this.ac *= Math.exp(-dt * 5); const k = this.el ||= $('kc'), o = this.o; if (!o) { if (!k.hidden) k.hidden = true; return; }
    if (!B.on || G.luka.mati || P.stir || G.ang?.on) { this.lepas(); return; } if (B.L.get(o.id) !== o) { this.lepas(`${o.nama} sudah keluar`); return; } if (o.ny.mati) { this.V.delete(o); this.lepas(); return; } if (!o.s || !this.V.has(o)) { this.gelap += dt; if (this.gelap > .8) this.lepas(`${o.nama} terlalu jauh`); return; }
    this.gelap = this.terlihat(o) ? 0 : this.gelap + dt; if (this.gelap > PANDANG.hilang) { this.lepas(`${o.nama} tidak terlihat lagi`); return; }
    // kamera: sasaran dijaga di atas tengah layar, supaya tidak tertutup badan sendiri. Garis bidiknya sendiri tetap lurus ke sasaran
    const c = P.cam, C = G.env.cam.position, T = this.tengah(o, this.t1 ||= new V3()), x = T.x - C.x, y = T.y - C.y, z = T.z - C.z, L = Math.hypot(x, z), kr = 1 - Math.exp(-dt * 9); if (L > 1.5) { c.yaw += angd(c.yaw, Math.atan2(x, z)) * kr; c.pitch = clamp(c.pitch + (Math.atan2(-y, L) + (P.manusia ? .05 : .17) * clamp(L / 40, .2, 1) - c.pitch) * kr, -1.15, 1.2); P.lk = 0; }
    // badan menghadap sasaran saat menyerang jarak dekat
    if (!P.kend && (G.lmb || P.sinceHit < .4) && !(P.manusia && !P.sakti)) P.yaw += angd(P.yaw, Math.atan2(o.p.x - P.pos.x, o.p.z - P.pos.z)) * (1 - Math.exp(-dt * 11));
    this.penanda(o, T);
  }
  /** bingkai merah di badan yang terkunci */
  penanda(o, T) {
    const k = this.el, cam = this.G.env.cam, q = this.v.copy(T).project(cam), ada = this.G.state === 'play' && q.z < 1; if (k.hidden === ada) k.hidden = !ada; if (!ada) return; const [R, a, b] = this.G.luka.badan(o), d = cam.position.distanceTo(T), tinggi = innerHeight / (2 * Math.tan(cam.fov * PI / 360) * d), s = clamp(Math.max(b - a, R * 1.7) * tinggi * 1.12, 38, Math.min(innerWidth, innerHeight) * .62); this.sz = damp(this.sz || s * 1.7, s, 14, .016); k.style.transform = `translate(-50%,-50%) translate(${((q.x * .5 + .5) * innerWidth).toFixed(1)}px,${((-q.y * .5 + .5) * innerHeight).toFixed(1)}px)`; k.style.width = k.style.height = this.sz.toFixed(0) + 'px'; k.classList.toggle('gelap', this.gelap > .2);
  }
  /** jajaran pemain yang bisa dikunci, tampil selama mengunci */
  jajar(paksa) {
    const E = this.kl ||= $('kcl'), L = this.o ? this.calon().slice(0, 6) : []; if (this.o && !L.includes(this.o)) L.unshift(this.o); E.hidden = !this.o; if (!this.o) { this.kk = ''; return; } const k = L.map((o) => o.id).join() + '|' + this.o.id; if (paksa || k !== this.kk) { this.kk = k; E.replaceChildren(...L.map((o) => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i'); n.textContent = o.nama; b.append(n, s, i); b.dataset.do = 'kunci'; b.dataset.v = o.id; b.className = o === this.o ? 'on' : ''; b.setAttribute('aria-pressed', o === this.o); return b; })); }
    L.forEach((o, i) => { const b = E.children[i], v = this.V.get(o); if (!b) return; b.children[1].textContent = v ? jauh(o.d) : ''; b.children[2].style.setProperty('--n', Math.max(0, (o.hp ?? 100) / 100)); });
  }
}
