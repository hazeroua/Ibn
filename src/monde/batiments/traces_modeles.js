/**
 * Traces humaines de la campagne : une vingtaine de petites scènes laissées là par quelqu'un, et le muret de pierres
 * sèches. Chaque modèle est dessiné une fois, en deux niveaux de détail, puis instancié (voir ../traces.js).
 */
import { C, Maille, Repere, alea, de, ton } from './outils.js';
import * as E from './elements.js';

const PAILLE = de(0xc9a85e, 'tapis'), PAILLE2 = de(0xa88748, 'tapis'), CENDRE = de(0x6b645c, 'terre'), CHARBON = de(0x2a2523, 'terre'), PISE = de(0xa9825a, 'pise'), OS = de(0xe2d8c2, 'ivoire'), TERRE = de(0x8a6a4a, 'terre'), ECORCE = de(0x6d5a47, 'ecorce');
const PIERRES = [0xb09c7c, 0xa08d70, 0xbcab8c, 0x978670, 0xad936e].map(c => de(c, 'roche'));

/** Petit chantier d'un seul objet : mêmes couches et mêmes gestes que `Chantier`, sans quartiers ni monde. */
class Modele {
  constructor(graine) {
    this.repere = new Repere(); this.r = alea(graine); this.boites = [];
    for (const c of ['g', 'd', 'f']) this[c] = new Maille(this.repere, { double: c !== 'f', couche: c });
    this.t = new Maille(this.repere, { double: true, couche: 't' }); this.l = this.d;
  }
  pose(...a) { this.repere.pose(...a); return this; }
  fin() { this.repere.fin(); return this; }
  chez(x, z, f) { f(); return this; }
  monde(x, y, z) { const e = this.repere.e; return { x: e[0] * x + e[4] * y + e[8] * z + e[12], y: e[1] * x + e[5] * y + e[9] * z + e[13], z: e[2] * x + e[6] * y + e[10] * z + e[14], angle: Math.atan2(e[8], e[0]) }; }
  lampe() { return this; }
  planter() { return this; }
  solide(x, y, z, lx, ly, lz) { const e = this.repere.e; this.boites.push({ x: e[0] * x + e[8] * z + e[12], y: e[13] + y, z: e[2] * x + e[10] * z + e[14], lx, ly, lz, a: Math.atan2(e[8], e[0]) }); return this; }
  rond(x, y, z, r, h) { return this.solide(x, y, z, r * 1.7, h, r * 1.7); }
  fini() {
    const pres = new Maille(), loin = new Maille(); for (const c of ['g', 'd', 'f', 't']) { pres.joindre(this[c]); if (this[c].loin) loin.joindre(this[c].loin); }
    return { pres: pres.geometrie(), loin: loin.geometrie(), boites: this.boites };
  }
}

