// Partir, s'arrêter, se tourner : un pied posé reste où il est sur le sol, quoi que fasse le corps, et ne change de place que par un pas.
// Départ : le poids passe sur une jambe et le buste s'avance, puis l'autre pied se lève. Arrêt : un demi-pas, le bassin finit sa course, l'autre pied le rejoint.
import { I, D } from './squelette.js';
import { adoucir, borner, frac } from './maths.js';
import { hauteur, lever, partAppui, rouler } from './poses.js';

const DEBOUT = 0, MARCHE = 1, ARRET = 2, JAMBES = [I.JAMBEG, I.JAMBED], TOUR = 2 * Math.PI;
/** Écart toléré entre un pied posé en marche et sa place dans la foulée, avant de le laisser suivre. */
const LAISSE = 0.6;
/** Longueur d'une jambe pliée de a radians. */
const CUISSE = D.hanche[1] - D.genou, TIBIA = D.genou - D.cheville, jambe = (a) => Math.sqrt(CUISSE * CUISSE + TIBIA * TIBIA + 2 * CUISSE * TIBIA * Math.cos(a));
const PORTE = jambe(0.09), VIEUX = jambe(0.3);
const tourner = (a) => a - TOUR * Math.round(a / TOUR);

export class Demarche {
  constructor(vif) {
    this.vif = vif; this.etat = DEBOUT; this.sol = new Float32Array(6); // par pied : x, z, lacet, à plat, dans le repère du corps
    this.repos = new Float32Array(12); this.dernier = new Float32Array(12); this.ecart = new Float32Array(12); this.leve = new Uint8Array(2); this.t = new Float32Array(2); this.dure = new Float32Array(2); this.lance = new Uint8Array(2); this.depuis = new Float32Array(12);
    this.haut = new Float32Array(2); this.pente = new Float32Array(2); this.vise = new Float32Array(4); this.lu = new Uint8Array(2); this.vol = new Float32Array(2).fill(1); this.bas = this.vbas = this.debout = 0; this.vhaut = new Float32Array(2); this.court = 1; this.x = this.y = this.z = this.angle = 0; this.neuf = true; this.lent = 0; this.avant = 0; this.age = 9; this.fin = 9; this.cote = 0; this.pause = 0; this.dernierPas = 1;
  }

