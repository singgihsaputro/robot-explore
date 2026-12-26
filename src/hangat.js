// Menyiapkan shader sebelum bendanya tampak, supaya gim tidak tersendat saat puing, hujan, atau jurus muncul pertama kali.
// Selama layar pembuka semua shader disusun bersamaan di belakang layar oleh kartu grafis (KHR_parallel_shader_compile) dan gambar pertama
// menunggu sampai siap, jadi halaman tidak membeku. Sesudahnya bahan baru dicari berkala dan disiapkan sedikit demi sedikit.
import * as THREE from 'three';
/** jeda antar pencarian bahan baru, dan paling lama layar pembuka menunggu; dalam detik */
const JEDA = 2.5, BATAS = 15;
export class Hangat {
  /** lain: adegan di luar adegan utama [adegan, () => target]; titipan: benda yang digambar tersendiri [benda, adegan, target]; layar: bahan sepenuh layar */
  constructor(env, { lain = [], titipan = [], layar = [] } = {}) {
    this.env = env; this.lain = lain; this.antre = []; this.nanti = []; this.tunda = []; this.sudah = new WeakMap(); this.polos = {}; this.t = .5; this.n = this.sela = 0; this.sejajar = env.r.extensions.has('KHR_parallel_shader_compile'); this.buka = !this.sejajar;
    env.r.compile(env.cam, env.cam, env.scene); // jumlah lampu harus sudah dikenal sebelum bayangan pertama, kalau tidak semua shader bayangan disusun dua kali
    this.cari(); for (const [o, adegan, rt] of titipan) this.catat(o, o.material, adegan, rt, null, true); for (const m of layar) if (m?.isMaterial) this.catat(env.quad, m, env.qs, null, null, true);
  }
  /** b: bahan asal bila m bahan bayangannya; v: bendanya sedang tampak, jadi didahulukan */
  catat(o, m, adegan, rt, b, v) {
    const s = this.sudah.get(m); if (s) { if (v && !s.v) { s.v = true; const i = this.nanti.indexOf(s); if (i >= 0) this.antre.push(...this.nanti.splice(i, 1)); } return; }
    const e = { o, m, adegan, rt, b, v }; this.sudah.set(m, e); if (!this.env.r.properties.get(m).currentProgram) (v ? this.antre : this.nanti).push(e);
  }
  /** kumpulkan bahan yang belum punya program: bahan gambar dan bahan bayangannya */
  cari() {
    const e = this.env, W = e.bay.wakil, ambil = (adegan, rt) => { const telusur = (o, v) => { v &&= o.visible || W.includes(o); // wakil: bentuk ringkas yang hanya dinyalakan saat bayangan digambar
      const M = o.material; if (M && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) {
      if (Array.isArray(M)) for (const m of M) this.catat(o, m, adegan, rt, null, v); else this.catat(o, M, adegan, rt, null, v); if (o.castShadow) { const b = M[0] || M;
        this.catat(o, o.customDepthMaterial || (this.polos[[b.side, b.shadowSide, !!o.isInstancedMesh, !!o.isSkinnedMesh, !!o.morphTargetInfluences]] ||= new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })), adegan, rt, b, v); } } // tanpa bahan bayangan sendiri: siapkan kembaran bahan bawaan Three.js, programnya dipakai bersama
      for (const a of o.children) telusur(a, v); }; telusur(adegan, true); };
    ambil(e.scene, e.rt); for (const [a, rt] of this.lain) ambil(a, rt());
  }
  get sisa() { return this.antre.length + this.nanti.length; }
  /** mulai menyusun paling banyak n bahan, yang tampak dulu; mengembalikan sisa antrean */
  siapkan(n) {
    const r = this.env.r, c = this.env.cam, lama = r.getRenderTarget(); let q; while (n > 0 && (q = this.antre.shift() || this.buka && this.nanti.shift())) {
      const { o, m, adegan, rt, b } = q, asli = o.material, anak = o.children, isi = r.properties.get(m); if (isi.currentProgram) continue; n--;
      if (b) { m.side = b.shadowSide ?? [1, 0, 2][b.side]; m.map = b.map; m.alphaMap = b.alphaMap; m.alphaTest = b.alphaTest; } // sama seperti yang dilakukan Three.js saat menggambar bayangan
      o.material = m; o.children = []; r.setRenderTarget(rt); try { r.compile(o, c, adegan); this.n++; } finally { o.material = asli; o.children = anak; } if (!this.buka && isi.currentProgram) this.tunda.push(isi.currentProgram); }
    r.setRenderTarget(lama); return this.sisa;
  }
  /** seberapa jauh penyusunannya, 0..1 */
  bagian() { return this.buka ? 1 : this.n / Math.max(1, this.n + this.antre.length) - this.tunda.length / Math.max(1, this.n + this.antre.length); }
  /** layar pembuka: true selama gim sebaiknya ditahan; gambarnya sendiri menunggu `buka`. kota: petak pertama sudah berdiri, jadi semua bahannya sudah terlihat di adegan */
  tunggu(kota) {
    if (this.buka) return false; const t = performance.now(), lewat = t - (this.t0 ||= t) > BATAS * 1000; if (this.kering > 0 && !lewat) { this.kering--; return false; }
    this.cari(); this.siapkan(12); this.tunda = this.tunda.filter((q) => !q.isReady()); if (!lewat && (!kota || this.antre.length || this.tunda.length)) return true;
    if (this.kering === undefined && !lewat) { this.kering = 6; return false; } // jalankan gimnya sebentar tanpa menggambar: air, lalu lintas, dan warga baru tampak sesudah itu
    this.buka = true; this.lama = t - this.t0; this.tunda.length = 0; return false;
  }
  /** tiap frame. Selama bermain dilakukan pelan, dan hanya bila kartu grafisnya bisa menyusun shader tanpa menahan gambar */
  maju(dt, main) { if ((this.t -= dt) < 0) { this.t = main ? JEDA : .2; this.cari(); } if (!this.sisa || main && (!this.sejajar || ++this.sela % 4)) return; this.siapkan(main ? 1 : 2); }
}
