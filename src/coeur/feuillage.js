/**
 * Planche de feuilles peintes sur canvas : une seule texture pour toute la végétation.
 * Les teintes sont presque blanches (la couleur vient des sommets) ; l'alpha découpe les feuilles.
 * Les niveaux réduits sont calculés ici pour que les touffes ne maigrissent pas avec la distance.
 */
import * as THREE from 'three';
import { creerHasard } from './hasard.js';

const T = 1024, HT = 1536, C = 256, RANGS = HT / C;
const NOMS = ['bois', 'masse', 'olivier', 'buisson', 'laurier', 'cypres', 'pin', 'petales', 'palme', null, 'herbe', 'alfa', 'coquelicot', 'marguerite', 'roseau', null,
  'chardon', 'folle', 'chaume', 'epineux', 'fenouil', 'caprier', 'vigne', 'brindilles'];
const SILHOUETTES = ['olivierS', 'palmierS', 'cypresS', 'pinS']; // quatre quarts de la dernière case

/** Rectangle [u0, v0, u1, v1] d'un dessin ; v0 est le haut du dessin. */
export const CASES = {};
NOMS.forEach((n, i) => {
  if (!n) return;
  const x = (i % 4) * C, y = (i >> 2) * C, l = n === 'palme' ? 2 * C : C, m = 3;
  CASES[n] = [(x + m) / T, (y + m) / HT, (x + l - m) / T, (y + C - m) / HT];
});
SILHOUETTES.forEach((n, i) => {
  const x = 3 * C + (i % 2) * 128, y = 3 * C + (i >> 1) * 128;
  CASES[n] = [(x + 2) / T, (y + 2) / HT, (x + 126) / T, (y + 126) / HT];
});

const gris = (v, chaud = 0) => `rgb(${Math.min(255, v + chaud) | 0},${Math.min(255, v) | 0},${Math.min(255, v - chaud) | 0})`;

/** Feuille en amande, courbée. */
function feuille(g, x, y, angle, L, l, teinte, courbe = 0) {
  g.save(); g.translate(x, y); g.rotate(angle);
  g.fillStyle = teinte;
  g.beginPath(); g.moveTo(0, 0);
  g.quadraticCurveTo(L * 0.45, -l + courbe, L, courbe);
  g.quadraticCurveTo(L * 0.45, l + courbe, 0, 0);
  g.fill(); g.restore();
}

/** Touffe ronde : les feuilles sombres dessous, les claires dessus, la pointe vers l'extérieur. */
function touffe(g, h, cx, cy, Rx, Ry, n, L, l, evase = 1.3, argent = 0) {
  const f = [];
  for (let i = 0; i < n; i++) {
    const r = Math.sqrt(h()), a = h() * 6.283, bord = 1 - (L * 0.75) / Math.min(Rx, Ry);
    f.push({ x: cx + Math.cos(a) * r * Rx * bord, y: cy + Math.sin(a) * r * Ry * bord, a: a + (h() - 0.5) * evase, v: 140 + 60 * (i / n) + h() * 50 - Math.sin(a) * r * 22, L: L * (0.7 + h() * 0.55) });
  }
  f.sort((a, b) => a.v - b.v);
  for (const q of f) {
    const envers = h() < argent;
    feuille(g, q.x, q.y, q.a, q.L, l * (0.8 + h() * 0.5), envers ? `rgb(${q.v + 22 | 0},${q.v + 26 | 0},${Math.min(255, q.v + 48) | 0})` : gris(q.v, 6), (h() - 0.5) * l * 1.5);
  }
}

/** Brins courbes partant du pied, du sombre au clair. */
function brins(g, h, n, haut, ouvert, epais, plumes = false) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n * 2 - 1, x0 = 128 + t * 26 + (h() - 0.5) * 12, H = haut * (0.55 + h() * 0.45) * (1 - Math.abs(t) * 0.25), x1 = x0 + (t + (h() - 0.5) * 0.7) * ouvert, y1 = 252 - H;
    const mx = x0 + (x1 - x0) * 0.25, my = 252 - H * 0.72, e = epais * (0.7 + h() * 0.6), v = 0.82 + h() * 0.2;
    const d = g.createLinearGradient(0, 254, 0, y1);
    d.addColorStop(0, gris(128 * v)); d.addColorStop(0.5, gris(205 * v, 4)); d.addColorStop(1, gris(255 * v, 8));
    g.fillStyle = d;
    g.beginPath(); g.moveTo(x0 - e, 256); g.quadraticCurveTo(mx - e, my, x1, y1); g.quadraticCurveTo(mx + e, my, x0 + e, 256); g.fill();
    if (plumes && i % 3 === 1) { // panache de roseau
      for (let k = 0; k < 26; k++) feuille(g, x1 + (h() - 0.5) * 5, y1 + 4 + k * 1.7, -Math.PI / 2 + (h() - 0.5) * 1.5, 15, 2.6, `rgb(255,${225 + h() * 20 | 0},${170 + h() * 30 | 0})`);
    }
  }
}

