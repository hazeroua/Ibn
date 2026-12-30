// Passer d'un geste à l'autre sans fondu : le nouveau commence tout de suite, et seul l'écart avec l'ancien s'éteint, avec son élan.
// Les pieds, eux, ne glissent pas : chacun reste posé, puis rejoint sa place par un petit pas, l'un après l'autre.
import { I } from './squelette.js';
import { adoucir, borner } from './maths.js';
import { rebaser } from './gestes_donnees.js';

const N = I.TAILLE, JAMBES = [I.JAMBEG, I.JAMBED], PLACES = [I.B, I.JAMBEG, I.JAMBED], FIN = 1.4, PAS = 0.3;
/** Temps pour perdre la moitié de l'écart : le bras est vif, le bassin plus lourd. */
const DEMI = new Float32Array(N).fill(0.1); for (let i = 0; i < I.V; i++) DEMI[i] = 0.15; for (let i = I.V; i < I.C; i++) DEMI[i] = 0.13; for (let i = I.JAMBEG; i < N; i++) DEMI[i] = 0.15;
/** Les valeurs du pied (place, angles, orteils) avancent par pas ; le genou suit comme le reste. */
const PIED = new Uint8Array(N); for (const j of JAMBES) for (let i = 0; i < 6; i++) PIED[j + i] = 1;
const LACETS = [I.BR + 1, I.JAMBEG + 4, I.JAMBED + 4], TOUR = 2 * Math.PI;

export class Inertie {
  constructor() { this.avant = new Float32Array(N); this.avant2 = new Float32Array(N); this.ecart = new Float32Array(N); this.elan = new Float32Array(N); this.dt = 0; this.age = 99; this.demande = false; this.vu = 0; this.premier = 0; this.lent = 1; this.pose = new Float32Array(N); this.reste = new Float32Array(2); this.leve = new Float32Array(2); }
  /** À appeler quand le geste change : l'écart sera pris à la prochaine image. */
  lancer() { this.demande = this.vu > 1; }
  /** La personne change de place dans la même image (fin d'un geste à deux) : son passé la suit. */
  deplacer(base, pas) { for (const L of [this.avant, this.avant2]) { rebaser(L, base); for (const k of PLACES) { L[k] *= pas; L[k + 2] *= pas; } } this.demande = true; }
  /** La personne rejoint sa place (de S vers B, en ce moment en C : { x, z, angle }) : un pied posé reste où il est au sol, puis va d'un pas là où il doit finir. e : échelle du corps. */
  marcher(P, S, B, C, e) {
    for (let c = 0; c < 2; c++) {
      const j = JAMBES[c], k = this.reste[c], x1 = P[j] - this.ecart[j] * k, z1 = P[j + 2] - this.ecart[j + 2] * k, x0 = x1 + this.ecart[j], z0 = z1 + this.ecart[j + 2];
      const cs = Math.cos(S.angle), ss = Math.sin(S.angle), cb = Math.cos(B.angle), sb = Math.sin(B.angle), cc = Math.cos(C.angle), sc = Math.sin(C.angle);
      const ax = S.x + (x0 * cs + z0 * ss) * e, az = S.z + (-x0 * ss + z0 * cs) * e, bx = B.x + (x1 * cb + z1 * sb) * e, bz = B.z + (-x1 * sb + z1 * cb) * e, x = (bx + (ax - bx) * k - C.x) / e, z = (bz + (az - bz) * k - C.z) / e;
      P[j] = x * cc - z * sc; P[j + 2] = x * sc + z * cc; P[j + 1] += Math.min(0.08, 0.12 * Math.hypot(ax - bx, az - bz)) * this.leve[c];
      const y1 = P[j + 4] - this.ecart[j + 4] * k; let d = S.angle + this.ecart[j + 4] - B.angle; d -= TOUR * Math.round(d / TOUR); let y = y1 + B.angle + d * k - C.angle; y -= TOUR * Math.round(y / TOUR); P[j + 4] = y;
    }
  }
  corriger(P, dt) {
    const { avant, avant2, ecart, elan } = this;
    if (this.demande) {
      this.demande = false; this.age = 0; const d = this.dt > 1e-4 ? 1 / this.dt : 0;
      for (let i = 0; i < N; i++) { ecart[i] = avant[i] - P[i]; elan[i] = borner((avant[i] - avant2[i]) * d, -4, 4); }
      for (let k = 0; k < 3; k++) ecart[LACETS[k]] -= TOUR * Math.round(ecart[LACETS[k]] / TOUR);
      this.pose.set(avant);
      // Le pied le plus loin de sa place part le premier
      const g = Math.hypot(ecart[I.JAMBEG], ecart[I.JAMBEG + 2]), q = Math.hypot(ecart[I.JAMBED], ecart[I.JAMBED + 2]); this.premier = q > g ? 1 : 0;
      // Une main qui revient de loin prend un peu plus de temps
      let m = 0; for (const b of [I.BRASG, I.BRASD]) m = Math.max(m, Math.hypot(ecart[b], ecart[b + 1], ecart[b + 2])); this.lent = 1 + 0.6 * adoucir(0.35, 0.9, m);
    }
    this.reste[0] = this.reste[1] = this.leve[0] = this.leve[1] = 0;
    if (this.age < FIN) {
      this.age += dt;
      for (let i = 0; i < N; i++) {
        if (PIED[i]) continue;
        const y = (2 * Math.LN2) / (DEMI[i] * this.lent), e = Math.exp(-y * dt), j = elan[i] + ecart[i] * y; ecart[i] = e * (ecart[i] + j * dt); elan[i] = e * (elan[i] - j * y * dt); P[i] += ecart[i];
      }
      for (let c = 0; c < 2; c++) {
        const j = JAMBES[c], t = (this.age - (c === this.premier ? 0.04 : PAS)) / PAS, k = 1 - adoucir(0, 1, t); if (k <= 0) continue; this.reste[c] = k; if (t > 0) this.leve[c] = Math.sin(Math.PI * t);
        // Tant qu'il n'est pas reparti, le pied reste à sa place exacte, même si le nouveau geste avance déjà
        for (let i = 0; i < 6; i++) ecart[j + i] = this.pose[j + i] - P[j + i]; ecart[j + 4] -= TOUR * Math.round(ecart[j + 4] / TOUR);
        const l = Math.hypot(ecart[j], ecart[j + 2]); for (let i = 0; i < 6; i++) P[j + i] += ecart[j + i] * k;
        if (t > 0) P[j + 1] += Math.min(0.06, 0.012 + l * 0.3) * adoucir(0.01, 0.03, l + 0.1 * Math.abs(ecart[j + 4])) * Math.sin(Math.PI * t);
      }
    }
    avant2.set(avant); avant.set(P); this.dt = dt; if (this.vu < 2) this.vu++;
  }
}
