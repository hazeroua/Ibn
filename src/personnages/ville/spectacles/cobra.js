/**
 * Le cobra du montreur : le corps épais, la coiffe ouverte dès qu'il se dresse, l'œil d'ambre sous une arcade dure, la langue qui goûte l'air.
 * [H] pour les serpents au cou et aux bras des montreurs (Léon l'Africain, plus tard) ; l'espèce, le cobra d'Afrique du Nord, est supposée [P].
 * Un seul maillage, réécrit sur place : aucune allocation par image. Repère du lieu, le panier à l'origine.
 */
import { Etabli, MAT } from '../../../monde/decors/etabli.js';
import { meler, lisse } from '../../../monde/damas/mailleur.js';
import { fbm } from '../../../coeur/hasard.js';

const ANN = 80, COTES = 16, LONG = 1.75, TAU = Math.PI * 2, SERRE = 1.9;
/** Distance au museau de chaque anneau : ils se serrent vers la tête, là où l'œil regarde. */
const L = Float32Array.from({ length: ANN + 1 }, (_, i) => LONG * (i / ANN) ** SERRE);
/** [distance au museau, demi-largeur, dessus, dessous] : museau court, joues larges, cou pincé, corps fort, queue fine. */
const PROFIL = [
  [0, 0.0002, 0.0002, 0.0002], [0.002, 0.0095, 0.0062, 0.005], [0.01, 0.0185, 0.0118, 0.008], [0.024, 0.0235, 0.0165, 0.0105], [0.042, 0.0298, 0.0182, 0.0125], [0.056, 0.0282, 0.0172, 0.0135], [0.072, 0.0222, 0.017, 0.0155], [0.1, 0.0215, 0.0195, 0.0185],
  [0.3, 0.028, 0.027, 0.0255], [0.6, 0.034, 0.033, 0.031], [0.95, 0.0355, 0.034, 0.032], [1.25, 0.027, 0.026, 0.0245], [1.52, 0.013, 0.0125, 0.012], [LONG, 0.0012, 0.0012, 0.0012],
];
const lire = (l, c) => { let k = 1; while (k < PROFIL.length - 1 && PROFIL[k][0] < l) k++; const a = PROFIL[k - 1], b = PROFIL[k], t = Math.min(1, (l - a[0]) / (b[0] - a[0])), s = c === 1 && l < 0.075 ? t * t * (3 - 2 * t) : t; return a[c] + (b[c] - a[c]) * s; };
const LARGE = L.map((l) => lire(l, 1)), DESSUS = L.map((l) => lire(l, 2)), DESSOUS = L.map((l) => lire(l, 3)), COIFFE = L.map((l) => lisse(0.062, 0.15, l) * (1 - lisse(0.2, 0.41, l)));
const plusPres = (l) => { let k = 0; for (let i = 0; i <= ANN; i++) if (Math.abs(L[i] - l) < Math.abs(L[k] - l)) k = i; return k; };
const OEIL = plusPres(0.026), BOUCHE = 0, NUQUE = plusPres(0.07);

/** Écailles brunes semées de clair, ventre crème, collier noir sous la gorge, larme sombre sous l'œil. */
function robe(u, l, graine) {
  const co = Math.cos(u * TAU), si = Math.sin(u * TAU), n = fbm(si * 1.6 + graine, l * 24 + co * 1.3, 3), dos = lisse(-0.6, -0.1, co), grain = Math.abs(Math.sin(Math.round(u * COTES) * 12.99 + Math.round((l / LONG) ** (1 / SERRE) * ANN) * 78.23) * 43758.5) % 1;
  let c = meler(0x5e4526, 0x2a1c10, 0.45 + 1.1 * n); c = meler(c, 0x9a7a48, 0.42 * lisse(0.55, 0.95, grain)); c = meler(c, 0x1a110b, 0.5 * lisse(0.2, 0.9, Math.sin(l * 19 + n * 4)));
  let ventre = meler(0xb89c64, 0x8a6e42, 0.4 + n); if (Math.round((l / LONG) ** (1 / SERRE) * ANN) % 2) ventre = meler(ventre, 0x5c4628, 0.4);
  if (l > 0.2 && l < 0.275) ventre = meler(ventre, 0x120b08, 0.9); else if (l > 0.32 && l < 0.35) ventre = meler(ventre, 0x1c120c, 0.6); // les colliers sombres de la gorge
  if (l < 0.062) { c = meler(c, 0x6e4e2a, 0.3); ventre = meler(ventre, 0xa88a58, 0.5); if (l > 0.021 && l < 0.036 && co < 0.3) { c = meler(c, 0x0c0806, 0.85); ventre = meler(ventre, 0x0c0806, 0.7); } }
  return meler(ventre, c, dos);
}

