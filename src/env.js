// Renderer, langit, waktu (pagi/siang/senja/malam), hujan, bayangan, dan pasca-proses.
import * as THREE from 'three';
import { U, UNI, NOISE, SKYF, SEA, clamp, lerp, damp, makeNoise, sstep } from './shared.js';

export const QUAL = {
  rendah: { pr: 1, msaa: 0, ao: 0, sh: 1024, far: 0, nearR: 110, house: 1100, thin: .55, tree: 260, treeFar: 700, car: 90, part: .45, det: 420, tower: 14 },
  sedang: { pr: 1.25, msaa: 2, ao: 1, sh: 2048, far: 2048, nearR: 170, house: 2000, thin: .8, tree: 380, treeFar: 1300, car: 170, part: .75, det: 650, tower: 30 },
  tinggi: { pr: 1.6, msaa: 4, ao: 1, sh: 4096, far: 4096, nearR: 230, house: 3000, thin: 1, tree: 520, treeFar: 2000, car: 260, part: 1, det: 900, tower: 50 },
};
const TOD = {
  pagi:  { el: 17, az: 82, sun: [1, .74, .5], si: 5.2, zen: [.15, .31, .62], hor: [.72, .66, .60], fs: [1.6, .98, .54], env: .66, den: 1.9e-4, night: 0, ex: .92 },
  siang: { el: 52, az: 35, sun: [1, .93, .82], si: 6.2, zen: [.12, .32, .74], hor: [.62, .74, .86], fs: [.95, .95, .92], env: .62, den: 1.15e-4, night: 0, ex: .82 },
  senja: { el: 9, az: -80, sun: [1, .5, .22], si: 5.4, zen: [.13, .2, .44], hor: [.72, .46, .34], fs: [2.3, 1.0, .36], env: .85, den: 2.2e-4, night: .25, ex: 1.02 },
  malam: { el: 42, az: -35, sun: [.55, .68, 1], si: 1.5, zen: [.008, .016, .042], hor: [.075, .066, .078], fs: [.12, .11, .125], env: 1.15, den: 1.9e-4, night: 1, ex: 1.35 },
};
export const TODS = Object.keys(TOD);

