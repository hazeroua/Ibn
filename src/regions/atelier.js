/**
 * L'atelier d'une région : ouvre des chantiers, les fusionne, puis fait vivre lumière, tissus, fumées et arbres.
 * Même principe que monde/lieux.js, sans rien d'Ifriqiya.
 */
import * as THREE from 'three';
import { Chantier, creerFumees, lesMatieres, nuit, reglerDetail } from '../monde/batiments/chantier.js';
import { Plantation } from '../monde/batiments/arbres.js';
import { creerClarte, declarerLieu } from '../monde/clarte.js';
import { uClarte } from '../coeur/brume.js';
import { creerMasque } from './masque.js';

export function creerAtelier(ctx, nom) {
  const H = ctx.terrain.hauteur, groupe = new THREE.Group(), lieux = [], animes = [], fumees = [], arbres = new Plantation(); groupe.name = nom; ctx.scene.add(groupe);
  let clarte = null, volutes = null, attente = 0, triangles = 0, appels = 0, centre = null, masque = null;
  const u = lesMatieres().uniformes, lueur = lesMatieres().lueur;
  const A = {
    ctx, groupe, arbres, fumees, H, lieux,
    /** Construit `f(B, y)` dans un repère posé en (x, z), ou en coordonnées du monde si `monde`. lumiere : 'centre' (le lieu principal), true (un lieu de plus). */
    lieu(titre, x, z, R, f, { angle = 0, y = H(x, z), loin = 2600, pres = 130, moyen = 24, cache = Infinity, chantier = {}, lumiere = false, monde = false, paquets = 99 } = {}) {
      const B = new Chantier({ x0: x - R, z0: z - R, lx: 2 * R, lz: 2 * R, base: y, collisions: ctx.collisions, plantation: arbres, ...chantier });
      B.ici(x, z); if (monde) B.pose(0, 0, 0); else B.pose(x, y, z, angle); const retour = f(B, y); B.fin();
      const F = B.finaliser(titre, paquets); groupe.add(F.groupe); triangles += F.triangles; appels += F.appels;
      if (lumiere === 'centre') centre = { solides: B.solides, lampes: B.lampes, centre: { x, z, y, R, ville: false } };
      else if (lumiere) declarerLieu({ x, y, z, R, solides: B.solides, lampes: B.lampes });
      lieux.push({ x, z, R, loin, moyen, pres, cache, groupe: F.groupe, morceaux: F.morceaux });
      return { B, retour, y, objet: F.groupe };
    },
    /** Un objet qui bouge : { objet, maj(t) }, endormi au-delà de `portee`. */
    animer(m, x, y, z, angle = 0, portee = 400) { m.objet.position.set(x, y, z); m.objet.rotation.y = angle; groupe.add(m.objet); animes.push({ x, z, portee, objet: m.objet, maj: m.maj }); return m; },
    /** Une fois tout bâti : ne dessine que ce que la rue laisse voir (table de masque.js). */
    masquer(table) { return (A.masque = masque = creerMasque(lieux, table, H)); },
    /** À appeler une fois tout bâti. */
    fermer(lumiere = null) { // lumiere : corrige le centre de la carte de lumière ({ x, y, z, R, haut })
      if (fumees.length) groupe.add(volutes = creerFumees(fumees)); groupe.add(arbres.finaliser().groupe);
      if (centre) clarte = creerClarte({ ...centre, centre: { ...centre.centre, ...lumiere }, renderer: ctx.renderer }); else uClarte.uClOrigine.value.x = 1e7;
      A.statistiques = { triangles: Math.round(triangles), appels };
    },
    maj(dt) {
      u.temps.value = ctx.temps.ecoule; const j = ctx.joueur.position, p = ctx.camera.position; uClarte.uClHeros.value.set(j.x, j.y, j.z, ctx.priere?.halo ?? 1);
      for (let i = 0; i < animes.length; i++) { const a = animes[i], v = Math.hypot(p.x - a.x, p.z - a.z) < a.portee; if (a.objet.visible !== v) a.objet.visible = v; if (v) a.maj(u.temps.value, dt); }
      for (let i = 0; i < lieux.length; i++) if (lieux[i].groupe.visible) lieux[i].morceaux.series?.regler(ctx.camera);
      if ((attente -= dt) > 0) return; attente = 0.25;
      const h = ctx.temps.heure, n = nuit(h); clarte?.maj(ctx.ciel, n, p); lueur.color.setScalar(0.02 + 1.6 * n); u.heure.value = h; arbres.maj(p, n);
      A.regler(p);
    },
    /** Finesse de chaque lieu vue du point p. */
    regler(p) { for (let i = 0; i < lieux.length; i++) { const l = lieux[i], d = Math.hypot(p.x - l.x, p.z - l.z) - l.R; l.groupe.visible = d < l.loin; if (l.groupe.visible) reglerDetail(l.morceaux, p, l.moyen, l.pres, l.cache); } masque?.regler(p); },
  };
  return A;
}
