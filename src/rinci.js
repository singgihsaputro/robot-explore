// Bagian 3D di dinding dan atap sekitar kamera: bingkai dan topi jendela, balkon, pagar, tenda, papan nama, AC, lis lantai, tangki air, bubungan.
// Letaknya mengikuti pola dinding di cityshader.js (petak dan hb harus sama), lalu ikut lepas, bergoyang, dan runtuh bersama panelnya.
import * as THREE from 'three';
import { std, depthOf, U, hb, clamp } from './shared.js';
import { PETAK, S } from './worker.js';
import { gerak, FPU, FNN, FE, RA, AK } from './cityshader.js';
import { lembarPapan } from './rupa.js';

const ST = 24, TAU = Math.PI * 2, HAL = [32, 16, 16, 8, 4, 8, 8]; // angka per salinan; salinan per halaman tiap bentuk
const KOTAK = 0, KUSEN = 1, JERUJI = 2, TENDA = 3, TANGKI = 4, PIPA = 5, LENGKUNG = 6;
/** bahan (kode): lihat bahan() di FPR */
const CAT = 0, BETON = 1, LOGAM = 2, AC = 3, PAPAN = 4, KAIN = 5, SENG = 6, TOREN = 7, KACA = 8, CUCIAN = 9, KAYU = 10, NOK = 11, BINGKAI = 12;
const kode = (j, varian = 0, kelas = 0) => j + varian * 32 + kelas * 256;

// ---------- bentuk dasar ----------
/** tiap titik = tanda x ukuran salinan + geser tetap dalam meter; g kelompok (1 warna kedua, 3 bidang miring, 4 rumbai, 5 pipi tenda) */
class Bentuk {
  constructor() { this.p = []; this.o = []; this.n = []; this.i = []; }
  sisi(P, N, g = 0) { const b = this.p.length / 3; for (const q of P) { this.p.push(q[0], q[2], q[4]); this.o.push(q[1], q[3], q[5], g); this.n.push(...N); } for (let k = 2; k < P.length; k++) this.i.push(b, b + k - 1, b + k); }
  /** X0..Z1 = [tanda, geser]; sisi: d depan, b belakang, r kanan, l kiri, a atas, w bawah */
  kotak(X0, X1, Y0, Y1, Z0, Z1, s = 'dbrlaw', g = 0) {
    const T = (x, y, z) => [...x, ...y, ...z]; if (s.includes('d')) this.sisi([T(X0, Y0, Z1), T(X1, Y0, Z1), T(X1, Y1, Z1), T(X0, Y1, Z1)], [0, 0, 1], g); if (s.includes('b')) this.sisi([T(X1, Y0, Z0), T(X0, Y0, Z0), T(X0, Y1, Z0), T(X1, Y1, Z0)], [0, 0, -1], g);
    if (s.includes('r')) this.sisi([T(X1, Y0, Z1), T(X1, Y0, Z0), T(X1, Y1, Z0), T(X1, Y1, Z1)], [1, 0, 0], g); if (s.includes('l')) this.sisi([T(X0, Y0, Z0), T(X0, Y0, Z1), T(X0, Y1, Z1), T(X0, Y1, Z0)], [-1, 0, 0], g);
    if (s.includes('a')) this.sisi([T(X0, Y1, Z1), T(X1, Y1, Z1), T(X1, Y1, Z0), T(X0, Y1, Z0)], [0, 1, 0], g); if (s.includes('w')) this.sisi([T(X0, Y0, Z0), T(X1, Y0, Z0), T(X1, Y0, Z1), T(X0, Y0, Z1)], [0, -1, 0], g);
  }
  /** batang bersisi m dari A ke B sepanjang sumbu s (0 x, 1 y, 2 z); A dan B = [kx, ox, ky, oy, kz, oz] */
  batang(A, B, s, r, m = 3, g = 0) {
    const e1 = s === 0 ? 1 : 0, e2 = s === 2 ? 1 : 2, b = this.p.length / 3; for (const Q of [A, B]) for (let j = 0; j < m; j++) { const a = (j + .25) / m * TAU, c = Math.cos(a), d = Math.sin(a), o = [Q[1], Q[3], Q[5]], n = [0, 0, 0]; o[e1] += c * r; o[e2] += d * r; n[e1] = c; n[e2] = d; this.p.push(Q[0], Q[2], Q[4]); this.o.push(...o, g); this.n.push(...n); }
    for (let j = 0; j < m; j++) { const k = (j + 1) % m, q = s === 1 ? [k, j, j + m, k + m] : [j, k, k + m, j + m]; this.i.push(b + q[0], b + q[1], b + q[2], b + q[0], b + q[2], b + q[3]); }
  }
  /** benda putar: L = [[jari-jari, tinggi], ...] */
  putar(L, m, tutup) {
    const b = this.p.length / 3, k = L.length; for (let i = 0; i < k; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(k - 1, i + 1)], dr = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dr, dy) || 1; for (let j = 0; j < m; j++) { const a = j / m * TAU; this.p.push(Math.cos(a) * L[i][0], L[i][1], Math.sin(a) * L[i][0]); this.o.push(0, 0, 0, 0); this.n.push(Math.cos(a) * dy / l, -dr / l, Math.sin(a) * dy / l); } }
    for (let i = 0; i + 1 < k; i++) for (let j = 0; j < m; j++) { const a = b + i * m + j, c = b + i * m + (j + 1) % m; this.i.push(c, a, a + m, c, a + m, c + m); }
    if (tutup) { const o = this.p.length / 3, [r, y] = L[k - 1]; for (let j = 0; j < m; j++) { const a = j / m * TAU; this.p.push(Math.cos(a) * r, y, Math.sin(a) * r); this.o.push(0, 0, 0, 0); this.n.push(0, 1, 0); } for (let j = 1; j + 1 < m; j++) this.i.push(o, o + j + 1, o + j); }
  }
}
function bentuk() {
  const H = [-.5, 0], K = [.5, 0], N = [0, 0], S1 = [1, 0], L = [...Array(7)].map(() => new Bentuk());
  L[KOTAK].kotak(H, K, H, K, N, S1);
  { // kusen: empat batang di sekeliling bukaan, ambang bawah, dan topi beton di atasnya; ukuran = setengah lebar, setengah tinggi, juluran topi
    const b = .07, t = [0, .055], B = L[KUSEN], k = [-1, 0], n = [1, 0]; B.kotak([-1, -b], k, [-1, -b], [1, b], N, t, 'drl'); B.kotak(n, [1, b], [-1, -b], [1, b], N, t, 'drl'); B.kotak(k, n, n, [1, b], N, t, 'daw'); B.kotak(k, n, [-1, -b], k, N, t, 'daw');
    B.kotak([-1, -.15], [1, .15], [-1, -.16], [-1, -b], N, [0, .15], 'drlaw', 1); B.kotak([-1, -.17], [1, .17], [1, .10], [1, .185], N, [1, -.02], 'drlaw', 1);
  }
  for (let i = 0; i < 10; i++) L[JERUJI].batang([(i + .5) / 10 - .5, 0, 0, 0, 0, 0], [(i + .5) / 10 - .5, 0, 1, 0, 0, 0], 1, .013); for (const [y, r] of [[.04, .014], [.5, .012], [1, .026]]) L[JERUJI].batang([-.5, 0, y, 0, 0, 0], [.5, 0, y, 0, 0, 0], 0, r, 4);
  { // tenda: lembar miring dua muka, pipi kiri kanan, rumbai depan, dua batang penopang; ukuran = lebar, turun, juluran
    const T = L[TENDA], q = (x, y, z, o = 0) => [x, 0, y, o, z, 0]; T.sisi([q(-.5, -1, 1), q(.5, -1, 1), q(.5, 0, 0), q(-.5, 0, 0)], [0, 1, 0], 3); T.sisi([q(-.5, 0, 0, -.02), q(.5, 0, 0, -.02), q(.5, -1, 1, -.02), q(-.5, -1, 1, -.02)], [0, -1, 0], 3);
    for (const s of [-1, 1]) for (const m of [-1, 1]) { const P = [q(s * .5, 0, 0), q(s * .5, -1, 1), q(s * .5, -1, 0)]; T.sisi(s * m > 0 ? P : P.reverse(), [s * m, 0, 0], 5); }
    for (let i = 0; i < 16; i++) { const a = i / 16 - .5, b = a + 1 / 16, ya = i % 2 ? -.25 : -.15, yb = i % 2 ? -.15 : -.25; T.sisi([q(a, -1, 1, ya), q(b, -1, 1, yb), q(b, -1, 1), q(a, -1, 1)], [0, 0, 1], 4); T.sisi([q(b, -1, 1, yb), q(a, -1, 1, ya), q(a, -1, 1), q(b, -1, 1)], [0, 0, -1], 4); }
    for (const s of [-.47, .47]) T.batang([s, 0, -1, -.42, 0, 0], [s, 0, -1, -.03, 1, -.04], 2, .016);
  }
  L[TANGKI].putar([[.95, 0], [1, .03], [1, .8], [.87, .92], [.4, .985], [.36, 1.05], [.02, 1.06]], 14); L[PIPA].putar([[1, 0], [1, 1]], 8, 1);
  { // bingkai lengkung: dua kaki dan setengah lingkaran di atasnya; ukuran = setengah lebar, tinggi seluruhnya
    const B = L[LENGKUNG], b = .1, t = .07, T = [[-1, 0, -1, 0]]; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12), c = Math.cos(a), d = Math.sin(a); T.push([c, .7015 + .2985 * d, c, d]); } T.push([1, 0, 1, 0]);
    for (let i = 0; i + 1 < T.length; i++) { const [x1, y1, c1, d1] = T[i], [x2, y2, c2, d2] = T[i + 1], q = (x, y, c, d, r, z) => [x, c * r, y, d * r, 0, z], n = [(c1 + c2) / 2, (d1 + d2) / 2, 0]; B.sisi([q(x1, y1, c1, d1, 0, t), q(x2, y2, c2, d2, 0, t), q(x2, y2, c2, d2, b, t), q(x1, y1, c1, d1, b, t)], [0, 0, 1]); B.sisi([q(x1, y1, c1, d1, b, t), q(x2, y2, c2, d2, b, t), q(x2, y2, c2, d2, b, 0), q(x1, y1, c1, d1, b, 0)], n); B.sisi([q(x2, y2, c2, d2, 0, t), q(x1, y1, c1, d1, 0, t), q(x1, y1, c1, d1, 0, 0), q(x2, y2, c2, d2, 0, 0)], n.map((v) => -v)); }
  }
  return L.map((B) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('aG', new THREE.Float32BufferAttribute(B.o, 4)); g.setIndex(B.i); return g; });
}

