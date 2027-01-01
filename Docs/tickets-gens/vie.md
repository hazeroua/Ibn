# Vie de rue — tickets de mise en scène
Chemins relatifs à jeu/foule sauf mention contraire. PROUVÉ désigne le chemin de code ou la mesure indiquée. SUPPOSÉ désigne son attribution à une prise sans télémétrie.

## V1 · Donner un objet et une conséquence à chaque geste
**À l'écran** — Main ouverte longtemps devant la fontaine, même silhouette au souk (1.1–2, 1.6, 3.3). Une vente peut se jouer seule.
**PROUVÉ** — activites.gd:49–65 choisit un achat d'après la place, sans exiger de vendeur présent. À 11 s on paie, à 15 s le panier change de maillage si le geste peut partir (donnees/boucles.gd:34, activites.gd:174–189). Aucun bien ne quitte l'étal. La cible ordinaire est un point à 69 cm devant soi, hauteur 1,04 m debout. Même l'offre augmente cette hauteur de 48 cm sans chercher de client.
À l'arrivée, l'horloge peut commencer à 94 % du cycle. Une ligne déjà franchie est consommée même si importance > 0 empêche le geste (activites.gd:124–128,152–176). Le repli porter → boire peut garder les mains libres (115–117). SUPPOSÉ pour les 8 s précises, les images seules ne donnent ni rôle ni film.
**Angle mort** — outils/essai_vie.gd:58,98–126 compte le nom de 12 gestes comme travail, même sans outil. Un voisin ou la pose parler suffit. Le verdict autorise 55 % d'immobiles hors travail, zéro travail et zéro dialogue si assez de gens marchent. Le rayon de 22 m inclut le hors-champ.
**Faire** — Remplacer dans activites.gd et donnees/boucles.gd la liste de secondes par les scènes V4. Réserver localement rôles, support, points de prise, objet unique et sortie avant entrée. Chaque phase avance sur événement du film validé par contact. En cas d'interruption, garder le propriétaire, reposer ou repartir chargé. Supprimer paiement autonome, remplissage magique, offre sans destinataire et repli boire à vide. Conserver tirage aléatoire et réserve, aucun historique de vie.
**Contrôle rouge** — Instancier achat avec panier devant étal vide, dérouler 22 s sans interruption. Refuser toute phase payer et toute augmentation du contenu sans retrait correspondant. Sur fenêtres muettes de 1 s mélangées, faire nommer action et cible par deux observateurs, viser ≥90 % d'accord correct par scène.
**Image attendue** — Même angle de la fontaine à 0, 1, 4 et 8 s, objet identifiable, main relâchée après dépose. **L · dépend de V4 pour la migration.**

## V2 · Finir la remise du pain et se séparer
**À l'écran** — Deux personnes se superposent au départ (1.8–9).
**PROUVÉ** — liens.gd:163–196,198–241 règle deux pauses sur une rencontre de 5,1–10,8 s ordinaire plus 0,10–0,68 s indépendantes. AIDER demande aider/charger, sans transfert. À expiration, rompre efface références et orientation sans attendre le retrait des bras ni réserver la sortie (50–59,80–85). passant_foule.gd:323–334 rend chacun disponible séparément. SUPPOSÉ que cette branche explique la traversée exacte, la superposition 2D ne prouve pas une intersection 3D.
**Angle mort** — Le compteur de discussion ignore la séparation et qui tient le pain.
**Faire** — Dans liens.gd, passant_foule.gd et circulation.gd remplacer la double minuterie par une fin commune. Une seule corbeille, prise confirmée avant changement d'attache en coordonnées monde, libération du donneur, pas oblique du receveur vers une sortie libre, puis départ du second. Si bloqué, attendre ou inverser l'ordre. Supprimer AIDER comme simulation de vente.
**Contrôle rouge** — Forcer AIDER avec pain, demander un changement unique de propriétaire, continuité de la trajectoire, aucun départ avant dégagement des mains, distance au sol ≥ somme des rayons pendant les 2 s suivantes, sortie gauche puis droite bloquée.
**Image attendue** — Profil et plongée à −0,5 / 0 / +0,5 / +2 s autour du lâcher, un pain suivi, deux chemins distincts. **L · V1.**

