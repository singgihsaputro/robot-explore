// Jurus boleh heboh, tetapi tidak boleh memutihkan layar: bagian layar yang putih dibatasi, dan tidak ada bercak hitam. K=daftar karakter.
module.exports = async ({ p, step, settle, open }) => {
  let n = 0; const at = [-230, 560, 1.2]; await open(`q=sedang&jam=16.8&at=${at}`); await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); document.body.classList.add('photo'); });
  for (const k of (process.env.K || 'macan,guntur,lintang').split(',')) {
    await p.evaluate(([k, at]) => { RJ.kotaBaru(); RJ.P.swap(k); if (RJ.P.m.berubah) RJ.P.m.jadi(1); RJ.P.warp(at[0], at[1], at[2]); }, [k, at]); await settle(); await step(20, .05, 0);
    for (const j of ['l', 'r', 'q', 'e']) {
      const r = await p.evaluate(([j, at]) => { const P = RJ.P; P.en = 100; P.cd = {}; P.act = null; P.pos.x = at[0]; P.pos.z = at[1]; P.yaw = P.cam.yaw = at[2]; P.cam.pitch = .02; P.cam.snap = 1; RJ.manual = 2; for (let i = 0; i < 4; i++) RJ.tick(.03); if (j === 'l') RJ.lmb = 1; else if (j === 'r') RJ.rmb = 1; else RJ.key(j); for (let i = 0; i < 2; i++) RJ.tick(.03); RJ.lmb = RJ.rmb = 0; RJ.manual = 1; const c = document.createElement('canvas'); c.width = 80; c.height = 50; const g = c.getContext('2d', { willReadFrequently: true }), L = []; for (let i = 0; i < 40; i++) { RJ.tick(1 / 20); g.drawImage(RJ.env.r.domElement, 0, 0, 80, 50); const d = g.getImageData(0, 0, 80, 50).data; let w = 0, h = 0; for (let q = 0; q < d.length; q += 4) { if (d[q] * .3 + d[q + 1] * .6 + d[q + 2] * .1 > 230) w++; if (d[q] + d[q + 1] + d[q + 2] < 6) h++; } L.push([w / 40, h / 40]); } RJ.manual = 2; for (let i = 0; i < 40; i++) RJ.tick(.05); return { putih: Math.max(...L.map((q) => q[0])), lama: L.filter((q) => q[0] > 45).length / 20, hitam: Math.max(...L.map((q) => q[1])) }; }, [j, at]);
      const ok = r.lama <= .05 && r.hitam < 3; if (!ok) n++; console.log(`${ok ? 'LULUS' : 'GAGAL'} ${k} ${j}: putih paling banyak ${r.putih.toFixed(0)}%, lebih dari 45% selama ${r.lama.toFixed(2)} dtk, hitam ${r.hitam.toFixed(1)}%`);
    }
  }
  console.log(n ? `${n} gagal` : 'semua lulus'); return n;
};
