// Efek teleport khas tiap karakter: lingkaran di tanah, gerbang, dan tiang cahaya yang membawa badan pergi lalu mengembalikannya di tempat tujuan. Pemain lain yang berpindah tempat juga tampak begini.
// Rancangan sendiri dengan ragam hias Nusantara: kawung, gunungan, cakra, lidah api. Satu shader untuk semua lingkaran dan satu untuk semua gerbang, dipilih lewat uJ.
import * as THREE from 'three';
import { U, SEA, lerp, sstep, rnd } from './shared.js';
import { SPEC, WARGA } from './player.js';
import { KILAT, SPARK, FIRE, SMOKE, DUST } from './fx.js';
const V3 = THREE.Vector3;
/** lama berangkat dan tiba (detik) */
export const LAMA = { pergi: .95, tiba: 1.05 };
/** j pola lingkaran, g gerbang (-1 tanpa gerbang), w warna, gerak badan: naik jadi cahaya, tenggelam, masuk gerbang, lesat, pecah */
export const KHAS = {
  macan: { j: 0, g: -1, w: [.12, .95, .80], gerak: 'naik', bunyi: ['petir', 'denting'], butir: 'petir' }, gatot: { j: 1, g: 1, w: [1.25, .78, .20], gerak: 'masuk', bunyi: ['gong', 'emas'], butir: 'percik' },
  karvanth: { j: 2, g: 0, w: [1.5, .42, .08], gerak: 'masuk', bunyi: ['sembur', 'auman'], butir: 'api' }, suluhan: { j: 3, g: -1, w: [1.15, .84, .42], gerak: 'naik', bunyi: ['kabut', 'emas'], butir: 'percik' },
  cakrabayu: { j: 4, g: -1, w: [.22, .55, 1.3], gerak: 'naik', bunyi: ['beliung', 'cakra'], butir: 'angin' }, kalageni: { j: 5, g: -1, w: [1.5, .34, .05], gerak: 'tenggelam', bunyi: ['lahar', 'rekah'], butir: 'api' },
  dewa: { j: 3, g: 2, w: [1.7, .72, .1], gerak: 'naik', bunyi: ['servo', 'emas'], butir: 'percik' },
  nika: { j: 3, g: 2, w: [.26, 1.45, 1.3], gerak: 'naik', bunyi: ['servo', 'denting'], butir: 'percik' },
  nawasena: { j: 10, g: 4, w: [1.35, .52, .20], gerak: 'masuk', bunyi: ['gong', 'rekah'], butir: 'percik' }, orang: { j: 6, g: 2, w: [1.2, .62, .16], gerak: 'masuk', bunyi: ['percik', 'whoosh'], butir: 'percik' }, guntur: { j: 7, g: -1, w: [.40, .62, 1.5], gerak: 'naik', bunyi: ['petir', 'petir'], butir: 'petir' },
  lintang: { j: 8, g: -1, w: [1.3, .92, .18], gerak: 'lesat', bunyi: ['desing', 'whoosh'], butir: 'percik' }, waluku: { j: 9, g: 3, w: [.62, .34, 1.4], gerak: 'masuk', bunyi: ['plasma', 'sonik'], butir: 'percik' },
};
const VP = 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', KEPALA = 'uniform float uTime,k,uJ,t;uniform vec3 c;uniform sampler2D uNoise;varying vec2 q;float gr(float d,float w){return smoothstep(w,w*.25,abs(d));}mat2 pt(float a){float s=sin(a),o=cos(a);return mat2(o,-s,s,o);}\n';
const bahan = (fp) => new THREE.ShaderMaterial({ vertexShader: VP, fragmentShader: KEPALA + fp, uniforms: { uTime: U.uTime, uNoise: U.uNoise, k: { value: 0 }, t: { value: 0 }, uJ: { value: 0 }, c: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation });
/** lingkaran di tanah: tiga gelang bersama, lalu pola menurut karakter. t membukanya dari tengah */
const LINGKAR = `void main(){float r=length(q)/max(t,.001);if(r>1.)discard;float a=atan(q.y,q.x),T=uTime,g=gr(r-.955,.022)+.7*gr(r-.90,.010)+.6*gr(r-.40,.012),h=0.;int J=int(uJ+.5);float dl=smoothstep(.41,.46,r)*smoothstep(.89,.82,r),n=texture2D(uNoise,vec2(a*.35+T*.05,r*.8-T*.35)).r;
  g+=.6*step(abs(fract((a+T*.6)*36./6.2832)-.5),.16)*step(.91,r)*step(r,.945);
  if(J==0){float s=fract((a-T*1.4+log(r+.15)*2.4)*3./6.2832);h=smoothstep(.10,.0,abs(s-.5)*mix(1.,2.6,r))*dl+smoothstep(.07,.0,abs(s-.30)*mix(1.,2.6,r))*dl*.7;}
  else if(J==1){vec2 p=pt(T*.25)*q*4.6/max(t,.001),f=fract(p)-.5;float d=1.;for(int i=0;i<4;i++){vec2 o=pt(.7854+1.5708*float(i))*f-vec2(.30,0.);d=min(d,abs(length(o*vec2(1.,1.9))-.25));}h=gr(d,.05)*dl;}
  else if(J==2){h=smoothstep(.52,.80,n+.30*(1.-r))*dl*1.3+gr(r-.62-.10*sin(a*9.+T*3.)*n,.03);}
  else if(J==3){float s=abs(fract((a+T*.35)*12./6.2832)-.5)*2.;h=smoothstep(.55,.95,s)*dl*(1.2-r)+pow(max(0.,cos(a-T*2.6)),24.)*smoothstep(.1,.5,r)*1.3;}
  else if(J==4){float s=fract((a+T*3.2+r*3.)*6./6.2832);h=smoothstep(.0,.55,s)*smoothstep(1.,.92,s)*dl;}
  else if(J==5){float v=texture2D(uNoise,q*.55+T*.02).r-.5,v2=texture2D(uNoise,q*1.3-T*.03).g-.5;h=smoothstep(.055,.0,abs(v+v2*.5))*step(r,.88)*1.4+smoothstep(.40,.0,r)*.9;}
  else if(J==6){float s=fract(a*44./6.2832+T*7.+r*2.);h=step(.6,s)*gr(r-.70-.08*n,.08);}
  else if(J==7){float z=abs(fract(a*7./6.2832+T*.2)-.5)*2.;h=gr(r-.50-.32*z-.06*(n-.5),.028)+gr(r-.60-.22*abs(fract(a*11./6.2832-T*.3)-.5)*2.,.018)*.7;}
  else if(J==8){float l=floor(r*16.),s=fract(a*(3.+mod(l,4.))/6.2832-T*(1.2+.5*mod(l,3.))+l*.37);h=smoothstep(.45,1.,s)*dl;}
  else if(J==10){vec2 p=abs(pt(T*.12)*q/max(t,.001));float d=max(p.x,p.y),e=max(d,(p.x+p.y)*.62);for(int i=0;i<4;i++){float R0=.30+.13*float(i);h+=gr(max(d-R0*.62,min(p.x,p.y)-R0*.30)-.12-.02*float(i),.018)*(1.-.15*float(i));}h+=gr(e-.70,.02)+step(.5,fract(e*14.))*step(abs(e-.76),.045)*.5;h*=step(r,.89);}
  else{float s=sin(a*3.+log(r+.05)*9.+T*5.);h=smoothstep(.2,1.,s)*step(r,.88)*smoothstep(.0,.2,r);}
  g+=h;vec3 w=mix(c,vec3(dot(c,vec3(.5))+.55),clamp(g*.32-.15,0.,.75));gl_FragColor=vec4(w*g*k,clamp(g*.18*k,0.,.35));}`;
/** gerbang tegak. uJ 0 lingkaran api, 1 gunungan emas, 2 lingkaran percik, 3 pusaran antariksa, 4 candi bentar yang membelah. t membukanya */
const GERBANG = `void main(){int J=int(uJ+.5);vec2 p=q/max(t,.001);float r=length(p),a=atan(p.y,p.x),T=uTime,n=texture2D(uNoise,vec2(a*.5+T*.11,r*.5-T*.5)).r,n2=texture2D(uNoise,p*.6+vec2(0.,-T*.6)).g,d,isi,g;
  if(J==1){float y=p.y,w=y<-.42?mix(.40,.74,clamp((y+.92)/.5,0.,1.)):.74*pow(max(0.,1.-(y+.42)/1.36),.72);if(abs(y)>.96)discard;d=(abs(p.x)-w)*.8;isi=step(d,0.);g=gr(d,.05)*1.5+.8*gr(d+.09,.018);float bt=gr(p.x,.022)*step(-.75,y)*step(y,.62),dn=0.;for(int i=0;i<4;i++){float Y=y+.42-.26*float(i);dn+=gr(Y-abs(p.x)*.75,.03)*step(abs(p.x),w-.12);}g+=(bt+dn)*isi*.8;g+=gr(y+.90,.03)*step(abs(p.x),.42);}
  else if(J==4){float y=q.y,u=floor((y+.96)/.27),W=.90-.095*u,c0=.10+.20*t,x=abs(q.x);if(abs(y)>.96)discard;isi=step(x,W)*step(c0,x)*step(y,-.96+1.92*t);d=min(abs(x-W),abs(x-c0));float tp=abs(fract((y+.96)/.27+.5)-.5)*.27;g=(gr(d,.030)+gr(tp,.022)*.9+smoothstep(.75,.95,sin(x*46.)*sin(y*46.))*.35)*isi*1.3+smoothstep(.30,.0,x)*step(x,c0)*(.35+.5*n)*step(y,.9);}
  else{float R=J==3?.82:.86,b=J==0?.12:.05;d=r-R-(n-.5)*b*2.;isi=step(d,0.);if(r>1.05)discard;if(J==0)g=smoothstep(.17,.0,abs(d))*(.5+1.3*n)+smoothstep(.45,.95,n2)*smoothstep(.40,.86,r)*isi*.8;else if(J==2){float s=fract(a*38./6.2832-T*5.);g=gr(d,.035)*1.6+step(.55,s)*smoothstep(.16,.0,abs(d))*1.1+.6*gr(r-.70,.012)+.5*step(abs(fract((a-T*.9)*24./6.2832)-.5),.2)*gr(r-.76,.03);}else g=gr(d,.05)*1.3+smoothstep(.35,1.,sin(a*3.-log(r+.04)*8.-T*4.))*isi*(1.-r*.5);}
  vec3 dalam=c*(.10+.30*n2*smoothstep(1.,.2,r))*isi,w=mix(c,vec3(dot(c,vec3(.45))+.6),clamp(g*.30-.12,0.,.7));gl_FragColor=vec4((w*g+dalam)*k,clamp(isi*.72+g*.2,0.,.85)*k);}`;
export class Pindah {
  constructor(G) {
    this.G = G; this.s = null; this.E = []; this.kolam = []; this.v = new V3(); /* di mode uji (?manual) langsung berpindah, supaya uji lain tidak menunggu */ this.tidur = new URLSearchParams(location.search).has('manual'); this.kolam.push(this.buat());
  }
  buat() { const g = this.gl ||= new THREE.CircleGeometry(1.02, 64), g2 = this.gg ||= new THREE.PlaneGeometry(2.12, 2.12), sc = this.G.env.scene, a = new THREE.Mesh(g, bahan(LINGKAR)), b = new THREE.Mesh(g2, bahan(GERBANG)), s = this.G.langit.sinar([1, 1, 1]); a.rotation.x = -Math.PI / 2; for (const m of [a, b]) { m.visible = false; m.renderOrder = 18; m.frustumCulled = false; sc.add(m); } s.rotation.x = -Math.PI / 2; return { a, b, s }; }
  /** sedang berangkat; tombol terkunci sebentar */
  get sibuk() { return this.s?.fase === 'pergi'; }
  get bisa() { const G = this.G; return !this.tidur && G.state !== 'load' && !G.ang.on && !G.luka.mati && !G.P.stir; }
  mulai(lanjut) { const P = this.G.P; this.akhiri(); this.s = { fase: 'pergi', t: 0, lanjut, e: this.taruh(P.type, P.pos, P.yaw, 'pergi') }; }
  /** pemain baru saja berada di tempat tujuan. jemputan: diturunkan setelah tumbang */
  sampai(jemputan) { if (this.tidur) return; const P = this.G.P; if (P.stir) return; this.akhiri(); this.s = { fase: 'tiba', t: 0, tunggu: 0, jemputan, e: null }; }
  /** pemain lain berpindah tempat dari a ke b */
  orang(tipe, a, b, yaw) { if (this.tidur) return; const c = this.G.env.cam.position; for (const [p, f] of [[a, 'pergi'], [b, 'tiba']]) if (Math.hypot(p.x - c.x, p.z - c.z) < 1500 && this.E.length < 6) this.E.push(this.taruh(tipe, p, yaw, f, .4)); }
  taruh(tipe, p, yaw, fase, t = 0) { const q = this.kolam.pop() || this.buat(), K = KHAS[tipe] || KHAS.macan, S = SPEC[tipe], kecil = !!WARGA[tipe], g = this.G.city.ground(p.x, p.z), x = { ...q, q, K, tipe, S, kecil, R: kecil ? 1.7 : S.r > 10 ? 17 : S.r * 1.75 + 2, h: S.h, p: p.clone(), yaw, fase, t, sudah: 0 }; x.y = p.y > Math.max(g, SEA) + (kecil ? 1.5 : 6) || p.y < SEA ? p.y : Math.max(g, p.y); q.a.material.uniforms.uJ.value = K.j; q.a.material.uniforms.c.value.setRGB(...K.w); q.b.material.uniforms.uJ.value = Math.max(0, K.g); q.b.material.uniforms.c.value.setRGB(...K.w); q.s.material.uniforms.c.value.setRGB(...K.w); this.bunyi(x, 0); return x; }
  bunyi(x, i) { const c = this.G.env.cam.position; this.G.sfx.play(x.K.bunyi[i], Math.hypot(x.p.x - c.x, x.p.z - c.z), x.kecil ? .45 : .8); }
  simpan(x) { x.a.visible = x.b.visible = x.s.visible = false; this.kolam.push(x.q); }
  akhiri() { if (this.s?.e) this.simpan(this.s.e); this.s = null; if (this.s0) { this.s0[0].root.scale.copy(this.s0[1]); this.s0 = null; } }
  /** gambar satu efek pada kemajuan u 0..1 */
  gambar(x, u, dt) {
    const { fx, env } = this.G, K = x.K, pergi = x.fase === 'pergi', buka = pergi ? sstep(0, .30, u) : 1 - sstep(.72, 1, u) * .15, k = pergi ? sstep(0, .22, u) * (1 - .25 * sstep(.9, 1, u)) : 1 - sstep(.45, 1, u), y = x.y + (x.kecil ? .06 : .35), M = (m, t, k2) => { m.visible = k2 > .01; m.material.uniforms.t.value = t; m.material.uniforms.k.value = k2; };
    M(x.a, buka, k * 1.1); x.a.position.set(x.p.x, y, x.p.z); x.a.scale.setScalar(x.R); if (K.g >= 0) { const o = pergi ? sstep(.12, .48, u) * (1 - sstep(.88, 1, u)) : sstep(0, .12, u) * (1 - sstep(.5, .85, u)), H = x.h * (x.S.r > 10 ? 1.6 : .78), d = x.kecil ? 1.1 : x.R * .55; M(x.b, Math.max(.02, o), sstep(0, .25, o)); x.b.position.set(x.p.x + Math.sin(x.yaw) * d * (pergi ? 1 : -1), x.y + H * .96, x.p.z + Math.cos(x.yaw) * d * (pergi ? 1 : -1)); x.b.rotation.y = x.yaw; x.b.scale.setScalar(H); }
    const tk = K.gerak === 'masuk' || K.gerak === 'tenggelam' ? .35 : 1, st = (pergi ? sstep(.42, .80, u) : 1 - sstep(.12, .62, u)) * tk, r = x.R * (pergi ? lerp(.75, .28, sstep(.6, 1, u)) : lerp(.35, .8, u)); x.s.visible = st > .01; x.s.position.set(x.p.x, x.y, x.p.z); x.s.scale.set(r, r, x.kecil ? 40 : 320); x.s.material.uniforms.a.value = st * .34;
    // butiran menurut karakternya
    const n = x.kecil ? .22 : 1, gc = K.w, di = () => { const a = rnd(6.28), q = x.R * rnd(.35, .98); return [x.p.x + Math.cos(a) * q, x.p.z + Math.sin(a) * q, a]; }, laju = pergi ? 60 * sstep(.1, .6, u) + 14 : 70 * (1 - u); for (let i = Math.min(6, Math.ceil(laju * dt)); i--;) if (Math.random() < laju * dt / 2) { const [X, Z, a] = di(); if (K.butir === 'api') { fx.add(FIRE, X, y, Z, 0, rnd(6, 16) * n, 0, rnd(.4, .8), 2.2 * n, .8 * n, 1, .8, .6, .9); if (Math.random() < .3) fx.add(SMOKE, X, y + 2 * n, Z, 0, 6 * n, 0, 1, 1.6 * n, 4 * n, .09, .07, .06, .4); } else if (K.butir === 'angin') { const v = 26 * n; fx.add(DUST, X, y + rnd(x.h * .8), Z, -Math.sin(a) * v, rnd(6, 14) * n, Math.cos(a) * v, rnd(.4, .8), 1.4 * n, 3.4 * n, .75, .82, .92, .35); } fx.add(SPARK, X, y + rnd(x.h * .3), Z, 0, rnd(10, 34) * n, 0, rnd(.4, 1), .34 * n, .04, ...gc); }
    if (K.butir === 'petir' && Math.random() < dt * (pergi ? 9 * u : 12 * (1 - u))) { const [X, Z] = di(), A = new V3(X, x.y + (x.kecil ? 26 : 150), Z), B = new V3(x.p.x, x.y + x.h * .5, x.p.z); fx.petir(A, B, gc, x.kecil ? 1.2 : 3.4); }
    if (!x.sudah && (pergi ? u > .86 : u > .02)) { x.sudah = 1; const c = new V3(x.p.x, x.y + x.h * .5, x.p.z); fx.add(KILAT, c.x, c.y, c.z, 0, 0, 0, .20, x.R * .9, x.R * 2.8, ...gc, .9); fx.sparks(c.x, c.y, c.z, x.kecil ? 14 : 34, x.kecil ? 5 : 24, gc); fx.wave(x.p.x, x.y, x.p.z, x.R * 2.1, gc, .55); env.boom(c, x.kecil ? .10 : .28, gc); this.bunyi(x, 1); if (K.butir === 'petir') fx.petir(new V3(c.x + rnd(-20, 20), x.y + (x.kecil ? 60 : 260), c.z + rnd(-20, 20)), c, gc, x.kecil ? 2 : 6); }
  }
  /** badan pemain sendiri: e 0 utuh, 1 sudah hilang */
  badan(x, e) {
    const m = this.G.P.m, r = m.root; if (!this.s0 || this.s0[0] !== m) { if (this.s0) this.s0[0].root.scale.copy(this.s0[1]); this.s0 = [m, r.scale.clone()]; } const s = this.s0[1], f = this.v.set(Math.sin(x.yaw), 0, Math.cos(x.yaw)), g = x.K.gerak, pergi = x.fase === 'pergi' ? 1 : -1; let sx = 1, sy = 1;
    if (e >= .999) sx = sy = .001; else if (g === 'naik') { sx = lerp(1, .04, e * e); sy = 1 + 1.6 * e * e; r.position.y += x.h * 1.4 * e ** 3; } else if (g === 'tenggelam') r.position.y -= x.h * 1.08 * e; else if (g === 'masuk') { sx = sy = lerp(1, .05, e ** 1.6); const d = (x.kecil ? 1.1 : x.R * .55) * e * pergi; r.position.addScaledVector(f, d); r.position.y += x.h * .62 * e ** 2; } else if (g === 'lesat') { r.position.addScaledVector(f, (x.kecil ? 26 : 90) * e ** 3 * pergi); sx = lerp(1, .5, e); }
    r.scale.set(s.x * sx, s.y * sy, s.z * sx);
  }
  update(dt) {
    const G = this.G, P = G.P, s = this.s; for (const x of this.E) { x.t += dt / LAMA[x.fase]; if (x.t < 1) this.gambar(x, x.t, dt); else this.simpan(x); } if (this.E.length) this.E = this.E.filter((x) => x.t < 1); if (!s) return;
    if (G.luka.mati || G.ang.on) { this.akhiri(); return; }
    if (s.fase === 'pergi') { s.t += dt / LAMA.pergi; s.e.p.x = P.pos.x; s.e.p.z = P.pos.z; s.e.yaw = P.yaw; this.gambar(s.e, Math.min(1, s.t), dt); this.badan(s.e, sstep(.40, .97, s.t)); if (s.t >= 1) { const f = s.lanjut; this.akhiri(); f(); } return; }
    // tunggu kotanya siap dan layarnya terbuka lagi, lalu muncul
    if (!s.e) { s.tunggu += dt; this.badan({ K: { gerak: '' }, fase: 'tiba', yaw: P.yaw }, 1); if ((P.tata || document.getElementById('fade').className === 'on') && s.tunggu < 3.5) return; s.e = this.taruh(P.type, P.pos, P.yaw, 'tiba'); if (s.jemputan) G.fx.wave(P.pos.x, P.pos.y, P.pos.z, s.e.R * 3, [.5, 1, 1.1], .9); }
    s.t += dt / LAMA.tiba; s.e.p.x = P.pos.x; s.e.p.z = P.pos.z; this.gambar(s.e, Math.min(1, s.t), dt); this.badan(s.e, 1 - sstep(.04, .42, s.t)); if (s.t >= 1) this.akhiri();
  }
}
