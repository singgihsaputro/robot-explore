// Uji halaman tidak pernah membesar: cubit, ketuk dua kali, Ctrl + gulir, dan Ctrl + tambah; ketukan cepat tidak boleh hilang atau dobel.
// Pakai: node tools/uji/jalan.js zoom 390 844 mob          di desktop: node tools/uji/jalan.js zoom 1280 720
module.exports = async ({ p, c, step, settle, open }) => {
  const cek = (b, n, x) => console.log(`${b ? 'LULUS' : 'GAGAL'} ${n}${x === undefined ? '' : ' ' + JSON.stringify(x)}`), J = (f, a) => p.evaluate(f, a), mob = await J(() => navigator.maxTouchPoints > 0), K = await c.newCDPSession(p);
  const skala = () => J(() => +visualViewport.scale.toFixed(3)), tidur = (t) => p.waitForTimeout(t), sentuh = (type, L) => K.send('Input.dispatchTouchEvent', { type, touchPoints: L.map(([x, y, id]) => ({ x, y, id })) });
  const cubit = async (x, y) => { await sentuh('touchStart', [[x - 20, y, 1]]); await sentuh('touchStart', [[x - 20, y, 1], [x + 20, y, 2]]); for (let i = 1; i <= 10; i++) { await sentuh('touchMove', [[x - 20 - i * 8, y, 1], [x + 20 + i * 8, y, 2]]); await tidur(16); } await sentuh('touchEnd', []); await tidur(250); };
  const ketuk = async (x, y, n = 2) => { for (let i = 0; i < n; i++) { await sentuh('touchStart', [[x, y, 1]]); await sentuh('touchEnd', []); await tidur(60); } await tidur(350); };
  if (mob) { // pembanding: cubitan yang sama memang membesarkan halaman biasa
    await p.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><p style="height:700px">biasa</p>'); await tidur(300); await cubit(190, 300); cek(await skala() > 1.3, 'pembanding: halaman biasa membesar saat dicubit', await skala());
    await p.route('**/index.html*', async (r) => { const a = await r.fetch(), t = await a.text(); await r.fulfill({ response: a, body: t.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">') }); }); // meniru iPhone, yang mengabaikan larangan di meta
  }
  await open('q=rendah&jam=10&at=54,47,1.95'); await J(() => { RJ.nolock = 1; RJ.act('play'); RJ.P.swap('orang'); }); await settle(); await step(4, .05, 1);
  const pusat = (q) => J((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q);
  if (mob) {
    const titik = { langit: [195, 260], analog: await pusat('#jz'), 'tombol serang': await pusat('#tb [data-key]'), menu: await pusat('#menu button') };
    for (const [n, [x, y]] of Object.entries(titik)) { await cubit(x, y); const a = await skala(); if (n !== 'menu') await ketuk(x, y); cek(a === 1 && await skala() === 1, `cubit dan ketuk dua kali di ${n} tidak membesarkan`, [a, await skala()]); }
    // dua ketukan cepat di tombol menu: keduanya terhitung, tidak lebih
    await J(() => { window.KL = []; const f = RJ.act; RJ.act = function (a, v) { KL.push(a); return a === 'uji' ? 0 : f.call(this, a, v); }; document.querySelector('#menu [data-do=time]').dataset.do = 'uji'; }); const [tx, ty] = await pusat('#menu [data-do=uji]');
    await ketuk(tx, ty, 4); const n4 = await J(() => KL.splice(0).length); cek(n4 === 4, 'empat ketukan cepat menekan tombol tepat empat kali', n4);
    // ketuk tombol dengan jari kedua sambil memegang analog
    const [jx, jy] = titik.analog; await sentuh('touchStart', [[jx, jy, 1]]); await sentuh('touchStart', [[jx, jy, 1], [tx, ty, 2]]); await sentuh('touchEnd', [[tx, ty, 2]]); await tidur(400); const nd = await J(() => [KL.splice(0).length, !!RJ.P.tm.on]); await sentuh('touchEnd', []); cek(nd[0] === 1 && nd[1], 'tombol tetap bisa ditekan sambil memegang analog', nd);
    for (const m of ['kar', 'tele', 'help']) { await J((m) => RJ.act(m), m); await step(3, .05, 1); await cubit(190, 420); await ketuk(200, 330); const s = await skala(); cek(s === 1, `menu ${m} tidak membesar`, s); await J(() => { if (RJ.state !== 'play') RJ.act('play'); }); }
    await J(() => RJ.act('help')); await step(3, .05, 1); const g0 = await J(() => document.querySelector('#hi').scrollTop); await sentuh('touchStart', [[190, 560, 1]]); for (let i = 1; i < 14; i++) { await sentuh('touchMove', [[190, 560 - i * 16, 1]]); await tidur(16); } await sentuh('touchEnd', []); await tidur(300); const g1 = await J(() => [document.querySelector('#hi').scrollTop, document.querySelector('#hi').scrollHeight - document.querySelector('#hi').clientHeight]); cek(g1[0] > g0 || g1[1] < 4, 'isi menu tetap bisa digulir', [g0, g1]);
  } else {
    await J(() => { window.EV = []; for (const n of ['wheel', 'keydown']) addEventListener(n, (e) => EV.push([n, e.code || e.deltaY, e.defaultPrevented])); }); await p.mouse.move(640, 300); await p.keyboard.down('Control'); await p.mouse.wheel(0, -400); await p.waitForTimeout(120); await p.keyboard.press('Equal'); await p.keyboard.press('Minus'); await p.keyboard.press('Digit0'); await p.keyboard.up('Control'); await p.waitForTimeout(120); const e = await J(() => EV.splice(0)), k = (n) => e.find((q) => q[1] === n)?.[2]; cek(e.find((q) => q[0] === 'wheel')?.[2] === true && k('Equal') && k('Minus') && k('Digit0') === false, 'Ctrl + gulir dan Ctrl + tambah atau kurang dicegah, Ctrl + 0 tetap jalan', e);
    const z = []; for (const d of [-900, -900, 600, -2400]) { await p.waitForTimeout(60); await J(() => { RJ.tp0 = -1e9; }); await p.mouse.wheel(0, d); await p.waitForTimeout(120); z.push(await J(() => +RJ.P.cam.z.toFixed(2))); } cek(z[0] === 1 && z[1] === 1 && z[2] > 1.5 && z[3] === 1, 'roda mouse hanya menjauhkan kamera, tidak pernah lebih dekat dari biasa', z);
  }
};
