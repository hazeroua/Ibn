/** Ce qui entoure une ville : fours de potiers, puits, murs de pisé qui s'écroulent, tombes, abris de roseaux, linge entre deux façades. */
import { fbm } from '../../coeur/hasard.js';
import { lisse, meler, ton } from '../damas/mailleur.js';
import { MAT as m } from './etabli.js';
import { tissu_pendu } from './objets_etoffe.js';

const PI2 = Math.PI * 2, PISE = 0x9a7f5e, TERRE = 0x7a6248, SUIE = 0x14110f, BOIS = 0x6a543c, ROSEAU = 0x94804e, CORDE = 0x7d6a48, LINGE = [0x9a8f78, 0x8a7a5c, 0x5a4634, 0x3f4650, 0x6e3a2a];

/** Four à deux étages : chambre de chauffe enterrée, laboratoire en dôme percé, gueule noircie vers +z. [P] */
export function four_potier(A, { k = 1.35, h = 2.1, ouvert = false } = {}) {
  const g = A.r(0, 40), haut = ouvert ? 0.62 : 1, peau = (x, y, z, u, v) => { const b = fbm(x * 2 + g, y * 2.4 + z, 3), s = lisse(0.55, 1, Math.max(0, Math.sin(u * PI2 - Math.PI))) * (1 - lisse(0.7, 1.7, y)) + 0.7 * lisse(0.78, 1, v); return meler(ton(PISE, 0.8 + 0.35 * b), SUIE, Math.min(0.92, s + 0.25 * b)); };
  A.matiere(m.pise).nappe(40, 18, (u, v) => { const a = -u * PI2, t = v * haut, q = k * (t < 0.45 ? 1.06 - 0.12 * t : 1.006 * Math.sqrt(Math.max(0, 1 - ((t - 0.45) / 0.62) ** 2.2))) * (1 + 0.05 * fbm(Math.cos(a) * 1.5 + g, t * 3 + Math.sin(a) * 1.5, 3)); return [Math.cos(a) * q, h * t - 0.1 + (ouvert && v > 0.95 ? 0.12 * Math.sin(a * 7 + g) : 0), Math.sin(a) * q]; }, peau, { fermeU: true });
  A.matiere(m.pierre_taillee); for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI, x = Math.cos(a) * 0.42, y = 0.32 + Math.sin(a) * 0.42; if (i === 0 || i === 8) A.boite(x, -0.1, k + 0.04, 0.17, 0.44, 0.3, 0x5a4234, { k: 0.02 }); else { A.poser(x, y, k + 0.02, 0, 0, a - Math.PI / 2); A.boite(0, -0.06, 0, 0.17, 0.12, 0.3, ton(0x6a4c3a, A.r(0.6, 1.1)), { k: 0.02 }); A.fin(); } }
  A.matiere(m.oeil).nappe(12, 2, (u, v) => { const a = u * Math.PI, q = 0.36 * v; return [Math.cos(a) * q, Math.max(-0.05, 0.3 + Math.sin(a) * q - (1 - v) * 0.2), k + 0.1]; }, 0x050404, {}); A.nappe(1, 1, (u, v) => [(u - 0.5) * 0.7, -0.05 + v * 0.37, k + 0.1], 0x050404);
  if (!ouvert) { A.matiere(m.pierre_taillee); for (let i = 0; i < 5; i++) { const a = i * 1.257 + g; A.tour(Math.cos(a) * 0.42 * k, h * 0.93, Math.sin(a) * 0.42 * k, [[0.06, 0], [0.1, 0.03], [0.1, 0.1], [0.055, 0.12]], 9, SUIE); } } else { A.matiere(m.terre).nappe(16, 3, (u, v) => [Math.cos(u * PI2) * k * 0.86 * v, h * 0.4 + 0.1 * fbm(u * 6, v * 3, 2), Math.sin(u * PI2) * k * 0.86 * v], SUIE, { envers: true }); }
}
/**
 * Mur de pisé le long de x : crête rongée, brèche éboulée, base mangée par le sel. breche : 0 à 1, place du trou. pente(x) : le sol sous lui.
 * bouts : 1, soudé au mur voisin (même hauteur, même épaisseur) ; 0, il finit en ruine, arrondi par la pluie.
 */
