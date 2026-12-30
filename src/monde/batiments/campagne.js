// Campagne : village de l'Ariana et sa noria, Vieux Puits, marabout, oliveraie et pressoir, rive du lac, pistes.
import * as THREE from 'three';
import { C, Maille, ton } from './outils.js';
import { maison } from './maisons.js';
import { lesMatieres } from './chantier.js';
import { olivier } from './zitouna.js';
import { habillerMurs } from './facades.js';
import * as E from './elements.js';

/** Fabrique un petit maillage mobile à partir d'une fonction de dessin. */
export function mobile(dessiner, matiere = lesMatieres().detail) {
  const m = new Maille(); dessiner(m);
  const o = new THREE.Mesh(m.geometrie(), matiere); o.castShadow = true; o.receiveShadow = true;
  return o;
}
/** Muret de pierres sèches entre deux points. `H` : hauteur du sol. */
export function muret(B, H, x0, z0, x1, z1, h, r, coul = null) { // sans couleur : pierres sèches, montrées par decors/pierres_seches.js ; ici, la seule collision
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.5)), a = Math.atan2(x1 - x0, z1 - z0);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, k = r.entre(0.8, 1.05), hh = h * r.entre(0.85, 1.12);
    B.pose(x, H(x, z) - 0.2, z, a + r.entre(-0.05, 0.05)); if (coul) B.g.boite(0, 0, 0, 0.5, hh + 0.2, L / n + 0.08, ton(coul, 0.6 * k), { haut: ton(coul, k), dessus: ton(coul, 1.08 * k) }); B.solide(0, 0, 0, 0.5, hh + 0.2, L / n + 0.08); B.fin();
  }
}
/** Une bête à sa place. Le vrai troupeau vit dans personnages/campagne/troupeau.js : ici, seuls les tirages restent, pour que rien d'autre ne bouge. */
export function chevre(B, x, y, z, a, r, laine = r.chance(0.5)) { r.parmi(laine ? [0, 1] : [0, 1, 2]); r.chance(0.6); }

/** Village de l'Ariana, centré sur la noria. Repère : centre du village, sol plat. */
export function village(B, r, y0, cx, cz, distPiste) {
  const poses = [], jardins = [[-34, 24, 26, 18], [32, 30, 22, 24], [36, -26, 24, 20], [-6, 48, 22, 14]];
  const canaux = [[-21, 24], [21, 30], [24, -26]], horsCanal = (x, z, R) => canaux.every(([a, b]) => { const t = Math.max(0, Math.min(1, (x * a + z * b) / (a * a + b * b))); return Math.hypot(x - a * t, z - b * t) > R + 0.6; });
  const libre = (x, z, R) => horsCanal(x, z, R) && Math.hypot(x, z) > 15 + R && Math.hypot(x, z) < 76 && distPiste(cx + x, cz + z) > R + 3.4 && poses.every(p => Math.hypot(p.x - x, p.z - z) > p.R + R - 2) && jardins.every(j => Math.abs(x - j[0]) > j[2] / 2 + R - 1 || Math.abs(z - j[1]) > j[3] / 2 + R - 1);
  for (let i = 0; i < 2600 && poses.length < 34; i++) {
    const a = r() * 6.283, d = r.entre(20, 74), x = Math.cos(a) * d, z = Math.sin(a) * d, l = r.entre(7, 11), p = r.entre(6.5, 9.5), R = Math.hypot(l, p) / 2;
    if (!libre(x, z, R)) continue;
    const m = { x, z, l, p, a: Math.atan2(-x, -z) + r.entre(-0.35, 0.35), h: r.chance(0.7) ? r.entre(3.3, 4) : r.entre(6.1, 6.8), i: poses.length, facade: true, large: 3, rue: 'saut', R, isolee: true, mur: r.parmi([C.blanc, C.chaux, C.chaux, 0xf6eedd, 0xf1e2c6]) };
    poses.push(m); maison(B, m, r, 0, false);
  }
  const dans = (x, z) => poses.some(m => { const c = Math.cos(m.a), s = Math.sin(m.a), dx = x - m.x, dz = z - m.z; return Math.abs(dx * c - dz * s) < m.l / 2 && Math.abs(dx * s + dz * c) < m.p / 2; });
  habillerMurs(B, { maisons: poses, rue: () => -0.7, couvert: dans, ox: cx, oy: y0, oz: cz }, 0, true);
  B.ici(cx, cz);
  qubba(B, r, 15, -15.5, -0.77);
  for (const [x, z, h] of [[-13, 15, 11], [-15.5, 12.5, 9], [16.5, 13, 12.5], [8, -21, 10], [-22, -8, 11.5], [21, 6, 9.5]]) if (distPiste(cx + x, cz + z) > 1.5 && poses.every(p => Math.hypot(p.x - x, p.z - z) > p.R + 0.6)) { E.palmier(B, x, -0.2, z, h, r); B.rond(x, 0, z, 0.3, 5); }
  for (const [x, z, l, p] of jardins) {
    const G = () => 0; muret(B, G, x - l / 2, z - p / 2, x + l / 2, z - p / 2, 0.9, r, C.chaux); muret(B, G, x - l / 2, z + p / 2, x + l / 2, z + p / 2, 0.9, r, C.chaux); muret(B, G, x + l / 2, z - p / 2, x + l / 2, z + p / 2, 0.9, r, C.chaux);
    muret(B, G, x - l / 2, z - p / 2, x - l / 2, z - 1.6, 0.9, r, C.chaux); muret(B, G, x - l / 2, z + 1.6, x - l / 2, z + p / 2, 0.9, r, C.chaux);
    for (let j = 0; j < p / 1.7 - 1; j++) { const Z = z - p / 2 + 1.5 + j * 1.7, c = r.parmi([C.feuille, 0x8ba056, C.olive, 0x598347]); B.d.boite(x, 0, Z, l - 2, 0.12, 0.8, 0x775940, { dessus: 0x856548, faces: 'EOSNH' }); for (let i = 0; i < (l - 3) / 1.05; i++) B.planter('legume', x - l / 2 + 1.7 + i * 1.05, 0.1, Z + 0.1 * Math.sin(i * 5 + j), r.entre(0.35, 0.6) * 2.3, i * 2.4 + j, [0.85 + 0.2 * Math.sin(j * 2.1), 1, 0.8]); }
    for (let i = 0; i < 3; i++) E.arbre(B, x - l / 2 + 2 + i * (l - 4) / 2, 0, z + p / 2 - 1.2, r.entre(3, 4.2), r, 'oranger');
  }
  // Rigoles de la noria vers les jardins
  for (const [x, z] of canaux) { const L = Math.hypot(x, z), a = Math.atan2(x, z); B.pose(0, 0, 0, a); B.d.boite(0, 0, L / 2 + 1.6, 0.9, 0.16, L - 3.2, C.pierre, { faces: 'EOH' }); B.d.quad([-0.26, 0.175, L], [0.26, 0.175, L], [0.26, 0.175, 3.2], [-0.26, 0.175, 3.2], C.eau); B.d.boite(0, 0.16, 3.7, 0.7, 0.34, 0.8, C.pierreClaire, { dessus: C.eau }); B.fin(); }
  for (const [x, z, a] of [[9, 12, 0.4], [-13, -9, 2.2], [12, -10, 4]]) { B.pose(x, 0, z, a); E.banc(B, 0, 0, 2.4); E.jarre(B, 1.8, 0, 0, 1.1); E.panier(B, -1.7, 0, 0.1, 0.36, 0.4, C.paille, C.safran); B.fin(); }
  E.charrette(B, -17.2, 8, 1.2, r); for (let i = 0; i < 5; i++) chevre(B, -18 + i * 1.6, 0, -19 + (i % 2) * 1.8, r() * 6, r);
  return noria(B);
}

