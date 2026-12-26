// Angin: satu medan untuk seluruh dunia. Pohon, kain, rambut, debu, hujan, bendera, dan suara membaca nilai yang sama.
// Berkas ini sengaja tidak mengimpor apa pun, karena tubuh.js yang dimuat di pekerja latar ikut memakainya.
/** pola hembusan merambat sekian kali laju angin */
export const KEJAR = 2.2;

/** angin(p) di titik dunia p: x dan z arah kali laju (m/detik), y lajunya. Pola hembusan merambat searah angin lewat uAngin.zw */
export const ANGIN = `uniform vec4 uAngin,uHembus[4];
vec3 angin(vec3 p){vec2 q=p.xz-uAngin.zw;float g=.60+.30*sin(q.x*.094+1.7*sin(q.y*.061))+.24*sin(q.y*.151-q.x*.083+p.y*.05);vec2 w=uAngin.xy*max(g,.06);
for(int i=0;i<4;i++){vec4 h=uHembus[i];if(h.w<.01)continue;vec2 d=p.xz-h.xy;float l=length(d);if(l<h.z){float k=1.-l/h.z;w+=d/(l+.3)*h.w*k*(2.-k);}}return vec3(w.x,length(w),w.y);}
`;
/** kain dan rambut longgar; kain hanya menggembung keluar supaya tidak menembus badan. m: nomor bahan yang pecahannya 0...45 menyimpan kelonggaran, w: angin menurut badan (m/detik), n: benih orang */
export const KIBAR = `void kibar(inout vec3 P,inout vec3 N,float m,vec3 w,float n){float l=(fract(m+.5)-.5)*2.222;if(m<.5||l<.01||m>13.5&&m<14.5)return;
float s=length(w)+.001;vec3 d=w/s;s=min(s,17.);float f=dot(N,d),lp=smoothstep(.45,.85,l),a=l*(.0125*s+.00042*s*s),t=uTime*(3.6+s*.62)+n*40.,q=dot(P,vec3(12.,-14.,10.));bool rb=m>2.5&&m<3.5||m>17.5&&m<18.5;
float g=sin(q-t)+.5*sin(q*1.9-t*1.63+1.7),k=rb?1.:mix(smoothstep(-.05,.65,f),smoothstep(-.5,.55,f),lp),r=l*min(.0034*s,.030);P+=d*a*k;P.y+=a*k*l*.22;
if(rb){P+=vec3(d.z,.25,-d.x)*r*g;return;}
P+=N*r*(.5*g+.72)*mix(smoothstep(-.3,.5,f),1.,lp*.6);N=normalize(N-vec3(12.,-14.,10.)*(cos(q-t)+.95*cos(q*1.9-t*1.63+1.7))*r*.36*mix(k,1.,lp*.4));}
`;
/** satu-satunya medan angin; u dan h dipakai langsung sebagai uniform */
export const angin = {
  u: new Float32Array([-1.8, 1, 0, 0]), h: new Float32Array(16), laju: 2.1, t: 0,
  E: [0, 1, 2, 3].map(() => ({ x: 0, z: 0, r: 1, k: 0, t: 9, L: 1 })),
  /** s: { hujan: 0..1, badai: 0..1 } */
  update(dt, s = {}) {
    const t = this.t += dt, u = this.u, w = 2.1 + .55 * Math.sin(t * .11) + (s.hujan || 0) * 4.4 + (s.badai || 0) * 9, a = 2.64 + .34 * Math.sin(t * .023) + .17 * Math.sin(t * .071);
    this.laju += (w - this.laju) * (1 - Math.exp(-dt * .5)); u[0] = Math.cos(a) * this.laju; u[1] = Math.sin(a) * this.laju; u[2] += u[0] * dt * KEJAR; u[3] += u[1] * dt * KEJAR;
    this.E.forEach((e, i) => { e.t += dt; const o = i * 4; let k = 0, r = e.r; if (i) { k = e.t > e.L * 6 ? 0 : e.k * Math.min(1, e.t / .07) * Math.exp(-Math.max(0, e.t - .07) / e.L); r = e.r * (.4 + .6 * Math.min(1, e.t / (e.L * 1.6))); } else { k = e.k; e.k *= Math.exp(-dt * 4); } this.h[o] = e.x; this.h[o + 1] = e.z; this.h[o + 2] = Math.max(.1, r); this.h[o + 3] = k > .02 ? k : 0; });
  },
  /** hembusan sekali dari satu titik: r jangkauan (m), k laju di pusat (m/detik), L lamanya (detik) */
  hembus(x, z, r, k, L = .7) { let b = null, m = 1e9; for (let i = 1; i < 4; i++) { const e = this.E[i], q = e.k * Math.exp(-e.t / e.L); if (q < m) { m = q; b = e; } } if (m > k * 1.5) return; b.x = x; b.z = z; b.r = r; b.k = Math.min(30, k); b.L = L; b.t = 0; },
  /** udara yang terdorong pemain, diisi tiap bingkai selama ia bergerak kencang */
  dorong(x, z, r, k) { const e = this.E[0]; e.x = x; e.z = z; e.r = r; e.k = Math.max(e.k, k); },
  /** nilai yang sama dengan angin() di GLSL; o: [x, laju, z]. sendiri: abaikan udara yang didorong pemain */
  di(x, y, z, o = [0, 0, 0], sendiri = 0) {
    const u = this.u, qx = x - u[2], qz = z - u[3], g = Math.max(.06, .60 + .30 * Math.sin(qx * .094 + 1.7 * Math.sin(qz * .061)) + .24 * Math.sin(qz * .151 - qx * .083 + y * .05)); let wx = u[0] * g, wz = u[1] * g;
    for (let i = sendiri ? 1 : 0; i < 4; i++) { const h = this.h, a = i * 4, k0 = h[a + 3]; if (k0 < .01) continue; const dx = x - h[a], dz = z - h[a + 1], l = Math.hypot(dx, dz); if (l < h[a + 2]) { const k = 1 - l / h[a + 2], q = k0 * k * (2 - k) / (l + .3); wx += dx * q; wz += dz * q; } }
    o[0] = wx; o[1] = Math.hypot(wx, wz); o[2] = wz; return o;
  },
  /** angin yang dirasakan badan menghadap yaw yang sedang bergerak maju dan ke samping (m/detik), dalam sumbu badan: [samping, naik, depan] */
  badan(x, y, z, yaw, maju, sisi, o = [0, 0, 0]) { this.di(x, y, z, o, 1); const c = Math.cos(yaw), s = Math.sin(yaw), X = o[0], Z = o[2]; o[0] = X * c - Z * s - sisi; o[2] = X * s + Z * c - maju; o[1] = 0; return o; },
};
