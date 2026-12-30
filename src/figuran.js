// Figuran: orang yang diam di satu tempat. Duduk di kereta, bekerja di meja, berdiri di belakang kasir, atau mengobrol di plaza.
// Badannya dipahat sekali di pekerja latar, posenya dipanggang, lalu digambar ber-instance; warna baju dan kulitnya dari benih tiap orang.
import * as THREE from 'three';
import { std } from './shared.js';
import { patung } from './tubuh.js';
import { pahat } from './pahat.js';
import { ringkas } from './bayang.js';
const V3 = THREE.Vector3;
const DASAR = { janggut: 'bersih', kacamata: 'tanpa', bawahan: 'panjang', bawaan: 'kosong' };
const BADAN = [{ ...DASAR, sosok: 'pria', rambut: 'pendek', atasan: 'kemeja' }, { ...DASAR, sosok: 'wanita', rambut: 'kerudung', atasan: 'tunik' }, { ...DASAR, sosok: 'pria', rambut: 'ikal', atasan: 'jaket' }, { ...DASAR, sosok: 'wanita', rambut: 'panjang', atasan: 'kemeja' }];
/** pose: [nomor badan, isian gaya() di tubuh.js]. Yang duduk menapak di y = .27, jadi ditaruh .27 lebih rendah dari lantai */
export const POSE = {
  duduk: [0, { sit: 1, pangku: 1, dongak: .12 }], dudukW: [1, { sit: 1, pangku: 1, dongak: .12 }], ketik: [2, { sit: 1, pangku: 1, meja: 1, dongak: .16 }], ketikW: [3, { sit: 1, pangku: 1, meja: 1, dongak: .16 }],
  berdiri: [2, { bibit: .3, dongak: .1 }], berdiriW: [3, { bibit: .7, dongak: .06 }], layan: [0, { bibit: .5, layan: 1, dongak: .08 }], layanW: [1, { bibit: .2, layan: 1, dongak: .08 }],
  ngobrol: [0, { bibit: .9, toleh: .3, layan: .55 }], ngobrolW: [1, { bibit: .4, toleh: -.3 }], lihat: [3, { bibit: .1, film: 1 }], lambai: [2, { bibit: .6, wave: 1 }],
};
export const DUDUK = { duduk: 1, dudukW: 1, ketik: 1, ketikW: 1 };
/** acak tetap 0..1 dari dua angka */
export const acak = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

