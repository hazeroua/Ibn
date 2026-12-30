/**
 * Un corps qui avance : Barq et ses quatre pieds, Abd al-Rahman et ses deux semelles.
 * Le jeu annonce chaque foulée ; ici on pose chaque pied à son instant, avec une vraie prise.
 */

/**
 * Appuis d'une foulée : [instant en part de foulée, poids].
 * pas : quatre temps égaux, deux par annonce · trot : deux pieds presque ensemble · galop : trois temps, puis la suspension · charge : quatre temps serrés
 */
const APPUIS = {
  pas: [[0, 0.62], [0.5, 0.72]], trot: [[0, 0.75], [0.045, 0.6]],
  galop: [[0, 0.9], [0.28, 0.75], [0.54, 1]], charge: [[0, 0.95], [0.13, 0.85], [0.34, 0.9], [0.48, 1]],
};

/** @param {object} M moteur : { ac, jouer } */
export function creerAllures(M) {
  const { ac } = M, S = { sol: 'terre', course: false, volume: 1, quand: 0, distance: 0, pan: 0 }; let der = 0, periode = 0.4, foulees = 0, repos = 4, soupir = 40, cote = 1;
  return {
    /** Une foulée de cheval. @param {{v:number, sol:string, eau?:boolean, distance?:number, pan?:number, monte?:boolean}} e */
    foulee({ v, sol, eau = false, distance = 0, pan = 0, monte = true }) {
      const m = ac.currentTime, A = APPUIS[v < 2.6 ? 'pas' : v < 6.4 ? 'trot' : v < 11 ? 'galop' : 'charge'], attendu = (v < 2.6 ? 0.85 : v < 6.5 ? 1.35 : v < 11 ? 3.1 : 4.4) / Math.max(0.5, v);
      // L'affichage tremble de quelques millièmes ; un cheval, non
      let t = m + 0.03; const e = der + periode - t; if (Math.abs(e) < 0.05) t += e * 0.7; periode = m - der < 1 ? periode + (attendu - periode) * 0.4 : attendu; der = t; foulees++;
      const force = 0.55 + Math.min(0.45, v * 0.036); S.sol = sol; S.course = v > 6.4; S.distance = distance; S.pan = pan;
      if (eau) { S.sol = 'eau'; S.volume = force; S.quand = t; M.jouer('sabot', S); } else for (const [u, g] of A) { S.volume = force * g * (0.9 + Math.random() * 0.15); S.quand = t + u * periode; M.jouer('sabot', S); }
      if (S.course && foulees % 2 === 0) { S.volume = 0.5 + 0.5 * Math.min(1, (v - 6) / 8); S.quand = t + periode * 0.56; M.jouer('souffle', S); }
      if (monte && foulees % 3 === 0) { S.volume = 0.8; S.quand = t + periode * 0.3; M.jouer('selle', S); }
    },
    /** Barq est là, tout près, à l'arrêt : il respire, et de loin en loin s'ébroue. */
    reposer(dt, { v = 0, distance = 0, pan = 0 }) {
      if (v > 3 || distance > 14) return;
      if ((repos -= dt) < 0) { repos = 6 + Math.random() * 5; M.jouer('souffle', { volume: 0.5, distance, pan }); }
      if ((soupir -= dt) < 0) { soupir = 50 + Math.random() * 60; M.jouer('ebrouer', { volume: 0.7, distance, pan }); }
    },
    /** Un pas d'homme. */
    pas({ v, sol, eau = false }) { cote = -cote; M.jouer('pas', { sol: eau ? 'eau' : sol, volume: (0.55 + Math.min(0.5, v * 0.08)) * (0.9 + Math.random() * 0.15), hauteur: v > 3.4 ? 1.05 : 1, pan: cote * 0.06 }); },
  };
}
