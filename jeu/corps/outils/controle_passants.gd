extends "res://corps/outils/controle.gd"
## Contrôle des passants dans le vrai moteur : node outils/godot.mjs lancer res://corps/outils/controle_passants.tscn 50
## Glissement, étoffe et peau pendant la marche, triangles par niveau, ressemblance entre 40. Le temps : controle_temps.tscn.

const NOMBRE := 40


func _ready() -> void:
	_dalle(Vector3(300.0, -0.5, 300.0), Vector3.ZERO)
	_faire.call_deferred()


func _faire() -> void:
	await get_tree().physics_frame
	_options()
	_niveaux()
	_outil()
	var foule := _foule()
	_ressemblance(foule)
	for k in [0, 3, 8, 11]:
		await _un(foule[k])
	for c in foule:
		c.queue_free()
	print("contrôle des passants : ", "tout passe" if _fautes == 0 else "%d défaut(s)" % _fautes)
	get_tree().quit(1 if _fautes else 0)


func _foule() -> Array[CorpsAnime]:
	var l: Array[CorpsAnime] = []
	for i in NOMBRE:
		l.append(Corps.passant(i) as CorpsAnime)
	return l


func _options() -> void:
	var faux := 0
	for k in 12:
		var essais: Array[Node3D] = [Corps.passant(k, {"femme": true}), Corps.passant(k, {"age": &"enfant"}), Corps.passant(k, {"metier": &"pain"}), Corps.passant(k, {"tenue": &"burnous"}), Corps.passant(k, {"metier": &"epices", "age": 60})]
		var attendu: Array[bool] = [
			essais[0].get_meta(&"tenue") in [&"haik", &"foulard", &"robe"], essais[1].get_meta(&"personne") in [&"garcon", &"fillette"],
			essais[2].get_meta(&"tenue") == &"tablier" and (essais[2] as CorpsAnime).travail == &"petrir", essais[3].get_meta(&"tenue") == &"burnous",
			essais[4].get_meta(&"personne") in [&"ancien", &"lettre", &"mere", &"boulanger"]]
		faux += attendu.count(false)
		for e in essais:
			e.free()
	_voir("options de la fabrique", faux == 0, "%d demande(s) mal servie(s) sur 60" % faux)


# Même bande que l'importeur. Rejouer le déplacement horizontal des lots
# sur les points référencés par les indices de chaque maille.
func _largeur(m: ArrayMesh, decalage := 0.0) -> float:
	var a := m.surface_get_arrays(0)
	var positions: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var bord := 0.0
	for i in a[Mesh.ARRAY_INDEX]:
		var p := positions[i]
		if p.y > 1.31 and p.y < 1.415:
			bord = maxf(bord,absf(p.x)+decalage*smoothstep(.06,.19,absf(p.x)))
	return bord