export function creerSerpent(graine = 1) {
  const A = new Etabli({ finesse: 0, graine });
  A.matiere(MAT.cuir).nappe(COTES, ANN, (u, v) => [Math.sin(u * TAU) * 0.02, Math.cos(u * TAU) * 0.02, v * LONG], (x, y, z, u, v) => robe(u, LONG * v ** SERRE, graine), { fermeU: true, envers: true });
  // Ce qui est dur suit la tête sans se déformer. x : côté, y : dessus, z : distance au museau
  const mou = A.sommets;
  for (const s of [-1, 1]) {
    A.matiere(MAT.satin).masse(s * 0.0193, 0.0052, 0.0255, 0.0049, 0.0048, 0.0056, 0x8e5a16, { n: 12, bosse: 0 }); A.masse(s * 0.0226, 0.0054, 0.025, 0.0024, 0.0031, 0.0032, 0x020101, { n: 9, bosse: 0 });
    A.matiere(MAT.cuir).tube([[s * 0.0125, 0.0085, 0.0115, 0.001], [s * 0.0198, 0.0088, 0.0185, 0.0026], [s * 0.0216, 0.0104, 0.0275, 0.0031], [s * 0.0205, 0.0122, 0.041, 0.0012]], 6, 0x2a1a10, { sub: 2 }); // l'arcade
    A.tube([[s * 0.0088, -0.0014, 0.0024, 0.0008], [s * 0.018, -0.002, 0.0102, 0.001], [s * 0.0229, -0.0026, 0.024, 0.001], [s * 0.0291, -0.0006, 0.041, 0.0007]], 4, 0x0a0605, { sub: 2 }); // la bouche, qui remonte
    A.masse(s * 0.0112, 0.0044, 0.0048, 0.0015, 0.0015, 0.0018, 0x060404, { n: 6, bosse: 0 });
  }
  const dur = A.sommets;
  // La langue, fourchue
  A.matiere(MAT.satin); A.tube([[0, -0.001, 0.004, 0.0015], [0, -0.001, -0.018, 0.0013], [0, -0.001, -0.026, 0.0012]], 4, 0x1c0808); for (const s of [-1, 1]) A.tube([[0, -0.001, -0.025, 0.0011], [s * 0.0045, 0.0005, -0.036, 0.0009], [s * 0.0095, 0.003, -0.044, 0.0003]], 4, 0x1c0808);
  const fin = A.sommets, maille = A.maille({ ombre: true, nom: 'cobra' }), g = maille.geometry, P = g.attributes.position, N = g.attributes.normal, p = P.array, n = N.array, p0 = Float32Array.from(p), n0 = Float32Array.from(n);
  maille.frustumCulled = false; maille.visible = false;

  /** Axe, dessus et côté de chaque anneau. */
  const X = new Float32Array((ANN + 1) * 3), H = new Float32Array((ANN + 1) * 3), E = new Float32Array((ANN + 1) * 3), T = new Float32Array((ANN + 1) * 3);
  let mode = 'panier', leve = 0, coiffe = 0, t = graine, cap = 0, suit = 0, coup = 9, langue = 1.5, haut = 0;

  /** Dressé : la colonne sort du panier en S, ondule avec un temps de retard, et la tête reste à plat, tournée vers ce qu'elle guette. */
  function dresse(dt, vers) {
    haut = 0.09 + 0.63 * leve; let e = vers - cap; e = Math.atan2(Math.sin(e), Math.cos(e)); cap += e * Math.min(1, dt * 2.2);
    const s = Math.sin(cap), c = Math.cos(cap), k = leve, elan = coup < 0.11 ? coup / 0.11 : Math.max(0, 1 - (coup - 0.11) / 0.8) ** 2, ample = 0.1 + 0.3 * suit; let i = ANN; while (i > 0 && L[i] > haut) i--;
    const base = i; let x = 0, y = 0.12, z = 0, l0 = haut;
    for (; i >= 0; i--) {
      const l = L[i], d = l0 - l, m = (l + l0) / 2, u = 1 - m / haut, col = 1 - lisse(0.055, 0.115, m); l0 = l;
      const av = (-0.42 * Math.sin(u * 4.3) * (1 - 0.5 * elan) + 0.12) * k * (1 - col) + elan * 0.95 * lisse(0, 0.5, u) * (1 - col) + (0.35 + 1.05 * k + 0.12 * Math.sin(t * 0.7)) * col;
      const co = ample * k * Math.sin(t * 1.15 - (1 - u) * 1.9) * Math.sin(0.4 + u * 3.2) * (1 - 0.75 * col), ca = Math.cos(av) * Math.cos(co) * d, f = Math.sin(av) * d, w = Math.sin(co) * d;
      x += s * f + c * w; y += ca; z += c * f - s * w; const j = i * 3; X[j] = x; X[j + 1] = y; X[j + 2] = z;
    }
    for (i = base + 1; i <= ANN; i++) { const q = L[i] - haut, a = q / 0.118 + cap + 2.4, r = (0.118 + 0.014 * Math.sin(q * 5)) * Math.min(1, q / 0.12), j = i * 3; X[j] = Math.sin(a) * r; X[j + 2] = Math.cos(a) * r; X[j + 1] = Math.max(0.03, 0.12 - q * 0.075); }
    return base;
  }
  /** Au cou : une boucle sur les épaules, la tête qui revient regarder le public. Repère du torse. */
  function cou() {
    for (let i = 0; i <= ANN; i++) { const s = L[i] / LONG, j = i * 3, a = -0.9 + s * 7.6, r = 0.165 + 0.02 * Math.sin(s * 9), bout = Math.max(0, (s - 0.72) / 0.28), deb = Math.max(0, 1 - s / 0.2); X[j] = Math.sin(a) * r * (1 + 0.25 * deb) + 0.03 * Math.sin(t * 1.1) * deb; X[j + 2] = Math.cos(a) * r * 0.88 + 0.02 + 0.16 * deb + 0.05 * bout; X[j + 1] = 0.215 - 0.02 * Math.cos(a) - 0.09 * s - 0.32 * bout ** 1.3 + 0.05 * deb * Math.sin(t * 0.8) + 0.05 * deb; }
    // La tête reste droite : c'est le cou qui plie
    const a = NUQUE * 3, b = a + 6; let dx = X[a] - X[b], dy = X[a + 1] - X[b + 1], dz = X[a + 2] - X[b + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    for (let i = 0; i < NUQUE; i++) { const q = L[NUQUE] - L[i], j = i * 3; X[j] = X[a] + dx * q; X[j + 1] = X[a + 1] + dy * q; X[j + 2] = X[a + 2] + dz * q; }
    return -1;
  }
  /** Repères, puis peau. `base` : dernier anneau de la colonne ; son dos regarde derrière lui, celui des anneaux couchés regarde le ciel. */
  function ecrire(base) {
    const s = Math.sin(cap), c = Math.cos(cap);
    for (let i = 0; i <= ANN; i++) {
      const j = i * 3, a = Math.max(0, i - 1) * 3, b = Math.min(ANN, i + 1) * 3; let tx = X[b] - X[a], ty = X[b + 1] - X[a + 1], tz = X[b + 2] - X[a + 2], l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let hx = 0, hy = 1, hz = 0; if (i <= base) { hx = s * ty; hy = -(s * tx + c * tz); hz = c * ty; } // côté × axe
      let q = hx * tx + hy * ty + hz * tz; hx -= q * tx; hy -= q * ty; hz -= q * tz; l = Math.hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l;
      if (i > base && i) { hx = H[a] * 0.6 + hx * 0.4; hy = H[a + 1] * 0.6 + hy * 0.4; hz = H[a + 2] * 0.6 + hz * 0.4; q = hx * tx + hy * ty + hz * tz; hx -= q * tx; hy -= q * ty; hz -= q * tz; l = Math.hypot(hx, hy, hz) || 1; hx /= l; hy /= l; hz /= l; }
      const ex = hy * tz - hz * ty, ey = hz * tx - hx * tz, ez = hx * ty - hy * tx, o = coiffe * COIFFE[i]; H[j] = hx; H[j + 1] = hy; H[j + 2] = hz; E[j] = ex; E[j + 1] = ey; E[j + 2] = ez; T[j] = tx; T[j + 1] = ty; T[j + 2] = tz;
      // La coiffe : des côtes qui s'écartent, minces au bord, creusées vers l'avant
      const W = LARGE[i] + (0.09 - LARGE[i]) * o, D = DESSUS[i] + (0.0135 - DESSUS[i]) * o, V = DESSOUS[i] + (0.0085 - DESSOUS[i]) * o, creux = 0.024 * o;
      for (let k = 0; k <= COTES; k++) {
        const u = (k / COTES) * TAU, si = Math.sin(u), co = Math.cos(u), h = co > 0 ? D : V, x = si * W, y = co * h - creux * si * si, r = (i * (COTES + 1) + k) * 3; p[r] = X[j] + ex * x + hx * y; p[r + 1] = X[j + 1] + ey * x + hy * y; p[r + 2] = X[j + 2] + ez * x + hz * y;
        const nb = co / h, na = si / W + (2 * creux * si * Math.abs(co) * Math.sign(co)) / (W * h), m = Math.hypot(na, nb) || 1; n[r] = (ex * na + hx * nb) / m; n[r + 1] = (ey * na + hy * nb) / m; n[r + 2] = (ez * na + hz * nb) / m;
      }
    }
    // Yeux, arcades et bouche, puis la langue : deux ou trois coups vifs, et plus rien
    const sort = langue < 0.75 ? Math.abs(Math.sin(langue * 12.6)) : 0;
    for (let v = mou; v < fin; v++) {
      const r = v * 3, lg = v >= dur, a = (lg ? BOUCHE : OEIL) * 3; let x = p0[r], y = p0[r + 1], z = p0[r + 2]; if (lg) { if (z < 0) { y += -z * 0.55 * Math.sin(langue * 46) * sort - z * z * 6; x *= sort; z *= sort; } } else z -= L[OEIL];
      p[r] = X[a] + E[a] * x + H[a] * y + T[a] * z; p[r + 1] = X[a + 1] + E[a + 1] * x + H[a + 1] * y + T[a + 1] * z; p[r + 2] = X[a + 2] + E[a + 2] * x + H[a + 2] * y + T[a + 2] * z;
      x = n0[r]; y = n0[r + 1]; z = n0[r + 2]; n[r] = E[a] * x + H[a] * y + T[a] * z; n[r + 1] = E[a + 1] * x + H[a + 1] * y + T[a + 1] * z; n[r + 2] = E[a + 2] * x + H[a + 2] * y + T[a + 2] * z;
    }
    P.needsUpdate = N.needsUpdate = true;
  }

  return {
    maille, triangles: g.index.count / 3, get mode() { return mode; }, get leve() { return leve; },
    /** 'panier' (et `leve` de 0 à 1) ou 'cou'. */
    passer(m) { mode = m; },
    /** Un coup de tête vers ce qu'il regarde, sans mordre. */
    frapper() { coup = 0; langue = 0; },
    /** o : { leve, coiffe (en plus de celle qu'il ouvre en se dressant), vers (angle), suit (0 il guette, 1 il suit la flûte) } */
    maj(dt, o) {
      t += dt; coup += dt; if ((langue += dt) > 0.8 && Math.random() < dt * 0.55) langue = 0;
      leve += ((o.leve ?? 0) - leve) * Math.min(1, dt * 1.5); suit += ((o.suit ?? 0) - suit) * Math.min(1, dt * 1.2); const ouvre = mode === 'cou' ? 0 : Math.max(o.coiffe ?? 0, 0.78 * lisse(0.25, 0.6, leve)); coiffe += (ouvre - coiffe) * Math.min(1, dt * 4);
      ecrire(mode === 'cou' ? cou() : dresse(dt, o.vers ?? 0));
    },
  };
}
