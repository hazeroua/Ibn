extends "res://corps/couture/outils/manches.gd"
## Les contrôles portent sur les triangles habillés réellement utilisés.
const Coupe:=preload("res://corps/couture/outils/reprises.gd")
var erreurs:=0
var angle_max:=0.
var pente_min:=1.
var bosse:=0.
var mesures_epaule:=0
var couture:=0.
var dos: Array[int]=[]
var bas: Array[int]=[]

func mesurer(ok: bool, texte: String) -> void:
	print("OK " if ok else "REFUS ",texte)
	if not ok: erreurs+=1

func _tester() -> void:
	get_tree().physics_interpolation=false
	var cam:=Camera3D.new()
	add_child(cam)
	cam.position=Vector3(0,1.3,2.)
	cam.make_current()
	Couture.precharger()
	for nom: String in Coupe.PROFILS:
		var maille: ArrayMesh=Couture._collection[nom].get_meta("niveaux")[0]
		_aisance(maille.surface_get_arrays(0),nom)
	var c:=Couture.heros()
	c._manuel=true
	c.phase=.23
	add_child(c)
	var s:=c.squelette
	var plis:=s.get_node("Pans") as Couture.Plis
	peau=plis.habit.skin
	s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
	s.skeleton_updated.connect(_lire.bind(s))
	var m:=plis.niveaux[1]
	var a:=m.surface_get_arrays(0)
	var uv: PackedVector2Array=a[4]
	for i in uv.size():
		var carte:=uv[i]*1024.
		if carte.x>=580 and carte.y<172.: dos.append(i)
		if carte.y>564 and carte.y<566 and carte.x>0 and carte.x<574: bas.append(i)
	_sac(a)
	for i in 126:
		c.animer(Vector3.FORWARD*(0. if i<30 else 1.4 if i<78 else 5.8),true,1./30)
		await get_tree().process_frame
		if i>=30 and i<78: _ourlet(a)
		if i>=78: _epaule(a)
	mesurer(dos.size()==147 and mesures_epaule>0 and pente_min>.3 and angle_max<35.,"épaule en course, pente minimale %.2f, cassure %.1f degrés"%[pente_min,angle_max])
	mesurer(couture<.001,"couture de côté, ouverture %.1f mm"%(1000.*couture))
	mesurer(bas.size()==38 and bosse<.008,"pointe sur le bord, marche %.1f mm"%(bosse*1000.))
	c.poser(&"en_selle")
	for j in 35:
		c.animer(Vector3.ZERO,true,1./30)
		await get_tree().process_frame
	_selle(a,m.surface_get_blend_shape_arrays(0)[3][0])
	print("VERDICT contre-épreuve ",erreurs," écart(s)")
	get_tree().quit(int(erreurs>0))

func _aisance(a: Array,nom: String) -> void:
	var ceinture:=Coupe.tour(a,0)
	if ceinture.is_empty():
		mesurer(false,"taille non trouvée "+nom)
		return
	var maximum:=Vector2.ZERO
	var p: PackedVector3Array=a[0]
	for i in p.size():
		var uv: Vector2=a[4][i]*1024.
		var gilet:=nom=="porteur" and uv.x>580. and uv.y<790.
		if not gilet and (uv.x<1 or uv.x>=574 or uv.y>570): continue
		if p[i].y<1.002 or p[i].y>1.085: continue
		var rayon:=Coupe.repere(ceinture.boucle,p[i]).x
		var k:=int(uv.y<415.) if gilet else int(uv.x>290)
		maximum[k]=maxf(maximum[k],Vector2(p[i].x,p[i].z).length()-rayon+.028)
	mesurer(maximum.x>=.02 and maximum.y>=.02 and maximum.x<=.04 and maximum.y<=.04,
			nom+" surplomb / coupe à la ceinture, devant %.1f dos %.1f mm"%[maximum.x*1000.,maximum.y*1000.])

func _point(a: Array,i: int,p: PackedVector3Array) -> Vector3:
	var q:=Vector3.ZERO
	for k in range(i*4,i*4+4):
		q+=liens[a[10][k]]*p[i]*a[11][k]
	return q

func _epaule(a: Array) -> void:
	for cote in [0,20]:
		var points:=PackedVector2Array()
		for r in range(2,7):
			var q:=_point(a,dos[r*21+cote],a[0])
			points.append(Vector2(q.z,q.y))
		var avant:=points[2]-points[1]
		var apres:=points[3]-points[2]
		if points[2].x>.24 and avant.x>.06:
			mesures_epaule+=1
			pente_min=minf(pente_min,-avant.y/avant.x)
			angle_max=maxf(angle_max,absf(rad_to_deg(avant.angle_to(apres))))

