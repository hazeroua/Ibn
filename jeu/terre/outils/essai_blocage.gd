extends Node3D
## Contrôle rapide de la navigation du dehors, sans galop :
##   node outils/godot.mjs lancer res://terre/outils/essai_blocage.tscn 20


func _ready() -> void:
	add_child((load("res://terre/terre.tscn") as PackedScene).instantiate())
	_sonder.call_deferred()


func _sonder() -> void:
	var carte := get_world_3d().navigation_map
	if "--synchrone" in OS.get_cmdline_user_args():
		NavigationServer3D.map_set_use_async_iterations(carte, false)
	for r in NavigationServer3D.map_get_regions(carte) if "--synchrone" in OS.get_cmdline_user_args() else []:
		NavigationServer3D.region_set_use_async_iterations(r, false)
	var debut := Time.get_ticks_msec()
	for t in 100000:
		OS.delay_msec(16)
		await get_tree().physics_frame
		if Time.get_ticks_msec() - debut > 15000 or (NavigationServer3D.map_get_iteration_id(carte) > 0 and NavigationServer3D.map_get_closest_point(carte, Vector3(-300, 24, 324)).distance_to(Vector3(-300, 24, 324)) < 4.0):
			print("carte prête au pas ", t, ", ", Time.get_ticks_msec() - debut, " ms")
			break
	print("active ", NavigationServer3D.map_is_active(carte), " tour ", NavigationServer3D.map_get_iteration_id(carte), " régions ", NavigationServer3D.map_get_regions(carte).size(), " case ", NavigationServer3D.map_get_cell_size(carte))
	for p: Vector3 in [Vector3(190, 12, 2), Vector3(0, 12, 172), Vector3(-300, 24, 324)]:
		print(p, " -> ", NavigationServer3D.map_get_closest_point(carte, p))
	var r := NavigationServer3D.map_get_regions(carte)
	if r.size():
		print("première région : activée ", NavigationServer3D.region_get_enabled(r[0]), " couches ", NavigationServer3D.region_get_navigation_layers(r[0]), " bornes ", NavigationServer3D.region_get_bounds(r[0]))
	for couche: int in [1, 2]:
		print("trajet ", couche, " : ", NavigationServer3D.map_get_path(carte, Vector3(0, 12, 172), Vector3(-15, 14, 228), true, couche).size(), " points")
	get_tree().quit()
