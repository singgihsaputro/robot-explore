// Uniform bersama + potongan GLSL yang dipakai semua material (kabut, bayangan jauh, noise).
import * as THREE from 'three';
import { PANTUL } from './pantul.js';
import { angin } from './angin.js';
import { RINGAN, HEMAT } from './mutu.js';
/** versi bawaannya membuang memori di tiap panggilan, dan gim ini memanggilnya ribuan kali per frame; paling banyak tiga angka */
Math.hypot = (a = 0, b = 0, c = 0) => Math.sqrt(a * a + b * b + c * c);

const v3 = (r = 0, g = 0, b = 0) => ({ value: new THREE.Vector3(r, g, b) });
const f = (v = 0) => ({ value: v });
export const U = {
  uEnvI: f(1), uTnh: v3(.12, .11, .1), // kuat cahaya langit dan warna tanah untuk pantulan tingkat Ringan
  uTime: f(), uSunDir: v3(0, 1, 0), uSunCol: v3(1, 1, 1), uZen: v3(), uHor: v3(), uFogSun: v3(),
  uFogDen: f(2e-4), uFogH: f(.0018), uNight: f(), uWet: f(), uUnder: f(), uSeaCol: v3(.02, .16, .2), uSunVis: f(1),
  // bayangan: peta kedalaman 0 diri, 1 dekat, 2 kota, 3 jauh; uBm dunia ke peta; uBp [texel, peta per meter, dalam meter, hidup]; uKk bola penutup cahaya langit di kaki pemain
  uB0: { value: null }, uB1: { value: null }, uB2: { value: null }, uB3: { value: null }, uB0r: { value: null }, uB2r: { value: null }, uBm: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) }, uBp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1, 1, 1, 0)) }, uKk: { value: [0, 1, 2, 3, 4, 5, 6, 7].map(() => new THREE.Vector4()) }, uKp: { value: new THREE.Vector4() },
  // peta kota dari atas dan langit yang tampak, dijelaskan di pantul.js
  uAtap: { value: null }, uLangit: { value: null }, uAtapP: { value: new THREE.Vector4(0, 0, 1, 0) },
  // peta bidang rumput di sekitar kamera [pusat x, pusat z, peta per meter, hidup], dijelaskan di rumput.js
  uPeta: { value: null }, uPetaP: { value: new THREE.Vector4(0, 0, 0, 0) },
  // bagian 3D di dinding [letak kamera, jangkauan] dan lembar tulisan papan nama, dijelaskan di rinci.js dan rupa.js
  uRin: { value: new THREE.Vector4(0, 0, 0, 0) }, uPapan: { value: null },
  uNearC: v3(), uPudar: { value: new THREE.Vector4(9, 22, 5, 10.5) },
  uGround: { value: null }, uGrid: { value: new THREE.Vector4() }, uGridN: { value: new THREE.Vector2(1, 1) },
  uMap: { value: null }, uMapR: v3(), uNoise: { value: null }, uFlash: { value: new THREE.Vector4() }, uShow: f(), uHot: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, -999, 0, 0)) }, uFlashC: v3(1, .6, .3),
  // bencana: ayunan gedung [tinggi, rendah, angin, arah], abu, kawah [x, z, r, aktif], padam [x, z, r, kuat], tsunami [muka, tinggi, jangkauan, surut], lumpur [kuat, batas]
  uGoy: { value: new THREE.Vector4(0, 0, 0, 0) }, uAbu: f(), uKawah: { value: new THREE.Vector4(0, 0, 0, 0) }, uHangus: { value: new THREE.Vector4(0, 0, 0, 0) }, uHangusR: f(1), uPadam: { value: new THREE.Vector4(0, 0, 0, 0) }, uTs: { value: new THREE.Vector4(-9e3, 0, 1, 0) }, uLumpur: { value: new THREE.Vector2() }, uJarak: { value: null }, uJarakR: { value: new THREE.Vector4(0, 0, 1, 0) },
  uLetus: { value: new THREE.Vector4(0, 0, 0, 0) }, uLetusB: { value: new THREE.Vector4(0, 0, 0, 0) }, uLetusC: { value: new THREE.Vector4(0, 0, 0, 0) },
  // akhir zaman dan incursion, dijelaskan di akhir.js
  uKia: { value: new THREE.Vector4(0, 0, 0, 0) }, uKib: { value: new THREE.Vector4(0, 0, 0, 0) }, uBum: { value: new THREE.Vector4(0, 1, 0, 0) }, uBumB: { value: new THREE.Vector4(0, 0, 0, 0) }, uBumC: { value: new THREE.Vector4(0, 0, 0, 0) }, uBmA: { value: null }, uBmB: { value: null },
  // semesta: 0 dunia kita, 1 dunia seberang; uLw: sedang menggambar dunia yang bukan tempat pemain
  uSem: f(), uLw: f(), uLmp: f(), // uLmp: di atas 0 = kanal keempat uLangit berisi lampu kota seterang itu; 0 sampai -1 = masih berisi tanah yang tersorot matahari, makin redup menjelang senja
  // angin [laju x, laju z, geser pola x, z] dan empat hembusan [x, z, jangkauan, laju], dijelaskan di angin.js
  uAngin: { value: angin.u }, uHembus: { value: angin.h },
  // satu lampu sorot yang menerangi permukaan: posisi+kuat, arah, warna+cos tepi, [jarak redup, jarak halangan]
  // cahaya konser di GBK [pusat x, z, kuat, denyut] dan warnanya: dua sapuan di dalam mangkuk, panggung, dinding luar
  uKsr: { value: new THREE.Vector4(0, 0, 0, 0) }, uKsC: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uKsB: { value: 0 }, uKsK: { value: [0, 1, 2, 3, 4, 5, 6].map(() => new THREE.Vector3(0, 0, 0)) },
  uSuar: { value: new THREE.Vector4() }, uSuarD: v3(0, 0, 1), uSuarC: { value: new THREE.Vector4(1, .8, .5, .99) }, uSuarR: { value: new THREE.Vector2(90, 300) },
};
export const SEA = -1.0;                         // tinggi muka laut

