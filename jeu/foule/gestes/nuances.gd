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
var pincee: MeshInstance3D
var _transfert := false
var _plein := true
var _corps: CorpsAnime
var _p: PassantFoule
var _poids := 0.0
var _torse: int
var _tete: int
var _oeil_g: int
var _oeil_d: int
var _veille := false
var _ecoule := 0.0
var _deux := false
var _accessoire := false
var _trajet := Vector3.ZERO
var _accent := 0.0
var _inclinaison := 0.0
var _charge := &""
var _outil := &""
var _repos := 0.0
var _sens := 1.0
var _balayage := 0.0
var _flechi := 0.0
var _canne := Vector3.INF
var _leve := 0.0
var _ombre := false
# Les modificateurs sont retirés aussitôt la peau envoyée au rendu.
# Conserver la prise résolue pour les gros plans qui la demandent.
var suivre_prise := false
var prise_vue := Vector3.INF
const DEUX := [&"panier",&"enfant",&"plier",&"pain",&"balai"]
const IMMOBILES := [&"marteler",&"petrir",&"balayer"]


func installer(p: PassantFoule) -> void:
	_p = p
	_corps = p.corps
	_corps._souplesse.passant = _corps
	_corps._souplesse.decalage_sonde = (p.numero%8)/30.0
	var s := _corps.squelette
	_torse = s.find_bone("torse")
	_tete = s.find_bone("tete")
	_oeil_g = s.find_bone("oeilG")
	_oeil_d = s.find_bone("oeilD")
	fixe.reperer(s,1)
	libre.reperer(s,-1)
	style.tirer(p)
	s.add_child(self)
	s.move_child(self, _corps._drape.get_index())
	# Au loin Corps ne passe pas par les modificateurs du squelette.
	_corps.arbre.mixer_applied.connect(_apres_clip)
	Objets.preparer()
	_objet.visible = false
	_objet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	s.add_child(_objet)
	equiper()

## Seulement à la sortie de réserve. Le même outil reste en main entre deux tâches.
func equiper(metier := &"", objet := &"") -> void:
	_outil = preload("res://foule/attention.gd").OUTILS.get(metier,Corps.GESTES.get(metier,&""))
	_charge = _outil if metier != &"" else style.objet
	if _charge == &"petrir":
		_charge = &""
	if objet != &"":
		_charge = &"" if objet==&"libre" else objet
	_transfert = false
	_plein = true
	if _charge==&"peser" and not pincee:
		pincee = MeshInstance3D.new()
		pincee.mesh = Objets.pincee
		pincee.visibility_range_end = 8
		pincee.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		_objet.add_child(pincee)
	if pincee:
		pincee.visible = _charge==&"peser"
	_objet.mesh = Objets.formes.get(objet if objet != &"" else _charge)
	_accessoire = _objet.mesh != null
	_objet.visible = _accessoire
	_sens = 1 if _charge in [&"marteler",&"fagot"] else style.cote
	_canne = Vector3.INF
	_leve = 0
	var s := _corps.squelette
	if fixe.cote != _sens:
		var echange := fixe
		fixe = libre
		libre = echange
	_trajet = Vector3.ZERO
	_deux = _charge in DEUX
	_balayage = 0
	_flechi = 0
	if pincee:
		pincee.position = _plateau()
	fixe.equiper(_charge)
	libre.equiper(_charge if _deux else &"")
	if _objet.visible:
		var centre := fixe.ancre(_charge)
		if _deux:
			centre.x = 0
		_objet.transform = s.get_bone_global_pose(_torse).translated_local(centre)

## Échantillonner le nouvel état avant la première image même si le
## corps sort ensuite de la portée de mise à jour des squelettes.
func amorcer() -> void:
	_corps.arbre.advance(0)
	_corps.arbre.advance(.29)
	_corps.arbre.advance(_corps.phase)
	if _objet.visible and _corps._niveau==0:
		_animer(false,.3)

func _plateau() -> Vector3:
	return Vector3(-_sens*.18,-.226,0)

func effacer() -> void:
	if nom==&"peser" and pincee:
		if _transfert:
			_plein = not _plein
		pincee.position = _plateau()
		pincee.visible = _plein
		_transfert = false
	_corps.exprimer()
	nom = &""
	importance = 0
	_poids = 0

