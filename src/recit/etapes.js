/**
 * Les types d'étapes. Chaque fabrique reçoit (moteur, étape, fini) et renvoie
 * { maj(dt)?, sortir()?, reperes?(), essai? }. Appeler fini() fait passer à la suite.
 */
import * as THREE from 'three';
import { jouerPoursuite } from './poursuite.js';
import { jouerDuel } from './duel.js';
import { jouerLecon } from './lecon.js';
import { creerCoureur } from './acteurs.js';
import { apresConversation } from './sac_recit.js';

const dist = (p, a) => Math.hypot(p.x - a.x, p.z - a.z);
const objectif = (p) => ({ x: p.x, z: p.z, type: 'objectif' });

/** Se rendre quelque part. `via` : un repère intermédiaire, ou plusieurs dans l’ordre ; en atteindre un fait oublier les précédents. */
function aller(m, e, fini) {
  const but = m.ancres.ancre(e.ancre), vias = [].concat(e.via ?? []).map((n) => m.ancres.ancre(n)), j = m.ctx.joueur; let rang = 0, clos = false;
  let crie = e.crieur ? 1.5 : Infinity, nCri = 0; const crieur = e.crieur && m.ctx.pnj.obtenir(e.crieur.qui);
  if (e.annonce) m.acteurs.converser(e.annonce, { camera: false }).catch(() => {});
  return {
    reperes: () => [objectif(vias[rang] ?? but)],
    maj(dt) {
      if (clos) return;
      if ((crie -= dt) < 0 && crieur && dist(j.position, crieur.position) < 30) { const x = e.crieur.textes[nCri++]; if (x) { m.ctx.interface.rumeur(e.crieur.qui, x); m.rencontres.murmurer(crieur.humain, x, e.crieur.qui); crie = 9; } else crie = Infinity; }
      for (let i = vias.length - 1; i >= rang; i--) if (dist(j.position, vias[i]) < (i === vias.length - 1 && but.y - vias[i].y > 3 ? 1.8 : 7) || (but.y - vias[i].y > 3 && j.position.y > but.y - 2.5)) rang = i + 1;
      const haut = but.y - m.ctx.terrain.hauteur(but.x, but.z) > 3 ? Math.abs(j.position.y - but.y) < 2.2 : true;
      if (dist(j.position, but) < e.rayon && haut) { clos = true; fini(); }
    },
    essai: { faire() { j.teleporter(but.x, but.z, but.angle, but.y); } },
  };
}

/** Parler à quelqu'un. */
function parler(m, e, fini) {
  const p = m.ctx.pnj.obtenir(e.pnj) || m.acteurs.placer(e.pnj, { ancre: e.pnj });
  const retirer = m.interactions.ajouter({
    id: `etape_${e.id}`, pnj: e.pnj, rayon: 3.4, priorite: 5, texte: e.invite || `Parler à ${m.nom(e.pnj)}`,
    si: () => !m.priere.absent(e.pnj),
    async faire() { const c = m.acteurs.converser(e.dialogue, { autre: e.pnj, mise: e.mise }); if (e.pendant) m.installer(e.pendant); await c; await apresConversation(m, e); m.paroles.rencontre(e.pnj); fini(); },
  });
  let parti = 0;
  return { reperes: () => [objectif(p.position)], maj() { const x = m.priere.absent(e.pnj) ? 1 : m.abri.la(e.pnj) ? 2 : 0; if (x !== parti) { parti = x; m.ctx.interface.detailObjectif(x === 1 ? 'À la prière. De retour juste après.' : x ? 'À l’abri de la pluie, tout près.' : e.detail || ''); } }, sortir: retirer, essai: { faire() { const a = p.angle || 0; m.ctx.joueur.teleporter(p.position.x + Math.sin(a) * 1.8, p.position.z + Math.cos(a) * 1.8, a + Math.PI, p.position.y); } } };
}

/** Dialogue qui se lance tout seul. */
function dialogue(m, e, fini) {
  const autre = e.camera || e.dialogue.find((l) => l.qui !== 'ibn' && m.ctx.pnj.obtenir(l.qui))?.qui;
  m.acteurs.converser(e.dialogue, { autre, mise: e.mise }).catch((x) => console.error('Dialogue :', x)).then(fini);   // une réplique en panne ne bloque pas l'histoire
  return {};
}

