// Bagian langit yang dipakai bersama oleh kamera dan peta pantulan.
import { RINGAN } from './mutu.js';
export const AWAN = /* glsl */`
  vec2 angin=vec2(.00049,-.00027)*uTime;
  vec2 uv=p*vec2(.078,.111)+angin;
  vec3 detail=texture2D(uNoise,uv*3.8+angin*.4).rgb;
  float dasar=texture2D(uNoise,uv).r;
  float cl=dasar*.54+detail.g*.25+detail.b*.085+texture2D(uNoise,uv*11.5).r*.125;
  float cv=smoothstep(mix(.49,.30,uWet),mix(.607,.56,uWet),cl);
  // Dua sampel ke arah matahari untuk menonjolkan puncak dan tepi awan.
  float atas=texture2D(uNoise,uv+uSunDir.xz*.022).r;
  float lit=clamp(.50+(dasar-atas)*4.+(detail.g-.5)*.42,.0,1.);
  float sore=(1.-smoothstep(.07,.44,uSunDir.y))*(1.-uNight)*uSunVis;
  float rim=4.*cv*(1.-cv)*lit*pow(s,3.);
  vec3 dark=mix(uZen,uHor,.23)*.67;
  vec3 br=mix(uHor*1.13,uFogSun*1.08+uSunCol*.115,.20+.80*pow(s,3.));
  br+=vec3(.78,.12,.07)*sore;
  vec3 cc=mix(dark,br,lit)*mix(1.,.57,uWet);
  cc+=vec3(.092,.053,.088)*uNight*(.35+.65*lit)*exp(-d.y*1.6);
  c=mix(c,cc,cv*uCloud*smoothstep(.0,.14,d.y)*.93);
  c+=rim*(uSunCol*.23+uFogSun*.32)*uSunVis*(1.-uNight)*smoothstep(.01,.16,d.y);
`;

// Seutas cakrawala di peta PMREM. Dihitung hanya saat pencahayaan berubah.
// Dua baris menara memberi garis vertikal, jendela, dan pantulan lampu pada logam.
export const KOTA_PANTUL = /* glsl */`
  if(d.y>-.12 && d.y<.81){
    float a=atan(d.x,d.z)*.15915494+.5;
    for(int i=0;i<2;i++){
      float x=a*(i==0?64.:31.)+float(i)*.31;
      float id=floor(x),r=h11(id+float(i)*147.);
      float y=d.y+.07,top=.115+.58*r*r;
      float w=.33+.14*h11(id+52.);
      float sisi=abs(fract(x)-.5);
      float mask=(1.-smoothstep(w-.013,w+.013,sisi))*(1.-smoothstep(top-.006,top+.006,y));
      vec2 j=vec2(x*7.,y*35.);
      float lamp=step(.74,h21(floor(j)))*step(.32,fract(j.y))*step(.18,fract(j.x));
      vec3 tint=mix(vec3(.38,.57,.79),vec3(.94,.63,.42),r);
      vec3 wall=(.14+.27*r+.4*y)*(uHor+.24*uZen)*tint;
      wall+=tint*lamp*(.09+1.65*uNight);
      wall+=vec3(1.,.76,.47)*uNight*1.25*exp(-abs(y-.062)*80.);
      wall+=vec3(.46,.67,.9)*(.24+uNight)*step(w-.055,sisi)*step(.68,r);
      c=mix(c,wall,mask*(i==0?.59:.86));
    }
  }
`;

// Pantulan lebar pada tepi cat dan baja. Dijalankan setelah AO bawaan material.
export const PELAPIS = /* glsl */`{
  vec3 eyeDir=normalize(vViewPosition);
  float nv=clamp(dot(normal,eyeDir),0.,1.);
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  float sky=smoothstep(-.58,.84,wn.y);
  float f=pow(1.-nv,3.);
  float shine=(.22+.78*metalnessFactor)*(1.-roughnessFactor*.81);
  vec3 light=mix(vec3(.19,.35,.58),vec3(1.,.58,.27),smoothstep(-.45,.70,dot(wn,uSunDir)));
  float penumbra=clamp(dot(uHor,vec3(.3,.6,.1))*1.5,.12,1.);
  float strength=(.19+.33*penumbra+.16*uNight+uShow*.32)*(1.-uUnder*.82);
  reflectedLight.indirectSpecular+=light*strength*shine*(.07+.93*f)*(.26+sky);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.12+sky*.25)*strength*(1.-.64*metalnessFactor);
  if(uShow>.5){
    // Cahaya pengisi panggung hanya untuk subjek di pemilih karakter / hangar.
    float keyLight=max(0.,dot(normal,vec3(-.49,.54,.68)));
    float backLight=max(0.,dot(normal,vec3(.83,.45,-.31)));
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.,.84,.69)*(.1+.71*keyLight);
    reflectedLight.indirectSpecular+=vec3(.34,.67,.90)*backLight*backLight*(.16+f)*shine;
  }
}`;

