extends SkeletonModifier3D
## Priorités sociales, objets et regard. Les poses viennent de l'arbre.
const Actions := preload("res://corps/naturel/actions.gd")
const Acteur := preload("res://corps/naturel/acteur.gd")
const Relais := preload("res://corps/naturel/relais.gd")
const Objets := preload("res://foule/gestes/objets.gd")
const Style := preload("res://foule/gestes/maintien.gd")
var style := Style.new()
var repos := preload("res://foule/gestes/attitudes.gd").new()
var attitude: int:
	get: return repos.index if repos.force>.15 and not _accessoire and not _p.protege() else -1
var fixe: Actions.Prise
var libre: Actions.Prise
var relais := Relais.new()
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
var _tete: int
var _oeil_g: int
var _oeil_d: int
var _veille := false
var _deux := false
var _accessoire := false
var _charge := &""
var _outil := &""
var _repos := 0.0
var _sens := 1.0
var _ombre := false
const OUTILS_FIXES := [&"legume",&"balai",&"tisser",&"peser",&"plier",&"marteler"]
# Les modificateurs sont retirés aussitôt la peau envoyée au rendu.
# Conserver la prise résolue pour les gros plans qui la demandent.
var suivre_prise := false
var prise_vue := Vector3.INF
const IMMOBILES := [&"marteler",&"petrir",&"balayer"]


func installer(p: PassantFoule) -> void:
	_p = p
	_corps = p.corps
	_corps._souplesse.passant = _corps
	_corps._souplesse.decalage_sonde = (p.numero%8)/30.0
	var s := _corps.squelette
	fixe=Actions.Prise.new(s,1)
	libre=Actions.Prise.new(s,-1)
	_tete = s.find_bone("tete")
	_oeil_g = s.find_bone("oeilG")
	_oeil_d = s.find_bone("oeilD")
	style.tirer(p)
	s.add_child(self)
	s.move_child(self,_corps._drape.get_index())
	relais.installer(_corps)
	_corps.arbre.mixer_applied.connect(_apres_clip)
	Objets.preparer()
	_objet.visible = false
	_objet.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	s.add_child(_objet)
	equiper()

## Seulement à la sortie de réserve. Le même outil reste en main entre deux tâches.
func equiper(metier := &"", objet := &"") -> void:
	repos.annuler(_corps)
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
	if _charge==&"provisions": _charge=&"panier"
	style.choisir(_p,_charge)
	_objet.visible = _accessoire
	_sens = 1 if _charge in [&"marteler",&"fagot"] else style.cote
	if fixe.cote != _sens:
		var echange := fixe
		fixe = libre
		libre = echange
	fixe.ajuster(_charge)
	libre.ajuster(_charge)
	if _corps._marteau: _corps._marteau.visible=_charge==&"marteler"
	_deux=_charge in Actions.DEUX
	if pincee: pincee.position=_plateau()
	if _accessoire: Actions.jouer(_p,true)

## Échantillonner le nouvel état avant la première image même si le
## corps sort ensuite de la portée de mise à jour des squelettes.
func amorcer() -> void:
	repos.annuler(_corps)
	if not _accessoire and not _p.assis and not _p.protege() and _p.etat!=PassantFoule.Etat.MARCHE and not importance:
		repos.changer(_p,repos._choix(_p),true)
	_corps.arbre.advance(0)
	_corps.arbre.advance(.29)
	_corps.arbre.advance(_corps.phase)
	if (_objet.visible or repos.index>=0) and _corps._niveau==0:
		_animer()

# Les ustensiles appartiennent au poste. En particulier, la main qui
# nettoyait l'oignon ne doit pas conserver la prise devant la poitrine.
func partir() -> void:
	repos.annuler(_corps)
	if _p.protege():
		return
	style.choisir(_p,_charge)
	if _charge in OUTILS_FIXES:
		equiper(&"",&"libre")
	if importance>0 and nom!=&"caresse":
		effacer()

func _plateau() -> Vector3:
	return Vector3(-_sens*.18,-.226,0)

func effacer() -> void:
	retrait=0.
	if nom==&"peser" and pincee:
		if _transfert:
			_plein = not _plein
		pincee.position = _plateau()
		pincee.visible = _plein
		_transfert = false
	_corps.exprimer()
	nom = &""
	importance = 0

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

