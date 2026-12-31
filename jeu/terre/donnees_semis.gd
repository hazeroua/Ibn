class_name DonneesSemis
extends Resource
## Où sont les arbres, arbustes, pierres et murets. Voir outils/fabriquer_semis.gd.

## Espèce -> douze nombres par plante, dans l'ordre de MultiMesh.buffer.
@export var places: Dictionary[StringName, PackedFloat32Array] = {}
## Troncs et gros blocs qui arrêtent les corps : x, y, z et rayon.
@export var troncs: PackedVector4Array
## Coins de champ où `decors` peut poser quelque chose, et haltes : x, y, z et angle.
@export var coins: PackedVector4Array
@export var haltes: PackedVector4Array
