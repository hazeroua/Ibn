extends RefCounted
## Gabarit transversal de la pièce extérieure au passage de la paume.
## La main reste solidaire du bras. Une rotation de l'humérus conserve
## le balancement, la flexion du coude et les gestes déjà posés des doigts.

static func couloir(port: String) -> Vector2:
	match port:
		"ferme": return Vector2(.339,.339)
		"ouvert": return Vector2(.355,.355)
		"rejete": return Vector2(.302,.295)
		"cavalier": return Vector2(.268,.314)
		"haik","voile": return Vector2(.311,.311)
		"tablier","cuir": return Vector2(.274,.274)
		_: return Vector2(.262,.262)

static func degager(s: Skeleton3D,largeur: Vector2,appui: float,cavalier: bool) -> void:
	var bassin:=s.get_bone_global_pose(1).origin
	var libre:=smoothstep(.39,.54,bassin.y)*(1.-smoothstep(.69,.90,appui))
	if libre<.001: return
	for j in 2:
		var signe:=-1. if j==0 else 1.
		var bras:=9+24*j
		var poignet:=s.get_bone_global_pose(bras+3).origin
		var ecart:=poignet-bassin
		var dose:=libre*smoothstep(.204,.064,ecart.y)*smoothstep(-.402,-.238,ecart.z)
		if dose<.001: continue
		var bout:=s.get_bone_global_pose(bras+12).origin
		var passe:=poignet.lerp(bout,.67)
		var genou:=s.get_bone_global_pose(29+24*j).origin
		var bord:=signe*(genou.x-bassin.x)*.71+.188
		var largeur_pan:=maxf(largeur[j],bord)
		if cavalier and j==1: largeur_pan=lerpf(.24,largeur_pan,smoothstep(.02,-.113,ecart.z))
		if cavalier:
			# Quand le bras repart vers le dos, la flexion du coude
			# garde les doigts devant la lisière du manteau.
			var bas:=s.get_bone_global_pose(bras+1)
			var recul:=passe.z-bassin.z
			var angle_bas:=clampf((recul-.011)/.345,0.,.54)*dose
			if angle_bas>0.:
				var pli:=Basis(Vector3.RIGHT,angle_bas)
				bas.basis=pli*bas.basis
				passe=bas.origin+pli*(passe-bas.origin)
				s.set_bone_global_pose(bras+1,bas)
		var besoin:=largeur_pan-(passe.x-bassin.x)*signe
		if besoin<=0.: continue
		if cavalier: bras+=1
		var epaule:=s.get_bone_global_pose(bras)
		var axe:=passe-epaule.origin
		var angle:=asin(clampf(axe.x/axe.length(),-.995,.995))
		var cible:=asin(clampf((axe.x+besoin*signe)/axe.length(),-.995,.995))
		var pivot:=axe.cross(Vector3.RIGHT).normalized()
		if pivot.length_squared()<.5: continue
		epaule.basis=Basis(pivot,clampf(cible-angle,-.46,.46)*dose)*epaule.basis
		s.set_bone_global_pose(bras,epaule)

# Lever les poignets devant le tablier pendant le passage vers les rênes.
static func renes(s: Skeleton3D,bassin: Vector3,largeur: Vector2) -> void:
	for j in 2:
		var bras:=9+24*j
		var coude:=s.get_bone_global_pose(bras+1)
		var poignet:=s.get_bone_global_pose(bras+3).origin
		var devant:=smoothstep(-.105,-.229,poignet.z-bassin.z)
		var passage:=smoothstep(.867,.803,bassin.y)
		var remonte:=maxf(.0,bassin.y+.164-poignet.y)
		var angle:=devant*clampf(remonte*4.8,0.,.72)
		if passage>0. and devant>0. and largeur[j]>.31:
			# Avancer les deux mains devant les plis du burnous fermé.
			var vers:=poignet-coude.origin
			var vise:=vers+Vector3(0.,-.045,-.066)*passage
			coude.basis=Basis(Quaternion(vers.normalized(),vise.normalized()))*coude.basis
			s.set_bone_global_pose(bras+1,coude)
		if angle<.001: continue
		coude.basis=Basis(Vector3.RIGHT,angle)*coude.basis
		s.set_bone_global_pose(bras+1,coude)

# La pose de contact est enregistrée par le lecteur. Pendant son fondu,
# laisser passer les doigts devant la lisière, puis rendre la main au
# clip sans toucher au coude du salut ni à l'ouverture des doigts.
static func saluer(s: Skeleton3D,bassin: Transform3D,talons: float) -> void:
	var h:=bassin.origin.y
	var bras:=9
	var dose:=0.
	var ouverture:=0.
	if h>.77:
		var angle:=-bassin.basis.get_euler().x
		dose=.293*smoothstep(.365,.575,angle)*smoothstep(1.197,.991,angle)
		ouverture=.11*smoothstep(.66,.457,angle)
	else:
		bras=10
		dose=.278*smoothstep(.234,.266,h)*smoothstep(.0,.32,talons)
	if dose<.0001: return
	var rotation:=Basis(Vector3.RIGHT,dose)
	for i in [bras,bras+24]:
		var os:=s.get_bone_global_pose(i)
		os.basis=Basis(Vector3.BACK,ouverture*(-1. if i<30 else 1.))*rotation*os.basis
		s.set_bone_global_pose(i,os)
