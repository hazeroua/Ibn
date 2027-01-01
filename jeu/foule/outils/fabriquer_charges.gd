extends SceneTree
## node outils/godot.mjs script res://foule/outils/fabriquer_charges.gd
## Bibliothèque de maillages uniquement. Le matériau des décors est
## appliqué à l'ouverture, les textures ne sont jamais sérialisées ici.
const Formes := preload("res://foule/outils/instruments.gd")
const DEST := "res://foule/donnees/charges.res"

func _initialize() -> void:
	var source := Formes.new()
	source.ouvrir_scans()
	var objets := MeshLibrary.new()
	var id := 0
	var noms := ["jarre","cabas","fagot","ballot","outre","tapis","seau","sac","paquet","pain","panier","provisions","legume",
		"peser","tisser","plier","livre","baton","chapelet","sacoche","enfant","balai","gobelet","pincee"]
	for nom: String in noms:
		var s := Formes.new()
		s.scans = source.scans
		var lots: Array[PackedInt32Array] = []
		var triangles := Vector3i.ZERO
		for i in 3:
			s.niveau = i
			s.pres = i==0
			s.indices = PackedInt32Array()
			match nom:
				"jarre": s.amphore()
				"cabas","panier","provisions": s.provisions(nom)
				"fagot": s.branches()
				"ballot": s.ballot_noue()
				"outre": s.gourde()
				"tapis": s.rouleau()
				"seau": s.puits()
				"sac": s.sac()
				"paquet": s.paquet()
				"pain": s.galettes()
				"legume": s.scan("oignon",Vector3.DOWN*.053,Basis.from_scale(Vector3.ONE*1.24))
				_: s.instrument(nom)
			triangles[i] = floori(s.indices.size()/3.)
			lots.append(s.indices)
		print("CHARGE ",nom," triangles ",triangles)
		if triangles.z<1 or triangles.x<triangles.y or triangles.y<triangles.z or s.couches.size()!=4*s.points.size():
			quit(1)
			return
		for i in s.points.size():
			if not s.points[i].is_finite() or not s.normales[i].is_finite():
				push_error("Sommet incorrect dans "+nom)
				quit(1)
				return
		var m := s.fermer(nom,lots)
		objets.create_item(id)
		objets.set_item_name(id,nom)
		objets.set_item_mesh(id,m)
		id += 1
	var erreur := ResourceSaver.save(objets,DEST,ResourceSaver.FLAG_COMPRESS)
	print("VERDICT charges ",error_string(erreur)," ",id," maillages")
	quit(int(erreur!=OK))
