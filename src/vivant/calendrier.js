/**
 * Le calendrier : quel temps, quels événements chaque jour. Tout se déduit du numéro du jour : la ville vit la même semaine que le
 * joueur soit là ou non, et une partie reprise retrouve son jour.
 *
 *   ctx.jour = { numero, evenements, lancer(id) }      événement « journee » : { numero, evenements, meteo }
 * Un décor du jour s'installe et se range hors de vue ; ses gens viennent à pied. À l'appel à la prière, chacun est rendu à lui-même.
 */
import { fabriquerDecor } from '../personnages/ville/accessoires_scenes.js';
import { creerDromadaire } from '../personnages/dromadaire.js';
import { SOL as ENSEMBLES } from '../monde/decors/ensembles.js';
import { dansPlages } from '../personnages/ville/horaires.js';
import { creerHasard } from '../coeur/hasard.js';
import { EVENEMENTS, nomCommun } from './evenements_ville.js';

const SOL = 12, LOIN = 150;
/** Journées de ciel : [heure, état]. L'orage du soir passe entre deux prières et laisse le couchant briller dans la rue. */
const CIELS = {
  beau: [[0, 'clair'], [4.8, 'brume'], [8.2, 'clair'], [11.6, 'blanc'], [15.6, 'clair']],
  nuages: [[0, 'clair'], [7, 'nuages'], [12.4, 'clair'], [14, 'nuages'], [18.4, 'clair']],
  sirocco: [[0, 'clair'], [8.6, 'blanc'], [11, 'sirocco'], [18.8, 'clair']],
  voile: [[0, 'nuages'], [5, 'brume'], [9.6, 'blanc'], [13.4, 'nuages'], [17, 'clair']],
  orage_soir: [[0, 'clair'], [9.5, 'blanc'], [13.4, 'nuages'], [14.6, 'menace'], [16.35, 'orage'], [16.95, 'pluie'], [17.15, 'apres'], [20, 'clair']],
  orage_matin: [[0, 'nuages'], [6.4, 'menace'], [9.2, 'orage'], [9.95, 'pluie'], [10.2, 'apres'], [13.6, 'nuages'], [17.5, 'clair']],
};
/** La première semaine est choisie ; ensuite le sort décide, sauf les jours qui reviennent. Le jour 1 est un mardi. */
const SEMAINE = [
  ['nuages', ['charge_renversee', 'boutique_fermee', 'mur_1']], ['beau', ['grand_marche', 'mur_2']], ['orage_soir', ['puits_sec', 'mur_3', 'lampes_seuils']], ['voile', ['aumone', 'teinturiers']],
  ['beau', ['trousseau', 'noce']], ['sirocco', ['navire', 'crieur']], ['nuages', ['caravane', 'farine']],
];
const FIXES = { 1: ['grand_marche'], 2: ['lampes_seuils'], 3: ['aumone'], 4: ['trousseau', 'noce'] }, LIBRES = ['charge_renversee', 'boutique_fermee', 'puits_sec', 'teinturiers', 'navire', 'caravane', 'ble', 'farine', 'crieur'];

/** Ce qui est prévu le jour n : { ciel, evenements }. Toujours la même réponse pour le même jour. */
export function prevoir(n) {
  const s = Math.floor((n - 1) / 7), j = (((n - 1) % 7) + 7) % 7; if (s <= 0) return { ciel: SEMAINE[j][0], evenements: SEMAINE[j][1] };
  const h = creerHasard(700 + s * 13), sac = [...LIBRES]; for (let i = sac.length - 1; i > 0; i--) { const k = Math.floor(h() * (i + 1)); [sac[i], sac[k]] = [sac[k], sac[i]]; }
  const orage = [0, 2, 4, 5, 6][Math.floor(h() * 5)], ciels = []; const veille = prevoir(s * 7); let avant = veille.ciel; sac.sort((a, b) => veille.evenements.includes(a) - veille.evenements.includes(b)); // jamais deux jours de suite
  for (let k = 0; k < 7; k++) { let c = k === orage ? (h() < 0.5 ? 'orage_soir' : 'orage_matin') : null; if (!c) { const l = ['beau', 'nuages', 'sirocco', 'voile'].filter((x) => x !== avant); c = l[Math.floor(h() * l.length)]; } ciels.push(c); avant = c; }
  const mur = s % 2 ? -1 : 4, l = [...(FIXES[j] ?? [])]; if (mur >= 0 && j >= mur && j < mur + 3) l.push('mur_' + (j - mur + 1));
  for (let k = 0; k < (FIXES[j] ? 1 : 2) && l.length < 3; k++) l.push(sac[(j * 2 + k) % sac.length]);
  return { ciel: ciels[j], evenements: [...new Set(l)] };
}

