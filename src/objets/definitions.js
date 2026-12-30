import { HISTOIRE } from '../regions/region.js';

/**
 * Les objets du premier chapitre. Chacun sert à quelque chose, ou raconte quelqu'un.
 *
 *   nom     ce qu'on en dit à voix haute         ligne   ce qu'Abd al-Rahman en a écrit
 *   dos     ce qu'on découvre en le retournant   statut  H historique, P plausible, F fiction
 *   place   [x, z, angle] sur l'étoffe, en mètres et radians : un désordre posé à la main
 *   main    { p, r, k? } position, rotation et taille dans la paume droite     prise : façon de fermer les doigts
 *   max     nombre d'exemplaires montrés sur l'étoffe quand il y en a plusieurs
 */
export const OBJETS = {
  figue: {
    nom: 'Une figue de Djerba', pluriel: 'Des figues de Djerba', statut: 'F', max: 9, place: [-0.3, 0.13, 0.4],
    ligne: 'Neuf figues. Rachid dit que c’est sa part que je porte.', dos: 'Un coup de dent. Ce n’est pas le mien.',
    main: { p: [0, -0.01, 0.02], r: [0, 0, 1.2] }, prise: 'piece',
  },
  lanterne: {
    nom: 'La lanterne', statut: 'P', place: [0.33, -0.17, 0.5],
    ligne: 'Elle éclaire à cinq pas. Au sixième, on se débrouille.', dos: 'Une bosse. Rachid dit que c’est la lanterne qui a commencé.',
    main: { p: [0, -0.2, 0], r: [0, 0, 0] }, prise: 'poing', gauche: true,
  },
  huile: {
    nom: 'La fiole d’huile', statut: 'P', place: [0.445, 0.02, 0.9],
    ligne: 'De l’huile d’olive. En cas de famine, on lira dans le noir.', dos: 'Le bouchon est mâché. Je préfère ne pas savoir.',
    main: { p: [0, -0.05, 0.015], r: [0, 0, 0] }, prise: 'poing',
  },
  corde: {
    nom: 'Une corde', statut: 'P', place: [-0.385, -0.15, 0.3],
    ligne: 'Douze coudées. Hamdan en a compté treize, avant de me la prêter.', dos: 'Un nœud que je ne sais pas défaire. Donc un bon nœud.',
    main: { p: [0, -0.07, 0.02], r: [1.5, 0, 0.2] }, prise: 'poing',
  },
  calame: {
    nom: 'Le calame et l’encrier', statut: 'P', place: [0.03, -0.215, -0.35],
    ligne: 'Pour noter ce que je vois. Et pour tacher ce que je porte.', dos: 'Mon maître y a gravé un trait. Il dit que c’est mon niveau.',
    main: { p: [0, -0.02, 0.02], r: [0, 1.2, 0], k: 0.9 }, prise: 'poing',
  },
  licol: {
    nom: 'Un bout de licol coupé', statut: 'F', place: [-0.02, 0.185, 0.25],
    ligne: 'Coupé net, au couteau. On ne coupe pas un licol quand on a le temps.', dos: 'Deux poils blancs, pris dans la boucle. Une mule ?',
    main: { p: [0, -0.02, 0.01], r: [0.3, 0, 1.4], k: 1.2 }, prise: 'poing',
  },
  de: {
    nom: 'Un dé perdu', statut: 'F', place: [0.185, 0.215, 0.7],
    ligne: 'Il tombe toujours sur six. Quelqu’un, dans cette armée, est très riche.', dos: 'Sous le six, un grain de plomb. Voilà le miracle.',
    main: { p: [0.004, 0.012, 0.03], r: [0.4, 0.3, 0.2] }, prise: 'piece',
  },
  cendre: {
    nom: 'Un chiffon de cendre', statut: 'F', place: [-0.17, -0.005, -0.4],
    ligne: 'La cendre d’un feu de l’armée. Ma mère va croire que je fais le ménage.', dos: 'Un noyau de datte, brûlé. Ils n’ont même pas fini de manger.',
    main: { p: [0, -0.015, 0.02], r: [0, 0, 0], k: 0.9 }, prise: 'poing',
  },
  gourde: {
    nom: 'La gourde de Mbarka', statut: 'F', place: [-0.2, -0.225, 1.1],
    ligne: 'Elle me l’a prêtée. Elle a dit « prêtée » trois fois.', dos: 'Quatre cents petits traits au couteau. Un par cheval ?',
    main: { p: [0, -0.1, 0.02], r: [0, 0, 0] }, prise: 'poing',
  },
  lettre: {
    nom: 'Une lettre sans signature', statut: 'F', place: [0.19, -0.07, -0.25],
    ligne: 'Pas de nom, pas de date, et une seule faute. J’en connais un qui la fait toujours.', dos: 'Le cachet a été brisé, puis recollé. Je ne suis pas le premier.',
    main: { p: [0, 0.03, 0.03], r: [1.3, 0, 0.2] }, prise: 'piece',
  },
  dirham: {
    nom: 'Un dirham', pluriel: 'Quelques dirhams', statut: 'H', max: 6, place: [0.3, 0.125, 0.2],
    ligne: 'Carrés, comme mon grand-père. Ils ne roulent pas : ils partent en marchant.', dos: 'Un bord est rogné. Le voleur a pris l’épaisseur d’un cheveu.',
    main: { p: [0, 0.01, 0.035], r: [1.2, 0, 0.4] }, prise: 'piece',
  },
  pain: {
    nom: 'Un pain', statut: 'P', place: [0.055, 0.02, 0.6],
    ligne: 'Ma mère en a mis un. Rachid l’a senti à travers le cuir.', dos: 'Un creux, de la taille d’un pouce. La boulangère signe toujours.',
    main: { p: [0, 0.03, 0.06], r: [1.35, 0, 0] }, prise: 'corde',
  },
  cle: {
    nom: 'La clé de la terrasse', statut: 'F', place: [-0.425, 0.045, 1.25],
    ligne: 'Elle n’ouvre qu’une porte. Rachid passe par le mur.', dos: 'De la cire, dans les dents. Quelqu’un en a pris l’empreinte.',
    main: { p: [0, 0, 0.03], r: [0, 1.5, 0.3] }, prise: 'piece',
  },
  chapelet: {
    nom: 'Un chapelet trouvé', statut: 'F', place: [-0.13, 0.25, -0.2],
    ligne: 'Trouvé par terre. Quelqu’un le cherche, ce soir.', dos: 'Un grain n’est pas du même bois. On l’a réparé avec soin.',
    main: { p: [0, -0.05, 0.02], r: [1.5, 0, 0], k: 0.9 }, prise: 'poing',
  },
  echec: {
    nom: 'Une pièce d’échecs', statut: 'F', place: [0.42, 0.2, 0.3],
    ligne: 'Un cavalier. Le jeu l’attend quelque part, et quelqu’un triche avec un caillou.', dos: 'Le socle est usé d’un seul côté. Son joueur avançait toujours à gauche.',
    main: { p: [0, -0.01, 0.03], r: [0, 0, 0] }, prise: 'piece',
  },
  sardine: {
    nom: 'La sardine de Nour', statut: 'F', place: [-0.36, 0.245, 0.15],
    ligne: 'Pour le chat. Le chat le sait. Tous les chats le savent.', dos: 'Elle me regarde aussi de ce côté-là.',
    main: { p: [0, -0.05, 0.03], r: [0, 0, 1.5] }, prise: 'piece',
  },
};
/** Ce qu'on a sur soi en sortant de chez ses parents. */
export const DEPART = { lanterne: 1, huile: 1, calame: 1, dirham: 5, pain: 1, cle: 1 };
/** Ce que l'histoire met d'elle-même dans le sac, à la fin d'une étape. */
export const PAR_ETAPE = HISTOIRE ? { m1_figues: { figue: 9 } } : {};
/** Ce qui traîne dans le monde, à l'ancre donnée. `x, y, z` : décalage. `des` : pas avant cette étape. */
export const PAR_TERRE = [
  { id: 'chapelet', ancre: 'zitouna_place', dx: 3.4, dz: 4.2 }, { id: 'echec', ancre: 'bavard1', dx: 1.3, dz: 1.9 }, { id: 'lettre', ancre: 'bavard6', dx: -3.2, dz: 1.1, des: 'm2_matin' },
  { id: 'licol', ancre: 'bivouac_licol', dx: 0.55, dz: -0.35 }, { id: 'de', ancre: 'bivouac_de', dx: 1.25, dz: 0.95 }, { id: 'cendre', ancre: 'bivouac_repas', dx: 0.9, dz: 0.4 },
];
export const NOMS = Object.keys(OBJETS);
