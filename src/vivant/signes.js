/**
 * Ce qui fait tourner la tête de loin : chaque événement a son bruit, rare, posé là où il se passe. [P]
 * Les attroupements viennent d'evenements_ville.js ; la noce a déjà ses tambours, les lampes de seuil se voient. Silence pendant la prière.
 */
const SIGNES = {
  grand_marche: { son: 'appel', tous: 7, volume: 0.9 }, charge_renversee: { son: 'ane', tous: 16, volume: 0.9 }, boutique_fermee: { son: 'boutique', tous: 8, volume: 1.3, hauteur: 0.7 }, puits_sec: { son: 'foule', tous: 11, volume: 0.5 },
  mur_1: { son: 'boutique', tous: 9, volume: 1, hauteur: 0.6 }, mur_2: { son: 'marteau', tous: 3.4, volume: 0.7 }, mur_3: { son: 'balai', tous: 4, volume: 1.2 }, aumone: { son: 'foule', tous: 15, volume: 0.35 }, teinturiers: { son: 'eau', tous: 5, volume: 1 },
  trousseau: { son: 'foule', tous: 9, volume: 0.6, hauteur: 1.25 }, navire: { son: 'boutique', tous: 5, volume: 1.2, hauteur: 0.5 }, caravane: { son: 'dromadaire', tous: 13, volume: 0.9 }, ble: { son: 'appel', tous: 10, volume: 0.8 }, farine: { son: 'poules', tous: 10, volume: 0.8 }, crieur: { son: 'cri', tous: 6, volume: 1 },
};
const PORTEE = 75;

export function creerSignes(ctx) {
  const reste = {}, o = { volume: 1, distance: 0, pan: 0, hauteur: 1 }; let tic = 0; for (const k in SIGNES) reste[k] = 2 + Math.random() * 4;
  return {
    connus: SIGNES, entendus: reste,
    maj(dt) {
      if ((tic -= dt) > 0) return; tic = 0.4; if (!ctx.jour || ctx.priere?.enCours || !ctx.son?.jouer) return;
      const c = ctx.camera.position, e = ctx.camera.matrixWorld.elements;
      for (const [id, J] of ctx.jour.joues) {
        const S = SIGNES[id]; if (!S || !J.gens.length || (reste[id] -= 0.4) > 0) continue; let l = null, m = PORTEE; for (const x of J.decors) if (x?.la) { const d = Math.hypot(x.lieu.x - c.x, x.lieu.z - c.z); if (d < m) { m = d; l = x.lieu; } } if (!l) continue;
        reste[id] = S.tous * (0.7 + Math.random() * 0.8); o.volume = S.volume; o.distance = m; o.hauteur = S.hauteur ?? 1; o.pan = Math.max(-0.8, Math.min(0.8, ((l.x - c.x) * e[0] + (l.z - c.z) * e[2]) / Math.max(4, m))); ctx.son.jouer(S.son, o);
      }
    },
  };
}
