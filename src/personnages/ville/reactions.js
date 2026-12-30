// Ce que la rue remarque sur le moment : Barq qui passe, un cavalier trop pressé, quelqu'un qui bouscule. Rien n'est retenu. [F]
import { ecartAngle } from '../../coeur/hasard.js';

const MARCHE = 1, HALTE = 2, POSTE = 6;
const NOMS = { femme: 'Une passante', porteur: 'Un porteur', gamin: 'Un gamin', garde: 'Un garde', nomade: 'Un nomade', savant: 'Un lettré' };
const POUSSES = ['Mes pieds ! J’en ai besoin, des deux !', 'Il est grand, ton chien.', 'Doucement, la rue ne va pas s’élargir pour toi !', 'Passe, passe. Le cheval, pas toi.', 'Tiens, il a marché sur mon ombre.'];
const FACHES = ['Au galop, dans la rue ! Et ta mère le sait ?', 'Mes œufs ! Ah non, ils sont entiers. Mais tout de même !', 'Il va où, celui-là ? Le souk ne ferme pas !', 'Attrapez-le ! Enfin… quelqu’un d’autre que moi !'];
const HEURTS = ['Hé ! Je suis là, moi aussi.', 'Doucement. Je ne suis pas une porte.', 'Mon épaule te remercie.'];

export function creerReactions(ctx, corps) {
  let vx = 0, vz = 0, allure = 0, monte = false, temps = 0, ax = 0, az = 0, connu = false, grogne = 0;
  const P = { x: 0, y: 0, z: 0 }, NUL = { x: 0, y: 0, z: 0 }, mobile = (g) => g.vitesse > 0.15 || g.ecart > 0, ensemble = (g, o) => g.scene && g.scene === o.scene;
  /** Une phrase au passage du cheval, jamais deux de suite, jamais par-dessus un dialogue. */
  function grogner(g, liste) {
    if (temps < grogne || ctx.priere?.enCours || !ctx.interface?.rumeur || ctx.interface.ouvert || ctx.recit?.occupe || ctx.cameraJeu.prise) return;
    grogne = temps + 9; const t = liste[Math.floor(temps * 7.3) % liste.length]; g.corps.humain.parler(t); ctx.interface.rumeur(g.voix ?? NOMS[g.tenue] ?? 'Un passant', t, 0, { murmure: true });
  }
  return {
    gens: null, scenes: null,
    debut(dt, t) {
      temps = t; const j = ctx.joueur, p = j.position; monte = !!j.aCheval;
      if (connu && dt > 0) { vx += ((p.x - ax) / dt - vx) * Math.min(1, dt * 8); vz += ((p.z - az) / dt - vz) * Math.min(1, dt * 8); }
      ax = p.x; az = p.z; connu = true; allure = Math.hypot(vx, vz); if (allure > 25) { vx = vz = allure = 0; } // téléportation
    },
    /** Fait réagir g, et renvoie le point que cette réaction lui fait regarder, ou null : attention.js choisit alors. */
    regard(g, d) {
      const j = ctx.joueur.position, dx = g.x - j.x, dz = g.z - j.z, dj = Math.hypot(dx, dz), H = g.corps.humain, marche = g.etat === MARCHE || g.etat === 3, debout = marche || (monte && !g.assis && (g.etat === HALTE || g.etat === POSTE));
      if (Math.abs(j.y - g.y) < 2.5 && dj < 19) {
        // Sur la trajectoire : on se range, vite si c'est un cheval
        if (allure > 1.3 && debout && g.ecart <= 0) {
          const ux = vx / allure, uz = vz / allure, devant = dx * ux + dz * uz, cote = dx * uz - dz * ux;
          if (devant > 0 && devant < allure * 1.3 + 1 && Math.abs(cote) < (monte ? 1.7 : 0.8)) { const s = cote < 0 ? -1 : 1; g.ecart = 0.55; g.capEcart = Math.atan2(uz * s, -ux * s); if (monte && dj < 5) grogner(g, allure > 5.5 ? FACHES : POUSSES); }
        }
        if (temps - g.salue > 6 && !ctx.priere?.enCours) {
          // Bousculé : il se retourne et proteste. Frôlé au galop : il sursaute
          const heurt = !monte && dj < 0.62 && allure > 1.6 && !g.assis, frole = monte && dj < 2.4 && allure > 5.5;
          if (heurt || frole) { g.salue = temps; if (marche) { g.pause = frole ? 2.2 : 1.6; g.face = true; } if (g.am) { g.am.emotion = 'surprise'; g.am.force = 1; } if (frole) H.geste('peur'); else grogner(g, HEURTS); }
        }
      }
      // Il allait passer dans l'objectif : il prend au large
      if (marche && d < 2.1 && g.ecart <= 0) { const c = ctx.camera.position, s = (g.x - c.x) * Math.cos(g.angle) - (g.z - c.z) * Math.sin(g.angle) < 0 ? -1 : 1; g.ecart = 0.4; g.capEcart = g.angle + s * 0.95; }
      if (g.pause <= 0) g.face = g.pause > -0.5 && g.face;
      return dj < 4 && (g.face || temps - g.salue < 3) ? corps.point(j.x, j.y + 1.6, j.z) : null;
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
        const g = l[i]; if (!mobile(g) || g.etat === 4 || g.etat === 5) continue; let x = 0, z = 0;
        for (let a = 0; a < 4; a++) for (let v = C.vivants[a], n = 0; n < v.length; n++) {
          const o = v[n]; if (o === g || o.absent || ensemble(g, o) || Math.abs(o.y - g.y) > 1.3) continue;
          const dx = g.x - o.x, dz = g.z - o.z, m = 0.24 + C.ampleur(o), d = Math.hypot(dx, dz); if (d >= m || d < 1e-4) continue; const e = ((m - d) / d) * (mobile(o) ? 0.5 : 1); x += dx * e; z += dz * e;
        }
        const f = Math.hypot(x, z); if (!f) continue; const k = Math.min(1, max / f); P.x = g.x + x * k; P.y = g.y; P.z = g.z + z * k; C.deplacer(P, NUL, dt, 0.27, 1.6); g.x = P.x; g.z = P.z;
      }
    },
  };
}
