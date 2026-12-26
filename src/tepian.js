// Tanah yang cekung dan menonjol: dinding sungai dan kolam, bibir beton, jembatan datar, dermaga, pondasi bangunan di atas air, dan batu tepi jalan (kanstin).
// Bentuknya dibuat worker.js bersama petak kota; airDi() dipakai city.js untuk menanyakan kedalaman air di sebuah titik. Tidak memakai Three.js.

const N = 40, KOSONG = []; // blok pencarian per sisi petak (50 m)
/** jenis air: 1 sungai dan danau, 2 kolam taman, 3 kolam renang -> [muka air, dasar] */
export const AIR = [[0, 0], [-1, -2.6], [-.35, -1.5], [-.3, -1.65]];
/** jenis bidang pada aU.z (sisanya nomor benih x 32) */
export const JB = { DINDING: 0, BIBIR: 1, BETON: 2, PAGAR: 3, DERMAGA: 4, KANSTIN: 5, KERAMIK: 6, CAT: 7 };

// ---------- pencarian ----------
export class Kisi {
  constructor(s) { this.s = s; this.L = []; }
  taruh(i, x0, z0, x1, z1) { const s = this.s, a0 = Math.max(0, Math.floor(x0 / s)), a1 = Math.min(N - 1, Math.floor(x1 / s)), b0 = Math.max(0, Math.floor(z0 / s)), b1 = Math.min(N - 1, Math.floor(z1 / s)); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) (this.L[b * N + a] ||= []).push(i); }
  di(x, z) { const a = Math.floor(x / this.s), b = Math.floor(z / this.s); return a < 0 || b < 0 || a >= N || b >= N ? KOSONG : this.L[b * N + a] || KOSONG; }
  rapat() { const b = new Uint32Array(N * N + 1), l = []; for (let k = 0; k < N * N; k++) { b[k] = l.length; const q = this.L[k]; if (q) for (const i of q) l.push(i); } b[N * N] = l.length; return [b, new Uint32Array(l)]; }
}
const dalam = (t, o, x, z) => { const ax = t[o], az = t[o + 1], bx = t[o + 2], bz = t[o + 3], cx = t[o + 4], cz = t[o + 5], p = (bx - ax) * (z - az) - (bz - az) * (x - ax), q = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), r = (ax - cx) * (z - cz) - (az - cz) * (x - cx); return p >= 0 && q >= 0 && r >= 0 || p <= 0 && q <= 0 && r <= 0; };
const jarak = (t, o, x, z) => { const ax = t[o], az = t[o + 1], dx = t[o + 2] - ax, dz = t[o + 3] - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * k, z - az - dz * k); };
const HASIL = { j: 0, m: 0, y: 0 };
/** air di titik lokal petak: null = darat, kalau tidak { j jenis (0 = berdiri di dermaga atau jembatan), m muka air, y dasar } */
export function airDi(W, x, z) {
  const a = Math.floor(x / W.s), b = Math.floor(z / W.s); if (a < 0 || b < 0 || a >= N || b >= N) return null; const k = b * N + a; if (W.tb[k] === W.tb[k + 1]) return null; let j = -1; HASIL.j = HASIL.m = HASIL.y = 0;
  for (let i = W.tb[k]; i < W.tb[k + 1]; i++) { const t = W.tl[i]; if (j !== W.tk[t] && dalam(W.t, t * 6, x, z)) { if (!W.tk[t]) return HASIL; j = W.tk[t]; } } if (j < 0) return null;
  for (let i = W.jb[k]; i < W.jb[k + 1]; i++) { const o = W.jl[i] * 5; if (jarak(W.j, o, x, z) < W.j[o + 4]) return HASIL; }
  let y = AIR[j][1]; const D = y; for (let i = W.eb[k]; i < W.eb[k + 1]; i++) { const o = W.el[i] * 5, d = jarak(W.e, o, x, z), f = Math.max(.32, W.e[o + 4]); if (d < f) y = Math.max(y, D * d / f); } HASIL.j = j; HASIL.m = AIR[j][0]; HASIL.y = y; return HASIL;
}

