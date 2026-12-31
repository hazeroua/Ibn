extends Node3D
## Contrôle chiffré du héros, dans le vrai moteur : node outils/godot.mjs lancer res://corps/outils/controle.tscn 40
## Glissement des pieds, pente, regard, étoffe, raccords, triangles, nuanceurs. Une ligne « ERREUR » par défaut.

const DEPART := Vector3(300.0, 0.0, 300.0)
const PLAT := 0.0

var _corps: CorpsAnime
var _s: Skeleton3D
var _fautes := 0
var _points: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _semelle: Array[float] = [0.0, 0.0]
var _talon: Array[bool] = [false, false]


func _ready() -> void:
	_dalle(Vector3(300.0, -0.5, 300.0), Vector3.ZERO)
	_dalle(Vector3(300.0, -0.5, 400.0), Vector3(deg_to_rad(12.0), 0.0, 0.0))
	_corps = (load("res://corps/corps_heros.tscn") as PackedScene).instantiate() as CorpsAnime
	add_child(_corps)
	_s = _corps.squelette
	_s.skeleton_updated.connect(_lire)
	_mailles()
	_jouer.call_deferred()


func _dalle(ou: Vector3, tourne: Vector3) -> void:
	var b := StaticBody3D.new()
	var f := CollisionShape3D.new()
	var x := BoxShape3D.new()
	x.size = Vector3(60.0, 1.0, 60.0)
	f.shape = x
	b.add_child(f)
	b.position = ou
	b.rotation = tourne
	add_child(b)


func _lire() -> void:
	for i in 2:
		var g := _s.global_transform * _s.get_bone_global_pose(_s.find_bone("pied" + ["G", "D"][i]))
		var t := g * PiedsAuSol.TALON
		var p := g * PiedsAuSol.PLANTE
		_talon[i] = t.y < p.y
		_points[i] = t if _talon[i] else p
		_semelle[i] = minf(t.y, p.y)


func _voir(quoi: String, bon: bool, valeur: String) -> void:
	if bon:
		print("corps, ", quoi, " : ", valeur)
	else:
		_fautes += 1
		printerr("ERREUR corps, ", quoi, " : ", valeur)


func _jouer() -> void:
	await get_tree().physics_frame
	for v: float in [0.8, 1.4, 1.9, 5.4]:
		await _marcher(v)
	await _pente()
	await _regarder()
	await _poses()
	print("contrôle du corps : ", "tout passe" if _fautes == 0 else "%d défaut(s)" % _fautes)
	get_tree().quit(1 if _fautes else 0)


func _poser(p: Vector3) -> void:
	_corps.global_position = p
	_corps.rotation = Vector3.ZERO


## Avance tout droit et suit, pas après pas, le point de la semelle qui porte.
func _marcher(v: float) -> void:
	_poser(DEPART + Vector3(0.0, 0.0, 20.0))
	var d := 1.0 / Engine.physics_ticks_per_second
	var pire := 0.0
	var somme := 0.0
	var pas := 0
	var debut: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
	var porte: Array[bool] = [false, false]
	var avant: Array[bool] = [false, false]
	var ecart: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
	var maxi: Array[float] = [0.0, 0.0]
	var bas := 1.0
	for k in 300:
		_corps.global_position.z -= v * d
		_corps.animer(Vector3(0.0, 0.0, -v), true, d)
		await get_tree().physics_frame
		if k < 90:
			continue
		for i in 2:
			bas = minf(bas, _semelle[i])
			var tient := _semelle[i] < 0.012 * _corps.echelle
			if tient and (not porte[i] or avant[i] != _talon[i]):
				debut[i] = _points[i] - (ecart[i] if porte[i] else Vector3.ZERO)
				if not porte[i]:
					maxi[i] = 0.0
			if tient:
				ecart[i] = _points[i] - debut[i]
				ecart[i].y = 0.0
				maxi[i] = maxf(maxi[i], ecart[i].length())
			elif porte[i]:
				pire = maxf(pire, maxi[i])
				somme += maxi[i]
				pas += 1
				ecart[i] = Vector3.ZERO
			porte[i] = tient
			avant[i] = _talon[i]
	_voir("glissement à %.1f m/s" % v, pas > 3 and pire < 0.03, "%.1f cm au pire, %.1f en moyenne sur %d pas ; semelle au plus bas %.1f cm" % [pire * 100.0, somme / maxi_1(pas) * 100.0, pas, bas * 100.0])


static func maxi_1(n: int) -> float:
	return float(maxi(n, 1))


## Debout sur une pente de 12 degrés : chaque semelle touche.
func _pente() -> void:
	var y := 0.0
	var r := PhysicsRayQueryParameters3D.create(Vector3(300.0, 20.0, 400.0), Vector3(300.0, -20.0, 400.0))
	y = (get_world_3d().direct_space_state.intersect_ray(r)["position"] as Vector3).y
	_poser(Vector3(300.0, y, 400.0))
	_corps.rotation.y = PI / 2.0
	for k in 90:
		_corps.animer(Vector3.ZERO, true, 1.0 / 60.0)
		await get_tree().physics_frame
	var pire := 0.0
	for i in 2:
		var q := PhysicsRayQueryParameters3D.create(_points[i] + Vector3.UP, _points[i] + Vector3.DOWN)
		var sol := get_world_3d().direct_space_state.intersect_ray(q)
		pire = maxf(pire, absf(_points[i].y - (sol["position"] as Vector3).y))
	_voir("pieds sur une pente", pire < 0.02, "%.1f cm d'écart au sol" % (pire * 100.0))


