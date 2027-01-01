extends RefCounted
## Masque d'un seul bras. Sans intention ni charge, aucun remplacement des
## rotations du film. Seule la prise rigide demande de résoudre une position.
var s: Skeleton3D
var cote: float
var main: int
var epaule: int
var bras: int
var avant: int
var _origine: Vector3
var _a: float
var _b: float
var _axe_bras: Quaternion
var _axe_avant: Quaternion
var _os := PackedInt32Array()
var _precedent: Array[Quaternion] = []
var _limite := 0.0
var _seuil := 0.0
var _suivi := false
var _doigts := false
var _raccord := false
var _actif := false
var _haut: Quaternion
var _bas: Quaternion
var _poignet: Quaternion
var _clavicule: Quaternion
var _ferme: Array[Quaternion] = []
var _ouvert: Array[Quaternion] = []
var _repos: Array[Quaternion] = []
var _prise := Vector3.ZERO
var _repere := Basis.IDENTITY
var _serrage: Array[Quaternion] = []
# Pouce, index, majeur, annulaire, auriculaire. Les liens fins se pincent
# entre deux doigts, les charges larges reposent contre la paume ouverte.
const PRISES := {
	&"baton":[.88,.8,.91,.94,.87], &"chapelet":[.92,1,.62,.48,.42],
	&"tisser":[.76,.86,.97,.78,.55], &"peser":[.98,.97,.78,.57,.46],
	&"seau":[.89,.97,1,.98,.89], &"cabas":[.73,.88,.97,1,.94],
	&"panier":[.82,.91,.96,.98,.85], &"paquet":[.93,.97,.88,.61,.41],
	&"jarre":[.83,.8,.93,.91,.74], &"sac":[.7,.75,.77,.71,.67],
	&"ballot":[.13,.025,.02,.055,.105], &"outre":[.88,.76,.72,.69,.61],
	&"fagot":[.8,.87,.96,.92,.79], &"tapis":[.41,.3,.38,.43,.45],
	&"gobelet":[.62,.57,.65,.66,.6], &"plier":[.84,.93,.58,.43,.28],
	&"balai":[.86,.89,.95,.94,.8], &"pain":[.62,.52,.67,.64,.59]
}

func reperer(squelette: Skeleton3D, sens: int) -> void:
	s = squelette
	cote = sens
	var c := "D" if sens>0 else "G"
	epaule = s.find_bone("epaule"+c)
	bras = s.find_bone("bras"+c)
	avant = s.find_bone("avantBras"+c)
	main = s.find_bone("main"+c)
	_os.append_array(PackedInt32Array([epaule,bras,avant,main]))
	var u := s.get_bone_rest(avant).origin
	var v := s.get_bone_rest(main).origin
	_a = u.length()
	_b = v.length()
	_axe_bras = Quaternion(u/_a,Vector3.DOWN)
	_axe_avant = Quaternion(v/_b,Vector3.DOWN)
	var doigt := -1
	for nom: String in ["pouce","index","majeur","annulaire","auriculaire"]:
		doigt+=1
		for j in 3:
			_os.append(s.find_bone(nom+str(j+1)+c))
			if nom=="pouce":
				_repos.append(Quaternion.from_euler(Vector3(float([-.56,-.22,-.13][j]),cote*.12,cote*.15)))
				_ferme.append(Quaternion.from_euler(Vector3(-.32,cote*.24,cote*.12)))
				_ouvert.append(Quaternion(Vector3.RIGHT,-.08))
			else:
				# Les phalanges de repos divergent déjà sur le patron. Ramener
				# leurs axes vers celui du majeur avant d'enrouler les bouts.
				var joint := float([0,-.238,.075,.198,.39][doigt]) if j==0 else 0.0
				var courbe := (.29+.094*doigt)*float([.75,1.0,.48][j])
				_repos.append(Quaternion(Vector3.RIGHT,joint)*Quaternion(Vector3.BACK,-cote*courbe))
				var pli := float([1.13,1.31,.76][j])
				_ferme.append(Quaternion(Vector3.BACK,-cote*pli))
				_ouvert.append(Quaternion(Vector3.BACK,-cote*.095))
	_precedent.resize(_os.size())

