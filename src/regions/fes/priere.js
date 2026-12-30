/**
 * La prière à Fès : cinq fois par jour, la Qarawiyyin se remplit par ses trois portes, prie, et se vide. Mêmes heures, mêmes gestes et
 * mêmes règles qu'à Tunis (CONCEPTION, section 11) ; rite malikite [H], personnes [F]. Aucune voix fabriquée, aucun texte affiché.
 * Tout se déduit de u, la seconde de l'office (négative avant) : on peut arriver au milieu, rien ne se dérègle.
 */
import { PRIERES, estVendredi, franchie, prochaine } from '../../personnages/priere/heures.js';
import { composerOffice, dessinOffice, horlogeSeul, gestePriereSeul } from '../../personnages/priere/office.js';
import { BANDE, CADENCE, CYCLE, creerAssemblee, creerFidelesModeles } from '../../personnages/priere/foule_priere.js';
import { HABITS_PRIERE, fidele } from '../../personnages/priere/rangs.js';
import { creerMuezzin } from '../../personnages/priere/muezzin.js';
import { creerSeuil } from '../../personnages/priere/seuil.js';
import { lirePieds, peindrePieds } from '../../personnages/priere/pieds.js';
import { MOUVEMENTS } from '../../personnages/priere/poses.js';
import { GESTES } from '../../personnages/corps/gestes.js';
import { creerHasard } from '../../coeur/hasard.js';
import { dansPlages } from '../../personnages/ville/horaires.js';
import { SALLE } from '../../monde/batiments/mosquee_plan.js';
import { TERRASSES } from './relief.js';
import { Q } from './qarawiyyin.js';

GESTES.priere_seul ??= gestePriereSeul;
/** Le héros dans le rang : la partition commune, une demi-seconde derrière l'imam. */
const suivi = { nom: 'incliner', u: 0 };
GESTES.priere_fes ??= { duree: 1e6, boucle: true, tenu: true, libre: 0.4, poser(P, u, t, f, c) { MOUVEMENTS[suivi.nom].poser(P, suivi.u, t, c); f.cligner = Math.max(f.cligner, 0.3); } };

const T = Object.fromEntries(TERRASSES.map((t) => [t.id, t])), O = T.qarawiyyin, SOL = O.y + 0.035, APPEL = 64, FIN_MUEZZIN = 40, RETOUR = 46, LENT = 0.15, VITE = 1.2, LARGE = 16.5, COUDE = 0.57;
const OFFICES = { 2: composerOffice(2), 3: composerOffice(3), 4: composerOffice(4) }, RANGS = { aube: 4, midi: 6, apres_midi: 6, coucher: 8, nuit: 5 };
const HOMMES = [1, 2, 3, 5, 6, 14, 16, 17, 18, 21, 22, 24, 25, 4, 15, 23, 7, 8, 19, 20, 28], DAMES = [9, 10, 11, 26, 27], ENFANTS = [12, 13, 29];
/** Deux rangs par nef, du mur de prière vers la cour (repère de la mosquée). */
const Z_RANG = Array.from({ length: 10 }, (_, k) => Q.cz1 + (5 - (k >> 1)) * Q.nef + (k % 2 ? 1.3 : 2.5));
/** D'où l'on vient : la rue, le passage, la porte, un pas dedans. Le nord par la cour, l'ouest et l'est par les nefs. */
const ENTREES = [
  { part: 0.5, route: [[-29, -37.4], [-5, -38], [-1.6, -32], [0, -26.4], [0, -23], [6.6, -19], [6.6, 1]] }, { part: 0.68, route: [[34, -37], [-3, -38], [-0.6, -32], [0, -26.4], [0, -23], [-6.6, -19], [-6.6, 1]] },
  { part: 0.85, route: [[-41, -29], [-39, -8], [-33.6, -2], [-29, -1]] }, { part: 1, route: [[39, -34], [41, 5], [33.4, 9.4], [29.4, 9.2]] },
];

