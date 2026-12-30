/** Les personnages de l'histoire : apparition, conversation filmée, course sur les toits. */
import * as THREE from 'three';
import { debit } from '../interface/debit.js';
import { PERSONNAGES, apparence } from './donnees/personnages.js';
import { JOUER } from './jouer.js';
import { creerMise } from './mise.js';
import { eclairerVisage, eteindreVisage } from '../personnages/corps/lumiere_visage.js';
import { NOMS_TENUES } from '../personnages/corps/tenues.js';

const lisse = (t) => t * t * (3 - 2 * t);
/** Une même personne sous deux noms : tant qu'il ne s'est pas présenté, al-Abili est « le vieil homme à la mule ». */
const VRAI = { vieux: 'abili' }, vrai = (id) => VRAI[id] || id;

/** Travaux qui occupent les deux mains devant le visage : on les pose pour parler, on les reprend après. */
const MAINS_PRISES = new Set(['puiser', 'tirer', 'corde']);
/** Ceux qui se tiennent au fond d'une boutique : on ouvre l'objectif quand ils sont de face, sinon on ne lit pas leur visage. */
const OMBRE = { hamdan: 1.7 };       // beaucoup : l'œil automatique (coeur/rendu) en reprend les trois quarts
/** Où Barq se range pendant qu'on parle : [mètres derrière nous, mètres de côté]. */
const PLACES_BARQ = [[3.4, 2.4], [3.4, -2.4], [4.6, 0.4], [4.4, 3.6], [4.4, -3.6], [6.5, 2], [6.5, -2], [1.4, 5.2], [1.4, -5.2]];

