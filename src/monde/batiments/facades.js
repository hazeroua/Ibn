/**
 * Vie des murs : tout pan qui donne sur une rue et reste nu reçoit, tous les deux mètres environ, ce que les gens et le
 * temps y ont mis. Bancs, niches à lampe, soupiraux, portes murées, plâtre tombé, câpriers, contreforts, réserves de bois…
 * Puis les lampes qui manquent pour s'orienter la nuit, et la vie des terrasses hors du parcours des toits.
 *
 * Ce module a son propre hasard : il ne change rien au plan de la ville. À appeler quand tout le reste est posé.
 */
import { boutPoutre, gargouille } from './charpente.js';
import { C, alea, de, melange, ton } from './outils.js';
import { EMPRISES, PARCOURS, PIGEONNIER, RUES, TERRASSES, dansRect } from './plan.js';
import { accident, plaque as tomber, reprise, tache, unique } from './accidents.js';
import * as E from './elements.js';

const BRIQUE = de(0x9a6a4c, 'pierre'), SUIE = de(0x3b3029, 'chaux_lisse'), PLATRE = [0xd9c8a6, 0xcdb48c, 0xe0d3b8, 0xc4a277], ECORCE = de(0x6d5a47, 'ecorce');
/** Salissure à bord fondu ; refusée si une pareille se voit déjà d'ici (accidents.js). */
const plaque = (B, r, x, y, rx, ry, z, coul, _d, bord = ton(coul, 1.2)) => tache(B, r, 'usure', x, y, rx, ry, z, coul, { bord });
/** Un feu de lampe noircit le mur au-dessus de lui : une ombre brune qui s'efface, jamais un trait noir. */
const suie = (B, r, x, y, k, mur) => tache(B, r, 'suie', x + r.entre(-0.03, 0.03), y + k * 0.7, k * r.entre(0.55, 0.9), k, 0.007, melange(SUIE, mur, 0.5), { bord: ton(mur, 0.9), dents: 0.2 });

