extends RefCounted
## Une place déjà réservée par la foule, un seul figurant. L'horloge
## appartient au passant et continue quand la caméra tourne.
enum { LIBRE, ENTREE, BOUCLE, FIN, SORTIE }
const Partition := preload("res://corps/naturel/partitions.gd")
const Objets := preload("res://foule/gestes/objets.gd")
var phase := LIBRE
var objet: StringName
var entree := Vector3.ZERO
var sortie := Vector3.ZERO
var pas := 0.
var temps := 0.
var au_sol := false
var anse:=Transform3D.IDENTITY
var sol:=0.
var repris:=false
var acteur := preload("res://corps/naturel/acteur.gd").new()
var depot: MeshInstance3D
var pluie: Node

func duree() -> float:
	return Partition.SEAU_FIN if objet==&"seau" else Partition.GOBELET_FIN

func actif() -> bool:
	return phase!=LIBRE

func marche() -> bool:
	return phase==ENTREE or phase==SORTIE

func _coupe(p: PassantFoule) -> bool:
	return p.protege() or p.s_ecarte() or p.corps.equilibre._impact>0 or p.lien.suivi>0 or p.lien.partenaire or p.geste.importance>=4 or p.rentre or (pluie and pluie.intensite>0.)

func _libre(p: PassantFoule,vers: Vector3) -> bool:
	var trajet:=vers-p.poste
	if p.test_move(p.global_transform.translated(Vector3.UP*.09),trajet): return false
	var f:=p.get_parent() as Foule
	if f:
		if not f._degage(vers,.8): return false
		for g in f.gens:
			if p==g or not g.visible: continue
			var q:=Geometry3D.get_closest_point_to_segment(g.position,p.poste,vers)
			if q.distance_squared_to(g.position)<.54: return false
			if g.lien.solo.actif() and g.lien.solo.sortie.distance_squared_to(vers)<.64: return false
	return absf(p.place.hauteur(vers)-vers.y)<.12 and absf(p.place.hauteur(p.poste+trajet*.5)-vers.y)<.09

## Un grand voile est cousu aux bras : lever la main à la bouche ou au front
## le soulèverait tout entier. Ces habits gardent les gestes bas.
static func convient(p: PassantFoule) -> bool:
	var peau:=p.corps._source_proche
	return not (peau and str(peau.get_meta(&"port","")) in ["voile","haik"])

func commencer(p: PassantFoule,lieu: PlaceFoule,bien: StringName) -> bool:
	pluie=p.get_node_or_null(^"../../Faune/Pluie")
	if not convient(p): return false
	if actif() or _coupe(p) or p.assis or p.enfant or not Objets.formes.has(bien): return false
	if p.place!=lieu or not lieu.depot or lieu.depot.visible: return false
	if lieu.gens.size()!=1 or lieu.gens[0]!=p: return false
	if bien!=&"gobelet" and bien!=&"seau": return false
	if (bien==&"seau" and lieu.role!=&"porteur") or (bien==&"gobelet" and lieu.role!=&"buveur"): return false
	sol=lieu.hauteur(p.poste)
	if absf(sol-p.poste.y)>.12: return false
	if bien==&"seau":
		var support:=p.poste+p.basis*Vector3(Partition.DEPOT.x*p.geste.style.cote,0.,Partition.DEPOT.z)*p.corps.echelle
		if absf(lieu.hauteur(support)-sol)>.009: return false
	entree=p.poste+p.basis.z*1.35
	if not _libre(p,entree): return false
	var f:=p.get_parent() as Foule
	if f and f.protege(entree): return false
	sortie=p.poste+p.basis.x*1.45
	if not _libre(p,sortie):
		sortie=p.poste-p.basis.x*1.45
		if not _libre(p,sortie): return false
	depot=lieu.depot
	objet=bien
	repris=false
	p.position=entree
	p.reset_physics_interpolation()
	p.geste.equiper(&"",objet)
	p.poser(&"debout")
	p.geste.amorcer()
	pas=0.
	phase=ENTREE
	temps=0.
	return true

func interrompre(p: PassantFoule) -> void:
	if not actif(): return
	if p.protege() or au_sol:
		var bien:=p.geste._objet
		depot.mesh=bien.mesh
		var taille:=bien.global_basis.get_scale().abs()
		var q:=p.global_position-p.global_basis.z*.38
		var hauteur:=p.place.hauteur(q)
		if not is_finite(hauteur):
			q=p.poste
			hauteur=sol
		q.y=hauteur-taille.y*bien.mesh.get_aabb().position.y
		depot.global_transform=bien.global_transform if au_sol else Transform3D(Basis.from_scale(taille),q)
		depot.visible=true
		bien.visible=false
		bien.mesh=null
		p.geste._accessoire=false
		p.geste._charge=&""
		bien.top_level=false
	au_sol=false
	_terminer(p)

func _terminer(p: PassantFoule) -> void:
	phase=LIBRE
	p.lien.tache=null
	p.sans_but=not p.appele
	p.corps.ne_plus_regarder()

func avancer(p: PassantFoule,dt: float) -> bool:
	if _coupe(p):
		interrompre(p)
		return false
	if objet==&"seau" and not marche():
		if (temps>Partition.SEAU_LACHE and not au_sol and not repris) or (temps>Partition.SEAU_LEVE and au_sol):
			interrompre(p)
			return false
	temps+=dt
	if not marche(): pas=move_toward(pas,0.,dt/.4)
	if marche():
		var d:=(p.poste if phase==ENTREE else sortie)-p.position
		d.y=0.
		pas=move_toward(pas,smoothstep(.04,.44,d.length()),dt/.32)
		if d.length()>.045 and temps<4.:
			p._bouger(d.normalized()*minf(1.13,d.length()*7.),dt,true)
			_hors_champ(p,dt)
			return true
		if phase==SORTIE or temps>=4.:
			p.cap=p.rotation.y
			_terminer(p)
			return false
		phase=BOUCLE
		temps=0.
		p.poser(&"attendre")
	if phase==BOUCLE and temps>=duree()*.68:
		phase=FIN
	if phase==FIN and temps>=duree():
		phase=SORTIE
		temps=0.
		p.poser(&"debout")
	p._immobile(dt)
	_hors_champ(p,dt)
	return true

func _hors_champ(p: PassantFoule,dt: float) -> void:
	if p.corps._hors_champ or p.corps.en_lot or p.corps.partage:
		# La mise en sommeil du squelette ne doit pas sauter une prise.
		p.corps.arbre.advance(dt)
		if p.corps._manuel or p.corps._niveau==0: p.corps.squelette.advance(dt)

## Le seau change de main : la sienne, puis le sol, puis la sienne. La
## partition amène la main exactement sur l'anse, rien n'est rattrapé.
func contact(p: PassantFoule) -> void:
	if marche(): return
	var bien:=p.geste._objet
	if au_sol:
		if temps>=Partition.SEAU_REPRISE:
			au_sol=false
			repris=true
			bien.top_level=false
		return
	if repris or temps<Partition.SEAU_POSE or temps>Partition.SEAU_LACHE: return
	var tenu:=bien.global_transform
	var y:=p.place.hauteur(tenu.origin)-bien.mesh.get_aabb().position.y*tenu.basis.y.length()
	if absf(tenu.origin.y-y)>=.02: return
	tenu.origin.y=y
	anse=tenu
	acteur.anse=p.corps.squelette.to_local(tenu.origin)
	bien.top_level=true
	bien.global_transform=anse
	bien.reset_physics_interpolation()
	au_sol=true
