// Renderer, langit, waktu (pagi/siang/senja/malam), hujan, bayangan, dan pasca-proses.
import * as THREE from 'three';
import { Mata, MATA } from './mata.js';
import { LapisAsap, NAIK } from './asap.js';
import { Bayang } from './bayang.js';
import { angin } from './angin.js';
import { U, UNI, NOISE, SKYF, SEA, clamp, lerp, damp, makeNoise, sstep } from './shared.js';
import { AIR_JALAN, AWAN, KOTA_PANTUL, TEPI, WARNA } from './senja.js';
import { RIAK } from './kali.js';
import { LANGIT } from './akhir.js';
import { LANGIT_FS, PANTUL } from './pantul.js';
import { RINGAN } from './mutu.js';

export const QUAL = {
  ringan: { pr: 1, msaa: 0, ao: 0, sh: [512, 512, 1024, 0], at: [256, 400, 128], rd: [60, 26], rk: [150, 60], house: 800, thin: .45, tree: 20, treeFar: 480, car: 70, ppl: 70, part: .35, det: 300, tower: 8, rin: 0, lampu: [70, 0, 520] },
  rendah: { pr: 1, msaa: 0, ao: 0, sh: [768, 768, 1536, 0], at: [384, 400, 160], rd: [70, 30], rk: [190, 70], house: 1100, thin: .55, tree: 260, treeFar: 700, car: 120, ppl: 130, part: .45, det: 420, tower: 14, rin: 55, lampu: [120, 500, 1200] },
  sedang: { pr: 1.25, msaa: 2, ao: 1, sh: [1024, 1536, 3072, 2048], at: [768, 520, 256], rd: [90, 36], rk: [230, 80], house: 2000, thin: .8, tree: 380, treeFar: 1300, car: 230, ppl: 320, part: .75, det: 650, tower: 30, rin: 115, lampu: [120, 500, 1200] },
  tinggi: { pr: 1.6, msaa: 4, ao: 1, sh: [2048, 2560, 4096, 4096], at: [1024, 680, 320], rd: [110, 42], rk: [320, 110], house: 3000, thin: 1, tree: 520, treeFar: 2000, car: 340, ppl: 560, part: 1, det: 900, tower: 50, rin: 165, lampu: [120, 500, 1200] },
};
// kunci waktu per jam: [jam, tinggi, arah, warna matahari/bulan, kuat, zenit, cakrawala, kabut searah matahari, pantulan, kabut, malam, pajanan, terang acuan mata (log2, lihat mata.js)]
const JAM = [
  [0, 50, -30, [.55, .68, 1], .95, [.004, .009, .032], [.066, .059, .11], [.12, .078, .125], .5, 1.9e-4, 1, 1.05, -3.7],
  [4.3, 30, -62, [.55, .68, 1], .7, [.015, .022, .056], [.145, .103, .102], [.17, .125, .115], .95, 1.95e-4, 1, 1.28, -3.6],
  [4.75, 3, -80, [.7, .6, .7], .02, [.03, .05, .13], [.24, .17, .18], [.32, .2, .18], 1, 2e-4, .96, 1.26, -3.5],
  [4.8, 2, 88, [1, .5, .3], .02, [.032, .054, .14], [.26, .18, .19], [.36, .22, .18], 1, 2e-4, .95, 1.26, -3.5],
  [5.3, 2.5, 87, [1, .46, .24], .5, [.06, .11, .28], [.5, .3, .26], [1.1, .48, .24], 1, 2.1e-4, .72, 1.16, -3.5],
  [5.9, 7, 86, [1, .6, .34], 3.4, [.11, .21, .48], [.72, .5, .41], [2.0, .92, .4], .84, 2.2e-4, .2, 1.02, -3.6],
  [7, 17, 82, [1, .74, .5], 5.2, [.15, .31, .62], [.72, .66, .60], [1.6, .98, .54], .66, 1.9e-4, 0, .92, -3.6],
  [9.5, 40, 62, [1, .88, .72], 5.9, [.12, .32, .72], [.64, .73, .82], [1.1, 1, .88], 1.0, 1.35e-4, 0, .87, -2.9],
  [12, 58, 28, [1, .93, .82], 6.2, [.12, .32, .74], [.62, .74, .86], [.95, .95, .92], .84, 1.15e-4, 0, .87, -2.75],
  [15, 42, -52, [1, .86, .68], 5.9, [.12, .31, .7], [.66, .72, .78], [1.2, 1, .82], .96, 1.3e-4, 0, .88, -2.5],
  [16.6, 21, -72, [1, .7, .42], 5.6, [.125, .26, .58], [.72, .6, .5], [1.9, 1.04, .52], .75, 1.85e-4, .02, .95, -3.15],
  [17.5, 9, -80, [1, .52, .23], 5.8, [.073, .158, .412], [.79, .312, .297], [2.42, .68, .24], .94, 2.65e-4, .34, 1.04, -3.4],
  [18, 2, -82, [1, .34, .13], 1.7, [.063, .132, .38], [.66, .264, .26], [2.32, .65, .19], 1, 2.2e-4, .7, 1.12, -3.25],
  [18.35, 1, -84, [.95, .4, .3], .14, [.032, .074, .228], [.35, .167, .231], [1.0, .36, .24], 1.05, 2.1e-4, .92, 1.24, -3.3],
  [18.9, 26, -62, [.6, .68, 1], .22, [.01, .033, .107], [.14, .108, .196], [.29, .126, .21], .74, 2e-4, 1, 1.12, -3.5],
  [20.5, 42, -40, [.55, .68, 1], .72, [.006, .015, .055], [.064, .071, .142], [.112, .082, .157], .55, 1.9e-4, 1, 1.08, -3.75],
  [24, 50, -30, [.55, .68, 1], .72, [.004, .009, .032], [.066, .059, .11], [.12, .078, .125], .5, 1.9e-4, 1, 1.05, -3.7],
];
const mixv = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
export function jam(h) { h = ((h % 24) + 24) % 24; let i = 1; while (i < JAM.length - 1 && JAM[i][0] < h) i++; const a = JAM[i - 1], b = JAM[i], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), q = a.map((v, n) => mixv(v, b[n], t)); return { el: q[1], az: q[2], sun: q[3], si: q[4], zen: q[5], hor: q[6], fs: q[7], env: q[8], den: q[9], night: q[10], ex: q[11], mt: q[12] }; }
export const WAKTU = { pagi: ['Pagi', 6.7], siang: ['Siang', 12], senja: ['Senja', 17.5], magrib: ['Magrib', 18.25], malam: ['Malam', 20.5] };
export const TODS = Object.keys(WAKTU);

