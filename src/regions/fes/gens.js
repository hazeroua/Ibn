/**
 * Les gens de Fès : chacun à son ouvrage, dans la rue de son métier, et trois rencontres. Métiers [H], personnes [F].
 * Rien n'est demandé au joueur : une gamine parie une datte, un maître d'œuvre compte mal, un libraire a gardé quelque chose.
 */
import { PLACES } from './boutiques.js';
import { TERRASSES } from './relief.js';
import { bord, rue } from './metiers.js';
import { gensDeLeau } from './berges.js';

const PI = Math.PI, T = Object.fromEntries(TERRASSES.map((t) => [t.id, t]));
const JOUR = [[6.8, 12.1], [13.2, 19]], LONG = [[6, 20]], SOIR = [[6, 21.5]];
/** Ce que fait un marchand quand personne n'achète. */
const OUVRAGE = { cuivre: 'marteler', fer: 'marteler', livres: 'ecrire', cuir: 'manches', laine: 'manches', soie: 'manches', babouches: 'marteler', epices: 'piece', grain: 'piece', olives: null, parfums: 'reflechir', cire: 'manches', poterie: null, bois: 'marteler' };
const METIER = { cuivre: 'Le dinandier', fer: 'Le ferronnier', livres: 'Le relieur', cuir: 'Le maroquinier', laine: 'Le marchand de laine', soie: 'Le marchand de soie', babouches: 'Le babouchier', epices: 'Le marchand d’épices', grain: 'Le grainetier', olives: 'La marchande d’olives', parfums: 'Le parfumeur', cire: 'Le cirier', poterie: 'Le potier', bois: 'Le menuisier' };

