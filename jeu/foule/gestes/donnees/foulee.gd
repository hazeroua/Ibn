extends RefCounted
## Bibliothèque commune par maintien, variantes des seules pistes au repos.
## Jambes, marqueurs et fondus restent ceux du film. Le héros et les orants
## gardent leurs propres bibliothèques.
static var _films: Dictionary[String, AnimationLibrary] = {}
static var _marches: Dictionary[String, Animation] = {}
const BALANCIER := {&"marche_lente":.174,&"marche":.296,&"marche_vive":.392,&"trot":.51,&"course":.59}
# Une marche d'escalier peut faire perdre le sol pendant une pose. Le
# passant garde ses bras disponibles au lieu de prendre l'élan du saut.
const REPOS := [&"repos",&"attendre",&"parler",&"ecouter",&"vendre",&"assis",&"assis_siege",&"monter",&"tomber"]

# Quatre placements du coude et trois orientations par main. Le rythme du
# souffle reste celui du clip. Aucune pose supplémentaire à mélanger en jeu.
const DEBOUT := [Vector2(-.246,.02),Vector2(-.067,.084),Vector2(.039,.235),Vector2(.167,.461)]
const ASSIS := [Vector2(-.207,-.125),Vector2(-.07,.15),Vector2(.163,-.112),Vector2(.301,.08)]

static func installer(c: CorpsAnime) -> void:
	var lecteur := c.get_node(^"Gestes") as AnimationPlayer
	var source := lecteur.get_animation_library(&"corps")
	var cle := source.resource_path + ("/cape" if c.traine else "")
	var large := cle.contains("large") or cle.contains("ventre")
	var gain := .82 if cle.contains("voute") else (.90 if large else 1.0)
	if not _films.has(cle):
		var films := AnimationLibrary.new()
		for nom in source.get_animation_list():
			var a := source.get_animation(nom).duplicate() as Animation
			_alleger(a,c.traine,nom in [&"parler",&"vendre",&"ecouter"])
			if BALANCIER.has(nom) or nom in REPOS:
				if cle.contains("voute") and nom!=&"monter" and nom!=&"tomber":
					_redresser(a)
				if nom==&"trot" or nom==&"course":
					for sens in [-1,1]:
						_pistes(a,sens,nom,gain,large,-1)
				elif nom in REPOS:
					# Le repos n'a pas besoin de 127 échantillons par os.
					for voie in a.get_track_count():
						for k in range(a.track_get_key_count(voie)-2,0,-1):
							if k%3!=0:
								a.track_remove_key(voie,k)
			elif nom==&"marteler":
				_frappe(a)
			films.add_animation(nom,a)
		_films[cle] = films
	var perso := AnimationLibrary.new()
	var numero := int(c.get_meta(&"identite"))
	# Appui d'un côté, main disponible de l'autre. Alterner les couples
	# sans mettre les deux poignets au neutre de la marche en même temps.
	var choix := (79*numero+17)%128
	var paire := choix>>4
	if paire>=4:
		paire+=1
	var droit := (choix&3)+4*(paire%3)
	var gauche := ((choix>>2)&3)+4*floori(paire/3.0)
	for nom in _films[cle].get_animation_list():
		var a := _films[cle].get_animation(nom)
		if nom in REPOS and nom not in [&"parler",&"vendre",&"ecouter"]:
			a = a.duplicate()
			_pistes(a,1,nom,1,large,droit)
			_pistes(a,-1,nom,1,large,gauche)
		elif nom in [&"marche_lente",&"marche",&"marche_vive"]:
			var allure := (numero*5+3*(numero>>4))%16
			var id := "%s/%s/%d"%[cle,nom,allure]
			if not _marches.has(id):
				a = a.duplicate()
				for sens in [-1,1]:
					_pistes(a,sens,nom,gain,large,allure)
				_marches[id] = a
			a = _marches[id]
		perso.add_animation(nom,a)
	lecteur.remove_animation_library(&"corps")
	lecteur.add_animation_library(&"corps",perso)

static func _voie(a: Animation, nom: String) -> int:
	var chemin := NodePath("Squelette:"+nom)
	var voie := a.find_track(chemin,Animation.TYPE_ROTATION_3D)
	if voie<0:
		voie = a.add_track(Animation.TYPE_ROTATION_3D)
		a.track_set_path(voie,chemin)
	else:
		for k in range(a.track_get_key_count(voie)-1,-1,-1):
			a.track_remove_key(voie,k)
	return voie

