// Bentuk dan cat kereta Jakarta: KRL baja nirkarat, MRT, LRT Jabodebek, dan LRT Jakarta. Rancangan sendiri menurut ciri umumnya, tanpa logo dan tanpa nama perusahaan.
// Satuan meter; z ke depan, y ke atas dari kepala rel, titik nol di tengah gerbong. Digambar lewat armada.js, jadi warnanya di fungsi sepur() di bawah.
import { Rangka, CAT, PTH, LOG, HTM, KCA, SRT, MRH, ABU, GLP } from './armada.js';

/** nomor jenis untuk shader: genap = berkabin masinis, ganjil = gerbong tengah */
export const TY = { krl: 30, mrt: 32, lrt: 34, lrtj: 36 };
/** ukuran: p setengah panjang badan, w setengah lebar, y0 bawah badan, yt atap, bg jarak pusat ke bogi, hd panjang hidung */
export const BADAN = {
  krl: { p: 9.78, w: 1.475, y0: .98, yt: 3.66, bg: 6.9, hd: .34, pj: 20 },
  mrt: { p: 9.78, w: 1.475, y0: 1.00, yt: 3.72, bg: 6.9, hd: 1.15, pj: 20 },
  lrt: { p: 8.28, w: 1.325, y0: .98, yt: 3.56, bg: 5.6, hd: 1.35, pj: 17 },
  lrtj: { p: 8.68, w: 1.325, y0: .98, yt: 3.60, bg: 5.9, hd: 1.60, pj: 17.8 },
};

