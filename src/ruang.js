// Isi gedung: warga bisa masuk ke hampir semua bangunan, berjalan di dalamnya, naik lift sampai atap, duduk, lalu keluar lagi.
// Ruangannya adegan tersendiri setinggi 3 km di atas pintunya, jadi kota tidak digambar selama di dalam dan pemain lain di gedung yang sama tetap bertemu.
import * as THREE from 'three';
import { U, std, damp, clamp, angd } from './shared.js';
import { rasa } from './hidup.js';
import { Figuran, acak } from './figuran.js';
import { isiGedung, sebutan, susun, UCAP } from './denah.js';
const V3 = THREE.Vector3, PI = Math.PI, hyp = Math.hypot, NK = 128;
export const TINGGI = 3000;

const FP = /* glsl */`varying vec3 vR,vNr;varying vec4 vC;varying float vQ;varying vec2 vTr;uniform vec3 uDm,uKm,uSg;uniform vec4 uAr;uniform float uLp,uTg;uniform sampler2D tOk;float gR=.7,gM=0.;vec3 gE=vec3(0.);
float hr(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float drR(vec2 p){return texture2D(uNoise,p).r;}
/* kota di balik jendela: langit, dua lapis siluet gedung, dan jalan di bawah; dihitung dari arah pandang supaya terasa jauh */
vec3 luarR(vec3 d){float nt=uNight;vec3 L=mix(uHor,uZen,smoothstep(0.,.7,d.y))*1.05;L=mix(L,uFogSun,.35*pow(max(dot(normalize(vec3(d.x,max(d.y,0.),d.z)),uSunDir),0.),5.));float az=atan(d.x,d.z),tn=-uTg*.0011;
  for(int k=0;k<2;k++){float s=k==0?46.:22.,a=az*s/6.2832*6.,c=floor(a),h=hr(vec2(c,float(k)*17.+3.)),y=tn+(k==0?.10:.03)+h*h*(k==0?.34:.52)-uTg*(k==0?.0004:.0009);if(d.y<y){vec3 g=mix(vec3(.30,.31,.33),vec3(.46,.42,.37),hr(vec2(c,9.)))*(uSunCol*.055+uZen*.55);g=mix(g,L,k==0?.62:.30);vec2 w=vec2(fract(a)*7.,d.y*(k==0?150.:95.));float j=step(.28,fract(w.x))*step(.35,fract(w.y));float n=step(.72,hr(floor(w)+c*3.1));g=mix(g*(1.-.28*j),g*.35+vec3(1.,.74,.42)*j*n*(k==0?.38:.62),nt);L=g;}}
  float b=tn-.05-uTg*.0022;if(d.y<b){vec3 g=mix(vec3(.12,.13,.13),vec3(.09,.15,.07),step(.5,drR(vec2(az*3.,d.y*6.))))*(uSunCol*.05+uZen*.5+.02);g+=vec3(1.,.62,.28)*nt*step(.86,hr(floor(vec2(az*60.,d.y*40.))))*.7;L=mix(L,g,smoothstep(0.,.03,b-d.y));}
  return min(L,vec3(1.6));}
vec3 motif(int k,vec3 p,vec3 n,vec3 c,float e){vec2 u=abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy;float f=1.-smoothstep(4.,22.,vViewPosition.z);
  if(k==0){gR=.55;return c;}
  if(k==1){vec2 q=u/.6,i=floor(q),g=abs(fract(q)-.5);float l=smoothstep(.485,.5,max(g.x,g.y));gR=mix(.20,.8,l*f);return c*mix(.93+.12*hr(i),.55,l*f*.8)*(.94+.12*drR(u*.35));}
  if(k==2){vec2 q=vec2(u.x/.13,u.y/1.25);if(abs(n.y)<.5)q=vec2(u.y/.13,u.x/1.25);q.y+=hr(vec2(floor(q.x),4.))*7.;vec2 i=floor(q);float g=drR(vec2(q.x*.31+i.y*.13,q.y*.045))*.6+drR(vec2(q.x*1.1,q.y*.11))*.4,l=max(smoothstep(.47,.5,abs(fract(q.x)-.5)),smoothstep(.492,.5,abs(fract(q.y)-.5)));gR=.40+.2*g;return c*(.70+.32*hr(i)+.42*(g-.35))*(1.-.45*l*f);}
  if(k==3){gR=1.;return c*(.72+.5*drR(u*2.6)+.12*hr(floor(u*70.)));}
  if(k==4){float a=drR(u*.10),b=drR(u*.23+a*.3),v=1.-smoothstep(0.,.055,abs(b-.5)),v2=1.-smoothstep(0.,.02,abs(drR(u*.55+b*.2)-.46));vec2 g=abs(fract(u/1.2)-.5);float l=smoothstep(.494,.5,max(g.x,g.y))*f;gR=.13+.3*l;return c*(.93+.12*a)*(1.-.11*v-.07*v2)*(1.-.22*l);}
  if(k==5){vec2 q=u/vec2(.23,.078);q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q),g=abs(fract(q)-.5);float l=max(smoothstep(.44,.48,g.x),smoothstep(.36,.44,g.y));gR=.9;return mix(c*(.65+.6*hr(i))*(.85+.3*drR(u*2.)),vec3(.42,.38,.33),l*mix(.5,1.,f));}
  if(k==6){vec2 g=abs(fract(u/.6)-.5);float l=smoothstep(.475,.492,max(g.x,g.y));gR=.95;return c*(1.-.22*l*f)*(.97+.05*step(.72,hr(floor(u*34.)))*f);}
  if(k==7){gR=.42;if(abs(n.y)>.5)return c*.35;float b=floor(u.y/.012);vec2 q=vec2(u.x/(.10+.05*hr(vec2(floor(p.y*2.6),floor((p.x+p.z)*.4)))),p.y*1.7);vec2 i=vec2(floor(q.x),floor(p.y*2.63));float h=hr(i),g=smoothstep(.44,.5,abs(fract(q.x)-.5));float h2=hr(i+7.);vec3 o=h<.20?vec3(.66,.63,.57):h<.36?vec3(.52,.06,.05):h<.50?vec3(.60,.40,.07):h<.62?vec3(.06,.15,.36):h<.74?vec3(.08,.27,.13):h<.86?vec3(.56,.24,.06):vec3(.20,.13,.10);o*=.62+.6*h2;float y=fract(p.y*2.63);o=mix(o,h2<.5?vec3(.70,.68,.62):o*.35,step(.30+.2*h2,y)*step(y,.52+.2*h2)*step(abs(fract(q.x)-.5),.36)*.8);gE=o*e;return o*(1.-.75*g);}
  if(k==8){gR=.75;if(abs(n.y)>.5)return c*.3;float a=floor(u.x/.032),h=hr(vec2(a,floor(p.y*3.))),g=smoothstep(.36,.5,abs(fract(u.x/.032)-.5));vec3 o=h<.3?vec3(.30,.07,.05):h<.5?vec3(.06,.10,.20):h<.68?vec3(.07,.17,.10):h<.84?vec3(.34,.25,.13):vec3(.42,.38,.32);return mix(o*(.55+.75*hr(vec2(a,8.))),vec3(.55,.44,.2),step(.86,fract(p.y*9.+h))*.4)*(1.-.7*g);}
  if(k==9){gR=.25;vec2 q=u*vec2(1.5,2.6);float t=uTime*.25;vec3 o=c*(.45+.35*sin(q.x*2.+t)+.3*sin(q.y*3.-t*1.7+q.x));o+=vec3(.5)*step(.55,hr(floor(vec2(u.x*26.,u.y*46.-floor(t*2.)))))*step(.5,fract(u.y*46.))*.35;gE=max(o,0.)*e*1.1;return vec3(.02);}
  if(k==10){vec2 q=vec2(p.x/.68,p.z/1.22),i=floor(q),a=fract(q)-.5;float b=max(abs(a.x)-.40,abs(a.y)-.44),br=step(0.,b),g=1.-smoothstep(.012,.03,abs(b+.03)),ar=length(vec2(a.x*1.15,max(a.y-.08,0.)))-.27,q2=1.-smoothstep(.012,.028,abs(ar)*step(-.42,a.y)),mt=step(.62,drR(a*1.3+i*.31))*step(ar,-.03);gR=1.;vec3 gd=vec3(.42,.32,.12);return mix(mix(mix(c,c*1.7+.02,step(ar,0.)),gd,max(g,q2)*.7+mt*.20),c*.5,br)*(.75+.45*drR(p.xz*3.));}
  if(k==11){vec3 d=normalize(vR-uKm);gR=.08;gE=luarR(d)*mix(1.45,.95,uNight)*e;return vec3(.015);}
  if(k==12){gE=c*e*mix(1.,.10,step(uLp,.5))*1.25;gR=.6;return c*.6;}
  if(k==13){vec2 q=u/.2,g=abs(fract(q)-.5);float l=smoothstep(.46,.49,max(g.x,g.y));gR=.16+.6*l;return c*(.95+.07*hr(floor(q)))*(1.-.35*l*f);}
  if(k==14){gR=.94;return c*(.95+.09*drR(u*.6)+.03*drR(u*5.));}
  if(k==15){vec2 i=floor(vec2(p.x+p.z,p.x-p.z)*.45);float h=hr(i),a=drR(u*.22+h),b=drR(u*.5+a*.6+h*3.);vec3 A=.5+.5*cos(6.283*(h+vec3(0.,.10,.22))),B=.5+.5*cos(6.283*(h*2.3+.3+vec3(0.,.12,.26)));A=mix(A,vec3(dot(A,vec3(.33))),.45);B=mix(B,vec3(dot(B,vec3(.33))),.45);gR=.6;vec3 o=mix(A*.32+.03,B*.52+.05,smoothstep(.38,.62,b));o=mix(o,vec3(.85,.72,.42),smoothstep(.57,.60,a)*(1.-smoothstep(.62,.65,a)));if(e>.5){vec2 q=u*vec2(3.2,2.4);vec2 j=floor(q),t=fract(q);float m=9.,m2=9.;vec2 mi=j;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),w=j+g,r=g+vec2(hr(w),hr(w+19.))*.8+.1-t;float d=dot(r,r);if(d<m){m2=m;m=d;mi=w;}else if(d<m2)m2=d;}float t2=hr(mi+3.);o=t2<.25?vec3(.70,.10,.06):t2<.5?vec3(.08,.20,.62):t2<.72?vec3(.78,.52,.10):t2<.88?vec3(.10,.42,.20):vec3(.80,.74,.62);o*=smoothstep(.02,.07,sqrt(m2)-sqrt(m));}gE=o*e*(.18+1.1*(1.-uNight));return o;}
  if(k==16){gR=.34;gM=.35;return c*(.86+.24*drR(vec2(u.x*3.,u.y*.04)));}
  if(k==17){gR=.9;float s=step(.62,drR(vec2(u.x*1.6,floor(u.y*7.)*.37)))*step(.30,fract(u.y*7.))*step(fract(u.y*7.),.62)*step(.45,drR(vec2(u.x*9.,u.y*5.)));return mix(c*(.85+.4*drR(u*.7)),vec3(.62),s*.75);}
  if(k==18){gR=.5;return c*(.6+.6*step(.5,fract((p.x+p.z)*14.)));}
  if(k==19){gR=.6;return c*(.6+.9*drR(p.xz*1.7+p.y));}
  if(k==20){gR=.98;return c*(.82+.24*drR(u*3.1)+.10*hr(floor(u*130.)));}
  if(k==22){gR=.06;vec3 d=normalize(vR-uKm);gE=mix(vec3(.10,.12,.13),uSg*.16,.6)*pow(1.-abs(dot(d,n)),2.)+c*e*(.4+uSg);return c*.45;}
  if(k==23){gR=.85;vec2 g=abs(fract(u*1.5)-.5);return c*(.86+.2*drR(u*.8))*(1.-.25*step(.40,drR(vec2(u.x*.2,u.y*7.)))*0.)*(1.-.3*smoothstep(.40,.47,abs(fract(u.y*1.4+.5)-.5))*step(.5,abs(n.y)<.5?1.:0.));}
  if(k==24){gR=.55;vec2 g=abs(fract(u/3.)-.5);return c*(.80+.4*drR(u*.13)*drR(u*.9)*1.8)*(1.-.35*smoothstep(.492,.5,max(g.x,g.y)));}
  gR=.8;return c;}
`;
const FA = /* glsl */`{vec3 N=normalize(vNr),V=normalize(uKm-vR);if(dot(N,V)<0.&&vQ<.5)N=-N;vec3 a=vec3(uDm.x*.5-abs(vR.x),min(vR.y,uDm.y-vR.y),min(vR.z,uDm.z-vR.z));float ao=(abs(N.x)>.7?1.:mix(.62,1.,smoothstep(0.,.75,a.x)))*(abs(N.y)>.7?1.:mix(.70,1.,smoothstep(0.,.65,a.y)))*(abs(N.z)>.7?1.:mix(.62,1.,smoothstep(0.,.75,a.z)));
  vec4 ok=texture2D(tOk,vec2(vR.x/uDm.x+.5,vR.z/uDm.z));if(vR.y<.03&&N.y>.5)ao*=1.-.68*ok.r;else ao*=1.-.35*ok.r*smoothstep(.9,.0,vR.y);ao*=kontak(vWPos,inverseTransformDirection(normal,viewMatrix));
  vec3 lampu=vec3(1.,.93,.82)*mix(.035,1.,uLp),hari=uSg;vec3 L=lampu*vTr.x+hari*vTr.y;reflectedLight.directDiffuse=reflectedLight.directSpecular=reflectedLight.indirectSpecular=vec3(0.);reflectedLight.indirectDiffuse=diffuseColor.rgb*L*ao;
  float g=1.-roughnessFactor;if(g>.38){vec3 R=reflect(-V,N);float F=(.035+.60*metalnessFactor+.9*pow(1.-max(dot(N,V),0.),5.))*smoothstep(.38,.9,g);vec3 S=vec3(.20)*L;if(R.y>.02){vec3 h=vR+R*((uDm.y-vR.y)/R.y);vec2 q=vec2(h.x/uDm.x+.5,h.z/uDm.z);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)S+=lampu*texture2D(tOk,q).g*2.2;else{float s=q.x<0.?uAr.x:q.x>1.?uAr.y:q.y>1.?uAr.z:uAr.w;S+=hari*s*1.1+luarR(R)*s*.35;}}reflectedLight.indirectSpecular=S*F*mix(ao,1.,.4);}}`;

