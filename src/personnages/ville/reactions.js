// Ce que la rue remarque : Barq qui passe, un cavalier trop pressé, un visage qu'on croise pour la deuxième fois.
// Un habitué salue celui qu'il a déjà croisé ; bousculé par un cheval au galop, il s'en méfie jusqu'au lendemain. [F]
import { ecartAngle } from '../../coeur/hasard.js';

const MARCHE = 1, HALTE = 2, POSTE = 6;
const NOMS = { femme: 'Une passante', porteur: 'Un porteur', gamin: 'Un gamin', garde: 'Un garde', nomade: 'Un nomade', savant: 'Un lettré' };
const POUSSES = ['Mes pieds ! J’en ai besoin, des deux !', 'Il est grand, ton chien.', 'Doucement, la rue ne va pas s’élargir pour toi !', 'Passe, passe. Le cheval, pas toi.', 'Tiens, il a marché sur mon ombre.'];
const FACHES = ['Au galop, dans la rue ! Et ta mère le sait ?', 'Mes œufs ! Ah non, ils sont entiers. Mais tout de même !', 'Il va où, celui-là ? Le souk ne ferme pas !', 'Attrapez-le ! Enfin… quelqu’un d’autre que moi !'];
const HEURTS = ['Hé ! Je suis là, moi aussi.', 'Doucement. Je ne suis pas une porte.', 'Mon épaule te remercie.'];
const ENCORE = ['Encore toi !', 'Deux fois. Tu le fais exprès ?', 'Il y a toute une place, et tu choisis mes pieds.'];

