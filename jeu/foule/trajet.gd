extends RefCounted
## Le maillage indique les virages. Les volumes du décor décident si
## le corps peut les emprunter, y compris au départ et à l'arrivée.
const PLAN := Vector3(1,0,1)
var points := PackedVector3Array()
var indice := 0
var cible := Vector3.INF
var sonde: ShapeCast3D
var hauteur := Vector3.ZERO
var source := &""

func preparer(p: PassantFoule, capsule: CapsuleShape3D) -> void:
	sonde = ShapeCast3D.new()
	sonde.enabled = false
	sonde.max_results = 1
	sonde.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	sonde.shape = capsule
	sonde.target_position = Vector3.ZERO
	p.add_child(sonde)
	sonde.top_level = true
	# Écarter le contact du sol irrégulier sans réduire le rayon.
	hauteur = Vector3.UP*(capsule.height*.5+.09)

func _libre(a: Vector3, pas: Vector3) -> bool:
	sonde.global_position = a+hauteur
	sonde.target_position = pas
	sonde.force_shapecast_update()
	return not sonde.is_colliding()

func construire(p: PassantFoule) -> bool:
	cible = p.agent.target_position
	var a := p.global_position
	source = &"direct"
	if _direct(a,cible): return true
	source = &"maillage"
	if _virages(p,a): return true
	# Pendant le chargement, la région la plus proche peut être très loin.
	# Choisir un autre rendez-vous accessible dans l’axe de la rue.
	var foule := p.get_parent() as Foule
	if not foule or p.lien.partenaire or p.lien.suivi>0: return false
	var rue := foule.rues.ici(a)
	var axe := rue.axe if rue else (cible-a).normalized()
	var meilleur := -INF
	var but := Vector3.INF
	for b in foule._proches:
		var d := b-a
		var distance := d.length_squared()
		if distance<25 or distance>1225 or absf(d.y)>.45: continue
		var note := absf(d.normalized().dot(axe))*12.-b.distance_to(cible)*.25
		if note>meilleur and _direct(a,b):
			but = b
			meilleur = note
	if not but.is_finite(): return false
	source = &"rue"
	cible = but
	p.agent.target_position = but
	return true

func _direct(a: Vector3,b: Vector3) -> bool:
	if absf(a.y-b.y)>.45 or not _libre(a,b-a) or not _libre(b,Vector3.ZERO): return false
	points.resize(2)
	points[0] = a
	points[1] = b
	indice = 1
	return true

func _virages(p: PassantFoule,a: Vector3) -> bool:
	points = NavigationServer3D.map_get_path(p.agent.get_navigation_map(),a,cible,true,p.agent.navigation_layers)
	indice = 0
	if points.size()<2 or a.distance_squared_to(points[0])>1. or cible.distance_squared_to(points[-1])>1.:
		return false
	var sol := a.y-points[0].y
	points[0] = a
	points[-1] = cible
	for i in range(1,points.size()):
		if i<points.size()-1:
			points[i].y += sol
		var b := points[i]
		if not _libre(a,b-a) or not _libre(b,Vector3.ZERO):
			return false
		a = b
	indice = 1
	return true

func suivre(q: Vector3) -> Vector3:
	var d := (points[indice]-q)*PLAN
	# Amorcer le virage dans la marge du coin, sans sauter un sommet.
	while indice+1<points.size() and d.length_squared()<.04:
		indice += 1
		d = (points[indice]-q)*PLAN
	return d.normalized()

func guider(q: Vector3, v: Vector3) -> Vector3:
	if v.is_zero_approx(): return v
	# L'évitement local peut sortir du trajet. Sonder seulement le pas
	# à venir et glisser sur la tangente si une épaule va toucher.
	if _libre(q,v.normalized()*.58): return v
	var n := (sonde.get_collision_normal(0)*PLAN).normalized()
	if n.is_zero_approx() or v.dot(n)>=0: return v
	var glisse := v.slide(n)
	if glisse.length_squared()<.04: return Vector3.ZERO
	return glisse.normalized()*v.length()
