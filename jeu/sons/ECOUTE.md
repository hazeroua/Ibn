# Les sons de Tunis

La portée est en mètres et le gain est un maximum linéaire avant atténuation par distance, réglages et fondus. Les prises proviennent des enregistrements CC0 déjà recensés dans `ressources/LICENCES.md`. Les archives en double restent disponibles dans le dépôt. Le mix ne charge pas la seconde prise de foule.

| Son | Cause et emplacement | Portée | Gain | Déclenchement |
|---|---|---:|---:|---|
| Pas à pied | Le héros au sol | 30 | 0,22 | Distance parcourue selon l’allure, prise pierre, terre ou sable |
| Réception | Le héros revient au sol | 30 | 0,28 | Après plus de 0,35 s en l’air |
| Sabots sur dalles | Appui de Barq, au sabot | 34 | 0,28 | Prises de pas ou de galop dur, nuance selon l’allure et le membre |
| Sabots sur terre | Appui de Barq, au sabot | 34 | 0,28 | Prises de chemin de terre, cadence donnée par l’animation |
| Sabots sur herbe | Appui de Barq sur le couvert végétal | 34 | 0,22 | Prises isolées de galop dans les hautes herbes, même au pas |
| Sabots dans l’eau | Appui de Barq dans une flaque ou sur le bord immergé | 34 | 0,22 | Extraits alternés de 0,15 s dans une prise de gouttes dans une flaque, à chaque appui |
| Souffle | Tête de Barq | 16 | 0,15 | Sur un appui au galop, espacé de 2,4 à 3,7 s |
| Tapis de selle | Tissu de l’équipement de Barq | 8 | 0,07 | Appui antérieur au trot ou au galop, espacé de 1 à 1,9 s |
| Ébrouement et hennissement | Tête de Barq | 55 | 0,23 | Ébrouement animé ou réponse à un sifflement après 0,7 s |
| Rumeur du souk et des rues (coupée depuis le 1er janvier, `rumeur = false`) | Passant visible le plus proche dans un groupe, pondéré par le nombre et la distance des passants | 38 | 0,23 | Fragments de 13 s avec fondus et départs variables. Gain nocturne à 25 % |
| Marteau | Marteau porté par un artisan qui joue le geste de marteler | 11 | 0,14 | Le jour, coups espacés de 0,8 à 2,4 s, sous réserve d’une voix libre |
| Fontaine | Fontaine visible | 23 | 0,22 | Eau par fragments de 16 s avec fondus et courtes respirations |
| Vent | Herbe, suivant le vent du ciel et l’onde de la prairie | 18 | 0,17 | Fragments de 11 s, sensibles à la densité d’herbe et à la rafale |
| Oiseaux | Arbre ou palmier proche | 32 | 0,14 | Jour, fragments de 5,5 s espacés de 6 à 16 s |
| Grillons | Buisson ou roseaux proches | 21 | 0,12 | Nuit, fragments de 8 s espacés de 4 à 11 s |
| Lac | Eau visible au niveau zéro, échantillonnée depuis la rive proche | 22 | 0,18 | Fragments fondus de 14 s d’une prise de petites vagues |
| Moutons | Troupeau visible de l’Estive | 29 | 0,18 | Un bêlement tous les 8 à 20 s à proximité, plus doux la nuit |
| Appel à la prière | Minaret de la Zitouna | 1 500 | 0 dB au plafond | Signal de prière, le suivant attend si le premier joue. Fichier d’origine, hauteur et rythme conservés |

Les nappes ne bouclent pas. Les sabots alternent les prises, avec de petites variations de hauteur. L’alternance des deux plages de la prise d’eau évite de répéter le même extrait humide. Le froissement de selle vient d’une prise de tissu. Les prises présentes ne contiennent ni cuir de harnais ni sabot enregistré dans l’eau.

Le souk gagne progressivement son caractère couvert à l’entrée. Deux murs proches réduisent davantage les aigus dans une ruelle. Le livre et la carte mettent le monde en pause et font descendre les trois bus du monde de 16 dB. L’appel réduit le bus Ambiance de 12 dB en plus. Le réglage Ambiances continue d’agir sur le bus de volume prévu par les préférences et Son sur le bus maître. Aucune musique.

Le budget est de 12 voix, dont trois pour le décor. La recherche de sources se fait quatre fois par seconde. L’étape est audio, donc elle ajoute zéro triangle, zéro appel de dessin et zéro octet de texture à toutes les qualités. À titre d’ordre de grandeur, en supposant une ville chargée et un processeur moyen, compter environ 0,1 à 0,4 ms par image à 60 i/s avant, puis 0,1 à 0,5 ms après, mixage et décodage compris. Ce sont des estimations, le coût des requêtes physiques et du décodage dépend de la scène et de la machine.

Le bilan sans fenêtre utilise des repères contrôlés pour la place, le souk, la ruelle, le champ, le lac et les appuis de Barq. La ruelle utilise de vrais colliders. Les ports d’intégration sont `Monde.pret`, `Barq.foulee`, la pause du livre et le bus de préférences, déjà connectés. Le ciel peut appeler `Sons.regler_vent` avec le même vecteur que le nuanceur pour partager directement la donnée.