/** Palme : nervure au milieu, folioles serrées qui s'inclinent vers la pointe. */
function palme(g, h) {
  const L = 500;
  for (let k = 0; k < 74; k++) {
    const u = k / 73, x = 18 + u * (L - 44), long = 112 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.13 + u * 0.83)), 0.7) + 10, a = 1.12 - u * 0.62;
    for (const c of [-1, 1]) feuille(g, x, 128, c * (a + (h() - 0.5) * 0.12), long * (0.9 + h() * 0.16), 5.2, gris(168 + h() * 60 + u * 22, 5), c * -5);
  }
  g.strokeStyle = gris(235, 14); g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(3, 128); g.lineTo(L - 40, 128); g.stroke();
}

function fleurettes(g, h, petale, coeur, n) {
  for (let i = 0; i < n; i++) {
    const x = 36 + (i / (n - 1)) * 184, y = 56 + h() * 92, r = 19 + h() * 7;
    g.strokeStyle = 'rgb(108,138,64)'; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(128 + (x - 128) * 0.45, 256); g.quadraticCurveTo(x, 200, x, y); g.stroke();
    feuille(g, 128 + (x - 128) * 0.6, 236, -Math.PI / 2 + (x - 128) * 0.012, 46, 6, 'rgb(122,150,72)');
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * 6.283 + h();
      g.fillStyle = petale(h()); g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.52, y + Math.sin(a) * r * 0.36, r * 0.56, r * 0.42, a, 0, 6.3); g.fill();
    }
    g.fillStyle = coeur; g.beginPath(); g.ellipse(x, y + 1, r * 0.3, r * 0.22, 0, 0, 6.3); g.fill();
  }
}

/** Arbres entiers, pour le grand lointain. */
function silhouettes(g, h) {
  const tronc = (x, y0, y1, l) => { g.strokeStyle = 'rgb(190,128,120)'; g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 5, (y0 + y1) / 2, x, y1); g.stroke(); };
  const dans = (i, f) => { g.save(); g.translate((i % 2) * 128, (i >> 1) * 128); f(); g.restore(); };
  dans(0, () => { tronc(64, 128, 78, 9); tronc(60, 90, 60, 5); touffe(g, h, 38, 62, 33, 26, 150, 9, 2.6, 2, 0.3); touffe(g, h, 90, 60, 33, 27, 150, 9, 2.6, 2, 0.3); touffe(g, h, 64, 40, 40, 30, 220, 9, 2.6, 2, 0.3); });
  dans(1, () => {
    tronc(64, 128, 46, 7);
    for (let i = 0; i < 15; i++) {
      const a = -Math.PI * (i / 14) * 1.16 + 0.25, x = 64 + Math.cos(a) * 54, y = 46 + Math.sin(a) * 34 + 22;
      g.strokeStyle = gris(165 + h() * 70, 5); g.lineWidth = 5.5; g.beginPath(); g.moveTo(64, 44); g.quadraticCurveTo(64 + Math.cos(a) * 34, 36 + Math.sin(a) * 40, x, y); g.stroke();
    }
  });
  dans(2, () => {
    tronc(64, 128, 112, 7);
    for (let i = 0; i < 420; i++) { const t = h(), r = 27 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)), 0.75) * (1 - t * 0.45); feuille(g, 64 + (h() * 2 - 1) * r, 120 - t * 108, -Math.PI / 2 + (h() - 0.5) * 0.7, 11, 2.6, gris(140 + h() * 90, 5)); }
  });
  dans(3, () => { tronc(64, 128, 50, 7); touffe(g, h, 34, 46, 32, 17, 130, 8, 2.4, 2.5); touffe(g, h, 92, 46, 34, 17, 130, 8, 2.4, 2.5); touffe(g, h, 64, 32, 42, 21, 200, 8, 2.4, 2.5); });
}

