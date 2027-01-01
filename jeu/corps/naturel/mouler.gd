extends Node3D
const Lecture := preload("res://corps/naturel/lecteur.gd")
const Personne := preload("res://corps/couture/personne.gd")
const Objets := preload("res://foule/gestes/objets.gd")
func _ready() -> void:
	examiner.call_deferred()

const FICHIER := "res://corps/naturel/empreintes.res"
func examiner() -> void:
	var fait := {}
	var a := 0
	var b := 48
	for option in OS.get_cmdline_user_args():
		if option.begins_with("--de="): a=option.get_slice("=",1).to_int()
		if option.begins_with("--a="): b=option.get_slice("=",1).to_int()
	var cartes := Resource.new()
	if ResourceLoader.exists(FICHIER): cartes=load(FICHIER)
	for i in Foule.RESERVE:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(i,Personne.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		var cle := str(p.corps.get_meta(&"couture"))
		if not fait.has(cle):
			fait[cle]=true
			if fait.size()>a and fait.size()<=b:
				p.paraitre(Vector3.ZERO,0.)
				_mouler(p,cartes,cle)
				print(cle," ",fait.size()," ",Time.get_ticks_msec())
				if ResourceSaver.save(cartes,FICHIER,ResourceSaver.FLAG_COMPRESS)!=OK:
					get_tree().quit(1)
					return
		p.free()
		if fait.size()>=b: break
	get_tree().quit()

func _mouler(p: PassantFoule,cartes: Resource,patron: String) -> void:
	var s := p.corps.squelette
	var l := Lecture.new()
	l.installer(p.corps)
	l.complet=true
	l.miroir=false
	l.sol=false
	l.jouer(&"Walk_Carry_Loop")
	var outil := MeshInstance3D.new()
	outil.mesh=Objets.formes[&"ballot"]
	s.add_child(outil)
	var sac := TriangleMesh.new()
	sac.create_from_faces(outil.mesh.get_faces())
	var tissu := preload("res://foule/outils/mesure_tissu.gd").new()
	tissu.preparer(s)
	print("paumes ",tissu.paume[0].size())
	var prise := outil.mesh as ArrayMesh
	var donnees := prise.surface_get_arrays(0)
	var initiales: PackedVector3Array=donnees[0]
	var positions := initiales.duplicate()
	var faces: PackedInt32Array=donnees[Mesh.ARRAY_INDEX]
	var sommets := {}
	var clefs: Array[Vector3i]=[]
	for i in positions.size():
		var cle := Vector3i((positions[i]*100000.).round())
		clefs.append(cle)
		if not sommets.has(cle): sommets[cle]=[]
		sommets[cle].append(i)
	var formes := []
	var axes := []
	var couches := []
	for k in 8:
		l.avancer(.19)
		l.porter(outil)
		var inverse := outil.transform.affine_inverse()
		for i in tissu.plis.size():
			var j := tissu.peau.get_bind_bone(i)
			if j<0: j=s.find_bone(tissu.peau.get_bind_name(i))
			if j>=0: tissu.plis[i]=s.get_bone_global_pose(j)*tissu.peau.get_bind_pose(i)
		for cote in 2:
			for i in tissu.paume[cote]:
				var os := tissu.os[i*4]-12-cote*24
				var pt := inverse*tissu._plier(i)
				couches.append((os+2)/3+6*cote)
				formes.append(pt)
				axes.append(pt.normalized())
	for tour in 16:
		var ecarts := PackedFloat32Array()
		ecarts.resize(12)
		ecarts.fill(INF)
		var contacts := {}
		var mods := {}
		for i in formes.size():
			var axe: Vector3=axes[i]
			var contact := sac.intersect_ray(axe,-axe)
			if not contact: continue
			var jeu: float=formes[i].length()-Vector3(contact.position).length()
			var n: int=couches[i]
			var j: int=contact.face_index*3
			if jeu<ecarts[n]:
				contacts[n]=j
				ecarts[n]=jeu
			if jeu>.002: continue
			for r in 3:
				var cle: Vector3i=clefs[faces[j+r]]
				mods[cle]=minf(mods.get(cle,0.),jeu-.002)
		if tour==15: print("mm ",ecarts)
		if tour==15: break
		for n in 12:
			if ecarts[n]<.004: continue
			var j: int=contacts[n]
			for r in 3:
				var cle := clefs[faces[j+r]]
				if not mods.has(cle): mods[cle]=minf(.005,ecarts[n]-.002)
		for cle in mods:
			if tour>=12 and mods[cle]>0.: continue
			for i in sommets[cle]:
				positions[i]+=positions[i].normalized()*float(mods[cle])*.92
		donnees[0]=positions
		var m := ArrayMesh.new()
		m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,donnees)
		prise=m
		sac=TriangleMesh.new()
		sac.create_from_faces(prise.get_faces())
	var diff := PackedVector3Array()
	var index := PackedInt32Array()
	for i in positions.size():
		if positions[i]!=initiales[i]:
			index.append(i)
			diff.append(positions[i])
	cartes.set_meta(patron,[index,diff])
