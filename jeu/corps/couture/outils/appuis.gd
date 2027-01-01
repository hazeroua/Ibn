extends Node3D
## Contrôle hors jeu des deux mains sur la surface habillée après mélange et animation.
const Couture := preload("res://corps/couture/personne.gd")
const Plis := Couture.Plis
var camera := Camera3D.new()
var erreurs := 0
var total := 0
var plus_bas := INF
var plus_haut := -INF
var detail := "--detail" in OS.get_cmdline_user_args()

func _ready() -> void:
	_jouer.call_deferred()

func _jouer() -> void:
	get_tree().physics_interpolation=false
	add_child(camera)
	camera.position=Vector3(0,1.3,-2)
	camera.make_current()
	Couture.precharger()
	for nom in Couture._collection:
		var c := Couture.creer(nom)
		c._manuel=true
		c.phase=.3
		add_child(c)
		var s := c.squelette
		var p := s.get_node(^"Pans") as Plis
		for pose: StringName in [&"assis_siege",&"assis",&"priere",&"accroupi"]:
			if pose==&"priere":
				c.prier(28.0)
			else:
				c.set_meta(&"accroupi",pose==&"accroupi")
				c.poser(&"debout" if pose==&"accroupi" else pose)
			for i in 30:
				c.animer(Vector3.ZERO,true,1./30)
			var os: Array[Transform3D]=[]
			s.skeleton_updated.connect(_lire.bind(s,os),CONNECT_ONE_SHOT)
			s.advance(1./30)
			await get_tree().process_frame
			await get_tree().process_frame
			if os.is_empty():
				push_error("Squelette non évalué")
				get_tree().quit(1)
				return
			for niveau in 4:
				_verifier(nom,pose,p,os,niveau)
		c.free()
	if Couture._collection.size()<19 or total!=Couture._collection.size()*4*4*2+(Couture._collection.size()-1)*3*4*2*2:
		erreurs+=1
		push_error("Série incomplète")
	print("TEST ",total," appuis. Écart au contact le plus proche à pleine résolution en mm ",plus_bas*1000," à ",plus_haut*1000)
	print("VERDICT mains ",erreurs," écart(s)")
	get_tree().quit(int(erreurs>0))

func _lire(s: Skeleton3D,os: Array[Transform3D]) -> void:
	for i in s.get_bone_count():
		os.append(s.get_bone_global_pose(i))

func _deformer(a: Array,points: PackedVector3Array,liens: Array[Transform3D]) -> PackedVector3Array:
	var indices: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	var poses := PackedVector3Array()
	for i in points.size():
		var v := Vector3.ZERO
		for j in range(4*i,4*i+4):
			v+=liens[indices[j]]*points[i]*poids[j]
		poses.append(v)
	return poses

# Projection verticale des triangles sous les doigts. Écarter les manches,
# qui doivent nécessairement recouvrir le départ du poignet.
func _surface(a: Array,points: PackedVector3Array,genou: Vector3) -> PackedVector3Array:
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	var uv: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var faces := PackedVector3Array()
	for k in range(0,index.size(),3):
		var i := index[k]
		var v := uv[i]
		var os: int=a[Mesh.ARRAY_BONES][4*i]
		if os in [9,10,11,12,33,34,35,36]:
			continue
		if v.x<0 or (v.y>.556 and v.y<.824 and v.x<.383):
			continue
		var q := points[i]
		if q.z>genou.z+.35 or q.y>genou.y+.31 or q.y<genou.y-.15 or absf(q.x-genou.x)>.4:
			continue
		faces.append(q)
		faces.append(points[index[k+1]])
		faces.append(points[index[k+2]])
	return faces

func _indexer(f: PackedVector3Array) -> Dictionary:
	var grille := {}
	for i in range(0,f.size(),3):
		var bas := f[i].min(f[i+1]).min(f[i+2])*24
		var haut := f[i].max(f[i+1]).max(f[i+2])*24
		for x in range(floori(bas.x),floori(haut.x)+1):
			for z in range(floori(bas.z),floori(haut.z)+1):
				var case_ := Vector2i(x,z)
				if not grille.has(case_):
					grille[case_]=PackedVector3Array()
				grille[case_].append(f[i])
				grille[case_].append(f[i+1])
				grille[case_].append(f[i+2])
	return grille