  /** Avant les poses : déplace les appuis avec le sol, décide du départ et de l'arrêt. Rend la phase de la foulée. v : vitesse à l’échelle du corps ; taille : son échelle, maigre ou large. */
  suivre(dt, v, allure, phase, groupe, taille, calme) {
    const { sol, dernier } = this, a = groupe.rotation.y, px = groupe.position.x, pz = groupe.position.z;
    const dx = px - this.x, dz = pz - this.z, da = tourner(a - this.angle); const dy = (groupe.position.y - this.y) / taille.y; this.y = groupe.position.y; this.x = px; this.z = pz; this.angle = a;
    if (!calme || dx * dx + dz * dz > 0.7 || Math.abs(da) > 1.2) this.neuf = true;
    if (!this.neuf) {
      this.bas = Math.max(-0.076, this.bas - 0.9 * (dy - borner(dy, -0.025, 0.025))); // une marche prise d’un coup : les jambes l’absorbent
      const c1 = Math.cos(a), s1 = Math.sin(a), bx = (dx * c1 - dz * s1) / taille.x, bz = (dx * s1 + dz * c1) / taille.z, c = Math.cos(da), s = Math.sin(da);
      for (let i = 0; i < 2; i++) {
        this.haut[i] -= dy; this.vise[i] -= dy; let x = sol[3 * i], z = sol[3 * i + 1]; sol[3 * i] = x * c - z * s - bx; sol[3 * i + 1] = x * s + z * c - bz; sol[3 * i + 2] -= da;
        const D = this.depuis, j = 6 * i; x = D[j]; z = D[j + 2]; D[j] = x * c - z * s - bx; D[j + 2] = x * s + z * c - bz; D[j + 4] -= da;
      }
    }
    const l = Math.hypot(dx, dz), r = this.neuf || l < 0.002 ? 0 : Math.min(0.6, Math.abs(dy * taille.y) / l); this.court += (1 - 0.8 * r - Math.min(0.3, (0.08 * Math.abs(da)) / (dt || 1)) - this.court) * Math.min(1, dt * 6); // en côte et dans un escalier, le pas raccourcit
    this.lent += (v - this.lent) * Math.min(1, dt * 2.5); this.age += dt; this.fin += dt;
    const monte = v >= this.avant; this.avant = v;
    if (this.neuf) { this.etat = v > 0.15 ? MARCHE : DEBOUT; this.age = this.fin = 9; return phase; }
    if (this.etat !== MARCHE && v > 0.16 && monte) {
      // Le pied déjà en l'air continue ; sinon part celui qui est resté derrière
      const c = this.leve[0] ? 0 : this.leve[1] ? 1 : Math.abs(sol[1] - sol[4]) > 0.09 ? (sol[1] < sol[4] ? 0 : 1) : this.dernierPas ^ 1, enLair = this.leve[c];
      this.etat = MARCHE; this.cote = c; this.age = 0; this.pause = enLair ? 0 : this.vif ? 0.03 : 0.1; this.leve[0] = this.leve[1] = 0; this.lance[0] = this.lance[1] = this.dure[0] = this.dure[1] = 0;
      return frac(partAppui(allure) + (c ? 0.5 : 0) - 0.004);
    }
    if (this.etat === MARCHE && ((v < 0.6 * this.lent && v < 1 && !monte) || v < 0.1)) {
      this.etat = ARRET; this.fin = 0;
      const c = this.leve[0] ? 0 : this.leve[1] ? 1 : sol[1] < sol[4] ? 0 : 1; this.partir(c, this.leve[c] ? 0.24 : 0.28, this.leve[c]); if (this.leve[c ^ 1]) this.poser(c ^ 1);
    }
    return phase;
  }
  /** Allure la plus basse de la foulée pendant le premier pas, et quand on freine en courant : le pied ne reste ni en l'air ni loin derrière. */
  rythme(cadence) {
    if (this.etat !== MARCHE) return cadence; if (this.age < this.pause) return 0;
    const frein = this.lent > 2 ? adoucir(0.95, 0.75, this.avant / this.lent) : 0;
    return Math.max(cadence, 2.59 * frein, (this.vif ? 2.21 : 1.4) * adoucir(this.pause - 0.027, this.pause + 0.027, this.age) * (1 - adoucir(0.36, 0.595, this.age)));
  }
  partir(c, dure, enLair) { this.leve[c] = 1; this.lance[c] = enLair ? 1 : 0; this.t[c] = 0; this.dure[c] = dure; this.dernierPas = c; for (let i = 0; i < 6; i++) this.depuis[6 * c + i] = this.dernier[6 * c + i]; }
  /** Pose un pied là où il est ; surpris en l’air par un freinage, il descend, il ne tombe pas d’un coup. */
  poser(c, L = this.dernier, k = 6 * c) { const D = this.dernier, e = 6 * c, a = L[k + 3], l = L[k + 4], r = rouler(a); this.sol[3 * c] = L[k] - r * Math.sin(l); this.sol[3 * c + 1] = L[k + 2] - r * Math.cos(l); this.sol[3 * c + 2] = l; if (this.leve[c]) this.haut[c] += Math.max(0, D[e + 1] - lever(D[e + 3]) - 0.02); this.leve[c] = 0; }
  /** La place des pieds au repos, lue avant que la marche ne s'y mêle. */
  noter(P) { for (let c = 0; c < 2; c++) for (let i = 0; i < 6; i++) this.repos[6 * c + i] = P[JAMBES[c] + i]; }

