// Permukaan lantai luar: bata paving bersilang untuk plaza dan jalur taman, pelat beton untuk apron dan dermaga.
import { RINGAN } from './mutu.js';
/** versi pendek: warna rata-rata dan garis pembagi saja, tanpa bata satu per satu */
const PENDEK = /* glsl */`
  vec3 paving(vec2 w,float px,float n,float n2,out float al){vec2 g=abs(fract(w/8.4)-.5)*8.4;float lis=1.-smoothstep(.42-px,.42+px,min(g.x,g.y));al=0.;return mix(vec3(.206,.197,.182),vec3(.190,.104,.074),lis*.9)*(.72+.38*n+.24*n2);}
  vec3 pelat(vec2 w,float px,float n,float n2,out float al){vec2 f=abs(fract(w/5.)-.5)*5.;al=(1.-smoothstep(.006,.02+px,2.5-max(f.x,f.y)))*(1.-smoothstep(.05,.6,px));return vec3(.262,.255,.240)*(.70+.42*n+.22*n2)*(1.-.5*al);}
`;
export const PAVING = RINGAN ? PENDEK : /* glsl */`
  // bata 2 banding 1 bersilang; kembalikan jarak ke celah terdekat, id = nomor bata
  float silang(vec2 p,out vec2 id){vec2 c=floor(p),f=p-c;float k=mod(c.x-c.y,4.);vec2 m=min(f,1.-f);id=k<1.5&&k>.5?c-vec2(1.,0.):k>2.5?c+vec2(0.,1.):c;
    return k<.5?min(f.x,m.y):k<1.5?min(1.-f.x,m.y):k<2.5?min(1.-f.y,m.x):min(f.y,m.x);}
  // warna paving di w; px = lebar satu titik layar dalam meter, al = kedalaman celah 0..1
  vec3 paving(vec2 w,float px,float n,float n2,out float al){
    float nr=1.-smoothstep(.010,.050,px),nt=1.-smoothstep(.08,.9,px);vec2 id,g=abs(fract(w/8.4)-.5)*8.4;float e=silang(w/.105,id)*.105,h=h21(id+3.),h2=h21(floor(w/.42)+9.);
    al=(1.-smoothstep(.0012,.0045+px*.5,e))*nr;float lis=1.-smoothstep(.42-px,.42+px,min(g.x,g.y)),kt=1.-smoothstep(.9-px,.9+px,max(g.x,g.y));
    vec3 c=mix(vec3(.222,.212,.194),vec3(.168,.162,.153),step(.62,h)*nr*.8+.3*(1.-nr));c=mix(c,vec3(.190,.104,.074),max(lis,kt)*(.86+.14*h*nr));
    c*=(.72+.38*n+.24*n2)*(1.+.30*(h-.5)*nr+.10*(h2-.5)*nt);
    float lm=smoothstep(.60,.76,texture2D(uNoise,w*.23+.4).r*.7+n2*.3);c=mix(c,c*vec3(.62,.70,.50),lm*.55*mix(.55,1.,al));c*=1.-.62*al;
    c*=1.-.22*smoothstep(.62,.74,texture2D(uNoise,w*.71).b)*nt;return c;}
  // pelat beton cor dengan alur pemotong tiap 5 m
  vec3 pelat(vec2 w,float px,float n,float n2,out float al){vec2 f=abs(fract(w/5.)-.5)*5.;float e=2.5-max(f.x,f.y),h=h21(floor(w/5.)+2.),s=texture2D(uNoise,w*2.9).r-.5;al=(1.-smoothstep(.006,.014+px,e))*(1.-smoothstep(.05,.6,px));
    vec3 c=vec3(.262,.255,.240)*(.70+.42*n+.22*n2+.10*(h-.5));c*=1.+s*.34*(1.-smoothstep(.02,.2,px));float ret=(1.-smoothstep(.0,.006+px*.3,abs(texture2D(uNoise,w*.037+h).g-.5)))*(1.-smoothstep(.05,.3,px))*step(.6,h);return c*(1.-.55*al)*(1.-.35*ret);}
`;
