// Salle de prière de la Zitouna : murs, forêt de colonnes antiques remployées, arcs outrepassés, plafonds de bois peint, deux coupoles, baies.
// Repère : mètres du monde, y = 0 au sol de la ville. Le dehors va au chantier de la ville (B) ; le dedans à l'atelier (A), avec ses matières.
import { C, melange, rvb, ton } from './outils.js';
import { COLONNES, EMPRISE, LIGNES, MIHRAB, NEFS, PAS_TRAVEE, SALLE, TRAVEE_QIBLA } from './mosquee_plan.js';
import { mq } from './mosquee_atelier.js';
import { TOURNE_MUR, TOURNE_SOL } from './mosquee_matieres.js';
import { choisirColonne } from './mosquee_colonnes.js';
import { dallage, solPlat } from './mosquee_nattes.js';

export const PIERRE = 0xd9b98a, PIED = 0x9c7c55, CLAIR = 0xefd9b0;
const H = 7.6, IMPOSTE = 3.05, EP = 0.46, OUTRE = 0.38, HAUT_AXE = 8.15, SOL_DALLES = 0.026;
const CHAUX = mq('chaux'), CHAUX_BAS = mq('chaux', 0.94), PROFOND = mq('chaux', 0.86);

/** Arc outrepassé dans un pan de mur : pieds à y = 0, x de -l/2 à l/2, épaisseur e. La courbe se resserre sous son centre. */
export function arcFer(m, { l, h, e = EP, R, coul = CHAUX, haut = coul, dedans = ton(coul, 0.72), n = 20 }) {
  const f = e / 2, yc = R * Math.sin(OUTRE), c0 = rvb(coul), c1 = rvb(haut), cd = rvb(dedans), k = (y) => melange(c0, c1, Math.min(1, Math.max(0, y / h)));
  const dessin = (q, N) => {
    N += N % 2;
    const P = []; for (let i = 0; i <= N; i++) { const a = Math.PI + OUTRE - (i / N) * (Math.PI + 2 * OUTRE); P.push([Math.cos(a) * R, i === 0 || i === N ? 0 : yc + Math.sin(a) * R, -Math.cos(a), -Math.sin(a)]); }
    for (let i = 0; i < N; i++) { const a = P[i], b = P[i + 1], u = [a[2], a[3], 0], v = [b[2], b[3], 0]; q.pan([a[0], a[1], -f], [b[0], b[1], -f], [b[0], b[1], f], [a[0], a[1], f], u, v, v, u, cd); }
    // Deux reins tracés par hauteur, jusqu'à la clef. Le même profil sert
    // aux tranches et aux deux joues, y compris au retour de la courbe.
    const dessus=[0,1,0],dessous=[0,-1,0], milieu=N/2;
    for(const s of [-1,1]){
      const x=s*l/2, pied=P[s<0?0:N][0], bord=[s,0,0];
      q.pan([pied,0,-f],[pied,0,f],[x,0,f],[x,0,-f],dessous,dessous,dessous,dessous,cd);
      q.pan([x,h,-f],[x,h,f],[0,h,f],[0,h,-f],dessus,dessus,dessus,dessus,c1);
      q.pan([x,0,-f],[x,0,f],[x,h,f],[x,h,-f],bord,bord,bord,bord,c0,c0,c1,c1);
      for(let i=0;i<=milieu;i++){
        const a=P[s<0?i:N-i], b=i===milieu?[0,h]:P[s<0?i+1:N-i-1];
        const y=a[1], Y=b[1];
        for(const z of [-f,f]){
          const w=[0,0,Math.sign(z)];
          q.pan([x,y,z],[a[0],y,z],[b[0],Y,z],[x,Y,z],w,w,w,w,k(y),k(y),k(Y),k(Y));
        }
      }
    }
  };
  m.seul((q) => dessin(q, n)); m.lointain((q) => dessin(q, 10));
}

