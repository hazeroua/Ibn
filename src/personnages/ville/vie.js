// La vie de la ville : chacun sort, marche, s'arrête, s'assied et rentre selon l'heure.
// Personne n'apparaît ni ne disparaît sous les yeux du joueur : on passe une porte, ou l'on est déjà hors de vue.
import { amortir, amortirAngle, ecartAngle, creerHasard } from '../../coeur/hasard.js';
import { densite, moment, dansPlages, heureDesLampes } from './horaires.js';
import { creerRues } from './rues.js';
import { PRES } from '../corps/matiere.js';
import { recenser, vetir, fiche, COULOIRS } from './habitants.js';
import { creerScenes } from './scenes.js';
import { SCENES_PLACE } from './scenes_place.js';
import { SCENES_RUES } from './scenes_rues.js';
import { creerAne, creerChat, creerChevre } from '../animaux.js';
import { creerChien } from '../campagne_betes.js';
import { creerCorps } from './corps.js';
import { creerLampions } from './lampions.js';
import { creerPublic } from './public.js';
import { creerReactions } from './reactions.js';
import { creerAttention } from '../attention.js';
import { creerLiens } from './liens.js';
import { creerSeuils } from './seuils.js';
import { creerAbsences } from './absences.js';

const ABSENT = 0, MARCHE = 1, HALTE = 2, RENTRE = 3, SORT = 4, ENTRE = 5, POSTE = 6;
const VILLE = 420, SOUK = { x: 30, z: 22 }, PLACE = { x: 34, z: -2 };
const RONDE = [[33, -4], [30, 26], [30, 86], [67, 46.4], [-49, 0], [80, -2.5], [16, 25]];

