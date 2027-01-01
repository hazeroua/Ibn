/** Étoffes, sacs, cordes, paille, livres et écritoire. Chaque objet : (A, options) → posé au repère courant, base en y = 0. */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';

const PI2 = Math.PI * 2;
export const LAINES = [0x4a2f26, 0x37393f, 0x5a4a34, 0x3d2a22, 0x4c4638, 0x2f3230, 0x6a5238, 0x54302a];
export const SOIES = [0x6e2a22, 0x2c3d44, 0x7a5a2c, 0x3f4a34, 0x5a3344, 0x84694a, 0x31343f];
const PAPIER = 0xa08a64, CUIR = 0x3f281b, NOIR = 0x1c1613;
/** Bandes tissées en travers. */
const raye = (c, d, k = 9) => (x, y, z, u, v) => { const t = Math.sin(v * k * 6.28 + 0.5 * Math.sin(u * 9)); return t > 0.55 ? d : t < -0.86 ? ton(c, 0.45) : c; };
const lin = (c) => ton(c, 1);

export function tapis_roule(A, { l = 1.7, k = 0.13, couleur = A.parmi(LAINES) } = {}) {
  const c = lin(couleur), d = ton(A.parmi([0x8a7452, 0x6e5a3c, 0x5a4a44]), 0.8), g = A.r(0, 9); A.matiere(m.tapis).poser(0, k * 0.94, 0, 0, 0, Math.PI / 2);
  const depart=A.u.length;
  A.tour(0, -l / 2, 0, [[k * 0.96, 0], [k, l * 0.08], [k * 0.93, l * 0.35], [k * 0.97, l * 0.6], [k * 1.02, l * 0.93], [k * 0.97, l]], 18, raye(c, d, 7), { sub: 2, relief: (a, v) => 1 - 0.1 * Math.max(0, -Math.cos(a)) + 0.03 * Math.sin(a * 3 + g + v * 5) });
  // Réserver la plage négative de U au pan extérieur du rouleau.
  for(let i=depart;i<A.u.length;i+=2)A.u[i]-=32;
  for (const s of [0, 1]) A.nappe(40, 1, (u, v) => { const a = u * PI2 * 3.2, q = k * (0.12 + 0.82 * u) - v * 0.012; return [Math.cos(a) * q, s ? l / 2 + 0.004 - v * 0.012 : -l / 2 - 0.004 + v * 0.012, Math.sin(a) * q]; }, ton(d, 0.8));
  for (const s of [0.001, 0.999]) A.nappe(14, 1, (u, v) => [Math.cos(u * PI2) * k * 0.95 * v, l * (s - 0.5), Math.sin(u * PI2) * k * 0.95 * v], ton(c, 0.35)); // le creux du rouleau
  A.matiere(m.cuir); for (const s of [-0.27, 0.3]) A.tour(0, l * s, 0, [[k * 1.03, 0], [k * 1.06, 0.008], [k * 1.03, 0.016]], 14, 0x6a5636); A.fin();
}

