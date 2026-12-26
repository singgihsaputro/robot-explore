// Kerumunan: puluhan ribu orang yang bersorak, merekam, antre, atau berjalan. Yang dekat memakai badan 3D, yang jauh memakai gambar orang yang sama dari segala arah.
// Letak dan sifat tiap orang ditulis sekali; goyang, loncat, menyibak, dan bubar dihitung di shader mengikuti ketukan lagu. Tidak ada korban: orang menyingkir atau lari keluar.
import * as THREE from 'three';
import { U, UNI, NOISE, KABUT, std } from './shared.js';
import { PANTUL } from './pantul.js';
import { Rangka, gaya, genggam, NT } from './tubuh.js';
import { pahat, pasang } from './pahat.js';

const TAU = Math.PI * 2, { sin, cos, min, max, floor, hypot, abs } = Math, V3 = THREE.Vector3;
/** gaya badan */
export const GAYA = { ayun: 0, loncat: 1, kepal: 2, film: 3, santai: 4, jalan: 5 };
/** rupa penonton: [batas acak, susunan badan] */
const RUPA = [[.30, { sosok: 'wanita', rambut: 'kuncir', atasan: 'kaos', bawahan: 'panjang', bawaan: 'kosong' }], [.58, { sosok: 'wanita', rambut: 'kerudung', atasan: 'kaos', bawahan: 'rok', bawaan: 'kosong' }], [.72, { sosok: 'wanita', rambut: 'kerudung', atasan: 'jaket', bawahan: 'panjang', bawaan: 'kosong' }], [.88, { sosok: 'pria', rambut: 'pendek', atasan: 'kaos', bawahan: 'panjang', bawaan: 'kosong' }], [1.01, { sosok: 'pria', rambut: 'pendek', atasan: 'jaket', bawahan: 'panjang', bawaan: 'ransel' }]];
export const rupaAcak = (r) => RUPA.findIndex((e) => r < e[0]);
const NR = RUPA.length, NG = 7, NA = 5, NE = 3, SEL = NG * NA * NE, KOL = 32, EL = [6, 30, 58], ND = 16;

/** uniform bersama: uKt [fase tiap dua ketukan, semangat, detik sejak bubar atau -1, -], uUsik bola penyibak, uDkt jarak orang 3D, uPst pusat keliling */
export const uR = { uKt: { value: new THREE.Vector4(0, .5, -1, 0) }, uUsik: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uDkt: { value: 0 }, uPst: { value: new THREE.Vector4(0, 0, 126, 147) }, uGs: { value: null }, uAtl: { value: null }, uPola: { value: new THREE.Vector4(0, 0, 0, 1) }, uPw: { value: [new THREE.Color(.42, .10, 1), new THREE.Color(1, .28, .92), new THREE.Color(.9, .85, 1)] }, uTulis: { value: null }, uPx: { value: new THREE.Vector2(700, 1.7) } };

/** letak kepalan tangan kanan dan condong tongkatnya, dipakai gerak badan (JavaScript) dan tongkat cahaya (GLSL) */
const TANGAN = (g, a) => g === 0 ? [-.20 + .25 * sin(a), 1.80 - .05 * sin(a) ** 2, .22] : g === 1 ? [-.27, 1.74 + .11 * cos(2 * a), .22] : [-.22, 1.56 + .17 * cos(2 * a), .36], CONDONG = (g, a) => [g ? 0 : -.42 * sin(a), g === 2 ? .5 : .12];
const TANGAN_GL = 'vec3 tanganP(float g,float f,float m){float a=6.2831853*f,s=sin(a);return g<.5?vec3(-.20*m+.25*s,1.80-.05*s*s,.22):g<1.5?vec3(-.27*m,1.74+.11*cos(2.*a),.22):g<2.5?vec3(-.22*m,1.56+.17*cos(2.*a),.36):vec3(-.06*m,1.70,.34);}vec2 condongP(float g,float f){return vec2(g<.5?-.42*sin(6.2831853*f):0.,g>1.5?.5:.12);}';
let gerak = null;
/** gerak bersorak direkam ke tekstur: tiap gaya 16 pose dalam satu putaran */
function sorak() {
  if (gerak) return gerak; const R = new Rangka(), d = new Float32Array(NT * 3 * 6 * ND * 4), o = new Float32Array(NT * 16), T = new V3(), H = new V3(), W = new V3(), Q = new V3();
  for (let g = 0; g < 6; g++) for (let i = 0; i < ND; i++) {
    const a = i / ND * TAU, turun = max(0, cos(2 * a)); gaya(R, g === 5 ? { ph: i / ND, g: 1 } : { ph: 0, g: 0, t: g === 4 ? sin(a) * .9 : .8 + g, jongkok: g === 1 ? .26 * turun : g < 3 ? .07 * turun : 0, miring: g === 0 ? .06 * sin(a) : 0, dongak: g < 3 ? -.10 : 0, napas: .5, dalam: .3 });
    if (g < 3) { const [m, n] = CONDONG(g, a); genggam(R, 0, T.set(...TANGAN(g, a)), W.set(.62, 0, .78), Q.set(-sin(m), cos(m) * cos(n), cos(m) * sin(n)), H.set(-1, -.55, -.1), 1, 1.4, W); if (g === 1) { R.raih(1, T.set(.27, 1.78 + .11 * cos(2 * a), .19), H.set(1, -.35, .2), 1); R.put(8, 0, 0, -1.35); R.hitung(8, 9); } else R.raih(1, T.set(.16, 1.10 + .02 * turun, .24), H.set(.8, -.6, -.3), .9); }
    if (g === 3) { R.raih(0, T.set(-.06, 1.60, .32), H.set(-1, -.35, .2), 1); R.raih(1, T.set(.07, 1.60, .32), H.set(.7, -.8, 0), 1); R.sk = 1; R.put(12, 0, 0, .5); R.hitung(9); }
    R.selesai(o); for (let j = 0; j < NT; j++) for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) d[((g * ND + i) * NT * 3 + j * 3 + r) * 4 + q] = o[j * 16 + q * 4 + r];
  }
  gerak = new THREE.DataTexture(d, NT * 3, 6 * ND, THREE.RGBAFormat, THREE.FloatType); gerak.needsUpdate = true; return gerak;
}