/** Postes tenus : les échoppes déjà bâties, puis les ouvrages en plein air. */
export function postes(H) {
  const L = [], ici = (id, x, z, dy = 0.03) => ({ x: T[id].x + x, z: T[id].z + z, y: T[id].y + dy }), mur = (id, s, c, d = 0.8) => { const p = bord(id, s, c, d); return { x: p.x, z: p.z, angle: p.a }; };
  // Un marchand sur trois ou quatre échoppes ; jamais deux voisins du même geste, et quelques niches vides : il revient tout de suite
  let k = 0; const par = {}; for (const p of PLACES) {
    const n = (par[p.rue] = (par[p.rue] ?? -1) + 1); if (n % 3 !== (p.rue.length % 3) || L.length > 38) continue; k++;
    const femme = p.metier === 'olives' || (p.metier === 'poterie' && k % 2), g = k % 4 === 3 ? 'somnoler' : k % 4 === 1 ? null : OUVRAGE[p.metier];
    L.push({ x: p.x, y: p.y, z: p.z, angle: p.angle ?? 0, habit: femme ? 8 + (k % 5) : k % 6 === 5 ? 28 : k % 8, siege: true, geste: g, cause: !g, nom: femme && p.metier === 'poterie' ? 'La potière' : METIER[p.metier], plages: k % 5 ? JOUR : LONG });
  }
  // Tanneurs, debout entre les cuves : ils y sont depuis l'aube
  for (const [x, z, a, h, g] of [[-6.9, -2.3, 0.4, 26, 'puiser'], [-2.2, 0, 2.2, 27, 'tirer'], [2.54, 4.6, -0.6, 26, 'puiser'], [4.9, -2.3, 1.4, 27, 'porter'], [-4.54, 6.9, 2.9, 26, 'tirer'], [7.26, 2.3, -1.9, 27, 'etendre'], [0.18, -4.6, 0.1, 15, 'puiser']]) L.push({ ...ici('tanneries', x, z, 0.64), angle: a, habit: h, geste: g, nom: 'Un tanneur', plages: [[5.6, 12.1], [13.2, 18]] });
  L.push({ ...ici('tanneries', -8, -9.6), angle: 0.3, habit: 28, siege: true, geste: 'raser', nom: 'Le maître tanneur', plages: LONG }, { ...ici('tanneries', 3.2, -9.4), angle: 0.9, habit: 20, geste: 'etendre', nom: 'Un apprenti', plages: JOUR });
  // Teinturiers, les bras de la couleur du jour
  for (const [s, c, h, g] of [[13, 1, 26, 'tirer'], [37, -1, 27, 'puiser'], [52, 1, 9, 'etendre'], [65, 1, 6, 'tirer'], [86, -1, 26, 'puiser']]) L.push({ ...mur('teinturiers', s, c, 2), angle: mur('teinturiers', s, c).angle + PI, habit: h, geste: g, nom: h === 9 ? 'Une fileuse' : 'Un teinturier', plages: JOUR });
  // Place Seffarine : on l'entend de loin
  for (const [s, c, h, g] of [[14, 1, 2, 'marteler'], [20, 1, 21, 'marteler'], [33, -1, 5, 'marteler'], [49, 1, 28, 'manches']]) L.push({ ...mur('seffarine', s, c, 1.7), habit: h, siege: true, geste: g, nom: h === 21 ? 'L’apprenti dinandier' : 'Un dinandier', plages: JOUR });
  // Le chantier du sultan
  for (const [x, z, a, h, g, dy] of [[3, 2.6, 0.2, 27, 'marteler', 0], [-7.6, 4.6, -1.5, 26, 'raser', 0], [8, -4.6, 2, 26, 'puiser', 0], [-3, 3.6, 0.4, 17, 'marteler', 0.03], [6, -10.6, 0, 27, 'marteler', 4.3], [9.4, -10.6, 0.3, 26, 'prendre', 4.3], [5, 0.2, -2.5, 15, 'tirer', 0]]) L.push({ ...ici('bou_inania', x, z, dy), angle: a, habit: h, geste: g, nom: ['Un charpentier', 'Un ouvrier', 'Un gâcheur de chaux', 'Un ciseleur de plâtre', 'Un maçon', 'Un maçon', 'Un manœuvre'][L.length % 7], plages: [[6.3, 12.1], [13.2, 17.4]] });
  // La cour de la Qarawiyyin, une ombre qui tourne avec le soleil : étudiants qui discutent, un vieux qui écoute l'eau
  for (const [x, z, a, h, s, g] of [[-9, -6, 0.8, 23, true], [-7.6, -5.2, -1.4, 24, true], [-8.4, -3.6, 2.9, 25, true], [9.5, -13, 0.3, 17, true, 'reflechir'], [11, -12, -1.4, 23, true, 'ecrire'], [3.6, -9.4, -PI / 2, 28, true, 'somnoler'], [-4.2, -14, 1, 26, false, 'balayer']]) L.push({ ...ici('qarawiyyin', x, z, 0.05), angle: a, habit: h, siege: s, geste: g, cause: !g, nom: h === 26 ? 'Le balayeur' : h === 28 ? 'Un habitué' : 'Un étudiant', plages: h === 26 ? [[6, 9], [15, 17]] : LONG });
  // Le fondouk : on y pèse, on y ment un peu
  for (const [x, z, a, h, s, g] of [[-4.4, 1.6, 1.6, 0, true], [-2.9, 2.2, -1.7, 4, true], [4.4, -3, -0.6, 29, true, 'ecrire'], [5.4, 3.6, 2.4, 14, false, 'porter'], [-5.4, -4, 0.7, 18, true, 'somnoler'], [2, 4.8, 3, 3, false, 'disputer']]) L.push({ ...ici('fondouk', x, z), angle: a, habit: h, siege: s, geste: g, cause: !g, nom: h === 29 ? 'L’écrivain du fondouk' : h === 14 ? 'Un porteur' : 'Un marchand de Tlemcen', plages: SOIR });
  // Les portes et la place des caravanes
  const garde = (x, z, a, nom = 'Un garde de la porte') => L.push({ x, z, angle: a, habit: 19, geste: 'baton', nom, toujours: true });
  garde(-235, 18.6, -PI / 2); garde(-235, 9.4, -PI / 2 + 0.2); garde(-34.4, -188, PI); garde(213, 10.4, PI / 2); garde(130, 141.5, 0.6); garde(-481, 13, PI / 2, 'Un garde du sultan'); garde(-481, 3, PI / 2 - 0.1, 'Un garde du sultan');
  for (const [x, z, a, h, s, g, nom] of [[-262.4, 0.2, 0.3, 11, 0.42, null, 'La marchande de pains'], [-270.6, 25, -0.6, 12, true, 'piece', 'La marchande de grain'], [-250.6, 32, 0.9, 4, false, 'disputer', 'Un marchand de Tlemcen'], [-251.4, 33.4, 2.6, 5, false, null, 'Son associé'], [-267, 9, 1, 18, true, 'somnoler', 'Un chamelier'], [-257, 12, -1.2, 16, false, 'jongler', 'Un gamin'], [-255.6, 11.2, -1.9, 22, false, 'applaudir', 'Une fillette'], [-259, 13.4, 2.4, 20, false, 'rire', 'Un gamin'], [-280.6, 7.4, 1.6, 28, true, null, 'Un vieux de Sijilmassa'], [-280.2, 9, 1.9, 6, true, 'manches', 'Son neveu'], [-259.4, 26.2, 2.9, 7, false, 'puiser', 'Un chamelier'], [-248.2, 21.6, -1.2, 27, false, 'porter', 'Un marchand de bois'], [-244.6, 1.4, 0.8, 9, false, null, 'Une cliente'], [-277.4, -1.6, 1.2, 29, true, 'reflechir', 'Un pèlerin en retard']]) L.push({ x, z, angle: a, habit: h, siege: s, geste: g, cause: !g, nom, plages: h >= 16 && h <= 22 && h !== 18 ? [[7.5, 12], [14, 19]] : LONG });
  // Au fil des rues : ceux qui ne vont nulle part. `prie` : il prie là où il est, à l'heure dite
  for (const [id, s, c, h, sg, g, nom, prie] of [
    ['guissa', 92, -1, 28, 0.42, null, 'Un vieux du banc'], ['guissa', 95, -1, 4, 0.42, null, 'Un autre vieux'], ['talaa_kebira', 60, 1, 26, false, 'porter', 'Un porteur', true], ['talaa_kebira', 98, -1, 10, false, null, 'Une voisine'], ['talaa_kebira', 100, -1, 8, false, null, 'Une voisine'], ['talaa_kebira', 140, 1, 15, false, 'balayer', 'Un ouvrier', true],
    ['talaa_seghira', 60, 1, 24, true, 'reflechir', 'Un joueur sans adversaire'], ['talaa_seghira', 96, -1, 12, false, 'balayer', 'Une matinale'], ['ceinture_o', 30, 1, 17, false, 'ecrire', 'Un copiste', true], ['quai_n', 44, 1, 14, false, 'porter_tete', 'Un porteur de peaux', true], ['nord', 60, 1, 13, true, 'manches', 'Une brodeuse'], ['nord', 100, -1, 16, false, 'jongler', 'Un gamin'],
    ['andalous', 30, 1, 11, 0.42, null, 'La boulangère'], ['ftouh', 60, 1, 6, false, 'disputer', 'Un muletier', true], ['rive_sud', 34, -1, 27, true, 'marteler', 'Le rhabilleur de meules'], ['jdid', 46, -1, 1, false, 'reflechir', 'Un homme pressé, arrêté', true], ['est_haute', 40, 1, 9, false, 'etendre', 'Une voisine'], ['sud', 70, 1, 20, false, 'porter', 'Le mitron'], ['khoukha', 34, 1, 18, true, 'manches', 'Un voyageur de l’est'], ['ouest', 30, 1, 5, true, 'raser', 'Un menuisier'],
    ['andalous', 13, -1, 7, false, 'balayer', 'Un marchand qui balaie son seuil'], ['andalous', 27, -1, 14, false, 'porter', 'Un porteur de grain', true], ['andalous', 36, 1, 13, false, null, 'Une acheteuse difficile'], ['talaa_kebira', 74, -1, 2, true, 'manches', 'Un tailleur'], ['guissa', 46, 1, 15, false, 'porter_tete', 'Un porteur de pain', true],
  ]) if (rue(id)) L.push({ ...mur(id, s, c, sg ? 0.55 : 0.95), habit: h, siege: sg, geste: g, cause: !g, nom, prie: !!prie, plages: h === 12 ? [[5.5, 9]] : LONG });
  // Le soir, on sort sa lampe : le guet, ceux qui rentrent, et le chaudron qui fume encore
  const TARD = [[17.4, 23.4]], GUET = [[17.8, 24], [0, 5.6]];
  for (const [id, s, c, h, sg, g, nom, plages, lampe] of [
    ['talaa_seghira', 66, -1, 26, false, null, 'Le veilleur de la descente', GUET, 1], ['talaa_seghira', 71, 1, 4, 0.42, null, 'Le marchand de pois chauds', TARD], ['talaa_seghira', 72.4, 1, 16, false, null, 'Un gamin qui a encore faim', TARD], ['talaa_seghira', 84, -1, 6, true, 'manches', 'Un tailleur en retard', TARD],
    ['talaa_kebira', 66, 1, 27, false, null, 'Le veilleur de la grande rue', GUET, 1], ['attarine', 30, -1, 5, false, null, 'Le gardien des épices', GUET, 1], ['andalous', 19, 1, 0, false, null, 'Un voisin qui ferme sa boutique', TARD, 1], ['guissa', 52, -1, 26, false, null, 'Le veilleur de Bab Guissa', GUET, 1],
  ]) if (rue(id)) L.push({ ...mur(id, s, c, sg ? 0.55 : 1), habit: h, siege: sg, geste: g, cause: !g, nom, plages, lampe });
  for (const [x, z, a, h, s, g, nom, plages, lampe] of [
    [-256.2, 21.6, 0.35, 10, false, 'puiser', 'Une femme à l’auge', LONG], [-253.4, 27.2, 2.6, 2, true, 'marteler', 'Le maréchal-ferrant', JOUR], [-265.4, 15.4, 1.9, 14, false, 'porter', 'Un porteur d’eau', JOUR], [-273.6, 11.2, 2.2, 6, false, 'tirer', 'Un chamelier qui sangle', JOUR], [-279.6, -5.8, 1.1, 12, false, 'etendre', 'Une femme des tentes', LONG],
    [-277.8, 23.4, 1.7, 18, true, null, 'Un chamelier', [[6, 23]]], [-274.6, 23.8, -1.7, 5, true, null, 'Un marchand de dattes', [[6, 23]]], [-276, 25.4, PI, 28, true, null, 'Un conteur de routes', TARD], [-262.6, 29, 1.2, 26, false, null, 'Le veilleur des ballots', GUET, 1], [-248.6, 1.4, -0.6, 27, false, 'puiser', 'Le marchand de soupe', TARD],
  ]) L.push({ x, z, angle: a, habit: h, siege: s, geste: g, cause: !g, nom, plages, lampe });
  L.push(...gensDeLeau(H)); for (const p of L) p.y ??= undefined; return L;
}

