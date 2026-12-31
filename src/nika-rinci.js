// Mesin NIKA. Semua ukuran dalam satuan gambar rangka (7 cm). Komponen kaku
// masuk ke jala induknya sebelum dicetak, tanpa simpul animasi baru.
// Warna, kadar logam, kekasaran.
export const LAPISAN = [
  [0xb27635, .72, .32], [0xdee6ef, .84, .24], [0x46546a, .61, .39],
  [0x192234, .46, .49], [0x3388fe, .25, .29], [0xff6526, .24, .36]
];

export function perinci({ root, head, shield, gun, box, plate, rod, facet, W, L, B, C, R, E }) {
  const [kuningan, krom, baja, arang, biru, jingga] = LAPISAN.map(l => l[0]);
  const gelap = 0x080c16, es = 0xdce5f3;
  // Cakram bertingkat. +z menatap pemain dari depan, -z di punggung.
  function cakram(p, x, y, z, radius, arah = 1, lampu = false) {
    const lapis = (c, a, b, r, t = r, n = 12) =>
      rod(p, c, [x,y,z+a*arah*radius], [x,y,z+b*arah*radius], r*radius, t*radius, n);
    lapis(arang,-.4,.08,1,.96);
    lapis(baja,.08,.21,.89,.82);
    lapis(gelap,.21,.28,.72);
    lapis(kuningan,.28,.35,.61,.56,10);
    lapis(gelap,.35,.4,.47,.44,8);
    lapis(lampu ? E : krom,.4,.44,.34,.29,lampu ? 12 : 6);
    for (let i=0; i<8; i++) {
      const a = i*Math.PI/4;
      box(p, lampu && i%2 ? E : arang, x+.79*radius*Math.cos(a), y+.79*radius*Math.sin(a),
        z+.225*arah*radius, radius*.22, radius*.105, radius*.07, a);
    }
  }
  function bantalan(p, x, y, z, r) {
    const lapis = (c,a,b,k,n) => rod(p,c,[x+a*r,y,z],[x+b*r,y,z],k*r,k*r,n);
    lapis(arang,-.6,.08,1,10);
    lapis(krom,.08,.14,.77,10);
    lapis(kuningan,.14,.24,.68,8);
    lapis(gelap,.24,.29,.49,8);
    lapis(baja,.29,.35,.32,6);
  }
  function piston(p, a, b, r) {
    const titik = t => a.map((v,i) => v+(b[i]-v)*t);
    rod(p,arang,a,titik(.56),r,r,8);
    rod(p,kuningan,titik(.4),titik(.55),r*1.15,r*1.15,8);
    rod(p,krom,titik(.55),b,r*.6,r*.6,8);
    rod(p,baja,titik(.86),b,r*.86,r*1.18,8);
  }
  function baut(p,x,y,z,r=.85) {
    rod(p,arang,[x,y,z-.45],[x,y,z+.05],r,r,8);
    rod(p,krom,[x,y,z+.05],[x,y,z+.18],r*.62,r*.58,6);
  }
  // Perisai dada melingkari kompresor. Pelindung leher menutupi pangkal sendi.
  plate(root,arang,27.5,3,[-13,194,-10,202,10,202,13,194,9,182,0,177,-9,182],.55);
  plate(root,R,29.7,2,[-14,200,-7,198,7,198,14,200,10,194,0,191,-10,194],.32);
  plate(root,baja,28,3,[-8,184,0,178,8,184,5,178,0,175,-5,178],.25);
  cakram(root,0,189,30,7.6,1,true);
  for (let i=0; i<3; i++) {
    const y = 157+i*8;
    plate(root,baja,22.9,1.5,[-6,y+2,6,y+2,4,y-1,0,y-3,-4,y-1],.26);
    box(root,gelap,0,y+.55,23.84,6,1,.42);
  }
  // Rumah turbin dan sirip pendingin di punggung.
  plate(root,arang,-32,5,[-21,209,-12,217,12,217,21,209,21,184,12,170,-12,170,-21,184],.6);
  plate(root,B,-35,2,[-14,213,14,213,18,197,9,176,-9,176,-18,197],.45);
  cakram(root,0,195,-37,15,-1,true);
  for (let j=0; j<4; j++) box(root,baja,0,176-3*j,-33,17-j*2,1.5,4);
  for (const p of head.children.filter(o => o.name.endsWith(' helmet'))) {
    bantalan(p,14.65,1,-.8,3.65);
    facet(p,arang,[[3.6,9.6,12.3],[9.8,9.2,7],[10.8,7.4,7],[7.8,7.8,11],[4.1,8.1,13],[5,8,6]]);
    facet(p,es,[[3.5,11.8,11.1],[7,11.7,7.1],[10.4,9,7],[7.5,9,11.1],[3.9,9.4,12.5],[4,9,7]]);
    facet(p,baja,[[5.4,-2.6,14],[6.3,-1.9,13.9],[6.4,-7.6,13.2],[4.8,-9.9,13.95],[5,-7,13.7],[5,-6,11.7]]);
    facet(p,arang,[[6.8,-8.1,13.6],[12,-5,9.5],[10.6,-9.6,9.5],[5.6,-11.4,13.7],[6.5,-7,10]]);
    facet(p,krom,[[7,-8,13.7],[9,-7,12.2],[7,-11.7,13.1],[6.4,-12.4,13.3],[7,-8,11]]);
    rod(p,kuningan,[3.7,4.8,17],[4.15,4.8,17.8],1.22,1,8);
    baut(p,4.1,4.8,17.8,.67);
    baut(p,10.6,-5.6,11.6,.58);
    box(p,gelap,10.1,-7.2,11.47,2,.48,.65,.45).rotation.y=.51;
    // Penguat dan penghantar antena.
    facet(p,kuningan,[[5,6.4,16.28],[6.3,10,15.9],[11.45,25,11.35],[5.15,9,16.27],[5.3,8,15.8]]);
    facet(p,baja,[[7,6.1,17.1],[9.3,7,16.5],[26,19.7,10.1],[11,9.1,16.3],[8.3,7,16.4]]);
  }
  for (const nama of ['Left','Right']) {
    const p = root.getObjectByName(nama), cari = n => p.getObjectByName(n);
    // Tulang kerah, kabel leher dan pelindung pangkal paha bagian belakang.
    plate(p,baja,16,5,[3,206,10,214,18,215,24,209,13,204],.34);
    plate(p,arang,19,2,[8,207,12,213,17,214,22,209,14,206],.28);
    piston(p,[6,208,16],[10,216,10],1.4);
    plate(p,arang,-15,3,[1,147,18,147,25,135,21,120,7,115,2,122],.39);
    plate(p,es,-17,2,[3,143,18,144,23,135,19,123,8,118,4,124],.3);
    plate(p,baja,-18.4,.92,[6,138,19,139,17,128,9,125,6,128],.19);
    for(let j=0;j<3;j++) box(p,arang,12.5,130+j*2.9,-19.1,8+j,1.6,.82,.12);
    box(p,jingga,14,142,-18.34,6,1,.7);
    // Bahu bersusun dengan celah di bawah pelat. Piston diikat pada rangka dada.
    // Bidang luar bahu miring mengikuti rusuk dari (57,202) ke (64,218).
    // Pelat diputar langsung di ruang badan agar tetap digabung oleh rakit().
    const insang = (warna, z, d, bentuk, b = .18) => {
      const m = plate(p, warna, 0, d, bentuk, b);
      m.rotation.set(0, Math.PI/2, -Math.atan2(7,16), 'ZYX');
      m.position.set(61.25+.916*z, 210-.401*z, 0);
    };
    insang(baja,.35,1.1,[-12,-4,-9,-7,8,-7,12,-4,12,4,8,7,-9,7,-12,4]);
    insang(L,1,.8,[-11,-3,-8,-6,7,-6,11,-3,11,4,7,6,-8,6,-11,3]);
    insang(arang,1.55,.6,[-9,3,-6,4,8,4,9,-2,5,-4,-7,-4]);
    for (let i=0;i<5;i++) {
      const j=3*i-7;
      insang(i===0 ? kuningan : baja,2.05,.65,[j,-3,j+1.3,-3,j+2.7,3.3,j+1.4,3.3],.11);
    }
    insang(es,1.86,.45,[-10,2,-9,4,-6,5,9,5,7,3.65,-6,3.65]);
    plate(p,arang,15,3,[27,201,31,207,51,220,65,218,57,203,48,195,45,204,35,202],.42);
    plate(p,es,17,1.5,[29,203,51,218,61,217,52,210,42,207],.35);
    plate(p,W,17,2,[55,209,64,217,61,207,52,198,49,199],.32);
    plate(p,B,17,2,[28,202,35,205,43,208,36,202,29,199],.24);
    plate(p,R,18.15,.65,[49,214,54,217,58,217,53,214],.12);
    plate(p,L,16.8,1.4,[29,194,39,200,46,198,40,193,33,188],.22);
    plate(p,W,17.7,1.2,[31,194,39,199,43,198,33,190],.17);
    for (let i=0;i<3;i++) box(p,baja,50+2.4*i,206+1.3*i,17,1.1,5,.95,-.41);
    cakram(p,44.7,202.2,17.9,4.45);
    baut(p,35,204.5,18.2);
    plate(p,arang,-15,2,[28,204,53,218,62,216,55,202,36,190],.4);
    plate(p,L,-16.6,1.5,[30,203,54,217,60,215,49,206,36,194],.36);
    box(p,arang,57,221.9,0,5.8,5.9,20,.72);
    for(let j=0;j<3;j++) box(p,baja,56.9,222.7,4.3*j-4.3,6.6,6.5,2.35,.72);
    plate(p,baja,21,6,[8,204,15,213,30,207,32,197,25,201,15,201],.25);
    plate(p,B,24.4,2,[7,203,16,211,28,207,29,202,20,204,11,200],.34);
    plate(p,C,26,1,[14,205,17,209,26,206,24,205],.18);
    plate(p,arang,24,5,[13,184,27,186,31,198,31,184,21,178,12,181],.23);
    plate(p,krom,26.7,1,[10,185,20,183,27,186,23,182,14,181],.18);
    for(let i=0;i<3;i++) box(p,kuningan,17+i*3,202.4+i*.28,26.2,1.5,.9,.6,.12);
    piston(p,[19,184,21],[8.3,154,21],2.1);
    plate(p,arang,20,3,[14,178,25,183,21,168,10,152,12,164],.26);
    for (let i=0;i<4;i++) box(p,baja,19-i*1.75,176-i*4,22,6.1,1.7,1.3,.45);
    plate(p,B,21.4,2,[10,179,15,183,11,164,6,155,6,168],.25);
    plate(p,L,24.4,1,[8.6,140,16,142,16,130,11,127,9,129],.2);
    box(p,arang,12.5,137,25,6,1.5,.75,.2);
    box(p,jingga,13.5,137.2,25.42,3.3,.71,.28,.2);
    baut(p,12,132,25.2);
    plate(p,baja,22,2,[18,144,22,144,24,126,13,112,12,115,20,128],.18);
    piston(p,[3,175,-32],[12,155,-25],1.9);
    piston(p,[6,203,-32],[32,222,-41],2.55);
    cakram(p,41,220,-56,8.6,-1);
    cakram(p,41,220,-20,7.5);
    lengan(cari('Arm'),cari('Fore'));
    kaki(cari('Leg'),cari('Betis'),cari('Foot'));
    for(let i=0;i<5;i++) sayap(cari('Wing '+(i+1)),i);
    senjata(cari('Railgun'),cari('Barrel'));
  }
  function lengan(atas, bawah) {
    bantalan(atas,8,-25,0,5.3);
    piston(atas,[7,-8,7],[6,-23,5],1.62);
    plate(atas,arang,9.5,2,[-6,-11,-2,-6,5,-8,5,-17,2,-21,-4,-19],.23);
    plate(atas,L,11,1.6,[-6,-11,-2,-6,5,-8,4,-15,-4,-17],.21);
    box(atas,baja,0,-12,12,6,1,.75,.21);
    bantalan(bawah,9,-12,0,4.2);
    plate(bawah,arang,12.4,1,[-6,-12,0,-6,6,-12,4,-26,-2,-29,-5,-24],.22);
    plate(bawah,B,13.3,1,[-5,-12,0,-7,5,-12,4,-17,-4,-19],.28);
    plate(bawah,W,13.4,1,[-5,-20,5,-18,4,-24,0,-28,-4,-25],.25);
    for(let i=0;i<3;i++) box(bawah,baja,-2+2*i,-22+i*.4,14.18,1,3,.64,-.29);
    piston(bawah,[9,-13,-5.3],[8,-32,-4.4],1.6);
    for(let i=0;i<4;i++) {
      box(bawah,baja,4,-40-i*2.7,8.6,3,1.94,2.6,-.08);
      box(bawah,arang,-2.4,-40-i*2.7,9,6.5,1.92,1.7,.04);
    }
    box(bawah,arang,0,-33,10,13,2.5,2);
    box(bawah,kuningan,0,-33,11,6,1.3,1);
  }
  function kaki(paha,betis,telapak) {
    plate(paha,baja,14,1.8,[-8,-27,7,-27,7,-42,2,-49,-5,-47,-9,-38],.23);
    plate(paha,W,15.5,1.6,[-8,-28,6,-28,6,-37,2,-42,-5,-41,-8,-37],.25);
    plate(paha,L,15.4,1.4,[-7,-40,1,-43,6,-40,3,-48,-4,-47],.17);
    for(let i=0;i<2;i++) box(paha,arang,3,-32-i*2,16.6,4,.86,.65,.16);
    piston(paha,[10,-24,10],[8,-51,7],1.8);
    bantalan(paha,12,-56,0,8);
    plate(paha,arang,-14,1.5,[-7,-23,8,-22,9,-36,4,-48,-6,-47],.32);
    plate(paha,L,-15.2,1.4,[-6,-24,7,-24,7,-31,-6,-35],.22);
    for(const s of [-1,1]) piston(paha,[4*s,-46,-13],[4*s,-32,-15],1.65);
    plate(betis,baja,-11,3,[-7,-57,6,-57,9,-68,4,-71,-8,-67],.34);
    box(betis,kuningan,0,-62,-13,10,2,1.8);
    plate(betis,baja,17.8,3,[-8,-57,0,-52,7,-55,9,-65,3,-74,-7,-71],.4);
    plate(betis,B,20,2,[-7,-58,0,-54,6,-56,7,-63,0,-70,-6,-68],.35);
    plate(betis,krom,21.6,.9,[-6,-59,0,-55,5,-57,1,-58,-3,-61],.18);
    box(betis,gelap,0,-63,21.25,7,2,1);
    box(betis,E,0,-63,21.82,4.2,.9,.35);
    bantalan(betis,15,-72,-4,6.5);
    piston(betis,[12,-78,-4],[8,-107,-4],1.92);
    piston(betis,[7,-77,9],[5,-106,7],1.63);
    plate(betis,arang,12,4,[-6,-85,6,-86,4,-105,0,-111,-5,-105],.3);
    plate(betis,es,14.5,1,[-6,-90,0,-95,5,-92,4,-102,0,-109,-4,-102],.27);
    for(let i=0;i<3;i++) box(betis,baja,0,-97-i*2,15.34,6-i,1,.8);
    plate(betis,arang,-17,7,[-9,-68,8,-68,9,-85,1,-94,-9,-83],.36);
    for(let i=0;i<4;i++) box(betis,baja,0,-76-i*3,-21,14-i*2,1.5,3);
    plate(telapak,arang,-12,3,[-10,5,-6,16,6,16,10,5,7,2,-7,2],.3);
    plate(telapak,B,-14.2,2,[-9,6,-6,13,6,13,9,6],.21);
    box(telapak,baja,0,9,-15.6,12,3,1.8);
    box(telapak,E,0,9,-16.6,8,.92,.45);
    bantalan(telapak,12,14,1,5.8);
    for(const s of [-1,1]) {
      box(telapak,baja,6*s,4.6,31.8,5,3,2.5);
      box(telapak,arang,6*s,4.7,33,3.6,1.6,.8);
      box(telapak,kuningan,6*s,5,33.5,2,.8,.6);
      for(let i=0;i<4;i++) box(telapak,baja,10.6*s,2.5,20-i*8,3.8,3.2,4.5);
    }
    for(let i=0;i<3;i++) box(telapak,arang,0,11+i*1.5,25-i*2,10,.95,1.7).rotation.x=.55;
  }
  // Bilah bersegmen dengan tulang penyangga dan saluran pendingin.
  // Keenam nosel tetap di (65, 2, -13) dalam ruang bilahnya.
  function sayap(p,i) {
    const z=i ? 4 : 7, bl=i ? -3.8 : -5.8;
    plate(p,arang,z,.9,[8,5,27,10,62,4,90,1,64,-6,21,-6],.2);
    piston(p,[9,3,z+.2],[51,1,z+1],2.35);
    plate(p,i%2?C:B,z+1,1,[20,8,32,10,55,6,49,3,32,6,18,5],.18);
    plate(p,baja,z+1,1,[17,-3,51,-2,70,-6,40,-7,21,-6],.12);
    if(i%2===0) {
      cakram(p,65,2,z+.85,7.5);
      // Bibir knalpot mengelilingi inti yang menyala.
      rod(p,baja,[65,2,-6],[65,2,-9.6],9.1,8.6,12);
      rod(p,kuningan,[65,2,-9.6],[65,2,-10.5],7.6,7.35,12);
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4;
        box(p,arang,65+7.2*Math.cos(a),2+7.2*Math.sin(a),-10.7,1.8,3.1,3.2,a);
      }
    }
    const panjang = i ? 165 : 178;
    plate(p,arang,z,.78,[72,4,110,4,panjang,0,106,-4,78,-3],.13);
    plate(p,i%2?B:C,z+.68,.7,[73,3,104,3.1,95,-2,80,-2.1],.11);
    plate(p,i%2?baja:B,z+.74,.7,[107,3.1,panjang-5,0,112,-2.7,98,-2.3],.12);
    plate(p,biru,z+1.22,.48,[116,1.6,panjang-13,0,115,-.52,108,.36],.06);
    for(let j=0;j<3;j++) box(p,i%2 ? krom : arang,83+4*j,.6,z+1.22,1.6,4,.61,-.5);
    plate(p,baja,bl,1,[5,5,43,8,63,4,51,-4,16,-6],.18);
    piston(p,[13,1,bl-1],[56,2,bl-1],2.1);
    plate(p,arang,bl,.92,[74,4,117,4,173,0,97,-4,76,-2],.14);
    plate(p,i%2?B:C,bl-1,1,[74,3,115,3,102,-3,76,-1],.12);
    plate(p,E,bl-1,.5,[113,.8,123,1.7,165,.15,124,-.38],.08);
    for(let j=0;j<3;j++) box(p,arang,83+5*j,.25,bl-1.6,2,5,.68,-.46);
    if(i===0) {
      plate(p,baja,6.1,1.3,[9,25,26,33,35,28,93,17,77,16,30,22],.31);
      plate(p,es,7,1,[15,25,25,31,32,26,69,19,41,22],.21);
      plate(p,jingga,7.7,.53,[29,28,34,26,39,25,32,25],.1);
      plate(p,krom,-5.3,1.15,[10,24,25,32,31,27,91,17,35,22],.24);
      plate(p,arang,7.2,1,[27,19,45,21,77,13,53,10],.2);
      for(let j=0;j<6;j++) box(p,baja,39+j*4,18-j*.76,8,1.8,5,1.1,-.5);
    }
  }
  function senjata(rel,ujung) {
    plate(rel,arang,11,1.4,[-5,-24,4,-24,5,-79,0,-84,-5,-77],.18);
    plate(rel,W,12.2,1,[-4,-25,3,-25,3,-54,-4,-60],.22);
    box(rel,baja,0,-42,13,1.45,22,.84);
    for(let j=0;j<5;j++) box(rel,baja,0,-62-j*3,12.6,7,1.6,1.8,.2);
    bantalan(rel,8,-10,0,5.5);
    box(rel,baja,0,-48,-8.9,10,64,1.75);
    box(rel,arang,0,-47,-10,6,48,1);
    for(let i=0;i<6;i++) box(rel,L,0,-35-5*i,-10.7,8,2.5,1.4,.21);
    box(rel,kuningan,0,-82,11,4,2,2);
    box(ujung,baja,0,-24,6.3,8,5,1.7);
    rod(ujung,E,[0,-50.55,0],[0,-50.97,0],2.4,2.1,8);
  }
  for(const p of root.children.filter(g=>g.name==='Plasma cannon')) {
    const laras = p.getObjectByName('Laras plasma');
    for(let i=0;i<6;i++) box(laras,baja,0,-108+7*i,9.4,9,2.5,1.5);
    for(const s of [-1,1]) piston(laras,[6*s,-42,7],[5*s,-117,7],1.4);
    box(laras,jingga,0,-126,7.3,9,3,1.6);
    rod(laras,kuningan,[0,-155,0],[0,-157.4,0],5,4.7,8);
    box(laras,E,0,-158.84,0,3.6,.36,3.6);
  }
  for (const s of [-1,1]) {
    piston(gun,[6*s,-9,10],[5*s,-63,9],1.34);
    for(let j=0;j<6;j++) box(gun,baja,7*s,-28-j*4,9,2.5,1.9,2.8);
    piston(shield,[12*s,14,8],[5*s,-40,9],1.9);
  }
  for(const [y,r,h,c] of [[-71,6,6,baja],[-78,4.3,3,kuningan],[-87,4.1,8,arang],[-93,3.9,2,krom],[-102,4.3,8,baja],[-107,3.8,2,gelap],[-108.4,2.5,1,E]])
    rod(gun,c,[0,y+h/2,0],[0,y-h/2,0],r,r*.96,10);
  cakram(gun,0,-16,14,5.4,1,true);
  cakram(shield,0,5,11,10,1,true);
  plate(shield,baja,11,2,[-5,-8,5,-8,0,-44],.26);
  plate(shield,E,12.4,1,[-2,-11,2,-11,0,-36],.12);
}
