// Penjalan uji: menyajikan repo ini lewat server lokal, membuka gim di Chromium, lalu menjalankan satu skrip.
// Pakai: [VAR=nilai ...] node tools/uji/jalan.js <skrip> [lebar] [tinggi] [mob]      contoh: K=orang node tools/uji/jalan.js teleport 480 300
// Skrip mengekspor async ({ p, open, step, settle, shot, HASIL, alamat, dunia }) => {}. ARG="..." menambah tanda untuk Chromium. Baris yang diawali GAGAL atau galat halaman membuat kode keluar 1.
const http = require('http'), fs = require('fs'), pt = require('path');
let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('Playwright belum ada. Jalankan: npm install --no-save playwright && npx playwright install chromium'); process.exit(2); }
const AKAR = pt.resolve(process.env.AKAR || pt.join(__dirname, '../..')), HASIL = pt.resolve(process.env.HASIL || pt.join(__dirname, 'hasil')); fs.mkdirSync(HASIL, { recursive: true });
const JENIS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; if (u === '/api/depan') { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ nama: dunia.ruang?.daftar() || [], main: dunia.main || 0 })); } const f = pt.normalize(AKAR + u); if (!f.startsWith(AKAR + pt.sep)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, e ? {} : { 'content-type': JENIS[pt.extname(f)] || 'application/octet-stream' }); r.end(e ? undefined : d); }); });
const dunia = require('./soket.js').pasang(srv); // dunia bersama tiruan di /api/dunia, memakai aturan server yang asli
let gagal = 0; const tulis = console.log; console.log = (...a) => { if (/^(GAGAL|SALAH|\[pageerror\])/.test(String(a[0]))) gagal++; tulis(...a); };

(async () => {
  await new Promise((k) => srv.listen(0, '127.0.0.1', k)); const alamat = 'http://127.0.0.1:' + srv.address().port, [,, nama, w = '960', h = '540', mob] = process.argv;
  if (!nama) { tulis('Sebutkan nama skrip, misalnya: node tools/uji/jalan.js kapal'); process.exit(2); }
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.env.ARG || '').split(' ').filter(Boolean)] });
  const c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: !!mob, isMobile: !!mob, deviceScaleFactor: 1 }), p = await c.newPage(), sudah = new Set();
  p.on('console', (m) => { const t = m.text().slice(0, 1800); if (!['error', 'warning'].includes(m.type()) || /GPU stall|swiftshader/i.test(t) || sudah.has(t)) return; sudah.add(t); console.log(`[${m.type()}]`, t); });
  p.on('pageerror', (e) => console.log('[pageerror]', String(e.message).slice(0, 300), String(e.stack).slice(0, 900))); p.on('requestfailed', (r) => console.log('[berkas gagal]', r.url().slice(0, 140)));
  /** buka gim dalam mode manual (?manual): waktu hanya maju lewat step(). MUTU=ringan memaksa semua uji memakai tingkat itu */
  const open = async (q = '') => { if (process.env.MUTU) q = /\bq=/.test(q) ? q.replace(/\bq=\w+/, 'q=' + process.env.MUTU) : `q=${process.env.MUTU}&${q}`; await p.goto(`${alamat}/index.html?manual&${q}`); await p.waitForFunction('window.RJ_OK', null, { timeout: 90000 }); };
  /** majukan n frame; hanya frame terakhir yang digambar, atau tidak sama sekali bila gambar = 0 */
  const step = (n, dt = 1 / 30, gambar = 1) => p.evaluate(async ([n, dt, g]) => { for (let i = 0; i < n; i++) { RJ.manual = g && i === n - 1 ? 1 : 2; RJ.tick(dt); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 0)); } }, [n, dt, gambar]);
  /** tunggu semua petak kota di sekitar pemain selesai dimuat */
  const settle = async () => { for (let i = 0; i < 60; i++) { await step(13, 1 / 30, 0); const sisa = await p.evaluate(() => (RJ.city.left || 0) + (RJ.city.loading || 0) + RJ.city.busy + RJ.city.ready.length); if (!sisa && i > 1) return; await p.waitForTimeout(150); } };
  const shot = (n) => p.screenshot({ path: pt.join(HASIL, n + '.jpg'), type: 'jpeg', quality: 86, timeout: 100000 });
  const T = setTimeout(() => { tulis('GAGAL kelamaan, dihentikan'); process.exit(1); }, 1000 * (+process.env.BATAS || 170));
  await require(pt.resolve(__dirname, nama.replace(/\.js$/, '') + '.js'))({ p, b, c, open, step, settle, shot, HASIL, alamat, dunia }); clearTimeout(T); await b.close(); srv.close(); process.exit(gagal ? 1 : 0);
})().catch((e) => { tulis('GAGAL', e.message.slice(0, 1500)); process.exit(1); });
