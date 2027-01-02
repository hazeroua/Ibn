extends RefCounted
## Chaque marcheur examine son couloir à 10 Hz. Pour deux trajectoires
## opposées, prendre sa droite donne deux directions monde opposées.
var _contre: PassantFoule
var _duree := 0.0

# Une épaule touchée une fois garde son mouvement d'origine. Si les deux
# continuent à se pousser, ouvrir la voie du côté libre après le choc.
func _ceder(h: CharacterBody3D, dt: float) -> void:
	var proche: PassantFoule
	if h.is_on_wall() and Input.is_action_pressed(&"avancer"):
		for i in h.get_slide_collision_count():
			var passant := h.get_slide_collision(i).get_collider() as PassantFoule
			if passant and not passant.assis and not passant.protege() and passant.etat!=PassantFoule.Etat.VENDEUR:
				proche = passant
				break
	if _contre!=proche:
		_contre = proche
		_duree = 0.0
	if not proche:
		return
	_duree += dt
	if _duree < .21 or proche._fuite_reste>0:
		return
	var face := -h.global_basis.z.slide(Vector3.UP).normalized()
	var cote := face.cross(Vector3.UP)
	if cote.dot(proche.global_position-h.global_position)<0:
		cote = -cote
	var depart := proche.global_transform.translated(Vector3.UP*.075)
	for dir: Vector3 in [cote,-cote,face]:
		if proche.test_move(depart,dir*.68):
			continue
		proche._retard = -1
		proche._fuite = dir*1.67
		proche._axe = Vector3.ZERO
		proche._petit_ecart = false
		proche._fuite_reste = .46
		proche._dernier_ecart = 1.0
		proche._cote_fixe = dir
		break
	_duree = 0.0

func prevoir(f: Foule, tour: int) -> void:
	_ceder(Monde.heros, f.get_physics_process_delta_time())
	for i in range(tour%6,f.gens.size(),6):
		var p := f.gens[i]
		if p.etat!=PassantFoule.Etat.MARCHE or p.corps.distance>20 or p.protege() or p._fuite_reste>0 or p.corps.equilibre._impact>0:
			continue
		var origine := p.global_position
		var vitesse := p.velocity*Vector3(1,0,1)
		var proche := 1.1
		var danger: PassantFoule
		var distance := 0.0
		for g in f.gens:
			if p==g or not g.visible:
				continue
			var r := g.global_position-origine
			if r.length_squared()>16 or absf(r.y)>1.35 or g.protege():
				continue
			r.y = 0
			var u := g.velocity*Vector3(1,0,1)-vitesse
			var t := -r.dot(u)/maxf(0.001,u.length_squared())
			if t<=0 or t>=proche:
				continue
			var d := (r+t*u).length_squared()
			if d<0.5625:
				proche = t
				danger = g
				distance = d
		if not danger:
			continue
		if not p._proche:
			p._frein = 0.16
			p._attendre = proche<0.46
			continue
		if distance<0.4356:
			p.corps.equilibre.effacer(p.corps,danger.global_position-p.global_position)
		var v := danger.velocity*Vector3(1,0,1)
		if p._dernier_ecart<=0:
			p._fuite_cote = -1.0
		p.contourner(danger.global_position,v,0.75,1.1,1.18,true)


## Contrôler seulement les déplacements réels. Ni requête physique ni
## liste de contacts à construire pour les personnes immobiles.
static func retenir(p: PassantFoule, avant: Vector3, pousse: bool) -> void:
	if not pousse:
		p.sol_ecart = INF
	elif p.sol_ecart == INF:
		p.sol_ecart = avant.y
	if p.global_position.y > minf(avant.y + 0.045, p.sol_ecart + 0.12) or _traverse(p,avant):
		p.global_position = avant
		p.velocity = Vector3.ZERO

# La récupération sur un obstacle peut repousser un marcheur jusque
# dans son voisin. Ne valider que le trajet réellement libre, même loin.
const DIAMETRE := 2.*(preload("res://foule/rues.gd").RAYON+.02)
static func _traverse(p: PassantFoule,avant: Vector3) -> bool:
	var foule:=p.get_parent() as Foule
	if not foule: return false
	var fin:=p.global_position
	var pas:=(fin-avant)*Vector3(1,0,1)
	var longueur2:=pas.length_squared()
	if longueur2<.000001: return false
	for g in foule.gens:
		if p==g or not g.visible: continue
		var d:=g.global_position-avant
		if (longueur2<.16 and d.length_squared()>2.) or absf(d.y)>1.: continue
		d.y=0.
		var projection:=pas.dot(d)
		if projection<=0.: continue
		if projection>=longueur2:
			if (d-pas).length_squared()<DIAMETRE*DIAMETRE-.0001: return true
		elif d.length_squared()-projection*projection/longueur2<DIAMETRE*DIAMETRE-.0001:
			return true
	return false

static func rattraper(p: PassantFoule, dt: float) -> bool:
	var avant := p.global_position
	if not p.corps.equilibre.rattraper(p, dt):
		return false
	retenir(p, avant, true)
	return true