func _niveaux() -> void:
	var patrons: Array[ArrayMesh] = []
	var largeurs := PackedFloat32Array()
	for nom: String in preload("res://corps/distances.gd").PATRONS:
		var modele := load("res://corps/donnees/fins/three_"+nom+".res") as ArrayMesh
		patrons.append(modele.get_meta(&"distances")[4])
		largeurs.append(_largeur(patrons.back()))
	var maximum := 0.0
	var lots := 0.0
	var compte := 0
	var pire := [0, 0, 0]
	var ouverts := 0
	var visible := 0
	var ecarts := 0
	for g: Dictionary in (load("res://corps/donnees/gens.res") as CatalogueGensCorps).gens:
		var chair := load("res://corps/donnees/gens/%s_chair.res" % g["nom"]) as ArrayMesh
		var t := chair.surface_get_arrays(0)
		ouverts += _trous(t)
		var a := _compter(chair)
		for x: Dictionary in g["tenues"]:
			var b := _compter(load("res://corps/donnees/gens/%s_%s.res" % [g["nom"], x["nom"]]) as ArrayMesh)
			for i in 3:
				pire[i] = maxi(pire[i], a[i] + b[i])
			for i in 4:
				var source := load("res://corps/donnees/three_%s_%s_%d.res" % [g["nom"], x["nom"], i]) as ArrayMesh
				var fin := load("res://corps/donnees/fins/"+source.resource_path.get_file()) as ArrayMesh
				var proche := _largeur(fin)
				for m: ArrayMesh in fin.get_meta(&"distances"):
					maximum = maxf(maximum,absf(proche-_largeur(m)))
				var forme := int(g["femme"])*2 + int(x["cape"])
				var delta := float(fin.get_meta(&"demi_largeur"))-largeurs[forme]
				lots = maxf(lots,absf(proche-_largeur(patrons[forme],delta)))
				compte += 1
				visible = maxi(visible, source.surface_get_array_index_len(0) / 3)
				if not _teint_coherent(source):
					ecarts += 1
	_voir("carrure des passants", maximum<.0005 and lots<.0005, "%d variantes, écart maximal %.2f mm, lots %.2f mm" % [compte,maximum*2000,lots*2000])
	_voir("triangles du secours, au plus", pire[0] <= 9000 and pire[1] <= 2520 and pire[2] <= 620, "%d près, %d à 15 m, %d au loin" % pire)
	_voir("triangles Three.js visibles, au plus", visible <= 3500, "%d par passant" % visible)
	_voir("raccords au poignet et au cou", ouverts == 0, "%d bord ouvert" % ouverts)
	_voir("pigments des mains et du visage", ecarts == 0, "%d écart(s)" % ecarts)


## Comparer la main médiane à la partie éclairée du visage, en excluant
## sourcils, poils, yeux et vêtements. L'ombre peinte des orbites reste libre.
static func _teint_coherent(m: ArrayMesh) -> bool:
	var t := m.surface_get_arrays(0)
	var p: PackedVector3Array = t[Mesh.ARRAY_VERTEX]
	var c: PackedColorArray = t[Mesh.ARRAY_COLOR]
	var uv: PackedVector2Array = t[Mesh.ARRAY_TEX_UV]
	var mains := PackedFloat32Array()
	var visage := PackedFloat32Array()
	for i in p.size():
		if uv[i].x != 16.0:
			continue
		if absf(p[i].x) > 0.1 and p[i].y > 0.63 and p[i].y < 1.17:
			mains.append(c[i].r)
		elif p[i].y > 1.55 and p[i].y < 1.70 and p[i].z < -0.07:
			visage.append(c[i].r)
	if mains.is_empty() or visage.is_empty():
		return false
	mains.sort()
	visage.sort()
	var peau := visage[floori(visage.size() * 0.93)]
	var main := mains[mains.size() >> 1]
	return peau > 0.0 and main >= peau * 0.8 and main <= peau * 1.35


func _outil() -> void:
	var c := Corps.passant(0, {"metier": &"cuivres"}) as CorpsAnime
	add_child(c)
	c.poser(&"travail")
	var outil := c._marteau
	var maille := (outil.get_child(0) as MeshInstance3D).mesh as ArrayMesh
	var tenu := outil.visible and outil.bone_idx == c.squelette.find_bone("mainD")
	c.poser(&"ecouter")
	_voir("marteau en main au travail seulement", tenu and not outil.visible,
		"%d triangles, %d surface" % [maille.surface_get_array_len(0) / 3, maille.get_surface_count()])
	c.queue_free()


static func _compter(m: ArrayMesh) -> Array[int]:
	var l: Array[int] = [m.surface_get_array_index_len(0) / 3]
	var s := RenderingServer.mesh_get_surface(m.get_rid(), 0)
	for n: Dictionary in s.get("lods", []):
		var octets: PackedByteArray = n["index_data"]
		l.append(octets.size() / (6 if m.surface_get_array_len(0) <= 65535 else 12))
	while l.size() < 3:
		l.append(l[l.size() - 1])
	return l


