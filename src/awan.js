// Awan volumetrik: awan jamur, kolom letusan, dan corong tornado, dihitung dengan raymarching di atas derau 3D.
import * as THREE from 'three';
import { U, UNI, NOISE, FOG } from './shared.js';
/** derau Worley bertingkat yang bersambung di semua sisi; R bentuk besar, G rincian */
let tekstur = null;
export function derau3() {
  if (tekstur) return tekstur; const S = 64, D = new Uint8Array(S * S * S * 2), rn = (() => { let s = 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), W = [4, 8, 16, 32].map((n) => { const p = new Float32Array(n * n * n * 3); for (let i = 0; i < p.length; i++) p[i] = rn(); return { n, p }; });
  const w = ({ n, p }, x, y, z) => { const fx = x * n / S, fy = y * n / S, fz = z * n / S, ix = fx | 0, iy = fy | 0, iz = fz | 0; let m = 9; for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const i = (((iz + c + n) % n) * n * n + ((iy + b + n) % n) * n + (ix + a + n) % n) * 3, u = ix + a + p[i] - fx, v = iy + b + p[i + 1] - fy, q = iz + c + p[i + 2] - fz, d = u * u + v * v + q * q; if (d < m) m = d; } return 1 - Math.min(1, Math.sqrt(m)); };
  let k = 0; for (let z = 0; z < S; z++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = w(W[0], x, y, z), b = w(W[1], x, y, z), c = w(W[2], x, y, z), d = w(W[3], x, y, z); D[k++] = (a * .6 + b * .28 + c * .12) * 255; D[k++] = (b * .5 + c * .32 + d * .18) * 255; }
  const t = tekstur = new THREE.Data3DTexture(D, S, S, S); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
const KEPALA = UNI + NOISE + FOG + /* glsl */`
precision highp sampler3D;uniform sampler3D tN;uniform vec4 uA,uB,uC,uD;uniform vec3 uW1,uW2;varying vec3 vW;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
`;
// uA: x, z, tinggi pusat tudung, jari-jari tudung | uB: setengah tinggi tudung, jari-jari batang, jari-jari debu dasar, tinggi debu dasar
// uC: sudut guling, panas tudung, panas pangkal, kepekatan | uD: gulir naik (m), keburaman total, jari-jari bola api, melebar di puncak
const JAMUR = KEPALA + /* glsl */`
float bentuk(vec3 p,out vec3 q,out float jr,out float ht){
  float r=length(p.xz)+1e-3,yc=p.y-uA.z,R=uA.w,H=uB.x;vec2 c=vec2(r,yc);
  float e1=length(c/vec2(R,yc>0.?H:H*.62)),e2=length((c-vec2(R*.6,-H*.16))/vec2(R*.45,H*.62));
  float tud=max(1.-e1,(1.-e2)*.72);tud-=.55*smoothstep(R*.42,0.,length((c-vec2(uB.y*1.7,-H*.72))/vec2(1.,.8)))*step(yc,0.);
  float hy=clamp(p.y/max(uA.z,1.),0.,1.),sr=uB.y*(.62+1.5*exp(-hy*9.)+uD.w*pow(hy,3.)+.38*hy);
  float btg=1.-r/max(sr,1.);if(uB.y<1.||p.y>uA.z)btg=-9.;
  float dsr=1.-length(vec2(r/max(uB.z,1.),max(p.y,0.)/max(uB.w,1.)));if(uB.z<2.)dsr=-9.;
  // derau ikut menggulung di tudung dan naik di batang
  vec2 rc=vec2(R*.6,-H*.1),v=c-rc;float th=uC.x*exp(-dot(v,v)/(R*R*.32));v=rt(th)*v;vec2 c2=rc+v;vec3 qt=vec3(p.xz/r*c2.x,c2.y).xzy/R*.46;
  float tw=p.y/max(uB.y,1.)*.10;vec3 qb=vec3(rt(tw)*p.xz,p.y-uD.x).xzy/max(uB.y,40.)*.17;
  vec3 qd=vec3(p.x,p.y*1.4,p.z)/max(uB.z,60.)*.9-vec3(p.x,0.,p.z)/r*uD.x*.0011;
  float m=smoothstep(-.35,.25,tud-btg);q=mix(qb,qt,m);if(dsr>max(tud,btg*.8))q=qd;
  ht=uC.y*exp(-e2*e2*1.15)*(yc>-H?1.:0.)+uC.z*exp(-hy*3.2)*smoothstep(-.2,.5,btg);
  float s=max(max(tud,btg*.8),dsr*.55);jr=min(min(max(-tud*min(R,H),0.),max(r-sr,p.y-uA.z)),max(-dsr*uB.w,0.));return s;}
float rapat(vec3 p,out float ht,float lod){vec3 q;float jr;float s=bentuk(p,q,jr,ht);if(s<-.13)return 0.;vec2 n=texture(tN,q).rg;float k=(n.r-.5)*2.3+.5;if(lod>.5)k+=(texture(tN,q*3.3+.31).g-.5)*.95;return clamp((s*2.1+k-.80)*3.,0.,1.)*smoothstep(-.13,.10,s);}
void main(){
  vec3 o=cameraPosition-vec3(uA.x,0.,uA.y),d=normalize(vW-cameraPosition);float Rb=max(uA.w*1.32,uB.z*1.15),top=uA.z+uB.x*1.35;
  float a=max(dot(d.xz,d.xz),1e-5),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-Rb*Rb,D=b*b-a*c;if(D<0.)discard;D=sqrt(D);float t0=(-b-D)/a,t1=(-b+D)/a;
  float iy=1./(abs(d.y)<1e-4?1e-4:d.y),y0=(0.-o.y)*iy,y1=(top-o.y)*iy;t0=max(max(t0,min(y0,y1)),0.);t1=min(t1,max(y0,y1));if(t1<=t0)discard;
  float R=uA.w,ds=max(min(R,uB.x)*2.6/float(LANGKAH),(t1-t0)/float(LANGKAH)*.55),t=t0+ds*ign(gl_FragCoord.xy);vec3 C=vec3(0.);float T=1.,jt=0.,jw=0.;vec3 L=uSunDir;L.y=max(L.y,.12);L=normalize(L);
  vec3 lan=uZen*.75+uHor*.35,baw=uHor*.55+vec3(.05,.03,.014)*uNight;
  for(int i=0;i<LANGKAH;i++){if(t>t1||T<.015)break;vec3 p=o+d*t;float ht;vec3 q;float jr;float s=bentuk(p,q,jr,ht);
    if(s<-.13){t+=max(ds*1.2,jr*.55);continue;}
    vec2 n=texture(tN,q).rg;float n2=texture(tN,q*3.3+.31).g,k=(n.r-.5)*2.3+.5+(n2-.5)*.95+(texture(tN,q*9.1).g-.5)*.42;float de=clamp((s*2.1+k-.80)*3.,0.,1.)*smoothstep(-.13,.10,s);
    if(de>.01){float sh=0.,h2;for(int j=1;j<=CAHAYA;j++){float u=float(j)/float(CAHAYA);sh+=max(0.,rapat(p+L*R*.62*u*u,h2,j==1?1.:0.))*u;}
      float li=exp(-sh*2.3/float(CAHAYA)*2.)*.92+.08*exp(-sh*.5),up=clamp(.5+.5*(p.y-uA.z)/max(uB.x,1.),0.,1.),cel=smoothstep(.15,1.05,k);
      vec3 al=mix(uW2,uW1,smoothstep(.15,.75,p.y/max(uA.z+uB.x,1.)));vec3 e=al*(uSunCol*li*.46+mix(baw,lan,up)*(.20+.72*cel));
      e+=uFlashC*al*uFlash.w*exp(-length(p+vec3(uA.x,0.,uA.y)-uFlash.xyz)/(R*1.4+60.))*1.6;
      float hh=ht*(1.42-.62*k)*(1.15-.4*de);e+=mix(vec3(1.5,.13,.008),vec3(7.5,4.1,1.7),smoothstep(.25,1.05,hh))*smoothstep(.10,.75,hh)*(1.+3.*smoothstep(.8,1.3,hh));
      float al2=1.-exp(-de*ds/max(R,40.)*uC.w);C+=e*al2*T;jt+=t*al2*T;jw+=al2*T;T*=1.-al2;}
    t+=ds*(de>.01?1.:1.25);}
  float A=1.-T;if(A<.01)discard;C/=max(A,1e-3);vec3 wp=cameraPosition+d*(jt/max(jw,1e-3))*.42;C=applyFog(C,wp);gl_FragColor=vec4(C,smoothstep(0.,.96,A)*uD.y);}`;
// uA: x, z, tinggi, jari-jari kaki | uB: kembang 0..1, tampak 0..1, arah condong x, z
const CORONG = KEPALA + BEL() + /* glsl */`
float lebar(float h){return uA.w*(.40+.42*pow(h,.6)+3.1*pow(h,3.4))*mix(.35,1.,uB.x);}
float bentuk(vec3 p,out vec3 q,out float jr,out float db){float h=clamp(p.y/uA.z,0.,1.);vec2 c=p.xz-bel(h);float r=length(c),R=lebar(h);float ph=uTime*(2.1-1.0*h)*min(1.7,60./(uA.w+18.))-h*5.5;vec2 w=rt(-ph)*c;q=vec3(w.x/R*.30,p.y/uA.w*.055-uTime*.05,w.y/R*.30);
  float s=1.-r/R;float ek=smoothstep(uB.x*1.25-.18,uB.x*1.25-.45,1.-h);s-=(1.-ek)*1.4;
  float dr=1.-length(vec2(r/(uA.w*2.5),max(p.y,0.)/(uA.w*1.25+12.)));db=smoothstep(-.1,.25,dr*.7*uB.x-s*.25);float sd=dr*.62-(1.-uB.x)*1.5;if(sd>s){q=vec3(w.x,p.y*.8-uTime*3.,w.y)/uA.w*.17;}jr=min(max(r-R,0.),max(-dr*uA.w*1.2,0.));return max(s,sd);}
void main(){vec3 o=cameraPosition-vec3(uA.x,0.,uA.y),d=normalize(vW-cameraPosition);float Rb=uA.w*4.2+50.;float a=max(dot(d.xz,d.xz),1e-5),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-Rb*Rb,D=b*b-a*c;if(D<0.)discard;D=sqrt(D);float t0=(-b-D)/a,t1=(-b+D)/a,iy=1./(abs(d.y)<1e-4?1e-4:d.y),y0=-o.y*iy,y1=(uA.z-o.y)*iy;t0=max(max(t0,min(y0,y1)),0.);t1=min(t1,max(y0,y1));if(t1<=t0)discard;
  float R=uA.w,ds=max(R*4./float(LANGKAH),(t1-t0)/float(LANGKAH)*.5),t=t0+ds*ign(gl_FragCoord.xy);vec3 C=vec3(0.);float T=1.;vec3 L=normalize(vec3(uSunDir.x,.55,uSunDir.z)+vec3(.001));
  for(int i=0;i<LANGKAH;i++){if(t>t1||T<.015)break;vec3 p=o+d*t,q;float jr,db;float s=bentuk(p,q,jr,db);if(s<-.5){t+=max(ds,jr*.6);continue;}vec2 n=texture(tN,q).rg;float k=n.r*.85+(texture(tN,q*vec3(3.1,2.3,3.1)+.2).g-.5)*.55+(texture(tN,q*vec3(8.,5.,8.)).g-.5)*.22;float de=clamp((s*1.7+k-.62)*3.2,0.,1.);
    if(de>.01){vec3 q2;float j2,b2;float s2=bentuk(p+L*R*.55,q2,j2,b2);float li=exp(-max(0.,s2*1.7+texture(tN,q2).r*.85-.5)*2.6),h=p.y/uA.z;vec3 al=mix(vec3(.17,.18,.18),vec3(.30,.235,.165),clamp(db+smoothstep(.16,.0,h)*.8,0.,1.));vec3 e=al*(uHor*(.7+2.3*li)+uZen*.4+uSunCol*.10*li)*(.45+.9*smoothstep(.2,.8,k));e+=uFlashC*al*uFlash.w*exp(-length(p+vec3(uA.x,0.,uA.y)-uFlash.xyz)*.0035)*1.3;
      float al2=1.-exp(-de*ds/R*mix(9.,3.2,db));C+=e*al2*T;T*=1.-al2;}t+=ds*.9;}
  float A=1.-T;if(A<.01)discard;C/=max(A,1e-3);gl_FragColor=vec4(applyFog(C,cameraPosition+d*t*.8),smoothstep(0.,.95,A)*uB.y);}`;
/** kelokan sumbu corong, dipakai juga oleh serpihan */
export function BEL() { return 'vec2 bel(float h){float t=uTime*.30;return vec2(sin(h*2.7+t),cos(h*2.2+t*.83)-cos(t*.83))*h*(uA.w*.9+52.);}'; }
export class Awan {
  constructor(env, jenis) {
    const q = env.q, n = q.ao ? (q.far > 3000 ? [64, 4] : [46, 3]) : [28, 2]; this.env = env; this.j = jenis; const v = () => ({ value: new THREE.Vector4(0, 0, 0, 0) }), u = this.u = { ...U, tN: { value: derau3() }, uA: v(), uB: v(), uC: v(), uD: v(), uW1: { value: new THREE.Vector3(.8, .78, .75) }, uW2: { value: new THREE.Vector3(.35, .29, .24) } };
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, defines: { LANGKAH: n[0], CAHAYA: n[1] }, transparent: true, depthWrite: false, side: 2, vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: jenis ? CORONG : JAMUR })); this.m.frustumCulled = false; this.m.renderOrder = jenis ? -60 : -80; this.m.visible = false; this.m.onBeforeRender = () => { this.tempel(); this.m.updateMatrixWorld(true); }; env.scene.add(this.m);
  }
  /** bidang tegak di sumbu awan, menghadap kamera, cukup besar untuk menutup siluetnya */
  tempel() { const u = this.u, c = this.env.cam.position, x = u.uA.value.x, z = u.uA.value.y, dx = c.x - x, dz = c.z - z, D = Math.max(1, Math.hypot(dx, dz)), R = Math.min(this.j ? u.uA.value.w * 4.4 + 60 : Math.max(u.uA.value.w * 1.34, u.uB.value.z * 1.16), 1e5), top = this.j ? u.uA.value.z : u.uA.value.z + u.uB.value.x * 1.36, dl = Math.max(D * .08, D - R), W = R * D / Math.max(dl, Math.sqrt(Math.max(1, D * D - R * R))), H = Math.max(top, c.y + (top - c.y) * D / dl) + 5, lo = Math.min(0, c.y - c.y * D / dl) - 5; this.m.position.set(x, (H + lo) / 2, z); this.m.rotation.y = Math.atan2(dx, dz); this.m.scale.set(W, (H - lo) / 2, 1); }
}

