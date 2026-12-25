// GLSL kota: gerak panel (lepas, ambruk, tumbang) + fasad prosedural semua jenis bangunan.
import { std, depthOf } from './shared.js';

export const MOVE = /* glsl */`
vec3 rax(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
void ball(inout vec3 P,inout vec3 N,vec3 c,vec3 c0,vec3 v,float t,float yg,vec3 r){
  const float g=15.;float t1=(v.y+sqrt(max(v.y*v.y+2.*g*max(c0.y-yg,0.),0.)))/g;float ta=min(t,t1);vec3 q=c0+v*ta;q.y-=.5*g*ta*ta;
  if(t>t1){float b=min(t-t1,1.);float vy=min(g*t1-v.y,24.)*.2;q.xz+=v.xz*.32*b*(1.-b*.5);q.y=max(yg,yg+vy*b-.5*g*b*b);}
  vec3 ax=normalize(r-.5+vec3(.001,.002,.003));float a=(1.2+r.y*4.5)*min(t,t1+.35)*(r.z>.5?1.:-1.);P=q+rax(P-c,ax,a);N=rax(N,ax,a);}
`;
const PV = /* glsl */`
attribute vec3 aCtr;attribute vec4 aSty;attribute float aBld;attribute vec4 aRel;uniform highp sampler2D uBT;
varying vec2 vU;varying vec4 vS;varying vec3 vL;varying float vBk;
${MOVE}
void movePanel(inout vec3 P,inout vec3 N){
  vec3 r=h33(aCtr*1.37+aSty.w);vec4 A=vec4(0.),B=vec4(0.);
  if(aBld>=0.){int k=int(aBld+.5)*2;A=texelFetch(uBT,ivec2(k%256,k/256),0);B=texelFetch(uBT,ivec2((k+1)%256,(k+1)/256),0);}
  #ifdef FARM
  if(A.w>.5){P=vec3(0.,-50.,0.);return;}
  #endif
  float tr=aRel.x>0.?uTime-aRel.x:-1.;vBk=0.;
  bool col=A.x>0.&&uTime>A.x;
  if(tr>0.&&!(col&&aRel.x>A.x)){vBk=1.;ball(P,N,aCtr,aCtr,aRel.yzw*(.55+.9*r.z)+(r-.5)*3.,tr,.1+r.y*.9,r);}
  else if(col){float t=uTime-A.x,h=max(aCtr.y-B.w,0.);vec2 o=aCtr.xz-B.xy;float pile=min(B.z*.055,8.);vec2 D=vec2(cos(A.y),sin(A.y));
    if(A.z<1.5){t=max(0.,t-.3*r.x);float th=sqrt(2.*h/9.);
      if(t<th){float dr=4.5*t*t;P.xz+=D*min(dr/max(B.z,1.),1.)*h*.16+(r.xz-.5)*min(t,2.)*.7;P.y-=dr;vBk=min(t,1.)*.6;}
      else{vec2 od=normalize(o+(r.xz-.5)*9.+.01);vec3 v=vec3(od.x,0.,od.y)*(1.5+r.x*r.x*15.*min(1.,B.z/70.));v.y=1.+r.z*7.;float yg=.15+r.y*pile;ball(P,N,aCtr,vec3(aCtr.x+D.x*h*.16,yg,aCtr.z+D.y*h*.16),v,t-th,yg*mix(1.,.3,r.x*r.x),r);vBk=1.;}
    }else{float T=2.8+B.z*.02,s=dot(o,D);float hit=min(atan(max(h,.01),s),1.5708);float th=T*pow(hit/1.5708,1./2.4);vec2 Q=vec2(-D.y,D.x);
      if(h<B.z*.05){vec3 v=vec3((r.x-.5)*14.,2.+r.y*7.,(r.z-.5)*14.);ball(P,N,aCtr,aCtr,v,t,.1+r.y*2.,r);vBk=1.;}
      else if(t<th){float a=1.5708*pow(t/T,2.4),c=cos(a),n=sin(a);vec2 w=P.xz-B.xy;float sp=dot(w,D),q=dot(w,Q),hp=P.y-B.w;P.xz=B.xy+D*(sp*c+hp*n)+Q*q;P.y=B.w+hp*c-sp*n;float ns=dot(N.xz,D),nq=dot(N.xz,Q),ny=N.y;N.xz=D*(ns*c+ny*n)+Q*nq;N.y=ny*c-ns*n;}
      else{vec2 l=B.xy+D*(s*cos(hit)+h*sin(hit))+Q*dot(o,Q);vec3 v=vec3(D.x,0.,D.y)*(1.+r.x*12.)+vec3(Q.x,0.,Q.y)*(r.z-.5)*14.;v.y=1.5+r.y*8.;float yg=.15+r.y*4.;ball(P,N,aCtr,vec3(l.x,yg,l.y),v,t-th,yg*.7,r);vBk=1.;}
    }}
}`;
const HV = /* glsl */`
attribute vec4 iA,iB,aV;attribute vec2 iT;varying vec2 vU;varying vec4 vS;varying vec3 vL;varying float vBk;
${MOVE}
void house(out vec3 P,out vec3 N){
  float w=iA.z,d=iA.w,h=iB.y,sd=iB.w,st=iB.z,rk=fract(sd*17.31),f=aV.w;
  float rh=(st==3.&&rk<.87||st==4.&&rk<.42||st==6.&&rk<.8||st==7.)?min(w,d)*mix(.2,.33,fract(sd*7.7)):0.;float ov=rh>0.?.55:0.,k=mix(.35,1.,step(.4,fract(sd*3.3)));
  vec3 c;float kind=st;bool L=w>d;
  if(f<3.5){P=vec3(aV.x*w,aV.y*h,aV.z*d);N=f<.5?vec3(1,0,0):f<1.5?vec3(-1,0,0):f<2.5?vec3(0,0,1):vec3(0,0,-1);c=vec3(N.x*w*.5,h*.5,N.z*d*.5);vU=vec2((f<1.5?P.z*N.x:P.x*N.z)+(f<1.5?d:w)*.5,P.y);}
  else{float sx=f<4.5?1.:f<5.5?-1.:0.,sz=f>5.5?(f<6.5?1.:-1.):0.;float hw=(w+2.*ov)*.5,hd=(d+2.*ov)*.5;vec3 e=vec3(aV.x*2.*hw,h-rh*.06,aV.z*2.*hd);
    vec3 g=L?vec3(aV.x*2.*(hw-hd*k),h+rh,0.):vec3(0.,h+rh,aV.z*2.*(hd-hw*k));P=aV.y>1.5?g:e;
    float run=L?(sx!=0.?hd*k:hd):(sz!=0.?hw*k:hw);N=normalize(vec3(sx*rh,max(run,.1),sz*rh));c=vec3(sx*hw*.6,h+rh*.4,sz*hd*.6);
    float sl=length(vec2(run,rh))/max(run,.1);vU=vec2(sx!=0.?P.z:P.x,(sx!=0.?hw-abs(P.x):hd-abs(P.z))*sl);kind=rh>0.?(rk<(st==3.?.6:.25)||st>5.5?22.:23.):17.;}
  vS=vec4(kind,sd*255.,h*.5,fract(sd*91.7)*255.);vBk=0.;
  if(iT.x>0.&&uTime>iT.x){float t=uTime-iT.x;vec3 r=h33(vec3(iA.xy,f*7.)+sd*50.);float ca=cos(iB.x),sa=sin(iB.x);vec2 D=vec2(cos(iT.y),sin(iT.y));D=vec2(D.x*ca+D.y*sa,-D.x*sa+D.y*ca);
    vec3 v=N*(1.5+r.x*4.)+vec3(D.x,0.,D.y)*(2.+r.y*7.);v.y=f<3.5?r.y*3.:2.+r.z*6.;ball(P,N,c,c,v,t,.12+r.z*.5,r);vBk=1.;}
  float ca=cos(iB.x),sa=sin(iB.x);P.xz=vec2(P.x*ca-P.z*sa,P.x*sa+P.z*ca)+iA.xy;N.xz=vec2(N.x*ca-N.z*sa,N.x*sa+N.z*ca);
}`;