func _occupe(action: StringName, seconde: float) -> bool:
	var f := _p.get_parent() as Foule
	if f:
		# Réserver au départ, en comptant aussi le rapprochement des marcheurs.
		for g in f.gens:
			if g != _p and g.visible and (g.geste.nom == action or (action in IMMOBILES and g.corps._etat==action)):
				var marge := 4.65
				if not _p.place or not g.place:
					marge += 4.4*minf(seconde,maxf(0,g.geste.duree-g.geste.temps))
				if g.global_position.distance_squared_to(_p.global_position) < marge*marge:
					return true
	return false

func jouer(geste: StringName, secondes: float, priorite: int, cible := Vector3.INF, delai := 0.0) -> bool:
	var programme := priorite==3 and _p.lien.tache!=null
	if _p.protege() or geste == &"" or (geste == dernier and not programme):
		return false
	if importance >= priorite or (_repos > 0 and priorite < 4 and not programme):
		return false
	var longueur := maxf(1.05,secondes * (style.lenteur if priorite == 2 else 1.0))
	if geste in [&"offre",&"montre",&"refuse",&"compte",&"coeur",&"bonjour",&"appel",&"proteste",&"vendre"]:
		longueur = clampf(longueur+.26,1.52,2.44)
	elif geste==&"oui":
		longueur = .71
	elif geste==&"peser":
		longueur = maxf(longueur,1.62)
	var attente := delai + .108 + .068*style.ampleur
	if _occupe(geste,longueur+attente):
		return false
	if nom==&"peser":
		effacer()
	nom = geste
	dernier = geste
	but = cible
	if cible.is_finite():
		_p.voir(cible,attente+longueur*.71)
	duree = longueur
	temps = -attente
	importance = priorite
	serie += 1
	return true

func avancer(delta: float) -> void:
	_repos -= delta
	if importance==0 and active and not _accessoire and not libre._suivi and _accent==0 and _inclinaison==0:
		return
	if _p.protege():
		if active:
			effacer()
			active = false
		return
	if not active:
		active = true
	_ecoule = minf(.2,_ecoule+delta)
	if importance == 0:
		return
	var debut := temps <= 0.0
	temps += delta
	if debut and temps > 0:
		match nom:
			&"rire", &"bonjour", &"sourire", &"coeur", &"caresse":
				_corps.exprimer(&"sourire", .95 if nom == &"rire" else .64)
			&"proteste", &"appel", &"refuse", &"compte", &"offre", &"montre", &"vendre":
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

func _apres_clip() -> void:
	if _corps._niveau==0 and _corps._visage:
		_veille = active and _corps._regard==0 and not _corps._vise and _corps._intention==Vector3.ZERO and not _p.protege()
		if _corps._tete.active==_veille:
			_corps._tete.active = not _veille
			_corps._yeux[0].active = not _veille
			_corps._yeux[1].active = not _veille
	if _corps._niveau>0 and active and _p.visible and not _corps._hors_champ:
		_animer(false,_ecoule)
		if suivre_prise:
			prise_vue = _corps.squelette.to_global(fixe.attache().origin)

# Sans cible, les deux yeux suivent la même fixation lointaine. Garder les
# trois visées indépendantes pour un interlocuteur et les retours du regard.
func _regard_libre() -> void:
	var s := _corps.squelette
	var tete := s.get_bone_global_pose(_tete)
	var axe := tete.basis.transposed()*(_corps._oeil.position/_corps.echelle-tete.origin)
	var h := atan2(-axe.x,-axe.z)
	var v := atan2(axe.y,sqrt(axe.x*axe.x+axe.z*axe.z))
	var part := _corps._tete.influence
	if part>0:
		var q := Quaternion.from_euler(Vector3(v*part,h*part,0))
		s.set_bone_pose_rotation(_tete,s.get_bone_pose_rotation(_tete)*q)
	var yeux := Quaternion.from_euler(Vector3(clampf(v*(1-part),-.157,.157),clampf(h*(1-part),-.262,.262),0))
	s.set_bone_pose_rotation(_oeil_g,yeux)
	s.set_bone_pose_rotation(_oeil_d,yeux)

func _process_modification_with_delta(delta: float) -> void:
	if _veille and _corps._visage:
		_regard_libre()
	_animer(true,delta)
	if suivre_prise:
		prise_vue = _corps.squelette.to_global(fixe.attache().origin)