/** Petite qubba blanche du village et son minaret trapu : le repère vu de loin. Façade vers +z. */
function qubba(B, r, x, z, a) {
  const b = ton(C.chaux, 0.68), g = B.g; B.pose(x, 0, z, a);
  B.bloc(0, 0, 0, 7, 4.6, 7, b, { haut: C.blanc }); g.boite(0, 4.6, 0, 7.4, 0.24, 7.4, C.blanc, { faces: 'EOSNHB' });
  g.cylindre(0, 4.84, 0, 2.7, 0.9, 8, C.chaux, 2.7, C.blanc); g.coupole(0, 5.74, 0, 2.55, 2.8, 14, 6, C.chaux, C.blanc); B.rond(0, 4.6, 0, 2.6, 4); B.d.tour(0, 8.45, 0, [[0.06, 0], [0.22, 0.25], [0.08, 0.5], [0, 1.1]], 6, C.laiton);
  B.bloc(-4.7, 0, -1.6, 2.8, 10.4, 2.8, b, { haut: C.blanc }); E.merlons(B, -6.1, -3.3, 10.4, -0.4, 0.3, C.blanc, { l: 0.5, h: 0.4, vide: 0.4 }); E.merlons(B, -6.1, -3.3, 10.4, -2.8, 0.3, C.blanc, { l: 0.5, h: 0.4, vide: 0.4 }); g.boite(-4.7, 10.4, -1.6, 1.5, 1.9, 1.5, C.chaux, { haut: C.blanc }); g.coupole(-4.7, 12.3, -1.6, 0.8, 0.9, 8, 3, C.chaux, C.blanc);
  B.pose(-4.7, 0, -0.2); E.zellige(B, -1.4, 1.4, 9.2, 0.03, 0.4, { tons: [C.vertPorte, C.turquoise] }); B.d.quad([-0.3, 6.4, 0.02], [0.3, 6.4, 0.02], [0.3, 7.7, 0.02], [-0.3, 7.7, 0.02], C.ombre); B.fin();
  B.pose(0, 0, 3.5); E.porte(B, 0, r, { l: 1.5, h: 1.9, coul: C.vertPorte, cadre: C.pierreClaire }); E.zellige(B, -1.4, 1.4, 3.3, 0.03, 0.4, { tons: [C.vertPorte, C.turquoise] }); E.banc(B, 2.5, 0.3, 1.6); E.lanterne(B, 1.6, 2.3); B.fin().fin();
}

