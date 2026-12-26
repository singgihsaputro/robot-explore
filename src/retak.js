// Tanah pecah tiga dimensi: lubang retak berdinding (sinar pandang ditelusuri ke bawah permukaan) dan lempeng aspal yang terangkat.
// Pola retak digambar sekali ke satu gambar 3 x 2 petak: tiga bintang hantaman, lalu rekahan runcing dua ujung, rekahan sambung, dan rekahan runcing di pangkal.
// Isi tiap titik: kedalaman (0 sampai 1), urutan merambat, jarak ke bibir retak, nomor lempeng.
import * as THREE from 'three';
import { U, UNI, NOISE, std, depthOf } from './shared.js';
// alfa layar dikurangi di dalam retakan supaya aspal basah di sekitarnya tidak ikut memantul di sana
const CAMPUR = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };

const POLA = UNI + NOISE + /* glsl */`
varying vec2 vUv;
// sel acak: o = [jarak ke tepi sel, kekuatan tepi, seberapa menjauhi pusat], id sel, titik pusatnya
void sel(vec2 q,float N,float sd,out vec3 o,out vec2 id,out vec2 ct){
  vec2 n=floor(q),f=q-n,mg=vec2(0.),mr=vec2(9.);float md=99.;id=n;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),c=n+g;if(N>0.)c.x=mod(c.x,N);vec2 d=g+.12+.76*h22(c+sd)-f;float l=dot(d,d);if(l<md){md=l;mr=d;mg=g;id=c;}}
  ct=q+mr;float e=9.;vec2 ib=id,dr=vec2(1.,0.);
  for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j)),c=n+g;if(N>0.)c.x=mod(c.x,N);vec2 d=g+.12+.76*h22(c+sd)-f,k=d-mr;float l=dot(k,k);if(l>1e-5){k/=sqrt(l);float x=dot(.5*(mr+d),k);if(x<e){e=x;ib=c;dr=k;}}}
  o=vec3(e,fract(h21(id+sd*.7)+h21(ib+sd*.7)),abs(dr.x));}
vec4 bintang(vec2 p,float sd){
  p+=(texture2D(uNoise,p*.11+sd*.37).rg-.5)*.34*smoothstep(0.,.4,length(p))+(texture2D(uNoise,p*.47+sd*.13).ba-.5)*.06+(texture2D(uNoise,p*1.9+sd).rg-.5)*.014;
  float r=length(p),sisa=max(1.-r,0.),N=8.+floor(mod(sd,3.)),K=N/6.2831853,an=atan(p.y,p.x)/6.2831853;vec3 o;vec2 id,ct;
  sel(vec2(an*N,log(r+.05)*K),N,sd*17.,o,id,ct);float sk=(r+.05)/K,ds=o.x*sk,rd=smoothstep(.3,.7,o.z),rc=exp(ct.y/K)-.05;
  float ada=mix(step(r*1.5+o.y*.5,.98),step(r*.60+o.y*.42,.93),rd),w=mix(.010,.034,o.y)*mix(.55,1.,rd)*pow(sisa,.8)*ada;
  float d=(1.-smoothstep(w*.4,w+.004,ds+(texture2D(uNoise,p*2.3).g-.5)*.010))*step(.0008,w)*pow(sisa,.45);
  // lempeng di dekat pusat amblas dan miring
  float lp=max(0.,smoothstep(.62,.08,rc)*(.09+.20*h21(id+sd+3.))+dot((vec2(an*N,log(r+.05)*K)-ct)*sk,h22(id+sd+5.)-.5)*2.5*smoothstep(.74,.12,rc))*(1.-smoothstep(.72,.92,r));
  lp=mix(min(lp,.33),.17+.15*texture2D(uNoise,p*1.7+sd).r,1.-smoothstep(.045,.12,r));
  vec3 o2;vec2 i2,c2;float N2=21.,K2=N2/6.2831853;sel(vec2(an*N2,log(r+.05)*K2),N2,sd*29.,o2,i2,c2);
  float hl=(1.-smoothstep(.0010,.0050,o2.x*(r+.05)/K2))*step(r*.85+o2.y*.7,.92)*.10;
  return vec4(max(d,min(lp+hl,.36)),clamp(r*.92+.08*h21(id),0.,1.),clamp((ds-w)/.045,0.,1.),h21(id+sd+11.));}
// rekahan memanjang di sumbu y; jn 0 runcing dua ujung, 1 terbuka dua ujung, 2 runcing di pangkal
vec4 rekah(vec2 p,float jn,float sd){
  float y=p.y,en=1.-smoothstep(.62,1.,abs(y)),tp=max(0.,jn<.5?1.-y*y:jn<1.5?1.:smoothstep(-1.,.1,y));
  float q=p.x-((texture2D(uNoise,vec2(y*.13+sd,.37)).r-.5)*1.05+(texture2D(uNoise,vec2(y*.61+sd,.71)).g-.5)*.24+(texture2D(uNoise,vec2(y*2.3+sd,.13)).b-.5)*.05)*en;
  float W=.080*(1.+(texture2D(uNoise,vec2(y*.37,sd)).b-.5)*.9*en)*tp,kas=((texture2D(uNoise,p*.9+sd).g-.5)*.045+(texture2D(uNoise,p*2.6).r-.5)*.012)*min(1.,W*18.),ds=abs(q)*.9;
  float d=(1.-smoothstep(W*.62,W+.012,ds+kas))*step(.003,W)*(.5+.5*tp);
  vec3 o;vec2 id,ct;vec2 k=vec2(q,y)*3.3+(texture2D(uNoise,p*.5+sd).rg-.5)*.7;sel(k,0.,sd*13.,o,id,ct);float cq=ct.x/3.3,dk=en*tp;
  float w1=mix(.004,.017,o.y)*dk*(1.-smoothstep(.12,.52,abs(q)))*step(o.y*.5+abs(q)*1.5,.92);
  float d1=(1.-smoothstep(w1*.4,w1+.004,o.x/3.3))*.5*step(.001,w1);
  float lp=max(0.,(1.-smoothstep(.05,.44,abs(cq)))*(cq>0.?.17:.07)*(.5+.9*h21(id+3.))+dot((k-ct)/3.3,h22(id+5.)-.5)*1.1*(1.-smoothstep(.1,.5,abs(cq))))*dk;
  return vec4(max(max(d,d1),min(lp,.30)),clamp((y*.5+.5)*.92+.08*h21(id),0.,1.),clamp((ds-W)/.06,0.,1.),h21(id+sd+11.));}
void main(){vec2 g=vUv*vec2(3.,2.),i=floor(g),p=(fract(g)-.5)/.485;float t=i.x+i.y*3.;gl_FragColor=t<2.5?bintang(p,t+1.7):rekah(p,t-3.,t*1.31);}`;

