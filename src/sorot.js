// Cahaya panggung: berkas lampu kepala putar, laser, lampu langit, konfeti, dan kembang api. Semuanya ditambahkan ke gambar tanpa mengubah kedalaman; gerak konfeti dan kembang api dihitung di shader dari waktu mulainya.
import * as THREE from 'three';
import { U, UNI, NOISE, KABUT } from './shared.js';

const { sin, cos } = Math;
export const TAMBAH = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** sekumpulan berkas: letak O, arah D, panjang, lebar, sebaran, warna; diisi tiap frame lalu digambar sekaligus */
export class Berkas {
  constructor(env, n) {
    const g = this.g = new THREE.InstancedBufferGeometry(), A = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }, P = [], I = []; this.max = n; this.n = 0; for (let i = 0; i <= 6; i++) for (const s of [-1, 1]) P.push(s, i / 6, 0); for (let i = 0; i < 6; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } const m = P.length / 3; P.push(-1, 0, 1, 1, 0, 1, -1, 1, 1, 1, 1, 1); I.push(m, m + 1, m + 3, m, m + 3, m + 2);
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); this.O = A('iO'); this.D = A('iD'); this.C = A('iC'); g.instanceCount = 0;
    // iO letak + jari-jari pangkal, iD arah + panjang, iC warna + sebaran per meter
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U }, ...TAMBAH, side: 2, vertexShader: UNI + NOISE + KABUT + `attribute vec4 iO,iD,iC;varying vec3 vC,vW;varying vec3 vQ;
      void main(){gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vW=vQ=vec3(0.);if(dot(iC.rgb,vec3(1.))<.003||uShow>.5||uUnder>.5)return;vec3 D=iD.xyz;float L=iD.w;
        if(position.z>.5){vec3 V=cameraPosition-iO.xyz;float d=length(V);V/=d;float k=pow(max(dot(V,D),0.),mix(90.,18.,smoothstep(.0,.05,iC.w))),r=iO.w*2.2+d*(.0016+.030*k);vec3 X=normalize(cross(vec3(0.,1.,0.),V)+vec3(1e-4,0.,0.)),Y=cross(V,X);vec2 q=vec2(position.x,position.y*2.-1.);vW=iO.xyz+(X*q.x+Y*q.y)*r+V*.3;vQ=vec3(q,-1.);vC=iC.rgb*(.8+9.*k)*exp(-d*uFogDen*.6);}
        else{float t=position.y;t=t*t*.6+t*.4;vec3 P=iO.xyz+D*L*t,V=normalize(cameraPosition-P),S=cross(D,V);float l=length(S);S/=max(l,1e-3);float w=iO.w+L*t*iC.w,d=distance(cameraPosition,P);w=max(w,d*.0011);vW=P+S*position.x*w;vQ=vec3(position.x,t,L);vC=iC.rgb*mix(.35,1.,l)*(iO.w*3.+.4)/(iO.w*3.+.4+L*t*iC.w)*exp(-d*uFogDen*.6);}
        gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`, fragmentShader: `uniform sampler2D uNoise;uniform float uTime,uNight;varying vec3 vC,vW,vQ;
      void main(){vec3 c;if(vQ.z<0.){float r=dot(vQ.xy,vQ.xy);if(r>1.)discard;c=vC*(exp(-r*14.)*1.6+(1.-r)*(1.-r)*.22);}
        else{float x=clamp(vQ.x,-1.,1.),e=1.-x*x,t=clamp(vQ.y,0.,1.);float h=texture2D(uNoise,vW.xz*.021+vW.y*.017+uTime*vec2(.011,.007)).r*.6+texture2D(uNoise,vW.xy*.06+vW.z*.031-uTime*vec2(.02,.013)).g*.4;c=vC*e*e*(.55+.45*e)*(1.-t)*(1.-t*.5)*smoothstep(.12,.72,h)*1.25*smoothstep(.1,2.2,vW.y);}
        gl_FragColor=vec4(c*mix(.10,1.,uNight),0.);}` })); this.m.frustumCulled = false; this.m.renderOrder = 7; env.scene.add(this.m);
  }
  mulai() { this.n = 0; }
  /** o letak, d arah satuan, L panjang, r0 jari-jari, s sebaran, w [r, g, b], k terang */
  isi(ox, oy, oz, dx, dy, dz, L, r0, s, w, k) { const i = this.n; if (i >= this.max || k < .004) return; this.n++; this.O.array.set([ox, oy, oz, r0], i * 4); this.D.array.set([dx, dy, dz, L], i * 4); this.C.array.set([w[0] * k, w[1] * k, w[2] * k, s], i * 4); }
  selesai() { this.g.instanceCount = this.n; this.m.visible = this.n > 0; for (const a of [this.O, this.D, this.C]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
}

/** konfeti: ditembakkan dari tepi panggung lalu melayang turun. t0 = saat ditembakkan */
export class Konfeti {
  constructor(env, n, P) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4), b = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const p = P[i % P.length]; a.set([p[0], p[1], p[2], Math.random()], i * 4); b.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); } g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = n; this.t = -99;
    this.u = { uK: { value: -1 } }; this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u }, side: 2, vertexShader: UNI + NOISE + KABUT + `attribute vec4 iA,iB;uniform float uK;uniform vec4 uAngin;varying vec3 vC,vS;
      void main(){gl_Position=vec4(2.,2.,2.,1.);vC=vS=vec3(0.);float t=uK-iA.w*1.6;if(t<=0.)return;float a=(iB.x-.5)*2.6,v=15.+13.*iB.y,k=1.5+iB.w*.8;vec3 d=normalize(vec3(sin(a)*.62+(iB.z-.5)*.4,1.,-.52-.35*iB.w));float q=(1.-exp(-t*k))/k;vec3 P=iA.xyz+d*v*q;float vt=.9+.7*iB.z;P.y-=vt*max(0.,t-q*1.1);P.xz+=uAngin.xy*t*.10+vec2(sin(t*(1.6+iB.x)+iB.y*40.),cos(t*(1.3+iB.z)+iB.x*50.))*(.25+.1*t);if(P.y<.42){P.y=.40+.02*iB.x;}if(t>26.)return;
        float r=t*(5.+7.*iB.w)*step(.45,P.y)+iB.x*9.,c=cos(r),s=sin(r),e=iB.y*6.28,ce=cos(e),se=sin(e);vec3 X=vec3(ce,0.,se),Y=vec3(-se*s,c,ce*s),N=cross(X,Y);if(P.y<.45){Y=vec3(-se,0.,ce);N=vec3(0.,1.,0.);}float z=mix(.034,.050,iB.z);vec3 W=P+X*position.x*z+Y*position.y*z*.62;
        vec3 w=iB.w<.45?vec3(.34,.09,.80):iB.w<.68?vec3(.78,.76,.84):iB.w<.88?vec3(.60,.38,.95):vec3(.95,.70,.24);vec3 L=normalize(vec3(.1,.6,.8)),V=normalize(cameraPosition-P);float sp=pow(abs(dot(N,normalize(L+V))),24.);vec3 il=mix(uHor,uZen,.4)*.8+uSunCol*.318*abs(dot(N,uSunDir))+konser(P,vec3(0.,1.,0.));vC=w*il+vec3(.8,.7,1.)*sp*(uNight*.9+.25);vS=applyFog(vec3(0.),P);vC=vC*(applyFog(vec3(1.),P)-vS);gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`, fragmentShader: 'varying vec3 vC,vS;void main(){gl_FragColor=vec4(vC+vS,1.);}' })); this.m.frustumCulled = false; this.m.visible = false; env.scene.add(this.m);
  }
  tembak() { this.t = 0; }
  update(dt) { if (this.t < 0) return; this.t += dt; this.u.uK.value = this.t; this.m.visible = this.t < 27; if (this.t > 28) this.t = -99; }
}

