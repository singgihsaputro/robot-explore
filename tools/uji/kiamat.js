// Uji kiamat tingkat "Hancur total" sampai selesai: dinding debu tiba, kota rata kecuali rumah ibadah, lalu semuanya pulih.
module.exports = async ({ p, step, settle, open }) => {
  await open(`q=rendah&jam=${process.env.JAM || 16}&at=430,-1780,3.14`); await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); }); await settle(); await p.evaluate(() => RJ.bc.mulai('kiamat', 2));
  const lihat = () => p.evaluate(() => { const b = RJ.bc, C = RJ.city, P = RJ.P.pos, now = RJ.t, v = (k) => !!b[k]?.visible; let sisa = 0, suci = 0, suciRoboh = 0; const catat = (s, d, roboh) => { if (s === 7) { suci++; if (roboh) suciRoboh++; } else if (d < 900 && !roboh) sisa++; }; for (const t of C.tw) if (!t.sem) catat(t.s, Math.hypot(t.cx - P.x, t.cz - P.z), t.dead); for (const T of C.tiles.values()) if (T) for (const q of T.polys) catat(q.s, Math.hypot(T.x + q.cx - P.x, T.z + q.cz - P.z), q.dead); return { t: +b.s?.t.toFixed(1), selesai: b.s?.selesai, fase: b.s?.fase, dinding: v('mGul'), bulu: v('mBul'), gunung: !!b.mGA?.some((m) => m.visible), puing: v('mTer'), sisa, suci, suciRoboh, kz: RJ.env.kz, kabut: RJ.env.kd, angka: [...P.toArray(), RJ.env.kelam].every(Number.isFinite) }; });
  const cek = (nama, ok, isi) => console.log(ok ? 'LULUS' : 'GAGAL', nama, JSON.stringify(isi)), maju = async (d) => { await step(Math.round(d * 20) - 1, .05, 0); await step(1, .05, 1); };
  await maju(45); let a = await lihat(); cek('gunung terangkat', a.gunung && a.puing && !a.dinding && a.angka, a);
  await maju(11); a = await lihat(); cek('bulu dihamburkan', a.bulu && a.angka, a);
  await maju(15); a = await lihat(); cek('dinding debu mendekat', a.dinding && a.sisa > 0 && a.angka, a);
  await maju(16); a = await lihat(); cek('kota rata, rumah ibadah berdiri', !a.dinding && !a.bulu && !a.gunung && !a.sisa && a.suci > 0 && !a.suciRoboh && a.angka, a);
  await maju(19); a = await lihat(); cek('selesai sendiri', a.selesai, a);
  await p.evaluate(() => { RJ.bc.pulihkan(); RJ.city.reset(); }); await maju(2); await settle(); a = await lihat(); cek('pulih', !a.dinding && !a.bulu && !a.gunung && !a.puing && a.sisa > 0 && a.kz === null && a.angka, a);
};