/** Chaque habillage : [largeur min, largeur max, dessin(B, r, x, l, o)]. o : { h, large, mur }. */
const HABITS = {
  banc: [1.5, 2.5, (B, r, x, l, o) => { // banc maçonné, creusé par ceux qui s'y assoient
    const c = r.parmi([o.mur, C.pierreClaire, C.chaux]); B.g.boite(x, 0, 0.24, l, 0.44, 0.48, ton(c, 0.66), { haut: ton(c, 0.95), dessus: ton(c, 0.92), arr: 0.09 }); B.solide(x, 0, 0.24, l, 0.44, 0.48); plaque(B, r, x, 1.0, l * 0.42, 0.34, 0.012, ton(o.mur, 0.6), 0.4, ton(o.mur, 0.82));
    if (r.chance(0.45)) B.d.boite(x + r.entre(-0.3, 0.3), 0.44, 0.26, l * 0.55, 0.025, 0.42, r.parmi([C.paille, 0x8f6450, 0x64786c]), { faces: 'EOSH', arr: 0 }); if (r.chance(0.3)) E.jarre(B, x + l * 0.36, 0.44, 0.22, 0.34, C.terre); }],
  niche: [0.7, 1, (B, r, x, l, o, v) => { // niche à lampe : cintrée, carrée, étroite, double ou simple trou
    const y = r.entre(1.2, 1.7), k = r.entre(0.85, 1.15), P = ton(C.pierreClaire, r.entre(0.8, 1)); suie(B, r, x, y + 0.36 * k, r.entre(0.2, 0.42), o.mur);
    const trou = (X, l0, h0) => { if (!E.niche(B, X, y, l0, h0 + l0 / 2, o.mur)) E.fondArc(B.d, X, y, l0, h0, 0.025, C.ombre); }, carre = (X, l0, h0) => E.niche(B, X, y, l0, h0, o.mur, { cintre: false }) || B.d.quad([X - l0 / 2, y, 0.025], [X + l0 / 2, y, 0.025], [X + l0 / 2, y + h0, 0.025], [X - l0 / 2, y + h0, 0.025], C.ombre);
    if (v === 0) { trou(x, 0.42 * k, 0.3); E.bandeau(B.d, { x, hn: y + 0.3, R: 0.21 * k, S: 0.21 * k + 0.09, z: 0.02, ep: 0.05, blocs: 7, brise: 1, coul: i => ton(P, 0.92 + (i % 2) * 0.1) }); for (const s of [-1, 1]) B.d.boite(x + s * (0.21 * k + 0.045), y, 0.045, 0.09, 0.3, 0.09, ton(P, 0.92)); } else if (v === 1) { carre(x, 0.36 * k, 0.4); B.d.boite(x + 0.02, y + 0.4, 0.05, 0.56, 0.08, 0.12, C.bois); } else if (v === 2) trou(x, 0.2, 0.42 * k); else if (v === 3) { trou(x - 0.17, 0.24, 0.2); trou(x + 0.17, 0.24, 0.2); B.d.boite(x, y - 0.02, 0.05, 0.08, 0.36, 0.1, P); } else {
      if(!E.niche(B,x,y,.31,.41,o.mur,{prof:.092,fond:ton(o.mur,.3)}))
        E.fondArc(B.d,x,y,.31,.255,.025,C.ombre);
      E.bandeau(B.d,{x,hn:y+.255,R:.155,S:.224,z:.015,ep:.065,blocs:7,brise:1,
        coul:i=>ton(P,.93+.06*Math.cos(i*9))});
      for(const s of [-1,1]) {
        B.d.boite(x+s*.19,y,.044,.069,.258,.086,P,{arr:.014,plein:true});
        B.d.boite(x+s*.166,y-.105,.062,.071,.053,.117,P,{arr:.014,plein:true});
      }
    }
    if (v !== 2) B.d.boite(x, y - 0.06, 0.09, v === 3 ? 0.74 : 0.56 * k, 0.06, 0.18, v === 1 ? C.bois : P); const X = v === 3 ? x + 0.17 : x;
    // Réservoir bas, galerie ajourée et chapeau de la lampe à huile.
    if(v!==4){
      B.d.tour(X,y,.091,[[0,0],[.052,0],[.073,.022],[.047,.048],[0,.041,C.ombre]],9,C.terre);
      B.d.seul(m=>m.cylindre(X+.039,y+.043,.12,.005,.017,5,C.boisSombre));
    } else {
    B.d.lointain(m=>m.tour(X,y,.085,[[.064,0],[.071,.13],[0,.184]],6,C.laiton));
    B.d.seul(m=>{
      const z=.086,cuivre=ton(C.cuivre,.79),verre=de(0xffcd74,'oeil');
      m.tour(X,y,z,[[0,0],[.065,0],[.078,.014],[.074,.039],[.055,.052],
        [.057,.136],[.081,.148],[.078,.159],[.047,.18],[.022,.186],[.019,.201],[0,.202]],14,cuivre);
      m.tour(X,y,z,[[.056,.045],[.063,.055],[.063,.132],[.057,.139]],12,verre);
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        m.cylindre(X+.063*Math.cos(a),y+.042,z+.063*Math.sin(a),.005,.101,5,C.laiton);
      }
      for(let j=0;j<10;j++){
        const anse=a=>[X+.027*Math.cos(a),y+.224+.027*Math.sin(a),z];
        m.poutre(anse(j*Math.PI/5),anse((j+1)*Math.PI/5),.008,C.laiton);
      }
    });
    }
    B.lampe(X, y + 0.25, 0.45, 1.5); }],
  tombe: [1.4, 3, (B, r, x, l, o) => { const ry = r.entre(0.45, 1.05); tomber(B, r, x, r.entre(ry * 0.8, 1.9), l * r.entre(0.36, 0.5), ry, o.mur); }], // grand pan d'enduit à terre
  repare: [1.2, 2.4, (B, r, x, l, o) => { const y = r.entre(1, 2.2); if (reprise(B, r, x, y, l * 0.5, o.mur, o.h) && r.chance(0.4)) reprise(B, r, x + l * 0.3, y + 0.5, l * 0.24, o.mur, o.h); }],
  lucarne: [0.8, 1.1, (B, r, x, l, o) => { const y = r.entre(1.55, 2.1); E.fenetre(B, x, y, { l: r.entre(0.42, 0.6), h: r.entre(0.5, 0.75), coul: r.parmi([C.bleu, C.vertPorte, C.bois, C.boisClair]), allumee: r.chance(0.45) }); if (r.chance(0.35)) E.auvent(B, x, y + 0.95, 1.1, 0.5, r.parmi([C.grenat, C.bleu, C.terre]), C.blanc, r); }],
  volet: [1, 1.3, (B, r, x) => { const y = r.entre(1.4, 1.8), c = r.parmi([C.bleu, C.vertPorte, C.boisClair]); E.fenetre(B, x, y, { l: 0.66, h: 0.9, coul: c, genre: 'volets' }); }],
  soupirail: [0.8, 1.1, (B, r, x, l, o) => { E.niche(B, x, 0.16, 0.58, 0.34, ton(o.mur, 0.7), { cintre: false, prof: 0.3 }) || B.d.quad([x - 0.3, 0.14, 0.05], [x + 0.3, 0.14, 0.05], [x + 0.3, 0.5, 0.05], [x - 0.3, 0.5, 0.05], C.ombre); B.d.boite(x, 0.5, 0.06, 0.8, 0.12, 0.13, C.pierreClaire); for (let i = 0; i < 4; i++) B.f.poutre([x - 0.21 + i * 0.14, 0.14, 0.08], [x - 0.21 + i * 0.14, 0.5, 0.08], 0.028, C.fer); plaque(B, r, x, 0.85, 0.34, 0.35, 0.012, SUIE, 0.5, ton(PLATRE[3], 0.6)); }],
  contrefort: [0.8, 1.1, (B, r, x, l, o) => { const h = Math.min(o.h - 0.6, r.entre(1.9, 3)); B.g.tronc(x, -0.05, 0.16, l * 0.85, h, 0.62, 0.45, ton(o.mur, 0.6), ton(o.mur, 1.02)); B.solide(x, 0, 0.16, l * 0.8, h * 0.8, 0.5); }],
  poutres: [1.8, 3, (B, r, x, l, o) => { // bouts de poutres du plancher ; on y pend ce qu'on ne veut pas laisser aux chats
    const y = Math.min(o.h - 0.4, r.entre(2.6, 3.1)), n = Math.max(3, Math.round(l / 0.62)); for (let i = 0; i < n; i++) boutPoutre(B, x - l / 2 + (i + 0.5) * l / n, y, 0.14 + r.entre(0.24, 0.42) / 2, 0.13, o.mur); const k = r.entier(0, 2), X = x - l / 2 + 1.5 * l / n;
    if (k === 0) for (let i = 0; i < 9; i++) B.f.tour(X + (i % 3 - 1) * 0.045, y - 0.22 - i * 0.055, 0.28, [[0, -0.035, 0x8a5a3a], [0.036, 0, 0xb98a5a], [0, 0.045, 0xd0b080]], 5, 0xb98a5a); else if (k === 1) { B.f.poutre([X, y, 0.28], [X, y - 0.5, 0.28], 0.02, C.paille); E.panier(B, X, y - 0.85, 0.28, 0.2, 0.28, C.paille, C.olive); } else { for (let i = 0; i < 7; i++) B.f.poutre([X + (i - 3) * 0.02, y - 0.05, 0.28], [X + (i - 3) * 0.055, y - 0.62, 0.28], 0.022, i % 2 ? 0x7c8450 : 0x9a8a50); } }],
  caprier: [0.9, 1.4, (B, r, x, l, o) => { // câprier ou lierre sorti d'une fissure
    const y = Math.min(o.h - 0.5, r.entre(2.1, 3.6)); let X = x, Y = y + 0.1; for (let i = 0; i < 7; i++) { const u = X + r.entre(-0.14, 0.14), v = Y - r.entre(0.2, 0.38); if (v < 0.3) break; B.d.poutre([X, Y, 0.004], [u, v, 0.004], 0.022, SUIE); X = u; Y = v; } { // de petites touffes serrées : agrandies, les feuilles rondes du câprier passaient pour des raquettes de figuier de Barbarie
      const lierre = !r.chance(0.7), k = r.entre(0.7, 1.15); if (lierre) B.planter('lierre', x, y + 0.12, 0.02, k, 0, [0.9, 1, 0.85]); else for (const [u, v, e] of [[0, 0.12, 0.42], [-0.2, -0.12, 0.34], [0.17, -0.2, 0.36], [-0.05, -0.42, 0.3], [0.1, 0.32, 0.26]]) B.planter('caprier', x + u * k, y + v * k, 0.02, e * k, u, [0.9, 1, 0.85]); if (r.chance(0.35)) B.planter('lierre', x + 0.35, y + 0.4, 0.02, r.entre(0.35, 0.55), 0.1, [0.95, 1, 0.8]); } }],
  treille: [2.4, 4, (B, r, x, l, o) => { // vieux cep au pied du mur, treille au-dessus de la porte
    const y = Math.min(o.h - 0.5, 2.75), p = o.large > 3.5 ? 1.35 : 0.8, a = x - l / 2 + 0.25; B.d.poutre([a, 0, 0.16], [a + 0.12, 1.1, 0.1], 0.13, ECORCE); B.d.poutre([a + 0.12, 1.1, 0.1], [a - 0.02, 2.1, 0.14], 0.1, ECORCE); B.d.poutre([a - 0.02, 2.1, 0.14], [a + 0.3, y, 0.4], 0.07, ECORCE);
    for (const t of [0.25, 0.95]) B.d.poutre([x - l / 2, y, p * t], [x + l / 2, y + 0.03, p * t], 0.06, C.boisClair); for (let i = 0; i <= Math.round(l / 0.6); i++) B.d.poutre([x - l / 2 + i * 0.6, y - 0.03, 0], [x - l / 2 + i * 0.6, y + 0.05, p + 0.12], 0.045, C.bois); for (const s of [-1, 1]) B.d.poutre([x + s * l * 0.46, y - 0.75, 0.02], [x + s * l * 0.46, y - 0.02, p * 0.9], 0.06, C.bois);
    for (let i = 0; i < l * 3.4; i++) { const X = x + r.entre(-0.5, 0.5) * l, Z = r() * p; B.planter('lierre', X, y + 0.24, Z, r.entre(0.4, 0.75), r() * 6, [1.05, 1.05, 0.7]); if (i % 4 === 0) B.f.tour(X, y - 0.24, Z, [[0, -0.09, 0x3a2a40], [0.05, 0, 0x4a3350], [0.06, 0.08, 0x54405a], [0, 0.13, 0x6a7a48]], 6, 0x4a3350); } }],
  etagere: [0.8, 1.7, (B, r, x, l, o, v) => { // cinq étagères : pots, planche double, niche de bois, panier et cruche, planche penchée
    const y = r.entre(1.4, 1.95), pots = (Y, n, t) => { for (let i = 0; i < n; i++) if (r.chance(0.8)) { const X = x - l / 2 + (i + r.entre(0.35, 0.65)) * l / n; if (r.chance(0.25)) B.planter('touffe', X, Y + 0.1, 0.14, 0.2, r() * 6, [0.9, 1.05, 0.7]); E.jarre(B, X, Y, 0.14, r.entre(0.6, 1.15) * t, r.parmi([C.terre, C.brique, C.turquoise, C.sable])); } }, planche = (Y, L, dy = 0) => { B.d.poutre([x - L / 2, Y - dy, 0.13], [x + L / 2, Y + dy, 0.13], 0.05, C.boisClair); B.d.boite(x, Y - Math.abs(dy) * 0.4, 0.13, L * 0.98, 0.035, 0.24, ton(C.boisClair, r.entre(0.75, 1.05)), { faces: 'EOSHB' }); for (const s of [-1, 1]) B.d.poutre([x + s * L * 0.36, Y - 0.24, 0.01], [x + s * L * 0.36, Y, 0.19], 0.035, C.bois); };
    if (v === 0) { planche(y, l); pots(y + 0.04, Math.round(l / 0.3), 0.27); } else if (v === 1) { planche(y - 0.15, l * 0.8); planche(y + 0.32, l * 0.6); pots(y - 0.11, 3, 0.24); pots(y + 0.36, 2, 0.2); } else if (v === 2) { B.d.boite(x, y - 0.1, 0.12, 0.7, 0.6, 0.24, C.bois, { faces: 'EOHB' }); B.d.quad([x - 0.33, y - 0.08, 0.02], [x + 0.33, y - 0.08, 0.02], [x + 0.33, y + 0.48, 0.02], [x - 0.33, y + 0.48, 0.02], C.boisSombre); B.d.boite(x, y + 0.18, 0.12, 0.66, 0.03, 0.22, C.bois); E.jarre(B, x - 0.15, y + 0.21, 0.13, 0.22, C.turquoise); E.jarre(B, x + 0.12, y - 0.08, 0.13, 0.2, C.terre); } else if (v === 3) { planche(y, 0.6); E.panier(B, x - 0.12, y + 0.04, 0.14, 0.15, 0.18, C.paille, C.olive); E.jarre(B, x + 0.18, y + 0.04, 0.14, 0.3, C.brique); } else { planche(y, l, 0.05); E.jarre(B, x + l * 0.3, y + 0.05, 0.14, 0.34, C.sable); } }],
  tenture: [1.1, 1.7, (B, r, x, l) => { const y = r.entre(2.2, 2.7), h = r.entre(1.1, 1.6), c = r.parmi(E.COULEURS_TISSUS), k = r.parmi(E.COULEURS_TISSUS); B.d.poutre([x - l / 2 - 0.1, y + 0.03, 0.12], [x + l / 2 + 0.1, y, 0.12], 0.045, C.boisClair); B.t.tissu([x - l / 2, y, 0.13], [x + l / 2, y, 0.13], [x + l / 2, y - h, 0.1], [x - l / 2, y - h, 0.1], 1, 7, (i, j) => (j === 1 || j === 5 ? k : c), 0, (u, v) => v * 0.12, 0.03); }],
  muree: [1.4, 1.9, (B, r, x, l, o) => { // ancienne porte, murée quand la famille s'est partagée
    const R = 0.55, h = 1.6; E.fondArc(B.d, x, 0, R * 2, h, 0.02, ton(BRIQUE, 0.75)); E.bandeau(B.d, { x, hn: h, R, S: R + 0.2, z: 0.02, ep: 0.05, blocs: 9, brise: 1, coul: i => ton(C.pierre, 0.75 + (i * 5 % 3) * 0.08) }); for (const s of [-1, 1]) B.d.boite(x + s * (R + 0.1), 0, 0.045, 0.2, h, 0.09, ton(C.pierre, 0.7), { faces: 'EOS' });
    for (let j = 0; j < 11; j++) for (let i = 0; i < 4; i++) if (r.chance(0.7)) B.f.boite(x - R + 0.16 + i * 0.27 + (j % 2) * 0.1, 0.06 + j * 0.15, 0.03, 0.24, 0.1, 0.04, ton(BRIQUE, r.entre(0.7, 1.05)), { faces: 'EOSH', arr: 0.012 }); plaque(B, r, x + 0.1, 0.9, 0.42, 0.55, 0.055, ton(o.mur, 0.85), 0.4); }],
  poterne: [1.5, 2, (B, r, x, l, o) => { const h = r.entre(1.5, 1.8); E.porte(B, x, r, { l: r.entre(0.85, 1.05), h, cadre: r.parmi([C.pierre, C.brique, C.chaux]) }); B.g.boite(x, -0.02, 0.42, 1.25, 0.1, 0.42, ton(C.pierre, 0.75), { dessus: ton(C.pierre, 0.9), arr: 0.04 }); if (r.chance(0.5)) E.lanterne(B, x + (r.chance(0.5) ? 0.85 : -0.85), 2.15); }],
  echelle: [0.8, 1, (B, r, x, l, o) => { const h = Math.min(o.h * 0.8, 3.3), c = C.boisClair, i0 = r.entre(-0.15, 0.15); for (const s of [-0.21, 0.21]) B.d.poutre([x + s, 0, 0.6], [x + s * 0.85 + i0, h, 0.05], 0.055, c); for (let i = 1; i < h / 0.34; i++) { const t = i * 0.34 / h; B.d.poutre([x - 0.23 + i0 * t, t * h, 0.6 - 0.55 * t], [x + 0.23 + i0 * t, t * h, 0.6 - 0.55 * t], 0.04, i % 5 ? c : ton(c, 0.6)); } }],
  bucher: [1.3, 2.2, (B, r, x, l) => { const n = Math.round(l / 0.15); for (let j = 0; j < 5; j++) for (let i = 0; i < n - j; i++) { const X = x - l / 2 + (i + 0.5 + j * 0.5) * l / n; B.d.poutre([X, 0.07 + j * 0.125, 0.02], [X + r.entre(-0.03, 0.03), 0.07 + j * 0.125, r.entre(0.36, 0.52)], r.entre(0.1, 0.15), ton(ECORCE, r.entre(0.7, 1.1)), C.boisClair); } B.solide(x, 0, 0.24, l, 0.6, 0.45); }],
  gouttiere: [0.6, 0.9, (B, r, x, l, o) => { // gargouille de terre cuite, sa longue coulure, la jarre qui attend la pluie
    const y = o.h - 0.25; gargouille(B, x, y); plaque(B, r, x, y * 0.5, 0.16, y * 0.5, 0.012, ton(o.mur, 0.5), 0.5, ton(o.mur, 0.72)); plaque(B, r, x, 0.35, 0.42, 0.4, 0.014, ton(de(0x6d7350, 'chaux_lisse'), 0.7), 0.5, ton(o.mur, 0.7)); if (r.chance(0.6)) { E.jarre(B, x, 0, 0.42, r.entre(0.75, 1), C.terre); B.solide(x, 0, 0.42, 0.5, 0.7, 0.5); } }],
  outils: [0.9, 1.4, (B, r, x) => { B.d.poutre([x - 0.2, 0, 0.3], [x - 0.12, 1.45, 0.04], 0.035, C.boisClair); B.d.tour(x - 0.2, 0, 0.3, [[0.13, 0, C.paille], [0.05, 0.3, C.paille], [0, 0.32, C.paille]], 7, C.paille); B.d.poutre([x + 0.22, 0, 0.36], [x + 0.18, 1.7, 0.04], 0.04, C.bois); B.d.poutre([x + 0.3, 0.02, 0.36], [x + 0.1, 0.04, 0.4], 0.05, C.fer); B.f.poutre([x, 1.75, 0.02], [x, 1.75, 0.1], 0.035, C.fer); for (let i = 0; i < 8; i++) { const a = i * 0.785, b = a + 0.785; B.f.poutre([x + Math.sin(a) * 0.17, 1.55 + Math.cos(a) * 0.2, 0.08], [x + Math.sin(b) * 0.17, 1.55 + Math.cos(b) * 0.2, 0.08], 0.03, C.paille); } E.panier(B, x + 0.02, 0, 0.3, 0.17, 0.2, C.paille, C.ombre); }],
  anneau: [0.7, 1, (B, r, x, l, o, v) => { // anneau à bêtes : nu, à longe, à licol pendu, ou barre de bois
    const y = r.entre(1.1, 1.4); if (v === 3) { for (const s of [-1, 1]) B.d.poutre([x + s * 0.34, y, 0], [x + s * 0.34, y, 0.14], 0.05, C.fer); B.d.poutre([x - 0.44, y, 0.14], [x + 0.44, y + 0.02, 0.14], 0.05, C.bois); } else { B.d.poutre([x, y, 0], [x, y, 0.09], 0.045, C.fer); for (let i = 0; i < 8; i++) { const a = i * 0.785, b = a + 0.785, R = v === 0 ? 0.1 : 0.08; B.f.poutre([x + Math.sin(a) * R, y - R + Math.cos(a) * R, 0.09], [x + Math.sin(b) * R, y - R + Math.cos(b) * R, 0.09], 0.022, C.fer); } }
    const corde = (P) => { for (let i = 1; i < P.length; i++) B.f.poutre(P[i - 1], P[i], 0.022, C.paille); }; if (v === 1) corde([[x, y - 0.16, 0.1], [x + 0.13, 0.5, 0.12], [x + 0.3, 0.02, 0.3], [x + 0.6, 0.015, 0.36]]); if (v === 2) corde([[x, y - 0.16, 0.1], [x - 0.12, y - 0.45, 0.08], [x + 0.02, y - 0.62, 0.08], [x + 0.14, y - 0.42, 0.08], [x, y - 0.16, 0.1]]);
    plaque(B, r, x, y - 0.35, 0.45, 0.4, 0.006, ton(o.mur, 0.72), 0, ton(o.mur, 0.92)); }],
};
const NOMS = Object.keys(HABITS), LOURDS = /banc|contrefort|poterne|echelle|bucher|treille|outils|gouttiere/;
/** Bien plus de murs abîmés ou simplement habités que de curiosités. */
const POIDS = { tombe: 0.9, repare: 1.2, banc: 2, lucarne: 2.4, niche: 1, volet: 1.4, poutres: 1.8, caprier: 2.2, poterne: 1.3, treille: 1.1, soupirail: 1, etagere: 0.9, tenture: 0.7, muree: 1, contrefort: 1, echelle: 0.6, bucher: 1, gouttiere: 1.5, outils: 0.9, anneau: 0.8 };
/** Ce qu'on remarque : autant de versions que dit ce tableau, et jamais deux fois la même en vue. */
const VERSIONS = { niche: 5, etagere: 5, anneau: 4, tenture: 3 };
const SOMME = NOMS.reduce((s, n) => s + POIDS[n], 0);

