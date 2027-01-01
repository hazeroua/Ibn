extends Node3D
## Vérifier les deux sens de la rencontre, une arête de la manche peut
## traverser le milieu d'un grand triangle même si ses trois sommets sortent.
const Couture := preload("res://corps/couture/personne.gd")
var cadence := 60 if "--fin" in OS.get_cmdline_user_args() else 30
var etats := ["marche","course","arret"] if "--arret" in OS.get_cmdline_user_args() else ["marche","course","saut","selle"]
var pas := 1./cadence
var duree := cadence*8/5
var liens: Array[Transform3D]=[]
var detail := "--detail" in OS.get_cmdline_user_args()
var indices := {}
var peau: Skin

func _lire(s: Skeleton3D) -> void:
	liens.clear()
	for i in s.get_bone_count():
		liens.append(s.get_bone_global_pose(i)*peau.get_bind_pose(i))

func _ready() -> void:
	_tester.call_deferred()

func _tester() -> void:
	get_tree().physics_interpolation=false
	var cam := Camera3D.new()
	add_child(cam)
	cam.position=Vector3(0,1.3,2.)
	cam.make_current()
	var phases := [.23]
	if "--foulees" in OS.get_cmdline_user_args(): phases=[0.,.11,.23,.38,.53,.72,.95]
	var refus := 0
	for phase: float in phases:
		refus+=await _serie(phase)
	print("VERDICT manches ",refus," images percées sur ",etats.size()*duree*phases.size())
	get_tree().quit(int(refus!=0))

func _serie(phase: float) -> int:
	var c := Couture.heros()
	c._manuel=true
	c.phase=phase
	add_child(c)
	var s := c.squelette
	var plis := s.get_node(^"Pans") as Couture.Plis
	peau=plis.habit.skin
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	s.skeleton_updated.connect(_lire.bind(s))
	var lots := []
	for i in 4:
		var m := plis.niveaux[2*i+1]
		lots.append(_isoler(m,i))
	var refus := 0
	for etat: String in etats:
		c.poser(&"en_selle" if etat=="selle" else &"debout")
		var allure: float={"marche":1.4,"course":5.8,"saut":3.6,"selle":0.,"arret":0.}[etat]
		var comptes := [0,0,0,0]
		var images := 0
		indices.clear()
		for k in duree:
			var v := Vector3.FORWARD*allure
			if etat=="saut": v.y=4.-k*pas*9.
			liens.clear()
			c.animer(v,etat!="saut" or k*30>=26*cadence,pas)
			await get_tree().process_frame
			if liens.is_empty():
				push_error("Aucune pose "+etat)
				refus+=1
				continue
			var perce := false
			for i in 4:
				if _perce(lots[i],plis.habit,i):
					comptes[i]+=1
					perce=true
			if perce: images+=1
		if etat=="selle" and plis.selle<.95:
			push_error("La pose en selle n’a pas été atteinte")
			refus+=1
		print(phase," ",etat," ",images," / ",duree,", niveaux ",comptes)
		if detail: print(indices)
		refus+=images
	c.free()
	return refus

func _isoler(m: ArrayMesh,niveau: int) -> Dictionary:
	var a := m.surface_get_arrays(0)
	var u: PackedVector2Array=a[Mesh.ARRAY_TEX_UV]
	var zones := PackedInt32Array()
	zones.resize(u.size())
	var zone := 0
	var fin := 0
	var largeur := 0
	for i in u.size():
		var carte := u[i]*1024.
		if carte.x!=0.:
			zone=0
			if carte.x>0 and carte.x<392 and carte.y>574 and carte.y<842:
				zone=1
				if u[i].y!=u[i-1].y: largeur=0
				largeur+=1
				fin=i+(largeur*3 if niveau==0 else 0)+4
			if carte.x>578 or (carte.x>395 and carte.y>574): zone=2
		elif zone==1 and i>fin: zone=0
		zones[i]=zone
	var faces := [[],[],[]]
	var utiles := {}
	var index: PackedInt32Array=a[Mesh.ARRAY_INDEX]
	for j in range(0,index.size(),3):
		var z := zones[index[j]]
		if z==0: continue
		for i in range(j,j+3):
			faces[z].append(index[i])
			utiles[index[i]]=true
	assert(faces[1].size()>0 and faces[2].size()>0)
	return {"a":a,"formes":m.surface_get_blend_shape_arrays(0),"faces":faces,"ids":utiles.keys()}

func _perce(lot: Dictionary,m: MeshInstance3D,niveau: int) -> bool:
	var a: Array=lot.a
	var p: PackedVector3Array=a[0].duplicate()
	var os: PackedInt32Array=a[Mesh.ARRAY_BONES]
	var poids: PackedFloat32Array=a[Mesh.ARRAY_WEIGHTS]
	for j in lot.formes.size():
		var t := m.get_blend_shape_value(j)
		if t<.00001: continue
		for i: int in lot.ids:
			p[i]+=(lot.formes[j][0][i]-a[0][i])*t
	for i: int in lot.ids:
		var q := Vector3.ZERO
		for b in range(i*4,i*4+4):
			q+=liens[os[b]]*p[i]*poids[b]
		p[i]=q*100.
	var traverse := false
	for z in [1,2]:
		var mur := TriangleMesh.new()
		var faces := PackedVector3Array()
		for i: int in lot.faces[z]: faces.append(p[i])
		mur.create_from_faces(faces)
		var bords: Array=lot.faces[3-z]
		for j in range(0,bords.size(),3):
			for e in 3:
				var i: int=bords[j+e]
				var autre: int=bords[j+(e+1)%3]
				var touche := mur.intersect_segment(p[i],p[autre])
				if touche.is_empty(): continue
				if not detail: return true
				traverse=true
				var v: int=i if z==1 else lot.faces[z][3*touche.face_index]
				var uv: Vector2=a[4][v]*1024.
				var id := str(niveau)+" "+str(roundi(uv.x))+" "+str(roundi(uv.y)-(169 if uv.y>=744 else 0))
				indices[id]=indices.get(id,0)+1
	return traverse