/** kembang api: tiap letusan punya pusat, warna, waktu mulai; titiknya mengembang lalu jatuh */
export class KembangApi {
  constructor(env, letus = 14, per = 170) {
    const n = letus * per, a = new Float32Array(n * 4), id = new Float32Array(n); for (let i = 0; i < n; i++) { const y = 1 - 2 * ((i % per) + .5) / per, r = Math.sqrt(1 - y * y), p = i * 2.39996; a.set([cos(p) * r, y, sin(p) * r, Math.random()], i * 4); id[i] = i / per | 0; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aP', new THREE.BufferAttribute(a, 4)); g.setAttribute('aN', new THREE.BufferAttribute(id, 1)); this.L = letus; this.i = 0; this.u = { uF: { value: Array.from({ length: letus }, () => new THREE.Vector4(0, 0, 0, -99)) }, uW: { value: Array.from({ length: letus }, () => new THREE.Vector4(1, 1, 1, 60)) }, uSk: { value: 1000 } }; this.jd = [];
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, ...this.u }, ...TAMBAH, vertexShader: `attribute float aN;attribute vec4 aP;uniform vec4 uF[${letus}],uW[${letus}];uniform float uTime,uSk,uFogDen;varying vec3 vC;void main(){int i=int(aN+.5);vec4 f=uF[i],w=uW[i];float t=uTime-f.w,h=aP.w;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);if(t<0.||t>3.6)return;float e=1.-exp(-t*2.1);vec3 P=f.xyz+aP.xyz*w.w*e*(.86+.14*h);P.y-=t*t*2.6;vec4 q=projectionMatrix*viewMatrix*vec4(P,1.);float d=q.w,k=exp(-t*1.05)*smoothstep(3.6,2.2,t)*(t>1.3?.35+.9*step(.55,fract(h*37.+t*7.)):1.);vC=(mix(vec3(1.5,1.4,1.6),w.rgb,smoothstep(0.,.35,t)))*k*2.6*exp(-d*uFogDen*.5);gl_PointSize=clamp(uSk*(1.1+.7*h)/d,1.6,26.);gl_Position=q;}`, fragmentShader: 'uniform float uNight;varying vec3 vC;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;gl_FragColor=vec4(vC*(exp(-r*7.)*1.4+(1.-r)*.25)*mix(.30,1.,uNight),0.);}' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7; this.env = env; env.scene.add(this.m);
  }
  /** letuskan di x, y, z setelah tunda detik */
  tembak(x, y, z, w, R = 55, tunda = 0) { const i = this.i = (this.i + 1) % this.L; this.u.uF.value[i].set(x, y, z, U.uTime.value + tunda); this.u.uW.value[i].set(w[0], w[1], w[2], R); this.akhir = U.uTime.value + tunda + 4; }
  update() { this.m.visible = (this.akhir || 0) > U.uTime.value; if (this.m.visible) this.u.uSk.value = this.env.rt.height / (2 * Math.tan(this.env.cam.fov * Math.PI / 360)); }
}

