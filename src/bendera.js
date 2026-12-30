// Bendera merah putih: kainnya berkibar menurut angin di titik itu, terkulai saat tenang. Semua digambar dalam satu panggilan.
import * as THREE from 'three';
import { U, std, depthOf } from './shared.js';
import { ANGIN } from './angin.js';
const MAKS = 200, TAU = Math.PI * 2;
/** tiang tetap: [x, z, tinggi tiang, tinggi kain] dan lingkaran tiang [x, z, jari-jari, jumlah, tinggi, kain, sudut awal] */
const TIANG = [[143, -2722, 17, 2.6], [-1050, -6655, 13, 1.9], [-2469.1, 1614.5, 28, 4], [-2150, 2440, 15, 2.2]];
const LINGKAR = [[4, 0, 47.5, 20, 9, 1.35, .157], [457, -2167, 64, 28, 10, 1.5, .11]];
const VP = ANGIN + `attribute float aF;attribute vec4 iA,iB;varying vec2 vU;varying float vF;
void bendera(inout vec3 P,inout vec3 N){vU=P.xy;vF=aF;float T=iA.w,H=iB.x,t=iB.w>0.?uTime-iB.w:-1.;
  if(aF>.5){if(iB.z>.5){P=vec3(0.,-99.,0.);return;}P=aF>1.5?P*.12+vec3(0.,T+.06,0.):vec3(P.x*mix(.075,.040,P.y),P.y*T,P.z*mix(.075,.040,P.y));}
  else{vec3 W=angin(vec3(iA.x,iA.y+T,iA.z));float s=W.y,u=P.x,v=P.y,L=H*1.5,k=smoothstep(.4,6.,s),a=mix(1.22,.06,k)*(.70+.30*u),ph=iB.y*40.;vec2 d=W.xz/max(s,.01);
    vec3 D=vec3(d.x,0.,d.y),S=vec3(-d.y,0.,d.x),E=D*cos(a)-vec3(0.,sin(a)*.94,0.);float w=u*8.5-uTime*(2.6+s*1.05)+v*1.1+ph,A=H*(.045+.075*k)*smoothstep(0.,.3,u),B=(1.-k)*H*.075*smoothstep(0.,.15,u),q=u*15.+v*1.4+ph;
    P=E*u*L-vec3(0.,v*H,0.)+S*(A*sin(w)+B*sin(q));P.y+=A*.3*cos(w*.7+1.);N=normalize(S-E*(A*cos(w)*8.5+B*cos(q)*15.)/L);P.y+=T-.12;}
  if(t>0.){float g=1.5*min(t/1.1,1.);g*=min(t/1.1,1.);vec3 K=vec3(sin(iB.y*6.28),0.,cos(iB.y*6.28));float c=cos(g),s=sin(g);P=P*c+cross(K,P)*s+K*dot(K,P)*(1.-c);N=N*c+cross(K,N)*s+K*dot(K,N)*(1.-c);}P+=iA.xyz;}`;
function bentuk() {
  const P = [], N = [], F = [], I = [], NU = 16, NV = 7; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { P.push(i / NU, j / NV, 0); N.push(0, 0, 1); F.push(0); } for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; I.push(a, a + NU + 1, a + 1, a + 1, a + NU + 1, a + NU + 2); }
  const o = P.length / 3; for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU; for (const y of [0, 1]) { P.push(Math.cos(a), y, Math.sin(a)); N.push(Math.cos(a), 0, Math.sin(a)); F.push(1); } if (i < 8) { const q = o + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const b = new THREE.SphereGeometry(1, 8, 6), p = P.length / 3; P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array); for (let i = 0; i < b.attributes.position.count; i++) F.push(2); for (const i of b.index.array) I.push(p + i);
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); return g;
}
export class Bendera {
  constructor(city) {
    this.city = city; const g = bentuk(), A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAKS * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }; this.iA = A('iA'); this.iB = A('iB'); g.instanceCount = 0; this.g = g;
    const m = this.m = new THREE.Mesh(g, std({ side: 2, roughness: .82 }, { key: 'bendera', vp: VP, vn: 'vec3 pP=position,pN=normal;bendera(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: 'varying vec2 vU;varying float vF;', fc: `if(vF>1.5)diffuseColor.rgb=vec3(.80,.55,.16);else if(vF>.5)diffuseColor.rgb=vec3(.62,.63,.64);else{float w=fwidth(vU.y);diffuseColor.rgb=mix(vec3(.60,.012,.022),vec3(.80,.79,.77),smoothstep(.5-w,.5+w,vU.y))*(.88+.2*texture2D(uNoise,vU*vec2(1.5,1.)).r);}`, fr: 'if(vF>.5){roughnessFactor=.32;metalnessFactor=.75;}', fe: 'if(vF<.5)totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*uSunVis*.075*max(-dot(normal,(viewMatrix*vec4(uSunDir,0.)).xyz),0.);' }));
    m.customDepthMaterial = depthOf({ key: 'bendera', vp: VP, vt: 'vec3 pN=normal;bendera(transformed,pN);' }); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; city.root.add(m);
    this.L = TIANG.map(([x, z, T, H]) => ({ x, z, T, H })); for (const [x, z, r, n, T, H, a0] of LINGKAR) for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; this.L.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, T, H }); } this.t = 0; this.pilih = [];
  }
  /** tiang di sekitar titik ini ambruk */
  rubuh(x, z, r) { let k = 0; for (const b of this.pilih) if (!b.w && !b.gd && (b.x - x) ** 2 + (b.z - z) ** 2 < r * r) { b.w = U.uTime.value; k = 1; } if (k) this.isi(); }
  tegak() { for (const b of this.L) b.w = 0; this.t = 0; }
  isi() { this.pilih.forEach((b, i) => { this.iA.array.set([b.x, b.y || 0, b.z, b.T], i * 4); this.iB.array.set([b.H, b.s ??= Math.random(), b.gd ? 1 : 0, b.w || 0], i * 4); }); this.iA.needsUpdate = this.iB.needsUpdate = true; this.g.instanceCount = this.pilih.length; this.m.visible = this.pilih.length > 0; }
  update(dt, cam) {
    if ((this.t -= dt) < 0) { this.t = .5; const R = 520, L = []; for (const b of this.L) { const d = (b.x - cam.x) ** 2 + (b.z - cam.z) ** 2; if (d < R * R) L.push([d, b]); } for (const t of this.city.det || []) if (t.mesh && t.bdr && !t.dead && !t.puing) for (const b of t.bdr) L.push([(b.x - cam.x) ** 2 + (b.z - cam.z) ** 2, b]); L.sort((a, b) => a[0] - b[0]); this.pilih = L.slice(0, MAKS).map((e) => e[1]); this.isi(); }
  }
}
