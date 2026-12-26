// Tampilan tanah yang cekung dan menonjol: air sungai dan kolam, dinding batu kali, jembatan, dermaga, dan kanstin. Bentuknya dari tepian.js (dibuat worker.js per petak).
// Lubang di tanah dibuat dengan stensil: bidang air menandai piksel, lalu tanah dan bidang rata di city.js melewati piksel itu sehingga dinding dan air di bawahnya tampak.
import * as THREE from 'three';
import { U, UNI, std } from './shared.js';
import { AIR_JALAN } from './senja.js';

/** riak air tenang (kemiringan permukaan); dipakai juga pantulan layar mSR di env.js */
export const RIAK = /* glsl */`
vec2 riak(sampler2D tex,vec2 w,float T,float L){float n=1./(1.+L*.012);vec2 q=(texture2D(tex,w*.043+vec2(T*.0085,T*.0051)).rg-.48)*.62+(texture2D(tex,w*.151-vec2(T*.019,-T*.0125)).gb-.48)*.5*n+(texture2D(tex,w*.53+vec2(T*.041,T*.03)).rb-.48)*.32*n;return q*.15;}
`;
/** warna air sungai dan danau: cokelat kehijauan, berbeda tiap tempat */
export const WARNA_AIR = 'vec3 warnaAir(vec2 w,float n){return mix(vec3(.082,.076,.046),vec3(.050,.068,.042),smoothstep(.38,.62,texture2D(uNoise,w*.0007+.31).g))*(.80+.42*n);}\n';

const AIR_FC = /* glsl */`{vec2 w=vWPos.xz;if(gS(w).x<-12.)discard;vec3 E=cameraPosition-vWPos;float L=length(E);E/=L;float n=texture2D(uNoise,w*.017).r,n2=texture2D(uNoise,w*.12+uTime*.004).g,dk=1.-smoothstep(12.,46.,L);vec2 q=riak(uNoise,w,uTime,L);
  vec2 dw=w-uWk.xy;float dd=length(dw);if(uWk.z>.01&&dd<40.)q+=dw/max(dd,.4)*sin(dd*2.1-uTime*7.)*exp(-dd*.17)*uWk.z*.34;
  if(uWet*dk>.02)q-=teksturAspal(uNoise,w,uWet,1.,uTime,dk);gN=normalize(vec3(-q.x,1.,-q.y));float nv=max(dot(gN,E),0.);gF=min(.97,.02+.98*pow(1.-nv,5.));vec3 c;gR=mix(.05,.16,smoothstep(40.,600.,L));
  if(vWPos.y<-.9){c=warnaAir(w,n);c=mix(c,c*vec3(1.35,1.32,1.2),smoothstep(.50,.70,n2)*.35);
    if(dk>.01){vec2 g=(w+vec2(uTime*.055,uTime*.03)+q*2.)*1.15,id=floor(g),r=h22(id+3.);float k=h21(id+9.);if(k>.86){vec2 f=fract(g)-.5-(r-.5)*.62;float a=k*91.;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float s=.045+.05*r.x,m=1.-smoothstep(s*.8,s,length(f*vec2(1.,k>.975?1.1:2.1)));vec3 b=k>.975?vec3(.62,.62,.58):k>.94?vec3(.16,.19,.05):vec3(.23,.145,.06);c=mix(c,b,m*dk);gF*=1.-.9*m*dk;gR=mix(gR,.6,m*dk);}}}
  else if(vWPos.y<-.32){c=mix(vec3(.040,.062,.040),vec3(.060,.075,.035),n);if(dk>.01||L<140.){vec2 g=w*.85,id=floor(g),r=h22(id+21.);float k=h21(id+5.)*smoothstep(.42,.6,texture2D(uNoise,w*.03+.4).b);if(k>.42){vec2 f=fract(g)-.5-(r-.5)*.4;float s=.17+.14*r.y,a=atan(f.y,f.x)+k*40.,m=(1.-smoothstep(s*.94,s,length(f)))*smoothstep(.10,.16,abs(fract(a*.15915)-.5));m*=1.-smoothstep(90.,140.,L);c=mix(c,vec3(.085,.17,.045)*(.75+.5*r.x)*(1.+.25*cos(a*9.)*dk),m);gF*=1.-.8*m;gR=mix(gR,.42,m);}}}
  else{ // kolam renang: lantai ubin tampak lewat pembiasan
    vec3 I=refract(-E,gN,.752);vec2 f=w+I.xz/max(-I.y,.3)*1.3;float px=length(fwidth(f))+1e-4,nr=1.-smoothstep(.02,.12,px);vec2 g=abs(fract(f/.25)-.5)*.25;float j=(1.-smoothstep(.004,.012+px,.125-max(g.x,g.y)))*nr;c=mix(vec3(.115,.40,.47),vec3(.09,.34,.43),h21(floor(f/.25))*nr*.7+.3*n);c=mix(c,vec3(.30,.55,.58),j*.7);
    float ca=1.-abs(texture2D(uNoise,f*.21+uTime*.021).r-texture2D(uNoise,f*.23-uTime*.018+.4).g)*5.;c*=.86+.75*pow(max(ca,0.),5.)*max(uSunDir.y,0.)*(1.-uNight);if(uNight>.02)gE=c*vec3(.45,1.1,1.2)*uNight*.9*nyala(vWPos);}
  if(uSem>.5)c=mix(c,vec3(.035,.075,.085),.6);diffuseColor.rgb=c;}`;

