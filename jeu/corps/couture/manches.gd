extends SkeletonModifier3D
## Le poids des manches. Le bas de manche n'est plus collé à l'avant-bras :
## il repose dessus et son trop-plein pend dessous. Un ressort amorti le fait
## suivre avec retard, et il glisse vers le coude quand la main monte.
## Deux os par bras : le premier oriente et aplatit l'ouverture dans le sens
## de la pesanteur, le second rend au tissu son droit-fil.
const PREMIER := 83
const AISANCE := .052
const RAIDEUR := 118.
const FREIN := 9.2
var _pend := [Vector3.ZERO,Vector3.ZERO]
var _vite := [Vector3.ZERO,Vector3.ZERO]
var _monte := PackedFloat32Array([0.,0.])
var _poignet := [Vector3.INF,Vector3.INF]

static func installer(s: Skeleton3D,liens: Skin,neuf: bool) -> void:
	for cote in 2:
		var coude := 10+24*cote
		var t := s.get_bone_global_rest(coude)
		for i in 2:
			var j := s.add_bone("manche%s%d"%["G" if cote==0 else "D",i])
			s.set_bone_parent(j,coude if i==0 else j-1)
			s.set_bone_rest(j,Transform3D.IDENTITY)
			s.reset_bone_pose(j)
			# Les deux sont liés : rang dans la peau et rang d'os restent égaux.
			if neuf: liens.add_bind(j,t.affine_inverse())

func _process_modification_with_delta(dt: float) -> void:
	var s := get_skeleton()
	var pas := minf(dt,.05)
	var monde := s.global_transform
	for cote in 2:
		var os := s.get_bone_global_pose(10+24*cote)
		var poignet := s.get_bone_global_pose(12+24*cote).origin
		var axe := (poignet-os.origin).normalized()
		# Le vent relatif : la main part, le tissu reste un instant.
		var ici := monde*poignet
		var traine := Vector3.ZERO
		if Vector3(_poignet[cote]).is_finite() and dt>.0001:
			traine=monde.basis.inverse()*((Vector3(_poignet[cote])-ici)/dt)*monde.basis.get_scale().x
			if traine.length_squared()>36.: traine=Vector3.ZERO
		_poignet[cote]=ici
		var g := Vector3.DOWN+traine*.17
		var but := (g-axe*g.dot(axe)).limit_length(1.25)
		var x: Vector3=_pend[cote]
		var v: Vector3=_vite[cote]
		var reste := pas
		while reste>.0001:
			var h := minf(reste,.0125)
			v+=((but-x)*RAIDEUR-v*FREIN)*h
			x+=v*h
			reste-=h
		x-=axe*x.dot(axe)
		_pend[cote]=x
		_vite[cote]=v
		_monte[cote]=lerpf(_monte[cote],smoothstep(-.15,.85,axe.y),1.-exp(-6.5*pas))
		var force := x.length()
		var bras := s.get_bone_pose_position(12+24*cote).length()
		# Repère de l'ouverture : y vers le coude, z vers le bas.
		var bas := x/force if force>.02 else os.basis.z
		bas=(bas-axe*bas.dot(axe)).normalized()
		var repere := Basis(bas.cross(axe),-axe,bas)
		var local := os.basis.orthonormalized().inverse()*repere
		var pente := atan(force*AISANCE/bras)
		var tourne := Quaternion(repere.x,pente*signf(repere.x.dot(axe.cross(bas))))
		var poids := minf(force,1.)
		# Pendue, l'ouverture s'allonge et se pince. Bras ballant, elle se ferme.
		var echelle := Vector3(lerpf(.80,.66,poids),1.-.28*_monte[cote],lerpf(.80,1.04,poids))
		var k := PREMIER+2*cote
		var monte := Basis(tourne)*repere
		s.set_bone_pose_rotation(k,(os.basis.orthonormalized().inverse()*monte).get_rotation_quaternion())
		s.set_bone_pose_scale(k,echelle)
		s.set_bone_pose_rotation(k+1,local.inverse().get_rotation_quaternion())
