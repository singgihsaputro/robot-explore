// Catatan pemakaian anonim untuk dasbor /analytics: tanpa cookie, tanpa identitas, id acak baru tiap halaman dibuka.
const JEDA = 45, B = { load: 1, ready: 1, pause: 1 };
export function pantau(G) {
  if (navigator.webdriver || /[?&]manual/.test(location.search) || /^(localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname) && !window.RJ_CATAT) return;
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join(''), asal = (() => { const u = new URLSearchParams(location.search).get('utm_source'); if (u && /^[\w-]{2,30}$/.test(u)) return u.toLowerCase() + '.com'; try { return document.referrer ? new URL(document.referrer).hostname : ''; } catch { return ''; } })();
  let q, awal = true, muat = 0, main = 0, tl = performance.now(), tk = performance.now(), bs = null, kd = null, st = {}, ng = 0, siap = 0; const baru = () => { q = { d: 0, k: {}, sim: [], tp: [], wj: {}, rb: [0, 0, 0], fs: 0, fn: 0, e: [], ada: 0 }; }; baru();
  const kirim = (akhir) => {
    if (!awal && !q.ada) return; const o = { s: id, d: Math.round(q.d * 10) / 10, k: Object.entries(q.k).map(([a, n]) => [a, Math.round(n * 10) / 10]), sim: q.sim, tp: q.tp, wj: Object.entries(q.wj), rb: q.rb, e: q.e }; if (awal) { o.b = 1; o.r = asal; } if (muat > 0) { o.t = Math.round(muat); muat = -1; } if (main === 1) { o.m = 1; o.q = G.qn; main = 2; } if (q.fn) o.f = Math.round(q.fs / q.fn);
    awal = false; tk = performance.now(); baru(); const t = JSON.stringify(o); if (akhir && navigator.sendBeacon?.('/api/catat', t)) return; fetch('/api/catat', { method: 'POST', body: t, keepalive: true }).catch(() => { });
  };
  const catat = () => {
    const t = performance.now(), dt = Math.min(5, (t - tl) / 1000); tl = t; if (!muat && document.body.dataset.s === 'ready') { muat = t; q.ada = 1; kirim(); } if (document.hidden || !G.P || !G.bc) return; if (!siap) { siap = 1; st = { ...G.city.stat }; } const P = G.P, s = G.state;
    if (!main && s === 'play') { main = 1; if (!muat) muat = t; q.ada = 1; } if (main && !B[s]) { q.d += dt; q.k[P.type] = (q.k[P.type] || 0) + dt; q.ada = 1; if (s === 'play' && G.ms) { q.fs += Math.min(240, 1000 / G.ms); q.fn++; } }
    if (G.bc.s !== bs) { bs = G.bc.s; if (bs && q.sim.length < 6) { q.sim.push(`${bs.j}:${bs.i}`); q.ada = 1; } } if (P.kend !== kd) { kd = P.kend; if (kd) q.wj[kd] = (q.wj[kd] || 0) + 1; }
    ['rumah', 'gedung', 'menara'].forEach((k, i) => { const n = G.city.stat[k] - (st[k] || 0); if (n > 0) q.rb[i] += n; }); st = { ...G.city.stat }; if (t - tk > JEDA * 1000 || main === 1) kirim();
  };
  const tr = G.travel; G.travel = function (x, z, n, y) { if (n && q.tp.length < 8) { q.tp.push(String(n)); q.ada = 1; } return tr.call(this, x, z, n, y); };
  const salah = (m) => { if (ng++ < 3) { q.e.push(String(m || 'Galat tanpa pesan').slice(0, 140)); q.ada = 1; } }; addEventListener('error', (e) => { if (e.message) salah(e.message); }); addEventListener('unhandledrejection', (e) => salah(e.reason?.message || e.reason));
  document.addEventListener('visibilitychange', () => { if (document.hidden) kirim(1); else tl = performance.now(); }); addEventListener('pagehide', () => kirim(1)); setInterval(catat, 1000); kirim();
}
