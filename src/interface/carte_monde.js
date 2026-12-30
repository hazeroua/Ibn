/**
 * La grande carte, de Séville à Damas, dans l'esprit d'al-Idrissi : mers striées d'écume, montagnes en chapelets de
 * couleur, routes pointées de rouge. La géographie est vraie, l'encre est rêveuse. Peinte une fois par orientation.
 */
import { toile, hasard, peindreParchemin, tracerEtoile, friseZellige } from './ornements.js';
import { dromadaire, olivier, palmier } from './vignettes.js';
import { AFRIQUE_ASIE, CADRE, EUROPE, FLEUVES, ILES, MER_ROUGE, MONTS, NOMS, ROUTES, VILLES } from './carte_monde_donnees.js';
import { dessinerVille } from './carte_villes.js';
import { tr, rtl, langue } from '../langue/langue.js';

export const L = 1560, H = 1182;
const B = 34, TONS = [['#b9774c', '#8f5638'], ['#9c7f96', '#765c72'], ['#6f9180', '#4f7062'], ['#c39a52', '#96743a'], ['#96636a', '#6f454b'], ['#7d8fa0', '#5c6d7e']];

/** Longitude, latitude → planche. `sud` retourne le monde, comme le faisait al-Idrissi. */
export function projeterMonde(lon, lat, sud) {
  const u = (lon - CADRE.ouest) / (CADRE.est - CADRE.ouest), v = (CADRE.nord - lat) / (CADRE.nord - CADRE.sud), l = L - 2 * B, h = H - 2 * B;
  return sud ? [L - B - u * l, H - B - v * h] : [B + u * l, B + v * h];
}

/** Contour à main levée : courbe passant par les points connus, avec des criques et des caps que la main invente. */
function contour(g, points, P, al, ferme = true, tremble = 1) {
  const q = points.map(P), n = q.length, f1 = al() * 90, f2 = al() * 90, pt = (i) => (ferme ? q[(i + n) % n] : q[Math.max(0, Math.min(n - 1, i))]); let premier = true;
  for (let i = 0; i < (ferme ? n : n - 1); i++) {
    const a = pt(i - 1), b = pt(i), c = pt(i + 1), d = pt(i + 2), D = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.max(1, Math.round(D / 5)), m = tremble * Math.min(3.4, D * 0.11), e = D > 120 ? 0 : 0.5; // les grands bords droits de la feuille restent droits
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t, h = (o) => b[o] + e * ((c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * t2 + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * t3) + (e ? 0 : (c[o] - b[o]) * t);
      const x = h(0), y = h(1), s = Math.min(1, j / 2, (k - j) / 2) * m, u = Math.sin(x * 0.31 + y * 0.17 + f1) + 0.6 * Math.sin(x * 0.13 - y * 0.41 + f2), v = Math.sin(y * 0.33 - x * 0.15 + f2) + 0.6 * Math.sin(x * 0.44 + y * 0.12 + f1);
      if (premier) { g.moveTo(x, y); premier = false; } else g.lineTo(x + u * s * 0.62, y + v * s * 0.62);
    }
  }
  if (ferme) g.closePath(); else g.lineTo(...q[n - 1]);
}
/** Une montagne au calame : crête cassée, ventre clair qui se perd dans le papier, hachures d'ombre. */
function mont(g, x, y, l, h, c, c2, al) {
  const p = [], n = 9; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.sin(Math.PI * t); p.push([x - l / 2 + l * t, y - h * Math.pow(a, 0.72) * (0.9 + 0.2 * al()) + (i % 2 ? h * 0.05 : 0)]); } p[0][1] = p[n][1] = y;
  const forme = new Path2D(); forme.moveTo(...p[0]); for (let i = 1; i < n; i++) forme.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); forme.lineTo(...p[n]); forme.closePath();
  const d = g.createLinearGradient(0, y - h, 0, y); d.addColorStop(0, c); d.addColorStop(0.55, c); d.addColorStop(1, '#d8bd88'); g.fillStyle = d; g.fill(forme);
  g.save(); g.clip(forme); g.globalAlpha = 0.55; g.fillStyle = c2; g.beginPath(); g.moveTo(x + l * 0.02, y - h * 1.1); g.quadraticCurveTo(x + l * 0.2, y - h * 0.5, x + l * 0.1, y); g.lineTo(x + l, y); g.lineTo(x + l, y - h * 1.2); g.fill(); g.globalAlpha = 1;
  g.strokeStyle = 'rgba(44,24,12,.55)'; g.lineWidth = 0.9; for (let i = 0; i < 7; i++) { const a = x + l * (0.06 + i * 0.062), b = y - h * (0.86 - i * 0.1); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + l * 0.05, b + h * 0.22, a + l * 0.03, b + h * (0.4 + al() * 0.16)); g.stroke(); }
  g.strokeStyle = 'rgba(255,244,214,.4)'; g.lineWidth = 1.3; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x - l * (0.1 + i * 0.1), y - h * (0.78 - i * 0.16)); g.quadraticCurveTo(x - l * (0.16 + i * 0.09), y - h * 0.4, x - l * (0.2 + i * 0.09), y - h * 0.1); g.stroke(); } g.restore();
  g.lineJoin = 'round'; g.lineWidth = 1.7; g.strokeStyle = '#33200f'; g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < n; i++) g.quadraticCurveTo(...p[i], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[n]); g.stroke();
}
/** Écume : longues lignes ondulées, plus serrées et plus pâles vers les côtes. */
function vagues(g, x0, y0, x1, y1, pas, al, c) {
  g.lineCap = 'round';
  for (let y = y0; y < y1; y += pas) { const f = al() * 6, e = 0.8 + al() * 0.5; g.strokeStyle = c; g.lineWidth = 1.1 + al() * 0.8; g.beginPath(); for (let x = x0; x <= x1; x += 7) { const q = y + Math.sin(x * 0.105 + f) * 3 * e + Math.sin(x * 0.021 + f) * 2.6; if (x === x0) g.moveTo(x, q); else g.lineTo(x, q); } g.stroke(); }
}