/** Tige courbe du pied (128, 256) vers (x, y), qui s'affine. Renvoie l'angle du bout. */
function tige(g, x0, x, y, l, teinte, plie = 0) {
  g.strokeStyle = teinte; g.lineWidth = l; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x0, 256); g.quadraticCurveTo(x0 + (x - x0) * 0.2, y + (256 - y) * 0.35, x + plie, y); g.stroke();
}
/** Plantes des friches, des haies et des murs. Celles qui ont leur couleur propre la portent ; les autres restent claires. */
const SAUVAGES = {
  chardon(g, h) {
    for (let i = 0; i < 5; i++) {
      const x = 48 + i * 40 + (h() - 0.5) * 16, y = 44 + h() * 80, x0 = 128 + (x - 128) * 0.25;
      tige(g, x0, x, y, 4.5, gris(196, 10));
      for (let k = 0; k < 11; k++) { const t = k / 11, a = -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.9 + h() * 0.4), px = x0 + (x - x0) * t * t, py = 250 - (250 - y) * t * 0.96; for (let q = 0; q < 4; q++) feuille(g, px, py, a + (q - 1.5) * 0.32, (42 - t * 24) * (1 - Math.abs(q - 1.5) * 0.22), 3.4, gris(170 + h() * 70, 7)); }
      for (let k = 0; k < 16; k++) feuille(g, x, y + 6, (k / 16) * 6.283, 17, 3, gris(205 + h() * 40, 8));
      for (let k = 0; k < 14; k++) feuille(g, x, y, -Math.PI / 2 + (k / 13 - 0.5) * 1.5, 19 + h() * 6, 2, `rgb(${150 + h() * 34 | 0},${112 + h() * 22 | 0},${142 + h() * 30 | 0})`);
    }
  },
  folle(g, h) { // folle avoine : tiges hautes et clairsemées, épillets qui penchent tous du même côté
    for (let i = 0; i < 13; i++) {
      const x0 = 88 + i * 6.4, x = 30 + i * 16 + (h() - 0.5) * 22, y = 18 + h() * 80, v = 200 + h() * 50;
      tige(g, x0, x, y, 2.6, gris(v, 8));
      for (let k = 0; k < 8; k++) feuille(g, x + (h() - 0.4) * 14, y + k * 7, Math.PI / 2 - 0.5 - h() * 0.5, 17, 3, gris(v + 15, 14));
    }
    for (let i = 0; i < 16; i++) feuille(g, 100 + i * 3.6, 255, -Math.PI / 2 + (i - 7.5) * 0.085, 90 + h() * 60, 3, gris(150 + h() * 60, 5));
  },
  chaume(g, h) { // paille coupée à la faucille : tiges raides, toutes à peu près de la même hauteur
    for (let i = 0; i < 46; i++) { const x = 8 + i * 5.3 + (h() - 0.5) * 6, y = 92 + h() * 74, v = 175 + h() * 80; g.strokeStyle = gris(v, 10); g.lineWidth = 3 + h() * 2; g.lineCap = 'butt'; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + (h() - 0.5) * 24, y); g.stroke(); }
    for (let i = 0; i < 9; i++) feuille(g, h() * 220, 244 + h() * 8, (h() - 0.5) * 0.5, 60, 2.2, gris(210, 10));
  },
  epineux(g, h) { // jujubier : rameaux en zigzag, épines claires, petites feuilles
    const rameau = (x, y, a, n, l) => {
      for (let k = 0; k < n; k++) {
        const b = a + (k % 2 ? 0.55 : -0.55), X = x + Math.cos(b) * 8, Y = y + Math.sin(b) * 8;
        g.strokeStyle = 'rgb(150,132,112)'; g.lineWidth = Math.max(1, l * (1 - k / n * 0.7)); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
        for (const c of [-1, 1]) { feuille(g, X, Y, b + c * 1.5, 5, 0.7, 'rgb(214,196,168)'); if (h() < 0.8) feuille(g, X, Y, b + c * (0.7 + h() * 0.5), 9 + h() * 4, 3.1, gris(165 + h() * 80, 4)); }
        x = X; y = Y; a += (h() - 0.5) * 0.35;
      }
    };
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; rameau(128, 128, a, 13 + h() * 5 | 0, 3); }
    for (let i = 0; i < 38; i++) { const a = h() * 6.283, r = 20 + h() * 75; rameau(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, a + (h() - 0.5) * 2, 4 + h() * 3 | 0, 2.4); }
  },
  fenouil(g, h) { // fenouil sauvage : ombelles plates sur des tiges rayées
    for (let i = 0; i < 6; i++) {
      const x = 36 + i * 36 + (h() - 0.5) * 16, y = 24 + h() * 74, x0 = 112 + i * 6;
      tige(g, x0, x, y + 16, 4, 'rgb(158,176,110)');
      for (let k = 0; k < 13; k++) { const u = k / 12 - 0.5, X = x + u * 50, Y = y + Math.abs(u) * 14 + (h() - 0.5) * 4; g.strokeStyle = 'rgb(170,182,112)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + 18); g.lineTo(X, Y); g.stroke(); for (let q = 0; q < 6; q++) { g.fillStyle = `rgb(${214 + h() * 36 | 0},${196 + h() * 30 | 0},${104 + h() * 30 | 0})`; g.beginPath(); g.arc(X + (h() - 0.5) * 9, Y + (h() - 0.5) * 6, 2.4, 0, 6.3); g.fill(); } }
      for (let k = 0; k < 9; k++) feuille(g, x0 + (x - x0) * k / 14, 240 - k * 13, -Math.PI / 2 + (k % 2 ? 1 : -1) * (0.8 + h() * 0.4), 40, 1.5, 'rgb(150,172,104)');
    }
  },
  caprier(g, h) { // câprier : longs rameaux qui pendent, feuilles rondes, quelques fleurs blanches
    for (let i = 0; i < 15; i++) {
      let x = 104 + i * 3.4, y = 4, a = Math.PI / 2 + (i - 7) * 0.15; const n = 15 + h() * 8 | 0;
      for (let k = 0; k < n; k++) {
        const X = x + Math.cos(a) * 12, Y = y + Math.sin(a) * 12; g.strokeStyle = 'rgb(146,126,96)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
        for (const c of [-1, 1]) { g.fillStyle = gris(150 + h() * 95, 4); g.beginPath(); g.ellipse(X + Math.cos(a + c * 1.5) * 8, Y + Math.sin(a + c * 1.5) * 8, 8, 6.6, a, 0, 6.3); g.fill(); }
        if (h() < 0.035) for (let q = 0; q < 4; q++) { g.fillStyle = 'rgb(255,250,255)'; g.beginPath(); g.ellipse(X + Math.cos(q * 1.57) * 7, Y + Math.sin(q * 1.57) * 7, 7, 5, q * 1.57, 0, 6.3); g.fill(); }
        x = X; y = Y; a += (Math.PI / 2 - a) * 0.12 + (h() - 0.5) * 0.24;
      }
    }
  },
  vigne(g, h) { // vigne et lierre : feuilles à cinq lobes, serrées
    for (let i = 0; i < 74; i++) {
      const a = h() * 6.283, r = Math.sqrt(h()) * 104, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = 135 + i * 1.2 + h() * 26, b = h() * 6.283;
      for (let k = -2; k <= 2; k++) feuille(g, x, y, b + k * 0.72, 25 - Math.abs(k) * 4, 8.5, gris(v, 5));
      g.strokeStyle = gris(v + 34, 6); g.lineWidth = 1.1; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b + k * 0.72) * 18, y + Math.sin(b + k * 0.72) * 18); g.stroke(); }
    }
  },
  brindilles(g, h) { // buisson mort
    const pousse = (x, y, a, L, l) => { if (l < 0.8) return; const X = x + Math.cos(a) * L, Y = y + Math.sin(a) * L; g.strokeStyle = gris(150 + h() * 80, 8); g.lineWidth = l; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + X) / 2 + (h() - 0.5) * 9, (y + Y) / 2, X, Y); g.stroke(); const n = h() < 0.6 ? 2 : 3; for (let k = 0; k < n; k++) pousse(X, Y, a + (h() - 0.5) * 1.5, L * (0.62 + h() * 0.25), l * 0.66); };
    for (let i = 0; i < 8; i++) pousse(118 + i * 3, 254, -Math.PI / 2 + (i - 3.5) * 0.27, 56 + h() * 20, 6);
  },
};

