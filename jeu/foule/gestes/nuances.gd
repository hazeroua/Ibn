extends SkeletonModifier3D
## Une main d'appui, une main libre. Les jambes, le poids, les yeux et les
## expressions restent animés par Corps. Jamais de correction dans le rang.
const Objets := preload("res://foule/gestes/objets.gd")
const Style := preload("res://foule/gestes/maintien.gd")
const Bras := preload("res://foule/gestes/bras.gd")
var style := Style.new()
var fixe := Bras.new()
var libre := Bras.new()
var nom := &""
var dernier := &""
var importance := 0
var duree := 0.0
var temps := 0.0
var but := Vector3.INF
var serie := 0
var applique := 0
var _objet := MeshInstance3D.new()
var _corps: CorpsAnime
var _p: PassantFoule
var _poids := 0.0
var _torse: int
var _tete: int
var _pas: int
var _charge := &""
var _outil := &""
var _repos := 0.0
var _sens := 1.0

func installer(p: PassantFoule) -> void:
	_p = p
	_corps = p.corps
	var s := _corps.squelette
	_torse = s.find_bone("torse")
	_tete = s.find_bone("tete")
	style.tirer(p)
	fixe.reperer(s,1)
	libre.reperer(s,-1)
	_pas = s.find_bone("piedD" if style.cote > 0 else "piedG")
	s.add_child(self)
	s.move_child(self, _corps._drape.get_index())
	# Au loin Corps ne passe pas par les modificateurs du squelette.
	_corps.arbre.mixer_applied.connect(_loin)
	Objets.preparer()
	_objet.visible = false
	_objet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	s.add_child(_objet)
	equiper()

## Seulement à la sortie de réserve. Le même outil reste en main entre deux tâches.
func equiper(metier := &"") -> void:
	_outil = preload("res://foule/attention.gd").OUTILS.get(metier,Corps.GESTES.get(metier,&""))
	_charge = _outil if metier != &"" else style.objet
	if _charge == &"petrir":
		_charge = &""
	_objet.mesh = Objets.formes.get(_charge)
	_objet.visible = _objet.mesh != null
	_sens = 1 if _charge == &"marteler" else style.cote
	var s := _corps.squelette
	if fixe.cote != _sens:
		var echange := fixe
		fixe = libre
		libre = echange
	fixe.preparer(style,style.fixe,_charge)
	libre.preparer(style,style.libre,&"")
	if _objet.visible:
		_placer(s.get_bone_global_pose(_torse) * Transform3D(Basis(fixe.paume),fixe.repos))

func effacer() -> void:
	_corps.exprimer()
	nom = &""
	importance = 0
	_poids = 0

func _occupe(action: StringName, seconde: float) -> bool:
	var f := _p.get_parent() as Foule
	if f:
		# Réserver au départ, en comptant aussi le rapprochement des marcheurs.
		for g in f.gens:
			if g != _p and g.visible and g.geste.nom == action:
				var marge := 10.0 + 7.0*minf(seconde,g.geste.duree-g.geste.temps)
				if g.global_position.distance_squared_to(_p.global_position) < marge*marge:
					return true
	return false

func jouer(geste: StringName, secondes: float, priorite: int, cible := Vector3.INF, delai := 0.0) -> bool:
	if _p.protege() or geste == &"" or geste == dernier:
		return false
	if importance >= priorite or (_repos > 0 and priorite < 4):
		return false
	var longueur := secondes * (style.lenteur if priorite == 2 else 1.0)
	var attente := delai + .109*style.ampleur
	if _occupe(geste,longueur+attente):
		return false
	nom = geste
	dernier = geste
	but = cible
	duree = longueur
	temps = -attente
	importance = priorite
	serie += 1
	return true

func avancer(delta: float) -> void:
	if _p.protege():
		if active:
			effacer()
			active = false
		return
	if not active:
		active = true
	_repos -= delta
	if importance == 0:
		return
	var debut := temps <= 0.0
	temps += delta
	if debut and temps > 0:
		match nom:
			&"rire", &"bonjour", &"sourire", &"coeur", &"caresse":
				_corps.exprimer(&"sourire", .95 if nom == &"rire" else .64)
			&"proteste", &"appel", &"refuse", &"compte":
				_corps.exprimer(&"parole")
			&"surpris", &"ecoute":
				_corps.exprimer(&"surprise", .89 if nom == &"surpris" else .41)
			&"charger", &"aider", &"soleil", &"front", &"puiser":
				_corps.exprimer(&"effort", .62)
			_:
				_corps.exprimer()
	if temps >= duree:
		_repos = 2.8 * (1.0 - style.frequence)
		effacer()

func _loin() -> void:
	if _corps._niveau == 0 or not active or not _p.visible:
		return
	if importance == 0 and _corps._marche == 0 and not fixe.mobile and not libre.mobile and not _objet.visible and _corps.pose != &"priere" and _p.etat != PassantFoule.Etat.RANG:
		fixe.poser()
		libre.poser()
	else:
		_animer(false)

func _process_modification_with_delta(_delta: float) -> void:
	_animer(true)