  /** Après les poses : écrit la vraie place des pieds dans P. Q : la foulée entière ; wm : sa part. */
  corriger(P, Q, dt, phase, v, allure, wm, sol3, taille) {
    const { sol, dernier, ecart } = this;
    if (this.neuf) {
      this.neuf = false; for (let c = 0; c < 2; c++) { this.leve[c] = 0; const j = JAMBES[c]; for (let i = 0; i < 6; i++) { dernier[6 * c + i] = P[j + i]; ecart[6 * c + i] = 0; } this.poser(c); this.fouler(P, c, 9, sol3, taille); }
      return;
    }
    if (this.etat === MARCHE) { if (wm > 0.001) this.marcher(P, Q, phase, partAppui(allure), dt * (7 + 4 * allure), dt); else this.tenir(P); } else this.rester(P, dt, v);
    for (let c = 0; c < 2; c++) for (let i = 0; i < 6; i++) dernier[6 * c + i] = P[JAMBES[c] + i];
    for (let c = 0; c < 2; c++) this.fouler(P, c, dt, sol3, taille);
    // Le corps : il s'incline et passe sur sa jambe d'appui avant le premier pas ; à l'arrêt, il dépasse un peu ses pieds, puis revient
    const d = adoucir(0, 0.12, this.age) * (1 - adoucir(0.2, 0.62, this.age)), f = adoucir(0.1, 0.32, this.fin) * (1 - adoucir(0.36, 0.85, this.fin));
    if (d > 0) { const s = this.cote ? 1 : -1; P[I.B] += 0.028 * s * d; P[I.BR + 2] += 0.03 * s * d; P[I.BR] += (this.vif ? 0.05 : 0.065) * d; P[I.T] += 0.03 * d; P[I.H] -= 0.05 * d; P[I.B + 1] -= 0.012 * d; }
    if (f > 0 && this.etat !== MARCHE) { P[I.B + 2] += 0.032 * f; P[I.B + 1] -= 0.016 * f; P[I.T] += 0.035 * f; P[I.H] -= 0.025 * f; }
    const b = I.B + 1, e = Math.min(hauteur(P, 0, 0.837) + 0.5 * this.vol[0] * (1 - this.vol[0]), hauteur(P, 1, 0.837) + 0.5 * this.vol[1] * (1 - this.vol[1])) - P[b]; this.vbas = (this.vbas + 10 ** 2 * dt * (borner(e, -0.096, 0) - this.bas)) / (1 + 10 * dt) ** 2; P[b] += this.bas += this.vbas * dt; // le bassin, jamais plus haut que ne le permettent les jambes ; celle qui est en l'air ne le tire pas, et il remonte en douceur
  }
  /** Le sol sous ce pied : une marche le porte, une pente l'incline. En l'air, il regarde devant lui et se lève à temps ; posé, il ne lit plus rien. hauteurDe(x, y, z) : la fonction du jeu, ou rien. */
  fouler(P, c, dt, hauteurDe, taille) {
    const j = JAMBES[c], l = P[j + 4], sl = Math.sin(l), cl = Math.cos(l), r = rouler(P[j + 3]), y = lever(P[j + 3]);
    if (this.leve[c] || !this.lu[c] || dt > 1) {
      this.lu[c] = this.leve[c] ^ 1;
      const x = P[j] - r * sl, z = P[j + 2] - r * cl, t = hauteurDe ? this.lire(hauteurDe, x - 0.055 * sl, z - 0.055 * cl, taille) : 0, av = 0.095 + 0.5 * (1 - this.vol[c]), p = hauteurDe ? this.lire(hauteurDe, x + 0.095 * sl, z + 0.095 * cl, taille) : 0, m = hauteurDe && av > 0.1 ? this.lire(hauteurDe, x + av * sl, z + av * cl, taille) : p, pente = Math.abs(p - t) < 0.06 ? (p - t) / 0.15 : 0; this.vise[c] = pente ? t + 0.055 * pente : Math.max(t, p, m); this.vise[2 + c] = pente;
    }
    if (dt > 1) { this.haut[c] = this.vise[c]; this.vhaut[c] = 0; } else { this.vhaut[c] += borner((this.vhaut[c] + 60 ** 2 * dt * (this.vise[c] - this.haut[c])) / (1 + 60 * dt) ** 2 - this.vhaut[c], -1, 1); this.haut[c] += this.vhaut[c] * dt; } this.pente[c] += borner(this.vise[2 + c] - this.pente[c], -4 * dt, 4 * dt); const t = this.pente[c]; P[j + 1] += this.haut[c] + t * r; P[j] -= t * y * sl; P[j + 2] -= t * y * cl; P[j + 3] -= Math.atan(t);
  }
  /** Hauteur du sol sous un point du corps ; trop loin de lui (vide, mur), on n'en tient pas compte. */
  lire(hauteurDe, x, z, taille) { const c = Math.cos(this.angle), s = Math.sin(this.angle), u = x * taille.x, w = z * taille.z, h = (hauteurDe(this.x + u * c + w * s, this.y, this.z - u * s + w * c, 0.6) - this.y) / taille.y; return Math.abs(h) < 0.35 ? h : 0; }
  /** Debout, une jambe se tend et porte le poids ; l'autre genou se relâche. part : 1 à l'arrêt, 0 en marche. */
  dresser(P, part, vieux, dt) {
    if (part <= 0) { this.debout = P[I.B + 1]; return; } const L = vieux ? VIEUX : PORTE, g = hauteur(P, 0, L), d = hauteur(P, 1, L), k = adoucir(-0.022, 0.022, P[I.B] - (P[I.JAMBEG] + P[I.JAMBED]) / 2);
    const y = Math.min(d + (g - d) * k, g + 0.012, d + 0.012) - 0.012 * 4 * k * (1 - k); // en passant d'une jambe à l'autre, les deux fléchissent un peu
    this.debout += (borner(y, -0.1, 0.02) - this.debout) * Math.min(1, dt * 12); P[I.B + 1] += (this.debout - P[I.B + 1]) * part;
  }
  tenir(P) { for (let c = 0; c < 2; c++) this.planter(P, c, 0); }
  /** Un pied au sol, à sa place, roulé de a (talon levé si a > 0). */
  planter(P, c, a) { const j = JAMBES[c], s = 3 * c; const r = rouler(a), l = this.sol[s + 2]; P[j] = this.sol[s] + r * Math.sin(l); P[j + 1] = lever(a); P[j + 2] = this.sol[s + 1] + r * Math.cos(l); P[j + 3] = a; P[j + 4] = this.sol[s + 2]; P[j + 5] = Math.max(0, a); }