/** gambar pola retak sekali di kartu grafis */
export function polaRetak(env, n = 512) {
  const t = new THREE.WebGLRenderTarget(n * 3, n * 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 });
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: POLA, depthTest: false, depthWrite: false }), a = env.r.getRenderTarget(); env.pass(m, t); env.r.setRenderTarget(a); m.dispose(); return t.texture;
}

/** Jejak di tanah. Jenis: 0 retak hantaman, 1 telapak cakar, 2 telapak kaki, 3 ban, 4 rekahan runcing, 5 rekahan sambung, 6 rekahan runcing di pangkal.
 *  c0 [x, y, z, ukuran], c1 [putaran, jenis, acak, lahir], c2 [warna bara, kuatnya], c3 [dalam meter, lama merambat] */
export const jejakBahan = (peta, kini) => std({ ...CAMPUR, roughness: 1 }, {
  key: 'jejak',
  vp: 'attribute vec4 c0,c1,c2;attribute vec2 c3;uniform vec2 uKini;varying vec2 vU,vR;varying vec4 vC,vD,vG;',
  vn: 'objectNormal=vec3(0.,1.,0.);',
  vt: `{float um=uTime-c1.w,ty=c1.y;vec2 q=position.xz*vec2(ty>3.5?.66:1.,1.);vU=q;vR=vec2(cos(c1.x),sin(c1.x));vC=vec4(ty,c1.z,max(c0.w,.01),um);float x=clamp(um/max(c3.y,.01),0.,1.);vD=vec4(c3.x,1.-(1.-x)*(1.-x),1.-smoothstep(.90,1.,mod(uKini.x-float(gl_InstanceID)-1.+uKini.y,uKini.y)/uKini.y),0.);vG=vec4(c2.rgb,c2.a*exp(-max(um,0.)*.55));
    transformed=um<0.?vec3(0.,-90.,0.):vec3(q.x*vR.x+q.y*vR.y,0.,-q.x*vR.y+q.y*vR.x)*c0.w+c0.xyz+vec3(0.,.02,0.);}`,
  fp: `uniform sampler2D uRetak;varying vec2 vU,vR;varying vec4 vC,vD,vG;vec2 kI,kX,kY;float kS,kA,kT,kW;vec3 kN;
    vec4 rk(vec2 p){return textureGrad(uRetak,(kI+.5+clamp(p,-1.03,1.03)*.485)/vec2(3.,2.),kX,kY);}
    float dl(vec2 p){vec4 h=rk(p);return h.r*smoothstep(h.g,h.g+.14,vD.y*1.14);}
    vec2 lokal(vec2 w){return vec2(w.x*vR.x-w.y*vR.y,w.x*vR.y+w.y*vR.x);}
    float cap(vec2 p){if(vC.x<1.5){float a=1.-smoothstep(.34,.42,length((p-vec2(0.,.25))*vec2(1.,1.15)));for(int i=0;i<4;i++){float x=float(i)*.27-.405;a=max(a,1.-smoothstep(.1,.16,length((p-vec2(x,-.35+abs(x)*.35))*vec2(1.,.72))));}return a;}return smoothstep(.0,.05,.42-abs(p.x))*smoothstep(.0,.05,.95-abs(p.y));}`,
  fc: `{float a=0.;vec3 c=vec3(.05,.045,.04);kS=1.;kA=1.;kT=0.;kW=0.;kN=vec3(0.,1.,0.);float n=texture2D(uNoise,vU*.23+vC.y).r;vec2 ls=lokal(uSunDir.xz)/max(uSunDir.y,.09);
    if(vC.x<.5||vC.x>3.5){
      float ty=vC.x<.5?floor(fract(vC.y*7.13)*2.999):vC.x-1.,D=vD.x,sz=vC.z;kI=vec2(mod(ty,3.),floor(ty/3.));kX=dFdx(vU)*vec2(.16167,.2425);kY=dFdy(vU)*vec2(.16167,.2425);
      vec4 h=rk(vU);float buka=smoothstep(h.g,h.g+.14,vD.y*1.14),d0=h.r*buka;
      if(d0>.004){
        vec3 V=normalize(vWPos-cameraPosition);vec2 lv=lokal(V.xz)/max(-V.y,.09)*D/sz;lv*=min(1.,.7/max(length(lv),1e-4));
        float t=0.,st=1./18.,d=d0;for(int i=0;i<18;i++){if(t>=d)break;t+=st;d=dl(vU+lv*t);}
        float a0=max(t-st,0.),b0=t;for(int i=0;i<5;i++){float m=(a0+b0)*.5;if(m<dl(vU+lv*m))a0=m;else b0=m;}t=b0;vec2 p=vU+lv*t;
        float e=max(.0055,length(kX)*2.5),k=D/(2.*e*sz);vec2 g=vec2(dl(p+vec2(e,0.))-dl(p-vec2(e,0.)),dl(p+vec2(0.,e))-dl(p-vec2(0.,e)))*k;float sl=length(g);vec3 nl=normalize(vec3(g.x,1.,g.y));
        // hujan mengisi dasar retakan
        float mu=mix(1.05,.52,smoothstep(.25,.9,uWet));if(t>mu){t=mu;p=vU+lv*mu;kW=1.;nl=vec3(0.,1.,0.);}
        kN=vec3(nl.x*vR.x+nl.z*vR.y,nl.y,-nl.x*vR.y+nl.z*vR.x);kT=t;
        if(uSunDir.y>.02&&t>.012){vec2 q=ls*D/sz;float o=0.;for(int i=1;i<=7;i++){float u=t*(1.-float(i)/7.5);o=max(o,u-dl(p+q*(t-u)));}kS=1.-smoothstep(.0,.045,o);}
        kA=mix(1.,exp(-t*2.5),smoothstep(.04,.28,t));
        // aspal, kerikil, lalu tanah merah
        float b1=texture2D(uNoise,p*sz*.83+vec2(t*D*1.9,vC.y)).b,b2=texture2D(uNoise,p*sz*.21+t*D*.7).r,z=t*D+(b2-.5)*.16;
        c=mix(vec3(.12,.117,.112)*(.62+.8*b1),vec3(.36,.32,.27)*(.35+1.1*b1),smoothstep(.09,.15,z));c=mix(c,mix(vec3(.205,.128,.082),vec3(.15,.105,.078),smoothstep(.35,.65,texture2D(uNoise,vec2(z*.55,b2*.2)).g))*(.45+.6*b2+.5*b1),smoothstep(.34,.52,z));c=mix(c,vec3(.02,.034,.034),kW);
        float ta=max(max(smoothstep(.60,1.25,sl),smoothstep(.36,.45,t)),kW);
        // permukaan lempeng tetap memakai warna tanah di bawahnya; yang berubah hanya terang gelapnya
        float A0=.115*(dot(uHor,vec3(1.))+dot(uZen,vec3(1.)))+.012,B0=dot(uSunCol,vec3(.3,.59,.11))*uSunVis*.24*step(0.,uSunDir.y),q=(A0*kA+B0*max(dot(kN,uSunDir),0.)*kS)/(A0+B0*max(uSunDir.y,0.));
        float as=clamp(1.-q,0.,.9);vec3 cs=vec3(0.);if(q>1.){as=min((q-1.)*.5,.34);cs=vec3(.60,.58,.54);}
        a=mix(as,1.,ta);c=(cs*as*(1.-ta)+c*ta)/max(a,.001);a*=smoothstep(.004,.016,d0);
      }
      // bibir retak yang gompal dan debu halus di sekitarnya
      float gp=(1.-h.b)*(1.-h.b)*buka*step(.004,h.r+.004)*(1.-smoothstep(.75,1.,length(vU))),g2=gp*(.14+.30*smoothstep(.42,.70,texture2D(uNoise,vU*vC.z*.31).g));if(d0<=.004){a=g2;c=vec3(.31,.29,.26);}
      if(vC.x<.5&&kT<.05){float db=(1.-smoothstep(.15,.95,length(vU)+(n-.5)*.6))*.20*vD.y;c=mix(c,vec3(.33,.29,.24),db/max(a+db,.001)*(1.-a));a=max(a,db);}
    }else if(vC.x>2.5){a=(1.-smoothstep(.10,.17,abs(vU.x)))*(1.-smoothstep(.75,1.,abs(vU.y)))*.5*(.55+.75*n);c=vec3(.02);}
    else{// telapak yang terbenam: sisi dekat matahari teduh, sisi seberangnya terang
      vec2 s=normalize(ls+1e-4)*min(length(ls),1.6)*.035;float m=cap(vU),i=m*(1.-cap(vU+s)),t=m*(1.-cap(vU-s)),lu=cap(vU*.90)*(1.-m);a=m*.40*(.65+.6*n)+i*.34*uSunVis+lu*.10;c=mix(c,vec3(.36,.33,.29),clamp((t*.75+lu*.6)/max(a,.01),0.,.8));}
    diffuseColor=vec4(c,a*vD.z);}`,
  fr: 'roughnessFactor=mix(1.,.06,kW);', fn: 'normal=normalize((viewMatrix*vec4(kN,0.)).xyz);',
  fe: 'totalEmissiveRadiance+=vG.rgb*vG.a*smoothstep(.10,.62,kT)*(1.4+.9*texture2D(uNoise,vU*1.9+uTime*.13).g)*2.4;',
  fa: 'reflectedLight.directDiffuse*=kS;reflectedLight.directSpecular*=kS;reflectedLight.indirectDiffuse*=kA;reflectedLight.indirectSpecular*=mix(kA,.8,kW);',
}, { uRetak: { value: peta }, uKini: { value: kini } });

