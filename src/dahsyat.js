// Ledakan besar bersama untuk semua jurus: bola api bergulung, kubah tekanan, tiang cahaya, tanah terbelah, dan ledakan susulan, dengan gaya khas tiap karakter.
// Semua jurus lewat P.hit(), dan P.hit() memanggil kena() di sini. Besarnya mengikuti jari-jari dan kekuatan jurusnya: tingkat 1 kecil, 2 besar, 3 puncak.
import * as THREE from 'three';
import { U, UNI, NOISE, SEA, rnd, clamp, sstep } from './shared.js';
import { derau3 } from './awan.js';
import { FIRE, SPARK, SMOKE, KILAT, UAP, DUST } from './fx.js';
const V3 = THREE.Vector3, PI = Math.PI;
/** warna inti dan gaya tiap karakter */
export const GAYA = {
  dewa: [[1.9, .74, .15], 'api'], nika: [[.63, .18, 1.5], 'laser'], macan: [[.30, 1.5, 1.15], 'petir'], gatot: [[1.7, 1.0, .28], 'emas'], karvanth: [[1.9, .72, .16], 'api'], suluhan: [[1.8, 1.35, .62], 'cahaya'], cakrabayu: [[.42, .95, 1.9], 'angin'], kalageni: [[1.9, .50, .10], 'lahar'], nawasena: [[1.7, .82, .34], 'emas'],
  guntur: [[.62, .92, 2.0], 'petir'], lintang: [[1.9, .80, .22], 'petir'], waluku: [[.45, .95, 1.9], 'cahaya'], orang: [[1.6, .80, .30], 'api'],
};
const bahan = (u, o) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, transparent: true, depthWrite: false, ...o });
export class Dahsyat {
  constructor(env, fx) {
    this.env = env; this.fx = fx; this.rend = fx.k < .5; this.t2 = this.t3 = this.t1 = 0; this.L = []; const sc = env.scene, baru = (n, g, m) => Array.from({ length: n }, () => { const q = new THREE.Mesh(g, m()); q.visible = false; q.frustumCulled = false; sc.add(q); return q; });
    env.r.initTexture(derau3()); // dikirim ke GPU saat memuat, supaya jurus pertama tidak tersentak
    // bola api: permukaan bergulung yang mendingin dari putih, jingga, sampai asap hitam, lalu terurai
    const bola = () => bahan({ uA: { value: 0 }, uC: { value: new THREE.Color() }, uS: { value: 0 }, tN: { value: derau3() } }, { vertexShader: UNI + `precision highp sampler3D;uniform sampler3D tN;uniform float uA,uS;varying vec3 vP,vN,vV;varying float vD;void main(){vec3 n=normalize(position);float a=textureLod(tN,n*.24+uS+vec3(0.,-uTime*.045,0.),0.).r,b=textureLod(tN,n*.62+uS*1.7+vec3(0.,-uTime*.09,0.),0.).r;vD=a*.68+b*.32;vec3 p=n*(.62+.72*vD);p.y*=1.+.18*uA;vP=n;vec4 m=modelViewMatrix*vec4(p,1.);vV=-m.xyz;vN=normalMatrix*n;gl_Position=projectionMatrix*m;}`,
      fragmentShader: UNI + NOISE + `precision highp sampler3D;uniform sampler3D tN;uniform float uA,uS;uniform vec3 uC;varying vec3 vP,vN,vV;varying float vD;void main(){float f=max(dot(normalize(vN),normalize(vV)),0.),c=texture(tN,vP*1.25+uS*2.3+vec3(0.,-uTime*.13,0.)).g,d=texture(tN,vP*3.1+uS+vec3(0.,-uTime*.2,0.)).g,h=vD*.62+c*.26+d*.18,s=smoothstep(0.,1.,uA),pn=clamp((h-.30-s*.62)*2.7+.55*(1.-s),0.,1.3);
        vec3 k=mix(vec3(.050,.042,.040)*(.6+1.1*h),uC*.55,smoothstep(.04,.34,pn));k=mix(k,uC*2.1+vec3(.22,.08,0.),smoothstep(.28,.68,pn));k=mix(k,uC*2.1+vec3(2.1,1.85,1.5),smoothstep(.74,1.16,pn)*(1.-s*.7));float a=smoothstep(.02,.42,f+.24*(h-.5))*smoothstep(s*1.16-.30,s*1.16-.04,h+.16*(1.-s));gl_FragColor=vec4(k,a*smoothstep(1.,.82,uA));}` });
    this.B = baru(this.rend ? 4 : 8, new THREE.IcosahedronGeometry(1, this.rend ? 12 : 22), bola); for (const q of this.B) q.renderOrder = 21;
    // kubah tekanan: selaput tipis bercahaya di tepinya, berurat, membesar lalu hilang
    this.K = baru(this.rend ? 3 : 5, new THREE.SphereGeometry(1, 48, 20, 0, 2 * PI, 0, PI * .54), () => bahan({ uA: { value: 0 }, uC: { value: new THREE.Color() } }, { side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;vN=normalMatrix*position;gl_Position=projectionMatrix*m;}', fragmentShader: UNI + NOISE + 'uniform float uA;uniform vec3 uC;varying vec3 vN,vV,vP;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV))),n=texture2D(uNoise,vP.xz*.55+vP.y*.4+uTime*.05).r,u=smoothstep(.035,.0,abs(n-.5)),b=pow(1.-uA,1.7);gl_FragColor=vec4(uC*(pow(clamp(f,0.,1.),3.2)*1.5+u*.35+smoothstep(.10,.0,vP.y)*1.4)*b,1.);}' })); for (const q of this.K) q.renderOrder = 18;
    // tiang cahaya dari titik hantam ke langit
    const tg = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, .5, 0); this.T = baru(this.rend ? 4 : 7, tg, () => bahan({ uA: { value: 0 }, uC: { value: new THREE.Color() } }, { side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vN,vV;varying float vY;void main(){vY=position.y;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;vN=(modelViewMatrix*vec4(position.x,0.,position.z,0.)).xyz;gl_Position=projectionMatrix*m;}', fragmentShader: UNI + 'uniform float uA;uniform vec3 uC;varying vec3 vN,vV;varying float vY;void main(){vec3 v=normalize(vV);float f=abs(dot(normalize(vN),v))/max(.2,sqrt(1.-v.y*v.y)),n=texture2D(uNoise,vec2(atan(vN.x,vN.z)*.16,vY*1.3-uTime*1.9)).r;gl_FragColor=vec4((uC*pow(clamp(f,0.,1.),2.2)*(.7+1.1*n)+vec3(2.6)*min(1.,dot(uC,vec3(.36)))*pow(clamp(f,0.,1.),12.))*pow(1.-clamp(vY,0.,1.),1.4)*pow(1.-uA,1.4),1.);}' })); for (const q of this.T) q.renderOrder = 18;
  }
  ambil(L) { return L.find((q) => !q.visible) || L.reduce((a, b) => (b.u0 < a.u0 ? b : a)); }
  nyala(q, x, y, z, c, T, f, redam) { q.visible = true; q.position.set(x, y, z); q.u0 = 0; q.T = T; q.f = f; q.material.uniforms.uC.value.setRGB(...c); if (redam) q.material.uniforms.uC.value.multiplyScalar(clamp(this.env.cam.position.distanceTo(q.position) / redam, .14, 1)); q.material.uniforms.uA.value = 0; f(q, 0); if (!this.L.includes(q)) this.L.push(q); return q; }
  bola(p, r, c, T = 1.25, tunda = 0) { if (tunda) return this.nanti(tunda, () => this.bola(p, r, c, T)); const q = this.ambil(this.B); q.material.uniforms.uS.value = Math.random() * 9; q.rotation.y = rnd(6.28); return this.nyala(q, p.x, p.y, p.z, c, T, (m, k) => { m.scale.setScalar(r * (.42 + .98 * (1 - (1 - k) ** 3))); m.position.y = p.y + r * .75 * k * k; }); }
  kubah(p, R, c, T = .75) { return this.nyala(this.ambil(this.K), p.x, p.y, p.z, c, T, (m, k) => m.scale.setScalar(Math.max(.1, R * (1 - (1 - k) ** 2.4))), 34); }
  tiang(p, w, H, c, T = .8) { return this.nyala(this.ambil(this.T), p.x, p.y, p.z, c, T, (m, k) => m.scale.set(w * (.35 + .9 * sstep(0, .18, k)) * (1 - .55 * k), H, w * (.35 + .9 * sstep(0, .18, k)) * (1 - .55 * k)), 60); }
  nanti(t, f) { (this.Q ||= []).push([t, f]); }
  update(dt) {
    this.t1 -= dt; this.t2 -= dt; this.t3 -= dt; if (this.Q?.length) { const L = []; this.Q = this.Q.filter((q) => (q[0] -= dt) > 0 || (L.push(q[1]), false)); for (const f of L) f(); }
    if (this.L.length) this.L = this.L.filter((q) => { q.u0 += dt; const k = q.u0 / q.T; if (k >= 1) { q.visible = false; return false; } q.material.uniforms.uA.value = k; q.f(q, k); return true; });
  }
  bersih() { for (const q of this.L) q.visible = false; this.L.length = 0; this.Q = []; }
  /** tingkat ledakan menurut jari-jari r dan kekuatan k */
  tingkat(r, k) { const W = r * Math.min(k, 2.2); return W >= 17 ? 3 : r >= 8.4 || W >= 9 ? 2 : W >= 4.6 ? 1 : 0; }
  /** pukulan biasa: kilat kecil, percikan, dan debu di titik hantam, tanpa bola api */
  ringan(p, r, c, P) { const fx = this.fx, { x, y, z } = p, dk = clamp((p.distanceTo(this.env.cam.position) - r * .8) / 75, P?.manusia ? .06 : .16, 1); if (this.t1 > 0) return NAIK[1]; this.t1 = .07; fx.add(KILAT, x, y, z, 0, 0, 0, .09, r * .32, r * .75, ...c.map((v) => Math.min(1.2, v)), .5 * dk); fx.sparks(x, y, z, 9, r * 2.6, c); return NAIK[1]; }
  /** jurus mengenai sesuatu di p. t karakter; besar 1 pukulan biasa, 2 tembakan biasa, 3 jurus; mengembalikan pengali [jari-jari, kekuatan] supaya daya rusaknya ikut naik. P kosong berarti ledakan milik pemain lain */
  kena(p, r, k, t, P, besar = 3) {
    const m = besar < 3 ? .58 : 1, n = Math.min(this.tingkat(r, k), besar < 3 ? 2 : 3); if (!n) return NAIK[0]; const [c, g] = GAYA[t] || GAYA.macan; if (besar < 2) return this.ringan(p, r, c, P); const fx = this.fx, { x, y, z } = p, gy = fx.gnd ? fx.gnd(x, z) : 0, low = y < gy + r * 1.6, d = p.distanceTo(this.env.cam.position), dk = clamp((d - r * .8) / 75, P?.manusia ? .06 : .16, 1) /* dekat kamera: cahayanya diredam supaya bentuk ledakannya tetap terlihat */, h = P?.sfx, goy = (v) => { if (P) P.shake = Math.max(P.shake, v / (1 + d / 130)); };
    if (n === 1) { if (this.t1 > 0) return NAIK[1]; this.t1 = .07; fx.add(KILAT, x, y, z, 0, 0, 0, .13, r * 1.1, r * 2, ...c.map((v) => Math.min(1.3, v)), .7 * dk); fx.sparks(x, y, z, 14, r * 4.5, c); for (let i = fx.n(2); i--;) fx.lontar(x, y, z, r * rnd(2, 3.6), r * .10); return NAIK[1]; }
    if (this.t2 > 0) return NAIK[n]; this.t2 = n > 2 ? .22 : .15; const R = Math.min(r * m * (n > 2 ? 1.5 : 1.15), Math.max(2.2, d * .55)); // kamera tidak pernah berada di dalam bola apinya
    this.bola(new V3(x, Math.max(y, gy + R * .3), z), R, c, n > 2 ? 1.6 : 1.1); fx.add(KILAT, x, y, z, 0, 0, 0, .15, R * 1.3, R * (1.5 + 1.7 * dk), ...c.map((v) => Math.min(1.3, v * .7 + .2)), .75 * dk); if (m === 1) fx.wave(x, Math.max(gy, y - 3), z, R * 3.4, c, .55); fx.sparks(x, y, z, 26 * m, R * 4, c); for (let i = fx.n(n > 2 ? 9 : m < 1 ? 2 : 5); i--;) fx.lontar(x, y, z, R * rnd(1.8, 3.6), R * .12); fx.chunks(x, y + 1, z, n > 2 ? 26 : 14 * m, R * 2.4, n > 2 ? 2.1 : 1.5); this.env.boom(p, (n > 2 ? .95 : .55) * m * m * dk * (P?.manusia ? .45 : 1), c.map((v) => Math.min(1.2, v))); if (m === 1) this.env.shock(p.clone(), R * (n > 2 ? 1.5 : .9)); goy(n > 2 ? 1.5 : m < 1 ? .32 : .75);
    if (low && gy > SEA - .4) { fx.cincin(x, gy + .4, z, R * 3.2, 1.3 * m); if (this.t3 <= 0 || n > 2) fx.retakan(x, gy, z, R * .95, { w: c.map((v) => v * .55), k: 1 }); } else if (low) fx.splash(x, z, R * 1.5, 1.4);
    if (m === 1) this.gaya(g, c, new V3(x, y, z), gy, R, n, P, dk); h?.play('boom', d * .6, n > 2 ? 1.2 : .7 * m);
    if (g !== 'laser' && n > 2 && this.t3 <= 0) { this.t3 = .55; this.puncak(p, R, c, gy, low, P); } return NAIK[n];
  }
  /** hantaman pamungkas: kubah, tiang cahaya, tanah terbelah ke segala arah, ledakan susulan, dan asap yang membubung */
  puncak(p, R, c, gy, low, P) {
    const fx = this.fx, { x, y, z } = p, d = p.distanceTo(this.env.cam.position), dr = new V3(x, Math.max(gy, SEA), z); this.kubah(dr, R * 4.4, c, .85); this.tiang(dr, R * .55, 300, c, .95); fx.wave(x, dr.y, z, R * 6.5, c, .9); P?.sfx?.play('meriam', d * .5, .9); P?.sfx?.play('rekah', d * .5, .7);
    if (low && gy > SEA - .4) { const a0 = rnd(6.28), m = this.rend ? 3 : 5; for (let i = 0; i < m; i++) { const a = a0 + (i + rnd(-.2, .2)) / m * 2 * PI; fx.belah?.(x + Math.cos(a) * R * .5, z + Math.sin(a) * R * .5, a, R * rnd(1.8, 2.8), { w: c.map((v) => v * .6), k: .9, s: clamp(R * .32, 3, 9), v: 90 }); } }
    for (let i = 0; i < (this.rend ? 3 : 6); i++) { const a = rnd(6.28), q = R * rnd(.9, 1.9), X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q, Y = Math.max(fx.gnd ? fx.gnd(X, Z) : 0, SEA) + rnd(1, R * .5), w = R * rnd(.35, .6); this.nanti(.12 + i * .09 + rnd(.05), () => { const o = new V3(X, Y, Z); this.bola(o, w, c, .9); fx.sparks(X, Y, Z, 14, w * 5, c); fx.chunks(X, Y, Z, 6, w * 3, 1.2); P?.sfx?.play('boom', o.distanceTo(this.env.cam.position), .5); }); }
    for (let i = fx.n(16); i--;) { const a = rnd(6.28), v = rnd(R * .15, R * .5), g = rnd(.07, .14); fx.add(SMOKE, x + Math.cos(a) * R * .4, y + rnd(R * .5), z + Math.sin(a) * R * .4, Math.cos(a) * v, R * rnd(.55, 1.25), Math.sin(a) * v, rnd(6, 11), R * .45, R * rnd(1.6, 2.7), g, g * .94, g * .90, .85, rnd(.15, .7)); }
  }
  /** ciri khas: petir, emas, api, cahaya, angin, atau lahar */
  gaya(g, c, p, gy, R, n, P, dk) {
    const fx = this.fx, { x, y, z } = p, m = n > 2 ? 7 : 3, tanah = (a, r) => { const X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; return new V3(X, Math.max(fx.gnd ? fx.gnd(X, Z) : 0, SEA) + .3, Z); };
    if (g === 'petir') { const a0 = rnd(6.28); for (let i = 0; i < m; i++) fx.petir(p, tanah(a0 + i / m * 2 * PI + rnd(-.3, .3), R * rnd(1.2, 2.4)), c, n > 2 ? 3 : 1.6); if (n > 2) fx.petir(new V3(x + rnd(-40, 40), y + 320, z + rnd(-40, 40)), p, c, 10); }
    else if (g === 'emas') { this.tiang(new V3(x, Math.max(gy, SEA), z), R * .34, n > 2 ? 220 : 90, c, .7); for (let i = fx.n(m * 5); i--;) { const a = rnd(6.28), v = R * rnd(1, 2.6); fx.add(SPARK, x, y, z, Math.cos(a) * v, R * rnd(1.4, 4), Math.sin(a) * v, rnd(.8, 1.9), .55, .08, ...c, 1); } }
    else if (g === 'api') { fx.fire(x, y, z, R * .8, (n > 2 ? 2 : 1) * (.35 + .65 * dk)); for (let i = fx.n(m * 4); i--;) { const a = rnd(6.28), q = R * rnd(.3, 1.3); fx.add(FIRE, x + Math.cos(a) * q, Math.max(gy, SEA) + 1, z + Math.sin(a) * q, rnd(-2, 2), R * rnd(.8, 2.1), rnd(-2, 2), rnd(.6, 1.3), R * .16, R * rnd(.3, .55), 1, .9, .8, 1, rnd(.25)); } }
    else if (g === 'cahaya') { for (let i = 0; i < (n > 2 ? 4 : 2); i++) { const q = tanah(rnd(6.28), i ? R * rnd(.6, 1.5) : 0); this.nanti(i * .07, () => this.tiang(q, R * .22, 240, c, .7)); } for (let i = fx.n(m * 4); i--;) { const a = rnd(6.28), e = rnd(-.2, 1.4), v = R * rnd(2, 5); fx.add(SPARK, x, y, z, Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v, rnd(.3, .8), .7, .06, ...c, 1); } }
    else if (g === 'angin') { for (let i = fx.n(m * 9); i--;) { const a = rnd(6.28), q = R * rnd(.4, 1.3), v = R * rnd(1.6, 3), s = rnd() < .5; fx.add(s ? UAP : DUST, x + Math.cos(a) * q, Math.max(gy, SEA) + rnd(R * 1.4), z + Math.sin(a) * q, -Math.sin(a) * v + Math.cos(a) * v * .35, R * rnd(.5, 1.7), Math.cos(a) * v + Math.sin(a) * v * .35, rnd(.8, 1.9), R * .12, R * rnd(.4, .8), ...(s ? [.82, .92, 1.1] : [.62, .60, .56]), .5); } this.kubah(new V3(x, Math.max(gy, SEA), z), R * 2.4, c, .5); }
    else if (g === 'lahar') { for (let i = fx.n(m * 2); i--;) fx.lontar(x, y + 1, z, R * rnd(2.4, 4.6), R * .16); for (let i = fx.n(m * 6); i--;) { const a = rnd(6.28), v = R * rnd(.3, 1); fx.add(FIRE, x, y, z, Math.cos(a) * v, R * rnd(1.6, 3.4), Math.sin(a) * v, rnd(.7, 1.5), R * .14, R * rnd(.22, .5), 1, .75, .55, 1, rnd(.15)); } }
  }
  /** ancang-ancang jurus besar: aura menyala di kaki, tanah retak, serpihan terangkat */
  siap(P, besar) {
    if (P.type === 'nika') return; // NIKA mengisi tenaga langsung di ujung laras.
    const [c, g] = GAYA[P.type] || GAYA.macan, fx = this.fx, p = P.pos, s = P.manusia ? .34 : 1, gy = Math.max(P.floor ?? 0, SEA), dr = new V3(p.x, p.y < gy + 3 ? gy : p.y, p.z); fx.wave(dr.x, dr.y, dr.z, (besar ? 40 : 28) * s, c, .6); this.kubah(dr, (besar ? 19 : 14) * s, c, .5); if (besar && !P.manusia) this.tiang(dr, 3.4, 160, c, .7); P.env.boom(new V3(p.x, p.y + 6 * s, p.z), P.manusia ? .035 : .32, c.map((v) => Math.min(1.2, v)));
    for (let i = fx.n(besar ? 34 : 18); i--;) { const a = rnd(6.28), q = rnd(5, 15) * s; fx.add(SPARK, p.x + Math.cos(a) * q, dr.y + rnd(1), p.z + Math.sin(a) * q, -Math.cos(a) * 5 * s, rnd(9, 26) * s, -Math.sin(a) * 5 * s, rnd(.5, 1.2), .42 * Math.max(s, .4), .06, ...c, 1); } if (P.mode === 'ground' && !P.roofed) { fx.retakan(dr.x, dr.y, dr.z, 9 * s, { w: c.map((v) => v * .5), k: .9 }); fx.chunks(dr.x, dr.y + .5, dr.z, 14, 15 * Math.max(s, .5), 1.1 * Math.max(s, .4)); fx.cincin(dr.x, dr.y + .3, dr.z, 20 * s, .9); } if (g === 'petir') for (let i = 0; i < 4; i++) { const a = rnd(6.28), q = 13 * s; fx.petir(new V3(p.x, p.y + 9 * s, p.z), new V3(p.x + Math.cos(a) * q, dr.y + .2, p.z + Math.sin(a) * q), c, 1.8 * Math.max(s, .4)); } P.sfx.play('isi', 0, .45); P.shake = Math.max(P.shake, .5);
  }
}
/** pengali [jari-jari, kekuatan] tiap tingkat */
const NAIK = [[1, 1], [1.1, 1.2], [1.26, 1.45], [1.42, 1.75]];
