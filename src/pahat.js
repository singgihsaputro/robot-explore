// Badan manusia dipahat di pekerja latar supaya permainan tidak tersendat; tanpa Worker, dikerjakan di thread utama.
import * as THREE from 'three';
import { jala } from './tubuh.js';
const antre = new Map(); let W = null, nomor = 0;
const sendiri = () => { W = 0; for (const [id, [c, D, cb]] of antre) { antre.delete(id); setTimeout(() => cb(jala(c, D))); } };
/** pahat(c, D, cb): cb menerima larik jala begitu selesai */
export function pahat(c, D, cb) {
  antre.set(++nomor, [c, D, cb]);
  if (W === null) try { W = new Worker(new URL('./pahat-kerja.js', import.meta.url), { type: 'module' }); W.onmessage = ({ data: [id, L] }) => { const a = antre.get(id); antre.delete(id); a?.[2](L); }; W.onerror = (e) => { e.preventDefault?.(); sendiri(); }; } catch { W = 0; }
  if (W) W.postMessage([nomor, c, D]); else sendiri();
}
/** larik jala -> geometri */
export function pasang(G, L) { const A = (k, a, n, t) => G.setAttribute(k, new THREE.BufferAttribute(a, n, t)); A('position', L.p, 3); A('normal', L.n, 3); A('aJ', L.j, 4); A('aW', L.w, 4, true); A('aM', L.m, 4); G.setIndex(new THREE.BufferAttribute(L.i, 1)); return G; }
/** pasangan bayangan sebuah jala: titik yang sama dengan segitiga jauh lebih sedikit. Lapisan 3 hanya dilihat kamera bayangan (mata di bayang.js), jadi tidak pernah tampak langsung */
export function pembayang(m) { const s = new THREE.Mesh(m.geometry, m.material); s.customDepthMaterial = m.customDepthMaterial; s.frustumCulled = false; s.castShadow = true; m.castShadow = false; s.layers.set(3); m.add(s); return s; }
export function jalaBayang(g, b) { const q = new g.constructor(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(b, 1)); return q; }
