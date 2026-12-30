// Ce que les gens ont sur eux, selon leur métier et leur âge : c'est ce qui raconte d'où ils viennent et où ils vont.
// À la ceinture ou à l'épaule, n'importe qui ; dans les mains, sur la tête ou dans le dos, seulement les passants (plus.passant), qui n'ont pas d'autre geste à faire.
// t.port.tient dit au maintien (ports.js) où vont les mains.
const TISSUS = ['#8a7a5e', '#6d5641', '#7b4a41', '#4a5c6b', '#636745', '#a39578', '#5d5b56', '#8f784f', '#5e4a3a', '#6b5a68'], PEAUX = ['#4a3122', '#5a4029', '#66503a', '#3f2b20'];

/** [part, objet] : ce qu'un passant porte, par sorte de gens. Le reste a les mains libres. */
const PORTE = {
  homme: [[0.1, 'couffin'], [0.07, 'tapis'], [0.05, 'ballot'], [0.05, 'livre'], [0.07, 'canne']], peuple: [[0.13, 'ballot'], [0.12, 'fagot'], [0.1, 'couffin'], [0.07, 'tapis'], [0.05, 'canne']], porteur: [[0.3, 'ballot'], [0.22, 'fagot'], [0.12, 'tapis']],
  vieux: [[0.62, 'canne'], [0.1, 'couffin']], savant: [[0.4, 'livre'], [0.16, 'canne']], etudiant: [[0.55, 'livre'], [0.08, 'couffin']], nomade: [[0.4, 'canne'], [0.16, 'ballot']], ado: [[0.2, 'couffin'], [0.12, 'fagot'], [0.12, 'livre']],
  femme: [[0.28, 'couffin'], [0.12, 'panier_tete'], [0.09, 'cruche_tete'], [0.11, 'bebe'], [0.05, 'ballot']], vieille: [[0.45, 'canne'], [0.2, 'couffin']], enfant: [[0.12, 'couffin']], fillette: [[0.15, 'couffin']],
};
/** Où vont les mains de qui porte l'objet. */
const MAINS = { canne: 'canne', couffin: 'couffin', livre: 'livre', tapis: 'epaule', ballot: 'sangles', fagot: 'sangles', bebe: 'noeud', panier_tete: 'tete', cruche_tete: 'tete' };

export function affairesDe(f, sorte, r, { age, passant }) {
  const un = (l) => l[Math.floor(r() * l.length)], dame = !!f.visage.femme, petit = sorte === 'enfant' || sorte === 'fillette', l = f.objets, couvert = f.coiffe?.type === 'voile' || (f.burnous && !f.burnous.rejete), libre = !couvert && !f.manteau;
  if (l.some((o) => o[0] === 'outre')) return;
  let charge = null;
  if (passant) { let x = r(); for (const [part, nom] of PORTE[sorte] ?? PORTE.homme) if ((x -= part) < 0) { charge = nom; break; } }
  // Sous une capuche ou un turban large, pas de cruche ; dans le dos d'un burnous, pas de fagot
  if ((charge === 'ballot' || charge === 'fagot') && (f.burnous || (dame && f.coiffe?.type === 'voile'))) charge = passant && r() < 0.5 ? 'couffin' : null;
  if (charge === 'bebe' && age > 0.6) charge = 'couffin';
  if (charge === 'tapis' && f.burnous?.capuche === 'haute') charge = 'canne';
  // Une main qui porte sort du manteau ; un long voile, lui, ne s'ouvre pas : on porte alors sur la tête, sans y mettre la main
  const mains = MAINS[charge];
  if (charge && f.burnous && !f.burnous.rejete) { if (f.burnous.capuche === 'haute') charge = null; else f.burnous.rejete = true; }
  const long = f.coiffe?.type === 'voile' && !f.coiffe.style; if (long && (mains === 'couffin' || mains === 'canne' || mains === 'livre')) charge = mains === 'couffin' ? 'panier_tete' : null;
  if (charge) {
    l.push([charge, { graine: Math.floor(r() * 1000), couleur: un(TISSUS), bande: un(TISSUS), sorte: Math.floor(r() * 3) }]); f.port.tient = MAINS[charge] === 'tete' && (long || r() < 0.3) ? 'droit' : MAINS[charge];
    if (charge === 'ballot' || charge === 'fagot') { f.voute += 0.16; f.port.lourd = 1; }
  }
  // À la ceinture et à l'épaule
  if (!petit && !dame) {
    const dos = charge === 'ballot' || charge === 'fagot';
    if (!dos && libre && r() < ({ savant: 0.12, etudiant: 0.3, nomade: 0.5, vieux: 0.16, porteur: 0.1, peuple: 0.22 }[sorte] ?? 0.24)) l.push(['besace', { couleur: un(TISSUS), bande: un([...TISSUS, null]), cote: un([1, -1]) }]);
    if (f.ceinture && libre) { if (r() < 0.38) l.push(['bourse', { couleur: un([...PEAUX, '#6b5a3c']), cote: un([1, -1]) }]); if (r() < ({ savant: 0.05, etudiant: 0.08 }[sorte] ?? 0.26)) l.push(['couteau', { couleur: un(PEAUX), cote: un([1, -1]) }]); if (r() < (sorte === 'nomade' || sorte === 'peuple' ? 0.34 : 0.1)) l.push(['gourde', { couleur: un(['#8a6a3c', '#7a5530', '#9a7a48']) }]); }
    if (!dos && charge !== 'tapis' && !f.burnous && !f.manteau && r() < ({ porteur: 0.4, peuple: 0.3, savant: 0.04 }[sorte] ?? 0.14)) l.push(['torchon', { couleur: un(['#b0a488', '#a39578', '#8d8371', '#7b6a58', '#6a7178']), cote: charge ? 1 : un([1, -1]) }]);
  } else if (dame && !petit && libre && r() < 0.3) l.push(['bourse', { couleur: un(TISSUS), cote: un([1, -1]) }]);
}