func _hauteur(f: PackedVector3Array,p: Vector3) -> float:
	var hauteur := -INF
	for i in range(0,f.size(),3):
		var d := p-f[i]
		var u := f[i+1]-f[i]
		var v := f[i+2]-f[i]
		var det := u.x*v.z-u.z*v.x
		if absf(det)<1e-9:
			continue
		var x := (d.x*v.z-d.z*v.x)/det
		var y := (d.z*u.x-d.x*u.z)/det
		if x>=0 and y>=0 and x+y<=1:
			hauteur=maxf(hauteur,f[i].y+x*u.y+y*v.y)
	return hauteur

func _verifier(nom: String,pose: StringName,p: Plis,os: Array[Transform3D],niveau: int) -> void:
	var liens: Array[Transform3D]=[]
	for i in os.size():
		liens.append(os[i]*p.habit.skin.get_bind_pose(i))
	var maille := p.niveaux[2*niveau+1]
	var a := maille.surface_get_arrays(0)
	var formes := maille.surface_get_blend_shape_arrays(0)
	var v: PackedVector3Array=a[Mesh.ARRAY_VERTEX]
	var q := v.duplicate()
	for k in formes.size():
		var poids := p.habit.get_blend_shape_value(k)
		if poids<.00001:
			continue
		var cible: PackedVector3Array=formes[k][Mesh.ARRAY_VERTEX]
		for i in q.size():
			q[i]+=(cible[i]-v[i])*poids
	var vetement := _deformer(a,q,liens)
	var grilles := [_indexer(_surface(a,vetement,os[29].origin)),_indexer(_surface(a,vetement,os[53].origin))]
	var portraits: Array[ArrayMesh]=[p.niveaux[2*niveau]]
	# Les deux niveaux fusionnés sont communs aux quatre variantes.
	if niveau<2:
		for autre: ArrayMesh in p.niveaux[0].get_meta(&"variantes",[]):
			portraits.append(autre if niveau==0 else autre.get_meta(&"niveaux")[1])
	for variante in portraits.size():
		var identite := nom if variante==0 else nom+"-"+str(variante)
		_main(identite,pose,niveau,portraits[variante],liens,os,grilles)

func _main(nom: String,pose: StringName,niveau: int,portrait: ArrayMesh,liens: Array[Transform3D],
		os: Array[Transform3D],grilles: Array) -> void:
	var b := portrait.surface_get_arrays(0)
	var peau := _deformer(b,b[Mesh.ARRAY_VERTEX],liens)
	var index: PackedInt32Array=b[Mesh.ARRAY_BONES]
	var ligne := ""
	for cote in 2:
		var main := 12+24*cote
		var poignet := os[main].origin
		var grille: Dictionary=grilles[cote]
		var mesures := Vector3.INF
		var n := 0
		var pire := INF
		for i in peau.size():
			if index[4*i]<main or index[4*i]>main+15:
				continue
			var d := poignet.z-peau[i].z
			if d<.015:
				continue
			n+=1
			var difference := _ecart(grille,peau[i])
			pire=minf(pire,difference)
			var j := 0 if d<.075 else (1 if d<.117 else 2)
			mesures[j]=minf(mesures[j],difference*1000)
		# Tester aussi le milieu des triangles de la paume et des phalanges.
		var faces_main: PackedInt32Array=b[Mesh.ARRAY_INDEX]
		for k in range(0,faces_main.size(),3):
			var i := faces_main[k]
			if index[4*i]<main or index[4*i]>main+15:
				continue
			var point := (peau[i]+peau[faces_main[k+1]]+peau[faces_main[k+2]])/3.
			if poignet.z-point.z>=.015:
				pire=minf(pire,_ecart(grille,point))
		total+=1
		if niveau==0:
			plus_bas=minf(plus_bas,pire)
			plus_haut=maxf(plus_haut,pire)
		# Un contrôle sans intersection ne suffit pas si toute la main
		# flotte ou si le patron n'a pas été trouvé sous la main.
		if n<5 or not is_finite(pire) or pire<0. or (niveau==0 and pire>.014):
			erreurs+=1
			push_error("%s %s niveau %d main %d, écart %.2f mm, %d sommets"%[nom,pose,niveau,cote,pire*1000,n])
		ligne+=" "+str(mesures.round())+" minimum %.2f"%(pire*1000)
	if detail:
		print(nom," ",pose," ",niveau,ligne)

func _ecart(grille: Dictionary,p: Vector3) -> float:
	var cle := Vector2i(floori(p.x*24),floori(p.z*24))
	return p.y-_hauteur(grille.get(cle,PackedVector3Array()),p)
