// Uji pahlawan GUNTUR: berubah wujud, semua jurus di darat dan udara, langit badai yang pulih, tampilan tersimpan, dan simpanan lama yang menyebut karakter yang sudah dihapus.
// Pakai: node tools/uji/jalan.js wujud 480 270
module.exports = async ({ p, step, settle, open }) => {
  const cek = (b, n, x) => console.log(`${b ? 'LULUS' : 'GAGAL'} ${n}${x === undefined ? '' : ' ' + JSON.stringify(x)}`), J = (f, a) => p.evaluate(f, a);
  const maju = (s, tekan = {}, dt = .025) => J((t) => { for (const k of ['w', 'a', 's', 'd', 'shift', 'space', 'x']) RJ.P.key[k] = !!t[k]; RJ.lmb = t.lmb ? 1 : 0; RJ.rmb = t.rmb ? 1 : 0; }, tekan).then(() => step(Math.max(1, Math.round(s / dt)), dt, 0));
  const siap = () => J(() => {
    RJ.nolock = 1; RJ.act('play'); window.H = { n: 0 }; const P = RJ.P, h = P.hit.bind(P); P.hit = (...a) => { H.n++; return h(...a); };
    window.sehat = () => { const m = RJ.P.mechs.guntur, A = [...RJ.P.pos.toArray(), ...RJ.P.vel.toArray(), RJ.P.yaw, ...RJ.env.cam.position.toArray(), ...m.g.position.toArray(), ...(m.jb.geometry?.attributes.position.array || [])]; for (const q of m.hu.uJ.value) A.push(...q.toArray()); return A.every(Number.isFinite); };
    window.keadaan = () => { const P = RJ.P, m = P.m; return { act: m.act?.name || '', en: Math.round(P.en), n: H.n, jr: P.jr?.length || 0, mode: P.mode, y: +P.pos.y.toFixed(1), v: Math.round(P.vel.length()) }; }; });
  await open('q=rendah&jam=14&at=4,-150,3.1'); await siap(); await settle();
  await J(() => RJ.key('8')); await maju(.8); const a = await J(() => ({ t: RJ.P.type, h: RJ.P.m.hero, s: RJ.P.m.mesh.visible, g: RJ.P.m.g.visible })); cek(a.t === 'guntur' && !a.h && a.s && !a.g, 'tombol 8 memilih, mulai sebagai warga', a);
  await J(() => RJ.key('v')); await maju(1.6); const b = await J(() => ({ h: RJ.P.m.hero, s: RJ.P.m.mesh.visible, g: RJ.P.m.g.visible })); cek(b.h && !b.s && b.g && await J(() => sehat()), 'berubah wujud', b); const l0 = await J(() => RJ.env.sun.intensity);
  for (const [n, tb, lama, min] of [['palu', { lmb: 1 }, .7, 1], ['lempar', { rmb: 1 }, 2.6, 1], ['petir', 'e', 2, 2], ['badai', 'q', 5, 3]]) {
    await J(() => { RJ.P.en = 100; RJ.P.cd = {}; RJ.P.cam.pitch = .14; H.n = 0; }); if (typeof tb === 'string') await J((q) => RJ.key(q), tb); await maju(.06, typeof tb === 'object' ? tb : {}); const s1 = await J(() => keadaan()); await maju(lama); const s2 = await J(() => keadaan()); cek(s1.act && s2.n >= min && await J(() => sehat()), n + ' di darat', [s1.act, s2.n]); await maju(.8); }
  await maju(12); const l1 = await J(() => [RJ.env.sun.intensity, RJ.env.kelam]); cek(Math.abs(l1[0] - l0) < .08 * Math.max(1, l0) && l1[1] < .01, 'langit pulih setelah badai', [l0, ...l1].map((v) => +v.toFixed(3)));
  await J(() => { RJ.P.warp(54, 47, 1.95); }); await settle(); await J(() => RJ.key('f')); await maju(2.6, { space: 1 }); const tb = await J(() => keadaan()); cek(tb.mode === 'fly' && tb.y > 25, 'terbang', tb.y); await maju(1.2, { w: 1, shift: 1 }); cek((await J(() => keadaan())).v > 90 && await J(() => sehat()), 'melesat', (await J(() => keadaan())).v);
  await J(() => { RJ.P.warp(4, -150, 3.1); }); await settle(); await maju(8); await J(() => RJ.key('v')); await maju(1.6); cek(await J(() => !RJ.P.m.hero && RJ.P.m.mesh.visible && !RJ.P.m.g.visible && !RJ.P.m.jb.visible), 'kembali jadi warga'); cek(await J(() => (RJ.P.jr?.length || 0)) === 0, 'semua efek selesai');
  // simpanan dari versi lama: karakter yang sudah tidak ada diabaikan, warna GUNTUR tetap ada
  await J(() => { const [, p] = Object.values({ a: [0, ['#112233', '#445566', '#778899', '#b98563']] })[0]; RJ.P.mechs.guntur.pal = p; RJ.save(); const s = RJ.simpan.get('rakit'); s.t = 'surya'; s.o.surya = [{ sosok: 'pria' }, p]; s.o.lesus = [{}, p]; RJ.simpan.set('rakit', s); });
  await open('q=rendah&jam=14&at=4,-150,3.1'); await siap(); cek(await J(() => RJ.P.type === 'macan' && RJ.P.mechs.guntur.pal[0] === '#112233' && !RJ.P.mechs.surya), 'simpanan lama tidak merusak gim', await J(() => [RJ.P.type, RJ.P.mechs.guntur.pal[0]]));
  cek(await J(() => document.querySelectorAll('#kb button').length === Object.keys(RJ.P.mechs).length), 'semua karakter di jajaran pilihan', await J(() => document.querySelectorAll('#kb button').length));
};
