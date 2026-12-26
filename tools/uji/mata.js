// Mata menyesuaikan terang: tempat teduh dibuka lebih terang daripada pelataran yang tersorot, berubah perlahan, langsung pas sesudah pindah tempat, dan mati di hangar.
module.exports = async ({ p, step, settle, open }) => {
  let n = 0; const cek = (nama, ok, isi = '') => { console.log((ok ? 'LULUS ' : 'GAGAL ') + nama + (isi ? ': ' + isi : '')); if (!ok) n++; };
  await open('q=sedang&jam=12&at=480,-2050,0');
  const baca = () => p.evaluate(() => { const hf = (h) => { const s = h >> 15, e = h >> 10 & 31, m = h & 1023; return e === 31 ? NaN : (s ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + m / 1024) : 2 ** -14 * m / 1024); }, M = RJ.env.mata, A = new Uint16Array(4), m = M.u.uMata.value; RJ.env.r.readRenderTargetPixels(M.b[M.i], 0, 0, 1, 1, A); const [l, r, b, kini] = [...A].map(hf); return { l, r, b, kini, k: m.y > 0 ? 2 ** Math.min(m.w, Math.max(m.z, (m.x - l) * m.y)) : 1, on: m.y > 0 }; });
  const s = (v) => `terang ${v.l.toFixed(2)}, kali ${v.k.toFixed(2)}`;
  await step(2, .05, 1); const h = await baca(); cek('mati di hangar dan layar judul', !h.on && h.k === 1);
  await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); RJ.P.swap('orang'); }); await settle(); await step(20, .05, 0); await step(3, .05, 1); const a = await baca(); cek('pelataran siang hari', a.on && a.k > .74 && a.k < 1.35 && [a.l, a.r, a.b].every(Number.isFinite), s(a));
  // gambar digelapkan mendadak: penyesuaiannya bertahap, tidak melompat
  await p.evaluate(() => { RJ.env.setHour(3, 1); }); await step(1, .05, 1); const b0 = await baca(); await step(4, .1, 1); const b1 = await baca(); await step(5, .5, 1); const b2 = await baca();
  cek('berubah perlahan', Math.abs(b0.l - b0.kini) > .15 && b1.l < b0.l && b2.l < b1.l && Math.abs(b2.l - b2.kini) < .25, [b0, b1, b2].map((v) => v.l.toFixed(2)).join(' lalu ') + `, terukur ${b2.kini.toFixed(2)}`);
  // pindah tempat: langsung pas pada gambar pertama
  await p.evaluate(() => { RJ.env.setHour(12, 1); RJ.P.warp(-2257, 2700, 3.14, 1); }); for (let i = 0; i < 40; i++) { await step(3, .05, 0); if (await p.evaluate(() => RJ.city.siap(-2257, 2700, 150, 1) && !RJ.P.tata)) break; await p.waitForTimeout(80); }
  await step(1, .05, 1); const c = await baca(); cek('langsung pas sesudah teleport', Math.abs(c.l - c.kini) < .02, s(c)); await step(3, .4, 1); const d = await baca(); cek('tempat teduh dibuka lebih terang', d.k > a.k + .1 && d.k <= 2.4, s(d));
  console.log(n ? `${n} gagal` : 'semua lulus');
};
