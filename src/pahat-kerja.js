// Pekerja latar: memahat badan manusia lalu mengirim lariknya tanpa disalin.
import { orang } from './tubuh.js';
onmessage = ({ data: [id, c, D] }) => { const L = orang(c, D).larik(); postMessage([id, L], Object.values(L).map((a) => a.buffer)); };