/** warna baju tiap orang dari benihnya: 0 atasan, 1 bawahan, 3 kulit */
const WARNA = `vec3 wrK(int i,float s){float a=fract(s*13.7),b=fract(s*37.3),c=fract(s*61.1);if(i==3)return mix(vec3(.24,.125,.072),vec3(.52,.325,.215),a);vec3 h=.5+.5*cos(6.283*(b+vec3(0.,.33,.67)));
if(i==0)return c<.32?mix(vec3(.085,.030,.21),vec3(.27,.14,.47),b):c<.50?vec3(.64,.63,.63)*(.75+.3*b):c<.72?vec3(.028,.027,.034)*(1.+b):c<.86?mix(vec3(.38,.29,.56),vec3(.60,.50,.72),b):mix(vec3(dot(h,vec3(.33))),h,.55)*(.12+.45*fract(s*91.));
return a<.42?vec3(.045,.075,.16):a<.66?vec3(.03):a<.84?vec3(.24,.19,.12):vec3(.13);}`;
/** gerak akar badan yang sama untuk badan 3D, gambar jauh, dan tongkat cahaya. iA letak dan arah, iB rupa, gaya, benih, pegangan (1 tongkat, 2 ponsel) */
const GERAK = `attribute vec4 iA,iB;uniform vec4 uKt,uUsik[4],uPst;${TANGAN_GL}
void gerakP(out vec3 p,out float yw,out float f,out float ada){float sd=iB.z,g=iB.y;p=iA.xyz;yw=iA.w;ada=1.;
  if(g>4.5){float v=.85+.55*fract(sd*3.7),s=fract(sd*17.1)<.5?1.:-1.,lr=uKt.z>=0.?max(0.,uKt.z-fract(sd*23.7)*11.):0.,a=iA.x+s*(v*uTime+2.*lr)/(136.*iA.z),c=cos(a),d=sin(a);p=vec3(uPst.x+c*uPst.z*iA.z,iA.y,uPst.y+d*uPst.w*iA.z);yw=atan(-d*uPst.z*s,c*uPst.w*s);f=fract((uTime*v+2.*lr)/1.32+sd*9.);ada=1.-smoothstep(2.5,4.5,lr);}
  else{f=uKt.x+(fract(sd*7.31)-.5)*.11;float e=uKt.y*(.4+.6*fract(sd*5.3))*(g>3.5?.0:1.);p.y+=(g>.5&&g<1.5?.25:.035)*e*abs(sin(6.2831853*f));yw+=(fract(sd*29.3)-.5)*.35;}
  vec2 o=p.xz-uPst.xy;float ts=step(1.8,iA.y)*step(g,4.5);vec2 ar=normalize(o/(uPst.zw*uPst.zw)+1e-9);
  for(int i=0;i<4;i++){vec4 b=uUsik[i];if(b.w<=0.||abs(p.y-b.y)>b.w+2.5)continue;vec2 q=p.xz-b.xz;float l=length(q);if(l<b.w){q=l>.01?q/l:ar;float m=(b.w-l)*(.82+.3*fract(sd*11.));p.xz+=q*m;p.y+=ts*dot(q,ar)*m*.45;}}
  if(uKt.z>=0.&&g<4.5){float t=uKt.z-fract(sd*23.7)*11.;if(t>0.){vec2 e=o/uPst.zw,h=ar;if(iA.y<1.&&dot(e,e)>1.04)h=normalize(vec2(-ar.y,ar.x)*(fract(sd*17.1)<.5?1.:-1.)+ar*.12);float m=t*(2.2+1.6*fract(sd*3.1)),k=uKt.w>.5?-1.:1.;p.xz+=h*m;p.y+=ts*m*.45;yw=atan(h.x*k,h.y*k);f=fract(uTime*1.9+sd);ada=1.-smoothstep(2.5,4.5,t);}}
}`;

