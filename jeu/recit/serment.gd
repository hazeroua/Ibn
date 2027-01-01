extends SkeletonModifier3D
## Deux appuis indépendants sur les genoux. L'ami n'avance que sa main intérieure.
const Bras := preload("res://foule/gestes/bras.gd")
var gauche := Bras.new()
var droite := Bras.new()
var ami := false
var tendre := false
var poids := 0.0
var cible := Vector3.ZERO
var acteur: Node3D
var visage: MeshInstance3D
var ouverture := 0.0
var paume := Vector3.ZERO
var jointure := 0

func installer(c: CorpsAnime, compagnon: bool) -> void:
	acteur = c.get_parent()
	ami = compagnon
	var s := c.squelette
	visage = s.get_node(^"Chair")
	active = false
	preload("res://recit/prise.gd").attacher(s,self)
	gauche.reperer(s,-1)
	droite.reperer(s,1)
	jointure = s.find_bone("majeur1D" if ami else "majeur1G")
	gauche.equiper(&"")
	droite.equiper(&"")
	s.skeleton_updated.connect(_voix_basse)

func _voix_basse() -> void:
	if not active:
		return
	ouverture = voix_basse(visage)

static func voix_basse(chair: MeshInstance3D) -> float:
	var valeur: Variant = chair.get_instance_shader_parameter(&"mimique")
	if valeur is Vector4:
		var jeu: Vector4 = valeur
		jeu.x = minf(.32,jeu.x*.36)
		jeu.y = minf(.17,jeu.y*.36)
		chair.set_instance_shader_parameter(&"mimique",jeu)
		return jeu.x
	return 0.0

func _process_modification_with_delta(delta: float) -> void:
	var s := get_skeleton()
	var torse := (s.global_transform*s.get_bone_global_pose(s.get_bone_parent(droite.epaule))).affine_inverse()
	var g := cible
	var d := acteur.to_global(Vector3(.247,.312,-.285))
	if ami:
		poids = move_toward(poids,1 if tendre else 0,delta*1.52)
		var t := smoothstep(0,1,poids)
		# Épaisseur des deux mains mesurée sur la peau déformée.
		d = d.lerp(cible+Vector3.UP*.06615,t)+Vector3.UP*(.40*t*(1-t))
		g = acteur.to_global(Vector3(-.273,.29,-.265))
	else:
		d = acteur.to_global(Vector3(.252,.302,-.281))
	gauche.porter(&"",torse*g-gauche.ancre(&""))
	droite.porter(&"",torse*d-droite.ancre(&""))
	# La pince du marchand est décalée vers le pouce. Pour le pacte, aligner
	# les paumes sur les bases des majeurs, sans amener les coudes au centre.
	var bras := droite if ami else gauche
	var but := d if ami else g
	var lacet := acteur.rotation.y + (lerpf(-.1,-.78,smoothstep(0,1,poids)) if ami else .025)
	var main := Basis(Vector3.UP,lacet)*Basis(Vector3.RIGHT,1.52)
	var poignet := s.to_global(s.get_bone_global_pose(bras.main).origin)
	var centre := poignet + main*(s.get_bone_rest(jointure).origin*.9*s.global_basis.get_scale().y)
	var corrige := s.to_global(bras.attache().origin) + but-centre
	bras.porter(&"",torse*corrige-bras.ancre(&""))
	var parent := (s.global_basis*s.get_bone_global_pose(bras.avant).basis).orthonormalized()
	s.set_bone_pose_rotation(bras.main,(parent.inverse()*main).get_rotation_quaternion())
	paume = s.to_global(s.get_bone_global_pose(bras.main).origin.lerp(s.get_bone_global_pose(jointure).origin,.9))
