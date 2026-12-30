// Abd al-Rahman quand on le laisse tranquille : il regarde ce qui se passe, rend un salut, s'essuie le front, serre sa cape, flatte Barq. [F]
// Rien ici ne retient le joueur : au premier pas, tout s'arrête. Une scène, un dialogue, un objet en main ou la prière passent toujours avant.
import * as THREE from 'three';
import { creerHasard, ecartAngle } from '../coeur/hasard.js';

const POSES = ['attente_ceinture', 'attente_poignet', 'attente_libre', 'attente_sangle']; // une fois sur la jambe gauche, une fois sur la droite
const TENUES = new Set(POSES), MIENS = new Set(['essuyer_front', 'resserrer', 'flatter', 'effacer_g', 'effacer_d', ...POSES]), LARGE = 1.75;

export function creerHerosVivant(ctx, joueur) {
  const H = joueur.humain, h = creerHasard(1406), entre = (a, b) => a + h() * (b - a);
  const but = new THREE.Object3D(), museau = new THREE.Object3D(); // un objet à lui : on sait ainsi si le regard en cours est le sien
  let arret = 0, fin = 0, temps = 0, suivi = null, quoi = '', geste = 14, salut = -99, rendre = 0, barq = false, vu = null, ressenti = false, pose = 0, change = 0, frole = null, froleFin = 0;

  const libre = () => !joueur.fige && !ctx.sceneActive && !ctx.recit?.occupe && !ctx.interface?.ouvert && !ctx.cameraJeu?.prise && joueur.etat !== 'grimpe' && joueur.auSol;
  const mains = () => !joueur.aCheval && !ctx.sac?.enMain && !ctx.lanterne?.portee && !ctx.vivant?.parties?.['objets vifs']?.mains?.tenu && joueur.etat !== 'assis' && !ctx.priere?.enCours;
  const pret = () => mains() && (!H.gesteActuel || TENUES.has(H.gesteActuel)); // une attente cède à tout autre geste
  const eprouver = (nom, force) => { H.ressentir?.(nom, force); ressenti = true; };
  function lacher() { if (H.cible === but) H.regarder?.(null); if (MIENS.has(H.gesteActuel)) H.geste(null); if (ressenti) { H.ressentir?.('calme', 0); ressenti = false; } if (barq) { barq = false; ctx.cheval?.modele?.regarder?.(null); } suivi = null; quoi = ''; fin = 0; }
  const devant = (x, z, a = LARGE) => Math.abs(ecartAngle(joueur.angle, Math.atan2(x - joueur.position.x, z - joueur.position.z))) < a;

  /** Quoi regarder ? Ce qui vient de faire du bruit, celui qui nous regarde, une scène, Barq, un enfant, un passant ; et parfois rien, au loin. */
  function choisir() {
    const p = joueur.position, V = ctx.pnj?.foule?.vie, A = V?.attention, b = A?.dernier; suivi = null; quoi = ''; fin = temps + entre(2, 4.6);
    if (b && b.id !== vu && A.temps - b.ne < 3 && !b.joueur && Math.hypot(b.x - p.x, b.z - p.z) < 22 && devant(b.x, b.z)) { vu = b.id; but.position.set(b.x, b.y, b.z); quoi = 'point'; eprouver(b.emotion, 0.8); return; }
    let m = null, note = 0.45; const l = V?.corps.actifs;
    if (l) for (let i = 0; i < l.length; i++) {
      const g = l[i], d = Math.hypot(g.x - p.x, g.z - p.z); if (d > 13 || d < 0.6 || !g.corps || !devant(g.x, g.z)) continue;
      const n = ((g.scene ? 0.5 : 0) + (g.am?.genre === 4 ? 0.8 : 0) + (g.am?.enfant ? 0.4 : 0) + (g.corps.humain.parle ? 0.35 : 0) + (g.corps.humain.gesteActuel ? 0.3 : 0) + (g.vitesse > 0.4 ? 0.3 : 0.1)) * (1.2 - d / 13) + 0.35 * h(); if (n > note) { note = n; m = g; }
    }
    const c = ctx.cheval, dc = c?.visible ? Math.hypot(c.position.x - p.x, c.position.z - p.z) : 99;
    if (!joueur.aCheval && dc < 6 && devant(c.position.x, c.position.z) && h() < (m ? 0.3 : 0.7)) { quoi = 'barq'; eprouver('tendresse', 0.7); return; }
    if (m && h() < 0.8) { suivi = m; quoi = 'gens'; const e = m.am?.montre; eprouver(e === 'rire' || e === 'jubile' ? 'amusement' : e === 'colere' || e === 'crainte' ? 'inquietude' : m.am?.enfant ? 'tendresse' : 'curiosite', 0.6); return; }
    if (h() < 0.5) { const a = joueur.angle + entre(-1, 1); but.position.set(p.x + Math.sin(a) * 14, p.y + entre(1.2, 4.5), p.z + Math.cos(a) * 14); quoi = 'point'; } // un toit, le ciel, le bout de la rue
    eprouver('calme', 0.5);
  }
  function viser() {
    if (quoi === 'gens') { const e = suivi?.corps?.humain.os.tete.matrixWorld.elements; if (!e || !devant(e[12], e[14], 2.1)) { fin = 0; return false; } but.position.set(e[12], e[13] + 0.05, e[14]); } else if (quoi === 'barq') { const c = ctx.cheval; but.position.set(c.position.x + Math.sin(c.angle) * 0.95, c.position.y + 1.62, c.position.z + Math.cos(c.angle) * 0.95); }
    return quoi !== '';
  }
  /** Le temps qu'il fait, l'heure, Barq tout près : un geste, puis plus rien pendant un bon moment. */
  function agir() {
    const c = ctx.cheval, p = joueur.position, H_ = ctx.temps.heure, pluie = ctx.meteo?.pluie ?? 0;
    if (c?.visible && !joueur.aCheval) { // l'encolure à portée de main, devant lui
      const x = c.position.x + Math.sin(c.angle) * 0.72, z = c.position.z + Math.cos(c.angle) * 0.72, d = Math.hypot(x - p.x, z - p.z);
      if (d < 1.15 && d > 0.45 && devant(x, z, 0.75) && Math.abs(c.vitesse ?? 0) < 0.2) { H.geste('flatter'); quoi = 'barq'; fin = temps + 4.6; eprouver('tendresse', 1); barq = true; museau.position.set(p.x, p.y + 1.5, p.z); c.modele?.regarder?.(museau.position); geste = entre(16, 30); return; }
    }
    if (pluie > 0.12 || H_ < 5.6 || H_ > 21.5) { H.geste('resserrer'); geste = entre(14, 28); return; }
    if (H_ > 10.6 && H_ < 16.4 && (ctx.ciel?.nuit ?? 0) < 0.1) { H.geste('essuyer_front'); geste = entre(30, 60); return; }
    geste = 8;
  }
  /** Il ne reste pas planté : toutes les six à onze secondes, il change de jambe et pose une main ailleurs. */
  function attendre(dt) {
    if ((change -= dt) > 0 && H.gesteActuel) return; if (H.gesteActuel && !TENUES.has(H.gesteActuel)) return;
    if (change <= 0) { pose = (pose + (h() < 0.3 ? 3 : 1)) % POSES.length; change = entre(6, 11); } H.geste(POSES[pose]);
  }
  /** On le frôle : un regard, et l'épaule de ce côté s'efface. Le même passant ne le dérange pas deux fois de suite. */
  function ceder() {
    const l = ctx.pnj?.foule?.vie?.corps.actifs, p = joueur.position; if (!l || temps < froleFin) return;
    for (let i = 0; i < l.length; i++) {
      const g = l[i], dx = g.x - p.x, dz = g.z - p.z, d = Math.hypot(dx, dz); if (d > 1.35 || g === frole || !(g.vitesse > 0.35) || !g.corps) continue;
      if (dx * Math.sin(g.angle) + dz * Math.cos(g.angle) > 0.25) continue; // il s'éloigne déjà
      const e = ecartAngle(joueur.angle, Math.atan2(dx, dz)); frole = g; froleFin = temps + 2.5; if (Math.abs(e) < 2.1) { suivi = g; quoi = 'gens'; fin = temps + 1.8; eprouver('curiosite', 0.6); }
      if (pret()) H.geste(e > 0 ? 'effacer_g' : 'effacer_d'); return;
    }
  }
  /** Quelqu'un le salue : il répond, même en marchant. */
  function repondre(dt) {
    if (rendre > 0) { if ((rendre -= dt) <= 0 && pret()) { H.geste('saluer'); eprouver('amusement', 1); } return; }
    if (temps - salut < 9) return; const l = ctx.pnj?.foule?.vie?.corps.actifs; if (!l) return; const p = joueur.position;
    for (let i = 0; i < l.length; i++) { const g = l[i]; if (g.corps?.humain.gesteActuel !== 'saluer' || Math.hypot(g.x - p.x, g.z - p.z) > 4.6 || !devant(g.x, g.z, 1.9)) continue; if (g.am?.genre !== 4 && Math.abs(ecartAngle(g.angle, Math.atan2(p.x - g.x, p.z - g.z))) > 0.45) continue; salut = temps; rendre = 0.45 + 0.4 * h(); suivi = g; quoi = 'gens'; fin = temps + 2.6; return; }
  }

  return {
    maj(dt) {
      temps += dt; const v = Math.hypot(joueur.vitesse.x, joueur.vitesse.z);
      if (!libre() || (H.cible && H.cible !== but)) { /* une scène, une autre couche de gestes : elles passent d'abord */ if (arret || quoi || ressenti) lacher(); arret = 0; rendre = 0; return; }
      if (!ctx.priere?.enCours && v < 3 && !joueur.aCheval) repondre(dt);
      if (v > 0.3) { if (arret) { const garde = quoi === 'gens' && temps - salut < 3; if (!garde) lacher(); else if (TENUES.has(H.gesteActuel)) H.geste(null); arret = 0; change = 0; geste = Math.max(geste, 5); } if (quoi && temps < fin && viser()) H.regarder?.(but); else if (quoi) lacher(); return; }
      if (TENUES.has(H.gesteActuel) && !mains()) H.geste(null); // un objet, la lanterne, l'appel : les mains se libèrent
      arret += dt; if (arret < 0.7) return;
      if (!ctx.priere?.enCours && !joueur.aCheval) ceder();
      if (barq && temps > fin) { barq = false; ctx.cheval?.modele?.regarder?.(null); }
      if (temps >= fin) choisir(); if (viser()) H.regarder?.(but); else if (H.cible === but) H.regarder?.(null);
      if ((geste -= dt) <= 0) { if (pret()) agir(); else geste = 2; }
      if (arret > 1.1 && mains()) attendre(dt);
    },
  };
}
