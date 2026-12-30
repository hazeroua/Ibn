// Hors de la ville, à l'aube et au coucher du soleil : au village, à l'oasis, chez les nomades, quelques personnes s'alignent face à l'horizon. Personne n'appelle, personne ne regarde.
// Tout se déduit de l'heure du ciel : on peut arriver au milieu, repartir avant la fin. [P]
import { BANDE, CYCLE, creerAssemblee } from './foule_priere.js';
import { composerOffice, dessinOffice } from './office.js';
import { PRIERES } from './heures.js';
import { fidele } from './rangs.js';
import { creerHasard } from '../../coeur/hasard.js';

const LIEUX = [
  { nom: 'village', x: -186, z: -632, n: 7, habits: [7, 8, 2, 5, 7, 6, 12] },
  { nom: 'oasis', x: 1158, z: 1290, n: 6, habits: [8, 3, 7, 5, 2, 13] },
  { nom: 'nomades', x: 640, z: 941, n: 5, habits: [6, 2, 3, 8, 6] },
];
const VENIR = 24, AVANT = 5, RESTER = 9, VU = 170;
const HEURES = PRIERES.filter((p) => p.nom === 'coucher' || p.nom === 'aube').map((p) => ({ heure: p.heure, office: composerOffice(p.unites) }));

export function creerCampagnePriere(ctx, modeles) {
  const r = creerHasard(4102), H = ctx.terrain.hauteur;
  /** Un sol plat et dégagé près du lieu : on cherche en s'éloignant. */
  function terrain(l) {
    const large = l.n * 0.66 + 1; let mieux = null, note = 1e9;
    for (let k = 0; k < 90; k++) {
      const a = k * 2.4, d = 7 + k * 0.32, x = l.x + Math.cos(a) * d, z = l.z + Math.sin(a) * d; let bas = 1e9, haut = -1e9, bon = true;
      for (let i = 0; i <= 6 && bon; i++) for (const dz of [-1.4, 0, 1.4]) { const X = x + (i / 6 - 0.5) * large, y = H(X, z + dz); bas = Math.min(bas, y); haut = Math.max(haut, y); const s = ctx.collisions.sol(X, y + 0.5, z + dz); if (!ctx.collisions.libre(X, y, z + dz, 0.5, 1.7) || Math.abs(s - y) > 0.15 || y < 0.4) { bon = false; break; } }
      if (bon && haut - bas + d * 0.012 < note) { note = haut - bas + d * 0.012; mieux = { x, z }; }
    }
    return mieux;
  }
  const groupes = [];
  for (const l of LIEUX) {
    const p = terrain(l); if (!p) continue; const F = [];
    for (let i = 0; i < l.n; i++) { const imam = i === 0, x = p.x + (imam ? 0 : (i - l.n / 2) * 0.64), z = p.z + (imam ? 1.35 : 0) + (r() - 0.5) * 0.08, f = fidele(x, z, l.habits[i], r, imam ? { retard: 0, elan: 1, imam: true } : {}); f.ordre = i; const a = Math.atan2(l.x - x, l.z - z) + (r() - 0.5) * 0.7, d = 9 + r() * 9; f.ox = x + Math.sin(a) * d; f.oz = z + Math.cos(a) * d; f.pas = 0; f.visible = false; F.push(f); }
    const troupe = creerAssemblee(modeles, F); troupe.groupe.visible = false; ctx.scene.add(troupe.groupe); groupes.push({ ...l, ...p, F, troupe, actif: false, avant: -1e9 });
  }
  /** À la seconde u (0 : l'office commence). */
  function poser(f, u, office) {
    const B = BANDE.marche, l = Math.hypot(f.px - f.ox, f.pz - f.oz), dep = -AVANT - VENIR + (f.ordre * 1.7) % 8, k = Math.min(1, Math.max(0, ((u - dep) * 1.05) / l)), fin = office.duree + RESTER + (f.ordre * 2.3) % 9, q = Math.min(1, Math.max(0, ((u - fin) * 1.05) / l)), v = u < fin ? k : 1 - q;
    f.visible = u > dep && q < 1; if (!f.visible) return; f.x = f.ox + (f.px - f.ox) * v; f.z = f.oz + (f.pz - f.oz) * v; f.y = H(f.x, f.z) + 0.01;
    if (v < 1) { f.angle = Math.atan2(f.px - f.ox, f.pz - f.oz) + (u < fin ? 0 : Math.PI); f.dessin = B.debut + (((k + q) * l / (CYCLE * 1.15 * f.taille)) % 1) * (B.nb - 1); return; }
    f.angle = Math.atan2(Math.sin(f.angle), Math.cos(f.angle)) * 0.92; if (u < 0) f.dessin = BANDE.incliner.debut; else if (u < office.duree) f.dessin = dessinOffice(office, f, u);
    else { const s = u - office.duree, T = BANDE.tailleur, E = BANDE.ecouter; const d = fin - u; f.dessin = d < 2.4 ? BANDE.lever.debut + (1 - d / 2.4) * (BANDE.lever.nb - 1) : s < 1.6 ? T.debut + (s / 1.6) * (T.nb - 1) : d < 4 ? T.fin - ((4 - d) / 1.6) * (T.nb - 1) : E.debut + ((s * 14) % (E.nb - 1)); }
  }
  return {
    groupes,
    maj() {
      const h = ctx.temps.heure, c = ctx.camera.position;
      for (let i = 0; i < groupes.length; i++) {
        const g = groupes[i]; let u = 1e9, office = null; if (Math.hypot(c.x - g.x, c.z - g.z) < VU) for (let k = 0; k < HEURES.length; k++) { const v = (h - HEURES[k].heure) * 60; if (v > -VENIR - AVANT && v < HEURES[k].office.duree + 45) { u = v; office = HEURES[k].office; } }
        const oui = !!office; if (g.troupe.groupe.visible !== oui) g.troupe.groupe.visible = oui; if (!oui) continue;
        if (u < g.avant) for (const f of g.F) f.pas = 0; g.avant = u; for (let k = 0; k < g.F.length; k++) poser(g.F[k], u, office); g.troupe.maj(ctx.camera);
      }
    },
    liberer() { for (const g of groupes) g.troupe.liberer(); },
  };
}
