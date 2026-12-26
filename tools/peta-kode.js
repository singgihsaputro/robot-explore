// Buat ulang docs/PETA-KODE.md: daftar ekspor, kelas, dan metode tiap modul lengkap dengan nomor barisnya.
// Pakai: node tools/peta-kode.js        (jalankan setelah menambah atau memindahkan fungsi)
const fs = require('fs'), pt = require('path'), A = pt.join(__dirname, '..'), KW = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'constructor']);
const berkas = fs.readdirSync(pt.join(A, 'src')).filter((f) => f.endsWith('.js')).sort().map((f) => 'src/' + f).concat('worker/index.js');
let o = '# Peta kode\n\nDibuat otomatis oleh `node tools/peta-kode.js`; jangan disunting tangan. Angka di belakang nama adalah nomor baris. Banyak baris sangat panjang, jadi buka dengan `sed -n 120p src/city.js | cut -c1-1500` atau cari dengan `grep -o`.\n'; const isi = [];
for (const f of berkas) {
  const B = fs.readFileSync(pt.join(A, f), 'utf8').split('\n'), ket = B[0].replace(/^\/\/\s*/, ''), E = [], K = []; let kls = null;
  B.forEach((b, i) => {
    const n = i + 1; let m = /^(export\s+)?(?:default\s+)?(?:async\s+)?(class|function|const|let)\s+([A-Za-z_$][\w$]*)(\s+extends\s+\w+)?/.exec(b);
    if (m) { if (m[2] === 'class') K.push(kls = { n: m[3] + (m[4] || ''), b: n, m: [] }); else { kls = null; if (m[1] || m[2] === 'function') E.push(`\`${m[3]}${m[2] === 'function' ? '()' : ''}\` ${n}${m[1] ? '' : ' (dalam)'}`); if (m[1] && m[2] === 'const') for (const x of b.matchAll(/[;,}\)]\s*([A-Za-z_$][\w$]*) = \([^()]*\) =>/g)) if (b.startsWith('export')) E.push(`\`${x[1]}\` ${n}`); } return; }
    if (!kls && /^export const [A-Z]+ = \{/.test(b)) return; m = /^ {2}(?:async |static )?(get |set )?([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/.exec(b); if (m && !KW.has(m[2])) { if (kls) kls.m.push(`\`${m[2]}${m[1] ? '' : `(${m[3].replace(/\s+/g, ' ')})`}\` ${n}`); else E.push(`\`${m[2]}()\` ${n}`); }
  });
  const kb = (fs.statSync(pt.join(A, f)).size / 1024).toFixed(0); isi.push(`\n## ${f}\n\n${ket} (${B.length} baris, ${kb} KB)\n` + (E.length ? `\n- ${[...new Set(E)].join(', ')}\n` : '') + K.map((k) => `\n**class ${k.n}** (${k.b}): ${k.m.join(', ') || '-'}\n`).join(''));
}
fs.mkdirSync(pt.join(A, 'docs'), { recursive: true }); fs.writeFileSync(pt.join(A, 'docs/PETA-KODE.md'), o + isi.join('')); console.log('docs/PETA-KODE.md', berkas.length, 'berkas');