/** Noria mue par un âne : bassin, roue à godets, engrenage. Renvoie { objet, maj }. */
function noria(B) {
  const g = B.g, bois = C.bois;
  g.tour(0, 0, 0, [[3.5, 0, ton(C.pierre, 0.7)], [3.5, 0.8, C.pierreClaire], [2.9, 0.8, C.pierreClaire], [2.9, 0.45, C.eau], [0, 0.45, C.eau]], 14, C.pierre); B.rond(0, 0, 0, 3.4, 0.8);
  for (const s of [-1, 1]) { g.boite(s * 1.15, 0, 0, 0.7, 3.4, 1.5, ton(C.pierre, 0.7), { haut: C.pierreClaire }); B.d.poutre([s * 1.15, 3.3, -0.9], [s * 1.15, 3.3, 0.9], 0.3, bois); }
  g.boite(-0.1, 5.2, 0, 1.2, 0.12, 6.4, C.boisClair, { faces: 'EOSNHB' }); for (const z of [-3, 3]) for (const x of [-0.6, 0.4]) B.d.poutre([x, 0, z], [x, 5.2, z], 0.16, bois);
  // Aire de l'âne, tassée, à l'est
  g.cylindre(9.2, 0, 0, 4.7, 0.05, 18, ton(C.ocre, 0.7)); B.rond(9.2, 0, 0, 0.5, 3); B.d.boite(5.2, 3.7, 0, 9.6, 0.22, 0.3, bois, { faces: 'EOSNHB' }); for (const z of [-0.8, 0.8]) B.d.poutre([9.2, 3.75, 0], [9.2 + z * 7, 0, z * 1.5], 0.16, C.boisSombre);
  const R = 3.1, objet = new THREE.Group();
  const roue = mobile(m => {
    for (const x of [-0.42, 0.42]) for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 8, p = (q, k) => [x, Math.sin(q) * k, Math.cos(q) * k]; m.poutre(p(a, R), p(b, R), 0.16, C.boisClair); if (i % 2) m.poutre([x, 0, 0], p(a, R), 0.12, bois); if (i % 4 === 0) m.poutre(p(a, R * 0.5), p(a + Math.PI / 2, R * 0.5), 0.09, bois); }
    for (let i = 0; i < 16; i++) { const a = (i + 0.5) * Math.PI / 8; m.pose(0, Math.sin(a) * R, Math.cos(a) * R, 0, -a); m.boite(0, -0.05, 0, 0.85, 0.08, 0.5, bois, { faces: 'EOSNHB' }); m.tour(0, -0.3, 0.12, [[0.12, 0, ton(C.terre, 0.7)], [0.26, 0.22, C.terre], [0.16, 0.5, ton(C.terre, 1.2)]], 18, C.terre); m.fin(); }
    m.poutre([-1.6, 0, 0], [2.4, 0, 0], 0.26, C.boisSombre); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; m.poutre([2.2, Math.sin(a) * 0.2, Math.cos(a) * 0.2], [2.2, Math.sin(a) * 0.95, Math.cos(a) * 0.95], 0.1, C.boisClair); }
  });
  roue.position.set(0, 3.45, 0);
  const manege = mobile(m => {
    m.poutre([0, 0, 0], [0, 3.6, 0], 0.32, C.boisSombre); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; m.poutre([0, 3.1, 0], [Math.cos(a) * 1.5, 3.1, Math.sin(a) * 1.5], 0.1, C.boisClair); m.poutre([Math.cos(a) * 1.4, 3.1, Math.sin(a) * 1.4], [Math.cos(a) * 1.4, 3.5, Math.sin(a) * 1.4], 0.12, bois); }
    m.poutre([0, 1.5, 0], [4, 1.15, 0], 0.15, bois);
    m.pose(3.9, 0, 0.35); // l'âne, attelé, marche vers +z
    const c = 0x8c8078; m.boite(0, 0.62, 0, 0.42, 0.46, 1.05, ton(c, 0.8), { haut: c, faces: 'EOSNHB' }); m.boite(0, 0.72, -0.05, 0.5, 0.38, 0.5, C.grenat, { faces: 'EOSNH' });
    m.poutre([0, 0.95, 0.42], [0, 1.28, 0.78], 0.22, c); m.pose(0, 1.2, 0.86, 0, 0.5); m.boite(0, 0, 0.1, 0.2, 0.24, 0.48, c, { faces: 'EOSNHB' }); m.boite(0, 0.02, 0.32, 0.18, 0.18, 0.12, C.sable, { faces: 'EOSNHB' }); for (const s of [-1, 1]) m.poutre([s * 0.07, 0.2, -0.06], [s * 0.12, 0.5, -0.12], 0.07, ton(c, 0.7)); m.fin(); m.poutre([0, 1, -0.5], [0, 0.5, -0.66], 0.05, C.ombre); m.fin();
  });
  manege.position.set(9.2, 0, 0);
  const pattes = [0, 1, 2, 3].map(i => { const p = mobile(m => m.boite(0, -0.64, 0, 0.1, 0.66, 0.1, 0x6f655f)); p.position.set(3.9 + (i % 2 ? 0.13 : -0.13), 0.66, 0.35 + (i < 2 ? 0.38 : -0.38)); manege.add(p); return p; });
  objet.add(roue, manege);
  return { objet, maj(t) { roue.rotation.x = t * 0.42; manege.rotation.y = -t * 0.3; for (let i = 0; i < 4; i++) pattes[i].rotation.x = Math.sin(t * 3.4 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.42; } };
}

