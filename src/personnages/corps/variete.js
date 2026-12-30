// La variété : l'unique outil qui habille les inconnus (rues, souk, mosquée, camp). Personne n'est fait en série.
// habiter(sorte, graine) rend des options pour creerHumain : un corps, un visage, une coupe, une coiffe, des couleurs et un maintien.
// creerVariete(graine) en tire à la suite, en choisissant à chaque fois celui qui ressemble le moins à ceux d'avant.
// Repères [P], voir CONCEPTION section 10 : habits cousus en ville, drapés au désert ; base d'écru, de brun et de gris, couleurs rares ;
// un linge par-dessus le turban des marchands, artisans et savants de Tunis ; ni burnous rouge, ni chéchia rouge.
import { hasard } from './maths.js';
import { CORPS, FEMMES, PARENTE, mesurer, origineDe, peauDe, poilDe, teteDe, traduire } from './gabarits.js';
import { enfance, teteEnfant } from './enfance.js';
import { affairesDe } from './affaires_choix.js';

export const ECRUS = ['#c2b89f', '#b0a488', '#a39578', '#cbc2ae', '#988d76', '#b9ae97'], BRUNS = ['#6d5641', '#5a4636', '#7c644a', '#4b3b2e', '#664b38', '#86705a'], GRIS = ['#78746b', '#5d5b56', '#8b867b', '#484641', '#6a675f'];
/** Teintures du temps, passées au soleil : guède, olive, gaude éteinte, garance, prune, indigo, vert-de-gris. Le jaune reste rare et sourd : au XVe siècle, il a servi de marque imposée aux Juifs de Tunis. */
export const RARES = ['#4a5c6b', '#636745', '#8f784f', '#7b4a41', '#5e6e7c', '#644d56', '#3a4658', '#55655a', '#8a5d50', '#717352'];
/** Laine de brebis noire ou teinte au brou de noix. */
const NOIRS = ['#2b2826', '#332c28', '#26282d'];
const IRIS = ['#3a2312', '#3a2614', '#2c1a0e', '#4a3519', '#3f3a20', '#34302a', '#2a1a10', '#56401f'];
const CUIRS = ['#5a4029', '#4a3122', '#66503a', '#3f2b20', '#6e5236'];

/**
 * Un visage mélangé : deux ou trois têtes de la réserve, puis des traits à soi, francs. Aucun visage de l'histoire n'y pèse plus de 40 %.
 * o : { gras : -1 à 1, origine } ; un gros n'a pas les joues d'un maigre, et les traits vont avec la peau.
 */