function gerbong(j, r, { kabin = 0, panto = 0 } = {}) {
  const B = BADAN[j], J = new Rangka(TY[j] + (kabin ? 0 : 1), r), h = B.yt - B.y0, w = B.w;
  // penampang: dinding hampir tegak, bahu atap membulat
  const T = r ? [[.0, B.y0], [w - .05, B.y0], [w, B.y0 + .25], [w, B.yt - .55], [w - .32, B.yt - .10], [0, B.yt]] : [[0, B.y0], [w - .10, B.y0], [w - .02, B.y0 + .07], [w, B.y0 + .22], [w, B.y0 + h * .45], [w, B.yt - .78], [w - .035, B.yt - .56], [w - .14, B.yt - .34], [w - .34, B.yt - .165], [w - .66, B.yt - .06], [w - 1.02, B.yt - .012], [0, B.yt]];
  const lingkar = [...T, ...T.slice(1, -1).reverse().map(([x, y]) => [-x, y])], iris = (z, k, m) => lingkar.map(([x, y]) => { const u = (y - B.y0) / h; return [x * k(u), y, m ? m(u, x) : z]; });
  const belakang = kabin ? -B.p : -B.p, R = []; if (kabin) { // hidung: kaca miring ke belakang, dagu tegak
    const mir = { krl: .10, mrt: .95, lrt: 1.05, lrtj: 1.35 }[j], bul = { krl: .10, mrt: .42, lrt: .40, lrtj: .62 }[j], D = r ? [0, 1] : [0, .25, .5, .72, .88, 1]; for (const d of [...D].reverse()) { const e = Math.sqrt(Math.max(0, 1 - d * d)), c = d; R.push(iris(0, () => 1 - (1 - e) * (j === 'krl' ? .07 : .16), (u, x) => B.p - B.hd + c * B.hd - Math.max(0, u - .34) ** 1.25 * mir * (.3 + .7 * c) - (x / w) ** 2 * bul * c)); }
  } else R.push(iris(B.p, () => 1));
  R.push(iris(kabin ? B.p - B.hd - 1.4 : B.p - .2, () => 1), iris(0, () => 1), iris(belakang, () => 1)); J.kulit((i) => i === -2 ? HTM : PTH, 1, R, { tutup: 3 });
  // sambungan antargerbong
  const sm = (z0, z1) => { J.kotak(HTM, -.62, .62, B.y0 + .12, B.yt - .42, z0, z1); if (!r) for (let i = 0; i < 3; i++) J.kotak(ABU, -.67, .67, B.y0 + .08, B.yt - .38, z0 + (z1 - z0) * (i + .3) / 3, z0 + (z1 - z0) * (i + .5) / 3); }; sm(-B.pj / 2 - .02, -B.p); if (!kabin) sm(B.p, B.pj / 2 + .02);
  // bogi: rangka, dua gandar, per udara
  for (const s of [1, -1]) { const z = s * B.bg; if (r) { J.kotak(HTM, -1.1, 1.1, .12, .92, z - 1.5, z + 1.5); continue; }
    for (const q of [1.05, -1.05]) { for (const x of [.60, -.60]) { J.batang(LOG, [x - .065, .43, z + q], [x + .065, .43, z + q], .43, .43, 20); J.batang(HTM, [x + Math.sign(x) * .066, .43, z + q], [x + Math.sign(x) * .16, .43, z + q], .16, .14, 10); } J.batang(HTM, [-.55, .43, z + q], [.55, .43, z + q], .085, .085, 8); }
    for (const x of [.98, -.98]) { J.kotak(ABU, x - .09, x + .09, .46, .68, z - 1.42, z + 1.42); J.kotak(ABU, x - .13, x + .13, .28, .52, z - 1.24, z - .86); J.kotak(ABU, x - .13, x + .13, .28, .52, z + .86, z + 1.24); J.batang(HTM, [x, .68, z], [x, B.y0, z], .24, .21, 12); } J.kotak(ABU, -.95, .95, .44, .66, z - .20, z + .20); }
  // peralatan di bawah lantai
  if (r) J.kotak(HTM, -1.15, 1.15, .32, B.y0 + .02, -B.bg + 1.8, B.bg - 1.8); else { let z = -B.bg + 1.9; for (const [l, t, x] of [[1.5, .34, 1.16], [.8, .46, 1.05], [1.9, .30, 1.18], [1.1, .42, 1.10], [1.4, .36, 1.16]]) { if (z + l > B.bg - 1.8) break; J.kotak(HTM, -x, x, t, B.y0 + .01, z, z + l); J.kotak(ABU, x, x + .012, t + .09, B.y0 - .10, z + .12, z + l - .12); J.kotak(ABU, -x - .012, -x, t + .09, B.y0 - .10, z + .12, z + l - .12); z += l + .30; } }
  // atap: pendingin udara, dan pantograf lengan tunggal
  const at = B.yt - .03, ac = j === 'krl' ? panto ? [[-1.4, 1.9]] : [[0, 2.1]] : panto ? [[-1.0, 1.6], [-5.6, 1.3]] : [[4.7, 1.5], [-4.7, 1.5]]; for (const [z, l] of ac) { J.badan(ABU, 2, [[z + l, at + .16, .74, .15, 5], [z + l - .12, at + .20, .80, .20, 6], [z - l + .12, at + .20, .80, .20, 6], [z - l, at + .16, .74, .15, 5]], 20); if (!r) for (const q of [-.5, .5]) J.batang(HTM, [0, at + .39, z + q * l], [0, at + .415, z + q * l], .42, .42, 18); }
  if (panto) { const z = j === 'lrt' ? 0 : 4.9, y = at + .12, yk = { krl: 5.10, mrt: 5.10 }[j] || 4.6; for (const x of [.52, -.52]) for (const q of [.55, -.55]) J.batang(MRH, [x, at - .02, z + q], [x, y + .06, z + q], .07, .05, 7); J.kotak(ABU, -.6, .6, y + .04, y + .10, z - .62, z + .62); const L = [0, y + (yk - y) * .46, z - 1.02], U = [0, yk - .10, z + .18]; J.batang(ABU, [0, y + .1, z + .45], L, .055, .045, 8); for (const x of [.30, -.30]) J.batang(ABU, [x * .4, L[1], L[2]], [x, U[1], U[2]], .024, .020, 6); J.batang(HTM, [.14, y + .1, z + .1], [.05, L[1] - .08, L[2] + .1], .018, .018, 5); for (const q of [.17, -.17]) { J.batang(HTM, [-.62, yk, z + .18 + q], [.62, yk, z + .18 + q], .026, .026, 6); for (const s of [1, -1]) J.batang(HTM, [s * .62, yk, z + .18 + q], [s * .86, yk - .20, z + .18 + q], .020, .016, 5); } if (!r && j === 'krl') { J.kotak(ABU, -.5, .5, at, at + .20, 7.4, 8.6); J.batang(HTM, [.9, at - .10, z - 2.6], [.9, at - .10, 2.4], .03, .03, 5); } }
  // kabin masinis: lampu, sikat kaca, perangkai, penyapu rintangan
  if (kabin) { const z = B.p + .012, yl = { krl: 1.42, mrt: 1.55, lrt: 1.42, lrtj: 1.38 }[j], xl = { krl: .98, mrt: 1.00, lrt: .92, lrtj: .92 }[j], ml = { krl: .03, mrt: .30, lrt: .28, lrtj: .42 }[j]; for (const s of [1, -1]) { J.kotak(SRT, s * xl - .15, s * xl + .15, yl - .055, yl + .055, z - ml - .10, z - ml + .02); J.kotak(MRH, s * xl - .13, s * xl + .13, yl - .16, yl - .085, z - ml - .10, z - ml + .012); }
    if (j === 'krl') { J.kotak(SRT, -.34, -.20, 3.30, 3.40, z - .24, z - .10); J.kotak(SRT, .20, .34, 3.30, 3.40, z - .24, z - .10); } J.kotak(HTM, -.16, .16, .62, .90, z - .5, z + .16); J.kotak(HTM, -1.12, 1.12, .20, .60, z - .52, z - .40); if (!r) { J.batang(HTM, [-.35, 2.02, z - .02], [-.72, 2.62, z - .14], .012, .010, 4); J.batang(HTM, [.35, 2.02, z - .02], [.72, 2.62, z - .14], .012, .010, 4); } }
  return J.geo();
}
/** daftar bentuk: nama -> perakit(ringan) */
export const KERETA = Object.fromEntries(Object.keys(TY).flatMap((j) => [[j + 'A', (r) => gerbong(j, r, { kabin: 1 })], [j + 'B', (r) => gerbong(j, r)], [j + 'C', (r) => gerbong(j, r, { panto: j !== 'lrtj' && j !== 'lrt' })]]));