## V3 · Compter ce que voit le joueur, par lieu et par seconde
**À l'écran** — À 13 h sur la place, trois personnes suivies restent quatre secondes sans action confirmée selon le critère strict ci-dessous. Le compteur par nom donne pourtant 29 échantillons de travail.
**PROUVÉ · relevé court** — Godot 4.8 sans rendu, pas fixe 60 Hz, qualité 2, outils/visite.gd:11–64, graine 1347 réinitialisée, donnees/vie.cfg:3–5. Après 3 s d'installation, 16 observations espacées de 0,25 s par vue. Heure fixe, hors prière et états protégés. Torse à 1,18 m (0,79 assis), dans le champ à ≤22 m et rayon caméra→torse libre de décor. Ni occultation par un autre corps ni pixels vérifiés.
Colonnes exclusives par ordre de priorité, part des personnes × instants puis durée moyenne observée par épisode continu (sortie du champ et bords tronquent). N = numéros distincts / observations. Assis = moyenne simultanée. Brut = occurrences des 12 verbes de travail actifs avant filtres.
- Marche si déplacement horizontal >5,5 cm par quart de seconde. Travail si verbe actif et objet visible dans l'arbre, origine cadrée, attache dans la boîte locale élargie de 9 cm, ou marteau visible en état marteler.
- Dialogue si partenaires réciproques tous deux dans la vue à moins de 2,5 m, chacun orienté vers l'autre (cosinus >0,45), avec geste en cours chez au moins un. Un simple voisin ne suffit pas.
- Indéterminé = rien de lisible **confirmé par cette sonde**. Inclut repos, lecture, boisson et faux négatifs. Le relevé physique hors modificateur peut lire une autre pose que la main rendue (gestes/nuances.gd:225–228,246–251). Ne pas conclure que les mains ratent l'objet dans 148 cas, ni que tout le résidu est oisif.

| Vue et heure | N | Marche | Travail avec prise | Dialogue | Indéterminé | Assis | Brut |
|---|---:|---:|---:|---:|---:|---:|---:|
| place 9 h | 7 / 100 | 51,0 % · 1,82 s | 0 · — | 0 · — | 49,0 % · 3,06 s | 0 | 8 |
| souk 9 h | 11 / 176 | 14,8 % · 1,63 s | 2,8 % · 1,25 s | 0 · — | 82,4 % · 3,30 s | 2 | 34 |
| ruelle 9 h | 7 / 112 | 42,9 % · 1,71 s | 0 · — | 0 · — | 57,1 % · 2,00 s | 1 | 4 |
| place 13 h | 6 / 74 | 35,1 % · 2,17 s | 0 · — | 0 · — | 64,9 % · 4,00 s | 0 | 29 |
| souk 13 h | 8 / 115 | 37,4 % · 1,19 s | 0 · — | 0 · — | 62,6 % · 2,00 s | 1 | 22 |
| ruelle 13 h | 8 / 125 | 34,4 % · 1,54 s | 0 · — | 0 · — | 65,6 % · 2,28 s | 1 | 6 |
| place 17 h | 8 / 75 | 36,0 % · 0,96 s | 0 · — | 0 · — | 64,0 % · 4,00 s | 0 | 26 |
| souk 17 h | 9 / 139 | 32,4 % · 1,41 s | 10,8 % · 3,75 s | 0 · — | 56,8 % · 1,65 s | 1 | 35 |
| ruelle 17 h | 9 / 143 | 39,9 % · 1,58 s | 0 · — | 0 · — | 60,1 % · 2,39 s | 1 | 4 |
Sur 1 059 observations, 366 déplacements, 20 travaux confirmés par la sonde sur 168 verbes bruts, aucun dialogue strict, 673 indéterminées. Aucun trio visible de la même PlaceFoule en 144 instants. Aucun adossement scénarisé identifié, contact dos-mur non instrumenté. Ne pas extrapoler à la journée.
**Angle mort** — outils/essai_vie.gd:40–49,69–83,118–131 échantillonne par défaut un seul horaire par lieu, toutes les 0,5 s, cumule des compteurs recouvrants et fusionne les durées.
**Faire** — Remplacer ces compteurs de verdict par ceux du tableau dans outils/essai_vie.gd, ajouter une catégorie repos actif justifiée par une cible. Échantillonner après modification du squelette avec prise_vue, deuxième main, outil, support, visée et masque d'occultation du rendu. Conserver les intervalles censurés séparés et publier médiane, maximum et pire seconde par lieu.
**Contrôle rouge** — Injecter pose parler seule, geste payer sans panier et série de marcheurs devant un artisan figé 4 s. Exiger zéro faux positif et échec du lieu même si le total passe.
**Image attendue** — Grille 3 × 3, 1 s avant/après sans interface, puis version annotée avec cible et contact. **M pour compteurs, L pour validation rendue · indépendant.**
