extends RefCounted
## Une matière de proximité commune à toutes les poses d'une même tenue.
## Les niveaux éloignés gardent le guidage des os et les plis de la coupe.
# Hauteurs d'appui mesurées en millimètres depuis le genou par outils/appuis.
# Pour chaque main, banc, tailleur, talons puis accroupi. Aucune lecture des
# sommets en jeu. Le même appui convient aux quatre portraits de la coupe.
const CONTACTS := {
	"heros":[Vector4(124,100,101,147),Vector4(124,93,101,154)],
	"ancien":[Vector4(120,97,112,144),Vector4(120,87,106,145)],
	"apprenti":[Vector4(136,115,160,147),Vector4(144,100,159,149)],
	"apprenti_atelier":[Vector4(133,123,157,145),Vector4(136,104,156,146)],
	"boulanger":[Vector4(145,122,174,204),Vector4(146,137,171,210)],
	"fillette":[Vector4(131,102,103,143),Vector4(133,93,103,145)],
	"forgeron":[Vector4(136,109,162,186),Vector4(143,131,168,189)],
	"garcon":[Vector4(129,147,155,145),Vector4(131,126,155,146)],
	"lettre":[Vector4(124,101,102,150),Vector4(124,94,102,155)],
	"marchand":[Vector4(121,108,102,153),Vector4(125,96,102,157)],
	"marchand_ville":[Vector4(123,106,105,148),Vector4(122,94,104,153)],
	"mere":[Vector4(132,112,108,155),Vector4(134,109,108,155)],
	"paysan":[Vector4(131,132,155,148),Vector4(134,116,155,150)],
	"paysan_berger":[Vector4(129,144,153,145),Vector4(130,125,153,146)],
	"porteur":[Vector4(134,137,158,154),Vector4(141,113,156,154)],
	"porteur_marche":[Vector4(146,119,175,193),Vector4(146,129,172,195)],
	"porteuse":[Vector4(121,102,101,146),Vector4(124,93,102,149)],
	"porteuse_simple":[Vector4(121,102,101,143),Vector4(122,94,102,145)],
	"tisseuse":[Vector4(126,107,102,150),Vector4(127,97,102,152)],
}

static var _proche: Shader
static var _matieres: Dictionary[Material,Material]={}
var lecteur: SkeletonModifier3D
var guides:=PackedVector4Array()
var vide: Array[PackedVector3Array]=[]
const CLES: Array[StringName]=[&"cou_haut_g",&"cou_bas_g",&"cou_haut_d",&"cou_bas_d"]

static func preparer(laine: ShaderMaterial) -> Material:
	if not _matieres.has(laine):
		if not _proche:
			_proche=Shader.new()
			_proche.code=laine.shader.code.replace("shader_type spatial;","shader_type spatial;\n#define COUCHES_COUTURE")
		var proche:=laine.duplicate(false) as ShaderMaterial
		proche.shader=_proche
		_matieres[laine]=proche
	return _matieres[laine]

func installer(p: SkeletonModifier3D) -> void:
	# La branche naturel peut aussi installer son propre lecteur sur le
	# squelette. Ici on n'utilise que son envoi des capsules, une seule fois.
	lecteur=load("res://corps/naturel/tissu.gd").new()
	lecteur.active=false
	lecteur.set(&"pans",p)
	p.add_child(lecteur)
	guides.resize(4)

func suivre(s: Skeleton3D,p: SkeletonModifier3D,habit: MeshInstance3D,invites: Array[MeshInstance3D],court: bool) -> void:
	if not p.active:
		habit.material_override=null
		return
	if habit.material_override==null and invites.is_empty(): return
	if court:
		for i in 4:
			var q:=s.get_bone_global_pose(28+24*(i/2)+i%2).origin
			guides[i]=Vector4(q.x,q.y,q.z,.100 if i%2==0 else .086)
	if habit.material_override: _poser(s,habit,court)
	for j in range(1,invites.size(),2):
		var autre:=invites[j]
		if is_instance_valid(autre) and autre.material_override and autre.is_visible_in_tree():
			_poser(s,autre,court)

func _poser(s: Skeleton3D,habit: MeshInstance3D,court: bool) -> void:
	lecteur.set(&"habit",habit)
	var au_sol:=appui_sol(lecteur.get(&"pans"))
	var ample:=bool(lecteur.get(&"manteau"))
	if au_sol: lecteur.set(&"manteau",true)
	# Le lecteur code la tangente de la main au repos dans la case du
	# rayon. En transition, conserver son rayon et l'appui vertical.
	var bords: Array=lecteur.get(&"bords")
	var flanc:=debout(s,lecteur.get(&"pans"))
	if not flanc: lecteur.set(&"bords",vide)
	lecteur.call(&"suivre",s,true)
	if not flanc: lecteur.set(&"bords",bords)
	if au_sol:
		lecteur.set(&"manteau",ample)
		var b:=s.get_bone_global_pose(1).origin
		habit.set_instance_shader_parameter(&"nat_axe",Vector4(b.x,b.y,b.z,-3.))
	if court:
		for i in 4: habit.set_instance_shader_parameter(CLES[i],guides[i])

static func appui_sol(p: SkeletonModifier3D) -> bool:
	return p.tailleur>.45 or p.accroupi>.45

static func debout(s: Skeleton3D,p: SkeletonModifier3D) -> bool:
	return p.sujet.pose==&"debout" and maxf(p.banc,maxf(p.tailleur,p.accroupi))<.015 and s.get_bone_global_pose(1).origin.y>.86
