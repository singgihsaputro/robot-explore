// Landasan pesawat dan helikopter: letak, taxiway, dan tempat parkir di Halim dan Pulau Panjang, cat di aspalnya, serta daerah yang harus bersih dari pohon. Tidak memakai Three.js.
// Koordinat landasan: s = jarak dari ujung barat, l = ke samping (positif ke selatan).
const buat = (n, a, b, w, o) => { const dx = b[0] - a[0], dz = b[1] - a[1], p = Math.hypot(dx, dz), ux = dx / p, uz = dz / p; return { n, a, b, w, p, ux, uz, yaw: Math.atan2(ux, uz), ...o }; };
export const LANDAS = [
  buat('Halim', [6180.5, 8538], [8900.5, 7293], 22.5, { taxi: 92, temu: [[110, 1], [410, 1], [690, 1], [960, 1], [1220, 1], [1505, 2], [1690, 2], [2075, 2], [813, -1], [1215, -1]], buang: [[2627, -7, 70], [1215, -130, 45]] }),
  buat('Pulau Panjang', [-29262, -60759.5], [-28659, -60936], 19, { taxi: 0, temu: [], buang: [] }),
  // Soekarno-Hatta: catnya digambar cengkareng.js; di sini hanya untuk penunjuk arah di kokpit
  buat('Soekarno-Hatta', [-19843, -5805], [-16446, -7154], 30, { taxi: 0, temu: [], buang: [] }), buat('Soekarno-Hatta utara', [-20385, -8182], [-17043, -9509], 30, { taxi: 0, temu: [], buang: [] }),
];
/** titik dunia dari koordinat landasan */
export const dariLandas = (L, s, l, o = [0, 0]) => { o[0] = L.a[0] + L.ux * s - L.uz * l; o[1] = L.a[1] + L.uz * s + L.ux * l; return o; };
/** koordinat landasan dari titik dunia */
export const keLandas = (L, x, z, o = [0, 0]) => { const dx = x - L.a[0], dz = z - L.a[1]; o[0] = dx * L.ux + dz * L.uz; o[1] = -dx * L.uz + dz * L.ux; return o; };
/** landasan helikopter: lingkaran beton berjari-jari 11 m */
export const PAD = [['Monas', 492, -1930], ['Monas timur', 560, -1905], ['Gelora Bung Karno', -1898, 2228], ['Ancol', 1450, -7733], ['Halim', ...dariLandas(LANDAS[0], 2035, 245)], ['Blok M', -2648, 5040], ['PIK', -9500, -12300]].map(([n, x, z]) => ({ n, x, z, isi: null }));
/** benar bila titik harus kosong dari pohon dan rumah */
export const bersihLandas = (x, z, m = 0) => PAD.some((p) => Math.hypot(x - p.x, z - p.z) < 16 + m) || LANDAS.some((L) => { const [s, l] = keLandas(L, x, z); if (s < -260 || s > L.p + 260) return false; const a = Math.abs(l); if (a < L.w + 26 + m || L.buang.some((b) => Math.hypot(s - b[0], l - b[1]) < b[2])) return true; return L.taxi && (Math.abs(l - L.taxi) < 24 && s > 60 && s < 2300 || L.temu.some(([q, t]) => Math.abs(s - q) < 22 && (t > 0 ? l > 0 && l < (t > 1 ? 320 : 92) : l < 0 && l > -320)) || l < -170 && l > -345 && s > 760 && s < 1520 || l > 170 && l < 320 && s > 1610 && s < 2470); });
/** landasan helikopter yang menyentuh sebuah petak, dalam koordinat petak */
export const padLandas = (tx, tz, ts) => PAD.map((p) => [p.x - tx * ts, p.z - tz * ts]).filter(([x, z]) => x > -20 && z > -20 && x < ts + 20 && z < ts + 20);
/** lajur tempat sungai masuk gorong-gorong di bawah landasan, untuk satu petak: [[A, B, setengah lebar]] dalam koordinat petak */
export const lajurLandas = (tx, tz, ts) => { const o = []; for (const L of LANDAS) for (const [s0, s1, l, h] of [[-20, L.p + 20, 0, L.w + 9], ...(L.taxi ? [[80, 2260, L.taxi, 17]] : [])]) { const A = dariLandas(L, s0, l), B = dariLandas(L, s1, l), n = Math.ceil((s1 - s0) / 60); let ada = false; for (let i = 0; i <= n && !ada; i++) { const x = A[0] + (B[0] - A[0]) * i / n - tx * ts, z = A[1] + (B[1] - A[1]) * i / n - tz * ts; ada = x > -h && z > -h && x < ts + h && z < ts + h; } if (ada) o.push([[A[0] - tx * ts, A[1] - tz * ts], [B[0] - tx * ts, B[1] - tz * ts], h]); } return o; };
/** buang bagian bidang air { t, V titik, I segitiga } yang berada di dalam lajur; bidang yang tidak tersentuh dikembalikan apa adanya */
export function gorong(q, [a, b, h]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), D = q.V.map((p) => ((p[1] - a[1]) * dx - (p[0] - a[0]) * dz) / L), S = q.V.map((p) => ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L); let kena = false;
  for (let k = 0; k < q.I.length && !kena; k += 3) { const d = [0, 1, 2].map((e) => D[q.I[k + e]]), s = [0, 1, 2].map((e) => S[q.I[k + e]]); kena = Math.min(...d) < h && Math.max(...d) > -h && Math.min(...s) < L && Math.max(...s) > 0; } if (!kena) return q;
  const V = q.V.slice(), I = [], baru = new Map(), titik = (i, j, y) => { const k = Math.min(i, j) + '_' + Math.max(i, j) + (y > 0 ? 'a' : 'b'); let n = baru.get(k); if (n === undefined) { const t = (y - D[i]) / (D[j] - D[i]); n = V.length; V.push([V[i][0] + (V[j][0] - V[i][0]) * t, V[i][1] + (V[j][1] - V[i][1]) * t]); D.push(y); baru.set(k, n); } return n; };
  for (let k = 0; k < q.I.length; k += 3) for (const y of [h, -h]) { const g = Math.sign(y), P = []; for (let e = 0; e < 3; e++) { const i = q.I[k + e], j = q.I[k + (e + 1) % 3], di = D[i] * g >= h, dj = D[j] * g >= h; if (di) P.push(i); if (di !== dj) P.push(titik(i, j, y)); } for (let e = 2; e < P.length; e++) I.push(P[0], P[e - 1], P[e]); }
  return { ...q, V, I };
}
const V = (a) => a.map((v) => (+v).toFixed(5)).join(',');
/** cat dan aspal landasan di atas pelat beton (jenis area 9); c = warna beton, px = lebar satu titik layar (m); kembalikan warna, ks = 1 di aspal */
export const CAT_LANDAS = /* glsl */`
  float gB(float x,float h,float px){return 1.-smoothstep(h-px*.5,h+px*.5+.001,abs(x));}
  // angka tujuh ruas pada kotak 0..1; b = ruas yang menyala
  float gAngka(vec2 p,int b,float px){float k=0.,h=.105;vec2 q=p-.5;
    if((b&1)>0)k=max(k,gB(q.y-.44,.06,px*.11)*gB(q.x,.5,px*.3));if((b&8)>0)k=max(k,gB(q.y+.44,.06,px*.11)*gB(q.x,.5,px*.3));if((b&64)>0)k=max(k,gB(q.y,.06,px*.11)*gB(q.x,.5,px*.3));
    if((b&2)>0)k=max(k,gB(q.x-.40,h,px*.3)*gB(q.y-.25,.25,px*.11));if((b&4)>0)k=max(k,gB(q.x-.40,h,px*.3)*gB(q.y+.25,.25,px*.11));if((b&32)>0)k=max(k,gB(q.x+.40,h,px*.3)*gB(q.y-.25,.25,px*.11));if((b&16)>0)k=max(k,gB(q.x+.40,h,px*.3)*gB(q.y+.25,.25,px*.11));return k;}
  // cat landasan helikopter: lingkar putih, huruf H, garis tepi kuning
  float gPad(vec2 q,float px){float r=length(q),k=gB(r-7.4,.22,px),h=max(gB(abs(q.x)-1.45,.32,px)*gB(q.y,2.35,px),gB(q.x,1.45,px)*gB(q.y,.32,px));return max(k,h);}
  vec3 catLandas(vec3 c,vec2 w,float px,float n,float n2,out float ks){ks=0.;
    {vec2 q=vec2(1e5);${PAD.map((p) => `{vec2 e=w-vec2(${V([p.x, p.z])});if(dot(e,e)<dot(q,q))q=e;}`).join('')}float r=length(q);if(r<11.6){float sb=1.-smoothstep(0.,.03+px,min(abs(abs(q.x)-3.7),abs(abs(q.y)-3.7)));c*=(1.-.30*sb*(1.-smoothstep(.05,.3,px)))*(.92+.16*n2);float p=gPad(q,px)*(.68+.32*smoothstep(.30,.55,n+n2*.4));c=mix(c,vec3(.66),p);c=mix(c,vec3(.58,.40,.04),gB(r-10.3,.13,px)*.85);return c;}}
    vec2 o=vec2(${V(LANDAS[0].a)}),u=vec2(${V([LANDAS[0].ux, LANDAS[0].uz])});float P=${V([LANDAS[0].p])},W=${V([LANDAS[0].w])};bool besar=true;
    if(w.y<-40000.){o=vec2(${V(LANDAS[1].a)});u=vec2(${V([LANDAS[1].ux, LANDAS[1].uz])});P=${V([LANDAS[1].p])};W=${V([LANDAS[1].w])};besar=false;}
    vec2 d=w-o;float s=dot(d,u),l=dot(d,vec2(-u.y,u.x)),a=abs(l),e=min(s,P-s),nr=1.-smoothstep(.03,.25,px);
    if(s>-2.&&s<P+2.&&a<W+3.){ks=gB(a,W,px)*gB(s-P*.5,P*.5,px);float n3=texture2D(uNoise,w*1.7).b,n4=texture2D(uNoise,vec2(s*.0035,l*.09)).r;
      vec3 asp=mix(vec3(.060,.061,.064),vec3(.088,.087,.084),n*.6+n4*.5)*(.72+.34*n2+.30*n3*nr);
      float kr=exp(-pow((a-(besar?3.4:1.6))/(besar?2.7:1.2),2.))*smoothstep(70.,300.,e)*smoothstep(1150.,480.,e)*(besar?1.:.35);asp*=1.-.62*kr*(.55+.6*n4);
      float sb=1.-smoothstep(.0,.04+px,abs(abs(fract(l/7.5)-.5)*7.5-3.75));asp*=1.-.25*sb*nr;
      float p=gB(a-W+1.1,.45,px);p=max(p,gB(a,besar?.45:.25,px)*step(besar?86.:60.,e)*gB(fract((e-86.)/50.)*50.-15.,15.,px));
      if(besar){p=max(p,gB(e-21.,15.,px)*gB(abs(fract((a-1.2)/3.55)-.5)*3.55,.9,px)*step(1.2,a)*step(a,19.));
        float x=(s<P*.5?1.:-1.)*l;vec2 g=vec2((x+4.7)/3.6,(e-46.)/14.);bool k0=s<P*.5;if(g.y>0.&&g.y<1.){if(g.x>0.&&g.x<1.)p=max(p,gAngka(g,k0?63:91,px));vec2 h=vec2((x-1.1)/3.6,g.y);if(h.x>0.&&h.x<1.)p=max(p,gAngka(h,k0?125:102,px));}
        p=max(p,gB(e-332.,24.,px)*gB(a-11.,3.6,px));float t1=gB(e-162.,11.,px),t2=gB(e-482.,11.,px),t3=gB(e-632.,11.,px);p=max(p,(t1*(gB(a-9.,.9,px)+gB(a-12.,.9,px)+gB(a-15.,.9,px))+t2*(gB(a-9.,.9,px)+gB(a-12.,.9,px))+t3*gB(a-9.,.9,px)));}
      else p=max(p,gB(e-14.,9.,px)*gB(abs(fract((a-.8)/2.6)-.5)*2.6,.6,px)*step(.8,a)*step(a,14.));
      p*=.62+.38*smoothstep(.30,.52,n3*.5+n2*.6);p*=1.-.55*kr;asp=mix(asp,vec3(.62,.62,.60),clamp(p,0.,1.));c=mix(c,asp,ks);}
    else if(besar&&s>60.&&s<2560.){float y=gB(l-${LANDAS[0].taxi}.,.16,px)*step(110.,s)*step(s,2230.);
      ${LANDAS[0].temu.map(([q, t]) => `y=max(y,gB(s-${q}.,.16,px)*${t > 0 ? `step(${LANDAS[0].w},l)*step(l,${t > 1 ? 205 : 92}.)` : `step(l,-${LANDAS[0].w})*step(-196.,l)`});y=max(y,gB(s-${q}.,9.,px)*(gB(${t > 0 ? 'l-48.' : 'l+48.'},.16,px)+gB(${t > 0 ? 'l-49.' : 'l+49.'},.16,px)));`).join('')}
      y=max(y,gB(l+196.,.16,px)*step(800.,s)*step(s,1480.));if(l<-196.&&l>-296.&&s>850.&&s<1440.)y=max(y,gB(fract((s-850.)/62.)*62.-31.,.16,px));y=max(y,gB(l-205.,.16,px)*step(1640.,s)*step(s,2085.));if(l>205.&&l<285.&&s>1650.&&s<2090.)y=max(y,gB(fract((s-1650.)/40.)*40.-20.,.13,px));
      c=mix(c,vec3(.60,.42,.05),y*(.55+.45*n2)*(px<.6?1.:.6));}
    return c;}
`;