func oublier() -> void:
	_suivi = false
	_raccord = false
	_actif = false

## Ne garder un historique que pendant l'action et son raccord de sortie.
func _debut(dt: float, actif: bool) -> void:
	_limite = minf(PI,dt*11.4)
	_seuil = cos(.5*_limite)
	_raccord = false
	_actif = actif

func _poser(i: int, q: Quaternion) -> void:
	if _suivi:
		var dernier := _precedent[i]
		var d := absf(dernier.dot(q))
		if d<_seuil:
			q = dernier.slerp(q,_limite/(2*acos(d)))
			_raccord = true
	_precedent[i] = q
	s.set_bone_pose_rotation(_os[i],q)

func _fondre(i: int, q: Quaternion, poids: float) -> void:
	_poser(i,s.get_bone_pose_rotation(_os[i]).slerp(q,poids))

func _fin() -> void:
	_suivi = _actif or _raccord

func retour(dt: float) -> void:
	if not _suivi:
		return
	_debut(dt,false)
	for i in (_os.size() if _doigts else 4):
		_poser(i,s.get_bone_pose_rotation(_os[i]))
	_fin()

## Clés locales, coude fléchi vers l'avant (+X). Les quatre poids se
## chevauchent sur la même durée et s'annulent avant la fin du geste.
func ponctuer(nom: StringName, vers: Vector3, t: float, amplitude: float, dt: float, duree: float, doigts: bool) -> void:
	var depart := clampf(duree*.295,.421,.45)
	var tenue := clampf(duree*.33,.32,.94)
	var retour := maxf(.54,minf(duree*.52,duree-depart-tenue))
	var passe := t*duree
	var preparation := smoothstep(0,.11,passe)*(1-smoothstep(.11,.29,passe))
	var e := enveloppe(passe,depart,retour,duree,0)
	var h := enveloppe(passe,depart,retour,duree,.04)
	var b := enveloppe(passe,depart,retour,duree,.079)
	var m := enveloppe(passe,depart,retour,duree,.109)
	var f := enveloppe(passe,depart,retour,duree,.137)
	var battement := sin((passe-depart)*12.8)*smoothstep(depart-.06,depart+.09,passe)*(1-smoothstep(duree-retour-.09,duree-retour+.07,passe))
	var accent := amplitude*(.48*sin(TAU*(t-.18))+.24*battement)
	var haut := .37+.23*amplitude
	var coude := 1.07
	var dedans := .24
	var ecart := .24
	var poignet := -.13
	var tour := -.92
	var ouverts := 4
	match nom:
		&"coeur":
			haut = .18
			coude = 1.92
			dedans = .77
			ecart = .14
			tour = -.28
			poignet = .15
		&"compte":
			haut = .36
			coude = 1.62+.14*accent
			tour = -.51
			ouverts = 1
		&"montre",&"caresse",&"aider":
			haut = 1.02
			coude = .51
			if vers.is_finite():
				dedans = clampf(atan2(.21-cote*vers.x,maxf(.32,-vers.z)),-.36,.82)
				haut += clampf(atan2(vers.y-.14,maxf(.34,-vers.z)),-.59,.48)
			ecart = .18
			tour = .21
			poignet = .04
			ouverts = 1 if nom==&"montre" else 4
		&"bonjour",&"refuse",&"proteste",&"surpris",&"appel":
			haut = .63 if nom==&"bonjour" else .42
			coude = 1.59
			dedans = .12
			ecart = .29+.13*accent
			tour = .97
			poignet = .46
		&"front",&"soleil":
			haut = 1.09
			coude = 1.46
			dedans = .54
			ecart = .21
			tour = .59
			poignet = -.05
		&"fraicheur",&"puiser":
			haut = .34-.36*accent
			coude = 1.16-.46*accent
		&"tisser":
			dedans = .49
			tour = .68
	var avance := .08+.075*amplitude
	_debut(dt,true)
	_fondre(0,Quaternion.from_euler(Vector3(0,cote*avance,cote*.11)),e)
	var lever := Quaternion.from_euler(Vector3(haut+.096*accent,cote*dedans,cote*ecart))
	_poser(1,Quaternion(Vector3.RIGHT,-.095*preparation)*s.get_bone_pose_rotation(bras).slerp(lever,h))
	_fondre(2,Quaternion(Vector3.RIGHT,coude+.094*accent),b)
	_fondre(3,Quaternion.from_euler(Vector3(poignet+.091*battement,cote*(tour+.061*battement),-.071*cote)),m)
	_doigts = doigts
	for i in (15 if doigts else 0):
		var q := _ouvert[i] if i<3*(ouverts+1) else _ferme[i]
		if nom==&"compte" and i>=6 and i<12:
			var debut := .32 if i<9 else .47
			q = q.slerp(_ouvert[i],smoothstep(debut,debut+.18,t))
		_poser(4+i,_repos[i].slerp(q,f))
	_fin()