func _ourlet(a: Array) -> void:
	if bas.size()!=38: return
	for coin in [0,18]:
		var bord:=_point(a,bas[coin],a[0])
		couture=maxf(couture,bord.distance_to(_point(a,bas[coin+19],a[0])))
	for i in range(1,bas.size()-1):
		if i%19 in [0,18]: continue
		var q:=_point(a,bas[i],a[0])
		var gauche:=_point(a,bas[i-1],a[0])
		var droite:=_point(a,bas[i+1],a[0])
		bosse=maxf(bosse,(gauche.y+droite.y)*.5-q.y)

func _sac(a: Array) -> void:
	var p: PackedVector3Array=a[0]
	var rentre:=INF
	var hauteur:=0.
	# La dernière ligne du rabat revient vers le fond, par-dessus la poche.
	for i in range(2180,2191):
		var fil:=p[i]-p[i-11]
		rentre=minf(rentre,fil.dot(Vector3(-.42,0,.9)))
		hauteur=maxf(hauteur,absf(fil.y))
	mesurer(rentre>.003 and hauteur<.004,"rabat, retour en cuir %.1f mm, dénivelé %.1f mm"%[rentre*1000.,hauteur*1000.])

func _selle(a: Array,p: PackedVector3Array) -> void:
	var revers:=0
	var recul:=-INF
	for i in p.size():
		var carte: Vector2=a[4][i]*1024.
		# Milieu des deux pans libres, au passage des hanches.
		if absf(carte.x-400.)>.9 or minf(absf(carte.y-824.),absf(carte.y-656.))>1.: continue
		var point:=_point(a,i,p)
		recul=maxf(recul,point.z)
		revers+=1
	mesurer(revers==2 and recul<.10,"selle, recul du revers %.1f mm sur %d côtés"%[1000.*recul,revers])
	_bandouliere(a,p)
	var ceinture:=Coupe.tour(a,0)
	var triangles:=PackedVector3Array()
	var index: PackedInt32Array=a[12]
	for i in range(0,index.size(),3):
		var uv: Vector2=a[4][index[i]]*1024.
		if uv.x>1 and uv.x<574 and uv.y<570:
			for j in 3:
				triangles.append(_point(a,index[i+j],p)*100)
	var robe:=TriangleMesh.new()
	robe.create_from_faces(triangles)
	var coupe:=0
	var mesures:=0
	var centre:=Vector3.ZERO
	var debut: int=ceinture.debut
	for j in 24: centre+=_point(a,debut+j*7+3,p)/24.
	for j in 25:
		for k in [1,3,5]:
			var q:=_point(a,debut+j*7+k,p)
			var direction:=(q-centre)*Vector3(1.,0.,1.)
			var origine:=q+direction.normalized()*.20
			var choc:=robe.intersect_segment(origine*100,(q-direction)*100)
			if not choc: continue
			mesures+=1
			if origine.distance_to(choc.position*.01)<.20:
				coupe+=1
				if detail: print("coupe ",j," ",k," ",(.20-origine.distance_to(choc.position*.01))*1000.)
	mesurer(mesures==75 and coupe==0,"selle, ceinture recouverte en %d points sur %d"%[coupe,mesures])

func _bandouliere(a: Array,p: PackedVector3Array) -> void:
	var rangee:=Coupe._reperer(a,0)
	var index: PackedInt32Array=a[12]
	var forme:=PackedVector3Array()
	var brins:=PackedVector3Array()
	for i in range(0,index.size(),3):
		var fil: int=index[i]
		var uv: Vector2=a[4][fil]*1024.
		if uv.x>1. and uv.x<392. and uv.y>574. and uv.y<842.:
			for j in 3: forme.append(_point(a,index[i+j],p)*100)
		if fil>=rangee.sangle and fil<rangee.sac:
			for j in 3: brins.append(_point(a,index[i+j],p)*100)
	var chocs:=0
	for surfaces in [[forme,brins],[brins,forme]]:
		var mur:=TriangleMesh.new()
		mur.create_from_faces(surfaces[0])
		var bords: PackedVector3Array=surfaces[1]
		for i in range(0,bords.size(),3):
			for e in 3:
				if mur.intersect_segment(bords[i+e],bords[i+(e+1)%3]):
					chocs+=1
					if detail: print("courroie ", bords[i+e]*.01)
	mesurer(chocs==0 and not brins.is_empty() and not forme.is_empty(),"selle, %d intersections sangle et manches"%chocs)