export function visageUnique(r, qui, age, { gras = 0, origine = 'cote' } = {}) {
  const T = { homme: ['homme1', 'homme5', 'homme3', 'homme4'], jeune: ['homme1', 'homme4', 'homme5'], vieux: ['homme3', 'homme5', 'homme4', 'homme1'], femme: ['femme1', 'femme3', 'femme2'], vieille: ['femme2', 'femme2'], enfant: ['jeune_rachid', 'jeune_ibn'] }[qui];
  const A = { homme: ['vieux_rachid', 'savant', 'jeune_rachid'], jeune: ['jeune_rachid', 'jeune_ibn'], vieux: ['savant', 'vieux_rachid', 'vieil_ibn'], femme: ['jeune_ibn', 'jeune_rachid', 'homme4', 'homme1'], vieille: ['femme1', 'femme3'], enfant: ['femme1', 'homme1'] }[qui];
  const un = (l) => l[Math.floor(r() * l.length)], a = un(T); let b = un(T); if (b === a) b = T[(T.indexOf(a) + 1) % T.length]; const c = un(A), k = Math.round(46 + 34 * r()), q = Math.round(6 + 26 * r()), parts = {};
  for (const [n, p] of [[a, k], [b, Math.max(4, 100 - k - q)], [c, q]]) parts[n] = (parts[n] || 0) + p;
  const parent = PARENTE[origine]; if (parent) { const p = parent[1][0] + (parent[1][1] - parent[1][0]) * r(), S = Object.values(parts).reduce((x, y) => x + y, 0), f = qui === 'femme' || qui === 'vieille' || qui === 'enfant' ? 0.55 : 1; for (const n in parts) parts[n] = Math.round((parts[n] * (100 - p * f)) / S); parts[parent[0]] = (parts[parent[0]] || 0) + Math.round(p * f); }
  // t : un rien, d'un côté ou de l'autre ; franc : un trait qu'on remarque
  const dixieme = (x) => Math.round(x * 10) / 10, t = (m) => dixieme((r() + r() - 1) * m), franc = (m) => dixieme((r() < 0.5 ? -1 : 1) * m * (0.15 + 0.85 * r())), doux = qui === 'enfant' ? 0.5 : qui === 'femme' ? 0.7 : 1, dame = qui === 'femme' || qui === 'vieille', noir = origine === 'sahel' ? 1 : 0, petit = qui === 'enfant';
  const L = {
    nez: franc(6 * doux) + 2 * Math.max(0, age - 0.6), arete: noir || petit ? t(1) : r() < 0.5 ? dixieme((1.2 + 2.8 * r()) * doux) : t(1.2), pointe: franc(2.8 * doux), aile: t(1.7) + 1.4 * noir, narines: t(3) + 1.2 * noir, joues: t(4.5) - (age > 0.6 ? 1.5 : 0), machoire: franc(5.5 * doux), menton: franc(5.5 * doux), mentl: franc(3.2 * doux),
    long: dixieme(franc(9 * doux) - 2.5 * gras), levres: t(2.6) + 1.5 * noir, coins: dixieme(1 + 1.6 * r()), yeux: franc(2.2), front: t(4.5), arcade: petit ? 0 : dixieme(dame ? -0.6 + 1.2 * r() : -0.4 + 3.6 * r()), pommettes: franc(3 * doux), larg: dixieme(franc(3.4 * doux) + 1.2 * gras), gras: dixieme((petit ? 2.5 : 0) + 6.5 * gras), tempes: dixieme(t(1.6) - 1.8 * Math.max(0, -gras)), bouche: franc(2.4 * doux), oreilles: r() < 0.3 ? dixieme(2.5 + 5 * r()) : t(2),
  };
  return Object.entries(parts).map((e) => e.join(':')).join(',') + '/' + Object.entries(L).map(([n, x]) => n + ':' + dixieme(x)).join(',');
}

