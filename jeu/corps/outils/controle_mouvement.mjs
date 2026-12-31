// Ce qui traverse l'habit pendant les gestes : node jeu/corps/outils/controle_mouvement.mjs <dossier data de MakeHuman> [<nom> ...]   (`heros` compris)
// Chaque tenue est pliée par le squelette, avec le maintien de la personne, en marche, en course et en prière. Trois défauts comptés, en part des points :
//   manche ou main qui crève le manteau ou le voile ; peau de la jambe qui sort de la jupe ; main dans le ventre. L'étoffe du dos est prise sans son balancement.
import { fileURLToPath } from 'node:url';
import { charger, incarner, normales } from './chair.mjs';
import { MARGE, PARTS, part } from './habits.mjs';
import { plus, qVec } from './maths.mjs';
import { deployer, reposDe } from './squelette.mjs';
import { mesurerTete } from './tete.mjs';
import { habiller } from './tenues.mjs';
import { fabriquerGestes } from './gestes.mjs';
import { GENS, HEROS } from './gens.mjs';

const c = charger(process.argv[2]), noms = process.argv.slice(3), gestes = {}, bib = (m) => (gestes[m] ??= Object.fromEntries(fabriquerGestes(fileURLToPath(new URL('../../../ressources/gestes.bin', import.meta.url)), m).map((g) => [g.nom, g])));
const INSTANTS = { marche: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], course: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875], repos: [0], priere: [0.37, 0.4, 0.61, 0.72], assis: [0], assis_siege: [0], en_selle: [0], en_selle_galop: [0, 0.5] };
/** Plie des points {p, w} selon la pose d, le corps ayant ses os en R. */
function plier(p, w, d, R) { const q = new Float64Array(p.length); w.forEach((l, i) => { const v = [p[3 * i], p[3 * i + 1], p[3 * i + 2]]; let x = 0, y = 0, z = 0; for (const [o, k] of l) { const r = plus(d.p[o], qVec(d.q[o], [v[0] - R[o][0], v[1] - R[o][1], v[2] - R[o][2]])); x += r[0] * k; y += r[1] * k; z += r[2] * k; } q[3 * i] = x; q[3 * i + 1] = y; q[3 * i + 2] = z; }); return q; }
/** Points qui dépassent de l'étoffe (X plié en Q) vers le dehors de plus de 4 mm ; les bords ouverts ne jugent pas. */
function sortis(points, Q, N, bord, sens = 1) {
  let n = 0, pire = 0; for (let a = 0; a < points.length; a += 3) {
    let d = 1e9, k = 0; for (let j = 0; j < Q.length; j += 3) { const e = (Q[j] - points[a]) ** 2 + (Q[j + 1] - points[a + 1]) ** 2 + (Q[j + 2] - points[a + 2]) ** 2; if (e < d) { d = e; k = j; } }
    if (d > 0.01 || bord[k / 3]) continue; const s = sens * ((points[a] - Q[k]) * N[k] + (points[a + 1] - Q[k + 1]) * N[k + 1] + (points[a + 2] - Q[k + 2]) * N[k + 2]); if (s > 0.004) { n++; pire = Math.max(pire, s); }
  }
  return [n, pire];
}
const choisir = (p, w, f, pas) => { const l = []; let n = 0; w.forEach((x, i) => { if (f(p[3 * i], p[3 * i + 1], p[3 * i + 2], x, i) && n++ % pas === 0) l.push(i); }); return { p: Float64Array.from(l.flatMap((i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]])), w: l.map((i) => w[i]) }; };
const sansBord = (X) => { const v = new Map(); for (const [a, b, d] of X.t) for (const [x, y] of [[a, b], [b, d], [d, a]]) { const k = x < y ? x * 1e6 + y : y * 1e6 + x; v.set(k, (v.get(k) || 0) + 1); } const s = new Uint8Array(X.n); for (const [k, n] of v) if (n === 1) { s[Math.floor(k / 1e6)] = 1; s[k % 1e6] = 1; } return s; };

