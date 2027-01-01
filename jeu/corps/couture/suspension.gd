extends RefCounted
## Deux chaînes de trois points. Le buste porte le premier. Les autres
## s'aplombent dans le repère du sol, sans hériter du roulis du bassin.
const DEBUT := 77
const HAUTEURS := [1.32,.963,.36]
const PORTS := ["cavalier","ouvert","ferme","rejete"]
var recul := PackedFloat32Array([0,0,0,0,0,0])
var vitesse := PackedFloat32Array([0,0,0,0,0,0])

static func installer(s: Skeleton3D,liens: Skin,neuf: bool) -> void:
	for i in 6:
		var j := s.add_bone("laine_%d"%i)
		var parent := 3 if i%3==0 else j-1
		var point := Vector3(-.14 if i<3 else .14,HAUTEURS[i%3],.15)
		var t := Transform3D(Basis.IDENTITY,point)
		s.set_bone_parent(j,parent)
		s.set_bone_rest(j,s.get_bone_global_rest(parent).affine_inverse()*t)
		s.reset_bone_pose(j)
		if neuf:
			liens.add_bind(j,t.affine_inverse())

func suivre(s: Skeleton3D,c: CorpsAnime,dt: float,virage: float,assis: float,bleu: bool) -> void:
	var bassin := s.get_bone_global_pose(1)
	var depart := s.get_bone_global_rest(1)
	var reins := bassin*depart.affine_inverse() if assis>0. or c.pose==&"priere" else Transform3D.IDENTITY
	var torse := s.get_bone_global_pose(3)*s.get_bone_global_rest(3).affine_inverse()
	var transport := bassin.origin-depart.origin
	var allure := clampf(c._vitesse/5.8,0,1)
	var fixe := c.pose==&"priere"
	for cote in 2:
		var signe := -1. if cote==0 else 1.
		var genou := s.get_bone_global_pose(29+24*cote).origin
		var pied := s.get_bone_global_pose(30+24*cote).origin
		var tibia := genou.lerp(pied,.36)
		var coude := Vector3.ZERO
		var epaule := Vector3.ZERO
		if bleu and not fixe:
			coude=s.get_bone_global_pose(10+24*cote).origin
			epaule=s.get_bone_global_pose(9+24*cote).origin
		var precedent := 0.
		for j in 3:
			var i := 3*cote+j
			var repos := s.get_bone_global_rest(DEBUT+i).origin
			var ancre := torse*repos
			var but := ancre
			if j!=0:
				# Une rotation du bassin ne doit pas faire tourner un point
				# éloigné. Transporter uniquement la translation du pivot.
				but=repos+transport
				var longueur: float=HAUTEURS[0]-HAUTEURS[j]
				var tendance := longueur*(allure*.244+virage*signe*.029)
				var appui := tibia.z if j==2 else genou.z
				# Enveloppe du mollet et de la robe, limitée par la longueur du lé.
				var limite := clampf(appui+.115-but.z,0.,longueur*.32)
				if j==2:
					# Le guide est à 15 cm de l'axe du corps. Le dernier pli est
					# légèrement en retrait. Conserver le contact au freinage.
					limite=maxf(limite,appui+.157-but.z)
				var cible := maxf(limite,tendance)
				var k := 20. if j==1 else 16.
				# Solution amortie critique, stable même pour une pose sur quatre.
				var ecart := recul[i]-cible
				var pente := vitesse[i]+k*ecart
				var amorti := exp(-k*dt)
				vitesse[i]=(vitesse[i]-k*pente*dt)*amorti
				var r := clampf(cible+(ecart+pente*dt)*amorti,minf(limite,longueur*.337),longueur*.337)
				recul[i]=r
				var segment: float=HAUTEURS[j-1]-HAUTEURS[j]
				var angle := asin(clampf((r-precedent)/segment,-.37,.37))
				but.z+=r
				but.y+=segment*(1.-cos(angle))
				but.x-=.014*virage*longueur
				precedent=r
			var pose := Transform3D(Basis.IDENTITY,but)
			# Les formes assises sont cousues dans le repère des hanches.
			if fixe or assis>0.:
				var pli := reins*Transform3D(Basis.IDENTITY,repos)
				pose=pose.interpolate_with(pli,1. if fixe else assis)
			if bleu and j<2 and not fixe:
				if j==0:
					pose.basis=torse.basis
					pose.origin.z=maxf(pose.origin.z,coude.z+.094)
					pose.origin.y+=.036*maxf(0.,coude.z-epaule.z)+(.128-.047*allure-.049*smoothstep(.68,.97,allure))*smoothstep(-.228,-.013,coude.y-epaule.y)
					pose.origin.x+=signe*.32*maxf(0.,absf(coude.x-epaule.x)-.042)
				else:
					# Lors du départ en course la main dépasse le coude
					# pendant un pas. Réserver aussi le rayon du poignet.
					var poignet := s.get_bone_global_pose(12+24*cote).origin
					pose.origin.z=maxf(pose.origin.z,maxf(coude.z+.118,poignet.z+.124))
			s.set_bone_global_pose(DEBUT+i,pose)
