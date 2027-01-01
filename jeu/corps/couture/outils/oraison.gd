extends "res://corps/couture/outils/appuis.gd"
## Une unité entière de prière. La paume touche la cuisse seulement au
## repos sur les talons. Ailleurs vérifier que la main ne traverse pas le
## lé, y compris au moment de se prosterner ou de se relever.
const SUITE := [0.,2.55,14.4,20.9,21.6,24.,28.4,33.,36.1,36.8,38.]
var lignes:=0
func _jouer() -> void:
	get_tree().physics_interpolation=false
	add_child(camera)
	camera.position=Vector3(0,1.3,-2)
	camera.make_current()
	Couture.precharger()
	for nom in Couture._collection:
		var c:=Couture.creer(nom)
		c._manuel=true
		add_child(c)
		var s:=c.squelette
		var plis:=s.get_node("Pans") as Plis
		var os: Array[Transform3D]=[]
		s.skeleton_updated.connect(func(): os.clear(); _lire(s,os))
		c.prier(0.)
		var instant:=0.
		for t: float in SUITE:
			os.clear()
			var pas:=maxi(1,roundi((t-instant)*30))
			for j in pas: c.arbre.advance((t-instant)/pas)
			instant=t
			s.advance(1./60)
			await get_tree().process_frame
			if not os:
				erreurs+=1
				push_error("Aucune pose "+nom)
				continue
			if detail and nom in ["heros","boulanger"]: print("repères ",t," ",os[1].origin," ",os[1].basis.get_euler()," ",os[12].origin," ",os[29].origin)
			lignes+=1
			if t==28.4:
				_verifier(nom,&"priere",plis,os,0)
			else:
				_passage(nom,t,plis,os)
		c.free()
	if Couture._collection.size()<19 or lignes!=Couture._collection.size()*SUITE.size(): erreurs+=1
	print("VERDICT prière ",lignes," poses, ",erreurs," écart(s)")
	get_tree().quit(int(erreurs>0))

func _passage(nom: String,t: float,p: Plis,os: Array[Transform3D]) -> void:
	var liens: Array[Transform3D]=[]
	for i in os.size(): liens.append(os[i]*p.habit.skin.get_bind_pose(i))
	var a:=p.niveaux[1].surface_get_arrays(0)
	var points:=_etoffe(p.niveaux[1],a,p,liens)
	var index: PackedInt32Array=a[12]
	var uv: PackedVector2Array=a[4]
	var b:=p.niveaux[0].surface_get_arrays(0)
	var mains:=_deformer(b,b[0],liens)
	var faces: PackedInt32Array=b[12]
	var bras: PackedInt32Array=b[10]
	for main in [12,36]:
		var autour:=AABB(os[main].origin,Vector3.ZERO).grow(.23)
		var tissu:=PackedVector3Array()
		for j in range(0,index.size(),3):
			var i:=index[j]
			var v:=uv[i]
			if v.x<=0 or (v.y>.556 and v.y<.824 and v.x<.383): continue
			if not autour.has_point(points[i]) and not autour.has_point(points[index[j+1]]) and not autour.has_point(points[index[j+2]]): continue
			for r in 3: tissu.append(points[index[j+r]]*100)
		if tissu.is_empty(): continue
		var paume:=PackedVector3Array()
		for j in range(0,faces.size(),3):
			if bras[4*faces[j]]<main or bras[4*faces[j]]>main+15: continue
			for r in 3: paume.append(mains[faces[j+r]]*100)
		if paume.is_empty() or _croiser(tissu,paume) or _croiser(paume,tissu):
			erreurs+=1
			print("REFUS ",nom," t ",t," main ",main)

# Le sommet du pli peut rencontrer le milieu d'une phalange, et inversement.
func _croiser(surface: PackedVector3Array,autre: PackedVector3Array) -> bool:
	var mur:=TriangleMesh.new()
	mur.create_from_faces(surface)
	for j in range(0,autre.size(),3):
		for r in 3:
			var rencontre:=mur.intersect_segment(autre[j+r],autre[j+(r+1)%3])
			if rencontre:
				if detail: print("contact ",rencontre.position*.01)
				return true
	return false