static func _pistes(a: Animation, sens: int, nom: StringName, gain: float, large: bool, nuance: int) -> void:
	var c := "D" if sens>0 else "G"
	var amplitude := float(BALANCIER.get(nom,0))*gain
	var assis := nom==&"assis" or nom==&"assis_siege"
	var rapide := nom==&"trot" or nom==&"course"
	var epaule := _voie(a,"epaule"+c)
	var bras := _voie(a,"bras"+c)
	var avant := _voie(a,"avantBras"+c)
	var main := _voie(a,"main"+c)
	var radius := _voie(a,"radius"+c)
	var deltoide := _voie(a,"deltoide"+c)
	var coude := _voie(a,"coude"+c)
	var tenue := Vector2.ZERO
	var tour := -.074
	var largeur := .218 if large else .203
	if amplitude>0 and not rapide:
		# Une marche courte laisse les coudes plus souples. L'asymétrie
		# n'affecte ni la phase de la foulée ni le battement de la main.
		var port := nuance%4
		var souple := (nuance>>2)&1
		var devant := float((nuance>>3)&1)
		largeur += .097 if (port & (1 if sens==1 else 2))!=0 else -.048
		tour += .321 if souple else -.321
		tenue = Vector2(.078*devant-.066,.278*devant+.036*souple)
		amplitude *= 1.08-.18*devant
	elif nuance>=0:
		tenue = ASSIS[nuance%4] if assis else DEBOUT[nuance%4]
		tour = (.91 if assis else -.074)+(floori(nuance/4.0)-1)*.92
	var n := 32 if amplitude>0 else 8
	for k in n+1:
		var u := float(k)/n
		var t := u*a.length
		# Talon G à 0, écart maximal des pieds 6 à 7 % de cycle après.
		var phase := TAU*(u-.061)
		var arc := sens*amplitude*cos(phase)
		var suite := sens*amplitude*cos(phase-.22)
		var fin := sens*amplitude*cos(phase-.44)
		var souffle := sin(TAU*u) if amplitude==0 else 0.0
		var ouverture := largeur+.007*sens*souffle
		var pli := (1.14 if rapide else .222)+.31*suite+.016*souffle
		var haut := arc-.45*(1.14 if rapide else .222)+.058+.009*sens*souffle
		if assis:
			# Sur les cuisses. Les mains sont en avant dès le fondu vers le siège.
			haut = .32+.026*souffle
			pli = .99-.04*souffle
			ouverture = .146
		a.rotation_track_insert_key(epaule,t,Quaternion.from_euler(Vector3(0,sens*arc*.17,.025*sens*souffle)))
		var q := Quaternion.from_euler(Vector3(haut+tenue.x,.058*sens,ouverture*sens))
		var r := Quaternion(Vector3.RIGHT,pli+tenue.y)
		a.rotation_track_insert_key(bras,t,q)
		a.rotation_track_insert_key(avant,t,r)
		a.rotation_track_insert_key(deltoide,t,Quaternion.IDENTITY.slerp(q,.5))
		a.rotation_track_insert_key(coude,t,Quaternion.IDENTITY.slerp(r,.5))
		a.rotation_track_insert_key(main,t,Quaternion.from_euler(Vector3(-.19 if assis else -.11*fin-.048*souffle,tour*sens,-.055*sens)))
		if k==0:
			a.rotation_track_insert_key(radius,t,Quaternion(Vector3.UP,.60*tour*sens))

# La pose des phalanges persiste entre deux intentions. Ne pas la remélanger
# avec chaque allure, même à vingt mètres. Les gestes de métier gardent leur prise.
static func _alleger(a: Animation, cape: bool, garder: bool) -> void:
	for voie in range(a.get_track_count()-1,-1,-1):
		var os := String(a.track_get_path(voie).get_subname(0))
		if not cape and os.begins_with("cape"):
			a.remove_track(voie)
		elif garder:
			continue
		elif os.begins_with("pouce") or os.begins_with("index") or os.begins_with("majeur") or os.begins_with("annulaire") or os.begins_with("auriculaire"):
			a.remove_track(voie)

# Corriger le maintien du film avant le regard, sans bloquer la respiration.
static func _redresser(a: Animation) -> void:
	for os: String in ["ventre","torse","cou","tete"]:
		var voie := a.find_track(NodePath("Squelette:"+os),Animation.TYPE_ROTATION_3D)
		if voie<0:
			continue
		var ajout := Quaternion(Vector3.RIGHT,float({"ventre":.025,"torse":.184,"cou":.222,"tete":-.25}[os]))
		for i in a.track_get_key_count(voie):
			var q: Quaternion = a.track_get_key_value(voie,i)
			a.track_set_key_value(voie,i,ajout*q)

## Garder l'impact à 76 % du film et son rebond. Le poignet de l'ancienne
## levée passait à moins de 9 cm de l'épaule et retournait le plan du coude.
## Garder le manche devant le visage, les doigts et l'appui gauche du métier.
static func _frappe(a: Animation) -> void:
	var bras := _voie(a,"brasD")
	var avant := _voie(a,"avantBrasD")
	var poignet := _voie(a,"mainD")
	var radius := _voie(a,"radiusD")
	for k in 57:
		var t := k/56.0
		var h := smoothstep(0,.62,t)*(1-smoothstep(.62,.76,t))
		h += .10*sin(PI*clampf((t-.76)/.16,0,1))
		a.rotation_track_insert_key(bras,a.length*t,Quaternion.from_euler(Vector3(.245+.36*h,.18,.18)))
		a.rotation_track_insert_key(avant,a.length*t,Quaternion(Vector3.RIGHT,1.02+.78*h))
		a.rotation_track_insert_key(poignet,a.length*t,Quaternion.from_euler(Vector3(.19+.23*h,-.18,.04)))
		a.rotation_track_insert_key(radius,a.length*t,Quaternion(Vector3.UP,-.108))