/** Pièce d'étoffe pliée : lits superposés, tranche arrondie. */
export function tissu_plie(A, { l = 0.5, p = 0.34, h = 0.07, couleur = A.parmi(SOIES), soie = false } = {}) {
  const c = lin(couleur), n = 4, g = A.r(0, 50); A.matiere(soie ? m.satin : m.laine);
  A.nappe(16, 14, (u, v) => { const a = v * PI2, X = (u - 0.5) * l * (1 + 0.03 * Math.sin(a * 3 + g)), k = Math.abs(Math.cos(a)) ** 0.45 * Math.sign(Math.cos(a)), y = Math.sin(a); return [X, h / 2 + (Math.sign(y) * Math.abs(y) ** 0.35 * h) / 2 + (y > 0 ? 0.012 * fbm(X * 7 + g, k * 3, 2) : 0), (k * p) / 2 + 0.008 * Math.sin(u * 7 + g)]; }, (x, y, z, u, v) => { const t = Math.cos(v * PI2) > 0.8 ? 0.55 + 0.5 * Math.abs(Math.sin((y / h) * n * Math.PI)) : 1; return ton(c, t); }, { fermeU: false, envers: true });
  for (const s of [-1, 1]) A.nappe(1, 4, (u, v) => [s * l * 0.497, v * h, (u - 0.5) * p * 0.9], (x, y) => ton(c, 0.35 + 0.65 * Math.abs(Math.sin((y / h) * n * Math.PI))));
}
export function pile_tissus(A, { n = 5, soie = false, l = 0.52 } = {}) { let y = 0; for (let i = 0; i < n; i++) { const h = A.r(0.05, 0.1); A.poser(A.r(-0.03, 0.03), y, A.r(-0.03, 0.03), A.r(-0.18, 0.18)); tissu_plie(A, { h, l: l * A.r(0.85, 1.1), soie: soie || A.r() < 0.3 }); A.fin(); y += h * 0.93; } return y; }

