// Model dan pose dari God-of-War.html milik pengembang. Depan +Z, atas +Y.
import * as T from 'three';
import { pitaTornado } from './surya.js';
import { Modular } from './rakit.js';
import { clamp, damp, sstep } from './shared.js';

const ASLI = ['#f9cc60', '#ceced3', '#b8383d', '#059944'];
export const SET_DEWA = { Surya: [{set:'dasar'}, ASLI], Gerhana: [{set:'gerhana'}, ['#526087','#e7ebff','#553294','#52eaff']] };
export const PART_DEWA = { kepala:'Kepala', badan:'Badan', lengan:'Lengan', kaki:'Kaki', perisai:'Perisai' };
const gold=0xf9cc60,brass=0xd79636,edge=0xffda75,skin=0xe3813a,tan=0xef8936,red=0xb8383d,scarlet=0xe3332c,cord=0xb42c33,iron=0x918f9b,metal=0xceced3,white=0xf2f5fc,gun=0x494662,ink=0x262439,eye=0x059944;
const WARNA = [gold,metal,red,eye,brass,edge,skin,tan,scarlet,cord,iron,white,gun,ink,0x36334c,0x87252e,0x8f2626,0xdad8da,0xa6a4ab,0x504d5d,0x322f46,0xc73530,0xa9262b];
const PALET = WARNA.map((c,i) => ['dewa'+i,c,i>=6 && i<=9 ? .08 : .48,.36,i===3 ? c : 0]);
const MAT = {cat:[0,1,2], dasar:12, aus:.12, gl:'if(k==3)g=1.5*uGlow;'};

