import { charger, incarner, cheveuxEn, barbeEn } from './chair.mjs';
import { J, OS, RANG } from './squelette.mjs';
const c = charger(process.argv[2]), t0 = Date.now();
const essai = (nom, m) => {
  const r = incarner(m), b = {}; for (const i of c.corps) { const [o, w] = c.poids[i][0]; if (w < 0.6) continue; const n = OS[o][0], v = (b[n] ??= [9, 9, 9, -9, -9, -9]); for (let k = 0; k < 3; k++) { v[k] = Math.min(v[k], r.P[3 * i + k]); v[k + 3] = Math.max(v[k + 3], r.P[3 * i + k]); } }
  console.log(nom, 'taille', r.taille.toFixed(2), 'epaule', r.epaule.toFixed(3), 'yeux', r.yeux.map((y) => [...y.c, y.r].map((x) => x.toFixed(3)).join(' ')).join(' | '));
  for (const n of ['tete', 'cou', 'torse', 'brasG', 'avantBrasG', 'radiusG', 'mainG', 'majeur1G', 'majeur3G', 'pouce3G', 'bassin', 'cuisseG', 'tibiaG', 'piedG', 'orteilsG', 'mainD']) console.log('  ' + n.padEnd(11), (b[n] || []).map((x) => x.toFixed(3)).join(' '));
};
essai('héros', { age: 0.82, muscle: 0.1, poids: -0.15, origines: { caucasian: 0.85, african: 0.15 } });
essai('enfant', { age: 0, origines: { caucasian: 1 } }); essai('gros vieux', { age: 1.6, poids: 0.9, origines: { caucasian: 1 } });
let nb = 0, nc = 0; for (const i of c.corps) { const q = [0, 1, 2].map((k) => c.canon[3 * i + k]); if (q[1] > 1.45 && Math.abs(q[0]) < 0.12) { nb += barbeEn(...q) > 0.3; nc += cheveuxEn(...q) > 0.3; } }
console.log('barbe', nb, 'cheveux', nc, Date.now() - t0, 'ms');