/** Le Vieux Puits. Repère : centre du puits. Renvoie le balancier animé. */
export function puits(B, r) {
  const g = B.g;
  B.rond(0, 0, 0, 1.85, 0.85); for (let i = 0; i < 154; i++) r(); // margelle, dallage et auges : decors/pierres_seches.js. Les tirages restent, pour que rien d'autre ne bouge
  // Montants de pierre du balancier
  for (const s of [-1, 1]) { g.tronc(s * 0.62, 0, -2.6, 0.7, 3.5, 0.9, 0.7, ton(C.chaux, 0.62), C.chaux); } B.d.poutre([-0.8, 3.35, -2.6], [0.8, 3.35, -2.6], 0.2, C.boisSombre); B.solide(0, 0, -2.6, 2, 3.4, 0.9);
  // Abreuvoirs en éventail et rigole
  for (const [x, z, a] of [[5.6, 2.6, 0.4], [6.4, -3.4, -0.35], [-6, 3, -0.5]]) { B.pose(x, 0, z, a); B.solide(0, 0, 0, 1.1, 0.62, 5); B.fin(); }
  // Trois palmiers très hauts : le repère du lieu
  for (const [x, z, h] of [[-5.5, -6, 13], [-7.6, -3.4, 10.5], [-9.4, -0.6, 11.5]]) { E.palmier(B, x, -0.2, z, h, r); B.rond(x, 0, z, 0.3, 5); }
  // Abri de palmes de la gardienne
  B.pose(9, 0, -9, -0.75); for (const x of [-1.8, 1.8]) for (const z of [-1.4, 1.4]) B.d.boite(x, 0, z, 0.14, 2.4, 0.14, C.bois); for (let i = 0; i < 10; i++) B.d.boite(-2.1 + i * 0.46, 2.4 + (i % 2) * 0.05, 0, 0.42, 0.09, 3.7, ton(C.paille, 0.75 + (i % 3) * 0.14), { faces: 'EOSNHB' }); E.tapis(B, 0, 0.03, 0, 2.6, 2, C.grenat, C.safran); for (let i = 0; i < 4; i++) E.jarre(B, -1.4 + i * 0.75, 0, -1.2, r.entre(0.8, 1.2)); B.solide(0, 0, -1.3, 3.4, 1, 0.6); B.fin();
  for (let i = 0; i < 5; i++) E.jarre(B, 2.6 + (i % 3) * 0.55, 0.05, 3.6 + (i > 2 ? 0.6 : 0), r.entre(0.6, 0.9), r.parmi([C.terre, C.brique]));
  for (let i = 0; i < 6; i++) chevre(B, 9 + r.entre(-2, 3), 0, 3 + i * 1.2, r() * 6, r);
  const objet = new THREE.Group(), bras = mobile(m => { m.poutre([0, 0, -2.6], [0, 0, 3.4], 0.2, C.bois, C.boisClair); m.pose(0, -0.25, -2.6); m.tour(0, -0.35, 0, [[0, -0.1, C.pierreSombre], [0.42, 0.1, C.pierre], [0.36, 0.6, C.pierreClaire], [0, 0.75, C.pierreClaire]], 7, C.pierre); m.fin(); for (let i = 0; i < 3; i++) m.boite(0, -0.16, -2.5 + i * 0.2, 0.3, 0.3, 0.06, C.paille, { faces: 'EOSNHB' }); });
  bras.position.set(0, 3.45, -2.6); const corde = mobile(m => m.boite(0, -1, 0, 0.045, 1, 0.045, C.paille, { faces: 'EOSN' })), seau = mobile(m => { m.tour(0, -0.5, 0, [[0.2, 0, ton(C.bois, 0.6)], [0.28, 0.42, C.boisClair], [0.22, 0.38, C.eau], [0, 0.38, C.eau]], 20, C.bois); for (const s of [-1, 1]) m.poutre([s * 0.25, -0.1, 0], [0, 0.18, 0], 0.03, C.fer); });
  objet.add(bras, corde, seau);
  return { objet, maj(t) { const c = (t * 0.16) % 1, k = c < 0.3 ? c / 0.3 : c < 0.45 ? 1 : c < 0.8 ? 1 - (c - 0.45) / 0.35 : 0, u = k * k * (3 - 2 * k), a = -0.42 + u * 0.72; bras.rotation.x = a; const y = 3.45 - Math.sin(a) * 3.4, z = -2.6 + Math.cos(a) * 3.4, l = 1.9 + u * 1.5; corde.position.set(0, y, z); corde.scale.y = l; seau.position.set(0, y - l, z + Math.sin(t) * 0.02); } };
}

