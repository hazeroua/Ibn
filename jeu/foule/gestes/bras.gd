extends RefCounted
## Solution locale au thorax. Le repos est résolu une seule fois.
const Style := preload("res://foule/gestes/maintien.gd")
var s: Skeleton3D
var cote: float
var main: int
var epaule: int
var bras: int
var avant: int
var radius: int
var origine: Vector3
var axe_bras: Quaternion
var axe_avant: Quaternion
var a: float
var b: float
var repos: Vector3
var paume: Quaternion
var clavicule: Quaternion
var haut: Quaternion
var bas: Quaternion
var poignet: Quaternion
var torsion: Quaternion
var _doigts := PackedInt32Array()
var _pli: float
var mobile := false

func reperer(squelette: Skeleton3D, sens: int) -> void:
	s = squelette
	cote = sens
	var suffixe := "D" if sens > 0 else "G"
	epaule = s.find_bone("epaule" + suffixe)
	bras = s.find_bone("bras" + suffixe)
	avant = s.find_bone("avantBras" + suffixe)
	radius = s.find_bone("radius" + suffixe)
	main = s.find_bone("main" + suffixe)
	a = s.get_bone_rest(avant).origin.length()
	b = s.get_bone_rest(main).origin.length()
	axe_bras = Quaternion(s.get_bone_rest(avant).origin.normalized(),Vector3.DOWN)
	axe_avant = Quaternion(s.get_bone_rest(main).origin.normalized(),Vector3.DOWN)
	for doigt: String in ["index","majeur","annulaire","auriculaire"]:
		for i in 3:
			_doigts.append(s.find_bone(doigt + str(i+1) + suffixe))

func preparer(style: Style, pose: int, accessoire: StringName) -> void:
	clavicule = Quaternion(Vector3.BACK, style.epaule * style.cote)
	origine = s.get_bone_rest(epaule).origin + clavicule * s.get_bone_rest(bras).origin
	var direction: Vector3 = Style.DOIGTS[pose]
	var tour: float = Style.TOURS[pose] + style.poignet
	if cote == style.cote and pose <= Style.HAUT:
		# La main d’appui distingue aussi deux façons de porter le bras libre.
		var ouverture := .72 if pose <= Style.REPLI else .36
		tour += ouverture if style.libre % 2 else -ouverture
	repos = Style.POINTS[pose]
	var prise := accessoire != &""
	if prise:
		direction = Vector3(0,-.6,-.8)
		tour = style.poignet
		match accessoire:
			&"panier": repos = Vector3(.335,-.226,-.169)
			&"baton": repos = Vector3(.31,-.012,-.31)
			&"livre": repos = Vector3(.237,-.163,-.222)
			&"sacoche": repos = Vector3(.308,-.108,-.09)
			&"chapelet": repos = Vector3(.191,-.038,-.274)
			&"enfant":
				direction = Vector3(-1,.11,0)
				tour = .84
			_: repos = style.prise if style.prise != Vector3.ZERO else Vector3(.21,-.105,-.32)
	repos.x *= cote
	direction.x *= cote
	paume = Quaternion(Vector3.DOWN, direction.normalized()) * Quaternion(Vector3.UP, cote*tour)
	_pli = .88 if prise and accessoire != &"enfant" else style.pli
	resoudre(repos, paume)