function rangka(){
  const root=new T.Group();
  root.name='Dewa Perang';
  function mesh(p,geo,c,x=0,y=0,z=0){
    const o=new T.Object3D();o.geo=geo;o.warna=WARNA.indexOf(c);o.position.set(x,y,z);p.add(o);return o
  }
  function grp(p,x=0,y=0,z=0,name=''){let g=new T.Group();p.add(g);g.position.set(x,y,z);g.name=name;return g}
  function box(p,c,x,y,z,a,b,d,r=0){let m=mesh(p,new T.BoxGeometry(a,b,d),c,x,y,z);m.rotation.z=r;return m}
  function plate(p,c,z,d,q,b=.42){
    let s=new T.Shape();s.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)s.lineTo(q[i],q[i+1]);s.closePath();
    return mesh(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSegments:1,bevelSize:b,bevelThickness:b}),c,0,0,z-d/2)}
  function rod(p,c,a,b,r,t=r,n=12){let u=new T.Vector3(...a),v=new T.Vector3(...b),m=mesh(p,new T.CylinderGeometry(t,r,u.distanceTo(v),n),c,...u.clone().lerp(v,.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m}
  // Penampang cembung dengan sudut terpotong.
  function shell(p,c,...rows){
    let pos=[],last;
    for(let [y,w,d,x=0,z=0] of rows){
      let ring=[[-.62,1],[.62,1],[1,.58],[1,-.58],[.62,-1],[-.62,-1],[-1,-.58],[-1,.58]].map(([a,b])=>[x+a*w/2,y,z+b*d/2]);
      if(last)for(let i=0;i<8;i++){let j=(i+1)%8;pos.push(...last[i],...last[j],...ring[i],...ring[i],...last[j],...ring[j])}
      if(!last||y===rows.at(-1)[0])for(let i=1;i<7;i++)pos.push(...ring[0],...ring[last?i:i+1],...ring[last?i+1:i]);last=ring}
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return mesh(p,g,c,0,0,0)}
  // Cari bidang penopang, lalu bagi setiap permukaan menjadi segitiga.
  function facet(parent,color,points,name='Armor'){
    const vs=points.map(a=>new T.Vector3(...a)),positions=[],seen=new Set(),eps=1e-5;
    for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++)for(let k=j+1;k<vs.length;k++){
      let a=vs[i],u=vs[j].clone().sub(a).normalize(),n=u.clone().cross(vs[k].clone().sub(a));
      if(n.length()<eps)continue;
      n.normalize();
      const d=vs.map(v=>n.dot(v.clone().sub(a)));
      if(Math.max(...d)>eps){if(Math.min(...d)<-eps)continue;n.negate()}
      let ids=d.flatMap((v,index)=>Math.abs(v)<eps?[index]:[]);
      const key=ids.join();
      if(seen.has(key))continue;seen.add(key);
      let center=new T.Vector3();
      ids.forEach(l=>center.add(vs[l]));center.divideScalar(ids.length);
      let w=n.clone().cross(u),angles=vs.map(v=>{let off=v.clone().sub(center);return Math.atan2(off.dot(w),off.dot(u))});
      ids.sort((i,j)=>angles[i]-angles[j]);
      for(let l=2;l<ids.length;l++)for(let t of [0,l-1,l])positions.push(...vs[ids[t]].toArray());
    }
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals();
    let m=mesh(parent,geo,color,0,0,0);m.name=name;return m
  }
  function visorPiece(p,c,coords,depth=.5,name){
    return facet(p,c,[...coords,...coords.map(([x,y,z])=>[x,y,z-depth])],name)
  }
  const V=(...a)=>new T.Vector3(...a);
  function oval(p,c,x,y,z,a,b,d,rz=0,rx=0){
    const m=mesh(p,new T.SphereGeometry(1,16,10),c,x,y,z);
    m.scale.set(a,b,d);m.rotation.set(rx,0,rz);return m
  }
  // Dua jari-jari pada setiap titik di sepanjang kurva.
  function sweep(p,c,rows,n=20,flat=false){
    const path=rows.map(r=>V(...r.slice(0,3))),pos=[],ind=[];
    let u=V(1,0,0);
    for(let k=0;k<rows.length;k++){
      const t=path[Math.min(k+1,path.length-1)].clone().sub(path[Math.max(0,k-1)]).normalize();
      if(Math.abs(t.dot(u))>.98)u=V(0,0,1);
      u.addScaledVector(t,-t.dot(u)).normalize();
      const v=t.clone().cross(u),r=rows[k][3],s=rows[k][4]??r;
      for(let i=0;i<n;i++){
        const angle=i*2*Math.PI/n;
        pos.push(...path[k].clone().addScaledVector(u,Math.cos(angle)*r).addScaledVector(v,Math.sin(angle)*s).toArray());
        if(k){let a=(k-1)*n+i,b=(k-1)*n+(i+1)%n;ind.push(a,b,a+n,b,b+n,a+n)}
      }
    }
    const last=n*(rows.length-1);
    for(let j=1;j<n-1;j++)ind.push(0,j+1,j,last,last+j,last+j+1);
    let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);
    if(flat)g=g.toNonIndexed();g.computeVertexNormals();return mesh(p,g,c)
  }
  function line(p,c,pts,r=.35){
    const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)));
    return mesh(p,new T.TubeGeometry(curve,Math.max(4,pts.length*3),r,8,false),c)
  }
  function rivet(p,x,y,z,r=.68){
    rod(p,gun,[x,y,z-.48],[x,y,z+.16],r*1.18,r*1.18,14);
    rod(p,metal,[x,y,z],[x,y,z+.32],r,r*.84,8)
  }
  function bind(p,a,b,r){
    const start=V(...a),end=V(...b),dir=end.clone().sub(start).normalize();
    const u=V(0,0,1).cross(dir).normalize(),v=dir.clone().cross(u);
    for(let j=0;j<2;j++){
      let pts=[];
      for(let i=0;i<=24;i++){
        let phase=i*.91+Math.PI*j;
        pts.push(start.clone().lerp(end,i/24).addScaledVector(u,Math.cos(phase)*r*.31).addScaledVector(v,Math.sin(phase)*r*.31).toArray());
      }
      line(p,j?cord:red,pts,r*.69)
    }
  }

  const body=grp(root,0,125,0,'Torso');
  const chest=grp(body,0,-125,0);
  sweep(chest,ink,[[0,111,0,16,13],[0,136,0,19,14],[0,159,0,28,16],[0,171,0,27,14],[0,178,0,16,11]]);
  sweep(chest,gun,[[0,168,0,17],[0,177,0,13],[0,188,3,10],[0,194,5,10]]);
  for(let i=0;i<3;i++){
    const y=176+4*i;
    shell(chest,i===2?0x36334c:gun,[y,24-i,24-i,0,3],[y+4.7,25-i,26-i,0,3]);
  }
  // Tiga baris pelat dada dengan tali silang.
  for(const [y,w,d,h] of [[134,19,15,12],[147,22,17,13],[163,28,20,19]]){
    const y0=y-h/2,y1=y+h/2;
    sweep(chest,gun,[[0,y0-.7,0,w-2,d-1],[0,y0+.6,0,w,d],[0,y1,0,w-1,d-1]],32);
    sweep(chest,metal,[[0,y0+.25,0,w-1.2,d-.35],[0,y0+1.3,0,w+.15,d+.45],[0,y,0,w+1,d+1.5],[0,y1-2,0,w+.35,d+.25],[0,y1,0,w-1,d-.4]],32);
    for(let s of [-1,1]){
      if(y===163)oval(chest,metal,12*s,163,12.2,15,10.6,8,s*.075);
      const x=4.25*s;
      for(let f of [-1,1]){
        let z=d+.8;
        rod(chest,gun,[x,y+f*3.1,z-1.7],[x,y+f*3.1,z+.53],2.7,2.6,20);
        rod(chest,ink,[x,y+f*3.1,z+.4],[x,y+f*3.1,z+.72],2,2,20)
      }
      bind(chest,[x,y-3.1,d+1.9],[-x,y+3.1,d+2.15],1.93);
      line(chest,gun,[[s*w*.65,y0+1,d*.76],[s*w*.57,y,d*.92],[s*w*.69,y1-1,d*.76]],.25)
    }
  }
  shell(root,gun,[105,28,22],[113,43,28],[122,43,29],[127,36,26]);
  shell(root,iron,[120,43,29],[124,45,31],[126,40,30]);
  plate(root,gun,15,4,[-13,122,-6,125,6,125,13,122,8,115,-8,115]);
  shell(root,metal,[102,18,15,0,16],[115,23,17,0,15],[119,26,16,0,13]);
  shell(root,red,[90,15,13,0,16],[102,18,15,0,16]);
  shell(root,metal,[75,9,10,0,15],[76,12,11,0,15],[90,15,13,0,16]);
  plate(root,gun,23.6,2,[-9,120,9,120,3,114,-3,114]);
  for(let s of [-1,1]){
    const p=grp(root,0,0,0,'Lower body');p.scale.x=s;
    const q=grp(chest,0,0,0,'Bahu');q.scale.x=s;
    sweep(q,brass,[[12,122,0,7,10],[14,133,0,8,12],[16,148,0,10,15],[19,159,0,10,14],[22,166,0,7,12]],10,true);
    for(const [x,y] of [[18,133],[21,145],[25,158]])box(q,iron,x-1,y,10,5.4,5,6,.04);
    // Paha dan pelindung panggul.
    const hip=grp(p,16,113,0,'Hip pivot'),thighFrame=grp(hip,-16,-113);
    const leg=grp(thighFrame,16,113,0,'Thigh');leg.rotation.z=.196;
    sweep(leg,skin,[[0,6,0,9,9],[0,-6,0,13,14],[0,-22,0,14,15],[0,-38,0,11,12],[0,-51,2,8,9]]);
    oval(leg,tan,2,-21,7,9,23,8,.03,-.05);
    oval(leg,skin,-6.5,-33,5.5,6.8,14,7,.14,-.25);
    oval(leg,tan,8.5,-27,1,6.8,19,8,-.06);
    oval(leg,skin,0,-23,-8,10,21,8);
    let skirt=grp(thighFrame,22,118,0,'Hip guard');skirt.rotation.z=.32;skirt.rotation.y=.31;skirt.scale.set(1.38,1.2,1.26);
    shell(skirt,brass,[-40,4,16,7],[-30,7,25,5],[-5,10,27],[3,8,19]);
    shell(skirt,gold,[-39,4,17,6.5],[-31,8,25,6],[-6,10,28,1],[2,9,21,1]);
    box(skirt,edge,3,-2,0,10,4,25);
    // Pelindung betis dan lutut dengan dua ikatan.
    const kneePivot=grp(thighFrame,28,58,0,'Knee pivot'),calfFrame=grp(kneePivot,-28,-58);
    const shin=grp(calfFrame,33,0,0,'Greave');
    oval(shin,skin,-5.2,61,0,9.6,12,9.2);
    oval(shin,skin,-4,56,0,11.4,7,11.2);
    sweep(shin,skin,[[3,8,-3,9,11],[1,17,-3,10,11],[-1,31,-4,9,11],[-4,47,-3,12,12],[-5,61,1,12,13]],14);
    const boot=grp(shin,0,0,3);
    sweep(boot,iron,[[2,13,1,13,10],[1,21,1,11,10],[-1,36,2,11,11],[-3,45,1,14,11]],10,true);
    shell(boot,red,[15,18,10,2,7],[25,14,9,0,7],[37,16,10,-2,7],[45,20,10,-3,8]);
    for(let y of [19,27,35])box(boot,0x87252e,2-(y-15)*.17,y,11.8,14,.38,.44);
    for(let j of [-1,1]){
      for(let y of [27,32,39,44]){
        let x=-3+j*(y>=39?13:11);
        line(boot,red,[[x-j*2,y,8],[x+j,y+1,5],[x+j*2,y+2,-2],[x,y+3,-8]],2.29);
        for(let k=0;k<4;k++)rod(boot,0x8f2626,[x+j*(1.5-Math.abs(k-1.5)*.6),y+1.23+k*.45,5-3*k],[x+j*(1.5-Math.abs(k-1.5)*.6),y+1.27+k*.45,4.66-3*k],2.105,2.105)
      }
    }
    const knee=grp(shin,-4.5,45,5,'Knee guard');knee.rotation.y=.14;knee.scale.set(1.12,1.15,1.1);
    facet(knee,iron,[[0,-8,14],[0,-10,9],[16,6,7],[-16,6,7],[11,-2,-4],[-11,-2,-4],[0,7,11]]);
    facet(knee,metal,[[0,-7,14.2],[0,-1,17.4],[16,7,8],[-16,7,8],[0,8,9],[0,0,6]]);
    facet(knee,metal,[[0,-1.5,17.5],[12,7,10],[-12,7,10],[0,21,22],[0,14,4],[0,10,20]],'Knee spur');
    const ankle=grp(calfFrame,34,13,0,'Ankle pivot');
    const foot=grp(ankle,0,-13,0,'Clawed foot');foot.rotation.y=.34;foot.scale.set(1.22,1.125,1.21);
    sweep(foot,skin,[[0,.1,5,12,14],[0,2,5,14,16],[0,7,4,15,17],[0,12,2,13,12],[0,16,0,11,10]]);
    oval(foot,tan,0,7,7,14,7,16);
    shell(foot,iron,[10,27,30,0,2],[15,26,29,0,2],[19,23,25]);
    shell(foot,metal,[14,27,31,0,2],[17,26,28,0,1],[19.5,23,25]);
    for(let i=-1;i<=1;i++){
      const toe=grp(foot,i*10.65,0,15-Math.abs(i)*2);toe.rotation.y=i*.15;
      oval(toe,tan,0,6.6,0,6.8,6.6,10.8);
      sweep(toe,metal,[[0,5.9,4,5.65,5.95],[0,6.2,8,5.5,6.1],[0,4.85,13,4.4,4.5],[0,3.2,17,2.95,2.8],[0,.55,24,.14]],12)
    }
    // Zirah lengkung di bahu.
    const shoulder=grp(q,34,170,0,'Pauldron');
    oval(shoulder,brass,0,-2,0,19.1,15.4,17.5);
    oval(shoulder,gold,0,0,0,20.5,19.6,19.6);
    let flare=grp(shoulder,11,-7,0);flare.rotation.z=.55;flare.scale.set(1.4,1.18,1.18);
    shell(flare,brass,[-13,9,24],[-5,13,27],[5,10,22]);
    shell(flare,gold,[-11,10,25],[-5,14,28],[5,11,23]);

    box(flare,brass,7,-6,0,.8,2.3,12);
    box(flare,gun,7.45,-6,0,.2,1.3,11);
    let spike=grp(shoulder,5,14,0,'Spike');spike.rotation.z=-.51;spike.scale.set(1.25,1.19,1.25);
    for(let [a,b,r,t,c] of [[0,4,7,6,brass],[4,5,6.6,6.2,edge],[5,11,5.8,4,gold],[11,15,4.1,3.1,red],[15,24,3.2,.16,edge]])rod(spike,c,[0,a,0],[0,b,0],r,t,24);
    for(let j=0;j<2;j++){
      let x=-13.8+j*3,y=2.15-j*4;
      rod(shoulder,gun,[x,y,7],[x,y,15.4],2.6,2.5,20);
      bind(shoulder,[x+1,y,15.7],[-21+j*1.65,y-4,19.4],2.28)
    }
    // Lengan atas dan siku.
    const arm=grp(q,36,168,0,'Upper arm');
    sweep(arm,skin,[[0,0,0,10],[0,-13,0,12],[0,-24,0,10],[0,-36,0,8]]);
    oval(arm,tan,-2,-20,5,8.2,14,7.3,.08);
    oval(arm,skin,5,-20,-4,8,15,8);
    for(let y of [-31,-37])rod(arm,gun,[0,y,0],[0,y+4,0],10,10,24);
    const fore=grp(arm,0,-37,0,'Lengan bawah');
    sweep(fore,skin,[[0,1,0,8],[0,-13,0,12],[0,-24,0,9],[0,-37,0,7]]);
    // Telapak dan jari mengikuti pergelangan, terpisah dari pelindung lengan.
    const palm=grp(fore,0,-35,0,'Palm');
    oval(palm,skin,-1.7,-5,0,8.8,9.75,9.5);

    for(let i=0;i<4;i++){
      const finger=grp(palm,-5,-8,(i-1.5)*4.2,'Finger');
      const reach=8.1-Math.abs(i-1.5)*1.1;
      oval(finger,tan,0,-reach*.47,0,2.7,reach*.64,2.2);
      const joint=grp(finger,0,-reach,0,'Knuckle');
      oval(joint,skin,0,-2.45,0,2.5,3.85,2.04);
    }
    const thumb=grp(palm,-5,-2,6,'Thumb');
    oval(thumb,tan,-2,-3,0,3.65,6.2,3.65,-.49);
    rod(fore,gun,[0,-34,0],[0,-28,0],10,10,18);
    const claw=grp(fore,8,-19,1,'Gauntlet');
    claw.rotation.y=1.20;claw.scale.x=1.035;
    // Pelat emas melengkung dengan ujung meruncing.
    const rows=[[-40,16,5,6],[-29,20,7,6],[-6,22,9,6],[13,21,10,3],[22,16,8,0],[27,7,4,-1]];
    const face=[];
    for(let k=0;k<rows.length;k++){
      let [y,w,d,z]=rows[k];
      for(let i=0;i<=14;i++){
        let a=Math.PI*i/14;
        face.push([w*Math.cos(a),y+(k>=3?(k===3?5:8):0)*Math.cos(a),z+d*Math.sin(a)+.7])
      }
    }
    let geo=new T.BufferGeometry(),ix=[];
    for(let k=0;k<rows.length-1;k++)for(let i=0;i<14;i++){
      let n=k*15+i;ix.push(n,n+15,n+1,n+1,n+15,n+16)
    }
    const count=face.length;
    for(let n=0;n<count;n++){
      const [x,y,z]=face[n];face.push([x,y,rows[Math.floor(n/15)][3]-3.5]);
    }
    const outer=ix.length;
    for(let i=0;i<outer;i+=3)ix.push(count+ix[i],count+ix[i+2],count+ix[i+1]);
    for(let i=0;i<14;i++){
      let j=75+i;ix.push(i,i+1,count+i,i+1,count+i+1,count+i,j,count+j,j+1,j+1,count+j,count+j+1)
    }
    for(let k=0;k<5;k++){
      let a=k*15,b=k*15+14;
      ix.push(a,count+a,a+15,count+a,count+a+15,a+15,b,b+15,count+b,count+b,b+15,count+b+15)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(face.flat(),3));geo.setIndex(ix);geo.computeVertexNormals();mesh(claw,geo,gold);
    for(let j of [0,14])line(claw,brass,rows.map((r,i)=>face[i*15+j]),.7);
    sweep(claw,brass,[[0,-37,4,16,4],[0,-25,3,19,6],[0,5,1,20,7],[0,16,0,17,7],[0,27,-3,6,4]],12,true);
    plate(claw,gun,-3.7,4,[-12,-28,12,-28,14,9,6,22,-11,13],.56);
    for(let j of [-1,1])line(claw,brass,[[j*17,-28,10.1],[j*19,-12,10.6],[j*18,4,10.55]],.18);

    for(let j=-1;j<=1;j++){
      const blade=grp(claw,j*12.1,-37,6,'Talon');

      facet(blade,gold,[[-6.2,-4,8],[6.2,-4,8],[-6.2,-4,-6],[6.2,-4,-6],[6,6,8],[0,21,13],[-6,7,8],[0,9,-4]]);
      // Bilah cakar melengkung di bawah kepalan tangan.
      sweep(blade,metal,[[0,-4,1,5.9,7.2],[0,-12,3.4,6,8.2],[.45,-25,4.25,5.7,8.8],[.4,-38,2,4.6,7.35],[-.6,-50,-2.5,3.15,5.45],[-1,-59,-8.5,1.7,3.07],[-2,-63+Math.abs(j)*2,-13,.09]],7,true);
    }
  }
  // Kedok runcing dengan dua celah untuk mata hijau.
  const head=grp(chest,0,197.5,5,'Silver helm');
  head.scale.setScalar(.93);
  const enamel=0xdad8da, shadowSilver=0xa6a4ab,groove=0x504d5d, mask=0x322f46;
  sweep(head,mask,[[0,-16,2,7.5,8.5],[0,-12,3,9.2,10.5],[0,-5,2,11.7,12],[0,3,0,11,10]],12,true);
  facet(head,mask,[[0,-14,14],[0,-7,19],[0,-2,15],[-10,-1,8],[10,-1,8],[-7,-11,10],[7,-11,10],[0,-7,0]],'Face guard');
  sweep(head,enamel,[[0,.3,-1,12.3,12.3],[0,4,-1,13.1,13.8],[0,8,-1.4,12.3,12.9],[0,11,-1.2,10.5,11],[0,13.8,-1,7.8,8],[0,15.4,-1,4,4.5],[0,15.8,-1,.1,.12]],28);
  for(const s of [-1,1]){
    const p=grp(head);p.scale.x=s;
    // Puncak helm dan paruh atas.
    facet(p,enamel,[[0,14.3,3],[5,13.2,4],[10,10,6],[12,6,7],[11,4.8,9.8],[6,1.6,17],[0,-.55,21.8],[0,5,18],[0,10,12],[6,9,10.65],[0,2,7]],'Crown');
    facet(p,metal,[[0,1.2,21.15],[0,-3.5,22.5],[0,-10.35,21.88],[3.6,-6,19.2],[8.8,.5,13.4],[12,4.55,9.25],[11.7,6.4,9.6],[6,3,17.2],[0,-3,13]],'Beak');
    facet(p,shadowSilver,[[0,-10.35,21.88],[0,-7.65,22.14],[3.5,-5.76,19.26],[9.65,.32,12.05],[8.6,-2.54,12.6],[2,-9,20.28],[0,-7,15]],'Visor bevel');
    line(p,groove,[[0,-7.65,22.19],[3.35,-4.95,19.81],[6.3,-2.38,16.64],[8.8,.5,13.52]],.105);
    // Letak mata dihitung dari pusat kepala.
    facet(p,ink,[[7.9,-2,14.85],[9.25,1.55,13.5],[12.45,3.5,9.8],[12.5,.2,9.8],[10.2,-2.5,12.5],[8,-2.9,13.9],[7,1,7]],'Eye recess');
    facet(p,eye,[[9.69,-1.23,13.37],[11.75,1.84,10.94],[11.48,-.37,11.43],[10.2,-1.49,12.98],[9.88,.5,11.9]],'Emerald lens');
    facet(p,groove,[[8.47,-2.2,14.95],[8.56,-1.2,15.46],[11.75,2.65,11.51],[10.38,.77,13.38],[6.7,-.5,13.8]],'Optic shroud');

    facet(p,metal,[[8.4,-3.1,14.1],[12.5,.45,10],[13.65,3.45,5],[13.7,-2.25,4],[10,-7.5,9.1],[9.6,-14.2,10.3],[8.7,-4,8]],'Cheek blade');
    facet(p,shadowSilver,[[8.35,-3,14.17],[9.62,-14.2,10.36],[10.4,-3.8,12.43],[12.5,.3,10.1],[10,-6,10]],'Cheek edge');
    const temple=grp(p,11.7,0,0);temple.rotation.y=Math.PI/2;
    plate(temple,shadowSilver,0,2.25,[-8,4,-3,8,6,7,12,3,9,-5,5,-8,-3,-7,-7,-3],.35);
    plate(temple,metal,1.46,.7,[-7,3,-2,7,6,6,10,3,7,-4,4,-5,-2,-5,-6,-2],.18);
    line(temple,groove,[[-5.8,-1,2],[-3,-2.8,2],[3,-2.8,2],[7,0,2]],.14);
    for(let j=0;j<2;j++)rivet(temple,j*5-2,-1,1.96,.43);
    line(p,groove,[[0,6,17.15],[3.4,6.4,14.9],[5.85,6.4,13.38],[6.65,9.3,10.24],[6.1,12.7,5.23],[5,14.87,0],[4.3,14.05,-7]],.117);
    // Tanduk melengkung ke belakang dengan cincin di pangkal.
    rod(p,groove,[11.2,5.7,1],[14.1,6,1],4.85,4.45,18);
    let horns=[[13,6,1,4.18],[16,6.6,1,3.76],[19,7.5,.7,3.43],[22,8.6,.35,3.06],[24.3,10.2,.24,2.85],[24.75,17.5,.35,1.85],[25.5,27.4,.64,.054]];
    sweep(p,metal,horns,10,true);
    for(let i=0;i<6;i++){
      let [x,y,z,r]=horns[i],a=V(x,y,z),b=V(...horns[i+1].slice(0,3));
      if(i!==4)rod(p,i===5?groove:iron,a.toArray(),a.clone().lerp(b,i===5?.108:.32).toArray(),r+.064,r-.012,12)
    }
    // Untaian merah mengikuti leher di bawah tanduk.
    for(let i=0;i<10;i++){
      let t=i/9;
      const x=13*Math.cos(t*1.47),z=-1-11*Math.sin(t*1.47);
      sweep(p,i%3===1?0xc73530:0xa9262b,[[x*.8,5,z,3],[x,-1,z-1,3.85],[x*1.12,-8,z-6,3.8],[x*1.22,-15,z-12-t*5,3],[x*1.37,-23-6*t+3*(i%3),z-16-7*t,.12]],9,true)
    }
  }
  sweep(head,iron,[[0,.45,19.35,2.65,2.7],[0,4.6,20,2.3,2.15],[0,15.1,22.2,1.35,1.25],[0,28.5,25.2,.035]],7,true);
  // Dua sisi perisai bertemu di lambang matahari.
  for(let s of [-1,1]){
    const panel=grp(chest,0,157,-33,'Perisai');
    panel.scale.x=s;
    const half=grp(panel,0,0,0,'Hinged panel');
    rod(panel,gun,[7,0,25],[13,-3,3],5);
    const hinge=grp(panel,12,-3,4,'Engsel');
    rod(hinge,iron,[0,0,0],[19,0,-2],3.1);
    const shape=[1,29,36,26,69,-13,52,-64,1,-77];
    plate(half,brass,0,6,shape,1.35);
    plate(half,gold,0,6.8,[1,29,36,26,69,-13,52,-64,1,-77],.6);
    plate(half,gun,3.6,1,[4,24,34,21,64,-14,48,-60,4,-71]);
    plate(half,ink,4.3,1,[7,21,32,18,60,-14,46,-57,7,-66]);
    for(let x=9;x<50;x+=10)line(half,iron,[[x,-48,5],[x,-14,5],[x*.65,12,5]],.45);
    const emblem=grp(half,0,-21,-4);emblem.rotation.y=Math.PI;
    plate(emblem,brass,.1,.8,[-4,44,-33,41,-64,7,-48,-39,-4,-50]);
    plate(emblem,gold,.9,.65,[-6,42,-31,39,-61,6,-46,-37,-6,-47]);
    for(let j=0;j<4;j++){
      let a=(j+.5)*Math.PI/4-Math.PI/2;
      let ray=grp(emblem);ray.rotation.z=a;
      plate(ray,edge,1.65,.62,[-23,7,-23,-7,-38,0],.28)
    }
    for(let [r,c,w,z] of [[21,brass,2.6,1.3],[20,edge,1.4,2.2],[14,brass,1.2,2.3],[12,edge,1.3,2.3]]){
      line(emblem,c,Array.from({length:23},(_,i)=>{let a=(i/22-.5)*2.88;return [-r*Math.cos(a),r*Math.sin(a),z]}),w)
    }
  }
  return root;
}

