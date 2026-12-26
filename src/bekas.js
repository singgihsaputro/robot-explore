// Bekas yang menempel di dinding, atap, atau lantai: lubang peluru, kaca retak, jelaga, sayatan, dan lelehan.
// Digambar sebagai pengali warna di atas permukaan yang sudah ada, jadi mengikuti terang gelapnya. Menghilang bila dindingnya runtuh.
import * as THREE from 'three';
import { U } from './shared.js';
const V3 = THREE.Vector3;
/** jenis bekas */
export const PELURU = 0, KACA = 1, JELAGA = 2, SAYAT = 3, LELEH = 4;
const UMUR = 90;
const VERT = /* glsl */`
attribute vec4 b0,b1,b2;varying vec2 vP;flat varying vec4 vJ;varying float vD;uniform float uTime;
void main(){vec3 n=b1.xyz,u=normalize(b2.xyz-n*dot(b2.xyz,n)),v=cross(n,u);float j=floor(b1.w);vP=position.xy*2.;vJ=vec4(j,fract(b1.w),uTime-b2.w,b0.w);
  vec2 q=position.xy*b0.w;if(j>2.5&&j<3.5)q.y*=.075;vec4 m=viewMatrix*vec4(b0.xyz+n*.012+u*q.x+v*q.y,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const DERAU = /* glsl */`varying vec2 vP;flat varying vec4 vJ;varying float vD;uniform sampler2D uNoise;
