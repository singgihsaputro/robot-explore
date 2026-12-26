// Uji kapal: lalu lintas laut jalan sendiri, semua jenis dinaiki dan dikemudikan, menabrak, tenggelam, ikut teleport, dan terseret tsunami.
// Pakai: node tools/uji/jalan.js laut 640 360 (B=1 lalu lintas dan dermaga, B=2 kemudi dan tabrakan, B=3 teleport dan tsunami, kosong = semua)
module.exports = async ({ p, step, settle, open }) => {
  const B = +(process.env.B || 0), bag = (n) => !B || B === n;
  const cek = (b, n, x) => console.log(`${b ? 'LULUS' : 'GAGAL'} ${n}${x === undefined ? '' : ' ' + JSON.stringify(x)}`), TB = ['w', 'a', 's', 'd', 'x', 'shift', 'space'];
  const maju = async (s, tekan = {}) => { for (let n = Math.round(s * 20); n > 0; n -= 10) { await p.evaluate(([t, TB]) => { for (const k of TB) RJ.P.key[k] = !!t[k]; }, [tekan, TB]); await step(Math.min(10, n), .05, 0); } };
  await open('q=rendah&jam=10&at=1775,-8200,0'); await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); RJ.P.swap('orang'); }); await settle();
  await p.evaluate(() => {
    const U = RJ.laut; window.sehat = () => { const P = RJ.P, A = [...P.pos.toArray(), ...P.vel.toArray(), P.yaw, ...RJ.env.cam.position.toArray()]; for (const o of [...U.L, ...U.rk]) if (o.st !== 'tidur') A.push(o.x, o.y, o.z, o.a, o.pt, o.rl, o.v || 0, o.gas || 0); return A.every(Number.isFinite); };
    /** taruh kapal siaga di laut lepas (atau x, z, arah), berenang di sampingnya, lalu menekan F */
    let nk = 0; window.naiki = (jn, x = 700 - 150 * (nk++ % 9), z = -9100, a = 3.1) => { const P = RJ.P, o = U.L.find((q) => q.jn === jn && (q.siaga || q.st === 'labuh')) || U.L.find((q) => q.jn === jn); RJ.ambil.lepas(); Object.assign(o, { x, z, a, y: -1, st: 'tinggal', t: 0, v: 0, vx: 0, vz: 0, w0: 0, hp: 100 }); const [X, Z] = U.dunia(o, o.D.w + 1.1, 0); P.pos.set(X, -1.4, Z); P.vel.set(0, 0, 0); P.mode = 'swim'; P.pay = null; RJ.key('f'); window.O = o; return P.stir === o; };
    window.kab = () => { const P = RJ.P, o = window.O || {}; return { stir: P.stir === o, mode: P.mode, st: o.st, x: +(o.x || 0).toFixed(1), y: +(o.y || 0).toFixed(1), z: +(o.z || 0).toFixed(1), v: +(o.v || 0).toFixed(1), a: +(o.a || 0).toFixed(2), hp: Math.round(o.hp ?? 0) }; };
  });
  const kab = () => p.evaluate(() => kab()), sehat = async (n) => cek(await p.evaluate(() => sehat()), n + ' tanpa NaN');

  if (bag(1)) {
  // 1. lalu lintas laut di tiga pelabuhan: melaut, menjaring, merapat, bersandar, berangkat, tanpa saling menembus dan tanpa naik ke darat
  const r = { st: {}, tp: {}, dr: {}, sehat: true }; for (const T of [[1774, -8200], [-5221, -10122], [-22985, -49650]]) { await p.evaluate(([x, z]) => RJ.P.warp(x, z, 0), T); await settle(); const q = await p.evaluate(async ([X, Z]) => { const U = RJ.laut, P = RJ.P, st = {}, tp = {}, dr = {}, sig = new Map(); U.baru = 1; for (let i = 0; i < 6000; i++) { U.update(.05); if (i % 900 === 0) await new Promise((k) => setTimeout(k)); if (i % 10) continue; for (const o of U.L) if (sig.get(o) !== o.st) { sig.set(o, o.st); st[o.st] = (st[o.st] || 0) + 1; }
        const A = U.L.filter((o) => o.st !== 'tidur' && o.st !== 'labuh' && o.st !== 'tinggal'); for (const a of A) { if (i % 40 === 0) for (const f of [1, .5, -.5, -1]) { const [x, z] = U.dunia(a, 0, f > 0 ? a.D.l1 * f * .9 : -a.D.l0 * f * .9); if (RJ.city.ground(x, z) > -.5) dr[a.jn + ' ' + a.st] = (dr[a.jn + ' ' + a.st] || 0) + 1; } for (const b of A) if (a !== b && Math.hypot(a.x - b.x, a.z - b.z) < a.D.r + b.D.r) for (const f of [1, .5, 0, -.5, -1]) for (const s of [1, -1]) { const zz = f > 0 ? a.D.l1 * f : -a.D.l0 * f, [x, z] = U.dunia(a, U.lebar(a.D, zz) * s, zz), [q, w] = U.setempat(b, x, z); if (w < b.D.l1 && w > b.D.l0 && Math.abs(q) < U.lebar(b.D, w) - .3) { const k = `${a.jn}:${a.st} ${b.jn}:${b.st}`; tp[k] = (tp[k] || 0) + 1; } } } } return { st, tp, dr, sehat: sehat() }; }, T); for (const k of ['st', 'tp', 'dr']) for (const e in q[k]) r[k][e] = (r[k][e] || 0) + q[k][e]; r.sehat = r.sehat && q.sehat; } await p.evaluate(() => RJ.P.warp(1774, -8200, 0)); await settle();
  const jml = (o) => Object.values(o).reduce((a, b) => a + b, 0); cek(['layar', 'jaring', 'merapat', 'sandar', 'lepas', 'labuh'].every((s) => r.st[s]), 'lalu lintas laut lengkap', r.st); cek(jml(r.tp) < 40, 'kapal tidak saling menembus', r.tp); cek(jml(r.dr) < 9, 'kapal tetap di air', r.dr); cek(r.sehat, 'lalu lintas laut tanpa NaN');

  
  }

  if (bag(2)) {
  // 2. semua jenis dinaiki dari air, melaju, membelok, berhenti, lalu turun
  for (const [jn, cepat] of [['jetski', 14], ['cepat', 13], ['nelayan', 5], ['tunda', 4], ['pinisi', 4], ['feri', 6], ['kargo', 1.6]]) { const n = await p.evaluate((jn) => naiki(jn), jn); await maju(8, { w: 1, shift: 1 }); const a = await kab(); await maju(4, { w: 1, d: 1 }); const b = await kab(); await maju(jn === 'kargo' ? 14 : 9, { space: 1 }); const c = await kab(); await p.evaluate(() => RJ.key('f')); await maju(.4); const e = await p.evaluate(() => [!RJ.P.stir, RJ.P.mode, RJ.P.m.mesh.visible, O.st]); cek(n && a.stir && a.v > cepat && Math.abs(b.a - a.a) > (jn === 'kargo' ? .02 : .1) && Math.abs(c.v) < 1.6 && e[0] && e[1] === 'swim' && e[2] && e[3] === 'tinggal', jn + ' dinaiki, melaju, membelok, berhenti, ditinggal', { laju: a.v, belok: +(b.a - a.a).toFixed(2), henti: c.v, e }); } await sehat('kemudi');

  
  }

  if (bag(1)) {
  // 3. ruang kemudi
  await p.evaluate(() => { naiki('cepat'); RJ.key('e'); RJ.key('e'); }); await maju(.3); const k1 = await p.evaluate(() => [RJ.P.km, RJ.udara.kok.g.visible]); await p.evaluate(() => RJ.key('e')); await maju(.2); const k2 = await p.evaluate(() => [RJ.P.km, RJ.udara.kok.g.visible]); cek(k1[0] === 2 && k1[1] && k2[0] === 0 && !k2[1], 'kamera ruang kemudi', [k1, k2]);

  // 4. naik dari dermaga, turun lagi ke dermaga
  await p.evaluate(() => { RJ.ambil.lepas(); RJ.laut.susun(); const o = RJ.laut.L.find((q) => q.jn === 'cepat' && q.ikat); window.O = o; const P = RJ.P; P.pos.set(o.x > 1775 ? 1776 : 1774, 1.25, o.z); P.mode = 'ground'; P.vel.set(0, 0, 0); RJ.key('f'); }); await maju(.3); const d1 = await kab(); await p.evaluate(() => RJ.key('f')); await maju(.6); const d2 = await p.evaluate(() => [RJ.P.mode, +RJ.P.pos.y.toFixed(1)]); cek(d1.stir && d2[0] === 'ground' && d2[1] > .5, 'naik dan turun lewat dermaga', [d1.stir, d2]);

  
  }

  if (bag(2)) {
  // 5. menabrak dermaga beton berkali-kali sampai tenggelam: pemain berenang, kapalnya kembali ke tempatnya
  await p.evaluate(() => { RJ.P.warp(8330, -10752, 0); }); await settle(); let t1; await p.evaluate(() => naiki('cepat', 8560, -10900, 0)); for (let i = 0; i < 9; i++) { await p.evaluate(() => { if (O.st === 'pemain') Object.assign(O, { x: 8560, z: -10850, a: 0, vx: 0, vz: 28, v: 28 }); }); await maju(3, { w: 1, shift: 1 }); t1 = await kab(); if (t1.st !== 'pemain') break; } cek(!t1.stir && t1.st === 'tenggelam' && ['swim', 'ground'].includes(t1.mode), 'benturan keras menenggelamkan speedboat', t1); await p.evaluate(() => { for (let i = 0; i < 3700; i++) RJ.laut.update(.05); }); cek((await kab()).st === 'labuh', 'kapal kembali ke tempatnya', await kab());

  
  }

  if (bag(1)) {
  // 6. ledakan menenggelamkan kapal yang lewat, awaknya naik rakit
  const f = await p.evaluate(() => { const U = RJ.laut, o = U.L.find((q) => q.jn === 'nelayan' && q.st !== 'tidur' && q.st !== 'karam') || U.L.find((q) => q.jn === 'nelayan'); window.O = o; let n = 0; for (let i = 0; i < 12 && o.st !== 'tenggelam'; i++) n += U.kena(new RJ.P.pos.constructor(o.x, o.y + 1, o.z), 9, 3); return [n, o.st, U.rk.length]; }); cek(f[0] > 0 && f[1] === 'tenggelam' && f[2] > 0, 'ledakan menenggelamkan kapal nelayan, awaknya di rakit', f); await maju(3); await sehat('tenggelam');

  
  }

  if (bag(3)) {
  // 7. teleport sambil mengemudi: ikut kalau tujuannya dekat laut, ditinggal kalau di tengah kota
  await p.evaluate(() => { RJ.P.warp(1775, -8200, 0); }); await settle(); await p.evaluate(() => { naiki('cepat'); RJ.travel?.(-36410, -43880, 0) ?? RJ.P.warp(-36410, -43880, 0, 1); }); await maju(1, { w: 1 }); const g1 = await kab(); cek(g1.stir && Math.hypot(g1.x + 36410, g1.z + 43880) < 900, 'teleport ke Tidung membawa kapalnya', g1); await p.evaluate(() => RJ.travel?.(-30, -2280, 0) ?? RJ.P.warp(-30, -2280, 0, 1)); await maju(1, { w: 1 }); const g2 = await p.evaluate(() => [!RJ.P.stir, RJ.P.mode, O.st]); cek(g2[0] && g2[1] === 'ground' && g2[2] !== 'pemain', 'teleport ke Monas meninggalkan kapalnya', g2);

  // 8. ganti robot melepas kapal; robot raksasa terhalang lambung; tsunami menyeret kapal, sesudahnya kembali
  await p.evaluate(() => { RJ.P.warp(1775, -8200, 0); }); await settle(); await p.evaluate(() => { naiki('feri'); RJ.P.swap('gatot'); }); await maju(1); const h = await p.evaluate(() => [!RJ.P.stir, RJ.P.type, O.st, RJ.P.m.root.visible]); cek(h[0] && h[1] === 'gatot' && h[2] === 'tinggal' && h[3], 'ganti robot melepas kapal', h);
  await p.evaluate(() => { RJ.P.swap('orang'); RJ.P.warp(-1462, -8262, 3.1); }); await settle(); const j0 = await p.evaluate(() => { RJ.bc.mulai('tsunami', 2); return RJ.laut.L.filter((o) => o.jn === 'pinisi' && o.ikat).map((o) => [o.x, o.z]); }); let naik = 0; for (let i = 0; i < 26; i++) { await maju(4); const q = await p.evaluate((j0) => { const L = RJ.laut.L.filter((o) => o.jn === 'pinisi' && o.ikat); return [Math.max(...L.map((o) => o.y)), Math.max(...L.map((o, i) => Math.hypot(o.x - j0[i][0], o.z - j0[i][1]))), RJ.bc.on]; }, j0); if (q[0] > .5 && q[1] > 8) { naik = q; break; } } cek(naik && naik[0] > .5, 'tsunami mengangkat dan menyeret kapal', naik); await sehat('tsunami'); await p.evaluate(() => RJ.pulih()); await maju(1); const m = await p.evaluate((j0) => { const L = RJ.laut.L.filter((o) => o.jn === 'pinisi' && o.ikat); return [Math.max(...L.map((o, i) => Math.hypot(o.x - j0[i][0], o.z - j0[i][1]))), Math.max(...L.map((o) => o.y))].map((v) => +v.toFixed(1)); }, j0); cek(m[0] < 1 && m[1] < 0, 'kapal kembali terikat sesudah tsunami', m); await sehat('pulih');
  }
};
