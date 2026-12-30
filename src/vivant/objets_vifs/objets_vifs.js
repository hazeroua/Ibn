/**
 * Ce que le décor laisse faire, et rien de plus : boire aux fontaines, puiser au Vieux Puits (E), s'asseoir sur un rebord (X, sieges.js),
 * et trois étals que Barq renverse au galop (etals.js). Tout le reste du décor est fixe.
 */
import { amortirAngle } from '../../coeur/hasard.js';
import { creerEau } from './eau.js';
import { creerEtals } from './etals.js';
import { creerSieges } from './sieges.js';

/** Bassins ronds : rayon du bord, hauteur de l'eau. */
const EAUX = [{ x: 30, z: -14, r: 2.5, y: 12.4 }, { x: 68.2, z: 57, r: 1.05, y: 12.36 }];

export function creerObjetsVifs(ctx, { endroits }) {
  const J = ctx.joueur, H = J.humain, eau = creerEau(ctx), etals = creerEtals(ctx, endroits), sieges = creerSieges(ctx), attentes = [], cible = { x: 0, y: 0, z: 0 }, points = [...EAUX], L = ctx.terrain.LIEUX?.puits;
  if (L) points.push({ x: L.x, z: L.z + 7, r: 1.85, y: null, puits: true });
  let choix = null, occupe = false, inscrit = null, tic = 0, px = J.position.x, pz = J.position.z, montait = false;
  const attendre = (duree, pas = null) => new Promise((fin) => attentes.push({ t: 0, duree, pas, fin })), sonner = (nom, volume, hauteur) => ctx.son?.jouer?.(nom, { volume, hauteur });

  function chercher() {
    choix = null; const p = J.position; if (J.aCheval || J.etat === 'assis') return;
    for (let i = 0; i < points.length; i++) { const W = points[i], d = Math.hypot(W.x - p.x, W.z - p.z); if (d > W.r - 0.1 && d < W.r + 1 && (W.y === null || Math.abs(p.y - 12) < 1)) { choix = W; cible.x = W.x; cible.y = p.y; cible.z = W.z; } }
  }
  async function boire(W) {
    // Une scène peut figer le joueur pendant le geste : on ne le libère que si l'on est seul à le tenir
    const libre = !J.fige; occupe = true; J.figer(true);
    try {
      const a = Math.atan2(W.x - J.position.x, W.z - J.position.z); await attendre(0.22, (u, dt) => { J.angle = amortirAngle(J.angle, a, 16, dt); });
      if (W.puits) { H.geste('puiser', { boucle: true }); sonner('cuir', 2, 0.8); await attendre(1.1); sonner('puiser', 1, 1); await attendre(1.6); sonner('eau', 0.8, 1); }
      else { H.geste('pencher'); await attendre(0.55); const x = J.position.x + Math.sin(a) * 0.85, z = J.position.z + Math.cos(a) * 0.85; for (let i = 0; i < 2; i++) { eau.rond(x, W.y, z, 1, 0.9); eau.gerbe(x, W.y, z, 7); sonner('eau', 0.5, 1.15); await attendre(0.4); } }
      H.geste('manger'); await attendre(1);
    } finally { H.geste(null); occupe = false; if (libre && !ctx.recit?.occupe) J.figer(false); }
  }
  /** Le récit se prépare de son côté : on s'inscrit dès que son registre existe. */
  function inscrire() { const I = ctx.recit?.moteur?.interactions; if (!I || I === inscrit) return; inscrit = I; I.ajouter({ id: 'objets_vifs', objet: { position: cible }, rayon: 3, priorite: -0.4, texte: () => (choix?.puits ? 'Puiser' : 'Boire'), si: () => !!choix && !occupe && !J.aCheval && !ctx.priere?.enCours && !ctx.sac?.occupe && !ctx.sac?.enMain, faire: () => boire(choix) }); }

  return {
    etals, sieges, eau, /** Lu par personnages/attention.js : les têtes se tournent quand un étal tombe. */ choses: { get casses() { return etals.casses; }, verses: 0 },
    get choix() { return choix; }, boire,
    maj(dt) {
      if (!(dt > 0)) return; if (!inscrit) inscrire(); const p = J.position, vx = (p.x - px) / dt, vz = (p.z - pz) / dt, monte = !!J.aCheval; px = p.x; pz = p.z;
      for (let i = attentes.length - 1; i >= 0; i--) { const m = attentes[i]; m.t += dt; m.pas?.(Math.min(1, m.t / m.duree), dt); if (m.t >= m.duree) { attentes.splice(i, 1); m.fin(); } }
      etals.maj(dt, p.x, p.z, vx, vz, monte && montait && vx * vx + vz * vz < 625); montait = monte; eau.maj(dt); sieges.maj(dt); if ((tic -= dt) < 0) { tic = 0.12; chercher(); }
    },
  };
}
