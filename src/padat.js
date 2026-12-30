// Benda padat: sel tabrakan yang disusun dari panel yang terlihat (kanopi, podium, tiang, badan robot parkir), jalan layang, dan pilar.
import * as THREE from 'three';

const V3 = THREE.Vector3, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
/** nomor lapis: tiap 0,5 m sampai 32 m (peron LRT setinggi 27 m), lalu tiap 4 m. Tiga bilangan 32 bit: a, b, c */
const lap = (y) => y < 32 ? Math.max(0, y * 2 | 0) : 64 + Math.min(31, (y - 32) / 4 | 0), topeng = [0, 0, 0], tutupi = (l0, l1) => { topeng[0] = topeng[1] = topeng[2] = 0; for (let l = l0; l <= l1; l++) topeng[l >> 5] |= 1 << (l & 31); return topeng; };
const dalam = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

/** peta sel: tiap sel menyimpan lapis tinggi yang terisi dan permukaan datar yang bisa dipijak */
export class Sel {
  constructor(cs = .5) { this.cs = cs; this.m = new Map(); this.R = 0; }
  titik(x, y, z, datar) {
    const c = this.cs, i = Math.floor(x / c), j = Math.floor(z / c), k = (i + 2048) * 4096 + j + 2048; let s = this.m.get(k); if (!s) { this.m.set(k, s = { a: 0, b: 0, c: 0, t: null, x: (i + .5) * c, z: (j + .5) * c }); const R = Math.hypot(s.x, s.z) + c; if (R > this.R) this.R = R; }
    const l = lap(y); if (l < 32) s.a |= 1 << l; else if (l < 64) s.b |= 1 << (l - 32); else s.c |= 1 << (l - 64); if (datar) { if (!s.t) s.t = [y]; else if (s.t.length < 6 && !s.t.some((q) => Math.abs(q - y) < .2)) s.t.push(y); }
  }
  /** isi sel di sepanjang segitiga; f(x,z) benar kalau titik itu dilewati saja */
  segitiga(ax, ay, az, bx, by, bz, cx, cy, cz, f, y1 = 1e9) {
    const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nz); if (nl < 1e-6) return 0;
    // dua sisi terpendek jadi sumbu cuplikan, supaya dinding panjang tidak dicuplik berlebihan
    const lu = ux * ux + uy * uy + uz * uz, lw = wx * wx + wy * wy + wz * wz, lv = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2; if (lu > lv && lu >= lw) return this.segitiga(cx, cy, cz, ax, ay, az, bx, by, bz, f, y1, 1); if (lw > lv && lw > lu) return this.segitiga(bx, by, bz, cx, cy, cz, ax, ay, az, f, y1, 1);
    const st = this.cs * .8, n = Math.min(260, Math.ceil(Math.sqrt(lu) / st)), m = Math.min(260, Math.ceil(Math.sqrt(lw) / st)), datar = Math.abs(ny) / nl > .75; let k = 0;
    for (let i = 0; i <= n; i++) { const u = i / n, e = Math.ceil(m * (1 - u)); for (let j = 0; j <= e; j++) { const w = Math.min(1 - u, j / m), y = ay + uy * u + wy * w; if (y < .3 || y > y1) continue; const x = ax + ux * u + wx * w, z = az + uz * u + wz * w; if (f && f(x, z)) continue; this.titik(x, y, z, datar); k++; } } return k;
  }
  /** dorong lingkaran keluar dari sel yang terisi antara y0 dan y1 */
  dorong(x, z, r, y0, y1) {
    const c = this.cs, h = c / 2, l0 = lap(Math.round(y0 * 2) / 2 + .01), l1 = lap(y1); if (l1 < l0) return null; const [a, b, d3] = tutupi(l0, l1);
    let sx = 0, sz = 0, dm = 1e9; const i0 = Math.floor((x - r) / c), i1 = Math.floor((x + r) / c), j0 = Math.floor((z - r) / c), j1 = Math.floor((z + r) / c);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const s = this.m.get((i + 2048) * 4096 + j + 2048); if (!s || !(s.a & a) && !(s.b & b) && !(s.c & d3)) continue; const dx = x - s.x, dz = z - s.z, qx = Math.max(0, Math.abs(dx) - h), qz = Math.max(0, Math.abs(dz) - h), d = Math.hypot(qx, qz); if (d >= r) continue; const l = Math.hypot(dx, dz) || 1, w = (r - d) ** 2; sx += dx / l * w; sz += dz / l * w; if (d < dm) dm = d; }
    if (dm > 1e8) return null; const l = Math.hypot(sx, sz); if (l < 1e-6) return { nx: 0, nz: 0, d: 0 }; return { nx: sx / l, nz: sz / l, d: r - dm };
  }
  /** benar kalau garis dari titik awal ke akhir memotong sel yang terisi antara y0 dan y1 */
  potong(x0, z0, x1, z1, y0, y1) { const l0 = lap(Math.round(y0 * 2) / 2 + .01), l1 = lap(y1), n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (this.cs * .45)), c = this.cs, [a, b, d3] = tutupi(l0, l1); for (let i = 1; i <= n; i++) { const s = this.m.get((Math.floor((x0 + (x1 - x0) * i / n) / c) + 2048) * 4096 + Math.floor((z0 + (z1 - z0) * i / n) / c) + 2048); if (s && (s.a & a || s.b & b || s.c & d3)) return true; } return false; }
  isi(x, y, z) { const c = this.cs, s = this.m.get((Math.floor(x / c) + 2048) * 4096 + Math.floor(z / c) + 2048); if (!s) return false; const l = lap(y); return !!(l < 32 ? s.a & (1 << l) : l < 64 ? s.b & (1 << (l - 32)) : s.c & (1 << (l - 64))); }
  lantai(x, z, y) { const c = this.cs, s = this.m.get((Math.floor(x / c) + 2048) * 4096 + Math.floor(z / c) + 2048); let h = -1e9; if (s?.t) for (const q of s.t) if (q <= y && q > h) h = q; return h; }
}