static func enveloppe(t: float, depart: float, retour: float, duree: float, retard: float) -> float:
	var monte := smoothstep(retard,depart+.32*retard,t)
	return monte*(1-smoothstep(duree-retour-.06+.42*retard,duree-.08+.56*retard,t))

## Le pouce et l'index entourent le même repère que le maillage. Une
## charge simple est fille de la main. À deux, résoudre les deux prises
## dans un repère commun de charge, sans filtre temporel entre elles.
func equiper(nom: StringName) -> void:
	oublier()
	_clavicule = Quaternion(Vector3.BACK,-.047*cote)
	_origine = s.get_bone_rest(epaule).origin+_clavicule*s.get_bone_rest(bras).origin
	_prise = Vector3(-.031*cote,-.076,0)
	var angle := 1.49
	var tour := .042
	match nom:
		&"ballot":
			# Paume contre le flanc, poignet sous le ballot, doigts vers le haut.
			angle = PI-.26
			tour = -.06
			_prise = Vector3(-.016*cote,-.066,0)
		&"tapis":
			angle = .36
			_prise = Vector3(-.018*cote,-.088,0)
		&"jarre",&"sac",&"fagot":
			angle = 2.45
		&"panier",&"pain":
			_prise.x = -.014*cote
		&"enfant":
			_prise.x = -.014*cote
			tour = .23
			angle = 1.28
		&"plier":
			_prise.x = -.014*cote
		&"sacoche",&"chapelet",&"gobelet",&"seau":
			angle = 1.19
	_repere = Basis.from_euler(Vector3(angle,cote*tour,0))
	if nom==&"tisser":
		_repere *= Basis(Vector3.UP,cote*1.3)
	_serrage.clear()
	var prises: Array = PRISES.get(nom,[.32,.29,.34,.36,.33])
	for i in 15:
		var q := _repos[i]
		if nom!=&"" and nom!=&"petrir":
			var taux: float = prises[floori(i/3.0)]
			q = _ouvert[i].slerp(_ferme[i],minf(1,taux*float([.94,1.08,.97][i%3])))
			if nom==&"ballot" and i%3==0:
				if i==0:
					q = Quaternion.from_euler(Vector3(-.47,cote*.2,cote*.24))
				else:
					q = Quaternion(Vector3.RIGHT,float([0,-.146,.035,.114,.22][floori(i/3.)]))*q
			_serrage.append(q)
		s.set_bone_pose_rotation(_os[i+4],q)
	if nom!=&"":
		_resoudre(ancre(nom))

