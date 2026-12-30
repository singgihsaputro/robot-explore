// Kota: memuat petak 2 km bertahap, level detail, tabrakan, kerusakan, gedung tumbang.
import { RINGAN } from './mutu.js';
import * as THREE from 'three';
import { U, std, depthOf, clamp, rnd, SEA } from './shared.js';
import { AIR_JALAN } from './senja.js';
import { panelMats, houseMats } from './cityshader.js';
import { S, unpack, muat, buildTower, Panels, KOTAK } from './worker.js';
import { airDi } from './tepian.js';
import { Kali, LUBANG, WARNA_AIR } from './kali.js';
import { CAT_LANDAS } from './landas.js';
import { specials } from './landmarks.js';
import { kawasan, selat, LEWAT, TANAM } from './kawasan.js';
import { pencakar } from './pencakar.js';
import { megah } from './megah.js';
import { Hiasan } from './hiasan.js';
import { Bendera } from './bendera.js';
import { ANGIN } from './angin.js';
import { LAHAN } from './rumput.js';
import { PAVING } from './lantai.js';
import { selMenara, siapkanDek, Dek } from './padat.js';

const V3 = THREE.Vector3, NB = 32768;             // slot status bangunan
const HOLY = 7, GLASS = 0, MALL = 5, KOSONG = {};
/** alas gedung dan faktor tinggi dunia seberang dalam satu angka (dibaca lagi di cityshader.js) */
const sandi = (b, k) => k > 1 ? b + 1000 * Math.round(k * 100) : b;
export class City {
  constructor(env, q) {
    this.env = env; this.q = q; this.root = env.kota = new THREE.Group(); env.scene.add(this.root); this.tiles = new Map(); this.saved = new Map(); this.want = []; this.rakit = []; this.ready = []; this.busy = 0; this.jobs = new Map(); this.jid = 0; this.on = {};
    this.btA = new Float32Array(256 * 256 * 4); this.bt = new THREE.DataTexture(this.btA, 256, 256, THREE.RGBAFormat, THREE.FloatType); this.bt.needsUpdate = true; this.btDirty = false;
    // dunia seberang: status bangunannya disimpan terpisah, bentuk kotanya dipakai bersama
    this.sem = 0; this.savedL = new Map(); this.statL = null; this.blA = new Float32Array(this.btA.length); this.bl = new THREE.DataTexture(this.blA, 256, 256, THREE.RGBAFormat, THREE.FloatType); this.bl.needsUpdate = true;
    [this.mP, this.dP, this.uP] = panelMats(this.bt, false); [this.mF, this.dF, this.uF] = panelMats(this.bt, true); [this.mH, this.dH] = houseMats(); this.mGround(); this.mTrees(); this.slots = [[0, 4000]]; this.events = []; this.stat = { rumah: 0, gedung: 0, menara: 0, rp: 0 };
    this.workers = []; try { for (let i = 0; i < 2; i++) { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.n = 0; w.onmessage = (e) => this.done(e.data, w); w.onerror = (e) => { e.preventDefault?.(); this.noWorker(); }; this.workers.push(w); } } catch { this.workers = []; }
  }
  noWorker() { if (!this.workers.length) return; this.workers.forEach((w) => w.terminate()); this.workers = []; const js = [...this.jobs.values()]; for (const j of js) this.local(j); }
  job(m, cb) { const j = { ...m, id: ++this.jid, cb }; this.jobs.set(j.id, j); this.busy++; if (this.workers.length) { const w = this.workers.reduce((a, b) => b.n < a.n ? b : a); w.n++; const { cb: _, ...x } = j; w.postMessage(x); } else this.local(j); }
  async local(j) { await new Promise((r) => setTimeout(r, 0)); try { const r = j.t === 'tile' ? await muat(j) : buildTower(...j.a); this.done({ id: j.id, r }); } catch (e) { this.done({ id: j.id, err: String(e) }); } }
  done(d, w) { if (w) w.n--; const j = this.jobs.get(d.id); if (!j) return; this.jobs.delete(d.id); this.busy--; if (d.err) console.warn('petak gagal', j.key, d.err); j.cb(d.r); }

