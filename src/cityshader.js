// GLSL kota: gerak panel (lepas, ambruk, tumbang) + fasad prosedural semua jenis bangunan.
import { std, depthOf, GALAKSI } from './shared.js';
import { PETAK } from './worker.js';
import { RINGAN } from './mutu.js';
// Tingkat Ringan tidak melubangi pecahan di shader piksel. Gantinya di sini: pecahan besar diciutkan, dan yang berada di dalam kawah disingkirkan
const PECAH = RINGAN ? 'mix(P-aCtr,pcg(P-aCtr),smoothstep(0.,.35,tr))' : '(P-aCtr)', KAWAH_U = RINGAN ? 'uniform vec4 uKawah;' : '', kawah = (c) => RINGAN ? `if(uKawah.w>.5&&length(${c}+modelMatrix[3].xz-uKawah.xy)<uKawah.z*1.3)P=vec3(0.,-80.,0.);` : '';

export const MOVE = /* glsl */`
vec3 rax(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void ball(inout vec3 P,inout vec3 N,vec3 c,vec3 c0,vec3 v,float t,float yg,vec3 r){
  const float g=15.;float t1=(v.y+sqrt(max(v.y*v.y+2.*g*max(c0.y-yg,0.),0.)))/g;float ta=min(t,t1);vec3 q=c0+v*ta;q.y-=.5*g*ta*ta;
  if(t>t1){float b=min(t-t1,1.);float vy=min(g*t1-v.y,24.)*.2;q.xz+=v.xz*.32*b*(1.-b*.5);q.y=max(yg,yg+vy*b-.5*g*b*b);}
  vec3 ax=normalize(r-.5+vec3(.001,.002,.003));float a=(1.2+r.y*4.5)*min(t,t1+.35)*(r.z>.5?1.:-1.);P=rax(P-c,ax,a);N=rax(N,ax,a);float rb=smoothstep(t1-.1,t1+.45,t)*.74*smoothstep(1.2,3.5,length(P));P.y*=1.-rb;N=normalize(vec3(N.x,N.y/(1.-rb),N.z));P+=q;}
`;
/** gerak panel. atr: deklarasi atribut, amb: pengisi gCt (pusat panel) dan gRl (lepasnya); rinci.js memakainya dengan atribut per salinan */
export const gerak = (atr, amb) => /* glsl */`
${atr}uniform highp sampler2D uBT;uniform float uSem,uLw;
#ifndef ASAL
#define ASAL modelMatrix[3].xz
#endif
vec3 gCt;vec4 gRl;void ambil(){${amb}}
#define aCtr gCt
#define aRel gRl
varying vec2 vU;flat varying vec4 vS;varying vec3 vL;varying float vBk;varying float vDm;uniform vec4 uGoy;${KAWAH_U}
${MOVE}
// panel raksasa tidak rebah utuh: ukurannya dibatasi supaya puing tidak mencuat puluhan meter
vec3 pcg(vec3 q){return q*min(1.,6.5/max(length(q),.01));}
void movePanel(inout vec3 P,inout vec3 N){
  ambil();vec3 r=h33(aCtr*1.37+aSty.w);vec4 A=vec4(0.),B=vec4(0.);
  if(aBld>=0.){int k=int(aBld+.5)*2;A=texelFetch(uBT,ivec2(k%256,k/256),0);B=texelFetch(uBT,ivec2((k+1)%256,(k+1)/256),0);
    // faktor tinggi gedung di dunia seberang dititipkan di ribuan nilai alas
    float z=floor((B.w+100.)*.001);B.w-=z*1000.;if(uSem>.5&&z>.5){z*=.01;P.y*=z;gCt.y*=z;B.zw*=z;vL.y*=z;vS.z*=z;if(abs(N.y)<.5)vU.y*=z;}}
  #ifdef FARM
  if(A.w>.5){P=vec3(0.,-50.,0.);return;}
  #endif
  float tr=aRel.x>0.?uTime-aRel.x:-1.;vBk=0.;vDm=max(-aRel.x,0.);
  bool col=A.x>0.&&uTime>A.x;
  if(tr>0.&&!(col&&aRel.x>A.x)){vBk=1.;P=aCtr+${PECAH}*mix(1.,.5+.4*r.y,smoothstep(0.,.5,tr));ball(P,N,aCtr,aCtr,aRel.yzw*(.55+.9*r.z)+(r-.5)*3.,tr,.1+r.y*.9,r);}
  else if(col){float t=uTime-A.x,h=max(aCtr.y-B.w,0.);vec2 o=aCtr.xz-B.xy;float pile=min(B.z*.055,8.);vec2 D=vec2(cos(A.y),sin(A.y));
    float kc=.45+.42*r.y;
    if(A.z<1.5&&B.z>18.){ // runtuh bertahap: retak di satu lantai, blok atas menimpa lantai di bawahnya satu per satu
      float hf=B.z*(.5+.28*fract(A.y*3.7)),g2=5.4,tf=max(t-.9,0.),Tn=sqrt(2.*hf/g2),fall=.5*g2*tf*tf;vec2 od=normalize(o+(r.xz-.5)*7.+.01);vDm=max(vDm,smoothstep(12.,0.,abs(h-hf))*min(t*1.6,1.));
      P.xz+=sin(uTime*vec2(47.,41.)+h*.3)*.05*min(t*3.,1.)*step(tf,.01);
      if(h>hf){float tl=.17*pow(min(tf/Tn,1.),1.5),c=cos(tl),n=sin(tl);vec2 Q=vec2(-D.y,D.x);
        if(tf<Tn){vec2 w=P.xz-B.xy;float sp=dot(w,D),q=dot(w,Q),hp=P.y-B.w-hf;P.xz=B.xy+D*(sp*c+hp*n)+Q*q;P.y=B.w+hf-fall+hp*c-sp*n;P.y-=t*t*.12*step(tf,.01);}
        else{float hp=h-hf,s2=dot(o,D);vec3 c0=vec3(B.xy+D*(s2*c+hp*n)+Q*dot(o,Q),0.).xzy;c0.y=max(hp*c-s2*n,.3)+B.w;vec3 v=vec3(od.x,0.,od.y)*(2.+r.x*r.x*15.);v.y=-g2*Tn*.55+r.z*3.;float yg=.2+r.y*pile*exp(-r.x*r.x*3.);P=aCtr+pcg((P-aCtr)*kc);ball(P,N,aCtr,c0,v,tf-Tn,yg,r);vBk=1.;}
      }else{float th=sqrt(2.*(hf-h)/g2)+r.x*.22;if(tf>th){vec3 v=vec3(od.x,0.,od.y)*(2.5+r.x*r.x*(9.+B.z*.07));v.y=-1.5+r.z*7.;float yg=.15+r.y*pile;P=aCtr+mix(P-aCtr,pcg((P-aCtr)*kc),min((tf-th)*3.,1.));ball(P,N,aCtr,aCtr,v,tf-th,yg*exp(-r.x*r.x*3.),r);vBk=1.;}else vDm=max(vDm,smoothstep(1.,0.,th-tf)*.9);}
    }else if(A.z<1.5){t=max(0.,t-.3*r.x);float th=sqrt(2.*h/9.);vec2 od=normalize(o+(r.xz-.5)*5.+.01);
      if(t<th){float dr=4.5*t*t,k=min(dr/max(B.z,1.),1.);P.xz+=D*k*h*.22+od*k*h*.12*r.x;P.y-=dr;vDm=min(t*2.,1.);}
      else{vec3 v=vec3(od.x,0.,od.y)*(1.5+r.x*r.x*9.);v.y=1.+r.z*5.;float yg=.12+r.y*min(pile+.5,3.);P=aCtr+pcg((P-aCtr)*kc);ball(P,N,aCtr,vec3(aCtr.x+D.x*h*.2,yg,aCtr.z+D.y*h*.2),v,t-th,yg*mix(1.,.3,r.x*r.x),r);vBk=1.;}
    }else{float T=2.8+B.z*.02,s=dot(o,D);float hit=min(atan(max(h,.01),s),1.5708);float th=T*pow(hit/1.5708,1./2.4);vec2 Q=vec2(-D.y,D.x);
      if(h<B.z*.05){vec3 v=vec3((r.x-.5)*14.,2.+r.y*7.,(r.z-.5)*14.);P=aCtr+pcg((P-aCtr)*kc);ball(P,N,aCtr,aCtr,v,t,.1+r.y*2.,r);vBk=1.;}
      else if(t<th){float a=1.5708*pow(t/T,2.4),c=cos(a),n=sin(a);vec2 w=P.xz-B.xy;float sp=dot(w,D),q=dot(w,Q),hp=P.y-B.w;P.xz=B.xy+D*(sp*c+hp*n)+Q*q;P.y=B.w+hp*c-sp*n;float ns=dot(N.xz,D),nq=dot(N.xz,Q),ny=N.y;N.xz=D*(ns*c+ny*n)+Q*nq;N.y=ny*c-ns*n;}
      else{vec2 l=B.xy+D*(s*cos(hit)+h*sin(hit))+Q*dot(o,Q);vec3 v=vec3(D.x,0.,D.y)*(1.+r.x*12.)+vec3(Q.x,0.,Q.y)*(r.z-.5)*14.;v.y=1.5+r.y*8.;float yg=.15+r.y*r.y*2.6;P=aCtr+pcg((P-aCtr)*kc);ball(P,N,aCtr,vec3(l.x,yg,l.y),v,t-th,yg*.7,r);vBk=1.;}
    }
    // puing di dekat kamera diratakan supaya pandangan tidak tertutup balok
    if(vBk>.5){float k=max(smoothstep(5.,17.,length(P.xz+ASAL-cameraPosition.xz)),smoothstep(6.,11.,P.y-B.w));P.y=mix(min(P.y,B.w+.12+.25*r.z),P.y,k);}}
  if(uGoy.x+uGoy.y>.001&&vBk<.5&&B.z>1.&&!col){ // gempa: makin tinggi gedung, makin lambat dan makin lebar ayunannya
    float H=B.z,q=clamp(P.y/H,0.,1.),w=6.2832/clamp(H*.024,.35,6.5),ph=fract(floor(aBld+.5)*.618)*1.4;vec2 D=vec2(cos(uGoy.w),sin(uGoy.w));float am=uGoy.x*pow(H/200.,.9)*pow(q,1.35);
    P.xz+=D*am*sin(uTime*w+ph)+vec2(-D.y,D.x)*am*.4*sin(uTime*w*.93+ph*2.)+D*uGoy.y*.07*min(H/14.,1.)*q*sin(uTime*13.+ph*4.);}
  ${kawah('gCt.xz')}
}`;
const PV = gerak('attribute vec3 aCtr;attribute vec4 aSty;attribute float aBld;attribute vec4 aRel;', 'gCt=aCtr;gRl=uLw>.5?vec4(0.):aRel;');
const n1 = (v) => (v % 1 ? '' + v : v + '.'), PTK = `vec3 petak(float s){return ${PETAK.map((e, i) => (i < 7 ? `s<${i}.5?` : '') + `vec3(${e.map(n1)})`).join(':')};}`;
const HV = /* glsl */`
attribute vec4 iA,iB,aV;attribute vec2 iT;uniform float uLw;vec2 gT;void ambil(){gT=uLw>.5?vec2(0.):iT;}
#define iT gT
varying vec2 vU;flat varying vec4 vS;varying vec3 vL;varying float vBk;varying float vDm;uniform vec4 uGoy;${KAWAH_U}
${MOVE}${PTK}
void house(out vec3 P,out vec3 N){ambil();
  float w=iA.z,d=iA.w,h=iB.y,sd=iB.w,st=iB.z,rk=fract(sd*17.31),f=aV.w;
  float rh=(st==3.&&rk<.87||st==4.&&rk<.42||st==6.&&rk<.8||st==7.)?min(w,d)*mix(.2,.33,fract(sd*7.7)):0.;float ov=rh>0.?.55:0.,k=mix(.35,1.,step(.4,fract(sd*3.3)));
  vec3 c;float kind=st,hp=h*.5;bool L=w>d;
  if(f<3.5){P=vec3(aV.x*w,aV.y*h,aV.z*d);N=f<.5?vec3(1,0,0):f<1.5?vec3(-1,0,0):f<2.5?vec3(0,0,1):vec3(0,0,-1);c=vec3(N.x*w*.5,h*.5,N.z*d*.5);float lw=f<1.5?d:w;vU=vec2((f<1.5?-P.z*N.x:P.x*N.z)+lw*.5,P.y);
    // pola dipaskan ke dinding seperti walls() di worker.js, dan tiap sisi memakai petak yang berbeda
    if(st<7.5){vec3 b=petak(st);float nt=b.z+max(b.z>0.?0.:1.,floor((h-b.z)/b.y+.5))*b.y;vU=vec2((vU.x/lw*max(1.,floor(lw/b.x+.5))+f*32.)*b.x,vU.y*nt/h);hp=nt*.5;}}
  else{float sx=f<4.5?1.:f<5.5?-1.:0.,sz=f>5.5?(f<6.5?1.:-1.):0.;float hw=(w+2.*ov)*.5,hd=(d+2.*ov)*.5;vec3 e=vec3(aV.x*2.*hw,h-rh*.06,aV.z*2.*hd);
    vec3 g=L?vec3(aV.x*2.*(hw-hd*k),h+rh,0.):vec3(0.,h+rh,aV.z*2.*(hd-hw*k));P=aV.y>1.5?g:e;
    float run=L?(sx!=0.?hd*k:hd):(sz!=0.?hw*k:hw);N=normalize(vec3(sx*rh,max(run,.1),sz*rh));c=vec3(sx*hw*.6,h+rh*.4,sz*hd*.6);
    float sl=length(vec2(run,rh))/max(run,.1);vU=vec2(sx!=0.?P.z:P.x,(sx!=0.?hw-abs(P.x):hd-abs(P.z))*sl);kind=rh>0.?(rk<(st==3.?.6:.25)||st>5.5?22.:23.):17.;}
  vL=P;vS=vec4(kind,sd*255.,hp,fract(sd*91.7)*255.);vBk=0.;vDm=max(-iT.x,0.);
  if(iT.x>0.&&uTime>iT.x){float t=uTime-iT.x;vec3 r=h33(vec3(iA.xy,f*7.)+sd*50.);float ca=cos(iB.x),sa=sin(iB.x);vec2 D=vec2(cos(iT.y),sin(iT.y));D=vec2(D.x*ca+D.y*sa,-D.x*sa+D.y*ca);
    vec3 v=N*(1.5+r.x*4.)+vec3(D.x,0.,D.y)*(2.+r.y*7.);v.y=f<3.5?r.y*3.:2.+r.z*6.;ball(P,N,c,c,v,t,.12+r.z*.5,r);vBk=1.;}
  else if(uGoy.y>.001)P.xz+=vec2(sin(uTime*15.+sd*40.),cos(uTime*13.+sd*70.))*uGoy.y*.075*P.y/max(h,1.);
  float ca=cos(iB.x),sa=sin(iB.x);P.xz=vec2(P.x*ca-P.z*sa,P.x*sa+P.z*ca)+iA.xy;N.xz=vec2(N.x*ca-N.z*sa,N.x*sa+N.z*ca);
  ${kawah('iA.xy')}
}`;