export function creerActeurs(ctx, ancres) {
  const yeux = new Map(); // points de regard suivis, un par acteur
  const oeil = (id) => {
    let v = yeux.get(id); if (!v) yeux.set(id, (v = new THREE.Vector3()));
    if (id === 'ibn') { const p = ctx.joueur.position; v.set(p.x, p.y + (ctx.joueur.aCheval ? 2.7 : 1.58), p.z); } else { const a = ctx.pnj.obtenir(id); if (a) v.set(a.position.x, a.position.y + (a.estAssis ? 0.82 : 1.6), a.position.z); }
    return v;
  };
  const humain = (id) => (id === 'ibn' ? ctx.joueur.humain : ctx.pnj.obtenir(vrai(id))?.humain);

  /** Le décor bouge d'un jour à l'autre : si la place est prise par un mur ou une caisse, on se met juste à côté. */
  function degager(a) {
    const C = ctx.collisions, va = (x, z) => { const y = C.sol(x, a.y + 0.3, z); return Math.abs(y - a.y) < 0.5 && C.libre(x, y + 0.08, z, 0.3, 1.5) ? { x, y, z, angle: a.angle } : null; };
    if (va(a.x, a.z)) return a;
    for (let r = 0.3; r < 3.2; r += 0.3) for (let k = 0; k < 12; k++) { const t = a.angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.524, p = va(a.x + Math.sin(t) * r, a.z + Math.cos(t) * r); if (p) return p; }
    return a;
  }
  /** Fait apparaître (ou replace) un personnage. `spec` null le retire. */
  function placer(id, spec) {
    const la = ctx.pnj.obtenir(id); api.surPlacer?.(id);
    if (!spec) { if (la) ctx.pnj.retirer(id); return null; }
    const a = degager(ancres.ancre(spec.ancre || id)), p = PERSONNAGES[id] || {};
    if (la) { la.visible = true; la.gesteRecit = spec.geste; la.lever?.(); if (la.teleporter) la.teleporter(a.x, a.z, a.angle, a.y); else la.groupe?.position.set(a.x, a.y, a.z); la.rester?.(a.angle); if (la.humain) la.humain.geste?.(spec.geste || null, { boucle: true }); return la; }
    const surMesure = NOMS_TENUES.includes(id) && !p.portrait?.passant && id === 'abd_salam';   // son vrai visage, dès que PERSONNAGES l'a sculpté
    const q = ctx.pnj.creer({ id, nom: p.nom || id, tenue: surMesure ? id : spec.tenue || p.tenue || 'marchand', x: a.x, y: a.y, z: a.z, angle: a.angle, geste: spec.geste, role: spec.role || 'recit', options: surMesure ? {} : apparence(id) }); q.gesteRecit = spec.geste; return q;
  }

  // ---- Conversation : champ-contrechamp discret, à hauteur d'épaule ----
  const camP = new THREE.Vector3(), camV = new THREE.Vector3(), voulP = new THREE.Vector3(), voulV = new THREE.Vector3(), dir = new THREE.Vector3(), cote = new THREE.Vector3(), tir = new THREE.Vector3();
  let conversation = null, numero = 0;

  function cadrer(nom) {
    const c = conversation, qui = vrai(nom); if (!c) return;
    const face = qui === 'ibn' || !ctx.pnj.obtenir(qui) ? (qui === 'ibn' ? 'ibn' : c.autre) : qui;
    if (!face) return;
    const l = OMBRE[face] || (c.lieu === 'etal' && face === 'rachid' ? 1 : 0); if (c.neuf || c.lueur !== l) { c.lueur = l; ouverture = Math.max(l, nuit()); }        // avec la coupe, jamais pendant le plan
    if (c.neuf || c.face !== face) ctx.rendu?.adapter?.();         // l'œil s'habitue d'un coup, comme dans les scènes filmées
    if (c.mise && !c.mise.seul) { c.mise.cadre(face, voulP, voulV); if (c.neuf || c.face !== face) { camP.copy(voulP); camV.copy(voulV); c.neuf = false; } c.face = face; return; }
    const sujet = oeil(face), dos = oeil(face === 'ibn' ? c.autre || 'ibn' : 'ibn');
    dir.copy(dos).sub(sujet).setY(0); const d = Math.max(0.6, dir.length()); dir.normalize();
    cote.set(dir.z, 0, -dir.x).multiplyScalar(face === 'ibn' ? -1 : 1);
    voulV.copy(sujet).addScaledVector(dir, 0.1); voulV.y -= 0.13;
    voulV.addScaledVector(cote, -0.2);
    const recul = Math.max(face !== 'ibn' && face !== c.autre ? 2.1 : 0, Math.min(2.5, d * 0.85 + 0.6));   // un tiers est souvent tout près de nous : on recule
    let mieux = 0;
    for (const k of [1, -1]) {                                    // on garde le côté le plus dégagé
      tir.copy(dir).multiplyScalar(recul).addScaledVector(cote, 0.75 * k); const l = tir.length(); tir.divideScalar(l);
      const libre = Math.min(l, ctx.collisions.rayon(sujet, tir, l + 0.3) - 0.25);
      if (libre > mieux + 0.25) { mieux = libre; voulP.copy(sujet).addScaledVector(tir, Math.max(0.9, libre)); }
    }
    voulP.y += 0.08;
    if (c.neuf || c.face !== face) { camP.copy(voulP).addScaledVector(dir, 0.12); camV.copy(voulV); c.neuf = false; }
    c.face = face;
  }

  /** Barq reste souvent là où l'on a mis pied à terre : devant la personne qui parle. Il passe derrière nous, pendant la coupe de la caméra. */
  function rangerBarq(face) {
    const b = ctx.cheval, j = ctx.joueur; if (!b?.position || j.aCheval || b.visible === false || b.attache) return;
    const a = j.position, q = face.position, d = Math.hypot(a.x - q.x, a.z - q.z) || 1, ux = (a.x - q.x) / d, uz = (a.z - q.z) / d;
    if (Math.abs(b.position.y - a.y) > 3 || Math.hypot(b.position.x - (a.x + q.x) / 2, b.position.z - (a.z + q.z) / 2) > d / 2 + 3) return;
    for (const [r, c] of PLACES_BARQ) {
      const x = a.x + ux * r - uz * c, z = a.z + uz * r + ux * c, y = ctx.collisions.sol(x, a.y + 0.4, z); if (Math.abs(y - a.y) > 1 || !ctx.collisions.libre(x, y + 0.1, z, 0.9, 1.7)) continue;
      b.teleporter(x, z, Math.atan2(ux, uz) + Math.sign(c || 1) * 1.9, y); return;
    }
  }

  /** Sans mise en scène écrite : qui parle cherche ses mots avant de lever les yeux ; qui écoute le regarde, et réagit après. */
  function croiser(l, autre) {
    const c = conversation, face = ctx.pnj.obtenir(autre)?.humain, moi = ctx.joueur.humain, a = humain(l.qui); if (!c || !face || !a) return; c.suite.length = 0;
    if (a !== moi && a !== face) { const t = a.ancre('tete'); moi.regarder(t); c.suite.push({ t: c.t + 0.35, f: () => face.regarder(t) }); return; }   // un tiers s'en mêle : on se tourne vers lui
    const b = a === moi ? face : moi, tA = a.ancre('tete'), tB = b.ancre('tete'); b.regarder(tA); b.ressentir('ecoute', 0.7);
    if (l.texte.length > 22) { const v = tB.getWorldPosition(new THREE.Vector3()), s = c.n++ % 2 ? 1 : -1; v.x += 0.6 * s; v.z += 0.5 * s; v.y -= 0.4; a.regarder(v); c.suite.push({ t: c.t + 0.75, f: () => a.regarder(tB) }); } else a.regarder(tB);
    c.suite.push({ t: c.t + 1.7, f: () => { if (l.geste === 'rire') b.ressentir('amusement', 0.8); else if (c.n % 3 === 1) b.hocher(); } });
  }

  /** Joue un dialogue en mettant les interlocuteurs en scène. */
  async function converser(lignes, { autre = null, camera = true, mise = null } = {}) {
    const j = ctx.joueur, face = autre && ctx.pnj.obtenir(autre), filme = camera && face && ctx.camera && Math.hypot(face.position.x - j.position.x, face.position.z - j.position.z) < 9;
    const moi = ++numero, regardait = face?.regarde; let parleur = null, jeu = null;
    const taire = () => { if (parleur) humain(parleur)?.parler?.(false); parleur = null; };
    try {                                                          // tout ce qui peut échouer est ici : le joueur ne reste jamais figé
      j.figer(true);
      if (face) {
        face.rester?.();
        if (!j.aCheval) j.angle = Math.atan2(face.position.x - j.position.x, face.position.z - j.position.z);
        if (mise !== 'puits' || !JOUER.puits) face.tournerVers?.({ x: j.position.x, z: j.position.z }); if (MAINS_PRISES.has(face.gesteRecit)) face.humain?.geste?.(null);
        j.humain?.regarder?.(oeil(autre).clone()); face.humain?.regarder?.(oeil('ibn').clone());
      }
      if (filme) {
        rangerBarq(face); jeu = (mise && creerMise(ctx, ancres, mise, autre)) || null;
        conversation = { autre, lieu: mise, neuf: true, face: null, fov: ctx.camera.fov, mise: jeu, suite: [], t: 0, n: 0 }; ctx.cameraJeu?.prendre(); cadrer(autre);
        if (!jeu && JOUER.ecoutes) face.regarde = false;
      }
      return await ctx.interface.dialogue(lignes, {
        surLigne(l) {
          taire(); if (jeu) jeu.ligne(l); else if (filme && JOUER.ecoutes) croiser(l, autre); const h = humain(l.qui), v = ctx.voix?.dire(l.qui, l.texte, { humain: h, ecouteur: humain(l.qui === 'ibn' ? autre : 'ibn'), geste: jeu ? undefined : l.geste });   // une vraie prise : le corps la suit
          if (v) parleur = l.qui; else if (h) { const duree = debit(l.texte, l.qui).duree * 1000; h.parler?.(l.texte, duree / 1000); parleur = l.qui; if (l.geste && !jeu) h.geste?.(l.geste); const moi = l.qui; setTimeout(() => { if (parleur === moi) humain(moi)?.parler?.(false); }, duree); }
          l.effet?.(); if (conversation) cadrer(l.qui);
        },
      });
    } finally {
      if (moi === numero) j.figer(false);                          // en premier : une erreur plus bas ne bloque plus le joueur
      taire(); jeu?.sortir(); if (filme && !jeu) { face.regarde = regardait; face.humain?.ressentir?.('calme', 0); j.humain?.ressentir?.('calme', 0); } j.humain?.regarder?.(null); face?.humain?.regarder?.(null);
      if (moi === numero) {                                       // une autre conversation a pu commencer entre-temps
        if (MAINS_PRISES.has(face?.gesteRecit)) face.humain?.geste?.(face.gesteRecit, { boucle: true });
        if (conversation) { conversation = null; eteindreVisage(); ouverture = Math.min(ouverture, Math.max(0.3, nuit())); ctx.cameraJeu?.reprendre(true); }
      }
    }
  }

  /** La nuit, on ouvre l'objectif pour ceux qui parlent : sans cela, les visages sont noirs. L'interface l'applique après le ciel, qui remet la valeur à 1 à chaque image. */
  let ouverture = 0;
  function nuit() { const h = ctx.temps.heure; return Math.max(0, Math.min(1, h > 12 ? (h - 18.7) / 1.4 : (6.2 - h) / 1.2)); }
  function ouvrir(dt) {
    const but = Math.max(nuit() * (conversation ? 1 : api.lueur), conversation?.lueur || 0);
    ouverture += (but - ouverture) * (1 - Math.exp(-dt * 1.6));
  }

  /** On ne passe pas entre la caméra et ceux qui se parlent : les marcheurs font le détour. */
  function degagerVue() {
    const l = ctx.pnj.foule?.vie?.corps?.actifs, q = conversation.face && oeil(conversation.face); if (!l || !q) return;
    const dx = q.x - camP.x, dz = q.z - camP.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
    for (let i = 0; i < l.length; i++) {
      const g = l[i]; if (g.etat !== 1 || g.ecart > 0) continue;       // 1 : il marche
      const a = (g.x - camP.x) * ux + (g.z - camP.z) * uz, c = (g.x - camP.x) * -uz + (g.z - camP.z) * ux; if (a < -0.5 || a > L + 1 || Math.abs(c) > 1.7) continue;
      const s = c < 0 ? -1 : 1; g.ecart = 0.35; g.capEcart = Math.atan2(-uz * s, ux * s);
    }
  }

  function maj(dt) {
    ouvrir(dt);
    if (!conversation || !ctx.camera) return;
    conversation.mise?.maj(dt); const c = conversation; c.t += dt; for (let i = 0; i < c.suite.length; i++) if (c.suite[i].t <= c.t) { const { f } = c.suite[i]; c.suite.splice(i--, 1); f(); }
    const k = 1 - Math.exp(-dt * 2.2);
    camP.lerp(voulP, k); camV.lerp(voulV, k);
    degagerVue(); ctx.camera.position.copy(camP); ctx.camera.up.set(0, 1, 0); ctx.camera.lookAt(camV); if (c.face) eclairerVisage(oeil(c.face), ctx.camera, c.face);
    if (Math.abs(ctx.camera.fov - 38) > 0.1) { ctx.camera.fov += (38 - ctx.camera.fov) * (conversation.zoom ? k : 1); conversation.zoom = true; ctx.camera.updateProjectionMatrix(); }
  }
  /** À appeler après le ciel, avant le rendu. */
  function exposer() { if (ouverture > 0.01 && !ctx.sceneActive) ctx.renderer.toneMappingExposure = 1 + 2.4 * ouverture; }

  const api = { placer, converser, maj, exposer, oeil, humain, get enConversation() { return !!conversation; }, /** 0 à 1 : à quel point on y voit quand personne ne parle. */ lueur: 0 };
  return api;
}

