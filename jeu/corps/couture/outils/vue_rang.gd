extends "res://essais/tournee.gd"
## Reprendre la douzième vue de la première partie de la tournée.
## Les étapes précédentes se jouent au même pas, sans tirage intermédiaire.
func _enter_tree() -> void:
	get_viewport().disable_3d=true
	RenderingServer.render_loop_enabled=false

func gens() -> void:
	cam.far=16.
	get_window().size=TAILLE
	get_window().position=Vector2i(-14000,-14000)
	get_viewport().scaling_3d_mode=Viewport.SCALING_3D_MODE_BILINEAR
	get_viewport().scaling_3d_scale=1.
	await super.gens()

func saisir() -> void:
	muet=DisplayServer.get_name()=="headless" or numero!=11
	if not muet:
		get_viewport().disable_3d=false
		RenderingServer.force_draw.call_deferred()
	await super.saisir()