/** kubah embun yang mekar bersama gelombang kejut di udara lembap */
export class Kubah {
  constructor(env) { this.t = 0; const u = this.u = { ...U, k: { value: 0 } }; this.m = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 40), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: 1, vertexShader: 'varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=position;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: UNI + NOISE + 'uniform float k;varying vec3 vW,vN;void main(){if(vW.y<0.)discard;vec3 V=normalize(cameraPosition-vW);float f=1.-abs(dot(normalize(vN),V));float n=texture2D(uNoise,vec2(atan(vN.z,vN.x)*1.3,vN.y*1.6)).r*.6+texture2D(uNoise,vec2(atan(vN.z,vN.x)*5.,vN.y*6.)).g*.4;float a=(pow(f,3.2)*.75+.10*smoothstep(.45,.7,n))*k*(.55+.8*n);gl_FragColor=vec4(uHor*.9+uSunCol*.10+vec3(.03),clamp(a,0.,.85));}' })); this.m.frustumCulled = false; this.m.renderOrder = -70; this.m.visible = false; env.scene.add(this.m); }
  mulai(p, v) { this.t = 0; this.v = v; this.m.visible = true; this.m.position.copy(p); }
  maju(dt) { this.t += dt; const t = this.t; this.m.scale.setScalar(Math.max(1, this.v * t)); this.u.k.value = Math.min(1, t * 1.6) * Math.max(0, 1 - t / 5.5); if (t > 5.5) this.m.visible = false; }
}
