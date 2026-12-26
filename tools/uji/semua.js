// Jalankan semua uji, paling banyak 4 sekaligus. Pakai: node tools/uji/semua.js [kata ...]   (kata menyaring nama, contoh: teleport kapal)
const { spawn } = require('child_process'), pt = require('path'), fs = require('fs'), { cpus } = require('os');
const DAFTAR = [
  ['kapal'], ['udara 640 360'], ['laut 640 360', { B: 1 }], ['laut 640 360', { B: 2 }], ['laut 640 360', { B: 3 }], ['kali 640 360'], ['ambil 640 360', { G: '0,7,10,11,13,14' }], ['seberang 480 300', { B: 3 }], ['tampilan 1280 720'], ['tampilan 1280 720', { T: 'ketik' }], ['dukung 1280 720'], ['dukung 390 844 mob'], ['zoom 1280 720'], ['zoom 390 844 mob'], ['senjata 480 270'], ['wujud 480 270'], ['konser 480 270'], ['konser 480 270', { K: 'gatot' }], ['iklan 480 270'], ['lampu 320 180'], ['mata 320 180'], ['kinerja 640 360'],
  ['bencana 640 360', { J: 'gempa' }], ['bencana 640 360', { J: 'tornado,meteor' }], ['bencana 640 360', { J: 'nuklir' }], ['bencana 640 360', { J: 'tsunami' }], ['bencana 640 360', { J: 'gunung' }], ['bencana 640 360', { J: 'kiamat' }], ['bencana 640 360', { J: 'incursion' }], ['bencana 390 844 mob', { J: 'gempa' }],
  ['seberang 480 300', { B: 1, K: 'macan,orang,kalageni' }], ['seberang 480 300', { B: 2 }], ['seberang 480 300', { B: 4 }],
  ['teleport 480 300', { K: 'macan', I: '0/2' }], ['teleport 480 300', { K: 'orang', I: '1/2' }], ['teleport 390 844 mob', { K: 'gatot', I: '1/3' }], ['teleport 480 300', { K: 'waluku', I: '2/3' }],
];
const saring = process.argv.slice(2), akar = pt.join(__dirname, '../..'), judul = ([n, v = {}]) => [...Object.entries(v).map(([a, b]) => `${a}=${b}`), n].join(' '), L = DAFTAR.filter((d) => !saring.length || saring.some((s) => judul(d).includes(s))), t0 = Date.now(); let jalan = 0, i = 0, gagal = 0;
// periksa sintaks semua modul dulu, murah dan cepat
const modul = fs.readdirSync(pt.join(akar, 'src')).filter((f) => f.endsWith('.js')), rusak = modul.filter((f) => require('child_process').spawnSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(pt.join(akar, 'src', f)) }).status); console.log(rusak.length ? 'GAGAL sintaks: ' + rusak.join(', ') : `sintaks ${modul.length} modul baik`); if (rusak.length) process.exit(1);
const dok = require('child_process').spawnSync(process.execPath, [pt.join(__dirname, 'dokumen.js')], { encoding: 'utf8' }); console.log(dok.stdout.trim());
const res = require('child_process').spawnSync(process.execPath, [pt.join(__dirname, 'kualitas.mjs')], { encoding: 'utf8' }); console.log((res.status ? 'GAGAL ' + res.stderr.slice(0, 300) : res.stdout).trim());
const N = Math.max(1, Math.min(4, cpus().length)), lanjut = () => {
  while (jalan < N && i < L.length) { const d = L[i++], t = Date.now(); jalan++; let isi = ''; const a = spawn(process.execPath, [pt.join(__dirname, 'jalan.js'), ...d[0].split(' ')], { env: { ...process.env, ...Object.fromEntries(Object.entries(d[1] || {}).map(([k, v]) => [k, String(v)])) } }); a.stdout.on('data', (x) => { isi += x; }); a.stderr.on('data', (x) => { isi += x; });
    a.on('close', (kode) => { jalan--; if (kode) gagal++; console.log(`${kode ? 'GAGAL' : 'LULUS'} ${judul(d)} (${((Date.now() - t) / 1000).toFixed(0)} dtk)`); if (kode || /kinerja/.test(d[0])) console.log(isi.split('\n').filter((b) => b && (/kinerja/.test(d[0]) || !/^(LULUS|ok) /.test(b))).map((b) => '    ' + b.slice(0, 400)).join('\n')); lanjut(); }); }
  if (!jalan && i >= L.length) { console.log(`${L.length - gagal} dari ${L.length} lulus, ${((Date.now() - t0) / 1000).toFixed(0)} dtk`); process.exit(gagal || dok.status || res.status ? 1 : 0); }
}; lanjut();
