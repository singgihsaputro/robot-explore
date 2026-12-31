// Panduan tombol jurus di laptop: semua jurus tampil utuh di berbagai ukuran jendela, tidak keluar layar dan tidak menindih bilah karakter, angka kecepatan, atau peta.
// Pakai: node tools/uji/jalan.js panduan 1100 640
module.exports = async ({ b, alamat, HASIL }) => {
  const cek = (v, n, x) => console.log(v ? 'LULUS' : 'GAGAL', n, x === undefined ? '' : JSON.stringify(x));
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), q = await c.newPage(), galat = []; q.on('pageerror', (e) => galat.push(e.message)); await q.goto(`${alamat}/index.html?manual&q=ringan&jam=15&at=-3,150,3.14`); await q.waitForFunction('window.RJ_OK', null, { timeout: 60000 }); await q.evaluate(() => { RJ.nolock = 1; RJ.act('play'); });
  for (const [w, h] of [[1440, 900], [1280, 720], [1270, 660], [1180, 600], [1100, 560], [1024, 640], [900, 600], [800, 560], [680, 520]]) {
    await q.setViewportSize({ width: w, height: h }); const buruk = [];
    for (const [k, jumlah] of [['macan', 5], ['nika', 5], ['dewa', 5], ['cakrabayu', 6], ['nawasena', 6], ['orang', 5]]) {
      const r = await q.evaluate(async ([k, jumlah]) => {
        if (RJ.P.type !== k) RJ.P.swap(k); for (let i = 0; i < 8; i++) { RJ.manual = 2; RJ.tick(.05); } document.querySelector('#toast').style.display = 'none'; RJ.manual = 1; RJ.tick(.001);
        const K = (e) => { const a = e.getBoundingClientRect(); return { n: e.id || e.className, l: a.left, r: a.right, t: a.top, b: a.bottom }; }, B = [...document.querySelectorAll('#sk button')].filter((e) => e.getBoundingClientRect().width), O = ['#kb', '#stat', '#mini', '#kbn', '#pt', '#nav'].map((s) => document.querySelector(s)).filter((e) => e && e.getBoundingClientRect().width).map(K), X = [];
        if (B.length !== jumlah) X.push(`${B.length} dari ${jumlah} jurus`); for (const e of B) { const a = K(e); if (a.l < 0 || a.r > innerWidth || a.t < 0 || a.b > innerHeight) X.push(a.n + ' keluar layar'); if (!e.children[1].textContent || !e.children[2].getBoundingClientRect().width) X.push(a.n + ' tanpa nama atau tombol'); for (const o of O) if (a.r > o.l + 1 && a.l < o.r - 1 && a.b > o.t + 1 && a.t < o.b - 1) X.push(`${a.n} menindih ${o.n}`); } return X;
      }, [k, jumlah]); if (r.length) buruk.push(k + ': ' + r.slice(0, 4).join(', ')); if (k === 'cakrabayu' || k === 'macan') await q.screenshot({ path: require('path').join(HASIL, `panduan_${w}_${k}.jpg`), type: 'jpeg', quality: 82 });
    }
    cek(!buruk.length, `${w}x${h}: panduan jurus enam karakter lengkap`, buruk.length ? buruk : undefined);
  }
  cek(!galat.length, 'tanpa galat', galat.slice(0, 2)); await c.close();
};
