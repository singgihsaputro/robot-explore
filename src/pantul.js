// Kota dilihat lurus dari atas (peta atap). Dipakai dua hal: pantulan gedung sekitar di kaca, cat mobil, dan genangan, serta cahaya langit yang tertutup gedung.
// U.uAtap kedalaman dari atas (dikemas RGBA), U.uAtapP [pusat x, pusat z, 1/lebar, 1 lengkap / .5 tanpa pantulan / 0 mati],
// U.uLangit [bagian langit yang tampak di ketinggian 1,5 m, 14 m, 45 m, lalu bagian tanah sekitar yang kena matahari].

import { RINGAN } from './mutu.js';

/** jarak kamera peta atap ke tanah dan jangkauannya, dalam meter */
export const TINGGI = 1000, DASAR = 60;

export const ATAP = /* glsl */`
uniform sampler2D uAtap,uLangit;uniform vec4 uAtapP;uniform float uLmp;
float atap(vec2 p){vec2 u=(p-uAtapP.xy)*uAtapP.z;if(max(abs(u.x),abs(u.y))>.497)return -9.;float z=dot(textureLod(uAtap,vec2(u.x,-u.y)+.5,0.),vec4(.99609375,.0038909912,1.5199184e-5,5.9604645e-8));return z>.955?-9.:${(TINGGI - 1).toFixed(1)}-z*${(TINGGI + DASAR - 1).toFixed(1)};}
`;

const KOTA = /* glsl */`vec4 kotaPantul(vec3 P,vec3 r,float ks){
  float h=length(r.xz);if(uAtapP.w<.9||h<.08)return vec4(0.);
  float s=3.2/max(h,.3),t=s,m=1.,tp=0.,tm=0.,A=-9.,Am=-9.;bool kena=false;
  for(int i=0;i<15;i++){vec3 q=P+r*t;if(q.y<-.5||q.y>430.)break;A=atap(q.xz);float c=(q.y-A)/(t*ks+.2);if(c<0.){kena=true;break;}if(c<m){m=c;tm=t;Am=A;}tp=t;s*=1.29;t+=s;}
  if(kena){float a=tp,b=t;for(int i=0;i<4;i++){float c=(a+b)*.5;vec3 q=P+r*c;float z=atap(q.xz);if(q.y<z){b=c;A=z;}else a=c;}t=b;m=0.;
    // tepi siluet dilembutkan ke samping sesuai sebaran sinar, supaya petak peta atap tidak terlihat bertangga
    float rs=t*ks+.35;vec2 sm=vec2(-r.z,r.x)/h*rs,maju=r.xz/h*.9;vec3 h0=P+r*t;float cv=0.;for(int i=0;i<4;i++)cv+=smoothstep(-rs,rs*.6,atap(h0.xz+maju+sm*(float(i)*.6-.9))-h0.y);m=1.-clamp(cv*.5-1.,0.,1.);}else{if(m>=1.)return vec4(0.);t=tm;A=Am;}
  vec3 H=P+r*t;H.y=min(H.y,A);float id=floor(A*.5+.3),k=h21(vec2(id,id*.37+3.)),k2=fract(k*7.31);
  vec3 al=k<.36?mix(vec3(.10,.15,.21),vec3(.07,.12,.14),k2):k<.72?mix(vec3(.42,.40,.36),vec3(.54,.53,.51),k2):k<.86?vec3(.36,.29,.23):vec3(.30,.32,.35);
  float sn=max(dot(-r.xz/h,uSunDir.xz),0.)*uSunVis,fp=clamp(t*ks*.5,0.,1.);vec2 g=vec2((H.x+H.z)/3.1,H.y/3.7),f=fract(g);
  float w=mix(step(.2,f.x)*step(.32,f.y),.54,smoothstep(.12,.7,fp)),on=mix(step(.6,h21(floor(g)+id*7.))*w,.21,smoothstep(.2,.8,fp));
  vec3 c=al*(uHor*.5+uZen*.22+uSunCol*sn*.27)*mix(1.12,.5,w)+w*mix(uHor,uZen,.35)*.15*(1.-uNight);
  c+=uNight*nyala(H)*(on*mix(vec3(1.,.70,.40),vec3(.80,.90,1.),k2)*1.05+vec3(1.,.58,.28)*al*exp(-max(H.y,0.)*.085)*1.1);
  c=mix(c,mix(uHor,uZen,.2),1.-exp(-t*.0012));
  return vec4(c,1.-smoothstep(0.,1.,m));}`;