/** Prendre un objet pendant que quelqu'un regarde ailleurs. */
function prendre(m, e, fini) {
  const a = m.ancres.ancre(e.ancre), d = e.distrait && m.ctx.pnj.obtenir(e.distrait);
  if (d) { const r = m.ctx.pnj.obtenir('rachid'); d.regarde = false; d.humain?.regarder?.(null); d.tournerVers?.(r ? { x: r.position.x, z: r.position.z } : 0); r?.humain?.geste?.('parler', { boucle: true }); }
  const retirer = m.interactions.ajouter({
    id: `etape_${e.id}`, x: a.x, z: a.z, rayon: 2.8, priorite: 6, texte: e.invite,
    async faire() { m.ctx.joueur.figer(true); m.ctx.joueur.jouerGeste(e.geste || 'prendre'); await m.attendre(0.45); m.ctx.son?.jouer('prendre'); await m.attendre(0.6); m.ctx.joueur.figer(false); fini(); },
  });
  return { reperes: () => [objectif(a)], sortir() { retirer(); if (d) d.regarde = true; m.ctx.pnj.obtenir('rachid')?.humain?.geste?.(null); }, essai: { faire() { m.ctx.joueur.teleporter(a.x, a.z, a.angle, a.y); } } };
}

/** Suivre quelqu'un qui ouvre la marche, et qui attend. */
function suivre(m, e, fini) {
  const p = m.ctx.pnj.obtenir(e.pnj), j = m.ctx.joueur, ui = m.ctx.interface;
  const pts = [{ x: p.position.x, y: p.position.y, z: p.position.z, angle: p.angle }, ...m.ancres.chemin(e.chemin)], c = creerCoureur(m.ctx, p, pts), fin = pts[pts.length - 1];
  let t = 0, bav = 0, tb = 7, n = 0, attend = 0, clos = false; c.poser(0);
  return {
    reperes: () => [objectif(p.position)],
    maj(dt) {
      t += dt; const d = dist(j.position, p.position);
      const v = c.fini || (d > 13 && t > 2) ? 0 : d > 7.5 ? 1.9 : j.vitesse && Math.hypot(j.vitesse.x || 0, j.vitesse.z || 0) > 3.6 ? 5.4 : 2.7;
      c.maj(dt, v, j.position);
      tb -= dt;
      if (tb < 0 && d < 12 && e.bavardages && bav < e.bavardages.length) { const b = e.bavardages[bav++]; ui.rumeur(b.qui, b.texte); tb = 3.4 + b.texte.length * 0.04; }
      if (v === 0 && !c.fini) { attend += dt; if (attend > 7) { attend = 0; p.humain?.geste?.('saluer'); ui.rumeur(e.pnj, e.attendre[n++ % e.attendre.length], 3); } } else attend = 3;
      if (!clos && dist(j.position, fin) < e.rayon && (c.fini || dist(p.position, fin) < 3)) { clos = true; fini(); }
      else if (!clos && dist(j.position, fin) < 6 && Math.abs(j.position.y - fin.y) < 2) { c.poser(c.total); }        // le joueur est arrivé le premier
    },
    sortir() { c.liberer(); },
    essai: { faire() { j.teleporter(fin.x, fin.z, fin.angle, fin.y); } },
  };
}

/** Monter à cheval pour la première fois. */
function monter(m, e, fini) {
  const ch = m.ctx.cheval, j = m.ctx.joueur; let clos = false, parle = false;
  if (ch && 'attache' in ch) ch.attache = true;
  const retirer = m.interactions.ajouter({ id: `etape_${e.id}`, objet: ch, rayon: 3.6, priorite: 5, touche: 'F', texte: e.apres, faire() { j.monter(); } });
  return {
    reperes: () => [objectif(ch.position)],
    async maj() {
      if (clos) return;
      if (!parle && dist(j.position, ch.position) < 7 && !j.aCheval) { parle = true; if (e.premier) m.ctx.interface.rumeur('ibn', e.premier[0].texte, 5); ch.modele?.hennir?.(); m.ctx.son?.jouer('ebrouer', { distance: 3 }); }
      if (j.aCheval) { clos = true; m.ctx.interface.aide([['Maj', 'galoper'], ['Espace', 'sauter'], ['F', 'descendre'], ['H', 'siffler Barq']], 12); await m.attendre(0.8); fini(); }
    },
    sortir: retirer,
    essai: { faire() { j.teleporter(ch.position.x + 1.4, ch.position.z, 0); j.monter(); } },
  };
}