# Même décision à l'entrée d'une pose, au lancement et pendant le geste.
const PAROLES := [&"parler",&"vendre",&"offre",&"montre",&"compte",&"refuse",
	&"coeur",&"bonjour",&"appel",&"proteste",&"rire",&"oui",&"sourire"]
const PRISES := [&"charger",&"ranger",&"examiner",&"poser",&"boire",&"puiser",
	&"plier",&"palper",&"nettoyer",&"peser",&"tisser",&"balayer"]
var retrait := 0.

func present() -> bool:
	var g := _p.lien.partenaire
	if not is_instance_valid(g) or g.lien.partenaire!=_p: return false
	if not _p.is_visible_in_tree() or not g.is_visible_in_tree() or _p.protege() or g.protege(): return false
	# Jamais la caméra ici : on ne cesse pas de se parler parce que le joueur se détourne.
	if _p.s_ecarte() or g.s_ecarte(): return false
	if _corps.equilibre._impact>0 or g.corps.equilibre._impact>0: return false
	var d := g.global_position-_p.global_position
	if d.length_squared()>6.25: return false
	d.y=0.
	d=d.normalized()
	if -_p.global_basis.z.dot(d)<.45 or g.global_basis.z.dot(d)<.45: return false
	var pluie := _p.get_node_or_null(^"../../Faune/Pluie")
	return not pluie or pluie.intensite<=0.

func permis(action: StringName) -> bool:
	if action==&"aider" or action==&"payer": return false
	if action in PAROLES: return present()
	if action==&"petrir": return false
	if action==&"marteler": return _charge==&"marteler"
	if action==&"boire" and _charge!=&"gobelet": return false
	if action==&"puiser" and _charge!=&"seau": return false
	if action in PRISES:
		return _accessoire and _objet.mesh!=null and _objet.is_visible_in_tree()
	return true

func terminer() -> void:
	if _corps.pose==&"parler" or _corps.pose==&"vendre" or _corps.pose==&"ecouter":
		_p.poser(&"attendre")
	if importance and retrait<=0:
		if temps<=0 or _p.protege() or not _p.visible:
			effacer()
		else:
			retrait=.3

func jouer(geste: StringName, secondes: float, priorite: int, cible := Vector3.INF, delai := 0.0) -> bool:
	if _p.etat==PassantFoule.Etat.MARCHE and (geste==&"soleil" or geste==&"front"):
		return false
	var programme := priorite==3 and _p.lien.tache!=null
	if not permis(geste) or retrait>0 or _p.protege() or geste == &"" or (geste == dernier and (not programme or _p.etat!=PassantFoule.Etat.VENDEUR)):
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
	if (_corps.pose==&"parler" or _corps.pose==&"vendre") and not present(): terminer()
	if importance and retrait<=0 and not permis(nom): terminer()
	if retrait>0:
		retrait-=delta
		if retrait<.00001: effacer()
	if not _accessoire or repos.index>=0:
		repos.avancer(_p,not importance and not _p.protege() and not _accessoire and not _corps._etat in IMMOBILES,delta)
	if _p.protege():
		if active:
			effacer()
			active = false
		return
	if not active:
		active = true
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
	if not _corps._manuel and _corps._niveau>0 and active and _p.visible and not _corps._hors_champ:
		_animer()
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

func _process_modification_with_delta(_delta: float) -> void:
	if _veille and _corps._visage:
		_regard_libre()
	_animer()
	if suivre_prise:
		prise_vue = _corps.squelette.to_global(fixe.attache().origin)

func _animer() -> void:
	if _p.protege() or (_corps._hors_champ and not _p.lien.solo.actif()): return
	if _corps._niveau==0 and _corps._marche>.01 and _corps.pose==&"debout" and _corps._vitesse<2. and not _p.lien.solo.actif():
		for main: Actions.Prise in [fixe,libre]:
			if _accessoire and (_deux or main==fixe): continue
			Acteur.balancer(_corps.squelette,main.bras,main.cote,_corps._marche,style.ampleur)
	if not importance and not _accessoire and _corps.equilibre._impact<=0 and _corps.equilibre._epaule==0: return
	applique=serie
	var ombre := _accessoire and _corps.distance<(8.5 if _ombre else 7.5) and Reglages.qualite>=1
	if ombre!=_ombre:
		_ombre=ombre
		_objet.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_ON if ombre else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if pincee: pincee.cast_shadow=_objet.cast_shadow
	Actions.jouer(_p,_corps.distance<6.)