/** badan 3D untuk yang dekat */
const BADAN_VP = GERAK + `attribute vec4 aJ,aW,aM;varying vec4 vM;varying vec3 vL,vLN;flat varying float vSd;uniform highp sampler2D uGs;
mat3x4 bar(int j,int y){return mat3x4(texelFetch(uGs,ivec2(j,y),0),texelFetch(uGs,ivec2(j+1,y),0),texelFetch(uGs,ivec2(j+2,y),0));}
void penonton(inout vec3 P,inout vec3 N){vec3 p;float yw,f,ada;gerakP(p,yw,f,ada);vSd=iB.z;float r=fract(f)*${ND}.,k=fract(r);int b=int(iB.y+.5)*${ND},a=int(r)%${ND},a1=(a+1)%${ND};mat3x4 m=mat3x4(0.);for(int i=0;i<2;i++){float w=aW[i];if(w<.002)continue;int j=int(aJ[i]+.5)*3;m+=(bar(j,b+a)*(1.-k)+bar(j,b+a1)*k)*w;}m*=1./max(.2,aW.x+aW.y);
P=vec4(P,1.)*m;N=normalize(vec4(N,0.)*m);float s=(.93+.11*fract(iB.z*7.7))*step(.5,ada),c=cos(yw),d=sin(yw);P*=s;P.xz=vec2(P.x*c+P.z*d,-P.x*d+P.z*c);N.xz=vec2(N.x*c+N.z*d,-N.x*d+N.z*c);P+=p;}`;
const BADAN_FC = `{float k=floor(vM.x+.5);vec3 c;hR=.86;float n=texture2D(uNoise,vec2(vL.x+vL.z*.7,vL.y)*vec2(5.,3.)).r;
if(k<.5||k>23.5){c=wrK(3,vSd)*(.95+.12*n);hR=.55;if(k<.5&&vL.y>1.45&&vL.z>.03){vec2 e=vec2(abs(vL.x)-.0305,vL.y-1.5665);c=mix(c,vec3(.022,.016,.013),smoothstep(1.2,.8,length(e/vec2(.0150,.0062)))*.88);c=mix(c,vec3(.02),smoothstep(1.2,.8,length((e-vec2(.002,.0175))/vec2(.018,.0040)))*.8);c=mix(c,c*vec3(.85,.42,.38),smoothstep(1.2,.8,length(vec2(vL.x,vL.y-1.4985)/vec2(.0225,.0068)))*.8);}}
else if(k<1.5||k>18.5&&k<19.5||k>6.5&&k<7.5)c=wrK(0,vSd)*(.82+.32*n)*(k>6.5&&k<7.5?.85:1.);else if(k<2.5)c=wrK(1,vSd)*(.78+.40*n);else if(k<3.5){c=vec3(.018,.013,.011)*(.7+.8*n);hR=.5;}else if(k<4.5)c=mix(vec3(.04),vec3(.55),step(.6,fract(vSd*19.)));else if(k<5.5)c=wrK(0,vSd*3.3)*.35;else if(k<6.5){c=vec3(.02);if(vL.z>.03)totalEmissiveRadiance+=vec3(.35,.45,.7);}else if(k<11.5)c=vec3(.66);else if(k<16.5)c=vec3(.5);else c=vec3(.55);diffuseColor.rgb=c*vM.w;}`.replace(/if\(vL\.z>\.03\)totalEmissiveRadiance[^;]+;/, '');

