extends RefCounted
## Un seul franchissement à la fois. On mesure le mur depuis le dernier
## appui, pas depuis le sommet du saut, pour ne jamais cumuler les hauteurs.
const MAXI := 2.21
const MINI := .48
const HAUT := Vector3.UP
const SONDES := [0.,.20,-.20,.34,-.34]
const CENTRES := [0.,.14,-.14,.28,-.28]
var actif := false
var phase := 0.
var bord := Vector3.ZERO
var avant := Vector3.FORWARD
var origine := Vector3.ZERO
var arrivee := Vector3.ZERO
var hauteur := 0.
var duree := 0.
var _pression := 0.
var _attente := 0.
var _sol := INF
var _face := 0.
var _relache := false
var _rayon: RayCast3D
var _choc := KinematicCollision3D.new()
const Geste := preload("res://heros/hisser.gd")
var _pose: Geste

func installer(h: Heros) -> void:
	_rayon = RayCast3D.new()
	_rayon.enabled = false
	_rayon.top_level = true
	_rayon.collision_mask = Monde.COUCHE_DECOR
	_rayon.hit_from_inside = true
	h.add_child(_rayon)
	if h.corps is CorpsAnime:
		var geste := Geste.new()
		geste.installer(h.corps,self)
		_pose = geste
		_pose.active = false

func effacer() -> void:
	actif = false
	_sol = INF
	_pression = 0.
	_attente = 0.
	_relache = false
	phase = 0.
	if _pose:
		_pose.active = false
		_pose.ourlet.active = false

func _touche(p: Vector3,v: Vector3) -> bool:
	_rayon.global_transform = Transform3D(Basis.IDENTITY,p)
	_rayon.target_position = v
	_rayon.force_raycast_update()
	return _rayon.is_colliding() and _rayon.get_collider() is StaticBody3D

func vouloir(h: Heros, d: Vector3, au_sol: bool, saute: bool, dt: float) -> bool:
	if au_sol: _sol = h.position.y
	_attente = maxf(0.,_attente-dt)
	var appuie := d.length_squared()>.22
	if not appuie or not h.is_on_wall():
		_pression = 0.
		if not appuie: _relache = false
	else:
		_pression += dt
	var tombe := not au_sol and h.velocity.y<-.4 and h.velocity.y>-5.1 and h.position.y>=_sol-1.05
	if not saute and (_relache or _attente>0 or not appuie or (_pression<.18 and not tombe)):
		return false
	if not au_sol and not tombe and (h.velocity.y<=0 or h.position.y>_sol+.87):
		return false
	_attente = .16
	if not is_finite(_sol) or h.etat!=Heros.Etat.A_PIED or h.monture or h.passage.actif:
		return false
	if h.corps is CorpsAnime and h.corps.pose!=&"debout":
		return false
	if h.salle and h.salle.temps!=PriereFoule.Temps.RIEN and h.position.distance_squared_to(h.salle.salle)<625:
		return false
	var face := -h.global_basis.z
	var direction := d.normalized() if appuie else face
	if direction.dot(face)<.66 or h.secours.foule(h.position): return false
	var base := h.position
	if au_sol: base.y = _sol
	var droite := direction.cross(HAUT)
	for i in 10:
		var q: Vector3 = base+droite*SONDES[i%5]+HAUT*(.38 if i<5 else 1.14)
		if not _touche(q,direction*(.85 if saute else .72)): continue
		var normale := _rayon.get_collision_normal()
		if absf(normale.y)>.12 or -direction.dot(normale)<.735: continue
		var axe := -normale.slide(HAUT).normalized()
		var appui := _rayon.get_collision_point()
		# La face doit aussi exister au milieu de la prise, sans vide dessous.
		if _dessus(h,appui,axe,tombe):
			origine = h.position
			avant = axe
			_face = h.rotation.y
			hauteur = bord.y-origine.y
			duree = lerpf(.70,1.43,smoothstep(.52,2.2,hauteur))
			phase = 0.
			actif = true
			_relache = true
			h._saut_demande = 1.
			h._en_l_air = Heros.INDULGENCE
			h._rebord = false
			h.velocity = Vector3.ZERO
			if _pose:
				_pose.influence = 0.
				_pose.active = true
				_pose.ourlet.active = true
			return true
	return false

func _dessus(h: Heros, mur: Vector3, axe: Vector3, tombe: bool) -> bool:
	var cote := axe.cross(HAUT)
	var p := h.position
	var plafond := minf(_sol+MAXI,p.y+(1.95 if tombe else MAXI))
	var sonde := mur+axe*.07
	sonde.y = plafond+.03
	if not _touche(sonde,Vector3.DOWN*(sonde.y-p.y-MINI+.04)): return false
	var y := _rayon.get_collision_point().y
	if _rayon.get_collision_normal().y<.88 or y>plafond or y-p.y<MINI: return false
	if y-_sol<MINI and not tombe: return false
	var v := HAUT*(y+.038-p.y)
	# Éprouver le dégagement de la vraie capsule, plafond compris.
	if h.test_move(h.global_transform,v,_choc) and _choc.get_normal().y<-.15: return false
	var haut := h.global_transform.translated(v)
	if not h.secours.libre(haut.origin,h.collision_mask): return false
	mur.y = y
	for x: float in CENTRES:
		var centre := mur+cote*x
		if absf((centre-p).dot(cote))>.565: continue
		if not _prise(centre+cote*.17,axe) or not _prise(centre-cote*.17,axe): continue
		# Une couvertine étroite peut recevoir les deux pieds de biais.
		var fin := centre+axe*.34
		if absf(h.secours.sol(fin,.11,.15)-y)>.045:
			fin = centre+axe*.129
			if absf(h.secours.sol(fin,.11,.15)-y)>.045: continue
		var avance := (fin-haut.origin).slide(HAUT)
		if h.test_move(haut,avance) or not h.secours.libre(fin,h.collision_mask): continue
		bord = centre
		arrivee = fin+HAUT*.006
		return true
	return false

func _prise(p: Vector3, axe: Vector3) -> bool:
	var q := p+axe*.067
	if not _touche(q+HAUT*.105,-HAUT*.16): return false
	if absf(_rayon.get_collision_point().y-p.y)>.035 or _rayon.get_collision_normal().y<.85: return false
	return _touche(p-axe*.085-HAUT*.08,axe*.16) and _rayon.get_collision_normal().dot(axe)<-.82

func avancer(h: Heros, dt: float) -> void:
	phase = minf(1.,phase+dt/duree)
	var t := phase
	var lever := .31*smoothstep(.065,.31,t)+.69*smoothstep(.24,.665,t)
	var traverse := smoothstep(.665,.965,t)
	var p := origine.lerp(arrivee,traverse)
	p.y = origine.y+(hauteur+.038)*lever-.032*smoothstep(.96,1.,t)
	if t>.66 and h.test_move(h.global_transform,p-h.position,_choc) and _choc.get_normal().y<.5:
		effacer()
		return
	h.position = p
	h.rotation.y = lerp_angle(_face,atan2(-avant.x,-avant.z),smoothstep(0,.19,t))
	h.corps.position.y = move_toward(h.corps.position.y,0.,dt*1.6)
	if _pose: _pose.influence = smoothstep(0,.11,t)*(1.-smoothstep(.85,1.,t))
	if t>=1.:
		actif = false
		if _pose:
			_pose.active = false
			_pose.ourlet.active = false
		h.velocity = Vector3.DOWN*.3
		h.move_and_slide()
		h._poussee = 0.
		h._en_l_air = 0.
		_attente = .32
		_pression = 0.
		_sol = h.position.y