func ancre(nom: StringName) -> Vector3:
	match nom:
		&"panier",&"pain": return Vector3(cote*.17,-.135,-.365)
		&"cabas": return Vector3(cote*.37,-.185,-.248)
		&"outre": return Vector3(cote*.309,-.19,-.29)
		&"paquet": return Vector3(cote*.233,-.087,-.36)
		&"fagot": return Vector3(cote*.19,.035,-.173)
		&"ballot": return Vector3(cote*.226,.66,-.045)
		&"sac": return Vector3(cote*.262,.26,-.275)
		&"jarre": return Vector3(cote*.412,.43,-.068)
		&"tapis": return Vector3(cote*.304,-.221,-.252)
		&"enfant": return Vector3(cote*.112,-.022,-.34)
		&"plier": return Vector3(cote*.18,-.147,-.37)
		&"tisser": return Vector3(cote*.145,-.113,-.405)
		&"peser": return Vector3(cote*.186,-.017,-.451)
		&"baton": return Vector3(cote*.34,-.063,-.33)
		&"seau": return Vector3(cote*.365,-.345,-.116)
		&"gobelet": return Vector3(cote*.211,-.096,-.327)
		&"livre": return Vector3(cote*.242,-.162,-.317)
		&"chapelet": return Vector3(cote*.238,-.074,-.312)
		_: return Vector3(cote*.326,-.192,-.209)

func _resoudre(point: Vector3) -> void:
	var cible := point-_repere*_prise-_origine
	var d := clampf(cible.length(),.094,_a+_b-.003)
	var axe := cible.normalized()
	var x := (_a*_a+d*d-_b*_b)/(2*d)
	# Le pôle reste en arrière, même quand le poignet passe la verticale.
	var pole := Vector3(.41*cote,-1,.72).slide(axe).normalized()
	var coude := axe*x+pole*sqrt(maxf(0,_a*_a-x*x))
	var u := coude.normalized()
	var v := (axe*d-coude).normalized()
	var lateral := u.cross(v).normalized()
	var q := Basis(lateral,-u,lateral.cross(-u)).get_rotation_quaternion()*_axe_bras
	var r := Basis(lateral,-v,lateral.cross(-v)).get_rotation_quaternion()*_axe_avant
	_haut = _clavicule.inverse()*q
	_bas = q.inverse()*r
	_poignet = r.inverse()*_repere.get_rotation_quaternion()

func saisir(point: Vector3) -> void:
	_resoudre(point)
	_actif = true
	_appliquer()

func porter(nom: StringName, decalage: Vector3) -> void:
	if decalage!=Vector3.ZERO or _actif:
		_resoudre(ancre(nom)+decalage)
		_actif = decalage!=Vector3.ZERO
	_appliquer()

func _appliquer() -> void:
	s.set_bone_pose_rotation(epaule,_clavicule)
	s.set_bone_pose_rotation(bras,_haut)
	s.set_bone_pose_rotation(avant,_bas)
	s.set_bone_pose_rotation(main,_poignet)
	for i in _serrage.size():
		s.set_bone_pose_rotation(_os[i+4],_serrage[i])

# Prendre la pincée sur le côté ouvert du plateau, puis la ramener à soi.
# L'index et le pouce viennent au contact ensemble, le poignet reste au-dessus.
func doser(point: Vector3, t: float, dt: float, doigts: bool) -> void:
	var approche := smoothstep(.015,.425,t)*(1-smoothstep(.57,.987,t))
	var pince := smoothstep(.36,.5,t)*(1-smoothstep(.75,.97,t))
	_repere = Basis.from_euler(Vector3(1.11,cote*.36,cote*.10))
	_prise = Vector3(-.028*cote,-.133,0)
	_resoudre(point+Vector3(cote*.052,.063,.045)*(1-approche))
	_debut(dt,true)
	_fondre(0,_clavicule,approche)
	_fondre(1,_haut,approche)
	_fondre(2,_bas,approche)
	_fondre(3,_poignet,approche)
	_doigts = doigts
	if doigts:
		for i in 15:
			var cible := _ouvert[i].slerp(_ferme[i],pince*(.32 if i<6 else .51))
			_poser(i+4,_repos[i].slerp(cible,approche))
	_fin()

func attache() -> Transform3D:
	var paume := s.get_bone_global_pose(main)
	return Transform3D(paume.basis*_repere.transposed(),paume*_prise)