/** alat bantu gambar dinding, dipakai juga oleh rinci.js */
export const FPU = /* glsl */`
varying vec2 vU;flat varying vec4 vS;varying vec3 vL;varying float vBk;varying float vDm;
float gW;vec3 gI;uniform vec4 uRin;uniform sampler2D uPapan;
// hash bilangan bulat, sama persis dengan hb() di shared.js: bingkai 3D harus jatuh di jendela yang sama
float hb(vec2 p,float s){uint n=uint(int(p.x)+65536)*374761393u+uint(int(p.y)+256)*668265263u+uint(int(s))*1274126177u;n=(n^(n>>13u))*1274126177u;n^=n>>16u;return float(n&65535u)/65536.;}
// 1 di tempat bagian 3D-nya sudah berdiri, jadi gambarnya di dinding disembunyikan
float rinci(float f){return uRin.w<1.?0.:1.-smoothstep(uRin.w*f*.78,uRin.w*f,distance(vWPos,uRin.xyz));}
vec3 fC,fE;float fR,fM,gP;vec2 fN;
float ln(float f,float w,float a){f=min(f,1.-f);return 1.-smoothstep(w,w+a,f);}
vec3 lampu(float h){return h<.55?vec3(1.,.72,.42):h<.85?vec3(1.,.9,.72):vec3(.72,.86,1.);}
vec3 cat(float s){float k=floor(s*9.);return k<1.?vec3(.78,.75,.68):k<2.?vec3(.7,.62,.5):k<3.?vec3(.62,.68,.62):k<4.?vec3(.8,.78,.76):k<5.?vec3(.72,.55,.42):k<6.?vec3(.55,.62,.68):k<7.?vec3(.74,.7,.52):k<8.?vec3(.66,.5,.48):vec3(.6,.59,.57);}
// arah pandang di bidang dinding: x sepanjang dinding, y ke atas, z masuk ke dalam
vec3 arah(){vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vU),s1=dFdy(vU);float dt=s0.x*s1.y-s0.y*s1.x;float g=dt<0.?-1.:1.;vec3 T=normalize((q0*s1.y-q1*s0.y)*g+1e-9),B=normalize((q1*s0.x-q0*s1.x)*g+1e-9),N=normalize(cross(q0,q1)),I=normalize(-vViewPosition);return vec3(dot(I,T),dot(I,B),max(abs(dot(I,N)),.12));}
uniform vec3 uKsK[7];
// ruang sungguhan di balik kaca (interior mapping): p posisi di sel, s ukuran ruang, d kedalaman, jn 0 kantor 1 hunian 2 toko
vec3 kamar(vec2 p,vec2 s,float d,vec3 r,float h,float jn,float on){
  p=clamp(p,vec2(0.),s);vec3 ir=1./max(abs(r),vec3(1e-3));float tx=(r.x>0.?s.x-p.x:p.x)*ir.x,ty=(r.y>0.?s.y-p.y:p.y)*ir.y,tz=d*ir.z,t=min(tx,min(ty,tz));vec3 q=vec3(p,0.)+r*t;float h2=fract(h*7.31),h3=fract(h*23.7);
  vec3 wl=jn<.5?mix(vec3(.78,.77,.73),vec3(.62,.66,.70),h2):jn<1.5?mix(vec3(.82,.74,.60),vec3(.60,.70,.62),h2):vec3(.84,.82,.78);vec3 c;
  if(t==ty){if(r.y>0.){vec2 g=fract(q.xz/vec2(1.5,1.9))-.5;float lm=jn<1.5&&jn>.5?1.-smoothstep(.12,.2,length(g)):step(abs(g.x),.12)*step(abs(g.y),.38);c=vec3(.8)*(.55+.2*on)+lm*on*vec3(3.4,3.2,2.8);}else{vec2 g=fract(q.xz/.6);c=mix(vec3(.36,.30,.24),vec3(.55,.54,.52),step(.45,h3))*(.9-.18*step(.94,max(g.x,g.y)));}}
  else if(t==tz){c=wl;float dr=step(abs(q.x-s.x*(.2+.6*h3)),.45)*step(q.y,2.1);c=mix(c,vec3(.33,.22,.14),dr);float pc=step(abs(q.x-s.x*fract(h3+.45)),.5)*step(abs(q.y-1.75),.32);c=mix(c,vec3(.25+.5*h2,.3,.5-.3*h2),pc*(1.-dr));}
  else c=wl*.8;
  float tf=d*.42*ir.z;if(tf<t){vec3 f=vec3(p,0.)+r*tf;float id=floor(f.x/1.3+h*9.),k=fract(sin(id*12.7+h*91.)*431.7),ht=jn>1.5?1.1+.7*k:.72+.5*step(.6,k)*k;float in_=step(f.y,ht)*step(.12,fract(f.x/1.3+h*9.))*step(.25,k);vec2 rk=vec2(f.x*3.6,f.y*2.6),ri=floor(rk);rk=fract(rk);float rh=h21(ri+floor(h*99.));vec3 kc=.5+.5*cos(6.28*(rh+vec3(0.,.12,.3)));vec3 fc=jn>1.5?mix(vec3(.16,.13,.11),mix(vec3(dot(kc,vec3(.33))),kc,.45)*(.45+.4*fract(rh*7.)),step(.14,rk.y)*step(rk.y,.55+.4*fract(rh*13.))*step(.06,rk.x)*step(rk.x,.94)):mix(vec3(.30,.22,.15),vec3(.16,.17,.19),step(.5,fract(k*7.)));c=mix(c,fc,in_);}
  return c*(.35+.65*exp(-min(t,tz)*r.z*.16))*(on>.5?1.:.55);}
// jendela menjorok ke dalam: x kaca, y kusen, z sisi relung, w terang sisi relung
vec4 jendela(vec2 p,vec2 w,vec3 d,float r,float px,out vec2 g){vec2 o=w-abs(p);float n=smoothstep(-px,px,min(o.x,o.y));g=p+d.xy/d.z*r;vec2 k=w-abs(g);float e=min(k.x,k.y),gl=smoothstep(-px,px,e),fr=1.-smoothstep(.05,.05+px,e);return vec4(n*gl*(1.-fr),n*gl*fr,n*(1.-gl),g.y>w.y?.30:g.y<-w.y?1.06:.6);}
// kaca di atas ruang: mengisi fC,fE,fR,fM; k = selubung kaca
void kaca(float k,vec3 rm,vec3 tn,float on,vec3 lm){vec3 day=uHor*.15+uSunCol*max(uSunDir.y,0.)*.013;fC=mix(fC,vec3(.025),k);fM*=1.-k;fR=mix(fR,.045,k);fE=mix(fE,rm*tn*(day*(1.-.6*on*uNight)+lm*on*(.10+uNight*.95)),k);gW=max(gW,k);}
// noda hujan, lumut, dan cat mengelupas
vec3 tua(vec3 c,vec2 u,float H,float s,float k){float a=texture2D(uNoise,vec2(u.x*.55+s,u.y*.035)).g,b=texture2D(uNoise,u*.31+s).r,d=texture2D(uNoise,u*.07+s*3.).b;float lu=smoothstep(.52,.75,a)*smoothstep(0.,4.,H-u.y+2.)*exp(-max(H-u.y,0.)*.09);float bw=smoothstep(1.7,.0,u.y+b*1.1-.4);c=mix(c,c*vec3(.38,.38,.35),clamp(lu*.85+smoothstep(.56,.75,a)*.32,0.,1.)*k);c=mix(c,vec3(.17,.17,.13),bw*.62*k);float kl=smoothstep(.69,.71,b*.6+d*.4+.08*a);return mix(c,vec3(.50,.47,.43),kl*.75*k);}
vec3 voro(vec2 x){vec2 n=floor(x),f=fract(x);float a=8.,b=8.;vec2 id=n;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+h22(n+g)-f;float d=dot(r,r);if(d<a){b=a;a=d;id=n+g;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),h21(id+3.7),h21(id+9.1));}
const vec3 DP[10]=vec3[10](vec3(.60,.040,.030),vec3(.025,.12,.46),vec3(.025,.26,.09),vec3(.88,.56,.03),vec3(.84,.84,.80),vec3(.80,.23,.025),vec3(.22,.018,.026),vec3(.025,.32,.32),vec3(.018,.018,.021),vec3(.13,.40,.70)),TP[10]=vec3[10](vec3(.95),vec3(.95),vec3(.95),vec3(.42,.02,.02),vec3(.50,.03,.03),vec3(.95),vec3(.95,.72,.25),vec3(.95),vec3(.95,.74,.30),vec3(.95)),AP[10]=vec3[10](vec3(.95,.72,.08),vec3(.85,.08,.05),vec3(.95,.78,.10),vec3(.62,.04,.03),vec3(.03,.16,.50),vec3(.30,.03,.02),vec3(.70,.10,.05),vec3(.95,.60,.10),vec3(.70,.06,.04),vec3(.95,.85,.20));
// papan nama toko; q 0..1 di dalam papan, dx dan dy turunannya, n nomor tulisan di lembar rupa.js
vec3 papan(vec2 q,vec2 dx,vec2 dy,float hu,float n){int k=int(fract(hu*9.7)*10.);vec4 r=n<27.5?vec4(mod(n,4.)*.25,.296875+floor(n/4.)*.1,.25,.1):vec4((n-28.)*.0625,0.,.0625,.296875);vec3 a=textureGrad(uPapan,r.xy+clamp(q,.006,.994)*r.zw,dx*r.zw,dy*r.zw).rgb;return mix(mix(DP[k],AP[k],a.g),TP[k],a.r);}
`;
const PAL = /* glsl */`const vec3 PAL[26]=vec3[26](vec3(.78,.77,.74),vec3(.70,.62,.48),vec3(.53,.44,.32),vec3(.40,.40,.40),vec3(.055,.06,.066),vec3(.50,.035,.025),vec3(.20,.028,.028),vec3(.80,.52,.16),vec3(.74,.25,.04),vec3(.76,.52,.07),vec3(.05,.31,.12),vec3(.02,.12,.075),vec3(.05,.39,.37),vec3(.04,.16,.44),vec3(.02,.055,.19),vec3(.24,.08,.40),vec3(.72,.15,.30),vec3(.40,.145,.08),vec3(.18,.10,.06),vec3(.30,.22,.11),vec3(.014,.014,.016),vec3(.15,.46,.78),vec3(.15,.17,.06),vec3(.60,.37,.27),vec3(.13,.31,.22),vec3(.46,.44,.41));
`;
const FP = FPU + GALAKSI + /* glsl */`
${PAL}// gaya kawasan ikonik (nomor sama dengan G di kawasan.js)
void khusus(float st,float sd,float rn,float H,vec2 u,float px,float nz){vec3 c=PAL[int(min(vS.y+.5,25.))];float nr=1.-smoothstep(.04,.3,px);
  if(st<24.5){float t=uTime*.11+sd*37.,k=floor(t),f=fract(t),v=h21(vec2(k,sd*91.)),v2=h21(vec2(k+3.,sd*17.));vec3 a=.5+.5*cos(6.283*(v+vec3(0.,.33,.67))),b=.5+.5*cos(6.283*(v+.28+vec3(0.,.12,.45)));vec2 q=u*.16;float w=sin(q.x*2.1+uTime*.55+sin(q.y*2.7-uTime*.4)*1.5)+sin(q.y*3.1+uTime*.35);vec3 s=mix(a,b,smoothstep(-1.2,1.2,w));
    vec2 o=q-vec2(1.3+.8*sin(uTime*.31+k),1.1+.4*cos(uTime*.43+k));float r=length(o);s=mix(s,vec3(1.,.97,.9),smoothstep(.42,.40,r)*step(.4,v2));s=mix(s,a.gbr,smoothstep(.02,.0,abs(r-.62))*step(.4,v2));float ba=step(.5,fract(u.x*.5+floor(u.y*1.1)*.37))*step(fract(u.y*1.1),.5)*step(u.y,3.6)*step(.9,u.y)*step(h11(floor(u.x*.5)+k),.75);s=mix(s,vec3(1.),ba*.9);s*=smoothstep(0.,.06,f)*smoothstep(1.,.94,f)*.92+.08;
    vec2 pf=fract(u/.09)-.5;s*=mix(1.,1.7*(1.-smoothstep(.28,.42,length(pf))),1.-smoothstep(.015,.05,px));fC=vec3(.02);fR=.4;fE=s*s*mix(.85,2.3,uNight);}
  else if(st<25.5){fC=c*(.82+.30*nz);float li=smoothstep(.55,.8,texture2D(uNoise,vec2(u.x*.4,u.y*.04)+sd).g);fC*=1.-.16*li;fR=.62;fN=(texture2D(uNoise,u*.8).rg-.5)*.05*nr;}
  else if(st<26.5){vec2 w=vWPos.xz;fC=mix(vec3(.03,.105,.11),vec3(.05,.16,.15),nz);fR=.05;fN=(texture2D(uNoise,w*.11+uTime*vec2(.05,.03)).rg-.5)*.55+(texture2D(uNoise,w*.37-uTime*vec2(.07,.05)).gb-.5)*.45*nr;float bu=smoothstep(.66,.8,texture2D(uNoise,w*.23+uTime*.06).r);fC=mix(fC,vec3(.6),bu*.22);fE=mix(vec3(.10,.55,.75),vec3(1.,.62,.3),.5+.5*sin(length(w)*.12))*uNight*(.10+.25*nz);}
  else if(st<27.5){float b=floor(u.y/.19),h=h21(vec2(b,sd*50.)),g=texture2D(uNoise,vec2(u.x*.18+h*7.,u.y*2.1)).r;fC=mix(vec3(.30,.19,.11),vec3(.33,.30,.26),fract(sd*19.+h*.4))*(.6+.5*g+.35*h);fC*=1.-.7*ln(fract(u.y/.19),.04,px*5.)*(1.-smoothstep(.05,.2,px));fR=.85;}
  else if(st<28.5){float g=texture2D(uNoise,vec2(u.x*1.7+sd,u.y*.16)).r,r=fract(u.y/.55+texture2D(uNoise,vec2(u.x*.6,sd)).g*.5);fC=mix(vec3(.30,.22,.12),vec3(.46,.38,.24),g)*(.55+.5*r)*(.8+.4*nz);fR=.95;fN=vec2(g-.5,-.3*(1.-r))*nr;}
  else if(st<29.5){vec2 bay=vec2(3.6,3.4),g=u/bay,id=floor(g),f=fract(g);float a=px/3.,fd=smoothstep(.4,1.3,a);vec3 wc=c*(.84+.24*nz);vec2 pc=(f-vec2(.5,.54))*bay,q,hw=vec2(1.5,1.12);vec3 d=arah();vec4 j=jendela(pc,hw,d,.42*(1.-fd),px,q);float mu=(1.-smoothstep(.03,.03+px,abs(q.x)))*j.x,h=h21(id+sd*77.+3.),on=step(h,.46);fC=tua(wc,u,H,sd,.35);fR=.72;fC=mix(fC,wc*j.w,j.z);fC=mix(fC,vec3(.16,.15,.14),max(j.y,mu));
    vec3 in3=vec3(.22);if(fd<.99){in3=kamar(q+hw,hw*2.,5.,d,h,step(.5,fract(sd*7.)),on);float gd=step(abs(abs(q.x)-hw.x),hw.x*(.2+.6*fract(h*11.)))*step(.35,fract(h*3.));in3=mix(in3,vec3(.72,.66,.55)*(.72+.28*sin(q.x*26.)),gd*(1.-fd));}
    kaca(j.x*(1.-mu)*(1.-fd*.42),mix(in3,vec3(.22,.24,.25),fd),vec3(.88,.95,.96),mix(on,.42,fd),lampu(h21(id+5.)));fE+=vec3(1.,.68,.36)*fC*uNight*(exp(-u.y*.055)*1.15+.06)*(1.-j.x);}
  else if(st<31.5){vec2 g=u/vec2(.26,.085);g.x+=.5*mod(floor(g.y),2.);vec2 f=fract(g);float m=max(ln(f.x,.04,px*4.),ln(f.y,.10,px*12.))*(1.-smoothstep(.03,.12,px));fC=mix(vec3(.38,.15,.085),vec3(.27,.11,.075),h21(floor(g)))*(.65+.6*nz);fC=mix(fC,vec3(.36,.33,.28),m*.8);fC=mix(fC,vec3(.10,.13,.05),smoothstep(.55,.75,texture2D(uNoise,u*.12+sd).g)*.6);fR=.93;}
  else if(st<32.5){vec2 f=fract(u/vec2(1.25,2.2));float sm=max(ln(f.x,.012,px*.9),ln(f.y,.008,px*.5));vec2 r=fract(u/vec2(.16,.16))-.5;float rv=(1.-smoothstep(.16,.2,length(r)))*step(min(f.x,1.-f.x),.10)*(1.-smoothstep(.02,.06,px));fC=c*(.82+.25*nz);float ka=smoothstep(.60,.78,texture2D(uNoise,vec2(u.x*.5+sd,u.y*.06)).g);fC=mix(fC,vec3(.27,.12,.055),ka*.55+sm*.45);fC*=1.+rv*.25;fR=.5;fM=.15;fE=c*vec3(1.,.8,.55)*uNight*.22;}
  else if(st<33.5){fC=c*(.84+.26*nz);fC=tua(fC,u,max(H,8.),sd,.22);fR=.7;fE=c*vec3(1.,.72,.42)*uNight*(.35+1.1*exp(-vL.y*.045));}
  else if(st<34.5){float g=texture2D(uNoise,u*.5+sd*3.).r,g2=texture2D(uNoise,u*1.9).g;fC=mix(vec3(.035,.075,.02),vec3(.14,.22,.05),g*.6+g2*.5)*(.7+.5*nz);fR=.85;fN=(vec2(g,g2)-.5)*1.4*nr;}
  else if(st<35.5){fC=c*.7;fR=.4;fE=c*(.10+uNight*3.0);}
  else if(st<36.5){float r=fract(u.x/.34),h=cos((r-.5)*6.283),v=fract(u.y/.4);fC=c*(.62+.40*max(h,0.)*(1.-smoothstep(.06,.25,px))+.22*nz)*(.86+.22*v);fC*=1.-.18*smoothstep(.6,.8,texture2D(uNoise,u*.08+sd).r);fN=vec2(sin((r-.5)*6.283)*.6*(1.-smoothstep(.04,.2,px)),0.);fR=.34;fE=c*vec3(1.,.7,.4)*uNight*.16;}
  else if(st>37.5){ // peti kemas 40 kaki: tiap lapis satu warna, dinding bergelombang, pintu di sisi pendek
    vec3 NG=abs(normalize(cross(dFdx(vWPos),dFdy(vWPos))));float at=step(.6,NG.y),y=mix(u.y,H-1.3,at)/2.6,b=floor(y),v=fract(y)*2.6,q=mod(u.x,14.63),pj=step(q,12.19),x=pj>.5?q:q-12.19,W=pj>.5?12.19:2.44,a=1.-smoothstep(.03,.13,px),h=hb(vec2(b,floor(sd*255.+.5)),5.),h2=hb(vec2(b+9.,floor(sd*255.+.5)),6.);
    vec3 pc=h<.20?vec3(.34,.06,.04):h<.38?vec3(.04,.11,.25):h<.50?vec3(.42,.14,.03):h<.62?vec3(.05,.20,.11):h<.74?vec3(.43,.43,.41):h<.86?vec3(.09,.10,.12):vec3(.05,.25,.29);pc*=.8+.4*h2;
    if(at>.5)pc*=.92+.08*sin((abs(dFdx(vL.x))+abs(dFdx(vL.z))>0.?vL.x:0.)*22.)*a;else if(pj>.5){float g=cos(x*22.6);pc*=1.+.17*g*a;fN=vec2(sin(x*22.6)*.55*a,0.);float tl=step(abs(x-2.1),1.2)*step(abs(v-1.95),.26)*step(.42,h2);pc=mix(pc,vec3(.62),tl*step(.35,h21(vec2(floor(x*5.),floor(v*4.)+sd*99.)))*a*.75);}else{pc*=1.-.5*ln(x/2.44,.012,px*.4)*a;float ba=abs(fract(x/.61)-.5)*.61;pc=mix(pc,pc*1.5+.05,(1.-smoothstep(.03,.045+px,ba))*a);}
    float e=mix(min(min(v,2.6-v),min(x,W-x)),9.,at);pc*=1.-.42*(1.-smoothstep(.07,.10+px,e))*(1.-smoothstep(.2,.8,px));pc*=1.-.7*(1.-smoothstep(.0,.03+px,min(v,2.6-v)))*(1.-at);float ka=smoothstep(.60,.80,texture2D(uNoise,vec2(u.x*.21+sd*9.,u.y*.07+at*u.y*.2)).r+.10*(1.-v/2.6));fC=mix(pc,vec3(.17,.08,.04),ka*.65)*(.84+.3*nz);fR=.6;fE=fC*vec3(1.,.74,.45)*uNight*.16;}
  else{vec2 f=fract(u/.44),F=fract(u/vec2(2.2,2.2)),dg=fract(vec2(u.x+u.y,u.x-u.y)/.62);float b=max(max(ln(f.x,.09,px*2.2),ln(f.y,.09,px*2.2)),max(ln(F.x,.05,px*.5),ln(F.y,.05,px*.5)));b=max(b,ln(dg.x,.05,px*1.6)*.0);b=mix(b,.55,smoothstep(.12,.4,px));fC=mix(vec3(.10,.085,.07),c*(.8+.3*nz),b);fR=.6;fE=vec3(1.,.56,.24)*(1.-b)*uNight*1.15*(.7+.6*nz)+vec3(.08,.07,.055)*(1.-b)*uHor;}}
void fasad(){gW=0.;gP=1.;gI=vec3(0.);
  float st=floor(vS.x+.5),sd=floor(vS.y+.5)/255.,rn=floor(vS.w+.5)/255.,H=vS.z*2.;vec2 u=vU;float px=max(length(dFdx(u)),length(dFdy(u)))+1e-4;
  fC=vec3(.5);fE=vec3(0.);fR=.8;fM=0.;fN=vec2(0.);float nz=texture2D(uNoise,u*.043+sd).r,st2=texture2D(uNoise,vec2(u.x*.09+sd,u.y*.006)).g;
  if(st<.5){ // kaca
    float md=floor(sd*3.99);vec3 tn=fract(sd*7.)<.35?vec3(.22,.405,.59):fract(sd*7.)<.6?vec3(.19,.38,.42):fract(sd*7.)<.85?vec3(.36,.42,.49):vec3(.52,.385,.30);
    vec2 g=vec2(u.x/1.56,u.y/3.9),id=floor(g),f=fract(g);float a=px/1.56,fd=smoothstep(.3,1.1,a);float m=ln(f.x,.03,a*.7),sp=1.-smoothstep(md==1.?.36:.2,(md==1.?.36:.2)+a*.5,f.y);
    float fin=md==2.?ln(fract(u.x/4.68),.045,a*.4):0.;vec3 gl=tn*(.78+.3*h21(id+sd*91.));vec3 sc=md==1.?vec3(.62,.63,.63):tn*.35;
    fC=mix(gl,sc,sp);fM=mix(.92,md==1.?.35:.75,sp);fR=mix(.07,.36,sp);fC=mix(fC,vec3(.12),m*.8);fR=mix(fR,.4,m);fC=mix(fC,vec3(.7,.7,.69),fin);fM=mix(fM,.2,fin);fR=mix(fR,.45,fin);
    fC=mix(fC,mix(gl,sc,md==1.?.4:.22)*.92,fd);fM=mix(fM,md==1.?.7:.85,fd);fR=mix(fR,.2,fd);fN=(h22(id+sd*13.)-.5)*.022*(1.-fd);
    vec2 rm=vec2(floor(g.x/3.),id.y);float h=h21(rm+sd*57.),on=step(h,.16+.26*h11(id.y+sd*31.));float in_=(.35+.65*f.y)*(1.-sp)*(1.-m);fE=lampu(h21(rm+3.))*mix(on*in_*(.5+h21(id)*.6),.17,fd)*uNight*1.5;
    if(md==3.&&H>70.)fE+=vec3(.1,.7,1.)*uNight*ln(fract(u.x/9.36),.02,a*.3)*1.4;
    if(a<.6){float nr=1.-smoothstep(.25,.6,a);vec3 d=arah();float lob=step(u.y,5.2);vec2 rs=lob>.5?vec2(9.36,5.2):vec2(4.68,3.9);vec2 rp=mod(u,rs);float hr=h21(floor(u/rs)+sd*31.),on2=lob>.5?1.:step(hr,.42);vec3 in3=kamar(rp,rs,lob>.5?9.:6.,d,hr,0.,on2);
      float bl=step(.62,fract(hr*5.7))*step(rs.y*(.25+.6*fract(hr*3.1)),rp.y)*(1.-lob);in3=mix(in3,vec3(.62,.60,.55)*(.8+.2*step(.5,fract(rp.y*9.))),bl);
      float vis=(1.-sp)*(1.-m)*nr*(lob>.5?.85:.52)*pow(d.z,.7);kaca(vis,in3,mix(tn*1.5,vec3(1.),lob*.8),on2,vec3(1.,.9,.74)*.8);gW=(1.-m)*nr;
      // Kelengkungan tipis tiap panel, lis atas berkilau dan bayangan ambang.
      vec2 lentur=(f-.5)*(.016+.021*hr);
      fN+=lentur*nr*(1.-m)*(1.-sp);
      float naung=(1.-smoothstep(.0,.12,1.-f.y))*nr;
      fE*=1.-.44*naung;
      fC*=1.-.32*naung;
      float g2=ln(f.x,.012,a*.4)*(1.-sp);fN+=vec2((f.x<.5?1.:-1.)*g2*.5,0.)*nr;}
    if(u.y<5.2){float sl=1.-smoothstep(.0,.05+px,abs(u.y-5.05)-.13);fC=mix(fC,vec3(.45,.45,.46),sl);fM=mix(fM,.9,sl);fR=mix(fR,.3,sl);fE*=1.-sl;}
  }else if(st<1.5){ // kantor beton
    vec2 bay=vec2(3.2,3.6);vec2 g=u/bay,id=floor(g),f=fract(g);float a=px/3.;float fd=smoothstep(.35,1.2,a);vec3 wc=mix(cat(sd),vec3(.66,.65,.62),.6)*(.78+.34*nz);bool band=fract(sd*5.)<.45;float kt=fract(sd*17.);
    if(kt<.38){vec2 kr=fract(u/vec2(.6,.3));wc*=1.-.16*max(ln(kr.x,.012,px*1.6),ln(kr.y,.024,px*3.3))*(1.-smoothstep(.04,.12,px));wc*=.93+.12*h21(floor(u/vec2(.6,.3)))*(1.-smoothstep(.1,.3,px));}
    vec2 hw=band?vec2(1.56,.95):vec2(1.08,1.02),pc=(f-vec2(.5,.56))*bay;vec3 d=arah();vec2 q;vec4 j=jendela(pc,hw,d,.24*(1.-fd),px,q);float mu=1.-smoothstep(.028,.028+px,abs(abs(q.x)-(band?.78:.0)));mu*=j.x;
    gP=1.-max(j.x,max(j.y,j.z));fC=tua(wc,u,H,sd,.8*(1.-fd*.6));fR=kt<.38?.45:.86;fC=mix(fC,wc*j.w,j.z);fC=mix(fC,vec3(.34,.35,.36),max(j.y,mu));fM=.7*max(j.y,mu);fR=mix(fR,.35,max(j.y,mu));
    float h=h21(id+sd*77.),on=step(h,.34);vec3 in3=vec3(.22,.24,.25);if(fd<.99){in3=kamar(q+hw,hw*2.,5.,d,h,0.,on);float bd=step(.45,fract(h*13.))*step(hw.y*(1.-2.*fract(h*5.)*.9),q.y);in3=mix(in3,vec3(.70,.68,.62)*(.72+.28*smoothstep(.2,.5,fract(q.y*14.))),bd*(1.-fd));}
    kaca(j.x*(1.-mu)*(1.-fd*.45),mix(in3,vec3(.24,.25,.25),fd),vec3(.82,.92,.95),mix(on,.34,fd),lampu(h21(id+5.)));
    float sl=(1.-smoothstep(.05,.05+px,abs(pc.y+hw.y+.06)))*step(abs(pc.x),hw.x+.08);fC=mix(fC,wc*1.12,sl*(1.-fd));float dr=smoothstep(.55,.72,texture2D(uNoise,vec2(u.x*.8,sd)).r)*step(abs(pc.x),hw.x)*smoothstep(-hw.y-1.1,-hw.y,pc.y)*step(pc.y,-hw.y);fC*=1.-.38*dr*(1.-fd);
    fN+=(texture2D(uNoise,u*.9).rg-.5)*.10*(1.-smoothstep(.02,.08,px))*(1.-j.x);
  }else if(st<2.5){ // apartemen berbalkon
    vec2 bay=vec2(4.2,3.3),g=u/bay,id=floor(g),f=fract(g);float a=px/3.3,fd=smoothstep(.3,1.1,a);vec3 wc=mix(vec3(.80,.77,.71),cat(sd),.35)*(.82+.26*nz);float co=mod(id.x+floor(sd*7.),3.);bool ac=co<1.;vec3 wa=ac?mix(wc,cat(fract(sd*3.7)),.75):wc;vec3 d=arah();vec2 q;float h=h21(id+sd*37.),on=step(h,.4);
    vec2 hw=ac?vec2(.95,.82):vec2(1.52,1.30),pc=(f-vec2(.5,ac?.55:.46))*bay;vec4 j=jendela(pc,hw,d,(ac?.2:1.15)*(1.-fd),px,q);float mu=(1.-smoothstep(.03,.03+px,abs(abs(q.x)-(ac?.0:.5))))*j.x;
    gP=1.-max(j.x,max(j.y,j.z));fC=tua(wa,u,H,sd,.75*(1.-fd*.6));fR=.86;fC=mix(fC,wc*j.w*(ac?1.:.8),j.z);fC=mix(fC,vec3(.72,.72,.70),max(j.y,mu));
    vec3 in3=vec3(.2);if(fd<.99){in3=kamar(q+hw,hw*2.,4.5,d,h,1.,on);float gd=step(abs(abs(q.x)-hw.x),hw.x*(.25+.7*fract(h*11.)))*step(.3,fract(h*3.));vec3 gc=mix(vec3(.80,.74,.62),cat(fract(h*17.)),.6);in3=mix(in3,gc*(.7+.3*sin(q.x*26.)),gd*(1.-fd));}
    kaca(j.x*(1.-mu)*(1.-fd*.4),mix(in3,vec3(.2),fd),vec3(1.),mix(on,.4,fd),lampu(h21(id+9.)*.8));
    if(!ac){float rl=step(abs(pc.x),1.6)*step(pc.y,-hw.y+1.05)*step(-hw.y,pc.y)*(1.-rinci(1.));float tr=max(ln(fract(u.x*7.),.16,px*7.),step(-hw.y+.97,pc.y));fC=mix(fC,vec3(.30,.31,.32),rl*tr*(1.-fd));fE*=1.-rl*tr;gW*=1.-rl*tr;fC=mix(fC,wc*.55,rl*fd*.4);}
    fN+=(texture2D(uNoise,u*.9).rg-.5)*.12*(1.-smoothstep(.02,.08,px))*(1.-j.x);
  }else if(st<3.5){ // rumah
    float a=px/3.,fd=smoothstep(.4,1.3,a);vec3 wc=cat(fract(sd*13.7))*(.80+.28*nz);float kt=fract(sd*41.);vec2 bay=vec2(2.7,3.2),g=u/bay,id=floor(g),f=fract(g);float h=hb(id,floor(vS.y+.5)+256.*floor(vS.w+.5)),L=step(id.y,.5);
    fC=tua(wc,u,H,sd,1.-fd*.6);fR=.92;if(kt<.3&&u.y<1.1){vec2 kr=u/vec2(.3,.3),ki=floor(kr);kr=fract(kr);vec3 k2=mix(cat(fract(sd*3.3)),vec3(.5,.3,.2),.4)*(.8+.3*h21(ki));fC=mix(fC,k2*(1.-.3*max(ln(kr.x,.03,px*3.),ln(kr.y,.03,px*3.))),.9);fR=.3;}
    else if(kt>.82){vec2 br=u/vec2(.22,.075);br.x+=.5*mod(floor(br.y),2.);vec2 bi=floor(br);br=fract(br);float mo=max(ln(br.x,.05,px*4.5),ln(br.y,.12,px*13.));float n2=1.-smoothstep(.03,.09,px);vec3 bc=vec3(.46,.21,.13)*(.7+.6*h21(bi));fC=mix(mix(vec3(.42,.24,.17),mix(bc,vec3(.52,.49,.44),mo),n2),fC*.7,.12);fN.y+=(br.y-.5)*mo*n2*.5;}
    vec3 d=arah();vec2 q;bool pt=L>.5&&h<.3;vec2 hw=pt?vec2(.48,1.06):vec2(.68,.66);vec2 pc=pt?vec2((f.x-.5)*bay.x,u.y-1.08):(f-vec2(.5,.53))*bay;float ada=pt||h>.42?1.:0.;vec4 j=jendela(pc,hw,d,.13*(1.-fd),px,q)*vec4(ada,ada,ada,1.);vec3 ks=kt<.5?vec3(.33,.20,.11):kt<.75?vec3(.78,.77,.74):vec3(.18,.30,.24);
    fC=mix(fC,wc*j.w,j.z);fC=mix(fC,ks,j.y);gP=1.-max(j.x,max(j.y,j.z));fN*=gP;
    if(pt){float pn=step(abs(abs(q.x)-.22),.15)*step(abs(abs(q.y)-.48),.36);fC=mix(fC,mix(ks*1.15,ks*.72,pn*.7)*(.85+.25*texture2D(uNoise,vec2(q.x*2.2,q.y*.2)+h).r),j.x);fR=mix(fR,.5,j.x);float gg=(1.-smoothstep(.03,.03+px,length(q-vec2(.37,-.05))))*j.x;fC=mix(fC,vec3(.7,.6,.35),gg);fM=gg;}
    else{float mu=(1.-smoothstep(.025,.025+px,min(abs(q.x),abs(q.y-.22))))*j.x;fC=mix(fC,ks,mu);float on=step(.55,fract(h*9.));vec3 in3=vec3(.18);if(fd<.99){in3=kamar(q+hw,hw*2.+vec2(1.,.6),3.4,d,h,1.,on);float gd=step(abs(abs(q.x)-hw.x),hw.x*(.2+.75*fract(h*11.)));in3=mix(in3,mix(vec3(.75,.70,.6),cat(fract(h*17.)),.7)*(.68+.32*sin(q.x*34.)),gd);}
      kaca(j.x*(1.-mu)*(1.-fd*.4),mix(in3,vec3(.17),fd),vec3(1.),mix(on,.45,fd),vec3(1.,.74,.42));float tb=max(ln(fract((q.x+.68)*5.9),.09,px*6.),ln(fract((q.y+.66)*2.27),.045,px*2.3))*j.x*step(.35,kt)*L*(1.-fd)*(1.-rinci(.5));fC=mix(fC,vec3(.12),tb);fE*=1.-tb;gW*=1.-tb;}
    float sl=(1.-smoothstep(.04,.04+px,abs(pc.y+hw.y+.04)))*step(abs(pc.x),hw.x+.1)*ada*(pt?0.:1.);fC=mix(fC,wc*1.15,sl);fN+=(texture2D(uNoise,u*1.1).rg-.5)*.16*(1.-smoothstep(.02,.08,px))*(1.-j.x);
  }else if(st<4.5){ // ruko
    float a=px/3.,fd=smoothstep(.45,1.4,a);vec3 wc=cat(fract(sd*11.3))*(.78+.32*nz);float un=floor(u.x/4.6),lx=fract(u.x/4.6)*4.6;float hu=hb(vec2(un,7.),floor(vS.y+.5));vec3 uc=mix(wc,cat(hu),.55);vec3 d=arah();fC=tua(uc,u,H,sd+hu,.55*(1.-fd*.6));fR=.86;
    if(u.y<3.25){vec2 hw=vec2(2.02,1.42),pc=vec2(lx-2.3,u.y-1.48),q;vec4 j=jendela(pc,hw,d,.32*(1.-fd),px,q);gP=1.-max(j.x,max(j.y,j.z));fC=mix(fC,uc*j.w,j.z);fC=mix(fC,vec3(.45),j.y);
      if(hu<.55){vec3 rc=hu<.2?vec3(.44,.46,.48):hu<.38?vec3(.20,.31,.42):vec3(.36,.36,.33);float sl=fract(q.y*9.);fC=mix(fC,rc*(.72+.36*smoothstep(.0,.55,sl)*(1.-smoothstep(.85,1.,sl)))*(.75+.4*texture2D(uNoise,q*.5+hu).r),j.x);fM=.45*j.x;fR=mix(fR,.5,j.x);fN.y+=cos(sl*6.28)*.5*j.x*(1.-smoothstep(.02,.08,px));float pt=(1.-smoothstep(.33,.33+px,abs(q.y-.25)))*step(.5,fract(hu*31.)),kr=smoothstep(.5,.82,texture2D(uNoise,vec2(q.x*.45+hu*7.,q.y*.06)).g)*smoothstep(1.3,-1.3,q.y),db=smoothstep(-.7,-1.42,q.y+.5*texture2D(uNoise,q*.4+hu).r);fC=mix(fC,cat(fract(hu*53.))*.72,pt*.62*j.x);fC*=1.-j.x*(kr*vec3(.26,.38,.46)+db*vec3(.30,.36,.40));}
      else{vec3 in3=fd<.99?kamar(q+hw,hw*2.+vec2(0.,.2),5.5,d,hu,2.,1.):vec3(.4);float mu=(1.-smoothstep(.03,.03+px,abs(abs(q.x)-.68)))*j.x;fC=mix(fC,vec3(.2),mu);kaca(j.x*(1.-mu),mix(in3,vec3(.35),fd),vec3(1.),1.,vec3(1.,.93,.8)*.95);}
    }else if(u.y<4.4){float ps=hu<.86?1.:0.;vec2 sp=vec2(lx-.25,u.y-3.38);float bx=step(0.,sp.x)*step(sp.x,4.1)*step(0.,sp.y)*step(sp.y,.92);
      vec2 sk=1./vec2(4.1,.92);vec3 pc=papan(sp*sk,dFdx(vU)*sk,dFdy(vU)*sk,hu,floor(fract(hu*37.)*28.));gP=1.-bx*ps;fC=mix(fC,pc,bx*ps);fR=mix(fR,.35,bx*ps);fE=pc*bx*ps*uNight*.95;}
    else{vec2 bay=vec2(2.3,3.4),g=vec2(u.x/2.3,(u.y-4.4)/3.4),id=floor(g),f=fract(g);vec2 pc=(f-.5)*bay,q;float h=h21(id+sd*7.);vec2 hw=vec2(.74,.80);vec4 j=jendela(pc,hw,d,.16*(1.-fd),px,q);gP=1.-max(j.x,max(j.y,j.z));float mu=(1.-smoothstep(.025,.025+px,abs(q.x)))*j.x,on=step(.6,h);fC=mix(fC,uc*j.w,j.z);fC=mix(fC,vec3(.62,.62,.60),max(j.y,mu));vec3 in3=fd<.99?kamar(q+hw,hw*2.,3.5,d,h,1.,on):vec3(.2);in3=mix(in3,vec3(.7,.66,.55)*(.7+.3*sin(q.x*30.)),step(.45,fract(h*5.))*(1.-fd)*step(-.2,q.y));kaca(j.x*(1.-mu)*(1.-fd*.4),mix(in3,vec3(.2),fd),vec3(.9,.97,1.),mix(on,.4,fd),lampu(h));
      float dr=smoothstep(.5,.7,texture2D(uNoise,vec2(u.x*.9,hu)).r)*step(abs(pc.x),hw.x)*step(pc.y,-hw.y);fC*=1.-.4*dr*(1.-fd);}
    float bt=1.-smoothstep(.09,.09+px,min(lx,4.6-lx));fC=mix(fC,wc*.9,bt*(1.-fd));fC=mix(fC,uc*.74,fd*.55*(1.-gW));fN+=(texture2D(uNoise,u*1.1).rg-.5)*.13*(1.-smoothstep(.02,.08,px))*(1.-gW);
  }else if(st<5.5){ // mal
    vec2 g=u/vec2(3.,1.5),f=fract(g),id=floor(g);float a=px/1.5;vec3 wc=mix(vec3(.72,.72,.71),cat(sd),.3);fC=wc*(.86+.16*h21(id+sd))*(1.-.35*max(ln(f.x,.012,a*.5),ln(f.y,.025,a))*(1.-smoothstep(.3,1.,a)));fR=.42;fM=.35;
    float gl=1.-smoothstep(5.,5.+px,u.y);float m=ln(fract(u.x/2.),.02,px*.5);fC=mix(fC,vec3(.3),gl*m);if(px<1.2&&gl>.01){vec3 d=arah();float un=floor(u.x/8.),hs=h21(vec2(un,sd*55.));vec3 in3=kamar(vec2(mod(u.x,8.),u.y),vec2(8.,5.),9.,d,hs,2.,1.);kaca(gl*(1.-m)*(1.-smoothstep(.6,1.2,px)),in3,vec3(1.),1.,vec3(1.,.93,.8)*.9);}
    vec2 sc=vec2(u.x-14.-sd*20.,u.y-H*.55);sc.x=mod(sc.x,58.)-9.;float scr=(1.-step(8.,abs(sc.x)))*(1.-step(min(H*.27,5.),abs(sc.y)));float vt=floor(uTime*.11+sd*9.);vec2 vq=sc*.34+vec2(uTime*.12,0.);float vk=mod(vt,3.);vec3 va=vk<.5?vec3(.09,.16,.30):vk<1.5?vec3(.34,.10,.07):vec3(.08,.22,.17);vec3 vb=vk<.5?vec3(.80,.62,.30):vk<1.5?vec3(.85,.74,.55):vec3(.75,.70,.50);vec2 vf=fract(vq)-.5;float vp=mod(vt,2.)<.5?smoothstep(.04,-.04,abs(length(abs(vf)-.25)-.17)-.05):smoothstep(.3,.36,abs(fract(vq.x+vq.y*.8+.14*sin(vq.y*7.))-.5)*1.2);vec3 vd=mix(va,vb,vp*(1.-smoothstep(.2,1.4,px*.34)*.6))*(.8+.35*sin(sc.y*.3+uTime*.4));float dt=smoothstep(.2,.1,px)*.5;vd*=1.-dt+dt*2.*step(.3,fract(u.x*4.))*step(.3,fract(u.y*4.));
    fC=mix(fC,vec3(.02),scr);fE=scr*vd*mix(.55,1.5,uNight)+fE;fR=mix(fR,.3,scr);fC=tua(fC,u,H,sd,.35*(1.-scr)*(1.-gl));
  }else if(st<6.5){ // institusi
    vec2 bay=vec2(3.,3.8),g=u/bay,id=floor(g),f=fract(g);float a=px/3.,fd=smoothstep(.4,1.3,a);vec3 wc=vec3(.83,.81,.76)*(.84+.22*nz);float co=ln(f.x,.07,a);fC=tua(mix(wc*.88,wc*1.08,co),u,H,sd,.5*(1.-fd*.6));fR=.85;fN.x+=(f.x<.5?1.:-1.)*co*(1.-ln(f.x,.03,a))*.5*(1.-fd);vec3 d=arah();vec2 q,pc=(f-vec2(.5,.52))*bay,hw=vec2(.72,1.12);vec4 j=jendela(pc,hw,d,.26*(1.-fd),px,q);gP=1.-max(j.x,max(j.y,j.z));float h=h21(id+sd),on=step(h,.45);float mu=max(1.-smoothstep(.03,.03+px,abs(q.x)),1.-smoothstep(.03,.03+px,abs(q.y-.55)))*j.x;fC=mix(fC,wc*j.w,j.z);fC=mix(fC,vec3(.80,.78,.72),max(j.y,mu));vec3 in3=fd<.99?kamar(q+hw,hw*2.+vec2(1.6,.7),6.,d,h,0.,on):vec3(.2);kaca(j.x*(1.-mu)*(1.-fd*.35),mix(in3,vec3(.18),fd),vec3(1.),mix(on,.45,fd),vec3(1.,.82,.55));
    float ls=1.-smoothstep(.07,.07+px,abs(fract(u.y/3.8+.02)*3.8-.07));fC=mix(fC,wc*1.12,ls*(1.-fd));
  }else if(st<7.5){ // rumah ibadah
    vec2 g=vec2(u.x/3.6,u.y/4.6),f=fract(g);float a=px/3.6;vec3 wc=vec3(.88,.88,.84)*(.88+.16*nz);vec2 q=vec2(abs(f.x-.5),f.y-.55);float ar=1.-smoothstep(.0,a*1.5,max(q.x-.24,q.y>0.?length(vec2(q.x,q.y*1.2))-.24:-1.));ar*=smoothstep(.08,.08+a,f.y);fC=mix(wc,vec3(.12,.24,.2),ar);float li=ln(fract(u.y/4.6),.03,a);fC=mix(fC,vec3(.16,.42,.32),li*.8);fR=mix(.55,.2,ar);fE=vec3(1.,.9,.65)*uNight*(ar*.8+.08);
  }else if(st<8.5){fC=mix(vec3(.55,.57,.6),cat(sd),.4)*(.85+.2*step(.5,fract(u.x*1.6)))*(.8+.3*nz);fR=.45;fM=.5;}
  else if(st<10.5){vec2 f=fract(u/vec2(3.,3.6));fC=vec3(.42,.41,.39)*(.7+.5*nz);float d=(1.-step(.18,abs(f.x-.5)))*(1.-step(.62,f.y));fC=mix(fC,vec3(.1),d);fR=.92;}
  else if(st<11.5){fC=vec3(.4,.39,.37)*(.65+.55*nz);float b=ln(fract(u.x/4.),.05,px*.3)+ln(fract(u.y/4.),.05,px*.3);fC*=1.-.3*clamp(b,0.,1.);fR=.95;fE=vec3(1.,.8,.5)*uNight*.1*step(.5,rn);}
  else if(st<12.5){vec2 f=fract(u/vec2(2.4,3.2));fC=vec3(.86,.84,.8)*(.88+.18*nz);fC*=1.-.22*max(ln(f.x,.012,px*.4),ln(f.y,.01,px*.3));fR=.32;fE=vec3(1.,.93,.8)*uNight*.16;if(vS.y>252.5&&vS.y<253.5){vec3 w=mix(vec3(1.,.90,.74),.55+.45*cos(uTime*.05+vec3(0.,4.1,2.1)),.55);float y=vWPos.y;fE=fC*w*uNight*(.32+.90*exp(-max(y-18.,0.)*.018)*smoothstep(12.,19.,y)+.35*smoothstep(20.,4.,y));}}
  else if(st<13.5){fC=vec3(1.,.66,.22)*(.9+.2*nz);fM=1.;fR=.24;fN=(vec2(nz,st2)-.5)*.5;fE=vec3(1.,.55,.12)*uNight*.8;}
  else if(st<14.5){fC=vec3(.56,.55,.52)*(.7+.45*nz)*(.72+.4*st2);fC*=1.-.25*ln(fract(u.x/8.),.006,px*.12);fR=.9;}
  else if(st<15.5){float fw=mod(vS.y,128.)*3.4*.5,ac=abs(u.y);fC=vec3(.105,.105,.11)*(.75+.5*nz);float e=1.-smoothstep(.09,.09+px,abs(ac-fw+.35));float la=u.y+fw;float ld=abs(fract(la/3.4+.5)-.5)*3.4;float mk=(1.-smoothstep(.07,.07+px,ld))*step(.6,la)*step(la,fw*2.-.6)*step(fract(u.x/9.),.42);fC=mix(fC,vec3(.72),max(e,mk)*.85);fR=mix(.86,.2,uWet*.8);}
  else if(st<16.5){float ac=abs(abs(u.y)-.72);float ri=(1.-smoothstep(.05,.05+px,ac))*smoothstep(.03,.07,px);fC=vec3(.3,.27,.24)*(.6+.8*h21(floor(u*7.)));float sl=step(fract(u.x/.65),.38)*(1.-step(1.2,abs(u.y)))*(1.-smoothstep(.1,.4,px));fC=mix(fC,vec3(.45,.44,.42),sl);fC=mix(fC,vec3(.6),ri);fM=ri;fR=mix(.95,.25,ri);}
  else if(st<17.5){float k=fract(sd*5.9);vec3 b=k<.5?vec3(.46,.45,.43):k<.66?vec3(.34,.43,.38):k<.8?vec3(.45,.33,.28):vec3(.6,.6,.58);fC=b*(.6+.7*nz)*(1.-.14*max(ln(fract(u.x/6.),.01,px*.2),ln(fract(u.y/6.),.01,px*.2)));fR=mix(.92,.3,uWet*step(.55,nz));}
  else if(st<18.5){fC=vec3(.5,.51,.52)*(.7+.4*nz)*(.75+.25*step(.45,fract(u.y*3.)));fR=.55;fM=.4;if(vL.y>62.)fE=vec3(1.,.05,.03)*uNight*step(.72,rn)*(.25+smoothstep(.55,1.,sin(uTime*2.4+sd*30.)))*3.2;}
  else if(st<19.5){fC=vec3(.3,.24,.13)*(.7+.6*nz);fM=.85;fR=.42;}
  else if(st<20.5){ // tribun GBK: 0 sandaran di dinding undak, 1 pijakan, 2 kain penutup, 3 dari jauh
    float q=floor(sd*255.+.5),y=vWPos.y,i=y<15.?(y-2.2)/.352:(y-16.5)/.486;vec2 R=y<15.?vec2(54.4,76.4)+i*vec2(.85,.82):vec2(85.4,106.4)+i*.86,o=(vWPos.xz-vec2(-2257.03,2605.49))/R;float w=atan(o.y,o.x)*6.36619772,g=fract(w),b=floor(w),lt=smoothstep(.066,.060,g),k=h11(b+floor(i/(y<15.?11.:12.))*7.);
    vec3 c=k<.60?vec3(.52,.045,.040):k<.84?vec3(.66,.66,.64):vec3(.30,.31,.33),bt=vec3(.42,.41,.39)*(.72+.5*nz);fR=.6;
    if(q<.5){vec2 f=vec2(abs(fract(u.x/.56)-.5)*.56,u.y);float s=smoothstep(.245,.245-.02-px,f.x)*smoothstep(.02,.05+px,f.y)*(1.-lt);fC=mix(bt*.55,c*(.62+.9*f.y)*(.9+.2*h21(vec2(floor(u.x/.56),b))),mix(s,.74,smoothstep(.2,.7,px)));fN.x+=(fract(u.x/.56)-.5)*1.2*s*(1.-smoothstep(.1,.3,px));}
    else if(q<1.5){float s=smoothstep(.235,.235-.02-px,abs(fract(u.x/.56)-.5)*.56)*smoothstep(.36,.40+px,u.y)*(1.-lt);fC=mix(bt,c*.86,mix(s,.42,smoothstep(.2,.7,px)));fC=mix(fC,vec3(.70,.50,.06),lt*smoothstep(.10,.08,u.y));fR=mix(.9,.55,s);}
    else if(q<2.5){float l=texture2D(uNoise,vec2(u.x*.21+vWPos.x*.013,y*.02)).r,m=sin(vWPos.x*5.1+l*9.)*.5+.5;fC=mix(vec3(.020,.008,.050),vec3(.095,.030,.21),smoothstep(.2,.9,m*.45+l*.6));fR=.55;fN.x+=(m-.5)*.5*(1.-smoothstep(.1,.4,px));}
    else if(q>4.5){fC=vec3(.55,.56,.58);fM=.65;fR=.34;}else if(q>3.5){float r=fract((y-.352)/.30834);fC=mix(bt*(.95+.2*texture2D(uNoise,vWPos.xz*.7).r),vec3(.78,.56,.06),smoothstep(.80,.84,r)*step(nz,.5)*step(.352,y));fR=.8;}
    else{float r=fract(i),z=vWPos.z-2605.49;vec3 pc=mix(vec3(.05,.03,.08),vec3(.30,.24,.34),h21(floor(vWPos.xz*1.6)+floor(y*2.)));fC=mix(c*.55+bt*.2,pc,uKsr.z>.001?.72:0.);fC=mix(fC,vec3(.055,.018,.12),smoothstep(44.,46.,z)*step(.001,uKsr.z));}
    fE=q>2.5||q<1.5?fC*uNight*(uKsr.z>.001?.03:.25):vec3(0.);}
  else if(st<21.5){ // lapangan GBK: 0 dari jauh, 1 lantai pelindung rumput saat konser, 2 lantai panggung utama, 3 lantai panggung tengah (hitam mengilap dengan lampu LED)
    if(sd>.006){vec2 q=vWPos.xz-uKsr.xy,t=vec2(abs(fract(q.x)-.5),abs(fract(q.y)-.5));float sm=max(ln(fract(q.x+.5),.006,px),ln(fract(q.y+.5),.006,px))*(1.-smoothstep(.05,.3,px)),k=h21(floor(q)+.5),r=length(q),e;fC=vec3(.013,.012,.017)*(.8+.4*k);fR=.15+.10*k*nz;fN=vec2(k-.5,fract(k*7.3)-.5)*.006;
      vec3 led;
      if(sd>.010){
        float jalur=abs(abs(q.x)-abs(q.y)*.91);
        float tepi=exp(-abs(jalur-4.1)*5.)*smoothstep(12.,18.,r);
        float cincin=exp(-abs(r-9.)*5.)+.5*exp(-abs(r-8.6)*5.);
        led=vec3(.12,.065,.16)+galaksi(q*.10)*.13+vec3(.9,.78,.95)*(cincin+tepi);
        e=(.48+.15*uKsr.w)*mix(.45,1.,uNight);
      }else{
        float w=fract((q.y+abs(q.x)*.35)*.10-uKsB*.25),z=1.-smoothstep(.0,.36,abs(w-.5));
        e=z*z*.42*smoothstep(26.,14.,abs(q.x))+.30*uKsr.w*exp(-length(q-vec2(0.,45.))*.16);
        led=mix(uKsC[1],uKsC[0],.55+.45*sin(r*.21-uKsB*.39));
      }
      float bk=1.;for(int i=0;i<7;i++){vec2 d=q-uKsK[i].xy;bk*=1.-uKsK[i].z*exp(-dot(d,d)*5.5);}fC*=bk;fR=mix(.30,fR,bk);e*=bk;fE=led*e*(.82+.36*k)*(1.-.38*sm)*mix(1.,.8+.4*smoothstep(.5,.2,max(t.x,t.y)),1.-smoothstep(.1,.5,px))*uKsr.z*1.5*nyala(vWPos);}
    else if(sd>.002){vec2 w=vWPos.xz,t=w/vec2(1.2,2.4);t.y+=.5*mod(floor(t.x),2.);vec2 f=fract(t);float k=h21(floor(t)),l=max(ln(f.x,.012,px*.8),ln(f.y,.006,px*.4))*(1.-smoothstep(.05,.3,px)),d=texture2D(uNoise,w*.043).r,e=texture2D(uNoise,w*.61).g;fC=vec3(.105,.102,.112)*(.80+.25*k)*(.72+.5*d+.16*e)*(1.-.62*l);fR=mix(.42,.72,smoothstep(.35,.7,d*.6+e*.4));fN=(vec2(e,texture2D(uNoise,w*.57+.4).b)-.5)*.10*(1.-smoothstep(.03,.15,px));
      vec2 q=vWPos.xz-vec2(-2257.03,2605.49);float g=length(q/vec2(54.,76.));fC=mix(fC,vec3(.62,.50,.05),ln(fract(g*9.),.004,px*.12)*step(.93,g)*step(g,.99)*.8);}
    else if(uKsr.z>.001){fC=mix(vec3(.035,.032,.045),vec3(.22,.17,.26),h21(floor(vWPos.xz*1.4))*.6);fR=.9;}
    else{fC=vec3(.10,.24,.06)*(.8+.35*step(.5,fract(u.x/11.)))*(.85+.3*nz);fR=.9;fE=fC*uNight*.7;}}
  else if(st<22.5){ // genteng tanah liat
    float k=fract(sd*23.);vec3 b=k<.55?vec3(.46,.21,.12):k<.8?vec3(.33,.17,.12):k<.93?vec3(.38,.33,.29):vec3(.2,.27,.33);float a=smoothstep(.12,.3,px);float r=fract(u.y/.34),c=fract(u.x/.27);fC=b*(.5+.75*nz+.2*st2)*(.85+.3*h21(floor(u/vec2(.27,.34)))*(1.-a));fC*=mix(.7+.5*r,1.,a);fN=vec2(cos(c*6.28)*.35,-.2)*(1.-a);fR=.82;}
  else if(st>23.5)khusus(st,sd,rn,H,u,px,nz);
  else{float k=fract(sd*31.);vec3 b=k<.45?vec3(.5,.49,.47):k<.75?vec3(.42,.31,.25):k<.9?vec3(.3,.4,.45):vec3(.35,.45,.36);float a=smoothstep(.06,.16,px);fC=b*(.55+.65*nz)*mix(vec3(1.),vec3(1.,.68,.48),smoothstep(.5,.75,st2)*.6);fN=vec2(cos(u.x*6.28/.2)*.4*(1.-a),0.);fR=.55;fM=.3;}
  if(uNight>.02&&st<8.5&&vBk<.01){float wm=fract(sd*43.);if(H>26.&&st<2.5){float up=exp(-u.y*.07)*.42*step(.5,wm);vec3 wc2=wm<.7?vec3(1.,.66,.34):vec3(1.,.82,.6);fE+=wc2*up*uNight*(.12+fC*.9)*(1.-gW*.7);
      vec3 lc=wm<.22?vec3(1.,.30,.10):wm<.44?vec3(.15,.55,1.):wm<.62?vec3(1.,.78,.42):wm<.78?vec3(.75,.25,1.):vec3(.2,1.,.75);if(H>62.){float at=max(H-u.y,0.);float mh=step(at,1.1+px)+step(abs(at-4.4),.35+px*.5)*step(.5,fract(sd*9.));fE+=lc*mh*uNight*2.4;float vs=step(.66,fract(sd*21.))*ln(fract(u.x/11.7),.018,px*.1)*step(6.,u.y);fE+=lc*vs*uNight*1.5*(.75+.25*sin(uTime*.7-u.y*.05));}
      if(st<.5&&H>90.&&fract(sd*77.)<.3){vec2 q=u/vec2(1.56,3.9);vec2 qi=floor(q);float wv2=.5+.5*sin(qi.y*.35-uTime*1.4+sin(qi.x*.3+uTime*.6)*1.5);float dt2=step(.3,fract(q.x))*step(fract(q.x),.7)*step(.8,fract(q.y));fE+=lc*dt2*wv2*uNight*1.2*smoothstep(1.2,.3,px);}}
    else if(st>2.5)fE+=vec3(1.,.62,.32)*uNight*fC*exp(-u.y*.16)*.34;}
  if(!gl_FrontFacing&&st<9.){fC=vec3(.36,.35,.33)*(.6+.5*nz);fE=vec3(0.);fM=0.;fR=.95;fN=vec2(0.);}
  float kb=st<14.5?1.:.6;
  if(vDm>.02&&vBk<.01){float so=texture2D(uNoise,u*.05+sd).r*.6+texture2D(uNoise,u*.21).g*.4;vec3 v=voro(u*(gW>.4?1.7:.42)+sd*9.);
    if(st<.5){ // dinding kaca pecah per lembar: sisa pecahan menempel di bingkai, di baliknya ruang gelap dan pelat lantai
      vec2 pg=u/vec2(1.56,3.9),pi=floor(pg),pf=(pg-pi-.5)*vec2(1.56,3.9);float hp=h21(pi+sd*17.),lp=step(hp,vDm*.9),rt=step(hp,vDm*1.5+.04),te=min(.78-abs(pf.x),1.95-abs(pf.y)),nr=1.-smoothstep(.1,.5,px);vec3 w=voro(u*1.9+sd*9.);
      float lb=lp*mix(.82,1.-smoothstep(-px,px,.05+.5*w.y*w.y-te),nr),ck=(1.-smoothstep(0.,.014+px,w.x))*rt*nr;vec3 dl=mix(vec3(.020,.022,.024),vec3(.27,.26,.24)*(.6+.7*nz),1.-smoothstep(.38,.38+px,pf.y+1.95));
      fC=mix(fC,vec3(.70,.77,.80),ck*.7);fR=mix(fR,.55,ck);fN+=(h22(pi+3.)-.5)*.09*rt;fC=mix(fC,dl,lb);fM*=1.-lb;fR=mix(fR,.95,lb);fE*=1.-lb*.92;}
    else if(gW>.4){float ho=step(v.y,vDm*1.05);float ck=(1.-smoothstep(.0,.018+px,v.x))*(1.-smoothstep(.15,.5,px));fC=mix(fC,vec3(.03),ho);fM*=1.-ho;fR=mix(fR,.95,ho);fE*=1.-ho*.85;fC=mix(fC,vec3(.75,.8,.82),ck*(1.-ho)*.7);fR=mix(fR,.6,ck);}
    else{ // plester rontok: bata di rumah dan ruko, beton kasar dengan besi tulangan di gedung tinggi
      float ck=(1.-smoothstep(.0,.022+px*.4,v.x+(nz-.5)*.03))*smoothstep(.44,.62,texture2D(uNoise,u*.09+sd).b*.8+vDm*.3)*(1.-smoothstep(.08,.34,px))*gP,pl=texture2D(uNoise,u*.17+sd).r*.55+texture2D(uNoise,u*.55+sd*2.).g*.3+texture2D(uNoise,u*2.1).b*.15,th=.665-.18*vDm,a=.003+px*.12,rk=smoothstep(th,th+a,pl)*gP,tp=smoothstep(th-.016,th-.004,pl)*(1.-rk)*gP,nr=1.-smoothstep(.03,.11,px),bt=st>2.5&&st<4.5||st>5.5&&st<7.5?1.:0.;vec3 dl;vec2 dn=vec2(0.);
      if(bt>.5){vec2 br=u/vec2(.23,.08);br.x+=.5*mod(floor(br.y),2.);vec2 bi=floor(br);br=fract(br);float mo=max(ln(br.x,.035,px*4.4),ln(br.y,.10,px*12.5));dl=mix(vec3(.33,.17,.115),mix(vec3(.41,.155,.085)*(.62+.75*h21(bi)),vec3(.40,.375,.33),mo),nr);dn=(vec2(br.x,br.y)-.5)*mo*nr*.9;}
      else{float rb=max(ln(fract(u.x*4.2),.05,px*4.),ln(fract(u.y*4.2),.05,px*4.))*nr*step(.46,texture2D(uNoise,u*.31).g);dl=mix(vec3(.31,.295,.27)*(.55+.9*texture2D(uNoise,u*1.3).r),vec3(.24,.10,.05),rb);dn=(texture2D(uNoise,u*1.7).rg-.5)*.9*nr;}
      fC=mix(fC,vec3(.07,.065,.06),ck*.8*(1.-rk));fC=mix(fC,vec3(.56,.53,.48)*(.75+.5*nz),tp*.85);fC=mix(fC,dl*(1.-.45*(1.-smoothstep(th+a,th+a+.014,pl))),rk);fN=mix(fN,dn,rk);fR=mix(fR,.95,max(ck,rk));fM*=1.-rk;fE*=1.-rk;}
    fC*=mix(1.,.42+.45*so,smoothstep(.38,.75,so+vDm*.3-.1)*vDm);fE*=1.-.7*vDm;}
  for(int i=0;i<6;i++){float a=uTime-uHot[i].w;if(a>9.||a<0.)continue;float d=distance(vWPos,uHot[i].xyz)+(texture2D(uNoise,u*.33).g-.5)*2.2;float h=smoothstep(4.2,.2,d)*exp(-a*.42);fC=mix(fC,vec3(.02),smoothstep(7.,2.,d)*.85);fE+=mix(vec3(1.4,.09,.01),vec3(4.,1.7,.45),smoothstep(.3,.85,h))*h*h*2.6;}
  if(vBk>.01){vec3 v=voro(u*(st<.5?1.25:.62)+rn*7.+sd);bool lantai=st>9.5&&st<11.5||st>13.5&&st<15.5;float dp=step(v.y,.40*min(vBk*2.,1.));
    if(dp>.5){if(px>.10||st>17.5||(st<.5))discard;float rb=max(ln(fract(u.x*4.2),.055,px*4.),ln(fract(u.y*4.2),.055,px*4.));if(rb<.4||texture2D(uNoise,u*.4).r<.42)discard;fC=vec3(.24,.115,.065);fM=.6;fR=.7;fE=vec3(0.);}
    else{fE=vec3(0.);float ed=1.-smoothstep(.02,.16+px,v.x);vec3 bt=vec3(.47,.445,.41)*(.55+.75*nz)*(.8+.35*texture2D(uNoise,u*1.9).b);fC=mix(fC,bt,clamp(ed*.95+.42*(1.-gW)+(lantai?.5:0.),0.,1.));fC=mix(fC,vec3(.50,.47,.43)*(.7+.4*nz),.38*vBk*kb);fM*=.25;fR=mix(fR,.94,.8);fN+=(vec2(texture2D(uNoise,u*.8).r,texture2D(uNoise,u*.8+.4).g)-.5)*1.1*(1.-smoothstep(.05,.3,px));}}
}`;
/** dunia seberang: keramik pucat, taman di dinding dan atap, garis cahaya, genteng surya */
const SM = /* glsl */`
void semesta(){float st=floor(vS.x+.5),sd=floor(vS.y+.5)/255.,H=vS.z*2.;vec2 u=vU;float px=max(length(dFdx(u)),length(dFdy(u)))+1e-4,n=texture2D(uNoise,u*.11+sd).r,n2=texture2D(uNoise,u*.63+sd).g,L=dot(fC,vec3(.3,.5,.2));if(vBk>.01||!gl_FrontFacing)return;
  if(st<8.5&&st!=7.){float h=fract(sd*57.3);vec3 ce=h<.42?vec3(.70,.73,.76):h<.70?vec3(.13,.16,.21):h<.86?vec3(.60,.47,.26):vec3(.38,.50,.52);fC=mix(fC,ce*(.42+1.0*L),(st<.5?.34:.66)*(1.-gW*.9));if(st<.5)fM=mix(fM,.9,.4);
    float pr=st>2.5?0.:fract(u.y/39.+sd*3.),tm=smoothstep(.80,.82,pr)*step(18.,H)*step(8.,u.y)*step(u.y,H-3.);vec3 dn=mix(vec3(.022,.085,.030),vec3(.10,.24,.06),n*.6+n2*.6)*(.7+.6*n2);fC=mix(fC,dn,tm*(.55+.45*step(.36,n2)));fE*=1.-tm*.7;fR=mix(fR,.9,tm);fM*=1.-tm;
    float w=max(.10,px*.8),gs=(1.-smoothstep(w,w*1.8,abs(pr-.80)*39.))*step(18.,H);fE+=vec3(.55,.90,1.)*gs*uNight*2.6;if(H>70.&&fract(sd*19.)<.55){float sy=abs(fract(u.x/15.6+sd)-.5)*15.6;fE+=vec3(.6,.9,1.)*(1.-smoothstep(w,w*1.8,sy))*uNight*2.2*(.35+.65*smoothstep(.55,1.,sin(uTime*1.3-u.y*.045+sd*40.)));}}
  else if(st>16.5&&st<17.5){float p=smoothstep(.40,.52,texture2D(uNoise,u*.021+sd*5.).r*.6+n*.4);vec3 rm=mix(vec3(.030,.11,.035),vec3(.13,.27,.07),n2)*(.75+.5*n);vec2 f=fract(u/vec2(3.2,1.7));float gr=step(.05,f.x)*step(.08,f.y);vec3 sy=mix(vec3(.30,.33,.36),vec3(.012,.030,.075),gr);fC=mix(sy,rm,p);fR=mix(mix(.6,.16,gr),.92,p);fM=mix(.5*gr,0.,p);fE+=vec3(.35,.85,1.)*uNight*(1.-p)*gr*.10;vec2 q=fract(u/11.)-.5;fE+=vec3(1.,.93,.75)*uNight*exp(-dot(q,q)*90.)*p*1.7;}
  else if(st>21.5&&st<23.5){vec2 f=fract(u/vec2(1.1,.8));float gr=step(.06,f.x)*step(.08,f.y)*(1.-smoothstep(.2,.6,px)),k=fract(sd*23.);vec3 a=k<.5?vec3(.020,.050,.115):k<.8?vec3(.055,.16,.15):vec3(.42,.44,.45);fC=mix(a*.7,a,max(gr,smoothstep(.2,.6,px)))*(.7+.6*n);fR=k<.5?.22:.6;fM=k<.5?.5:0.;}}`;
