// Hiasan kota yang bukan panel gedung: air mancur bundaran, papan nama, dan lampu sorot langit malam.
import { KOLAM } from './parlemen.js';
import * as THREE from 'three';
import { U, UNI, NOISE, FOG, std } from './shared.js';
import { ANGIN } from './angin.js';

const TAU = Math.PI * 2, FONT = '700 74px "Barlow Condensed","Arial Narrow",Arial,sans-serif';

function airMancur() {
  const P = [], A = [], I = [], jet = (x, z, dx, dz, R, h, w, s) => { for (let k = 0; k < 2; k++) { const o = P.length / 3, l = Math.hypot(dx, dz) || 1, n = k ? [-dz / l * w, dx / l * w] : [dx / l * w, dz / l * w]; for (let i = 0; i <= 12; i++) { const f = i / 12, y = 4 * h * f * (1 - f * (R ? 1 : .5)) * (R ? 1 : .5), q = .35 + f * 1.5; for (const e of [-1, 1]) { P.push(x + dx * R * f + n[0] * e * q, .8 + (R ? y : h * f), z + dz * R * f + n[1] * e * q); A.push(f, e, s); } } for (let i = 0; i < 12; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } };
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = Math.cos(a), s = Math.sin(a); jet(c * 40, s * 40, -c, -s, 9.5, 5.4, .16, i * .37); } for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, c = Math.cos(a), s = Math.sin(a); jet(c * 25, s * 25, -c, -s, 8.5, 8.6, .18, i * .53); } for (let i = 0; i < 20; i++) { const a = (i + .5) / 20 * TAU, c = Math.cos(a), s = Math.sin(a); jet(c * 31.5, s * 31.5, c, s, 0, 7.5 + 4 * (i % 2), .30, i * .71); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I);
  const m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: 2,
    vertexShader: ANGIN + 'attribute vec3 aJ;varying vec3 vJ,vWPos;uniform float uTime;void main(){vJ=aJ;vec3 p=position;p.y*=.86+.14*sin(uTime*.8+aJ.z*.4);vec4 w=modelMatrix*vec4(p,1.);vec3 A=angin(w.xyz);w.xz+=A.xz*aJ.x*aJ.x*.24;w.y-=A.y*aJ.x*aJ.x*.03;vWPos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: UNI + NOISE + FOG + `varying vec3 vJ,vWPos;void main(){if(nyala(vWPos)<.5)discard;float f=vJ.x,n=texture2D(uNoise,vec2(vJ.y*.10+vJ.z,f*.55-uTime*.85)).r,n2=texture2D(uNoise,vec2(vJ.y*.31+vJ.z*3.,f*1.7-uTime*1.9)).g;float a=(1.-smoothstep(.25,1.,abs(vJ.y)))*smoothstep(.30,.72,n*.55+n2*.6)*(1.-smoothstep(.72,1.,f)*.75)*.8;
      vec3 li=uHor*.75+uSunCol*(.10+.30*pow(max(dot(normalize(vWPos-cameraPosition),uSunDir),0.),6.));vec3 h=.5+.5*cos(6.283*(uTime*.03+length(vWPos.xz)*.012+vec3(0.,.33,.67)));li+=mix(vec3(1.,.8,.5),h,.65)*uNight*1.5*exp(-vWPos.y*.09);gl_FragColor=vec4(applyFog(li,vWPos),a);}` });
  const q = new THREE.Mesh(g, m); q.renderOrder = 8; q.frustumCulled = false; return q;
}

/** [nama gedung, sisi poligon, posisi 0..1 di sisi, tinggi pangkal, tinggi huruf, teks, warna] */
const PAPAN = [
  ['Hotel Indonesia Kempinski', -1, 49.6, 3.6, 'HOTEL INDONESIA', '#fff1cf', [-7, 0, Math.PI / 2 * 0]], ['Grand Hyatt Jakarta', 0, 27.4, 3.2, 'PLAZA INDONESIA', '#ffe6b0'], ['Jembatan Grand Indonesia', 0, 20, 3, 'GRAND INDONESIA', '#ffffff'], ['Halte Bundaran HI', 0, 6.0, 1.3, 'BUNDARAN HI', '#bfe6ff', null, 1], ['Wisma Nusantara', 0, 107, 3.4, 'WISMA NUSANTARA', '#e8f2ff'], ['Wisma 46', 0, 187, 5, 'WISMA 46', '#ffffff'],
  ['Plaza Blok M', 0, 25.4, 4, 'BLOK M PLAZA', '#ffd9a0', null, 3], ['Blok M Square', 0, 27.6, 3.6, 'BLOK M SQUARE', '#ffb45a', null, 3], ['Stasiun MRT Blok M', 0, 12.8, 1.7, 'STASIUN BLOK M', '#ffffff', null, 2], ...['1A', '1B', '1C', '2D', '2E', '2F'].map((n) => ['Terminal ' + n, 0, 6.3, 2.2, 'TERMINAL ' + n, '#ffd9a0', null, 2]), ['Terminal 3', 0, 7.35, 3, 'TERMINAL 3', '#ffffff', null, 2], ['Taman Literasi', 0, 5.6, 1.5, 'TAMAN LITERASI', '#ffffff', null, 6], ['One Belpark Mall', 0, 19.8, 3.4, 'ONE BELPARK', '#d8f0ff', null, 3],
  ['Treasury Tower', 0, 262, 5, 'TREASURY TOWER', '#ffffff'],
  ['Equity Tower', 0, 206, 4.6, 'EQUITY TOWER', '#cfe6ff'],
  ['The Energy', 0, 203, 4.6, 'THE ENERGY', '#ffffff'],
  ['Pacific Century Place', 0, 199, 3.6, 'PACIFIC CENTURY PLACE', '#ffffff'],
  ['Sequis Tower', 0, 193, 4.2, 'SEQUIS TOWER', '#d9ffe2'],
  ['Prosperity Tower', 0, 192, 3.8, 'PROSPERITY TOWER', '#ffe9c4'],
  ['Revenue Tower', 0, 97, 3.4, 'REVENUE TOWER', '#ffe9c4'],
  ['OFFICE 8', 0, 148, 4.6, 'OFFICE 8', '#cfe6ff'],
  ['The Langham Hotel & Residence', 0, 165, 3.6, 'THE LANGHAM', '#ffe2a0'],
  ['Menara Mandiri', 0, 112, 3.4, 'MENARA MANDIRI', '#ffe2a0'],
  ['The Ritz-Carlton Jakarta, Pacific Place', 0, 21, 3.6, 'PACIFIC PLACE', '#fff1cf'],
  ['Gedung Artha Graha', 0, 101, 3.6, 'ARTHA GRAHA', '#cfe6ff'],
  ['Graha Niaga', 0, 101, 3.4, 'GRAHA NIAGA', '#ffffff'],
  ['Plaza Asia', 0, 92, 3.2, 'PLAZA ASIA', '#ffffff'],
  ['Summitmas I', 0, 72, 3.2, 'SUMMITMAS', '#cfe6ff'],
  ['Jakarta Mori Tower', 0, 240, 3.8, 'JAKARTA MORI TOWER', '#ffffff'],
  ['Sahid Sudirman Centre', 0, 243, 4, 'SAHID SUDIRMAN CENTER', '#cfe6ff'],
  ['Millenium Centennial Centre', 0, 238, 3.6, 'MILLENNIUM CENTENNIAL CENTER', '#ffffff'],
  ['International Financial Centre 2', 0, 201, 3.4, 'INTERNATIONAL FINANCIAL CENTRE', '#ffffff'],
  ['World Trade Center 3', 0, 188, 5, 'WTC 3', '#cfe6ff'],
  ['World Trade Center 2', 0, 148, 4.6, 'WTC 2', '#cfe6ff'],
  ['TCC Batavia Centre', 0, 195, 4, 'TCC BATAVIA', '#c8fff2'],
  ['Tokopedia Tower', 0, 194, 4, 'TOKOPEDIA TOWER', '#c9ffd2'],
  ['AIA Central', 0, 154, 4, 'AIA CENTRAL', '#ffd0c8'],
  ['Sampoerna Strategic Square Tower Utara', 0, 146, 3, 'SAMPOERNA STRATEGIC', '#ffe2a0'],
  ['Gedung BRI II', 0, 133, 3.8, 'GEDUNG BRI II', '#cfe6ff'],
  ['Wisma GKBI', 0, 121, 3.8, 'WISMA GKBI', '#ffffff'],
  ['Menara Astra', 0, 250, 4.4, 'MENARA ASTRA', '#ffffff'],
  ['Indofood Tower', 0, 148, 3.8, 'INDOFOOD TOWER', '#ffffff'],
  ['Landmark Tower 1', 0, 124, 3.8, 'LANDMARK', '#ffe2a0'],
  ['UOB Plaza Thamrin Nine', 0, 182, 4.4, 'THAMRIN NINE', '#cfe6ff'],
  ['The City Tower ICBC', 0, 141, 3.6, 'THE CITY TOWER', '#d9ffe2'],
  ['Menara Thamrin', 0, 95, 3.2, 'MENARA THAMRIN', '#c8fff2'],
  ['Raffles Hotel Ciputra World', 0, 238, 4.2, 'CIPUTRA WORLD', '#ffe2a0'],
  ['DBS Bank Tower', 0, 182, 3.8, 'DBS BANK TOWER', '#ffd0c8'],
  ['Trinity Tower', 0, 232, 4.2, 'TRINITY TOWER', '#cfe6ff'],
  ['World Capital Tower', 0, 230, 3.8, 'WORLD CAPITAL TOWER', '#ffffff'],
  ['Menara SMBC', 0, 210, 4, 'MENARA SMBC', '#d9ffe2'],
  ['Bakrie Tower', 0, 196, 4, 'BAKRIE TOWER', '#ffffff'],
  ['AXA Tower', 0, 183, 4, 'AXA TOWER', '#bcd2ff'],
  ['Centennial Tower', 0, 153, 3.6, 'CENTENNIAL TOWER', '#cfe6ff'],
  ['Sentral Senayan 2', 0, 107, 3.4, 'SENTRAL SENAYAN', '#cfe6ff'],
  ['Menara Sentraya', 0, 122, 4, 'SENTRAYA', '#cfe6ff'],
  ['ASEAN Secretariat', 0, 21, 2.6, 'ASEAN SECRETARIAT', '#ffffff'],
  ['Perusahaan Listrik Negara - Kantor Pusat', 0, 59, 3.4, 'PLN PUSAT', '#fff3a8'],
  ['Pasaraya Blok M', 0, 29.2, 4.4, 'GOJEK', '#f2fff5', null, 1, [2.5, -23.4, -1, 0, 22]], ['Pasaraya Blok M', 0, 33.4, 4.6, 'PASARAYA', '#ffe2a0', null, 1, [-38.5, -23.6, -1, 0, 34]],
];

export class Hiasan {
  constructor(city) {
    this.city = city; const g = this.g = new THREE.Group(); city.root.add(g); this.tugu = city.tw.find((t) => t.name === 'Tugu Selamat Datang'); this.air = airMancur(); this.air.position.set(this.tugu.cx, 0, this.tugu.cz); g.add(this.air); this.air2 = new THREE.Mesh(this.air.geometry, this.air.material); this.air2.position.set(KOLAM[0], .3, KOLAM[1]); this.air2.scale.set(.52, .62, .34); this.air2.rotation.y = -.904; this.air2.frustumCulled = false; g.add(this.air2); this.papan(); this.sorot(); this.t = 0;
  }
  papan() {
    const cv = document.createElement('canvas'), W = 1024, R = 80; const L = []; const by = (n) => this.city.tw.find((t) => t.name === n);
    for (const [n, , y, h, s, c, o, k = 1, tp] of PAPAN) { const t = by(n); if (!t) continue; if (tp) { L.push({ t, s, c, h, y, x: t.cx + tp[0], z: t.cz + tp[1], r: [tp[2], tp[3]], max: tp[4] }); continue; } const E = t.p.map((a, i) => { const b = t.p[(i + 1) % t.p.length]; return { a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }).sort((a, b) => b.l - a.l).slice(0, k); for (const e of E) { const d = [(e.b[0] - e.a[0]) / e.l, (e.b[1] - e.a[1]) / e.l], N = [d[1], -d[0]]; L.push({ t, s, c, h, y, x: t.cx + (e.a[0] + e.b[0]) / 2 + N[0] * 1.1, z: t.cz + (e.a[1] + e.b[1]) / 2 + N[1] * 1.1, r: [-d[0], -d[1]], max: e.l * .92 }); if (o) { L[L.length - 1].x = t.cx + o[0] + N[0] * 11; } } }
    for (const t of this.city.tw) if (/^(Dermaga|Jembatan Cinta|Gerbang)/.test(t.name || '') && !L.some((q) => q.s === t.name.replace('Dermaga ', '').toUpperCase())) { const s = t.name.startsWith('Gerbang') ? 'PECINAN PIK' : t.name.replace('Dermaga ', '').toUpperCase(), a = t.rot || 0, gb = t.name.startsWith('Gerbang'), f = gb ? 0 : -(t.L || 40) / 2 + 1, x = t.cx - Math.sin(a) * f, z = t.cz + Math.cos(a) * f; for (const e of [-1, 1]) L.push({ t, s, c: gb ? '#fff0b0' : '#ffffff', h: gb ? 1.35 : 1.1, y: gb ? 10.5 : (t.y || 1.8) + 2.5, x: x - Math.sin(a) * e * (gb ? .75 : .08), z: z + Math.cos(a) * e * (gb ? .75 : .08), r: [Math.cos(a) * e, Math.sin(a) * e], max: 12 }); }
    const T = [...new Set(L.map((q) => q.s))]; cv.width = W * 2; const M = Math.ceil(T.length / 2); cv.height = THREE.MathUtils.ceilPowerOfTwo(M * R); const c = cv.getContext('2d'), wd = {}; const lukis = () => { c.clearRect(0, 0, W * 2, cv.height); c.font = FONT; c.textBaseline = 'middle'; c.fillStyle = '#fff'; T.forEach((s, i) => { wd[s] = Math.min(W - 16, c.measureText(s).width); c.fillText(s, 8 + (i >= M ? W : 0), (i % M) * R + R / 2 + 3, W - 16); }); }; lukis();
    const tx = this.tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; document.fonts?.load?.(FONT).then(() => { lukis(); tx.needsUpdate = true; }).catch(() => {});
    const P = [], N = [], Q = [], K = [], I = []; for (const q of L) { const i = T.indexOf(q.s), u0 = i >= M ? .5 : 0, u1 = (wd[q.s] + 16) / W / 2, w = Math.min(q.max, (wd[q.s] + 16) / R * q.h * 1.25), h = w / (wd[q.s] + 16) * R, o = P.length / 3, [rx, rz] = q.r, n = [-rz, 0, rx], col = new THREE.Color(q.c); q.o = o; for (const [e, f] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { P.push(q.x + rx * w * e, q.y + h * f, q.z + rz * w * e); N.push(...n); Q.push(u0 + (e + .5) * u1, 1 - ((i % M + 1 - f) * R) / cv.height); K.push(col.r, col.g, col.b); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Q, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); this.L = L; this.gp = g;
    const m = std({ map: tx, alphaTest: .45, vertexColors: true, side: 0, roughness: .5, emissive: 0xffffff }, { key: 'papan', fe: 'totalEmissiveRadiance=diffuseColor.rgb*(.22+uNight*2.6*nyala(vWPos));' }); const q = this.mp = new THREE.Mesh(g, m); q.frustumCulled = false; this.g.add(q);
  }
  sorot() { // pilar cahaya yang menyapu awan dari atap beberapa menara
    const P = [], A = [], I = [], at = ['Menara BCA', 'Autograph Tower', 'Wisma 46', 'Menara Sentraya', 'Treasury Tower'].map((n) => this.city.tw.find((t) => t.name === n)).filter(Boolean); this.B = at; at.forEach((t, j) => { for (let b = 0; b < 2; b++) { const o = P.length / 3; for (let i = 0; i <= 10; i++) for (let k = 0; k <= 1; k++) { P.push(Math.cos(i / 10 * TAU), k, Math.sin(i / 10 * TAU)); A.push(t.cx, t.H + 4, t.cz, j * 2 + b); } for (let i = 0; i < 10; i++) { const a = o + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(A, 4)); g.setIndex(I); this.mati = { value: [0, 0, 0, 0, 0] };
    const m = new THREE.ShaderMaterial({ uniforms: { ...U, uM: this.mati }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2, vertexShader: 'attribute vec4 aB;uniform float uTime;uniform float uM[5];varying vec3 vN,vP;varying float vK;void main(){float j=aB.w,s=uTime*(.16+.03*mod(j,3.))+j*1.7;vec3 d=normalize(vec3(cos(s)*.42,1.,sin(s*1.27)*.42)),x=normalize(cross(d,vec3(0.,0.,1.))),z=cross(x,d);float r=mix(1.4,26.,position.y);vN=x*position.x+z*position.z;vec3 p=aB.xyz+d*position.y*720.+vN*r;vP=p;vK=position.y+uM[int(j*.5)]*9.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying vec3 vN,vP;varying float vK;uniform float uNight;void main(){if(vK>1.01)discard;vec3 V=normalize(cameraPosition-vP);float e=pow(abs(dot(normalize(vN),V)),2.2);gl_FragColor=vec4(vec3(.62,.78,1.)*e*(1.-vK)*(1.-vK)*.085*uNight,1.);}' }); const q = this.ms = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 9; this.g.add(q);
  }
  update(cam) {
    const jatuh = (t) => t.dead || t.puing; // puing: sedang bangkit lagi (pemulih.js)
    this.air2.visible = Math.hypot(cam.x - KOLAM[0], cam.z - KOLAM[1]) < 900; this.air.visible = !jatuh(this.tugu) && Math.hypot(cam.x - this.tugu.cx, cam.z - this.tugu.cz) < 1300; this.ms.visible = U.uNight.value > .25 && U.uUnder.value < .5 && cam.z > -9000; this.B.forEach((t, i) => { this.mati.value[i] = jatuh(t) ? 1 : 0; });
    let n = 0; for (const q of this.L) if (jatuh(q.t)) n++; if (n !== this.t) { this.t = n; const I = []; for (const q of this.L) if (!jatuh(q.t)) I.push(q.o, q.o + 1, q.o + 2, q.o, q.o + 2, q.o + 3); this.gp.setIndex(I); }
  }
}