/** bentuk dasar lempeng: segi tujuh tebal; sudutnya digeser acak di vertex shader */
export function bentukLempeng() {
  const g = new THREE.BufferGeometry(), p = [], ix = [], N = 7; for (const y of [0, 1]) { p.push(0, 0, y); for (let i = 0; i < N; i++) p.push(i, 1, y); }
  for (let i = 0; i < N; i++) { const a = 1 + i, b = 1 + (i + 1) % N, c = a + N + 1, d = b + N + 1; ix.push(0, b, a, N + 1, c, d, a, b, c, b, d, c); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g;
}
// l0 [x, y, z, lahir], l1 [arah keluar, miring, ukuran, tebal], l2 [acak, bahan tanah]; engselnya di sisi luar, sisi dalam terangkat
const LV = `attribute vec4 l0,l1;attribute vec2 l2;uniform vec2 uKiniL;varying vec3 vL;varying vec2 vB;
vec3 lempeng(vec3 a){float t=uTime-l0.w;vL=vec3(0.);vB=vec2(l2.y,l1.w);if(l0.w<=0.||t<0.)return vec3(0.,-90.,0.);
  float h=fract(sin(a.x*12.9898+l2.x*78.233)*43758.5453),g=fract(h*57.31),an=a.x*.8975979+(h-.5)*.55,R=a.y*(.70+.46*g)*(1.-.16*a.z*h),cy=cos(l1.x),sy=sin(l1.x);
  vec3 p=vec3(cos(an)*R*.62,0.,sin(an)*R*.46-.46)*l1.z;vL=vec3(l0.x+p.x*cy+p.z*sy,a.z,l0.z-p.x*sy+p.z*cy);p.y-=a.z*l1.w*(.7+.6*h);
  float k=l1.y*(1.-exp(-t*10.)*cos(t*16.)),c=cos(k),s=sin(k);p=vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);p.y+=max(0.,t*3.-t*t*11.)*min(l1.z,3.)*.3-smoothstep(.90,1.,mod(uKiniL.x-float(gl_InstanceID)-1.+uKiniL.y,uKiniL.y)/uKiniL.y)*l1.z;
  return vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy)+l0.xyz;}`;
export const lempengBahan = (kini) => {
  const u = { uKiniL: { value: kini } }, vt = 'transformed=lempeng(position);';
  return [std({ roughness: .95, flatShading: true }, { key: 'lempeng', vp: LV, vt, fp: 'varying vec3 vL;varying vec2 vB;',
    fc: `{vec2 w=vL.xz;float n=texture2D(uNoise,w*.021).r,n2=texture2D(uNoise,w*.17).g,n3=texture2D(uNoise,w*.9).b,bt=texture2D(uNoise,w*3.7).r,z=vL.y*vB.y;vec3 c;
      if(vL.y<.001){if(vB.x<.5){vec2 f=fract(w/.6);float j=1.-smoothstep(.0,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));c=mix(vec3(.222,.218,.205),vec3(.186,.183,.175),step(.5,fract(floor(w.x/2.4)*.5+floor(w.y/2.4)*.5)))*(.74+.36*n+.2*n2)*(1.-.34*j);}
        else if(vB.x<1.5){c=vec3(.074,.074,.077)*(.66+.5*n+.3*n2+.18*(n3-.5))*(1.+(bt-.5)*.85);c=mix(c,c*vec3(.77,.81,.88),.5)+vec3(.032,.028,.022)*smoothstep(.56,.72,bt);}
        else if(vB.x<2.5)c=mix(vec3(.095,.128,.045),vec3(.21,.215,.095),n)*(.55+.55*n2+.5*(n3-.3));else c=vec3(.255,.246,.229)*(.8+.3*n2);}
      else{vec2 q=vec2(w.x+w.y,z*1.7);float b1=texture2D(uNoise,q*.83).b,b2=texture2D(uNoise,q*.23).r;c=mix(vec3(.13,.127,.12)*(.6+.8*b1),vec3(.36,.32,.27)*(.35+1.1*b1),smoothstep(.09,.15,z+(b2-.5)*.08));c=mix(c,vec3(.205,.128,.082)*(.45+.6*b2+.5*b1),max(smoothstep(.30,.44,z),step(.999,vL.y)*.7));if(vB.x>1.5&&vB.x<2.5)c=vec3(.19,.12,.075)*(.5+.6*b2+.4*b1);}
      diffuseColor.rgb=c*(1.-.35*uWet);}`, fr: 'roughnessFactor=mix(.95,.4,uWet);' }, u), depthOf({ key: 'lempeng', vp: LV, vt }, u)];
};
