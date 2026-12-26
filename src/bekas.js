// Bekas yang menempel di dinding, atap, atau lantai: lubang peluru, kaca retak, jelaga, sayatan, lelehan, dan plester gompal.
// Digambar sebagai pengali warna di atas permukaan yang sudah ada, jadi mengikuti terang gelapnya. Menghilang bila dindingnya runtuh.
import * as THREE from 'three';
import { U } from './shared.js';
const V3 = THREE.Vector3;
/** jenis bekas */
export const PELURU = 0, KACA = 1, JELAGA = 2, SAYAT = 3, LELEH = 4, GOMPAL = 5;
const UMUR = 90;
const VERT = /* glsl */`
attribute vec4 b0,b1,b2;varying vec2 vP;flat varying vec4 vJ;varying float vD;uniform float uTime;
void main(){vec3 n=b1.xyz,u=normalize(b2.xyz-n*dot(b2.xyz,n)),v=cross(n,u);float j=floor(b1.w);vP=position.xy*2.;vJ=vec4(j,fract(b1.w),uTime-b2.w,b0.w);
  vec2 q=position.xy*b0.w;if(j>2.5&&j<3.5)q.y*=.075;vec4 m=viewMatrix*vec4(b0.xyz+n*.012+u*q.x+v*q.y,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const DERAU = /* glsl */`varying vec2 vP;flat varying vec4 vJ;varying float vD;uniform sampler2D uNoise;
