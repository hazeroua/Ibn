# Reste à faire

État au 1er janvier 2027, commit `4525d35`. À lire avant de reprendre le travail. Relancer `node outils/garde-fous.mjs` pour avoir les chiffres du jour ; les journaux vont dans `.moteur/revue/pluie/controles`.

## Terminé et enregistré
- Ville fermée, bassins et puits creux, recoins comblés.
- Affichage au loin selon le niveau de qualité, montants de portes compris.
- Vrais mouvements pour tous les habitants, mains et prière comprises.
- Ordre des habits dans toutes les postures, 19 tenues.
- Sabots de Barq, pieds nus dans la mosquée.

## 1. Régressions du 1er janvier (en réparation)
- [ ] `gestes` : signal `mixer_applied` branché deux fois, `jeu/corps/couture/pans.gd`, fonction `_observer`.
- [ ] `pluie` : aucun bassin relevé (`eaux` vide), `jeu/lumiere/pluie/toitures.gd` et `pays.res`.
- [ ] `volumes` : 33 « série incomplète » et 23 « portée » depuis `bc769c6`. Vrais manques ou contrôle à adapter : pas encore établi.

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
1. Finir les trois régressions.
2. Visages à l'ombre.
3. Trous et fentes visibles depuis les rues, puis les appuis.
4. Le reste.

## Version jouable
`.jouable/jeu` est encore l'ancienne version. La remplacer demande l'accord de l'auteur tant que les garde-fous ne sont pas tous verts.