/** menara yang bentuknya jauh berbeda dari denah: tabrakannya memakai sel sepenuhnya. Stasiun kereta juga, supaya peronnya bisa dipijak */
const PENUH = /^(Stasiun MRT Blok M|Monumen Nasional|Tugu Selamat Datang|Stadion Utama GBK|Panggung konser|Panggung tengah|Gapura konser|Lapak [a-z ]+|Antrean gerbang [a-z ]+|Terminal Blok M|Alun-alun PIK|Pantai pasir putih PIK|Taman Literasi|Patung Dirgantara|Pagoda PIK|Gerbang pecinan PIK|Halte Bundaran HI|Kafe pantai PIK|Pintu MRT Bundaran HI|Jalur layang MRT|Mercusuar Pulau Sebira)$/;

/** sel untuk bagian menara di luar denahnya; disusun saat pertama dibutuhkan dan diperbarui setelah panel lepas */
export function selMenara(t, now, jatah) {
  if (!t.mesh || !t.build || t.atap || t.dead) return null; if (t.sel && t.selM === t.mesh && (!t.selB || now - t.selT < .3)) return t.sel; if (jatah && jatah.n <= 0) return t.selM === t.mesh ? t.sel : null; if (jatah) jatah.n--;
  const g = t.mesh.geometry, P = g.attributes.position.array, I = g.index.array, A = g.attributes.aRel.array, Y = t.undak ? g.attributes.aSty.array : null, X = t.ox, Z = t.oz, penuh = !!t.sem || !!t.stasiun || PENUH.test(t.name || ''), p = t.p, f = penuh ? null : (x, z) => dalam(p, x, z);
  if (t.selM !== t.mesh) { // pilih segitiga yang keluar dari denah, sekali saja per model
    const L = []; for (let i = 0; i < I.length; i += 3) { if (Y && Y[I[i] * 4] === 20) continue; const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.min(P[a + 1], P[b + 1], P[c + 1]) > (t.sem ? 1e4 : penuh ? 135 : 48) || Math.max(P[a + 1], P[b + 1], P[c + 1]) < .3) continue; if (f && f(P[a] - X, P[a + 2] - Z) && f(P[b] - X, P[b + 2] - Z) && f(P[c] - X, P[c + 2] - Z)) continue; L.push(i); } t.selI = L; t.selM = t.mesh; }
  const s = new Sel(t.R > 60 ? 1 : .5); s.penuh = penuh; for (const i of t.selI) { const a = I[i], b = I[i + 1] * 3, c = I[i + 2] * 3; if (A[a * 4] > 0) continue; const q = a * 3; s.segitiga(P[q] - X, P[q + 1], P[q + 2] - Z, P[b] - X, P[b + 1], P[b + 2] - Z, P[c] - X, P[c + 1], P[c + 2] - Z, f); }
  if (Y) { const b = new Sel(1); for (let i = 0; i < I.length; i += 3) { const a = I[i], q = a * 3, e = I[i + 1] * 3, c = I[i + 2] * 3; if (Y[a * 4] === 20 && A[a * 4] > 0 && Math.abs(P[q + 1] - P[e + 1]) + Math.abs(P[q + 1] - P[c + 1]) < .02) b.segitiga(P[q] - X, P[q + 1], P[q + 2] - Z, P[e] - X, P[e + 1], P[e + 2] - Z, P[c] - X, P[c + 1], P[c + 2] - Z); } t.bolong = b.m.size ? b.m : null; } // undakan tribun punya hitungan sendiri; yang disimpan hanya bagian yang sudah runtuh
  t.sel = s; t.selB = 0; t.selT = now; return s;
}

