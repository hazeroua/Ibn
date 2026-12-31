extends Node
## Le bilan chiffré des décors : objets par repère, chevauchements, passages, triangles et objets dessinés.
## Sur la vraie ville si elle existe, sinon (ou avec `--rue`) sur la rue d'essai.
## `node outils/godot.mjs lancer res://decors/outils/bilan.tscn 20 [--rue]`

## Largeur de l'image calculée sur l'écran de l'auteur (2880 points à 67 %) : elle commande les niveaux de détail.
const LARGEUR := 1930.0
const FOV := 60.0
const RATIO := 1.6

var _rates := 0


func _ready() -> void:
	_faire.call_deferred()


func _faire() -> void:
	var ville := "res://ville/ville.tscn"
	if ResourceLoader.exists(ville) and not "--rue" in OS.get_cmdline_user_args():
		for m: String in ["res://terre/terre.tscn", ville, "res://decors/decors.tscn"]:
			if ResourceLoader.exists(m):
				add_child((load(m) as PackedScene).instantiate())
		print("lieu : la ville")
	else:
		add_child((load("res://decors/essai_decors.tscn") as PackedScene).instantiate())
		print("lieu : la rue d'essai")
	for i in 6:
		await get_tree().physics_frame
	var d := find_children("*", "Decors", true, false)[0] as Decors
	if "--saboter" in OS.get_cmdline_user_args():
		# Un étal poussé sur son voisin : le bilan doit crier, sinon il ne vaut rien.
		d.poses[3].corps.global_position = d.poses[4].corps.global_position
		d.poses[3].centre = d.poses[4].centre
		await get_tree().physics_frame
		await get_tree().physics_frame
	_objets(d)
	_chevauchements(d)
	_passages(d)
	_poids(d)
	print("bilan des décors : ", "tout est bon" if _rates == 0 else "%d reproche(s)" % _rates)
	get_tree().quit(1 if _rates else 0)


func _objets(d: Decors) -> void:
	var comptes: Dictionary[String, int] = {}
	for p in d.poses:
		comptes[p.nom] = comptes.get(p.nom, 0) + 1
	for nom in comptes:
		print("  %-24s x %d" % [nom, comptes[nom]])
	for g: StringName in [&"etal", &"coin", &"puits", &"fontaine"]:
		var n := get_tree().get_nodes_in_group(g).size()
		var faits := 0
		for p in d.poses:
			faits += int(p.repere.is_in_group(g))
		print("repères %s : %d, garnis %d" % [g, n, faits])
	for r in d.refuses:
		print("  laissé vide en %s : %s" % [(r[0] as Node3D).global_position.snappedf(0.1), r[1]])
	for p in d.poses:
		for q in d.poses:
			if p != q and p.nom == q.nom and p.nom.begins_with("coin") and p.centre.distance_to(q.centre) < 12.0:
				_rater("deux %s côte à côte" % p.nom)


func _chevauchements(d: Decors) -> void:
	var n := 0
	for i in d.poses.size():
		for j in range(i + 1, d.poses.size()):
			if absf(d.poses[i].repere.global_position.y - d.poses[j].repere.global_position.y) < 3.0 and Decors.chevauche(d.poses[i], d.poses[j], 0.0):
				n += 1
				_rater("%s chevauche %s" % [d.poses[i].nom, d.poses[j].nom])
	var murs := 0
	for p in d.poses:
		if d.touche_un_mur(p):
			murs += 1
			_rater("%s entre dans un mur en %s" % [p.nom, p.corps.global_position.snappedf(0.1)])
	print("chevauchements : %d entre décors, %d avec les murs" % [n, murs])


## Devant chaque étal et chaque gros coin : place libre jusqu'au prochain obstacle, à hauteur de genou.
func _passages(d: Decors) -> void:
	var mini := INF
	var ou := ""
	var etroits := 0
	for p in d.poses:
		if p.corps.find_children("*", "CollisionShape3D", false, false).is_empty() or p.nom == "puits" or p.nom == "coin_oranger":
			continue
		var libre := d.libre_devant(p)
		if libre < mini:
			mini = libre
			ou = "%s en %s" % [p.nom, p.corps.global_position.snappedf(0.1)]
		if libre < Decors.PASSAGE:
			etroits += 1
			_rater("passage de %.2f m devant %s en %s, bouché par %s" % [libre, p.nom, p.corps.global_position.snappedf(0.1), d.obstacle])
	print("passage le plus étroit : %.2f m, %s ; sous %.1f m : %d" % [mini, ou, Decors.PASSAGE, etroits])


## Compte ce que verrait un marcheur, dans huit directions, devant chaque décor. Sans les murs qui cachent : c'est un plafond.
func _poids(d: Decors) -> void:
	var images: Array[MeshInstance3D] = []
	for n in d.find_children("*", "MeshInstance3D", true, false):
		images.append(n as MeshInstance3D)
	var pire_t := 0
	var pire_o := 0
	var ou := Vector3.ZERO
	var points := PackedVector3Array()
	for p in d.poses:
		points.append(p.corps.global_position - p.corps.global_basis.z * 3.0 + Vector3.UP * 1.7)
	var bornes: Array[AABB] = []
	for i in images:
		bornes.append(i.global_transform * i.get_aabb())
	var demi := atan(tan(deg_to_rad(FOV * 0.5)) * RATIO)
	for c in points:
		for k in 8:
			var regard := Vector3(sin(k * PI / 4.0), 0, cos(k * PI / 4.0))
			var t := 0
			var o := 0
			for i in images.size():
				var b := bornes[i]
				var centre := b.get_center()
				var v := centre - c
				if v.length() > images[i].visibility_range_end:
					continue
				var large := asin(clampf(b.size.length() * 0.5 / maxf(v.length(), 0.01), 0.0, 1.0))
				if v.length() > 0.5 and regard.angle_to(v) > demi + large:
					continue
				o += 1
				var pres := c.clamp(b.position, b.end)
				t += _triangles(images[i].mesh, maxf(c.distance_to(pres), 0.01))
			if t > pire_t:
				pire_t = t
				ou = c
			pire_o = maxi(pire_o, o)
	print("pire vue : %d triangles (en %s), %d objets ; budget 120000 et 120 ; ombres non comprises" % [pire_t, ou.snappedf(0.1), pire_o])
	if pire_t > 120000:
		_rater("trop de triangles")
	if pire_o > 120:
		_rater("trop d'objets")


## Le même calcul que le moteur : taille du détail rapportée à un point de l'écran.
func _triangles(m: Mesh, distance: float) -> int:
	var s := RenderingServer.mesh_get_surface(m.get_rid(), 0)
	var n: int = s["index_count"]
	var ouverture := 2.0 * tan(deg_to_rad(FOV * 0.5)) * RATIO
	for l: Dictionary in s.get("lods", []):
		if float(l["edge_length"]) / (distance * ouverture) > 1.0 / LARGEUR:
			break
		n = (l["index_data"] as PackedByteArray).size() / (2 if int(s["vertex_count"]) <= 65536 else 4)
	return n / 3


func _rater(quoi: String) -> void:
	_rates += 1
	printerr("ERREUR décors : ", quoi)
