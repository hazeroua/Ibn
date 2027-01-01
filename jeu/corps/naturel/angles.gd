extends Node3D
## 38 CFR §4.71, planche I et §4.71a. Angles en degrés.
## Le signe de la flexion se lit dans le repère du bras, pas de la caméra.
const Lecture := preload("res://corps/naturel/lecteur.gd")
const Personne := preload("res://corps/couture/personne.gd")
var extremes := {}
var erreurs := {}
var total := 0
var poses := 0

func _ready() -> void:
	_examiner.call_deferred()

func relever(nom: String,mesure: float,bas: float,haut: float) -> void:
	var v: Vector2=extremes.get(nom,Vector2(INF,-INF))
	extremes[nom]=Vector2(minf(v.x,mesure),maxf(v.y,mesure))
	if mesure<bas or mesure>haut:
		erreurs[nom]=erreurs.get(nom,0)+1
		total+=1

func controler(s: Skeleton3D,repos: bool) -> void:
	poses+=1
	if repos:
		var g := s.get_bone_global_pose(30)*PiedsAuSol.TALON
		var d := s.get_bone_global_pose(54)*PiedsAuSol.TALON
		var largeur := s.get_bone_global_pose(28).origin.distance_to(s.get_bone_global_pose(52).origin)
		relever("talons",g.distance_to(d)/largeur,0.,1.)
	for pas: int in [0,24]:
		var cote := 1. if pas==0 else -1.
		var bras := s.get_bone_global_pose(9+pas)
		var coude := s.get_bone_global_pose(10+pas)
		var main := s.get_bone_global_pose(12+pas)
		var axe := bras.origin.direction_to(coude.origin)
		var bas := coude.origin.direction_to(main.origin)
		var angle := rad_to_deg(axe.angle_to(bas))
		relever("coude",angle*signf((bras.basis.inverse()*bas).z*-1.),0.,145.)
		var q := s.get_bone_pose_rotation(12+pas)
		var torsion := Quaternion(0,q.y,0,q.w).normalized()
		var paume := (torsion.inverse()*q)*Vector3.DOWN
		relever("poignet",rad_to_deg(atan2(cote*paume.x,-paume.y)),-70.,80.)
		relever("deviation",rad_to_deg(asin(-paume.z)),-45.,20.)
		relever("bras",rad_to_deg(axe.angle_to(Vector3.DOWN)),0.,180.)
		# Contrôler aussi les phalanges hors du repos, y compris les
		# raccords entre deux gestes où le pouce change d'opposition.
		for os in range(13+pas,28+pas):
			var rang := (os-13-pas)%3
			var limite := 105. if rang==1 else (90. if rang==0 else 85.)
			relever("doigts",rad_to_deg(s.get_bone_pose_rotation(os).angle_to(Quaternion.IDENTITY)),0.,limite)
		if not repos: continue
		relever("ouverture",rad_to_deg(asin(absf(axe.x))),0.,14.999)
		var centre := main*Vector3(0,-.077,0)
		var haut := s.get_bone_global_pose(28+pas).origin
		var genou := s.get_bone_global_pose(29+pas).origin
		var point := Geometry3D.get_closest_point_to_segment(centre,haut,genou)
		relever("cuisse_cm",(point.distance_to(centre)-.09)*100.*s.global_basis.y.length(),0.,11.999)
		var pouce := s.get_bone_global_pose(15+pas).origin
		var index := s.get_bone_global_pose(16+pas).origin
		relever("pouce_mm",pouce.distance_to(index)*1000.,8.,75.)
		var precedent := 0.
		var voisin := Vector3.ZERO
		for d in 4:
			var i := 16+pas+3*d
			var un := s.get_bone_global_pose(i).origin
			var deux := s.get_bone_global_pose(i+1).origin
			var trois := s.get_bone_global_pose(i+2).origin
			if d>0: relever("ecart_mm",trois.distance_to(voisin)*1000.,9.,43.)
			voisin=trois
			var pli := rad_to_deg(un.direction_to(deux).angle_to(deux.direction_to(trois)))
			relever("phalange",pli,8.,55.)
			relever("progression",pli-precedent,.1,45.)
			precedent=pli

func _examiner() -> void:
	seed(1347)
	var ids := [25,32,27,31,30,28,29,14]
	for id: int in ids:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(id,Personne.tenue_de_rue(Foule.PROFILS,id,Foule.METIERS))
		p.paraitre(Vector3.ZERO,0.)
		var c := p.corps
		var s := c.squelette
		var l := Lecture.new()
		l.installer(c)
		l.complet=true
		l.sol=false
		l.regard=false
		for nom in Lecture.PRISES.get_animation_list():
			l.miroir=nom.ends_with("_M")
			l.lecteur.stop()
			l.actuel=&""
			var cle := nom.trim_suffix("_M")
			if cle.ends_with("_fort"): continue
			l.jouer(cle,0.)
			for k in ceili(60*l.lecteur.current_animation_length):
				l.lecteur.seek(k/60.,true)
				l.avancer(.0001)
				controler(s,cle in ["Idle_Loop","Idle_No_Loop"])
		for cle: StringName in [&"Idle_Loop",&"Walk_Loop",&"Idle_No_Loop",&"Idle_Talking_Loop",&"Sitting_Idle_Loop",&"Sitting_Talking_Loop",&"Idle_Loop",&"lieu/priere",&"Idle_Loop",&"lieu/assis",&"Idle_No_Loop"]:
			l.jouer(cle)
			var compte := ceili(60*l.lecteur.current_animation_length) if cle.begins_with("lieu/") else 24
			for k in compte:
				l.avancer(1./60.)
				controler(s,false)
		p.free()
		print(id," ",extremes," ",erreurs)
		extremes.clear()
		erreurs.clear()
	print("Prises, prière et transitions ",poses," défauts ",total)
	_foule()
	print(poses," poses, défauts ",total)
	get_tree().quit(int(total>0))

func _foule() -> void:
	var faits := {}
	var locaux := preload("res://corps/naturel/actions.gd")
	for i in Foule.RESERVE:
		var p := PassantFoule.new()
		add_child(p)
		p.preparer(i,Personne.tenue_de_rue(Foule.PROFILS,i,Foule.METIERS))
		var c := p.corps
		var cle := str(c.get_meta(&"couture"))+str(c.get_meta(&"dessus"))
		if faits.has(cle):
			p.free()
			continue
		faits[cle]=true
		var s := c.squelette
		var lecteur := c.get_node(^"Gestes") as AnimationPlayer
		c.arbre.active=false
		lecteur.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
		for etat: String in ["appui_g","appui_d","non_g","non_d","marche","parler","assis","assis_siege","dialogue_assis","bas","marteler","petrir","balayer","course","trot","priere","repos"]:
			var n := "corps/"+etat
			var avant := total
			lecteur.play(n,.32)
			var attente := etat in ["appui_g","appui_d","non_g","non_d"]
			for j in (ceili(lecteur.current_animation_length*30.)+10):
				lecteur.advance(1./30.)
				controler(s,attente and j>10)
			if total>avant: print("Écart ",cle," ",etat," ",erreurs)
		for n in locaux.Locaux.get_animation_list():
			var a := locaux.Locaux.get_animation(n)
			for k in 24:
				locaux.appliquer(s,a,k/23.,k%2==0,smoothstep(0,4,k),true)
				controler(s,false)
		print(cle," ",extremes," ",erreurs)
		extremes.clear()
		erreurs.clear()
		p.free()
