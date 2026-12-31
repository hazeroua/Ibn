extends MultiMeshInstance3D
## Une silhouette de dix triangles, déployée et animée dans le nuanceur.
## Les vols lointains précèdent les martinets dans le tampon.
var _nombre := 16

func _ready() -> void:
	var matiere := ShaderMaterial.new()
	matiere.shader = preload("res://lumiere/vols.gdshader")
	var sommets := PackedVector3Array()
	var bec := Vector3(0, 0, -0.27)
	var dos := Vector3(0, 0.06, 0.13)
	var queue := Vector3(0, 0, 0.25)
	for sens in [-1.0, 1.0]:
		var base := Vector3(0.095 * sens, 0, 0.02)
		var coude := Vector3(0.43 * sens, 0.015, -0.14)
		var plume := Vector3(0.51 * sens, 0, 0.065)
		var pointe := Vector3(sens, 0, 0.21)
		var fourche := Vector3(0.15 * sens, 0, 0.45)
		sommets.append_array(PackedVector3Array([
			bec, base, dos, base, queue, fourche,
			bec, coude, base, base, coude, plume, plume, coude, pointe
		]))
	var tableaux := []
	tableaux.resize(Mesh.ARRAY_MAX)
	tableaux[Mesh.ARRAY_VERTEX] = sommets
	var oiseau := ArrayMesh.new()
	oiseau.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, tableaux)
	oiseau.surface_set_material(0, matiere)
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.mesh = oiseau
	multimesh.instance_count = 32
	for i in multimesh.instance_count:
		multimesh.set_instance_transform(i, Transform3D.IDENTITY)
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# Les trajectoires sont relatives à l'observateur. Les toits cachent
	# chaque oiseau par la profondeur, pas par l'origine du groupe.
	custom_aabb = AABB(Vector3(-2600, -30, -2600), Vector3(5200, 940, 5200))
	ignore_occlusion_culling = true

func regler(qualite: int) -> void:
	_nombre = 16 if qualite >= 2 else 8
	var matiere := multimesh.mesh.surface_get_material(0) as ShaderMaterial
	matiere.set_shader_parameter(&"nombre", _nombre)
	suivre(Heure.heure)

func suivre(h: float) -> void:
	var nombre := _nombre * (2 if h > 16.65 else 1) if h > 5.2 and h < 19.8 else 0
	if multimesh.visible_instance_count != nombre:
		multimesh.visible_instance_count = nombre
		visible = nombre > 0
