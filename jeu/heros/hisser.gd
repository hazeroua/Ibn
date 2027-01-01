extends SkeletonModifier3D
## Après les pieds de marche, avant la lecture des os par le drapé.
## Le poids suit le bassin. Les deux paumes, puis un pied et l'autre,
## restent dans le repère du bord pendant que la capsule passe au-dessus.
const U := Vector3.UP
const PAUME := Vector3(0,-.085,0)
const SEMELLE := Vector3(0,-.085,-.095)
var _g: RefCounted
var _os := PackedInt32Array()
var _long := PackedFloat32Array()
var _bassin: int
var _ventre: int
var _torse: int
var _cou: int
var ourlet: Ourlet

# Une fois le tissu retombé selon les jambes, éloigner ses guides de
# l'arête avant de les soulever, genou gauche en tête.
class Ourlet extends SkeletonModifier3D:
	var geste: RefCounted
	var guides := PackedInt32Array()
	var cape := PackedInt32Array()
	var buste: int
	func _process_modification_with_delta(_dt: float) -> void:
		var s := get_skeleton()
		var t: float = geste.phase
		var poids := smoothstep(.19,.37,t)*(1.-smoothstep(.85,.99,t))
		var bord := Transform3D(Basis.looking_at(geste.avant,Vector3.UP),geste.bord)
		var vers := s.global_transform.affine_inverse()*bord
		var inverse := vers.affine_inverse()
		for i in guides.size():
			var os := guides[i]
			var tr := s.get_bone_global_pose(os)
			var p := inverse*tr.origin
			var retard := .048*int(i%4>=2)+.052*int(i>=4)
			var leve := smoothstep(.48+retard,.68+retard,t)
			var contre := 1.-smoothstep(.65+retard,.75+retard,t)
			var a := p
			a.y = lerpf(p.y,maxf(p.y,.139 if i%2 else .21),leve)
			a.z = lerpf(p.z,maxf(p.z,.08),contre*(1.-smoothstep(.01,.18,a.y)))
			tr.origin = vers*p.lerp(a,poids)
			s.set_bone_global_pose(os,tr)
		# Au-dessus du mur le coude est devant la poitrine et ne doit
		# plus soulever la cape à la place des épaules.
		if cape.size()!=6: return
		var torse := s.get_bone_global_pose(buste)*s.get_bone_global_rest(buste).affine_inverse()
		var appui := smoothstep(.08,.27,t)*(1.-smoothstep(.82,.99,t))
		for k in 2:
			var haut := cape[k*3]
			var epaule := s.get_bone_global_pose(haut)
			var dos := s.get_bone_global_pose(cape[k*3+1])
			var bas := s.get_bone_global_pose(cape[k*3+2])
			var ancre := torse*s.get_bone_global_rest(haut).origin
			epaule.origin = epaule.origin.lerp(ancre+vers.basis*Vector3(0,.034,.045),appui)
			var pan := inverse*bas.origin
			pan.z += .074*appui
			pan.y = lerpf(pan.y,maxf(.318,pan.y),smoothstep(.72,.87,t)*appui)
			bas.origin = vers*pan
			s.set_bone_global_pose(haut,epaule)
			s.set_bone_global_pose(cape[k*3+1],dos)
			s.set_bone_global_pose(cape[k*3+2],bas)


func installer(c: CorpsAnime, geste: RefCounted) -> void:
	_g = geste
	var s := c.squelette
	_bassin = s.find_bone("bassin")
	_ventre = s.find_bone("ventre")
	_torse = s.find_bone("torse")
	_cou = s.find_bone("cou")
	for nom: String in ["piedG","piedD","mainG","mainD"]:
		var bout := s.find_bone(nom)
		var pli := s.get_bone_parent(bout)
		_os.append(s.get_bone_parent(pli))
		_os.append(pli)
		_os.append(bout)
		_long.append(s.get_bone_rest(pli).origin.length())
		_long.append(s.get_bone_rest(bout).origin.length())
	s.add_child(self)
	if c._drape: s.move_child(self,c._drape.get_index())
	ourlet = Ourlet.new()
	ourlet.geste = geste
	ourlet.active = false
	for i in 8:
		var os := s.find_bone("pan_%d"%i)
		if os>=0: ourlet.guides.append(os)
	ourlet.buste = _torse
	for i in 6:
		var os := s.find_bone("laine_%d"%i)
		if os>=0: ourlet.cape.append(os)
	s.add_child(ourlet)