/** Colonnes et leurs impostes : dés de pierre ou de bois qui rattrapent la hauteur, jamais la même taille. */
function colonnes(B, A) {
  const faites = [];
  for (const c of COLONNES) {
    const voisines = faites.filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < (c.double ? 3.6 : 3.7) && !(c.double && Math.abs(v.z - c.z) < 0.6 && v.x === c.x)), jumelle = c.double && faites.find((v) => v.x === c.x && Math.abs(v.z - c.z) < 0.6), k = choisirColonne(c, SOL_DALLES, IMPOSTE - 0.2, voisines); if (jumelle && c.t < 0.6) k.pierre = jumelle.pierre; faites.push(k); A.en(c.x);
    const p = mq(c.u < 0.55 ? 'marbre' : 'travertin', 0.8 + 0.2 * c.t), l = c.double ? 0.52 : 0.62; B.rond(c.x, 0, c.z, c.r + 0.08, IMPOSTE);
    A.colonnes.push({ ...k, y0: k.y0 + B.repere.e[13], y1: k.y1 + B.repere.e[13] }); A.g.boite(c.x, IMPOSTE - 0.2, c.z, l, 0.08, l, ton(p, 0.85), { faces: 'EOSNB', arr: 0.02 }); A.g.boite(c.x, IMPOSTE - 0.125, c.z, l + 0.07, 0.125, l + 0.07, p, { faces: 'EOSNHB', arr: 0.024 });
  }
}

/** Une rangée d'arcs posée sur les impostes, dans le repère courant (x le long de l'arcade). `long` : l'arcade court selon z du monde. */
function arcade(A, l, R, haut, long, g) {
  const k = 0.94 + 0.09 * g; arcFer(A.g, { l: l + 0.012, h: haut - IMPOSTE + 0.02, R, coul: mq('chaux', k), haut: mq('chaux', k * 0.97), dedans: mq('chaux', k * 0.92), n: 24 });
  // Tirant de bois : il tient les colonnes ensemble et porte les lampes [H]. Sculpté d'un filet, un peu fléchi, jamais du même arbre
  const b = mq('bois', 1.35 + 0.5 * g, [1, 0.93, 0.86], long ? TOURNE_SOL : 0), y = -0.02 - 0.012 * g; A.g.boite(0, y, 0, l - 0.5, 0.15, 0.13, b, { faces: 'SNHB', arr: 0.016 }); for (const s of [-1, 1]) { A.g.boite(s * (l / 2 - 0.36), y - 0.07, 0, 0.3, 0.075, 0.12, b, { faces: 'EOSNB', arr: 0.02 }); A.d.boite(0, y + 0.045, s * 0.066, l - 1.1, 0.05, 0.012, ton(b, 1.35), { faces: 'SNHB', arr: 0 }); }
}