// ---------- bentuk ----------
class Bidang {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  titik(x, y, z, a, b, c, u, v, j) { this.p.push(x, y, z); this.n.push(Math.round(a * 127), Math.round(b * 127), Math.round(c * 127), 0); this.u.push(u, v, j); return this.p.length / 3 - 1; }
  /** segi empat a b c d menghadap ke arah (fx, fy, fz); u searah a ke b, v searah a ke d */
  segi(a, b, c, d, fx, fy, fz, j, u0, u1, v0, v1, I = this.i) {
    const ex = c[0] - a[0], ey = c[1] - a[1], ez = c[2] - a[2], gx = d[0] - b[0], gy = d[1] - b[1], gz = d[2] - b[2]; let x = ey * gz - ez * gy, y = ez * gx - ex * gz, z = ex * gy - ey * gx; const l = Math.hypot(x, y, z); if (l < 1e-6) return; const s = x * fx + y * fy + z * fz < 0 ? -1 : 1; x *= s / l; y *= s / l; z *= s / l;
    const o = this.titik(a[0], a[1], a[2], x, y, z, u0, v0, j); this.titik(b[0], b[1], b[2], x, y, z, u1, v0, j); this.titik(c[0], c[1], c[2], x, y, z, u1, v1, j); this.titik(d[0], d[1], d[2], x, y, z, u0, v1, j); if (s < 0) I.push(o, o + 2, o + 1, o, o + 3, o + 2); else I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  /** balok tegak lurus tanah di sepanjang garis A ke B: n arah lebar, w0..w1 sisi, y0..y1 tinggi; sisi yang dibuat: 'l' luar (searah n), 'd' dalam, 'a' atas, 'u' kedua ujung */
  balok(A, B, n, w0, w1, y0, y1, j, u0, u1, s = 'lda', I = this.i) {
    const q = (P, w, y) => [P[0] + n[0] * w, y, P[1] + n[1] * w]; if (s.includes('l')) this.segi(q(A, w1, y0), q(B, w1, y0), q(B, w1, y1), q(A, w1, y1), n[0], 0, n[1], j, u0, u1, y0, y1, I); if (s.includes('d')) this.segi(q(A, w0, y0), q(B, w0, y0), q(B, w0, y1), q(A, w0, y1), -n[0], 0, -n[1], j, u0, u1, y0, y1, I); if (s.includes('a')) this.segi(q(A, w0, y1), q(B, w0, y1), q(B, w1, y1), q(A, w1, y1), 0, 1, 0, j, u0, u1, y1, y1 + Math.abs(w1 - w0), I);
    if (s.includes('u')) for (const [P, t] of [[A, -1], [B, 1]]) this.segi(q(P, w0, y0), q(P, w1, y0), q(P, w1, y1), q(P, w0, y1), t * (B[0] - A[0]), 0, t * (B[1] - A[1]), j, 0, w1 - w0, y0, y1, I);
  }
}
/** potong garis sepanjang L menjadi bagian bernilai sama: [[t0, t1, nilai], ...] */
function potong(L, st, f) { const n = Math.max(1, Math.ceil(L / st)), o = []; let a = f(.5 / n), t0 = 0; for (let i = 1; i < n; i++) { const b = f((i + .5) / n); if (b === a) continue; let l = (i - .5) / n, r = (i + .5) / n; for (let k = 0; k < 6; k++) { const m = (l + r) / 2; if (f(m) === a) l = m; else r = m; } const t = (l + r) / 2; o.push([t0, t, a]); t0 = t; a = b; } o.push([t0, 1, a]); return o; }
const di = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], acak = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };
/** vektor geser ke samping di tiap titik garis (sama dengan Rib.strip di worker.js) */
function samping(P) { const n = P.length; return P.map((c, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let m = 1; if (i && i < n - 1) { const ex = c[0] - a[0], ez = c[1] - a[1], q = Math.hypot(ex, ez) || 1; m = 1 / Math.max(.5, Math.abs((ex * dx + ez * dz) / q)); } return [-dz * m, dx * m]; }); }