/** sel dari robot yang diparkir, setinggi kepala manusia */
export function selRobot(root, tinggi = 2.4) {
  const s = new Sel(.4), o = root.position, a = new V3(), b = new V3(), c = new V3(), bb = new THREE.Box3(); root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh || !m.geometry?.attributes.position) return; for (let q = m; q && q !== root; q = q.parent) if (!q.visible) return; const g = m.geometry, M = m.matrixWorld; if (!g.boundingBox) g.computeBoundingBox(); bb.copy(g.boundingBox).applyMatrix4(M); if (bb.min.y > o.y + tinggi) return;
    const P = g.attributes.position, I = g.index, n = I ? I.count : P.count; for (let i = 0; i < n; i += 3) { const i0 = I ? I.getX(i) : i, i1 = I ? I.getX(i + 1) : i + 1, i2 = I ? I.getX(i + 2) : i + 2; a.fromBufferAttribute(P, i0).applyMatrix4(M).sub(o); if (a.y > tinggi + 3) continue; b.fromBufferAttribute(P, i1).applyMatrix4(M).sub(o); c.fromBufferAttribute(P, i2).applyMatrix4(M).sub(o); if (Math.min(a.y, b.y, c.y) > tinggi) continue; s.segitiga(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, null, tinggi); } });
  return s;
}

