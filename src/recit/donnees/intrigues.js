/**
 * Les intrigues : ce qui se trame à Tunis. Un visage, un enjeu, et une réponse qu'on vit.
 * `si` : ce qui la fait naître (un tableau : l'une ou l'autre suffit). `fin` : ce qui la dénoue, sinon une réplique qui y `repond`.
 * `texte` : la question, lue une fois à l'écran. `carnet` : comme il le raconte à un ami. `su` : une fois dénouée.
 * `rachid`, `rachidFin` : ce que Rachid griffonne à côté.
 */
export const INTRIGUES = [
  { id: 'poussiere', statut: 'F', si: { apres: 'm2_matin', avant: 'm2_tambours' }, fin: { apres: 'm2_tente' },
    texte: 'Qui soulève toute cette poussière, à l’ouest ?', carnet: 'Il y a de la poussière à l’ouest. Rachid dit que c’est le vent. Il n’y a pas de vent.', su: 'Ce n’était pas le vent.', rachid: 'C’EST le vent.', rachidFin: 'Bon.' },
  { id: 'hamdan', statut: 'F', si: { histoire: true, apres: 'm2_matin' },
    texte: 'Qui a prévenu Hamdan ?', carnet: 'Hamdan nous attendait, pour les figues. Quelqu’un a parlé.', su: 'C’est Nour. Pour une sardine.', rachid: 'Je soupçonne le chat.', rachidFin: 'JE L’AVAIS DIT.' },
  { id: 'puits', statut: 'F', si: [{ fait: 'corde_mouillee' }, { fait: 'traces' }],
    texte: 'Qui vient au Vieux Puits, la nuit ?', carnet: 'Quelqu’un tire l’eau de Mbarka, la nuit. Il court, et il a peur.', su: 'Il s’appelle Idriss. Mbarka lui apprend les seaux.', rachid: 'Un djinn. Vas-y seul.', rachidFin: 'J’aurais préféré un djinn.' },
  { id: 'bateau', statut: 'P', aVerifier: true, si: { fait: 'bateau' },
    texte: 'Pourquoi Bou Saïd a-t-il si peur de ce bateau ?', carnet: 'Il y a un bateau au large. Bou Saïd dit qu’il ne l’a pas vu. Il l’a dit trois fois.', su: 'Son frère est à bord. On ne les laisse pas descendre.', rachid: 'Il lui doit de l’argent.', rachidFin: 'Pardon, Bou Saïd.' },
  { id: 'nuit', statut: 'F', si: { histoire: true, apres: 'libre' }, fin: { fait: 'secret_rachid' },
    texte: 'Où va Rachid, la nuit ?', carnet: 'Rachid n’est pas chez lui, la nuit. Sa mère le croit chez moi. La mienne aussi.', su: 'Il apprend la lance avec un soldat de Fès. J’ai juré de me taire.', rachid: 'Je dors. Arrête de chercher.', rachidFin: 'Et tu l’ÉCRIS ?!' },
  { id: 'mule', statut: 'F', si: [{ apres: 'm2_tente', fait: 'mule' }, { fait: 'mule_rumeur' }], fin: { fait: 'abili' },
    texte: 'Qui est le vieil homme à la mule ?', carnet: 'Un vieil homme est arrivé derrière l’armée, sur une mule. Il dit que j’en ai oublié un.', su: 'Il s’appelle al-Abili. La mule refuse de donner son nom.', rachid: 'Quelle mule ?', rachidFin: 'QUELLE MULE ?!' },
];