function dessiner() {
  const toile = document.createElement('canvas');
  toile.width = T; toile.height = HT;
  const g = toile.getContext('2d', { willReadFrequently: true }), h = creerHasard(732);
  const dans = (nom, f, l = C) => {
    const i = NOMS.indexOf(nom);
    g.save(); g.translate((i % 4) * C, (i >> 2) * C); g.beginPath(); g.rect(2, 2, l - 4, C - 4); g.clip(); f(); g.restore();
  };
  // Case « bois » : écorce à gauche ; à droite, blanc uni en haut et grain de pierre en bas
  g.fillStyle = '#fff'; g.fillRect(0, 0, C, C);
  g.save(); g.beginPath(); g.rect(0, 0, C / 2, C); g.clip();
  g.fillStyle = gris(222, 4); g.fillRect(0, 0, C / 2, C);
  g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const x = h() * 128, y = h() * 256, L = 40 + h() * 90, d = (h() - 0.5) * 16, sombre = h() < 0.6;
    g.strokeStyle = sombre ? gris(118 + h() * 50, 6) : gris(240 + h() * 15, 4); g.lineWidth = 1.2 + h() * (sombre ? 3.4 : 2.4); g.globalAlpha = 0.55;
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + d, y + L * 0.3, x - d, y + L * 0.7, x + d * 0.6, y + L); g.stroke();
  }
  g.globalAlpha = 1; g.restore();
  g.save(); g.beginPath(); g.rect(C / 2, C / 2, C / 2, C / 2); g.clip();
  for (let i = 0; i < 150; i++) { // plaques de lichen et creux
    const x = 128 + h() * 128, y = 128 + h() * 128, r = 3 + h() * h() * 17;
    g.globalAlpha = 0.16 + h() * 0.2; g.fillStyle = h() < 0.62 ? gris(132, 2) : gris(210, 9);
    g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.7, (h() - 0.5) * 0.9, 0, 6.3); g.fill();
  }
  g.globalAlpha = 0.5; g.lineCap = 'round';
  for (let i = 0; i < 9; i++) { let x = 128 + h() * 128, y = 128 + h() * 128; g.strokeStyle = gris(118, 2); g.lineWidth = 0.8 + h() * 1.2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += (h() - 0.3) * 24, y += (h() - 0.4) * 16); g.stroke(); }
  g.globalAlpha = 1; g.restore();
  g.fillStyle = gris(172); g.fillRect(C, 0, C, C);
  dans('masse', () => { for (let i = 0; i < 1500; i++) feuille(g, h() * 270 - 7, h() * 270 - 7, h() * 6.283, 20, 4.5, gris(135 + h() * 95, 5)); });
  dans('olivier', () => touffe(g, h, 128, 128, 124, 122, 420, 38, 5.2, 1.5, 0.34));
  dans('buisson', () => touffe(g, h, 128, 128, 124, 122, 330, 29, 8.5, 1.8, 0.1));
  dans('laurier', () => touffe(g, h, 128, 128, 124, 124, 230, 58, 7.5, 1.0));
  dans('cypres', () => { for (let i = 0; i < 520; i++) { const t = i / 520, y = 14 + t * 226, r = 92 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.86)), 0.7); feuille(g, 128 + (h() * 2 - 1) * r, y + 12, -Math.PI / 2 + (h() - 0.5) * 0.9, 30, 5, gris(135 + h() * 100, 5)); } });
  dans('pin', () => touffe(g, h, 128, 128, 124, 122, 720, 33, 2.6, 1.7));
  dans('petales', () => {
    for (let i = 0; i < 26; i++) {
      const a = h() * 6.283, r = Math.sqrt(h()) * 92, x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, v = 0.86 + h() * 0.14;
      for (let k = 0; k < 5; k++) { const b = k * 1.2566 + a; g.fillStyle = `rgb(${255 * v | 0},${(205 + h() * 40) * v | 0},${(215 + h() * 30) * v | 0})`; g.beginPath(); g.ellipse(x + Math.cos(b) * 11, y + Math.sin(b) * 11, 11, 7.5, b, 0, 6.3); g.fill(); }
      g.fillStyle = 'rgb(255,226,150)'; g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fill();
    }
  });
  dans('palme', () => palme(g, h), 2 * C);
  dans('herbe', () => brins(g, h, 15, 246, 150, 4.2));
  dans('alfa', () => brins(g, h, 21, 250, 150, 3));
  dans('coquelicot', () => fleurettes(g, h, (r) => `rgb(${222 + r * 33 | 0},${46 + r * 34 | 0},${30 + r * 20 | 0})`, 'rgb(46,22,24)', 5));
  dans('marguerite', () => fleurettes(g, h, (r) => gris(222 + r * 33), 'rgb(214,150,40)', 6)); // pétales clairs : la teinte vient de chaque touffe
  dans('roseau', () => brins(g, h, 17, 250, 78, 4.4, true));
  g.save(); g.translate(3 * C, 3 * C); silhouettes(g, h); g.restore();
  for (const [nom, f] of Object.entries(SAUVAGES)) dans(nom, () => f(g, h));
  return g.getImageData(0, 0, T, HT);
}