export function salle(B, A) {
  const { x0, x1, z0, z1 } = SALLE, h = (i, j) => { const v = Math.sin(i * 12.9 + j * 78.2) * 43758.5; return v - Math.floor(v); };
  murs(B, A); toiture(B, A); colonnes(B, A);
  // Dallage de marbres remployés, visible entre les nattes et le long des murs
  for (const n of NEFS) { A.en(n.cx); dallage(A, n.x0, n.x1, z0 - 0.8, z1, [1, 0.95, 0.86], 0.72); } solPlat(B, x0, x1, z0, z1);
  // Arcs dans le sens des nefs, de la cour à la travée du mihrab
  for (let i = 1; i < 15; i++) {
    const x = NEFS[i].x0, axe = i === 7 || i === 8, haut = axe ? HAUT_AXE : SALLE.plafond; A.en(x);
    for (let j = 0; j < 5; j++) { const z = z0 + (j + 0.5) * PAS_TRAVEE; B.pose(x, IMPOSTE, z, Math.PI / 2); arcade(A, PAS_TRAVEE, axe ? 1.34 : 1.42, haut, true, h(i, j)); B.fin(); }
    if (axe) { B.pose(x, IMPOSTE, z1 - TRAVEE_QIBLA / 2, Math.PI / 2); arcade(A, TRAVEE_QIBLA, 2.02, haut, true, h(i, 9)); B.fin(); }
    A.g.boite(x, 0, z0 + 0.1, 0.62, IMPOSTE, 0.3, CHAUX_BAS, { haut: CHAUX, faces: 'EOS', arr: 0.03 }); if (axe) A.g.boite(x, 0, z1 - 0.12, 0.62, IMPOSTE, 0.3, CHAUX_BAS, { haut: CHAUX, faces: 'EON', arr: 0.03 });
    B.chez(x, 8, () => B.solide(x, 5, (z0 + LIGNES[4]) / 2, 0.4, haut - 5, LIGNES[4] - z0));
  }
  // Arcs en travers, devant la travée large : ils dessinent le T de la nef centrale et du mur de prière [H]
  for (const n of NEFS) { A.en(n.cx); B.pose(n.cx, IMPOSTE, LIGNES[4]); arcade(A, n.l, n.axiale ? 1.86 : 1.42, n.axiale ? HAUT_AXE : SALLE.plafond, false, h(n.cx, 3)); B.fin(); }
  // Façade sur la galerie : une porte haute par nef, ses deux vantaux cloutés rabattus dedans
  for (const n of NEFS) {
    A.en(n.cx); const ouv = n.axiale ? 3 : 2.1, hn = n.axiale ? 3 : 2.7, l = (n.l - ouv) / 2 - 0.05, p = h(n.cx, 5);
    B.pose(n.cx, 0, z0 - 0.4); A.g.murArc({ l: n.l, h: H, e: 0.8, ouv, hn, n: 14, coul: CHAUX_BAS, haut: CHAUX, dedans: PROFOND, brise: 1 });
    A.g.boite(0, 0.02, 0, ouv, 0.035, 0.8, mq('marbre', 0.85), { faces: 'SNH', arr: 0.012 });
    for (const s of [-1, 1]) {
      const X = s * (ouv / 2 + l / 2 + 0.02), bois = mq('bois', 0.8 + p * 0.25, null, TOURNE_MUR); A.g.boite(X, 0.05, 0.47, l, hn + 0.25, 0.07, bois, { faces: 'EOSH', arr: 0.012 });
      for (let k = 0; k < 4; k++) { const y = 0.2 + k * (hn - 0.05) / 4; A.g.boite(X, y, 0.515, l - 0.12, (hn - 0.4) / 4, 0.03, mq('panneau', 1.05 + p * 0.3), { faces: 'EOSHB', arr: 0 }); for (const q of [-1, 0, 1]) { A.d.tour(X + q * (l / 2 - 0.05), y - 0.045, 0.505, [[0.02, -0.02], [0.02, 0.02], [0, 0.021]], 6, mq('laiton', 0.35)); } }
      if (l > 0.5) { A.d.seul((m) => { const c = [X - s * (l / 2 - 0.1), 1.25, 0.56]; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283, b = (k + 1) / 14 * 6.283; m.poutre([c[0] + Math.sin(a) * 0.07, c[1] + Math.cos(a) * 0.07 - 0.07, c[2]], [c[0] + Math.sin(b) * 0.07, c[1] + Math.cos(b) * 0.07 - 0.07, c[2]], 0.016, mq('laiton', 0.4)); } }); }
      const w = (n.l - ouv) / 2; B.solide(s * (ouv / 2 + w / 2), 0, 0, w, H, 0.8);
    }
    B.solide(0, hn + ouv / 2, 0, ouv, H - hn - ouv / 2, 0.8); B.fin();
  }
}