const FP = /* glsl */`
varying vec2 vU;varying vec4 vS;varying vec3 vL;varying float vBk;
vec3 fC,fE;float fR,fM;vec2 fN;
float ln(float f,float w,float a){f=min(f,1.-f);return 1.-smoothstep(w,w+a,f);}
vec3 lampu(float h){return h<.55?vec3(1.,.72,.42):h<.85?vec3(1.,.9,.72):vec3(.72,.86,1.);}
vec3 cat(float s){float k=floor(s*9.);return k<1.?vec3(.78,.75,.68):k<2.?vec3(.7,.62,.5):k<3.?vec3(.62,.68,.62):k<4.?vec3(.8,.78,.76):k<5.?vec3(.72,.55,.42):k<6.?vec3(.55,.62,.68):k<7.?vec3(.74,.7,.52):k<8.?vec3(.66,.5,.48):vec3(.6,.59,.57);}
void fasad(){
  float st=floor(vS.x+.5),sd=vS.y/255.,rn=vS.w/255.,H=vS.z*2.;vec2 u=vU;float px=max(length(dFdx(u)),length(dFdy(u)))+1e-4;
  fC=vec3(.5);fE=vec3(0.);fR=.8;fM=0.;fN=vec2(0.);float nz=texture2D(uNoise,u*.043+sd).r,st2=texture2D(uNoise,vec2(u.x*.09+sd,u.y*.006)).g;
  if(st<.5){ // kaca
    float md=floor(sd*3.99);vec3 tn=fract(sd*7.)<.35?vec3(.30,.44,.54):fract(sd*7.)<.6?vec3(.26,.40,.40):fract(sd*7.)<.85?vec3(.42,.45,.48):vec3(.50,.42,.34);
    vec2 g=vec2(u.x/1.56,u.y/3.9),id=floor(g),f=fract(g);float a=px/1.56,fd=smoothstep(.3,1.1,a);float m=ln(f.x,.03,a*.7),sp=1.-smoothstep(md==1.?.36:.2,(md==1.?.36:.2)+a*.5,f.y);
    float fin=md==2.?ln(fract(u.x/4.68),.045,a*.4):0.;vec3 gl=tn*(.78+.3*h21(id+sd*91.));vec3 sc=md==1.?vec3(.62,.63,.63):tn*.35;
    fC=mix(gl,sc,sp);fM=mix(.92,md==1.?.35:.75,sp);fR=mix(.07,.36,sp);fC=mix(fC,vec3(.12),m*.8);fR=mix(fR,.4,m);fC=mix(fC,vec3(.7,.7,.69),fin);fM=mix(fM,.2,fin);fR=mix(fR,.45,fin);
    fC=mix(fC,mix(gl,sc,md==1.?.4:.22)*.92,fd);fM=mix(fM,md==1.?.7:.85,fd);fR=mix(fR,.2,fd);fN=(h22(id+sd*13.)-.5)*.022*(1.-fd);
    vec2 rm=vec2(floor(g.x/3.),id.y);float h=h21(rm+sd*57.),on=step(h,.16+.26*h11(id.y+sd*31.));float in_=(.35+.65*f.y)*(1.-sp)*(1.-m);fE=lampu(h21(rm+3.))*mix(on*in_*(.5+h21(id)*.6),.17,fd)*uNight*1.5;
    if(md==3.&&H>70.)fE+=vec3(.1,.7,1.)*uNight*ln(fract(u.x/9.36),.02,a*.3)*1.4;
    if(u.y<5.){fC=mix(fC,vec3(.35,.33,.3),.4);fE+=vec3(1.,.8,.55)*uNight*.7*(1.-m);}
  }else if(st<1.5){ // kantor beton
    vec2 bay=vec2(3.2,3.6);vec2 g=u/bay,id=floor(g),f=fract(g);float a=px/3.;float fd=smoothstep(.35,1.2,a);vec3 wc=mix(cat(sd),vec3(.66,.65,.62),.6)*(.72+.45*nz);bool band=fract(sd*5.)<.45;
    vec2 q=abs(f-vec2(.5,.56));float wn=band?1.-smoothstep(.27,.27+a,q.y):(1.-smoothstep(.34,.34+a,q.x))*(1.-smoothstep(.29,.29+a,q.y));float mu=ln(fract(f.x*2.),.03,a*2.);wn*=1.-mu*.8;
    fC=mix(wc,vec3(.17,.22,.25)*(.7+.6*h21(id+sd*9.)),wn);fM=.7*wn;fR=mix(.82,.1,wn);float ed=(1.-smoothstep(.27,.33,q.y))-(1.-smoothstep(.2,.27,q.y));fN.y=(f.y>.56?-1.:1.)*ed*.25*(1.-fd);
    fC=mix(fC,mix(wc,vec3(.2,.24,.26),band?.5:.36),fd);fM=mix(fM,.25,fd);fR=mix(fR,.55,fd);float h=h21(id+sd*77.);fE=lampu(h21(id+5.))*mix(step(h,.26)*wn*(.4+.6*f.y),.09,fd)*uNight*1.25;fC*=.8+.3*st2;
  }else if(st<2.5){ // apartemen berbalkon
    vec2 g=vec2(u.x/4.2,u.y/3.3),id=floor(g),f=fract(g);float a=px/3.3,fd=smoothstep(.3,1.1,a);vec3 wc=mix(vec3(.80,.77,.71),cat(sd),.35)*(.8+.3*nz);float co=mod(id.x+floor(sd*7.),3.);bool ac=co<1.;vec3 wa=ac?mix(wc,cat(fract(sd*3.7)),.75):wc;
    float bx=(1.-smoothstep(.36,.36+a,abs(f.x-.5)));float by=smoothstep(.05,.05+a,f.y)*(1.-smoothstep(.84,.84+a,f.y));float bl=bx*by*(ac?0.:1.);float rl=bl*(1.-smoothstep(.36,.36+a,f.y));float bar=ln(fract(u.x*5.),.18,px*5.);
    float w2=ac?(1.-smoothstep(.2,.2+a,abs(f.x-.5)))*(1.-smoothstep(.22,.22+a,abs(f.y-.55))):0.;fC=mix(wa,vec3(.13,.13,.14),bl*.85);fC=mix(fC,vec3(.72,.71,.68)*(.4+.6*bar),rl*.8);fC=mix(fC,vec3(.16,.2,.23),w2);fR=mix(.85,.15,w2);fM=w2*.6;
    fC*=.78+.34*st2;fC=mix(fC,mix(wc*.72,wa*.7,.4),fd);float h=h21(id+sd*37.);fE=lampu(h21(id+9.)*.8)*mix(step(h,.33)*max(bl*(1.-rl*.7),w2)*.8,.1,fd)*uNight*1.1;fN.y=(bl>.1&&f.y>.75)?-.3*(1.-fd):0.;
  }else if(st<3.5){ // rumah
    float a=px/3.;vec3 wc=cat(fract(sd*13.7))*(.7+.45*nz);wc=mix(wc,wc*vec3(.62,.58,.52),smoothstep(1.4,.0,u.y)*.7+st2*.25);float fl=floor(u.y/3.2);vec2 g=vec2(u.x/2.7,u.y/3.2),id=floor(g),f=fract(g);float h=h21(id+sd*71.+vS.w);
    float wn=step(.35,h)*(1.-smoothstep(.24,.24+a,abs(f.x-.5)))*(1.-smoothstep(.2,.2+a,abs(f.y-.55)));float dr=(1.-step(.35,h))*(1.-step(1.,id.y))*(1.-smoothstep(.17,.17+a,abs(f.x-.5)))*(1.-smoothstep(.68,.68+a,f.y));float fr=wn*ln(clamp((f.x-.26)/.48*2.,0.,2.)-floor(clamp((f.x-.26)/.48*2.,0.,1.99)),.08,a*4.);
    fC=mix(wc,vec3(.1,.12,.13),wn);fR=mix(.9,.2,wn);fC=mix(fC,vec3(.5,.42,.33),fr);fC=mix(fC,mix(vec3(.25,.15,.09),vec3(.2,.3,.32),step(.5,rn)),dr);float fd=smoothstep(.4,1.3,a);fC=mix(fC,wc*.82,fd);fE=vec3(1.,.72,.4)*uNight*mix((wn*(1.-fr)*step(h,.8)+dr*.25)*.75,.1,fd);
  }else if(st<4.5){ // ruko
    float a=px/3.;vec3 wc=cat(fract(sd*11.3))*(.72+.4*nz);float un=floor(u.x/4.6);vec2 f=vec2(fract(u.x/4.6),u.y);float hu=h21(vec2(un,sd*99.));vec3 uc=mix(wc,cat(hu),.55);fC=uc;float gr=1.-smoothstep(3.1,3.1+px,u.y);
    float ro=gr*(1.-smoothstep(.44,.44+a,abs(f.x-.5)));vec3 rc=hu<.4?vec3(.42,.44,.46):hu<.7?vec3(.2,.3,.42):vec3(.12,.12,.12);fC=mix(fC,rc*(.75+.35*step(.5,fract(u.y*5.))*(1.-smoothstep(.05,.2,px))),ro);
    float sg=smoothstep(3.2,3.2+px,u.y)*(1.-smoothstep(4.3,4.3+px,u.y));vec3 sc=.5+.5*cos(6.28*(hu*3.+vec3(0.,.33,.67)));sc=mix(vec3(dot(sc,vec3(.33))),sc,.55);sc=mix(sc,vec3(.62,.12,.08),step(.6,hu)*.7);float ga=step(.5,texture2D(uNoise,vec2(u.x*.6,floor(u.y*6.)*.31+hu)).b);fC=mix(fC,mix(sc*.75,vec3(.92),ga*step(3.5,u.y)*step(u.y,4.05)*.7),sg*step(.25,hu));
    float up=step(4.3,u.y);vec2 g=vec2(u.x/2.3,(u.y-4.3)/3.4),id=floor(g),q=fract(g);float wn=up*(1.-smoothstep(.33,.33+a,abs(q.x-.5)))*(1.-smoothstep(.24,.24+a,abs(q.y-.5)));fC=mix(fC,vec3(.13,.16,.18),wn);fR=mix(.85,.15,wn);fM=wn*.5;
    float ac=up*step(.6,h21(id+3.))*(1.-smoothstep(.12,.12+a,abs(q.x-.78)))*(1.-smoothstep(.1,.1+a,abs(q.y-.12)));fC=mix(fC,vec3(.75),ac);fC*=.75+.35*st2;float fd=smoothstep(.45,1.4,a);fC=mix(fC,uc*.72,fd*.8);
    fE=uNight*(sc*sg*step(.25,hu)*(.7+.6*ga)+vec3(1.,.85,.6)*ro*step(.62,hu)*.9+lampu(h21(id))*wn*step(h21(id+7.),.4)*.9)*mix(1.,.45,fd);
  }else if(st<5.5){ // mal
    vec2 g=u/vec2(3.,1.5),f=fract(g),id=floor(g);float a=px/1.5;vec3 wc=mix(vec3(.72,.72,.71),cat(sd),.3);fC=wc*(.86+.16*h21(id+sd))*(1.-.35*max(ln(f.x,.012,a*.5),ln(f.y,.025,a))*(1.-smoothstep(.3,1.,a)));fR=.42;fM=.35;
    float gl=1.-smoothstep(5.,5.+px,u.y);float m=ln(fract(u.x/2.),.03,px*.5);fC=mix(fC,vec3(.16,.2,.22),gl*(1.-m));fR=mix(fR,.08,gl);fM=mix(fM,.8,gl);
    vec2 sc=vec2(u.x-14.-sd*20.,u.y-H*.55);sc.x=mod(sc.x,58.)-9.;float scr=(1.-step(8.,abs(sc.x)))*(1.-step(min(H*.27,5.),abs(sc.y)));float vt=floor(uTime*.11+sd*9.);vec2 vq=sc*.34+vec2(uTime*.12,0.);float vk=mod(vt,3.);vec3 va=vk<.5?vec3(.09,.16,.30):vk<1.5?vec3(.34,.10,.07):vec3(.08,.22,.17);vec3 vb=vk<.5?vec3(.80,.62,.30):vk<1.5?vec3(.85,.74,.55):vec3(.75,.70,.50);vec2 vf=fract(vq)-.5;float vp=mod(vt,2.)<.5?smoothstep(.04,-.04,abs(length(abs(vf)-.25)-.17)-.05):smoothstep(.3,.36,abs(fract(vq.x+vq.y*.8+.14*sin(vq.y*7.))-.5)*1.2);vec3 vd=mix(va,vb,vp*(1.-smoothstep(.2,1.4,px*.34)*.6))*(.8+.35*sin(sc.y*.3+uTime*.4));float dt=smoothstep(.2,.1,px)*.5;vd*=1.-dt+dt*2.*step(.3,fract(u.x*4.))*step(.3,fract(u.y*4.));
    fC=mix(fC,vec3(.02),scr);fE=scr*vd*mix(.55,1.5,uNight)+vec3(1.,.86,.66)*gl*(1.-m)*uNight*1.1;fR=mix(fR,.3,scr);
  }else if(st<6.5){ // institusi
    vec2 g=vec2(u.x/3.,u.y/3.8),id=floor(g),f=fract(g);float a=px/3.;vec3 wc=vec3(.83,.81,.76)*(.82+.24*nz);float co=ln(f.x,.07,a);float wn=(1.-smoothstep(.2,.2+a,abs(f.x-.5)))*(1.-smoothstep(.3,.3+a,abs(f.y-.5)));float fr=wn*max(ln(fract(f.x*5.),.1,a*5.),0.);fC=mix(wc*.88,wc*1.08,co);fC=mix(fC,vec3(.14,.17,.18),wn);fC=mix(fC,vec3(.75,.73,.68),fr*.7);fR=mix(.8,.2,wn);
    fC*=.8+.28*st2;float fd=smoothstep(.4,1.3,a);fC=mix(fC,wc*.74,fd);fE=vec3(1.,.82,.55)*uNight*mix(wn*step(h21(id+sd),.45)*.8,.12,fd);
  }else if(st<7.5){ // rumah ibadah
    vec2 g=vec2(u.x/3.6,u.y/4.6),f=fract(g);float a=px/3.6;vec3 wc=vec3(.88,.88,.84)*(.88+.16*nz);vec2 q=vec2(abs(f.x-.5),f.y-.55);float ar=1.-smoothstep(.0,a*1.5,max(q.x-.24,q.y>0.?length(vec2(q.x,q.y*1.2))-.24:-1.));ar*=smoothstep(.08,.08+a,f.y);fC=mix(wc,vec3(.12,.24,.2),ar);float li=ln(fract(u.y/4.6),.03,a);fC=mix(fC,vec3(.16,.42,.32),li*.8);fR=mix(.55,.2,ar);fE=vec3(1.,.9,.65)*uNight*(ar*.8+.08);
  }else if(st<8.5){fC=mix(vec3(.55,.57,.6),cat(sd),.4)*(.85+.2*step(.5,fract(u.x*1.6)))*(.8+.3*nz);fR=.45;fM=.5;}
  else if(st<10.5){vec2 f=fract(u/vec2(3.,3.6));fC=vec3(.42,.41,.39)*(.7+.5*nz);float d=(1.-step(.18,abs(f.x-.5)))*(1.-step(.62,f.y));fC=mix(fC,vec3(.1),d);fR=.92;}
  else if(st<11.5){fC=vec3(.4,.39,.37)*(.65+.55*nz);float b=ln(fract(u.x/4.),.05,px*.3)+ln(fract(u.y/4.),.05,px*.3);fC*=1.-.3*clamp(b,0.,1.);fR=.95;fE=vec3(1.,.8,.5)*uNight*.1*step(.5,rn);}
  else if(st<12.5){vec2 f=fract(u/vec2(2.4,3.2));fC=vec3(.86,.84,.8)*(.88+.18*nz);fC*=1.-.22*max(ln(f.x,.012,px*.4),ln(f.y,.01,px*.3));fR=.32;fE=vec3(1.,.93,.8)*uNight*.32;}
  else if(st<13.5){fC=vec3(1.,.66,.22)*(.9+.2*nz);fM=1.;fR=.24;fN=(vec2(nz,st2)-.5)*.5;fE=vec3(1.,.55,.12)*uNight*.8;}
  else if(st<14.5){fC=vec3(.56,.55,.52)*(.7+.45*nz)*(.72+.4*st2);fC*=1.-.25*ln(fract(u.x/8.),.006,px*.12);fR=.9;}
  else if(st<15.5){float fw=mod(vS.y,128.)*3.4*.5,ac=abs(u.y);fC=vec3(.105,.105,.11)*(.75+.5*nz);float e=1.-smoothstep(.09,.09+px,abs(ac-fw+.35));float la=u.y+fw;float ld=abs(fract(la/3.4+.5)-.5)*3.4;float mk=(1.-smoothstep(.07,.07+px,ld))*step(.6,la)*step(la,fw*2.-.6)*step(fract(u.x/9.),.42);fC=mix(fC,vec3(.72),max(e,mk)*.85);fR=mix(.86,.2,uWet*.8);}
  else if(st<16.5){float ac=abs(abs(u.y)-.72);float ri=1.-smoothstep(.05,.05+px,ac);fC=vec3(.3,.27,.24)*(.6+.8*h21(floor(u*7.)));float sl=step(fract(u.x/.65),.38)*(1.-step(1.2,abs(u.y)))*(1.-smoothstep(.1,.4,px));fC=mix(fC,vec3(.45,.44,.42),sl);fC=mix(fC,vec3(.6),ri);fM=ri;fR=mix(.95,.25,ri);}
  else if(st<17.5){float k=fract(sd*5.9);vec3 b=k<.5?vec3(.46,.45,.43):k<.66?vec3(.34,.43,.38):k<.8?vec3(.45,.33,.28):vec3(.6,.6,.58);fC=b*(.6+.7*nz)*(1.-.14*max(ln(fract(u.x/6.),.01,px*.2),ln(fract(u.y/6.),.01,px*.2)));fR=mix(.92,.3,uWet*step(.55,nz));}
  else if(st<18.5){fC=vec3(.5,.51,.52)*(.7+.4*nz)*(.75+.25*step(.45,fract(u.y*3.)));fR=.55;fM=.4;fE=vec3(1.,.08,.04)*uNight*step(.93,rn)*step(1.,fract(uTime*.5)+.4)*2.;}
  else if(st<19.5){fC=vec3(.3,.24,.13)*(.7+.6*nz);fM=.85;fR=.42;}
  else if(st<20.5){vec2 f=fract(u/vec2(.6,.8));float r=step(.12,f.x)*step(.3,f.y);fC=mix(vec3(.45),mix(vec3(.62,.07,.06),vec3(.75),step(.8,fract(floor(u.x/9.)*.37+sd))),mix(r,.7,smoothstep(.2,.7,px)));fR=.6;fE=fC*uNight*.25;}
  else if(st<21.5){fC=vec3(.10,.24,.06)*(.8+.35*step(.5,fract(u.x/11.)))*(.85+.3*nz);fR=.9;fE=fC*uNight*.7;}
  else if(st<22.5){ // genteng tanah liat
    float k=fract(sd*23.);vec3 b=k<.55?vec3(.46,.21,.12):k<.8?vec3(.33,.17,.12):k<.93?vec3(.38,.33,.29):vec3(.2,.27,.33);float a=smoothstep(.12,.3,px);float r=fract(u.y/.34),c=fract(u.x/.27);fC=b*(.5+.75*nz+.2*st2)*(.85+.3*h21(floor(u/vec2(.27,.34)))*(1.-a));fC*=mix(.7+.5*r,1.,a);fN=vec2(cos(c*6.28)*.35,-.2)*(1.-a);fR=.82;}
  else{float k=fract(sd*31.);vec3 b=k<.45?vec3(.5,.49,.47):k<.75?vec3(.42,.31,.25):k<.9?vec3(.3,.4,.45):vec3(.35,.45,.36);float a=smoothstep(.06,.16,px);fC=b*(.55+.65*nz)*mix(vec3(1.),vec3(1.,.68,.48),smoothstep(.5,.75,st2)*.6);fN=vec2(cos(u.x*6.28/.2)*.4*(1.-a),0.);fR=.55;fM=.3;}
  if(!gl_FrontFacing&&st<9.){fC=vec3(.36,.35,.33)*(.6+.5*nz);fE=vec3(0.);fM=0.;fR=.95;fN=vec2(0.);}
  if(vBk>.01){fE*=1.-min(vBk*3.,1.);fC=mix(fC,vec3(.42,.39,.35)*(.6+.6*nz),vBk*.72);fM*=1.-.7*vBk;fR=mix(fR,.9,vBk*.7);}
}`;
const FC = 'fasad();diffuseColor.rgb=fC;';
const FR = 'roughnessFactor=fR;metalnessFactor=fM;';
const FNN = `{vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);vec2 s0=dFdx(vU),s1=dFdy(vU);vec3 T=q0*s1.y-q1*s0.y,Bt=q1*s0.x-q0*s1.x;float dt=max(dot(T,T),dot(Bt,Bt));if(dt>0.&&dot(fN,fN)>1e-6){float iv=inversesqrt(dt)*(s0.x*s1.y-s0.y*s1.x<0.?-1.:1.);normal=normalize(normal+(T*fN.x+Bt*fN.y)*iv);}}`;
const FE = 'totalEmissiveRadiance+=fE;';

export function panelMats(bt, far) {
  const df = far ? '#define FARM\n' : '', u = { uBT: { value: bt } }, s = { key: 'panel' + (far ? 'F' : ''), vp: df + PV, vn: 'vec3 pP=position,pN=normal;vU=uv;vS=aSty;vL=position;movePanel(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: FP, fc: FC, fr: FR, fn: FNN, fe: FE };
  const m = std({ side: 2 }, s, u), d = depthOf({ key: s.key, vp: df + PV, vt: 'vec3 pN=normal;vU=uv;vS=aSty;movePanel(transformed,pN);' }, u); return [m, d];
}
export function houseMats() {
  const s = { key: 'house', vp: HV, vn: 'vec3 pP,pN;house(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: FP, fc: FC, fr: FR, fn: FNN, fe: FE };
  return [std({ side: 2 }, s), depthOf({ key: 'house', vp: HV, vt: 'vec3 pN;house(transformed,pN);' })];
}
