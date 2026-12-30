// Badan manusia dipahat di pekerja latar supaya permainan tidak tersendat; tanpa Worker, atau kalau pekerjanya macet, dikerjakan di thread utama.
import * as THREE from 'three';
import { jala } from './tubuh.js';
/** antrean pahatan. Pekerja hanya diberi satu tugas sekali jalan, supaya permintaan pemain (utama) bisa mendahului warga dan penonton. W: null belum dibuat, 0 tidak bisa dipakai */
const antre = []; let W = null, nomor = 0, kini = null, jam = 0, macet = 0, hidup = false, ragu = false;
/** batas menunggu (milidetik): pemain sebelum dan sesudah pekerjanya pernah menjawab, sesudah sekali macet, lalu satu tugas biasa */
const SABAR = { baru: 2500, lama: 5000, ragu: 250, tugas: 10000 };
const tanda = () => document.body.classList.toggle('memahat', [kini, ...antre].some((q) => q?.utama && !q.usai));
const selesai = (q, L) => { if (q.usai) return; q.usai = true; clearTimeout(q.jam); try { q.cb(L); } finally { tanda(); } };
/** dikerjakan di thread utama: tersendat sebentar, tetapi pasti jadi. Bentuk yang gagal dipahat menghasilkan null */
const sendiri = (q) => { const i = antre.indexOf(q); if (i >= 0) antre.splice(i, 1); if (q.usai) return; let L = null; try { L = jala(q.c, q.D); } catch (e) { console.error('pahat', e); } if (L || q.utama) selesai(q, L); else q.usai = true; };
const buang = (mati) => { clearTimeout(jam); try { W?.terminate(); } catch { /* sudah mati */ } W = mati ? 0 : null; hidup = false; if (kini && !kini.usai) antre.unshift(kini); kini = null; maju(); };
function maju() {
  if (kini || !antre.length) return; if (W === 0) { const q = antre[0]; setTimeout(() => { sendiri(q); maju(); }); return; }
  if (!W) try { W = new Worker(new URL('./pahat-kerja.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data: [id, L] }) => { if (kini?.id !== id) return; clearTimeout(jam); hidup = true; ragu = false; macet = 0; const q = kini; kini = null; selesai(q, L); maju(); }; W.onerror = (e) => { e.preventDefault?.(); buang(true); }; } catch { W = 0; return maju(); }
  kini = antre.shift(); W.postMessage([kini.id, kini.c, kini.D]); jam = setTimeout(() => buang(++macet > 1), SABAR.tugas); // berkasnya tidak kunjung terunduh, atau dimatikan perangkat: buat lagi sekali, lalu menyerah
}
/** pahat(c, D, cb, utama): cb menerima larik jala begitu selesai. utama: milik pemain, didahulukan dan tidak menunggu pekerja yang macet (cb bisa menerima null kalau bentuknya gagal) */
export function pahat(c, D, cb, utama) {
  const q = { id: ++nomor, c, D, cb, utama }; if (utama) { antre.unshift(q); q.jam = setTimeout(() => { if (q.usai) return; ragu = !hidup; sendiri(q); }, hidup ? SABAR.lama : ragu ? SABAR.ragu : SABAR.baru); } else antre.push(q); tanda(); maju();
}
/** larik jala -> geometri */
export function pasang(G, L) { const A = (k, a, n, t) => G.setAttribute(k, new THREE.BufferAttribute(a, n, t)); A('position', L.p, 3); A('normal', L.n, 3); A('aJ', L.j, 4); A('aW', L.w, 4, true); A('aM', L.m, 4); G.setIndex(new THREE.BufferAttribute(L.i, 1)); return G; }
/** pasangan bayangan sebuah jala: titik yang sama dengan segitiga jauh lebih sedikit. Lapisan 3 hanya dilihat kamera bayangan (mata di bayang.js), jadi tidak pernah tampak langsung */
export function pembayang(m) { const s = new THREE.Mesh(m.geometry, m.material); s.customDepthMaterial = m.customDepthMaterial; s.frustumCulled = false; s.castShadow = true; m.castShadow = false; s.layers.set(3); m.add(s); return s; }
export function jalaBayang(g, b) { const q = new g.constructor(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(b, 1)); return q; }
