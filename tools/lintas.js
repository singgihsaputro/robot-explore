// Buat assets/lintas.json: jalan yang menjorok keluar dari petaknya, supaya petak tetangga tahu di mana jembatan dan persimpangannya.
// Jalankan ulang bila assets/tiles berubah:  node tools/lintas.js
// Isi: { petak: [[kelas, lebar x 10, x0, z0, dx, dz, ...], ...] } dalam satuan 1/q meter dari sudut petak tujuan. Hanya jalan di permukaan tanah: kelas 0-4, atau kelas lain yang melintasi air atau lebarnya 8 m ke atas.
import fs from 'node:fs';
import { unpack } from '../src/worker.js';
const dir = new URL('../assets/', import.meta.url), W = JSON.parse(fs.readFileSync(new URL('world.json', dir))), ts = W.ts, q = W.q, S = ts * q, jalan = [], air = new Map();
for (const f of fs.readdirSync(new URL('tiles/', dir))) {
  const key = f.slice(0, -5), [tx, tz] = key.split('_').map(Number), D = await unpack(JSON.parse(fs.readFileSync(new URL('tiles/' + f, dir))));
  if (D.At) { let v = 0, k = 0; const L = []; for (let i = 0; i < D.At.length; i++) { const V = []; let x = 0, z = 0; for (let e = 0; e < D.An[i]; e++, v++) { x += D.Av[v * 2]; z += D.Av[v * 2 + 1]; V.push([x, z]); } for (let e = 0; e < D.Am[i]; e += 3, k += 3) if (D.At[i] === 1) L.push([V[D.Ai[k]], V[D.Ai[k + 1]], V[D.Ai[k + 2]]]); } air.set(key, L); }
  if (!D.Rn) continue; let o = 0, yo = 0; for (let i = 0; i < D.Rn.length; i++) { let x = 0, z = 0; const P = []; for (let k = 0; k < D.Rn[i]; k++) { x += D.Rxy[o++]; z += D.Rxy[o++]; P.push([tx * S + x, tz * S + z, D.Ry[yo++] / 8]); } if (P.some((p) => p[0] < tx * S - 5 || p[1] < tz * S - 5 || p[0] > (tx + 1) * S + 5 || p[1] > (tz + 1) * S + 5)) jalan.push({ key, P, c: D.Rc[i], w: Math.round(D.Rw[i]) }); }
}
const dalam = (t, x, z) => { let s = 0; for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], c = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c > 0) s |= 1; else if (c < 0) s |= 2; } return s !== 3; };
const out = {}, ada = new Set(W.tiles); let n = 0;
for (const { key, P, c, w } of jalan) {
  const m = (w / 20 + 4) * q, tuju = new Set(); for (let k = 1; k < P.length; k++) { const [a, b] = [P[k - 1], P[k]]; for (let i = Math.floor((Math.min(a[0], b[0]) - m) / S); i <= Math.floor((Math.max(a[0], b[0]) + m) / S); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - m) / S); j <= Math.floor((Math.max(a[1], b[1]) + m) / S); j++) tuju.add(i + '_' + j); }
  for (const t of tuju) {
    if (t === key || !ada.has(t)) continue; const [i, j] = t.split('_').map(Number), X = i * S, Z = j * S, kena = (a, b) => Math.max(a[0], b[0]) > X - m && Math.min(a[0], b[0]) < X + S + m && Math.max(a[1], b[1]) > Z - m && Math.min(a[1], b[1]) < Z + S + m; let L = null; const hasil = [];
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k]; if (a[2] >= .3 || b[2] >= .3 || !kena(a, b)) { L = null; continue; } if (!L) hasil.push(L = [a]); L.push(b); }
    for (const l of hasil) { let basah = false; if (c > 4) for (let k = 1; k < l.length && !basah; k++) { const [a, b] = [l[k - 1], l[k]], d = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10)); for (let e = 0; e <= d && !basah; e++) { const x = a[0] + (b[0] - a[0]) * e / d - X, z = a[1] + (b[1] - a[1]) * e / d - Z; basah = (air.get(t) || []).some((u) => dalam(u, x, z)); } } if (c > 4 && !basah && w < 80) continue; const r = [c, w]; l.forEach((p, k) => r.push(p[0] - (k ? l[k - 1][0] : X), p[1] - (k ? l[k - 1][1] : Z))); (out[t] ||= []).push(r); n++; }
  }
}
fs.writeFileSync(new URL('lintas.json', dir), JSON.stringify(out)); console.log(n, 'potongan jalan di', Object.keys(out).length, 'petak,', Math.round(fs.statSync(new URL('lintas.json', dir)).size / 1024), 'KB');
