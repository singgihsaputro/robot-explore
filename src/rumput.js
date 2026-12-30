// Rumput tiga dimensi. Bidang rumput digambar dari atas ke satu peta kecil (tanah, taman, jalan, lantai gedung, jejak), lalu helaian ditanam di shader menurut peta itu.
// Helaian condong tertiup angin.js, menyibak di dekat kaki, dan rebah di bekas injakan. Warnanya sama dengan warna tanah di jarak jauh supaya tidak tampak batasnya.
import * as THREE from 'three';
import { U, UNI, NOISE, FOG } from './shared.js';
import { ANGIN } from './angin.js';
import { PANTUL } from './pantul.js';

/** jenis tanah dari peta kota. lahan(): x hijau menurut peta, y kawasan bisnis yang serba beton, z rumput 0..1. warnaRumput(): lr 0 terawat, 1 liar */
export const LAHAN = /* glsl */`
vec3 lahan(vec2 w,vec3 m,float n,float n2){float gn=smoothstep(.0,.05,m.g-m.r*.98);vec2 kA=w-vec2(-1880.,3480.),kB=vec2(1900.,-3950.);float kt=clamp(dot(kA,kB)/dot(kB,kB),0.,1.);
  float cb=max(max(1.-smoothstep(430.,700.,length(kA-kB*kt)),1.-smoothstep(950.,1300.,distance(w,vec2(600.,3380.)))),1.-smoothstep(520.,760.,distance(w,vec2(-2400.,5270.))));cb=max(cb,1.-smoothstep(600.,800.,distance(w,vec2(-1780.,3520.))));cb=max(cb,1.-smoothstep(760.,980.,distance(w,vec2(-420.,1780.))));
  return vec3(gn,cb,max(gn,smoothstep(.612,.652,n+(n2-.5)*.16+(textureLod(uNoise,w*.61,0.).r-.5)*.07-cb*.4)));}
vec3 warnaRumput(vec2 w,float lr){float a=textureLod(uNoise,w*.0061,0.).r,b=textureLod(uNoise,w*.037+.31,0.).g,c=textureLod(uNoise,w*.19,0.).b;
  vec3 h=mix(vec3(.058,.112,.016),vec3(.112,.166,.030),clamp(a*.75+b*.55-.15,0.,1.));h*=.90+.24*(c-.5);
  float k=smoothstep(.50,.86,b*.52+a*.38+(c-.5)*.30+lr*.17);return mix(h,vec3(.205,.178,.076)*(.86+.3*c),k*mix(.42,.80,lr));}
// permukaan tanah berumput: helaian halus tampak sebagai serat, dan makin dekat makin gelap karena helaian 3D yang menutupinya
vec3 tanahRumput(vec2 w,float L,float lr){float px=L*.0011,d1=textureLod(uNoise,w*2.7,0.).r-.5,d2=textureLod(uNoise,w*vec2(9.1,7.3),0.).g-.5,d3=textureLod(uNoise,w*.62,0.).b-.5;
  float s=d1*(1.-smoothstep(.02,.16,px))*.9+d2*(1.-smoothstep(.006,.05,px))*.9+d3*.34*(1.-smoothstep(.1,.7,px));vec3 c=warnaRumput(w,lr)*(1.+s);
  float dk=1.-smoothstep(9.,46.,L),ts=smoothstep(.57,.72,textureLod(uNoise,w*.083+.17,0.).r+d1*.22)*(.35+.4*lr);
  c=mix(c,vec3(.118,.088,.056)*(1.+s*.8),max(ts*.8,dk*.14));return c*mix(1.,.74,dk);}
`;
/** kerapatan rumput 0..1 di titik w; di luar peta 0 */
export const PETA = 'uniform sampler2D uPeta;uniform vec4 uPetaP;vec4 petaRumput(vec2 w){vec2 u=(w-uPetaP.xy)*uPetaP.z;return uPetaP.w>.5&&max(abs(u.x),abs(u.y))<.495?textureLod(uPeta,vec2(u.x,-u.y)+.5,0.):vec4(0.);}\n';

// peta: r kerapatan, g tinggi (1 = 0,6 m), b rebah
const PETA_VP = 'varying vec2 vW;uniform vec4 uKp4;void main(){vW=uKp4.xy+vec2(position.x,-position.y)*uKp4.z;gl_Position=vec4(position.xy,0.,1.);}';
const kecil = { depthTest: false, depthWrite: false };