// Saring hanya tepi berkontras tinggi. Detail yang kontrasnya kecil dipertajam
// saat render internal lebih kecil dari kanvas. Tidak perlu render target tambahan.
export const TEPI = /* glsl */`
float terang(vec3 a){float l=max(0.,dot(a,vec3(.24,.68,.08)));return l/(1.+l);}
vec3 sampel(vec2 u){
  vec3 m=texture2D(t,u).rgb;
  if(aa<.001)return m;
  vec2 e=1./R;
  vec3 n=texture2D(t,u+vec2(0.,e.y)).rgb,s=texture2D(t,u-vec2(0.,e.y)).rgb;
  vec3 w=texture2D(t,u-vec2(e.x,0.)).rgb,b=texture2D(t,u+vec2(e.x,0.)).rgb;
  float lm=terang(m),ln=terang(n),ls=terang(s),lw=terang(w),lb=terang(b);
  float hi=max(lm,max(max(ln,ls),max(lw,lb))),lo=min(lm,min(min(ln,ls),min(lw,lb)));
  float contrast=hi-lo;
  if(contrast<max(.044,.17*hi))return max(vec3(0.),m+(m-(n+s+w+b)*.25)*tajam);
  vec2 axis=vec2(ls-ln,lb-lw);
  axis/=max(.02,max(abs(axis.x),abs(axis.y)));
  vec3 pair=(texture2D(t,u-axis*e*.58).rgb+texture2D(t,u+axis*e*.58).rgb)*.5;
  float diagonal=abs(axis.x*axis.y);
  float edge=abs((ln+ls+lw+lb)*.25-lm)/contrast;
  return mix(m,clamp(pair,min(m,min(min(n,s),min(w,b))),max(m,max(max(n,s),max(w,b)))),aa*min(.86,diagonal*.55+edge*.48));
}`;

export const WARNA = /* glsl */`
  col=mix(col*(1.+sl*3.),vec3(9.,8.6,7.8),sl*sl*.9);
  col=aces(max(vec3(0.),col)*ex*1.42);
  float l=dot(col,vec3(.21,.72,.07));
  // Biru langit di bayang-bayang, cahaya hangat pada bidang terang. Lindungi putih.
  float gelap=1.-smoothstep(.03,.4,l),emas=smoothstep(.22,.84,l)*(1.-l);
  col=mix(vec3(l),col,1.065);
  col*=1.+night*night*gelap*vec3(-.15,.026,.19);
  col*=1.+gelap*vec3(-.055,.047,.125)+emas*vec3(.13,.034,-.09);
  col+=vec3(.0018,.0034,.006)*gelap*(1.-un);
  col=clamp(col,0.,1.)*(1.-smoothstep(.055,.5,dot(c,c))*.12);
`;

