// Uji pemanasan shader: sesudah semua bahan disiapkan, ledakan, debu, pecahan kaca, peluru, dan hujan tidak lagi menyusun shader baru saat bermain.
module.exports = async ({ p, step, settle, open }) => {
  let bad = 0; const cek = (n, ok, v = '') => { if (!ok) bad++; console.log(ok ? 'LULUS' : 'GAGAL', n, v); }, nilai = (f, a) => p.evaluate(f, a), isi = () => nilai(() => RJ.env.r.info.programs.length), nama = () => nilai(() => { const gl = RJ.env.r.getContext(); return RJ.env.r.info.programs.map((q) => q.cacheKey.length + ':' + q.cacheKey.slice(-110).replace(/\s+/g, ' ') + ' ' + gl.getShaderSource(q.fragmentShader).slice(-170).replace(/\s+/g, ' ')); });
  await open(`q=${process.env.Q || 'sedang'}&jam=13&at=18,-215,3.1`); await nilai(() => { RJ.nolock = 1; RJ.act('play'); RJ.P.swap('macan'); }); await settle(); await step(4, .05, 1); const a = await isi();
  // Mode manual melewati pemanasan layar pembuka. Jalankan dulu supaya
  // siapkan() juga memproses bahan tersembunyi, termasuk zirah Dewa Perang.
  await nilai(async () => {
    const H = RJ.hangat;
    while (!H.buka) { H.tunggu(true); await new Promise(r => setTimeout(r, 10)); }
  });
  const h = await nilai(async () => { const H = RJ.hangat; H.cari(); const n = H.sisa; let t = 0, puncak = 0; while (H.sisa) { const t0 = performance.now(); H.siapkan(1); const d = performance.now() - t0; t += d; puncak = Math.max(puncak, d); await new Promise((r) => setTimeout(r, 0)); } return { n, t: Math.round(t), puncak: Math.round(puncak) }; }), b = await isi();
  cek('bahan tersembunyi disiapkan', b > a, `${a} -> ${b} program, ${h.n} bahan, ${h.t} ms, terlama ${h.puncak} ms`); await step(2, .05, 1); const b2 = await isi(), N = await nama();
  await nilai(() => { const P = RJ.P, q = P.pos, f = RJ.fx, V = q.constructor, v = (x, y, z) => new V(q.x + x, q.y + y, q.z + z); f.dust(q.x, q.y, q.z, 6, 1); f.boom(v(20, 3, -30), 12, 1); f.chunks(q.x, 3, q.z, 8, 8, 1); f.beling(q.x, 5, q.z, 20, 5, .5, 1); f.retakan(q.x, q.y, q.z - 18, 8); f.wave(q.x, q.y, q.z, 14); f.splash(q.x, q.z, 4, 1, .2); f.bentur(v(4, 3, 0), new V(-1, 0, 0), 1, 2); P.hit(v(30, 6, -20), 14, 2, null); P.dy.siap(P, 1); RJ.env.rain = RJ.env.rainT = 1; });
  await step(8, .05, 1); await step(6, .05, 1); const c = await isi(), M = await nama(), baru = M.filter((k) => !N.includes(k)); cek('efek tidak menyusun shader baru', c - b2 <= 1, `${b2} -> ${c}`); if (baru.length) console.log(baru.slice(0, 8).map((k) => k.slice(0, 330)).join('\n'));
  if (bad) { console.log('GAGAL', bad, 'hal'); process.exitCode = 1; } else console.log('semua lulus');
};
