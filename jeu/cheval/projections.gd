extends MultiMeshInstance3D
## Une réserve circulaire de petites projections. La carte anime les trajectoires.
## Chaque sabot dépose seulement la naissance et l'impulsion de ses éclats.

const CAPACITE := 40
var _temps := 0.0
var _fin := 0.0
var _suivant := 0
var _matiere := ShaderMaterial.new()
var _hasard := RandomNumberGenerator.new()


func _ready() -> void:
	top_level = true
	global_transform = Transform3D.IDENTITY
	physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_matiere.shader = preload("res://cheval/projections.gdshader")
	var plan := QuadMesh.new()
	plan.material = _matiere
	var lot := MultiMesh.new()
	lot.transform_format = MultiMesh.TRANSFORM_3D
	lot.use_custom_data = true
	lot.mesh = plan
	lot.instance_count = CAPACITE
	multimesh = lot
	visible = false
	set_process(false)


func _process(delta: float) -> void:
	_temps += delta
	_matiere.set_shader_parameter(&"temps", _temps)
	if _temps > _fin:
		visible = false
		set_process(false)


func jeter(p: Vector3, dos: Basis, vitesse: float, gauche: bool, eau: bool) -> void:
	if not eau and vitesse < 2.8:
		return
	if is_instance_valid(Monde.camera) and p.distance_squared_to(Monde.camera.global_position) > 784.0:
		return
	_fin = _temps + 0.65
	visible = true
	set_process(true)
	custom_aabb = AABB(p - Vector3(12, 4, 12), Vector3(24, 8, 24))
	var force := clampf(vitesse / 11.0, 0.22, 1.0)
	var total := 7 if eau else 3
	if Reglages.qualite < 2:
		total = 3 if eau else 1
	for i in total:
		var cote := _hasard.randf_range(-0.4, 1.65) * (-1.0 if gauche else 1.0)
		var haut := _hasard.randf_range(1.0, 3.8) * (1.0 if eau else 0.75)
		var recul := _hasard.randf_range(0.35, 2.35)
		var v := dos * Vector3(cote, haut, recul) * sqrt(force)
		var taille := _hasard.randf_range(0.018, 0.047) * (1.0 if eau else -1.0)
		# L'axe avant donne la direction, le signe de la taille distingue l'eau de la terre.
		multimesh.set_instance_transform(_suivant, Transform3D(Basis.looking_at(v, Vector3.UP), p))
		multimesh.set_instance_custom_data(_suivant, Color(_temps, taille, _hasard.randf(), v.length()))
		_suivant = (_suivant + 1) % CAPACITE
