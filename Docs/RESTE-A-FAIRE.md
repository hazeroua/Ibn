# Reste à faire

État au 1er janvier 2027, après les réparations du soir. À lire avant de reprendre le travail. Relancer `node outils/garde-fous.mjs` pour avoir les chiffres du jour ; les journaux vont dans `.moteur/revue/pluie/controles`.

## 0. D'abord : les gens
**Priorité n° 1 de l'auteur.** Habits, démarches, mains, vie de la rue : `Docs/TICKETS-GENS.md`. Tout le reste de cette liste passe après.

## Terminé et enregistré
- Ville fermée, bassins et puits creux, recoins comblés.
- Affichage au loin selon le niveau de qualité, montants de portes compris.
- Habitants et habits : notés terminés à tort le 1er janvier, rouverts dans `Docs/TICKETS-GENS.md`.
- Sabots de Barq, pieds nus dans la mosquée.

## 1. Régressions du 1er janvier
- [x] `gestes`, `pluie` et `volumes` : réparés et confirmés par le contrôle général.
- [ ] `démarches` : rare, un échec sur cinq passages. Deux voisins de la ruelle prennent la même pose à moins de 2,1 m, à 17 h (posture 7, `essai_allures.gd`).

- [ ] Visages à l'ombre : essai du 1er janvier refusé. Il éclaircissait bien, mais les peaux foncées devenaient roses dans la mosquée, et son contrôle disait 0 défaut. À reprendre en exigeant que l'ordre et la teinte des peaux restent ceux du plein jour (essai gardé dans `.moteur/revue/ombre`).

## 2. Anciennes alertes de la ville
- [ ] `volumes`, 1 545 cas : 354 appuis, 331 collisions, 325 dos, 255 fentes, 116 revers, 99 trous, 63 rives, 2 attaches.
- [ ] `intégrité`, 4 305 cas : 3 533 collisions, 341 appuis, 255 fentes, 174 trous, 2 attaches. Les deux contrôles se recoupent.
- Commencer par ce qui se voit : le trou du mur en (-45.6, 13.55, 22.5), puis les appuis du souk des laines en (30, 15.9, 35.3) et (30, 15.9, 59.3).
- Chercher la cause par famille, jamais objet par objet.

## 3. Fermeture du jeu
- [ ] 37 objets non libérés dans `verifier`, 16 dans `démarrage`.

## 4. Défauts vus en image
- [ ] Visages et mosquée trop sombres, carrés sombres dans les ombres. La règle 7 n'a pas encore de contrôle.
- [ ] Petite fente sombre sur une tunique bleue, coudes un peu anguleux de très près.
- [ ] Ballots trop réguliers.
- [ ] Blocage de 0,7 s mesuré une fois au galop, cause inconnue, non revu depuis.
- [ ] Ultra sous 30 images par seconde au souk sur la puce intégrée. Belle est le réglage conseillé.

## 5. Ensuite
- [ ] Repères de Tunis écrits en dur à déplacer auprès de `Monde.LIEUX` : `rues.gd`, `place_foule.gd`, `priere_foule.gd`, `barq.gd`, `terrain.gd`.
- [ ] Route vers Fès, lots 2 et 3 : `Docs/ROUTE-DE-FES.md`.
- [ ] Voix, sons et musiques, combats : mis de côté par l'auteur.

## Ordre conseillé avec peu de moyens
1. Visages à l'ombre.
2. Deux voisins dans la même pose.
3. Trous et fentes visibles depuis les rues, puis les appuis.
4. Le reste.

## Version jouable
`.jouable/jeu` est la nouvelle version depuis le 1er janvier 2027 au soir (accord de l'auteur) ; l'ancienne reste dans `.jouable/ancienne-0101`. Les garde-fous gardent des refus anciens (intégrité, volumes, objets non libérés) à traiter.
