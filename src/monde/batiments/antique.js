// Monde romain : aqueduc de Zaghouan et ruines de Carthage.
import { C, ton, melange } from './outils.js';

const PIERRE = 0xd2ae78, PIED = 0x8d6e4c, CLAIR = 0xeacb98, MARBRE = 0xeadcc4;

/** Tracé de l'aqueduc : origine, direction, niveau du canal. */
export const AQUEDUC = { x0: -160, z0: 230, x1: -820, z1: 1420 };
const L = Math.hypot(660, 1190), UX = -660 / L, UZ = 1190 / L;
const point = s => [AQUEDUC.x0 + UX * s, AQUEDUC.z0 + UZ * s];
const niveau = s => 37 + 9 * Math.min(1, s / 1000);

/** Abscisses où une piste passe sous l'aqueduc, et demi-largeur de la travée qui s'y ouvre (plus large si la piste arrive de biais). */
function croisements(pistes) {
  const r = [];
  for (const p of pistes) for (let i = 0; i < p.points.length - 1; i++) {
    const f = q => (q.x - AQUEDUC.x0) * UZ - (q.z - AQUEDUC.z0) * UX, a = p.points[i], b = p.points[i + 1], u = f(a), v = f(b);
    if (u * v > 0) continue;
    const t = u / (u - v), s = (a.x + (b.x - a.x) * t - AQUEDUC.x0) * UX + (a.z + (b.z - a.z) * t - AQUEDUC.z0) * UZ;
    if (s > 10 && s < L - 10) r.push([s, Math.min(13.2, Math.max(4.9, 5 * Math.hypot(b.x - a.x, b.z - a.z) / (Math.abs(u - v) || 1)))]);
  }
  return r.sort((a, b) => a[0] - b[0]);
}

