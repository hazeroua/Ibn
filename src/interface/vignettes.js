/** Petites miniatures des lieux, pour la carte. */
const E = '#3a2413';
const poly = (g, pts, c, t = 0.012) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } if (t) { g.lineWidth = t; g.strokeStyle = E; g.stroke(); } };
const rect = (g, x, y, l, h, c, t = 0.012) => poly(g, [[x, y], [x + l, y], [x + l, y + h], [x, y + h]], c, t);
const rond = (g, x, y, r, c, t = 0.012, ry = r) => { g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, 7); if (c) { g.fillStyle = c; g.fill(); } if (t) { g.lineWidth = t; g.strokeStyle = E; g.stroke(); } };
const trait = (g, pts, c = E, t = 0.012) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = t; g.strokeStyle = c; g.stroke(); };
const dome = (g, x, y, r, c) => { g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.05, y - r * 1.25, x + r * 1.05, y - r * 1.25, x + r, y); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 0.012; g.strokeStyle = E; g.stroke(); };
const arche = (g, x, y, l, h, c) => { g.beginPath(); g.moveTo(x - l / 2, y); g.lineTo(x - l / 2, y - h + l / 2); g.arc(x, y - h + l / 2, l / 2, Math.PI, 0); g.lineTo(x + l / 2, y); g.closePath(); g.fillStyle = c; g.fill(); g.lineWidth = 0.01; g.strokeStyle = E; g.stroke(); };

export function palmier(g, x, y, h) {
  g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + h * 0.1, y - h * 0.5, x, y - h * 0.72); g.lineWidth = h * 0.09; g.strokeStyle = E; g.stroke(); g.lineWidth = h * 0.055; g.strokeStyle = '#a8713c'; g.stroke();
  for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + i / 6.2), r = h * 0.4; g.beginPath(); g.moveTo(x, y - h * 0.72); g.quadraticCurveTo(x + Math.cos(a) * r * 0.7, y - h * 0.72 + Math.sin(a) * r * 0.9, x + Math.cos(a) * r, y - h * 0.66 + Math.sin(a) * r * 0.35); g.lineWidth = h * 0.085; g.strokeStyle = E; g.stroke(); g.lineWidth = h * 0.05; g.strokeStyle = i % 2 ? '#5f7d3a' : '#7c9a4a'; g.stroke(); }
}
export function olivier(g, x, y, h) {
  g.lineCap = 'round'; trait(g, [[x, y], [x - h * 0.05, y - h * 0.35], [x + h * 0.05, y - h * 0.5]], '#6b4a2a', h * 0.13);
  for (const [a, b, r] of [[-0.24, -0.6, 0.25], [0.24, -0.58, 0.25], [0, -0.78, 0.29]]) rond(g, x + a * h, y + b * h, r * h, '#7c8450', h * 0.035);
  for (const [a, b] of [[-0.25, -0.65], [0.05, -0.85], [0.22, -0.62], [-0.05, -0.62]]) rond(g, x + a * h, y + b * h, h * 0.055, '#b3b77e', 0);
}
export function montagne(g, x, y, l, h, c, c2) {
  g.beginPath(); g.moveTo(x - l / 2, y); g.bezierCurveTo(x - l * 0.34, y - h * 0.5, x - l * 0.2, y - h, x, y - h); g.bezierCurveTo(x + l * 0.2, y - h, x + l * 0.34, y - h * 0.5, x + l / 2, y); g.closePath();
  g.fillStyle = c; g.fill(); g.save(); g.clip(); g.fillStyle = c2; g.beginPath(); g.moveTo(x + l * 0.04, y - h * 1.1); g.quadraticCurveTo(x + l * 0.2, y - h * 0.4, x + l * 0.08, y); g.lineTo(x + l, y); g.lineTo(x + l, y - h * 1.2); g.fill();
  g.strokeStyle = 'rgba(255,246,220,.55)'; g.lineWidth = h * 0.05; for (let i = 1; i < 4; i++) { g.beginPath(); g.ellipse(x - l * 0.05, y + h * 0.1, l * 0.13 * i, h * 0.27 * i, 0, Math.PI * 1.05, Math.PI * 1.75); g.stroke(); } g.restore();
  g.lineWidth = h * 0.055; g.strokeStyle = E; g.stroke();
}
export function dromadaire(g, x, y, h, c = '#c98f52', charge = '#8c2f39') {
  const u = h; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [w, k] of [[0.13, E], [0.075, c]]) for (const a of [-0.3, -0.18, 0.16, 0.28]) trait(g, [[x + a * u, y - 0.42 * u], [x + (a + 0.02) * u, y]], k, w * u);
  g.beginPath(); g.moveTo(x - 0.42 * u, y - 0.42 * u); g.bezierCurveTo(x - 0.46 * u, y - 0.7 * u, x - 0.2 * u, y - 0.66 * u, x - 0.08 * u, y - 0.95 * u); g.bezierCurveTo(x + 0.06 * u, y - 0.95 * u, x + 0.1 * u, y - 0.68 * u, x + 0.3 * u, y - 0.62 * u);
  g.bezierCurveTo(x + 0.46 * u, y - 0.56 * u, x + 0.42 * u, y - 0.95 * u, x + 0.5 * u, y - 1.05 * u); g.lineTo(x + 0.72 * u, y - 1.0 * u); g.lineTo(x + 0.7 * u, y - 0.92 * u); g.lineTo(x + 0.56 * u, y - 0.9 * u); g.bezierCurveTo(x + 0.56 * u, y - 0.5 * u, x + 0.46 * u, y - 0.34 * u, x + 0.28 * u, y - 0.36 * u); g.lineTo(x - 0.34 * u, y - 0.36 * u); g.closePath();
  g.fillStyle = c; g.fill(); g.lineWidth = 0.035 * u; g.strokeStyle = E; g.stroke();
  if (charge) { rect(g, x - 0.24 * u, y - 0.82 * u, 0.32 * u, 0.36 * u, charge, 0.03 * u); trait(g, [[x - 0.24 * u, y - 0.64 * u], [x + 0.08 * u, y - 0.64 * u]], '#e9a21b', 0.04 * u); }
}
function muraille(g, x, y, l, h, n, c = '#d9a35b') { rect(g, x, y - h, l, h, c); const d = l / (n * 2 - 1); for (let i = 0; i < n; i++) rect(g, x + i * 2 * d, y - h - d * 0.9, d, d * 0.9, c, 0.009); }
function vagues(g, x0, x1, y0, n, c = '#e8f3f1') { g.lineCap = 'round'; for (let j = 0; j < n; j++) { g.beginPath(); for (let x = x0 + (j % 2) * 0.05; x < x1 - 0.06; x += 0.1) { g.moveTo(x, y0 + j * 0.07); g.quadraticCurveTo(x + 0.025, y0 + j * 0.07 - 0.035, x + 0.05, y0 + j * 0.07); } g.lineWidth = 0.009; g.strokeStyle = c; g.stroke(); } }