export function mur_pise(A, { l = 5, h = 1.7, e = 0.42, breche = null, couleur = PISE, bouts = [1, 1], pente = () => 0 } = {}) {
  const g = A.r(0, 90), n = Math.max(8, Math.round(l * 5)), COMMUN = 1.58, bord = (u) => lisse(0, 0.9, Math.min(u, 1 - u) * l), bout = (u) => bouts[u < 0.5 ? 0 : 1];
  const crete = (u) => { let q = (1 + 0.1 * fbm(u * l * 0.9 + g, 2, 3) - 0.12 * Math.max(0, fbm(u * l * 2.1 + g, 7, 2))) * h; const b = bord(u); q = bout(u) ? COMMUN + (q - COMMUN) * b : q * (0.16 + 0.84 * lisse(0, 1, b) * (0.8 + 0.2 * b)); if (breche !== null) q *= 1 - 0.86 * Math.exp(-(((u - breche) * l) ** 2) / (0.9 + 0.8 * fbm(u * l * 2.4 + g, 5, 2))) * (1 + 0.22 * fbm(u * l * 5 + g, 9, 2)); return Math.max(0.12, q); };
  const c = (x, y, z) => meler(ton(couleur, 0.9 + (0.35 * fbm(x * 1.3 + g, y * 2.1 + z, 3) - 0.1) * bord(x / l + 0.5)), 0x5a4634, 0.55 * (1 - lisse(0, 0.5, y))), X = (u) => (u - 0.5) * (l + 0.1), gros = (u) => 0.05 * bord(u), P = (u) => pente(X(u));
  for (const s of [-1, 1]) A.matiere(m.pise).nappe(n, 7, (u, v) => { const H = crete(u); return [X(u), P(u) + v * H - 0.12, s * (e / 2) * (1 - 0.3 * v ** 3 - 0.16 * Math.exp(-((v * H - 0.12) ** 2) / 0.03)) * (bout(u) ? 1 : 0.45 + 0.55 * Math.sqrt(bord(u))) + gros(u) * fbm(u * l * 1.6 + g, v * 3 + s, 3)]; }, c, { envers: s < 0, uv: (u, v) => [X(u), v * crete(u)] });
  A.nappe(n, 5, (u, v) => [X(u), P(u) + crete(u) - 0.12 + 0.1 * Math.sin(v * Math.PI) * (0.8 + 0.5 * fbm(u * l * 3 + g, v * 2, 2) * bord(u)), (0.5 - v) * e * 0.72 * (bout(u) ? 1 : 0.45 + 0.55 * Math.sqrt(bord(u))) + gros(u) * fbm(u * l * 1.6 + g, 3, 3)], (x, y, z) => ton(couleur, 0.95 + 0.25 * fbm(x * 3 + g, z * 4, 2) * bord(x / l + 0.5))); for (const s of [0, 1]) if (!bouts[s]) { A.poser((s - 0.5) * l, P(s) - 0.02, 0); eboulis(A, { k: 0.55, h: 0.34, couleur }); A.fin(); }
  if (breche !== null) for (const s of [-1, 1]) { A.poser((breche - 0.5) * l + A.r(-0.2, 0.2), P(breche), s * 0.45); eboulis(A, { k: 0.8, h: 0.3, couleur }); A.fin(); }
}
/** Angle d'un clos : contrefort de terre rebouché à la main, qui avale le bout des deux murs. */
export function angle_pise(A, { h = 1.62, k = 0.36, couleur = PISE } = {}) { const g = A.r(0, 50); A.matiere(m.pise).nappe(18, 9, (u, v) => { const a = -u * PI2, q = k * (1.12 - 0.22 * v) * (1 + 0.1 * fbm(Math.cos(a) * 1.4 + g, Math.sin(a) * 1.4 + v * 2, 3)) * (v > 0.85 ? Math.sqrt(Math.max(0, 1 - ((v - 0.85) / 0.15) ** 2)) : 1); return [Math.cos(a) * q, Math.min(1, v / 0.95) * (h + 0.08) - 0.14, Math.sin(a) * q]; }, (x, y, z) => meler(ton(couleur, 0.8 + 0.35 * fbm(x * 2 + g, y * 2 + z, 3)), 0x5a4634, 0.55 * (1 - lisse(0, 0.5, y))), { fermeU: true }); }
/** Terre et mottes tombées. */
export function eboulis(A, { k = 0.7, h = 0.25, n = 9, couleur = PISE } = {}) { const g = A.r(0, 60); A.matiere(m.terre).nappe(16, 5, (u, v) => { const a = -u * PI2, q = k * v * (1 + 0.35 * fbm(Math.cos(a) * 1.4 + g, Math.sin(a) * 1.4, 2)); return [Math.cos(a) * q, h * (1 - v * v) ** 1.25 * (1 + 0.55 * fbm(Math.cos(a) * v * 2.2 + g, Math.sin(a) * v * 2.2, 3)) - 0.03, Math.sin(a) * q]; }, (x, y, z) => ton(couleur, 0.68 + 0.4 * fbm(x * 3 + g, z * 3, 3) + 0.2 * Math.min(1, y / h)), { envers: false, fermeU: true }); A.matiere(m.pise); for (let i = 0; i < n; i++) { const a = A.r(0, PI2), q = k * A.r(0.2, 1.15), t = A.r(0.04, 0.13); A.masse(Math.cos(a) * q, h * Math.max(0, 1 - q / k) * 0.7 - 0.02, Math.sin(a) * q, t * 1.3, t * 0.8, t, ton(couleur, A.r(0.7, 1.1)), { n: 7, bosse: 0.3 }); } }
/** Moellon : ni boule ni brique. carre : 0,45 presque taillé, 1 roulé ; une face éclatée, un lit plus plat. */
export function moellon(A, x, y, z, rx, ry, rz, couleur, carre = A.r(0.42, 0.85)) {
  const g = A.r(0, 70), n = A.finesse > 1 ? 6 : 10, px = (t) => Math.sign(t) * Math.abs(t) ** carre, cx = A.r(-0.3, 0.3), cz = A.r(-0.3, 0.3), coupe = A.r(0.6, 1); A.poser(x, y, z, A.r(-0.35, 0.35), A.r(-0.12, 0.12), A.r(-0.14, 0.14));
  A.nappe(n, A.finesse > 1 ? 4 : 6, (u, v) => { const a = -u * PI2, b = (v - 0.5) * Math.PI, X = px(Math.cos(a)) * px(Math.cos(b)), Z = px(Math.sin(a)) * px(Math.cos(b)), Y = px(Math.sin(b)), q = 1 + 0.42 * fbm(X * 1.7 + g, Z * 1.7 + Y * 1.3 + g, 2); return [rx * q * Math.min(coupe, X + cx * Y * 0.4), ry * (1 + Y * (0.86 + 0.24 * q) + 0.12 * X * cx), rz * q * (Z + cz * Y * 0.35)]; }, (X, Y, Z) => ton(couleur, 0.82 + 0.4 * fbm(X * 9 + g, Y * 11 + Z * 7, 2)), { fermeU: true }); A.fin();
}
/** Muret de pierres sèches le long de x : grosses en bas, longues dalles ici et là, cales dans les joints ; il perd sa crête. */
export function muret_sec(A, { l = 4, h = 0.75, ruine = 0.4 } = {}) {
  const TEINTES = [0x8f8169, 0x857a68, 0x9a8a6c, 0x7a7264, 0x8a7458, 0xa0937c], loin = A.finesse > 1; A.matiere(m.pierre_lisse); let y = -0.1, j = 0;
  while (y < h) { const H = A.r(0.13, 0.24) * (y < 0.1 ? 1.3 : 1), t = y / h; for (let x = -l / 2 + A.r(0, 0.2); x < l / 2;) { const long = A.r() < 0.16, w = long ? A.r(0.42, 0.62) : A.r() < 0.25 ? A.r(0.09, 0.15) : A.r(0.17, 0.38) * (loin ? 1.35 : 1), pan = 0.5 + 0.5 * fbm(x * 0.9 + 3.7, 2, 2); x += w / 2; if (A.r() > ruine * t * 1.7 * (0.4 + 1.3 * pan)) moellon(A, x, y + A.r(-0.02, 0.02), A.r(-0.05, 0.05), w * 0.54, H * (long ? 0.4 : A.r(0.46, 0.6)), A.r(0.16, 0.25), ton(A.parmi(TEINTES), A.r(0.62, 1.12))); else if (!loin && A.r() < 0.5) moellon(A, x, y, A.r(-0.1, 0.1), 0.06, 0.04, 0.07, ton(A.parmi(TEINTES), 0.8)); x += w / 2 + A.r(-0.01, 0.03); } y += H * 0.93; j++; }
  const chute = Math.round(l * (loin ? 1.5 : 4.5) * ruine); for (let i = 0; i < chute; i++) { const t = A.r() < 0.3 ? A.r(0.12, 0.2) : A.r(0.035, 0.11); moellon(A, A.r(-l / 2, l / 2), -t * 0.4, (A.r() < 0.5 ? -1 : 1) * (0.28 + 0.75 * A.r() ** 1.6), t * A.r(0.9, 1.7), t * A.r(0.5, 0.9), t * A.r(0.8, 1.3), ton(A.parmi(TEINTES), A.r(0.6, 1.05))); }
}
/** Tombe sobre : levée de terre bordée de pierres, deux dalles dressées sans nom. */
export function tombe(A, { l = 1.8, stele = true } = {}) {
  const g = A.r(0, 60); const loin = A.finesse > 1; A.matiere(m.terre).nappe(loin ? 9 : 16, loin ? 3 : 6, (u, v) => { const a = -u * PI2, q = v * (1 + 0.1 * fbm(Math.cos(a) * 2 + g, Math.sin(a) * 2, 2)); return [Math.cos(a) * q * 0.38, 0.2 * (1 - v * v) - 0.03, Math.sin(a) * q * l * 0.5]; }, (x, y) => ton(0x86704f, 0.75 + 0.3 * fbm(x * 7 + g, y * 9, 2)), { fermeU: true });
  A.matiere(m.pierre_lisse); for (let i = 0; i < 14; i++) { if (A.r() < 0.22 || (loin && i % 2)) continue; const a = (i / 14) * PI2 + A.r(-0.1, 0.1), t = A.r(0.06, 0.1); A.masse(Math.cos(a) * 0.42, -t * 0.4, Math.sin(a) * l * 0.54, t * 1.2, t, t, ton(0x9a8d76, A.r(0.7, 1.1)), { n: loin ? 5 : 7, bosse: 0.2 }); }
  if (stele) for (const s of [-1, 1]) { const h = s < 0 ? A.r(0.38, 0.62) : A.r(0.24, 0.4), w = A.r(0.26, 0.34); A.poser(0, -0.08, s * l * 0.56, A.r(-0.15, 0.15), A.r(-0.13, 0.13), A.r(-0.1, 0.1)); for (const f of [-1, 1]) A.nappe(loin ? 4 : 8, loin ? 3 : 6, (u, v) => [(u - 0.5) * w * (1 - 0.22 * v ** 5), v * h * (1 - 0.18 * (2 * u - 1) ** 2 * v), f * 0.045], ton(0xa39781, A.r(0.8, 1)), { envers: f < 0 }); A.nappe(12, 1, (u, v) => { const t = u * 2; const [a, b] = t < 0.7 ? [0, t / 0.7] : t < 1.3 ? [(t - 0.7) / 0.6, 1] : [1, (2 - t) / 0.7]; return [(a - 0.5) * w * (1 - 0.22 * b ** 5), b * h * (1 - 0.18 * (2 * a - 1) ** 2 * b), (v - 0.5) * 0.09]; }, ton(0xa39781, 0.8)); A.fin(); }
}
/** Abri de roseaux : quatre perches, un toit qui penche, un côté fermé. Ouvert vers +z. */
export function abri_roseaux(A, { l = 2.8, p = 2.2, h = 2.1 } = {}) {
  A.matiere(m.bois); for (const x of [-1, 1]) for (const z of [-1, 1]) A.tube([[x * l * 0.46, -0.1, z * p * 0.44, 0.045], [x * l * 0.45 + A.r(-0.05, 0.05), h + (z < 0 ? -0.25 : 0.05), z * p * 0.44, 0.036]], 6, BOIS); for (const z of [-1, 1]) A.tube([[-l * 0.55, h + (z < 0 ? -0.25 : 0.05), z * p * 0.44, 0.036], [l * 0.55, h + (z < 0 ? -0.25 : 0.05), z * p * 0.44, 0.032]], 6, BOIS);
  const pas = [0.045, 0.07, 0.17][A.finesse], e = [0.017, 0.024, 0.06][A.finesse], cote = A.finesse > 1 ? 3 : 4; A.matiere(m.poil); for (let x = -l * 0.58; x < l * 0.58; x += pas) { if (A.r() < 0.05) continue; const d = A.r(-0.12, 0.12); A.tube([[x, h - 0.3 + A.r(0, 0.05), -p * 0.6 + d, e], [x + A.r(-0.03, 0.03), h + 0.0, 0, e * 1.05], [x, h + 0.13 + A.r(0, 0.05), p * 0.6 + d, e * 0.7]], cote, ton(ROSEAU, A.r(0.6, 1.1))); }
  for (let x = -l * 0.46; x < l * 0.46; x += pas * 1.1) { if (A.r() < 0.12) continue; A.tube([[x, -0.03, -p * 0.46, e], [x + A.r(-0.04, 0.04), A.r(1.35, h - 0.25), -p * 0.45, e * 0.8]], cote, ton(ROSEAU, A.r(0.5, 0.95))); }
  A.matiere(m.cuir); for (const y of [0.5, 1.15]) A.tube([[-l * 0.47, y, -p * 0.44, 0.013], [l * 0.47, y + 0.04, -p * 0.44, 0.013]], 4, CORDE);
}
/** Puits de jardin : margelle usée par la corde, deux piles et leur poulie, auge de pierre. */
export function puits_rural(A, {sol=()=>0, seau=null}={}) {
  const c=0x9a8c74, fin=A.finesse<2;
  A.matiere(m.pierre_lisse);
  // Claveaux à joints rayonnants. Les deux voisins partagent leur angle,
  // les lits changent de main et le premier descend sous le sol en pente.
  for(let j=0;j<3;j++){
    const n=[14,13,15][j], k=PI2/n;
    const angle=i=>i*k+j*.247+.058*Math.sin(i*k*5+j);
    for(let i=0;i<n;i++){
      const teinte=ton(c,A.r(.77,1.08)), a=angle(i), b=angle(i+1);
      const dehors=1.078+.016*Math.sin(i*13.4+j), dedans=.753+.012*Math.sin(9*i);
      const profil=fin ? [[dehors-.014,0],[dehors,.075],[dehors,.9],[dehors-.021,1],
        [dedans+.023,1],[dedans,.91],[dedans,0]] : [[dehors,0],[dehors,1],[dedans,1],[dedans,0]];
      const point=(u,v)=>{
        const [r,t]=profil[Math.round(v*(profil.length-1))];
        const q=b+(a-b)*u, x=r*Math.cos(q), z=r*Math.sin(q);
        const lit=l=>.24*l-.08+.012*Math.sin(5*q+2*l)+.005*Math.sin(q*13-l);
        const bas=j ? lit(j)-.003 : Math.min(lit(0),sol(x,z)-.06);
        const usure=j===2 && z>0 ? .032*Math.exp(-x*x*80) : 0;
        return [x,bas+(lit(j+1)-usure-bas)*t,z];
      };
      A.nappe(fin?4:2,profil.length-1,point,teinte);
      for(const bord of [0,1]) A.nappe(1,1,(u,v)=>point(bord,(u ? profil.length-1-v*(fin?2:1) : v*(fin?3:1))/(profil.length-1)),ton(teinte,.7));
    }
  }
  A.matiere(m.oeil).nappe(24,1,(u,v)=>[Math.cos(u*PI2)*.79*v,.28,Math.sin(u*PI2)*.79*v],0x182122);
  A.matiere(m.pise);
  for(const s of [-1,1]){
    const y=Math.min(-.1,sol(s*1.12,0)-.12);
    A.boite(s*1.12,y,0,.42,1.75-y,.46,ton(PISE,.95),{k:.09,n:3});
  }
  A.matiere(m.bois).tube([[-1.25,1.62,0,.065],[0,1.6,.01,.06],[1.25,1.63,0,.055]],8,BOIS);
  A.poser(0,1.6,0,0,0,Math.PI/2);
  A.tour(0,-.06,0,[[.07,0],[.16,.015],[.11,.06],[.16,.105],[.07,.12]],16,0x4a3826);
  A.fin();
  const fil=[[0,.25,-.119],[0,1.6,-.119]];
  for(let i=1;i<=7;i++)fil.push([0,1.6+.12*Math.sin(i*Math.PI/9),-.12*Math.cos(i*Math.PI/9)]);
  if(seau){
    const [x,z]=seau;
    fil.push([0,.635,.77],[.02,.627,.94],[.06,.609,1.08],[x,sol(x,z)+.29,z]);
  }else fil.push([0,1.6,.119],[0,.25,.119]);
  A.matiere(m.cuir).tube(fil.map(p=>[...p,.012]),fin?7:4,CORDE,{corde:9});
  const base=sol(-1.9,.95);
  A.poser(-1.9, base, 0.95, 0.5); A.matiere(m.pierre_lisse); A.boite(0, -0.18, 0, 0.6, 0.31, 1.7, ton(c, 0.8), { k: 0.04 }); for (const s of [-1, 1]) { A.boite(s * 0.25, 0.1, 0, 0.12, 0.3, 1.7, ton(c, A.r(0.8, 1)), { k: 0.035, n: 2 }); A.boite(0, 0.1, s * 0.79, 0.42, 0.3, 0.12, ton(c, 0.9), { k: 0.035 }); } A.matiere(m.oeil).nappe(1, 1, (u, v) => [(u - 0.5) * 0.42, 0.33, (v - 0.5) * 1.5], 0x1a1f1c, { envers: true }); A.fin();
}
/** Linge en travers : corde de -l/2 à l/2 le long de x, à hauteur h. */
export function linge(A, { l = 3.4, h = 3.6, n = 4 } = {}) { const y = (t) => h - 0.3 * Math.sin(t * Math.PI); A.matiere(m.cuir).tube(Array.from({ length: 11 }, (_, i) => [(i / 10 - 0.5) * l, y(i / 10), 0, 0.008]), 4, CORDE); for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.5), w = Math.min((l / n) * A.r(0.6, 0.85), 1.1); A.poser((t - 0.5) * l, 0, 0); tissu_pendu(A, { h: y(t), ligne: X=>y(t+X/l), l: w, avant: A.r(0.45, 1.05), arriere: A.r(0.3, 0.9), couleur: ton(A.parmi(LINGE), 1.7), raies: A.r() < 0.35 ? 0x5a2f24 : null }); A.fin(); } }
/** Pots crus qui sèchent sur des planches, l'un s'est affaissé. */
export function sechoir(A, { n = 9, l = 2.2 } = {}) { A.matiere(m.bois); for (const z of [-0.2, 0.2]) A.boite(0, 0.16, z, l, 0.03, 0.3, ton(BOIS, A.r(0.8, 1.1)), { k: 0.006 }); A.matiere(m.pierre_taillee); for (const x of [-0.42, 0.42]) A.boite(x * l, 0, 0, 0.16, 0.16, 0.7, 0x6e5644, { k: 0.02 }); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * l * 0.9, z = (i % 2 ? 0.2 : -0.2) + A.r(-0.04, 0.04), t = A.r(0.8, 1.15), mou = A.r() < 0.18 ? 0.35 : 0, g = A.r(0, 6); if (A.r() < 0.1) continue; A.matiere(m.terre).tour(x, 0.19, z, [[0.05, 0], [0.09, 0.05], [0.115, 0.13], [0.09, 0.2 - mou * 0.12], [0.055, 0.25 - mou * 0.2], [0.075, 0.29 - mou * 0.25], [0.05, 0.25 - mou * 0.22]].map(([a, b]) => [a * t, b * t]), 16, ton(0xa08464, A.r(0.7, 1)), { sub: 2, relief: (a, v) => 1 + mou * v * Math.sin(a + g) }); } }
/** Planche de jardin : terre binée, rangs de fèves, de choux ou de menthe, l'un a séché. */
export function carre(A, { l = 4, rangs = 3 } = {}) { for (let j = 0; j < rangs; j++) { const z = (j - (rangs - 1) / 2) * 0.75, sec = A.r() < 0.25, c = sec ? 0x85754a : A.parmi([0x4a5a30, 0x55643a, 0x3f5230]); A.matiere(m.terre).nappe(12, 4, (u, v) => [(u - 0.5) * l, 0.13 * Math.min(1, 7 * u, 7 * (1 - u)) * Math.sin(v * Math.PI) * (1 + 0.3 * fbm(u * 9, v * 3 + j, 2)) - 0.03, z + (0.5 - v) * 0.7 + 0.03 * Math.sin(u * 11 + j)], 0x785d43); A.matiere(m.poil); for (let i = 0; i < l / 0.42; i++) { if (A.r() < 0.14) continue; const x = -l / 2 + 0.2 + i * 0.42 + A.r(-0.06, 0.06), t = A.r(0.7, 1.25), f = A.finesse > 1 ? 4 : 7; for (let q = 0; q < f; q++) { const a = (q / f) * PI2 + i, L = 0.2 * t * A.r(0.55, 1.15), haut = A.r(0.35, 1.3); A.nappe(1, A.finesse > 1 ? 2 : 3, (u, v) => { const w = (u - 0.5) * 0.085 * t * Math.sin(Math.PI * (0.15 + 0.8 * v)); return [x + Math.cos(a) * L * v - Math.sin(a) * w, 0.07 + 0.15 * t * haut * Math.sin(v * 2.1), z + Math.sin(a) * L * v + Math.cos(a) * w]; }, ton(c, 0.7 + 0.12 * q), { envers: true }); } } } }