export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
`;
/** Kabut bintang yang sama pada layar dan ubin LED panggung. */
export const GALAKSI = /* glsl */`
vec3 galaksi(vec2 p){
  vec2 q=p*.29+vec2(.007,-.005)*uTime;
  vec2 alur=texture2D(uNoise,q*.48).rg-.5;
  q+=alur*.21;
  vec3 kabut=texture2D(uNoise,q).rgb;
  float n=dot(kabut,vec3(.55,.22,.08))+texture2D(uNoise,q*3.2).r*.15;
  vec3 c=mix(vec3(.012,.007,.105),vec3(.048,.058,.57),smoothstep(.26,.52,n));
  c=mix(c,mix(vec3(.07,.37,1.1),vec3(.69,.12,.96),smoothstep(-.11,.12,alur.y)),smoothstep(.43,.69,n));
  c+=vec3(1.,.59,.98)*smoothstep(.56,.88,n);
  vec2 u=p*14.,h=h22(floor(u));
  float r=length(fract(u)-.17-.66*h);
  return c+vec3(.95,.86,1.2)*step(.80,h.x)*exp(-r*r*58.)*(.4+.6*h.y);
}
`;
// cahaya konser: lengkap menurut bentuk tribun, atau rata menurut jarak (tingkat Ringan)
const KONSER_F = /* glsl */`vec3 konser(vec3 p,vec3 n){if(uKsr.z<.001)return vec3(0.);vec3 q=vec3(p.x-uKsr.x,p.y,p.z-uKsr.y);float d=dot(q.xz,q.xz);if(d>1.7e5)return vec3(0.);
  float e=length(q.xz/vec2(118.,139.)),u=length(q.xz/vec2(54.,76.)),i=(u-1.)*mix(63.5,92.7,q.z*q.z/(5776.*u*u+1.)),h=i<33.?2.2+.352*i:16.5+.484*(i-36.4);
  bool bw=u>1.03&&p.y<h-1.3;if(bw&&e<.985)return vec3(.88,.80,1.)*(.17+.09*n.y)*uKsr.z;
  if(!bw&&e<1.&&p.y<43.){vec3 l=normalize(vec3(-q.x*.8,52.-q.y,-q.z*.8)),s=vec3(-q.x*.75,12.-q.y,-q.z);float w=.5+.5*sin(q.x*.036+uTime*.33)*sin(q.z*.031-uTime*.24+q.y*.06),r=dot(s,s);
    return ((mix(uKsC[0],uKsC[1],w)*(.30+.70*max(dot(n,l),0.))*(.55+.45*sin(e*9.-uTime*.7))*(.72+.28*uKsr.w))+uKsC[2]*(.22+.78*max(dot(n,s)/sqrt(r+1.),0.))*(520./(520.+r)))*uKsr.z;}
  vec2 o=normalize(q.xz/vec2(13924.,19321.)+1e-9);float g=max(e-1.,0.);return uKsC[3]*uKsr.z*(g<.14&&p.y>.6?(.22+.78*max(dot(n.xz,o),0.))*(.30+.70*exp(-p.y*.035)):.34*exp(-max(g-.08,0.)*3.6)*exp(-p.y*.05));}