func _animer(pres: bool) -> void:
	if _p.protege():
		return
	applique = serie
	var s := _corps.squelette
	var t := clampf(temps/duree,0,1) if importance else 0.0
	_poids = smoothstep(0,.32,t) * (1.0-smoothstep(.57,1,t))
	var thorax := s.get_bone_global_pose(_torse)
	if _charge==&"panier":
		var centre := Vector3(0,-0.132+0.124*sin(PI*t)*_poids,-0.34+0.02*clampf(-_corps._elan/0.75,0,1))
		_objet.transform = thorax.translated_local(centre)
		fixe.saisir(centre,pres)
		libre.saisir(centre,pres)
		return
	var sens := -_sens
	var action := Vector3.ZERO
	var doigts := Vector3(0,0,-1)
	var tour := 0.0
	var ouverts := -1
	var poids := _poids
	var effort := sin(t*PI)
	var accent := sin(TAU*t)*style.ampleur
	var tete := 0.0
	var prise := fixe.repos
	var portage := _charge == &"enfant"
	if _poids > 0:
		match nom:
			&"coeur":
				action = Vector3(.068,.063,-.206)
				doigts = Vector3(-.84,.49,0)
				tour = -1.35
				ouverts = 4
				tete = -.13
			&"compte":
				action = Vector3(.191,.035+.046*accent,-.357)
				doigts = Vector3(-.25,.84,-.43)
				tour = 1.12
				ouverts = clampi(int(t*5),1,3)
			&"montre", &"caresse", &"aider":
				action = Vector3(.22,.067,-.47)
				if but.is_finite():
					var vers := thorax.affine_inverse() * s.to_local(but)
					vers.x *= sens
					action = Vector3(clampf(vers.x,-.14,.42),clampf(vers.y,-.17,.29),clampf(vers.z,-.47,-.32))
					doigts = (vers-action).normalized()
					doigts.z = minf(-.42,doigts.z)
				ouverts = 1 if nom == &"montre" else 4
			&"offre", &"vendre", &"bonjour":
				action = Vector3(.207,-.065+.06*accent,-.294-.119*style.ampleur)
				tour = 1.36
				ouverts = 4
				if nom == &"bonjour":
					action.y = .142
					doigts = Vector3(.1,.94,-.4)
					tour = -1.41
			&"refuse", &"proteste", &"surpris", &"appel":
				action = Vector3(.253+.086*accent,.043,-.27)
				doigts = Vector3(.05,.97,-.38)
				tour = -1.48
				ouverts = 4
				tete = .084 if nom == &"surpris" else -.065
			&"front", &"soleil":
				action = Vector3(.12,.32,-.232)
				doigts = Vector3(-1,.03,.15)
				ouverts = 4
			&"fraicheur", &"puiser":
				action = Vector3(.14,-.207+.39*effort,-.32)
				tour = .94
			&"peser":
				prise.y += .167*effort
				prise.z -= .047*effort
				action = Vector3(.197,-.168+.041*accent,-.327)
				tour = 1.24
			&"tisser":
				prise.x += _sens*.112*accent
				action = Vector3(.101,-.053,-.366)
				tour = -.79
			&"plier":
				prise.x -= _sens*.096*effort
				prise.y += .058*accent
				action = Vector3(.125,-.09,-.383)
			&"charger":
				prise.y += .124*effort
				tete = -.14
			&"oui", &"rire", &"ecoute", &"sourire":
				tete = -.19 if nom == &"oui" else .091
	if tete and pres:
		s.set_bone_pose_rotation(_tete,Quaternion(Vector3.RIGHT,tete*effort)*s.get_bone_pose_rotation(_tete))
	var marche := _corps._marche
	var pas := clampf(s.get_bone_global_pose(_pas).origin.z-thorax.origin.z,-.39,.39)*marche*style.ampleur if marche > 0 else 0.0
	if _charge == &"marteler" and _corps._etat == &"marteler" and nom == &"marteler":
		return
	if _corps._etat == &"petrir" and nom == &"petrir":
		# La transition du film passe par le ventre. Garder la poussée sur le plan de travail.
		var presse := clampf((thorax.affine_inverse() * s.get_bone_global_pose(fixe.main).origin).z,-.427,-.298)
		prise = Vector3(_sens*.129,-.183,presse)
		action = Vector3(.131,-.189,presse)
		doigts = Vector3(0,-.86,-.45)
		poids = 1.0
	var choc := _corps.equilibre.choc
	if choc>0 and _charge==&"":
		prise = prise.lerp(Vector3(_sens*0.38,-0.10,-0.22),minf(choc,1))
	fixe.appliquer(prise,fixe.paume,1.0 if prise != fixe.repos else 0.0,-pas*.26 if style.fixe <= Style.SOUPLE and _charge == &"" else 0.0,pres,-1)
	if portage:
		action = Vector3(.137,-.094,-.328)
		doigts = Vector3(-1,.21,0)
		tour = .98
		poids = 1
	elif action == Vector3.ZERO:
		poids = 0
	action.x *= sens
	doigts.x *= sens
	var angle := Quaternion(Vector3.DOWN,doigts.normalized())*Quaternion(Vector3.UP,sens*tour) if poids else libre.paume
	var retrait := _corps.equilibre._epaule
	if absf(retrait)>0.01 and not portage and nom!=&"aider":
		var part := absf(retrait)
		action = libre.repos.lerp(action,poids).lerp(Vector3(sens*(0.244+0.125*choc),-0.218+0.18*choc,-0.17-0.09*choc),part)
		angle = libre.paume.slerp(angle,poids).slerp(libre.paume,part)
		poids = 1.0
	libre.appliquer(action,angle,poids,pas*.42 if style.libre <= Style.SOUPLE else pas*.094,pres,ouverts)
	if _objet.visible:
		_placer(s.get_bone_global_pose(fixe.main))

func _placer(main: Transform3D) -> void:
	var centre := main * Vector3(-.031*_sens,-.076,0)
	if _charge == &"enfant":
		centre = centre.lerp(_corps.squelette.get_bone_global_pose(libre.main).origin,.5)
		centre.y += .071
	_objet.transform = Transform3D(Basis.IDENTITY,centre)