const nuit = (m) => m.ctx.temps.heure > 19 || m.ctx.temps.heure < 5.5, su = (cle, v) => (m) => (v === undefined ? !!m.souvenir(cle) : m.souvenir(cle) === v);
export const MURMURES = [
  { t: 'Il y a une tortue dans le bassin. Elle a cent ans. Je lui ai demandé, elle n’a pas dit non.', par: 'e' }, { t: 'Je garde la rue. Personne ne me l’a demandé, mais je la garde.', par: 'e' }, { t: 'Tu veux un raccourci ? Il est plus long, mais il y a des chats.', par: 'e' }, { t: 'Hier, j’ai vu passer un éléphant. Bon, un mulet. Mais très gros.', par: 'e' }, { t: 'Zahra court plus vite que tout le monde. Sauf quand il faut rentrer.', par: 'e' },
  { t: 'Mon mari dit qu’il connaît toutes les rues. On l’a retrouvé hier soir, il en cherchait une.', par: 'f' }, { t: 'Trois terrasses plus bas, elle fait sécher ses figues sous mes yeux. C’est voulu.', par: 'f' },
  { t: '« Balak ! Balak ! Le mulet ne s’arrête pas. Moi non plus. »', par: 'h' }, { t: '« Pour sortir ? Tu montes. Pour te perdre, tu fais pareil. »' }, { t: '« Mon voisin a surélevé sa terrasse. Depuis, je connais l’heure à son ombre. »' },
  { t: '« On dit que le sultan ne regarde pas les comptes de son école. Ses maçons, si. »' }, { t: '« L’eau passe chez moi avant de passer chez lui. C’est toute l’histoire de notre amitié. »' }, { t: '« Les tanneries, on s’y fait. Au bout de trente ans, on s’y fait. »' },
  { t: '« J’ai vendu le même âne deux fois. Il est revenu les deux. »', par: 'h' }, { t: '« Tu cherches la rue des Teinturiers ? Regarde le caniveau : aujourd’hui, il est rouge. »' }, { t: '« Un accent de Tunis ! Dis quelque chose. … Encore ! »' },
  { t: '« La roue du sultan tourne la nuit aussi. Ma femme dit qu’elle ronfle mieux que moi. »', par: 'h' }, { t: '« Il a plu trois jours en montagne. Rentre tes tapis : l’oued aussi le sait. »' }, { t: '« Quatre muets portent du bois, la nuit, vers les moulins. Enfin… muets : personne ne leur a parlé. »', si: nuit },
  { t: '« C’est le Tunisien qui s’est fait battre par la petite Zahra ! »', si: su('zahra', 'perdu') }, { t: '« Tu as battu Zahra ? Dors d’un œil. »', si: su('zahra', 'gagne') }, { t: '« Hammou a retrouvé sa chamelle. Il l’a raconté à tout le fondouk. Deux fois. »', si: su('hammou', 'ami') },
  { t: '« Yahya le charpentier ne compte plus tout haut, ces temps-ci. »', si: su('cedres', 'dit') }, { t: '« Des bottes de cavalier et de l’encre au pouce. Drôle de cavalier. Ou drôle d’écrivain. »', si: su('hammou', 'ami') },
];