func _animer(pres: bool, delta: float) -> void:
	# Les demi-rotations sont déjà dans le clip hors superposition.
	var manuel := _corps._etat in IMMOBILES
	if not manuel and not importance and not _accessoire and not libre._suivi and _accent==0 and _inclinaison==0 and _corps.equilibre.torsion==0 and _corps.equilibre.choc==0:
		if pres:
			_corps._drape.bras = false
		return
	if _p.protege() or _corps._hors_champ:
		return
	var dt := maxf(.001,maxf(delta,_ecoule))
	_ecoule = 0
	applique = serie
	var s := _corps.squelette
	var loin := _corps.distance>20
	var doigts := pres and _corps.distance<6
	var t := clampf(temps/duree,0,1) if importance and not loin else 0.0
	_poids = smoothstep(0,.25,t)*(1-smoothstep(.58,1,t))
	var effort := sin(PI*t)*_poids
	var choc := _corps.equilibre.choc
	var retrait := _corps.equilibre._epaule
	var porte := _objet.visible
	if _ombre != (_corps.distance < (8.5 if _ombre else 7.5) and porte and Reglages.qualite>=1 and not _corps._hors_champ):
		_ombre = not _ombre
		_objet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if _ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if pincee:
			pincee.cast_shadow = _objet.cast_shadow
	# La tête accompagne aussi les réponses sans mouvement des mains.
	var reponse := nom==&"oui" or nom==&"rire" or nom==&"ecoute" or nom==&"sourire"
	var signe := -.16 if nom==&"oui" or nom==&"coeur" else (.087 if reponse or nom==&"surpris" else -.064)
	_accent = move_toward(_accent,signe*effort,dt*1.6)
	if nom==&"oui":
		_accent = -.18*smoothstep(.07,.38,t)*(1-smoothstep(.38,.93,t))
	var penche := 0.0
	if nom==&"puiser":
		penche = -.60*effort
	elif nom==&"poser" or nom==&"ranger" or nom==&"nettoyer":
		penche = -.26*effort
	elif nom==&"examiner" or nom==&"souffler":
		penche = -.125*effort
	_flechi = move_toward(_flechi,penche,dt*1.04)
	var charge := .052 if _deux else (.024 if porte else 0.0)
	var roulis := -_sens*charge*.39
	if _charge==&"seau":
		roulis = _sens*.094
	elif _charge==&"fagot" or _charge==&"sac":
		charge = -.107
	elif _charge==&"jarre":
		roulis = _sens*.053
	_inclinaison = move_toward(_inclinaison,charge-.073*style.ampleur*_poids+_flechi,dt*.81)
	if _inclinaison!=0 or _accent!=0:
		var tourne := _sens*.072*style.ampleur*_poids
		s.set_bone_pose_rotation(_torse,Quaternion.from_euler(Vector3(_inclinaison,-tourne,roulis))*s.get_bone_pose_rotation(_torse))
		s.set_bone_pose_rotation(_tete,Quaternion(Vector3.RIGHT,_accent)*s.get_bone_pose_rotation(_tete))
	if porte and _charge==&"baton":
		_appui(s,dt)
		return
	if _charge==&"balai" and porte:
		_balayer(s,dt,manuel)
		return
	if manuel:
		# L'interpolation du changement d'outil peut dépasser le bras tendu.
		# Rester du bon côté de la charnière, même entre deux clés valides.
		for i in 2:
			var os := libre.avant if i==0 else fixe.avant
			var q := s.get_bone_pose_rotation(os)
			if q.x*q.w<0:
				s.set_bone_pose_rotation(os,Quaternion.IDENTITY)
		return
	if porte:
		var deplacement := Vector3.ZERO
		match _charge:
			&"panier",&"pain",&"paquet":
				var haut := .117
				if nom==&"poser" or nom==&"ranger":
					haut = -.184
				deplacement = Vector3(0,haut*effort,.018*clampf(-_corps._elan,0,1))
				if nom==&"nettoyer":
					deplacement.x = .024*sin(t*TAU*3)*effort
			&"seau":
				if nom==&"puiser":
					deplacement = Vector3(-_sens*.166,-.09,-.21)*effort
				elif nom==&"charger":
					deplacement = Vector3(-_sens*.034,.203,-.126)*effort
			&"gobelet":
				if nom==&"boire":
					var bouche := s.get_bone_global_pose(_tete)*Vector3(0,.025,-.161)
					var cible := s.get_bone_global_pose(_torse).affine_inverse()*bouche
					deplacement = (cible-fixe.ancre(_charge))*_poids
			&"legume":
				deplacement = Vector3(-_sens*.16,.131,-.162)
				if nom==&"nettoyer":
					deplacement.y += .029*sin(t*TAU*3)
				elif nom==&"ranger":
					deplacement += Vector3(0,-.17,-.082)*effort
			&"livre":
				deplacement = Vector3(-_sens*.087,.129,-.013)*effort
			&"sacoche":
				if nom==&"payer" or nom==&"charger":
					deplacement = Vector3(-_sens*.116,.11,-.158)*effort
			&"peser":
				if nom==&"peser" or nom==&"ranger":
					deplacement = Vector3(-_sens*.076,.112,.053)*effort
			&"plier":
				if nom==&"plier" or nom==&"ranger":
					deplacement = Vector3(-_sens*.064*effort,.076*effort,0)
			&"tisser":
				if nom==&"tisser":
					deplacement.x = _sens*.121*style.ampleur*sin(TAU*t)*_poids
		_trajet = _trajet.move_toward(deplacement,.81*dt)
		fixe.porter(_charge,_trajet)
		var objet := fixe.attache()
		if _charge in [&"jarre",&"fagot",&"ballot",&"sac",&"tapis"]:
			objet = _caler(s)
		elif _charge in [&"seau",&"cabas",&"outre"]:
			# Le poids de la charge garde le récipient vertical.
			objet.basis = Basis(Vector3.RIGHT,.095*sin(_corps._temps*5+_corps.phase)*minf(_p.velocity.length(),1.0))
		if _charge==&"gobelet" and nom==&"boire":
			objet.basis *= Basis(Vector3.RIGHT,.87*effort)
		if _charge==&"legume" and nom==&"nettoyer":
			_objet.transform = objet
			var contre := fixe.ancre(_charge)+_trajet+Vector3(-_sens*.04,.043+.041*sin(t*TAU*3),0)
			libre.saisir(Vector3(-_sens*.203,-.14,-.27).lerp(contre,_poids))
			return
		if _charge==&"panier" and nom in [&"nettoyer",&"payer",&"compte",&"montre",&"refuse"] and t>0:
			objet.origin -= objet.basis.x*_sens*.17
			_objet.transform = objet
			if nom==&"nettoyer":
				var centre := fixe.ancre(_charge)+_trajet+Vector3(-_sens*.17,-.095,0)
				libre.saisir(centre+Vector3(-_sens*.17,.095,0)*(1-_poids)+Vector3(.034*sin(t*TAU*3),0,0)*effort)
			else:
				var transfert := Vector3(_sens*.075,.13,-.077) if nom==&"payer" else Vector3(_sens*.08,.23,-.032)
				libre.saisir(libre.ancre(_charge)+_trajet+transfert*effort)
			return
		if _deux:
			libre.porter(_charge,_trajet)
			objet.origin = objet.origin.lerp(libre.attache().origin,.5)
		_objet.transform = objet
		if _deux:
			return
	var ponctuation := t>0 and not reponse and nom!=&"charger" and nom!=&"marteler" and nom!=&"petrir"
	if nom==&"peser" and _charge==&"peser" and t>0:
		libre.doser(fixe.ancre(_charge)+_trajet+_plateau(),t,dt,doigts)
		if t>=.5:
			_transfert = true
		var en_main := _plein==_transfert
		pincee.visible = not en_main or (t>.14 and t<.86)
		if en_main:
			pincee.global_position = s.to_global(libre.attache().origin)
		else:
			pincee.position = _plateau()
	elif ponctuation:
		var vers := Vector3.INF
		if but.is_finite() and (nom==&"montre" or nom==&"caresse" or nom==&"aider"):
			vers = s.get_bone_global_pose(_torse).affine_inverse()*s.to_local(but)
		libre.ponctuer(&"offre" if nom==&"payer" else nom,vers,t,style.ampleur,dt,duree,doigts)
	else:
		libre.retour(dt)
	if choc>0 or retrait!=0:
		if not porte:
			_proteger(fixe,choc,absf(retrait))
		if nom!=&"aider":
			_proteger(libre,choc,absf(retrait))

