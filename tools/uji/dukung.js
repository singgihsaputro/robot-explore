// Uji lembar Dukung pengembang: tombol di layar awal dan menu, gambar QRIS termuat, tombol papan ketik tidak bocor ke gim.
module.exports = async ({ p, step, open, shot }) => {
  const E = process.env, ok = (n, v, x = '') => console.log(v ? 'ok' : 'GAGAL', n, x), ev = (f, a) => p.evaluate(f, a), buka = () => ev(() => document.querySelector('#dukung').open); 
  // gambar pengganti, supaya seluruh lembarnya teruji walau QRIS di ui.js masih kosong
  await p.route('**/src/ui.js', async (r) => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: E.ASLI ? t : t.replace(/QRIS = '[^']*'/, "QRIS = 'assets/og.jpg'") }); }); await open('q=rendah&jam=16.5&at=20,200,0'); await step(4, 1 / 30, 1);
  if (!await ev(() => document.body.classList.contains('qris'))) { ok('tanpa QRIS semua tombolnya tersembunyi', !(await p.isVisible('#tduk')) && !(await p.isVisible('#rail [data-do=dukung]'))); return; }
  ok('tombol di layar awal', await p.isVisible('#tduk')); await p.click('#tduk', { timeout: 15000 }); ok('lembar terbuka dari layar awal', await buka()); await p.waitForFunction(() => { const g = document.querySelector('#dukung img'); return g.complete && g.naturalWidth > 0; }, null, { timeout: 20000 }).catch(() => { }); const g = await ev(() => { const g = document.querySelector('#dukung img'), r = g.getBoundingClientRect(); return [g.naturalWidth, r.width, r.left >= 0 && r.right <= innerWidth + 1, document.querySelector('#dukung').scrollWidth <= document.querySelector('#dukung').clientWidth + 1]; }); ok('gambar QRIS termuat dan muat di layar', g[0] > 300 && g[1] > 150 && g[2] && g[3], g.join()); if (E.N) { await p.waitForTimeout(400); await shot(E.N + '-awal'); }
  await p.click('#dkide'); await p.fill('#dkpesan', 'Tambahkan jalur kereta.');
  let percobaan = 0;
  await p.route('**/api/masukan', async (r) => {
    const data = r.request().postDataJSON();
    ok('jenis dan pesan sesuai', data.jenis === 'fitur' && data.pesan === 'Tambahkan jalur kereta.');
    await r.fulfill(++percobaan === 1 ? { status: 429, json: { e: 'Tunggu sebentar.' } } : { status: 201, json: { ok: 1 } });
  });
  await p.click('#dkform button'); await p.waitForSelector('#dkgalat');
  ok('draf tetap ada saat gagal', !!(await p.inputValue('#dkpesan')));
  await p.click('#dkform button'); await p.waitForSelector('#dkok');
  ok('QRIS setelah terkirim', await p.isVisible('#dkbayar img') && !(await p.inputValue('#dkpesan')));
  await p.keyboard.press('Escape'); await p.waitForTimeout(80); ok('Esc menutup lembar, gim belum mulai', !(await buka()) && await ev(() => RJ.state === 'load'));
  await ev(() => { RJ.nolock = 1; RJ.act('play'); }); await step(4, 1 / 30, 0); await ev(() => RJ.act('pause')); await step(2, 1 / 30, 1); await ev(() => { const R = document.querySelector('#rail'); R.scrollLeft = R.scrollTop = 0; }); const L = await ev(() => { const r = document.querySelector('#rail [data-do=dukung]').getBoundingClientRect(); return [r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, Math.round(r.left), Math.round(r.top)]; }); ok('tombol Dukung terlihat di pojok menu', L[0], L.slice(1).join()); if (E.N) { await p.waitForTimeout(400); await shot(E.N + '-menu'); }
  await p.click('#rail [data-do=dukung]', { timeout: 15000 }); ok('lembar terbuka dari menu', await buka()); await p.keyboard.press('g'); await p.keyboard.press('2'); await step(2, 1 / 30, 0); ok('huruf tidak bocor ke gim', await ev(() => RJ.state === 'pause' && RJ.P.type !== 'gatot')); await p.click('#dukung .x', { timeout: 15000 }); ok('tombol tutup', !(await buka()) && await ev(() => RJ.state === 'pause'));
  await ev(() => RJ.act('back')); await step(2, 1 / 30, 0); await ev(() => RJ.act('dukung')); ok('dibuka saat main: gim dijeda dulu', await ev(() => RJ.state === 'pause') && await buka()); await p.mouse.click(6, 6); await p.waitForTimeout(60); ok('klik di luar menutup', !(await buka()));
};
