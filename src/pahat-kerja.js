// Pekerja latar: memahat badan manusia lalu mengirim lariknya tanpa disalin.
import { jala } from './tubuh.js';
onmessage = ({ data: [id, c, D] }) => { const L = jala(c, D); postMessage([id, L], Object.values(L).map((a) => a.buffer)); };