/** gambar orang untuk yang jauh: arah 0..4 (depan ke belakang, sisi kanan dicermin), tinggi pandang 3, gaya 7. Cahaya dan kabut dihitung per titik sudut supaya puluhan ribu orang tetap ringan */
const JAUH_VP = UNI + NOISE + PANTUL + KABUT + GERAK + WARNA + `
uniform float uDkt;uniform vec2 uTrg;uniform vec4 uTerang;uniform highp sampler2DShadow uB0,uB1,uB2,uB3;uniform mat4 uBm[4];uniform vec4 uBp[4];
varying vec2 vU;varying vec3 vC0,vC1,vK,vT,vS;
float bay(highp sampler2DShadow S,int i,vec3 p,float b,out float w){vec3 s=(uBm[i]*vec4(p,1.)).xyz;w=uBp[i].w>.5?smoothstep(.5,.45,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.):0.;return w>0.?textureLod(S,vec3(s.xy,s.z-b/uBp[i].z),0.):1.;}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0.);vC0=vC1=vK=vT=vS=vec3(0.);vec3 p;float yw,f,ada;gerakP(p,yw,f,ada);if(ada<.5)return;
  vec3 V=cameraPosition-p;V.y-=1.;float L=length(V);if(L<uDkt)return;V/=L;float az=atan(V.x,V.z)-yw;az-=6.2831853*floor(az/6.2831853+.5);float m=az<0.?-1.:1.,ia=floor(abs(az)/.7853982+.5),el=asin(clamp(V.y,-1.,1.)),ie=el<.31?0.:el<.77?1.:2.,g=iB.y,sd=iB.z;
  if(g>4.5)g=fract(f*2.)<.5?5.:6.;float n=floor(iB.x+.5)*${SEL}.+g*${NA * NE}.+ie*${NA}.+ia;vec2 sl=vec2(mod(n,${KOL}.),floor(n/${KOL}.));
  vec3 X=normalize(cross(vec3(0.,1.,0.),V)+vec3(1e-5,0.,0.)),Y=cross(V,X);float s=.93+.11*fract(sd*7.7);vec2 q=vec2(position.x*1.2,position.y*2.4-.2)*s;vec3 P=p+X*q.x+Y*q.y;
  if(g<.5)P+=X*(position.y>.9?1.:0.)*.41*sin(6.2831853*f)*dot(vec3(cos(yw),0.,-sin(yw)),X);
  vU=(sl+vec2(.5+position.x*m,position.y))/uTrg;vec3 N=normalize(X*position.x*2.8+V*.75+vec3(0.,.35,0.)),bp=p+vec3(0.,1.35,0.);
  float w0,w1,w2,w3,s2=bay(uB2,2,bp,.35,w2),s3=bay(uB3,3,bp,2.,w3),s1=bay(uB1,1,bp,.12,w1),sh=mix(mix(1.,s3,w3),s2,w2)*mix(1.,s1,w1),cl=textureLod(uNoise,p.xz*.00016+uTime*.0009,0.).r*.65+textureLod(uNoise,p.xz*.0006-uTime*.0012,0.).g*.35;sh*=mix(1.,mix(.38,1.,smoothstep(.33,.45,cl)),(1.-uNight)*.85);
  vec2 lg=langit(P,vec3(0.,1.,0.));vec3 sk=mix(uHor,uZen,.45+.25*N.y);sk=mix(sk,vec3(dot(sk,vec3(.3,.59,.11))),.4*smoothstep(.12,.42,uSunDir.y)*(1.-uNight))*uTerang.x+uTerang.y*.318;
  // badan bagian bawah terhalang orang di sekitarnya
  float ao=mix(.40,1.,smoothstep(.10,.62,position.y));vec3 c=uSunCol*.318*sh*max(dot(N,uSunDir),0.)*mix(.5,1.,ao)+sk*mix(.45,1.,lg.x)*.85*ao;
  if(uNight>.01)c+=vec3(1.,.56,.27)*uNight*.117*nyala(P)*exp(-max(P.y,0.)*.045)*ao;c+=konser(P,N)*ao;if(uSem>.5)c=smc(c,P);
  if(uSuar.w>.001){vec3 l=P-uSuar.xyz;float d=length(l);l/=max(d,.001);float k=dot(l,uSuarD);if(k>uSuarC.w){float e=smoothstep(uSuarC.w,mix(uSuarC.w,1.,.72),k);e*=e*smoothstep(.4,1.6,d)*(1.-smoothstep(uSuarR.y*1.04+1.5,uSuarR.y*1.18+6.,d));c+=uSuarC.rgb*uSuar.w*e*(max(dot(N,-l),0.)*.7+.3)/(1.+d*d/(uSuarR.x*uSuarR.x));}}
  vS=applyFog(vec3(0.),P);vT=(applyFog(vec3(1.),P)-vS)*c;vC0=wrK(0,sd);vC1=wrK(1,sd);vK=wrK(3,sd);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const JAUH_FP = `uniform sampler2D uAtl;varying vec2 vU;varying vec3 vC0,vC1,vK,vT,vS;
void main(){vec4 t=texture2D(uAtl,vU,-.4);if(t.a<.42)discard;t.rgb/=t.a;gl_FragColor=vec4((vC0*t.r+vC1*t.g+vK*t.b+vec3(.012,.009,.008))*vT+vS,1.);}`;

/** tongkat cahaya dan layar ponsel: titik terang di tangan. Pola warna menurut letak kursi; uTulis = gambar yang terbentuk di tribun */
export const POLA = `uniform vec4 uPola;uniform vec3 uPw[3];uniform sampler2D uTulis;
vec3 satuP(float id,vec3 q,float sd,float a,float b,out float k){k=1.;float e=length(q.xz/vec2(126.,147.)),r=q.y*.09,j=fract(sd*47.7);
  if(id<.5){k=.62+.38*sin(uTime*1.1+sd*40.);return mix(uPw[0],uPw[1],step(.82,j));}
  if(id<1.5){float w=.5+.5*sin(a*3.-b*1.5708);k=.18+1.1*w*w*w;return mix(uPw[0],uPw[1],w*w);}
  if(id<2.5){float w=fract(e*2.2+r*.3-b*.25);k=.15+1.2*smoothstep(.45,1.,w);return mix(uPw[0],uPw[2],smoothstep(.86,1.,w));}
  if(id<3.5){float s=step(.5,fract(a*1.2732+floor(b)*.5));k=s>.5?1.1:.45;return mix(uPw[0],uPw[2],s);}
  if(id<4.5){float t=step(.72,fract(j*7.+floor(b*2.)*.37));k=.25+1.3*t;return mix(uPw[0],uPw[2],t);}
  if(id<5.5){vec2 u=vec2((a+2.72)/2.30,(q.y-2.)/30.5);float g=q.y>1.9&&q.z<6.&&u.x>0.&&u.x<1.?texture2D(uTulis,u).r:0.;k=mix(.20,1.5,g);return mix(uPw[0],uPw[2],g);}
  float f=pow(max(0.,1.-fract(b)),2.);k=.3+1.4*f;return mix(uPw[1],uPw[2],f*step(.5,j));}