/** Chaque dessin tient dans un carré de côté 1 centré en (0, 0), pied à y = 0.42. */
const DESSINS = {
  tunis(g) { muraille(g, -0.46, 0.42, 0.92, 0.3, 9); rect(g, -0.13, -0.38, 0.17, 0.52, '#e8c98f'); rect(g, -0.09, -0.48, 0.09, 0.1, '#e8c98f'); poly(g, [[-0.1, -0.48], [-0.045, -0.58], [0.01, -0.48]], '#2a9d8f'); dome(g, 0.2, 0.12, 0.13, '#f4ead6'); dome(g, -0.3, 0.12, 0.09, '#2a9d8f'); arche(g, -0.04, 0.42, 0.18, 0.25, '#5a2a1d'); },
  lac(g) { g.beginPath(); g.ellipse(0, 0.16, 0.48, 0.27, 0, 0, 7); g.fillStyle = '#3f8ba3'; g.fill(); g.lineWidth = 0.014; g.strokeStyle = E; g.stroke(); vagues(g, -0.36, 0.36, 0.1, 4); poly(g, [[-0.26, 0.08], [0.06, 0.08], [0, 0.18], [-0.2, 0.18]], '#8a5a33'); poly(g, [[-0.1, 0.05], [-0.1, -0.34], [0.12, 0.02]], '#f4ead6'); for (const [x, y] of [[0.22, 0.2], [0.34, 0.12]]) { trait(g, [[x, y + 0.02], [x, y - 0.14]], '#c4576a', 0.014); rond(g, x + 0.02, y - 0.17, 0.05, '#e88fa0', 0.009, 0.034); trait(g, [[x - 0.02, y - 0.18], [x - 0.06, y - 0.27], [x - 0.03, y - 0.31]], '#e88fa0', 0.018); } },
  carthage(g) { poly(g, [[-0.48, 0.42], [-0.36, 0.3], [0.4, 0.3], [0.48, 0.42]], '#cfa564'); for (const [x, h] of [[-0.32, 0.52], [-0.14, 0.64], [0.04, 0.64], [0.3, 0.3]]) { rect(g, x, 0.3 - h, 0.09, h, '#f2e6c8'); rect(g, x - 0.025, 0.3 - h - 0.04, 0.14, 0.045, '#e3cf9f'); trait(g, [[x + 0.03, 0.29], [x + 0.03, 0.32 - h]], '#bfa26a', 0.007); trait(g, [[x + 0.06, 0.29], [x + 0.06, 0.32 - h]], '#bfa26a', 0.007); } rect(g, -0.2, -0.46, 0.38, 0.07, '#f2e6c8'); rect(g, 0.2, 0.24, 0.08, 0.07, '#e3cf9f'); },
  sebkha(g) { poly(g, [[-0.48, 0.36], [-0.3, 0.02], [0.34, 0.0], [0.48, 0.34], [0.1, 0.42]], '#fbf6ea'); for (const p of [[[-0.3, 0.02], [-0.16, 0.2], [-0.24, 0.39]], [[-0.16, 0.2], [0.06, 0.16], [0.1, 0.42]], [[0.06, 0.16], [0.02, 0.01]], [[0.06, 0.16], [0.28, 0.22], [0.48, 0.34]], [[0.28, 0.22], [0.22, 0.01]]]) trait(g, p, '#a99a83', 0.012); rond(g, 0.18, -0.24, 0.12, '#e9a21b'); g.globalAlpha = 0.55; for (let i = 0; i < 3; i++) trait(g, [[-0.4 + i * 0.1, -0.06 - i * 0.05], [0.1 + i * 0.1, -0.06 - i * 0.05]], '#6fa8b5', 0.016); g.globalAlpha = 1; },
  oliveraie(g) { poly(g, [[-0.48, 0.42], [-0.4, 0.2], [0.42, 0.2], [0.48, 0.42]], '#d6b072', 0.01); olivier(g, -0.24, 0.24, 0.5); olivier(g, 0.24, 0.24, 0.5); olivier(g, 0.0, 0.4, 0.62); },
  village(g) { rect(g, -0.42, 0.06, 0.32, 0.34, '#f7efdc'); rect(g, -0.16, -0.12, 0.26, 0.52, '#f4ead6'); dome(g, -0.26, 0.06, 0.1, '#f7efdc'); arche(g, -0.03, 0.4, 0.1, 0.2, '#2f6f8f'); rect(g, -0.34, 0.16, 0.07, 0.08, '#2f6f8f', 0.008); rond(g, 0.29, 0.18, 0.2, null, 0.05); rond(g, 0.29, 0.18, 0.2, null, 0.02); g.strokeStyle = '#8a5a33'; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; trait(g, [[0.29 + Math.cos(a) * 0.2, 0.18 + Math.sin(a) * 0.2], [0.29 - Math.cos(a) * 0.2, 0.18 - Math.sin(a) * 0.2]], '#8a5a33', 0.022); } },
  puits(g) { palmier(g, 0.32, 0.36, 0.72); palmier(g, -0.36, 0.3, 0.5); rect(g, -0.2, 0.18, 0.32, 0.2, '#e3cf9f'); rond(g, -0.04, 0.18, 0.16, '#24506e', 0.014, 0.05); trait(g, [[-0.3, 0.38], [-0.24, -0.18]], '#6b4a2a', 0.035); trait(g, [[-0.42, -0.02], [0.06, -0.34]], '#6b4a2a', 0.026); trait(g, [[0.06, -0.34], [0.0, 0.1]], E, 0.008); rond(g, -0.4, 0.0, 0.05, '#9a8a72'); },
  aqueduc(g) { for (let i = 0; i < 4; i++) { const x = -0.48 + i * 0.24; rect(g, x, -0.18, 0.24, 0.6, '#d9a35b', 0); arche(g, x + 0.12, 0.42, 0.15, 0.42, '#efdfba'); } rect(g, -0.48, -0.26, 0.96, 0.1, '#e8c98f'); trait(g, [[-0.48, 0.42], [-0.48, -0.26]], E); trait(g, [[0.48, 0.42], [0.48, -0.26]], E); for (let i = 0; i < 3; i++) trait(g, [[-0.42 + i * 0.3, -0.06], [-0.36 + i * 0.3, -0.06]], '#a5743a', 0.01); },
  montagne(g) { montagne(g, -0.22, 0.4, 0.5, 0.52, '#c58a5a', '#a06a48'); montagne(g, 0.24, 0.4, 0.46, 0.46, '#b98aa0', '#94677f'); montagne(g, 0.02, 0.42, 0.6, 0.8, '#7e9a86', '#5b7a6c'); },
  campement_armee(g) { poly(g, [[-0.48, 0.4], [-0.3, 0.06], [0.36, 0.06], [0.48, 0.4]], '#d9b980', 0.01); const f = [[-0.24, 0.14], [0.06, 0.12], [0.28, 0.2], [-0.1, 0.28], [0.18, 0.34]]; for (const [x, y] of f) { rond(g, x, y, 0.09, '#54402e', 0, 0.045); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; rond(g, x + Math.cos(a) * 0.09, y + Math.sin(a) * 0.045, 0.022, '#cbbda2', 0.008); } } trait(g, [[-0.34, 0.2], [-0.3, -0.34]], '#6b4a2a', 0.024); poly(g, [[-0.3, -0.34], [-0.04, -0.26], [-0.16, -0.2], [-0.05, -0.12], [-0.31, -0.14]], '#8c2f39'); },
  marabout(g) { g.beginPath(); g.ellipse(0, 0.46, 0.48, 0.2, 0, Math.PI, 0); g.closePath(); g.fillStyle = '#c7a765'; g.fill(); g.lineWidth = 0.012; g.strokeStyle = E; g.stroke(); rect(g, -0.22, -0.04, 0.44, 0.34, '#fbf6ea'); dome(g, 0, -0.04, 0.2, '#fbf6ea'); trait(g, [[0, -0.29], [0, -0.36]], '#b9862f', 0.02); arche(g, 0, 0.3, 0.13, 0.22, '#2a7a6f'); for (const s of [-1, 1]) poly(g, [[s * 0.22, -0.04], [s * 0.22, -0.12], [s * 0.16, -0.04]], '#fbf6ea', 0.01); },
  nomades(g) { poly(g, [[-0.48, 0.38], [-0.34, 0.02], [-0.14, -0.14], [0.04, 0.0], [0.2, -0.1], [0.4, 0.06], [0.48, 0.38]], '#3b2a26'); for (const x of [-0.28, -0.05, 0.2]) trait(g, [[x, 0.38], [x * 0.7, -0.02]], '#e9a21b', 0.012); arche(g, -0.04, 0.38, 0.2, 0.26, '#120c0c'); rond(g, 0.24, 0.4, 0.06, '#54402e', 0.01, 0.025); poly(g, [[0.19, 0.38], [0.24, 0.2], [0.29, 0.38]], '#e9a21b', 0.008); },
  oasis(g) { g.beginPath(); g.ellipse(0.04, 0.32, 0.34, 0.11, 0, 0, 7); g.fillStyle = '#2a9d8f'; g.fill(); g.lineWidth = 0.013; g.strokeStyle = E; g.stroke(); vagues(g, -0.16, 0.26, 0.31, 2); palmier(g, -0.3, 0.32, 0.72); palmier(g, 0.34, 0.3, 0.62); palmier(g, 0.04, 0.22, 0.78); },
  caravane(g) { g.beginPath(); g.moveTo(-0.48, 0.42); g.quadraticCurveTo(-0.1, 0.16, 0.48, 0.4); g.lineTo(0.48, 0.44); g.lineTo(-0.48, 0.44); g.closePath(); g.fillStyle = '#e0b56c'; g.fill(); dromadaire(g, -0.28, 0.34, 0.38, '#b98048', '#2f6f8f'); dromadaire(g, 0.14, 0.34, 0.5); },
};

/** Dessine la miniature `id` centrée en (x, y), dans un carré de côté `t`. */
export function vignette(g, id, x, y, t) {
  const d = DESSINS[id]; if (!d) return;
  g.save(); g.translate(x, y); g.scale(t, t); g.lineJoin = 'round'; d(g); g.restore();
}