/** Rouleau de soie sur son âme de bois, un pan défait. */
export function rouleau_soie(A, { l = 0.75, k = 0.07, couleur = A.parmi(SOIES), pan = 0.5 } = {}) {
  const c = lin(couleur), fin = ton(meler(couleur, 0xa08a5a, 0.35), 1), g = A.r(0, 9); A.matiere(m.satin).poser(0, k, 0, 0, 0, Math.PI / 2);
  A.tour(0, -l / 2, 0, [[k * 0.92, 0], [k, 0.02], [k, l / 2], [k * 1.01, l - 0.02], [k * 0.92, l]], 18, (x, y) => (Math.abs(Math.abs(y - l / 2) - l * 0.43) < 0.012 ? fin : c)); A.matiere(m.bois).tour(0, -l / 2 - 0.04, 0, [[0, 0], [0.02, 0], [0.02, l + 0.08], [0, l + 0.08]], 8, 0x5a4430); A.fin();
  for (const s of [-1, 1]) A.matiere(m.satin).nappe(14, 1, (u, v) => [s * l * 0.5, k + Math.sin(u * PI2) * k * 0.92 * v, Math.cos(u * PI2) * k * 0.92 * v], ton(c, 0.4));
  if (pan) A.nappe(16, 14, (u, v) => { const X = (u - 0.5) * l * 0.99, s = v * pan, pl = 0.02 * Math.max(0, Math.sin(s * 19 + X * 5 + g)) * lisse(0, 0.1, s); return [X + 0.05 * v * v * Math.sin(g), Math.max(0.004, k * 2 * (1 - lisse(0, k * 1.6, s))) + pl, k * 0.7 + s * 0.95]; }, (x, y, z, u) => (Math.abs(Math.abs(u - 0.5) - 0.43) < 0.016 ? fin : c), { envers: true });
}
/** Étoffe abandonnée par terre, en boule molle. */
export function tissu_jete(A, { l = 0.9, p = 0.7, couleur = A.parmi(LAINES), soie = false, h = 0.09 } = {}) { const g = A.r(0, 90), c = lin(couleur); A.matiere(soie ? m.satin : m.laine).drap(0, 0, l, p, (x, y) => ton(c, 0.6 + 0.6 * lisse(0, h, y)), { sur: (x, z) => h * Math.max(0, fbm(x * 3.2 + g, z * 3.2, 2) + 0.25) * Math.max(0, 1 - (x * x) / (l * l * 0.2) - (z * z) / (p * p * 0.2)), plis: h * 0.5, nu: 22, nv: 20 }); }
/** Étoffe jetée sur une corde ou une perche placée à la hauteur h, le long de x ; `fourrure` : manteau de peau. */
export function tissu_pendu(A, { l=.8,h=1.8,avant=.9,arriere=.6,couleur=A.parmi(LAINES),soie=false,raies=null,ligne=null }={}) {
  const phase=A.r(0,50), c=lin(couleur), loin=A.finesse>1;
  // Deux nappes de longueur indépendante, raccordées par trois rangs
  // au sommet. Le pli embrasse la corde, même au point le plus bas.
  const largeur=loin?10:20, hauteur=loin?4:8, pas=hauteur*2+2;
  const point=(u,v)=>{
    const i=Math.round(v*pas)-hauteur-1, s=Math.sign(i);
    const t=Math.max(0,Math.abs(i)-1)/hauteur;
    const longueur=(i<0?arriere:avant)*(1+.105*Math.cos(phase));
    const q=phase+u*18+1.6*Math.sin(u*6+phase)+1.2*t*(u-.5);
    const plis=Math.sin(q)+.32*Math.sin(q*2.15);
    const biais=.082*Math.sin(phase*3.6), serrage=Math.sin(u*Math.PI);
    const X=(u-.5)*l*(.948+.047*Math.sin(phase)+.038*t)+t*biais+.017*t*Math.sin(5*t+phase+u);
    const corde=ligne?ligne((u-.5)*l*(.948+.047*Math.sin(phase))):h;
    const Y=corde+(i?0:.013)-.053*serrage*Math.min(1,5*t)
       -t*(longueur+.037*Math.sin(u*8+phase)+.025*plis+1.6*biais*(u-.5));
    const Z=s*(.013+.023*t)+(.003+.043*Math.sqrt(t)+.021*t)*plis+.044*t*t*Math.sin(phase);
    return [X,Y,Z];
  };
  const tissu=(x,y,z,u,v)=>{
    const i=Math.round(v*pas), d=Math.min(i,pas-i);
    const bord=raies && (d===1 || d===3 && !loin);
    return ton(bord ? raies : c,(d===0?.73:.97)+.09*Math.sin(u*17+phase+v));
  };
  // UV.y négatif : poids à partir du pli, identique sur les deux ourlets.
  const souffle=(u,v)=>[u*l,-8-Math.max(0,Math.abs(v*pas-hauteur-1)-1)/hauteur];
  A.rond=true;
  A.matiere(soie?m.satin:m.laine).nappe(largeur,pas,point,tissu,{uv:souffle});
  A.rond=false;
  if(!loin) for(const bord of [0,1]){
    A.nappe(largeur,1,(u,v)=>{
      const p=point(u,bord);
      p[1]+=v*.014; p[2]+=(2*bord-1)*.003;
      return p;
    },ton(c,1.19),{uv:u=>souffle(u,bord)});
  }
}
/** Manteau pendu à une patère : épaules, manches vides. */
export function manteau_pendu(A, { h = 1.75, couleur = A.parmi(LAINES), poil = 0x3a2c20 } = {}) {
  const c = lin(couleur), g = A.r(0, 9); A.matiere(m.laine).nappe(26, 14, (u, v) => { const a = u * PI2, e = 0.09 + 0.17 * lisse(0, 0.16, v) + 0.1 * v, pl = 1 + 0.13 * v * Math.sin(a * 5 + g); return [Math.cos(a) * e * pl, h - v * 1.15, 0.1 + Math.sin(a) * (0.05 + 0.05 * v) * pl]; }, (x, y) => ton(c, 0.55 + 0.5 * lisse(h - 1.2, h - 0.2, y)), { fermeU: true, envers: true });
  for (const s of [-1, 1]) A.tube([[s * 0.2, h - 0.13, 0.1, 0.075], [s * 0.3, h - 0.42, 0.13, 0.07], [s * 0.31, h - 0.78, 0.12, 0.08]], 10, ton(c, 0.85), { sub: 3 });
  A.matiere(m.poil).tube([[-0.13, h - 0.02, 0.13, 0.05], [0, h + 0.01, 0.06, 0.055], [0.13, h - 0.02, 0.13, 0.05], [0.05, h - 0.35, 0.18, 0.045], [0.04, h - 1.1, 0.19, 0.04]], 8, poil, { sub: 3 });
}