`, KONSER_R = /* glsl */`vec3 konser(vec3 p,vec3 n){if(uKsr.z<.001)return vec3(0.);vec2 q=p.xz-uKsr.xy;float d=dot(q,q);if(d>1.7e5)return vec3(0.);return (mix(uKsC[0],uKsC[1],.5+.5*sin(q.x*.036+uTime*.33))*(.55+.25*n.y)*exp(-d*.00004)+uKsC[3]*.3*exp(-d*.00001))*uKsr.z*(.8+.2*uKsr.w);}
`;
export const UNI = /* glsl */`
uniform float uTime,uFogDen,uFogH,uNight,uWet,uUnder,uSunVis,uShow;
uniform vec3 uSunDir,uSunCol,uZen,uHor,uFogSun,uSeaCol,uNearC,uMapR,uFlashC;uniform vec4 uGrid,uFlash,uSuar,uSuarC;uniform vec2 uGridN,uSuarR;uniform vec3 uSuarD;
uniform vec4 uHot[6];uniform sampler2D uGround,uMap,uNoise;uniform vec4 uKsr;uniform vec3 uKsC[4];uniform float uKsB;
uniform vec4 uGoy,uKawah,uPadam,uTs,uJarakR,uLetus,uLetusB,uLetusC;uniform vec4 uHangus;uniform float uAbu,uHangusR,uSem;uniform vec2 uLumpur;uniform sampler2D uJarak;
float nyala(vec3 p){return uPadam.w<.01?1.:1.-uPadam.w*smoothstep(uPadam.z,uPadam.z*.85,length(p.xz-uPadam.xy));}
// dunia seberang: cahaya buatannya sian, ungu, dan emas pucat, bukan natrium
vec3 smc(vec3 e,vec3 p){float l=dot(e,vec3(.42,.42,.16)),h=fract(sin(floor(p.x/230.)*12.9+floor(p.z/230.)*78.2)*437.5);vec3 k=h<.56?vec3(.22,.98,1.18):h<.72?vec3(.74,.52,1.28):vec3(1.18,.98,.64);float s=max(e.r,max(e.g,e.b))-min(e.r,min(e.g,e.b));return mix(e,l*k*1.25,.62+.30*smoothstep(0.,.25,s/(l+.02)));}
// cahaya konser yang menerpa permukaan di dalam dan sekitar stadion (bentuk tribunnya dari stadion.js)
${RINGAN ? KONSER_R : KONSER_F}float jrk(vec2 w){vec2 u=(w-uJarakR.xy)/uJarakR.z;return uJarakR.w<.5||min(u.x,u.y)<.002||max(u.x,u.y)>.998?9e3:texture2D(uJarak,u).r;}
float tbl(float s){return uTs.y*(s<0.?1.:pow(max(0.,1.-s/uTs.z),.7));}
float tsu(float s){float r=uTs.x-s;return r<=0.?0.:tbl(s)*(.5*(1.-exp(-r/7.))+.5*(1.-exp(-r/160.)))*uTs.w-.12*(1.-uTs.w);}
`;
export const SKYF = /* glsl */`
vec3 skyBase(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-y*3.4));c=mix(c,uFogSun,pow(s,5.)*.75*exp(-y*2.6));return c+uSunCol*(pow(s,90.)*.12+pow(s,900.)*.5)*uSunVis;}
`;
/** kabut saja; boleh dipakai di vertex shader */
export const KABUT = /* glsl */`
vec3 applyFog(vec3 col,vec3 wp){
  vec3 d=wp-cameraPosition;float L=length(d);vec3 v=d/max(L,1e-3);
  if(uUnder>.5){float dn=.017+.00004*L;vec3 T=exp(-L*vec3(3.1,1.05,.85)*dn);float up=exp(min(wp.y,0.)*.028);vec3 w=uSeaCol*(.35+.9*max(v.y*.5+.5,0.))*exp(min(cameraPosition.y,0.)*.022);return col*T*mix(vec3(.35,.7,.8),vec3(1),up)+w*(1.-T);}
  float a=uFogH*v.y*L;float k=abs(a)>1e-3?(1.-exp(-clamp(a,-30.,30.)))/a:1.;
  float od=uFogDen*exp(-uFogH*max(cameraPosition.y,0.))*L*k;float g=1.-exp(-max(od,0.));
  float s=max(dot(v,uSunDir),0.);vec3 fc=mix(mix(uHor,uZen,.26*(1.-uWet)),uFogSun,pow(s,5.)*.75);
  float lapis=exp(-max(0.,wp.y)*.009)*(1.-uNight)*uSunVis;
  g+= (1.-g)*lapis*(1.-exp(-max(L-55.,0.)*.000093));
  float fl=uFlash.w*exp(-length(wp-uFlash.xyz)*.012);
  return mix(col+col*uFlashC*fl*3.,fc+uFlashC*fl*.15,g);}
