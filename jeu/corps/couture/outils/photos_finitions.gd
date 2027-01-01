extends "res://corps/couture/outils/photos_couches.gd"
## Vues jumelles avec les mêmes gestes, les mêmes personnes et la même lumière.
const Lecture:=preload("res://corps/naturel/lecteur.gd")
var args:=OS.get_cmdline_user_args()
var centres:=PackedVector3Array()
var acteur: CorpsAnime
var instant:=0.

var originaux: Array[Resource]=[]

func _ready() -> void:
	if "--original" in args:
		var chemin:=OS.get_environment("MESURE")
		if chemin.is_empty():
			push_error("Indiquer les modèles de référence dans MESURE")
			get_tree().quit(1)
			return
		for f in DirAccess.get_files_at(Couture.DOSSIER):
			if not f.ends_with(".res"): continue
			var initial:=ResourceLoader.load(chemin.path_join(f),"ArrayMesh",ResourceLoader.CACHE_MODE_IGNORE)
			if not initial is ArrayMesh or not initial.has_meta("niveaux"):
				push_error("Modèle de référence absent ou incomplet pour "+f)
				get_tree().quit(1)
				return
			initial.take_over_path(Couture.DOSSIER+f)
			originaux.append(initial)
		if originaux.size()<19:
			get_tree().quit(1)
			return
	super()

func _serie() -> void:
	banc.hide()
	get_window().size=Vector2i(928,960)
	vue.position=Vector3(0,1.3,-1.7)
	vue.look_at(Vector3(0,1,0))
	for profil: String in ["ancien","potier","matelot","auditeur3","porteur","paysan","porteur_marche","boulanger","forgeron","heros"]:
		if "--choix" in args and profil not in args: continue
		var recit:=profil in ["potier","matelot","auditeur3"]
		if profil=="ancien":
			acteur=Couture.passant(28,{"profil":"ancien","variante":2,"dessus":true})
		elif recit:
			var fiche: Dictionary=preload("res://recit/lieux.gd").lire("personnages").get(profil,{})
			var studio:=preload("res://corps/couture/outils/essayage.gd").new()
			acteur=studio._nomme(profil,fiche)
			studio.soleil.free()
			studio.free()
		else: acteur=Couture.creer(profil)
		acteur._manuel=true
		acteur.phase=.23 if recit else 0.
		var priere:=not recit and profil not in ["ancien","heros"]
		if priere: Couture.Foulee.installer(acteur)
		add_child(acteur)
		if priere: preload("res://corps/naturel/relais.gd").new().installer(acteur)
		var s:=acteur.squelette
		s.modifier_callback_mode_process=Skeleton3D.MODIFIER_CALLBACK_MODE_PROCESS_MANUAL
		s.skeleton_updated.connect(_reperer.bind(s))
		await get_tree().process_frame
		print(profil," ",acteur.get_meta(&"couture","heros"))
		if profil=="ancien":
			var lecteur:=Lecture.new()
			lecteur.installer(acteur)
			lecteur.complet=true
			lecteur.sol=false
			lecteur.jouer(&"Idle_Loop")
			for i in 14: lecteur.avancer(.025)
			for i in 321:
				if i==216: lecteur.jouer(&"Idle_No_Loop")
				lecteur.avancer(1./24.)
			await _vue("manteau",1,Vector3(0,.044,0),Vector3(-1,.16,-.71),1.33)
			await _vue("manteau-face",1,Vector3(0,.044,0),Vector3(.34,.08,-1),1.33)
			await _vue("manteau-dos",1,Vector3(0,.044,0),Vector3(.58,.14,1),1.33)
		elif recit:
			for i in 30: acteur.animer(Vector3.ZERO,true,1./30.)
			await _vue(profil,3,Vector3(0,-.045,0),Vector3(.85,.08,-.63),.95)
		elif priere:
			instant=0.
			acteur.prier()
			await _temps(21.2666667)
			if profil=="porteur":
				await _vue("gilet",3,Vector3(0,.112,0),Vector3(.2,.08,-1),.70)
			if profil in ["paysan","porteur_marche"]:
				await _vue("col-"+profil,4,Vector3.ZERO,Vector3(-.9,.05,-.65),.534)
			if profil in ["forgeron","boulanger","porteur_marche"]:
				await _vue("tablier-"+profil,1,Vector3(0,-.081,-.152),Vector3(1,.17,-.16),.83)
			if profil in ["paysan","boulanger"]:
				await _temps(24.)
				await _vue("nuque-"+profil,4,Vector3(0,.11,.08),Vector3(.76,.55,.27),.795)
				await _vue("dos-"+profil,3,Vector3(0,.126,.065),Vector3(.18,1.,.04),.82)
		else:
			for i in 32: acteur.animer(Vector3.ZERO,true,1./30.)
			await _vue("ourlet",1,Vector3(0,-.637,0),Vector3(.24,.114,-1),.829)
			acteur.poser(&"en_selle")
			for i in 60: acteur.animer(Vector3.ZERO,true,1./30.)
			await _vue("selle",1,Vector3(0,.147,.289),Vector3(1,.146,.1),1.06)
			await _vue("selle-dos",1,Vector3(0,.147,.289),Vector3(.61,.39,1),1.14)
		acteur.free()
		await get_tree().process_frame
	get_tree().quit()

func _temps(t: float) -> void:
	var pas:=roundi((t-instant)*30.)
	for i in pas:
		acteur.arbre.advance(1./30.)
		if i%6==0 or i==pas-1: acteur.squelette.advance(1./30.)
	instant=t
	await get_tree().process_frame

func _reperer(s: Skeleton3D) -> void:
	centres.resize(6)
	for i in 6: centres[i]=s.to_global(s.get_bone_global_pose(i).origin)

func _vue(nom: String,os: int,delta: Vector3,direction: Vector3,taille: float) -> void:
	var but:=centres[os]+delta*acteur.echelle
	vue.size=taille*acteur.echelle
	vue.look_at_from_position(but+direction.normalized()*1.7,but)
	await get_tree().process_frame
	RenderingServer.force_draw.call_deferred()
	await RenderingServer.frame_post_draw
	var image:=get_viewport().get_texture().get_image()
	if image.save_jpg(dossier.path_join(nom+".jpg"),.98)!=OK:
		push_error(nom)
		get_tree().quit(1)
	print("Photo ",nom)
