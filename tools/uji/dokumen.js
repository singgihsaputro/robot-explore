// Cocokkan dokumen dengan kode: tautan, nama berkas, dan nama fungsi yang disebut harus benar-benar ada. Pakai: node tools/uji/dokumen.js
const fs = require('fs'), pt = require('path'), A = pt.join(__dirname, '../..'), baca = (f) => fs.readFileSync(pt.join(A, f), 'utf8');
const D = ['AGENTS.md', 'README.md', 'docs/GIM.md', 'docs/ASET.md', 'docs/ARSITEKTUR.md'], src = fs.readdirSync(pt.join(A, 'src')), kode = [...src.map((f) => 'src/' + f), ...fs.readdirSync(pt.join(A, 'worker')).filter((f) => /\.(js|html)$/.test(f)).map((f) => 'worker/' + f), 'index.html', ...fs.readdirSync(__dirname).filter((f) => f.endsWith('.js') && f !== 'dokumen.js').map((f) => 'tools/uji/' + f), ...fs.readdirSync(pt.join(A, 'tools')).filter((f) => /\.(py|js)$/.test(f)).map((f) => 'tools/' + f)].map(baca).join('\n');
let n = 0, salah = 0; const cek = (d, x, ada) => { n++; if (!ada) { salah++; console.log(`GAGAL ${d}: ${x}`); } };
for (const d of D) {
  const s = baca(d), dir = pt.dirname(d);
  for (const [, u] of s.matchAll(/\]\((?!http|#)([^)#]+)/g)) cek(d, 'tautan ' + u, fs.existsSync(pt.join(A, dir, u)));
  for (const [, f] of s.matchAll(/([\w./-]+\.(?:js|py|css|html|jsonc?|jpg|bin|txt|sh))\b/g)) if (!/^(github|three)\.|\/\/|^\.\.\/|^[./]*$|foto\.jpg$|^Three\.js$/.test(f)) cek(d, 'berkas ' + f, ['', 'src', 'tools', 'tools/uji', 'assets', 'worker', dir].some((p) => fs.existsSync(pt.join(A, p, f))) );
  for (const [, t] of s.replace(/```[\s\S]*?```/g, '').matchAll(/`([^`\n]+)`/g)) for (const [, f] of t.matchAll(/(?:^|[.\s])([A-Za-z_]\w{2,})\(/g)) cek(d, 'fungsi ' + f, new RegExp(`\\b${f}\\b`).test(kode));
  for (const [, t] of s.matchAll(/`([A-Z][A-Z_]{2,})`/g)) cek(d, 'nama ' + t, new RegExp(`\\b${t}\\b`).test(kode));
}
console.log(salah ? `${salah} dari ${n} keliru` : `${n} nama di ${D.length} dokumen cocok dengan kode`); process.exit(salah ? 1 : 0);
