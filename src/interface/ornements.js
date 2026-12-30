/** Petits outils de dessin et de DOM partagés par toute l'interface. */
import { hasard } from '../audio/dsp.js';

export { hasard };

/** Points d'une étoile à branches multiples. */
export function pointsEtoile(cx, cy, r, branches = 8, creux = 0.72, tourne = 0) {
  const p = [];
  for (let i = 0; i < branches * 2; i++) {
    const a = tourne - Math.PI / 2 + (i * Math.PI) / branches, q = i % 2 ? r * creux : r;
    p.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
  }
  return p;
}
const chaine = (p) => p.map((q) => q.map((v) => v.toFixed(2)).join(',')).join(' ');

/** Étoile à huit branches en SVG (deux carrés croisés, cœur évidé). */
export const etoile = `<svg class="etoile" viewBox="0 0 24 24" aria-hidden="true"><polygon points="${chaine(pointsEtoile(12, 12, 11.5, 8, 0.765))}"/><circle cx="12" cy="12" r="3.1" fill="#fff" fill-opacity=".45"/></svg>`;
export const viseur = `<svg viewBox="0 0 100 100"><polygon points="${chaine(pointsEtoile(50, 50, 48, 8, 0.765))}"/><circle cx="50" cy="50" r="31"/><circle cx="50" cy="50" r="33" stroke-dasharray="1 3"/></svg>`;
export function tracerEtoile(g, x, y, r, creux = 0.765, tourne = 0, branches = 8) {
  g.beginPath();
  pointsEtoile(x, y, r, branches, creux, tourne).forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
  g.closePath();
}

/** Crée un élément : creer('div', 'classe', 'html'). */
export function creer(balise, classe = '', html = '') {
  const e = document.createElement(balise);
  if (classe) e.className = classe;
  if (html) e.innerHTML = html;
  return e;
}
export function toile(l, h = l) {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  return c;
}

/** Papier de chiffon raccordable : fibres, taches, grain. */
export function peindreParchemin(g, l, h, graine = 5) {
  const al = hasard(graine);
  g.fillStyle = '#dfcb9d'; g.fillRect(0, 0, l, h);
  const tache = (x, y, r, c) => {
    for (const dx of [-l, 0, l]) for (const dy of [-h, 0, h]) {
      if (x + dx < -r || x + dx > l + r || y + dy < -r || y + dy > h + r) continue;
      const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      d.addColorStop(0, c); d.addColorStop(1, c.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = d; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  };
  for (let i = 0; i < 46; i++) tache(al() * l, al() * h, (0.06 + al() * 0.2) * l, al() < 0.5 ? 'rgba(150,104,48,0.13)' : 'rgba(255,240,200,0.15)');
  for (let i = 0; i < 1500; i++) {
    const x = al() * l, y = al() * h, a = al() * 6.3, d = 3 + al() * 14;
    g.strokeStyle = al() < 0.5 ? 'rgba(104,68,28,0.12)' : 'rgba(255,244,214,0.12)'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * d, y + Math.sin(a) * d, x + Math.cos(a + 0.6) * d * 1.6, y + Math.sin(a + 0.6) * d * 1.6); g.stroke();
  }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(96,62,24,${0.04 + al() * 0.13})`; g.fillRect(al() * l, al() * h, 1 + al(), 1 + al()); }
}
export function poserParchemin(racine) {
  const c = toile(768); peindreParchemin(c.getContext('2d'), 768, 768);
  racine.style.setProperty('--fond-parchemin', `url(${c.toDataURL('image/jpeg', 0.9)})`);
}

/** Bandeau de zellige : une frise d'étoiles et de losanges, pour les cadres d'enluminure. */
export function friseZellige(g, x, y, l, h, couleurs = ['#2a9d8f', '#1d2347', '#8c2f39']) {
  const horizontal = l >= h, pas = horizontal ? h : l, n = Math.max(1, Math.round((horizontal ? l : h) / pas)), d = (horizontal ? l : h) / n;
  g.save(); g.fillStyle = '#1d2347'; g.fillRect(x, y, l, h);
  for (let i = 0; i < n; i++) {
    const cx = horizontal ? x + d * (i + 0.5) : x + l / 2, cy = horizontal ? y + h / 2 : y + d * (i + 0.5);
    g.fillStyle = '#e3bb5d'; tracerEtoile(g, cx, cy, pas * 0.52); g.fill();
    g.fillStyle = couleurs[i % couleurs.length]; tracerEtoile(g, cx, cy, pas * 0.38); g.fill();
    g.fillStyle = '#f7e8c4'; g.beginPath(); g.arc(cx, cy, pas * 0.1, 0, 7); g.fill();
  }
  g.restore();
}

export const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
export const borner = (v, a, b) => Math.max(a, Math.min(b, v));
