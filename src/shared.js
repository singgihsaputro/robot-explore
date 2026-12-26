// Uniform bersama + potongan GLSL yang dipakai semua material (kabut, bayangan jauh, noise).
import * as THREE from 'three';

const v3 = (r = 0, g = 0, b = 0) => ({ value: new THREE.Vector3(r, g, b) });
const f = (v = 0) => ({ value: v });
export const U = {
  uTime: f(), uSunDir: v3(0, 1, 0), uSunCol: v3(1, 1, 1), uZen: v3(), uHor: v3(), uFogSun: v3(),
  uFogDen: f(2e-4), uFogH: f(.0018), uNight: f(), uWet: f(), uUnder: f(), uSeaCol: v3(.02, .16, .2), uSunVis: f(1),
  uFarSh: { value: null }, uFarMat: { value: new THREE.Matrix4() }, uFarOn: f(), uNearC: v3(), uNearR: f(200), uPudar: { value: new THREE.Vector4(9, 22, 5, 10.5) },
  uGround: { value: null }, uGrid: { value: new THREE.Vector4() }, uGridN: { value: new THREE.Vector2(1, 1) },
  uMap: { value: null }, uMapR: v3(), uNoise: { value: null }, uFlash: { value: new THREE.Vector4() }, uShow: f(), uHot: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector4(0, -999, 0, 0)) }, uFlashC: v3(1, .6, .3),
  // bencana: ayunan gedung [tinggi, rendah, angin, arah], abu, kawah [x, z, r, aktif], padam [x, z, r, kuat], tsunami [muka, tinggi, jangkauan, surut], lumpur [kuat, batas]
  uGoy: { value: new THREE.Vector4(0, 0, 0, 0) }, uAbu: f(), uKawah: { value: new THREE.Vector4(0, 0, 0, 0) }, uHangus: { value: new THREE.Vector4(0, 0, 0, 0) }, uHangusR: f(1), uPadam: { value: new THREE.Vector4(0, 0, 0, 0) }, uTs: { value: new THREE.Vector4(-9e3, 0, 1, 0) }, uLumpur: { value: new THREE.Vector2() }, uJarak: { value: null }, uJarakR: { value: new THREE.Vector4(0, 0, 1, 0) },
  uLetus: { value: new THREE.Vector4(0, 0, 0, 0) }, uLetusB: { value: new THREE.Vector4(0, 0, 0, 0) }, uLetusC: { value: new THREE.Vector4(0, 0, 0, 0) },
  // akhir zaman dan incursion, dijelaskan di akhir.js
  uKia: { value: new THREE.Vector4(0, 0, 0, 0) }, uKib: { value: new THREE.Vector4(0, 0, 0, 0) }, uBum: { value: new THREE.Vector4(0, 1, 0, 0) }, uBumB: { value: new THREE.Vector4(0, 0, 0, 0) }, uBumC: { value: new THREE.Vector4(0, 0, 0, 0) }, uBmA: { value: null }, uBmB: { value: null },
  // semesta: 0 dunia kita, 1 dunia seberang; uLw: sedang menggambar dunia yang bukan tempat pemain
  uSem: f(), uLw: f(),
  // satu lampu sorot yang menerangi permukaan: posisi+kuat, arah, warna+cos tepi, [jarak redup, jarak halangan]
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
export const UNI = /* glsl */`
uniform float uTime,uFogDen,uFogH,uNight,uWet,uUnder,uFarOn,uNearR,uSunVis,uShow;
uniform vec3 uSunDir,uSunCol,uZen,uHor,uFogSun,uSeaCol,uNearC,uMapR,uFlashC;uniform vec4 uGrid,uFlash,uSuar,uSuarC;uniform vec2 uGridN,uSuarR;uniform vec3 uSuarD;
uniform vec4 uHot[6];uniform sampler2D uFarSh,uGround,uMap,uNoise;uniform mat4 uFarMat;
uniform vec4 uGoy,uKawah,uPadam,uTs,uJarakR,uLetus,uLetusB,uLetusC;uniform vec4 uHangus;uniform float uAbu,uHangusR,uSem;uniform vec2 uLumpur;uniform sampler2D uJarak;
float nyala(vec3 p){return uPadam.w<.01?1.:1.-uPadam.w*smoothstep(uPadam.z,uPadam.z*.85,length(p.xz-uPadam.xy));}
// dunia seberang: cahaya buatannya sian, ungu, dan emas pucat, bukan natrium
vec3 smc(vec3 e,vec3 p){float l=dot(e,vec3(.42,.42,.16)),h=fract(sin(floor(p.x/230.)*12.9+floor(p.z/230.)*78.2)*437.5);vec3 k=h<.56?vec3(.22,.98,1.18):h<.72?vec3(.74,.52,1.28):vec3(1.18,.98,.64);float s=max(e.r,max(e.g,e.b))-min(e.r,min(e.g,e.b));return mix(e,l*k*1.25,.62+.30*smoothstep(0.,.25,s/(l+.02)));}
float jrk(vec2 w){vec2 u=(w-uJarakR.xy)/uJarakR.z;return uJarakR.w<.5||min(u.x,u.y)<.002||max(u.x,u.y)>.998?9e3:texture2D(uJarak,u).r;}
float tbl(float s){return uTs.y*(s<0.?1.:pow(max(0.,1.-s/uTs.z),.7));}
float tsu(float s){float r=uTs.x-s;return r<=0.?0.:tbl(s)*(.5*(1.-exp(-r/7.))+.5*(1.-exp(-r/160.)))*uTs.w-.12*(1.-uTs.w);}
`;
export const SKYF = /* glsl */`
vec3 skyBase(vec3 d){float y=max(d.y,0.);float s=max(dot(d,uSunDir),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-y*3.4));c=mix(c,uFogSun,pow(s,5.)*.75*exp(-y*2.6));return c+uSunCol*(pow(s,90.)*.12+pow(s,900.)*.5)*uSunVis;}
`;
export const FOG = /* glsl */`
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
float farShadow(vec3 wp){
  float r=1.;
  if(uFarOn>.5){vec3 s=(uFarMat*vec4(wp,1.)).xyz*.5+.5;
    if(all(greaterThan(s,vec3(0.)))&&all(lessThan(s,vec3(1.)))){float t=1./float(textureSize(uFarSh,0).x);float z=s.z-.0012;float a=0.;
      for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4*t;a+=step(z,texture2D(uFarSh,s.xy+o).x);}
      float e=smoothstep(.5,.44,max(abs(s.x-.5),abs(s.y-.5)));float n=smoothstep(uNearR*.72,uNearR*.95,length(wp.xz-uNearC.xz));r=mix(1.,a*.25,e*n);}}
  float cl=texture2D(uNoise,wp.xz*.00016+uTime*.0009).r*.65+texture2D(uNoise,wp.xz*.0006-uTime*.0012).g*.35;
  return r*mix(1.,mix(.38,1.,smoothstep(.33,.45,cl)),(1.-uNight)*step(-.5,wp.y)*.85);}
`;
const C = THREE.ShaderChunk;
C.fog_pars_vertex = 'varying vec3 vWPos;';
C.fog_vertex = 'vWPos=transpose(mat3(viewMatrix))*mvPosition.xyz+cameraPosition;';
C.fog_pars_fragment = 'varying vec3 vWPos;\n' + UNI + NOISE + FOG;
C.fog_fragment = 'gl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWPos);';
{ // bayangan kota jauh ditempelkan setelah bayangan dekat lampu matahari
  const k = C.lights_fragment_begin, a = k.indexOf('directionalLight = directionalLights[ i ];'), b = k.indexOf('#endif', a) + 6;
  C.lights_fragment_begin = k.slice(0, b) + '\n directLight.color*=farShadow(vWPos);\n' + k.slice(b);
}