func _process_modification_with_delta(_dt: float) -> void:
	var s := get_skeleton()
	var t: float = _g.phase
	var hauteur: float = _g.hauteur
	var repere := Transform3D(Basis.looking_at(_g.avant,U),_g.bord)
	var vers := s.global_transform.affine_inverse()*repere
	var base := vers.basis.orthonormalized()
	var ici: Vector3 = repere.affine_inverse()*_g.origine
	var fin: Vector3 = repere.affine_inverse()*_g.arrivee
	var haut := smoothstep(.62,1.56,hauteur)
	var prise := smoothstep(.082,.27,t)
	var traction := smoothstep(.26,.65,t)
	var passage := smoothstep(.51,.89,t)
	var debout := smoothstep(.74,.988,t)
	var penche := (.25+.73*(1.-haut))*smoothstep(.0,.21,t)
	penche = lerpf(penche,1.17,smoothstep(.33,.63,t))*(1.-debout)
	var y := .917-hauteur-.118*smoothstep(.0,.088,t)
	y = lerpf(y,minf(.18,maxf(-.835,.79-hauteur)),prise)
	y = lerpf(y,.32,traction)+.13*passage+.461*debout
	var z := lerpf(ici.z,.363,prise)-.134*traction
	z = lerpf(z,fin.z,passage)
	var x := ici.x*(1.-prise)-.072*sin(PI*passage)
	var hanche := Vector3(x,y,z)
	var torsion := .18*sin(PI*traction)-.17*sin(PI*passage)
	s.set_bone_pose_position(_bassin,vers*hanche)
	s.set_bone_pose_rotation(_bassin,(base*Basis.from_euler(Vector3(-.57*penche,torsion,.075*sin(PI*passage)))).get_rotation_quaternion())
	s.set_bone_pose_rotation(_ventre,Quaternion(Vector3.RIGHT,-.24*penche))
	s.set_bone_pose_rotation(_torse,Quaternion.from_euler(Vector3(-.19*penche,-torsion*.83,0)))
	s.set_bone_pose_rotation(_cou,Quaternion(Vector3.RIGHT,.49*penche))
	for i in 2:
		var cote := -1. if i==0 else 1.
		# La main du côté du genou se libère la première.
		var quitte := smoothstep(.56+.064*i,.85+.064*i,t)
		var cible := Vector3(.17*cote,.02,-.058)
		var poignet := Basis(U*cote,Vector3.BACK,Vector3.RIGHT*cote)
		cible = cible.lerp(hanche+Vector3(.32*cote,-.05,-.27),quitte)
		cible.y += .157*sin(PI*quitte)
		poignet = poignet.slerp(Basis.from_euler(Vector3(.58,.0,.13*cote)),quitte)
		# Décrire un arc devant le buste. Une simple interpolation des
		# rotations écarterait les coudes avant que la main atteigne le mur.
		var leve := smoothstep(.025+.017*i,.25+.012*i,t)
		var elan := hanche+Vector3(.228*cote,-.032,-.064)
		cible = elan.lerp(cible,leve)
		cible.y += .103*sin(PI*leve)
		cible.z -= .082*sin(PI*leve)
		poignet = Basis.IDENTITY.slerp(poignet,leve)
		var main := base*poignet
		_plier(s,i+2,vers*cible-main*PAUME,base*Vector3(lerpf(.18,.48,leve)*cote,-.55,.65),main)
		# Un pied pousse sur la face. L'autre passe sur le dessus,
		# prend la charge et laisse remonter la jambe restée en bas.
		var pousse := smoothstep(.13+.082*i,.36+.084*i,t)
		var genou := smoothstep(.402+.166*i,.637+.155*i,t)
		var sur_bord := smoothstep(.613+.153*i,.744+.137*i,t)
		var pied := ici+Vector3(.107*cote,0,.048*i)
		# Garder la pointe immobile sur le mur pendant la poussée.
		var cran := lerpf(-hauteur,-1.03 if i==0 else -.54,haut)
		var mur := Vector3(.144*cote,cran,.096)
		pied = pied.lerp(mur,pousse)
		pied.y = lerpf(pied.y,.018,genou)+.107*sin(PI*sur_bord)
		pied.z += .17*sin(PI*genou)
		pied.z = lerpf(pied.z,fin.z-.036+.053*i,sur_bord)
		pied.x = lerpf(pied.x,cote*.118,genou)
		var angle := -.68*pousse*(1.-sur_bord)
		var botte := base*Basis.from_euler(Vector3(angle,-.23*cote,0))
		var flanc := pousse*(1.-sur_bord)
		var pole := Vector3(cote*(.31+.88*flanc),.25*genou,-1.+.87*flanc)
		_plier(s,i,vers*pied-botte*SEMELLE,base*pole,botte)

func _plier(s: Skeleton3D, i: int, cible: Vector3, pole: Vector3, bout: Basis) -> void:
	var haut := _os[i*3]
	var milieu := _os[i*3+1]
	var axe := cible-s.get_bone_global_pose(haut).origin
	var a := _long[2*i]
	var b := _long[2*i+1]
	var d := clampf(axe.length(),absf(a-b)+.002,a+b-.002)
	axe = axe.normalized()
	var x := (a*a-b*b+d*d)/(2.*d)
	var premier := axe*x+pole.slide(axe).normalized()*sqrt(maxf(0.,a*a-x*x))
	var parent := s.get_bone_global_pose(s.get_bone_parent(haut)).basis.get_rotation_quaternion()
	var q := _orienter(s,haut,premier,parent)
	var r := _orienter(s,milieu,axe*d-premier,q)
	s.set_bone_pose_rotation(_os[i*3+2],r.inverse()*bout.get_rotation_quaternion())

func _orienter(s: Skeleton3D, i: int, vers: Vector3, parent: Quaternion) -> Quaternion:
	var monde := parent*s.get_bone_pose_rotation(i)
	var but := Quaternion(monde*Vector3.DOWN,vers.normalized())*monde
	s.set_bone_pose_rotation(i,parent.inverse()*but)
	return but
