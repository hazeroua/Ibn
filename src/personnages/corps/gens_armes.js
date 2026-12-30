// Gens d'armes : deux armées, jamais un uniforme.
// Celle du sultan de Fès, en 1347 : fantassins en cotte, archers en cuir, cavaliers berbères en burnous, Arabes en étoffe drapée. [H] pour le mélange, [P] pour l'habit.
// Celle de Tamerlan devant Damas, en 1401 : bonnets de feutre, longues robes ouvertes devant, bottes, pelisses contre la neige. [P]
import { hasard } from './maths.js';
import { habiter, visageUnique } from './variete.js';
import { CORPS, mesurer, origineDe, peauDe, poilDe, teteDe, traduire } from './gabarits.js';

const FER = '#5d5f62', TERNES = ['#7d725b', '#6d5f4a', '#83765f', '#665c4e', '#75654c', '#8a7d66'], SOMBRES = ['#45302c', '#3a3f45', '#4d4632', '#3b2c25', '#52403a', '#434b48'], BOTTES = ['#38251a', '#2c1f18', '#4a3524'];

/** Ce qui distingue deux soldats d'une même armée : le corps, le visage, l'âge, la façon d'attendre. */
function incarner(t, r, un) {
  const e = (a, b) => a + (b - a) * r(), age = e(0.08, 0.8), gris = age > 0.62, origine = origineDe(r, 'soldat'), taille = e(1.6, 1.87);
  Object.assign(t, { taille, ...mesurer(CORPS[un(['sec', 'large', 'moyen', 'trapu', 'large', 'grand', 'maigre', 'fort'])], e, age, 'soldat'), tete: teteDe(taille, e), peau: peauDe(r, origine, 0.8), ...poilDe(r, origine, gris ? 1 : 0, false) });
  t.barbe = un(gris ? ['pleine', 'courte', 'pleine'] : ['courte', 'pleine', 'moustache', 'bouc', age < 0.25 ? null : 'courte']);
  t.visage = { ...t.visage, forme: visageUnique(r, gris ? 'vieux' : age < 0.25 ? 'jeune' : 'homme', age, { gras: t.gras, origine }), age: age * 0.9, sourcil: e(0.8, 1.45), rides: [age > 0.3 ? 1 : 0, 0.15 + age * 0.8], blanc: gris ? 0.5 : 0.04, repos: { froncer: r() < 0.4 ? 0.12 : 0 } };
  t.port = { mains: 0, pied: Math.floor(r() * 5), a: r(), b: r(), c: r(), d: r(), pas: r(), tempo: e(0.86, 1.14) };
  return e;
}
/** Qui tient une lance garde l'autre main libre (la gauche, a > 0,5) ; les autres attendent comme tout le monde. */
function tenir(t, r) { t.garde = t.objets.some((o) => o[0] === 'lance'); const p = t.port; if (t.garde) { p.mains = [0, 1, 4, 8][Math.floor(r() * 4)]; p.a = 0.51 + 0.49 * p.a; } else p.mains = Math.floor(r() * 9); }

/** Soldat du sultan : la graine choisit son corps de troupe. */
export function soldatDuSultan(t, r, un) {
  const e = incarner(t, r, un), clair = un(TERNES), sombre = un(SOMBRES), bottes = un(BOTTES), sorte = Math.floor(r() * 5);
  t.robe = { couleur: clair, parement: sombre, bas: e(0.34, 0.5), ampleur: 1, plis: 0.065, bord: 0.045, sale: e(1.1, 1.8), travers: e(-0.015, 0.015) };
  t.manches = { ample: e(0.42, 0.62), couleur: clair, parement: sombre }; t.ceinture = { couleur: un(['#40281c', '#54402c', '#33231a']), cuir: true };
  t.jambes = { couleur: un(['#645a45', '#554b3c', '#726650']), bottes, chausses: bottes, ample: e(1.05, 1.3) };
  const lance = ['lance', { flamme: un([sombre, '#5c4a38', undefined]), longueur: e(1.12, 1.36) }], ecu = ['bouclier', { couleur: un(['#4e3320', '#432e2b', '#3f2e22', '#5a4a34']) }], sabre = ['sabre', { fourreau: un(['#38200f', '#442f24', '#2c2623']) }];
  if (sorte < 2) { // fantassin en cotte
    t.gilet = { couleur: '#54575c', bord: un(['#5b4a2e', sombre]), bas: e(0.62, 0.8), maille: true, ferme: true }; t.coiffe = { type: 'casque', couleur: un(['#8f8572', '#6d6455', sombre]), accent: FER, pan: r() < 0.6 }; t.objets = r() < 0.6 ? [lance, ecu] : [lance];
  } else if (sorte === 2) { // archer : cuir, turban serré
    t.gilet = { couleur: un(['#4a3122', '#5a4029', '#3f2b20']), bord: '#6d5a38', bas: e(0.84, 0.95), plaques: true, ferme: true }; t.coiffe = { type: 'turban', couleur: un(['#8c826e', '#5d5b56', '#6d5641']), accent: sombre, volume: e(0.8, 1), longueur: 0.16, pan: r() < 0.5, nouage: Math.floor(e(0, 900)) }; t.objets = [sabre];
  } else if (sorte === 3) { // cavalier berbère : burnous rejeté, tête serrée dans le chèche
    t.robe.bas = e(0.2, 0.34); t.burnous = { couleur: un(['#b7ad97', '#8d8371', '#5a4636', '#3a322b']), bord: '#75664a', bas: e(0.24, 0.4), ouverture: 0.62, capuche: 'basse', rejete: r() < 0.6 }; const c = un(['#a69a82', '#3f3a33', '#8c826e', '#39485a']); t.coiffe = { type: 'cheche', couleur: c, accent: c, volume: 1.08 }; t.objets = [lance];
  } else { // Arabe des plaines : étoffe drapée
    t.robe.bas = e(0.16, 0.3); t.manches.ample = 1.1; t.manteau = { couleur: un(['#b5ab95', '#7c644a', '#6a675f', '#a69a82']), bas: 0.32, cote: un([1, -1]), croise: true }; t.coiffe = { type: 'turban', couleur: un(['#a0957f', '#86693c', '#78746b']), accent: sombre, volume: e(0.95, 1.2), longueur: 0.3, nouage: Math.floor(e(0, 900)) }; t.objets = [sabre];
  }
  tenir(t, r);
}

