// Fabrique le héros, le squelette et les gestes : node jeu/corps/outils/fabriquer.mjs <dossier data de MakeHuman>
// Une partie par lancement : ajouter `chair`, `habit`, `gestes` ou `controle`. Écrit outils/sortie/*.bin, que `node outils/godot.mjs script res://corps/outils/fabriquer_ressources.gd` change en ressources Godot.
import { fileURLToPath } from 'node:url';
import { adoucir, qJeu, versJeu } from './maths.mjs';
import { charger, incarner, normales, cheveuxEn } from './chair.mjs';
import { OS, PARENT, RANG } from './squelette.mjs';
import { MARGE, PARTS, babouche, burnous, cacher, ceinture, dessous, part, robe } from './habits.mjs';
import { NATURE, lisiere, mesurerTete, moustache, ombrer, orienter, peau, poils, turban, yeux } from './tete.mjs';
import { Colis, surface } from './assembler.mjs';
import { MAINTIENS, fabriquerGestes } from './gestes.mjs';

const ici = (f) => fileURLToPath(new URL(f, import.meta.url)), K = new Colis(), quoi = process.argv[3]; // `chair`, `habit`, `gestes` ou `controle` : se lancent en même temps
K.tete.os = OS.map(([nom, , p], i) => [nom, PARENT[i], versJeu(p)]);

if (quoi === 'gestes') { for (const m of Object.keys(MAINTIENS)) ranger(m); process.exit(0); }
const c = charger(process.argv[2]);
// ——— Le héros : seize ou dix-sept ans, mince, nez long un peu busqué, regard droit ———
const CIBLES = { 'head/head-oval': 0.35, 'nose/nose-hump-incr': 0.22, 'nose/nose-scale-vert-incr': 0.12, 'nose/nose-width2-decr': 0.15, 'eyebrows/eyebrows-angle-up': 0.18, 'eyebrows/eyebrows-trans-forward': 0.2, 'cheek/*-cheek-bones-incr': 0.25, 'chin/chin-prominent-incr': 0.12, 'chin/chin-bones-incr': 0.15, 'asym/asym-brown-2-r': 0.22, 'asym/asym-nose-1-l': 0.15 };
const H = incarner({ serre: true, age: 0.86, muscle: 0.3, poids: -0.15, origines: { caucasian: 0.85, african: 0.15 }, cibles: CIBLES }), N = normales(H.P, c.tris), noms = ['cligner', 'ouvrir', 'sourire', 'hausser'];
const OURLET = 0.2, POIGNET = 0.93, ao = ombrer(c, H.P, N, c.tris.filter((_, i) => i % 3 !== 2)), m = mesurerTete(c, H);
const P = peau(c, H, N, ao, noms, (i, x, y, z, w) => {
  if (part(w, PARTS.jambe) > 0.3) return y < MARGE.cheville && !(y < 0.04 || z > 0.085); // le reste du pied est dans la babouche
  if (part(w, PARTS.bras) > 0.2) return y < POIGNET + MARGE.bras; if (y < 1.33 || (y < 1.45 && Math.abs(x) > 0.12)) return false;
  return !(part(w, PARTS.tete) > 0.8 && y > lisiere(m, Math.atan2(x, z - m.zc)) + 0.03);
});
const chair = [P, yeux(H, noms, 20, 8), poils(P, NATURE.barbe, (x, y, z) => 0.8 * moustache(x, y, z), 0.0035, 4), poils(P, NATURE.cheveux, cheveuxEn, 0.007, 5)];
const R = robe(c, H, { ourlet: OURLET, poignet: POIGNET, manche: 0.07, aisance: 0.032, ceinture: true, graine: 2, rangs: 22, evase: 0.1 });
const habit = [R.piece, ceinture(R.E, { n: 56 }), burnous(R.E, H, c, { nu: 64, nr: 40, bas: 0.42, nc: 30 }), turban(m, { n: 44, m: 10, tours: 5 }), babouche(1, 14), babouche(-1, 14)].map((X, i) => (i ? orienter(X) : X)); habit.push(dessous(c, H, OURLET + 0.3));
// Au galop le burnous s'envole : sous lui, on ne retire que le haut des manches, qui part avec le bras
cacher(R.piece, [habit[2]], 0.07, (i) => part(R.piece.w[i], PARTS.bras) > 0.6);
const visage = (S, i) => { const y = S.uv[2 * i + 1], z = S.uv2[2 * i]; return S.c[4 * i + 3] ? 20 : y > 1.5 && z > 0.02 && Math.abs(S.uv[2 * i]) < 0.08 ? 6 + 20 * adoucir(0.03, 0.012, Math.hypot(Math.abs(S.uv[2 * i]) - 0.032, y - 1.64)) : 1; };
if (quoi === 'chair') { const A = surface(chair, true, [19000, 6500, 2200, 600], visage); K.maillage('heros_chair', A); K.tete.gens.heros = { yeux: H.yeux.map((o) => versJeu(o.c)) }; console.log('chair', A.triangles.join(' '), '| sommets', A.p.length / 3, '|', K.ecrire(ici('sortie/chair.bin')).toFixed(0), 'Ko'); process.exit(0); }
if (quoi === 'habit') { const B = surface(habit, false, [17500, 6500, 2300, 600]); K.maillage('heros_habit', B); console.log('habit', B.triangles.join(' '), '| sommets', B.p.length / 3, '|', K.ecrire(ici('sortie/habit.bin')).toFixed(0), 'Ko'); process.exit(0); }