export function creerCalendrier(ctx, { endroits, figurants, abris }) {
  const q = new URLSearchParams(location.search), cache = new Map(), joues = new Map(), h = creerHasard(31); if (q.has('jour')) ctx.temps.jour = Math.max(1, +q.get('jour') || 1);
  const annonce = { numero: 1, evenements: [], meteo: '' }, p = { x: 0, z: 0 }; let numero = 0, ciel = 'beau', evenements = [], heure = ctx.temps.heure, tic = 0, saut = true, etape = null, chantier = [];

  /** Devant un étal du souk, côté allée. */
  const devantEtal = (i) => { const p = abris.posts[i], est = p.cx > 30; return { x: est ? 31.75 : 28.25, y: SOL, z: p.cz + 0.35, a: est ? -Math.PI / 2 : Math.PI / 2, r: 0.8 }; };
  /** La ville s’encombre : si le mur voulu n’a plus de place, on cherche plus loin, puis un peu plus serré. */
  const contreMur = (D) => { const [x, z] = D.pres, P = D.passage ?? 1.5; return endroits.mur(x, z, D.rayon, D.l, D.p, P) ?? endroits.mur(x, z, D.rayon * 2, D.l, D.p, P) ?? endroits.mur(x, z, D.rayon * 2, D.l * 0.8, D.p * 0.8, P * 0.7) ?? endroits.mur(40, 0, 90, D.l * 0.8, D.p * 0.8, P * 0.7); };
  // ——— Décors : bâtis un par un, gardés, montrés seulement quand personne ne les voit arriver ———
  function batir(id) {
    if (cache.has(id)) return cache.get(id); const E = EVENEMENTS[id], l = [];
    for (const D of E.decors) {
      const lieu = (D.cle && cache.get(D.cle)) || (D.ou === 'etal' ? devantEtal(D.etal) : D.ou === 'mur' ? contreMur(D) : D.ou === 'travers' ? endroits.travers(D.pres[0], D.pres[1], D.rayon, D.l) : endroits.place(D.pres[0], D.pres[1], D.rayon, D.l, D.p, D.a ?? 0));
      if (!lieu) { l.push(null); continue; } if (D.cle) cache.set(D.cle, lieu);
      const objets = (D.objets ?? ENSEMBLES[D.ens].objets).map(([n, x, z, o]) => [n, x, z, o]), g = fabriquerDecor(objets, lieu); g.rotation.y = lieu.a; g.visible = false; g.name = 'jour:' + id; g.updateMatrixWorld(true); ctx.scene.add(g);
      l.push({ g, lieu, D, vise: false, la: false, solide: null });
    }
    const betes = (E.betes ?? []).map((b) => { const d = creerDromadaire({ couche: true, charge: false, graine: b.graine }); d.groupe.position.set(b.pres[0], ctx.terrain.hauteur(b.pres[0], b.pres[1]), b.pres[1]); d.groupe.rotation.y = b.a; d.groupe.visible = false; ctx.scene.add(d.groupe); return { d, x: b.pres[0], z: b.pres[1], la: false, a: b.a }; });
    const e = { id, E, decors: l, betes }; cache.set(id, e); return e;
  }
  function montrer(x, oui) {
    if (x.la === oui) return; x.la = oui; x.g.visible = oui; const { lieu, D } = x;
    if (oui && D.dur && !x.solide) { endroits.vers(lieu, 0, D.ou === 'place' ? 0 : D.p / 2, p); x.solide = ctx.collisions.ajouterBoite({ x: p.x, y: SOL, z: p.z, lx: D.l * 0.86, ly: D.dur, lz: D.p * 0.78, rotY: lieu.a, marchable: false }); } else if (!oui && x.solide) { ctx.collisions.retirer(x.solide); x.solide = null; }
  }
  const cache_ = (x) => !endroits.vu(x.lieu, x.D.l, x.D.ou === 'place' ? 0.5 : x.D.p);

  // ——— Un événement joué ———
  function jouer(id) { if (joues.has(id) || !EVENEMENTS[id]) return; const e = batir(id); joues.set(id, { ...e, gens: [], attente: h() * 2, cortege: null }); if (EVENEMENTS[id].etal !== undefined) fermerEtal(EVENEMENTS[id].etal, true); }
  function fermerEtal(i, oui) { const g = ctx.pnj.foule.vie.gens.find((x) => x.role === 'marchand' && x.poste === abris.posts[i]); api.ferme = oui ? i : -1; if (!g) return; if (oui && !g.jourPlages) { g.jourPlages = g.plages; g.plages = [0, 0]; } else if (!oui && g.jourPlages) { g.plages = g.jourPlages; g.jourPlages = null; } }
  function renvoyer(J) { for (const f of J.gens) if (f) figurants.rendre(f); J.gens.length = 0; J.cortege = null; }
  function suivre(J, dt) {
    const E = J.E, prie = !!ctx.priere?.enCours, ouvert = dansPlages(ctx.temps.heure, E.heures) && evenements.includes(J.id);
    let tout = true; for (const x of J.decors) { if (!x) continue; const oui = ouvert || (!!E.garde && evenements.includes(J.id)); if (x.la !== oui) { if (saut || cache_(x)) montrer(x, oui); else tout = false; } if (x.la) x.g.visible = Math.hypot(x.lieu.x - ctx.camera.position.x, x.lieu.z - ctx.camera.position.z) < LOIN; }
    for (const b of J.betes) if (b.la !== ouvert && (saut || !endroits.vu(b, 3, 1))) { b.la = ouvert; b.d.groupe.visible = ouvert; }
    if (E.cortege) { cortege(J, dt, ouvert && !prie); return tout; }
    const veut = ouvert && !prie && ctx.meteo.pluie < 0.2; if (!veut) { if (J.gens.length && !(ctx.meteo.pluie >= 0.2 && ouvert && !prie)) renvoyer(J); J.attente = 1 + h() * 3; return tout; }
    if (J.gens.length < E.gens.length && ((J.attente -= 0.5) < 0 || saut)) {
      do { const P = E.gens[J.gens.length], x = J.decors[P.d]; if (!x?.la) { J.gens.push(null); continue; } endroits.vers(x.lieu, P.u, P.v, p); J.gens.push(P.haut || ctx.collisions.libre(p.x, SOL + 0.06, p.z, 0.2, 1.4) ? figurants.prendre({ x: p.x, z: p.z, angle: x.lieu.a + P.a, tenue: P.tenue, assis: P.assis, gestes: P.gestes, rythme: P.rythme, haut: P.haut }, saut) : null); } while (saut && J.gens.length < E.gens.length);
      J.attente = 0.6 + h() * 2.4;
    }
    // La prière les a rendus à eux-mêmes : on en rappellera d'autres
    if (J.gens.length && !J.gens.some((f) => f && figurants.pris.get(f.g) === f)) J.gens.length = 0;
    return tout;
  }

  /** Un cortège : chacun a sa place dans la file, la file avance. */
  function cortege(J, dt, oui) {
    const C = J.E.cortege, R = ctx.pnj.foule.vie.rues;
    if (!oui) { if (J.gens.length) renvoyer(J); J.fini = false; return; } if (J.fini) return;
    if (!J.cortege) {
      const pts = [], tampon = new Int16Array(64); for (let i = 1; i < C.route.length; i++) { const n = R.chemin(R.proche(...C.route[i - 1]), R.proche(...C.route[i]), tampon); for (let k = pts.length ? 1 : 0; k < n; k++) pts.push([R.X[tampon[k]], R.Z[tampon[k]]]); }
      const cumul = [0]; for (let i = 1; i < pts.length; i++) cumul.push(cumul[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); J.cortege = { pts, cumul, s: C.n * 0.42 + 2, L: cumul[cumul.length - 1], attend: 0, places: [] };
      for (let i = 0; i < C.n; i++) J.cortege.places.push({ r: Math.floor(i / 2) * 0.86 + h() * 0.35, c: (i % 2 ? 0.62 : -0.62) + (h() - 0.5) * 0.35 });
      for (let i = 0; i < C.n; i++) { surRoute(J.cortege, J.cortege.s - J.cortege.places[i].r, J.cortege.places[i].c); J.gens.push(figurants.prendre({ x: pt.x, z: pt.z, angle: pt.a, allure: 1.7, lampe: i % 2 === 0 && i / 2 < C.lampes, tenue: i % 3 === 1 ? 'femme' : null, gestes: i < 6 ? ['applaudir', 'applaudir', 'rire'] : ['applaudir', 'parler', 'rire', null], rythme: 2.6 }, saut)); }
    }
    J.cortege.vu = J.gens.filter((f) => f && figurants.arrive(f)).length;
  }
  const pt = { x: 0, z: 0, a: 0 };
  function surRoute(K, s, cote) { let i = 1; while (i < K.pts.length - 1 && K.cumul[i] < s) i++; const a = K.pts[i - 1], b = K.pts[i], l = K.cumul[i] - K.cumul[i - 1] || 1, t = Math.max(0, Math.min(1, (s - K.cumul[i - 1]) / l)), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; pt.x = a[0] + ux * t * l + uz * cote; pt.z = a[1] + uz * t * l - ux * cote; pt.a = Math.atan2(ux, uz); return pt; }
  function avancer(J, dt) {
    const K = J.cortege; if (!K) return; const C = J.E.cortege; K.attend += dt; if (K.vu < C.n * 0.7 && K.attend < 55 && K.s < C.n * 0.42 + 2.1) return;
    K.s += C.allure * dt; if (K.s > K.L) { J.fini = true; renvoyer(J); return; }
    for (let i = 0; i < J.gens.length; i++) { const f = J.gens[i]; if (!f) continue; const g = f.g; surRoute(K, Math.max(0, K.s - K.places[i].r), K.places[i].c); if (!g.poste) continue; g.poste.x = pt.x; g.poste.z = pt.z; g.poste.angle = pt.a; f.halte.x = pt.x; f.halte.z = pt.z; }
    if ((K.tam = (K.tam ?? 0) - dt) < 0) { K.tam = 4.15; surRoute(K, K.s, 0); const c = ctx.camera.position, d = Math.hypot(pt.x - c.x, pt.z - c.z); if (d < 170) { const e = ctx.camera.matrixWorld.elements; ctx.son?.jouer?.('tambours', { volume: 0.9, distance: d, pan: Math.max(-0.8, Math.min(0.8, ((pt.x - c.x) * e[0] + (pt.z - c.z) * e[2]) / Math.max(4, d))) }); } }
  }

  // ——— Le jour et son ciel ———
  /** État du ciel à l'heure h, et ce qu'il reste d'eau par terre. */
  function auCiel(h_) { const l = CIELS[ciel]; let e = l[0][1], fin = -99; for (const [q_, n] of l) if (h_ >= q_) { e = n; if (n === 'apres') fin = q_; } return { etat: e, eau: e === 'orage' ? 0.9 : e === 'pluie' ? 0.8 : fin > 0 ? Math.max(0, 0.75 * Math.exp(-(h_ - fin) / 2.6)) : 0 }; }
  function nouveauJour(n) {
    numero = n; const P = prevoir(n); ciel = P.ciel; evenements = [...P.evenements]; if (q.has('evenement')) for (const e of q.get('evenement').split(',')) if (EVENEMENTS[e] && !evenements.includes(e)) evenements.push(e);
    if (api.ferme >= 0 && !evenements.includes('boutique_fermee')) fermerTous();
    // Ce qui s'est passé hier et avant-hier reste dans les conversations, vu ou non
    const F = ctx.recit?.etat?.faits; if (F) { for (const k in F) if (/^(hier|auj)_/.test(k)) delete F[k]; for (const e of n > 1 ? prevoir(n - 1).evenements : []) F['hier_' + nomCommun(e)] = 1; if (n > 1 && /orage/.test(prevoir(n - 1).ciel)) F.hier_orage = 1; for (const e of evenements) F['auj_' + nomCommun(e)] = 1; }
    chantier = [...evenements]; annonce.numero = n; annonce.evenements = evenements; annonce.meteo = ciel; ctx.evenements.emettre('journee', annonce);
  }
  function fermerTous() { for (const g of ctx.pnj.foule.vie.gens) if (g.jourPlages) { g.plages = g.jourPlages; g.jourPlages = null; } api.ferme = -1; }

  const api = {
    ferme: -1, joues, prevoir, evenementsConnus: Object.keys(EVENEMENTS),
    get numero() { return numero; }, get evenements() { return evenements; }, get ciel() { return ciel; },
    /** Fait arriver un événement aujourd'hui ; il garde ses heures. */
    lancer(id) { if (!EVENEMENTS[id]) return false; if (!evenements.includes(id)) evenements.push(id); jouer(id); return true; },
    maj(dt) {
      const h_ = ctx.temps.heure, d = Math.abs(h_ - heure); if ((d > 0.2 && d < 23.8) || (ctx.temps.jour !== numero && d < 23 && d > 0.05)) saut = true; heure = h_;
      if (ctx.temps.jour !== numero) nouveauJour(ctx.temps.jour);
      for (const J of joues.values()) { avancer(J, dt); for (const b of J.betes) if (b.la) { const c = ctx.camera.position, l = Math.hypot(b.x - c.x, b.z - c.z); b.d.groupe.visible = l < 170; if (l < 170) b.d.maj(dt, REPOS); } }
      if ((tic -= dt) > 0 && !saut) return; tic = 0.5;
      const c = auCiel(h_); if (saut) { ctx.meteo.poser(c.etat, c.eau); etape = c.etat; } else if (c.etat !== etape) { etape = c.etat; ctx.meteo.viser(c.etat); }
      if (chantier.length) { if (saut) { for (const e of chantier) jouer(e); chantier = []; } else jouer(chantier.shift()); }
      for (const [id, J] of joues) { const range = suivre(J, 0.5); if (!evenements.includes(id) && range) { renvoyer(J); joues.delete(id); } }
      saut = false;
    },
  };
  const REPOS = { vitesse: 0, auSol: true };
  return (ctx.jour = api);
}