`;
export const FOG = KABUT + /* glsl */`
uniform highp sampler2DShadow uB0,uB1,uB2,uB3;uniform sampler2D uB0r,uB2r;uniform mat4 uBm[4];uniform vec4 uBp[4],uKk[8],uKp;
const vec2 PIR[12]=vec2[12](vec2(0.2041,0.0000),vec2(-0.2607,0.2388),vec2(0.0399,-0.4547),vec2(0.3286,0.4286),vec2(-0.6030,-0.1067),vec2(0.5712,-0.3634),vec2(-0.1911,0.7107),vec2(-0.3644,-0.7016),vec2(0.7906,0.2887),vec2(-0.8224,0.3395),vec2(0.3965,-0.8472),vec2(0.2930,0.9341));
float urai(vec4 v){return dot(v,vec4(.99609375,.0038909912,1.5199184e-5,5.9604645e-8));}
// tepi bayangan melebar menurut jarak penghalang ke permukaan, seperti cahaya matahari sungguhan. n nol = tanah, yang tidak ikut membayangi
float tepi(highp sampler2DShadow S,sampler2D R,int i,vec3 wp,vec3 n,float lb,mat2 M){
  vec4 p=uBp[i];float tm=p.x/p.y;vec3 s=(uBm[i]*vec4(wp+n*tm,1.)).xyz;float w=smoothstep(.5,.47,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.);if(w<=0.)return 1.;
  vec2 g=vec2(0.);if(dot(n,n)>.1){vec3 q=mat3(uBm[i])*n;q=vec3(q.xy/p.y,q.z*p.z);g=q.xy/min(q.z,-.34)*-1./(p.y*p.z);}
  float z0=s.z-(tm*.55+.002)/p.z,t=p.x*.8,rs=lb*p.y,zb=0.,c=0.,a=0.;for(int j=0;j<4;j++){vec2 o=vec2(j<2?-.35:.35,(j&1)==0?-.9:.9);o=(j==1||j==2?o.yx:o)*t;a+=textureLod(S,vec3(s.xy+o,z0+dot(o,g)),0.);}a*=.25;${HEMAT ? 'return mix(1.,a,w);' : ''}
  for(int j=0;j<6;j++){vec2 o=M*PIR[j*2+1]*rs;float z=urai(textureLod(R,s.xy+o,0.));if(z<z0+dot(o,g)){zb+=z;c+=1.;}}
  if(c>.5){float r=min((z0-zb/c)*p.z*.0056,lb)*p.y;if(r>t*1.3&&!(c>5.5&&a<.01&&r<rs*.7)){a=0.;for(int j=0;j<12;j++){vec2 o=M*PIR[j]*r;a+=textureLod(S,vec3(s.xy+o,z0+dot(o,g)),0.);}a/=12.;}}
  return mix(1.,a,w);}
${RINGAN ? `// tingkat Ringan: satu contoh per lapis; penyaring 2x2 dari kartu grafis sudah melembutkan tepinya
float bayang(vec3 wp,vec3 n,float hadap){float r=1.;if(hadap>0.){
    if(uBp[0].w>.5){vec4 p=uBp[0];vec3 s=(uBm[0]*vec4(wp+n*1.4*p.x/p.y,1.)).xyz;if(max(abs(s.x-.5),abs(s.y-.5))<.49&&s.z<1.)r=textureLod(uB0,vec3(s.xy,s.z-(.6*p.x/p.y+.004)/p.z),0.);}
    if(uBp[1].w>.5){vec4 p=uBp[1];vec3 s=(uBm[1]*vec4(wp+n*1.5*p.x/p.y,1.)).xyz;if(max(abs(s.x-.5),abs(s.y-.5))<.48&&s.z<1.)r*=textureLod(uB1,vec3(s.xy,s.z-(.7*p.x/p.y+.004)/p.z),0.);}
    if(uBp[2].w>.5){vec4 p=uBp[2];vec3 s=(uBm[2]*vec4(wp+n*1.5*p.x/p.y,1.)).xyz;float w=smoothstep(.5,.44,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.);if(w>0.)r*=mix(1.,textureLod(uB2,vec3(s.xy,s.z-(.8*p.x/p.y+.004)/p.z),0.),w);}}
  return r;}` : `float bayang(vec3 wp,vec3 n,float hadap){
  float r=1.;if(hadap>0.){float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,c=cos(a),d=sin(a);mat2 M=mat2(c,d,-d,c);
    if(uBp[0].w>.5)r=tepi(uB0,uB0r,0,wp,n,.015/uBp[0].y,M);
    if(uBp[1].w>.5){vec4 p=uBp[1];vec3 s=(uBm[1]*vec4(wp+n*1.3*p.x/p.y,1.)).xyz;float w=smoothstep(.5,.46,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.);if(w>0.){s.z-=(.5*p.x/p.y+.004)/p.z;float k=0.;for(int j=0;j<5;j++)k+=textureLod(uB1,vec3(s.xy+M*PIR[j*2+1]*p.x*1.5,s.z),0.);r*=mix(1.,k*.2,w);}}
    float w=0.;if(uBp[2].w>.5){vec3 s=(uBm[2]*vec4(wp,1.)).xyz;w=smoothstep(.5,.455,max(abs(s.x-.5),abs(s.y-.5)));if(w>0.&&r>.004)r*=mix(1.,tepi(uB2,uB2r,2,wp,n,min(2.2,.012/uBp[2].y),M),w);}
    if(w<1.&&uBp[3].w>.5&&r>.004){vec4 p=uBp[3];float tm=p.x/p.y;vec3 s=(uBm[3]*vec4(wp+n*tm,1.)).xyz;float e=smoothstep(.5,.44,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.);if(e>0.){s.z-=(tm*1.3+1.)/p.z;float k=0.;for(int j=0;j<4;j++)k+=textureLod(uB3,vec3(s.xy+M*PIR[j*3+1]*p.x*1.3,s.z),0.);r*=mix(1.,k*.25,e*(1.-w));}}}
  // titik acak tiap piksel diratakan di petak 2x2
  vec2 u=fract(gl_FragCoord.xy*.5)*2.-1.;r-=clamp(dFdx(r)*u.x,-.1,.1);r-=clamp(dFdy(r)*u.y,-.1,.1);
  float cl=texture2D(uNoise,wp.xz*.00016+uTime*.0009).r*.65+texture2D(uNoise,wp.xz*.0006-uTime*.0012).g*.35;
  return clamp(r,0.,1.)*mix(1.,mix(.38,1.,smoothstep(.33,.45,cl)),(1.-uNight)*step(-.5,wp.y)*.85);}`}
