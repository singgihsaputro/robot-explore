// Robot: merakit part, bongkar pasang, dan animasi prosedural dengan IK.
import * as THREE from 'three';
import { U, std, clamp, lerp, damp, sstep, angd, rnd } from './shared.js';
import { unpack } from './worker.js';
import { PELAPIS } from './senja.js';
import { detailMacan } from './detail-macan.js';
import { kepalaGatot } from './topeng.js';
import { garisMata, hidupi } from './hidup.js';
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, PI = Math.PI;

/** katalog part per slot; angka = efek ke kemampuan */
export const SLOTS = {
  macan: {
    kepala: { label: 'Kepala', opt: { maung: 'Maung', barong: 'Barong' } },
    cakar: { label: 'Cakar', opt: { baja: 'Cakar baja', energi: 'Cakar energi' } },
    ekor: { label: 'Ekor', opt: { keris: 'Ekor keris', gada: 'Ekor gada' } },
    punggung: { label: 'Punggung', opt: { sayap: 'Sayap Garuda', roket: 'Roket ganda', meriam: 'Meriam lela', baling: 'Baling bahari' } },
  },
  gatot: {
    kepala: { label: 'Kepala', opt: { makuta: 'Makuta', radar: 'Radar', topeng: 'Topeng' } },
    badan: { label: 'Badan', opt: { satria: 'Satria', benteng: 'Benteng' } },
    kiri: { label: 'Lengan kiri', opt: { kepalan: 'Kepalan', keris: 'Keris', perisai: 'Perisai kawung', meriam: 'Meriam', bor: 'Bor' } },
    kanan: { label: 'Lengan kanan', opt: { kepalan: 'Kepalan', keris: 'Keris', perisai: 'Perisai kawung', meriam: 'Meriam', bor: 'Bor' } },
    kaki: { label: 'Kaki', opt: { satria: 'Satria', jet: 'Jet', gajah: 'Gajah' } },
    punggung: { label: 'Punggung', opt: { sayap: 'Sayap Garuda', roket: 'Roket ganda', meriam: 'Meriam lela', baling: 'Baling bahari' } },
  },
};
export const SETS = {
  macan: { Rimba: [{ kepala: 'maung', cakar: 'baja', ekor: 'keris', punggung: 'sayap' }, ['#c4581a', '#17181c', '#c79a4a', '#2ff5d0']], Guntur: [{ kepala: 'barong', cakar: 'energi', ekor: 'gada', punggung: 'roket' }, ['#7a1f1a', '#d8c7a0', '#b98c3e', '#ffd23a']], Samudra: [{ kepala: 'maung', cakar: 'energi', ekor: 'gada', punggung: 'baling' }, ['#1d5a4c', '#1a2422', '#c07a4e', '#7dffb0']], Baluwarti: [{ kepala: 'barong', cakar: 'baja', ekor: 'keris', punggung: 'meriam' }, ['#2b2c31', '#8d1d16', '#c9a04c', '#ff5a2a']] },
  gatot: { Pringgandani: [{ kepala: 'makuta', badan: 'satria', kiri: 'kepalan', kanan: 'keris', kaki: 'satria', punggung: 'sayap' }, ['#0f4a50', '#cfc3a6', '#c59a4c', '#ffb545']], Brajamusti: [{ kepala: 'topeng', badan: 'benteng', kiri: 'bor', kanan: 'bor', kaki: 'gajah', punggung: 'roket' }, ['#5b1c2c', '#2a2a2e', '#c98f3d', '#ff7a3a']], Samudra: [{ kepala: 'radar', badan: 'satria', kiri: 'perisai', kanan: 'keris', kaki: 'jet', punggung: 'baling' }, ['#3c5a2c', '#d6caa8', '#b8743e', '#8dffcf']], Baluwarti: [{ kepala: 'radar', badan: 'benteng', kiri: 'perisai', kanan: 'meriam', kaki: 'gajah', punggung: 'meriam' }, ['#4a4438', '#8a5a26', '#d1b06a', '#5fe0ff']] },
};

