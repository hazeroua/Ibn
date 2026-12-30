/**
 * Bab Jedid, l'entrée de la ville : on fait la queue, on ouvre les balles, le douanier compte, l'eau se vend à la louche.
 * Droits perçus aux portes [H] ; gestes, denrées et disposition [P] ; ces gens-là [F].
 *
 *   const P = creerPorteVivante(ctx, { sol });   parent.add(P.groupe);   P.maj(oeil, dt)
 *   P.places : [{ id, x, z, y, angle, assis, tenue, gestes, metier }]   places offertes aux habitants (tunis.decors.porte.places)
 *
 * Les gens sont de vrais habitants, prêtés par la ville (ctx.vivant.parties.figurants), comme pour le public du conteur : ils
 * partent prier ou s'abriter, puis reviennent. Sans prêteur, la porte garde ses ânes et ses objets.
 * Les ânes chargés avancent d'une place à la fois ; celui de tête connaît le chemin, il entre seul et repart plus tard à la queue.
 */
import * as THREE from 'three';
import { suivreDetail } from '../../coeur/detail.js';
import { creerEtats, selonCiel, selonHeure } from './etats.js';
import { creerEtoffes, creerFumees } from './vent.js';
import { PORTES } from '../batiments/plan.js';

const PI = Math.PI, SOL = 12;
export const PLACES_PORTE = [
  { id: 'douanier', metier: 'compte les charges, assis à l’ombre', x: -8.5, z: 170.7, angle: PI / 2, assis: 0.44, tenue: 'savant', gestes: ['compter', 'montrer', 'compter', 'prier_non'], rythme: 5 },
  { id: 'ouvreur', metier: 'ouvre les balles', x: -6.75, z: 173.9, angle: -PI / 2 - 0.2, assis: false, tenue: 'porteur', gestes: ['prendre', 'prendre', 'montrer'], rythme: 3 },
  { id: 'marchand_presse', metier: 'défend sa marchandise', x: -7.5, z: 172.55, angle: 3.0, assis: false, tenue: 'marchand', gestes: ['parler', 'prier_non', 'montrer', 'parler'], rythme: 3.4 },
  { id: 'anier', metier: 'tient l’âne de tête', x: -4.45, z: 171.9, angle: 2.8, assis: false, tenue: 'porteur', gestes: ['reflechir', 'parler', null], rythme: 5 },
  { id: 'eau', metier: 'vend l’eau à la louche', x: 11.65, z: 172.3, angle: -PI / 2 + 0.1, assis: false, tenue: 'marchand', gestes: ['prendre', 'saluer', 'prendre'], rythme: 3 },
  { id: 'assoiffee', metier: 'boit debout', x: 9.1, z: 172.6, angle: PI / 2, assis: false, tenue: 'femme', gestes: ['prendre', 'saluer', null], rythme: 4 },
  { id: 'galettes', metier: 'vend ses galettes', x: -8.7, z: 160.0, angle: PI / 2 + 0.08, assis: false, tenue: 'femme', gestes: ['montrer', 'prendre', 'parler'], rythme: 4 },
  { id: 'chargeur', metier: 'charge la charrette', x: 13.1, z: 160.9, angle: 2.4, assis: false, tenue: 'porteur', gestes: ['prendre', 'prendre', 'reflechir'], rythme: 3 },
  { id: 'dernier', metier: 'ferme la file et s’impatiente', x: -5.5, z: 184.9, angle: 2.95, assis: false, tenue: 'nomade', gestes: ['reflechir', 'montrer', 'prier_non'], rythme: 5 },
];
/** La file : la tête devant le douanier, puis le long de la piste, côté couchant. Au-delà, le chemin par où l'on arrive. */
const FILE = [[-5.6, 171.3], [-5.85, 174.0], [-6.15, 176.6], [-6.5, 179.3], [-6.85, 182.0]], ENTREE = [[-3.6, 166], [-1.9, 158], [-1.2, 150], [-1.0, 140], [-1.2, 128]], ARRIVEE = [[-11.5, 214], [-8.6, 196], [-7.2, 186]], ALLURE = 0.95;