func _proteger(a: Bras, choc: float, retrait: float) -> void:
	var s := _corps.squelette
	var poids := maxf(choc,retrait)
	var q := Quaternion.from_euler(Vector3(.22*choc,0,a.cote*(.31*choc-.053*retrait)))
	s.set_bone_pose_rotation(a.bras,q*s.get_bone_pose_rotation(a.bras))
	s.set_bone_pose_rotation(a.avant,Quaternion(Vector3.RIGHT,.38*poids)*s.get_bone_pose_rotation(a.avant))

## Le film balayer fournit jambes, dos et cadence. Les deux prises sont sur
## le même manche rigide. L'origine des brins reste au niveau des semelles.
func _balayer(s: Skeleton3D, dt: float, manuel: bool) -> void:
	_balayage = move_toward(_balayage,1.0 if manuel else 0.0,dt*1.65)
	var vague := sin(TAU*(_corps._temps+_corps.phase)/1.9)
	var sol := Vector3(_sens*.34,.015,-.32).lerp(Vector3(.38*vague,.0,-.69),_balayage)
	var axe := sol.direction_to(Vector3(_sens*.22,.997,-.29).lerp(Vector3(.089*vague,1.05,-.397),_balayage))
	var repere := Basis(Quaternion(Vector3.UP,axe))
	_objet.transform = Transform3D(repere,sol)
	var dos := s.get_bone_global_pose(_torse).affine_inverse()
	fixe.saisir(dos*(sol+axe*1.197))
	libre.saisir(dos*(sol+axe*.983))