export class Ruang {
  constructor(G) {
    this.G = G; this.P = G.P; this.on = 0; this.k = { sumber: this, nama: '', teks: '', x: 0, y: 0, z: 0, nx: 0, ny: 0, nz: 0, pintu: 1 }; this.titik = { sumber: this, teks: '', nx: 0, ny: 0, nz: 0, dalam: 1 }; this.v = new V3(); this.o = new V3(); this.d = new V3(); this.cek = 0; G.ambil.sumber.push(this);
    this.u = { uDm: { value: new V3(8, 3, 8) }, uKm: { value: new V3() }, uSg: { value: new V3() }, uAr: { value: new THREE.Vector4() }, uLp: { value: 1 }, uTg: { value: 0 }, tOk: { value: null } };
  }

  // ---------- pintu ----------
  /** bangunan terdekat yang bisa dimasuki: { id, nama, s, H, R, x, z, nx, nz (arah keluar), mati() } */
  dekatPintu(p) {
    const C = this.P.city; let b = null, bd = 1.45; if (Math.abs(p.y - C.ground(p.x, p.z)) > 4.6) return null; /* pelataran dan undakan boleh, atap tidak */
    C.polysNear(p.x, p.z, 2, (q, X, Z, T) => {
      if (q.b > 2.6 || q.sem || q.stasiun || (q.H ?? q.h) < 2.4) return; const L = q.p; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const ax = L[j][0], az = L[j][1], ex = L[i][0] - ax, ez = L[i][1] - az, l2 = ex * ex + ez * ez; if (l2 < .8) continue; const t = clamp(((X - ax) * ex + (Z - az) * ez) / l2, 0, 1), px = ax + ex * t, pz = az + ez * t, d = hyp(X - px, Z - pz); if (d < bd) { bd = d; const l = Math.sqrt(l2); let nx = ez / l, nz = -ex / l; if (nx * (X - px) + nz * (Z - pz) < 0) { nx = -nx; nz = -nz; } b = { id: T ? `p${T.x}|${T.z}|${T.polys.indexOf(q)}` : 'm' + q.i, nama: (q.name || '').replace(/ bagian \d+$/, ''), s: q.s, H: q.H ?? q.h, R: q.R || 12, x: p.x - X + px, z: p.z - Z + pz, nx, nz, q, mati: () => !!q.dead }; } } });
    C.kotak(p.x, p.z, 1.45, (T, i, X, Z, w, d, H, co, si, st) => { if (H < 2.2) return; const ax = Math.abs(X) - w, az = Math.abs(Z) - d, e = hyp(Math.max(0, ax), Math.max(0, az)); if (e >= bd) return; bd = e; const sx = ax > az, lx = sx ? Math.sign(X) : 0, lz = sx ? 0 : Math.sign(Z), qx = sx ? Math.sign(X) * w : clamp(X, -w + .5, w - .5), qz = sx ? clamp(Z, -d + .5, d - .5) : Math.sign(Z) * d, dx = qx - X, dz = qz - Z; b = { id: `r${T.x}|${T.z}|${i}`, nama: '', s: st, H, R: hyp(w, d), rumah: 1, x: p.x + dx * co + dz * si, z: p.z - dx * si + dz * co, nx: lx * co + lz * si, nz: -lx * si + lz * co, mati: () => T.hd[i * 2] > 0 }; });
    if (b) b.d = bd; return b;
  }
  static benih(id) { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000003; return h / 1000003; }
  cari(P) {
    if (this.on || P.mode !== 'ground' || P.sakti || this.G.ang.on || this.G.luka.mati) return null; const b = this.dekatPintu(P.pos); if (!b || b.mati()) return null; if (this.bn?.id !== b.id) { this.bn = { id: b.id, isi: isiGedung({ ...b, benih: Ruang.benih(b.id) }) }; } const d = this.bn.isi; if (!d) return null; this.hangatkan();
    const k = this.k, n = b.nama && b.nama.length < 36 ? b.nama : sebutan(d); k.b = b; k.isi = d; k.teks = `Masuk ${n}`; k.x = b.x; k.z = b.z; k.y = P.pos.y; k.nx = b.x + b.nx * .1; k.nz = b.z + b.nz * .1; k.ny = P.pos.y + 1.75; return { k, jr: b.d + .85 };
  }
  naik(P, k) { P.stir = null; this.masuk(k.b, k.isi); }
  masuk(b, isi) {
    const P = this.P, G = this.G; P.vel.set(0, 0, 0); this.b = b; this.isi = isi; this.benih = Ruang.benih(b.id); this.asal = { x: b.x + b.nx * .95, y: P.pos.y, z: b.z + b.nz * .95, a: Math.atan2(b.nx, b.nz) }; this.arah = Math.atan2(-b.nx, -b.nz); this.on = 1; P.dalam = this; this.mode ??= 0; this.siap(); this.pindah(this.adegan); this.lantai(0, true); G.sj.ganti?.('kosong'); G.sfx.play('pintu'); G.ui.char(); G.ui.redup?.();
    G.ui.toast(b.nama || sebutan(isi).replace(/^./, (c) => c.toUpperCase()), isi.ibadah ? 'Jaga ketenangan, ya' : isi.lantai.length > 1 ? `${isi.lantai.length} lantai${isi.atap ? ' dan atap' : ''} bisa dijelajahi` : ''); G.once?.('ruang', 9999, () => setTimeout(() => this.on && G.ui.toast('Kamu di dalam', G.ui.touch ? 'Dekati pintu untuk keluar, kursi untuk duduk' : 'F di dekat pintu untuk keluar, E ganti kamera'), 3200));
  }
  /** pindahkan badan pemain ke adegan ini atau kembali ke kota */
  pindah(ke) { const { env } = this.G; ke.add(this.P.mechs.orang.root); env.scene = ke; }
  siap() {
    if (this.adegan) return; const A = this.adegan = new THREE.Scene(); this.kota = this.G.env.scene; this.gr = new THREE.Group(); A.add(this.gr); /* jumlah lampunya sama dengan di kota supaya shader badan pemain tidak disusun ulang */ const E = this.G.env, sn = this.sn = new THREE.DirectionalLight(0xffffff, 1); sn.castShadow = E.sun.castShadow; this.fl = new THREE.HemisphereLight(0xffffff, 0x8a7f70, 1); A.add(sn, sn.target, this.fl, ...E.lampuAdegan.map(() => new THREE.PointLight(0xffa050, 0, 260, 1.6))); A.environment = this.kota.environment; this.orang = new Figuran(this.G.env, A, 40);
    this.bahan = std({ side: 2, roughness: .7 }, { key: 'ruang', vp: 'attribute vec4 aC;attribute float aP;attribute vec2 aT;varying vec3 vR,vNr;varying vec4 vC;varying float vQ;varying vec2 vTr;', vt: 'vR=position;vNr=normal;vC=aC;vQ=aP;vTr=aT;', fp: FP, fc: 'diffuseColor.rgb=motif(int(vQ+.5),vR,normalize(vNr),vC.rgb,vC.w);', fr: 'roughnessFactor=gR;metalnessFactor=gM;', fe: 'totalEmissiveRadiance+=gE;', fa: FA }, this.u);
    this.bahanK = std({ side: 2, roughness: .06, transparent: true, depthWrite: false }, { key: 'ruangkaca', vp: 'attribute vec4 aC;attribute float aP;varying vec3 vR,vNr;varying vec4 vC;', vt: 'vR=position;vNr=normal;vC=aC;', fp: 'varying vec3 vR,vNr;varying vec4 vC;uniform vec3 uKm,uSg;uniform float uLp;', fc: 'float fr=pow(1.-abs(dot(normalize(vR-uKm),normalize(vNr))),3.);diffuseColor=vec4(vC.rgb*.5,.10+.45*fr);', fe: 'totalEmissiveRadiance+=vec3(.30,.33,.34)*(.10+.9*fr)*(uLp*.8+uSg);', fa: 'reflectedLight.directDiffuse*=.1;reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;' }, this.u);
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = 1024; this.tx = new THREE.CanvasTexture(this.cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 4; this.bahanP = std({ map: this.tx, transparent: true, roughness: .6, side: 2 }, { key: 'ruangpapan', vp: 'attribute float aE;varying float vE;', vt: 'vE=aE;', fp: 'varying float vE;', fe: 'totalEmissiveRadiance+=diffuseColor.rgb*(.42+vE);', fa: 'reflectedLight.directDiffuse*=.25;reflectedLight.directSpecular*=0.;reflectedLight.indirectSpecular*=0.;' });
  }
  /** siapkan adegan dan shadernya sejak pemain pertama kali berdiri di dekat tembok, jadi pintunya terbuka tanpa tersendat */
  hangatkan() { if (this.hg) return; this.hg = 1; this.siap(); const g = new THREE.BufferGeometry(), n = (k, u) => g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * u), u)); n('position', 3); n('normal', 3); n('uv', 2); n('aC', 4); n('aP', 1); n('aT', 2); n('aE', 1); this.contoh = [this.bahan, this.bahanK, this.bahanP].map((b) => { const m = new THREE.Mesh(g, b); m.visible = false; this.adegan.add(m); return m; }); for (const p of ['berdiri', 'berdiriW', 'layan', 'layanW', 'duduk', 'dudukW']) this.orang.pesan(p); this.G.hangat.lain.push([this.adegan, () => this.G.env.rt]); }
  /** susun dan tampilkan lantai ke-i */
  lantai(i, awal) {
    const L = this.isi.lantai[i], P = this.P, tg = i ? Math.max(6, this.b.H * .5) : 0; this.i = i; this.tutup(); const I = this.I = susun(L, i || this.isi.j === 'ruko' && !this.b.nama ? '' : this.b.nama, (this.benih + i * .173) % 1, tg); this.gr.position.set(this.b.x, TINGGI, this.b.z); this.gr.rotation.y = this.arah; this.gr.updateMatrixWorld(true);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(I.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(I.n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(I.c, 4)); g.setAttribute('aP', new THREE.Float32BufferAttribute(I.q, 1)); g.setAttribute('aT', new THREE.BufferAttribute(this.cahaya(I), 2)); this.m = new THREE.Mesh(g, this.bahan); this.m.frustumCulled = false; this.gr.add(this.m); if (I.bening.p.length) { const B = I.bening, k = new THREE.BufferGeometry(); k.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); k.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); k.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 4)); k.setAttribute('aP', new THREE.Float32BufferAttribute(B.q, 1)); this.mk = new THREE.Mesh(k, this.bahanK); this.mk.frustumCulled = false; this.mk.renderOrder = 5; this.gr.add(this.mk); } this.tulisan(I);
    const u = this.u; u.uDm.value.set(I.L, I.T, I.D); u.uTg.value = tg; u.uAr.value.set(I.jd.kiri, I.jd.kanan, I.jd.belakang, I.jd.depan); this.denah(I); this.duduk = null; this.vx = this.vz = 0; this.x = I.mx; this.z = I.mz; P.yaw = P.cam.yaw = this.arah; P.cam.pitch = .06; P.cam.snap = 1; this.cl = undefined; this.taruh();
    const r = this.P.env.q.tower < 10 ? .55 : 1, b = this.benih * 91 + i; this.warga = I.orang.filter((q, n) => acak(b, n * 1.7) < q.k * r || q.k > .99); this.wT = 0; this.gambarWarga(); if (!awal) { this.G.sfx.play(this.isi.j === 'rumah' ? 'langkah' : 'lonceng', 10, .6); this.G.ui.toast(L.n, ''); this.G.ui.redup?.(); }
  }
  /** cahaya lampu dan jendela dihitung sekali tiap titik: x lampu, y siang hari */
  cahaya(I) {
    const P = I.p, N = I.n, n = P.length / 3, A = new Float32Array(n * 2), L = I.lampu, K = I.kaca, luas = I.L * I.D, a0 = clamp(L.reduce((s, l) => s + l[3], 0) / luas * 2.6, .16, .52), a1 = clamp(K.reduce((s, k) => s + k[5], 0) / luas * .85, .015, .30), T = new Map();
    for (let i = 0; i < n; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2], kunci = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)},${nx.toFixed(1)},${ny.toFixed(1)},${nz.toFixed(1)}`; let q = T.get(kunci); if (!q) {
      let s = a0 * (.80 + .20 * ny), h = a1 * (.85 + .15 * ny); for (const l of L) { const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || .01; s += l[3] * (.22 + .78 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) * 1.35 / (1 + d2 * .30); }
      for (const k of K) { const dx = k[0] - x, dy = k[1] - y, dz = k[2] - z, d2 = dx * dx + dy * dy + dz * dz, d = Math.sqrt(d2) || .01, c = Math.max(0, -(k[3] * dx + k[4] * dz) / d); h += k[5] * c * (.18 + .82 * Math.max(0, (nx * dx + ny * dy + nz * dz) / d)) * .52 / (.9 + d2); } T.set(kunci, q = [s, h]); } A[i * 2] = q[0]; A[i * 2 + 1] = q[1]; } return A;
  }
  /** peta lantai: r bayangan lembut di bawah perabot, g letak lampu plafon untuk pantulannya di lantai */
  denah(I) {
    const A = new Uint8Array(NK * NK * 4), a = new Float32Array(NK * NK), g = new Float32Array(NK * NK), isi = (T, x0, x1, z0, z1, v) => { const i0 = Math.max(0, Math.floor((x0 / I.L + .5) * NK)), i1 = Math.min(NK - 1, Math.floor((x1 / I.L + .5) * NK)), j0 = Math.max(0, Math.floor(z0 / I.D * NK)), j1 = Math.min(NK - 1, Math.floor(z1 / I.D * NK)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) T[j * NK + i] = Math.max(T[j * NK + i], v); }, kabur = (T, r) => { const B = new Float32Array(NK); for (let k = 0; k < 2; k++) for (let j = 0; j < NK; j++) { let s = 0; const at = (i) => k ? clamp(i, 0, NK - 1) * NK + j : j * NK + clamp(i, 0, NK - 1); for (let i = -r; i <= r; i++) s += T[at(i)]; for (let i = 0; i < NK; i++) { B[i] = s / (2 * r + 1); s += T[at(i + r + 1)] - T[at(i - r)]; } for (let i = 0; i < NK; i++) T[at(i)] = B[i]; } };
    for (const [x0, x1, z0, z1, h] of I.padat) isi(a, x0, x1, z0, z1, h > 2.4 ? .75 : .95); for (const [x, , z, k] of I.lampu) isi(g, x - .32, x + .32, z - .32, z + .32, Math.min(1, .55 + k * .3)); const r = Math.max(1, Math.round(.22 / Math.max(I.L, I.D) * NK)); kabur(a, r); kabur(a, Math.max(1, r >> 1)); kabur(g, 1); for (let i = 0; i < NK * NK; i++) { A[i * 4] = a[i] * 255; A[i * 4 + 1] = g[i] * 255; A[i * 4 + 3] = 255; }
    this.tOk?.dispose(); const t = this.tOk = new THREE.DataTexture(A, NK, NK); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; this.u.tOk.value = t;
  }
  /** papan nama digambar ke satu kanvas, lalu ditempel */
  tulisan(I) {
    if (this.mp) { this.mp.geometry.dispose(); this.gr.remove(this.mp); this.mp = null; } const L = I.papan.filter((p) => p.w > 0 && p.s); if (!L.length) return; const c = this.cv.getContext('2d'), S = 1024; c.clearRect(0, 0, S, S); let X = 0, Y = 0, H = 0; const p = [], n = [], uv = [], e = [], ix = [];
    for (const q of L) { const h = clamp(q.h * 110, 34, 92), w = Math.min(S - 4, Math.max(40, q.w / q.h * h)); if (X + w + 4 > S) { X = 0; Y += H + 4; H = 0; } if (Y + h > S) break; H = Math.max(H, h); if (q.latar !== '') { c.fillStyle = q.latar || '#1b2429'; c.fillRect(X, Y, w, h); } c.fillStyle = q.warna || '#f4eede'; c.font = `600 ${Math.round(h * .66)}px "Barlow Condensed",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q.s, X + w / 2, Y + h * .53, w * .94);
      const o = p.length / 3, C = Math.cos(q.a), D = Math.sin(q.a), sisi = q.bolak ? [1, -1] : [1]; for (const s of sisi) { const b = p.length / 3; for (const [a, d] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const lx = a * s * q.w / 2, lz = s * .012; p.push(q.x + C * lx + D * lz, q.y - q.h / 2 + d * q.h, q.z - D * lx + C * lz); n.push(D * s, 0, C * s); uv.push((X + (a > 0 ? w : 0)) / S, 1 - (Y + (d ? 0 : h)) / S); e.push(q.terang || 0); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } X += w + 4; }
    this.tx.needsUpdate = true; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix); this.mp = new THREE.Mesh(g, this.bahanP); this.mp.frustumCulled = false; this.mp.renderOrder = 3; this.gr.add(this.mp);
  }
  tutup() { for (const k of ['m', 'mk']) if (this[k]) { this[k].geometry.dispose(); this.gr.remove(this[k]); this[k] = null; } }

  // ---------- letak ----------
  kota3(x, y, z, o = this.v) { const c = Math.cos(this.arah), s = Math.sin(this.arah); return o.set(this.b.x + c * x + s * z, TINGGI + y, this.b.z - s * x + c * z); }
  taruh() { const p = this.kota3(this.x, 0, this.z); this.P.pos.copy(p); this.P.floor = p.y; }
  /** keluar ke tempat masuk tadi; di: letak lain (atap) */
  keluar(di) {
    if (!this.on) return; const P = this.P, G = this.G, q = di || this.asal; this.on = 0; P.dalam = null; this.duduk = null; this.lepasTamu(); this.pindah(this.kota); this.tutup(); G.env.envT = -1; G.env.envKey = ''; G.env.mark?.(); P.pos.set(q.x, di ? q.y : Math.max(q.y, G.city.ground(q.x, q.z)), q.z); P.vel.set(0, 0, 0); P.mode = 'ground'; P.yaw = P.cam.yaw = q.a; P.cam.pitch = .06; P.cam.snap = 1; P.cam.t = null; P.m.mesh.visible = true; P.m.root.position.copy(P.pos); G.sfx.play('pintu'); G.ui.char(); G.ui.pilihLantai?.(null); G.ui.redup?.(); G.ambil.dekat = null; G.ambil.t = .6;
  }
  lepas() { this.keluar(); }
  atap() {
    const C = this.G.city, b = this.b, q = b.q; let bx = q ? q.cx : b.x, bz = q ? q.cz : b.z; if (q && b.id[0] === 'p') { bx = b.x - b.nx * Math.min(6, b.R * .5); bz = b.z - b.nz * Math.min(6, b.R * .5); } let y = -1e9, x = bx, z = bz; const lega = (X, h, Z) => { if (C.solid(X, h + 1.6, Z) || C.push({ x: X, y: h, z: Z }, .34, h, h + 1.7, .5).length) return false; let n = 0; for (let k = 0; k < 8; k++) if (!C.solid(X + Math.sin(k * .785) * 1.9, h + 1.7, Z + Math.cos(k * .785) * 1.9)) n++; return n >= 5; }; for (let i = 0; i < 56; i++) { const t = i * 2.4, r = Math.sqrt(i) * Math.min(3.4, b.R * .13), X = bx + Math.sin(t) * r, Z = bz + Math.cos(t) * r, h = C.roof(X, Z, 1e4, 3); if (h > y + .5 && h < b.H + 40 && lega(X, h, Z)) { y = h; x = X; z = Z; } } /* tempat tertinggi yang lapang untuk berdiri dan untuk kameranya */ if (y < 4) { this.G.ui.toast('Pintu atapnya terkunci'); return; } this.keluar({ x, y: y + .1, z, a: this.asal.a }); this.G.ui.toast('Atap gedung', `${Math.round(y)} meter dari jalan`);
  }

  // ---------- tiap bingkai ----------
  jalan(dt) {
    const P = this.P, K = P.key, c = P.cam, m = P.m, I = this.I; let ix = (K.d ? 1 : 0) - (K.a ? 1 : 0) + P.tm.x, iy = (K.w ? 1 : 0) - (K.s ? 1 : 0) + P.tm.y; const il = hyp(ix, iy); if (il > 1) { ix /= il; iy /= il; } const want = Math.min(1, il), y = c.yaw - this.arah, fx = Math.sin(y), fz = Math.cos(y), sp = K.shift ? 3.6 : K.alt || P.tm.on && want < .75 ? 1.1 : 1.9; let turn = 0;
    if (this.duduk) { if (want > .3) this.bangun(); else { const q = this.duduk; this.x = damp(this.x, q.sx, 9, dt); this.z = damp(this.z, q.sz, 9, dt); P.yaw += angd(P.yaw, this.arah + q.a) * Math.min(1, dt * 8); this.vx = this.vz = 0; } }
    if (!this.duduk) {
      this.vx = damp(this.vx, (fx * iy - fz * ix) * sp, 9, dt); this.vz = damp(this.vz, (fz * iy + fx * ix) * sp, 9, dt); const r = .29, w = I.L / 2 - r - .02, n = Math.max(1, Math.ceil(hyp(this.vx, this.vz) * dt / .12)); for (let s = 0; s < n; s++) { this.x = clamp(this.x + this.vx * dt / n, -w, w); this.z = clamp(this.z + this.vz * dt / n, r + .02, I.D - r - .02); this.dorong(r); } for (const q of this.warga) { if (q.y) continue; const dx = this.x - q.x, dz = this.z - q.z, d = hyp(dx, dz); if (d < .5 && d > .01) { this.x += dx / d * (.5 - d); this.z += dz / d * (.5 - d); } }
      if (want > .08) { const s = clamp(angd(P.yaw, this.arah + Math.atan2(this.vx, this.vz)) * 9, -8, 8); P.yaw += s * dt; turn = s; }
    }
    const p = this.kota3(this.x, this.duduk ? -.27 + (this.duduk.y || 0) : 0, this.z), ld = this.duduk ? 0 : hyp(this.vx, this.vz); P.pos.copy(p); P.vel.set(0, 0, 0); P.spd = ld; P.floor = TINGGI; P.roofed = true; P.mode = 'ground'; P.wet = P.under = P.boost = false; P.jetV = 0; P.beamOn = 0; P.fx.beam.visible = false; for (const e of P.tr) e.on = 0; P.shake = Math.max(0, P.shake - dt * 2.6); P.en = Math.min(100, P.en + dt * 14); P.waveT = Math.max(0, (P.waveT || 0) - dt); P.filmT = Math.max(0, (P.filmT || 0) - dt);
    m.root.position.copy(p); m.root.rotation.set(0, P.yaw, 0); m.update(dt, { ...rasa(P, 1.6), silau: 0, terik: 0, maju: ld, sisi: 0, vy: 0, giat: K.shift ? .3 : 0, v: ld < .08 ? 0 : ld, mode: 'ground', ride: false, duduk: this.duduk ? 1 : 0, turn, alat: null, mundur: false, film: P.filmT > 0, wave: P.waveT > 0, toleh: angd(P.yaw, c.yaw), dongak: c.pitch, payung: false, terjun: false, tarik: 0 }); for (const _ of m.steps || []) P.sfx.play('langkah', 0, .55); if (m.steps) m.steps.length = 0; this.kamera(dt);
    if ((this.cek -= dt) < 0) { this.cek = .12; this.G.ambil.dekat = this.sasaran(); if (this.b.mati()) { this.keluar(); this.G.ui.toast('Gedungnya runtuh', 'Kamu keluar tepat waktu'); } }
  }
  dorong(r) { for (const [x0, x1, z0, z1, h] of this.I.padat) { if (h < .2) continue; const X = this.x, Z = this.z; if (X < x0 - r || X > x1 + r || Z < z0 - r || Z > z1 + r) continue; const cx = clamp(X, x0, x1), cz = clamp(Z, z0, z1), dx = X - cx, dz = Z - cz, d = hyp(dx, dz); if (d > 1e-5) { if (d < r) { this.x += dx / d * (r - d); this.z += dz / d * (r - d); } } else { const a = [X - x0 + r, x1 - X + r, Z - z0 + r, z1 - Z + r], i = a.indexOf(Math.min(...a)); if (i === 0) this.x = x0 - r; else if (i === 1) this.x = x1 + r; else if (i === 2) this.z = z0 - r; else this.z = z1 + r; } } }
  /** titik terdekat yang bisa dipakai */
  sasaran() {
    if (this.duduk) { const t = this.titik; t.t = null; t.teks = 'Berdiri'; const v = this.kota3(this.x, 1.75, this.z); t.nx = v.x; t.ny = v.y; t.nz = v.z; return t; } let b = null, bd = 9; for (const q of this.I.titik) { const d = hyp(q.x - this.x, q.z - this.z), r = q.r || .85, s = d / r + (q.j === 'duduk' ? .25 : 0); if (d < r && s < bd) { bd = s; b = q; } } if (!b) return null; const t = this.titik, v = this.kota3(b.sx ?? b.x, b.j === 'duduk' ? 1.05 : 1.5, b.sz ?? b.z); t.t = b; t.teks = b.n; t.nx = v.x; t.ny = v.y; t.nz = v.z; return t;
  }
  tombol() {
    const k = this.sasaran(), q = k?.t, G = this.G, P = this.P; if (!k) return; if (!q) { this.bangun(); return; }
    if (q.j === 'keluar') this.keluar(); else if (q.j === 'duduk') { this.duduk = q; G.sfx.play('langkah', 0, .8); } else if (q.j === 'saklar') { this.u.uLp.value = this.u.uLp.value > .5 ? 0 : 1; G.sfx.play('klik'); } else if (q.j === 'lift') { const n = this.isi.lantai.length; if (q.langsung || n === 2 && !this.isi.atap) this.lantai(this.i ? 0 : 1); else if (n > 1 || this.isi.atap) G.ui.pilihLantai(this.daftar(), this.i); else G.ui.toast('Liftnya sedang diperbaiki'); }
    else if (q.j === 'sapa') { const L = UCAP[q.w] || UCAP.resepsionis; this.ns = (this.ns || 0) + 1; G.ui.toast(L[(this.ns - 1) % L.length], ''); P.waveT = 1.2; } else if (q.j === 'tidur') { if (G.bersama.on || G.bersama.mau) G.ui.toast('Tidak bisa tidur di dunia bersama', 'Jamnya milik semua pemain'); else { G.ui.redup?.(1.1); G.env.setHour(6.4, 1); G.sfx.play('lonceng', 20, .5); G.ui.toast('Selamat pagi', 'Jam 6.24, Jakarta baru bangun'); } }
  }
  bangun() { const q = this.duduk; if (!q) return; this.duduk = null; this.x = q.x; this.z = q.z; this.dorong(.29); }
  /** nama gedung dan lantainya untuk pojok kiri atas */
  papan() { const n = this.b.nama || sebutan(this.isi), l = this.isi.lantai[this.i].n; return [n[0].toUpperCase() + n.slice(1), l === this.b.nama ? '' : l]; }
  daftar() { return [...this.isi.lantai.map((l) => l.n), ...(this.isi.atap ? ['Atap'] : [])]; }
  pilih(i) { this.G.ui.pilihLantai(null); if (!this.on || i === this.i) return; if (i >= this.isi.lantai.length) this.atap(); else if (this.isi.lantai[i]) this.lantai(i); }
  ganti() { this.mode = this.mode ? 0 : 1; this.cl = undefined; this.G.ui.toast(this.mode ? 'Kamera dari mata' : 'Kamera di belakang'); }
  /** benda di titik (x, y, z) ruangan */
  isiDi(x, y, z) { const I = this.I, w = I.L / 2 - .12; if (x < -w || x > w || z < .12 || z > I.D - .12 || y > I.T - .15) return true; for (const q of I.padat) if (y < q[4] + .06 && x > q[0] - .08 && x < q[1] + .08 && z > q[2] - .08 && z < q[3] + .08) return true; return false; }
  kamera(dt) {
    const P = this.P, c = P.cam, cam = P.env.cam, md = this.mode || 0, cp = Math.cos(c.pitch), y = c.yaw - this.arah, d = this.d.set(-Math.sin(y) * cp, Math.sin(c.pitch), -Math.cos(y) * cp), tg = this.duduk ? 1.22 : 1.56, sh = md ? 0 : .32, rx = -Math.cos(y), rz = Math.sin(y); let bx = this.x, bz = this.z, L = 0; if (this.duduk && md) { bx += Math.sin(P.yaw - this.arah) * -.05; bz += Math.cos(P.yaw - this.arah) * -.05; }
    if (!md) { if (!this.isiDi(bx + rx * (sh + .1), tg, bz + rz * (sh + .1))) { bx += rx * sh; bz += rz * sh; } const D = 2.7 * clamp(c.z || 1, .6, 1.6) * (cam.aspect < 1 ? 1.12 : 1) * (this.I.T > 5 ? 1.2 : 1); for (L = .2; L < D; L += .12) if (this.isiDi(bx + d.x * L, tg + d.y * L, bz + d.z * L)) { L = Math.max(.12, L - .16); break; } this.cl = this.cl === undefined ? L : damp(this.cl, L, L < this.cl ? 24 : 5, dt); }
    const o = this.kota3(bx + d.x * (md ? -.10 : this.cl), Math.max(.18, tg + d.y * (md ? 0 : this.cl)), bz + d.z * (md ? -.10 : this.cl), this.o), k = P.shake * P.shake * .25, T = U.uTime.value; P.m.mesh.visible = !md && this.cl > .62; o.x += Math.sin(T * 61) * k; o.y += Math.sin(T * 73) * k; cam.position.copy(o); const a = Math.sin(this.arah), b = Math.cos(this.arah); cam.lookAt(this.v.set(o.x - (b * d.x + a * d.z) * 12, o.y - d.y * 12, o.z - (-a * d.x + b * d.z) * 12)); const fv = innerWidth < innerHeight ? 72 : 63; c.fov = damp(c.fov || fv, fv, 6, dt); if (Math.abs(cam.fov - c.fov) > .02 || cam.near !== .12) { cam.fov = c.fov; cam.near = .12; cam.updateProjectionMatrix(); } P.env.speedFx = 0; cam.updateMatrixWorld();
    const q = this.u.uKm.value, X = o.x - this.b.x, Z = o.z - this.b.z; q.set(b * X - a * Z, o.y - TINGGI, a * X + b * Z);
  }
  gambarWarga() { const O = this.orang; O.mulai(); for (const q of this.warga) { const v = this.kota3(q.x, q.y || 0, q.z); O.taruh(q.p, v.x, v.y, v.z, this.arah + q.a, q.b); } O.selesai(); }
  /** pemain lain yang sedang di gedung yang sama ikut digambar di sini */
  tamu() { const B = this.G.bersama; if (!B.on) return; for (const o of B.L.values()) { const r = o.m?.root; if (!r) continue; const di = o.p.y > TINGGI - 40 && o.p.y < TINGGI + 40 && hyp(o.p.x - this.b.x, o.p.z - this.b.z) < 60; if (di && r.parent !== this.adegan) this.adegan.add(r); else if (!di && r.parent === this.adegan) this.kota.add(r); } }
  lepasTamu() { const B = this.G.bersama; if (B?.L) for (const o of B.L.values()) if (o.m?.root?.parent === this.adegan) this.kota.add(o.m.root); }
  /** satu bingkai selama di dalam, menggantikan sisa tick() di main.js */
  gambar(dt, nyata) {
    const G = this.G, { env, P } = G, a = this.asal, L = this.V ||= new V3(); L.set(a.x, a.y, a.z); G.bc.update(dt); G.city.update(dt, L, L, G.f); G.bersama.update(nyata); this.tamu(); G.luka.update(nyata); if (!this.on) return; G.jemput.update(); G.pindah.update(dt); G.langit.update(nyata); G.musibah.update(); G.pemulih.update(nyata); if ((this.wT -= dt) < 0) { this.wT = .5; this.gambarWarga(); }
    env.tokoh = P.m; env.update(dt, G.t, P.pos, 0); const nt = clamp(U.uNight.value, 0, 1), si = U.uSunCol.value, hr = (1 - nt), lp = this.u.uLp.value, q = this.u.uSg.value; q.set(si.x * .20 + U.uZen.value.x * 1.1, si.y * .20 + U.uZen.value.y * 1.1, si.z * .20 + U.uZen.value.z * 1.1); const l = Math.max(q.x, q.y, q.z, .001); if (l > 1.15) q.multiplyScalar(1.15 / l); q.multiplyScalar(.12 + .88 * hr);
    const { sn, fl } = this; sn.color.setRGB(1, .93, .82); sn.intensity = .35 + 1.35 * lp; sn.position.set(P.pos.x + 160, P.pos.y + 560, P.pos.z + 90); sn.target.position.copy(P.pos); fl.intensity = .55 + .75 * lp + .5 * hr; fl.color.setRGB(1, .95, .88); this.adegan.environment = this.kota.environment; this.adegan.environmentIntensity = .25; U.uEnvI.value = .25; U.uFogDen.value = 0; env.ex = 1.12;
  }
}
