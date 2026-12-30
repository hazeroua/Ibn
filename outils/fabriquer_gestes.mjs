// Fabrique hors ligne les gestes venus de vraies personnes : node outils/fabriquer_gestes.mjs <dossier des .bvh de Carnegie Mellon>
// Écrit ressources/gestes.bin : longueur de l'entête, entête JSON, puis les poses en entiers de 16 bits (30 images par seconde).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lireBvh, ry, tourner, plus, moins, long } from './gestes/bvh.mjs';
import { I, D, ramener, etaler, controler, placeDe, retourner, boucler } from './gestes/corps.mjs';
import { SEULS, DEUX, BASCULES } from './gestes/passages.mjs';

const dossier = process.argv[2], IPS = 30, SORTIE = fileURLToPath(new URL('../ressources/gestes.bin', import.meta.url));
if (!dossier) { console.error('Il manque le dossier des fichiers .bvh'); process.exit(1); }
const lus = new Map(), lire = (f) => { if (!lus.has(f)) lus.set(f, lireBvh(path.join(dossier, f + '.bvh'))); return lus.get(f); };
const r4 = (x) => +x.toFixed(4), blocs = [], clips = {};
let rang = 0;

/** Range un passage : chaque valeur entre son minimum et son maximum ; celles qui ne bougent pas ne prennent pas de place. */
function ranger(nom, L, infos) {
  const n = L.length, voies = [], fixe = [];
  for (let i = 0; i < I.TAILLE; i++) {
    let a = Infinity, b = -Infinity; for (const P of L) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); }
    if (b - a < 2e-4 || (infos.haut && (i < 3 || i >= I.JAMBEG))) fixe.push([i, r4((a + b) / 2)]); else voies.push([i, r4(a), +(b - a).toFixed(5)]);
  }
  const q = new Uint16Array(n * voies.length);
  L.forEach((P, k) => voies.forEach(([i, a, e], v) => { q[k * voies.length + v] = Math.max(0, Math.min(65535, Math.round(((P[i] - a) / e) * 65535))); }));
  clips[nom] = { n, debut: rang, voies, fixe, fin: placeDe(L[n - 1]).map(r4), ...infos };
  blocs.push(q); rang += q.length;
}
const passage = (f, de, a, o = {}) => ramener(lire(f), { de, a, ips: IPS, bascule: BASCULES[f.split('_')[0]] ?? 0, ...o });
const dire = (nom, R) => { const c = controler(R.P, R.appuis, IPS), f = placeDe(R.P.at(-1)); console.log(nom.padEnd(18), `${(R.P.length / IPS).toFixed(1)} s`, `pied ${c.glisse} mm, jambe +${c.manque} cm, main dans le corps ${c.dedans}, coude ${c.coude}, poignet ${c.poignet}, fin ${f.map((x) => x.toFixed(2)).join(' ')}`); };

/** Pour une boucle : le début et la fin, autour de ceux demandés, où le corps est le plus au même endroit. */
function raccorder(s) {
  const m = lire(s.f), g = Math.max(0, s.de - 1), d = Math.min(m.n / 120 - 0.05, s.a + 1.5), L = passage(s.f, g, d, { assis: s.siege }).P;
  let mieux = 1e9; const de0 = s.de, a0 = s.a;
  for (let i = 0; i <= Math.round((de0 + 1 - g) * IPS); i += 2) for (let j = Math.max(i + 60, Math.round((a0 - 1.5 - g) * IPS)); j < L.length; j += 2) {
    let e = 0; for (let c = 0; c < I.TAILLE; c++) { const x = L[i][c] - L[j][c]; e += x * x * (c >= I.JAMBEG && (c - I.JAMBEG) % 9 < 3 ? 60 : c < 3 ? 12 : 1); }
    if (e < mieux) { mieux = e; s.de = g + i / IPS; s.a = g + j / IPS; }
  }
}

for (const [nom, s] of Object.entries(SEULS)) {
  if (s.boucle) raccorder(s);
  const R = passage(s.f, s.de, s.a, { assis: s.siege }); if (s.boucle) boucler(R.P, Math.round(s.boucle * IPS)); dire(nom, R);
  // Assis : la hauteur du siège, sous le bassin
  const siege = s.siege ? r4(R.P.reduce((t, P) => t + P[1], 0) / R.P.length + D.bassin - 0.105) : undefined;
  ranger(nom, R.P, { boucle: !!s.boucle, haut: s.haut, siege, miroir: s.miroir, visage: s.visage });
}

