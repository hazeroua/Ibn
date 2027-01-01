extends RefCounted
## Un seul trajet, parcouru dans les deux sens. Les points sont relatifs à Barq.
## La capsule du cheval garde la place pendant le transfert.
const FLANC := Vector3(-0.57,0,0.12)
const SORTIE := Vector3(-1.15,0,0.12)
var actif := false
var monte := false
var phase := 0.0
var cote := -1.0
var _chemin := PackedVector3Array()
var _longueur := 0.0
var _temps := 0.0
var _approche := 0.0
var _geste := 0.0
var _vite := false
var _cap := 0.0
var _appui := false
var _cap_prec := 0.0
var _b: Barq

func commencer(h: Heros, b: Barq, monter: bool) -> bool:
	if actif or not b.is_on_floor() or b._saut >= 0.0 or (monter and not h.is_on_floor()):
		return false
	_b = b
	monte = monter
	var debut := b.to_local(h.global_position) if monte else SORTIE
	# Essayer l'autre côté si un mur ferme le flanc gauche.
	cote = -1.0
	if not _tracer(h,debut,1.0) and not _tracer(h,debut,-1.0):
		cote = 1.0
		if not monte:
			debut.x = -debut.x
		if not _tracer(h,debut,1.0) and not _tracer(h,debut,-1.0):
			return false
	_cap = h.rotation.y if monte else b.rotation.y
	_cap_prec = _cap if monte else _cap+cote*1.14
	_approche = clampf(_longueur/4.15,0.36,1.16)
	_geste = minf(1.76,2.48-_approche)
	_temps = 0.0
	_vite = false
	_appui = false
	phase = 0.0 if monte else 1.0
	actif = true
	h.monture = b
	if monte:
		b.recevoir(h)
		h.forme.set_deferred(&"disabled",true)
	b.conduire(Vector3.ZERO,false,false)
	return true

func _tracer(h: Heros, debut: Vector3, sens: float) -> bool:
	_chemin.clear()
	_chemin.append(debut)
	var fin := Vector3(-cote*FLANC.x,0,FLANC.z)
	# Contourner les épaules ou la croupe sans traverser le tronc.
	if debut.x*cote < 0.55:
		var z := 1.59 if (debut.z>=0)==(sens>0) else -1.79
		if debut.x*cote<0 and (absf(debut.z)<1.44 or debut.z*z<0):
			if debut.z*z<0 and absf(debut.z)>1.0:
				_chemin.append(Vector3(-cote*.82,0,debut.z))
			_chemin.append(Vector3(-cote*.84,0,z*.80))
		_chemin.append(Vector3(0,0,z))
		_chemin.append(Vector3(cote*.80,0,z*.78))
	_chemin.append(fin)
	_longueur = 0.0
	var a := _b.to_global(debut)
	if not monte:
		a.y = Monde.sol_sous(a,.7)+.003
		_chemin[0] = _b.to_local(a)
		if not h._libre(a):
			return false
	for i in range(1,_chemin.size()):
		var p := _b.to_global(_chemin[i])
		p.y = Monde.sol_sous(p,.7)+.003
		if absf(p.y-_b.global_position.y)>.39 or not h._voie_libre(a,p) or not h._libre(p):
			return false
		_chemin[i] = _b.to_local(p)
		_longueur += a.distance_to(p)
		a = p
	return _longueur<5.9 and h._voie_libre(a,_b.global_position)

func _point(d: float) -> Vector3:
	for i in range(1,_chemin.size()):
		var a := _chemin[i-1]
		var v := _chemin[i]-a
		var l := v.length()
		if d<=l:
			return a+v*(d/maxf(.001,l))
		d -= l
	return _chemin[-1]

func avancer(h: Heros, dt: float) -> void:
	if not is_instance_valid(_b) or _b.cavalier!=h:
		actif = false
		h.monture = null
		h._changer(Heros.Etat.A_PIED)
		return
	if Input.is_action_just_pressed(&"monter"):
		_vite = true
	_temps += dt*(3.25 if _vite else 1.0)
	var t := _temps if monte else _approche+_geste-_temps
	var u := clampf(t/_approche,0,1)
	phase = clampf((t-_approche)/_geste,0,1)
	var leve := smoothstep(.33,.61,phase)
	var traverse := smoothstep(.43,.78,phase)
	var anime := h.corps as CorpsAnime
	h.corps.position.y = move_toward(h.corps.position.y,0,1.42*dt)
	var avant := h.global_position
	var distance := _longueur*lerpf(u,smoothstep(0,1,u),.37)
	# Arrondir les angles de la trajectoire, sans déplacer ses extrémités.
	var rayon := minf(.25,minf(distance,_longueur-distance))
	var sol := .5*_point(distance)+.25*(_point(distance-rayon)+_point(distance+rayon))
	var p := _b.to_global(sol)
	var azimut := _b.rotation.y+cote*1.14
	var cap := azimut
	if u<1.0:
		var axe := _point(minf(_longueur,distance+.37))-_point(maxf(0,distance-.28))
		var sens := _b.rotation.y+atan2(-axe.x,-axe.z)
		if not monte:
			sens = _cap
		_cap_prec = rotate_toward(_cap_prec,sens,(26.0 if _vite else 9.0)*dt)
		cap = lerp_angle(_cap_prec,azimut,smoothstep(.68,1.0,u)) if monte else lerp_angle(_cap,azimut,smoothstep(0,1,u))
	else:
		var cible := _b.selle.global_position
		p = p.lerp(cible,.44*leve+.56*traverse)
		p.y = lerpf(_b.to_global(sol).y,cible.y,leve)
		cap = lerp_angle(azimut,_b.rotation.y,smoothstep(.35,.76,phase))
	var base := Basis(Vector3.UP,cap).slerp(_b.selle.global_basis.orthonormalized(),traverse)
	h.global_transform = Transform3D(base,p)
	h.velocity = (p-avant)/dt if u<1 else Vector3.ZERO
	h.camera.en_selle = leve>.45
	if not _appui and ((monte and phase>.335) or (not monte and phase<.61)):
		_b._appui(cote<0)
		_appui = true
	_b.corps.prise = smoothstep(.79,.98,phase)
	if anime:
		var pose := &"en_selle" if phase>.29 else &"debout"
		if anime.pose!=pose:
			anime.poser(pose)
		_b._geste.transition(phase,cote,_b.to_global(_chemin[-1]))
	if _temps>=_approche+_geste:
		if monte:
			h._changer(Heros.Etat.EN_SELLE)
			Monde.en_selle.emit(_b)
		else:
			_b.liberer(cote<0)
			h.monture = null
			h._changer(Heros.Etat.A_PIED)
			Monde.a_pied.emit()
		actif = false

func annuler(h: Heros) -> void:
	if not actif:
		return
	actif = false
	if is_instance_valid(_b) and _b.cavalier==h:
		_b.liberer()
	h.monture = null
	h._changer(Heros.Etat.A_PIED)