/** Aqueduc géant : piles à ressauts, arches, seconde arche de contreventement, brèches et éboulis. */
export function aqueduc(B, H, pistes, r) {
  const angle = Math.atan2(UX, UZ), piles = [], bornes = [0, ...croisements(pistes).flatMap(([s, d]) => [s - d, s + d]), L - 60];
  for (let i = 0; i < bornes.length - 1; i++) { const a = bornes[i], b = bornes[i + 1], n = i % 2 ? 1 : Math.max(1, Math.round((b - a) / 9)); for (let k = 0; k < n; k++) piles.push(a + (b - a) * k / n); }
  piles.push(L - 60);
  const surPiste = (x, z) => pistes.some(p => p.points.some(q => Math.hypot(q.x - x, q.z - z) < p.largeur + 4));
  // Brèches : quelques travées effondrées, jamais deux grandes de suite
  const casse = new Set(); for (let i = 9; i < piles.length - 12; i += r.entier(13, 24)) { casse.add(i); if (r.chance(0.45)) casse.add(i + 1); } piles.forEach((s, i) => { if (piles[i + 1] - s > 16) casse.add(i); });
  for (let i = 0; i < piles.length; i++) {
    const s = piles[i], [x, z] = point(s), h0 = Math.min(H(x, z), H(x + 1.6, z), H(x - 1.6, z)) - 0.6, haut = niveau(s), h = haut - h0, ruine = casse.has(i) || casse.has(i - 1);
    if (h < 2.5) break;
    B.ici(x, z).pose(x, h0, z, angle);
    const k = 0.93 + r() * 0.14, sommet = casse.has(i) && casse.has(i - 1) ? h * r.entre(0.35, 0.7) : h - 4.2;
    const etage = (y0, y1, e) => { if (y1 > y0 + 0.2) { B.g.boite(0, y0, 0, 3.4 * e, y1 - y0, 3 * e, melange(ton(PIED, k), ton(PIERRE, k), y0 / h), { haut: melange(ton(PIERRE, k), ton(CLAIR, k), y1 / h), dessus: CLAIR }); } };
    const y1 = Math.min(sommet, h * 0.3), y2 = Math.min(sommet, h * 0.62);
    etage(0, y1, 1.22); etage(y1, y2, 1.1); etage(y2, sommet, 1);
    for (const [y, e] of [[y1, 1.28], [y2, 1.16]]) if (y < sommet - 0.5) B.g.boite(0, y - 0.18, 0, 3.4 * e, 0.36, 3 * e, ton(CLAIR, k), { faces: 'EOSNHB' });
    B.solide(0, 0, 0, 3.8, sommet, 3.3, true);
    // Assises en saillie : la patine des grands blocs
    for (let j = 0; j < 5; j++) { const y = r.entre(1, sommet - 1), q = r.chance(0.5) ? 1 : -1, e = y < y1 ? 1.22 : y < y2 ? 1.1 : 1; B.d.boite(q * 1.7 * e, y, r.entre(-0.8, 0.8), 0.1, 0.5, r.entre(0.7, 1.3), ton(r.chance(0.5) ? PIED : CLAIR, r.entre(0.85, 1.05)), { faces: 'EOSNHB' }); }
    if (!ruine) { B.g.boite(0, h - 4.2, 0, 3.4, 4.2, 3, ton(PIERRE, k), { haut: ton(CLAIR, k), faces: 'EO' }); if (r.chance(0.3)) for (let j = 0; j < 3; j++) B.d.tronc(1.75, h - r.entre(0.5, 3), r.entre(-1, 1), 0.5, 0.5, 0.6, 0.3, C.feuilleSombre, C.feuille); }
    else for (let j = 0; j < 9; j++) { const e = r.entre(0.5, 1.7), X = r.entre(-6, 6), Z = r.entre(-4, 7), [wx, wz] = [x + Math.cos(angle) * X + Math.sin(angle) * Z, z - Math.sin(angle) * X + Math.cos(angle) * Z]; if (surPiste(wx, wz)) continue; B.pose(X, H(wx, wz) - h0 - e * 0.25, Z, r() * 6, r.entre(-0.4, 0.4), r.entre(-0.4, 0.4)); B.g.boite(0, 0, 0, e * 1.3, e * 0.8, e, PIED, { haut: PIERRE, dessus: CLAIR, faces: 'EOSNHB' }); B.fin(); if (e > 1) B.solide(X, H(wx, wz) - h0, Z, e, e * 0.6, e); }
    B.fin();
    if (i === piles.length - 1 || casse.has(i)) continue;
    // Travée entre cette pile et la suivante
    const s1 = piles[i + 1], m = (s + s1) / 2, [mx, mz] = point(m), hm = niveau(m), D = s1 - s, ouv = D - 3, corps = Math.min(D > 11 ? 10.5 : 8.2, hm - H(mx, mz) - 0.4);
    if (corps < 2.6) continue;
    B.ici(mx, mz).pose(mx, hm - corps, mz, angle + Math.PI / 2, 0, 0);
    B.g.murArc({ l: D, h: corps, e: 3, ouv, hn: Math.max(0.2, corps - 1.5 - ouv / 2 * 1.02), n: 8, coul: ton(PIERRE, k), haut: ton(CLAIR, k), dedans: ton(PIED, 0.95), brise: 1 });
    // Voussoirs et corniche du canal
    const R = ouv / 2, yn = Math.max(0.2, corps - 1.5 - R * 1.02);
    for (const q of [1, -1]) for (let j = 0; j < 9; j++) { const f = t => [Math.cos(Math.PI - (t / 9) * Math.PI) * q, Math.sin((t / 9) * Math.PI)], [a, b] = f(j), [c, d] = f(j + 1), Z = q * 1.54; B.g.quad([a * R, yn + b * R, Z], [c * R, yn + d * R, Z], [c * (R + 0.7), yn + d * (R + 0.7), Z], [a * (R + 0.7), yn + b * (R + 0.7), Z], ton(j % 2 ? CLAIR : PIERRE, 0.98)); }
    B.g.boite(0, corps - 0.1, 0, D, 0.35, 3.6, CLAIR, { faces: 'EOSNHB' });
    for (const q of [-1, 1]) B.g.boite(0, corps + 0.25, q * 1.3, D, 0.9, 0.5, PIERRE, { haut: CLAIR });
    B.solide(0, corps - 1, 0, D, 1.25, 3.4); for (const q of [-1, 1]) B.solide(0, corps + 0.25, q * 1.3, D, 0.9, 0.5);
    B.fin();
    const g = hm - H(mx, mz); // seconde arche, à mi-hauteur
    if (g > 15 && D < 11) {
      const y = H(mx, mz) + g * 0.42; B.pose(mx, y, mz, angle + Math.PI / 2);
      B.g.murArc({ l: D, h: 4.3, e: 2.3, ouv, hn: 0.3, n: 8, coul: ton(PIERRE, k * 0.95), haut: ton(PIERRE, k), dedans: PIED, brise: 1 }); B.solide(0, 3.4, 0, D, 0.9, 2.3); B.fin();
    }
  }
  const s = piles[4] + 4.5, [ox, oz] = point(s);
  return { obs: { x: ox + UZ * 34, z: oz - UX * 34, angle: Math.atan2(-UZ, UX) } };
}

