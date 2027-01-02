extends Node3D
## Traversée complète sur un sol connu, avec le corps habillé du jeu.
const Gorgee := preload("res://corps/naturel/acteur.gd")
const Couture := preload("res://corps/couture/personne.gd")
var dt := .05
class Averse extends Node:
	var intensite := 0.
@onready var pluie := Averse.new()
@onready var camera := Camera3D.new()
var erreurs := 0
var rendu := DisplayServer.get_name()!="headless"
var p: PassantFoule
var main:=Vector3.ZERO
var levre:=INF
var pente:=0.
var planche: Image
var vue:=0
var images:=0

func _lire() -> void:
	main=p.geste.fixe.attache().origin
	if p.geste._charge!=&"gobelet" or not p.lien.solo.actif(): return
	var s:=p.corps.squelette
	levre=Gorgee.bord(s,p.geste._objet).distance_to(Gorgee.levre(s))
	pente=p.geste._objet.global_basis.y.angle_to(Vector3.UP)

func _cadre() -> void:
	var centre:=p.position+Vector3.UP*.95
	var cote:=p.geste.fixe.cote
	var axe:=Vector3(-.14*cote,0.,-1.) if vue==0 else Vector3(-cote if p.geste._charge==&"gobelet" else cote,0.,-.12)
	camera.look_at_from_position(centre+axe*3.48+Vector3.UP*.23,centre)

func _photo() -> void:
	var im:=get_viewport().get_texture().get_image()
	im.convert(Image.FORMAT_RGB8)
	var largeur:=roundi(im.get_height()*5./6.)
	im=im.get_region(Rect2i((im.get_width()-largeur)/2,0,largeur,im.get_height()))
	im.resize(250,300,Image.INTERPOLATE_LANCZOS)
	planche.blit_rect(im,Rect2i(0,0,250,300),Vector2i(images%6,images/6)*Vector2i(250,300))
	images+=1

func _ready() -> void:
	seed(1347)
	Heure.regler(10.)
	Heure.set_process(false)
	Reglages.qualite=2
	get_tree().physics_interpolation=false
	Engine.physics_ticks_per_second=20
	if not rendu and "--cadence" in OS.get_cmdline_user_args():
		Engine.physics_ticks_per_second=60
		dt=1./60.
	if "--ville" in OS.get_cmdline_user_args(): _ville.call_deferred()
	else: _revoir.call_deferred()

func _revoir() -> void:
	Couture.precharger()
	Monde.heros=CharacterBody3D.new()
	add_child(Monde.heros)
	Monde.heros.position=Vector3.RIGHT*8.
	var faune:=Node.new()
	faune.name="Faune"
	get_parent().add_child(faune)
	pluie.name="Pluie"
	faune.add_child(pluie)
	var sol:=StaticBody3D.new()
	var forme:=CollisionShape3D.new()
	forme.shape=WorldBoundaryShape3D.new()
	sol.add_child(forme)
	add_child(sol)
	add_child(camera)
	camera.make_current()
	Monde.camera=camera
	camera.fov=36
	camera.look_at_from_position(Vector3(.15,1.22,-3.6),Vector3.UP)
	await get_tree().physics_frame
	if rendu:
		get_window().mode=Window.MODE_WINDOWED
		get_window().size=Vector2i(1440,1350)
		get_window().position=Vector2i(-4000,-4000)
		var soleil:=DirectionalLight3D.new()
		add_child(soleil)
		soleil.rotation_degrees=Vector3(-48,145,0)
		soleil.shadow_enabled=true
		var reflet:=DirectionalLight3D.new()
		reflet.rotation_degrees=Vector3(-23,-95,0)
		reflet.light_energy=.78
		add_child(reflet)
		var env:=Environment.new()
		env.background_mode=Environment.BG_COLOR
		env.background_color=Color("bbb6ad")
		env.ambient_light_source=Environment.AMBIENT_SOURCE_COLOR
		env.ambient_light_color=Color.WHITE
		env.ambient_light_energy=.7
		camera.environment=env
		var dalle:=MeshInstance3D.new()
		dalle.mesh=PlaneMesh.new()
		dalle.mesh.size=Vector2(24,24)
		var pierre:=StandardMaterial3D.new()
		pierre.albedo_color=Color("bbb3a8")
		dalle.material_override=pierre
		add_child(dalle)
	for objet: StringName in [&"gobelet",&"seau"]:
		if "--seuil" in OS.get_cmdline_user_args() and objet!=&"seau": continue
		if "--fontaine" in OS.get_cmdline_user_args() and objet!=&"gobelet": continue
		if not rendu and "--cadence" in OS.get_cmdline_user_args():
			for i in range(6,14): await _essai(objet,i)
			continue
		if not rendu: await _essai(objet,6) # Une mère voilée : refus attendu.
		for cause in 6:
			if rendu and cause>0: break
			for i in (2 if rendu else 1):
				vue=i
				await _essai(objet,cause)
			if objet==&"seau" and cause>0 and cause<5: await _essai(objet,cause,true)
	if erreurs==0: print("VERDICT scènes OK")
	else: print("VERDICT scènes ",erreurs," défauts")
	get_tree().quit(int(erreurs>0))

