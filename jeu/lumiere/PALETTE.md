# Palette

La règle : **les murs restent calmes, les étoffes, les portes et le ciel chantent.** Le fade et le tout-ocre sont refusés, le criard aussi.

| Nom | Teinte | Pour quoi |
|---|---|---|
| Chaux | `#EDE4D3` | la plupart des murs de Tunis ; c'est le blanc le plus clair du jeu |
| Chaux rosée | `#E2C4A8` | un mur sur cinq, bas des murs, reprises d'enduit |
| Ocre | `#C98B4A` | pisé, murs d'enceinte, maisons des champs |
| Pierre | `#B9A489` | portes de ville, mosquées, colonnes, dallage (assombrir de 15 % au sol) |
| Bois | `#7A4B2B` | poutres, étals, charrettes |
| Porte bleue | `#1F5F8B` | portes et volets, une maison sur trois |
| Porte verte | `#2E7355` | portes, mosquées et tuiles vernissées |
| Garance | `#B5322D` | tapis, ceintures, harnais : la couleur forte |
| Safran | `#E3A02B` | foulards, auvents, épices |
| Indigo | `#2C3F8C` | burnous, robes, tentures |
| Prune | `#7B3358` | robes, coussins, laine des teinturiers |
| Laine écrue | `#D9C7A3` | habits simples, tentes, cordes |
| Olivier | `#7C8B52` | oliviers, figuiers, herbes sèches |
| Feuille vive | `#4E7F35` | jardins, vignes, palmes, cultures arrosées |
| Terre rouge | `#A4623A` | champs et chemins (terre mouillée : `#6E4028`) |

## S'en servir
- `Matieres.creer(&"laine", Color("b5322d"))` : la couleur moyenne de la matière est celle du tableau. Ne pas l'éclaircir pour compenser l'ombre, la lumière s'en charge.
- **Varier** autour d'une teinte : clarté ± 12 %, jamais la même valeur sur deux voisins.
- **Doser** une vue de ville : environ 70 % de murs et de sol, 20 % de bois, pierre et feuillage, 10 % de couleurs fortes, groupées (un étal, un groupe de gens) plutôt que semées partout.
- Pas de blanc pur ni de noir pur : entre `#2A211C` et la chaux. Pas de saturation au-dessus de celle du tableau : l'étalonnage en rajoute déjà un peu.
- **Peaux** : elles sont à `corps`. Aucune lumière ne les colore exprès ; ne pas les saturer pour les réchauffer.
- **Feu et lampes** : `#FFB066`. Une matière qui brille la nuit prend cette teinte, jamais du jaune pur.
