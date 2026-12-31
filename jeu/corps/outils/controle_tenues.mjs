// Contrôle des tenues hors du moteur, bras au repos : node jeu/corps/outils/controle_tenues.mjs <dossier data de MakeHuman> [<nom> ...]
// Pour chaque personne : carrure (largeur et profondeur du buste, tour de bras), faces tournées dehors, et ce qui dépasse d'une étoffe qui devrait le couvrir.
import { charger, incarner, normales } from './chair.mjs';
import { PARTS, part } from './habits.mjs';
import { mesurerTete } from './tete.mjs';
import { habiller, ouverture } from './tenues.mjs';
import { GENS } from './gens.mjs';

const c = charger(process.argv[2]), noms = process.argv.slice(3), NOMS = ['robe', 'ceinture', 'manteau', 'dessous', 'coiffe', 'cuir'];
/** Points de `dedans` passés devant l'étoffe X : [nombre, vus, pire en mm, où]. */
function depasse(points, X, N) {
  let n = 0, pire = 0, ou = ''; for (const q of points) {
    let d = 1e9, k = 0; for (let j = 0; j < X.n; j++) { const e = (X.p[3 * j] - q[0]) ** 2 + (X.p[3 * j + 1] - q[1]) ** 2 + (X.p[3 * j + 2] - q[2]) ** 2; if (e < d) { d = e; k = j; } }
    const s = [0, 1, 2].reduce((a, i) => a + (q[i] - X.p[3 * k + i]) * N[3 * k + i], 0); if (d < 0.0025 && s > 0.002) { n++; if (s > pire) { pire = s; ou = q.map((v) => v.toFixed(2)).join(' '); } }
  }
  return `${n}/${points.length}${n ? ` (${(1000 * pire).toFixed(0)} mm en ${ou})` : ''}`;
}
for (const nom of noms.length ? noms : Object.keys(GENS)) {
  const G = GENS[nom], H = incarner(G.m), m = mesurerTete(c, H), P = H.P; let lx = 0, av = 0, ar = 0, tb = 0, nb = 0;
  for (const i of c.corps) { const w = c.poids[i], y = P[3 * i + 1]; if (part(w, PARTS.bras) < 0.1 && y > 1.0 && y < 1.2) { lx = Math.max(lx, P[3 * i]); av = Math.max(av, P[3 * i + 2]); ar = Math.min(ar, P[3 * i + 2]); } if (part(w, PARTS.bras) > 0.6 && P[3 * i] > 0 && Math.abs(y - 1.22) < 0.015) { tb += Math.hypot(P[3 * i] - H.epaule, P[3 * i + 2] + 0.005); nb++; } }
  console.log(`${nom} : taille large ${(200 * lx).toFixed(0)} cm, profonde ${(100 * (av - ar)).toFixed(0)}, tour de bras ${((200 * Math.PI * tb) / nb).toFixed(0)}, épaules ${(200 * H.epaule).toFixed(0)}`);
  G.tenues.forEach((t, k) => {
    const { pieces } = habiller(c, H, m, { coiffe: G.coiffe, ourlet: G.ourlet, poignet: G.poignet, fente: G.femme ? 1.42 : 1.37, tours: 5, graine: 1 + k * 5 + nom.length, ...t }), l = [], robe = pieces[0], points = (X, f) => X.w.map((w, i) => [X.p[3 * i], X.p[3 * i + 1], X.p[3 * i + 2], X.ao[i]]).filter((q) => q[3] > 0.65 && f(q));
    pieces.forEach((X) => {
      const N = normales(Float64Array.from(X.p), X.t), nz = NOMS[X.zone]; if (X.zone === 0 || X.zone === 2 || (X.zone === 4 && G.femme) || (X.zone === 5 && t.tablier && X.n > 200)) { let bon = 0, tous = 0; for (let i = 0; i < X.n; i++) { if (X.ao[i] < 0.99 || (X.zone === 0 && X.p[3 * i + 1] > 0.95)) continue; tous++; if (N[3 * i] * X.p[3 * i] + N[3 * i + 2] * X.p[3 * i + 2] > 0) bon++; } l.push(`${nz} dehors ${Math.round((100 * bon) / tous)} %`); }
      if (X.zone === 4 && G.coiffe !== 'turban') { /* sous un turban, la peau est retirée : rien à voir */ const q = []; for (const i of c.corps) { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; if (part(c.poids[i], PARTS.tete) < 0.3 || y < 1.44) continue; if (G.femme ? Math.abs(Math.atan2(x, z - 0.02)) > ouverture(m, y) + 0.06 && y > m.ye - 0.12 : y > m.ye + 0.075) q.push([x, y, z]); } l.push('crâne devant la coiffe ' + depasse(q, X, N)); if (G.femme) l.push('robe devant le voile ' + depasse(points(robe, (v) => v[1] > 1.24 && v[1] < 1.4), X, N)); }
      if (X.zone === 5 && t.tablier && X.n > 200) l.push('robe devant le tablier ' + depasse(points(robe, (v) => v[2] > 0.05 && Math.abs(v[0]) < 0.08 && v[1] < 1.25 && v[1] > 0.6), X, N));
    });
    console.log(`  ${t.nom} : ${l.join(', ')}`);
  });
}
