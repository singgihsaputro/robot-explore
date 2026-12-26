// Isi kabin kendaraan yang terlihat menembus kaca: jok, sandaran kepala, pengemudi, penumpang, setir, dasbor, dan terang dari jendela seberang.
// Tidak ada bentuk tambahan: sinar pandang ditelusuri di dalam kotak kabin tiap golongan badan (nomor tipe di mobil.js), hanya untuk piksel kaca yang dekat.

/** tipe: [setengah lebar, tinggi ambang jendela, tinggi atap, ujung depan, ujung belakang, sandaran jok pertama, jarak antarbaris, banyak baris] (meter, +z depan) */
const RUANG = [
  [.7, 1, 1.5, 1, -1, 0, 1, 1], // 0 cadangan
  [.77, .99, 1.68, 1.10, -2.04, -.18, .92, 3], // mobil keluarga
  [.79, .92, 1.42, 1.02, -1.62, -.30, .92, 2], // sedan, taksi
  [1.21, 1.30, 2.70, 5.90, -5.70, 4.45, .92, 11], // bus
  [.93, 1.37, 2.37, 3.22, 1.74, 1.98, 9, 1], // truk boks
  [.52, 1.00, 1.64, 1.00, -1.30, -.05, .88, 2], // bajaj
  [.73, .94, 1.49, 1.02, -1.74, -.26, .86, 2], // mobil kecil
  [.85, 1.07, 1.79, 1.12, -2.20, -.20, .92, 3], // SUV
  [.77, 1.02, 1.71, 1.10, -.50, -.30, 9, 1], // pikap
  [.71, 1.10, 1.84, 1.70, -1.80, .52, .95, 2], // angkot
  [.80, .80, 1.19, .94, -1.45, -.52, 9, 1], // mobil sport
  [.93, 1.37, 2.37, 3.22, 1.74, 1.98, 9, 1], // truk bak
];
const f = (x) => (Number.isInteger(x) ? x + '.' : '' + x), v4 = (a) => `vec4(${a.map(f).join(',')})`;