func resoudre(point: Vector3, orientation: Quaternion) -> void:
	# Repousser le segment poignet-bout des doigts, y compris au raccord.
	# Le burnous descend plus large que le buste. Sur le flanc, garder
	# aussi le bout des doigts à l'extérieur de l'étoffe en balancement.
	if point.y < -0.13 and absf(point.z)<0.205 and absf(point.x)>0.18:
		var marge := smoothstep(0.205,0.07,absf(point.z))*smoothstep(-0.13,-0.24,point.y)
		var doigts := orientation*Vector3(0,-0.15,0)
		var bord := 0.334-minf(0,doigts.x*cote)
		point.x = cote*lerpf(absf(point.x),maxf(absf(point.x),bord),marge)
	point = degager(point,orientation)
	var vecteur := point - origine
	var distance := clampf(vecteur.length(), .085, a+b-.002)
	var axe := vecteur.normalized()
	var x := (a*a + distance*distance - b*b) / (2*distance)
	var pole := Vector3(.84*cote,-1,.44 if point.z < 0 else -.24).slide(axe).normalized()
	var coude := axe*x + pole*sqrt(maxf(0,a*a-x*x))
	var u := coude.normalized()
	var v := (axe*distance-coude).normalized()
	var lateral := u.cross(v).normalized()
	var q := Basis(lateral,-u,lateral.cross(-u)).get_rotation_quaternion()
	var r := Basis(lateral,-v,lateral.cross(-v)).get_rotation_quaternion()
	q *= axe_bras
	r *= axe_avant
	haut = clavicule.inverse() * q
	bas = q.inverse() * r
	poignet = r.inverse() * orientation
	torsion = Quaternion(Vector3.UP, wrapf(2*atan2(poignet.y,poignet.w),-PI,PI)*.60)

func appliquer(point: Vector3, angle: Quaternion, poids: float, balancement: float, pres: bool, ouverts: int) -> void:
	if poids > 0 or balancement != 0:
		var but := repos
		# En contournant la taille, le poignet passe à l'extérieur de la manche.
		but.z += balancement
		if poids > 0:
			but = but.lerp(point,poids)
			but.x += cote * (.27 if repos.z > .1 else .091) * sin(PI*poids)
		resoudre(but,paume.slerp(angle,poids))
		mobile = true
	elif mobile:
		resoudre(repos,paume)
		mobile = false
	poser()
	if not pres:
		return
	_fermer(ouverts,poids)

func poser() -> void:
	s.set_bone_pose_rotation(epaule,clavicule)
	s.set_bone_pose_rotation(bras,haut)
	s.set_bone_pose_rotation(avant,bas)
	s.set_bone_pose_rotation(radius,torsion)
	s.set_bone_pose_rotation(main,poignet)

func _fermer(ouverts: int, poids: float) -> void:
	for i in 4:
		var k := lerpf(_pli, .04 if i < ouverts else .92, poids) if ouverts >= 0 else _pli
		var pli := (.09 + k * .91 + .038*i) * cote
		s.set_bone_pose_rotation(_doigts[3*i],Quaternion(Vector3.BACK,-pli))
		s.set_bone_pose_rotation(_doigts[3*i+1],Quaternion(Vector3.BACK,-pli*.97))
		s.set_bone_pose_rotation(_doigts[3*i+2],Quaternion(Vector3.BACK,-pli*.47))

## Ellipse du buste habillé, avec marge pour la paume.
static func degager(v: Vector3, rotation: Quaternion) -> Vector3:
	var doigt := rotation * Vector3(0,-.157,0)
	var base := Vector2(v.x/.252,v.z/.2)
	var axe := Vector2(doigt.x/.252,doigt.z/.2)
	var court := base + axe * clampf(-base.dot(axe)/maxf(.0001,axe.length_squared()),0,1)
	var d := court.length()
	if d < 1:
		var correction := court * (1.0/maxf(.001,d)-1.0)
		v.x += .252*correction.x
		v.z += .2*correction.y
	return v

## L'origine de l'objet est entre les deux prises. Déduire le poignet
## du point au milieu des doigts repliés, dans le repère du thorax.
func saisir(centre: Vector3, pres: bool) -> void:
	var q := Quaternion(Vector3.DOWN,Vector3(-cote*0.48,-0.42,-0.77).normalized())
	var cible := centre+Vector3.RIGHT*(0.17*cote)-q*Vector3(0,-0.076,0)
	if pres or not mobile:
		resoudre(cible,q)
		mobile = true
	poser()
	if pres:
		_fermer(0,1.0)