export function coussin(A, { couleur = A.parmi(LAINES), l = 1, mou = 0.75 } = {}) { A.poser(0, 0, 0, 0, -Math.PI / 2 + A.r(-0.1, 0.1)).taille(l, l, l * mou); A.poser(0, -0.22, 0.02); if (!A.scan(A.parmi(['coussin_a', 'coussin_b']), { matiere: A.parmi([m.laine, m.tapis, m.satin]), teinte: couleur, niveau: Math.max(0, A.finesse) })) A.masse(0, 0, 0, 0.28, 0.12, 0.24, couleur); A.fin().fin(); }

/** Ballot de marchandise : toile sanglée de cordes, plus lourd en bas. */
export function ballot(A, { l = 0.8, h = 0.5, p = 0.5, toile = A.parmi([0x7a6848, 0x6a5a42, 0x57493a, 0x6e6452]) } = {}) {
  const g = A.r(0, 60), c = lin(toile), f = (a, n) => Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** n; A.matiere(m.laine);
  A.nappe(26, 16, (u, v) => { const a = u * PI2, b = (v - 0.5) * Math.PI, k = Math.cos(b) ** 0.5, sangle = 1 - 0.07 * Math.exp(-(((Math.abs(f(a, 0.5) * k) - 0.5) / 0.09) ** 2)); return [(f(a, 0.5) * k * l) / 2, h / 2 + (Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** 0.6 * h * sangle) / 2 + 0.03 * fbm(a * 2 + g, b * 2, 2) * lisse(-1.4, 0, b), ((Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * k * p) / 2) * sangle * (1 + 0.07 * fbm(a * 3, b * 3 + g, 2))]; }, (x, y) => ton(c, 0.6 + 0.45 * lisse(0, h * 0.7, y)), { fermeU: true, envers: true });
  A.matiere(m.cuir); for (const s of [-0.25, 0.25]) A.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI2, q = Math.cos(a), t = Math.sin(a); return [s * l + 0.01 * Math.sin(a * 2 + g), h / 2 + Math.sign(q) * Math.abs(q) ** 0.6 * h * 0.485, Math.sign(t) * Math.abs(t) ** 0.6 * p * 0.485, 0.011]; }), 5, 0x7a6440, { corde: 12 });
  A.tube(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * Math.PI * 1.04, q = Math.sin(a), t = Math.cos(a); return [Math.sign(q) * Math.abs(q) ** 0.6 * l * 0.495, h / 2 + Math.sign(t) * Math.abs(t) ** 0.6 * h * 0.5, 0.01, 0.01]; }), 5, 0x7a6440, { corde: 12 });
}