// ---------- jalan layang ----------
const GD = 50, kunci = (a, b) => a * 256 + b;
/** ruas: [ax,ay,az, bx,by,bz, setengah lebar, panel awal, panel akhir]; pilar: [x,z,puncak,sudut,panel awal,panel akhir] */
export function siapkanDek(T) {
  const D = T.r.dk, Q = T.r.pl; T.dg = new Map(); T.qg = new Map(); if (!D) return; const isi = (G, x0, x1, z0, z1, i) => { for (let a = Math.floor(x0 / GD); a <= Math.floor(x1 / GD); a++) for (let b = Math.floor(z0 / GD); b <= Math.floor(z1 / GD); b++) { const k = kunci(a + 8, b + 8); let L = G.get(k); if (!L) G.set(k, L = []); L.push(i); } };
  for (let i = 0; i < D.length; i += 9) { const w = D[i + 6] + 6; isi(T.dg, Math.min(D[i], D[i + 3]) - w, Math.max(D[i], D[i + 3]) + w, Math.min(D[i + 2], D[i + 5]) - w, Math.max(D[i + 2], D[i + 5]) + w, i); } for (let i = 0; i < Q.length; i += 6) isi(T.qg, Q[i] - 8, Q[i] + 8, Q[i + 1] - 8, Q[i + 1] + 8, i);
}
const lepas = (T, p) => { const m = T.pm; return !m || m.geometry.attributes.aRel.array[m.pan[p * 6 + 3] * 4] > 0; };
export const Dek = {
  petak(x, z, f) { const t = this.ts, a = Math.floor(x / t), b = Math.floor(z / t); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { if (i !== a && (i < a ? x - a * t > 60 : a * t + t - x > 60) || j !== b && (j < b ? z - b * t > 60 : b * t + t - z > 60)) continue; const T = this.tiles.get(i + '_' + j); if (T && T.dg) f(T, x - T.x, z - T.z); } },
  /** semua ruas jalan layang di dekat titik: f(T, i, u 0..1, jarak samping, tinggi, mati) */
  dekat(x, z, f, mati) { this.petak(x, z, (T, X, Z) => { const L = T.dg.get(kunci(Math.floor(X / GD) + 8, Math.floor(Z / GD) + 8)); if (!L) return; const D = T.r.dk; for (const i of L) { const dx = D[i + 3] - D[i], dz = D[i + 5] - D[i + 2], l = Math.hypot(dx, dz) || 1, px = X - D[i], pz = Z - D[i + 2], u = (px * dx + pz * dz) / l, s = (pz * dx - px * dz) / l; if (u < -8 || u > l + 8 || Math.abs(s) > D[i + 6] + 8) continue; const dd = lepas(T, D[i + 7]); if (dd !== !!mati) continue; f(T, i, u, s, D[i + 1] + (D[i + 4] - D[i + 1]) * clamp(u / l, 0, 1), l, D[i + 6], dx / l, dz / l); } }); },
  /** permukaan jalan layang tertinggi yang tidak lebih dari y; -1e9 kalau tidak ada */
  dek(x, z, y) { let h = -1e9; this.dekat(x, z, (T, i, u, s, dy, l, w, fx, fz) => { if (dy > y || dy < h || u < -.35 || u > l + .35 || Math.abs(s) > w) return; h = dy; const q = this.dkH ||= {}; q.T = T; q.i = i; q.s = s; q.w = w; q.fx = fx; q.fz = fz; }); return h; },
  /** benar kalau titik ini dulu jalan layang dan ruasnya sudah runtuh */
  dekPutus(x, z, y) { let m = false; this.dekat(x, z, (T, i, u, s, dy, l, w) => { if (Math.abs(dy - y) < 2.5 && u > -.5 && u < l + .5 && Math.abs(s) < w + 1) m = true; }, true); return m && this.dek(x, z, y + 1.5) < y - 2.5; },
  /** dorong badan (lingkaran r, tinggi y0..y1) dari lantai jalan layang; st = tinggi yang bisa dilangkahi */
  dekPush(p, r, y0, y1, st) { const o = []; this.dekat(p.x, p.z, (T, i, u, s, dy, l, w, fx, fz) => { if (dy + .2 < y0 + st || dy < .5 || (dy < 2.6 ? 0 : dy - 1.25) > y1) return; const du = u < 0 ? -u : u > l ? u - l : 0, a = Math.abs(s), ds = a > w ? a - w : 0, d = Math.hypot(du, ds); if (d >= r) return; const g = s < 0 ? -1 : 1; let nu = 0, ns = g, dp; if (d > 1e-4) { nu = (u < 0 ? -du : du) / d; ns = ds * g / d; dp = r - d; } else dp = w - a + r; o.push({ dek: 1, T, i, nx: fx * nu - fz * ns, nz: fz * nu + fx * ns, d: dp, y: dy }); }); return o; },
  /** pagar tepi jalan layang: tahan kendaraan dan orang di atasnya, kecuali ada sambungan ke ruas lain */
  pagar(p, v, r) { const h = this.dek(p.x, p.z, p.y + 1); if (h < .8 || p.y > h + .95 || p.y < h - 1) return 0; const q = this.dkH, m = Math.max(.2, q.w - .3 - r), s = q.s, g = s < 0 ? -1 : 1, fx = q.fx, fz = q.fz; if (Math.abs(s) <= m) return 0; for (const e of [.5, 1.4]) { const a = g * (q.w + e) - s; if (this.dek(p.x - fz * a, p.z + fx * a, h + 1) > h - 1.6) return 0; } const d = Math.abs(s) - m; p.x += fz * g * d; p.z -= fx * g * d; const i = -(v.x * fz * g - v.z * fx * g); if (i > 0) { v.x += fz * g * i * 1.15; v.z -= fx * g * i * 1.15; } return Math.max(i, .01); },
  /** pilar jalan layang */
  pilar(p, r, y0) { const o = []; this.petak(p.x, p.z, (T, X, Z) => { const L = T.qg.get(kunci(Math.floor(X / GD) + 8, Math.floor(Z / GD) + 8)); if (!L) return; const Q = T.r.pl; for (const i of L) { const a = X - Q[i], b = Z - Q[i + 1]; if (a > 7 || a < -7 || b > 7 || b < -7 || y0 > Q[i + 2]) continue; const c = Math.cos(Q[i + 3]), s = Math.sin(Q[i + 3]), u = a * c + b * s, v = -a * s + b * c, qx = Math.max(0, Math.abs(u) - .95), qz = Math.max(0, Math.abs(v) - 1.2), d = Math.hypot(qx, qz); if (d >= r || lepas(T, Q[i + 4])) continue; let nu = qx * Math.sign(u), nv = qz * Math.sign(v), dp = r - d; if (d < 1e-4) { const eu = .95 - Math.abs(u), ev = 1.2 - Math.abs(v); nu = eu < ev ? Math.sign(u || 1) : 0; nv = eu < ev ? 0 : Math.sign(v || 1); dp = Math.min(eu, ev) + r; } else { nu /= d; nv /= d; } o.push({ pilar: 1, T, i, nx: nu * c - nv * s, nz: nu * s + nv * c, d: dp }); } }); return o; },
  /** jatuhkan ruas atau pilar: semua panelnya lepas ke arah D */
  putus(T, p0, p1, D, k, t) { const m = T.pm, A = m.geometry.attributes.aRel, a = A.array, P = m.pan; let lo = 1e9, hi = -1; for (let i = p0; i < p1; i++) { const o = P[i * 6 + 3], c = P[i * 6 + 4]; if (a[o * 4] > 0) continue; const v = 3 + Math.random() * 7 * k, vx = D.x * v + (Math.random() - .5) * 4, vy = 1 + Math.random() * 4 * k, vz = D.z * v + (Math.random() - .5) * 4; for (let q = 0; q < c; q++) { const e = (o + q) * 4; a[e] = t; a[e + 1] = vx; a[e + 2] = vy; a[e + 3] = vz; } lo = Math.min(lo, o); hi = Math.max(hi, o + c); } if (hi < 0) return 0; A.addUpdateRange(lo * 4, (hi - lo) * 4); A.needsUpdate = true; this.save(T).rel = a; return 1; },
};