/** tingkat Ringan: jendela digambar rata tanpa ruangan di baliknya, satu contoh derau, tanpa retak terperinci dan tanpa discard (supaya yang tertutup tidak ikut dihitung) */
const FP_R = /* glsl */`
varying vec2 vU;flat varying vec4 vS;varying vec3 vL;varying float vBk;varying float vDm;uniform sampler2D uPapan;vec3 fC,fE;float fR,fM;
${PAL}float ln(float f,float w,float a){f=min(f,1.-f);return 1.-smoothstep(w,w+a,f);}
vec3 lampu(float h){return h<.55?vec3(1.,.72,.42):h<.85?vec3(1.,.9,.72):vec3(.72,.86,1.);}
const vec3 CT[9]=vec3[9](vec3(.78,.75,.68),vec3(.7,.62,.5),vec3(.62,.68,.62),vec3(.8,.78,.76),vec3(.72,.55,.42),vec3(.55,.62,.68),vec3(.74,.7,.52),vec3(.66,.5,.48),vec3(.6,.59,.57));
vec3 cat(float s){return CT[int(clamp(s*9.,0.,8.))];}
const vec3 DP[6]=vec3[6](vec3(.60,.040,.030),vec3(.025,.12,.46),vec3(.025,.26,.09),vec3(.88,.56,.03),vec3(.80,.23,.025),vec3(.025,.32,.32));
/* jendela: b petak, w setengah ukuran, c pusat di petak, wn warna kusen; mengisi fC dan fE */
void jendela(vec2 u,vec2 b,vec2 w,vec2 c,float px,float sd,float nyalaP,vec3 kusen){vec2 g=u/b,id=floor(g),p=(g-id-c)*b,o=w-abs(p);float e=min(o.x,o.y),fd=smoothstep(.3,1.1,px/b.x),rata=4.*w.x*w.y/(b.x*b.y),k=mix(smoothstep(-px,px,e),rata,fd),bg=k*(1.-smoothstep(.06,.06+px,min(e,abs(p.x))))*(1.-fd),h=h21(id+sd*77.),on=mix(step(h,nyalaP),nyalaP,fd);
  float y=clamp((p.y+w.y)/(2.*w.y),0.,1.);vec3 lk=mix(uHor*.42,uZen*.55,y)*(.55+.45*fract(h*7.))*(1.-.45*smoothstep(.72,1.,y)*(1.-fd));
  fC=mix(fC,vec3(.045,.055,.065),k);fC=mix(fC,kusen,bg);fE+=(k-bg)*(lk*.42*(1.-uNight*.7)+lampu(h21(id+5.))*on*(.03+uNight*.62));fR=mix(fR,.25,k);}
void fasad(){float st=floor(vS.x+.5),sd=floor(vS.y+.5)/255.,H=vS.z*2.;vec2 u=vU;float px=max(length(dFdx(u)),length(dFdy(u)))+1e-4,nz=texture2D(uNoise,u*.043+sd).r;fC=vec3(.5);fE=vec3(0.);fR=.86;fM=0.;
  if(st<8.5){float kaki=1.-.30*exp(-max(u.y,0.)*1.1);
    if(st<.5){vec3 tn=fract(sd*7.)<.35?vec3(.22,.405,.59):fract(sd*7.)<.6?vec3(.19,.38,.42):fract(sd*7.)<.85?vec3(.36,.42,.49):vec3(.52,.385,.30);vec2 g=u/vec2(1.56,3.9),id=floor(g),f=g-id;float a=px/1.56,fd=smoothstep(.3,1.1,a),sp=mix(1.-smoothstep(.22,.22+a*.5,f.y),.24,fd),m=ln(f.x,.03,a*.7)*(1.-fd*.6);
      vec2 rm=vec2(floor(g.x/3.),id.y);float h=h21(rm+sd*57.),on=mix(step(h,.16+.26*h11(id.y+sd*31.)),.28,fd);vec3 N=normalize(cross(dFdx(vWPos),dFdy(vWPos))),V=normalize(vWPos-cameraPosition),R=reflect(V,N);float fr=.30+.55*pow(1.-abs(dot(V,N)),3.);
      vec3 lk=mix(uHor*.55,uZen,smoothstep(-.12,.5,R.y))+uFogSun*pow(max(dot(R,uSunDir),0.),14.)*uSunVis*.8;fC=mix(tn*.16,tn*.42,sp)*(.8+.3*h21(id+sd*91.));fC=mix(fC,vec3(.10),m*.8);fE=lk*(tn*.55+.35)*fr*(1.-.65*sp)*(1.-.7*m)+lampu(h21(rm+3.))*on*(.35+.65*f.y)*(1.-sp)*(1.-m)*uNight*1.1;fR=.4;
      if(uNight>.02&&H>62.){float wm=fract(sd*43.);vec3 lc=wm<.22?vec3(1.,.30,.10):wm<.44?vec3(.15,.55,1.):wm<.62?vec3(1.,.78,.42):wm<.78?vec3(.75,.25,1.):vec3(.2,1.,.75);fE+=lc*(step(H-u.y,1.1+px)*2.2+step(.66,fract(sd*21.))*ln(fract(u.x/11.7),.018,px*.1)*step(6.,u.y)*1.3)*uNight;}}
    else if(st<1.5){vec3 wc=mix(cat(sd),vec3(.66,.65,.62),.6)*(.74+.36*nz)*kaki;bool bd=fract(sd*5.)<.45;fC=wc;jendela(u,vec2(3.2,3.6),bd?vec2(1.56,.95):vec2(1.08,1.02),vec2(.5,.56),px,sd,.34,vec3(.34));}
    else if(st<2.5){vec3 wc=mix(vec3(.80,.77,.71),cat(sd),.35)*(.80+.28*nz)*kaki;float co=mod(floor(u.x/4.2)+floor(sd*7.),3.);bool ac=co<1.;fC=ac?mix(wc,cat(fract(sd*3.7)),.75)*(.8+.3*nz):wc;jendela(u,vec2(4.2,3.3),ac?vec2(.95,.82):vec2(1.52,1.30),vec2(.5,ac?.55:.46),px,sd,.4,vec3(.72));if(!ac){float y=fract(u.y/3.3)*3.3;fC=mix(fC,wc*.62,step(y,1.05)*step(abs(fract(u.x/4.2)-.5),.38)*.8*(1.-smoothstep(.3,1.1,px)));fE*=1.-.6*step(y,1.05);}}
    else if(st<3.5){vec3 wc=cat(fract(sd*13.7))*(.78+.30*nz)*kaki;fC=wc;vec2 id=floor(u/vec2(2.7,3.2));float h=h21(id+sd*77.);if(id.y<.5&&h<.3){vec2 p=vec2((fract(u.x/2.7)-.5)*2.7,u.y-1.08);float d=smoothstep(-px,px,min(.48-abs(p.x),1.06-abs(p.y)));fC=mix(fC,fract(sd*41.)<.5?vec3(.33,.20,.11):vec3(.18,.30,.24),d);}else if(h>.42)jendela(u,vec2(2.7,3.2),vec2(.68,.66),vec2(.5,.53),px,sd,.72,vec3(.78,.77,.74));}
    else if(st<4.5){float un=floor(u.x/4.6),lx=u.x-un*4.6,hu=h21(vec2(un,7.)+sd*31.);vec3 uc=mix(cat(fract(sd*11.3)),cat(hu),.55)*(.76+.34*nz)*kaki;fC=uc;
      if(u.y<3.25){float d=smoothstep(-px,px,min(2.02-abs(lx-2.3),1.42-abs(u.y-1.48)));if(hu<.55){float sl=fract(u.y*9.);fC=mix(fC,(hu<.2?vec3(.44,.46,.48):hu<.38?vec3(.20,.31,.42):vec3(.36,.36,.33))*mix(.72+.36*sl,.9,smoothstep(.03,.12,px)),d);}else{fC=mix(fC,vec3(.10,.10,.11),d);fE+=d*vec3(1.,.93,.8)*(.05+uNight*.55)*(.6+.4*h21(floor(u*2.)));}}
      else if(u.y<4.4){float b=step(.25,lx)*step(lx,4.35)*step(3.38,u.y)*step(u.y,4.30)*step(hu,.86);vec3 pc=DP[int(fract(hu*9.7)*6.)];if(b>.5&&px<.25){float n=floor(fract(hu*37.)*28.);vec2 q=clamp((vec2(lx,u.y)-vec2(.25,3.38))/vec2(4.1,.92),.006,.994);vec3 a=textureLod(uPapan,vec2(mod(n,4.)*.25,.296875+floor(n/4.)*.1)+q*vec2(.25,.1),log2(max(px*60.,1.))).rgb;pc=mix(pc,vec3(.95),a.r);}fC=mix(fC,pc,b);fE+=pc*b*uNight*.85;}
      else jendela(vec2(u.x,u.y-4.4),vec2(2.3,3.4),vec2(.74,.80),vec2(.5),px,sd,.4,vec3(.62));}
    else if(st<5.5){fC=mix(vec3(.72,.72,.71),cat(sd),.3)*(.82+.2*nz)*(1.-.3*ln(fract(u.y/1.5),.025,px)*(1.-smoothstep(.3,1.,px)));float gl=1.-smoothstep(5.,5.+px,u.y);fC=mix(fC,vec3(.08),gl);fE=gl*vec3(1.,.93,.8)*(.08+uNight*.6)*(.6+.4*h21(floor(u/vec2(2.,5.))));vec2 sc=vec2(mod(u.x-14.-sd*20.,58.)-9.,u.y-H*.55);float scr=step(abs(sc.x),8.)*step(abs(sc.y),min(H*.27,5.));fC=mix(fC,vec3(.02),scr);fE=mix(fE,mix(vec3(.09,.16,.30),vec3(.80,.62,.30),.5+.5*sin(sc.x*.4+sc.y*.3+uTime*.4))*mix(.55,1.5,uNight),scr);}
    else if(st<6.5){fC=vec3(.83,.81,.76)*(.82+.24*nz)*kaki;fC*=1.+.14*ln(fract(u.x/3.),.07,px/3.);jendela(u,vec2(3.,3.8),vec2(.72,1.12),vec2(.5,.52),px,sd,.45,vec3(.80,.78,.72));}
    else if(st<7.5){vec2 f=fract(u/vec2(3.6,4.6)),q=vec2(abs(f.x-.5),f.y-.55);float a=px/3.6,ar=(1.-smoothstep(0.,a*1.5,max(q.x-.24,q.y>0.?length(vec2(q.x,q.y*1.2))-.24:-1.)))*smoothstep(.08,.08+a,f.y);fC=mix(vec3(.88,.88,.84)*(.88+.16*nz),vec3(.12,.24,.2),ar);fC=mix(fC,vec3(.16,.42,.32),ln(f.y,.03,a)*.8);fE=vec3(1.,.9,.65)*uNight*(ar*.8+.08);}
    else{fC=mix(vec3(.55,.57,.6),cat(sd),.4)*(.8+.3*nz);fR=.45;fM=.5;}
    if(st>2.5&&uNight>.02)fE+=vec3(1.,.62,.32)*uNight*fC*exp(-u.y*.16)*.34;else if(uNight>.02&&H>26.)fE+=vec3(1.,.72,.44)*exp(-u.y*.07)*.30*uNight*step(.5,fract(sd*43.))*(.12+fC*.9);}
  else if(st<11.5)fC=vec3(.41,.40,.38)*(.68+.52*nz);
  else if(st<12.5){fC=vec3(.86,.84,.8)*(.88+.18*nz);fR=.35;fE=vec3(1.,.93,.8)*uNight*.3;}
  else if(st<13.5){fC=vec3(1.,.66,.22)*(.9+.2*nz);fM=1.;fR=.28;fE=vec3(1.,.55,.12)*uNight*.8;}
  else if(st<14.5)fC=vec3(.56,.55,.52)*(.74+.45*nz);
  else if(st<15.5){float fw=mod(vS.y,128.)*1.7,la=u.y+fw,ld=abs(fract(la/3.4+.5)-.5)*3.4;fC=vec3(.105,.105,.11)*(.75+.5*nz);fC=mix(fC,vec3(.72),max(1.-smoothstep(.09,.09+px,abs(abs(u.y)-fw+.35)),(1.-smoothstep(.07,.07+px,ld))*step(.6,la)*step(la,fw*2.-.6)*step(fract(u.x/9.),.42))*.85);}
  else if(st<16.5){float ri=1.-smoothstep(.05,.05+px,abs(abs(u.y)-.72));fC=mix(vec3(.3,.27,.24)*(.6+.8*nz),vec3(.6),ri);fM=ri;fR=mix(.95,.3,ri);}
  else if(st<17.5){float k=fract(sd*5.9);fC=(k<.5?vec3(.46,.45,.43):k<.66?vec3(.34,.43,.38):k<.8?vec3(.45,.33,.28):vec3(.6,.6,.58))*(.6+.7*nz);}
  else if(st<18.5){fC=vec3(.5,.51,.52)*(.7+.4*nz);fR=.55;fM=.3;if(vL.y>62.)fE=vec3(1.,.05,.03)*uNight*step(.72,vS.w/255.)*(.25+smoothstep(.55,1.,sin(uTime*2.4+sd*30.)))*3.2;}
  else if(st<19.5){fC=vec3(.3,.24,.13)*(.7+.6*nz);fM=.85;fR=.42;}
  else if(st<20.5){float q=floor(sd*255.+.5),k=h21(floor(u*.12)+q);fC=q>4.5?vec3(.55,.56,.58):q>1.5&&q<2.5?vec3(.05,.02,.12):mix(vec3(.42,.41,.39),k<.6?vec3(.52,.045,.040):k<.84?vec3(.66,.66,.64):vec3(.30,.31,.33),.7)*(.75+.4*nz);fE=fC*uNight*.12;}
  else if(st<21.5){if(sd>.006){vec2 q=vWPos.xz-uKsr.xy;float w=fract((q.y+abs(q.x)*.35)*.10-uKsB*.25);fC=vec3(.013,.012,.017);fR=.3;fE=(mix(uKsC[1],uKsC[0],.5+.5*sin(length(q)*.21))*(.25+.4*(1.-smoothstep(0.,.36,abs(w-.5)))))*uKsr.z;}else if(uKsr.z>.001)fC=vec3(.09,.08,.11);else{fC=vec3(.10,.24,.06)*(.8+.35*step(.5,fract(u.x/11.)))*(.85+.3*nz);fE=fC*uNight*.7;}}
  else if(st<22.5){float k=fract(sd*23.);fC=(k<.55?vec3(.46,.21,.12):k<.8?vec3(.33,.17,.12):k<.93?vec3(.38,.33,.29):vec3(.2,.27,.33))*(.55+.75*nz)*mix(.75+.45*fract(u.y/.34),1.,smoothstep(.06,.2,px));}
  else if(st<23.5){float k=fract(sd*31.);fC=(k<.45?vec3(.5,.49,.47):k<.75?vec3(.42,.31,.25):k<.9?vec3(.3,.4,.45):vec3(.35,.45,.36))*(.55+.65*nz);fR=.6;}
  else{vec3 c=PAL[int(min(vS.y+.5,25.))];
    if(st<24.5){float t=uTime*.11+sd*37.,v=h21(vec2(floor(t),sd*91.));fC=vec3(.02);fE=mix(.5+.5*cos(6.283*(v+vec3(0.,.33,.67))),.5+.5*cos(6.283*(v+.28+vec3(0.,.12,.45))),.5+.5*sin(u.x*.34+uTime*.55+sin(u.y*.43)))*mix(.7,1.8,uNight);}
    else if(st>25.5&&st<26.5){fC=mix(vec3(.03,.105,.11),vec3(.05,.16,.15),nz);fR=.12;fE=vec3(.10,.55,.75)*uNight*.15;}
    else if(st>28.5&&st<29.5){fC=c*(.80+.28*nz);jendela(u,vec2(3.6,3.4),vec2(1.5,1.12),vec2(.5,.54),px,sd,.46,vec3(.16,.15,.14));fE+=vec3(1.,.68,.36)*fC*uNight*exp(-u.y*.055);}
    else if(st>34.5&&st<35.5){fC=c*.7;fE=c*(.10+uNight*3.);}
    else if(st>32.5&&st<33.5){fC=c*(.84+.26*nz);fE=c*vec3(1.,.72,.42)*uNight*(.35+1.1*exp(-vL.y*.045));}
    else if(st>36.5&&st<37.5){float b=mix(max(ln(fract(u.x/2.2),.06,px*.5),ln(fract(u.y/2.2),.06,px*.5)),.4,smoothstep(.2,.8,px));fC=mix(vec3(.12,.10,.08),c*(.8+.3*nz),b);fE=vec3(1.,.56,.24)*(1.-b)*uNight*.9+vec3(.08,.07,.055)*(1.-b)*uHor;}
    else if(st>37.5){float y=u.y/2.6,b=floor(y),q=mod(u.x,14.63),h=h21(vec2(b,floor(sd*255.+.5)));fC=(h<.20?vec3(.34,.06,.04):h<.38?vec3(.04,.11,.25):h<.50?vec3(.42,.14,.03):h<.62?vec3(.05,.20,.11):h<.74?vec3(.43,.43,.41):h<.86?vec3(.09,.10,.12):vec3(.05,.25,.29))*(.8+.35*nz)*(1.-.6*ln(y-b,.02,px))*(1.+.15*cos(q*22.6)*(1.-smoothstep(.03,.13,px)));fR=.6;fE=fC*uNight*.16;}
    else{fC=c*(.80+.30*nz);fE=c*uNight*.10;}}
  if(!gl_FrontFacing&&st<9.){fC=vec3(.36,.35,.33)*(.6+.5*nz);fE=vec3(0.);fR=.95;}
  if(vDm>.02||vBk>.01){float so=texture2D(uNoise,u*.21+sd).g,k=smoothstep(.62-.25*vDm,.66-.25*vDm,so);fC=mix(fC*(1.-.45*vDm),mix(vec3(.31,.295,.27),vec3(.47,.445,.41),nz),max(k*step(.02,vDm),vBk*.85))*(.7+.5*so);fE*=(1.-.7*vDm)*(1.-k)*(1.-vBk);fM*=1.-vBk;}
}`;
const FC = 'fasad();if(uSem>.5)semesta();diffuseColor.rgb=fC;';
const FR = 'roughnessFactor=fR;metalnessFactor=fM;', PENDEK = { fpR: FP_R, fcR: 'fasad();diffuseColor.rgb=fC;', fnR: '', feR: 'totalEmissiveRadiance+=fE*nyala(vWPos);' };
export const FNN = `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 T=q0*s1.y-q1*s0.y,Bt=q1*s0.x-q0*s1.x;float dt=max(dot(T,T),dot(Bt,Bt));if(dt>0.&&dot(fN,fN)>1e-6){float iv=inversesqrt(dt)*(s0.x*s1.y-s0.y*s1.x<0.?-1.:1.);normal=normalize(normal+(T*fN.x+Bt*fN.y)*iv);}}`;
export const FE = /* glsl */`
  fE*=nyala(vWPos);
  totalEmissiveRadiance+=fE;
  if(gW>.001 && vBk<.01 && vDm<.025 && gl_FrontFacing){
    vec3 v=normalize(vViewPosition),r=inverseTransformDirection(reflect(-v,normal),viewMatrix);
    float horizon=smoothstep(-.32,.52,r.y);
    float fresnel=pow(1.-clamp(dot(v,normal),0.,1.),3.);
    float sunset=pow(max(dot(r,uSunDir),0.),18.)*uSunVis;
    vec3 pantul=mix(uHor*.32,uZen,horizon)*vec3(.51,.84,1.1);
    pantul+=uFogSun*sunset*.43;
    totalEmissiveRadiance+=pantul*gW*(.095+.25*fresnel)*(1.-uUnder)*(uAtapP.w>.9?.25:1.);
  }`;