func _essai(objet: StringName,cause: int,en_main:=false) -> void:
	p=PassantFoule.new()
	add_child(p)
	if cause>5:
		p.preparer(81+cause,{"profil":[&"mere",&"ancien",&"marchand",&"porteuse",&"apprenti",&"forgeron",&"tisseuse",&"paysan"][cause-6],"variante":2})
	elif cause==5:
		p.preparer(30,Couture.tenue_de_rue(Foule.PROFILS,30,Foule.METIERS))
	else:
		p.preparer(92,{"profil":&"paysan","dessus":true,"variante":2})
	var lieu:=PlaceFoule.new()
	lieu.reserver_objet(self,&"buveur" if objet==&"gobelet" else &"porteur")
	lieu._ajouter(Vector3.ZERO,0.,false)
	p.tenir(lieu,Vector3.ZERO,0.,false)
	p.corps.voisin=cause!=5 and cause<10
	lieu.gens.append(p)
	var scene:=p.lien.solo
	if not scene.convient(p):
		# Voile cousu aux bras : aucune scène à main levée ne doit commencer.
		print(objet," voile refusé ",cause)
		if scene.commencer(p,lieu,objet) or scene.actif(): erreurs+=1
		p.queue_free()
		return
	if cause==0 and not rendu:
		# Aucun des deux côtés ne permet de repartir.
		var murs:=StaticBody3D.new()
		for cote: float in [-1.,1.]:
			var forme:=CollisionShape3D.new()
			forme.shape=BoxShape3D.new()
			forme.position=Vector3(cote*1.25,.7,0)
			murs.add_child(forme)
		add_child(murs)
		await get_tree().physics_frame
		if scene.commencer(p,lieu,objet) or scene.actif() or p.position!=Vector3.ZERO: erreurs+=1
		murs.queue_free()
		await get_tree().physics_frame
	if not scene.commencer(p,lieu,objet):
		print(objet," entrée impossible ",cause)
		erreurs+=1
		p.queue_free()
		return
	p.corps.squelette.skeleton_updated.connect(_lire)
	if rendu:
		images=0
		planche=Image.create_empty(1500,3000,false,Image.FORMAT_RGB8)
		planche.fill(Color("bbb6ad"))
		_cadre()
	var initial:=p.position
	var bien:=p.geste._objet
	var mesh:=bien.mesh
	var precedente:=scene.ENTREE
	var phases:=0
	var pose:=Vector3.INF
	var reprise:=false
	var coupe:=false
	var apres:=0
	var pose_fixe:=Basis.IDENTITY
	var contact:=0.
	var hauteur:=0.
	var leve:=false
	var repose:=false
	var ecart_levre:=0.
	for k in int(30./dt):
		await get_tree().physics_frame
		if cause==8 or cause==9:
			p.corps.voisin=false
			camera.position=Vector3(0,1,-26)
		if (cause==5 or cause>9) and k==19:
			camera.position=Vector3(0,1,35)
			p.corps.partage=true
			bien.visible=false
		if cause==5 and k==int((19. if objet==&"seau" else 6.)/dt):
			p.corps.partage=false
			camera.look_at_from_position(Vector3(.15,1.22,-3.6),Vector3.UP)
			bien.visible=true
		if cause>0 and cause<5 and not coupe and scene.phase==scene.BOUCLE and scene.temps>1.2 and (objet==&"gobelet" or en_main or scene.au_sol):
			coupe=true
			match cause:
				1: p.corps.equilibre._impact=.25
				2:
					p.appele=true
					p.recueillir()
				3: pluie.intensite=1.
				4:
					Monde.heros.position=p.position+Vector3.LEFT*.35
					p._fuite_reste=.25
					p._fuite=Vector3.RIGHT
		p.vivre(dt)
		if rendu:
			_cadre()
			await RenderingServer.frame_post_draw
			if k%roundi(.5/dt)==0 or scene.phase==scene.LIBRE: _photo()
		else: await get_tree().process_frame
		if not coupe and scene.phase!=precedente:
			if scene.phase!=(precedente+1)%(scene.SORTIE+1): erreurs+=1
			precedente=scene.phase
		phases |= 1<<int(scene.phase)
		var prise:=p.corps.squelette.to_global(main)
		var d:=prise.distance_to(bien.global_position)
		var fond:float=bien.global_position.y+bien.global_basis.y.length()*mesh.get_aabb().position.y
		if coupe:
			var reste: MeshInstance3D=scene.depot
			var tenu:=bien.is_visible_in_tree() and bien.mesh==mesh and d<.01
			var laisse:bool=reste and reste.is_visible_in_tree() and reste.mesh==mesh and absf(reste.global_position.y+reste.global_basis.y.length()*mesh.get_aabb().position.y)<.01
			if scene.actif() or tenu==laisse: erreurs+=1
			if pose.is_finite() and (not laisse or reste.global_position.distance_to(pose)>.001): erreurs+=1
			apres+=1
			if apres>=8: break
			continue
		if (not p.corps.partage and not bien.is_visible_in_tree()) or bien.mesh!=mesh: erreurs+=1
		if scene.au_sol:
			if not pose.is_finite():
				pose=bien.global_position
				pose_fixe=bien.global_basis
				contact=d
				if d>=.01: erreurs+=1
			hauteur=maxf(hauteur,absf(fond))
			if not pose_fixe.is_equal_approx(bien.global_basis): erreurs+=1
			if absf(fond)>=.01 or pose.distance_to(bien.global_position)>.001: erreurs+=1
		else:
			if d>=.01: erreurs+=1
			if pose.is_finite() and not reprise:
				reprise=true
				contact=maxf(contact,prise.distance_to(pose))
				if prise.distance_to(pose)>=.01: erreurs+=1
		if objet==&"gobelet" and scene.actif():
			# On boit par la bouche, et rien ne se renverse avant.
			var t: float=0. if scene.marche() else scene.temps
			if t>3.3 and t<3.7:
				ecart_levre=maxf(ecart_levre,levre)
				if levre>.02 or pente<.6: erreurs+=1
			elif (t<1.5 or t>4.4) and pente>.2: erreurs+=1
		if scene.phase==scene.BOUCLE and prise.y>1.41*p.corps.echelle: leve=true
		if leve and scene.phase==scene.FIN and prise.y<1.17*p.corps.echelle: repose=true
		if scene.phase==scene.LIBRE: break
	if rendu:
		planche.crop(1500,ceili(images/6.)*300)
		planche.save_jpg(OS.get_environment("VUES")+"/"+objet+("-face" if vue==0 else "-profil")+".jpg",.94)
	if cause>=5: camera.look_at_from_position(Vector3(.15,1.22,-3.6),Vector3.UP)
	if cause>0 and cause<5:
		if not coupe or apres<8: erreurs+=1
	elif phases!=31 or initial.length()<.8 or p.position.distance_to(scene.sortie)>.12 or (not reprise if objet==&"seau" else not repose):
		erreurs+=1
	if cause==0 or cause>=5 or erreurs:
		print(p.profil," ",objet," parcours ",cause," phases ",phases," contact mm ",snappedf(contact*1000,.01)," sol mm ",snappedf(hauteur*1000,.01), " lèvre mm ",snappedf(ecart_levre*1000,.1)," erreurs ",erreurs)
	pluie.intensite=0.
	Monde.heros.position=Vector3.RIGHT*8.
	p.queue_free()
	await get_tree().process_frame

