extends Node3D
## Banc processeur sans carte graphique. Hors chargement, lumière, soumission
## au pilote et déformation des sommets. Coût par mise à jour demandée.
const Fabrique := preload("res://corps/couture/personne.gd")

func _ready() -> void:
	mesurer.call_deferred()

func mesurer() -> void:
	var profils := ["marchand","porteuse","porteur","forgeron","paysan","boulanger","apprenti","ancien",
		"lettre","mere","tisseuse","fillette","garcon","heros"]
	profils.append_array(Fabrique.SECONDE.values())
	for nom: String in profils:
		if not ResourceLoader.exists("res://corps/couture/"+nom+".res"):
			continue
		for nouveau in 2:
			var source := load("res://corps/couture/"+nom+".res") as ArrayMesh
			var c: CorpsAnime
			if nouveau:
				c=Fabrique.creer(nom)
			elif nom=="heros":
				c=(load("res://corps/corps_heros.tscn") as PackedScene).instantiate() as CorpsAnime
			else:
				c=Corps.passant(42,{"profil":nom.get_slice("_",0),"tenue":source.get_meta(&"tenue"),"variante":0}) as CorpsAnime
			c.phase=.3
			c._manuel=true
			c.echelle=1
			add_child(c)
			await get_tree().process_frame
			var chair := c.squelette.get_node(^"Chair") as MeshInstance3D
			var habit := c.squelette.get_node(^"Habit") as MeshInstance3D
			var appels := chair.mesh.get_surface_count()
			var triangles: int = (chair.mesh as ArrayMesh).surface_get_array_index_len(0)/3
			var memoire := 0
			for nom_carte: String in ["sillons","tissages"]:
				var planches := load("res://corps/donnees/"+nom_carte+".res") as Planches
				for im in planches.images:
					memoire+=im.get_data_size()
			var plis := c.squelette.get_node_or_null(^"Pans")
			if nouveau:
				_verifier_niveaux(plis)
				var minimum := triangles
				var maximum := triangles
				var autres: Array=source.get_meta(&"variantes",[])
				assert(autres.size()==(0 if nom=="heros" else 3))
				for autre: ArrayMesh in autres:
					var n := autre.surface_get_array_index_len(0)/3
					minimum=mini(minimum,n)
					maximum=maxi(maximum,n)
					assert(autre.get_meta(&"niveaux")[0]==habit.mesh)
				var poids := (habit.mesh as ArrayMesh).surface_get_array_index_len(0)/3
				print("TEST variantes ",nom," ",minimum+poids," à ",maximum+poids)
				triangles+=(habit.mesh as ArrayMesh).surface_get_array_index_len(0)/3
				appels+=habit.mesh.get_surface_count()
				var mat := habit.mesh.surface_get_material(0) as ShaderMaterial
				var carte := mat.get_shader_parameter(&"relief_cousu") as Texture2D
				if carte.get_image()!=null:
					memoire+=carte.get_image().get_data_size()
			var mesures := PackedFloat64Array()
			for j in 10:
				var debut := Time.get_ticks_usec()
				for i in 60:
					c.position.z-=.02
					c.animer(Vector3.FORWARD*1.2,true,1.0/60)
				var dt := (Time.get_ticks_usec()-debut)/60.0
				if j>0:
					mesures.append(dt)
				await get_tree().process_frame
			mesures.sort()
			var us := 0.0
			if plis:
				var echantillons := PackedFloat64Array()
				for tour in 9:
					var debut := Time.get_ticks_usec()
					for j in 60:
						plis._process_modification_with_delta(1.0/60)
					echantillons.append((Time.get_ticks_usec()-debut)/60.0)
				echantillons.sort()
				us=echantillons[4]
			print("TEST ",nom," nouveau=",nouveau," triangles=",triangles," appels=",appels,
				" textures=",memoire," animer_us=",mesures[4]," guides_seuls_us=",us," total_us=",mesures[4]+us)
			c.queue_free()
			await get_tree().process_frame
	get_tree().quit()

func _verifier_niveaux(plis: Node) -> void:
	var precedent := 40001
	var valeurs := PackedInt32Array()
	for i in 4:
		var portrait := plis.niveaux[2*i] as ArrayMesh
		var tissu := plis.niveaux[2*i+1] as ArrayMesh
		var n := ((0 if tissu.has_meta(&"fusion") else portrait.surface_get_array_index_len(0))+tissu.surface_get_array_index_len(0))/3
		assert(n<precedent and n>0)
		assert(tissu.get_surface_count()==1 and tissu.get_blend_shape_count() in [3,4,5])
		assert(tissu.surface_get_material(0)==plis.niveaux[1].surface_get_material(0))
		var a := tissu.surface_get_arrays(0)
		var sommet: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var poids: PackedFloat32Array = a[Mesh.ARRAY_WEIGHTS]
		var os: PackedInt32Array = a[Mesh.ARRAY_BONES]
		for k in sommet.size():
			var total := 0.0
			for j in range(4*k,4*k+4):
				assert(os[j]>=0 and os[j]<plis.get_skeleton().get_bone_count())
				total+=poids[j]
			assert(absf(total-1.0)<.002 and sommet[k].is_finite())
		precedent=n
		valeurs.append(n)
	print("TEST Triangles par distance ",valeurs)