float dr(vec2 p){return texture2D(uNoise,p+vJ.y*vec2(7.3,3.1)).r;}
float ac(float a,float b){return fract(sin(a*12.9898+b*78.233+vJ.y*37.7)*43758.5453);}
/* kaca retak: jari-jari lurus dari titik hantaman dan patahan melintang di antaranya. x garis, y beda terang tiap pecahan -.5..+.5, z = 1 di lubang tengah; tb setengah tebal garis */
vec3 kaca(float tb){
  const float N=13.,W=6.28318530718/N;float r=length(vP),a=atan(vP.y,vP.x)+3.14159265,k=floor(a/W);if(a<(k+.72*(ac(mod(k,N),1.)-.5)+.36)*W)k-=1.;
  float k1=mod(k,N),k2=mod(k+1.,N),b1=(k+.72*(ac(k1,1.)-.5)+.36)*W,b2=(k+1.+.72*(ac(k2,1.)-.5)+.36)*W,L=0.,sel=0.,lb=0.,l1=.34+.66*ac(k1,2.),l2=.34+.66*ac(k2,2.);
  L=max(L,(1.-smoothstep(tb*.4,tb,abs(sin(a-b1))*r))*smoothstep(l1,l1*.8,r));L=max(L,(1.-smoothstep(tb*.4,tb,abs(sin(a-b2))*r))*smoothstep(l2,l2*.8,r));
  for(int i=0;i<4;i++){float j=float(i),R=.10+.17*j+.05*j*ac(j,9.),ra=R*(.68+.64*ac(k1,j+3.)),rb=R*(.68+.64*ac(k2,j+3.)),rc=ra*rb*sin(b2-b1)/max(ra*sin(a-b1)+rb*sin(b2-a),1e-4);if(r>rc)sel=j+1.;if(i==0){lb=1.-smoothstep(rc-tb*.5,rc+tb*.5,r);L=max(L,1.-smoothstep(tb*.4,tb,abs(r-rc)));}else if(ac(k1+j*3.,j+5.)>.08+.22*j)L=max(L,1.-smoothstep(tb*.4,tb,abs(r-rc)));}
  return vec3(L,(ac(k1+sel*17.,sel+2.)-.5)*smoothstep(.85,.25,r),lb);}`;
const KALI = DERAU + /* glsl */`
void main(){float j=vJ.x,s=vJ.y,r=length(vP),a=atan(vP.y,vP.x),n1=dr(vP*.17),n2=dr(vP*.71+.4);vec3 m=vec3(1.);if(r>1.&&j<1.5)discard;
  if(j<.5){float e=.36+.34*(n1-.35)+.035*sin(a*5.+s*40.),ck=smoothstep(e,e-.09,r),sh=.5+.5*dot(vP/max(length(vP),.001),vec2(.45,.89));
    m=mix(m,vec3(1.16,1.14,1.09)*(.60+.60*sh)*(.8+.4*n2),ck);m*=1.-.34*smoothstep(1.,.3,r+(n1-.5)*.4)*(1.-ck);m=mix(m,vec3(.035),smoothstep(.17,.11,r));}
  else if(j<1.5){vec3 k=kaca(max(.012/vJ.w,.004)+fwidth(vP.x)*.6);if(k.x<.01&&abs(k.y)<.01&&k.z<.01)discard;m*=1.+.30*k.y;m=mix(m,vec3(.17,.18,.19),k.z);}
  else if(j<2.5){float f=smoothstep(1.,.12,r+(n1-.5)*.9)*(.75+.5*n2);m=mix(m,vec3(.095,.088,.082),clamp(f,0.,1.)*.88);}
  else if(j<3.5){float w=(1.-pow(abs(vP.x),2.6))*(.42+.35*n1),d=abs(vP.y+(n2-.5)*.25);m=mix(m,vec3(1.45),smoothstep(w*1.9,w*1.2,d)*.55);m=mix(m,vec3(.05),smoothstep(w,w*.5,d));}
  else if(j<4.5){float f=smoothstep(1.,.22,r+(n1-.5)*.6);m=mix(m,vec3(.06,.052,.047),f*.93);}
  else{vec2 M=vP*vJ.w*.5,w=vP/max(r,.001);float tb=.010/vJ.w+fwidth(vP.x),g1=dr(M*.55),g2=dr(M*2.1+.3),g3=dr(M*6.3+.7),e=.46+.70*(n1-.42)+.16*(g1-.5)+.05*(g2-.5),l=0.;if(r>1.05)discard;
    for(int i=0;i<7;i++){float f=float(i),b=(f+.8*ac(f,1.))*.898,d=sin(a-b+.30*(dr(vP*.33+f*.19)-.5))*r+.05*(g1-.5),g=e+.10+.36*ac(f,2.);if(cos(a-b)>0.&&r<g)l=max(l,(1.-smoothstep(tb*.5,tb*1.6,abs(d)))*smoothstep(g,g*.7,r));}
    float ck=smoothstep(e+tb*2.,e-tb*2.,r),e2=e*.66+.18*(g2-.5)+.10*(g1-.5),dl=smoothstep(e2+tb*3.,e2-tb*3.,r),h1=.05/vJ.w+.02,at=ck*smoothstep(e-h1*2.2,e,r)*clamp(w.y+.25,0.,1.),bw=ck*smoothstep(e-h1*1.6,e,r)*clamp(-w.y,0.,1.),a2=dl*smoothstep(e2-h1*2.4,e2,r)*clamp(w.y+.25,0.,1.);
    m*=1.-.8*l*(1.-ck);m=mix(m,vec3(1.16,1.08,.98)*(.66+.44*g2)*(.86+.28*g3),ck);m=mix(m,mix(vec3(.74,.69,.63),vec3(.66,.42,.33),smoothstep(.52,.60,ac(1.,8.)))*(.46+.62*g2)*(.72+.56*g3),dl);m*=1.-.66*max(at,a2);m*=1.+.30*bw;m*=1.-.16*smoothstep(1.,.45,r)*(1.-ck);}
  float k=(1.-smoothstep(90.,190.,vD))*(1.-smoothstep(${(UMUR - 6).toFixed(1)},${UMUR.toFixed(1)},vJ.z));gl_FragColor=vec4(mix(vec3(1.),m,k),1.);}`;
const PIJAR = DERAU + /* glsl */`
void main(){float j=vJ.x,r=length(vP),t=vJ.z;float g=0.;if(j<.5)g=smoothstep(.24,.05,r)*smoothstep(.35,0.,t)*1.4;else if(j>3.5&&j<4.5)g=smoothstep(.78,.0,r+(dr(vP*.4)-.5)*.5)*exp(-t*1.05);if(g<.004)discard;
  gl_FragColor=vec4(mix(vec3(1.6,.10,.012),vec3(4.2,1.5,.35),g)*g*(1.-smoothstep(90.,190.,vD)),1.);}`;

/** garis retak kaca. Hanya tampak di permukaan yang memantul (alfa tujuan di bawah 1), jadi beton di antara jendela tidak ikut retak */
const RETAK = DERAU + /* glsl */`
uniform float uNight;
void main(){if(vJ.x<.5||vJ.x>1.5)discard;float r=length(vP),tb=max(.012/vJ.w,.004)+fwidth(vP.x)*.6;if(r>1.)discard;vec3 k=kaca(tb);float L=k.x*mix(.55,1.,smoothstep(.9,.1,r));L=max(L,smoothstep(.34,.08,r)*step(.62,dr(vP*vJ.w*1.7))*.5*(1.-k.z));L+=max(k.y,0.)*.10;L*=1.-k.z*.7;if(L<.01)discard;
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