/** Pierre brute aux coins usés. De loin, un simple tronc de pyramide. */
function pierre(B, x, y, z, e, plat = 0.62, loin = true, coul = B.r.parmi(PIERRES)) {
  const r = B.r, k = r.entre(0.82, 1.1), l = r.entre(0.85, 1.3), p = r.entre(0.7, 1.05), c = ton(coul, k);
  B.pose(x, y, z, r() * 6.28, r.entre(-0.13, 0.13), r.entre(-0.13, 0.13));
  B.g.seul(m => m.empiler([[0, 0.82], [0.2, 1], [0.66, 0.94], [0.9, 0.7], [1, 0]].map(([t, s], i) => ({ y: t * e * plat, lx: e * l * s, lz: e * p * s, r: e * 0.2 * s, c: ton(c, 0.74 + t * 0.34 - (i === 0 ? 0.15 : 0)) })), 0, 0, 1));
  if (loin) B.g.lointain(m => m.tronc(0, 0, 0, e * l, e * plat, e * p, 0.72, ton(c, 0.75), c));
  B.fin();
}
const tas = (B, n, R, H, e0, e1) => { for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.4, d = R * Math.sqrt(1 - t) * B.r.entre(0.7, 1); pierre(B, Math.cos(a) * d, H * t * 0.85 - 0.06, Math.sin(a) * d, B.r.entre(e0, e1) * (1 - t * 0.35), 0.66, i % 2 === 0); } };
const baton = (B, a, b, e = 0.05, c = ECORCE) => B.d.poutre(a, b, e, ton(c, B.r.entre(0.75, 1.1)));
/** Paille éparse au sol. */
const jonchee = (B, R, n) => { for (let i = 0; i < n * 3; i++) { const a = B.r() * 6.28, d = R * Math.sqrt(B.r()), b = B.r() * 3.1, l = B.r.entre(0.12, 0.34), x = Math.cos(a) * d, z = Math.sin(a) * d; B.f.poutre([x, 0.025, z], [x + Math.cos(b) * l, 0.03 + B.r() * 0.05, z + Math.sin(b) * l], 0.018, i % 3 ? PAILLE : PAILLE2); } };
/** Hérisse un volume de vrais brins : chacun part de la surface, tombe avec elle et s'en écarte. profil : comme `tour`. De près seulement. */
function hirsute(B, x, y, z, profil, n, { long = 0.42, e = 0.014, jet = 0.16, tons = [PAILLE, PAILLE2] } = {}) {
  const r = B.r, poids = []; let total = 0;
  for (let i = 0; i < profil.length - 1; i++) { const [r0, h0] = profil[i], [r1, h1] = profil[i + 1]; total += (r0 + r1) * Math.hypot(r1 - r0, h1 - h0); poids.push(total); }
  B.d.seul((m) => {
    for (let k = 0; k < n; k++) {
      const tir = r() * total, i = poids.findIndex((p) => tir <= p), [r0, h0] = profil[i], [r1, h1] = profil[i + 1], t = r(), a = r() * 6.2832, q = r0 + (r1 - r0) * t, c = Math.cos(a), s = Math.sin(a), l = Math.hypot(r1 - r0, h1 - h0) || 1, L = long * r.entre(0.5, 1.25);
      const dq = (r0 - r1) / l * L + jet * r() * L * 2, dh = (h0 - h1) / l * L, w = (r() - 0.5) * L * 0.8, b = e * r.entre(0.7, 1.5), haut = h0 + (h1 - h0) * t, k0 = ton(tons[k % tons.length], r.entre(0.55, 0.9)), k1 = ton(tons[k % tons.length], r.entre(0.95, 1.35));
      const A = [x + c * (q - 0.03), y + haut, z + s * (q - 0.03)], Z = [x + c * (q + dq) - s * w, Math.max(y + 0.01, y + haut + dh), z + s * (q + dq) + c * w];
      m.quad([A[0] + s * b, A[1], A[2] - c * b], [A[0] - s * b, A[1], A[2] + c * b], [Z[0] - s * b * 0.5, Z[1], Z[2] + c * b * 0.5], [Z[0] + s * b * 0.5, Z[1], Z[2] - c * b * 0.5], k0, k0, k1, k1);
    }
  });
}
const gerbe = (B, x, z, h, penche = 0.1) => { B.pose(x, 0, z, B.r() * 6, penche); B.d.tour(0, 0, 0, [[0.26, 0, ton(PAILLE2, 0.8)], [0.13, h * 0.5, PAILLE], [0.15, h * 0.56, PAILLE2], [0.32, h * 0.95, ton(PAILLE, 1.15)], [0, h, PAILLE]], 7, PAILLE); hirsute(B, 0, 0, 0, [[0.27, 0.05], [0.14, h * 0.5]], 60, { long: 0.3, jet: 0.3 }); hirsute(B, 0, 0, 0, [[0.34, h * 1.08], [0.15, h * 0.62]], 130, { long: 0.34, jet: 0.4 }); B.fin(); };

/** Muret de pierres sèches, 2 m le long de x. `ruine` : effondré, on l'enjambe. */
function muret(graine, ruine) {
  const B = new Modele(graine), r = B.r;
  if (!ruine) for (const [rang, y, e] of [[0, -0.1, 0.42], [1, 0.16, 0.36], [2, 0.36, 0.3]]) for (let i = 0, n = 5 + (rang % 2); i < n; i++) for (const s of [-1, 1]) if (rang < 2 || r.chance(0.75)) pierre(B, -1 + (i + 0.5) * 2 / n + r.entre(-0.05, 0.05), y + r.entre(-0.02, 0.03), s * (0.13 - rang * 0.03), e * r.entre(0.85, 1.12), 0.7, false);
  if (ruine) for (let i = 0; i < 13; i++) pierre(B, r.entre(-1, 1), -0.08, r.entre(-0.75, 0.75) * (i % 2 ? 1 : 0.4), r.entre(0.2, 0.42), 0.68, i < 4);
  if (!ruine) { B.g.lointain(m => { for (let i = 0; i < 2; i++) m.boite(-0.5 + i, -0.15, 0, 1.03, 0.74 + r.entre(-0.07, 0.07), 0.5, ton(PIERRES[i], 0.72), { haut: PIERRES[0], dessus: ton(PIERRES[2], 1.05) }); }); }
  return B.fini();
}