// cahaya jalanan yang hangat menerpa apa pun di dekat tanah pada malam hari
const GLOW = 'if(uNight>.01&&uUnder<.5&&uShow<.5)totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.27)*uNight*.117*nyala(vWPos)*exp(-max(vWPos.y,0.)*.045);';
// abu gunung menumpuk di bidang yang menghadap atas; lumpur tsunami tertinggal sampai garis air
// hangus oleh kilat panas: hanya sisi yang menghadap ledakan, yang terlindung tetap bersih
const ALAM = `if(uHangus.w>.004&&uShow<.5){vec3 l=uHangus.xyz-vWPos;float n=texture2D(uNoise,vWPos.xz*.05+vWPos.y*.03).r*.5+texture2D(uNoise,vWPos.xz*.6+vWPos.y*.2).g*.5,f=smoothstep(-.02,.28,dot(inverseTransformDirection(normal,viewMatrix),normalize(l)));float k=clamp(uHangus.w*smoothstep(uHangusR*1.35,uHangusR*.4,length(l.xz))*mix(.12,1.,f)*(.5+.75*n),0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.10+vec3(.013,.011,.010),k);roughnessFactor=mix(roughnessFactor,.95,k);metalnessFactor*=1.-k;}
if(uAbu>.004&&uShow<.5){float up=inverseTransformDirection(normal,viewMatrix).y,n=texture2D(uNoise,vWPos.xz*.07).r*.5+texture2D(uNoise,vWPos.xz*.7).g*.5;float k=smoothstep(.12,.62,up+uAbu*.3-.2+(n-.5)*.5)*smoothstep(0.,.35,uAbu*1.3-n*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.29,.275)*(.72+.5*n),k*.94);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.26,.25),uAbu*.25);roughnessFactor=mix(roughnessFactor,1.,k);metalnessFactor*=1.-k;}
if(uLumpur.x>.004&&vWPos.y<uTs.y+1.&&uShow<.5){float s=jrk(vWPos.xz);if(s<uLumpur.y&&s>-40.){float n=texture2D(uNoise,vWPos.xz*.045+vWPos.y*.02).r,n2=texture2D(uNoise,vWPos.xz*.6+vWPos.y*.13).g,hm=tbl(s)*.92+(n-.5)*.7,k=smoothstep(hm+.1,hm-.25,vWPos.y)*uLumpur.x,up=smoothstep(.4,.9,inverseTransformDirection(normal,viewMatrix).y);vec3 md=mix(vec3(.165,.125,.085),vec3(.095,.072,.05),n)*(.7+.6*n2);diffuseColor.rgb=mix(diffuseColor.rgb,md,k*mix(.55+.3*n2,.92,up));diffuseColor.rgb*=1.-.35*k*smoothstep(.5,0.,abs(vWPos.y-hm+.15));roughnessFactor=mix(roughnessFactor,mix(.75,.18,smoothstep(.45,.6,n)*up),k);metalnessFactor*=1.-k;}}`;
// lubang kawah: [bahan, kelipatan jari-jari]
const LUB = { terrain: 1, jalan: 1, area: 1, panel: 1.3, panelF: 1.3, house: 1.3, pohon: 1.6, lampu: 1.6, jejak: 1.8, papan: 1.3 }, TETAP = /robot|orang|warga|zirah|kaca|lampion|gunung/;
const SEMESTA = 'if(uSem>.5&&uShow<.5)totalEmissiveRadiance=smc(totalEmissiveRadiance,vWPos);';
const SUAR = `if(uSuar.w>.001){vec3 l=vWPos-uSuar.xyz;float d=length(l);l/=max(d,.001);float c=dot(l,uSuarD);if(c>uSuarC.w){float sp=smoothstep(uSuarC.w,mix(uSuarC.w,1.,.72),c);sp*=sp*smoothstep(.4,1.6,d)*(1.-smoothstep(uSuarR.y*1.04+1.5,uSuarR.y*1.18+6.,d));float nl=max(dot(inverseTransformDirection(normal,viewMatrix),-l),0.);totalEmissiveRadiance+=diffuseColor.rgb*uSuarC.rgb*(uSuar.w*sp*(nl*.85+.15)/(1.+d*d/(uSuarR.x*uSuarR.x)));}}`;
/** MeshStandardMaterial dengan sisipan GLSL. s: {vp,vn,vt,fp,fc,fr,fe} */
export function std(p, s = {}, uni = {}) {
  const m = new (s.phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(p); m.fog = false;
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, U, uni);
    h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\n' + (s.vp || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (s.vn || '')).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (s.vt || ''));
    h.fragmentShader = h.fragmentShader.replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + (s.fp || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (LUB[s.key] ? `if(uKawah.w>.5&&length(vWPos.xz-uKawah.xy)<uKawah.z*${LUB[s.key].toFixed(2)})discard;` : '') + (s.fc || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (s.fr || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (s.fn || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (TETAP.test(s.key) ? '' : ALAM) + (s.fe || '') + GLOW + (TETAP.test(s.key) ? '' : SEMESTA) + SUAR)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + (s.fa || ''));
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
