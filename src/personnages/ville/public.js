// La foule comme personnage : elle s'attroupe autour d'un lieu et prend une humeur, chacun à sa manière et à son heure. [F]
//   ctx.pnj.foule({ x, z }, 'hilare')   tous ceux qui sont là réagissent, l'un après l'autre
//   ctx.pnj.foule({ x, z }, null)       chacun retourne à ses affaires
import { amortirAngle, creerHasard } from '../../coeur/hasard.js';

/** gestes : tirés au sort ; part : combien réagissent ; reprise : secondes entre deux élans ; retard : le plus lent ; visage : humeur du visage. */
const HUMEURS = {
  attentive: { gestes: ['reflechir', null, null, 'montrer', null], part: 0.4, reprise: [7, 16], retard: 1.4, visage: null },
  hilare: { gestes: ['rire', 'rire', 'rire', 'applaudir', 'montrer'], part: 0.92, reprise: [2.8, 6], retard: 0.9, visage: 'joie' },
  convaincue: { gestes: ['applaudir', 'applaudir', 'saluer', 'parler', 'montrer'], part: 0.85, reprise: [3, 7], retard: 1.3, visage: 'joie' },
  inquiete: { gestes: ['peur', 'parler', 'prier_non', 'reflechir', 'parler'], part: 0.75, reprise: [4, 9], retard: 1.1, visage: 'peur' },
};
const RAYON = 9, NOMBRE = 14;

/** @param vie la vie de la ville : `convoquer(g, halte)` y envoie quelqu'un, `congedier(g)` le libère */
export function creerPublic(ctx, vie) {
  const h = creerHasard(4242), membres = [], lieu = { x: 0, y: 0, z: 0 }; let humeur = null, nom = null, reste = 0;
  const entre = (a, b) => a + h() * (b - a);
  const humain = (m) => (m.g ? m.g.corps?.humain : m.p.actif && !m.p.endormi ? m.p.humain : null);
  const ajouter = (g, p, venu) => { for (const m of membres) if (m.g === g && m.p === p) return; membres.push({ g, p, venu, attente: 0, visage: undefined, caractere: h(), corps: null }); };

  /** Ceux qui sont déjà là d'abord ; puis quelques passants libres viennent fermer le cercle. */
  function rassembler() {
    for (const p of ctx.pnj.tous.values()) if (p.role === 'auditeur' || p.id.startsWith('auditeur')) if (Math.hypot(p.position.x - lieu.x, p.position.z - lieu.z) < RAYON) ajouter(null, p, false);
    for (const g of vie.gens) if (g.etat && !g.scene && g.role === 'passant' && Math.hypot(g.x - lieu.x, g.z - lieu.z) < RAYON && Math.abs(g.y - lieu.y) < 2) ajouter(g, null, false);
    const libres = vie.gens.filter((g) => g.etat === 1 && g.role === 'passant' && !g.halte && !membres.some((m) => m.g === g) && Math.hypot(g.x - lieu.x, g.z - lieu.z) < 60).sort((a, b) => Math.hypot(a.x - lieu.x, a.z - lieu.z) - Math.hypot(b.x - lieu.x, b.z - lieu.z));
    // Deux rangs irréguliers, ouverts du côté du joueur pour qu'il voie la scène
    const ouvert = Math.atan2(ctx.joueur.position.x - lieu.x, ctx.joueur.position.z - lieu.z);
    for (let k = 0; k < 22 && membres.length < NOMBRE && libres.length; k++) {
      const a = ouvert + 0.75 + ((k * 0.618) % 1) * 4.78, r = 4.3 + (k % 2) * 1.1 + entre(-0.25, 0.25), x = lieu.x + Math.sin(a) * r, z = lieu.z + Math.cos(a) * r;
      if (!ctx.collisions.libre(x, lieu.y, z, 0.3, 1.5) || vie.gens.some((g) => g.etat && Math.hypot(g.x - x, g.z - z) < 0.6)) continue;
      const g = libres.shift(); if (vie.convoquer(g, { type: 'public', x, z, angle: a + Math.PI, pris: g })) ajouter(g, null, true);
    }
  }
  function disperser() { for (const m of membres) { humain(m)?.humeur?.(null); if (m.g && m.venu) vie.congedier(m.g); } membres.length = 0; humeur = nom = null; }

  return {
    membres,
    get humeur() { return nom; },
    /** @param {{x: number, z: number}|null} ou @param {'attentive'|'hilare'|'convaincue'|'inquiete'|null} quoi */
    demander(ou, quoi) {
      const cle = quoi?.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), H = HUMEURS[cle]; if (!H || !ou) { disperser(); return 0; }
      const x = ou.x ?? ou.position?.x, z = ou.z ?? ou.position?.z; if (membres.length && Math.hypot(x - lieu.x, z - lieu.z) > 3) disperser();
      lieu.x = x; lieu.z = z; lieu.y = ctx.collisions.sol(x, ou.y ?? ctx.joueur.position.y, z, 0.6); rassembler(); humeur = H; nom = cle; reste = 90;
      // La réaction part d'un point et gagne de proche en proche : les vifs d'abord, les lents ensuite
      const depart = h() * 6.283;
      for (const m of membres) { const q = m.g ?? m.p.position, a = Math.atan2(q.x - lieu.x, q.z - lieu.z), e = Math.abs(Math.atan2(Math.sin(a - depart), Math.cos(a - depart))) / Math.PI; m.attente = H.retard * (0.65 * e + 0.55 * m.caractere) + 0.08; m.visage = undefined; }
      return membres.length;
    },
    maj(dt) {
      if (!humeur) return; const j = ctx.joueur.position; reste -= dt;
      if (Math.hypot(j.x - lieu.x, j.z - lieu.z) > 45 || (reste < 0 && !ctx.recit?.occupe)) { disperser(); return; }
      for (let i = 0; i < membres.length; i++) {
        const m = membres[i], H = humain(m), g = m.g; if (g && !g.etat) { membres.splice(i--, 1); continue; }
        if (g && g.etat === 2 && !g.assis) g.angle = amortirAngle(g.angle, Math.atan2(lieu.x - g.x, lieu.z - g.z), 4, dt);
        if (!H) continue; if (m.corps !== H) { m.corps = H; m.visage = undefined; }
        if ((m.attente -= dt) > 0) continue;
        if (m.visage !== humeur.visage) { m.visage = humeur.visage; H.humeur?.(m.caractere < 0.85 ? humeur.visage : null); }
        m.attente = entre(humeur.reprise[0], humeur.reprise[1]) * (0.7 + 0.6 * m.caractere); if (h() > humeur.part || H.gesteActuel) continue;
        const n = humeur.gestes[Math.floor(h() * humeur.gestes.length)]; if (n) { H.geste(n); if (n === 'parler' || n === 'prier_non') H.parler?.(true, entre(1, 2.2)); }
      }
    },
    /** Vrai si g fait partie de l'attroupement : la vie ordinaire le laisse tranquille. */
    tient(g) { if (!humeur) return false; for (let i = 0; i < membres.length; i++) if (membres[i].g === g) return true; return false; },
    lieu,
  };
}