/** Le marabout : cube chaulé, grande coupole, enclos bas, bannières. Façade vers +z ; `G` : hauteur locale du sol. */
export function marabout(B, r, G = () => 0) {
  const g = B.g, b = ton(C.chaux, 0.7);
  g.boite(0, -0.6, 0, 15, 1, 15, b, { haut: C.chaux }); B.solide(0, -0.6, 0, 15, 1, 15);
  for (let i = 0; i < 3; i++) B.bloc(0, -0.6, 8.6 - i * 0.45, 4 - i * 0.3, 0.7 + i * 0.13, 0.5, b, { haut: C.blanc });
  B.pose(0, 0.4, -1); g.boite(0, 0, 0, 9, 5.4, 9, b, { haut: C.blanc }); B.solide(0, 0, 0, 9, 5.4, 9); g.boite(0, 5.4, 0, 9.5, 0.3, 9.5, C.blanc, { faces: 'EOSNHB' });
  g.cylindre(0, 5.7, 0, 3.9, 1.5, 8, C.chaux, 3.8, C.blanc); g.coupole(0, 7.2, 0, 3.6, 4, 18, 7, C.chaux, C.blanc); B.rond(0, 5.4, 0, 3.8, 5); B.d.tour(0, 11.1, 0, [[0.08, 0], [0.32, 0.35], [0.1, 0.7], [0.22, 1], [0, 1.7]], 7, C.laiton);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { g.tronc(s * 4.4, 5.7, t * 4.4, 0.8, 1.2, 0.8, 0.2, C.chaux, C.blanc); }
  for (let i = 0; i < 4; i++) { B.pose(0, 0, 0, i * Math.PI / 2); B.pose(0, 0, 4.5); if (i) { g.murArc({ l: 3, h: 3.6, e: 0.2, ouv: 1.9, hn: 1.7, coul: C.chaux, haut: C.blanc, cotes: true }); B.d.quad([-0.95, 0, 0.02], [0.95, 0, 0.02], [0.95, 2.7, 0.02], [-0.95, 2.7, 0.02], ton(C.chaux, 0.75)); } else { g.murArc({ l: 3.4, h: 4, e: 0.5, ouv: 2.1, hn: 2, coul: C.chaux, haut: C.blanc, cotes: true }); E.porte(B, 0, r, { l: 1.6, h: 1.9, coul: C.vertPorte, cadre: C.turquoise }); E.zellige(B, -1.7, 1.7, 3.6, 0.26, 0.4, { tons: [C.vertPorte, C.turquoise] }); E.lanterne(B, 2.3, 2.3); } B.fin().fin(); }
  B.fin();
  // Enclos, figuier, stèles nues, bannières
  for (const [a, c, d, e] of [[-13, -13, 13, -13], [-13, -13, -13, 13], [13, -13, 13, 13], [-13, 13, -2.6, 13], [2.6, 13, 13, 13]]) muret(B, G, a, c, d, e, 0.8, r, C.chaux);
  for (let i = 0; i < 7; i++) { B.pose(-10.6 + (i % 2) * 1.6, 0, -9 + i * 2, r.entre(-0.1, 0.1)); g.boite(0, 0, 0, 0.7, 0.22, 1.7, b, { haut: C.chaux }); g.tronc(0, 0, -0.75, 0.5, 0.75, 0.16, 0.7, b, C.blanc); B.fin(); }
  olivier(B, 10, 0, 8.6, 1.9, r); B.rond(10, 0, 8.6, 0.5, 4); E.jarre(B, 4.6, 0.4, 5.6, 1.1); E.jarre(B, 5.3, 0.4, 5.5, 0.8, C.turquoise); E.banc(B, -5.6, 5.9, 2.2);
  for (const [x, c] of [[-4.2, 0x5f6a5a], [4.2, 0xa3906e]]) { B.d.poutre([x, 0, 10], [x, 6.4, 10], 0.1, C.bois); B.t.tissu([x, 6.3, 10], [x + 2, 6.2, 10], [x + 1.8, 5.2, 10], [x, 5, 10], 4, 1, c, 0, u => u * 1.8); }
}

