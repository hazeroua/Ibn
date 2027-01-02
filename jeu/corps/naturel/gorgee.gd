extends RefCounted
## Le film lève le bras, la dernière visée amène le bord du gobelet aux
## lèvres de chaque silhouette. Un récipient plein reste droit tant que
## l'on ne boit pas : le poignet s'en charge, dans ses limites.
const Limites := preload("res://corps/naturel/limites.gd")
const TETE := 5
const LEVRE := Vector3(0.,1.567,-.116)
const RAYON := .061
const BORD := .059
const TAILLE := Vector3(.56,1.08,.56)

static func levee(t: float) -> float:
	return smoothstep(1.2,2.1,t)*smoothstep(3.9,3.1,t)

static func penchee(t: float) -> float:
	return .92*smoothstep(2.05,2.5,t)*smoothstep(3.2,2.85,t)

static func levre(s: Skeleton3D) -> Vector3:
	return s.get_bone_global_pose(TETE)*(s.get_bone_global_rest(TETE).affine_inverse()*LEVRE)

## Le point du bord posé contre la lèvre, lu sur le gobelet affiché.
static func bord(s: Skeleton3D,objet: Node3D) -> Vector3:
	var b := s.global_basis.inverse().orthonormalized()*objet.global_basis
	var haut := b.y.normalized()
	var vers := s.get_bone_global_pose(TETE).basis.z
	vers=(vers-haut*vers.dot(haut)).normalized()
	return s.to_local(objet.global_position)+b.y*BORD+vers*b.x.length()*RAYON

static func placer(p: PassantFoule) -> void:
	var s := p.corps.squelette
	var prise := p.geste.fixe
	var solo := p.lien.solo
	var t := 0. if solo.marche() else solo.temps
	var vise := levee(t)
	var angle := penchee(t)
	if angle>0.:
		s.set_bone_pose_rotation(TETE,s.get_bone_pose_rotation(TETE)*Quaternion(Vector3.RIGHT,.22*angle))
	var vers := (s.get_bone_global_pose(TETE).basis.z*Vector3(1.,0.,1.)).normalized()
	var axe := Vector3.UP*cos(angle)+vers*sin(angle)
	var main := s.get_bone_global_pose(prise.main)
	var tenu := main.basis.orthonormalized()*Basis(Vector3.RIGHT,-.54)
	var voulu := Basis(Quaternion(tenu.y,axe))*main.basis.orthonormalized()
	_poignet(s,prise,voulu)
	if vise>0.:
		var plat := (vers-axe*vers.dot(axe)).normalized()
		var but := (main*prise.centre).lerp(levre(s)-plat*RAYON*TAILLE.x-axe*BORD*TAILLE.y,vise)
		# Le poignet arrive en butée : chaque passe rattrape ce qu'il refuse.
		for passe in 4:
			main=s.get_bone_global_pose(prise.main)
			_bras(s,prise,but-main.basis*prise.centre)
			_poignet(s,prise,voulu)
	main=s.get_bone_global_pose(prise.main)
	tenu=main.basis.orthonormalized()*Basis(Vector3.RIGHT,-.54)
	var b := Basis(Quaternion(tenu.y,axe))*tenu
	p.geste._objet.transform=Transform3D(b.scaled_local(TAILLE),main*prise.centre)

static func _poignet(s: Skeleton3D,prise: Object,voulu: Basis) -> void:
	var parent := s.get_bone_global_pose(prise.avant).basis.orthonormalized()
	var q := Limites.poignet((parent.inverse()*voulu).get_rotation_quaternion(),-prise.cote)
	s.set_bone_pose_rotation(prise.main,q)
	s.set_bone_pose_rotation(prise.avant+1,Quaternion.IDENTITY.slerp(Quaternion(0,q.y,0,q.w).normalized(),.58))

## Deux os : le coude donne la distance, l'épaule la direction.
static func _bras(s: Skeleton3D,prise: Object,but: Vector3) -> void:
	var haut := s.get_bone_global_pose(prise.bras)
	var a := s.get_bone_pose_position(prise.avant)
	var w := s.get_bone_pose_position(prise.main)
	var d := minf(haut.origin.distance_to(but),a.length()+w.length()-.008)
	var pli := acos(clampf((d*d-a.length_squared()-w.length_squared())/(2.*a.y*w.y),-1.,1.))
	s.set_bone_pose_rotation(prise.avant,Quaternion(Vector3.RIGHT,clampf(pli,.09,deg_to_rad(138.))))
	var main := s.get_bone_global_pose(prise.main).origin
	var tour := Quaternion((main-haut.origin).normalized(),(but-haut.origin).normalized())
	var parent := s.get_bone_global_pose(s.get_bone_parent(prise.bras)).basis.get_rotation_quaternion()
	s.set_bone_pose_rotation(prise.bras,parent.inverse()*tour*haut.basis.get_rotation_quaternion())