/** GLSL: vec3 kabin(p, d, ty, sd, rw) = warna yang terlihat di balik kaca. p dan d di ruang kendaraan, sd = acakan tiap kendaraan, rw = arah pandang di dunia. Memerlukan PANTUL. */
export const KABIN = /* glsl */`
const vec4 KA[12]=vec4[12](${RUANG.map((r) => v4(r.slice(0, 4))).join(',')});
const vec4 KB[12]=vec4[12](${RUANG.map((r) => v4(r.slice(4))).join(',')});
vec3 bajuKabin(float s){float h=fract(s*7.31);return h<.3?vec3(.42,.42,.44):h<.5?vec3(.05,.07,.12):h<.7?vec3(.30,.05,.05):h<.85?vec3(.08,.16,.10):vec3(.34,.27,.14);}
vec3 kabin(vec3 p,vec3 d,int ty,float sd,vec3 rw){
  vec4 A=KA[ty],B=KB[ty];float sk=langit(vWPos,vec3(0.,1.,0.)).x;
  vec3 mlm=kotaMalam(vWPos,vec3(0.,1.,0.)),dl=(uHor*.30+uZen*.12)*sk*(1.-.8*uNight)+mlm*.55; // cahaya di dalam kabin
  vec3 luar=mix(uHor*.26*sk+mlm*.5,mix(uHor,uZen,.12)*mix(.35,1.,sk),smoothstep(-.10,.12,rw.y)); // yang tampak lewat jendela seberang
  if(dot(vViewPosition,vViewPosition)>3600.)return dl*.055+luar*.07;
  vec3 lo=vec3(-A.x,A.y-.8,B.x),hi=vec3(A.x,A.z,A.w);p=clamp(p,lo+.012,hi-.012);
  vec3 iv=1./(d+vec3(1e-5)),te=(mix(lo,hi,step(0.,d))-p)*iv;float t=min(te.x,min(te.y,te.z));vec3 q=p+d*t;
  float sisi=step(te.x,t+1e-4),tiang=0.;for(int i=0;i<3;i++)tiang=max(tiang,1.-smoothstep(.035,.055,abs(q.z-(B.y+.06-float(i)*B.z))));tiang*=sisi*step(float(ty==3),.5);
  float kc=step(te.y,t+1e-4)>.5?0.:smoothstep(A.y,A.y+.02,q.y)*smoothstep(A.z-.05,A.z-.08,q.y)*(1.-tiang)*(sisi>.5?1.:smoothstep(A.x-.05,A.x-.09,abs(q.x)));
  vec3 c=mix(vec3(.10,.097,.092)*dl*(q.y>A.z-.03?1.7:q.y<A.y-.5?.35:.8),luar*.44,kc);
  float xs=ty==5?0.:A.x*.48,nb=A.y+(ty==3?.34:0.); // nb = tinggi bahu orang yang duduk; lantai bus lebih tinggi
  // dasbor dan setir
  float ta=(A.y-.02-p.y)*iv.y;if(ta>0.&&ta<t){float z=p.z+d.z*ta;if(z>A.w-.52&&z<A.w-.02){t=ta;c=vec3(.05,.05,.052)*dl*(1.2+.8*smoothstep(A.w-.5,A.w,z));}}
  ta=(B.y+.62-p.z)*iv.z;if(ta>0.&&ta<t){vec2 s=p.xy+d.xy*ta-vec2(-xs,nb+.02);s.y*=1.12;float l=length(s);if(abs(l-.17)<.013||l<.045||abs(s.y)<.012&&l<.17){t=ta;c=vec3(.03)*dl;}}
  // pengemudi, lalu penumpang depan pada sebagian kendaraan
  ta=(B.y+.17-p.z)*iv.z;if(ta>0.&&ta<t){vec2 s=p.xy+d.xy*ta;for(int i=0;i<2;i++){if(i==1&&(sd<.45||ty==5||ty==3))break;vec2 e=s-vec2(i==0?-xs:xs,nb+.25+(sd-.5)*.05);float kp=length(e*vec2(1.,.80)),bd=max(abs(e.x)-.215+.55*max(0.,e.y+.24),e.y+.13);
    if(kp<.098){t=ta;vec3 kl=vec3(.40,.24,.15);c=(e.y>.045+.10*abs(e.x)||d.z>0.?vec3(.02,.018,.016):kl)*dl*(1.15+2.*e.x);break;}if(bd<0.||abs(e.x)<.045&&e.y<0.){t=ta;c=bajuKabin(sd+float(i)*.37)*dl*(.95+1.2*e.x);break;}}}
  // baris jok, dari yang terdekat searah pandangan
  float n=(B.y-p.z)/B.z,ar=d.z<0.?1.:-1.;n=d.z<0.?ceil(n):floor(n);
  for(int i=0;i<3;i++){if(n>-.5&&n<B.w-.5){float ts=(B.y-n*B.z-p.z)*iv.z;if(ts>=t)break;if(ts>0.){vec2 s=p.xy+d.xy*ts;float ax=abs(abs(s.x)-(ty==5&&n<.5?0.:xs)),y=s.y-nb;
      float jk=max(step(max(ax-A.x*.29,y-.10-.03*cos(ax*9.)),0.),step(max(ax-.125,abs(y-.21)-.075),0.));
      if(ty==3){float h=h21(vec2(n,floor(s.x*3.)+sd*40.));if(h>.45&&length(vec2(fract(s.x*2.2)-.5,(y-.22)*2.2)*.45)<.10){c=(d.z>0.?vec3(.025):vec3(.36,.22,.14))*dl;t=ts;break;}}
      if(jk>.5){t=ts;c=vec3(.085,.08,.078)*dl*(1.25-.6*smoothstep(.1,-.5,y));break;}}}n+=ar;}
  return c*.62;}
`;