const FS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Env {
  constructor(canvas, q) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(58, 1, .6, 30000); this.scale = 1;
    U.uNoise.value = makeNoise();
    this.cur = structuredClone(TOD.senja); this.tgt = TOD.senja; this.tod = 'senja'; this.rain = 0; this.rainT = 0; this.flash = 0;
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; this.scene.add(sun, sun.target);
    this.fill = new THREE.HemisphereLight(0xffffff, 0x8a7f70, .25); this.scene.add(this.fill);
    this.lamps = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffa050, 0, 260, 1.6); this.scene.add(l); return l; });
    this.sky(); this.post(); this.setQ(q); this.farCasters = []; this.farPos = new THREE.Vector3(1e9, 0, 0); this.farDirty = true; this.farT = 0; this.envT = -1;
  }
  setQ(q) {
    this.q = q; const s = this.sun.shadow; s.mapSize.set(q.sh, q.sh); s.map?.dispose(); s.map = null; const c = s.camera; c.left = c.bottom = -q.nearR; c.right = c.top = q.nearR; c.near = 1; c.far = 1400; c.updateProjectionMatrix(); s.bias = -.0006; s.normalBias = .28; s.radius = 2.2; U.uNearR.value = q.nearR;
    this.farRT?.dispose(); this.farRT = null; U.uFarOn.value = 0;
    if (q.far) { const t = this.farRT = new THREE.WebGLRenderTarget(q.far, q.far, { depthTexture: new THREE.DepthTexture(q.far, q.far, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; U.uFarSh.value = t.depthTexture; } else U.uFarSh.value = this.black;
    this.farDirty = true; this.resize();
  }
  sky() {
    const mat = this.skyMat = new THREE.ShaderMaterial({
      uniforms: { ...U, uCloud: { value: 1 } }, side: THREE.BackSide, depthWrite: false, depthTest: false,
      vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      fragmentShader: UNI + NOISE + SKYF + /* glsl */`varying vec3 vD;uniform float uCloud;
      void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
        if(uUnder>.5){gl_FragColor=vec4(uSeaCol*(.35+.9*max(d.y*.5+.5,0.))*exp(min(cameraPosition.y,0.)*.022),1.);return;}
        float s=max(dot(d,uSunDir),0.);
        if(d.y>.005){
          vec2 p=d.xz/(d.y+.12);float n1=texture2D(uNoise,p*.055+uTime*.0004).r,n2=texture2D(uNoise,p*.21-uTime*.0007).g,n3=texture2D(uNoise,p*.8).b;
          float cl=n1*.62+n2*.28+n3*.1;float cv=smoothstep(mix(.50,.30,uWet),mix(.66,.56,uWet),cl);
          float l2=texture2D(uNoise,(p+uSunDir.xz*.35)*.055+uTime*.0004).r*.62+n2*.38;float lit=clamp(.55+(cl-l2)*5.,0.,1.);
          vec3 dark=mix(uHor,uZen,.35)*.75,br=mix(uHor*1.15,uFogSun*1.1+uSunCol*.12,.35+.65*pow(s,3.));
          vec3 cc=mix(dark,br,lit)*mix(1.,.55,uWet);c=mix(c,cc,cv*uCloud*smoothstep(.0,.16,d.y)*.92);
          float ci=smoothstep(.5,.8,texture2D(uNoise,p*vec2(.03,.16)+3.).g);c=mix(c,mix(uHor,uFogSun,.4+.5*s)*1.1,ci*.28*(1.-cv)*smoothstep(.05,.3,d.y));
          vec2 g=d.xz/(d.y+.4)*150.;vec2 id=floor(g);float st=step(.988,h21(id))*smoothstep(.35,.0,length(fract(g)-.5));c+=st*uNight*uNight*(1.-cv)*.8*(.6+.4*sin(uTime*3.+h21(id)*40.));
          c+=mix(uSunCol*9.,vec3(1.1,1.15,1.25),step(.5,uNight))*smoothstep(mix(.99985,.99972,step(.5,uNight)),.99992,s)*(1.-cv*.85)*uSunVis;
        }
        gl_FragColor=vec4(c,1.);}`,
    });
    const g = new THREE.SphereGeometry(100, 32, 20); this.dome = new THREE.Mesh(g, mat); this.dome.frustumCulled = false; this.dome.renderOrder = -100; this.scene.add(this.dome);
    this.envScene = new THREE.Scene(); const e = new THREE.Mesh(g, mat); this.envScene.add(e);
    const gr = new THREE.Mesh(new THREE.CircleGeometry(90, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), this.envGround = new THREE.MeshBasicMaterial({ color: 0x555049 })); this.envGround.onBeforeCompile = (h) => { Object.assign(h.uniforms, U); h.fragmentShader = h.fragmentShader.replace('#include <fog_fragment>', ''); }; this.envScene.add(gr);
    this.pm = new THREE.PMREMGenerator(this.r); this.black = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.black.needsUpdate = true;
  }
  setTod(n, now) { this.tod = n; this.tgt = TOD[n]; if (now) { this.cur = structuredClone(TOD[n]); this.envT = -1; } this.envLeft = 3; }
  mark() { this.farDirty = true; }
  update(dt, t, focus, under) {
    const c = this.cur, g = this.tgt, k = 1 - Math.exp(-1.6 * dt); let moved = 0;
    for (const n of ['el', 'az', 'si', 'env', 'den', 'night', 'ex']) { const o = c[n]; c[n] += (g[n] - c[n]) * k; if (n === 'el' || n === 'az') moved += Math.abs(c[n] - o); }
    for (const n of ['sun', 'zen', 'hor', 'fs']) for (let i = 0; i < 3; i++) c[n][i] += (g[n][i] - c[n][i]) * k;
    this.rain = damp(this.rain, this.rainT, .7, dt); const w = this.rain, e = c.el * Math.PI / 180, a = c.az * Math.PI / 180, d = U.uSunDir.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e) * (c.el > 40 ? 1 : .45)).normalize();
    const grey = (v, m) => { const l = v[0] * .3 + v[1] * .5 + v[2] * .2; return v.map((x) => lerp(x, l * .8, m)); }, hv = grey(c.hor, w * .75), zv = grey(c.zen, w * .8).map((x, i) => lerp(x, hv[i] * .7, w * .7)), fv = grey(c.fs, w * .85).map((x, i) => lerp(x, hv[i], w * .8));
    U.uHor.value.fromArray(hv); U.uZen.value.fromArray(zv); U.uFogSun.value.fromArray(fv); U.uSunCol.value.fromArray(c.sun).multiplyScalar(c.si * (1 - .75 * w)); U.uSunVis.value = 1 - w;
    U.uFogDen.value = c.den * (1 + 2.2 * w); U.uNight.value = clamp(c.night + w * .15, 0, 1); U.uWet.value = w; U.uTime.value = t; U.uUnder.value = under ? 1 : 0;
    const sk = clamp(1 - c.night, .02, 1); U.uSeaCol.value.set(.012, .17, .21).multiplyScalar(.25 + 1.1 * sk);
    this.sun.color.setRGB(...c.sun); this.sun.intensity = c.si * (1 - .8 * w); this.sun.position.copy(focus).addScaledVector(d, 600); this.sun.target.position.copy(focus);
    { // tempelkan kamera bayangan ke grid texel supaya tidak bergetar
      const tx = 2 * this.q.nearR / this.q.sh, m = new THREE.Matrix4().lookAt(d, new THREE.Vector3(), THREE.Object3D.DEFAULT_UP), i = m.clone().invert(), p = focus.clone().applyMatrix4(i); p.x = Math.round(p.x / tx) * tx; p.y = Math.round(p.y / tx) * tx; p.applyMatrix4(m); this.sun.target.position.copy(p); this.sun.position.copy(p).addScaledVector(d, 700); U.uNearC.value.copy(p);
    }
    this.fill.intensity = .2 + .16 * c.night; this.scene.environmentIntensity = c.env; this.ex = c.ex * (under ? 1.25 : 1);
    this.flash = Math.max(0, this.flash - dt * 2.4); U.uFlash.value.w = this.flash; for (const l of this.lamps) l.intensity *= Math.exp(-dt * 5);
    // peta lingkungan diperbarui hanya saat langit berubah
    this.envT -= dt; if (this.envT < 0 || (this.envLeft > 0 && moved > .0005 && this.envT < 4.4)) { this.envT = 5; this.envLeft -= .1; if (this.dirtyEnv(moved, w)) { const o = this.scene.environment, uu = U.uUnder.value; U.uUnder.value = 0; const t2 = this.pm.fromScene(this.envScene, 0, .1, 200); U.uUnder.value = uu; this.scene.environment = t2.texture; this.envRT?.dispose(); this.envRT = t2; } }
    // bayangan kota jauh: dirender ulang sesekali saja
    this.farT -= dt; if (this.farRT && (this.farPos.distanceTo(focus) > 260 || moved > .02 || this.farDirty) && this.farT < 0) this.renderFar(focus, d);
  }
  dirtyEnv(m, w) { const k = [this.cur.el, this.cur.hor[0], this.cur.zen[2], w].map((x) => x.toFixed(2)).join(); if (k === this.envKey) return false; this.envKey = k; return true; }
  renderFar(focus, d) {
    this.farT = 1.4; this.farDirty = false; this.farPos.copy(focus); const R = 1900, c = this.farCam ||= new THREE.OrthographicCamera(-R, R, R, -R, 10, 9000); c.layers.set(2);
    c.position.copy(focus).setY(0).addScaledVector(d, 4500); c.up.set(0, 0, 1); c.lookAt(focus.x, 0, focus.z); c.updateMatrixWorld(); const L = this.farCasters, sw = [];
    for (const m of L) if (m.customDepthMaterial) { sw.push([m, m.material]); m.material = m.customDepthMaterial; m.layers.enable(2); }
    const r = this.r, sm = r.shadowMap.autoUpdate, bg = this.scene.background; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.farRT); r.clear(); r.render(this.scene, c); r.setRenderTarget(null); r.shadowMap.autoUpdate = sm; for (const [m, o] of sw) m.material = o;
    U.uFarMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); U.uFarOn.value = 1;
  }
  boom(p, k = 1, col) { this.flash = Math.min(1.4, this.flash + k * .8); U.uFlash.value.set(p.x, p.y, p.z, this.flash); if (col) U.uFlashC.value.fromArray(col); const l = this.lamps[this.li = ((this.li || 0) + 1) % 3]; l.position.copy(p); l.intensity = 9000 * k; l.color.setRGB(...(col || [1, .55, .22])); }

  // ---------- pasca-proses ----------
  post() {
    const q = this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(q); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const M = (u, fs, o = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: fs, depthTest: false, depthWrite: false, ...o }), t = () => ({ value: null }), v2 = () => ({ value: new THREE.Vector2() });
    this.mAO = M({ tD: t(), pI: { value: new THREE.Matrix4() }, P: { value: new THREE.Matrix4() }, R: v2(), sun: { value: new THREE.Vector4() }, T: U.uTime }, /* glsl */`
      varying vec2 vUv;uniform sampler2D tD;uniform mat4 pI,P;uniform vec2 R;uniform vec4 sun;uniform float T;
      vec3 vp(vec2 u){float z=texture2D(tD,u).x;vec4 p=pI*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
      void main(){float z0=texture2D(tD,vUv).x;float ao=1.,ry=0.;float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        if(z0<1.){vec3 p=vp(vUv);if(-p.z<900.){vec2 e=1./R;vec3 a=vp(vUv+vec2(e.x,0.))-p,b=p-vp(vUv-vec2(e.x,0.)),c=vp(vUv+vec2(0.,e.y))-p,d=p-vp(vUv-vec2(0.,e.y));
          vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float s=0.;float rad=mix(2.6,9.,smoothstep(40.,400.,-p.z));float rs=min(rad*P[1][1]/-p.z*.5,.12);
          for(int i=0;i<11;i++){float f=(float(i)+n)/11.;float g=float(i)*2.4+n*6.283;vec2 o=vec2(cos(g),sin(g))*f*rs;o.x*=R.y/R.x;vec3 q=vp(vUv+o)-p;float l=length(q);s+=max(0.,dot(N,q)/(l+.001)-.08)*smoothstep(rad*1.4,rad*.3,l);}
          ao=mix(clamp(1.-s/11.*2.3,0.,1.),1.,smoothstep(500.,900.,-p.z));}}
        if(sun.w>.01){vec2 d=(sun.xy-vUv);float w=1.;for(int i=0;i<14;i++){vec2 u=vUv+d*(float(i)+n)/14.;w=1.-float(i)/18.;ry+=step(1.,texture2D(tD,clamp(u,.001,.999)).x)*w*smoothstep(.55,.0,length((u-sun.xy)*vec2(R.x/R.y,1.)));}ry*=sun.w/14.;}
        gl_FragColor=vec4(ao,ry,0.,1.);}`);
    this.mDn = M({ t: t(), e: v2(), th: { value: 0 } }, `varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float th;vec3 s(vec2 o){vec3 c=min(texture2D(t,vUv+o*e).rgb,vec3(24.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}return c;}
      void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.125+(s(vec2(2,0))+s(vec2(-2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625;gl_FragColor=vec4(c,1.);}`);
    this.mUp = M({ t: t(), e: v2(), k: { value: 1 } }, `varying vec2 vUv;uniform sampler2D t;uniform vec2 e;uniform float k;void main(){vec3 c=texture2D(t,vUv).rgb*.25;for(int i=0;i<4;i++){float x=float(i&1)*2.-1.,y=float(i>>1)*2.-1.;c+=texture2D(t,vUv+e*vec2(x,y)).rgb*.125+texture2D(t,vUv+e*vec2(x,y)*vec2(float(i==0||i==3),float(i==1||i==2))*1.4).rgb*.0625;}gl_FragColor=vec4(c*k,1.);}`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.mFin = M({ t: t(), tB: t(), tA: t(), tD: t(), nz: U.uNoise, ex: { value: 1 }, aoK: { value: 1 }, ray: { value: new THREE.Vector3() }, sp: { value: 0 }, un: U.uUnder, wet: U.uWet, T: U.uTime, R: v2(), hurt: { value: 0 }, night: U.uNight }, /* glsl */`
      varying vec2 vUv;uniform sampler2D t,tB,tA,tD,nz;uniform float ex,aoK,sp,un,wet,T,hurt,night;uniform vec3 ray;uniform vec2 R;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      void main(){vec2 u=vUv;vec2 c=u-.5;
        if(un>.5)u+=vec2(sin(u.y*22.+T*1.7),cos(u.x*19.+T*1.3))*.0022;
        if(wet>.2&&un<.5){vec2 g=vec2(u.x*R.x/R.y,u.y)*9.;g.y+=T*.35;vec2 id=floor(g);float h=fract(sin(dot(id,vec2(12.9,78.2)))*43758.);vec2 f=fract(g)-.5-vec2(h-.5,fract(h*7.)-.5)*.6;float d=smoothstep(.10,.0,length(f*vec2(1.,.8)))*step(.72,h)*wet;u+=f*d*.6;}
        vec3 col=texture2D(t,u).rgb;
        if(sp>.01){float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 a=col;for(int i=1;i<6;i++)a+=texture2D(t,u-c*sp*.05*(float(i)-n)*dot(c,c)*4.).rgb;col=a/6.;col.r=mix(col.r,texture2D(t,u-c*sp*.012).r,.5);}
        vec2 A=vec2(1.,0.);if(aoK>0.){vec2 e=1.6/R;A=(texture2D(tA,u+e).xy+texture2D(tA,u-e).xy+texture2D(tA,u+vec2(e.x,-e.y)).xy+texture2D(tA,u+vec2(-e.x,e.y)).xy)*.25;}
        col*=mix(vec3(1.),pow(vec3(A.x),vec3(1.,1.06,1.12)*1.25),aoK);col+=ray*A.y;col+=texture2D(tB,u).rgb*mix(.055,.085,night);
        col=aces(col*ex*1.35);float l=dot(col,vec3(.21,.72,.07));col=mix(vec3(l),col,1.1);col=mix(col,col*vec3(.94,1.,1.05),smoothstep(.45,0.,l)*.6);col*=1.-dot(c,c)*.62;
        col=mix(col,vec3(.7,.05,.02),hurt*dot(c,c)*1.6);col=mix(12.92*col,1.055*pow(max(col,1e-5),vec3(1./2.4))-.055,step(.0031308,col));col+=(fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(col,1.);}`);
  }
  resize() {
    const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, this.q.pr) * this.scale; this.r.setPixelRatio(p); this.r.setSize(w, h, false); const W = Math.max(2, Math.floor(w * p)), H = Math.max(2, Math.floor(h * p));
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.ao?.dispose(); this.bl?.forEach((b) => b.dispose());
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.q.msaa, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) }); this.ao = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false });
    this.bl = [1, 2, 3, 4, 5, 6].map((i) => new THREE.WebGLRenderTarget(Math.max(2, W >> i), Math.max(2, H >> i), { type: THREE.HalfFloatType, depthBuffer: false })); this.W = W; this.H = H;
  }
  pass(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); this.r.render(this.qs, this.qc); }
  render() {
    const r = this.r, c = this.cam; r.info.reset(); r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, c); const D = this.rt.depthTexture, F = this.mFin.uniforms, ac = r.autoClear;
    const s = U.uSunDir.value.clone().multiplyScalar(1e4).add(c.position).project(c), f = c.getWorldDirection(new THREE.Vector3()).dot(U.uSunDir.value), on = this.q.ao && f > .1 && !U.uUnder.value ? sstep(.1, .6, f) * U.uSunVis.value * (1 - U.uNight.value * .7) : 0;
    if (this.q.ao) { const a = this.mAO.uniforms; a.tD.value = D; a.pI.value.copy(c.projectionMatrixInverse); a.P.value.copy(c.projectionMatrix); a.R.value.set(this.W >> 1, this.H >> 1); a.sun.value.set(s.x * .5 + .5, s.y * .5 + .5, 0, on); this.pass(this.mAO, this.ao); }
    let src = this.rt; this.bl.forEach((b, i) => { const u = this.mDn.uniforms; u.t.value = src.texture; u.e.value.set(1 / src.width, 1 / src.height); u.th.value = i ? 0 : 1.15; this.pass(this.mDn, b); src = b; });
    r.autoClear = false; for (let i = this.bl.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = this.bl[i].texture; u.e.value.set(1.4 / this.bl[i].width, 1.4 / this.bl[i].height); u.k.value = 1; this.pass(this.mUp, this.bl[i - 1]); } r.autoClear = ac;
    F.t.value = this.rt.texture; F.tB.value = this.bl[0].texture; F.tA.value = this.ao.texture; F.ex.value = this.ex; F.aoK.value = this.q.ao ? 1 : 0; F.ray.value.copy(U.uFogSun.value).multiplyScalar(.55); F.R.value.set(this.W, this.H); F.sp.value = this.speedFx || 0; F.hurt.value = this.hurt || 0; this.pass(this.mFin, null);
  }
}
