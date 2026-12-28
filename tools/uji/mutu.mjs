// Pemilihan tingkat kualitas otomatis, tanpa browser. Pakai: node tools/uji/mutu.mjs
import assert from 'node:assert/strict'; import { tingkatUntuk, TINGKAT, QN, RINGAN } from '../../src/mutu.js';
assert.equal(QN, 'sedang'); assert.equal(RINGAN, false); assert.deepEqual(TINGKAT, ['ringan', 'rendah', 'sedang', 'tinggi']);
// GPU tidak terukur, memori kecil, atau dua inti: selalu paling ringan
for (const a of [[0, false, 8, 8], [2000, false, 2, 8], [2000, true, 3, 8], [2000, false, 8, 2]]) assert.equal(tingkatUntuk(...a), 'ringan', a.join());
// makin cepat tidak pernah turun tingkat, dan HP tidak pernah mendapat tingkat komputer
for (const hp of [true, false]) { let l = -1; for (let v = 1; v < 9000; v *= 1.2) { const i = TINGKAT.indexOf(tingkatUntuk(v, hp, 8, 8)); assert.ok(i >= l); l = i; } assert.equal(TINGKAT[l], hp ? 'rendah' : 'sedang'); }
console.log('LULUS tingkat kualitas otomatis');
