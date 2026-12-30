/**
 * Prêter un rôle aux habitants : tenir un étal, regarder une charrette versée, suivre une noce.
 * Ils viennent à pied, ou sont déjà là quand personne ne regarde ; ensuite ils redeviennent eux-mêmes. À l'appel, tous sont rendus.
 */
import { creerHasard } from '../coeur/hasard.js';

const ABSENT = 0, MARCHE = 1, HALTE = 2, POSTE = 6, TOUJOURS = [0, 24], SOL = 12;

export function creerFigurants(ctx, abris) {
  const vie = ctx.pnj.foule.vie, gens = vie.gens, R = vie.rues, pris = new Map(), h = creerHasard(8080);
  const lacher = (g) => { const q = g.halte; if (q) { if (q.pris === g) q.pris = null; if (q.etal !== undefined) for (const m of gens) if (m.poste?.client === g) m.poste.client = null; g.halte = null; } g.assis = false; g.sortie = null; };
  const libre = (g) => g.role === 'passant' && !g.scene && !g.poste && !pris.has(g) && !abris.fiches?.has(g) && g.halte?.type !== 'public';

  function poser(f, net) {
    const g = f.g, p = g.poste, t = p.halte; if (!net && (R.vu(p.x, SOL, p.z) || (g.etat !== ABSENT && R.vu(g.x, g.y, g.z)))) { if (g.etat !== ABSENT) { g.etat = MARCHE; g.n = 0; g.pause = 0; } return; }
    g.x = p.x; g.z = p.z; g.y = p.y ?? ctx.collisions.sol(p.x, SOL + 0.1, p.z, 0.3); g.angle = p.angle; g.vitesse = 0; g.n = 0; g.etat = POSTE; g.halte = t; t.pris = g; g.assis = p.siege; g.reste = 1e9; g.lent = 0;
  }
  function rendre(f) {
    const g = f.g; if (!pris.delete(g)) return; const a = abris.fiches?.get(g);
    g.voisin = f.voisin; g.lampe = f.lampe; g.y = Math.min(g.y, ctx.collisions.sol(g.x, SOL + 0.1, g.z, 0.3));
    if (a) { a.plages = f.plages; a.allure = f.allure; a.poste = null; if (a.abri) return; } // il est sous un auvent : il redeviendra lui-même en sortant
    g.poste = null; g.plages = f.plages; g.allure = f.allure; if (g.halte === f.halte) { lacher(g); g.n = 0; g.pause = 0.4 + h() * 3; } if (g.etat === POSTE || (g.etat === HALTE && !g.halte)) { g.etat = MARCHE; g.n = 0; g.assis = false; }
    f.halte.pris = null;
  }
  ctx.evenements.on('priere', (e) => {
    if (e.etape !== 'appel') return;
    for (const p of ctx.priere?.ville?.fiches ?? []) { const f = pris.get(p.g); if (!f) continue; p.plages = f.plages; p.allure = f.allure; p.voisin = f.voisin; p.angle = null; }
    for (const f of [...pris.values()]) rendre(f);
  });

  return {
    pris,
    /**
     * @param {{ x, z, angle, assis?, tenue?, gestes?: string[], allure?, lampe? }} o  @param {boolean} net personne ne regarde : il y est déjà
     * @returns fiche de prêt, ou null si tout le monde est occupé
     */
    prendre(o, net = false) {
      let m = null, dm = 1e9; for (const g of gens) {
        if (!libre(g) || (o.tenue && g.tenue !== o.tenue)) continue; const d = g.etat === ABSENT ? 25 : Math.hypot(g.x - o.x, g.z - o.z) + (R.vu(g.x, g.y, g.z) ? 20 : 0); if (d < dm) { dm = d; m = g; }
      }
      if (!m) return o.tenue ? this.prendre({ ...o, tenue: null }, net) : null;
      const f = { g: m, plages: m.plages, allure: m.allure, voisin: m.voisin, lampe: m.lampe, halte: { type: 'poste', x: o.x, z: o.z, angle: o.angle, noeud: R.proche(o.x, o.z), pris: null }, gestes: o.gestes ?? null, t: h() * 4, rythme: o.rythme ?? 4 };
      lacher(m); m.poste = { x: o.x, z: o.z, angle: o.angle, siege: o.assis ?? false, client: null, halte: f.halte }; if (o.haut) m.poste.y = SOL + o.haut; m.plages = TOUJOURS; m.voisin = false; if (o.allure) m.allure = o.allure; if (o.lampe) m.lampe = true;
      pris.set(m, f); poser(f, net); return f;
    },
    rendre, arrive: (f) => pris.get(f.g) === f && f.g.etat === POSTE,
    maj(dt) {
      // Après la prière, un poste emprunté peut disparaître sous les pieds de celui qui le tient (heure sautée) : il reprend sa route
      for (let i = 0; i < gens.length; i++) { const g = gens[i]; if (g.etat === POSTE && !g.poste && !g.scene && g.role !== 'balai') { g.halte = null; g.assis = false; g.etat = MARCHE; g.n = 0; g.pause = 0.5; } }
      for (const f of pris.values()) {
        const g = f.g; if (!f.gestes || g.etat !== POSTE || (f.t -= dt) > 0) continue; f.t = f.rythme * (0.6 + h() * 0.9);
        const H = g.corps?.humain; if (!H || H.gesteActuel) continue; const n = f.gestes[Math.floor(h() * f.gestes.length)]; if (n) { H.geste(n); if (n === 'parler' || n === 'prier_non') H.parler?.(true, 1.2 + h() * 1.6); }
      }
    },
  };
}