/** `plan` : { maisons, rue(x, z), couvert(x, z) }. Hors de Tunis, `ailleurs` lève ce qui ne vaut que pour la médina ; ox, oy, oz : origine du lieu. */
export function habillerMurs(B, plan, sol, ailleurs = false) {
  const r = alea(1332 + plan.maisons.length), ra = alea(4417 + plan.maisons.length), T = ailleurs ? [] : [...TERRASSES.map(t => ({ x: (t.r[0] + t.r[1]) / 2, z: (t.r[2] + t.r[3]) / 2, l: t.r[1] - t.r[0], p: t.r[3] - t.r[2], a: 0, h: t.h, course: true }))];
  // Petits solides déjà posés le long des murs : on ne met rien dessus
  const { ox = 0, oy = 0, oz = 0 } = plan, grille = new Map(), cle = (x, z) => Math.floor(x / 2) * 4096 + Math.floor(z / 2);
  for (const s of B.solides) if (s.y < sol + oy + 2 && s.lx * s.lz < 9) { const k = cle(s.x, s.z); if (!grille.has(k)) grille.set(k, []); grille.get(k).push(s); }
  const pris = (x, z, m) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grille.get(cle(x + i * 2, z + j * 2)) ?? []) if (Math.hypot(s.x - x, s.z - z) < Math.max(s.lx, s.lz) / 2 + m) return true; return false; };
  const reserve = (x, z) => !ailleurs && (Object.values(EMPRISES).some((q, i) => i !== 1 && dansRect(x, z, q, 0.05)) || T.some(t => Math.abs(x - t.x) < t.l / 2 + 0.05 && Math.abs(z - t.z) < t.p / 2 + 0.05) || dansRect(x, z, PIGEONNIER, 0.05));
  const surRue = (x, z) => plan.rue(x, z) < 1.9 || dansRect(x, z, EMPRISES.place, 1);
  let poses = 0; const histoire = [];
  for (const m of [...plan.maisons, ...T]) {
    if (!m.course && m.l * m.p < 7) continue;
    const mur = m.enduit ?? r.parmi([C.chaux, 0xefe0c8, 0xe9d2a6, C.sable, 0xe6c79a]);
    for (const [q, ry, L, P] of [[0, 0, m.l, m.p], [1, Math.PI / 2, m.p, m.l], [2, Math.PI, m.l, m.p], [3, -Math.PI / 2, m.p, m.l]]) {
      const a = m.a + ry, c = Math.cos(a), s = Math.sin(a), en = (x, z) => [m.x + c * x + s * z, m.z - s * x + c * z], N = Math.floor(L / 0.4);
      // Tronçons libres : dehors, sur une rue, ni porte ni meuble
      const libres = [], nus = []; let d0 = null, e0 = null;
      for (let i = 0; i <= N; i++) {
        const x = -L / 2 + 0.25 + i * (L - 0.5) / N, [X, Z] = en(x, P / 2 + 0.45), [X1, Z1] = en(x, P / 2 + 0.12);
        const vu = i < N && surRue(X, Z) && (ailleurs || (Math.abs(X) < 166 && Math.abs(Z) < 146)) && !plan.couvert(X, Z) && !plan.couvert(X1, Z1) && !reserve(X, Z), ok = vu && !(q === 0 && m.pris?.some(([u, v]) => x > u - 0.15 && x < v + 0.15));
        if (vu) e0 ??= x; else { if (e0 !== null && x - e0 > 0.8) nus.push([e0, x]); e0 = null; }
        if (ok) d0 ??= x; else { if (d0 !== null && x - d0 > 0.9) libres.push([d0, x - 0.1]); d0 = null; }
      }
      if (!nus.length) continue;
      const [cx, cz] = en(0, P / 2 + 0.6), large = Math.max(2.2, -2 * plan.rue(cx, cz) + 1.2); B.perce = m.inverse ? m : null; B.ici(cx, cz).pose(m.x, sol, m.z, a); B.pose(0, 0, P / 2 + 0.005);
      for (const [x0, x1] of nus) for (let x = x0 + ra.entre(0.3, 1.6); x < x1 - 0.2; x += ra.entre(1.5, 3.6)) { const b = x; if (q || !m.pris || Math.abs(b - (m.pris[0][0] + m.pris[0][1]) / 2) > 1.15) B.chez(b, 0, () => accident(B, ra, b, m.h, mur, 2 * Math.min(b - x0, x1 - b) + 0.4)); }
      for (const [x0, x1] of libres) for (let x = x0 + r.entre(0, 0.5), garde = 0; x < x1 - 0.55 && garde < 14; garde++) {
        let nom = null, l = 0, v = 0;
        for (let e = 0; e < 14 && !nom; e++) {
          let t = r() * SOMME, i = 0; while ((t -= POIDS[NOMS[i]]) > 0 && i < NOMS.length - 1) i++;
          const n = NOMS[i], [l0, l1] = HABITS[n]; if (x + l0 > x1 + 0.15 || histoire.includes(n) || (m.course && /echelle|treille|contrefort|bucher/.test(n))) continue; // rien qui serve de marchepied sous le parcours des toits
          if (/treille/.test(n) && (m.h < 3.4 || large < 2.8)) continue;
          l = Math.min(r.entre(l0, l1), x1 - x + 0.1); const [X, Z] = en(x + l / 2, P / 2 + 0.4);
          if (LOURDS.test(n) && (pris(X + ox, Z + oz, 0.45) || large < 2.5 || plan.rue(X, Z) < -0.75)) continue;
          if (VERSIONS[n]) { v = r.entier(0, VERSIONS[n] - 1); if (!unique(B, n + '-' + v, x + l / 2, 1.6, l / 2)) continue; }
          nom = n;
        }
        if (nom) { const b = x + l / 2; B.chez(b, 0.3, () => HABITS[nom][2](B, r, b, l, { h: m.h, large, mur }, v)); histoire.push(nom); if (histoire.length > 4) histoire.shift(); poses++; }
        x += (nom ? l : 0.7) + r.entre(0.35, 1.3);
      }
      // Haut des grands murs sans fenêtre
      if (q && m.h > 5.4) for (const [x0, x1] of libres) for (let x = x0 + 0.8; x < x1 - 0.5; x += r.entre(2.2, 3.4)) { const t = r(), b = x; B.chez(b, 0, () => { if (t < 0.5) E.fenetre(B, b, 4.1, { coul: r.parmi([C.bleu, C.vertPorte, C.bois]), allumee: r.chance(0.4), l: 0.55, h: 0.75 }); else if (t < 0.6) tomber(B, r, b, 4.2, r.entre(0.4, 1), r.entre(0.3, 0.7), mur); else if (t < 0.8) B.planter('caprier', b, 4.6, 0.02, r.entre(0.6, 1), 0, [0.9, 1, 0.85]); }); }
      B.fin().fin(); B.perce = null;
    }
  }
  return poses;
}