function ranger(maintien) {
  const K = new Colis(); K.tete.os = OS.map(([nom, , p], i) => [nom, PARENT[i], versJeu(p)]);
  const f4 = (l) => Float32Array.from(l.flat());
  for (const g of fabriquerGestes(ici('../../../ressources/gestes.bin'), maintien)) {
    const voies = []; for (let i = 0; i < OS.length; i++) { if (/^(racine|oeil|cape)/.test(OS[i][0])) continue; const q = g.poses.map((p) => qJeu(p.L[i])); for (let k = 1; k < q.length; k++) if (q[k].reduce((s, x, j) => s + x * q[k - 1][j], 0) < 0) q[k] = q[k].map((x) => -x); const fixe = q.every((a) => a.every((x, j) => Math.abs(x - q[0][j]) < 2e-4)); voies.push([i, K.ranger(f4(fixe ? [q[0]] : q))]); }
    K.tete.clips[g.nom] = { appui: g.appui, duree: g.duree, boucle: g.boucle, n: g.n, voies, bassin: K.ranger(f4(g.poses.map((p) => versJeu(p.bassin)))) };
}
  console.log('gestes', maintien, Object.keys(K.tete.clips).length, K.ecrire(ici(`sortie/gestes${maintien === 'droit' ? '' : '_' + maintien}.bin`)).toFixed(0), 'Ko');
}

// ——— Contrôles ———
// La chair est-elle d'un seul tenant, du crâne aux doigts ? Îles de la peau, et distance entre deux sommets voisins de part et d'autre du poignet et du cou.
const chef = P.w.map((_, i) => i), tete = (i) => { while (chef[i] !== i) i = chef[i] = chef[chef[i]]; return i; }; for (const [a, b, d] of P.t) { chef[tete(a)] = tete(b); chef[tete(b)] = tete(d); }
const ile = (o) => { const s = new Map(); P.w.forEach((w, i) => { if (w[0][0] === RANG[o] && w[0][1] > 0.4) { const r = tete(i); s.set(r, (s.get(r) || 0) + 1); } }); return [...s].sort((a, b) => b[1] - a[1])[0]?.[0]; };
const corps = ile('tete'); console.log('un seul morceau, tête → :', ['torse', 'epauleG', 'brasG', 'avantBrasG', 'mainG', 'majeur3G', 'brasD', 'mainD', 'pouce3D'].map((o) => `${o} ${ile(o) === corps ? 'oui' : 'NON'}`).join(', '));
// L'habit laisse-t-il voir la chair ? La peau sous la robe doit être plus près de l'os que l'étoffe : contrôle bras et buste.
{ const Q = R.piece, NQ = normales(Float64Array.from(Q.p), Q.t); let dedans = 0, vus = 0, pire = 0; const ou = []; P.w.forEach((w, i) => { const x = P.p[3 * i], y = P.p[3 * i + 1], z = P.p[3 * i + 2]; if (!(part(w, PARTS.bras) > 0.5 && y > POIGNET + 0.02 && y < 1.3)) return; let d = 1e9, k = 0; for (let j = 0; j < Q.n; j++) { if (Q.ao[j] < 0.65 || part(Q.w[j], PARTS.bras) < 0.6) continue; /* le retour de manche regarde dedans */ const e = (Q.p[3 * j] - x) ** 2 + (Q.p[3 * j + 1] - y) ** 2 + (Q.p[3 * j + 2] - z) ** 2; if (e < d) { d = e; k = j; } } vus++; const s = (x - Q.p[3 * k]) * NQ[3 * k] + (y - Q.p[3 * k + 1]) * NQ[3 * k + 1] + (z - Q.p[3 * k + 2]) * NQ[3 * k + 2]; if (s > 0.001) { dedans++; pire = Math.max(pire, s); ou.push([x, y, z, 1000 * s].map((v) => v.toFixed(2)).join(' ')); } }); if (ou.length) console.log(ou.filter((_, i) => i % Math.ceil(ou.length / 8) === 0).join(' | ')); console.log(`peau des bras devant la manche : ${dedans} sommets sur ${vus}, au pire ${(1000 * pire).toFixed(1)} mm`); }
// Le bras n'est pas un tube : tour (cm) du haut du bras, du biceps, du coude, de l'avant-bras et du poignet
{ const tour = (y) => { let r = 0, n = 0; for (const i of c.corps) { const w = c.poids[i]; if (part(w, PARTS.bras) > 0.6 && H.P[3 * i] > 0 && Math.abs(H.P[3 * i + 1] - y) < 0.012) { r += Math.hypot(H.P[3 * i] - H.epaule, H.P[3 * i + 2] + 0.005); n++; } } return n ? ((200 * Math.PI * r) / n).toFixed(1) : '-'; }; console.log('tour du bras (cm)', [1.3, 1.22, 1.15, 1.11, 1.05, 0.98, 0.9, 0.87].map((y) => `${y} : ${tour(y)}`).join(', ')); }
console.log('étoffe', ['robe', 'ceinture', 'burnous', 'turban', 'babouche G'].map((n, i) => { const X = habit[i], b = [9, 9, 9, -9, -9, -9]; X.p.forEach((v, k) => { b[k % 3] = Math.min(b[k % 3], v); b[3 + (k % 3)] = Math.max(b[3 + (k % 3)], v); }); return `${n} ${b.map((x) => x.toFixed(2)).join(' ')} (${X.t.length})`; }).join('\n       '));