// cahaya langit yang tertutup badan pemain: gelap lembut di bawah telapak dan perut, ada walau matahari tertutup awan
float kontak(vec3 p,vec3 n){if(uKp.w<=0.)return 1.;vec3 e=p-uKp.xyz;if(dot(e,e)>uKp.w*uKp.w)return 1.;float a=1.;for(int i=0;i<8;i++){vec4 b=uKk[i];if(b.w<=0.)break;vec3 d=b.xyz-p;float l=dot(d,d),r=b.w*b.w;a*=1.-clamp((dot(n,d)/sqrt(max(l,1e-6))*.85+.15)*r/max(l,r*.8),0.,1.)*.86;}return mix(a,1.,smoothstep(.6,1.,length(e)/uKp.w));}
`;
const C = THREE.ShaderChunk;
/** langit dari rumus, pengganti peta pantulan: d arah, r kekasaran */
export const LANGIT_R = /* glsl */`uniform vec3 uTnh;uniform float uEnvI;
vec3 langitR(vec3 d,float r){float s=max(dot(d,uSunDir),0.);vec3 c=mix(uHor,uZen,1.-exp(-max(d.y,0.)*mix(3.4,2.,r)));c=mix(c,uFogSun,pow(s,mix(6.,2.,r))*.6);return mix(uTnh,c,smoothstep(-.05-.75*r,.05+.75*r,d.y))*uEnvI;}
vec3 langitI(vec3 n){return (mix(uTnh,uHor*.52+uZen*.42+uFogSun*.14*max(dot(n,uSunDir),0.),n.y*.5+.5))*uEnvI*3.14159;}
`;
C.fog_pars_vertex = 'varying vec3 vWPos;';
C.fog_vertex = 'vWPos=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;';
C.fog_pars_fragment = 'varying vec3 vWPos;\n' + UNI + NOISE + FOG + PANTUL + (RINGAN ? LANGIT_R : '');
// lampu ledakan yang sedang padam tidak dihitung
C.lights_fragment_begin = C.lights_fragment_begin.replace('RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', 'if(directLight.visible)RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );');
// cahaya langit siang sedikit dinetralkan supaya tempat teduh tidak kebiruan
C.lights_fragment_maps = C.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', 'iblIrradiance+=getIBLIrradiance(geometryNormal);iblIrradiance=mix(iblIrradiance,dot(iblIrradiance,vec3(.3,.59,.11))*vec3(1.02,1.,.97),mix(.32,.45,smoothstep(.12,.42,uSunDir.y))*(1.-uNight)*(1.-uUnder));');
// gedung sekitar terpantul di permukaan licin; berlaku untuk semua bahan standar
C.lights_fragment_maps = C.lights_fragment_maps.replace('radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );', `radiance+=getIBLRadiance(geometryViewDir,geometryNormal,material.roughness);
{vec3 rr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);float lk=min(length(fwidth(rr)),.5),kr=material.roughness;if(kr<.44&&uAtapP.w>.9&&uUnder<.5&&dot(vViewPosition,vViewPosition)<6.4e5){vec4 kp=kotaPantul(vWPos+inverseTransformDirection(geometryNormal,viewMatrix)*.6,rr,kr*.5+lk*.5+.01);radiance=mix(radiance,kp.rgb,kp.a*smoothstep(.44,.3,kr));}}`);
if (RINGAN) { // kilau matahari dan langit dengan rumus pendek
  C.lights_fragment_maps = `#if defined(RE_IndirectDiffuse)
{vec3 nR=inverseTransformDirection(geometryNormal,viewMatrix);iblIrradiance+=langitI(nR);}
#endif
#if defined(RE_IndirectSpecular)
radiance+=langitR(inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),material.roughness);
#endif`;
  const potong = (nama, isi) => { const k = C.lights_physical_pars_fragment, a = k.indexOf('void ' + nama + '('), b = k.indexOf('{', a); let d = 0, e = b; do { if (k[e] === '{') d++; else if (k[e] === '}') d--; e++; } while (d); C.lights_physical_pars_fragment = k.slice(0, b) + '{' + isi + '}' + k.slice(e); };
  potong('RE_Direct_Physical', 'float nl=dot(geometryNormal,directLight.direction);if(nl>0.){vec3 h=normalize(directLight.direction+geometryViewDir);float nh=saturate(dot(geometryNormal,h)),lh=saturate(dot(directLight.direction,h)),a=material.roughness*material.roughness,a2=a*a,d=nh*nh*(a2-1.)+1.00001;reflectedLight.directSpecular+=nl*directLight.color*material.specularColor*min(RECIPROCAL_PI*a2/(d*d*max(.1,lh*lh)*(a*4.+2.)),40.);reflectedLight.directDiffuse+=nl*directLight.color*RECIPROCAL_PI*material.diffuseColor;}');
  potong('RE_IndirectSpecular_Physical', 'float nv=saturate(dot(geometryNormal,geometryViewDir)),f=pow(1.-nv,4.)*(1.-material.roughness);reflectedLight.indirectSpecular+=radiance*(material.specularColor*(1.-.35*material.roughness)+f*.6);reflectedLight.indirectDiffuse+=material.diffuseColor*irradiance*RECIPROCAL_PI;');
}
C.fog_fragment = 'gl_FragColor.rgb=min(applyFog(gl_FragColor.rgb,vWPos),vec3(900.));'; // batas atas: kilau yang tak terhingga pernah menodai warna di sekitarnya
{ // bayangan buatan sendiri (bayang) menggantikan bayangan bawaan Three.js pada lampu matahari
  const k = C.lights_fragment_begin, a = k.indexOf('directionalLight = directionalLights[ i ];'), b = k.indexOf('#endif', a) + 6;
  C.lights_fragment_begin = k.slice(0, b) + '\n \n#ifdef TANAH\n directLight.color*=bayang(vWPos,vec3(0.),1.);\n#else\n directLight.color*=bayang(vWPos,inverseTransformDirection(nonPerturbedNormal,viewMatrix),dot(geometryNormal,directLight.direction));\n#endif\n' + k.slice(b);
}