/** Murs pleins de la salle, percés au sud d'une baie par nef : au milieu du jour, le soleil passe par-dessus le mihrab et tombe sur les rangs. */
function murs(B, A) {
  const E = EMPRISE, { x1, z1 } = SALLE, W = 0.4, yb = 4.35, yh = 6.1, yi = 3.05;
  const pan = (cx, y, cz, lx, ly, lz, dehors, dedans, solide = true) => { A.en(cx).g.boite(cx, y, cz, /[EO]/.test(dehors) ? lx-.006 : lx+.003, ly, /[NS]/.test(dehors) ? lz-.006 : lz, CHAUX, { faces: dedans, arr: 0, plein: true }); B.chez(cx, cz, () => { const a = (v) => v / H; if (dehors) B.g.boite(cx, y, cz, lx, ly, lz, melange(PIED, CLAIR, a(y)), { haut: melange(PIED, CLAIR, a(y + ly)), faces: dehors, arr: 0, parement: true }); if (solide) B.solide(cx, y, cz, lx, ly, lz); }); };
  pan(E.x0 + 0.4, 0, 10, 0.8, H, 24, 'ONH', 'E'); pan(E.x1 - 0.4, 0, 10, 0.8, H, 24, 'EH', 'O');
  const cz = (z1 + E.z1) / 2;
  for (const n of NEFS) {
    if (n.axiale) { for (const s of [-1, 1]) pan(n.cx + s * (n.l / 2 + 0.8) / 2, 0, cz, n.l / 2 - 0.8, yb, 0.8, 'S', 'NEO'); pan(n.cx, 3.5, cz, 1.6, 0.55, 0.8, 'SB', 'NB'); pan(n.cx, 4.05, E.z1 - 0.13, 2 * W, yb - 4.05, 0.26, 'S', ''); for (const s of [-1, 1]) pan(n.cx + s * 0.6, 4.05, cz, 0.4, yb - 4.05, 0.8, 'S', 'N' + (s > 0 ? 'O' : 'E')); pan(n.cx, 0, E.z1 - 0.06, 1.6, 3.5, 0.12, 'S', 'N'); } else { pan(n.cx, 0, cz, n.l, yi, 0.8, 'S', 'N'); pan(n.cx, yi, E.z1 - 0.13, 2 * W, yb - yi, 0.26, 'S', ''); for (const s of [-1, 1]) pan(n.cx + s * (n.l / 2 + W) / 2, yi, cz, n.l / 2 - W, yb - yi, 0.8, 'S', 'N' + (s > 0 ? 'O' : 'E')); }
    // Appui en pente : le soleil haut glisse dessus au lieu de se perdre dans l'épaisseur du mur
    { const y = n.axiale ? 4.05 : yi, z = E.z1 - 0.26; A.en(n.cx).g.quad([n.cx + W, y, z1], [n.cx - W, y, z1], [n.cx - W, yb, z], [n.cx + W, yb, z], CHAUX); }
    pan(n.cx, yh, cz, n.l, H - yh, 0.8, 'SHB', 'NB');
    for (const s of [-1, 1]) pan(n.cx + s * (n.l / 2 + W) / 2, yb, cz, n.l / 2 - W, yh - yb, 0.8, 'S', 'N' + (s > 0 ? 'O' : 'E'));
    claustra(A, n.cx, yb, yh, E.z1 - 0.2, W, n.axiale ? 2 : Math.round(n.cx * 7) & 1);
  }
  // Contreforts, dans l'axe des colonnes
  for (let i = 1; i < 15; i += 2) if (i !== 7) B.chez(NEFS[i].x0, E.z1, () => B.g.tronc(NEFS[i].x0, 0, E.z1 + 0.05, 1.1, 5.4, 1, 0.7, PIED, CLAIR));
}

/** Claustra de plâtre ajouré : trois dessins (losanges, étoiles, écailles), dont le soleil porte l'ombre au sol. */
export function claustra(A, x, y0, y1, z, W, genre) {
  const c = mq('stuc', 1.05), g = A.en(x).g, e = 0.045, barre = (a, b, t = e) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); A.repere.pose((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0, 0, Math.atan2(dy, dx)); g.boite(0, -t / 2, 0, l, t, 0.07, c, { faces: 'SNHB', arr: 0 }); A.repere.fin(); };
  for (const s of [-1, 1]) barre([x + s * (W - 0.02), y0], [x + s * (W - 0.02), y1], 0.05); const L = 2 * W, h = y1 - y0;
  if (genre === 0) for (let k = 0; k < 6; k++) { const a = y0 + (k - 0.5) * h / 5; for (const s of [-1, 1]) { const t0 = Math.max(0, y0 - a), t1 = Math.min(L, y1 - a); if (t1 - t0 > 0.1) barre([x - s * W + s * t0, a + t0], [x - s * W + s * t1, a + t1]); } }
  else { const n = genre === 1 ? 4 : 3, r = h / n / 2; for (let j = 0; j < n; j++) { const cy = y0 + (j + 0.5) * h / n, R = Math.min(r, W) * 0.97; for (const d of [0, Math.PI / 4]) for (let k = 0; k < 4; k++) { const a = d + k * Math.PI / 2, b = a + Math.PI / 2; barre([x + Math.cos(a) * R, cy + Math.sin(a) * R], [x + Math.cos(b) * R, cy + Math.sin(b) * R], 0.032); } for (const s of [-1, 1]) barre([x + s * R, cy], [x + s * W, cy]); } for (let j = 0; j <= n; j++) barre([x - W, y0 + j * h / n], [x + W, y0 + j * h / n], 0.04); }
}

