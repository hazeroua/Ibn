// Fabrique des passants : node jeu/corps/outils/fabriquer_gens.mjs <dossier data de MakeHuman> <nom> [<nom> ...]
// Écrit outils/sortie/gens_<nom>.bin ; ensuite : node outils/godot.mjs script res://corps/outils/fabriquer_gens.gd
import { fileURLToPath } from 'node:url';
import { versJeu } from './maths.mjs';
import { charger, cheveuxEn, incarner, normales, variante } from './chair.mjs';
import { MARGE, PARTS, part, rayon } from './habits.mjs';
import { NATURE, barbePleine, collier, lisiere, mesurerTete, ombrer, peau, poils, yeux } from './tete.mjs';
import { Colis, surface } from './assembler.mjs';
import { OS, PARENT, ecartDe } from './squelette.mjs';
import { habiller, ouverture } from './tenues.mjs';
import { GENS, TRAITS } from './gens.mjs';

const c = charger(process.argv[2]), noms = process.argv.slice(3), PRES = 9000, ERREURS = [0.021, 0.055], BARBES = { courte: [barbePleine, 0.006, 3], collier: [collier, 0.008, 3], longue: [barbePleine, 0.016, 4] };
const plus = Object.fromEntries(Object.entries(TRAITS).map(([n, l]) => [n, variante(l)])), expr = ['cligner', 'ouvrir', ...Object.keys(TRAITS)];
const visage = (S, i) => { const x = Math.abs(S.uv[2 * i]), y = S.uv[2 * i + 1], z = S.uv2[2 * i]; return S.c[4 * i + 3] ? 6 : y > 1.5 && z > 0.02 && x < 0.08 ? 5 + 12 * (Math.hypot(x - 0.032, y - 1.64) < 0.02 ? 1 : 0) : 1; };

for (const nom of noms.length ? noms : Object.keys(GENS)) {
  const G = GENS[nom], K = new Colis(), H = incarner(G.m, plus), N = normales(H.P, c.tris), ao = ombrer(c, H.P, N, c.tris.filter((_, i) => i % 3 !== 2), 0.07, 24), m = mesurerTete(c, H), voilee = !!G.femme;
  const P = peau(c, H, N, ao, expr, (i, x, y, z, w) => {
    if (part(w, PARTS.jambe) > 0.3) return y < MARGE.cheville && !(y < 0.04 || z > 0.085);
    if (part(w, PARTS.bras) > 0.2) return y < G.poignet + MARGE.bras;
    const a = Math.atan2(x, z - m.zc);
    if (voilee) return y > m.ye - 0.17 && y < m.ye + 0.1 && Math.abs(a) < Math.max(0.55, ouverture(m, y)) + 0.28;
    if (y < 1.33 || (y < 1.45 && Math.abs(x) > 0.12)) return false;
    return G.coiffe === 'nu' || !(part(w, PARTS.tete) > 0.8 && y > lisiere(m, a) + (G.coiffe === 'calotte' ? 0.055 : 0.03));
  });
  const chair = [P, yeux(H, expr, 12, 4)], b = BARBES[G.barbe];
  if (b) chair.push(poils(P, NATURE.barbe, b[0], b[1], b[2]));
  if (!voilee) chair.push(poils(P, NATURE.cheveux, cheveuxEn, G.coiffe === 'nu' ? 0.011 : 0.006, G.coiffe === 'nu' ? 4 : 3));
  const A = surface(chair, true, [4200, 1150, 290], visage, { erreurs: ERREURS, brins: 1100 }); K.maillage('chair', A);
  K.tete.os = OS.map(([n, , p], i) => [n, PARENT[i], versJeu(p)]);
  const fiche = { nom, femme: voilee, ans: G.ans, taille: G.taille, noir: !!G.noir, barbe: G.barbe || '', maintien: G.maintien, bras: ecartDe(H), yeux: H.yeux.map((o) => versJeu(o.c)), tenues: [] }, dit = [];
  G.tenues.forEach((t, k) => {
    const S = habiller(c, H, m, { coiffe: G.coiffe, ourlet: G.ourlet, poignet: G.poignet, fente: voilee ? 1.42 : 1.37, tours: 4 + ((k + nom.length) % 3), gros: 0.9 + 0.12 * ((k * 2 + nom.length) % 3), graine: 1 + k * 5 + nom.length, ...t }), B = surface(S.pieces, false, [PRES - A.triangles[0], 1350, 310], () => 1, { erreurs: ERREURS });
    K.maillage('habit_' + t.nom, B); fiche.tenues.push({ nom: t.nom, cape: !!t.manteau || t.coiffe === 'haik', tablier: !!t.tablier, ceinture: !!t.ceinture });
    dit.push(`${t.nom} ${B.triangles.join('/')} ${B.p.length / 3}s flanc ${(100 * rayon(S.E, 1.12, Math.PI / 2)).toFixed(0)}`);
  });
  K.tete.gens = fiche; console.log(nom, 'chair', A.triangles.join('/'), `${A.p.length / 3}s`, '|', dit.join(' | '), '| épaule', (100 * H.epaule).toFixed(1), '|', K.ecrire(fileURLToPath(new URL(`sortie/gens_${nom}.bin`, import.meta.url))).toFixed(0), 'Ko');
}