// cahaya jalanan yang hangat menerpa apa pun di dekat tanah pada malam hari
const GLOW = 'if(uNight>.01&&uUnder<.5&&uShow<.5)totalEmissiveRadiance+=diffuseColor.rgb*uNight*kotaMalam(vWPos,inverseTransformDirection(nonPerturbedNormal,viewMatrix));';
// abu gunung menumpuk di bidang yang menghadap atas; lumpur tsunami tertinggal sampai garis air
// hangus oleh kilat panas: hanya sisi yang menghadap ledakan, yang terlindung tetap bersih
const ALAM = RINGAN ? `if(uShow<.5&&uHangus.w+uAbu+uLumpur.x>.004){float up=inverseTransformDirection(normal,viewMatrix).y;if(uHangus.w>.004){vec3 l=uHangus.xyz-vWPos;float k=clamp(uHangus.w*smoothstep(uHangusR*1.35,uHangusR*.4,length(l.xz))*mix(.12,.9,smoothstep(-.02,.28,dot(inverseTransformDirection(normal,viewMatrix),normalize(l)))),0.,1.);diffuseColor.rgb*=1.-.88*k;}
if(uAbu>.004)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.28,.265),clamp(smoothstep(.1,.6,up+uAbu*.3-.2)*uAbu*1.6+uAbu*.25,0.,.94));
if(uLumpur.x>.004&&vWPos.y<uTs.y+1.){float s=jrk(vWPos.xz);if(s<uLumpur.y&&s>-40.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.10,.07),smoothstep(tbl(s)*.92+.1,tbl(s)*.92-.25,vWPos.y)*uLumpur.x*mix(.6,.92,smoothstep(.4,.9,up)));}}` : `if(uHangus.w>.004&&uShow<.5){vec3 l=uHangus.xyz-vWPos;float n=texture2D(uNoise,vWPos.xz*.05+vWPos.y*.03).r*.5+texture2D(uNoise,vWPos.xz*.6+vWPos.y*.2).g*.5,f=smoothstep(-.02,.28,dot(inverseTransformDirection(normal,viewMatrix),normalize(l)));float k=clamp(uHangus.w*smoothstep(uHangusR*1.35,uHangusR*.4,length(l.xz))*mix(.12,1.,f)*(.5+.75*n),0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.10+vec3(.013,.011,.010),k);roughnessFactor=mix(roughnessFactor,.95,k);metalnessFactor*=1.-k;}
if(uAbu>.004&&uShow<.5){float up=inverseTransformDirection(normal,viewMatrix).y,n=texture2D(uNoise,vWPos.xz*.07).r*.5+texture2D(uNoise,vWPos.xz*.7).g*.5;float k=smoothstep(.12,.62,up+uAbu*.3-.2+(n-.5)*.5)*smoothstep(0.,.35,uAbu*1.3-n*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.275)*(.72+.5*n),k*.94);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.26,.25),uAbu*.25);roughnessFactor=mix(roughnessFactor,1.,k);metalnessFactor*=1.-k;}
if(uLumpur.x>.004&&vWPos.y<uTs.y+1.&&uShow<.5){float s=jrk(vWPos.xz);if(s<uLumpur.y&&s>-40.){float n=texture2D(uNoise,vWPos.xz*.045+vWPos.y*.02).r,n2=texture2D(uNoise,vWPos.xz*.6+vWPos.y*.13).g,hm=tbl(s)*.92+(n-.5)*.7,k=smoothstep(hm+.1,hm-.25,vWPos.y)*uLumpur.x,up=smoothstep(.4,.9,inverseTransformDirection(normal,viewMatrix).y);vec3 md=mix(vec3(.165,.125,.085),vec3(.095,.072,.05),n)*(.7+.6*n2);diffuseColor.rgb=mix(diffuseColor.rgb,md,k*mix(.55+.3*n2,.92,up));diffuseColor.rgb*=1.-.35*k*smoothstep(.5,0.,abs(vWPos.y-hm+.15));roughnessFactor=mix(roughnessFactor,mix(.75,.18,smoothstep(.45,.6,n)*up),k);metalnessFactor*=1.-k;}}`;
// lubang kawah: [bahan, kelipatan jari-jari]
const LUB = { terrain: 1, jalan: 1, area: 1, panel: 1.3, panelF: 1.3, house: 1.3, rinci: 1.3, pohon: 1.6, lampu: 1.6, jejak: 1.8, papan: 1.3, tepian: 1.15 }, TETAP = /robot|orang|warga|zirah|kaca|lampion|gunung|figuran|ruang/, TANAH = /^(jalan|area|terrain|jejak|gunung)$/;
const KONSER = 'if(uKsr.z>.001&&uShow<.5)totalEmissiveRadiance+=diffuseColor.rgb*(1.-metalnessFactor*.6)*konser(vWPos,inverseTransformDirection(normal,viewMatrix));';
const SEMESTA = 'if(uSem>.5&&uShow<.5)totalEmissiveRadiance=smc(totalEmissiveRadiance,vWPos);';
const SUAR = `if(uSuar.w>.001){vec3 l=vWPos-uSuar.xyz;float d=length(l);l/=max(d,.001);float c=dot(l,uSuarD);if(c>uSuarC.w){float sp=clamp((c-uSuarC.w)/(1.-uSuarC.w),0.,1.);sp*=sp*smoothstep(.4,1.6,d)*(1.-smoothstep(uSuarR.y*1.04+1.5,uSuarR.y*1.18+6.,d));float nl=max(dot(inverseTransformDirection(normal,viewMatrix),-l),0.);totalEmissiveRadiance+=diffuseColor.rgb*uSuarC.rgb*(uSuar.w*sp*(.12+.88*sqrt(nl))*mix(.36,1.,smoothstep(0.,8.,d))/(1.+d*d/(uSuarR.x*uSuarR.x)));}}`;
// Langit yang tertutup gedung menggelapkan gang dan kaki gedung; tanah yang tersorot matahari memantulkan cahaya hangat ke dinding, orang, dan perut robot.
const CAHAYA = `{vec3 nw=inverseTransformDirection(nonPerturbedNormal,viewMatrix);vec2 lg=langit(vWPos,nw);reflectedLight.indirectDiffuse*=mix(vec3(.47,.43,.39),vec3(1.),lg.x);reflectedLight.indirectSpecular*=mix(mix(.42,1.,lg.x),1.,smoothstep(.42,.25,roughnessFactor));
if(uUnder<.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor*.8)*uSunCol*max(uSunDir.y,0.)*lg.y*(.5-.5*nw.y)*.062*exp(-max(vWPos.y,0.)*.028);}`;
/** MeshStandardMaterial dengan sisipan GLSL. s: {vp,vn,vt,fp,fc,fr,fe} */
/** badan yang bundas: gosong, baret sampai logamnya, bara di tepi luka, dan kilat saat kena. Dipakai semua bahan yang punya seragam uLuka
 *  uLuka: x bundas 0..1, y kilat (di bawah nol perisai), z kerapatan pola, w 1 untuk manusia (kotor dan lecet, tanpa bara) */