const TEPI_FP = /* glsl */`varying vec3 vJ;float gR,gH=0.,gM=0.;vec3 gL=vec3(0.);
vec3 tonjol(vec3 N,float h){vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),r=cross(b,N),s=cross(N,a);float d=dot(a,r);return normalize(abs(d)*N-sign(d)*(dFdx(h)*r+dFdy(h)*s)+1e-9);}
/** batu kali: sel tak beraturan dengan siar semen */
void batu(vec2 u,float px,inout vec3 c,out float h){vec2 g=u*vec2(2.35,2.9),id=floor(g),f=fract(g),b=id;float d1=9.,d2=9.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 o=vec2(float(i),float(j)),e=(o+.5+(h22(id+o+17.)-.5)*.78-f)*vec2(1.,1.12);float d=dot(e,e);if(d<d1){d2=d1;d1=d;b=id+o;}else if(d<d2)d2=d;}
  float e=smoothstep(.02,.20,sqrt(d2)-sqrt(d1)),k=h21(b+5.);h=e*(1.-.5*d1);vec3 s=mix(vec3(.20,.195,.185),mix(vec3(.30,.27,.225),vec3(.135,.14,.145),step(.6,fract(k*7.3))),k)*(.72+.5*texture2D(uNoise,u*.9+k).g);c=mix(vec3(.30,.29,.265)*(.7+.4*texture2D(uNoise,u*1.7).r),s,e);}
`;
const TEPI_FC = /* glsl */`{vec3 w=vWPos;vec2 u=vJ.xy;if(w.y<-.06&&gS(w.xz).x<-12.)discard;float j=mod(floor(vJ.z+.5),32.),sd=floor(floor(vJ.z+.5)/32.),px=length(fwidth(u))+1e-4,L=length(w-cameraPosition),n=texture2D(uNoise,u*.11+sd*.37).r,n2=texture2D(uNoise,vec2(u.x*.33,u.y*.05)+sd*.21).g,n3=texture2D(uNoise,u*.8+sd*.1).b,dk=1.-smoothstep(.02,.14,px);vec3 c=vec3(.27,.262,.245)*(.74+.36*n+.16*n3);gR=.9;
  if(j<.5){float t=mod(sd,5.);
    if(t<2.5){vec3 r=vec3(.225,.21,.185)*(.8+.4*n);float h=0.;if(px<.2){vec3 q;batu(u,px,q,h);r=mix(q,r,smoothstep(.07,.2,px));}c=r;gH=h*.055*(1.-smoothstep(.05,.2,px));}
    else if(t<3.5){float r=abs(fract(u.x)-.5)*2.;gH=smoothstep(.30,.52,r)*.11*(1.-smoothstep(.06,.3,px));c*=.72+.28*smoothstep(.18,.5,r);}
    else{vec2 f=abs(fract(u/vec2(3.2,1.3)+vec2(0.,.05))-.5)*vec2(3.2,1.3);c*=1.-.4*(1.-smoothstep(.0,.02+px,min(1.6-f.x,.65-f.y)));vec2 a=fract(u/vec2(1.6,.65)+.5)-.5;c*=1.-.5*(1.-smoothstep(.02,.03+px,length(a*vec2(1.6,.65))))*dk;}
    c*=1.-.30*smoothstep(.50,.72,n2);float y=w.y+1.+(n-.5)*.22;c=mix(c,c*vec3(.42,.46,.36),smoothstep(.62,.10,y));c=mix(c,vec3(.034,.062,.022)*(.7+.8*n3),smoothstep(.26,.07,y)*.72);gR=mix(.9,.34,smoothstep(.30,.02,y));}
  else if(j<1.5){float s=1.-smoothstep(.0,.012+px,abs(fract(u.x/2.4)-.5)*2.4);c=vec3(.36,.352,.33)*(.72+.34*n+.18*n3)*(1.-.45*s*dk);c*=1.-.28*smoothstep(.52,.74,n2);c=mix(c,c*vec3(.55,.62,.42),smoothstep(.60,.74,n)*.5);}
  else if(j<2.5){c*=1.-.34*smoothstep(.48,.72,n2);float y=w.y+1.+(n-.5)*.2;c=mix(c,vec3(.045,.06,.035),smoothstep(.32,.05,y)*.7);}
  else if(j<3.5){float k=mod(sd,6.);c=k<1.?vec3(.62,.62,.60):k<2.?vec3(.06,.20,.42):k<3.?vec3(.06,.30,.17):k<4.?vec3(.66,.44,.05):k<5.?vec3(.55,.56,.57):vec3(.07,.33,.38);float kr=smoothstep(.60,.74,n3*.6+n*.4);c=mix(c*(.75+.35*n3),vec3(.20,.10,.05),kr*.8);gR=mix(.42,.85,kr);gM=.25*(1.-kr);}
  else if(j<4.5){vec2 f=abs(fract(w.xz/vec2(4.,4.))-.5)*4.;c=vec3(.33,.325,.31)*(.70+.4*n+.2*n3)*(1.-.45*(1.-smoothstep(.0,.02+px,2.-max(f.x,f.y))));}
  else if(j<5.5){float t=fract(u.x),s=1.-smoothstep(.0,.008+px,min(t,1.-t));c=vec3(.40,.39,.37)*(.72+.3*n+.2*n3);if(sd>.5){float a=step(1.,mod(u.x,2.)),r=smoothstep(.44,.60,n3*.65+n*.35);vec3 p=mix(vec3(.62,.61,.57),vec3(.035),a);c=mix(p*(.80+.3*n3),c*.8,r*.75);}c*=1.-.55*s*dk;c*=mix(.62,1.,smoothstep(.0,.07,w.y));gR=.8;}
  else if(j<6.5){vec2 f=abs(fract(u/.25)-.5)*.25;float r=(1.-smoothstep(.004,.012+px,.125-max(f.x,f.y)))*(1.-smoothstep(.02,.12,px));c=mix(mix(vec3(.10,.42,.52),vec3(.05,.26,.44),h21(floor(u/.25))),vec3(.62,.70,.70),r*.8);gR=.22;}
  else{float k=mod(sd,5.);vec3 p=k<1.?vec3(.60,.19,.025):k<2.?vec3(.045,.17,.40):k<3.?vec3(.05,.27,.14):k<4.?vec3(.58,.40,.05):vec3(.05,.28,.34),t=vec3(.60,.59,.55);c=mix(t,p,step(.27,w.y)*step(w.y,.43));float kr=smoothstep(.56,.72,n3*.55+n*.45);c=mix(c*(.74+.36*n3),vec3(.27,.26,.24),kr*.7);c*=1.-.30*smoothstep(.5,.74,n2);c*=mix(.55,1.,smoothstep(.0,.16,w.y));gR=.72;}
  if(w.y>-.02)gH+=(n3-.5)*.012*dk;c*=1.-.32*uWet*smoothstep(-.9,-.2,w.y);gR=mix(gR,gR*.55,uWet);if(uSem>.5)c=mix(c,vec3(.52,.56,.60)*(.3+dot(c,vec3(.4))),.5);
  if(uNight>.02)gL=vec3(1.,.62,.32)*uNight*c*mix(.05,.30,smoothstep(-1.1,.05,w.y))*nyala(w);diffuseColor.rgb=c;}`;