// ---------- bahan ----------
/** per salinan: iC pusat panel + nomor gedung (-2 rumah), iR lepasnya, iL letak + arah, iU ukuran + miring, iO asal petak + kode + warna, iQ acak, hu, isi ketiga, jarak dari dinding */
const VPR = /* glsl */`#define ASAL iO.xy
${gerak('attribute vec4 aG,iC,iR,iL,iU,iO,iQ;\n#define aSty vec4(0.,0.,0.,iQ.x)\n#define aBld iC.w\n', 'gCt=iC.xyz;gRl=iR;')}
uniform vec4 uRin;flat varying vec3 vWr;flat varying vec4 vUk;varying float vNy;
vec3 wrn(float a){a=floor(a+.5);return vec3(mod(a,256.),mod(floor(a/256.),256.),floor(a/65536.))/255.;}
// rumah: goyang gempa seperti house(), lalu berhamburan saat rumahnya runtuh. iC = tinggi, putaran, biji
void gerakRumah(inout vec3 P,inout vec3 N){vDm=max(-iR.x,0.);vBk=0.;
  if(iR.x>0.&&uTime>iR.x){float t=uTime-iR.x;vec3 r=h33(iL.xyz*1.7+iQ.x),v=vec3(cos(iR.y),0.,sin(iR.y))*(2.+r.y*7.)+(r-.5)*5.;v.y=1.+r.z*5.;ball(P,N,iL.xyz,iL.xyz,v,t,.1+r.z*.3,r);vBk=1.;}
  else if(uGoy.y>.001){float c=cos(iC.y),s=sin(iC.y);vec2 g=vec2(sin(uTime*15.+iC.z*40.),cos(uTime*13.+iC.z*70.))*uGoy.y*.075*P.y/max(iC.x,1.);P.xz+=vec2(g.x*c-g.y*s,g.x*s+g.y*c);}}
void bagian(out vec3 P,out vec3 N){
  N=normal;P=vec3(0.,-90.,0.);vBk=0.;vDm=0.;vU=vec2(0.);vL=vec3(0.);vS=vec4(0.);vWr=vec3(0.);vUk=vec4(iU.xyz,0.);vNy=0.;if(iU.x<=0.||uLw>.5||uRin.w<1.)return;
  float kd=floor(iO.z+.5),jn=mod(kd,32.),vr=mod(floor(kd/32.),8.),kl=floor(kd/256.),R=uRin.w*(mod(kl,2.)<.5?1.:.5),k=1.-smoothstep(R*.8,R,distance(iL.xyz+vec3(iO.x,0.,iO.y),uRin.xyz));if(k<.02)return; // makin jauh makin rata ke dinding
  vec3 s=iU.xyz,o=aG.xyz,n=normal;float g=floor(aG.w+.5);if(g==3.)n=normalize(vec3(0.,s.z,s.y))*sign(n.y);if(vr>1.5&&jn>4.5&&jn<6.5){if(g==5.)return;if(g==4.)o.y*=.16;}
  if(g==1.&&s.z<.03&&position.y>0.)return;
  vec3 q=position*s+o;vU=abs(n.z)>.6?q.xy:abs(n.x)>.6?q.zy:q.xz;vL=q;if(kl<1.5)q.z*=k;else q*=k;
  float rs=max(-iR.x,0.),ha=fract(iQ.y*57.31+iL.x*.37);if(rs>.2&&jn>2.5&&jn<6.5&&kl<1.5&&ha<rs*.75){float a=(.25+.95*fract(ha*17.))*rs*(ha*2.>rs*.75?1.:-1.);vec2 pv=vec2(s.x*.46*sign(a),s.y*(jn>4.5?0.:.46));q.xy=pv+mat2(cos(a),-sin(a),sin(a),cos(a))*(q.xy-pv);n.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*n.xy;}
  float cp=cos(iU.w),sp=sin(iU.w);q.yz=vec2(q.y*cp+q.z*sp,q.z*cp-q.y*sp);n.yz=vec2(n.y*cp+n.z*sp,n.z*cp-n.y*sp);q.z+=iQ.w*(kl<1.5?k:1.);
  float c=cos(iL.w),d=sin(iL.w);P=iL.xyz+vec3(q.x*c+q.z*d,q.y,q.z*c-q.x*d);N=vec3(n.x*c+n.z*d,n.y,n.z*c-n.x*d);
  vS=vec4(jn+vr*32.,iQ.z,0.,iQ.y);vUk=vec4(s,g);vWr=wrn(g==1.?iQ.z:iO.w);if(iC.w<-1.5)gerakRumah(P,N);else movePanel(P,N);P.xz+=iO.xy;vNy=N.y;}
`;
const FPR = FPU + /* glsl */`flat varying vec3 vWr;flat varying vec4 vUk;varying float vNy;
void bahan(){
  gW=0.;fE=vec3(0.);fN=vec2(0.);fM=0.;fR=.86;float kd=floor(vS.x+.5),j=mod(kd,32.),vr=floor(kd/32.),hu=vS.w;vec2 u=vU,dx=dFdx(vU),dy=dFdy(vU);vec3 c=vWr,w=vWPos;float px=max(length(dx),length(dy))+1e-4,dk=1.-smoothstep(.03,.12,px);
  float n1=texture2D(uNoise,vec2(w.x+w.z,w.y)*.21).r,n2=texture2D(uNoise,vec2(w.x-w.z,w.y*.16)*.55).g,atas=smoothstep(.4,.8,vNy);
  if(j<1.5||j>11.5&&vUk.w>.5){fC=c*(.80+.34*n1);fC*=1.-.42*smoothstep(.46,.74,n2)*(1.-atas);fC=mix(fC,fC*(.62+.3*n2)+vec3(.012,.014,.008),atas);fN=(texture2D(uNoise,u*1.1).rg-.5)*.14*dk;}
  else if(j<2.5){fC=c*(.82+.3*n1);fM=.65;fR=.34+.2*n2;}
  else if(j<3.5){ // unit luar AC: kisi kipas di muka, sirip di samping
    fC=c*(.82+.26*n1)*(1.-.3*smoothstep(.5,.8,n2));fR=.5;if(vL.z>vUk.z-.004){vec2 q=u+vec2(vUk.x*.15,0.);float r=length(q),R=min(vUk.y*.42,vUk.x*.3),i=1.-smoothstep(R-px,R+px,r),a=atan(q.y,q.x)+uTime*(hu>.4?11.:0.),bl=smoothstep(.1,.3,abs(fract(a*.4775)-.5))*step(.05,r),gr=max(smoothstep(.3,.42,abs(fract(r*30.)-.5)),smoothstep(.40,.46,abs(fract(atan(q.y,q.x)*1.273)-.5)));gr=mix(.45,gr,1.-smoothstep(.006,.02,px));fC=mix(fC,mix(vec3(.022)+.05*bl,c*.62,gr),i);fC=mix(fC,vec3(.10),(1.-smoothstep(.018,.018+px,abs(r-R)))*.6);float pn=step(R+.03,q.x);fC*=1.-.25*pn*(1.-smoothstep(.0,.006+px,abs(q.x-R-.035)));}
    else if(vNy<.5)fC*=.72+.28*mix(.6,step(.4,fract(u.y*28.)),1.-smoothstep(.01,.03,px));}
  else if(j<4.5){ // papan nama: mendatar di muka, tegak di kedua sisi
    int k=int(fract(hu*9.7)*10.);fR=.32;vec3 p=DP[k]*.5;float m=0.;if(vr<.5&&vL.z>vUk.z-.004){vec2 e=1./vUk.xy;p=papan(u*e+.5,dx*e,dy*e,hu,vS.y);m=1.;}else if(vr>.5&&abs(vL.x)>vUk.x*.5-.004){vec2 e=1./vUk.zy;float s=vL.x>0.?-1.:1.;p=papan(vec2(s>0.?u.x*e.x:1.-u.x*e.x,u.y*e.y+.5),dx*e*vec2(s,1.),dy*e*vec2(s,1.),hu,vS.y);m=1.;}
    fC=p*(1.-.25*smoothstep(.5,.8,n2));fE=p*m*(uNight*(hu>.92?.06:1.25));}
  else if(j<5.5){ // kain: tembus cahaya dari atas, diterangi lampu toko dari bawah
    float g=step(.5,fract(vL.x/.44+.25));fC=vr<.5?mix(c,vec3(.80,.79,.75),g):c;fC*=(.78+.3*n1)*(1.-.32*smoothstep(.45,.75,n2));fR=.94;fN=vec2(sin(vL.x*14.+n1*5.),0.)*.10*dk;if(vNy<0.)fE=fC*(uSunCol*max(uSunDir.y,0.)*.045*(1.-uUnder)+vec3(1.,.74,.44)*uNight*.42);}
  else if(j<6.5){float r=vL.x*6.283/.105;fC=c*(.72+.4*n1);fC=mix(fC,vec3(.27,.13,.065),smoothstep(.52,.78,n2)*.7);fC*=.9+.1*sin(r)*dk;fN=vec2(cos(r)*.5*(1.-smoothstep(.02,.06,px)),0.);fR=.5;fM=.25;if(vNy<0.)fE=fC*vec3(1.,.74,.44)*uNight*.34;}
  else if(j<7.5){float r=vL.y*6.283/.17;fC=c*(.80+.3*n1);fN=vec2(0.,cos(r)*.42*(1.-smoothstep(.03,.09,px))*step(vL.y,vUk.y*.8));fR=vr>.5?.26:.46;fM=vr>.5?.85:0.;fC*=1.-.3*smoothstep(.5,.8,n2)*(1.-atas*.5);fC=mix(fC,fC*.6,smoothstep(vUk.y*.96,vUk.y*.99,vL.y));}
  else if(j<8.5){fC=vec3(.03,.045,.045);fR=.05;gW=1.;}
  else if(j<9.5){float k=fract(hu*7.);fC=c*(.8+.25*n1);fC=mix(fC,vec3(.85),k<.35?step(.5,fract(u.y/.11)):k<.5?step(.6,fract(u.x/.14)):0.);fR=.96;fN=vec2(sin(u.x*21.+hu*9.),0.)*.22*dk;fE=fC*uSunCol*max(uSunDir.y,0.)*.02;}
  else if(j<10.5){float g=texture2D(uNoise,vec2(u.x*2.4,u.y*.3)+hu).r;fC=c*(.62+.6*g);fR=.75;}
  else if(j<11.5){float r=fract(vL.z/.34);fC=c*(.55+.6*n1)*(.72+.4*smoothstep(0.,.3,r));fN=vec2(0.,(.5-r)*.35*dk);fR=.85;}
  else{fC=c*(.86+.2*n1);fR=.42;fM=vr>.5?.55:0.;}
  if(uNight>.02&&vBk<.01&&abs(j-4.)>.5)fE+=vec3(1.,.62,.32)*uNight*fC*exp(-max(w.y,0.)*.16)*.34*(vNy<-.5?1.5:1.); // cahaya malam yang sama dengan dindingnya
  if(uSem>.5){float l=dot(fC,vec3(.3,.5,.2));fC=mix(fC,vec3(.68,.72,.76)*(.35+l),.5);}
  fC*=1.-.5*vDm*smoothstep(.25,.65,n1);fE*=1.-.7*vDm;if(vBk>.01){fC=mix(fC,vec3(.50,.47,.43)*(.55+.6*n1),.42);fE=vec3(0.);gW=0.;fR=.94;}
}`;
const bahan = (bt) => { const s = { key: 'rinci', vp: VPR, vn: 'vec3 pP,pN;bagian(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: FPR, fc: 'bahan();diffuseColor.rgb=fC;', fr: 'roughnessFactor=fR;metalnessFactor=fM;', fn: FNN, fe: FE, ra: RA, ak: AK }, u = { uBT: bt }; return [std({ side: 0 }, s, u), depthOf({ key: 'rinci', vp: VPR, vt: 'vec3 pN;bagian(transformed,pN);' }, u)]; };

// ---------- penyimpanan ----------
/** semua salinan satu bentuk dasar, dibagi menjadi halaman supaya petak bisa datang dan pergi tanpa menyusun ulang */
class Kolam {
  constructor(g, m, d, n, pg) { this.g = g; this.pg = pg; const q = this.m = new THREE.Mesh(g, m); q.customDepthMaterial = d; q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; this.n = 0; this.kotor = new Set(); this.besar(n); }
  besar(n) {
    const PG = this.pg, a = new Float32Array(n * PG * ST), o = new Int32Array(n * PG), p = new Uint8Array(n); if (this.n) { a.set(this.a); o.set(this.o); p.set(this.p); this.ib.dispose?.(); } this.a = a; this.o = o; this.p = p; this.n = n; this.kotor.clear();
    const b = this.ib = new THREE.InstancedInterleavedBuffer(a, ST, 1); b.setUsage(THREE.DynamicDrawUsage); ['iC', 'iR', 'iL', 'iU', 'iO', 'iQ'].forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(b, 4, i * 4))); this.g.instanceCount = this.hi ?? 0;
  }
  ambil() { let i = this.p.indexOf(0); if (i < 0) { i = this.n; this.besar(Math.ceil(this.n * 1.6)); } this.p[i] = 1; return i; }
  lepas(i) { const PG = this.pg; this.p[i] = 0; this.a.fill(0, i * PG * ST, (i + 1) * PG * ST); this.kotor.add(i); }
  kirim() {
    const PG = this.pg, hi = this.p.lastIndexOf(1) + 1; this.g.instanceCount = this.hi = hi * PG; this.m.visible = hi > 0; if (!this.kotor.size) return; const L = [...this.kotor].sort((a, b) => a - b); this.kotor.clear(); let s = L[0], e = s; const b = this.ib; for (const k of [...L.slice(1), 1e9]) { if (k <= e + 2) { e = k; continue; } b.addUpdateRange(s * PG * ST, (e - s + 1) * PG * ST); s = e = k; } b.needsUpdate = true;
  }
}

