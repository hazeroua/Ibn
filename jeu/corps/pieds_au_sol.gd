class_name PiedsAuSol
extends SkeletonModifier3D
## Donne aux jambes leurs cibles : le pied qui porte reste où il s'est posé, et suit la pente ou la marche.
## Trois nœuds se suivent sous le squelette : celui-ci (VISER), TwoBoneIK3D (le moteur plie), puis le même en REDRESSER.

enum Role { VISER, REDRESSER }

const COTES: Array[String] = ["G", "D"]
## Points de la semelle : talon et plante, dans le repère du pied au repos.
const TALON := Vector3(0.0, -0.085, 0.055)
const PLANTE := Vector3(0.0, -0.085, -0.095)
const CONTACT := 0.014
## Un pied posé tourne d'autant contre le corps, au plus.
const CAP_MAX := 0.75

@export var role := Role.VISER
@export var cibles: Array[NodePath] = []
@export var poles: Array[NodePath] = []
@export var autre: NodePath

## Réglés par le corps : le sol n'est cherché que lorsque les pieds y sont.
var actif_sol := false
var heros := false
var chercher_sol := true
## Le sol se cherche un pas sur `pas_sonde` ; entre deux, la dernière réponse sert.
var pas_sonde := 1
var poids := Vector3.ZERO
var decale := 0.0
var repos := 0.0
var roulis := 0.0
var vitesse := 0.0
var _en_marche := 0.0

var _pieds: Array[int] = []
var _cuisses: Array[int] = []
var _tibias: Array[int] = []
var _bassin := -1
var _nc: Array[Node3D] = []
var _np: Array[Node3D] = []
var _ancre: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _pose: Array[bool] = [false, false]
var _ecart: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
var _haut: Array[float] = [0.0, 0.0]
var _cap: Array[float] = [0.0, 0.0]
var _lacet := INF
var _tour := 0
var _sol: Array[float] = [0.0, 0.0]
var _normale: Array[Vector3] = [Vector3.UP, Vector3.UP]
var _pente: Array[Vector3] = [Vector3.UP, Vector3.UP]
var _voulue: Array[Basis] = [Basis.IDENTITY, Basis.IDENTITY]
var _sur_talon: Array[bool] = [false, false]
var _descente := 0.0
var _rayon: RayCast3D
var _pas := -1
var _progression := 0.0
var _derniere: Array[Vector3] = [Vector3.ZERO,Vector3.ZERO]
var _depart := Vector3.ZERO
var _angle_depart := 0.0
var _vol: Array[float] = [0.0,0.0]
var _buts: Array[Vector3] = [Vector3.ZERO, Vector3.ZERO]
const Escalier := preload("res://corps/marches.gd")
var _marches: Escalier
var _bord: Array[Vector3] = [Vector3.ZERO,Vector3.ZERO]
var _marche: Array[bool] = [false,false]
var _point: Array[Vector3] = [Vector3.INF,Vector3.INF]
var anticipation := Vector3.ZERO
var cycle := 0.0
var duree_appui := 0.60
var cadence := 0.0
var cote := 0.0
var recuperation := -1.0
var _premier := 0
var _double := false
var _origine: Array[Vector3] = [Vector3.ZERO,Vector3.ZERO]
var _arrivee: Array[Vector3] = [Vector3.ZERO,Vector3.ZERO]
var flexion := 0.0
var sonder := true
var _duree := 0.21
var _viser: PiedsAuSol


func _ready() -> void:
	_reperer(get_skeleton())
	if role == Role.REDRESSER:
		_viser = get_node(autre) as PiedsAuSol
		return
	var vue := get_viewport()
	if not vue.has_meta(&"marches"):
		_marches = Escalier.new()
		vue.set_meta(&"marches",_marches)
		_marches.preparer(vue)
		# Les bergers arrivent avant la ville dans le chargement principal.
		var monde := get_node_or_null(^"/root/Monde")
		if _marches.cases.is_empty() and monde:
			monde.connect(&"pret",_marches.preparer.bind(vue),CONNECT_ONE_SHOT)
	else:
		_marches = vue.get_meta(&"marches")
	_rayon = RayCast3D.new()
	_rayon.enabled = false
	_rayon.collision_mask = 1
	_rayon.top_level = true
	_rayon.target_position = Vector3.DOWN * 1.16
	add_child(_rayon)
	for p in cibles:
		_nc.append(get_node(p) as Node3D)
	for p in poles:
		_np.append(get_node(p) as Node3D)


