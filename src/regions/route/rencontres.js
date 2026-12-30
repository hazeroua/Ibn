/**
 * Les gens de la route. Une seule vraie rencontre : le chamelier Hammou a perdu Lalla, sa meilleure bête ; elle est au bord de
 * la route, un quart de lieue avant. La ramener n'est jamais demandé avant qu'on l'ait vue, ni obligatoire. Tout est [F], sur fond [P].
 */
import { creerDromadaire } from '../../personnages/dromadaire.js';
import { amortir, amortirAngle } from '../../coeur/hasard.js';
import { ROUTE } from './relief.js';
import { auBord } from './scenes.js';
import { FEU } from './caravanserail.js';

/** Postes de la cour : { x, z, angle, habit, geste, siege, cause, plages }. */
export const POSTES = [
  { x: -3.7, z: 1.9, angle: 1.5, habit: 18, siege: true, cause: true, nom: 'Un muletier', toujours: true }, { x: -1.1, z: 3.9, angle: 3.1, habit: 5, siege: true, cause: true, nom: 'Un marchand de Tlemcen', toujours: true },
  { x: 1.1, z: 2.6, angle: -1.9, habit: 28, siege: true, geste: 'somnoler', nom: 'Un vieux voyageur', toujours: true }, { x: -2.4, z: -0.6, angle: 0.6, habit: 26, siege: true, geste: 'manches', nom: 'Un muletier' },
  { x: 5.9, z: -3.6, angle: -2.2, habit: 9, geste: 'puiser', nom: 'Une voyageuse', plages: [[5.5, 10.5], [15.5, 20]] }, { x: 8.0, z: 6.1, angle: 1.3, habit: 1, geste: 'ecrire', nom: 'Un marchand', plages: [[7, 19]] },
  { x: -13.3, z: -8.7, angle: 1.7, habit: 27, siege: true, geste: 'marteler', nom: 'Le bourrelier', plages: [[6.5, 19]] }, { x: 9.2, z: -8.2, angle: 1.6, habit: 20, geste: 'balayer', nom: 'Le garçon d’écurie', plages: [[6, 20]] },
  { x: -9.6, z: 20.9, angle: 0.1, habit: 11, siege: 0.42, cause: true, nom: 'La marchande de galettes', plages: [[6, 20]] }, { x: -11.8, z: 23, angle: 2.1, habit: 22, geste: 'pommeau', nom: 'Sa petite-fille', plages: [[7, 19]] },
  { x: 4.5, z: 17.9 + 1.4, angle: 0.3, habit: 19, geste: 'baton', nom: 'Le portier', toujours: true }, { x: 13, z: 25.6, angle: -2.4, habit: 14, geste: 'porter', nom: 'Un porteur', plages: [[6, 18.5]] },
  { x: -6.5, z: -10.8, angle: 0, y: 4.88, habit: 10, geste: 'etendre', nom: 'Une voyageuse', plages: [[7, 12], [14, 17]] }, { x: 2.2, z: -13.2, angle: 0.2, y: 4.88, habit: 23, cause: true, nom: 'Un étudiant de Bougie', plages: [[6, 23]] }, { x: 3.4, z: -13.1, angle: -1.2, y: 4.88, habit: 24, cause: true, nom: 'Son ami', plages: [[6, 23]] },
  { x: -17.6, z: -4.4, angle: 1.5, y: 4.88, habit: 17, siege: true, geste: 'reflechir', nom: 'Un cartographe', plages: [[16, 23]] },
];

