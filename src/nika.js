// NIKA. Geometri dan engsel dari Robot-Nika.html milik pengembang.
// +Z depan, +Y atas. Satu unit gambar = 7 cm.
import * as T from 'three';
import { LAPISAN, perinci } from './nika-rinci.js';
import { Modular } from './rakit.js';
import { KILAT, SPARK } from './fx.js';
import { clamp, damp, lerp, rnd, sstep } from './shared.js';

const ASLI = ['#f1f4fa', '#153f92', '#c82131', '#48ffdc'];
export const SET_NIKA = { Otomatis: [{ set: 'dasar' }, ASLI], Sayap: [{ set: 'sayap' }, ASLI], Daya: [{ set: 'daya' }, ASLI] };
export const PART_NIKA = { kepala: 'Kepala', badan: 'Badan', lengan: 'Lengan', kaki: 'Kaki', sayap: 'Sayap', senapan: 'Senapan', tameng: 'Tameng', rel: 'Meriam rel', plasma: 'Meriam plasma' };
const WARNA = [0xf1f4fa, 0x153f92, 0xc82131, 0x48ffdc, 0x303949, 0x707e90, 0x111829, 0x101629, 0xc6d1df, 0x225cba, 0xffb634, 0x080c16, 0x526176, 0xdce5f3, 0xb30f21, 0xffb813, 0xffe669, 0x006984, 0x932615, 0x931629];
const PALET = WARNA.map((c, i) => ['nika' + i, c, i >= 4 && i <= 7 ? .58 : .22, .34, [3, 15, 16].includes(i) ? c : 0]);
for (const [warna, logam, kasar] of LAPISAN) {
  PALET.push(['nika' + WARNA.length, warna, logam, kasar, 0]);
  WARNA.push(warna);
}
const MAT = { cat: [0, 1, 2, 8, 9, 13], dasar: 4, aus: .17, gl: 'if(k==3) g=1.4*uGlow+2.5*uPulse; if(k==15)g=.48; if(k==16)g=.86;' };

function rangka() {
const root=new T.Group(),W=0xf1f4fa,L=0xc6d1df,G=0x707e90,D=0x303949,K=0x111829,N=0x101629,B=0x153f92,C=0x225cba,R=0xc82131,Y=0xffb634,E=0x48ffdc;
let leftHand,rightHand;
function grp(p,x=0,y=0,z=0,name=''){let g=new T.Group();p.add(g);g.position.set(x,y,z);g.name=name;return g}
function mesh(p,geo,c,x,y,z){
 const m=new T.Object3D();m.geo=geo;m.warna=c;m.position.set(x,y,z);p.add(m);return m}
function box(p,c,x,y,z,a,b,d,r=0){let m=mesh(p,new T.BoxGeometry(a,b,d),c,x,y,z);m.rotation.z=r;return m}
function plate(p,c,z,d,q,b=.42){
 let s=new T.Shape();s.moveTo(q[0],q[1]);for(let i=2;i<q.length;i+=2)s.lineTo(q[i],q[i+1]);s.closePath();
 return mesh(p,new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:b>0,bevelSegments:1,bevelSize:b,bevelThickness:b}),c,0,0,z-d/2)}