// kaca rangkap memantul dua kali; alfa menyimpan seberapa licin permukaannya untuk pantulan layar
export const RA = 'radiance*=1.+1.2*gW;', AK = '{float nv=clamp(dot(geometryNormal,geometryViewDir),0.,1.);vec3 q=material.specularColor+(1.-material.specularColor)*pow(1.-nv,5.);gl_FragColor.a=1.-min(.95,max(q.r,max(q.g,q.b))*(1.+1.2*gW)*(1.-smoothstep(.1,.36,material.roughness)));}';
export function panelMats(bt, far) {
  const df = far ? '#define FARM\n' : '', u = { uBT: { value: bt } }, s = { key: 'panel' + (far ? 'F' : ''), vp: df + PV, vn: 'vec3 pP=position,pN=normal;vU=uv;vS=aSty;vL=position;movePanel(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: FP + SM, fc: FC, fr: FR, fn: FNN, fe: FE, ra: RA, ak: far ? '' : AK, ...PENDEK };
  const m = std({ side: 2 }, s, u), d = depthOf({ key: s.key, vp: df + PV, vt: 'vec3 pN=normal;vU=uv;vS=aSty;movePanel(transformed,pN);' }, u); return [m, d, u.uBT];
}
export function houseMats() {
  const s = { key: 'house', vp: HV, vn: 'vec3 pP,pN;house(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: FP + SM, fc: FC, fr: FR, fn: FNN, fe: FE, ra: RA, ak: AK, ...PENDEK };
  return [std({ side: 2 }, s), depthOf({ key: 'house', vp: HV, vt: 'vec3 pN;house(transformed,pN);' })];
}
