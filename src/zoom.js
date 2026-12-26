// Halaman tidak pernah membesar: ketuk dua kali, cubit, Ctrl + gulir, dan Ctrl + tambah atau kurang dimatikan. Ctrl + 0 tetap jalan untuk mengembalikan ukuran.
// Dimuat paling awal dari index.html, sebelum gim. Lapisan lain: `viewport` di index.html dan `touch-action` di src/style.css.
const D = document, o = { passive: false, capture: true }, cegah = (e) => { if (e.cancelable) e.preventDefault(); };

// iPhone dan iPad mengabaikan user-scalable=no, jadi cubitannya dicegah sendiri; kendali gim memakai pointer dan tidak butuh gerakan bawaan
for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) D.addEventListener(n, cegah, o);
for (const q of ['#c', '#jz', '#tb']) D.querySelector(q)?.addEventListener('touchstart', cegah, o);

// Ketukan kedua yang cepat, atau ketukan saat jari lain masih menempel: bawaannya dicegah, lalu tombolnya ditekan dari sini supaya tidak ada ketukan yang hilang
const S = new Map(); let t0 = -1e9;
D.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) S.set(t.identifier, { b: t.target.closest?.('button,a,label,input,select'), x: t.clientX, y: t.clientY, t: performance.now(), n: e.touches.length }); }, { passive: true, capture: true });
D.addEventListener('touchend', (e) => {
  const w = performance.now(), dua = w - t0 < 380; t0 = w;
  for (const t of e.changedTouches) {
    const s = S.get(t.identifier); S.delete(t.identifier); if (!s || !e.cancelable || !(dua || s.n > 1 || e.touches.length) || s.b?.matches('input,select')) continue;
    e.preventDefault(); if (s.b && w - s.t < 700 && Math.hypot(t.clientX - s.x, t.clientY - s.y) < 14) s.b.click();
  }
}, o);
D.addEventListener('touchcancel', (e) => { for (const t of e.changedTouches) S.delete(t.identifier); }, true);

// Desktop: cubitan di touchpad datang sebagai gulir dengan Ctrl
addEventListener('wheel', (e) => { if (e.ctrlKey || e.metaKey) cegah(e); }, o);
addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && ['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract'].includes(e.code)) cegah(e); }, true);