function rod(p,c,a,b,r,t=r,n=12){let u=new T.Vector3(...a),v=new T.Vector3(...b),m=mesh(p,new T.CylinderGeometry(t,r,u.distanceTo(v),n),c,...u.clone().lerp(v,.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m}
// Convex cross sections with clipped corners
function shell(p,c,...rows){
 let pos=[],last;
 for(let [y,w,d,x=0,z=0] of rows){
 let ring=[[-.62,1],[.62,1],[1,.58],[1,-.58],[.62,-1],[-.62,-1],[-1,-.58],[-1,.58]].map(([a,b])=>[x+a*w/2,y,z+b*d/2]);
 if(last)for(let i=0;i<8;i++){let j=(i+1)%8;pos.push(...last[i],...last[j],...ring[i],...ring[i],...last[j],...ring[j])}
 if(!last||y===rows.at(-1)[0])for(let i=1;i<7;i++)pos.push(...ring[0],...ring[last?i:i+1],...ring[last?i+1:i]);last=ring}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return mesh(p,g,c,0,0,0)}
function pin(p,x,y,z,r){rod(p,D,[x,y,z],[x,y,z+1],r);rod(p,G,[x,y,z+1],[x,y,z+1.3],r*.64,r*.64,6)}
shell(root,K,[142,31,23],[171,37,26],[197,49,32],[215,46,30]);
shell(root,W,[143,42,29],[159,39,27],[174,39,26]);
shell(root,K,[175,39,30],[189,62,40,0,2],[202,65,39],[211,42,29]);
shell(root,D,[207,25,23],[211,23,20],[222,15,15]);
shell(root,K,[127,46,25],[143,47,29],[150,38,28]);
plate(root,W,17,11,[-9,143,0,149,9,143,6,124,0,119,-6,124]);
plate(root,R,22,6,[-7,145,-4,151,5,151,7,145,0,141]);
plate(root,K,19,6,[-7,181,7,181,5,151,-5,151]);
for(let i=0;i<3;i++)box(root,i===1?K:D,0,157+9*i,22,9,7,2);
plate(root,K,23,10,[-14,194,-9,205,9,205,14,194,8,183,-8,183]);
plate(root,R,29,3,[-12,198,12,198,8,194,0,193,-8,194]);
// Convex hard-surface pieces. Find supporting planes and triangulate each face once.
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
const head=grp(root,0,227.5,1.2,'Robot Nika • Helmet');
const obsidian=0x080c16,steel=0x526176,ice=0xdce5f3,ruby=0xb30f21,amber=0xffb813,lemon=0xffe669;
shell(head,D,[-11,12,17,0,1],[-8,19,21,0,1],[1,22,21,0,-1],[8,19,18]);
shell(head,W,[-7,19,13,0,-5],[-3,24,17,0,-4],[5,25,19,0,-2],[10,21,18,0,-1],[13,15,14],[14,9,9]);
shell(head,L,[-9,19,11,0,-6],[-7.3,22,11,0,-6],[-6.8,22,11,0,-6]);
shell(head,W,[-7,22,11,0,-6],[-4,24.5,10,0,-7.5],[-1,24.7,9,0,-8]);
box(head,D,0,5,-11.45,6,3.4,.55);box(head,E,0,5,-11.8,4.4,1.5,.3);
// Center ridge, front camera and recessed lens
shell(head,L,[6,6,22,0,2],[12.5,6,19,0,1],[15,5.3,11,0,.5]);
plate(head,W,11.4,4.5,[-3.25,6,3.25,6,2.85,12,2.1,13,-2.1,13,-2.85,12],.22);
plate(head,N,13.8,.55,[-2.5,6,2.5,6,2.1,11.5,-2.1,11.5],.12);
plate(head,0x006984,14.15,.25,[-1.9,8,1.9,8,1.75,11,-1.75,11],.06);
box(head,E,0,10.1,14.34,3.15,1.1,.12);
// Bridge and central crimson crest
facet(head,ruby,[[-3.7,7.6,14],[3.7,7.6,14],[-2.7,8.5,17.4],[2.7,8.5,17.4],[-1.5,1.6,17.6],[1.5,1.6,17.6],[0,.45,16.3],[0,2,13]],'Forehead crest');
facet(head,R,[[-2.6,8.25,17.35],[2.6,8.25,17.35],[0,7.4,18.5],[-1.45,1.7,17.65],[1.45,1.7,17.65],[0,1.65,18.15]],'Crest ridge');
facet(head,G,[[0,2.6,15.6],[-1.25,1,14],[1.25,1,14],[0,-2.8,16.45],[0,0,16.9]],'Nose bridge');
facet(head,ruby,[[-2.6,-8.6,16.1],[2.6,-8.6,16.1],[-1.5,-12.5,15.6],[1.5,-12.5,15.6],[-1.9,-7.6,17.45],[1.9,-7.6,17.45],[0,-7,17.8],[0,-12.9,16.8],[0,-10,11]],'Chin block');
facet(head,R,[[-1.9,-7.6,17.45],[1.9,-7.6,17.45],[0,-7,17.8],[0,-8.4,18.65],[0,-12.9,16.8],[-2,-11.5,16.9],[2,-11.5,16.9]],'Chin fairing');
for(let side of [-1,1]){
 const p=grp(head,0,0,0,side>0?'Left helmet':'Right helmet');p.scale.x=side;
 // Sloping glass follows the wraparound eye socket
 facet(p,obsidian,[[0,3.8,15],[8.7,6,9],[9,-2,9],[5,-6,11],[0,-5,15],[0,1,8],[7,3,5]],'Eye socket');
 const glass=(x,y,offset=0)=>[x,y,15.63-.63*x+offset];
 visorPiece(p,0x932615,[glass(.65,1.4),glass(7.6,4.2),glass(6.8,.6),glass(3,-1.75),glass(1,-1.3)],.65,'Optic bezel');
 visorPiece(p,amber,[glass(1.15,.98,.18),glass(7.2,3.62,.18),glass(6.25,.65,.18),glass(3.05,-1.05,.18),glass(1.6,-.86,.18)],.28,'Amber optic');
 visorPiece(p,lemon,[glass(1.65,.64,.23),glass(6.8,3,.23),glass(5.83,.88,.23),glass(3,-.52,.23)],.1,'Illuminated lens');
 // Helmet cap with layered, forward-projecting brow
 facet(p,W,[[2.5,12,11],[3,13.5,5],[7.4,12,4],[10,9.3,5.7],[11.5,6.8,7.3],[9,4.7,10.6],[2.1,3.5,14.3],[2,4,8]],'Crown');
 facet(p,L,[[.7,1.2,16.1],[8.4,4.4,11.7],[10,5.8,8],[8.5,3.6,10.4],[1,.75,14.9],[2,3.2,13]],'Brow rim');
 facet(p,W,[[.6,1.3,16.2],[1,4.3,16],[8.5,7.2,10],[11.7,6,6.8],[8.7,4.4,11.9],[4,4.9,14.8],[2,3.5,9]],'Brow armor');
 // Recessed cheek vents between two structural rails
 const cheek=(x,y,d=0)=>[x,y,17.9-.68*x+d];
 facet(p,obsidian,[cheek(8,.8,-1),cheek(11.8,3,-1),cheek(11.8,-4,-1),cheek(7,-7,-1),[6,-4,6]],'Cheek intake');
 facet(p,W,[[6.7,1.2,12.65],[8.55,4.35,11.6],[10.3,4.8,10],cheek(8,1.6,.6),cheek(7,-6.6,.6),[5.2,-10.1,12],[4.95,-9.2,13.2],[5.35,-1.1,13.6],[5.7,-1,9]],'Inner cheek rim');
 facet(p,W,[[10.1,4.8,10],[12.9,4.2,6.8],[13.25,-3.6,6.3],[11,-8.7,6],[6.6,-10.5,11.45],[7.3,-8,12.25],[11,-4.6,9.3],[11.5,1.5,9.3],[10,1,4]],'Jaw guard');
 visorPiece(p,K,[cheek(8.15,1.15,.32),cheek(11.2,2.7,.32),cheek(11,-3.8,.32),cheek(7.6,-5.9,.32)],1.6,'Recessed vent grille');
 for(let k=0;k<3;k++){
  let y=.51-k*2.2,x=8.18-k*.15;
  facet(p,W,[cheek(x,y-.48,.92),cheek(11.6,y+1.45,.92),cheek(11.6,y+.6,.52),cheek(x,y-1.2,.52),cheek(x,y-1.5,-.4),cheek(11.5,y+.2,-.6)],'Cheek louver');
 }
 facet(p,W,[cheek(11.15,3.4,1.1),cheek(12.25,3,.68),cheek(12.4,-3.7,.8),cheek(10.9,-5,1.08),[12.8,-1,6.8],[11.2,-2,8]],'Outer vent surround');
 facet(p,ice,[cheek(7.4,-5.8,.96),cheek(11.2,-3.6,.92),cheek(11.2,-5,.8),cheek(7.35,-7.3,.5),[7,-7,11],[11,-5,8]],'Lower vent surround');
 // Sculpted respirator folded along its central spine
 facet(p,steel,[[0,-1.1,16.1],[5.55,-2.25,13.05],[5.55,-9,12.4],[2.65,-10.3,15.1],[0,-8.6,16.3],[0,-4,10]],'Mask frame');
 facet(p,W,[[0,-1.25,16.6],[1.65,-2.1,16],[4.95,-2.8,13.8],[4.65,-8.65,13.65],[2.35,-9.9,15.25],[2.2,-7.65,16.45],[0,-6.9,17.75],[0,-3.8,17.7],[1,-5,12]],'Mask');
 for(let k=0;k<2;k++){
  let y=-4.15-1.36*k;
  visorPiece(p,D,[[0,y,17.83],[2.95,y-.8,16.16],[2.7,y-1.35,16.38],[0,y-.5,17.82]],.32,'Respirator vent');
 }
 facet(p,D,[[0,-11,13.9],[5.1,-9,12.1],[7.9,-8.7,5],[6,-7,2],[0,-8,9],[0,-7,14]],'Lower jaw');
 // Side pods with concentric bearing, lock bolts and rear fins
 const hub=(a,b,r,c,n=12)=>rod(p,c,[a,1,-.8],[b,1,-.8],r,r,n);
 hub(10.8,13.3,5.9,L,8);hub(13.25,13.7,4.95,steel);hub(13.6,14,4.4,K);hub(13.9,14.35,3.65,W,8);hub(14.35,14.55,2.45,L,8);hub(14.55,14.75,1.3,D,6);
 for(let k=0;k<4;k++){let a=k*Math.PI/2+.8,y=1+Math.sin(a)*3.02,z=-.8+Math.cos(a)*3.02;rod(p,steel,[14.33,y,z],[14.52,y,z],.29,.29,6)}
 const ear=grp(p,12.45,0,0);ear.rotation.y=Math.PI/2;
 plate(ear,W,0,1.25,[3,5,8,4,11,0,10,-7,4,-9,2,-5,5,-1],.16);
 for(let k=0;k<3;k++)box(ear,D,7.2,-1.5-k*1.6,.73,3.1,.52,.22,.16);
 facet(p,ice,[[11.8,3,4],[10.5,8.8,3],[8.25,11.65,-2],[10.45,8.5,-6],[12.6,4,-5],[12.95,4.2,2],[10,4,1]],'Temple');
 rod(p,G,[12.25,5.9,2.1],[13,5.9,2.1],.9,.9,8);
 rod(p,K,[13,5.9,2.1],[13.1,5.9,2.1],.48,.48,6);
 // Tapered fins have a ridged front and sweep back toward their tips
 facet(p,L,[[1.6,2.1,15],[2.7,5.3,16],[9.6,8.8,13.7],[7.5,4.5,13.6],[3.7,1.8,15.8],[2.65,3.9,17.2]],'Fin mount');
 facet(p,W,[[2.7,2.3,16.9],[3,5.3,16.8],[8,5.6,16.05],[8.1,8.4,15.5],[31,23.5,8.1],[6.2,6.2,17.4],[5,5,14.5]],'V-fin');
 facet(p,Y,[[2.5,5,15.25],[3.7,5.35,16.6],[5.6,6.6,15.6],[12.7,29,10.1],[4.15,10.35,16.3],[3,9.2,14.4]],'Gold fin');
}
box(root,D,0,192,-22,48,43,19);
for(let s of [-1,1]){
let p=grp(root,0,0,0,s===1?'Left':'Right');p.scale.x=s;
plate(p,B,13,12,[6,151,12,178,25,186,24,171,16,162,12,151]);
plate(p,K,18,9,[10,198,17,207,29,202,29,186,10,185]);
plate(p,G,23,3,[11,185,10,195,26,197,28,187]);
plate(p,K,25,1,[13,187,12,193,25,195,26,189],.2);
for(let y of [189,192.5])box(p,L,19,y,26,12,1.4,1,.13);
pin(p,21,201,23,1.2);
rod(p,D,[22,196,0],[46,196,0],9);
plate(p,W,0,27,[26,197,30,207,52,220,64,218,57,202,47,196,34,185,28,187],1);
plate(p,W,0,17,[43,213,66,231,77,232,70,224,56,211]);
plate(p,R,9,2,[58,225,66,230,73,231,68,228,60,225]);
plate(p,L,14.3,1,[28,198,49,208,47,197,33,186,29,188]);
plate(p,W,15.3,1,[29,197,48,206,46,198,33,188,30,189],.2);
box(p,D,35,201,14.5,7,.9,1,.48);pin(p,44,201,16,.7);
let arm=grp(p,42,193,0,'Arm');
shell(arm,W,[-24,13,14],[-10,18,19],[0,15,16]);
rod(arm,D,[0,-29,0],[0,-20,0],6);
rod(arm,K,[-8,-25,0],[8,-25,0],5);
let fore=grp(arm,0,-26,0,'Fore');
if(s===1)leftHand=fore;else rightHand=fore;


shell(fore,W,[-35,13,16],[-30,17,19],[-9,19,22],[-2,13,14]);
plate(fore,L,10,1,[-6,-27,-7,-10,0,-4,7,-10,4,-25]);
plate(fore,W,11,1,[-5,-26,-6,-11,0,-6,5,-11,3,-24]);
for(let j=0;j<3;j++)box(fore,G,0,-13-6*j,12,10,.42,.5);
shell(fore,W,[-36,17,19],[-31,18,20]);
box(fore,L,6,-44,0,4,10,13);box(fore,D,-6,-43,5,4,8,5,-.35);
box(fore,D,0,-37,0,13,6,14);
shell(fore,K,[-50,11,12],[-45,14,16],[-38,12,13]);
for(let i=0;i<4;i++)box(fore,D,0,-40-i*2.7,7,10,2.2,4);
rod(p,D,[15,180,-31],[15,166,-32],6,9);
rod(p,K,[15,166,-32],[15,165,-32],7);
rod(p,E,[15,165,-32],[15,164,-32],5);
rod(p,D,[15,165,-32],[15,163,-32],3);
plate(p,L,15,9,[6,141,23,148,27,123,12,109,7,112]);
plate(p,W,20,3,[7,140,22,146,24,124,12,111,8,114]);
plate(p,L,22,2,[7,140,18,144,18,128,8,121]);
plate(p,W,23,2,[7,140,16,143,16,129,8,123]);
box(p,D,13,136,24.4,4,.7,.6,.22);box(p,G,12,117,22,1,4,1);
// Folding side railguns
let rail=grp(p,32,143,0,'Railgun');
plate(rail,L,0,17,[-7,-4,0,0,7,-5,7,-86,-4,-90,-7,-76]);
for(let k of [-1,1]){
box(rail,L,k*7.3,-51,0,1.2,59,11);
box(rail,D,k*7.95,-22,0,.6,1,12);
box(rail,D,k*7.95,-66,0,.6,.7,12);
}
box(rail,W,0,-49,9,10,74,3);box(rail,G,6,-48,0,3,71,15);
box(rail,K,0,-12,10,11,17,5);box(rail,R,0,-14,13,7,10,2);
box(rail,K,0,-14,14.3,4,7,1);
box(rail,D,0,-87,0,12,4,16);
let tip=grp(rail,0,-87,0,'Barrel');
box(tip,G,0,-20,0,10,42,12);box(tip,D,0,-38,0,11,18,14);
box(tip,R,0,-48,0,12,4,15);box(tip,K,0,-50,0,8,1,11);
let rear=grp(rail,0,-4,0,'Rear');box(rear,G,0,20,0,11,42,16);box(rear,L,0,39,0,10,6,14);
rod(p,L,[20,144,14],[35,144,14],2.7);rod(p,D,[24,144,14],[27,144,14],3);

let leg=grp(p,15,133,0,'Leg');
shell(leg,D,[-64,18,18],[-10,21,21],[0,15,18]);
shell(leg,W,[-52,18,22],[-46,24,26],[-19,27,29],[-7,21,24]);
shell(leg,L,[-27,27,29],[-26,27.5,29.5]);
box(leg,D,6,-32,14,1.2,3,1);
rod(leg,D,[-11,-56,0],[11,-56,0],10);
rod(leg,G,[11,-56,0],[12,-56,0],6);
let knee=grp(leg,0,-56,0,'Knee'),shin=grp(knee,0,56,0,'Betis');
shell(shin,W,[-118,16,19],[-101,15,17],[-87,23,26],[-73,28,34,0,-3],[-61,21,22]);
shell(shin,L,[-104,16,18],[-103,16,18]);
plate(shin,N,12,10,[-8,-52,6,-52,9,-67,4,-78,-7,-72]);
plate(shin,W,15,8,[-7,-71,5,-68,9,-79,5,-91,-3,-94,-8,-83]);
plate(shin,D,19.5,1,[-2,-79,2,-79,2,-89,-2,-89]);box(shin,0x931629,0,-84,20.4,2.5,8,1);
rod(shin,G,[10,-72,-4],[14,-72,-4],6);rod(shin,D,[14,-72,-4],[15,-72,-4],4);
let foot=grp(p,0,0,0,'Foot');foot.rotation.y=.42;


foot.scale.set(1.06,1.16,1.13);

shell(foot,N,[0,22,45,0,9],[3,24,47,0,9]);
shell(foot,B,[2,24,47,0,9],[6,24,47,0,9],[13,21,32,0,3],[16,18,21]);
shell(foot,W,[6,15,25,0,18],[9,17,22,0,17],[15,16,12,0,11]);
box(foot,G,0,11,25,2.5,1,8,.0).rotation.x=.42;
shell(foot,W,[10,26,23],[17,23,24],[22,18,20,0,0]);box(foot,D,0,17,12,7,2,2);
// Wing pivots
rod(p,N,[17,196,-28],[42,221,-31],11);
plate(p,B,-31,17,[22,202,26,232,40,247,57,229,49,201,33,190]);
pin(p,41,220,-21,7);
rod(p,D,[41,220,-55],[41,220,-22],8);rod(p,G,[41,220,-56],[41,220,-55],5);
for(let i=0;i<5;i++){
let g=grp(p,41,220,-30-i*5,'Wing '+(i+1));
g.scale.setScalar([1.01,1,.72,.69,.68][i]);
if(i%2===0){
  // Nosel di belakang bilah atas, tengah dan bawah.
  rod(g,K,[65,2,0],[65,2,-10],8,6);
  rod(g,G,[65,2,-10],[65,2,-12],6.5,6);
  rod(g,E,[65,2,-12],[65,2,-13],4.7);
}
if(!i){
// Sisi belakang sayap terlihat dari kamera pemain.
plate(g,B,-4,1,[5,8,32,24,142,1,52,-9,15,-7]);
plate(g,L,-5,1,[14,5,60,13,145,1,66,6],.2);
plate(g,E,-5,.8,[63,-5,84,-1,166,-1,90,-4],.13);
plate(g,N,0,7,[-18,1,-14,21,28,36,32,30,197,-1,145,-13,6,-19],.85);
plate(g,K,4,2,[-13,21,28,35,32,29,195,-1,123,4,46,11,18,9]);
plate(g,B,5,2,[-14,20,15,19,45,6,111,1,177,-4,113,-10,17,-17,-16,0]);
plate(g,C,6.3,1,[18,-15,59,-11,70,2,45,5,26,9],.22);
plate(g,W,6,2,[76,-9,95,-18,165,-9,188,-3,127,-9,100,-12],.23);


for(let j=0;j<3;j++)box(g,N,61+j*3,-5,7,1,14,.5,-.59);
}else{
plate(g,i%2?B:K,-2.6,.9,[2,-4,48,12,179,0,74,-5],.25);
plate(g,E,-3.2,.4,[65,3,85,5,161,0,88,2],.1);
plate(g,N,0,4,[-10,-8,-4,12,54,17,195,0,149,-8,51,-14]);
plate(g,i%2?B:K,2,2,[4,-6,52,10,191,0,82,-8]);
plate(g,i%2?N:B,3.1,1,[58,9,110,6,182,0,73,0]);
box(g,G,42,3,3.2,13,5,1);for(let j=0;j<4;j++)box(g,K,37+3*j,3,4,1,4,1);
}
}
}
const shield=grp(leftHand,13,-22,1,'Shield');shield.rotation.y=1.35;
shield.scale.setScalar(.60);
plate(shield,D,0,11,[-23,38,-14,53,14,53,23,38,17,-10,0,-86,-17,-10],1);
for(let s of [-1,1]){
let p=grp(shield);p.scale.x=s;
plate(p,W,6,6,[0,56,18,49,25,36,19,-14,4,-75,0,-88,0,-69,12,-11,17,33,0,40]);
plate(p,R,10,3,[16,35,21,32,16,-12,2,-70,3,-49,12,-8]);
plate(p,L,10,2,[1,40,17,35,12,24,0,30]);box(p,K,8,35,11.5,9,3,1,-.36);
plate(p,W,8,2,[0,28,12,21,11,14,0,21]);
plate(p,N,10,2,[0,53,13,48,16,41,0,46]);
}
plate(shield,G,6,3,[-10,12,0,18,10,12,0,-48]);plate(shield,D,8,1,[-8,11,0,15,8,11,0,-42]);
pin(shield,-16,42,10,4);
const pedang=grp(rightHand,0,-43,0,'Pedang');
rod(pedang,K,[0,13,0],[0,-14,0],3.6);
rod(pedang,L,[0,-10,0],[0,-17,0],6,4);
rod(pedang,G,[0,-6,0],[0,-9,0],5);
rod(pedang,B,[-11,-9,0],[11,-9,0],2.7);
const gun=grp(rightHand,0,-42,13,'Beam rifle');
box(gun,D,0,0,-8,6,8,17);

rod(gun,K,[0,-109,0],[0,17,0],2.3,4);
rod(gun,G,[0,-86,0],[0,-79,0],3);
box(gun,D,0,-23,0,13,91,13);box(gun,K,0,-22,-10,9,50,8);
plate(gun,B,6,6,[-8,21,1,23,9,9,7,-53,0,-77,-7,-70]);
plate(gun,W,10,3,[-5,13,1,16,5,5,3,-57,-3,-68]);
box(gun,G,0,-39,12,2,33,1);pin(gun,0,-16,12,5);rod(gun,E,[0,-16,13.5],[0,-16,14],2);
for(let i of [-1,1]){
box(gun,W,i*7,-28,6,2,68,4);
box(gun,B,i*7,-33,2,2,80,5);
box(gun,G,i*6,-45,-6,2,23,5);
}
box(gun,K,11,-12,0,17,5,5);box(gun,D,15,-18,0,5,17,5,.3);
// Twin overhead cannons pivot about the backpack
for(const s of [-1,1]){
const mount=grp(root,24*s,215,-31,'Plasma cannon');
const barrel=grp(mount,0,0,0,'Laras plasma');
shell(barrel,L,[-157,10,11],[-145,11,13],[-109,13,15],[-47,13,16],[-25,16,18],[0,15,16]);
box(barrel,W,0,-157,0,11,1,12);box(barrel,K,0,-158,0,7,2,8);
box(barrel,D,0,-80,7.8,12,72,3);
for(let i of [-1,1]){
box(barrel,R,0,-80,-9,13,72,2);
box(barrel,K,0,-80,-10,11,68,2);
box(barrel,W,6*i,-135,0,1,40,11);
for(let j=0;j<4;j++)box(barrel,D,6.6*i,-150+3*j,0,1,1.3,7);
}

}
perinci({ root, head, shield, gun, box, plate, rod, facet, W, L, B, C, R, E });
return root;
}

let cetakan;
const LIPAT = [-75, -76, -83, -88, -91], BENTANG = [46, 17, -3, -30, -60];
function sambung(root) {
  const sisi = ['Right', 'Left'].map((nama, i) => {
    const g = root.getObjectByName(nama), cari = n => g.getObjectByName(n);
    const bilah = LIPAT.map((_, j) => cari('Wing ' + (j + 1)));
    return { s: i ? 1 : -1, arm: cari('Arm'), fore: cari('Fore'), leg: cari('Leg'), knee: cari('Knee'), p: cari('Foot'),
      rail: cari('Railgun'), tip: cari('Barrel'), rear: cari('Rear'), wing: bilah[0], bilah };
  });
  const meriam = root.children.filter(g => g.name === 'Plasma cannon').map(mount => ({
    mount, barrel: mount.getObjectByName('Laras plasma'), s: Math.sign(mount.position.x)
  }));
  return { root, sisi, meriam, head: root.getObjectByName('Robot Nika • Helmet'), gun: root.getObjectByName('Beam rifle'), shield: root.getObjectByName('Shield') };
}

// Gabungkan pelat yang bergerak bersama. Pertahankan skala negatif di simpul
// kiri/kanan agar Three.js mengatur arah muka dan bayangan dengan benar.
const BAGIAN = { Pedang: 'lengan', Arm: 'lengan', Leg: 'kaki', Foot: 'kaki', Railgun: 'rel', Shield: 'tameng', 'Beam rifle': 'senapan', 'Plasma cannon': 'plasma' };
const SKALA = .07;
export class Nika extends Modular {
  constructor(bots, scene) {
    super(scene, { type: 'nika', P: PALET, mat: MAT, skala: SKALA, sets: SET_NIKA, kitOf: {} });
    this.rig.rotation.y = 0;
    // Pemain lain memakai geometri yang sama dengan sendi dan warna sendiri.
    this.model = sambung(cetakan ? cetakan.clone() : rangka());
    const { root, sisi, gun, meriam } = this.model;
    this.rig.add(root);
    if (!cetakan) {
      this.rakit(root, 'badan');
      cetakan = root.clone();
    } else {
      root.traverse(o => {
        if (!o.isMesh) return;
        o.material = this.mat; o.part = o.name; o.pop = 1;
        o.tri = o.geometry.attributes.position.count / 3;
        this.meshes.push(o);
      });
    }
    const ujung = (g, y) => { const p = new T.Object3D(); p.position.y = y; g.add(p); return p; };
    this.pedang = root.getObjectByName('Pedang');
    this.pedang.visible = false;
    this.sinar = new T.Group();
    this.sinar.position.y = -16;
    this.pedang.add(this.sinar);
    // Inti putih, selubung ungu, lalu pendar yang lebih lebar.
    for (const [r, c, a] of [[1.8, [3.5, 1.7, 5], 1], [3.6, [.8, .012, 3.4], .9],
                              [6, [.52, .008, 1.6], .48], [10, [.48, .004, 1.7], .17]]) {
      const bahan = new T.MeshBasicMaterial({ color: new T.Color(...c), opacity: a, depthWrite: false,
        transparent: true, blending: T.AdditiveBlending });
      const bilah = new T.Mesh(new T.CapsuleGeometry(r, 130, 4, 10), bahan);
      bilah.position.y = -65;
      bilah.renderOrder = 19;
      this.sinar.add(bilah);
    }
    this.nosel = sisi.flatMap(l => [0, 2, 4].map(i => {
      const titik = ujung(l.bilah[i], 2);
      titik.position.set(65, 2, -13);
      return titik;
    }));
    this.mz = ujung(gun, -109);
    this.rel = sisi.map(l => ujung(l.tip, -51));
    this.plasma = meriam.map(l => ujung(l.barrel, -159));
    this.legs = sisi;
    this.buka = this.daya = this.bidik = 0;
    this.repaint();
  }
  rakit(g, part) {
    const bilah = g.name.startsWith('Wing ');
    const jenis = g === this.model.head ? 'kepala' : bilah ? 'sayap' : BAGIAN[g.name] || part;
    const isi = g.children.filter(c => c.geo);
    for (const c of g.children) if (!c.geo) this.rakit(c, jenis);
    if (!isi.length) return;
    this.mesh(g, jenis, b => {
      for (const c of isi) {
        c.updateMatrix();
        b.add(c.geo, WARNA.indexOf(c.warna), c.matrix);
        g.remove(c);
      }
    }, [0, 0, 0]).name = jenis;
  }
  repaint() {
    const u = this.mat.u, k = u.uK.value;
    this.pal.forEach((c, i) => k[i].set(c));
    k[8].copy(k[0]).multiplyScalar(.68);
    k[9].copy(k[1]).multiplyScalar(1.6);
    k[14].copy(k[2]).multiplyScalar(.7);
    u.uE.value[3].copy(k[3]); u.uPal.value[5].copy(k[3]);
  }
  build() { this.repaint(); }
  sembur(fx, dt, v, jauh = false) {
    // Partikel tetap keluar saat melayang. Gerak maju menyisakan jejak di belakang.
    this.jedaJet = (this.jedaJet || 0) - dt;
    if (this.jedaJet > 0) return;
    this.jedaJet = Math.max(0, this.jedaJet + (jauh ? .075 : .025));
    const laju = v.length(), kuat = clamp(this.jet, .32, 1.6), o = new T.Vector3();
    const d = new T.Vector3(0, -1, -.3).applyQuaternion(this.root.quaternion);
    if (laju > 1) d.lerp(v.clone().multiplyScalar(-1 / laju), sstep(0, 64, laju)).normalize();
    const panjang = 18 + kuat * 26;
    for (const titik of this.nosel) {
      titik.getWorldPosition(o);
      fx.add(KILAT, o.x, o.y, o.z, v.x, v.y, v.z, .072, 1.05 + kuat * .34, .3, .08, .55, 1.65, .63);
      if (jauh) continue;
      // Ekor pendek mengikuti mesin agar nyala tidak putus saat melesat.
      const ekor = 2 + kuat * 4;
      const ruas = fx.k < .5 ? 2 : 4;
      for (let i = 1; i <= ruas; i++) {
        const u = i / (ruas + 1), l = u * ekor;
        fx.add(KILAT, o.x + d.x*l, o.y + d.y*l, o.z + d.z*l, v.x, v.y, v.z,
          .053, 1.12 - .53*u, .22, .08, .54 - .41*u, 1.6, .58 * (1 - u));
      }
      fx.add(KILAT, o.x, o.y, o.z, d.x * panjang, d.y * panjang, d.z * panjang,
        .105 + kuat * .015, 1.03 + kuat * .25, .08, .09, .26, 1.35, .39);
      fx.add(SPARK, o.x, o.y, o.z, d.x * panjang + rnd(-4, 4), d.y * panjang + rnd(-4, 4),
        d.z * panjang + rnd(-4, 4), rnd(.11, .23), .14, .025, .16, .61, 1.55);
    }
  }
  update(dt, s) {
    this.t += dt;
    const a = this.act;
    if (a) a.t += dt;
    const k = a ? Math.min(1, a.t / a.dur) : 0;
    const aksi = a?.name, salvo = aksi === 'salvo', tebas = aksi === 'tebas', tembak = aksi === 'tembak';
    const ayunPedang = tebas ? sstep(.30, .75, k) : 0;
    const tegang = tebas ? sstep(0, .32, k) * (1 - sstep(.76, 1, k)) : 0;
    const putar = (a?.side || 1) * tegang * (1 - 2 * ayunPedang);
    const W = this.w, laju = s.v || 0, cepat = sstep(8, 52, laju);
    W.fly = damp(W.fly, s.mode === 'fly' || s.mode === 'swim' ? 1 : 0, 6, dt);
    W.air = damp(W.air, s.mode === 'air' ? 1 : 0, 9, dt);
    W.mv = damp(W.mv, s.mode === 'ground' ? sstep(.1, 6, laju) : 0, 10, dt);
    this.jet = damp(this.jet, s.jet || 0, 8, dt);
    this.exT = damp(this.exT, this.explode, 6, dt);
    const x = this.exT, udara = W.fly + .6 * W.air;
    const tetap = this.cfg.set === 'daya' || this.view === 'plasma' || this.view === 'rel';
    this.daya = damp(this.daya, (tetap && !tebas) || (salvo && k < .97) ? 1 : 0, 9, dt);
    this.buka = damp(this.buka, tetap || this.cfg.set === 'sayap' || salvo || this.view === 'sayap' ? 1 : udara, 6, dt);
    this.bidik = damp(this.bidik, tembak && k < .84 ? 1 : 0, 28, dt);
    const { root, head, sisi, gun, shield, meriam } = this.model;
    this.pedang.visible = tebas && !this.view;
    gun.visible = !this.pedang.visible;
    this.sinar.scale.y = tebas ? sstep(.18, .42, k) * (1 - sstep(.81, 1, k)) : 0;
    const v = this.daya, b = Math.max(v, this.bidik), f = W.fly * cepat * (1 - b);
    root.position.y = -17.5 * v;
    shield.position.y = -22 + 11 * v;
    shield.rotation.set(.15 * v, 1.35, .04 * v);
    const u = this.mat.u;
    this.pulse = Math.max(0, this.pulse - dt * 2);
    u.uPulse.value = Math.sin(Math.PI * this.pulse) + v;
    u.uGlow.value = 1 + this.jet + this.buka * .4;
    this.ph += dt * Math.min(3, laju / (10 + 9 * cepat));
    const rebah = .95 * f * (1 - tegang), gerak = W.mv * (1 - v), napas = this.still ? 0 : Math.sin(this.t * 2.5);
    root.rotation.set(rebah, -.34 * putar, -.14 * W.fly * clamp(s.turn || 0, -2, 2), 'YXZ');
    root.position.y += 132 * (1 - Math.cos(rebah)) - gerak * (6 + cepat * 9 + 3 * Math.cos(this.ph * 4 * Math.PI)) + udara * napas * 2;
    root.position.z = -132 * Math.sin(rebah);
    head.position.y = 227.5 + 19 * x + .36 * napas;
    head.rotation.set(clamp(s.look?.pitch || 0, -.36, .38) - .7 * rebah, clamp(s.look?.yaw || 0, -.76, .76), 0, 'YXZ');
    const elevasi = Math.asin(clamp(s.aim?.y || 0, -.75, .75));
    const r = v;
    for (const l of sisi) {
      const { arm, fore, leg, knee, p, rail, tip, rear } = l;
      const kanan = l.s < 0, [langkah, angkat] = this.foot(l, this.ph + (kanan ? .5 : 0), .57, 42 + 17 * cepat, 23 + 14 * cepat, s);
      // Dua ruas sepanjang 56 dan 60. Lutut menekuk ke depan, telapak bertumpu datar.
      const z = langkah * gerak, h = 116 + root.position.y + 17.5 * v - 132 * (1 - Math.cos(rebah)) - angkat * gerak;
      const lutut = Math.acos(clamp((h*h + z*z - 56*56 - 60*60) / (2*56*60), -1, 1));
      const paha = -Math.atan2(z, h) - Math.atan2(60*Math.sin(lutut), 56+60*Math.cos(lutut));
      leg.rotation.set(lerp(paha + udara * (kanan ? -.39 : .24), kanan ? -.63 : .12, v), 0, .098 + (kanan ? .32 : .47) * v, 'ZXY');
      knee.rotation.x = lerp(lutut + udara * (kanan ? .93 : .45), kanan ? .76 : .13, v);
      leg.position.x = 15 + 22 * x;
      p.position.set(0, -60, 0).applyQuaternion(knee.quaternion).add(knee.position).applyQuaternion(leg.quaternion).add(leg.position);
      p.position.y = lerp(angkat * gerak + 17.5 * v - (root.position.y + 17.5 * v), p.position.y - 17, udara);
      p.rotation.set(.57 * udara, .42 + .15 * v, 0);
      for (let i = 0; i < l.bilah.length; i++) {
        const sudut = lerp(LIPAT[i], BENTANG[i], this.buka) + 4 * v;
        l.bilah[i].rotation.set(.14 * (1 - this.buka) + .39 * v, 0, T.MathUtils.degToRad(sudut));
      }
      arm.position.x = 42 + 29 * x;
      const ayun = z * .008 + .23 * f + .02 * napas;
      if (kanan && tebas) {
        arm.rotation.set(lerp(ayun - .31, -1.25, tegang) - .39 * putar, .71 * putar, .19 * (1 - tegang), 'YXZ');
        fore.rotation.set(-.32, -.34 * tegang, 0, 'YXZ');
        this.pedang.rotation.set(-.26 * putar, .38 * putar, 0, 'YXZ');
      } else if (kanan) {
        arm.rotation.set(lerp(ayun - .31, -1.35 - elevasi, b), 0, .19 * (1-b), 'ZXY');
        fore.rotation.set(lerp(-.32, -.22, b), 0, -.09 * (1-b), 'ZXY');
        gun.rotation.set(-.16 * (1-b), 0, .32 * (1-b));
      } else {
        arm.rotation.set(.25*v + ayun*(1-v) + .34*tegang, 0, .14 + .48*v, 'ZXY');
        fore.rotation.set(-.10 - 1.56*v - .27*tegang, 0, -.1 - 1.23*v, 'ZXY');
      }
      rail.rotation.set((-Math.PI/2 - elevasi) * r, 0, .21 * (1-r), 'ZXY');
      rail.position.x = 32 + 9 * r + 12 * x;
      tip.scale.y = .06 + .94*r; rear.scale.y = .1 + .9*r;
    }
    for (const { mount, barrel, s: tanda } of meriam) {
      mount.rotation.x = (-Math.PI/2 - elevasi - .055) * v;
      mount.position.set(tanda * (24 + 11*v), 215 + 24*v, -31);
      mount.visible = v > .01;
      barrel.scale.y = .32 + .85*v;
    }
    this.lihat(s);
    if (a && a.hit && !a.done && k >= a.at) { a.done = true; a.hit(); }
    if (k >= 1) this.act = null;
  }
}
