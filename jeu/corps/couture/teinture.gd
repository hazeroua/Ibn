extends "res://recit/teinture.gd"
## Dans le récit, Rachid garde sa tunique ocre. Le portrait reste libre
## pour le regard et le dialogue, indépendamment du niveau de la robe.
const Couture := preload("res://corps/couture/personne.gd")

func installer(c: CorpsAnime,tunique: bool) -> void:
	super.installer(c,tunique)
	set_process(false)
	if tunique:
		var habit := c.squelette.get_node(^"Habit") as MeshInstance3D
		Couture.teindre(habit,Color("a06b38").srgb_to_linear())
		var a := habit.mesh.surface_get_arrays(0)
		var tons: PackedColorArray=a[Mesh.ARRAY_COLOR]
		for ton in tons:
			if roundi(ton.a*255.)/64==1:
				touches+=1

func dechausser(oui: bool) -> void:
	super.dechausser(oui)
	set_process(false)