const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Env {
  constructor(canvas, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname); // di situs tidak perlu: pemeriksaannya menahan gambar
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, .6, 30000); this.scale = 1;
    U.uNoise.value = makeNoise();
    this.h = 17.5; this.auto = false; this.tgt = jam(this.h); this.cur = structuredClone(this.tgt); this.tod = 'senja'; this.shk = []; this.rain = 0; this.rainT = 0; this.flash = 0;
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 3); this.scene.add(sun, sun.target); this.farCasters = []; this.bay = new Bayang(this);
    this.fill = new THREE.HemisphereLight(0xffffff, 0x8a7f70, .25); this.scene.add(this.fill);
    // di tingkat Ringan kilat ledakan cukup dari uFlash (applyFog), lampunya tidak masuk adegan
    this.lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffa050, 0, 260, 1.6)); this.lampuAdegan = RINGAN ? [] : this.lamps; if (!RINGAN) this.scene.add(...this.lamps);
    this.sky(); this.post(); this.setQ(q); this.envT = -1;
  }
  setQ(q) { this.q = q; this.bay.pasang(q); this.resize(); }
  sky() {
    const mat = this.skyMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uCloud: { value: 1 } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: UNI + NOISE + SKYF + LANGIT + /* glsl */`varying vec3 vD;uniform float uCloud;
      void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
        if(uUnder>.5){gl_FragColor=vec4(uSeaCol*(.35+.9*max(d.y*.5+.5,0.))*exp(min(cameraPosition.y,0.)*.022),1.);return;}
        float s=max(dot(d,uSunDir),0.),aw=0.;
        if(d.y>.005){
          vec2 p=d.xz/(d.y+.12);
          ${AWAN}
          float ci=smoothstep(.5,.8,texture2D(uNoise,p*vec2(.03,.16)+3.).g);c=mix(c,mix(uHor,uFogSun,.4+.5*s)*1.1,ci*.28*(1.-cv)*smoothstep(.05,.3,d.y));
          if(uLetus.w>.001){ // payung abu di ketinggian kolom letusan
            vec2 pu=d.xz/max(d.y,.004)*uLetusB.x-uLetus.xy*uLetus.z;float q=length(pu),an=atan(pu.y,pu.x),bn=texture2D(uNoise,pu*.0065+uTime*.0006).r*.6+texture2D(uNoise,pu*.028-uTime*.001).g*.4;float um=smoothstep(uLetusB.y,uLetusB.y*.72,q+(bn-.5)*uLetusB.y*.75)*smoothstep(0.,.02,uLetusB.y);vec3 uc=mix(uHor,uZen,.4)*mix(.16,.5,bn)*(.55+.45*smoothstep(uLetusB.y*.3,uLetusB.y,q));c=mix(c,uc,um*.985);cv=max(cv,um);}
          vec2 g=d.xz/(d.y+.4)*150.;vec2 id=floor(g);float st=step(.988,h21(id))*smoothstep(.35,.0,length(fract(g)-.5));c+=st*smoothstep(.56,.96,uNight)*uSunVis*(1.-cv)*.38*(.6+.4*sin(uTime*3.+h21(id)*40.));
          c+=mix(uSunCol*9.,vec3(1.1,1.15,1.25),step(.5,uNight))*smoothstep(mix(.99985,.99972,step(.5,uNight)),.99992,s)*(1.-cv*.85)*uSunVis;aw=cv;
        }
        if(uLetus.w>.001){float al=dot(d.xz,uLetus.xy);if(al>.05){vec2 q=vec2(dot(d.xz,vec2(-uLetus.y,uLetus.x)),d.y)/al;float tp=uLetusB.x/uLetus.z*uLetus.w;
          float y=q.y/max(tp,.001),w=.007+.13*tp*pow(clamp(y,0.,1.4),1.5)+.05*tp*smoothstep(.0,.25,y);vec2 nu=vec2(q.x,q.y-uTime*.0035)*3.1;float e=texture2D(uNoise,nu).r*.5+texture2D(uNoise,nu*2.9+.3).g*.32+texture2D(uNoise,nu*8.1).b*.18;float k=smoothstep(w*1.35,w*.75,abs(q.x-.02*y*y)+(.5-e)*w*2.2)*smoothstep(1.12,.92,y+(e-.5)*.5);
          float e2=texture2D(uNoise,nu+vec2(uSunDir.x,uSunDir.y)*.03).r*.5+texture2D(uNoise,nu*2.9+.33).g*.5;float li=clamp(.5+(e-e2)*3.4-q.x/w*.22*sign(dot(uSunDir.xz,vec2(-uLetus.y,uLetus.x)))*-1.,0.,1.);vec3 cc=mix(vec3(.07,.064,.06),vec3(.36,.33,.31),li)*(uHor*.75+uZen*.35+uSunCol*.16*max(uSunDir.y,.0));
          cc+=vec3(1.,.28,.06)*uLetusB.z*exp(-max(q.y,0.)/(.05*tp+.004))*(.3+e)*2.2;vec2 lp=q-uLetusC.xy;cc+=vec3(.75,.68,1.)*uLetusC.z*(exp(-dot(lp,lp)*420.)*.9+smoothstep(.0016,.0,abs(lp.x+(texture2D(uNoise,vec2(q.y*2.1,uLetusC.w)).r-.5)*.06))*smoothstep(.09,.02,abs(lp.y))*6.);
          c=mix(c,mix(cc,uHor,.18),k*step(0.,q.y+.01));float mt=.0345*exp(-pow(abs(q.x+.002)/.062,1.45))+.013*exp(-pow((q.x-.115)/.07,2.))+.009*exp(-pow((q.x+.16)/.09,2.))+(texture2D(uNoise,vec2(q.x*1.7,.2)).r-.5)*.0045;vec3 mc=mix(uZen*.32+vec3(.012,.02,.02),uHor,.42);mc+=vec3(1.,.25,.04)*uLetusB.z*smoothstep(.011,.0,abs(q.x-.3*(.034-q.y)*(texture2D(uNoise,vec2(q.y*9.,.4)).r-.5)*4.))*smoothstep(.006,.034,q.y)*1.4;c=mix(c,mc,smoothstep(.0012,-.0004,q.y-mt)*step(-.02,q.y));}}
        #ifdef PANTUL
          ${KOTA_PANTUL}
        #endif
        if(uKia.x+uKia.z+uKia.w>.002)c=kia(d,c);if(uBum.w>.5)c=bumi(d,c,aw);gl_FragColor=vec4(c,1.);}`,
    });
    const g = new THREE.SphereGeometry(100, 32, 20); this.dome = new THREE.Mesh(g, mat); this.dome.frustumCulled = false; this.dome.renderOrder = -100; this.scene.add(this.dome);
    this.envScene = new THREE.Scene(); const pantul = new THREE.ShaderMaterial({
      defines: { PANTUL: 1 }, uniforms: mat.uniforms, side: THREE.BackSide,
      vertexShader: mat.vertexShader, fragmentShader: mat.fragmentShader,
      depthWrite: false, depthTest: false
    });
    const e = new THREE.Mesh(g, pantul); e.renderOrder = -100; this.envScene.add(e);
    const gr = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), this.envGround = new THREE.MeshBasicMaterial({ color: 0x555049 })); this.envGround.onBeforeCompile = (h) => { Object.assign(h.uniforms, U); h.fragmentShader = h.fragmentShader.replace('#include <fog_fragment>', ''); }; this.envScene.add(gr);
    this.pm = new THREE.PMREMGenerator(this.r); this.black = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.black.needsUpdate = true;
  }
  setTod(n, now) { if (!WAKTU[n]) n = 'senja'; this.setHour(WAKTU[n][1], now); }
  setHour(h, now) { this.h = ((h % 24) + 24) % 24; this.tgt = jam(this.h); let b = 'malam', d = 99; for (const k of TODS) { const e = Math.abs(((WAKTU[k][1] - this.h + 36) % 24) - 12); if (e < d) { d = e; b = k; } } this.tod = b; if (now) { this.cur = structuredClone(this.tgt); this.envT = -1; } this.envLeft = 3; }
  /** gelombang tekanan yang membiaskan gambar */
  shock(p, r) { this.shk.unshift({ p: p.clone ? p.clone() : new THREE.Vector3(...p), r, t: 0 }); this.shk.length = Math.min(3, this.shk.length); angin.hembus(p.x, p.z, 30 + r * 5, 5 + r * .7, .5 + Math.min(1.2, r * .02)); }
  /** bentuk kota berubah, bayangannya harus digambar ulang; dur = berapa detik lagi puingnya bergerak */
  mark(dur) { this.bay.tandai(dur); }
  /** bidang layar frame ini, dihitung sesudah kamera ditempatkan; dengannya lalu lintas dan warga di luar layar tidak ikut digambar */
  pandang() { const c = this.cam; c.updateMatrixWorld(); (this.frs ||= new THREE.Frustum()).setFromProjectionMatrix((this.mfr ||= new THREE.Matrix4()).multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); }
  /** mungkinkah bola (x, y, z) berjari-jari r tampak di layar? */
  tampak(x, y, z, r) { const P = this.frs?.planes; if (P) for (let i = 0; i < 4; i++) { const n = P[i].normal; if (n.x * x + n.y * y + n.z * z + P[i].constant < -r) return false; } return true; }
  update(dt, t, focus, under) {
    if (this.auto) this.setHour(this.h + dt / 60 * this.auto); const c = this.cur, g = this.tgt, k = 1 - Math.exp(-1.6 * dt); let moved = 0;
    this.mata.dt += dt; for (const n of ['el', 'az', 'si', 'env', 'den', 'night', 'ex', 'mt']) { const o = c[n]; c[n] += (g[n] - c[n]) * k; if (n === 'el' || n === 'az') moved += Math.abs(c[n] - o); }
    for (const n of ['sun', 'zen', 'hor', 'fs']) for (let i = 0; i < 3; i++) c[n][i] += (g[n][i] - c[n][i]) * k;
    this.rain = damp(this.rain, this.rainT, .7, dt); angin.update(dt, { hujan: this.rain, badai: U.uGoy.value.z }); const w = this.rain, e = c.el * Math.PI / 180, a = c.az * Math.PI / 180, d = U.uSunDir.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e) * (.45 + .55 * sstep(24, 44, c.el))).normalize();
    // bola api yang lebih terang dari matahari mengambil alih arah cahaya dan bayangan
    const kl = this.bola && this.bola.k > c.si ? this.bola : null; if (kl) d.copy(kl.v); if (!!kl !== !!this.klA) { this.klA = !!kl; this.bay.jedaJ = -1; this.mark(); moved = 1; }
    const grey = (v, m) => { const l = v[0] * .3 + v[1] * .5 + v[2] * .2; return v.map((x) => lerp(x, l * .8, m)); }, hv = grey(c.hor, w * .75), zv = grey(c.zen, w * .8).map((x, i) => lerp(x, hv[i] * .7, w * .7)), fv = grey(c.fs, w * .85).map((x, i) => lerp(x, hv[i], w * .8));
    U.uHor.value.fromArray(hv); U.uZen.value.fromArray(zv); U.uFogSun.value.fromArray(fv); U.uSunCol.value.fromArray(c.sun).multiplyScalar(c.si * (1 - .75 * w)); U.uSunVis.value = 1 - w;
    U.uFogDen.value = c.den * (.6 + .2 * clamp(c.night, 0, 1) + 2.6 * w); U.uNight.value = clamp(c.night + w * .15, 0, 1); U.uWet.value = w; U.uTime.value = t; U.uUnder.value = under ? 1 : 0;
    // langit gelap oleh abu atau badai: kelam 0..1, kc warna, kd kabut, kn lampu kota, kz warna langit atas (boleh kosong), kt tambahan cahaya rata
    const G = this.kelam = Math.abs((this.kelamT || 0) - (this.kelam || 0)) < .002 ? this.kelamT || 0 : damp(this.kelam || 0, this.kelamT || 0, this.kl || .3, dt); if (G > .002) { const kc = this.kc || [.07, .064, .06]; for (let i = 0; i < 3; i++) { const q = [U.uHor, U.uZen, U.uFogSun], m = [1, .55, 1.05]; q.forEach((u, j) => u.value.setComponent(i, lerp(u.value.getComponent(i), j === 1 && this.kz ? this.kz[i] : kc[i] * m[j] * (this.kc2 ?? 1), G))); } U.uSunCol.value.multiplyScalar(1 - .985 * G); U.uSunVis.value *= 1 - G; U.uFogDen.value += (this.kd || 0) * G; U.uNight.value = Math.max(U.uNight.value, G * (this.kn ?? .9)); }
    if (kl) { U.uSunCol.value.fromArray(kl.c).multiplyScalar(kl.k); U.uSunVis.value = .6; U.uFogSun.value.lerp(U.uSunCol.value, clamp(kl.k * .02, 0, .5)); }
    const sk = clamp(1 - Math.max(c.night, G * .85), .02, 1); U.uSeaCol.value.set(.012, .17, .21).multiplyScalar(.25 + 1.1 * sk);
    this.sun.color.setRGB(...c.sun); this.sun.intensity = c.si * (1 - .8 * w) * (1 - .97 * G); if (kl) { this.sun.color.setRGB(...kl.c); this.sun.intensity = kl.k; } this.sun.position.copy(focus).addScaledVector(d, 600); this.sun.target.position.copy(focus);
    U.uNearC.value.copy(focus);
    this.fill.intensity = (.38 - .085 * c.night + .11 * w) * (1 - G * .55) + (this.kt || 0) * G;
    this.fill.color.setRGB(.82 - .30 * c.night, .91 - .21 * c.night, 1); if (this.kt) this.fill.color.lerp({ r: 1, g: .86, b: .70 }, Math.min(1, this.kt * 2) * G);
    this.envGround.color.setRGB(.126 + .035 * c.night, .117 - .032 * c.night, .113 - .048 * c.night); for (const q of this.shk) q.t += dt; this.shk = this.shk.filter((q) => q.t < 1.1); this.scene.environmentIntensity = U.uEnvI.value = c.env * (1 - .35 * G); U.uTnh.value.set(this.envGround.color.r, this.envGround.color.g, this.envGround.color.b); this.ex = lerp(c.ex, 1.26, G ** 2.4) * (under ? 1.25 : 1); this.silau = Math.max(0, (this.silau || 0) - dt * (this.silauL || .8)); if (Math.abs((this.kelamT || 0) - G) > .02) this.envT = Math.min(this.envT, 1.1);
    this.flash = Math.max(0, this.flash - dt * 2.4); U.uFlash.value.w = this.flash; for (const l of this.lamps) l.intensity *= Math.exp(-dt * 5);
    // peta lingkungan diperbarui hanya saat langit berubah
    if (RINGAN) { this.bay.atur(dt, focus, d); return; } // langitnya dari rumus, tidak perlu peta pantulan
    this.envT -= dt; if (this.envT < 0 || (this.envLeft > 0 && moved > .0005 && this.envT < 4.4) || (Math.abs(w - (this.envRain || 0)) > .19 && this.envT < 4.2)) { this.envT = 5; this.envLeft -= .1; if (this.dirtyEnv(moved, w + G * 3 + U.uLetus.value.w * .6 + U.uKia.value.y * 2 + U.uKia.value.z + (U.uBum.value.w ? 2 + 4 / U.uBum.value.w : 0) + U.uBumB.value.z)) { this.envRain = w; const uu = U.uUnder.value; U.uUnder.value = 0; const t2 = this.pm.fromScene(this.envScene, 0, .1, 200); U.uUnder.value = uu; this.scene.environment = t2.texture; this.envRT?.dispose(); this.envRT = t2; } }
    this.bay.atur(dt, focus, d);
  }
  dirtyEnv(m, w) { const k = [this.cur.el, this.cur.hor[0], this.cur.zen[2], w].map((x) => x.toFixed(2)).join(); if (k === this.envKey) return false; this.envKey = k; return true; }
  boom(p, k = 1, col) { this.flash = Math.min(1.4, this.flash + k * .8); U.uFlash.value.set(p.x, p.y, p.z, this.flash); if (col) U.uFlashC.value.fromArray(col); const l = this.lamps[this.li = ((this.li || 0) + 1) % 3]; l.position.copy(p); l.intensity = 9000 * k; l.color.setRGB(...(col || [1, .55, .22])); }

  // ---------- pasca-proses ----------
  post() {
    const q = this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(q); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const M = (u, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: fs, depthTest: false, depthWrite: false, ...o }), t = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.mAO = M({ tD: t(), pI: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, R: v2(), sun: { value: new THREE.Vector4() }, T: U.uTime }, /* glsl */`
      varying vec2 vUv;uniform sampler2D tD;uniform mat4 pI,P;uniform vec2 R;uniform vec4 sun;uniform float T;
      vec3 vp(vec2 u){float z=texture2D(tD,u).x;vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec2 ts=vec2(textureSize(tD,0)),v0=(floor(vUv*ts+.01)+.5)/ts;float z0=texture2D(tD,v0).x;float ao=1.,ry=0.;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(z0<1.){vec3 p=vp(v0);if(-p.z<900.){vec2 e=1./ts;vec3 a=vp(v0+vec2(e.x,0.))-p,b=p-vp(v0-vec2(e.x,0.)),c=vp(v0+vec2(0.,e.y))-p,d=p-vp(v0-vec2(0.,e.y));
          bool kx=vUv.x<e.x*1.6||(vUv.x<1.-e.x*1.6&&abs(a.z)<abs(b.z)),ky=vUv.y<e.y*1.6||(vUv.y<1.-e.y*1.6&&abs(c.z)<abs(d.z));vec3 N=normalize(cross(kx?a:b,ky?c:d));float s=0.;float rad=mix(mix(.28,2.6,smoothstep(2.,16.,-p.z)),9.,smoothstep(40.,400.,-p.z));float rs=min(rad*P[1][1]/-p.z*.5,.12);
          for(int i=0;i<11;i++){float f=(float(i)+n)/11.;float g=float(i)*2.4+n*6.283;vec2 o=vec2(cos(g),sin(g))*f*rs;o.x*=R.y/R.x;vec2 uo=(floor((v0+o)*ts)+.5)/ts;if(min(uo.x,uo.y)<0.||max(uo.x,uo.y)>1.)continue;vec3 q=vp(uo)-p;float l=length(q);s+=max(0.,dot(N,q)/(l+.001)-.08)*smoothstep(rad*1.4,rad*.3,l);}
          ao=mix(clamp(1.-s/11.*mix(1.5,2.3,smoothstep(2.,16.,-p.z)),0.,1.),1.,smoothstep(500.,900.,-p.z));}}
        if(sun.w>.01){vec2 d=(sun.xy-vUv);float w=1.;for(int i=0;i<14;i++){vec2 u=vUv+d*(float(i)+n)/14.;w=1.-float(i)/18.;ry+=step(1.,texture2D(tD,clamp(u,.001,.999)).x)*w*smoothstep(.55,.0,length((u-sun.xy)*vec2(R.x/R.y,1.)));}ry*=sun.w/14.;}
        gl_FragColor=vec4(ao,ry,0.,1.);}`);
    // Pantulan layar: aspal basah, genangan, dan kaca gedung yang dekat. Yang tidak tampak di layar diisi pantulan gedung dari peta atap, jadi tidak terpotong di tepi.
    this.asap = new LapisAsap(); const as = this.asap.u; this.mSR = M({ ...U, tP: as.tP, uAsap: as.uAsap, tD: t(), t: t(), R: v2(), pI: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, V: { value: new THREE.Matrix4() }, vI: { value: new THREE.Matrix4() } }, UNI + NOISE + SKYF + PANTUL + AIR_JALAN + RIAK + /* glsl */`
      varying vec2 vUv;uniform sampler2D tD,t,tP;uniform float uAsap;uniform vec2 R;uniform mat4 pI,P,V,vI;
      vec3 vp(vec2 u){float z=texture2D(tD,u).x;vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
      void main(){gl_FragColor=vec4(0.);float z0=texture2D(tD,vUv).x;if(z0>=1.)return;vec3 p=vp(vUv);if(-p.z>700.)return;
        // kemiringan dari tetangga yang kedalamannya paling dekat, supaya tepi benda tetap bersih
        vec2 px=1./R;vec3 x1=vp(vUv+vec2(px.x,0.)),x0=vp(vUv-vec2(px.x,0.)),y1=vp(vUv+vec2(0.,px.y)),y0=vp(vUv-vec2(0.,px.y));
        vec3 w=(vI*vec4(p,1.)).xyz,G=(vI*vec4(normalize(cross(abs(x1.z-p.z)<abs(x0.z-p.z)?x1-p:p-x0,abs(y1.z-p.z)<abs(y0.z-p.z)?y1-p:p-y0)),0.)).xyz,E=normalize(p),N;
        float pu=0.,F,K,lb,al=texture2D(t,vUv).a;bool air=w.y<-.2&&w.y>-1.4&&G.y>.9&&al<.985/* sungai dan kolam */,tanah=!air&&abs(w.y)<min(.05-p.z*.003,.45)&&abs(G.y)>.93;
        if(tanah){K=max(smoothstep(.05,.23,uWet),smoothstep(.43,.67,uNight))*min(al,max(0.,(1.6-al)/.6));/* alfa di atas 1 = rumput, tidak memantul */if(K<.004)return;pu=genangan(uNoise,w.xz);vec2 q=teksturAspal(uNoise,w.xz,uWet,pu,uTime,1.-smoothstep(8.,29.,-p.z));N=normalize(vec3(q.x,1.,q.y));lb=mix(.034,.004,pu);}
        else if(air){F=1.-al;if(F<.02||-p.z>520.)return;vec2 q=riak(uNoise,w.xz,uTime,-p.z);N=normalize(vec3(-q.x,1.,-q.y));K=smoothstep(520.,330.,-p.z);lb=.05;}
        else{F=1.-al;if(F<.03||-p.z>260.)return;if(abs(G.y)<.08)G=normalize(vec3(G.x,0.,G.z));N=normalize(G+vec3(texture2D(uNoise,vec2(w.x+w.z,w.y)*.09).rg-.5,0.).xzy*.014);K=smoothstep(260.,150.,-p.z);lb=.006;}
        vec3 n=(V*vec4(N,0.)).xyz,d=reflect(E,n);if(tanah)F=.03+.97*pow(1.-max(dot(-E,n),0.),mix(4.6,2.7,uWet));
        float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=.35*(1.+jt),h=0.;vec2 u=vUv;vec3 a=p,b=p;
        for(int i=0;i<26;i++){a=b;b=p+d*s;s*=1.29;vec4 c=P*vec4(b,1.);if(c.w<.1)break;u=c.xy/c.w*.5+.5;if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)break;float zs=vp(u).z,df=zs-b.z;if(df>(tanah?0.:.03-b.z*.0015)&&df<s*.75+.6){for(int k=0;k<5;k++){vec3 m=(a+b)*.5;vec4 f=P*vec4(m,1.);vec2 v=f.xy/f.w*.5+.5;if(vp(v).z>m.z){b=m;u=v;}else a=m;}h=1.;break;}}
        if(h<.5&&!tanah)return;
        vec3 cr=vec3(0.);float ed=0.;if(h>.5){float bl=lb*min(1.,length(b-p)/22.);for(int k=0;k<5;k++){float o=(float(k)-2.+jt-.5)*.5;cr+=min(texture2D(t,clamp(u+vec2(o*bl*.16,o*bl),.002,.998)).rgb,vec3(7.));}cr*=.2;if(uAsap>.5){vec4 q=texture2D(tP,u);cr=cr*(1.-q.a)+min(q.rgb,vec3(7.));}vec2 e=smoothstep(vec2(0.),vec2(.16,.10),u)*smoothstep(vec2(0.),vec2(.16,.30),1.-u);ed=e.x*e.y;}
        float A;if(tanah){A=min(1.,F*K*max(uWet*mix(.60,1.5,pu),mix(.18,.85,pu)*uNight*smoothstep(.25,.55,uNight))*smoothstep(700.,380.,-p.z));if(A<.004)return;
          if(ed<.99){vec3 dw=(vI*vec4(d,0.)).xyz;dw.y=abs(dw.y);vec4 kp=kotaPantul(w+vec3(0.,.4,0.),dw,mix(.07,.02,pu));cr=mix(mix(skyBase(dw)*.8,kp.rgb,kp.a),cr,ed);}}
        else A=min(.95,F*K*ed);
        gl_FragColor=vec4(cr*A,A);}`);
    this.mDn = M({ t: t(), e: v2(), th: { value: 0 }, tP: as.tP, ap: { value: 0 } }, `varying vec2 vUv;uniform sampler2D t,tP;uniform vec2 e;uniform float th,ap;vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*e).rgb,vec3(24.));if(ap>.5){vec4 q=texture2D(tP,vUv+o*e);c=c*(1.-q.a)+min(q.rgb,vec3(24.));}if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}return c;}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;gl_FragColor=vec4(c,1.);}`);
    this.mUp = M({ t: t(), e: v2(), k: { value: 1 } }, `varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float k;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){float x=float(i&1)*2.-1.,y=float(i>>1)*2.-1.;c+=texture2D(t,vUv+e*vec2(x,y)).rgb*.125+texture2D(t,vUv+e*vec2(x,y)*vec2(float(i==0||i==3),float(i==1||i==2))*1.4).rgb*.0625;}gl_FragColor=vec4(c*k,1.);}`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.mLangit = M({ uAtap: U.uAtap, uAtapP: U.uAtapP, uLangit: U.uLangit, uSunDir: U.uSunDir, uLmp: U.uLmp }, LANGIT_FS);
    this.mata = new Mata(M, as); this.mFin = M({ ...this.mata.u, tP: as.tP, tPd: as.tPd, uAsap: as.uAsap, uPz: as.uPz, aa: { value: 0 }, tajam: { value: 0 }, t: t(), tB: t(), tA: t(), tD: t(), tS: t(), sr: { value: 0 }, sh: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, nz: U.uNoise, ex: { value: 1 }, aoK: { value: 1 }, ray: { value: new THREE.Vector3() }, sp: { value: 0 }, un: U.uUnder, wet: U.uWet, T: U.uTime, R: v2(), hurt: { value: 0 }, sl: { value: 0 }, night: U.uNight }, /* glsl */`
      varying vec2 vUv;uniform sampler2D t,tB,tA,tD,nz,tS;uniform float sr,sl;${MATA}${NAIK}uniform vec4 sh[3];uniform float ex,aoK,sp,un,wet,T,hurt,night;uniform vec3 ray;uniform vec2 R;
      uniform float aa,tajam;
      ${TEPI}
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      float acakL(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.);}
      void main(){vec2 u=vUv;vec2 c=u-.5;
        if(un>.5)u+=vec2(sin(u.y*22.+T*1.7),cos(u.x*19.+T*1.3))*.0022;
        float tt=0.;if(wet>.2&&un<.5){vec2 k=vec2(R.x/R.y,1.),u0=u;for(int i=0;i<2;i++){float S=i==0?6.:12.;vec2 g=u0*k*S+float(i)*3.7,id=floor(g);float h=acakL(id),q=T*(.07+.06*h)+h*9.,n=floor(q);q-=n;float a=acakL(id+n*1.7+.3),b=acakL(id+n*3.1+5.);if(a>.11*wet)continue;
          vec2 f=fract(g)-.5-vec2(b-.5,acakL(id+n+9.)-.5)*.62;f.y+=q*q*.10*step(.6,b);float an=atan(f.y,f.x),r=(.045+.085*b)*(1.-.6*q*q)*smoothstep(0.,.015,q)*(1.+.13*sin(an*2.+h*40.)+.07*sin(an*3.+a*90.)),l=length(f*vec2(1.,.84))/max(r,1e-3);if(l<1.){float e=(1.-l*l)*(1.-l*l);u-=f/(k*S)*2.1*e;tt+=(.08-f.y/max(r,1e-3)*.14)*e;}}}
        for(int i=0;i<3;i++)if(sh[i].w>.0005){vec2 d=(u-sh[i].xy)*vec2(R.x/R.y,1.);float l=length(d)+1e-4,b=exp(-pow((l-sh[i].z)/(.012+sh[i].z*.16),2.));u-=d/l*b*sh[i].w;}
        vec3 col=sampel(u);if(sr>.001){vec4 q=vec4(0.);for(int i=-2;i<=2;i++)q+=texture2D(tS,u+vec2(0.,float(i)*2.6/R.y))*(i==0?.32:.17);col=mix(col,q.rgb/max(q.a,1e-3)*step(1e-3,q.a),sr*clamp(q.a,0.,1.));}
        if(sp>.01){float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=col;for(int i=1;i<6;i++)a+=texture2D(t,u-c*sp*.027*(float(i)-n)*smoothstep(.045,.42,dot(c,c))).rgb;col=a/6.;col.r=mix(col.r,texture2D(t,u-c*sp*.005).r,.5);}
        col*=1.+tt;
        vec2 A=vec2(1.,0.);if(aoK>0.){vec2 e=1.6/R;A=(texture2D(tA,u+e).xy+texture2D(tA,u-e).xy+texture2D(tA,u+vec2(e.x,-e.y)).xy+texture2D(tA,u+vec2(-e.x,e.y)).xy)*.25;}
        col*=mix(vec3(1.),pow(vec3(A.x),vec3(1.,1.06,1.12)*1.25),aoK);if(uAsap>.5){vec4 q=naikAsap(u);col=col*(1.-q.a)+q.rgb;}col+=ray*A.y;col+=texture2D(tB,u).rgb*mix(.074,.166,night);col*=mata();
        ${WARNA}
        col=mix(col,vec3(.7,.05,.02),hurt*dot(c,c)*1.6);col=mix(12.92*col,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.004;gl_FragColor=vec4(col,1.);}`);
  }
  resize() {
    const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, this.q.pr) * this.scale; // Pertahankan resolusi keluaran pada desktop. Hanya buffer 3D yang turun.
    const output = this.q.ao ? Math.max(p, Math.min(1, devicePixelRatio || 1)) : p;
    // mengganti ukuran kanvas mengosongkan isinya, jadi hanya bila perlu; kosong = belum ada gambar sesudahnya
    const kv = this.r.domElement; if (kv.width !== Math.floor(w * output) || kv.height !== Math.floor(h * output)) { this.r.setDrawingBufferSize(w, h, output); this.kosong = 1; }
    this.mFin.uniforms.aa.value = this.q.ao ? .95 : 0;
    this.mFin.uniforms.tajam.value = .065 + .36 * (1 - this.scale);
    const W = Math.max(2, Math.floor(w * p)), H = Math.max(2, Math.floor(h * p));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); if (this.W === W && this.H === H && this.rt.samples === this.q.msaa) return;
    // tiga kanal 11 bit: separuh memori dan lalu lintas data RGBA16F. Gambar utama butuh alfa hanya untuk pantulan layar
    const padat = (t) => { if (this.r.extensions.has('EXT_color_buffer_float')) { t.texture.format = THREE.RGBFormat; t.texture.internalFormat = 'R11F_G11F_B10F'; } return t; };
    this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.ao?.dispose(); this.srt?.dispose(); this.bl?.forEach((b) => b.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.q.msaa, stencilBuffer: true, resolveStencilBuffer: false, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type, undefined, undefined, undefined, undefined, undefined, undefined, THREE.DepthStencilFormat) }); if (!this.q.ao) padat(this.rt); this.ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false }); this.srt = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.asap.ukuran(W, H); this.bl = (RINGAN ? [2, 3, 4, 5] : [1, 2, 3, 4, 5, 6]).map((i) => padat(new THREE.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), { type: THREE.HalfFloatType, depthBuffer: false }))); this.W = W; this.H = H;
  }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  render() {
    const r = this.r, c = this.cam; this.kosong = 0; if (this.peta) { this.pandang(); this.peta.sekat(); } r.info.reset(); if (this.scene === this.kota?.parent) this.bay.langit(this); this.bay.antre = 1; r.setRenderTarget(this.rt); r.clear(); const lw = this.lawan; if (lw?.on && this.scene === lw.G.city.root.parent && !U.uUnder.value) { const a0 = r.autoClear; r.autoClear = false; r.render(this.dome, c); lw.gambar(r, c); r.clearStencil(); this.dome.visible = false; r.render(this.scene, c); this.dome.visible = true; r.autoClear = a0; } else r.render(this.scene, c); const D = this.rt.depthTexture, F = this.mFin.uniforms, ac = r.autoClear; this.asap.gambar(r, c, D, this.q.ao && this.scene === this.kota?.parent); this.mata.ukur(this, this.cur.mt - 1.1 * U.uWet.value - 1.6 * (this.kelam || 0));
    const s = U.uSunDir.value.clone().multiplyScalar(1e4).add(c.position).project(c), f = c.getWorldDirection(new THREE.Vector3()).dot(U.uSunDir.value), on = this.q.ao && f > .1 && !U.uUnder.value ? sstep(.1, .6, f) * U.uSunVis.value * (1 - U.uNight.value * .7) : 0;
    if (this.q.ao) { const a = this.mAO.uniforms; a.tD.value = D; a.pI.value.copy(c.projectionMatrixInverse); a.P.value.copy(c.projectionMatrix); a.R.value.set(this.W >> 1, this.H >> 1); a.sun.value.set(s.x * .5 + .5, s.y * .5 + .5, 0, on); this.pass(this.mAO, this.ao); }
    // aspal kering dilewati di dalam shader; kaca gedung dekat dihitung kapan saja
    const sr = this.q.ao && !U.uUnder.value && c.position.y < 420 && this.scene === this.kota?.parent ? 1 : 0; F.sr.value = sr;
    if (sr > .001) { const a = this.mSR.uniforms; a.tD.value = D; a.t.value = this.rt.texture; a.pI.value.copy(c.projectionMatrixInverse); a.P.value.copy(c.projectionMatrix); a.V.value.copy(c.matrixWorldInverse); a.vI.value.copy(c.matrixWorld); a.R.value.set(this.W, this.H); this.pass(this.mSR, this.srt); } F.tS.value = this.srt.texture;
    F.sh.value.forEach((v, i) => { const q = this.shk[i]; if (!q) { v.w = 0; return; } const d = q.p.distanceTo(c.position), n = q.p.clone().project(c), k = q.t / 1.1; if (n.z > 1 || d < 2) { v.w = 0; return; } const R = q.r * (1 - (1 - k) ** 2.2) * 7; v.set(n.x * .5 + .5, n.y * .5 + .5, R / d * c.projectionMatrix.elements[5] * .5, Math.min(.03, .22 * q.r / d) * (1 - k) ** 1.6); });
    let src = this.rt; this.bl.forEach((b, i) => { const u = this.mDn.uniforms; u.t.value = src.texture; u.e.value.set(1 / src.width, 1 / src.height).multiplyScalar(RINGAN && !i ? 1.8 : 1); u.th.value = i ? 0 : 1.06 - U.uNight.value * .23; u.ap.value = i ? 0 : this.asap.u.uAsap.value; this.pass(this.mDn, b); src = b; });
    r.autoClear = false; for (let i = this.bl.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = this.bl[i].texture; u.e.value.set(1.4 / this.bl[i].width, 1.4 / this.bl[i].height); u.k.value = 1; this.pass(this.mUp, this.bl[i - 1]); } r.autoClear = ac;
    F.t.value = this.rt.texture; F.tB.value = this.bl[0].texture; F.tA.value = this.ao.texture; F.ex.value = this.ex; F.aoK.value = this.q.ao ? 1 : 0; F.ray.value.copy(U.uFogSun.value).multiplyScalar(.55); F.R.value.set(this.W, this.H); F.sp.value = this.speedFx || 0; F.hurt.value = this.hurt || 0; F.sl.value = clamp(this.silau || 0, 0, 1); this.pass(this.mFin, null);
  }
}
