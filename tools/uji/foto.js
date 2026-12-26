// Foto adegan untuk diperiksa mata. Contoh:
//   AT=-1690,3560,1.2 JAM=20 K=gatot N=scbd node tools/uji/jalan.js foto 1280 720
// AT x,z,arah badan | L nama lokasi teleport | JAM 0-24 | K karakter | YAW PIT arah kamera | Z zoom | Q rendah, sedang, tinggi | UI=1 tampilkan HUD
// LAKU kode yang dijalankan di halaman (RJ tersedia) | T detik yang dilewati sesudahnya | N nama berkas
module.exports = async ({ p, step, settle, open, shot, HASIL }) => {
  const E = process.env, n = E.N || 'foto'; await open(`q=${E.Q || 'sedang'}&jam=${E.JAM || 15}&at=${E.AT || '6,92,3.14'}`);
  await p.evaluate(([k, ui]) => { RJ.nolock = 1; RJ.act('play'); if (k) RJ.P.swap(k); if (!ui) document.body.classList.add('photo'); }, [E.K || '', !!E.UI]); await settle();
  if (E.L) { await p.evaluate(() => RJ.act('tele')); await p.waitForTimeout(900); await p.evaluate((n) => { const t = RJ.ui.tp.find((t) => t.n === n); if (!t) throw new Error('Lokasi tidak ada: ' + n); RJ.travel(t.x, t.z, t.n, t.yaw ?? (t.tx !== undefined ? Math.atan2(t.tx - t.x, t.tz - t.z) : undefined)); }, E.L); await settle(); await step(30, .05, 0); await settle(); }
  if (E.LAKU) await p.evaluate((a) => (0, eval)(a), E.LAKU); for (let s = +(E.T || 0); s > 0; s -= 2) await step(Math.ceil(Math.min(2, s) * 20), .05, 0);
  await p.evaluate(([y, q, z]) => { const c = RJ.P.cam; if (y) c.yaw = +y; if (q) c.pitch = +q; if (z) c.z = +z; }, [E.YAW, E.PIT, E.Z]); await step(40, .04, 0); await settle(); await step(3, .02, 1); await shot(n);
  console.log(`${HASIL}/${n}.jpg`, JSON.stringify(await p.evaluate(() => ({ posisi: RJ.P.pos.toArray().map(Math.round), arah: +RJ.P.cam.yaw.toFixed(2), gambar: RJ.env.r.info.render.calls, segitiga: RJ.env.r.info.render.triangles }))));
};
