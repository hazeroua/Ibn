extends MeshInstance2D
## Le livre immobile ne soumet aucune bande. Le maillage sert dans les deux sens.

const BANDES := 48
var _papier := ShaderMaterial.new()
var _mouvement: Tween


func _ready() -> void:
	hide()
	_papier.shader = preload("res://ecrans/feuillet.gdshader")
	material = _papier
	var points := PackedVector2Array()
	var faces := PackedInt32Array()
	for i in BANDES + 1:
		var u := float(i) / BANDES
		points.append(Vector2(u, 0.0))
		points.append(Vector2(u, 1.0))
		if i < BANDES:
			var a := i * 2
			faces.append_array(PackedInt32Array([a, a+1, a+2, a+2, a+1, a+3]))
	var donnees := []
	donnees.resize(Mesh.ARRAY_MAX)
	donnees[Mesh.ARRAY_VERTEX] = points
	donnees[Mesh.ARRAY_TEX_UV] = points
	donnees[Mesh.ARRAY_INDEX] = faces
	var feuille := ArrayMesh.new()
	feuille.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, donnees)
	mesh = feuille
	RenderingServer.canvas_item_set_custom_rect(get_canvas_item(), true, Rect2(-1250, -180, 2500, 1440))


func tourner(dos: float, largeur: float, retour: bool, vertical: bool) -> void:
	if _mouvement:
		_mouvement.kill()
	position.x = dos
	var debut := 1.0 if retour else 0.0
	_papier.set_shader_parameter(&"largeur", largeur)
	_papier.set_shader_parameter(&"marge", largeur < 960.0 or vertical)
	_papier.set_shader_parameter(&"tour", debut)
	show()
	_mouvement = create_tween().set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	_mouvement.tween_property(_papier, "shader_parameter/tour", 1.0-debut, 0.49)
	_mouvement.tween_callback(hide)