/** Le point visé chez l'autre, dans le repère commun (sert seulement à vérifier que le bras y arrive). */
function vise(o, quoi) {
  const c = quoi.at(-1), s = c === 'G' ? 1 : -1;
  if (quoi.startsWith('epaule') || quoi.startsWith('haut')) return plus(o.torse.p, tourner(o.torse.r, [s * 0.16, 0.285, 0.1]));
  if (quoi.startsWith('avant')) return plus(o['avantBras' + c].p, tourner(o['avantBras' + c].r, [0, -0.06, 0.06]));
  return plus(o['main' + c].p, tourner(o['main' + c].r, [0, -0.12, 0]));
}
for (const [nom, s] of Object.entries(DEUX)) {
  const R = [s.a, s.b].map((f) => passage(f, s.de, s.fin, { elan: s.elan })), bo = s.boucle ? Math.round(s.boucle * IPS) : 0;
  R.forEach((r, i) => { if (s.retourner?.includes('ab'[i])) r.P = r.P.map(retourner); if (bo) boucler(r.P, bo); dire(nom + '.' + 'ab'[i], r); });
  // La place de b dans le repère de a
  const [A, B] = R.map((r) => r.repere), v = tourner(ry(-A.angle), [B.x - A.x, 0, B.z - A.z]);
  let angle = B.angle - A.angle;
  // a retourné en miroir : il voit l'autre du côté opposé, et l'autre le voit toujours pareil
  if (s.retourner?.includes('a')) { angle -= 2 * Math.atan2(v[0], v[2]); v[0] = -v[0]; }
  if (s.place) { v[0] = s.place[0]; v[2] = s.place[1]; angle = s.place[2]; }
  angle -=2 * Math.PI * Math.round(angle / (2 * Math.PI));
  const contacts = s.contacts.map(([qui, main, sur, de, a]) => ({ qui: 'ab'.indexOf(qui), main, sur, de: r4(Math.max(-1, de - s.de)), a: r4(Math.min(99, a - s.de)) }));
  // Toucher quelqu'un, c'est entrer dans son espace : pendant le contact, les deux bustes sont à la distance demandée
  if (s.proche) {
    const m = [0, 0, 0], q = [0, 0, 0], c = contacts[0]; let n = 0, ca = 0, sa = 0, cb = 0, sb = 0;
    R[0].P.forEach((P, k) => { const t = k / IPS; if (t < c.de || t > c.a) return; const o = R.map((r) => etaler(r.P[k])); n++; for (const i of [0, 2]) { m[i] += o[0].torse.p[i]; q[i] += o[1].torse.p[i]; } const ya = Math.atan2(o[0].torse.r[2], o[0].torse.r[8]), yb = Math.atan2(o[1].torse.r[2], o[1].torse.r[8]); ca += Math.cos(ya); sa += Math.sin(ya); cb += Math.cos(yb); sb += Math.sin(yb); });
    for (const i of [0, 2]) { m[i] /= n; q[i] /= n; }
    let vers;
    if (s.biais !== undefined) { vers = Math.atan2(sa, ca); angle = vers + Math.PI - s.biais - Math.atan2(sb, cb); } else { const p = tourner(ry(angle), q); vers = Math.atan2(v[0] + p[0] - m[0], v[2] + p[2] - m[2]); }
    const p = tourner(ry(angle), q); v[0] = m[0] + Math.sin(vers) * s.proche - p[0]; v[2] = m[2] + Math.cos(vers) * s.proche - p[2]; angle -= 2 * Math.PI * Math.round(angle / (2 * Math.PI));
  }
  // Les bras y arrivent-ils ? Sinon, on rapproche un peu les deux personnes.
  const essai = (dx, dz) => {
    let exces = 0, somme = 0, nb = 0, pres = 9;
    for (let k = 0; k < R[0].P.length; k += 2) {
      const o = R.map((r) => etaler(r.P[k])), RB = ry(angle), monde = (i, p) => (i ? plus([v[0] + dx, 0, v[2] + dz], tourner(RB, p)) : p);
      pres = Math.min(pres, long(moins(monde(0, o[0].torse.p), monde(1, o[1].torse.p)).map((x, i) => (i === 1 ? 0 : x))));
      for (const c of contacts) { const t = k / IPS; if (t < c.de || t > c.a) continue; const e = long(moins(monde(1 - c.qui, vise(o[1 - c.qui], c.sur)), monde(c.qui, o[c.qui]['bras' + c.main].p))) - 0.505; exces = Math.max(exces, e); somme += Math.max(0, e); nb++; }
    }
    return { exces, moyen: nb ? somme / nb : 0, pres };
  };
  const d = Math.hypot(v[0], v[2]) || 1; let k = 0, e = essai(0, 0); const avant = e;
  while (contacts.length && !s.place && !s.proche && e.moyen > 0.01 && e.pres > 0.36 && k < 0.45) { k += 0.02; e = essai((-v[0] / d) * k, (-v[2] / d) * k); }
  // Trop serrés pour nos habits et nos ventres : on les écarte un peu, tant que les bras arrivent encore
  while (contacts.length && !s.place && !s.proche && e.pres < 0.52 && k > -0.16) { const f = essai((-v[0] / d) * (k - 0.02), (-v[2] / d) * (k - 0.02)); if (f.moyen > 0.02) break; k -= 0.02; e = f; }
  const place =[v[0] * (1 - k / d), v[2] * (1 - k / d), angle].map(r4);
  console.log(`  ${nom} : b à ${(d - k).toFixed(2)} m (filmé ${d.toFixed(2)}), bras trop court ${(avant.exces * 100).toFixed(0)} → ${(e.exces * 100).toFixed(0)} cm (moyenne ${(e.moyen * 100).toFixed(1)}), bustes au plus près ${e.pres.toFixed(2)} m`);
  R.forEach((r, i) => ranger(`${nom}_${'ab'[i]}`, r.P, { boucle: !!bo, haut: s.haut, miroir: false, visage: s.visage?.[i], duo: nom }));
  clips[nom + '_a'].paire = { place, contacts, tenir: s.tenir ?? 0, proche: !!s.proche };
}

let entete = Buffer.from(JSON.stringify({ ips: IPS, clips })); entete = Buffer.concat([entete, Buffer.alloc((4 - (entete.length % 4)) % 4, 32)]);
const tete = Buffer.alloc(4); tete.writeUInt32LE(entete.length);
fs.writeFileSync(SORTIE, Buffer.concat([tete, entete, ...blocs.map((q) => Buffer.from(q.buffer, q.byteOffset, q.byteLength))]));
console.log(`${Object.keys(clips).length} passages, ${(fs.statSync(SORTIE).size / 1024).toFixed(0)} Ko`);