/** Où dorment les quatre troncs manquants : contre un mur, près des moulins. */
export const CEDRES = bord('rive_est', 46, -1, 0.75);
const COURSE = [[-228.5, 13], ...['talaa_kebira', 'attarine'].flatMap((id) => rue(id).p.slice(1)).filter(([x]) => x < -40 && x > -225), [-34, -52]], BUT = { x: -34, z: -52 };

export function creerRencontresFes(ctx) {
  let m = null, zahra = null, yahya = null, idriss = null, course = 0, gagne = 0, temps = 0;

  async function courir() {
    course = 1; gagne = 0; temps = 0; zahra.geste('rire'); m.dire('Zahra', '« Jusqu’à la grande porte de la Qarawiyyin ! Une datte ! Et le cheval, ça ne compte pas ! »', zahra.humain);
    for (const [x, z] of COURSE) { if (course !== 1) return; await zahra.allerA(x, z, { vitesse: 5.1, delai: 16, arret: 0.9 }); }
    if (course !== 1) return; course = 2; const p = ctx.joueur.position; gagne = gagne || (Math.hypot(p.x - BUT.x, p.z - BUT.z) < 9 ? 0 : -1); zahra.tournerVers(p); finir();
  }
  function finir() {
    const oui = gagne >= 0; m.souvenir('zahra', oui ? 'gagne' : 'perdu'); zahra.geste(oui ? 'disputer' : 'rire');
    m.dire('Zahra', oui ? '« Tu as triché. Je ne sais pas comment, mais je trouverai. Tiens, ta datte. Il manque un bout. »' : '« Je t’ai attendu. J’ai grandi. Tu me dois une datte, le Tunisien ! »', zahra.humain);
  }
  async function parlerZahra() {
    const S = m.souvenir('zahra'); if (course === 1) return;
    if (course === 2 && S) { // au bout de la course, elle connaît tout le monde
      await m.parler(zahra, [{ qui: 'Zahra', texte: S === 'gagne' ? 'Bon. Tu cours bien, pour quelqu’un qui regarde partout.' : 'Tu cours comme un homme qui réfléchit.' }, { qui: 'Zahra', texte: 'Là, c’est la grande porte. Dedans, on ne court pas. Même moi.', choix: [
        { texte: '« Qui connaît tout le monde, ici ? »', valeur: 'qui', suite: [{ qui: 'Zahra', texte: 'Idriss, le libraire, rue des Libraires. Il ne vend rien : il écoute. Hier il a demandé si un Tunisien était passé la porte.' }] },
        { texte: '« Où va-t-on quand on veut se cacher ? »', valeur: 'cache', suite: [{ qui: 'Zahra', texte: 'Aux moulins. Ça fait tant de bruit qu’on peut y dire la vérité. Des hommes y cachent du bois, la nuit. Du bois qui sent bon.' }] }] }]); return;
    }
    if (ctx.joueur.aCheval) { m.dire('Zahra', '« Descends d’abord. Ton cheval a le droit de gagner, pas toi. »', zahra.humain); return; }
    const r = await m.parler(zahra, [{ qui: 'Zahra', texte: S ? 'Encore toi. Encore une datte ?' : 'Toi, tu ne sais pas où tu vas. Ça se voit aux pieds.', choix: [{ texte: '« Le premier à la Qarawiyyin. »', valeur: 'oui' }, { texte: '« Je sais très bien où je vais. »', valeur: 'non', suite: [{ qui: 'Zahra', texte: 'Alors c’est par là. Non, je plaisante. Si, c’est par là.' }] }] }]);
    if (r === 'oui') { zahra.teleporter(COURSE[0][0], COURSE[0][1] + 1.2, PI / 2); courir(); }
  }

  async function parlerYahya() {
    const S = m.souvenir('cedres');
    if (S === 'vu') {
      m.souvenir('cedres', 'dit');
      await m.parler(yahya, [
        { qui: 'ibn', texte: 'Tes quatre troncs. Ils sont près des moulins, sous une toile. Avec la marque du sultan.' }, { qui: 'Yahya', texte: 'Pas volés, alors. On ne vole pas pour poser à cent pas.' },
        { qui: 'ibn', texte: 'Dessous, le sol sonne creux.' }, { qui: 'Yahya', texte: '… Une école au-dessus, avec du marbre et des poètes. Et en dessous, personne ne m’a montré le plan.', choix: [
          { texte: '« Que cache le chantier du sultan ? »', valeur: 'q', suite: [{ qui: 'Yahya', texte: 'Je coupe droit, je pose droit, et je rentre dîner. Pose ta question à quelqu’un qui dort mal.' }] },
          { texte: '« Je n’ai rien vu. »', valeur: 'r', suite: [{ qui: 'Yahya', texte: 'Voilà un homme qui vivra vieux. Prends ce copeau : le cèdre éloigne les mites. Les espions, non.' }] }] }]); return;
    }
    if (S === 'dit') { m.dire('Yahya', ['« Quarante-quatre. Quarante. Je ne compte plus. »', '« Baisse la tête : le plâtre est frais, et mon caractère aussi. »'][Math.floor(Math.random() * 2)], yahya.humain); return; }
    m.souvenir('cedres', 'su');
    await m.parler(yahya, [{ qui: 'Yahya', texte: 'Ne touche pas le plâtre. Ne marche pas sur le cordeau. Bonjour.' }, { qui: 'Yahya', texte: 'Quarante-quatre cèdres sont descendus de la montagne. J’en ai posé quarante. Je sais compter jusque-là.', choix: [
      { texte: '« Et les quatre autres ? »', valeur: 'a', suite: [{ qui: 'Yahya', texte: 'Partis de nuit, par la descente, vers l’eau. J’ai demandé à l’intendant. Il m’a augmenté. Depuis, j’ai peur.' }] },
      { texte: '« C’est magnifique, ici. »', valeur: 'b', suite: [{ qui: 'Yahya', texte: 'Reviens dans un an : ce sera fini, et on ne verra plus rien du travail. Regarde maintenant. … Et si tu croises du cèdre neuf près des moulins, dis-le-moi.' }] }] }]);
  }

  async function parlerIdriss() {
    if (m.souvenir('cahier')) { m.dire('Idriss', '« Toujours blanc, ce cahier ? Il paraît que c’est la première page qui coûte cher. »', idriss.humain); return; }
    const connu = m.souvenir('hammou') === 'ami'; m.souvenir('cahier', true);
    await m.parler(idriss, [{ qui: 'Idriss', texte: 'Entre dans l’ombre, le soleil lit par-dessus l’épaule. Tu es Abd al-Rahman. Ne fais pas cette tête : tes doigts sont noirs jusqu’à la deuxième phalange.' },
      connu ? { qui: 'ibn', texte: 'Un homme me précède. De l’encre au pouce, des bottes de cavalier.' } : { qui: 'ibn', texte: 'Qui t’a parlé de moi ?' },
      { qui: 'Idriss', texte: 'Il est venu il y a trois jours. Il a payé un cahier de cent feuilles, le meilleur papier de la ville, et il l’a laissé ici. Pour toi.' }, { qui: 'Idriss', texte: 'Il est blanc. Sauf la dernière page.', choix: [
        { texte: '« Que dit-elle ? »', valeur: 'lire', suite: [{ qui: 'Idriss', texte: 'Un nombre. Quarante-quatre. J’ai cherché dans tous mes livres : ce n’est le numéro de rien.' }] },
        { texte: '« Et s’il revient ? »', valeur: 'revient', suite: [{ qui: 'Idriss', texte: 'Il n’est jamais parti. Il prend son pain au même four que moi. Je ne sais pas lequel des visages est le sien, voilà tout.' }] }] }]);
    ctx.interface.encre?.('Un cahier vide, à ton nom.', 'Le premier livre que l’on t’offre est à écrire.');
  }

  return {
    commencer(moteur) {
      m = moteur; const I = m.interactions, b = bord('ceinture_o', 40, -1, 0.9), y = T.bou_inania;
      zahra = ctx.pnj.creer({ id: 'zahra', nom: 'Zahra', tenue: 'gamin', x: -238, z: 12.4, angle: -PI / 2, options: { graine: 41, taille: 1.32 } }); I.ajouter({ id: 'zahra', pnj: 'zahra', rayon: 3, texte: 'Répondre à la gamine', si: () => course !== 1, faire: parlerZahra });
      yahya = ctx.pnj.creer({ id: 'yahya', nom: 'Yahya', tenue: 'marchand', x: y.x - 2, y: y.y + 0.04, z: y.z - 2.6, angle: PI, options: { graine: 57 } }); I.ajouter({ id: 'yahya', pnj: 'yahya', rayon: 3, texte: 'Parler au maître charpentier', faire: parlerYahya });
      idriss = ctx.pnj.creer({ id: 'idriss', nom: 'Idriss', tenue: 'savant', x: b.x, z: b.z, angle: b.a, options: { graine: 93, age: 'vieux' } }); I.ajouter({ id: 'idriss', pnj: 'idriss', rayon: 3, texte: 'Parler au libraire', faire: parlerIdriss });
      I.ajouter({ id: 'cedres', x: CEDRES.x, y: ctx.terrain.hauteur(CEDRES.x, CEDRES.z) + 0.6, z: CEDRES.z, rayon: 2.8, texte: 'Soulever la toile', si: () => !['vu', 'dit'].includes(m.souvenir('cedres')), faire: async () => { const s = m.souvenir('cedres') === 'su'; m.souvenir('cedres', 'vu'); ctx.joueur.humain?.geste?.('prendre'); m.dire('ibn', s ? '« Quatre. La marque du sultan sur chacun. … Et le sol, dessous, sonne creux. »' : '« Du cèdre neuf, quatre troncs, sous une toile sale. Quelqu’un les compte sûrement quelque part. »'); } });
    },
    maj(moteur, dt) {
      if (course !== 1) return; temps += dt; const p = ctx.joueur.position; if (!gagne && Math.hypot(p.x - BUT.x, p.z - BUT.z) < 8) { gagne = 1; ctx.interface.encre?.('Tu y es. Elle, non.'); }
      const z = zahra.position; if (Math.hypot(p.x - z.x, p.z - z.z) > 170 || temps > 150) { course = 0; zahra.teleporter(-238, 12.4, -PI / 2); } // il est parti ailleurs : elle remonte
    },
  };
}
