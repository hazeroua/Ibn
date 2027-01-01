extends SkeletonModifier3D
## Les paumes rejoignent leur appui après le mouvement du dos.
const Bras := preload("res://foule/gestes/bras.gd")
var bras: Array[Bras] = []
var doigts := Vector2i.ZERO
var genoux := Vector2i.ZERO
var phalanges := PackedInt32Array()
var courbures: Array[Quaternion] = []
var appui: Array[Basis] = [Basis.IDENTITY,Basis.IDENTITY]
var tronc: int
var dos: int
var cuisse: int
var yeux := Vector2i.ZERO
var regard := Vector3.ZERO
var role: int
var inclinaison := 0.
var fatigue := 0.
var froid := 0.
var temps := 0.
var objet: Node3D
var erreur := 0.
var contacts := PackedVector3Array([Vector3.ZERO,Vector3.ZERO])
var cibles := PackedVector3Array([Vector3.ZERO,Vector3.ZERO])

func installer(c: CorpsAnime,indice: int,accessoire: Node3D) -> void:
	role = indice
	objet = accessoire
	var s := c.squelette
	for i in 2:
		var cote := "G" if i==0 else "D"
		var main := Bras.new()
		main.reperer(s,i*2-1)
		main.equiper(&"livre" if _prise(i) else &"")
		if _prise(i):
			# La poignée est plus large que le bâton. Desserrer la prise
			# entre les deux poses de la fabrique, une fois à l'habillage.
			for nom: String in ["pouce","index","majeur","annulaire","auriculaire"]:
				for j in 3:
					var os := s.find_bone(nom+str(j+1)+cote)
					phalanges.append(os)
					courbures.append(s.get_bone_pose_rotation(os))
			if role==2:
				main.equiper(&"baton")
				for j in range(15*i,15*(i+1)):
					courbures[j] = courbures[j].slerp(s.get_bone_pose_rotation(phalanges[j]),.39)
		bras.append(main)
		doigts[i] = s.find_bone("majeur1"+cote)
		genoux[i] = s.find_bone("tibia"+cote)
		yeux[i] = s.find_bone("oeil"+cote)
	tronc = s.get_bone_parent(bras[0].epaule)
	cuisse = s.get_bone_parent(genoux[1])
	dos = s.find_bone("ventre")
	preload("res://recit/prise.gd").attacher(s,self)
	s.skeleton_updated.connect(_relever)

func _prise(i: int) -> bool:
	return role==2 or (role==0 and i==0)

func _relever() -> void:
	if not is_inside_tree(): return
	var s := get_skeleton()
	regard = s.to_global((s.get_bone_global_pose(yeux.x).origin+s.get_bone_global_pose(yeux.y).origin)*.5)
	var chair := s.get_node(^"Chair") as MeshInstance3D
	preload("res://recit/serment.gd").voix_basse(chair)
	# Le même pli déplace la peau et le bord visible de la cornée.
	# La fabrique le recalcule après chaque mouvement des yeux.
	var pli: Variant = chair.get_instance_shader_parameter(&"paupiere")
	if pli is Vector4:
		var yeux_lourds: Vector4 = pli
		yeux_lourds.w = lerpf(yeux_lourds.w,1.,.18 if role==0 else .125)
		chair.set_instance_shader_parameter(&"paupiere",yeux_lourds)

func _process_modification_with_delta(_dt: float) -> void:
	var s := get_skeleton()
	var t := temps+role*2.7
	var respiration := .012*sin(t*1.72)+.005*sin(t*2.28)
	var mouvement := .011*sin(t*.71)+froid*.015*sin(t*27.)
	var cote := .033+.16*inclinaison if role==0 else -.022*fatigue
	s.set_bone_pose_rotation(dos,s.get_bone_pose_rotation(dos)*Quaternion.from_euler(Vector3(respiration-inclinaison-.06*fatigue+(.11 if role==1 else 0.),mouvement,cote)))
	for j in phalanges.size(): s.set_bone_pose_rotation(phalanges[j],courbures[j])
	# Jambe droite moins repliée, main droite calée sur le genou.
	if role==0:
		s.set_bone_pose_rotation(cuisse,Quaternion(Vector3.BACK,.056)*s.get_bone_pose_rotation(cuisse))
	var torse := s.get_bone_global_pose(tronc)
	var inverse := torse.affine_inverse()
	erreur = 0.
	for i in 2:
		var main := bras[i]
		var cible: Vector3
		var point: Vector3
		if _prise(i):
			var niveau := .135 if role==0 else (.963 if i==0 else 1.078)
			cible = s.to_local(objet.to_global(Vector3.UP*niveau))
			if role==2:
				cible -= Vector3(.031,0,.035) if i==0 else Vector3(-.028,0,.032)
			main.porter(&"livre",inverse*cible-main.ancre(&"livre"))
			# Une fois la prise établie, le coude suit le poids du dos,
			# mais le poignet conserve l'orientation de l'objet.
			var poing := s.get_bone_global_pose(main.main)
			var prise := main.attache().origin-poing.origin
			if appui[i]==Basis.IDENTITY: appui[i] = poing.basis.orthonormalized()
			var pivot := cible-appui[i]*(poing.basis.inverse()*prise)
			main.porter(&"livre",inverse*(pivot+prise)-main.ancre(&"livre"))
			var avant := s.get_bone_global_pose(main.avant).basis.orthonormalized()
			s.set_bone_pose_rotation(main.main,(avant.inverse()*appui[i]).get_rotation_quaternion())
			point = main.attache().origin
		else:
			var genou := s.get_bone_global_pose(genoux[i]).origin
			# La manche s'arrête au poignet. Aligner la naissance du majeur
			# plutôt que le pivot de la main sur le pli au-dessus du genou.
			cible = genou+Vector3(-main.cote*.029,.128 if role==0 else (.126 if i==0 else .1265),.036)
			var pose := Basis(Vector3.UP,.27*main.cote)*Basis(Vector3.BACK,main.cote*1.44)*Basis(Vector3.RIGHT,1.51)
			var poignet := cible-pose*s.get_bone_rest(doigts[i]).origin
			main.porter(&"",inverse*poignet-main.ancre(&""))
			var correction := main.attache().origin-s.get_bone_global_pose(main.main).origin
			main.porter(&"",inverse*(poignet+correction)-main.ancre(&""))
			var parent := s.get_bone_global_pose(main.avant).basis.orthonormalized()
			s.set_bone_pose_rotation(main.main,(parent.inverse()*pose).get_rotation_quaternion())
			point = s.get_bone_global_pose(doigts[i]).origin
		contacts[i] = s.to_global(point)
		cibles[i] = s.to_global(cible)
		erreur = maxf(erreur,contacts[i].distance_to(cibles[i]))
