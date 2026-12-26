// Cuaca di sekitar kamera: garis hujan yang miring tertiup angin, percikannya di tanah, dan daun yang beterbangan.
import * as THREE from 'three';
import { U, UNI, NOISE, FOG, SEA, clamp, damp } from './shared.js';
import { ANGIN, KEJAR } from './angin.js';
import { ATAP } from './pantul.js';
import { PETA } from './rumput.js';
const V3 = THREE.Vector3;
const tabung = (J) => { const P = [], R = [], I = [], g = new THREE.BufferGeometry(); for (const r of J) { const o = P.length / 3; for (let i = 0; i <= 28; i++) for (const y of [-1, 1]) { const a = i / 28 * Math.PI * 2; P.push(Math.cos(a), y, Math.sin(a)); R.push(r); } for (let i = 0; i < 28; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); return g; };
const lembar = (n) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('iR', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map(() => Math.random()), 4)); g.instanceCount = n; return g; };
// titik acak di tanah sekitar kamera yang tetap di tempatnya selama satu putaran n
const KEPALA = NOISE + ANGIN + ATAP + `attribute vec4 iR;uniform vec3 uC,uCv,uF;uniform float uTime,uPx,uK,uTy,uR,uH;varying vec3 vA,vWPos;
vec2 sebar(float n,float R,vec4 r){vec2 h=h22(vec2(n*.731+r.z*91.7,r.w*137.3+n*.137)),o=uC.xz+uF.xz*R*.55;return mod(h*2.*R-o+R,2.*R)-R+o;}
`;
// Tiap tetes jatuh di kotak dekat (4 dari 10) atau kotak jauh yang ikut kamera; panjang garisnya mengikuti laju tetes terhadap kamera
const HUJAN = KEPALA + `void main(){gl_Position=vec4(2.,2.,2.,1.);if(fract(iR.w*97.13)>uK)return;
  bool jh=iR.w>.4;float B=jh?18.:5.5,vy=(jh?16.:12.5)+3.*fract(iR.w*31.7);vec3 v=vec3(uAngin.x*.9,-vy,uAngin.y*.9),g=uF*B*.72;
  vec3 p=iR.xyz*B*2.;p.xz+=uAngin.zw*${(.9 / KEJAR).toFixed(4)};p.y-=vy*uTime;p=mod(p-uC-g,B*2.)-B+g;
  vec3 r=v-uCv;float L=length(r),len=min(L*(jh?.040:.028),2.4);vec3 d=r/L;float z=length(p),w0=jh?.0040:.0019,w=max(w0,z*uPx*.55);
  vec3 s=normalize(cross(d,p)+1e-5),P=p+uC-d*len*(position.y*.5+.5)+s*w*position.x;if(atap(P.xz)>P.y+.6)return;
  vA=vec3(position.x,position.y*.5+.5,clamp(w0/w*1.3,.10,1.)*smoothstep(.25,.9,z)*(1.-smoothstep(B,B*1.9,z))*(.55+.45*fract(iR.w*11.3)));vWPos=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const WARNA_AIR = `vec3 warnaAir(vec3 P){return uHor*1.25+uSunCol*.035+.012+uNight*vec3(1.,.62,.32)*.34*exp(-max(P.y,0.)*.045)+uFlashC*uFlash.w*exp(-length(P-uFlash.xyz)*.012)*.5;}