let total = 0;
for (const nom of noms.length ? noms : ['heros', ...Object.keys(GENS)]) {
  const G = nom === 'heros' ? HEROS : GENS[nom], H = incarner(G.m), m = mesurerTete(c, H), R = reposDe(H), clips = bib(G.maintien || 'droit');
  G.tenues.forEach((t, k) => {
    const { pieces } = habiller(c, H, m, { coiffe: G.coiffe, ourlet: G.ourlet, poignet: G.poignet, fente: G.femme ? 1.42 : 1.37, tours: 5, graine: 1 + k * 5 + nom.length, ...t }), robe = pieces[0], reste = new Uint8Array(robe.n), dessus = pieces.filter((X) => X.zone === 2 || (X.zone === 4 && G.femme)), l = [];
    for (const f of robe.t) for (const i of f) reste[i] = 1;
    const poids = Array.from({ length: c.nombre }, (_, i) => c.poids[i] || []);
    const mains = choisir(H.P, poids, (x, y, z, w) => w.length && y < G.poignet - 0.01 && part(w, PARTS.bras) > 0.9, 9), jambes = choisir(H.P, poids, (x, y, z, w) => w.length && y > MARGE.cheville - 0.05 && y < MARGE.cheville && part(w, PARTS.jambe) > 0.9, 2);
    const manches = choisir(robe.p, robe.w, (x, y, z, w, i) => reste[i] && robe.ao[i] > 0.65 && part(w, PARTS.bras) > 0.6, 4), jupe = choisir(robe.p, robe.w, (x, y, z, w, i) => reste[i] && y < 0.9 && robe.ao[i] > 0.9, 4);
    const avantBras = choisir(H.P, poids, (x, y, z, w) => w.length && y > G.poignet + 0.01 && y < G.poignet + MARGE.bras && part(w, PARTS.bras) > 0.9, 2), bout = choisir(H.P, poids, (x, y, z, w) => w.length && y > G.ourlet + 0.26 && y < G.ourlet + 0.3 && part(w, PARTS.jambe) > 0.9, 1);
    const ourlet = [], dessusOurlet = []; robe.p.forEach((v, k) => { if (k % 3 !== 1 || robe.ao[(k - 1) / 3] < 0.99) return; if (Math.abs(v - G.ourlet) < 0.004) ourlet.push((k - 1) / 3); else if (v > G.ourlet + 0.05 && v < G.ourlet + 0.13) dessusOurlet.push((k - 1) / 3); });
    for (const [g, us] of Object.entries(INSTANTS)) {
      if (g.startsWith('en_selle') && nom !== 'heros') continue;
      const C = clips[g]; let a = [0, 0, 0], b = [0, 0, 0], e = [0, 0, 0], f = [0, 0, 0], h = [0, 0, 0], v = [0, 0, 0]; const ajoute = (s, [n, p], q) => { s[0] += n; s[1] += q; s[2] = Math.max(s[2], p); };
      for (const u of us) {
        const d = deployer(C.poses[Math.round(u * (C.n - 1))], R), Q = plier(robe.p, robe.w, d, R), N = normales(Q, robe.t), bord = sansBord(robe);
        // La jupe seule juge les jambes, le buste seul juge les mains
        const bas = robe.w.map((_, i) => (robe.p[3 * i + 1] > 0.93 || robe.ao[i] < 0.9 ? 1 : 0)), haut = robe.w.map((w, i) => (part(w, PARTS.bras) > 0.1 || robe.ao[i] < 0.9 || bord[i] ? 1 : 0));
        ajoute(b, sortis(plier(jambes.p, jambes.w, d, R), Q, N, bas), jambes.w.length); if (g !== 'priere') ajoute(e, sortis(plier(mains.p, mains.w, d, R), Q, N, haut, -1), mains.w.length);
        // L'avant-bras crève la manche ; le haut coupé de la jambe passe sous l'ourlet
        const manche = robe.w.map((w, i) => (part(w, PARTS.bras) < 0.6 || robe.ao[i] < 0.65 || !reste[i] ? 1 : 0)); ajoute(h, sortis(plier(avantBras.p, avantBras.w, d, R), Q, N, manche), avantBras.w.length);
        { const B = plier(bout.p, bout.w, d, R), pres = (l, k) => { let m = 1e9, r = 0; for (const j of l) { const q = (Q[3 * j] - B[k]) ** 2 + (Q[3 * j + 1] - B[k + 1]) ** 2 + (Q[3 * j + 2] - B[k + 2]) ** 2; if (q < m) { m = q; r = j; } } return r; }; let n = 0, pire = 0; for (let k = 0; k < B.length; k += 3) { const a0 = pres(ourlet, k), b0 = pres(dessusOurlet, k), D = [0, 1, 2].map((q) => Q[3 * a0 + q] - Q[3 * b0 + q]), l0 = Math.hypot(...D) || 1, s = [0, 1, 2].reduce((t0, q) => t0 + ((B[k + q] - Q[3 * a0 + q]) * D[q]) / l0, 0); if (s > 0.004) { n++; pire = Math.max(pire, s); } } ajoute(v, [n, pire], bout.w.length); }
        for (const X of dessus) { const V = plier(X.p, X.w, d, R), NV = normales(V, X.t), bv = sansBord(X); ajoute(a, sortis(plier(manches.p, manches.w, d, R), V, NV, bv), manches.w.length); ajoute(f, sortis(plier(jupe.p, jupe.w, d, R), V, NV, bv), jupe.w.length); }
      }
      const dire = (n, s) => (s[1] ? `${n} ${((100 * s[0]) / s[1]).toFixed(1)} %${s[0] ? ` (${(100 * s[2]).toFixed(0)} cm)` : ''}` : ''); total = Math.max(total, ...[a, b, e, f, h, v].map((s) => s[0] / (s[1] || 1)));
      l.push(`${g} : ${[dire('manches', a), dire('jupe', f), dire('peau des jambes', b), dire('mains', e), dire('avant-bras', h), dire('haut du pantalon vu', v)].filter(Boolean).join(', ')}`);
    }
    console.log(`${nom} ${t.nom}\n   ${l.join('\n   ')}`);
  });
}
console.log(`pire part : ${(100 * total).toFixed(1)} %`);
