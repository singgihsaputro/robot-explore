// Tingkat kualitas gambar, dipilih sebelum modul lain dimuat karena isi shader disusun menurut tingkatnya. Berganti tingkat = memuat ulang halaman.
// Urutannya: ?q= di alamat, pilihan pemain, tingkat yang pernah diturunkan otomatis, lalu hasil mengukur kartu grafis sebentar.
export const TINGKAT = ['ringan', 'rendah', 'sedang', 'tinggi'];
const halaman = typeof document !== 'undefined', Q = halaman ? new URLSearchParams(location.search) : null;
const baca = (k) => { try { return JSON.parse(localStorage.getItem('rj_' + k)); } catch { return null; } }, tulis = (k, v) => { try { localStorage.setItem('rj_' + k, JSON.stringify(v)); } catch { /* mode privat */ } };
const sentuh = halaman && matchMedia('(pointer:coarse)').matches;

/** kecepatan kartu grafis: berapa juta langkah hitung per milidetik. Sekitar 40 ms, sekali saja, di kanvas kecil yang langsung dibuang */
export function ukurGpu() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' }); if (!g) return 0;
    const S = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); return q; }, p = g.createProgram();
    g.attachShader(p, S(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 u=vec2(float(gl_VertexID&1),float(gl_VertexID>>1))*4.-1.;gl_Position=vec4(u,0.,1.);}'));
    g.attachShader(p, S(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform float k;out vec4 o;void main(){vec4 v=vec4(gl_FragCoord.xy*.01,k,1.);for(int i=0;i<48;i++){v=fract(v*1.137+v.yzwx*.731+.137);v+=dot(v,v.wzxy+3.33)*.01;}o=v;}'));
    g.linkProgram(p); g.useProgram(p); const k = g.getUniformLocation(p, 'k'), px = new Uint8Array(4), gambar = (n) => { const t = performance.now(); for (let i = 0; i < n; i++) { g.uniform1f(k, i * .1); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; };
    gambar(1); let n = 2, t = gambar(n); while (t < 9 && n < 512) { n *= 2; t = gambar(n); } t = Math.min(t, gambar(n)); g.getExtension('WEBGL_lose_context')?.loseContext();
    return n * 512 * 512 * 48 / 1e6 / Math.max(t, .1);
  } catch { return 0; }
}
/** tingkat yang cocok untuk kecepatan v. Layar HP lebih kecil, jadi batasnya lebih rendah; memori dan inti prosesor yang sedikit langsung menurunkan */
export function tingkatUntuk(v, hp, memori = 8, inti = 8) {
  if (!v || memori <= 3 || inti <= 2) return 'ringan';
  // patokan: Intel UHD sekitar 400, Iris Xe 2.000, Apple M1 2.600, HP menengah 300, HP kelas atas 1.500
  if (hp) return v > 1200 && memori >= 6 && inti >= 4 ? 'rendah' : 'ringan';
  return v > 1500 && inti >= 4 ? 'sedang' : v > 700 && inti >= 4 ? 'rendah' : 'ringan';
}
function pilih() {
  if (!halaman) return 'sedang'; const q = Q.get('q'); if (TINGKAT.includes(q)) return q; const s = baca('q'); if (TINGKAT.includes(s)) return s;
  if (Q.has('manual')) return sentuh ? 'rendah' : 'sedang'; const o = baca('qo'); if (TINGKAT.includes(o)) return o;
  const v = ukurGpu(), t = tingkatUntuk(v, sentuh, navigator.deviceMemory, navigator.hardwareConcurrency); tulis('qo', t); tulis('gpu', Math.round(v)); return t;
}
export const QN = pilih();
/** shader pendek: tanpa ruangan di balik jendela, bayangan satu contoh, pantulan langit dihitung dengan rumus */
export const RINGAN = QN === 'ringan';
/** tingkat Rendah: shader lengkap, bayangan empat contoh */
export const HEMAT = QN === 'rendah';
/** dipilih otomatis (pemain belum pernah memilih sendiri)? */
export const OTOMATIS = halaman && !Q.has('q') && !TINGKAT.includes(baca('q'));
/** simpan tingkat otomatis satu langkah di bawahnya; berlaku setelah halaman dimuat ulang. Mengembalikan namanya, atau null kalau sudah paling bawah */
export function turunkan() { const i = TINGKAT.indexOf(QN); if (i < 1) return null; tulis('qo', TINGKAT[i - 1]); return TINGKAT[i - 1]; }