  async init(url) {
    const w = this.w = await (await fetch(url + 'world.json')).json(), D = await unpack(w); this.url = url; this.ts = w.ts; this.has = new Set(w.tiles); [this.gx, this.gz, this.gs, this.gw, this.gh] = w.grid; this.sd = D.sd; this.dep = D.dep; selat(this);
    const rg = new Uint8Array(this.gw * this.gh * 2); for (let i = 0; i < this.gw * this.gh; i++) { rg[i * 2] = D.sd[i]; rg[i * 2 + 1] = D.dep[i]; } const t = new THREE.DataTexture(rg, this.gw, this.gh, THREE.RGFormat, THREE.UnsignedByteType); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; U.uGround.value = t; U.uGrid.value.set(this.gx, this.gz, this.gs, 0); U.uGridN.value.set(this.gw, this.gh);
    const mt = await new THREE.TextureLoader().loadAsync(url + 'map.jpg'); mt.colorSpace = THREE.SRGBColorSpace; mt.anisotropy = 4; mt.flipY = false; mt.needsUpdate = true; U.uMap.value = mt; U.uMapR.value.set(...w.map); this.mapImg = mt.image;
    // menara
    this.tw = []; const FC = 2000, cells = new Map(); let o = 0;
    for (let i = 0; i < D.Sn.length; i++) { const p = []; let x = 0, z = 0; for (let k = 0; k < D.Sn[i]; k++) { x += D.Sxy[o++]; z += D.Sxy[o++]; p.push([x / w.q, z / w.q]); } this.tw.push({ cx: D.Sc[i * 2], cz: D.Sc[i * 2 + 1], p, H: D.Sh[i] / 10, b: D.Sb[i] / 10, s: D.Ss[i], name: w.names[i] }); }
    for (const s of specials(w)) this.tw.push(s); kawasan(this.tw, this); pencakar(this.tw); megah(this.tw);
    this.tg = new Map(); this.tw.forEach((t2, i) => {
      t2.i = i; t2.slot = i; t2.R = Math.max(...t2.p.map((q) => Math.hypot(q[0], q[1]))); t2.hp = t2.hp || 220 + t2.H * 5; t2.max = t2.hp; t2.sd = (i * 97 + 13) % 256; t2.fx = Math.round(t2.cx / FC); t2.fz = Math.round(t2.cz / FC); t2.ox = t2.cx - t2.fx * FC; t2.oz = t2.cz - t2.fz * FC; t2.H0 = t2.H; t2.b0 = t2.b; t2.kt = 1; if (t2.sem) { t2.dead = true; this.btA[i * 8 + 3] = 1; }
      const k = t2.fx + '_' + t2.fz; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t2);
      for (let a = Math.floor((t2.cx - t2.R) / 100); a <= Math.floor((t2.cx + t2.R) / 100); a++) for (let b = Math.floor((t2.cz - t2.R) / 100); b <= Math.floor((t2.cz + t2.R) / 100); b++) { const g = a + '_' + b; if (!this.tg.has(g)) this.tg.set(g, []); this.tg.get(g).push(t2); }
    });
    // tinggi gedung di dunia seberang: sebagian jauh lebih jangkung; bagian yang bertumpuk mengikuti gedung di bawahnya
    const acak = (n) => { const q = Math.sin(n * 91.7 + 3.1) * 43758.5; return q - Math.floor(q); }; for (const t2 of this.tw) if (!t2.build && !t2.name && t2.s !== HOLY && t2.b <= 2 && t2.H > 18) t2.kt = Math.min(1 + acak(t2.i) ** 2 * (t2.H > 60 ? 1.3 : 1.8), 430 / t2.H); for (const t2 of this.tw) if (t2.b > 2 && !t2.sem) { let d = null; this.near(t2.cx, t2.cz, 4, (q) => { if (q !== t2 && q.b < t2.b && q.b <= 2 && !q.sem && Math.hypot(q.cx - t2.cx, q.cz - t2.cz) < q.R && (!d || q.R < d.R)) d = q; }); if (d) { if (t2.build || t2.name) d.kt = 1; else t2.kt = d.kt; } } for (const t2 of this.tw) { if (t2.b > 2 && t2.kt !== 1) this.near(t2.cx, t2.cz, 4, (q) => { if (q.b <= 2 && q.kt === 1 && Math.hypot(q.cx - t2.cx, q.cz - t2.cz) < q.R * .6) t2.kt = 1; }); t2.kt = Math.round(Math.max(1, t2.kt) * 100) / 100; this.wb(t2.i, 4, t2.ox, t2.oz, t2.H, sandi(t2.b, t2.kt)); }
    const { Panels, building } = await import('./worker.js'); this.far = [];
    for (const [k, L] of cells) { const B = new Panels(4096); for (const t2 of L) { const p = t2.p.map((q) => [q[0] + t2.ox, q[1] + t2.oz]); if (t2.build) t2.build(B, t2, 0); else building(B, p, t2.b, t2.H, t2.s, t2.sd, t2.slot, 0); } const m = this.pmesh(B.out(), 0, this.mF, this.dF, false); m.position.set(L[0].fx * FC, 0, L[0].fz * FC); m.updateMatrixWorld(); m.castShadow = true; this.root.add(m); this.far.push(m); }
    this.land = new Hiasan(this); this.bdr = new Bendera(this); this.btDirty = true;
  }
  wb(slot, off, a, b, c, d) { const i = slot * 8 + off; this.btA[i] = a; this.btA[i + 1] = b; this.btA[i + 2] = c; this.btA[i + 3] = d; if (off === 4) this.blA.set(this.btA.subarray(i, i + 4), i); this.btDirty = true; }
  alloc(n) { this.slots.sort((a, b) => a[0] - b[0]); let e = 0; for (let i = 0; i < this.slots.length; i++) { if (i && this.slots[i][0] - e >= n) break; e = this.slots[i][0] + this.slots[i][1]; } if (e + n > NB) return null; const s = [e, n]; this.slots.push(s); this.btA.fill(0, e * 8, (e + n) * 8); this.blA.fill(0, e * 8, (e + n) * 8); return s; }
  pmesh(P, base, mat, dep, rel = true, relA) {
    const g = new THREE.BufferGeometry(), A = (n, a, k, nm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, nm)); A('position', P.pos, 3); A('aCtr', P.ctr, 3); A('normal', P.nrm, 4, true); A('uv', P.uv, 2); A('aSty', P.sty, 4); if (base) for (let i = 0; i < P.n; i++) if (P.bld[i] >= 0) P.bld[i] += base; A('aBld', P.bld, 1);
    if (rel) { const a = new THREE.BufferAttribute(relA || new Float32Array(P.n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aRel', a); } g.setIndex(new THREE.BufferAttribute(P.ix, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 60; const m = new THREE.Mesh(g, mat); m.customDepthMaterial = dep; m.receiveShadow = true; m.pan = P.pan; m.kisi = P.kisi; m.matrixAutoUpdate = true; return m;
  }

  // ---------- tanah, laut dangkal, jalan ----------
  // Posisi sendi sesudah IK. Oklusi diterapkan pada bahan jalan, tanpa bidang transparan.
  bayangKaki(m) {
    const kaki = this.tapak;
    kaki[0].w = 0;
    if ((m.type !== 'macan' && m.type !== 'gatot') || !m.root.visible || Math.abs(m.root.position.y) > 3) return;
    const p = m.root.position;
    kaki[0].set(p.x, p.z, 0, m.legs.length);
    for (let i = 0; i < m.legs.length; i++) {
      const sendi = m.legs[i], v = sendi.p.matrixWorld.elements;
      kaki[i + 1].set(v[12], v[14], Math.max(0, v[13] - sendi.ankH), 1);
    }
  }
  mGround() {
    this.tapak = Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 0));
    const base = { side: 0, depthWrite: false };
    this.mG = std(base, { key: 'jalan', kk: 'uTapak[0].w>.5?1.:' /* kaki Macan Wojo dan Gatot Wesi sudah digelapkan bayangKaki */, vp: 'varying vec2 vU;varying float vT;', vt: 'vU=uv;vT=position.y;transformed.y=0.;', vn: 'objectNormal=vec3(0.,1.,0.);', fp: AIR_JALAN + PAVING + 'uniform vec4 uTapak[5];varying vec2 vU;varying float vT;float gR,gN,gC;vec3 gL;/* butiran aspal: dua lapis berputar supaya tidak terlihat berulang */float butir(vec2 w){return .5+(texture2D(uNoise,mat2(.83,.56,-.56,.83)*w*1.37).r+texture2D(uNoise,mat2(.42,-.91,.91,.42)*w*2.61+.37).b-.96)*.85;}',
      fc: `{float t=floor(vT+.5);vec2 w=vWPos.xz;float px=length(fwidth(w))+1e-4;float n=texture2D(uNoise,w*.021).r,n2=texture2D(uNoise,w*.17).g,n3=texture2D(uNoise,w*.9).b;vec3 c;gR=.92;gN=0.;
      if(t<.5){float nr=1.-smoothstep(.03,.25,px);vec2 f=fract(w/.6),id=floor(w/.6);float j=(1.-smoothstep(.0,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*nr;c=mix(vec3(.222,.218,.205),vec3(.186,.183,.175),step(.5,fract(floor(w.x/2.4)*.5+floor(w.y/2.4)*.5)))*(.74+.36*n+.2*n2)*(1.+.14*(h21(id)-.5)*nr)*(1.-.34*j);vec2 g=fract(vU*vec2(0.,1.));float gu=step(abs(abs(vU.y)-.0),.0);float km=smoothstep(.71,.79,texture2D(uNoise,w*.6+.1).r)*nr*smoothstep(.5,.65,texture2D(uNoise,w*.02).b);c=mix(c,c*.6,km*.6);c*=1.-.25*smoothstep(.6,.8,n2);}
      else if(t<2.5){float nr=1.-smoothstep(.02,.2,px),bt=butir(w);c=(t<1.5?vec3(.074,.074,.077):vec3(.100,.098,.096))*(.66+.5*n+.3*n2+.18*(n3-.5));c*=1.+(bt-.5)*.75*nr;
        float jl=abs(fract(vU.y/3.4)-.5)*3.4;c*=1.+.068*(1.-smoothstep(.25,.6,abs(jl-.85)));c*=1.-.11*(1.-smoothstep(.0,.42,abs(jl-1.7)))*(.5+n2);
        vec2 tb=w*vec2(.055,.055),ti=floor(tb),tf=fract(tb);float th=h21(ti+7.);vec2 ts=vec2(.10+.22*h21(ti+2.),.07+.2*h21(ti+5.)),tp=abs(tf-.5-.16*(h22(ti)-.5));float pt=step(.6,th)*(1.-smoothstep(.0,.004+px*.06,max(tp.x-ts.x,tp.y-ts.y)));float pe=pt*smoothstep(-.012,-.002,max(tp.x-ts.x,tp.y-ts.y));c=mix(c,vec3(.046,.046,.049)*(.8+.4*bt),pt*.85);c*=1.-.5*pe*nr;
        vec2 mb=w/vec2(23.,31.),mi=floor(mb);vec2 mc=(fract(mb)-.3-.4*h22(mi+4.))*vec2(23.,31.);float mr=length(mc);if(h21(mi+9.)>.55&&mr<.44&&t<1.5){float rg=step(.36,mr)+step(.5,fract(mc.x*9.))*step(.5,fract(mc.y*9.));c=mix(vec3(.10,.095,.09),vec3(.05),clamp(rg,0.,1.)*.7);}
        float ta=smoothstep(.6,.68,texture2D(uNoise,vec2(vU.x*.004,vU.y*.9)+.3).g)*(1.-smoothstep(.3,.9,abs(jl-.85)));c*=1.-.4*ta*nr;float cr=(1.-smoothstep(.0,.013,abs(texture2D(uNoise,w*.045).g-.5)))*(1.-smoothstep(.1,.6,px));c*=1.-.28*cr;
        // Dua jejak ban lebih licin daripada bahu jalan. Lapisan agregat pecah di bawah lampu.
        float roda=1.-smoothstep(.105,.38+px,abs(jl-.85));
        float kr=h21(floor(mat2(.83,.56,-.56,.83)*w*76.)),ag=1.-smoothstep(.003,.012,px); // kerikil kecil di dalam aspal, hanya tampak dari dekat
        float batu=step(.86,kr)*ag;c*=1.+(kr-.5)*.5*ag;
        c=mix(c,c*vec3(.77,.81,.88),.44+.33*roda);
        c*=mix(vec3(1.48,1.43,1.34),vec3(1.),uNight); // siang hari aspal kota yang aus tampak abu-abu, bukan hitam
        c+=vec3(.046,.043,.038)*batu;
        gR=.82-.10*n-.11*roda+.05*batu;}
      else if(t<4.5){float dash=fract(vU.x/8.);
        if(t>3.5&&dash>.42)discard;
        float wr=texture2D(uNoise,w*.5).g;
        c=vec3(.79,.78,.71)*(.75+.3*n);
        c*=mix(.46,1.,smoothstep(.26,.51,wr));
        gR=.62;
        if(wr<.23)discard;}
      else if(t<5.5){float al;c=paving(vU,px*.7,n,n2,al);}
      else if(t<6.5){float ac=abs(abs(vU.y)-.567);float ri=(1.-smoothstep(.05,.05+px,ac))*smoothstep(.03,.07,px);c=vec3(.26,.23,.2)*(.5+.9*h21(floor(w*6.)));float sl=step(fract(vU.x/.65),.38)*(1.-step(1.25,abs(vU.y)))*(1.-smoothstep(.1,.4,px));c=mix(c,vec3(.4,.38,.36),sl);c=mix(c,vec3(.5),ri);}
      else{if(fract(vU.y/1.)>.5)discard;c=vec3(.76,.75,.72)*(.75+.3*n);if(n2<.2)discard;}
      if(uSem>.5&&t<2.5){c=mix(c,vec3(.10,.115,.13)*(.7+.5*n),.6);}if(uWet>.02){
        gN=genangan(uNoise,w);
        c*=1.-(.32+.19*gN)*uWet;
        gR=mix(gR,mix(.33,.066,gN),uWet);
      }
      gL=vec3(0.);if(uNight>.02&&t<2.5){float la=abs(fract(vU.x/34.+.5)-.5)*34.,Ld=length(vWPos-cameraPosition);vec3 hw=mix(vec3(1.,.55,.22),vec3(1.,.80,.56),step(.62,fract(sin(floor(w.x/900.)*12.9+floor(w.y/900.)*78.2)*437.5)));float pol=exp(-la*la*.011)*(t<.5?1.15:.85)+.16;gL=hw*pol*uNight*.38;
        if(t<1.5&&abs(vU.y)>.4){float s=sign(vU.y),ln2=floor(abs(vU.y)/3.4),q=vU.x*s+uTime*(15.+ln2*2.5),k=floor(q/42.),f=fract(q/42.)*42.,on=step(.42,h21(vec2(k,ln2*3.+s+5.)));float lx=abs(fract(abs(vU.y)/3.4)-.5)*3.4;float vf=smoothstep(170.,420.,Ld);gL+=on*vf*(vec3(1.,.86,.62)*exp(-abs(f-14.)*.10)*step(14.,f+13.)*.9*step(s,0.)+vec3(1.,.05,.02)*exp(-abs(f-10.)*.22)*.9*step(0.,s))*exp(-lx*lx*.9)*uNight*2.;gC=on*vf;}}
      diffuseColor.rgb=c;}`, fcR: `{float t=floor(vT+.5);vec2 w=vWPos.xz;float px=length(fwidth(w))+1e-4,n=texture2D(uNoise,w*.021).r,n2=texture2D(uNoise,w*.17).g,dk=1.-smoothstep(.03,.25,px);vec3 c;gR=.9;gN=0.;gL=vec3(0.);
      if(t<.5){vec2 f=fract(w/.6);float j=(1.-smoothstep(0.,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y))))*dk;c=mix(vec3(.222,.218,.205),vec3(.186,.183,.175),step(.5,fract(floor(w.x/2.4)*.5+floor(w.y/2.4)*.5)))*(.74+.36*n+.2*n2)*(1.-.34*j);}
      else if(t<2.5){float jl=abs(fract(vU.y/3.4)-.5)*3.4;c=(t<1.5?vec3(.069,.070,.075):vec3(.093,.092,.093))*(.66+.5*n+.36*n2);c*=1.+.068*(1.-smoothstep(.25,.6,abs(jl-.85)))-.09*(1.-smoothstep(0.,.42,abs(jl-1.7)));c*=mix(vec3(1.42,1.38,1.32),vec3(1.),uNight);gR=.80-.10*n;}
      else if(t<4.5){if(t>3.5&&fract(vU.x/8.)>.42)discard;c=vec3(.79,.78,.71)*(.60+.3*n);gR=.62;}
      else if(t<5.5){float al;c=paving(vU,px*.7,n,n2,al);}
      else if(t<6.5){float ri=1.-smoothstep(.05,.05+px,abs(abs(vU.y)-.72));c=mix(vec3(.24,.22,.19)*(.6+.8*n2),vec3(.5),ri);}
      else{if(fract(vU.y)>.5)discard;c=vec3(.76,.75,.72)*(.68+.3*n);}
      if(uWet>.02){gN=genangan(uNoise,w);c*=1.-(.32+.19*gN)*uWet;gR=mix(gR,mix(.33,.10,gN),uWet);}
      if(uNight>.02&&t<2.5){float la=abs(fract(vU.x/34.+.5)-.5)*34.;gL=vec3(1.,.62,.31)*(exp(-la*la*.011)*(t<.5?1.15:.85)+.16)*uNight*.38;}
      diffuseColor.rgb=c;}`, fe: 'totalEmissiveRadiance+=diffuseColor.rgb*gL*3.4*nyala(vWPos);', fr: 'roughnessFactor=gR;', fnR: '', fn: `{
        float dist=length(vViewPosition);
        if(uWet>.02 || dist<75.){
          vec2 q=teksturAspal(uNoise,vWPos.xz,uWet,gN,uTime,1.-smoothstep(8.,29.,dist));
          normal=normalize(mat3(viewMatrix)*vec3(q.x,1.,q.y));
        }
      }`, fa: `{
        vec2 jarak=vWPos.xz-uTapak[0].xy;
        if(uTapak[0].w>.5 && dot(jarak,jarak)<225. && uSem<.5){
          float gelap=.32*exp(-dot(jarak,jarak)*.026);
          for(int i=1;i<=4;i++){
            if(float(i)>uTapak[0].w)break;
            vec2 df=vWPos.xz-uTapak[i].xy;
            float tinggi=uTapak[i].z;
            gelap+=.84*exp(-dot(df,df)/(.98+tinggi*.8)-tinggi*.86);
          }
          float ao=1.-min(.92,gelap);
          reflectedLight.indirectDiffuse*=ao;
          reflectedLight.indirectSpecular*=ao;
          reflectedLight.directDiffuse*=ao;
          reflectedLight.directSpecular*=ao;
          totalEmissiveRadiance*=ao;
        }
      }` }, { uTapak: { value: this.tapak } });
    this.mG.polygonOffset = false;
    this.mA = std({ ...base, ...LUBANG }, { key: 'area', vp: 'varying float vT;', vt: 'vT=position.y;transformed.y=0.;', vn: 'objectNormal=vec3(0.,1.,0.);', fp: AIR_JALAN + LAHAN + PAVING + CAT_LANDAS + WARNA_AIR + 'varying float vT;float gR,gW,gN=0.,gK=0.,gA=0.,gH=0.;', ak: 'gl_FragColor.a=1.+.6*gH;',
      fc: `{float t=floor(vT+.5);vec2 w=vWPos.xz;float n=texture2D(uNoise,w*.013).r,n2=texture2D(uNoise,w*.11).g,n3=texture2D(uNoise,w*.7).b;vec3 c;gR=.95;gW=0.;bool lap=t>2.5&&t<3.5;gH=t<.5||abs(t-7.)<.1||t>1.5&&t<3.5||t>5.5&&t<6.5?1.:t>4.5&&t<5.5?.4:0.;vec3 gr=gH>0.?tanahRumput(w,length(vWPos-cameraPosition),t>1.5&&!lap?.75:0.):vec3(0.);
      if(t<.5||abs(t-7.)<.1)c=gr;else if(t<1.5){gW=1.;c=warnaAir(w,n);gR=.09;}else if(t<2.5)c=gr*.72;else if(t<3.5)c=gr*mix(vec3(.88,1.12,.86),vec3(1.12,1.38,1.06),smoothstep(.46,.54,abs(fract(w.x/18.)*2.-1.)));else if(t<4.5){gK=1.;c=paving(w,length(fwidth(w))*.7+1e-4,n,n2,gA);}else if(t<5.5)c=mix(vec3(.36,.25,.15),vec3(.27,.22,.13),n)*(.6+.6*n2);
      else if(t<6.5)c=mix(gr,vec3(.5),step(.66,texture2D(uNoise,w*.31).a)*.6);else if(t<8.5)c=vec3(.45,.16,.1)*(.8+.3*n2);else if(t<9.5){float px=length(fwidth(w))*.7+1e-4,ks;gK=1.;c=pelat(w,px,n,n2,gA)*.86;c=catLandas(c,w,px,n,n2,ks);gA*=1.-ks;}else if(t<10.5)c=vec3(.72,.62,.45)*(.8+.3*n2);else{gK=1.;c=pelat(w,length(fwidth(w))*.7+1e-4,n,n2,gA);}
      if(gK>.5&&uWet>.02){gN=genangan(uNoise,w);c*=1.-(.30+.20*gN)*uWet;}else c*=1.-.35*uWet*(1.-gW);diffuseColor.rgb=c;}`, fr: 'roughnessFactor=gK>.5?mix(.86,mix(.36,.066,gN),uWet):mix(gR,gR*.55,uWet);', fn: 'if(gK>.5){float dj=length(vViewPosition);if(uWet>.02||dj<60.){vec2 q=teksturAspal(uNoise,vWPos.xz,uWet,gN,uTime,1.-smoothstep(8.,29.,dj))*.7;normal=normalize(mat3(viewMatrix)*vec3(q.x,1.,q.y));}}if(gW>.5){vec2 q=texture2D(uNoise,vWPos.xz*.035+uTime*.012).rg+texture2D(uNoise,vWPos.xz*.11-uTime*.02).gb-1.;vec3 k=normalize(vec3(q.x*.13,1.,q.y*.13));normal=normalize((viewMatrix*vec4(k,0.)).xyz);}' });
    // terrain: petak kisi mengikuti kamera; darat datar, dasar laut dari peta kedalaman
    const ring = (inner, outer, st) => { const n = Math.round(outer * 2 / st) + 1, p = [], ix = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) p.push(-outer + i * st, 0, -outer + j * st); for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const x = -outer + (i + .5) * st, z = -outer + (j + .5) * st; if (Math.max(Math.abs(x), Math.abs(z)) < inner) continue; const a = j * n + i; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; };
    const GY = `vec4 gS(vec2 xz){vec2 u=(xz-uGrid.xy)/(uGrid.z*uGridN);vec2 s=texture2D(uGround,clamp(u,0.,1.)).rg*255.;float sd=s.x-128.,dp=s.y*.25;return vec4(sd,dp,sd>0.?0.:-min(-sd*.22,max(dp,1.6)),0.);}`;
    this.GY = GY; const T = { key: 'terrain', vp: UNIV + GY, vt: 'vec2 wx=(modelMatrix*vec4(position,1.)).xz;transformed.y=gS(wx).z;', fp: GY + LAHAN + 'float gR,gH=0.;vec3 gE=vec3(0.);', ak: 'gl_FragColor.a=1.+.6*gH;',
      fc: `{vec2 w=vWPos.xz;vec4 g=gS(w);float n=texture2D(uNoise,w*.009).r,n2=texture2D(uNoise,w*.09).g,n3=texture2D(uNoise,w*.6).b;vec2 mu=(w-uMapR.xy)/uMapR.z;vec3 c;gR=.95;float L=length(vWPos-cameraPosition);
      vec3 sand=vec3(.70,.60,.43)*(.75+.35*n2+.15*n3);float pb=1.-smoothstep(235.,310.,distance(w,vec2(-9500.,-12440.)));vec3 ps=mix(sand,vec3(.70,.625,.49)*(.80+.24*n2+.14*n3),pb);
      if(g.x>0.){bool im=all(greaterThan(mu,vec2(.001)))&&all(lessThan(mu,vec2(.999)))&&w.y>-11600.;
        if(im){vec3 m=texture2D(uMap,mu).rgb,lh=lahan(w,m,n,n2);float gn=lh.x,cb=lh.y,ru=lh.z,nr=1.-smoothstep(14.,70.,L),n4=texture2D(uNoise,w*2.3).r;gH=ru;
          vec2 pv=w*vec2(4.6,9.2);pv.x+=.5*mod(floor(pv.y),2.);vec2 pf=fract(pv),pi2=floor(pv);float nat=max(1.-smoothstep(.02,.09,min(pf.x,1.-pf.x)),1.-smoothstep(.04,.16,min(pf.y,1.-pf.y)));vec3 pav=mix(vec3(.245,.232,.215),vec3(.29,.175,.14),smoothstep(.66,.68,texture2D(uNoise,w*.0022+.7).b)*.8)*(.78+.36*h21(pi2));pav*=mix(.86,1.-.5*nat,nr);
          vec3 be=vec3(.255,.246,.229)*(.86+.22*n4);vec2 sl=fract(w/vec2(4.,4.));be*=1.-.35*(1.-smoothstep(.0,.012,min(min(sl.x,1.-sl.x),min(sl.y,1.-sl.y))))*nr;
          vec2 gt=w/1.2,gi=floor(gt),gf=fract(gt);float gj=(1.-smoothstep(.0,.022,min(min(gf.x,1.-gf.x),min(gf.y,1.-gf.y))))*nr;vec2 gb=fract(w/vec2(9.6,9.6));float gp=1.-step(.075,min(gb.x,gb.y));vec3 gra=mix(vec3(.262,.256,.246),vec3(.17,.168,.166),gp*.8)*(.93+.10*h21(gi)*nr)*(.84+.18*n4+.16*n2)*(1.-.3*gj);vec3 ker=mix(mix(be,pav,smoothstep(.46,.5,texture2D(uNoise,w*.0065+.31).g)),gra,cb*.9);float lm=smoothstep(.56,.74,n2*.6+n3*.4);ker=mix(ker,ker*vec3(.52,.55,.45),lm*.8*(1.-cb*.85));float ol=smoothstep(.70,.80,texture2D(uNoise,w*.14+.2).r)*smoothstep(.55,.7,texture2D(uNoise,w*.013+.6).g);ker*=1.-.38*ol*(1.-cb*.7);
          vec3 rum=tanahRumput(w,L,1.-gn);
          vec3 dt=mix(ker*(.72+.42*n2+.18*n3),rum,ru);float dn=step(.965,h21(floor(w*5.5)))*nr*step(.35,n2);vec2 df=fract(w*5.5)-.5;dt=mix(dt,mix(vec3(.30,.19,.06),vec3(.16,.17,.05),h21(floor(w*5.5)+3.)),dn*(1.-smoothstep(.16,.24,length(df*vec2(1.,1.9)))));
          if(uSem>.5){float lg=dot(m,vec3(.3,.5,.2));m=mix(m,lg*vec3(.72,1.12,.92),.7);dt=mix(dt,dot(dt,vec3(.33))*vec3(.92,1.04,1.06),.75);}float gen=smoothstep(.60,.66,texture2D(uNoise,w*.021+.13).b)*(1.-ru)*max(uWet,.0);gR=mix(mix(.95,.5,uWet),.05,gen);dt*=1.-.5*gen;c=mix(dt,m*.72,smoothstep(500.,2600.,L));
          // dari jauh: petak atap dan lampu kota, supaya kota di luar jangkauan model rumah tidak tampak kosong
          if(L>650.){float ur=(1.-gn)*(1.-smoothstep(-.004,.02,m.b-m.r))*(1.-.75*smoothstep(.62,.8,n)),pl=length(fwidth(w)),fa=smoothstep(650.,2300.,L);vec2 bq=w/vec2(15.,12.)+n2*.3;float bt=h21(floor(bq)),nb=1.-smoothstep(5.,13.,pl);c*=mix(1.,.55+.85*bt,ur*fa*nb*.8);c=mix(c,c*vec3(1.18,.92,.80),ur*fa*step(.55,h21(floor(bq)+5.))*nb*.7);
            if(uNight>.03){vec2 q=w/31.;float t1=h21(floor(q)+3.),nl=1.-smoothstep(9.,24.,pl),ti=smoothstep(.42+pl/31.,.12,length(fract(q)-.5))*step(.50,t1)*(.4+1.3*t1),ra=.30+1.1*smoothstep(.40,.66,texture2D(uNoise,w*.0009+.4).r);float jl=smoothstep(.16,.05,(m.r-m.b)/max(m.r,.01))*smoothstep(.30,.18,m.r)*(1.-gn);gE=(mix(vec3(1.,.60,.28),vec3(1.,.86,.66),step(.6,h21(floor(w/900.))))*mix(.16,ti,nl)*ur*ra*.55+vec3(1.,.62,.28)*jl*.55)*uNight*fa;}}}
        else{float n4=texture2D(uNoise,w*2.3).r;vec3 rm=tanahRumput(w,L,.6);rm=mix(rm,vec3(.30,.25,.17)*(.7+.5*n4),smoothstep(.58,.74,n+(n2-.5)*.3)*.75);ps*=.9+.2*n4;ps*=1.-.16*pb*smoothstep(.55,.75,texture2D(uNoise,w*.35).r);float bs=1.-smoothstep(1.5,8.,g.x+n2*5.);ps*=1.-.38*bs*pb;gR=mix(gR,.45,bs*pb);gH=smoothstep(12.+54.*pb,30.+62.*pb,g.x+n2*10.);c=mix(ps,rm,gH);}}
      else{float dp=-vWPos.y;vec3 coral=mix(vec3(.34,.25,.2),vec3(.2,.27,.19),n2);coral=mix(coral,vec3(.5,.24,.28),step(.62,n3)*.6);float rf=smoothstep(.44,.6,texture2D(uNoise,w*.012).g)*(1.-smoothstep(5.,14.,dp))*smoothstep(1.4,2.4,dp)*step(w.y,-14000.);bool north=w.y<-14000.;c=mix(north?sand*vec3(.95,1.,.95):mix(sand*.55,vec3(.2,.18,.13),.5),coral,rf);c=mix(c,ps*vec3(.60,.62,.60),pb*(1.-smoothstep(1.5,7.,dp)));c*=mix(1.,.55,smoothstep(6.,40.,dp));
        float ca=texture2D(uNoise,w*.05+uTime*.022).r-texture2D(uNoise,w*.053-uTime*.019+.5).g;c*=.88+smoothstep(.09,.0,abs(ca))*(.28+.5*uUnder)*exp(-dp*.09)*(1.-uNight)*smoothstep(.9,1.7,dp);if(vWPos.y<${SEA.toFixed(1)})c*=.8;}
      c*=1.-.3*uWet;diffuseColor.rgb=c;}`, fe: 'totalEmissiveRadiance+=gE*nyala(vWPos);', fr: 'roughnessFactor=gR;', fn: '{vec2 e=vec2(24.,0.);vec4 g=gS(vWPos.xz);if(g.x<4.){vec3 k=normalize(vec3(gS(vWPos.xz-e.xy).z-gS(vWPos.xz+e.xy).z+(texture2D(uNoise,vWPos.xz*.05).r-.5)*9.,48.,gS(vWPos.xz-e.yx).z-gS(vWPos.xz+e.yx).z+(texture2D(uNoise,vWPos.xz*.05).g-.5)*9.));normal=normalize((viewMatrix*vec4(k,0.)).xyz);}}' };
    this.mT = std({ polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 40, ...LUBANG }, T); this.kl = new Kali(this); this.terr = (RINGAN ? [[ring(0, 640, 32), 32], [ring(576, 2560, 128), 128], [ring(2080, 26000, 1040), 1040]] : [[ring(0, 640, 16), 16], [ring(576, 2560, 64), 64], [ring(2080, 26000, 520), 520]]) /* lubang tiap lempeng lebih kecil dari lempeng di dalamnya, karena masing-masing bergeser sendiri mengikuti kamera */.map(([g, s], i) => { const m = new THREE.Mesh(g, this.mT); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = -30; m.snap = s; m.position.y = -i * .06; this.root.add(m); return m; });
  }

  // ---------- pohon ----------
  mTrees() {
    const c = document.createElement('canvas'); const detail = !!this.q.ao, size = detail ? 1024 : 512;
    c.width = c.height = size;
    const x = c.getContext('2d');
    let biji = 413;
    const R = () => (biji = (Math.imul(1664525, biji) + 1013904223) >>> 0) / 4294967296;
    x.scale(size / 512, size / 512); // atlas: kiri-atas gugus daun, kanan-atas pelepah, bawah tajuk utuh & palem jauh
    const leaf = (X, Y, l, w, a, col) => { x.save(); x.translate(X, Y); x.rotate(a); x.fillStyle = col; x.beginPath();
      x.moveTo(0, 0);
      x.bezierCurveTo(l * .31, -w * .77, l * .73, -w * .57, l, 0);
      x.bezierCurveTo(l * .64, w * .51, l * .44, w * .73, 0, 0);
      x.fill();
      if (detail) {
        x.fillStyle = 'rgba(237,245,152,.19)';
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .58, -w * .57, l, 0); x.fill();
      }
      x.restore();
    }, green = (k) => `rgb(${20 + k * 80 | 0},${61 + k * 85 | 0},${32 + k * 29 | 0})`;
    for (let i = 0; i < 860; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * (108 - i * .02); leaf(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 12 + R() * 11, 5 + R() * 4, R() * 6.28, green(clamp(i / 860 * .75 + R() * .35 - .08, 0, 1))); }
    x.save(); x.beginPath(); x.rect(258, 0, 254, 256); x.clip(); x.strokeStyle = '#809245'; x.lineWidth = 4; x.beginPath(); x.moveTo(385, 254); x.lineTo(385, 6); x.stroke();
    for (let y = 8; y < 251; y += 4.1) {
      const l = 116 * Math.sin(Math.PI * (.015 + y / 296)) ** .7;
      for (const s of [1, -1]) {
        const angle = .28 + .32 * (1 - y / 250) + .13 * R();
        leaf(385, y, l * (.73 + R() * .35), 4.6 + R() * 2, s > 0 ? -angle : Math.PI + angle, green(.19 + R() * .72));
      }
    }
    x.restore();
    for (let i = 0; i < 1100; i++) { const a = R() * 6.28, r = Math.sqrt(R()), X = 128 + Math.cos(a) * r * 112 * (1 + .12 * Math.sin(a * 5)), Y = 350 + Math.sin(a) * r * 74; leaf(X, Y, 13, 8, R() * 6.28, green(clamp(.75 - (Y - 280) / 170 + R() * .35, 0, 1))); } x.fillStyle = '#54432f'; x.fillRect(122, 410, 13, 102);
    x.fillRect(381, 330, 8, 182); for (let k = 0; k < 13; k++) { const a = k / 13 * 6.28; for (let t = 0; t < 1; t += .045) leaf(385 + Math.cos(a) * t * 100, 330 + Math.sin(a) * t * 52 + t * t * 46, 24, 6, a + (R() - .5) * 2.4, green(.3 + R() * .6)); }
    const im = x.getImageData(0, 0, size, size), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 56; d[i + 1] = 84; d[i + 2] = 30; } const t = new THREE.DataTexture(new Uint8Array(d.buffer), size, size); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; this.leafT = t;
    const G = () => ({ p: [], n: [], u: [], i: [], f: [] }), q = (g, a, b, c2, d2, n, u, fl) => { const o = g.p.length / 3; g.p.push(...a, ...b, ...c2, ...d2); for (let k = 0; k < 4; k++) { g.n.push(...n); g.f.push(fl); } g.u.push(u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]); g.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    // Batang: cincin-cincin bulat bernormal halus, melebar di pangkal (banir), sedikit meliuk. uv = (keliling, tinggi).
    const trunk = (g, h, r0, r1, { bend = 0, n = detail ? 10 : 7, m = detail ? 6 : 3, banir = 0, liuk = 0, x0 = 0, y0 = 0, z0 = 0, ax = 0, az = 0, f = 1 } = {}) => { const o = g.p.length / 3; for (let j = 0; j <= m; j++) { const t = (j / m) ** 1.35, y = y0 + h * t, k0 = (r0 + (r1 - r0) * t), cx = x0 + bend * t * t + ax * t + Math.sin(t * 5.1) * liuk, cz = z0 + az * t + Math.cos(t * 4.3) * liuk - liuk; for (let k = 0; k <= n; k++) { const a = k / n * 6.2832, k1 = banir * Math.exp(-t * h * 2.1), r = k0 * (1 + k1 * (.55 + .45 * Math.cos(a * 3 + .7))); g.p.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); g.n.push(Math.cos(a), k1 * .35, Math.sin(a)); g.u.push(k / n, y); g.f.push(f); } } for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = o + j * (n + 1) + k; g.i.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1); } };
    const near = G(); trunk(near, 5.1, .36, .22, { banir: .75, liuk: .1 }); for (let k = 0; k < (detail ? 6 : 4); k++) { const a = k * 2.399 + .5, l = 1.7 + (k % 3) * .5; trunk(near, 1.9 + (k % 2) * .7, .13, .045, { n: 5, m: 2, x0: .06, y0: 4.3 + (k % 4) * .24, z0: -.05, ax: Math.cos(a) * l, az: Math.sin(a) * l }); } const L = [.004, .004, .496, .496]; for (let k = 0; k < 44; k++) { const a = k * 2.399, y = 1 - (k + .5) / 44 * 1.42, r = Math.sqrt(Math.max(.05, 1 - y * y)), c2 = [Math.cos(a) * r * (3.1 + (k * 7 % 5) * .3), 7.2 + y * 2.5, Math.sin(a) * r * (3.1 + (k * 7 % 5) * .3)], n = new V3(Math.cos(a) * r, y + .35, Math.sin(a) * r).normalize(), s = 1.4 + (k % 4) * .22, t1 = new V3(-Math.sin(a + k), .4 * Math.sin(k * 3), Math.cos(a + k)).normalize(), t2 = new V3().crossVectors(t1, n).normalize(), e = (i, j) => [c2[0] + (t1.x * i + t2.x * j) * s, c2[1] + (t1.y * i + t2.y * j) * s, c2[2] + (t1.z * i + t2.z * j) * s]; q(near, e(-1, -1), e(1, -1), e(1, 1), e(-1, 1), n.toArray(), L, 0); }
    // Lengkungan dan normal mengikuti tulang pelepah sampai ujung daun.
    const palm = G(), fronds = detail ? 17 : 12, segments = detail ? 5 : 3;
    trunk(palm, 9, .23, .14, { bend: .5, m: detail ? 9 : 4, banir: .8, f: 2 });
    for (let k = 0; k < fronds; k++) {
      const a = k * 2.39996, dx = Math.cos(a), dz = Math.sin(a);
      const up = .98 - (k + .5) / fronds * 1.24;
      const len = 3.52 + Math.sin(k * 7.3) * .48 + .58 * (1 - Math.abs(up));
      function point(f, side) {
        const r = len * f, w = (.68 + .29 * Math.sin(Math.PI * f)) * side;
        return [.5 + dx * r - dz * w, 9 + up * r - .135 * r * r, dz * r + dx * w];
      }
      for (let j = 0; j < segments; j++) {
        const f = j / segments, t = (j + 1) / segments;
        const dy = up - .135 * len * (f + t);
        q(palm, point(f, -1), point(f, 1), point(t, 1), point(t, -1),
          new V3(-dx * dy, 1, -dz * dy).normalize().toArray(),
          [.51, .494 - f * .49, .995, .494 - t * .49], 0);
      }
    }
    const bb = (u, w, h) => { const g = G(); for (let k = 0; k < 2; k++) { const a = k * 1.57 + .4, c2 = Math.cos(a) * w, s = Math.sin(a) * w; q(g, [-c2, 0, -s], [c2, 0, s], [c2, h, s], [-c2, h, -s], [0, 1, 0], u, 0); } return g; };
    const mk = (g) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.n, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); b.setAttribute('aF', new THREE.Float32BufferAttribute(g.f, 1)); b.setIndex(g.i); return b; };
    this.tg4 = [mk(near), mk(palm), mk(bb([.004, .998, .496, .52], 4.6, 10.4)), mk(bb([.51, .998, .995, .52], 4.2, 11.6))];
    const vp = `${ANGIN}uniform vec4 uGoy;attribute vec4 iT;attribute vec2 iK;attribute float aF;varying vec2 vU;varying float vF;varying float vR;varying float vH;${'vec3 rx(vec3 v,vec3 k,float a){float c=cos(a),s=sin(a);return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c);}'}
      void tree(inout vec3 P,inout vec3 N){vU=uv;vF=aF;vR=fract(iT.w*7.3);vH=position.y;float a=iT.w*6.28*3.,c=cos(a),s=sin(a);P*=iT.z;P.xz=vec2(P.x*c-P.z*s,P.x*s+P.z*c);N.xz=vec2(N.x*c-N.z*s,N.x*s+N.z*c);float w=max(P.y-1.,0.);
      vec3 W=angin((modelMatrix*vec4(iT.x,6.,iT.y,1.)).xyz);float l=min(W.y,26.),b=w*w*.0009,f=iT.x*.7+iT.y*1.3;vec2 d=W.xz/max(W.y,.01);
      P.xz+=d*b*(l*.9+l*l*.055+l*.55*sin(uTime*(1.25+vR*.5)+f))+vec2(-d.y,d.x)*b*l*.34*sin(uTime*(.93+vR*.4)+f*1.7);
      if(aF<.5){float g=min(l,17.);
        if(uv.x>.505){vec2 e=position.xz-vec2(.5,0.);float r=length(e)*smoothstep(3.5,8.5,position.y),q=uTime*(2.3+g*.16)+f-r*.8+3.*atan(e.y,e.x);P.xz+=d*r*g*(.017+.0050*r)*(1.+.22*sin(q*.7));P.y+=r*g*.013*sin(q)-r*r*g*g*.00022;}
        else{float q=uTime*(3.3+g*.42)+dot(position,vec3(1.7,2.3,3.1))+f;P+=vec3(sin(q),.55*sin(q*1.31+1.),cos(q*.87))*min(.019*g,.15)*smoothstep(3.,6.,position.y);}}
      P.xz+=(vec2(cos(uGoy.w),sin(uGoy.w))*(.6+.4*sin(uTime*4.1+iT.x*.05))+vec2(sin(uTime*7.+iT.y),cos(uTime*6.3+iT.x))*.18)*w*w*.03*uGoy.z;
      if(iK.x>0.&&uTime>iK.x){float t=min((uTime-iK.x)/1.1,1.);vec3 ax=vec3(sin(iK.y),0.,-cos(iK.y));float g=-1.5*t*t+(t>=1.?0.:0.);P=rx(P,ax,g);N=rx(N,ax,g);}P.xz+=iT.xy;}`;
    this.mTr = std({ side: 2, roughness: .85 }, { key: 'pohon', vp, vn: 'vec3 pP=position,pN=normal;tree(pP,pN);objectNormal=pN;', vt: 'transformed=pP;', fp: 'varying vec2 vU;varying float vF;varying float vR;varying float vH;uniform sampler2D tL;uniform vec4 uPudar;float gKu;', fc: `gKu=0.;if(vF>.5){float jr=length(fwidth(vWPos)),dk=1.-smoothstep(.004,.03,jr);vec2 k=vec2(vU.x*4.,vU.y*.62);float bs=texture2D(uNoise,k*vec2(1.,.55)+vR).r,hl=texture2D(uNoise,k*vec2(3.,1.1)+vR*3.).g;
      if(vF>1.5){float ph=vU.y*5.2+.18*sin(vU.x*12.566)+(bs-.5)*.5,rg=abs(fract(ph)-.5)*2.;gKu=mix(.5,smoothstep(.05,.45,rg)+(hl-.5)*.35,dk);diffuseColor.rgb=mix(vec3(.235,.205,.165),vec3(.31,.285,.24),bs)*(.52+.5*gKu)*(.86+.3*hl);}
      else{float a=vU.x*6.2832,al=abs(sin(a*3.5+vU.y*1.1+(bs-.5)*5.5))*.6+abs(sin(a*6.+(hl-.5)*6.-vU.y*2.3))*.4;gKu=mix(.5,al,dk);vec3 kc=mix(vec3(.155,.118,.082),vec3(.265,.225,.178),bs);diffuseColor.rgb=kc*(.42+.72*gKu)*(.85+.32*hl);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.205,.115),smoothstep(.55,.72,bs)*.4*(1.-smoothstep(.5,3.4,vH)));}
      diffuseColor.rgb*=.62+.38*smoothstep(0.,.55,vH);}else{vec4 q=texture2D(tL,vU);if(q.a<.42)discard;vec3 lc=pow(q.rgb,vec3(1.05));lc=mix(vec3(dot(lc,vec3(.3,.6,.1))),lc,.72)*mix(vec3(.70,.77,.66),vec3(1.08,1.02,.75),vR)*mix(.62,1.2,smoothstep(4.2,9.2,vH))*(.72+.5*texture2D(uNoise,vWPos.xz*.05+vWPos.y*.09).g);diffuseColor.rgb=lc;}{vec3 fo=uNearC+vec3(0.,uPudar.x,0.)-cameraPosition;float fl=length(fo);vec3 fd=fo/fl,fw=vWPos-cameraPosition;float ft=dot(fw,fd);float fr=length(fw-fd*ft);float fa=max(1.-smoothstep(uPudar.x,uPudar.y,length(fw)),(1.-smoothstep(uPudar.z,uPudar.w,fr))*step(ft,fl-uPudar.x/3.)*step(0.,ft)*step(fl,220.));fa=max(fa,uShow*(1.-smoothstep(40.,52.,length(vWPos.xz-uNearC.xz))));fa=smoothstep(.16,.79,fa);if(fa*1.34>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}`, fn: `if(!gl_FrontFacing&&vF<.5)normal=-normal;if(vF<.5)normal=normalize(mix(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz,.25));else{vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1),ku=.03;normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(gKu)*r1+dFdy(gKu)*r2)*ku);}`, fa: `reflectedLight.indirectSpecular*=.19;reflectedLight.directSpecular*=.24;
      if(vF<.5){
        float tembus=pow(max(0.,dot(normalize(vWPos-cameraPosition),uSunDir)),3.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uZen*.44+uSunCol*(.014+.14*tembus))*smoothstep(.6,8.8,vH);
      }` }, { tL: { value: t } });
    this.dTr = depthOf({ key: 'pohon', vp, vt: 'vec3 pN=normal;tree(transformed,pN);', dp: 'varying vec2 vU;varying float vF;uniform sampler2D tL;', dc: 'if(vF<.5&&texture2D(tL,vU).a<.42)discard;' }, { tL: { value: t } });
    // lampu jalan
    const jala = (dekat) => { const lg = new THREE.BufferGeometry(), P = [], N = [], F = [], I = [], bx = (x0, y0, z0, x1, y1, z1, f) => { const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), o = P.length / 3; P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array); for (let k = 0; k < 24; k++) F.push(f); I.push(...[...b.index.array].map((v) => v + o)); };
    // Tiang meruncing dengan alas, penopang miring, rumah lampu dan panel LED.
    const tiang = (r0, r1, h, y, z = 0, miring = 0) => {
      const b = new THREE.CylinderGeometry(r1, r0, h, dekat ? detail ? 9 : 6 : 3, 1, true).rotateX(miring).translate(0, y, z);
      const o = P.length / 3; P.push(...b.attributes.position.array); N.push(...b.attributes.normal.array);
      for (let j = 0; j < b.attributes.position.count; j++) F.push(0);
      for (const i of b.index.array) I.push(o + i);
    };
    if (dekat) { tiang(.19, .136, .85, .425); tiang(.114, .066, 7.45, 4.48); } else tiang(.15, .072, 8.2, 4.1);
    tiang(.074, .065, 1.31, 8.55, .51, .93);
    tiang(.065, .055, 1.56, 8.94, 1.77, 1.55);
    bx(-.21, 8.87, 1.82, .21, 9.035, 2.94, 0);
    bx(-.173, 8.823, 1.86, .173, 8.874, 2.90, 1);
    lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); lg.setAttribute('aF', new THREE.Float32BufferAttribute(F, 1)); lg.setIndex(I); return lg; }; this.lampG = jala(1); this.lampJ = jala(0);
    const vpL = 'attribute vec3 iL;attribute vec2 iK;attribute float aF;varying float vF;', vtL = 'if(iL.z>50.)transformed=vec3(transformed.x*.8,transformed.y*.50,transformed.z*(transformed.y>8.?.42:.8));vF=aF;if(iK.x>0.&&uTime>iK.x){float t=min((uTime-iK.x)/.7,1.);float g=1.5*t*t;transformed=vec3(transformed.x,transformed.y*cos(g),transformed.z+transformed.y*sin(g));vF*=.0;}transformed.xz=vec2(transformed.x*lc+transformed.z*ls,-transformed.x*ls+transformed.z*lc)+iL.xy;', putar = 'float la=iL.z>50.?iL.z-100.:iL.z,lc=cos(la),ls=sin(la);', sL = { vn: putar + 'objectNormal.xz=vec2(normal.x*lc+normal.z*ls,-normal.x*ls+normal.z*lc);', fp: 'varying float vF;', fc: 'diffuseColor.rgb=vec3(.42,.43,.44);{vec2 fo=uNearC.xz-cameraPosition.xz;float fl=length(fo)+.01;vec2 fd=fo/fl,fw=vWPos.xz-cameraPosition.xz;float ft=dot(fw,fd);if(ft>-1.&&ft<fl&&length(fw-fd*ft)<.5+fl*.08)discard;}', fe: 'totalEmissiveRadiance+=vF*mix(vec3(1.,.66,.30),vec3(1.,.86,.64),smoothstep(-.1,.6,sin(vWPos.x*.0031+1.7*sin(vWPos.z*.0019))*cos(vWPos.z*.0027+vWPos.x*.0011)))*uNight*16.*nyala(vWPos);' };
    // tiang di sekitar kamera memakai bentuk rinci dan membayangi jalan; sisanya bentuk sederhana, yang menciut bila sudah digantikan
    this.uLd = { value: new THREE.Vector3() }; this.mL = std({ metalness: .6, roughness: .5 }, { key: 'lampu', vp: vpL, vt: vtL, ...sL }); this.mLj = std({ metalness: .6, roughness: .5 }, { key: 'lampuJ', vp: vpL + 'uniform vec3 uLd;', vt: vtL + '{vec2 o=(modelMatrix*vec4(iL.x,0.,iL.y,1.)).xz-uLd.xy;if(dot(o,o)<uLd.z)transformed=vec3(0.);}', ...sL }, { uLd: this.uLd });
    const gL = new THREE.InstancedBufferGeometry(), D = this.lampD = new THREE.Mesh(gL, this.mL); gL.index = this.lampG.index; for (const e of ['position', 'normal', 'aF']) gL.setAttribute(e, this.lampG.attributes[e]); for (const [e, k] of [['iL', 3], ['iK', 2]]) { gL.setAttribute(e, new THREE.InstancedBufferAttribute(new Float32Array(400 * k), k)); gL.attributes[e].setUsage(THREE.DynamicDrawUsage); }
    gL.instanceCount = 0; D.customDepthMaterial = depthOf({ key: 'lampu', vp: vpL, vt: putar + vtL }); D.frustumCulled = false; D.castShadow = true; D.visible = false; this.root.add(D);
  }

  // ---------- petak ----------
  dist(k, x, z) { const [a, b] = k.split('_').map(Number), t = this.ts, dx = Math.max(a * t - x, 0, x - (a + 1) * t), dz = Math.max(b * t - z, 0, z - (b + 1) * t); return Math.hypot(dx, dz); }
  /** petak (dan menara) di sekitar titik ini sudah termuat? */
  siap(x, z, r, menara) {
    const t = this.ts; for (let a = Math.floor((x - r) / t); a <= Math.floor((x + r) / t); a++) for (let b = Math.floor((z - r) / t); b <= Math.floor((z + r) / t); b++) { const k = a + '_' + b; if (this.has.has(k) && !this.tiles.get(k)) return false; }
    if (menara) { let ok = true; this.sisi(x, z, 60, () => {}); this.near(x, z, 60, (q) => { if (q.dead || q.atap || q.sem && !this.sem || Math.hypot(q.cx - x, q.cz - z) > q.R + 90) return; if (!q.mesh || q.build && !q.sel) ok = false; }); return ok; } return true;
  }
  stream(x, z, force) {
    const R = this.q.house + 250, t = this.ts, t0 = t, a0 = Math.floor((x - R) / t), a1 = Math.floor((x + R) / t), b0 = Math.floor((z - R) / t), b1 = Math.floor((z + R) / t), L = [];
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k = a + '_' + b; if (this.has.has(k) && !this.tiles.has(k)) { const d = this.dist(k, x, z); if (d < R) L.push([d, k]); } }
    L.sort((p, q) => p[0] - q[0]); for (const [, k] of L) { if (this.loading >= 3) break; this.loading = (this.loading || 0) + 1; this.tiles.set(k, null); this.job({ t: 'tile', url: new URL(this.url + (this.w.pack ? 'packs/' + k.split('_').map((v) => Math.floor(v / this.w.pack)).join('_') : 'tiles/' + k) + '.json', document.baseURI).href, key: k, ts: t, q: this.w.q, menara: this.tw.filter((t) => t.b < 1 && !t.sem && Math.floor(t.cx / t0) + '_' + Math.floor(t.cz / t0) === k).map((t) => ({ h: t.H, b: t.b, p: t.p.map(([X, Z]) => [t.cx + X - Math.floor(t.cx / t0) * t0, t.cz + Z - Math.floor(t.cz / t0) * t0]) })), tanam: TANAM.filter(([a, b]) => Math.floor(a / t) + '_' + Math.floor(b / t) === k), skip: LEWAT.filter(([a, b, c]) => { const [i, j] = k.split('_').map(Number); return a > i * t - c && a < (i + 1) * t + c && b > j * t - c && b < (j + 1) * t + c; }) }, (r) => { this.loading--; if (r) this.ready.push(r); else setTimeout(() => this.tiles.delete(k), 4000); }); }
    this.left = L.length + this.ready.length;
    for (const [k, T] of this.tiles) if (T && this.dist(k, x, z) > R + 1600) this.drop(k, T);
  }
  drop(k, T) { this.root.remove(T.g); T.g.traverse((m) => { const g = m.geometry; if (!g) return; if (g.isInstancedBufferGeometry) { for (const n of ['position', 'normal', 'uv', 'aF', 'aV']) g.deleteAttribute(n); g.index = null; } g.dispose(); }); if (T.slot) this.slots.splice(this.slots.indexOf(T.slot), 1); this.tiles.delete(k); this.pt = null; this.on.drop?.(k, T); }
  make(r) {
    const k = r.key, [a, b] = k.split('_').map(Number), ts = this.ts, g = new THREE.Group(); g.position.set(a * ts, 0, b * ts); const T = { k, g, x: a * ts, z: b * ts, r, cells: [], tree: [], polys: r.polys }, sv = this.saved.get(k) || null; T.sv = sv;
    const flat = (d, m, o) => { const ps = new THREE.BufferAttribute(d.p, 3), uv = d.u && new THREE.BufferAttribute(d.u, 2), ix = new THREE.BufferAttribute(d.i, 1); for (let j = 0; j < (d.k ? 4 : 1); j++) { if (d.k && d.k[j] === d.k[j + 1]) continue; const e = new THREE.BufferGeometry(); e.setAttribute('position', ps); if (uv) e.setAttribute('uv', uv); e.setIndex(ix); if (d.k) e.setDrawRange(d.k[j], d.k[j + 1] - d.k[j]); e.boundingSphere = d.k ? new THREE.Sphere(new V3(d.s[j][0], 0, d.s[j][1]), d.s[j][2]) : new THREE.Sphere(new V3(ts / 2, 0, ts / 2), ts * .8); const q = new THREE.Mesh(e, m); q.renderOrder = o; q.receiveShadow = true; g.add(q); } };
    if (r.A) flat(r.A, this.mA, -19); if (r.G.p.length) flat(r.G, this.mG, -18); this.kl.pasang(T, r, g); this.pt = null;
    if (r.P.n) { T.slot = this.alloc(Math.max(1, r.polys.length)); if (T.slot) { const tumpuk = new Set(); for (const p of r.polys) if (p.b > 1) { const [x, z] = p.p[0]; for (const q of r.polys) if (q === p || City.inP(q.p, x, z)) tumpuk.add(q); } r.polys.forEach((p, i) => { let x = 0, z = 0; for (const q of p.p) { x += q[0] / p.p.length; z += q[1] / p.p.length; } p.cx = x; p.cz = z; p.R = Math.max(...p.p.map((q) => Math.hypot(q[0] - x, q[1] - z))); p.max = 50 + p.h * 9 + Math.min(200, p.R * 3); p.hp = sv?.hp?.[i] ?? p.max; p.h0 = p.h; p.b0 = p.b; p.kt = p.h > 13 && p.s !== HOLY && !tumpuk.has(p) ? Math.round((1 + ((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1) ** 4 * 1.7) * 100) / 100 : 1; this.wb(T.slot[0] + i, 4, x, z, p.h, sandi(p.b, p.kt)); if (this.sem) { p.h *= p.kt; p.b *= p.kt; } const sl = this.savedL.get(k)?.bt?.[i]; if (sl) this.blA.set(sl, (T.slot[0] + i) * 8); const s = sv?.bt?.[i]; if (s) { this.wb(T.slot[0] + i, 0, ...s); p.dead = true; } }); const m = T.pm = this.pmesh(r.P, T.slot[0], this.mP, this.dP, true, sv?.rel); m.castShadow = true; if (r.P.s) { m.sekat = r.P.s; m.material = [this.mP]; m.utuh = [{ start: 0, count: r.P.ix.length, materialIndex: 0 }]; m.tampak = []; m.kolam = Array.from({ length: r.P.s.length / 6 }, () => ({ start: 0, count: 0, materialIndex: 0 })); m.geometry.groups = m.utuh; } g.add(m); T.pg = new Map(); T.polys.forEach((q) => { for (let i = Math.floor((q.cx - q.R) / 100); i <= Math.floor((q.cx + q.R) / 100); i++) for (let j = Math.floor((q.cz - q.R) / 100); j <= Math.floor((q.cz + q.R) / 100); j++) { const k2 = i * 256 + j; let L = T.pg.get(k2); if (!L) T.pg.set(k2, L = []); L.push(q); } }); siapkanDek(T); } else T.polys = []; }
    const H = r.H, C = ts / 4; T.hd = new Float32Array(H.n * 2); if (sv?.houses) for (const [i, t, d] of sv.houses) { T.hd[i * 2] = t; T.hd[i * 2 + 1] = d; }
    for (let c = 0; c < 16; c++) { const s = H.cs[c], e = H.cs[c + 1]; const cx = (c % 4 + .5) * C, cz = ((c >> 2) + .5) * C; if (e > s) { const q = new THREE.InstancedBufferGeometry(), U2 = this.unitHouse(); q.setAttribute('position', U2.p); q.setAttribute('normal', U2.n); q.setAttribute('aV', U2.v); q.setIndex(U2.i); q.setAttribute('iA', new THREE.InstancedBufferAttribute(H.A.subarray(s * 4, e * 4), 4)); q.setAttribute('iB', new THREE.InstancedBufferAttribute(H.B.subarray(s * 4, e * 4), 4)); const it = new THREE.InstancedBufferAttribute(T.hd.subarray(s * 2, e * 2), 2); it.setUsage(THREE.DynamicDrawUsage); q.setAttribute('iT', it); q.boundingSphere = new THREE.Sphere(new V3(cx, 6, cz), C * .78); q.instanceCount = e - s; const m = new THREE.Mesh(q, this.mH); m.customDepthMaterial = this.dH; m.castShadow = m.receiveShadow = true; g.add(m); T.cells.push({ m, cx: T.x + cx, cz: T.z + cz, n: e - s, s }); } }
    const Q = r.T; T.td = new Float32Array(Q.n * 2); if (sv?.trees) for (const [i, t, d] of sv.trees) { T.td[i * 2] = t; T.td[i * 2 + 1] = d; }
    for (let c = 0; c < 16; c++) { const s = Q.cs[c], e = Q.cs[c + 1]; if (e <= s) continue; let mid = s; while (mid < e && Q.T[mid * 4 + 3] < 1) mid++; const cx = (c % 4 + .5) * C, cz = ((c >> 2) + .5) * C, cell = { cx: T.x + cx, cz: T.z + cz, v: [] }; for (const [lo, hi, k2] of [[s, mid, 0], [mid, e, 1]]) { if (hi <= lo) continue; const iT = new THREE.InstancedBufferAttribute(Q.T.subarray(lo * 4, hi * 4), 4), iK = new THREE.InstancedBufferAttribute(T.td.subarray(lo * 2, hi * 2), 2); for (const far of [0, 1]) { const b0 = this.tg4[k2 + far * 2], q = new THREE.InstancedBufferGeometry(); q.index = b0.index; for (const n of ['position', 'normal', 'uv', 'aF']) q.setAttribute(n, b0.attributes[n]); q.setAttribute('iT', iT); q.setAttribute('iK', iK); q.instanceCount = hi - lo; q.boundingSphere = new THREE.Sphere(new V3(cx, 6, cz), C * .8); const m = new THREE.Mesh(q, this.mTr); m.customDepthMaterial = this.dTr; m.visible = false; m.castShadow = !far; m.receiveShadow = !far; g.add(m); cell.v.push([far, m, hi - lo]); } } T.tree.push(cell); }
    if (r.L.length) { const n = r.L.length / 3, q = new THREE.InstancedBufferGeometry(); q.index = this.lampJ.index; for (const e of ['position', 'normal', 'aF']) q.setAttribute(e, this.lampJ.attributes[e]); q.setAttribute('iL', new THREE.InstancedBufferAttribute(r.L, 3)); T.ld = new Float32Array(n * 2); q.setAttribute('iK', new THREE.InstancedBufferAttribute(T.ld, 2)); q.instanceCount = n; q.boundingSphere = new THREE.Sphere(new V3(ts / 2, 5, ts / 2), ts * .75); T.lamp = new THREE.Mesh(q, this.mLj); g.add(T.lamp); }
    g.traverse((m) => { m.updateMatrixWorld(); }); this.root.add(g); g.updateMatrixWorld(true); this.tiles.set(k, T); this.on.tile?.(k, T); this.env.mark();
  }
  /** isi daftar tiang lampu rinci di sekitar kamera */
  lampuDekat(cam) {
    const g = this.lampD.geometry, L = g.attributes.iL, K = g.attributes.iK, y = Math.max(0, cam.y - 6); let R = Math.sqrt(Math.max(0, this.q.lampu[0] ** 2 - y * y)), n = 0;
    for (;;) {
      n = 0; for (const T of this.tiles.values()) { if (!T?.lamp) continue; const a = T.r.L, X = cam.x - T.x, Z = cam.z - T.z; if (X < -R || Z < -R || X > this.ts + R || Z > this.ts + R) continue;
        for (let i = 0, j = 0; i < a.length; i += 3, j += 2) { const p = a[i] - X, q = a[i + 1] - Z; if (p * p + q * q >= R * R) continue; if (n < 400) { L.array[n * 3] = T.x + a[i]; L.array[n * 3 + 1] = T.z + a[i + 1]; L.array[n * 3 + 2] = a[i + 2]; K.array[n * 2] = T.ld[j]; K.array[n * 2 + 1] = T.ld[j + 1]; } n++; } }
      if (n <= 400) break; R *= .75; }
    this.uLd.value.set(cam.x, cam.z, R * R); g.instanceCount = n; this.lampD.visible = n > 0; if (n) { L.clearUpdateRanges(); L.addUpdateRange(0, n * 3); K.clearUpdateRanges(); K.addUpdateRange(0, n * 2); L.needsUpdate = K.needsUpdate = true; }
  }
  unitHouse() { if (this.uh) return this.uh; const v = [], ix = []; const Q = (a, b, c, d, f) => { const o = v.length / 4; for (const p of [a, b, c, d]) v.push(...p, f); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }, h = .5; Q([h, 0, -h], [h, 1, -h], [h, 1, h], [h, 0, h], 0); Q([-h, 0, h], [-h, 1, h], [-h, 1, -h], [-h, 0, -h], 1); Q([h, 0, h], [h, 1, h], [-h, 1, h], [-h, 0, h], 2); Q([-h, 0, -h], [-h, 1, -h], [h, 1, -h], [h, 0, -h], 3); Q([h, 1, h], [h, 1, -h], [h, 2, -h], [h, 2, h], 4); Q([-h, 1, -h], [-h, 1, h], [-h, 2, h], [-h, 2, -h], 5); Q([-h, 1, h], [h, 1, h], [h, 2, h], [-h, 2, h], 6); Q([h, 1, -h], [-h, 1, -h], [-h, 2, -h], [h, 2, -h], 7); const n = v.length / 4; return this.uh = { v: new THREE.Float32BufferAttribute(v, 4), p: new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3), n: new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(.577), 3), i: ix }; }

  /** pilih kotak gedung yang digambar: yang tampak di layar, atau (untuk peta bayangan) yang berjarak kurang dari R dari titik p. Kotak yang berurutan digambar sekaligus */
  sekat(p, R) {
    const e = this.env, c = e.cam.position, hr = this.q.house + 200, semua = e.lawan?.on; for (const T of this.tiles.values()) {
      const m = T?.pm, S = m?.sekat; if (!S || !m.visible) continue; if (semua || p === null) { m.geometry.groups = m.utuh; continue; } const G = p ? (m.dekat ||= []) : m.tampak; G.length = 0; let j = p ? S.length / 6 : 0, q = null;
      for (let i = 0; i < S.length; i += 6) { const x = S[i + 2] + T.x, y = S[i + 3], z = S[i + 4] + T.z, r = S[i + 5]; if (p ? Math.hypot(x - p.x, z - p.z) > R + r : !e.tampak(x, y, z, r + 45) || Math.hypot(x - c.x, z - c.z) - r > hr) { q = null; continue; } if (q) q.count += S[i + 1]; else { q = p ? { start: S[i], count: S[i + 1], materialIndex: 0 } : m.kolam[j++]; q.start = S[i]; q.count = S[i + 1]; G.push(q); } }
      m.geometry.groups = G; }
  }
  update(dt, cam, P, frame) {
    (this.jatah ||= {}).n = 1;
    const q = this.q, x = P.x, z = P.z; if (frame % 12 === 0) this.stream(x, z); if (this.ready.length) { this.ready.sort((a, b) => this.dist(a.key, x, z) - this.dist(b.key, x, z)); this.make(this.ready.shift()); } else if (this.rakit.length) this.rakit.shift()(); // satu petak atau satu gedung ikonik per frame, supaya tidak tersentak
    for (const m of this.terr) { m.position.x = Math.round(cam.x / m.snap) * m.snap; m.position.z = Math.round(cam.z / m.snap) * m.snap; }
    if (frame % 6 === 0) {
      const L = this.env.farCasters; L.length = 0; const hi = Math.max(0, cam.y - 60), hr = q.house;
      this.kl.riak(dt, P); for (const T of this.tiles.values()) { if (!T) continue; this.kl.lihat(T, cam); for (const c of T.cells) { const d = Math.hypot(c.cx - cam.x, c.cz - cam.z) - 250; c.m.visible = d < hr; const f = clamp(1.25 - d / hr * 1.05, .22, 1) * (d < 300 ? 1 : q.thin); c.m.geometry.instanceCount = Math.max(1, c.n * f | 0); if (d < 2000) L.push(c.m); }
        for (const c of T.tree) { const d = Math.hypot(c.cx - cam.x, c.cz - cam.z) - 250, near = d < q.tree && hi < 500; for (const [far, m, n] of c.v) { m.visible = far ? !near && d < q.treeFar : near; if (far) m.geometry.instanceCount = Math.max(1, n * clamp(1.4 - d / q.treeFar, .3, 1) | 0); } }
        if (T.pm) { T.pm.visible = this.dist(T.k, cam.x, cam.z) < hr; if (this.dist(T.k, x, z) < 1900) L.push(T.pm); } if (T.lamp) T.lamp.visible = this.dist(T.k, cam.x, cam.z) < this.q.lampu[U.uNight.value > .4 ? 2 : 1]; }
      for (const m of this.far) if (m.position.distanceTo(P) < 4500) L.push(m); this.lampuDekat(cam); this.towers(x, z);
      for (const t of this.tw) if (t.mesh) L.push(t.mesh);
    }
    for (let i = this.events.length - 1; i >= 0; i--) if (this.events[i][0] <= U.uTime.value) { const e = this.events.splice(i, 1)[0]; e[1](); }
    this.land?.update(cam); this.bdr?.update(dt, cam); if (this.btDirty) { this.bt.needsUpdate = this.bl.needsUpdate = true; this.btDirty = false; }
  }
  near(x, z, r, f) { const s = this.seen = (this.seen || 0) + 1; for (let a = Math.floor((x - r) / 100); a <= Math.floor((x + r) / 100); a++) for (let b = Math.floor((z - r) / 100); b <= Math.floor((z + r) / 100); b++) for (const t of this.tg.get(a + '_' + b) || []) if (t.q !== s) { t.q = s; f(t); } }
  towers(x, z) {
    const R = this.q.det, c = []; this.near(x, z, R, (t) => { if (t.sem && !this.sem) return; const d = Math.hypot(t.cx - x, t.cz - z) - t.R; if (d < R) c.push([d, t]); }); c.sort((a, b) => a[0] - b[0]); const keep = new Set(c.slice(0, this.q.tower).map((e) => e[1]));
    for (const t of this.det || []) if (!keep.has(t) && t.mesh && !t.touch) { this.root.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; this.hide(t, 0); this.det.delete(t); } this.det ||= new Set(); let n = 0;
    for (const t of keep) if (!t.mesh && !t.pend && n < 3) { t.pend = 1; n++; this.det.add(t); const fin = (r) => { t.pend = 0; if (!r) return; if (t.mesh || t.sem && !this.sem) { this.det.delete(t); return; } const m = this.pmesh(r, 0, this.mP, this.dP, true, t.rel?.length === r.n * 4 ? t.rel : undefined); t.rel = null; m.kt = t.kt; if (t.kt > 1) { m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius *= t.kt * 1.1; } m.position.set(t.fx * 2000, 0, t.fz * 2000); m.updateMatrixWorld(); m.castShadow = true; this.root.add(m); t.mesh = m; this.hide(t, 1); for (const h of t.hits || []) this.hitPan(m, m.position, ...h); t.hits = null; }; if (t.build) this.rakit.push(() => { const B = new Panels(4096); t.bdr = null; t.build(B, t, 2); fin(B.out()); }); else this.job({ t: 'tower', a: [t.p.map((q) => [q[0] + t.ox, q[1] + t.oz]), t.b0, t.H0, t.s, t.sd, t.slot] }, fin); }
  }
  hide(t, v) { this.btA[t.slot * 8 + 3] = v; if (!t.sem) this.blA[t.slot * 8 + 3] = v; this.btDirty = true; }

  // ---------- kueri ----------
  sample(x, z) { const i = clamp((x - this.gx) / this.gs - .5, 0, this.gw - 1.001), j = clamp((z - this.gz) / this.gs - .5, 0, this.gh - 1.001), a = i | 0, b = j | 0, f = i - a, g = j - b, w = this.gw, o = b * w + a, L = (A) => (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + w] * (1 - f) + A[o + w + 1] * f) * g; return [L(this.sd) - 128, L(this.dep) * .25]; }
  /** air sungai, danau, atau kolam di titik ini: null = tidak ada, kalau ada { j jenis (0 = di atas jembatan atau dermaga), m muka air, y dasar } */
  kali(x, z) { const a = Math.floor(x / this.ts), b = Math.floor(z / this.ts); if (!this.pt || a !== this.pa || b !== this.pb) { this.pa = a; this.pb = b; this.pt = this.tiles.get(a + '_' + b) || KOSONG; } const W = this.pt.r?.W; return W ? airDi(W, x - a * this.ts, z - b * this.ts) : null; }
  ground(x, z) { if (this.relief) { const h = this.relief(x, z); if (h) return h; } const [s, d] = this.sample(x, z), k = this.kali(x, z), y = s > 0 ? 0 : -Math.min(-s * .22, Math.max(d, 1.6)); return k ? k.j ? Math.min(k.y, y) : 0 : y; }
  /** muka air terdekat di titik ini (sungai, kolam, atau laut) */
  muka(x, z) { const k = this.kali(x, z); return k && k.j ? k.m : SEA; }
  static inP(p, x, z) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
  /** semua gedung poligon (menara + petak) di sekitar titik: f(obj, x, z lokal, T) */
  polysNear(x, z, r, f) { this.near(x, z, r, (t) => { if (!t.dead && Math.hypot(t.cx - x, t.cz - z) < t.R + r) f(t, x - t.cx, z - t.cz, null); }); for (const T of this.tiles.values()) { if (!T || x < T.x - r - 60 || z < T.z - r - 60 || x > T.x + this.ts + r + 60 || z > T.z + this.ts + r + 60) continue; const X = x - T.x, Z = z - T.z, s = this.seen = (this.seen || 0) + 1; if (T.pg) for (let i = Math.floor((X - r) / 100); i <= Math.floor((X + r) / 100); i++) for (let j = Math.floor((Z - r) / 100); j <= Math.floor((Z + r) / 100); j++) { const L = T.pg.get(i * 256 + j); if (L) for (const p of L) if (p.q !== s) { p.q = s; if (!p.dead && Math.hypot(p.cx - X, p.cz - Z) < p.R + r) f(p, X, Z, T); } } } }
  /** menara rinci di sekitar titik yang punya bagian di luar denah: f(t, sel, x, z lokal) */
  sisi(x, z, r, f) { if (this.det) for (const t of this.det) { if (!t.mesh || !t.build || t.dead) continue; const X = x - t.cx, Z = z - t.cz; if (Math.hypot(X, Z) > t.R + r + 24 + (t.sel ? Math.max(0, t.sel.R - t.R) : 60)) continue; const s = selMenara(t, U.uTime.value, this.jatah ||= { n: 2 }); if (s && Math.hypot(X, Z) < s.R + r) f(t, s, X, Z); } }
  /** pengaman: langkah yang memotong dinding tipis dibatalkan */
  batal(p, x0, z0, y0, y1) { if (Math.abs(p.x - x0) + Math.abs(p.z - z0) < .02) return false; let b = false; this.sisi(p.x, p.z, 1, (t, s, X, Z) => { if (!b && s.potong(x0 - t.cx, z0 - t.cz, X, Z, y0, y1)) b = true; }); if (b) { p.x = x0; p.z = z0; } return b; }
  penuh(t) { return !!(t.sel?.penuh && t.mesh); }
  roof(x, z, y, st = 3) { let h = -1e9; this.polysNear(x, z, 0, (p, X, Z) => { if (this.penuh(p)) return; const H = p.atap ? p.atap(X, Z) : p.H ?? p.h; if (H > h && y >= H - st && City.inP(p.p, X, Z)) h = H; }); this.sisi(x, z, 0, (t, s, X, Z) => { const H = Math.max(s.lantai(X, Z, y + st), t.undak ? t.undak.lantai(t, X, Z, y + st) : -1e9); if (H > h) h = H; }); return h; }
  solid(x, y, z) { let hit = null; this.polysNear(x, z, 0, (p, X, Z) => { if (hit || this.penuh(p)) return; const H = p.atap ? p.atap(X, Z) : p.H ?? p.h; if (y < H && y > (p.atap ? H - .7 : p.b - 1) && City.inP(p.p, X, Z)) hit = p; }); if (!hit) this.sisi(x, z, 0, (t, s, X, Z) => { if (s.isi(X, y, Z) || t.undak?.isi(t, X, y, Z)) hit = t; }); if (!hit && y < 34) this.dekat(x, z, (T, i, u, s, dy, l, w) => { if (y < dy && y > (dy < 2.6 ? 0 : dy - 1.25) && u > 0 && u < l && Math.abs(s) < w) hit = { dek: 1, T, i }; }); return hit; }
  /** dorong lingkaran keluar dari gedung; kembalikan daftar yang tersentuh */
  push(pos, r, y0, y1, st = 2.5) { const out = []; this.sisi(pos.x, pos.z, r, (t, s, X, Z) => { const h = s.dorong(X, Z, r, y0 + st, y1); if (h && h.d > 0) out.push({ p: t, T: null, nx: h.nx, nz: h.nz, d: h.d, H: 1e9, sel: 1 }); if (t.undak) { const u = t.undak.dorong(t, X, Z, r, y0, y1, st); if (u) out.push({ p: t, T: null, nx: u.nx, nz: u.nz, d: u.d, H: 1e9, sel: 1 }); } }); this.polysNear(pos.x, pos.z, r, (p, X, Z, T) => { if (this.penuh(p)) return; const H = p.atap ? p.atap(X, Z) : p.H ?? p.h; if (H < y0 + st || p.b > y1 || p.atap && H - .6 > y1) return; const P = p.p; let bd = 1e9, bx = 0, bz = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(X - qx, Z - qz); if (d < bd) { bd = d; bx = qx; bz = qz; } } const ins = City.inP(P, X, Z); if (!ins && bd > r) return; let nx = X - bx, nz = Z - bz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (ins) { nx = -nx; nz = -nz; } out.push({ p, T, nx, nz, d: ins ? r + bd : r - bd, H }); }); return out; }
  ray(o, d, max) { const L = this.sasar?.(o, d, max); if (L) max = L.t; const st = 3.2, v = new V3(); for (let t = 4; t < max; t += st) { v.copy(o).addScaledVector(d, t); if (v.y < this.ground(v.x, v.z)) return { p: v.clone().setY(this.ground(v.x, v.z)), t }; const h = this.solid(v.x, v.y, v.z); if (h) return { p: v.clone(), t, h }; if (v.y < 24 && this.houseAt(v.x, v.z, v.y)) return { p: v.clone(), t }; } return L || { p: o.clone().addScaledVector(d, max), t: max, miss: true }; }
  houses(x, z, r, f) { const gs = this.ts / 40; for (const T of this.tiles.values()) { if (!T) continue; const X = x - T.x, Z = z - T.z; if (X < -r || Z < -r || X > this.ts + r || Z > this.ts + r) continue; const H = T.r.H; for (let a = Math.max(0, Math.floor((X - r) / gs)); a <= Math.min(39, Math.floor((X + r) / gs)); a++) for (let b = Math.max(0, Math.floor((Z - r) / gs)); b <= Math.min(39, Math.floor((Z + r) / gs)); b++) for (let k = H.grid[b * 40 + a]; k < H.grid[b * 40 + a + 1]; k++) { const i = H.list[k]; if (!(T.hd[i * 2] > 0)) f(T, i, H.A[i * 4] - X, H.A[i * 4 + 1] - Z, H.A[i * 4 + 2], H.A[i * 4 + 3], H.B[i * 4 + 1], H.B[i * 4 + 2]); } } }
  /** Bahan permukaan tanah di sekitar (x, z): kembalikan f(X, Z) = 0 trotoar, 1 aspal, 2 rumput atau tanah, 3 beton. Membaca lapisan jalan dan bidang yang sama dengan yang digambar. */
  bahan(x, z, r) {
    const K = this.kb, ts = this.ts; if (K && K.n === this.tiles.size && Math.max(Math.abs(x - K.x), Math.abs(z - K.z)) + r <= K.r) return K.f; r = Math.max(r * 1.5, 36);
    const A = [], N = KOTAK, g = ts / N, c = (v) => v <= 0 ? 0 : v >= ts ? N - 1 : v / g | 0; for (const j of ['A', 'G']) for (const T of this.tiles.values()) {
      const d = T?.r[j]; if (!d?.l || Math.max(Math.abs(T.x + ts / 2 - x), Math.abs(T.z + ts / 2 - z)) > ts * 1.6) continue; const { p, i, o, l } = d, X = x - T.x, Z = z - T.z, a0 = c(X - r), a1 = c(X + r), b0 = c(Z - r), b1 = c(Z + r), L = []; // jalan bisa menjulur keluar dari petaknya
      for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) for (let q = o[b * N + a], q1 = o[b * N + a + 1]; q < q1; q++) {
        const k = l[q], u = i[k * 3] * 3, v = i[k * 3 + 1] * 3, w = i[k * 3 + 2] * 3, x0 = Math.min(p[u], p[v], p[w]), z0 = Math.min(p[u + 2], p[v + 2], p[w + 2]);
        if (x0 > X + r || z0 > Z + r || Math.max(p[u], p[v], p[w]) < X - r || Math.max(p[u + 2], p[v + 2], p[w + 2]) < Z - r || Math.max(a0, c(x0)) !== a || Math.max(b0, c(z0)) !== b) continue; L.push(k); } // tiap segitiga dihitung sekali, di petak pertamanya
      L.sort((a, b) => a - b); for (const k of L) { const u = i[k * 3] * 3, v = i[k * 3 + 1] * 3, w = i[k * 3 + 2] * 3, y = Math.round(p[u + 1]); A.push([p[u] - X, p[u + 2] - Z, p[v] - X, p[v + 2] - Z, p[w] - X, p[w + 2] - Z, j === 'A' ? y === 4 || y === 9 || y > 10 ? 3 : 2 : y === 0 ? 0 : y === 5 ? 3 : 1]); }
    }
    const f = (X, Z) => { X -= x; Z -= z; for (let k = A.length; k--;) { const [ax, az, bx, bz, cx, cz, m] = A[k], a = (bx - ax) * (Z - az) - (bz - az) * (X - ax), b = (cx - bx) * (Z - bz) - (cz - bz) * (X - bx), c = (ax - cx) * (Z - cz) - (az - cz) * (X - cx); if (a >= 0 && b >= 0 && c >= 0 || a <= 0 && b <= 0 && c <= 0) return m; } return 3; }; this.kb = { x, z, r, f, n: this.tiles.size }; return f;
  }
  /** titik lokal terhadap rumah yang berputar: f(T, i, X, Z, setengah lebar, setengah dalam, tinggi, cos, sin, gaya) */
  kotak(x, z, r, f) { this.houses(x, z, 12 + r, (T, i, a, b, w, d, H, st) => { const an = T.r.H.B[i * 4], co = Math.cos(an), si = Math.sin(an), X = -a * co - b * si, Z = a * si - b * co; if (Math.abs(X) < w / 2 + r && Math.abs(Z) < d / 2 + r) f(T, i, X, Z, w / 2, d / 2, H, co, si, st); }); }
  houseAt(x, z, y, r = 0) { let h = false; this.kotak(x, z, r, (T, i, X, Z, w, d, H) => { if (y < H) h = true; }); return h; }
  /** benda kecil yang terlempar {x,y,z,vx,vy,vz}, py = tinggi sebelum melangkah. 0 bebas, 1 memantul dari dinding, 2 mendarat di atap (o.y diisi) */
  benda(o, r, py) {
    let k = 0; o.im = 0; const pantul = (nx, nz, d) => { o.x += nx * d; o.z += nz * d; const i = -(o.vx * nx + o.vz * nz); if (i > 0) { o.vx = (o.vx + nx * i * 1.35) * .75; o.vz = (o.vz + nz * i * 1.35) * .75; if (i > o.im) o.im = i; } if (!k) k = 1; }, atap = (H, p) => { o.y = H; o.at = p; k = 2; };
    this.polysNear(o.x, o.z, r, (p, X, Z) => { if (k === 2 || this.penuh(p)) return; const H = p.atap ? p.atap(X, Z) : p.H ?? p.h; if (H < .6 || o.y >= H || o.y + 1.2 < (p.atap ? H - .7 : p.b)) return; const ins = City.inP(p.p, X, Z); if (ins && py >= H - .9 && o.vy <= 0) { atap(H, p); return; } const P = p.p; let bd = 1e9, bx = 0, bz = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(X - qx, Z - qz); if (d < bd) { bd = d; bx = qx; bz = qz; } } if (!ins && bd > r) return; let nx = X - bx, nz = Z - bz; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (ins) { nx = -nx; nz = -nz; } pantul(nx, nz, ins ? bd + r : r - bd); });
    if (k < 2) this.sisi(o.x, o.z, r, (t, s, X, Z) => { const h = s.dorong(X, Z, r, Math.max(.5, o.y), o.y + 1.2); if (h && h.d > 0) pantul(h.nx, h.nz, h.d); });
    if (k < 2 && o.y < 24) this.kotak(o.x, o.z, r, (T, i, X, Z, w, d, H, co, si) => { if (k === 2 || o.y >= H) return; if (py >= H - .7 && o.vy <= 0 && Math.abs(X) < w && Math.abs(Z) < d) { atap(H, null); return; } const a = w + r - Math.abs(X), b = d + r - Math.abs(Z), lx = a < b ? Math.sign(X || 1) : 0, lz = a < b ? 0 : Math.sign(Z || 1); pantul(lx * co - lz * si, lx * si + lz * co, Math.min(a, b)); });
    if (k < 2 && o.y < 34 && o.vy <= 0) { const h = this.dek(o.x, o.z, py + .4); if (h > o.y && h > .3) atap(h, null); } return k;
  }
  /** permukaan pijakan di bawah titik: tanah, jalan layang, atap, atau rumah */
  pijak(x, z, y, st = .8) { let h = Math.max(this.ground(x, z), this.roof(x, z, y, st), this.dek(x, z, y + st)); this.kotak(x, z, 0, (T, i, X, Z, w, d, H) => { if (H <= y + st && H > h) h = H; }); return h; }
  /** robohkan pohon dan lampu jalan yang tersenggol badan; kembalikan titik yang roboh */
  tebang(x, z, r, D, y = 0) {
    if (y < 6) this.bdr?.rubuh(x, z, r);
    const t = U.uTime.value, o = []; for (const T of this.tiles.values()) { if (!T || x < T.x - r || z < T.z - r || x > T.x + this.ts + r || z > T.z + this.ts + r) continue; const X = x - T.x, Z = z - T.z, Q = T.r.T, C = this.ts / 4; let up = false;
      for (let a = Math.max(0, Math.floor((X - r) / C)); a <= Math.min(3, Math.floor((X + r) / C)); a++) for (let b = Math.max(0, Math.floor((Z - r) / C)); b <= Math.min(3, Math.floor((Z + r) / C)); b++) { const c = a + b * 4; for (let i = Q.cs[c]; i < Q.cs[c + 1]; i++) { const dx = Q.T[i * 4] - X, dz = Q.T[i * 4 + 1] - Z; if (dx > r || dx < -r || dz > r || dz < -r || T.td[i * 2] || dx * dx + dz * dz > r * r) continue; const an = Math.atan2(dz + D.z * 5, dx + D.x * 5); T.td[i * 2] = t; T.td[i * 2 + 1] = an; this.save(T).trees.push([i, t, an]); this.on.rusak?.(T.k, 2, i, an, 1); up = true; o.push([T.x + Q.T[i * 4], T.z + Q.T[i * 4 + 1], 0]); } }
      if (up) for (const c of T.tree) for (const [, m] of c.v) m.geometry.attributes.iK.needsUpdate = true; if (T.lamp) { let l = false; for (let i = 0; i < T.ld.length / 2; i++) { const dx = T.r.L[i * 3] - X, dz = T.r.L[i * 3 + 1] - Z; if (dx > r || dx < -r || dz > r || dz < -r || T.ld[i * 2] || dx * dx + dz * dz > r * r) continue; T.ld[i * 2] = t; l = true; o.push([T.x + T.r.L[i * 3], T.z + T.r.L[i * 3 + 1], 1]); } if (l) T.lamp.geometry.attributes.iK.needsUpdate = true; } } if (o.length) this.env.mark(1.8); return o;
  }

  // ---------- kerusakan ----------
  /** paling banyak n bangunan roboh dalam jarak R dari titik c, yang besar dan dekat dulu; dibangunkan lagi oleh pemulih.js */
  rebah(c, R, n) { const L = [], A = this.btA, isi = (q, T, slot, x, z, H) => { const i = slot * 8, d = Math.hypot(x - c.x, z - c.z); if (q.dead && A[i] > 0 && d < R) L.push({ q, T, slot, x, z, H, R: q.R, a: A[i + 1], m: A[i + 2], b: H / (d + 150) }); }; for (const q of this.tw) if (!q.sem) isi(q, null, q.slot, q.cx, q.cz, q.H); for (const T of this.tiles.values()) if (T?.slot) T.polys.forEach((q, i) => isi(q, T, T.slot[0] + i, T.x + q.cx, T.z + q.cz, q.h)); return L.sort((a, b) => b.b - a.b).slice(0, n); }
  /** pulihkan semua bangunan, pohon, dan lampu jalan; kembalikan jumlah bangunan yang dipulihkan */
  reset() {
    this.bdr?.tegak(); const S = this.stat, n = S.rumah + S.gedung + S.menara, nol = (a) => { a.array.fill(0); a.clearUpdateRanges(); a.needsUpdate = true; }; this.saved.clear(); this.savedL.clear(); this.statL = null; for (let i = 0; i < this.blA.length; i += 8) this.blA[i] = this.blA[i + 1] = this.blA[i + 2] = 0; this.events.length = 0; this.stat = { rumah: 0, gedung: 0, menara: 0, rp: 0, mobil: 0 };
    for (const t of this.tw) { t.dead = !!t.sem && !this.sem; t.lw = t.rel = null; t.hp = t.max; t.touch = 0; t.hits = null; t.selB = 1; t.selT = 0; this.btA.fill(0, t.slot * 8, t.slot * 8 + 3); if (t.mesh) nol(t.mesh.geometry.attributes.aRel); }
    for (const T of this.tiles.values()) { if (!T) continue; T.sv = null; if (T.pm) nol(T.pm.geometry.attributes.aRel); if (T.slot) T.polys.forEach((q, i) => { q.dead = false; q.hp = q.max; q.touch = 0; this.btA.fill(0, (T.slot[0] + i) * 8, (T.slot[0] + i) * 8 + 4); }); T.hd.fill(0); for (const c of T.cells) nol(c.m.geometry.attributes.iT); T.td.fill(0); for (const c of T.tree) for (const [, m] of c.v) nol(m.geometry.attributes.iK); if (T.lamp) nol(T.lamp.geometry.attributes.iK); }
    this.btDirty = true; this.env.mark(); return n;
  }
  /** pindah dunia: k 0 kota kita, 1 kota seberang. Kerusakan di dunia yang ditinggalkan disimpan, bentuk kotanya tetap */
  semesta(k) {
    if (this.sem === k) return; const A = this.btA, B = this.blA, tukar = (n, m) => { for (let i = n; i < n + m; i++) { const v = A[i]; A[i] = B[i]; B[i] = v; } }, segar = (a) => { a.clearUpdateRanges(); a.needsUpdate = true; }, kosong = () => ({ rumah: 0, gedung: 0, menara: 0, rp: 0, mobil: 0 });
    for (const T of this.tiles.values()) if (T?.sv?.rel) T.sv.rel = T.sv.rel.slice(); [this.saved, this.savedL] = [this.savedL, this.saved]; [this.stat, this.statL] = [this.statL || kosong(), this.stat]; this.events.length = 0; this.sem = k; U.uSem.value = k; this.bdr?.tegak();
    for (const t of this.tw) { const o = t.lw || { dead: false, hp: t.max, touch: 0, rel: null }, r = t.touch && t.mesh ? t.mesh.geometry.attributes.aRel.array : t.rel; t.lw = t.sem && k ? null : { dead: t.dead, hp: t.hp, touch: t.touch, rel: r }; tukar(t.slot * 8, 3); if (t.mesh && (t.touch || o.rel || t.sem)) { this.root.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh = null; this.det?.delete(t); this.hide(t, 0); } t.dead = t.sem && !k ? true : o.dead; t.hp = o.hp; t.touch = o.rel ? 1 : 0; t.rel = o.rel; t.hits = null; t.selB = 1; t.selT = 0; const z = k ? t.kt : 1; t.H = t.H0 * z; t.b = t.b0 * z; if (t.sem) { A[t.slot * 8 + 3] = k ? 0 : 1; B[t.slot * 8 + 3] = k ? 1 : 0; } }
    for (const T of this.tiles.values()) { if (!T) continue; const sv = T.sv = this.saved.get(T.k) || null; if (T.slot) T.polys.forEach((q, i) => { const n = (T.slot[0] + i) * 8, z = k ? q.kt : 1; tukar(n, 4); q.dead = A[n] > 0; q.hp = sv?.hp?.[i] ?? q.max; q.touch = 0; q.h = q.h0 * z; q.b = q.b0 * z; }); if (T.pm) { const a = T.pm.geometry.attributes.aRel; a.array.fill(0); if (sv?.rel) { a.array.set(sv.rel); sv.rel = a.array; } segar(a); }
      T.hd.fill(0); for (const [i, t, d] of sv?.houses || []) { T.hd[i * 2] = t; T.hd[i * 2 + 1] = d; } for (const c of T.cells) segar(c.m.geometry.attributes.iT); T.td.fill(0); for (const [i, t, d] of sv?.trees || []) { T.td[i * 2] = t; T.td[i * 2 + 1] = d; } for (const c of T.tree) for (const [, m] of c.v) segar(m.geometry.attributes.iK); if (T.lamp) { T.ld.fill(0); segar(T.lamp.geometry.attributes.iK); } }
    this.btDirty = true; this.env.mark();
  }
  save(T) { return this.saved.get(T.k) || (this.saved.set(T.k, T.sv = { houses: [], trees: [], bt: {}, hp: {}, rel: null }), T.sv); }
  /** kerusakan dari dunia bersama. L: [jenis 0 rumah 1 gedung 2 pohon, nomor, arah, cara, ...]; k petak atau 'M' untuk menara; baru: terjadi sekarang, jadi jatuhnya tampak */
  terapkan(k, L, baru) {
    const now = U.uTime.value, t = baru ? now + .02 : Math.max(.001, now - 60), c = this.env.cam.position, dekat = (x, z, r) => baru && Math.hypot(x - c.x, z - c.z) < r, arah = (a) => new V3(Math.cos(a), 0, Math.sin(a)); let n = 0;
    if (k === 'M') { for (let i = 0; i < L.length; i += 4) { const q = this.tw[L[i + 1]], a = L[i + 2], m = L[i + 3]; if (!q || q.dead || q.s === HOLY || q.sem) continue; n++; if (dekat(q.cx, q.cz, 1500)) { this.fall(q, null, arah(a), null, [a, m]); continue; } q.dead = true; q.touch = 1; this.wb(q.slot, 0, t, a, m, this.btA[q.slot * 8 + 3]); } if (n) this.env.mark(); return n; }
    const T = this.tiles.get(k); if (!T) return 0; const sv = this.save(T), sel = new Set(); let pohon = 0, hidup = 0;
    for (let i = 0; i < L.length; i += 4) { const j = L[i], q = L[i + 1], a = L[i + 2], m = L[i + 3];
      if (j === 0) { if (q >= T.r.H.n || T.hd[q * 2] > 0 || T.r.H.B[q * 4 + 2] === HOLY) continue; T.hd[q * 2] = t; T.hd[q * 2 + 1] = a; sv.houses.push([q, t, a]); const e = T.cells.find((u) => q >= u.s && q < u.s + u.n); if (e) sel.add(e); n++; const x = T.x + T.r.H.A[q * 4], z = T.z + T.r.H.A[q * 4 + 1]; if (hidup < 12 && dekat(x, z, 700)) this.on.house?.(x, T.r.H.B[q * 4 + 1], z, T.r.H.A[q * 4 + 2], T.r.H.A[q * 4 + 3], ++hidup); }
      else if (j === 1) { const u = T.polys[q]; if (!u || u.dead || u.s === HOLY || !T.slot) continue; n++; if (dekat(T.x + u.cx, T.z + u.cz, 900)) { this.fall(u, T, arah(a), null, [a, m]); continue; } u.dead = true; u.touch = 1; this.wb(T.slot[0] + q, 0, t, a, m, 0); sv.bt[q] = [t, a, m, 0]; }
      else if (q * 2 < T.td.length && !T.td[q * 2]) { T.td[q * 2] = t; T.td[q * 2 + 1] = a; sv.trees.push([q, t, a]); pohon = 1; n++; } }
    for (const e of sel) { const a = e.m.geometry.attributes.iT; a.clearUpdateRanges(); a.needsUpdate = true; } if (pohon) for (const e of T.tree) for (const [, m] of e.v) { m.geometry.attributes.iK.clearUpdateRanges(); m.geometry.attributes.iK.needsUpdate = true; } if (n) this.env.mark(baru ? 2.5 : 0); return n;
  }
  /** ledakan: p dunia, r radius, k kekuatan, dir arah dorong */
  blast(p, r, k = 1, dir = null, o = {}) {
    const t = U.uTime.value, res = { h: 0, pan: 0, fall: [], at: p.clone(), holy: false }, D = dir || new V3(0, 0, 0); if (p.y < 9 + r) this.bdr?.rubuh(p.x, p.z, r * .8); if (o.low !== 0 && !o.bekas && p.y < 26 + r) this.houses(p.x, p.z, r + 8, (T, i, dx, dz, w, d, H, st) => { const e = Math.hypot(dx, dz) - Math.min(w, d) * .4; if (e > r || p.y - H > r * .8) { if (e < r * 1.5 + 2 && st !== HOLY && p.y - H < r) { const g = -clamp(1.1 - (e - r) / (r * .5 + 2), .2, .85) * Math.min(1, k); if (g < T.hd[i * 2]) { T.hd[i * 2] = g; const c = T.cells.find((q) => i >= q.s && i < q.s + q.n), at = c.m.geometry.attributes.iT; at.addUpdateRange((i - c.s) * 2, 2); at.needsUpdate = true; } } return; } if (st === HOLY) { res.holy = true; return; } const a = Math.atan2(dz + D.z * 6, dx + D.x * 6); T.hd[i * 2] = t + Math.max(0, e) * .012; T.hd[i * 2 + 1] = a; const c = T.cells.find((q) => i >= q.s && i < q.s + q.n), at = c.m.geometry.attributes.iT; at.addUpdateRange((i - c.s) * 2, 2); at.needsUpdate = true; this.save(T).houses.push([i, t, a]); this.on.rusak?.(T.k, 0, i, a, 1); res.h++; const rp = w * d * 6.5e6 * Math.max(1, H / 3.5); this.stat.rumah++; this.stat.rp += rp; this.on.house?.(T.x + T.r.H.A[i * 4], H, T.z + T.r.H.A[i * 4 + 1], w, d, res.h); });
    for (const T of this.tiles.values()) { if (!T || p.x < T.x - r || p.z < T.z - r || p.x > T.x + this.ts + r || p.z > T.z + this.ts + r) continue; const L = new V3(p.x - T.x, p.y, p.z - T.z); if (T.pm && p.y < 40 + r) { const n = this.hitPan(T.pm, T.pm.parent.position, p, r, k, D, T.polys); if (n) { this.save(T).rel = T.pm.geometry.attributes.aRel.array; res.pan += n; } else if (T.pm.geometry.attributes.aRel.updateRanges.length) this.save(T).rel = T.pm.geometry.attributes.aRel.array; }
      if (p.y < 14 + r && !o.bekas) { const Q = T.r.T, rr = r * 1.1, C = this.ts / 4; for (let c = 0; c < 16; c++) { const x0 = (c % 4) * C, z0 = (c >> 2) * C; if (L.x < x0 - rr || L.z < z0 - rr || L.x > x0 + C + rr || L.z > z0 + C + rr) continue; for (let i = Q.cs[c]; i < Q.cs[c + 1]; i++) { if (T.td[i * 2]) continue; const dx = Q.T[i * 4] - L.x, dz = Q.T[i * 4 + 1] - L.z, d = Math.hypot(dx, dz); if (d < rr) { const a = Math.atan2(dz + D.z * 5, dx + D.x * 5); T.td[i * 2] = t + d * .01; T.td[i * 2 + 1] = a; this.save(T).trees.push([i, t, a]); this.on.rusak?.(T.k, 2, i, a, 1); T.treeUp = true; res.tb = 1; } } } if (T.treeUp) { T.treeUp = false; for (const c of T.tree) for (const [, m] of c.v) m.geometry.attributes.iK.needsUpdate = true; } if (T.lamp) for (let i = 0; i < T.ld.length / 2; i++) if (!T.ld[i * 2] && Math.hypot(T.r.L[i * 3] - L.x, T.r.L[i * 3 + 1] - L.z) < r) { T.ld[i * 2] = t; T.lamp.geometry.attributes.iK.needsUpdate = true; } } }
    this.polysNear(p.x, p.z, r, (q, X, Z, T) => { const H = q.H ?? q.h; if (p.y > H + r || p.y < q.b - r) return; if (!City.inP(q.p, X, Z)) { let bd = 1e9; const P = q.p; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], s = clamp(((X - a[0]) * dx + (Z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); bd = Math.min(bd, Math.hypot(X - a[0] - dx * s, Z - a[1] - dz * s)); } if (bd > r) return; }
      if (q.s === HOLY) { res.holy = true; return; } if (!T) { q.touch = 1; if (q.mesh) { const n = this.hitPan(q.mesh, q.mesh.position, p, r, k, D); res.pan += n; if (n) q.selB = 1; } else (q.hits ||= []).push([p.clone(), r, k, D.clone()]); } if (o.bekas) return; q.hp -= 100 * k * (o.dmg || 1); res.hit = q; if (T) this.save(T).hp[T.polys.indexOf(q)] = q.hp; if (q.hp <= 0) { this.fall(q, T, D, p); res.fall.push(q); } });
    if (res.h || res.pan || res.tb) this.env.mark(res.h || res.pan ? 3.2 : 1.8); this.on.blast?.(res, r, k); return res;
  }
  /** apakah dinding bangunan q di titik (x, y, z) berupa kaca: gaya panel terdekat, karena lantai dasar sering berbeda dari badan gedungnya */
  kaca(q, x, y, z) {
    if (!q || q.s === undefined) return false; let s = q.s; const m = q.mesh, S = m?.geometry.attributes.aSty; if (S && m.pan) { const P = m.pan, X = x - m.position.x, Z = z - m.position.z; let bd = 60; for (let i = 0; i < P.length; i += 6) { const d = ((P[i] - X) ** 2 + (P[i + 2] - Z) ** 2) * .4 + (P[i + 1] - y) ** 2 * 1.5; if (d < bd) { const g = S.array[P[i + 3] * 4]; if (g < 24 || g > 24 && g < 33) { bd = d; s = g; } } } }
    return s === GLASS || s === MALL && y < 4.3;
  }
  /** lepas panel dalam radius r; panel di cincin luar retak dan hangus (aRel.x negatif = tingkat rusak) */
  hitPan(m, org, p, r, k, D, polys, only) {
    const A = m.geometry.attributes.aRel, a = A.array, P = m.pan, x = p.x - org.x, y = p.y, z = p.z - org.z, t = U.uTime.value, R = r * 1.75 + 2; let n = 0, lo = 1e9, hi = -1;
    for (let i = 0; i < P.length; i += 6) { const dx = P[i] - x; if (dx > R || dx < -R) continue; const dz = P[i + 2] - z; if (dz > R || dz < -R) continue; const kt = this.sem ? (polys ? polys[P[i + 5]]?.kt : m.kt) || 1 : 1, dy = P[i + 1] * kt - y, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R) continue; const o = P[i + 3], c = P[i + 4]; if (a[o * 4] > 0) continue; const b = P[i + 5]; if (polys && b >= 0 && polys[b]?.s === HOLY) continue; const d = Math.sqrt(d2) || 1, f = (1.15 - d / r) * k;
      if (only || d > r || f < Math.random() * .22) { const g = -clamp((1.15 - d / R) * Math.min(1.3, k), 0, 1); if (g < a[o * 4] - .02) { for (let q = 0; q < c; q++) a[(o + q) * 4] = g; lo = Math.min(lo, o); hi = Math.max(hi, o + c); } continue; }
      const v = 4 + f * 15, vx = (dx / d + D.x * 1.1) * v, vy = (dy / d * .5 + .45) * v, vz = (dz / d + D.z * 1.1) * v, T0 = t + d * .006; for (let q = 0; q < c; q++) { const e = (o + q) * 4; a[e] = T0; a[e + 1] = vx; a[e + 2] = vy; a[e + 3] = vz; } lo = Math.min(lo, o); hi = Math.max(hi, o + c); n++; }
    if (hi >= 0) { A.addUpdateRange(lo * 4, (hi - lo) * 4); A.needsUpdate = true; } return n;
  }
  /** paksa [arah, cara]: robohnya diputuskan pemain lain, jadi reruntuhannya tidak merusak apa-apa lagi di sini */
  fall(q, T, D, p, paksa) {
    if (q.dead) return; q.dead = true; q.touch = 1; const H = q.H ?? q.h, t = U.uTime.value + .05, wx = T ? T.x + q.cx : q.cx, wz = T ? T.z + q.cz : q.cz; let a = Math.abs(D.x) + Math.abs(D.z) > .1 ? Math.atan2(D.z, D.x) : p ? Math.atan2(wz - p.z, wx - p.x) : rnd(6.28); a += rnd(-.35, .35); if (paksa) a = paksa[0]; const slim = H / (q.R * 1.5), top = paksa ? paksa[1] === 2 : H > 34 && slim > 1.5 && Math.random() < .68 && (!q.build || q.tip), mode = top ? 2 : 1, slot = T ? T.slot[0] + T.polys.indexOf(q) : q.slot, h0 = this.btA[slot * 8 + 3]; this.wb(slot, 0, t, a, mode, h0); if (T) this.save(T).bt[T.polys.indexOf(q)] = [t, a, mode, 0]; if (!paksa) this.on.rusak?.(T ? T.k : 'M', 1, T ? T.polys.indexOf(q) : q.i, a, mode);
    if (!paksa) { this.stat[H > 28 ? 'menara' : 'gedung']++; this.stat.rp += q.R * q.R * 2 * H / 3.7 * 1.1e7; } const hf = H * (.5 + .28 * (a * 3.7 - Math.floor(a * 3.7))), slow = !top && H > 18, dur = top ? 2.8 + H * .02 : slow ? .9 + Math.sqrt(2 * hf / 5.4) + .8 : Math.sqrt(2 * H / 9) + .3; this.on.fall?.({ q, x: wx, z: wz, H, R: q.R, top, a, dur, hf, slow, T, name: q.name }); if (!T && !(q.b > 2) && !paksa) this.events.push([t + .3, () => this.near(q.cx, q.cz, q.R, (u) => { if (u !== q && !u.dead && u.b > 2 && u.b <= H + 4 && Math.hypot(u.cx - q.cx, u.cz - q.cz) < q.R * .9) this.fall(u, null, new V3(Math.cos(a), 0, Math.sin(a)), p); })]); this.env.mark(dur + 2.5); this.events.push([t + dur + .5, () => this.env.mark()]); if (paksa) return;
    const at = (dt, x, y, z, r, k, d) => this.events.push([t + dt, () => this.blast(new V3(x, y, z), r, k, d, { fall: 1 })]);
    if (top) { const dx = Math.cos(a), dz = Math.sin(a), n = Math.ceil(H / 17); for (let i = 1; i <= n; i++) { const h = H * i / n; at(dur * (.985 + .02 * i / n), wx + dx * h, 5, wz + dz * h, Math.min(24, q.R * .8 + 7), 1.05, new V3(dx * .5, 0, dz * .5)); } } else if (H > 16) at(dur * .8, wx, 3, wz, q.R + Math.min(16, H * .1), .5);
  }
}
Object.assign(City.prototype, Dek);
const UNIV = 'uniform vec3 uMapR;uniform vec4 uGrid;uniform vec2 uGridN;uniform sampler2D uGround;';
