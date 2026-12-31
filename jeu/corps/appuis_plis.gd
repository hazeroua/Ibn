extends SkeletonModifier3D
## Les paumes reposent sur le patron au-dessus de la cuisse. Cette pose
## précède les gestes dirigés (échange, serment) qui peuvent lever un bras.
var _bras := PackedInt32Array()
var _avant := PackedInt32Array()
var _main := PackedInt32Array()
var temoin := false
var _pied := PackedInt32Array()
var _genou := PackedInt32Array()
var _bassin := 0
var priere := false
var _calage: Vector3
# Hauteur du poignet, en mm au-dessus du genou. Mesurée avec les doigts
# et le tombé de chaque coupe par controle_plis (tailleur, siège, talons).
const APPUIS := {
	&"heros": Vector3(125,147,177), &"ancien": Vector3(104,144,159),
	&"apprenti": Vector3(108,143,164), &"boulanger": Vector3(99,140,158),
	&"fillette": Vector3(99,141,152), &"forgeron": Vector3(98,140,155),
	&"garcon": Vector3(105,142,160), &"lettre": Vector3(99,142,151),
	&"marchand": Vector3(95,140,154), &"mere": Vector3(93,125,142),
	&"paysan": Vector3(103,143,160), &"porteur": Vector3(98,140,150),
	&"porteuse": Vector3(99,141,152), &"tisseuse": Vector3(92,132,145),
}

var _legere: MeshInstance3D
var _droite: ArrayMesh
var _pliee: ArrayMesh

func secours(m: MeshInstance3D) -> void:
	_legere = m
	_droite = m.mesh
	_pliee = preload("res://corps/indices_plis.gd").leger(_droite)

func posture(etat: StringName) -> void:
	priere = etat==&"priere"
	active = priere or etat==&"assis" or etat==&"assis_siege"
	if _legere:
		_legere.mesh = _pliee if active or etat==&"en_selle" else _droite
		if etat==&"assis":
			_legere.mesh = preload("res://corps/tailleur.gd").preparer(_pliee,true)

func installer(s: Skeleton3D, profil: StringName) -> void:
	_calage = APPUIS.get(profil,APPUIS[&"heros"])*.001
	_bassin = s.find_bone("bassin")
	for c: String in ["G","D"]:
		_bras.append(s.find_bone("bras"+c))
		_avant.append(s.find_bone("avantBras"+c))
		_main.append(s.find_bone("main"+c))
		_genou.append(s.find_bone("tibia"+c))
		_pied.append(s.find_bone("pied"+c))
	active = false
	s.add_child(self)

func _process_modification_with_delta(_dt: float) -> void:
	poser(get_skeleton())

func _orienter(s: Skeleton3D, os: int, rotation: Basis, poids: float) -> void:
	var parent := s.get_bone_global_pose(s.get_bone_parent(os)).basis
	var local := (parent.inverse()*rotation).orthonormalized().get_rotation_quaternion()
	s.set_bone_pose_rotation(os,s.get_bone_pose_rotation(os).slerp(local,poids))

# En tailleur, ouvrir la cuisse autour de l'axe hanche-cheville.
# La longueur des deux os et le point d'appui du pied restent fixes.
func _ouvrir(s: Skeleton3D, i: int, cible: float, poids: float) -> void:
	var cuisse := s.get_bone_parent(_genou[i])
	var h := s.get_bone_global_pose(cuisse)
	var g := s.get_bone_global_pose(_genou[i]).origin
	var p := s.get_bone_global_pose(_pied[i])
	var axe := (p.origin-h.origin).normalized()
	var vitesse := axe.cross(g-h.origin).y
	if absf(vitesse)<.2:
		return
	var angle := clampf((cible-g.y)/vitesse,-.11,.11)
	_orienter(s,cuisse,Basis(axe,angle)*h.basis,poids)
	_orienter(s,_pied[i],p.basis,1.0)

func poser(s: Skeleton3D) -> void:
	var b := s.get_bone_global_pose(_bassin).origin
	var part := 1.0-smoothstep(.625,.78,b.y)
	if priere:
		part = 1.0-smoothstep(.25,.33,b.y)
	if part<=0:
		return
	for i in 2:
		var cote := -1.0 if i==0 else 1.0
		var assis := 0.0 if priere or temoin else (1.0-smoothstep(.15,.22,b.y))
		if assis>0.0:
			_ouvrir(s,i,b.y+.065+cote*.005,assis)
		var genou := s.get_bone_global_pose(_genou[i]).origin
		var large := smoothstep(.19,.255,absf(genou.x))
		var but := genou+Vector3(-cote*.012,lerpf(_calage.y,_calage.x,large),.118)
		if assis>0.0:
			but += Vector3(-cote*.018,-.020+cote*.002,.002)*assis
		if priere:
			but = genou+Vector3(-cote*.018,_calage.z,.165)
		var a := s.get_bone_global_pose(_bras[i])
		var axe := (but-a.origin).normalized()
		var haut := s.get_bone_rest(_avant[i]).origin.length()
		var bas := s.get_bone_rest(_main[i]).origin.length()
		var l := clampf(but.distance_to(a.origin),absf(haut-bas)+.001,haut+bas-.001)
		var plan := Vector3(cote*.49,-.62,1).slide(axe).normalized()
		var x := (l*l+haut*haut-bas*bas)/(2*l)
		var pli := a.origin+axe*x+plan*sqrt(maxf(0,haut*haut-x*x))
		var direction := (pli-a.origin).normalized()
		var rot := Basis(Quaternion(-a.basis.y.normalized(),direction))*a.basis
		_orienter(s,_bras[i],rot,part)
		var coude := s.get_bone_global_pose(_avant[i])
		var vers := (but-coude.origin).normalized()
		rot = Basis(Quaternion(-coude.basis.y.normalized(),vers))*coude.basis
		_orienter(s,_avant[i],rot,part)
		var y := Vector3(cote*.22,-.216,1.0).normalized()
		var z := (Vector3.UP*cote).cross(y).normalized()
		_orienter(s,_main[i],Basis(y.cross(z),y,z),part)