  marcher(P, Q, phase, d, vite, dt) {
    const { sol, dernier, ecart } = this;
    for (let c = 0; c < 2; c++) {
      const j = JAMBES[c], s = 3 * c, k = 6 * c, q = frac(phase + 0.5 * c), a = Q[j + 3], x = Q[j] - rouler(a) * Math.sin(Q[j + 4]), z = Q[j + 2] - rouler(a) * Math.cos(Q[j + 4]);
      if (q < d) {
        this.vol[c] = 1;
        if (!this.leve[c] && !this.leve[c ^ 1] && (Math.abs(tourner(sol[s + 2] - Q[j + 4])) > 0.555 || Math.hypot(sol[s] - x, sol[s + 1] - z) > 0.475)) this.partir(c, 0.3, 0); // trop tordu ou trop loin : un petit pas, plutôt que glisser
        if (this.leve[c] && this.t[c] < this.dure[c]) {
          const t = Math.min(1, (this.t[c] += dt) / this.dure[c]), w = adoucir(0, 1, t); for (let i = 0; i < 6; i++) P[j + i] = this.depuis[k + i] + (i === 4 ? tourner(Q[j + 4] - this.depuis[k + 4]) : Q[j + i] - this.depuis[k + i]) * w; P[j + 1] += 0.06 * Math.sin(Math.PI * t); continue;
        }
        if (this.leve[c]) { if (q < 0.1) this.poser(c, Q, j); else this.poser(c); }
        const ex = sol[s] - x, ez = sol[s + 1] - z, l = Math.hypot(ex, ez);
        if (l > LAISSE) { sol[s] = x + (ex * LAISSE) / l; sol[s + 1] = z + (ez * LAISSE) / l; }
        sol[s + 2] = Q[j + 4] + borner(tourner(sol[s + 2] - Q[j + 4]), -1.8, 1.8); this.planter(P, c, dernier[k + 3] + borner(a - dernier[k + 3], -vite, vite)); // le talon se décolle, il ne saute pas
      } else {
        // Il quitte le sol d'où il était vraiment ; l'écart s'éteint pendant qu'il passe
        const u = (q - d) / (1 - d); this.vol[c] = u; if (!this.leve[c] || this.dure[c]) { this.leve[c] = 1; this.dure[c] = 0; this.t[c] = u; this.dernierPas = c; for (let i = 0; i < 6; i++) ecart[k + i] = dernier[k + i] - Q[j + i]; ecart[k + 4] = tourner(ecart[k + 4]); }
        const g = Math.max(0, (u - this.t[c]) / (1 - this.t[c])), r = 1 - adoucir(0, 1, g), n = 1 - adoucir(0, 0.45, g); for (let i = 0; i < 6; i++) P[j + i] = Q[j + i] + ecart[k + i] * (i === 0 || i === 2 || i === 4 ? r : i === 1 ? 1 - adoucir(0, 0.9, g) : n);
        P[j + 1] = Math.max(P[j + 1], 0.087);
      }
    }
  }

