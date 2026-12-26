// Debu, asap, dan api: bahan partikelnya, serta lapisan setengah resolusi yang digambar sesudah kota selesai.
// Lapisan itu membaca kedalaman adegan, jadi tepinya melembut di tanah, dinding, dan badan robot, tidak terpotong lurus. Debunya ikut terang dan teduh gedung,
// memantulkan lampu kota pada malam hari, dan jauh lebih ringan karena titik yang bertumpuk hanya seperempatnya.
import * as THREE from 'three';
import { U, UNI, NOISE, KABUT } from './shared.js';
import { PANTUL } from './pantul.js';

/** bagian matahari yang sampai di titik p menurut peta bayangan kota; satu contoh, cukup untuk debu */
const TEDUH = /* glsl */`uniform highp sampler2DShadow uB2,uB3;uniform mat4 uBm[4];uniform vec4 uBp[4];
float teduh(vec3 p){float w=0.,r=1.;
  if(uBp[2].w>.5){vec3 s=(uBm[2]*vec4(p,1.)).xyz;w=smoothstep(.5,.455,max(abs(s.x-.5),abs(s.y-.5)));if(w>0.)r=mix(1.,textureLod(uB2,vec3(s.xy,s.z-.4/uBp[2].z),0.),w);}
  if(w<1.&&uBp[3].w>.5){vec3 s=(uBm[3]*vec4(p,1.)).xyz;float e=smoothstep(.5,.44,max(abs(s.x-.5),abs(s.y-.5)))*step(s.z,1.);if(e>0.)r*=mix(1.,textureLod(uB3,vec3(s.xy,s.z-1.2/uBp[3].z),0.),e*(1.-w));}
  return r;}
`;
/** jenis yang kecil dan tajam (percik, gelembung, kilat) tetap di gambar utama; sisanya masuk lapisan. L: 0 semua di gambar utama (kualitas rendah), 1 yang tajam saja, 2 lapisan */
const VERT = (L) => UNI + NOISE + PANTUL + (L === 2 ? '' : TEDUH) + /* glsl */`
attribute vec4 p0,p1,p2,p3;uniform vec4 uAngin;varying vec2 vU;varying vec4 vC;varying vec4 vK;varying vec3 vWPos,vL,vM;varying float vZ;
void main(){float t=uTime-p0.w,L=p1.w,k=t/L;gl_Position=vec4(2.,2.,2.,1.);vU=vec2(0.);vC=vK=vec4(0.);vWPos=vL=vM=vec3(0.);vZ=0.;if(t<0.||k>1.||L<=0.)return;float ty=p2.z;
  ${L ? `if((ty==2.||ty==4.||ty==6.)==${L === 2})return;` : ''}
  vec3 v=p1.xyz;float dr=ty==2.?.35:ty==3.?.5:ty==4.?1.6:ty==1.?2.4:ty==7.?.9:1.15;vec3 w=p0.xyz+v*(1.-exp(-dr*t))/dr;w.y+=ty==2.?-7.*t*t:ty==3.?-5.5*t*t:ty==4.?1.8*t:ty==5.?2.6*t:ty==0.?.35*t:ty==6.?0.:ty==7.?2.2*t:1.5*t;if(ty==0.||ty==5.||ty==7.||ty==3.)w.xz+=uAngin.xy*(t-(1.-exp(-1.1*t))/1.1)*(ty==0.?.55:.85);if(ty!=4.&&ty!=3.)w.y=max(w.y,ty==2.?.1:-60.);
  float s=mix(p2.x,p2.y,1.-pow(1.-k,ty==0.||ty==5.||ty==7.?2.6:1.6));vec4 m=viewMatrix*vec4(w,1.);float a=p2.w*6.28+t*(p2.w-.5)*(ty==0.?.35:.9);vec2 q=position.xy;
  if(ty==2.){vec3 vv=v*exp(-dr*t);vv.y-=14.*t;vec2 d=normalize((viewMatrix*vec4(vv,0.)).xy+1e-4);float tp=clamp(length(w-cameraPosition)*.018,.13,1.),pj=1.+length(vv)*.12;q=vec2(q.x*d.y*tp+q.y*d.x*pj,-q.x*d.x*tp+q.y*d.y*pj);}else q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
  m.xy+=q*s;m.z+=ty==6.?min(s*.5,9.):${L === 2 ? 'min(s*.10,2.)' : 'min(s*.25,6.)'};vU=position.xy;vC=p3;vK=vec4(k,ty,p2.w,s);vWPos=${L === 2 ? 'cameraPosition+m.xyz*mat3(viewMatrix)' : 'w+vec3(0.,q.y*s,0.)'};vZ=-m.z;
  if(ty!=2.&&ty!=6.){vL=vec3(langit(w,vec3(0.,1.,0.)),${L === 2 ? '1.' : 'teduh(w)'});if(uNight>.02)vM=kotaMalam(w,vec3(0.,1.,0.))*uNight;}
  gl_Position=projectionMatrix*m;}`;
