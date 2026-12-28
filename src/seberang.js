// Jakarta di seberang: kota dari Bumi satunya, menggantung terbalik di atas kota kita dan bisa didatangi.
// Kotanya digambar dua kali tiap bingkai. Yang di atas memakai kamera yang dicerminkan pada bidang di antara dua dunia.
import * as THREE from 'three';
import { U, clamp, damp, lerp, sstep, rnd } from './shared.js';

const V3 = THREE.Vector3, PI = Math.PI, halus = (x) => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
export class Seberang {
  constructor(G) {
    this.G = G; this.on = 0; this.sem = 0; this.H = 7000; this.k = 0; this.cv = 0; this.rol = 0; this.jeda = 0; this.pt = 0; this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.M = new THREE.Matrix4(); this.sim = []; G.env.lawan = this;
    const g = new THREE.CircleGeometry(27000, 72).rotateX(PI / 2), m = this.mat = new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uHor: U.uHor, uK: { value: 0 }, uE: { value: 0 }, uC: { value: new THREE.Vector2() }, uR: { value: new THREE.Vector4(0, 0, -99, 0) } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float uTime,uK,uE;uniform vec2 uC;uniform vec4 uR;uniform vec3 uHor;uniform sampler2D uNoise;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float aw(vec2 q,out float n1,out float n2){n1=texture2D(uNoise,q/9200.+uTime*.0014).r;n2=texture2D(uNoise,q/2700.-uTime*.0040+n1*.13).g;float n3=texture2D(uNoise,q/860.+n2*.11+uTime*.003).r,n4=texture2D(uNoise,q/240.+n3*.1).g;return n1*.40+n2*.31+n3*.19+n4*.10;}
      void main(){vec2 q=w.xz-uC;float l=length(q),a=2.4*exp(-l/2700.)+uTime*.012,c=cos(a),s=sin(a),h0=abs(cameraPosition.y-w.y),r=length(w-cameraPosition),el=h0/r;vec2 v=mat2(c,-s,s,c)*q;float n1,n2,m1,m2,n=aw(v,n1,n2),e=aw(v+vec2(160.,90.),m1,m2);
        float th=mix(.80,.16,uK),al=smoothstep(th,th+.17,n)*smoothstep(10.,190.,h0)*smoothstep(.012,.05,el);float rl=clamp(.5+(n-e)*5.5,0.,1.);
        vec3 k=mix(uHor*.22+vec3(.010,.006,.010),uHor*1.5+vec3(.16,.055,.035),rl*smoothstep(.30,.70,n));vec2 id=floor(v/1500.);float hp=h(id+floor(uTime*.8)),kl=step(.90,hp)*step(.42,h(vec2(floor(uTime*9.),hp*77.)));k+=vec3(1.6,1.1,1.7)*kl*exp(-dot(fract(v/1500.)-.5,fract(v/1500.)-.5)*12.)*(.3+n2);k+=vec3(1.4,.50,.22)*exp(-abs(n-th-.045)*46.)*smoothstep(1.,.55,uK)*smoothstep(.10,.3,uK);
        // selaput di antara dua dunia: menyala di dekat orang yang mendekatinya
        float d=length(w.xz-uC),nr=exp(-d/(60.+h0*.55))*smoothstep(520.,40.,h0),g=pow(.5+.5*sin(d*.085-uTime*3.6+n2*7.),5.),f=pow(1.-abs(fract(n*9.+uTime*.05)-.5)*2.,14.);vec3 gl=mix(vec3(.25,.75,1.3),vec3(1.2,.42,1.1),.5+.5*sin(d*.012+n1*9.+uTime*.4))*(nr*(.16+g*.75+f*.9)+f*.030*smoothstep(.02,.2,el))*uE;
        float t=uTime-uR.z,R=t*420.,dr=length(w.xz-uR.xy);gl+=vec3(.8,1.1,1.6)*exp(-abs(dr-R)/(12.+t*26.))*exp(-t*1.1)*step(0.,t)*2.6;gl_FragColor=vec4(k*al+gl,al);}` });
    this.disk = new THREE.Mesh(g, m); this.disk.frustumCulled = false; this.disk.renderOrder = 4; this.disk.visible = false; G.env.scene.add(this.disk);
  }
  get dekat() { return this.on && this.k > .6 && this.H < 1700; }
  /** dipanggil simulasi tiap bingkai: jarak kedua kota, kejelasan kota 0..1, tebal awan 0..1 */
  atur(H, k, cv, E = 0) { this.H = H; this.k = k; this.cv = cv; this.on = k > .001 ? 1 : 0; this.E = E; this.habis = 0; }

  /** gambar dunia yang satunya dengan kamera cermin; dipanggil env.render setelah langit */
  gambar(r, c) {
    const { env, city: C, sea } = this.G, gl = r.getContext(), k = this.cam, S = this.sim, st = r.state, sm = r.shadowMap.autoUpdate, sn = r.shadowMap.needsUpdate; this.M.set(1, 0, 0, 0, 0, -1, 0, this.H, 0, 0, 1, 0, 0, 0, 0, 1);
    k.matrixWorld.multiplyMatrices(this.M, c.matrixWorld); k.matrixWorldInverse.multiplyMatrices(c.matrixWorldInverse, this.M); k.projectionMatrix.copy(c.projectionMatrix); k.projectionMatrixInverse.copy(c.projectionMatrixInverse); k.near = c.near; k.far = c.far; k.position.setFromMatrixPosition(k.matrixWorld);
    S.length = 0; for (const o of env.scene.children) { if (o === C.root || o.isLight || !o.isMesh && !o.isPoints && !o.isLine && !o.children.length) continue; S.push([o, o.visible]); o.visible = o === sea.mesh; }
    const jauh = k.position.y > (env.q.msaa > 2 ? 900 : 620), T = C.mTr.visible, L = C.mL.visible, hd = C.land?.g, hv = hd?.visible, F = U.uFogDen.value, A = C.bt, B = C.bl; if (jauh) { C.mTr.visible = C.mL.visible = C.mLj.visible = false; if (hd) hd.visible = false; }
    r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; U.uSem.value = this.sem ? 0 : 1; U.uLw.value = 1; const by = U.uBp.value, b0 = by[0].w, b1 = by[1].w, kp = U.uKp.value.w, at = U.uAtapP.value.w; by[0].w = by[1].w = U.uKp.value.w = U.uAtapP.value.w = 0; C.uP.value = C.uF.value = B; U.uFogDen.value = F * lerp(26, .36, Math.pow(this.k, .45)); const ei = env.scene.environmentIntensity, fi = env.fill.intensity; env.scene.environmentIntensity = U.uEnvI.value = ei * 1.7; env.fill.intensity = fi * 1.8;
    const ff = gl.frontFace, bf = gl.blitFramebuffer; gl.frontFace = (m) => ff.call(gl, m === gl.CW ? gl.CCW : gl.CW); gl.blitFramebuffer = () => {}; st.setFlipSided(true); st.setFlipSided(false);
    try { r.render(env.scene, k); } finally { delete gl.frontFace; delete gl.blitFramebuffer; st.setFlipSided(true); st.setFlipSided(false); r.shadowMap.autoUpdate = sm; r.shadowMap.needsUpdate = sn; U.uSem.value = this.sem; U.uLw.value = 0; by[0].w = b0; by[1].w = b1; U.uKp.value.w = kp; U.uAtapP.value.w = at; C.uP.value = C.uF.value = A; U.uFogDen.value = F; env.scene.environmentIntensity = U.uEnvI.value = ei; env.fill.intensity = fi; C.mTr.visible = T; C.mL.visible = C.mLj.visible = L; if (hd) hd.visible = hv; for (const [o, v] of S) o.visible = v; }
  }

  /** menembus selaput: atas jadi bawah */
  lewat() {
    const { P, env, city: C, fx, sfx, ui, traffic, ppl, bc } = this.G, c = P.cam, H = this.H; bc.batal(); this.sem ^= 1; C.semesta(this.sem); this.mat.uniforms.uR.value.set(P.pos.x, P.pos.z, U.uTime.value, 0); P.pos.y = Math.min(H - P.pos.y, H / 2 - 1.5); P.vel.y = -Math.abs(P.vel.y); if (c.t) c.t.y = H - c.t.y; c.pitch = clamp(-c.pitch, .1, .9); if (P.pit) P.pit = -Math.abs(P.pit); P.py = undefined; P.lepas(); P.q = null; if (P.stir?.sumber) { const o = P.stir; o.y = P.pos.y; o.vy = -Math.abs(o.vy || 0); o.pt = -Math.abs(o.pt || 0); }
    this.rol = PI * (Math.random() < .5 ? -1 : 1); this.jeda = 2.6; this.tahan = 1; env.silau = 1.1; env.silauL = 1.9; P.shake = Math.max(P.shake, 1); sfx.play('sonik', 0, .8); sfx.play('erang', 0, .7); fx.bersih(); traffic.cars = traffic.cars.filter((c) => c.st === 6); ppl.tenang(); document.body.classList.toggle('sem', !!this.sem); env.envT = -1; env.mark(); ui.simbar(); ui.toast(this.sem ? 'Jakarta di seberang' : 'Kembali ke Jakarta kita', this.sem ? 'Kota yang sama dari Bumi satunya. Kota kita sekarang ada di atasmu' : 'Kota di seberang masih ada di atasmu', 1); this.G.once?.('sem', 9999, () => {});
  }
  /** tombol U: diangkat menembus selaput lalu diturunkan di kota satunya */
  naik() {
    const { P, ui, sfx } = this.G; if (this.lf) return; if (!this.on) { ui.toast('Belum ada kota di seberang', 'Jalankan simulasi Incursion: Kota di seberang'); return; } if (!this.dekat) { ui.toast('Kotanya masih terlalu jauh', 'Tunggu sampai lebih dekat'); return; }
    this.G.ambil.lepas(); P.ride = false; this.lf = { f: 0, t: 0, y0: P.pos.y, T: 4.4, cp: P.cam.pitch, x: P.pos.x, z: P.pos.z }; sfx.play('erang', 0, .5); ui.toast(this.sem ? 'Pulang ke Jakarta kita' : 'Naik ke kota di seberang', '', 1);
  }
  angkat(dt) {
    const L = this.lf, { P, fx, city: C, env } = this.G, c = P.cam, M = this.H / 2; L.t += dt; const u = Math.min(1, L.t / L.T); P.vel.set(0, 0, 0); if (P.mode === 'ground' || P.mode === 'swim') P.mode = 'air'; P.airT = 0; P.aman = 1; if (P.laju) P.laju = Math.min(P.laju, 60); P.beamT = 0;
    if (!L.f) { const e = u * u * (3 - 2 * u), q = lerp(e, u * u * u, .55); P.pos.set(L.x, lerp(L.y0, M + 2, q), L.z); c.pitch = lerp(L.cp, -.62, sstep(0, .5, u)); if (u >= 1) { this.lewat(); const [x, z] = P.bebas(P.pos.x, P.pos.z); L.f = 1; L.t = 0; L.x0 = P.pos.x; L.z0 = P.pos.z; L.x = x; L.z = z; L.y0 = P.pos.y; L.y1 = P.kend === 'jet' ? 330 : P.kend === 'kapal' ? 210 : Math.max(C.ground(x, z), -3) + .15; L.T = 5.2; this.jeda = 9; } }
    else { const q = 1 - (1 - u) ** 2.6; P.pos.set(lerp(L.x0, L.x, sstep(0, .5, u)), lerp(L.y0, L.y1, q), lerp(L.z0, L.z, sstep(0, .5, u))); c.pitch = lerp(.72, .10, sstep(.35, 1, u)); if (u >= 1) { this.lf = null; this.jeda = 1.5; P.py = undefined; if (P.kend === 'jet') { P.laju = 110; P.pit = 0; } else if (!P.kend) fx.dust?.(P.pos.x, P.pos.y + .4, P.pos.z, P.manusia ? .6 : 3, .8); } }
    if (Math.random() < dt * 40) { const a = rnd(6.28), r = P.sp.r + rnd(1, 5); fx.add(2, P.pos.x + Math.cos(a) * r, P.pos.y + rnd(-6, 8), P.pos.z + Math.sin(a) * r, 0, L.f ? 30 : -30, 0, rnd(.4, .9), 0, rnd(.3, .8), .35, .85, 1.3, .8); } P.shake = Math.max(P.shake, .22); env.speedFx = .26 * Math.sin(u * PI);
  }
  /** kembalikan pemain ke dunia kita tanpa menunggu */
  pulang(diam) {
    this.lf = null; if (!this.sem) return; const { P, env, city: C, traffic, ppl, ui, sfx, fx } = this.G; this.sem = 0; C.semesta(0); document.body.classList.remove('sem'); fx.bersih(); traffic.cars = traffic.cars.filter((c) => c.st === 6); ppl.tenang(); env.silau = 1.3; env.silauL = .9; this.rol = 0; P.warp(P.pos.x, P.pos.z); P.cam.pitch = .12; env.envT = -1; env.mark(); ui.simbar(); if (!diam) { sfx.play('sonik', 0, .7); ui.toast('Kembali ke Jakarta kita', 'Bumi satunya menjauh', 1); }
  }
  /** hilangkan semuanya seketika */
  mati() { this.pulang(1); this.on = this.k = this.cv = this.E = 0; this.habis = 0; this.disk.visible = false; }
  update(dt) {
    const { P, env, bc, city: C, fx, sfx } = this.G, u = this.mat.uniforms; if (!this.on && !this.cv && !this.sem) { this.disk.visible = false; if (this.lf) this.lf = null; return; }
    if (!bc.aktif) { // simulasi selesai: kota menjauh ke balik awan
      if (this.sem) this.pulang(); this.lf = null; this.habis += dt; const h = this.habis; if (this.on) { this.H += dt * (300 + h * 1800); this.cv = Math.max(this.cv, sstep(.2, 2.2, h)); this.k = Math.min(this.k, 1 - sstep(.6, 2.6, h)); this.E = 0; if (h > 2.6) this.on = this.k = 0; } else { this.cv = 1 - sstep(2.6, 6.5, h); if (h > 6.5) this.cv = 0; }
    }
    this.jeda -= dt; if (this.lf) { if (this.on) this.angkat(dt); else this.lf = null; } else if (this.on && this.H < 5000) {
      const M = this.H / 2, tb = P.key.space; if (!tb) this.tahan = 0; if (this.jeda > 0 || this.tahan) { if (P.pos.y > M - 25) { P.pos.y = M - 25; P.vel.y = Math.min(0, P.vel.y); if (P.pit > 0) P.pit = -.05; } } else if (P.pos.y > M) this.lewat(); }
    if (this.rol) { this.rol = damp(this.rol, 0, 3.1, dt); if (Math.abs(this.rol) < .004) this.rol = 0; env.cam.rotateZ(this.rol); env.cam.updateMatrixWorld(); }
    const D = this.disk; D.visible = this.cv > .001 || this.E > .001; D.position.set(env.cam.position.x, this.on && this.cv < .97 ? Math.min(this.H / 2, 2600) : 2600, env.cam.position.z); u.uK.value = this.cv; u.uE.value = this.E; u.uC.value.set(P.pos.x, P.pos.z);
    // petir melompat di antara puncak menara kedua kota
    if (this.dekat && (this.pt -= dt) < 0) { this.pt = rnd(1.2, 4.2); const L = []; C.near(P.pos.x, P.pos.z, 1500, (t) => { const a = t.dead ? 0 : t.H, b = t.sem ? (t.lw?.dead ? 0 : t.H0) : this.sem ? t.H0 : t.H0 * t.kt; if (Math.max(a, b) > 150) L.push([t, a, b]); }); if (L.length) { const [t, a, b] = L[Math.random() * L.length | 0], y0 = Math.max(a, 4), y1 = this.H - Math.max(b, 4); if (y1 > y0 + 20) { const c = Math.random() < .5 ? [.55, .8, 1.3] : [1.1, .55, 1.2]; fx.petir(new V3(t.cx + rnd(-8, 8), y1, t.cz + rnd(-8, 8)), new V3(t.cx, y0, t.cz), c, 6); sfx.play('petir', Math.hypot(t.cx - P.pos.x, t.cz - P.pos.z), .8); } } }
  }
}
