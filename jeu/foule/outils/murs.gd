extends Node
## Même ouverture, même graine. Les durées sont des secondes-personnes.
const PLAN := Vector3(1,0,1)
const DUREE := 16.
var foule: Foule
var rayon := RayCast3D.new()
var volume := ShapeCast3D.new()
var temps := 0.
var total := Compte.new()
var comptes: Array[Compte] = []

class Compte:
	var tour := 0
	var avant := Vector3.INF
	var but := Vector3.INF
	var duree := 0.
	var mur := 0.
	var lent := 0.
	var dedans := 0.
	var angle := 0.
	var mobile := 0.
	var defauts := 0
	var depart := Vector3.ZERO

	func ajouter(dt: float, face: bool, lentement: bool, traverse: bool, degres: float) -> void:
		duree += dt
		if face: mur += dt
		if lentement: lent += dt
		if traverse: dedans += dt
		if degres >= 0:
			angle += degres*dt
			mobile += dt

	func bilan() -> String:
		return "marche %.2f mur %.2f lent %.2f volume %.2f angle %.2f°" % [duree,mur,lent,dedans,angle/maxf(.001,mobile)]

func _ready() -> void:
	seed(1347)
	process_physics_priority = 100
	rayon.enabled = false
	volume.enabled = false
	rayon.collision_mask = Monde.COUCHE_DECOR | Monde.COUCHE_OBJETS
	volume.collision_mask = rayon.collision_mask
	volume.target_position = Vector3.ZERO
	volume.max_results = 1
	add_child(rayon)
	add_child(volume)
	add_child(load("res://principal/principal.tscn").instantiate())

func _physics_process(dt: float) -> void:
	if Engine.get_physics_frames()>1800:
		print("VERDICT murs ÉCHEC chargement")
		get_tree().quit(1)
		return
	if not foule:
		if Monde.heros:
			foule = find_child("Foule",true,false) as Foule
		if not foule: return
	if not foule._pret: return
	if comptes.is_empty():
		for p in foule.gens: comptes.append(Compte.new())
		Monde.heros.global_position = Vector3(30,12.1,46)
	temps += dt
	for i in foule.gens.size():
		var p := foule.gens[i]
		var c := comptes[i]
		if not p.visible or p.etat!=PassantFoule.Etat.MARCHE or p.protege() or p.lien.solo.actif() or (p.s_ecarte() and p._axe==Vector3.ZERO):
			c.avant = Vector3.INF
			continue
		if foule._ecoules[i]>0: continue
		var q := p.global_position
		if not c.avant.is_finite() or c.but!=p.agent.target_position:
			c.but = p.agent.target_position
			c.depart = q
			c.avant = q
			c.defauts = 0
			c.tour = foule._tour
			continue
		var pas := dt*(foule._tour-c.tour)
		c.tour = foule._tour
		var d := (q-c.avant)*PLAN
		c.avant = q
		var cap := -p.global_basis.z
		rayon.global_position = q+Vector3.UP*.9
		rayon.target_position = cap*.6
		rayon.force_raycast_update()
		var face := rayon.is_colliding()
		volume.shape = p._forme.shape
		volume.global_position = p._forme.global_position+Vector3.UP*.025
		volume.force_shapecast_update()
		var dedans := volume.is_colliding()
		var vitesse := 2.28 if p.lien.suivi>0 else maxf(1.04,p.allure)*p.lien.allure*float(p.geste.style.VITESSE[p.geste.style.demarche])
		var lent := d.dot(cap)<pas*vitesse*.3
		var angle := rad_to_deg(cap.angle_to(d)) if d.length_squared()>.000001 else -1.
		c.ajouter(pas,face,lent,dedans,angle)
		total.ajouter(pas,face,lent,dedans,angle)
		var faute := int(face)+2*int(dedans)+4*int(lent)+8*int(angle>15)
		if faute & ~c.defauts:
			c.defauts |= faute
			var chemin: Variant = p.get(&"trajet")
			print("TRAJET ",i," ",c.depart," vers ",c.but," défaut ",q," mur ",face," lent ",lent," volume ",dedans," angle ",snappedf(angle,.1)," source ",chemin.source if chemin else &"NavigationAgent3D")
	if temps+.0001<DUREE: return
	for i in comptes.size():
		if comptes[i].duree>0: print("BILAN ",i," ",comptes[i].bilan())
	print("TOTAL ",total.bilan())
	var bon := total.duree>100 and total.mur<.005*total.duree and total.lent<.15*total.duree and total.dedans==0 and total.angle<3*total.mobile
	print("VERDICT murs ", "OK" if bon else "ÉCHEC")
	get_tree().quit(0 if bon else 1)