// Pemain berbagi geometri. Masing-masing mempunyai sendi dan warna sendiri.
function sambung(root){
  const head=root.getObjectByName('Silver helm'),body=root.getObjectByName('Torso');
  const sisi=[],anim=[];
  const cari=nama=>root.getObjectsByProperty('name',nama);
  const kaki=cari('Lower body');
  for(const [i,q] of cari('Bahu').entries()){
    const s=q.scale.x,p=kaki[i];
    const hip=p.getObjectByName('Hip pivot'),kneePivot=p.getObjectByName('Knee pivot');
    const ankle=p.getObjectByName('Ankle pivot'),foot=p.getObjectByName('Clawed foot');
    const arm=q.getObjectByName('Upper arm'),fore=q.getObjectByName('Lengan bawah');
    const shoulder=q.getObjectByName('Pauldron'),spike=q.getObjectByName('Spike');
    const palm=q.getObjectByName('Palm'),claw=q.getObjectByName('Gauntlet'),thumb=q.getObjectByName('Thumb');
    const talons=claw.getObjectsByProperty('name','Talon');
    const fingers=palm.getObjectsByProperty('name','Finger').map(finger=>({finger,joint:finger.getObjectByName('Knuckle')}));
    sisi.push({s,hip,kneePivot,ankle,p:foot,arm,fore,h:palm,shoulder});
    anim.push((v,open,lift,drill,throwing,gather)=>{
      const grip=lift+gather;
      const raise=grip>.0001?lift/grip:0;
      const power=grip*(1-throwing);
      const reach=lift*(1-throwing)+drill;
      // Pangkal paha, lutut dan pergelangan kaki berputar terpisah.
      hip.rotation.set((s<0?-1.23:-.30)*lift+.01*drill-(s<0?.2:.58)*gather,0,(s<0?.48:.24)*lift-.177*drill+.155*gather,'ZXY');
      kneePivot.rotation.x=(s<0?1.54:.68)*lift+.048*drill+(s<0?.37:.77)*gather;
      ankle.rotation.x=(s<0?.32:.02)*lift+1.04*drill;
      foot.rotation.y=.34+.05*lift-.31*drill;
      const a=new T.Euler(-.03-v*(s<0?.74:.36),0,.55+v*.15,'ZXY');
      const b=new T.Euler(-.139-v*(s<0?1.01:.71),0,-.375-v*.12,'ZXY');
      const S=T.MathUtils.lerp;
      arm.rotation.set(S(a.x,0,drill)-1.54*throwing,0,a.z+2.03*drill,'ZXY');
      fore.rotation.set(S(b.x,0,drill)-.34*throwing,0,b.z+1.37*drill,'ZXY');
      // Siku maju lebih dahulu, lalu lengan bawah naik dari dada ke atas kepala.
      if(power>0){
        const angle=S(-.93,Math.PI/2,raise),out=S(.55,Math.PI-2.75,raise);
        const slope=S(.042,.771,raise),elevation=S(.052,Math.PI/2,raise);
        const frame=(pitch,spread)=>new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2-pitch,0,spread,'XYZ'));
        const forward=frame(angle,out),brace=frame(elevation,slope);
        const tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.245*lift);
        arm.quaternion.slerp(tilt.multiply(forward),power);
        fore.quaternion.slerp(forward.clone().invert().multiply(brace),power);
      }
      arm.position.y=168+8*lift;shoulder.position.y=170+7*lift;
      // Telapak saling berhadapan, pelat pelindung di sisi luar.
      const roll=-Math.PI*drill;
      claw.position.set(8*Math.cos(roll)+Math.sin(roll),-19,Math.cos(roll)-8*Math.sin(roll));
      claw.rotation.set(.003*power,1.20+.371*power-2.771*drill,0,'YXZ');
      talons.forEach((blade,k)=>{
        const j=k-1;
        blade.rotation.set(.113*drill,0,-drill*j*.166,'XYZ');
      });
      palm.rotation.set(0,roll,.07*power,'YZX');
      fingers.forEach(({finger,joint},i)=>{
        finger.rotation.set((i-1.5)*.09*power,0,.96*(1-power)-.14*power);
        joint.rotation.z=1.14*(1-power)+.35*power;
      });
      thumb.rotation.x=-.58*power;
      thumb.rotation.z=-.3*power;
      spike.rotation.x=-.64*reach;
      shoulder.rotation.z=.32*reach;
    });
  }
  for(const panel of cari('Perisai')){
    const hinge=panel.getObjectByName('Engsel'),half=panel.getObjectByName('Hinged panel');
    anim.push((_,open)=>{hinge.scale.x=.3+.71*open;hinge.rotation.y=.23*open});
    anim.push((v,open)=>{half.rotation.set(.065,.09+.18*open,.69*open,'YXZ');half.position.x=.9+21*open})
  }
  function pose(ready=0,open=0,lift=0,drill=0,throwing=0,gather=0){
    root.position.y=lift*29+drill*47+gather*15;
    body.rotation.x=-.245*lift+.535*throwing;
    body.rotation.z=0;
    body.rotation.y=.18*ready;
    head.rotation.set(-.066+.06*ready-.24*lift+.19*gather+.43*throwing+.27*drill,.065-.13*ready-.14*lift,0);
    anim.forEach(f=>f(ready,open,lift,drill,throwing,gather))
  }
  pose();return {root,head,pose,sisi,body}
}