/** Réduit de moitié, couleurs pondérées par l'alpha. n : largeur. */
function reduire(src, n) {
  const m = n >> 1, d = new Uint8Array(m * m * 6);
  for (let y = 0; y < m * 1.5; y++) for (let x = 0; x < m; x++) {
    let r = 0, v = 0, b = 0, a = 0;
    for (let k = 0; k < 4; k++) { const o = ((y * 2 + (k >> 1)) * n + x * 2 + (k & 1)) * 4, p = src[o + 3] + 0.5; r += src[o] * p; v += src[o + 1] * p; b += src[o + 2] * p; a += p; }
    const o = (y * m + x) * 4; d[o] = r / a; d[o + 1] = v / a; d[o + 2] = b / a; d[o + 3] = a / 4;
  }
  return d;
}

/** Relève l'alpha d'une case pour garder la même surface de feuilles qu'au niveau plein. */
function retablir(d, n, cibles) {
  const c = n / 4;
  for (let i = 0; i < 4 * RANGS; i++) {
    const x0 = (i % 4) * c, y0 = (i >> 2) * c, histo = new Uint32Array(256);
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) histo[d[((y0 + y) * n + x0 + x) * 4 + 3]]++;
    if (!cibles[i].fait) { let s = 0; for (let a = 128; a < 256; a++) s += histo[a]; cibles[i] = { fait: true, part: s / (c * c) }; continue; }
    let s = 0, seuil = 255;
    while (seuil > 8 && s < cibles[i].part * c * c) s += histo[seuil--];
    const k = Math.min(3, 128 / Math.max(1, seuil));
    if (k <= 1.02) continue;
    for (let y = 0; y < c; y++) for (let x = 0; x < c; x++) { const o = ((y0 + y) * n + x0 + x) * 4 + 3; d[o] = Math.min(255, d[o] * k); }
  }
}