// Jeda singkat saat memuat petak tidak seharusnya menurunkan resolusi permanen.
// Kenaikan perlu dua jendela stabil, penurunan perlu beban yang berkelanjutan.
export class Kinerja {
  /** atap = resolusi yang barusan terbukti terlalu berat, berlaku sampai detik `sampai`; awal = keadaan sebelum mulai turun */
  constructor() { this.t = this.sampai = this.diam = this.naik = this.pas = 0; this.atap = 9; this.tahan = 20; this.jeda = 120; this.awal = null; this.reset(); }
  reset() { this.n = this.sum = this.asli = this.slow = this.good = this.bad = 0; }
  /** ms = lama satu frame, scale = resolusi sekarang (0,5 sampai 1). Tiap 50 frame mengembalikan { avg, scale, percuma } */
  frame(ms, scale) {
    if (!(ms > 0) || ms >= 200) return;
    this.t += ms / 1000; this.sum += Math.min(ms, 65); this.asli += ms;
    if (ms > 24) this.slow++;
    if (++this.n < 50) return;
    const avg = this.sum / this.n, lama = this.asli / this.n, parah = avg > 23, berat = avg > 18.2 && this.slow > 4, A = this.awal, turun = A ? A.scale - scale : 0;
    this.good = (avg < 18.6 && this.slow < 5) ? this.good + 1 : 0;
    this.bad = berat ? this.bad + (parah ? 1.5 : 1) : 0;
    this.n = this.sum = this.asli = this.slow = 0;
    if (lama > this.pas * 1.3) this.diam = 0; // jauh lebih berat daripada saat diputuskan percuma: keadaannya sudah lain
    let next = scale, percuma = false;
    if (A && berat && (turun > .29 || scale <= .5 && turun > .1) && lama > A.lama * .88) {
      // Sudah turun jauh tetapi tidak menolong: yang lambat bukan jumlah pikselnya (prosesor, atau layar yang dibatasi 30 gambar per detik). Ketajamannya dikembalikan.
      next = A.scale; percuma = true; this.awal = null; this.pas = lama; this.diam = this.t + this.jeda; this.jeda = Math.min(900, this.jeda * 2);
    } else if ((this.bad >= 3 || avg > 34) && this.t > this.diam && scale > .5) {
      // Resolusi yang terbukti terlalu berat tidak langsung dicoba lagi, supaya gambarnya tidak bolak-balik berubah.
      next = Math.max(.5, scale - (avg > 34 ? .14 : parah ? .08 : .06)); this.awal ||= { lama, scale };
      if (this.naik) this.tahan = Math.min(600, this.tahan * 2); this.naik = 0; this.atap = scale; this.sampai = this.t + this.tahan;
    } else if (this.good >= 2) {
      this.awal = null; if (this.naik && ++this.naik > 9) { this.naik = 0; this.tahan = Math.max(20, this.tahan / 2); } // kenaikannya terbukti kuat
      const n = Math.min(1, scale + .06), lewat = this.t > this.sampai;
      if (n > scale && (n < this.atap - .001 || lewat)) { next = n; this.naik = 1; if (lewat) this.atap = 9; }
    }
    if (next !== scale) this.reset();
    return { avg, scale: Math.round(next * 100) / 100, percuma };
  }
}

// Peta dan kemiringan permukaan yang sama untuk PBR jalan dan refleksi layar.
export const AIR_JALAN = RINGAN ? /* glsl */`
  float genangan(sampler2D tex,vec2 w){return smoothstep(.474,.576,texture2D(tex,w*vec2(.034,.054)+.2).r);}
  vec2 teksturAspal(sampler2D tex,vec2 w,float basah,float pu,float waktu,float dekat){return vec2(0.);}
` : /* glsl */`
  float genangan(sampler2D tex,vec2 w){
    vec2 bentang=w*vec2(.034,.054)+.2;
    float elevasi=texture2D(tex,bentang).r*.66+texture2D(tex,w*.155).g*.24+texture2D(tex,w*.55).b*.1;
    return smoothstep(.474,.576,elevasi);
  }
  vec2 teksturAspal(sampler2D tex,vec2 w,float basah,float pu,float waktu,float dekat){
    vec2 kasar=texture2D(tex,w*.38).rg+texture2D(tex,w*1.6).gb-1.;
    vec2 grad=kasar*mix(.083,.016,basah*pu);
    if(basah*dekat>.01){
      // Riak mengembang di lokasi tetes, tanpa tekstur yang menggeser seluruh jalan.
      vec2 cell=w*1.75;
      vec2 id=floor(cell);
      vec2 seed=texture2D(tex,(mod(id,256.)+.5)/256.).rg;
      vec2 q=fract(cell)-.5-(seed-.5)*.43;
      float t=fract(waktu*1.77+seed.x*13.6);
      float r=length(q);
      float gelombang=(r-.29*t)*74.;
      float amp=sin(gelombang)*exp(-abs(gelombang)*.45)*(1.-t)*smoothstep(.0,.12,t);
      grad+=q/max(r,.02)*amp*.16*basah*dekat*pu;
    }
    return grad;
  }
`;
