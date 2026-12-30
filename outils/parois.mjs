// Récipients scannés : la paroi du dedans, une fois simplifiée, peut traverser celle du dehors (taches brunes sur le col).
//   node outils/parois.mjs            mesure seulement
//   node outils/parois.mjs corriger   rentre la paroi du dedans vers l'axe, le bord restant à sa place, puis remesure
// À lancer une seule fois après outils/fabriquer_objets.mjs. Les fichiers gardent la même taille : seules des positions changent.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const D = path.join(path.dirname(fileURLToPath(import.meta.url)), '../ressources/objets'), CORRIGER = process.argv[2] === 'corriger';
const CREUX = { cuivre: null, poterie: null, table: ['corbeille', 'panier', 'ecuelle_a', 'ecuelle_b'], bois: ['seau', 'baquet'] }; // null : tous
/** Col étroit : on n'en voit jamais le fond. Ce qui dépasse encore y est retiré des versions allégées. */
const ETROITS = new Set(['vase_haut', 'aiguiere', 'vase_grave', 'cruche_haute', 'jarre', 'bouteille', 'vase_bleu']);

/** Place des tableaux de chaque objet dans le fichier. */
function ouvrir(b) {
  const l = b.readUInt32LE(0), t = JSON.parse(b.toString('utf8', 4, 4 + l)), pad = (n) => (n + 3) & ~3, o = {}; let p = 4 + l + pad(t.image);
  for (const [nom, m] of Object.entries(t.objets)) { const n = m.sommets, i = m.niveaux.reduce((a, c) => a + c, 0), pos = p; p += pad(n * 6) + pad(n * 4) + pad(n * 4) + pad(n * 4); o[nom] = { ...m, pos, idx: p }; p += pad(i * 2); }
  if (p !== b.length) throw new Error(`taille inattendue : ${p} au lieu de ${b.length}`); return o;
}
const lirePoints = (b, m) => { const P = new Float64Array(m.sommets * 3); for (let i = 0; i < P.length; i++) { const k = i % 3; P[i] = m.min[k] + ((b.readInt16LE(m.pos + i * 2) + 32768) / 65535) * (m.max[k] - m.min[k]); } return P; };
const lireNiveau = (b, m, n) => { let d = 0; for (let i = 0; i < n; i++) d += m.niveaux[i]; return Array.from({ length: m.niveaux[n] }, (_, i) => b.readUInt16LE(m.idx + (d + i) * 2)); };

/** Triangles d'un niveau, avec leur normale. */
function faces(P, I) {
  const F = []; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l > 1e-12) F.push({ a, b, c, n: n.map((x) => x / l), s: [I[i], I[i + 1], I[i + 2]] }); }
  return F;
}
/** Distance d'un point à un triangle le long d'un rayon horizontal, ou -1. */
function touche(P, f, o, dx, dz) {
  const y0 = P[f.a + 1], y1 = P[f.b + 1], y2 = P[f.c + 1]; if ((y0 < o[1] && y1 < o[1] && y2 < o[1]) || (y0 > o[1] && y1 > o[1] && y2 > o[1])) return -1;
  const k = f.n[0] * dx + f.n[2] * dz; if (Math.abs(k) < 1e-6) return -1; const t = ((P[f.a] - o[0]) * f.n[0] + (y0 - o[1]) * f.n[1] + (P[f.a + 2] - o[2]) * f.n[2]) / k; if (t < 1e-6) return -1;
  const q = [o[0] + dx * t, o[1], o[2] + dz * t], c = [f.a, f.b, f.c]; for (let i = 0; i < 3; i++) { const a = c[i], b = c[(i + 1) % 3], e = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], w = [q[0] - P[a], q[1] - P[a + 1], q[2] - P[a + 2]]; if ((e[1] * w[2] - e[2] * w[1]) * f.n[0] + (e[2] * w[0] - e[0] * w[2]) * f.n[1] + (e[0] * w[1] - e[1] * w[0]) * f.n[2] < -1e-10) return -1; }
  return t;
}
const centre = (P, f, u = 1 / 3, v = 1 / 3) => [0, 1, 2].map((k) => P[f.a + k] * (1 - u - v) + P[f.b + k] * u + P[f.c + k] * v);
/** Les faces du dedans : tournées vers l'axe, sans rien entre elles et lui (l'envers d'une anse, lui, regarde la panse). */
function dedans(P, F) {
  return F.filter((f) => { const c = centre(P, f), r = Math.hypot(c[0], c[2]); if (r < 1e-3 || (f.n[0] * c[0] + f.n[2] * c[2]) / r > -0.02) return false; const dx = -c[0] / r, dz = -c[2] / r; return !F.some((g) => { if (g === f || g.n[0] * dx + g.n[2] * dz >= 0) return false; const t = touche(P, g, c, dx, dz); return t > 0 && t < r * 0.98; }); });
}
const FIN = 13; // points par côté de triangle : moins, et une pointe fine passe entre deux points
/** Part de la paroi du dedans qui dépasse au dehors : aucun mur tourné vers l'extérieur devant elle. */
function defaut(P, I) {
  const F = faces(P, I), dans = dedans(P, F), S = new Set(dans), dehors = F.filter((f) => !S.has(f)); let n = 0, m = 0;
  for (const f of dans) for (let i = 0; i < FIN; i++) for (let j = 0; j < FIN - i; j++) { const c = centre(P, f, (i + 0.15) / (FIN - 0.4), (j + 0.15) / (FIN - 0.4)), r = Math.hypot(c[0], c[2]); if (r < 1e-3) continue; const dx = c[0] / r, dz = c[2] / r; n++; if (!dehors.some((g) => g.n[0] * dx + g.n[2] * dz > 0 && touche(P, g, c, dx, dz) > 0)) { m++; f.sort = true; } }
  return { part: n ? m / n : 0, dans, F };
}