func exclure(corps: CollisionObject3D) -> void:
	_rayon.add_exception(corps)


func _reperer(s: Skeleton3D) -> void:
	_bassin = s.find_bone("bassin")
	for c in COTES:
		_pieds.append(s.find_bone("pied" + c))
		_cuisses.append(s.find_bone("cuisse" + c))
		_tibias.append(s.find_bone("tibia" + c))


## Après un transport : les pieds oublient où ils étaient.
func oublier() -> void:
	_pas = -1
	for i in 2:
		_pose[i] = false
		_ecart[i] = Vector3.ZERO
		_haut[i] = 0.0
		_vol[i] = 0.0
		_cap[i] = 0.0
		_sol[i] = 0.0
		_point[i] = Vector3.INF
		_marche[i] = false
		_bord[i] = Vector3.ZERO
		_pente[i] = Vector3.UP
		_normale[i] = Vector3.UP
	recuperation = -1
	flexion = 0.0
	_lacet = INF
	_en_marche = 0
	_descente = 0.0


func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	if s == null:
		return
	if role == Role.VISER:
		_chercher(s, delta)
	else:
		for i in 2:
			var g := s.get_bone_global_pose(_pieds[i])
			s.set_bone_global_pose(_pieds[i], Transform3D(_viser._voulue[i], g.origin))

# Vérification après les autres modificateurs du personnage. TwoBoneIK3D
# fait le travail courant. Si une correction tardive déplace une cheville
# en charge, rejoindre la même cible en conservant les longueurs des deux os.
func affermir(s: Skeleton3D) -> void:
	for i in 2:
		if not _pose[i]:
			continue
		var pied := s.get_bone_global_pose(_pieds[i])
		var but := _buts[i]
		if pied.origin.distance_squared_to(but)<.000004:
			continue
		var haut := s.get_bone_global_pose(_cuisses[i])
		var genou := s.get_bone_global_pose(_tibias[i]).origin
		var a := haut.origin.distance_to(genou)
		var b := genou.distance_to(pied.origin)
		var v := but-haut.origin
		var limite := a+b-.0004
		if v.length_squared()>limite*limite:
			v.y = -sqrt(maxf(.001,limite*limite-v.x*v.x-v.z*v.z))
		var d := v.length()
		if d<.01 or d>limite+.0001:
			continue
		var axe := v/d
		var x := (a*a-b*b+d*d)/(2.*d)
		var pole := (genou-haut.origin).slide(axe)
		if pole.length_squared()<.0001:
			pole = (-haut.basis.z).slide(axe)
		var vers := axe*x+pole.normalized()*sqrt(maxf(0.,a*a-x*x))
		haut.basis = Basis(Quaternion((genou-haut.origin).normalized(),vers.normalized()))*haut.basis
		s.set_bone_global_pose(_cuisses[i],haut)
		var tibia := s.get_bone_global_pose(_tibias[i])
		var actuel := s.get_bone_global_pose(_pieds[i]).origin-tibia.origin
		tibia.basis = Basis(Quaternion(actuel.normalized(),(v-vers).normalized()))*tibia.basis
		s.set_bone_global_pose(_tibias[i],tibia)
		pied.origin = haut.origin+v
		pied.basis = _voulue[i]
		s.set_bone_global_pose(_pieds[i],pied)


