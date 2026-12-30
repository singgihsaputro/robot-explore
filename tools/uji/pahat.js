// Ganti penampilan Manusia tetap jadi walau pekerja pemahat macet, gagal dimuat, atau sibuk melayani warga.
// Pakai: node tools/uji/jalan.js pahat 480 300
module.exports = async ({ b, alamat }) => {
  const cek = (v, n, x) => console.log(v ? 'LULUS' : 'GAGAL', n, x === undefined ? '' : JSON.stringify(x));
  const coba = async (nama, rute, batas, sibuk) => {
    const c = await b.newContext({ viewport: { width: 480, height: 300 } }), p = await c.newPage(), g = []; p.on('pageerror', (e) => g.push(e.message)); if (rute) await c.route('**/pahat-kerja.js*', rute); await p.goto(`${alamat}/index.html?manual&q=ringan`); await p.waitForFunction('window.RJ_OK', null, { timeout: 60000 });
    const r = await p.evaluate(async (sibuk) => { RJ.nolock = 1; RJ.act('play'); RJ.P.swap('orang'); const maju = async (n) => { for (let i = 0; i < n; i++) { RJ.manual = 2; RJ.tick(.03); await new Promise((r) => setTimeout(r, 25)); } }, m = RJ.P.m, tunggu = async (g0) => { const t = performance.now(); while (m.mesh.geometry === g0 && performance.now() - t < 9000) await maju(1); return m.mesh.geometry === g0 ? 99 : +((performance.now() - t) / 1000).toFixed(1); }; await maju(6); if (sibuk) { const { pahat } = await import('/src/pahat.js'); window.lain = 0; for (let i = 0; i < 24; i++) pahat({ ...m.cfg, sosok: i % 2 ? 'pria' : 'wanita', rambut: 'pendek' }, .84, () => { window.lain++; }); } const L = []; for (const n of ['Aisyah', 'Bima', 'Sari']) { const g0 = m.mesh.geometry; m.useSet(n); L.push(await tunggu(g0)); } return [L, m.mesh.geometry.attributes.position.count, window.lain, document.body.classList.contains('memahat')]; }, sibuk);
    cek(r[0].every((s) => s < batas) && r[1] > 5000 && !r[3] && !g.length, nama, [r, g.slice(0, 1)]); if (sibuk) cek(r[2] < 24, 'pemain didahulukan dari warga', r[2]); await c.close();
  };
  await coba('biasa', null, 2.4); await coba('pekerjanya gagal dimuat', (r) => r.abort(), 2.4); await coba('pekerjanya macet, tidak pernah menjawab', () => { }, 4.5); await coba('antrean penuh', null, 2.4, true);
};