export function creerPriereFes(ctx) {
  const r = creerHasard(859), F = [], H = ctx.terrain.hauteur, X = (x) => O.x + x, Z = (z) => O.z + z, modeles = creerFidelesModeles(HABITS_PRIERE);
  const arche = (x) => Q.x0 + (Math.min(13, Math.max(0, Math.floor((x - Q.x0) / Q.travee))) + 0.5) * Q.travee;
  function ajouter(x, z, habit, rang, o = {}) {
    const f = fidele(X(x), Z(z), habit, r, { ordre: F.length, y: SOL, rang, pas: 0, rejoint: 0, visible: false, phase: r() * 9, ...o }), v = r(), E = ENTREES.find((e) => v < e.part), a = arche(x), b = (r() - 0.5) * 0.9;
    f.ax = (r() - 0.5) * 0.08; const S = f.siege, route = S ? [[S.x, S.z], [arche(S.x), S.z], [a, z - 0.6], [x, z - 0.6], [x, z]] : [...E.route.map(([p, q], i) => [p + b * (i < 2 ? 2 : i === 3 ? 0.6 : 1), q + (i ? b * 0.4 : b)]), [a, Math.max(E.route.at(-1)[1], 1)], [a, z - 0.6], [x, z - 0.6], [x, z]];
    f.route = new Float32Array(route.flat()); f.cumul = new Float32Array(route.length); for (let i = 1; i < route.length; i++) f.cumul[i] = f.cumul[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); f.long = f.cumul[route.length - 1];
    // Les premiers rangs se remplissent d'abord ; toujours quelques-uns qui arrivent au dernier moment
    f.arrive = f.imam ? -30 : S ? -14 + r() * 4 : -92 + (Math.min(rang, 9) + r() * 1.6) * 8.4; f.fin = 5 + r() * 9 + (9 - Math.min(9, rang)) * 1.6 + (r() < 0.2 ? 12 + r() * 14 : 0) + (f.imam ? 34 : 0);
    const e = S ? [a, 1.2] : E.route.at(-1); f.seuil = { x: X(e[0] + (r() - 0.5) * 3.4), z: Z(e[1] + (S || E.part < 0.7 ? 1.9 + r() * 0.8 : (r() - 0.5) * 2)) }; F.push(f); return f;
  }
  ajouter(0, 23.55, 0, 0, { retard: 0, elan: 1, imam: true });
  // Le cercle du matin : un maître contre son pilier, neuf qui écoutent, un qui écrit, un qui dort [H : on enseigne ici depuis longtemps]
  const cercle = Array.from({ length: 9 }, (_, i) => { const a = -1.9 + i * 0.48; return { x: -8.9 + Math.sin(a) * 1.9 + (i % 3) * 0.12, z: 11.6 - Math.cos(a) * 1.5, angle: Math.atan2(-Math.sin(a), Math.cos(a)), geste: i === 3 || i === 6 ? 'ecrire' : 'ecouter', heures: [6.4, 11.6, 13.4, 15.2] }; });
  const sieges = [{ x: -8.9, z: 12.9, angle: Math.PI, geste: 'reciter', heures: [6.4, 11.6, 13.4, 15.2] }, ...cercle, { x: 13, z: 7.8, angle: 1.2, geste: 'ecrire', heures: [7, 20] }, { x: 20, z: 15.4, angle: -0.7, geste: 'dormir', heures: [12.8, 15] }, { x: 8.4, z: 15.6, angle: 0.2, geste: 'ecouter', heures: [5.6, 21] }];
  let n = 0, h = 0; for (let k = 0; k < 8; k++) for (let i = 0, m = Math.floor(LARGE / COUDE); i <= 2 * m; i++) {
    const x = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * COUDE + (r() - 0.5) * 0.08, z = Z_RANG[k] + (r() - 0.5) * 0.1; if ((k < 2 && x > -3.4 && x < -1.7) || (k > 6 && r() < 0.35) || Math.abs(x) > LARGE) continue;
    const enfant = k > 4 && i % 13 === 6, S = k === 2 && i % 4 === 1 && n < sieges.length ? sieges[n++] : null; ajouter(x, z, enfant ? ENFANTS[i % 3] : HOMMES[(h += 1 + Math.floor(r() * 4)) % HOMMES.length], k, { enfant, ...(S && { siege: S }) });
  }
  for (let k = 0; k < 2; k++) for (let i = 0; i < 17; i++) if (k === 0 || r() < 0.6) ajouter(19.5 + i * 0.6, Z_RANG[8 + k], DAMES[(i * 2 + k) % 5], 8 + k, { femme: true });

  const troupe = creerAssemblee(modeles, F, { pres: 8 }), seuil = creerSeuil(F); seuil.maillage.position.y = SOL - SALLE.sol; ctx.scene.add(troupe.groupe, seuil.maillage);
  const crieurs = [creerMuezzin(ctx, { lieu: { x: X(Q.minaret.x), y: O.y + Q.minaret.h, z: Z(Q.minaret.z) }, R: 1.7, coeur: 1.25, graine: 71 }), creerMuezzin(ctx, { lieu: { x: T.andalous.x + 13.45, y: T.andalous.y + 19, z: T.andalous.z - 10.45 }, R: 0.92, coeur: 0.68, apres: 3.4, graine: 38, robe: '#d8d0bc' }),
    ...TERRASSES.filter((t) => t.quartier).map((t, i) => creerMuezzin(ctx, { lieu: { x: t.x + (t.coin & 1 ? 1 : -1) * (t.l / 2 - 1.55), y: t.y + t.quartier, z: t.z - t.p / 2 + 1.55 }, R: 0.92, coeur: 0.68, apres: 2 + i * 1.9, graine: 90 + i * 13, robe: ['#c9b48e', '#d8d0bc', '#a8967a'][i % 3] }))];

  const M = BANDE.marche, TA = BANDE.tailleur, L = BANDE.lever, E = BANDE.ecouter; let t = 0, avantU = -1e9;
  const assis = (a, f) => (a < 2.4 ? L.fin - (Math.max(0, a) / 2.4) * (L.nb - 1) : a < 4 ? TA.debut + ((a - 2.4) / 1.6) * (TA.nb - 1) : E.debut + (((t * 0.7 + f.phase) * CADENCE) % (E.nb - 1)));
  function surRoute(f, d, retour) {
    let i = 1; while (i < f.cumul.length - 1 && d > f.cumul[i]) i++; const R = f.route, k = Math.min(1, Math.max(0, (d - f.cumul[i - 1]) / Math.max(1e-3, f.cumul[i] - f.cumul[i - 1]))), a = R[2 * i - 2], b = R[2 * i - 1], x = a + (R[2 * i] - a) * k, z = b + (R[2 * i + 1] - b) * k;
    f.x = X(x); f.z = Z(z); f.pieds = z > 1.6 || Math.abs(x) > 17 && Math.abs(x) < 30.5; f.y = Math.abs(x) < 31 && z > -25 ? SOL : H(f.x, f.z); f.angle = Math.atan2(R[2 * i] - a, R[2 * i + 1] - b) + (retour ? Math.PI : 0); f.dessin = M.debut + ((d / (CYCLE * 1.15 * f.taille)) % 1) * (M.nb - 1);
  }
  function enPlace(f, x, z, angle) { f.x = x; f.z = z; f.y = SOL; f.angle = angle; f.pieds = true; }
  function siege(f, S) { enPlace(f, X(S.x), Z(S.z), S.angle); const B = BANDE[S.geste], q = B.nb - 1, u = ((t * 0.7 + f.phase) * CADENCE) % (2 * q); f.dessin = B.debut + (S.geste === 'ecrire' || S.geste === 'reciter' ? u % q : u < q ? u : 2 * q - u); }
  function poser(f, u, office, rangs, heure) {
    const arrive = veille && f.rang < RANGS.nuit && !f.imam && !f.femme ? -1e5 : f.arrive, S = f.siege, reste = S && dansPlages(heure, S.heures), vient = office && (f.imam || (f.femme ? f.rang - 8 < rangs / 4 : f.rang < rangs)) && (!S || reste), dep = arrive - f.long / VITE;
    if (!vient || u < dep) { f.visible = !!reste; if (reste) siege(f, S); return; }
    f.visible = true; if (u < arrive) { surRoute(f, (u - dep) * VITE, false); return; }
    const fin = office.duree + f.fin + (reste_ && arrive > -1e4 && f.rang < RANGS.nuit && !f.imam && !f.femme ? 1e5 : 0), parti = (u - fin) * VITE; if (parti > 0) { if (parti >= f.long) { f.visible = !!reste; if (reste) siege(f, S); return; } surRoute(f, f.long - parti, true); return; }
    enPlace(f, f.px, f.pz, f.ax); if (u < 0) { const a = Math.min(u - arrive, -7 - (f.phase % 2) - u); f.dessin = a > 0 && arrive < -16 ? assis(a, f) : BANDE.incliner.debut; return; }
    if (u < office.duree) { f.dessin = dessinOffice(office, f, u); return; } const q = u - office.duree, d = fin - u; f.dessin = d < 4 ? assis(d, f) : q < 1.6 ? TA.debut + (q / 1.6) * (TA.nb - 1) : assis(9, f);
  }

  /** Du coucher du soleil à la nuit, les premiers rangs ne rentrent pas : ils attendent assis. `reste_` : fin du coucher ; `veille` : nuit. */
  let veille = false, reste_ = false;
  let etape = 'attente', s = 0, heure = ctx.temps.heure, due = null, partition = null, horloge = 0, premiere = true, maillage = null, nus = false, rang = null, tPrie = 0, branche = false, possible = false;
  const lus = new WeakMap(), avant = { x: 1e6, z: 0 }, annonce = { etape: '', nom: '' }, dire = (e, nom) => { annonce.etape = e; annonce.nom = nom; ctx.evenements?.emettre('priere', annonce); };
  const occupee = () => !!ctx.sceneActive || !!ctx.recit?.occupe || !!ctx.voyage?.enRoute, dansSalle = (p, m = 0) => { const x = p.x - O.x, z = p.z - O.z; return Math.abs(x) < 31 + m && z > Q.z0 - m && z < Q.z1 + m && p.y > O.y - 2 && p.y < O.y + 4.5; };
  /** Dans la rue, on ne voit les fidèles qu'en passant devant une porte. */
  const SEUILS = [[-31, -44], [-65, -17], [3, -7]], devantPorte = (c) => { for (let i = 0; i < 3; i++) if (Math.hypot(c.x - SEUILS[i][0], c.z - SEUILS[i][1]) < 13) return true; return false; };
  const surNatte = (p) => { const x = Math.abs(p.x - O.x), z = p.z - O.z; return dansSalle(p) && (z > Q.cz1 + 0.3 || x > Q.cx + 0.3 || z < Q.cz0 - 0.3); };
  function ralentir(oui) { const j = ctx.joueur.position, ici = oui && Math.hypot(j.x, j.z) < 240; if (ici) { if (ctx.temps.vitesse === 1) ctx.temps.vitesse = LENT; } else if (ctx.temps.vitesse === LENT) ctx.temps.vitesse = 1; }
  function appeler(p) { due = null; etape = api.moment = 'appel'; s = 0; api.enCours = true; api.nom = p.nom; for (const c of crieurs) c.commencer(); dire('appel', p.nom); }
  function commencer() { const p = PRIERES.find((q) => q.nom === api.nom); etape = api.moment = 'office'; s = 0; partition = OFFICES[dansSalle(ctx.joueur.position, 6) ? p.unites : Math.min(2, p.unites)]; horlogeSeul.t = 0; dire('debut', api.nom); }

  /** Une place au bout du dernier rang, du côté où l'on se trouve. */
  const place = () => { const k = Math.max(0, api.rangs - 1), c = ctx.joueur.position.x < O.x ? -1 : 1; let bout = 0; for (const f of F) if (f.rang === k && !f.femme && !f.imam && c * (f.px - O.x) > bout) bout = c * (f.px - O.x); return { x: X(c * (bout + COUDE)), z: Z(Z_RANG[k]) }; };
  async function rejoindre() {
    const J = ctx.joueur, p = place(); await ctx.interface.fondu?.(1, 0.6, '#120d0a'); if (etape === 'attente') { await ctx.interface.fondu?.(0, 0.6); return; }
    J.teleporter(p.x, p.z, 0, SOL); J.figer(true); J.humain.geste('priere_fes', { boucle: true }); rang = { pas: 0 }; tPrie = 0; ctx.cameraJeu?.recentrer?.(0); await ctx.interface.fondu?.(0, 0.9);
    return new Promise((ok) => { rang && (rang.fin = ok); if (!rang) ok(); });
  }
  function quitter() { const f = rang?.fin; rang = null; ctx.joueur.humain.geste(null); ctx.joueur.figer(false); f?.(); }
  function suivre(dt) {
    tPrie += dt; const e = ctx.entrees; if ((tPrie > 1.2 && Math.hypot(e.avant, e.cote) > 0.3) || etape === 'attente' || (etape === 'retour' && s > 6)) { quitter(); return; }
    if (etape !== 'office') { suivi.nom = etape === 'retour' ? 'asseoir' : 'incliner'; suivi.u = etape === 'retour' ? 1 : 0; return; }
    const P = partition.pas, u = s - 0.45; while (rang.pas + 1 < P.length && u >= P[rang.pas + 1].a) rang.pas++; suivi.nom = P[rang.pas].nom; suivi.u = Math.min(1, Math.max(0, (u - P[rang.pas].a) / P[rang.pas].duree));
  }
  /** Dedans : ni course, ni saut, ni monture, ni passage devant quelqu'un qui prie. Pieds nus sur les nattes. */
  function garder() {
    const J = ctx.joueur, p = J.position, e = ctx.entrees; if (dansSalle(p, 0.3) && Math.hypot(p.x - avant.x, p.z - avant.z) < 4) {
      if (J.aCheval) { p.x = avant.x; p.z = avant.z; ctx.cheval.position.x = p.x; ctx.cheval.position.z = p.z; } else { e.saut = e.courir = false; const z0 = Z(Z_RANG[Math.max(0, api.rangs - 1)]) - 0.5; if (etape === 'office' && !rang && p.z > z0 && avant.z <= z0 && Math.abs(p.x - O.x) < LARGE + 1) p.z = avant.z; }
    }
    avant.x = p.x; avant.z = p.z; const oui = !J.aCheval && surNatte(p); if (oui === nus) return; nus = oui; api.halo = oui ? 0 : 1; seuil.heros(oui ? { x: p.x, z: p.z - 0.5, a: 0.3 } : null);
    J.humain.groupe.traverse((o) => { if (!maillage && o.isSkinnedMesh) maillage = o; }); if (!maillage) return; const g = maillage.geometry; let v = lus.get(g); if (v === undefined) lus.set(g, (v = lirePieds(g))); peindrePieds(g, v, nus);
  }

  const api = {
    halo: 1, moment: null, enCours: false, nom: null, prochaine: prochaine(heure), lieu: { x: O.x, y: O.y, z: O.z, rayon: 45 }, heures: PRIERES, rangs: 0, fideles: F, troupe, crieurs, get etape() { return etape; }, get seconde() { return s; }, get partition() { return partition; }, occupee,
    allonger() {}, declencher(nom) { const p = PRIERES.find((q) => q.nom === nom); if (p && etape === 'attente') appeler(p); return !!p; },
    maj(dt) {
      const h1 = ctx.temps.heure, saut = Math.abs(h1 - heure) > 0.5 && Math.abs(h1 - heure) < 23.5; if (!premiere && !saut) { const p = franchie(heure, h1); if (p) due = p; } premiere = false; heure = h1; if (due && etape === 'attente' && !occupee()) appeler(due); s += dt; t += dt;
      if (etape === 'appel') { if (s >= FIN_MUEZZIN && s - dt < FIN_MUEZZIN) for (const c of crieurs) c.finir(); if (s >= APPEL) commencer(); } else if (etape === 'office') { horlogeSeul.t = s; if (s >= partition.duree) { etape = api.moment = 'retour'; s = 0; dire('fin', api.nom); } } else if (etape === 'retour') { if (s > RETOUR && api.enCours) { api.enCours = false; api.moment = null; } if (s > RETOUR + 66) { etape = 'attente'; api.nom = null; partition = null; } } // la ville reprend, les derniers sortent encore
      const p = etape === 'attente' ? (api.prochaine = prochaine(h1)) : PRIERES.find((q) => q.nom === api.nom), reste = ((p.heure - h1 + 24) % 24) * 60;
      const u = etape === 'attente' ? -(reste + APPEL) : etape === 'appel' ? s - APPEL : etape === 'office' ? s : partition.duree + s, office = etape === 'attente' ? (reste < 110 || p.nom === 'nuit' ? OFFICES[2] : null) : partition ?? OFFICES[2]; veille = p.nom === 'nuit'; reste_ = p.nom === 'coucher'; api.rangs = p.nom === 'midi' && estVendredi(ctx.temps.jour) ? 8 : RANGS[p.nom];
      if ((horloge -= dt) < 0) { horloge = 0.5; ralentir(etape === 'appel' || etape === 'office'); possible = !rang && !ctx.joueur.aCheval && surNatte(ctx.joueur.position) && (etape === 'appel' && s > 20 || etape === 'office' && s < 6); }
      if (!branche && ctx.recit?.moteur?.interactions) { branche = true; ctx.recit.moteur.interactions.ajouter({ id: 'priere_fes', objet: ctx.joueur, rayon: 1, texte: 'Prier avec eux', si: () => possible, faire: rejoindre }); }
      for (const c of crieurs) c.maj(dt); garder(); if (rang) suivre(dt);
      const c = ctx.camera.position, vu = Math.hypot(c.x - O.x, c.z - O.z) < 95 && (c.y > O.y + 7 || Math.abs(c.x - O.x) < 33 && c.z > O.z + Q.z0 - 24 && c.z < O.z + Q.z1 + 1 || devantPorte(c)); if (troupe.groupe.visible !== vu) troupe.groupe.visible = seuil.maillage.visible = vu; if (!vu) return;
      if (u < avantU) for (let i = 0; i < F.length; i++) F[i].pas = 0; avantU = u; for (let i = 0; i < F.length; i++) { poser(F[i], u, office, api.rangs, h1); F[i].etat = F[i].visible ? 1 : 0; }
      troupe.maj(ctx.camera, false, dansSalle(c, 5) || c.y > O.y + 7 ? null : MURS); seuil.maj(c);
    },
    liberer() { troupe.liberer(); seuil.liberer(); for (const c of crieurs) c.liberer(); },
  };
  const MURS = { x0: O.x - 30, x1: O.x + 30, z0: O.z + Q.cz1, z1: O.z + Q.z1 }; // de la rue, on ne voit que la cour
  return api;
}