const SCENES = {
  epierrement(B) { tas(B, 24, 1.35, 0.85, 0.32, 0.62); for (let i = 0; i < 6; i++) pierre(B, B.r.entre(-2.4, 2.4), -0.05, B.r.entre(-2, 2), B.r.entre(0.14, 0.3)); B.solide(0, 0, 0, 1.9, 0.5, 1.9); },
  cairn(B) { let y = -0.05; for (let i = 0; i < 6; i++) { const e = 0.72 - i * 0.1; pierre(B, B.r.entre(-0.05, 0.05), y, B.r.entre(-0.05, 0.05), e, 0.42); y += e * 0.4; } for (let i = 0; i < 5; i++) pierre(B, Math.cos(i * 1.3) * 0.6, -0.05, Math.sin(i * 1.3) * 0.6, 0.26); B.solide(0, 0, 0, 0.6, 1.2, 0.6); },
  meule(B) { // meule de paille autour de son mât, entamée d'un côté, la fourche plantée
    B.d.tour(0, 0, 0, [[1.35, -0.1, ton(PAILLE2, 0.6)], [1.6, 0.5, ton(PAILLE2, 0.95)], [1.62, 1.3, PAILLE], [1.15, 2.2, ton(PAILLE, 1.08)], [0.35, 2.95, PAILLE], [0.07, 3.1, PAILLE2]], 13, PAILLE, 0.3, 2);
    for (let i = 0; i < 5; i++) { const a = i * 1.35 + 0.8, d = 1.18, h = B.r.entre(0.7, 1.5); B.d.tour(Math.cos(a) * d, -0.1, Math.sin(a) * d, [[0.66, 0, PAILLE2], [0.62, h * 0.55, PAILLE], [0.3, h * 0.92, PAILLE], [0, h, PAILLE]], 8, PAILLE, 0, 2); hirsute(B, Math.cos(a) * d, -0.1, Math.sin(a) * d, [[0.68, 0], [0.64, h * 0.55], [0.32, h * 0.92], [0, h + 0.02]], 260); } // la paille s'est tassée et a coulé par paquets
    hirsute(B, 0, 0, 0, [[1.4, 0], [1.64, 0.5], [1.66, 1.3], [1.19, 2.2], [0.38, 2.95], [0.06, 3.14]], 2600, { long: 0.5 }); hirsute(B, 1.35, 0, 0.9, [[0.95, 0], [0.64, 0.35], [0, 0.58]], 420); baton(B, [0, 2.8, 0], [0.05, 3.75, 0.03], 0.08);
    B.d.tour(1.35, 0, 0.9, [[0.85, -0.05, PAILLE2], [0.6, 0.35, PAILLE], [0, 0.55, ton(PAILLE, 1.1)]], 9, PAILLE); jonchee(B, 3.4, 70);
    baton(B, [1.5, 0.3, 1.3], [2.1, 1.75, 1.9], 0.05, C.boisClair); for (const s of [-0.12, 0, 0.12]) baton(B, [1.5, 0.3, 1.3], [1.32 + s, 0.02, 1.05 - s], 0.03, C.boisClair); B.solide(0, 0, 0, 2.4, 2.4, 2.4); },
  gerbes(B) { for (let i = 0; i < 5; i++) gerbe(B, Math.cos(i * 1.26) * 0.34, Math.sin(i * 1.26) * 0.34, B.r.entre(1, 1.2), 0.16); for (let i = 0; i < 3; i++) { B.pose(1.6 + i * 0.5, 0.16, -0.7 + i * 0.7, i * 0.6, Math.PI / 2 - 0.1); B.d.tour(0, 0, 0, [[0.2, 0, PAILLE2], [0.13, 0.5, PAILLE], [0.25, 1, ton(PAILLE, 1.1)], [0, 1.03, PAILLE]], 7, PAILLE); B.fin(); } E.panier(B, -1.3, 0, 0.8, 0.27, 0.3, C.paille, PAILLE); jonchee(B, 2.6, 45); },
  aire(B) { // aire à battre : cercle dallé, la planche à dépiquer laissée sur l'orge
    B.g.tour(0, -0.12, 0, [[4.9, 0, ton(TERRE, 0.8)], [4.6, 0.17, ton(TERRE, 1.15)], [0, 0.19, ton(TERRE, 1.25)]], 26, TERRE); for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; if (B.r.chance(0.86)) pierre(B, Math.cos(a) * 4.8, -0.12, Math.sin(a) * 4.8, B.r.entre(0.34, 0.55), 0.5, i % 2 === 0); }
    B.d.tour(-0.4, 0.05, 0.3, [[2.5, 0, PAILLE2], [1.7, 0.2, PAILLE], [0, 0.34, ton(PAILLE, 1.1)]], 14, PAILLE); hirsute(B, -0.4, 0.05, 0.3, [[2.9, 0], [1.75, 0.2], [0, 0.36]], 1500, { long: 0.34, jet: 0.05 }); B.pose(1.2, 0.27, 0.6, 0.7, -0.06); for (const s of [-0.3, 0, 0.3]) B.d.boite(s, 0, 0, 0.28, 0.06, 1.7, C.bois, { faces: 'EOSNHB' }); B.d.poutre([-0.45, 0.09, -0.6], [0.45, 0.09, -0.6], 0.08, C.boisSombre); B.fin(); B.pose(0, 0.08, 0); jonchee(B, 4.3, 90); B.fin(); baton(B, [-3.4, 0.1, -1.6], [-1.5, 0.35, -2.4], 0.05, C.boisClair); E.panier(B, 3.2, 0.06, -2, 0.36, 0.3, C.paille, PAILLE); E.sac(B, 3.6, 0.06, -1.1, 1, PAILLE); },
  gourbi(B) { // hutte de branches et de roseaux ; quelqu'un y dort l'été pour garder les champs
    const p = B.d; p.tour(0, 0, 0, [[1.9, -0.1, ton(PAILLE2, 0.5)], [1.85, 0.9, ton(PAILLE2, 0.75)], [1.35, 1.8, ton(PAILLE2, 0.95)], [0.5, 2.5, PAILLE2], [0.12, 2.65, C.bois]], 12, PAILLE2, 0, 2);
    hirsute(B, 0, 0, 0, [[1.93, 0.02], [1.89, 0.9], [1.4, 1.8], [0.54, 2.5], [0.1, 2.72]], 2600, { long: 0.7, e: 0.017, jet: 0.10, tons: [PAILLE2, ton(PAILLE2, 0.72), PAILLE] });
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + 0.2; if (Math.abs(Math.sin(a) - 1) < 0.08) continue; baton(B, [Math.cos(a) * 1.98, 0, Math.sin(a) * 1.98], [Math.cos(a + 0.2) * 0.1, 2.7 + B.r() * 0.4, Math.sin(a + 0.2) * 0.1], 0.055); }
    B.d.quad([-0.45, 0, 1.96], [0.45, 0, 1.96], [0.36, 1.3, 1.78], [-0.36, 1.3, 1.78], C.ombre); baton(B, [-0.5, 0, 2.02], [-0.4, 1.4, 1.8], 0.08); baton(B, [0.5, 0, 2.02], [0.4, 1.4, 1.8], 0.08); baton(B, [-0.5, 1.35, 1.86], [0.5, 1.35, 1.86], 0.07);
    E.jarre(B, 1.35, 0, 2, 0.8); E.tapis(B, -1.2, 0.02, 2.9, 1, 1.6, 0x8f6450, 0xc2b08d, 0.3); B.pose(0.6, 0, 3.9); for (let i = 0; i < 6; i++) pierre(B, Math.cos(i * 1.05) * 0.38, -0.04, Math.sin(i * 1.05) * 0.38, 0.22); B.d.tour(0, 0, 0, [[0.34, 0, CHARBON], [0.2, 0.06, CENDRE], [0, 0.09, CENDRE]], 8, CENDRE); B.fin(); B.t.tissu([-2.2, 1.35, 1.2], [-3.6, 1.3, 1.9], [-3.6, 0.55, 1.95], [-2.2, 0.6, 1.25], 2, 1, 0x4a5a68, 0.05); baton(B, [-3.65, 0, 1.93], [-3.62, 1.4, 1.92], 0.07); B.solide(0, 0, 0, 2.9, 2.2, 2.9); },
  enclos(B) { // parc à chèvres : cercle de pierres couronné d'épines, une claie pour porte
    for (let i = 0; i < 34; i++) { const a = 0.35 + i / 34 * 5.75, x = Math.cos(a) * 4.3, z = Math.sin(a) * 4.3; pierre(B, x, -0.1, z, B.r.entre(0.5, 0.78), 0.72); if (i % 2) pierre(B, x * 1.01, 0.32, z * 1.01, B.r.entre(0.32, 0.5), 0.7, false); for (let k = 0; k < 3; k++) { const b = a + B.r.entre(-0.3, 0.3); B.d.poutre([x, 0.5, z], [x + Math.cos(b) * B.r.entre(-0.5, 0.7), B.r.entre(0.75, 1.15), z + Math.sin(b) * B.r.entre(-0.5, 0.7)], 0.03, ton(ECORCE, B.r.entre(0.7, 1.3))); } }
    B.g.tour(0, -0.08, 0, [[4.1, 0, ton(TERRE, 0.55)], [3.6, 0.11, ton(TERRE, 0.5)], [0, 0.12, ton(TERRE, 0.62)]], 20, TERRE); B.pose(4.4, 0, 0.1, 0.5); for (let i = 0; i < 5; i++) baton(B, [0, 0, -0.7 + i * 0.35], [0, 1.05, -0.7 + i * 0.35], 0.045); for (const y of [0.25, 0.8]) baton(B, [0.03, y, -0.8], [0.03, y, 0.8], 0.04); B.fin(); for (const q of [1.2, 2.4, 3.6, 4.8]) B.solide(Math.cos(q) * 4.3, 0, Math.sin(q) * 4.3, 1.2, 0.42, 1.2); },
  araire(B) { // araire laissé en bout de raie, avec le joug et la cruche
    B.d.poutre([0, 0.12, -0.5], [0, 0.42, 0.5], 0.14, C.bois); B.d.poutre([0, 0.36, 0.3], [0.05, 0.78, 2.7], 0.1, C.boisClair); B.d.poutre([0, 0.2, -0.3], [0.05, 1.05, -0.95], 0.07, C.bois); B.d.poutre([-0.2, 1.02, -0.93], [0.28, 1.04, -0.93], 0.055, C.boisClair); B.d.tour(0, 0.02, -0.62, [[0.1, 0, C.fer], [0.05, 0.16, C.fer]], 5, C.fer); baton(B, [-0.7, 0.62, 2.7], [0.8, 0.86, 2.6], 0.1, C.bois); E.jarre(B, 1.1, 0, 0.3, 0.55); E.panier(B, 1.5, 0, 0.9, 0.22, 0.22, C.paille, PAILLE); for (let i = 0; i < 9; i++) pierre(B, B.r.entre(-0.7, 0.4), -0.04, B.r.entre(-1.8, -0.7), B.r.entre(0.1, 0.24), 0.6, false, TERRE); },
  roue(B) { // la roue est restée, la charrette non
    B.pose(0, 0.16, 0, 0.4, 0.24); const n = 16; for (let i = 0; i < n; i++) { const p = q => { const a = q / n * 6.283; return [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]; }; if (i !== 5 && i !== 6) B.d.poutre(p(i), p(i + 1), 0.09, C.boisSombre); if (i % 2 === 0 && i !== 4) B.d.poutre([0, 0, 0], p(i), 0.045, C.bois); } B.d.tour(0, -0.1, 0, [[0.12, 0, C.bois], [0.1, 0.24, C.boisClair], [0, 0.25, C.bois]], 8, C.bois); B.fin(); B.d.boite(1.2, 0.01, 0.7, 0.22, 0.05, 1.5, C.boisClair, { faces: 'EOSNH' }); baton(B, [-0.9, 0.05, 1], [0.7, 0.12, 1.5], 0.08, C.bois); pierre(B, -0.7, -0.05, -0.3, 0.4); },
  foyer(B) { for (let i = 0; i < 7; i++) pierre(B, Math.cos(i * 0.9) * 0.55, -0.06, Math.sin(i * 0.9) * 0.55, B.r.entre(0.22, 0.34)); B.d.tour(0, 0, 0, [[0.85, 0.005, ton(CENDRE, 0.8)], [0.45, 0.05, CHARBON], [0, 0.1, CENDRE]], 10, CENDRE); for (let i = 0; i < 5; i++) baton(B, [Math.cos(i * 1.4) * 0.12, 0.08, Math.sin(i * 1.4) * 0.12], [Math.cos(i * 1.4) * 0.6, 0.12, Math.sin(i * 1.4) * 0.6], 0.05, CHARBON); B.d.poutre([1.4, 0.16, -0.9], [2.4, 0.2, 0.4], 0.3, ECORCE); for (let i = 0; i < 4; i++) B.f.poutre([0.9 + i * 0.12, 0.03, 0.8], [1.05 + i * 0.1, 0.04, 0.95], 0.025, OS); B.d.tour(-1, 0, 0.6, [[0.05, 0, ton(C.terre, 0.6)], [0.12, 0.07, C.terre], [0.1, 0.07, C.ombre], [0, 0.03, C.ombre]], 18, C.terre); },
  puisard(B) { // puits de champ : margelle basse, corde usée, seau de cuir, auge creusée dans un tronc
    for (let i = 0; i < 11; i++) pierre(B, Math.cos(i * 0.571) * 0.8, -0.05, Math.sin(i * 0.571) * 0.8, 0.5, 0.95); B.g.tour(0, 0.06, 0, [[0.6, 0, CHARBON], [0, 0.01, CHARBON]], 10, CHARBON); for (const s of [-1, 1]) baton(B, [s * 0.95, 0, 0], [s * 0.8, 1.65, 0], 0.11, C.bois); baton(B, [-1, 1.55, 0], [1, 1.6, 0], 0.09, C.boisClair); B.f.poutre([0.1, 1.55, 0], [0.12, 0.2, 0], 0.025, C.paille);
    B.d.tour(0.62, 0.42, 0.5, [[0.1, 0, ton(C.bois, 0.7)], [0.16, 0.2, C.bois], [0.13, 0.2, C.ombre], [0, 0.1, C.ombre]], 18, C.bois); B.pose(1.9, 0, -0.5, 0.3); B.d.boite(0, 0, 0, 0.6, 0.4, 2, C.bois, { haut: C.boisClair }); B.d.quad([-0.2, 0.41, 0.85], [0.2, 0.41, 0.85], [0.2, 0.41, -0.85], [-0.2, 0.41, -0.85], C.eau); B.solide(0, 0, 0, 0.6, 0.4, 2); B.fin(); B.g.tour(1.4, -0.06, 0.2, [[1.9, 0, ton(TERRE, 0.5)], [1.4, 0.075, ton(TERRE, 0.42)], [0, 0.08, ton(TERRE, 0.42)]], 14, TERRE); B.solide(0, 0, 0, 1.6, 0.6, 1.6); },
  ruine(B) { // coin de maison en pisé rendu à la terre
    const mur = (x, z, a, L, h) => { B.pose(x, -0.15, z, a); const n = 7; B.g.seul(m => { for (let i = 0; i < n; i++) { const t = i / (n - 1), H = h * (0.5 + 0.5 * Math.cos(t * 2.4)) * B.r.entre(0.86, 1.05) + 0.3; m.empiler([{ y: 0, lx: L / n * 1.35, lz: 0.68, r: 0.1, c: ton(PISE, 0.62) }, { y: H * 0.5, lx: L / n * 1.3, lz: 0.56, r: 0.1, c: PISE }, { y: H * 0.92, lx: L / n * 1.15, lz: 0.44, r: 0.12, c: ton(PISE, 1.08) }, { y: H, lx: 0.12, lz: 0.12, r: 0.05, c: ton(PISE, 1.15) }], -L / 2 + (i + 0.5) * L / n, 0, 1); } }); B.g.lointain(m => { m.tronc(-L * 0.25, 0, 0, L * 0.55, h, 0.6, 0.7, ton(PISE, 0.7), PISE); m.tronc(L * 0.22, 0, 0, L * 0.5, h * 0.45, 0.6, 0.6, ton(PISE, 0.7), PISE); }); B.solide(-L * 0.22, 0, 0, L * 0.5, h * 0.8, 0.6); B.fin(); };
    mur(1.9, -2, 0, 4.4, 2.5); mur(-0.2, 0.2, -Math.PI / 2 + 0.03, 4.4, 2.3); for (let i = 0; i < 12; i++) pierre(B, B.r.entre(0.2, 4), -0.08, B.r.entre(-1.3, 2.6), B.r.entre(0.2, 0.6), 0.6, i < 5, PISE); B.d.poutre([0.4, 1.4, -1.6], [3, 0.12, 1.2], 0.17, C.boisSombre, C.bois); B.d.poutre([1.4, 0.12, 2], [3.4, 0.2, 0.4], 0.14, C.bois); },
  fagots(B) { for (let q = 0; q < 3; q++) { const y = q === 2 ? 0.42 : 0.16, x = q === 2 ? 0 : q * 0.6 - 0.3; for (let i = 0; i < 9; i++) { const a = i * 0.7, R = 0.17; baton(B, [x + Math.cos(a) * R, y + Math.sin(a) * R, -0.7 + B.r() * 0.2], [x + Math.cos(a + 0.3) * R, y + Math.sin(a + 0.3) * R, 0.7 + B.r() * 0.3], 0.055); } B.d.tour(x, 0, 0, [[0.01, 0, C.paille]], 4, C.paille); } B.d.tour(1.7, -0.05, 0.4, [[0.42, 0, ECORCE], [0.3, 0.16, ECORCE], [0.27, 0.46, ton(ECORCE, 1.1)], [0.25, 0.48, C.boisClair], [0, 0.48, C.boisClair]], 9, ECORCE); baton(B, [1.75, 0.46, 0.35], [2.25, 0.95, 0.2], 0.05, C.boisClair); for (let i = 0; i < 16; i++) { const x = 1.7 + B.r.entre(-0.9, 0.9), z = 0.4 + B.r.entre(-0.9, 0.9); B.f.boite(x, 0.01, z, 0.09, 0.02, 0.05, C.boisClair, { arr: 0 }); } },
  cassee(B) { // la jarre du porteur : elle a roulé, elle s'est ouverte
    B.pose(0, 0.22, 0, 0.6, 1.35); B.d.tour(0, -0.4, 0, [[0.12, 0, ton(C.terre, 0.7)], [0.27, 0.2, C.terre], [0.33, 0.42, C.terre], [0.3, 0.55, ton(C.terre, 0.8)], [0.27, 0.5, C.ombre], [0, 0.2, C.ombre]], 20, C.terre); B.fin(); for (let i = 0; i < 11; i++) { const a = B.r() * 6.28, d = B.r.entre(0.35, 1.2); B.pose(Math.cos(a) * d, 0.02, Math.sin(a) * d, B.r() * 6, B.r.entre(-0.4, 0.4), B.r.entre(-0.3, 0.3)); B.d.boite(0, 0, 0, B.r.entre(0.08, 0.22), 0.025, B.r.entre(0.08, 0.18), ton(C.terre, B.r.entre(0.8, 1.2)), { faces: 'EOSNH', arr: 0 }); B.fin(); } B.g.tour(0.5, -0.03, 0.4, [[0.8, 0, ton(TERRE, 0.55)], [0, 0.045, ton(TERRE, 0.5)]], 11, TERRE); },
  ruches(B) { // ruches : des poteries couchées sur un banc de pierre, bouchées de terre
    for (let i = 0; i < 9; i++) pierre(B, -1.8 + i * 0.45, -0.08, B.r.entre(-0.06, 0.06), 0.55, 0.75, i % 2 === 0); for (let i = 0; i < 6; i++) { B.pose(-1.5 + i * 0.6 + B.r.entre(-0.05, 0.05), 0.55, -0.4, B.r.entre(-0.1, 0.1), Math.PI / 2 + 0.03); B.d.tour(0, 0, 0, [[0, 0, ton(TERRE, 0.8)], [0.2, 0.01, TERRE], [0.21, 0.4, i % 2 ? C.terre : C.brique], [0.19, 0.85, ton(C.terre, 1.15)], [0.16, 0.86, TERRE], [0, 0.85, ton(TERRE, 0.7)]], 20, C.terre); B.fin(); } for (let i = 0; i < 3; i++) pierre(B, -1.2 + i * 1.1, 0.74, 0, 0.25, 0.5, false); E.panier(B, 2.2, 0, 0.5, 0.25, 0.3, C.paille, C.paille); B.solide(0, 0, 0, 3.8, 0.9, 0.7); },
  epouvantail(B) { baton(B, [0, 0, 0], [0.06, 1.95, 0], 0.07); baton(B, [-0.75, 1.42, 0.03], [0.8, 1.5, 0], 0.055); B.t.tissu([-0.62, 1.5, 0.05], [0.66, 1.56, 0.03], [0.4, 0.5, 0.1], [-0.36, 0.55, 0.12], 4, 3, 0x7c6048, 0.02, (u, v) => v * 0.5, 0.06); B.d.tour(0.06, 1.72, 0, [[0.05, 0, PAILLE2], [0.14, 0.1, PAILLE], [0.12, 0.25, PAILLE], [0, 0.32, PAILLE2]], 8, PAILLE); B.d.tour(0.06, 1.95, 0, [[0.3, 0, PAILLE2], [0.13, 0.05, PAILLE], [0.1, 0.17, PAILLE], [0, 0.19, PAILLE]], 10, PAILLE); },
  antique(B) { // deux tambours de colonne et un chapiteau que personne n'a eu la force d'emporter
    const M = de(0xcfc4ac, 'pierre_lisse'); B.pose(0, 0.44, 0, 0.5, Math.PI / 2 - 0.05); B.g.tour(0, -1.1, 0, [[0, 0, M], [0.5, 0.01, ton(M, 0.9)], [0.52, 0.1, M], [0.48, 2.1, M], [0.45, 2.15, ton(M, 0.9)], [0, 2.16, M]], 16, M); B.fin(); B.pose(1.8, -0.12, 0.9, 0.2, 0.1); B.g.tour(0, 0, 0, [[0.52, 0, ton(M, 0.7)], [0.5, 0.95, M], [0.46, 1, M], [0, 1.01, ton(M, 1.05)]], 16, M); B.fin(); B.pose(-1.4, -0.1, 1.2, 0.9, 0.35); B.g.tronc(0, 0, 0, 0.6, 0.45, 0.6, 1.45, ton(M, 0.75), M); B.g.boite(0, 0.45, 0, 0.98, 0.14, 0.98, M); B.fin(); B.solide(0, 0, 0, 1.2, 0.9, 1.8); B.solide(1.8, 0, 0.9, 0.9, 0.9, 0.9); for (let i = 0; i < 6; i++) pierre(B, B.r.entre(-2.4, 2.6), -0.05, B.r.entre(-1.5, 2.2), B.r.entre(0.15, 0.4), 0.55, false, M); },
  ossements(B) { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const z = -0.7 + i * 0.2, h = 0.5 - Math.abs(i - 2.5) * 0.06; B.d.poutre([0, 0.09, z], [s * 0.3, 0.07 + h * 0.6, z + 0.03], 0.035, OS); B.d.poutre([s * 0.3, 0.07 + h * 0.6, z + 0.03], [s * 0.17, h, z + 0.06], 0.026, OS); } for (let i = 0; i < 10; i++) B.d.tour(0, 0.02, -0.9 + i * 0.2, [[0.05, 0, OS], [0.055, 0.09, OS], [0, 0.13, OS]], 6, OS); B.pose(0.25, 0.02, 1.45, 0.7, 0.2); B.d.tour(0, 0, 0, [[0.09, 0, OS], [0.13, 0.12, OS], [0.08, 0.24, OS], [0, 0.26, OS]], 8, OS); B.d.tronc(0, 0.02, 0.24, 0.15, 0.14, 0.34, 0.7, ton(OS, 0.85), OS); for (const s of [-1, 1]) B.f.tour(s * 0.09, 0.12, 0.1, [[0.035, 0, CHARBON], [0, 0.03, CHARBON]], 5, CHARBON); B.fin(); baton(B, [0.8, 0.03, -0.3], [1.15, 0.04, 0.1], 0.045, OS); },
  guet(B) { // plateforme de guet des vergers : quatre perches, un toit de palmes, une échelle
    for (const x of [-0.95, 0.95]) for (const z of [-0.8, 0.8]) baton(B, [x * 1.12, 0, z * 1.12], [x * 0.95, 3.7, z * 0.95], 0.11, C.bois); for (let i = 0; i < 8; i++) baton(B, [-1.1, 2.1, -0.85 + i * 0.24], [1.1, 2.12, -0.85 + i * 0.24], 0.085, C.boisClair); for (let i = 0; i < 9; i++) B.d.boite(-1.3 + i * 0.32, 3.68 + (i % 2) * 0.05, 0, 0.36, 0.08, 2.4, ton(PAILLE2, 0.75 + (i % 3) * 0.14), { faces: 'EOSNHB' }); for (const s of [-0.22, 0.22]) baton(B, [s, 0, 1.75], [s, 2.35, 0.92], 0.06, C.boisClair); for (let i = 0; i < 6; i++) baton(B, [-0.26, 0.3 + i * 0.34, 1.64 - i * 0.12], [0.26, 0.3 + i * 0.34, 1.64 - i * 0.12], 0.045, C.boisClair); E.tapis(B, 0.2, 2.2, 0, 0.8, 1.4, 0x6e413c, 0xc2b08d, 0.1); E.jarre(B, -0.75, 2.17, -0.5, 0.5); B.t.tissu([-1, 3, -0.86], [0.3, 3.02, -0.86], [0.3, 2.3, -0.86], [-1, 2.35, -0.86], 3, 1, 0xa18457, 0, (u, v) => v * 0.6, 0.04); },
  cueillette(B) { // échelle à trois pieds, toile et paniers sous l'olivier
    baton(B, [-0.35, 0, 0.7], [-0.04, 2.9, 0], 0.06, C.boisClair); baton(B, [0.35, 0, 0.7], [0.04, 2.9, 0], 0.06, C.boisClair); baton(B, [0, 0, -1], [0, 2.95, 0], 0.06, C.bois); for (let i = 0; i < 7; i++) { const t = (i + 1) / 8.5; baton(B, [-0.35 + t * 0.31, t * 2.9, 0.7 - t * 0.7], [0.35 - t * 0.31, t * 2.9, 0.7 - t * 0.7], 0.045, C.boisClair); } B.d.quad([-2.3, 0.03, 1.2], [-0.5, 0.05, 1.5], [-0.3, 0.04, -0.6], [-2.1, 0.03, -0.8], C.sable); for (let i = 0; i < 26; i++) B.f.tour(B.r.entre(-1.9, -0.7), 0.05, B.r.entre(-0.4, 1), [[0.018, 0, 0x3f4a2a], [0, 0.03, 0x4b5630]], 4, 0x3f4a2a); E.panier(B, 0.9, 0, 0.9, 0.32, 0.36, C.paille, 0x4b5630); E.panier(B, 1.4, 0, 0.3, 0.26, 0.3, C.paille, C.olive); baton(B, [-2.4, 0.03, 0.4], [-0.6, 0.06, 1.9], 0.035, C.boisClair); },
  chadouf(B) { // balancier de jardin : un pieu fourchu, une perche, une pierre en contrepoids
    B.d.poutre([-0.35, 0, 0], [0, 2.3, 0], 0.15, C.bois); B.d.poutre([0.35, 0, 0], [0, 2.3, 0], 0.15, C.bois); B.d.poutre([0, 1.35, -2], [0, 3.9, 3.2], 0.1, C.boisClair, C.bois); pierre(B, 0, 0.95, -1.95, 0.55, 0.8); B.f.poutre([0, 3.88, 3.16], [0, 0.75, 3.1], 0.022, C.paille); B.d.tour(0, 0.4, 3.1, [[0.12, 0, ton(C.bois, 0.7)], [0.18, 0.28, C.bois], [0.15, 0.27, C.ombre], [0, 0.15, C.ombre]], 20, C.bois); B.g.tour(0, -0.1, 3.1, [[1.2, 0, ton(TERRE, 0.6)], [1.05, 0.28, ton(TERRE, 0.9)], [0.75, 0.24, ton(TERRE, 0.6)], [0.7, 0.12, C.eau], [0, 0.12, C.eau]], 14, TERRE); },
  borne(B) { B.pose(0, -0.15, 0, 0.3, 0.12, 0.09); B.g.tour(0, 0, 0, [[0.27, 0, ton(PIERRES[2], 0.7)], [0.25, 1.2, PIERRES[2]], [0.17, 1.42, PIERRES[2]], [0, 1.46, PIERRES[2]]], 9, PIERRES[2]); B.fin(); for (let i = 0; i < 5; i++) pierre(B, Math.cos(i * 1.3) * 0.45, -0.05, Math.sin(i * 1.3) * 0.45, 0.24); B.solide(0, 0, 0, 0.4, 1.2, 0.4); },
  barque(B) { // barque retournée sur la vase, un flanc ouvert, filet sec
    B.pose(0, 0.02, 0, 0.3, 0, 0.12); for (let i = 0; i < 9; i++) { const f = q => { const s = Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, q / 9))); return [0.78 * s ** 0.6, -2.4 + q / 9 * 4.8, 0.62 * s ** 0.45]; }, a = f(i), b = f(i + 1); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { if (s > 0 && (i === 5 || i === 6) && k < 2) continue; const P = ([l, z, h], t) => [s * l * Math.cos(t * 1.4), h * Math.sin(t * 1.4) , z], t0 = k / 4, t1 = (k + 1) / 4; B.d.quad(...(s > 0 ? [P(b, t0), P(a, t0), P(a, t1), P(b, t1)] : [P(a, t0), P(b, t0), P(b, t1), P(a, t1)]), k === 0 ? C.bleu : ton(C.boisClair, 0.75 + (k % 2) * 0.15)); } } B.d.poutre([0, 0.6, -2.2], [0, 0.6, 2.2], 0.09, C.boisSombre); B.fin(); for (let i = 0; i < 4; i++) baton(B, [2 + i * 0.5, 0, -0.6], [2 + i * 0.5, 1.1, -0.5], 0.05); B.t.tissu([2, 1.05, -0.5], [3.5, 1.05, -0.5], [3.6, 0.1, 0.2], [2, 0.12, 0.1], 5, 3, 0x7b9a92, 0.12, null, 0.05); B.solide(0, 0, 0, 1.3, 0.5, 4.2); },
  charrette(B) { E.charrette(B, 0, 0, 0.3, B.r); pierre(B, 0.75, -0.04, 1, 0.3); jonchee(B, 2, 20); },
};

/** Tous les modèles : { nom: { pres, loin, boites } }. */
export function lesModeles() {
  const s = { muretA: muret(11, false), muretB: muret(27, false), eboule: muret(5, true) }; let g = 100;
  for (const nom in SCENES) { const B = new Modele(g++); SCENES[nom](B); s[nom] = B.fini(); }
  return s;
}