const LUKA_P = 'uniform vec4 uLuka;', LUKA_C = `float lkH=0.,lkG=0.;vec3 lkE=vec3(0.);if(uLuka.x>.01){float b=uLuka.x;vec3 q=vL*uLuka.z;float a=texture2D(uNoise,q.zy*.043+.13).r,n=a;${RINGAN ? 'n=mix(a,texture2D(uNoise,q.xy*.11+.41).g,.4);' : 'n=(a+texture2D(uNoise,q.xy*.051+.41).g+texture2D(uNoise,q.xz*.047+.7).b)*.25+texture2D(uNoise,(q.xy+q.zz)*.31).r*.25;'}
  float am=mix(.67,.475,pow(b,.72)),s=texture2D(uNoise,vec2(q.y*.55+q.z*.4,(q.z-q.y*.35+q.x)*.03)+.2).b;lkH=smoothstep(am,am+.035,n);lkG=smoothstep(mix(.80,.56,b),mix(.84,.62,b),s);
  if(uLuka.w>.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.078,.058),lkH*.86);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.165,.13),lkG*.55);}
  else{diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.020,.019),lkH*.93);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.53,.49),lkG*(1.-lkH*.55)*.85);float t=smoothstep(am+.004,am+.014,n)*(1.-smoothstep(am+.016,am+.03,n));lkE=vec3(1.,.22,.03)*t*smoothstep(.55,1.,b)*smoothstep(.45,.62,s)*(.65+.35*sin(uTime*6.+a*40.))*2.4;}}
`, LUKA_R = 'roughnessFactor=mix(mix(roughnessFactor,.93,lkH),.34,lkG*(1.-uLuka.w)*(1.-lkH));metalnessFactor=mix(mix(metalnessFactor,.12,lkH),.9,lkG*(1.-uLuka.w)*(1.-lkH));',
  LUKA_E = 'if(uLuka.x>.01)totalEmissiveRadiance=totalEmissiveRadiance*(1.-lkH*.8)*(uLuka.x>.7&&uLuka.w<.5?.72+.28*step(.35,fract(sin(floor(uTime*3.))*43.7)):1.)+lkE;if(abs(uLuka.y)>.01){float rm=1.-abs(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=uLuka.y>0.?mix(vec3(1.5,.42,.12),vec3(2.4,2.1,1.7),uLuka.y)*uLuka.y*(.16+rm*rm):vec3(.12,.55,.9)*-uLuka.y*rm*rm*rm*1.3;}';