/** Coupes d'homme : retouchent la fiche. o : { r, un, e(a, b), base, accent }. */
export const COUPES = {
  // L'homme du peuple : tunique de grosse laine, jambes nues
  tunique(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: accent, bas: e(0.46, 0.58), ampleur: e(0.94, 1.02), plis: 0.06, fente: un(['col', null]), bord: 0.025, sale: e(1.3, 1.9), travers: e(-0.02, 0.02) }; f.manches = { ample: e(0.5, 0.9), longue: false, roulee: un([true, false]) }; f.jambes = { couleur: '#54493a', nues: true, chausses: un(CUIRS) }; f.ceinture = un([{ couleur: accent }, { couleur: '#4a3122', cuir: true }, { couleur: '#7a684a', pan: false }]); },
  longue(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: un([accent, base]), bas: e(0.11, 0.24), ampleur: e(0.98, 1.1), plis: e(0.06, 0.09), fente: un(['col', 'col', null]), rayures: un([null, null, 'fine', 'groupe']), rayure: accent, travers: e(-0.012, 0.012) }; f.manches = { ample: e(0.75, 1.5) }; f.ceinture = un([{ couleur: accent }, null, { couleur: accent, pan: false }, null]); },
  // La robe remontée dans la ceinture pour travailler
  relevee(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: base, bas: e(0.16, 0.26), ampleur: e(1.02, 1.12), plis: 0.09, fente: un(['col', null]), releve: [un([0.9, -0.9 + Math.PI * 2, 0.4]), e(0.3, 0.42)], sale: e(1.2, 1.7) }; f.manches = { ample: e(0.7, 1), longue: false, roulee: true }; f.jambes = { couleur: '#6a5f4c', nues: un([true, false]), ample: 1.3, chausses: un(CUIRS) }; f.ceinture = { couleur: accent }; },
  gilet(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: accent, bas: e(0.2, 0.38), ampleur: 1, plis: 0.07, fente: 'col', rayures: un([null, 'fine']), rayure: accent }; f.manches = { ample: e(0.7, 1.2), roulee: true, longue: un([true, true, false]) }; f.gilet = { couleur: accent, bord: un(['#6d5a38', '#4a3b2a', accent]), bas: e(0.86, 1.05) }; f.ceinture = un([{ couleur: un(BRUNS) }, { couleur: '#4a3122', cuir: true }]); },
  burnous(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: accent, bas: e(0.14, 0.4), ampleur: 1, plis: 0.07, fente: 'col' }; f.manches = { ample: 0.9 }; f.burnous = { couleur: un(['#c9c0ab', '#b7ad97', '#a59a83', '#4a3729', '#2b2826', '#6b675f', '#bfb59d']), bord: un(['#75664a', '#4b3b2e', '#8c826e']), bas: e(0.24, 0.5), ouverture: e(0.5, 0.75), capuche: 'basse', rejete: un([true, false]) }; f.ceinture = { couleur: accent, pan: false }; },
  capuche(f, o) { COUPES.burnous(f, o); f.burnous.capuche = 'haute'; f.burnous.rejete = false; f.coiffe = null; },
  manteau(f, { un, e, base, accent }) { COUPES.longue(f, { un, e, base, accent }); f.robe.rayures = null; f.manteau = { couleur: un([...ECRUS, ...RARES, ...GRIS, ...NOIRS]), bord: un([null, accent]), bas: e(0.35, 0.75), devant: e(0.75, 1.0), cote: un([1, -1]) }; },
  // Homme aisé : deux robes l'une sur l'autre, galon de haut en bas, larges manches
  riche(f, { un, e, base, accent }) { f.robe = { couleur: accent, parement: un(['#7d6a3f', '#8a7650', '#6e5836']), bas: e(0.09, 0.15), ampleur: e(1.06, 1.12), plis: 0.085, fente: 'longue', devant: base }; f.manches = { ample: e(1.3, 1.65) }; f.ceinture = { couleur: un(['#7d6b4c', '#5b5342', base]) }; },
  saroual(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: accent, bas: e(0.55, 0.64), ampleur: 1.02, plis: 0.06, fente: un(['col', null]), bord: 0.02 }; f.manches = { ample: e(0.6, 0.9), longue: un([true, false]), roulee: true }; f.jambes = { couleur: un([...ECRUS, ...GRIS, ...BRUNS]), ample: 1.42, chausses: un(CUIRS) }; f.ceinture = { couleur: un([accent, '#6b4037', '#40555f']), pan: true }; },
  // Gens du désert : l'étoffe est drapée, jamais cousue
  drape(f, { un, e, base, accent }) { f.robe = { couleur: base, parement: base, bas: e(0.16, 0.34), ampleur: 1.06, plis: 0.09, fente: null, sale: 1.5 }; f.manches = { ample: 1.3 }; f.manteau = { couleur: un([...ECRUS, accent]), bas: 0.3, cote: un([1, -1]), croise: true }; f.ceinture = { couleur: '#4a3122', cuir: true }; },
};
/** Ce que l'on met sur sa tête. */
export const TETES = {
  turban(f, { e, un, tissu, accent }) { f.coiffe = { type: 'turban', couleur: tissu, accent, volume: e(0.78, 1.42), haut: e(0.8, 1.25), longueur: e(0.12, 0.42), pan: un([true, true, false]), penche: [e(-0.07, 0.07), e(-0.12, 0.12)], nouage: Math.floor(e(0, 900)) }; },
  linge(f, o) { TETES.turban(f, o); f.coiffe.pan = false; f.coiffe.volume = o.e(0.85, 1.25); f.coiffe.linge = { couleur: o.un(ECRUS), longueur: o.e(0.02, 0.09), ouvert: o.e(-0.06, 0.1), bord: o.un([null, null, o.accent]) }; },
  calotte(f, { un, tissu, accent, e }) { f.coiffe = { type: 'calotte', couleur: un([tissu, ...BRUNS, ...GRIS]), accent: un([null, accent]) }; },
  bonnet(f, { un, e }) { f.coiffe = { type: 'calotte', pointe: e(0.004, 0.019), couleur: un([...ECRUS, ...BRUNS, ...GRIS]) }; },
  foulard(f, { un, tissu }) { f.coiffe = { type: 'foulard', couleur: un([tissu, ...RARES]) }; },
  nu(f, { un }) { f.coiffe = null; f.cheveux = un(['courts', 'boucles', 'courts']); },
  rase(f, { e }) { f.coiffe = null; f.cheveux = null; f.visage.rase = e(0.25, 0.5); },
  degarni(f, { e }) { f.coiffe = null; f.cheveux = 'courts'; f.visage.calvitie = e(0.03, 0.055); },
  cheche(f, { un }) { const c = un(['#2c3648', '#a69a82', '#3f3a33', '#8c826e', '#39485a']); f.coiffe = { type: 'cheche', couleur: c, accent: c, volume: 1.1 }; },
};
/** Sortes d'hommes : [corps possibles, coupes, coiffes, part de couleur]. Une ligne répétée pèse plus. */
const SORTES = {
  homme: [['sec', 'grand', 'rond', 'large', 'moyen', 'fort', 'petit', 'voute', 'maigre', 'trapu'], ['longue', 'gilet', 'burnous', 'manteau', 'riche', 'saroual', 'longue', 'relevee', 'capuche', 'tunique'], ['linge', 'turban', 'calotte', 'bonnet', 'linge', 'nu', 'turban', 'rase', 'degarni'], 0.29],
  peuple: [['sec', 'large', 'maigre', 'petit', 'grand', 'fort', 'trapu', 'moyen'], ['tunique', 'relevee', 'saroual', 'tunique', 'capuche', 'burnous'], ['bonnet', 'nu', 'calotte', 'rase', 'turban', 'foulard'], 0.12],
  porteur: [['large', 'sec', 'trapu', 'fort', 'maigre'], ['tunique'], ['bonnet', 'nu', 'calotte', 'rase', 'foulard'], 0],
  vieux: [['voute', 'sec', 'petit', 'rond', 'maigre'], ['longue', 'burnous', 'manteau', 'riche', 'capuche'], ['linge', 'turban', 'calotte', 'degarni', 'linge'], 0.2],
  savant: [['sec', 'moyen', 'voute', 'grand', 'rond', 'fort'], ['riche', 'longue', 'burnous', 'riche'], ['linge'], 0.35],
  etudiant: [['sec', 'moyen', 'petit', 'grand', 'maigre', 'trapu'], ['longue', 'burnous', 'manteau', 'gilet'], ['calotte', 'turban', 'nu', 'calotte'], 0.32],
  nomade: [['sec', 'grand', 'maigre', 'moyen'], ['drape'], ['cheche'], 0.15],
  ado: [['sec', 'moyen'], ['tunique', 'saroual', 'longue', 'gilet'], ['nu', 'calotte', 'nu', 'rase'], 0.15],
  enfant: [['moyen', 'sec'], ['tunique', 'longue', 'saroual', 'tunique'], ['nu', 'rase', 'calotte', 'nu'], 0.25],
};
const FACONS = ['ouvert', 'croise', 'long', 'croise', 'chale', 'court', 'foulard', 'chale', 'visage'];