export const MURMURES = [
  { t: '« Vingt-sept jours. Et à Fès, ils me diront que je suis en avance. »' }, { t: '« Ne dors pas près du figuier. Il a des opinions sur les gens. »' }, { t: '« Mon cousin a vu Fès une fois. Depuis, il trouve tout petit. Même lui. »' },
  { t: '« Le pont ? La crue l’a pris l’année de mon mariage. Des deux, c’est le pont que je regrette. »' }, { t: '« On était onze à Tlemcen. On est neuf. Personne n’en parle, alors j’en parle. »' }, { t: '« Celui qui ronfle dort dehors. C’est la seule loi, ici. Même un vizir l’a respectée. »' },
  { t: '« Dans la trouée, ne chante pas. Il y a toujours quelqu’un pour reprendre le refrain. »' }, { t: '« J’ai compté les bêtes trois fois. J’ai eu trois réponses. »' }, { t: '« Il paraît que le sultan bâtit une école plus belle que son palais. Les maçons, eux, veulent être payés. »' },
  { t: '« Un Tunisien ? Alors tu sauras me dire : les olives, c’était vrai ? »' }, { t: '« La nuit, si tu vois un feu là-haut, éteins le tien. »', si: (m) => m.ctx.temps.heure > 17 || m.ctx.temps.heure < 6 },
];

/** La caravane qui rentre à Tunis : elle vient à notre rencontre, sans se presser. */
function creerCaravane(ctx) {
  const N = 6, betes = [], c = { s: ROUTE.pres(-40, 60).s, parti: false }, P = ROUTE.points;
  const guide = ctx.pnj.creer({ id: 'route_guide', nom: 'Le guide', tenue: 'nomade', x: 0, z: 60, regarde: false, options: { graine: 74 } });
  for (let i = 0; i < N; i++) { const b = creerDromadaire({ graine: 11 + i * 5, charge: i % 3 !== 1, selle: i % 3 === 1, detail: 1 }); b.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); ctx.scene.add(b.groupe); betes.push({ b, retard: 0, e: { vitesse: 1.25, tourne: 0 }, x: 0, z: 0, a: 0 }); }
  /** Point de la route à l'abscisse s, à 2,7 m au sud de l'axe. */
  const ici = { x: 0, z: 0, a: 0 }; let L = null;
  function placer(s) {
    if (!L) { L = new Float32Array(P.length); for (let i = 1; i < P.length; i++) L[i] = L[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); }
    let i = 0; while (i < L.length - 2 && L[i + 1] < s) i++; const t = (s - L[i]) / (L[i + 1] - L[i]), dx = P[i + 1].x - P[i].x, dz = P[i + 1].z - P[i].z, l = Math.hypot(dx, dz);
    ici.x = P[i].x + dx * t + (dz / l) * 2.7; ici.z = P[i].z + dz * t - (dx / l) * 2.7; ici.a = Math.atan2(-dx, -dz); return ici;
  }
  let salue = false;
  return {
    guide, betes, etat: c,
    maj(dt, m) {
      if (c.s < 160) { guide.visible = false; for (const o of betes) o.b.groupe.visible = false; return; }
      const cam = ctx.camera.position, j = ctx.joueur.position; c.s -= dt * 1.25;
      const g = placer(c.s), d = Math.hypot(g.x - cam.x, g.z - cam.z); guide.position.x = g.x; guide.position.z = g.z; guide.position.y = ctx.terrain.hauteur(g.x, g.z); guide.angle = g.a; guide.rester(g.a); guide.vitesse.set(Math.sin(g.a) * 1.25, 0, Math.cos(g.a) * 1.25);
      for (let i = 0; i < N; i++) {
        const o = betes[i], q = placer(c.s + 4.6 + i * 4.9), v = d < 330; if (o.b.groupe.visible !== v) o.b.groupe.visible = v; if (!v) continue;
        o.x = q.x; o.z = q.z; o.a = amortirAngle(o.a, q.a, 3, dt); o.b.groupe.position.set(q.x, ctx.terrain.hauteur(q.x, q.z), q.z); o.b.groupe.rotation.y = o.a; o.retard += dt; const dc = Math.hypot(q.x - cam.x, q.z - cam.z); o.b.approcher?.(dc); if (dc < 60 || o.retard > 0.05) { o.b.maj(o.retard, o.e); o.retard = 0; }
      }
      if (!salue && Math.hypot(g.x - j.x, g.z - j.z) < 15) { salue = true; guide.geste('saluer'); m.dire('Le guide', '« Tunis ? Nous y serons avant les figues. Toi, garde la route à main droite, et au caravansérail, paie avant de t’asseoir ! »', guide.humain); }
    },
  };
}