let mauvais = 0;
for (const [famille, choix] of Object.entries(CREUX)) {
  const f = path.join(D, famille + '.bin'), b = fs.readFileSync(f), O = ouvrir(b); let change = false;
  for (const [nom, m] of Object.entries(O)) {
    if (choix && !choix.includes(nom)) continue; const P = lirePoints(b, m), dire = (P) => m.niveaux.map((_, n) => defaut(P, lireNiveau(b, m, n))), avant = dire(P), pc = (l) => l.map((x) => (x.part * 100).toFixed(1).padStart(5)).join(' '); let texte = `${famille}/${nom}`.padEnd(24) + `dedans ${String(avant[0].dans.length).padStart(4)} faces · dépasse (%) ${pc(avant)}`;
    if (avant.some((x) => x.part > 0.004)) mauvais++;
    if (CORRIGER && avant.some((x) => x.part > 0.004)) {
      const V = new Set(), H = new Set(); for (const x of avant) { for (const g of x.dans) for (const s of g.s) V.add(s); const S = new Set(x.dans); for (const g of x.F) if (!S.has(g)) for (const s of g.s) H.add(s); }
      const cle = (s) => [0, 1, 2].map((k) => Math.round(P[s * 3 + k] * 2e4)).join(), soude = new Set([...H].map(cle)); let mieux = null, score = 1e9, pris = 0;
      for (const recul of [0.003, 0.006, 0.01, 0.015, 0.02]) {
        const Q = P.slice(); for (const s of V) { if (soude.has(cle(s))) continue; const x = P[s * 3], z = P[s * 3 + 2], r = Math.hypot(x, z); if (r < 1e-4) continue; const e = Math.min(recul, r * 0.4) / r; Q[s * 3] -= x * e; Q[s * 3 + 2] -= z * e; }
        const l = dire(Q).map((x) => x.part), t = 4 * Math.max(l[0], l[1]) + l[2]; /* de près d'abord : le dernier niveau ne se voit que de loin */ if (t < score - 1e-4) { score = t; mieux = Q; pris = recul; } if (t < 0.002) break;
      }
      if (mieux) { for (let i = 0; i < mieux.length; i++) if (mieux[i] !== P[i]) { const k = i % 3; b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(((mieux[i] - m.min[k]) / Math.max(1e-9, m.max[k] - m.min[k])) * 65535 - 32768))), m.pos + i * 2); } change = true; texte += ` → rentré de ${pris * 1000} mm : ${pc(dire(lirePoints(b, m)))}`; }
      if (ETROITS.has(nom)) {
        const Q = lirePoints(b, m); let d = m.niveaux[0], retires = 0;
        for (let n = 1; n < m.niveaux.length; n++) { const I = lireNiveau(b, m, n), sortis = new Set(defaut(Q, I).dans.filter((x) => x.sort).map((x) => x.s.join())); for (let i = 0; i < I.length; i += 3) if (sortis.has(I.slice(i, i + 3).join())) { for (let k = 1; k < 3; k++) b.writeUInt16LE(I[i], m.idx + (d + i + k) * 2); retires++; } d += m.niveaux[n]; }
        if (retires) { change = true; texte += ` → ${retires} faces retirées : ${pc(dire(Q))}`; }
      }
    }
    console.log(texte);
  }
  if (change) fs.writeFileSync(f, b);
}
console.log(mauvais, 'récipient(s) en défaut');