let cache = null;
export function textureFeuillage() {
  if (cache) return cache;
  let d = new Uint8Array(dessiner().data.buffer), n = T;
  // Le vide prend la teinte moyenne des feuilles : aucun liseré noir au bord des découpes
  for (let o = 0; o < d.length; o += 4) if (d[o + 3] < 8) { d[o] = 190; d[o + 1] = 188; d[o + 2] = 180; }
  const niveaux = [], cibles = Array.from({ length: 4 * RANGS }, () => ({ fait: false, part: 0 }));
  retablir(d, n, cibles);
  niveaux.push({ data: d, width: n, height: n * 1.5 });
  while (n > 32) { d = reduire(d, n); n >>= 1; const e = d.slice(); retablir(e, n, cibles); niveaux.push({ data: e, width: n, height: n * 1.5 }); }
  cache = new THREE.DataTexture(niveaux[0].data, T, HT, THREE.RGBAFormat, THREE.UnsignedByteType);
  cache.mipmaps = niveaux;
  cache.generateMipmaps = false;
  cache.magFilter = THREE.LinearFilter;
  cache.minFilter = THREE.LinearMipmapLinearFilter;
  cache.anisotropy = 4;
  cache.colorSpace = THREE.SRGBColorSpace;
  cache.needsUpdate = true;
  return cache;
}