/** Pressoir à huile : halle ouverte, meule, pressoir à arbre, jarres, vieil olivier. Façade vers +z. */
export function pressoir(B, r) {
  const g = B.g, m = 0xe6c79a;
  for (const [x, z, l, p] of [[0, -4.6, 14, 0.7], [-6.7, -0.4, 0.6, 8.6], [6.7, -0.4, 0.6, 8.6]]) B.bloc(x, 0, z, l, 4.4, p, ton(m, 0.6), { haut: m });
  for (let i = 0; i < 3; i++) { B.pose(-4.5 + i * 4.5, 0, 3.6); g.murArc({ l: 4.55, h: 4.4, e: 0.6, ouv: 3.4, hn: 2, coul: ton(m, 0.68), haut: m, cotes: true }); B.fin(); }
  for (const x of [-6.75, -2.25, 2.25, 6.75]) B.solide(x, 0, 3.6, 1.1, 4.4, 0.6);
  g.quad([-7.4, 4.3, 4.4], [7.4, 4.3, 4.4], [7.4, 6.4, -0.4], [-7.4, 6.4, -0.4], ton(C.terre, 0.85), ton(C.terre, 0.85), ton(C.terre, 1.15), ton(C.terre, 1.15)); g.quad([7.4, 4.3, -5.3], [-7.4, 4.3, -5.3], [-7.4, 6.4, -0.4], [7.4, 6.4, -0.4], ton(C.terre, 0.85), ton(C.terre, 0.85), ton(C.terre, 1.15), ton(C.terre, 1.15)); g.quad([7.4, 4.25, 4.4], [-7.4, 4.25, 4.4], [-7.4, 6.35, -0.4], [7.4, 6.35, -0.4], C.boisSombre); g.quad([-7.4, 4.25, -5.3], [7.4, 4.25, -5.3], [7.4, 6.35, -0.4], [-7.4, 6.35, -0.4], C.boisSombre);
  for (const s of [-1, 1]) g.tri([s * 6.9, 4.4, s * 4], [s * 6.9, 4.4, -s * 4.9], [s * 6.9, 6.3, -0.4], m); for (let i = 0; i < 24; i++) { const x = -7.2 + i * 0.626; B.d.poutre([x, 4.42, 4.45], [x, 6.46, -0.35], 0.16, ton(C.terre, i % 2 ? 1.1 : 0.8)); } B.solide(0, 4.4, -0.4, 14.6, 1.3, 6);
  // Meule sur son aire
  g.cylindre(-3, 0, -0.4, 1.9, 0.75, 12, ton(C.pierre, 0.7), 1.9, C.pierreClaire); g.cylindre(-3, 0.75, -0.4, 1.6, 0.06, 12, 0x4b562e); B.rond(-3, 0, -0.4, 1.9, 0.8); B.d.poutre([-3, 0.7, -0.4], [-3, 3, -0.4], 0.24, C.bois); B.pose(-2.1, 1.5, -0.4, 0, 0, Math.PI / 2); g.cylindre(0, -0.25, 0, 0.78, 0.5, 14, C.pierre, 0.78, C.pierreClaire); g.tour(0, -0.25, 0, [[0, 0], [0.78, 0]], 14, C.pierre); B.fin(); B.d.poutre([-3.2, 1.5, -0.4], [0.2, 1.5, -0.4], 0.14, C.boisSombre);
  // Pressoir à arbre : longue poutre, scourtins, contrepoids
  B.d.poutre([1.2, 1.5, -3.6], [5.9, 2.5, 2.2], 0.42, C.bois, C.boisClair); for (let i = 0; i < 6; i++) g.cylindre(2.9, 0.5 + i * 0.17, -1.5, 0.62, 0.15, 10, i % 2 ? C.paille : ton(C.paille, 0.7)); g.cylindre(2.9, 0, -1.5, 0.95, 0.5, 10, C.pierre, 0.95, C.pierreClaire); B.rond(2.9, 0, -1.5, 0.95, 1.6); g.tronc(5.7, 0, 2, 0.9, 0.9, 0.9, 0.8, C.pierreSombre, C.pierre); B.d.poutre([5.7, 0.9, 2], [5.7, 2.4, 2], 0.07, C.paille);
  for (let i = 0; i < 7; i++) E.jarre(B, -6 + i * 0.95, 0, -3.9, r.entre(1.2, 1.7), r.parmi([C.terre, C.brique])); B.solide(-3.2, 0, -3.9, 6.8, 1.4, 0.8);
  for (let i = 0; i < 6; i++) E.panier(B, -8.4 + (i % 2) * 0.9, 0, 5 + Math.floor(i / 2) * 0.9, 0.42, 0.45, C.boisClair, i % 2 ? 0x3f3a3c : C.olive); E.charrette(B, 9.6, 5.4, 0.5, r);
  olivier(B, -13, 0, 8, 2.5, r); B.rond(-13, 0, 8, 0.8, 5); B.pose(-13, 0, 8); g.tour(0, 0, 0, [[2.6, 0, ton(C.pierre, 0.7)], [2.6, 0.45, C.pierreClaire], [1.9, 0.45, C.pierreClaire], [1.9, 0.3, C.bois], [0, 0.35, C.bois]], 12, C.pierre); B.fin(); for (const s of [-0.3, 0.3]) B.d.poutre([-10.6 + s, 0, 8.4], [-12 + s, 4.3, 8.2], 0.08, C.boisClair); for (let i = 0; i < 8; i++) B.d.poutre([-10.9 - i * 0.16, 0.4 + i * 0.5, 8.4], [-10.3 - i * 0.16, 0.4 + i * 0.5, 8.4], 0.05, C.boisClair);
}

