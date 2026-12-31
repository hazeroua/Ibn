class_name DonneesFlore
extends Resource
## Plantes et pierres : pour chaque espèce, ses maillages du plus fin au plus simple. Voir outils/fabriquer_flore.gd.
## Couleur de sommet : rouge = planche + 16 x genre (0 bois ou pierre, 1 feuille, 2 herbe teintée), vert = souplesse,
## bleu = jour reçu dans la couronne, alpha = nuance propre à la feuille.

@export var formes: Dictionary[StringName, Array] = {}
