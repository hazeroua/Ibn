extends Node
## Contrôle du tombé. Une manche doit pendre du côté du sol, glisser vers
## le coude quand la main monte et arriver avec du retard. Un manteau doit
## rester posé sur la robe : ni tonneau autour du corps, ni fil détaché.
const Couture := preload("res://corps/couture/personne.gd")
const Manches := preload("res://corps/couture/manches.gd")
const TONNEAU := .26
var refus := 0

func _ready() -> void:
	for f in DirAccess.get_files_at("res://corps/couture"):
		if f.ends_with(".res"): _coupe(f.trim_suffix(".res"),load("res://corps/couture/"+f))
	for nom in ["marchand","lettre","paysan","fillette","heros"]: await _manche(nom)
	print("VERDICT manches ","OK" if refus==0 else str(refus)+" refus")
	get_tree().quit(int(refus>0))

func _refuser(quoi: String) -> void:
	refus+=1
	print("REFUS ",quoi)

func _coupe(nom: String,peau: ArrayMesh) -> void:
	if not peau.has_meta(&"niveaux"): return
	if not peau.has_meta(&"ampleur"): _refuser(nom+" : habit sans aisance")
	var niveaux: Array=peau.get_meta(&"niveaux")
	for n in range(0,niveaux.size(),2):
		var m: ArrayMesh=niveaux[n]
		var a := m.surface_get_arrays(0)
		var p: PackedVector3Array=a[0]
		var fil: PackedVector2Array=a[5]
		var loin := 0.
		for i in p.size():
			if fil[i].x==5. and p[i].y>.85 and p[i].y<1.25: loin=maxf(loin,absf(p[i].z))
		if peau.get_meta(&"port") in ["ouvert","ferme"] and loin>TONNEAU: _refuser("%s %d : manteau en tonneau %.3f"%[nom,n,loin])
		# Aucun bord ne s'éloigne de son étoffe quand la personne s'assoit.
		var ids: PackedInt32Array=a[Mesh.ARRAY_INDEX]
		var formes := m.surface_get_blend_shape_arrays(0)
		for k in formes.size():
			var q: PackedVector3Array=formes[k][0]
			var long := 0.
			for t in range(0,ids.size(),3):
				for b in 3:
					var u := ids[t+b]
					var v := ids[t+(b+1)%3]
					if p[u].y>.8 or p[u].distance_to(p[v])>.004: continue
					long=maxf(long,q[u].distance_to(q[v]))
			if long>.03: _refuser("%s %d forme %d : bord détaché %.3f"%[nom,n,k,long])

func _manche(nom: String) -> void:
	var c := Couture.creer(nom)
	c._manuel=true
	add_child(c)
	var s := c.squelette
	await get_tree().process_frame
	var m: SkeletonModifier3D
	for e in s.get_children():
		if e is SkeletonModifier3D and e.get_script()==Manches: m=e
	if not m:
		_refuser(nom+" : manche sans poids")
		c.free()
		return
	# Coude plié à l'horizontale, d'un coup.
	s.set_bone_pose_rotation(9,Quaternion.IDENTITY)
	s.set_bone_pose_rotation(10,Quaternion(Vector3.RIGHT,PI/2.))
	var chemin := []
	for k in 60:
		m._process_modification_with_delta(1./60.)
		chemin.append((m._pend[0] as Vector3).y)
	var axe := (s.get_bone_global_pose(12).origin-s.get_bone_global_pose(10).origin).normalized()
	if chemin[59]>-.9*(1.-axe.y*axe.y): _refuser("%s : manche qui ne pend pas %.2f"%[nom,chemin[59]])
	if chemin[1]<-.6: _refuser("%s : manche sans retard %.2f"%[nom,chemin[1]])
	s.set_bone_pose_rotation(10,Quaternion(Vector3.RIGHT,PI*.9))
	for k in 60: m._process_modification_with_delta(1./60.)
	var glisse := s.get_bone_pose_scale(Manches.PREMIER).y
	if glisse>.85: _refuser("%s : manche qui ne glisse pas %.2f"%[nom,glisse])
	c.free()
