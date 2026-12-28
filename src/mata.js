// Mata yang menyesuaikan terang: terang rata-rata gambar diukur tiap frame, disaring perlahan, lalu dipakai penggabung akhir (mFin di env.js).
// Gang, kolong, dan sisi teduh pelan-pelan terbaca, pemandangan yang silau meredup, dan biru di tempat teduh sedikit dinetralkan seperti pada kamera.
// Kilat jurus dan ledakan diredam seketika, tidak menunggu saringan. Jangkauannya dibatasi supaya suasana siang, senja, dan malam tetap terasa.
import * as THREE from 'three';
import { U, lerp } from './shared.js';

const N = 16;
/** kisi N x N: r = rata-rata log2 terang, g dan b = bagian merah dan biru dibanding terangnya; 16 contoh tiap kotak */
const UKUR = /* glsl */`varying vec2 vUv;uniform sampler2D t,tP;uniform float uAsap;
  void main(){float a=0.;vec3 w=vec3(0.);vec4 q=uAsap>.5?texture2D(tP,vUv):vec4(0.);for(int i=0;i<16;i++){vec2 o=(vec2(float(i%4),float(i/4))-1.5)/${N * 4}.;vec3 c=texture2D(t,vUv+o).rgb*(1.-q.a)+q.rgb;float l=dot(c,vec3(.25,.65,.10));if(!(l>.001)){a-=9.966;w+=vec3(1.);continue;}a+=log2(min(l,24.));w+=clamp(c/l,0.,3.);}gl_FragColor=vec4(a/16.,w.r/16.,w.b/16.,1.);}`;
/** satu titik: rata-rata berbobot (tengah dan bawah layar lebih penting daripada langit), didekati perlahan dari nilai sebelumnya; k.x laju ke terang, k.y laju ke gelap */
const SARING = /* glsl */`uniform sampler2D t,p;uniform vec2 k;
  void main(){vec3 s=vec3(0.);float w=0.;for(int j=0;j<${N};j++)for(int i=0;i<${N};i++){vec2 c=((vec2(float(i),float(j))+.5)/${N}.-vec2(.5,.40))*vec2(1.5,2.);float q=exp(-dot(c,c)*1.7)+.05;s+=texelFetch(t,ivec2(i,j),0).rgb*q;w+=q;}
    s/=w;vec4 a=texelFetch(p,ivec2(0),0);gl_FragColor=vec4(mix(a.r,s.r,s.r>a.r?k.x:k.y),mix(a.gb,s.gb,k.y),s.r);}`;
/** dipakai di shader penggabung: pengali warna. e.a = terang gambar saat ini juga; kilat ledakan yang memutihkan layar langsung diredam (s) supaya bentuknya tetap terlihat dan mata tidak silau. uMata = (terang acuan, kepekaan, batas redup, batas terang) dalam log2; uPutih = kuat penetral warna */
export const MATA = /* glsl */`uniform sampler2D tE;uniform vec4 uMata;uniform float uPutih;
  vec3 mata(){if(uMata.y<=0.)return vec3(1.);vec4 e=texelFetch(tE,ivec2(0),0);vec2 w=clamp(pow(max(e.gb,vec2(.2)),vec2(-uPutih)),vec2(.94,.86),vec2(1.12,1.06));float s=clamp((e.a-uMata.x-1.1)*.95,0.,3.);return exp2(clamp((uMata.x-e.r)*uMata.y,uMata.z,uMata.w)-s)*vec3(w.x,1.,w.y);}`;

export class Mata {
  /** M = pembuat bahan layar penuh dari env.js, as = uniform lapisan debu (asap.js) */
  constructor(M, as) {
    const rt = (n) => new THREE.WebGLRenderTarget(n, n, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
    this.a = rt(N); this.b = [rt(1), rt(1)]; this.i = 0; this.dt = 0; this.baru = 1; this.peka = .6; this.redup = -.42; this.naik = [1.25, .35]; this.c = new THREE.Vector3();
    this.u = { tE: { value: null }, uMata: { value: new THREE.Vector4() }, uPutih: { value: 0 } };
    this.mU = M({ t: { value: null }, tP: as.tP, uAsap: as.uAsap }, UKUR); this.mS = M({ t: { value: this.a.texture }, p: { value: null }, k: { value: new THREE.Vector2() } }, SARING);
  }
  /** ukur gambar yang baru selesai; acuan = log2 terang yang dianggap wajar untuk jam sekarang */
  ukur(env, acuan) {
    const m = this.u.uMata.value, c = env.cam.position, nt = U.uNight.value; if (env.scene !== env.kota?.parent || U.uShow.value > .5 || U.uUnder.value) { m.y = 0; this.baru = 1; this.dt = 0; return; }
    if (this.c.distanceToSquared(c) > 6400) this.baru = 1; this.c.copy(c); const k = this.mS.uniforms.k.value, dt = this.dt; this.dt = 0; if (this.baru) k.set(1, 1); else k.set(1 - Math.exp(-2.8 * dt), 1 - Math.exp(-1.2 * dt)); this.baru = 0;
    this.mU.uniforms.t.value = env.rt.texture; env.pass(this.mU, this.a); this.mS.uniforms.p.value = this.b[this.i].texture; this.i = 1 - this.i; env.pass(this.mS, this.b[this.i]); this.u.tE.value = this.b[this.i].texture;
    m.set(acuan, this.peka * (1 - .35 * nt), this.redup, lerp(this.naik[0], this.naik[1], nt)); this.u.uPutih.value = .6 * (1 - nt) * (1 - (env.kelam || 0));
  }
}