export function creerRencontresRoute(ctx, betail) {
  let m = null, hammou = null, lalla = null, vieille = null, guetteur = null, caravane = null, vue = false, suit = false, rendue = false, pris = 0, tCrie = 0, parti = false;
  const etatL = { vitesse: 0, tourne: 0 }, posL = { x: 0, y: 0, z: 0, a: 0 };

  async function parlerHammou() {
    const S = m.souvenir;
    if (rendue && !S('hammou')) {
      S('hammou', 'ami');
      await m.parler(hammou, [
        { qui: 'Hammou', texte: 'Lalla ! Regarde-la. Trois jours que je l’appelle, et c’est elle qui a l’air vexée.' },
        { qui: 'ibn', texte: 'Elle m’a suivi. Je n’ai rien fait.' },
        { qui: 'Hammou', texte: 'Personne ne lui fait rien faire. C’est pour ça que je l’aime. Écoute, je paie toujours mes dettes, et vite : après, j’oublie.' },
        { qui: 'Hammou', texte: 'Il y a deux nuits, un homme a dormi ici. Bien mis, sans bagage. Il demandait à chacun s’il avait croisé un jeune Tunisien qui écrit tout ce qu’il voit.', choix: [
          { texte: '« Il a dit mon nom ? »', valeur: 'nom', suite: [{ qui: 'Hammou', texte: 'Abd al-Rahman. Comme on dit le nom de quelqu’un qu’on attend. Ou qu’on guette. À l’oreille, c’est pareil.' }] },
          { texte: '« À quoi ressemblait-il ? »', valeur: 'allure', suite: [{ qui: 'Hammou', texte: 'Une tache d’encre, là, au pouce. Et des bottes de cavalier. Choisis ce qui t’inquiète le plus.' }] },
          { texte: '« Beaucoup de gens écrivent. »', valeur: 'nier', suite: [{ qui: 'Hammou', texte: 'Pas à cheval, mon frère. Tu as de l’encre sur la crinière de ta bête.' }] },
        ] },
        { qui: 'Hammou', texte: 'Il est reparti vers Fès. Avant toi. Voilà : je ne te dois plus rien. Elle, si. Elle te doit une carotte.' },
      ]); return;
    }
    if (rendue) { m.dire('Hammou', ['« Elle mange, elle boude. Tout va bien. »', '« L’homme aux bottes ? Pas revenu. »'][Math.floor(Math.random() * 2)], hammou.humain); return; }
    if (suit) { m.dire('Hammou', '« Mais… c’est son pas, ça. C’est SON pas ! »', hammou.humain); return; }
    const r = await m.parler(hammou, [
      { qui: 'Hammou', texte: 'Tu viens de Tunis ? Tu n’aurais pas vu une chamelle grise, l’air de penser que tout est de ta faute ?', choix: vue
        ? [{ texte: '« Au bord de la route, là-bas. »', valeur: 'dit' }, { texte: '« Je peux aller la chercher. »', valeur: 'va' }]
        : [{ texte: '« Non. Elle s’appelle comment ? »', valeur: 'nom', suite: [{ qui: 'Hammou', texte: 'Lalla. Ne ris pas. Elle vient quand on ne l’appelle pas.' }] }, { texte: '« J’ouvrirai l’œil. »', valeur: 'oeil' }] },
      { qui: 'Hammou', texte: 'Elle porte tout mon sel. Et la moitié de ma bonne humeur. À l’est, vers les trois tombes, elle a cassé sa longe.' },
    ]);
    m.souvenir('hammou_demande', r ?? 'oui');
  }
  async function dormir() {
    const h = ctx.temps.heure, dt = ((5.6 - h + 24) % 24) || 24; ctx.joueur.figer(true); await ctx.interface.fondu(1, 1.4, '#120d0a');
    if (h + dt >= 24) { ctx.temps.jour += 1; ctx.evenements.emettre('jour', ctx.temps.jour); } ctx.temps.reglerHeure(5.6); ctx.atmosphere?.regler?.(); await new Promise((r) => setTimeout(r, 900));
    await ctx.interface.fondu(0, 2.2); ctx.joueur.figer(false); ctx.interface.encre?.('On a dormi en rond, le dos au feu. Quelqu’un a posé une couverture sur toi. Personne ne dira qui.');
  }

  return {
    get lalla() { return { suit, rendue, x: posL.x, z: posL.z }; },
    commencer(moteur) {
      m = moteur; const I = m.interactions; rendue = m.souvenir('hammou') === 'ami'; caravane = creerCaravane(ctx);
      hammou = ctx.pnj.creer({ id: 'hammou', nom: 'Hammou', tenue: 'nomade', x: 3.4, z: 24.6, angle: 1.1, options: { graine: 83, taille: 1.86 } }); hammou.geste('disputer');
      I.ajouter({ id: 'hammou', pnj: 'hammou', rayon: 3, texte: 'Parler au chamelier', faire: parlerHammou });
      I.ajouter({ id: 'feu', x: FEU.x, y: 126, z: FEU.z, rayon: 2.6, texte: 'S’allonger près du feu jusqu’à l’aube', si: () => ctx.temps.heure > 17 || ctx.temps.heure < 5, faire: dormir });
      I.ajouter({ id: 'puits', x: 4.4, y: 126.2, z: -4.6, rayon: 2.9, texte: 'Boire au puits', faire: async () => { ctx.joueur.humain?.geste?.('puiser'); ctx.son?.jouer?.('eclaboussure'); m.dire('ibn', ['« Froide. Avec un goût de corde. Parfait. »', '« Le premier qui a creusé ici, personne ne sait son nom. On boit chez lui. »'][Math.floor(Math.random() * 2)]); } });
      const q = auBord(655, 1, 19); posL.x = rendue ? 14.6 : q.x; posL.z = rendue ? 21.2 : q.z; posL.a = rendue ? -1 : 2.2;
      lalla = creerDromadaire({ graine: 4, couleur: '#8d8378', selle: true, detail: 2 }); lalla.groupe.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); ctx.scene.add(lalla.groupe);
      I.ajouter({ id: 'lalla', objet: { position: posL }, rayon: 4.2, texte: 'Prendre la longe', si: () => !suit && !rendue, faire: async () => { suit = true; pris = 0; ctx.son?.jouer?.('cuir'); m.dire('ibn', '« Viens. On va chercher celui qui te cherche. … Oui, toi. »'); } });
      const g = auBord(-634, -1, 9); guetteur = ctx.pnj.creer({ id: 'guetteur', nom: 'Le guetteur', tenue: 'garde', x: g.x, z: g.z, angle: g.a, options: { graine: 29 } });
      I.ajouter({ id: 'guetteur', pnj: 'guetteur', rayon: 3.4, texte: 'Parler au guetteur', faire: async () => {
        const r = await m.parler(guetteur, [{ qui: 'Le guetteur', texte: 'Cent quarante passants depuis la lune. Avec toi, cent quarante et un. Avec ton cheval, je ne sais plus : on ne m’a jamais dit si ça compte.', choix: [{ texte: '« Tu les écris ? »', valeur: 'e', suite: [{ qui: 'Le guetteur', texte: 'Des cailloux dans un pot. Un par tête. Quand le pot est plein, je sais que l’année est bonne. Quand il se remplit d’un coup, je sais que c’est une armée.' }] }, { texte: '« Le passage est sûr ? »', valeur: 's', suite: [{ qui: 'Le guetteur', texte: 'Sûr, oui. Reste à savoir de quoi. Au balcon, laisse souffler ta bête : après, ça descend jusqu’à Fès.' }] }] }]); m.souvenir('guetteur', r); } });
      const v = auBord(-1016, -1, 8.4); vieille = ctx.pnj.creer({ id: 'vieille_balcon', nom: 'La vieille aux olives', tenue: 'femme', x: v.x, z: v.z, angle: v.a, options: { graine: 66, age: 'vieux' } });
      I.ajouter({ id: 'vieille_balcon', pnj: 'vieille_balcon', rayon: 3.4, texte: 'Goûter ses olives', faire: async () => { vieille.geste('prendre'); await m.parler(vieille, [{ qui: 'La vieille aux olives', texte: 'Prends. Non, pas celles-là, celles-là sont pour les gens que je n’aime pas.' }, { qui: 'ibn', texte: 'C’est encore loin, Fès ?' }, { qui: 'La vieille aux olives', texte: 'Tu ne la verras pas. Elle se cache dans un trou, comme tout ce qui vaut cher. Écoute l’eau, et descends.' }]); m.souvenir('olives', true); } });
    },
    maj(moteur, dt) {
      if (!lalla) return; caravane.maj(dt, m); const j = ctx.joueur.position, d = Math.hypot(posL.x - j.x, posL.z - j.z), cam = ctx.camera.position;
      if (!vue && !rendue && d < 42) { vue = true; ctx.interface.encre?.('Une chamelle, seule, sellée. Sa longe est cassée net.', 'Quelqu’un doit la chercher.'); }
      if (suit) {
        pris += dt; const voulu = d > 5 ? Math.min(9.2, (d - 4) * 1.1) : 0; etatL.vitesse = amortir(etatL.vitesse, voulu, 2.2, dt); if (d > 1) { const a = Math.atan2(j.x - posL.x, j.z - posL.z), av = posL.a; if (voulu > 0.1) posL.a = amortirAngle(posL.a, a, 2.4, dt); etatL.tourne = (posL.a - av) / Math.max(dt, 1e-3); }
        posL.x += Math.sin(posL.a) * etatL.vitesse * dt; posL.z += Math.cos(posL.a) * etatL.vitesse * dt;
        if (d > 160) { suit = false; m.dire('ibn', '« Elle s’est arrêtée. Elle ne marche que si l’on fait semblant de l’attendre. »'); }
        const h = hammou.position, dh = Math.hypot(posL.x - h.x, posL.z - h.z); if (dh < 26 && (tCrie -= dt) < 0) { tCrie = 30; hammou.tournerVers(posL).geste('rire'); m.dire('Hammou', '« LALLA ! »', hammou.humain); }
        if (dh < 12) { suit = false; rendue = true; }
      } else etatL.vitesse = amortir(etatL.vitesse, 0, 3, dt);
      posL.y = ctx.terrain.hauteur(posL.x, posL.z); const dc = Math.hypot(posL.x - cam.x, posL.z - cam.z); lalla.groupe.visible = dc < 380; lalla.groupe.position.set(posL.x, posL.y, posL.z); lalla.groupe.rotation.y = posL.a; lalla.approcher?.(dc); if (dc < 300) lalla.maj(dt, etatL);
      // La route finit où commence l'autre pays
      if (!parti && !ctx.voyage.enRoute && !m.interactions.occupe && (j.x < -1500 || j.x > 1880)) {
        if (ctx.voyage.refus(true)) return; parti = true; const fes = j.x < 0; setTimeout(() => { parti = false; }, 20000); ctx.voyage.aller(fes ? 'fes' : 'ifriqiya', fes ? 'fes' : 'tunis', 'carte');
      }
    },
  };
}
