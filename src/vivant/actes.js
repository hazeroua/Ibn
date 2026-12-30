/**
 * Cinq petits actes, et ce qu'il en reste le lendemain. [F]
 *   La balle renvoyée : les enfants ont fait un but, avec une place pour vous. · Le porteur bousculé au galop : sa jarre cassée, puis balayée.
 *   Le pain du chat : on lui a mis un coussin. · Le bois du veilleur : un second tabouret. · La brique posée : elle est de travers, on la garde.
 * Rien à réussir, rien à perdre : ce qui n'est pas fait n'est jamais reproché.
 */
import { fabriquerDecor, fabriquerObjet } from '../personnages/ville/accessoires_scenes.js';
import { PLAINTES } from './paroles_ville.js';

const SOL = 12, CLE = 'vivant.actes', LOIN = 48;

export function creerActes(ctx, { endroits, figurants, porte }) {
  const M = { balle: 0, porteur: 0, x: 0, z: 0, chat: 0, veilleur: 0, brique: 0, ...(ctx.sauvegarde.lire(CLE, null) ?? {}) }, garder = () => ctx.sauvegarde.ecrire(CLE, M), jour = () => ctx.temps.jour, p = { x: 0, z: 0 };
  const fait = (n, oui) => { const F = ctx.recit?.etat?.faits; if (F) { if (oui) F[n] = 1; else delete F[n]; } }, apres = (q, n) => q > 0 && jour() > q && jour() - q <= n;
  const poser = (objets, L) => { const g = fabriquerDecor(objets, { x: L.x, y: SOL, z: L.z }); g.rotation.y = L.a ?? 0; g.visible = g.castShadow = false; ctx.scene.add(g); return g; };
  const dire = (qui, g, liste) => { const t = liste[jour() % liste.length]; g?.corps?.humain?.parler?.(t); if (!ctx.interface?.ouvert && !ctx.recit?.occupe) ctx.interface?.rumeur?.(qui, t, 0, { murmure: true }); };
  const prendre = async (ms = 900) => { const j = ctx.joueur; j.figer?.(true); j.jouerGeste?.('prendre'); await new Promise((r) => setTimeout(r, ms)); j.figer?.(false); };

  // La balle, au bord de la place
  const B = endroits.place(47, -11, 12, 2.6, 1.4, 0.4) ?? { x: 47, z: -11, a: 0 }, balle = fabriquerObjet('balle'); balle.position.set(B.x, SOL + 0.1, B.z); balle.castShadow = false; balle.visible = false; ctx.scene.add(balle);
  const but = poser([['brique', -0.95, 0, { n: 5 }], ['brique', 0.95, 0, { n: 5 }], ['babouche_mouillee', -0.6, 0.2, { y: 0.05 }], ['balle', 0.2, 0.7, { y: 0.1 }]], B); let vol = 0, gardien = null;
  // L'écuelle du chat, au pied d'un mur
  const E = endroits.mur(31, -27, 30, 0.9, 0.5, 1.2) ?? endroits.mur(52, 0, 30, 0.9, 0.5, 1.2) ?? { x: 31, z: -27, a: 0 }, vide = poser([['ecuelle', 0, 0.28, {}]], E), pain = poser([['pain', 0.22, 0.3, { y: 0.02 }]], E), coussin = poser([['coussin', -0.42, 0.26, {}], ['ecuelle', 0.25, 0.42, {}], ['pain', 0.27, 0.42, { y: 0.03 }]], E);
  // La jarre du porteur : la forme est prête, on la pose là où c'est arrivé
  const casse = poser([['jarre_cassee', 0, 0, { h: 0.6 }], ['tessons', 0.2, 0.2, { n: 22, k: 0.5 }]], { x: 0, z: 0 }), balaye = poser([['tessons', 0, 0, { n: 20, k: 0.16 }], ['brins', 0.05, 0.05, { k: 0.2, n: 24, l: 0.08 }]], { x: 0, z: 0 });
  const brique = poser([['brique_seule', 0, 0, { rz: 0.24, a: 0.35 }]], { x: 0, z: 0 }); const mur = () => { for (const k of ['mur_1', 'mur_2', 'mur_3']) { const l = ctx.jour?.joues.get(k)?.decors[0]; if (l?.la) return l.lieu; } return null; };
  const ouMur = { x: 0, z: 0 }, ouBrique = { x: 0, z: 0 };

  const I = ctx.recit?.moteur?.interactions, pied = () => !ctx.joueur.aCheval; if (I) {
    I.ajouter({ id: 'vivant_balle', x: B.x, z: B.z, rayon: 2, priorite: 2, texte: 'Renvoyer la balle', si: () => pied() && balle.visible && !vol, faire: async () => { M.balle = jour(); garder(); ctx.joueur.jouerGeste?.('prendre'); vol = 0.001; ctx.son?.jouer?.('saut'); } });
    I.ajouter({ id: 'vivant_chat', x: E.x + Math.sin(E.a) * 0.4, z: E.z + Math.cos(E.a) * 0.4, rayon: 1.9, priorite: 2, texte: 'Laisser un bout de pain au chat', si: () => pied() && vide.visible && M.chat !== jour(), faire: async () => { await prendre(); M.chat = jour(); garder(); pain.visible = true; ctx.son?.jouer?.('prendre'); } });
    I.ajouter({ id: 'vivant_feu', objet: { position: porte.feu }, rayon: 2.3, priorite: 2, texte: 'Remettre du bois sur le feu', si: () => pied() && porte.actif && M.veilleur !== jour(), faire: async () => { await prendre(1100); M.veilleur = jour(); garder(); porte.attiser(); ctx.son?.jouer?.('prendre'); dire('Le veilleur', porte.veilleur?.g, PLAINTES.veilleur); } });
    I.ajouter({ id: 'vivant_brique', objet: { position: ouBrique }, rayon: 2.4, priorite: 2, texte: 'Poser une brique', si: () => pied() && !M.brique && !!mur(), faire: async () => { await prendre(1200); M.brique = jour(); garder(); ctx.son?.jouer?.('boutique', { hauteur: 0.8 }); dire('Le maçon', null, PLAINTES.brique); } });
  }

  let vu = -1, tic = 0, px = 0, pz = 0;
  function nouveauJour() {
    vu = jour(); vol = 0; fait('balle_rendue', apres(M.balle, 3)); fait('porteur_bouscule', apres(M.porteur, 2)); fait('chat_nourri', apres(M.chat, 4)); fait('veilleur_aide', apres(M.veilleur, 5)); fait('brique_posee', apres(M.brique, 6));
    casse.position.set(M.x, SOL, M.z); balaye.position.set(M.x + 0.8, SOL, M.z + 0.5); porte.ami_ = apres(M.veilleur, 5); balle.position.set(B.x, SOL + 0.1, B.z);
  }
  /** Montre ou range une chose, jamais sous les yeux du joueur ; au loin elle ne coûte rien. */
  const veut = new Map(); function montrer(o, oui, x, z, net) { if (veut.get(o) !== oui && (net || !endroits.vu({ x, z, a: 0 }, 0.6, 0.3))) veut.set(o, oui); const c = ctx.camera.position; o.visible = !!veut.get(o) && Math.hypot(c.x - x, c.z - z) < LOIN; }
  return {
    donnees: M, balle: B, ecuelle: E, objets: [balle, but, vide, pain, coussin, casse, balaye, brique],
    /** Un cheval au galop frôle un porteur : sa jarre tombe. Une fois par jour, pas plus. */
    bousculer(g) { if (M.porteur === jour()) return; M.porteur = jour(); M.x = g.x; M.z = g.z; garder(); casse.position.set(g.x, SOL, g.z); veut.set(casse, true); casse.visible = true; ctx.son?.jouer?.('atterrissage', { sol: 'pierre', volume: 1.2 }); ctx.son?.jouer?.('boutique', { hauteur: 1.7, volume: 1.3 }); g.corps?.humain?.geste?.('peur'); dire('Le porteur', g, PLAINTES.bouscule); },
    maj(dt) {
      const saut = vu !== jour(); if (saut) nouveauJour(); const j = ctx.joueur, x = j.position.x, z = j.position.z, v = dt > 0 ? Math.hypot(x - px, z - pz) / dt : 0; px = x; pz = z;
      if (vol > 0 && vol < 1) { vol = Math.min(1, vol + dt / 1.5); balle.position.set(B.x - 9 * vol, SOL + 0.1 + 5.2 * vol * (1 - vol), B.z + 4 * vol); balle.rotation.x -= dt * 7; if (vol === 1) { ctx.son?.jouer?.('atterrissage', { sol: 'terre', volume: 0.3 }); veut.set(balle, false); } }
      if (j.aCheval && v > 5 && v < 25 && M.porteur !== jour()) for (const g of ctx.pnj.foule.vie.gens) if (g.etat === 1 && g.role === 'passant' && g.tenue === 'porteur' && Math.abs(g.x - x) < 1.7 && Math.abs(g.z - z) < 1.7) { this.bousculer(g); break; }
      if ((tic -= dt) > 0 && !saut) return; tic = 0.5; const H = ctx.temps.heure, clair = H > 6.5 && H < 18.4, d = jour(), prie = !!ctx.priere?.enCours;
      const joue = apres(M.balle, 3); if (!vol) montrer(balle, !joue && M.balle !== d && clair, B.x, B.z, saut); montrer(but, joue && clair, B.x, B.z, saut);
      const petit = joue && H > 7.5 && H < 18 && !prie && ctx.meteo.pluie < 0.1; if (gardien && (!petit || !figurants.pris.has(gardien.g))) { figurants.rendre(gardien); gardien = null; } if (petit && !gardien) { endroits.vers(B, 0, -0.35, p); gardien = figurants.prendre({ x: p.x, z: p.z, angle: B.a, tenue: 'gamin', gestes: ['saluer', 'rire', 'montrer', null] }, saut); }
      const choye = apres(M.chat, 4); montrer(vide, !choye, E.x, E.z, saut); montrer(coussin, choye, E.x, E.z, saut); if (pain.visible || saut) montrer(pain, M.chat === d, E.x, E.z, true); else if (M.chat === d) { veut.set(pain, true); montrer(pain, true, E.x, E.z, true); }
      montrer(casse, M.porteur === d, M.x, M.z, saut); montrer(balaye, M.porteur > 0 && d === M.porteur + 1, M.x, M.z, saut);
      const w = mur(); if (w) endroits.vers(w, 0.5, 1.7, ouBrique); const l = M.brique ? w : null; if (l) { endroits.vers(l, 0.55, 0.32, ouMur); brique.position.set(ouMur.x, SOL + 0.72, ouMur.z); brique.rotation.y = l.a; } brique.visible = !!l && Math.hypot(ctx.camera.position.x - ouMur.x, ctx.camera.position.z - ouMur.z) < LOIN;
    },
  };
}
