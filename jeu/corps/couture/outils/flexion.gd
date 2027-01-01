extends SkeletonModifier3D
## La flexion précède le relevé des os de la pose accroupie.
func _process_modification_with_delta(_dt: float) -> void:
	preload("res://corps/couture/pans.gd").plier(get_skeleton(),1.0)