// ---------- warna ----------
const W = (r, g, b) => Math.round(clamp(r, 0, 1) * 255) + 256 * Math.round(clamp(g, 0, 1) * 255) + 65536 * Math.round(clamp(b, 0, 1) * 255), K3 = (c, k = 1) => W(c[0] * k, c[1] * k, c[2] * k), CP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], fr = (x) => x - Math.floor(x);
/** sama dengan cat() di cityshader.js */
const CT = [[.78, .75, .68], [.7, .62, .5], [.62, .68, .62], [.8, .78, .76], [.72, .55, .42], [.55, .62, .68], [.74, .7, .52], [.66, .5, .48], [.6, .59, .57]], cat = (s) => CT[Math.min(8, Math.floor(s * 9))];
const KAINW = [W(.55, .05, .04), W(.03, .14, .42), W(.03, .28, .12), W(.70, .32, .04), W(.05, .27, .30), W(.34, .06, .07), W(.62, .50, .24), W(.24, .30, .16)], SENGW = [W(.42, .44, .46), W(.12, .24, .38), W(.40, .12, .08), W(.16, .30, .20), W(.50, .46, .40)], CUCI = [W(.7, .12, .1), W(.1, .25, .6), W(.85, .84, .8), W(.75, .55, .1), W(.12, .4, .25), W(.45, .2, .5), W(.8, .45, .5), W(.12, .12, .15)];
const TORENW = [[W(.78, .24, .03), 0], [W(.78, .24, .03), 0], [W(.04, .17, .48), 0], [W(.62, .63, .64), 1], [W(.62, .63, .64), 1], [W(.80, .62, .10), 0]], PUTIH = W(.74, .73, .70), KUSENW = [W(.70, .69, .66), W(.10, .10, .105), W(.20, .105, .05), W(.42, .43, .44)], BETONW = W(.44, .43, .40), BESI = W(.10, .105, .11), ACW = [W(.74, .74, .70), W(.66, .65, .60), W(.78, .78, .77)];