/** Un homme du camp de Tamerlan, prêt pour creerHumain ou creerFoule. metier : 'garde', 'homme' ou 'emir'. */
export function hommeDeTimour(graine, metier = 'homme', plus = {}) {
  const r = hasard(graine * 2.71 + 13), un = (l) => l[Math.floor(r() * l.length)], f = { visage: {}, burnous: null, gilet: null, manteau: null, objets: [] }, e = incarner(f, r, un), riche = metier === 'emir';
  const robe = un(riche ? ['#5a2f28', '#37424a', '#4d4632', '#4a3548'] : ['#5d4f3e', '#4b4236', '#6a5a46', '#3f444a', '#54493a', '#5f3f34']), dessous = un(['#7d725b', '#4a3b2e', '#6d6455']), bottes = un(BOTTES), feutre = un(['#6d6250', '#4b3b2e', '#857a66', '#3a322b']);
  f.nom = 'marchand';
  f.robe = { couleur: robe, parement: riche ? '#7d6a3f' : un([dessous, '#3b2c25']), bas: e(0.16, 0.36), ampleur: 1.05, plis: 0.065, fente: 'longue', devant: dessous, bord: riche ? 0.06 : 0.03, sale: riche ? 0.9 : 1.5 };
  f.manches = { ample: e(0.55, 0.85), couleur: robe, parement: dessous }; f.jambes = { couleur: '#3f382e', bottes, chausses: bottes, ample: 1.2 }; f.ceinture = { couleur: un(['#2e1f17', '#40281c']), cuir: true };
  f.cheveux = 'longs'; f.coiffe = un([{ type: 'calotte', pointe: e(0.03, 0.06), couleur: feutre, accent: '#2b1e16' }, { type: 'calotte', pointe: e(0.015, 0.03), couleur: feutre }, { type: 'calotte', couleur: feutre, accent: robe }]);
  if (metier === 'garde') { f.gilet = r() < 0.5 ? { couleur: '#54575c', bord: '#3b2c25', bas: e(0.68, 0.85), maille: true, ferme: true } : { couleur: '#4a3122', bord: '#6d5a38', bas: e(0.8, 0.9), plaques: true, ferme: true }; f.coiffe = { type: 'casque', couleur: feutre, accent: FER, pan: false }; f.objets = [['lance', { longueur: e(1.1, 1.35) }]]; }
  else if (riche || r() < 0.4) { f.burnous = { couleur: un(['#2f2823', '#4a3d30', '#3a3f45', '#5a4c3c']), bord: '#2e2118', bas: e(0.2, 0.45), ouverture: 0.76, capuche: false, large: 1 }; if (riche) f.fourrure = un(['#2e2118', '#4a3a2a']); }
  else if (r() < 0.5) f.gilet = { couleur: un(['#7a6a52', '#4b3b2e', '#8a7d68']), bord: '#5a4c3a', bas: e(0.82, 1) };
  if (riche) f.objets = [['sabre', { fourreau: '#1d2530' }]];
  tenir(f, r); const { taille, ...reste } = f, { fiche, ...options } = plus;
  return { tenue: 'marchand', graine, taille, ...options, fiche: { ...reste, ...fiche, corps: traduire(reste.corps, fiche ?? {}), visage: { ...f.visage, ...fiche?.visage } } };
}

/** De quoi habiller une foule qui ne donne que le nom d'une tenue : chacun reçoit son corps, sa coupe et ses couleurs. */
const PAR_TENUE = { marchand: ['homme', 'homme', 'vieux'], porteur: ['peuple', 'porteur'], nomade: ['nomade'], femme: ['femme', 'femme', 'vieille'], gamin: ['ado', 'enfant'], etudiant: ['etudiant'], savant: ['savant'] };
export function varier(tenue, graine) { const l = PAR_TENUE[tenue]; return l ? habiter(l[Math.floor(hasard(graine * 1.9 + 3)() * l.length)], 5000 + graine) : null; }