/** Une lampe au moins tous les quinze mètres de rue : on ne voit pas tout, mais on sait où l'on va. */
export function lampesDeRue(B, plan, sol) {
  const r = alea(77); let n = 0;
  for (const ru of RUES) {
    if (/saut|Planches/.test(ru.nom)) continue;
    let sans = 6;
    for (let i = 0; i < ru.p.length - 1; i++) {
      const [ax, az] = ru.p[i], [bx, bz] = ru.p[i + 1], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
      for (let s = 0; s < L; s += 1.5) {
        const x = ax + ux * s, z = az + uz * s; sans += 1.5;
        if (B.lampes.some(l => l.force > 1 && l.y < sol + 4.2 && Math.hypot(l.x - x, l.z - z) < 4.6)) { sans = 0; continue; }
        if (sans < 10.5) continue;
        for (const c of r.chance(0.5) ? [1, -1] : [-1, 1]) {
          let d = ru.l / 2 - 0.4; while (d < ru.l / 2 + 1.6 && !plan.couvert(x - uz * c * d, z + ux * c * d)) d += 0.06;
          if (d >= ru.l / 2 + 1.6) continue;
          const X = x - uz * c * d, Z = z + ux * c * d; B.ici(X, Z).pose(X, sol, Z, Math.atan2(uz * c, -ux * c)); E.lanterne(B, 0, r.entre(2.2, 2.55)); B.fin(); n++; sans = 0; break;
        }
      }
    }
  }
  return n;
}

