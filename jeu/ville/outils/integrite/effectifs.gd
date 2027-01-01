extends RefCounted
## Comptage des scènes relues. Une pose par objet, même quand plusieurs
## matériaux le composent. Les versions lointaines sont vérifiées par portees.mjs.
const BASE := "res://ville/lieux/effectifs_tunis.json"
const SORTIE := "res://ville/.banc/effectifs.csv"
var comptes := {}
var empreintes := {}
var erreurs := 0


func _noter(nom: String, lieu: String, n := 1) -> void:
	var cle := nom+";"+lieu
	comptes[cle] = comptes.get(cle,0)+n


func _case(x: float, z: float, pas := 24) -> String:
	return "%d,%d"%[floori(x/pas)*pas,floori(z/pas)*pas]


func _erreur(message: String) -> void:
	erreurs+=1
	if erreurs<10:
		push_error(message)


func _lire(nom: String) -> Node:
	var scene := ResourceLoader.load("res://"+nom+".scn","",ResourceLoader.CACHE_MODE_IGNORE) as PackedScene
	return scene.instantiate()


func _lot(r: Node, chemin: String, nom: String, n: int, groupe: bool, pres: bool) -> void:
	var total := 0
	for suffixe in ["","_haut"]:
		var i := r.get_node_or_null(chemin+suffixe) as GeometryInstance3D
		if not i or not i.visible:
			continue
		if i is MeshInstance3D:
			if i.mesh and i.mesh.get_surface_count():
				total+=1
				if pres:
					_unique(nom,i.position)
			continue
		var m := (i as MultiMeshInstance3D).multimesh
		if not m or not m.mesh or not m.mesh.get_surface_count():
			continue
		var a := m.buffer
		var pas := 20 if m.use_custom_data else 16
		if a.size()!=pas*m.instance_count:
			_erreur("Matrices absentes "+chemin)
			continue
		total+=m.instance_count
		var forme := m.mesh.get_aabb()
		for k in range(0,a.size(),pas):
			var p := Vector3(a[k+3],a[k+7],a[k+11])
			if groupe:
				var t := Transform3D(Vector3(a[k],a[k+4],a[k+8]),Vector3(a[k+1],a[k+5],a[k+9]),
					Vector3(a[k+2],a[k+6],a[k+10]),p)
				var b := t*forme
				if not i.custom_aabb.grow(.002).encloses(b):
					_erreur("Hors boîte de visibilité "+nom+" "+chemin)
			if pres:
				p+=i.position
				if groupe:
					_unique(nom,p)
				else:
					_noter(nom,_case(p.x,p.z))
	if total!=n:
		_erreur("%s %s, %d au lieu de %d"%[nom,chemin,total,n])


func _unique(nom: String, p: Vector3) -> void:
	var cle := [nom,Vector3i((p*1000).round())]
	if not empreintes.has(cle):
		empreintes[cle]=true
		_noter(nom,_case(p.x,p.z))


func ville(d: Dictionary, prefixe := "ville/") -> void:
	var s := _lire(prefixe+"series_liees")
	var k := 0
	for f: Dictionary in d.series:
		for q: Dictionary in f.lots:
			k+=1
			_lot(s,"s%d"%k,"série/"+str(f.nom).get_slice("|",0),int(q.n),false,not f.loin)
	s.free()
	var r := _lire(prefixe+"decors_lies")
	k=0
	for q: Dictionary in d.decors:
		k+=1
		_lot(r,"d%d"%k,"décor/"+str(q.nom),1,false,bool(q.pres))
	for q: Dictionary in d.poses:
		k+=1
		var menu := q.has("court")
		var nom := ("sol/" if menu else "pose/")+str(d.formes[int(q.f)].nom)
		_lot(r,"p%d"%k,nom,int(q.n),not menu,bool(q.pres))
	r.free()
	for f: Dictionary in d.arbres:
		for q: Dictionary in f.l:
			_noter("plantation/"+str(f.genre),_case(q.m[12],q.m[14]))
	for p: Array in d.lampes:
		_noter("éclairage/lampe",_case(p[0],p[2]))


func pays(lieux := "terre/donnees/lieux") -> void:
	for fichier in [lieux,"terre/donnees/camp","ville/etals"]:
		var scene := _lire(fichier)
		for i: GeometryInstance3D in scene.find_children("*","GeometryInstance3D",true,false):
			if not i.visible or i.visibility_range_begin>0:
				continue
			var nom := "lieu/"+str(scene.name)+"/"+str(i.name)
			var pose := i.transform
			var parent := i.get_parent()
			while parent is Node3D:
				pose = (parent as Node3D).transform*pose
				parent = parent.get_parent()
			if i is MultiMeshInstance3D:
				var m := (i as MultiMeshInstance3D).multimesh
				var a := m.buffer
				for j in m.instance_count:
					var k := j*(12+4*int(m.use_colors)+4*int(m.use_custom_data))
					var p := pose*Vector3(a[k+3],a[k+7],a[k+11])
					_noter(nom,_case(p.x,p.z,120))
			elif i is MeshInstance3D and i.mesh:
				for k in i.mesh.get_surface_count():
					# Les sommets des ensembles fusionnés sont déjà en coordonnées
					# de pays. Leur nœud est souvent à l'origine de la carte.
					var territoires := {}
					var sommets: PackedVector3Array = i.mesh.surface_get_arrays(k)[Mesh.ARRAY_VERTEX]
					for v in sommets:
						var p := pose*v
						territoires[_case(p.x,p.z,120)] = true
					for case_pays: String in territoires:
						_noter(nom+"/"+i.mesh.surface_get_name(k),case_pays)
		scene.free()
	var semis := load("res://terre/donnees/semis.res") as DonneesSemis
	for espece: StringName in semis.places:
		var a := semis.places[espece]
		for k in range(0,a.size(),12):
			_noter("semis/"+str(espece),_case(a[k+3],a[k+11],120))


func verifier(d: Dictionary) -> bool:
	ville(d)
	pays()
	var source: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(BASE))
	var avant: Dictionary = source.comptes
	var cles := avant.duplicate()
	cles.merge(comptes)
	var ordre := cles.keys()
	ordre.sort()
	var f := FileAccess.open(SORTIE,FileAccess.WRITE)
	f.store_line("type;case x,z;avant;après;écart")
	var types := {}
	for cle: String in ordre:
		var a := int(avant.get(cle,0))
		var b := int(comptes.get(cle,0))
		f.store_line("%s;%d;%d;%d"%[cle,a,b,b-a])
		var nom := cle.get_slice(";",0)
		types[nom] = types.get(nom,Vector2i.ZERO)+Vector2i(a,b)
		# La répartition des petits débris varie avec l'assise du pavage.
		# Leur effectif global reste soumis au même seuil que les autres.
		if not nom.begins_with("sol/") and b*100<a*98:
			_erreur("%s, %d au lieu de %d"%[cle,b,a])
	for nom: String in types:
		var t: Vector2i = types[nom]
		if t.y*100<t.x*98:
			_erreur("%s, %d au lieu de %d"%[nom,t.y,t.x])
	f.close()
	print("Effectifs ",types.size()," types, ",ordre.size()," localisations, ",erreurs," erreurs")
	return erreurs==0 and not avant.is_empty()