const BAGIAN = { 'Silver helm':'kepala', 'Lower body':'kaki', Bahu:'lengan', Perisai:'perisai' };
let cetakan;
export class Dewa extends Modular {
  constructor(bots, scene) {
    super(scene, { type: 'dewa', P: PALET, mat: MAT, skala: .0401, sets: SET_DEWA, kitOf: {} });
    this.rig.rotation.y = 0;
    const root = cetakan ? cetakan.clone() : rangka();
    this.rig.add(root);
    if (!cetakan) {
      this.rakit(root, 'badan');
      cetakan = root.clone();
    } else {
      root.traverse(o => {
        if (!o.isMesh) return;
        o.material = this.mat;
        o.part = o.name;
        o.pop = 1;
        o.tri = o.geometry.attributes.position.count / 3;
        this.meshes.push(o);
      });
    }
    this.model = sambung(root);
    this.arms = this.legs = this.model.sisi;
    this.repaint();
  }
  // Satukan semua pelat per sendi agar tidak digambar satu per satu.
  rakit(g, part) {
    const jenis = BAGIAN[g.name] || part;
    const isi = g.children.filter(c => c.geo);
    for (const c of g.children) if (!c.geo) this.rakit(c, jenis);
    if (!isi.length) return;
    this.mesh(g, jenis, b => {
      for (const c of isi) {
        c.updateMatrix();
        b.add(c.geo, c.warna, c.matrix);
        g.remove(c);
      }
    }, [0, 0, 0]).name = jenis;
  }
  useSet(n) {
    const [cfg, pal] = SET_DEWA[n];
    this.cfg = { ...cfg };
    this.pal = [...pal];
    this.repaint();
  }
  repaint() {
    const u = this.mat.u, k = u.uK.value;
    this.pal.forEach((c, i) => k[i].set(c));
    u.uE.value[3].copy(k[3]);
    u.uPal.value[5].copy(k[0]);
    // Warna tepi dan bayangan mengikuti perubahan warna zirah.
    for (const [i, j] of [[4,0], [5,0], [17,1], [18,1], [8,2], [9,2]]) {
      k[i].set(WARNA[i]).multiply(k[j]);
      const asal = new T.Color(WARNA[j]);
      k[i].setRGB(k[i].r / asal.r, k[i].g / asal.g, k[i].b / asal.b);
    }
  }
  build() { this.repaint(); }
  update(dt, s) {
    this.t += dt;
    const a = this.act;
    if (a) a.t += dt;
    const k = a ? Math.min(1, a.t / a.dur) : 0;
    const { root, body, head, pose, sisi } = this.model;
    const w = this.w, laju = s.v || 0, cepat = sstep(8, 50, laju);
    w.fly = damp(w.fly, s.mode === 'fly' || s.mode === 'swim' ? 1 : 0, 6, dt);
    w.air = damp(w.air, s.mode === 'air' ? 1 : 0, 9, dt);
    w.mv = damp(w.mv, s.mode === 'ground' ? sstep(.1, 6, laju) : 0, 10, dt);
    this.jet = damp(this.jet, s.jet || 0, 8, dt);
    this.exT = damp(this.exT, this.explode, 6, dt);
    const x = this.exT, udara = w.fly + .6 * w.air;
    const putar = a?.name === 'tornado' ? sstep(0, .18, k) * (1 - sstep(.8, 1, k)) : 0;
    const surya = a?.name === 'surya' ? sstep(0, .18, k) * (1 - sstep(.73, 1, k)) : 0;
    const angkat = surya * sstep(.2, .54, k), lempar = surya * sstep(.55, .69, k);
    const tebas = a?.name === 'cakar' ? sstep(0, .25, k) * (1 - sstep(.63, 1, k)) : 0;
    const bebas = (1 - putar) * (1 - surya), gerak = bebas * w.mv;
    pose(.22 * udara * bebas, Math.max(x, w.fly, tebas * .55) * bebas, angkat, putar, lempar, surya - angkat);
    // Putar sepanjang sumbu tubuh, lalu arahkan ujung cakar ke +Z.
    const miring = sstep(.2, 1, putar);
    const rebah = w.fly * cepat * bebas * .95 + miring * Math.PI / 2;
    const napas = this.still ? 0 : Math.sin(this.t * 2.6);
    this.ph += dt * Math.min(3.5, laju / (12 + 8 * cepat));
    const turun = gerak * (7 + 8 * cepat + 3 * Math.cos(this.ph * 4 * Math.PI));
    root.position.y += .33 - turun + 125 * (1 - Math.cos(rebah)) + udara * napas * 2 - 47 * miring;
    root.position.z = -(125 + 28 * miring) * Math.sin(rebah);
    const sudut = a?.name === 'tornado' ? 8 * Math.PI * sstep(0, 1, k) : 0;
    root.rotation.set(rebah, sudut, -.14 * w.fly * bebas * clamp(s.turn || 0, -2, 2), 'XYZ');
    if (putar && !this.pusaran) {
      this.pusaran = pitaTornado();
      root.add(this.pusaran);
    }
    if (this.pusaran) {
      this.pusaran.visible = putar > 0;
      this.pusaran.material.opacity = 1.45 * miring;
      this.pusaran.rotation.y = -sudut * .62;
    }
    body.rotation.y += (a?.side || 1) * tebas * (.46 - sstep(.25, .58, k));
    body.position.y = 125 + .65 * napas + 12 * x;
    head.position.y = 197.5 + 22 * x;
    head.rotation.x += (clamp(s.look?.pitch || 0, -.34, .32) - .82 * rebah) * bebas;
    head.rotation.y += clamp(s.look?.yaw || 0, -.72, .72) * bebas;
    for (const l of sisi) {
      const [langkah, naik] = this.foot(l, this.ph + (l.s < 0 ? .5 : 0), .55, 36 + 14 * cepat, 20 + 12 * cepat, s);
      // Dua ruas kaki dari pinggul ke lutut (55) dan dari lutut ke mata kaki (45).
      const z = gerak * langkah, h = 100 - turun - gerak * naik;
      const lutut = Math.acos(clamp((h*h + z*z - 55*55 - 45*45) / (2*55*45), -1, 1));
      const paha = -Math.atan2(z, h) - Math.atan2(45 * Math.sin(lutut), 55 + 45 * Math.cos(lutut));
      l.hip.rotation.x += paha - udara * bebas * (l.s < 0 ? .48 : .12);
      l.kneePivot.rotation.x += lutut + udara * bebas * .64;
      l.ankle.rotation.x -= paha + lutut;
      l.hip.position.x = 16 + 12 * x;
      l.arm.position.x = 36 + 24 * x;
      l.shoulder.position.x = 34 + 26 * x;
      const sabet = a?.side === l.s ? tebas : 0;
      l.arm.rotation.x += .013 * z * (1 - sabet) - sabet * (1.85 - sstep(.36, .68, k));
      l.arm.rotation.z += sabet * (.32 - .9 * sstep(.27, .62, k));
      l.fore.rotation.x -= .29 * gerak * (1 - sabet);
    }
    this.mat.u.uGlow.value = 1 + 2 * surya + putar;
    this.lihat(s);
    if (a?.hit && !a.done && k >= a.at) { a.done = true; a.hit(); }
    if (k >= 1) this.act = null;
  }
}
