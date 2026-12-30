// Uji klik ganda, pedang, arah sinar dari kelima engsel, dan dorongan sayap.
const assert = require('node:assert/strict');
module.exports = async ({ p, open, step, settle }) => {
  await open('q=rendah&jam=15');
  await p.evaluate(() => {
    RJ.nolock = 1;
    RJ.act('play');
    RJ.P.swap('nika');
  });
  await settle();
  await p.evaluate(() => {
    const P = RJ.P;
    P.pos.y = 520;
    P.mode = 'fly';
    P.cam.pitch = P.cam.yaw = P.yaw = 0;
    P.vel.set(0, 0, 0);
    P.en = 100;
    P.cd = {};
    P.m.act = null;
    P.dy.tiang = () => { throw Error('NIKA menimbulkan tiang cahaya'); };
  });
  const maju = n => step(n, 1 / 60, 0);
  const klik = () => p.evaluate(() => { RJ.press('lmb', true); RJ.press('lmb', false); });
  const periksa = async n => {
    const hasil = await p.evaluate(() => {
      const P = RJ.P, m = P.m, titik = [m.mz, ...m.rel, ...m.plasma];
      return P.pitaNika.filter(q => q.visible).map((q, i) => {
        const l = titik[i], o = l.getWorldPosition(P.pos.clone());
        const sumbu = o.clone().sub(l.parent.getWorldPosition(P.pos.clone())).normalize();
        const d = q.getWorldDirection(P.pos.clone());
        return { warna: q.material.uniforms.c.value.toArray().join(), tepat: o.distanceTo(q.position) < .001 && d.dot(sumbu) > .999 && d.z > .9 };
      });
    });
    assert.equal(hasil.length, n);
    assert.equal(new Set(hasil.map(x => x.warna)).size, n);
    assert(hasil.every(x => x.tepat));
  };
  await maju(35);
  await klik();
  await maju(20);
  assert(await p.evaluate(() => RJ.P.m.pedang.visible && !RJ.P.m.model.gun.visible));
  await maju(26);
  await klik();
  await maju(9);
  await klik();
  await maju(14);
  await periksa(1);
  await maju(23);
  await periksa(0);
  await p.evaluate(() => RJ.key('e'));
  await maju(55);
  await periksa(5);
  await maju(110);
  await periksa(0);
  await p.evaluate(() => RJ.key('q'));
  await maju(30);
  assert(await p.evaluate(() => RJ.P.vel.z > 340 && RJ.P.m.nosel.length === 6 && RJ.P.m.jedaJet >= 0));
  console.log('LULUS NIKA, pedang, laser tunggal dan lima laras, terbang sonik');
};