## Le premier pied ouvre le pas, le second attend le posé.
func preparer_pas(direction: Vector3) -> void:
	var s := get_skeleton()
	var monde := s.global_transform
	_pas = -1
	_double = direction.length()>0.195
	_premier = int(direction.dot(monde.basis.x)>0)
	if _pose[0]!=_pose[1]:
		_premier = int(_pose[0])
	for i in 2:
		_origine[i] = _derniere[i] if _pose[i] else monde*s.get_bone_global_pose(_pieds[i]).origin
		_arrivee[i] = monde*s.get_bone_global_rest(_pieds[i]).origin+direction
		if i!=_premier and ((_arrivee[i]-_origine[i])*Vector3(1,0,1)).length()>0.24*monde.basis.y.length():
			_double = true
		if i==_premier:
			_arrivee[i] += direction.normalized()*0.045

func _chercher(s: Skeleton3D, delta: float) -> void:
	var monde := s.global_transform
	var inverse := monde.affine_inverse()
	var doux := 1.0 - exp(-14.0 * delta)
	var bas := INF
	var echelle := monde.basis.y.length()
	_tour += 1
	var lacet := monde.basis.get_euler().y
	var tourne := 0.0 if _lacet == INF else angle_difference(_lacet,lacet)
	_lacet = lacet
	# Le fondu du départ peut lever les deux talons à la fois. À la marche,
	# garder l'appui le plus bas. En course, conserver le temps de suspension.
	var porteur := -1
	if actif_sol and vitesse<2.3 and recuperation<0 and absf(cote)<=0.25:
		if _pas>=0:
			if _pose[1-_pas] and _ecart[1-_pas].length()<0.20*echelle:
				porteur = 1-_pas
		else:
			var gauche := s.get_bone_global_pose(_pieds[0])
			var droite := s.get_bone_global_pose(_pieds[1])
			var hg := minf((gauche*TALON).y,(gauche*PLANTE).y)
			var hd := minf((droite*TALON).y,(droite*PLANTE).y)
			if repos<.95 and minf(hg,hd)*echelle>=CONTACT and minf(hg,hd)<0.04:
				porteur = int(hd<hg)
	_en_marche = _en_marche+delta if vitesse>0.04 else 0.0
	# À allure régulière le film donne le moment du contact à quelques
	# millimètres près. L'ancienne marge de 25 mm retenait la pointe au
	# décollage et posait le talon avant le transfert du poids.
	var pas_franc := vitesse>.76 and vitesse<2.1 and _en_marche>.32 and absf(cote)<.1 and recuperation<0
	var plafond := 0.09
	for i in 2:
		var g := s.get_bone_global_pose(_pieds[i])
		var t := g * TALON
		var p := g * PLANTE
		var porte := t if t.y < p.y else p
		var phase := fposmod(cycle+0.5*i,1.0)
		var ancienne := _pose[i]
		var seuil := (.007 if ancienne else .003) if pas_franc else (.025 if ancienne else CONTACT)
		var tenu := i==porteur or (actif_sol and porte.y*echelle < seuil)
		var cheville := monde*g.origin
		if repos>0 and recuperation<0 and vitesse<.12:
			var sens := -1. if i==0 else 1.
			var ici := Vector3(.091*sens,.085,.008 if sens*decale>0 else -.098)
			g.origin = g.origin.lerp(ici,repos)
			g.basis = g.basis.slerp(Basis(Vector3.UP,-.13*sens),repos)
			cheville = monde*g.origin
			if repos>.95:
				tenu = true
				porte = g*PLANTE
		var leve := 0.0
		var lateral := absf(cote) > 0.25
		if recuperation>=0:
			var u := clampf(recuperation/(0.48 if _double else 0.86),0,1)
			if i!=_premier:
				u = clampf((recuperation-0.50)/0.48,0,1) if _double else 0.0
			leve = (0.084 if _double else 0.054)*sin(PI*u)
			tenu = u==0 or u==1
			var cible := _origine[i].lerp(_arrivee[i],smoothstep(0.06,0.94,u))
			_ecart[i] = (cible-cheville)*Vector3(1,0,1)
			_cap[i] *= 1-u
		elif lateral:
			# Appui, ouverture vers le côté libre, rapprochement du second pied.
			var ouvre := fposmod(phase + (0.5 if cote>0 else 0.0),1.0)
			var u := clampf((ouvre-0.09)/0.38,0,1)
			leve = 0.055*sin(PI*u)
			tenu = u==0 or u==1
			var x := 0.20*signf(cote)*(smoothstep(0,1,u)-ouvre)
			cheville += monde.basis*Vector3(x,0,-g.origin.z*absf(cote))
		# Au départ, laisser le clip prendre son premier appui. Ensuite
		# limiter l'écart de la cheville avant que la jambe ne se tende.
		var limite := 0.075 if vitesse<0.24 else 0.265
		var amorce := _en_marche>0 and _en_marche<0.22 and vitesse<2.3 and absf(tourne)<0.02
		var reprise := _ecart[i].length()>limite*echelle and not amorce
		if repos>0 and vitesse<.12:
			reprise = ((_derniere[i]-cheville)*Vector3(1,0,1)).length_squared()>.029*.029*echelle*echelle
		if recuperation<0 and i!=porteur and _pas<0 and _pose[i] and tenu and (absf(_cap[i])>0.38 or reprise):
			_pas = i
			_progression = 0
			_duree = 0.13 if heros and not amorce and _en_marche<0.36 and vitesse>1.3 and vitesse<2.3 else 0.21
			_depart = _derniere[i]
			_angle_depart = lacet+_cap[i]
		if _pas == i:
			_progression = minf(1,_progression+delta/_duree)
			leve = 0.048*pow(maxf(0,sin(PI*_progression)),0.85)
			var retour := smoothstep(0.10,0.9,_progression)
			_ecart[i] = ((_depart-cheville)*Vector3(1,0,1)).lerp(Vector3.ZERO,retour)
			_cap[i] = clampf(angle_difference(lacet,_angle_depart),-CAP_MAX,CAP_MAX)*(1-retour)
			tenu = _progression>=1 and porte.y*echelle<CONTACT
			if _progression>=1:
				_pas = -1
		elif tenu and _pose[i]:
			_cap[i] = clampf(_cap[i]-tourne,-CAP_MAX,CAP_MAX)
			_ecart[i] = (_derniere[i]-cheville)*Vector3(1,0,1)
		elif not tenu and recuperation<0:
			_ecart[i] *= exp(-12*delta)
			_cap[i] *= exp(-11*delta)
		var vire := Basis(Vector3.UP,_cap[i])
		var ici := cheville+_ecart[i]+vire*(monde*porte-monde*g.origin)
		var restant := (1.0-phase)/maxf(0.01,absf(cadence))
		var prevu := recuperation<0 and not tenu and phase>duree_appui and restant<0.18
		var empreinte := ici
		if prevu:
			empreinte = monde.origin + anticipation*restant + monde.basis*Vector3(g.origin.x,0,-0.28)
		_sonder(i, monde, empreinte, doux)
		if _marche[i] and not _pose[i]:
			var decalage := _bord[i]*(1.0-smoothstep(0,0.18,restant) if prevu else 1.0)
			cheville += decalage
		var incline := Basis(Quaternion(Vector3.UP,(inverse.basis*_pente[i]).normalized()))
		_voulue[i] = incline*Basis(Vector3.UP,_cap[i])*g.basis
		var talon := _voulue[i]*TALON
		var plante := _voulue[i]*PLANTE
		var semelle := minf(talon.y,plante.y)
		if tenu and ancienne:
			var e := _ancre[i]-cheville-monde.basis*(talon if _sur_talon[i] else plante)
			_ecart[i] = e*Vector3(1,0,1)
			if not heros and recuperation<0:
				# En fin de foulée rapide la cheville quitterait la sphère
				# de portée du genou. Décoller la pointe AVANT de tirer dessus.
				var hanche := s.get_bone_global_pose(_cuisses[i]).origin+poids
				var cible := inverse*(cheville+_ecart[i])
				cible.y = _haut[i]/echelle-semelle
				hanche.y += maxf(-.09,_descente-delta*.94)
				if cible.distance_squared_to(hanche)>.8398*.8398:
					tenu = false
					leve = .042
					_ecart[i] *= exp(-12*delta)
		_pose[i] = tenu
		_derniere[i] = cheville+_ecart[i]
		_sur_talon[i] = talon.y<plante.y
		_ancre[i] = _derniere[i]+monde.basis*(talon if _sur_talon[i] else plante)
		var hauteur := _haut[i]/echelle
		if tenu:
			bas = minf(bas,hauteur)
		elif _marche[i] and prevu:
			leve += 0.04*smoothstep(0.0,0.08,restant)
		var but := inverse*(cheville+_ecart[i])
		_vol[i] = 0.0 if tenu else move_toward(_vol[i],maxf(0,porte.y),delta*1.6)
		but.y = hauteur-semelle+leve+_vol[i]
		# Ne pas traîner la pointe libérée sous le corps. Dès le transfert,
		# dégager aussi le pied du pas ordinaire, même si le film commence
		# sa levée à quelques millimètres seulement.
		if not tenu and not heros and (leve>0 or pas_franc):
			but.y = maxf(but.y,hauteur-semelle+0.016/echelle)
		_buts[i] = but
		# La jambe porteuse doit pouvoir atteindre l'ancre même en fin d'appui.
		if tenu or leve>0:
			var hanche := s.get_bone_global_pose(_cuisses[i]).origin+poids
			var r := Vector2(hanche.x-but.x,hanche.z-but.z)
			plafond = minf(plafond,but.y+sqrt(maxf(0,0.839*0.839-r.length_squared()))-hanche.y)
	if bas == INF:
		bas = 0.0
	_descente = move_toward(_descente,clampf(minf(lerpf(_descente,bas-flexion,doux),plafond),-0.09,0.09),delta*0.94)
	# Les cibles sont déjà mémorisées. Déplacer le bassin ne les entraîne plus.
	s.set_bone_pose_position(_bassin, s.get_bone_pose_position(_bassin) + poids + Vector3.UP * _descente)
	s.set_bone_pose_rotation(_bassin, Quaternion(Vector3.BACK, roulis) * s.get_bone_pose_rotation(_bassin))
	for i in 2:
		var g := s.get_bone_global_pose(_pieds[i])
		var hanche := s.get_bone_global_pose(_cuisses[i]).origin
		var genou := s.get_bone_global_pose(_tibias[i])
		var vers := genou.origin - (hanche + g.origin) * 0.5
		if vers.length() < 0.02:
			vers = -s.get_bone_global_pose(_cuisses[i]).basis.z
		_np[i].transform = Transform3D(Basis.IDENTITY, genou.origin + vers.normalized() * 0.6)
		_nc[i].transform = Transform3D(Basis.IDENTITY, _buts[i])