export function creerReactions(ctx, corps) {
  let vx = 0, vz = 0, allure = 0, monte = false, temps = 0, cheval = null, chevalBouge = false, ax = 0, az = 0, connu = false;
  /** Au matin suivant, les rancunes sont passées. */
  ctx.evenements?.on?.('jour', () => { for (const g of api.gens ?? []) g.craint = g.heurts = 0; });

  const P = { x: 0, y: 0, z: 0 }, NUL = { x: 0, y: 0, z: 0 }, mobile = (g) => g.vitesse > 0.15 || g.ecart > 0, ensemble = (g, o) => o.avec === g || g.avec === o || (g.scene && g.scene === o.scene);
  let grogne = 0, dtVu = 0;
  /** Une phrase au passage du cheval, jamais deux de suite, jamais par-dessus un dialogue. */
  function grogner(g, liste) {
    if (temps < grogne || ctx.priere?.enCours || !ctx.interface?.rumeur || ctx.interface.ouvert || ctx.recit?.occupe || ctx.cameraJeu.prise) return;
    grogne = temps + 9; const t = liste[Math.floor(temps * 7.3) % liste.length]; g.corps.humain.parler(t); ctx.interface.rumeur(g.voix ?? NOMS[g.tenue] ?? 'Un passant', t, 0, { murmure: true });
  }
  const api = {
    gens: null, scenes: null,
    debut(dt, t) {
      temps = t; dtVu = dt; const j = ctx.joueur, p = j.position; monte = !!j.aCheval;
      if (connu && dt > 0) { vx += ((p.x - ax) / dt - vx) * Math.min(1, dt * 8); vz += ((p.z - az) / dt - vz) * Math.min(1, dt * 8); }
      ax = p.x; az = p.z; connu = true; allure = Math.hypot(vx, vz); if (allure > 25) { vx = vz = allure = 0; } // téléportation
      cheval = ctx.cheval?.groupe?.visible ? ctx.cheval.position : null; chevalBouge = monte || Math.abs(ctx.cheval?.vitesse ?? 0) > 0.5;
    },
    /** Fait réagir g, et renvoie le point que cette réaction lui fait regarder, ou null : attention.js choisit alors. */
    regard(g, d) {
      const j = ctx.joueur.position, dx = g.x - j.x, dz = g.z - j.z, dj = Math.hypot(dx, dz), H = g.corps.humain, mobile = g.etat === MARCHE || g.etat === 3, debout = mobile || (monte && !g.assis && (g.etat === HALTE || g.etat === POSTE));
      if (Math.abs(j.y - g.y) < 2.5 && dj < 19) {
        // Sur la trajectoire : on se range, vite si c'est un cheval
        if (allure > 1.3 && debout && g.ecart <= 0) {
          const ux = vx / allure, uz = vz / allure, devant = dx * ux + dz * uz, cote = dx * uz - dz * ux, large = (monte ? 1.7 : 0.8) + (g.craint ? 0.9 : 0);
          if (devant > 0 && devant < allure * 1.3 + 1 && Math.abs(cote) < large) { const s = cote < 0 ? -1 : 1; g.ecart = 0.55; g.capEcart = Math.atan2(uz * s, -ux * s); if (monte && dj < 5) grogner(g, allure > 5.5 ? FACHES : POUSSES); }
        }
        // Bousculé : il se retourne et grogne ; la seconde fois, il ne le prend plus de la même façon
        if (!monte && !ctx.priere?.enCours && dj < 0.62 && allure > 1.6 && temps - (g.heurte ?? -99) > 3 && !g.assis) { g.heurte = temps; g.heurts = (g.heurts ?? 0) + 1; g.salue = temps - 0.8; if (mobile) { g.pause = 1.6; g.face = true; } if (g.am) { g.am.emotion = g.heurts > 1 ? 'agacement' : 'surprise'; g.am.force = 1; } if (g.heurts > 1) H.geste('disputer'); grogner(g, g.heurts > 1 ? ENCORE : HEURTS); }
        // Regardé longuement : il hausse le menton, ou salue
        if (!monte && !ctx.priere?.enCours && allure < 0.3 && dj < 3.4 && dj > 0.7 && !H.gesteActuel && Math.abs(ecartAngle(ctx.joueur.angle ?? 0, Math.atan2(dx, dz))) < 0.3) { g.fixe = (g.fixe ?? 0) + dtVu; if (g.fixe > 4) { g.fixe = -25; g.salue = temps; if (g.am) { g.am.emotion = 'curiosite'; g.am.force = 1; } if (g.am?.gai > 0.5 && !g.heurts) H.geste('saluer'); else H.hocher?.(); } } else if (g.fixe > 0) g.fixe = 0;
        // Il passe tout contre quelqu'un d'arrêté : un coup d'œil, l'épaule qui s'efface, ou les deux mains à sa charge
        if (!monte && mobile && allure < 0.4 && dj < 1.3 && dj > 0.3 && !ctx.priere?.enCours && temps - (g.frole ?? -99) > 20 && Math.abs(ecartAngle(g.angle, Math.atan2(-dx, -dz))) < 1.9) {
          g.frole = temps; g.salue = temps - 1.6; if (g.am) { g.am.emotion = g.heurts ? 'agacement' : 'curiosite'; g.am.force = 0.8; }
          if (!H.gesteActuel) { const tient = g.modele?.fiche?.port?.tient; if (tient === 'tete') H.geste('stabiliser'); else if (!g.porte && !g.lie) H.geste(ecartAngle(g.angle, Math.atan2(-dx, -dz)) > 0 ? 'effacer_g' : 'effacer_d'); }
        }
        // Frôlé au galop : il s'en souviendra
        if (monte && allure > 5.5 && dj < 2.4 && !g.craint) { g.craint = 1; g.pause = 2.2; g.face = true; H.geste('peur'); }
        // Déjà croisé, sans heurt : on se salue
        if (!monte && allure < 3.4 && dj < 3 && temps - g.vuA > 45) {
          g.croise++; g.vuA = temps;
          if (g.croise > 1 && !g.craint && !H.gesteActuel && g.role !== 'balai') { H.geste('saluer'); if (mobile) { g.pause = 1.7; g.face = true; } g.salue = temps; }
        } else if (dj < 3) g.vuA = Math.max(g.vuA, temps - 40);
      }
      // Il allait passer dans l'objectif : il prend au large
      if (mobile && d < 2.1 && g.ecart <= 0) { const c = ctx.camera.position, s = (g.x - c.x) * Math.cos(g.angle) - (g.z - c.z) * Math.sin(g.angle) < 0 ? -1 : 1; g.ecart = 0.4; g.capEcart = g.angle + s * 0.95; }
      if (g.pause <= 0) g.face = g.pause > -0.5 && g.face;
      // Celui que le cheval a frôlé ne le quitte plus des yeux
      if (g.craint && cheval && chevalBouge) { const cx = cheval.x - g.x, cz = cheval.z - g.z; if (Math.hypot(cx, cz) < 15 && Math.abs(ecartAngle(g.angle, Math.atan2(cx, cz))) < 2.1) return corps.point(cheval.x, cheval.y + (monte ? 2.4 : 1.6), cheval.z); }
      if (dj < 4 && (g.face || g.craint || temps - g.salue < 3)) return corps.point(j.x, j.y + 1.6, j.z);
      return null;
    },
    /** Quelqu'un barre le chemin ? On le contourne, chacun par sa droite. Renvoie le cap à suivre, et dans g.gene la distance de l'obstacle. */
    eviter(g, cap, but) {
      const s = Math.sin(cap), c = Math.cos(cap), V = ctx.collisions.vivants; let pres = Math.min(2, but), sens = 0;
      for (let a = 0; a < 4; a++) for (let l = V[a], i = 0; i < l.length; i++) {
        const o = l[i]; if (o === g || o.absent || ensemble(g, o)) continue; const dx = o.x - g.x, dz = o.z - g.z, av = dx * s + dz * c, la = dx * c - dz * s;
        if (av > 0 && av < pres && Math.abs(la) < 0.4 + ctx.collisions.ampleur(o)) { pres = av; sens = la > -0.08 ? -1 : 1; }
      }
      g.gene = sens ? pres : 9; return cap + sens * (1.15 - pres * 0.4);
    },
    /** Ceux qui bougent ne traversent personne : ils cèdent tout devant quelqu'un d'arrêté, le héros ou Barq, la moitié devant un autre marcheur. */
    ecarter(dt) {
      const l = corps.actifs, C = ctx.collisions, max = dt * 3;
      for (let i = 0; i < l.length; i++) {
        const g = l[i]; if (!mobile(g) || g.perche || g.lie || g.etat === 4 || g.etat === 5) continue; let x = 0, z = 0;
        for (let a = 0; a < 4; a++) for (let v = C.vivants[a], n = 0; n < v.length; n++) {
          const o = v[n]; if (o === g || o.absent || o.perche || ensemble(g, o) || Math.abs(o.y - g.y) > 1.3) continue;
          const dx = g.x - o.x, dz = g.z - o.z, m = 0.24 + C.ampleur(o), d = Math.hypot(dx, dz); if (d >= m || d < 1e-4) continue; const e = ((m - d) / d) * (mobile(o) ? 0.5 : 1); x += dx * e; z += dz * e;
        }
        const f = Math.hypot(x, z); if (!f) continue; const k = Math.min(1, max / f); P.x = g.x + x * k; P.y = g.y; P.z = g.z + z * k; C.deplacer(P, NUL, dt, 0.27, 1.6); g.x = P.x; g.z = P.z;
      }
    },
  };
  return api;
}