export function creerPorteVivante(ctx, { sol }) {
  const groupe = new THREE.Group(), H = (x, z) => sol(x, z), etats = creerEtats(ctx, { sol, graine: 606, relief: 0.045 }); groupe.name = 'Bab Jedid, vivante'; groupe.add(etats.groupe);

  // ——— Les objets, qui changent dans la journée ———
  const bache = (o) => Object.fromEntries(['tendue', 'relevee', 'pliee'].map((etat) => [etat, [['toile_etal', 0, 0, { a: 0, etat, ...o }]]]));
  etats.poser({ id: 'porte_bache_douane', x: -8.7, z: 170.6, a: PI / 2, etats: bache({ l: 2.7, p: 2, h: 2.4, couleur: 0x8c7650, raies: 0x46562e }), regle: selonCiel() });
  etats.poser({ id: 'porte_douane', x: -8.7, z: 170.6, a: PI / 2, solides: [[0.95, 0.35, 0.3, 0.3, 0.6]], regle: (c) => (c.temps.heure < 5.6 || c.temps.heure > 19.4 ? 'fermee' : 'ouverte'),
    etats: { ouverte: [['natte', 0, 0.15, { a: 0.03, l: 1.9, p: 1.3, couleur: 0x7a3a28 }], ['tabouret', 0.1, 0.05, { a: 0 }], ['coffre', 0.95, 0.35, { a: -0.1, l: 0.7, ouvert: true }], ['ecritoire', -0.7, 0.4, { a: 0.15 }], ['monnaies', 0.55, 0.75, { n: 9, k: 0.12, h: 0 }], ['balance', -0.35, 0.85, { a: 0.2 }], ['cruche_haute', -1.15, -0.3, {}]], fermee: [['tapis_roule', 0, -0.2, { a: 0.05, l: 1.4 }], ['coffre', 0.95, 0.35, { a: -0.1, l: 0.7 }]] },
    traces: { ouverte: [['tache', 0, 1.2, 1.7, 'poussiere', {}]] } });
  etats.poser({ id: 'porte_balles', x: -8.3, z: 173.9, a: PI / 2 - 0.1, solides: [[0, 0.1, 0.9, 0.5, 0.4]], regle: (c) => { const h = c.temps.heure; return h < 6 || h > 19 ? 'aucune' : ['fermees', 'une', 'deux', 'trois'][Math.floor(h * 1.5) % 4]; }, etats: { fermees: [['balles', 0, 0, { a: 0, ouvertes: 0 }]], une: [['balles', 0, 0, { a: 0, ouvertes: 1 }]], deux: [['balles', 0, 0, { a: 0, ouvertes: 2 }]], trois: [['balles', 0, 0, { a: 0, ouvertes: 3 }]], aucune: [['brins', 0, 0, { k: 0.8, n: 40 }], ['corde_lovee', 0.4, 0.2, { k: 0.14 }]] } });
  etats.poser({ id: 'porte_eau', x: 10.5, z: 172.4, a: -PI / 2 + 0.15, solides: [[0, 0, 0.4, 0.4, 1]], etats: { pleine: [['jarre_eau', 0, 0, { a: 0 }], ['seau', -0.75, 0.15, { plein: 'eau' }], ['outre', -0.9, -0.45, {}]], renversee: [['grande_jarre', 0, 0.2, { a: 0.4, rz: 1.45, y: 0.3, h: 0.95 }], ['tessons', 0.6, 0.6, { n: 12 }], ['treteau', 0.95, -0.2, { a: 0.1, l: 0.9, p: 0.45, h: 0.62, garni: [] }]] }, traces: { pleine: [['tache', 0.1, 0.7, 1.1, 'mouille', {}], ['pas', [[0.2, 1.1], [0.6, 2.6], [0.4, 4]], 'mouille', {}]], renversee: [['tache', 0.2, 1.1, 2.1, 'eau', {}]] } });
  // La charge versée : une fois sur trois jours, au bord de la file
  etats.poser({ id: 'porte_charge', x: -9.6, z: 180.6, a: 1.9, regle: (c) => ((c.jour?.numero ?? 1) % 3 === 2 && c.temps.heure > 8 && c.temps.heure < 15 ? 'versee' : 'rangee'), etats: { rangee: [['ballot', 0, 0, { a: 0.2 }], ['ballot', 0.85, 0.2, { a: -0.2 }], ['sac', -0.8, 0.3, {}]], versee: [['charge_versee', 0, 0, { a: 0, quoi: 'ble' }]] } });

  // Les drapeaux des trois portes battent : leur ombre au sol se comprend enfin. Et la poussière que lèvent les bêtes
  const drap = []; Object.values(PORTES).forEach((P, i) => { const c = Math.cos(P.angle), s = Math.sin(P.angle); for (const e of [-1, 1]) { const u = e * 8.1, v = 1.5; drap.push({ x: P.x + u * c + v * s, y: SOL + 19.35, z: P.z - u * s + v * c, l: 3, h: 1.35, couleur: i % 2 ? 0x7a2a22 : 0xa87a28, raie: i % 2 ? 0xb89a5a : 0x5a2a20, dechire: 0.12 }); } });
  const drapeaux = creerEtoffes(drap, { nom: 'drapeaux des portes', graine: 12 }); drapeaux.frustumCulled = false; groupe.add(drapeaux);
  const poussiere = creerFumees([[-5.4, 172], [-6, 177], [-3, 183], [0.6, 166]].map(([x, z]) => ({ x, y: H(x, z) + 0.1, z, force: 0.8 })), { couleur: 0xcbb48c, opacite: 0.13, bouffees: 7, monte: 1.5, file: 6, taille: 1.1, vitesse: 0.07, nom: 'poussière de la porte' }); groupe.add(poussiere);

  // ——— La file des ânes ———
  const anes = [], rang = FILE.map(() => null); let attente = 9;
  const TRAJET = [...ARRIVEE, ...[...FILE].reverse()];
  if (typeof document !== 'undefined') import('../../personnages/animaux.js').then(({ creerAne }) => { for (let i = 0; i < 6; i++) { const b = creerAne({ graine: 40 + i * 3, charge: true, detail: 1, taille: 0.68 + (i % 3) * 0.035 }); b.groupe.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); b.groupe.visible = false; groupe.add(b.groupe); const p = FILE[i] ?? ARRIVEE[0]; anes.push({ b, detail: suivreDetail(b), x: p[0], z: p[1], a: PI - 0.1 + (i % 2 ? 0.08 : -0.05), v: 0, rang: i < FILE.length ? i : -1, but: null, k: 0, dehors: i >= FILE.length, age: i * 0.01, etat: { vitesse: 0, tourne: 0, auSol: true, vy: 0 } }); if (i < FILE.length) rang[i] = anes[i]; } }).catch((e) => console.warn('Décors : ânes de la porte', e.message));
  function avancer(dt, oeil) {
    const h = ctx.temps?.heure ?? 12, ouvert = h > 5.6 && h < 19.2 && !ctx.priere?.enCours;
    if (ouvert && (attente -= dt) < 0) { attente = 15 + (anes.length ? (anes[0].x * 37) % 9 : 0) + 6; const t = rang[0]; if (t && t.v < 0.05) { t.rang = -1; t.but = ENTREE; t.k = 0; rang[0] = null; } }
    for (let i = 1; i < FILE.length; i++) if (!rang[i - 1] && rang[i] && rang[i].v < 0.3) { rang[i - 1] = rang[i]; rang[i].rang = i - 1; rang[i] = null; break; }
    for (let i = 0; i < anes.length; i++) {
      const A = anes[i];
      if (A.dehors) { const n = FILE.length - 1; if (ouvert && !rang[n] && Math.hypot(oeil.x - ARRIVEE[0][0], oeil.z - ARRIVEE[0][1]) > 26) { A.dehors = false; [A.x, A.z] = ARRIVEE[0]; A.a = 2.9; A.but = ARRIVEE; A.k = 1; A.rang = n; rang[n] = A; } else { if (A.b.groupe.visible) A.b.groupe.visible = false; continue; } }
      let p = A.but ? A.but[A.k] : FILE[A.rang]; if (!p) continue; let dx = p[0] - A.x, dz = p[1] - A.z, d = Math.hypot(dx, dz);
      if (A.but && d < 0.7) { if (++A.k >= A.but.length) { const fini = A.but === ENTREE; A.but = null; if (fini) { A.dehors = true; continue; } } p = A.but ? A.but[A.k] : FILE[A.rang]; dx = p[0] - A.x; dz = p[1] - A.z; d = Math.hypot(dx, dz); }
      const veut = d > (A.but ? 0.1 : A.v > 0.05 ? 0.12 : 0.45) ? Math.min(ALLURE, 0.25 + d * 0.9) : 0; A.v += (veut - A.v) * Math.min(1, dt * 2.5); if (!veut && A.v < 0.03) A.v = 0; let e = (veut ? Math.atan2(dx, dz) : PI - 0.1 + (i % 2 ? 0.08 : -0.05)) - A.a; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = Math.max(-1.4, Math.min(1.4, e * 2)) * (A.v > 0.03 ? 1 : 0); A.a += w * dt; A.x += Math.sin(A.a) * A.v * dt; A.z += Math.cos(A.a) * A.v * dt;
      const loin = Math.hypot(oeil.x - A.x, oeil.z - A.z), vu = loin < 130; if (A.b.groupe.visible !== vu) A.b.groupe.visible = vu; if (!vu) continue; A.b.groupe.position.set(A.x, H(A.x, A.z), A.z); A.b.groupe.rotation.y = A.a; if ((A.age += dt) < (loin < 30 ? 0 : 0.08)) continue; A.etat.vitesse = A.v; A.etat.tourne = w; A.detail(loin); A.b.maj(Math.min(A.age, 0.1), A.etat); A.age = 0;
    }
  }

  // ——— Les gens : prêtés par la ville, rendus dès qu'on s'éloigne ———
  const fiches = PLACES_PORTE.map(() => null), places = PLACES_PORTE.map((p) => ({ ...p, y: H(p.x, p.z) })); let tic = 0, avant = 1e9;
  function habiter(oeil, dt) {
    if ((tic -= dt) > 0) return; tic = 0.9; const F = ctx.vivant?.parties?.figurants; if (!F) return; const d = Math.hypot(oeil.x, oeil.z - 168), h = ctx.temps.heure, ouvert = h > 6 && h < 19 && !ctx.priere?.enCours && !(ctx.meteo?.pluie > 0.15), net = d > 62 || avant > 130; avant = d; /* arrivé d'un coup (chargement, voyage) : ils sont déjà là */ let quota = net ? 8 : 1;
    for (let i = 0; i < places.length; i++) {
      const f = fiches[i], la = f && F.pris.get(f.g) === f; if (f && !la) fiches[i] = null;
      if (!ouvert || d > 105) { if (la && (d > 105 || !ouvert)) { F.rendre(f); fiches[i] = null; } continue; }
      if (!la && quota-- > 0) fiches[i] = F.prendre(places[i], net);
    }
  }
  for (const p of PLACES_PORTE) ctx.vegetation?.exclure?.(p.x, p.z, 1.7); for (const [x, z, q] of [[16, 160, 4.5], [10.5, 172.4, 2.2], [-8.6, 171.5, 3.4]]) ctx.vegetation?.exclure?.(x, z, q);
  return {
    groupe, etats, places, drapeaux, anes, get presents() { return fiches.filter(Boolean).length; },
    maj(oeil, dt = 0, tout = false) {
      const d = Math.hypot(oeil.x, oeil.z - 168); poussiere.visible = d < 110 && !(ctx.meteo?.mouille > 0.3); if (d < 150 || tout) etats.maj(oeil, dt, tout); if (d < 170 && dt > 0) avancer(Math.min(dt, 0.1), oeil); else if (anes.length && anes[0].b.groupe.visible) for (const A of anes) A.b.groupe.visible = false; if (dt > 0) habiter(oeil, dt);
    },
  };
}