/** Barque de pêche : coque galbée, mât, voile ferlée. Longueur 5,4 m selon z. */
export function dessinBarque(m, c = C.bleu) {
  const n = 8, f = t => { const s = Math.sin(Math.PI * Math.min(1, Math.max(0, t))); return { z: -2.7 + t * 5.4, l: 0.12 + Math.pow(s, 0.6) * 0.82, y: 0.62 + Math.pow(Math.abs(t - 0.5) * 2, 2.4) * 0.55, q: -0.28 + Math.pow(Math.abs(t - 0.5) * 2, 3) * 0.6 }; };
  for (let i = 0; i < n; i++) { const a = f(i / n), b = f((i + 1) / n); for (const s of [-1, 1]) {
    const q = (p1, p2, p3, p4, k, k2 = k) => (s > 0 ? m.quad(p1, p2, p3, p4, k, k, k2, k2) : m.quad(p2, p1, p4, p3, k, k, k2, k2));
    q([s * b.l * 0.5, b.q, b.z].map(v => v), [s * a.l * 0.5, a.q, a.z], [s * a.l * 0.95, a.y - 0.2, a.z], [s * b.l * 0.95, b.y - 0.2, b.z], ton(C.bois, 0.7), C.boisClair); q([s * b.l * 0.95, b.y - 0.2, b.z], [s * a.l * 0.95, a.y - 0.2, a.z], [s * a.l, a.y, a.z], [s * b.l, b.y, b.z], c);
    q([s * a.l * 0.86, a.y, a.z], [s * b.l * 0.86, b.y, b.z], [s * b.l * 0.45, b.q + 0.1, b.z].slice(), [s * a.l * 0.45, a.q + 0.1, a.z], C.boisClair, C.boisSombre); q([s * a.l * 0.86, a.y, a.z], [s * a.l, a.y, a.z], [s * b.l, b.y, b.z], [s * b.l * 0.86, b.y, b.z], C.blanc);
  } m.quad([-b.l * 0.45, b.q + 0.1, b.z], [b.l * 0.45, b.q + 0.1, b.z], [a.l * 0.45, a.q + 0.1, a.z], [-a.l * 0.45, a.q + 0.1, a.z], C.boisSombre); m.quad([-a.l * 0.5, a.q, a.z], [a.l * 0.5, a.q, a.z], [b.l * 0.5, b.q, b.z], [-b.l * 0.5, b.q, b.z], C.boisSombre); }
  for (const z of [-1.3, 0.1, 1.4]) m.boite(0, 0.42, z, 1.6, 0.07, 0.32, C.boisClair, { faces: 'EOSNHB' });
  m.poutre([0, 0, 0.6], [0, 4.4, 0.4], 0.12, C.bois); m.poutre([-0.1, 2.2, -1.7], [0.1, 5.4, 2.1], 0.08, C.boisClair); for (let i = 0; i < 6; i++) { const t = i / 6, p = k => [-0.1 + 0.2 * k, 2.2 + 3.2 * k - 0.12, -1.7 + 3.8 * k]; m.poutre(p(t), p(t + 1 / 6), 0.24, i % 2 ? C.blanc : C.sable); }
  for (const s of [-1, 1]) m.poutre([s * 0.5, 0.62, -1.6], [s * 0.35, 0.55, 1.8], 0.07, C.boisClair);
}

const FLOTTEUR = 0x9a7a52;
/** Filet qui sèche : vraies mailles en losange, pendues à la ralingue, plus lâches vers le bas, avec des plis et deux accrocs. */
function filet(B, z, g) {
  const nu = 24, nv = 12, l = 2.8, c = [0x6a5c42, 0x5c5240, 0x75664a];
  const p = (i, j) => { const u = Math.min(1, Math.max(0, i / nu)), v = j / nv, haut = 2.21 - 1.2 * u * (1 - u), pli = 0.09 * Math.sin(u * 19 + g * 2 + v * 1.5) * v; return [-5 + 0.55 * v * v + pli, haut - v * (1.55 - 0.5 * u * (1 - u) + 0.12 * Math.sin(u * 7 + g)), z + l * (u + 0.05 * v * Math.sin(u * 9 + g))]; };
  for (let j = 0; j < nv; j++) for (let i = j % 2; i <= nu; i += 2) for (const s of [-1, 1]) { // chaque nœud descend vers ses deux voisins
    const q = i + s; if (q < 0 || q > nu || (Math.hypot(i - 16 + g * 4, (j - 7) * 1.5) < 2.4 && (i + j + s) % 3)) continue; B.d.poutre(p(i, j), p(q, j + 1), 0.013, c[(i + j + g) % 3], { faces: 'EOSN' });
  }
}