/**
 * bid: bidang air dan dermaga { t, V titik, I segitiga }; jalan: { P garis, h setengah lebar dengan trotoar, w setengah lebar aspal, c kelas (-1 rel), k berkanstin, asing } di permukaan tanah;
 * o: { ts, zebra [[x, z, arah, setengah lebar]], sudut persimpangan yang dibulatkan { C sudut, O pusat, r, L titik lengkung, k kelas berkanstin }, ged denah gedung, H rumah, sd benih }
 */
export function tepian(bid, jalan, { ts, zebra = [], sudut = [], ged = [], H = null, sd = 0 }) {
  const s = ts / N, G = new Bidang(), Kt = new Kisi(s), Kr = new Kisi(s), Ke = new Kisi(s), Kj = new Kisi(s), tri = [], tp = [], E = [], J = [], R = [], Rn = [], pol = [], wp = [], wi = [];
  for (const { t, V, I } of bid) { const q = { t, V, I, A: 0, no: pol.length, j: t === 1 ? 1 : 0 }; for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [V[I[k]], V[I[k + 1]], V[I[k + 2]]], cr = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); q.A += cr / 2; if (Math.abs(cr) < 1e-5) continue; Kt.taruh(tp.length, Math.min(a[0], b[0], c[0]), Math.min(a[1], b[1], c[1]), Math.max(a[0], b[0], c[0]), Math.max(a[1], b[1], c[1])); tri.push(a[0], a[1], b[0], b[1], c[0], c[1]); tp.push(q.no); } pol.push(q); }
  jalan.forEach((r, id) => { for (let k = 1; k < r.P.length; k++) { const a = r.P[k - 1], b = r.P[k], h = Math.max(r.h, r.w); Kr.taruh(Rn.length, Math.min(a[0], b[0]) - h - .5, Math.min(a[1], b[1]) - h - .5, Math.max(a[0], b[0]) + h + .5, Math.max(a[1], b[1]) + h + .5); R.push(a[0], a[1], b[0], b[1], r.h, r.w); Rn.push(id); } });
  /** 1 air (selain bidang ke-kec), 2 dermaga */
  const isi = (x, z, kec = -1) => { let o = 0; for (const i of Kt.di(x, z)) { const p = tp[i]; if (p !== kec && dalam(tri, i * 6, x, z)) { if (pol[p].t !== 1) return 2; o = 1; } } return o; };
  const diJalan = (x, z, k, kec, m) => { for (const i of Kr.di(x, z)) if (Rn[i] !== kec && jarak(R, i * 6, x, z) < R[i * 6 + k] + m) return true; return false; }, basah = (x, z) => Kt.di(x, z).length > 0;

  // ---- garis tepi air dan dermaga ----
  const pinggir = (a, b) => [0, 1].some((k) => a[k] < .3 && b[k] < .3 || a[k] > ts - .3 && b[k] > ts - .3);
  for (const q of pol) {
    const { V, I } = q, ada = new Set(), nx = new Map(), sg = q.A > 0 ? 1 : -1; for (let k = 0; k < I.length; k += 3) for (let e = 0; e < 3; e++) ada.add(I[k + e] * 65536 + I[k + (e + 1) % 3]); for (const k of ada) { const a = Math.floor(k / 65536), b = k % 65536; if (!ada.has(b * 65536 + a)) nx.set(a, b); }
    q.L = []; q.K = 0; let tepi = 0, gabung = 0; while (nx.size) { const a0 = nx.keys().next().value, P = []; let a = a0; while (nx.has(a)) { const b = nx.get(a), p = V[a]; nx.delete(a); if (!P.length || Math.hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) > .05) P.push(p); a = b; } if (P.length > 2) q.L.push({ P, S: [] }); }
    for (const l of q.L) { const { P } = l, n = P.length; l.m = P.map((a, k) => { const b = P[(k + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; q.K += L; return [-dz / L * sg, dx / L * sg, L]; });
      P.forEach((a, k) => { const b = P[(k + 1) % n], m = l.m[k]; if (pinggir(a, b)) { l.S.push([[0, 1, 3]]); tepi++; return; } l.S.push(potong(m[2], 3, (t) => { const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, o = isi(x - m[0] * .5, z - m[1] * .5, q.no); if (o === (q.t === 1 ? 1 : 2)) { gabung++; return 2; } return q.t === 1 && diJalan(x, z, 4, -1, .15) ? 1 : 0; })); }); }
    const A = Math.abs(q.A); if (q.t === 1 && !tepi && !gabung && A < 5200 && A / (q.K * q.K) > .022) q.j = A < 1700 && V.length <= 14 ? 3 : 2;
  }
  for (const q of pol) {
    const { V, I } = q, air = q.t === 1, [ma, ds] = AIR[q.j], be = Math.floor(acak(q.no * 3.1 + sd) * 60) * 32, kn = q.j === 1, o = wp.length / 3;
    if (air) { for (const p of V) wp.push(p[0], ma, p[1]); for (let k = 0; k < I.length; k += 3) if (q.A > 0) wi.push(o + I[k], o + I[k + 2], o + I[k + 1]); else wi.push(o + I[k], o + I[k + 1], o + I[k + 2]); }
    else { const g = V.map((p) => G.titik(p[0], -.02, p[1], 0, 1, 0, p[0], p[1], JB.DERMAGA + be)); for (let k = 0; k < I.length; k += 3) if (q.A > 0) G.i.push(g[I[k]], g[I[k + 2]], g[I[k + 1]]); else G.i.push(g[I[k]], g[I[k + 1]], g[I[k + 2]]); }
    const semua = kn ? q.L.flatMap(({ P }) => P.map((a, k) => [a, P[(k + 1) % P.length]])) : null;
    for (const { P, S, m } of q.L) {
      const n = P.length, of = m.map(([x, z, L], k) => { if (!kn) return .03; const a = di(P[k], P[(k + 1) % n], .5), ox = a[0] + x * .1, oz = a[1] + z * .1; let w = 30; for (const [c, d] of semua) { const ex = d[0] - c[0], ez = d[1] - c[1], dt = x * ez - z * ex; if (Math.abs(dt) < 1e-6) continue; const px = c[0] - ox, pz = c[1] - oz, t = (px * ez - pz * ex) / dt, u = (px * z - pz * x) / dt; if (t > 0 && t < w && u >= 0 && u <= 1) w = t; } return Math.max(.06, Math.min(1.5, (w - 5) * .12, L * .8)); });
      const M = P.map((_, k) => { const a = m[(k + n - 1) % n], b = m[k], d = 1 + a[0] * b[0] + a[1] * b[1]; if (d < .25) return [b[0], b[1]]; const x = (a[0] + b[0]) / d, z = (a[1] + b[1]) / d, l = Math.hypot(x, z), g = l > 2.2 ? 2.2 / l : 1; return [x * g, z * g]; });
      const B = P.map((p, k) => { const o = Math.min(of[(k + n - 1) % n], of[k]); return [p[0] + M[k][0] * o, p[1] + M[k][1] * o, o]; }), tb = kn ? .30 : .10, lb = kn ? .34 : .46, luar = P.map((p, k) => [p[0] - M[k][0] * lb, p[1] - M[k][1] * lb]); let u = 0;
      for (let k = 0; k < n; k++) {
        const a = P[k], b = P[(k + 1) % n], c = B[k], d = B[(k + 1) % n], e = luar[k], f = luar[(k + 1) % n], [mx, mz, L] = m[k], Q = S[k];
        Q.forEach(([t0, t1, v], i) => {
          if (v > 1) return; const p0 = di(a, b, t0), p1 = di(a, b, t1), u0 = u + L * t0, u1 = u + L * t1;
          if (!air) { G.segi([p0[0], -.02, p0[1]], [p1[0], -.02, p1[1]], [p1[0], -2.7, p1[1]], [p0[0], -2.7, p0[1]], -mx, 0, -mz, JB.BETON + be, u0, u1, 0, -2.7); return; }
          const q0 = di(c, d, t0), q1 = di(c, d, t1); G.segi([p0[0], 0, p0[1]], [p1[0], 0, p1[1]], [q1[0], ds, q1[1]], [q0[0], ds, q0[1]], mx, .2, mz, (kn ? JB.DINDING : JB.KERAMIK) + be, u0, u1, 0, ds);
          Ke.taruh(E.length / 5, Math.min(p0[0], p1[0]) - 1.6, Math.min(p0[1], p1[1]) - 1.6, Math.max(p0[0], p1[0]) + 1.6, Math.max(p0[1], p1[1]) + 1.6); E.push(p0[0], p0[1], p1[0], p1[1], (c[2] + d[2]) / 2); if (v) return;
          const r0 = di(e, f, t0), r1 = di(e, f, t1), Y = (p, y) => [p[0], y, p[1]], jb = JB.BIBIR + be; G.segi(Y(p0, 0), Y(p1, 0), Y(p1, tb), Y(p0, tb), mx, 0, mz, jb, u0, u1, 0, tb); G.segi(Y(p0, tb), Y(p1, tb), Y(r1, tb), Y(r0, tb), 0, 1, 0, jb, u0, u1, tb, tb + lb); G.segi(Y(r0, 0), Y(r1, 0), Y(r1, tb), Y(r0, tb), -mx, 0, -mz, jb, u0, u1, 0, tb);
          const dx = b[0] - a[0], dz = b[1] - a[1], lalu = i ? 1 : S[(k + n - 1) % n].at(-1)[2], lanjut = i < Q.length - 1 ? 1 : S[(k + 1) % n][0][2]; if (lalu) G.segi(Y(p0, 0), Y(r0, 0), Y(r0, tb), Y(p0, tb), -dx, 0, -dz, jb, 0, lb, 0, tb); if (lanjut) G.segi(Y(p1, 0), Y(r1, 0), Y(r1, tb), Y(p1, tb), dx, 0, dz, jb, 0, lb, 0, tb);
        }); u += L;
      }
    }
  }

  // ---- jembatan datar: gelagar, lantai, dan pagar di bagian jalan yang melintasi air ----
  const Ada = pol.length > 0; if (Ada) jalan.forEach((r, id) => {
    const { P, h, c } = r, M = samping(P), sisi = [1, -1].map((g) => P.map((p, k) => [p[0] + M[k][0] * h * g, p[1] + M[k][1] * h * g])), be = Math.floor(acak(id * 1.7 + sd) * 60) * 32; let u = 0;
    for (let k = 1; k < P.length; k++) {
      const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const dekat = Math.ceil(L / 25); let kena = 0; for (let i = 0; i <= dekat && !kena; i++) { const p = di(a, b, i / dekat); if (basah(p[0], p[1]) || basah(p[0] + h, p[1] + h) || basah(p[0] - h, p[1] - h) || basah(p[0] + h, p[1] - h) || basah(p[0] - h, p[1] + h)) kena = 1; } if (!kena) { u += L; continue; }
      Kj.taruh(J.length / 5, Math.min(a[0], b[0]) - h, Math.min(a[1], b[1]) - h, Math.max(a[0], b[0]) + h, Math.max(a[1], b[1]) + h); J.push(a[0], a[1], b[0], b[1], h);
      const [s1, s2] = sisi.map((q) => [q[k - 1], q[k]]), ttk = (t) => [di(a, b, t), di(s1[0], s1[1], t), di(s2[0], s2[1], t)];
      for (const [t0, t1, v] of potong(L, 2, (t) => ttk(t).some((p) => isi(p[0], p[1]) === 1) ? 1 : 0)) if (v) { const [, p, q] = ttk(Math.max(0, t0 - .4 / L)), [, p2, q2] = ttk(Math.min(1, t1 + .4 / L)); G.segi([p[0], -.05, p[1]], [p2[0], -.05, p2[1]], [q2[0], -.05, q2[1]], [q[0], -.05, q[1]], 0, 1, 0, JB.BETON + be, 0, 1, 0, 1); }
      [s1, s2].forEach(([p, q], g) => {
        const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < .1) return; const n = g ? [dz / l, -dx / l] : [-dz / l, dx / l]; // arah luar
        for (const [t0, t1, v] of potong(l, 2, (t) => { const o = di(p, q, t); return isi(o[0] - n[0] * .12, o[1] - n[1] * .12) === 1 && !diJalan(o[0], o[1], 4, id, -.25) ? 1 : 0; })) {
          if (!v || (t1 - t0) * l < .3) continue; const A = di(p, q, t0), B = di(p, q, t1), u0 = u + t0 * l, u1 = u + t1 * l, pj = u1 - u0; G.balok(A, B, n, -.3, 0, -.8, 0, JB.BETON + be, u0, u1, 'lu'); if (c < 0) continue;
          const tb = c <= 6 ? .5 : 0; if (tb) G.balok(A, B, n, -.2, 0, 0, tb, JB.CAT + be, u0, u1, 'ldau'); const jp = JB.PAGAR + be; for (const y of tb ? [.86] : [.45, .92]) G.balok(A, B, n, -.125, -.07, y, y + .055, jp, u0, u1, 'lda');
          const nt = Math.max(1, Math.round(pj / 2)); for (let i = 0; i <= nt; i++) { const t = Math.max(.04 / pj, Math.min(1 - .04 / pj, i / nt)), z = di(A, B, t), e = .025 / pj; G.balok(di(A, B, t - e), di(A, B, t + e), n, -.122, -.073, tb, tb ? .86 : .92, jp, 0, .05, 'ldu'); }
        }
      }); u += L;
    }
  });

  // ---- pondasi bangunan yang menjorok ke atas air ----
  const pondasi = (P, be) => { const n = P.length; let ar = 0; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n]; ar += a[0] * b[1] - b[0] * a[1]; } const g = ar > 0 ? 1 : -1; for (let k = 0; k < n; k++) { const a = P[k], b = P[(k + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .1 || !basah(a[0], a[1]) && !basah(b[0], b[1]) && L < 60) continue; for (const [t0, t1, v] of potong(L, 2.5, (t) => { const p = di(a, b, t); return isi(p[0], p[1]) === 1 ? 1 : 0; })) if (v) { const p = di(a, b, t0), q = di(a, b, t1); G.segi([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], -1.9, q[1]], [p[0], -1.9, p[1]], dz * g, 0, -dx * g, JB.BETON + be, L * t0, L * t1, 0, -1.9); } } };
  if (Ada) { ged.forEach((q, i) => { if (q.h > 0 && q.b < 1 && q.p.some((p) => basah(p[0], p[1]))) pondasi(q.p, i % 60 * 32); }); if (H) for (let i = 0; i < H.n; i++) { const x = H.A[i * 4], z = H.A[i * 4 + 1]; if (!basah(x, z)) continue; const w = H.A[i * 4 + 2] / 2, d = H.A[i * 4 + 3] / 2, a = H.B[i * 4], c = Math.cos(a), n = Math.sin(a); pondasi([[-w, -d], [w, -d], [w, d], [-w, d]].map(([X, Z]) => [x + X * c + Z * n, z - X * n + Z * c]), i % 60 * 32); } }

  // ---- batu tepi jalan ----
  const Kz = new Kisi(s), Ik = []; zebra.forEach(([x, z, , w], i) => Kz.taruh(i, x - w - 3, z - w - 3, x + w + 3, z + w + 3)); const diZebra = (x, z) => { for (const i of Kz.di(x, z)) { const [a, b, r, w] = zebra[i], n = Math.sin(r), c = Math.cos(r), X = x - a, Z = z - b; if (Math.abs(X * n + Z * c) < 2.1 && Math.abs(X * c - Z * n) < w + 1.4) return true; } return false; };
  const Ks = new Kisi(s); sudut.forEach((q, i) => Ks.taruh(i, Math.min(q.C[0], q.O[0]) - q.r, Math.min(q.C[1], q.O[1]) - q.r, Math.max(q.C[0], q.O[0]) + q.r, Math.max(q.C[1], q.O[1]) + q.r));
  /** di dalam aspal sudut yang membulat? */
  const diSudut = (x, z) => { for (const i of Ks.di(x, z)) { const { C, O, r, L } = sudut[i]; if (Math.hypot(x - O[0], z - O[1]) > r - .03 && dalam([C[0], C[1], ...L[0], ...L.at(-1)], 0, x + (O[0] - x) * .004, z + (O[1] - z) * .004)) return true; } return false; };
  const penampang = (p, o, u, be) => { const x = o[0], z = o[1], t = .16, a = G.titik(p[0], 0, p[1], -x, 0, -z, u, 0, be); G.titik(p[0] + x * .03, t, p[1] + z * .03, -x * .9, .43, -z * .9, u, t, be); G.titik(p[0] + x * .03, t, p[1] + z * .03, 0, 1, 0, u, t, be); G.titik(p[0] + x * .2, t, p[1] + z * .2, 0, 1, 0, u, t + .17, be); G.titik(p[0] + x * .2, t, p[1] + z * .2, x, 0, z, u, t, be); G.titik(p[0] + x * .2, 0, p[1] + z * .2, x, 0, z, u, 0, be); return a; };
  const tutup = (p, o, fx, fz, u, be) => { const q = (w, y) => [p[0] + o[0] * w, y, p[1] + o[1] * w]; G.segi(q(0, 0), q(.2, 0), q(.2, .16), q(.03, .16), fx, 0, fz, be, u, u + .2, 0, .16, Ik); };
  /** satu deret kanstin: titik Q di tepi aspal, O arah ke trotoar, u jarak awal (irama catnya) */
  const deret = (Q, O, be, u) => { const n = Q.length; let L = 0; for (let k = 1; k < n; k++) L += Math.hypot(Q[k][0] - Q[k - 1][0], Q[k][1] - Q[k - 1][1]); if (n < 2 || L < .35) return; let a = penampang(Q[0], O[0], u, be); tutup(Q[0], O[0], Q[0][0] - Q[1][0], Q[0][1] - Q[1][1], u, be); for (let k = 1; k < n; k++) { const dx = Q[k][0] - Q[k - 1][0], dz = Q[k][1] - Q[k - 1][1]; u += Math.hypot(dx, dz); const c = penampang(Q[k], O[k], u, be), kiri = dx * O[k][1] - dz * O[k][0] > 0; for (const [i, j] of [[0, 1], [2, 3], [4, 5]]) if (kiri) Ik.push(a + i, c + j, c + i, a + i, a + j, c + j); else Ik.push(a + i, c + i, c + j, a + i, c + j, a + j); a = c; } tutup(Q[n - 1], O[n - 1], Q[n - 1][0] - Q[n - 2][0], Q[n - 1][1] - Q[n - 2][1], u, be); };
  jalan.forEach((r, id) => {
    if (!r.k) return; const { P, w } = r, M = samping(P), be = (r.c <= 3 ? 32 : 0) + JB.KANSTIN;
    for (const g of [1, -1]) {
      let u = 0, A = [], B = [], ua = 0; const Q = P.map((p, k) => [p[0] + M[k][0] * w * g, p[1] + M[k][1] * w * g]), putus = () => { deret(A, B, be, ua); A = []; B = []; };
      for (let k = 1; k < Q.length; k++) {
        const a = Q[k - 1], b = Q[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const na = [M[k - 1][0] * g, M[k - 1][1] * g], nb = [M[k][0] * g, M[k][1] * g];
        for (const [t0, t1, v] of potong(L, 3, (t) => { const p = di(a, b, t); return p[0] < 0 || p[1] < 0 || p[0] > ts || p[1] > ts || diJalan(p[0], p[1], 5, id, .06) || diZebra(p[0], p[1]) || diSudut(p[0], p[1]) ? 0 : 1; })) { if (!v || t0 > 0) putus(); if (!v) continue; if (!A.length) { ua = u + L * t0; A.push(di(a, b, t0)); B.push(di(na, nb, t0)); } A.push(di(a, b, t1)); B.push(di(na, nb, t1)); } u += L;
      } putus();
    }
  });
  for (const q of sudut) { if (q.k < 0) continue; const be = (q.k <= 3 ? 32 : 0) + JB.KANSTIN; let A = [], B = []; const putus = () => { deret(A, B, be, 0); A = []; B = []; }; q.L.forEach((p, k) => { const m = k ? di(q.L[k - 1], p, .5) : null, o = [(q.O[0] - p[0]) / q.r, (q.O[1] - p[1]) / q.r]; if (m && (diJalan(m[0], m[1], 5, -1, -.05) || diZebra(m[0], m[1]) || m[0] < 0 || m[1] < 0 || m[0] > ts || m[1] > ts)) putus(); A.push(p); B.push(o); }); putus(); }
  const W = { s }; if (Ada) { [W.tb, W.tl] = Kt.rapat(); [W.jb, W.jl] = Kj.rapat(); [W.eb, W.el] = Ke.rapat(); W.t = new Float32Array(tri); W.tk = new Uint8Array(tp.map((i) => pol[i].t === 1 ? pol[i].j : 0)); W.e = new Float32Array(E); W.j = new Float32Array(J); }
  /** kelompokkan segitiga per sel 500 m beserta bola pembungkusnya, supaya yang jauh tidak digambar */
  const bagi = (I) => { const p = G.p, L = Array.from({ length: 16 }, () => []), cs = new Uint32Array(17), i = new Uint32Array(I.length), b = new Float32Array(48), sel = (v) => Math.max(0, Math.min(3, Math.floor(v / ts * 4))); for (let k = 0; k < I.length; k += 3) L[sel(p[I[k] * 3]) + 4 * sel(p[I[k] * 3 + 2])].push(I[k], I[k + 1], I[k + 2]); let o = 0; L.forEach((l, c) => { cs[c] = o; i.set(l, o); o += l.length; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const v of l) { const x = p[v * 3], z = p[v * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } b.set([(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 3], c * 3); }); cs[16] = o; return { i, cs, b }; };
  let air = null; if (Ada && wi.length) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let k = 0; k < wp.length; k += 3) { x0 = Math.min(x0, wp[k]); x1 = Math.max(x1, wp[k]); z0 = Math.min(z0, wp[k + 2]); z1 = Math.max(z1, wp[k + 2]); } air = { p: new Float32Array(wp), i: new Uint32Array(wi), b: new Float32Array([(x0 + x1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0) / 2 + 3]) }; }
  const t = bagi(G.i), k = bagi(Ik); return { W: Ada ? W : null, air, B: { p: new Float32Array(G.p), n: new Int8Array(G.n), u: new Float32Array(G.u), t, k } };
}