`;
const HUJAN_F = WARNA_AIR + `varying vec3 vA,vWPos;uniform float uHi;void main(){float a=(1.-vA.x*vA.x)*smoothstep(0.,.3,vA.y)*smoothstep(1.,.45,vA.y)*vA.z*.58;gl_FragColor=vec4(applyFog(mix(warnaAir(vWPos),vec3(.006),uHi),vWPos),a);}`;
// Tirai: dua tabung di sekeliling kamera berisi garis halus yang rapat, supaya hujan terasa sampai jauh
const TIRAI = KEPALA + `attribute float aR;varying float vR;void main(){vR=aR;vec3 P=uC+position*vec3(aR,aR*.95,aR);vA=vec3(atan(position.z,position.x),0.,0.);vWPos=P;gl_Position=uK<.05?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);}`;
const TIRAI_F = WARNA_AIR + `varying vec3 vA,vWPos;varying float vR;uniform float uHi,uK,uPx;uniform vec3 uC;uniform vec4 uAngin;void main(){
  vec2 q=normalize(vWPos.xz-uC.xz),tg=vec2(-q.y,q.x);float w=vR*.0075,vy=vR>20.?18.:15.,s=atan(q.y,q.x)*vR+vWPos.y*dot(uAngin.xy,tg)*.9/vy,px=vR*uPx;
  float c=floor(s/w),h=h11(c+vR),yy=(vWPos.y+uTime*vy*(.85+.3*h))/(vR*.20)+h*17.,n=floor(yy),k=yy-n,h2=h21(vec2(c*.37+vR,n));if(h2>uK*.55)discard;
  float x=(fract(s/w)-.5-(fract(h2*91.7)-.5)*.6)*w,a=smoothstep(px*1.1,0.,abs(x))*smoothstep(0.,.04,k)*smoothstep(.10+.12*h,.03,k);
  gl_FragColor=vec4(applyFog(mix(warnaAir(vWPos),vec3(.006),uHi),vWPos),a*(vR>20.?.20:.26)*smoothstep(0.,.35,uK)*smoothstep(.93,.6,abs(vWPos.y-uC.y)/(vR*.95)));}`;
// Percik: separuhnya riak lingkaran di tanah basah, separuhnya cipratan kecil
const PERCIK = KEPALA + PETA + `flat varying float vJ;void main(){gl_Position=vec4(2.,2.,2.,1.);if(fract(iR.w*61.3)>uK)return;bool rk=iR.y>.5,jh=iR.z>.4;float T=(rk?.42:.16)+.14*iR.x,u=uTime/T+iR.y*7.,n=floor(u),k=u-n,R=jh?uR:uR*.33;
  vec2 q=sebar(n,R,iR);if(atap(q)>uTy+1.4||rk&&petaRumput(q).r>.3)return;vec3 G=vec3(q.x,uTy+.02,q.y),e=uC-G,P;float z=length(e),b=(1.+uH*.05)*(jh?1.4:1.);
  if(rk)P=G+vec3(position.x,0.,position.y)*max(.075+.06*iR.x,z*uPx*1.5)*b*(.25+.75*sqrt(k));
  else{float sw=max((.024+.020*iR.x)*b,z*uPx*1.2);P=G+normalize(vec3(e.z,0.,-e.x))*position.x*sw+vec3(0.,(position.y*.5+.5)*sw*1.25,0.);}
  vJ=rk?1.:-iR.x;vA=vec3(position.x,rk?position.y:position.y*.5+.5,k);vWPos=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const PERCIK_F = WARNA_AIR + `varying vec3 vA,vWPos;flat varying float vJ;uniform float uHi;float g2(float x){return exp(-x*x);}void main(){float k=vA.z,a;
  if(vJ>.5){float r=length(vA.xy);a=(g2((r-.84)/.075)-.5*g2((r-.64)/.12))*(1.-k)*(1.-k);if(a<0.){gl_FragColor=vec4(vec3(0.),-a*.30);return;}a*=.25;}
  else{float x=vA.x,y=vA.y,t=3.6*k*(1.-k),j=-vJ*9.;a=(g2((x-k*(.5+.4*fract(j)))/.13)*g2((y-t*(.35+.6*fract(j*3.1)))/.20)+g2((x+k*(.4+.5*fract(j*7.3)))/.13)*g2((y-t*(.35+.6*fract(j*5.7)))/.20)+.8*g2((x-.2*fract(j*2.3))/.16)*g2((y-.8*t)/.26)+.6*g2(x/.45)*g2(y/.16)*(1.-k))*(1.-k*k)*.38;}
  gl_FragColor=vec4(applyFog(mix(warnaAir(vWPos)*1.15,vec3(.01),uHi),vWPos),a);}`;
const DAUN = KEPALA + `uniform float uD;varying vec3 vW;varying float vJ;void main(){gl_Position=vec4(2.,2.,2.,1.);if(fract(iR.w*53.7)>uD)return;
  float T=6.+7.*iR.x,u=uTime/T+iR.y*5.,n=floor(u),k=u-n,t=k*T;vec2 q=sebar(n,uR*1.1,iR);vec3 A=angin(vec3(q.x,3.,q.y));
  float y0=.6+iR.z*(6.5+uH*.8),vy=.55+.55*iR.x,tj=y0/vy,ta=min(t,tj),tt=max(t-tj,0.),ud=smoothstep(0.,1.2,y0-vy*t);
  vec3 P=vec3(q.x,uTy+.03+max(y0-vy*t,0.),q.y);P.xz+=uAngin.xy*(ta*.62+tt*.13)+(A.xz-uAngin.xy*.6)*.45+vec2(sin(t*2.3+iR.x*40.),cos(t*1.9+iR.y*40.))*.42*ud;P.y+=.20*sin(t*3.1+iR.y*30.)*ud;
  if(atap(P.xz)>P.y+1.)return;float a=iR.x*40.+t*(2.+3.*iR.y+A.y*.35)*mix(.03,1.,ud),b=iR.y*40.+t*1.1*mix(.05,1.,ud),c=cos(a),s=sin(a);
  vec3 X=vec3(cos(b),0.,sin(b)),Z=vec3(-sin(b),0.,cos(b)),Y=normalize(mix(vec3(0.,.05,0.)+Z,Z*c+vec3(0.,s,0.),ud)),K=normalize(cross(Y,X));vJ=iR.w;
  float h=(.040+.045*iR.y)*(1.+uH*.045)*smoothstep(0.,.06,k)*smoothstep(1.,.93,k);P+=(X*position.x*.55+Y*position.y)*h+K*h*.25*position.x*position.x;vA=vec3(position.xy,0.);vW=K;vWPos=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const DAUN_F = `varying vec3 vA,vWPos,vW;varying float vJ;void main(){float j=fract(vJ*17.3);bool kt=j>.90;if(!kt&&abs(vA.x)>sqrt(max(0.,1.-vA.y*vA.y))*(1.-.35*vA.y))discard;
  vec3 c=kt?vec3(.62,.60,.55):j<.45?mix(vec3(.055,.090,.020),vec3(.13,.16,.035),j*2.2):mix(vec3(.24,.17,.045),vec3(.15,.080,.035),(j-.45)*2.2);if(!kt)c*=1.-.35*smoothstep(.14,.0,abs(vA.x));
  c*=uHor*.55+uZen*.45+uSunCol*uSunVis*.34*abs(dot(normalize(vW),uSunDir))+.01+uNight*vec3(1.,.6,.3)*.16;gl_FragColor=vec4(applyFog(c,vWPos),1.);}`;

export class Cuaca {
  constructor(env, city, q) {
    this.env = env; this.city = city; const N = (n) => Math.round(n * q.part), u = this.u = { uC: { value: new V3() }, uCv: { value: new V3() }, uF: { value: new V3() }, uPx: { value: .001 }, uK: { value: 0 }, uHi: { value: 0 }, uTy: { value: 0 }, uR: { value: 12 }, uH: { value: 0 }, uD: { value: 0 } };
    const buat = (n, v, f, o) => { const m = new THREE.Mesh(lembar(n), new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: v, fragmentShader: UNI + NOISE + FOG + f, side: 2, ...o })); m.frustumCulled = false; m.visible = false; env.scene.add(m); return m; }, T = { transparent: true, depthWrite: false };
    this.hujan = buat(N(6400), HUJAN, HUJAN_F, T); this.hujan.renderOrder = 21; this.tirai = buat(1, TIRAI, TIRAI_F, T); this.tirai.renderOrder = 20; this.tirai.geometry = tabung(q.part < .5 ? [13] : [13, 34]); this.percik = buat(N(2400), PERCIK, PERCIK_F, T); this.percik.renderOrder = 9; this.daun = buat(N(170), DAUN, DAUN_F, {}); this.c0 = new V3(); this.tp = 0; this.rimbun = 0;
  }
  /** banyaknya pohon berdaun di sekitar titik, 0..1 */
  pohon(x, z, r = 46) {
    let n = 0; const C = this.city, G = C.ts / 4; for (const T of C.tiles.values()) { if (!T || x < T.x - r || z < T.z - r || x > T.x + C.ts + r || z > T.z + C.ts + r) continue; const Q = T.r.T, X = x - T.x, Z = z - T.z; for (let a = Math.max(0, Math.floor((X - r) / G)); a <= Math.min(3, Math.floor((X + r) / G)); a++) for (let b = Math.max(0, Math.floor((Z - r) / G)); b <= Math.min(3, Math.floor((Z + r) / G)); b++) { const c = a + b * 4; for (let i = Q.cs[c]; i < Q.cs[c + 1]; i++) { const dx = Q.T[i * 4] - X, dz = Q.T[i * 4 + 1] - Z; if (dx * dx + dz * dz < r * r && !T.td[i * 2]) n++; } } } return Math.min(1, n / 14);
  }
  /** P pemain; di bawah air semuanya disembunyikan */
  update(dt, P, bawah) {
    const e = this.env, u = this.u, c = e.cam.position, K = e.rain, v = u.uCv.value, y = P.floor > -1e3 ? Math.max(P.floor, SEA) : 0, h = clamp(c.y - y, 0, 60);
    if (dt > 0) { this.c0.subVectors(c, this.c0).divideScalar(dt); if (this.c0.length() > 420) this.c0.set(0, 0, 0); v.lerp(this.c0, 1 - Math.exp(-9 * dt)); } this.c0.copy(c);
    u.uC.value.copy(c); u.uF.value.set(0, 0, -1).applyQuaternion(e.cam.quaternion); u.uPx.value = 2 * Math.tan(e.cam.fov * Math.PI / 360) / Math.max(200, e.r.domElement.height); u.uK.value = K; u.uHi.value = e.hitam || 0; u.uTy.value = y; u.uH.value = h; u.uR.value = clamp(9 + h * 1.9, 9, 46);
    if ((this.tp -= dt) < 0) { this.tp = .8; this.rimbun = this.pohon(c.x, c.z); } u.uD.value = damp(u.uD.value, clamp(.05 + this.rimbun * .95, 0, 1), 1.2, dt);
    this.hujan.visible = this.tirai.visible = K > .04 && !bawah; this.percik.visible = this.hujan.visible && h < 48; this.daun.visible = !bawah && h < 40 && y > SEA + .2 && u.uD.value > .02;
  }
}