/** Toits en nefs parallèles dehors, plafonds de poutres et de planches peintes dedans. */
function toiture(B, A) {
  const E = EMPRISE, { z0, z1, plafond } = SALLE, a = E.z0 + 28, b = E.z1, g1 = NEFS[7].x0, g2 = NEFS[7].x1;
  for (const n of NEFS) {
    B.chez(n.cx, 10, () => {
      const g = B.g, gd = n.axiale ? 1.5 : 0, y = H + gd - 0.008, f = H + gd + 1.3, u = n.l / 2 - 0.12, za = a + 0.4, zb = b - 0.8, t = ton(gd ? C.tuile : 0xb07e5f, 0.86 + (Math.round(n.cx * 3) % 3 + 2) * 0.05);
      g.boite(n.cx, H - 0.25, (a + b) / 2, n.l, 0.25, b - a, PIERRE, { dessus: ton(PIERRE, 0.9), faces: n.axiale ? '' : 'H', arr: 0 });
      if (gd) g.boite(n.cx, H - 0.6, (za + zb) / 2, n.l, gd + 0.6, zb - za, PIERRE, { haut: CLAIR, faces: 'EOSN', arr: 0.04 });
      g.quad([n.cx + u, y, zb], [n.cx + u, y, za], [n.cx, f, za], [n.cx, f, zb], ton(t, 0.85), ton(t, 0.85), ton(t, 1.2), ton(t, 1.2));
      g.quad([n.cx - u, y, za], [n.cx - u, y, zb], [n.cx, f, zb], [n.cx, f, za], ton(t, 0.85), ton(t, 0.85), ton(t, 1.2), ton(t, 1.2));
      g.tri([n.cx - u, y, zb], [n.cx + u, y, zb], [n.cx, f, zb], CLAIR); g.tri([n.cx + u, y, za], [n.cx - u, y, za], [n.cx, f, za], CLAIR);
    });
    // Plafond : planches peintes, solives portées par des corbeaux, frise peinte en haut des murs [P]
    const g = A.en(n.cx).g, p = n.axiale ? HAUT_AXE : plafond, zd = n.axiale ? LIGNES[0] : z0, zf = n.axiale ? LIGNES[4] : z1, nb = Math.round((zf - zd) / 0.62), pas = (zf - zd) / nb, xi = n.l - 0.46, v = 0.8 + 0.3 * ((Math.sin(n.cx * 5.1) + 1) / 2);
    g.quad([n.x0, p, zd], [n.x1, p, zd], [n.x1, p, zf], [n.x0, p, zf], mq('peint', v));
    for (let k = 0; k < nb; k++) { const z = zd + (k + 0.5) * pas, c = mq('bois', 1.3 + ((k * 7) % 5) * 0.14, [1, 0.94, 0.86]); g.boite(n.cx, p - 0.2, z, xi, 0.2, 0.15, c, { faces: 'SNB', arr: 0.014 }); for (const s of [-1, 1]) { g.boite(n.cx + s * (xi / 2 - 0.16), p - 0.3, z, 0.32, 0.1, 0.13, ton(c, 1.15), { faces: 'EOSNB', arr: 0.022 }); } }
    for (const s of [-1, 1]) { g.boite(n.cx + s * (xi / 2 - 0.02), p - 0.52, (zd + zf) / 2, 0.05, 0.22, zf - zd, mq('peint', v * 0.95), { faces: 'EOHB', arr: 0 }); g.boite(n.cx + s * (xi / 2 - 0.035), p - 0.56, (zd + zf) / 2, 0.08, 0.045, zf - zd, mq('bois', 0.8), { faces: 'EOHB', arr: 0.01 }); }
    // Devant le mur de prière les nefs n'ont plus d'arcades : une maîtresse poutre les remplace et porte les solives
    if (n.x0 > SALLE.x0 + 0.1 && !n.axiale && n.x0 !== NEFS[8].x0) { const zm = (LIGNES[4] + z1) / 2; g.boite(n.x0, p - 0.44, zm, 0.5, 0.45, TRAVEE_QIBLA, mq('bois', 1.35, [1, 0.94, 0.86], TOURNE_MUR), { faces: 'EOB', arr: 0.03 }); }
    for (const [bout, s] of [[SALLE.x0, 1], [SALLE.x1, -1]]) if (Math.abs(n.cx - bout) < n.l) g.boite(bout + s * 0.12, p - 0.58, (zd + zf) / 2, 0.26, 0.6, zf - zd, CHAUX, { faces: s > 0 ? 'EB' : 'OB', arr: 0 });
    if (n.axiale) for (const z of [z0 + 0.02, zd, zf, z1 + 0.13]) g.boite(n.cx, plafond - (z === zd ? -1.6 : 0.4), z, n.l, HAUT_AXE - plafond + (z === zd ? -1.6 : 0.4), 0.3, CHAUX, { faces: 'SNB', arr: 0 });
  }
  // Ce que la carte de lumière doit savoir : les toits arrêtent le ciel, la nef centrale et les coupoles en laissent filtrer un peu
  const toit = (xa, xb, y, h, zx, zy, jour) => { B.solide((xa + xb) / 2, y, (zx + zy) / 2, xb - xa, h, zy - zx); if (jour) B.ajoure(jour); };
  toit(E.x0, g1, plafond + 0.1, H - plafond, a, b); toit(g2, E.x1, plafond + 0.1, H - plafond, a, b); toit(g1, g2, 8.2, 0.9, a, LIGNES[0], 0.5); toit(g1, g2, 8.2, 0.9, LIGNES[0], LIGNES[4], 0.09); toit(g1, g2, 8.2, 0.9, LIGNES[4], b, 0.75);
  A.en(MIHRAB.x); coupoleInterieure(A, MIHRAB.x, z1 - TRAVEE_QIBLA / 2, 2.2, TRAVEE_QIBLA / 2); coupoleInterieure(A, MIHRAB.x, (z0 + LIGNES[0]) / 2, 1.68, PAS_TRAVEE / 2);
}