const GRAINS = { ble: 0x8a6c3c, orge: 0x7d6a45, olives: 0x2e2a1c, pois: 0x8c7450, epice: 0x7a4320, safran: 0x8c5a1c, sel: 0xa09a8c, charbon: 0x15120f, dattes: 0x3a2012, laine: 0x9a8c74, noix: 0x5e4326, oignon: 0x7a5a34, navet: 0x9a8c78 };
/** Contenu bombé d'un récipient : grains, olives, charbon. */
export function contenu(A, { quoi = 'ble', k = 0.2, h = 0.04, y = 0 } = {}) {
  if (!GRAINS[quoi]) { console.warn('Décors : contenu inconnu', quoi); quoi = 'ble'; }
  const c = lin(GRAINS[quoi]), gros = { oignon: 0.034, navet: 0.036, olives: 0.012, noix: 0.02, dattes: 0.016, charbon: 0.035 }[quoi]; A.matiere(m.sable).nappe(14, 5, (u, v) => { const a = u * PI2, q = v * k; return [Math.cos(a) * q, y + h * (1 - v * v) + 0.006 * fbm(a * 3, v * 9, 2), Math.sin(a) * q]; }, (x, z) => ton(c, 0.8 + 0.4 * A.r()), { envers: false });
  if (gros && A.finesse < 2) for (let i = 0, n = A.finesse ? 14 : 34; i < n; i++) { const a = A.r(0, PI2), q = Math.sqrt(A.r()) * k * 0.92; A.masse(Math.cos(a) * q, y + h * (1 - (q / k) ** 2) - gros * 0.4, Math.sin(a) * q, gros * A.r(0.8, 1.3), gros * 0.8, gros, ton(c, A.r(0.7, 1.3)), { n: 6, bosse: 0.2 }); }
}
export function sac(A, { h = 0.62, k = 0.24, ouvert = null, toile = A.parmi([0x7d6b4c, 0x8a7858, 0x695b44]), couche = false } = {}) {
  if (couche) A.poser(0, k * 0.72, 0, 0, 0, 1.5).taille(0.8, 1, 1); const g = A.r(0, 40), c = lin(toile), y1 = ouvert ? h * 0.8 : h * 0.86; A.matiere(m.laine);
  A.tour(0, 0, 0, ouvert ? [[0, 0], [k * 0.9, 0.005], [k * 1.12, h * 0.16], [k * 1.08, h * 0.45], [k * 0.92, y1 * 0.93], [k * 1.02, y1], [k * 1.06, y1 - 0.05], [k * 1.03, y1 - 0.11]] : [[0, 0], [k * 0.9, 0.005], [k * 1.12, h * 0.16], [k * 1.08, h * 0.42], [k * 0.72, h * 0.72], [k * 0.22, y1], [k * 0.34, h * 0.96], [k * 0.2, h]], 16, (x, y, z, u) => ton(c, (0.62 + 0.4 * lisse(0, h * 0.4, y)) * (0.9 + 0.12 * Math.sin(u * 41))), { sub: 2, relief: (a, v) => 1 + 0.07 * Math.sin(a * 3 + g) * (1 - v * 0.6) + 0.05 * Math.sin(a * 7 + g + v * 3) * v });
  if (ouvert) { A.poser(0, y1 - 0.07, 0); contenu(A, { quoi: ouvert, k: k * 0.96, h: 0.06 }); A.fin(); } else A.matiere(m.cuir).tour(0, y1 - 0.02, 0, [[k * 0.27, 0], [k * 0.33, 0.012], [k * 0.27, 0.028]], 10, 0x6a5636);
  if (couche) A.fin();
}
export function corde_lovee(A, { k = 0.2, n = 5, couleur = 0x7d6a48 } = {}) {
  const pts = [], g = A.r(0, 9); for (let i = 0; i <= n * 12; i++) { const a = (i / 12) * PI2, t = i / 12; pts.push([Math.cos(a) * k * (1 - 0.06 * Math.sin(t * 2 + g)), 0.014 + t * 0.017 + 0.006 * Math.sin(a * 2 + g), Math.sin(a) * k * (1 - 0.08 * Math.cos(t * 3)), 0.013]); } for (let i = 1; i < 8; i++) pts.push([k * (1 + i * 0.16), Math.max(0.013, 0.014 + n * 0.017 - i * 0.03), 0.05 * i * Math.sin(i + g), 0.013]);
  A.matiere(m.cuir).tube(pts, A.finesse ? 4 : 6, couleur, { corde: 10 });
}
/** Brins tombés : paille, foin, copeaux, brindilles. */
export function brins(A, { k = 0.5, n = 60, l = 0.16, couleur = 0x8c7846, h = 0.02, plat = m.sable } = {}) {
  if (A.finesse) n = Math.round(n * (A.finesse > 1 ? 0.3 : 0.7)); A.matiere(plat); const t = lin(couleur);
  for (let i = 0; i < n; i++) { const a = A.r(0, PI2), q = Math.sqrt(A.r()) * k, x = Math.cos(a) * q, z = Math.sin(a) * q, b = A.r(0, PI2), s = l * A.r(0.4, 1.2), e = 0.0028 * (1 + A.finesse), y = A.r(0.003, h) * (1.2 - q / k), c = ton(t, A.r(0.55, 1.25)), dy = A.r(-0.3, 0.3) * h; A.nappe(1, 1, (u, v) => [x + Math.cos(b) * (u - 0.5) * s - Math.sin(b) * (v - 0.5) * e, Math.max(0.002, y + (u - 0.5) * dy * 2) + (v - 0.5) * e * 0.6, z + Math.sin(b) * (u - 0.5) * s + Math.cos(b) * (v - 0.5) * e], c); }
}
export function foin(A, { k = 0.6, h = 0.45, couleur = 0x867443 } = {}) { const c = lin(couleur), g = A.r(0, 50); A.matiere(m.poil).nappe(20, 8, (u, v) => { const a = u * PI2, q = k * v * (1 + 0.22 * fbm(Math.cos(a) * 2 + g, Math.sin(a) * 2, 2)); return [Math.cos(a) * q, h * (1 - v ** 1.7) + 0.05 * fbm(a * 5, v * 7 + g, 2) * (1 - v), Math.sin(a) * q]; }, () => ton(c, A.r(0.55, 1.15)), { fermeU: true }); brins(A, { k: k * 1.45, n: 90, couleur, l: 0.24, h: 0.03 }); A.poser(0, h * 0.4, 0); brins(A, { k: k * 0.8, n: 50, couleur, l: 0.26, h: h * 0.7 }); A.fin(); }
export function natte(A, { l = 1.6, p = 0.9, couleur = 0x8a7850, usure = 1 } = {}) { const c = lin(couleur), g = A.r(0, 60); A.matiere(m.tapis).drap(0, 0, l, p, (x, y, z, u, v) => ton(c, .8-.16*usure*Math.max(0,fbm(u*4+g,v*4,2))), { plis: .007, nu: 26, nv: 16, e: .022, uv:(u,v)=>[u*l+16,v*p+16] }); }