export class Kali {
  constructor(city) {
    const GY = city.GY; this.city = city; this.wk = { value: new THREE.Vector4(0, 0, 0, 0) }; this.r = 900; this.rk = 230;
    this.mTanda = new THREE.ShaderMaterial({ uniforms: { ...U }, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp,
      vertexShader: 'varying vec2 vW;void main(){vec4 w=modelMatrix*vec4(position.x,0.,position.z,1.);vW=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: UNI + GY + 'varying vec2 vW;void main(){if(gS(vW).x<-12.)discard;gl_FragColor=vec4(0.);}' });
    this.mAir = std({ side: 0, roughness: .06 }, { key: 'kali', fp: GY + AIR_JALAN + RIAK + WARNA_AIR + 'uniform vec4 uWk;float gR,gF;vec3 gN,gE=vec3(0.);', vn: 'objectNormal=vec3(0.,1.,0.);', fc: AIR_FC, fr: 'roughnessFactor=gR;', fn: 'normal=normalize(mat3(viewMatrix)*gN);', fe: 'totalEmissiveRadiance+=gE;', ak: 'gl_FragColor.a=1.-gF;' }, { uWk: this.wk });
    this.mTepi = std({ side: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }, { key: 'tepian', vp: 'attribute vec3 aU;varying vec3 vJ;', vt: 'vJ=aU;', fp: GY + TEPI_FP, fc: TEPI_FC, fr: 'roughnessFactor=gR;metalnessFactor=gM;', fn: 'if(gH!=0.)normal=tonjol(normal,gH);', fe: 'totalEmissiveRadiance+=gL;', fa: 'reflectedLight.indirectDiffuse*=mix(.5,1.,smoothstep(-1.5,-.05,vWPos.y));' });
  }
  /** pasang bentuk dari worker ke grup petak */
  pasang(T, r, g) {
    T.kl = []; const jala = (geo, m, o, jr, bs, bayang) => { const q = new THREE.Mesh(geo, m); q.renderOrder = o; q.visible = false; q.receiveShadow = m !== this.mTanda; q.castShadow = !!bayang; g.add(q); T.kl.push({ m: q, x: T.x + bs[0], z: T.z + bs[1], r: bs[2], jr }); };
    T.ka = r.air ? [T.x + r.air.b[0], T.z + r.air.b[1], r.air.b[2]] : null; if (r.air) { const e = new THREE.BufferGeometry(), b = r.air.b; e.setAttribute('position', new THREE.BufferAttribute(r.air.p, 3)); e.setIndex(new THREE.BufferAttribute(r.air.i, 1)); e.boundingSphere = new THREE.Sphere(new THREE.Vector3(b[0], 0, b[1]), b[2]); jala(e, this.mTanda, -40, 1, b); jala(e, this.mAir, -36, 1, b); }
    const B = r.B; if (!B || !B.p.length) return; const P = new THREE.BufferAttribute(B.p, 3), n = new THREE.BufferAttribute(B.n, 4, true), u = new THREE.BufferAttribute(B.u, 3);
    for (const [L, o, jr] of [[B.t, -35, 1], [B.k, -8, 0]]) for (let c = 0; c < 16; c++) { const s = L.cs[c], e = L.cs[c + 1]; if (e <= s) continue; const q = new THREE.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', n); q.setAttribute('aU', u); q.setIndex(new THREE.BufferAttribute(L.i.subarray(s, e), 1)); const b = L.b.subarray(c * 3, c * 3 + 3); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(b[0], -.8, b[1]), b[2]); jala(q, this.mTepi, o, jr, b, 1); }
  }
  /** hanya bagian di sekitar kamera yang digambar; di luar itu air tetap bidang rata milik city.mA */
  /** riak di sekitar pemain yang bergerak di air */
  riak(dt, p) { const k = this.city.kali(p.x, p.z), w = this.wk.value, di = !!k && k.j > 0 && p.y < k.m + .6, v = Math.hypot(p.x - w.x, p.z - w.y) / Math.max(dt, .001); w.z += ((di ? Math.min(1, .12 + v * .16) : 0) - w.z) * Math.min(1, dt * 3); if (di) { w.x = p.x; w.y = p.z; } }
  lihat(T, cam) { if (!T.kl) return; const x = cam.x, z = cam.z, y = Math.max(0, cam.y), a = T.ka, dekat = a ? Math.hypot(a[0] - x, a[1] - z) - a[2] < this.r + y * 1.5 : true; for (const k of T.kl) k.m.visible = k.jr ? dekat : y < 160 && Math.hypot(k.x - x, k.z - z) - k.r < this.rk; }
}
/** dipasang pada bahan tanah yang harus berlubang di atas air */
export const LUBANG = { stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };
