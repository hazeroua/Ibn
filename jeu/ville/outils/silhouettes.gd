extends SceneTree
## node outils/godot.mjs script res://ville/outils/silhouettes.gd
## Ajouter -- --brut pour reproduire les plages indépendantes de l'import.
## Sans écran. La décision est commune à TOUS les triangles d'une instance.
## On contrôle aussi le relief de chaque silhouette sur les triangles réels.
const DISTANCES := [20.,60.,150.,400.,900.]
const REGLAGES := preload("res://commun/reglages.gd")
var debut := Time.get_ticks_msec()
var controles := 0
var manques := 0
var doubles := 0
var invalides := 0
var points := 0
var lots := 0
var monuments := 0
var brut := OS.get_cmdline_user_args().has("--brut")


func _initialize() -> void:
	_lancer.call_deferred()


func _lancer() -> void:
	var ville := (load("res://ville/ville.tscn") as PackedScene).instantiate()
	var chemin := "res://ville/quartiers_lies.scn"
	if not ResourceLoader.exists(chemin):
		chemin = "res://fabrique/quartiers.scn"
	var quartier := (load(chemin) as PackedScene).instantiate()
	ville.add_child(quartier)
	if not brut:
		var liens: Dictionary[MeshInstance3D,NodePath] = {}
		ville.call(&"_lier_silhouettes",quartier,liens)
		for niveau: MeshInstance3D in liens:
			niveau.visibility_parent = liens[niveau]
	var oeil := _vue()
	print("Oeil fau-1 ",oeil)
	for n: MeshInstance3D in quartier.get_children():
		if n.name.begins_with("loin_"):
			if n.visibility_range_end!=0.0:
				_erreur("Repère tronqué "+n.name)
			if not quartier.has_node("pres_"+n.name.trim_prefix("loin_")):
				_erreur("Sans version proche "+n.name)
		if not n.name.begins_with("pres_"):
			continue
		var cle := n.name.trim_prefix("pres_")
		var loin := quartier.get_node_or_null("loin_"+cle) as MeshInstance3D
		if not loin:
			_erreur("Sans murs au loin "+cle)
			continue
		var moyen := quartier.get_node_or_null("moyen_"+cle) as MeshInstance3D
		var groupe: Array[MeshInstance3D] = [loin]
		if moyen:
			groupe.append(moyen)
		groupe.append(n)
		_essayer(groupe,oeil)
	ville.free()
	var ok := lots>0 and monuments>0 and points>0 and manques+doubles+invalides==0
	ok = ok and Time.get_ticks_msec()-debut<60000
	print("VERDICT silhouettes ", "OK" if ok else "ÉCHEC", " lots ",lots," grands ",monuments,
			" points ",points," contrôles ",controles," absents ",manques," doubles ",doubles,
			" géométrie ",invalides," en %.2f s" % ((Time.get_ticks_msec()-debut)*.001))
	quit(0 if ok else 1)


func _vue() -> Vector3:
	var origine: Node = root.get_node(^"Monde")
	var scene := (load("res://faune/faune.tscn") as PackedScene).instantiate()
	var lieu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(scene.get_meta(&"lieu")))
	scene.free()
	var centre: Vector3 = origine.LIEUX[StringName(lieu.centre)]
	var photo := load("res://faune/outils/photos_faune.gd")
	var ville := Vector3(centre.x+lieu.chasse[0],origine.SOL_TUNIS,centre.y+lieu.chasse[1])
	return photo.passage(ville)+photo.RECUL_TOITS


func _erreur(message: String) -> void:
	if invalides<6:
		print(message)
	invalides += 1


func _essayer(groupe: Array[MeshInstance3D], oeil: Vector3) -> void:
	var centres := PackedVector3Array()
	var parents := PackedInt32Array()
	var seuils := PackedVector4Array()
	var boite := groupe[0].transform*groupe[0].get_aabb()
	for n in groupe:
		var b := n.custom_aabb if n.custom_aabb!=AABB() else n.get_aabb()
		var monde := n.transform*b
		centres.append(monde.get_center())
		var ombre_seule := n.cast_shadow==GeometryInstance3D.SHADOW_CASTING_SETTING_SHADOWS_ONLY
		if not monde.grow(.2).encloses(boite) or not n.visible or n.layers==0 or ombre_seule:
			_erreur("Enveloppe ou couche "+n.name)
		var parent := -1
		if not n.visibility_parent.is_empty():
			parent = groupe.find(n.get_node_or_null(n.visibility_parent))
			if parent<0 or parent>=parents.size():
				_erreur("Parent invalide "+n.name)
		parents.append(parent)
		seuils.append(Vector4(n.visibility_range_begin,n.visibility_range_end,
				n.visibility_range_begin_margin,n.visibility_range_end_margin))
	lots += 1
	var hauteur: float = boite.end.y-root.get_node(^"Monde").SOL_TUNIS
	if hauteur>12.:
		monuments += 1
		_profil(groupe,boite)
		var distances := PackedFloat32Array()
		for c in centres:
			distances.append(oeil.distance_to(c))
		if hauteur>30.:
			print(groupe[0].name," distances loin/moyen/près ",distances," choix ",_choix(oeil,centres,seuils,parents,1.,0))
	_tester(oeil,centres,seuils,parents,1.,0,groupe[0].name)
	var cible := boite.get_center()
	for reglage: Dictionary in REGLAGES.QUALITES:
		var f: float = reglage.distance
		for i in 8:
			var axe := Vector3.FORWARD.rotated(Vector3.UP,i*TAU/8.)
			for rayon: float in DISTANCES:
				var p := cible+axe*rayon
				_tester(p,centres,seuils,parents,f,0,groupe[0].name)
			# Traverser chaque raccord en arrivant de près, de loin et à froid.
			for j in seuils.size()-1:
				var p := centres[j]+axe*seuils[j].x*f
				for sens: float in [-1.,1.]:
					var etat := 0
					for pas: float in [-3.,-1.5,0.,1.5,3.]:
						var camera := p+axe*pas*sens
						etat = _tester(camera,centres,seuils,parents,f,etat,groupe[0].name)
						if pas==0.:
							_tester(camera,centres,seuils,parents,f,0,groupe[0].name)


func _tester(p: Vector3, centres: PackedVector3Array, seuils: PackedVector4Array,
		parents: PackedInt32Array, f: float, avant: int, nom: StringName) -> int:
	var masque := _choix(p,centres,seuils,parents,f,avant)
	controles += 1
	if masque==0 or masque & (masque-1):
		if manques+doubles<3:
			print(nom," facteur ",f," caméra ",p," masque ",masque)
		if masque==0:
			manques += 1
		else:
			doubles += 1
	return masque


# RendererSceneCull 4.8, _visibility_range_check : centre global et marges
# inversées au premier affichage. Un enfant exige un parent trop proche.
func _choix(p: Vector3, centres: PackedVector3Array, seuils: PackedVector4Array,
		parents: PackedInt32Array, f: float, avant: int) -> int:
	var visibles := 0
	var proches := 0
	for k in centres.size():
		if parents[k]>=0 and not (proches & (1<<parents[k])):
			continue
		var s := seuils[k]
		var signe := 1. if avant & (1<<k) else -1.
		var distance := p.distance_to(centres[k])
		if s.y>0. and distance>s.y*f+s.w*signe:
			continue
		if s.x>0. and distance<s.x*f-s.z*signe:
			proches |= 1<<k
		else:
			visibles |= 1<<k
	return visibles


# Le lointain est le noyau de maçonnerie, sans les détails ajoutés de près.
# Les rayons traversent les triangles des trois versions. Vérifier ce point
# dans chacune une fois suffit : le moteur affiche tout le lot d'un seul bloc.
const PAS := .25


func _profil(groupe: Array[MeshInstance3D], boite: AABB) -> void:
	var arbres: Array[TriangleMesh] = []
	for n in groupe:
		var arbre := n.mesh.generate_triangle_mesh()
		if not arbre:
			_erreur("Sans triangles "+n.name)
			return
		arbres.append(arbre)
	var centre := boite.get_center()
	var rayon := boite.size.length()*.5+1.
	# Projection orthographique. Les directions opposées partagent leur contour.
	for angle in 4:
		var axe := Vector3.FORWARD.rotated(Vector3.UP,angle*TAU/8.)
		var cote := axe.cross(Vector3.UP)
		var largeur := boite.size.dot(cote.abs())
		var nx := maxi(1,ceili(largeur/PAS))
		var ny := maxi(1,ceili(boite.size.y/PAS))
		var dx := cote*largeur/nx
		var dy := Vector3.DOWN*boite.size.y/ny
		var origine := centre-(dx*(nx-1)+dy*(ny-1))*.5
		for x in nx:
			_bord(groupe,arbres,origine+dx*x,dy,ny,axe*rayon,cote)
		for y in ny:
			_bord(groupe,arbres,origine+dy*y,dx,nx,axe*rayon,cote)
			_bord(groupe,arbres,origine+dy*y+dx*(nx-1),-dx,nx,axe*rayon,cote)


func _bord(groupe: Array[MeshInstance3D], arbres: Array[TriangleMesh], origine: Vector3,
		pas: Vector3, n: int, rayon: Vector3, cote: Vector3) -> void:
	for i in n:
		var p := origine+pas*i
		var ref := p-groupe[0].position
		if arbres[0].intersect_segment(ref+rayon,ref-rayon).is_empty():
			continue
		points += 1
		for k in range(1,arbres.size()):
			var q := p-groupe[k].position
			if not _couvert(arbres[k],q+rayon,q-rayon,cote):
				_erreur("Profil absent %s %s" % [groupe[k].name,p])
		return


func _couvert(arbre: TriangleMesh, a: Vector3, b: Vector3, cote: Vector3) -> bool:
	if not arbre.intersect_segment(a,b).is_empty():
		return true
	# Une maille de tolérance géométrique : biseaux, courbes et créneaux
	# sont simplifiés au loin. Aucune tolérance sur le nombre de versions.
	for x in [-1,0,1]:
		for y in [-1,0,1]:
			var decalage := (cote*float(x)+Vector3.UP*float(y))*PAS
			if not arbre.intersect_segment(a+decalage,b+decalage).is_empty():
				return true
	return false
