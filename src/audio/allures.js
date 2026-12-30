/**
 * Un corps qui avance : Barq et ses quatre pieds, ou Abd al-Rahman et ses deux semelles.
 * Le jeu annonce chaque foulée ; ici on pose les appuis à leur place, avec le souffle, le cuir et l'étoffe.
 */

/**
 * Appuis d'une foulée : [instant en part de foulée, pied (0-1 derrière, 2-3 devant), poids].
 * pas : quatre temps égaux, deux par annonce · trot : deux diagonales · galop : trois temps, puis la suspension · grand galop : quatre temps serrés.
 */
const APPUIS = {
  pas: [[[0, 0, 0.62], [0.5, 2, 0.72]], [[0, 1, 0.6], [0.5, 3, 0.7]]],
  trot: [[[0, 0, 0.72], [0.045, 3, 0.8]], [[0, 1, 0.72], [0.045, 2, 0.8]]],
  galop: [[[0, 0, 0.95], [0.27, 1, 0.72], [0.3, 2, 0.75], [0.54, 3, 1]]],
  charge: [[[0, 0, 0.95], [0.13, 1, 0.9], [0.34, 2, 0.95], [0.48, 3, 1]]],
};

/** @param {object} M moteur : { ac, jouer } */
export function creerAllures(M) {
  const { ac } = M; let der = 0, periode = 0.4, cote = 0, foulees = 0, gravier = 0, repos = 3, soupir = 30, pied = 1, effort = 0, inspire = 0, dernierPas = 0;

  return {
    /**
     * Une foulée de cheval. @param {{v:number, sol:string, eau?:boolean, distance?:number, pan?:number, monte?:boolean}} e
     */
    foulee({ v, sol, eau = false, distance = 0, pan = 0, monte = true }) {
      const m = ac.currentTime, nom = v < 2.6 ? 'pas' : v < 6.4 ? 'trot' : v < 11 ? 'galop' : 'charge', attendu = (v < 2.6 ? 0.85 : v < 6.5 ? 1.35 : v < 11 ? 3.1 : 4.4) / Math.max(0.5, v);
      // L'affichage tremble de quelques millièmes ; un cheval, non
      let t = m + 0.03; const e = der + periode - t; if (Math.abs(e) < 0.05) t += e * 0.7; periode = m - der < 1 ? periode + (attendu - periode) * 0.4 : attendu; der = t;
      const L = APPUIS[nom], A = L[cote++ % L.length], force = 0.55 + Math.min(0.45, v * 0.036), course = v > 6.4;
      for (const [u, p, g] of A) {
        const q = t + u * periode + (Math.random() - 0.5) * 0.007, volume = force * g * (0.88 + Math.random() * 0.2);
        M.jouer('sabot', { sol: eau ? 'eau' : sol, course, pied: p, volume, quand: q, distance, pan: pan + (p % 2 ? 0.09 : -0.09) });
      }
      foulees++;
      if (eau) M.jouer('eau', { volume: 0.4 + force * 0.6, quand: t + 0.02, distance, pan });
      else if (course && ['terre', 'pierre', 'sel', 'herbe'].includes(sol) && (gravier -= 1) < 0) { gravier = 1 + Math.random() * 3; M.jouer('gravier', { volume: (sol === 'herbe' ? 0.4 : 0.9) * force, quand: t + periode * 0.5, distance, pan: pan + Math.random() * 0.5 - 0.25 }); }
      // Au galop, le souffle est attaché aux jambes : une expiration par foulée, quand l'avant se pose
      if (course || (nom === 'trot' && foulees % 3 === 0)) M.jouer('expirer', { volume: course ? 0.45 + 0.55 * Math.min(1, (v - 6) / 8) : 0.3, quand: t + periode * (course ? 0.56 : 0.1), distance, pan });
      if (!monte) return;
      if (Math.random() < (nom === 'pas' ? 0.42 : 0.34)) M.jouer('cuir', { volume: 0.55 + Math.random() * 0.6, quand: t + Math.random() * periode, pan: Math.random() * 0.3 - 0.15 });
      if (Math.random() < 0.24) M.jouer('boucle', { volume: 0.5 + Math.random() * 0.6, quand: t + Math.random() * 0.1, pan: Math.random() * 0.4 - 0.2 });
      if (v > 7 && Math.random() < 0.3) M.jouer('etoffe', { volume: 0.3 + v * 0.035, quand: t + Math.random() * periode, pan: Math.random() < 0.5 ? -0.3 : 0.3 });
    },
    /** Barq ne court pas : il respire, broute, s'ébroue. `distance` : à l'oreille. */
    reposer(dt, { v = 0, distance = 0, pan = 0 }) {
      if (v > 3 || distance > 25) return;
      if ((repos -= dt) < 0) { repos = 3.2 + Math.random() * 3.6; if (Math.random() < 0.25 && v < 0.3 && distance > 1.5) M.jouer('brouter', { volume: 0.8, distance, pan }); else M.jouer('expirer', { long: true, volume: 0.4 + Math.random() * 0.25, distance, pan }); }
      if ((soupir -= dt) < 0) { soupir = 30 + Math.random() * 60; M.jouer('ebrouer', { volume: 0.7, distance, pan }); }
    },
    /** Un pas d'homme. @param {{v:number, sol:string, eau?:boolean, chausse?:string}} e */
    pas({ v, sol, eau = false, chausse = 'cuir', volume = 1 }) {
      const m = ac.currentTime, course = v > 3.4, f = (0.5 + Math.min(0.5, v * 0.075)) * volume; pied = -pied; if (m - dernierPas > 2.5) effort = 0; dernierPas = m; effort = Math.max(0, Math.min(1, effort + (course ? 0.055 : -0.05)));
      M.jouer('pas', { sol: eau ? 'eau' : sol, chausse, course, volume: f * (0.86 + Math.random() * 0.2), pan: pied * 0.07 });
      if (eau) M.jouer('eau', { volume: 0.3 * f }); if (Math.random() < (course ? 0.8 : 0.5)) M.jouer('tissu', { volume: (course ? 0.9 : 0.5) * (0.7 + Math.random() * 0.5), quand: m + 0.06 + Math.random() * 0.08, pan: -pied * 0.1 });
      if (effort > 0.35 && ++inspire % 2 === 0) M.jouer('haleine', { pied: (inspire / 2) % 2, volume: 0.35 + effort * 0.75, quand: m + 0.12 });
    },
  };
}