func _regarder() -> void:
	_poser(DEPART)
	var but := DEPART + Vector3(1.5, 1.5, -2.0)
	_corps.regarder(but)
	var fermeture := 0.0
	var rouvert := false
	for k in 330:
		_corps.animer(Vector3.ZERO, true, 1.0 / 60.0)
		await get_tree().physics_frame
		fermeture = maxf(fermeture, _corps._drape.clignement)
		if fermeture > 0.95 and _corps._drape.clignement == 0.0:
			rouvert = true
	_voir("clignement complet puis réouverture", rouvert, "%.0f %%" % (fermeture * 100.0))
	await _s.skeleton_updated
	var t := _s.global_transform * _s.get_bone_global_pose(_s.find_bone("tete"))
	var o := _s.global_transform * _s.get_bone_global_pose(_s.find_bone("oeilG"))
	var a := rad_to_deg((-t.basis.z).angle_to(but - t.origin))
	var b := rad_to_deg((-o.basis.z).angle_to(but - o.origin))
	_voir("regard", b < 8.0 and a < 35.0, "la tête à %.0f degrés du but, l'œil à %.0f" % [a, b])
	_corps.ne_plus_regarder()


## Chaque pose du contrat : le corps ne s'enfonce pas, l'étoffe reste dans le dos.
func _poses() -> void:
	for nom: StringName in [&"assis", &"priere", &"travail", &"en_selle", &"debout"]:
		_poser(DEPART)
		_corps.poser(nom)
		var bas := 1.0
		var qui := ""
		var cape := 0.0
		for k in 150:
			_corps.animer(Vector3.ZERO, true, 1.0 / 60.0)
			await get_tree().physics_frame
			if k < 40:
				continue
			await _s.skeleton_updated
			for i in _s.get_bone_count():
				var n := _s.get_bone_name(i)
				var p := _s.get_bone_global_pose(i).origin
				if n.begins_with("cape"):
					cape = maxf(cape, (p - _s.get_bone_global_pose(_s.find_bone("torse")).origin).length())
				elif n != "racine" and p.y < bas:
					bas = p.y
					qui = n
		var etat: String = _corps.arbre.get(&"parameters/etat/current_state")
		_voir("pose " + nom, (bas > 0.0 or nom == &"en_selle") and cape < 1.0, "état %s, os le plus bas %s à %.1f cm, étoffe à %.2f m du buste" % [etat, qui, bas * 100.0, cape])


## Ce que contiennent vraiment les maillages : une seule peau, sans bord ouvert au cou ni au poignet.
func _mailles() -> void:
	var total := 0
	for nom: String in ["Chair", "Habit"]:
		var instance := _s.get_node(nom) as MeshInstance3D
		if not instance.visible:
			continue
		var m := instance.mesh as ArrayMesh
		var t := m.surface_get_arrays(0)
		var ix: PackedInt32Array = t[Mesh.ARRAY_INDEX]
		total += ix.size() / 3
		var nuanceur := (m.surface_get_material(0) as ShaderMaterial).shader
		_voir("nuanceur de " + nom, nuanceur != null, "compilé, %d réglage commun" % nuanceur.get_shader_uniform_list().size())
		if nom == "Chair":
			_raccords(t, ix)
	_voir("triangles du héros", total <= 40000, str(total))


func _raccords(t: Array, ix: PackedInt32Array) -> void:
	var p: PackedVector3Array = t[Mesh.ARRAY_VERTEX]
	var c: PackedColorArray = t[Mesh.ARRAY_COLOR]
	var bords := {}
	for k in range(0, ix.size(), 3):
		if c[ix[k]].a > 0.1:
			continue
		for j in 3:
			var a := ix[k + j]
			var b := ix[k + (j + 1) % 3]
			var cle := Vector2i(mini(a, b), maxi(a, b))
			bords[cle] = int(bords.get(cle, 0)) + 1
	var cou := 0
	var poignets := 0
	for e: Vector2i in bords:
		if bords[e] != 1:
			continue
		var q := p[e.x]
		if q.y > 1.40 and q.y < 1.62 and absf(q.x) < 0.09:
			cou += 1
		elif absf(q.x) > 0.13 and q.y > 0.66 and q.y < 1.2:
			poignets += 1
	_voir("raccord tête et cou", cou == 0, "%d bord ouvert, écart 0 mm" % cou if cou == 0 else "%d bords ouverts" % cou)
	_voir("raccord main et avant-bras", poignets == 0, "%d bord ouvert, écart 0 mm" % poignets if poignets == 0 else "%d bords ouverts" % poignets)