function lacher(g, sud, P, al) {
  // Mers
  g.save(); g.beginPath(); g.rect(B, B, L - 2 * B, H - 2 * B); g.clip();
  const f = g.createLinearGradient(0, 0, L, H); f.addColorStop(0, '#2c5a72'); f.addColorStop(0.5, '#3a7285'); f.addColorStop(1, '#2d5e74'); g.fillStyle = f; g.fillRect(0, 0, L, H);
  for (let i = 0; i < 60; i++) { const x = al() * L, y = al() * H, r = 60 + al() * 170, d = g.createRadialGradient(x, y, 0, x, y, r); const c = al() < 0.5 ? '18,48,66' : '118,168,168'; d.addColorStop(0, `rgba(${c},.2)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  vagues(g, 0, 8, L, H, 13, al, 'rgba(226,240,234,.42)');
  // Terres : liseré clair dans l'eau, puis le parchemin
  const terres = new Path2D(), tracer = { moveTo: (x, y) => terres.moveTo(x, y), lineTo: (x, y) => terres.lineTo(x, y), closePath: () => terres.closePath() };
  for (const t of [AFRIQUE_ASIE, EUROPE, ...ILES]) contour(tracer, t, P, al);
  g.lineJoin = 'round'; for (const [w, c] of [[24, 'rgba(150,196,186,.20)'], [13, 'rgba(178,214,200,.34)'], [6, 'rgba(236,240,222,.55)']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(terres); }
  const papier = toile(L, H), q = papier.getContext('2d'); peindreParchemin(q, L, H, 33);
  // Lavis : le sable au sud, le vert des pluies au nord et le long du Nil et de l'Atlas
  const lavis = [[-7, 34, 170, '122,134,72,.42'], [-1, 35.6, 120, '122,134,72,.36'], [6, 36.4, 130, '122,134,72,.40'], [10, 36, 70, '122,134,72,.36'], [-4, 40, 230, '138,146,84,.38'], [5, 45, 260, '110,128,76,.40'], [14, 43, 200, '120,134,80,.34'], [23, 42, 240, '112,128,76,.38'], [33, 39, 260, '142,140,82,.34'], [36, 34, 110, '128,136,76,.36'], [31, 30.6, 74, '104,132,70,.55'], [32, 26, 60, '104,132,70,.38'], [-4, 14.5, 260, '126,126,62,.36'], [12, 13, 300, '126,126,62,.34'],
    [-2, 26, 330, '206,140,66,.40'], [10, 25, 380, '214,150,74,.42'], [22, 25, 360, '204,138,66,.40'], [28, 20, 280, '196,126,62,.34'], [41, 27, 260, '208,142,70,.38'], [-9, 23, 240, '204,140,70,.36']];
  for (const [x, y, r, c] of lavis) { const [a, b] = P([x, y]), d = q.createRadialGradient(a, b, 0, a, b, r); d.addColorStop(0, `rgba(${c})`); d.addColorStop(1, `rgba(${c.replace(/[\d.]+$/, '0')})`); q.fillStyle = d; q.fillRect(a - r, b - r, 2 * r, 2 * r); }
  g.save(); g.clip(terres); g.drawImage(papier, 0, 0);
  // Mer Rouge et fleuves, dans les terres
  const rouge = new Path2D(), tr = { moveTo: (x, y) => rouge.moveTo(x, y), lineTo: (x, y) => rouge.lineTo(x, y), closePath: () => rouge.closePath() }; contour(tr, MER_ROUGE, P, al);
  g.lineWidth = 9; g.strokeStyle = 'rgba(170,96,56,.3)'; g.stroke(rouge); g.fillStyle = '#3a7285'; g.fill(rouge); g.save(); g.clip(rouge); vagues(g, L * (sud ? 0 : 0.7), 0, L * (sud ? 0.3 : 1), H, 11, al, 'rgba(226,240,234,.5)'); g.restore(); g.lineWidth = 2.4; g.strokeStyle = '#3a2413'; g.stroke(rouge);
  for (const r of FLEUVES) for (const [w, c] of [[r.l + 3, '#3a2413'], [r.l, '#4a8494'], [r.l * 0.28, 'rgba(230,242,236,.6)']]) { g.beginPath(); contour(g, r.p, P, hasard(9), false, 1.6); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.stroke(); }
  g.lineWidth = 15; g.strokeStyle = 'rgba(168,92,50,.24)'; g.stroke(terres);
  g.restore(); g.lineWidth = 2.6; g.strokeStyle = '#33200f'; g.stroke(terres); g.restore();
  return terres;
}

function semer(g, P, terres, al) {
  const S = [], villes = Object.values(VILLES).map((v) => ({ p: P([v.x, v.y]), r: v.t * 0.62 })), noms = NOMS.filter((n) => !n.mer).map((n) => ({ p: P([n.x, n.y]), l: n.nom.length * n.t * 0.34, h: n.t * 1.1 }));
  const libre = (x, y, m = 0) => villes.every((v) => Math.hypot(v.p[0] - x, v.p[1] - y) > v.r + m) && noms.every((n) => Math.abs(n.p[0] - x) > n.l + m || Math.abs(n.p[1] - y + 8) > n.h + m), ici = (x, y) => g.isPointInPath(terres, x, y);
  for (const m of MONTS) {
    const p = m.p.map(P); let tot = 0; const l = [0]; for (let i = 1; i < p.length; i++) l.push(tot += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    const n = Math.ceil(m.n * 1.5);
    for (let k = 0; k < n; k++) {
      const s = (tot * (k + 0.5)) / n;let i = 1; while (i < l.length - 1 && l[i] < s) i++; const t = (s - l[i - 1]) / (l[i] - l[i - 1] || 1), x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, y = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t + (al() - 0.5) * 9, h = m.h * (0.76 + al() * 0.42), c = TONS[Math.floor(al() * TONS.length)];
      if (libre(x, y, -4)) S.push({ y, f: () => mont(g, x, y + h * 0.35, h * (1.2 + al() * 0.4), h, c[0], c[1], al) });
    }
  }
  const presMont = MONTS.flatMap((m) => m.p.map(P)), route = ROUTES.flatMap((r) => r.points.map(P));
  const loinDe = (l, x, y, d) => l.every((q) => Math.hypot(q[0] - x, q[1] - y) > d);
  for (let k = 0; k < 900; k++) {
    const lon = CADRE.ouest + al() * 57, lat = CADRE.sud + al() * 34, [x, y] = P([lon, lat]); if (!ici(x, y) || !libre(x, y, 12) || !loinDe(presMont, x, y, 36) || !loinDe(route, x, y, 14)) continue;
    if (!loinDe(S.map((s) => [s.x ?? -99, s.y]), x, y, lat < 31 ? 38 : 26)) continue;
    if (lat > 17.5 && lat < 30.5 && !(lon > 29.5 && lon < 33.6)) S.push({ x, y, f: () => { g.strokeStyle = 'rgba(150,86,38,.75)'; g.lineWidth = 1.7; const e = 13 + (k % 9); g.beginPath(); g.moveTo(x - e, y + 4); g.quadraticCurveTo(x - e * 0.3, y - 9, x + e * 0.3, y - 2); g.quadraticCurveTo(x + e * 0.6, y + 3, x + e * 1.2, y + 4); g.moveTo(x - e * 0.2, y + 9); g.quadraticCurveTo(x + e * 0.4, y + 1, x + e * 1.1, y + 10); g.stroke(); } });
    else if (lat > 33.2 && lat < 39 && k % 3) S.push({ x, y, f: () => olivier(g, x, y + 7, 17 + (k % 6)) });
    else if (lat >= 39) S.push({ x, y, f: () => { for (const [a, b] of [[-5, 2], [5, 0], [0, 6]]) { g.fillStyle = k % 2 ? '#5f7350' : '#6e7f55'; g.strokeStyle = '#33200f'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + a, y + b - 17); g.quadraticCurveTo(x + a + 8, y + b - 5, x + a + 5, y + b); g.lineTo(x + a - 5, y + b); g.quadraticCurveTo(x + a - 8, y + b - 5, x + a, y + b - 17); g.fill(); g.stroke(); } } });
    else if (lat <= 17.5 || (lon > 30 && lon < 33 && lat < 30)) S.push({ x, y, f: () => palmier(g, x, y + 8, 25 + (k % 8)) });
  }
  return S;
}

function navire(g, x, y, t, s) { g.save(); g.translate(x, y); g.scale(t * s, t); g.lineJoin = 'round'; g.lineWidth = 0.05; g.strokeStyle = '#33200f'; g.beginPath(); g.moveTo(-0.55, 0); g.quadraticCurveTo(0, 0.12, 0.6, -0.1); g.quadraticCurveTo(0.42, 0.3, 0.2, 0.31); g.lineTo(-0.3, 0.31); g.quadraticCurveTo(-0.5, 0.24, -0.55, 0); g.fillStyle = '#7b4a2a'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.42, -0.06); g.quadraticCurveTo(0.25, -0.42, 0.3, -1); g.quadraticCurveTo(0.52, -0.5, 0.46, -0.1); g.closePath(); g.fillStyle = '#efe2c4'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.05, 0.04); g.lineTo(0.1, -0.68); g.stroke(); g.restore(); }

function ecrire(g, texte, x, y, police, encre, halo, k = 6) { g.font = police; g.lineJoin = 'round'; g.lineWidth = k; g.strokeStyle = halo; g.strokeText(texte, x, y); g.fillStyle = encre; g.fillText(texte, x, y); }

function nommer(g, P) {
  g.textBaseline = 'middle';
  for (const n of NOMS) {
    const [x, y] = P([n.x, n.y]); g.save(); g.translate(x, y); if (n.a) g.rotate(n.a); g.textAlign = 'center'; g.globalAlpha = 0.9; if (rtl()) { ecrire(g, n.ar, 0, 0, `${Math.round(n.t * 1.1)}px "Amiri Arabe"`, n.mer ? '#f3ecd6' : '#7a3423', n.mer ? 'rgba(34,74,92,.8)' : 'rgba(232,210,164,.75)', 5); g.restore(); continue; } g.letterSpacing = `${Math.round(n.t * 0.09)}px`;
    const e = n.mer ? '#f3ecd6' : '#7a3423', h = n.mer ? 'rgba(34,74,92,.8)' : 'rgba(232,210,164,.75)'; ecrire(g, n.nom, 0, n.t * 0.42, `italic ${Math.round(n.t * 0.8)}px Amiri`, e, h, 5); g.letterSpacing = '0px'; ecrire(g, n.ar, 0, -n.t * 0.42, `${Math.round(n.t * 0.86)}px "Amiri Arabe"`, e, h, 5); g.restore();
  }
}

const COTE = { left: 'right', right: 'left', center: 'center' };
function placerVilles(g, P, sud) {
  // Carte retournée : chaque nom passe de l'autre côté de sa ville, comme la mer qu'il évitait
  const l = Object.entries(VILLES).map(([id, v]) => ({ id, ...v, n: sud ? [-v.n[0], -v.n[1] - (v.n[2] === 'center' ? 4 : 0), COTE[v.n[2]]] : v.n, p: P([v.x, v.y]) })).sort((a, b) => a.p[1] - b.p[1]);
  for (const v of l) {
    const [x, y] = v.p, vive = !!v.region, r = v.t * 0.78, d = g.createRadialGradient(x, y, r * 0.2, x, y, r), c = vive ? '244,230,194' : '226,208,166'; d.addColorStop(0, `rgba(${c},.92)`); d.addColorStop(0.62, `rgba(${c},.7)`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (vive) { dessinerVille(g, v.f, x, y, v.t); continue; }
    // Pas encore bâtie : l'encre a pâli, comme derrière un voile
    g.save(); g.globalAlpha = 0.62; g.filter = 'saturate(.35) contrast(.85)'; dessinerVille(g, v.f, x, y, v.t); g.restore();
  }
  for (const v of l) {
    const [x, y] = v.p, vive = !!v.region, [dx, dy, a] = v.n, t = vive ? 40 : 23, enc = vive ? '#8c2f39' : '#4a3524', halo = vive ? 'rgba(246,232,198,.95)' : 'rgba(236,218,178,.86)'; g.textAlign = a; g.textBaseline = 'middle';
    if (rtl()) { g.globalAlpha = vive ? 1 : 0.85; ecrire(g, v.ar, x + dx, y + dy, `700 ${Math.round(t * 1.12)}px Amiri`, enc, halo, vive ? 8 : 5); g.globalAlpha = 1; continue; }
    ecrire(g, v.nom, x + dx, y + dy + t * 0.05, `700 ${t}px Amiri`, enc, halo, vive ? 8 : 5); const l2 = g.measureText(v.nom).width; g.globalAlpha = vive ? 0.95 : 0.8;
    if (vive) ecrire(g, v.ar, a === 'left' ? x + dx + l2 / 2 : a === 'right' ? x + dx - l2 / 2 : x + dx, y + dy - t * 0.92, `${Math.round(t * 0.8)}px "Amiri Arabe"`, enc, halo, 6);
    else { g.textAlign = 'center'; const cx = a === 'left' ? x + dx + l2 / 2 : a === 'right' ? x + dx - l2 / 2 : x + dx, bas = dy >= -12; ecrire(g, v.ar, cx, y + dy + (bas ? t * 0.95 : -t * 0.95), '19px "Amiri Arabe"', enc, halo, 4); }
    g.globalAlpha = 1;
  }
}

function encadrer(g, sud) {
  friseZellige(g, 0, 0, L, 28); friseZellige(g, 0, H - 28, L, 28); friseZellige(g, 0, 28, 28, H - 56); friseZellige(g, L - 28, 28, 28, H - 56);
  g.strokeStyle = '#d9b05a'; g.lineWidth = 5; g.strokeRect(31, 31, L - 62, H - 62); g.strokeStyle = '#33200f'; g.lineWidth = 1.4; g.strokeRect(35, 35, L - 70, H - 70);
  for (const [t, x, y] of [[sud ? 'Sud' : 'Nord', L / 2, 34], [sud ? 'Nord' : 'Sud', L / 2, H - 34], [sud ? 'Est' : 'Ouest', 34, H / 2], [sud ? 'Ouest' : 'Est', L - 34, H / 2]]) { g.fillStyle = '#7e2b34'; tracerEtoile(g, x, y, 42); g.fill(); g.strokeStyle = '#d9b05a'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#f7e8c4'; g.font = '700 22px Amiri'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tr(t), x, y + 1); }
}

const planches = {};
export function plancheMonde(sud) {
  const cle = (sud ? 's' : 'n') + langue(); if (planches[cle]) return planches[cle];
  const c = toile(L, H), g = c.getContext('2d'), al = hasard(1154), P = ([a, b]) => projeterMonde(a, b, sud); // 1154 : l'année où al-Idrissi rend sa carte
  peindreParchemin(g, L, H, 21); const terres = lacher(g, sud, P, al);
  g.save(); g.beginPath(); g.rect(B, B, L - 2 * B, H - 2 * B); g.clip();
  const S = semer(g, P, terres, al);
  for (const r of ROUTES) { g.setLineDash(r.vive ? [13, 7] : [7, 8]); g.lineWidth = r.vive ? 4.6 : 2.6; g.strokeStyle = r.vive ? '#9c2f28' : 'rgba(146,62,40,.8)'; g.beginPath(); contour(g, r.points, P, hasard(4), false, 2); g.stroke(); } g.setLineDash([]);
  S.sort((a, b) => a.y - b.y).forEach((s) => s.f());
  const s = sud ? -1 : 1;
  for (const [a, b, t] of [[1.2, 21.1, 1], [2.05, 21.75, 0.92], [2.9, 22.4, 0.84], [14.2, 30.35, 0.8], [15, 30.1, 0.74]]) { const [x, y] = P([a, b]); dromadaire(g, x, y, 30 * t, '#b98048', a < 5 ? '#7a3423' : '#4f7062'); }
  for (const [a, b, t] of [[6.2, 40, 42], [29.2, 33.4, 50], [-11.4, 33.2, 48], [18.2, 36.9, 36]]) { const [x, y] = P([a, b]); navire(g, x, y, t, s * (a < 0 ? -1 : 1)); }
  // Le papier boit l'encre : son grain et ses taches repassent par-dessus tout ce qui est peint
  const grain = toile(L, H); peindreParchemin(grain.getContext('2d'), L, H, 58);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.42; g.drawImage(grain, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  for (let k = 0; k < 5200; k++) { const x = al() * L, y = al() * H; g.fillStyle = al() < 0.6 ? 'rgba(236,216,172,.34)' : 'rgba(52,30,12,.2)'; g.fillRect(x, y, 0.6 + al() * 1.7, 0.6 + al() * 1.3); }
  nommer(g, P); placerVilles(g, P, sud);
  const ombre = g.createRadialGradient(L / 2, H / 2, H * 0.42, L / 2, H / 2, L * 0.62); ombre.addColorStop(0, 'rgba(50,26,10,0)'); ombre.addColorStop(1, 'rgba(50,26,10,.34)'); g.fillStyle = ombre; g.fillRect(0, 0, L, H); g.restore();
  // Le temps : pliures
  for (const x of [L / 3, (2 * L) / 3]) { const d = g.createLinearGradient(x - 12, 0, x + 12, 0); d.addColorStop(0, 'rgba(60,34,14,0)'); d.addColorStop(0.48, 'rgba(60,34,14,.2)'); d.addColorStop(0.52, 'rgba(255,244,214,.22)'); d.addColorStop(1, 'rgba(255,244,214,0)'); g.fillStyle = d; g.fillRect(x - 12, 0, 24, H); }
  encadrer(g, sud); return (planches[cle] = c);
}
