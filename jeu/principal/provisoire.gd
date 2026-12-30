class_name Provisoire
## Formes d'attente, tant que le vrai module n'est pas là. Rien ici ne doit rester dans la version jouable.


static func bonhomme() -> Node3D:
	var n := Node3D.new()
	_forme(n, CapsuleMesh.new(), Vector3(0.52, 0.72, 0.42), Vector3(0, 0.72, 0), Color("2f4f7a"))
	_forme(n, SphereMesh.new(), Vector3(0.24, 0.28, 0.26), Vector3(0, 1.58, 0), Color("a8754f"))
	_forme(n, SphereMesh.new(), Vector3(0.05, 0.05, 0.08), Vector3(0, 1.57, -0.13), Color("a8754f"))
	return n


static func cheval() -> Node3D:
	var n := Node3D.new()
	var robe := Color("6b3f24")
	_forme(n, SphereMesh.new(), Vector3(0.62, 0.7, 1.6), Vector3(0, 1.15, 0), robe)
	_forme(n, SphereMesh.new(), Vector3(0.3, 0.95, 0.45), Vector3(0, 1.55, -0.75), robe)
	_forme(n, SphereMesh.new(), Vector3(0.22, 0.26, 0.62), Vector3(0, 1.93, -1.0), robe)
	for x: float in [-0.18, 0.18]:
		for z: float in [-0.52, 0.55]:
			_forme(n, CylinderMesh.new(), Vector3(0.13, 0.5, 0.13), Vector3(x, 0.5, z), robe)
	return n


static func _forme(parent: Node3D, maille: PrimitiveMesh, taille: Vector3, ou: Vector3, couleur: Color) -> void:
	var m := StandardMaterial3D.new()
	m.albedo_color = couleur
	m.roughness = 0.85
	maille.material = m
	var i := MeshInstance3D.new()
	i.mesh = maille
	i.scale = taille
	i.position = ou
	parent.add_child(i)


static func sol() -> Node3D:
	var corps := StaticBody3D.new()
	corps.position = Vector3(0, Monde.SOL_TUNIS - 0.5, 0)
	corps.collision_layer = Monde.COUCHE_DECOR
	var forme := CollisionShape3D.new()
	var boite := BoxShape3D.new()
	boite.size = Vector3(1200, 1, 1200)
	forme.shape = boite
	corps.add_child(forme)
	var image := MeshInstance3D.new()
	var plan := PlaneMesh.new()
	plan.size = Vector2(1200, 1200)
	plan.material = Matieres.creer(&"terre", Color("b98b5e"), 1.0, true)
	image.mesh = plan
	image.position.y = 0.5
	corps.add_child(image)
	return corps


static func lumiere() -> Node3D:
	return LumiereProvisoire.new()


class LumiereProvisoire:
	extends Node3D

	var _soleil := DirectionalLight3D.new()
	var _ciel := WorldEnvironment.new()

	func _ready() -> void:
		_soleil.shadow_enabled = true
		_soleil.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
		_soleil.light_color = Color(1.0, 0.93, 0.8)
		add_child(_soleil)
		var e := Environment.new()
		var s := Sky.new()
		s.sky_material = ProceduralSkyMaterial.new()
		e.background_mode = Environment.BG_SKY
		e.sky = s
		e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
		e.tonemap_mode = Environment.TONE_MAPPER_AGX
		_ciel.environment = e
		add_child(_ciel)
		_suivre()

	func _process(_delta: float) -> void:
		_suivre()

	func _suivre() -> void:
		var d := Heure.direction_soleil()
		_soleil.basis = Basis.looking_at(-d, Vector3.UP)
		_soleil.light_energy = 1.6 * smoothstep(-0.05, 0.2, d.y)
		_soleil.directional_shadow_max_distance = Reglages.niveau()["portee"]