/** Le visage de quelqu'un qui ne pense pas à son visage : souvent avenant, parfois las, soucieux ou ébloui. */
const humeur = (r) => { const h = r(); return { sourire: h < 0.42 ? 0.1 + 0.16 * r() : h < 0.7 ? 0.05 : 0, coins: h > 0.93 ? 0.06 : 0, froncer: h > 0.72 && h < 0.86 ? 0.14 : 0, plisser: r() < 0.3 ? 0.14 : 0.04 * r() }; };

/** Port du corps au repos et tempo : lus par poses.js. Deux inconnus n'attendent pas de la même façon. */
const MAINS_H = [0, 0, 0, 1, 1, 10, 3, 3, 3, 11, 11, 4, 9, 2, 7, 5, 6, 8, 12], MAINS_F = [0, 0, 2, 6, 7, 9, 1, 10, 11, 3, 5];
const porter = (r, femme) => ({ mains: femme ? MAINS_F[Math.floor(r() * MAINS_F.length)] : MAINS_H[Math.floor(r() * MAINS_H.length)], pied: Math.floor(r() * 5), a: r(), b: r(), c: r(), d: r(), pas: r(), tempo: 0.84 + 0.34 * r() });
/** Sous un long voile ou un burnous fermé, les mains restent dessous : ni poing à la hanche, ni main qui perce l'étoffe. */
const retenir = (f, p) => { if (f.coiffe?.type === 'voile') p.mains = { 1: 7, 6: 0, 8: 7, 9: 2, 10: 3, 11: 2, 12: 0 }[p.mains] ?? p.mains; else if (f.burnous && !f.burnous.rejete) { p.mains = { 1: 6, 5: 7, 8: 4, 10: 3, 11: 7, 12: 0 }[p.mains] ?? p.mains; p.couvert = true; } return p; };