const FRAG = (L) => UNI + NOISE + KABUT + (L === 2 ? TEDUH + 'uniform sampler2D tDalam;uniform vec2 uPz;' : '') + /* glsl */`
varying vec2 vU;varying vec4 vC;varying vec4 vK;varying vec3 vWPos,vL,vM;varying float vZ;
void main(){float k=min(vK.x,1.),ty=floor(vK.y+.5),r=length(vU);if(r>1.)discard;vec3 c;float a;
  ${L === 2 ? `// menyatu dengan benda di belakangnya
  float sl=uPz.y/(texelFetch(tDalam,ivec2(gl_FragCoord.xy)*2,0).r*2.-1.+uPz.x)-vZ;if(sl<=0.)discard;float tp=pow(min(sl/clamp(vK.w*.62,.06,5.5),1.),.75);` : 'float tp=1.;'}
  if(ty==2.){a=(1.-r)*(1.-r);gl_FragColor=vec4(vC.rgb*a*6.*(1.-k),0.);return;}
  if(ty==6.){float g=pow(1.-r,2.6)+.5*pow(1.-r,9.);gl_FragColor=vec4(vC.rgb*g*pow(1.-k,1.7)*mix(7.,3.6,uNight)*vC.a,0.);return;}
  vec2 u=vU*.21+vK.z*7.3;float n=texture2D(uNoise,u+k*.03).r*.6+texture2D(uNoise,u*2.7-k*.05).g*.4;
  if(ty==1.){float n3=texture2D(uNoise,u*6.1+vec2(k*.16,-k*.1)).b,q=n*.72+n3*.28;float e=smoothstep(.02,.30,q*1.35-r*.82-k*.5+.06);float h=clamp(q*1.5-r*.55-k*1.15+.42,0.,1.);c=mix(vec3(.75,.055,.008),vec3(1.9,.52,.07),smoothstep(.1,.45,h));c=mix(c,vec3(2.9,1.75,.75),smoothstep(.5,.95,h));c=mix(vec3(.03,.026,.024)*(uHor*2.+.3),c*vC.rgb*mix(2.1,.62,uNight),smoothstep(.0,.22,h));gl_FragColor=vec4(c*e*(1.-k*k*k),e*smoothstep(.0,mix(.32,.16,uNight),k+.25*(1.-h))*.8*(1.-k*k))*tp;return;}
  if(ty==4.){a=smoothstep(1.,.86,r)*(.18+.8*smoothstep(.62,.95,r)+.9*smoothstep(.25,.0,length(vU-vec2(-.35,.4))));gl_FragColor=vec4(applyFog(vec3(.75,.95,1.),vWPos)*a*(1.-k)*.7,a*.3*(1.-k));return;}
  if(ty==0.||ty==5.)n=n*.74+texture2D(uNoise,u*7.3+vec2(.0,k*.06)).b*.26;a=smoothstep(.0,ty==0.||ty==5.?.34:.42,n*1.3-r*.95-k*.28+.1)*vC.a*smoothstep(0.,.06,k)*pow(1.-k,ty==3.?.8:ty==0.?.95:1.25)*tp;
  ${L === 2 ? '' : 'if(uUnder<.5)a*=smoothstep(mix(-1.2,.05,clamp(vK.w*.16,0.,1.)),.6+min(vK.w*.22,6.),vWPos.y);'}float jk=length(vWPos-cameraPosition)/max(vK.w,.25);a*=vK.w>2.?smoothstep(.08,.55,jk):smoothstep(.15,1.6,jk);if(a<.004)discard;
  vec2 gn=vec2(texture2D(uNoise,u+vec2(.018,0.)).r-texture2D(uNoise,u-vec2(.018,0.)).r,texture2D(uNoise,u+vec2(0.,.018)).r-texture2D(uNoise,u-vec2(0.,.018)).r);vec3 N=normalize(vec3(vU*.9-gn*2.6,.75*sqrt(max(1.-r*r,.02))));vec3 S=normalize((viewMatrix*vec4(uSunDir,0.)).xyz),V=normalize(vWPos-cameraPosition);float d=dot(N,S)*.5+.5;float th=pow(max(dot(V,uSunDir),0.),6.);
  ${L === 2 ? 'float sn=teduh(vWPos+V*(n-.45)*vK.w*.7+uSunDir*.4);' : 'float sn=vL.z;'}
  vec3 bl=uHor*.58+uZen*.32;bl=mix(bl,vec3(dot(bl,vec3(.3,.55,.15)))*vec3(1.02,1.,.97),.55*(1.-uNight));vec3 cahaya=bl*mix(.16,1.,vL.x)*(.78+.22*N.y)+uSunCol*(sn*(d*d*.25+th*.42*(1.-a))+vL.y*.022)+vec3(.012)+vM*(1.05-.35*N.y)+uFlashC*uFlash.w*exp(-length(vWPos-uFlash.xyz)*.018)*1.6;
  if(uSuar.w>.001){vec3 l=vWPos-uSuar.xyz;float e=length(l);l/=max(e,.001);float q=dot(l,uSuarD);if(q>uSuarC.w){q=clamp((q-uSuarC.w)/(1.-uSuarC.w),0.,1.);cahaya+=uSuarC.rgb*uSuar.w*q*q*.22/(1.+e*e/(uSuarR.x*uSuarR.x));}}
  c=vC.rgb*cahaya;c*=.72+.45*n;c=applyFog(c,vWPos);gl_FragColor=vec4(c*a,a);}`;
