extends Node3D
## Relever les transformations finales dans la bibliothèque du jeu.
## Le témoin ne contient que le portrait coiffé et les extrémités visibles.

func _ready() -> void:
	_relever.call_deferred()

func _relever() -> void:
	var dossier := OS.get_environment("ATELIER_COUTURE")
	if dossier.is_empty():
		get_tree().quit(1)
		return
	var fiche := JSON.parse_string(FileAccess.get_file_as_string(dossier.path_join("fiche.json"))) as Dictionary
	var poses := {"temoin":_temoin(fiche)}
	var noms: Array[StringName]=[&"assis_siege",&"assis",&"accroupi"]
	if fiche.corps in ["heros","forgeron","lettre"]:
		noms.append(&"en_selle")
	for nom: StringName in noms:
		var c: CorpsAnime
		if fiche.corps=="heros":
			c=(load("res://corps/corps_heros.tscn") as PackedScene).instantiate() as CorpsAnime
		else:
			c=Corps.passant(42,{"profil":fiche.corps,"tenue":fiche.tenue,"variante":0}) as CorpsAnime
		c.phase = 0.3
		c.echelle = 1
		c._manuel = true
		add_child(c)
		c.poser(&"debout" if nom==&"accroupi" else nom)
		var s := c.squelette
		for i in 48:
			c.animer(Vector3.ZERO,nom!=&"en_selle",1.0/30)
		if nom==&"accroupi":
			var pli := preload("res://corps/couture/outils/flexion.gd").new()
			s.add_child(pli)
		var resultat := []
		s.skeleton_updated.connect(_lire.bind(s,resultat),CONNECT_ONE_SHOT)
		s.advance(1.0/30)
		await get_tree().process_frame
		await get_tree().process_frame
		if resultat.is_empty():
			_lire(s,resultat)
		poses[nom] = resultat
		print(nom," bassin, genou, pied, main ",resultat[1][3],resultat[29][3],resultat[30][3],resultat[12][3])
		c.queue_free()
		await get_tree().process_frame
	var fichier := FileAccess.open(dossier.path_join("poses.json"),FileAccess.WRITE)
	fichier.store_string(JSON.stringify(poses))
	fichier.close()
	get_tree().quit()

func _lire(s: Skeleton3D, sortie: Array) -> void:
	for i in s.get_bone_count():
		var p := s.get_bone_global_pose(i)
		var axes := []
		for v: Vector3 in [p.basis.x,p.basis.y,p.basis.z,p.origin]:
			axes.append([v.x,v.y,v.z])
		sortie.append(axes)

func _temoin(fiche: Dictionary) -> Dictionary:
	const Importer := preload("res://corps/couture/outils/importer.gd")
	var modele := Importer.origine(fiche)
	var extrait := Importer._visible(modele,0,fiche.patron=="robe")
	var a := extrait.surface_get_arrays(0)
	var positions: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
	var pigments: PackedColorArray = a[Mesh.ARRAY_COLOR]
	var marque: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
	var zones: PackedVector2Array = a[Mesh.ARRAY_TEX_UV2]
	var indices: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	var sommets := []
	var faces := []
	var tons := []
	for i in positions.size():
		var p := positions[i]
		var c := pigments[i]
		if roundi(marque[i].x)==19:
			# Même rayon d'iris que la fonction oeil du nuanceur du jeu.
			var rayon := zones[i].length()
			c=Color(.21,.19,.16) if rayon>5.92 else c*(.065 if rayon<2.35 else .84)
		sommets.append([p.x,p.y,-p.z])
		tons.append([c.r,c.g,c.b])
	for i in range(0,indices.size(),3):
		faces.append([indices[i],indices[i+1],indices[i+2]])
	return {"p":sommets,"f":faces,"couleur":tons}