  rester(P, dt, v) {
    const { sol, repos, depuis, dernier } = this, reste = Math.min(0.3, v * (this.vif ? 0.09 : 0.14));
    for (let c = 0; c < 2; c++) {
      const j = JAMBES[c], s = 3 * c, k = 6 * c, X = repos[k], Z = repos[k + 2] + reste, L = repos[k + 4];
      this.vol[c] = 1; if (!this.leve[c]) { // posé : il garde sa place, et son talon retombe doucement
        const a = dernier[k + 3] * Math.exp(-dt * (this.etat === ARRET && this.leve[c ^ 1] ? 1.5 : 9)); this.planter(P, c, a); continue;
      }
      const t = Math.min(1, (this.t[c] += dt) / this.dure[c]), w = this.lance[c] ? 1 - (1 - t) ** 2.4 : adoucir(0, 1, t), l = Math.hypot(depuis[k] - X, depuis[k + 2] - Z), h = Math.sin(Math.PI * t);
      P[j] = depuis[k] + (X - depuis[k]) * w; P[j + 2] = depuis[k + 2] + (Z - depuis[k + 2]) * w; P[j + 4] = depuis[k + 4] + tourner(L - depuis[k + 4]) * w;
      P[j + 1] = depuis[k + 1] + (0.085 - depuis[k + 1]) * (this.lance[c] ? t * t * t : w) + (this.lance[c] ? 0.02 * Math.sin(Math.PI * t) : Math.min(0.07, 0.022 + 0.13 * l) * h); P[j + 3] = depuis[k + 3] * (1 - w) + (this.lance[c] ? 0 : Math.min(0.4, 0.12 + l) * Math.sin(Math.PI * Math.min(1, t * 1.25)) * (1 - t)); P[j + 5] = depuis[k + 5] * (1 - w);
      if (t >= 1) { this.leve[c] = 0; sol[s] = P[j]; sol[s + 1] = P[j + 2]; sol[s + 2] = P[j + 4]; }
    }
    if (this.leve[0] || this.leve[1]) return;
    // Les deux pieds au sol : celui qui est trop loin de sa place fait un pas ; après le demi-pas de l'arrêt, l'autre rejoint
    let pire = 0, c = -1; for (let i = 0; i < 2; i++) { const l = Math.hypot(sol[3 * i] - repos[6 * i], sol[3 * i + 1] - repos[6 * i + 2] - reste) + 0.16 * Math.abs(tourner(sol[3 * i + 2] - repos[6 * i + 4])) + (i === this.dernierPas ? 0 : 0.012); if (l > pire) { pire = l; c = i; } }
    if (pire > (this.etat === ARRET ? 0.045 : 0.075)) this.partir(c, pire > 0.2 ? 0.26 : 0.32, 0); else if (v < 0.05) this.etat = DEBOUT;
  }
}