// ——— Écrits ———
const RELIURES = [0x3d2119, 0x2b2f38, 0x4a3524, 0x2c3029, 0x5a3626, 0x33201b, 0x54452e];
/** Livre fermé, à plat : reliure à rabat, tranche irrégulière. */
export function livre(A, { l = A.r(0.2, 0.31), p = l * A.r(0.68, 0.78), h = A.r(0.025, 0.07), couleur = A.parmi(RELIURES) } = {}) {
  const c = lin(couleur), or = ton(meler(couleur, 0x9a7a3c, 0.55), 1); A.matiere(m.laine).boite(0.003, 0.004, 0, l - 0.01, h - 0.008, p - 0.014, (x, y) => ton(PAPIER, 0.6 + 0.3 * Math.abs(Math.sin(y * 900))), { k: 0.002 }); A.matiere(m.cuir); for (const y of [0, h - 0.005]) A.boite(0, y, 0, l, 0.005, p, c, { k: 0.002 }); A.boite(-l / 2, 0, 0, 0.008, h, p, c, { k: 0.003 });
  if (A.finesse < 2) { A.tour(0.004, h, 0, [[l * 0.17, 0], [l * 0.18, 0.0012], [l * 0.15, 0.002], [0, 0.0022]], 16, or, { relief: (a) => 1 + 0.13 * Math.cos(a * 8) }); for (const s of [-1, 1]) A.boite(0, h, s * (p / 2 - 0.016), l * 0.86, 0.0012, 0.003, or); } return h;
}
export function pile_livres(A, { n = 5 } = {}) { let y = 0; for (let i = 0; i < n; i++) { A.poser(A.r(-0.03, 0.03), y, A.r(-0.03, 0.03), A.r(-0.6, 0.6) + (A.r() < 0.2 ? 1.5 : 0)); y += livre(A); A.fin(); } return y; }
/** Lignes d'écriture : traits d'encre irréguliers, pas de lettres lisibles. De droite à gauche. */
function lignes(A, x0, z0, l, p, y, { n = 11, marge = 0.12 } = {}) { if (A.finesse > 1) return; const d = A.finesse ? n >> 1 : n; for (let i = 0; i < d; i++) { const z = z0 + p * (marge + ((1 - 2 * marge) * i) / (d - 1)); let x = x0 + l * (1 - marge); const fin = x0 + l * marge * (i === d - 1 ? 4 : A.r(0.9, 1.5)); while (x > fin) { const w = A.r(0.012, 0.04); const e = 0.0034 * (A.finesse ? 1.6 : 1), H = typeof y === 'function' ? y : () => y; A.nappe(1, 1, (u, v) => [x - w * u, H(x - w * u), z + (v - 0.5) * e], i === 0 ? 0x5a1f16 : 0x1d1713, { uv: [w, e] }); x -= w + A.r(0.004, 0.012); } } }
export function livre_ouvert(A, { l = 0.24, p = 0.32 } = {}) {
  const forme = (x) => 0.012 + 0.035 * Math.sin(Math.min(1, Math.abs(x) / l) * Math.PI) ** 0.7 * (1 - 0.3 * Math.abs(x) / l), g = A.r(0, 9); A.matiere(m.cuir).boite(0, 0, 0, l * 2 + 0.02, 0.006, p + 0.014, A.parmi(RELIURES), { k: 0.002 });
  A.matiere(m.laine).nappe(24, 6, (u, v) => { const x = (u * 2 - 1) * l; return [x, forme(x) + 0.004 * Math.sin(v * 5 + g + x * 20), (v - 0.5) * p]; }, (x) => ton(PAPIER, 0.72 + 0.3 * lisse(0, 0.03, Math.abs(x))), { envers: true }); for (const s of [-1, 1]) A.nappe(1, 1, (u, v) => { const x = (u * 2 - 1) * l; return [x, v * 0.012, (s * p) / 2]; }, ton(PAPIER, 0.5));
  lignes(A, 0.01, -p / 2, l - 0.01, p, (x) => forme(x) + 0.004); lignes(A, -l, -p / 2, l - 0.01, p, (x) => forme(x) + 0.004);
}
export function feuillet(A, { l = 0.2, p = 0.29, ecrit = true } = {}) { const g = A.r(0, 90), f = (x, z) => 0.003 + 0.02 * Math.max(0, fbm(x * 6 + g, z * 5, 2)) + 0.03 * lisse(0.6, 1, Math.abs((x * 2) / l)) * Math.max(0, Math.sin(g)); A.matiere(m.laine).nappe(8, 8, (u, v) => { const x = (u - 0.5) * l, z = (v - 0.5) * p; return [x, f(x, z), z]; }, ton(PAPIER, A.r(0.75, 1.15)), { envers: true }); if (ecrit) lignes(A, -l / 2, -p / 2, l, p, 0.012, { n: 8 }); }
export function feuillets(A, { n = 7, k = 0.35 } = {}) { for (let i = 0; i < n; i++) { const a = A.r(0, PI2), q = k * Math.sqrt(A.r()); A.poser(Math.cos(a) * q, i * 0.0015, Math.sin(a) * q, A.r(0, 6)); feuillet(A, { ecrit: A.r() < 0.6 }); A.fin(); } }
/** Rouleau de papier, noué ou à demi ouvert. */
export function rouleau(A, { l = 0.32, k = 0.02, pan = 0 } = {}) { const c = ton(PAPIER, A.r(0.7, 1.05)); A.poser(0, k, 0, 0, 0, Math.PI / 2); A.matiere(m.laine).tour(0, -l / 2, 0, [[0, 0.004], [k * 0.7, 0], [k, 0], [k * 0.97, l / 2], [k, l], [k * 0.7, l], [0, l - 0.004]], 10, (x, y) => (y < 0.002 || y > l - 0.002 ? ton(c, 0.45) : c)); if (!pan) A.matiere(m.satin).tour(0, -0.006, 0, [[k * 1.06, 0], [k * 1.12, 0.006], [k * 1.06, 0.012]], 8, 0x5a231b); A.fin(); if (pan) { A.matiere(m.laine).nappe(3, 10, (u, v) => [(u - 0.5) * l, 0.004 + k * 1.8 * (1 - lisse(0, 0.16, v)) + 0.02 * lisse(0.85, 1, v), v * pan], c, { envers: true }); lignes(A, -l / 2, 0.03, l, pan - 0.04, 0.006, { n: Math.round(pan * 40) }); } }
export function rouleaux(A, { n = 7 } = {}) { for (let i = 0; i < n; i++) { const e = i < Math.ceil(n * 0.6) ? 0 : 1; A.poser(A.r(-0.05, 0.05), e * 0.036, (i % 4) * 0.05 - 0.08, A.r(-0.35, 0.35)); rouleau(A, { l: A.r(0.24, 0.4) }); A.fin(); } }
/** Le poste du scribe : pupitre bas incliné, plumier de laiton, encriers, calames, couteau, sable, feuille commencée. */
export function ecritoire(A) {
  const B = 0x3d2a1d; A.matiere(m.bois_fonce); A.poser(0, 0.2, 0, 0, 0.22); A.boite(0, 0, 0, 0.62, 0.025, 0.42, B, { k: 0.006 }); A.boite(0, 0.02, 0.2, 0.62, 0.018, 0.016, B); A.poser(0.05, 0.026, 0, -0.07); feuillet(A, { l: 0.24, p: 0.33 }); A.fin(); A.poser(-0.2, 0.026, -0.04, 0.2); feuillet(A, { l: 0.17, p: 0.24, ecrit: false }); A.fin(); A.fin(); for (const s of [-1, 1]) { A.boite(s * 0.27, 0, -0.14, 0.03, 0.22, 0.05, B); A.boite(s * 0.27, 0, 0.14, 0.03, 0.15, 0.05, B); }
  A.poser(0.45, 0, 0.12, 0.35); A.matiere(m.metal).boite(0, 0, 0, 0.27, 0.045, 0.06, 0x7d6234, { k: 0.018 }); for (let i = 0; i < 6; i++) A.boite(-0.1 + i * 0.04, 0.0452, 0, 0.012, 0.0012, 0.04, 0x3a2f1c); A.fin();
  for (const [x, z, c] of [[0.42, -0.06, 0x35424a], [0.53, -0.02, 0x4a3426]]) { A.matiere(m.ivoire).tour(x, 0, z, [[0.032, 0], [0.036, 0.02], [0.034, 0.042], [0.018, 0.05], [0.02, 0.056]], 14, c, { sub: 2 }); A.matiere(m.ivoire).tour(x, 0.05, z, [[0.016, 0], [0, 0.0005]], 10, 0x060505); }
  A.matiere(m.bois); for (let i = 0; i < 4; i++) { const x = 0.36 + i * 0.03, z = 0.24 + A.r(-0.02, 0.02), a = A.r(-0.5, 0.5); A.tube([[x - 0.09 * Math.cos(a), 0.006, z - 0.09 * Math.sin(a), 0.004], [x + 0.08 * Math.cos(a), 0.007, z + 0.08 * Math.sin(a), 0.004], [x + 0.1 * Math.cos(a), 0.005, z + 0.1 * Math.sin(a), 0.001]], 5, i ? 0x7a5c34 : NOIR); }
}
export { CUIR, PAPIER, lignes, lin };