float dr(vec2 p){return texture2D(uNoise,p+vJ.y*vec2(7.3,3.1)).r;}`;
const KALI = DERAU + /* glsl */`
void main(){float j=vJ.x,s=vJ.y,r=length(vP)*(j>.5&&j<1.5?4.6:1.),a=atan(vP.y,vP.x),n1=dr(vP*.17),n2=dr(vP*.71+.4);vec3 m=vec3(1.);if(r>1.&&j<1.5)discard;
  if(j<1.5){float e=.36+.34*(n1-.35)+.035*sin(a*5.+s*40.),ck=smoothstep(e,e-.09,r),sh=.5+.5*dot(vP/max(length(vP),.001),vec2(.45,.89));
    m=mix(m,vec3(1.16,1.14,1.09)*(.60+.60*sh)*(.8+.4*n2),ck);m*=1.-.34*smoothstep(1.,.3,r+(n1-.5)*.4)*(1.-ck);m=mix(m,vec3(.035),smoothstep(.17,.11,r));}
  else if(j<2.5){float f=smoothstep(1.,.12,r+(n1-.5)*.9)*(.75+.5*n2);m=mix(m,vec3(.095,.088,.082),clamp(f,0.,1.)*.88);}
  else if(j<3.5){float w=(1.-pow(abs(vP.x),2.6))*(.42+.35*n1),d=abs(vP.y+(n2-.5)*.25);m=mix(m,vec3(1.45),smoothstep(w*1.9,w*1.2,d)*.55);m=mix(m,vec3(.05),smoothstep(w,w*.5,d));}
  else{float f=smoothstep(1.,.22,r+(n1-.5)*.6);m=mix(m,vec3(.06,.052,.047),f*.93);}
  float k=(1.-smoothstep(90.,190.,vD))*(1.-smoothstep(${(UMUR - 6).toFixed(1)},${UMUR.toFixed(1)},vJ.z));gl_FragColor=vec4(mix(vec3(1.),m,k),1.);}`;
const PIJAR = DERAU + /* glsl */`
void main(){float j=vJ.x,r=length(vP),t=vJ.z;float g=0.;if(j<.5)g=smoothstep(.24,.05,r)*smoothstep(.35,0.,t)*1.4;else if(j>3.5)g=smoothstep(.78,.0,r+(dr(vP*.4)-.5)*.5)*exp(-t*1.05);if(g<.004)discard;
  gl_FragColor=vec4(mix(vec3(1.6,.10,.012),vec3(4.2,1.5,.35),g)*g*(1.-smoothstep(90.,190.,vD)),1.);}`;

/** garis retak kaca. Hanya tampak di permukaan yang memantul (alfa tujuan di bawah 1), jadi beton di antara jendela tidak ikut retak */
const RETAK = DERAU + /* glsl */`
uniform float uNight;
void main(){if(vJ.x<.5||vJ.x>1.5)discard;float s=vJ.y,r=length(vP),a=atan(vP.y,vP.x),L=0.;for(int i=0;i<9;i++){float f=float(i),b=(f+.8*fract(sin(f*12.9+s*91.)*437.5))*.698,d=sin(a-b+.10*sin(r*9.+f))*r,q=cos(a-b),g=.45+.55*fract(sin(f*7.7+s*31.)*917.1);if(q>0.&&r<g)L=max(L,smoothstep(.020,.004,abs(d))*smoothstep(g,g*.6,r));}
  for(int i=0;i<3;i++){float g=.16+.17*float(i)+.05*sin(a*3.+float(i)*2.+s*20.);L=max(L,smoothstep(.014,.003,abs(r-g))*step(.35,fract(a*1.3+float(i)*.37+s*9.))*(.9-.2*float(i)));}
  L=max(L,smoothstep(.17,.05,r)*dr(vP*.71+.4))*smoothstep(.045,.06,r);if(L<.01)discard;
  gl_FragColor=vec4(mix(vec3(1.5,1.6,1.7),vec3(.10,.11,.13),uNight)*L*(1.-smoothstep(90.,190.,vD))*(1.-smoothstep(${(UMUR - 6).toFixed(1)},${UMUR.toFixed(1)},vJ.z)),1.);}`;

export class Bekas {
  constructor(env, n = 180) {
    this.n = n; this.i = 0; this.isi = 0; this.cek = 0; const g = this.g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.instanceCount = 0;
    for (const k of ['b0', 'b1', 'b2']) { const a = this[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
    const m = (fragmentShader, o) => { const w = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uNoise: U.uNoise, uNight: U.uNight }, vertexShader: VERT, fragmentShader, transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, ...o })); w.frustumCulled = false; w.visible = false; env.scene.add(w); return w; };
    this.kali = m(KALI, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.kali.renderOrder = 4;
    this.pijar = m(PIJAR, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.pijar.renderOrder = 5; this.tp = -99;
    this.retak = m(RETAK, { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneMinusDstAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.retak.renderOrder = 5; this.tk = -999;
  }
  /** p titik, n arah permukaan, jenis, s lebar (meter), arah = memanjang ke mana (sayatan) */
  tempel(p, n, jenis, s, arah) {
    const i = this.i, u = arah && Math.abs(arah.clone().normalize().dot(n)) < .98 ? arah : Math.abs(n.y) > .9 ? new V3(Math.sin(i * 2.4), 0, Math.cos(i * 2.4)) : new V3(-n.z, .6 * Math.sin(i * 1.7), n.x);
    this.b0.setXYZW(i, p.x, p.y, p.z, s); this.b1.setXYZW(i, n.x, n.y, n.z, jenis + Math.random() * .98); this.b2.setXYZW(i, u.x, u.y, u.z, U.uTime.value); this.kotor(i); this.i = (i + 1) % this.n; this.isi = Math.min(this.n, this.isi + 1); this.g.instanceCount = this.isi; if (jenis === LELEH || jenis === PELURU) this.tp = U.uTime.value; if (jenis === KACA) this.tk = U.uTime.value;
  }
  kotor(i) { for (const k of ['b0', 'b1', 'b2']) { const a = this[k]; a.addUpdateRange(i * 4, 4); a.needsUpdate = true; } }
  /** hilangkan bekas di sekitar p, misalnya karena panelnya lepas; tegak = berapa pun tingginya (menara roboh) */
  hapus(p, r, tegak) { const a = this.b0.array; for (let i = 0; i < this.isi; i++) { const k = i * 4; if (a[k + 3] && (a[k] - p.x) ** 2 + (tegak ? 0 : (a[k + 1] - p.y) ** 2) + (a[k + 2] - p.z) ** 2 < r * r) { a[k + 3] = 0; this.kotor(i); } } }
  bersih() { this.b0.array.fill(0); this.b0.clearUpdateRanges(); this.b0.needsUpdate = true; this.isi = this.i = 0; this.g.instanceCount = 0; }
  /** padat(x, y, z) memeriksa apakah dindingnya masih ada; beberapa bekas diperiksa tiap frame */
  update(padat) {
    const t = U.uTime.value; if (this.isi && padat) for (let q = 0; q < 3; q++) { const i = this.cek = (this.cek + 1) % this.isi, k = i * 4, a = this.b0.array, n = this.b1.array; if (!a[k + 3]) continue; if (t - this.b2.array[k + 3] > UMUR || n[k + 1] < .9 && !padat(a[k] - n[k] * .3, a[k + 1] - n[k + 1] * .3, a[k + 2] - n[k + 2] * .3)) { a[k + 3] = 0; this.kotor(i); } }
    this.kali.visible = this.isi > 0; this.pijar.visible = this.isi > 0 && t - this.tp < 5; this.retak.visible = this.isi > 0 && t - this.tk < UMUR;
  }
}