/** Colonne corinthienne ; `h` total, `casse` : fût brisé sans chapiteau. */
function colonne(B, x, z, h, r, casse = false, k = 1) {
  const c = ton(MARBRE, k), s = ton(MARBRE, 0.74 * k);
  B.g.boite(x, 0, z, 1.7, 0.35, 1.7, s, { haut: c }); B.g.tour(x, 0.35, z, [[0.82, 0, s], [0.85, 0.2, c], [0.64, 0.4, c]], 10, c);
  const f = casse ? h : h - 1.2;
  B.g.tour(x, 0.75, z, [[0.62, 0, ton(C.sable, 0.75 * k)], [0.6, (f - 0.75) * 0.5, c], [0.52, f - 0.75, ton(MARBRE, 1.05 * k)], [0, f - 0.75 + (casse ? r.entre(-0.3, 0.5) : 0), c]], 10, c);
  if (!casse) { B.g.tour(x, f, z, [[0.56, 0, s], [0.72, 0.3, c], [0.62, 0.42, s], [0.95, 0.85, c]], 8, c); B.g.boite(x, f + 0.85, z, 1.75, 0.35, 1.75, c, { faces: 'EOSNHB' }); }
  B.rond(x, 0, z, 0.68, h);
}
const tambour = (B, x, z, a, r) => { B.pose(x, 0.5, z, a, 0, Math.PI / 2 + r.entre(-0.06, 0.06)); B.g.cylindre(0, -0.8, 0, 0.58, r.entre(1.1, 2.2), 9, ton(MARBRE, 0.75), 0.56, MARBRE); B.fin(); B.rond(x, 0, z, 0.8, 1); };
const pan = (B, x, z, a, l, h, e, r) => { // mur ruiné, sommet en dents
  B.pose(x, 0, z, a); const n = Math.round(l / 1.6);
  for (let i = 0; i < n; i++) { const k = h * r.entre(0.55, 1) * (1 - 0.35 * Math.abs(i / (n - 1) - 0.45)); B.g.boite(-l / 2 + (i + 0.5) * l / n, 0, 0, l / n + 0.02, k, e, PIED, { haut: PIERRE, dessus: CLAIR }); B.solide(-l / 2 + (i + 0.5) * l / n, 0, 0, l / n, k, e); }
  for (let j = 1; j < h * 0.55; j += 1.4) B.d.boite(0, j, 0, l - 0.3, 0.18, e + 0.06, C.brique, { faces: 'SN' });
  B.fin();
};

