/** La course sur les toits : un guide devant, deux poursuivants derrière, des points de passage. */
import { creerCoureur } from './acteurs.js';

const parmi = (l, n) => l[n % l.length];

/** @param {object} m moteur du récit (voir recit.js) @param {object} e étape @param {Function} fini */
export function jouerPoursuite(m, e, fini) {
  const { ctx, acteurs, ancres } = m, ui = ctx.interface, points = ancres.parcours(), dernier = points.length - 1;
  const j = ctx.joueur, guide = acteurs.placer(e.guide, { ancre: points[1] });
  const depart = points[0];
  // Les poursuivants partent de la rue, derrière le joueur.
  const recul = { x: depart.x + 11, y: depart.y, z: depart.z, angle: depart.angle, saut: false }, piste = [recul, ...points];
  const rachid = creerCoureur(ctx, guide, points), chasseurs = [];
  let passage = 0, sParcouru = 0, chutes = 0, prises = 0, enReprise = false, calme = 0, tEncourage = 5, nEnc = 0, abandon = false, arrive = false, lance = false, attenteRachid = 0, tempsPassage = 0;

  if (Math.hypot(j.position.x - depart.x, j.position.z - depart.z) > 13) j.teleporter(depart.x + 1.5, depart.z, depart.angle, depart.y);
  rachid.poser(0);                                     // au pied de l'escalier, bien en vue : c'est lui qui montre le chemin
  e.poursuivants.forEach((id, k) => {
    const p = acteurs.placer(id, { ancre: recul }); if (!p) return;
    const c = creerCoureur(ctx, p, piste); c.poser(0); c.retard = 0.6 + k * 1.1; c.ecart = k * 2.4; chasseurs.push(c);
  });

  /** Abscisse du joueur le long du parcours, projetée sur les segments proches. */
  function projeter() {
    let mieux = sParcouru, dm = 1e9;
    for (let i = Math.max(0, passage - 1); i < Math.min(dernier, passage + 3); i++) {
      const a = points[i], b = points[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((j.position.x - a.x) * dx + (j.position.z - a.z) * dz) / l2));
      const y = a.y + (b.y - a.y) * t, d = Math.hypot(j.position.x - a.x - dx * t, j.position.z - a.z - dz * t) + Math.abs(j.position.y - y) * 0.6;
      if (d < dm) { dm = d; mieux = rachid.cumul[i] + Math.sqrt(l2) * t; }
    }
    return dm < 7 ? mieux : sParcouru;
  }

  async function reprendre(raison) {
    if (enReprise || arrive) return;
    enReprise = true; if (raison === 'attrape') { prises++; m.paroles.noter('capture'); } else { chutes++; m.paroles.noter('chute'); }
    j.figer(true); ctx.son?.jouer(raison === 'attrape' ? 'erreur' : 'atterrissage');
    await ui.fondu(1, 0.28, '#120c1e');
    if (!m.valide(e)) return;
    const p = points[passage]; j.teleporter(p.x, p.z, p.angle, p.y);
    sParcouru = rachid.cumul[passage]; calme = 2.6 + Math.min(4, prises); tempsPassage = 0;
    for (const c of chasseurs) c.poser(Math.max(0, sParcouru + 11 - 12 - c.ecart));
    rachid.poser(Math.min(rachid.total, sParcouru + 6));
    j.figer(false); ui.rumeur(e.guide, parmi(e.piques[raison], raison === 'attrape' ? prises - 1 : chutes - 1), 3.6);
    await ui.fondu(0, 0.35); enReprise = false;
  }

  async function terminer() {
    if (arrive) return; arrive = true; ui.invite(null);
    if (e.abandon && !abandon) { ui.rumeur(e.abandon.qui, e.abandon.texte, 3.4); }
    await m.attendre(1.1); fini();
  }

  return {
    reperes: () => [{ ...points[lance ? Math.min(dernier, passage + 2) : 0], type: 'objectif' }],
    maj(dt) {
      if (arrive) { rachid.maj(dt, rachid.fini ? 0 : 4, j.position); return; }
      if (enReprise) return;
      tempsPassage += dt; if (calme > 0) calme -= dt;
      // Tant que le joueur n'est pas à l'escalier : Rachid l'appelle, et les poursuivants lui laissent le temps de comprendre.
      if (!lance && (passage > 0 || tempsPassage > 7 || Math.hypot(j.position.x - depart.x, j.position.z - depart.z) < 5)) lance = true;
      const s = projeter(); sParcouru = Math.max(s, sParcouru - 4 * dt);
      const suiv = points[passage + 1];
      if (suiv && Math.hypot(j.position.x - suiv.x, j.position.z - suiv.z) < 2.3 && Math.abs(j.position.y - suiv.y) < 1.6) { passage++; tempsPassage = 0; }
      else for (let i = passage + 2; i <= Math.min(dernier, passage + 3); i++) if (Math.hypot(j.position.x - points[i].x, j.position.z - points[i].z) < 2 && Math.abs(j.position.y - points[i].y) < 1.2) { passage = i; tempsPassage = 0; break; }
      if (passage >= dernier) { terminer(); return; }

      // Rachid garde une dizaine de mètres d'avance, et attend si l'on traîne.
      const avance = rachid.s - sParcouru, vR = !lance || avance > 15 ? 0 : avance > 11 ? 3.4 : avance > 7 ? 5.6 : 7;
      rachid.maj(dt, rachid.fini ? 0 : vR, j.position);
      if (vR === 0) { attenteRachid += dt; if (attenteRachid > 1.2) { attenteRachid = -5; guide.humain?.geste?.('montrer'); } } else if (attenteRachid > 0) attenteRachid = 0;

      // Les poursuivants : élastiques, et de moins en moins vifs si l'on se fait prendre.
      const mollesse = Math.max(0.55, 1 - prises * 0.13);
      let plusPres = 99;
      for (const c of chasseurs) {
        if (c.retard > 0) { if (lance) c.retard -= dt; c.maj(dt, 0, j.position); continue; }
        if (abandon) { c.maj(dt, 0, j.position); continue; }
        const ecart = sParcouru + 11 - c.s - c.ecart;      // négatif : ils sont passés devant, ils attendent
        const v = ecart < -0.5 ? 0 : calme > 0 ? 1.4 : (ecart > 20 ? 6.6 : ecart > 9 ? 5.1 : 4.1) * mollesse; c.maj(dt, v, j.position);
        const d = Math.hypot(c.pnj.position.x - j.position.x, c.pnj.position.z - j.position.z), dy = Math.abs(c.pnj.position.y - j.position.y);
        if (dy < 1.8) plusPres = Math.min(plusPres, d);
      }
      if (calme <= 0 && plusPres < 1.15) { reprendre('attrape'); return; }
      const auBout = passage >= dernier - 4;
      if (auBout && !abandon) { abandon = true; for (const c of chasseurs) c.pnj.humain?.geste?.('peur'); if (e.abandon) { ui.rumeur(e.abandon.qui, e.abandon.texte, 3.6); ctx.son?.jouer('foule', { volume: 0.4, distance: 6 }); } }

      // Tombé dans la rue : on remonte au dernier point.
      const attendu = Math.min(points[passage].y, points[Math.min(dernier, passage + 1)].y);
      if (passage > 0 && j.position.y < attendu - 2.4) { reprendre('tombe'); return; }
      // Perdu depuis longtemps : on ramène le joueur au point de passage, sans pénalité.
      if (tempsPassage > 45) { reprendre('tombe'); return; }

      tEncourage -= dt;
      if (tEncourage < 0) { tEncourage = 9; ui.rumeur(e.guide, parmi(e.encouragements, nEnc++), 2.6); }
      m.aUneAide(suiv && points[passage].saut ? 'Sauter' : null, 'Espace');
    },
    sortir() { ui.invite(null); rachid.liberer(); for (const c of chasseurs) c.liberer(); j.figer(false); },
    /** Pour les essais automatiques. */
    essai: { points, avancer() { const p = points[Math.min(dernier, passage + 1)]; j.teleporter(p.x, p.z, p.angle, p.y); }, tomber() { j.position.y -= 6; }, get passage() { return passage; }, get prises() { return prises; }, get chutes() { return chutes; } },
  };
}
