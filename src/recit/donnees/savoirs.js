/** Ce qu'Abd al-Rahman ramasse et griffonne. Statuts : H historique, P plausible, F fiction. */

/**
 * Les douze trouvailles du monde. `phrase` : douze mots au plus, jamais une morale.
 * `gain` : ce qu'on emporte ou ce qui s'ouvre. `note` : ce que le récit retient (condition `fait`).
 */
export const OBSERVATIONS = [
  { id: 'lac', nom: 'Le lac de Tunis', invite: 'Regarder les flamants', statut: 'P', phrase: 'Ils s’envolent tous d’un coup. Lequel a décidé ?', gain: 'Une plume rose, dans ta poche.' },
  { id: 'carthage', nom: 'Les ruines de Carthage', invite: 'Fouiller les pierres', statut: 'F', phrase: 'Une lampe encore tiède, tournée vers la mer. Qui est passé ?', gain: 'Quelqu’un fait des signes à un bateau.', note: 'lampe' },
  { id: 'sebkha', nom: 'La sebkha', invite: 'Fixer l’horizon', statut: 'P', phrase: 'Le lac a disparu. Il reste des pas. Quelqu’un courait.', gain: 'Les traces filent vers le Vieux Puits.', note: 'traces' },
  { id: 'oliveraie', nom: 'Les oliveraies', invite: 'S’approcher du pressoir', statut: 'F', phrase: 'Quelqu’un dort dans le pressoir. Il ronfle mieux que Rachid.', gain: 'Une poignée d’olives, dans ta poche.' },
  { id: 'village', nom: 'Le village de l’Ariana', invite: 'Observer la noria', statut: 'P', phrase: 'L’âne s’arrête dès qu’on ne regarde plus. Je l’ai vu.', gain: 'Une rose de l’Ariana, dans ta poche.' },
  { id: 'puits', nom: 'Le Vieux Puits', invite: 'Toucher la corde', statut: 'F', phrase: 'La corde est mouillée. Mbarka n’a encore rien tiré. Qui, alors ?', gain: 'Il faudrait revenir la nuit.', note: 'corde_mouillee' },
  { id: 'aqueduc', nom: 'L’aqueduc de Zaghouan', invite: 'Regarder sous les arches', statut: 'P', phrase: 'On peut ramper dedans. Rachid va être jaloux.', gain: 'Un raccourci, de la ville à la montagne.' },
  { id: 'montagne', nom: 'Le djebel Zaghouan', invite: 'Regarder autour de soi', statut: 'P', phrase: 'Un coquillage. Tout là-haut. Qui l’a monté ?', gain: 'Un coquillage de pierre, dans ta poche.' },
  { id: 'marabout', nom: 'Le marabout', invite: 'S’arrêter un instant', statut: 'F', phrase: 'La chaux est fraîche. Personne n’a vu le peintre.', gain: 'De la chaux plein la manche.' },
  { id: 'nomades', nom: 'Le campement nomade', invite: 'Observer le campement', statut: 'P', phrase: 'Une tente s’envole. Vingt personnes courent. Une chèvre aussi.', gain: 'Un nœud que personne ne sait défaire.' },
  { id: 'oasis', nom: 'L’oasis', invite: 'Écouter l’eau', statut: 'F', phrase: 'Un oiseau m’a volé une datte. Devant moi. En marchant.', gain: 'Des dattes, dans ta poche. Moins une.' },
  { id: 'caravane', nom: 'La caravane', invite: 'Approcher la chamelle de tête', statut: 'F', phrase: 'Elle s’appelle Patience. Elle m’a craché dessus.', gain: 'Moussa peut t’emmener à l’oasis.' },
];

/** Derrière la dernière page, pour les curieux. `si` : quand le texte s'écrit. Chaque passage porte son statut. */
export const LIVRETS = [
  { titre: 'Les armées trop grandes', si: (e) => e.idees.includes('possible'), rubriques: [
    { statut: 'H', texte: 'Ibn Khaldoun a vraiment écrit là-dessus. Dans la Muqaddima, il se moque des historiens qui recopient des armées géantes sans se demander où elles auraient dormi, ni ce qu’elles auraient mangé.' },
    { statut: 'H', texte: 'En 1347, le sultan de Fès Abu al-Hasan a vraiment pris Tunis. Ibn Khaldoun avait quinze ans.' },
    { statut: 'F', texte: 'Le puits aux quatre cents chevaux, les soixante feux et le duel contre Bou Saïd sont inventés.' },
  ] },
  { titre: 'Vrai, possible, inventé', si: () => true, rubriques: [
    { statut: 'H', texte: 'Ibn Abd al-Salam a vraiment enseigné le droit à Ibn Khaldoun. Al-Abili, son grand maître, est vraiment arrivé à Tunis avec l’armée du sultan. La rencontre avec Tamerlan devant Damas, et la descente du rempart au bout d’une corde, Ibn Khaldoun les raconte lui-même.' },
    { statut: 'P', texte: 'Le souk, le puits, la caravane, le port : des gens de ce temps ont pu vivre et parler ainsi.' },
    { statut: 'F', texte: 'Rachid, Younes, Hamdan, Bou Saïd, Mbarka, Nour, Barq, la mule et le chat Sultan sont inventés. Ce que disent les deux maîtres aussi.' },
  ] },
];
export const NOMS_STATUTS = { H: 'Historique', P: 'Plausible', F: 'Fiction' };