/** Carthage : capitole à colonnes, arc de triomphe, thermes éventrés, odéon, mosaïque, face à la mer (nord-est). */
export function carthage(B, r) {
  // Grand temple : podium, deux files de colonnes, fragments d'entablement
  B.pose(8, 0, -22, -0.5);
  for (let i = 0; i < 4; i++) { const e = 4 - i; B.g.boite(0, i * 0.4, 0, 40 + e * 1.4, 0.4, 20 + e * 1.4, ton(MARBRE, 0.72), { haut: ton(MARBRE, 0.95), dessus: ton(MARBRE, 0.95) }); B.solide(0, i * 0.4, 0, 40 + e * 1.4, 0.4, 20 + e * 1.4); }
  B.pose(0, 1.6, 0);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    const x = -17.5 + i * 5, etat = s < 0 ? [1, 1, 1, 1, 1, 0.5, 1, 1][i] : [1, 1, 0.3, 0, 0.6, 1, 1, 0.25][i];
    if (etat) colonne(B, x, s * 8, etat === 1 ? 10.5 : 10.5 * etat, r, etat < 1, 0.95 + r() * 0.1);
  }
  for (const [a, b, s] of [[0, 4, -1], [6, 7, -1], [0, 1, 1], [5, 6, 1]]) { const x0 = -17.5 + a * 5 - 0.9, x1 = -17.5 + b * 5 + 0.9; B.g.boite((x0 + x1) / 2, 10.5, s * 8, x1 - x0, 0.9, 1.5, ton(MARBRE, 0.85), { haut: MARBRE, faces: 'EOSNHB' }); B.g.boite((x0 + x1) / 2, 11.4, s * 8, x1 - x0 + 0.5, 0.5, 2.1, MARBRE, { faces: 'EOSNHB' }); }
  const fr = 9.95; B.g.tri([-18.6, 11.9, -7.4], [-18.6, 11.9, -9], [-14, 11.9 + fr * 0, -8.2], MARBRE); // éclat de corniche
  for (let i = 0; i < 6; i++) tambour(B, r.entre(-14, 14), r.entre(-3.5, 4.5), r() * 3, r);
  B.fin().fin();
  // Arc de triomphe, seul debout sur la crête : la silhouette
  B.pose(-38, 0, 26, 0.95);
  B.g.murArc({ l: 15, h: 13.5, e: 5, ouv: 6, hn: 6, n: 12, coul: ton(MARBRE, 0.66), haut: MARBRE, cotes: true, brise: 1 }); for (const s of [-1, 1]) B.solide(s * 5.25, 0, 0, 4.5, 13.5, 5); B.solide(0, 9, 0, 6, 4.5, 5);
  for (const f of [0, Math.PI]) { B.pose(0, 0, 0, f); B.pose(0, 0, 2.5); for (const s of [-1, 1]) { colonne(B, s * 4, 0.9, 10, r); colonne(B, s * 6.8, 0.9, 10, r); B.g.boite(s * 5.4, 10, 0.7, 5.2, 0.8, 1.8, MARBRE, { faces: 'EOSNHB' }); } for (let k = 0; k < 11; k++) { const g = t => { const a = Math.PI - (t / 11) * Math.PI; return [Math.cos(a), Math.sin(a)]; }, [a, b] = g(k), [c, d] = g(k + 1); B.g.quad([a * 3, 6 + b * 3, 0.06], [c * 3, 6 + d * 3, 0.06], [c * 3.9, 6 + d * 3.9, 0.06], [a * 3.9, 6 + b * 3.9, 0.06], ton(MARBRE, k % 2 ? 1.05 : 0.85)); } B.g.boite(0, 11.1, 0.1, 15.4, 0.4, 0.5, MARBRE, { faces: 'EOSHB' }); B.fin().fin(); }
  B.g.boite(-2.5, 13.5, 0, 8, 2.2, 4, ton(MARBRE, 0.85), { haut: MARBRE }); B.g.boite(3.4, 13.5, 0, 3.4, 1, 3.6, ton(MARBRE, 0.85), { haut: MARBRE }); B.fin();
  // Thermes : hautes baies de brique, voûte crevée
  B.pose(48, 0, 34, -0.35);
  for (let i = -1; i <= 1; i++) { B.pose(i * 12, 0, 0); B.g.murArc({ l: 12, h: 17 - Math.abs(i) * 2 - (i > 0 ? 3 : 0), e: 3, ouv: 7.6, hn: 7.4, n: 10, coul: ton(PIED, 0.95), haut: PIERRE, cotes: true, brise: 1 }); for (const s of [-1, 1]) B.solide(s * 4.9, 0, 0, 2.2, 14, 3); B.solide(0, 11.6, 0, 7.6, 2.4, 3); B.d.boite(0, 7.2, 0, 12.1, 0.3, 3.2, C.brique, { faces: 'SN' }); B.fin(); }
  for (let k = 0; k < 5; k++) { const f = t => { const a = (t / 12) * Math.PI; return [Math.cos(a) * 9 - 9 + 1.5, Math.sin(a) * 6]; }, [a, b] = f(k), [c, d] = f(k + 1), l = 11 - k * 1.3; B.g.quad([-l, 13 + b * 0.5, a], [l * 0.7, 13 + b * 0.5, a], [l * 0.7, 13 + d * 0.5, c], [-l, 13 + d * 0.5, c], C.brique, C.brique, PIERRE, PIERRE); B.g.quad([l * 0.7, 12.7 + b * 0.5, a], [-l, 12.7 + b * 0.5, a], [-l, 12.7 + d * 0.5, c], [l * 0.7, 12.7 + d * 0.5, c], PIED); }
  pan(B, -18, -10, Math.PI / 2, 19, 9, 1.6, r); pan(B, 18, -8, Math.PI / 2, 14, 6, 1.6, r); pan(B, -4, -19, 0, 20, 4.5, 1.4, r); B.fin();
  // Odéon : gradins en demi-cercle ouverts sur la mer
  B.pose(-20, 0, -58, 0.5);
  for (let j = 0; j < 7; j++) for (let i = 0; i < 14; i++) {
    if (j > 4 && (i * 7 + j * 3) % 5 === 0) continue;
    const R0 = 9 + j * 1.6, a0 = (i / 14) * Math.PI, a1 = ((i + 1) / 14) * Math.PI, y = 0.45 * (j + 1), p = (a, R, h) => [Math.cos(a) * R, h, Math.sin(a) * R], c = ton(MARBRE, 0.8 + ((i + j) % 3) * 0.07);
    B.g.quad(p(a1, R0 + 1.6, y), p(a0, R0 + 1.6, y), p(a0, R0, y), p(a1, R0, y), c); B.g.quad(p(a0, R0, y - 0.45), p(a1, R0, y - 0.45), p(a1, R0, y), p(a0, R0, y), ton(c, 0.7)); if (j === 6 || j === 4) B.g.quad(p(a1, R0 + 1.6, 0), p(a0, R0 + 1.6, 0), p(a0, R0 + 1.6, y), p(a1, R0 + 1.6, y), PIED, PIED, c, c);
    const am = (a0 + a1) / 2; B.pose(Math.cos(am) * (R0 + 0.8), 0, Math.sin(am) * (R0 + 0.8), -am + Math.PI / 2); B.solide(0, 0, 0, (R0 + 1.6) * Math.PI / 14, y, 1.6); B.fin();
  }
  B.fin();
  // Mosaïque, statue sans tête, murets, tambours épars, cyprès dehors laissés à la végétation
  B.pose(34, 0.05, -6, 0.3); for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++) { if ((i * 5 + j * 11) % 17 === 0) continue; const b = i === 0 || j === 0 || i === 13 || j === 8, d = Math.hypot(i - 6.5, j - 4), c = b ? C.grenat : d < 2 ? C.safran : d < 3.2 ? C.bleu : (i + j) % 2 ? MARBRE : 0xd9a27c; B.d.quad([i * 0.6 - 4.2, 0, j * 0.6 - 2.1], [i * 0.6 - 3.62, 0, j * 0.6 - 2.1], [i * 0.6 - 3.62, 0, j * 0.6 - 2.68], [i * 0.6 - 4.2, 0, j * 0.6 - 2.68], c); } B.fin();
  B.pose(27, 0, 8, -0.6); B.g.boite(0, 0, 0, 1.8, 1.5, 1.8, ton(MARBRE, 0.7), { haut: MARBRE }); B.solide(0, 0, 0, 1.8, 3.6, 1.8); B.g.tour(0, 1.5, 0, [[0.62, 0, ton(MARBRE, 0.8)], [0.46, 1.1, MARBRE], [0.42, 1.6, MARBRE], [0.58, 2.2, MARBRE], [0.2, 2.5, MARBRE], [0, 2.52, MARBRE]], 9, MARBRE); B.g.poutre([0.5, 3.6, 0], [0.62, 2.7, 0.4], 0.24, MARBRE); for (let i = 0; i < 5; i++) B.d.poutre([-0.3 + i * 0.15, 1.6, 0.5], [-0.35 + i * 0.12, 3.2, 0.42], 0.06, ton(MARBRE, 0.72)); B.fin();
  for (const [x, z, a, l, h] of [[-52, -14, 0.3, 14, 3], [-60, 8, 1.6, 12, 2.4], [18, 52, 0.1, 16, 3.2], [-8, 58, 1.4, 10, 2], [66, -18, 0.8, 13, 3.6], [62, -46, 2, 10, 2.2], [-66, -40, 0.7, 9, 2]]) pan(B, x, z, a, l, h, 1.1, r);
  for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = r.entre(14, 72); tambour(B, Math.cos(a) * d, Math.sin(a) * d, r() * 3, r); }
  for (const [x, z, h] of [[-14, 14, 8], [-9, 18, 4.2], [-19, 10, 6], [46, -34, 9], [52, -31, 9], [58, -28, 3.5]]) colonne(B, x, z, h, r, h !== 9);
  B.g.boite(49, 9, -32.5, 8, 0.9, 1.4, ton(MARBRE, 0.9), { faces: 'EOSNHB' });
}