/**
 * @param {string} sorte homme, peuple, porteur, vieux, savant, etudiant, nomade, ado, enfant, femme, vieille, fillette
 * @param {number} graine toujours la même personne pour la même graine
 * @param {object} [plus] impose : { corps, coupe, tete, age, couleur, accent, origine, fiche } ; passant : il va quelque part, les mains pleines
 */
export function habiter(sorte, graine, plus = {}) {
  const r = hasard(graine * 1.618 + 77), un = (l) => l[Math.floor(r() * l.length)], e = (a, b) => a + (b - a) * r(), femme = sorte === 'femme' || sorte === 'vieille' || sorte === 'fillette', petit = sorte === 'enfant' || sorte === 'fillette';
  const S = SORTES[sorte] || SORTES.homme, nomCorps = plus.corps ?? un(femme ? (sorte === 'vieille' ? ['courbee', 'ronde', 'menue'] : ['menue', 'fine', 'ronde', 'moyenne', 'forte']) : S[0]), K = (femme ? FEMMES : CORPS)[nomCorps] ?? CORPS.moyen, origine = plus.origine ?? origineDe(r, sorte);
  const age = plus.age ?? (petit ? 0 : sorte === 'ado' ? 0 : sorte === 'etudiant' ? e(0, 0.15) : sorte === 'vieux' || sorte === 'vieille' ? e(0.75, 1) : e(0.1, 0.68)), chenu = age > 0.72 ? 1 : age > 0.45 && r() < 0.5 ? 0.5 : 0;
  const pile = r(), f = { nom: femme ? 'femme' : sorte === 'porteur' ? 'porteur' : 'marchand', peau: peauDe(r, origine, { porteur: 1, peuple: 0.8, nomade: 1, enfant: 0.5, savant: 0, etudiant: 0.1 }[sorte] ?? 0.35), ...poilDe(r, origine, chenu, !femme), iris: un(IRIS), ...mesurer(K, e, age, sorte), tete: 1, mains: e(0.93, 1.07), main: age > 0.72 ? 'vieux' : 'adulte', burnous: null, gilet: null, manteau: null, tablier: null, foulard: null, objets: [], port: porter(r, femme) };
  let taille = e(...K.taille) - 0.03 * Math.max(0, age - 0.7) * 3; if (!petit && sorte !== 'ado') f.tete = teteDe(taille, e);
  f.visage = { forme: visageUnique(r, petit ? 'enfant' : femme ? (age > 0.7 ? 'vieille' : 'femme') : age > 0.72 ? 'vieux' : age < 0.25 ? 'jeune' : 'homme', age, { gras: petit ? 0 : f.gras, origine }), age: age * 0.9, sourcil: e(0.7, 1.45), rides: [age > 0.45 && !femme && r() < 0.5 ? 1 : 0, Math.min(0.95, 0.05 + age)], blanc: chenu === 1 ? 0.5 : chenu * 0.6, pose: true, repos: humeur(r), paupieres: e(-0.22, 0.17), calvitie: e(-0.003, 0.012) };
  const base = plus.couleur ?? (pile < 0.6 ? un(ECRUS) : pile < 0.72 ? un(BRUNS) : pile < 0.82 ? un(NOIRS) : un(GRIS)), vif = r() < (femme ? 0.55 : S[3]);
  const accent = plus.accent ?? un([...RARES, ...RARES, ...BRUNS, ...NOIRS].filter((c) => c !== base)), o = { r, un, e, base: vif && !plus.couleur ? un(RARES) : base, accent, tissu: un([...ECRUS, ...ECRUS, ...GRIS, un(RARES)]) };
  if (femme) {
    Object.assign(f, { feminin: petit ? 0 : 1, main: petit ? 'jeune' : age > 0.72 ? 'vieux' : 'femme', mains: 0.9, barbe: null }); f.visage.femme = true; f.visage.sourcil = e(0.55, 0.85); f.visage.rides = [0, age > 0.5 ? age * 0.8 : 0.04]; if (age < 0.5) f.visage.age = 0;
    f.robe = { couleur: o.base, parement: un([accent, accent, o.base]), bas: e(0.08, 0.17), ampleur: e(0.95, 1.06), plis: e(0.07, 0.095), fente: un(['longue', 'col', null, 'col']), bord: e(0.02, 0.055), devant: undefined, rayures: un([null, null, 'groupe']), rayure: accent, travers: e(-0.01, 0.01) }; if (f.robe.fente === 'longue') f.robe.devant = o.base;
    f.manches = { ample: e(0.8, 1.35), parement: un([accent, o.base]) }; f.ceinture = un([{ couleur: accent }, null, { couleur: accent, pan: false }]);
    const fa = plus.tete ?? (petit ? un(['nu', 'foulard', 'court']) : un(FACONS)), c = un([...ECRUS, ...ECRUS, ...RARES, ...NOIRS, un(RARES), un(GRIS)]);
    f.cheveux = 'longs';
    f.coiffe = fa === 'nu' ? null : fa === 'foulard' ? { type: 'foulard', couleur: c, accent: un([null, accent]) } : { type: 'voile', couleur: c, accent: un([nuancer(c), accent]), ...(fa === 'chale' || fa === 'court' ? { style: fa, bas: fa === 'chale' ? e(0.85, 1.02) : e(1.16, 1.26), recul: e(0, 0.09) } : fa === 'visage' ? { style: 'chale', bas: e(0.8, 0.95), visage: c } : { facon: fa, bas: e(0.9, 1.05) }) };
    if (!petit && r() < 0.35 && !f.coiffe?.style) f.objets = [['bijoux']];
  } else {
    const coupe = plus.coupe ?? un(S[1]), tete = plus.tete ?? un(S[2]); f.cheveux = 'courts'; TETES[tete](f, o); COUPES[coupe](f, o);
    f.barbe = age < 0.12 ? null : age > 0.72 ? un(['longue', 'pleine', 'pleine', 'courte']) : un(['courte', 'pleine', 'moustache', 'courte', 'bouc', 'pleine', 'collier', age < 0.4 ? null : 'longue', age < 0.4 ? null : 'courte']);
    if (sorte === 'nomade') f.visage.rides = [1, 0.7];
  }
  f.jambes ??= { couleur: un(['#8d8271', '#a69a82', '#6d6250']), chausses: un(CUIRS) };
  if (sorte === 'ado') { taille = e(1.42, 1.58); Object.assign(f, { corps: { ...f.corps, ans: 14, poids: 0.6 * f.corps.poids - 0.2, muscle: 0.5 * f.corps.muscle - 0.2, voute: 0.02 }, main: 'jeune', barbe: null }); grandir(f, plus.taille ?? taille, 0.03); }
  if (petit) { taille = e(1.02, 1.34); Object.assign(f, { corps: { ...f.corps, ans: 12, poids: 0.7 * f.corps.poids, muscle: -0.1, voute: 0.02 }, main: 'jeune', barbe: null }); grandir(f, plus.taille ?? taille, 0); }
  if (plus.fiche) { const { visage, ...q } = plus.fiche; Object.assign(f, q, { corps: traduire(f.corps, q) }); if (visage) Object.assign(f.visage, visage); }
  affairesDe(f, sorte, r, { age, passant: !!plus.passant });
  retenir(f, f.port);
  return { tenue: femme ? 'femme' : 'marchand', graine, taille: plus.taille ?? taille, fiche: f };
}
/** Tête et visage de son âge : la taille dit l'âge. */
function grandir(f, taille, rides) { const k = Math.round(enfance(taille) * 100) / 100; f.tete = teteEnfant(taille); Object.assign(f.visage, { jeune: 1, petit: k, rides: [0, rides], sourcil: f.visage.sourcil * (1 - 0.35 * k), calvitie: 0, paupieres: -0.2 + 0.3 * f.visage.paupieres, forme: f.visage.forme + ',enfant:' + k }); }
const nuancer = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, '0')).join('');