/** Terrasses hors du parcours : ce qu'on monte sécher, ranger ou oublier là-haut. Toujours contre les murets, le milieu reste libre. */
export function toitsHabites(B, plan, sol) {
  const r = alea(808), pris = new Map(), cle = (x, z) => Math.floor(x / 3) * 4096 + Math.floor(z / 3);
  for (const s of B.solides) if (s.y > sol + 2.5 && s.lx * s.lz < 14) { const k = cle(s.x, s.z); if (!pris.has(k)) pris.set(k, []); pris.get(k).push(s); }
  const libre = (x, z, y, R) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of pris.get(cle(x + i * 3, z + j * 3)) ?? []) if (s.y > y - 0.6 && Math.abs(s.x - x) < s.lx / 2 + R && Math.abs(s.z - z) < s.lz / 2 + R && s.ly > 1.1) return false; return !PARCOURS.some(p => Math.hypot(p.x - x, p.z - z) < 3); };
  const S = {
    cages: () => { for (let k = 0; k < r.entier(1, 3); k++) { const y = k * 0.55; B.d.boite(0, y, 0, 0.8, 0.05, 0.55, C.boisClair); B.d.boite(0, y + 0.5, 0, 0.8, 0.05, 0.55, C.boisClair); B.d.quad([-0.38, y + 0.05, 0.24], [0.38, y + 0.05, 0.24], [0.38, y + 0.5, 0.24], [-0.38, y + 0.5, 0.24], C.ombre); for (let i = 0; i < 9; i++) B.f.poutre([-0.38 + i * 0.095, y + 0.03, 0.27], [-0.38 + i * 0.095, y + 0.5, 0.27], 0.022, C.boisClair); } },
    bois: () => { for (let i = 0; i < 16; i++) B.d.poutre([-0.8 + r() * 0.15, 0.06 + Math.floor(i / 5) * 0.11, -0.25 + (i % 5) * 0.12], [0.7 + r() * 0.3, 0.06 + Math.floor(i / 5) * 0.11, -0.25 + (i % 5) * 0.12 + r.entre(-0.05, 0.05)], 0.1, ECORCE, C.boisClair); },
    nattes: () => { for (let i = 0; i < 3; i++) { B.pose(-0.5 + i * 0.32, 0, -0.1, 0, -0.14, r.entre(-0.1, 0.1)); B.d.cylindre(0, 0, 0, 0.12, r.entre(1.2, 1.6), 9, r.parmi([C.paille, 0xb59a62, 0x8f7a50])); B.fin(); } B.d.boite(0.6, 0, 0.4, 1, 0.03, 1.5, ton(C.paille, 0.85), { arr: 0 }); },
    jarres: () => { for (let i = 0; i < r.entier(2, 5); i++) E.jarre(B, -0.8 + i * 0.5 + r.entre(-0.08, 0.08), 0, r.entre(-0.1, 0.2), r.entre(0.45, 0.95), r.parmi([C.terre, C.brique, C.sable])); B.d.tour(0.3, 0.02, 0.8, [[0.2, 0, C.terre], [0.24, 0.06, C.terre], [0.18, 0.05, ton(C.terre, 0.6)], [0, 0.04, ton(C.terre, 0.6)]], 20, C.terre); },
    figues: () => { for (const x of [-0.65, 0.65]) { B.d.boite(x, 0.16, 0.25, 1.1, 0.04, 0.8, C.paille, { arr: 0 }); for (let i = 0; i < 22; i++) B.f.tour(x + r.entre(-0.46, 0.46), 0.2, 0.25 + r.entre(-0.32, 0.32), [[0.035, 0, 0x5a3a34], [0, 0.03, 0x7a5040]], 5, 0x5a3a34); for (const s of [-0.4, 0.4]) B.d.boite(x + s, 0, 0.25, 0.12, 0.16, 0.6, C.brique); } },
    linge: () => { for (const x of [-1.7, 1.7]) B.d.poutre([x, 0, 0.3], [x * 1.02, 1.9, 0.3], 0.07, C.bois); E.linge(B, [-1.7, 1.85, 0.3], [1.7, 1.85, 0.3], r, 4); E.panier(B, 1.1, 0, 0.7, 0.26, 0.25, C.paille, C.blanc); },
    abri: () => { for (const x of [-0.9, 0.9]) for (const z of [-0.15, 1.05]) B.d.poutre([x, 0, z], [x, z > 0 ? 1.6 : 1.85, z], 0.08, C.bois); for (let i = 0; i < 9; i++) B.d.boite(-1.05 + i * 0.26, 1.72, 0.45, 0.25, 0.04, 1.6, ton(C.paille, 0.7 + (i % 3) * 0.13), { faces: 'EOSNHB', arr: 0 }); E.tapis(B, 0, 0.02, 0.5, 1.5, 0.9, 0x7c6048, 0xc2b08d, 0); E.jarre(B, -0.75, 0, 0, 0.5); },
    jouet: () => { B.d.boite(0, 0.09, 0, 0.13, 0.09, 0.3, C.boisClair); for (const s of [-1, 1]) for (const t of [-0.1, 0.1]) { B.pose(s * 0.085, 0.06, t, 0, 0, Math.PI / 2); B.d.cylindre(0, -0.012, 0, 0.055, 0.024, 8, C.boisSombre); B.fin(); } B.f.poutre([0, 0.12, 0.15], [0.25, 0.01, 0.6], 0.014, C.paille); B.d.tour(0.6, 0, -0.2, [[0.04, 0, C.terre], [0.09, 0.05, C.terre], [0, 0.03, C.ombre]], 7, C.terre); },
    muret: () => { for (let i = 0; i < 14; i++) B.d.boite(-0.9 + (i % 7) * 0.27 + (i > 6 ? 0.12 : 0), Math.floor(i / 7) * 0.11, -0.12, 0.24, 0.1, 0.16, ton(BRIQUE, r.entre(0.75, 1.1)), { arr: 0.015 }); for (let i = 0; i < 5; i++) B.d.boite(r.entre(-0.8, 0.9), 0, r.entre(0.15, 0.6), 0.22, 0.09, 0.13, ton(BRIQUE, r.entre(0.75, 1.1)), { arr: 0.015 }); B.d.tour(1.15, 0, 0.2, [[0.22, 0, C.bois], [0.24, 0.12, C.boisClair], [0.2, 0.1, PLATRE[0]], [0, 0.13, PLATRE[0]]], 20, C.bois); },
  }, noms = Object.keys(S);
  let n = 0;
  for (const m of plan.maisons) {
    if (m.patio || m.l * m.p < 24) continue;
    const combien = r.entier(1, 3); let avant = -1;
    for (let k = 0; k < combien; k++) {
      const q = r.entier(0, 3), long = q % 2 ? m.p : m.l, prof = q % 2 ? m.l : m.p, x = r.entre(-0.5, 0.5) * Math.max(0, long - 4), a = m.a + q * Math.PI / 2, z = -prof / 2 + 0.75, X = m.x + Math.cos(a) * x + Math.sin(a) * z, Z = m.z - Math.sin(a) * x + Math.cos(a) * z;
      let i = r.entier(0, noms.length - 1); if (i === avant) i = (i + 1) % noms.length; avant = i;
      if (!libre(X, Z, sol + m.h, 1.1) || plan.maisons.some(o => o !== m && o.h > m.h && Math.hypot(o.x - X, o.z - Z) < Math.min(o.l, o.p) / 2 + 0.6)) continue;
      B.ici(X, Z).pose(X, sol + m.h + 0.01, Z, a); S[noms[i]](); B.fin(); n++;
    }
  }
  return n;
}