/** cat kereta. ty genap berkabin. cat = warna lin; L letak di gerbong; kaca lewat gKc, jendela menyala lewat gNy, baja mengilap lewat gLg */
export const CAT_KERETA = /* glsl */`
  void jendela(inout vec3 b,vec2 q,vec2 h,float r,float px,float ny){float d=sk(q,h,r),m=isi(d,px);b=mix(b,vec3(.022),isi(d-.035,px));gKc=max(gKc,m);
    // penumpang: kepala dan bahu yang membelakangi lampu, serta batang pegangan. Kereta yang anjlok kosong
    float zz=vL.z+sign(vL.x)*7.3,c=floor(zz/.52),a=h11(c*1.37+vG.z*91.+sign(vL.x)*5.),f=(fract(zz/.52)-.5)*.52+(a-.5)*.16,yo=2.16+a*.34,o=step(.36,a)*step(vG.y,.001)*max(isi(length(vec2(f,(vL.y-yo)*.86))-.095,px),isi(max(abs(f)-.17,vL.y-yo+.10),px));float pg=isi(abs(fract(zz/1.7)-.5)*1.7-.016,px)*.5;gNy=max(gNy,m*ny*(1.-.80*o)*(1.-pg)*(.72+.28*smoothstep(2.05,2.75,vL.y)));}
  vec3 sepur(int k,int ty,vec3 L,vec3 cat,float px,vec3 b,float n){
    if(ty==38){if(k==1&&L.z>.15)b=mix(vec3(.72),cat,step(.5,fract(L.z/1.1)));else if(k==1)b=mix(vec3(.72),vec3(.03),step(.5,fract(L.y/.6)));return b;}
    int j=(ty-30)/2;bool kb=ty==30||ty==32||ty==34||ty==36;float ax=abs(L.x),y=L.y,z=L.z;if(k!=1)return b*(k==9?.85+.3*n:1.);
    float P=j<2?9.78:j==2?8.28:8.68,W=j<2?1.475:1.325,hd=j==0?.34:j==1?1.15:j==2?1.35:1.6,yt=j==0?3.66:j==1?3.72:3.58,z0=P-hd-(j==0?.1:.55);
    vec3 baja=vec3(.50,.515,.53)*(.93+.10*n),putih=vec3(.74,.75,.755);float lg=0.;
    if(y>yt-.30){b=vec3(.40,.41,.42)*(.8+.3*n);b*=1.-.25*grs(abs(fract(z/1.2)-.5)*1.2,.010,px);if(j==3)b=putih*.92;return b;}
    // sisi badan
    if(j==0){b=baja;lg=1.;b*=1.-.16*grs(abs(fract((y-.98)/.115)-.5)*.115,.012,px)*step(y,1.62);float g=isi(abs(y-1.80)-.13,px);b=mix(b,vec3(.62,.022,.022),g);b=mix(b,vec3(.80,.46,.02),isi(abs(y-1.645)-.026,px));b=mix(b,vec3(.62,.022,.022),isi(abs(y-3.12)-.055,px));lg*=1.-max(g,isi(abs(y-3.12)-.055,px));}
    else if(j==1){b=baja;lg=1.;float g=isi(abs(y-2.42)-.52,px);b=mix(b,vec3(.018,.028,.060),g);float g2=isi(abs(y-1.72)-.075,px),g3=isi(abs(y-1.585)-.028,px);b=mix(b,vec3(.012,.085,.36),g2);b=mix(b,vec3(.10,.52,.50),g3);lg*=1.-max(g,max(g2,g3));}
    else if(j==2){b=putih;float s=1.30+.34*smoothstep(P*.1,P,abs(z))*(kb?1.:0.);b=mix(b,vec3(.58,.018,.024),1.-smoothstep(s-px,s+px,y));b=mix(b,vec3(.20,.21,.225),isi(abs(y-s-.075)-.022,px));b=mix(b,vec3(.035,.038,.045),isi(abs(y-2.42)-.50,px));b=mix(b,vec3(.58,.018,.024),isi(abs(y-3.13)-.055,px));}
    else{b=putih;float s=1.36+.22*sin(z*.36);b=mix(b,vec3(.70,.10,.012),1.-smoothstep(s-px,s+px,y));b=mix(b,vec3(.46,.02,.02),1.-smoothstep(s-.24-px,s-.24+px,y));b=mix(b,vec3(.035,.038,.045),isi(abs(y-2.44)-.50,px));}
    float nyl=.62+.35*h11(floor((z+30.)/2.45)+vG.z*53.);
    if(ax>W-.16&&z<(kb?z0-1.55:P)){
      float jr=j<2?4.9:j==2?5.25:5.6,o=j<2?2.45:0.,q=(fract((z+o)/jr+.5)-.5)*jr,ad=step(abs(z),P-1.0);bool ujung=j<2&&abs(z)>8.4;
      // pintu geser dua daun dengan kaca tinggi
      float pt=isi(sk(vec2(q,y-2.02),vec2(.68,.97),.05),px)*ad;if(!ujung){vec3 dp=j<2?baja*1.05:j==2?putih*.96:putih;if(pt>0.){b=mix(b,dp*(1.-.10*step(y,1.12)),pt);if(j==0)b=mix(b,vec3(.62,.022,.022),pt*isi(abs(y-1.80)-.13,px));if(j==1)b=mix(b,vec3(.012,.085,.36),pt*isi(abs(y-1.72)-.075,px));if(j>1)b=mix(b,j==2?vec3(.58,.018,.024):vec3(.70,.10,.012),pt*step(y,1.30));lg=mix(lg,j<2?1.:0.,pt);}
        jendela(b,vec2(abs(q)-.34,y-2.42),vec2(.215,.40),.06,px,nyl*ad);if(ad<.5){}b*=1.-.75*grs(q,.010,px)*pt;b*=1.-.6*grs(sk(vec2(q,y-2.02),vec2(.68,.97),.05),.012,px)*ad;}
      // jendela lebar di antara pintu
      float qj=(fract((z+o)/jr)-.5)*jr,lb=jr*.5-1.02;if(j<2&&abs(z)>8.05){if(abs(z)<9.4)jendela(b,vec2(abs(z)-8.72,y-2.44),vec2(.40,.40),.05,px,nyl);}else if(abs(z)<P-.75){if(j==0){for(int i=-1;i<2;i+=2)jendela(b,vec2(qj-float(i)*lb*.5,y-2.44),vec2(lb*.5-.05,.40),.05,px,nyl);}else jendela(b,vec2(qj,y-2.44),vec2(lb-.03,.42),.08,px,nyl);}
      // lampu samping dan papan tujuan
      if(abs(z)<P-1.2){float t=isi(sk(vec2(qj,y-3.12),vec2(.42,.085),.02),px)*step(abs(z),2.6);b=mix(b,vec3(.01),t);gNy=max(gNy,t*step(.5,h21(floor(vec2(z*26.,y*36.))))*.8);}
      b*=1.-.35*grs(abs(fract(z/P*2.+.25)-.5)*P*.5,.004,px);}
    // muka kabin
    if(kb&&z>z0-1.55){float u=smoothstep(z0-.35,z0+.15,z+max(0.,ax-W*.86)*2.);vec3 m=b;
      if(ax>W-.16&&z<z0-.25){jendela(b,vec2(z-z0+.95,y-2.46),vec2(.34,.36),.06,px,.10);b*=1.-.6*grs(sk(vec2(z-z0+.95,y-2.02),vec2(.44,.96),.05),.010,px);}
      if(j==0){m=mix(vec3(.60,.022,.022),vec3(.020),smoothstep(1.86-px,1.86+px,y));m=mix(m,vec3(.80,.46,.02),isi(abs(y-1.80)-.030,px));m=mix(m,baja,1.-smoothstep(1.16-px,1.16+px,y));b=mix(b,m,u);lg*=1.-u;if(u>.5){jendela(b,vec2(ax-.80,y-2.52),vec2(.50,.44),.05,px,.10);jendela(b,vec2(L.x,y-2.52),vec2(.20,.44),.04,px,.08);float t=isi(sk(vec2(L.x,y-3.20),vec2(.62,.10),.02),px);b=mix(b,vec3(.008),t);gNy=max(gNy,t*step(.42,h21(floor(vec2(L.x*30.,y*34.))))*step(ax,.52)*1.2);}}
      else if(j==1){m=mix(vec3(.60,.615,.63),vec3(.012,.085,.36),smoothstep(1.20,1.20+px+.02,y-.22*ax));m=mix(m,vec3(.016,.020,.030),smoothstep(1.86-px,1.86+px,y+.16*ax));m=mix(m,vec3(.10,.52,.50),isi(abs(y+.16*ax-1.82)-.022,px));b=mix(b,m,u);lg*=1.-u;if(u>.5){jendela(b,vec2(ax-.60,y-2.60),vec2(.56,.50),.16,px,.10);float t=isi(sk(vec2(L.x,y-3.24),vec2(.50,.075),.02),px);gNy=max(gNy,t*step(.42,h21(floor(vec2(L.x*30.,y*40.))))*step(ax,.42)*1.2);}}
      else if(j==2){m=mix(vec3(.58,.018,.024),vec3(.018),smoothstep(1.78-px,1.78+px,y+.30*ax*ax));m=mix(m,putih,isi(abs(y+.30*ax*ax-1.72)-.030,px));b=mix(b,m,u);if(u>.5)jendela(b,vec2(L.x,y-2.52),vec2(1.02-.22*(y-2.),.56),.22,px,.10);}
      else{m=mix(putih,vec3(.018),smoothstep(1.70-px,1.70+px,y+.36*ax*ax));m=mix(m,vec3(.70,.10,.012),1.-smoothstep(1.24-px,1.24+px,y));b=mix(b,m,u);if(u>.5)jendela(b,vec2(L.x,y-2.50),vec2(1.02-.24*(y-2.),.62),.26,px,.10);}}
    b*=mix(1.,.72+.28*smoothstep(.95,1.5,y),.6);b*=.94+.10*texture2D(uNoise,vec2(z*.05,y*.6)).g;gLg=max(gLg,lg*(1.-gKc)*.999);return b;}`;