/** Dedans des deux coupoles, celle du mihrab [H, IXe siècle] et celle de l'entrée [H, 991] : trompes en coquille, tambour à colonnettes et baies claires, calotte à côtes. */
export function coupoleInterieure(A, x, z, R, lz, { y0 = HAUT_AXE, lx = NEFS[7].l / 2 } = {}) {
  const q = A.g, n = 48, F = [0, -1, 0], P = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], V = (a, v) => [-Math.cos(a), v, -Math.sin(a)], clair = mq('chaux', 2.6, [1, 0.95, 0.85]), stuc = mq('stuc', 1);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, bord = (t) => { const c = Math.cos(t), s = Math.sin(t), k = Math.min(lx / Math.max(1e-4, Math.abs(c)), lz / Math.max(1e-4, Math.abs(s))); return [x + c * k, y0, z + s * k]; };
    q.pan(P(a, R, y0), P(b, R, y0), bord(b), bord(a), F, F, F, F, stuc); const baie = i % 6 === 2 || i % 6 === 3, k = baie ? clair : CHAUX;
    q.pan(P(a, R, y0), P(b, R, y0), P(b, R, y0 + 0.36), P(a, R, y0 + 0.36), V(a, 0), V(b, 0), V(b, 0), V(a, 0), stuc); q.pan(P(a, R, y0 + 0.36), P(b, R, y0 + 0.36), P(b, R, y0 + 1.3), P(a, R, y0 + 1.3), V(a, 0), V(b, 0), V(b, 0), V(a, 0), k);
    // Côtes : la calotte se creuse entre vingt-quatre nervures
    for (let j = 0; j < 9; j++) { const u = (j / 9) * Math.PI / 2, v = ((j + 1) / 9) * Math.PI / 2, cr = (g, t) => 1 + 0.06 * Math.abs(Math.sin(g * 12)) * Math.cos(t), r = (g, t) => R * Math.cos(t) * cr(g, t), y = (t) => y0 + 1.3 + Math.sin(t) * R * 0.95, m = (g) => Math.cos(g * 12) * Math.sign(Math.sin(g * 12) || 1) * 0.55, N = (g, d, t) => { const w = m(g + d); return [-Math.cos(g) - Math.sin(g) * w, -Math.sin(t) * 1.2, -Math.sin(g) + Math.cos(g) * w]; }; q.pan(P(a, r(a, u), y(u)), P(b, r(b, u), y(u)), P(b, r(b, v), y(v)), P(a, r(a, v), y(v)), N(a, 0.01, u), N(b, -0.01, u), N(b, -0.01, v), N(a, 0.01, v), mq('chaux', 1.02 - 0.03 * j)); }
  }
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2 + 0.195; q.tour(x + Math.cos(a) * (R - 0.07), y0 + 0.36, z + Math.sin(a) * (R - 0.07), [[0.07, 0], [0.045, 0.06], [0.042, 0.72], [0.08, 0.86], [0.08, 0.94]], 7, mq('marbre', 0.95)); }
  for (const y of [0.34, 1.28]) q.tour(x, y0 + y, z, [[R, 0.1], [R - 0.1, 0.07], [R - 0.1, 0.03], [R, 0]], 40, mq('stuc', 1.05));
}