/** Compter des foyers en les regardant (touche C maintenue). */
function compter(m, e, fini) {
  const pts = m.ancres.foyers().slice(0, e.total).map((p) => ({ ...p, vu: 0 })), total = pts.length, lieu = m.ancres.lieu(e.lieu), ui = m.ctx.interface, v = new THREE.Vector3(), marques = [];
  let n = 0, duree = 0, clos = false, actif = false, tMot = 0, mot = 0; const rayon = (lieu.rayon || 90) + 25;
  return {
    reperes: () => [objectif(lieu)], bloqueObservation: () => dist(m.ctx.joueur.position, lieu) < rayon,
    maj(dt) {
      if (clos) return;
      const ici = dist(m.ctx.joueur.position, lieu) < rayon;
      if (!ici) { if (actif) { actif = false; ui.observation(null); } return; }
      if (!m.ctx.entrees.observer || ui.ouvert) { if (actif) { actif = false; ui.observation(null); } m.interactions.suggerer(e.invite, 'C'); ui.detailObjectif(n ? `${n} foyers comptés sur ${total}` : ui.sait?.('observer') ? '' : 'Maintiens C pour observer'); return; }
      actif = true; duree += dt; tMot += dt; if (tMot > 4) { tMot = 0; mot = (mot + 1) % e.textes.length; }
      const cam = m.ctx.camera; marques.length = 0; let quota = duree > 14 ? 3 : 1;               // on finit toujours par tout compter
      const ordre = pts;
      for (const p of ordre) {
        v.set(p.x, p.y + 0.35, p.z).project(cam);
        const devant = v.z < 1 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.96, loin = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
        if (!p.vu && quota > 0 && ((devant && loin < 130) || duree > 22) && p.attente === undefined) { p.attente = 0.05 + 0.5 * Math.min(1, Math.hypot(v.x, v.y)); quota--; }
        if (!p.vu && p.attente !== undefined && (p.attente -= dt) <= 0) { p.vu = 0.001; n++; if (n % 3 === 1) m.ctx.son?.jouer('dialogue', { volume: 0.8 }); }
        if (p.vu) { p.vu += dt; if (devant) marques.push({ x: (v.x * 0.5 + 0.5) * innerWidth, y: (0.5 - v.y * 0.5) * innerHeight, neuve: p.vu < 0.35 }); }
      }
      ui.observation({ compte: n, total, texte: e.textes[mot], marques });
      if (n >= total) { clos = true; (async () => { await m.attendre(1.1); ui.observation(null); if (e.dialogue) await m.acteurs.converser(e.dialogue, { camera: false }); fini(); })(); }
    },
    sortir() { ui.observation(null); },
    essai: { faire() { m.ctx.joueur.teleporter(lieu.x, lieu.z, 0); m.ctx.entrees.observer = true; }, fin() { m.ctx.entrees.observer = false; } },
  };
}

/** Plusieurs sous-étapes, dans n'importe quel ordre. */
function preuves(m, e, fini) {
  const faites = m.etat.preuves, sous = new Map(); let clos = false;
  const montrer = () => m.ctx.interface.objectif(e.objectif, { mission: m.titre(e), detail: e.detail, preuves: e.preuves.map((p) => ({ nom: p.nom, faite: faites.includes(p.id) })) });
  function lancer(p) {
    if (faites.includes(p.id)) return;
    sous.set(p.id, TYPES[p.type](m, { ...p, id: `${e.id}_${p.id}` }, () => {
      if (faites.includes(p.id) || clos) return;
      faites.push(p.id); sous.get(p.id)?.sortir?.(); sous.delete(p.id);
      if (p.indice) m.indice(p.indice);
      montrer(); m.sauver();
      if (faites.length >= e.preuves.length) { clos = true; fini(); }
    }));
  }
  e.preuves.forEach(lancer); setTimeout(montrer, 0);
  if (faites.length >= e.preuves.length) { clos = true; setTimeout(fini, 0); }
  return {
    reperes() {
      const l = [...sous.values()].flatMap((s) => (s.reperes ? s.reperes() : []));
      if (faites.includes('feux') && m.ctx.sac && !m.ctx.sac.possede('licol') && m.ancres.existe('bivouac_licol')) { const a = m.ancres.ancre('bivouac_licol'); l.push({ x: a.x, z: a.z, type: 'lieu', portee: 130 }); }     // le licol qu'il vient de voir
      return l;
    },
    bloqueObservation: () => [...sous.values()].some((s) => s.bloqueObservation?.()),
    maj(dt) { for (const s of [...sous.values()]) s.maj?.(dt); },
    sortir() { clos = true; for (const s of sous.values()) s.sortir?.(); sous.clear(); },
    essai: { sous },
  };
}

function cinematique(m, e, fini) {
  (async () => {
    await m.cinematiques.jouer(e.scene);
    if (!m.valide(e)) return;
    if (e.apres?.carton) { await m.ctx.interface.fondu(1, 0.6, '#080605'); await m.ctx.interface.carton(e.apres.carton.titre, { sous: e.apres.carton.sous, duree: 4.2 }); }
    fini();
  })();
  return { cine: true };
}

/** Attendre un événement, avec une issue de secours. */
function attendre(m, e, fini) {
  let reste = e.delai || 30, clos = false; const finir = () => { if (!clos) { clos = true; fini(); } };
  const off = m.ctx.evenements.on(e.evenement, finir);
  return { maj(dt) { if ((reste -= dt) < 0) finir(); }, sortir: off, essai: { faire: finir } };
}

/** Balade libre : plus d'étape à finir, le monde suffit. */
function libre(m) { m.ctx.interface.objectif(null); return { reperes: () => [] }; }

export const TYPES = { aller, parler, dialogue, prendre, suivre, monter, compter, preuves, cinematique, duel: jouerDuel, lecon: jouerLecon, attendre, libre, poursuite: jouerPoursuite };