/** Coupe et coiffe d'une fiche, en un mot : c'est ce que l'œil reconnaît de loin. */
export function silhouette(f) {
  const c = f.coiffe, tete = !c ? (f.burnous?.capuche === 'haute' ? 'capuche' : f.cheveux === 'boucles' ? 'boucles' : 'nu') : c.type === 'voile' ? 'voile-' + (c.style ?? c.facon ?? 'ouvert') + (c.visage ? 'v' : '') : c.linge ? 'linge' : c.type + (c.pointe ? 'p' : '');
  const corps = f.burnous ? (f.burnous.rejete ? 'burnousR' : 'burnous') : f.gilet ? 'gilet' : f.manteau ? (f.manteau.croise ? 'drape' : 'manteau') : f.tablier ? 'tablier' : f.robe.releve ? 'relevee' : f.feminin ? 'femme' : (f.robe.bas ?? 0.13) > 0.42 ? (f.jambes?.nues ? 'tunique' : 'saroual') : 'robe';
  return corps + '/' + tete;
}
const lum = (h) => [1, 3, 5].map((i) => parseInt((h ?? '#808080').slice(i, i + 2), 16) / 255);
/** À quel point deux personnes diffèrent : 0 pour des jumeaux. */
export function ecart(A, B) {
  const a = A.fiche, b = B.fiche, [ca, ta] = silhouette(a).split('/'), [cb, tb] = silhouette(b).split('/'), d = (x, y) => { const p = lum(x), q = lum(y); return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]); };
  return (ca === cb ? 0 : 1) + (ta === tb ? 0 : 0.9) + 1.5 * d(a.robe.couleur, b.robe.couleur) + 1.1 * d(a.coiffe?.couleur, b.coiffe?.couleur) + 5 * Math.abs(A.taille - B.taille) + 3 * Math.abs(a.carrure * a.large - b.carrure * b.large) + 3 * Math.abs(a.ventre - b.ventre) + 0.5 * Math.abs((a.gras ?? 0) - (b.gras ?? 0)) + 1.5 * d(a.peau, b.peau) + (a.port.mains === b.port.mains ? 0 : 0.35) + (a.barbe === b.barbe ? 0 : 0.3);
}
const ecartPort = (p, q) => (p.mains === q.mains ? 0 : 1) + (p.pied === q.pied ? 0 : 0.4) + Math.abs(p.a - q.a) + Math.abs(p.b - q.b) + Math.abs(p.c - q.c) + Math.abs(p.d - q.d);
/** Parmi `essais` tirages, celui qui s'écarte le plus de tous les précédents. */
export function eloigner(vus, tirer, ecart2, essais) { let mieux = null, dm = -1; for (let k = 0; k < essais; k++) { const c = tirer(); let d = 1e9; for (const v of vus) d = Math.min(d, ecart2(c, v)); if (d > dm) { dm = d; mieux = c; } } return mieux; }
/** Tireur de gens : parmi huit inconnus, garde celui qui ressemble le moins aux `memoire` derniers. */
export function creerVariete(graine = 1, memoire = 40) {
  const vus = [], ports = [], q4 = hasard(graine * 7.3 + 5); let n = graine * 1000;
  return (sorte, plus) => {
    let mieux = null, dm = -1; for (let k = 0; k < 8; k++) { const q = habiter(sorte, ++n, plus); let d = 9; for (const v of vus) d = Math.min(d, ecart(q, v)); if (d > dm) { dm = d; mieux = q; } }
    vus.push(mieux); if (vus.length > memoire) vus.shift();
    if (!plus?.fiche?.port) { const tient = mieux.fiche.port.tient; mieux.fiche.port = eloigner(ports, () => retenir(mieux.fiche, porter(q4, !!mieux.fiche.feminin)), ecartPort, 30); if (tient) mieux.fiche.port.tient = tient; } ports.push(mieux.fiche.port); if (ports.length > memoire) ports.shift(); return mieux;
  };
}