const WARNA = 'vec3 plh(float a){return a<.14?vec3(.62,.63,.62):a<.28?vec3(.05,.10,.24):a<.40?vec3(.30,.05,.06):a<.52?vec3(.08,.20,.14):a<.64?vec3(.42,.34,.22):a<.76?vec3(.10,.10,.11):a<.88?vec3(.34,.42,.52):vec3(.22,.34,.27);}';
export class Figuran {
  /** n: paling banyak orang tiap pose; adegan: tempat menggambarnya; D: kehalusan badan (kosong = menurut kualitas); kasar: ukuran penyederhanaan untuk yang jauh */
  constructor(env, adegan, n = 48, bayang = false, D = 0, kasar = 0) { this.D = D; this.kasar = kasar; this.env = env; this.adegan = adegan; this.n = n; this.bayang = bayang; this.K = {}; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(0, 0, 0, 'YXZ'); this.s = new V3(); this.v = new V3(); }
  bahan() {
    return Figuran.bh ||= std({ roughness: .85 }, { key: 'figuran', vp: 'attribute float aB;attribute vec3 aL;attribute vec4 aI;varying float vB;varying vec3 vL;flat varying vec4 vI;', vt: 'vB=aB;vL=aL;vI=aI;{float g=smoothstep(.55,1.55,position.y),b=aI.x*41.+aI.y*17.;transformed.x+=sin(uTime*(.8+.5*aI.x)+b)*.014*g;transformed.z+=sin(uTime*(.6+.4*aI.y)+b*1.7)*.012*g;transformed.y+=sin(uTime*(1.6+aI.x)+b)*.035*smoothstep(.17,.34,position.z)*smoothstep(.92,1.02,position.y)*step(position.y,1.38);}', fp: 'varying float vB;varying vec3 vL;flat varying vec4 vI;' + WARNA,
      /* semua figuran berlengan panjang: kulit lengan yang tembus kain diwarnai seperti bajunya, begitu juga kepala di balik hijab */ fc: 'int k=int(floor(vB+.5));if(k==0&&vL.y>.885&&vL.y<1.38&&abs(vL.x)>.13)k=1;if(k==0&&vI.z>.5&&vL.y>1.34&&(vL.y>1.600||vL.z<.036))k=3;vec3 kl=mix(vec3(.60,.385,.265),vec3(.27,.145,.088),vI.w);diffuseColor.rgb=k==0||k==24?kl:k==1||k==19?plh(vI.x):k==3||k==7?(vI.z>.5?plh(fract(vI.z*7.3))*1.1:vec3(.018,.014,.012)):k==4?vec3(.03):k==6?vec3(.05,.035,.02):vI.y<.6?vec3(.035,.045,.08):vec3(.09,.085,.08);if(k==0&&vL.y>1.45&&vL.z>.03){vec3 c=diffuseColor.rgb;vec2 e=vec2(abs(vL.x)-.0305,vL.y-1.5665);c=mix(c,vec3(.022,.016,.013),smoothstep(1.2,.8,length(e/vec2(.0150,.0062)))*.88);c=mix(c,vec3(.02),smoothstep(1.2,.8,length((e-vec2(.002,.0175))/vec2(.018,.0040)))*.8);c=mix(c,c*vec3(.85,.42,.38),smoothstep(1.2,.8,length(vec2(vL.x,vL.y-1.4985)/vec2(.0225,.0068)))*.8);diffuseColor.rgb=c;}',
      fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(.14+.10*uNight);' });
  }
  /** pesan badan untuk pose p; tampil begitu pahatannya selesai */
  pesan(p) {
    if (this.K[p]) return this.K[p]; const q = this.K[p] = { m: null, i: 0, hijab: BADAN[POSE[p][0]].rambut === 'kerudung' }, D = this.D || (this.env.q.tower < 10 ? .075 : .15), jala = (Figuran.jala ||= {}), id = p + D + '|' + this.kasar;
    const pasang = (g0) => { const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(g0.index); const m = q.m = new THREE.InstancedMesh(g, this.bahan(), this.n); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(this.n * 4), 4)); m.frustumCulled = false; m.castShadow = this.bayang && D > .1; m.receiveShadow = D > .1; m.visible = false; m.count = 0; this.adegan.add(m); }, siap = jala[id]; if (siap?.g) { pasang(siap.g); return q; }
    if (siap) { siap.tunggu.push(pasang); return q; } const j = jala[id] = { g: null, tunggu: [pasang] };
    pahat(BADAN[POSE[p][0]], D, (L) => { const a = patung(L, POSE[p][1]); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(Float32Array.from(a.l), 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(a.b.map(Math.floor), 1)); g.setIndex(a.i); if (this.kasar) g = ringkas(g, this.kasar, 'aB'); j.g = g; for (const f of j.tunggu) f(g); }); return q;
  }
  mulai() { for (const p in this.K) this.K[p].i = 0; }
  /** satu orang berpose p; a arah hadapnya, benih menentukan rupanya, k ukuran badan */
  taruh(p, x, y, z, a, benih, k = 1) {
    const q = this.pesan(p); if (!q.m || q.i >= this.n) return; const o = q.i++; this.M.compose(this.v.set(x, DUDUK[p] ? y - .27 * k : y, z), this.Q.setFromEuler(this.E.set(0, a, 0)), this.s.set(k, k, k)); q.m.setMatrixAt(o, this.M); q.m.geometry.attributes.aI.setXYZW(o, acak(benih, 1), acak(benih, 2), q.hijab ? .5 + acak(benih, 3) * .5 : acak(benih, 3) * .49, acak(benih, 4));
  }
  selesai() { for (const p in this.K) { const q = this.K[p]; if (!q.m) continue; q.m.count = q.i; q.m.visible = q.i > 0; if (q.i) { q.m.instanceMatrix.needsUpdate = true; q.m.geometry.attributes.aI.needsUpdate = true; } } }
  sembunyi() { for (const p in this.K) if (this.K[p].m) this.K[p].m.visible = false; }
}