/**
 * Fait courir un personnage le long d'une ligne brisée, avec de vrais sauts là où il en faut.
 * On débranche la routine du pnj le temps de la course.
 */
export function creerCoureur(ctx, pnj, points) {
  const cumul = [0];
  for (let i = 1; i < points.length; i++) cumul.push(cumul[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  const total = cumul[cumul.length - 1], etat = { vitesse: 0, auSol: true, vy: 0, assis: false, monte: false, tourne: 0 };
  let y = points[0].y, angle = points[0].angle || 0;
  pnj.actif = false;
  const c = {
    s: 0, total, cumul, pnj, vitesse: 0, fini: false,
    /** Segment et fraction pour une abscisse donnée. */
    situer(s) { let i = 0; while (i < points.length - 2 && cumul[i + 1] < s) i++; const L = cumul[i + 1] - cumul[i] || 1; return { i, t: Math.max(0, Math.min(1, (s - cumul[i]) / L)), L }; },
    poser(s) { c.s = Math.max(0, Math.min(total, s)); const { i, t } = c.situer(c.s); y = points[i].y + (points[i + 1].y - points[i].y) * t; c.vitesse = 0; c.maj(0.0001, 0); },
    /** @param {number} voulue vitesse demandée (m/s) @param {object} [regard] point à regarder à l'arrêt */
    maj(dt, voulue, regard) {
      const { i, t, L } = c.situer(c.s), a = points[i], b = points[i + 1], enSaut = a.saut;
      c.vitesse += ((enSaut ? Math.max(voulue, 5.4) : voulue) - c.vitesse) * (1 - Math.exp(-dt * 7));
      c.s = Math.min(total, c.s + c.vitesse * dt); c.fini = c.s >= total - 0.05;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, droit = a.y + (b.y - a.y) * t;
      let but, vy = 0;
      if (enSaut) { const h = 0.95; but = droit + 4 * h * t * (1 - t); vy = (4 * h * (1 - 2 * t) * c.vitesse) / L; y = but; }
      else {
        const s = ctx.collisions.sol(x, Math.max(y, droit) + 0.25, z); but = Math.abs(s - droit) < 1.7 ? s : droit;
        const ec = but - y; if (ec > 0.5) vy = 2; y += ec * (1 - Math.exp(-dt * (ec > 0 ? 13 : 9)));
      }
      const va = c.vitesse > 0.3 ? Math.atan2(b.x - a.x, b.z - a.z) : regard ? Math.atan2(regard.x - x, regard.z - z) : angle;
      const de = Math.atan2(Math.sin(va - angle), Math.cos(va - angle)); angle += de * (1 - Math.exp(-dt * 9));
      pnj.position.set(x, y, z); pnj.angle = angle; pnj.groupe.position.copy(pnj.position); pnj.groupe.rotation.y = angle; pnj.groupe.visible = true;
      etat.vitesse = c.vitesse; etat.auSol = !enSaut; etat.vy = vy; etat.tourne = dt > 0.001 ? (de * (1 - Math.exp(-dt * 9))) / dt : 0;
      pnj.humain?.maj?.(dt, etat);
    },
    /** Rend le personnage à sa vie ordinaire, là où il est. */
    liberer() { pnj.actif = true; const p = pnj.position; if (pnj.teleporter) pnj.teleporter(p.x, p.z, angle, y); pnj.rester?.(angle); },
  };
  return c;
}

export { lisse };