# Les ancrages porteurs sont pris sur le squelette animé. La main va
# jusqu'au lien ou à l'anse, sans entraîner le chargement à chaque pas.
func _caler(s: Skeleton3D) -> Transform3D:
	var dos := s.get_bone_global_pose(_torse)
	var epaule := s.get_bone_global_pose(fixe.bras).origin
	var t := Transform3D.IDENTITY
	var poignee := Vector3.ZERO
	match _charge:
		&"jarre":
			t.origin = epaule+Vector3(_sens*.075,.351,-.025)
			poignee = Vector3(_sens*.167,-.047,0)
		&"ballot":
			t.origin = s.get_bone_global_pose(_tete).origin+Vector3.UP*.302
			poignee = Vector3(_sens*.224,-.025,-.025)
		&"fagot":
			t = dos.translated_local(Vector3(0,0,.29))
			t.basis *= Basis(Vector3.BACK,-.14)
			poignee = Vector3(.19,.035,-.463)
		&"sac":
			t.origin = epaule+Vector3(.073*_sens,.038,-.18)
			t.basis = Basis(Vector3.RIGHT,-1.23)
			poignee = Vector3(0,-.013,0)
		&"tapis":
			t.origin = epaule+Vector3(.101*_sens,-.346,-.22)
			t.basis = Basis(Vector3.RIGHT,.177)
			poignee = Vector3(.035*_sens,-.076,0)
	fixe.saisir(dos.affine_inverse()*(t*poignee))
	return t

# Le pied du bâton reste dans le monde pendant l'appui. Reprise en arc
# vers l'avant à la fin du pas. Le poignet suit le manche.
func _appui(s: Skeleton3D,dt: float) -> void:
	var prochain := Vector3(_sens*.37,0,-.375)
	if not _canne.is_finite() or _canne.distance_squared_to(_p.position)>2.25:
		_canne = s.to_global(prochain)
	var sol := s.to_local(_canne)
	if _leve>0 or sol.z>.089 or absf(sol.x-prochain.x)>.17:
		_leve = minf(1,_leve+dt*4.8)
		sol = sol.lerp(prochain,smoothstep(0,1,_leve))
		sol.y = .076*sin(PI*_leve)
		if _leve>=1:
			_canne = s.to_global(prochain)
			_leve = 0
	else:
		sol.y = 0
	var dos := s.get_bone_global_pose(_torse)
	var axe := sol.direction_to(Vector3(_sens*.358,.88,-.25))
	var main := sol+axe*.88
	fixe.saisir(dos.affine_inverse()*main)
	_objet.transform = Transform3D(Basis(Quaternion(Vector3.UP,axe)),main)
