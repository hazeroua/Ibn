// Ceux qui vont ensemble : une mère et son enfant par la main, deux amis qui marchent côte à côte. [F]
// Le second n'a pas de vie à lui tant qu'il accompagne : il va où va le premier, s'arrête avec lui, se tourne vers lui, passe la même porte.
// Si la prière ou un attroupement les sépare, chacun redevient un passant comme les autres, puis ils se retrouvent hors de vue.
import { amortir, amortirAngle } from '../../coeur/hasard.js';
import { jouerADeux } from '../corps/gestes_vrais.js';

const ABSENT = 0, MARCHE = 1, SORT = 4, ENTRE = 5;
/** Rangs, sur douze, dans le tour des passants (habitants.js) : [celui qui mène, celui qui suit, écart en mètres]. */
const PAIRES = [[6, 7, 0.46], [8, 11, 0.6]];

/** @param outils { R, placer, marcher, tenirPlace, disparaitre, quitterHalte, converser, causer } de vie.js */
export function creerLiens(ctx, gens, { R, placer, marcher, tenirPlace, disparaitre, quitterHalte, converser, causer }) {
  const passants = gens.filter((g) => g.role === 'passant' && !g.scene), couples = []; let adultes = 0;
  // Une fois sur deux, l'enfant est avec son père, qui le hisse sur ses épaules devant un spectacle
  for (let d = 0; d + 11 < passants.length; d += 12) for (const [a, b, r] of (d / 12) % 2 ? [[8, 7, 0.46]] : PAIRES) {
    const m = passants[d + a], s = passants[d + b]; if (!m || !s) continue; const petit = (s.modele?.taille ?? 1.7) < 1.45;
    s.avec = m; m.suivi = s; s.rayon = r; s.petit = petit; s.seuil = m.seuil; s.voisin = m.voisin; s.porte = m.porte = false; s.lampe = false; s.bras = !petit && adultes++ % 2 === 0; s.amis = !petit && !s.bras; if (s.bras) s.rayon = 0.5; couples.push(s);
  }
  const cote = (g, L, avance) => { const c = Math.cos(L.angle), s = Math.sin(L.angle); lieu.x = L.x + c * g.rayon + s * avance; lieu.z = L.z - s * g.rayon + c * avance; return lieu; }, lieu = { x: 0, z: 0 };
  const libre = (g) => !g.plages && !g.poste && g.halte?.type !== 'public';
  /** Vrai tant qu'ils sont ensemble. */
  const unis = (g) => { const L = g.avec; return !!L && L.etat !== ABSENT && g.etat === MARCHE && libre(g) && libre(L) && Math.hypot(L.x - g.x, L.z - g.z) < 9; };
  /** Bras dessus bras dessous : le second à gauche, son bras droit pris sous celui de l'autre. On se lâche dès que quelque chose les écarte. */
  function brasDessous(s, ok) {
    const L = s.avec, D = s.corps?.humain.carac.duo;
    if (!ok) { if (s.lie) { s.lie.arreter(); s.lie = null; } return; }
    if (D || s.corps.humain.gesteActuel || L.corps.humain.gesteActuel || Math.abs(Math.sin((s.angle - L.angle) / 2)) > 0.2) return;
    s.geste = L.geste = null; s.lie = jouerADeux(s, L, 'bras_dessous', { placer: false, regards: false }); if (!s.lie) { s.bras = false; s.amis = true; } // un manteau fermé : la main sur l'épaule
  }
  return {
    couples, unis,
    /** Le second apparaît et disparaît avec le premier, jamais sous les yeux du joueur. Vrai si c'est réglé. */
    decider(g) {
      const L = g.avec; if (!L || !libre(g)) return false;
      if (g.etat === ABSENT) {
        if (L.etat === ABSENT || !libre(L)) return true;
        if (L.etat === SORT && L.chez) { const p = L.chez; placer(g, p.dx, p.dz); g.y = 12; g.angle = L.angle; g.etat = SORT; g.ex = p.x; g.ez = p.z; g.apres = MARCHE; g.n = 0; g.perche = 0; return true; }
        const q = cote(g, L, -0.1); if (L.etat !== ENTRE && !R.vu(q.x, 12, q.z)) { placer(g, q.x, q.z); g.y = L.y; g.angle = L.angle; g.etat = MARCHE; g.n = 0; }
        return true;
      }
      if (unis(g)) return true;
      if (g.etat === MARCHE && !R.vu(g.x, g.y, g.z)) { disparaitre(g); return true; }
      return false;
    },
    /** La ville est posée d'un coup : il est à côté de l'autre. */
    poser(g) { const L = g.avec; if (!L) return false; if (L.etat === ABSENT) return true; const q = cote(g, L, 0); placer(g, q.x, q.z); g.y = L.y; g.angle = L.angle; g.etat = MARCHE; g.n = 0; return true; },
    accompagner(g, dt, d) {
      const L = g.avec; if (g.halte) quitterHalte(g); g.n = 0; if (L.etat === ENTRE) { g.etat = ENTRE; g.ex = L.ex; g.ez = L.ez; g.allure = 1.2; return; }
      const va = L.vitesse > 0.25, q = cote(g, L, va ? Math.max(0, (L.vitesse - 0.35) / 2) - (g.petit ? 0.12 : 0) : 0.06), l = Math.hypot(q.x - g.x, q.z - g.z);
      // Sur les épaules : il monte en une seconde, regarde de là-haut, redescend quand le père s'en va
      const haut = g.petit && !va && !!L.am?.scene && !L.assis && !L.modele?.fiche?.feminin && (g.modele?.taille ?? 2) < 1.36 && !ctx.priere?.enCours; g.perche = Math.max(0, Math.min(1, (g.perche ?? 0) + (haut && (g.perche || l < 0.3) ? dt : -dt) / 0.9));
      if (g.perche > 0) { const k = g.perche * g.perche * (3 - 2 * g.perche), s = Math.sin(L.angle), c = Math.cos(L.angle), e = (L.modele?.taille ?? 1.75) / 1.75; g.x = q.x + (L.x - 0.1 * s - q.x) * k; g.z = q.z + (L.z - 0.1 * c - q.z) * k; g.y = L.y + k * (1.45 * e - 0.3); g.angle = L.angle; g.vitesse = 0; g.assis = k > 0.35 ? 0.3 : false; return; }
      g.assis = false; g.y = L.y;
      if (g.ecart > 0 || va || l > 0.4) { g.allure = Math.min(2.4, Math.max(0.5, L.vitesse + l * 0.8)); g.pause = 0; marcher(g, q.x, q.z, dt, d, false); return; }
      tenirPlace(g, q.x, q.z, dt); g.vitesse = amortir(g.vitesse, 0, 8, dt); g.angle = amortirAngle(g.angle, g.am && L.am && L.pause > 0 && L.am.tourne > 0 && g.am.tourne === L.am.tourne ? Math.atan2(g.am.tx - g.x, g.am.tz - g.z) : L.angle - (g.petit ? 0.15 : 0.6), 4, dt); if (!g.petit) converser(g, dt, causer, 4, 10);
    },
    /** Le geste qui les tient : la main donnée, la main sur l'épaule. */
    geste(g) {
      const o = g.avec ?? g.suivi; if (g.bras && g.corps) brasDessous(g, !!o?.corps && g.etat === MARCHE && g.vitesse < 1.7 && !g.assis && !ctx.priere?.enCours && unis(g) && Math.hypot(o.x - g.x, o.z - g.z) < 0.72);
      if (!o?.corps || g.vitesse > 2 || (g.etat !== MARCHE && g.etat !== 2) || (g.assis && !g.perche)) return null; const s = g.avec ? g : o; if (!unis(s) || Math.hypot(o.x - g.x, o.z - g.z) > 0.85) return null;
      if (s.perche > 0.3) return g === s ? null : 'porter_enfant'; if (s.petit) return g === s ? 'main_donnee' : 'main_tenue'; return g === s && s.amis ? 'main_epaule' : null;
    },
  };
}