export function std(p, s = {}, uni = {}) {
  if (uni.uLuka) { s = { ...s }; for (const [k, v] of [['fp', LUKA_P], ['fc', LUKA_C], ['fr', LUKA_R], ['fe', LUKA_E]]) { s[k] = (s[k] || '') + v; if (s[k + 'R'] !== undefined) s[k + 'R'] += v; } }
  // tingkat Ringan: tiap sisipan boleh punya versi pendek berakhiran R (fpR, fcR, ...); ra dan ak hanya untuk pantulan layar
  if (RINGAN) { s = { ...s, ra: '', ak: '' }; for (const k of ['vp', 'vn', 'vt', 'fp', 'fc', 'fr', 'fn', 'fe', 'fa']) if (s[k + 'R'] !== undefined) s[k] = s[k + 'R']; if (s.phys) { p = { ...p }; delete p.clearcoat; delete p.clearcoatRoughness; } }
  const m = new (s.phys && !RINGAN ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(p); m.fog = false;
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U, uni);
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + (s.vp || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (s.vn || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (s.vt || ''));
    h.fragmentShader = (TANAH.test(s.key) ? '#define TANAH\n' : '') + h.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + (s.fp || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (LUB[s.key] && !(RINGAN && /^(panelF?|house)$/.test(s.key)) /* di tingkat Ringan ketiganya diurus vertex shader, lihat kawah() di cityshader.js */ ? `if(uKawah.w>.5&&length(vWPos.xz-uKawah.xy)<uKawah.z*${LUB[s.key].toFixed(2)})discard;` : '') + (s.fc || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (s.fr || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (s.fn || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (TETAP.test(s.key) ? '' : ALAM) + (s.fe || '') + GLOW + KONSER + (TETAP.test(s.key) || RINGAN ? '' : SEMESTA) + SUAR)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + (s.ra || ''))
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n' + (s.ak || ''))
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + CAHAYA + (TETAP.test(s.key) || RINGAN && !TANAH.test(s.key) ? '' : '{float kk=' + (s.kk || '') + 'kontak(vWPos,inverseTransformDirection(nonPerturbedNormal,viewMatrix));reflectedLight.indirectDiffuse*=kk;reflectedLight.indirectSpecular*=mix(.35,1.,kk);}') + (s.fa || ''));
  };
  const key = s.key; m.customProgramCacheKey = () => key; return m;
}
/** material kedalaman (bayangan) dengan vertex shader yang sama */
export function depthOf(s, uni = {}, p = {}) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, ...p });
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U, uni);
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + (s.vp || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (s.vt || ''));
    if (s.dp) h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\n' + s.dp).replace('#include <alphatest_fragment>', s.dc);
  };
  const key = s.key + '_d'; m.customProgramCacheKey = () => key; return m;
}
/** hash bilangan bulat 0..1, sama persis dengan hb() di cityshader.js */
export const hb = (x, y, s) => { let n = (Math.imul(x + 65536, 374761393) + Math.imul(y + 256, 668265263) + Math.imul(s, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n & 65535) / 65536; };
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angd = (a, b) => { let d = (b - a) % 6.283185307; if (d > Math.PI) d -= 6.283185307; if (d < -Math.PI) d += 6.283185307; return d; };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const id = (v, n = 0) => v.toLocaleString('id-ID', { maximumFractionDigits: n }), jarakT = (m) => m < 950 ? Math.round(m / 10) * 10 + ' m' : id(m / 1000, 1) + ' km';

/** tekstur noise ubin 256² (4 kanal, saling lepas) */
export function makeNoise() {
  // Pertahankan pola awan, baret cat dan genangan saat kualitas diubah.
  let seed = 71983;
  const acak = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const n = 256, d = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let cells = c === 2 ? 32 : 6; cells <= 128; cells *= 2) {
      const g = new Float32Array(cells * cells).map(acak); tot += amp;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = x / n * cells, v = y / n * cells, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % cells, j1 = (j + 1) % cells;
        acc[y * n + x] += amp * lerp(lerp(g[j * cells + i], g[j * cells + i1], a), lerp(g[j1 * cells + i], g[j1 * cells + i1], a), b);
      } amp *= .55;
    }
    for (let i = 0; i < n * n; i++) d[i * 4 + c] = clamp(acc[i] / tot, 0, 1) * 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
