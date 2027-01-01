extends RefCounted
## Guide de cuisse en repère du mannequin habillé. La rotule donne la
## pente du panneau. Ne pas transférer la torsion de la jambe croisée
## à la toile qui recouvre les deux jambes.
static func guide(haut: Vector3,genou: Vector3,signe: float) -> Transform3D:
	var cote:=genou-haut
	var angle:=atan2(-cote.z,-cote.y)
	var axe:=Basis(Vector3.RIGHT,angle)
	var elan:=Vector3(signe*maxf(-.012,signe*(genou.x-haut.x)*.71),0.,0.)
	return Transform3D(axe,haut+elan-axe*Vector3(.09*signe,.925,0.))

## Le patron de siège existe déjà. Relever son changement de repère
## pour exprimer le pli cousu dans le même espace que le patron debout.
static func repere_pose(j: int,cote: int) -> Transform3D:
	var signe:=-1. if cote==0 else 1.
	var genoux: Array[Vector3]=[
		Vector3(-.169,.488,-.369),Vector3(.172,.486,-.368),
		Vector3(-.316,.185,-.282),Vector3(.274,.195,-.303),
		Vector3(-.09,.388,-.269),Vector3(.09,.388,-.269),
		Vector3(-.364,.493,-.223),Vector3(.341,.499,-.216)]
	var hauteur: float=[.555,.125,.491,.808][j]
	var recul: float=[.06,.08,.161,-.011][j]
	var angle: float=[.06,.08,0.,-.028][j]
	var centre:=Vector3(-.017 if j==3 else 0.,hauteur,recul)
	var base:=Transform3D(Basis(Vector3.RIGHT,angle),centre)
	var peau:=base*Transform3D(Basis.IDENTITY,Vector3.DOWN*.96)
	var hanche:=base*Vector3(.09*signe,-.035,0.)
	return peau.affine_inverse()*guide(hanche,genoux[2*j+cote],signe)

static func placer(s: Skeleton3D,cote: int,talons: float,tablier:=false) -> void:
	var j:=28+24*cote
	var haut:=s.get_bone_global_pose(j).origin
	var genou:=s.get_bone_global_pose(j+1).origin
	var signe:=-1. if cote==0 else 1.
	var t:=guide(haut,genou,signe)
	# Quand les pieds encadrent la selle, la couture extérieure suit
	# toute l'ouverture de la hanche jusqu'au genou.
	var largeur:=signe*(genou.x-haut.x)
	t.origin.x+=signe*.089*smoothstep(.136,.25,largeur)*smoothstep(.565,.699,haut.y)
	if talons>0.:
		var b:=s.get_bone_global_pose(1)
		var assis:=b*Transform3D(Basis.IDENTITY,Vector3.DOWN*.96)*repere_pose(0,cote)
		assis.origin.x-=signe*.017
		t=t.interpolate_with(assis,talons)
	# Quand le thorax s'appuie sur le giron, le volume libre sous
	# le tablier disparaît. Comprimer les deux épaisseurs ensemble
	# jusqu'à l'appui de cuisse, qui reste la dernière limite.
	if tablier and haut.y<.56:
		var tete:=s.get_bone_global_pose(5).origin
		var pression:=smoothstep(.435,.197,tete.y)*smoothstep(.32,.43,haut.y)
		t.origin.y-=.082*pression
	for i in [69+2*cote,73+2*cote]:
		s.set_bone_global_pose(i,t*s.get_bone_global_rest(i))