export function creerVie(ctx, rues, { fabrique, creerFoule, atelier }) {
  const alea = creerHasard(1377), R = creerRues(ctx, [...rues.filter((r) => !r.every((q) => { const x = q.x ?? q[0], z = q.z ?? q[1]; return x > 15 && x < 56 && z > -27 && z < 24; })), ...COULOIRS]), { gens, posts, aides, haltes } = recenser(), corps = creerCorps(ctx, fabrique, atelier), lampions = creerLampions(ctx.scene);
  const scenes = creerScenes(ctx, [...SCENES_PLACE, ...SCENES_RUES], { fiche, vu: R.vu, sol: (x, z) => ctx.collisions.sol(x, 12.1, z, 0.3), betes: { creerAne, creerChat, creerChevre, creerChien } }); gens.push(...scenes.gens); scenes.monter();
  const seuils = creerSeuils(ctx); gens.push(...seuils.gens);
  vetir(gens, 7); const loin = creerFoule?.(gens.map((g) => g.modele));
  if (loin) ctx.scene.add(loin.groupe); ctx.collisions.vivants[0] = corps.actifs;
  const absences = creerAbsences(ctx, gens, R);
  const reactions = creerReactions(ctx, corps); reactions.gens = gens; reactions.scenes = scenes; const attention = creerAttention(ctx, corps, scenes);
  const px = { x: 0, y: 0, z: 0 }, vx = { x: 0, y: 0, z: 0 }, entre = (a, b) => a + alea() * (b - a), parmi = (l) => l[Math.floor(alea() * l.length)];
  let heure = ctx.temps.heure, instant = moment(heure), tour = 0, tick = 0, calcul = 0, temps = 0, dehors = 0, premiere = true, parti = false;

  // Chacun a sa porte, toujours la même, plutôt près du souk et de la place.
  const portes = R.portes.filter((p) => p.centre < 105).sort((a, b) => a.centre - b.centre), refuges = R.portes.length ? portes : [];
  gens.forEach((g) => { g.chez = refuges.length ? refuges[Math.floor(alea() ** 1.4 * refuges.length)] : null; });
  for (let i = haltes.length - 1; i >= 0; i--) { const h = haltes[i]; if (!ctx.collisions.libre(h.ax ?? h.x, 12, h.az ?? h.z, 0.27, 1.6) || posts.some((p, k) => k !== h.etal && Math.hypot(p.x - h.x, p.z - h.z) < 0.6) || aides.some((p) => Math.hypot(p.x - h.x, p.z - h.z) < 0.6)) haltes.splice(i, 1); } // un pilier, un ballot, un vendeur : personne ne s'y tient
  for (const h of haltes) { h.noeud = R.proche(h.ax ?? h.x, h.az ?? h.z); h.pris = null; }
  // Un ballot occupe la place ? On se décale, vers la rue ou le long de l'étal, sans changer d'attitude.
  for (const p of [...posts, ...aides]) if (p.y === null && !p.dedans && !p.siege) { const x0 = p.x, z0 = p.z, s = Math.sign(30 - x0); boucle: for (const e of [0, 0.25, 0.5]) for (const k of [0, -0.35, 0.35, -0.8, 0.8, -1.4, 1.4, -2.8, 2.8]) if (ctx.collisions.libre(x0 + s * e, 12, z0 + k, 0.27, 1.6)) { p.x = x0 + s * e; p.z = z0 + k; break boucle; } }
  posts.push(...aides); for (const g of scenes.gens) posts.push(g.poste);
  posts.forEach((p, i) => { p.halte = { type: 'poste', x: p.x, z: p.z, ax: p.ax, az: p.ax === undefined ? undefined : p.z, angle: p.angle, noeud: R.proche(p.ax ?? p.x, p.z), pris: null, rang: i }; p.client = null; });
  const parType = { etal: haltes.filter((h) => h.type === 'etal'), banc: haltes.filter((h) => h.type === 'banc'), fontaine: haltes.filter((h) => h.type === 'fontaine'), causette: haltes.filter((h) => h.type === 'causette') };
  // Les gens d'un même cercle : on rejoint quelqu'un, on ne se plante pas seul au milieu de la place
  for (const h of parType.causette) h.cercle = parType.causette.filter((o) => o !== h && Math.hypot(o.x - h.x, o.z - h.z) < 2.1);
  const occupe = (h) => { for (const o of h.cercle) if (o.pris) return true; return false; };
  const ronde = RONDE.map(([x, z]) => R.proche(x, z));

  const voulu = (g) => g.halte?.type === 'public' || (g.plages ? dansPlages(heure, g.plages) : g.seuil < densite(heure) + (g.etat === ABSENT ? 0 : 0.03));
  function quitterHalte(g) { if (g.halte) { if (g.halte.pris === g) g.halte.pris = null; if (g.halte.etal !== undefined && posts[g.halte.etal].client === g) posts[g.halte.etal].client = null; g.halte = null; } g.assis = false; }
  function disparaitre(g) { quitterHalte(g); corps.rendre(g); g.etat = ABSENT; g.vitesse = 0; g.n = 0; g.sortie = null; }
  const placer = (g, x, z) => { g.x = x; g.z = z; g.y = ctx.collisions.sol(x, 12.1, z, 0.3); g.vitesse = 0; g.reste = 1e9; g.lent = 0; };

  /** Trace la route de g vers un point de rue ; une seule recherche par image. */
  function tracer(g, but) {
    if (but < 0 || calcul > 0) return false; calcul++;
    g.n = R.chemin(R.proche(g.x, g.z), but, g.chemin); g.k = g.n > 1 ? 1 : 0; g.reste = 1e9; g.lent = 0; return g.n > 0;
  }
  function choisirHalte(g, type) {
    const l = parType[type]; if (type === 'causette' && alea() < 0.92) { const n = l.length, d = Math.floor(alea() * n); for (let k = 0; k < n; k++) { const h = l[(d + k) % n]; if (!h.pris && occupe(h) && Math.hypot(h.x - g.x, h.z - g.z) < 60) return h; } }
    for (let k = 0; k < 7; k++) {
      const h = l[Math.floor(alea() * l.length)];
      if (h.pris || Math.hypot(h.x - g.x, h.z - g.z) > 130 || (type === 'etal' && gens[h.etal].etat !== POSTE)) continue;
      return h;
    }
    return null;
  }
  /** Un coin de rue du côté où l'on regarde : c'est là que la ville doit vivre. */
  function devant() {
    const c = ctx.camera.position, j = ctx.joueur.position, l = Math.hypot(j.x - c.x, j.z - c.z) || 1; let n = -1;
    for (let k = 0; k < 9; k++) { const r = 8 + 5 * k, q = R.auHasard(j.x + ((j.x - c.x) / l) * r, j.z + ((j.z - c.z) / l) * r, 0, 7); if (q < 0) continue; n = q; if (alea() < 0.75 && R.vu(R.X[q], 12, R.Z[q])) return q; }
    return n >= 0 ? n : R.auHasard(j.x, j.z, 0, 50);
  }
  /** Où aller maintenant ? */
  function repartir(g) {
    if (calcul > 0) return;
    quitterHalte(g); g.etat = MARCHE; g.sortie = null; let but = -1, h = null; const r = alea();
    if (g.poste) h = g.poste.halte;
    else if (g.role === 'garde') but = parmi(ronde);
    else if (g.role === 'ombre') but = R.auHasard(g.x, g.z, 50, 170);
    else if (g.role === 'eau') { if (g.plein) but = R.auHasard(SOUK.x, SOUK.z, 15, 95); else h = choisirHalte(g, 'fontaine'); g.plein = !g.plein; } else {
      const chaud = instant === 'sieste';
      if (g.voisin && r < 0.75) but = devant();
      else if (!g.voisin || r > 0.8) { const s = alea(); h = choisirHalte(g, chaud ? (s < 0.7 ? 'banc' : 'causette') : s < 0.4 ? 'etal' : s < 0.8 ? 'causette' : s < 0.91 ? 'banc' : 'fontaine'); }
      if (!h && but < 0) but = alea() < 0.55 ? R.auHasard(PLACE.x, PLACE.z, 0, 27) : R.auHasard(SOUK.x, SOUK.z, 0, 85);
    }
    if (h) { h.pris = g; g.halte = h; but = h.noeud; }
    if (!tracer(g, but)) { quitterHalte(g); g.n = 0; g.pause = 0.5; }
  }
  function rentrer(g) {
    if (calcul > 0) return;
    const levait = g.assis || (g.poste?.ax !== undefined && g.etat === POSTE), b = g.halte ?? g.poste?.halte; quitterHalte(g); g.etat = RENTRE; g.sortie = g.chez ?? null;
    if (!tracer(g, g.sortie ? g.sortie.noeud : R.auHasard(g.x, g.z, 25, 90))) g.n = 0;
    if (levait && b && b.ax !== undefined) { g.etat = SORT; g.ex = b.ax; g.ez = b.az; g.apres = RENTRE; }
  }
  function installer(g, h) {
    g.halte = h; h.pris = g; if (h.type === 'poste') { g.etat = POSTE; return; }
    if (h.etal !== undefined) posts[h.etal].client = g; g.etat = HALTE; g.duree = h.type === 'banc' ? entre(35, 90) : h.type === 'causette' ? entre(20, 55) : h.type === 'fontaine' ? entre(7, 13) : entre(10, 26); g.tGeste = entre(0.6, 3); g.assis = h.siege || false;
  }

  function apparaitre(g) {
    if (g.poste?.dedans) { if (R.vu(g.poste.x, 12, g.poste.z)) return; placer(g, g.poste.x, g.poste.z); g.angle = g.poste.angle; g.etat = POSTE; return; } // derrière son comptoir : il y était déjà quand on arrive
    if (g.role === 'balai') { if (R.vu(g.bx, 12, g.bz)) return; placer(g, g.bx, g.bz); g.etat = POSTE; return; }
    const c = ctx.camera.position;
    if (g.voisin || g.poste || g.role === 'ombre' || g.role === 'garde' || !g.chez) {
      // Un marchand arrive des rues voisines de son étal ; les autres, du quartier où se trouve le joueur
      const q = g.poste ?? c, n = R.auHasard(q.x, q.z, g.poste ? 12 : g.voisin ? 14 : 24, g.poste ? 62 : g.voisin ? 62 : 115); const m = n >= 0 ? n : R.auHasard(SOUK.x, SOUK.z, 0, 110);
      if (m < 0 || R.vu(R.X[m], 12, R.Z[m])) return; placer(g, R.X[m], R.Z[m]); g.etat = MARCHE; g.n = 0; return;
    }
    const p = g.chez;
    if (R.vu(p.x, 12, p.z)) { placer(g, p.dx, p.dz); g.y = 12; g.angle = Math.atan2(p.x - p.dx, p.z - p.dz); g.etat = SORT; g.ex = p.x; g.ez = p.z; g.apres = MARCHE; g.n = 0; } else { placer(g, p.x, p.z); g.etat = MARCHE; g.n = 0; }
  }
  const dansLesMurs = () => Math.abs(ctx.camera.position.x) < 175 && Math.abs(ctx.camera.position.z) < 155;
  /** Une fois toutes les demi-secondes : dedans ou dehors ? */
  function decider(g) {
    if (g.avec && liens.decider(g)) return;
    if (g.role === 'riverain') return; // les gens de la ruelle ont leur propre règle : seuils.js
    const oui = voulu(g);
    if (g.etat === ABSENT) { if (oui) apparaitre(g); return; }
    // Les gens du quartier sont ceux du quartier où l'on se trouve : trop loin et hors de vue, ils y reviennent.
    if (oui && g.voisin && !g.halte && g.dCam > 95 && dansLesMurs() && !R.vu(g.x, g.y, g.z)) { disparaitre(g); apparaitre(g); return; }
    if (oui) { if (g.etat === RENTRE) repartir(g); return; }
    if (g.etat === SORT || g.etat === ENTRE) return;
    if (!R.vu(g.x, g.y, g.z)) { disparaitre(g); return; }
    if (g.poste?.dedans) return;
    if (g.etat === MARCHE || g.etat === HALTE || (g.etat === POSTE && g.poste)) rentrer(g); else if (g.etat === RENTRE && !g.n) rentrer(g);
  }
  /** L'heure a sauté (nuit passée, début de partie) : la ville est posée d'un coup, comme si elle avait vécu sans nous. */
  function peupler() {
    for (const g of gens) disparaitre(g);
    seuils.peupler();
    for (const g of gens) {
      if (g.role === 'riverain' || (g.avec && liens.poser(g)) || !voulu(g)) continue;
      if (g.poste || g.role === 'balai') { placer(g, g.poste?.x ?? g.bx, g.poste?.z ?? g.bz); if (g.poste) { g.angle = g.poste.angle; g.y = g.poste.y ?? g.y; } g.etat = POSTE; continue; }
      const c = ctx.camera.position, dansLaVille = Math.abs(c.x) < 170 && Math.abs(c.z) < 150;
      if (g.role === 'passant' && !g.voisin && alea() < 0.78) {
        const h = choisirHalte(Object.assign(g, { x: SOUK.x, z: SOUK.z }), instant === 'sieste' ? 'banc' : parmi(['etal', 'etal', 'causette', 'causette', 'causette', 'causette', 'banc', 'fontaine']));
        if (h) { placer(g, h.x, h.z); g.angle = h.angle; installer(g, h); g.duree *= alea(); continue; }
      }
      if (g.role === 'garde') { placer(g, R.X[ronde[0]], R.Z[ronde[0]]); g.etat = MARCHE; g.n = 0; continue; }
      const n = g.voisin && dansLaVille ? R.auHasard(c.x, c.z, 8, 90) : (g.role === 'passant' && alea() < 0.5 ? R.auHasard(PLACE.x, PLACE.z, 0, 27) : R.auHasard(SOUK.x, SOUK.z, 0, g.role === 'ombre' ? 110 : 66));
      if (n >= 0) { placer(g, R.X[n] + entre(-0.7, 0.7), R.Z[n] + entre(-0.7, 0.7)); g.angle = alea() * 6.283; g.etat = MARCHE; g.n = 0; }
    }
  }

  /** Marche vers (bx, bz) ; renvoie la distance qui restait. */
  function marcher(g, bx, bz, dt, d, libre) {
    const dx = bx - g.x, dz = bz - g.z, l = Math.hypot(dx, dz); g.pause -= dt;
    let v = g.pause > 0 ? 0 : g.allure * attention.hate(g), cap = l > 0.02 ? Math.atan2(dx, dz) : g.angle;
    if (g.pause > 0 && g.am && attention.temps < g.am.tourne) cap = Math.atan2(g.am.tx - g.x, g.am.tz - g.z); // il s'est arrêté pour voir
    if (g.pause > 0 && g.face) cap = Math.atan2(ctx.joueur.position.x - g.x, ctx.joueur.position.z - g.z);
    if (g.ecart > 0) { g.ecart -= dt; cap = g.capEcart; v = 2.5; } else if (d < 30 && v > 0 && g.etat !== SORT && g.etat !== ENTRE) { cap = reactions.eviter(g, cap, l); if (g.gene < 0.75) v *= 0.4; }
    g.angle = amortirAngle(g.angle, cap, 6, dt); v *= Math.max(0.2, Math.cos(ecartAngle(g.angle, cap))); g.vitesse = amortir(g.vitesse, g.ecart > 0 ? v : Math.min(v, 0.35 + l * 2), g.ecart > 0 ? 11 : 5, dt);
    const s = Math.sin(g.angle) * g.vitesse, c = Math.cos(g.angle) * g.vitesse;
    if (!libre && d < 45) { px.x = g.x; px.y = g.y; px.z = g.z; vx.x = s; vx.y = -4; vx.z = c; ctx.collisions.deplacer(px, vx, dt, 0.27, 1.6); g.x = px.x; g.y = px.y; g.z = px.z; } else { g.x += s * dt; g.z += c * dt; }
    return l;
  }
  function suivreRoute(g, dt, d) {
    if (!g.n) { if (g.etat === MARCHE) { g.pause -= dt; g.vitesse = amortir(g.vitesse, 0, 6, dt); if (g.pause <= 0) repartir(g); } else g.vitesse = amortir(g.vitesse, 0, 6, dt); return; }
    let bx, bz, fin = false;
    if (g.k < g.n) {
      const b = g.chemin[g.k], a = g.chemin[Math.max(0, g.k - 1)], rx = R.X[b] - R.X[a], rz = R.Z[b] - R.Z[a], rl = Math.hypot(rx, rz) || 1;
      bx = R.X[b] + (rz / rl) * g.cote; bz = R.Z[b] - (rx / rl) * g.cote;
    } else { const h = g.halte, p = g.sortie; fin = true; bx = h ? h.ax ?? h.x : p ? p.x : g.x; bz = h ? h.az ?? h.z : p ? p.z : g.z; }
    const l = marcher(g, bx, bz, dt, d, false);
    // Bloqué : on vise le point suivant ; si rien n'y fait, on change d'avis.
    if (g.pause > 0) return;
    if (l < g.reste - 0.12) { g.reste = l; g.lent = 0; } else g.lent += dt;
    if (l < (fin ? 0.45 : 0.95) || g.lent > (fin ? 5 : 3.5)) {
      g.reste = 1e9;
      if (!fin) { g.k++; if (g.lent > 3.5 && ++g.accroc > 2) { g.accroc = 0; g.n = 0; } g.lent = 0; return; }
      g.lent = 0; g.accroc = 0; g.n = 0;
      if (g.halte && g.etat === MARCHE) installer(g, g.halte);
      else if (g.etat === RENTRE && g.sortie) { g.etat = ENTRE; g.ex = g.sortie.dx; g.ez = g.sortie.dz; } else if (g.etat === MARCHE) g.pause = g.voisin && alea() < 0.45 ? entre(5, 14) : entre(0.4, 3); // au coin de la rue, on souffle, on attend quelqu'un
    }
  }
  const PUBLIC = ['applaudir', 'rire', 'reflechir', 'montrer', 'parler'], CLIENT = ['parler', 'montrer', 'prier_non', 'parler', 'reflechir', 'prendre'], VENDEUR = ['parler', 'montrer', 'parler', 'prier_non', 'saluer'];
  const UNE_FOIS = { boucle: false }; // « parler » tourne en boucle : ici, il doit finir, sinon la conversation se fige sur lui
  /** Gestes de conversation, si un corps est là pour les faire. */
  function converser(g, dt, liste, a, b) {
    if ((g.tGeste -= dt) > 0) return; g.tGeste = entre(a, b); const H = g.corps?.humain; if (!H || H.gesteActuel) return;
    const n = parmi(liste); if (ctx.priere?.enCours && (n === 'rire' || n === 'applaudir')) return; /* de l'appel à la fin de l'office, on se tient */ H.geste(n, UNE_FOIS); if (n === 'parler' || n === 'prier_non') H.parler(true, entre(1.4, 3));
  }
  /** Revient à sa place à petits pas après s'être rangé. */
  function tenirPlace(g, x, z, dt) {
    const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz), v = Math.min(l * 5, 1.1); g.vitesse = amortir(g.vitesse, l > 0.25 ? v : 0, 8, dt);
    if (l > 1e-3) { const k = Math.min(1, (v * dt) / l); g.x += dx * k; g.z += dz * k; }
  }
  function stationner(g, dt, d) {
    if (g.ecart > 0) { marcher(g, g.x, g.z, dt, d, false); return; }
    if (g.scene) { scenes.tenir(g, dt, d, marcher, tenirPlace); return; }
    if (g.halte && public_.tient(g)) { tenirPlace(g, g.halte.x, g.halte.z, dt); return; }
    if (g.etat === POSTE) {
      if (g.role === 'balai') { tenirPlace(g, g.bx, g.bz, dt); g.angle += Math.sin(temps * 0.21 + g.bx) * 0.12 * dt; return; }
      const p = g.poste, c = p.client; tenirPlace(g, p.x, p.z, dt); g.angle = amortirAngle(g.angle, p.angle, 4, dt); if (p.y) g.y = amortir(g.y, p.y, 5, dt); g.assis = g.tGeste > 100 && p.y === null ? false : p.assis ?? p.siege; // l'appel à la prière : on se lève
      // Ses manies, l'une après l'autre, à son propre rythme ; un client l'en tire le temps de parler
      if (p.manies && (g.tManie -= dt) <= 0) { g.tManie = entre(13, 34); g.kManie++; const k = p.manies.length + (c ? 1 : 0); g.tient = g.kManie % k < p.manies.length ? p.manies[g.kManie % k] : null; if (g.tGeste < 100) g.tGeste = entre(1, 4); }
      if (!g.tient) { if (c) converser(g, dt, VENDEUR, 2.5, 5); else converser(g, dt, ['montrer', 'parler'], 14, 30); }
      return;
    }
    const h = g.halte; if (h.type === 'seuil') { tenirPlace(g, h.x, h.z, dt); g.angle = amortirAngle(g.angle, h.angle, 5, dt); if (!h.seul && !g.tient) converser(g, dt, seuils.causer, 3, 9); return; }
    tenirPlace(g, h.x, h.z, dt); g.angle = amortirAngle(g.angle, h.angle, 5, dt); g.duree -= dt;
    if (h.type === 'etal') { converser(g, dt, CLIENT, 2.5, 5.5); if (gens[h.etal].etat !== POSTE) g.duree = 0; } else if (h.type === 'causette') converser(g, dt, h.public ? PUBLIC : CLIENT, h.public ? 6 : 3, h.public ? 18 : 8); else if (h.type === 'fontaine') converser(g, dt, ['prendre'], 1.8, 3);
    if (g.duree <= 0 && calcul === 0) { const assis = g.assis; repartir(g); if (assis) { g.etat = SORT; g.ex = h.ax; g.ez = h.az; g.apres = MARCHE; } }
  }

  /** Envoie un passant libre se joindre à l'attroupement ; sans trajet possible, il reste à ses affaires. */
  function convoquer(g, h) {
    h.noeud = R.proche(h.x, h.z); calcul = 0; quitterHalte(g); g.sortie = null; g.etat = MARCHE; g.pause = 0; if (!tracer(g, h.noeud)) { g.n = 0; return false; }
    g.halte = h; g.allure = Math.max(g.allure, 1.35); return true;
  }
  function congedier(g) { if (g.halte?.type !== 'public') return; quitterHalte(g); g.n = 0; if (g.etat === HALTE) { g.etat = MARCHE; g.pause = entre(0.5, 4); } }
  const public_ = creerPublic(ctx, { gens, convoquer, congedier });

  const liens = creerLiens(ctx, gens, { R, placer, marcher, tenirPlace, disparaitre, quitterHalte, converser, causer: CLIENT });
  seuils.brancher({ R, scenes: scenes.scenes, disparaitre, placer, rentrer, voulu });
  return {
    corps, loin, public: public_, gens, haltes, rues: R, actif: true, reactions, attention, liens, scenes, seuils, absences,
    get proches() { return corps.actifs.length; },
    get dehors() { return dehors; },
    get densite() { return densite(heure); },
    get moment() { return instant; },
    peupler,
    liberer() { loin?.liberer?.(); corps.liberer(); lampions.liberer(); scenes.liberer(); seuils.liberer(); absences.liberer(); attention.liberer(); },
    maj(dt) {
      const c = ctx.camera.position, ici = this.actif && Math.hypot(c.x, c.z) < VILLE; temps += dt; tick++;
      const h = ctx.temps.heure, saut = Math.abs(h - heure); heure = h;
      const m = moment(h); if (m !== instant) { instant = m; ctx.evenements?.emettre('ville', m); }
      corps.travailler();
      if (premiere || (saut > 0.2 && saut < 23.8)) { const t = 900; premiere = false; peupler(); absences.sauter(); if (ici) { for (const g of gens) g.dCam = g.etat ? Math.hypot(g.x - c.x, g.z - c.z) : 1e9; corps.combler(gens, t); } }
      if (loin) loin.groupe.visible = ici;
      lampions.vider();
      if (!ici) { if (!parti) { parti = true; for (const g of gens) corps.rendre(g); } lampions.maj(dt, c); return; }
      parti = false; public_.maj(dt); PRES.value = ctx.cameraJeu.prise || ctx.recit?.occupe ? 0 : 1; calcul = 0; corps.nouvelleImage(); reactions.debut(dt, temps); attention.debut(dt); scenes.maj(dt); seuils.maj(dt);
      for (let k = 0; k < 3; k++) decider(gens[tour = (tour + 1) % gens.length]);
      if (tick % 30 === 1) absences.maj();
      const nuit = heureDesLampes(h); dehors = 0;
      for (let i = 0; i < gens.length; i++) {
        const g = gens[i], dehorsG = g.etat !== ABSENT, d = dehorsG ? Math.hypot(g.x - c.x, g.z - c.z) : 1e9; g.dCam = d;
        if (dehorsG) {
          dehors++; g.retard += dt;
          const cadence = d < 45 ? 1 : d < 110 ? 3 : 8;
          if ((tick + i) % cadence === 0) {
            const pas = Math.min(0.2, g.retard); g.retard = 0;
            if (g.avec && liens.unis(g)) liens.accompagner(g, pas, d);
            else if (g.etat === MARCHE || g.etat === RENTRE) suivreRoute(g, pas, d);
            else if (g.etat === SORT || g.etat === ENTRE) { if (marcher(g, g.ex, g.ez, pas, d, true) < 0.3) { if (g.etat === ENTRE) disparaitre(g); else g.etat = g.apres; } } else stationner(g, pas, d);
          }
        }
        const vu = g.etat !== ABSENT && d < 190; corps.accorder(g, d, vu);
        const allume = nuit && g.lampe && vu;
        if (g.corps) corps.animer(g, d, dt, allume ? 'eclairer' : g.role === 'balai' ? 'balayer' : g.role === 'riverain' ? (g.etat === HALTE && g.halte === g.seuilH ? g.tient : null) : g.scene ? (g.etat === POSTE ? g.tient : null) : g.poste?.manies ? (g.etat === POSTE && g.tGeste < 100 && g.tGeste !== 9 && g.vitesse < 0.3 ? g.tient : null) : g.porte && g.etat === MARCHE ? 'porter' : (g.avec || g.suivi ? liens.geste(g) : null) ?? attention.posture(g), attention.regard(g, reactions.regard(g, d)));
        if (allume) { const q = corps.lampe(g); lampions.poser(q.x, q.y, q.z, d > 60 ? 0.8 : 1); }
        if (loin) { const f = loin.membres[i]; f.visible = vu && !g.corps; if (f.visible) { f.x = g.x; f.y = g.y; f.z = g.z; f.angle = g.angle; f.vitesse = g.vitesse; f.assis = g.assis; } }
      }
      reactions.ecarter(dt);
      lampions.maj(dt, c); loin?.maj(dt);
    },
  };
}