/** tandai titik mata kepala robot dengan bahan 9 dan simpan jarak ke garis tengah mata, supaya pelat kelopak bisa menutup */
function tandaiMata(g, gatot) {
  const D = g.attributes.aD, P = g.attributes.position, L = []; for (let i = 0; i < D.count; i++) if (D.getX(i) === 7 && (!gatot || P.getY(i) < 1.55 && P.getY(i) > 1.135 /* di bawahnya mulut dan garis pipi, tidak ikut berkedip */ && P.getZ(i) > .46 && Math.abs(P.getX(i)) > .1)) L.push(i);
  const T = L.map((i) => [Math.abs(P.getX(i)), P.getY(i), P.getZ(i)]), r = garisMata(T); if (!r) return; L.forEach((i, n) => { const q = T[n]; D.setX(i, 9); D.setZ(i, Math.round(clamp((q[1] - r.a - r.b * q[r.ax]) * r.k, -1, 1) * 127.5 + 127.5)); });
}
export class Bots {
  async load(url) {
    const j = await (await fetch(url)).json(), D = await unpack({ head: { all: ['u1', 0, 0] }, data: j.data }); const buf = D.all.buffer; this.J = j.joints; this.geo = {};
    for (const n in j.parts) { const [o1, nv, o2, ni, c, s] = j.parts[n], ib = new THREE.InterleavedBuffer(new Int16Array(buf, o1, nv * 8), 8), g = new THREE.BufferGeometry(), p = new Float32Array(nv * 3), i16 = new Int16Array(buf, o1, nv * 8), i8 = new Int8Array(buf, o1, nv * 16), u8 = new Uint8Array(buf, o1, nv * 16), nr = new Int8Array(nv * 4), d = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { p[i * 3 + k] = i16[i * 8 + k] * s + c[k]; nr[i * 4 + k] = i8[i * 16 + 8 + k]; } for (let k = 0; k < 4; k++) d[i * 4 + k] = u8[i * 16 + 12 + k]; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aD', new THREE.BufferAttribute(d, 4)); g.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(buf, o2, ni).slice() : new Uint32Array(buf, o2, ni).slice(), 1)); g.computeBoundingSphere(); this.geo[n] = g; }
    detailMacan(this.geo);
    for (const k of ['makuta', 'radar', 'topeng']) this.geo['g_head_' + k] = kepalaGatot(k);
    for (const n in this.geo) if (/_head_/.test(n)) tandaiMata(this.geo[n], n[0] === 'g');
  }
  mat(pal, stripe) {
    const u = { uPal: { value: ['#888', '#888', '#17191c', '#c79a4a', '#a9adb2', '#0ff', '#0c0c0d', '#0ff'].map((c) => new THREE.Color(c)) }, uGlow: { value: 1 }, uStr: { value: stripe ? 1 : 0 }, uInst: { value: 0 }, uKd: { value: 0 }, uLuka: { value: new THREE.Vector4(0, 0, 1, 0) } };
    const m = std({ clearcoat: .58, clearcoatRoughness: .22 }, { phys: true, key: 'robot', vp: 'attribute vec4 aD;varying vec4 vD;varying vec3 vL;', vt: 'vD=aD;vL=position;', fp: `varying vec4 vD;varying vec3 vL;uniform vec3 uPal[8];uniform float uGlow,uStr,uKd;float rM,rR,rE;vec3 rC,rG;
      void robot(){int k=int(vD.x+.5);bool mt=k==9;if(mt)k=7;float ao=vD.y/255.,ed=vD.z,rn=vD.w/255.;vec3 p=vL;vec3 n3=vec3(texture2D(uNoise,p.zy*.11+rn).r,texture2D(uNoise,p.xz*.19+rn).g,texture2D(uNoise,p.xy*.53+rn*3.).b);float g=n3.x*.5+n3.y*.3+n3.z*.2;rC=uPal[k];rG=vec3(0.);rE=0.;
        if(k<2){rM=.34;rR=.23+.18*n3.y;rC*=.86+.22*rn+.12*(g-.5);
          if(uStr>.5&&k==0){float q=p.z*.62+.42*sin(p.y*1.5+rn*9.)+n3.x*1.5+rn*3.;float b=abs(fract(q)-.5)*2.;float lebar=max(.025,min(.28,fwidth(q)*1.15));
          float t=1.-smoothstep(.31-lebar,.31+lebar,b*(.75+.7*n3.y));rC=mix(rC,vec3(.022,.02,.02),t);rR=mix(rR,.22,t);float gl=smoothstep(.055,.02,b)*t;rG=uPal[5]*gl*max(uGlow-1.15,0.)*3.2;}
          float pl=min(abs(fract(p.y*.62+rn)-.5),abs(fract(p.z*.47+rn*2.)-.5));rC*=1.-.35*smoothstep(.012,.004,pl)*step(.35,rn);
          float w=smoothstep(.5,.72,g+ed*.30);rC=mix(rC,vec3(.36,.35,.34),w*ed*.85);rM=mix(rM,.85,w*ed);float ch=smoothstep(.70,.73,n3.z*.6+n3.x*.4+ed*.12);rC=mix(rC,vec3(.2,.19,.18),ch*.7);rR=mix(rR,.7,ch);}
        else if(k==2){rM=.76;rR=.26+.22*n3.y;rC*=.7+.9*n3.x;rC=mix(rC,vec3(.32),ed*smoothstep(.4,.6,g)*.7);}
        else if(k==3){rM=.92;rR=.17+.2*n3.y;rC*=.8+.35*n3.x;}
        else if(k==4){rM=1.;rR=.16+.24*n3.y;rC*=.8+.3*n3.x;}
        else if(k==6){rM=0.;rR=.75;}
        else{rM=0.;rR=.3;rG=uPal[k]*uGlow*(k==7?4.2:2.6)*(.9+.1*sin(uTime*4.+p.y*2.));rC*=.2;
          if(mt&&uKd>.002){float e=abs(vD.z/127.5-1.),b=1.1-uKd*1.18,l=smoothstep(b-.05,b+.03,e);rG*=1.-l;rC=mix(rC,uPal[0]*(.80-.5*exp(-pow((e-b)*9.,2.))),l);rM=mix(rM,.4,l);rR=mix(rR,.3,l);}}
        float dirt=smoothstep(.75,.25,ao)*.5+smoothstep(.55,.8,n3.x)*.22;if(k<5)rC=mix(rC,vec3(.16,.13,.10),dirt*.55*(1.-.6*uWet));rR=mix(rR,.8,dirt*.4);if(k<5){
          // Baret halus mengikuti koordinat lokal, tidak bergeser ketika sendi berputar.
          vec2 st=vec2(p.z+p.x*.63,p.y+p.x*.22);
          float abras=texture2D(uNoise,st*vec2(.075,2.1)+rn).b;
          float dekat=1.-smoothstep(12.,56.,length(vViewPosition));
          rR+=dekat*(abras-.5)*.15;
          rC*=1.+dekat*(abras-.5)*.11;
          rC+=vec3(.026,.031,.04)*ed*ao;
        }
        rR*=1.-.45*uWet;rE=ao;}`,
      fc: 'robot();diffuseColor.rgb=rC;', fr: 'roughnessFactor=clamp(rR,.05,1.);metalnessFactor=rM;', fe: 'totalEmissiveRadiance+=rG;', fa: 'reflectedLight.indirectDiffuse*=rE;reflectedLight.indirectSpecular*=mix(.25,1.,rE);reflectedLight.directDiffuse*=mix(.72,1.,rE);' + PELAPIS }, u); m.u = u; this.paint(m, pal); return m;
  }
  paint(m, p) { const c = m.u.uPal.value; c[0].set(p[0]); c[1].set(p[1]); c[3].set(p[2]); c[5].set(p[3]); c[7].set(p[3]); }
  vmat(a, b) { const m = std({ roughness: .5 }, { key: 'kendaraan1', vp: 'attribute vec4 aD;varying vec4 vD;', vt: 'vD=aD;', fp: 'varying vec4 vD;uniform vec3 cA,cB;', fc: 'int k=int(vD.x+.5);diffuseColor.rgb=(k==0?cA:k==1?cB:k==2?vec3(.05):k==3?vec3(.3,.2,.1):k==4?vec3(.85,.8,.68):vec3(.05))*(.55+.45*vD.y/255.)*(.8+.4*texture2D(uNoise,vWPos.xz*.1+vWPos.y*.07).g);' }, { cA: { value: new THREE.Color(...a) }, cB: { value: new THREE.Color(...b) } }); return m; }
}

const v = (a) => new V3(...a), sub = (a, b) => new V3(a[0] - b[0], a[1] - b[1], a[2] - b[2]), t1 = new V3(), t2 = new V3(), t3 = new V3(), t4 = new V3(), q1 = new Q4(), q2 = new Q4();
/** IK dua ruas; semua dalam ruang induk nodeA */
function ik2(A, B, ab, bc, hip, T, hint) {
  const a = ab.length(), b = bc.length(), d = t1.subVectors(T, hip), L = clamp(d.length(), Math.abs(a - b) + .05, (a + b) * .998); d.normalize(); const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)); t2.copy(hint).addScaledVector(d, -hint.dot(d)).normalize();
  t3.copy(d).multiplyScalar(x).addScaledVector(t2, h); t4.copy(d).multiplyScalar(L).sub(t3).normalize(); A.quaternion.setFromUnitVectors(ab.n, t3.normalize()); q1.setFromUnitVectors(bc.n, t4); B.quaternion.copy(A.quaternion).invert().multiply(q1); return q1;
}
const seg = (a, b) => { const s = sub(b, a); s.n = s.clone().normalize(); return s; };

