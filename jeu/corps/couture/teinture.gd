extends "res://recit/teinture.gd"
## Dans le récit, Rachid garde sa tunique ocre. Le portrait reste libre
## pour le regard et le dialogue, indépendamment du niveau de la robe.
const Couture := preload("res://corps/couture/personne.gd")

func installer(c: CorpsAnime,tunique: bool) -> void:
	super.installer(c,tunique)
	set_process(false)
	if tunique:
		var habit := c.squelette.get_node(^"Habit") as MeshInstance3D
		Couture.teindre(habit,Color("d98c21").srgb_to_linear())
		var a := habit.mesh.surface_get_arrays(0)
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		for p in uv:
			if p.x>.001 and p.x<.56 and (p.y<.556 or (p.x<.383 and p.y<.824)):
				touches+=1

func dechausser(oui: bool) -> void:
	super.dechausser(oui)
	set_process(false)