/** dipakai penggabung akhir: lapisan setengah resolusi diperbesar mengikuti kedalaman, jadi tidak merembes ke tepi benda di depannya */
export const NAIK = /* glsl */`uniform sampler2D tP,tPd;uniform float uAsap;uniform vec2 uPz;
  float dalam(float d){return uPz.y/(d*2.-1.+uPz.x);}
  vec4 naikAsap(vec2 u){ivec2 H=textureSize(tP,0);vec2 p=u*vec2(H)-.5,f=fract(p);ivec2 b=ivec2(floor(p));float z=dalam(texture2D(tPd,u).r),w=1e-5;vec4 s=vec4(0.);
    for(int i=0;i<4;i++){ivec2 o=ivec2(i&1,i>>1),h=clamp(b+o,ivec2(0),H-1);float k=(o.x==0?1.-f.x:f.x)*(o.y==0?1.-f.y:f.y)/(.03+abs(dalam(texelFetch(tPd,h*2,0).r)-z)/z);s+=texelFetch(tP,h,0)*k;w+=k;}return s/w;}
`;
/** bahan partikel untuk lapisan L (lihat VERT); u = uniform tambahan */
export const bahanAsap = (L, u = {}) => new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: VERT(L), fragmentShader: FRAG(L), transparent: true, depthWrite: false, depthTest: L !== 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

/** lapisan setengah resolusi milik env.js */
export class LapisAsap {
  constructor() { this.adegan = new THREE.Scene(); this.adegan.matrixWorldAutoUpdate = false; this.sampai = -1; this.u = { tP: { value: null }, tPd: { value: null }, uAsap: { value: 0 }, uPz: { value: new THREE.Vector2() }, tDalam: { value: null } }; }
  ukuran(W, H) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  /** gambar bila ada debu yang hidup; panggil sesudah adegan utama selesai. Mengisi uAsap (1 = terpakai) */
  gambar(r, cam, D, boleh) {
    const u = this.u, on = boleh && U.uTime.value < this.sampai; u.uAsap.value = on ? 1 : 0; if (!on) return; const P = cam.projectionMatrix.elements; u.uPz.value.set(P[10], P[14]); u.tDalam.value = u.tPd.value = D; u.tP.value = this.rt.texture;
    const k = r.getClearColor(warna), a = r.getClearAlpha(); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(true, false, false); const ac = r.autoClear; r.autoClear = false; r.render(this.adegan, cam); r.autoClear = ac; r.setClearColor(k, a);
  }
}
const warna = new THREE.Color();
