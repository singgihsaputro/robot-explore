// Ukur waktu menggambar satu bingkai (GPU, di sini lewat perangkat lunak) beserta jumlah panggilan gambar dan segitiga.
// Angkanya hanya berguna untuk membandingkan sebelum dan sesudah perubahan di mesin yang sama: Q=sedang node tools/uji/jalan.js bingkai 640 360
module.exports = async ({ p, step, settle, open }) => {
  await open(`q=${process.env.Q || 'sedang'}&jam=15.5&at=-1690,3560,1.2`); await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); }); await settle(); await step(60, .04, 0);
  const ukur = (nama, lari) => p.evaluate(async ([nama, lari]) => {
    const r = RJ.env.r, g = r.getContext(), px = new Uint8Array(4), habis = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px), L = []; let c = 0, s = 0; for (const k in RJ.P.key) RJ.P.key[k] = false; if (lari) RJ.P.key.w = true;
    for (let i = 0; i < 9; i++) { RJ.manual = 2; RJ.tick(1 / 60); RJ.manual = 1; habis(); const t = performance.now(); RJ.env.render(); habis(); if (i > 1) { L.push(performance.now() - t); c += r.info.render.calls; s += r.info.render.triangles; } await new Promise((k) => setTimeout(k, 0)); }
    const n = L.length, u = [...L].sort((a, b) => a - b); return `${nama}: tengah ${u[n >> 1].toFixed(0)} ms, rata ${(L.reduce((a, b) => a + b, 0) / n).toFixed(0)}, maks ${u[n - 1].toFixed(0)}, ${Math.round(c / n)} panggilan, ${(s / n / 1e6).toFixed(2)} juta segitiga`;
  }, [nama, lari]);
  console.log(await ukur('macan diam sore')); console.log(await ukur('macan lari sore', 1));
  await p.evaluate(() => { RJ.env.rainT = RJ.env.rain = 1; RJ.env.setHour(20, 1); }); await step(20, .05, 0); console.log(await ukur('macan hujan malam'));
  await p.evaluate(() => { RJ.env.rainT = RJ.env.rain = 0; RJ.env.setHour(12, 1); RJ.P.swap('orang'); RJ.P.lepas(); RJ.P.warp(8, 176, 0); }); await settle(); await step(60, .05, 0); console.log(await ukur('orang di trotoar HI siang'));
  await p.evaluate(() => { RJ.P.swap('gatot'); }); await settle(); await step(20, .05, 0); await p.evaluate(() => { const P = RJ.P; for (let i = 0; i < 6; i++) P.hit(P.pos.clone().add({ x: Math.sin(P.yaw) * 30 + i * 5 - 12, y: 3, z: Math.cos(P.yaw) * 30 }), 16, 1.2, null); }); await step(6, .05, 0); console.log(await ukur('ledakan dekat'));
};
