extends RefCounted
## Un seul événement pour la paire, quel que soit le corps qui a rencontré l'autre.
const PLAN := Vector3(1,0,1)
var masse := 1.0
var _impact := 0.0
var _reprise := 0.0
var _epaule := 0.0
var _efface := 0.0
var _sens := 1.0
var _proche := false
var _normale := Vector3.ZERO
var _deviation := Vector3.ZERO
var _pas := Vector3.ZERO
var _duree := 0.32
var _force := 0.0
var torsion := 0.0
var choc := 0.0
var avance := 0.0
var lateral := 0.0

func animer(delta: float) -> void:
	_reprise -= delta
	_impact = maxf(0,_impact-delta)
	_efface -= delta
	_epaule = move_toward(_epaule,_sens if _efface>0 else 0.0,delta/0.15)
	choc = _force*sin(PI*_impact/_duree) if _impact>0 else 0.0
	torsion = _epaule + _sens*choc*0.46

func oublier() -> void:
	_impact = 0
	_reprise = 0
	_epaule = 0
	_efface = 0
	_proche = false
	_pas = Vector3.ZERO
	choc = 0
	torsion = 0

## Effacement volontaire, réservé aux croisements entre passants et à Barq.
func effacer(corps: CorpsAnime, vers: Vector3) -> void:
	if corps.rang or _impact>0 or not corps.voisin:
		return
	if _efface<=0:
		_sens = 1 if vers.dot(corps.global_basis.x)>0 else -1
	_efface = 0.20

func contacts(corps: CorpsAnime, c: CharacterBody3D, souhaite: Vector3) -> void:
	if corps.rang or not c.is_on_wall():
		return
	for i in c.get_slide_collision_count():
		var contact := c.get_slide_collision(i)
		# Sur une dalle, le sol peut être le premier contact du même balayage.
		for j in contact.get_collision_count():
			var autre := contact.get_collider(j)
			if c is Heros and autre is PassantFoule:
				_heurter(c,autre,-contact.get_normal(j),souhaite-autre.velocity)
			elif c is PassantFoule and autre is Heros:
				_heurter(autre,c,contact.get_normal(j),autre.velocity-souhaite)
			elif c is PassantFoule and autre is PassantFoule and not autre.protege():
				effacer(corps,-contact.get_normal(j))

func _heurter(h: Heros, p: PassantFoule, axe: Vector3, relatif: Vector3) -> void:
	if h.etat!=Heros.Etat.A_PIED or not h.corps is CorpsAnime:
		return
	var a := (h.corps as CorpsAnime).equilibre
	var b := p.corps.equilibre
	if b._proche or b._reprise>0:
		return
	var n := (axe*PLAN).normalized()
	var vitesse := relatif.dot(n)
	if vitesse<0.18:
		return
	var mobile := not (p.assis or p.etat==PassantFoule.Etat.VENDEUR or p.protege())
	var part := a.masse/(a.masse+b.masse) if mobile else 0.0
	var course := smoothstep(2.2,4.7,vitesse)
	var cote := 1.0 if n.dot(h.global_basis.x)>=0 else -1.0
	var biais := Vector3(n.z,0,-n.x)*cote
	b._proche = true
	if a._impact<=0:
		a._recevoir(h,-n,vitesse*(1-part),0.32)
		a._deviation = biais*lerpf(0.48,1.35,course)*(1.35-part)
		h.velocity = (h.velocity*PLAN).slide(n)*0.46 + a._deviation + Vector3.UP*h.velocity.y
	if p.protege():
		return
	b._recevoir(p,n,vitesse*maxf(0.32,part),lerpf(0.32,0.49,course))
	b._pas = Vector3.ZERO
	if mobile and vitesse>0.45:
		var distance := clampf((0.08+vitesse*0.115)*part,0.065,0.40*p.corps.echelle)
		var pas := (n-biais*0.32).normalized()*distance
		# Si le pas entier ne tient pas, fléchir. Ne pas chercher de côté à chaque image.
		if not p.test_move(p.global_transform.translated(Vector3.UP*0.055),pas):
			b._pas = pas
			p.corps._pieds.preparer_pas(pas)
		p.velocity = Vector3.ZERO
		p._sure = Vector3.ZERO
		if p.agent.avoidance_enabled:
			p.agent.velocity = Vector3.ZERO
	if p.distrait() and not p.lien.partenaire and randf()<0.23:
		p.voir(h.global_position+Vector3.UP*1.6,0.58)

func _recevoir(c: CharacterBody3D, n: Vector3, vitesse: float, duree: float) -> void:
	_normale = n
	_duree = duree
	_impact = duree
	_reprise = 1.0
	_force = clampf(vitesse*0.48,0.24,1.36)
	_sens = 1 if n.dot(c.global_basis.x)<0 else -1
	_efface = duree*0.57
	avance = n.dot(-c.global_basis.z)
	lateral = n.dot(c.global_basis.x)

## Laisser immédiatement reprendre la main si la commande s'éloigne du contact.
func devier(v: Vector3) -> Vector3:
	if _impact<=0 or v.dot(_normale)>0:
		return v
	var frein := smoothstep(0,0.24,_impact)
	return v.lerp(v.slide(_normale)*0.46+_deviation,frein)

## L'horloge de l'activité est suspendue. La capsule parcourt l'arc du pas
## sans jamais recevoir une seconde impulsion sous la même pression.
func rattraper(p: PassantFoule, dt: float) -> bool:
	if _proche and _impact<=0 and (not Monde.heros or p.global_position.distance_squared_to(Monde.heros.global_position)>0.81):
		_proche = false
	if _impact<=0:
		p.corps._pieds.recuperation = -1
		return false
	var v := Vector3.ZERO
	if _pas!=Vector3.ZERO:
		var t := 1.0-_impact/_duree
		var fin := t+dt/_duree
		p.corps._pieds.recuperation = minf(fin,1.0)
		var fraction := smoothstep(0.06,0.91,fin)-smoothstep(0.06,0.91,t)
		var vitesse := _pas*(fraction/dt)
		p.velocity = vitesse+Vector3.DOWN
		p.move_and_slide()
		v = p.get_real_velocity()
		p.velocity = Vector3.ZERO
		if p.is_on_wall() and v.dot(vitesse)<0.4*vitesse.length_squared():
			_pas = Vector3.ZERO
			p.corps._pieds.recuperation = -1
		if p.etat==PassantFoule.Etat.FLANEUR:
			p.retour_choc = true
			p._dechu = true
			p._depuis = 0
			p.lasse = 0.3
	p.corps.animer(p.global_basis.inverse()*v,true,dt)
	return true
