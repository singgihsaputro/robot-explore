// Bola Surya dari model asli. Tekstur acak dibuat sekali untuk plasma dan korona.
import * as T from 'three';

export function buatSurya(scene) {
  let seed=717;
  function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
  const noiseBytes=Uint8Array.from({length:256*256*4},()=>random()*255);
  const turbulence=new T.DataTexture(noiseBytes,256,256,T.RGBAFormat);
  turbulence.minFilter=turbulence.magFilter=T.LinearFilter;
  turbulence.wrapS=turbulence.wrapT=T.RepeatWrapping;turbulence.needsUpdate=true;
  const solarNoise=`
   uniform sampler2D field;
   uniform float time;
   float noise3(vec3 p){
    vec3 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 coord=cell.xy+f.xy+vec2(37.,13.)*cell.z;
    return mix(texture2D(field,(coord+.5)/256.).r,texture2D(field,(coord+vec2(37.5,13.5))/256.).r,f.z);
   }
   float fbm(vec3 p){
    float n=0.;float w=.52;
    for(int i=0;i<5;i++){
     n+=w*noise3(p);
     p=p.yzx*2.11+vec3(1.,13.,3.);
     w*=.505;
    }
    return n;
   }
   vec3 hotColor(float v){
    vec3 a=mix(vec3(.63,.011,.0003),vec3(1.,.125,.002),smoothstep(.03,.37,v));
    a=mix(a,vec3(1.,.54,.008),smoothstep(.3,.69,v));
    return mix(a,vec3(1.,.988,.36),smoothstep(.67,1.01,v));
   }`;
  const solarUniforms={field:{value:turbulence},time:{value:0},burst:{value:0},rise:{value:0}};
  const orb=new T.Mesh(new T.SphereGeometry(1,64,48),new T.ShaderMaterial({
   uniforms:solarUniforms,
   vertexShader:`varying vec3 normalV,viewV,local;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);normalV=normalMatrix*normal;local=position;viewV=-p.xyz;gl_Position=projectionMatrix*p;}`,
   fragmentShader:solarNoise+`varying vec3 normalV,viewV,local;
   uniform float burst,rise;
   void main(){
    float a=clamp(dot(normalize(normalV),normalize(viewV)),0.,1.);
    vec3 p=normalize(local)*4.8;
    p.xz+=rise*.6*sin(p.y*1.4+time*2.+p.zx*.7);
    p.y=p.y*(1.-rise*.27)-time*rise*.95;
    vec3 v=vec3(0.,-.37,.23)*time;
    float m=fbm(p+v);
    float n=fbm(p*2.04+vec3(4.*m,2.*m,3.*m)-v*1.13);
    float cell=fbm(p*5.8+v*1.9+n*4.);
    float filament=1.-smoothstep(.01,.095,abs(n-.55));
    float temperature=.085+.61*a*a+.82*(n-.37)+.59*(cell-.36)+.45*(m-.45)+.22*filament;
    vec3 col=hotColor(temperature);
    float bolts=1.-smoothstep(.004,.027,abs(m+.13*n-.56));
    col+=vec3(.62,.58,.30)*bolts*(1.-rise*.67);
    col+=vec3(.8,.72,.4)*pow(a,18.)*(1.-rise);
    col+=vec3(.55,.15,.005)*pow(1.-a,4.);
    gl_FragColor=vec4(mix(col * vec3(2.6,1.75,1.2),vec3(5.,3.,1.),burst),1.);
   }`
  }));
  // Korona mengikuti siluet bola dari segala arah.
  const corona=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:solarUniforms,transparent:true,depthWrite:false,
   vertexShader:`varying vec2 p;
   void main(){
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    float radius=length(modelMatrix[0].xyz);
    float apparent=radius*inversesqrt(max(.6,1.-radius*radius/dot(center.xyz,center.xyz)));
    p=position.xy*1.62;
    vec3 n=normalize(-center.xyz),x=normalize(cross(vec3(0.,1.,0.),n));
    center.xyz+=apparent*(p.x*x+p.y*cross(n,x));
    gl_Position=projectionMatrix*center;
   }`,
   fragmentShader:solarNoise+`varying vec2 p;uniform float rise;
   void main(){
    float r=length(p),h=r-1.;
    if(h<-.06||h>.6)discard;
    vec2 d=p/r;
    float flow=time*1.45;
    float twist=fbm(vec3(5.5*d,h*7.-flow));
    d+=vec2(-d.y,d.x)*(twist-.48)*(.25+h);
    float gas=fbm(vec3(15.*d,10.*h-2.*flow));
    float wisp=fbm(vec3(31.*d+gas*2.,14.*h-flow*3.));
    float height=.102+(gas-.51)*.44+(wisp-.48)*.20+(twist-.51)*.26;
    height*=.32+.68*smoothstep(-.98,-.69,d.y);
    height+=rise*max(0.,p.y)*(.065+.2*gas)*smoothstep(.28,.73,twist);
    float flame=smoothstep(-.022,.055,height-h);
    float alpha=clamp(.87*flame+.9*exp(-max(0.,h)*15.),0.,1.);
    alpha+=.48*exp(-max(0.,h)*5.)*(1.-alpha);
    vec3 col=hotColor(.4+3.1*(height-h)-h*2.);
    gl_FragColor=vec4(col * vec3(2.6,1.75,1.2),alpha*(1.-smoothstep(.28,.60,h)));
   }`
  }));
  corona.renderOrder = 15;
  corona.frustumCulled = false;
  orb.add(corona);
  scene.add(orb);
  return orb;
}

// Enam belas pita spiral mengikuti arah cakar. Gabungkan dalam satu panggilan gambar.
export function pitaTornado() {
  const posisi = [], warna = [], indeks = [];
  for (let i = 0; i < 16; i++) {
    const hangat = i % 4 === 0;
    for (let j = 0; j <= 64; j++) {
      const u = j / 64, a = u * 5.7 + i * 2.4, y = -42 + u * 128 + (i % 8) * 38;
      const r = 24 + Math.sin(y / 410 * Math.PI) * 71 + Math.cos(i * 6.77) * 9 - (y - 205) * .099;
      const w = (i < 8 ? 9 : 2.7) * Math.sin(u * Math.PI) ** 1.3;
      const b = posisi.length / 3;
      for (const k of [-1, 1]) {
        posisi.push((r + k*w*.27) * Math.cos(a), y + k*w, (r + k*w*.27) * Math.sin(a));
        const terang = (k > 0 ? 1 : .07) * (i < 8 ? .48 : 1);
        warna.push((hangat ? 1 : .33) * terang, (hangat ? .55 : .79) * terang, (hangat ? .18 : 1) * terang);
      }
      if (j) indeks.push(b-2, b-1, b, b, b-1, b+1);
    }
  }
  const g = new T.BufferGeometry();
  g.setIndex(indeks);
  g.setAttribute('position', new T.Float32BufferAttribute(posisi, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(warna, 3));
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide,
    depthWrite: false, transparent: true, blending: T.AdditiveBlending });
  m.forceSinglePass = true;
  return new T.Mesh(g, m);
}