## Deux rayons au maximum. Le cache mémorise un plan du monde, pas une
## hauteur relative qui monterait avec le corps entre deux évaluations.
func _sonder(i: int, monde: Transform3D, ici: Vector3, doux: float) -> void:
	if chercher_sol and sonder and (_point[i]==Vector3.INF or (_tour+i)%pas_sonde==0):
		_rayon.global_position = Vector3(ici.x,monde.origin.y+0.58,ici.z)
		_rayon.force_raycast_update()
		_marche[i] = false
		_normale[i] = Vector3.UP
		_point[i] = Vector3.INF
		if _rayon.is_colliding():
			var q := _rayon.get_collision_point()
			var n := _rayon.get_collision_normal()
			var dessus := _marches.dessus(q)
			if dessus != -INF:
				q.y = dessus
				_marche[i] = true
				_bord[i] = _marches.decalage
			elif n.y>0.6:
				_normale[i] = Vector3.UP.slerp(n,minf(1,deg_to_rad(20)/maxf(0.001,acos(clampf(n.y,-1,1)))))
			_point[i] = q
	var h := 0.0
	if _point[i]!=Vector3.INF:
		var n := _normale[i]
		var y := _point[i].y - (ici-_point[i]).dot(Vector3(n.x,0,n.z))/n.y
		h = clampf(y-monde.origin.y,-0.43,0.43)
	_sol[i] = h
	_haut[i] = h if _pose[i] or absf(h-_haut[i])<0.04 else lerpf(_haut[i],h,doux)
	_pente[i] = _pente[i].lerp(_normale[i],doux).normalized()