export class Rinci {
  constructor(env, city, q) {
    this.env = env; this.city = city; const [m, d] = bahan(city.uP); const n = [500, 260, 90, 120, 160, 160, 40]; this.g = new THREE.Group(); this.g.matrixAutoUpdate = false; this.K = bentuk().map((g, i) => { const k = new Kolam(g, m, d, n[i], HAL[i]); this.g.add(k.m); return k; }); city.root.add(this.g);
    U.uPapan.value = lembarPapan(q.part < .5 ? .5 : 1); this.src = new Map(); this.antre = []; this.kini = this.K.map(() => ({ h: -1, n: 1e9 })); this.t = 0; this.pc = new THREE.Vector3(1e9, 0, 0); this.G = { cx: 0, cy: 0, cz: 0, b: -1, r: null, o: 0, w: 4, ox: 0, oz: 0, acak: 0 }; this.jumlah = 0;
  }
  /** tulis satu salinan: b bentuk; x y z letak setempat petak; hu acak; q3 isi ketiga (warna kedua, nomor tulisan); zo jarak dari dinding */
  tulis(b, x, y, z, yaw, w, h, d, kd, warna, hu = 0, q3 = 0, zo = 0, miring = 0) {
    const k = this.kini[b], K = this.K[b], PG = K.pg; if (k.n >= PG) { k.h = K.ambil(); k.n = 0; this.isi.push(b, k.h); K.kotor.add(k.h); } const s = k.h * PG + k.n++, e = s * ST, a = K.a, G = this.G, r = G.r, o = G.o * G.w; K.o[s] = G.o;
    a[e] = G.cx; a[e + 1] = G.cy; a[e + 2] = G.cz; a[e + 3] = G.b; a[e + 4] = r[o]; a[e + 5] = r[o + 1]; if (G.w === 4) { a[e + 6] = r[o + 2]; a[e + 7] = r[o + 3]; } a[e + 8] = x; a[e + 9] = y; a[e + 10] = z; a[e + 11] = yaw; a[e + 12] = w; a[e + 13] = h; a[e + 14] = d; a[e + 15] = miring; a[e + 16] = G.ox; a[e + 17] = G.oz; a[e + 18] = kd; a[e + 19] = warna; a[e + 20] = G.acak; a[e + 21] = hu; a[e + 22] = q3; a[e + 23] = zo; this.jumlah++;
  }
  /** di dinding D: titik pola (u, v) */
  pada(b, D, u, v, w, h, d, kd, warna, hu, q3, zo, miring) { const t = (u - D.uL) * D.ku; this.tulis(b, D.x + D.rx * t, D.y + (v - D.v0) * D.kv, D.z + D.rz * t, D.yaw, w, h, d, kd, warna, hu, q3, zo, miring); }
  /** balok dari titik a ke b, penampang w x h */
  balok(a, b, w, h, kd, warna) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], l = Math.hypot(x, z); this.tulis(KOTAK, a[0], a[1], a[2], Math.atan2(x, z), w, h, Math.hypot(l, y), kd, warna, 0, 0, 0, Math.atan2(y, l)); }

  // ---------- dinding menurut gaya; k 0 bagian besar, 1 bagian kecil ----------
  dinding(D, st, k) {
    if (D.uR - D.uL < .4 || D.L < .7) return; const L = D.L, kb = (v, h, d, w, j = CAT, lebih = 2) => this.pada(KOTAK, D, (D.uL + D.uR) / 2, v, L + d * lebih, h, d, kode(j, 0, k), w), ada = (v) => v > D.v0 - .01 && v < D.v1 - .01;
    const petak = (b, d, f) => { for (let i = Math.ceil(D.uL / b - .5 - 1e-4), n = 0; (i + .5) * b < D.uR - 1e-4 && n++ < 200; i++) f(i, (i + .5) * b); }, lantai = (b, d, f) => { for (let j = Math.max(0, Math.ceil((D.v0 - d) / b - .5 - 1e-4)); d + (j + .5) * b < D.v1 - 1e-4; j++) f(j, d + j * b); }, batas = (b, f) => { for (let i = Math.ceil(D.uL / b - 1e-3); i * b < D.uR + 1e-3 * b; i++) f(i, i * b); };
    if (st === S.RUKO) this.ruko(D, k, kb, ada, petak, lantai, batas); else if (st === S.HOUSE) this.hunian(D, k, kb, ada, petak, lantai); else if (st === S.APT) this.susun(D, k, kb, petak, lantai); else if (st === S.OFFICE) this.kantor(D, k, kb, petak, lantai, batas); else if (st === S.GLASS) this.kaca(D, k, kb, ada, lantai, batas); else if (st === S.CIVIC) this.dinas(D, k, kb, petak, lantai, batas); else if (st === S.MALL) this.mal(D, k, kb, ada, batas); else if (st === S.HOLY && !k) { const w = W(.86, .86, .82); lantai(4.6, 0, (j, v) => { if (v > .1) kb(v, .16, .12, w); petak(3.6, 0, (i, u) => this.pada(LENGKUNG, D, u, v + .368, .864 * D.ku, 3.082 * D.kv, 1, kode(CAT), w)); }); batas(3.6, (i, u) => this.pada(KOTAK, D, u, (D.v0 + D.v1) / 2, .26, (D.v1 - D.v0) * D.kv, .1, kode(CAT), w)); if (D.v0 < .1) kb(.14, .28, .1, W(.52, .52, .49), BETON); }
    if (!k && D.puncak && st !== S.HOLY && st !== S.GLASS) kb(D.v1 - .14 / D.kv, .28, .24, D.lis);
  }
  /** jendela dengan bingkai, ambang, dan topi beton */
  jendela(D, u, v, hx, hy, topi, wr, w2, alum = 0) { this.pada(KUSEN, D, u, v, hx * D.ku, hy * D.kv, topi, kode(BINGKAI, alum, 1), wr, 0, w2, 0); }
  ac(D, u, v, a) { const k = kode(AC, 0, 1); this.pada(KOTAK, D, u, v, .80, .56, .30, k, ACW[Math.floor(a * 97) % 3], a, 0, .10); for (const s of [-.27, .27]) this.pada(KOTAK, D, u + s / D.ku, v - .31 / D.kv, .035, .035, .44, kode(LOGAM, 0, 1), BESI); }
  ruko(D, k, kb, ada, petak, lantai, batas) {
    const s = D.sd, wc = cat(fr(s / 255 * 11.3)), lis = K3(wc, 1.12), A = (i, n) => hb(i, n, s), top = A(1, 20) < .55 ? .5 : A(1, 20) < .78 ? .3 : 0, kw = KUSENW[Math.floor(A(1, 21) * 4)], alum = A(1, 21) >= .75 ? 1 : 0;
    if (!k) {
      batas(4.6, (i, u) => this.pada(KOTAK, D, u, (D.v0 + D.v1) / 2, .28, (D.v1 - D.v0) * D.kv, .14, kode(CAT), K3(wc, .98))); if (ada(4.4)) kb(4.4, .16, .18, lis); lantai(3.4, 4.4, (j, v) => { if (j) kb(v, .14, .12, lis); });
      petak(4.6, 0, (i, u) => { const h = hb(i, 7, s), a = A(i, 11); if (D.v0 < .1) { if (h < .86) this.pada(KOTAK, D, u, 3.84, 4.1 * D.ku, .92 * D.kv, .2, kode(PAPAN), 0, h, Math.floor(fr(h * 37) * 28)); if (a < .66) { const t = a < .2 ? 0 : a < .36 ? 1 : 2, d = 1.15 + .75 * A(i, 12), w = t < 2 ? KAINW[Math.floor(A(i, 14) * 8)] : SENGW[Math.floor(A(i, 14) * 5)]; this.pada(TENDA, D, u, h < .86 ? 3.36 : 3.7, 4.2 * D.ku, .34 + .24 * d, d, kode(t < 2 ? KAIN : SENG, t), w, h); } }
        if (A(i, 13) < .34 && D.v0 < 6.2 && D.v1 > 6.3) { const n = Math.floor(A(i, 15) * 16), q = 1.7 + .9 * A(i, 16); this.pada(KOTAK, D, u - 1.75, 6.1, .17, q, .85, kode(PAPAN, 1), 0, A(i, 17), 28 + n, .12); this.pada(KOTAK, D, u - 1.75, 6.1 + (q * .36) / D.kv, .05, .05, .2, kode(LOGAM), BESI); } }); return;
    }
    if (D.v0 < .1) petak(4.6, 0, (i, u) => { const h = hb(i, 7, s); this.pada(KOTAK, D, u, .06, 4.05 * D.ku, .13, .34, kode(BETON, 0, 1), BETONW); if (h < .55) { this.pada(KOTAK, D, u, 3.0, 4.06 * D.ku, .32 * D.kv, .26, kode(LOGAM, 0, 1), h < .2 ? W(.36, .38, .40) : h < .38 ? W(.16, .25, .34) : W(.30, .30, .28)); for (const e of [-1, 1]) this.pada(KOTAK, D, u + e * 1.99, 1.45, .07, 2.84 * D.kv, .07, kode(LOGAM, 0, 1), W(.34, .35, .36)); } else this.pada(KUSEN, D, u, 1.48, 2.02 * D.ku, 1.42 * D.kv, 0, kode(BINGKAI, 1, 1), W(.30, .31, .32), 0, BETONW); });
    lantai(3.4, 4.4, (j, v) => petak(2.3, 0, (i, u) => { const h = hb(Math.floor(i / 2), 7, s), uc = CP(wc, cat(h), .55), a = A(i, 30 + j); this.jendela(D, u, v + 1.7, .74, .8, top, kw, K3(uc, 1.1), alum); if (a < .42) this.ac(D, u + (a < .21 ? -.42 : .42), v + .46, fr(a * 41)); }));
  }
  hunian(D, k, kb, ada, petak, lantai) {
    const s = D.sd, wc = cat(fr(s / 255 * 13.7)), kt = fr(s / 255 * 41), A = (i, n) => hb(i, n, D.sw), t = A(1, 20), top = t < .45 ? .48 : t < .62 ? .3 : 0, kw = kt < .5 ? KUSENW[2] : kt < .75 ? KUSENW[0] : W(.13, .22, .17), w2 = K3(wc, 1.12);
    if (!k) { lantai(3.2, 0, (j, v) => { if (v > .1) kb(v, .13, .09, w2); }); return; }
    lantai(3.2, 0, (j, v) => petak(2.7, 0, (i, u) => {
      const h = hb(i, j, D.sw), a = A(i, 30 + j); if (!j && h < .3) { // pintu: kusen, undakan, kanopi
        this.pada(KUSEN, D, u, 1.08, .48 * D.ku, 1.06 * D.kv, 0, kode(BINGKAI, 0, 1), kw, 0, BETONW); this.pada(KOTAK, D, u, .07, 1.5, .15, .62, kode(BETON, 0, 1), BETONW); if (D.sempit) return; if (a < .5) this.pada(KOTAK, D, u, 2.52, 1.75, .11, 1.05, kode(CAT, 0, 1), w2); else this.pada(TENDA, D, u, 2.78, 2.1, .32, 1.2, kode(SENG, 2, 1), SENGW[Math.floor(a * 9) % 5], .2); return;
      }
      if (h <= .42) return; const vc = v + 1.696; this.jendela(D, u, vc, .68, .66, t > .86 ? 0 : top, kw, w2); if (t > .86 && !D.sempit) this.pada(TENDA, D, u, vc + .92, 1.75, .3, .75, kode(SENG, 2, 1), SENGW[Math.floor(t * 50) % 5], .2);
      if (!j && kt >= .35) this.pada(JERUJI, D, u, vc - .66, 1.36 * D.ku, 1.32 * D.kv, 1, kode(LOGAM, 0, 1), kt > .7 ? W(.62, .62, .60) : BESI, 0, 0, .045); if (a < .3 && !D.sempit) { let e = a < .15 ? -1.3 : 1.3; if (u + e < D.uL + .5 || u + e > D.uR - .5) e = -e; if (u + e > D.uL + .5 && u + e < D.uR - .5) this.ac(D, u + e, vc + (j ? -.2 : .35), fr(a * 41)); }
    }));
  }
  susun(D, k, kb, petak, lantai) { // rumah susun dan apartemen: balkon dan jendela berselang
    const s = D.sd, A = (i, n) => hb(i, n, s), wc = CP([.80, .77, .71], cat(s / 255), .35), w2 = K3(wc, 1.08), pg = A(1, 40), geser = Math.floor(s / 255 * 7), top = A(1, 20) < .6 ? .38 : 0;
    if (!k) lantai(3.3, 0, (j, v) => { if (v > .1) kb(v, .12, .07, w2); });
    lantai(3.3, 0, (j, v) => petak(4.2, 0, (i, u) => {
      const co = (i + geser) % 3, a = A(i, 50 + j); if (co < 1) { if (k) { this.jendela(D, u, v + 1.815, .95, .82, top, KUSENW[Math.floor(A(1, 21) * 4)], w2); if (a < .7) this.ac(D, u + (a < .35 ? -.6 : .6), v + .58, fr(a * 41)); } return; }
      if (D.sempit) return; const w = 3.3 * D.ku, y = v + .15, d = .92; if (!k) { this.pada(KOTAK, D, u, y - .03, w, .15, d + .05, kode(CAT), w2);
        if (pg < .62) { const j2 = pg < .36 ? CAT : KACA, c = pg < .36 ? K3(wc, pg < .18 ? .9 : 1.05) : 0; this.pada(KOTAK, D, u, y + .5, w, .92, .08, kode(j2), c, 0, 0, d - .05); for (const e of [-1, 1]) this.pada(KOTAK, D, u + e * (w / 2 - .04) / D.ku, y + .5, .08, .92, d - .05, kode(j2), c); if (pg >= .36) this.pada(KOTAK, D, u, y + .98, w + .04, .05, .1, kode(LOGAM), W(.5, .51, .52), 0, 0, d - .06); }
        else { const c = pg < .8 ? BESI : W(.55, .55, .53), g = kode(LOGAM); for (const e of [-1, 1]) { this.pada(JERUJI, D, u + e * w / 4 / D.ku, y + .04, w / 2, 1, 1, g, c, 0, 0, d - .03); const t = (u + e * (w / 2 - .02) / D.ku - D.uL) * D.ku, x = D.x + D.rx * t + Math.sin(D.yaw) * d * .5, z = D.z + D.rz * t + Math.cos(D.yaw) * d * .5; this.tulis(JERUJI, x, D.y + (y + .04 - D.v0) * D.kv, z, D.yaw + Math.PI / 2, d - .06, 1, 1, g, c); } } return; }
      if (a < .5) this.pada(KOTAK, D, u + (a < .25 ? -1 : 1) * (w / 2 - .55) / D.ku, y + .36, .80, .56, .30, kode(AC, 0, 1), ACW[Math.floor(a * 97) % 3], a, 0, .12); else if (a < .74) for (let m = 0; m < 4; m++) this.pada(KOTAK, D, u + (m - 1.5) * .62 / D.ku, y + 1.62, .5, .6 + .3 * fr(a * 17 + m * .37), .025, kode(CUCIAN, 0, 1), CUCI[Math.floor(fr(a * 53 + m * .31) * 8)], fr(a * 29 + m * .23), 0, d * .55);
    }));
  }
  kantor(D, k, kb, petak, lantai, batas) {
    const s = D.sd, A = (i, n) => hb(i, n, s), pita = fr(s / 255 * 5) < .45, wc = CP(cat(s / 255), [.66, .65, .62], .6), w2 = K3(wc, 1.1), t = A(1, 20), tiang = A(1, 22), ac = A(1, 23) < .45, al = KUSENW[A(1, 21) < .5 ? 3 : 1];
    if (!k) { lantai(3.6, 0, (j, v) => { if (v > .1) kb(v, .14, .08, w2); if (pita && t < .7) kb(v + 3.05, .09, t < .35 ? .62 : .4, w2); }); if (tiang < (pita ? .3 : .55)) batas(3.2, (i, u) => this.pada(KOTAK, D, u, (D.v0 + D.v1) / 2, tiang < .15 ? .3 : .18, (D.v1 - D.v0) * D.kv, tiang < .15 ? .2 : .34, kode(CAT), w2)); return; }
    lantai(3.6, 0, (j, v) => petak(3.2, 0, (i, u) => { this.jendela(D, u, v + 2.016, pita ? 1.5 : 1.08, pita ? .95 : 1.02, !pita && t < .6 ? .42 : 0, al, w2, 1); const a = A(i, 30 + j); if (ac && a < .4) this.ac(D, u + (a < .2 ? -.5 : .5), v + .52, fr(a * 41)); }));
  }
  kaca(D, k, kb, ada, lantai, batas) {
    const s = D.sd, md = Math.floor(s / 255 * 3.99), al = W(.55, .56, .57), m = (D.v0 + D.v1) / 2, h = (D.v1 - D.v0) * D.kv; if (k) { if (md !== 2) batas(1.56, (i, u) => this.pada(KOTAK, D, u, m, .055, h, .07, kode(LOGAM, 0, 1), W(.20, .21, .22))); return; }
    if (ada(5.05)) kb(5.05, .3, 1.1, al, LOGAM); if (md === 2) batas(4.68, (i, u) => this.pada(KOTAK, D, u, m, .13, h, .32, kode(LOGAM), W(.62, .62, .61))); lantai(3.9, 0, (j, v) => { if (v < 5.2) return; if (md === 1) kb(v + .7, 1.36, .12, W(.52, .53, .53), LOGAM); else kb(v + .06, .14, .16, W(.42, .43, .44), LOGAM); });
  }
  dinas(D, k, kb, petak, lantai, batas) {
    const wc = [.83, .81, .76], w2 = K3(wc, 1.08), m = (D.v0 + D.v1) / 2, h = (D.v1 - D.v0) * D.kv; if (!k) { batas(3, (i, u) => { this.pada(KOTAK, D, u, m, .44, h, .2, kode(CAT), w2); if (D.v0 < .1) this.pada(KOTAK, D, u, .35, .6, .7, .3, kode(CAT), K3(wc, .9)); }); lantai(3.8, 0, (j, v) => { if (v > .1) kb(v, .2, .26, w2); }); if (D.v0 < .1) kb(.22, .44, .12, W(.40, .39, .37), BETON); return; }
    lantai(3.8, 0, (j, v) => petak(3, 0, (i, u) => this.jendela(D, u, v + 1.976, .72, 1.12, .26, KUSENW[0], w2)));
  }
  mal(D, k, kb, ada, batas) {
    if (k) return; const s = D.sd, w = CP([.72, .72, .71], cat(s / 255), .3), m = (Math.max(5.3, D.v0) + D.v1) / 2, h = (D.v1 - Math.max(5.3, D.v0)) * D.kv; if (ada(5)) kb(5.05, .34, 1.7, K3(w, .9), LOGAM); if (h > 1 && hb(1, 24, s) < .55) batas(6, (i, u) => this.pada(KOTAK, D, u, m, .24, h, .38, kode(LOGAM), K3(w, 1.05)));
    if (D.v0 < .1) { const t = Math.min(4.9, D.v1 - .1); batas(4, (i, u) => this.pada(KOTAK, D, u, t / 2, .16, t * D.kv, .1, kode(LOGAM), W(.34, .35, .36))); }
  }

  // ---------- atap ----------
  /** benda di atap gedung poligon */
  atap(q, y, s, k) {
    const P = q.p; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, luas = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); z0 = Math.min(z0, a[1]); z1 = Math.max(z1, a[1]); luas += a[0] * b[1] - b[0] * a[1]; } luas = Math.abs(luas) / 2; if (luas < 24) return;
    let m = P[0], M = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > M) { M = l; m = [b[0] - a[0], b[1] - a[1]]; } } const yaw = Math.atan2(m[0], m[1]), sn = Math.sin(yaw), cs = Math.cos(yaw), biji = Math.round(P[0][0] * 7 + P[0][1] * 13); let n = 0; const A = (i) => hb(i, 60, biji), In = this.city.constructor.inP;
    const tempat = (r) => { for (let c = 0; c < 7; c++) { const x = x0 + (x1 - x0) * A(100 + n), z = z0 + (z1 - z0) * A(101 + n); n += 2; if (In(P, x, z) && In(P, x + r, z) && In(P, x - r, z) && In(P, x, z + r) && In(P, x, z - r)) return [x, z]; } return null; };
    const rumah = q.s === S.RUKO || q.s === S.HOUSE || q.s === S.APT, B = (x, z, h, w, t, d, kd, c, hu) => this.tulis(KOTAK, x - sn * d / 2, h + t / 2, z - cs * d / 2, yaw, w, t, d, kd, c, hu);
    if (!k) {
      if (luas > 60 && A(1) < .75) { const p = tempat(2); if (p) { B(p[0], p[1], y, 2.7, 2.5, 3.1, kode(CAT, 0, 2), K3(cat(A(2)), 1)); B(p[0], p[1], y + 2.5, 3.1, .14, 3.5, kode(BETON, 0, 2), BETONW); B(p[0] + sn * 1.57, p[1] + cs * 1.57, y, .9, 2.05, .06, kode(KAYU, 0, 2), W(.25, .14, .07)); } }
      const j = rumah ? 1 + Math.floor(A(3) * Math.min(4, luas / 90)) : A(3) < .5 ? 1 : 0; for (let i = 0; i < j; i++) { const p = tempat(1.1); if (p) this.toren(p[0], y, p[1], yaw, A(20 + i), .6 + 1.4 * A(30 + i), 2); }
      if (!rumah) for (let b = 0, r = Math.min(3, Math.floor(luas / 260)); b < r; b++) { const p = tempat(2.4); if (p) for (let i = 0; i < 4; i++) { const e = (i - 1.5) * 1.35; B(p[0] + cs * e, p[1] - sn * e, y + .25, 1.0, 1.25, .8, kode(AC, 0, 2), ACW[i % 3], A(40 + i)); } } return;
    }
    if (A(4) < .5) { const p = tempat(.8); if (p) this.antena(p[0], y, p[1], yaw, 2.6 + 3 * A(5)); } if (rumah && A(6) < .42) { const p = tempat(1.6); if (p) this.jemuran(p[0], y, p[1], yaw, biji); }
    if (luas > 90) for (let i = 0; i < Math.min(5, luas / 110); i++) { const p = tempat(.8); if (!p) continue; if (rumah) { this.tulis(KOTAK, p[0], y + .33, p[1], yaw, .8, .56, .3, kode(AC, 0, 3), ACW[i % 3], A(50 + i)); } else this.tulis(TANGKI, p[0], y, p[1], 0, .3, .75, .3, kode(TOREN, 1, 3), W(.6, .61, .62)); }
  }
  /** tangki air di atas dudukan */
  toren(x, y, z, yaw, a, kaki, kl) {
    const [w, v] = TORENW[Math.floor(a * 6) % 6], r = .5 + .14 * fr(a * 7), h = 1.15 + .35 * fr(a * 13), sn = Math.sin(yaw), cs = Math.cos(yaw); if (kaki > .9) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) this.tulis(PIPA, x + (i * cs + j * sn) * r * .8, y, z + (j * cs - i * sn) * r * .8, yaw, .045, kaki, .045, kode(LOGAM, 0, kl), BESI); this.tulis(KOTAK, x - sn * r, y + kaki + .04, z - cs * r, yaw, r * 2, .08, r * 2, kode(LOGAM, 0, kl), BESI); } else this.tulis(KOTAK, x - sn * r * 1.15, y + kaki / 2, z - cs * r * 1.15, yaw, r * 2.3, kaki, r * 2.3, kode(BETON, 0, kl), BETONW);
    this.tulis(TANGKI, x, y + kaki + .06, z, 0, r, h, r, kode(TOREN, v, kl), w);
  }
  antena(x, y, z, yaw, h) { const k = kode(LOGAM, 0, 3), c = W(.45, .46, .47); this.tulis(PIPA, x, y, z, 0, .022, h, .022, k, c); this.tulis(KOTAK, x - Math.sin(yaw) * .6, y + h - .05, z - Math.cos(yaw) * .6, yaw, .025, .025, 1.2, k, c); for (let i = 0; i < 5; i++) { const e = i * .26 - .5; this.tulis(KOTAK, x + Math.sin(yaw) * e, y + h - .05, z + Math.cos(yaw) * e, yaw, .62 - i * .07, .014, .014, k, c); } }
  jemuran(x, y, z, yaw, s) { const k = kode(LOGAM, 0, 3), rx = Math.cos(yaw), rz = -Math.sin(yaw); for (const e of [-1.5, 1.5]) this.tulis(PIPA, x + rx * e, y, z + rz * e, 0, .025, 1.75, .025, k, BESI); this.tulis(KOTAK, x, y + 1.72, z, yaw, 3, .012, .012, k, W(.5, .5, .5)); for (let i = 0; i < 5; i++) { const a = hb(i, 61, s), e = (i - 2) * .58, h = .55 + .4 * a; if (a > .85) continue; this.tulis(KOTAK, x + rx * e, y + 1.7 - h / 2, z + rz * e, yaw, .48, h, .02, kode(CUCIAN, 0, 3), CUCI[Math.floor(fr(a * 31) * 8)], a); } }

  // ---------- sumber: panel gedung dan rumah ----------
  buntu(x, z, y) { let b = 0; this.city.polysNear(x, z, 0, (p, X, Z) => { if (!b && (p.H ?? p.h) > y && p.b < y && this.city.constructor.inP(p.p, X, Z)) b = 1; }); return b || (y < 12 && this.city.houseAt(x, z, y) ? 1 : 0); }
  panel(s, i, k) {
    const { P, V, Y, pan } = s, G = this.G, o = pan[i * 6 + 3], st = Y[o * 4], bl = pan[i * 6 + 5]; G.cx = pan[i * 6]; G.cy = pan[i * 6 + 1]; G.cz = pan[i * 6 + 2]; const c = s.C; G.cx = c[o * 3]; G.cy = c[o * 3 + 1]; G.cz = c[o * 3 + 2]; G.b = s.B[o]; G.o = o; G.acak = Y[o * 4 + 3];
    const q = s.T ? s.T.polys[bl] : s.t, y0 = P[o * 3 + 1]; if (!q) return; if (st === S.ROOF) { if (q.s !== S.HOLY && q.s !== S.CANOPY && Math.abs(y0 - (q.h0 ?? q.H0)) < .3) this.atap(s.T ? q : { p: q.p.map((e) => [e[0] + q.ox, e[1] + q.oz]), s: q.s }, y0, 0, k); return; }
    const ax = P[o * 3], az = P[o * 3 + 2], y1 = P[o * 3 + 4], bx = P[o * 3 + 9], bz = P[o * 3 + 11], L = Math.hypot(bx - ax, bz - az); if (L < .5 || y1 - y0 < .4 || Math.abs(P[o * 3 + 3] - ax) + Math.abs(P[o * 3 + 5] - az) > .05) return; const nx = (bz - az) / L, nz = (ax - bx) / L, yaw = Math.atan2(nx, nz);
    if (st === S.EQUIP) { if (!k) this.tulis(KOTAK, (ax + bx) / 2 - nx * .16, y1 + .04, (az + bz) / 2 - nz * .16, yaw, L + .1, .1, .28, kode(BETON), W(.52, .51, .48)); return; }
    const mx = s.x + (ax + bx) / 2, mz = s.z + (az + bz) / 2, ym = (y0 + y1) / 2; if (this.buntu(mx + nx * .9, mz + nz * .9, ym)) return; const D = this.D ||= {}; D.uL = V[(o + 3) * 2]; D.uR = V[o * 2]; D.v0 = V[o * 2 + 1]; D.v1 = V[(o + 1) * 2 + 1]; if (!(D.uR > D.uL + .01) || !(D.v1 > D.v0 + .01)) return;
    D.x = bx; D.y = y0; D.z = bz; D.rx = (ax - bx) / L; D.rz = (az - bz) / L; D.L = L; D.ku = L / (D.uR - D.uL); D.kv = (y1 - y0) / (D.v1 - D.v0); D.yaw = yaw; D.sd = Y[o * 4 + 1]; D.sw = D.sd + 256 * G.acak; D.puncak = Math.abs(y1 - (q.h0 ?? q.H0)) < .3; D.lis = this.lis(st, D.sd); D.sempit = this.buntu(mx + nx * 2, mz + nz * 2, ym); if (D.L / Math.max(1, D.uR - D.uL) > 2.2) return; this.dinding(D, st, k);
  }
  lis(st, s) { return K3(st === S.RUKO ? cat(fr(s / 255 * 11.3)) : st === S.HOUSE ? cat(fr(s / 255 * 13.7)) : st === S.CIVIC ? [.83, .81, .76] : CP(cat(s / 255), [.7, .69, .66], .5), 1.08); }
  rumah(T, i, k) {
    const H = T.r.H, A = H.A, B = H.B, x = A[i * 4], z = A[i * 4 + 1], w = A[i * 4 + 2], d = A[i * 4 + 3], a = B[i * 4], h = B[i * 4 + 1], st = B[i * 4 + 2], sd = B[i * 4 + 3], ca = Math.cos(a), sa = Math.sin(a), G = this.G, F = Math.fround; if (st > 7 || h < 1.8) return; const sb = Math.floor(sd * 255 + .5), f7 = F(sd * F(91.7)), sw = Math.floor(F(F(f7 - Math.floor(f7)) * 255) + .5);
    G.cx = h; G.cy = a; G.cz = sd; G.b = -2; G.o = i; G.acak = sw; const D = this.D ||= {}, pt = PETAK[st], [bw, bt, bd] = pt, nt = bd + Math.max(bd ? 0 : 1, Math.floor((h - bd) / bt + .5)) * bt; let bebas = -1;
    for (let f = 0; f < 4; f++) {
      const lx = f === 0 ? 1 : f === 1 ? -1 : 0, lz = f === 2 ? 1 : f === 3 ? -1 : 0, nx = lx * ca - lz * sa, nz = lx * sa + lz * ca, r = f < 2 ? w / 2 : d / 2, L = f < 2 ? d : w, cx = x + nx * r, cz = z + nz * r, ym = Math.min(h * .5, 2); if (this.buntu(T.x + cx + nx * .9, T.z + cz + nz * .9, ym)) continue; const n = Math.max(1, Math.floor(L / bw + .5));
      D.sempit = this.buntu(T.x + cx + nx * 2, T.z + cz + nz * 2, ym); if (k === 0 && !D.sempit && !this.buntu(T.x + cx + nx * 4, T.z + cz + nz * 4, 2) && !this.buntu(T.x + cx + nx * 6, T.z + cz + nz * 6, 2)) bebas = f; D.rx = nz; D.rz = -nx; D.x = cx - D.rx * L / 2; D.z = cz - D.rz * L / 2; D.y = 0; D.uL = f * 32 * bw; D.uR = D.uL + n * bw; D.v0 = 0; D.v1 = nt; D.L = L; D.ku = L / (n * bw); D.kv = h / nt; D.yaw = Math.atan2(nx, nz); D.sd = sb; D.sw = sb + 256 * sw; D.puncak = false; D.lis = this.lis(st, sb); this.dinding(D, st, k);
      if (k && st === S.HOUSE && hb(f, 70, D.sw) < .4) this.tulis(PIPA, cx - D.rx * (L / 2 - .12) + nx * .06, 0, cz - D.rz * (L / 2 - .12) + nz * .06, 0, .045, h, .045, kode(BINGKAI, 0, 1), W(.55, .54, .50));
    }
    // atap: ukuran sama dengan house() di cityshader.js
    const rk = fr(F(sd * F(17.31))), rh = st === 3 && rk < .87 || st === 4 && rk < .42 || st === 6 && rk < .8 || st === 7 ? Math.min(w, d) * (.2 + .13 * fr(sd * 7.7)) : 0, ov = rh > 0 ? .55 : 0, kk = fr(sd * 3.3) >= .4 ? 1 : .35, hw = w / 2 + ov, hd = d / 2 + ov, W3 = (X, Y, Z) => [x + X * ca - Z * sa, Y, z + X * sa + Z * ca], ac = hb(2, 71, sb + 256 * sw);
    if (rh > 0) {
      if (k) { const e = h - rh * .06, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], gl = st > 5 || rk < (st === 3 ? .6 : .25), kg = fr(sd * 23), kz = fr(sd * 31), g = gl ? kg < .55 ? [.46, .21, .12] : kg < .8 ? [.33, .17, .12] : kg < .93 ? [.38, .33, .29] : [.2, .27, .33] : kz < .45 ? [.5, .49, .47] : kz < .75 ? [.42, .31, .25] : kz < .9 ? [.3, .4, .45] : [.35, .45, .36], nw = K3(g, .92), lp = ac < .5 ? W(.62, .60, .55) : W(.16, .09, .05), nk = kode(NOK, 0, 1);
        C.forEach(([i1, j1], n) => { const [i2, j2] = C[(n + 1) % 4]; this.balok(W3(i1 * hw, e - .07, j1 * hd), W3(i2 * hw, e - .07, j2 * hd), .045, .2, kode(KAYU, 0, 1), lp); }); const pjg = w > d, gx = pjg ? Math.max(0, hw - hd * kk) : 0, gz = pjg ? 0 : Math.max(0, hd - hw * kk), y = h + rh + .03;
        if (gx + gz > .3) this.balok(W3(-gx, y, -gz), W3(gx, y, gz), .3, .15, nk, nw); for (const [i1, j1] of C) this.balok(W3(i1 * hw, e + .03, j1 * hd), W3(pjg ? i1 * gx : 0, y, pjg ? 0 : j1 * gz), .24, .13, nk, nw); if (ac < .3) this.antena(...W3(gx * .5, h + rh * .9, gz * .5), a, 2 + ac * 4); }
      else if (bebas >= 0 && ac > .82 && st === S.HOUSE) { const s = bebas < 2 ? (bebas ? -1 : 1) : 0, t = bebas < 2 ? 0 : bebas === 2 ? 1 : -1, p = W3(s * (w / 2 + 1) + (t ? w / 2 - .9 : 0), 0, t * (d / 2 + 1) + (s ? d / 2 - .9 : 0)); this.toren(p[0], 0, p[2], -a, fr(ac * 37), h + .6, 2); } return;
    }
    if (!k) { const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], ph = .35 + .45 * ac, wr = this.lis(st, sb); C.forEach(([i1, j1], n) => { const [i2, j2] = C[(n + 1) % 4], q = .07, m = (i2 - i1) ? .0 : 0; this.balok(W3(i1 * (w / 2 - q), h + ph / 2 + m, j1 * (d / 2 - q)), W3(i2 * (w / 2 - q), h + ph / 2 + m, j2 * (d / 2 - q)), .15, ph, kode(CAT), wr); }); if (w * d > 26 && ac > .3) this.toren(...W3(w * .22 * (ac > .6 ? 1 : -1), h, d * .2), -a, fr(ac * 37), .5 + ac, 2); }
    else { if (ac < .4) this.antena(...W3(-w * .3, h, d * .25), a, 2 + ac * 5); else if (ac < .7 && w * d > 40) this.jemuran(...W3(w * .1, h, -d * .2), -a + (w > d ? 0 : Math.PI / 2), sb + sw * 7); }
  }

  // ---------- petak di sekitar kamera ----------
  /** sumber = panel satu petak, satu menara, atau rumah satu petak */
  daftar() {
    const L = [], C = this.city, isi = (m, o) => { if (!m.rs) { const g = m.geometry.attributes; m.rs = { ...o, m, k: m.kisi, pan: m.pan, P: g.position.array, V: g.uv.array, Y: g.aSty.array, R: g.aRel, C: g.aCtr.array, B: g.aBld.array, ada: [[], []] }; } return m.rs; };
    for (const T of C.tiles.values()) { if (!T) continue; if (T.pm?.kisi) L.push(isi(T.pm, { x: T.x, z: T.z, T })); if (T.r.H.n) L.push(T.rs ||= { x: T.x, z: T.z, T, rmh: 1, ada: [[], []] }); } for (const t of C.det || []) if (t.mesh?.kisi && !t.build) L.push(isi(t.mesh, { x: t.fx * 2000, z: t.fz * 2000, t })); return L;
  }
  pindai(c, R) {
    const L = this.daftar(), ada = new Set(L), ts = this.city.ts, gs = ts / 40; this.antre.length = 0; for (const s of this.src.keys()) if (!ada.has(s)) { for (const A of s.ada) A.forEach((q) => this.buang(q)); s.ada = [[], []]; this.src.delete(s); }
    const uji = (s, j, x, y, z, r) => { const d = Math.max(0, Math.hypot(x - c.x, y - c.y, z - c.z) - r); for (let k = 0; k < 2; k++) { const Rk = R * (k ? .5 : 1), q = s.ada[k][j]; if (q) { if (d > Rk * 1.12 + 6) { this.buang(q); s.ada[k][j] = null; } } else if (d < Rk) this.antre.push([d + k * 6, s, j, k, x, y, z]); } };
    for (const s of L) {
      if (c.x < s.x - R - 60 || c.z < s.z - R - 60 || c.x > s.x + ts + R + 60 || c.z > s.z + ts + R + 60) { if (this.src.has(s)) { for (const A of s.ada) A.forEach((q) => this.buang(q)); s.ada = [[], []]; this.src.delete(s); } continue; } this.src.set(s, 1);
      if (s.rmh) { const X = c.x - s.x, Z = c.z - s.z, q = R * 1.12 + 45, H = s.T.r.H; for (let b = Math.max(0, Math.floor((Z - q) / gs)); b <= Math.min(39, Math.floor((Z + q) / gs)); b++) for (let a = Math.max(0, Math.floor((X - q) / gs)); a <= Math.min(39, Math.floor((X + q) / gs)); a++) { const j = b * 40 + a; if (H.grid[j + 1] > H.grid[j]) uji(s, j, s.x + (a + .5) * gs, 4, s.z + (b + .5) * gs, 36); } for (const A of s.ada) A.forEach((e, j) => { if (e && Math.max(Math.abs((j % 40 + .5) * gs - X), Math.abs((Math.floor(j / 40) + .5) * gs - Z)) > q + 30) { this.buang(e); A[j] = null; } }); }
      else { const K = s.k.c; for (let j = 0; j < K.length / 3; j++) uji(s, j, s.x + K[j * 3], K[j * 3 + 1], s.z + K[j * 3 + 2], 27); }
    }
    this.antre.sort((a, b) => b[0] - a[0]);
  }
  buang(q) { if (!q || !q.isi) return; for (let i = 0; i < q.isi.length; i += 2) this.K[q.isi[i]].lepas(q.isi[i + 1]); this.jumlah -= q.n; q.isi = null; }
  buat([, s, j, k]) {
    const isi = this.isi = [], G = this.G, n0 = this.jumlah; for (const q of this.kini) q.n = 1e9; G.ox = s.x; G.oz = s.z; if (s.rmh) { const H = s.T.r.H; G.r = s.T.hd; G.w = 2; for (let i = H.grid[j]; i < H.grid[j + 1]; i++) this.rumah(s.T, H.list[i], k); } else { G.r = s.R.array; G.w = 4; const K = s.k; for (let i = K.o[j]; i < K.o[j + 1]; i++) this.panel(s, K.l[i], k); }
    s.ada[k][j] = { isi, n: this.jumlah - n0 };
  }
  /** kerusakan berubah: salin lepasnya panel dan rumah ke semua bagian yang menempel */
  segarkan(s) {
    const a = s.rmh ? s.T.hd : s.R.array, w = s.rmh ? 2 : 4; for (const A of s.ada) for (const q of A) if (q?.isi) for (let i = 0; i < q.isi.length; i += 2) { const K = this.K[q.isi[i]], p = q.isi[i + 1], PG = K.pg; let u = 0; for (let e = p * PG; e < (p + 1) * PG; e++) { if (!K.a[e * ST + 12]) continue; const o = K.o[e] * w; for (let m = 0; m < w; m++) if (K.a[e * ST + 4 + m] !== a[o + m]) { K.a[e * ST + 4 + m] = a[o + m]; u = 1; } } if (u) K.kotor.add(p); }
  }
  update(dt, P, lihat) {
    const c = this.env.cam.position, q = this.env.q.rin || 0, R = lihat && q ? q + Math.min(70, c.distanceTo(P.pos) * 1.3) : 0; U.uRin.value.set(c.x, c.y, c.z, R); this.g.visible = R > 0; if (!R) return;
    for (const s of this.src.keys()) { const v = s.rmh ? s.T.cells.reduce((a, e) => a + e.m.geometry.attributes.iT.version, 0) : s.R.version; if (v !== s.ver) { if (s.ver !== undefined) this.segarkan(s); s.ver = v; } }
    this.t -= dt; const pindah = c.distanceTo(this.pc); if (this.t <= 0 && (pindah > 3 || Math.abs(R - this.R0) > 12) || pindah > 12 || this.t < -1.2 || (this.ku ||= 0) !== this.city.tiles.size + (this.city.det?.size || 0) * 100) { this.ku = this.city.tiles.size + (this.city.det?.size || 0) * 100; if (pindah > 60) this.gesa = 1.5; this.t = .25; this.pc.copy(c); this.R0 = R; this.pindai(c, R); }
    this.gesa = Math.max(0, (this.gesa || 0) - dt); if (this.antre.length) { const t0 = performance.now(), b = this.gesa > 0 ? 7 : 1.6; do this.buat(this.antre.pop()); while (this.antre.length && performance.now() - t0 < b); if (!this.antre.length || (this.jb = (this.jb || 0) + 1) % 20 === 0) this.env.bay.kotor = 1; }
    for (const K of this.K) K.kirim();
  }
}
