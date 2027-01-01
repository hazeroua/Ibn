extends RefCounted
## Remplacement local de l'arbre et des modificateurs de posture.
## Le porteur de la scène décide encore de la trajectoire.
const PRISES := preload("res://corps/naturel/prises.res")
var corps: CorpsAnime
var os: Skeleton3D
var lecteur: AnimationPlayer
var miroir := false
var vitesse := 1.
var depart := 0.
var marche := &"Walk_Loop"
var actuel := &""
var regard := true
var sol := true
var souffle := true
var choc := true
var prise := true
var impact := 0.
var inclinaison := 0.
var tour := 0
var attente := 0.
var temps := 0.
var tissu := preload("res://corps/naturel/tissu.gd").new()
var large := false
var complet := false

func installer(c: CorpsAnime) -> void:
	corps=c
	os=c.squelette
	var n := int(c.get_meta(&"identite"))
	var profil: StringName=c.get_meta(&"personne")
	large=profil==&"porteur"
	var vieux := profil==&"ancien"
	var petit := profil==&"garcon" or profil==&"fillette"
	var femme := bool(c.get_meta(&"femme"))
	miroir=n%2!=0
	tour=n
	depart=fposmod(.61803398875*n+.07,1.)
	vitesse=clampf(.96+.10*fposmod(.41421356*n,1.)+(.06 if petit else (-.09 if vieux else 0.)),.9,1.1)
	inclinaison=deg_to_rad(-5. if vieux else (1.4 if petit else (1. if femme else 0.)))
	if vieux or profil==&"lettre":
		marche=&"marche_75"
	elif profil==&"marchand":
		marche=&"marche_50"
	elif not petit:
		marche=&"marche_25"
	c.arbre.active=false
	for enfant in os.get_children():
		if enfant is SkeletonModifier3D:
			enfant.active=false
	c._pieds.oublier()
	c._pieds.repos=0.
	c._pieds.influence=1.
	c._jambes.influence=1.
	c._redresser.influence=1.
	c._pieds.roulis=0.
	c._pieds.flexion=0.
	c._pieds.cote=0.
	c._pieds.poids=Vector3.ZERO
	os.reset_bone_poses()
	preload("res://corps/naturel/coupe.gd").preparer(os)
	tissu.installer(os)
	lecteur=AnimationPlayer.new()
	lecteur.callback_mode_process=AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	c.add_child(lecteur)
	lecteur.add_animation_library(&"",PRISES)
	temps=depart*5.

func jouer(nom: StringName,phase := -1.) -> void:
	# Il n'existe ni prière ni tailleur dans les deux séries CC0.
	# Lire leurs pistes du jeu directement, sans surcouche de posture.
	var rituel := nom==&"lieu/priere" or nom==&"lieu/assis"
	if rituel and not lecteur.has_animation_library(&"lieu"):
		lecteur.add_animation_library(&"lieu",preload("res://corps/naturel/limites.gd").rituel((corps.get_node(^"Gestes") as AnimationPlayer).get_animation_library(&"corps")))
	var base := StringName(String(nom)+"_fort") if large and (nom==&"Idle_Loop" or nom==&"Idle_No_Loop") else nom
	var cle := StringName(String(base)+"_M") if miroir and not rituel else base
	if lecteur.current_animation==cle:
		return
	var initial := actuel==&""
	actuel=nom
	lecteur.play(cle,0. if initial else .32)
	if rituel: lecteur.seek(0.,true)
	else:
		lecteur.seek(lecteur.current_animation_length*(depart if phase<0. else phase),true)

func avancer(dt: float,allure := 0.,au_sol := true) -> void:
	tour+=1
	attente+=dt
	temps+=dt
	if not complet:
		if tour%6==0:
			corps._tour=tour
			corps._mesurer()
			corps._etoffe.active=false
		if corps.en_lot or corps.partage or corps._hors_champ:
			attente=0.
			return
		if tour%corps._intervalle!=0:
			return
	dt=attente
	attente=0.
	corps._temps=temps
	corps._vitesse=allure
	corps._marche=smoothstep(.04,.9,allure)
	var rituel := actuel==&"lieu/priere" or actuel==&"lieu/assis"
	lecteur.advance(dt if rituel else dt*vitesse)
	var proche := corps._niveau==0 or complet
	var voir := regard and proche and (complet or corps._visage) and not rituel
	corps._tete.active=voir
	corps._yeux[0].active=voir
	corps._yeux[1].active=voir
	if voir:
		corps._suivre_du_regard(dt)
	var accroupi := actuel==&"Crouch_Idle_Loop"
	var ancrer := sol and proche and au_sol and not rituel and not accroupi and corps.pose!=&"assis_siege"
	corps._pieds.cadence=vitesse/maxf(.01,lecteur.current_animation_length)
	corps._pieds.cycle=fposmod(lecteur.current_animation_position/maxf(.01,lecteur.current_animation_length)+(.5 if miroir else 0.),1.)
	corps._pieds.anticipation=-corps.global_basis.z*allure
	corps._pieds.duree_appui=.52
	corps._pieds.active=ancrer
	corps._pieds.actif_sol=ancrer
	corps._pieds.vitesse=allure
	corps._pieds.pas_sonde=4
	corps._jambes.active=ancrer
	corps._redresser.active=ancrer
	if proche and not rituel:
		var air := .007*sin(temps*1.52) if souffle else 0.
		var recul := .09*impact if choc else 0.
		var q := Quaternion(Vector3.RIGHT,inclinaison+air+recul)
		os.set_bone_pose_rotation(3,os.get_bone_pose_rotation(3)*q)
		impact=move_toward(impact,0.,dt*3.5)
	tissu.accroupir(accroupi)
	os.advance(dt)

func porter(objet: MeshInstance3D) -> void:
	preload("res://corps/naturel/charge.gd").porter(os,objet,prise)
