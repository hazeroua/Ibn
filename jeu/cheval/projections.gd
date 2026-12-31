extends MultiMeshInstance3D
## Une réserve circulaire de petites projections. La carte anime les trajectoires.
## Chaque sabot dépose seulement la naissance et l'impulsion de ses éclats.

const CAPACITE := 40
## Le pilote sans rendu ne conserve pas les données des MultiMesh.
var observer := Callable()
@onready var _poudre := MultiMeshInstance3D.new()
var _air := ShaderMaterial.new()
var _flocon := 0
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
	lot.use_colors = true
	lot.use_custom_data = true
	lot.mesh = plan
	lot.instance_count = CAPACITE
	multimesh = lot
	_poudre.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_poudre)
	_air.shader = preload("res://cheval/poudre.gdshader")
	var brume := QuadMesh.new()
	brume.material = _air
	var nuages := MultiMesh.new()
	nuages.transform_format = MultiMesh.TRANSFORM_3D
	nuages.use_custom_data = true
	nuages.use_colors = true
	nuages.mesh = brume
	nuages.instance_count = 36 if Reglages.qualite >= 2 else 16
	_poudre.multimesh = nuages
	visible = false
	set_process(false)


func _process(delta: float) -> void:
	_temps += delta
	_air.set_shader_parameter(&"temps", _temps)
	_matiere.set_shader_parameter(&"temps", _temps)
	if _temps > _fin:
		visible = false
		set_process(false)


func jeter(p: Vector3, dos: Basis, vitesse: float, gauche: bool, sol: StringName) -> void:
	var eau := sol == &"eau"
	if not eau and vitesse < 2.8:
		return
	if is_instance_valid(Monde.camera) and p.distance_squared_to(Monde.camera.global_position) > 784.0:
		return
	_fin = _temps + 1.32
	visible = true
	set_process(true)
	custom_aabb = AABB(p - Vector3(12, 4, 12), Vector3(24, 8, 24))
	var force := clampf(vitesse / 11.0, 0.22, 1.0)
	if not eau:
		souffler(p, dos, sol, force)
		if sol == &"pierre":
			return
	var ton := _terre(p, sol)
	var total := 7 if eau else 5
	if Reglages.qualite < 2:
		total = 3 if eau else 1
	for i in total:
		var cote := _hasard.randf_range(-0.4, 1.65) * (-1.0 if gauche else 1.0)
		var haut := _hasard.randf_range(1.0, 3.8) * (1.0 if eau else 0.95)
		var recul := _hasard.randf_range(0.65, 3.25)
		var v := dos * Vector3(cote, haut, recul) * sqrt(force)
		var taille := _hasard.randf_range(0.028, 0.072) * (1.0 if eau else -1.0)
		# L'axe avant donne la direction, le signe de la taille distingue l'eau de la terre.
		if observer.is_valid():
			observer.call(p, v, ton, _temps, taille, false)
		multimesh.set_instance_color(_suivant, ton)
		multimesh.set_instance_transform(_suivant, Transform3D(Basis.looking_at(v, Vector3.UP), p))
		multimesh.set_instance_custom_data(_suivant, Color(_temps, taille, _hasard.randf(), v.length()))
		_suivant = (_suivant + 1) % CAPACITE


# La carte des milieux est celle de la collision, déjà en mémoire.
func _terre(p: Vector3, sol: StringName) -> Color:
	if sol == &"pierre":
		return Color(0.48, 0.4, 0.28)
	var ton := Color(0.36, 0.21, 0.106)
	var relief := Monde.hauteur_terrain.get_object() as DonneesRelief if Monde.hauteur_terrain.is_valid() else null
	if relief and relief.milieux:
		var carte := relief.milieux
		var m := carte.get_pixel(clampi(int((p.x + 2000) * carte.get_width() / 4000), 0, carte.get_width() - 1),
				clampi(int((p.z + 2000) * carte.get_height() / 4000), 0, carte.get_height() - 1))
		ton = ton.lerp(Color(0.6, 0.415, 0.21), m.r).lerp(Color(0.4, 0.33, 0.235), m.g)
		ton = ton.lerp(Color(0.23, 0.155, 0.07), m.b) * (1.0 - 0.36 * m.a)
	return ton


func souffler(p: Vector3, dos: Basis, sol: StringName, force := 0.46) -> void:
	if sol == &"eau":
		return
	_fin = _temps + 1.32
	visible = true
	set_process(true)
	custom_aabb = AABB(p - Vector3(21, 5, 21), Vector3(42, 10, 42))
	_poudre.custom_aabb = custom_aabb
	var ton := _terre(p, sol)
	var total := 3 if Reglages.qualite >= 2 else 1
	for i in total:
		var v := dos * Vector3(_hasard.randf_range(-0.78, 0.78), _hasard.randf_range(0.44, 1.14), _hasard.randf_range(0.6, 1.95)) * force
		var taille := (0.66 + force * 0.82) * _hasard.randf_range(0.8, 1.17)
		var opacite := (0.26 if sol == &"pierre" else 0.72) * force * (1.45 if total == 1 else 1.0)
		var lot := _poudre.multimesh
		if observer.is_valid():
			observer.call(p + Vector3.UP * 0.065, v, Color(ton, opacite), _temps, taille, true)
		lot.set_instance_transform(_flocon, Transform3D(Basis.looking_at(v), p + Vector3.UP * 0.065))
		lot.set_instance_color(_flocon, Color(ton, opacite))
		lot.set_instance_custom_data(_flocon, Color(_temps, taille, _hasard.randf(), v.length()))
		_flocon = (_flocon + 1) % lot.instance_count