export const PANTUL = ATAP + /* glsl */`
// x langit yang tampak (0 sampai 1), y tanah sekitar yang tersorot matahari
vec2 langit(vec3 P,vec3 n){
  if(uAtapP.w<.1)return vec2(1.,.7);
  vec2 u=(P.xz+n.xz*4.5-uAtapP.xy)*uAtapP.z;float e=smoothstep(.5,.43,max(abs(u.x),abs(u.y)));if(e<=0.)return vec2(1.,.7);
  vec4 v=textureLod(uLangit,u+.5,0.);float y=P.y,a=y<14.?mix(v.x,v.y,clamp((y-1.5)/12.5,0.,1.)):y<45.?mix(v.y,v.z,(y-14.)/31.):mix(v.z,1.,clamp((y-45.)/70.,0.,1.));
  if(n.y>.6&&y>2.5&&y>atap(P.xz)-1.6)a=y<12.?v.y:y<43.?v.z:mix(v.z,1.,.6);
  return mix(vec2(1.,.7),vec2(a,v.a),e)*vec2(1.,uLmp>0.?0.:1.+uLmp);}
// cahaya kota malam hari di titik P: rona hangat di dekat tanah, lalu bercak lampu jalan, lobi, dan toko yang dilukis lampu.js
vec3 kotaMalam(vec3 P,vec3 n){
  vec3 c=vec3(1.,.56,.27)*.085*exp(-max(P.y,0.)*.045);
  if(uLmp>0.&&uAtapP.w>.1&&P.y<13.){vec2 u=(P.xz+n.xz*3.2-uAtapP.xy)*uAtapP.z;float e=smoothstep(.5,.42,max(abs(u.x),abs(u.y)));
    if(e>0.)c+=mix(vec3(1.,.67,.36),vec3(1.,.85,.64),smoothstep(-.1,.6,sin(P.x*.0031+1.7*sin(P.z*.0019))*cos(P.z*.0027+P.x*.0011)))*textureLod(uLangit,u+.5,0.).a*3.5*uLmp*e*smoothstep(12.5,7.,P.y)*(n.y>0.?mix(.46,mix(1.,.3,smoothstep(2.8,4.6,P.y)),n.y):mix(.46,.16,-n.y));}
  return c*nyala(P);}
// Gedung yang terpantul. Sinar ditelusuri di atas peta atap; tinggi atapnya dipakai sebagai nomor gedung supaya warnanya tetap.
// ks = sebaran sinar per meter (kasar permukaan + lengkungnya). Hasil: warna, selubung.
${RINGAN ? 'vec4 kotaPantul(vec3 P,vec3 r,float ks){return vec4(0.);}' : KOTA}
`;

/** satu lintasan kecil di kartu grafis: langit yang tampak dan matahari di tanah, dihitung ulang hanya saat peta atap atau matahari berubah */
export const LANGIT_FS = ATAP + /* glsl */`
varying vec2 vUv;uniform vec3 uSunDir;
void main(){
  vec2 p=uAtapP.xy+(vUv-.5)/uAtapP.z;vec4 L=vec4(1.5,14.,45.,0.);float h0=atap(p),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 V=vec3(0.);
  for(int k=0;k<12;k++){float a=(float(k)+j)*.5235988,d=3.;vec2 r=vec2(cos(a),sin(a));vec3 T=vec3(0.);for(int i=0;i<8;i++){float h=atap(p+r*d);T=max(T,(vec3(h)-L.xyz)/d);d*=1.72;}V+=1./(1.+T*T);}
  V/=12.;V*=vec3(step(h0,L.x+1.),step(h0,L.y+1.),step(h0,L.z+1.));
  // tanah yang tersorot: sinar ke arah matahari ditelusuri dari titik-titik di sekitar
  float m=0.;vec2 sd=uSunDir.xz/max(length(uSunDir.xz),.02);float tg=uSunDir.y/max(length(uSunDir.xz),.02);
  for(int k=0;k<12;k++){float a=(float(k)+j)*2.399963,R=sqrt((float(k)+.5)/12.)*13.;vec2 q=p+vec2(cos(a),sin(a))*R;float h=atap(q),b=h>1.?0.:1.,d=4.;for(int i=0;i<8;i++){if(atap(q+sd*d)>d*tg+1.)b=0.;d*=1.62;}m+=b;}
  gl_FragColor=vec4(V,uSunDir.y>0.&&uLmp<=0.?m/12.:0.);}`;
