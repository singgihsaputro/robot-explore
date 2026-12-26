// Uji penggantian resolusi di putaran gim sungguhan: layar tidak pernah tampil kosong. Kapan resolusinya berganti diuji di kualitas.mjs.
module.exports = async ({ p, alamat }) => {
  let bad = 0; const cek = (n, ok, v = '') => { if (!ok) bad++; console.log(ok ? 'LULUS' : 'GAGAL', n, v); };
  await p.goto(alamat + '/index.html?q=rendah&jam=13&at=54,47,1.95'); await p.waitForFunction('window.RJ_OK', null, { timeout: 60000 });
  // putaran gim sungguhan: isi kanvas dibaca di akhir tiap frame, tepat sebelum ditampilkan
  await p.waitForFunction(() => document.body.dataset.s === 'ready', null, { timeout: 100000, polling: 100 });
  const G = await p.evaluate(async () => { RJ.nolock = 1; RJ.act('play'); const e = RJ.env, gl = e.r.getContext(), a = RJ.tick, L = [], ada = () => { const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(4); let n = 0; e.r.setRenderTarget(null); for (let i = 1; i < 8; i++) { gl.readPixels(w * i / 8 | 0, h * .8 | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); n += b[3] > 0; } return n; }; RJ.f = 100; let ke = 0;
    await new Promise((k) => { RJ.tick = function (dt) { const s0 = e.scale; RJ.pf = { reset() {}, frame: (ms, s) => ++ke % 2 ? { avg: 20, scale: s < 1 ? 1 : .86 } : undefined }; a.call(RJ, dt); L.push([e.scale !== s0, ada()]); if (L.length >= 10) { delete RJ.tick; k(); } }; }); RJ.pf = { reset() {}, frame() {} }; return L; });
  cek('layar tidak berkedip kosong saat resolusi berganti', G.filter((q) => q[0]).length >= 3 && G.every((q) => q[1] === 7), G.map((q) => (q[0] ? 'ganti:' : '') + q[1]).join(' '));
  await p.evaluate(() => { RJ.go('pause'); const e = RJ.env, a = e.render; window.__g = 0; e.render = function () { __g++; return a.apply(this, arguments); }; }); await p.waitForTimeout(300); const g0 = await p.evaluate(() => __g); await p.setViewportSize({ width: 300, height: 420 }); await p.waitForFunction(() => __g > 0 && !RJ.env.kosong && innerHeight === 420, null, { timeout: 15000 }).catch(() => {});
  const J = await p.evaluate(() => [__g, RJ.env.kosong, RJ.env.r.domElement.width / RJ.env.r.domElement.height, RJ.state]); cek('layar diputar saat jeda: latarnya digambar ulang sekali, tidak kosong', g0 === 0 && J[0] >= 1 && J[0] < 4 && !J[1] && Math.abs(J[2] - 300 / 420) < .02, J.join(' '));
  if (bad) { console.log('GAGAL', bad, 'hal'); process.exitCode = 1; } else console.log('semua lulus');
};