/** Rive du lac : ponton, filets, hutte de roseaux. Repère : pied du ponton, large vers +x. */
export function rive(B, r) {
  for (let i = 0; i < 22; i++) B.d.boite(0.4 + i * 0.75, 0.5, 0, 0.66, 0.09, 2.2, ton(C.boisClair, r.entre(0.7, 1.05)), { faces: 'EOSNHB' });
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) B.d.poutre([1 + i * 3, -2.4, s * 0.95], [1 + i * 3, 1.1, s * 0.95], 0.2, C.boisSombre); B.solide(8.3, -2, 0, 16.8, 2.59, 2.2);
  B.pose(-9, 0.2, -8, 0.7); B.g.tour(0, 0, 0, [[2.6, 0, ton(C.paille, 0.6)], [2.5, 1.7, C.paille], [3, 1.6, ton(C.paille, 0.7)], [0.2, 4.1, ton(C.paille, 1.1)], [0, 4.4, C.bois]], 9, C.paille); B.rond(0, 0, 0, 2.6, 3); B.d.quad([-0.5, 0, 2.52], [0.5, 0, 2.52], [0.5, 1.6, 2.5], [-0.5, 1.6, 2.5], C.ombre); B.fin();
  for (let i = 0; i < 3; i++) { const z = 5 + i * 3.4; for (const q of [0, 3]) B.d.poutre([-5, -0.3, z + q], [-5, 2.4, z + q], 0.1, C.bois); filet(B, z + 0.1, i); for (let k = 0; k < 8; k++) B.d.tour(-5, 2.16 - 1.2 * (k / 7) * (1 - k / 7), z + 0.1 + k * 0.4, [[0, 0, FLOTTEUR], [0.055, 0.015, FLOTTEUR], [0.078, 0.055, FLOTTEUR], [0.074, 0.095, FLOTTEUR], [0.045, 0.13, FLOTTEUR], [0, 0.138, FLOTTEUR]], 10, FLOTTEUR); // flotteurs de liège
    for (let k = 0; k < 7; k++) { const y = (t) => 2.23 - 1.2 * t * (1 - t); B.d.poutre([-5, y(k / 7), z + 0.1 + k * 0.4], [-5, y((k + 1) / 7), z + 0.5 + k * 0.4], 0.03, C.boisClair); } }
  for (const [x, z, a, k] of [[-3.5, -6, 1.9, C.grenat], [-2, 18.5, 1.2, C.vertPorte]]) { B.pose(x, 0.75, z, a, 0, 0.16); dessinBarque(B.d, k); B.fin(); B.rond(x, 0.2, z, 1, 1.2); }
  for (let i = 0; i < 6; i++) { B.pose(-9, 0.2, -8, i * 1.05 + 0.7); B.d.poutre([1.3, 1.75, 2.3], [-1.3, 1.75, 2.3], 0.1, C.bois); B.fin(); }
  for (let i = 0; i < 4; i++) E.panier(B, -3 - i * 0.8, 0.35, -2.6, 0.36, 0.4, C.paille, i % 2 ? 0xb8c4cc : 0x9aa8b4);
}

/** Bornes blanches et ponceaux le long des pistes. */
export function pistes(B, H, liste, r) {
  let ponts = 0;
  for (const p of liste) {
    const n = p.points.length;
    for (let i = 22; i < n - 6; i += 24) {
      const a = p.points[i], b = p.points[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), s = i % 48 ? 1 : -1, x = a.x + (b.z - a.z) / L * (p.largeur + 1.3) * s, z = a.z - (b.x - a.x) / L * (p.largeur + 1.3) * s; if (liste.some(q => q !== p && Math.hypot(q.points[0].x - x, q.points[0].z - z) < 6)) continue;
      B.ici(x, z).pose(x, H(x, z) - 0.2, z, Math.atan2(b.x - a.x, b.z - a.z)); B.g.boite(0, 0, 0, 0.9, 0.45, 0.9, ton(C.pierre, 0.7), { haut: C.pierreClaire }); B.g.tour(0, 0.45, 0, [[0.32, 0, ton(C.chaux, 0.75)], [0.28, 1.15, C.blanc], [0.12, 1.4, C.blanc], [0, 1.42, C.blanc]], 8, C.chaux); B.d.tour(0, 1.2, 0, [[0.3, 0, C.terre], [0.3, 0.18, C.terre]], 8, C.terre); B.rond(0, 0, 0, 0.42, 1.8); B.fin();
    }
    if (p.id === 'montagne') continue;
    // Ponceau dans les creux : deux parapets et leur arche, sur les côtés de la piste
    const h = p.points.map(q => H(q.x, q.z));
    for (let i = 14; i < n - 10; i++) {
      if (h[i] > h[i - 9] - 1.6 || h[i] > h[i + 9] - 1.6 || h[i] > h[i - 1] || h[i] > h[i + 1] || h[i] < 2 || Math.hypot(p.points[i].x, p.points[i].z) < 240) continue;
      const a = p.points[i - 1], b = p.points[i + 1]; B.ici(a.x, a.z).pose(p.points[i].x, h[i], p.points[i].z, Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2);
      for (const s of [-1, 1]) { B.pose(0, -1.6, s * (p.largeur + 0.7)); B.g.murArc({ l: 9, h: 2.5, e: 0.6, ouv: 2.6, hn: 0.5, n: 7, coul: ton(C.pierre, 0.65), haut: C.pierreClaire, cotes: true, brise: 1 }); B.solide(0, 0, 0, 9, 2.5, 0.6); for (const q of [-1, 1]) { B.g.tronc(q * 4.9, 0, 0, 1, 3, 1, 0.8, ton(C.pierre, 0.65), C.pierreClaire); B.solide(q * 4.9, 0, 0, 1, 3, 1); } B.fin(); }
      B.fin(); ponts++; i += 40;
    }
  }
  return ponts;
}
