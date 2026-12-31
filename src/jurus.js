// Jurus khas tiap robot: bentuk, gerak, suara, dan akibatnya berbeda-beda.
import * as THREE from 'three';
import { U, SEA, std, rnd, clamp, damp, sstep, lerp } from './shared.js';
import { DUST, FIRE, SPARK, SMOKE, KILAT } from './fx.js';
import { buatSurya } from './surya.js';
import { luncur } from './kendara.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI, NOL = new V3(), ATAS = new V3(0, 1, 0);
// ---------- bentuk ----------
const cahaya = (mode, c, side = 2, tambah = true) => new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, c: { value: new THREE.Color(...c) }, a: { value: 1 } }, transparent: tambah, depthWrite: !tambah, side, blending: tambah ? THREE.AdditiveBlending : THREE.NormalBlending, vertexShader: 'varying vec2 vW;varying vec3 vN,vV,vP;void main(){vW=uv;vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vV=-m.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vW;varying vec3 vN,vV,vP;uniform vec3 c;uniform float uTime,a;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec2 vU=clamp(vW,0.,1.);float f=clamp(abs(dot(normalize(vN),normalize(vV))),0.,1.);${[
  // 0 sabit: tepi luar tajam menyala, ekor memudar ke dalam
  'float e=1.-vU.y,s=sin(vU.x*3.14159);float n=ns(vec3(vU.x*14.,vU.y*3.-uTime*9.,1.));float k=pow(max(e,0.),2.2)*(.55+.7*n)+smoothstep(.16,.0,vU.y)*2.6;gl_FragColor=vec4((c*k*1.7+vec3(1.6)*smoothstep(.09,.0,vU.y))*s*a,1.);',
  // 1 tenaga padat: tepi terang, urat bergerak
  'float r=pow(1.-f,1.8),n=ns(vP*2.6+vec3(0.,0.,-uTime*5.));float v=smoothstep(.10,.0,abs(n-.5));gl_FragColor=vec4(c*(.28+r*2.6+v*1.1)*a,1.);',
  // 2 lahar: kerak gelap retak berpijar
  'float n=ns(vP*3.1+uTime*.6)*.65+ns(vP*7.3-uTime*.9)*.35;float v=smoothstep(.62,.40,n);vec3 k=mix(vec3(.022,.012,.010),vec3(5.2,1.35,.16),v*v);k+=vec3(3.,.55,.05)*pow(1.-f,3.);gl_FragColor=vec4(k,1.);',
  // 3 angin: pita berputar
  'float n=ns(vec3(vU.x*26.+vU.y*9.-uTime*7.,vU.y*5.+uTime*1.5,2.))*.6+ns(vec3(vU.x*60.-uTime*15.,vU.y*16.,5.))*.4;float k=smoothstep(.46,.86,n)*smoothstep(0.,.10,vU.y)*smoothstep(1.,.72,vU.y);gl_FragColor=vec4(c*k*(.35+.65*(1.-f))*a,1.);',
  // 4 gelang suara
  'float k=pow(max(0.,1.-abs(vU.y-.5)*2.),1.6);float n=.6+.6*ns(vec3(vU.x*40.,uTime*8.,0.));gl_FragColor=vec4(c*k*n*a,1.);',
  // 5 genangan lahar: mendingin dari tepi, a = sisa panas
  'float q=vU.y,n=ns(vec3(vP.xz*4.,uTime*.25))*.6+ns(vec3(vP.xz*11.,uTime*.4))*.4;float h=a*1.25-q*.75-n*.55+.32;float v=smoothstep(.05,.55,h);vec3 k=mix(vec3(.020,.014,.012),vec3(3.4,.78,.07),v*v);if(q>.80+.2*n)discard;gl_FragColor=vec4(k,1.);'][mode]}}` });
export const kulit = (nu, nv, f, tutup = 0) => { const p = [], u = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); u.push(i / nu, j / nv); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const gabung = (L) => { const p = [], n = [], u = [], ix = []; for (const g of L) { const o = p.length / 3, G = g.index ? g : g; p.push(...G.attributes.position.array); n.push(...G.attributes.normal.array); u.push(...(G.attributes.uv?.array || new Float32Array(G.attributes.position.count * 2))); if (G.index) for (const i of G.index.array) ix.push(i + o); else for (let i = 0; i < G.attributes.position.count; i++) ix.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
/** ruas membulat dari a ke b, untuk kepalan */
const ruas = (a, b, r0, r1, sq = 1) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), L = d.length(), g = new THREE.CapsuleGeometry(1, 1, 6, 14); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = clamp(y + .5, 0, 1), r = lerp(r0, r1, k); P.setXYZ(i, P.getX(i) * r, y > .5 ? L + (y - .5) * r : y < -.5 ? (y + .5) * r : (y + .5) * L, P.getZ(i) * r * sq); } g.computeVertexNormals(); g.applyQuaternion(new Q4().setFromUnitVectors(ATAS, d.normalize())); g.translate(...a); return g; };
/** jala dan bahan jurus; modul lain boleh menambah entri sendiri */
export const BENTUK = {
  // sabit menghadap +z, lengkung di bidang xy
  sabit: () => kulit(40, 6, (u, v) => { const a = (u - .5) * 2.5, w = .46 * Math.cos((u - .5) * PI) ** .8, r = 1 - v * w; return [Math.sin(a) * r, (Math.cos(a) * r - .72) * .92, (Math.cos(a) * r - .72) * .62]; }),
  // tinju: maju ke +z
  tinju: () => { const L = [ruas([0, -.02, -.95], [0, 0, -.30], .34, .42), ruas([-.20, .02, -.15], [.20, .02, -.15], .44, .44, .95)]; for (let i = 0; i < 4; i++) { const x = -.42 + i * .28, k = i === 1 || i === 2 ? 1 : .93; L.push(ruas([x, .24, -.05], [x, .22, .46 * k], .155, .150), ruas([x, .20, .50 * k], [x, -.22, .46 * k], .148, .135), ruas([x, -.27, .42 * k], [x, -.30, .10], .130, .115)); } L.push(ruas([.50, -.10, -.20], [.42, -.34, .22], .165, .150), ruas([.40, -.36, .26], [.04, -.36, .44], .145, .125)); return gabung(L); },
  cakra: () => { const L = [new THREE.TorusGeometry(.72, .055, 10, 60), new THREE.TorusGeometry(.26, .05, 8, 30)]; for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, s = new THREE.Shape(); s.moveTo(.70, -.12); s.quadraticCurveTo(1.05, -.10, 1.20, .26); s.quadraticCurveTo(.96, .16, .70, .16); s.lineTo(.70, -.12); const g = new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -.025); g.rotateZ(a); L.push(g); if (i % 2) { const b = new THREE.BoxGeometry(.44, .05, .04); b.translate(.49, 0, 0); b.rotateZ(a); L.push(b); } } return gabung(L).rotateX(PI / 2); },
  bulu: () => kulit(8, 16, (u, v) => { const a = u * 2 * PI, k = Math.sin(PI * v ** .72) ** .7; return [Math.cos(a) * .16 * k, Math.sin(a) * .045 * k, v * 2 - 1]; }),
  bola: () => new THREE.IcosahedronGeometry(1, 4),
  roda: () => { const s = new THREE.Shape(), N = 22; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, b = (i + .72) / N * 2 * PI; i ? s.lineTo(Math.cos(a) * .84, Math.sin(a) * .84) : s.moveTo(.84, 0); s.lineTo(Math.cos(b) * 1.0, Math.sin(b) * 1.0); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .34, 0, 2 * PI, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .03, bevelThickness: .05, bevelSegments: 1, curveSegments: 24 }); g.translate(0, 0, -.11); return g.rotateY(PI / 2); },
  batu: () => { const g = new THREE.CylinderGeometry(.10, 1, 1, 9, 7).translate(0, .5, 0), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + .22 * Math.sin(a * 3 + y * 5) + .14 * Math.sin(a * 7 - y * 11); P.setXYZ(i, x * k + y * y * .18, y + .05 * Math.sin(a * 5), z * k); } const q = g.toNonIndexed(); q.computeVertexNormals(); return q; },
  angin: () => kulit(48, 24, (u, v) => { const a = u * 2 * PI, r = .16 + .84 * v ** 1.5, w = Math.sin(v * 5) * .10; return [Math.cos(a) * r + w, v, Math.sin(a) * r + w * .6]; }),
  genang: () => kulit(40, 8, (u, v) => { const a = u * 2 * PI, r = v * (1 + .16 * Math.sin(a * 3 + 1) + .10 * Math.sin(a * 5 + 2.4) + .06 * Math.sin(a * 9)); return [Math.cos(a) * r, .10 * (1 - v * v), Math.sin(a) * r]; }),
  gelang: () => kulit(56, 4, (u, v) => { const a = u * 2 * PI, r = 1 - (v - .5) * .24; return [Math.cos(a) * r, Math.sin(a) * r, (v - .5) * .12]; }),
};
export const BAHAN = { sabit: (c) => cahaya(0, c), tinju: (c) => cahaya(1, c, 0), bulu: (c) => cahaya(1, c, 0), bola: (c) => cahaya(2, c, 0, false), genang: (c) => cahaya(5, c, 2, false), angin: (c) => cahaya(3, c), gelang: (c) => cahaya(4, c), cakra: (c) => cahaya(1, c, 0), roda: () => std({ color: '#3a3534', roughness: .38, metalness: .9 }, { key: 'roda', vp: 'varying vec3 vRp;', vt: 'vRp=position;', fp: 'varying vec3 vRp;', fe: 'float rr=length(vRp.yz);totalEmissiveRadiance+=vec3(4.2,.95,.10)*smoothstep(.70,1.,rr);' }), batu: () => std({ color: '#6d6459', roughness: .95 }, { key: 'batu', vp: 'varying vec3 vRp;', vt: 'vRp=position;', fp: 'varying vec3 vRp;', fc: 'diffuseColor.rgb*=.55+.6*texture2D(uNoise,vRp.xy*.6+vRp.z*.3).r;', fe: 'totalEmissiveRadiance+=vec3(1.9,.62,.10)*smoothstep(.10,.0,vRp.y)*.8;' }) };
const jala = {}, kolam = {};
export function ambil(P, k, c = [1, 1, 1]) { jala[k] ||= BENTUK[k](); const L = kolam[k] ||= []; let m = L.find((q) => !q.visible); if (!m) { if (L.length > 30) { m = L.shift(); L.push(m); } else { m = new THREE.Mesh(jala[k], BAHAN[k](c)); m.frustumCulled = false; m.renderOrder = k === 'bola' || k === 'genang' || k === 'roda' || k === 'batu' ? 0 : 19; m.castShadow = k === 'batu' || k === 'roda'; m.receiveShadow = k === 'batu'; P.env.scene.add(m); L.push(m); } } m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (m.material.uniforms?.c) { m.material.uniforms.c.value.setRGB(...c); m.material.uniforms.a.value = 1; } return m; }
// ---------- alat bantu ----------
/** daftarkan gerak; u(dt, t) mengembalikan true bila selesai */
export const gerak = (P, u, M) => { (P.jr ||= []).push({ u, M, t: 0 }); };
export function majuJurus(P, dt) { const L = P.jr; if (!L?.length) return; P.jr = []; const sisa = L.filter((j) => { j.t += dt; const s = j.u(dt, j.t); if (s && j.M) for (const m of [].concat(j.M)) m.visible = false; return !s; }); P.jr = sisa.concat(P.jr); } // jurus yang dimulai di tengah putaran ikut disimpan
export function bersihJurus(P) { for (const j of P.jr || []) if (j.M) for (const m of [].concat(j.M)) m.visible = false; P.jr = []; P.beamJ = null; }
/** titik q di dalam tanah, gedung, rumah, atau badan pemain lain; tebal melonggarkan badan pemain untuk langkah yang jarang */
export const padat = (P, q, tebal) => q.y < P.city.ground(q.x, q.z) || P.city.solid(q.x, q.y, q.z) || q.y < 24 && P.city.houseAt(q.x, q.z, q.y) || P.G?.luka?.di(q.x, q.y, q.z, tebal);
const arah = (P) => new V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), kanan = (d) => new V3(-d.z, 0, d.x).normalize();
export const jauh = (P, q) => q.distanceTo(P.pos), guncang = (P, q, k) => { P.shake = Math.max(P.shake, k / (1 + jauh(P, q) / 70)); };
export const hadapkan = (m, d, putar = 0) => { m.quaternion.setFromUnitVectors(new V3(0, 0, 1), d); if (Math.abs(d.y) < .98) { const x = new V3().crossVectors(ATAS, d).normalize(), y = new V3().crossVectors(d, x); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d)); } if (putar) m.quaternion.multiply(new Q4().setFromAxisAngle(new V3(0, 0, 1), putar)); };
const moncong = (P) => P.m.mz ? P.m.mz.getWorldPosition(new V3()) : P.pos.clone().setY(P.pos.y + 12);
/** genangan api kecil yang menyala beberapa detik */
const bara = (P, q, r, T, lava = 0) => { const g = P.city.ground(q.x, q.z); if (g < SEA - .3) return; const y = Math.max(g, Math.min(q.y, g + 3)); let n = 0; const m = lava ? ambil(P, 'genang', [1, .4, .1]) : null, U0 = T; if (m) { T = U0 * 1.8; m.position.set(q.x, y + .12, q.z); m.rotation.y = rnd(6.28); } gerak(P, (dt, t) => { if ((n -= dt) < 0) { n = .10; const k = Math.max(.05, 1 - t / U0); if (t < U0) P.fx.add(FIRE, q.x + rnd(-r, r) * .7, y + .3, q.z + rnd(-r, r) * .7, rnd(-1, 1), rnd(4, 9) * k, rnd(-1, 1), rnd(.5, 1), r * .30 * k + .5, r * .12); if (t < U0 && Math.random() < .3) P.fx.add(SMOKE, q.x + rnd(-r, r) * .5, y + 2, q.z + rnd(-r, r) * .5, rnd(-1, 1), rnd(5, 9), rnd(-1, 1), rnd(1.6, 3), r * .3, r * .9, .10, .09, .085, .5); } if (m) { const w = r * (1 - (1 - Math.min(1, t * 3)) ** 3); m.scale.set(w, r * (t > T - 1 ? T - t : 1), w); m.material.uniforms.a.value = Math.max(0, 1 - t / T); } return t > T; }, m); };
const panas = (q) => { const H = U.uHot.value, i = panas.i = ((panas.i || 0) + 1) % 6; H[i].set(q.x, q.y, q.z, U.uTime.value); };
/** bilah yang melaju menembus beberapa benda */
function bilah(P, o, d, { c, s, v, jarak: J, r, k, tebal, putar = 0, titik = [0], jeda = 6, bunyi = 'crumble' }) {
  const m = ambil(P, 'sabit', c), q = o.clone(), sisa = { n: tebal, l: 0 }; m.position.copy(o); hadapkan(m, d, putar); const x = new V3(1, 0, 0).applyQuaternion(m.quaternion);
  gerak(P, (dt, t) => { const L = v * dt, n = Math.max(1, Math.ceil(L / 2.5)); for (let i = 0; i < n; i++) { q.addScaledVector(d, L / n); sisa.l -= L / n; if (sisa.l > 0) continue; let ada = 0; for (const u of titik) { const w = q.clone().addScaledVector(x, u * s); if (w.y < P.city.ground(w.x, w.z) + .5) w.y = P.city.ground(w.x, w.z) + 1; if (!padat(P, w)) continue; ada = 1; P.hit(w, r, k, d); P.fx.sparks(w.x, w.y, w.z, 12, 26, c); P.fx.chunks(w.x, w.y, w.z, 5, 18, .9); P.fx.dust(w.x, w.y, w.z, r * .6, .5); } if (ada) { sisa.l = jeda; sisa.n--; P.sfx.play(bunyi, jauh(P, q)); P.sfx.play('hit', jauh(P, q), .6); guncang(P, q, .6); } if (sisa.n <= 0) break; }
    m.position.copy(q); const h = clamp(Math.min(t * 9, (J - q.distanceTo(o)) / 40), 0, 1); m.scale.set(s * (.55 + .45 * h), s, s * .85); m.material.uniforms.a.value = h; for (let i = 0; i < 2; i++) { const e = rnd(-1, 1) * s * .8; P.fx.add(SPARK, q.x + x.x * e, q.y + x.y * e, q.z + x.z * e, -d.x * 20, rnd(-2, 4), -d.z * 20, .35, .22, .04, ...c); } return sisa.n <= 0 || q.distanceTo(o) > J; }, m);
}
/** kepalan emas melesat lalu menghantam */
function tinju(P, o, T, { s = 4, v = 120, r = 12, k = 1.6, bawah = 0 }) {
  const c = [1, .66, .16], m = ambil(P, 'tinju', c), q = o.clone(), d = T.clone().sub(o).normalize(); hadapkan(m, d); let L = v * .5; const spin = bawah ? 0 : rnd(-.15, .15);
  gerak(P, (dt, t) => { L = damp(L, v * 1.5, 3, dt); const n = Math.max(1, Math.ceil(L * dt / 2.5)); let kena = t > 5; for (let i = 0; i < n && !kena; i++) { q.addScaledVector(d, L * dt / n); if (padat(P, q.clone().addScaledVector(d, s * .5)) || q.y < SEA) kena = true; } m.position.copy(q); m.rotateZ(spin * dt * 8); m.scale.setScalar(s * Math.min(1, .35 + t * 5)); for (let i = 0; i < 3; i++) P.fx.add(SPARK, q.x + rnd(-s, s) * .5 - d.x * s, q.y + rnd(-s, s) * .5 - d.y * s, q.z + rnd(-s, s) * .5 - d.z * s, -d.x * 12 + rnd(-3, 3), -d.y * 12 + rnd(-3, 3), -d.z * 12 + rnd(-3, 3), rnd(.3, .7), .55, .08, 1, .7, .22);
    if (kena) { const g = P.city.ground(q.x, q.z); P.hit(q, r, k, d); P.fx.add(KILAT, q.x, q.y, q.z, 0, 0, 0, .16, s * 2.4, s * 3.4, 1, .74, .3, 1); P.fx.wave(q.x, Math.max(g, q.y - 2), q.z, r * 2.4, [1, .7, .25], .5); P.fx.sparks(q.x, q.y, q.z, 34, 34, c); P.fx.chunks(q.x, q.y, q.z, 18, 26, 1.4); P.fx.dust(q.x, q.y, q.z, r * .9, 1); if (q.y < g + 9) { P.fx.retakan(q.x, g, q.z, r * 1.15, { w: c, k: .9 }); P.fx.cincin(q.x, g + .4, q.z, r * 2.2, 1); } P.env.boom(q, .35, c); P.sfx.play('hantam', jauh(P, q)); guncang(P, q, 1); } return kena; }, m);
}
/** lidah api berbentuk kerucut dari o sejauh L; k = lebar per meter */
const lidah = (P, o, d, L, k, n, v) => { const x = kanan(d), T = U.uTime.value; for (let i = P.fx.n(n); i--;) { const s = 1.2 + ((1 + L * .07) ** Math.random() - 1) / .07, w = s * k, a = rnd(-1, 1) * w + Math.sin(T * 19 + s * .12) * w * .5, b = rnd(-1, 1) * w * .8 + s * s * .0009; P.fx.add(FIRE, o.x + d.x * s + x.x * a, o.y + d.y * s + b, o.z + d.z * s + x.z * a, d.x * 34 + v.x * .4, d.y * 34 + rnd(2, 8), d.z * 34 + v.z * .4, rnd(.16, .34) + s * .0016, .5 + s * .045, 1.1 + s * k * 1.35); } if (Math.random() < .5) { const s = L * rnd(.7, 1); P.fx.add(SMOKE, o.x + d.x * s, o.y + d.y * s + s * .06, o.z + d.z * s, d.x * 10, rnd(8, 13), d.z * 10, rnd(1.6, 2.6), L * .04, L * .13, .07, .06, .06, .42); } };
// Senapan utama merah bertepi putih-biru, rel pinggul hijau, meriam bahu kuning.
const SPEKTRUM = [[1, .004, .014], [.012, 1, .035], [.018, 1, .22], [1, .61, .008], [1, .92, .024]];
function pitaNika(P) {
  const bidang = new THREE.PlaneGeometry(2, 1).translate(0, .5, 0).rotateX(PI / 2);
  return SPEKTRUM.map((warna, i) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
      uniforms: { uTime: U.uTime, c: { value: new V3(...warna) }, a: { value: 0 }, utama: { value: i === 0 } },
      vertexShader: `varying vec2 v;
        void main() {
          vec3 p = modelViewMatrix[3].xyz, d = modelViewMatrix[2].xyz;
          vec3 samping = cross(p, d);
          samping /= max(length(samping), .00001);
          v = vec2(position.x, position.z * length(d));
          vec3 q = p + d * position.z + samping * position.x * length(modelViewMatrix[0].xyz);
          gl_Position = projectionMatrix * vec4(q, 1.);
        }`,
      fragmentShader: `uniform float a, uTime;
        uniform vec3 c;
        uniform bool utama;
        varying vec2 v;
        void main() {
          float d = abs(v.x), t = uTime * 16., z = v.y;
          float energi = .94 + .06 * sin(.74 * z - t);
          float garis = abs(d - .30 - .045*sin(z*.72-t) - .018*sin(2.3*z+t));
          float busur = (1.-smoothstep(.0,.018,garis)) * max(0.,sin(.17*z-t*.42));
          vec3 w;
          if (utama) {
            vec3 tepi = mix(vec3(1.4,2.5,3.2),vec3(.02,.24,1.5),smoothstep(.115,.245,d));
            w = mix(1.85*c,tepi,smoothstep(.066,.103,d)) * (1.-smoothstep(.22,.33,d));
            w += vec3(.19,.62,1.45) * (busur*3. + .48*exp(-4.*d)*smoothstep(.08,.25,d));
          } else {
            w = c * (2.45*exp(-46.*d*d) + .38*exp(-6.*d) + busur);
            w += vec3(.72)*exp(-560.*d*d);
          }
          float inti = 1. - smoothstep(.08, utama ? .28 : .21, d);
          gl_FragColor = vec4(w*a*energi*(1.-smoothstep(.68,1.,d)),inti*a);
        }`
    });
    mat.forceSinglePass = true;
    const q = new THREE.Mesh(bidang, mat);
    q.visible = q.frustumCulled = false; q.renderOrder = 19;
    P.env.scene.add(q);
    return q;
  });
}

// Arahkan engsel di ruang lokal induknya, termasuk sisi robot yang dicerminkan.
// Sumbu -Y masing-masing senjata melewati pangkal dan lubang laras.
const SUMBU_LARAS = new V3(0, -1, 0);
function sinarNika(P, m, salvo) {
  const pita = P.pitaNika ||= pitaNika(P);
  const laras = salvo ? [m.mz, ...m.rel, ...m.plasma] : [m.mz];
  const engsel = [m.model.gun, ...m.legs.map(l => l.rail), ...m.model.meriam.map(l => l.mount)];
  const lama = salvo ? 2.5 : .38, isi = salvo ? .53 : .14, maks = salvo ? 900 : 480;
  let cek = 0, jeda = 0, giliran = 0, mulai = false;
  const balik = new THREE.Matrix4(), panjang = laras.map(() => maks), d = new V3(), arahLokal = new V3();
  P.beamT = lama;
  m.start(salvo ? 'salvo' : 'tembak', lama + .08);
  P.sfx.play(salvo ? 'isi' : 'servo');
  gerak(P, () => P.beamT <= 0 || P.m !== m, pita);
  P.beamJ = dt => {
    const t = lama - P.beamT;
    if (t < isi) {
      if ((cek -= dt) <= 0) {
        cek = .06;
        laras.forEach((l, i) => {
          const o = l.getWorldPosition(pita[i].position);
          P.fx.add(KILAT, o.x, o.y, o.z, 0, 0, 0, .1, .45 + t * 3, .35, ...SPEKTRUM[i], 1);
        });
      }
      return;
    }
    if (!mulai) {
      mulai = true; cek = 0; P.beamOn = 1; m.pulse = 1;
      P.sfx.play(salvo ? 'meriam' : 'shot');
    }
    const daya = sstep(0, salvo ? .11 : .035, t - isi) * sstep(0, salvo ? .24 : .09, P.beamT);
    const uji = (cek -= dt) <= 0, kena = [], target = P.target(maks), depan = arah(P), sisi = kanan(depan);
    const jarak = Math.min(43, target.distanceTo(P.pos) * .08);
    jeda -= dt;
    if (uji) cek = .048;
    laras.forEach((l, i) => {
      const q = pita[i], g = engsel[i], o = g.getWorldPosition(q.position);
      d.copy(target).sub(o);
      // Dinding di belakang mulut laras tidak boleh membalik tembakan.
      if (d.dot(depan) < 15) d.addScaledVector(depan, 15 - d.dot(depan));
      if (i) {
        d.addScaledVector(sisi, (i % 2 ? 1 : -1) * jarak);
        d.y += (i < 3 ? -.32 : .65) * jarak;
      }
      d.normalize();
      arahLokal.copy(d).transformDirection(balik.copy(g.parent.matrixWorld).invert());
      g.quaternion.setFromUnitVectors(SUMBU_LARAS, arahLokal);
      g.updateMatrixWorld(true);
      l.getWorldPosition(o);
      if (uji) {
        const h = P.city.ray(o, d, maks);
        panjang[i] = o.distanceTo(h.p);
        if (!h.miss) kena.push({ h, d: d.clone(), i });
        P.fx.add(KILAT, o.x, o.y, o.z, 0, 0, 0, .085, salvo ? 1.48 : .72, .28, ...SPEKTRUM[i], .62);
      }
      const lebar = (salvo ? i ? 2.55 : 4.1 : .94) * daya;
      q.visible = daya > .001;
      q.lookAt(arahLokal.copy(o).add(d));
      q.scale.set(lebar, lebar, Math.min(panjang[i], (t - isi) * (salvo ? 5100 : 6200)));
      q.material.uniforms.a.value = daya;
    });
    if (kena.length && jeda <= 0) {
      const { h, d, i } = kena[giliran++ % kena.length];
      if (pita[i].scale.z < panjang[i]) return;
      jeda = salvo ? .11 : lama;
      P.hit(h.p, salvo ? i ? 9 : 13 : 6, salvo ? i ? .85 : 1.2 : 1, d);
      P.fx.sparks(h.p.x, h.p.y, h.p.z, 12, 25, SPEKTRUM[i]);
      P.env.boom(h.p, .23, SPEKTRUM[i]); panas(h.p);
    }
  };
}
const J = {
  dewa: {
    r(P, m) {
      if (m.act || !P.can('g', .64, 8)) return;
      const side = P.side = -P.side;
      m.start('cakar', .56, { side, at: .42, hit: () => {
        const o = m.arms.find(l => l.s === side).fore.localToWorld(new V3(9, -72, 0));
        const d = P.target(400).sub(o).normalize();
        P.sfx.play('sabit');
        bilah(P, o, d, { c: [1, .34, .04], s: 10, v: 185, jarak: 380, r: 7, k: .88,
          tebal: 4, putar: side * .68, titik: [-.6, 0, .6], jeda: 9 });
      } });
    },
    q(P, m) {
      if (m.act || !P.can('q', 6, 30)) return;
      P.yaw = P.cam.yaw;
      m.start('tornado', 2.15);
      const a = m.act;
      let jeda = .38;
      P.sfx.play('beliung');
      gerak(P, (dt, t) => {
        if (m.act !== a || t > a.dur * .87) return true;
        if ((jeda -= dt) <= 0) {
          jeda = .16;
          const d = arah(P), q = P.pos.clone().addScaledVector(d, 6);
          q.y += 5;
          P.hit(q, 7.5, .8, d, { dmg: .65 });
          P.fx.sparks(q.x, q.y, q.z, 8, 12, [1, .65, .15]);
        }
        return false;
      });
    },
    e(P, m) {
      if (m.act || !P.can('e', 9, 45)) return;
      const bola = P.bolaSurya ||= buatSurya(P.env.scene), q = bola.position;
      const u = bola.material.uniforms;
      bola.visible = true;
      bola.scale.setScalar(.001);
      q.copy(P.pos);
      u.burst.value = 0;
      m.start('surya', 2.4);
      const a = m.act;
      let d, sisa;
      P.sfx.play('isi');
      gerak(P, (dt, t) => {
        u.time.value = t;
        bola.rotation.y = t * .08;
        if (!d) {
          if (m.act !== a) return true;
          // Tumbuh di depan dada, naik di atas kepala, lalu lepas saat tangan mengayun.
          const k = t / a.dur, naik = sstep(.2, .54, k), ayun = sstep(.55, .69, k);
          const skala = m.rig.scale.x, sudut = .052 + naik * (PI / 2 - .052);
          const jarak = (72 + 173 * naik - 36 * naik * naik + 5 * Math.sin(naik * PI)) * skala;
          // Ambil titik tengah kedua siku agar bola selalu mengikuti pose dan ukuran pemain.
          m.arms[0].fore.getWorldPosition(q);
          q.lerp(m.arms[1].fore.getWorldPosition(new V3()), .5);
          q.addScaledVector(arah(P), jarak * Math.cos(sudut) + ayun * 8);
          q.y += jarak * Math.sin(sudut);
          u.rise.value = naik * (1 - ayun);
          bola.scale.setScalar(Math.max(.001, skala * (54 + 70 * naik + 58 * naik * naik) * sstep(.08, .24, k)));
          if (k < .65) return false;
          d = P.target(650).sub(q);
          sisa = d.length();
          d.normalize();
          P.sfx.play('emas');
        }
        u.rise.value = 0;
        u.burst.value = .65 * (1 - sstep(0, 25, sisa));
        const maju = Math.min(200 * dt, sisa), n = Math.max(1, Math.ceil(maju / 2));
        for (let i = 0; i < n; i++) {
          q.addScaledVector(d, maju / n);
          sisa -= maju / n;
          if (sisa > .001 && !padat(P, q, 5)) continue;
          P.hit(q.clone(), 26, 2.7, d);
          P.fx.boom(q, 22, 1.4, [1, .6, .08]);
          P.fx.wave(q.x, q.y, q.z, 56, [1, .7, .25], .75);
          P.sfx.play('hantam', jauh(P, q));
          guncang(P, q, 2);
          return true;
        }
        P.fx.add(FIRE, q.x, q.y, q.z, 0, 3, 0, .36, 6, 1);
        return false;
      }, bola);
    },
  },
  nika: {
    r(P, m) {
      if ((!m.act || m.act.name === 'tebas' && !m.act.done) && P.can('g', .46, 6))
        sinarNika(P, m, false);
    },
    q(P, m) {
      if (m.act || P.mode === 'swim' || !P.can('q', 6, 30)) return;
      if (P.mode !== 'fly') P.fly();
      P.yaw = P.cam.yaw;
      m.start('sonik', 1.25);
      P.sfx.play('sonik', 0, .55);
      P.on.sonik?.();
      P.shake = .22;
    },
    e(P, m) {
      if (!m.act && P.can('e', 8, 45)) sinarNika(P, m, true);
    },
  },
  macan: {
    // tiga sabit sejajar seperti bekas cakaran
    r(P, m) { if (!P.can('g', .55, 7)) return; if (!m.act) m.start('cakar', .46, { side: P.side = -P.side }); P.sfx.play('whoosh'); P.later(.13, () => { const f = arah(P), o = P.pos.clone().addScaledVector(f, 8); o.y += 7.5; const T = P.target(), d = T.sub(o).normalize(), x = kanan(d), s = P.side; P.sfx.play('sabit'); for (const i of [-1, 0, 1]) bilah(P, o.clone().addScaledVector(x, i * 3.4).addScaledVector(ATAS, i * s * 1.8), d, { c: [.12, 1, .78], s: 6.4, v: 150, jarak: 300, r: 5.6, k: .62, tebal: 3, putar: s * 1.05, titik: [0], jeda: 7 }); }); },
    // raungan berbentuk kerucut ke arah pandang
    q(P, m) { if (!P.can('q', 6, 30)) return; m.start('auman', 1.7, { at: .2, hit: () => { const o = moncong(P), d = P.target(400).sub(o).normalize(); P.sfx.play('auman'); P.shake = 1.4; P.env.shock(o.clone(), 9); for (let i = 0; i < 8; i++) P.later(i * .085, () => { const g = ambil(P, 'gelang', [.75, 1, .95]), q = o.clone(); let n = 0; hadapkan(g, d); gerak(P, (dt, t) => { const l = 150 * t; q.copy(o).addScaledVector(d, l); const R = 3 + l * .27; g.position.copy(q); g.scale.set(R, R, R * .7); g.material.uniforms.a.value = .9 * (1 - l / 150) ** 1.2; if (i % 2 === 0 && (n -= dt) < 0) { n = .06; const e = rnd(6.28), w = q.clone().addScaledVector(kanan(d), Math.cos(e) * R * .55); w.y = Math.max(P.city.ground(w.x, w.z) + 3, w.y + Math.sin(e) * R * .4); P.hit(w, 7 + R * .16, .55, d); const gy = P.city.ground(w.x, w.z); if (w.y < gy + 14) P.fx.dust(w.x, gy + 1, w.z, 6, .5); } return l > 150; }, g); }); } }); },
    // lompat menerkam ke titik bidikan
    e(P, m) { if (P.mode === 'swim' || !P.can('e', 5, 38)) return; const T = P.target(300), p = P.pos, d = T.clone().sub(p); T.y = P.city.ground(T.x, T.z); const h = Math.hypot(d.x, d.z), W = clamp(h / 130, .55, 1.5), G = 40 * (P.ringan ?? 1), vx = d.x / W, vz = d.z / W; P.mode = 'air'; P.airT = 1; P.vel.set(vx, clamp((T.y - p.y) / W + .5 * G * W, 14, 70), vz); P.yaw = Math.atan2(d.x, d.z); m.start('terkam', W + .35, { at: .9 }); P.sfx.play('auman', 0, .7); P.sfx.play('dash'); P.fx.dust(p.x, p.y, p.z, 10, 1.3); P.fx.chunks(p.x, p.y + 1, p.z, 14, 18, 1);
      gerak(P, (dt, t) => { if (P.type !== 'macan') return true; if (P.mode === 'air' && t < W + .8) { P.vel.x = vx; P.vel.z = vz; for (let i = 0; i < 3; i++) P.fx.add(SPARK, p.x + rnd(-4, 4), p.y + rnd(2, 9), p.z + rnd(-4, 4), -vx * .1, 0, -vz * .1, .5, .4, .05, .12, 1, .78); return false; } if (t < .12) return false; const f = arah(P), q = p.clone().addScaledVector(f, 7); q.y += 3; P.hit(q, 15, 2, f); P.retak(q, 15); P.fx.wave(p.x, p.y, p.z, 46, [.2, 1, .8], .7); for (const s of [-1, 0, 1]) bilah(P, q.clone().addScaledVector(kanan(f), s * 5), f.clone().addScaledVector(kanan(f), s * .35).normalize(), { c: [.12, 1, .78], s: 6, v: 150, jarak: 60, r: 6, k: .8, tebal: 3, putar: PI / 2, jeda: 7 }); P.vel.multiplyScalar(.2); P.shake = 1.3; P.stop = .07; P.sfx.play('land', 0, 1.2); return true; }); },
  },
  gatot: {
    r(P, m) { if (!P.can('g', .62, 8)) return; const s = P.side = -P.side; if (!m.act) m.start('pukul', .5, { side: s }); P.sfx.play('servo'); P.later(.18, () => { const f = arah(P), o = P.pos.clone().addScaledVector(f, 7).addScaledVector(kanan(f), -s * 3.4); o.y += 11; P.sfx.play('emas'); P.fx.add(KILAT, o.x, o.y, o.z, 0, 0, 0, .14, 7, 10, 1, .7, .25, 1); tinju(P, o, P.target(), { s: 5 }); P.vel.addScaledVector(f, -4); }); },
    // tanah merekah maju, tiang batu menyembul
    q(P, m) { if (!P.can('q', 6, 30)) return; m.start('hentak', 1.05, { at: .52, hit: () => { const f = arah(P), o = P.pos.clone(), x = kanan(f); P.shake = 1.5; P.sfx.play('rekah'); P.retak(o.clone().addScaledVector(f, 5), 16); P.env.shock(o.clone().setY(o.y + 6), 6); for (let i = 0; i < 13; i++) P.later(i * .055, () => { const l = 12 + i * 8.5, q = o.clone().addScaledVector(f, l).addScaledVector(x, rnd(-1, 1) * (1.5 + i * .42)); q.y = P.city.ground(q.x, q.z); if (q.y < SEA) { P.fx.splash(q.x, q.z, 12, 1.6); return; } const H = rnd(9, 13) + i * .75, w = rnd(2.4, 3.6) + i * .08, b = ambil(P, 'batu'); b.position.copy(q); b.rotation.set(f.z * .22 + rnd(-.15, .15), rnd(6.28), -f.x * .22 + rnd(-.15, .15)); P.hit(q.clone().setY(q.y + 4), 8.5, 1.05, f); P.fx.retakan(q.x, q.y, q.z, 8, { n: .7 }); P.fx.chunks(q.x, q.y + 2, q.z, 12, 24, 1.3); P.fx.dust(q.x, q.y + 1, q.z, 7, 1); P.fx.sparks(q.x, q.y + 1, q.z, 10, 18, [1, .6, .15]); P.sfx.play('crumble', l); gerak(P, (dt, t) => { const k = t < .16 ? 1 - (1 - t / .16) ** 3 : t > 6 ? 1 - (t - 6) / 1.6 : 1; b.scale.set(w, Math.max(.01, H * k), w); return t > 7.6; }, b); }); } }); },
    // belasan tinju jatuh dari langit di sekitar bidikan
    e(P, m) { if (!P.can('e', 8, 45)) return; const T = P.target(700); m.start('hentak', 1.2, { at: .3 }); P.sfx.play('horn', 0, .7); P.fx.wave(T.x, P.city.ground(T.x, T.z), T.z, 48, [1, .7, .2], 1.2); for (let i = 0; i < 13; i++) P.later(.45 + i * .13 + rnd(.04), () => { const a = i * 2.39996, R = i ? Math.sqrt(i / 13) * 44 : 0, t = new V3(T.x + Math.cos(a) * R, 0, T.z + Math.sin(a) * R); t.y = P.city.ground(t.x, t.z); const o = t.clone().add(new V3(rnd(-35, 35), 190, rnd(-35, 35))); P.sfx.play('emas', jauh(P, t) * .5, .6); tinju(P, o, t, { s: i ? 5.4 : 9, v: 210, r: i ? 13 : 20, k: i ? 1.6 : 2.6, bawah: 1 }); }); },
  },
  karvanth: {
    // semburan api jarak dekat, ditahan terus
    r(P, m) { if (!P.can('g', .055, .9)) return; if (!m.act) m.start('tembak', .3); const o = moncong(P), d = P.target(200).sub(o).normalize(), v = P.vel; lidah(P, o, d, P.city.ray(o, d, 62).t || 62, .075, 14, v); P.fx.add(KILAT, o.x + d.x * 2, o.y + d.y * 2, o.z + d.z * 2, 0, 0, 0, .06, 2.4, 3.2, 1, .55, .16, .45); if (Math.random() < .3) P.fx.add(SMOKE, o.x + d.x * 50, o.y + d.y * 50 + 4, o.z + d.z * 50, d.x * 12, 12, d.z * 12, 2.2, 3, 9, .07, .06, .06, .45); P.sfx.play('sembur', 0, .8); if (Math.random() < .3) P.env.boom(o.clone().addScaledVector(d, 16), .05, [1, .5, .14]);
      if ((P.smb = (P.smb || 0) + 1) % 3) return; const h = P.city.ray(o, d, 78); if (h.miss) return; P.hit(h.p, 6.5, .34, d); panas(h.p); P.fx.fire(h.p.x, h.p.y, h.p.z, 6, .6); if (Math.random() < .35) bara(P, h.p, 3.2, 3.5); },
    // napas api menyapu dan meninggalkan jalur terbakar; set badai: untai petir
    e(P, m) { if (P.beamT > 0 || !P.can('e', 8, 45)) return; P.beamT = 2.5; m.start('laser', 2.5); const petir = m.cfg.set === 'badai'; P.sfx.play(petir ? 'petir' : 'auman', 0, .8); let n = 0, w = 0; P.beamJ = (dt, e) => { const o = moncong(P); if (petir) o.y += 3; if (e < .4) { for (let i = 0; i < 3; i++) { const a = new V3(rnd(-7, 7), rnd(-5, 7), rnd(-7, 7)); P.fx.add(petir ? SPARK : FIRE, o.x + a.x, o.y + a.y, o.z + a.z, -a.x * 3, -a.y * 3, -a.z * 3, .3, petir ? .5 : 1.6, .2, ...(petir ? [.7, .55, 1] : [])); } return; }
      const T = P.target(petir ? 500 : 230), d = T.clone().sub(o).normalize(), h = P.city.ray(o, d, petir ? 500 : 230); P.shake = Math.max(P.shake, .35); if (petir) { if ((n -= dt) > 0) return; n = .075; P.fx.petir(o, h.p, [.62, .46, 1], 3.4); if (Math.random() < .6) { const q = h.p.clone().add(new V3(rnd(-26, 26), 0, rnd(-26, 26))); q.y = P.city.ground(q.x, q.z) + 1; P.fx.petir(h.p, q, [.62, .46, 1], 2.4); P.hit(q, 7, .6, d); } P.hit(h.p, 8.5, .6, d); P.fx.sparks(h.p.x, h.p.y, h.p.z, 14, 26, [.7, .6, 1]); P.sfx.play('petir', jauh(P, h.p) * .5, .7); return; }
      lidah(P, o, d, Math.min(170, h.t || 170), .085, 30, P.vel); P.fx.add(KILAT, o.x + d.x * 3, o.y + d.y * 3, o.z + d.z * 3, 0, 0, 0, .06, 2.6, 3.6, 1, .55, .16, .45); P.sfx.play('sembur', 0, 1.3); if ((w -= dt) < 0) { w = .09; P.env.boom(o.clone().addScaledVector(d, 34), .13, [1, .5, .14]); if (!h.miss) { P.hit(h.p, 11, .62, d); panas(h.p); P.fx.fire(h.p.x, h.p.y, h.p.z, 12, 1); bara(P, h.p, 6, 6); P.sfx.play('crumble', jauh(P, h.p)); } } }; },
  },
  suluhan: {
    // senapan menembak lurus, lalu delapan bulu melayang mengepung dan menembak satu per satu. Set Mercu memakai meriamnya (player.js)
    r(P, m) { if (m.on === 'mercu' && !m.sw) return false; if (!P.can('g', 1.15, 14)) return; if (!m.act) m.start('tembak', .85, { side: 1 }); P.sfx.play('denting'); P.later(.17, () => { const o = m.laras(0), d = P.target(600).sub(o).normalize(); P.fx.moncong(o, d, 1.5, [1, .84, .45]); P.fire(o, 460, { w: .55, l: 16, c: [1, .84, .45], r: 6.5, k: .7 }); }); const N = 8, c = [1, .84, .45]; for (let i = 0; i < N; i++) { const b = ambil(P, 'bulu', c), a = (i / (N - 1) - .5) * 2.5, o = P.pos.clone(); o.y += 15; const q = o.clone(); let sudah = 0; gerak(P, (dt, t) => { const f = new V3(Math.sin(P.cam.yaw), 0, Math.cos(P.cam.yaw)), T = P.target(600), tj = P.pos.clone().addScaledVector(kanan(f), Math.sin(a) * 15).addScaledVector(f, 1 + Math.cos(a) * 5); tj.y += 15 + Math.cos(a) * 7 + Math.sin(t * 4 + i) * .5; q.lerp(tj, 1 - Math.exp(-dt * (t < .9 + i * .07 ? 9 : 5))); b.position.copy(q); const d = T.clone().sub(q).normalize(); hadapkan(b, d, t * 1.5); const k = Math.min(1, t * 5, (1.75 + i * .03 - t) * 5); b.scale.set(2.6 * k, 2.6 * k, 1.7 * k); b.material.uniforms.a.value = .42; if (!sudah && t > .34 + i * .075) { sudah = 1; const h = P.city.ray(q, d, 700); garis(P, q.clone(), h.p, .34, c, .16); P.fx.add(KILAT, q.x, q.y, q.z, 0, 0, 0, .1, 3, 4, ...c, 1); P.sfx.play('denting', 0, .5); if (!h.miss) { P.hit(h.p, 5.6, .55, d); P.fx.sparks(h.p.x, h.p.y, h.p.z, 16, 24, c); P.fx.add(KILAT, h.p.x, h.p.y, h.p.z, 0, 0, 0, .14, 5, 8, ...c, 1); P.sfx.play('hit', jauh(P, h.p), .6); } } return t > 1.75 + i * .03; }, b); } },
  },
  cakrabayu: {
    // cakram berputar, memantul ke sasaran lain, lalu kembali ke tangan
    r(P, m) { if (m.cfg.set === 'pemburu') return false; if (!P.can('g', .55, 7)) return; P.gi = 1 - (P.gi || 0); const A = m.arms[P.gi]; if (!m.act) m.start('tembak', .42, { side: A.s }); P.later(.07, () => { const c = [.35, .75, 1], b = ambil(P, 'cakra', c), q = A.muz.getWorldPosition(new V3()), d = P.target().sub(q).normalize(); let pantul = 3, pulang = 0, l = 0, T = .30; P.sfx.play('cakra'); gerak(P, (dt, t) => { if (pulang || t > 3) { pulang = 1; const h = P.pos.clone(); h.y += 11; const w = h.sub(q); if (w.length() < 9 || t > 7) { P.sfx.play('bilah', 0, .4); return true; } d.lerp(w.normalize(), 1 - Math.exp(-dt * 9)).normalize(); } const L = 150 * dt, n = Math.ceil(L / 2.4); T -= dt; for (let i = 0; i < n; i++) { q.addScaledVector(d, L / n); l += L / n; if (l > 420) pulang = 1; if (pulang || !padat(P, q)) continue; P.hit(q, 7.5, .95, d); P.fx.sparks(q.x, q.y, q.z, 30, 34, c); P.fx.chunks(q.x, q.y, q.z, 9, 20, 1); P.fx.add(KILAT, q.x, q.y, q.z, 0, 0, 0, .12, 7, 10, ...c, 1); P.sfx.play('hit', jauh(P, q)); P.sfx.play('cakra', jauh(P, q), .6); guncang(P, q, .6); q.addScaledVector(d, -4); if (--pantul <= 0) { pulang = 1; break; } let jd = null, jt = 1e9; for (let a = 0; a < 14; a++) { const e = a / 14 * 2 * PI + rnd(.3), w = new V3(Math.cos(e), rnd(-.12, .28), Math.sin(e)).normalize(); const h = P.city.ray(q.clone().addScaledVector(w, 5), w, 130); if (!h.miss && h.p.y > P.city.ground(h.p.x, h.p.z) + 3 && h.t > 12 && h.t < jt) { jt = h.t; jd = w; } } if (jd) d.copy(jd); else pulang = 1; break; }
        b.position.copy(q); hadapkan(b, d, .5 + Math.sin(t * 5) * .3); b.rotateX(-.75); b.rotateY(t * 38); b.scale.setScalar(4.2); const x = kanan(d); for (const s of [-1, 1]) P.fx.add(SPARK, q.x + x.x * 3 * s, q.y, q.z + x.z * 3 * s, -d.x * 15, rnd(-1, 1), -d.z * 15, .4, .35, .04, ...c); return false; }, b); }); },
    // puting beliung kecil yang berjalan
    q(P, m) { if (!P.can('q', 6, 30)) return; m.start('hentak', 1.0, { at: .45, hit: () => { const f = arah(P), q = P.pos.clone().addScaledVector(f, 16), a = ambil(P, 'angin', [.75, .85, 1]), b = ambil(P, 'angin', [.35, .5, .75]); let n = 0, y = 0; P.sfx.play('beliung'); P.fx.wave(P.pos.x, P.pos.y, P.pos.z, 26, [.6, .8, 1], .6); gerak(P, (dt, t) => { const T = 5.2, k = Math.min(1, t * 2.2, (T - t) * 1.6), x = kanan(f); q.addScaledVector(f, 42 * dt).addScaledVector(x, Math.sin(t * 2.3) * 14 * dt); y = damp(y || P.city.ground(q.x, q.z), P.city.ground(q.x, q.z), 8, dt); for (const [M, R, H] of [[a, 13, 46], [b, 8, 52]]) { M.position.set(q.x, Math.max(y, SEA) - 1, q.z); M.scale.set(R * k, H * k, R * k); M.rotation.y -= dt * (M === a ? 5 : 9); M.material.uniforms.a.value = 1.5 * k; } if ((n -= dt) < 0) { n = .12; const e = rnd(6.28), w = q.clone().add(new V3(Math.cos(e) * 6, 0, Math.sin(e) * 6)); w.y = y + rnd(3, 26); P.hit(w, 8.5, .42, new V3(-Math.sin(e), .8, Math.cos(e)).normalize()); if (y > SEA - 1) { P.fx.dust(q.x, y + 1, q.z, 10, .8); P.fx.chunks(q.x, y + 3, q.z, 3, 26, 1); } else P.fx.splash(q.x, q.z, 13, 1); P.sfx.play('beliung', jauh(P, q), .7); } for (let i = 0; i < 4; i++) { const e = rnd(6.28), h = rnd(0, 1), R = 3 + 11 * h ** 1.5; P.fx.add(DUST, q.x + Math.cos(e) * R, y + h * 42, q.z + Math.sin(e) * R, -Math.sin(e) * 26 + f.x * 42, 9, Math.cos(e) * 26 + f.z * 42, .6, 1.4, 3.4, .55, .52, .48, .35); } return t > T; }, [a, b]); } }); },
    // satu bilah tegak raksasa membelah segalanya
    e(P, m) { if (!P.can('e', 8, 45)) return; m.start('silang', .95, { side: 1 }); P.sfx.play('horn', 0, .45); P.later(.42, () => { const f = P.target().sub(P.pos.clone().setY(P.pos.y + 14)); f.y = 0; f.normalize(); const o = P.pos.clone().addScaledVector(f, 10); o.y += 21; P.sfx.play('belah'); P.shake = 1.2; P.stop = .05; bilah(P, o, f, { c: [.30, .66, 1], s: 27, v: 165, jarak: 400, r: 8.5, k: 1.15, tebal: 26, putar: PI / 2, titik: [-.62, -.25, .15, .55, .9], jeda: 8 }); P.fx.belah(o.x, o.z, Math.atan2(f.x, f.z), 390, { s: 8, v: 165, w: [.30, .66, 1] }); const q = o.clone(); let l = 0; gerak(P, (dt, t) => { q.addScaledVector(f, 165 * dt); l += 165 * dt; const g = P.city.ground(q.x, q.z); if (g > SEA - 1) { P.fx.dust(q.x, g + 1, q.z, 5, .5); } else P.fx.splash(q.x, q.z, 14, 1.4); return l > 390; }); }); },
  },
  nawasena: {
    // rudal dari laras lengan, kiri dan kanan bergantian
    r(P, m) { if (!P.can('g', .5, 7)) return; P.gi = 1 - (P.gi || 0); const i = P.gi ? 2 : 1; if (!m.act) m.start('tembak', .5, { side: P.gi ? 1 : -1 }); P.later(.10, () => { const o = m.laras(i), T = P.target(900), d = T.clone().sub(o).normalize(); luncur(P, o, d, 170, { T, r: 9, k: 1.1, s: 2.1, asap: 3, tebal: 1.5 }); letup(P, o, d, 1.7); P.sfx.play('rudal', 0, .8); }); },
    // bom berderet: kedua laras pundak melontarkan dua belas bom yang jatuh makin jauh ke depan
    q(P, m) {
      if (!P.can('q', 6, 30)) return; if (!m.act) m.start('hentak', 1.05); P.sfx.play('pasang'); const f = new V3(Math.sin(P.cam.yaw), 0, Math.cos(P.cam.yaw)), x = kanan(f), a = P.pos.clone(); P.yaw = P.cam.yaw;
      for (let j = 0; j < 12; j++) P.later(.30 + j * .075, () => { if (P.m !== m) return; const o = m.laras(7 + j % 2), q = a.clone().addScaledVector(f, 24 + j * 11).addScaledVector(x, (j % 2 ? 1 : -1) * (5 + j * .9)); q.y = Math.max(P.city.ground(q.x, q.z), SEA); const w = .85 + j * .055, G = 42 * (P.ringan ?? 1), d = new V3((q.x - o.x) / w, (q.y - o.y) / w + G * w / 2, (q.z - o.z) / w), L = d.length(); luncur(P, o, d.divideScalar(L), L, { bom: 1, r: 10.5 + j * .3, k: 1.3, s: 2.4 }); letup(P, o, d, 1.6); P.sfx.play('peluncur', 0, .8); });
    },
    // salvo: delapan laras memuntahkan rudal yang menyebar lalu menukik ke bidikan, ditutup bom besar dari mulut Kala
    e(P, m) {
      if (!P.can('e', 9, 50)) return; m.start('salvo', 3.1); P.sfx.play('pasang'); P.sfx.play('isi', 0, .7); const U8 = [3, 4, 1, 2, 5, 6, 7, 8], N = 26; let w = 0, n = 0, bom = 0;
      gerak(P, (dt, t) => {
        if (P.m !== m || m.act?.name !== 'salvo' && t > .1) return true; P.yaw += Math.atan2(Math.sin(P.cam.yaw - P.yaw), Math.cos(P.cam.yaw - P.yaw)) * Math.min(1, dt * 7);
        if (t < .62) { if ((w -= dt) < 0) { w = .05; const o = m.laras(1 + n++ % 8); P.fx.add(SMOKE, o.x, o.y, o.z, rnd(-1, 1), rnd(1, 3), rnd(-1, 1), rnd(.5, .9), .6, 2.2, .46, .44, .42, .35); P.fx.sparks(o.x, o.y, o.z, 3, 9, [1, .66, .28]); } return false; }
        if (!bom) { bom = 1; n = 0; w = 0; P.sfx.play('horn', 0, .5); P.fx.wave(P.pos.x, P.pos.y, P.pos.z, 30, [1, .66, .30], .6); P.fx.dust(P.pos.x, P.pos.y, P.pos.z, 12, 1); }
        if (n < N) { P.shake = Math.max(P.shake, .38); for (w -= dt; w <= 0 && n < N; w += .062) { const i = U8[n % 8], o = m.laras(i), T = P.target(900), f = T.clone().sub(o), D = f.length(), x = kanan(f.normalize()), s = i % 2 ? -1 : 1, a = n * 2.4, R = n ? Math.min(26, 4 + D * .05) * Math.sqrt(n / N) : 0, q = T.clone().addScaledVector(x, Math.cos(a) * R); q.y += Math.sin(a) * R * .6; const d = f.clone().addScaledVector(x, s * rnd(.15, .5)); d.y += rnd(.10, .55); luncur(P, o, d.normalize(), 85, { T: q, r: 9, k: 1.1, s: 2.2, asap: 3, tebal: 1.9 }); letup(P, o, d, 1.8); P.sfx.play('rudal', n % 3 * 20, .7); n++; } }
        else if (bom < 2 && t > 2.38) { bom = 2; const o = m.laras(0), T = P.target(900), d = T.clone().sub(o).normalize(); d.y += .12; luncur(P, o, d.normalize(), 130, { T, r: 19, k: 2.2, s: 5, asap: 4, tebal: 3.2 }); letup(P, o, d, 4.6); P.shake = Math.max(P.shake, .95); P.stop = .04; P.sfx.play('meriam', 0, 1.2); P.fx.wave(P.pos.x, P.pos.y, P.pos.z, 26, [1, .60, .24], .5); }
        return t > 2.9;
      });
    },
  },
  kalageni: {
    // bola lahar melambung, memantul, meninggalkan genangan
    r(P, m) { if (!P.can('g', .6, 8)) return; P.gi = 1 - (P.gi || 0); const A = m.arms[P.gi]; if (!m.act) m.start('tembak', .5, { side: A.s }); P.later(.09, () => { const b = ambil(P, 'bola', [1, .4, .1]), q = A.muz.getWorldPosition(new V3()), T = P.target(420), W = clamp(q.distanceTo(T) / 120, .35, 2.2), G = 38, v = T.clone().sub(q).divideScalar(W); v.y += .5 * G * W; let n = 2; P.sfx.play('lahar'); P.fx.moncong(q, v.clone().normalize(), 1.6, [1, .4, .1]); gerak(P, (dt, t) => { const L = v.length() * dt, k = Math.max(1, Math.ceil(L / 2)); v.y -= G * dt; let kena = 0; for (let i = 0; i < k && !kena; i++) { const o = q.clone(); q.addScaledVector(v, dt / k); if (padat(P, q)) { kena = 1; q.copy(o); } } b.position.copy(q); b.scale.setScalar(2.7 + .2 * Math.sin(t * 30)); b.rotation.x += dt * 6; b.rotation.z += dt * 4; P.fx.add(FIRE, q.x, q.y, q.z, rnd(-2, 2), rnd(0, 4), rnd(-2, 2), rnd(.3, .6), 2.2, .5); if (Math.random() < .6) P.fx.add(SPARK, q.x, q.y, q.z, rnd(-6, 6), rnd(-3, 6), rnd(-6, 6), .7, .35, .05, 1, .45, .1); if (Math.random() < .3) P.fx.add(SMOKE, q.x, q.y, q.z, 0, 3, 0, 1.6, 1.4, 4, .08, .07, .07, .5); if (q.y < SEA && P.city.ground(q.x, q.z) < SEA) { P.fx.splash(q.x, q.z, 12, 2); P.fx.uap?.(q, 12, 8); return true; }
        if (kena) { const d = v.clone().normalize(); P.hit(q, 9.5, 1.15, d); P.fx.boom(q, 4.5, .7, [1, .42, .1]); P.fx.sparks(q.x, q.y, q.z, 26, 30, [1, .45, .1]); P.fx.chunks(q.x, q.y, q.z, 8, 18, 1); panas(q); P.sfx.play('boom', jauh(P, q), .7); guncang(P, q, .6); const g = P.city.ground(q.x, q.z); if (q.y < g + 5) bara(P, q, 5.5, 5, 1); if (n-- <= 0) return true; const sis = q.y < g + 3; if (sis) v.set(v.x * .62, Math.abs(v.y) * .5 + 5, v.z * .62); else { v.x *= -.35; v.z *= -.35; v.y = Math.abs(v.y) * .3 + 4; } } return t > 7; }, b); }); },
    // dua roda gerinda berpijar menggelinding lurus
    q(P, m) { if (!P.can('q', 6, 30)) return; m.start('hentak', 1.0, { at: .45, hit: () => { const f = arah(P), x = kanan(f); P.sfx.play('gerinda'); P.shake = .9; P.retak(P.pos.clone().addScaledVector(f, 5), 9); for (const s of [-1, 1]) { const b = ambil(P, 'roda'), R = 4.2, q = P.pos.clone().addScaledVector(x, s * 6).addScaledVector(f, 8), d = f.clone().addScaledVector(x, s * .10).normalize(); let l = 0, y = P.city.ground(q.x, q.z), n = 0; const q0 = q.clone(); hadapkan(b, d); const Q0 = b.quaternion.clone(); gerak(P, (dt, t) => { const v = 40 + 95 * Math.min(1, t * 2), L = v * dt; q.addScaledVector(d, L); l -= L; y = damp(y, Math.max(P.city.ground(q.x, q.z), SEA - 1), 16, dt); const c = new V3(q.x, y + R * .9, q.z); b.position.copy(c); b.quaternion.copy(Q0).multiply(new Q4().setFromAxisAngle(new V3(1, 0, 0), t * 30)); b.scale.setScalar(R); for (let i = 0; i < 5; i++) P.fx.add(SPARK, q.x, y + .4, q.z, -d.x * rnd(20, 50) + rnd(-7, 7), rnd(6, 24), -d.z * rnd(20, 50) + rnd(-7, 7), rnd(.3, .8), .32, .04, 1, .52, .14); if ((n -= dt) < 0) { n = .07; const s2 = q.distanceTo(q0) / 2; if (y > SEA - .9 && s2 > .4) P.fx.decal((q.x + q0.x) / 2, y, (q.z + q0.z) / 2, s2, Math.atan2(d.x, d.z), 5, Math.random(), { w: [1, .42, .1], k: .9, D: .9, T: .08 }); q0.copy(q); P.sfx.play('gergaji', jauh(P, q), .8); } if (l < 0) { l = 5; for (const h of [R * .7, R * 1.9]) { const w = c.clone().setY(y + h); if (padat(P, w) || h < R) P.hit(w, 6.2, .85, d); } if (padat(P, c)) { P.fx.chunks(c.x, c.y, c.z, 10, 24, 1.1); P.fx.sparks(c.x, c.y, c.z, 24, 34, [1, .5, .15]); P.sfx.play('crumble', jauh(P, q)); guncang(P, q, .7); } } return t > 3.2; }, b); } } }); },
    // meriam mengisi daya lalu menembus lurus ratusan meter
    e(P, m) { if (P.beamT > 0 || !P.can('e', 8, 45)) return; P.beamT = 2.1; m.start('laser', 2.1); P.sfx.play('isi'); const b = ambil(P, 'bola', [1, .4, .1]); let lepas = 0; gerak(P, () => P.beamT <= 0 || lepas > 0, b); P.beamJ = (dt, e) => { e -= .4; const o = moncong(P), T = P.target(1200), d = T.sub(o).normalize(); if (e < 1.05) { const k = clamp(e / 1.05, 0, 1); b.position.copy(o).addScaledVector(d, 3); b.scale.setScalar(.3 + k * 2.3 + rnd(.12)); for (let i = 0; i < 4; i++) { const a = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(6, 13)); P.fx.add(SPARK, o.x + a.x, o.y + a.y, o.z + a.z, -a.x * 3.2, -a.y * 3.2, -a.z * 3.2, .3, .5, .05, 1, .45, .1); } P.shake = Math.max(P.shake, k * .45); return; }
      if (lepas) return; lepas = 1; const J = 620; garis(P, o.clone(), o.clone().addScaledVector(d, J), 3.4, [1, .34, .06], .75); garis(P, o.clone(), o.clone().addScaledVector(d, J), 1.2, [1, .8, .5], .4); P.fx.moncong(o, d, 9, [1, .45, .12]); P.env.boom(o, .9, [1, .45, .12]); P.env.shock(o.clone(), 6); P.vel.addScaledVector(d, -34); if (P.mode === 'fly') P.vel.y += 6; P.shake = 1.7; P.stop = .06; P.sfx.play('meriam'); for (let s = 8, n = 0; s < J && n < 26; s += 9) { const q = o.clone().addScaledVector(d, s); const g = P.city.ground(q.x, q.z); if (q.y < g - 2) { P.later(s / 1400, () => { P.hit(q, 15, 2, d); P.fx.boom(q, 14, 1.4, [1, .45, .1]); bara(P, q.clone().setY(g), 9, 7, 1); }); break; } if (!padat(P, q, 4.6)) continue; n++; P.later(s / 1400, () => { P.hit(q, 9, 1.5, d); P.fx.boom(q, 7, .6, [1, .45, .1]); P.fx.chunks(q.x, q.y, q.z, 8, 26, 1.2); panas(q); P.sfx.play('boom', jauh(P, q), .8); }); } }; },
  },
};
/** sinar tipis sekejap di antara dua titik */
/** semburan api dan asap di moncong saat rudal atau bom keluar */
function letup(P, o, d, w) { P.fx.moncong(o, d, w, [1, .64, .26]); for (let i = 0; i < 3; i++) { const u = rnd(3, 11); P.fx.add(SMOKE, o.x, o.y, o.z, d.x * u + rnd(-2, 2), d.y * u + rnd(0, 2), d.z * u + rnd(-2, 2), rnd(.5, 1.1), .6 * w ** .5, rnd(1.7, 2.8) * w ** .5, .66, .64, .62, .32); } }
export function garis(P, a, b, w, c, T) { const g = kolam.garis ||= []; let m = g.find((q) => !q.visible); if (!m) { m = new THREE.Mesh(P.fx.beam.geometry, P.fx.beam.material.clone()); m.material.uniforms.uTime = U.uTime; m.frustumCulled = false; m.renderOrder = 19; P.env.scene.add(m); g.push(m); } m.visible = true; m.material.uniforms.c.value.setRGB(...c); m.position.copy(a); m.lookAt(b); const L = a.distanceTo(b); gerak(P, (dt, t) => { const k = 1 - t / T; m.scale.set(w * (.3 + .7 * k), w * (.3 + .7 * k), L); m.material.uniforms.a.value = k * k; return t >= T; }, m); }
/** k: r klik kanan, q, e. Mengembalikan false bila robot ini memakai jurus umum */
export function jurus(P, k) { const f = J[P.type]?.[k]; if (!f) return false; const e = P.en, r = f(P, P.m) !== false; if (r && P.en < e) P.fx.hemat = 5; return r; }
