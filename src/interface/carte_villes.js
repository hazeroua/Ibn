/** Miniatures des villes de la grande carte : quelques murs, et la seule chose qui fait reconnaître chacune. */
import { palmier } from './vignettes.js';

const E = '#33200f';
const poly = (g, p, c, t = 0.022) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = c; g.fill(); if (t) { g.lineWidth = t; g.strokeStyle = E; g.stroke(); } };
const rect = (g, x, y, l, h, c, t) => poly(g, [[x, y], [x + l, y], [x + l, y + h], [x, y + h]], c, t);
const dome = (g, x, y, r, c) => { g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.15, y - r * 1.05, x - r * 0.3, y - r * 1.35, x, y - r * 1.6); g.bezierCurveTo(x + r * 0.3, y - r * 1.35, x + r * 1.15, y - r * 1.05, x + r, y); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 0.022; g.strokeStyle = E; g.stroke(); };
const porte = (g, x, y, l, h, c = '#4a2214') => { g.beginPath(); g.moveTo(x - l / 2, y); g.lineTo(x - l / 2, y - h * 0.55); g.quadraticCurveTo(x - l * 0.62, y - h * 0.95, x, y - h); g.quadraticCurveTo(x + l * 0.62, y - h * 0.95, x + l / 2, y - h * 0.55); g.lineTo(x + l / 2, y); g.closePath(); g.fillStyle = c; g.fill(); };
/** Toit à deux pentes, rayé comme des tuiles. */
const toit = (g, x, y, l, h, c) => { poly(g, [[x, y], [x + l * 0.12, y - h], [x + l * 0.88, y - h], [x + l, y]], c); g.lineWidth = 0.01; g.strokeStyle = 'rgba(20,40,30,.55)'; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(x + (l * i) / 7, y); g.lineTo(x + l * (0.12 + (0.76 * i) / 7), y - h); g.stroke(); } };
const merlons = (g, x, y, l, n, c) => { const d = l / (n * 2 - 1); for (let i = 0; i < n; i++) rect(g, x + i * 2 * d, y - d, d, d, c, 0.014); };
const muraille = (g, y, c, trou = 0) => {
  // Une enceinte ronde vue de haut, comme sur les vieilles cartes : le mur du fond, la ville, le mur de devant
  g.beginPath(); g.moveTo(-0.5, y); g.quadraticCurveTo(0, y + 0.17, 0.5, y); g.lineTo(0.5, y - 0.15); g.quadraticCurveTo(0, y + 0.02, -0.5, y - 0.15); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 0.022; g.strokeStyle = E; g.stroke();
  for (let i = 0; i < 9; i++) { const x = -0.47 + i * 0.1175, q = 1 - (2 * x) ** 2; rect(g, x - 0.028, y - 0.2 + 0.165 * q * 0.5, 0.056, 0.06, c, 0.012); }
  porte(g, trou, y + 0.075, 0.13, 0.16);
};
const maisons = (g, tons, graine) => { for (let i = 0; i < 9; i++) { const a = ((i * 37 + graine * 13) % 17) / 17, x = -0.44 + (i % 5) * 0.185 + a * 0.05, y = 0.1 - Math.floor(i / 5) * 0.12 + a * 0.04, h = 0.13 + a * 0.08; rect(g, x, y - h, 0.15, h + 0.1, tons[i % tons.length], 0.014); g.fillStyle = 'rgba(50,24,12,.6)'; g.fillRect(x + 0.05, y - h * 0.55, 0.03, 0.04); } };
const minaret = (g, x, y, l, h, c, lanterne = c, boule = '#b9862f') => { rect(g, x - l / 2, y - h, l, h, c); merlons(g, x - l / 2, y - h, l, 3, c); rect(g, x - l * 0.24, y - h - l * 0.75, l * 0.48, l * 0.6, lanterne, 0.016); g.fillStyle = boule; g.beginPath(); g.arc(x, y - h - l * 0.95, l * 0.14, 0, 7); g.fill(); };

