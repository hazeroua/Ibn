extends SkeletonModifier3D
## Même prise à deux doigts que sur le plateau du marchand.
var bras := preload("res://foule/gestes/bras.gd").new()
var fruit := Vector3.ZERO
var temps := 0.0
var ecart := INF
var intention: StringName
var vers := Vector3.ZERO

## Comme pour les vendeurs, laisser les plis des épaules et des coudes
## suivre le geste définitif. Seul notre modificateur change de rang.
static func attacher(s: Skeleton3D, geste: SkeletonModifier3D) -> void:
	const Drape := preload("res://corps/drape.gd")
	s.add_child(geste)
	for autre in s.get_children():
		if autre is Drape:
			s.move_child(geste,autre.get_index())
			return

func saluer(geste: String, cible: Vector3) -> void:
	temps = 0
	vers = cible
	intention = &"montre" if geste=="montrer" else &"bonjour"
	active = true
	bras.oublier()

func _ready() -> void:
	bras.reperer(get_skeleton(),1)
	bras.equiper(&"")
	active = false

func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if intention!=&"":
		temps += delta
		bras.ponctuer(intention,vers,temps/1.94,.88,delta,1.94,true)
		if temps>=1.94:
			active = false
		return
	var torse := s.get_bone_parent(bras.epaule)
	var cible := s.get_bone_global_pose(torse).affine_inverse()*s.to_local(fruit)
	bras.doser(cible,temps,delta,true)
	if temps>.43 and temps<.57:
		ecart = s.to_global(bras.attache().origin).distance_to(fruit)