func _ville() -> void:
	var visite:=preload("res://foule/outils/visite.gd").new()
	add_child(visite)
	await visite.ouvrir()
	var f:=visite.foule
	f.set_physics_process(false)
	for g in f.gens:
		if g.visible and (g.place and g.place.depot or g.geste._charge==&"seau" or f.vie.marchandise(g.geste._charge)): g.ranger()
	add_child(camera)
	camera.make_current()
	camera.look_at_from_position(Vector3.UP*24,Vector3.UP*28,Vector3.BACK)
	var essais:={}
	var presents:={}
	for pl: PlaceFoule in f.vie.postes:
		if not pl.depot: continue
		essais[pl.role]=essais.get(pl.role,0)+1
		if not f._occuper(pl) or pl.gens.is_empty(): continue
		var g:=pl.gens[0]
		if g.lien.solo.actif():
			presents[pl.role]=presents.get(pl.role,0)+1
		else: g.ranger()
	print("Places ",essais," entrées ",presents)
	for k in 540:
		await get_tree().physics_frame
		for g in f.gens:
			if not g.lien.solo.actif(): continue
			var solo:=g.lien.solo
			g.vivre(dt)
			if not g.lien.solo.actif():
				var ecart:=g.position.distance_to(solo.sortie)
				print(g.profil," sortie ",solo.objet," écart au but ",ecart)
				if ecart>.12 or (solo.objet==&"seau" and not solo.repris): erreurs+=1
				presents[g.place.role]-=1
	if presents.size()!=2 or presents.values().max()!=0: erreurs+=1
	print("Tunis, défauts ",erreurs)
	get_tree().quit(int(erreurs>0))