/** satu petak helaian: n helai di s x s meter, m ruas per helai. Urutannya acak supaya bisa dipotong sebagian */
function petak(s, n, m) {
  const V = m * 2 + 1, B = new Float32Array(n * V * 4), A = new Float32Array(n * V * 2), I = new Uint32Array(n * (m * 2 - 1) * 3), k = Math.ceil(Math.sqrt(n)), urut = [...Array(k * k).keys()]; let sd = 7919, q = 0;
  const R = () => (sd = (Math.imul(1664525, sd) + 1013904223) >>> 0) / 4294967296; for (let i = urut.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [urut[i], urut[j]] = [urut[j], urut[i]]; }
  for (let i = 0; i < n; i++) {
    const c = urut[i], x = ((c % k) + R()) / k * s - s / 2, z = ((c / k | 0) + R()) / k * s - s / 2, a = R() * 6.2832, h = R(), o = i * V;
    for (let v = 0; v < V; v++) { B.set([x, z, a, h], (o + v) * 4); A[(o + v) * 2] = Math.min(1, (v >> 1) / m); A[(o + v) * 2 + 1] = v === V - 1 ? 0 : v & 1 ? 1 : -1; }
    for (let j = 0; j < m - 1; j++) { const a = o + j * 2; I[q++] = a; I[q++] = a + 1; I[q++] = a + 2; I[q++] = a + 1; I[q++] = a + 3; I[q++] = a + 2; } const e = o + (m - 1) * 2; I[q++] = e; I[q++] = e + 1; I[q++] = e + 2;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('aB', new THREE.BufferAttribute(B, 4)); g.setAttribute('aT', new THREE.BufferAttribute(A, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.per = (m * 2 - 1) * 3; g.n = n; return g;
}

const VP = UNI + NOISE + ANGIN + PANTUL + LAHAN + PETA + /* glsl */`
attribute vec4 aB,iP;attribute vec2 aT;varying vec3 vC,vWPos;
uniform vec4 uLod,uBh,uTerang;uniform float uPx,uLw;uniform vec4 uKk[8];
uniform highp sampler2DShadow uB0,uB1,uB2,uB3;uniform mat4 uBm[4];uniform vec4 uBp[4];
float bay(highp sampler2DShadow S,int i,vec3 p,float b,out float w){vec3 s=(uBm[i]*vec4(p,1.)).xyz;w=uBp[i].w>.5?smoothstep(.5,.45,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.):0.;return w>0.?textureLod(S,vec3(s.xy,s.z-b/uBp[i].z),0.):1.;}
void main(){
  gl_Position=vec4(2.,2.,2.,1.);vC=vec3(0.);vWPos=vec3(0.);if(uShow>.5||uLw>.5||uUnder>.5)return;
  vec2 q=aB.xy;q=iP.z<.5?q:iP.z<1.5?vec2(-q.y,q.x):iP.z<2.5?-q:vec2(q.y,-q.x);vec2 w=iP.xy+q;float L=distance(vec3(w.x,.1,w.y),cameraPosition),f=smoothstep(uLod.x,uLod.y,L)*(1.-smoothstep(uLod.z,uLod.w,L));if(f<.02)return;
  vec4 M=petaRumput(w);
  float h1=fract(aB.w*91.7+iP.w),h2=fract(aB.w*47.3+iP.w*3.1),h3=fract(aB.w*13.9+iP.w*7.7);if(M.r<.06+.80*h1)return;
  if(uKawah.w>.5&&length(w-uKawah.xy)<uKawah.z*1.6)return;
  float lr=smoothstep(.22,.62,M.g),n=textureLod(uNoise,w*.11,0.).g,n2=textureLod(uNoise,w*.71,0.).b;
  float H=M.g*.6*(.52+.62*h2)*mix(1.,.45+1.1*n,.35+.55*lr)*uBh.y*f*smoothstep(.05,.55,M.r);vec2 a=vec2(cos(aB.z+iP.z*1.5708),sin(aB.z+iP.z*1.5708));
  // gugus: helai yang berdekatan condong ke arah yang mirip
  vec2 gg=vec2(n2-.5,textureLod(uNoise,w*.53+.4,0.).r-.5)*2.4;vec2 tp=(a*(.16+.5*h3)+gg*.5)*H;
  vec3 W=angin(vec3(w.x,0.,w.y));float sp=W.y,gy=.55+.45*sin(uTime*(3.2+sp*.45+h2*2.)+aB.w*40.+dot(w,vec2(.9,.7)));tp+=W.xz/(sp+.01)*H*min(1.15,.030*sp+.0042*sp*sp)*(.45+gy);
  // kaki dan badan yang dekat tanah menyibak helaian
  float pr=M.b;for(int i=0;i<8;i++){vec4 b=uKk[i];if(b.w<=0.)continue;vec2 e=w-b.xz;float l=length(e)+1e-3,R=b.w*1.05+.04,k=smoothstep(R*1.9,R*.9,l)*smoothstep(b.w*1.7+H,b.w*.75,b.y);tp+=e/l*H*1.3*k;pr=max(pr,k*smoothstep(R*1.25,R*.8,l));}
  if(pr>.01){vec2 s=vec2(cos(h2*6.28),sin(h2*6.28));tp=mix(tp,s*H*.85+tp*.3,pr*.8);}
  float hg=0.;if(uHangus.w>.004)hg=uHangus.w*smoothstep(uHangusR*1.3,uHangusR*.4,length(uHangus.xz-w));H*=1.-.55*hg;
  float t=aT.x,Hh=max(H,1e-3),lt=length(tp);tp*=min(1.,Hh*.97/max(lt,1e-4));lt=min(lt,Hh*.97);float y=Hh*t*sqrt(max(.03,1.-pow(lt/Hh,2.)*(.35+.65*t)))*(1.-.80*pr);vec2 xz=tp*t*mix(t,1.,.25);
  vec3 P=vec3(w.x+xz.x,y+.004,w.y+xz.y),V=normalize(cameraPosition-P),sd=vec3(-a.y,0.,a.x),cs=normalize(cross(V,vec3(0.,1.,0.))+1e-4);sd=normalize(mix(sd,cs*sign(dot(cs,sd)+1e-3),uBh.z));
  float wd=max(uBh.x*(.65+.7*h1)*(1.+.9*lr),L*uPx*uBh.w)*(1.-t*t*.94);P+=sd*aT.y*wd*.5;
  vec3 tg=normalize(vec3(tp.x*(.25+1.5*t),max(.12,1.-lt/Hh*t)*Hh,tp.y*(.25+1.5*t))),N=normalize(cross(sd,tg));if(dot(N,V)<0.)N=-N;N=normalize(N+sd*aT.y*.45+vec3(0.,.55,0.));
  // cahaya dihitung per titik: matahari, tembus cahaya, langit, lampu kota, senter, abu, lumpur
  vec3 al=warnaRumput(w,lr);al*=mix(.80,1.32,h1)*mix(vec3(.80,.86,.72),vec3(1.16,1.10,1.02),t);al=mix(al,vec3(.30,.255,.125),step(.955-.10*lr,h3)*.7);al=mix(al,al*vec3(1.25,1.12,.7),t*t*lr*.55);
  float ao=mix(mix(.34,.62,smoothstep(8.,60.,L)),1.,pow(t,.75));ao=mix(ao,.72,pr*.5);
  if(uWet>.01)al*=1.-.26*uWet;if(uAbu>.004)al=mix(al,vec3(.29,.28,.265),clamp(uAbu*1.2,0.,.92)*(.45+.55*t));al=mix(al,vec3(.018,.016,.014),min(1.,hg*1.25));
  if(uLumpur.x>.004){float s=jrk(w);if(s<uLumpur.y&&s>-40.){al=mix(al,vec3(.13,.10,.07),uLumpur.x*.9);P.y*=1.-.6*uLumpur.x;}}
  if(uSem>.5)al=dot(al,vec3(.33))*vec3(.62,1.22,1.10);
  vec3 bp=vec3(w.x,.06+y*.6,w.y);float w0,w1,w2,w3,s0=bay(uB0,0,bp,.05,w0),s1=bay(uB1,1,bp,.12,w1),s2=bay(uB2,2,bp,.35,w2),s3=bay(uB3,3,bp,2.,w3),sh=mix(1.,s0,w0)*mix(1.,s1,w1)*mix(mix(1.,s3,w3),s2,w2);
  float cl=textureLod(uNoise,w*.00016+uTime*.0009,0.).r*.65+textureLod(uNoise,w*.0006-uTime*.0012,0.).g*.35;sh*=mix(1.,mix(.38,1.,smoothstep(.33,.45,cl)),(1.-uNight)*.85);
  float nl=dot(N,uSunDir),df=max(nl,0.)*.80,tb=(max(-nl,0.)*.62+pow(max(dot(-V,uSunDir),0.),4.)*.7)*(.25+.75*t);vec2 lg=langit(vec3(w.x,.3,w.y),vec3(0.,1.,0.));
  vec3 sk=mix(uHor,uZen,.45+.25*N.y);sk=mix(sk,vec3(dot(sk,vec3(.3,.59,.11))),.4*smoothstep(.12,.42,uSunDir.y)*(1.-uNight))*uTerang.x+uTerang.y*.318;
  vec3 c=al*(uSunCol*.318*sh*(df+tb*vec3(1.25,1.12,.55))*mix(ao,1.,.35)+sk*mix(.45,1.,lg.x)*ao);c+=uSunCol*sh*.0105*pow(max(dot(normalize(uSunDir+V),N),0.),18.)*t*(1.+1.4*uWet);
  if(uNight>.01)c+=al*uNight*kotaMalam(P,vec3(0.,1.,0.))*ao;if(uSem>.5)c=smc(c,P);
  if(uSuar.w>.001){vec3 l=P-uSuar.xyz;float d=length(l);l/=max(d,.001);float k=dot(l,uSuarD);if(k>uSuarC.w){float e=clamp((k-uSuarC.w)/(1.-uSuarC.w),0.,1.);e*=e*smoothstep(.4,1.6,d)*(1.-smoothstep(uSuarR.y*1.04+1.5,uSuarR.y*1.18+6.,d));c+=al*uSuarC.rgb*uSuar.w*e*(max(dot(N,-l),0.)*.7+.3)*ao/(1.+d*d/(uSuarR.x*uSuarR.x));}}
  vC=c;vWPos=P;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
const FP = UNI + NOISE + FOG + 'varying vec3 vC,vWPos;void main(){gl_FragColor=vec4(applyFog(vC,vWPos),1.6);}';

export class Rumput {
  constructor(env, city, q) {
    this.env = env; this.city = city; this.q = q; this.cap = []; this.baru = []; this.kotor = 1; this.jeda = 0; this.isi = null; this.c = new THREE.Vector4(1e9, 1e9, 1, 0); this.S = 64; this.fr = new THREE.Frustum(); this.mx = new THREE.Matrix4(); this.sp = new THREE.Sphere();
    const rt = (n, o) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o }); this.rt = rt(q.part < .5 ? 256 : 512); this.rk = rt(32, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); U.uPeta.value = this.rt.texture;
    // ---- peta bidang rumput ----
    this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2.2); this.kam.up.set(0, 0, -1); this.kam.matrixAutoUpdate = false; this.ad = new THREE.Object3D(); this.ad.matrixWorldAutoUpdate = false; const P = this.uP = { uKp4: { value: this.c } };
    const M = (vertexShader, fragmentShader, o = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...P }, side: 2, ...kecil, ...o }), AR = 'varying float vT;void main(){vT=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,0.,position.z,1.);}';
    this.dasar = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M(PETA_VP, UNI + NOISE + LAHAN + city.GY + `varying vec2 vW;void main(){vec2 w=vW;vec4 g=gS(w);float n=texture2D(uNoise,w*.009).r,n2=texture2D(uNoise,w*.09).g,n4=texture2D(uNoise,w*.031+.5).r;vec2 mu=(w-uMapR.xy)/uMapR.z;float r=0.,h=.13;
      if(g.x>0.){if(all(greaterThan(mu,vec2(.001)))&&all(lessThan(mu,vec2(.999)))&&w.y>-11600.){vec3 l=lahan(w,texture2D(uMap,mu).rgb,n,n2);r=l.z;h=mix(.62,.15,l.x)*(.62+.8*n4);}else{float pb=1.-smoothstep(235.,310.,distance(w,vec2(-9500.,-12440.)));r=smoothstep(12.+54.*pb,30.+62.*pb,g.x+n2*10.)*(1.-smoothstep(.58,.74,n+(n2-.5)*.3)*.75);h=.42*(.6+.8*n4);}}
      gl_FragColor=vec4(r,h,0.,1.);}`)); this.dasar.frustumCulled = false; this.dasar.renderOrder = -30;
    this.mAr = M(AR, `varying float vT;void main(){float t=floor(vT+.5);vec2 r=t<.5?vec2(1.,.14):abs(t-7.)<.1?vec2(1.,.12):t<1.5?vec2(0.):t<2.5?vec2(.85,.42):t<3.5?vec2(1.,.085):t<4.5?vec2(0.):t<5.5?vec2(.34,.55):t<6.5?vec2(.75,.30):vec2(0.);gl_FragColor=vec4(r,0.,1.);}`);
    this.mNol = M(AR, 'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}'); this.mLt = M('void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}');
    // bekas: [x, z, arah, setengah lebar], [setengah panjang, kuat, jenis 0 gundul 1 rebah, benih]
    const g = this.gc = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2); g.index = b.index; g.setAttribute('position', b.attributes.position); this.a1 = new THREE.InstancedBufferAttribute(new Float32Array(160 * 4), 4); this.a2 = new THREE.InstancedBufferAttribute(new Float32Array(160 * 4), 4); g.setAttribute('i1', this.a1); g.setAttribute('i2', this.a2); g.instanceCount = 0;
    const cv = (j) => 'attribute vec4 i1,i2;varying vec3 vK;varying vec2 vP;void main(){vP=position.xy;vK=i2.ywx;float c=cos(i1.z),s=sin(i1.z);vec2 p=vec2(position.x*i1.w,position.y*i2.x);gl_Position=i2.z' + (j ? '>' : '<') + '.5?projectionMatrix*viewMatrix*vec4(i1.x+p.x*c+p.y*s,0.,i1.y-p.x*s+p.y*c,1.):vec4(2.,2.,2.,1.);}', CB = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor };
    const cm = new THREE.Mesh(g, M(cv(0), NOISE + 'uniform sampler2D uNoise;varying vec3 vK;varying vec2 vP;void main(){float r=length(vP)+(texture2D(uNoise,vP*.21+vK.y).r-.5)*.5;gl_FragColor=vec4(1.-vK.x*smoothstep(1.,.62,r),1.,1.,1.);}', { ...CB, blendEquation: THREE.MinEquation })), cr = new THREE.Mesh(g, M(cv(1), 'varying vec3 vK;varying vec2 vP;void main(){gl_FragColor=vec4(0.,0.,vK.x*smoothstep(1.,.75,length(vP)),0.);}', { ...CB, blendEquation: THREE.MaxEquation })); cm.frustumCulled = cr.frustumCulled = false; cm.renderOrder = 5; cr.renderOrder = 6; this.bekas = [cm, cr];
    this.mIsi = M('varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', 'uniform sampler2D uPeta;varying vec2 vUv;void main(){float m=0.;for(int i=0;i<36;i++)m=max(m,texture2D(uPeta,vUv+(vec2(float(i%6),float(i/6))-2.5)/6./32.).r);gl_FragColor=vec4(m,0.,0.,1.);}'); this.mIsi.uniforms = { uPeta: { value: this.rt.texture } };
    // ---- helaian: [lebar petak, helai per m2, ruas, lebar helai, kali tinggi, hadap kamera, piksel terkecil] ----
    const p = q.part, D = p < .5 ? [null, [4, 92, 1, .0145, .92, .35, 1.0], [12, 7, 1, .055, 1.10, .6, 1.2]] : p < .9 ? [[3, 480, 2, .0086, 1, .25, .9], [4, 150, 1, .012, 1, .4, .95], [12, 13, 1, .042, 1.12, .6, 1.15]] : [[3, 800, 3, .0072, 1, .2, .8], [4, 240, 1, .0105, 1, .35, .9], [12, 20, 1, .036, 1.10, .6, 1.1]];
    this.L = D.map((d) => { if (!d) return null; const [s, r, m, l, t, h, x] = d, g = petak(s, Math.round(s * s * r), m), n = 420; g.setAttribute('iP', this.iP = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); this.iP.setUsage(THREE.DynamicDrawUsage); g.instanceCount = 0;
      const u = { ...U, uLod: { value: new THREE.Vector4() }, uBh: { value: new THREE.Vector4(l, t, h, x) }, uTerang: { value: new THREE.Vector4() }, uPx: { value: .001 } };
      const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: FP, uniforms: u, side: 2 })); o.frustumCulled = false; o.visible = false; o.renderOrder = -10; env.scene.add(o); return { o, g, u, s, n, a: g.attributes.iP }; });
  }
  /** untuk hangat.js: [benda, adegan, target] yang digambar ke peta rumput, bukan ke layar */
  titipan() { const t = [this.ad, this.rt], b = (m) => { const o = this.dasar.clone(false); o.material = m; return [o, ...t]; }; return [[this.dasar, ...t], ...this.bekas.map((o) => [o, ...t]), ...[this.mAr, this.mNol, this.mLt].map(b)]; }
  /** bekas di rumput: a arah, l setengah lebar, p setengah panjang, k kuat, rebah 1 hanya tertekan */
  bekasi(x, z, a, l, p, k = 1, rebah = 0) { const c = [x, z, a, l, p, k, rebah, Math.random() * 9]; this.cap.push(c); if (this.cap.length > 160) this.cap.shift(); if (this.baru.length < 160) this.baru.push(c); }
  /** dipanggil fx saat tanah retak, berlubang, atau terinjak */
  jejak(x, z, s, a, ty) { if (ty === 0) this.bekasi(x, z, 0, s * .52, s * .52); else if (ty > 3) this.bekasi(x, z, a, s * .17, s * 1.02); else this.bekasi(x, z, -a, s * (ty === 3 ? .3 : .85), s * (ty === 3 ? 1.6 : 1.05), ty === 3 ? .7 : 1, 1); }
  bersih() { this.cap.length = this.baru.length = 0; this.kotor = 1; }
  tulis(A) { A.forEach((c, i) => { this.a1.setXYZW(i, c[0], c[1], c[2], c[3]); this.a2.setXYZW(i, c[4], c[5], c[6], c[7]); }); this.a1.needsUpdate = this.a2.needsUpdate = true; this.gc.instanceCount = A.length; }
  /** gambar ulang peta (penuh), atau hanya menambahkan bekas yang baru */
  gambar(penuh) {
    const r = this.env.r, S = this.S, k = this.kam, c = this.c, L = [], ganti = [], ac = r.autoClear, rt0 = r.getRenderTarget(); k.left = k.bottom = -S; k.right = k.top = S; k.updateProjectionMatrix(); k.matrixWorld.lookAt(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), k.up); k.matrixWorld.setPosition(c.x, 1.25, c.y); k.matrixWorldInverse.copy(k.matrixWorld).invert(); k.matrixWorldAutoUpdate = false;
    if (penuh) {
      L.push(this.dasar); const tukar = (m, b) => { ganti.push([m, m.material, m.frustumCulled]); m.material = b; m.frustumCulled = false; L.push(m); }, ts = this.city.ts, dekat = (x, z, w) => Math.abs(x - c.x) < S + w && Math.abs(z - c.y) < S + w;
      for (const t of this.city.tiles.values()) if (t && dekat(t.x + ts / 2, t.z + ts / 2, ts * .8)) for (const m of t.g.children) if (m.material === this.city.mA) tukar(m, this.mAr); else if (m.material === this.city.mG) tukar(m, this.mNol);
      for (const t of this.city.det || []) if (t.mesh && !t.dead && dekat(t.cx, t.cz, t.R + 40)) tukar(t.mesh, this.mLt); for (const q of this.lain || []) if (q.m.visible && dekat(q.x, q.z, q.w)) tukar(q.m, q.b);
    }
    this.tulis(penuh ? this.cap : this.baru); this.baru.length = 0; if (this.gc.instanceCount) L.push(...this.bekas);
    this.ad.children = L; r.autoClear = false; r.setRenderTarget(this.rt); if (penuh) r.clear(); r.render(this.ad, k); for (const [m, b, f] of ganti) { m.material = b; m.frustumCulled = f; }
    if (penuh) { r.setRenderTarget(this.rk); const q = this.env.quad, m0 = q.material; q.material = this.mIsi; r.render(this.env.qs, this.env.qc); q.material = m0; const x = c.x, z = c.y; r.readRenderTargetPixelsAsync(this.rk, 0, 0, 32, 32, new Uint8Array(4096)).then((d) => { this.isi = { d, x, z, S }; }).catch(() => { this.isi = null; }); const gl = r.getContext(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    r.setRenderTarget(rt0); r.autoClear = ac;
  }
  /** ada rumput di sekitar petak selebar s ini? */
  ada(x, z, s) { const I = this.isi; if (!I) return true; const n = 32 / (2 * I.S), a = (x - I.x + I.S) * n, b = (z - I.z + I.S) * n, r = s * .5 * n; if (a < 0 || b < 0 || a > 32 || b > 32) return true; for (let i = Math.max(0, Math.floor(a - r)); i <= Math.min(31, Math.floor(a + r)); i++) for (let j = Math.max(0, Math.floor(b - r)); j <= Math.min(31, Math.floor(b + r)); j++) if (I.d[((31 - j) * 32 + i) * 4] > 14) return true; return false; }
  update(dt, P, lihat) {
    const cam = this.env.cam, C = cam.position, man = !!P.manusia, tinggi = C.y > 90 || C.y < -.8, L = this.L; this.jeda -= dt; if (!lihat || tinggi) { for (const l of L) if (l) l.o.visible = false; U.uPetaP.value.w = 0; return; }
    const S = man && C.y < 14 ? 72 : 140, d = this.mx.copy(cam.matrixWorld).elements, fx = -d[8], fz = -d[10], fl = Math.hypot(fx, fz) || 1, R3 = man && C.y < 14 ? 66 : this.q.part < .5 ? 85 : 128, tx = 2 * S / this.rt.width * 8, X = C.x + fx / fl * S * .42, Z = C.z + fz / fl * S * .42, n = this.city.tiles.size + (this.city.det?.size || 0) * 1e3;
    if (S !== this.S || Math.max(Math.abs(X - this.c.x), Math.abs(Z - this.c.y)) > S * .22 || (this.kotor || n !== this.nt) && this.jeda < 0) { this.S = S; this.nt = n; this.kotor = 0; this.jeda = .6; this.c.set(Math.round(X / tx) * tx, Math.round(Z / tx) * tx, S, 0); this.gambar(1); this.jd = .8; U.uPetaP.value.set(this.c.x, this.c.y, .5 / S, 1); } else if (this.baru.length) this.gambar(0); U.uPetaP.value.w = 1;
    if (this.jd > 0 && (this.jd -= dt) <= 0) this.kotor = 1; // menara rinci bisa selesai dibuat sesudah peta digambar
    this.mx.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.mx); const px = 2 * Math.tan(cam.fov * Math.PI / 360) / this.env.rt.height, R = [[-2, -1, 6.2, 9.5], [2.5, 6, 17, 24], [13, 21, R3 * .72, R3]], E = this.env.scene.environmentIntensity, F = this.env.fill.intensity;
    if (!L[0]) R[1] = [-2, -1, 15, 22]; L.forEach((l, k) => {
      if (!l) return; const { s, a, u } = l, [r0, , , r1] = R[k], A = a.array; let q = 0; const h2 = r1 * r1 - C.y * C.y; if (h2 > 0) { const rr = Math.sqrt(h2), i0 = Math.floor((C.x - rr) / s), i1 = Math.floor((C.x + rr) / s), j0 = Math.floor((C.z - rr) / s), j1 = Math.floor((C.z + rr) / s), e = s * .72;
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1 && q < l.n; j++) { const x = (i + .5) * s, z = (j + .5) * s, dd = Math.hypot(x - C.x, z - C.z); if (dd > rr + e || Math.hypot(dd + e, C.y) < r0 || Math.abs(x - this.c.x) > S + e || Math.abs(z - this.c.y) > S + e) continue; this.sp.center.set(x, .2, z); this.sp.radius = e + .5; if (!this.fr.intersectsSphere(this.sp) || !this.ada(x, z, s)) continue; const h = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5453) % 1; A[q * 4] = x; A[q * 4 + 1] = z; A[q * 4 + 2] = Math.floor(h * 4) % 4; A[q * 4 + 3] = h; q++; } }
      l.o.visible = q > 0; l.g.instanceCount = q; if (!q) return; a.clearUpdateRanges(); a.addUpdateRange(0, q * 4); a.needsUpdate = true; u.uLod.value.set(...R[k]); u.uPx.value = px; u.uTerang.value.set(E, F, 0, 0);
    });
  }
}