const DESSINS = {
  tunis(g) { maisons(g, ['#f3e8d0', '#e6d3ac', '#f6efe0'], 3); dome(g, 0.24, -0.02, 0.12, '#f4ead6'); minaret(g, -0.12, 0.08, 0.15, 0.52, '#d9b87f'); muraille(g, 0.27, '#cfa060'); },
  fes(g) { // le bol : la ville au fond, les tuiles vertes, le minaret blanc
    maisons(g, ['#cf9a5e', '#bb8248', '#d9ab72'], 5); toit(g, -0.38, 0.03, 0.36, 0.13, '#3d7a5c'); toit(g, 0.02, 0.1, 0.4, 0.13, '#4a8a68'); toit(g, -0.12, -0.08, 0.26, 0.1, '#3d7a5c'); minaret(g, 0.24, 0.0, 0.13, 0.46, '#f7f1e2', '#f7f1e2'); muraille(g, 0.27, '#b87f45');
    g.beginPath(); g.moveTo(-0.6, 0.2); g.quadraticCurveTo(-0.7, -0.14, -0.52, -0.3); g.moveTo(0.6, 0.2); g.quadraticCurveTo(0.7, -0.14, 0.52, -0.3); g.lineWidth = 0.03; g.strokeStyle = '#7d8a4d'; g.stroke();
  },
  tour(g) { maisons(g, ['#e2c594', '#d2ac74'], 2); minaret(g, 0.05, 0.12, 0.17, 0.62, '#c98f5a'); muraille(g, 0.27, '#d3ab6c', -0.2); },
  rouge(g) { maisons(g, ['#b9684a', '#a75840', '#c67a58'], 7); minaret(g, -0.18, 0.1, 0.16, 0.58, '#b86a48'); toit(g, 0.04, 0.02, 0.34, 0.12, '#5b8064'); muraille(g, 0.27, '#a9583f', 0.14); },
  palmes(g) { maisons(g, ['#cfa46a', '#dcb77f'], 4); palmier(g, -0.36, 0.2, 0.6); palmier(g, 0.38, 0.16, 0.7); minaret(g, 0.06, 0.08, 0.13, 0.36, '#c79a5e'); muraille(g, 0.27, '#c2915a'); },
  fort(g) { poly(g, [[-0.5, 0.36], [-0.34, 0.02], [0.32, -0.02], [0.5, 0.36]], '#a48462'); rect(g, -0.26, -0.24, 0.5, 0.28, '#cfae7d'); merlons(g, -0.26, -0.24, 0.5, 5, '#cfae7d'); rect(g, -0.32, -0.36, 0.14, 0.42, '#c19c69'); rect(g, 0.16, -0.32, 0.14, 0.38, '#c19c69'); porte(g, 0, 0.04, 0.11, 0.17); },
  port(g) { maisons(g, ['#eadcbc', '#dcc598'], 6); minaret(g, -0.22, 0.08, 0.13, 0.4, '#d5b47c'); muraille(g, 0.24, '#cfa465', -0.12); poly(g, [[0.12, 0.34], [0.5, 0.34], [0.42, 0.44], [0.2, 0.44]], '#7b4a2a'); poly(g, [[0.29, 0.32], [0.29, 0.02], [0.47, 0.28]], '#f4ead6'); },
  phare(g) { maisons(g, ['#eadcbc', '#d8c190'], 8); rect(g, 0.16, -0.18, 0.22, 0.34, '#d9bd86'); rect(g, 0.205, -0.4, 0.13, 0.22, '#d9bd86'); poly(g, [[0.2, -0.4], [0.24, -0.5], [0.3, -0.44], [0.33, -0.5], [0.335, -0.4]], '#c0a06a'); muraille(g, 0.27, '#cfa86a', -0.2); },
  caire(g) { poly(g, [[-0.74, 0.18], [-0.52, -0.16], [-0.3, 0.18]], '#d8b36f'); poly(g, [[-0.52, -0.16], [-0.42, 0.18], [-0.3, 0.18]], '#b98f50', 0); maisons(g, ['#e2cd9f', '#d2b47c', '#eddcb6'], 9); dome(g, -0.02, 0, 0.13, '#c79b52'); minaret(g, -0.2, 0.06, 0.09, 0.5, '#e2c48b'); minaret(g, 0.17, 0.02, 0.09, 0.56, '#e8cf9a'); minaret(g, 0.36, 0.08, 0.08, 0.42, '#e2c48b'); muraille(g, 0.27, '#c9a05c', 0.1); },
  dome(g) { maisons(g, ['#eadfc6', '#d8c49a'], 11); rect(g, -0.17, -0.06, 0.34, 0.15, '#7fa3a0'); dome(g, 0, -0.06, 0.17, '#c4943f'); minaret(g, 0.34, 0.08, 0.1, 0.42, '#e6d6b0'); muraille(g, 0.27, '#d1b076', -0.14); },
  vert(g) { maisons(g, ['#eee2c8', '#dcc79c'], 10); dome(g, 0.04, 0.0, 0.14, '#4d8a68'); minaret(g, -0.2, 0.08, 0.1, 0.44, '#efe5cc'); minaret(g, 0.28, 0.08, 0.1, 0.38, '#efe5cc'); palmier(g, 0.45, 0.2, 0.44); muraille(g, 0.27, '#cfae78'); },
  mecque(g) { g.beginPath(); g.ellipse(0, 0.14, 0.5, 0.28, 0, 0, 7); g.fillStyle = '#efe2c4'; g.fill(); g.lineWidth = 0.024; g.strokeStyle = E; g.stroke(); g.beginPath(); g.ellipse(0, 0.14, 0.4, 0.2, 0, 0, 7); g.setLineDash([0.03, 0.03]); g.stroke(); g.setLineDash([]); rect(g, -0.12, -0.14, 0.24, 0.29, '#1c1613'); g.fillStyle = '#c79a3c'; g.fillRect(-0.12, -0.07, 0.24, 0.045); minaret(g, -0.42, 0.12, 0.08, 0.36, '#efe2c4'); minaret(g, 0.42, 0.12, 0.08, 0.36, '#efe2c4'); },
  banco(g) { poly(g, [[-0.42, 0.34], [-0.38, 0.0], [0.4, 0.0], [0.44, 0.34]], '#b98352'); poly(g, [[-0.12, 0.02], [-0.05, -0.46], [0.09, -0.46], [0.16, 0.02]], '#b07a4a'); g.strokeStyle = E; g.lineWidth = 0.018; for (let j = 0; j < 4; j++) for (const s of [-1, 1]) { const y = -0.38 + j * 0.1, x = 0.02 + s * (0.07 + j * 0.016); g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * 0.06, y); g.stroke(); } for (const x of [-0.36, -0.2, 0.26, 0.38]) poly(g, [[x - 0.04, 0.02], [x, -0.14], [x + 0.04, 0.02]], '#b98352'); porte(g, 0.02, 0.34, 0.12, 0.2); },
};

/** Dessine la ville centrée en (x, y), dans un carré de côté t. */
export function dessinerVille(g, forme, x, y, t) { const d = DESSINS[forme]; if (!d) return; g.save(); g.translate(x, y); g.scale(t, t); g.lineJoin = g.lineCap = 'round'; d(g); g.restore(); }