## Bords ouverts de la peau entre l'avant-bras et la main (la coupe sous la manche et celle du col sont voulues).
func _trous(t: Array) -> int:
	var ix: PackedInt32Array = t[Mesh.ARRAY_INDEX]
	var p: PackedVector3Array = t[Mesh.ARRAY_VERTEX]
	var c: PackedColorArray = t[Mesh.ARRAY_COLOR]
	var bords := {}
	for k in range(0, ix.size(), 3):
		if c[ix[k]].a > 0.1:
			continue
		for j in 3:
			var cle := Vector2i(mini(ix[k + j], ix[k + (j + 1) % 3]), maxi(ix[k + j], ix[k + (j + 1) % 3]))
			bords[cle] = int(bords.get(cle, 0)) + 1
	var n := 0
	for e: Vector2i in bords:
		var q := p[e.x]
		if bords[e] == 1 and ((absf(q.x) > 0.12 and q.y > 0.6 and q.y < 0.92) or (absf(q.x) < 0.07 and q.y > 1.47 and q.y < 1.55 and q.z < -0.1)):
			n += 1
	return n


## Part des paires qui se ressemblent : même personne, même tenue et robe de teinte proche ; et les voisins.
func _ressemblance(foule: Array[CorpsAnime]) -> void:
	var gens := {}
	var paires := 0
	var pareils := 0
	var voisins := 0
	for i in foule.size():
		var aspect := (_chair(foule[i]).mesh as Resource).resource_path
		gens[aspect] = true
		if i and aspect == (_chair(foule[i - 1]).mesh as Resource).resource_path:
			voisins += 1
		for j in i:
			paires += 1
			if aspect == (_chair(foule[j]).mesh as Resource).resource_path:
				pareils += 1
	_voir("ressemblance entre %d" % foule.size(), voisins == 0 and pareils * 50 < paires, "%d variantes visibles, %d paire(s) identique(s) sur %d, %d voisin(s) identique(s)" % [gens.size(), pareils, paires, voisins])


static func _chair(c: CorpsAnime) -> MeshInstance3D:
	return c.get_node(^"Squelette/Chair") as MeshInstance3D


func _un(c: CorpsAnime) -> void:
	add_child(c)
	_corps = c
	_s = c.squelette
	_s.skeleton_updated.connect(_lire)
	print("— ", c.get_meta(&"personne"), ", ", c.get_meta(&"tenue"), ", %.2f m" % (1.77 * c.echelle))
	await _marcher(1.3)
	_s.skeleton_updated.disconnect(_lire)


## Temps d'un pas de physique avec 40 corps qui marchent, moins le même pas sans eux.
func _temps(foule: Array[CorpsAnime]) -> void:
	var cam := Camera3D.new()
	add_child(cam)
	cam.global_position = DEPART + Vector3(0.0, 1.7, 0.0)
	cam.make_current()
	for i in foule.size():
		add_child(foule[i])
		# Douze à moins de quinze mètres, les autres jusqu'à cinquante
		var d := 4.0 + i * 0.8 if i < 12 else 15.0 + (i - 12) * 1.25
		foule[i].global_position = DEPART + Vector3(sin(i * 2.4) * d, 0.0, cos(i * 2.4) * d)
	var scripts := 0
	for k in 150:
		var t := Time.get_ticks_usec()
		for c in foule:
			c.animer(Vector3(0.0, 0.0, -1.3), true, 1.0 / 60.0)
		t = Time.get_ticks_usec() - t
		await get_tree().physics_frame
		if k >= 50:
			scripts += t
	var avec := await _pas_entier(foule)
	for c in foule:
		remove_child(c)
	var sans := await _pas_entier([])
	_voir("temps pour %d" % foule.size(), scripts / 100000.0 < 3.0, "animer %.2f ms par pas ; pas de physique entier %.2f ms, %.2f sans eux" % [scripts / 100000.0, avec, sans])


## Temps moyen d'un pas de physique, tout compris, en ms : sans fenêtre, le moteur tourne aussi vite qu'il peut.
func _pas_entier(foule: Array[CorpsAnime]) -> float:
	var debut := Time.get_ticks_usec()
	for k in 300:
		for c in foule:
			c.animer(Vector3(0.0, 0.0, -1.3), true, 1.0 / 60.0)
		await get_tree().physics_frame
	return (Time.get_ticks_usec() - debut) / 300000.0
