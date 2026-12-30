/**
 * Ce qui sonne parce que c'est là : une fontaine, un feu, l'eau, un forgeron au travail, une bête visible, les gens autour de soi.
 * Chaque son part de sa vraie place. Une chose qu'on ne peut pas voir ne fait pas de bruit.
 */
import { EN_IFRIQIYA, REGION } from '../regions/region.js';

/** Sources fixes : { nom, x, z, ref : distance de moitié, portee, volume, soir : la nuit seulement } */
const SOURCES = {
  ifriqiya: [
    { nom: 'fontaine', x: 30, z: -14, ref: 6, portee: 34, volume: 0.6 }, { nom: 'fontaine', x: 68.2, z: 57, ref: 3, portee: 14, volume: 0.35 }, // la place ; la cour de la maison
    { nom: 'fontaine', x: 1180, z: 1280, ref: 14, portee: 80, volume: 0.5 }, { nom: 'fontaine', x: -186, z: -632, ref: 7, portee: 40, volume: 0.6 }, // la source de l'oasis ; la noria
    { nom: 'feu', x: 640, z: 944, ref: 5, portee: 40, volume: 0.8 }, // le feu des nomades
  ],
  fes: [{ nom: 'feu', x: -276, z: 22, ref: 5, portee: 40, volume: 0.8, soir: true }], route: [],
}[REGION] ?? [];
/** Le poulailler du souk : le coq chante au lever du jour. */
const COQ = { x: 50, z: 20.5 };
/** « marteler » sert aussi aux laveuses, aux babouchiers… : ceux-là ne frappent pas le fer. */
const SANS_FER = /laveuse|babouch|meules|bourrelier|menuisier/i;
/** Fabrique d'une bête de la ville -> son cri. */
const CRIS = { creerAne: 'ane', creerChevre: 'chevre' };
const ATTENTES = { ane: [50, 90], chevre: [14, 26], mouton: [9, 20], dromadaire: [25, 45] };

/** @param {object} ctx @param {object} M moteur @param {object} O oreille { x, y, z } @param {(p:{x:number,z:number}, d:number) => number} versLa côté d'un point */
export function creerCauses(ctx, M, O, versLa) {
  const attente = { ane: 12, chevre: 6, mouton: 4, dromadaire: 10, coq: 5 }, pres = {}, eau = { x: 0, z: 0 }; let frappe = 0, artisan = null, presse = 0, tic = 0;
  for (const s of SOURCES) s.cle = `${s.nom}_${s.x}`;
  const loin = (p) => Math.hypot(p.x - O.x, p.z - O.z), gens = () => ctx.pnj?.foule?.gens ?? ctx.tunis?.gens?.gens ?? null;
  const retenir = (cri, p) => { const d = loin(p); if (!pres[cri] || d < pres[cri].d) { const q = pres[cri] ??= { x: 0, z: 0, d: 0 }; q.x = p.x; q.z = p.z; q.d = d; } };

  /** Les bêtes montrées en ce moment ; pour chaque cri, la plus proche. */
  function regarder() {
    for (const c in pres) pres[c] = null; const F = ctx.pnj?.foule;
    for (const b of F?.betes?.betes ?? []) if (b.dehors && CRIS[b.fait.name]) retenir(CRIS[b.fait.name], b);
    for (const m of F?.campagne?.troupeaux?.moutons ?? []) if (m.b.groupe.visible) retenir('mouton', m);
    for (const w of F?.campagne?.caravane?.betes ?? []) if (w.b.groupe.visible) retenir('dromadaire', w);
    if (EN_IFRIQIYA) for (const a of ctx.ANCRES_LIEUX?.dromadaires ?? []) retenir('dromadaire', a);
  }
  /** Compte les gens autour de soi, et trouve l'artisan qui frappe le fer le plus près. */
  function compter() {
    let n = 0, dm = 45; artisan = null;
    for (const g of gens() ?? []) { if (!g.etat) continue; const d = loin(g); if (d < 20) n++; if (d < dm && g.tient === 'marteler' && !SANS_FER.test(g.nom ?? '')) { dm = d; artisan = g; } }
    presse = Math.max(0, Math.min(1, (n - 3) / 12));
  }
  /** L'eau la plus proche : la mer et le lac à Tunis (niveau zéro, donc jamais une flaque), les moulins de l'oued à Fès. @returns {number} distance, ou l'infini */
  function chercherEau() {
    if (!EN_IFRIQIYA) { let dm = Infinity; for (const m of ctx.tunis?.eaux?.moulins ?? []) { const d = loin(m); if (d < dm) { dm = d; eau.x = m.x; eau.z = m.z; } } return dm; }
    const T = ctx.terrain; if (!T?.niveauEau) return Infinity;
    for (const r of [6, 16, 35, 70, 120]) for (let k = 0; k < 8; k++) { const x = O.x + Math.sin(k * 0.7854) * r, z = O.z + Math.cos(k * 0.7854) * r; if (T.niveauEau(x, z) === 0 && T.hauteur(x, z) < -0.05) { eau.x = x; eau.z = z; return r; } }
    return Infinity;
  }

  return {
    /** 0 à 1 : les gens autour du joueur. */
    get presse() { return presse; },
    /** Dix fois par seconde. `muet` : une cinématique occupe l'oreille. */
    maj(dt, heure, muet) {
      const priere = !!ctx.priere?.enCours;
      if ((tic -= dt) < 0) {
        tic = 0.5; regarder(); compter();
        for (const s of SOURCES) { const d = loin(s), oui = !muet && d < s.portee && (!s.soir || heure > 17.6 || heure < 5.6); M.tenir(s.cle, s.nom, oui ? s.volume * Math.min(1, (1 - d / s.portee) * 3) / (1 + (d / s.ref) ** 1.4) : 0, versLa(s, d), 0.4); }
        const d = muet ? Infinity : chercherEau(), ref = EN_IFRIQIYA ? 30 : 10, portee = EN_IFRIQIYA ? 200 : 70; M.tenir('eau', EN_IFRIQIYA ? 'rivage' : 'fontaine', d < portee ? 0.8 / (1 + (d / ref) ** 1.4) : 0, d < portee ? versLa(eau, d) * Math.min(1, d / 30) : 0, 1.2);
      }
      if (muet) return;
      // Un marteau par coup de bras : le geste dure 1,15 s. Pendant la prière, il se tait.
      if (artisan && !priere) { if ((frappe -= dt) < 0) { frappe += 1.15; if (frappe < 0) frappe = 1.15; const d = loin(artisan); M.jouer('marteau', { volume: 0.8 + Math.random() * 0.2, distance: d, pan: versLa(artisan, d), ambiant: true }); } } else frappe = 0;
      const nuit = heure < 5.5 || heure > 20;
      for (const c in ATTENTES) { if ((attente[c] -= dt) > 0) continue; const p = pres[c]; if (!p || priere) { attente[c] = 3; continue; } const [a, b] = ATTENTES[c]; attente[c] = (a + Math.random() * (b - a)) * (nuit ? 3 : 1); M.jouer(c, { distance: p.d, pan: versLa(p, p.d), ambiant: true }); }
      if (EN_IFRIQIYA && heure > 5.2 && heure < 8 && (attente.coq -= dt) < 0) { attente.coq = 25 + Math.random() * 30; const d = loin(COQ); M.jouer('coq', { distance: d, pan: versLa(COQ, d), ambiant: true }); }
    },
  };
}