/** Kipas emas di atas atap GBK. Satu pita per percikan, dengan jejak yang jatuh mengikuti gravitasi. */
export class KipasAtap {
  constructor(env, pusat, hemat) {
    const g = new THREE.InstancedBufferGeometry(), P = [], I = [], O = [], V = [], ruas = hemat ? 12 : 22;
    for (let i = 0; i <= ruas; i++) {
      const j = i * 2; P.push(-1, i / ruas, 0, 1, i / ruas, 0);
      if (i) I.push(j - 2, j - 1, j, j - 1, j + 1, j);
    }
    const n = 24, lebar = hemat ? 5 : 8;
    for (let i = 0; i < n; i++) {
      const a = i * Math.PI * 2 / n, x = cos(a), z = sin(a);
      for (let j = -lebar; j <= lebar; j++) {
        const u = j / lebar, tinggi = j % 4 === 0, laju = tinggi ? 27 + 3 * sin(i * 47 + j) : 17 + cos(j * 7);
        const v = u * (tinggi ? 17 : 13), luar = tinggi ? 8 : 2;
        O.push(pusat.x + x * 93, 43.4, pusat.z + z * 114, (i % 3) * .055 + Math.abs(u) * .1);
        V.push(x * luar - z * v, laju - 4 * u * u, z * luar + x * v, tinggi ? 1 : 0);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    g.setAttribute('iO', new THREE.InstancedBufferAttribute(new Float32Array(O), 4));
    g.setAttribute('iV', new THREE.InstancedBufferAttribute(new Float32Array(V), 4)); g.instanceCount = O.length / 4;
    this.waktu = { value: 0 };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...TAMBAH, side: THREE.DoubleSide, forceSinglePass: true,
      uniforms: { uUmur: this.waktu },
      vertexShader: `attribute vec4 iO,iV;uniform float uUmur;varying vec3 vApi;
        void main(){
          float umur=uUmur-iO.w,ekor=position.y,t=max(0.,umur-ekor*mix(.62,.93,iV.w));
          vec3 p=iO.xyz+iV.xyz*t-vec3(0.,5.8*t*t,0.);
          vec3 n=cross(iV.xyz-vec3(0.,11.6*t,0.),cameraPosition-p);
          float lebar=mix(.40,.23,iV.w)*(.35+.65*(1.-ekor)+1.2*exp(-ekor*22.));
          p+=position.x*lebar*n/max(.001,length(n));
          float akhir=mix(1.22,3.3,iV.w);
          vApi=vec3(position.x,ekor,smoothstep(0.,.09,t)*(1.-smoothstep(akhir*.52,akhir,umur)));
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `varying vec3 vApi;
        void main(){
          vec3 c=mix(vec3(5.5,.10,.025),vec3(3.9,2.22,.18),smoothstep(.0,.17,vApi.y));
          gl_FragColor=vec4(c*vApi.z*pow(max(0.,1.-abs(vApi.x)),1.4)*pow(max(0.,1.-vApi.y),1.35),0.);
        }` }));
    this.m.visible = false; this.m.frustumCulled = false; this.m.renderOrder = 8; env.scene.add(this.m);
  }
  update(detik, aktif) {
    this.waktu.value = detik;
    this.m.visible = aktif && this.waktu.value < 3.55;
  }
}
