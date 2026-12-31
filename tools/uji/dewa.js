// Uji tombol, sendi, warna hanggar, jurus dan pergantian karakter.
const assert = require('node:assert/strict');
module.exports = async ({ p, open, step, settle }) => {
  await open('q=ringan&jam=15&at=6,92,3.14');
  await p.evaluate(() => { RJ.nolock = 1; RJ.act('play'); });
  const sentuh = await p.evaluate(() => RJ.ui.touch);
  const ketuk = k => p.locator('#tb [data-key=' + k + ']').tap();
  if (sentuh) {
    await p.locator('#mkar').tap();
    await p.locator('#kkar [data-v=dewa]').tap();
  } else await p.keyboard.press('BracketLeft');
  await settle();
  const maju = n => step(n, 1 / 60, 0);
  const periksa = async (f, nama) => {
    assert(await p.evaluate(f), nama);
    console.log('LULUS', nama);
  };
  await periksa(() => RJ.P.type === 'dewa' && RJ.P.sp.name === 'Dewa Perang', sentuh ? 'pilih Dewa Perang lewat menu HP' : 'tombol [ memilih Dewa Perang');
  await periksa(() => {
    const m = RJ.P.m, awal = m.pal.join();
    m.useSet('Gerhana');
    const beda = awal !== m.pal.join();
    m.useSet('Surya');
    return beda && m.pal.join() === awal && new Set(m.meshes.map(o => o.part)).size === 5;
  }, 'dua set warna dan lima bagian zirah');
  await p.evaluate(() => {
    const P = RJ.P;
    P.pos.y = 500;
    P.vel.set(0, 0, 0);
    P.mode = 'fly';
    P.cam.pitch = P.cam.yaw = P.yaw = 0;
    P.en = 100;
    P.cd = {};
    window.hantam = [];
    P.hit = (q, r) => { hantam.push(r); return { n: 0 }; };
  });
  await maju(40);
  await periksa(() => RJ.P.m.root.getObjectByName('Hinged panel').rotation.z > .6, 'perisai terbuka saat terbang');
  if (sentuh) await ketuk('lmb'); else await p.mouse.click(320, 180);
  await maju(36);
  await periksa(() => hantam.includes(10), 'tebasan cakar');
  if (sentuh) await ketuk('rmb'); else await p.mouse.click(320, 180, { button: 'right' });
  await maju(20);
  await periksa(() => RJ.P.jr.some(j => j.M?.visible && j.M.scale.x > 1), 'sabit api melesat');
  await maju(130);
  if (sentuh) await ketuk('q'); else await p.keyboard.press('q');
  await maju(62);
  await periksa(() => RJ.P.m.act?.name === 'tornado' && hantam.includes(15), 'tornado menghantam sekitar pemain');
  await maju(80);
  if (sentuh) await ketuk('e'); else await p.keyboard.press('e');
  await maju(78);
  await periksa(() => RJ.P.jr.some(j => j.M?.scale.x > 6 && j.M.position.y > RJ.P.pos.y + 25), 'bola surya terangkat');
  await maju(240);
  await periksa(() => hantam.filter(r => r === 26).length === 1 && !RJ.P.m.act, 'bola surya lepas dan meledak sekali');
  await p.evaluate(() => { const P = RJ.P; P.en = 100; P.cd = {}; P.beam(); });
  await maju(24);
  await p.evaluate(() => { window.bola = RJ.P.jr.find(j => j.M?.visible).M; RJ.P.swap('macan'); });
  await periksa(() => !bola.visible && !RJ.P.jr.length, 'efek hilang ketika berganti karakter');
};
