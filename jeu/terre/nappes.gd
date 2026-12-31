extends Node3D
## Un seul appel par distance. Chaque instance est un quart du semis
## d'un carré, tourné de 0 à 3 quarts de tour. UV2 contient les pieds.
var matiere: ShaderMaterial
var carreau: float
var rayon: float
var sorte: int
var _lot := MultiMesh.new()
var _noeud := MultiMeshInstance3D.new()
var _tours: Array[Basis] = []
var _places: Array[Vector3i] = []
var _centre := Vector2.INF
var _regard := Vector2.ZERO
var _portee: float
var _densite: int
var _debord: float
var _triangles: int


func preparer(maille: Mesh, densite: float) -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 4021 + sorte
	var cote := ceili(carreau * sqrt(densite) * 0.5)
	var nombre := cote * cote
	var positions := PackedVector2Array()
	# Une place par cellule et par quart de tour. Le quart supérieur
	# gauche tourne avec le carré. La gigue du nuanceur défait la grille.
	var pas := carreau / cote
	for i in nombre:
		var cellule := Vector2(i % cote, i / cote)
		var pied := cellule + Vector2(r.randf_range(0.13, 0.37), r.randf_range(0.13, 0.37))
		positions.append(pied * pas - Vector2.ONE * (carreau * 0.5))
	var s := SurfaceTool.new()
	s.begin(Mesh.PRIMITIVE_TRIANGLES)
	var t := maille.surface_get_arrays(0)
	var points: PackedVector3Array = t[Mesh.ARRAY_VERTEX]
	var normales: PackedVector3Array = t[Mesh.ARRAY_NORMAL]
	var uv: PackedVector2Array = t[Mesh.ARRAY_TEX_UV]
	var couleurs: PackedColorArray = t[Mesh.ARRAY_COLOR]
	var indices: PackedInt32Array = t[Mesh.ARRAY_INDEX]
	for k in nombre:
		for j in points.size():
			s.set_normal(normales[j])
			s.set_color(couleurs[j])
			s.set_uv(uv[j])
			s.set_uv2(positions[k])
			s.add_vertex(points[j])
		for j in indices:
			s.add_index(k * points.size() + j)
	_triangles = nombre * indices.size() / 3
	_lot.transform_format = MultiMesh.TRANSFORM_3D
	_lot.mesh = s.commit()
	_lot.instance_count = 4 * (ceili(2 * rayon / carreau) + 4) ** 2
	_places.resize(_lot.instance_count)
	_places.fill(Vector3i(0, 0, -1))
	_lot.visible_instance_count = 0
	_noeud.multimesh = _lot
	_noeud.material_override = matiere
	_noeud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_noeud)
	for k in 4:
		_tours.append(Basis(Vector3.UP, PI * 0.5 * k))
	_debord = pas * 0.17
	matiere.set_shader_parameter(&"ecart", 2.0 * _debord)
	_regler()
	Reglages.change.connect(_regler)


func _regler() -> void:
	var q := Reglages.qualite
	var distance: float = [0.62, 0.82, 1.0, 1.0][q]
	_densite = 2 if q == 0 else (3 if q == 1 else 4)
	_portee = rayon * distance
	matiere.set_shader_parameter(&"rayon", _portee)
	matiere.set_shader_parameter(&"echelle", distance)
	matiere.set_shader_parameter(&"largeur_relative", sqrt(4.0 / _densite))
	_centre = Vector2.INF


func suivre(p: Vector3, avant: Vector3) -> void:
	var ici := Vector2(p.x, p.z)
	var direction := Vector2(avant.x, avant.z).normalized() if absf(avant.y) < 0.6 else Vector2.ZERO
	if ici.distance_squared_to(_centre) < 0.16 and direction.distance_squared_to(_regard) < 0.004:
		return
	_centre = ici
	_regard = direction
	var n := 0
	var rayon_utile := _portee + _debord + 0.43
	var coin := carreau * 0.71
	var marge := coin + _debord + 1.8
	var limite := rayon_utile + coin
	var champ := 0.47 if direction != Vector2.ZERO else 0.0
	if maxf(absf(p.x) - 170.0, absf(p.z) - 150.0) > -limite:
		for j in range(floori((p.z - rayon_utile) / carreau), ceili((p.z + rayon_utile) / carreau)):
			var z := (j + 0.5) * carreau
			for i in range(floori((p.x - rayon_utile) / carreau), ceili((p.x + rayon_utile) / carreau)):
				var x := (i + 0.5) * carreau
				if maxf(absf(x) - 170.0, absf(z) - 150.0) < -coin:
					continue
				var v := Vector2(x, z) - ici
				var d := v.length()
				if d > limite or v.dot(direction) < d * champ - marge:
					continue
				var decalage := (i * 13 + j * 7) & 3
				for k in _densite:
					var tour := 2 * k if _densite == 2 else k
					var place := Vector3i(i, j, (tour + decalage) & 3)
					if _places[n] != place:
						_places[n] = place
						_lot.set_instance_transform(n, Transform3D(_tours[place.z], Vector3(x, 0, z)))
					n += 1
	_lot.visible_instance_count = n
	_noeud.visible = n > 0
	_noeud.custom_aabb = AABB(Vector3(p.x - limite, -30, p.z - limite), Vector3(2 * limite, 480, 2 * limite))


func compter() -> Vector2i:
	var n := _lot.visible_instance_count
	return Vector2i(n * _triangles, int(n > 0))