vec3 polaP(vec3 q,float sd,float b){float a=atan(q.z/147.,q.x/126.),k1,k2;vec3 A=satuP(uPola.x,q,sd,a,b,k1)*k1;if(uPola.z>.001)A=mix(A,satuP(uPola.y,q,sd,a,b,k2)*k2,uPola.z);return A*uPola.w;}`;
const TITIK_VP = UNI + NOISE + GERAK + POLA + `uniform vec2 uPx;uniform float uDkt;varying vec3 vC;varying float vG;
void main(){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vC=vec3(0.);vG=0.;if(iB.w<.5)return;vec3 p;float yw,f,ada;gerakP(p,yw,f,ada);if(ada<.5)return;
  vec3 V=cameraPosition-p;float L=length(V),az=atan(V.x,V.z)-yw;az-=6.2831853*floor(az/6.2831853+.5);float m=az<0.&&L>uDkt?-1.:1.,s=.93+.11*fract(iB.z*7.7);vec3 h=tanganP(iB.y,f,m)*s;bool tk=iB.w<1.5;if(tk){vec2 e=condongP(iB.y,f);h+=vec3(-sin(e.x),cos(e.x)*cos(e.y),cos(e.x)*sin(e.y))*.215*s;}float c=cos(yw),d=sin(yw);vec3 P=p+vec3(h.x*c+h.z*d,h.y,-h.x*d+h.z*c);
  vec4 q=projectionMatrix*viewMatrix*vec4(P,1.);float ps=(tk?.30:.20)*uPx.x/max(q.w,.1);vG=clamp(ps/uPx.y,.0,1.);gl_PointSize=clamp(ps,uPx.y,90.);
  vec3 w=tk?polaP(vec3(p.x-uPst.x,iA.y,p.z-uPst.y),iB.z,uKt.x*2.):vec3(.55,.68,1.)*(.35+.25*step(.6,fract(iB.z*9.1)))*smoothstep(1.9,.8,abs(az));vC=w*mix(.55+.45*vG,1.,step(1.,vG))*mix(.24,1.,uNight)*(1.-uUnder)*(tk?1.:smoothstep(3.,9.,L));
  vC*=exp(-L*uFogDen*exp(-uFogH*max(cameraPosition.y,0.))*.8);gl_Position=q;}`;
const TITIK_FP = 'varying vec3 vC;varying float vG;void main(){vec2 u=gl_PointCoord*2.-1.;float r=dot(u,u);if(r>1.)discard;float h=(1.-r);float c=exp(-r*26.);gl_FragColor=vec4(vC*mix(1.5,h*h*.55+c*3.,smoothstep(.0,1.,vG)),0.);}';
const TAMBAH = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

/** tongkat cahaya 3D untuk yang dekat: gagang dan kelopak bunga bungur di ujungnya */
function tongkat() {
  const P = [], N = [], K = [], I = [], v = (x, y, z, a, b, c, k) => (P.push(x, y, z), N.push(a, b, c), K.push(k), P.length / 3 - 1); const n = 7;
  for (const [y0, y1, r, k] of [[-.075, .14, .0125, 0], [.14, .16, .021, 0]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, o = [v(cos(a) * r, y0, sin(a) * r, cos(a), 0, sin(a), k), v(cos(a) * r, y1, sin(a) * r, cos(a), 0, sin(a), k), v(cos(b) * r, y1, sin(b) * r, cos(b), 0, sin(b), k), v(cos(b) * r, y0, sin(b) * r, cos(b), 0, sin(b), k)]; I.push(o[0], o[1], o[2], o[0], o[2], o[3]); }
  const m = 24, R = (a) => .048 + .016 * abs(cos(a * 3)) ** .6; for (const s of [1, -1]) { const c = v(0, .215, .020 * s, 0, 0, s, 1.25); for (let i = 0; i < m; i++) { const a = i / m * TAU, b = (i + 1) / m * TAU, p = v(sin(a) * R(a), .215 + cos(a) * R(a), .006 * s, sin(a) * .6, cos(a) * .6, s * .6, .8), q = v(sin(b) * R(b), .215 + cos(b) * R(b), .006 * s, sin(b) * .6, cos(b) * .6, s * .6, .8); I.push(c, p, q); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return g;
}

export class Ramai {
  constructor(env, q) {
    this.env = env; this.q = q; this.G = []; this.sel = new Map(); this.siap = 0; this.nm = q.part < .5 ? 60 : q.part < .9 ? 170 : 280; this.jj = q.part < .5 ? 6 : 10; this.uT = { value: new THREE.Vector4(1, 0, 0, 0) }; uR.uGs.value = sorak();
    const w = this.lb = q.part < .5 ? 40 : 64, ro = Math.ceil(NR * SEL / KOL); this.uk = [KOL, ro]; this.rt = new THREE.WebGLRenderTarget(KOL * w, ro * w * 2, { samples: 4, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 2 }); uR.uAtl.value = this.rt.texture; this.dekat = []; this.L3 = [];
    this.mJ = new THREE.ShaderMaterial({ vertexShader: JAUH_VP, fragmentShader: JAUH_FP, uniforms: { ...U, ...uR, uTrg: { value: new THREE.Vector2(KOL, ro) }, uTerang: this.uT }, side: 2 });
    this.mT = new THREE.ShaderMaterial({ vertexShader: TITIK_VP, fragmentShader: TITIK_FP, uniforms: { ...U, ...uR }, ...TAMBAH });
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.5, .645, 0, .5, .645, 0, -.5, 1, 0, .5, 1, 0], 3)); pg.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]); this.pg = pg;
    this.grup = new THREE.Group(); env.scene.add(this.grup); this.pesan();
  }
  /** badan 3D dipesan ke pekerja latar; setelah lengkap, gambar jauhnya dipanggang sekali */
  pesan() {
    let sisa = NR * 2; RUPA.forEach(([, c], i) => { this.dekat[i] = []; [.15, .075].forEach((D, k) => pahat(c, D, (L) => { this.dekat[i][k] = this.buatDekat(L, k ? this.nm : min(this.nm, 60)); if (!--sisa) { this.panggang(); this.siap = 1; } })); });
    const g = tongkat(), n = this.nm; this.tk = this.isi(g, n); const m = this.tk.m = new THREE.Mesh(g, std({ roughness: .45 }, { key: 'tongkat', vp: GERAK + POLA + 'uniform vec4 uKm;attribute float aK;varying float vKk;varying vec3 vCk;void tkt(inout vec3 P,inout vec3 N){vec3 p;float yw,f,ada;gerakP(p,yw,f,ada);float s=(.93+.11*fract(iB.z*7.7)),g=iB.y,a=condongP(g,f).x,b=condongP(g,f).y;vec3 h=tanganP(g,f,1.)*s;vec2 q=vec2(P.x*cos(a)-P.y*sin(a),P.x*sin(a)+P.y*cos(a));P=vec3(q.x,q.y*cos(b)-P.z*sin(b),q.y*sin(b)+P.z*cos(b));q=vec2(N.x*cos(a)-N.y*sin(a),N.x*sin(a)+N.y*cos(a));N=vec3(q.x,q.y*cos(b)-N.z*sin(b),q.y*sin(b)+N.z*cos(b));P=P*step(.5,ada)+h;float c=cos(yw),d=sin(yw);P.xz=vec2(P.x*c+P.z*d,-P.x*d+P.z*c);N.xz=vec2(N.x*c+N.z*d,-N.x*d+N.z*c);P+=p;vKk=aK;vCk=polaP(vec3(p.x-uPst.x,iA.y,p.z-uPst.y),iB.z,uKt.x*2.);}', vn: 'vec3 pP=position,pN=normal;tkt(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: 'varying float vKk;varying vec3 vCk;', fc: 'diffuseColor.rgb=vKk>.1?vec3(.35,.28,.45):vec3(.030,.022,.045);', fe: 'if(vKk>.1)totalEmissiveRadiance+=vCk*(.35+2.1*pow(clamp(vKk-.6,0.,1.),1.5)*1.6)*mix(.6,1.,uNight);' }, uR)); m.frustumCulled = false; m.visible = false; this.grup.add(m);
  }
  isi(g, n) { const A = () => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; }, o = { g, max: n, n: 0, iA: A(), iB: A() }; g.setAttribute('iA', o.iA); g.setAttribute('iB', o.iB); g.instanceCount = 0; return o; }
  buatDekat(L, n) { const g = pasang(new THREE.InstancedBufferGeometry(), L), o = this.isi(g, n), m = o.m = new THREE.Mesh(g, std({ roughness: .82 }, { key: 'penonton', vp: BADAN_VP, vn: 'vec3 pP=position,pN=normal;vLN=normal;vM=aM;penonton(pP,pN);objectNormal=pN;', vt: 'transformed=pP;vL=position;', fp: 'varying vec4 vM;varying vec3 vL,vLN;flat varying float vSd;float hR;' + WARNA, fc: BADAN_FC, fr: 'roughnessFactor=hR;', fe: 'if(vM.x>5.5&&vM.x<6.5&&vLN.x<-.5)totalEmissiveRadiance+=vec3(.30,.40,.62)*(.6+.4*uNight);' }, uR)); m.frustumCulled = false; m.receiveShadow = true; m.visible = false; this.grup.add(m); return o; }
  /** gambar tiap rupa, gaya, arah, dan tinggi pandang ke satu lembar: r atasan, g bawahan, b kulit, a badan */
  panggang() {
    const r = this.env.r, [K, B] = this.uk, S = new THREE.Scene(), cam = new THREE.Camera(), rt0 = r.getRenderTarget(), ac = r.autoClear, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), mt = new THREE.ShaderMaterial({ side: 2, uniforms: { uGs: uR.uGs, uNoise: U.uNoise }, vertexShader: `attribute vec4 aJ,aW,aM,iS;varying vec4 vM;varying vec3 vL,vLN,vN;uniform highp sampler2D uGs;mat3x4 bar(int j,int y){return mat3x4(texelFetch(uGs,ivec2(j,y),0),texelFetch(uGs,ivec2(j+1,y),0),texelFetch(uGs,ivec2(j+2,y),0));}
      void main(){int y=int(iS.x+.5);mat3x4 m=mat3x4(0.);for(int i=0;i<2;i++)if(aW[i]>.002)m+=bar(int(aJ[i]+.5)*3,y)*aW[i];m*=1./max(.2,aW.x+aW.y);vec3 P=vec4(position,1.)*m,N=normalize(vec4(normal,0.)*m);vM=aM;vL=position;vLN=normal;vN=N;float a=iS.y,e=iS.z;vec3 V=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)),X=normalize(cross(vec3(0.,1.,0.),V)),Y=cross(V,X);vec2 q=vec2(dot(P,X)/1.2,(dot(P,Y)+.2)/2.4);q=clamp(q,vec2(-.49,.01),vec2(.49,.99));vec2 s=vec2(mod(iS.w,${K}.),floor(iS.w/${K}.));gl_Position=vec4((s+vec2(.5+q.x,q.y))/vec2(${K}.,${B}.)*2.-1.,-dot(P,V)*.3,1.);}`, fragmentShader: `varying vec4 vM;varying vec3 vL,vLN,vN;uniform sampler2D uNoise;void main(){float k=floor(vM.x+.5),n=texture2D(uNoise,vec2(vL.x+vL.z*.7,vL.y)*vec2(5.,3.)).r,s=vM.w*(.66+.34*normalize(vN).y)*(.82+.36*n)*1.12;vec3 c=vec3(0.);
      if(k<.5||k>23.5){float f=1.;if(k<.5&&vL.y>1.45&&vL.z>.03){vec2 e=vec2(abs(vL.x)-.0305,vL.y-1.5665);f=mix(f,.1,smoothstep(1.3,.7,length(e/vec2(.0170,.0080)))*.88);f=mix(f,.1,smoothstep(1.2,.8,length((e-vec2(.002,.0175))/vec2(.018,.0050)))*.7);f=mix(f,.6,smoothstep(1.2,.8,length(vec2(vL.x,vL.y-1.4985)/vec2(.0225,.0068)))*.8);}c.b=s*f;}else if(k<1.5||k>18.5&&k<19.5||k>6.5&&k<7.5)c.r=s;else if(k<2.5)c.g=s;else if(k>3.5&&k<4.5)c=vec3(.0,.0,.35)*s;else if(k>4.5&&k<5.5)c.r=s*.3;else if(k>7.5)c=vec3(.3,.3,.3)*s;gl_FragColor=vec4(c,1.);}` });
    for (let i = 0; i < NR; i++) { const s = this.dekat[i][0].g, g = new THREE.InstancedBufferGeometry(), a = []; for (const k of ['position', 'normal', 'aJ', 'aW', 'aM']) g.setAttribute(k, s.attributes[k]); g.index = s.index; for (let q = 0; q < NG; q++) for (let e = 0; e < NE; e++) for (let h = 0; h < NA; h++) a.push(q < 5 ? q * ND : 5 * ND + (q === 5 ? 1 : 9), h * Math.PI / 4, EL[e] * Math.PI / 180, i * SEL + q * NA * NE + e * NA + h); g.setAttribute('iS', new THREE.InstancedBufferAttribute(new Float32Array(a), 4)); g.instanceCount = SEL; const m = new THREE.Mesh(g, mt); m.frustumCulled = false; S.add(m); }
    r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.autoClear = true; r.render(S, cam); r.setRenderTarget(rt0); r.setClearColor(cc, ca); r.autoClear = ac; mt.dispose();
  }
  /** tambah satu gugus orang. L: larik [x, y, z, hadap, rupa, gaya, benih, pegangan]; keliling 1 = pejalan (x sudut, z jari-jari) */
  tambah(L, o = {}) {
    const n = L.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), c = new V3(); let r = 0; L.forEach((e, i) => { A.set(e.slice(0, 4), i * 4); B.set(e.slice(4, 8), i * 4); c.x += e[0] / n; c.y += e[1] / n; c.z += e[2] / n; }); if (o.keliling) { c.set(uR.uPst.value.x, 1, uR.uPst.value.y); r = 260; } else for (const e of L) r = max(r, hypot(e[0] - c.x, e[1] - c.y, e[2] - c.z)); const sp = new THREE.Sphere(c.clone().setY(c.y + 1), r + 4), g = new THREE.InstancedBufferGeometry(); g.index = this.pg.index; g.setAttribute('position', this.pg.attributes.position); const iA = new THREE.InstancedBufferAttribute(A, 4), iB = new THREE.InstancedBufferAttribute(B, 4); g.setAttribute('iA', iA); g.setAttribute('iB', iB); g.instanceCount = n; g.boundingSphere = sp; const m = new THREE.Mesh(g, this.mJ); m.renderOrder = -4; this.grup.add(m);
    const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(A, 4)); t.setAttribute('iA', new THREE.BufferAttribute(A, 4)); t.setAttribute('iB', new THREE.BufferAttribute(B, 4)); t.boundingSphere = sp; const pt = new THREE.Points(t, this.mT); pt.renderOrder = 6; this.grup.add(pt); const G = { m, pt, n, A, B, sp, o }; this.G.push(G);
    if (o.keliling) (this.jl ||= []).push(G); else for (let i = 0; i < n; i++) { const k = (floor(A[i * 4] / 4) + 32768) * 65536 + floor(A[i * 4 + 2] / 4) + 32768; let s = this.sel.get(k); if (!s) this.sel.set(k, s = []); s.push(G, i); } return G;
  }
  buang() { for (const G of this.G) { this.grup.remove(G.m, G.pt); G.m.geometry.dispose(); G.pt.geometry.dispose(); } this.G.length = 0; this.jl = null; this.sel.clear(); }
  /** pilih orang yang cukup dekat untuk digambar 3D, dan kerapatan gugus yang jauh. lihat(G, jarak) = bagian 0..1 yang digambar */
  update(dt, lihat) {
    const C = this.env.cam.position, v = this.grup.visible; if (!v || !this.siap) { if (!this.siap) for (const G of this.G) G.m.visible = false; return; } this.uT.value.set(this.env.scene.environmentIntensity, this.env.fill.intensity, 0, 0); uR.uPx.value.set(this.env.rt.height / (2 * Math.tan(this.env.cam.fov * Math.PI / 360)), max(1.5, this.env.rt.height / 560));
    for (const G of this.G) { const d = max(0, C.distanceTo(G.sp.center) - G.sp.radius), k = lihat ? lihat(G, d) : 1, a = k > 0 && d < 520; G.m.visible = a; G.pt.visible = k > 0; if (a) G.m.geometry.instanceCount = Math.ceil(G.n * min(1, k) * (d < 160 ? 1 : max(.45, 1 - (d - 160) / 500))); G.pt.geometry.setDrawRange(0, Math.ceil(G.n * min(1, k) * (d < 400 ? 1 : max(.2, 400 / d)))); }
    // ---- yang dekat ----
    const D = this.L3, J = this.jj; D.length = 0; const uji = (G, i, x, y, z) => { const d = hypot(x - C.x, y + 1 - C.y, z - C.z); if (d < J) D.push([d, G, i]); };
    for (let a = floor((C.x - J) / 4); a <= floor((C.x + J) / 4); a++) for (let b = floor((C.z - J) / 4); b <= floor((C.z + J) / 4); b++) { const s = this.sel.get((a + 32768) * 65536 + b + 32768); if (s) for (let q = 0; q < s.length; q += 2) { const G = s[q], i = s[q + 1]; if (G.m.visible) uji(G, i, G.A[i * 4], G.A[i * 4 + 1], G.A[i * 4 + 2]); } }
    const P = uR.uPst.value, T = U.uTime.value, K = uR.uKt.value; for (const G of this.jl || []) if (G.m.visible) for (let i = 0; i < G.n; i++) { const sd = G.B[i * 4 + 2], R = G.A[i * 4 + 2], w = .85 + .55 * (sd * 3.7 % 1), s = sd * 17.1 % 1 < .5 ? 1 : -1, a = G.A[i * 4] + s * (w * T + (K.z >= 0 ? 2 * max(0, K.z - sd * 23.7 % 1 * 11) : 0)) / (136 * R); uji(G, i, P.x + cos(a) * P.z * R, G.A[i * 4 + 1], P.y + sin(a) * P.w * R); }
    let r = J; if (D.length > this.nm) { D.sort((a, b) => a[0] - b[0]); r = D[this.nm][0]; D.length = this.nm; } uR.uDkt.value = D.length ? r : 0;
    const M = this.env.cam.matrixWorld.elements; for (const k of this.dekat) for (const o of k) o.n = 0; const tk = this.tk; tk.n = 0; let n0 = 0; for (const [d, G, i] of D) { const A = G.A, B = G.B; if (!G.o.keliling && d > 2.5 && (A[i * 4] - C.x) * M[8] + (A[i * 4 + 2] - C.z) * M[10] > 1.5) continue; const ru = this.dekat[B[i * 4] | 0], o = d < 5.5 && ru[0].n < ru[0].max ? ru[0] : ru[1]; if (o.n >= o.max) continue; for (let q = 0; q < 4; q++) { o.iA.array[o.n * 4 + q] = A[i * 4 + q]; o.iB.array[o.n * 4 + q] = B[i * 4 + q]; } o.n++; n0++; if (B[i * 4 + 3] === 1 && tk.n < tk.max) { for (let q = 0; q < 4; q++) { tk.iA.array[tk.n * 4 + q] = A[i * 4 + q]; tk.iB.array[tk.n * 4 + q] = B[i * 4 + q]; } tk.n++; } }
    this.n3 = n0; for (const k of [...this.dekat.flat(), tk]) { k.g.instanceCount = k.n; k.m.visible = k.n > 0; if (k.n) { for (const a of [k.iA, k.iB]) { a.clearUpdateRanges(); a.addUpdateRange(0, k.n * 4); a.needsUpdate = true; } } }
  }
}