export class Mech {
  constructor(bots, type, scene) { this.bots = bots; this.type = type; this.J = bots.J[type]; const [cfg, pal] = Object.values(SETS[type])[0]; this.cfg = { ...cfg }; this.pal = [...pal]; this.mat = bots.mat(pal, type === 'macan'); this.root = new THREE.Group(); scene.add(this.root); this.body = new THREE.Group(); this.root.add(this.body); this.ph = 0; this.explode = 0; this.exT = 0; this.w = { fly: 0, run: 0, gal: 0, air: 0 }; this.act = null; this.meshes = []; this.t = 0; this.steps = []; this.prev = {}; this.look = new THREE.Vector2(); this.fs = 1; this.build(); }
  get tiger() { return this.type === 'macan'; }
  node(p, j, from, sx = 1) { const g = new THREE.Group(); g.position.set((j[0] - from[0]) * sx, j[1] - from[1], j[2] - from[2]); p.add(g); return g; }
  put(node, name, flip = 1, at, slot = '') { const m = new THREE.Mesh(this.bots.geo[name], this.mat); m.castShadow = m.receiveShadow = true; m.scale.x = flip; m.frustumCulled = false; if (at) m.position.set(...at); node.add(m); const c = m.geometry.boundingSphere.center; m.home = m.position.clone(); m.slot = slot; m.ex = new V3(); node.updateWorldMatrix(true, false); const w = t1.set(c.x * flip, c.y, c.z).applyMatrix4(node.matrixWorld); this.root.updateWorldMatrix(true, false); this.root.worldToLocal(w); const o = this.tiger ? [0, 8.5, .5] : [0, 11, 0]; m.ex.set(w.x - o[0], (w.y - o[1]) * .8, w.z - o[2]).multiplyScalar(this.tiger ? .5 : .62); if (Math.abs(m.ex.x) < .2 && !this.tiger) m.ex.z += .1; m.pop = 1; this.meshes.push(m); return m; }
  build(changed) {
    const old = this.root.rotation.clone(), op = this.root.position.clone(); this.root.position.set(0, 0, 0); this.root.rotation.set(0, 0, 0); this.body.clear(); this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.meshes = []; this.nz = []; const J = this.J, c = this.cfg, N = this.n = {};
    if (this.tiger) {
      const B = [0, 0, 0]; N.pelvis = this.node(this.body, J.pelvis, B); N.chest = this.node(this.body, J.chest, B); N.neck = this.node(N.chest, J.neck, J.chest); N.head = this.node(N.neck, J.head, J.neck); N.jaw = this.node(N.head, J.jaw, J.head); N.back = this.node(N.chest, J.back, J.chest); this.put(N.chest, 't_chest'); this.put(N.pelvis, 't_pelvis'); this.put(N.neck, 't_neck'); this.put(N.head, 't_head_' + c.kepala, 1, null, 'kepala'); this.put(N.jaw, 't_jaw', 1, null, 'kepala');
      this.legs = [['f', 1], ['f', -1], ['h', 1], ['h', -1]].map(([k, s], i) => { const F = k === 'f', P = F ? N.chest : N.pelvis, pj = F ? J.chest : J.pelvis, H = J[k + 'hip'], K = J[k + 'knee'], A = J[k + 'ank'], m = (a) => [a[0] * s, a[1], a[2]], L = { F, s, i, P, hip: v([H[0] * s - pj[0], H[1] - pj[1], H[2] - pj[2]]), rest: v(m(A)), off: 0 }; L.u = this.node(P, m(H), pj); L.l = this.node(L.u, m(K), m(H)); if (F) { L.ab = seg(m(H), m(K)); L.bc = seg(m(K), m(A)); L.p = this.node(L.l, m(A), m(K)); } else { const O = J.hhock; L.ab = seg(m(H), m(K)); L.bc = seg(m(K), m(O)); L.cd = seg(m(O), m(A)); L.m = this.node(L.l, m(O), m(K)); L.p = this.node(L.m, m(A), m(O)); this.put(L.m, 't_hm', s); } this.put(L.u, F ? 't_fu' : 't_hu', s); this.put(L.l, F ? 't_fl' : 't_hl', s); this.put(L.p, (F ? 't_paw_' : 't_hpaw_') + c.cakar, s, null, 'cakar'); L.ankH = A[1]; return L; });
      this.tail = []; let p = N.pelvis, pj = J.pelvis; for (let i = 0; i < 7; i++) { const q = [0, J.tail[1], J.tail[2] - 1.45 * i], g = this.node(p, q, pj); this.put(g, 't_tail' + i); this.tail.push(g); p = g; pj = q; } const g = this.node(p, [0, J.tail[1], J.tail[2] - 1.45 * 7], pj); this.put(g, 't_tip_' + c.ekor, 1, null, 'ekor'); N.tip = g; this.nz.push([N.pelvis, [.95, 1.5, -3.6], .5], [N.pelvis, [-.95, 1.5, -3.6], .5]);
    } else {
      const B = [0, 0, 0]; N.hips = this.node(this.body, J.hips, B); N.waist = this.node(N.hips, J.waist, J.hips); N.chest = this.node(N.waist, J.chest, J.waist); N.head = this.node(N.chest, J.head, J.chest); N.back = this.node(N.chest, J.back, J.chest); N.back.rotation.x = -PI / 2; this.put(N.hips, 'g_hips'); this.put(N.waist, 'g_waist'); this.put(N.chest, 'g_chest_' + c.badan, 1, null, 'badan'); this.put(N.head, 'g_head_' + c.kepala, 1, null, 'kepala');
      this.arms = [[1, c.kiri, 'kiri'], [-1, c.kanan, 'kanan']].map(([s, k, sl]) => { const m = (a) => [a[0] * s, a[1], a[2]], A = { s, k }; A.u = this.node(N.chest, m(J.sho), J.chest); A.l = this.node(A.u, m(J.elb), m(J.sho)); this.put(A.u, 'g_ua', s); this.put(A.l, 'g_fa_' + k, s, null, sl); if (k === 'bor') { A.bit = new THREE.Group(); A.bit.position.set(.05 * s, -2.5, .2); A.l.add(A.bit); this.put(A.bit, 'g_bit', s, null, sl); } A.muz = new THREE.Object3D(); A.muz.position.set(.05 * s, k === 'bor' ? -6 : -4.6, .2); A.l.add(A.muz); return A; });
      this.legs = [1, -1].map((s, i) => { const m = (a) => [a[0] * s, a[1], a[2]], L = { s, i, P: N.hips, hip: v([J.hip[0] * s, J.hip[1] - J.hips[1], J.hip[2] - J.hips[2]]), rest: v(m(J.ank)), ab: seg(m(J.hip), m(J.knee)), bc: seg(m(J.knee), m(J.ank)), ankH: J.ank[1], off: i * .5, F: true }; L.u = this.node(N.hips, m(J.hip), J.hips); L.l = this.node(L.u, m(J.knee), m(J.hip)); L.p = this.node(L.l, m(J.ank), m(J.knee)); this.put(L.u, 'g_ul', s); this.put(L.l, 'g_shin_' + c.kaki, s, null, 'kaki'); this.put(L.p, 'g_foot_' + c.kaki, s, null, 'kaki'); if (c.kaki === 'jet') for (const x of [1, -1]) this.nz.push([L.l, [.75 * x, -3.6, -1.9], .42, [0, -.8, -.55]]); return L; });
    }
    const K = N.back; this.put(K, 'b_' + c.punggung, 1, null, 'punggung'); this.wings = null; this.prop = null; if (c.punggung === 'sayap') { this.wings = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(.9 * s, .8, 0); K.add(g); this.put(g, s > 0 ? 'b_wing_l' : 'b_wing_r', 1, null, 'punggung'); return g; }); this.nz.push([K, [0, .75, -2.4], .55]); } if (c.punggung === 'roket') this.nz.push([K, [1.25, 1.1, -3.3], .9], [K, [-1.25, 1.1, -3.3], .9]); if (c.punggung === 'baling') { this.prop = new THREE.Group(); this.prop.position.set(0, 1.15, -2.1); K.add(this.prop); this.put(this.prop, 'b_prop', 1, null, 'punggung'); } if (c.punggung === 'meriam') { this.guns = [1, -1].map((s) => { const o = new THREE.Object3D(); o.position.set(1.35 * s, 1.3, 4.2); K.add(o); return o; }); this.nz.push([K, [1.35, 1.2, -2.4], .36], [K, [-1.35, 1.2, -2.4], .36]); } else this.guns = null;
    this.mz = new THREE.Object3D(); this.mz.position.set(0, this.tiger ? -.35 : 1, this.tiger ? 4.6 : 1.3); N.head.add(this.mz); this.jets(); this.root.position.copy(op); this.root.rotation.copy(old); if (changed) for (const m of this.meshes) if (m.slot === changed) m.pop = 0; if (changed === 'semua') for (const m of this.meshes) m.pop = m.slot ? 0 : 1; this.root.updateMatrixWorld(true);
  }
  jets() { const g = Mech.fg ||= new THREE.ConeGeometry(1, 1, 18, 1, true).translate(0, -.5, 0).rotateX(PI / 2); this.fm ||= new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, k: { value: 0 }, c: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: 2, blending: THREE.AdditiveBlending, vertexShader: 'varying float z;varying vec3 n,w;uniform float k,uTime;void main(){z=-position.z;vec3 p=position;p.xy*=1.+.25*sin(z*9.-uTime*40.)*z;vec4 m=modelViewMatrix*vec4(p,1.);w=-normalize(m.xyz);n=normalize(normalMatrix*vec3(position.xy,.2));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float z;varying vec3 n,w;uniform float k;uniform vec3 c;void main(){float f=abs(dot(normalize(n),w));float a=pow(max(0.,1.-z),1.6)*pow(f,1.2);gl_FragColor=vec4((c*2.2+vec3(2.4)*pow(max(0.,1.-z),5.))*a*min(k,1.6),1.);}' }); this.fl = this.nz.map(([p, at, r, d]) => { const m = new THREE.Mesh(g, this.fm); m.position.set(...at); m.scale.set(r, r, .01); if (d) { m.quaternion.setFromUnitVectors(new V3(0, 0, -1), v(d).normalize()); } m.r = r; m.frustumCulled = false; m.renderOrder = 17; p.add(m); return m; }); this.jet = 0; }
  set(slot, val) { this.cfg[slot] = val; this.build(slot); }
  useSet(n) { const [c, p] = SETS[this.type][n]; this.cfg = { ...c }; this.pal = [...p]; this.bots.paint(this.mat, p); this.build('semua'); }
  color(i, c) { this.pal[i] = c; this.bots.paint(this.mat, this.pal); }
  start(name, dur, o = {}) { this.act = { name, dur, t: 0, ...o }; }

  /** s: {v, vy, mode, turn, look:{yaw,pitch}, boost, grounded} */
  update(dt, s) {
    this.t += dt; const t = this.t, W = this.w, run = sstep(this.tiger ? 16 : 11, this.tiger ? 38 : 24, s.v), fly = s.mode === 'fly' || s.mode === 'swim' ? 1 : 0; W.fly = damp(W.fly, fly, 5, dt); W.run = damp(W.run, run, 6, dt); W.air = damp(W.air, s.mode === 'air' ? 1 : 0, 9, dt); W.mv = damp(W.mv || 0, sstep(.4, 5, s.v), 8, dt);
    const a = this.act; let k = 0; if (a) { a.t += dt; k = a.t / a.dur; if (a.hit && !a.done && k >= (a.at || .45)) { a.done = 1; a.hit(); } if (k >= 1) { this.act = null; } }
    hidupi(this, dt, s); this.turn = damp(this.turn || 0, clamp(s.turn, -2.4, 2.4), 6, dt); this.jet = damp(this.jet, s.jet || 0, 8, dt); this.fm.uniforms.k.value = this.jet; this.fm.uniforms.c.value.copy(this.mat.u.uPal.value[5]); for (const m of this.fl) { m.scale.z = Math.max(.01, m.r * (2 + 9 * this.jet) * (.88 + .24 * Math.random())); m.visible = this.jet > .03; }
    this.mat.u.uGlow.value = damp(this.mat.u.uGlow.value, 1 + (s.boost ? 1.3 : 0) + (a ? .9 : 0) + U.uNight.value * .3, 6, dt);
    this.exT = damp(this.exT, this.explode, 5, dt); for (const m of this.meshes) { m.pop = Math.min(1, m.pop + dt * 1.7); const e = this.exT + (1 - m.pop) ** 3 * 3.2; m.position.copy(m.home); if (e > .001) { const f = m.scale.x; m.position.addScaledVector(m.ex, e); } }
    if (this.tiger) this.aTiger(dt, s, k, a); else this.aGatot(dt, s, k, a);
    if (this.wings) { const op = Math.max(W.fly, W.air * .7, s.boost ? .6 : 0), fl = Math.sin(t * (s.v > 30 ? 2.2 : 5)) * (s.v > 60 ? .05 : .22) * W.fly; this.wo = damp(this.wo || 0, op, 5, dt); this.wings.forEach((w, i) => { const g = i ? -1 : 1; w.rotation.set(0, g * lerp(.95, .12, this.wo), g * (lerp(-.35, .12, this.wo) + fl)); w.scale.setScalar(lerp(.72, 1.12, this.wo)); }); } if (this.prop) this.prop.rotation.z += dt * (s.mode === 'swim' ? 8 + s.v * .5 : 1.2);
    this.root.updateMatrixWorld(true);
  }
  foot(L, p, duty, amp, lift, s) { // posisi kaki dalam siklus: x maju(+1..-1), y angkat
    const f = ((p % 1) + 1) % 1; let sw = 0, x, y = 0; if (f < duty) x = 1 - 2 * f / duty; else { sw = (f - duty) / (1 - duty); x = -Math.cos(PI * sw); y = Math.sin(PI * sw) * lift; } const down = f < duty; if (down && L.was === false && this.w.mv > .4 && s.mode === 'ground') this.steps.push(L); L.was = down; return [x * amp, y, sw, f];
  }
  aTiger(dt, s, k, a) {
    const W = this.w, J = this.J, N = this.n, t = this.t, mv = W.mv, R = W.run, gal = sstep(24, 42, s.v); W.gal = damp(W.gal, gal, 4, dt); const G = W.gal, O = s.v > 27 ? [.45, .57, 0, .11] : s.v > 14 ? [0, .5, .5, 0] : [.25, .75, 0, .5], D = lerp(9, 31, sstep(5, 70, s.v)), duty = lerp(.64, .36, sstep(8, 45, s.v)); this.ph += s.v / D * dt; const amp = Math.min(D * duty, lerp(5.2, 9.4, G)) / 2 * mv, lift = lerp(1.5, 3.3, R) * mv, c = this.ph * 2 * PI, F = W.fly, air = Math.max(F, W.air), grd = 1 - air;
    let bob = (Math.sin(c * 2) * .16 * (1 - G) + Math.sin(c + .8) * .75 * G) * mv, pit = Math.sin(c - .5) * .1 * G * mv, flex = Math.sin(c + .5) * .2 * G * mv, roll = Math.sin(c) * .03 * mv * (1 - G) - this.turn * .1 * R - this.nyawa.miring, low = -.7 * G - .25 * R, nw = this.nyawa, br = (nw.napas * 2 - 1) * (.03 + .13 * nw.dalam) * (1 - mv * .7); let by = (bob + low + nw.turun) * grd + br, neckP = 0, headP = 0, headY = 0, jaw = .05 + (.04 + .22 * nw.lelah) * nw.napas + .14 * G, bodyP = (pit + nw.angguk) * grd, bodyY = 0, bodyZ = 0; const fo = [0, 0, 0, 0].map(() => new V3()); let ow = [0, 0, 0, 0];
    if (F > .01) { bodyP += -clamp(Math.atan2(s.vy, Math.max(s.v, 12)), -1.1, 1.1) * F * .95; roll += -this.turn * .42 * F; by += Math.sin(t * 1.9) * .35 * F; } if (W.air > .01) bodyP += clamp(-s.vy * .012, -.5, .45) * W.air;
    const e = (x) => sstep(0, 1, x); if (a) { const p = Math.sin(PI * clamp(k, 0, 1));
      if (a.name === 'cakar') { const i = a.side > 0 ? 0 : 1, w = e(k / .35), h = e((k - .35) / .25), b = e((k - .72) / .28); fo[i].set((1.8 * w - 4.6 * h) * (i ? -1 : 1), 8.2 * w - 6.4 * h, 1 + 5.5 * w + 1.6 * h).multiplyScalar(1 - b); ow[i] = clamp(k * 6, 0, 1) * (1 - b); bodyP += (-.2 * w + .34 * h) * (1 - b); bodyY = (i ? -1 : 1) * (.24 * w - .5 * h) * (1 - b); roll += (i ? 1 : -1) * .14 * p; bodyZ = 1.6 * h * (1 - b); jaw += .5 * p; headP += -.15 * p; }
      if (a.name === 'terkam') { for (const i of [0, 1]) { const w = e(k / .3), b = e((k - .75) / .25); fo[i].set(0, 5.5 * (1 - e((k - .4) / .25)) * w, 5.5 * w).multiplyScalar(1 - b); ow[i] = w * (1 - b); } bodyP += (-.32 * e(k / .3) + .55 * e((k - .4) / .25)) * (1 - e((k - .75) / .25)); jaw += .7 * p; }
      if (a.name === 'auman') { const w = e(k / .25) * (1 - e((k - .8) / .2)); neckP -= .5 * w; headP -= .25 * w; jaw += .85 * w + Math.sin(t * 60) * .02 * w; bodyP -= .09 * w; by -= .3 * w; roll += Math.sin(t * 47) * .006 * w; }
      if (a.name === 'laser') { const w = e(k / .15) * (1 - e((k - .88) / .12)); jaw += .72 * w; by -= .5 * w; bodyZ = -.7 * w * e(k / .3); } if (a.name === 'tembak') { bodyZ = -.55 * p; bodyP -= .05 * p; } if (a.name === 'mulut') { jaw += .6 * p; headP -= .12 * p; } if (a.name === 'mendarat') { by -= 1.9 * p; bodyP += .06 * p; } }
    this.body.position.set(0, by, bodyZ); this.body.rotation.set(bodyP, bodyY, roll, 'YXZ'); N.chest.rotation.set(-flex * .55 * grd, this.turn * .12, 0); N.pelvis.rotation.set(flex * .8 * grd + .12 * F, -this.turn * .1, 0); N.pelvis.position.y = J.pelvis[1] + flex * 1.3 * grd; const ly = this.look.x * .5, lp = this.look.y; N.neck.rotation.set(neckP + .16 * R + lp * .35 - .3 * F * .4 - bodyP * .45, ly * .6 + this.turn * .1, 0); N.head.rotation.set(headP - .12 * R + lp * .5 - bodyP * .4, ly * .8, 0); N.jaw.rotation.x = jaw; this.root.updateMatrixWorld(true);
    this.legs.forEach((L, i) => { L.off += angd(L.off * 2 * PI, O[i] * 2 * PI) / (2 * PI) * (1 - Math.exp(-5 * dt)); const [x, y, sw] = this.foot(L, this.ph + L.off, duty, amp, lift, s), g = t1.set(L.rest.x * lerp(1, .82, G) + (L.F ? 1 : -1) * 0, L.rest.y + y, L.rest.z + x + (L.F ? .5 : -.2) * G); if (Math.abs(s.turn) > .3 && mv < .3) g.y += Math.max(0, Math.sin(t * 9 + i * 1.7)) * .8;
      const A = t2.set(L.rest.x * .9, L.F ? 5.2 + Math.sin(t * 2 + i) * .25 : 4.7, L.F ? 7.4 + (i % 2) * .8 : -11.2 - (i % 2) * .7); if (F < .5 && W.air > .3) A.set(L.rest.x, L.F ? 3.4 - clamp(s.vy * .06, -1.4, 1.4) : 2.7, L.F ? 7 : -8.6); if (air > .01) { A.applyAxisAngle(t3.set(1, 0, 0), bodyP).add(t3.set(0, by, 0)); g.lerp(A, air); } if (ow[i] > 0) g.lerp(t3.set(L.rest.x + fo[i].x, L.rest.y + fo[i].y, L.rest.z + fo[i].z), ow[i]);
      if (s.ground && air < .5) g.y += s.ground(L, g) || 0; const T = new V3().copy(g); this.root.localToWorld(T); L.P.worldToLocal(T); const PQ = L.P.getWorldQuaternion(new Q4()), RQ = this.root.getWorldQuaternion(new Q4()), toP = PQ.clone().invert().multiply(RQ), toe = lerp(0, L.F ? .9 : 1.05, Math.sin(PI * sw)) * mv + air * (L.F ? .5 : 1.15) - (ow[i] ? .8 * ow[i] : 0), des = toP.clone().multiply(q2.setFromAxisAngle(t3.set(1, 0, 0), toe));
      if (L.F) { const lq = ik2(L.u, L.l, L.ab, L.bc, L.hip, T, t4.set(0, .1, -1).clone()); L.p.quaternion.copy(lq).invert().multiply(des); } else { const lean = lerp(-.1, .55, clamp(-x / 4.5 * .5 + .5, 0, 1)) * mv * (.4 + .6 * R) + air * .9 + .35 * Math.sin(PI * sw) * mv, mq = toP.clone().multiply(new Q4().setFromAxisAngle(new V3(1, 0, 0), lean)), H = T.clone().sub(L.cd.clone().applyQuaternion(mq)), lq = ik2(L.u, L.l, L.ab, L.bc, L.hip, H, new V3(0, .1, 1)); L.m.quaternion.copy(lq).invert().multiply(mq); L.p.quaternion.copy(mq).invert().multiply(des); } });
    this.tail.forEach((g, i) => { const w = Math.sin(t * 1.5 - i * .55), sx = i === 0 ? -.35 * (1 - R) + .16 : -.07 + .13 * Math.min(1, i / 4) * (1 - R); g.rotation.set(sx + Math.sin(c - i * .5) * .055 * G + .05 * F, w * (.12 - .06 * R) - this.turn * .07 + (a?.name === 'cakar' ? Math.sin(k * 6) * .1 : 0) + nw.kibas * .09 * Math.max(0, i - 1), 0); });
  }
  aGatot(dt, s, k, a) {
    const W = this.w, J = this.J, N = this.n, t = this.t, mv = W.mv, R = W.run, D = lerp(9.5, 25, sstep(6, 45, s.v)), duty = lerp(.6, .4, R); this.ph += s.v / D * dt; const amp = Math.min(D * duty, lerp(6.2, 8.6, R)) / 2 * mv, lift = lerp(1.2, 2.7, R) * mv, c = this.ph * 2 * PI, F = W.fly, air = Math.max(F, W.air), grd = 1 - air, sl = s.mode === 'fly' ? sstep(14, 62, s.v) : sstep(5, 24, s.v), sp = F * sl, e = (x) => sstep(0, 1, x);
    let y = ((Math.cos(c * 2) * lerp(.16, .5, R) - lerp(.3, .95, R)) * mv - .18 + this.nyawa.turun) * grd + (this.nyawa.napas - .5) * (.06 + .10 * this.nyawa.dalam) * (1 - mv), px = (lerp(.05, .27, R) * mv + this.nyawa.angguk) * grd, tw = Math.cos(c - (duty - .5) * PI) * lerp(.1, .22, R) * mv * grd, roll = -this.turn * .09 * R - this.nyawa.miring * grd, hx = -this.nyawa.angguk * .8 * grd, z = 0; const ay = Math.cos(c - (duty - .5) * PI) /* 1 saat kaki kiri paling depan: lengan kiri ke belakang, kanan ke depan */, AR = [[lerp(.05, .1, R) + ay * lerp(.35, .95, R) * mv, 0, .1, -(.2 + .95 * R * mv)], [lerp(.05, .1, R) - ay * lerp(.35, .95, R) * mv, 0, .1, -(.2 + .95 * R * mv)]].map((q) => q.map((x, i) => x * (i === 2 ? 1 : grd))); AR.forEach((q, i) => { q[2] += .1 + .12 * F * (1 - sp) + .03 * Math.sin(t * 1.4 + i); q[0] += sp * .55 + (1 - sp) * F * .15; q[3] += -.25 * F * (1 - sp); });
    const climb = clamp(Math.atan2(s.vy, Math.max(s.v, 8)), -1.35, 1.35); px += sp * (1.32 - climb) + (1 - sp) * F * clamp(-s.vy * .01, -.25, .25); roll += -this.turn * .4 * sp; hx -= sp * (1.05 - climb * .7); if (W.air > .01) px += clamp(-s.vy * .006, -.2, .3) * W.air * (1 - F); let cx = 0, cy = 0; const aim = [0, 0]; let kick = 0;
    if (a) { const p = Math.sin(PI * clamp(k, 0, 1)), i = a.side > 0 ? 0 : 1, g = i ? -1 : 1, b = e((k - .72) / .28), wu = e(k / .32) * (1 - b), hi = e((k - .34) / .2) * (1 - b), mix = (d, w) => { for (let j = 0; j < 4; j++) AR[i][j] = lerp(AR[i][j], d[j], w); };
      if (a.name === 'tebas') { if (a.v === 1) { mix([-1.5, g * .4, 1.35, -.5], wu); mix([-1.45, -g * 1.1, .05, -.25], hi); cy = g * (.65 * wu - 1.5 * hi); } else { mix([-2.75, 0, .35, -.7], wu); mix([-.35, -g * .5, -.15, -.2], hi); cy = g * (.4 * wu - .95 * hi); cx = -.14 * wu + .42 * hi; } z = 1.5 * hi; }
      if (a.name === 'pukul') { mix([.7, 0, .25, -2.1], wu); mix([-1.55, -g * .12, .02, -.05], hi); cy = g * (.5 * wu - 1.15 * hi); cx = .12 * hi; z = 1.9 * hi; }
      if (a.name === 'hentak') { const w = e(k / .3) * (1 - e((k - .42) / .1)), d = e((k - .42) / .1) * (1 - b); for (const j of [0, 1]) { const q = AR[j]; q[0] = lerp(lerp(q[0], -2.7, w), -.75, d); q[2] = lerp(q[2], .3, w); q[3] = lerp(q[3], -.6, w + d); } cx = -.25 * w + .6 * d; y += .5 * w - 2.6 * d; }
      if (a.name === 'laser') { const w = e(k / .15) * (1 - e((k - .88) / .12)); for (const j of [0, 1]) { const q = AR[j]; q[0] = lerp(q[0], .55, w); q[2] = lerp(q[2], .75, w); q[3] = lerp(q[3], -1.3, w); } cx = -.16 * w; y -= .5 * w; } if (a.name === 'tembak') { if (a.arm !== undefined) { aim[a.arm] = e(k / .18) * (1 - e((k - .75) / .25)); kick = Math.sin(PI * clamp((k - .3) * 2.2, 0, 1)) * .22; } else { z = -.35 * p; cx = -.06 * p; } } if (a.name === 'mendarat') { y -= 2.2 * p; cx += .3 * p; } if (a.name === 'mulut') hx -= .08 * p; }
    this.body.position.set(0, 0, z); this.body.rotation.set(0, 0, 0); const HY = J.hips[1]; N.hips.position.set(0, HY + y, 0); N.hips.rotation.set(px * (.35 + .65 * sp), -tw * .6, roll, 'YXZ'); N.waist.rotation.set(px * .3 * (1 - sp) + cx * .4, tw * .5 + cy * .4, 0); N.chest.rotation.set(px * .35 * (1 - sp) + cx * .6, tw * 1.0 + cy * .6 + this.look.x * .2, Math.sin(c) * .03 * mv); N.head.rotation.set(hx - px * .6 * (1 - sp) + this.look.y * .8 - cx * .7, this.look.x * .75 - cy * .7 - tw * .8, 0);
    this.arms.forEach((A, i) => { const q = AR[i], g = A.s; A.u.rotation.set(q[0], q[1], g * q[2], 'YXZ'); A.l.rotation.set(q[3], 0, 0); if (aim[i] > .01) { A.u.updateWorldMatrix(true, false); const d = s.aim || new V3(0, 0, 1), PQ = N.chest.getWorldQuaternion(new Q4()).invert(), D2 = d.clone().applyQuaternion(PQ), T = new Q4().setFromUnitVectors(new V3(0, -1, 0), D2.normalize()); A.u.quaternion.slerp(T, aim[i]); A.l.rotation.x = lerp(A.l.rotation.x, -kick, aim[i]); } if (A.bit) A.bit.rotation.y += dt * (a && (a.name === 'pukul' || a.name === 'hentak') ? 34 : 3); });
    this.root.updateMatrixWorld(true); this.legs.forEach((L, i) => { const [x, yy, sw] = this.foot(L, this.ph + L.off, duty, amp, lift, s), g = t1.set(L.rest.x * lerp(1.15, .85, R), L.rest.y + yy, L.rest.z + x + (mv < .2 ? (i ? -.7 : .6) : 0)); if (Math.abs(s.turn) > .3 && mv < .3) g.y += Math.max(0, Math.sin(t * 8 + i * PI)) * .9;
      if (air > .01) { const A = t2.set(L.rest.x * lerp(1.2, .8, sp), 1.9 + (i ? .9 : 0) * (1 - sp), -1.4 - (i ? 1.3 : 0) * (1 - sp)); const o = t3.set(0, HY, 0); A.sub(o); A.y = lerp(A.y, -8.35, sp); A.z = lerp(A.z, .2, sp); A.applyEuler(N.hips.rotation).add(o); A.y += y; if (W.air > .3 && F < .4) A.y += 1.2; g.lerp(A, air); }
      if (s.ground && air < .5) g.y += s.ground(L, g) || 0; const T = new V3().copy(g); this.root.localToWorld(T); L.P.worldToLocal(T); const hn = new V3(L.s * .12, 0, 1), lq = ik2(L.u, L.l, L.ab, L.bc, L.hip, T, hn), toe = Math.sin(PI * sw) * .55 * mv - (sw > .6 ? .2 * mv : 0) + air * .8, RQ = this.root.getWorldQuaternion(new Q4()), des = L.P.getWorldQuaternion(new Q4()).invert().multiply(RQ).multiply(q2.setFromAxisAngle(t3.set(1, 0, 0), toe + sp * 1.2)); L.p.quaternion.copy(lq).invert().multiply(des); });
  }
  pt(node, x, y, z, o = new V3()) { return node.localToWorld(o.set(x, y, z)); }
}
